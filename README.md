# Thymer Community Plugins

Small plugins and collection customizations for [Thymer](https://thymer.com). The Global Plugins below can be installed from a link in any workspace. Each has a dedicated guide with features, setup, usage, and plugin-specific notes.

## Global Plugins

| Plugin | Version | Category | What it does |
| --- | --- | --- | --- |
| [Equation](plugins/equation/) | `1.0.30` | Editor | Write and edit inline or block LaTeX equations, with KaTeX rendering, autocomplete, and custom macros. |
| [Habit Tracker](plugins/habit-tracker/) | `1.6.1` | Journal · Productivity | Track habits, daily activities, and memories, plan in Day / 3 Days / Week / Month views, and review streaks and reports. |
| [Property Manager](plugins/property-manager/) | `1.0.13` | Collections · Productivity | Keep collection properties and Choice options consistent, apply templates, reorder fields, and set defaults. |

Each plugin directory contains an installable `thymer-plugin.json` manifest and ready-to-run JavaScript bundle. Use its README for the correct folder link and setup instructions.

### Install and update

1. In Thymer, open **Plugins → Global Plugins → Add plugin → Install from URL**.
2. Paste the GitHub folder link listed in the plugin's README and select **Load Plugin**.
3. Review the plugin details, then select **Install**.
4. To update a manifest-based install, open **Plugins → Check for updates**, review the update, then apply it.

Thymer keeps and merges existing plugin configuration during a normal update. Plugin data stored in workspace records, such as Habit Tracker entries on Journal pages, stays in the workspace. Some plugins also migrate older local settings caches. If the update review warns that local JavaScript or CSS edits will be replaced, those code edits are separate from plugin settings and will be replaced by the published release. Preserve custom code in your own fork and install from that fork.

Community plugins run with access to the workspace. Review a plugin and its network behavior before installing it. Equation loads KaTeX from jsDelivr, with unpkg as a fallback. Habit Tracker and Property Manager do not send workspace data to external services.

## Collection plugin and customizations

These are documented for adaptation and manual installation; they are not part of the Global Plugin directory submission. They rely on collection code and schemas that may differ between workspaces.

| Project | Type | Guide |
| --- | --- | --- |
| Videos | Personal Collection Plugin | [Read before adapting or installing](plugins/videos/README.md) |
| Journal Upcoming | Journal customization snippet | [Setup and requirements](customizations/bujo-upcoming/README.md) |
| Calendar Events | Calendar customization snippet | [Setup and requirements](customizations/calendar-events/README.md) |

## Community sharing

Draft directory submission and English / Portuguese Discord announcements are in [docs/community/launch-copy.md](docs/community/launch-copy.md). Thymer currently asks authors to email the public plugin link to its team for directory listing.

If these plugins are useful to you, consider starring the [repository on GitHub](https://github.com/dreisss/thymer-plugins). Stars help other Thymer users discover the project. Feedback and contributions are welcome.

## Contributing and development

Requires Node.js 20+ or [Bun](https://bun.sh). From the repository root:

```bash
bun install
npm test
npm run build:all
```

For hot reload, start Chrome with remote debugging enabled, turn on **Enable Plugin Hot Reload** in the plugin's Developer Tools panel, then run `bun run dev <plugin-name>`. Build one plugin with `bun run build <plugin-name>`. See [Thymer's plugin guide](https://thymer.com/docs/plugins) and [SDK publishing guide](https://thymer.com/docs/plugins/developing-with-the-sdk).

## License

[MIT](LICENSE)
