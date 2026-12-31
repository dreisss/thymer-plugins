/**
 * Shared Thymer-native floating tooltip controller.
 * Replaces native browser `title` tooltips inside plugin UIs and reveals
 * ellipsized labels without being clipped by overflow containers.
 */

const PLUGIN_SCOPE_SELECTOR = '.tht-container, .tht-sched, .tht-sched-shell, .tui-backdrop, .tui-popover, .teq-popover, .teq-ac-container, [data-tui-root]';
const TRUNCATABLE_SELECTOR = '.tht-habit-name, .tht-sched-event-title > span, .tht-sched-block-title > span, .tht-sched-month-item-lbl, .tht-list-item-name';
const GLOBAL_STATE_KEY = '__thymerSharedTooltipV1';
const TOOLTIP_VERSION = 6;
const INITIAL_HOVER_DELAY_MS = 350;
const WARM_WINDOW_MS = 450;

function getGlobalState() {
	if (typeof window === 'undefined') return null;
	if (!window[GLOBAL_STATE_KEY]) {
		window[GLOBAL_STATE_KEY] = {
			initialized: false,
			version: 0,
			el: null,
			target: null,
			hoverTimer: null,
			pendingTarget: null,
			lastShownAt: 0,
			lastHiddenAt: 0
		};
	}
	return window[GLOBAL_STATE_KEY];
}

function clearHoverTimer(state) {
	if (state?.hoverTimer) {
		clearTimeout(state.hoverTimer);
		state.hoverTimer = null;
	}
	if (state) state.pendingTarget = null;
}

export function hideThymerTooltip() {
	const state = getGlobalState();
	if (!state) return;
	clearHoverTimer(state);
	if (state.target) state.lastHiddenAt = Date.now();
	state.target = null;
	if (state.el) {
		state.el.classList.remove('is-visible');
		state.el.style.opacity = '';
		state.el.style.visibility = '';
	}
}

export function setTooltip(el, text) {
	if (!el) return;
	if (typeof text === 'string' && text.trim()) {
		el.dataset.tooltip = text.trim();
	} else {
		delete el.dataset.tooltip;
	}
	if (el.hasAttribute?.('title')) el.removeAttribute('title');
}

function getVisibleButtonText(btn) {
	if (!btn || btn.tagName !== 'BUTTON') return '';
	const lblEl = btn.querySelector?.('.tui-btn-lbl');
	if (lblEl) {
		if (typeof getComputedStyle === 'function' && getComputedStyle(lblEl).display === 'none') return '';
		return lblEl.textContent?.trim() || '';
	}
	let text = '';
	const walk = (node) => {
		for (const child of node.childNodes || []) {
			if (child.nodeType === 3) {
				text += child.nodeValue || '';
			} else if (child.nodeType === 1) {
				const tag = child.tagName;
				if (tag === 'I' || tag === 'SVG' || child.getAttribute?.('aria-hidden') === 'true') continue;
				if (typeof getComputedStyle === 'function' && getComputedStyle(child).display === 'none') continue;
				walk(child);
			}
		}
	};
	walk(btn);
	return text.trim();
}

function resolveTooltipCandidate(startNode) {
	if (typeof Element === 'undefined' || !(startNode instanceof Element)) return null;
	if (!startNode.closest(PLUGIN_SCOPE_SELECTOR)) return null;

	const explicit = startNode.closest('[data-tooltip], [title]');
	if (explicit && explicit.closest(PLUGIN_SCOPE_SELECTOR)) {
		if (explicit.hasAttribute('title')) {
			const nat = explicit.getAttribute('title');
			if (nat) {
				explicit.dataset.tooltip = nat;
				explicit.removeAttribute('title');
			}
		}
		if (explicit.dataset.tooltip) {
			return {
				target: explicit,
				resolve: () => {
					const txt = explicit.dataset.tooltip?.trim();
					if (!txt) return null;
					if (explicit.tagName === 'BUTTON') {
						const visibleText = getVisibleButtonText(explicit);
						if (/\p{L}/u.test(visibleText) && explicit.scrollWidth <= explicit.clientWidth) {
							return null;
						}
					}
					return { target: explicit, text: txt };
				}
			};
		}
	}

	const nameEl = startNode.closest(TRUNCATABLE_SELECTOR)
		|| startNode.closest('.tht-sched-event, .tht-sched-month-item')?.querySelector('.tht-sched-event-title > span, .tht-sched-month-item-lbl');
	if (nameEl) {
		return {
			target: nameEl,
			resolve: () => {
				const parentCard = nameEl.closest('.tht-card, .tht-sched-block, .tht-sched-event, .tht-sched-month-item');
				const titleWrap = nameEl.closest('.tht-sched-event-title');
				const hiddenByCompact = parentCard && (parentCard.classList.contains('is-no-name') || parentCard.classList.contains('is-ctrl-only'));
				const isOverflowing = nameEl.scrollWidth > nameEl.clientWidth
					|| (titleWrap && titleWrap.scrollWidth > titleWrap.clientWidth)
					|| (parentCard && parentCard.scrollWidth > parentCard.clientWidth);
				if (hiddenByCompact || isOverflowing) {
					const txt = nameEl.textContent?.trim();
					if (txt) return { target: nameEl, text: txt };
				}
				return null;
			}
		};
	}

	return null;
}

function showTooltipFor(info) {
	const state = getGlobalState();
	if (!state || !info || !info.text || typeof document === 'undefined' || !document.body) {
		hideThymerTooltip();
		return;
	}
	if (!state.el || !state.el.isConnected) {
		const tip = document.createElement('div');
		tip.className = 'tui-tooltip';
		tip.setAttribute('role', 'tooltip');
		document.body.appendChild(tip);
		state.el = tip;
	}
	const tip = state.el;
	tip.style.opacity = '';
	tip.style.visibility = '';
	const wasVisible = tip.classList.contains('is-visible');
	state.target = info.target;
	state.lastShownAt = Date.now();
	tip.textContent = info.text;

	const rect = info.target.getBoundingClientRect();
	const tipRect = tip.getBoundingClientRect();
	const vw = window.innerWidth || 1024;
	const vh = window.innerHeight || 768;
	let left = rect.left + rect.width / 2 - tipRect.width / 2;
	left = Math.max(8, Math.min(vw - tipRect.width - 8, left));
	let top = rect.top - tipRect.height - 6;
	if (top < 8) top = Math.min(vh - tipRect.height - 8, rect.bottom + 6);
	tip.style.left = `${Math.round(left)}px`;
	tip.style.top = `${Math.round(top)}px`;

	if (!wasVisible) {
		// Force reflow so the right-to-left slide + fade transition always plays from its initial offset.
		void tip.offsetWidth;
		tip.classList.add('is-visible');
	}
}

export function ensureThymerTooltip() {
	if (typeof document === 'undefined') return;
	const state = getGlobalState();
	if (!state) return;
	if (state.initialized && (state.version || 1) >= TOOLTIP_VERSION) return;
	if (typeof state.cleanup === 'function') state.cleanup();
	state.initialized = true;
	state.version = TOOLTIP_VERSION;

	const scheduleShow = (cand, immediate = false) => {
		if (!cand) {
			hideThymerTooltip();
			return;
		}
		if (state.target === cand.target && state.el?.classList.contains('is-visible')) {
			const liveInfo = cand.resolve();
			if (!liveInfo) {
				hideThymerTooltip();
			} else if (state.el.textContent !== liveInfo.text) {
				showTooltipFor(liveInfo);
			}
			return;
		}
		clearHoverTimer(state);
		const isWarm = Boolean(state.target) || (Date.now() - (state.lastHiddenAt || 0) < WARM_WINDOW_MS);
		const delay = immediate ? 0 : (isWarm ? 50 : INITIAL_HOVER_DELAY_MS);
		if (delay === 0) {
			showTooltipFor(cand.resolve());
			return;
		}
		state.pendingTarget = cand.target;
		state.hoverTimer = setTimeout(() => {
			state.hoverTimer = null;
			if (state.pendingTarget !== cand.target || !cand.target.isConnected) return;
			state.pendingTarget = null;
			showTooltipFor(cand.resolve());
		}, delay);
	};

	const onOver = (ev) => {
		scheduleShow(resolveTooltipCandidate(ev.target), false);
	};
	const onFocusIn = (ev) => {
		scheduleShow(resolveTooltipCandidate(ev.target), true);
	};
	const onOut = (ev) => {
		const rel = ev.relatedTarget;
		if (state.pendingTarget && typeof Node !== 'undefined' && rel instanceof Node && state.pendingTarget.contains(rel)) {
			return;
		}
		clearHoverTimer(state);
		if (!state.target) return;
		if (typeof Node !== 'undefined' && rel instanceof Node && state.target.contains(rel)) return;
		hideThymerTooltip();
	};
	const onKeyDown = (ev) => {
		if (ev.key === 'Escape') hideThymerTooltip();
	};

	document.addEventListener('mouseover', onOver, { passive: true });
	document.addEventListener('mouseout', onOut, { passive: true });
	document.addEventListener('mouseleave', hideThymerTooltip, { passive: true });
	document.addEventListener('focusin', onFocusIn, { passive: true });
	document.addEventListener('focusout', hideThymerTooltip, { passive: true });
	document.addEventListener('pointerdown', hideThymerTooltip, { passive: true, capture: true });
	document.addEventListener('scroll', hideThymerTooltip, { passive: true, capture: true });
	document.addEventListener('keydown', onKeyDown, { passive: true });
	state.cleanup = () => {
		clearHoverTimer(state);
		document.removeEventListener('mouseover', onOver, { passive: true });
		document.removeEventListener('mouseout', onOut, { passive: true });
		document.removeEventListener('mouseleave', hideThymerTooltip, { passive: true });
		document.removeEventListener('focusin', onFocusIn, { passive: true });
		document.removeEventListener('focusout', hideThymerTooltip, { passive: true });
		document.removeEventListener('pointerdown', hideThymerTooltip, { passive: true, capture: true });
		document.removeEventListener('scroll', hideThymerTooltip, { passive: true, capture: true });
		document.removeEventListener('keydown', onKeyDown, { passive: true });
	};
}
