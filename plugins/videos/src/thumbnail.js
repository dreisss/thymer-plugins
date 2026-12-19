/**
 * Highest-resolution thumbnail resolver + offline-first WebP compression & Blob upload.
 */

const FETCH_TIMEOUT_MS = 12000;
const YOUTUBE_MIN_VALID_WIDTH = 121; // YouTube placeholder ("not found") is 120x90

/**
 * Build ordered thumbnail URL candidates (highest resolution first).
 * @param {{provider: string, videoId: string|null}} parsed
 * @param {{thumbnailUrl?: string|null}} metadata
 * @returns {string[]}
 */
export function getThumbnailCandidates(parsed, metadata = {}) {
	const urls = [];
	const pushUnique = (u) => {
		if (u && typeof u === 'string' && !urls.includes(u)) urls.push(u);
	};

	if (parsed.provider === 'youtube' && parsed.videoId) {
		const id = parsed.videoId;
		pushUnique(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`);
		pushUnique(`https://i.ytimg.com/vi/${id}/sddefault.jpg`);
		pushUnique(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
		pushUnique(`https://i.ytimg.com/vi/${id}/mqdefault.jpg`);
	}

	if (metadata?.thumbnailUrl) {
		pushUnique(metadata.thumbnailUrl);
	}

	return urls;
}

/**
 * Download an image URL and verify it's a real image (not YouTube's 120x90 placeholder).
 * Returns the decoded ImageBitmap so optimizeImageBlob can reuse it without decoding twice.
 * @param {string} url
 * @param {boolean} rejectTinyPlaceholder
 * @returns {Promise<{blob: Blob, bitmap: ImageBitmap|null, width: number, height: number} | null>}
 */
async function fetchImageBlob(url, rejectTinyPlaceholder) {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
	try {
		const res = await fetch(url, { signal: controller.signal });
		if (!res.ok) return null;

		const contentType = res.headers.get('content-type') || '';
		if (contentType && !contentType.startsWith('image/')) return null;

		const blob = await res.blob();
		if (!blob || blob.size === 0) return null;

		let bitmap = null;
		let width = 0;
		let height = 0;
		if (typeof createImageBitmap === 'function') {
			try {
				bitmap = await createImageBitmap(blob);
				width = bitmap.width;
				height = bitmap.height;
			} catch {
				// Ignore decode check error if browser cannot decode
			}
		}

		if (rejectTinyPlaceholder && width > 0 && width < YOUTUBE_MIN_VALID_WIDTH) {
			bitmap?.close();
			return null;
		}

		return { blob, bitmap, width, height };
	} catch {
		return null;
	} finally {
		clearTimeout(timer);
	}
}

/**
 * Optionally resize & re-encode an image blob to WebP (keeps original if unsupported or larger).
 * Reuses an already-decoded ImageBitmap when provided to avoid double-decoding.
 * @param {Blob} blob
 * @param {ImageBitmap|null} existingBitmap
 * @param {{bannerFormat?: string, bannerQuality?: number, bannerMaxWidth?: number}} options
 * @returns {Promise<{blob: Blob, ext: string, mime: string}>}
 */
async function optimizeImageBlob(blob, existingBitmap, options) {
	const wantsWebp = (options.bannerFormat || 'webp').toLowerCase() === 'webp';
	const quality = typeof options.bannerQuality === 'number' ? Math.min(1, Math.max(0.1, options.bannerQuality)) : 0.8;
	const maxWidth = typeof options.bannerMaxWidth === 'number' && options.bannerMaxWidth > 0 ? options.bannerMaxWidth : 1280;

	const origMime = blob.type || 'image/jpeg';
	const origExt = origMime.includes('png') ? 'png' : origMime.includes('webp') ? 'webp' : 'jpg';

	if (!wantsWebp || typeof document === 'undefined' || (!existingBitmap && typeof createImageBitmap !== 'function')) {
		return { blob, ext: origExt, mime: origMime };
	}

	let ownedBitmap = false;
	let bitmap = existingBitmap;
	try {
		if (!bitmap) {
			bitmap = await createImageBitmap(blob);
			ownedBitmap = true;
		}
		const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
		const targetW = Math.round(bitmap.width * scale);
		const targetH = Math.round(bitmap.height * scale);

		const canvas = document.createElement('canvas');
		canvas.width = targetW;
		canvas.height = targetH;
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			return { blob, ext: origExt, mime: origMime };
		}

		ctx.drawImage(bitmap, 0, 0, targetW, targetH);

		const encoded = await new Promise((resolve) => {
			canvas.toBlob((out) => resolve(out), 'image/webp', quality);
		});

		if (encoded && encoded.type === 'image/webp' && encoded.size > 0 && encoded.size < blob.size) {
			return { blob: encoded, ext: 'webp', mime: 'image/webp' };
		}
	} catch {
		// Fall back to original blob
	} finally {
		if (ownedBitmap) bitmap?.close();
	}

	return { blob, ext: origExt, mime: origMime };
}

/**
 * Resolve the best thumbnail and apply it to the record as an offline-first Blob (or imgUrl fallback).
 *
 * @param {{
 *   data: any,
 *   record: any,
 *   parsed: {provider: string, videoId: string|null, normalizedUrl: string},
 *   metadata: {thumbnailUrl?: string|null},
 *   config: {uploadBannerAsBlob?: boolean, bannerFormat?: string, bannerQuality?: number, bannerMaxWidth?: number}
 * }} ctx
 * @returns {Promise<{mode: 'blob' | 'url' | 'none', url: string | null}>}
 */
export async function applyBestBanner({ data, record, parsed, metadata, config }) {
	const candidates = getThumbnailCandidates(parsed, metadata);
	if (candidates.length === 0) return { mode: 'none', url: null };

	const isYouTube = parsed.provider === 'youtube';
	const shouldUpload = Boolean(config.uploadBannerAsBlob);

	let chosenUrl = null;
	let fetched = null;

	// For YouTube, probe maxresdefault + sddefault in parallel to cut fallback latency
	let startIdx = 0;
	if (isYouTube && candidates.length >= 2) {
		const [res0, res1] = await Promise.all([
			fetchImageBlob(candidates[0], true),
			fetchImageBlob(candidates[1], true)
		]);
		if (res0) {
			chosenUrl = candidates[0];
			fetched = res0;
			res1?.bitmap?.close();
		} else if (res1) {
			chosenUrl = candidates[1];
			fetched = res1;
		}
		startIdx = 2;
	}

	if (!fetched) {
		for (let i = startIdx; i < candidates.length; i++) {
			const candidate = candidates[i];
			const result = await fetchImageBlob(candidate, isYouTube);
			if (result) {
				chosenUrl = candidate;
				fetched = result;
				break;
			}
		}
	}

	// If fetch failed everywhere (e.g. CORS or offline), fall back to the first candidate URL
	if (!chosenUrl) {
		chosenUrl = candidates[0];
	}

	if (shouldUpload && fetched && typeof data?.uploadBlob === 'function') {
		try {
			const optimized = await optimizeImageBlob(fetched.blob, fetched.bitmap, config);
			const baseName = parsed.videoId ? `${parsed.provider}-${parsed.videoId}` : 'video-thumbnail';
			const fileName = `${baseName}.${optimized.ext}`;
			const file = new File([optimized.blob], fileName, { type: optimized.mime });
			const uploaded = await data.uploadBlob(file);
			if (uploaded && record.setBannerFromBlob(uploaded)) {
				return { mode: 'blob', url: chosenUrl };
			}
		} catch {
			// Fall back to imgUrl below
		} finally {
			fetched.bitmap?.close();
		}
	} else {
		fetched?.bitmap?.close();
	}

	if (typeof record.setBanner === 'function') {
		const fileName = parsed.videoId ? `${parsed.provider}-${parsed.videoId}.jpg` : 'video-thumbnail.jpg';
		record.setBanner({
			name: fileName,
			error: null,
			guid: null,
			imgData: null,
			imgUrl: chosenUrl,
			imgClass: null
		});
		return { mode: 'url', url: chosenUrl };
	}

	return { mode: 'none', url: null };
}
