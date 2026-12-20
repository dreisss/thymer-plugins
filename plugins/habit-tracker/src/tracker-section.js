/**
 * Renders and manages the collapsible "Tracker" section embedded above "Upcoming"
 * inside each daily Journal (BuJo) page.
 */

import {
	computeDayProgress,
	getVisibleGroupsForDay
} from './schema.js';
import { setIconContent, renderIconHtml } from '../../../shared/thymer-ui/index.js';

const CHECK_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.4 6.3L4.9 8.8L9.6 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

let activeDropdownCleanup = null;

export function closeActiveTrackerDropdown() {
	if (typeof activeDropdownCleanup === 'function') {
		activeDropdownCleanup();
		activeDropdownCleanup = null;
	}
}

/**
 * Resolve display metadata for a stored option ID (gracefully handles removed options).
 * @param {any} habit
 * @param {string} optId
 * @returns {{id: string, label: string, color: string}}
 */
function resolveOption(habit, optId) {
	const found = (habit.options || []).find((o) => o.id === optId);
	if (found) return found;
	return { id: optId, label: optId, color: 'blue' };
}

/**
 * Render select/multiselect pill chips inside a trigger button.
 * @param {HTMLElement} triggerEl
 * @param {any} habit
 * @param {any} value
 */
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

/**
 * Open a floating theme-native dropdown for a select or multiselect habit.
 */
export function openSelectDropdown({ triggerEl, habit, getValue, onChangeValue, onAddOption }) {
	closeActiveTrackerDropdown();

	const menu = document.createElement('div');
	menu.className = 'tht-dropdown';
	menu.setAttribute('role', 'listbox');

	const list = document.createElement('div');
	list.className = 'tht-dropdown-list tui-scroll';

	const renderOptions = () => {
		list.innerHTML = '';
		const currentVal = getValue();
		const selectedSet = new Set(
			habit.type === 'multiselect'
				? (Array.isArray(currentVal) ? currentVal : [])
				: (typeof currentVal === 'string' && currentVal ? [currentVal] : [])
		);

		const options = habit.options || [];
		if (options.length === 0) {
			const empty = document.createElement('div');
			empty.className = 'tht-empty-hint';
			empty.style.padding = '6px 8px';
			empty.textContent = 'No options yet. Add one below.';
			list.appendChild(empty);
		}

		for (const opt of options) {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'tht-dropdown-item';
			if (selectedSet.has(opt.id)) btn.classList.add('is-selected');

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

			const check = document.createElement('span');
			check.className = 'tht-dropdown-check';
			check.textContent = '✓';

			btn.append(pill, check);
			btn.addEventListener('click', (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				if (habit.type === 'multiselect') {
					const next = new Set(selectedSet);
					if (next.has(opt.id)) next.delete(opt.id);
					else next.add(opt.id);
					onChangeValue([...next]);
					renderOptions();
				} else {
					const next = selectedSet.has(opt.id) ? '' : opt.id;
					onChangeValue(next);
					closeActiveTrackerDropdown();
				}
			});
			list.appendChild(btn);
		}
	};

	const addRow = document.createElement('div');
	addRow.className = 'tht-dropdown-add';

	const addInput = document.createElement('input');
	addInput.type = 'text';
	addInput.className = 'tht-dropdown-input';
	addInput.placeholder = 'Add option…';
	addInput.autocomplete = 'off';

	const commitAdd = async () => {
		const label = addInput.value.trim();
		if (!label) return;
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
			closeActiveTrackerDropdown();
		}
	};

	addInput.addEventListener('keydown', (ev) => {
		if (ev.key === 'Enter') {
			ev.preventDefault();
			ev.stopPropagation();
			commitAdd();
		} else if (ev.key === 'Escape') {
			ev.preventDefault();
			ev.stopPropagation();
			closeActiveTrackerDropdown();
		}
	});

	addRow.appendChild(addInput);
	menu.append(list, addRow);
	document.body.appendChild(menu);
	renderOptions();

	// Position relative to trigger within viewport bounds
	const rect = triggerEl.getBoundingClientRect();
	const menuRect = menu.getBoundingClientRect();
	const spaceBelow = window.innerHeight - rect.bottom;
	const top = spaceBelow >= menuRect.height + 10
		? rect.bottom + 4
		: Math.max(8, rect.top - menuRect.height - 4);
	const left = Math.min(Math.max(8, rect.left), window.innerWidth - menuRect.width - 8);
	menu.style.top = `${Math.round(top)}px`;
	menu.style.left = `${Math.round(left)}px`;

	const onPointerDownOutside = (ev) => {
		if (menu.contains(ev.target) || triggerEl.contains(ev.target)) return;
		closeActiveTrackerDropdown();
	};
	const onKeyDown = (ev) => {
		if (ev.key === 'Escape') {
			ev.preventDefault();
			ev.stopPropagation();
			closeActiveTrackerDropdown();
		}
	};
	const onScroll = (ev) => {
		if (menu.contains(ev.target)) return;
		closeActiveTrackerDropdown();
	};

	document.addEventListener('pointerdown', onPointerDownOutside, true);
	document.addEventListener('keydown', onKeyDown, true);
	window.addEventListener('scroll', onScroll, true);

	activeDropdownCleanup = () => {
		document.removeEventListener('pointerdown', onPointerDownOutside, true);
		document.removeEventListener('keydown', onKeyDown, true);
		window.removeEventListener('scroll', onScroll, true);
		menu.remove();
	};
}

/**
 * Create the complete collapsible Tracker DOM container for a Journal day record.
 *
 * @param {{
 *   recordGuid: string,
 *   catalog: any,
 *   values: Record<string, any>,
 *   collapsed: boolean,
 *   collapsedGroups: Set<string>,
 *   onToggleSection: () => void,
 *   onToggleGroup: (groupId: string) => void,
 *   onValueChange: (habitId: string, nextValue: any) => void,
 *   onAddOption: (habitId: string, label: string) => Promise<{id: string, label: string, color: string} | null>,
 *   onOpenManage: () => void
 * }} opts
 * @returns {HTMLElement}
 */
export function createTrackerSection(opts) {
	const {
		recordGuid,
		catalog,
		streaks = {},
		collapsed,
		collapsedGroups,
		onToggleSection,
		onToggleGroup,
		onValueChange,
		onAddOption,
		onOpenManage,
		onOpenReports
	} = opts;

	const values = { ...(opts.values || {}) };

	const container = document.createElement('div');
	container.className = 'tht-container';
	if (collapsed) container.classList.add('is-collapsed');
	container.dataset.recordGuid = recordGuid;

	// Header (matches Upcoming collapsible heading style)
	const header = document.createElement('div');
	header.className = 'tht-header';

	const toggleBtn = document.createElement('button');
	toggleBtn.type = 'button';
	toggleBtn.className = 'tht-toggle';

	const caret = document.createElement('span');
	caret.className = 'tht-caret';
	caret.setAttribute('aria-hidden', 'true');

	const titleSpan = document.createElement('span');
	titleSpan.textContent = 'Tracker';

	const badge = document.createElement('span');
	badge.className = 'tht-badge';

	const refreshBadge = () => {
		const { done, total } = computeDayProgress(catalog, values);
		if (total === 0) {
			badge.style.display = 'none';
			return;
		}
		badge.style.display = '';
		badge.textContent = `${done}/${total}`;
		badge.classList.toggle('is-complete', done === total && total > 0);
	};
	refreshBadge();

	toggleBtn.append(caret, titleSpan, badge);
	toggleBtn.addEventListener('click', (ev) => {
		ev.preventDefault();
		ev.stopPropagation();
		container.classList.toggle('is-collapsed');
		onToggleSection();
	});

	const actions = document.createElement('div');
	actions.className = 'tht-header-actions';

	if (typeof onOpenReports === 'function') {
		const reportsBtn = document.createElement('button');
		reportsBtn.type = 'button';
		reportsBtn.className = 'tht-icon-btn';
		reportsBtn.title = 'Habit overview & reports';
		reportsBtn.setAttribute('aria-label', 'Habit overview & reports');
		reportsBtn.innerHTML = '<i class="ti ti-chart-bar" aria-hidden="true"></i>';
		reportsBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			onOpenReports();
		});
		actions.appendChild(reportsBtn);
	}

	const manageBtn = document.createElement('button');
	manageBtn.type = 'button';
	manageBtn.className = 'tht-icon-btn';
	manageBtn.title = 'Manage habits';
	manageBtn.setAttribute('aria-label', 'Manage habits');
	manageBtn.innerHTML = '<i class="ti ti-settings" aria-hidden="true"></i>';
	manageBtn.addEventListener('click', (ev) => {
		ev.preventDefault();
		ev.stopPropagation();
		onOpenManage();
	});

	actions.appendChild(manageBtn);
	header.append(toggleBtn, actions);

	const body = document.createElement('div');
	body.className = 'tht-body';

	const emitChange = (habitId, nextVal) => {
		values[habitId] = nextVal;
		refreshBadge();
		onValueChange(habitId, nextVal);
	};

	const visibleGroups = getVisibleGroupsForDay(catalog, values);
	if (visibleGroups.length === 0) {
		const empty = document.createElement('div');
		empty.className = 'tht-empty-hint';
		empty.textContent = 'No active habits yet. Click the gear icon to add habits.';
		body.appendChild(empty);
	} else {
		for (const { group, habits } of visibleGroups) {
			const groupEl = document.createElement('div');
			groupEl.className = 'tht-group';
			if (collapsedGroups.has(group.id)) groupEl.classList.add('is-collapsed');

			const groupBtn = document.createElement('button');
			groupBtn.type = 'button';
			groupBtn.className = 'tht-group-toggle';

			const gCaret = document.createElement('span');
			gCaret.className = 'tht-caret';
			gCaret.setAttribute('aria-hidden', 'true');

			const gIcon = document.createElement('span');
			gIcon.className = 'tht-group-icon';
			setIconContent(gIcon, group.icon);

			const gName = document.createElement('span');
			gName.textContent = group.name;

			groupBtn.append(gCaret, gIcon, gName);
			groupBtn.addEventListener('click', (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				groupEl.classList.toggle('is-collapsed');
				onToggleGroup(group.id);
			});

			const rowsEl = document.createElement('div');
			rowsEl.className = 'tht-group-rows';

			for (const habit of habits) {
				rowsEl.appendChild(buildHabitRow(habit, values, emitChange, onAddOption, streaks[habit.id] || 0));
			}

			groupEl.append(groupBtn, rowsEl);
			body.appendChild(groupEl);
		}
	}

	container.append(header, body);
	return container;
}

function buildHabitRow(habit, values, emitChange, onAddOption, streakCount = 0) {
	const row = document.createElement('div');
	row.className = 'tht-row';
	if (!habit.active) row.classList.add('is-archived');

	const label = document.createElement('div');
	label.className = 'tht-label';

	const icon = document.createElement('span');
	icon.className = 'tht-habit-icon';
	setIconContent(icon, habit.icon);

	const name = document.createElement('span');
	name.className = 'tht-habit-name';
	name.textContent = habit.name;
	name.title = habit.name;

	label.append(icon, name);
	if (streakCount >= 2 && habit.active) {
		const streakEl = document.createElement('span');
		streakEl.className = 'tht-streak-pill';
		streakEl.title = `${streakCount}-day streak`;
		streakEl.innerHTML = `<i class="ti ti-flame" aria-hidden="true"></i>${streakCount}`;
		label.appendChild(streakEl);
	}
	if (!habit.active) {
		const archived = document.createElement('span');
		archived.className = 'tht-archived-tag';
		archived.textContent = 'archived';
		label.appendChild(archived);
	}

	const control = document.createElement('div');
	control.className = 'tht-control';

	if (habit.type === 'checkbox') {
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'tht-check';
		btn.setAttribute('role', 'checkbox');
		const isChecked = values[habit.id] === true;
		btn.classList.toggle('is-checked', isChecked);
		btn.setAttribute('aria-checked', String(isChecked));
		btn.setAttribute('aria-label', habit.name);
		btn.innerHTML = CHECK_SVG;

		const toggleCheckbox = (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			const next = values[habit.id] !== true;
			btn.classList.toggle('is-checked', next);
			btn.setAttribute('aria-checked', String(next));
			emitChange(habit.id, next);
		};

		btn.addEventListener('click', toggleCheckbox);
		label.style.cursor = 'pointer';
		label.addEventListener('click', toggleCheckbox);
		control.appendChild(btn);
	} else if (habit.type === 'number') {
		const wrap = document.createElement('div');
		wrap.className = 'tht-num-wrap';

		const input = document.createElement('input');
		input.type = 'number';
		input.min = '0';
		input.step = '1';
		input.className = 'tht-num-input';
		const initialNum = typeof values[habit.id] === 'number' ? values[habit.id] : 0;
		input.value = String(initialNum);
		input.setAttribute('aria-label', habit.name);

		const target = typeof habit.target === 'number' && habit.target > 0 ? habit.target : 0;
		let progressFill = null;
		const syncGoalUI = (val) => {
			if (!progressFill || !target) return;
			const pct = Math.min(100, Math.round((Math.max(0, val) / target) * 100));
			progressFill.style.width = `${pct}%`;
			progressFill.classList.toggle('is-complete', val >= target);
		};

		let numTimer = null;
		const commitNumber = (val) => {
			const parsed = Number(val);
			const clean = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
			syncGoalUI(clean);
			emitChange(habit.id, clean > 0 ? clean : undefined);
		};

		input.addEventListener('input', () => {
			syncGoalUI(Number(input.value) || 0);
			if (numTimer) clearTimeout(numTimer);
			numTimer = setTimeout(() => {
				numTimer = null;
				commitNumber(input.value);
			}, 180);
		});
		input.addEventListener('blur', () => {
			if (numTimer) { clearTimeout(numTimer); numTimer = null; }
			const parsed = Number(input.value);
			const clean = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
			input.value = String(clean);
			commitNumber(clean);
		});
		input.addEventListener('keydown', (ev) => {
			ev.stopPropagation();
			if (ev.key === 'Enter') input.blur();
		});

		const decBtn = document.createElement('button');
		decBtn.type = 'button';
		decBtn.className = 'tht-num-step';
		decBtn.textContent = '−';
		decBtn.title = 'Decrease';
		decBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			const cur = Number(input.value) || 0;
			const next = Math.max(0, cur - 1);
			input.value = String(next);
			commitNumber(next);
		});

		const incBtn = document.createElement('button');
		incBtn.type = 'button';
		incBtn.className = 'tht-num-step';
		incBtn.textContent = '+';
		incBtn.title = 'Increase';
		incBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			const cur = Number(input.value) || 0;
			const next = cur + 1;
			input.value = String(next);
			commitNumber(next);
		});

		wrap.append(input, decBtn, incBtn);

		if (target > 0 || habit.unit) {
			const goalSpan = document.createElement('span');
			goalSpan.className = 'tht-num-goal';
			goalSpan.textContent = target > 0
				? `/ ${target}${habit.unit ? ` ${habit.unit}` : ''}`
				: habit.unit;
			wrap.appendChild(goalSpan);
		}
		if (target > 0) {
			const bar = document.createElement('span');
			bar.className = 'tht-num-progress';
			progressFill = document.createElement('span');
			progressFill.className = 'tht-num-progress-fill';
			bar.appendChild(progressFill);
			wrap.appendChild(bar);
			syncGoalUI(initialNum);
		}

		control.appendChild(wrap);
	} else if (habit.type === 'select' || habit.type === 'multiselect') {
		const trigger = document.createElement('button');
		trigger.type = 'button';
		trigger.className = 'tht-select-trigger';

		const removeOption = (optId) => {
			if (habit.type === 'multiselect') {
				const cur = Array.isArray(values[habit.id]) ? values[habit.id] : [];
				const nextVal = cur.filter((id) => id !== optId);
				emitChange(habit.id, nextVal);
				renderSelectTriggerContent(trigger, habit, nextVal, removeOption);
			} else {
				emitChange(habit.id, '');
				renderSelectTriggerContent(trigger, habit, '', removeOption);
			}
		};

		renderSelectTriggerContent(trigger, habit, values[habit.id], removeOption);

		trigger.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			openSelectDropdown({
				triggerEl: trigger,
				habit,
				getValue: () => values[habit.id],
				onChangeValue: (nextVal) => {
					emitChange(habit.id, nextVal);
					renderSelectTriggerContent(trigger, habit, nextVal, removeOption);
				},
				onAddOption
			});
		});
		control.appendChild(trigger);
	} else {
		// text
		const input = document.createElement('input');
		input.type = 'text';
		input.className = 'tht-text-input';
		input.placeholder = 'Enter text';
		input.value = typeof values[habit.id] === 'string' ? values[habit.id] : '';
		input.setAttribute('aria-label', habit.name);

		let txtTimer = null;
		input.addEventListener('input', () => {
			if (txtTimer) clearTimeout(txtTimer);
			txtTimer = setTimeout(() => {
				txtTimer = null;
				emitChange(habit.id, input.value);
			}, 250);
		});
		input.addEventListener('blur', () => {
			if (txtTimer) { clearTimeout(txtTimer); txtTimer = null; }
			emitChange(habit.id, input.value);
		});
		input.addEventListener('keydown', (ev) => {
			ev.stopPropagation();
			if (ev.key === 'Enter') input.blur();
		});
		control.appendChild(input);
	}

	row.append(label, control);
	return row;
}
