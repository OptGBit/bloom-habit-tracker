use std::{fs::File, io::Read, path::Path};

pub enum Book {
    Text(String),
    Images(Vec<Vec<u8>>),
}

pub fn open(path: &Path) -> Result<Book, String> {
    let ext = path
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_lowercase();
    match ext.as_str() {
        "txt" | "md" => std::fs::read_to_string(path)
            .map(Book::Text)
            .map_err(|e| e.to_string()),
        "html" | "htm" | "fb2" => {
            let bytes = std::fs::read(path).map_err(|e| e.to_string())?;
            html2text::from_read(bytes.as_slice(), 100)
                .map(Book::Text)
                .map_err(|e| e.to_string())
        }
        "pdf" => pdf_extract::extract_text(path)
            .map(Book::Text)
            .map_err(|e| e.to_string()),
        "epub" | "cbz" => {
            let file = File::open(path).map_err(|e| e.to_string())?;
            let mut zip = zip::ZipArchive::new(file).map_err(|e| e.to_string())?;
            let mut names: Vec<String> = zip
                .file_names()
                .filter(|name| {
                    let lower = name.to_lowercase();
                    if ext == "epub" {
                        lower.ends_with(".xhtml") || lower.ends_with(".html")
                    } else {
                        [".png", ".jpg", ".jpeg", ".webp", ".gif"]
                            .iter()
                            .any(|s| lower.ends_with(s))
                    }
                })
                .map(str::to_owned)
                .collect();
            names.sort();
            if names.is_empty() {
                return Err("No readable pages found".into());
            }
            let mut text = String::new();
            let mut images = Vec::new();
            for name in names {
                let entry = zip.by_name(&name).map_err(|e| e.to_string())?;
                if ext == "epub" {
                    text.push_str(&html2text::from_read(entry, 100).map_err(|e| e.to_string())?);
                    text.push_str("\n\n");
                } else {
                    let mut bytes = Vec::new();
                    entry
                        .take(32 * 1024 * 1024)
                        .read_to_end(&mut bytes)
                        .map_err(|e| e.to_string())?;
                    images.push(bytes);
                }
            }
            if ext == "epub" {
                Ok(Book::Text(text))
            } else {
                Ok(Book::Images(images))
            }
        }
        _ => Err("Unsupported book format".into()),
    }
}
