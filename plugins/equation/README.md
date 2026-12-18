# Equation

Native-feeling inline and block LaTeX equations for [Thymer](https://thymer.com), powered by [KaTeX](https://katex.org).

![Equation plugin for Thymer](screenshot.png)

## Features

- **Inline & block rendering:** Equations render inline matching your active Thymer font and theme; equations alone on a line automatically enable `\displaystyle` while keeping the same comfortable font size.
- **Floating LaTeX editor:** Click any equation or step into it with `←` / `→` to edit in a theme-synced popover with live KaTeX preview, syntax highlighting, and clear error feedback.
- **Full LaTeX autocomplete:** 200+ LaTeX/KaTeX commands with parameter hints (`{num}{den}`, `_{lower}^{upper}`) and a toggleable side documentation panel with live rendered previews.
- **Markdown workflow:**
  - Type `$...$` or `$$...$$` and leave its bounds to convert automatically into a rendered equation.
  - Paste Markdown containing `$...$`, `$$...$$`, or multiline `$$\n...\n$$` blocks to convert automatically.
  - Copy or cut lines containing equations to export clean `$$<latex>$$` Markdown to the clipboard.
- **Overflow handling:** Equations wider than the page stay cleanly bounded on their own line with an unobtrusive hover-only scrollbar and dynamic edge fade indicators.
- **Customization (`Equation: Settings`):** Configure autocomplete hints/docs, custom `\newcommand` macros, custom environments, page-scoped counters (`\stepcounter`, `\the<name>`, etc.), and a global LaTeX preamble applied across all pages.

## Install

### From URL (recommended)

1. As a workspace administrator in Thymer, open the Command Palette (`Ctrl+P` / `Cmd+P`) and select **Plugins**.
2. Click **Add plugin → Install from URL**.
3. Paste:

   ```text
   https://github.com/dreisss/thymer-plugins/tree/main/plugins/equation
   ```

4. Click **Load Plugin**, review the details, and click **Install**.

To receive future updates, open **Plugins → Check for updates** in Thymer.

### Manual install

Paste `dist/plugin.js` into **Custom Code** and `plugin.json` into **Configuration** inside a new Global Plugin, then **Preview → Save**.

## Usage & Shortcuts

| Action | Shortcut / Gesture |
| --- | --- |
| Insert new equation at cursor | Command Palette → **Equation** |
| Open settings (macros, environments, counters, preamble) | Command Palette → **Equation: Settings** |
| Edit an existing equation | Click equation, or press `→` from its left / `←` from its right |
| Save and exit to the right | `Enter`, `Esc`, `Done`, or `→` at the end of the input |
| Save and exit to the left | `←` at the start of the input |
| Save and move cursor elsewhere | Click anywhere outside the popover |
| Delete equation | `Backspace` when the input is empty |
| Navigate autocomplete | `↑` / `↓`, accept with `Tab` or `Enter`, dismiss with `Esc` |
| Auto-convert Markdown math | Type `$x^2$` or `$$...$$` and move cursor outside |

## Development

From the repository root:

```bash
# Watch and hot-reload in Thymer
bun run dev equation

# Production bundle (updates plugins/equation/dist/plugin.js)
bun run build equation
```

> KaTeX (`0.16.11`) is loaded at runtime from jsDelivr / unpkg so the plugin bundle stays lightweight.
