use std::{path::PathBuf, process::Stdio, time::Duration};

use serde::{Deserialize, Serialize};
use tokio::{io::AsyncWriteExt, process::Command, time::timeout};

use crate::security::validation;
use crate::transport::expand_identity_file;

const MAX_ENTRIES: usize = 1_000;
const MAX_FILE_BYTES: u64 = 1024 * 1024;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RemotePathRequest {
    pub host: String,
    pub port: u16,
    pub user: String,
    #[serde(default)]
    pub path: String,
    #[serde(default)]
    pub identity_file: Option<String>,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct RemoteFileEntry {
    pub name: String,
    pub path: String,
    pub kind: String,
    pub size: String,
    pub modified: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct RemoteListResult {
    pub path: String,
    pub files: Vec<RemoteFileEntry>,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct RemoteFileContent {
    pub path: String,
    pub content: String,
    pub truncated: bool,
}

pub async fn list(request: RemotePathRequest) -> Result<RemoteListResult, String> {
    validation::validate_ssh_target(&request.host, request.port, &request.user)?;
    validation::validate_identity_file(request.identity_file.as_deref())?;
    let requested = validate_remote_path(&request.path)?;

    let mut script = String::from("pwd\n");
    if !requested.is_empty() && requested != "." {
        script.push_str(&format!("cd \"{}\"\n", escape_sftp_path(&requested)?));
    }
    script.push_str("pwd\nls -la\n");

    let output = run_sftp(&request, &script).await?;
    if !output.status.success() {
        let detail = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if detail.is_empty() {
            "SFTP listing failed.".to_string()
        } else {
            detail
        });
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut remote_path = None;
    let mut files = Vec::new();

    for line in stdout.lines() {
        let line = line.trim();
        if let Some(value) = line.strip_prefix("Remote working directory:") {
            let value = value.trim();
            if !value.is_empty() {
                remote_path = Some(value.to_string());
            }
            continue;
        }
        if line.starts_with("sftp>") || line.is_empty() {
            continue;
        }
        if let Some(file) = parse_ls_line(line) {
            files.push(file);
            if files.len() >= MAX_ENTRIES {
                break;
            }
        }
    }

    let path = remote_path.unwrap_or_else(|| {
        if requested.is_empty() {
            ".".to_string()
        } else {
            requested
        }
    });

    let path = path.trim_end_matches('/').to_string();
    for file in &mut files {
        file.path = if path.is_empty() || path == "." {
            file.name.clone()
        } else {
            format!("{}/{}", path.trim_end_matches('/'), file.name)
        };
    }

    Ok(RemoteListResult { path, files })
}

pub async fn read(request: RemotePathRequest) -> Result<RemoteFileContent, String> {
    validation::validate_ssh_target(&request.host, request.port, &request.user)?;
    validation::validate_identity_file(request.identity_file.as_deref())?;
    let path = validate_remote_path(&request.path)?;
    if path.is_empty() {
        return Err("Choose a file to open.".to_string());
    }

    let temp = tempfile::Builder::new()
        .prefix("shachi-remote-file-")
        .tempfile()
        .map_err(|error| format!("Could not prepare a temporary file: {error}"))?;
    let local_path = temp.path().display().to_string();
    let script = format!(
        "get \"{}\" \"{}\"\n",
        escape_sftp_path(&path)?,
        escape_sftp_path(&local_path)?,
    );
    let output = run_sftp(&request, &script).await?;
    if !output.status.success() {
        let detail = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if detail.is_empty() {
            "Could not open the remote file.".to_string()
        } else {
            detail
        });
    }

    let metadata = std::fs::metadata(temp.path())
        .map_err(|error| format!("Could not read the remote file: {error}"))?;
    let truncated = metadata.len() > MAX_FILE_BYTES;
    let bytes = std::fs::read(temp.path())
        .map_err(|error| format!("Could not read the remote file: {error}"))?;
    let bytes = &bytes[..bytes.len().min(MAX_FILE_BYTES as usize)];
    if bytes.contains(&0) {
        return Err("Binary files cannot be opened in the editor.".to_string());
    }
    let content = String::from_utf8(bytes.to_vec())
        .map_err(|_| "The file is not valid UTF-8 text.".to_string())?;

    Ok(RemoteFileContent {
        path,
        content,
        truncated,
    })
}

pub fn list_local(path: Option<String>) -> Result<RemoteListResult, String> {
    let home = std::env::var_os("HOME")
        .filter(|value| !value.is_empty())
        .or_else(|| std::env::var_os("USERPROFILE").filter(|value| !value.is_empty()))
        .map(PathBuf::from)
        .ok_or_else(|| "Could not locate your home directory.".to_string())?;
    let directory = match path.filter(|value| !value.trim().is_empty()) {
        Some(value) if value == "~" => home,
        Some(value) => {
            let candidate = PathBuf::from(value);
            if candidate.is_absolute() {
                candidate
            } else {
                home.join(candidate)
            }
        }
        None => home,
    };

    let mut files = Vec::new();
    let read_dir = std::fs::read_dir(&directory)
        .map_err(|error| format!("Could not read the local folder: {error}"))?;
    for entry in read_dir.flatten().take(MAX_ENTRIES) {
        let name = entry.file_name().to_string_lossy().to_string();
        let Ok(metadata) = entry.metadata() else {
            continue;
        };
        let folder = metadata.is_dir();
        files.push(RemoteFileEntry {
            name: name.clone(),
            path: entry.path().display().to_string(),
            kind: if folder { "folder" } else { "file" }.to_string(),
            size: if folder {
                "—".to_string()
            } else {
                format_size(metadata.len())
            },
            modified: modified_label(&metadata),
        });
    }
    files.sort_by(|left, right| {
        let left_folder = left.kind == "folder";
        let right_folder = right.kind == "folder";
        right_folder
            .cmp(&left_folder)
            .then_with(|| left.name.to_lowercase().cmp(&right.name.to_lowercase()))
    });

    Ok(RemoteListResult {
        path: directory.display().to_string(),
        files,
    })
}

async fn run_sftp(
    request: &RemotePathRequest,
    script: &str,
) -> Result<std::process::Output, String> {
    let mut command = Command::new("sftp");
    command.args([
        "-q",
        "-b",
        "-",
        "-P",
        &request.port.to_string(),
        "-o",
        "BatchMode=yes",
        "-o",
        "StrictHostKeyChecking=yes",
        "-o",
        "ConnectTimeout=8",
        "-o",
        "ServerAliveInterval=15",
        "-o",
        "ServerAliveCountMax=1",
        "-o",
        "LogLevel=ERROR",
    ]);
    if let Some(identity_file) = request
        .identity_file
        .as_deref()
        .filter(|path| !path.trim().is_empty())
    {
        command
            .arg("-i")
            .arg(expand_identity_file(identity_file))
            .args(["-o", "IdentitiesOnly=yes"]);
    }
    let mut child = command
        .arg(format!("{}@{}", request.user, request.host))
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true)
        .spawn()
        .map_err(|error| {
            if error.kind() == std::io::ErrorKind::NotFound {
                "OpenSSH sftp was not found.".to_string()
            } else {
                format!("Could not start sftp: {error}")
            }
        })?;

    if let Some(mut stdin) = child.stdin.take() {
        stdin
            .write_all(script.as_bytes())
            .await
            .map_err(|error| format!("Could not send the SFTP command: {error}"))?;
    }

    timeout(Duration::from_secs(25), child.wait_with_output())
        .await
        .map_err(|_| "SFTP timed out.".to_string())?
        .map_err(|error| format!("SFTP failed: {error}"))
}

fn validate_remote_path(path: &str) -> Result<String, String> {
    let path = path.trim();
    if path.chars().count() > 4096 {
        return Err("Path is too long.".to_string());
    }
    if path
        .chars()
        .any(|character| character.is_control() || character == '\n' || character == '\r')
    {
        return Err("Path must not contain control characters.".to_string());
    }
    Ok(path.to_string())
}

fn escape_sftp_path(path: &str) -> Result<String, String> {
    let path = validate_remote_path(path)?;
    if path.contains('"') {
        return Err("Paths containing quotes are not supported.".to_string());
    }
    Ok(path.replace('\\', "\\\\"))
}

fn parse_ls_line(line: &str) -> Option<RemoteFileEntry> {
    let parts: Vec<&str> = line.split_whitespace().collect();
    if parts.len() < 9 {
        return None;
    }
    let permissions = parts[0];
    if permissions.len() < 10 || !permissions.starts_with(['d', '-', 'l']) {
        return None;
    }
    let name = parts[8..].join(" ");
    if name == "." || name == ".." {
        return None;
    }
    let folder = permissions.starts_with('d');
    let size = if folder {
        "—".to_string()
    } else {
        format_size(parts[4].parse::<u64>().unwrap_or(0))
    };
    Some(RemoteFileEntry {
        name,
        path: String::new(),
        kind: if folder { "folder" } else { "file" }.to_string(),
        size,
        modified: parts[5..8].join(" "),
    })
}

fn format_size(bytes: u64) -> String {
    if bytes < 1024 {
        return format!("{bytes} B");
    }
    let units = ["KB", "MB", "GB", "TB"];
    let mut value = bytes as f64 / 1024.0;
    let mut unit = 0;
    while value >= 1024.0 && unit < units.len() - 1 {
        value /= 1024.0;
        unit += 1;
    }
    if value >= 10.0 {
        format!("{value:.0} {}", units[unit])
    } else {
        format!("{value:.1} {}", units[unit])
    }
}

fn modified_label(metadata: &std::fs::Metadata) -> String {
    metadata
        .modified()
        .ok()
        .map(|time| match time.duration_since(std::time::UNIX_EPOCH) {
            Ok(duration) => format_modified(duration.as_secs() as i64),
            Err(error) => format_modified(-(error.duration().as_secs() as i64)),
        })
        .unwrap_or_else(|| "—".to_string())
}

fn format_modified(seconds: i64) -> String {
    const MONTHS: [&str; 12] = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    let days = seconds.div_euclid(86_400);
    let (year, month, day) = civil_from_days(days);
    format!("{} {} {year}", MONTHS[(month - 1) as usize], day)
}

/// Converts days since the Unix epoch to a civil UTC date.
fn civil_from_days(days: i64) -> (i64, u32, u32) {
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let day_of_era = z - era * 146_097;
    let year_of_era =
        (day_of_era - day_of_era / 1_460 + day_of_era / 36_524 - day_of_era / 146_096) / 365;
    let year = year_of_era + era * 400;
    let day_of_year = day_of_era - (365 * year_of_era + year_of_era / 4 - year_of_era / 100);
    let month_prime = (5 * day_of_year + 2) / 153;
    let day = day_of_year - (153 * month_prime + 2) / 5 + 1;
    let month = if month_prime < 10 {
        month_prime + 3
    } else {
        month_prime - 9
    };
    let year = if month <= 2 { year + 1 } else { year };
    (year, month as u32, day as u32)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn formats_modified_dates() {
        assert_eq!(format_modified(0), "Jan 1 1970");
        assert_eq!(format_modified(1_700_000_000), "Nov 14 2023");
        assert_eq!(format_modified(1_796_000_000), "Nov 30 2026");
    }

    #[test]
    fn parses_sftp_long_listing() {
        let line = "drwxr-xr-x    ? porkeat  porkeat      4096 Oct 31 14:50 src folder";
        let file = parse_ls_line(line).expect("parse file");
        assert_eq!(file.name, "src folder");
        assert_eq!(file.kind, "folder");
        assert_eq!(file.modified, "Oct 31 14:50");

        let line = "-rw-r--r--    ? porkeat  porkeat       123 Nov 29 08:49 README.md";
        let file = parse_ls_line(line).expect("parse file");
        assert_eq!(file.name, "README.md");
        assert_eq!(file.kind, "file");
        assert_eq!(file.size, "123 B");
    }

    #[test]
    fn rejects_control_characters_in_paths() {
        assert!(validate_remote_path("src/readme.md").is_ok());
        assert!(validate_remote_path("src/\nreadme.md").is_err());
        assert!(escape_sftp_path("src/\"quoted\"").is_err());
    }

    #[test]
    fn formats_sizes() {
        assert_eq!(format_size(512), "512 B");
        assert_eq!(format_size(1536), "1.5 KB");
        assert_eq!(format_size(10 * 1024 * 1024), "10 MB");
    }
}
