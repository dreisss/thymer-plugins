# Videos

> **Personal Collection Plugin:** Built for my own `Videos` and `Humans` collections. Do not install it as a Global Plugin.

Collection plugin for [Thymer](https://thymer.com) that automatically fills video metadata, banners, and author links in a `Videos` collection.

## What it does

- **Title:** Fetches the video title when creating a record from a URL, and updates it when running `Videos: Update Current Video`.
- **Banner:** Picks the highest-resolution thumbnail available (`maxresdefault` → `sddefault` → `hqdefault` → `mqdefault`, skipping YouTube's placeholder), converts it to WebP, and uploads it locally as a Thymer blob (falling back to the image URL if offline).
- **Author:** Matches the channel against records in a `Humans` collection (by name, `@handle`, or channel URL). If no match is found, prompts to create one and remembers dismissed authors in `localStorage`.
- **Link:** Normalizes YouTube links to `https://youtu.be/<ID>` and strips tracking parameters (`si`, `pp`, `feature`, `utm_*`).
- **Status:** Sets `defaultStatus` (`"Not Started"`) when empty.

## Install

1. Create or open your `Videos` collection (and a `Humans` collection if you want author matching).
2. Under **Edit Code → Configuration**:
   - New collection: paste `plugins/videos/plugin.json`.
   - Existing collection: keep your fields and merge only the `"custom"` block (make sure `Link`, `Status`, and `Author` fields exist).
3. Under **Edit Code → Custom Code**, paste `plugins/videos/dist/plugin.js` and save.

## Usage

- **Command Palette → `Videos: Add Video from URL`**: pastes a link, creates the record with its real title, inserts a link to it at your cursor, navigates to the new page, and fills banner/author/status.
- **Editing `Link`**: automatically enriches the record when the `Link` property changes.
- **Command Palette → `Videos: Update Current Video`**: re-fetches title, banner, and author for the open record.

## Configuration (`custom` block)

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
npm test
```
