#![windows_subsystem = "windows"]
mod accounts;
mod download;
use rusqlite::Connection;
use std::sync::Mutex;
use tauri::{Emitter, Manager};

#[tauri::command]
async fn export_file(
    window: tauri::WebviewWindow,
    filename: String,
    data: String,
) -> Result<bool, String> {
    let extension = match filename.rsplit_once('.') {
        Some((_, "dndisk")) => "dndisk",
        Some((_, "dnrecords")) => "dnrecords",
        _ => return Err("Неизвестный формат".into()),
    };
    if filename.contains(['/', '\\', ':']) || data.len() > 8_000_000 {
        return Err("Недопустимое имя или размер файла".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let path = rfd::FileDialog::new()
            .set_parent(&window)
            .set_title("Сохранить как")
            .set_file_name(filename)
            .add_filter("DARKNET", &[extension])
            .save_file();
        let Some(path) = path else { return Ok(false) };
        std::fs::write(path, data).map_err(|e| format!("Ошибка сохранения: {e}"))?;
        Ok(true)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn faction_request(host: String, data: String) -> Result<String, String> {
    let ip = host
        .parse::<std::net::Ipv4Addr>()
        .map_err(|_| "Укажите IPv4 сервера")?;
    if !(ip.is_private() || ip.is_loopback()) || data.len() > 12500000 {
        return Err("Нужен адрес локальной сети".into());
    }
    let client = reqwest::Client::builder()
        .no_proxy()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(std::time::Duration::from_secs(5))
        .build()
        .map_err(|_| "Ошибка сети")?;
    let mut response = client
        .post(format!("http://{ip}:4782/factions"))
        .header("Content-Type", "application/json")
        .body(data)
        .send()
        .await
        .map_err(|_| "Сервер группировок недоступен")?;
    let mut result = Vec::new();
    while let Some(bytes) = response.chunk().await.map_err(|_| "Ошибка ответа")? {
        if result.len() + bytes.len() > 13_000_000 {
            return Err("Слишком большой ответ".into());
        }
        result.extend_from_slice(&bytes);
    }
    String::from_utf8(result).map_err(|_| "Ошибка ответа".into())
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let path = app.path().app_local_data_dir()?;
            std::fs::create_dir_all(&path)?;
            let db = Connection::open(path.join("arcade.sqlite"))?;
            accounts::setup(&db)?;
            app.manage(Mutex::new(accounts::Accounts { db, active: None }));
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                // A login window has no unsaved profile and can close natively.
                let Some(store) = window.try_state::<Mutex<accounts::Accounts>>() else {
                    return;
                };
                let active = store.lock().map(|s| s.active.is_some()).unwrap_or(false);
                if active && window.emit("save-before-close", ()).is_ok() {
                    api.prevent_close();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            accounts::list_profiles,
            accounts::sign_in,
            accounts::save,
            accounts::sign_out,
            faction_request,
            download::download_release,
            export_file
        ])
        .run(tauri::generate_context!())
        .expect("Darknet");
}
