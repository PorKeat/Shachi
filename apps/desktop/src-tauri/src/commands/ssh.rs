use crate::services::ssh::{
    self, SshCapabilitiesRequest, SshCapabilitiesResult, SshTestRequest, SshTestResult,
};

#[tauri::command]
pub async fn ssh_test_connection(request: SshTestRequest) -> Result<SshTestResult, String> {
    ssh::test_connection(request).await
}

#[tauri::command]
pub async fn ssh_probe_capabilities(
    request: SshCapabilitiesRequest,
) -> Result<SshCapabilitiesResult, String> {
    ssh::probe_capabilities(request).await
}
