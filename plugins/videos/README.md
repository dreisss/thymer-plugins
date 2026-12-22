# Videos

> **Personal Collection Plugin.** This folder contains a collection-specific setup for a `Videos` / `Humans` workspace. It is not a drop-in public plugin and is not included in the Global Plugin directory submission.

The plugin enriches video records with titles and thumbnails, normalizes video links, optionally matches authors to a `Humans` collection, and sets an initial status.

## Features

- Creates a record from a video URL and fetches metadata for YouTube and Vimeo.
- Tries available YouTube thumbnail sizes, converts a thumbnail to WebP, and uploads it to Thymer when possible.
- Matches channel information to author records and can offer to create a missing author.
- Removes common tracking parameters and normalizes YouTube links to `youtu.be` URLs.
- Can fill a configured default status when the record has no status.

## Before installing

This source and the included `plugin.json` contain assumptions about collection fields and relationships from one workspace, including collection and property identifiers. Do not paste the included configuration into another workspace unchanged. First make a backup, then adapt the collection identifiers, field IDs or labels, author relationship, status choices, and custom settings to your schema. Test in a non-production collection before enabling automatic updates.

The plugin requests video metadata and thumbnails from the relevant video provider endpoints and `noembed.com`. When `uploadBannerAsBlob` is enabled, it uploads the chosen image to Thymer. Review the providers' privacy terms before using it with sensitive URLs.

## Install after adapting

1. Create or choose the target video collection and confirm its Link, Status, and Author properties.
2. Update the collection-specific IDs and setting names in `src/` and `plugin.json` to match that workspace.
3. From the repository root, build with `bun run build videos`.
4. Open that collection's **Edit Code** panel. Merge only the adapted configuration into its existing collection configuration; preserve the existing fields and views.
5. Paste `plugins/videos/dist/plugin.js` into **Custom Code**, preview the plugin, then save.

Do not use **Global Plugins → Install from URL** for this personal collection setup. Do not publish its current manifest as a general-purpose install link until the workspace-specific identifiers and defaults have been removed or made configurable.

## Commands and behavior

- **Videos: Add Video from URL** creates a record, adds a reference at the cursor, and enriches the record.
- Changing a record's Link can trigger enrichment when enabled.
- **Videos: Update Current Video** fetches metadata again for the open record.

## Development

```bash
bun run dev videos
bun run build videos
npm test
```
