/**
 * Multi-plugin build & Hot Reload runner for Thymer plugins.
 *
 * Usage:
 *   bun run dev [plugin]          # Watch + rebuild + push to Thymer over Chrome CDP
 *   bun run build [plugin]        # Production build -> plugins/<name>/dist/plugin.js
 *   bun run build:all             # Production build for every plugin in plugins/
 *
 * Options:
 *   --once                        # Build once without watching
 *   --all                         # Target all plugins (with --once)
 *   --push-config                 # Also push plugin.json on startup & JS changes
 *   --print-code                  # Print JS & JSON before pushing
 *   --force                       # Bypass Hot Reload plugin-name mismatch check
 *   --port=9222                   # Chrome remote debugging port (default: 9222)
 */
import esbuild from 'esbuild';
import chokidar from 'chokidar';
import CDP from 'chrome-remote-interface';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PLUGINS_DIR = path.join(ROOT, 'plugins');

const MAX_TOTAL_BYTES = 5 * 1024 * 1024;  // Thymer installer limit: 5 MiB total
const MAX_CONFIG_BYTES = 1 * 1024 * 1024; // Thymer installer limit: 1 MiB config
const MAX_MANIFEST_BYTES = 256 * 1024;    // Thymer installer limit: 256 KiB manifest

const args = process.argv.slice(2);
const once = args.includes('--once');
const buildAll = args.includes('--all');
const pushConfig = args.includes('--push-config');
const printCode = args.includes('--print-code');
const forceMismatch = args.includes('--force');
const portArg = args.find((a) => a.startsWith('--port='));
const debugPort = portArg ? Number(portArg.slice('--port='.length)) || 9222 : 9222;
const positional = args.filter((a) => !a.startsWith('--'));

function listPlugins() {
	if (!fs.existsSync(PLUGINS_DIR)) return [];
	return fs
		.readdirSync(PLUGINS_DIR, { withFileTypes: true })
		.filter((d) => d.isDirectory())
		.map((d) => d.name)
		.filter((name) => fs.existsSync(path.join(PLUGINS_DIR, name, 'src', 'plugin.js')))
		.sort();
}

function getPluginPaths(name) {
	const dir = path.join(PLUGINS_DIR, name);
	return {
		name,
		dir,
		entry: path.join(dir, 'src', 'plugin.js'),
		outFile: path.join(dir, 'dist', 'plugin.js'),
		devOutFile: path.join(ROOT, 'cache', `${name}.dev.js`),
		devConfigFile: path.join(ROOT, 'cache', `${name}.plugin.json`),
		configFile: path.join(dir, 'plugin.json'),
		manifestFile: path.join(dir, 'thymer-plugin.json')
	};
}

function createEsbuildOptions(paths, isProd) {
	return {
		absWorkingDir: ROOT,
		entryPoints: [paths.entry],
		bundle: true,
		format: 'iife',
		globalName: 'plugins',
		keepNames: true,
		sourcemap: isProd ? false : 'inline',
		loader: {
			'.css': 'text',
			'.png': 'dataurl',
			'.avif': 'dataurl',
			'.svg': 'dataurl',
			'.jpg': 'dataurl',
			'.jpeg': 'dataurl',
			'.gif': 'dataurl'
		},
		outfile: isProd ? paths.outFile : paths.devOutFile,
		write: true
	};
}

function formatBytes(bytes) {
	return `${(bytes / 1024).toFixed(1)} KiB`;
}

function verifyBundleSize(paths) {
	const jsSize = fs.existsSync(paths.outFile) ? fs.statSync(paths.outFile).size : 0;
	const cfgSize = fs.existsSync(paths.configFile) ? fs.statSync(paths.configFile).size : 0;
	const total = jsSize + cfgSize;
	console.log(`📦 [${paths.name}] Built dist/plugin.js (${formatBytes(jsSize)}) + plugin.json (${formatBytes(cfgSize)}) = ${formatBytes(total)}`);
	if (cfgSize > MAX_CONFIG_BYTES) {
		console.warn(`⚠️  [${paths.name}] plugin.json exceeds Thymer's 1 MiB limit!`);
	}
	if (total > MAX_TOTAL_BYTES) {
		console.warn(`⚠️  [${paths.name}] Combined bundle exceeds Thymer's 5 MiB limit!`);
	}
}

function verifyManifest(paths) {
	const errors = [];
	if (!fs.existsSync(paths.manifestFile)) {
		errors.push('Missing thymer-plugin.json');
	} else {
		const raw = fs.readFileSync(paths.manifestFile, 'utf8');
		if (Buffer.byteLength(raw, 'utf8') > MAX_MANIFEST_BYTES) {
			errors.push('thymer-plugin.json exceeds Thymer\'s 256 KiB limit');
		}
		try {
			const m = JSON.parse(raw);
			if (!m.id || !/^[a-z0-9._-]+$/.test(m.id)) errors.push('Invalid or missing manifest "id" (use lowercase letters, numbers, dots, hyphens, underscores)');
			if (!m.name) errors.push('Missing manifest "name"');
			if (!m.author) errors.push('Missing manifest "author"');
			if (!m.version || !/^\d+\.\d+\.\d+$/.test(m.version)) errors.push('Invalid manifest "version" (must be 3-part semver like 1.0.0)');
			if (m.type !== 'global' && m.type !== 'collection') errors.push('Manifest "type" must be "global" or "collection"');
			if (!m.files || !m.files.config) {
				errors.push('Manifest "files.config" is required');
			} else {
				for (const key of ['config', 'js', 'css']) {
					const ref = m.files[key];
					if (ref && !/^https?:\/\//i.test(ref) && !fs.existsSync(path.join(paths.dir, ref))) {
						errors.push(`Manifest files.${key} target not found: ${ref}`);
					}
				}
			}
			if (m.screenshot && !/^https?:\/\//i.test(m.screenshot) && !fs.existsSync(path.join(paths.dir, m.screenshot))) {
				errors.push(`Manifest screenshot target not found: ${m.screenshot}`);
			}
		} catch (err) {
			errors.push(`Invalid JSON in thymer-plugin.json: ${err.message}`);
		}
	}

	if (fs.existsSync(paths.configFile)) {
		try {
			const cfg = JSON.parse(fs.readFileSync(paths.configFile, 'utf8'));
			if (cfg.custom !== undefined && (cfg.custom === null || typeof cfg.custom !== 'object' || Array.isArray(cfg.custom))) {
				errors.push('plugin.json "custom" must be a plain object');
			}
		} catch (err) {
			errors.push(`Invalid JSON in plugin.json: ${err.message}`);
		}
	}

	if (errors.length > 0) {
		console.error(`❌ [${paths.name}] Manifest validation failed:`);
		for (const e of errors) console.error(`   - ${e}`);
		process.exitCode = 1;
		return false;
	}
	console.log(`✅ [${paths.name}] Manifest & package verified for Thymer URL install`);
	return true;
}

async function runBuildOnce(pluginNames) {
	for (const name of pluginNames) {
		const paths = getPluginPaths(name);
		fs.mkdirSync(path.dirname(paths.outFile), { recursive: true });
		await esbuild.build(createEsbuildOptions(paths, true));
		verifyBundleSize(paths);
		verifyManifest(paths);
	}
}

const available = listPlugins();
if (available.length === 0) {
	console.error('❌ No plugins found under plugins/<name>/src/plugin.js');
	process.exit(1);
}

if (once && (buildAll || positional.length === 0)) {
	await runBuildOnce(available);
	process.exit(process.exitCode || 0);
}

let targetName = positional[0];
if (!targetName) {
	if (available.length === 1) {
		targetName = available[0];
	} else {
		console.error('❌ Please specify a plugin name. Available plugins:');
		for (const p of available) console.error(`   - ${p}`);
		console.error('\nExample: bun run dev equation');
		process.exit(1);
	}
}

if (!available.includes(targetName)) {
	console.error(`❌ Plugin "${targetName}" not found. Available plugins: ${available.join(', ')}`);
	process.exit(1);
}

const target = getPluginPaths(targetName);

if (once) {
	await runBuildOnce([targetName]);
	process.exit(process.exitCode || 0);
}

/* -------- live dev + Hot Reload -------- */
let tab;
try {
	tab = await CDP({ port: debugPort });
	console.log(`🪄 Connected to Chrome DevTools (${debugPort})`);
} catch {
	console.error(`❌ Cannot connect to Chrome debugger on port ${debugPort}`);
	console.error(`Make sure Chrome is running with --remote-debugging-port=${debugPort}`);
	process.exit(1);
}

try {
	await tab.Runtime.evaluate({ expression: '1+1' });
	console.log('✅ Chrome debugger connection verified');
} catch {
	console.error('❌ Chrome debugger evaluation failed');
	process.exit(1);
}

function normalizePluginKey(value) {
	return String(value || '')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '');
}

function getExpectedPluginInfo(paths) {
	const names = new Set([paths.name]);
	let displayName = paths.name;
	for (const file of [paths.configFile, paths.manifestFile]) {
		if (!fs.existsSync(file)) continue;
		try {
			const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
			if (parsed?.name) {
				names.add(parsed.name);
				if (file === paths.configFile) displayName = parsed.name;
			}
			if (parsed?.id) names.add(parsed.id);
		} catch {}
	}
	const keys = new Set([...names].map(normalizePluginKey).filter(Boolean));
	return { displayName, keys };
}

const expectedPlugin = getExpectedPluginInfo(target);

async function readDebugPing() {
	const result = await tab.Runtime.evaluate({
		expression: 'window.debugPing()',
		awaitPromise: true,
		returnByValue: true
	});
	const val = result?.result?.value;
	if (!val || typeof val !== 'object' || val.answer !== 'pong') {
		return null;
	}
	return val;
}

function checkHotReloadTarget(ping) {
	if (!ping) {
		console.error('❌ Thymer app not loaded in debugger instance');
		console.error('Make sure DevTools is closed inside your debug Chrome window.');
		return false;
	}
	if (!ping.hotReloadEnabled) {
		console.log('⚠️  Please enable Hot Reload for your plugin in Thymer:');
		console.log('   1. Open Command Palette → Plugins');
		console.log(`   2. Select "${expectedPlugin.displayName}" → Edit Code → Developer Tools`);
		console.log('   3. Click "Enable Plugin Hot Reload"');
		return false;
	}
	const remoteName = String(ping.name || '').trim();
	const remoteKey = normalizePluginKey(remoteName);
	if (!forceMismatch && remoteKey && !expectedPlugin.keys.has(remoteKey)) {
		console.error('❌ Hot Reload target mismatch — refusing to push!');
		console.error(`   Thymer Hot Reload is currently enabled on: "${remoteName}"`);
		console.error(`   You are trying to push:                    "${expectedPlugin.displayName}" (plugins/${target.name})`);
		console.error('   Pushing now would overwrite the wrong plugin in memory and run duplicate instances.');
		console.error('   To fix:');
		console.error(`     1. In Thymer: Plugins → "${expectedPlugin.displayName}" → Edit Code → Developer Tools`);
		console.error('     2. Click "Enable Plugin Hot Reload"');
		console.error(`     3. Re-run: npm run dev ${target.name} (or pass --force to override)`);
		return false;
	}
	return true;
}

try {
	const ping = await readDebugPing();
	if (!ping) {
		console.error('❌ Thymer app not loaded in debugger instance');
		console.error('Make sure DevTools is closed inside your debug Chrome window.');
		process.exit(1);
	}
	console.log('✅ App loaded in debugger instance');
	if (!checkHotReloadTarget(ping)) {
		process.exit(1);
	}
	const pluginType = ping.isGlobal ? 'Global Plugin' : 'Collection Plugin';
	console.log(`✅ Hot Reload enabled for '${ping.name}' (${pluginType})`);
} catch {
	console.error('❌ Thymer app not loaded in debugger instance');
	process.exit(1);
}

fs.mkdirSync(path.dirname(target.devOutFile), { recursive: true });
const buildCtx = await esbuild.context(createEsbuildOptions(target, false));
await buildCtx.rebuild();
await buildCtx.watch();
console.log(`🛠  Watching "${target.name}" (${path.relative(ROOT, target.dir)})...`);
console.log(`✅ Edit files in plugins/${target.name}/src/ or plugin.json to push changes live`);

async function pushOnce(jsCodeStr, jsonConfStr, cfgLabel = 'plugin.json') {
	try {
		const ping = await readDebugPing();
		if (!checkHotReloadTarget(ping)) return;
	} catch (err) {
		console.error('❌ Could not verify Hot Reload target:', err?.message || err);
		return;
	}

	console.log(`⚡ Pushing "${target.name}" to Thymer (code + ${cfgLabel})...`);

	if (printCode) {
		console.log('\n📄 JavaScript Code:\n' + '='.repeat(50));
		console.log(jsCodeStr);
		console.log('='.repeat(50) + '\n📄 JSON Configuration:\n' + '='.repeat(50));
		console.log(jsonConfStr);
		console.log('='.repeat(50) + '\n');
	}

	const codeWithName = `${jsCodeStr}\n//# sourceURL=thymer-plugin-${target.name}.js`;
	const expr = `window.refreshPlugin(${JSON.stringify(codeWithName)}, ${JSON.stringify(jsonConfStr)})`;
	const readRefreshResult = async () => {
		const res = await tab.Runtime.evaluate({ expression: expr, awaitPromise: true });
		if (res.exceptionDetails) {
			const ex = res.exceptionDetails.exception;
			throw new Error(ex?.description || ex?.value || res.exceptionDetails.text || 'Exception in refreshPlugin');
		}
		if (res.result.type === 'object' && res.result.objectId) {
			const props = await tab.Runtime.getProperties({ objectId: res.result.objectId });
			const success = props.result.find((p) => p.name === 'success')?.value?.value;
			const errProp = props.result.find((p) => p.name === 'error')?.value;
			return { success, error: errProp?.value || errProp?.description || null };
		}
		throw new Error('Unexpected result type from refreshPlugin');
	};

	let result = await readRefreshResult();
	if (!result.success && /Please enable Hot Reload/i.test(String(result.error || ''))) {
		await new Promise((resolve) => setTimeout(resolve, 250));
		const ping = await readDebugPing();
		if (checkHotReloadTarget(ping)) {
			console.warn('⚠️  Thymer rejected the first reload during a Hot Reload state transition; retrying once...');
			result = await readRefreshResult();
		}
	}
	if (result.success) {
		console.log('✅ Thymer plugin reloaded successfully');
	} else {
		console.error('❌ Plugin reload failed:', result.error || 'Unknown error');
	}
}

// Serialize pushes so overlapping filesystem events cannot race Thymer's reload state.
let pushQueue = Promise.resolve();
function push(jsCodeStr, jsonConfStr, cfgLabel = 'plugin.json') {
	pushQueue = pushQueue
		.catch(() => {})
		.then(() => pushOnce(jsCodeStr, jsonConfStr, cfgLabel))
		.catch((err) => console.error('❌ Plugin reload failed:', err?.message || err));
	return pushQueue;
}

function hasCustomConfig(configPath) {
	try {
		const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
		return Boolean(raw?.custom && typeof raw.custom === 'object' && Object.keys(raw.custom).length > 0);
	} catch {
		return false;
	}
}

let pushTimer = null;
function schedulePush(reason, forcePublicConfig = false) {
	if (pushTimer) clearTimeout(pushTimer);
	pushTimer = setTimeout(() => {
		pushTimer = null;
		console.log(`📝 ${reason}`);
		try {
			const jsCodeStr = fs.readFileSync(target.devOutFile, 'utf8');
			const hasDevOverride = fs.existsSync(target.devConfigFile);
			const useDevOverride = !forcePublicConfig && !pushConfig && hasDevOverride;
			const cfgPath = useDevOverride ? target.devConfigFile : target.configFile;
			const cfgLabel = path.relative(ROOT, cfgPath);
			if (useDevOverride) {
				console.log(`🔒 Preserving local customizations from ${cfgLabel}`);
			} else if (!pushConfig && !forcePublicConfig && hasCustomConfig(target.configFile)) {
				console.warn(`⚠️  No ${path.relative(ROOT, target.devConfigFile)} found; pushing ${cfgLabel} may overwrite live user customizations.`);
			}
			const jsonConfStr = fs.readFileSync(cfgPath, 'utf8');
			push(jsCodeStr, jsonConfStr, cfgLabel);
		} catch (err) {
			console.error('❌ Error reading built files:', err);
		}
	}, 150);
}

schedulePush('Initial sync on startup');

chokidar.watch([target.devOutFile, target.configFile, target.devConfigFile], { ignoreInitial: true }).on('all', (event, filePath) => {
	if (event === 'add' || event === 'change') {
		const isPublicConfig = path.resolve(filePath) === path.resolve(target.configFile);
		schedulePush(`File ${event}: ${path.relative(ROOT, filePath)}`, isPublicConfig);
	}
});
