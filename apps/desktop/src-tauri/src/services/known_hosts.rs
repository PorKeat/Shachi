use std::{
    fs::File,
    io::Read,
    path::{Path, PathBuf},
};

use base64::{engine::general_purpose::STANDARD as BASE64, Engine};
use serde::Serialize;
use sha2::{Digest, Sha256};

const MAX_BYTES: u64 = 4 * 1024 * 1024;
const MAX_ENTRIES: usize = 5_000;

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct KnownHostEntry {
    pub host: String,
    pub key_type: String,
    pub fingerprint: String,
    pub hashed: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub marker: Option<String>,
    pub line: usize,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct KnownHostsResult {
    pub path: String,
    pub entries: Vec<KnownHostEntry>,
    pub truncated: bool,
}

pub fn list_known_hosts() -> Result<KnownHostsResult, String> {
    let home = std::env::var_os("HOME")
        .filter(|value| !value.is_empty())
        .or_else(|| std::env::var_os("USERPROFILE").filter(|value| !value.is_empty()))
        .map(PathBuf::from)
        .ok_or_else(|| "Could not locate your home directory.".to_string())?;
    list_known_hosts_in(&home)
}

fn list_known_hosts_in(home: &Path) -> Result<KnownHostsResult, String> {
    let candidates = [
        home.join(".ssh").join("known_hosts"),
        home.join(".ssh").join("known_hosts2"),
    ];
    let path = candidates.iter().find(|candidate| candidate.exists());

    let Some(path) = path else {
        return Ok(KnownHostsResult {
            path: candidates[0].display().to_string(),
            entries: Vec::new(),
            truncated: false,
        });
    };

    let file = File::open(path).map_err(|error| format!("Could not read known_hosts: {error}"))?;
    let file_len = file.metadata().map(|metadata| metadata.len()).unwrap_or(0);
    let mut bytes = Vec::new();
    file.take(MAX_BYTES)
        .read_to_end(&mut bytes)
        .map_err(|error| format!("Could not read known_hosts: {error}"))?;
    let text = String::from_utf8_lossy(&bytes);
    let (entries, line_truncated) = parse_known_hosts(&text);

    Ok(KnownHostsResult {
        path: path.display().to_string(),
        entries,
        truncated: file_len > MAX_BYTES || line_truncated,
    })
}

fn parse_known_hosts(text: &str) -> (Vec<KnownHostEntry>, bool) {
    let mut entries = Vec::new();
    let mut truncated = false;

    for (index, raw_line) in text.lines().enumerate() {
        if entries.len() >= MAX_ENTRIES {
            truncated = true;
            break;
        }

        let line = raw_line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }

        let mut parts = line.split_whitespace();
        let first = parts.next().unwrap_or_default();
        let marker = first.starts_with('@').then(|| first.to_string());
        let host = if marker.is_some() {
            parts.next().unwrap_or_default()
        } else {
            first
        };
        let key_type = parts.next().unwrap_or_default();
        let key = parts.next().unwrap_or_default();

        if host.is_empty() || key_type.is_empty() || key.is_empty() {
            continue;
        }

        let hashed = host.starts_with("|1|");
        entries.push(KnownHostEntry {
            host: if hashed {
                "Hashed entry".to_string()
            } else {
                host.to_string()
            },
            key_type: key_type.to_string(),
            fingerprint: fingerprint(key),
            hashed,
            marker,
            line: index + 1,
        });
    }

    (entries, truncated)
}

fn fingerprint(key: &str) -> String {
    let Ok(bytes) = BASE64.decode(key) else {
        return "Unavailable".to_string();
    };
    let digest = Sha256::digest(bytes);
    let encoded = BASE64.encode(digest);
    format!("SHA256:{}", encoded.trim_end_matches('='))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_plain_and_hashed_entries() {
        let sample = "\
# comment
example.com,10.0.0.1 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIE5hY2h0IGtleQ==
|1|abc=|def= ecdsa-sha2-nistp256 AAAAE2VjZHNhLXNoYTItbmlzdHAyNTYAAAAI
@cert-authority *.internal ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABAQ==
malformed
";
        let (entries, truncated) = parse_known_hosts(sample);
        assert!(!truncated);
        assert_eq!(entries.len(), 3);
        assert_eq!(entries[0].host, "example.com,10.0.0.1");
        assert_eq!(entries[0].key_type, "ssh-ed25519");
        assert!(entries[1].hashed);
        assert_eq!(entries[1].host, "Hashed entry");
        assert_eq!(entries[2].marker.as_deref(), Some("@cert-authority"));
        assert_eq!(entries[2].host, "*.internal");
    }

    #[test]
    fn tolerates_invalid_keys() {
        let (entries, _) = parse_known_hosts("host ssh-ed25519 not-base64\n");
        assert_eq!(entries.len(), 1);
        assert_eq!(entries[0].fingerprint, "Unavailable");
    }

    #[test]
    fn reads_the_openssh_file_from_home() {
        let dir = std::env::temp_dir().join(format!(
            "shachi-known-hosts-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        std::fs::create_dir_all(dir.join(".ssh")).unwrap();
        std::fs::write(
            dir.join(".ssh").join("known_hosts"),
            "example.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIE5hY2h0IGtleQ==\n",
        )
        .unwrap();

        let result = list_known_hosts_in(&dir).unwrap();
        assert_eq!(result.entries.len(), 1);
        assert_eq!(result.entries[0].host, "example.com");
        assert!(!result.truncated);
        assert!(result.path.ends_with(".ssh/known_hosts"));

        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn reports_a_missing_file_without_failing() {
        let dir = std::env::temp_dir().join(format!(
            "shachi-known-hosts-missing-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));

        let result = list_known_hosts_in(&dir).unwrap();
        assert!(result.entries.is_empty());
        assert!(!result.truncated);
        assert!(result.path.ends_with(".ssh/known_hosts"));
    }

    #[test]
    fn skips_empty_and_comment_lines() {
        let (entries, _) = parse_known_hosts("\n# nope\n   \n");
        assert!(entries.is_empty());
    }
}
