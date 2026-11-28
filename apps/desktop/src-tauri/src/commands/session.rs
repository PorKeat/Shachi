use tauri::{AppHandle, Runtime, State};

use crate::services::session::{self, SessionManager, SshSessionRequest};

#[tauri::command]
pub fn ssh_session_open<R: Runtime>(
    app: AppHandle<R>,
    state: State<'_, SessionManager>,
    request: SshSessionRequest,
) -> Result<(), String> {
    session::open(&app, &state, request)
}

#[tauri::command]
pub fn ssh_session_write(
    state: State<'_, SessionManager>,
    session_id: String,
    data: String,
) -> Result<(), String> {
    session::write(&state, &session_id, &data)
}

#[tauri::command]
pub fn ssh_session_resize(
    state: State<'_, SessionManager>,
    session_id: String,
    cols: u16,
    rows: u16,
) -> Result<(), String> {
    session::resize(&state, &session_id, cols, rows)
}

#[tauri::command]
pub fn ssh_session_close(
    state: State<'_, SessionManager>,
    session_id: String,
) -> Result<(), String> {
    session::close(&state, &session_id)
}
