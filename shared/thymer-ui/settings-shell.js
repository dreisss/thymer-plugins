/**
 * Reusable 2-column Thymer-native Settings Modal Shell
 * (left searchable grouped sidebar + right scrollable content + fixed footer).
 */

import { ensureThymerUIStyles } from './styles.js';
import { escapeHtml, createButton } from './components.js';
import { hasActivePopover, closeActivePopover } from './pickers.js';

let openModalCount = 0;

/**
 * Prevent scrolling the underlying Thymer workspace page while a modal is open,
 * while still allowing scroll inside the modal's own scrollable panes/popovers.
 */
export function attachScrollLock(backdropEl) {
	openModalCount++;
	try {
		document.documentElement?.classList?.add('tui-modal-open');
		document.body?.classList?.add('tui-modal-open');
	} catch {}

	const SCROLLABLE_SELECTOR = '.tui-settings-scroll, .tui-settings-nav, .tui-scroll, .tui-code-textarea, .tui-icon-list, .tui-select-menu, .tui-popover, .tht-matrix-wrap';

	const findScrollableAncestor = (startEl, axis) => {
		let cur = startEl && typeof startEl.closest === 'function' ? startEl.closest(SCROLLABLE_SELECTOR) : null;
		while (cur && backdropEl.contains(cur)) {
			const hasOverflow = axis === 'x'
				? cur.scrollWidth > cur.clientWidth + 1
				: cur.scrollHeight > cur.clientHeight + 1;
			if (hasOverflow) return cur;
			cur = cur.parentElement?.closest?.(SCROLLABLE_SELECTOR) || null;
		}
		return null;
	};

	const onWheel = (ev) => {
		const target = ev.target;
		const isHorizontal = Math.abs(ev.deltaX) > Math.abs(ev.deltaY);
		const scrollable = findScrollableAncestor(target, isHorizontal ? 'x' : 'y');
		if (!scrollable) {
			ev.preventDefault();
			return;
		}
		if (isHorizontal) {
			const atLeft = scrollable.scrollLeft <= 0 && ev.deltaX < 0;
			const atRight = scrollable.scrollLeft + scrollable.clientWidth >= scrollable.scrollWidth - 1 && ev.deltaX > 0;
			if (atLeft || atRight) ev.preventDefault();
		} else {
			// Prevent scroll leaking to the background page when at top/bottom boundary
			const atTop = scrollable.scrollTop <= 0 && ev.deltaY < 0;
			const atBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1 && ev.deltaY > 0;
			if (atTop || atBottom) ev.preventDefault();
		}
	};

	const onTouchMove = (ev) => {
		const target = ev.target;
		if (!target?.closest?.(SCROLLABLE_SELECTOR)) {
			ev.preventDefault();
		}
	};

	backdropEl.addEventListener('wheel', onWheel, { passive: false });
	backdropEl.addEventListener('touchmove', onTouchMove, { passive: false });

	return () => {
		backdropEl.removeEventListener?.('wheel', onWheel);
		backdropEl.removeEventListener?.('touchmove', onTouchMove);
		openModalCount = Math.max(0, openModalCount - 1);
		if (openModalCount === 0) {
			try {
				document.documentElement?.classList?.remove('tui-modal-open');
				document.body?.classList?.remove('tui-modal-open');
			} catch {}
		}
	};
}

/**
 * Open a 2-column Thymer-native Settings modal.
 *
 * @param {{
 *   title: string,
 *   iconHtml?: string,
 *   iconClass?: string,
 *   navItems: Array<{id: string, group?: string, label: string, icon?: string, keywords?: string, badge?: () => string|number|null}>,
 *   initialTab?: string,
 *   searchPlaceholder?: string,
 *   backdropClass?: string,
 *   footerNote?: string,
 *   footerActions?: Array<{label: string, variant?: 'default'|'primary'|'ghost', onClick: (ctx: {close: () => void, rerender: () => void}) => void}>,
 *   renderPage: (tabId: string, container: HTMLElement, ctx: {setTab: (id: string) => void, rerender: () => void, close: () => void}) => void,
 *   onClose?: () => void,
 *   ui?: any
 * }} opts
 * @returns {{backdrop: HTMLElement, close: () => void, rerender: () => void, setTab: (id: string) => void}}
 */
export function openSettingsModal(opts) {
	ensureThymerUIStyles(opts.ui);

	let activeTab = opts.initialTab || (typeof opts.navItems === 'function' ? opts.navItems()?.[0]?.id : opts.navItems?.[0]?.id) || '';
	let searchQuery = '';
	let closed = false;
	const previouslyFocused = typeof document !== 'undefined' ? document.activeElement : null;

	const backdrop = document.createElement('div');
	backdrop.className = opts.backdropClass ? `tui-backdrop ${opts.backdropClass}` : 'tui-backdrop';

	const shell = document.createElement('div');
	shell.className = 'tui-settings-shell';
	shell.setAttribute('role', 'dialog');
	shell.setAttribute('aria-modal', 'true');
	shell.setAttribute('aria-label', opts.title);
	backdrop.appendChild(shell);

	// Left sidebar
	const navCol = document.createElement('div');
	navCol.className = 'tui-settings-nav';

	const brand = document.createElement('div');
	brand.className = 'tui-settings-brand';
	const brandIcon = opts.iconHtml
		? opts.iconHtml
		: (opts.iconClass ? `<i class="ti ${escapeHtml(opts.iconClass)}" aria-hidden="true"></i>` : '');
	brand.innerHTML = `${brandIcon}<span>${escapeHtml(opts.title)}</span>`;

	const searchInput = document.createElement('input');
	searchInput.className = 'tui-settings-search';
	searchInput.type = 'text';
	searchInput.placeholder = opts.searchPlaceholder || 'Search settings...';

	const navList = document.createElement('div');
	navList.className = 'tui-nav-list';
	navCol.append(brand, searchInput, navList);

	// Right main pane
	const mainCol = document.createElement('div');
	mainCol.className = 'tui-settings-main';

	const closeBtn = document.createElement('button');
	closeBtn.type = 'button';
	closeBtn.className = 'tui-close-btn';
	closeBtn.setAttribute('aria-label', 'Close');
	closeBtn.textContent = '✕';

	const scrollPane = document.createElement('div');
	scrollPane.className = 'tui-settings-scroll';

	const footer = document.createElement('div');
	footer.className = 'tui-settings-foot';

	let footerNoteEl = null;
	if (opts.footerNote) {
		footerNoteEl = document.createElement('span');
		footerNoteEl.className = 'tui-settings-foot-note';
		footerNoteEl.textContent = typeof opts.footerNote === 'function' ? opts.footerNote() : opts.footerNote;
		footer.appendChild(footerNoteEl);
	}

	const releaseScrollLock = attachScrollLock(backdrop);

	const close = () => {
		if (closed) return;
		closed = true;
		closeActivePopover();
		releaseScrollLock();
		document.removeEventListener('keydown', onKeyDown, true);
		backdrop.remove();
		try {
			if (previouslyFocused && previouslyFocused.isConnected && typeof previouslyFocused.focus === 'function') {
				previouslyFocused.focus();
			}
		} catch {}
		opts.onClose?.();
	};

	let lastFilteredNav = [];
	const renderNav = () => {
		navList.innerHTML = '';
		const q = searchQuery.trim().toLowerCase();
		const navItems = typeof opts.navItems === 'function' ? (opts.navItems() || []) : (opts.navItems || []);
		const filtered = navItems.filter((item) => {
			if (!q) return true;
			const hay = `${item.label || ''} ${item.group || ''} ${item.keywords || ''}`.toLowerCase();
			return hay.includes(q);
		});
		lastFilteredNav = filtered;

		if (filtered.length === 0) {
			const empty = document.createElement('div');
			empty.className = 'tui-nav-empty';
			empty.textContent = 'No matching pages';
			navList.appendChild(empty);
			return;
		}

		let lastGroup = null;
		for (const item of filtered) {
			if (item.group && item.group !== lastGroup) {
				const g = document.createElement('div');
				g.className = 'tui-nav-group';
				g.textContent = item.group;
				navList.appendChild(g);
				lastGroup = item.group;
			}
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = `tui-nav-btn${activeTab === item.id ? ' tui-nav-active' : ''}`;

			const iconPart = item.icon ? `<i class="ti ${escapeHtml(item.icon)}" aria-hidden="true"></i>` : '';
			const badgeVal = typeof item.badge === 'function' ? item.badge() : item.badge;
			const badgePart = badgeVal !== undefined && badgeVal !== null && badgeVal !== ''
				? `<span class="tui-nav-badge">${escapeHtml(badgeVal)}</span>`
				: '';

			btn.innerHTML = `<span class="tui-nav-btn-main">${iconPart}<span>${escapeHtml(item.label)}</span></span>${badgePart}`;
			btn.addEventListener('click', () => {
				activeTab = item.id;
				rerender();
			});
			navList.appendChild(btn);
		}
	};

	let lastRenderedTab = null;
	const ctx = {
		setTab: (id) => {
			activeTab = id;
			scrollPane.scrollTop = 0;
			rerender();
		},
		rerender: () => rerender(),
		syncFooter: () => syncFooter(),
		close
	};

	const rerender = () => {
		const keepScroll = lastRenderedTab === activeTab ? scrollPane.scrollTop : 0;
		lastRenderedTab = activeTab;
		opts.onBeforeRender?.();
		renderNav();
		syncFooter();
		scrollPane.innerHTML = '';
		opts.renderPage(activeTab, scrollPane, ctx);
		scrollPane.scrollTop = keepScroll;
	};

	const footerButtons = [];
	for (const act of opts.footerActions || []) {
		const btn = createButton({
			label: typeof act.getLabel === 'function' ? act.getLabel() : act.label,
			icon: act.icon || '',
			title: act.title,
			variant: act.variant || 'default',
			onClick: () => act.onClick(ctx)
		});
		if (typeof act.isDisabled === 'function') {
			btn.disabled = Boolean(act.isDisabled());
		}
		footerButtons.push({ act, btn });
		footer.appendChild(btn);
	}

	const syncFooter = () => {
		if (footerNoteEl && typeof opts.footerNote === 'function') {
			footerNoteEl.textContent = opts.footerNote();
		}
		for (const { act, btn } of footerButtons) {
			if (typeof act.getLabel === 'function') {
				const lblEl = btn.querySelector('.tui-btn-lbl');
				if (lblEl) lblEl.textContent = act.getLabel();
				else btn.textContent = act.getLabel();
			}
			if (typeof act.isDisabled === 'function') {
				btn.disabled = Boolean(act.isDisabled());
			}
		}
	};

	closeBtn.addEventListener('click', close);
	searchInput.addEventListener('input', () => {
		searchQuery = searchInput.value;
		renderNav();
	});
	searchInput.addEventListener('keydown', (ev) => {
		if (ev.key === 'Enter' && lastFilteredNav.length > 0) {
			ev.preventDefault();
			ctx.setTab(lastFilteredNav[0].id);
		}
	});
	backdrop.addEventListener('mousedown', (ev) => {
		if (ev.target === backdrop) {
			if (hasActivePopover()) {
				closeActivePopover();
				return;
			}
			close();
		}
	});
	// Prevent Thymer's global editor bubble listener from intercepting Space in modal inputs
	backdrop.addEventListener('keydown', (ev) => {
		const tag = ev.target?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA') {
			ev.stopPropagation();
		}
	}, false);

	const onKeyDown = (ev) => {
		if (ev.key === 'Escape') {
			ev.preventDefault();
			ev.stopPropagation();
			if (hasActivePopover()) {
				closeActivePopover({ restoreFocus: true });
				return;
			}
			if (typeof opts.onBeforeEscape === 'function' && opts.onBeforeEscape() === true) {
				return;
			}
			close();
		}
	};
	document.addEventListener('keydown', onKeyDown, true);

	mainCol.appendChild(scrollPane);
	if (opts.footerNote || (opts.footerActions && opts.footerActions.length > 0)) {
		mainCol.appendChild(footer);
	}
	shell.append(closeBtn, navCol, mainCol);
	document.body.appendChild(backdrop);

	rerender();

	return {
		backdrop,
		close,
		rerender,
		syncFooter,
		setTab: ctx.setTab
	};
}
