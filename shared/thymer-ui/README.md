# `shared/thymer-ui`

Shared UI helpers used across plugins in this repository so settings screens and dialogs match Thymer's interface and active theme. Settings windows and dialogs use the full mobile viewport; pickers stay anchored to their controls.

## Exports

### Shells & Styles
- `createModalShell(opts)` / `closeModalGroup(groupName)` — shared modal backdrop, scroll lock, focus capture/restore, layered `Escape` dismissal, input `Space`-key isolation, and single-instance replacement groups.
- `openSettingsModal(opts)` — 2-column settings modal (searchable grouped sidebar, scrollable content, fixed footer, mobile layout, built on `createModalShell`).
- `attachScrollLock(backdropEl)` — locks background workspace scrolling while custom modals/popups are open.
- `openDialog(opts)` — compact modal dialog for prompts and confirmations (built on `createModalShell`).
- `createSyncedConfigStore(opts)` / `createThymerCustomConfigStore(opts)` — reload-safe Global Plugin configuration store with workspace-scoped `localStorage` timestamp guard, editing-session deferred flush, `reload` race protection, and optional migration from legacy local mirrors.
- `ensureThymerUIStyles(ui)` — injects and updates the shared stylesheet once per document (including the `.tui-scroll` ASCII shade scrollbar, `:focus-visible` rings, `prefers-reduced-motion` rules, and the shared Thymer-native `.tui-tooltip` controller).
- `ensureThymerTooltip()` / `hideThymerTooltip()` / `setTooltip(el, text)` — shared Thymer-native floating tooltip (`350ms` initial hover delay, right-to-left slide + fade, suppressed on text buttons and touch devices) that replaces browser `title` tooltips inside plugin UIs and reveals truncated labels without overflow clipping.
- `buildThymerUICSS()` — returns the shared CSS string.

### Components
- `createPageHeader(title, description)` — standard heading and description block.
- `createToggleRow({ title, description, checked, onChange })` — native Thymer toggle switch row.
- `createEmptyHint(text)` — dashed empty-state box.
- `createButton({ label, icon, variant, onClick, title, disabled, className })` — `default`, `primary`, `ghost`, or `danger` button.
- `createCheckbox({ checked, label, className, onChange })` — native Thymer-style square checkbox (`15×15px`) using shared `CHECK_SVG`.
- `createCodeEditor({ value, placeholder, onInput })` — monospace textarea with line numbers.
- `CHECK_SVG`, `PLUS_SVG`, `GRIP_SVG` — shared inline `currentColor` UI SVG icons.
- `escapeHtml(str)` — escapes HTML entities for safe template rendering.

### Pickers & Interactive Controls
- `createSelect(opts)` — themed popover dropdown with keyboard navigation.
- `createColorPicker(opts)` — themed swatch button + enum color palette popover.
- `createIconPicker(opts)` — themed icon trigger + searchable Tabler/emoji icon popover.
- `createColorIconPicker(opts)` — combined color and icon picker popover.
- `createDateTimePicker(opts)` — themed calendar grid and time picker popover (replaces native `date` / `time` / `datetime-local` inputs).
- `createInlineCalendar(opts)` — inline embeddable calendar grid sharing the native `createDateTimePicker` styling and month navigation (used in sidebars such as Planner Day view).
- `createTimeRangeInput(opts)` — interactive numeric `HH:MM` start/end time range control with arrow-key stepping and auto-advance.
- `createDateNavigator(opts)` — standardized `<  [label]  >  📅` date/period navigator matching Thymer's Journal day selector.
- `createIconButton(opts)` — compact icon-only or icon + label action button.
- `createDragHandle()` / `makeSortableList(opts)` — pointer-based drag-and-drop list ordering with floating ghost and live slot swapping.

### Popover & Icon Utilities
- `mountPopover(popoverEl, triggerEl, opts)` / `hasActivePopover()` / `closeActivePopover()` — unified `visualViewport`-aware floating popover manager and active-popover dismissal.
- `NEUTRAL_DEFAULT_ICON`, `DEFAULT_ENUM_COLORS`, `CURATED_ICONS` — shared icon and color constants.
- `getAvailableTablerIcons()`, `getSelectableIcons()`, `isTablerIcon()`, `isAvailableTablerIcon()`, `isCustomIconToken()`, `renderIconHtml()`, `setIconContent()` — runtime Tabler icon verification and rendering helpers.
