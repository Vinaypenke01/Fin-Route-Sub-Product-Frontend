# FinRoute Collect — Flutter Developer Handoff Package

Share this entire `flutter-handoff/` folder with the mobile app developer. It contains the complete technical & UI specification, brand assets, bilingual string references, and environment template.

## Contents
- `FLUTTER_MOBILE_APP_SPEC.md` — Full architecture, UI wireframes, screen-by-screen specs, Supabase Edge Function contracts, SQLite Outbox design, and delivery milestones (`M1`–`M5`).
- `LATEST_UPDATES.md` — **Read this too!** Latest features & backend updates (Lender Plan Duration & 3-day Expiry Alert, Lender Details screen, configurable Collection Day, in-app Legal/Consent screens, Admin log deletion/error resolution & log pagination).
- `.env.example` — Client environment template (Master Supabase URL & public anon key only; **never** bundle `service_role` or admin secrets).
- `assets/`
  - `finroute_logo.png` — Primary FinRoute brand logo (used in App Bar, Login, Landing, and PDF reports).
  - `icons/` — App launcher icons (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon-180.png`).
  - `landing/` — Reference UI preview images (`app-mobile-screen.png`, `ledger-phone.png`).
- `reference/`
  - `translations.js` — Exact English (`en`) & Telugu (`te`) app UI strings.
  - `landingContent.js` — Exact English & Telugu landing/FAQ copy.
  - `tourSteps.js` — Guided tour chapters & step copy.
  - `pubspec_dependencies.yaml` — Recommended Flutter packages and `assets:` config snippet.

## Quick Start for the Flutter Developer
1. Read `FLUTTER_MOBILE_APP_SPEC.md` first.
2. Create a new Flutter project (`flutter create finroute_collect`), copy `assets/` into the project, and merge `reference/pubspec_dependencies.yaml` into `pubspec.yaml`.
3. Ask the project owner for the **Master Supabase URL** and **Master Publishable/Anon Key** to populate `.env` (never commit `.env`).
4. Build `M1` → `M5` as outlined in Section 8 of `FLUTTER_MOBILE_APP_SPEC.md`.
