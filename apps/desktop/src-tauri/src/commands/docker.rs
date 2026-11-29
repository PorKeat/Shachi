use crate::services::docker::{
    self, DockerActionRequest, DockerActionResult, DockerLogsRequest, DockerLogsResult,
    DockerPullRequest, DockerRunRequest, DockerRunResult, DockerSnapshot, DockerTarget,
};

#[tauri::command]
pub async fn docker_snapshot(request: DockerTarget) -> Result<DockerSnapshot, String> {
    docker::snapshot(request).await
}

#[tauri::command]
pub async fn docker_container_action(
    request: DockerActionRequest,
) -> Result<DockerActionResult, String> {
    docker::container_action(request).await
}

#[tauri::command]
pub async fn docker_run_container(request: DockerRunRequest) -> Result<DockerRunResult, String> {
    docker::run_container(request).await
}

#[tauri::command]
pub async fn docker_pull_image(request: DockerPullRequest) -> Result<DockerActionResult, String> {
    docker::pull_image(request).await
}

#[tauri::command]
pub async fn docker_container_logs(request: DockerLogsRequest) -> Result<DockerLogsResult, String> {
    docker::container_logs(request).await
}
