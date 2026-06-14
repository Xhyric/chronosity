mod commands;
mod crypto;
mod db;
mod error;
mod model;
mod network;
mod settings;
mod state;
mod sync;
mod util;

use std::sync::Arc;

use network::Mesh;
use sync::Engine;
use tauri::Manager;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app_state = AppState::init().expect("failed to initialize Chronosity state");

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(app_state)
        .setup(|app| {
            let state = app.state::<AppState>();

            let engine = Engine::new(
                Arc::clone(&state.db),
                state.device_id.clone(),
                app.handle().clone(),
            );
            engine.start_all();
            let _ = state.engine.set(engine);

            let mesh = Mesh::new(
                Arc::clone(&state.db),
                Arc::clone(&state.identity),
                state.device_id.clone(),
                state.device_name.clone(),
                app.handle().clone(),
            );
            mesh.start();
            let _ = state.mesh.set(mesh);

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::list_sync_roots,
            commands::add_sync_root,
            commands::remove_sync_root,
            commands::list_directory,
            commands::get_file_metadata,
            commands::get_sync_stats,
            commands::list_devices,
            commands::list_activity,
            commands::rescan_sync_root,
            commands::get_identity,
            commands::pair_device,
            commands::unpair_device,
            commands::get_settings,
            commands::save_settings,
            commands::list_folder_members,
            commands::set_folder_member,
            commands::activate_license,
            commands::get_license_status,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Chronosity");
}
