# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Both the author (daily personal workspace usage) and general [Thymer](https://thymer.com) users who install the public Global Plugins via **Plugins → Add plugin → Install from URL**.

## Product Purpose

Extend Thymer with fast, history-safe, theme-native plugins and workspace customizations that fill daily productivity gaps without feeling bolted on:

- **Equation** (`plugins/equation/`): Inline and block LaTeX equations with KaTeX, floating popover editor, command autocomplete with documentation, Markdown `$...$`/`$$...$$` conversion, and custom macros/environments/counters.
- **Habit Tracker** (`plugins/habit-tracker/`): Journal properties-bar **Tracker** and **Planner** buttons (plus configurable **Sidebar** shortcuts) opening a clean daily popup (2-column on desktop, full-screen on mobile) and a full-width **Planner** (`Day` / `3 Days` / `Week` / `Month` views with `2h–15m` zoom, inline calendar, `Events`/`Tasks`/`Schedule`/`Activities` Month tabs with pinnable filters, and **Planner & Events** collection integration), with progress cards, quit/limit timers, weekday & `X× / week` goals, **Time Off** & single-day `Rest day` skips, streaks, line charts, per-option breakdowns, reports, **Export Data** (CSV/JSON), and non-destructive archiving.
- **Property Manager** (`plugins/property-manager/`): Centralized editor to discover and synchronize shared properties and `Choice` options across collections, assemble and apply reusable property templates, rearrange collection fields, and configure default values on record creation.
- **Shared UI Library** (`shared/thymer-ui/`): Reusable 2-column Settings shell, compact dialogs, themed pickers (`createSelect`, `createIconPicker`, `createColorIconPicker`, `createColorPicker`, `createDateTimePicker`, `createInlineCalendar`, `createTimeRangeInput`, `createDateNavigator`), `createCheckbox` / `CHECK_SVG`, shared Thymer-native tooltip (`ensureThymerTooltip` / `setTooltip`), `createSyncedConfigStore`, pointer-based sortable lists, and ASCII scrollbar shared across bundled plugins.
- **Personal Collection Plugins & Customizations** (`plugins/videos/`, `customizations/bujo-upcoming/`, `customizations/calendar-events/`): Isolated workspace-specific extensions.

## Positioning

Unlike standalone web tools or heavy third-party plugins, every plugin in `thymer-plugins` is built to look, feel, and behave as a native part of Thymer — adapting automatically to any light or dark user theme, working equally well on desktop and mobile, and preserving 100% of historical record data.

## Operating Context

- Used daily inside Thymer across **desktop and mobile (web/PWA)** equally.
- Public Global Plugins are distributed as single-file esbuild bundles (`dist/plugin.js` + `plugin.json` + `thymer-plugin.json`) installed directly from GitHub URLs.
- Third-party plugins (such as Google Calendar sync) are never modified directly; extensions live as isolated snippets under `customizations/`.

## Capabilities and Constraints

- **Zero external UI frameworks**: Vanilla JavaScript/ES modules bundled via `esbuild`, sharing `shared/thymer-ui`.
- **Theme-native tokens only**: Must adapt dynamically to any Thymer light or dark theme via Thymer CSS variables; never use raw browser `<select>`, `<input type="date">`, `<input type="time">`, or `<input type="datetime-local">`.
- **History-safe persistence**: Use stable slug/alphanumeric IDs (never display labels) in record data, archive non-destructively (`active: false`), and flush `saveConfiguration()` once on modal/dropdown close (since it reloads the plugin).
- **Mobile & desktop parity**: Touch-friendly targets, `visualViewport` awareness for virtual keyboards, layered `Escape` dismissal, and background scroll lock inside modals.
- **Bundled Tabler icon subset**: Only use verified Tabler icons shipped by Thymer or inline `currentColor` SVGs.
- **Offline & fast**: Pure logic lives in browser-independent ES modules tested with `npm test`; DOM work is coalesced with `requestAnimationFrame` and passive listeners.

## Product Principles

1. **Native First**: Every surface should be indistinguishable from Thymer's own UI on both desktop and mobile.
2. **History-Safe by Default**: Renaming, reordering, or archiving must never corrupt or lose existing record data.
3. **Desktop & Mobile Parity**: Mobile usability is a first-class requirement, not an afterthought.
4. **Centralized & Minimal Chrome**: Keep Command Palette entries minimal and group related workflows into cohesive panels.
5. **Fast & Clean Lifecycle**: Zero unnecessary background work, full teardown in `onUnload()`, and verified unit tests on all pure modules.

## Accessibility & Inclusion

Keyboard navigation (`Escape` layers, `Enter` to confirm, arrow keys in popovers/autocomplete), visible `:focus-visible` focus rings, focus restoration on modal/popover close, `@media (prefers-reduced-motion: reduce)` support, and comfortable touch targets on mobile devices.
