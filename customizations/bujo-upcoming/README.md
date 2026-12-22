# Journal Upcoming: collapsible section

A small `JournalCorePlugin` customization that collapses Thymer's built-in **Upcoming** section and shows a count of its visible tasks.

## Features

- Click the Upcoming heading to expand or collapse the task list.
- Stores the collapsed preference in browser `localStorage` on that device.
- Uses Thymer theme variables and respects reduced-motion settings.

## Requirements and scope

This is a code snippet for the built-in Journal plugin, not a Global Plugin. It uses Thymer's current Upcoming DOM classes (`.upcoming-container`, `.lbl-upcoming`, and `.id--auxiliary-listview`). A Thymer UI change to these classes may require an update. The preference is local to the browser profile and is not synced as workspace plugin configuration.

## Install

1. Open **Plugins → Collections** and select the Journal collection.
2. Open **Edit Code → Custom Code**.
3. Back up the existing code, then paste the contents of [`custom-code.js`](custom-code.js) into the Journal code editor.
4. Save and open a Journal day to check the Upcoming section.

To remove it, restore the backup or remove this snippet from the Journal code editor. The local collapsed preference can be cleared by removing the `dreisss.bujo.upcomingCollapsed.v1` key from that browser's local storage.
