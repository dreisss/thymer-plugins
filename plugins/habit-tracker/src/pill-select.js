/**
 * Standalone searchable & creatable pill-select widget for Habit Tracker
 * (shared across Tracker, Activities, and Planner).
 */

import { renderIconHtml, mountPopover, closeActivePopover, escapeHtml } from '../../../shared/thymer-ui/index.js';

const CHECK_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.4 6.3L4.9 8.8L9.6 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PLUS_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M6 2.5v7M2.5 6h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

function resolveOption(habit, optId) {
	const found = (habit.options || []).find((o) => o.id === optId);
	if (found) return found;
	return { id: optId, label: optId, color: 'blue' };
}

export function renderSelectTriggerContent(triggerEl, habit, value, onRemoveId = null) {
	triggerEl.innerHTML = '';
	const selectedIds = habit.type === 'multiselect'
		? (Array.isArray(value) ? value : [])
		: (typeof value === 'string' && value ? [value] : []);

	if (selectedIds.length === 0) {
		const ph = document.createElement('span');
		ph.className = 'tht-placeholder';
		ph.textContent = habit.type === 'multiselect' ? 'Select options' : 'Select option';
		triggerEl.appendChild(ph);
		return;
	}

	for (const id of selectedIds) {
		const opt = resolveOption(habit, id);
		const pill = document.createElement('span');
		pill.className = 'tht-pill';
		pill.dataset.color = opt.color;

		if (opt.icon) {
			const ic = document.createElement('span');
			ic.className = 'tht-pill-icon';
			ic.innerHTML = renderIconHtml(opt.icon);
			pill.appendChild(ic);
		}

		const txt = document.createElement('span');
		txt.textContent = opt.label;
		pill.appendChild(txt);

		if (typeof onRemoveId === 'function') {
			const rm = document.createElement('span');
			rm.className = 'tht-pill-remove';
			rm.textContent = '×';
			rm.title = `Remove ${opt.label}`;
			rm.addEventListener('click', (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				onRemoveId(id);
			});
			pill.appendChild(rm);
		}

		triggerEl.appendChild(pill);
	}
}

export function openSelectDropdown({ triggerEl, habit, getValue, onChangeValue, onAddOption, onClose }) {
	closeActivePopover();

	const menu = document.createElement('div');
	menu.className = 'tht-dropdown';
	menu.setAttribute('role', 'listbox');

	const addRow = document.createElement('div');
	addRow.className = 'tht-dropdown-add';

	const addInput = document.createElement('input');
	addInput.type = 'text';
	addInput.className = 'tht-dropdown-input';
	addInput.placeholder = 'Search option…';
	addInput.autocomplete = 'off';

	const list = document.createElement('div');
	list.className = 'tht-dropdown-list tui-scroll';

	let hiIndex = -1;
	let filteredOptions = [];
	let optionButtons = [];

	const toggleOption = (opt) => {
		const currentVal = getValue();
		const selectedSet = new Set(
			habit.type === 'multiselect'
				? (Array.isArray(currentVal) ? currentVal : [])
				: (typeof currentVal === 'string' && currentVal ? [currentVal] : [])
		);
		if (habit.type === 'multiselect') {
			const next = new Set(selectedSet);
			if (next.has(opt.id)) next.delete(opt.id);
			else next.add(opt.id);
			onChangeValue([...next]);
			renderOptions();
		} else {
			const next = selectedSet.has(opt.id) ? '' : opt.id;
			onChangeValue(next);
			closeActivePopover();
		}
	};

	const syncHighlight = () => {
		optionButtons.forEach((b, idx) => {
			b.classList.toggle('is-highlighted', idx === hiIndex);
		});
		if (hiIndex >= 0 && optionButtons[hiIndex]) {
			optionButtons[hiIndex].scrollIntoView?.({ block: 'nearest' });
		}
	};

	let adding = false;
	const commitAdd = async (explicitLabel = null) => {
		if (adding) return;
		const label = (explicitLabel !== null ? String(explicitLabel) : addInput.value).trim();
		if (!label) return;
		adding = true;
		try {
			const created = await onAddOption(habit.id, label);
			addInput.value = '';
			if (!created) return;
			if (!habit.options) habit.options = [];
			if (!habit.options.some((o) => o.id === created.id)) {
				habit.options.push(created);
			}
			if (habit.type === 'multiselect') {
				const cur = Array.isArray(getValue()) ? getValue() : [];
				if (!cur.includes(created.id)) onChangeValue([...cur, created.id]);
				renderOptions();
			} else {
				onChangeValue(created.id);
				closeActivePopover();
			}
		} finally {
			adding = false;
		}
	};

	const renderOptions = () => {
		list.innerHTML = '';
		optionButtons = [];
		const currentVal = getValue();
		const selectedSet = new Set(
			habit.type === 'multiselect'
				? (Array.isArray(currentVal) ? currentVal : [])
				: (typeof currentVal === 'string' && currentVal ? [currentVal] : [])
		);

		const allOptions = habit.options || [];
		const rawQ = addInput.value.trim();
		const q = rawQ.toLowerCase();
		const matching = q
			? allOptions.filter((o) => String(o.label || '').toLowerCase().includes(q))
			: [...allOptions];
		filteredOptions = [
			...matching.filter((o) => selectedSet.has(o.id)),
			...matching.filter((o) => !selectedSet.has(o.id))
		];
		if (hiIndex >= filteredOptions.length) hiIndex = filteredOptions.length - 1;
		if (q && filteredOptions.length > 0 && hiIndex < 0) hiIndex = 0;

		const hasExact = q && allOptions.some((o) => String(o.label || '').trim().toLowerCase() === q);
		const canCreate = Boolean(q && !hasExact && typeof onAddOption === 'function');

		if (filteredOptions.length === 0 && !canCreate) {
			const empty = document.createElement('div');
			empty.className = 'tht-empty-hint';
			empty.style.padding = '6px 8px';
			empty.textContent = allOptions.length === 0 ? 'No options yet. Type to create one.' : 'No matching options.';
			list.appendChild(empty);
		}

		filteredOptions.forEach((opt, idx) => {
			const isSel = selectedSet.has(opt.id);
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'tht-dropdown-item';
			if (isSel) btn.classList.add('is-selected');
			if (idx === hiIndex) btn.classList.add('is-highlighted');

			if (isSel) {
				const dotCheck = document.createElement('span');
				dotCheck.className = 'tht-dropdown-dot-check';
				dotCheck.innerHTML = CHECK_SVG;
				btn.appendChild(dotCheck);
			}

			const pill = document.createElement('span');
			pill.className = 'tht-pill';
			pill.dataset.color = opt.color;
			if (opt.icon) {
				const ic = document.createElement('span');
				ic.className = 'tht-pill-icon';
				ic.innerHTML = renderIconHtml(opt.icon);
				pill.appendChild(ic);
			}
			const lbl = document.createElement('span');
			lbl.textContent = opt.label;
			pill.appendChild(lbl);
			btn.appendChild(pill);

			btn.addEventListener('click', (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				toggleOption(opt);
			});
			list.appendChild(btn);
			optionButtons.push(btn);
		});

		if (canCreate) {
			const createBtn = document.createElement('button');
			createBtn.type = 'button';
			createBtn.className = `tht-dropdown-item${filteredOptions.length === 0 ? ' is-highlighted' : ''}`;
			createBtn.innerHTML = `<span class="tht-dropdown-create">${PLUS_SVG}<span>Create "<strong>${escapeHtml(rawQ)}</strong>"</span></span>`;
			createBtn.addEventListener('click', (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				commitAdd(rawQ);
			});
			list.appendChild(createBtn);
		}
	};

	addInput.addEventListener('input', () => {
		hiIndex = 0;
		renderOptions();
	});

	addInput.addEventListener('keydown', (ev) => {
		ev.stopPropagation();
		if (ev.key === 'ArrowDown' && filteredOptions.length > 0) {
			ev.preventDefault();
			hiIndex = (hiIndex + 1) % filteredOptions.length;
			syncHighlight();
		} else if (ev.key === 'ArrowUp' && filteredOptions.length > 0) {
			ev.preventDefault();
			hiIndex = hiIndex <= 0 ? filteredOptions.length - 1 : hiIndex - 1;
			syncHighlight();
		} else if (ev.key === 'Enter') {
			ev.preventDefault();
			if (filteredOptions[hiIndex]) {
				toggleOption(filteredOptions[hiIndex]);
			} else if (addInput.value.trim()) {
				commitAdd();
			}
		} else if (ev.key === 'Escape') {
			ev.preventDefault();
			closeActivePopover();
			try { triggerEl.focus?.(); } catch {}
		}
	});

	addRow.appendChild(addInput);
	menu.append(addRow, list);
	renderOptions();

	const onMenuKeyDown = (ev) => {
		if (ev.key === 'ArrowDown' && filteredOptions.length > 0) {
			ev.preventDefault();
			ev.stopPropagation();
			hiIndex = (hiIndex + 1) % filteredOptions.length;
			syncHighlight();
			return true;
		}
		if (ev.key === 'ArrowUp' && filteredOptions.length > 0) {
			ev.preventDefault();
			ev.stopPropagation();
			hiIndex = hiIndex <= 0 ? filteredOptions.length - 1 : hiIndex - 1;
			syncHighlight();
			return true;
		}
		if (ev.key === 'Enter' && ev.target !== addInput && filteredOptions[hiIndex]) {
			ev.preventDefault();
			ev.stopPropagation();
			toggleOption(filteredOptions[hiIndex]);
			return true;
		}
		return false;
	};

	mountPopover(menu, triggerEl, {
		onClose,
		closeOnScroll: true,
		onKeyDown: onMenuKeyDown
	});

	const isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth <= 640);
	if (!isCoarse) {
		requestAnimationFrame(() => addInput.focus());
	}
}
