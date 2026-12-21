/**
 * Pure, history-safe synchronization engine for Property Sync.
 *
 * Key guarantees:
 * - Never mutates input collection configs (clones only when changes are applied).
 * - Zero-clone status inspection via inspectCollectionField() for fast UI renders.
 * - Preserves existing local choice IDs whenever matched by ID or case-insensitive label
 *   so existing records never lose their selected values.
 * - Archives removed/deactivated choices (active: false) instead of deleting them,
 *   preserving historical record values.
 * - Optionally updates view query strings when a choice label or field label is renamed.
 */

import { BUILTIN_FIELD_IDS, normalizeChoice } from './schema.js';

/**
 * Find the matching ACTIVE field index inside a collection config for a Global Property.
 * Matches by fieldId first, then falls back to case-insensitive label + same type.
 * Archived fields (active === false) are never matched so deleted fields are not resurrected.
 *
 * @param {object[]} fields
 * @param {object} globalProp
 * @returns {number}
 */
export function findMatchingFieldIndex(fields, globalProp) {
	if (!Array.isArray(fields) || !globalProp) return -1;

	const byId = fields.findIndex(
		(f) => f && f.active !== false && !BUILTIN_FIELD_IDS.has(f.id) && f.id === globalProp.fieldId
	);
	if (byId !== -1) return byId;

	const targetLabel = String(globalProp.label || '').trim().toLowerCase();
	return fields.findIndex(
		(f) =>
			f &&
			f.active !== false &&
			!BUILTIN_FIELD_IDS.has(f.id) &&
			f.type === globalProp.type &&
			String(f.label || '').trim().toLowerCase() === targetLabel
	);
}

const ID_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Derive a deterministic free field ID when `preferredId` is already occupied
 * by an archived/unrelated field in the target collection.
 *
 * @param {string} preferredId
 * @param {Set<string>} takenIds
 * @returns {string}
 */
export function deriveFreeFieldId(preferredId, takenIds) {
	const base = String(preferredId || '').trim();
	if (!takenIds.has(base)) return base;
	if (base.length >= 2) {
		for (const c of ID_ALPHABET) {
			const cand = base.slice(0, -1) + c;
			if (!takenIds.has(cand)) return cand;
		}
		for (const c1 of ID_ALPHABET) {
			for (const c2 of ID_ALPHABET) {
				const cand = base.slice(0, -2) + c1 + c2;
				if (!takenIds.has(cand)) return cand;
			}
		}
	}
	let suffix = 1;
	while (takenIds.has(`${base}_${suffix}`)) suffix++;
	return `${base}_${suffix}`;
}

/**
 * Escape special regex characters in a literal string.
 * @param {string} str
 */
function escapeRegex(str) {
	return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Compute updated query string for a single view without mutating it.
 */
function computeNextViewQuery(query, colName, oldFieldLabel, newFieldLabel, renamedChoices) {
	if (typeof query !== 'string' || !query.trim()) return query;
	let nextQuery = query;

	const fieldLabelChanged = oldFieldLabel && newFieldLabel && oldFieldLabel !== newFieldLabel;
	if (fieldLabelChanged && colName) {
		const fieldPattern = new RegExp(
			`@${escapeRegex(colName)}\\.${escapeRegex(oldFieldLabel)}\\b`,
			'g'
		);
		nextQuery = nextQuery.replace(fieldPattern, `@${colName}.${newFieldLabel}`);
	}

	const activeFieldLabel = newFieldLabel || oldFieldLabel;
	if (activeFieldLabel && renamedChoices.length > 0) {
		const hasFieldRef =
			nextQuery.includes(`.${activeFieldLabel}`) ||
			(oldFieldLabel && nextQuery.includes(`.${oldFieldLabel}`));
		if (hasFieldRef) {
			for (const { oldLabel, newLabel } of renamedChoices) {
				if (!oldLabel || !newLabel || oldLabel === newLabel) continue;
				const quotedOld = `"${oldLabel}"`;
				const quotedNew = `"${newLabel}"`;
				if (nextQuery.includes(quotedOld)) {
					nextQuery = nextQuery.split(quotedOld).join(quotedNew);
				}
			}
		}
	}

	return nextQuery;
}

/**
 * Reconcile a collection field's choices array against a Global Property's choices
 * while preserving local IDs and archiving (never hard-deleting) unmatched local choices.
 */
function reconcileChoices(existingChoices, globalChoices) {
	const localList = Array.isArray(existingChoices) ? existingChoices : [];
	const byId = new Map();
	const byLowerLabel = new Map();

	for (const c of localList) {
		if (!c || !c.id) continue;
		byId.set(c.id, c);
		const lower = String(c.label || '').trim().toLowerCase();
		if (lower && !byLowerLabel.has(lower)) {
			byLowerLabel.set(lower, c);
		}
	}

	const matchedLocalIds = new Set();
	const nextChoices = [];
	const renamedChoices = [];
	let added = 0;
	let updated = 0;
	let archived = 0;

	for (const rawGlobal of globalChoices || []) {
		const g = normalizeChoice(rawGlobal);
		let local = byId.get(g.id);
		if (!local) {
			const byLabel = byLowerLabel.get(g.label.trim().toLowerCase());
			if (byLabel && !matchedLocalIds.has(byLabel.id)) {
				local = byLabel;
			}
		}

		if (local) {
			matchedLocalIds.add(local.id);
			const nextChoice = {
				id: local.id,
				label: g.label,
				color: g.color,
				icon: g.icon,
				active: g.active
			};
			if (
				local.label !== nextChoice.label ||
				String(local.color || '') !== nextChoice.color ||
				String(local.icon || '') !== nextChoice.icon ||
				(local.active !== false) !== nextChoice.active
			) {
				updated++;
				if (local.label && local.label !== nextChoice.label) {
					renamedChoices.push({ oldLabel: local.label, newLabel: nextChoice.label });
				}
			}
			nextChoices.push(nextChoice);
		} else {
			added++;
			nextChoices.push({
				id: g.id,
				label: g.label,
				color: g.color,
				icon: g.icon,
				active: g.active
			});
		}
	}

	for (const local of localList) {
		if (!local || !local.id || matchedLocalIds.has(local.id)) continue;
		const wasActive = local.active !== false;
		if (wasActive) archived++;
		nextChoices.push({
			...local,
			active: false
		});
	}

	return {
		choices: nextChoices,
		added,
		updated,
		archived,
		renamedChoices
	};
}

function choicesEqual(a, b) {
	if (!Array.isArray(a) || !Array.isArray(b)) return a === b;
	if (a.length !== b.length) return false;
	for (let i = 0; i < a.length; i++) {
		const x = a[i];
		const y = b[i];
		if (
			x.id !== y.id ||
			x.label !== y.label ||
			String(x.color || '') !== String(y.color || '') ||
			String(x.icon || '') !== String(y.icon || '') ||
			(x.active !== false) !== (y.active !== false)
		) {
			return false;
		}
	}
	return true;
}

/**
 * Lightweight, zero-clone inspection of whether a collection config is in sync
 * with a Global Property.
 *
 * @param {object} collectionConfig
 * @param {object} globalProp
 * @param {{ addIfMissing?: boolean }} [options]
 */
export function inspectCollectionField(
	collectionConfig,
	globalProp,
	{ addIfMissing = true } = {}
) {
	const fields = Array.isArray(collectionConfig?.fields) ? collectionConfig.fields : [];
	const idx = findMatchingFieldIndex(fields, globalProp);

	const summary = {
		addedField: false,
		updatedField: false,
		choicesAdded: 0,
		choicesUpdated: 0,
		choicesArchived: 0,
		viewsUpdated: 0
	};

	if (idx === -1) {
		if (addIfMissing) {
			summary.addedField = true;
			if (globalProp.type === 'choice') {
				summary.choicesAdded = (globalProp.choices || []).length;
			}
		}
		return {
			idx: -1,
			changed: Boolean(addIfMissing),
			status: 'missing_field',
			nextField: null,
			renamedChoices: [],
			oldLabel: '',
			summary
		};
	}

	const existing = fields[idx];
	const oldLabel = existing.label;
	const nextField = { ...existing };

	nextField.label = globalProp.label;
	nextField.icon = globalProp.icon;
	nextField.many = Boolean(globalProp.many);
	nextField.active = true;

	if (globalProp.type === 'record') {
		if (globalProp.filterColGuid) nextField.filter_colguid = globalProp.filterColGuid;
		else delete nextField.filter_colguid;
	}
	if (globalProp.type === 'number') {
		if (globalProp.numberFormat) nextField.number_format = globalProp.numberFormat;
		else delete nextField.number_format;
	}

	let renamedChoices = [];
	let choicesDiffer = false;
	if (globalProp.type === 'choice' && existing.type === 'choice') {
		const rec = reconcileChoices(existing.choices, globalProp.choices);
		nextField.choices = rec.choices;
		summary.choicesAdded = rec.added;
		summary.choicesUpdated = rec.updated;
		summary.choicesArchived = rec.archived;
		renamedChoices = rec.renamedChoices;
		choicesDiffer = !choicesEqual(existing.choices, nextField.choices);
	}

	const fieldChanged =
		existing.label !== nextField.label ||
		String(existing.icon || '') !== String(nextField.icon || '') ||
		Boolean(existing.many) !== Boolean(nextField.many) ||
		(existing.active !== false) !== true ||
		(globalProp.type === 'record' &&
			String(existing.filter_colguid || '') !== String(nextField.filter_colguid || '')) ||
		(globalProp.type === 'number' &&
			String(existing.number_format || '') !== String(nextField.number_format || '')) ||
		choicesDiffer;

	if (fieldChanged) {
		summary.updatedField = true;
	}

	if (globalProp.updateViewQueries !== false && Array.isArray(collectionConfig?.views)) {
		const colName = String(collectionConfig.name || '').trim();
		for (const view of collectionConfig.views) {
			if (!view || typeof view.query !== 'string' || !view.query.trim()) continue;
			const nextQuery = computeNextViewQuery(
				view.query,
				colName,
				oldLabel,
				globalProp.label,
				renamedChoices
			);
			if (nextQuery !== view.query) summary.viewsUpdated++;
		}
	}

	const changed = fieldChanged || summary.viewsUpdated > 0;
	return {
		idx,
		changed,
		status: changed ? 'out_of_sync' : 'synced',
		nextField,
		renamedChoices,
		oldLabel,
		summary
	};
}

/**
 * Apply a single Global Property to a collection's configuration object.
 * Does not mutate `collectionConfig`; clones only when changes are actually needed.
 */
export function applyGlobalPropertyToCollectionConfig(
	collectionConfig,
	globalProp,
	{ addIfMissing = true } = {}
) {
	const inspection = inspectCollectionField(collectionConfig, globalProp, { addIfMissing });

	if (!inspection.changed) {
		return {
			changed: false,
			status: inspection.status,
			config: collectionConfig,
			summary: inspection.summary
		};
	}

	const nextConfig = JSON.parse(JSON.stringify(collectionConfig || {}));
	if (!Array.isArray(nextConfig.fields)) nextConfig.fields = [];

	if (inspection.idx === -1) {
		const takenIds = new Set(nextConfig.fields.map((f) => f?.id).filter(Boolean));
		const safeFieldId = deriveFreeFieldId(globalProp.fieldId, takenIds);
		const newField = {
			id: safeFieldId,
			label: globalProp.label,
			type: globalProp.type,
			icon: globalProp.icon,
			active: true,
			many: Boolean(globalProp.many),
			read_only: false
		};
		if (globalProp.type === 'choice') {
			newField.choices = (globalProp.choices || []).map((c) => normalizeChoice(c));
		}
		if (globalProp.type === 'record' && globalProp.filterColGuid) {
			newField.filter_colguid = globalProp.filterColGuid;
		}
		if (globalProp.type === 'number' && globalProp.numberFormat) {
			newField.number_format = globalProp.numberFormat;
		}
		nextConfig.fields.push(newField);
		return {
			changed: true,
			status: 'missing_field',
			config: nextConfig,
			summary: inspection.summary
		};
	}

	if (inspection.summary.updatedField && inspection.nextField) {
		nextConfig.fields[inspection.idx] = inspection.nextField;
	}

	if (inspection.summary.viewsUpdated > 0 && Array.isArray(nextConfig.views)) {
		const colName = String(nextConfig.name || '').trim();
		for (const view of nextConfig.views) {
			if (!view || typeof view.query !== 'string' || !view.query.trim()) continue;
			view.query = computeNextViewQuery(
				view.query,
				colName,
				inspection.oldLabel,
				globalProp.label,
				inspection.renamedChoices
			);
		}
	}

	return {
		changed: true,
		status: 'out_of_sync',
		config: nextConfig,
		summary: inspection.summary
	};
}

/**
 * Inspect the sync status of a single Global Property across all collections in the workspace
 * without cloning collection configs.
 *
 * @param {Array<{guid: string, name: string, config: object}>} collections
 * @param {object} globalProp
 * @returns {Map<string, {status: 'synced' | 'out_of_sync' | 'missing_field', changed: boolean, summary: object}>}
 */
export function inspectPropertySyncStatus(collections, globalProp) {
	const map = new Map();
	for (const col of collections || []) {
		const res = inspectCollectionField(col.config, globalProp, { addIfMissing: true });
		map.set(col.guid, {
			status: res.status,
			changed: res.changed,
			summary: res.summary
		});
	}
	return map;
}

/**
 * Compute a batched sync plan across one or more Global Properties so each modified collection
 * is saved at most once per sync operation.
 */
export function buildBatchedSyncPlan(collections, globalProps) {
	const colByGuid = new Map((collections || []).map((c) => [c.guid, c]));
	const workingConfigs = new Map();
	const appliedByCol = new Map();

	for (const prop of globalProps || []) {
		if (!prop || prop.archived) continue;
		for (const colGuid of prop.collections || []) {
			const col = colByGuid.get(colGuid);
			if (!col) continue;

			const currentConfig = workingConfigs.get(colGuid) || col.config;
			const res = applyGlobalPropertyToCollectionConfig(currentConfig, prop, {
				addIfMissing: true
			});
			if (res.changed) {
				workingConfigs.set(colGuid, res.config);
				if (!appliedByCol.has(colGuid)) appliedByCol.set(colGuid, []);
				appliedByCol.get(colGuid).push(prop.label);
			}
		}
	}

	const plan = [];
	for (const [guid, nextConfig] of workingConfigs.entries()) {
		const col = colByGuid.get(guid);
		plan.push({
			guid,
			name: col?.name || nextConfig.name || guid,
			nextConfig,
			appliedProps: appliedByCol.get(guid) || []
		});
	}
	return plan;
}

/**
 * Format a sync summary object into a concise human-readable preview string.
 *
 * @param {object} summary
 * @returns {string}
 */
export function formatSyncSummary(summary) {
	if (!summary) return '';
	if (summary.addedField) {
		return summary.choicesAdded > 0
			? `Add field (${summary.choicesAdded} ${summary.choicesAdded === 1 ? 'option' : 'options'})`
			: 'Add field';
	}
	const parts = [];
	if (summary.choicesAdded > 0) {
		parts.push(`+${summary.choicesAdded} ${summary.choicesAdded === 1 ? 'option' : 'options'}`);
	}
	if (summary.choicesUpdated > 0) {
		parts.push(`${summary.choicesUpdated} updated`);
	}
	if (summary.choicesArchived > 0) {
		parts.push(`${summary.choicesArchived} archived`);
	}
	if (summary.viewsUpdated > 0) {
		parts.push(`${summary.viewsUpdated} ${summary.viewsUpdated === 1 ? 'view' : 'views'}`);
	}
	if (parts.length === 0 && summary.updatedField) {
		parts.push('Settings / order updated');
	}
	return parts.join(' · ');
}

/**
 * Pull a property's latest definition (label, icon, many, choices, type options)
 * from a source collection into a Global Property without mutating inputs.
 *
 * @param {object} globalProp
 * @param {object} collectionConfig
 * @returns {{found: boolean, nextProp: object}}
 */
export function pullFromCollectionField(globalProp, collectionConfig) {
	const fields = Array.isArray(collectionConfig?.fields) ? collectionConfig.fields : [];
	const idx = findMatchingFieldIndex(fields, globalProp);
	if (idx === -1) {
		return { found: false, nextProp: globalProp };
	}

	const src = fields[idx];
	const nextProp = {
		...globalProp,
		label: String(src.label || globalProp.label).trim() || globalProp.label,
		icon: String(src.icon || '').trim() || globalProp.icon,
		many: Boolean(src.many)
	};

	if (globalProp.type === 'record') {
		nextProp.filterColGuid = String(src.filter_colguid || '').trim();
	}
	if (globalProp.type === 'number') {
		nextProp.numberFormat = String(src.number_format || '').trim();
	}
	if (globalProp.type === 'choice' && src.type === 'choice') {
		const pulled = (Array.isArray(src.choices) ? src.choices : []).map(normalizeChoice);
		const seenIds = new Set(pulled.map((c) => c.id));
		const seenLabels = new Set(pulled.map((c) => c.label.trim().toLowerCase()));
		// Keep any previously archived global choices not present in source
		for (const prev of globalProp.choices || []) {
			if (prev.active !== false) continue;
			if (seenIds.has(prev.id) || seenLabels.has(prev.label.trim().toLowerCase())) continue;
			pulled.push(normalizeChoice(prev));
		}
		nextProp.choices = pulled;
	}

	return { found: true, nextProp };
}
