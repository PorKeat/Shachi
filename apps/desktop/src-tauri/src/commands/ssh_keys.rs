use crate::services::ssh_keys::{self, SshKeyDiscoveryResult, WriteSshKeyRequest, WrittenSshKey};

#[tauri::command]
pub fn ssh_keys_discover() -> Result<SshKeyDiscoveryResult, String> {
    ssh_keys::discover_ssh_keys()
}

#[tauri::command]
pub fn ssh_key_write(request: WriteSshKeyRequest) -> Result<WrittenSshKey, String> {
    ssh_keys::write_ssh_key(request)
}
