# thymer-plugins

Plugins and workspace customizations for [Thymer](https://thymer.com).

- **Global Plugins** (`plugins/<name>/` with `"type": "global"`) — work in any Thymer workspace via **Install from URL**.
- **Collection Plugins & Customizations** (`plugins/videos/`, `customizations/`) — tied to specific collections and installed via the collection's **Edit Code** panel.

---

## Global Plugins

| Plugin | Version | Manifest | Description |
| --- | --- | --- | --- |
| [Equation](plugins/equation/) | `1.0.16` | [thymer-plugin.json](plugins/equation/thymer-plugin.json) | Inline and block LaTeX equations with KaTeX, popover editor, command autocomplete with docs, Markdown `$...$`/`$$...$$` conversion, and custom macros/environments/counters. |
| [Property Manager](plugins/property-manager/) | `1.0.4` | [thymer-plugin.json](plugins/property-manager/thymer-plugin.json) | Centralized property manager: synchronize shared properties and Choice options across collections, apply property templates, reorder collection fields, and set default values on record creation. |
| [Habit Tracker](plugins/habit-tracker/) | `1.2.22` | [thymer-plugin.json](plugins/habit-tracker/thymer-plugin.json) | Right-aligned Journal properties-bar **Tracker** button opening a clean popup for daily habits and activities, with line charts, per-option breakdowns, streaks, goals, reports, and non-destructive archiving. |
| [Mobile Search Button](plugins/mobile-search-button/) | `1.0.3` | [thymer-plugin.json](plugins/mobile-search-button/thymer-plugin.json) | Adds a theme-native floating Search button directly above the mobile `+` button for quick thumb-friendly access to Search / Command Palette. |

### Installing a Global Plugin

1. Open the Command Palette (`Ctrl+P` / `Cmd+P`) and go to **Plugins → Add plugin → Install from URL**.
2. Paste the GitHub folder URL (e.g. `https://github.com/dreisss/thymer-plugins/tree/main/plugins/equation`).
3. Click **Load Plugin** and **Install**.
4. To update later, open **Plugins → Check for updates**.

### Updates and saved data

Thymer updates the plugin's JavaScript from its manifest URL. Existing plugin configuration is retained and merged with the new version. Habit Tracker catalogs and Equation settings are stored in that configuration; Habit Tracker daily entries remain on their Journal records. The plugins also migrate their supported legacy local settings caches on first load after an update.

If Thymer says **“Your edits will be replaced”** or **“Updating replaces your current JavaScript”**, it found JavaScript or CSS edits made in Thymer's editor. Those code edits are replaced by the published release and are separate from plugin settings and workspace records. Copy any custom code changes into your own fork before updating; otherwise, install and update from the official manifest URL without editing the generated JavaScript.

---

## Collection Plugins & Customizations

Do not install these via Global Plugins → Install from URL.

| Name | Type | Target Collection | Files | Description |
| --- | --- | --- | --- | --- |
| [Videos](plugins/videos/) | Personal Collection Plugin (`0.1.1`) | `Videos` | [Manifest](plugins/videos/thymer-plugin.json) · [README](plugins/videos/README.md) | Personal plugin for my `Videos` / `Humans` setup: offline WebP thumbnails, author matching, short `youtu.be` links, default status, and cursor link insertion. |
| [Journal Upcoming](customizations/bujo-upcoming/) | Journal Customization | Journal | [custom-code.js](customizations/bujo-upcoming/custom-code.js) · [README](customizations/bujo-upcoming/README.md) | Makes the built-in `Upcoming` section collapsible with persisted state and a task count pill. |
| [Calendar Events](customizations/calendar-events/) | Collection Customization | `Calendar` | [custom-code.js](customizations/calendar-events/custom-code.js) · [README](customizations/calendar-events/README.md) | Adds `Calendar: New Event` modal, auto-fills Date/Calendar/Status defaults, syncs `Title` ↔ `Google Title`, and deduplicates identical event names. |

---

## Repository Layout

```text
thymer-plugins/
├─ plugins/
│  ├─ equation/                 # Global plugin (URL install)
│  ├─ property-manager/         # Global plugin (URL install)
│  ├─ habit-tracker/            # Global plugin (URL install)
│  ├─ mobile-search-button/     # Global plugin (URL install)
│  └─ videos/                   # Personal collection plugin
├─ shared/
│  └─ thymer-ui/                # Shared settings shell, dialogs, and scrollbar styles
├─ customizations/
│  ├─ bujo-upcoming/            # Collapsible Upcoming snippet for Journal
│  └─ calendar-events/          # Calendar event defaults, title sync & deduplication
├─ scripts/
│  ├─ dev.js                    # esbuild bundler + Chrome CDP hot reload
│  └─ new-plugin.js             # Scaffolds a new plugin under plugins/
├─ types/
│  └─ thymer.d.ts               # Thymer Plugin SDK type definitions
└─ package.json
```

## Development

Requires Node.js 20+ or [Bun](https://bun.sh).

```bash
bun install
npm test
```

### Hot Reload

1. Launch Chrome with remote debugging on port `9222`:

   ```bash
   google-chrome \
     --remote-debugging-port=9222 \
     --user-data-dir="$HOME/.chrome-thymer-debug" \
     --no-first-run \
     https://yourworkspace.thymer.com
   ```

2. In Thymer, open **Plugins → `<plugin>` → Edit Code → Developer Tools → Enable Plugin Hot Reload**.
3. Run:

   ```bash
   bun run dev equation
   ```

### Building & Scaffolding

```bash
bun run build equation          # Build one plugin
bun run build:all               # Build all plugins
bun run new my-plugin           # New global plugin
bun run new my-col --collection # New collection plugin
```

## License

[MIT](LICENSE)
