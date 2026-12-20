# Calendar — Event Defaults, Title Sync & Unique Names

Small `CollectionPlugin` customization for a Thymer `Calendar` collection synced with the Google Calendar plugin.

## What it does

- **`Calendar: New Event` Command Palette modal:** Creates an event from anywhere (including a daily Journal page or the Calendar view) with its real title, date (pre-filled from the active Journal day or clicked calendar cell), optional time, calendar choice, and `Confirmed` status in a single step — avoiding `"Untitled"` events being pushed to Google Calendar.
- **Automatic defaults on newly created events:** Fills missing `Date`, default `Calendar`, and `Event Status` (`Confirmed`) when creating an event outside the Calendar view so two-way Google Calendar sync can pick it up.
- **`Title` ↔ `Google Title` sync (post-link):** Once an event is linked to Google Calendar (`Google Link` populated), keeps the Thymer page title and `Google Title` aligned on local renames (stripping any deduplication suffix before writing to `Google Title`), while leaving `Google Title` empty on brand-new events so Google Calendar sync creates them and fills `Google Link` automatically.
- **Unique event names:** Appends `(YYYY-MM-DD)`, `(YYYY-MM-DD HH:MM)`, or `#2` only when duplicate event titles exist in the collection.

## Install

> This is a **`Calendar` collection customization**, not a Global Plugin. Do not install it via *Install from URL*.

1. In Thymer, open **Plugins → Collections** and select your `Calendar` collection.
2. Open the menu (`⋯`) → **Edit code → Custom Code**.
3. Replace the default `class Plugin extends CollectionPlugin {}` with [`custom-code.js`](custom-code.js).
4. Click **Save**.
