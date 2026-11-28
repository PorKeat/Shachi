use crate::services::known_hosts::{self, KnownHostsResult};

#[tauri::command]
pub fn known_hosts_list() -> Result<KnownHostsResult, String> {
    known_hosts::list_known_hosts()
}
