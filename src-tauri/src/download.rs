use sha2::{Digest, Sha256};
#[tauri::command]
pub async fn download_release(
    host: String,
    hash: String,
    window: tauri::WebviewWindow,
) -> Result<bool, String> {
    let ip = host
        .parse::<std::net::Ipv4Addr>()
        .map_err(|_| "Неверный IP")?;
    if !(ip.is_private() || ip.is_loopback()) {
        return Err("Только локальная сеть".into());
    }
    let mut response = reqwest::Client::builder()
        .no_proxy()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(std::time::Duration::from_secs(120))
        .build()
        .map_err(|_| "Ошибка сети")?
        .get(format!("http://{ip}:4782/release"))
        .send()
        .await
        .map_err(|_| "Ошибка загрузки")?;
    if !response.status().is_success() {
        return Err("Файл недоступен".into());
    }
    let mut data = Vec::new();
    while let Some(bytes) = response.chunk().await.map_err(|_| "Ошибка загрузки")? {
        if data.len() + bytes.len() > 250_000_000 {
            return Err("Файл слишком большой".into());
        }
        data.extend_from_slice(&bytes);
    }
    if !data.starts_with(b"MZ")
        || Sha256::digest(&data)
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect::<String>()
            != hash
    {
        return Err("Проверка файла не пройдена".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        use std::io::Write;
        let Some(path) = rfd::FileDialog::new()
            .set_parent(&window)
            .set_file_name("DARKNET-update.exe")
            .add_filter("DARKNET", &["exe"])
            .save_file()
        else {
            return Ok(false);
        };
        if !path
            .extension()
            .is_some_and(|s| s.eq_ignore_ascii_case("exe"))
        {
            return Err("Нужно расширение .exe".into());
        }
        let mut file = std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(path)
            .map_err(|_| "Выберите новое имя файла")?;
        file.write_all(&data).map_err(|_| "Ошибка записи")?;
        Ok(true)
    })
    .await
    .map_err(|_| "Ошибка сохранения")?
}
