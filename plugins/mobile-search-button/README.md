# Mobile Search Button

Adds a floating, theme-matched **Search** button above Thymer's mobile `+` button for one-handed access to Search and the Command Palette.

## Features

- Appears on mobile-sized or touch-first viewports and stays hidden on desktop.
- Aligns itself to Thymer's current `+` button position and appearance.
- Opens Thymer's native Search button when available, with `Ctrl+P` / `Cmd+P` as a fallback.
- Hides while Search, the mobile sidebar, the on-screen keyboard, or a modal/popover is open, then returns when it closes.
- Does not store data or send workspace data to an external service.

## Install

1. Open **Plugins → Global Plugins → Add plugin → Install from URL**.
2. Paste:

   ```text
   https://github.com/dreisss/thymer-plugins/tree/main/plugins/mobile-search-button
   ```

3. Select **Load Plugin**, review the plugin details, and select **Install**.

To update later, open **Plugins → Check for updates**, review the release, then apply it. If the button does not return after closing Search, confirm the latest version is installed and reload the Thymer page.

## Use

Tap or click the floating magnifying-glass button. Thymer opens its native Search / Command Palette. Close Search with Thymer's normal cancel or close action; the floating button reappears after the search overlay closes. Opening the mobile sidebar also hides the button until the sidebar closes.

## Troubleshooting

- **Button is missing:** Confirm the plugin is enabled and the viewport is mobile-sized or touch-first. Reload Thymer after installing or updating.
- **Button stays hidden after closing Search:** Update to the latest release, then reload the page so the plugin can reconnect to Thymer's overlay lifecycle.
- **Button appears over the open sidebar:** Confirm version `1.0.5` or newer is installed; the mobile sidebar is now included in the hidden state.
- **Button overlaps another control:** Rotate the device or resize the window; the position is recalculated from the current `+` button.

## Development

From the repository root, run `bun run dev mobile-search-button` for hot reload or `bun run build mobile-search-button` to build the installable bundle. Run `npm test` for the repository test suite.
