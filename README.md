# Bloom — Personal Ritual & Life Journal

A quiet, local-first habit garden, life journal, budget ledger, and offline multi-format e-book reader (`PDF`, `EPUB`, `TXT`, `MD`, `HTML`, `FB2`, `CBZ`) built to run on **PC**, **Android**, and directly in any browser with zero accounts.

## Quick Start

### 1. Run Directly (Browser)
Open `index.html` in Chrome, Edge, Firefox, or Safari. No server or build step required.

### 2. Install as Offline PWA (PC & Android)
Serve the folder over HTTPS (or `localhost` / GitHub Pages) and click **Install app** in **Settings & backup** (or use your browser's *Install app* menu). The Service Worker (`sw.js`) caches the entire app and `vendor/pdfjs/` for offline use.

### 3. PC Desktop App (Windows `.exe` via Electron)
```powershell
npm.cmd install
npm.cmd run start:pc     # Run desktop window locally
npm.cmd run build:pc     # Build Windows installer + portable .exe in dist/
```

### 4. Android App (`.apk` via Capacitor)
```powershell
npm.cmd install
npm.cmd run sync:android # Copies web assets to www/ and syncs android/
npm.cmd run open:android # Opens android/ in Android Studio to build/run APK
```

### 5. Cloud Builds (No Android Studio Needed)
On GitHub, open **Actions → Build PC & Android Apps → Run workflow** (or push a tag like `v1.0.0`) to automatically build and download both:
- `bloom-windows-exe` (`.exe` installer & portable app)
- `bloom-android-apk` (`.apk` you can install directly on Android)

## Local-First Data & Backups
- Habits, tasks, mood, goals, budget, reading progress, and settings live in `localStorage` (`bloom-v1`).
- Imported PDF/EPUB/CBZ book files live in `IndexedDB` (`bloom-files`).
- Export or restore a JSON backup anytime via **Settings → Export JSON / Import JSON**.
