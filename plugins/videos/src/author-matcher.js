/**
 * Matches video authors/channels against existing records in the Human collection.
 */

/**
 * Normalize a name or handle for forgiving case/accent-insensitive comparison.
 * @param {string|null|undefined} value
 * @returns {string}
 */
export function normalizeAuthorKey(value) {
	if (!value || typeof value !== 'string') return '';
	return value
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/^@/, '')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

/**
 * Extract a handle (e.g. "@fireship") from a channel URL if present.
 * @param {string|null|undefined} authorUrl
 * @returns {string|null}
 */
export function extractAuthorHandle(authorUrl) {
	if (!authorUrl || typeof authorUrl !== 'string') return null;
	try {
		const url = new URL(authorUrl);
		const parts = url.pathname.split('/').filter(Boolean);
		const atPart = parts.find((p) => p.startsWith('@'));
		if (atPart) return atPart;
		if (parts[0] === 'c' || parts[0] === 'user' || parts[0] === 'channel') {
			return parts[1] || null;
		}
		if (parts.length === 1) return parts[0];
	} catch {
		return null;
	}
	return null;
}

/**
 * Find the Human collection in the workspace by configured name (case-insensitive).
 * @param {any} dataApi
 * @param {string} collectionName
 * @returns {Promise<any|null>}
 */
export async function findHumanCollection(dataApi, collectionName = 'Human') {
	if (!dataApi || typeof dataApi.getAllCollections !== 'function') return null;
	const collections = await dataApi.getAllCollections();
	const target = normalizeAuthorKey(collectionName);
	if (!target) return null;

	// Exact normalized match first
	let match = collections.find((col) => normalizeAuthorKey(col.getName?.()) === target);
	if (match) return match;

	// Tolerate singular/plural difference (Human <-> Humans)
	const altTarget = target.endsWith('s') ? target.slice(0, -1) : `${target}s`;
	match = collections.find((col) => normalizeAuthorKey(col.getName?.()) === altTarget);
	return match || null;
}

/**
 * Match a video's author against a list of Human record descriptors.
 * Pure helper so it can be unit tested directly.
 *
 * @param {{authorName?: string|null, authorUrl?: string|null}} author
 * @param {Array<{guid: string, name: string, texts?: string[]}>} candidates
 * @returns {{guid: string, name: string} | null}
 */
export function matchAuthorCandidate(author, candidates) {
	if (!author || !Array.isArray(candidates) || candidates.length === 0) return null;

	const targetName = normalizeAuthorKey(author.authorName);
	const handle = extractAuthorHandle(author.authorUrl);
	const targetHandle = normalizeAuthorKey(handle);
	const targetUrl = author.authorUrl ? author.authorUrl.toLowerCase().replace(/\/+$/, '') : '';

	if (!targetName && !targetHandle && !targetUrl) return null;

	// 1. Exact normalized match on record name
	if (targetName) {
		const exact = candidates.find((c) => normalizeAuthorKey(c.name) === targetName);
		if (exact) return { guid: exact.guid, name: exact.name };
	}

	// 2. Match against any auxiliary URL/text properties (channel URL or handle)
	if (targetUrl || targetHandle) {
		for (const c of candidates) {
			const texts = Array.isArray(c.texts) ? c.texts : [];
			for (const raw of texts) {
				if (!raw || typeof raw !== 'string') continue;
				const lower = raw.toLowerCase().replace(/\/+$/, '');
				if (targetUrl && lower.includes(targetUrl)) {
					return { guid: c.guid, name: c.name };
				}
				if (targetHandle && normalizeAuthorKey(raw) === targetHandle) {
					return { guid: c.guid, name: c.name };
				}
			}
		}
	}

	// 3. Handle matching record name
	if (targetHandle) {
		const handleMatch = candidates.find((c) => normalizeAuthorKey(c.name) === targetHandle);
		if (handleMatch) return { guid: handleMatch.guid, name: handleMatch.name };
	}

	return null;
}

/**
 * Find an existing Human record matching the given video author metadata.
 * @param {any} dataApi
 * @param {string} collectionName
 * @param {{authorName?: string|null, authorUrl?: string|null}} author
 * @returns {Promise<{collection: any|null, record: {guid: string, name: string}|null}>}
 */
export async function findMatchingHuman(dataApi, collectionName, author) {
	const collection = await findHumanCollection(dataApi, collectionName);
	if (!collection) return { collection: null, record: null };

	const records = await collection.getAllRecords();
	const targetName = normalizeAuthorKey(author?.authorName);

	// Fast path: exact normalized match on record name without reading all properties
	if (targetName) {
		const exact = records.find((rec) => normalizeAuthorKey(rec.getName?.() || '') === targetName);
		if (exact) {
			return {
				collection,
				record: { guid: exact.guid, name: exact.getName?.() || '' }
			};
		}
	}

	// Slow path: inspect auxiliary URL/text properties lazily and short-circuit on first match
	const handle = extractAuthorHandle(author?.authorUrl);
	const targetHandle = normalizeAuthorKey(handle);
	const targetUrl = author?.authorUrl ? author.authorUrl.toLowerCase().replace(/\/+$/, '') : '';

	if (targetUrl || targetHandle) {
		for (const rec of records) {
			try {
				const props = rec.getAllProperties?.() || [];
				for (const prop of props) {
					const vals = prop.texts?.() || [];
					for (const raw of vals) {
						if (!raw || typeof raw !== 'string') continue;
						const trimmed = raw.trim();
						if (!trimmed) continue;
						const lower = trimmed.toLowerCase().replace(/\/+$/, '');
						if (targetUrl && lower.includes(targetUrl)) {
							return { collection, record: { guid: rec.guid, name: rec.getName?.() || '' } };
						}
						if (targetHandle && normalizeAuthorKey(trimmed) === targetHandle) {
							return { collection, record: { guid: rec.guid, name: rec.getName?.() || '' } };
						}
					}
				}
			} catch {
				// Ignore property read errors on individual records
			}
		}
	}

	// Fallback: handle matching record name
	if (targetHandle) {
		const handleMatch = records.find((rec) => normalizeAuthorKey(rec.getName?.() || '') === targetHandle);
		if (handleMatch) {
			return {
				collection,
				record: { guid: handleMatch.guid, name: handleMatch.getName?.() || '' }
			};
		}
	}

	return { collection, record: null };
}
