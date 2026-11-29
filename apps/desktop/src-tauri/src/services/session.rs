use std::{
    collections::HashMap,
    io::{Read, Write},
    sync::{Arc, Mutex},
    thread,
    time::Duration,
};

use base64::{engine::general_purpose::STANDARD as BASE64, Engine};
use portable_pty::{native_pty_system, Child, CommandBuilder, MasterPty, PtySize};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};

use crate::security::validation;
use crate::transport::{
    askpass::{self, AskpassFile},
    expand_identity_file,
};

pub const SESSION_DATA_EVENT: &str = "ssh-session-data";
pub const SESSION_EXIT_EVENT: &str = "ssh-session-exit";

const MAX_SESSIONS: usize = 12;
const MAX_WRITE_BYTES: usize = 64 * 1024;
const MAX_COLUMNS: u16 = 500;
const MAX_ROWS: u16 = 300;
const READ_CHUNK: usize = 8192;
const WAIT_INTERVAL: Duration = Duration::from_millis(250);

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SshSessionRequest {
    pub session_id: String,
    pub host: String,
    pub port: u16,
    pub user: String,
    pub cols: u16,
    pub rows: u16,
    #[serde(default)]
    pub password: Option<String>,
    #[serde(default)]
    pub identity_file: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct SessionDataEvent {
    session_id: String,
    data: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct SessionExitEvent {
    session_id: String,
    exit_code: Option<i32>,
    success: bool,
    error: Option<String>,
}

struct SshSession {
    writer: Mutex<Box<dyn Write + Send>>,
    master: Mutex<Box<dyn MasterPty + Send>>,
    child: Mutex<Box<dyn Child + Send + Sync>>,
    _askpass: Option<AskpassFile>,
}

impl SshSession {
    fn kill(&self) {
        if let Ok(mut child) = self.child.lock() {
            let _ = child.kill();
        }
    }
}

#[derive(Default)]
pub struct SessionManager {
    sessions: Arc<Mutex<HashMap<String, Arc<SshSession>>>>,
}

impl SessionManager {
    pub fn close_all(&self) {
        let sessions: Vec<Arc<SshSession>> = match self.sessions.lock() {
            Ok(mut sessions) => sessions.drain().map(|(_, session)| session).collect(),
            Err(_) => return,
        };
        for session in sessions {
            session.kill();
        }
    }
}

pub fn open<R: tauri::Runtime>(
    app: &AppHandle<R>,
    manager: &SessionManager,
    request: SshSessionRequest,
) -> Result<(), String> {
    validation::validate_ssh_target(&request.host, request.port, &request.user)?;
    validation::validate_identity_file(request.identity_file.as_deref())?;
    validate_session_id(&request.session_id)?;
    let cols = clamp_dimension(request.cols, 2, MAX_COLUMNS);
    let rows = clamp_dimension(request.rows, 1, MAX_ROWS);

    let mut sessions = manager
        .sessions
        .lock()
        .map_err(|_| "Session manager is unavailable.".to_string())?;

    if sessions.len() >= MAX_SESSIONS {
        return Err(format!(
            "Too many open sessions. Close one before opening another (limit {MAX_SESSIONS})."
        ));
    }
    if sessions.contains_key(&request.session_id) {
        return Err("A session with this identifier is already open.".to_string());
    }

    let pty_system = native_pty_system();
    let pair = pty_system
        .openpty(PtySize {
            rows,
            cols,
            pixel_width: 0,
            pixel_height: 0,
        })
        .map_err(|error| format!("Could not allocate a terminal: {error}"))?;

    let mut command = CommandBuilder::new("ssh");
    command.args(ssh_args(&request));
    command.env("TERM", "xterm-256color");
    let askpass = match request
        .password
        .as_deref()
        .filter(|password| !password.is_empty())
    {
        Some(password) => {
            let askpass = AskpassFile::create()?;
            command.env("SSH_ASKPASS", askpass.path());
            command.env("SSH_ASKPASS_REQUIRE", "force");
            command.env(askpass::PASSWORD_ENV, password);
            Some(askpass)
        }
        None => None,
    };

    let child = pair
        .slave
        .spawn_command(command)
        .map_err(|error| format!("Could not start OpenSSH: {error}"))?;
    drop(pair.slave);

    let reader = pair
        .master
        .try_clone_reader()
        .map_err(|error| format!("Could not read from the terminal: {error}"))?;
    let writer = pair
        .master
        .take_writer()
        .map_err(|error| format!("Could not write to the terminal: {error}"))?;

    let session = Arc::new(SshSession {
        writer: Mutex::new(writer),
        master: Mutex::new(pair.master),
        child: Mutex::new(child),
        _askpass: askpass,
    });

    sessions.insert(request.session_id.clone(), Arc::clone(&session));
    drop(sessions);

    spawn_reader(app.clone(), request.session_id.clone(), reader);
    spawn_waiter(
        app.clone(),
        Arc::clone(&manager.sessions),
        request.session_id,
        session,
    );

    Ok(())
}

pub fn write(manager: &SessionManager, session_id: &str, data: &str) -> Result<(), String> {
    validate_session_id(session_id)?;
    if data.len() > MAX_WRITE_BYTES {
        return Err("Terminal input is too large.".to_string());
    }

    let session = lookup(manager, session_id)?;
    let mut writer = session
        .writer
        .lock()
        .map_err(|_| "Terminal input is unavailable.".to_string())?;
    writer
        .write_all(data.as_bytes())
        .and_then(|_| writer.flush())
        .map_err(|error| format!("Could not write to the session: {error}"))
}

pub fn resize(
    manager: &SessionManager,
    session_id: &str,
    cols: u16,
    rows: u16,
) -> Result<(), String> {
    validate_session_id(session_id)?;
    let cols = clamp_dimension(cols, 2, MAX_COLUMNS);
    let rows = clamp_dimension(rows, 1, MAX_ROWS);

    let session = lookup(manager, session_id)?;
    let master = session
        .master
        .lock()
        .map_err(|_| "Terminal resize is unavailable.".to_string())?;
    master
        .resize(PtySize {
            rows,
            cols,
            pixel_width: 0,
            pixel_height: 0,
        })
        .map_err(|error| format!("Could not resize the terminal: {error}"))
}

pub fn close(manager: &SessionManager, session_id: &str) -> Result<(), String> {
    validate_session_id(session_id)?;
    let session = manager
        .sessions
        .lock()
        .map_err(|_| "Session manager is unavailable.".to_string())?
        .remove(session_id);

    if let Some(session) = session {
        session.kill();
    }
    Ok(())
}

fn lookup(manager: &SessionManager, session_id: &str) -> Result<Arc<SshSession>, String> {
    manager
        .sessions
        .lock()
        .map_err(|_| "Session manager is unavailable.".to_string())?
        .get(session_id)
        .cloned()
        .ok_or_else(|| "This session is no longer open.".to_string())
}

fn spawn_reader<R: tauri::Runtime>(
    app: AppHandle<R>,
    session_id: String,
    mut reader: Box<dyn Read + Send>,
) {
    thread::spawn(move || {
        let mut buffer = [0u8; READ_CHUNK];
        loop {
            match reader.read(&mut buffer) {
                Ok(0) | Err(_) => break,
                Ok(count) => {
                    let event = SessionDataEvent {
                        session_id: session_id.clone(),
                        data: BASE64.encode(&buffer[..count]),
                    };
                    if app.emit(SESSION_DATA_EVENT, event).is_err() {
                        break;
                    }
                }
            }
        }
    });
}

fn spawn_waiter<R: tauri::Runtime>(
    app: AppHandle<R>,
    sessions: Arc<Mutex<HashMap<String, Arc<SshSession>>>>,
    session_id: String,
    session: Arc<SshSession>,
) {
    thread::spawn(move || loop {
        let status = match session.child.lock() {
            Ok(mut child) => child.try_wait(),
            Err(_) => break,
        };

        match status {
            Ok(Some(status)) => {
                remove_if_current(&sessions, &session_id, &session);
                let _ = app.emit(
                    SESSION_EXIT_EVENT,
                    SessionExitEvent {
                        session_id,
                        exit_code: i32::try_from(status.exit_code()).ok(),
                        success: status.success(),
                        error: None,
                    },
                );
                break;
            }
            Ok(None) => thread::sleep(WAIT_INTERVAL),
            Err(error) => {
                remove_if_current(&sessions, &session_id, &session);
                let _ = app.emit(
                    SESSION_EXIT_EVENT,
                    SessionExitEvent {
                        session_id,
                        exit_code: None,
                        success: false,
                        error: Some(format!("Session monitor failed: {error}")),
                    },
                );
                break;
            }
        }
    });
}

fn remove_if_current(
    sessions: &Mutex<HashMap<String, Arc<SshSession>>>,
    session_id: &str,
    session: &Arc<SshSession>,
) {
    if let Ok(mut open_sessions) = sessions.lock() {
        let is_current = open_sessions
            .get(session_id)
            .is_some_and(|current| Arc::ptr_eq(current, session));
        if is_current {
            open_sessions.remove(session_id);
        }
    }
}

fn ssh_args(request: &SshSessionRequest) -> Vec<String> {
    let mut args = vec![
        "-tt".to_string(),
        "-o".to_string(),
        "StrictHostKeyChecking=yes".to_string(),
        "-o".to_string(),
        "ConnectTimeout=10".to_string(),
        "-o".to_string(),
        "ServerAliveInterval=30".to_string(),
        "-o".to_string(),
        "ServerAliveCountMax=3".to_string(),
        "-o".to_string(),
        "NumberOfPasswordPrompts=1".to_string(),
    ];
    if let Some(identity_file) = request
        .identity_file
        .as_deref()
        .filter(|path| !path.trim().is_empty())
    {
        args.push("-i".to_string());
        args.push(expand_identity_file(identity_file));
        args.push("-o".to_string());
        args.push("IdentitiesOnly=yes".to_string());
    }
    args.push("-p".to_string());
    args.push(request.port.to_string());
    args.push(format!("{}@{}", request.user, request.host));
    args
}

fn validate_session_id(session_id: &str) -> Result<(), String> {
    if !(8..=64).contains(&session_id.len()) {
        return Err("Session identifier has an invalid length.".to_string());
    }
    if !session_id
        .chars()
        .all(|character| character.is_ascii_alphanumeric() || matches!(character, '-' | '_'))
    {
        return Err("Session identifier contains unsupported characters.".to_string());
    }
    Ok(())
}

fn clamp_dimension(value: u16, minimum: u16, maximum: u16) -> u16 {
    value.clamp(minimum, maximum)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn request() -> SshSessionRequest {
        SshSessionRequest {
            session_id: "session-1234".to_string(),
            host: "10.24.8.14".to_string(),
            port: 2222,
            user: "deploy".to_string(),
            cols: 120,
            rows: 40,
            password: None,
            identity_file: None,
        }
    }

    #[test]
    fn accepts_safe_session_ids() {
        assert!(validate_session_id("session-1234").is_ok());
        assert!(validate_session_id("0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0").is_ok());
    }

    #[test]
    fn rejects_unsafe_session_ids() {
        assert!(validate_session_id("short").is_err());
        assert!(validate_session_id("session id with spaces").is_err());
        assert!(validate_session_id("session/with/slashes").is_err());
        assert!(validate_session_id("session\u{0}null").is_err());
    }

    #[test]
    fn ssh_arguments_are_fail_closed() {
        let args = ssh_args(&request());
        assert!(args.contains(&"StrictHostKeyChecking=yes".to_string()));
        assert!(args.contains(&"2222".to_string()));
        assert!(args.contains(&"deploy@10.24.8.14".to_string()));
        assert!(args.contains(&"-tt".to_string()));
    }

    #[test]
    fn identity_file_is_forwarded_with_identities_only() {
        let mut request = request();
        request.identity_file = Some("/tmp/test-key".to_string());
        let args = ssh_args(&request);
        let joined = args.join(" ");
        assert!(joined.contains("-i /tmp/test-key"));
        assert!(joined.contains("IdentitiesOnly=yes"));
    }

    #[test]
    fn password_is_never_put_in_ssh_arguments() {
        let mut request = request();
        request.password = Some("secret-value".to_string());
        let args = ssh_args(&request).join(" ");
        assert!(!args.contains("secret-value"));
    }

    #[test]
    fn terminal_dimensions_are_bounded() {
        assert_eq!(clamp_dimension(0, 2, MAX_COLUMNS), 2);
        assert_eq!(clamp_dimension(u16::MAX, 2, MAX_COLUMNS), MAX_COLUMNS);
        assert_eq!(clamp_dimension(80, 2, MAX_COLUMNS), 80);
        assert_eq!(clamp_dimension(0, 1, MAX_ROWS), 1);
    }
}
