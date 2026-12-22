# Habit Tracker

Habit tracker and daily activities log for [Thymer](https://thymer.com) Journal pages.

Adds a compact **Tracker** button to the Journal properties bar (right-aligned) that opens a clean popup for logging daily habits and activities, with quick links to **Reports** and **Settings** (centered dialog on desktop, full-screen on mobile).

## Features

- **Habit Tracker (`Tracker`):** Organize habits into collapsible groups (such as `goals` and `tasks`) with progress cards, group completion rings, streak badges, and a daily counter (`done/total`).
  - Supports **Checkbox**, **Number** (with optional daily goal, unit, and progress ring), **Select** & **Multi-select** (with optional preferred choices that count toward daily completion and streaks), **Text**, and **Quit / Limit** (live elapsed abstinence timer with optional day goal and confirmable reset).
  - **Weekday scheduling & Time Off:** Choose active days per habit and define **Time Off** date ranges (vacations or holidays for all habits or selected habits) so unscheduled/paused habits stay hidden and never break your streak.
  - **Extraordinary days:** Use **+ Extraordinary** inside the Tracker popup to temporarily enable any unscheduled or paused habit for a specific day.
  - Inline option creation and one-click removal (`×`) on selected pills.
- **Daily Activities (`Activities`):** Log what you did across customizable, color-coded periods of the day (e.g. morning, after lunch, before night, night) using a shared pool of activity tags, plus an optional `Memory` line.
- **Activity settings:** Manage shared activity tags in alphabetical order and filter them with the settings search field. Existing workspace tags stay in the synced plugin configuration; the built-in defaults remain unchanged.
- **Overview Reports:** Click **Reports** inside the Tracker popup (or run `Habit Tracker: Reports`) to open weekly, monthly, and yearly reports with streaks, completion heatmaps, line charts for numeric habits, per-option breakdowns for select/multi-select habits (with hover/click-to-pin day highlighting and **Color by type**), per-habit statistics, activity breakdowns, and a daily memories timeline.
- **History-safe editing & archiving:**
  - Habits, options, periods, and tags use stable IDs, so renaming or reordering via drag-and-drop always preserves historical data.
  - Deactivating a habit or period hides it from future days while keeping past days with recorded data visible (marked as `archived`), with permanent delete available for archived items.
- **Synced storage:** Daily data is saved in a single hidden `tracker_data` property on each Journal day record so it syncs across devices without cluttering your Journal properties bar.

## Install

1. Open **Plugins → Global Plugins → Add plugin → Install from URL**.
2. Paste:

   ```text
   https://github.com/dreisss/thymer-plugins/tree/main/plugins/habit-tracker
   ```

3. Click **Load Plugin** and **Install**.

To update later, use **Plugins → Check for updates** and review the release before applying it.

## Usage

- Open any daily Journal page and click the **Tracker** button in the properties bar to log habits, activities, and daily memories. The button is restored if Thymer rebuilds the properties bar after a mobile edit.
- Inside the popup, click **Settings** (or run **Command Palette → `Habit Tracker: Settings`**) to manage habits, activities, periods, groups, and archived items.
- Inside the popup, click **Reports** (or run **Command Palette → `Habit Tracker: Reports`**) to view weekly, monthly, and yearly reports or export CSV/JSON.

## Data and privacy

Habit definitions and settings are stored in the plugin's workspace configuration. Daily habit values, activity logs, and memories are stored on each Journal day record in a hidden `tracker_data` property, so the history travels with your workspace data. The plugin does not send this information to an external service. Reports read the Journal history and exports are initiated by you.

## Troubleshooting

- **Tracker button is missing:** Open a daily Journal page, confirm the plugin is enabled, then reload the page once the plugin finishes installing.
- **A renamed habit seems to have lost history:** Renaming keeps the habit's stable ID. Confirm the old item was renamed rather than permanently deleted; archived items can be restored in **Settings → Archived**.
- **Update warning mentions edited JavaScript:** Save custom code in your own fork before updating. Your catalog and Journal records are separate from the generated JavaScript.

## Development

From the repository root:

```bash
bun run dev habit-tracker
bun run build habit-tracker
npm test
```
