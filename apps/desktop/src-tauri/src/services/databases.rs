use std::collections::{HashMap, HashSet};

use serde::{Deserialize, Serialize};

use crate::security::validation;
use crate::transport::{openssh::OpenSshTransport, SshTarget};

const MARKERS: [&str; 8] = [
    "__PD_PG__",
    "__PD_MYSQL__",
    "__PD_REDIS__",
    "__PD_MONGO__",
    "__PD_CLIENTS__",
    "__PD_PROCS__",
    "__PD_LISTEN__",
    "__PD_SOCKETS__",
];

const DATABASE_SCRIPT: &str = r#"printf '__PD_PG__\n'
for bin in postgres /usr/lib/postgresql/*/bin/postgres /usr/pgsql-*/bin/postgres; do
  if [ -x "$bin" ]; then "$bin" --version 2>/dev/null; break; fi
done
printf '__PD_MYSQL__\n'
if command -v mysqld >/dev/null 2>&1; then
  mysqld --version 2>/dev/null
elif command -v mariadbd >/dev/null 2>&1; then
  mariadbd --version 2>/dev/null
fi
printf '__PD_REDIS__\n'
if command -v redis-server >/dev/null 2>&1; then redis-server --version 2>/dev/null; fi
printf '__PD_MONGO__\n'
if command -v mongod >/dev/null 2>&1; then mongod --version 2>/dev/null | head -n 1; fi
printf '__PD_CLIENTS__\n'
for bin in psql mysql mariadb redis-cli mongosh mongo; do
  if command -v "$bin" >/dev/null 2>&1; then echo "$bin"; fi
done
printf '__PD_PROCS__\n'
ps -eo comm= 2>/dev/null | sort -u || true
printf '__PD_LISTEN__\n'
ss -lntp 2>/dev/null || ss -lnt 2>/dev/null || netstat -lntp 2>/dev/null || netstat -lnt 2>/dev/null || true
printf '__PD_SOCKETS__\n'
for socket in /var/run/postgresql/.s.PGSQL.* /tmp/.s.PGSQL.* /var/run/mysqld/mysqld.sock /run/mysqld/mysqld.sock /tmp/mysql.sock; do
  if [ -S "$socket" ]; then echo "$socket"; fi
done
"#;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DatabaseScanRequest {
    pub host: String,
    pub port: u16,
    pub user: String,
    pub timeout_secs: Option<u64>,
    #[serde(default)]
    pub identity_file: Option<String>,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DatabaseInstance {
    pub id: String,
    pub engine: String,
    pub label: String,
    pub version: Option<String>,
    pub status: String,
    pub address: String,
    pub host: String,
    pub port: Option<u16>,
    pub socket: Option<String>,
    pub client: Option<String>,
    pub client_command: Option<String>,
    pub process_running: bool,
    pub port_listening: bool,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DatabaseScanResult {
    pub databases: Vec<DatabaseInstance>,
    pub duration_ms: u64,
}

pub async fn scan(request: DatabaseScanRequest) -> Result<DatabaseScanResult, String> {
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
        .run_fixed(&target, DATABASE_SCRIPT)
        .await
        .map_err(|error| error.to_string())?;

    if !output.ok {
        let detail = output.stderr.trim();
        return Err(if detail.is_empty() {
            format!(
                "Database scan exited with code {}.",
                output
                    .exit_code
                    .map(|code| code.to_string())
                    .unwrap_or_else(|| "unknown".to_string())
            )
        } else {
            detail.to_string()
        });
    }

    Ok(parse_scan(
        &output.stdout,
        started.elapsed().as_millis() as u64,
    ))
}

struct Sections<'a> {
    values: HashMap<&'a str, String>,
}

impl<'a> Sections<'a> {
    fn parse(stdout: &'a str) -> Self {
        let mut values: HashMap<&str, String> = HashMap::new();
        let mut current: Option<&str> = None;

        for raw_line in stdout.lines() {
            let line = raw_line.trim();
            if let Some(marker) = MARKERS.iter().find(|marker| **marker == line) {
                current = Some(marker);
                values.entry(marker).or_default();
                continue;
            }
            if let Some(marker) = current {
                values
                    .entry(marker)
                    .or_default()
                    .push_str(raw_line.trim_end());
                values.entry(marker).or_default().push('\n');
            }
        }

        Self { values }
    }

    fn get(&self, marker: &str) -> &str {
        self.values.get(marker).map(String::as_str).unwrap_or("")
    }
}

#[derive(Debug, Clone, Copy)]
struct ListenPort {
    port: u16,
    line: usize,
}

fn parse_scan(stdout: &str, duration_ms: u64) -> DatabaseScanResult {
    let sections = Sections::parse(stdout);
    let clients = parse_set(sections.get("__PD_CLIENTS__"));
    let processes = parse_set(sections.get("__PD_PROCS__"));
    let sockets = parse_set(sections.get("__PD_SOCKETS__"));
    let listens = parse_listens(sections.get("__PD_LISTEN__"));
    let listen_lines = sections
        .get("__PD_LISTEN__")
        .lines()
        .map(|line| line.to_ascii_lowercase())
        .collect::<Vec<_>>();

    let mut databases = Vec::new();

    let pg_socket = sockets
        .iter()
        .find(|socket| socket.contains(".s.PGSQL."))
        .cloned();
    let pg_version = parse_version(sections.get("__PD_PG__"), &["PostgreSQL)"]);
    let pg_process = processes.contains("postgres");
    let pg_port = best_port(&listens, &listen_lines, &["postgres"], "postgres", 5432);
    if pg_version.is_some() || pg_process || pg_port.is_some() || pg_socket.is_some() {
        let client = clients.contains("psql").then(|| "psql".to_string());
        let port = pg_port;
        let running = pg_process || port.is_some() || pg_socket.is_some();
        let address = endpoint(port, pg_socket.as_deref());
        let client_command = client.as_ref().map(|client| {
            let port = port.unwrap_or(5432);
            if let Some(socket) = pg_socket.as_deref() {
                let directory = socket.rsplit_once('/').map(|(dir, _)| dir).unwrap_or(".");
                format!("{client} -h \"{directory}\" -p {port} -U postgres")
            } else {
                format!("{client} -h 127.0.0.1 -p {port} -U postgres")
            }
        });
        databases.push(DatabaseInstance {
            id: format!("postgresql:{address}"),
            engine: "postgresql".to_string(),
            label: "PostgreSQL".to_string(),
            version: pg_version,
            status: if running { "running" } else { "installed" }.to_string(),
            address,
            host: "127.0.0.1".to_string(),
            port,
            socket: pg_socket,
            client,
            client_command,
            process_running: pg_process,
            port_listening: port.is_some(),
        });
    }

    let mysql_version = sections
        .get("__PD_MYSQL__")
        .lines()
        .map(str::trim)
        .find(|line| !line.is_empty());
    let mysql_process = processes.contains("mysqld") || processes.contains("mariadbd");
    let mysql_port = best_port(
        &listens,
        &listen_lines,
        &["mysqld", "mariadbd"],
        "mysql",
        3306,
    );
    let mysql_socket = sockets
        .iter()
        .find(|socket| socket.ends_with("mysqld.sock") || socket.ends_with("mysql.sock"))
        .cloned();
    if mysql_version.is_some() || mysql_process || mysql_port.is_some() || mysql_socket.is_some() {
        let maria = mysql_version
            .map(|line| line.to_ascii_lowercase().contains("mariadb"))
            .unwrap_or(false)
            || processes.contains("mariadbd");
        let engine = if maria { "mariadb" } else { "mysql" }.to_string();
        let label = if maria { "MariaDB" } else { "MySQL" }.to_string();
        let client = if maria {
            clients
                .contains("mariadb")
                .then(|| "mariadb".to_string())
                .or_else(|| clients.contains("mysql").then(|| "mysql".to_string()))
        } else {
            clients
                .contains("mysql")
                .then(|| "mysql".to_string())
                .or_else(|| clients.contains("mariadb").then(|| "mariadb".to_string()))
        };
        let port = mysql_port;
        let running = mysql_process || port.is_some() || mysql_socket.is_some();
        let version = mysql_version.map(parse_mysql_version);
        let address = endpoint(port, mysql_socket.as_deref());
        let client_command = client.as_ref().map(|client| {
            if let Some(socket) = mysql_socket.as_deref() {
                format!("{client} -S \"{socket}\" -u root -p")
            } else {
                format!(
                    "{client} -h 127.0.0.1 -P {} -u root -p",
                    port.unwrap_or(3306)
                )
            }
        });
        databases.push(DatabaseInstance {
            id: format!("{engine}:{address}"),
            engine,
            label,
            version,
            status: if running { "running" } else { "installed" }.to_string(),
            address,
            host: "127.0.0.1".to_string(),
            port,
            socket: mysql_socket,
            client,
            client_command,
            process_running: mysql_process,
            port_listening: port.is_some(),
        });
    }

    let redis_version = parse_version(sections.get("__PD_REDIS__"), &["v="]);
    let redis_process = processes.contains("redis-server");
    let redis_port = best_port(&listens, &listen_lines, &["redis-server"], "redis", 6379);
    if redis_version.is_some() || redis_process || redis_port.is_some() {
        let client = clients
            .contains("redis-cli")
            .then(|| "redis-cli".to_string());
        let port = redis_port;
        let running = redis_process || port.is_some();
        let address = endpoint(port, None);
        let client_command = client
            .as_ref()
            .map(|client| format!("{client} -h 127.0.0.1 -p {}", port.unwrap_or(6379)));
        databases.push(DatabaseInstance {
            id: format!("redis:{address}"),
            engine: "redis".to_string(),
            label: "Redis".to_string(),
            version: redis_version,
            status: if running { "running" } else { "installed" }.to_string(),
            address,
            host: "127.0.0.1".to_string(),
            port,
            socket: None,
            client,
            client_command,
            process_running: redis_process,
            port_listening: port.is_some(),
        });
    }

    let mongo_version = parse_version(sections.get("__PD_MONGO__"), &["db version v"]);
    let mongo_process = processes.contains("mongod");
    let mongo_port = best_port(&listens, &listen_lines, &["mongod"], "mongo", 27017);
    if mongo_version.is_some() || mongo_process || mongo_port.is_some() {
        let client = clients.contains("mongosh").then(|| "mongosh".to_string());
        let port = mongo_port;
        let running = mongo_process || port.is_some();
        let address = endpoint(port, None);
        let client_command = client
            .as_ref()
            .map(|client| format!("{client} \"mongodb://127.0.0.1:{}\"", port.unwrap_or(27017)));
        databases.push(DatabaseInstance {
            id: format!("mongodb:{address}"),
            engine: "mongodb".to_string(),
            label: "MongoDB".to_string(),
            version: mongo_version,
            status: if running { "running" } else { "installed" }.to_string(),
            address,
            host: "127.0.0.1".to_string(),
            port,
            socket: None,
            client,
            client_command,
            process_running: mongo_process,
            port_listening: port.is_some(),
        });
    }

    databases.sort_by(|left, right| {
        let left_running = left.status == "running";
        let right_running = right.status == "running";
        right_running
            .cmp(&left_running)
            .then_with(|| left.label.cmp(&right.label))
    });

    DatabaseScanResult {
        databases,
        duration_ms,
    }
}

fn parse_set(text: &str) -> HashSet<String> {
    text.lines()
        .map(str::trim)
        .filter(|line| !line.is_empty())
        .map(str::to_string)
        .collect()
}

fn parse_listens(text: &str) -> Vec<ListenPort> {
    text.lines()
        .enumerate()
        .filter_map(|(line_index, line)| {
            let local = line.split_whitespace().nth(3)?;
            let port = local.rsplit(':').next()?.parse::<u16>().ok()?;
            Some(ListenPort {
                port,
                line: line_index,
            })
        })
        .collect()
}

fn best_port(
    listens: &[ListenPort],
    lines: &[String],
    process_names: &[&str],
    fallback_name: &str,
    default_port: u16,
) -> Option<u16> {
    let process_port = listens
        .iter()
        .find(|listen| {
            lines
                .get(listen.line)
                .map(|line| {
                    process_names.iter().any(|name| line.contains(name))
                        || line.contains(fallback_name)
                })
                .unwrap_or(false)
        })
        .map(|listen| listen.port);
    if process_port.is_some() {
        return process_port;
    }
    listens
        .iter()
        .find(|listen| listen.port == default_port)
        .map(|listen| listen.port)
}

fn endpoint(port: Option<u16>, socket: Option<&str>) -> String {
    if let Some(port) = port {
        format!("127.0.0.1:{port}")
    } else if let Some(socket) = socket {
        socket.to_string()
    } else {
        "Local service".to_string()
    }
}

fn parse_version(text: &str, markers: &[&str]) -> Option<String> {
    let line = text.lines().map(str::trim).find(|line| !line.is_empty())?;
    for marker in markers {
        if let Some(rest) = line.split(marker).nth(1) {
            let value = rest
                .trim_start_matches([' ', 'v', '=', '(', ')'])
                .split_whitespace()
                .next()
                .unwrap_or("")
                .trim_matches([',', ';']);
            if !value.is_empty() {
                return Some(value.to_string());
            }
        }
    }
    Some(line.chars().take(80).collect())
}

fn parse_mysql_version(line: &str) -> String {
    line.split("Ver ")
        .nth(1)
        .and_then(|rest| rest.split_whitespace().next())
        .map(str::to_string)
        .unwrap_or_else(|| line.chars().take(80).collect())
}

#[cfg(test)]
mod tests {
    use super::*;

    const SAMPLE: &str = r#"__PD_PG__
postgres (PostgreSQL) 16.2 (Ubuntu 16.2-1.pgdg22.04+1)
__PD_MYSQL__
mysqld  Ver 8.0.36-0ubuntu0.22.04.1 for Linux on x86_64 (Ubuntu)
__PD_REDIS__
Redis server v=7.2.4 sha=00000000:0 malloc=jemalloc-5.3.0 bits=64 build=abc
__PD_MONGO__
db version v7.0.5
__PD_CLIENTS__
psql
redis-cli
__PD_PROCS__
mongod
mysqld
postgres
redis-server
sh
__PD_LISTEN__
LISTEN 0 244 127.0.0.1:5432 0.0.0.0:*
LISTEN 0 70 127.0.0.1:3306 0.0.0.0:*
LISTEN 0 70 127.0.0.1:6379 0.0.0.0:*
LISTEN 0 70 127.0.0.1:27017 0.0.0.0:*
__PD_SOCKETS__
/var/run/postgresql/.s.PGSQL.5432
/var/run/mysqld/mysqld.sock
"#;

    #[test]
    fn detects_running_database_servers() {
        let result = parse_scan(SAMPLE, 31);
        assert_eq!(result.databases.len(), 4);
        assert_eq!(result.duration_ms, 31);

        let postgres = result
            .databases
            .iter()
            .find(|database| database.engine == "postgresql")
            .expect("postgres");
        assert_eq!(postgres.status, "running");
        assert_eq!(postgres.version.as_deref(), Some("16.2"));
        assert_eq!(postgres.client.as_deref(), Some("psql"));
        assert!(postgres
            .client_command
            .as_deref()
            .unwrap_or_default()
            .starts_with("psql -h \"/var/run/postgresql\""));

        let mysql = result
            .databases
            .iter()
            .find(|database| database.engine == "mysql")
            .expect("mysql");
        assert_eq!(mysql.version.as_deref(), Some("8.0.36-0ubuntu0.22.04.1"));
        assert_eq!(mysql.client, None);
        assert_eq!(mysql.port, Some(3306));

        let redis = result
            .databases
            .iter()
            .find(|database| database.engine == "redis")
            .expect("redis");
        assert_eq!(redis.version.as_deref(), Some("7.2.4"));
        assert_eq!(redis.client.as_deref(), Some("redis-cli"));

        let mongo = result
            .databases
            .iter()
            .find(|database| database.engine == "mongodb")
            .expect("mongo");
        assert_eq!(mongo.version.as_deref(), Some("7.0.5"));
        assert_eq!(mongo.client, None);
    }

    #[test]
    fn detects_mariadb_and_custom_ports() {
        let output = r#"__PD_MYSQL__
mariadbd  Ver 10.11.6-MariaDB-1 for debian-linux-gnu on x86_64
__PD_CLIENTS__
mariadb
__PD_PROCS__
mariadbd
__PD_LISTEN__
LISTEN 0 80 127.0.0.1:5544 0.0.0.0:* users:(("mariadbd",pid=123,fd=7))
"#;
        let result = parse_scan(output, 9);
        let maria = result.databases.first().expect("mariadb");
        assert_eq!(maria.engine, "mariadb");
        assert_eq!(maria.label, "MariaDB");
        assert_eq!(maria.version.as_deref(), Some("10.11.6-MariaDB-1"));
        assert_eq!(maria.port, Some(5544));
        assert_eq!(maria.client.as_deref(), Some("mariadb"));
    }

    #[test]
    fn returns_empty_when_no_databases_exist() {
        let output = r#"__PD_CLIENTS__
__PD_PROCS__
bash
sshd
__PD_LISTEN__
LISTEN 0 128 0.0.0.0:22 0.0.0.0:*
"#;
        let result = parse_scan(output, 4);
        assert!(result.databases.is_empty());
    }

    #[test]
    fn tolerates_missing_optional_sections() {
        let output = r#"__PD_REDIS__
Redis server v=7.0.15 sha=00000000:0
"#;
        let result = parse_scan(output, 2);
        let redis = result.databases.first().expect("redis");
        assert_eq!(redis.status, "installed");
        assert_eq!(redis.port, None);
        assert!(!redis.process_running);
    }
}
