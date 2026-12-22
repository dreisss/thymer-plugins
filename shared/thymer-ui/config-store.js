/**
 * Reload-safe synced configuration store for Thymer Global Plugins.
 *
 * Thymer's `pluginApi.saveConfiguration()` triggers an immediate plugin reload
 * (`onUnload()` -> `onLoad()`), during which `getConfiguration()` can return
 * stale data. This module centralizes:
 * - In-memory snapshot + normalization
 * - Workspace-scoped localStorage mirror with timestamp guard
 * - Editing lock (`beginEdit` / `stage` / `endEdit`) so edits inside open modals
 *   never trigger mid-edit reloads
 * - Coalesced `flush()` with reload-event suppression while saving
 */

export function createSyncedConfigStore({
	loadRemote,
	saveRemote,
	normalize = (x) => x,
	cacheKey = 'tui.config.v1',
	guardMs = 6000,
	storage = typeof localStorage !== 'undefined' ? localStorage : null,
	now = () => Date.now(),
	readLegacyLocal = null,
	onUpdate = null
}) {
	let current = normalize(null);
	let editingDepth = 0;
	let dirty = false;
	let saving = false;
	let pendingFlush = false;

	const readLocal = () => {
		if (!storage || typeof storage.getItem !== 'function') return null;
		try {
			const raw = storage.getItem(cacheKey);
			if (raw) {
				const parsed = JSON.parse(raw);
				if (parsed && typeof parsed === 'object' && 'data' in parsed) {
					return {
						savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : 0,
						data: normalize(parsed.data)
					};
				}
			}
		} catch {}

		try {
			const legacy = readLegacyLocal?.(storage);
			if (legacy && legacy.data && typeof legacy.data === 'object') {
				return {
					savedAt: typeof legacy.savedAt === 'number' ? legacy.savedAt : 0,
					data: normalize(legacy.data),
					legacy: true
				};
			}
		} catch {}
		return null;
	};

	const writeLocal = (data, stampSave) => {
		if (!storage || typeof storage.setItem !== 'function') return;
		try {
			const existing = readLocal();
			const savedAt = stampSave ? now() : (existing?.savedAt || 0);
			storage.setItem(cacheKey, JSON.stringify({ savedAt, data }));
		} catch {}
	};

	const isWithinGuard = (cached) => {
		if (!cached || !cached.savedAt) return false;
		const age = now() - cached.savedAt;
		return age >= 0 && age < guardMs;
	};

	const load = () => {
		const cached = readLocal();
		const remoteRaw = typeof loadRemote === 'function' ? loadRemote() : null;
		if (cached && isWithinGuard(cached)) {
			current = cached.data;
			if (cached.legacy) writeLocal(current, false);
			return current;
		}
		if (remoteRaw !== undefined && remoteRaw !== null) {
			current = normalize(remoteRaw);
			writeLocal(current, false);
			return current;
		}
		current = cached ? cached.data : normalize(null);
		if (cached?.legacy) writeLocal(current, false);
		return current;
	};

	const get = () => current;

	const stage = (nextRaw) => {
		current = normalize(nextRaw);
		dirty = true;
		writeLocal(current, true);
		onUpdate?.(current, { source: 'stage' });
		return current;
	};

	const beginEdit = () => {
		editingDepth++;
	};

	const flush = async () => {
		if (!dirty) return false;
		if (saving) {
			pendingFlush = true;
			return false;
		}
		saving = true;
		let ok = false;
		try {
			do {
				pendingFlush = false;
				const snapshot = current;
				dirty = false;
				writeLocal(snapshot, true);
				if (typeof saveRemote === 'function') {
					const result = await saveRemote(snapshot);
					ok = result !== false;
					if (!ok) {
						dirty = true;
						break;
					}
				} else {
					ok = true;
				}
			} while (pendingFlush);
		} catch (err) {
			dirty = true;
			throw err;
		} finally {
			saving = false;
		}
		return ok;
	};

	const endEdit = async () => {
		editingDepth = Math.max(0, editingDepth - 1);
		if (editingDepth === 0 && dirty) {
			return flush();
		}
		return false;
	};

	const commit = async (nextRaw) => {
		stage(nextRaw);
		if (editingDepth > 0) return false;
		return flush();
	};

	const handleReload = () => {
		if (saving || dirty || editingDepth > 0) return current;
		const cached = readLocal();
		if (cached && isWithinGuard(cached)) {
			if (cached.legacy) writeLocal(cached.data, false);
			return current;
		}
		const remoteRaw = typeof loadRemote === 'function' ? loadRemote() : null;
		if (remoteRaw !== undefined && remoteRaw !== null) {
			current = normalize(remoteRaw);
			writeLocal(current, false);
			onUpdate?.(current, { source: 'reload' });
		}
		return current;
	};

	return {
		load,
		get,
		beginEdit,
		stage,
		endEdit,
		flush,
		commit,
		handleReload,
		isSaving: () => saving,
		isDirty: () => dirty,
		isEditing: () => editingDepth > 0
	};
}

/**
 * Convenience adapter for Thymer Global Plugins storing their config under `custom[customKey]`.
 */
export function createThymerCustomConfigStore({
	plugin,
	customKey,
	cachePrefix,
	normalize,
	guardMs = 6000,
	storage = typeof localStorage !== 'undefined' ? localStorage : null,
	readLegacyLocal = null,
	mergeLegacyWithRemote = null,
	onUpdate = null
}) {
	const ws = plugin?.getWorkspaceGuid?.() || 'default';
	const cacheKey = `${cachePrefix}_${ws}`;
	return createSyncedConfigStore({
		cacheKey,
		guardMs,
		storage,
		normalize,
		readLegacyLocal,
		onUpdate,
		loadRemote: () => {
			const cfg = plugin?.getConfiguration?.();
			const remote = customKey ? cfg?.custom?.[customKey] : cfg?.custom;
			if (typeof mergeLegacyWithRemote !== 'function') return remote;
			try {
				if (storageHasKey(storage, cacheKey)) return remote;
				const legacy = readLegacyLocal?.(storage);
				return legacy?.data ? mergeLegacyWithRemote(remote, legacy.data) : remote;
			} catch {
				return remote;
			}
		},
		saveRemote: async (snapshot) => {
			const guid = plugin?.getGuid?.();
			const pluginApi = guid ? plugin?.data?.getPluginByGuid?.(guid) : null;
			const cfg = pluginApi?.getConfiguration?.() || plugin?.getConfiguration?.();
			if (!pluginApi || typeof pluginApi.saveConfiguration !== 'function' || !cfg) {
				return false;
			}
			const nextCustom = customKey
				? { ...(cfg.custom || {}), [customKey]: snapshot }
				: { ...(cfg.custom || {}), ...snapshot };
			await pluginApi.saveConfiguration({ ...cfg, custom: nextCustom });
			return true;
		}
	});
}

function storageHasKey(storage, key) {
	if (!storage || typeof storage.getItem !== 'function') return false;
	try {
		return storage.getItem(key) !== null;
	} catch {
		return false;
	}
}
