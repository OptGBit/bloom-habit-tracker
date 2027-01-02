# Bloom native desktop

This is the Rust desktop implementation. It runs independently of the web app.

## Run

From a Visual Studio 2022 x64 Developer Command Prompt, in the project root:

```powershell
cargo run --release --manifest-path rust-desktop/Cargo.toml
```

To build the executable:

```powershell
cargo build --release --manifest-path rust-desktop/Cargo.toml
```

The executable is in `rust-desktop/target/release/bloom-desktop.exe`.
Windows builds require the Visual C++ build tools and Windows SDK.

## Data

Use Settings to import or export a Bloom JSON backup. The native app stores
its data in the user's local application data directory. Import creates a
pre-import copy beside that file. Book file paths refer to the original
files, which must remain available.

## Differences

The native interface uses egui. PDF and EPUB reading currently uses extracted
text, with EPUB chapters sorted by filename. CBZ displays image pages. The
original web app remains available for its illustrated garden, richer reader
layout, specialized journaling tools, and browser and Android support.
