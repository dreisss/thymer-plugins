/**
 * Scaffold a new Thymer plugin inside plugins/<slug>/.
 *
 * Usage:
 *   bun run new my-plugin                # Global AppPlugin
 *   bun run new my-plugin --collection   # CollectionPlugin
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AUTHOR = 'dreisss';
const REPO_URL = 'https://github.com/dreisss/thymer-plugins';

const args = process.argv.slice(2);
const isCollection = args.includes('--collection');
const rawSlug = args.find((a) => !a.startsWith('--'));

if (!rawSlug) {
	console.error('Usage: bun run new <plugin-slug> [--collection]');
	process.exit(1);
}

const slug = rawSlug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
if (!slug) {
	console.error('❌ Invalid plugin name.');
	process.exit(1);
}

const title = slug
	.split('-')
	.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
	.join(' ');

const dir = path.join(ROOT, 'plugins', slug);
if (fs.existsSync(dir)) {
	console.error(`❌ Folder already exists: plugins/${slug}`);
	process.exit(1);
}

fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
fs.mkdirSync(path.join(dir, 'dist'), { recursive: true });

const manifest = {
	id: `${AUTHOR}.${slug}`,
	name: title,
	author: AUTHOR,
	version: '1.0.0',
	type: isCollection ? 'collection' : 'global',
	description: `${title} plugin for Thymer.`,
	homepage: `${REPO_URL}/tree/main/plugins/${slug}`,
	files: {
		config: 'plugin.json',
		js: 'dist/plugin.js'
	}
};

const pluginJson = isCollection
	? {
		ver: 1,
		name: title,
		icon: 'puzzle',
		description: `${title} collection plugin.`,
		fields: [],
		views: [],
		custom: {}
	}
	: {
		ver: 1,
		name: title,
		icon: 'puzzle',
		description: `${title} global plugin.`,
		custom: {}
	};

const pluginJs = isCollection
	? `export class Plugin extends CollectionPlugin {
	onLoad() {
		// Initialize collection hooks, views, or formulas here.
	}

	onUnload() {
		// Clean up listeners and timers here.
	}
}
`
	: `export class Plugin extends AppPlugin {
	onLoad() {
		// Initialize global commands, UI elements, or listeners here.
	}

	onUnload() {
		// Clean up listeners, DOM elements, and timers here.
	}
}
`;

const readme = `# ${title}

${title} ${isCollection ? 'collection' : 'global'} plugin for [Thymer](https://thymer.com).

## Install

In Thymer, open **Plugins → Add plugin → Install from URL** and paste:

\`\`\`text
${REPO_URL}/tree/main/plugins/${slug}
\`\`\`

## Development

\`\`\`bash
bun run dev ${slug}
bun run build ${slug}
\`\`\`
`;

fs.writeFileSync(path.join(dir, 'thymer-plugin.json'), JSON.stringify(manifest, null, 2) + '\n');
fs.writeFileSync(path.join(dir, 'plugin.json'), JSON.stringify(pluginJson, null, 2) + '\n');
fs.writeFileSync(path.join(dir, 'src', 'plugin.js'), pluginJs);
fs.writeFileSync(path.join(dir, 'README.md'), readme);

console.log(`✅ Created plugins/${slug} (${manifest.type})`);
console.log(`   Next: bun run dev ${slug}`);
