/**
 * Orchestrates video record enrichment:
 *   Link -> metadata -> Banner (offline-first Blob) + Author (Humans) + Status
 */

import { parseVideoUrl } from './url-parser.js';
import { fetchVideoMetadata } from './metadata.js';
import { applyBestBanner } from './thumbnail.js';
import { normalizeAuthorKey, findMatchingHuman } from './author-matcher.js';

const DISMISSED_AUTHORS_KEY = 'thymer.videos.dismissedAuthors.v1';

/**
 * Load normalized author keys that the user explicitly declined to create in Humans.
 * @returns {Set<string>}
 */
function loadDismissedAuthors() {
	try {
		if (typeof localStorage === 'undefined') return new Set();
		const raw = localStorage.getItem(DISMISSED_AUTHORS_KEY);
		if (!raw) return new Set();
		const parsed = JSON.parse(raw);
		return new Set(Array.isArray(parsed) ? parsed : []);
	} catch {
		return new Set();
	}
}

/**
 * Persist a declined author key so the suggestion toaster won't reappear for this author.
 * @param {string} authorName
 */
export function rememberDismissedAuthor(authorName) {
	const key = normalizeAuthorKey(authorName);
	if (!key) return;
	try {
		if (typeof localStorage === 'undefined') return;
		const set = loadDismissedAuthors();
		set.add(key);
		localStorage.setItem(DISMISSED_AUTHORS_KEY, JSON.stringify([...set]));
	} catch {
		// Ignore storage quota/availability errors
	}
}

/**
 * Check whether the user previously declined creating this author in Humans.
 * @param {string} authorName
 * @returns {boolean}
 */
export function isAuthorDismissed(authorName) {
	const key = normalizeAuthorKey(authorName);
	if (!key) return false;
	return loadDismissedAuthors().has(key);
}

/**
 * Look up a property on a record by name, falling back to case-insensitive matching
 * so minor naming differences in an existing collection still work.
 *
 * @param {any} record
 * @param {string} fieldName
 * @returns {any|null}
 */
export function findProperty(record, fieldName) {
	if (!record || !fieldName) return null;
	const direct = record.prop?.(fieldName);
	if (direct) return direct;

	const target = fieldName.trim().toLowerCase();
	const all = record.getAllProperties?.() || [];
	return all.find((p) => p?.name?.trim().toLowerCase() === target) || null;
}

/**
 * Set default status on a record if the Status property is currently empty.
 * @param {any} record
 * @param {{fields: {status: string}, defaultStatus?: string}} config
 * @returns {boolean}
 */
export function applyDefaultStatus(record, config) {
	if (!record || !config.defaultStatus) return false;
	const statusProp = findProperty(record, config.fields.status);
	if (!statusProp) return false;
	if (statusProp.choice?.()) return false;
	return Boolean(statusProp.setChoice?.(config.defaultStatus));
}

/**
 * Link a Human record GUID into the video's Author property.
 * @param {any} authorProp
 * @param {string} humanGuid
 * @returns {boolean}
 */
function linkAuthorGuid(authorProp, humanGuid) {
	if (!authorProp || !humanGuid) return false;
	const existing = authorProp.linkedRecords?.() || [];
	if (existing.some((r) => r.guid === humanGuid)) return false;

	if (authorProp.isMultiValue?.()) {
		authorProp.addValue?.(humanGuid);
	} else {
		authorProp.set?.(humanGuid);
	}
	return true;
}

/**
 * Suggest creating a missing Human record via a Thymer toaster.
 * @param {{ui: any, authorName: string, humanCollection: any, authorProp: any}} ctx
 */
function suggestCreateHuman({ ui, authorName, humanCollection, authorProp }) {
	if (!ui || typeof ui.addToaster !== 'function' || !authorName || !humanCollection) return;

	const toaster = ui.addToaster({
		title: `Author "${authorName}" not found`,
		message: `Create a new record in ${humanCollection.getName()} and link it to this video?`,
		dismissible: true,
		autoDestroyTime: 15000,
		primaryLabel: 'Create in Humans',
		cancelLabel: 'Dismiss',
		onPrimary: () => {
			try {
				const newGuid = humanCollection.createRecord(authorName);
				if (newGuid && authorProp) {
					linkAuthorGuid(authorProp, newGuid);
					ui.addToaster({
						title: 'Author created',
						message: `Created "${authorName}" and linked it to this video.`,
						dismissible: true,
						autoDestroyTime: 4000
					});
				}
			} catch (err) {
				ui.addToaster({
					title: 'Failed to create author',
					message: err?.message || String(err),
					dismissible: true,
					autoDestroyTime: 6000
				});
			}
			toaster?.destroy?.();
		},
		onCancel: () => {
			rememberDismissedAuthor(authorName);
			toaster?.destroy?.();
		}
	});
}

/**
 * Enrich an existing video record from a raw URL.
 *
 * @param {{
 *   data: any,
 *   ui: any,
 *   record: any,
 *   rawUrl: string,
 *   config: any,
 *   updateTitle?: boolean
 * }} ctx
 * @returns {Promise<{
 *   ok: boolean,
 *   normalizedUrl?: string,
 *   title?: string | null,
 *   bannerMode?: string,
 *   authorLinked?: string | null,
 *   authorMissing?: string | null
 * }>}
 */
export async function enrichVideoRecord({ data, ui, record, rawUrl, config, updateTitle = false }) {
	const parsed = parseVideoUrl(rawUrl);
	if (!parsed || !record) return { ok: false };

	const statusProp = findProperty(record, config.fields.status);
	const authorProp = findProperty(record, config.fields.author);
	const linkProp = findProperty(record, config.fields.link);

	// Normalize & persist link (short https://youtu.be/<ID> format for YouTube)
	if (linkProp && linkProp.text?.() !== parsed.normalizedUrl) {
		linkProp.set?.(parsed.normalizedUrl);
	}

	// Default status (only if empty)
	if (statusProp && !statusProp.choice?.() && config.defaultStatus) {
		statusProp.setChoice?.(config.defaultStatus);
	}

	// Fetch metadata (no API key needed)
	const metadata = await fetchVideoMetadata(parsed);

	// Update record title when requested (e.g. "Update Current Video")
	if (updateTitle && metadata.title) {
		const titleProp = findProperty(record, 'Title') || record.prop?.('title');
		if (titleProp && titleProp.text?.() !== metadata.title) {
			titleProp.set?.(metadata.title);
		}
	}

	// Apply highest-resolution thumbnail banner (offline-first Blob with imgUrl fallback)
	const banner = await applyBestBanner({
		data,
		record,
		parsed,
		metadata,
		config
	});

	// Match Author in Humans collection (or suggest creating one, unless previously declined)
	let authorLinked = null;
	let authorMissing = null;
	if (authorProp && metadata.authorName) {
		const { collection: humanCol, record: matchedHuman } = await findMatchingHuman(
			data,
			config.humanCollectionName,
			{ authorName: metadata.authorName, authorUrl: metadata.authorUrl }
		);

		if (matchedHuman) {
			if (linkAuthorGuid(authorProp, matchedHuman.guid)) {
				authorLinked = matchedHuman.name;
			}
		} else if (humanCol && !isAuthorDismissed(metadata.authorName)) {
			authorMissing = metadata.authorName;
			suggestCreateHuman({
				ui,
				authorName: metadata.authorName,
				humanCollection: humanCol,
				authorProp
			});
		}
	}

	return {
		ok: true,
		normalizedUrl: parsed.normalizedUrl,
		title: metadata.title,
		bannerMode: banner.mode,
		authorLinked,
		authorMissing
	};
}
