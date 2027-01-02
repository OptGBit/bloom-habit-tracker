#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod reader;
use chrono::{Duration, Local, NaiveDate};
use eframe::egui::{self, Color32, RichText};
use serde_json::{json, Value};
use std::{fs, path::PathBuf};

const SECTIONS: &[&str] = &[
    "Today",
    "Calendar",
    "Goals",
    "Budget",
    "Library",
    "Journal",
    "Life areas",
    "Settings",
];
const GOLD: Color32 = Color32::from_rgb(201, 169, 110);
const BG: Color32 = Color32::from_rgb(19, 20, 19);
const PANEL: Color32 = Color32::from_rgb(30, 33, 30);

fn today() -> NaiveDate {
    Local::now().date_naive()
}
fn defaults() -> Value {
    json!({"habits":["Gym / workout","Sleep 8 hours","Meditate","Read 20 pages","Deep work","Skincare","No-spend day","Call family"],
        "days":{},"tasks":[],"events":[],"goals":[],"budget":[],"library":[],
        "areas":{"Body":5,"Mind":5,"Work":5,"Money":5,"Love":5,"Family":5,"Fun":5,"Growth":5},"currency":"₱"})
}
struct Bloom {
    data: Value,
    path: PathBuf,
    section: usize,
    date: NaiveDate,
    input: String,
    status: String,
    editor: Option<(String, usize, String)>,
    reading: Option<Reading>,
    focus_end: Option<std::time::Instant>,
    focus_left: u64,
    raw_editor: Option<String>,
}
struct Reading {
    title: String,
    book: reader::Book,
    page: usize,
    texture: Option<egui::TextureHandle>,
}
impl Reading {
    fn new(title: String, book: reader::Book) -> Self {
        Self {
            title,
            book,
            page: 0,
            texture: None,
        }
    }
    fn show(&mut self, ui: &mut egui::Ui) {
        ui.heading(&self.title);
        match &self.book {
            reader::Book::Text(text) => {
                ui.label(text);
            }
            reader::Book::Images(pages) => {
                ui.horizontal(|ui| {
                    if ui.button("Previous").clicked() && self.page > 0 {
                        self.page -= 1;
                        self.texture = None;
                    }
                    ui.label(format!("{} / {}", self.page + 1, pages.len()));
                    if ui.button("Next").clicked() && self.page + 1 < pages.len() {
                        self.page += 1;
                        self.texture = None;
                    }
                });
                if self.texture.is_none() {
                    if let Ok(img) = image::load_from_memory(&pages[self.page]) {
                        let rgba = img.to_rgba8();
                        let size = [rgba.width() as usize, rgba.height() as usize];
                        let pixels = egui::ColorImage::from_rgba_unmultiplied(size, rgba.as_raw());
                        self.texture = Some(ui.ctx().load_texture(
                            "book-page",
                            pixels,
                            Default::default(),
                        ));
                    }
                }
                if let Some(texture) = &self.texture {
                    let size = texture.size_vec2();
                    let scale = (ui.available_width() / size.x).min(1.0);
                    ui.image((texture.id(), size * scale));
                } else {
                    ui.label("Unable to decode this page.");
                }
            }
        }
    }
}
impl Bloom {
    fn new() -> Self {
        let dir = directories::ProjectDirs::from("app", "Bloom", "Journal")
            .map(|d| d.data_local_dir().to_path_buf())
            .unwrap_or_else(|| PathBuf::from("."));
        let path = dir.join("bloom.json");
        let data = fs::read_to_string(&path)
            .ok()
            .and_then(|s| serde_json::from_str::<Value>(&s).ok())
            .filter(Value::is_object)
            .unwrap_or_else(defaults);
        Self {
            data,
            path,
            section: 0,
            date: today(),
            input: String::new(),
            status: "Saved locally".into(),
            editor: None,
            reading: None,
            focus_end: None,
            focus_left: 1500,
            raw_editor: None,
        }
    }
    fn save(&mut self) {
        let result = (|| -> Result<(), String> {
            fs::create_dir_all(self.path.parent().unwrap_or(std::path::Path::new(".")))
                .map_err(|e| e.to_string())?;
            let text = serde_json::to_string_pretty(&self.data).map_err(|e| e.to_string())?;
            let tmp = self.path.with_extension("tmp");
            fs::write(&tmp, text).map_err(|e| e.to_string())?;
            fs::rename(tmp, &self.path).map_err(|e| e.to_string())
        })();
        self.status = result.err().unwrap_or_else(|| "Saved locally".into());
    }
    fn array(&self, key: &str) -> Vec<Value> {
        self.data
            .get(key)
            .and_then(Value::as_array)
            .cloned()
            .unwrap_or_default()
    }
    fn push(&mut self, key: &str, item: Value) {
        if !self.data[key].is_array() {
            self.data[key] = json!([]);
        }
        self.data[key].as_array_mut().unwrap().push(item);
        self.save();
    }
    fn day(&self) -> Value {
        self.data
            .get("days")
            .and_then(|d| d.get(self.date.to_string()))
            .cloned()
            .unwrap_or_else(|| json!({"h":[],"w":0,"m":""}))
    }
    fn put_day(&mut self, day: Value) {
        if !self.data["days"].is_object() {
            self.data["days"] = json!({});
        }
        self.data["days"][self.date.to_string()] = day;
        self.save();
    }
    fn today_ui(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            if ui.button("‹").clicked() {
                self.date -= Duration::days(1);
            }
            ui.label(self.date.to_string());
            if ui.button("›").clicked() {
                self.date += Duration::days(1);
            }
            if ui.button("Today").clicked() {
                self.date = today();
            }
        });
        ui.collapsing("Manage habits", |ui| {
            for (i, habit) in self.array("habits").iter().enumerate() {
                ui.horizontal(|ui| {
                    ui.label(habit.as_str().unwrap_or(""));
                    if ui.small_button("Rename").clicked() {
                        self.editor = Some(("habits".into(), i, habit.to_string()));
                    }
                    if ui.small_button("Remove").clicked() {
                        if let Some(a) = self.data["habits"].as_array_mut() {
                            if i < a.len() {
                                a.remove(i);
                            }
                        }
                        self.save();
                    }
                });
            }
        });
        let mut day = self.day();
        let habits = self.array("habits");
        let mut done = day
            .get("h")
            .and_then(Value::as_array)
            .cloned()
            .unwrap_or_default();
        ui.add_space(12.0);
        ui.heading("Habit garden");
        let count = habits.iter().filter(|h| done.contains(h)).count();
        let (rect, _) = ui.allocate_exact_size(
            egui::vec2(ui.available_width(), 140.0),
            egui::Sense::hover(),
        );
        let painter = ui.painter_at(rect);
        painter.rect_filled(rect, 12.0, Color32::from_rgb(40, 49, 43));
        let ground = rect.bottom() - 20.0;
        painter.rect_filled(
            egui::Rect::from_min_max(egui::pos2(rect.left(), ground), rect.max),
            0.0,
            Color32::from_rgb(48, 67, 48),
        );
        for (i, habit) in habits.iter().enumerate() {
            let x = rect.left() + rect.width() * (i as f32 + 0.5) / habits.len().max(1) as f32;
            let bloomed = done.contains(habit);
            let y = ground
                - if bloomed {
                    58.0 + (i % 3) as f32 * 12.0
                } else {
                    25.0
                };
            let green = Color32::from_rgb(115, 150, 112);
            painter.line_segment(
                [egui::pos2(x, ground + 4.0), egui::pos2(x, y)],
                egui::Stroke::new(2.0_f32, green),
            );
            painter.circle_filled(egui::pos2(x - 5.0, ground - 12.0), 4.0, green);
            if bloomed {
                let colors = [
                    GOLD,
                    Color32::from_rgb(188, 132, 128),
                    Color32::from_rgb(153, 143, 176),
                ];
                for petal in 0..6 {
                    let a = petal as f32 * std::f32::consts::TAU / 6.0;
                    painter.circle_filled(
                        egui::pos2(x + a.cos() * 8.0, y + a.sin() * 8.0),
                        5.5,
                        colors[i % 3],
                    );
                }
                painter.circle_filled(egui::pos2(x, y), 4.0, GOLD);
            } else {
                painter.circle_filled(egui::pos2(x, y), 4.0, green);
            }
        }
        let progress = if habits.is_empty() {
            0.0
        } else {
            count as f32 / habits.len() as f32
        };
        ui.add(
            egui::ProgressBar::new(progress)
                .text(format!("{count} / {} habits", habits.len()))
                .fill(GOLD),
        );
        let mut changed = false;
        for habit in habits {
            let Some(name) = habit.as_str() else { continue };
            let mut checked = done.contains(&habit);
            if ui.checkbox(&mut checked, name).changed() {
                done.retain(|v| v != &habit);
                if checked {
                    done.push(habit.clone());
                }
                changed = true;
            }
        }
        if changed {
            day["h"] = json!(done);
        }
        ui.horizontal(|ui| {
            ui.label("New habit");
            ui.text_edit_singleline(&mut self.input);
            if ui.button("Add").clicked() && !self.input.trim().is_empty() {
                let name = self.input.trim().to_owned();
                if !self.array("habits").contains(&json!(name)) {
                    self.push("habits", json!(name));
                }
                self.input.clear();
            }
        });
        ui.separator();
        let mut water = day.get("w").and_then(Value::as_i64).unwrap_or(0);
        ui.horizontal(|ui| {
            ui.label(format!("Water · {water} glasses"));
            if ui.button("−").clicked() {
                water = (water - 1).max(0);
                changed = true;
            }
            if ui.button("+").clicked() {
                water += 1;
                changed = true;
            }
        });
        day["w"] = json!(water);
        ui.label("Mood and reflection");
        let mut mood = day.get("mood").and_then(Value::as_i64).unwrap_or(5);
        if ui
            .add(egui::Slider::new(&mut mood, 1..=10).text("Mood"))
            .changed()
        {
            day["mood"] = json!(mood);
            changed = true;
        }
        let mut note = day
            .get("m")
            .and_then(Value::as_str)
            .unwrap_or("")
            .to_owned();
        if ui
            .add(
                egui::TextEdit::multiline(&mut note)
                    .hint_text("Write about your day…")
                    .desired_rows(4),
            )
            .changed()
        {
            day["m"] = json!(note);
            changed = true;
        }
        if changed {
            self.put_day(day);
        }
        ui.separator();
        ui.heading("Focus timer");
        let now = std::time::Instant::now();
        let remaining = self
            .focus_end
            .map(|end| end.saturating_duration_since(now).as_secs())
            .unwrap_or(self.focus_left);
        if self.focus_end.is_some() && remaining == 0 {
            self.focus_end = None;
            self.focus_left = 1500;
            self.status = "Focus session complete".into();
        }
        ui.horizontal(|ui| {
            ui.label(format!("{:02}:{:02}", remaining / 60, remaining % 60));
            if ui
                .button(if self.focus_end.is_some() {
                    "Pause"
                } else {
                    "Start"
                })
                .clicked()
            {
                if self.focus_end.is_some() {
                    self.focus_end = None;
                    self.focus_left = remaining;
                } else {
                    self.focus_end = Some(now + std::time::Duration::from_secs(self.focus_left));
                }
            }
            if ui.button("Reset").clicked() {
                self.focus_end = None;
                self.focus_left = 1500;
            }
        });
        if self.focus_end.is_some() {
            ui.ctx()
                .request_repaint_after(std::time::Duration::from_secs(1));
        }
        ui.separator();
        ui.heading("Tasks");
        self.collection(ui, "tasks", "Task", true);
    }
    fn collection(&mut self, ui: &mut egui::Ui, key: &str, label: &str, tasks: bool) {
        let items = self.array(key);
        let mut replacement = items.clone();
        let mut remove = None;
        let mut changed = false;
        for (i, item) in items.iter().enumerate() {
            ui.horizontal(|ui| {
                if tasks {
                    let mut checked = item.get("d").and_then(Value::as_bool).unwrap_or(false);
                    if ui.checkbox(&mut checked, "").changed() {
                        replacement[i]["d"] = json!(checked);
                        changed = true;
                    }
                }
                let title = item
                    .get("t")
                    .or_else(|| item.get("title"))
                    .and_then(Value::as_str)
                    .or_else(|| item.as_str())
                    .unwrap_or("Entry");
                ui.label(title);
                if key == "budget" {
                    let mut income = item["type"] == "inc";
                    if ui.checkbox(&mut income, "Income").changed() {
                        replacement[i]["type"] = json!(if income { "inc" } else { "exp" });
                        changed = true;
                    }
                    let mut amount = item["amt"].as_f64().unwrap_or(0.0);
                    if ui
                        .add(
                            egui::DragValue::new(&mut amount)
                                .speed(1.0)
                                .range(0.0..=1e12),
                        )
                        .changed()
                    {
                        replacement[i]["amt"] = json!(amount);
                        changed = true;
                    }
                }
                if key == "events" {
                    ui.label(item["d"].as_str().unwrap_or(""));
                }
                if key == "goals" {
                    let mut progress = item["p"].as_i64().unwrap_or(0).clamp(0, 100);
                    if ui
                        .add(egui::Slider::new(&mut progress, 0..=100).suffix("%"))
                        .changed()
                    {
                        replacement[i]["p"] = json!(progress);
                        changed = true;
                    }
                }
                if ui.small_button("Edit").clicked() {
                    self.editor = Some((
                        key.into(),
                        i,
                        serde_json::to_string_pretty(item).unwrap_or_default(),
                    ));
                }
                if key == "library" && ui.small_button("Read").clicked() {
                    if let Some(path) = item.get("path").and_then(Value::as_str) {
                        match reader::open(std::path::Path::new(path)) {
                            Ok(book) => self.reading = Some(Reading::new(title.into(), book)),
                            Err(e) => self.status = e.to_string(),
                        }
                    } else {
                        self.status = "This entry has no local text file".into();
                    }
                }
                if ui.small_button("Remove").clicked() {
                    remove = Some(i);
                }
            });
        }
        if let Some(i) = remove {
            replacement.remove(i);
            changed = true;
        }
        if changed {
            self.data[key] = json!(replacement);
            self.save();
        }
        ui.horizontal(|ui| {
            ui.text_edit_singleline(&mut self.input);
            if ui.button(format!("Add {label}")).clicked() && !self.input.trim().is_empty() {
                let title = self.input.trim().to_owned();
                let entry = match key {
                    "tasks" => json!({"t":title,"d":false,"on":self.date.to_string(),"when":"Morning"}),
                    "events" => json!({"t":title,"d":self.date.to_string()}),
                    "goals" => json!({"t":title,"p":0,"steps":[]}),
                    "budget" => json!({"t":title,"d":self.date.to_string(),"type":"exp","amt":0,"cat":"Other"}),
                    "library" => json!({"t":title,"p":0,"st":"Want to read"}),
                    _ => json!({"t":title}),
                };
                self.push(key, entry);
                self.input.clear();
            }
        });
    }
    fn settings(&mut self, ui: &mut egui::Ui) {
        ui.heading("Local data");
        ui.label(self.path.display().to_string());
        if ui.button("Export Bloom JSON").clicked() {
            if let Some(path) = rfd::FileDialog::new()
                .set_file_name("bloom-backup.json")
                .save_file()
            {
                self.status = fs::write(
                    path,
                    serde_json::to_string_pretty(&self.data).unwrap_or_default(),
                )
                .map(|_| "Exported".into())
                .unwrap_or_else(|e| e.to_string());
            }
        }
        if ui.button("Import Bloom JSON").clicked() {
            if let Some(path) = rfd::FileDialog::new()
                .add_filter("JSON", &["json"])
                .pick_file()
            {
                match fs::read_to_string(path)
                    .map_err(|e| e.to_string())
                    .and_then(|s| serde_json::from_str::<Value>(&s).map_err(|e| e.to_string()))
                {
                    Ok(v) if v.is_object() && v.get("habits").is_some_and(Value::is_array) => {
                        let backup = self.path.with_extension("pre-import.json");
                        if let Err(e) = fs::write(&backup, self.data.to_string()) {
                            self.status = e.to_string();
                            return;
                        }
                        self.data = v;
                        self.save();
                    }
                    Ok(_) => self.status = "Expected a Bloom backup with habits".into(),
                    Err(e) => self.status = e,
                }
            }
        }
        ui.label("Import saves a pre-import copy beside the data file.");
        if ui.button("Edit complete Bloom data").clicked() {
            self.raw_editor = serde_json::to_string_pretty(&self.data).ok();
        }
    }
}
impl eframe::App for Bloom {
    fn update(&mut self, ctx: &egui::Context, _: &mut eframe::Frame) {
        egui::SidePanel::left("nav")
            .default_width(170.0)
            .show(ctx, |ui| {
                ui.add_space(18.0);
                ui.label(RichText::new("✿  Bloom").size(28.0).color(GOLD));
                ui.label("Personal life journal");
                ui.add_space(18.0);
                for (i, name) in SECTIONS.iter().enumerate() {
                    if ui.selectable_label(self.section == i, *name).clicked() {
                        self.section = i;
                        self.input.clear();
                        self.reading = None;
                    }
                }
                ui.add_space(20.0);
                ui.label(&self.status);
            });
        egui::CentralPanel::default().show(ctx, |ui| {
            egui::ScrollArea::vertical().show(ui, |ui| {
                ui.set_max_width(860.0);
                ui.add_space(14.0);
                ui.label(RichText::new(SECTIONS[self.section]).size(32.0).color(GOLD));
                ui.separator();
                match self.section {
                    0 => self.today_ui(ui),
                    1 => {
                        ui.horizontal(|ui| {
                            if ui.button("Previous week").clicked() {
                                self.date -= Duration::days(7);
                            }
                            ui.label(self.date.to_string());
                            if ui.button("Next week").clicked() {
                                self.date += Duration::days(7);
                            }
                        });
                        for offset in 0..7 {
                            let d = self.date + Duration::days(offset);
                            if ui.button(d.to_string()).clicked() {
                                self.date = d;
                                self.section = 0;
                            }
                        }
                        ui.heading("Events");
                        self.collection(ui, "events", "Event", false);
                    }
                    2 => self.collection(ui, "goals", "Goal", false),
                    3 => {
                        let mut income = 0.0;
                        let mut expenses = 0.0;
                        for entry in self.array("budget") {
                            let amount = entry["amt"].as_f64().unwrap_or(0.0);
                            if entry["type"] == "inc" {
                                income += amount;
                            } else {
                                expenses += amount;
                            }
                        }
                        ui.label(format!(
                            "Balance · {} {:.2}",
                            self.data["currency"].as_str().unwrap_or("₱"),
                            income - expenses
                        ));
                        self.collection(ui, "budget", "Entry", false);
                    }
                    4 => {
                        if let Some(mut reading) = self.reading.take() {
                            if ui.button("Close reader").clicked() {
                                self.reading = None;
                            } else {
                                reading.show(ui);
                                self.reading = Some(reading);
                            }
                        } else {
                            if ui.button("Open book").clicked() {
                                if let Some(path) = rfd::FileDialog::new()
                                    .add_filter(
                                        "Books",
                                        &["txt", "md", "html", "htm", "fb2", "pdf", "epub", "cbz"],
                                    )
                                    .pick_file()
                                {
                                    match reader::open(&path) {
                                        Ok(book) => {
                                            let title = path
                                                .file_name()
                                                .unwrap_or_default()
                                                .to_string_lossy()
                                                .into_owned();
                                            self.push(
                                                "library",
                                                json!({"t":title,"path":path.to_string_lossy()}),
                                            );
                                            self.reading = Some(Reading::new(title, book));
                                        }
                                        Err(e) => self.status = e,
                                    }
                                }
                            }
                            self.collection(ui, "library", "Book", false);
                        }
                    }
                    5 => {
                        ui.label("Journal date");
                        ui.horizontal(|ui| {
                            if ui.button("Previous day").clicked() {
                                self.date -= Duration::days(1);
                            }
                            ui.label(self.date.to_string());
                            if ui.button("Next day").clicked() {
                                self.date += Duration::days(1);
                            }
                        });
                        if ui.button("Open selected day in Today").clicked() {
                            self.section = 0;
                        }
                        let mut day = self.day();
                        let mut note = day["m"].as_str().unwrap_or("").to_owned();
                        if ui
                            .add(egui::TextEdit::multiline(&mut note).desired_rows(12))
                            .changed()
                        {
                            day["m"] = json!(note);
                            self.put_day(day);
                        }
                    }
                    6 => {
                        let areas = self.data["areas"].as_object().cloned().unwrap_or_default();
                        for (name, value) in areas {
                            let mut n = value.as_i64().unwrap_or(5).clamp(1, 10);
                            if ui
                                .add(egui::Slider::new(&mut n, 1..=10).text(&name))
                                .changed()
                            {
                                self.data["areas"][name] = json!(n);
                                self.save();
                            }
                        }
                    }
                    _ => self.settings(ui),
                }
            });
        });
        if let Some((key, index, mut text)) = self.editor.take() {
            let mut open = true;
            let mut saved = false;
            egui::Window::new("Edit entry")
                .open(&mut open)
                .show(ctx, |ui| {
                    ui.add(
                        egui::TextEdit::multiline(&mut text)
                            .desired_rows(12)
                            .desired_width(360.0),
                    );
                    if ui.button("Save entry").clicked() {
                        match serde_json::from_str::<Value>(&text) {
                            Ok(v) => {
                                if let Some(slot) = self
                                    .data
                                    .get_mut(&key)
                                    .and_then(Value::as_array_mut)
                                    .and_then(|a| a.get_mut(index))
                                {
                                    if key == "habits" && v.as_str().is_some() {
                                        let old = slot.clone();
                                        *slot = v.clone();
                                        if let Some(days) = self.data["days"].as_object_mut() {
                                            for day in days.values_mut() {
                                                if let Some(entries) = day["h"].as_array_mut() {
                                                    for entry in entries {
                                                        if *entry == old {
                                                            *entry = v.clone();
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    } else if key != "habits" {
                                        *slot = v;
                                    }
                                    self.save();
                                }
                                saved = true;
                            }
                            Err(e) => self.status = e.to_string(),
                        }
                    }
                });
            if open && !saved {
                self.editor = Some((key, index, text));
            }
        }
        if let Some(mut text) = self.raw_editor.take() {
            let mut open = true;
            let mut saved = false;
            egui::Window::new("Complete Bloom data")
                .open(&mut open)
                .show(ctx, |ui| {
                    ui.add(
                        egui::TextEdit::multiline(&mut text)
                            .desired_rows(22)
                            .desired_width(550.0),
                    );
                    if ui.button("Save data").clicked() {
                        match serde_json::from_str::<Value>(&text) {
                            Ok(value) if value.is_object() && value["habits"].is_array() => {
                                self.data = value;
                                self.save();
                                saved = true;
                            }
                            _ => self.status = "Expected a Bloom JSON object with habits".into(),
                        }
                    }
                });
            if open && !saved {
                self.raw_editor = Some(text);
            }
        }
    }
}
fn main() -> eframe::Result<()> {
    let options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default()
            .with_inner_size([1100.0, 760.0])
            .with_title("Bloom"),
        ..Default::default()
    };
    eframe::run_native(
        "Bloom",
        options,
        Box::new(|cc| {
            let mut style = (*cc.egui_ctx.style()).clone();
            style.visuals = egui::Visuals::dark();
            style.visuals.panel_fill = BG;
            style.visuals.window_fill = PANEL;
            style.visuals.widgets.active.bg_fill = GOLD;
            cc.egui_ctx.set_style(style);
            Ok(Box::new(Bloom::new()))
        }),
    )
}
