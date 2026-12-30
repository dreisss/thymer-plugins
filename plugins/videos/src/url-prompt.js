/**
 * Theme-native modal dialog for entering a video URL (triggered from Command Palette).
 * Powered by @shared/thymer-ui for consistent aesthetics across all plugins.
 */

import { openDialog } from '../../../shared/thymer-ui/index.js';

let activePromptClose = null;

export function closeActiveVideoUrlPrompt() {
	if (typeof activePromptClose === 'function') {
		const fn = activePromptClose;
		activePromptClose = null;
		fn(null);
	}
}

/**
 * Show a modal prompting the user to paste a video URL.
 * Resolves with the trimmed URL string, or null if canceled.
 *
 * @param {any} ui
 * @returns {Promise<string|null>}
 */
export function promptForVideoUrl(ui) {
	closeActiveVideoUrlPrompt();

	return new Promise((resolve) => {
		let resolved = false;
		let inputEl = null;
		let errorEl = null;
		let handle = null;

		const finish = (value) => {
			if (resolved) return;
			resolved = true;
			if (activePromptClose === finish) activePromptClose = null;
			handle?.close();
			resolve(value);
		};

		const submit = () => {
			const val = inputEl?.value?.trim() || '';
			if (!val) {
				if (errorEl) {
					errorEl.textContent = 'Please paste a video URL.';
					errorEl.style.display = 'block';
				}
				inputEl?.focus();
				return;
			}
			finish(val);
		};

		handle = openDialog({
			title: 'Add Video from URL',
			iconClass: 'ti-player-play',
			width: 520,
			ui,
			onClose: () => finish(null),
			renderBody: (bodyEl) => {
				inputEl = document.createElement('input');
				inputEl.className = 'tui-input';
				inputEl.type = 'url';
				inputEl.placeholder = 'https://youtu.be/...';
				inputEl.autocomplete = 'off';
				inputEl.spellcheck = false;

				errorEl = document.createElement('div');
				errorEl.className = 'tui-error';
				errorEl.style.display = 'none';

				const hint = document.createElement('div');
				hint.className = 'tui-hint';
				hint.textContent = 'Paste a YouTube or Vimeo link. Enter to create, Esc to cancel.';

				inputEl.addEventListener('keydown', (ev) => {
					if (ev.key === 'Enter') {
						ev.preventDefault();
						ev.stopPropagation();
						submit();
					}
				});

				bodyEl.append(inputEl, errorEl, hint);
				requestAnimationFrame(() => inputEl?.focus());
			},
			actions: [
				{
					label: 'Cancel',
					variant: 'ghost',
					onClick: () => finish(null)
				},
				{
					label: 'Create Video',
					variant: 'primary',
					onClick: () => submit()
				}
			]
		});

		activePromptClose = finish;
	});
}
