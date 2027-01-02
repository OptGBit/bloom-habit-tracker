mod core;

use std::fs;
use std::path::PathBuf;
use tauri::Manager;

const BACKUP_NAME: &str = "bloom-backup.json";

fn backup_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join(BACKUP_NAME))
}

#[tauri::command]
fn save_backup(app: tauri::AppHandle, json: String) -> Result<String, String> {
    // Validate JSON before writing so corrupted payloads never clobber the last good backup.
    serde_json::from_str::<serde_json::Value>(&json).map_err(|e| format!("Invalid JSON: {e}"))?;
    let path = backup_path(&app)?;
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, json).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &path).map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().into_owned())
}

#[tauri::command]
fn load_backup(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let path = backup_path(&app)?;
    if !path.exists() {
        return Ok(None);
    }
    fs::read_to_string(&path).map(Some).map_err(|e| e.to_string())
}

#[tauri::command]
fn validate_import(data: serde_json::Value) -> Result<serde_json::Value, String> {
    core::validate_import(&data)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![save_backup, load_backup, validate_import])
        .run(tauri::generate_context!())
        .expect("error while running Bloom");
}
