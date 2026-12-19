/**
 * Theme-native modal dialog for entering a video URL (triggered from Command Palette).
 * Uses Thymer's built-in CSS tokens so it adapts cleanly to any light/dark theme.
 */

let cssInjected = false;
let activePromptClose = null;

export function closeActiveVideoUrlPrompt() {
	if (typeof activePromptClose === 'function') {
		activePromptClose(null);
	}
	cssInjected = false;
}

export function injectVideosCSS(ui) {
	if (cssInjected || !ui || typeof ui.injectCSS !== 'function') return;
	cssInjected = true;
	ui.injectCSS(/* css */ `
		.tvid-backdrop {
			position: fixed;
			inset: 0;
			z-index: 9998;
			display: flex;
			align-items: flex-start;
			justify-content: center;
			padding-top: 18vh;
			background: color-mix(in srgb, #000 38%, transparent);
			backdrop-filter: blur(2px);
			animation: tvid-fade 100ms ease-out;
		}
		@keyframes tvid-fade {
			from { opacity: 0; }
			to { opacity: 1; }
		}
		.tvid-modal {
			width: 520px;
			max-width: calc(100vw - 32px);
			padding: 16px;
			border-radius: var(--modal-radius, 10px);
			background: var(--cards-bg, var(--panel-bg-color, #1e1e22));
			border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.12));
			box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4), 0 4px 12px rgba(0, 0, 0, 0.2);
			color: var(--text-default, #eee);
			font-family: var(--font-sans, inherit);
			box-sizing: border-box;
		}
		.tvid-title {
			display: flex;
			align-items: center;
			gap: 8px;
			font-size: 14px;
			font-weight: 600;
			margin: 0 0 10px;
			color: var(--text-default, #eee);
		}
		.tvid-input {
			width: 100%;
			height: 36px;
			padding: 0 10px;
			border-radius: var(--radius-normal, 6px);
			background: var(--input-bg-color, var(--panel-bg-color, #141417));
			border: var(--input-border, 1px solid var(--divider-color, rgba(255, 255, 255, 0.16)));
			color: var(--input-fg-color, var(--text-default, #eee));
			font-family: inherit;
			font-size: 13.5px;
			outline: none;
			box-sizing: border-box;
		}
		.tvid-input:focus {
			border: var(--input-border-focus, 1px solid var(--color-primary-500, #5b8cff));
		}
		.tvid-hint {
			margin: 8px 0 12px;
			font-size: 12px;
			color: var(--text-muted, #999);
		}
		.tvid-error {
			margin: 6px 0 0;
			font-size: 12px;
			color: var(--enum-red-fg, #e5484d);
		}
		.tvid-actions {
			display: flex;
			justify-content: flex-end;
			gap: 8px;
		}
		.tvid-btn {
			height: 32px;
			padding: 0 14px;
			border-radius: var(--button-radius, var(--radius-normal, 6px));
			font-family: inherit;
			font-size: 13px;
			font-weight: 500;
			cursor: pointer;
			border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.14));
			background: transparent;
			color: var(--text-default, #eee);
		}
		.tvid-btn:hover {
			background: var(--cards-hover-bg, rgba(255, 255, 255, 0.06));
		}
		.tvid-btn-primary {
			background: var(--button-primary-bg-color, var(--color-primary-500, #5b8cff));
			color: var(--button-primary-fg-color, #fff);
			border-color: var(--button-primary-border-color, transparent);
		}
		.tvid-btn-primary:hover {
			background: var(--button-primary-bg-hover-color, var(--color-primary-400, #4a7be8));
		}
	`);
}

/**
 * Show a modal prompting the user to paste a video URL.
 * Resolves with the trimmed URL string, or null if canceled.
 *
 * @param {any} ui
 * @returns {Promise<string|null>}
 */
export function promptForVideoUrl(ui) {
	injectVideosCSS(ui);

	return new Promise((resolve) => {
		const backdrop = document.createElement('div');
		backdrop.className = 'tvid-backdrop';

		const modal = document.createElement('div');
		modal.className = 'tvid-modal';
		modal.setAttribute('role', 'dialog');
		modal.setAttribute('aria-modal', 'true');
		modal.setAttribute('aria-label', 'Add Video from URL');

		const title = document.createElement('div');
		title.className = 'tvid-title';
		title.innerHTML = '<i class="ti ti-player-play" aria-hidden="true"></i><span>Add Video from URL</span>';

		const input = document.createElement('input');
		input.className = 'tvid-input';
		input.type = 'url';
		input.placeholder = 'https://youtu.be/...';
		input.autocomplete = 'off';
		input.spellcheck = false;

		const hint = document.createElement('div');
		hint.className = 'tvid-hint';
		hint.textContent = 'Paste a YouTube or Vimeo link. Enter to create, Esc to cancel.';

		const error = document.createElement('div');
		error.className = 'tvid-error';
		error.style.display = 'none';

		const actions = document.createElement('div');
		actions.className = 'tvid-actions';

		const cancelBtn = document.createElement('button');
		cancelBtn.className = 'tvid-btn';
		cancelBtn.type = 'button';
		cancelBtn.textContent = 'Cancel';

		const submitBtn = document.createElement('button');
		submitBtn.className = 'tvid-btn tvid-btn-primary';
		submitBtn.type = 'button';
		submitBtn.textContent = 'Create Video';

		actions.append(cancelBtn, submitBtn);
		modal.append(title, input, error, hint, actions);
		backdrop.appendChild(modal);
		document.body.appendChild(backdrop);

		let closed = false;
		const close = (value) => {
			if (closed) return;
			closed = true;
			if (activePromptClose === close) activePromptClose = null;
			document.removeEventListener('keydown', onKeyDown, true);
			backdrop.remove();
			resolve(value);
		};
		activePromptClose = close;

		const submit = () => {
			const val = input.value.trim();
			if (!val) {
				error.textContent = 'Please paste a video URL.';
				error.style.display = 'block';
				input.focus();
				return;
			}
			close(val);
		};

		const onKeyDown = (ev) => {
			if (ev.key === 'Escape') {
				ev.preventDefault();
				ev.stopPropagation();
				close(null);
			} else if (ev.key === 'Enter' && document.activeElement === input) {
				ev.preventDefault();
				ev.stopPropagation();
				submit();
			}
		};

		cancelBtn.addEventListener('click', () => close(null));
		submitBtn.addEventListener('click', submit);
		backdrop.addEventListener('mousedown', (ev) => {
			if (ev.target === backdrop) close(null);
		});
		document.addEventListener('keydown', onKeyDown, true);

		requestAnimationFrame(() => input.focus());
	});
}
