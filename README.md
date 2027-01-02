# Bloom — Personal Ritual & Life Journal

A quiet, local-first habit garden, multi-horizon life planner, budget ledger, 3D tree studio, and offline multi-format e-book reader (`PDF`, `EPUB`, `TXT`, `MD`, `HTML`, `FB2`, `CBZ`) built to run on **PC (Rust / Tauri & standalone egui)**, **Android**, and directly in any browser with zero accounts.

## Quick Start

### 1. Run Directly (Browser)
Open `index.html` in Chrome, Edge, Firefox, or Safari. No server or build step required.

### 2. Install as Offline PWA (PC & Android)
Serve the folder over HTTPS (or `localhost` / GitHub Pages) and click **Install app** in **Settings** (or use your browser's *Install app* menu). The Service Worker (`sw.js`) caches the entire app and `vendor/` assets for offline use.

### 3. Tauri v2 (Rust) PC Desktop App
Requires `rustup` and MSVC C++ Build Tools:
```powershell
npm.cmd install
npm.cmd run tauri:icon  # Generate desktop icons from icons/icon-512.png
npm.cmd run start:pc     # Run Tauri dev window locally
npm.cmd run build:pc     # Build Windows installer (.exe / .msi)
```

For the standalone pure-Rust `egui` desktop app, see [rust-desktop/README.md](rust-desktop/README.md).

### 4. Android App (`.apk` via Capacitor)
```powershell
npm.cmd install
npm.cmd run sync:android # Copies web assets to www/ and syncs android/
npm.cmd run open:android # Opens android/ in Android Studio to build/run APK
```

### 5. Cloud Builds (No Local SDKs Needed)
On GitHub, open **Actions → Build & Release PC & Android Apps → Run workflow** (or push a tag like `v1.1.0`) to stamp the version across all manifests, attach matching `CHANGELOG.md` notes, and build:
- `Bloom_<ver>_x64-setup.exe` / `.msi` (Tauri Rust PC installer)
- `Bloom-v<ver>-rust-desktop-win64.exe` (Standalone native Rust `egui` portable app)
- `Bloom-v<ver>-android.apk` (Android APK)

## Project Layout
- `index.html` — HTML shell & deferred script loader
- `js/` — Core state (`state.js`, `utils.js`), views (`views/`), 3D/2D tree (`tree.js`, `tree3d.js`), offline reader (`reader.js`), and router (`app.js`)
- `styles/` — Theme tokens (`tokens.css`), layout (`layout.css`), and components (`components.css`)
- `icons/` & `vendor/` — App icons plus bundled `pdf.js` & `three.js`
- `src-tauri/` — Tauri v2 Rust desktop backend
- `rust-desktop/` — Standalone native Rust (`egui`) desktop application
- `android/` & `scripts/` — Capacitor Android project and web-asset bundler (`prepare-web.js`)

## Local-First Data & Backups
- Habits, tasks, mood, goals, horizon plans, budget, reading progress, and settings live in `localStorage` (`bloom-v1`).
- Imported PDF/EPUB/CBZ book files and custom backgrounds/avatars live in `IndexedDB` (`bloom-files`).
- Export or restore a JSON backup anytime via **Settings → Export JSON / Import JSON**.
