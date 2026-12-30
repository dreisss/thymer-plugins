/**
 * Custom Thymer Panel: Schedule-style Daily, 3-Day, Weekly & Monthly Planner for Habit Tracker.
 * Delegates workspace queries to `planner-repo.js`, pure geometry/clustering to `planner-layout.js`,
 * and day-entry mutations to `createTrackerSession` for live streak & progress locality.
 */

import {
	getLocalIsoDate,
	isHabitScheduledForDate,
	isPeriodScheduledForDate,
	isHabitCompleted,
	computeDayProgress,
	getUnscheduledActiveHabitsForDay,
	formatHabitTimeRange,
	resolveScheduleForDate,
	isHabitActiveOnDate,
	isPeriodActiveOnDate,
	hasRecordedValue,
	normalizeQuitStartDate,
	formatQuitDaysSummary
} from './schema.js';
import { addDaysIso, fromIsoDate, buildPeriodDates, shiftPeriodAnchor } from './analytics.js';
import {
	GRID_START_HOUR,
	GRID_END_HOUR,
	HOUR_HEIGHT,
	snapTopPx,
	snapSlotPx,
	getIsoWeekNumber,
	getWeekStartIso,
	parsePeriodSlot,
	computeOverlapColumns
} from './planner-layout.js';
import {
	createDateNavigator,
	createDateTimePicker,
	createInlineCalendar,
	createTimeRangeInput,
	createButton,
	createEmptyHint,
	mountPopover,
	renderIconHtml,
	escapeHtml,
	closeActivePopover,
	ensureThymerUIStyles,
	CHECK_SVG,
	GRIP_SVG,
	createCheckbox
} from '../../../shared/thymer-ui/index.js';
import { renderSelectTriggerContent, openSelectDropdown } from './pill-select.js';
import { buildHabitRow } from './tracker-section.js';

export function mountPlannerPanel(panel, ctx) {
	const root = panel?.getElement?.();
	if (!root) return () => {};
	if (ctx.ui) ensureThymerUIStyles(ctx.ui);

	let destroyed = false;
	let loadSeq = 0;
	let currentIso = ctx.initialIso || getLocalIsoDate();
	let viewMode = 'day'; // 'day' | '3days' | 'week' | 'month'
	let activeRecord = null;
	let activeSession = null;
	let activeEntry = { v: 1, values: {}, activities: {}, memory: '', extraHabits: [] };
	let dayTaskMetas = [];
	let cachedEvents = [];
	let taskQuery = '';
	let liveQueryTasks = null;
	let liveQueryTimer = null;
	let didInitialScroll = false;

	const COLLAPSE_KEY = 'tht_planner_collapsed_rail';
	let collapsedRail = new Set();
	try {
		const raw = localStorage.getItem(COLLAPSE_KEY);
		if (raw) collapsedRail = new Set(JSON.parse(raw));
	} catch {}
	const toggleRailCollapse = (key) => {
		if (collapsedRail.has(key)) collapsedRail.delete(key);
		else collapsedRail.add(key);
		try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify([...collapsedRail])); } catch {}
	};
	const createRailSection = (key, title, badgeText = '', extraEl = null) => {
		const sec = document.createElement('div');
		sec.className = 'tht-sched-rail-sec';
		const head = document.createElement('div');
		head.className = 'tht-sched-rail-head';

		const toggleBtn = document.createElement('button');
		toggleBtn.type = 'button';
		toggleBtn.className = 'tht-sched-rail-toggle';
		const isCollapsed = collapsedRail.has(key);
		toggleBtn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
		toggleBtn.innerHTML = `<i class="ti ${isCollapsed ? 'ti-chevron-right' : 'ti-chevron-down'}" aria-hidden="true"></i><span>${escapeHtml(title)}</span>${badgeText !== '' ? `<span class="tht-sched-rail-count">${escapeHtml(String(badgeText))}</span>` : ''}`;

		const body = document.createElement('div');
		body.className = 'tht-sched-rail-body';
		if (isCollapsed) body.style.display = 'none';

		toggleBtn.addEventListener('click', () => {
			toggleRailCollapse(key);
			const nowCollapsed = collapsedRail.has(key);
			toggleBtn.setAttribute('aria-expanded', nowCollapsed ? 'false' : 'true');
			const ico = toggleBtn.querySelector('i');
			if (ico) ico.className = `ti ${nowCollapsed ? 'ti-chevron-right' : 'ti-chevron-down'}`;
			body.style.display = nowCollapsed ? 'none' : '';
		});

		head.appendChild(toggleBtn);
		if (extraEl) head.appendChild(extraEl);
		sec.append(head, body);
		return { sec, body };
	};

	panel.setTitle?.('Habit Planner');
	root.innerHTML = '';

	const container = document.createElement('div');
	container.className = 'tht-sched tui-scroll';
	root.appendChild(container);

	const getVisibleRange = () => {
		if (viewMode === 'month') {
			const p = buildPeriodDates('month', currentIso);
			return { startIso: p.startIso, endIso: p.endIso };
		}
		if (viewMode === 'week') {
			const s = getWeekStartIso(currentIso);
			return { startIso: s, endIso: addDaysIso(s, 6) };
		}
		if (viewMode === '3days') {
			return { startIso: currentIso, endIso: addDaysIso(currentIso, 2) };
		}
		return { startIso: currentIso, endIso: currentIso };
	};

	const loadDayData = async (iso) => {
		const seq = ++loadSeq;
		const targetIso = iso || getLocalIsoDate();
		if (activeSession) {
			await activeSession.flush().catch(() => {});
		}
		const rec = await ctx.getRecordByIso(targetIso);
		if (destroyed || seq !== loadSeq) return false;

		currentIso = targetIso;
		activeRecord = rec;
		if (activeRecord && typeof ctx.createSession === 'function') {
			activeSession = ctx.createSession(activeRecord, currentIso);
			activeEntry = activeSession.getEntry();
		} else {
			activeSession = null;
			activeEntry = activeRecord ? ctx.readEntry(activeRecord) : { v: 1, values: {}, activities: {}, memory: '', extraHabits: [] };
		}

		dayTaskMetas = ctx.plannerRepo
			? await ctx.plannerRepo.getTasksForDay(currentIso, activeRecord)
			: [];
		if (destroyed || seq !== loadSeq) return false;

		const { startIso, endIso } = getVisibleRange();
		cachedEvents = ctx.plannerRepo
			? await ctx.plannerRepo.getEventsForRange(startIso, endIso)
			: [];
		if (destroyed || seq !== loadSeq) return false;
		return true;
	};

	const switchDate = async (iso) => {
		const ok = await loadDayData(iso);
		if (ok) await render();
	};

	const flushInputs = () => {
		const active = typeof document !== 'undefined' ? document.activeElement : null;
		if (active && root.contains(active) && typeof active.blur === 'function') {
			try { active.blur(); } catch {}
		}
		activeSession?.flush?.();
		ctx.onFlushCatalog?.();
	};

	const getEventsForDay = (iso) => (cachedEvents || []).filter((ev) => ev.startIso <= iso && ev.endIso >= iso);
	const getOffPeriodsForDay = (catalog, iso) => (catalog?.offPeriods || []).filter(
		(op) => op?.startDate && op?.endDate && iso >= op.startDate && iso <= op.endDate
	);

	const renderTopBar = () => {
		const dObj = fromIsoDate(currentIso);
		const isToday = currentIso === getLocalIsoDate();
		const yearStr = String(dObj.getFullYear());
		let mainTitle = '';
		if (viewMode === 'day') {
			mainTitle = dObj.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'long' });
		} else if (viewMode === '3days') {
			const endObj = fromIsoDate(addDaysIso(currentIso, 2));
			const m1 = dObj.toLocaleDateString('en-US', { month: 'short' });
			const m2 = endObj.toLocaleDateString('en-US', { month: 'short' });
			mainTitle = m1 === m2 ? `${m1} ${dObj.getDate()} – ${endObj.getDate()},` : `${m1} ${dObj.getDate()} – ${m2} ${endObj.getDate()},`;
		} else if (viewMode === 'month') {
			mainTitle = `${dObj.toLocaleDateString('en-US', { month: 'long' })},`;
		} else {
			mainTitle = `W${getIsoWeekNumber(dObj)}, ${dObj.toLocaleDateString('en-US', { month: 'long' })}`;
		}

		const wrap = document.createElement('div');
		wrap.className = 'tht-sched-topbar';

		const leftGroup = document.createElement('div');
		leftGroup.className = 'tht-sched-top-left';
		const heading = document.createElement('div');
		heading.className = 'tht-sched-heading';
		heading.innerHTML = `<span class="tht-sched-heading-main">${escapeHtml(mainTitle)}</span><span class="tht-sched-heading-year">${escapeHtml(yearStr)}</span>`;
		leftGroup.appendChild(heading);

		if (viewMode !== 'day') {
			const stepIso = (delta) => (
				viewMode === 'month'
					? shiftPeriodAnchor('month', currentIso, delta)
					: addDaysIso(currentIso, delta * (viewMode === 'week' ? 7 : 3))
			);
			leftGroup.appendChild(
				createDateNavigator({
					value: currentIso,
					label: viewMode === 'month' ? 'This Month' : (viewMode === 'week' ? 'This Week' : 'Today'),
					title: 'Jump to Today',
					isCurrent: isToday,
					onPrev: () => switchDate(stepIso(-1)),
					onToday: () => switchDate(getLocalIsoDate()),
					onNext: () => switchDate(stepIso(1)),
					onSelectDate: (iso) => switchDate(iso)
				})
			);
		}

		const rightGroup = document.createElement('div');
		rightGroup.className = 'tht-sched-top-right';

		const utilRight = document.createElement('div');
		utilRight.className = 'tht-sched-util-right';
		utilRight.append(
			createButton({
				label: 'Tracker',
				icon: 'ti-checkbox',
				variant: 'ghost',
				title: 'Habit Tracker: Tracker',
				onClick: () => { flushInputs(); ctx.onOpenTracker?.(currentIso); }
			}),
			createButton({
				label: 'Reports',
				icon: 'ti-chart-bar',
				variant: 'ghost',
				title: 'Habit Tracker: Reports',
				onClick: () => { flushInputs(); ctx.onOpenReports?.(); }
			}),
			createButton({
				label: 'Settings',
				icon: 'ti-settings',
				variant: 'ghost',
				title: 'Habit Tracker: Settings',
				onClick: () => { flushInputs(); ctx.onOpenSettings?.(); }
			})
		);

		const seg = document.createElement('div');
		seg.className = 'tht-rep-segmented';
		for (const m of [
			{ id: 'day', label: 'Day' },
			{ id: '3days', label: '3 Days' },
			{ id: 'week', label: 'Week' },
			{ id: 'month', label: 'Month' }
		]) {
			const b = document.createElement('button');
			b.type = 'button';
			b.className = `tht-rep-seg-btn${viewMode === m.id ? ' is-active' : ''}`;
			b.setAttribute('aria-pressed', String(viewMode === m.id));
			b.textContent = m.label;
			b.addEventListener('click', () => {
				if (viewMode === m.id) return;
				viewMode = m.id;
				loadDayData(currentIso).then((ok) => { if (ok) render(); });
			});
			seg.appendChild(b);
		}

		rightGroup.append(utilRight, seg);
		wrap.append(leftGroup, rightGroup);
		return wrap;
	};

	const openTimeEditPopover = (title, initialStart, initialEnd, anchorEl, onSave) => {
		closeActivePopover();
		const pop = document.createElement('div');
		pop.className = 'tui-popover tht-sched-edit-pop';
		pop.setAttribute('role', 'dialog');
		pop.setAttribute('aria-label', title);

		const head = document.createElement('div');
		head.className = 'tht-options-label';
		head.textContent = title;

		const tr = createTimeRangeInput({ startTime: initialStart || '', endTime: initialEnd || '' });
		const acts = document.createElement('div');
		acts.className = 'tui-row';
		acts.style.justifyContent = 'flex-end';
		acts.style.marginTop = '4px';
		acts.appendChild(
			createButton({
				label: 'Apply',
				icon: 'ti-check',
				variant: 'primary',
				onClick: async () => {
					const vals = tr.getValues();
					closeActivePopover();
					await onSave(vals.startTime, vals.endTime);
				}
			})
		);

		pop.append(head, tr.el, acts);
		mountPopover(pop, anchorEl, { minWidth: 240 });
	};

	const openEventEditPopover = (ev, anchorEl) => {
		closeActivePopover();
		const pop = document.createElement('div');
		pop.className = 'tui-popover tht-sched-edit-pop';
		pop.setAttribute('role', 'dialog');
		pop.setAttribute('aria-label', `Edit ${ev.title}`);

		const titleIn = document.createElement('input');
		titleIn.type = 'text';
		titleIn.className = 'tui-input';
		titleIn.value = ev.title || '';
		titleIn.placeholder = 'Event title…';

		let draftStartIso = ev.startIso;
		let draftEndIso = ev.endIso || ev.startIso;
		let draftStartTime = ev.startTime || '';
		let draftEndTime = ev.endTime || '';

		const startVal = ev.startTime ? `${ev.startIso}T${ev.startTime}:00` : ev.startIso;
		const endVal = ev.endIso && (ev.endIso !== ev.startIso || ev.endTime)
			? (ev.endTime ? `${ev.endIso}T${ev.endTime}:00` : ev.endIso)
			: null;

		const dtPicker = createDateTimePicker({
			value: startVal,
			endValue: endVal,
			allowRange: true,
			allowTimeToggle: true,
			includeTime: Boolean(ev.startTime),
			title: 'Event date & time',
			onChange: (iso, range) => {
				const sDt = range?.start ? new Date(range.start) : new Date(iso);
				if (!Number.isNaN(sDt.getTime())) {
					draftStartIso = getLocalIsoDate(sDt);
					draftStartTime = range?.includeTime
						? `${String(sDt.getHours()).padStart(2, '0')}:${String(sDt.getMinutes()).padStart(2, '0')}`
						: '';
				}
				if (range?.end) {
					const eDt = new Date(range.end);
					if (!Number.isNaN(eDt.getTime())) {
						draftEndIso = getLocalIsoDate(eDt);
						draftEndTime = range?.includeTime
							? `${String(eDt.getHours()).padStart(2, '0')}:${String(eDt.getMinutes()).padStart(2, '0')}`
							: '';
					}
				} else {
					draftEndIso = draftStartIso;
					draftEndTime = '';
				}
			}
		});

		const actions = document.createElement('div');
		actions.className = 'tui-row';
		actions.style.justifyContent = 'space-between';
		actions.style.marginTop = '4px';
		actions.append(
			createButton({
				label: 'Open page',
				icon: 'ti-external-link',
				variant: 'ghost',
				onClick: () => { closeActivePopover(); ctx.onOpenRecord?.(ev.record); }
			}),
			createButton({
				label: 'Save',
				icon: 'ti-check',
				variant: 'primary',
				onClick: async () => {
					closeActivePopover();
					if (ctx.plannerRepo) {
						await ctx.plannerRepo.updateEvent(ev, {
							title: titleIn.value.trim() || ev.title,
							startIso: draftStartIso,
							endIso: draftEndIso,
							startTime: draftStartTime,
							endTime: draftEndTime
						});
						await loadDayData(currentIso);
						render();
					}
				}
			})
		);

		pop.append(titleIn, dtPicker.el, actions);
		mountPopover(pop, anchorEl, { minWidth: 280 });
		requestAnimationFrame(() => titleIn.focus());
	};

	const renderEventCard = (ev, { compact = false, timed = false } = {}) => {
		const card = document.createElement('button');
		card.type = 'button';
		card.className = `tht-sched-event${compact ? ' is-compact' : ''}${timed ? ' is-timed' : ''}`;
		card.dataset.color = ev.color || 'blue';
		const timeLabel = ev.startTime
			? (ev.endTime ? `${ev.startTime} – ${ev.endTime}` : ev.startTime)
			: 'All day';
		card.title = `${ev.title} (${timeLabel}) — Click to edit`;
		if (timed) {
			card.innerHTML = `
				<div class="tht-sched-block-head">
					<span class="tht-sched-event-title">
						<i class="ti ti-calendar-event" aria-hidden="true"></i>
						<span>${escapeHtml(ev.title)}</span>
					</span>
					<span class="tht-sched-block-time">${escapeHtml(timeLabel)}</span>
				</div>
			`;
		} else {
			card.innerHTML = `
				<span class="tht-sched-event-title">
					<i class="ti ti-calendar-event" aria-hidden="true"></i>
					<span>${escapeHtml(ev.title)}</span>
				</span>
			`;
		}
		card.addEventListener('click', (clickEv) => {
			clickEv.stopPropagation();
			if (ctx.plannerRepo) openEventEditPopover(ev, card);
			else ctx.onOpenRecord?.(ev.record);
		});
		return card;
	};

	const renderTimedHabitRow = (habit, durMin = 60) => {
		const wrap = document.createElement('div');
		wrap.className = `tht-sched-habit-card${durMin <= 45 ? ' is-short' : ''}`;
		wrap.dataset.color = habit.color || 'blue';
		const val = activeEntry.values[habit.id];
		const isDone = isHabitCompleted(habit, val);
		if (isDone) wrap.classList.add('is-complete');

		const resolvedSched = resolveScheduleForDate(habit, currentIso);
		const timeRange = formatHabitTimeRange(resolvedSched);

		const head = document.createElement('div');
		head.className = 'tht-sched-block-head';
		const pill = document.createElement('span');
		pill.className = 'tht-habit-pill';
		pill.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(habit.icon)}</span><span class="tht-habit-name">${escapeHtml(habit.name)}</span>`;
		head.appendChild(pill);

		if (timeRange) {
			const timeBtn = document.createElement('button');
			timeBtn.type = 'button';
			timeBtn.className = 'tht-time-chip tht-sched-time-edit';
			timeBtn.title = 'Edit planned time';
			timeBtn.innerHTML = `<i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(timeRange)}</span>`;
			timeBtn.addEventListener('click', (ev) => {
				ev.stopPropagation();
				openTimeEditPopover(`Time — ${habit.name}`, resolvedSched.startTime, resolvedSched.endTime, timeBtn, async (s, e) => {
					await ctx.onUpdateHabitTime?.(habit.id, s, e);
					render();
				});
			});
			head.appendChild(timeBtn);
		}

		const ctrl = document.createElement('div');
		ctrl.className = 'tht-sched-habit-ctrl';

		const commitHabitVal = (nextVal) => {
			if (activeSession) activeSession.setHabitValue(habit.id, nextVal);
			else activeEntry.values[habit.id] = nextVal;
		};

		if (habit.type === 'checkbox') {
			const { el: box } = createCheckbox({
				checked: isDone,
				label: habit.name,
				className: 'tht-card-action-btn',
				onChange: () => {
					commitHabitVal(activeEntry.values[habit.id] !== true);
					render();
				}
			});
			wrap.addEventListener('click', (ev) => { if (ev.target !== box && !box.contains(ev.target) && !ev.target.closest('button')) { commitHabitVal(activeEntry.values[habit.id] !== true); render(); } });
			ctrl.appendChild(box);
		} else if (habit.type === 'number') {
			const cur = typeof val === 'number' ? val : 0;
			const target = typeof habit.target === 'number' && habit.target > 0 ? habit.target : 0;
			const lbl = document.createElement('span');
			lbl.className = 'tht-sched-num-lbl';
			lbl.textContent = target > 0 ? `${cur} / ${target}${habit.unit ? ` ${habit.unit}` : ''}` : String(cur);
			const plus = document.createElement('button');
			plus.type = 'button';
			plus.className = 'tht-card-action-btn';
			plus.innerHTML = '<i class="ti ti-plus" aria-hidden="true"></i>';
			plus.addEventListener('click', () => { commitHabitVal(cur + 1); render(); });
			ctrl.append(lbl, plus);
		} else if (habit.type === 'select' || habit.type === 'multiselect') {
			const trigger = document.createElement('button');
			trigger.type = 'button';
			trigger.className = 'tht-select-trigger tht-sched-act-trigger';
			renderSelectTriggerContent(trigger, habit, val);
			trigger.addEventListener('click', (ev) => {
				ev.stopPropagation();
				openSelectDropdown({
					triggerEl: trigger,
					habit,
					getValue: () => activeEntry.values[habit.id],
					onChangeValue: (nextVal) => { commitHabitVal(nextVal); render(); },
					onAddOption: ctx.onAddOption,
					onClose: ctx.onFlushCatalog
				});
			});
			ctrl.appendChild(trigger);
		} else if (habit.type === 'quit') {
			const lbl = document.createElement('span');
			lbl.className = 'tht-sched-num-lbl';
			const startIso = normalizeQuitStartDate(habit.quitStartedAt);
			const todayIso = getLocalIsoDate();
			if (currentIso > todayIso) lbl.textContent = 'Future';
			else if (currentIso < startIso) lbl.textContent = 'Not started';
			else if (val === 'slipped' || val?.slipped === true) lbl.textContent = 'Reset';
			else {
				const diffDays = Math.max(1, Math.floor((fromIsoDate(currentIso) - fromIsoDate(startIso)) / 86400000) + 1);
				lbl.textContent = formatQuitDaysSummary(diffDays, habit.target || 0).label;
			}
			ctrl.appendChild(lbl);
		} else {
			const inp = document.createElement('input');
			inp.type = 'text';
			inp.className = 'tht-text-input';
			inp.placeholder = 'Note…';
			inp.value = typeof val === 'string' ? val : '';
			inp.addEventListener('blur', () => {
				if (inp.value !== (activeEntry.values[habit.id] || '')) commitHabitVal(inp.value);
			});
			ctrl.appendChild(inp);
		}

		wrap.append(head, ctrl);
		return wrap;
	};

	const renderHourGutter = () => {
		const gutter = document.createElement('div');
		gutter.className = 'tht-sched-hours';
		gutter.style.height = `${(GRID_END_HOUR - GRID_START_HOUR + 1) * HOUR_HEIGHT}px`;
		for (let h = GRID_START_HOUR; h <= GRID_END_HOUR; h++) {
			const lbl = document.createElement('div');
			lbl.className = 'tht-sched-hour-lbl';
			lbl.style.height = `${HOUR_HEIGHT}px`;
			lbl.textContent = `${String(h).padStart(2, '0')}:00`;
			gutter.appendChild(lbl);
		}
		return gutter;
	};

	const createHourColumn = (className) => {
		const col = document.createElement('div');
		col.className = className;
		col.style.height = `${(GRID_END_HOUR - GRID_START_HOUR + 1) * HOUR_HEIGHT}px`;
		for (let h = GRID_START_HOUR; h <= GRID_END_HOUR; h++) {
			const line = document.createElement('div');
			line.className = 'tht-sched-hour-line';
			line.style.top = `${(h - GRID_START_HOUR) * HOUR_HEIGHT}px`;
			col.appendChild(line);
		}
		return col;
	};

	const appendNowLine = (colEl) => {
		const now = new Date();
		const nowMin = now.getHours() * 60 + now.getMinutes();
		if (nowMin < GRID_START_HOUR * 60 || nowMin > (GRID_END_HOUR + 1) * 60) return;
		const line = document.createElement('div');
		line.className = 'tht-sched-now-line';
		line.style.top = `${Math.round(((nowMin - GRID_START_HOUR * 60) / 60) * HOUR_HEIGHT)}px`;
		colEl.appendChild(line);
	};

	const layoutTimedBlocks = (colEl, items, padPx = 4) => {
		for (const item of computeOverlapColumns(items)) {
			const leftPct = (item.col / item.totalCols) * 100;
			const widthPct = (1 / item.totalCols) * 100;
			item.el.style.left = `calc(${leftPct}% + ${padPx}px)`;
			item.el.style.width = `calc(${widthPct}% - ${padPx * 2}px)`;
			item.el.style.right = 'auto';
			colEl.appendChild(item.el);
		}
	};

	const renderDayView = () => {
		const catalog = ctx.getCatalog();
		const streaks = typeof ctx.getStreaks === 'function' ? (ctx.getStreaks() || {}) : {};
		const shell = document.createElement('div');
		shell.className = 'tht-sched-day-shell';

		const rail = document.createElement('div');
		rail.className = 'tht-sched-day-rail';
		rail.appendChild(
			createInlineCalendar({
				value: currentIso,
				onSelectDate: (iso) => switchDate(iso),
				onPrevDay: () => switchDate(addDaysIso(currentIso, -1)),
				onNextDay: () => switchDate(addDaysIso(currentIso, 1)),
				onToday: () => switchDate(getLocalIsoDate())
			}).el
		);

		const dayOffs = getOffPeriodsForDay(catalog, currentIso);
		if (dayOffs.length > 0) {
			const offWrap = document.createElement('div');
			offWrap.className = 'tht-sched-off-list';
			for (const op of dayOffs) {
				const pill = document.createElement('span');
				pill.className = 'tht-sched-off-pill';
				pill.innerHTML = `<i class="ti ti-calendar-event" aria-hidden="true"></i><span>${escapeHtml(op.name)}</span>`;
				offWrap.appendChild(pill);
			}
			rail.appendChild(offWrap);
		}

		const scheduledHabits = (catalog.habits || [])
			.filter((h) => (isHabitActiveOnDate(h, currentIso) || hasRecordedValue(h, activeEntry.values?.[h.id])) && isHabitScheduledForDate(h, currentIso, catalog, activeEntry))
			.sort((a, b) => a.order - b.order);
		const anytimeHabits = scheduledHabits.filter((h) => !formatHabitTimeRange(resolveScheduleForDate(h, currentIso)));
		const timedHabits = scheduledHabits.filter((h) => Boolean(formatHabitTimeRange(resolveScheduleForDate(h, currentIso))));

		const unscheduled = getUnscheduledActiveHabitsForDay(catalog, activeEntry.values, currentIso, activeEntry.extraHabits);
		if (anytimeHabits.length > 0 || unscheduled.length > 0) {
			let extraTriggerBtn = null;
			if (unscheduled.length > 0) {
				extraTriggerBtn = document.createElement('button');
				extraTriggerBtn.type = 'button';
				extraTriggerBtn.className = 'tht-extra-btn';
				extraTriggerBtn.innerHTML = `<i class="ti ti-plus" aria-hidden="true"></i><span>Extra</span>`;
				extraTriggerBtn.title = 'Add unscheduled habit for today';
				extraTriggerBtn.addEventListener('click', (ev) => {
					ev.stopPropagation();
					const pop = document.createElement('div');
					pop.className = 'tui-popover tht-sched-edit-pop';
					const chips = document.createElement('div');
					chips.className = 'tht-off-habits-wrap';
					for (const h of unscheduled) {
						const btn = document.createElement('button');
						btn.type = 'button';
						btn.className = 'tht-off-habit-chip';
						btn.dataset.color = h.color || 'blue';
						btn.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(h.icon)}</span><span>${escapeHtml(h.name)}</span>`;
						btn.addEventListener('click', () => {
							if (activeSession) activeSession.addExtraHabit(h.id);
							else if (!activeEntry.extraHabits.includes(h.id)) activeEntry.extraHabits = [...activeEntry.extraHabits, h.id];
							closeActivePopover();
							render();
						});
						chips.appendChild(btn);
					}
					pop.appendChild(chips);
					mountPopover(pop, extraTriggerBtn, { minWidth: 220 });
				});
			}

			const { sec: habSec, body: habBody } = createRailSection('anytime', 'Anytime Habits', anytimeHabits.length, extraTriggerBtn);
			if (anytimeHabits.length > 0) {
				const habList = document.createElement('div');
				habList.className = 'tht-sched-anytime-list';
				for (const h of anytimeHabits) {
					habList.appendChild(
						buildHabitRow(
							h,
							activeEntry.values,
							(habitId, nextVal) => {
								if (activeSession) activeSession.setHabitValue(habitId, nextVal);
								else activeEntry.values[habitId] = nextVal;
							},
							ctx.onAddOption,
							ctx.onFlushCatalog,
							streaks[h.id] || 0,
							null,
							activeEntry.extraHabits.includes(h.id),
							null,
							currentIso
						)
					);
				}
				habBody.appendChild(habList);
			} else {
				habBody.appendChild(createEmptyHint('No anytime habits scheduled today.'));
			}
			rail.appendChild(habSec);
		}

		// Main hourly grid (created before task drag wiring so dayCol is in scope)
		const main = document.createElement('div');
		main.className = 'tht-sched-day-main';
		const periods = (catalog.activities?.periods || [])
			.filter((p) => (isPeriodActiveOnDate(p, currentIso) || (activeEntry.activities?.[p.id]?.length > 0)) && isPeriodScheduledForDate(p, currentIso, catalog))
			.sort((a, b) => a.order - b.order);
		const allTags = catalog.activities?.tags || [];
		const dayEvents = getEventsForDay(currentIso);
		const allDayEvents = dayEvents.filter((ev) => !ev.startTime);
		const timedEvents = dayEvents.filter((ev) => Boolean(ev.startTime));

		if (allDayEvents.length > 0) {
			const anyBar = document.createElement('div');
			anyBar.className = 'tht-sched-allday';
			anyBar.innerHTML = `<span class="tht-sched-allday-lbl">All day</span>`;
			const anyItems = document.createElement('div');
			anyItems.className = 'tht-sched-allday-items';
			for (const ev of allDayEvents) anyItems.appendChild(renderEventCard(ev, { compact: true }));
			anyBar.appendChild(anyItems);
			main.appendChild(anyBar);
		}

		const hasPeriods = periods.length > 0;
		if (hasPeriods) {
			const laneHeads = document.createElement('div');
			laneHeads.className = 'tht-sched-lane-heads';
			laneHeads.innerHTML = `<span></span><span>Schedule</span><span>Periods</span>`;
			main.appendChild(laneHeads);
		}

		const grid = document.createElement('div');
		grid.className = `tht-sched-day-grid${hasPeriods ? ' has-periods' : ''}`;
		grid.appendChild(renderHourGutter());

		const dayCol = createHourColumn('tht-sched-day-col');
		if (currentIso === getLocalIsoDate()) appendNowLine(dayCol);

		const startTaskGridDrag = (pt, rowEl, downEv) => {
			if (downEv.button !== 0 && downEv.pointerType === 'mouse') return;
			const startX = downEv.clientX;
			const startY = downEv.clientY;
			let dragging = false;
			let ghost = null;
			let dropLine = null;
			let dropMin = null;

			const cleanup = () => {
				document.removeEventListener('pointermove', onMove, true);
				document.removeEventListener('pointerup', onUp, true);
				document.removeEventListener('pointercancel', onCancel, true);
				ghost?.remove();
				dropLine?.remove();
				rowEl.classList.remove('is-dragging-task');
				document.body.classList.remove('tui-is-dragging');
			};

			const onMove = (mvEv) => {
				if (!dragging) {
					if (Math.hypot(mvEv.clientX - startX, mvEv.clientY - startY) < 6) return;
					dragging = true;
					const rect = rowEl.getBoundingClientRect();
					ghost = rowEl.cloneNode(true);
					ghost.classList.add('tui-drag-ghost');
					ghost.style.width = `${Math.round(rect.width)}px`;
					ghost.style.left = `${Math.round(rect.left)}px`;
					ghost.style.top = `${Math.round(rect.top)}px`;
					document.body.appendChild(ghost);
					rowEl.classList.add('is-dragging-task');
					document.body.classList.add('tui-is-dragging');
					dropLine = document.createElement('div');
					dropLine.className = 'tht-sched-drop-line';
				}
				mvEv.preventDefault();
				ghost.style.left = `${Math.round(mvEv.clientX - 18)}px`;
				ghost.style.top = `${Math.round(mvEv.clientY - 14)}px`;

				const colRect = dayCol.getBoundingClientRect();
				if (mvEv.clientX >= colRect.left && mvEv.clientX <= colRect.right && mvEv.clientY >= colRect.top && mvEv.clientY <= colRect.bottom) {
					const rawMin = GRID_START_HOUR * 60 + ((mvEv.clientY - colRect.top) / HOUR_HEIGHT) * 60;
					const snappedMin = Math.max(0, Math.min(23 * 60 + 45, Math.round(rawMin / 15) * 15));
					dropMin = snappedMin;
					dropLine.style.top = `${snapTopPx(((snappedMin - GRID_START_HOUR * 60) / 60) * HOUR_HEIGHT)}px`;
					dropLine.dataset.time = `${String(Math.floor(snappedMin / 60)).padStart(2, '0')}:${String(snappedMin % 60).padStart(2, '0')}`;
					if (!dropLine.parentElement) dayCol.appendChild(dropLine);
				} else {
					dropMin = null;
					dropLine.remove();
				}
			};

			const onUp = async () => {
				const targetMin = dropMin;
				const wasDragging = dragging;
				cleanup();
				if (wasDragging && targetMin !== null && ctx.plannerRepo) {
					const sStr = `${String(Math.floor(targetMin / 60)).padStart(2, '0')}:${String(targetMin % 60).padStart(2, '0')}`;
					const dur = pt.startTime && pt.endTime
						? Math.max(30, parsePeriodSlot({ startTime: pt.startTime, endTime: pt.endTime }, 0).endMin - parsePeriodSlot({ startTime: pt.startTime, endTime: pt.endTime }, 0).startMin)
						: 30;
					const eMin = Math.min(24 * 60, targetMin + dur);
					const eStr = `${String(Math.floor(eMin / 60)).padStart(2, '0')}:${String(eMin % 60).padStart(2, '0')}`;
					await ctx.plannerRepo.updateTaskTime(pt, sStr, eStr, currentIso);
					await loadDayData(currentIso);
					render();
				}
			};

			document.addEventListener('pointermove', onMove, true);
			document.addEventListener('pointerup', onUp, true);
			document.addEventListener('pointercancel', cleanup, true);
		};

		// Upcoming section (due & overdue tasks, text filter only, inline edit, links, drag-to-schedule)
		const { sec: upcomingSec, body: upcomingBody } = createRailSection('upcoming', 'Upcoming', dayTaskMetas.length);

		if (dayTaskMetas.length === 0) {
			upcomingBody.appendChild(createEmptyHint('No due or overdue tasks.'));
		} else {
			const searchIn = document.createElement('input');
			searchIn.type = 'search';
			searchIn.className = 'tui-input tht-sched-task-search';
			searchIn.placeholder = 'Filter upcoming or @query…';
			searchIn.value = taskQuery;

			const listEl = document.createElement('div');
			listEl.className = 'tht-sched-task-list';

			const renderTaskContent = (lblEl, pt) => {
				lblEl.innerHTML = '';
				const segs = Array.isArray(pt.task?.segments) ? pt.task.segments : [];
				if (segs.length === 0) {
					lblEl.appendChild(document.createTextNode(pt.label));
				} else {
					for (const seg of segs) {
						if (!seg || seg.type === 'datetime') continue;
						if (typeof seg.text === 'string') {
							lblEl.appendChild(document.createTextNode(seg.text));
						} else if (seg.text && typeof seg.text === 'object' && seg.text.title) {
							const linkBtn = document.createElement('button');
							linkBtn.type = 'button';
							linkBtn.className = 'tht-sched-task-link';
							linkBtn.textContent = seg.text.title;
							linkBtn.title = `Open ${seg.text.title}`;
							linkBtn.addEventListener('click', (ev) => {
								ev.stopPropagation();
								if (seg.text.guid) ctx.onOpenLinkedRecord?.(seg.text.guid);
							});
							lblEl.appendChild(linkBtn);
						}
					}
					if (!lblEl.textContent.trim()) lblEl.appendChild(document.createTextNode(pt.label));
				}
				if (pt.taskIso) {
					const dObj = fromIsoDate(pt.taskIso);
					const dateTxt = dObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
					const dateBadge = document.createElement('span');
					dateBadge.className = `tht-sched-task-date${pt.isOverdue ? ' is-overdue' : ''}`;
					dateBadge.textContent = pt.startTime ? `${dateTxt} ${pt.startTime}` : dateTxt;
					dateBadge.title = pt.isOverdue ? `Task OVERDUE ${dateTxt}` : `Due ${dateTxt}`;
					lblEl.appendChild(document.createTextNode(' '));
					lblEl.appendChild(dateBadge);
				} else if (pt.startTime) {
					const tm = document.createElement('span');
					tm.className = 'tht-sched-task-date';
					tm.textContent = pt.endTime ? `${pt.startTime}–${pt.endTime}` : pt.startTime;
					lblEl.appendChild(document.createTextNode(' '));
					lblEl.appendChild(tm);
				}
			};

			const drawTasksList = () => {
				listEl.innerHTML = '';
				const rawQ = taskQuery.trim();
				const isLiveQuery = rawQ.startsWith('@');
				const q = rawQ.toLowerCase();
				const sourceList = isLiveQuery && Array.isArray(liveQueryTasks) ? liveQueryTasks : dayTaskMetas;
				const filtered = isLiveQuery
					? sourceList
					: sourceList.filter((pt) => !q || pt.label.toLowerCase().includes(q));

				if (filtered.length === 0) {
					listEl.appendChild(createEmptyHint('No matching tasks.'));
					return;
				}

				for (const pt of filtered.slice(0, 20)) {
					const row = document.createElement('div');
					row.className = `tht-sched-task${pt.isDone ? ' is-done' : ''}${pt.isOverdue ? ' is-overdue' : ''}`;
					row.title = 'Click text to edit · Drag onto Schedule to set time';

					const grip = document.createElement('span');
					grip.className = 'tht-sched-task-grip';
					grip.setAttribute('aria-hidden', 'true');
					grip.title = 'Drag onto Schedule to set time';
					grip.innerHTML = GRIP_SVG;

					const { el: checkBtn } = createCheckbox({
						checked: pt.isDone,
						label: pt.label,
						className: 'tht-card-action-btn',
						onChange: async () => {
							try {
								await pt.task.setMetaProperty?.('done', pt.isDone ? 'none' : 'done');
								await loadDayData(currentIso);
								render();
							} catch {}
						}
					});

					const lblEl = document.createElement('span');
					lblEl.className = 'tht-sched-task-lbl';
					renderTaskContent(lblEl, pt);

					const openBtn = document.createElement('button');
					openBtn.type = 'button';
					openBtn.className = 'tht-sched-task-open-btn';
					openBtn.title = 'Open original task';
					openBtn.setAttribute('aria-label', `Open ${pt.label}`);
					openBtn.innerHTML = '<i class="ti ti-arrow-up-right" aria-hidden="true"></i>';
					openBtn.addEventListener('click', (ev) => {
						ev.stopPropagation();
						ctx.onOpenTask?.(pt.task);
					});
					lblEl.appendChild(openBtn);

					let isEditingTitle = false;
					lblEl.addEventListener('click', (ev) => {
						if (ev.target.closest('.tht-sched-task-link, .tht-sched-task-open-btn, .tht-sched-task-text') || isEditingTitle) return;
					});

					const textNodes = [];
					for (const child of [...lblEl.childNodes]) {
						if (child.nodeType === 3) textNodes.push(child);
					}
					const rawTextVal = textNodes.map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();
					if (textNodes.length > 0 && rawTextVal) {
						const editSpan = document.createElement('span');
						editSpan.className = 'tht-sched-task-text';
						editSpan.textContent = rawTextVal;
						lblEl.insertBefore(editSpan, textNodes[0]);
						for (const tn of textNodes) tn.remove();

						editSpan.addEventListener('click', (ev) => {
							if (isEditingTitle) return;
							ev.stopPropagation();
							isEditingTitle = true;
							editSpan.contentEditable = 'true';
							editSpan.focus();
							let committed = false;
							const finishEdit = async (save) => {
								if (committed) return;
								committed = true;
								isEditingTitle = false;
								editSpan.contentEditable = 'false';
								const nextVal = editSpan.textContent.replace(/\s+/g, ' ').trim();
								if (save && nextVal && nextVal !== rawTextVal && ctx.plannerRepo) {
									await ctx.plannerRepo.updateTaskTitle(pt, nextVal);
									await loadDayData(currentIso);
									render();
								} else {
									editSpan.textContent = rawTextVal;
								}
							};
							editSpan.addEventListener('keydown', (kev) => {
								if (kev.key === 'Enter') { kev.preventDefault(); finishEdit(true); }
								else if (kev.key === 'Escape') { kev.preventDefault(); kev.stopPropagation(); finishEdit(false); }
							}, { once: false });
							editSpan.addEventListener('blur', () => finishEdit(true), { once: true });
						});
					}

					row.addEventListener('pointerdown', (ev) => {
						if (isEditingTitle || checkBtn.contains(ev.target) || openBtn.contains(ev.target) || ev.target.closest('.tht-sched-task-link, [contenteditable="true"]')) return;
						startTaskGridDrag(pt, row, ev);
					});

					row.append(grip, checkBtn, lblEl);
					listEl.appendChild(row);
				}

				if (filtered.length > 20) {
					const capNote = document.createElement('div');
					capNote.className = 'tht-empty-hint';
					capNote.textContent = `Showing 20 of ${filtered.length} tasks — filter to narrow down.`;
					listEl.appendChild(capNote);
				}
			};

			searchIn.addEventListener('input', () => {
				taskQuery = searchIn.value;
				if (liveQueryTimer) { clearTimeout(liveQueryTimer); liveQueryTimer = null; }
				const trimmed = taskQuery.trim();
				if (trimmed.startsWith('@') && ctx.plannerRepo?.searchTasksByQuery) {
					liveQueryTimer = setTimeout(async () => {
						liveQueryTimer = null;
						const res = await ctx.plannerRepo.searchTasksByQuery(trimmed, currentIso);
						if (!destroyed && taskQuery.trim() === trimmed) {
							liveQueryTasks = res;
							drawTasksList();
						}
					}, 180);
				} else {
					liveQueryTasks = null;
					drawTasksList();
				}
			});
			drawTasksList();
			upcomingBody.append(searchIn, listEl);
		}
		rail.appendChild(upcomingSec);

		if (catalog.activities?.showMemory !== false) {
			const { sec: memSec, body: memBody } = createRailSection('memory', 'Memory');
			const ta = document.createElement('textarea');
			ta.className = 'tht-text-input tht-memory-textarea';
			ta.rows = 1;
			ta.placeholder = 'Highlight of the day…';
			ta.value = activeEntry.memory || '';
			const autoGrow = () => { ta.style.height = 'auto'; if (ta.scrollHeight > 0) ta.style.height = `${ta.scrollHeight}px`; };
			let memTimer = null;
			const flushMem = () => {
				if (memTimer) { clearTimeout(memTimer); memTimer = null; }
				if (ta.value !== (activeEntry.memory || '')) {
					if (activeSession) activeSession.setMemory(ta.value);
					else activeEntry.memory = ta.value;
				}
			};
			ta.addEventListener('input', () => { autoGrow(); if (memTimer) clearTimeout(memTimer); memTimer = setTimeout(flushMem, 250); });
			ta.addEventListener('blur', flushMem);
			memBody.appendChild(ta);
			requestAnimationFrame(autoGrow);
			rail.appendChild(memSec);
		}

		// Populate Schedule lane
		const dayTimedItems = [];
		for (const pt of dayTaskMetas.filter((t) => Boolean(t.startTime))) {
			const slot = parsePeriodSlot({ startTime: pt.startTime, endTime: pt.endTime }, 0);
			const tBlock = document.createElement('div');
			tBlock.className = `tht-sched-event is-timed tht-sched-task-slot${pt.isDone ? ' is-done' : ''}`;
			tBlock.dataset.color = pt.isDone ? 'green' : 'purple';
			const topPx = snapTopPx(((slot.startMin - GRID_START_HOUR * 60) / 60) * HOUR_HEIGHT) + 1;
			const heightPx = Math.max(22, snapSlotPx(((slot.endMin - slot.startMin) / 60) * HOUR_HEIGHT) - 2);
			tBlock.style.top = `${topPx}px`;
			tBlock.style.height = `${heightPx}px`;
			tBlock.innerHTML = `
				<div class="tht-sched-block-head">
					<span class="tht-sched-event-title">
						<i class="ti ${pt.isDone ? 'ti-check' : 'ti-checkbox'}" aria-hidden="true"></i>
						<span>${escapeHtml(pt.label)}</span>
					</span>
					<span class="tht-sched-block-time">${escapeHtml(slot.label)}</span>
				</div>
			`;
			tBlock.addEventListener('click', (ev) => {
				ev.stopPropagation();
				openTimeEditPopover('Task time', pt.startTime, pt.endTime, tBlock, async (s, e) => {
					await ctx.plannerRepo?.updateTaskTime(pt, s, e, currentIso);
					await loadDayData(currentIso);
					render();
				});
			});
			dayTimedItems.push({ startMin: slot.startMin, endMin: slot.endMin, el: tBlock });
		}

		for (const ev of timedEvents) {
			const slot = parsePeriodSlot({ startTime: ev.startTime, endTime: ev.endTime }, 0);
			const evCard = renderEventCard(ev, { timed: true });
			const topPx = snapTopPx(((slot.startMin - GRID_START_HOUR * 60) / 60) * HOUR_HEIGHT) + 1;
			const heightPx = Math.max(22, snapSlotPx(((slot.endMin - slot.startMin) / 60) * HOUR_HEIGHT) - 2);
			evCard.style.top = `${topPx}px`;
			evCard.style.height = `${heightPx}px`;
			dayTimedItems.push({ startMin: slot.startMin, endMin: slot.endMin, el: evCard });
		}

		timedHabits.forEach((h, idx) => {
			const slot = parsePeriodSlot(h, idx, currentIso);
			const durMin = Math.max(30, slot.endMin - slot.startMin);
			const block = document.createElement('div');
			block.className = `tht-sched-block is-habit-slot${durMin <= 45 ? ' is-short-period' : ''}`;
			block.dataset.color = h.color || 'blue';
			const topPx = snapTopPx(((slot.startMin - GRID_START_HOUR * 60) / 60) * HOUR_HEIGHT) + 1;
			const heightPx = Math.max(22, snapSlotPx((durMin / 60) * HOUR_HEIGHT) - 2);
			block.style.top = `${topPx}px`;
			block.style.height = `${heightPx}px`;
			block.appendChild(renderTimedHabitRow(h, durMin));
			dayTimedItems.push({ startMin: slot.startMin, endMin: slot.endMin, el: block });
		});

		layoutTimedBlocks(dayCol, dayTimedItems, 5);
		grid.appendChild(dayCol);

		// Populate Periods lane
		if (hasPeriods) {
			const periodsCol = createHourColumn('tht-sched-day-col tht-sched-periods-col');
			if (currentIso === getLocalIsoDate()) appendNowLine(periodsCol);

			const periodTimedItems = [];
			periods.forEach((period, idx) => {
				const slot = parsePeriodSlot(period, idx, currentIso);
				const durMin = Math.max(30, slot.endMin - slot.startMin);
				const block = document.createElement('div');
				block.className = `tht-sched-block${durMin <= 45 ? ' is-short-period' : ''}`;
				block.dataset.color = period.color || 'blue';
				const topPx = snapTopPx(((slot.startMin - GRID_START_HOUR * 60) / 60) * HOUR_HEIGHT) + 1;
				const heightPx = Math.max(22, snapSlotPx((durMin / 60) * HOUR_HEIGHT) - 2);
				block.style.top = `${topPx}px`;
				block.style.height = `${heightPx}px`;

				const bHead = document.createElement('div');
				bHead.className = 'tht-sched-block-head';
				bHead.innerHTML = `
					<span class="tht-sched-block-title">
						<span class="tht-period-icon" data-color="${escapeHtml(period.color || 'blue')}">${renderIconHtml(period.icon)}</span>
						<span>${escapeHtml(period.name)}</span>
					</span>
					<span class="tht-time-chip"><i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(slot.label)}</span></span>
				`;
				block.appendChild(bHead);

				const trigger = document.createElement('button');
				trigger.type = 'button';
				trigger.className = 'tht-select-trigger tht-sched-act-trigger';
				renderSelectTriggerContent(trigger, { type: 'multiselect', options: allTags }, activeEntry.activities[period.id] || []);
				trigger.addEventListener('click', (ev) => {
					ev.stopPropagation();
					openSelectDropdown({
						triggerEl: trigger,
						habit: { id: period.id, type: 'multiselect', options: allTags.filter((t) => t.active !== false) },
						getValue: () => activeEntry.activities[period.id] || [],
						onChangeValue: (nextIds) => {
							if (activeSession) activeSession.setPeriodTags(period.id, nextIds);
							else activeEntry.activities[period.id] = nextIds;
							render();
						},
						onAddOption: async (_id, labelText) => {
							const created = await ctx.onAddActivityTag(labelText);
							if (created && !allTags.some((t) => t.id === created.id)) allTags.push(created);
							return created;
						},
						onClose: ctx.onFlushCatalog
					});
				});
				block.appendChild(trigger);
				periodTimedItems.push({ startMin: slot.startMin, endMin: slot.endMin, el: block });
			});

			layoutTimedBlocks(periodsCol, periodTimedItems, 5);
			grid.appendChild(periodsCol);
		}

		main.appendChild(grid);
		shell.append(rail, main);
		return shell;
	};

	const renderMultiDayView = async () => {
		const catalog = ctx.getCatalog();
		const numDays = viewMode === '3days' ? 3 : 7;
		const startIso = viewMode === '3days' ? currentIso : getWeekStartIso(currentIso);
		const todayIso = getLocalIsoDate();

		const board = document.createElement('div');
		board.className = 'tht-sched-week-board';
		board.style.setProperty('--tht-wk-cols', String(numDays));

		const days = [];
		for (let i = 0; i < numDays; i++) {
			const iso = addDaysIso(startIso, i);
			const rec = iso === currentIso ? activeRecord : await ctx.getRecordByIso(iso);
			if (destroyed) return board;
			const entry = rec ? ctx.readEntry(rec) : { values: {}, activities: {}, extraHabits: [] };
			days.push({ iso, rec, entry });
		}

		const headRow = document.createElement('div');
		headRow.className = 'tht-sched-week-head';
		const corner = document.createElement('div');
		corner.className = 'tht-sched-week-corner';
		headRow.appendChild(corner);

		for (const day of days) {
			const dObj = fromIsoDate(day.iso);
			const dowLbl = dObj.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
			const prog = computeDayProgress(catalog, day.entry.values, day.iso, day.entry.extraHabits);
			const progHtml = prog.total > 0
				? `<span class="tht-sched-week-prog${prog.done === prog.total ? ' is-complete' : ''}">${prog.done}/${prog.total}</span>`
				: '';
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = `tht-sched-week-dayhead${day.iso === todayIso ? ' is-today' : ''}`;
			btn.title = `Open ${day.iso} in Day view`;
			btn.innerHTML = `<span class="tht-sched-week-daynum">${dObj.getDate()}</span><span>${escapeHtml(dowLbl)}</span>${progHtml}`;
			btn.addEventListener('click', () => { viewMode = 'day'; switchDate(day.iso); });
			headRow.appendChild(btn);
		}
		board.appendChild(headRow);

		const activePeriods = (catalog.activities?.periods || []).filter((p) => p.active).sort((a, b) => a.order - b.order);
		const allTags = catalog.activities?.tags || [];

		const renderMiniHabit = (day, h) => {
			const ok = isHabitCompleted(h, day.entry.values?.[h.id]);
			const item = document.createElement(h.type === 'checkbox' ? 'button' : 'div');
			if (h.type === 'checkbox') item.type = 'button';
			item.className = `tht-sched-mini-habit${ok ? ' is-done' : ''}${h.type === 'checkbox' ? ' is-clickable' : ''}`;
			item.dataset.color = h.color || 'blue';
			item.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(h.icon)}</span><span class="tht-sched-mini-habit-lbl">${escapeHtml(h.name)}</span>`;
			if (h.type === 'checkbox' && day.rec) {
				item.addEventListener('click', async (ev) => {
					ev.stopPropagation();
					const nextVal = day.entry.values[h.id] !== true;
					if (day.iso === currentIso && activeSession) {
						activeSession.setHabitValue(h.id, nextVal);
					} else {
						day.entry.values[h.id] = nextVal;
						await ctx.writeEntry(day.rec, day.entry);
					}
					render();
				});
			}
			return item;
		};

		const anytimeCols = days.map((day) => ({
			habits: (catalog.habits || [])
				.filter((h) => (isHabitActiveOnDate(h, day.iso) || hasRecordedValue(h, day.entry.values?.[h.id])) && isHabitScheduledForDate(h, day.iso, catalog, day.entry))
				.sort((a, b) => a.order - b.order),
			events: getEventsForDay(day.iso).filter((ev) => !ev.startTime),
			offs: getOffPeriodsForDay(catalog, day.iso)
		}));
		if (anytimeCols.some((c) => c.habits.length > 0 || c.events.length > 0 || c.offs.length > 0)) {
			const anyRow = document.createElement('div');
			anyRow.className = 'tht-sched-week-anyrow';
			const anyCorner = document.createElement('div');
			anyCorner.className = 'tht-sched-week-corner';
			anyCorner.textContent = 'Anytime';
			anyRow.appendChild(anyCorner);
			days.forEach((day, di) => {
				const cell = document.createElement('div');
				cell.className = 'tht-sched-week-anycell';
				for (const op of anytimeCols[di].offs) {
					const pill = document.createElement('span');
					pill.className = 'tht-sched-off-pill';
					pill.textContent = op.name;
					cell.appendChild(pill);
				}
				for (const ev of anytimeCols[di].events) cell.appendChild(renderEventCard(ev, { compact: true }));
				for (const h of anytimeCols[di].habits) cell.appendChild(renderMiniHabit(day, h));
				anyRow.appendChild(cell);
			});
			board.appendChild(anyRow);
		}

		const gridBody = document.createElement('div');
		gridBody.className = 'tht-sched-week-body';
		gridBody.appendChild(renderHourGutter());

		for (const day of days) {
			const col = createHourColumn(`tht-sched-week-col${day.iso === todayIso ? ' is-today' : ''}`);
			if (day.iso === todayIso) appendNowLine(col);

			const colTimedItems = [];
			for (const ev of getEventsForDay(day.iso).filter((e) => Boolean(e.startTime))) {
				const slot = parsePeriodSlot({ startTime: ev.startTime, endTime: ev.endTime }, 0);
				const evCard = renderEventCard(ev, { compact: true, timed: true });
				evCard.style.top = `${snapTopPx(((slot.startMin - GRID_START_HOUR * 60) / 60) * HOUR_HEIGHT)}px`;
				evCard.style.height = `${snapSlotPx(((slot.endMin - slot.startMin) / 60) * HOUR_HEIGHT)}px`;
				colTimedItems.push({ startMin: slot.startMin, endMin: slot.endMin, el: evCard });
			}

			const dayTimedHabits = (catalog.habits || [])
				.filter((h) => (isHabitActiveOnDate(h, day.iso) || hasRecordedValue(h, day.entry.values?.[h.id])) && isHabitScheduledForDate(h, day.iso, catalog, day.entry) && Boolean(formatHabitTimeRange(resolveScheduleForDate(h, day.iso))))
				.sort((a, b) => a.order - b.order);
			dayTimedHabits.forEach((h, idx) => {
				const slot = parsePeriodSlot(h, idx, day.iso);
				const block = document.createElement('div');
				block.className = 'tht-sched-block is-compact is-habit-slot';
				block.dataset.color = h.color || 'blue';
				block.style.top = `${snapTopPx(((slot.startMin - GRID_START_HOUR * 60) / 60) * HOUR_HEIGHT)}px`;
				block.style.height = `${snapSlotPx(((slot.endMin - slot.startMin) / 60) * HOUR_HEIGHT)}px`;
				block.appendChild(renderMiniHabit(day, h));
				colTimedItems.push({ startMin: slot.startMin, endMin: slot.endMin, el: block });
			});

			activePeriods.forEach((p, idx) => {
				if (!isPeriodActiveOnDate(p, day.iso) || !isPeriodScheduledForDate(p, day.iso, catalog)) return;
				const slot = parsePeriodSlot(p, idx, day.iso);
				const block = document.createElement('div');
				block.className = 'tht-sched-block is-compact';
				block.dataset.color = p.color || 'blue';
				block.style.top = `${snapTopPx(((slot.startMin - GRID_START_HOUR * 60) / 60) * HOUR_HEIGHT)}px`;
				block.style.height = `${snapSlotPx(((slot.endMin - slot.startMin) / 60) * HOUR_HEIGHT)}px`;
				block.innerHTML = `
					<div class="tht-sched-block-title">
						<span class="tht-period-icon" data-color="${escapeHtml(p.color || 'blue')}">${renderIconHtml(p.icon)}</span>
						<span>${escapeHtml(p.name)}</span>
					</div>
					<div class="tht-sched-block-time">${escapeHtml(slot.label)}</div>
				`;
				const pTags = (day.entry.activities?.[p.id] || []).map((tid) => allTags.find((t) => t.id === tid)).filter(Boolean);
				if (pTags.length > 0) {
					const tagsWrap = document.createElement('div');
					tagsWrap.className = 'tht-sched-tags';
					for (const t of pTags) {
						const chip = document.createElement('span');
						chip.className = 'tht-sched-tag';
						chip.dataset.color = t.color || 'blue';
						chip.textContent = t.label;
						tagsWrap.appendChild(chip);
					}
					block.appendChild(tagsWrap);
				}
				colTimedItems.push({ startMin: slot.startMin, endMin: slot.endMin, el: block });
			});

			layoutTimedBlocks(col, colTimedItems, 3);
			gridBody.appendChild(col);
		}

		board.appendChild(gridBody);
		return board;
	};

	const renderMonthView = async () => {
		const catalog = ctx.getCatalog();
		const anchor = fromIsoDate(currentIso);
		const viewYear = anchor.getFullYear();
		const viewMonth = anchor.getMonth();
		const todayIso = getLocalIsoDate();

		const firstOfMonth = new Date(viewYear, viewMonth, 1, 12, 0, 0);
		const startCell = new Date(viewYear, viewMonth, 1 - ((firstOfMonth.getDay() + 6) % 7), 12, 0, 0);

		const grid = document.createElement('div');
		grid.className = 'tht-sched-month-board';

		const dowHead = document.createElement('div');
		dowHead.className = 'tht-sched-month-head';
		for (const wd of ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']) {
			const h = document.createElement('div');
			h.className = 'tht-sched-month-dow';
			h.textContent = wd;
			dowHead.appendChild(h);
		}
		grid.appendChild(dowHead);

		const cellsGrid = document.createElement('div');
		cellsGrid.className = 'tht-sched-month-grid';

		for (let i = 0; i < 42; i++) {
			const cellDate = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i, 12, 0, 0);
			const iso = `${cellDate.getFullYear()}-${String(cellDate.getMonth() + 1).padStart(2, '0')}-${String(cellDate.getDate()).padStart(2, '0')}`;
			const rec = iso === currentIso ? activeRecord : await ctx.getRecordByIso(iso);
			if (destroyed) return grid;
			const entry = rec ? ctx.readEntry(rec) : { values: {}, activities: {}, extraHabits: [] };
			const prog = computeDayProgress(catalog, entry.values, iso, entry.extraHabits);
			const events = getEventsForDay(iso);
			const offs = getOffPeriodsForDay(catalog, iso);

			const cell = document.createElement('div');
			cell.className = `tht-sched-month-cell${cellDate.getMonth() !== viewMonth ? ' is-out' : ''}${iso === todayIso ? ' is-today' : ''}`;
			cell.tabIndex = 0;
			cell.setAttribute('role', 'button');
			cell.setAttribute('aria-label', `Open ${iso} in Day view`);
			const openMonthCellDay = () => { viewMode = 'day'; switchDate(iso); };
			cell.addEventListener('click', openMonthCellDay);
			cell.addEventListener('keydown', (ev) => {
				if (ev.key === 'Enter' || ev.key === ' ') {
					ev.preventDefault();
					openMonthCellDay();
				}
			});

			const top = document.createElement('div');
			top.className = 'tht-sched-month-cell-top';
			top.innerHTML = `<span class="tht-sched-month-num">${cellDate.getDate()}</span>${prog.total > 0 ? `<span class="tht-sched-week-prog${prog.done === prog.total ? ' is-complete' : ''}">${prog.done}/${prog.total}</span>` : ''}`;
			cell.appendChild(top);

			const body = document.createElement('div');
			body.className = 'tht-sched-month-cell-body';
			for (const op of offs.slice(0, 1)) {
				const opEl = document.createElement('span');
				opEl.className = 'tht-sched-off-pill';
				opEl.textContent = op.name;
				body.appendChild(opEl);
			}
			for (const ev of events.slice(0, 3)) body.appendChild(renderEventCard(ev, { compact: true }));
			if (events.length > 3) {
				const more = document.createElement('span');
				more.className = 'tht-sched-month-more';
				more.textContent = `+${events.length - 3} more`;
				body.appendChild(more);
			}
			cell.appendChild(body);
			cellsGrid.appendChild(cell);
		}
		grid.appendChild(cellsGrid);
		return grid;
	};

	const render = async () => {
		if (destroyed) return;
		const seq = loadSeq;
		closeActivePopover();
		container.innerHTML = '';
		container.appendChild(renderTopBar());
		if (viewMode === 'month') {
			const mo = await renderMonthView();
			if (!destroyed && seq === loadSeq) container.appendChild(mo);
		} else if (viewMode === 'week' || viewMode === '3days') {
			const wk = await renderMultiDayView();
			if (!destroyed && seq === loadSeq) container.appendChild(wk);
		} else {
			container.appendChild(renderDayView());
		}
		if (!didInitialScroll && viewMode !== 'month') {
			didInitialScroll = true;
			requestAnimationFrame(() => {
				if (!destroyed) container.scrollTop = 6 * HOUR_HEIGHT - 16;
			});
		}
	};

	const refresh = async () => {
		if (destroyed) return;
		await loadDayData(currentIso);
		if (!destroyed) render();
	};

	refresh();

	return {
		refresh,
		destroy: () => {
			destroyed = true;
			if (liveQueryTimer) { clearTimeout(liveQueryTimer); liveQueryTimer = null; }
			activeSession?.flush?.();
			closeActivePopover();
		}
	};
}
