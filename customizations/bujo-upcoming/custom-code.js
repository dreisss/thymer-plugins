const UPCOMING_COLLAPSE_KEY = 'dreisss.bujo.upcomingCollapsed.v1';

class Plugin extends JournalCorePlugin {
	onLoad() {
		super.onLoad?.();
		this._collapsed = localStorage.getItem(UPCOMING_COLLAPSE_KEY) === '1';

		this.ui.injectCSS(`
			.upcoming-container .id--tooltip-upcoming {
				display: flex;
				align-items: center;
				min-height: 22px;
				font-size: var(--text-size-small, 14px);
			}
			.upcoming-container .lbl-upcoming {
				cursor: pointer;
				user-select: none;
				display: inline-flex;
				align-items: center;
				gap: 6px;
				padding: 0;
				margin: 0;
				font-size: var(--text-size-small, 14px);
				line-height: 1;
			}
			.upcoming-container .lbl-upcoming::before {
				content: '';
				display: inline-block;
				flex-shrink: 0;
				width: 8px;
				height: 8px;
				background: currentColor;
				opacity: 0.7;
				clip-path: polygon(12.5% 25%, 87.5% 25%, 50% 78%);
				transform: rotate(0deg);
				transition: transform 0.14s ease;
			}
			.upcoming-container.is-upcoming-collapsed .lbl-upcoming::before {
				transform: rotate(-90deg);
			}
			.upcoming-container .lbl-upcoming[data-upcoming-count]::after {
				content: attr(data-upcoming-count);
				display: inline-flex;
				align-items: center;
				justify-content: center;
				box-sizing: border-box;
				min-width: 18px;
				height: 18px;
				padding: 0 6px;
				font-size: 11px;
				font-weight: 500;
				font-variant-numeric: tabular-nums;
				line-height: 1;
				border-radius: 999px;
				color: var(--text-muted, currentColor);
				background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
				opacity: 0.85;
			}
			@media (max-width: 768px), (pointer: coarse) {
				.upcoming-container .id--tooltip-upcoming {
					min-height: 30px;
				}
				.upcoming-container .lbl-upcoming {
					font-size: 16px;
				}
				.upcoming-container .lbl-upcoming[data-upcoming-count]::after {
					height: 20px;
					font-size: 12px;
					padding: 0 7px;
				}
			}
			.upcoming-container.is-upcoming-collapsed .id--auxiliary-listview {
				display: none !important;
			}
			@media (prefers-reduced-motion: reduce) {
				.upcoming-container .lbl-upcoming::before {
					transition: none !important;
				}
			}
		`);

		this._rafId = null;

		this._applyState = () => {
			document.querySelectorAll('.upcoming-container').forEach((container) => {
				container.classList.toggle('is-upcoming-collapsed', this._collapsed);

				const lbl = container.querySelector('.lbl-upcoming');
				if (!lbl) return;

				const count = container.querySelectorAll('.id--auxiliary-listview .listview-items > .listitem').length;
				const nextVal = count > 0 ? String(count) : '';
				if (nextVal) {
					if (lbl.dataset.upcomingCount !== nextVal) lbl.dataset.upcomingCount = nextVal;
				} else if ('upcomingCount' in lbl.dataset) {
					delete lbl.dataset.upcomingCount;
				}
			});
		};

		this._scheduleApply = () => {
			if (this._rafId !== null) return;
			this._rafId = requestAnimationFrame(() => {
				this._rafId = null;
				this._applyState();
			});
		};

		this._onClick = (e) => {
			const lbl = e.target.closest?.('.upcoming-container .lbl-upcoming');
			if (!lbl) return;
			e.preventDefault();
			e.stopPropagation();
			this._collapsed = !this._collapsed;
			localStorage.setItem(UPCOMING_COLLAPSE_KEY, this._collapsed ? '1' : '0');
			this._applyState();
		};

		document.addEventListener('click', this._onClick, true);

		this._observer = new MutationObserver((mutations) => {
			for (const m of mutations) {
				const t = m.target?.nodeType === 1 ? m.target : m.target?.parentElement;
				if (t?.closest?.('.upcoming-container')) {
					this._scheduleApply();
					return;
				}
				for (const node of m.addedNodes) {
					if (node.nodeType !== 1) continue;
					if (
						node.classList?.contains('upcoming-container') ||
						(node.childElementCount > 0 && node.querySelector?.('.upcoming-container'))
					) {
						this._scheduleApply();
						return;
					}
				}
			}
		});
		this._observer.observe(document.body, { childList: true, subtree: true });
		this._applyState();
	}

	onUnload() {
		if (this._rafId !== null) {
			cancelAnimationFrame(this._rafId);
			this._rafId = null;
		}
		document.removeEventListener('click', this._onClick, true);
		this._observer?.disconnect();
		document.querySelectorAll('.upcoming-container').forEach((el) => {
			el.classList.remove('is-upcoming-collapsed');
			const lbl = el.querySelector('.lbl-upcoming');
			if (lbl) delete lbl.dataset.upcomingCount;
		});
		super.onUnload?.();
	}
}
