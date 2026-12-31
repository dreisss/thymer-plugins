# AGENTS.md

Engineering, UX, and workflow standards for `thymer-plugins`. Follow these rules on every change to keep all plugins native to [Thymer](https://thymer.com), fast, history-safe, and visually consistent.

---

## 1. Repository Structure & Ownership

```text
thymer-plugins/
├─ plugins/
│  ├─ equation/              # Public Global Plugin (AppPlugin, URL-installable)
│  ├─ habit-tracker/         # Public Global Plugin (AppPlugin, URL-installable)
│  ├─ property-manager/      # Public Global Plugin (AppPlugin, URL-installable)
│  └─ videos/                # Personal Collection Plugin (CollectionPlugin, NOT URL-installable)
├─ shared/
│  └─ thymer-ui/         # Shared UI shell, dialogs, pickers, sortable lists & ASCII scrollbar
├─ customizations/
│  ├─ bujo-upcoming/     # Standalone JournalCorePlugin snippet (no build step)
│  └─ calendar-events/   # Standalone CollectionPlugin snippet for Calendar (no build step)
├─ scripts/              # esbuild bundler + Chrome CDP hot reload (`dev.js`, `new-plugin.js`)
└─ types/thymer.d.ts     # Thymer Plugin SDK type definitions
```

- **Global Plugins (`"type": "global"`)** must work in any Thymer workspace via **Plugins → Add plugin → Install from URL**. Never hardcode personal collection names (e.g. `BuJo`), emails, or workspace GUIDs.
- **Personal Collection Plugins & Customizations** are explicitly labeled as such and installed via **Collection → Edit code**.
- **Third-party plugins** (e.g., proprietary Google Calendar sync) must **never** be modified directly; add extensions only as isolated snippets in `customizations/`.
- **Product context**: See `PRODUCT.md` for product positioning, users, and design principles; keep `AGENTS.md` focused on engineering, UX, and workflow rules.
- **Never stage, commit, or modify** local `.gitignore` edits or untracked local directories (`reference/`, `.gemini/`, `.impeccable/`).

---

## 2. UI, Styling & Theme Fidelity

### 2.1 Theme-Native Tokens Only
- Every surface, border, text color, accent, selection, and enum badge **must** use Thymer CSS variables (`--panel-bg-color`, `--cmdpal-bg-color`, `--cards-bg`, `--text-default`, `--text-muted`, `--divider-color`, `--thin-divider-color`, `--input-bg-color`, `--input-border`, `--input-border-focus`, `--button-primary-bg-color`, `--cmdpal-selected-bg-color`, `--enum-*-fg`, `--enum-*-bg`, etc.) with safe fallbacks.
- Plugins must adapt dynamically to **any** light or dark Thymer theme without theme-specific overrides.

### 2.2 Reuse `shared/thymer-ui` & Never Use Raw Browser Controls
All bundled plugins (`plugins/*`) **must** use `shared/thymer-ui` for modals and interactive controls rather than inventing ad-hoc CSS:
- **Settings windows**: `openSettingsModal` (2-column searchable sidebar + scrollable content + fixed footer, matching Thymer's native Settings window size and ASCII-style scrollbar).
- **Compact dialogs**: `openDialog` (quick prompts, confirmations, URL inputs).
- **Controls**: `createSelect`, `createIconPicker`, `createColorIconPicker`, `createColorPicker`, `createDateTimePicker`, `createInlineCalendar`, `createDateNavigator`, `createTimeRangeInput`, `createCheckbox`, `createIconButton`, `createButton` (`default` | `primary` | `ghost` | `danger`), `createToggleRow`, `createDragHandle`, `makeSortableList`, `createCodeEditor`, `ensureThymerTooltip` / `setTooltip`, `createSyncedConfigStore`.
- **No raw browser `<select>`, `<input type="date">`, `<input type="time">`, or `<input type="datetime-local">`**: Never render unstyled native browser dropdowns or OS date/time pickers — even in standalone snippets (`customizations/*`). Use `createSelect` / `createDateTimePicker` in bundled plugins, or custom Thymer-native popovers (select menus, calendar date grids, color dots, theme-native buttons) styled exclusively with Thymer CSS variables so every control matches Thymer natively and adapts dynamically to the user's active theme.

### 2.3 Interaction & Layout Standards
- **Scroll lock**: Background page scrolling must stay locked while any Settings modal or dialog is open (`attachScrollLock`).
- **Layered `Escape` dismissal**:
  1. First `Esc` closes any open floating popover (`select`, `color+icon`, `icon`, `color`, `date-time`) and restores focus to its trigger.
  2. Second `Esc` cancels any active inline edit mode via `onBeforeEscape` (if applicable).
  3. Next `Esc` closes the Settings modal / dialog.
  - Clicking the modal backdrop while a popover is open dismisses the popover first.
- **Focus & reduced motion**: Provide visible `:focus-visible` focus rings on interactive controls and respect `@media (prefers-reduced-motion: reduce)` for transitions and animations.
- **Drag-and-drop ordering**: Use pointer-based `makeSortableList` (floating cloned ghost + live DOM slot swapping) with 6-dot `createDragHandle` (`⋮⋮`). Do not use HTML5 `draggable` or up/down arrow buttons.
- **Flat native list rows (`.tui-native-row`)**:
  - Keep rows single-line with standard inline input height (`.tui-input-inline`) so inputs align uniformly across Habits, Activities, Groups, and Choices.
  - When showing secondary row badges (e.g. type / schedule) alongside hover-only actions, place both in a right-aligned tail that swaps badges for actions on hover/focus (zero layout shift, no awkward empty gap at rest; both visible side-by-side on touch devices).
- **Icon pickers**:
  - Always fall back to a neutral default icon (`ti-circle`) — never leave a blank/"None" icon state.
  - Filter `CURATED_ICONS` at runtime against loaded `.ti-*::before` stylesheet rules (`getSelectableIcons()`) so unavailable Tabler icons never appear blank.
  - Only offer `Use "..."` when the query passes `isCustomIconToken()` (valid available `ti-*` class or emoji). Plain unmatched text must render a clean `No matching icons` empty state and must never be applied on `Enter`.
- **Window resize**: Floating popovers auto-dismiss on `window.resize` so they never detach on window resize or mobile orientation change.

### 2.4 Typography & Visual Scale
- **Settings windows**: Follow Thymer's native Settings window typography defined in `shared/thymer-ui`.
- **Embedded Journal sections** (e.g., `Tracker` and `Activities`): Apply `font-size: var(--text-size-small, 14px)` on `.tht-container` so all body text matches Thymer's native `Upcoming` section and its task items. Avoid compound fractional `em` reductions (e.g. `0.9em` × `0.88em`).
- **Checkboxes in embedded sections**: Match Thymer's native square task checkbox (`15×15px`, `2px solid`, `border-radius: 2px`; `18×18px` on touch), allowing each habit's color token (`--hab-fg`) to vary.
- **Floating popovers** (Equation editor, autocomplete, Tracker dropdowns): Use readable standard UI font sizing (`var(--text-size-small, 14px)`).
- **Multiline notes** (e.g., `Memory`): Use auto-growing `<textarea>` (`resize: none; overflow: hidden; white-space: pre-wrap`) so long text wraps completely without clipping.
- **Mobile usability**: Keep touch targets comfortable, adapt editor popovers to `visualViewport` when the on-screen keyboard opens, and prevent horizontal overflow or unintended wrapping of short placeholders (`Select options`).

---

## 3. Thymer Plugin SDK Rules & Known Pitfalls

- **Lifecycle**: Never override `constructor` in `AppPlugin` or `CollectionPlugin`. Initialize state in `onLoad()` and tear down **everything** in `onUnload()` (event listeners, `MutationObserver`, `setInterval`/`setTimeout`, `requestAnimationFrame` IDs, active modals/popovers, injected DOM nodes).
- **Journal detection**: `PluginRecord` does **not** expose `record.collection`. Use `record.getJournalDetails()` (returns `{ userGuid, date }` only on Journal daily pages and `null` everywhere else). For non-Journal collections (e.g. `Calendar`), detect records by checking known collection field IDs (`rec.prop('...')`).
- **Creating records in `CollectionPlugin`**: Call `this.collection.createRecord(title)` (returns the new `guid` string), then resolve the record with `this.data.getRecord(newGuid)`.
- **`saveConfiguration()` triggers reload**: Calling `pluginApi.saveConfiguration()` immediately reloads the plugin (`onUnload()` → `onLoad()`).
  - **Never** call `saveConfiguration()` on every edit inside an open Settings modal or open inline dropdown.
  - Cache edits in memory + `localStorage` (with a local-save timestamp guard so a stale `getConfiguration()` during reload cannot clobber just-saved data) and flush `saveConfiguration()` **once** when the modal or dropdown closes.
- **Views API scope**: `this.views.register` is only available on `CollectionPlugin`, not `AppPlugin`.
- **Bundled Tabler icon subset**: Thymer ships a curated subset of Tabler icons. Icons such as `ti-list-check`, `ti-checklist`, `ti-restore`, `ti-calendar-plus`, and `ti-circle-dot` are missing. Always use verified icons (`ti-checkbox`, `ti-calendar-event`, `ti-folder`, `ti-archive`, `ti-pencil`, `ti-trash`, `ti-plus`, `ti-check`, `ti-circle`, `ti-circle-minus`, `ti-select`, `ti-chart-bar`, `ti-settings`, `ti-refresh`, etc.) or crisp inline `currentColor` SVGs.
- **Command Palette restraint**: Keep registered commands minimal and high-signal (e.g., `Habit Tracker: Settings`, `Habit Tracker: Reports`; `Equation`, `Equation: Settings`; `Property Manager`).

---

## 4. Data Integrity & Performance

- **Stable IDs**: Generate stable slug IDs (`generateUniqueId`) for habits, choices, periods, tags, and groups. Store IDs — never display labels — in daily records so renaming or reordering preserves 100% of historical data.
- **Non-destructive archiving**: Archive items with `active: false`, hiding them on new days while keeping past days with recorded data visible (labeled `archived`). Provide two-step confirmable permanent deletion for archived items.
- **Hidden storage fields**: Keep internal JSON properties (e.g., `tracker_data`) out of `page_field_ids` and hidden via CSS so daily note headers stay clean.
- **Performance**:
  - Keep pure logic (schemas, codecs, analytics, parsers) in browser-independent ES modules.
  - Coalesce DOM scans/hydrations with `requestAnimationFrame` and debounce text/number persistence.
  - Register `scroll`, `resize`, and `pointerdown` listeners as `{ passive: true }` whenever `preventDefault()` is not needed.
  - Prefer incremental in-memory updates (e.g., live streak cache) over rescanning entire collections on every click.

---

## 5. Testing, Building, Documentation & Git Workflow

1. **Test first**: Run `npm test` (Node built-in test runner across `plugins/*/test/*.test.js` and `shared/*/test/*.test.js`). Add regression tests for new logic, codecs, UI helpers, and bug fixes.
2. **Build & verify**: Run `npm run build:all` (or `npm run build <plugin>` for a single plugin) to bundle with `esbuild` and verify Thymer URL-install manifests and size limits.
3. **Version bumps (release / milestone batches)**: Do **not** bump plugin versions on every individual commit. Rebuild `dist/plugin.js` when source changes, and bump `version` in `plugins/<name>/thymer-plugin.json` plus the root `README.md` version table **only** when cutting a release or after a meaningful batch of accumulated changes/improvements (and never for plugins whose `dist/` did not change).
4. **Documentation**:
   - Keep public plugin READMEs (`equation`, `habit-tracker`, `property-manager`) concise, neutral, and written for general Thymer users — no personal workspace details or marketing fluff.
   - Keep `plugins/<name>/README.md`, `customizations/<name>/README.md`, `shared/thymer-ui/README.md`, `AGENTS.md`, `PRODUCT.md`, and root `README.md` in sync whenever features, shared UI exports, commands, or customizations are added or changed.
5. **UI Design & Polish (`Impeccable`)**: The `impeccable` design skill (`v4.13.16`) is installed locally under `.gemini/skills/impeccable/` (with project config in `.impeccable/config.json`). For UI work, load `SKILL.md` / `reference/craft-floor.md` (plus `reference/polish.md` or `reference/critique.md` as appropriate) and run `.gemini/skills/impeccable/scripts/impeccable detect --json --changed` after UI edits.
6. **Commits**: Make focused, well-scoped commits. Never push to `origin` unless the user explicitly asks.
