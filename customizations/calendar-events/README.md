# Calendar Events: defaults, title sync, and unique names

A `CollectionPlugin` customization for a Calendar collection. It adds a native event-creation dialog, applies missing event defaults, keeps linked event titles aligned, and disambiguates duplicate names.

## Features

- **Calendar: New Event** opens a date/time range (Start Date, Start Time, End Date, End Time), calendar, and status dialog from the Command Palette.
- New records can inherit the selected Calendar and active Journal or clicked calendar date.
- Fills missing Date, Calendar, and Event Status values on newly created records.
- Keeps `Title` and `Google Title` aligned after an event has a Google Link.
- Adds a date or sequence suffix only when event titles collide.
- Uses a full-screen event form on mobile and comfortable touch-sized controls.

## Requirements and scope

This is a manual Calendar collection customization, not a Global Plugin. It is designed to work alongside the Google Calendar sync plugin, but does not replace that plugin or perform Google authentication itself. It expects properties named `Date`, `Calendar`, `Event Status`, `Google Title`, and `Google Link` (or corresponding recognized IDs), plus a `Confirmed` status choice if that is the desired default. The built-in Calendar field IDs may vary by workspace. Review and adapt field IDs, labels, and default status to your collection before use.

The snippet can update Calendar collection records. Back up existing collection code and try it in a test collection before enabling it on a live synced Calendar. Its event defaults and title synchronization can affect records that the external sync plugin processes.

## Install

1. Open the target Calendar collection's **Edit Code** panel.
2. Back up the existing collection code.
3. Adapt the property IDs and labels in [`custom-code.js`](custom-code.js) to match the target collection.
4. Paste the complete file into **Custom Code**, save, and try creating a test event.

To remove it, restore the previous collection code. This snippet has no separate build step.
