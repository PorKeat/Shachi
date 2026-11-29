use std::process::Stdio;
use std::time::{Duration, Instant};

use async_trait::async_trait;
use tokio::process::Command;
use tokio::time::timeout;

use super::askpass::{self, AskpassFile};
use super::{RemoteCommandOutput, SshProbeOutput, SshTarget, SshTransport, SshTransportError};

pub struct OpenSshTransport;

impl OpenSshTransport {
    pub async fn probe_with_password(
        &self,
        target: &SshTarget,
        password: &str,
    ) -> Result<SshProbeOutput, SshTransportError> {
        let askpass = AskpassFile::create().map_err(SshTransportError::Askpass)?;
        let started = Instant::now();
        let mut process = base_command_with(target, false);
        process
            .args(["-o", "NumberOfPasswordPrompts=1"])
            .env("SSH_ASKPASS", askpass.path())
            .env("SSH_ASKPASS_REQUIRE", "force")
            .env(askpass::PASSWORD_ENV, password)
            .arg("true")
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::piped())
            .kill_on_drop(true);

        let child = process.spawn().map_err(map_spawn_error)?;
        let output = timeout(
            Duration::from_secs(target.timeout_secs + 2),
            child.wait_with_output(),
        )
        .await
        .map_err(|_| SshTransportError::Timeout)??;

        Ok(SshProbeOutput {
            ok: output.status.success(),
            exit_code: output.status.code(),
            stderr: bounded_stderr(&output.stderr),
            duration_ms: started.elapsed().as_millis() as u64,
        })
    }

    pub async fn run_fixed(
        &self,
        target: &SshTarget,
        command: &str,
    ) -> Result<RemoteCommandOutput, SshTransportError> {
        let mut process = base_command(target);
        process
            .arg(command)
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .kill_on_drop(true);

        let child = process.spawn().map_err(map_spawn_error)?;
        let output = timeout(
            Duration::from_secs(target.timeout_secs + 5),
            child.wait_with_output(),
        )
        .await
        .map_err(|_| SshTransportError::Timeout)??;

        Ok(RemoteCommandOutput {
            ok: output.status.success(),
            exit_code: output.status.code(),
            stdout: bounded_stdout(&output.stdout),
            stderr: bounded_stderr(&output.stderr),
        })
    }
}

#[async_trait]
impl SshTransport for OpenSshTransport {
    async fn probe(&self, target: &SshTarget) -> Result<SshProbeOutput, SshTransportError> {
        let started = Instant::now();
        let mut process = base_command(target);
        process
            .arg("true")
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::piped())
            .kill_on_drop(true);

        let child = process.spawn().map_err(map_spawn_error)?;
        let output = timeout(
            Duration::from_secs(target.timeout_secs + 2),
            child.wait_with_output(),
        )
        .await
        .map_err(|_| SshTransportError::Timeout)??;

        Ok(SshProbeOutput {
            ok: output.status.success(),
            exit_code: output.status.code(),
            stderr: bounded_stderr(&output.stderr),
            duration_ms: started.elapsed().as_millis() as u64,
        })
    }
}

fn base_command(target: &SshTarget) -> Command {
    base_command_with(target, true)
}

fn base_command_with(target: &SshTarget, batch_mode: bool) -> Command {
    let mut command = Command::new("ssh");
    command.args([
        "-T",
        "-o",
        if batch_mode {
            "BatchMode=yes"
        } else {
            "BatchMode=no"
        },
        "-o",
        "StrictHostKeyChecking=yes",
        "-o",
        "ConnectionAttempts=1",
    ]);
    command
        .arg("-o")
        .arg(format!("ConnectTimeout={}", target.timeout_secs));
    command.args([
        "-o",
        "ServerAliveInterval=30",
        "-o",
        "ServerAliveCountMax=1",
        "-o",
        "LogLevel=ERROR",
    ]);
    if let Some(identity_file) = target
        .identity_file
        .as_deref()
        .filter(|path| !path.trim().is_empty())
    {
        command
            .arg("-i")
            .arg(super::expand_identity_file(identity_file))
            .args(["-o", "IdentitiesOnly=yes"]);
    }
    command
        .arg("-p")
        .arg(target.port.to_string())
        .arg(format!("{}@{}", target.user, target.host));
    command
}

fn map_spawn_error(error: std::io::Error) -> SshTransportError {
    if error.kind() == std::io::ErrorKind::NotFound {
        SshTransportError::MissingExecutable
    } else {
        SshTransportError::Io(error)
    }
}

fn bounded_stdout(bytes: &[u8]) -> String {
    let text = String::from_utf8_lossy(bytes);
    text.chars().take(262_144).collect()
}

fn bounded_stderr(bytes: &[u8]) -> String {
    let text = String::from_utf8_lossy(bytes);
    let trimmed = text.trim();
    let count = trimmed.chars().count();
    if count <= 2048 {
        return trimmed.to_string();
    }
    trimmed.chars().skip(count - 2048).collect()
}
