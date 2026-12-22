/**
 * Compact Thymer-native modal dialog (for quick prompts, confirmations, URL inputs)
 * sharing the exact same visual language as the 2-column Settings shell.
 */

import { escapeHtml, createButton } from './components.js';
import { createModalShell } from './modal-shell.js';

/**
 * Open a compact Thymer-native modal dialog.
 *
 * @param {{
 *   title: string,
 *   iconClass?: string,
 *   width?: number,
 *   replaceGroup?: string,
 *   renderBody: (bodyEl: HTMLElement, ctx: {close: () => void}) => void,
 *   actions?: Array<{label: string, variant?: 'default'|'primary'|'ghost', onClick: (ctx: {close: () => void}) => void}>,
 *   onClose?: () => void,
 *   ui?: any
 * }} opts
 * @returns {{backdrop: HTMLElement, close: () => void}}
 */
export function openDialog(opts) {
	const dialog = document.createElement('div');
	dialog.className = 'tui-dialog';
	if (typeof opts.width === 'number') {
		dialog.style.width = `${opts.width}px`;
	}
	dialog.setAttribute('role', 'dialog');
	dialog.setAttribute('aria-modal', 'true');
	dialog.setAttribute('aria-label', opts.title);

	let modal = null;
	const close = () => modal?.close();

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

	modal = createModalShell({
		shellEl: dialog,
		replaceGroup: opts.replaceGroup,
		onClose: opts.onClose,
		ui: opts.ui
	});

	return { backdrop: modal.backdrop, close };
}
