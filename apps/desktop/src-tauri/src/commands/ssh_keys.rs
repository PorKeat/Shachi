use crate::services::ssh_keys::{self, SshKeyDiscoveryResult};

#[tauri::command]
pub fn ssh_keys_discover() -> Result<SshKeyDiscoveryResult, String> {
    ssh_keys::discover_ssh_keys()
}
