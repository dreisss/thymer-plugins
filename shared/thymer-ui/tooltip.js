/**
 * Shared Thymer-native floating tooltip controller.
 * Replaces native browser `title` tooltips inside plugin UIs and reveals
 * ellipsized labels without being clipped by overflow containers.
 */

const PLUGIN_SCOPE_SELECTOR = '.tht-container, .tht-sched, .tht-sched-shell, .tui-backdrop, .tui-popover, .teq-popover, .teq-ac-container, [data-tui-root]';
const TRUNCATABLE_SELECTOR = '.tht-habit-name, .tht-sched-event-title > span, .tht-sched-block-title > span, .tht-sched-month-item-lbl, .tht-list-item-name';
const GLOBAL_STATE_KEY = '__thymerSharedTooltipV1';
const TOOLTIP_VERSION = 2;

function getGlobalState() {
	if (typeof window === 'undefined') return null;
	if (!window[GLOBAL_STATE_KEY]) {
		window[GLOBAL_STATE_KEY] = {
			initialized: false,
			el: null,
			target: null
		};
	}
	return window[GLOBAL_STATE_KEY];
}

export function hideThymerTooltip() {
	const state = getGlobalState();
	if (!state) return;
	state.target = null;
	if (state.el) {
		state.el.style.opacity = '0';
		state.el.style.visibility = 'hidden';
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

function resolveTooltipInfo(startNode) {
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
			return { target: explicit, text: explicit.dataset.tooltip };
		}
	}

	const nameEl = startNode.closest(TRUNCATABLE_SELECTOR)
		|| startNode.closest('.tht-sched-event, .tht-sched-month-item')?.querySelector('.tht-sched-event-title > span, .tht-sched-month-item-lbl');
	if (nameEl) {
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
	state.target = info.target;
	tip.textContent = info.text;
	tip.style.visibility = 'visible';
	tip.style.opacity = '1';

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
}

export function ensureThymerTooltip() {
	if (typeof document === 'undefined') return;
	const state = getGlobalState();
	if (!state) return;
	if (state.initialized && (state.version || 1) >= TOOLTIP_VERSION) return;
	if (typeof state.cleanup === 'function') state.cleanup();
	state.initialized = true;
	state.version = TOOLTIP_VERSION;

	const onOver = (ev) => {
		const info = resolveTooltipInfo(ev.target);
		if (info) showTooltipFor(info);
		else hideThymerTooltip();
	};
	const onOut = (ev) => {
		if (!state.target) return;
		const rel = ev.relatedTarget;
		if (typeof Node !== 'undefined' && rel instanceof Node && state.target.contains(rel)) return;
		hideThymerTooltip();
	};
	const onKeyDown = (ev) => {
		if (ev.key === 'Escape') hideThymerTooltip();
	};

	document.addEventListener('mouseover', onOver, { passive: true });
	document.addEventListener('mouseout', onOut, { passive: true });
	document.addEventListener('focusin', onOver, { passive: true });
	document.addEventListener('focusout', hideThymerTooltip, { passive: true });
	document.addEventListener('pointerdown', hideThymerTooltip, { passive: true, capture: true });
	document.addEventListener('scroll', hideThymerTooltip, { passive: true, capture: true });
	document.addEventListener('keydown', onKeyDown, { passive: true });
	state.cleanup = () => {
		document.removeEventListener('mouseover', onOver, { passive: true });
		document.removeEventListener('mouseout', onOut, { passive: true });
		document.removeEventListener('focusin', onOver, { passive: true });
		document.removeEventListener('focusout', hideThymerTooltip, { passive: true });
		document.removeEventListener('pointerdown', hideThymerTooltip, { passive: true, capture: true });
		document.removeEventListener('scroll', hideThymerTooltip, { passive: true, capture: true });
		document.removeEventListener('keydown', onKeyDown, { passive: true });
	};
}
