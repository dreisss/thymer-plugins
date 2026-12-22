/**
 * Shared modal shell lifecycle for Thymer-native modals & dialogs.
 * Owns: backdrop, scroll lock, focus capture/restoration, layered Escape dismissal,
 * Space-key isolation in inputs, and optional single-instance replacement groups.
 */

import { ensureThymerUIStyles } from './styles.js';
import { attachScrollLock } from './scroll-lock.js';
import { hasActivePopover, closeActivePopover } from './pickers.js';

const activeGroupModals = new Map();

export function closeModalGroup(groupName) {
	const handle = activeGroupModals.get(groupName);
	if (handle) {
		activeGroupModals.delete(groupName);
		handle.close();
	}
}

/**
 * Create and mount a modal backdrop + shell with standard Thymer modal lifecycle.
 *
 * @param {{
 *   shellEl: HTMLElement,
 *   backdropClass?: string,
 *   replaceGroup?: string,
 *   onBeforeEscape?: () => boolean,
 *   onClose?: () => void,
 *   ui?: any
 * }} opts
 * @returns {{ backdrop: HTMLElement, close: () => void, isClosed: () => boolean }}
 */
export function createModalShell(opts) {
	ensureThymerUIStyles(opts.ui);

	if (opts.replaceGroup) {
		closeModalGroup(opts.replaceGroup);
	}

	let closed = false;
	const previouslyFocused = typeof document !== 'undefined' ? document.activeElement : null;

	const backdrop = document.createElement('div');
	backdrop.className = opts.backdropClass ? `tui-backdrop ${opts.backdropClass}` : 'tui-backdrop';
	backdrop.appendChild(opts.shellEl);

	const releaseScrollLock = attachScrollLock(backdrop);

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

	const close = () => {
		if (closed) return;
		closed = true;
		if (opts.replaceGroup && activeGroupModals.get(opts.replaceGroup) === handle) {
			activeGroupModals.delete(opts.replaceGroup);
		}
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
	document.body.appendChild(backdrop);

	const handle = {
		backdrop,
		close,
		isClosed: () => closed
	};

	if (opts.replaceGroup) {
		activeGroupModals.set(opts.replaceGroup, handle);
	}

	return handle;
}
