#![cfg(unix)]

use std::{
    ffi::OsString,
    fs,
    os::unix::fs::PermissionsExt,
    path::Path,
    sync::{
        mpsc::{self, Receiver, RecvTimeoutError},
        Mutex, MutexGuard, OnceLock,
    },
    time::{Duration, Instant},
};

use base64::{engine::general_purpose::STANDARD as BASE64, Engine};
use serde_json::{json, Value};
use tauri::test::{mock_builder, mock_context, noop_assets, MockRuntime};
use tauri::{Listener, WebviewWindow};

const TIMEOUT: Duration = Duration::from_secs(10);

static FAKE_SSH: OnceLock<tempfile::TempDir> = OnceLock::new();

fn test_guard() -> MutexGuard<'static, ()> {
    static LOCK: Mutex<()> = Mutex::new(());
    LOCK.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
}

fn fake_ssh() -> &'static Path {
    let dir = FAKE_SSH.get_or_init(|| {
        let dir = tempfile::tempdir().expect("create fake ssh directory");
        let script = dir.path().join("ssh");
        fs::write(&script, FAKE_SSH_SCRIPT).expect("write fake ssh");
        let mut permissions = fs::metadata(&script)
            .expect("fake ssh metadata")
            .permissions();
        permissions.set_mode(0o755);
        fs::set_permissions(&script, permissions).expect("make fake ssh executable");

        let existing = std::env::var_os("PATH").unwrap_or_default();
        let mut paths = OsString::from(dir.path());
        paths.push(":");
        paths.push(existing);
        std::env::set_var("PATH", paths);

        dir
    });
    dir.path()
}

struct TestApp {
    app: tauri::App<MockRuntime>,
    webview: WebviewWindow<MockRuntime>,
}

fn test_app() -> TestApp {
    let _ = fake_ssh();
    let app = shachi_lib::configure(mock_builder())
        .build(mock_context(noop_assets()))
        .expect("build mock Tauri app");
    let webview = tauri::WebviewWindowBuilder::new(&app, "main", Default::default())
        .build()
        .expect("build mock webview");
    TestApp { app, webview }
}

fn invoke(harness: &TestApp, command: &str, body: Value) -> Result<Value, Value> {
    let response = tauri::test::get_ipc_response(
        &harness.webview,
        tauri::webview::InvokeRequest {
            cmd: command.to_string(),
            callback: tauri::ipc::CallbackFn(0),
            error: tauri::ipc::CallbackFn(1),
            url: "tauri://localhost".parse().expect("parse invoke URL"),
            body: tauri::ipc::InvokeBody::Json(body),
            headers: Default::default(),
            invoke_key: tauri::test::INVOKE_KEY.to_string(),
        },
    )?;
    Ok(response
        .deserialize::<Value>()
        .expect("deserialize command response"))
}

fn expect_ok(result: Result<Value, Value>, context: &str) -> Value {
    result.unwrap_or_else(|error| panic!("{context} failed: {error}"))
}

fn expect_error(result: Result<Value, Value>, needle: &str) {
    match result {
        Ok(value) => panic!("expected error containing {needle:?}, got {value:?}"),
        Err(error) => {
            let message = error.as_str().unwrap_or_default();
            assert!(
                message.contains(needle),
                "expected error containing {needle:?}, got {message:?}"
            );
        }
    }
}

fn open(
    harness: &TestApp,
    session_id: &str,
    host: &str,
    port: u16,
    user: &str,
) -> Result<Value, Value> {
    invoke(
        harness,
        "ssh_session_open",
        json!({
            "request": {
                "sessionId": session_id,
                "host": host,
                "port": port,
                "user": user,
                "cols": 100,
                "rows": 30
            }
        }),
    )
}

fn write(harness: &TestApp, session_id: &str, data: &str) -> Result<Value, Value> {
    invoke(
        harness,
        "ssh_session_write",
        json!({ "sessionId": session_id, "data": data }),
    )
}

fn resize(harness: &TestApp, session_id: &str, cols: u16, rows: u16) -> Result<Value, Value> {
    invoke(
        harness,
        "ssh_session_resize",
        json!({ "sessionId": session_id, "cols": cols, "rows": rows }),
    )
}

fn close(harness: &TestApp, session_id: &str) -> Result<Value, Value> {
    invoke(
        harness,
        "ssh_session_close",
        json!({ "sessionId": session_id }),
    )
}

#[derive(Debug, Clone)]
enum SessionEvent {
    Data {
        session_id: String,
        data: String,
    },
    Exit {
        session_id: String,
        exit_code: Option<i64>,
        success: bool,
        error: Option<String>,
    },
}

#[derive(Debug, Clone)]
struct ExitInfo {
    exit_code: Option<i64>,
    success: bool,
    error: Option<String>,
}

struct Events {
    rx: Receiver<SessionEvent>,
    history: Vec<SessionEvent>,
}

impl Events {
    fn new(rx: Receiver<SessionEvent>) -> Self {
        Self {
            rx,
            history: Vec::new(),
        }
    }

    fn wait_data(&mut self, session_id: &str, needle: &str, timeout: Duration) -> String {
        let deadline = Instant::now() + timeout;
        let mut output = String::new();

        for event in &self.history {
            append_data(event, session_id, &mut output);
        }
        if output.contains(needle) {
            return output;
        }

        loop {
            let now = Instant::now();
            if now >= deadline {
                panic!(
                    "timed out waiting for {needle:?} in session {session_id}; output: {:?}",
                    output
                );
            }
            match self.rx.recv_timeout(deadline - now) {
                Ok(event) => {
                    append_data(&event, session_id, &mut output);
                    self.history.push(event);
                    if output.contains(needle) {
                        return output;
                    }
                }
                Err(RecvTimeoutError::Timeout) => {
                    panic!(
                        "timed out waiting for {needle:?} in session {session_id}; output: {:?}",
                        output
                    );
                }
                Err(RecvTimeoutError::Disconnected) => {
                    panic!("event channel disconnected while waiting for {needle:?}");
                }
            }
        }
    }

    fn wait_exit(&mut self, session_id: &str, timeout: Duration) -> ExitInfo {
        if let Some(info) = self.find_exit(session_id) {
            return info;
        }

        let deadline = Instant::now() + timeout;
        loop {
            let now = Instant::now();
            if now >= deadline {
                panic!("timed out waiting for exit of session {session_id}");
            }
            match self.rx.recv_timeout(deadline - now) {
                Ok(event) => {
                    let info = exit_info(&event, session_id);
                    self.history.push(event);
                    if let Some(info) = info {
                        return info;
                    }
                }
                Err(RecvTimeoutError::Timeout) => {
                    panic!("timed out waiting for exit of session {session_id}");
                }
                Err(RecvTimeoutError::Disconnected) => {
                    panic!("event channel disconnected while waiting for session exit");
                }
            }
        }
    }

    fn find_exit(&self, session_id: &str) -> Option<ExitInfo> {
        self.history
            .iter()
            .find_map(|event| exit_info(event, session_id))
    }
}

fn append_data(event: &SessionEvent, session_id: &str, output: &mut String) {
    if let SessionEvent::Data {
        session_id: id,
        data,
    } = event
    {
        if id == session_id {
            let bytes = BASE64.decode(data).expect("decode base64 PTY output");
            output.push_str(&String::from_utf8_lossy(&bytes));
        }
    }
}

fn exit_info(event: &SessionEvent, session_id: &str) -> Option<ExitInfo> {
    match event {
        SessionEvent::Exit {
            session_id: id,
            exit_code,
            success,
            error,
        } if id == session_id => Some(ExitInfo {
            exit_code: *exit_code,
            success: *success,
            error: error.clone(),
        }),
        _ => None,
    }
}

fn listen_session_events(app: &tauri::App<MockRuntime>) -> Receiver<SessionEvent> {
    let (sender, receiver) = mpsc::channel();
    let data_sender = sender.clone();

    app.listen_any("ssh-session-data", move |event| {
        let value: Value =
            serde_json::from_str(event.payload()).expect("parse ssh-session-data payload");
        let event = SessionEvent::Data {
            session_id: value["sessionId"].as_str().unwrap_or_default().to_string(),
            data: value["data"].as_str().unwrap_or_default().to_string(),
        };
        let _ = data_sender.send(event);
    });

    app.listen_any("ssh-session-exit", move |event| {
        let value: Value =
            serde_json::from_str(event.payload()).expect("parse ssh-session-exit payload");
        let event = SessionEvent::Exit {
            session_id: value["sessionId"].as_str().unwrap_or_default().to_string(),
            exit_code: value["exitCode"].as_i64(),
            success: value["success"].as_bool().unwrap_or(false),
            error: value["error"].as_str().map(str::to_string),
        };
        let _ = sender.send(event);
    });

    receiver
}

#[test]
fn session_lifecycle_transfers_io_resizes_and_closes() {
    let _guard = test_guard();
    let harness = test_app();
    let mut events = Events::new(listen_session_events(&harness.app));
    let id = "e2e-lifecycle";

    expect_ok(
        open(&harness, id, "ok.local", 2022, "tester"),
        "open session",
    );
    let banner = events.wait_data(id, "FAKE_SSH_ARGV:", TIMEOUT);
    assert!(
        banner.contains("StrictHostKeyChecking=yes"),
        "missing strict host key option: {banner:?}"
    );
    assert!(banner.contains("-tt"), "missing forced PTY: {banner:?}");
    assert!(
        banner.contains("-p 2022"),
        "missing target port: {banner:?}"
    );
    assert!(
        banner.contains("tester@ok.local"),
        "missing target user/host: {banner:?}"
    );

    expect_ok(
        write(&harness, id, "printf 'WRITE_MARKER\\n'\r"),
        "write marker",
    );
    events.wait_data(id, "WRITE_MARKER", TIMEOUT);

    expect_ok(resize(&harness, id, 120, 40), "resize session");
    expect_ok(write(&harness, id, "stty size\r"), "query terminal size");
    let size_output = events.wait_data(id, "40 120", TIMEOUT);
    assert!(
        size_output.contains("40 120"),
        "resize did not reach the PTY: {size_output:?}"
    );

    expect_ok(close(&harness, id), "close session");
    let exit = events.wait_exit(id, TIMEOUT);
    assert!(
        !exit.success || exit.exit_code.is_some(),
        "unexpected clean exit without status: {exit:?}"
    );
}

#[test]
fn password_auth_uses_askpass_without_argument_leaks() {
    let _guard = test_guard();
    let harness = test_app();
    let mut events = Events::new(listen_session_events(&harness.app));

    let probe = expect_ok(
        invoke(
            &harness,
            "ssh_test_connection",
            json!({
                "request": {
                    "host": "password.local",
                    "port": 22,
                    "user": "tester",
                    "timeoutSecs": 3,
                    "password": "secret"
                }
            }),
        ),
        "password probe",
    );
    assert_eq!(probe["ok"], true, "password probe failed: {probe:?}");

    let id = "e2e-password-auth";
    expect_ok(
        invoke(
            &harness,
            "ssh_session_open",
            json!({
                "request": {
                    "sessionId": id,
                    "host": "password.local",
                    "port": 22,
                    "user": "tester",
                    "cols": 100,
                    "rows": 30,
                    "password": "secret"
                }
            }),
        ),
        "open password session",
    );
    let output = events.wait_data(id, "password accepted", TIMEOUT);
    assert!(
        !output.contains("secret"),
        "password leaked into PTY output: {output:?}"
    );
}

#[test]
fn invalid_targets_sessions_and_inputs_are_rejected() {
    let _guard = test_guard();
    let harness = test_app();

    expect_error(
        open(&harness, "short", "ok.local", 2022, "tester"),
        "Session identifier",
    );
    expect_error(
        open(
            &harness,
            "e2e-invalid-host",
            "-oProxyCommand=bad",
            2022,
            "tester",
        ),
        "Host must not start with '-'",
    );
    expect_error(
        open(&harness, "e2e-invalid-user", "ok.local", 2022, "bad@user"),
        "User contains unsupported characters",
    );
    expect_error(
        open(&harness, "e2e-invalid-port", "ok.local", 0, "tester"),
        "Port must be between 1 and 65535",
    );
    expect_error(write(&harness, "missing-session", "x"), "no longer open");
    expect_error(
        resize(&harness, "missing-session", 80, 24),
        "no longer open",
    );
    expect_ok(
        close(&harness, "missing-session"),
        "closing an unknown session is idempotent",
    );
}

#[test]
fn immediate_exit_and_authentication_failure_are_reported() {
    let _guard = test_guard();
    let harness = test_app();
    let mut events = Events::new(listen_session_events(&harness.app));

    expect_ok(
        open(&harness, "e2e-immediate-exit", "exit.local", 2022, "tester"),
        "open immediate-exit session",
    );
    events.wait_data("e2e-immediate-exit", "immediate exit", TIMEOUT);
    let exit = events.wait_exit("e2e-immediate-exit", TIMEOUT);
    assert_eq!(exit.exit_code, Some(7));
    assert!(!exit.success);
    assert!(exit.error.is_none());

    expect_ok(
        open(&harness, "e2e-auth-failure", "fail.local", 2022, "tester"),
        "open failing session",
    );
    events.wait_data("e2e-auth-failure", "Host key verification failed.", TIMEOUT);
    let exit = events.wait_exit("e2e-auth-failure", TIMEOUT);
    assert_eq!(exit.exit_code, Some(255));
    assert!(!exit.success);
}

#[test]
fn sessions_are_independent_and_close_one_at_a_time() {
    let _guard = test_guard();
    let harness = test_app();
    let mut events = Events::new(listen_session_events(&harness.app));

    expect_ok(
        open(&harness, "e2e-first", "ok.local", 2022, "tester"),
        "open first session",
    );
    expect_ok(
        open(&harness, "e2e-second", "ok.local", 2022, "tester"),
        "open second session",
    );

    events.wait_data("e2e-first", "FAKE_SSH_ARGV:", TIMEOUT);
    events.wait_data("e2e-second", "FAKE_SSH_ARGV:", TIMEOUT);

    expect_ok(
        write(&harness, "e2e-first", "printf 'FIRST\\n'\r"),
        "write first",
    );
    expect_ok(
        write(&harness, "e2e-second", "printf 'SECOND\\n'\r"),
        "write second",
    );
    events.wait_data("e2e-first", "FIRST", TIMEOUT);
    events.wait_data("e2e-second", "SECOND", TIMEOUT);

    expect_ok(close(&harness, "e2e-first"), "close first session");
    events.wait_exit("e2e-first", TIMEOUT);

    expect_ok(
        write(&harness, "e2e-second", "printf 'SECOND_STILL_ALIVE\\n'\r"),
        "write second after first closes",
    );
    events.wait_data("e2e-second", "SECOND_STILL_ALIVE", TIMEOUT);

    expect_ok(close(&harness, "e2e-second"), "close second session");
    events.wait_exit("e2e-second", TIMEOUT);
}

#[test]
fn session_limit_is_enforced_and_cleaned_up() {
    let _guard = test_guard();
    let harness = test_app();
    let mut ids = Vec::new();

    for index in 0..12 {
        let id = format!("e2e-limit-{index}");
        expect_ok(
            open(&harness, &id, "ok.local", 2022, "tester"),
            "open session under limit",
        );
        ids.push(id);
    }

    expect_error(
        open(&harness, "e2e-limit-12", "ok.local", 2022, "tester"),
        "Too many open sessions",
    );

    for id in ids {
        expect_ok(close(&harness, &id), "close limited session");
    }
}

#[test]
fn ssh_config_command_lists_concrete_hosts() {
    let _guard = test_guard();
    let harness = test_app();
    let dir = tempfile::tempdir().expect("create home directory");
    fs::create_dir_all(dir.path().join(".ssh")).expect("create .ssh");
    fs::write(
        dir.path().join(".ssh").join("config"),
        "Host edge\n  HostName edge.example.com\n  User deploy\n  Port 2222\n",
    )
    .expect("write ssh config");

    let previous_home = std::env::var_os("HOME");
    std::env::set_var("HOME", dir.path());
    let result = invoke(&harness, "ssh_config_list", json!({}));
    match previous_home {
        Some(value) => std::env::set_var("HOME", value),
        None => std::env::remove_var("HOME"),
    }

    let value = expect_ok(result, "list ssh config");
    let hosts = value["hosts"].as_array().expect("hosts array");
    assert_eq!(hosts.len(), 1);
    assert_eq!(hosts[0]["alias"], "edge");
    assert_eq!(hosts[0]["hostName"], "edge.example.com");
    assert_eq!(hosts[0]["user"], "deploy");
    assert_eq!(hosts[0]["port"], 2222);
    assert_eq!(value["skippedPatterns"], 0);
}

#[test]
fn known_hosts_command_reads_the_users_openssh_file() {
    let _guard = test_guard();
    let harness = test_app();
    let dir = tempfile::tempdir().expect("create home directory");
    fs::create_dir_all(dir.path().join(".ssh")).expect("create .ssh");
    fs::write(
        dir.path().join(".ssh").join("known_hosts"),
        "edge.example ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIE5hY2h0IGtleQ==\n",
    )
    .expect("write known_hosts");

    let previous_home = std::env::var_os("HOME");
    std::env::set_var("HOME", dir.path());
    let result = invoke(&harness, "known_hosts_list", json!({}));
    match previous_home {
        Some(value) => std::env::set_var("HOME", value),
        None => std::env::remove_var("HOME"),
    }

    let value = expect_ok(result, "list known hosts");
    let entries = value["entries"].as_array().expect("entries array");
    assert_eq!(entries.len(), 1);
    assert_eq!(entries[0]["host"], "edge.example");
    assert_eq!(entries[0]["keyType"], "ssh-ed25519");
    assert_eq!(entries[0]["hashed"], false);
    assert_eq!(entries[0]["line"], 1);
    assert!(value["path"]
        .as_str()
        .unwrap_or_default()
        .ends_with(".ssh/known_hosts"));
    assert_eq!(value["truncated"], false);
}

#[test]
fn capability_and_auth_probes_work_through_the_command_layer() {
    let _guard = test_guard();
    let harness = test_app();

    let capabilities = expect_ok(
        invoke(
            &harness,
            "ssh_probe_capabilities",
            json!({
                "request": {
                    "host": "ok.local",
                    "port": 2022,
                    "user": "tester",
                    "timeoutSecs": 5
                }
            }),
        ),
        "probe capabilities",
    );
    assert_eq!(capabilities["docker"]["available"], true);
    assert_eq!(capabilities["docker"]["version"], "27.5.1");
    assert_eq!(capabilities["kubernetes"]["available"], true);
    assert_eq!(capabilities["kubernetes"]["version"], "v1.31.2");
    assert_eq!(capabilities["kubernetes"]["context"], "e2e-context");
    assert_eq!(capabilities["kubernetes"]["namespace"], "e2e-namespace");

    expect_error(
        invoke(
            &harness,
            "ssh_probe_capabilities",
            json!({
                "request": {
                    "host": "fail.local",
                    "port": 2022,
                    "user": "tester",
                    "timeoutSecs": 5
                }
            }),
        ),
        "Host key verification failed.",
    );

    let healthy = expect_ok(
        invoke(
            &harness,
            "ssh_test_connection",
            json!({
                "request": {
                    "host": "ok.local",
                    "port": 2022,
                    "user": "tester",
                    "timeoutSecs": 5
                }
            }),
        ),
        "test healthy connection",
    );
    assert_eq!(healthy["ok"], true);
    assert_eq!(healthy["exitCode"], 0);

    let failing = expect_ok(
        invoke(
            &harness,
            "ssh_test_connection",
            json!({
                "request": {
                    "host": "fail.local",
                    "port": 2022,
                    "user": "tester",
                    "timeoutSecs": 5
                }
            }),
        ),
        "test failing connection",
    );
    assert_eq!(failing["ok"], false);
    assert_eq!(failing["exitCode"], 255);
    assert!(
        failing["stderr"]
            .as_str()
            .unwrap_or_default()
            .contains("Host key verification failed."),
        "missing stderr in {failing:?}"
    );
}

const FAKE_SSH_SCRIPT: &str = r#"#!/bin/sh
printf 'FAKE_SSH_ARGV:%s\n' "$*"
case "$*" in
  *fail.local*)
    printf 'Host key verification failed.\n' >&2
    exit 255
    ;;
  *slow.local*)
    sleep 30
    exit 0
    ;;
  *exit.local*)
    printf 'immediate exit\n'
    exit 7
    ;;
esac
case "$*" in
  *__PD_DOCKER__*)
    printf '__PD_DOCKER__\nDocker version 27.5.1, build e2e\n__PD_KUBECTL__\nClient Version: v1.31.2\n__PD_CONTEXT__\ne2e-context\n__PD_NAMESPACE__\ne2e-namespace\n'
    exit 0
    ;;
esac
case "$*" in
  *password.local*)
    if [ -z "$SSH_ASKPASS" ]; then
      printf 'askpass missing\n' >&2
      exit 255
    fi
    answer=$("$SSH_ASKPASS")
    if [ "$answer" != "secret" ]; then
      printf 'askpass mismatch\n' >&2
      exit 255
    fi
    printf 'password accepted\n'
    exit 0
    ;;
esac
case "$*" in
  *" true")
    exit 0
    ;;
esac
exec /bin/sh
"#;
