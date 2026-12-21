/**
 * Compact Thymer-native modal dialog (for quick prompts, confirmations, URL inputs)
 * sharing the exact same visual language as the 2-column Settings shell.
 */

import { ensureThymerUIStyles } from './styles.js';
import { escapeHtml, createButton } from './components.js';
import { attachScrollLock } from './settings-shell.js';
import { hasActivePopover, closeActivePopover } from './pickers.js';

/**
 * Open a compact Thymer-native modal dialog.
 *
 * @param {{
 *   title: string,
 *   iconClass?: string,
 *   width?: number,
 *   renderBody: (bodyEl: HTMLElement, ctx: {close: () => void}) => void,
 *   actions?: Array<{label: string, variant?: 'default'|'primary'|'ghost', onClick: (ctx: {close: () => void}) => void}>,
 *   onClose?: () => void,
 *   ui?: any
 * }} opts
 * @returns {{backdrop: HTMLElement, close: () => void}}
 */
export function openDialog(opts) {
	ensureThymerUIStyles(opts.ui);

	let closed = false;
	const previouslyFocused = typeof document !== 'undefined' ? document.activeElement : null;

	const backdrop = document.createElement('div');
	backdrop.className = 'tui-backdrop';

	const dialog = document.createElement('div');
	dialog.className = 'tui-dialog';
	if (typeof opts.width === 'number') {
		dialog.style.width = `${opts.width}px`;
	}
	dialog.setAttribute('role', 'dialog');
	dialog.setAttribute('aria-modal', 'true');
	dialog.setAttribute('aria-label', opts.title);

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

	const closeBtn = document.createElement('button');
	closeBtn.type = 'button';
	closeBtn.className = 'tui-close-btn';
	closeBtn.setAttribute('aria-label', 'Close');
	closeBtn.textContent = '✕';
	closeBtn.addEventListener('click', close);

	const titleEl = document.createElement('div');
	titleEl.className = 'tui-dialog-title';
	const iconHtml = opts.iconClass ? `<i class="ti ${escapeHtml(opts.iconClass)}" aria-hidden="true"></i>` : '';
	titleEl.innerHTML = `${iconHtml}<span>${escapeHtml(opts.title)}</span>`;

	const bodyEl = document.createElement('div');
	bodyEl.className = 'tui-dialog-body';

	const ctx = { close };
	opts.renderBody(bodyEl, ctx);

	const actionsEl = document.createElement('div');
	actionsEl.className = 'tui-dialog-actions';
	for (const act of opts.actions || []) {
		actionsEl.appendChild(
			createButton({
				label: act.label,
				variant: act.variant || 'default',
				onClick: () => act.onClick(ctx)
			})
		);
	}

	dialog.append(closeBtn, titleEl, bodyEl);
	if (opts.actions && opts.actions.length > 0) {
		dialog.appendChild(actionsEl);
	}
	backdrop.appendChild(dialog);
	document.body.appendChild(backdrop);

	const onKeyDown = (ev) => {
		if (ev.key === 'Escape') {
			ev.preventDefault();
			ev.stopPropagation();
			if (hasActivePopover()) {
				closeActivePopover({ restoreFocus: true });
				return;
			}
			close();
		}
	};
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
	document.addEventListener('keydown', onKeyDown, true);

	return { backdrop, close };
}
