/**
 * Renders and manages the collapsible "Tracker" section embedded above "Upcoming"
 * inside each daily Journal (BuJo) page.
 */

import {
	computeDayProgress,
	getVisibleGroupsForDay,
	getUnscheduledActiveHabitsForDay,
	hasRecordedValue,
	isHabitCompleted,
	formatQuitElapsed
} from './schema.js';
import { setIconContent, renderIconHtml } from '../../../shared/thymer-ui/index.js';

const CHECK_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.4 6.3L4.9 8.8L9.6 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PLUS_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M6 2.5v7M2.5 6h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const BAN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/></svg>';
const RESET_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/></svg>';

const quitTickers = new Set();
let quitIntervalId = null;

function registerQuitTicker(el, fn) {
	const entry = { el, fn };
	quitTickers.add(entry);
	if (!quitIntervalId && typeof setInterval === 'function') {
		quitIntervalId = setInterval(() => {
			for (const item of [...quitTickers]) {
				if (!item.el?.isConnected) {
					quitTickers.delete(item);
				} else {
					item.fn();
				}
			}
			if (quitTickers.size === 0) {
				clearInterval(quitIntervalId);
				quitIntervalId = null;
			}
		}, 1000);
	}
}

export function stopQuitTimers() {
	quitTickers.clear();
	if (quitIntervalId) {
		clearInterval(quitIntervalId);
		quitIntervalId = null;
	}
}

function buildProgressRingSvg(pct) {
	const clamped = Math.max(0, Math.min(100, pct));
	const perimeter = 92; // rounded rect perimeter for 26x26 rx=6 inside 28x28 viewBox
	const offset = perimeter - (perimeter * clamped) / 100;
	return `<svg class="tht-ring-svg" viewBox="0 0 28 28" aria-hidden="true">
		<rect class="tht-ring-track" x="1.5" y="1.5" width="25" height="25" rx="6" fill="none" stroke-width="2"/>
		<rect class="tht-ring-bar" x="1.5" y="1.5" width="25" height="25" rx="6" fill="none" stroke-width="2" stroke-dasharray="${perimeter}" stroke-dashoffset="${offset.toFixed(1)}"/>
	</svg>`;
}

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
export function openSelectDropdown({ triggerEl, habit, getValue, onChangeValue, onAddOption, onClose }) {
	closeActiveTrackerDropdown();

	const menu = document.createElement('div');
	menu.className = 'tht-dropdown';
	menu.setAttribute('role', 'listbox');

	const list = document.createElement('div');
	list.className = 'tht-dropdown-list tui-scroll';

	let hiIndex = -1;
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
			closeActiveTrackerDropdown();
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

	const renderOptions = () => {
		list.innerHTML = '';
		optionButtons = [];
		const currentVal = getValue();
		const selectedSet = new Set(
			habit.type === 'multiselect'
				? (Array.isArray(currentVal) ? currentVal : [])
				: (typeof currentVal === 'string' && currentVal ? [currentVal] : [])
		);

		const options = habit.options || [];
		if (hiIndex >= options.length) hiIndex = options.length - 1;
		if (options.length === 0) {
			const empty = document.createElement('div');
			empty.className = 'tht-empty-hint';
			empty.style.padding = '6px 8px';
			empty.textContent = 'No options yet. Add one below.';
			list.appendChild(empty);
		}

		options.forEach((opt, idx) => {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'tht-dropdown-item';
			if (selectedSet.has(opt.id)) btn.classList.add('is-selected');
			if (idx === hiIndex) btn.classList.add('is-highlighted');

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
				toggleOption(opt);
			});
			list.appendChild(btn);
			optionButtons.push(btn);
		});
	};

	const addRow = document.createElement('div');
	addRow.className = 'tht-dropdown-add';

	const addInput = document.createElement('input');
	addInput.type = 'text';
	addInput.className = 'tht-dropdown-input';
	addInput.placeholder = 'Add option…';
	addInput.autocomplete = 'off';

	const addBtn = document.createElement('button');
	addBtn.type = 'button';
	addBtn.className = 'tht-dropdown-add-btn';
	addBtn.title = 'Add option';
	addBtn.setAttribute('aria-label', 'Add option');
	addBtn.innerHTML = PLUS_SVG;

	let adding = false;
	const commitAdd = async () => {
		if (adding) return;
		const label = addInput.value.trim();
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
				closeActiveTrackerDropdown();
			}
		} finally {
			adding = false;
		}
	};

	addBtn.addEventListener('click', (ev) => {
		ev.preventDefault();
		ev.stopPropagation();
		commitAdd();
	});

	addInput.addEventListener('keydown', (ev) => {
		ev.stopPropagation();
		const options = habit.options || [];
		if (ev.key === 'ArrowDown' && options.length > 0) {
			ev.preventDefault();
			hiIndex = (hiIndex + 1) % options.length;
			syncHighlight();
		} else if (ev.key === 'ArrowUp' && options.length > 0) {
			ev.preventDefault();
			hiIndex = hiIndex <= 0 ? options.length - 1 : hiIndex - 1;
			syncHighlight();
		} else if (ev.key === 'Enter') {
			ev.preventDefault();
			if (addInput.value.trim()) {
				commitAdd();
			} else if (hiIndex >= 0 && options[hiIndex]) {
				toggleOption(options[hiIndex]);
			}
		} else if (ev.key === 'Escape') {
			ev.preventDefault();
			closeActiveTrackerDropdown();
			try { triggerEl.focus?.(); } catch {}
		}
	});

	addRow.append(addInput, addBtn);
	menu.append(list, addRow);
	document.body.appendChild(menu);
	renderOptions();

	// Position relative to trigger within visualViewport bounds (mobile keyboard aware)
	const positionMenu = () => {
		if (!menu.isConnected || !triggerEl.isConnected) return;
		const rect = triggerEl.getBoundingClientRect();
		const menuRect = menu.getBoundingClientRect();
		const vv = typeof window !== 'undefined' ? window.visualViewport : null;
		const vpTop = vv ? vv.offsetTop : 0;
		const vpLeft = vv ? vv.offsetLeft : 0;
		const vw = vv ? vv.width : window.innerWidth;
		const vh = vv ? vv.height : window.innerHeight;

		const spaceBelow = (vpTop + vh) - rect.bottom;
		const top = spaceBelow >= menuRect.height + 10
			? rect.bottom + 4
			: Math.max(vpTop + 8, rect.top - menuRect.height - 4);
		const left = Math.min(Math.max(vpLeft + 8, rect.left), vpLeft + vw - menuRect.width - 8);
		menu.style.top = `${Math.round(top)}px`;
		menu.style.left = `${Math.round(Math.max(vpLeft + 8, left))}px`;
	};
	positionMenu();

	let lastWidth = typeof window !== 'undefined' ? window.innerWidth : 0;

	const onPointerDownOutside = (ev) => {
		if (menu.contains(ev.target) || triggerEl.contains(ev.target)) return;
		closeActiveTrackerDropdown();
	};
	const onKeyDown = (ev) => {
		const options = habit.options || [];
		if (ev.key === 'Escape') {
			ev.preventDefault();
			ev.stopPropagation();
			closeActiveTrackerDropdown();
			try { triggerEl.focus?.(); } catch {}
		} else if (ev.key === 'ArrowDown' && options.length > 0) {
			ev.preventDefault();
			ev.stopPropagation();
			hiIndex = (hiIndex + 1) % options.length;
			syncHighlight();
		} else if (ev.key === 'ArrowUp' && options.length > 0) {
			ev.preventDefault();
			ev.stopPropagation();
			hiIndex = hiIndex <= 0 ? options.length - 1 : hiIndex - 1;
			syncHighlight();
		} else if (ev.key === 'Enter' && ev.target !== addInput && hiIndex >= 0 && options[hiIndex]) {
			ev.preventDefault();
			ev.stopPropagation();
			toggleOption(options[hiIndex]);
		}
	};
	const onScroll = (ev) => {
		if (menu.contains(ev.target)) return;
		closeActiveTrackerDropdown();
	};
	const onResize = () => {
		const curWidth = typeof window !== 'undefined' ? window.innerWidth : lastWidth;
		if (Math.abs(curWidth - lastWidth) > 2) {
			closeActiveTrackerDropdown();
			return;
		}
		positionMenu();
	};

	document.addEventListener('pointerdown', onPointerDownOutside, { capture: true, passive: true });
	document.addEventListener('keydown', onKeyDown, true);
	window.addEventListener('scroll', onScroll, { capture: true, passive: true });
	window.addEventListener('resize', onResize, { passive: true });
	window.visualViewport?.addEventListener('resize', positionMenu, { passive: true });
	window.visualViewport?.addEventListener('scroll', positionMenu, { passive: true });

	activeDropdownCleanup = () => {
		document.removeEventListener('pointerdown', onPointerDownOutside, true);
		document.removeEventListener('keydown', onKeyDown, true);
		window.removeEventListener('scroll', onScroll, true);
		window.removeEventListener('resize', onResize);
		window.visualViewport?.removeEventListener('resize', positionMenu);
		window.visualViewport?.removeEventListener('scroll', positionMenu);
		menu.remove();
		if (typeof onClose === 'function') onClose();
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
function openExtraHabitDropdown(triggerEl, habits, onSelectHabit) {
	closeActiveTrackerDropdown();

	const menu = document.createElement('div');
	menu.className = 'tht-dropdown';
	menu.setAttribute('role', 'listbox');

	const list = document.createElement('div');
	list.className = 'tht-dropdown-list';

	for (const habit of habits) {
		const item = document.createElement('button');
		item.type = 'button';
		item.className = 'tht-dropdown-item';
		item.dataset.color = habit.color || 'blue';
		item.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(habit.icon)}</span><span class="tht-dropdown-item-label"></span>`;
		item.querySelector('.tht-dropdown-item-label').textContent = habit.name;
		item.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			closeActiveTrackerDropdown();
			onSelectHabit(habit.id);
		});
		list.appendChild(item);
	}

	menu.appendChild(list);
	document.body.appendChild(menu);

	const rect = triggerEl.getBoundingClientRect();
	const menuRect = menu.getBoundingClientRect();
	const vv = typeof window !== 'undefined' ? window.visualViewport : null;
	const vpTop = vv ? vv.offsetTop : 0;
	const vpLeft = vv ? vv.offsetLeft : 0;
	const vw = vv ? vv.width : window.innerWidth;
	const vh = vv ? vv.height : window.innerHeight;
	const spaceBelow = (vpTop + vh) - rect.bottom;
	const top = spaceBelow >= menuRect.height + 10
		? rect.bottom + 4
		: Math.max(vpTop + 8, rect.top - menuRect.height - 4);
	const left = Math.min(Math.max(vpLeft + 8, rect.left), vpLeft + vw - menuRect.width - 8);
	menu.style.top = `${Math.round(top)}px`;
	menu.style.left = `${Math.round(Math.max(vpLeft + 8, left))}px`;

	const onPointerDownOutside = (ev) => {
		if (menu.contains(ev.target) || triggerEl.contains(ev.target)) return;
		closeActiveTrackerDropdown();
	};
	const onKeyDown = (ev) => {
		if (ev.key === 'Escape') {
			ev.preventDefault();
			ev.stopPropagation();
			closeActiveTrackerDropdown();
			try { triggerEl.focus?.(); } catch {}
		}
	};
	const onResize = () => closeActiveTrackerDropdown();

	document.addEventListener('pointerdown', onPointerDownOutside, { capture: true, passive: true });
	document.addEventListener('keydown', onKeyDown, true);
	window.addEventListener('resize', onResize, { passive: true });

	activeDropdownCleanup = () => {
		document.removeEventListener('pointerdown', onPointerDownOutside, true);
		document.removeEventListener('keydown', onKeyDown, true);
		window.removeEventListener('resize', onResize);
		if (menu.isConnected) menu.remove();
	};
}

export function createTrackerSection(opts) {
	const {
		recordGuid,
		dayIso = null,
		catalog,
		streaks = {},
		collapsed,
		collapsedGroups,
		onToggleSection,
		onToggleGroup,
		onValueChange,
		onAddOption,
		onDropdownClose,
		onResetQuit,
		onAddExtraHabit,
		onRemoveExtraHabit,
		onOpenManage,
		onOpenReports
	} = opts;

	const values = { ...(opts.values || {}) };
	const extraHabits = Array.isArray(opts.extraHabits) ? opts.extraHabits : [];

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
	titleSpan.textContent = opts.sectionTitle || 'Tracker';

	const badge = document.createElement('span');
	badge.className = 'tht-badge';

	const refreshBadge = () => {
		const { done, total } = computeDayProgress(catalog, values, dayIso, extraHabits);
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

	const groupRefreshers = [];
	const emitChange = (habitId, nextVal) => {
		values[habitId] = nextVal;
		refreshBadge();
		for (const fn of groupRefreshers) fn();
		onValueChange(habitId, nextVal);
	};

	const visibleGroups = getVisibleGroupsForDay(catalog, values, dayIso, extraHabits);
	if (visibleGroups.length === 0) {
		const empty = document.createElement('div');
		empty.className = 'tht-empty-hint';
		empty.textContent = 'No habits scheduled for this day.';
		body.appendChild(empty);
	} else {
		for (const { group, habits } of visibleGroups) {
			const groupEl = document.createElement('div');
			groupEl.className = 'tht-group';
			if (collapsedGroups.has(group.id)) groupEl.classList.add('is-collapsed');

			const groupBtn = document.createElement('button');
			groupBtn.type = 'button';
			groupBtn.className = 'tht-group-toggle';

			const gLeft = document.createElement('span');
			gLeft.className = 'tht-group-left';

			const gIcon = document.createElement('span');
			gIcon.className = 'tht-group-icon';
			setIconContent(gIcon, group.icon);

			const gName = document.createElement('span');
			gName.textContent = group.name;
			gLeft.append(gIcon, gName);

			const gRight = document.createElement('span');
			gRight.className = 'tht-group-right';

			const gCount = document.createElement('span');
			gCount.className = 'tht-group-count';

			const gRingWrap = document.createElement('span');
			gRingWrap.className = 'tht-group-ring';
			const gCaret = document.createElement('span');
			gCaret.className = 'tht-caret';
			gCaret.setAttribute('aria-hidden', 'true');

			const refreshGroupProgress = () => {
				const activeInGroup = habits.filter((h) => h.active);
				const gTotal = activeInGroup.length;
				const gDone = activeInGroup.filter((h) => isHabitCompleted(h, values[h.id])).length;
				gCount.textContent = gTotal > 0 ? `${gDone}/${gTotal}` : '';
				const pct = gTotal > 0 ? Math.round((gDone / gTotal) * 100) : 0;
				const circ = 50.3;
				const off = circ - (circ * pct) / 100;
				gRingWrap.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" class="tht-group-ring-track" stroke-width="2"/><circle cx="10" cy="10" r="8" fill="none" class="tht-group-ring-bar${pct === 100 ? ' is-complete' : ''}" stroke-width="2" stroke-dasharray="${circ}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 10 10)"/></svg>`;
				gRingWrap.appendChild(gCaret);
			};
			refreshGroupProgress();
			groupRefreshers.push(refreshGroupProgress);

			gRight.append(gCount, gRingWrap);
			groupBtn.append(gLeft, gRight);
			groupBtn.addEventListener('click', (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				groupEl.classList.toggle('is-collapsed');
				onToggleGroup(group.id);
			});

			const rowsEl = document.createElement('div');
			rowsEl.className = 'tht-group-rows';

			for (const habit of habits) {
				rowsEl.appendChild(buildHabitRow(habit, values, emitChange, onAddOption, onDropdownClose, streaks[habit.id] || 0, onResetQuit, extraHabits.includes(habit.id), onRemoveExtraHabit));
			}

			groupEl.append(groupBtn, rowsEl);
			body.appendChild(groupEl);
		}
	}

	const unscheduled = getUnscheduledActiveHabitsForDay(catalog, values, dayIso, extraHabits);
	if (unscheduled.length > 0 && typeof onAddExtraHabit === 'function') {
		const extraRow = document.createElement('div');
		extraRow.className = 'tht-extra-row';
		const extraBtn = document.createElement('button');
		extraBtn.type = 'button';
		extraBtn.className = 'tht-extra-btn';
		extraBtn.innerHTML = `${PLUS_SVG}<span>Extraordinary</span>`;
		extraBtn.title = 'Add an unscheduled or paused habit for this extraordinary day';
		extraBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			openExtraHabitDropdown(extraBtn, unscheduled, onAddExtraHabit);
		});
		extraRow.appendChild(extraBtn);
		body.appendChild(extraRow);
	}

	container.append(header, body);
	return container;
}

function buildHabitRow(habit, values, emitChange, onAddOption, onDropdownClose = null, streakCount = 0, onResetQuit = null, isExtra = false, onRemoveExtraHabit = null) {
	const card = document.createElement('div');
	card.className = 'tht-card';
	card.dataset.color = habit.color || 'blue';
	if (!habit.active) card.classList.add('is-archived');

	const fillBg = document.createElement('div');
	fillBg.className = 'tht-card-fill';
	card.appendChild(fillBg);

	const content = document.createElement('div');
	content.className = 'tht-card-content';

	const left = document.createElement('div');
	left.className = 'tht-card-left';

	const pill = document.createElement('span');
	pill.className = 'tht-habit-pill';

	const icon = document.createElement('span');
	icon.className = 'tht-habit-icon';
	setIconContent(icon, habit.icon);

	const name = document.createElement('span');
	name.className = 'tht-habit-name';
	name.textContent = habit.name;
	name.title = habit.name;

	pill.append(icon, name);
	left.appendChild(pill);

	if (habit.type === 'quit') {
		const banBadge = document.createElement('span');
		banBadge.className = 'tht-card-quit-badge';
		banBadge.title = 'Quit / Limit habit';
		banBadge.innerHTML = BAN_SVG;
		left.appendChild(banBadge);
	} else if (habit.active) {
		const streakEl = document.createElement('span');
		streakEl.className = 'tht-card-streak';
		streakEl.dataset.habitStreak = habit.id;
		streakEl.style.display = streakCount > 0 ? '' : 'none';
		streakEl.title = `${streakCount}-day streak`;
		streakEl.innerHTML = `<span>${streakCount}</span><i class="ti ti-flame" aria-hidden="true"></i>`;
		left.appendChild(streakEl);
	}
	if (!habit.active) {
		const archived = document.createElement('span');
		archived.className = 'tht-archived-tag';
		archived.textContent = 'archived';
		left.appendChild(archived);
	} else if (isExtra) {
		const extraTag = document.createElement('span');
		extraTag.className = 'tht-extra-tag';
		extraTag.textContent = 'extra';
		extraTag.title = 'Added for extraordinary day';
		if (!hasRecordedValue(habit, values[habit.id]) && typeof onRemoveExtraHabit === 'function') {
			const rm = document.createElement('button');
			rm.type = 'button';
			rm.className = 'tht-extra-tag-rm';
			rm.textContent = '×';
			rm.title = 'Remove extraordinary habit';
			rm.addEventListener('click', (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				onRemoveExtraHabit(habit.id);
			});
			extraTag.appendChild(rm);
		}
		left.appendChild(extraTag);
	}

	const right = document.createElement('div');
	right.className = 'tht-card-right';

	const applyProgress = (pct, complete) => {
		const clamped = Math.max(0, Math.min(100, pct));
		fillBg.style.width = `${clamped}%`;
		card.classList.toggle('is-complete', Boolean(complete));
	};

	if (habit.type === 'checkbox') {
		const isChecked = values[habit.id] === true;
		const statusSpan = document.createElement('span');
		statusSpan.className = 'tht-card-status';
		statusSpan.textContent = isChecked ? '1 / 1' : '0 / 1';

		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'tht-card-action-btn';
		btn.setAttribute('role', 'checkbox');
		btn.setAttribute('aria-checked', String(isChecked));
		btn.setAttribute('aria-label', habit.name);
		btn.innerHTML = CHECK_SVG;

		const syncCheckbox = (checked) => {
			btn.setAttribute('aria-checked', String(checked));
			statusSpan.textContent = checked ? '1 / 1' : '0 / 1';
			applyProgress(checked ? 100 : 0, checked);
		};
		syncCheckbox(isChecked);

		const toggleCheckbox = (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			const next = values[habit.id] !== true;
			syncCheckbox(next);
			emitChange(habit.id, next);
		};

		btn.addEventListener('click', toggleCheckbox);
		card.style.cursor = 'pointer';
		card.addEventListener('click', toggleCheckbox);
		right.append(statusSpan, btn);
	} else if (habit.type === 'number') {
		const wrap = document.createElement('div');
		wrap.className = 'tht-num-wrap';

		const input = document.createElement('input');
		input.type = 'number';
		input.min = '0';
		input.step = '1';
		input.className = 'tht-card-num-input';
		const initialNum = typeof values[habit.id] === 'number' ? values[habit.id] : 0;
		input.value = String(initialNum);
		input.setAttribute('aria-label', habit.name);

		const target = typeof habit.target === 'number' && habit.target > 0 ? habit.target : 0;

		const decBtn = document.createElement('button');
		decBtn.type = 'button';
		decBtn.className = 'tht-num-step';
		decBtn.textContent = '−';
		decBtn.title = 'Decrease';

		const goalSpan = document.createElement('span');
		goalSpan.className = 'tht-card-goal';
		if (target > 0) {
			goalSpan.textContent = `/ ${target}${habit.unit ? ` ${habit.unit}` : ''}`;
		} else if (habit.unit) {
			goalSpan.textContent = habit.unit;
		}

		const ringBtn = document.createElement('button');
		ringBtn.type = 'button';
		ringBtn.className = 'tht-card-ring-btn';
		ringBtn.title = 'Add +1';
		ringBtn.setAttribute('aria-label', `Increment ${habit.name}`);

		const syncNumberUI = (val) => {
			const cleanVal = Math.max(0, Number(val) || 0);
			const complete = target > 0 ? cleanVal >= target : cleanVal > 0;
			const pct = target > 0 ? Math.min(100, Math.round((cleanVal / target) * 100)) : (cleanVal > 0 ? 100 : 0);
			applyProgress(pct, complete);
			ringBtn.classList.toggle('is-complete', complete);
			ringBtn.innerHTML = complete
				? `<span class="tht-ring-glyph">${CHECK_SVG}</span>`
				: `${buildProgressRingSvg(pct)}<span class="tht-ring-glyph">${PLUS_SVG}</span>`;
		};
		syncNumberUI(initialNum);

		let numTimer = null;
		const commitNumber = (val) => {
			const parsed = Number(val);
			const clean = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
			syncNumberUI(clean);
			emitChange(habit.id, clean > 0 ? clean : undefined);
		};

		input.addEventListener('input', () => {
			syncNumberUI(Number(input.value) || 0);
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

		decBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			const cur = Number(input.value) || 0;
			const next = Math.max(0, cur - 1);
			input.value = String(next);
			commitNumber(next);
		});

		ringBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			const cur = Number(input.value) || 0;
			const next = cur + 1;
			input.value = String(next);
			commitNumber(next);
		});

		wrap.append(decBtn, input);
		if (goalSpan.textContent) wrap.appendChild(goalSpan);
		right.append(wrap, ringBtn);
	} else if (habit.type === 'quit') {
		let startIso = habit.quitStartedAt || new Date().toISOString();
		const targetDays = typeof habit.target === 'number' && habit.target > 0 ? habit.target : 0;

		const timerEl = document.createElement('div');
		timerEl.className = 'tht-quit-timer';

		const line1El = document.createElement('div');
		line1El.className = 'tht-quit-line1';
		const line2El = document.createElement('div');
		line2El.className = 'tht-quit-line2';
		timerEl.append(line1El, line2El);

		const syncTimer = () => {
			const info = formatQuitElapsed(startIso, targetDays, Date.now());
			line1El.textContent = info.line1;
			line2El.textContent = info.line2;
			line2El.style.display = info.line2 ? '' : 'none';
			applyProgress(info.pct, false);
		};
		syncTimer();
		registerQuitTicker(card, syncTimer);

		let confirmResetTimer = null;
		const resetBtn = document.createElement('button');
		resetBtn.type = 'button';
		resetBtn.className = 'tht-card-reset-btn';
		resetBtn.title = 'Reset timer (log slip)';
		resetBtn.setAttribute('aria-label', `Reset ${habit.name} timer`);
		resetBtn.innerHTML = RESET_SVG;

		resetBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			if (!resetBtn.classList.contains('is-confirming')) {
				resetBtn.classList.add('is-confirming');
				resetBtn.title = 'Click again to confirm reset';
				resetBtn.textContent = 'Reset?';
				confirmResetTimer = setTimeout(() => {
					confirmResetTimer = null;
					resetBtn.classList.remove('is-confirming');
					resetBtn.title = 'Reset timer (log slip)';
					resetBtn.innerHTML = RESET_SVG;
				}, 3000);
				return;
			}
			if (confirmResetTimer) { clearTimeout(confirmResetTimer); confirmResetTimer = null; }
			resetBtn.classList.remove('is-confirming');
			resetBtn.title = 'Reset timer (log slip)';
			resetBtn.innerHTML = RESET_SVG;
			startIso = new Date().toISOString();
			habit.quitStartedAt = startIso;
			syncTimer();
			emitChange(habit.id, 'slipped');
			if (typeof onResetQuit === 'function') onResetQuit(habit.id, startIso);
		});

		right.append(timerEl, resetBtn);
	} else if (habit.type === 'select' || habit.type === 'multiselect') {
		const trigger = document.createElement('button');
		trigger.type = 'button';
		trigger.className = 'tht-select-trigger tht-card-select';

		const syncSelectState = (val) => {
			const done = isHabitCompleted(habit, val);
			applyProgress(done ? 100 : 0, done);
		};

		const removeOption = (optId) => {
			if (habit.type === 'multiselect') {
				const cur = Array.isArray(values[habit.id]) ? values[habit.id] : [];
				const nextVal = cur.filter((id) => id !== optId);
				emitChange(habit.id, nextVal);
				renderSelectTriggerContent(trigger, habit, nextVal, removeOption);
				syncSelectState(nextVal);
			} else {
				emitChange(habit.id, '');
				renderSelectTriggerContent(trigger, habit, '', removeOption);
				syncSelectState('');
			}
		};

		renderSelectTriggerContent(trigger, habit, values[habit.id], removeOption);
		syncSelectState(values[habit.id]);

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
					syncSelectState(nextVal);
				},
				onAddOption,
				onClose: onDropdownClose
			});
		});
		right.appendChild(trigger);
	} else {
		// text
		const input = document.createElement('input');
		input.type = 'text';
		input.className = 'tht-text-input tht-card-text';
		input.placeholder = 'Enter note…';
		const initialTxt = typeof values[habit.id] === 'string' ? values[habit.id] : '';
		input.value = initialTxt;
		input.setAttribute('aria-label', habit.name);

		const syncTextState = (val) => {
			const done = typeof val === 'string' && val.trim().length > 0;
			applyProgress(done ? 100 : 0, done);
		};
		syncTextState(initialTxt);

		let txtTimer = null;
		input.addEventListener('input', () => {
			syncTextState(input.value);
			if (txtTimer) clearTimeout(txtTimer);
			txtTimer = setTimeout(() => {
				txtTimer = null;
				emitChange(habit.id, input.value);
			}, 250);
		});
		input.addEventListener('blur', () => {
			if (txtTimer) { clearTimeout(txtTimer); txtTimer = null; }
			syncTextState(input.value);
			emitChange(habit.id, input.value);
		});
		input.addEventListener('keydown', (ev) => {
			ev.stopPropagation();
			if (ev.key === 'Enter') input.blur();
		});
		right.appendChild(input);
	}

	content.append(left, right);
	card.appendChild(content);
	return card;
}
