use std::{
    env,
    fs::{self, File, OpenOptions},
    io::{Read, Write},
    path::{Path, PathBuf},
};

use serde::{Deserialize, Serialize};

use crate::{security::validation, transport::expand_identity_file};

const MAX_ENTRIES: usize = 256;
const HEADER_BYTES: u64 = 2_048;
const MAX_KEY_BYTES: usize = 128 * 1024;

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

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WriteSshKeyRequest {
    pub path: String,
    #[serde(default)]
    pub content: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct WrittenSshKey {
    pub path: String,
    pub key_type: String,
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
    let header = text.lines().find(|line| !line.trim().is_empty())?;
    private_key_label(header.trim()).map(key_type_label)
}

fn private_key_label(header: &str) -> Option<&str> {
    let header = header.strip_prefix("-----BEGIN ")?.strip_suffix("-----")?;
    header.strip_suffix("PRIVATE KEY").map(str::trim)
}

fn key_type_label(label: &str) -> String {
    match label {
        "OPENSSH" => "OpenSSH",
        "RSA" => "RSA",
        "EC" => "ECDSA",
        "DSA" => "DSA",
        "" | "ENCRYPTED" | "SSH2 ENCRYPTED" => "PKCS#8",
        other => other,
    }
    .to_string()
}

pub fn write_ssh_key(request: WriteSshKeyRequest) -> Result<WrittenSshKey, String> {
    let requested_path = request.path.trim();
    validation::validate_identity_file(Some(requested_path))?;
    if requested_path.is_empty() {
        return Err("Key path is required.".to_string());
    }

    let content = request.content.trim();
    if content.is_empty() {
        return Err("Paste a private key first.".to_string());
    }
    if content.len() > MAX_KEY_BYTES {
        return Err("Pasted key is too large.".to_string());
    }
    if content.contains('\0') {
        return Err("Pasted key contains unsupported characters.".to_string());
    }
    let normalized = content.replace("\r\n", "\n");
    let first = normalized
        .lines()
        .find(|line| !line.trim().is_empty())
        .map(str::trim)
        .ok_or_else(|| "Paste a private key first.".to_string())?;
    let last = normalized
        .lines()
        .rev()
        .find(|line| !line.trim().is_empty())
        .map(str::trim)
        .ok_or_else(|| "Paste a private key first.".to_string())?;
    let begin_label = first
        .strip_prefix("-----BEGIN ")
        .and_then(|line| line.strip_suffix("-----"))
        .ok_or_else(|| "Pasted text is not a private key.".to_string())?;
    let end_label = last
        .strip_prefix("-----END ")
        .and_then(|line| line.strip_suffix("-----"))
        .ok_or_else(|| "Pasted text is not a complete private key.".to_string())?;
    if begin_label != end_label || !begin_label.ends_with("PRIVATE KEY") {
        return Err("Pasted text is not a complete private key.".to_string());
    }
    if normalized.matches("-----BEGIN ").count() != 1
        || normalized.matches("-----END ").count() != 1
    {
        return Err("Paste exactly one private key.".to_string());
    }

    let key_type = key_type_label(
        begin_label
            .strip_suffix("PRIVATE KEY")
            .unwrap_or_default()
            .trim(),
    );
    let path = PathBuf::from(expand_identity_file(requested_path));
    let parent = path
        .parent()
        .ok_or_else(|| "Choose a file path for the key.".to_string())?;
    if !parent.is_dir() {
        return Err("The key folder does not exist.".to_string());
    }

    let mut options = OpenOptions::new();
    options.write(true).create_new(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        options.mode(0o600);
    }
    let mut file = options.open(&path).map_err(|error| {
        if error.kind() == std::io::ErrorKind::AlreadyExists {
            format!("A file already exists at {requested_path}.")
        } else {
            format!("Could not create the key file: {error}")
        }
    })?;

    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        if let Err(error) = file.set_permissions(fs::Permissions::from_mode(0o600)) {
            drop(file);
            let _ = fs::remove_file(&path);
            return Err(format!("Could not secure the key file: {error}"));
        }
    }

    if let Err(error) = file
        .write_all(normalized.as_bytes())
        .and_then(|_| file.write_all(b"\n"))
        .and_then(|_| file.sync_all())
    {
        drop(file);
        let _ = fs::remove_file(&path);
        return Err(format!("Could not write the key file: {error}"));
    }

    Ok(WrittenSshKey {
        path: requested_path.to_string(),
        key_type,
    })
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
    fn writes_pasted_private_keys_as_new_files() {
        let home = tempfile::tempdir().unwrap();
        let path = home.path().join("pasted_key");
        let content = "-----BEGIN OPENSSH PRIVATE KEY-----\nZmFrZS1rZXktZGF0YQ==\n-----END OPENSSH PRIVATE KEY-----";
        let written = write_ssh_key(WriteSshKeyRequest {
            path: path.display().to_string(),
            content: content.to_string(),
        })
        .unwrap();

        assert_eq!(written.key_type, "OpenSSH");
        assert_eq!(written.path, path.display().to_string());
        let saved = fs::read_to_string(&path).unwrap();
        assert!(saved.starts_with("-----BEGIN OPENSSH PRIVATE KEY-----\n"));
        assert!(saved.ends_with("-----END OPENSSH PRIVATE KEY-----\n"));

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let mode = fs::metadata(&path).unwrap().permissions().mode() & 0o777;
            assert_eq!(mode, 0o600);
        }

        let duplicate = write_ssh_key(WriteSshKeyRequest {
            path: path.display().to_string(),
            content: content.to_string(),
        });
        assert!(duplicate.unwrap_err().contains("already exists"));
    }

    #[test]
    fn rejects_invalid_pasted_keys() {
        let home = tempfile::tempdir().unwrap();
        let path = home.path().join("not_a_key");
        let error = write_ssh_key(WriteSshKeyRequest {
            path: path.display().to_string(),
            content: "hello".to_string(),
        })
        .unwrap_err();
        assert!(error.contains("not a private key") || error.contains("exactly one"));
        assert!(!path.exists());

        let error = write_ssh_key(WriteSshKeyRequest {
            path: path.display().to_string(),
            content: "-----BEGIN OPENSSH PRIVATE KEY-----\nmissing footer".to_string(),
        })
        .unwrap_err();
        assert!(error.contains("not a complete private key"));
        assert!(!path.exists());
    }

    #[test]
    fn handles_missing_ssh_directory() {
        let home = tempfile::tempdir().unwrap();
        let result = discover_ssh_keys_in(home.path()).unwrap();
        assert!(result.keys.is_empty());
        assert_eq!(result.directory, "~/.ssh");
    }
}
