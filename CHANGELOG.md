# Changelog

All notable changes, fixes, and upgrades to **Bloom — Personal Ritual & Life Journal** are documented here.

## [1.2.0] — 2027-01-02

### Added
- **Three.js 3D Living Tree Diorama (`js/tree3d.js`):** Interactive 3D tree with multi-species silhouettes (Pine, Willow, Golden Oak, Blossom), warm dusk lighting, root-flared trunk, earthy moss/grass base, and intentional **Shed Leaves**, **Live**, and **Full Bloom** habit states.
- **Connected Multi-Horizon Planner (`js/views/horizon.js`):**
  - **Yearly, Monthly, and Daily (30-Day) + Deep-Work Focus Mode** unified by a North Star & 8-Pillar tagging system (`★`, `#1–8`) with printable A4 PDF export.
  - **Progressive Harada 64 (Open Window):** Center 3×3 + Active Pillar Zoom view with a 1-click `Full 9×9 grid` toggle and one-click promotion to Monthly projects, Habits, or Today.
  - **Live Store Sync:** Monthly 31-day habit grids, Monthly Budget Snapshot actuals, and Daily mood/water controls read and write directly to Bloom's live `S` store.
- **Rust / Tauri Desktop Packaging (`src-tauri/`, `rust-desktop/`):** Native Windows desktop wrapper and automated versioned GitHub Release workflow (`.github/workflows/build.yml`).
- **Wooden Bookshelf & Visual Polish:** 2-tier wooden bookshelf on Read with framed annual goal ring, flickering candle, and subtle ambient gradient accents.

### Fixed
- **Light-mode contrast (`styles/components.css`, `styles/layout.css`):** Fixed `.on` button contrast in Alabaster/Light mode (`7.45:1` on active nav items) and improved `.wood-cover small` and `+` button contrast on the wooden shelf.
- **Desktop sidebar rail & subtabs:** Widened desktop `#nav` to `96px` so `CALENDAR` fits cleanly without clipping, added `Review` and `Badges`, and hid redundant `.subtabs` on desktop (`>=1100px`).
- **Mobile layout & overflow (`390px`):** Fixed horizontal overflow on Tree and Horizon `.subtabs`/`.tree-mode-bar`, capped `.fuel-list` height at `360px`, and aligned mobile `#nav` to `16px` left/right gutters.
- **Today, Read & 3D Tree UX:** Surfaced interactive **Gentle Day** toggle above the fold on Today, pointed `+ Add your first book` to the manual add form, tuned 3D Tree camera framing (`ResizeObserver`) and `disposeTree3D()` listener cleanup, and eliminated mutating reads in Horizon (`hzReadHorizon`/`hzReadMonth`/`hzReadDay`).

---

## [1.1.0] — 2026-12-30

### Added
- **Customization System (`Settings & customization`):**
  - **7 built-in themes:** Obsidian (Dark), Alabaster (Light), Minimal, Pastel, Neon / Cyberpunk, Retro, and High Contrast (all verified WCAG AA).
  - **Font & text size controls:** 5 font families (Editorial, Modern Sans, Classic Serif, Monospace, Playful / Display) and 3 text sizes (Small, Medium, Large) applied live across the app.
  - **Custom accent color & background styles:** 4 preset accent swatches + native color picker, and Soft gradient / Solid / Subtle dots background modes.
  - **Self-uploaded images & animated GIFs:** Upload PNG, JPG, WebP, or GIF files as custom background (with live preview, Cover/Contain fit, Opacity, Blur, max 8 MB) or sidebar avatar (max 4 MB), stored locally in IndexedDB.
  - **Reset to Defaults:** Resets all appearance preferences and clears uploaded media without touching habits, journal, or books.
- **Richer 60fps UI Animations:**
  - Smooth page/tab transitions, staggered card/habit/book entrances, modal/popover spring entrances, and button hover/press micro-interactions — all honoring **Reduce motion**.
- **Library Lock Controls:** Added **Lock now** button beside PIN lock status.

### Fixed
- **P0 — Reader z-index & `inert` coordination:** Raised `.modal-backdrop` (`z-index: 100`) and `.toast` (`z-index: 110`) above `.reader-overlay` (`z-index: 90`) so reader toasts and the stop-timer modal are always visible; coordinated `setBgInert()` across modals and reader.
- **P0 — Reader typography CSS cascade:** Removed duplicate `.reader-paper` / `.reader-paper p` overrides that blocked Font, Spacing, and Justify changes.
- **P1 — Electron compatibility & PIN lockout:** Replaced all `window.prompt()` calls (unsupported in Electron) with accessible `openModal()` password inputs; enabling a PIN now keeps the current session unlocked and excludes `libraryPin` from JSON exports.
- **P1 — Security hardening:** Removed unescaped `applyNameReplacements` HTML injection vector and hardened `sanitizeChapterHTML` to strip `svg`, `math`, `form`, `template` and block `data:`/`vbscript:`/`srcdoc`/`formaction`/`xlink:href`.
- **P1 — Cross-mode reader contrast:** Styled reader toolbar, footer, and `Aa` menu with reader theme tokens (`--r-bg`, `--r-paper`, `--r-ink`, `--r-line-c`) so contrast passes WCAG AA even when mixing dark app + light reader (or vice versa).
- **P1 — Reader state, Undo & PDF scroll:**
  - Synced the reading timer button inside `#reader-root` in place.
  - Deferred IndexedDB file deletion on book removal until the Undo toast expires so Undo preserves attached PDF/EPUB files.
  - Persisted `pdfLayout` and `pdfZoomMode` in `readerPrefs()`.
  - Added a separate `threshold: 0.5` visible-page observer for PDF scroll mode so off-screen preloading no longer logs unread pages.
  - Added initial focus, Tab focus trap, and focus restoration to `#reader-root`.
- **P2/P3 — Polish & A11y:**
  - Simplified and unified the Reader `Aa` popover across PDF and EPUB/TXT/MD/FB2/CBZ.
  - Light-mode `.on` buttons now honor all accent palettes (`var(--acc)` / `var(--acc-deep)`).
  - Updated Service Worker (`sw.js`) to stale-while-revalidate, synced `meta[name="theme-color"]` dynamically, and added iOS Safari install instructions.
  - Reset `S` cleanly on JSON import ("Replace all data" no longer leaves stale keys behind).
  - Fixed `.done` and unlit `.star-btn` contrast, added `aria-label`/`aria-pressed` on TTS and Calendar navigation buttons, and added missing `type="button"` attributes.

---

## [1.0.0] — 2026-12-30

### Added
- **Multi-platform Packaging:** Offline PWA (`manifest.webmanifest`, `sw.js`, PNG/SVG icons), Electron PC desktop wrapper (`electron/main.js`), Capacitor Android project (`android/`), and GitHub Actions CI workflow (`.github/workflows/build.yml`) for automated Windows `.exe` and Android `.apk` builds.
- **Custom In-App Multi-Format Reader (`js/reader.js`):** Local PDF.js `<canvas>` + selectable text layer viewer (zero iframes), plus zero-dependency EPUB, TXT, Markdown, HTML, FB2, and CBZ reader stored locally in IndexedDB.
- **Core Bloom App:** Home Hub, Today (habits, tasks, water carafe, mood/energy, focus timer, journal), Living Tree (14-day rolling momentum canopy), Calendar, Year & Life Wheel & Goals, 4-step Weekly Review, Reading Library 2.0 & Quote Vault, Budget Ledger, Stats, and Botanical Ranks & Badges.
