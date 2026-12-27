use rusqlite::{Connection, OptionalExtension};
use std::sync::Mutex;
use tauri::State;

pub struct Accounts {
    pub db: Connection,
    pub active: Option<String>,
}
type Store = Mutex<Accounts>;

pub fn setup(db: &Connection) -> rusqlite::Result<()> {
    db.execute_batch(
        "CREATE TABLE IF NOT EXISTS profile(id INTEGER PRIMARY KEY,data TEXT NOT NULL);
         INSERT OR IGNORE INTO profile VALUES(1,'{}');
         CREATE TABLE IF NOT EXISTS accounts(
             login TEXT PRIMARY KEY, password TEXT NOT NULL, data TEXT NOT NULL
         );",
    )
}

#[tauri::command]
pub fn list_profiles(store: State<Store>) -> Result<Vec<String>, String> {
    let store = store.lock().map_err(db_error)?;
    let mut stmt = store
        .db
        .prepare("SELECT login FROM accounts ORDER BY login")
        .map_err(db_error)?;
    let rows = stmt.query_map([], |r| r.get(0)).map_err(db_error)?;
    rows.collect::<rusqlite::Result<Vec<String>>>()
        .map_err(db_error)
}

#[tauri::command]
pub async fn sign_in(
    store: State<'_, Store>,
    login: String,
    create: bool,
) -> Result<String, String> {
    let mut store = store.lock().map_err(db_error)?;
    open_profile(&mut store, login, create)
}

fn open_profile(store: &mut Accounts, login: String, create: bool) -> Result<String, String> {
    let login = login.trim().to_ascii_lowercase();
    if !(3..=24).contains(&login.len())
        || !login
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"_.-".contains(&b))
    {
        return Err("Логин: 3–24 латинских буквы, цифры или . _ -".into());
    }
    if store.active.is_some() {
        return Err("Сначала выйдите из текущего аккаунта".into());
    }
    let data = if create {
        let tx = store.db.transaction().map_err(db_error)?;
        let first = tx
            .query_row("SELECT NOT EXISTS(SELECT 1 FROM accounts)", [], |r| {
                r.get::<_, bool>(0)
            })
            .map_err(db_error)?;
        let initial: String = if first {
            tx.query_row("SELECT data FROM profile WHERE id=1", [], |r| r.get(0))
                .map_err(db_error)?
        } else {
            "{}".into()
        };
        if tx
            .execute(
                "INSERT OR IGNORE INTO accounts VALUES(?1,?2,?3)",
                (&login, "", &initial),
            )
            .map_err(db_error)?
            == 0
        {
            return Err("Этот логин уже занят".into());
        }
        tx.commit().map_err(db_error)?;
        initial
    } else {
        store
            .db
            .query_row("SELECT data FROM accounts WHERE login=?1", [&login], |r| {
                r.get::<_, String>(0)
            })
            .optional()
            .map_err(db_error)?
            .ok_or("Профиль не найден")?
    };
    store.active = Some(login);
    Ok(data)
}

fn db_error<T>(_: T) -> String {
    "Ошибка локального хранилища".into()
}

#[tauri::command]
pub fn save(store: State<Store>, data: String, login: String) -> Result<(), String> {
    if data.len() > 40 * 1024 * 1024 {
        return Err("Слишком большой профиль".into());
    }
    let store = store.lock().map_err(db_error)?;
    let active = store.active.as_ref().ok_or("Войдите в аккаунт")?;
    if !active.eq_ignore_ascii_case(login.trim()) {
        return Err("Профиль изменился".into());
    }
    let changed = store
        .db
        .execute(
            "UPDATE accounts SET data=?1 WHERE login=?2",
            (&data, active),
        )
        .map_err(db_error)?;
    if changed != 1 {
        return Err("Профиль не найден".into());
    }
    Ok(())
}

#[tauri::command]
pub fn sign_out(store: State<Store>) -> Result<(), String> {
    store.lock().map_err(db_error)?.active = None;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn legacy_data_is_claimed_by_first_account_and_profiles_stay_separate() {
        let db = Connection::open_in_memory().unwrap();
        setup(&db).unwrap();
        db.execute("UPDATE profile SET data='legacy' WHERE id=1", [])
            .unwrap();
        let mut store = Accounts { db, active: None };
        assert_eq!(
            open_profile(&mut store, "Alice".into(), true).unwrap(),
            "legacy"
        );
        assert!(open_profile(&mut store, "other".into(), true).is_err());
        store.active = None;
        assert_eq!(open_profile(&mut store, "Bob".into(), true).unwrap(), "{}");
        store.active = None;
        assert!(open_profile(&mut store, "alice".into(), true).is_err());
        assert!(open_profile(&mut store, "missing".into(), false).is_err());
        store
            .db
            .execute(
                "UPDATE accounts SET password='old-format' WHERE login='alice'",
                [],
            )
            .unwrap();
        assert_eq!(
            open_profile(&mut store, "ALICE".into(), false).unwrap(),
            "legacy"
        );
    }
}
