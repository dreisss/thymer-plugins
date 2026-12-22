/**
 * Synced storage adapter for Habit Tracker:
 * - Daily values live in a single hidden text property (`tracker_data`) on each Journal (BuJo) day record.
 * - Habit & group catalog lives in the Global Plugin's synced configuration (`custom.tracker`) with localStorage mirror.
 * - Collapse UI preferences live in localStorage.
 */

import {
	TRACKER_FIELD_ID,
	TRACKER_FIELD_LABEL,
	normalizeCatalog,
	parseDailyEntry,
	serializeDailyEntry
} from './schema.js';

const COLLAPSED_KEY = 'dreisss.habitTracker.collapsed.v1';
const ACTIVITIES_COLLAPSED_KEY = 'dreisss.habitTracker.activitiesCollapsed.v1';
const COLLAPSED_GROUPS_KEY = 'dreisss.habitTracker.collapsedGroups.v1';
const CATALOG_CACHE_KEY = 'dreisss.habitTracker.catalog.v1';
const CATALOG_SAVED_AT_KEY = 'dreisss.habitTracker.catalogSavedAt.v1';

/**
 * Locate the workspace's Journal collection (e.g. "BuJo" / "Journal").
 * @param {any} dataApi
 * @returns {Promise<any|null>}
 */
export async function findJournalCollection(dataApi) {
	if (!dataApi || typeof dataApi.getAllCollections !== 'function') return null;
	try {
		const collections = await dataApi.getAllCollections();
		return collections.find((col) => typeof col.isJournalPlugin === 'function' && col.isJournalPlugin()) || null;
	} catch {
		return null;
	}
}

/**
 * Ensure the hidden `tracker_data` text property exists on the Journal collection
 * (without adding it to `page_field_ids`, so it never clutters the daily note header).
 *
 * @param {any} journalCol
 * @returns {Promise<boolean>}
 */
export async function ensureTrackerField(journalCol) {
	if (!journalCol || typeof journalCol.getConfiguration !== 'function') return false;
	const cfg = journalCol.getConfiguration();
	if (!cfg || !Array.isArray(cfg.fields)) return false;

	const existing = cfg.fields.find(
		(f) => f && (f.id === TRACKER_FIELD_ID || f.label === TRACKER_FIELD_LABEL)
	);
	const isInPageFields = Array.isArray(cfg.page_field_ids) &&
		cfg.page_field_ids.some((id) => id === TRACKER_FIELD_ID || id === existing?.id);

	if (existing && existing.active !== false && !isInPageFields) {
		return true;
	}

	const nextFields = existing
		? cfg.fields.map((f) => (f === existing ? { ...f, active: true, type: 'text' } : f))
		: [
			...cfg.fields,
			{
				id: TRACKER_FIELD_ID,
				label: TRACKER_FIELD_LABEL,
				type: 'text',
				icon: 'ti-checkbox',
				active: true,
				many: false,
				read_only: false
			}
		];

	const nextPageFieldIds = Array.isArray(cfg.page_field_ids)
		? cfg.page_field_ids.filter((id) => id !== TRACKER_FIELD_ID && id !== existing?.id)
		: [];

	const nextCfg = {
		...cfg,
		fields: nextFields,
		page_field_ids: nextPageFieldIds
	};

	try {
		if (typeof journalCol.saveConfiguration === 'function') {
			return Boolean(await journalCol.saveConfiguration(nextCfg));
		}
	} catch (err) {
		console.error('[Habit Tracker] Failed to register tracker_data field on Journal:', err);
	}
	return false;
}

/**
 * Find the hidden `tracker_data` property on a Journal day record.
 * @param {any} record
 * @returns {any|null}
 */
export function getTrackerProperty(record) {
	if (!record || typeof record.prop !== 'function') return null;
	return record.prop(TRACKER_FIELD_ID) || record.prop(TRACKER_FIELD_LABEL) || null;
}

/**
 * Read the full daily entry (`values`, `activities`, `memory`) from a Journal day record.
 * @param {any} record
 * @returns {{v: number, values: Record<string, any>, activities: Record<string, string[]>, memory: string}}
 */
export function readDayEntry(record) {
	const prop = getTrackerProperty(record);
	const raw = prop?.text?.() || '';
	return parseDailyEntry(raw);
}

/**
 * Persist the full daily entry onto a Journal day record's hidden `tracker_data` property.
 * @param {any} record
 * @param {{v?: number, values?: Record<string, any>, activities?: Record<string, string[]>, memory?: string}} entry
 * @param {any} journalCol
 * @returns {Promise<boolean>}
 */
export async function writeDayEntry(record, entry, journalCol = null) {
	if (!record) return false;
	let prop = getTrackerProperty(record);
	if (!prop && journalCol) {
		await ensureTrackerField(journalCol);
		prop = getTrackerProperty(record);
	}
	if (!prop || typeof prop.set !== 'function') return false;

	const serialized = serializeDailyEntry(entry);
	if ((prop.text?.() || '') === serialized) return true;
	prop.set(serialized);
	return true;
}

/**
 * Load the habit & group catalog from the Global Plugin's synced config (falling back to localStorage/defaults).
 * @param {any} plugin
 * @returns {any}
 */
export function loadCatalog(plugin) {
	let cached = null;
	let cachedAt = 0;
	try {
		if (typeof localStorage !== 'undefined') {
			const raw = localStorage.getItem(CATALOG_CACHE_KEY);
			if (raw) cached = normalizeCatalog(JSON.parse(raw));
			cachedAt = Number(localStorage.getItem(CATALOG_SAVED_AT_KEY) || 0) || 0;
		}
	} catch {
		cached = null;
	}

	// If a local write happened in the last 4 seconds (e.g. during Thymer's saveConfiguration reload),
	// prefer the fresh local catalog so a stale getConfiguration() tick cannot wipe a just-added option.
	if (cached && cachedAt > 0 && (Date.now() - cachedAt) < 4000) {
		return cached;
	}

	const fromConfig = plugin?.getConfiguration?.()?.custom?.tracker;
	if (fromConfig && typeof fromConfig === 'object' && Array.isArray(fromConfig.habits)) {
		const normalized = normalizeCatalog(fromConfig);
		mirrorCatalogToLocalStorage(normalized, false);
		return normalized;
	}

	if (cached) return cached;
	return normalizeCatalog(null);
}

/** Read the pre-config-store local mirror so existing installs can migrate it safely. */
export function readLegacyCatalogCache(storage) {
	if (!storage || typeof storage.getItem !== 'function') return null;
	try {
		const raw = storage.getItem(CATALOG_CACHE_KEY);
		if (!raw) return null;
		const data = JSON.parse(raw);
		if (!data || typeof data !== 'object' || !Array.isArray(data.habits)) return null;
		return {
			data: normalizeCatalog(data),
			savedAt: Number(storage.getItem(CATALOG_SAVED_AT_KEY) || 0) || 0
		};
	} catch {
		return null;
	}
}

export function cacheCatalogLocally(catalog) {
	const normalized = normalizeCatalog(catalog);
	mirrorCatalogToLocalStorage(normalized, true);
	return normalized;
}

function mirrorCatalogToLocalStorage(catalog, stampLocalSave = false) {
	try {
		if (typeof localStorage !== 'undefined') {
			localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(catalog));
			if (stampLocalSave) {
				localStorage.setItem(CATALOG_SAVED_AT_KEY, String(Date.now()));
			}
		}
	} catch {
		// Ignore quota errors
	}
}

/**
 * Persist the habit & group catalog to the Global Plugin's synced configuration + localStorage mirror.
 * @param {any} plugin
 * @param {any} catalog
 * @returns {Promise<boolean>}
 */
export async function saveCatalog(plugin, catalog) {
	const normalized = normalizeCatalog(catalog);
	mirrorCatalogToLocalStorage(normalized, true);

	try {
		const guid = plugin?.getGuid?.();
		const pluginApi = guid ? plugin?.data?.getPluginByGuid?.(guid) : null;
		const cfg = pluginApi?.getConfiguration?.() || plugin?.getConfiguration?.();
		if (pluginApi && typeof pluginApi.saveConfiguration === 'function' && cfg) {
			const nextCfg = {
				...cfg,
				custom: {
					...(cfg.custom || {}),
					tracker: normalized
				}
			};
			return Boolean(await pluginApi.saveConfiguration(nextCfg));
		}
	} catch (err) {
		console.error('[Habit Tracker] Failed to save catalog to plugin configuration:', err);
	}
	return false;
}

function readBoolFlag(key) {
	try {
		return typeof localStorage !== 'undefined' && localStorage.getItem(key) === '1';
	} catch {
		return false;
	}
}

function writeBoolFlag(key, value) {
	try {
		if (typeof localStorage !== 'undefined') {
			localStorage.setItem(key, value ? '1' : '0');
		}
	} catch {
		// Ignore storage errors
	}
}

export function loadSectionCollapsed() {
	return readBoolFlag(COLLAPSED_KEY);
}

export function saveSectionCollapsed(collapsed) {
	writeBoolFlag(COLLAPSED_KEY, collapsed);
}

export function loadActivitiesCollapsed() {
	return readBoolFlag(ACTIVITIES_COLLAPSED_KEY);
}

export function saveActivitiesCollapsed(collapsed) {
	writeBoolFlag(ACTIVITIES_COLLAPSED_KEY, collapsed);
}

export function loadCollapsedGroups() {
	try {
		if (typeof localStorage === 'undefined') return new Set();
		const raw = localStorage.getItem(COLLAPSED_GROUPS_KEY);
		const parsed = raw ? JSON.parse(raw) : [];
		return new Set(Array.isArray(parsed) ? parsed : []);
	} catch {
		return new Set();
	}
}

export function saveCollapsedGroups(set) {
	try {
		if (typeof localStorage !== 'undefined') {
			localStorage.setItem(COLLAPSED_GROUPS_KEY, JSON.stringify([...set]));
		}
	} catch {
		// Ignore storage errors
	}
}
