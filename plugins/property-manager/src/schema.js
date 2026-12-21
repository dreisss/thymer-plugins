/**
 * Pure schema, ID generation, and workspace property discovery logic
 * for Global Properties (browser-independent ES module).
 */

import { enumNameToCode } from './colors.js';

export const SCHEMA_VERSION = 1;

/** Built-in Thymer fields that must never be managed or overwritten. */
export const BUILTIN_FIELD_IDS = new Set([
	'parent_page',
	'title',
	'updated_at',
	'created_at',
	'banner',
	'collection',
	'icon'
]);

/** Property types supported by Global Properties (Choice is primary). */
export const SUPPORTED_FIELD_TYPES = [
	{ value: 'choice', label: 'Choice', icon: 'ti-tag' },
	{ value: 'text', label: 'Text', icon: 'ti-align-left' },
	{ value: 'number', label: 'Number', icon: 'ti-hash' },
	{ value: 'datetime', label: 'Date / Time', icon: 'ti-calendar' },
	{ value: 'url', label: 'URL', icon: 'ti-link' },
	{ value: 'hashtag', label: 'Tags', icon: 'ti-tag' },
	{ value: 'record', label: 'Relation', icon: 'ti-link' }
];

const SUPPORTED_TYPE_SET = new Set(SUPPORTED_FIELD_TYPES.map((t) => t.value));

const ALPHANUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Generate a Thymer-style random uppercase alphanumeric ID with a prefix.
 * @param {string} prefix
 * @param {number} [len=12]
 * @returns {string}
 */
export function generateStableId(prefix = 'GP', len = 12) {
	let out = prefix;
	for (let i = 0; i < len; i++) {
		out += ALPHANUM[Math.floor(Math.random() * ALPHANUM.length)];
	}
	return out;
}

/**
 * Normalize a single Choice option into Thymer's PropertyChoiceOption shape.
 * @param {any} raw
 * @returns {{id: string, label: string, color: string, icon: string, active: boolean}}
 */
export function normalizeChoice(raw) {
	const id = String(raw?.id || '').trim() || generateStableId('C', 13);
	const label = String(raw?.label || '').trim() || 'Option';
	const color = raw?.color !== undefined && raw?.color !== null && String(raw.color).trim() !== ''
		? enumNameToCode(raw.color)
		: '13';
	const icon = String(raw?.icon || '').trim();
	const active = raw?.active !== false;
	return { id, label, color, icon, active };
}

/**
 * Normalize a Global Property definition.
 * @param {any} raw
 * @returns {object}
 */
export function normalizeGlobalProperty(raw) {
	const type = SUPPORTED_TYPE_SET.has(raw?.type) ? raw.type : 'choice';
	const id = String(raw?.id || '').trim() || generateStableId('GP', 10);
	const fieldId = String(raw?.fieldId || '').trim() || generateStableId('F', 14);
	const label = String(raw?.label || '').trim() || 'Untitled Property';
	const icon = String(raw?.icon || '').trim() || defaultIconForType(type);
	const many = Boolean(raw?.many);
	const collections = Array.isArray(raw?.collections)
		? [...new Set(raw.collections.map((c) => String(c || '').trim()).filter(Boolean))]
		: [];
	const choices = type === 'choice' && Array.isArray(raw?.choices)
		? deduplicateById(raw.choices.map(normalizeChoice))
		: [];
	const filterColGuid = type === 'record' ? String(raw?.filterColGuid || '').trim() : '';
	const numberFormat = type === 'number' ? String(raw?.numberFormat || '').trim() : '';
	const updateViewQueries = raw?.updateViewQueries !== false;
	const archived = Boolean(raw?.archived);

	return {
		id,
		fieldId,
		label,
		type,
		icon,
		many,
		collections,
		choices,
		filterColGuid,
		numberFormat,
		updateViewQueries,
		archived
	};
}

function deduplicateById(items) {
	const seen = new Set();
	const out = [];
	for (const item of items) {
		if (seen.has(item.id)) continue;
		seen.add(item.id);
		out.push(item);
	}
	return out;
}

/**
 * Default Tabler icon for a field type.
 * @param {string} type
 * @returns {string}
 */
export function defaultIconForType(type) {
	const found = SUPPORTED_FIELD_TYPES.find((t) => t.value === type);
	return found ? found.icon : 'ti-tag';
}

/**
 * Normalize a Property Template (reusable bundle of field definitions).
 * @param {any} raw
 */
export function normalizeTemplate(raw) {
	const id = String(raw?.id || '').trim() || generateStableId('TPL', 10);
	const name = String(raw?.name || '').trim() || 'Untitled Template';
	const icon = String(raw?.icon || '').trim() || 'ti-folder';
	const fields = Array.isArray(raw?.fields)
		? raw.fields
				.filter((f) => f && !BUILTIN_FIELD_IDS.has(f.id) && SUPPORTED_TYPE_SET.has(f.type))
				.map((f) => {
					const out = {
						id: String(f.id || '').trim() || generateStableId('F', 14),
						label: String(f.label || '').trim() || 'Property',
						type: f.type,
						icon: String(f.icon || '').trim() || defaultIconForType(f.type),
						many: Boolean(f.many),
						active: true,
						read_only: false
					};
					if (f.type === 'choice') {
						out.choices = Array.isArray(f.choices)
							? deduplicateById(f.choices.map(normalizeChoice))
							: [];
					}
					if (f.type === 'record' && f.filter_colguid) {
						out.filter_colguid = String(f.filter_colguid).trim();
					}
					if (f.type === 'number' && f.number_format) {
						out.number_format = String(f.number_format).trim();
					}
					return out;
				})
		: [];
	return { id, name, icon, fields };
}

/**
 * Normalize a Default Value rule applied on record creation.
 * @param {any} raw
 */
export function normalizeDefaultRule(raw) {
	const id = String(raw?.id || '').trim() || generateStableId('DEF', 10);
	const collectionGuid = String(raw?.collectionGuid || '').trim();
	const fieldId = String(raw?.fieldId || '').trim();
	const fieldLabel = String(raw?.fieldLabel || '').trim();
	const fieldType = SUPPORTED_TYPE_SET.has(raw?.fieldType) ? raw.fieldType : 'choice';
	const value = raw?.value !== undefined && raw?.value !== null ? raw.value : '';
	const enabled = raw?.enabled !== false;
	return { id, collectionGuid, fieldId, fieldLabel, fieldType, value, enabled };
}

/**
 * Normalize the full plugin custom.globalProperties configuration.
 * @param {any} raw
 * @returns {{
 *   version: number,
 *   properties: object[],
 *   templates: object[],
 *   defaults: { enabled: boolean, rules: object[] }
 * }}
 */
export function normalizeConfig(raw) {
	const src = raw && typeof raw === 'object' ? raw : {};
	const props = Array.isArray(src.properties)
		? deduplicateById(src.properties.map(normalizeGlobalProperty))
		: [];
	const templates = Array.isArray(src.templates)
		? deduplicateById(src.templates.map(normalizeTemplate))
		: [];
	const rawDefaults = src.defaults && typeof src.defaults === 'object' ? src.defaults : {};
	const rules = Array.isArray(rawDefaults.rules)
		? deduplicateById(
				rawDefaults.rules
					.map(normalizeDefaultRule)
					.filter((r) => r.collectionGuid && (r.fieldId || r.fieldLabel))
		  )
		: [];
	return {
		version: SCHEMA_VERSION,
		properties: props,
		templates,
		defaults: {
			enabled: rawDefaults.enabled !== false,
			rules
		}
	};
}

/**
 * Deep-clone a normalized config for safe editing without mutating live state.
 * @param {{version: number, properties: object[]}} cfg
 */
export function cloneConfig(cfg) {
	return normalizeConfig(JSON.parse(JSON.stringify(cfg)));
}

/**
 * Discover fields across all workspace collections that can be imported as Global Properties.
 * Groups fields that share the same field ID or the same normalized (label + type).
 *
 * @param {Array<{guid: string, name: string, icon?: string, config: object}>} collections
 * @param {object[]} existingManaged - Already managed global properties
 * @returns {Array<{
 *   key: string,
 *   fieldId: string,
 *   label: string,
 *   type: string,
 *   icon: string,
 *   many: boolean,
 *   collections: Array<{guid: string, name: string, fieldId: string}>,
 *   hasDrift: boolean,
 *   alreadyManaged: boolean,
 *   mergedProperty: object
 * }>}
 */
export function discoverSharedProperties(collections, existingManaged = []) {
	const managedFieldIds = new Set(
		existingManaged.filter((p) => !p.archived).map((p) => p.fieldId)
	);
	const managedLabelTypes = new Set(
		existingManaged
			.filter((p) => !p.archived)
			.map((p) => `${p.label.trim().toLowerCase()}::${p.type}`)
	);

	// Group by fieldId first; merge groups that share the same (label + type)
	const groupsByKey = new Map();
	const idToKey = new Map();

	for (const col of collections || []) {
		const fields = Array.isArray(col?.config?.fields) ? col.config.fields : [];
		for (const f of fields) {
			if (!f || !f.id || f.active === false) continue;
			if (BUILTIN_FIELD_IDS.has(f.id)) continue;
			if (!SUPPORTED_TYPE_SET.has(f.type)) continue;

			const labelKey = `${String(f.label || '').trim().toLowerCase()}::${f.type}`;
			const key = idToKey.get(f.id) || (groupsByKey.has(labelKey) ? labelKey : labelKey);
			idToKey.set(f.id, key);

			if (!groupsByKey.has(key)) {
				groupsByKey.set(key, {
					key,
					occurrences: []
				});
			}
			groupsByKey.get(key).occurrences.push({
				colGuid: col.guid,
				colName: col.name || col.config?.name || 'Collection',
				field: f
			});
		}
	}

	const candidates = [];
	for (const group of groupsByKey.values()) {
		const { occurrences } = group;
		if (occurrences.length === 0) continue;

		const primary = occurrences[0].field;
		const labelKey = `${String(primary.label || '').trim().toLowerCase()}::${primary.type}`;
		const alreadyManaged =
			occurrences.some((o) => managedFieldIds.has(o.field.id)) ||
			managedLabelTypes.has(labelKey);

		const mergedProperty = buildGlobalPropertyFromOccurrences(occurrences);
		const hasDrift = detectOccurrenceDrift(occurrences);

		candidates.push({
			key: group.key,
			fieldId: mergedProperty.fieldId,
			label: mergedProperty.label,
			type: mergedProperty.type,
			icon: mergedProperty.icon,
			many: mergedProperty.many,
			collections: occurrences.map((o) => ({
				guid: o.colGuid,
				name: o.colName,
				fieldId: o.field.id
			})),
			hasDrift,
			alreadyManaged,
			mergedProperty
		});
	}

	// Sort alphabetically by label (A-Z), breaking ties by type
	candidates.sort((a, b) => {
		const cmp = a.label.localeCompare(b.label, undefined, { sensitivity: 'base' });
		if (cmp !== 0) return cmp;
		return a.type.localeCompare(b.type);
	});

	return candidates;
}

/**
 * Merge multiple collection occurrences of a field into a single normalized Global Property.
 * Preserves the most common fieldId and merges all unique choices (by ID or normalized label).
 * @param {Array<{colGuid: string, colName: string, field: object}>} occurrences
 */
export function buildGlobalPropertyFromOccurrences(occurrences) {
	// Pick the most frequent fieldId
	const idCounts = new Map();
	for (const o of occurrences) {
		idCounts.set(o.field.id, (idCounts.get(o.field.id) || 0) + 1);
	}
	let bestFieldId = occurrences[0].field.id;
	let bestCount = 0;
	for (const [id, count] of idCounts.entries()) {
		if (count > bestCount) {
			bestFieldId = id;
			bestCount = count;
		}
	}

	const first = occurrences[0].field;
	const mergedChoices = [];
	const seenChoiceIds = new Set();
	const seenChoiceLabels = new Set();

	if (first.type === 'choice') {
		for (const o of occurrences) {
			const list = Array.isArray(o.field.choices) ? o.field.choices : [];
			for (const rawChoice of list) {
				const norm = normalizeChoice(rawChoice);
				const normLabel = norm.label.trim().toLowerCase();
				if (seenChoiceIds.has(norm.id) || seenChoiceLabels.has(normLabel)) continue;
				seenChoiceIds.add(norm.id);
				seenChoiceLabels.add(normLabel);
				mergedChoices.push(norm);
			}
		}
	}

	return normalizeGlobalProperty({
		id: generateStableId('GP', 10),
		fieldId: bestFieldId,
		label: first.label,
		type: first.type,
		icon: first.icon || defaultIconForType(first.type),
		many: Boolean(first.many),
		collections: occurrences.map((o) => o.colGuid),
		choices: mergedChoices,
		filterColGuid: first.filter_colguid || '',
		numberFormat: first.number_format || '',
		updateViewQueries: true,
		archived: false
	});
}

function detectOccurrenceDrift(occurrences) {
	if (occurrences.length < 2) return false;
	const sig = (f) => {
		const base = `${f.label}|${f.icon || ''}|${Boolean(f.many)}`;
		if (f.type !== 'choice') return base;
		const choices = (f.choices || [])
			.filter((c) => c.active !== false)
			.map((c) => `${c.label}:${c.color || ''}:${c.icon || ''}`)
			.join(',');
		return `${base}|${choices}`;
	};
	const firstSig = sig(occurrences[0].field);
	return occurrences.some((o) => sig(o.field) !== firstSig);
}
