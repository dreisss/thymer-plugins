# thymer-plugins

My personal collection of plugins for [Thymer](https://thymer.com).

Each plugin lives in its own folder under `plugins/` with a `thymer-plugin.json` manifest and a prebuilt `dist/plugin.js` bundle, so it can be installed directly in Thymer from a GitHub URL and updated through **Check for updates**.

## Plugins

| Plugin | Type | Version | Install URL / Manifest | Summary |
| --- | --- | --- | --- | --- |
| [Equation](plugins/equation/) | Global | `1.0.3` | [Manifest](plugins/equation/thymer-plugin.json) | Inline and block LaTeX equations with KaTeX, live popover editor, autocomplete with docs, Markdown `$...$`/`$$...$$` support, and custom macros/environments/counters. |
| [Videos](plugins/videos/) | Collection | `0.1.0` | [Manifest](plugins/videos/thymer-plugin.json) | **Personal / workspace-specific** plugin for my `Videos` collection: offline-first WebP thumbnails, `Humans` author matching (with declined-author memory), short `youtu.be` links, default status, cursor ref-link insert, and redirect on create. |

![Equation plugin for Thymer](plugins/equation/screenshot.png)

## Installing a plugin in Thymer

1. Copy the GitHub URL of any plugin folder (for example, `https://github.com/dreisss/thymer-plugins/tree/main/plugins/equation`) or open its **Manifest** link above and copy the URL from the address bar.
2. In Thymer (as a workspace admin), open the Command Palette (`Ctrl+P` / `Cmd+P`) and go to **Plugins → Add plugin → Install from URL**.
3. Paste the URL, click **Load Plugin**, review the details, and click **Install**.

To get future releases, open **Plugins → Check for updates**.

> Manual install is also possible by pasting `plugins/<name>/dist/plugin.js` into **Custom Code** and `plugins/<name>/plugin.json` into **Configuration**, though manual copies do not receive automatic update checks.

## Repository layout

```text
thymer-plugins/
├─ plugins/
│  └─ <plugin-name>/
│     ├─ thymer-plugin.json   # Package manifest (name, id, version, files)
│     ├─ plugin.json          # Runtime configuration & defaults
│     ├─ screenshot.png       # Optional preview screenshot for installer & README
│     ├─ README.md            # Plugin-specific documentation
│     ├─ src/
│     │  └─ plugin.js         # Entry point (and supporting modules)
│     └─ dist/
│        └─ plugin.js         # Production bundle committed for URL installs
├─ scripts/
│  ├─ dev.js                  # Build + Hot Reload runner for any plugin
│  └─ new-plugin.js           # Scaffolds a new plugin under plugins/
├─ types/
│  └─ thymer.d.ts             # Official Thymer Plugin SDK type definitions
├─ jsconfig.json              # Editor IntelliSense config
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

   If there is only one plugin in `plugins/`, `bun run dev` selects it automatically. Saving any file under `plugins/<name>/src/` or `plugins/<name>/plugin.json` rebuilds and reloads the plugin in Thymer.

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

This creates `plugins/<slug>/` with `thymer-plugin.json`, `plugin.json`, `src/plugin.js`, and a starter `README.md`.

## License

[MIT](LICENSE)
