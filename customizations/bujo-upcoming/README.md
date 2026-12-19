# BuJo — Collapsible `Upcoming` with Task Count

Lightweight `JournalCorePlugin` customization for Thymer's Journal collection (`BuJo` / `Journal`).

## What it does

- Makes the built-in **`Upcoming`** heading collapsible (`▾` / `▸`) on click.
- Persists the open/collapsed state in `localStorage` (`dreisss.bujo.upcomingCollapsed.v1`) across days and reloads.
- Displays a subtle task counter pill next to **`Upcoming`** (automatically updated when tasks are added, completed, or removed; hidden when `0`).
- Inherits active Thymer theme variables (`--text-muted`, `--sidebar-bg-hover`) and stays compatible with plugins like `Query Builder`.

## How to install

> **Note:** This is a **Journal collection customization**, not a global plugin — do **not** install it via *Global Plugins → Install from URL*.

1. In Thymer, open **Plugins → Collections** and select your Journal collection (e.g. **`BuJo`**).
2. Open the menu (`⋯`) → **Edit code** → **Custom Code**.
3. Replace the default `class Plugin extends JournalCorePlugin {}` with the contents of [`custom-code.js`](custom-code.js).
4. Click **Save**.
