/**
 * Video URL parser and normalizer.
 * Supports YouTube (watch, youtu.be, shorts, live, embed), Vimeo, and generic URLs.
 */

const TRACKING_PARAMS = new Set([
	'si',
	'pp',
	'feature',
	'ab_channel',
	'ref',
	'fbclid',
	'gclid',
	'igshid'
]);

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d{5,12}$/;

/**
 * Clean tracking parameters from a URL instance in place.
 * @param {URL} url
 */
function stripTrackingParams(url) {
	for (const key of [...url.searchParams.keys()]) {
		const lower = key.toLowerCase();
		if (TRACKING_PARAMS.has(lower) || lower.startsWith('utm_')) {
			url.searchParams.delete(key);
		}
	}
}

/**
 * Parse a YouTube video ID from a URL object, or return null.
 * @param {URL} url
 * @returns {string|null}
 */
export function extractYouTubeId(url) {
	const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
	let candidate = null;

	if (host === 'youtu.be') {
		candidate = url.pathname.split('/').filter(Boolean)[0] || null;
	} else if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'music.youtube.com') {
		const parts = url.pathname.split('/').filter(Boolean);
		if (parts[0] === 'watch') {
			candidate = url.searchParams.get('v');
		} else if (parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'embed' || parts[0] === 'v') {
			candidate = parts[1] || null;
		} else if (url.searchParams.has('v')) {
			candidate = url.searchParams.get('v');
		}
	}

	if (candidate && YOUTUBE_ID_RE.test(candidate)) {
		return candidate;
	}
	return null;
}

/**
 * Parse a Vimeo video ID from a URL object, or return null.
 * @param {URL} url
 * @returns {string|null}
 */
export function extractVimeoId(url) {
	const host = url.hostname.toLowerCase().replace(/^www\./, '');
	if (host !== 'vimeo.com' && host !== 'player.vimeo.com') return null;

	const parts = url.pathname.split('/').filter(Boolean);
	for (let i = parts.length - 1; i >= 0; i--) {
		if (VIMEO_ID_RE.test(parts[i])) {
			return parts[i];
		}
	}
	return null;
}

/**
 * Extract the first URL from a string if present.
 * @param {string} raw
 * @returns {string|null}
 */
export function extractRawUrl(raw) {
	if (!raw || typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!trimmed) return null;

	const match = trimmed.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/i);
	if (match) return match[0];

	// Support bare domain input like "youtu.be/abc..." or "youtube.com/watch?v=..."
	if (/^(?:www\.|m\.)?(?:youtube\.com|youtu\.be|vimeo\.com)\//i.test(trimmed)) {
		return `https://${trimmed}`;
	}
	return null;
}

/**
 * Parse and normalize a video URL string.
 * Returns null if the input is not a valid http(s) URL.
 *
 * @param {string} rawInput
 * @returns {{
 *   provider: 'youtube' | 'vimeo' | 'generic',
 *   videoId: string | null,
 *   originalUrl: string,
 *   normalizedUrl: string,
 *   isShort: boolean
 * } | null}
 */
export function parseVideoUrl(rawInput) {
	const extracted = extractRawUrl(rawInput);
	if (!extracted) return null;

	let url;
	try {
		url = new URL(extracted);
	} catch {
		return null;
	}

	if (url.protocol !== 'http:' && url.protocol !== 'https:') {
		return null;
	}

	const ytId = extractYouTubeId(url);
	if (ytId) {
		const isShort = url.pathname.toLowerCase().startsWith('/shorts/');
		return {
			provider: 'youtube',
			videoId: ytId,
			originalUrl: extracted,
			normalizedUrl: `https://youtu.be/${ytId}`,
			isShort
		};
	}

	const vimeoId = extractVimeoId(url);
	if (vimeoId) {
		return {
			provider: 'vimeo',
			videoId: vimeoId,
			originalUrl: extracted,
			normalizedUrl: `https://vimeo.com/${vimeoId}`,
			isShort: false
		};
	}

	stripTrackingParams(url);
	return {
		provider: 'generic',
		videoId: null,
		originalUrl: extracted,
		normalizedUrl: url.toString(),
		isShort: false
	};
}

/**
 * Check if a string looks like a bare video URL (useful to decide whether to replace a title).
 * @param {string|null|undefined} text
 * @returns {boolean}
 */
export function isUrlLike(text) {
	if (!text || typeof text !== 'string') return false;
	const trimmed = text.trim();
	return /^https?:\/\/\S+$/i.test(trimmed) || /^(?:www\.|m\.)?(?:youtube\.com|youtu\.be|vimeo\.com)\/\S+$/i.test(trimmed);
}
