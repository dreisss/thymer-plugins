/**
 * Searchable & creatable pill-select helper for Habit Tracker
 * (delegates popover, search, keyboard navigation, and creation to shared/thymer-ui).
 */

import { renderIconHtml, closeActivePopover, openSelectPopover, CHECK_SVG } from '../../../shared/thymer-ui/index.js';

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
	const isMulti = habit.type === 'multiselect';
	const toSelectOpt = (o) => ({ value: o.id, label: o.label, color: o.color, icon: o.icon });

	openSelectPopover({
		triggerEl,
		getOptions: () => (habit.options || []).map(toSelectOpt),
		getValue,
		multiple: isMulti,
		sortSelectedFirst: true,
		header: 'Search option…',
		emptyText: 'No matching options.',
		emptyAllText: 'No options yet. Type to create one.',
		minWidth: 210,
		onChange: (next) => onChangeValue(next),
		onCreateOption: typeof onAddOption === 'function'
			? async (label) => {
				const created = await onAddOption(habit.id, label);
				if (!created) return null;
				if (!habit.options) habit.options = [];
				if (!habit.options.some((o) => o.id === created.id)) {
					habit.options.push(created);
				}
				return toSelectOpt(created);
			}
			: null,
		renderOption: (opt, isSelected) => {
			const main = document.createElement('span');
			main.className = 'tui-popover-item-main';
			if (isSelected) {
				const dotCheck = document.createElement('span');
				dotCheck.className = 'tht-dropdown-dot-check';
				dotCheck.innerHTML = CHECK_SVG;
				main.appendChild(dotCheck);
			}
			const pill = document.createElement('span');
			pill.className = 'tht-pill';
			pill.dataset.color = opt.color || 'blue';
			if (opt.icon) {
				const ic = document.createElement('span');
				ic.className = 'tht-pill-icon';
				ic.innerHTML = renderIconHtml(opt.icon);
				pill.appendChild(ic);
			}
			const lbl = document.createElement('span');
			lbl.textContent = opt.label;
			pill.appendChild(lbl);
			main.appendChild(pill);
			return main;
		},
		onClose
	});
}
