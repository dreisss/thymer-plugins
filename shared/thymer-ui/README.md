# `@shared/thymer-ui`

Reusable Thymer-native UI library shared across all plugins in this repository.
Every component uses exclusively Thymer's native CSS tokens (`--panel-bg-color`, `--side-bg-color`, `--cards-bg`, `--divider-color`, `--text-default`, `--text-muted`, `--input-*`, `--button-primary-*`, `--color-primary-500`) and adapts automatically to any light or dark theme + mobile screens.

## Exports

- **`openSettingsModal(opts)`** — 2-column Settings shell with searchable grouped sidebar, scrollable content pane, and fixed footer.
- **`openDialog(opts)`** — Compact modal dialog for quick prompts & confirmations.
- **`createPageHeader(title, description)`** — Standard 20px title + muted description.
- **`createRadioGroup({ title, description, value, options, onChange })`** — 2-column native option cards.
- **`createEmptyHint(text)`** — Dashed empty-state box.
- **`createButton({ label, variant, onClick })`** — `default`, `primary`, or `ghost` button.
- **`createCodeEditor({ value, placeholder, onInput })`** — Line-numbered monospace editor.
- **`ensureThymerUIStyles(ui)`** — Deduplicated CSS injection (safe when multiple plugins share the library).
