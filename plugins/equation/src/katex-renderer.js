/**
 * Deep KaTeX loading & cached rendering module for Equation.
 * Owns CDN script/stylesheet loading with fallback, bounded LRU HTML cache,
 * and LaTeX macro/counter preprocessing integration.
 */

export function createKaTeXRenderer({
	getCompiled,
	cdns = [],
	cacheMax = 400,
	isUnloaded = () => false
}) {
	let katexInstance = null;
	let katexPromise = null;
	const cache = new Map();

	const loadScript = (src) => new Promise((resolve, reject) => {
		if (globalThis.katex && typeof globalThis.katex.renderToString === 'function') {
			resolve(globalThis.katex);
			return;
		}
		const waitForKatex = (intervalMs, maxAttempts = 200) => {
			let attempts = 0;
			const poll = () => {
				if (isUnloaded()) return reject(new Error('Plugin unloaded'));
				if (globalThis.katex && typeof globalThis.katex.renderToString === 'function') {
					return resolve(globalThis.katex);
				}
				if (++attempts >= maxAttempts) {
					return reject(new Error(`Timed out waiting for KaTeX from ${src}`));
				}
				setTimeout(poll, intervalMs);
			};
			poll();
		};
		const existing = document.querySelector(`script[data-teq-src="${src}"]`);
		if (existing) {
			waitForKatex(20);
			return;
		}
		const script = document.createElement('script');
		script.src = src;
		script.async = true;
		script.crossOrigin = 'anonymous';
		script.setAttribute('data-teq-src', src);
		script.onerror = () => reject(new Error(`Failed to load ${src}`));
		script.onload = () => waitForKatex(15);
		document.head.appendChild(script);
	});

	const ensureKaTeX = () => {
		if (katexInstance) return Promise.resolve(katexInstance);
		if (globalThis.katex && typeof globalThis.katex.renderToString === 'function') {
			katexInstance = globalThis.katex;
			return Promise.resolve(katexInstance);
		}
		if (katexPromise) return katexPromise;

		katexPromise = (async () => {
			let lastErr = null;
			for (const cdn of cdns) {
				try {
					if (!document.getElementById('teq-katex-css')) {
						const link = document.createElement('link');
						link.id = 'teq-katex-css';
						link.rel = 'stylesheet';
						link.href = cdn.css;
						link.crossOrigin = 'anonymous';
						document.head.appendChild(link);
					}
					katexInstance = await loadScript(cdn.js);
					return katexInstance;
				} catch (err) {
					lastErr = err;
				}
			}
			throw lastErr || new Error('KaTeX CDN unavailable');
		})();
		return katexPromise;
	};

	const render = (latex, counterState = null, displayMode = false, precomputedProcessed = null) => {
		const trimmed = (latex || '').trim();
		if (!trimmed) return { ok: true, html: '', processed: '' };
		if (!katexInstance) return { ok: false, error: 'KaTeX is still loading...' };

		const compiled = getCompiled();
		const processed = precomputedProcessed !== null
			? precomputedProcessed
			: compiled.preprocess(trimmed, counterState);
		const cacheKey = `${displayMode ? 'D:' : 'I:'}${processed}`;
		const cached = cache.get(cacheKey);
		if (cached !== undefined) {
			return { ok: true, html: cached, processed };
		}

		try {
			const expr = displayMode ? `\\displaystyle ${processed}` : processed;
			const html = katexInstance.renderToString(expr, {
				displayMode: false,
				output: 'html',
				throwOnError: true,
				strict: 'ignore',
				macros: { ...compiled.macros }
			});
			if (cache.size >= cacheMax) {
				const oldestKey = cache.keys().next().value;
				if (oldestKey !== undefined) cache.delete(oldestKey);
			}
			cache.set(cacheKey, html);
			return { ok: true, html, processed };
		} catch (err) {
			const msg = err && err.message ? String(err.message).replace(/^KaTeX parse error:\s*/i, '') : 'Syntax error';
			return { ok: false, error: msg, processed };
		}
	};

	return {
		getKatex: () => katexInstance,
		setKatex: (next) => { katexInstance = next; },
		getCache: () => cache,
		clearCache: () => cache.clear(),
		ensureKaTeX,
		render
	};
}
