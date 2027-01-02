# Habit Tracker

Habit tracker, daily activities log, and daily/weekly planner for [Thymer](https://thymer.com) Journal pages.

![Habit Tracker plugin for Thymer](screenshot.png)

Adds a compact **Tracker** button to the Journal properties bar (right-aligned) that opens a clean popup for logging daily habits and activities, with quick links to **Planner**, **Reports**, and **Settings** (centered dialog on desktop, full-screen on mobile).

## Features

- **Habit Tracker (`Tracker`):** Collapsible habit groups with completion rings, streak badges, status filters (`All`, `Pending`, `Done`), and a daily counter (`done/total`).
  - Supports **Checkbox**, **Number** (optional daily goal, unit, and progress ring), **Select** & **Multi-select** (optional preferred options for completion/streaks), **Text**, and **Quit / Limit** (live elapsed timer with optional day goal and confirmable reset).
  - **Schedules, weekly goals & Time Off:** Set active weekdays, flexible `X× / week` weekly goals, optional time ranges, **Time Off** date ranges, or single-day **Rest today** skips so paused/unscheduled items stay hidden without breaking streaks.
  - **Extra habits & quick edits:** Enable unscheduled habits for a single day via **+ Extra**, filter dropdown options by typing (and add missing options inline), and save pending edits automatically on **Done**, day switch, or close.
- **Daily Activities (`Activities`):** Log activities across color-coded time periods with day-of-week filtering (`Scheduled` / `All days`), shared tags, and an auto-growing **Memory** note.
- **Planner (`Habit Tracker: Planner`):** Dedicated custom panel with **Day** (inline calendar, `00:00–24:00` `Schedule` & `Activities` lanes with `2h–15m` zoom, `Anytime Habits`, **Memory**, and connected collection **Events**), **3 Days**, **Week**, and **Month** (`Events`, `Tasks`, `Schedule`, and `Activities` tabs with multi-day spans, live search with pinned filters and `Go to …` jump, per-tab progress, and click-a-day to open its Tracker). Non-task Journal lines with an inline time marker (e.g. `@14:00` or `@14:00 - 15:30`) or configured hashtags (such as `#log` / `#logs`, customizable with color & icon in **Settings → Planner & Events**) also appear across all Planner views with dedicated cards and direct links back to the Journal page. On mobile, Planner focuses on the single-day view with tabbed `Schedule` / `Activities` lanes.
- **Reports (`Habit Tracker: Reports`):** Weekly, monthly, and yearly overview with streaks, heatmaps, numeric line charts, per-option breakdowns, **Activities**, **Memories**, and **Archived & Changes**.
- **History-safe & synced:** Stable slug IDs preserve history across renames and drag-and-drop reordering; archiving hides items from future days while keeping past records intact (`archived`). Daily entries live in a hidden `tracker_data` Journal property so data syncs across devices.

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
- Inside the popup, click **Settings** (or run **Command Palette → `Habit Tracker: Settings`**) to manage habits, activities, periods, groups, **Planner & Events**, **Sidebar** shortcuts (`Tracker`, `Planner`, `Reports`), archived items, and **Export Data** (CSV/JSON by month, custom range, or all records).
- Inside the popup, click **Reports** (or run **Command Palette → `Habit Tracker: Reports`**) to view weekly, monthly, and yearly reports.

## Screenshots

| Planner (`Day` / `3 Days` / `Week` / `Month`) | Reports (`Overview` / `Matrix` / `Activities` / `Memories`) |
| --- | --- |
| ![Habit Planner view](planner.png) | ![Habit Reports view](reports.png) |

| Settings (`Habits` / `Activities` / `Time Off` / `Export Data`) | Mobile (`Tracker`) |
| --- | --- |
| ![Habit Tracker Settings view](settings.png) | ![Habit Tracker mobile view](mobile-tracker.png) |

## Data and privacy

Habit definitions and settings are stored in the plugin's workspace configuration. Daily habit values, activity logs, and memories are stored on each Journal day record in a hidden `tracker_data` property, so the history travels with your workspace data. The plugin does not send this information to an external service. Reports read the Journal history and exports are initiated by you.

## Troubleshooting

- **Tracker button is missing:** Open a daily Journal page, confirm the plugin is enabled, then reload the page once the plugin finishes installing.
- **A renamed habit seems to have lost history:** Renaming keeps the habit's stable ID. Confirm the old item was renamed rather than permanently deleted; archived items can be restored in **Settings → Archived**.
- **Update warning mentions edited JavaScript:** Save custom code in your own fork before updating. Your catalog and Journal records are separate from the generated JavaScript.

If Habit Tracker is useful to you, consider starring the [repository on GitHub](https://github.com/dreisss/thymer-plugins). Feedback and contributions are welcome.

## Development

From the repository root:

```bash
bun run dev habit-tracker
bun run build habit-tracker
npm test
```
