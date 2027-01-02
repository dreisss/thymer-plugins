# Equation

Inline and block LaTeX equations for [Thymer](https://thymer.com), rendered with [KaTeX](https://katex.org).

![Equation plugin for Thymer](screenshot.png)

## Features

- **Inline & block math:** Renders inline using your active Thymer font and theme. Equations placed alone on a line automatically use `\displaystyle`.
- **Readable source:** When Equation is disabled, saved equations are converted from links to ordinary Markdown text such as `$x^2$` or `$$...$$`. After re-enabling, the plugin recognizes that source as records are loaded.
- **Popover editor:** Click any equation or step into it with `←` / `→` to edit with a syntax-highlighted multiline field, live KaTeX preview, and error messages. Mouse clicks, text selection, and the theme-colored caret use native textarea behavior on desktop and mobile. Exiting with the keyboard returns focus to the Thymer editor so you can continue typing.
- **Autocomplete:** 200+ LaTeX/KaTeX commands with parameter hints (`{num}{den}`, `_{lower}^{upper}`) and an optional side panel with command docs and rendered previews.
- **Markdown support:**
  - Typing `$...$` or `$$...$$` and moving the cursor outside converts it to a rendered equation.
  - Pasting Markdown with `$...$`, `$$...$$`, or multiline `$$` blocks converts automatically.
  - Copying or cutting lines with equations exports `$$<latex>$$` to the clipboard.
- **Long equations:** Equations wider than the page stay on their own line with horizontal scrolling and edge fades.
- **Mobile friendly:** Tap an equation to focus the editor and open the on-screen keyboard. The popover adapts to the keyboard (`visualViewport`), includes a quick LaTeX symbol bar, and uses a compact `↵` button to save and dismiss the keyboard.
- **Settings (`Equation: Settings`):** Toggle autocomplete docs/hints and define custom `\newcommand` macros, custom environments, page-scoped counters, and a global LaTeX preamble with drag-and-drop ordering.

## Install

### From URL (recommended)

1. Open **Plugins → Global Plugins → Add plugin → Install from URL**.
2. Paste:

   ```text
   https://github.com/dreisss/thymer-plugins/tree/main/plugins/equation
   ```

3. Click **Load Plugin** and **Install**.

To update later, open **Plugins → Check for updates**, review the release, then click **Update**. Your macros, environments, counters, preamble, and preferences are plugin configuration and carry over. The plugin also migrates settings from its older local cache on first load.

### Manual install

Paste `dist/plugin.js` into **Custom Code** and `plugin.json` into **Configuration** inside a new Global Plugin, then save.

## Shortcuts

| Action | Shortcut / Gesture |
| --- | --- |
| Insert equation at cursor | Command Palette → **Equation** |
| Open settings | Command Palette → **Equation: Settings** |
| Edit equation | Click it, or press `→` from its left / `←` from its right |
| Save and exit right | `Enter`, `Esc`, `Done`, or `→` at the end of input |
| Save and exit left | `←` at the start of input |
| Save and close | Click outside the popover |
| Delete equation | `Backspace` when input is empty |
| Autocomplete | `↑` / `↓`, accept with `Tab` or `Enter`, close with `Esc` |
| Markdown math | Type `$x^2$` or `$$...$$` and move cursor outside |

## Development

From the repository root:

```bash
bun run dev equation
bun run build equation
```

The plugin entry point handles Thymer lifecycle, storage, and equation rendering. The equation editor module owns the popover session, keyboard interaction, and caret handoff. Run `npm test` from the repository root to check navigation and lifecycle regressions.

> KaTeX (`0.16.11`) is loaded at runtime from jsDelivr, with unpkg as a fallback. Equation needs an internet connection to load the renderer; equation content and settings stay in Thymer.

## Troubleshooting

- **Equations do not render:** Check that Thymer can reach jsDelivr or unpkg, then reload the page.
- **Autocomplete does not open:** Check that autocomplete is enabled in **Equation: Settings** and that the cursor is inside the equation editor.
- **A local code edit warning appears during update:** The update replaces edited JavaScript or CSS. Export your custom code to your own fork before applying it; your Equation settings are separate.

If Equation is useful to you, consider starring the [repository on GitHub](https://github.com/dreisss/thymer-plugins). Feedback and contributions are welcome.
