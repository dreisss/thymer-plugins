# Habit Tracker

Bullet Journal-inspired collapsible habit tracker embedded directly at the top of each daily **Journal / BuJo** page in [Thymer](https://thymer.com) (above `Upcoming`).

## Features

- **Collapsible `Tracker` section** right above `Upcoming` in every daily Journal page, with a progress badge (`done/total`) and state persisted across reloads.
- **Collapsible groups** (e.g. `goals`, `tasks`, `activities`) — fully customizable.
- **5 native-feeling tracking types**:
  - `Checkbox` — circular toggle
  - `Number` — inline numeric input with `-` / `+` stepper
  - `Select` — single-select pill dropdown with theme-adaptive colors
  - `Multi-select` — multi-select pill dropdown with inline option creation
  - `Text` — clean inline text note
- **Non-destructive archiving**: deactivate any habit (`active: false`) without losing historical data. Past days that already recorded a value still display it subtly with an `archived` tag.
- **Synced & schema-clean**: daily values are stored in a single hidden `tracker_data` text property on each Journal day record (zero schema clutter in `BuJo`, synced across devices by Thymer).
- **100% theme-native**: adapts automatically to any light or dark Thymer theme using native CSS tokens.

## Install

In Thymer, open **Plugins → Global Plugins → Add plugin → Install from URL** and paste:

```text
https://github.com/dreisss/thymer-plugins/tree/main/plugins/habit-tracker
```

## Commands

- **Habit Tracker: Settings** — add, edit, reorder, deactivate, or reactivate habits, activities, periods, and groups.

## Development

```bash
bun run dev habit-tracker
bun run build habit-tracker
npm test
```
