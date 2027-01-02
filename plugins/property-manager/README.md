# Property Manager

Centralized property manager for Thymer: synchronize shared properties and `Choice` options across collections, save and apply reusable property templates, rearrange collection fields, and configure default values on record creation.

![Property Manager plugin for Thymer](screenshot.png)

## Features

- **Workspace Discovery**: Automatically scans your collections for shared properties (grouped by field ID or matching name and type), flags drift between collections, and lets you import them in one click.
- **Choice Editor & History-Safe Sync**: Add, rename, reorder (drag-and-drop), recolor (all 15 Thymer enum colors), set Tabler icons, and archive/restore options from a single place. Preserves existing local choice IDs (matching by ID or label), archives removed options (`active: false`), avoids resurrecting deleted fields on ID collision, and optionally updates view filter queries (`@Videos.Status = "..."`) on rename.
- **Diff Preview, Fresh Reads & Pull**: Re-reads live collection configs right before saving, shows a per-collection preview of pending changes (`+1 option · 1 updated · 1 view`), and lets you pull changes edited directly in a collection back into the global definition.
- **Property Templates**: Assemble reusable bundles by selecting from all available workspace properties (managed + discovered, A–Z with quick search), edit fields or rename templates inline, and apply them additively to target collections in one click.
- **Rearrange Fields**: Drag-and-drop reorder any collection's user-defined properties while keeping system and archived fields safely anchored in place.
- **Default Values**: Automatically populate empty properties (`Choice`, `Text`, `Number`, `URL`, `Date / Time` presets `Today`/`Now`, `Tags`) whenever a new record is created, without ever overwriting existing values.

## Installation

1. Open **Plugins → Global Plugins → Add plugin → Install from URL**.
2. Paste:

   ```text
   https://github.com/dreisss/thymer-plugins/tree/main/plugins/property-manager
   ```

3. Click **Load Plugin** and **Install**.

To update later, use **Plugins → Check for updates** and review the release before applying it.

## Usage

1. Open the Command Palette and run **`Property Manager`**.
2. Use **Discover & Import** or **New Property** to manage shared properties and click **Sync** / **Sync All**.
3. Open **Templates**, **Rearrange**, or **Default Values** under **Tools** in the sidebar to manage bundles, field order, and automatic defaults.

## Data and safety

Property Manager stores its managed property definitions, templates, and default-value rules in the plugin's workspace configuration. Applying or syncing changes edits the selected collections' configurations. Review the per-collection diff before using **Sync** or **Sync All**. The plugin does not send workspace data to an external service.

Choice options retain their existing IDs when renamed or reordered. Removed options can be archived and restored. Property templates apply additively; existing collection properties and values are not overwritten by a template. Default-value rules fill empty fields only.

## Troubleshooting

- **A property is missing from discovery:** Open Property Manager again to refresh the workspace scan, and check that the property is active in its collection.
- **A collection shows drift:** Use **Pull** to bring the collection's current definition into the manager, or inspect the diff before syncing the managed definition back.
- **Update warning mentions edited JavaScript:** The published bundle replaces local code edits. Keep custom code in your own fork; the manager's configuration is stored separately.

If Property Manager is useful to you, consider starring the [repository on GitHub](https://github.com/dreisss/thymer-plugins). Feedback and contributions are welcome.
