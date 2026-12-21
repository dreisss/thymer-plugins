/**
 * Pure Property Templates engine (browser-independent ES module).
 *
 * Allows capturing a collection's user-defined properties as a reusable template
 * and applying that bundle additively to any target collection without overwriting
 * existing fields or resurrecting archived field IDs.
 */

import {
	BUILTIN_FIELD_IDS,
	defaultIconForType,
	normalizeChoice,
	normalizeTemplate,
	generateStableId
} from './schema.js';
import { deriveFreeFieldId } from './sync.js';

/**
 * Convert a managed Global Property into a standalone template field definition.
 * @param {object} prop
 */
export function globalPropertyToTemplateField(prop) {
	const out = {
		id: prop.fieldId || generateStableId('F', 14),
		label: prop.label,
		type: prop.type,
		icon: prop.icon || defaultIconForType(prop.type),
		many: Boolean(prop.many),
		active: true,
		read_only: false
	};
	if (prop.type === 'choice') {
		out.choices = (prop.choices || []).map(normalizeChoice);
	}
	if (prop.type === 'record' && prop.filterColGuid) {
		out.filter_colguid = prop.filterColGuid;
	}
	if (prop.type === 'number' && prop.numberFormat) {
		out.number_format = prop.numberFormat;
	}
	return out;
}

/**
 * Collect all available properties across managed Global Properties and discovered
 * workspace fields, deduplicated by (label + type) and sorted alphabetically (A-Z).
 *
 * @param {object[]} managedProperties
 * @param {object[]} discoveredProperties
 * @returns {Array<{key: string, field: object, isManaged: boolean, colCount: number}>}
 */
export function collectAvailablePropertiesForTemplates(managedProperties = [], discoveredProperties = []) {
	const byKey = new Map();

	// Prefer managed Global Properties first (they are the authoritative definitions)
	for (const p of managedProperties) {
		if (!p || p.archived) continue;
		const key = `${String(p.label || '').trim().toLowerCase()}::${p.type}`;
		if (byKey.has(key)) continue;
		byKey.set(key, {
			key,
			field: globalPropertyToTemplateField(p),
			isManaged: true,
			colCount: (p.collections || []).length
		});
	}

	// Add any remaining discovered workspace properties
	for (const d of discoveredProperties) {
		if (!d?.mergedProperty) continue;
		const p = d.mergedProperty;
		const key = `${String(p.label || '').trim().toLowerCase()}::${p.type}`;
		if (byKey.has(key)) continue;
		byKey.set(key, {
			key,
			field: globalPropertyToTemplateField(p),
			isManaged: false,
			colCount: (d.collections || []).length
		});
	}

	return [...byKey.values()].sort((a, b) =>
		a.field.label.localeCompare(b.field.label, undefined, { sensitivity: 'base' })
	);
}

/**
 * Build a Property Template directly from a user-selected list of field definitions.
 *
 * @param {string} name
 * @param {object[]} fields
 * @param {{ icon?: string }} [options]
 */
export function createTemplateFromFields(name, fields, options = {}) {
	return normalizeTemplate({
		id: generateStableId('TPL', 10),
		name: String(name || 'Untitled Template').trim() || 'Untitled Template',
		icon: options.icon || 'ti-folder',
		fields: JSON.parse(JSON.stringify(fields || []))
	});
}

/**
 * Build a Property Template from a collection's live user-defined fields.
 *
 * @param {string} name
 * @param {object} collectionConfig
 * @param {{ icon?: string, fieldIds?: string[] }} [options]
 */
export function createTemplateFromCollection(name, collectionConfig, options = {}) {
	const rawFields = Array.isArray(collectionConfig?.fields) ? collectionConfig.fields : [];
	const allowed = Array.isArray(options.fieldIds) ? new Set(options.fieldIds) : null;

	const picked = rawFields.filter(
		(f) =>
			f &&
			f.id &&
			f.active !== false &&
			!BUILTIN_FIELD_IDS.has(f.id) &&
			f.type !== 'banner' &&
			f.type !== 'dynamic' &&
			(!allowed || allowed.has(f.id))
	);

	return normalizeTemplate({
		id: generateStableId('TPL', 10),
		name: String(name || collectionConfig?.name || 'Template').trim(),
		icon: options.icon || collectionConfig?.icon || 'ti-folder',
		fields: JSON.parse(JSON.stringify(picked))
	});
}

/**
 * Compute what applying a template to a target collection would do without mutating anything.
 *
 * @param {object} template
 * @param {object} collectionConfig
 * @returns {{
 *   toAdd: object[],
 *   skipped: Array<{label: string, reason: string}>,
 *   reided: Array<{label: string, oldId: string, newId: string}>
 * }}
 */
export function planTemplateApply(template, collectionConfig) {
	const existingFields = Array.isArray(collectionConfig?.fields) ? collectionConfig.fields : [];
	const liveLabels = new Set(
		existingFields
			.filter((f) => f && f.active !== false)
			.map((f) => String(f.label || '').trim().toLowerCase())
	);
	const takenIds = new Set(existingFields.map((f) => f?.id).filter(Boolean));
	const byId = new Map(existingFields.filter((f) => f?.id).map((f) => [f.id, f]));

	const toAdd = [];
	const skipped = [];
	const reided = [];

	for (const rawField of template?.fields || []) {
		if (!rawField || !rawField.label) continue;
		const normLabel = String(rawField.label).trim().toLowerCase();

		if (liveLabels.has(normLabel)) {
			skipped.push({ label: rawField.label, reason: 'Already exists' });
			continue;
		}

		let fieldCopy = JSON.parse(JSON.stringify(rawField));
		fieldCopy.active = true;

		if (takenIds.has(fieldCopy.id)) {
			const existing = byId.get(fieldCopy.id);
			if (existing && existing.active !== false) {
				skipped.push({
					label: rawField.label,
					reason: `ID already used by "${existing.label}"`
				});
				continue;
			}
			const freeId = deriveFreeFieldId(fieldCopy.id, takenIds);
			reided.push({ label: rawField.label, oldId: fieldCopy.id, newId: freeId });
			fieldCopy.id = freeId;
		}

		toAdd.push(fieldCopy);
		liveLabels.add(normLabel);
		takenIds.add(fieldCopy.id);
	}

	return { toAdd, skipped, reided };
}

/**
 * Apply a template additively to a collection config.
 * Never mutates the input `collectionConfig`.
 *
 * @param {object} template
 * @param {object} collectionConfig
 * @returns {{ changed: boolean, config: object, addedCount: number, skippedCount: number }}
 */
export function applyTemplateToCollectionConfig(template, collectionConfig) {
	const plan = planTemplateApply(template, collectionConfig);
	if (plan.toAdd.length === 0) {
		return {
			changed: false,
			config: collectionConfig,
			addedCount: 0,
			skippedCount: plan.skipped.length
		};
	}

	const nextConfig = JSON.parse(JSON.stringify(collectionConfig || {}));
	if (!Array.isArray(nextConfig.fields)) nextConfig.fields = [];
	nextConfig.fields.push(...plan.toAdd);

	return {
		changed: true,
		config: nextConfig,
		addedCount: plan.toAdd.length,
		skippedCount: plan.skipped.length
	};
}
