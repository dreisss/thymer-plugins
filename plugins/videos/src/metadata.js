/**
 * Zero-config video metadata fetcher (no API key required).
 * Uses CORS-friendly oEmbed endpoints: noembed.com, YouTube oEmbed, Vimeo oEmbed.
 */

const FETCH_TIMEOUT_MS = 10000;

/**
 * Fetch JSON with a timeout.
 * @param {string} url
 * @param {number} [timeoutMs]
 * @returns {Promise<any>}
 */
async function fetchJson(url, timeoutMs = FETCH_TIMEOUT_MS) {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);
	try {
		const res = await fetch(url, { signal: controller.signal });
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		return await res.json();
	} finally {
		clearTimeout(timer);
	}
}

/**
 * Build candidate oEmbed URLs for a parsed video URL.
 * @param {{provider: string, normalizedUrl: string}} parsed
 * @returns {string[]}
 */
export function getMetadataEndpoints(parsed) {
	const encoded = encodeURIComponent(parsed.normalizedUrl);
	if (parsed.provider === 'youtube') {
		return [
			`https://noembed.com/embed?url=${encoded}`,
			`https://www.youtube.com/oembed?url=${encoded}&format=json`
		];
	}
	if (parsed.provider === 'vimeo') {
		return [
			`https://vimeo.com/api/oembed.json?url=${encoded}`,
			`https://noembed.com/embed?url=${encoded}`
		];
	}
	return [`https://noembed.com/embed?url=${encoded}`];
}

/**
 * Normalize an oEmbed payload into a consistent metadata object.
 * @param {any} data
 * @param {{provider: string, videoId: string|null, normalizedUrl: string}} parsed
 * @returns {{
 *   title: string | null,
 *   authorName: string | null,
 *   authorUrl: string | null,
 *   thumbnailUrl: string | null,
 *   providerName: string | null
 * } | null}
 */
function normalizeOEmbed(data, parsed) {
	if (!data || typeof data !== 'object' || data.error) return null;

	let thumbnailUrl = typeof data.thumbnail_url === 'string' ? data.thumbnail_url : null;
	// Vimeo returns sized URLs like _295x166; request the full-size image when possible
	if (parsed.provider === 'vimeo' && thumbnailUrl) {
		thumbnailUrl = thumbnailUrl.replace(/_\d+x\d+(\.[a-z]+)$/i, '$1');
	}

	return {
		title: typeof data.title === 'string' ? data.title.trim() || null : null,
		authorName: typeof data.author_name === 'string' ? data.author_name.trim() || null : null,
		authorUrl: typeof data.author_url === 'string' ? data.author_url.trim() || null : null,
		thumbnailUrl,
		providerName: typeof data.provider_name === 'string' ? data.provider_name.trim() || null : parsed.provider
	};
}

/**
 * Fetch metadata for a parsed video URL without any API key.
 * @param {{provider: string, videoId: string|null, normalizedUrl: string}} parsed
 * @returns {Promise<{
 *   title: string | null,
 *   authorName: string | null,
 *   authorUrl: string | null,
 *   thumbnailUrl: string | null,
 *   providerName: string | null
 * }>}
 */
export async function fetchVideoMetadata(parsed) {
	const endpoints = getMetadataEndpoints(parsed);
	for (const endpoint of endpoints) {
		try {
			const data = await fetchJson(endpoint);
			const normalized = normalizeOEmbed(data, parsed);
			if (normalized && (normalized.title || normalized.authorName || normalized.thumbnailUrl)) {
				return normalized;
			}
		} catch {
			// Try next endpoint
		}
	}

	return {
		title: null,
		authorName: null,
		authorUrl: null,
		thumbnailUrl: null,
		providerName: parsed.provider
	};
}
