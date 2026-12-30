/**
 * Synced storage adapter for Habit Tracker:
 * - Daily values live in a single hidden text property (`tracker_data`) on each Journal (BuJo) day record.
 * - Habit & group catalog lives in the Global Plugin's synced configuration (`custom.tracker`) with localStorage mirror.
 * - Collapse UI preferences live in localStorage.
 */

import { createSyncedConfigStore } from '../../../shared/thymer-ui/index.js';
import {
	TRACKER_FIELD_ID,
	TRACKER_FIELD_LABEL,
	normalizeCatalog,
	parseDailyEntry,
	serializeDailyEntry
} from './schema.js';

const COLLAPSED_GROUPS_KEY = 'dreisss.habitTracker.collapsedGroups.v1';
const CATALOG_CACHE_KEY = 'dreisss.habitTracker.catalog.v1';
const CATALOG_SAVED_AT_KEY = 'dreisss.habitTracker.catalogSavedAt.v1';
const JOURNAL_CATALOG_CUSTOM_KEY = 'habitTrackerCatalog';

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
 * Read the user's personal Habit Tracker catalog from the workspace's Journal collection config.
 * Stored on the Journal collection (not `plugin.json`) so plugin updates and `bun dev` never overwrite user data.
 * @param {any} journalCol
 * @returns {any|null}
 */
export function readCatalogFromJournal(journalCol) {
	try {
		const raw = journalCol?.getConfiguration?.()?.custom?.[JOURNAL_CATALOG_CUSTOM_KEY];
		if (raw && typeof raw === 'object' && Array.isArray(raw.habits)) {
			return normalizeCatalog(raw);
		}
	} catch {}
	return null;
}

/**
 * Persist the user's personal Habit Tracker catalog onto the workspace's Journal collection config.
 * @param {any} journalCol
 * @param {any} catalog
 * @returns {Promise<boolean>}
 */
export async function writeCatalogToJournal(journalCol, catalog) {
	if (!journalCol || typeof journalCol.getConfiguration !== 'function' || typeof journalCol.saveConfiguration !== 'function') {
		return false;
	}
	const cfg = journalCol.getConfiguration();
	if (!cfg) return false;
	const nextCfg = {
		...cfg,
		custom: {
			...(cfg.custom || {}),
			[JOURNAL_CATALOG_CUSTOM_KEY]: normalizeCatalog(catalog)
		}
	};
	try {
		return Boolean(await journalCol.saveConfiguration(nextCfg));
	} catch (err) {
		console.error('[Habit Tracker] Failed to save catalog to Journal config:', err);
		return false;
	}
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

/**
 * Create a single cohesive Catalog Store backed by the Journal collection config
 * (falling back to legacy plugin.json / localStorage on first load and migrating once).
 * @param {any} plugin
 * @param {{ ensureJournalCol: () => Promise<any>, getJournalCol: () => any, onUpdate?: (next: any) => void }} opts
 */
export function createHabitCatalogStore(plugin, { ensureJournalCol, getJournalCol, onUpdate } = {}) {
	const ws = plugin?.getWorkspaceGuid?.() || 'default';
	return createSyncedConfigStore({
		cacheKey: `dreisss.habitTracker.catalog.v1_${ws}`,
		guardMs: 4000,
		normalize: normalizeCatalog,
		readLegacyLocal: readLegacyCatalogCache,
		loadRemote: () => {
			const fromJournal = readCatalogFromJournal(getJournalCol?.());
			if (fromJournal) return fromJournal;
			return plugin?.getConfiguration?.()?.custom?.tracker ?? null;
		},
		saveRemote: async (snapshot) => {
			const journalCol = getJournalCol?.() || await ensureJournalCol?.();
			if (!journalCol) return false;
			return writeCatalogToJournal(journalCol, snapshot);
		},
		onUpdate
	});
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
