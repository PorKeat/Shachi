use serde::Serialize;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackendInfo {
    pub name: &'static str,
    pub version: &'static str,
    pub transport: &'static str,
    pub remote_light: bool,
}

#[tauri::command]
pub fn backend_info() -> BackendInfo {
    BackendInfo {
        name: "shachi-native",
        version: env!("CARGO_PKG_VERSION"),
        transport: "openssh",
        remote_light: true,
    }
}
