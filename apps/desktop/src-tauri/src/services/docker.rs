use std::collections::{HashMap, HashSet};

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::{
    security::validation,
    transport::{openssh::OpenSshTransport, SshTarget},
};

const PS_MARKER: &str = "__PD_DOCKER_PS__";
const STATS_MARKER: &str = "__PD_DOCKER_STATS__";
const IMAGES_MARKER: &str = "__PD_DOCKER_IMAGES__";
const VOLUMES_MARKER: &str = "__PD_DOCKER_VOLUMES__";
const NETWORKS_MARKER: &str = "__PD_DOCKER_NETWORKS__";
const END_MARKER: &str = "__PD_DOCKER_END__";

const SNAPSHOT_SCRIPT: &str = r#"printf '__PD_DOCKER_PS__\n'
docker ps -a --format '{{json .}}' || exit $?
printf '__PD_DOCKER_STATS__\n'
ids=$(docker ps -q 2>/dev/null || true)
if [ -n "$ids" ]; then docker stats --no-stream --format '{{json .}}' $ids 2>/dev/null || true; fi
printf '__PD_DOCKER_IMAGES__\n'
docker images --format '{{json .}}' 2>/dev/null || true
printf '__PD_DOCKER_VOLUMES__\n'
docker volume ls --format '{{json .}}' 2>/dev/null || true
printf '__PD_DOCKER_NETWORKS__\n'
docker network ls --format '{{json .}}' 2>/dev/null || true
printf '__PD_DOCKER_END__\n'
"#;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DockerTarget {
    pub host: String,
    pub port: u16,
    pub user: String,
    pub timeout_secs: Option<u64>,
    #[serde(default)]
    pub identity_file: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DockerActionRequest {
    #[serde(flatten)]
    pub target: DockerTarget,
    pub container_id: String,
    pub action: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DockerRunRequest {
    #[serde(flatten)]
    pub target: DockerTarget,
    pub name: String,
    pub image: String,
    #[serde(default)]
    pub ports: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DockerPullRequest {
    #[serde(flatten)]
    pub target: DockerTarget,
    pub image: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DockerLogsRequest {
    #[serde(flatten)]
    pub target: DockerTarget,
    pub container_id: String,
    pub tail: Option<u32>,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DockerContainer {
    pub id: String,
    pub name: String,
    pub image: String,
    pub status: String,
    pub cpu: f64,
    pub memory: String,
    pub ports: String,
    pub uptime: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DockerImage {
    pub repository: String,
    pub tag: String,
    pub size: String,
    pub created: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DockerVolume {
    pub name: String,
    pub driver: String,
    pub size: String,
    pub mount: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DockerNetwork {
    pub name: String,
    pub driver: String,
    pub scope: String,
    pub containers: u32,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DockerSnapshot {
    pub containers: Vec<DockerContainer>,
    pub images: Vec<DockerImage>,
    pub volumes: Vec<DockerVolume>,
    pub networks: Vec<DockerNetwork>,
    pub duration_ms: u64,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DockerActionResult {
    pub message: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DockerRunResult {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub container_id: Option<String>,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DockerLogLine {
    pub time: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DockerLogsResult {
    pub lines: Vec<DockerLogLine>,
}

pub async fn snapshot(target: DockerTarget) -> Result<DockerSnapshot, String> {
    let target = target.into_target(30)?;
    let started = std::time::Instant::now();
    let output = run_command(&target, SNAPSHOT_SCRIPT).await?;
    let duration_ms = started.elapsed().as_millis() as u64;
    parse_snapshot(&output, duration_ms)
}

pub async fn container_action(request: DockerActionRequest) -> Result<DockerActionResult, String> {
    match request.action.as_str() {
        "start" | "stop" | "restart" | "unpause" => {}
        _ => return Err("Unsupported container action.".to_string()),
    }
    validate_container_ref(&request.container_id)?;
    let target = request.target.into_target(20)?;
    let command = format!(
        "docker {} {}",
        request.action,
        shell_quote(request.container_id.trim())
    );
    let output = run_command(&target, &command).await?;
    Ok(DockerActionResult {
        message: last_line(&output)
            .unwrap_or_else(|| format!("Container {} completed.", request.action)),
    })
}

pub async fn run_container(request: DockerRunRequest) -> Result<DockerRunResult, String> {
    validate_container_ref(&request.name)?;
    validate_image_ref(&request.image)?;
    let ports = parse_ports(&request.ports)?;

    let target = request.target.into_target(90)?;
    let mut command = format!("docker run -d --name {}", shell_quote(request.name.trim()));
    for port in ports {
        command.push_str(" -p ");
        command.push_str(&shell_quote(&port));
    }
    command.push(' ');
    command.push_str(&shell_quote(request.image.trim()));

    let output = run_command(&target, &command).await?;
    let container_id = output
        .lines()
        .map(str::trim)
        .find(|line| !line.is_empty() && !line.contains(' '))
        .map(str::to_string);
    Ok(DockerRunResult {
        container_id,
        message: format!(
            "Started {} from {}.",
            request.name.trim(),
            request.image.trim()
        ),
    })
}

pub async fn pull_image(request: DockerPullRequest) -> Result<DockerActionResult, String> {
    validate_image_ref(&request.image)?;
    let target = request.target.into_target(120)?;
    let command = format!("docker pull {}", shell_quote(request.image.trim()));
    let output = run_command(&target, &command).await?;
    Ok(DockerActionResult {
        message: last_line(&output).unwrap_or_else(|| format!("Pulled {}.", request.image.trim())),
    })
}

pub async fn container_logs(request: DockerLogsRequest) -> Result<DockerLogsResult, String> {
    validate_container_ref(&request.container_id)?;
    let tail = request.tail.unwrap_or(200).clamp(1, 1_000);
    let target = request.target.into_target(20)?;
    let command = format!(
        "docker logs --tail {} --timestamps {} 2>&1",
        tail,
        shell_quote(request.container_id.trim())
    );
    let output = run_command(&target, &command).await?;
    Ok(DockerLogsResult {
        lines: parse_logs(&output),
    })
}

impl DockerTarget {
    fn into_target(self, default_timeout: u64) -> Result<SshTarget, String> {
        validation::validate_ssh_target(&self.host, self.port, &self.user)?;
        validation::validate_identity_file(self.identity_file.as_deref())?;
        Ok(SshTarget {
            host: self.host,
            port: self.port,
            user: self.user,
            timeout_secs: self.timeout_secs.unwrap_or(default_timeout).clamp(5, 180),
            identity_file: self.identity_file.filter(|path| !path.trim().is_empty()),
        })
    }
}

async fn run_command(target: &SshTarget, command: &str) -> Result<String, String> {
    let output = OpenSshTransport
        .run_fixed(target, command)
        .await
        .map_err(|error| error.to_string())?;
    if !output.ok {
        let detail = output.stderr.trim();
        return Err(if detail.is_empty() {
            format!(
                "Docker command exited with code {}.",
                output
                    .exit_code
                    .map(|code| code.to_string())
                    .unwrap_or_else(|| "unknown".to_string())
            )
        } else {
            detail.to_string()
        });
    }
    Ok(output.stdout)
}

fn parse_snapshot(stdout: &str, duration_ms: u64) -> Result<DockerSnapshot, String> {
    if !stdout.lines().any(|line| line.trim() == END_MARKER) {
        return Err("Docker listing was truncated. Retry with fewer containers.".to_string());
    }

    let mut section = "";
    let mut ps = Vec::new();
    let mut stats = Vec::new();
    let mut image_lines = Vec::new();
    let mut volume_lines = Vec::new();
    let mut network_lines = Vec::new();

    for raw_line in stdout.lines() {
        let line = raw_line.trim();
        match line {
            PS_MARKER => {
                section = PS_MARKER;
                continue;
            }
            STATS_MARKER => {
                section = STATS_MARKER;
                continue;
            }
            IMAGES_MARKER => {
                section = IMAGES_MARKER;
                continue;
            }
            VOLUMES_MARKER => {
                section = VOLUMES_MARKER;
                continue;
            }
            NETWORKS_MARKER => {
                section = NETWORKS_MARKER;
                continue;
            }
            END_MARKER => break,
            _ => {}
        }
        if line.is_empty() {
            continue;
        }
        match section {
            PS_MARKER => ps.extend(parse_json_line(line)),
            STATS_MARKER => stats.extend(parse_json_line(line)),
            IMAGES_MARKER => image_lines.extend(parse_json_line(line)),
            VOLUMES_MARKER => volume_lines.extend(parse_json_line(line)),
            NETWORKS_MARKER => network_lines.extend(parse_json_line(line)),
            _ => {}
        }
    }

    let stats = stats
        .iter()
        .map(|value| DockerStats {
            id: text_field(value, &["ID", "Id", "id"]).unwrap_or_default(),
            name: text_field(value, &["Name", "name"]).unwrap_or_default(),
            cpu: text_field(value, &["CPUPerc", "CpuPerc", "cpuPerc"])
                .and_then(|value| value.trim_end_matches('%').parse::<f64>().ok())
                .unwrap_or(0.0)
                .max(0.0),
            memory: text_field(value, &["MemUsage", "MemUsageBytes", "memUsage"])
                .and_then(|value| value.split('/').next().map(str::trim).map(str::to_string))
                .filter(|value| !value.is_empty())
                .unwrap_or_else(|| "0 B".to_string()),
        })
        .collect::<Vec<_>>();

    let containers = ps
        .iter()
        .filter_map(|value| parse_container(value, &stats))
        .collect::<Vec<_>>();

    let mut network_counts: HashMap<String, u32> = HashMap::new();
    for value in &ps {
        if let Some(networks) = text_field(value, &["Networks", "networks"]) {
            for network in networks.split(',') {
                let network = network.trim();
                if !network.is_empty() {
                    *network_counts.entry(network.to_string()).or_default() += 1;
                }
            }
        }
    }

    let images = image_lines
        .iter()
        .filter_map(parse_image)
        .collect::<Vec<_>>();
    let volumes = volume_lines
        .iter()
        .filter_map(parse_volume)
        .collect::<Vec<_>>();
    let networks = network_lines
        .iter()
        .filter_map(|value| parse_network(value, &network_counts))
        .collect::<Vec<_>>();

    Ok(DockerSnapshot {
        containers,
        images,
        volumes,
        networks,
        duration_ms,
    })
}

struct DockerStats {
    id: String,
    name: String,
    cpu: f64,
    memory: String,
}

fn parse_container(value: &Value, stats: &[DockerStats]) -> Option<DockerContainer> {
    let id = text_field(value, &["ID", "Id", "id"])?;
    let name = text_field(value, &["Names", "Name", "names", "name"])
        .and_then(|value| value.split(',').next().map(str::trim).map(str::to_string))
        .filter(|value| !value.is_empty())?;
    let stat = stats.iter().find(|stat| {
        stat.name == name
            || (!stat.id.is_empty() && (id.starts_with(&stat.id) || stat.id.starts_with(&id)))
    });
    Some(DockerContainer {
        id: id.clone(),
        name,
        image: text_field(value, &["Image", "image"]).unwrap_or_else(|| "—".to_string()),
        status: text_field(value, &["State", "state"])
            .map(|value| value.to_lowercase())
            .unwrap_or_else(|| "unknown".to_string()),
        cpu: stat.map(|stat| stat.cpu).unwrap_or(0.0),
        memory: stat
            .map(|stat| stat.memory.clone())
            .unwrap_or_else(|| "0 B".to_string()),
        ports: format_ports(&text_field(value, &["Ports", "ports"]).unwrap_or_default()),
        uptime: text_field(value, &["RunningFor", "runningFor"]).unwrap_or_else(|| "—".to_string()),
    })
}

fn parse_image(value: &Value) -> Option<DockerImage> {
    let repository = text_field(value, &["Repository", "repository"])?;
    let tag = text_field(value, &["Tag", "tag"]).unwrap_or_else(|| "<none>".to_string());
    Some(DockerImage {
        repository,
        tag,
        size: text_field(value, &["Size", "size"]).unwrap_or_else(|| "—".to_string()),
        created: text_field(value, &["CreatedSince", "createdSince"])
            .unwrap_or_else(|| "—".to_string()),
    })
}

fn parse_volume(value: &Value) -> Option<DockerVolume> {
    let name = text_field(value, &["Name", "name"])?;
    Some(DockerVolume {
        name,
        driver: text_field(value, &["Driver", "driver"]).unwrap_or_else(|| "local".to_string()),
        size: text_field(value, &["Size", "size"])
            .filter(|value| !value.eq_ignore_ascii_case("n/a"))
            .unwrap_or_else(|| "—".to_string()),
        mount: text_field(value, &["Mountpoint", "MountPoint", "mountpoint", "mount"])
            .filter(|value| !value.eq_ignore_ascii_case("n/a"))
            .unwrap_or_else(|| "—".to_string()),
    })
}

fn parse_network(value: &Value, counts: &HashMap<String, u32>) -> Option<DockerNetwork> {
    let name = text_field(value, &["Name", "name"])?;
    Some(DockerNetwork {
        containers: counts.get(&name).copied().unwrap_or(0),
        name,
        driver: text_field(value, &["Driver", "driver"]).unwrap_or_else(|| "bridge".to_string()),
        scope: text_field(value, &["Scope", "scope"]).unwrap_or_else(|| "local".to_string()),
    })
}

fn parse_logs(output: &str) -> Vec<DockerLogLine> {
    output
        .lines()
        .filter_map(|raw_line| {
            let line = raw_line.trim_end_matches('\r');
            if line.is_empty() {
                return None;
            }
            let (raw_time, message) = match line.split_once(' ') {
                Some((first, rest)) if first.len() >= 20 && first.contains('T') => (first, rest),
                _ => ("", line),
            };
            Some(DockerLogLine {
                time: format_log_time(raw_time),
                message: strip_ansi(message),
            })
        })
        .take(1_000)
        .collect()
}

fn strip_ansi(value: &str) -> String {
    let mut output = String::with_capacity(value.len());
    let mut characters = value.chars().peekable();
    while let Some(character) = characters.next() {
        if character == '\x1b' && characters.peek() == Some(&'[') {
            characters.next();
            for next in characters.by_ref() {
                if next.is_ascii_alphabetic() {
                    break;
                }
            }
            continue;
        }
        output.push(character);
    }
    output
}

fn format_log_time(value: &str) -> String {
    let Some((_date, time)) = value.split_once('T') else {
        return value.to_string();
    };
    let time = time.trim_end_matches('Z');
    match time.split_once('.') {
        Some((base, fraction)) => {
            let millis = &fraction[..fraction.len().min(3)];
            format!("{base}.{millis}")
        }
        None => time.to_string(),
    }
}

fn format_ports(raw: &str) -> String {
    let mut seen = HashSet::new();
    let ports = raw
        .split(',')
        .filter_map(|part| {
            let part = part.trim();
            if part.is_empty() {
                return None;
            }
            let Some((host, container)) = part.split_once("->") else {
                return seen.insert(part.to_string()).then_some(part.to_string());
            };
            let host = host.trim();
            let container = container.trim_end_matches("/tcp");
            let host = if let Some(value) = host.strip_prefix("0.0.0.0:") {
                value
            } else if let Some(value) = host.strip_prefix("[::]:") {
                value
            } else {
                host
            };
            let port = format!("{host}→{container}");
            seen.insert(port.clone()).then_some(port)
        })
        .collect::<Vec<_>>();
    if ports.is_empty() {
        "—".to_string()
    } else {
        ports.join(", ")
    }
}

fn parse_json_line(line: &str) -> Option<Value> {
    serde_json::from_str::<Value>(line).ok()
}

fn text_field(value: &Value, keys: &[&str]) -> Option<String> {
    for key in keys {
        let Some(field) = value.get(*key) else {
            continue;
        };
        let text = match field {
            Value::String(value) => value.clone(),
            Value::Number(value) => value.to_string(),
            Value::Bool(value) => value.to_string(),
            _ => continue,
        };
        if !text.trim().is_empty() && text != "<none>" {
            return Some(text.trim().to_string());
        }
    }
    None
}

fn last_line(output: &str) -> Option<String> {
    output
        .lines()
        .map(str::trim)
        .rfind(|line| !line.is_empty())
        .map(|line| line.chars().take(500).collect())
}

fn shell_quote(value: &str) -> String {
    format!("'{}'", value.replace('\'', "'\\''"))
}

fn validate_container_ref(value: &str) -> Result<(), String> {
    let value = value.trim();
    if value.is_empty() || value.len() > 128 {
        return Err("Container name or ID is invalid.".to_string());
    }
    if !value
        .chars()
        .next()
        .is_some_and(|character| character.is_ascii_alphanumeric())
        || !value.chars().all(|character| {
            character.is_ascii_alphanumeric() || matches!(character, '-' | '_' | '.')
        })
    {
        return Err("Container name or ID contains unsupported characters.".to_string());
    }
    Ok(())
}

fn validate_image_ref(value: &str) -> Result<(), String> {
    let value = value.trim();
    if value.is_empty() || value.len() > 255 {
        return Err("Image reference is invalid.".to_string());
    }
    if !value
        .chars()
        .next()
        .is_some_and(|character| character.is_ascii_alphanumeric())
        || !value.chars().all(|character| {
            character.is_ascii_alphanumeric()
                || matches!(character, '.' | '_' | '-' | '/' | ':' | '@')
        })
    {
        return Err("Image reference contains unsupported characters.".to_string());
    }
    Ok(())
}

fn parse_ports(value: &str) -> Result<Vec<String>, String> {
    let mut ports = Vec::new();
    for raw in value.split(',') {
        let raw = raw.trim();
        if raw.is_empty() {
            continue;
        }
        let (spec, protocol) = match raw.rsplit_once('/') {
            Some((spec, protocol)) if protocol.eq_ignore_ascii_case("tcp") => (spec, Some("tcp")),
            Some((spec, protocol)) if protocol.eq_ignore_ascii_case("udp") => (spec, Some("udp")),
            Some(_) => return Err("Port protocol must be tcp or udp.".to_string()),
            None => (raw, None),
        };
        let (host, container) = spec
            .split_once(':')
            .ok_or_else(|| "Ports must use host:container format.".to_string())?;
        let host = host
            .parse::<u16>()
            .ok()
            .filter(|port| *port > 0)
            .ok_or_else(|| "Host port must be between 1 and 65535.".to_string())?;
        let container = container
            .parse::<u16>()
            .ok()
            .filter(|port| *port > 0)
            .ok_or_else(|| "Container port must be between 1 and 65535.".to_string())?;
        ports.push(match protocol {
            Some(protocol) => format!("{host}:{container}/{protocol}"),
            None => format!("{host}:{container}"),
        });
    }
    if ports.len() > 16 {
        return Err("Use no more than 16 port mappings.".to_string());
    }
    Ok(ports)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_real_docker_snapshot_output() {
        let output = format!(
            "{PS_MARKER}\n\
{{\"ID\":\"abc123def456\",\"Names\":\"real-api\",\"Image\":\"registry.local/api:2.0\",\"State\":\"running\",\"Ports\":\"0.0.0.0:8080->80/tcp, [::]:8080->80/tcp\",\"RunningFor\":\"3 days ago\",\"Networks\":\"bridge, app\"}}\n\
{{\"ID\":\"fff999\",\"Names\":\"migrate\",\"Image\":\"registry.local/api:1.9\",\"State\":\"exited\",\"Ports\":\"\",\"RunningFor\":\"2 days ago\",\"Networks\":\"bridge\"}}\n\
{STATS_MARKER}\n\
{{\"ID\":\"abc123def456\",\"Name\":\"real-api\",\"CPUPerc\":\"7.50%\",\"MemUsage\":\"128.4MiB / 1GiB\"}}\n\
{IMAGES_MARKER}\n\
{{\"Repository\":\"registry.local/api\",\"Tag\":\"2.0\",\"Size\":\"184MB\",\"CreatedSince\":\"2 days ago\"}}\n\
{VOLUMES_MARKER}\n\
{{\"Name\":\"app_data\",\"Driver\":\"local\",\"Size\":\"N/A\",\"Mountpoint\":\"/var/lib/docker/volumes/app_data/_data\"}}\n\
{NETWORKS_MARKER}\n\
{{\"Name\":\"bridge\",\"Driver\":\"bridge\",\"Scope\":\"local\"}}\n\
{{\"Name\":\"app\",\"Driver\":\"bridge\",\"Scope\":\"local\"}}\n\
{END_MARKER}\n"
        );

        let snapshot = parse_snapshot(&output, 12).unwrap();
        assert_eq!(snapshot.containers.len(), 2);
        assert_eq!(snapshot.containers[0].name, "real-api");
        assert_eq!(snapshot.containers[0].cpu, 7.5);
        assert_eq!(snapshot.containers[0].memory, "128.4MiB");
        assert_eq!(snapshot.containers[0].ports, "8080→80");
        assert_eq!(snapshot.containers[0].uptime, "3 days ago");
        assert_eq!(snapshot.containers[1].status, "exited");
        assert_eq!(snapshot.images[0].repository, "registry.local/api");
        assert_eq!(
            snapshot.volumes[0].mount,
            "/var/lib/docker/volumes/app_data/_data"
        );
        assert_eq!(snapshot.volumes[0].size, "—");
        assert_eq!(snapshot.networks[0].containers, 2);
        assert_eq!(snapshot.networks[1].containers, 1);
    }

    #[test]
    fn ignores_truncated_snapshots() {
        let error = parse_snapshot(&format!("{PS_MARKER}\n{{}}\n"), 1).unwrap_err();
        assert!(error.contains("truncated"));
    }

    #[test]
    fn validates_docker_inputs() {
        assert!(validate_container_ref("abc123def456").is_ok());
        assert!(validate_container_ref("real-api_1").is_ok());
        assert!(validate_container_ref("-bad").is_err());
        assert!(validate_container_ref("bad name").is_err());
        assert!(validate_image_ref("registry.local:5000/team/api:2.0").is_ok());
        assert!(validate_image_ref("bad image").is_err());
        assert_eq!(parse_ports("8080:80").unwrap(), vec!["8080:80"]);
        assert_eq!(
            parse_ports("8080:80, 5353:53/udp").unwrap(),
            vec!["8080:80", "5353:53/udp"]
        );
        assert!(parse_ports("8080").is_err());
        assert!(parse_ports("0:80").is_err());
        assert_eq!(format_ports("80/tcp"), "80/tcp");
        assert_eq!(
            format_ports("80/tcp, 10.1.0.24:443->443/tcp, 10.1.0.24:8443->443/tcp"),
            "80/tcp, 10.1.0.24:443→443, 10.1.0.24:8443→443"
        );
    }

    #[test]
    fn parses_container_logs_without_fake_levels() {
        let lines = parse_logs("2026-11-29T08:00:00.123456789Z started server\nplain message\n");
        assert_eq!(lines[0].time, "08:00:00.123");
        assert_eq!(lines[0].message, "started server");
        assert_eq!(lines[1].time, "");
        assert_eq!(lines[1].message, "plain message");

        let colored = parse_logs("2026-11-29T08:00:02.000Z \u{1b}[31merror\u{1b}[0m line\n");
        assert_eq!(colored[0].message, "error line");
    }
}
