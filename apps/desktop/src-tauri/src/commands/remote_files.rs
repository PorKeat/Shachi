use crate::services::remote_files::{self, RemoteFileContent, RemoteListResult, RemotePathRequest};

#[tauri::command]
pub async fn remote_files_list(request: RemotePathRequest) -> Result<RemoteListResult, String> {
    remote_files::list(request).await
}

#[tauri::command]
pub async fn remote_file_read(request: RemotePathRequest) -> Result<RemoteFileContent, String> {
    remote_files::read(request).await
}

#[tauri::command]
pub fn local_files_list(path: Option<String>) -> Result<RemoteListResult, String> {
    remote_files::list_local(path)
}
