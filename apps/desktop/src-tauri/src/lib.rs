mod hide_window;
#[cfg(desktop)]
mod local_mcp;
mod quick_note;
mod shortcuts;
mod tear_off;
mod updates;
mod vault;

use tauri::{Manager, RunEvent, WindowEvent};
use tauri_plugin_deep_link::DeepLinkExt;

fn show_main(app: &tauri::AppHandle) {
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.unminimize();
        let _ = main.show();
        let _ = main.set_focus();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    // Must be the first plugin. Closing only hides the main window, so a
    // relaunch would otherwise start a second process on the same vault.
    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, _, _| {
        show_main(app);
    }));

    builder
        .plugin(tauri_plugin_deep_link::init())
        .invoke_handler(tauri::generate_handler![
            vault::ignore_vault,
            quick_note::hide_quick_note,
            tear_off::start_tear_off,
            tear_off::end_tear_off,
            shortcuts::get_shortcut,
            shortcuts::suspend_shortcut,
            shortcuts::set_shortcut,
            shortcuts::clear_shortcut,
            updates::check_update,
            updates::install_update,
            #[cfg(desktop)]
            local_mcp::get_local_mcp,
            #[cfg(desktop)]
            local_mcp::set_local_mcp_enabled,
            #[cfg(desktop)]
            local_mcp::reset_local_mcp_token,
            #[cfg(desktop)]
            local_mcp::pick_local_mcp_port,
            #[cfg(desktop)]
            local_mcp::bridge::local_mcp_reply
        ])
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_filter(|label| label == "main")
                .build(),
        )
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_persisted_scope::init())
        .setup(|app| {
            // Updater + process (relaunch) are desktop-only.
            #[cfg(desktop)]
            {
                app.handle()
                    .plugin(tauri_plugin_updater::Builder::new().build())?;
                app.handle().plugin(tauri_plugin_process::init())?;
            }
            // macOS and installed Windows builds register from the bundle;
            // dev runs and Linux AppImages only know the scheme once asked.
            // Not fatal: Linux needs xdg-mime, which minimal installs lack.
            #[cfg(any(windows, target_os = "linux"))]
            if let Err(e) = app.deep_link().register_all() {
                eprintln!("doska:// links not registered: {e}");
            }
            let handle = app.handle().clone();
            app.deep_link().on_open_url(move |_| show_main(&handle));
            quick_note::init(app.handle());
            shortcuts::init(app.handle())?;
            #[cfg(desktop)]
            local_mcp::init(app.handle());
            Ok(())
        })
        .on_window_event(|window, event| {
            quick_note::on_window_event(window, event);
            // Closing the main window only hides it, so the shortcut keeps
            // working; Cmd+Q still quits. Popouts hide too: destroying a
            // webview races WebKit's display link on macOS and segfaults.
            if let WindowEvent::CloseRequested { api, .. } = event {
                let label = window.label();
                if label == "main" || label.starts_with("popout-") {
                    api.prevent_close();
                    hide_window::hide(window);
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app, event| {
            #[cfg(target_os = "macos")]
            if let RunEvent::Reopen { .. } = event {
                show_main(app);
            }
            let _ = (app, &event);
        });
}
