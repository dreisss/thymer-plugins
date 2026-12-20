# Habit Tracker

Habit tracker and daily activities log for [Thymer](https://thymer.com) Journal pages.

Adds two collapsible sections (`Tracker` and `Activities`) at the top of each daily Journal note, right above `Upcoming`.

## Features

- **Habit Tracker (`Tracker`):** Organize habits into collapsible groups (such as `goals` and `tasks`) with a daily progress counter (`done/total`).
  - Supports **Checkbox**, **Number**, **Select**, **Multi-select**, and **Text** fields.
  - Inline option creation and one-click removal (`×`) on selected pills.
- **Daily Activities (`Activities`):** Log what you did across customizable periods of the day (e.g. morning, after lunch, before night, night) using a shared pool of activity tags, plus an optional `Memory` line.
- **History-safe editing & archiving:**
  - Habits, options, periods, and tags use stable IDs, so renaming them updates past entries without losing data.
  - Deactivating a habit or period hides it from future days while keeping past days that already have data visible (marked as `archived`).
- **Synced storage:** Daily data is saved in a single hidden `tracker_data` property on each Journal day record so it syncs across devices without cluttering your Journal properties bar.

## Install

1. Open the Command Palette (`Ctrl+P` / `Cmd+P`) and go to **Plugins → Global Plugins → Add plugin → Install from URL**.
2. Paste:

   ```text
   https://github.com/dreisss/thymer-plugins/tree/main/plugins/habit-tracker
   ```

3. Click **Load Plugin** and **Install**.

## Usage

- Open any daily Journal page to view and toggle `Tracker` and `Activities`.
- Run **Command Palette → `Habit Tracker: Settings`** (or click the gear icon on either section header) to manage habits, activities, periods, groups, and archived items.

## Development

From the repository root:

```bash
bun run dev habit-tracker
bun run build habit-tracker
npm test
```
