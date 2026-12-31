# Habit Tracker

Habit tracker, daily activities log, and daily/weekly planner for [Thymer](https://thymer.com) Journal pages.

![Habit Tracker plugin for Thymer](screenshot.png)

Adds a compact **Tracker** button to the Journal properties bar (right-aligned) that opens a clean popup for logging daily habits and activities, with quick links to **Planner**, **Reports**, and **Settings** (centered dialog on desktop, full-screen on mobile).

## Features

- **Habit Tracker (`Tracker`):** Organize habits into collapsible groups (such as `goals` and `tasks`) with progress cards, group completion rings, streak badges, status filters (`All`, `Pending`, `Done`), and a daily counter (`done/total`).
  - Supports **Checkbox**, **Number** (with optional daily goal, unit, and progress ring), **Select** & **Multi-select** (with optional preferred choices that count toward daily completion and streaks), **Text**, and **Quit / Limit** (live elapsed abstinence timer with optional day goal and confirmable reset).
  - **Weekday scheduling, periods & Time Off:** Choose active days and optional time-of-day periods/hours for both **Habits** and **Activity Periods**, and define **Time Off** date ranges (vacations or holidays for all items or selected habits/periods) so unscheduled/paused items stay hidden and never break your streak.
  - **Extra / unscheduled habits:** Use **+ Add extra** inside the Tracker popup to temporarily enable any unscheduled or paused habit for a specific day.
  - **Searchable choice dropdowns:** Type to filter options in any Select/Multi-select dropdown and create missing options on the fly.
  - **Guaranteed save:** Pending text and numeric edits are flushed automatically when clicking **Done**, switching days, or closing the modal.
- **Daily Activities (`Activities`):** Log what you did across customizable, color-coded periods of the day (e.g. morning, after lunch, before night, night) with day-of-week filtering (`Scheduled` / `All days`), shared activity tags, and an optional auto-growing `Memory` note.
- **Daily, 3-Day, Weekly & Monthly Planner (`Habit Tracker: Planner`):** Open a dedicated Thymer custom panel with **Day** view (inline calendar, `00:00–24:00` hourly `Schedule` & `Activities` lanes with `2h–15m` zoom, `Anytime Habits` with discreet `+ Extra`, **Memory**, and connected collection **Events** configured in **Settings → Planner & Events**), **3 Days** view, **Week** view, and **Month** view.
- **Overview Reports (`Habit Tracker: Reports`):** View weekly, monthly, and yearly reports with streaks, completion heatmaps, line charts for numeric habits, per-option breakdowns for select/multi-select habits, **Activities**, **Memories**, and **Archived & Changes**.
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

- Open any daily Journal page and click **Planner** or **Tracker** in the properties bar to plan your day or log habits, activities, and daily memories. The buttons are restored if Thymer rebuilds the properties bar after a mobile edit.
- Inside the popup, click **Planner** (or run **Command Palette → `Habit Tracker: Planner`**) to open the full-width Day / 3 Days / Week / Month planner panel.
- Inside the popup, click **Settings** (or run **Command Palette → `Habit Tracker: Settings`**) to manage habits, activities, periods, groups, **Planner & Events**, archived items, and **Export Data** (CSV/JSON by month, custom range, or all records).
- Inside the popup, click **Reports** (or run **Command Palette → `Habit Tracker: Reports`**) to view weekly, monthly, and yearly reports.

## Screenshots

| Planner (`Day` / `3 Days` / `Week` / `Month`) | Reports (`Overview` / `Matrix` / `Activities` / `Memories`) |
| --- | --- |
| ![Habit Planner view](planner.png) | ![Habit Reports view](reports.png) |

| Settings (`Habits` / `Activities` / `Time Off` / `Planner & Events`) |
| --- |
| ![Habit Tracker Settings view](settings.png) |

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
