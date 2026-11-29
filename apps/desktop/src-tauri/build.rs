fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "backend_info",
            "ssh_database_scan",
            "known_hosts_list",
            "ssh_monitor_snapshot",
            "ssh_config_list",
            "remote_files_list",
            "remote_file_read",
            "local_files_list",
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
