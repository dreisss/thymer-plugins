# `shared/thymer-ui`

Shared UI helpers used across plugins in this repository so settings screens and dialogs match Thymer's interface and active theme.

## Exports

- `openSettingsModal(opts)` — 2-column settings modal (searchable grouped sidebar, scrollable content, fixed footer, mobile layout).
- `openDialog(opts)` — compact modal dialog for prompts and confirmations.
- `createPageHeader(title, description)` — standard heading and description block.
- `createRadioGroup({ title, description, value, options, onChange })` — 2-column radio card selector.
- `createEmptyHint(text)` — dashed empty-state box.
- `createButton({ label, variant, onClick })` — `default`, `primary`, or `ghost` button.
- `createCodeEditor({ value, placeholder, onInput })` — monospace textarea with line numbers.
- `ensureThymerUIStyles(ui)` — injects and updates the shared stylesheet once per document (including the `.tui-scroll` ASCII shade scrollbar).
