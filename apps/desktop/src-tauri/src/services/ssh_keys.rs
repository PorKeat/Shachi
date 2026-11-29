use std::{
    env,
    fs::{self, File},
    io::Read,
    path::{Path, PathBuf},
};

use serde::Serialize;

const MAX_ENTRIES: usize = 256;
const HEADER_BYTES: u64 = 2_048;

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DiscoveredSshKey {
    pub name: String,
    pub path: String,
    pub key_type: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SshKeyDiscoveryResult {
    pub directory: String,
    pub keys: Vec<DiscoveredSshKey>,
}

pub fn discover_ssh_keys() -> Result<SshKeyDiscoveryResult, String> {
    let home = env::var_os("HOME")
        .filter(|value| !value.is_empty())
        .or_else(|| env::var_os("USERPROFILE").filter(|value| !value.is_empty()))
        .map(PathBuf::from)
        .ok_or_else(|| "Could not locate your home directory.".to_string())?;
    discover_ssh_keys_in(&home)
}

fn discover_ssh_keys_in(home: &Path) -> Result<SshKeyDiscoveryResult, String> {
    let directory = home.join(".ssh");
    let display_directory = "~/.ssh".to_string();
    if !directory.is_dir() {
        return Ok(SshKeyDiscoveryResult {
            directory: display_directory,
            keys: Vec::new(),
        });
    }

    let entries =
        fs::read_dir(&directory).map_err(|error| format!("Could not read ~/.ssh: {error}"))?;
    let mut keys = Vec::new();

    for entry in entries.flatten() {
        if keys.len() >= MAX_ENTRIES {
            break;
        }
        let path = entry.path();
        let Ok(metadata) = entry.metadata() else {
            continue;
        };
        if !metadata.is_file() {
            continue;
        }
        let Some(name) = path.file_name().and_then(|value| value.to_str()) else {
            continue;
        };
        if is_public_or_metadata(name) {
            continue;
        }
        let Some(key_type) = read_private_key_type(&path) else {
            continue;
        };
        keys.push(DiscoveredSshKey {
            name: name.to_string(),
            path: format!("~/.ssh/{name}"),
            key_type,
        });
    }

    keys.sort_by_key(|key| key.name.to_lowercase());

    Ok(SshKeyDiscoveryResult {
        directory: display_directory,
        keys,
    })
}

fn is_public_or_metadata(name: &str) -> bool {
    let name = name.to_ascii_lowercase();
    name.ends_with(".pub")
        || matches!(
            name.as_str(),
            "config"
                | "known_hosts"
                | "known_hosts2"
                | "authorized_keys"
                | "authorized_keys2"
                | "environment"
                | "rc"
                | "ssh_config"
                | ".ds_store"
        )
}

fn read_private_key_type(path: &Path) -> Option<String> {
    let file = File::open(path).ok()?;
    let mut bytes = Vec::new();
    file.take(HEADER_BYTES).read_to_end(&mut bytes).ok()?;
    let text = String::from_utf8_lossy(&bytes);
    let header = text.lines().next()?.trim();
    let header = header.strip_prefix("-----BEGIN ")?.strip_suffix("-----")?;
    let label = header.strip_suffix("PRIVATE KEY")?.trim();

    Some(
        match label {
            "OPENSSH" => "OpenSSH",
            "RSA" => "RSA",
            "EC" => "ECDSA",
            "DSA" => "DSA",
            "" | "ENCRYPTED" | "SSH2 ENCRYPTED" => "PKCS#8",
            other => other,
        }
        .to_string(),
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    fn write_key(dir: &Path, name: &str, header: &str) {
        fs::write(dir.join(name), format!("{header}\nZmFrZS1rZXktZGF0YQ==\n")).unwrap();
    }

    #[test]
    fn discovers_private_keys_and_skips_public_files() {
        let home = tempfile::tempdir().unwrap();
        let ssh = home.path().join(".ssh");
        fs::create_dir_all(&ssh).unwrap();
        write_key(&ssh, "id_ed25519", "-----BEGIN OPENSSH PRIVATE KEY-----");
        write_key(&ssh, "deploy_rsa", "-----BEGIN RSA PRIVATE KEY-----");
        write_key(&ssh, "id_ed25519.pub", "ssh-ed25519 AAAA");
        fs::write(ssh.join("config"), "Host test\n  User deploy\n").unwrap();
        fs::write(ssh.join("known_hosts"), "example ssh-ed25519 AAAA\n").unwrap();
        fs::write(ssh.join("notes.txt"), "not a key\n").unwrap();

        let result = discover_ssh_keys_in(home.path()).unwrap();
        assert_eq!(result.directory, "~/.ssh");
        assert_eq!(result.keys.len(), 2);
        assert_eq!(result.keys[0].name, "deploy_rsa");
        assert_eq!(result.keys[0].path, "~/.ssh/deploy_rsa");
        assert_eq!(result.keys[0].key_type, "RSA");
        assert_eq!(result.keys[1].name, "id_ed25519");
        assert_eq!(result.keys[1].key_type, "OpenSSH");
    }

    #[test]
    fn handles_missing_ssh_directory() {
        let home = tempfile::tempdir().unwrap();
        let result = discover_ssh_keys_in(home.path()).unwrap();
        assert!(result.keys.is_empty());
        assert_eq!(result.directory, "~/.ssh");
    }
}
