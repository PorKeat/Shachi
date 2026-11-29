use crate::services::monitoring::{self, MonitorRequest, MonitorSnapshot};

#[tauri::command]
pub async fn ssh_monitor_snapshot(request: MonitorRequest) -> Result<MonitorSnapshot, String> {
    monitoring::snapshot(request).await
}
