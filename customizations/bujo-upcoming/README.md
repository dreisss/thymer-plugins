# Journal — Collapsible `Upcoming`

Small `JournalCorePlugin` snippet for Thymer's Journal collection.

## What it does

- Makes the `Upcoming` heading collapsible on click, persisting its state in `localStorage`.
- Shows a task count pill next to `Upcoming` (hidden when `0`).
- Uses Thymer's active theme CSS variables and stays compatible with plugins like `Query Builder`.

## Install

> This is a **Journal collection customization**, not a Global Plugin. Do not install it via *Install from URL*.

1. In Thymer, open **Plugins → Collections** and select your Journal collection.
2. Open the menu (`⋯`) → **Edit code → Custom Code**.
3. Replace the default `class Plugin extends JournalCorePlugin {}` with [`custom-code.js`](custom-code.js).
4. Click **Save**.
