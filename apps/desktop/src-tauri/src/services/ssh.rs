use serde::{Deserialize, Serialize};

use crate::security::validation;
use crate::transport::{openssh::OpenSshTransport, SshProbeOutput, SshTarget, SshTransport};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SshTestRequest {
    pub host: String,
    pub port: u16,
    pub user: String,
    pub timeout_secs: Option<u64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SshTestResult {
    pub ok: bool,
    pub exit_code: Option<i32>,
    pub stderr: String,
    pub duration_ms: u64,
}

impl From<SshProbeOutput> for SshTestResult {
    fn from(output: SshProbeOutput) -> Self {
        Self {
            ok: output.ok,
            exit_code: output.exit_code,
            stderr: output.stderr,
            duration_ms: output.duration_ms,
        }
    }
}

pub async fn test_connection(request: SshTestRequest) -> Result<SshTestResult, String> {
    validation::validate_ssh_target(&request.host, request.port, &request.user)?;

    let target = SshTarget {
        host: request.host,
        port: request.port,
        user: request.user,
        timeout_secs: request.timeout_secs.unwrap_or(8).clamp(3, 30),
    };

    let output = OpenSshTransport
        .probe(&target)
        .await
        .map_err(|error| error.to_string())?;

    Ok(output.into())
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SshCapabilitiesRequest {
    pub host: String,
    pub port: u16,
    pub user: String,
    pub timeout_secs: Option<u64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HostCapability {
    pub available: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub version: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct KubernetesCapability {
    pub available: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub version: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub context: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub namespace: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SshCapabilitiesResult {
    pub docker: HostCapability,
    pub kubernetes: KubernetesCapability,
    pub duration_ms: u64,
}

const CAPABILITY_SCRIPT: &str = r#"printf '__PD_DOCKER__\n'
if command -v docker >/dev/null 2>&1; then docker --version 2>/dev/null | head -n 1; else printf 'missing\n'; fi
printf '__PD_KUBECTL__\n'
if command -v kubectl >/dev/null 2>&1; then kubectl version --client 2>/dev/null | head -n 1; else printf 'missing\n'; fi
printf '__PD_CONTEXT__\n'
kubectl config current-context 2>/dev/null || true
printf '\n__PD_NAMESPACE__\n'
kubectl config view --minify -o jsonpath='{..namespace}' 2>/dev/null || true
printf '\n'"#;

pub async fn probe_capabilities(
    request: SshCapabilitiesRequest,
) -> Result<SshCapabilitiesResult, String> {
    validation::validate_ssh_target(&request.host, request.port, &request.user)?;

    let target = SshTarget {
        host: request.host,
        port: request.port,
        user: request.user,
        timeout_secs: request.timeout_secs.unwrap_or(10).clamp(5, 30),
    };

    let started = std::time::Instant::now();
    let output = OpenSshTransport
        .run_fixed(&target, CAPABILITY_SCRIPT)
        .await
        .map_err(|error| error.to_string())?;

    if !output.ok {
        let detail = output.stderr.trim();
        return Err(if detail.is_empty() {
            format!(
                "Capability probe exited with code {}.",
                output
                    .exit_code
                    .map(|code| code.to_string())
                    .unwrap_or_else(|| "unknown".to_string())
            )
        } else {
            detail.to_string()
        });
    }

    Ok(parse_capabilities(
        &output.stdout,
        started.elapsed().as_millis() as u64,
    ))
}

#[derive(Default)]
struct CapabilityFields {
    docker: String,
    kubectl: String,
    context: String,
    namespace: String,
}

#[derive(Clone, Copy)]
enum CapabilityField {
    None,
    Docker,
    Kubectl,
    Context,
    Namespace,
}

fn parse_capabilities(stdout: &str, duration_ms: u64) -> SshCapabilitiesResult {
    let mut fields = CapabilityFields::default();
    let mut field = CapabilityField::None;

    for raw_line in stdout.lines() {
        let line = raw_line.trim();
        match line {
            "__PD_DOCKER__" => {
                field = CapabilityField::Docker;
                continue;
            }
            "__PD_KUBECTL__" => {
                field = CapabilityField::Kubectl;
                continue;
            }
            "__PD_CONTEXT__" => {
                field = CapabilityField::Context;
                continue;
            }
            "__PD_NAMESPACE__" => {
                field = CapabilityField::Namespace;
                continue;
            }
            _ => {}
        }
        if line.is_empty() || line == "missing" {
            continue;
        }

        let target = match field {
            CapabilityField::None => continue,
            CapabilityField::Docker => &mut fields.docker,
            CapabilityField::Kubectl => &mut fields.kubectl,
            CapabilityField::Context => &mut fields.context,
            CapabilityField::Namespace => &mut fields.namespace,
        };
        if target.is_empty() {
            *target = bounded_field(line);
        }
    }

    let docker_available = !fields.docker.is_empty();
    let kubernetes_available = !fields.kubectl.is_empty();

    SshCapabilitiesResult {
        docker: HostCapability {
            available: docker_available,
            version: docker_available.then(|| parse_docker_version(&fields.docker)),
        },
        kubernetes: KubernetesCapability {
            available: kubernetes_available,
            version: kubernetes_available.then(|| parse_kubectl_version(&fields.kubectl)),
            context: optional_field(&fields.context),
            namespace: optional_field(&fields.namespace),
        },
        duration_ms,
    }
}

fn bounded_field(value: &str) -> String {
    value.chars().take(160).collect()
}

fn optional_field(value: &str) -> Option<String> {
    let value = value.trim();
    if value.is_empty() {
        None
    } else {
        Some(bounded_field(value))
    }
}

fn parse_docker_version(line: &str) -> String {
    line.split("version ")
        .nth(1)
        .and_then(|rest| rest.split([',', ' ']).next())
        .filter(|value| !value.is_empty())
        .map(str::to_string)
        .unwrap_or_else(|| bounded_field(line))
}

fn parse_kubectl_version(line: &str) -> String {
    line.split("Client Version:")
        .nth(1)
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_string)
        .unwrap_or_else(|| bounded_field(line))
}

#[cfg(test)]
mod capability_tests {
    use super::*;

    #[test]
    fn parses_available_capabilities() {
        let output = "__PD_DOCKER__\nDocker version 27.5.1, build abc\n__PD_KUBECTL__\nClient Version: v1.31.2\n__PD_CONTEXT__\nprod-ap-southeast-1\n__PD_NAMESPACE__\npayments\n";
        let result = parse_capabilities(output, 12);
        assert!(result.docker.available);
        assert_eq!(result.docker.version.as_deref(), Some("27.5.1"));
        assert!(result.kubernetes.available);
        assert_eq!(result.kubernetes.version.as_deref(), Some("v1.31.2"));
        assert_eq!(
            result.kubernetes.context.as_deref(),
            Some("prod-ap-southeast-1")
        );
        assert_eq!(result.kubernetes.namespace.as_deref(), Some("payments"));
    }

    #[test]
    fn parses_missing_capabilities() {
        let output = "__PD_DOCKER__\nmissing\n__PD_KUBECTL__\nmissing\n__PD_CONTEXT__\n\n__PD_NAMESPACE__\n\n";
        let result = parse_capabilities(output, 8);
        assert!(!result.docker.available);
        assert!(result.docker.version.is_none());
        assert!(!result.kubernetes.available);
        assert!(result.kubernetes.context.is_none());
    }

    #[test]
    fn ignores_noise_before_markers() {
        let output = "Welcome to the server\n__PD_DOCKER__\nDocker version 25.0.3+build, build x\n__PD_KUBECTL__\nmissing\n";
        let result = parse_capabilities(output, 4);
        assert!(result.docker.available);
        assert_eq!(result.docker.version.as_deref(), Some("25.0.3+build"));
        assert!(!result.kubernetes.available);
    }
}
