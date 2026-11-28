fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "backend_info",
            "known_hosts_list",
            "ssh_config_list",
            "ssh_test_connection",
            "ssh_probe_capabilities",
            "ssh_session_open",
            "ssh_session_write",
            "ssh_session_resize",
            "ssh_session_close",
        ]),
    ))
    .expect("failed to run tauri-build");
}
