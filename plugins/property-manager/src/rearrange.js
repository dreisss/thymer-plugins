/**
 * Pure Collection Field Rearrange engine (browser-independent ES module).
 *
 * Reorders user-defined active fields in a collection while keeping system
 * and archived fields anchored at their exact relative positions so no hidden
 * or internal fields are displaced.
 */

import { BUILTIN_FIELD_IDS } from './schema.js';

/**
 * Return the list of user-defined active fields that can be reordered.
 *
 * @param {object} collectionConfig
 * @returns {object[]}
 */
export function getOrderableFields(collectionConfig) {
	const fields = Array.isArray(collectionConfig?.fields) ? collectionConfig.fields : [];
	return fields.filter(
		(f) => f && f.id && f.active !== false && !BUILTIN_FIELD_IDS.has(f.id)
	);
}

/**
 * Produce a new collection config with user-defined fields ordered according to `orderedIds`,
 * preserving system and archived fields anchored to the number of orderable fields that
 * originally preceded them.
 *
 * Never mutates `collectionConfig`.
 *
 * @param {object} collectionConfig
 * @param {string[]} orderedIds
 * @returns {{ changed: boolean, config: object }}
 */
export function reorderCollectionFields(collectionConfig, orderedIds) {
	const liveFields = Array.isArray(collectionConfig?.fields) ? collectionConfig.fields : [];
	const orderable = getOrderableFields(collectionConfig);
	const orderableIds = new Set(orderable.map((f) => f.id));

	const currentOrder = orderable.map((f) => f.id);
	const byId = new Map(orderable.map((f) => [f.id, f]));

	const spine = [];
	const placedInSpine = new Set();
	for (const id of orderedIds || []) {
		if (!byId.has(id) || placedInSpine.has(id)) continue;
		spine.push(byId.get(id));
		placedInSpine.add(id);
	}
	// Append any orderable field missing from orderedIds so nothing is ever lost
	for (const f of orderable) {
		if (!placedInSpine.has(f.id)) {
			spine.push(f);
			placedInSpine.add(f.id);
		}
	}

	const nextOrder = spine.map((f) => f.id);
	const sameOrder =
		currentOrder.length === nextOrder.length &&
		currentOrder.every((id, idx) => id === nextOrder[idx]);
	if (sameOrder) {
		return { changed: false, config: collectionConfig };
	}

	// Anchor every non-orderable field to how many orderable fields preceded it
	const anchored = [];
	let seenOrderable = 0;
	for (const f of liveFields) {
		if (orderableIds.has(f?.id)) {
			seenOrderable++;
		} else {
			anchored.push({ field: f, after: seenOrderable });
		}
	}

	const rebuilt = [];
	let placed = 0;
	const drain = () => {
		while (anchored.length > 0 && anchored[0].after <= placed) {
			rebuilt.push(anchored.shift().field);
		}
	};

	drain();
	for (const f of spine) {
		rebuilt.push(f);
		placed++;
		drain();
	}
	for (const rem of anchored) {
		rebuilt.push(rem.field);
	}

	const nextConfig = JSON.parse(JSON.stringify(collectionConfig));
	nextConfig.fields = JSON.parse(JSON.stringify(rebuilt));
	return { changed: true, config: nextConfig };
}
