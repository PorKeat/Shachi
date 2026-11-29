mod commands;
mod security;
mod services;
mod transport;

use tauri::Manager;

pub fn configure<R: tauri::Runtime>(builder: tauri::Builder<R>) -> tauri::Builder<R> {
    builder
        .manage(services::session::SessionManager::default())
        .invoke_handler(tauri::generate_handler![
            commands::app::backend_info,
            commands::databases::ssh_database_scan,
            commands::docker::docker_snapshot,
            commands::docker::docker_container_action,
            commands::docker::docker_run_container,
            commands::docker::docker_pull_image,
            commands::docker::docker_container_logs,
            commands::known_hosts::known_hosts_list,
            commands::monitoring::ssh_monitor_snapshot,
            commands::ssh_config::ssh_config_list,
            commands::ssh_keys::ssh_keys_discover,
            commands::ssh_keys::ssh_key_write,
            commands::remote_files::remote_files_list,
            commands::remote_files::remote_file_read,
            commands::remote_files::local_files_list,
            commands::ssh::ssh_test_connection,
            commands::ssh::ssh_probe_capabilities,
            commands::session::ssh_session_open,
            commands::session::ssh_session_write,
            commands::session::ssh_session_resize,
            commands::session::ssh_session_close
        ])
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = configure(tauri::Builder::default())
        .build(tauri::generate_context!())
        .expect("error while building Shachi");

    app.run(|app_handle, event| {
        if let tauri::RunEvent::Exit = event {
            app_handle
                .state::<services::session::SessionManager>()
                .close_all();
        }
    });
}
