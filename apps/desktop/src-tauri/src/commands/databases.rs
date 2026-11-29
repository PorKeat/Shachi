use crate::services::databases::{self, DatabaseScanRequest, DatabaseScanResult};

#[tauri::command]
pub async fn ssh_database_scan(request: DatabaseScanRequest) -> Result<DatabaseScanResult, String> {
    databases::scan(request).await
}
