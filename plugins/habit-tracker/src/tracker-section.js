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
	formatHabitTimeRange,
	resolveScheduleForDate,
	formatQuitDaysSummary,
	normalizeQuitStartDate,
	getLocalIsoDate
} from './schema.js';
import { computeWeeklyHabitProgress } from './analytics.js';
import { setIconContent, renderIconHtml, mountPopover, closeActivePopover, escapeHtml, CHECK_SVG, PLUS_SVG, createCheckbox } from '../../../shared/thymer-ui/index.js';
import { renderSelectTriggerContent, openSelectDropdown } from './pill-select.js';

const BAN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/></svg>';
const RESET_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/></svg>';

function openExtraHabitDropdown(triggerEl, habits, onSelectHabit) {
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
			closeActivePopover();
			onSelectHabit(habit.id);
		});
		list.appendChild(item);
	}

	menu.appendChild(list);
	mountPopover(menu, triggerEl, { closeOnScroll: true });
}

export function createTrackerSection(opts) {
	const {
		session,
		workspace,
		collapsedGroups,
		onToggleGroup,
		onOpenManage,
		onOpenReports
	} = opts;

	const { record, dayIso } = session.getState();
	const recordGuid = record?.guid || '';
	const entry = session.getEntry();
	const catalog = workspace.getCatalog();
	const streaks = workspace.getStreaks();
	const values = { ...(entry.values || {}) };
	const extraHabits = Array.isArray(entry.extraHabits) ? entry.extraHabits : [];
	const skippedHabits = Array.isArray(entry.skippedHabits) ? entry.skippedHabits : [];

	const container = document.createElement('div');
	container.className = 'tht-container';
	container.dataset.recordGuid = recordGuid;

	// Header (matches Upcoming collapsible heading style)
	const header = document.createElement('div');
	header.className = 'tht-header';

	const toggleBtn = document.createElement('div');
	toggleBtn.className = 'tht-toggle';

	const titleSpan = document.createElement('span');
	titleSpan.textContent = opts.sectionTitle || 'Habits';

	const badge = document.createElement('span');
	badge.className = 'tht-badge';

	const refreshBadge = () => {
		const { done, total } = computeDayProgress(workspace.getCatalog(), values, dayIso, extraHabits, skippedHabits);
		if (total === 0) {
			badge.style.display = 'none';
			return;
		}
		badge.style.display = '';
		badge.textContent = `${done}/${total}`;
		badge.classList.toggle('is-complete', done === total && total > 0);
	};
	refreshBadge();

	toggleBtn.append(titleSpan, badge);

	const actions = document.createElement('div');
	actions.className = 'tht-header-actions';

	let statusFilter = 'all'; // 'all' | 'pending' | 'done'

	const filterBtn = document.createElement('button');
	filterBtn.type = 'button';
	filterBtn.className = 'tht-filter-chip';
	filterBtn.textContent = 'All';
	filterBtn.title = 'Filter habits: All / Pending / Done';
	actions.appendChild(filterBtn);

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
		session.setHabitValue(habitId, nextVal);
	};

	const renderBody = () => {
		body.innerHTML = '';
		groupRefreshers.length = 0;
		const activeCatalog = workspace.getCatalog();
		const rawGroups = getVisibleGroupsForDay(activeCatalog, values, dayIso, extraHabits, skippedHabits);
		const visibleGroups = rawGroups
			.map(({ group, habits }) => {
				const filtered = habits.filter((h) => {
					if (statusFilter === 'all') return true;
					const done = isHabitCompleted(h, values[h.id]);
					return statusFilter === 'done' ? done : !done;
				});
				return { group, habits: filtered };
			})
			.filter(({ habits }) => habits.length > 0);

		if (visibleGroups.length === 0) {
			const empty = document.createElement('div');
			empty.className = 'tht-empty-hint';
			empty.textContent = statusFilter === 'all'
				? 'No habits scheduled for this day.'
				: `No ${statusFilter === 'done' ? 'completed' : 'pending'} habits for this day.`;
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
					const historyByDate = workspace.getHistoryByDate?.() || {};
					rowsEl.appendChild(buildHabitRow({
						habit,
						values,
						dayIso,
						getOptions: () => workspace.getCatalog()?.habits?.find((h) => h.id === habit.id)?.options || habit.options || [],
						streakCount: streaks[habit.id] || 0,
						weeklyProgress: computeWeeklyHabitProgress(habit, historyByDate, dayIso),
						isExtra: extraHabits.includes(habit.id),
						isSkipped: skippedHabits.includes(habit.id),
						emitChange,
						schedulePending: session.schedulePending,
						flushPendingKey: session.flushPending,
						onAddOption: (id, label) => workspace.addOption(id, label),
						onResetQuit: (id, atIso) => workspace.resetQuit(id, atIso),
						onRemoveExtraHabit: (id) => session.removeExtraHabit(id),
						onSkipHabit: (id) => session.skipHabitForDay(id),
						onUnskipHabit: (id) => session.unskipHabitForDay(id)
					}));
				}

				groupEl.append(groupBtn, rowsEl);
				body.appendChild(groupEl);
			}
		}

		const unscheduled = getUnscheduledActiveHabitsForDay(activeCatalog, values, dayIso, extraHabits, skippedHabits);
		if (unscheduled.length > 0) {
			const extraRow = document.createElement('div');
			extraRow.className = 'tht-extra-row';
			const extraBtn = document.createElement('button');
			extraBtn.type = 'button';
			extraBtn.className = 'tht-extra-btn';
			extraBtn.innerHTML = `${PLUS_SVG}<span>Add extra</span>`;
			extraBtn.title = 'Add an unscheduled or paused habit for this day';
			extraBtn.addEventListener('click', (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				openExtraHabitDropdown(extraBtn, unscheduled, (id) => session.addExtraHabit(id));
			});
			extraRow.appendChild(extraBtn);
			body.appendChild(extraRow);
		}
	};

	filterBtn.addEventListener('click', (ev) => {
		ev.preventDefault();
		ev.stopPropagation();
		statusFilter = statusFilter === 'all' ? 'pending' : (statusFilter === 'pending' ? 'done' : 'all');
		filterBtn.textContent = statusFilter === 'all' ? 'All' : (statusFilter === 'pending' ? 'Pending' : 'Done');
		filterBtn.classList.toggle('is-active', statusFilter !== 'all');
		renderBody();
	});

	renderBody();

	container.append(header, body);
	return container;
}

export function buildHabitRow({
	habit,
	values,
	dayIso = null,
	getOptions = null,
	streakCount = 0,
	weeklyProgress = null,
	isExtra = false,
	isSkipped = false,
	emitChange,
	schedulePending = null,
	flushPendingKey = null,
	onAddOption = null,
	onResetQuit = null,
	onRemoveExtraHabit = null,
	onSkipHabit = null,
	onUnskipHabit = null
}) {
	const card = document.createElement('div');
	card.className = 'tht-card';
	card.dataset.color = habit.color || 'blue';
	if (!habit.active) card.classList.add('is-archived');
	if (isSkipped) card.classList.add('is-skipped');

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

	const timeRange = formatHabitTimeRange(resolveScheduleForDate(habit, dayIso));
	if (timeRange) {
		const timeTag = document.createElement('span');
		timeTag.className = 'tht-time-chip';
		timeTag.innerHTML = `<i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(timeRange)}</span>`;
		left.appendChild(timeTag);
	}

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
	if (weeklyProgress && Number.isFinite(weeklyProgress.target)) {
		const wkPill = document.createElement('span');
		wkPill.className = 'tht-weekly-pill';
		if (weeklyProgress.done >= weeklyProgress.target) wkPill.classList.add('is-met');
		wkPill.textContent = `${weeklyProgress.done}/${weeklyProgress.target} wk`;
		wkPill.title = `Weekly goal: ${weeklyProgress.done} of ${weeklyProgress.target} days this week`;
		left.appendChild(wkPill);
	}
	if (isSkipped) {
		const restTag = document.createElement('span');
		restTag.className = 'tht-extra-tag';
		restTag.textContent = 'Rest day';
		restTag.title = 'Skipped for this day without breaking your streak';
		left.appendChild(restTag);
	} else if (!habit.active) {
		const archived = document.createElement('span');
		archived.className = 'tht-archived-tag';
		archived.textContent = 'archived';
		left.appendChild(archived);
	} else if (isExtra) {
		const extraTag = document.createElement('span');
		extraTag.className = 'tht-extra-tag';
		extraTag.textContent = 'extra';
		extraTag.title = 'Added for this day';
		if (!hasRecordedValue(habit, values[habit.id]) && typeof onRemoveExtraHabit === 'function') {
			const rm = document.createElement('button');
			rm.type = 'button';
			rm.className = 'tht-extra-tag-rm';
			rm.textContent = '×';
			rm.title = 'Remove extra habit';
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

		const { el: btn, setChecked } = createCheckbox({
			checked: isChecked,
			label: habit.name,
			className: 'tht-card-action-btn'
		});

		const syncCheckbox = (checked) => {
			setChecked(checked);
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
			ringBtn.innerHTML = `<span class="tht-ring-glyph">${complete ? CHECK_SVG : PLUS_SVG}</span>`;
		};
		syncNumberUI(initialNum);

		const pendingKey = `habit:${habit.id}`;
		const commitNumber = (val) => {
			const parsed = Number(val);
			const clean = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
			syncNumberUI(clean);
			emitChange(habit.id, clean > 0 ? clean : undefined);
		};

		input.addEventListener('input', () => {
			syncNumberUI(Number(input.value) || 0);
			if (typeof schedulePending === 'function') {
				schedulePending(pendingKey, () => commitNumber(input.value), 180);
			}
		});
		const flushNumber = () => {
			if (typeof flushPendingKey === 'function') flushPendingKey(pendingKey);
			const parsed = Number(input.value);
			const clean = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
			input.value = String(clean);
			commitNumber(clean);
		};
		input.addEventListener('blur', flushNumber);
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

		const incrementNumber = (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			const cur = Number(input.value) || 0;
			const next = cur + 1;
			input.value = String(next);
			commitNumber(next);
		};

		ringBtn.addEventListener('click', incrementNumber);
		card.style.cursor = 'pointer';
		card.addEventListener('click', (ev) => {
			const targetEl = /** @type {HTMLElement|null} */ (ev.target);
			if (targetEl?.closest('input, button')) return;
			incrementNumber(ev);
		});

		wrap.append(decBtn, input);
		if (goalSpan.textContent) wrap.appendChild(goalSpan);
		right.append(wrap, ringBtn);
	} else if (habit.type === 'quit') {
		const targetDays = typeof habit.target === 'number' && habit.target > 0 ? habit.target : 0;

		const timerEl = document.createElement('div');
		timerEl.className = 'tht-quit-timer';

		const line1El = document.createElement('div');
		line1El.className = 'tht-quit-line1';
		timerEl.appendChild(line1El);

		const syncQuitState = (days) => {
			const todayIso = getLocalIsoDate();
			const startIso = normalizeQuitStartDate(habit.quitStartedAt);
			if (dayIso && dayIso > todayIso) {
				line1El.textContent = 'Future';
				applyProgress(0, false);
				return;
			}
			if (dayIso && dayIso < startIso) {
				line1El.textContent = 'Not started';
				applyProgress(0, false);
				return;
			}
			const slippedToday = values[habit.id] === 'slipped' || values[habit.id]?.slipped === true;
			const info = formatQuitDaysSummary(slippedToday ? 0 : days, targetDays);
			if (slippedToday) {
				line1El.textContent = 'Reset today';
			} else if (targetDays > 0) {
				line1El.innerHTML = `${info.days} <span class="tht-card-goal">/ ${targetDays}d</span>`;
			} else {
				line1El.textContent = info.label;
			}
			applyProgress(slippedToday ? 0 : info.pct, !slippedToday && (targetDays > 0 ? info.days >= targetDays : info.days > 0));
		};
		syncQuitState(streakCount);

		let confirmResetTimer = null;
		const resetBtn = document.createElement('button');
		resetBtn.type = 'button';
		resetBtn.className = 'tht-card-reset-btn';
		resetBtn.title = 'Reset streak (log slip)';
		resetBtn.setAttribute('aria-label', `Reset ${habit.name} streak`);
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
					resetBtn.title = 'Reset streak (log slip)';
					resetBtn.innerHTML = RESET_SVG;
				}, 3000);
				return;
			}
			if (confirmResetTimer) { clearTimeout(confirmResetTimer); confirmResetTimer = null; }
			resetBtn.classList.remove('is-confirming');
			resetBtn.title = 'Reset streak (log slip)';
			resetBtn.innerHTML = RESET_SVG;
			const resetDate = dayIso || getLocalIsoDate();
			emitChange(habit.id, 'slipped');
			syncQuitState(0);
			if (typeof onResetQuit === 'function') onResetQuit(habit.id, resetDate);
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
				getOptions,
				getValue: () => values[habit.id],
				onChangeValue: (nextVal) => {
					emitChange(habit.id, nextVal);
					const liveHabit = typeof getOptions === 'function' ? { ...habit, options: getOptions() } : habit;
					renderSelectTriggerContent(trigger, liveHabit, nextVal, removeOption);
					syncSelectState(nextVal);
				},
				onAddOption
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

		const pendingKey = `habit:${habit.id}`;
		const flushText = () => {
			if (typeof flushPendingKey === 'function') flushPendingKey(pendingKey);
			syncTextState(input.value);
			emitChange(habit.id, input.value);
		};
		input.addEventListener('input', () => {
			syncTextState(input.value);
			if (typeof schedulePending === 'function') {
				schedulePending(pendingKey, () => emitChange(habit.id, input.value), 250);
			}
		});
		input.addEventListener('blur', flushText);
		input.addEventListener('keydown', (ev) => {
			ev.stopPropagation();
			if (ev.key === 'Enter') input.blur();
		});
		right.appendChild(input);
	}

	if (isSkipped) {
		right.innerHTML = '';
		card.style.cursor = '';
		applyProgress(0, false);
		if (typeof onUnskipHabit === 'function') {
			const undoBtn = document.createElement('button');
			undoBtn.type = 'button';
			undoBtn.className = 'tht-undo-skip-btn';
			undoBtn.textContent = 'Undo';
			undoBtn.title = 'Restore habit for this day';
			undoBtn.addEventListener('click', (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				onUnskipHabit(habit.id);
			});
			right.appendChild(undoBtn);
		}
	} else if (habit.active && !hasRecordedValue(habit, values[habit.id]) && typeof onSkipHabit === 'function') {
		const skipBtn = document.createElement('button');
		skipBtn.type = 'button';
		skipBtn.className = 'tht-skip-btn';
		skipBtn.title = 'Rest today (keep streak)';
		skipBtn.setAttribute('aria-label', `Skip ${habit.name} for today`);
		skipBtn.innerHTML = '<i class="ti ti-circle-minus" aria-hidden="true"></i>';
		skipBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			onSkipHabit(habit.id);
		});
		right.prepend(skipBtn);
	}

	content.append(left, right);
	card.appendChild(content);
	return card;
}
