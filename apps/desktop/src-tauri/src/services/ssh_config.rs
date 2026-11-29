use std::{
    collections::{HashMap, HashSet},
    env, fs,
    io::Read,
    path::{Path, PathBuf},
};

use serde::Serialize;

use crate::security::validation::validate_ssh_target;

const MAX_FILE_BYTES: u64 = 2 * 1024 * 1024;
const MAX_FILES: usize = 32;
const MAX_DEPTH: usize = 4;

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SshConfigHost {
    pub alias: String,
    pub host_name: String,
    pub user: String,
    pub port: u16,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub identity_file: Option<String>,
    pub source: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SshConfigResult {
    pub path: String,
    pub hosts: Vec<SshConfigHost>,
    pub skipped_patterns: usize,
}

pub fn list_ssh_config() -> Result<SshConfigResult, String> {
    let home = env::var_os("HOME")
        .filter(|value| !value.is_empty())
        .or_else(|| env::var_os("USERPROFILE").filter(|value| !value.is_empty()))
        .map(PathBuf::from)
        .ok_or_else(|| "Could not locate your home directory.".to_string())?;
    let default_user = env::var("USER")
        .or_else(|_| env::var("USERNAME"))
        .unwrap_or_default();
    list_ssh_config_in(&home.join(".ssh"), &default_user)
}

fn list_ssh_config_in(ssh_dir: &Path, default_user: &str) -> Result<SshConfigResult, String> {
    let path = ssh_dir.join("config");
    if !path.exists() {
        return Ok(SshConfigResult {
            path: path.display().to_string(),
            hosts: Vec::new(),
            skipped_patterns: 0,
        });
    }

    let root = fs::canonicalize(ssh_dir).unwrap_or_else(|_| ssh_dir.to_path_buf());
    let mut parser = Parser::new(root, default_user);
    parser.parse_file(&path, 0, false)?;

    let skipped_patterns = parser.skipped_patterns;
    Ok(SshConfigResult {
        path: path.display().to_string(),
        hosts: parser.finish(),
        skipped_patterns,
    })
}

#[derive(Debug, Default, Clone)]
struct Block {
    aliases: Vec<String>,
    host_name: Option<String>,
    user: Option<String>,
    port: Option<u16>,
    identity_file: Option<String>,
    skipped: bool,
}

struct Parser {
    root: PathBuf,
    default_user: String,
    visited: HashSet<PathBuf>,
    files: usize,
    hosts: Vec<RawHost>,
    aliases: HashMap<String, usize>,
    skipped_patterns: usize,
    global_user: Option<String>,
    global_port: Option<u16>,
    global_identity: Option<String>,
}

struct RawHost {
    alias: String,
    host_name: Option<String>,
    user: Option<String>,
    port: Option<u16>,
    identity_file: Option<String>,
    source: String,
}

impl Parser {
    fn new(root: PathBuf, default_user: &str) -> Self {
        Self {
            root,
            default_user: default_user.to_string(),
            visited: HashSet::new(),
            files: 0,
            hosts: Vec::new(),
            aliases: HashMap::new(),
            skipped_patterns: 0,
            global_user: None,
            global_port: None,
            global_identity: None,
        }
    }

    fn parse_file(
        &mut self,
        path: &Path,
        depth: usize,
        inherited_skip: bool,
    ) -> Result<(), String> {
        if depth > MAX_DEPTH || self.files >= MAX_FILES {
            return Ok(());
        }
        let canonical = fs::canonicalize(path).unwrap_or_else(|_| path.to_path_buf());
        if !canonical.starts_with(&self.root) {
            return Ok(());
        }
        if !self.visited.insert(canonical.clone()) {
            return Ok(());
        }
        self.files += 1;

        let file = fs::File::open(&canonical)
            .map_err(|error| format!("Could not read SSH config: {error}"))?;
        let mut bytes = Vec::new();
        file.take(MAX_FILE_BYTES)
            .read_to_end(&mut bytes)
            .map_err(|error| format!("Could not read SSH config: {error}"))?;
        let text = String::from_utf8_lossy(&bytes);

        let mut block = Block::default();
        let mut in_match = inherited_skip;

        for raw_line in text.lines() {
            let line = strip_comment(raw_line).trim();
            if line.is_empty() {
                continue;
            }
            let Some((keyword, value)) = split_directive(line) else {
                continue;
            };
            let keyword = keyword.to_ascii_lowercase();
            match keyword.as_str() {
                "host" => {
                    self.commit_block(&mut block, &canonical);
                    block = Block {
                        aliases: value.split_whitespace().map(str::to_string).collect(),
                        ..Block::default()
                    };
                    let has_pattern = block.aliases.iter().any(|alias| {
                        alias.contains('*') || alias.contains('?') || alias.starts_with('!')
                    });
                    if has_pattern {
                        block.skipped = true;
                        self.skipped_patterns += 1;
                    }
                    in_match = false;
                }
                "match" => {
                    self.commit_block(&mut block, &canonical);
                    block = Block {
                        skipped: true,
                        ..Block::default()
                    };
                    self.skipped_patterns += 1;
                    in_match = true;
                }
                "include" if !in_match && !block.skipped => {
                    self.commit_block(&mut block, &canonical);
                    self.parse_includes(value, &canonical, depth)?;
                }
                "hostname" if !in_match && !block.skipped => {
                    if block.host_name.is_none() {
                        block.host_name = Some(value.to_string());
                    }
                }
                "user" if !in_match => {
                    if is_global_block(&block) {
                        if self.global_user.is_none() {
                            self.global_user = Some(value.to_string());
                        }
                    } else if !block.skipped && block.user.is_none() {
                        block.user = Some(value.to_string());
                    }
                }
                "port" if !in_match => {
                    if is_global_block(&block) {
                        if self.global_port.is_none() {
                            self.global_port = value.parse::<u16>().ok().filter(|port| *port > 0);
                        }
                    } else if !block.skipped && block.port.is_none() {
                        block.port = value.parse::<u16>().ok().filter(|port| *port > 0);
                    }
                }
                "identityfile" if !in_match => {
                    let resolved = resolve_value(value, &self.root);
                    if is_global_block(&block) {
                        if self.global_identity.is_none() {
                            self.global_identity = Some(resolved);
                        }
                    } else if !block.skipped && block.identity_file.is_none() {
                        block.identity_file = Some(resolved);
                    }
                }
                _ => {}
            }
        }

        self.commit_block(&mut block, &canonical);
        Ok(())
    }

    fn parse_includes(&mut self, value: &str, current: &Path, depth: usize) -> Result<(), String> {
        for raw in value.split_whitespace() {
            let expanded = resolve_value(raw, &self.root);
            let pattern = if Path::new(&expanded).is_absolute() {
                expanded
            } else {
                current
                    .parent()
                    .unwrap_or(&self.root)
                    .join(&expanded)
                    .display()
                    .to_string()
            };
            let Ok(matches) = glob::glob(&pattern) else {
                continue;
            };
            for entry in matches.flatten() {
                self.parse_file(&entry, depth + 1, false)?;
            }
        }
        Ok(())
    }

    fn commit_block(&mut self, block: &mut Block, source: &Path) {
        if block.aliases.is_empty() || block.skipped {
            *block = Block::default();
            return;
        }
        for alias in block.aliases.drain(..) {
            let key = alias.to_ascii_lowercase();
            if let Some(index) = self.aliases.get(&key).copied() {
                // OpenSSH merges every matching block and keeps the first
                // value for each directive. A split alias block such as
                // `Host mail drive` followed by `Host drive` must therefore
                // gain the later HostName/User/IdentityFile values.
                let existing = &mut self.hosts[index];
                if existing.host_name.is_none() {
                    existing.host_name = block.host_name.clone();
                }
                if existing.user.is_none() {
                    existing.user = block.user.clone();
                }
                if existing.port.is_none() {
                    existing.port = block.port;
                }
                if existing.identity_file.is_none() {
                    existing.identity_file = block.identity_file.clone();
                }
                continue;
            }
            self.aliases.insert(key, self.hosts.len());
            self.hosts.push(RawHost {
                alias,
                host_name: block.host_name.clone(),
                user: block.user.clone(),
                port: block.port,
                identity_file: block.identity_file.clone(),
                source: source.display().to_string(),
            });
        }
        *block = Block::default();
    }

    fn finish(self) -> Vec<SshConfigHost> {
        let default_user = if self.default_user.is_empty() {
            "root".to_string()
        } else {
            self.default_user
        };
        self.hosts
            .into_iter()
            .filter_map(|host| {
                let user = host
                    .user
                    .or_else(|| self.global_user.clone())
                    .unwrap_or_else(|| default_user.clone());
                let port = host.port.or(self.global_port).unwrap_or(22);
                let host_name = host
                    .host_name
                    .map(|value| substitute_tokens(&value, &host.alias, &user, port))
                    .filter(|value| !value.is_empty())
                    .unwrap_or_else(|| host.alias.clone());
                if host_name.contains('%') {
                    return None;
                }
                validate_ssh_target(&host_name, port, &user).ok()?;
                Some(SshConfigHost {
                    alias: host.alias,
                    host_name,
                    user,
                    port,
                    identity_file: host
                        .identity_file
                        .or_else(|| self.global_identity.clone())
                        .map(|value| display_path(&value, &self.root)),
                    source: host.source,
                })
            })
            .collect()
    }
}

fn is_global_block(block: &Block) -> bool {
    block.aliases.len() == 1 && block.aliases[0] == "*"
}

fn strip_comment(line: &str) -> &str {
    let bytes = line.as_bytes();
    for (index, byte) in bytes.iter().enumerate() {
        if *byte == b'#' && (index == 0 || bytes[index - 1].is_ascii_whitespace()) {
            return &line[..index];
        }
    }
    line
}

fn split_directive(line: &str) -> Option<(&str, &str)> {
    let split = line.find(char::is_whitespace)?;
    let keyword = line[..split].trim();
    let value = line[split..].trim();
    if keyword.is_empty() || value.is_empty() {
        return None;
    }
    Some((keyword, value))
}

fn substitute_tokens(value: &str, alias: &str, user: &str, port: u16) -> String {
    value
        .replace("%h", alias)
        .replace("%r", user)
        .replace("%p", &port.to_string())
}

fn resolve_value(value: &str, root: &Path) -> String {
    if value == "~" {
        return root.parent().unwrap_or(root).display().to_string();
    }
    if let Some(rest) = value.strip_prefix("~/") {
        return root
            .parent()
            .unwrap_or(root)
            .join(rest)
            .display()
            .to_string();
    }
    value.to_string()
}

fn display_path(value: &str, root: &Path) -> String {
    let path = Path::new(value);
    let root = root.parent().unwrap_or(root);
    path.strip_prefix(root)
        .map(|relative| format!("~/{}", relative.display()))
        .unwrap_or_else(|_| value.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn write_config(dir: &Path, body: &str) {
        fs::create_dir_all(dir.join(".ssh")).unwrap();
        fs::write(dir.join(".ssh").join("config"), body).unwrap();
    }

    #[test]
    fn parses_concrete_hosts_and_includes() {
        let dir = tempfile::tempdir().unwrap();
        fs::create_dir_all(dir.path().join(".ssh").join("config.d")).unwrap();
        fs::write(
            dir.path().join(".ssh").join("config"),
            "\
Host *
  User deploy
  Port 2222

Host prod api
  HostName prod.example.com
  IdentityFile ~/.ssh/id_ed25519

Include config.d/*
",
        )
        .unwrap();
        fs::write(
            dir.path().join(".ssh").join("config.d").join("staging"),
            "Host staging\n  HostName staging.example.com\n  User ops\n  Port 2200\n",
        )
        .unwrap();

        let result = list_ssh_config_in(&dir.path().join(".ssh"), "fallback").unwrap();
        assert_eq!(result.hosts.len(), 3);
        assert_eq!(result.hosts[0].alias, "prod");
        assert_eq!(result.hosts[0].host_name, "prod.example.com");
        assert_eq!(result.hosts[0].user, "deploy");
        assert_eq!(result.hosts[0].port, 2222);
        assert_eq!(
            result.hosts[0].identity_file.as_deref(),
            Some("~/.ssh/id_ed25519")
        );
        assert_eq!(result.hosts[1].alias, "api");
        assert_eq!(result.hosts[2].alias, "staging");
        assert_eq!(result.hosts[2].user, "ops");
        assert_eq!(result.hosts[2].port, 2200);
    }

    #[test]
    fn merges_split_alias_blocks() {
        let dir = tempfile::tempdir().unwrap();
        write_config(
            dir.path(),
            "\
Host production-mail production-drive
    ControlMaster auto

Host production-mail
    HostName 10.1.0.9
    User ubuntu
    IdentityFile ~/.ssh/unity-workspace-key

Host production-drive
    HostName 10.1.0.24
    User ubuntu
    IdentityFile ~/.ssh/unity-workspace-key
    IdentitiesOnly yes
",
        );
        let result = list_ssh_config_in(&dir.path().join(".ssh"), "alexkgm").unwrap();
        assert_eq!(result.hosts.len(), 2);
        let drive = &result.hosts[1];
        assert_eq!(drive.alias, "production-drive");
        assert_eq!(drive.host_name, "10.1.0.24");
        assert_eq!(drive.user, "ubuntu");
        assert_eq!(
            drive.identity_file.as_deref(),
            Some("~/.ssh/unity-workspace-key")
        );
    }

    #[test]
    fn skips_patterns_and_match_blocks() {
        let dir = tempfile::tempdir().unwrap();
        write_config(
            dir.path(),
            "\
Host *.internal
  User deploy

Match host prod
  User root

Host safe
  HostName safe.example.com
",
        );
        let result = list_ssh_config_in(&dir.path().join(".ssh"), "fallback").unwrap();
        assert_eq!(result.hosts.len(), 1);
        assert_eq!(result.hosts[0].alias, "safe");
        assert_eq!(result.hosts[0].user, "fallback");
        assert!(result.skipped_patterns >= 2);
    }

    #[test]
    fn keeps_alias_user_and_identity_for_passwordless_hosts() {
        let dir = tempfile::tempdir().unwrap();
        write_config(
            dir.path(),
            "\
Host production-drive
  HostName 10.1.0.24
  User ubuntu
  IdentityFile ~/.ssh/unity-workspace-key
  IdentitiesOnly yes

Host production-mail-backup
  HostName 10.1.0.11
  User root
  IdentityFile ~/.ssh/unity-workspace-key
  IdentitiesOnly yes
",
        );
        let result = list_ssh_config_in(&dir.path().join(".ssh"), "alexkgm").unwrap();
        assert_eq!(result.hosts.len(), 2);
        assert_eq!(result.hosts[0].alias, "production-drive");
        assert_eq!(result.hosts[0].host_name, "10.1.0.24");
        assert_eq!(result.hosts[0].user, "ubuntu");
        assert_eq!(
            result.hosts[0].identity_file.as_deref(),
            Some("~/.ssh/unity-workspace-key")
        );
        assert_eq!(result.hosts[1].alias, "production-mail-backup");
        assert_eq!(result.hosts[1].user, "root");
    }

    #[test]
    fn missing_config_is_empty_not_an_error() {
        let dir = tempfile::tempdir().unwrap();
        let result = list_ssh_config_in(&dir.path().join(".ssh"), "fallback").unwrap();
        assert!(result.hosts.is_empty());
    }
}
