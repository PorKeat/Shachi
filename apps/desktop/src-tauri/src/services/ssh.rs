use serde::{Deserialize, Serialize};

use crate::security::validation;
use crate::transport::{openssh::OpenSshTransport, SshProbeOutput, SshTarget, SshTransport};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SshTestRequest {
    pub host: String,
    pub port: u16,
    pub user: String,
    pub timeout_secs: Option<u64>,
    #[serde(default)]
    pub password: Option<String>,
    #[serde(default)]
    pub identity_file: Option<String>,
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
    validation::validate_identity_file(request.identity_file.as_deref())?;

    let target = SshTarget {
        host: request.host,
        port: request.port,
        user: request.user,
        timeout_secs: request.timeout_secs.unwrap_or(8).clamp(3, 30),
        identity_file: request.identity_file.filter(|path| !path.trim().is_empty()),
    };

    let output = match request.password.filter(|password| !password.is_empty()) {
        Some(password) => OpenSshTransport
            .probe_with_password(&target, &password)
            .await
            .map_err(|error| error.to_string())?,
        None => OpenSshTransport
            .probe(&target)
            .await
            .map_err(|error| error.to_string())?,
    };

    Ok(output.into())
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SshCapabilitiesRequest {
    pub host: String,
    pub port: u16,
    pub user: String,
    pub timeout_secs: Option<u64>,
    #[serde(default)]
    pub identity_file: Option<String>,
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

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SystemInfo {
    pub name: String,
    pub distro: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub version: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub kernel: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SshCapabilitiesResult {
    pub docker: HostCapability,
    pub kubernetes: KubernetesCapability,
    pub system: SystemInfo,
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
    validation::validate_identity_file(request.identity_file.as_deref())?;

    let target = SshTarget {
        host: request.host,
        port: request.port,
        user: request.user,
        timeout_secs: request.timeout_secs.unwrap_or(10).clamp(5, 30),
        identity_file: request.identity_file.filter(|path| !path.trim().is_empty()),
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
    os_release: String,
    uname: String,
}

#[derive(Clone, Copy)]
enum CapabilityField {
    None,
    Docker,
    Kubectl,
    Context,
    Namespace,
    OsRelease,
    Uname,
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
            "__PD_OS_RELEASE__" => {
                field = CapabilityField::OsRelease;
                continue;
            }
            "__PD_UNAME__" => {
                field = CapabilityField::Uname;
                continue;
            }
            _ => {}
        }
        if line.is_empty() || line == "missing" {
            continue;
        }

        match field {
            CapabilityField::None => continue,
            CapabilityField::OsRelease => {
                if fields.os_release.len() < 4096 {
                    fields.os_release.push_str(line);
                    fields.os_release.push('\n');
                }
            }
            CapabilityField::Uname => {
                if fields.uname.is_empty() {
                    fields.uname = bounded_field(line);
                }
            }
            _ => {
                let target = match field {
                    CapabilityField::Docker => &mut fields.docker,
                    CapabilityField::Kubectl => &mut fields.kubectl,
                    CapabilityField::Context => &mut fields.context,
                    CapabilityField::Namespace => &mut fields.namespace,
                    CapabilityField::None | CapabilityField::OsRelease | CapabilityField::Uname => {
                        continue
                    }
                };
                if target.is_empty() {
                    *target = bounded_field(line);
                }
            }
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
        system: parse_system(&fields.os_release, &fields.uname),
        duration_ms,
    }
}

fn os_release_value(text: &str, key: &str) -> Option<String> {
    text.lines().find_map(|line| {
        let (name, value) = line.split_once('=')?;
        if name.trim() != key {
            return None;
        }
        let value = value.trim().trim_matches('"').trim_matches('\'');
        (!value.is_empty()).then(|| value.to_string())
    })
}

fn normalize_distro(id: &str, id_like: &str, name: &str) -> String {
    let candidates = [
        id.to_ascii_lowercase(),
        id_like
            .split_whitespace()
            .next()
            .unwrap_or_default()
            .to_ascii_lowercase(),
        name.to_ascii_lowercase(),
    ];
    for candidate in candidates {
        let value = candidate.as_str();
        let distro = if value == "ubuntu" || value.contains("ubuntu") {
            "ubuntu"
        } else if value == "debian" || value.contains("debian") {
            "debian"
        } else if value == "fedora" || value.contains("fedora") {
            "fedora"
        } else if value == "arch" || value == "archlinux" || value.contains("arch linux") {
            "archlinux"
        } else if value == "alpine" || value.contains("alpine") {
            "alpinelinux"
        } else if value == "centos" || value.contains("centos") {
            "centos"
        } else if value == "rhel" || value == "redhat" || value.contains("red hat") {
            "redhat"
        } else if value == "rocky" || value.contains("rocky") {
            "rockylinux"
        } else if value == "alma" || value == "almalinux" || value.contains("alma") {
            "almalinux"
        } else if value == "opensuse" || value.starts_with("opensuse") || value.contains("suse") {
            "opensuse"
        } else if value == "linuxmint" || value.contains("mint") {
            "linuxmint"
        } else if value == "kali" || value.contains("kali") {
            "kalilinux"
        } else if value == "manjaro" || value.contains("manjaro") {
            "manjaro"
        } else if value == "gentoo" || value.contains("gentoo") {
            "gentoo"
        } else if value == "nixos" || value.contains("nixos") {
            "nixos"
        } else if value == "raspbian" || value.contains("raspbian") || value.contains("raspberry") {
            "raspberrypi"
        } else if value == "amzn" || value.contains("amazon") {
            "amazon"
        } else if value == "darwin" || value.contains("macos") || value.contains("mac os") {
            "apple"
        } else if value.contains("windows") || value.contains("mingw") {
            "windows"
        } else if value.contains("linux") {
            "linux"
        } else {
            continue;
        };
        return distro.to_string();
    }
    "unknown".to_string()
}

fn parse_system(os_release: &str, uname: &str) -> SystemInfo {
    let id = os_release_value(os_release, "ID").unwrap_or_default();
    let id_like = os_release_value(os_release, "ID_LIKE").unwrap_or_default();
    let name = os_release_value(os_release, "PRETTY_NAME")
        .or_else(|| os_release_value(os_release, "NAME"))
        .unwrap_or_default();
    let version = os_release_value(os_release, "VERSION_ID")
        .or_else(|| os_release_value(os_release, "VERSION"));
    let kernel = uname
        .lines()
        .map(str::trim)
        .find(|value| !value.is_empty())
        .map(bounded_field);
    let mut distro = normalize_distro(&id, &id_like, &name);

    let mut system_name = name;
    if system_name.is_empty() {
        let platform = uname.split_whitespace().next().unwrap_or_default();
        system_name = match platform {
            "Darwin" => "macOS".to_string(),
            "Linux" => "Linux".to_string(),
            "" => "Unknown".to_string(),
            other => other.to_string(),
        };
        if distro == "unknown" {
            distro = normalize_distro("", "", &system_name);
        }
    }

    SystemInfo {
        name: system_name,
        distro,
        version: version.filter(|value| !value.is_empty()),
        kernel: kernel.filter(|value| !value.is_empty()),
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

#[cfg(test)]
mod system_tests {
    use super::*;

    #[test]
    fn parses_linux_distribution() {
        let output = "\
__PD_OS_RELEASE__
NAME=\"Ubuntu\"
ID=ubuntu
ID_LIKE=debian
VERSION_ID=\"24.04\"
PRETTY_NAME=\"Ubuntu 24.04.1 LTS\"
__PD_UNAME__
Linux 6.8.0-45-generic aarch64
";
        let result = parse_capabilities(output, 8);
        assert_eq!(result.system.name, "Ubuntu 24.04.1 LTS");
        assert_eq!(result.system.distro, "ubuntu");
        assert_eq!(result.system.version.as_deref(), Some("24.04"));
        assert_eq!(
            result.system.kernel.as_deref(),
            Some("Linux 6.8.0-45-generic aarch64")
        );
    }

    #[test]
    fn falls_back_to_uname_without_os_release() {
        let output = "\
__PD_OS_RELEASE__
unknown
__PD_UNAME__
Darwin 25.0.0 arm64
";
        let result = parse_capabilities(output, 8);
        assert_eq!(result.system.name, "macOS");
        assert_eq!(result.system.distro, "apple");
        assert_eq!(result.system.kernel.as_deref(), Some("Darwin 25.0.0 arm64"));
    }
}
