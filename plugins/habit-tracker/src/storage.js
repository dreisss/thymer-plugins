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
	serializeDailyEntry,
	addOptionToHabit,
	addActivityTag,
	resetQuitHabit,
	updateHabit,
	getLocalIsoDate
} from './schema.js';
import { extractIsoDateFromRecord, computeHabitStreak } from './analytics.js';
import { createTrackerSession } from './tracker-session.js';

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

/**
 * Deep workspace persistence store for Habit Tracker:
 * owns Journal collection resolution, record/entry I/O, history & streak caching,
 * catalog synchronization, and immutable catalog mutations.
 *
 * @param {{
 *   plugin: any,
 *   dataApi: any,
 *   dateTimeApi?: any,
 *   onCatalogChange?: (catalog: any, version: number) => void,
 *   onStreakChange?: (habitId: string, count: number) => void,
 *   onProgressChange?: (record: any, dayIso: string) => void
 * }} opts
 */
export function createHabitWorkspaceStore({
	plugin,
	dataApi,
	dateTimeApi = typeof DateTime !== 'undefined' ? DateTime : null,
	onCatalogChange = null,
	onStreakChange = null,
	onProgressChange = null
}) {
	let journalCol = null;
	let catalog = null;
	let catalogVersion = 0;
	let historyByDate = {};
	let streaksByHabitId = {};

	const catalogStore = createHabitCatalogStore(plugin, {
		getJournalCol: () => journalCol,
		ensureJournalCol: async () => {
			if (!journalCol) journalCol = await findJournalCollection(dataApi);
			return journalCol;
		},
		onUpdate: (nextCatalog) => {
			catalog = nextCatalog;
			catalogVersion++;
			onCatalogChange?.(catalog, catalogVersion);
		}
	});

	catalog = catalogStore.load();

	const initJournal = async () => {
		journalCol = await findJournalCollection(dataApi);
		if (journalCol) {
			await ensureTrackerField(journalCol);
			const existingInJournal = readCatalogFromJournal(journalCol);
			if (existingInJournal) {
				if (!catalogStore.isDirty() && !catalogStore.isEditing()) {
					catalog = catalogStore.handleReload();
				}
			} else if (catalog) {
				await writeCatalogToJournal(journalCol, catalog);
			}
		}
		return journalCol;
	};

	const collectJournalHistory = async () => {
		if (!journalCol) await initJournal();
		const entriesByDate = {};
		const recordsByDate = {};
		if (!journalCol || typeof journalCol.getAllRecords !== 'function') {
			return { entriesByDate, recordsByDate };
		}
		try {
			const records = await journalCol.getAllRecords();
			for (const rec of records || []) {
				const iso = extractIsoDateFromRecord(rec);
				if (!iso) continue;
				recordsByDate[iso] = rec;
				const entry = readDayEntry(rec);
				if (
					Object.keys(entry.values || {}).length > 0 ||
					Object.keys(entry.activities || {}).length > 0 ||
					(entry.memory && entry.memory.trim())
				) {
					entriesByDate[iso] = entry;
				}
			}
		} catch (err) {
			console.error('[Habit Tracker] Failed to read Journal history:', err);
		}
		return { entriesByDate, recordsByDate };
	};

	const refreshStreaks = async () => {
		const { entriesByDate } = await collectJournalHistory();
		historyByDate = entriesByDate;
		const todayIso = getLocalIsoDate();
		const streaks = {};
		for (const habit of catalog?.habits || []) {
			if (!habit.active) continue;
			streaks[habit.id] = computeHabitStreak(habit, entriesByDate, todayIso, catalog).current;
		}
		streaksByHabitId = streaks;
		return streaks;
	};

	const getRecordByIso = async (iso) => {
		if (!iso) return null;
		const map = await getRecordsByIsos([iso]);
		return map.get(iso) || null;
	};

	const getRecordsByIsos = async (isos = []) => {
		const out = new Map();
		const uniqueIsos = [...new Set((isos || []).filter(Boolean))];
		if (uniqueIsos.length === 0) return out;
		if (!journalCol) await initJournal();
		if (!journalCol) return out;

		const missing = [];
		try {
			if (typeof journalCol.getJournalRecord === 'function') {
				const user = dataApi?.getActiveUsers?.()?.[0];
				if (user && dateTimeApi && typeof dateTimeApi.parseDateTimeString === 'function') {
					await Promise.all(
						uniqueIsos.map(async (iso) => {
							try {
								const dt = dateTimeApi.parseDateTimeString(iso);
								const rec = dt ? await journalCol.getJournalRecord(user, dt) : null;
								if (rec) out.set(iso, rec);
								else missing.push(iso);
							} catch {
								missing.push(iso);
							}
						})
					);
				} else {
					missing.push(...uniqueIsos);
				}
			} else {
				missing.push(...uniqueIsos);
			}

			if (missing.length > 0 && typeof journalCol.getAllRecords === 'function') {
				const missingSet = new Set(missing);
				const records = await journalCol.getAllRecords();
				for (const r of records || []) {
					const rIso = extractIsoDateFromRecord(r);
					if (rIso && missingSet.has(rIso) && !out.has(rIso)) {
						out.set(rIso, r);
					}
				}
			}
		} catch (err) {
			console.error('[Habit Tracker] Failed to resolve Journal records:', err);
		}
		return out;
	};

	const addOption = async (habitId, label) => {
		const { catalog: nextCatalog, option } = addOptionToHabit(catalog, habitId, label);
		if (!option) return null;
		catalogStore.stage(nextCatalog);
		return option;
	};

	const addTag = async (label) => {
		const { catalog: nextCatalog, tag } = addActivityTag(catalog, label);
		if (!tag) return null;
		catalogStore.stage(nextCatalog);
		return tag;
	};

	const resetQuit = async (habitId, atIso) => {
		await catalogStore.commit(resetQuitHabit(catalog, habitId, atIso));
	};

	const updateHabitTime = async (habitId, startTime, endTime) => {
		await catalogStore.commit(updateHabit(catalog, habitId, { startTime, endTime }));
	};

	const createDaySession = (initialRecord, initialDayIso, onRerender = null) => createTrackerSession({
		initialRecord,
		initialDayIso,
		getCatalog: () => catalog,
		historyByDate,
		streaksByHabitId,
		readEntry: (rec) => readDayEntry(rec),
		writeEntry: (rec, entry) => writeDayEntry(rec, entry, journalCol),
		resolveRecordByIso: (iso) => getRecordByIso(iso),
		onProgressChange,
		onStreakChange,
		onRerender
	});

	return {
		getCatalog: () => catalog,
		getCatalogVersion: () => catalogVersion,
		getStreaks: () => streaksByHabitId,
		getHistoryByDate: () => historyByDate,
		getJournalCol: () => journalCol,
		beginEdit: () => catalogStore.beginEdit(),
		endEdit: () => catalogStore.endEdit(),
		isEditing: () => catalogStore.isEditing(),
		stage: (next) => catalogStore.stage(next),
		commit: (next) => catalogStore.commit(next),
		flush: () => catalogStore.flush(),
		handleReload: () => {
			catalog = catalogStore.handleReload();
			return catalog;
		},
		initJournal,
		collectJournalHistory,
		refreshStreaks,
		getRecordByIso,
		getRecordsByIsos,
		readEntry: (rec) => readDayEntry(rec),
		writeEntry: (rec, entry) => writeDayEntry(rec, entry, journalCol),
		addOption,
		addActivityTag: addTag,
		resetQuit,
		updateHabitTime,
		createDaySession
	};
}
