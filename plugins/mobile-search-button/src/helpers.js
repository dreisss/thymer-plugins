export const BTN_ID = 'tmsb-search-fab';
export const SEARCH_OVERLAY_SELECTOR = '.cmdpal--dialog, .tui-backdrop, .tui-popover, .teq-popover, .tht-dropdown';

/** Return whether an observed DOM mutation can change the button's overlay state. */
export function isSearchOverlayMutation(mutation, cachedPlusConnected = true) {
	if (!cachedPlusConnected) return true;
	for (const node of [...(mutation?.addedNodes || []), ...(mutation?.removedNodes || [])]) {
		if (node?.nodeType === 1 && (
			node.matches?.(SEARCH_OVERLAY_SELECTOR) || node.querySelector?.(SEARCH_OVERLAY_SELECTOR)
		)) return true;
	}
	return false;
}

/** Detect an expanded Thymer mobile menu/sidebar from its accessible toggle state. */
export function isMobileSidebarOpen(doc = document) {
	const bodyClasses = [...(doc?.body?.classList || [])].join(' ').toLowerCase();
	if (/(?:sidebar|drawer|navigation|mobile[-_ ]?(?:menu|nav)|side[-_ ]?menu)[-_]?(?:open|visible|expanded)|(?:open|visible|expanded)[-_]?(?:sidebar|drawer|navigation|mobile[-_ ]?(?:menu|nav)|side[-_ ]?menu)/.test(bodyClasses)) {
		return true;
	}
	for (const control of doc?.querySelectorAll?.('[aria-expanded="true"]') || []) {
		const label = `${control.getAttribute?.('aria-label') || ''} ${control.getAttribute?.('title') || ''} ${control.getAttribute?.('aria-controls') || ''}`;
		if (/(sidebar|side[-_ ]?menu|mobile[-_ ]?menu|navigation|\bmenu\b)/i.test(label)) return true;
	}
	return false;
}

/**
 * Locate Thymer's mobile floating "+" button in the bottom-right quadrant.
 * @returns {HTMLElement | null}
 */
export function findMobilePlusButton(doc = document, win = window) {
	if (!doc || !win) return null;
	const vw = win.innerWidth || 0;
	const vh = win.innerHeight || 0;
	if (!vw || !vh) return null;

	const candidates = new Set(
		doc.querySelectorAll(
			'button, [role="button"], [class*="fab" i], [class*="floating" i], [class*="add-btn" i], [class*="quick-add" i]'
		) || []
	);
	for (const iconEl of doc.querySelectorAll?.('.ti-plus, [class*="plus"]') || []) {
		const host = iconEl.closest?.('button, [role="button"], a, div') || iconEl.parentElement;
		if (host) candidates.add(host);
	}

	let best = null;
	let bestScore = -1;

	for (const el of candidates) {
		if (!el || el.id === BTN_ID) continue;
		const rect = el.getBoundingClientRect?.();
		if (!rect || rect.width < 32 || rect.width > 96 || rect.height < 32 || rect.height > 96) continue;
		if (rect.right < vw * 0.65 || rect.bottom < vh * 0.65) continue;

		const st = win.getComputedStyle?.(el);
		if (st && (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0)) continue;
		const isFixed = st ? (st.position === 'fixed' || st.position === 'absolute') : false;

		const hasPlusIcon = Boolean(el.querySelector?.('.ti-plus, [class*="plus"]'));
		const hasGraphic = Boolean(el.querySelector?.('svg, i'));
		const txt = (el.textContent || '').trim();
		const aria = `${el.getAttribute?.('aria-label') || ''} ${el.getAttribute?.('title') || ''}`.toLowerCase();
		const isSquareCornerFab =
			isFixed &&
			Math.abs(rect.width - rect.height) <= 8 &&
			rect.width >= 40 &&
			rect.right >= vw * 0.72 &&
			rect.bottom >= vh * 0.72 &&
			(hasGraphic || txt === '+');
		const isPlus =
			hasPlusIcon ||
			txt === '+' ||
			aria.includes('add') ||
			aria.includes('new') ||
			aria.includes('create') ||
			isSquareCornerFab;
		if (!isPlus) continue;

		const score =
			(isFixed ? 10 : 0) +
			(hasPlusIcon ? 6 : 0) +
			(txt === '+' ? 4 : 0) +
			(isSquareCornerFab ? 3 : 0) +
			(rect.bottom / vh);
		if (score > bestScore) {
			bestScore = score;
			best = el;
		}
	}

	return best;
}

/**
 * Compute pixel-aligned geometry and mirrored visual tokens from Thymer's mobile "+" FAB.
 * @param {HTMLElement} plusBtn
 * @param {Window} [win]
 */
export function computeSearchButtonStyle(plusBtn, win = window) {
	if (!plusBtn) return null;
	const r = plusBtn.getBoundingClientRect?.();
	if (!r || r.width < 24 || r.height < 24) return null;

	const width = Math.round(r.width);
	const height = Math.round(r.height);
	const left = Math.round(r.left);
	const top = Math.max(12, Math.round(r.top - r.height - 12));

	const st = win?.getComputedStyle?.(plusBtn) || null;
	const iconEl = plusBtn.querySelector?.('svg, i') || null;
	const iconSt = iconEl ? win?.getComputedStyle?.(iconEl) : null;

	const visual = {};
	if (st) {
		if (st.borderRadius && st.borderRadius !== '0px') {
			visual.borderRadius = st.borderRadius;
		}
		if (st.backgroundColor && st.backgroundColor !== 'transparent' && st.backgroundColor !== 'rgba(0, 0, 0, 0)') {
			visual.backgroundColor = st.backgroundColor;
		}
		if (st.backgroundImage && st.backgroundImage !== 'none') {
			visual.backgroundImage = st.backgroundImage;
		}
		if (st.borderTopStyle && st.borderTopStyle !== 'none' && st.borderTopWidth && st.borderTopWidth !== '0px') {
			visual.border = `${st.borderTopWidth} ${st.borderTopStyle} ${st.borderTopColor}`;
		}
		const resolvedColor = (iconSt?.color && iconSt.color !== 'rgba(0, 0, 0, 0)') ? iconSt.color : st.color;
		if (resolvedColor) {
			visual.color = resolvedColor;
		}
		if (st.boxShadow && st.boxShadow !== 'none') {
			visual.boxShadow = st.boxShadow;
		}
		if (st.backdropFilter && st.backdropFilter !== 'none') {
			visual.backdropFilter = st.backdropFilter;
		}
	}

	return { width, height, left, top, visual };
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
		const nodes = doc.querySelectorAll?.(sel) || [];
		for (const el of nodes) {
			if (!el || el.id === BTN_ID) continue;
			const st = win?.getComputedStyle?.(el);
			if (st && (st.display === 'none' || st.visibility === 'hidden')) continue;
			el.click();
			return true;
		}
	}

	const isMac = /mac|iphone|ipad/i.test(win?.navigator?.platform || '');
	const target = doc.body || doc.documentElement || win;
	const evInit = {
		key: 'p',
		code: 'KeyP',
		keyCode: 80,
		which: 80,
		ctrlKey: !isMac,
		metaKey: isMac,
		bubbles: true,
		cancelable: true
	};
	target?.dispatchEvent?.(new KeyboardEvent('keydown', evInit));
	return true;
}
