use serde_json::{Map, Value, json};

const VALID_KEYS: &[&str] = &[
    "habits","days","tasks","events","goals","library",
    "budget","jars","happyJar","letters","care","areas","word","aff","vision",
    "reset","goal","money","books","board","bookGoal","currency","budgetLimit",
    "reviews","light","theme","font","textSize","accent","customAccent",
    "bgStyle","bgFit","bgOpacity","bgBlur","hasBg","hasAvatar","calm",
    "readerPrefs","libraryPin","treeModel","readingLog","horizon",
];

/// Validate an exported Bloom state while retaining supported fields.
pub fn validate_import(raw: &Value) -> Result<Value, String> {
    let obj = raw.as_object().ok_or("Expected a JSON object exported from Bloom.")?;
    if !VALID_KEYS.iter().any(|k| obj.contains_key(*k)) {
        return Err("This JSON file does not contain any recognizable Bloom data.".into());
    }
    if let Some(habits) = obj.get("habits") {
        if !habits.as_array().is_some_and(|a| a.iter().all(Value::is_string)) {
            return Err("Field \"habits\" must be an array of habit names.".into());
        }
    }
    for key in ["days", "areas"] {
        if obj.get(key).is_some_and(|v| !v.is_object()) {
            return Err(format!("Field \"{key}\" must be an object."));
        }
    }
    for key in ["tasks", "events", "goals", "library", "budget"] {
        if obj.get(key).is_some_and(|v| !v.is_array()) {
            return Err(format!("Field \"{key}\" must be an array."));
        }
    }
    let clean: Map<String, Value> = VALID_KEYS.iter()
        .filter_map(|key| obj.get(*key).map(|v| ((*key).to_owned(), v.clone())))
        .collect();
    Ok(Value::Object(clean))
}

/// Calculate the day's completion percentage using the current habit list.
pub fn day_score(habits: &[String], completed: &[String], gentle: bool) -> u32 {
    let target = if gentle { habits.len().min(3) } else { habits.len() };
    if target == 0 { return 0; }
    let count = completed.iter().filter(|h| habits.contains(h)).count();
    ((100.0 * count as f64 / target as f64).round() as u32).min(100)
}

/// Rename a habit and its historical entries in a Bloom state.
pub fn rename_habit(state: &mut Value, index: usize, name: &str) -> Result<bool, String> {
    let name = name.trim();
    let habits = state.get("habits").and_then(Value::as_array)
        .ok_or("Missing habits")?;
    let old = habits.get(index).and_then(Value::as_str).ok_or("Unknown habit")?.to_owned();
    if name.is_empty() || name == old { return Ok(false); }
    if habits.iter().any(|v| v.as_str() == Some(name)) {
        return Err("That habit already exists".into());
    }
    state["habits"][index] = json!(name);
    if let Some(days) = state.get_mut("days").and_then(Value::as_object_mut) {
        for day in days.values_mut() {
            if let Some(entries) = day.get_mut("h").and_then(Value::as_array_mut) {
                for entry in entries {
                    if entry.as_str() == Some(&old) { *entry = json!(name); }
                }
            }
        }
    }
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn validates_and_filters() {
        assert!(validate_import(&json!({"habits":[2]})).is_err());
        assert_eq!(validate_import(&json!({"habits":["Read"],"unknown":1})).unwrap(), json!({"habits":["Read"]}));
    }
    #[test]
    fn scores_gentle_days() {
        assert_eq!(day_score(&["a".into(),"b".into(),"c".into(),"d".into()], &["a".into()], true), 33);
    }
    #[test]
    fn renames_history() {
        let mut state = json!({"habits":["Read"],"days":{"today":{"h":["Read"]}}});
        assert!(rename_habit(&mut state, 0, "Study").unwrap());
        assert_eq!(state["days"]["today"]["h"][0], "Study");
    }
}