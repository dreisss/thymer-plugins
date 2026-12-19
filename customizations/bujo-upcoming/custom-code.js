const UPCOMING_COLLAPSE_KEY = 'dreisss.bujo.upcomingCollapsed.v1';

class Plugin extends JournalCorePlugin {
	onLoad() {
		super.onLoad?.();
		this._collapsed = localStorage.getItem(UPCOMING_COLLAPSE_KEY) === '1';

		this.ui.injectCSS(`
			.upcoming-container .lbl-upcoming {
				cursor: pointer;
				user-select: none;
				display: inline-flex;
				align-items: center;
				gap: 6px;
			}
			.upcoming-container .lbl-upcoming::before {
				content: '▾';
				font-size: 0.85em;
				opacity: 0.7;
			}
			.upcoming-container.is-upcoming-collapsed .lbl-upcoming::before {
				content: '▸';
			}
			.upcoming-container .lbl-upcoming[data-upcoming-count]::after {
				content: attr(data-upcoming-count);
				font-size: 0.78em;
				font-variant-numeric: tabular-nums;
				line-height: 1;
				padding: 2px 6px;
				border-radius: 999px;
				color: var(--text-muted, currentColor);
				background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
				opacity: 0.85;
			}
			.upcoming-container.is-upcoming-collapsed .id--auxiliary-listview {
				display: none !important;
			}
		`);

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

		this._observer = new MutationObserver(() => this._applyState());
		this._observer.observe(document.body, { childList: true, subtree: true });
		this._applyState();
	}

	onUnload() {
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
