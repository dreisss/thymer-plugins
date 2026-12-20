# thymer-plugins

My personal collection of plugins and workspace customizations for [Thymer](https://thymer.com).

This repository separates **Global Plugins** from **Collection Plugins & Customizations** so new users don't accidentally install collection-specific code as a global plugin:

- **Global Plugins** (`plugins/<name>/` with `"type": "global"`) — drop-in plugins installed workspace-wide via **Install from URL**.
- **Collection Plugins & Customizations** (`plugins/videos/`, `customizations/`) — tied to specific collections (`Videos`, `BuJo` / Journal) and installed inside the target collection's **Edit Code** slot.

---

## 1. Global Plugins

Easy one-click install for any Thymer workspace:

| Plugin | Version | Install URL / Manifest | Summary |
| --- | --- | --- | --- |
| [Equation](plugins/equation/) | `1.0.4` | [Manifest](plugins/equation/thymer-plugin.json) | Inline and block LaTeX equations with KaTeX, live popover editor, autocomplete with docs, Markdown `$...$`/`$$...$$` support, and custom macros/environments/counters. |
| [Habit Tracker](plugins/habit-tracker/) | `1.0.1` | [Manifest](plugins/habit-tracker/thymer-plugin.json) | Bullet Journal-inspired collapsible `Tracker` and `Activities` sections embedded at the top of daily Journal (`BuJo`) pages with groups, 5 tracking types, periods of the day, and non-destructive archiving. |

### Installing a Global Plugin

1. Copy the GitHub URL of the plugin folder (e.g. `https://github.com/dreisss/thymer-plugins/tree/main/plugins/equation`) or open its **Manifest** link above and copy the URL from the address bar.
2. In Thymer (as a workspace admin), open the Command Palette (`Ctrl+P` / `Cmd+P`) and go to **Plugins → Add plugin → Install from URL**.
3. Paste the URL, click **Load Plugin**, review the details, and click **Install**.
4. To receive updates later, open **Plugins → Check for updates**.

---

## 2. Collection Plugins & Workspace Customizations

Personal plugins and code modifications tied to specific collections. **Do not** install these as Global Plugins:

| Name | Kind | Target Collection | Entry / Docs | Summary |
| --- | --- | --- | --- | --- |
| [Videos](plugins/videos/) | Collection Plugin (`0.1.1`) | `Videos` | [Manifest](plugins/videos/thymer-plugin.json) · [README](plugins/videos/README.md) | Offline-first WebP thumbnails, `Humans` author matching (with declined-author memory), short `youtu.be` links, default status, cursor ref-link insert, and redirect on create. |
| [BuJo Upcoming](customizations/bujo-upcoming/) | Journal Code Modification | `BuJo` / `Journal` | [custom-code.js](customizations/bujo-upcoming/custom-code.js) · [README](customizations/bujo-upcoming/README.md) | Makes the built-in `Upcoming` section collapsible (`▾`/`▸`) with persisted state and a subtle task count badge. |

### Installing a Collection Plugin

1. **Create or open the target collection** in Thymer (for example, `Videos`).
2. **Configure properties safely:**
   - For a **brand-new** collection, paste `plugins/<name>/plugin.json` into **Edit Code → Configuration**.
   - For an **existing** collection with data, keep your existing fields and only merge the `"custom"` block from `plugins/<name>/plugin.json`.
3. Open **Edit Code → Custom Code** inside that collection and paste `plugins/<name>/dist/plugin.js`.
4. Click **Save** and reload Thymer if needed.

### Installing a Journal / Collection Code Modification (`customizations/`)

1. Open **Plugins → Collections**, open the menu (`⋯`) on the target collection (e.g. `BuJo`) → **Edit code → Custom Code**.
2. Paste the contents of `customizations/<name>/custom-code.js` and click **Save**.

---

## Repository layout

```text
thymer-plugins/
├─ plugins/
│  ├─ equation/                 # Global plugin (URL install)
│  ├─ habit-tracker/            # Global plugin (URL install, BuJo Tracker + Activities)
│  └─ videos/                   # Collection plugin (personal Videos collection)
│     ├─ thymer-plugin.json     # Package manifest (name, id, type, version, files)
│     ├─ plugin.json            # Runtime configuration & defaults
│     ├─ README.md              # Plugin-specific docs & install notes
│     ├─ src/
│     │  └─ plugin.js           # Entry point (and supporting modules)
│     └─ dist/
│        └─ plugin.js           # Production bundle committed for installs
├─ shared/
│  └─ thymer-ui/                # Reusable Thymer-native UI library (Settings shell, dialogs, ASCII scrollbar)
├─ customizations/
│  └─ bujo-upcoming/            # Lightweight Journal custom code snippet + docs
├─ scripts/
│  ├─ dev.js                    # Build + Hot Reload runner for any plugin
│  └─ new-plugin.js             # Scaffolds a new plugin under plugins/
├─ types/
│  └─ thymer.d.ts               # Official Thymer Plugin SDK type definitions
├─ jsconfig.json                # Editor IntelliSense config
└─ package.json
```

## Development

### Prerequisites

- Node.js 20+ or [Bun](https://bun.sh)
- Chrome / Chromium launched with remote debugging enabled on port `9222`

### Setup

```bash
bun install
# or: npm install
```

### Hot Reload workflow

1. Start Chrome with remote debugging pointing at your Thymer workspace:

   ```bash
   google-chrome \
     --remote-debugging-port=9222 \
     --user-data-dir="$HOME/.chrome-thymer-debug" \
     --no-first-run \
     https://yourworkspace.thymer.com
   ```

2. In that Chrome window, open **Plugins**, select your plugin → **Edit Code** → **Developer Tools** tab → **Enable Plugin Hot Reload**.
3. Run the dev watcher for the plugin you are working on:

   ```bash
   bun run dev equation
   ```

   Saving any file under `plugins/<name>/src/` or `plugins/<name>/plugin.json` rebuilds and reloads the plugin in Thymer.

### Building for release

Thymer installs the published bundle as-is (it does not run a build step on install), so always run a production build before committing a release:

```bash
# Build a single plugin
bun run build equation

# Build every plugin in plugins/
bun run build:all
```

When releasing an update:

1. Run `bun run build <name>` and verify the bundle stays within Thymer's limits (5 MiB total, 1 MiB for config/CSS).
2. Bump `version` in `plugins/<name>/thymer-plugin.json` (keep `id` and `type` unchanged).
3. Commit both `src/` and `dist/plugin.js` and push to `main`.

### Creating a new plugin

```bash
# Global app plugin
bun run new my-plugin

# Collection plugin
bun run new my-collection --collection
```

## License

[MIT](LICENSE)
