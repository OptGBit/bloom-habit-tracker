# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A solo everyday user building calm daily rituals on desktop and mobile. Uses Bloom privately to check in on habits, tasks, hydration, mood, reading, calendar planning, weekly reflection, and personal budget without accounts or social pressure.

## Product Purpose

Bloom is a quiet, local-first personal ritual and life journal designed to make daily consistency feel unhurried and restorative rather than punitive or loud. Success means opening the app feels calm, logging today takes seconds, missed or low-energy days stay gentle, and personal records remain safely in the user's own browser.

## Positioning

A zero-account, offline-ready botanical journal that works directly from `file://` with no build step, backend, or cloud requirement. Growth is tied to a rolling 14-day rhythm and Gentle Day streak protection rather than arcade XP popups or streak-reset guilt.

## Operating Context

Opened daily on desktop (wide editorial layout) and phone (compact mobile navigation) for quick check-ins, focus sessions, reading logs, and weekly Sunday resets (`Close the week gently`). Data lives locally in `localStorage` under `bloom-v1` with optional JSON export/import backups and pre-import safety snapshots.

## Capabilities and Constraints

- **No build step / `file://` compatible:** Plain HTML, CSS, and `<script defer>` JavaScript files sharing global scope (`window.Bloom`).
- **Local-first storage:** All state persists in `localStorage` with schema-validated JSON backup/restore and rollback snapshot on import.
- **Core modules:** Home Hub, Today (habits, tasks, water carafe, mood/energy, focus timer, journal), Living Tree (rolling 14-day momentum canopy), Plan (Calendar, Year & Life Wheel & Goals, 4-step Weekly Review), Life (Reading Library 2.0 & Quote Vault, Budget Ledger, Stats, Botanical Ranks & Badges).
- **Undecided / out of scope:** Cloud sync accounts, ebook/EPUB rendering, social/sharing features, and public multi-user deployment are out of scope.

## Brand Commitments

- **Name:** Bloom (`Bloom — Personal Ritual & Life Journal`).
- **Voice:** Calm, reflective, editorial, and purely botanical (no arcade `+20 XP` popups or shaming copy).
- **Key terminology:** *Gentle Day* (caps daily habit target at 3 and protects streaks), *14-day rhythm* (rolling momentum behind the Living Tree), *Queue* (saved books not yet started), *Quote vault*, *Close the week gently* (weekly review).

## Product Principles

1. **Calm over urgency:** Favour quiet encouragement and progressive disclosure over noisy dashboards or streak pressure.
2. **Local-first ownership:** Zero accounts, zero tracking, instant offline loading, and safe JSON backups the user controls.
3. **Gentle consistency:** Low-energy days still count (`Gentle Day`) and the Living Tree remembers a 14-day rhythm rather than wiping bare every morning.
4. **Simple to run and keep:** Maintain zero build tooling and clean modular files that open directly in any modern browser.
5. **Accessible clarity:** Preserve keyboard usability, screen-reader announcements, clear labels, and WCAG AA contrast across light and dark modes.

## Accessibility & Inclusion

- Supports keyboard navigation (focus-trapped modals with `inert` background, `Escape` dismissal, Arrow-key reordering on `.grip`, ArrowLeft/ArrowRight/Home/End scrubbing on Stats charts, Arrow/Home/End sub-tab navigation).
- Includes `#live` `aria-live` announcements for toasts and habit/water/mood toggles, `prefers-reduced-motion: reduce` support, and verified WCAG AA contrast in both dark and light themes.
