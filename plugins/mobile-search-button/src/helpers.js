export const BTN_ID = 'tmsb-search-fab';

/**
 * Locate Thymer's mobile floating "+" button in the bottom-right quadrant.
 * @returns {HTMLElement | null}
 */
export function findMobilePlusButton(doc = document, win = window) {
	if (!doc || !win) return null;
	const vw = win.innerWidth || 0;
	const vh = win.innerHeight || 0;
	if (!vw || !vh) return null;

	const candidates = doc.querySelectorAll('button, [role="button"]');
	let best = null;
	let bestScore = -1;

	for (const el of candidates) {
		if (!el || el.id === BTN_ID) continue;
		const rect = el.getBoundingClientRect?.();
		if (!rect || rect.width < 32 || rect.width > 84 || rect.height < 32 || rect.height > 84) continue;
		if (rect.right < vw * 0.65 || rect.bottom < vh * 0.65) continue;

		const st = win.getComputedStyle?.(el);
		if (st && (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0)) continue;
		const isFixed = st ? (st.position === 'fixed' || st.position === 'absolute') : false;

		const hasPlusIcon = Boolean(el.querySelector?.('.ti-plus, [class*="plus"]'));
		const txt = (el.textContent || '').trim();
		const aria = `${el.getAttribute?.('aria-label') || ''} ${el.getAttribute?.('title') || ''}`.toLowerCase();
		const isPlus = hasPlusIcon || txt === '+' || aria.includes('add') || aria.includes('new') || aria.includes('create');
		if (!isPlus) continue;

		const score = (isFixed ? 10 : 0) + (hasPlusIcon ? 5 : 0) + (rect.bottom / vh);
		if (score > bestScore) {
			bestScore = score;
			best = el;
		}
	}

	return best;
}

/**
 * Trigger Thymer's native Search / Command Palette.
 */
export function triggerThymerSearch(doc = document, win = window) {
	const selectors = [
		'[data-testid="search-button"]',
		'.id--search-button',
		'.sidebar-search-btn',
		'button[aria-label*="Search" i]',
		'button[title*="Search" i]',
		'button[aria-label*="Command" i]'
	];
	for (const sel of selectors) {
		const el = doc.querySelector?.(sel);
		if (el && el.id !== BTN_ID) {
			el.click();
			return true;
		}
	}

	const isMac = /mac|iphone|ipad/i.test(win?.navigator?.platform || '');
	const target = doc.body || doc.documentElement || win;
	const evInit = {
		key: 'k',
		code: 'KeyK',
		keyCode: 75,
		which: 75,
		ctrlKey: !isMac,
		metaKey: isMac,
		bubbles: true,
		cancelable: true
	};
	target?.dispatchEvent?.(new KeyboardEvent('keydown', evInit));
	return true;
}
