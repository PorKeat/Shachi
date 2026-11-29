pub mod askpass;
pub mod openssh;

use async_trait::async_trait;
use serde::Serialize;

#[derive(Debug, Clone)]
pub struct SshTarget {
    pub host: String,
    pub port: u16,
    pub user: String,
    pub timeout_secs: u64,
    pub identity_file: Option<String>,
}

pub fn expand_identity_file(path: &str) -> String {
    if let Some(rest) = path.strip_prefix("~/") {
        if let Ok(home) = std::env::var("HOME") {
            return std::path::Path::new(&home).join(rest).display().to_string();
        }
    }
    path.to_string()
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SshProbeOutput {
    pub ok: bool,
    pub exit_code: Option<i32>,
    pub stderr: String,
    pub duration_ms: u64,
}

#[derive(Debug, Clone)]
pub struct RemoteCommandOutput {
    pub ok: bool,
    pub exit_code: Option<i32>,
    pub stdout: String,
    pub stderr: String,
}

#[derive(Debug, thiserror::Error)]
pub enum SshTransportError {
    #[error("OpenSSH is not installed or not available in PATH")]
    MissingExecutable,
    #[error("SSH connection timed out")]
    Timeout,
    #[error("SSH process failed: {0}")]
    Io(#[from] std::io::Error),
    #[error("SSH askpass failed: {0}")]
    Askpass(String),
}

#[async_trait]
pub trait SshTransport: Send + Sync {
    async fn probe(&self, target: &SshTarget) -> Result<SshProbeOutput, SshTransportError>;
}
