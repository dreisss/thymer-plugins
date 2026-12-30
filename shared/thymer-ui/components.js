/**
 * Reusable DOM primitives following Thymer's native Settings aesthetic.
 */

export const CHECK_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.4 6.3L4.9 8.8L9.6 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const PLUS_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M6 2.5v7M2.5 6h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
export const GRIP_SVG = '<svg viewBox="0 0 12 16" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="3.5" r="1.15"/><circle cx="8.5" cy="3.5" r="1.15"/><circle cx="3.5" cy="8" r="1.15"/><circle cx="8.5" cy="8" r="1.15"/><circle cx="3.5" cy="12.5" r="1.15"/><circle cx="8.5" cy="12.5" r="1.15"/></svg>';

export function createCheckbox({ checked = false, label = '', className = '', onChange } = {}) {
	let isChecked = Boolean(checked);
	const el = document.createElement('button');
	el.type = 'button';
	el.className = `tui-check${isChecked ? ' is-checked' : ''}${className ? ` ${className}` : ''}`;
	el.setAttribute('role', 'checkbox');
	el.setAttribute('aria-checked', String(isChecked));
	if (label) el.setAttribute('aria-label', label);
	el.innerHTML = CHECK_SVG;

	const setChecked = (next) => {
		isChecked = Boolean(next);
		el.classList.toggle('is-checked', isChecked);
		el.setAttribute('aria-checked', String(isChecked));
	};

	if (typeof onChange === 'function') {
		el.addEventListener('click', (ev) => {
			ev.stopPropagation();
			setChecked(!isChecked);
			onChange(isChecked, ev);
		});
	}

	return { el, isChecked: () => isChecked, setChecked };
}

export function escapeHtml(str) {
	return String(str ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}

/**
 * Create a standard Settings page header (20px title + muted description).
 * @param {string} title
 * @param {string} [description]
 * @returns {DocumentFragment}
 */
export function createPageHeader(title, description = '') {
	const frag = document.createDocumentFragment();
	const h = document.createElement('h2');
	h.className = 'tui-page-title';
	h.textContent = title;
	frag.appendChild(h);

	if (description) {
		const p = document.createElement('p');
		p.className = 'tui-page-desc';
		p.textContent = description;
		frag.appendChild(p);
	}
	return frag;
}

/**
 * Create a 2-column radio card selector (matching Thymer's native Settings option cards).
 * @param {{
 *   title: string,
 *   description?: string,
 *   value: any,
 *   options: Array<{label: string, value: any}>,
 *   onChange: (nextVal: any) => void
 * }} opts
 * @returns {HTMLElement}
 */
export function createRadioGroup({ title, description = '', value, options, onChange }) {
	const block = document.createElement('div');
	block.className = 'tui-field-block';

	const label = document.createElement('div');
	label.className = 'tui-field-label';
	label.textContent = title;
	block.appendChild(label);

	const grid = document.createElement('div');
	grid.className = 'tui-option-grid';

	for (const opt of options) {
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = `tui-option-card${value === opt.value ? ' tui-option-active' : ''}`;
		btn.innerHTML = `<span class="tui-radio-dot"></span><span>${escapeHtml(opt.label)}</span>`;
		btn.addEventListener('click', () => onChange(opt.value));
		grid.appendChild(btn);
	}

	block.appendChild(grid);

	if (description) {
		const desc = document.createElement('div');
		desc.className = 'tui-page-desc';
		desc.style.marginTop = '8px';
		desc.style.marginBottom = '0';
		desc.textContent = description;
		block.appendChild(desc);
	}

	return block;
}

/**
 * Create a native Thymer toggle switch row (title + muted description on left, pill switch on right).
 * @param {{
 *   title: string,
 *   description?: string,
 *   checked: boolean,
 *   onChange: (nextVal: boolean) => void
 * }} opts
 * @returns {HTMLElement}
 */
export function createToggleRow({ title, description = '', checked = false, onChange }) {
	const row = document.createElement('div');
	row.className = 'tui-toggle-row';

	const textWrap = document.createElement('div');
	textWrap.className = 'tui-toggle-text';

	const titleEl = document.createElement('div');
	titleEl.className = 'tui-toggle-title';
	titleEl.textContent = title;
	textWrap.appendChild(titleEl);

	if (description) {
		const descEl = document.createElement('div');
		descEl.className = 'tui-toggle-desc';
		descEl.textContent = description;
		textWrap.appendChild(descEl);
	}

	const sw = document.createElement('button');
	sw.type = 'button';
	sw.className = `tui-switch${checked ? ' is-on' : ''}`;
	sw.setAttribute('role', 'switch');
	sw.setAttribute('aria-checked', String(Boolean(checked)));
	sw.setAttribute('aria-label', title);
	sw.innerHTML = '<span class="tui-switch-thumb"></span>';

	let isOn = Boolean(checked);
	sw.addEventListener('click', () => {
		isOn = !isOn;
		sw.classList.toggle('is-on', isOn);
		sw.setAttribute('aria-checked', String(isOn));
		if (typeof onChange === 'function') onChange(isOn);
	});

	row.append(textWrap, sw);
	return row;
}

/**
 * Create a dashed empty-state hint box.
 * @param {string} text
 * @returns {HTMLElement}
 */
export function createEmptyHint(text) {
	const el = document.createElement('div');
	el.className = 'tui-empty-hint';
	el.textContent = text;
	return el;
}

/**
 * Create a themed button (`default` | `primary` | `ghost` | `danger`), with optional Tabler icon.
 * @param {{label: string, icon?: string, variant?: 'default'|'primary'|'ghost'|'danger', onClick?: (ev: MouseEvent) => void, title?: string, disabled?: boolean}} opts
 * @returns {HTMLButtonElement}
 */
export function createButton({ label, icon = '', variant = 'default', onClick, title, disabled = false }) {
	const btn = document.createElement('button');
	btn.type = 'button';
	const baseClass = variant === 'primary'
		? 'tui-btn tui-btn-primary'
		: variant === 'ghost'
			? 'tui-btn tui-btn-ghost'
			: variant === 'danger'
				? 'tui-btn tui-btn-danger'
				: 'tui-btn';
	btn.className = icon ? `${baseClass} tui-btn-has-icon` : baseClass;
	if (icon) {
		btn.innerHTML = `<i class="ti ${escapeHtml(icon)}" aria-hidden="true"></i><span class="tui-btn-lbl">${escapeHtml(label)}</span>`;
		btn.setAttribute('aria-label', label);
		btn.title = title || label;
	} else {
		btn.textContent = label;
		if (title) btn.title = title;
	}
	if (disabled) btn.disabled = true;
	if (typeof onClick === 'function') btn.addEventListener('click', onClick);
	return btn;
}

/**
 * Create a line-numbered code editor box.
 * @param {{value: string, placeholder?: string, onInput?: (val: string) => void}} opts
 * @returns {HTMLElement}
 */
export function createCodeEditor({ value = '', placeholder = '', onInput }) {
	const wrap = document.createElement('div');
	wrap.className = 'tui-code-editor';

	const gutter = document.createElement('div');
	gutter.className = 'tui-code-gutter';

	const ta = document.createElement('textarea');
	ta.className = 'tui-code-textarea';
	ta.value = value;
	ta.placeholder = placeholder;
	ta.spellcheck = false;

	const syncGutter = () => {
		const count = Math.max(12, ta.value.split('\n').length + 1);
		gutter.textContent = Array.from({ length: count }, (_, i) => String(i + 1)).join('\n');
	};
	syncGutter();

	ta.addEventListener('input', () => {
		syncGutter();
		if (typeof onInput === 'function') onInput(ta.value);
	});
	ta.addEventListener('scroll', () => {
		gutter.scrollTop = ta.scrollTop;
	}, { passive: true });

	wrap.append(gutter, ta);
	return wrap;
}
