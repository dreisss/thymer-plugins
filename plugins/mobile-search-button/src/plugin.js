/**
 * Mobile Search Button — Thymer AppPlugin
 *
 * Renders a theme-native floating Search button directly above Thymer's mobile "+"
 * floating action button, automatically hiding while the virtual keyboard or a modal is open.
 */

import { BTN_ID, findMobilePlusButton, triggerThymerSearch } from './helpers.js';

const STYLE_ID = 'tmsb-styles';

const SEARCH_SVG = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;

function buildCSS() {
	return /* css */ `
		#${BTN_ID} {
			display: none !important;
			position: fixed !important;
			right: 16px;
			bottom: 84px;
			z-index: 9500 !important;
			width: 48px;
			height: 48px;
			padding: 0;
			border-radius: 999px;
			border: 1px solid var(--divider-color, var(--cards-border-color, rgba(128, 128, 128, 0.35)));
			background: var(--cards-bg, var(--panel-bg-color, #1e1e22));
			color: var(--text-default, currentColor);
			box-shadow: var(--color-extra-shadow-cards, 0 6px 20px color-mix(in srgb, #000 38%, transparent));
			align-items: center;
			justify-content: center;
			cursor: pointer;
			user-select: none;
			-webkit-tap-highlight-color: transparent;
			transition: transform 90ms ease, opacity 120ms ease, background-color 100ms ease;
		}
		#${BTN_ID}:active {
			transform: scale(0.94);
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, #ffffff);
		}
		#${BTN_ID}.is-hidden {
			opacity: 0 !important;
			pointer-events: none !important;
		}
		@media (max-width: 900px), (pointer: coarse), (hover: none) {
			#${BTN_ID} {
				display: inline-flex !important;
			}
		}
	`;
}

export class Plugin extends AppPlugin {
	onLoad() {
		this._rafId = null;
		this._btn = null;
		this._observer = null;
		this._cachedPlusBtn = null;
		this._navHandlerId = null;
		this._initTimers = [];

		this._injectStyles();
		this._mountButton();

		this._schedulePosition = () => {
			if (this._rafId !== null) return;
			this._rafId = requestAnimationFrame(() => {
				this._rafId = null;
				this._positionButton();
			});
		};

		this._onResize = () => {
			this._cachedPlusBtn = null;
			this._schedulePosition();
		};
		window.addEventListener('resize', this._onResize, { passive: true });
		window.visualViewport?.addEventListener('resize', this._schedulePosition, { passive: true });
		window.visualViewport?.addEventListener('scroll', this._schedulePosition, { passive: true });

		if (this.events?.on) {
			this._navHandlerId = this.events.on('panel.navigated', () => {
				this._cachedPlusBtn = null;
				this._schedulePosition();
			});
		}

		// Only react to overlay/modal changes or if the cached '+' button detached (zero work while typing)
		const OVERLAY_SEL = '.tui-backdrop, .teq-popover, .tht-dropdown';
		this._observer = new MutationObserver((mutations) => {
			if (!this._isMobileViewport()) return;
			let relevant = !this._cachedPlusBtn?.isConnected;
			if (!relevant) {
				for (const m of mutations) {
					for (const n of m.addedNodes) {
						if (n.nodeType === 1 && (n.matches?.(OVERLAY_SEL) || n.querySelector?.(OVERLAY_SEL))) {
							relevant = true;
							break;
						}
					}
					if (relevant) break;
					for (const n of m.removedNodes) {
						if (n.nodeType === 1 && (n.matches?.(OVERLAY_SEL) || n.querySelector?.(OVERLAY_SEL))) {
							relevant = true;
							break;
						}
					}
					if (relevant) break;
				}
			}
			if (relevant) this._schedulePosition();
		});
		this._observer.observe(document.body, { childList: true });

		this._positionButton();
		// Re-check once Thymer finishes mounting its mobile "+" FAB
		this._initTimers.push(setTimeout(() => this._positionButton(), 350));
		this._initTimers.push(setTimeout(() => this._positionButton(), 1400));
	}

	onUnload() {
		for (const tid of this._initTimers || []) clearTimeout(tid);
		this._initTimers = [];
		if (this._rafId !== null) {
			cancelAnimationFrame(this._rafId);
			this._rafId = null;
		}
		if (this._navHandlerId) {
			try { this.events?.off?.(this._navHandlerId); } catch {}
			this._navHandlerId = null;
		}
		window.removeEventListener('resize', this._onResize);
		window.visualViewport?.removeEventListener('resize', this._schedulePosition);
		window.visualViewport?.removeEventListener('scroll', this._schedulePosition);
		this._observer?.disconnect();
		this._observer = null;
		this._cachedPlusBtn = null;

		this._btn?.remove();
		this._btn = null;
		document.getElementById(STYLE_ID)?.remove();
	}

	_isMobileViewport() {
		try {
			return Boolean(
				window.matchMedia?.('(max-width: 900px), (pointer: coarse), (hover: none)')?.matches
			);
		} catch {
			return false;
		}
	}

	_injectStyles() {
		const css = buildCSS();
		let el = document.getElementById(STYLE_ID);
		if (!el) {
			el = document.createElement('style');
			el.id = STYLE_ID;
			document.head.appendChild(el);
		}
		el.textContent = css;
		try { this.ui?.injectCSS?.(css); } catch {}
	}

	_mountButton() {
		document.getElementById(BTN_ID)?.remove();
		const btn = document.createElement('button');
		btn.id = BTN_ID;
		btn.type = 'button';
		btn.setAttribute('aria-label', 'Search');
		btn.title = 'Search';
		btn.innerHTML = SEARCH_SVG;
		btn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			triggerThymerSearch(document, window);
		});
		document.body.appendChild(btn);
		this._btn = btn;
	}

	_positionButton() {
		if (!this._btn?.isConnected || !this._isMobileViewport()) return;

		// Hide only while a modal/popover is open or an editable field has the virtual keyboard up
		const vv = window.visualViewport;
		const ae = document.activeElement;
		const isEditing = Boolean(
			ae &&
			(ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)
		);
		const kbOpen = Boolean(
			isEditing && vv && window.innerHeight > 0 && vv.height < window.innerHeight * 0.82
		);
		const overlayOpen = Boolean(
			document.querySelector('.tui-backdrop, .teq-popover, .tht-dropdown')
		);
		this._btn.classList.toggle('is-hidden', kbOpen || overlayOpen);
		if (kbOpen || overlayOpen) return;

		if (!this._cachedPlusBtn?.isConnected) {
			this._cachedPlusBtn = findMobilePlusButton(document, window);
		}
		const plusBtn = this._cachedPlusBtn;
		if (plusBtn) {
			const r = plusBtn.getBoundingClientRect();
			const size = Math.round(Math.max(44, Math.min(56, r.width)));
			const right = Math.max(12, Math.round(window.innerWidth - r.right + (r.width - size) / 2));
			const bottom = Math.max(76, Math.round(window.innerHeight - r.top + 12));
			this._btn.style.width = `${size}px`;
			this._btn.style.height = `${size}px`;
			this._btn.style.right = `${right}px`;
			this._btn.style.bottom = `${bottom}px`;
		} else {
			this._btn.style.width = '48px';
			this._btn.style.height = '48px';
			this._btn.style.right = '16px';
			this._btn.style.bottom = '84px';
		}
	}
}
