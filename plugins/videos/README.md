# Videos

> **Collection Plugin (Personal Setup):** This is a **collection plugin** built specifically for my `Videos` and `Humans` collections — **do not install it as a Global Plugin**.

Collection plugin for [Thymer](https://thymer.com) that enriches records in my existing `Videos` collection.

## How to install (Collection Plugin)

1. **Create or open the `Videos` collection** in Thymer (and ensure a `Humans` collection exists if you want author matching).
2. **Configure properties safely:**
   - For a **brand-new** collection: paste the full `plugins/videos/plugin.json` into **Edit Code → Configuration** (includes fields, choices, and `Not Finished` / `Finished` gallery views).
   - For an **existing** collection with your own fields: keep your existing fields and only copy the `"custom"` block from `plugins/videos/plugin.json` (plus ensure `Link`, `Status`, and `Author` fields exist).
3. Open **Edit Code → Custom Code** inside the `Videos` collection and paste `plugins/videos/dist/plugin.js`.
4. Reload Thymer and run **Command Palette → `Videos: Add Video from URL`** to test.

## What it does

- **Title**: Uses the real video title when creating via Command Palette, and updates the title when running **`Videos: Update Current Video`**.
- **Banner (offline-first)**: Finds the highest-resolution thumbnail available (`maxresdefault` → `sddefault` → `hqdefault` → `mqdefault`, skipping YouTube's 120×90 placeholder), optionally re-encodes to WebP via `<canvas>`, uploads it with `uploadBlob`, and applies it via `setBannerFromBlob`. Falls back to `imgUrl` if offline or upload fails.
- **Author**: Matches the channel/author against existing records in the `Humans` collection (normalized case/accent-insensitive name, handle `@...`, or auxiliary URL/text properties). If not found, shows a toaster offering **Create in Humans** and remembers declined authors in `localStorage` (`thymer.videos.dismissedAuthors.v1`) when **Dismiss** is clicked so it won't prompt again.
- **Link**: Normalizes YouTube URLs to the clean short format **`https://youtu.be/<ID>`** (stripping tracking parameters such as `si`, `pp`, `feature`, `utm_*`) and cleans tracking parameters on Vimeo/generic URLs.
- **Status**: Applies `custom.defaultStatus` (`"Not Started"`) only when empty.

## Usage

1. **Command Palette → `Videos: Add Video from URL`**:
   - Captures the current editor cursor position (`selectionchange`).
   - Opens a theme-native modal input to paste a video URL.
   - Fetches metadata (no YouTube API key required), creates the record with the real title, inserts a clickable record link with icon (`{ type: 'ref', text: { guid } }`) where the cursor was, enriches the record, and redirects the active panel to the new video page.
2. **Manual creation + `Link` change**:
   - Editing the **`Link`** property triggers enrichment strictly when the `Link` field ID changes in `ev.properties` (changing other properties like `Status`, `Rating`, `Genres`, `Content`, `Review`, or `Date` never triggers enrichment).
3. **Command Palette → `Videos: Update Current Video`**:
   - Re-runs enrichment on the currently open video record (including updating **`Title`** and re-attempting offline banner upload).

## Configuration (`plugin.json`)

Because Thymer's Hot Reload replaces the collection configuration, `plugins/videos/plugin.json` keeps the full live `Videos` schema (fields, IDs, choices, and `Not Finished` / `Finished` gallery views) alongside the `custom` block:

```json
{
  "custom": {
    "autoFillOnLinkChange": true,
    "defaultStatus": "Not Started",
    "humanCollectionName": "Humans",
    "uploadBannerAsBlob": true,
    "bannerFormat": "webp",
    "bannerQuality": 0.8,
    "bannerMaxWidth": 1280,
    "fields": {
      "status": "Status",
      "author": "Author",
      "link": "Link"
    }
  }
}
```

## Development

```bash
bun run dev videos
bun run build videos
node --test plugins/videos/test/videos.test.js
```
