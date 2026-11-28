use crate::services::ssh_config::{self, SshConfigResult};

#[tauri::command]
pub fn ssh_config_list() -> Result<SshConfigResult, String> {
    ssh_config::list_ssh_config()
}
