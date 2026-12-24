#![windows_subsystem = "windows"]
use rusqlite::Connection;
use std::sync::Mutex;
use tauri::{Manager, State};
type Db = Mutex<Connection>;
#[tauri::command]
fn load(db: State<Db>) -> Result<String, String> {
    db.lock()
        .unwrap()
        .query_row("SELECT data FROM profile WHERE id=1", [], |row| row.get(0))
        .map_err(|e| e.to_string())
}
#[tauri::command]
fn save(db: State<Db>, data: String) -> Result<(), String> {
    db.lock()
        .unwrap()
        .execute("UPDATE profile SET data=?1 WHERE id=1", [data])
        .map(|_| ())
        .map_err(|e| e.to_string())
}
fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let path = app.path().app_local_data_dir()?;
            std::fs::create_dir_all(&path)?;
            let db = Connection::open(path.join("arcade.sqlite"))?;
            db.execute_batch(
                "CREATE TABLE IF NOT EXISTS profile(id INTEGER PRIMARY KEY,data TEXT NOT NULL);
 INSERT OR IGNORE INTO profile VALUES(1,'{}');",
            )?;
            app.manage(Mutex::new(db));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![load, save])
        .run(tauri::generate_context!())
        .expect("Darknet");
}
