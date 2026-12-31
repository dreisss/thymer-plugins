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
	computeActivitiesProgress,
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
	MIN_CARD_HEIGHT_PX,
	PLANNER_ZOOM_LEVELS,
	DEFAULT_ZOOM_INDEX,
	getMinVisualDurationMin,
	snapTopPx,
	snapSlotPx,
	getIsoWeekNumber,
	getWeekStartIso,
	parsePeriodSlot,
	computeOverlapColumns,
	packMonthWeekSpans
} from './planner-layout.js';
import {
	createDateNavigator,
	createDateTimePicker,
	createInlineCalendar,
	createTimeRangeInput,
	createButton,
	createColorPicker,
	createEmptyHint,
	mountPopover,
	renderIconHtml,
	escapeHtml,
	closeActivePopover,
	ensureThymerUIStyles,
	PLUS_SVG,
	createCheckbox
} from '../../../shared/thymer-ui/index.js';

const MINUS_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 6h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const PIN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4.5l-4 4l-4 1.5l-1.5 1.5l7 7l1.5 -1.5l1.5 -4l4 -4"/><path d="M9 15l-4.5 4.5"/><path d="M14.5 4l5.5 5.5"/></svg>';
import { renderSelectTriggerContent, openSelectDropdown } from './pill-select.js';
import { buildHabitRow } from './tracker-section.js';
import { createPlannerController } from './planner-controller.js';

export function mountPlannerPanel(panel, ctx) {
	const root = panel?.getElement?.();
	if (!root) return () => {};
	if (ctx.ui) ensureThymerUIStyles(ctx.ui);

	const { workspace, plannerRepo } = ctx;
	let destroyed = false;
	const isMobilePlanner = () => typeof window !== 'undefined' && window.innerWidth <= 760;
	const getMinZoomIndex = () => (isMobilePlanner() ? 2 : 0);
	const ctrl = createPlannerController({
		workspace,
		plannerRepo,
		initialIso: ctx.initialIso
	});
	if (ctx.initialViewMode && !isMobilePlanner()) {
		ctrl.setViewMode(ctx.initialViewMode);
	}
	let didInitialScroll = false;
	let mobileLane = 'schedule'; // 'schedule' | 'activities'
	let monthTab = ctx.initialMonthTab || 'events'; // 'events' | 'tasks' | 'schedule' | 'activities'
	let monthEventQuery = '';
	let monthPinnedFilters = [];
	let cachedAllEvents = null;
	let loadingAllEvents = false;
	let cachedAllTasks = null;
	let cachedTasksMonthKey = '';
	let loadingAllTasks = false;
	const rafIds = new Set();
	const timerIds = new Set();
	const trackRaf = (fn) => {
		if (destroyed) return 0;
		const id = requestAnimationFrame((ts) => {
			rafIds.delete(id);
			if (!destroyed) fn(ts);
		});
		rafIds.add(id);
		return id;
	};
	const trackTimer = (fn, ms) => {
		if (destroyed) return null;
		const id = setTimeout(() => {
			timerIds.delete(id);
			if (!destroyed) fn();
		}, ms);
		timerIds.add(id);
		return id;
	};
	const clearTrackedTimer = (id) => {
		if (!id) return;
		clearTimeout(id);
		timerIds.delete(id);
	};

	const ZOOM_KEY = 'tht_planner_zoom_index';
	let zoomIndex = DEFAULT_ZOOM_INDEX;
	try {
		const rawZoom = Number(localStorage.getItem(ZOOM_KEY));
		if (Number.isInteger(rawZoom) && rawZoom >= 0 && rawZoom < PLANNER_ZOOM_LEVELS.length) {
			zoomIndex = rawZoom;
		}
	} catch {}
	const getEffectiveZoomIndex = () => Math.max(getMinZoomIndex(), Math.min(PLANNER_ZOOM_LEVELS.length - 1, zoomIndex));
	const getZoomLevel = () => PLANNER_ZOOM_LEVELS[getEffectiveZoomIndex()] || PLANNER_ZOOM_LEVELS[DEFAULT_ZOOM_INDEX];
	const getHourHeight = () => getZoomLevel().hourHeight;
	const setZoomIndex = (nextIdx) => {
		const clamped = Math.max(getMinZoomIndex(), Math.min(PLANNER_ZOOM_LEVELS.length - 1, nextIdx));
		if (clamped === getEffectiveZoomIndex()) return;
		const prevHH = getHourHeight();
		const scrollRatio = prevHH > 0 ? container.scrollTop / prevHH : 6;
		zoomIndex = clamped;
		try { localStorage.setItem(ZOOM_KEY, String(zoomIndex)); } catch {}
		render();
		trackRaf(() => {
			if (!destroyed) container.scrollTop = Math.max(0, Math.round(scrollRatio * getHourHeight()));
		});
	};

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

	const switchDate = async (iso, nextMode = ctrl.getViewMode()) => {
		const ok = await ctrl.load(iso, nextMode);
		if (ok && !destroyed) render();
	};

	const flushInputs = () => {
		const active = typeof document !== 'undefined' ? document.activeElement : null;
		if (active && root.contains(active) && typeof active.blur === 'function') {
			try { active.blur(); } catch {}
		}
		ctrl.flushAll();
	};

	const createZoomControl = (extraClass = '') => {
		const zoomCtrl = document.createElement('div');
		zoomCtrl.className = `tht-sched-zoom${extraClass ? ` ${extraClass}` : ''}`;
		zoomCtrl.dataset.tooltip = 'Timeline zoom (2h to 15m)';

		const curZoomIdx = getEffectiveZoomIndex();
		const zOut = document.createElement('button');
		zOut.type = 'button';
		zOut.className = 'tht-sched-zoom-btn';
		zOut.dataset.tooltip = isMobilePlanner() ? 'Zoom out (toward 30m)' : 'Zoom out (toward 2h)';
		zOut.setAttribute('aria-label', 'Zoom out');
		zOut.disabled = curZoomIdx <= getMinZoomIndex();
		zOut.innerHTML = MINUS_SVG;
		zOut.addEventListener('click', () => setZoomIndex(curZoomIdx - 1));

		const zLbl = document.createElement('span');
		zLbl.className = 'tht-sched-zoom-lbl';
		zLbl.textContent = getZoomLevel().label;

		const zIn = document.createElement('button');
		zIn.type = 'button';
		zIn.className = 'tht-sched-zoom-btn';
		zIn.dataset.tooltip = 'Zoom in (toward 15m)';
		zIn.setAttribute('aria-label', 'Zoom in');
		zIn.disabled = curZoomIdx >= PLANNER_ZOOM_LEVELS.length - 1;
		zIn.innerHTML = PLUS_SVG;
		zIn.addEventListener('click', () => setZoomIndex(curZoomIdx + 1));

		zoomCtrl.append(zOut, zLbl, zIn);
		return zoomCtrl;
	};

	const renderTopBar = () => {
		const currentIso = ctrl.getCurrentIso();
		const viewMode = ctrl.getViewMode();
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
			mainTitle = dObj.toLocaleDateString('en-US', { month: 'long' });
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
		if (viewMode === 'day' && ctrl.getActiveRecord?.()) {
			heading.appendChild(
				createOpenNoteButton({
					title: 'Open day journal note',
					onOpen: () => ctx.onOpenRecord?.(ctrl.getActiveRecord())
				})
			);
		}
		leftGroup.appendChild(heading);

		if (viewMode === 'day' && !isToday) {
			leftGroup.appendChild(
				createButton({
					label: 'Today',
					variant: 'default',
					className: 'tht-today-btn',
					title: 'Jump to Today',
					onClick: () => switchDate(getLocalIsoDate())
				})
			);
		}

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
				onClick: () => { flushInputs(); ctx.onNavigate?.('tracker', ctrl.getCurrentIso()); }
			}),
			createButton({
				label: 'Reports',
				icon: 'ti-chart-bar',
				variant: 'ghost',
				title: 'Habit Tracker: Reports',
				onClick: () => { flushInputs(); ctx.onNavigate?.('reports'); }
			}),
			createButton({
				label: 'Settings',
				icon: 'ti-settings',
				variant: 'ghost',
				title: 'Habit Tracker: Settings',
				onClick: () => { flushInputs(); ctx.onNavigate?.('settings'); }
			})
		);

		const seg = createSegmentedControl([
			{ id: 'day', label: 'Day' },
			{ id: '3days', label: '3 Days' },
			{ id: 'week', label: 'Week' },
			{ id: 'month', label: 'Month' }
		], viewMode, 'tht-sched-view-seg', (id) => {
			if (ctrl.getViewMode() === id) return;
			switchDate(ctrl.getCurrentIso(), id);
		});

		if (viewMode !== 'month') {
			rightGroup.append(utilRight, createZoomControl('tht-sched-zoom-desktop'), seg);
		} else {
			rightGroup.append(utilRight, seg);
		}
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
		let draftColor = ev.color || 'blue';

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

		const colorRow = document.createElement('div');
		colorRow.className = 'tui-row';
		colorRow.style.justifyContent = 'space-between';
		const colorLbl = document.createElement('span');
		colorLbl.className = 'tht-setting-row-label';
		colorLbl.textContent = 'Color';
		const colorPicker = createColorPicker({
			value: draftColor,
			title: 'Event color',
			onChange: (nextColor) => { draftColor = nextColor; }
		});
		colorRow.append(colorLbl, colorPicker.el);

		const actions = document.createElement('div');
		actions.className = 'tui-row';
		actions.style.justifyContent = 'flex-end';
		actions.style.marginTop = '4px';
		actions.append(
			createButton({
				label: 'Save',
				icon: 'ti-check',
				variant: 'primary',
				onClick: async () => {
					closeActivePopover();
					if (plannerRepo) {
						await plannerRepo.updateEvent(ev, {
							title: titleIn.value.trim() || ev.title,
							startIso: draftStartIso,
							endIso: draftEndIso,
							startTime: draftStartTime,
							endTime: draftEndTime,
							color: draftColor
						});
						await switchDate(ctrl.getCurrentIso());
					}
				}
			})
		);

		pop.append(titleIn, dtPicker.el, colorRow, actions);
		mountPopover(pop, anchorEl, { minWidth: 280 });
		trackRaf(() => { if (!destroyed) titleIn.focus(); });
	};

	const createOpenNoteButton = ({ title = 'Open page', onOpen }) => {
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'tht-open-note-btn';
		btn.dataset.tooltip = title;
		btn.setAttribute('aria-label', title);
		btn.innerHTML = '<i class="ti ti-arrow-up-right" aria-hidden="true"></i>';
		btn.addEventListener('click', (ev) => {
			ev.stopPropagation();
			ev.preventDefault();
			onOpen(btn);
		});
		return btn;
	};

	const createOffPill = (op) => {
		const pill = document.createElement('span');
		pill.className = 'tht-sched-off-pill';
		pill.innerHTML = `<i class="ti ti-circle-minus" aria-hidden="true"></i><span>${escapeHtml(op.name)}</span>`;
		return pill;
	};

	const openEventOrRecord = (ev, anchorEl) => {
		if (ev?.isJournalLine) {
			if (ev.record) ctx.onOpenRecord?.(ev.record);
			return;
		}
		if (plannerRepo) openEventEditPopover(ev, anchorEl);
		else ctx.onOpenRecord?.(ev.record);
	};

	const renderEventCard = (ev, { compact = false, timed = false, monthCompact = false } = {}) => {
		const card = document.createElement('div');
		card.setAttribute('role', 'button');
		card.tabIndex = 0;
		card.className = `tht-sched-event${compact ? ' is-compact' : ''}${timed ? ' is-timed' : ''}${monthCompact ? ' is-month-compact' : ''}${ev.isJournalLog ? ' is-journal-log' : ''}`;
		card.dataset.color = ev.color || (ev.isJournalLog ? 'purple' : 'blue');
		const timeLabel = ev.startTime
			? (ev.endTime ? `${ev.startTime} – ${ev.endTime}` : ev.startTime)
			: 'All day';
		const tagPrefix = ev.isJournalLog && ev.journalTag ? `${ev.journalTag} · ` : '';
		card.dataset.tooltip = ev.isJournalLine
			? `${tagPrefix}${ev.title} (${timeLabel})`
			: `${ev.title} (${timeLabel}) — Click to edit`;
		const iconCls = escapeHtml(ev.icon || (ev.isJournalLog ? 'ti-notebook' : 'ti-calendar-event'));
		const openLabel = ev.isJournalLine ? 'Open journal page' : 'Open event page';
		if (timed) {
			card.innerHTML = `
				<div class="tht-sched-block-head">
					<span class="tht-sched-event-title">
						<i class="ti ${iconCls}" aria-hidden="true"></i>
						<span>${escapeHtml(ev.title)}</span>
					</span>
					<span class="tht-sched-block-time">${escapeHtml(timeLabel)}</span>
				</div>
			`;
			if (ev.record) {
				card.querySelector('.tht-sched-block-head')?.appendChild(
					createOpenNoteButton({ title: openLabel, onOpen: () => ctx.onOpenRecord?.(ev.record) })
				);
			}
		} else {
			card.innerHTML = `
				<span class="tht-sched-event-title">
					<i class="ti ${iconCls}" aria-hidden="true"></i>
					<span>${escapeHtml(ev.title)}</span>
				</span>
			`;
			if (ev.record) {
				card.appendChild(
					createOpenNoteButton({ title: openLabel, onOpen: () => ctx.onOpenRecord?.(ev.record) })
				);
			}
		}
		card.addEventListener('click', (clickEv) => {
			if (clickEv.target.closest('.tht-open-note-btn')) return;
			clickEv.stopPropagation();
			openEventOrRecord(ev, card);
		});
		card.addEventListener('keydown', (keyEv) => {
			if (keyEv.target !== card) return;
			if (keyEv.key === 'Enter' || keyEv.key === ' ') {
				keyEv.preventDefault();
				openEventOrRecord(ev, card);
			}
		});
		return card;
	};

	const renderTimedHabitRow = (habit, dayCtx = null) => {
		const targetIso = dayCtx?.iso || ctrl.getCurrentIso();
		const targetEntry = dayCtx?.entry || ctrl.getActiveEntry();
		const wrap = document.createElement('div');
		wrap.className = 'tht-sched-habit-card';
		wrap.dataset.color = habit.color || 'blue';
		const val = targetEntry.values[habit.id];
		const isDone = isHabitCompleted(habit, val);
		if (isDone) wrap.classList.add('is-complete');

		const resolvedSched = resolveScheduleForDate(habit, targetIso);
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
			timeBtn.dataset.tooltip = 'Edit planned time';
			timeBtn.innerHTML = `<i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(timeRange)}</span>`;
			timeBtn.addEventListener('click', (ev) => {
				ev.stopPropagation();
				openTimeEditPopover(`Time — ${habit.name}`, resolvedSched.startTime, resolvedSched.endTime, timeBtn, async (s, e) => {
					await workspace.updateHabitTime?.(habit.id, s, e);
					render();
				});
			});
			head.appendChild(timeBtn);
		}

		const ctrlEl = document.createElement('div');
		ctrlEl.className = 'tht-sched-habit-ctrl';

		const commitHabitVal = (nextVal) => ctrl.setHabitValue(targetIso, habit.id, nextVal);

		if (habit.type === 'checkbox') {
			const toggle = async () => {
				await commitHabitVal(targetEntry.values[habit.id] !== true);
				render();
			};
			const { el: box } = createCheckbox({
				checked: isDone,
				label: habit.name,
				className: 'tht-card-action-btn',
				onChange: toggle
			});
			wrap.addEventListener('click', (ev) => { if (ev.target !== box && !box.contains(ev.target) && !ev.target.closest('button')) toggle(); });
			ctrlEl.appendChild(box);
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
			plus.addEventListener('click', async () => { await commitHabitVal(cur + 1); render(); });
			ctrlEl.append(lbl, plus);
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
					getOptions: () => workspace.getCatalog()?.habits?.find((h) => h.id === habit.id)?.options || habit.options || [],
					getValue: () => targetEntry.values[habit.id],
					onChangeValue: async (nextVal) => { await commitHabitVal(nextVal); render(); },
					onAddOption: (id, label) => workspace.addOption(id, label),
					onClose: () => workspace.flush()
				});
			});
			ctrlEl.appendChild(trigger);
		} else if (habit.type === 'quit') {
			const lbl = document.createElement('span');
			lbl.className = 'tht-sched-num-lbl';
			const startIso = normalizeQuitStartDate(habit.quitStartedAt);
			const todayIso = getLocalIsoDate();
			if (targetIso > todayIso) lbl.textContent = 'Future';
			else if (targetIso < startIso) lbl.textContent = 'Not started';
			else if (val === 'slipped' || val?.slipped === true) lbl.textContent = 'Reset';
			else {
				const diffDays = Math.max(1, Math.floor((fromIsoDate(targetIso) - fromIsoDate(startIso)) / 86400000) + 1);
				lbl.textContent = formatQuitDaysSummary(diffDays, habit.target || 0).label;
			}
			ctrlEl.appendChild(lbl);
		} else {
			const inp = document.createElement('input');
			inp.type = 'text';
			inp.className = 'tht-text-input';
			inp.placeholder = 'Note…';
			inp.value = typeof val === 'string' ? val : '';
			inp.addEventListener('blur', () => {
				if (inp.value !== (targetEntry.values[habit.id] || '')) commitHabitVal(inp.value);
			});
			ctrlEl.appendChild(inp);
		}

		wrap.append(head, ctrlEl);
		return wrap;
	};

	const renderHourGutter = () => {
		const hh = getHourHeight();
		const stepMin = getZoomLevel().slotMin;
		const totalMin = (GRID_END_HOUR - GRID_START_HOUR + 1) * 60;
		const gutter = document.createElement('div');
		gutter.className = 'tht-sched-hours';
		gutter.style.height = `${(GRID_END_HOUR - GRID_START_HOUR + 1) * hh}px`;
		for (let m = GRID_START_HOUR * 60; m < GRID_START_HOUR * 60 + totalMin; m += stepMin) {
			const h = Math.floor(m / 60);
			const min = m % 60;
			const lbl = document.createElement('div');
			lbl.className = `tht-sched-hour-lbl${min !== 0 ? ' is-sub' : ''}`;
			lbl.style.position = 'absolute';
			lbl.style.top = `${Math.round(((m - GRID_START_HOUR * 60) / 60) * hh)}px`;
			lbl.style.right = '0';
			lbl.textContent = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
			gutter.appendChild(lbl);
		}
		return gutter;
	};

	const createHourColumn = (className) => {
		const hh = getHourHeight();
		const stepMin = Math.min(60, getZoomLevel().slotMin);
		const totalMin = (GRID_END_HOUR - GRID_START_HOUR + 1) * 60;
		const col = document.createElement('div');
		col.className = className;
		col.style.height = `${(GRID_END_HOUR - GRID_START_HOUR + 1) * hh}px`;
		for (let m = GRID_START_HOUR * 60; m < GRID_START_HOUR * 60 + totalMin; m += stepMin) {
			const line = document.createElement('div');
			line.className = `tht-sched-hour-line${m % 60 !== 0 ? ' is-sub' : ''}`;
			line.style.top = `${Math.round(((m - GRID_START_HOUR * 60) / 60) * hh)}px`;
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
		line.style.top = `${Math.round(((nowMin - GRID_START_HOUR * 60) / 60) * getHourHeight())}px`;
		colEl.appendChild(line);
	};

	const layoutTimedBlocks = (colEl, items, padPx = 4) => {
		const minCardPx = isMobilePlanner() ? 68 : MIN_CARD_HEIGHT_PX;
		const minVisualDur = getMinVisualDurationMin(getHourHeight(), minCardPx);
		for (const item of computeOverlapColumns(items, minVisualDur)) {
			const leftPct = (item.col / item.totalCols) * 100;
			const widthPct = (1 / item.totalCols) * 100;
			item.el.style.left = `calc(${leftPct}% + ${padPx}px)`;
			item.el.style.width = `calc(${widthPct}% - ${padPx * 2}px)`;
			item.el.style.right = 'auto';
			colEl.appendChild(item.el);
		}
	};

	const SINGLE_LINE_CENTER_MAX_PX = 46;
	const computeBlockRect = (slot, hh, minDur = 30) => {
		const durMin = Math.max(minDur, slot.endMin - slot.startMin);
		const topPx = snapTopPx(((slot.startMin - GRID_START_HOUR * 60) / 60) * hh) + 1;
		const heightPx = Math.max(MIN_CARD_HEIGHT_PX, snapSlotPx((durMin / 60) * hh) - 2);
		return { topPx, heightPx };
	};

	const createSegmentedControl = (items, activeId, extraClass, onSelect) => {
		const seg = document.createElement('div');
		seg.className = `tht-rep-segmented${extraClass ? ` ${extraClass}` : ''}`;
		for (const item of items) {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = `tht-rep-seg-btn${activeId === item.id ? ' is-active' : ''}`;
			btn.setAttribute('aria-pressed', String(activeId === item.id));
			btn.textContent = item.label;
			btn.addEventListener('click', () => onSelect(item.id, btn, seg));
			seg.appendChild(btn);
		}
		return seg;
	};

	const createPeriodBlock = ({ period, idx, iso, hh, entry, allTags, compact = false }) => {
		const slot = parsePeriodSlot(period, idx, iso);
		const { topPx, heightPx } = computeBlockRect(slot, hh, 30);
		const trigger = document.createElement('button');
		trigger.type = 'button';
		trigger.className = 'tht-select-trigger tht-sched-act-trigger';
		renderSelectTriggerContent(trigger, { type: 'multiselect', options: allTags }, entry.activities?.[period.id] || []);
		trigger.addEventListener('click', (ev) => {
			ev.stopPropagation();
			openSelectDropdown({
				triggerEl: trigger,
				habit: { id: period.id, type: 'multiselect', options: allTags.filter((t) => t.active !== false) },
				getOptions: () => (workspace.getCatalog()?.activities?.tags || []).filter((t) => t.active !== false),
				getValue: () => entry.activities?.[period.id] || [],
				onChangeValue: async (nextIds) => {
					await ctrl.setPeriodTags(iso, period.id, nextIds);
					render();
				},
				onAddOption: async (_id, labelText) => workspace.addActivityTag(labelText),
				onClose: () => workspace.flush()
			});
		});
		const block = createPlannerBlockCard({
			color: period.color || 'blue',
			topPx,
			heightPx,
			className: compact ? 'is-compact' : '',
			titleHtml: `<span class="tht-period-icon" data-color="${escapeHtml(period.color || 'blue')}">${renderIconHtml(period.icon)}</span><span>${escapeHtml(period.name)}</span>`,
			timeLabel: slot.label,
			bodyEl: trigger
		});
		block.dataset.filled = (entry.activities?.[period.id]?.length > 0) ? '1' : '0';
		return { startMin: slot.startMin, endMin: slot.endMin, el: block };
	};

	const createPlannerBlockCard = ({
		color = 'blue',
		topPx,
		heightPx,
		className = '',
		titleHtml,
		timeLabel = '',
		onTimeClick = null,
		onOpenNote = null,
		openNoteTitle = 'Open page',
		onClick = null,
		bodyEl = null
	}) => {
		const isSingleLine = heightPx <= SINGLE_LINE_CENTER_MAX_PX;
		const block = document.createElement('div');
		block.className = `tht-sched-block${isSingleLine ? ' is-short-period' : ''}${className ? ` ${className}` : ''}`;
		block.dataset.color = color;
		block.style.top = `${topPx}px`;
		block.style.height = `${heightPx}px`;

		const bHead = document.createElement('div');
		bHead.className = 'tht-sched-block-head';
		bHead.innerHTML = `<span class="tht-sched-block-title">${titleHtml}</span>`;

		if (typeof onOpenNote === 'function') {
			bHead.appendChild(createOpenNoteButton({ title: openNoteTitle, onOpen: onOpenNote }));
		}

		if (timeLabel) {
			const timeEl = document.createElement(onTimeClick ? 'button' : 'span');
			if (onTimeClick) {
				timeEl.type = 'button';
				timeEl.className = 'tht-time-chip tht-sched-time-edit';
				timeEl.dataset.tooltip = 'Edit planned time';
				timeEl.addEventListener('click', (ev) => {
					ev.stopPropagation();
					onTimeClick(timeEl);
				});
			} else {
				timeEl.className = 'tht-time-chip';
			}
			timeEl.innerHTML = `<i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(timeLabel)}</span>`;
			bHead.appendChild(timeEl);
		}

		block.appendChild(bHead);
		if (bodyEl) block.appendChild(bodyEl);
		if (typeof onClick === 'function') {
			block.style.cursor = 'pointer';
			block.addEventListener('click', (ev) => {
				if (ev.target.closest('button, input, a')) return;
				onClick(block);
			});
		}
		return block;
	};

	const renderAnytimeHabitsList = ({ habits, dayIso, entry, session, streaks = {} }) => {
		const habList = document.createElement('div');
		habList.className = 'tht-sched-anytime-list';
		for (const h of habits) {
			const rowEl = buildHabitRow({
				habit: h,
				values: entry.values,
				dayIso,
				getOptions: () => workspace.getCatalog()?.habits?.find((item) => item.id === h.id)?.options || h.options || [],
				streakCount: streaks[h.id] || 0,
				isExtra: Array.isArray(entry.extraHabits) && entry.extraHabits.includes(h.id),
				emitChange: (habitId, nextVal) => ctrl.setHabitValue(dayIso, habitId, nextVal),
				schedulePending: session?.schedulePending,
				flushPendingKey: session?.flushPending,
				onAddOption: (id, label) => workspace.addOption(id, label)
			});
			rowEl.dataset.filled = hasRecordedValue(h, entry.values?.[h.id]) ? '1' : '0';
			if (h.type === 'quit') {
				const numEl = rowEl.querySelector('.tht-card-num');
				if (numEl && numEl.textContent === 'Reset today') numEl.textContent = '0d';
			}
			habList.appendChild(rowEl);
		}
		return habList;
	};

	const createTimedEventBlock = (ev, hh, { compact = false } = {}) => {
		const slot = parsePeriodSlot({ startTime: ev.startTime, endTime: ev.endTime }, 0);
		const { topPx, heightPx } = computeBlockRect(slot, hh, 30);
		const timeLabel = ev.endTime ? `${ev.startTime}–${ev.endTime}` : ev.startTime;
		const iconCls = escapeHtml(ev.icon || (ev.isJournalLog ? 'ti-notebook' : 'ti-calendar-event'));
		const cls = [compact ? 'is-compact' : '', ev.isJournalLog ? 'is-journal-log' : ''].filter(Boolean).join(' ');
		const evCard = createPlannerBlockCard({
			color: ev.color || (ev.isJournalLog ? 'purple' : 'blue'),
			topPx,
			heightPx,
			className: cls,
			titleHtml: `<i class="ti ${iconCls}" aria-hidden="true"></i><span>${escapeHtml(ev.title)}</span>`,
			timeLabel,
			onOpenNote: ev.record ? () => ctx.onOpenRecord?.(ev.record) : null,
			openNoteTitle: ev.isJournalLine ? 'Open journal page' : 'Open event page',
			onClick: (anchor) => openEventOrRecord(ev, anchor)
		});
		if (ev.isJournalLog) {
			const tagPrefix = ev.journalTag ? `${ev.journalTag} · ` : '';
			evCard.dataset.tooltip = `${tagPrefix}${ev.title} (${timeLabel})`;
		}
		return { startMin: slot.startMin, endMin: slot.endMin, el: evCard };
	};

	const createTimedHabitBlock = (habit, idx, dayCtx, hh, { compact = false } = {}) => {
		const targetIso = dayCtx?.iso || ctrl.getCurrentIso();
		const targetEntry = dayCtx?.entry || ctrl.getActiveEntry();
		const slot = parsePeriodSlot(habit, idx, targetIso);
		const { topPx, heightPx } = computeBlockRect(slot, hh, 15);
		const isSingleLine = heightPx <= SINGLE_LINE_CENTER_MAX_PX;
		const block = document.createElement('div');
		block.className = `tht-sched-block${compact ? ' is-compact' : ''} is-habit-slot${isSingleLine ? ' is-short-period' : ''}`;
		block.dataset.color = habit.color || 'blue';
		block.dataset.filled = hasRecordedValue(habit, targetEntry.values?.[habit.id]) ? '1' : '0';
		block.style.top = `${topPx}px`;
		block.style.height = `${heightPx}px`;
		block.appendChild(renderTimedHabitRow(habit, dayCtx));
		return { startMin: slot.startMin, endMin: slot.endMin, el: block };
	};

	const renderDayView = () => {
		const catalog = workspace.getCatalog();
		const streaks = workspace.getStreaks() || {};
		const currentIso = ctrl.getCurrentIso();
		const activeEntry = ctrl.getActiveEntry();
		const activeSession = ctrl.getActiveSession();
		const dayTaskMetas = ctrl.getDayTasks();
		const shell = document.createElement('div');
		shell.className = 'tht-sched-day-shell';

		const rail = document.createElement('div');
		rail.className = 'tht-sched-day-rail';
		rail.appendChild(
			createInlineCalendar({
				value: currentIso,
				onSelectDate: (iso) => switchDate(iso),
				onToday: () => switchDate(getLocalIsoDate())
			}).el
		);

		const dayOffs = ctrl.getOffPeriodsForDay(currentIso);
		if (dayOffs.length > 0) {
			const offWrap = document.createElement('div');
			offWrap.className = 'tht-sched-off-list';
			for (const op of dayOffs) {
				offWrap.appendChild(createOffPill(op));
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
				habBody.appendChild(
					renderAnytimeHabitsList({
						habits: anytimeHabits,
						dayIso: currentIso,
						entry: activeEntry,
						session: activeSession,
						streaks
					})
				);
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
		const dayEvents = ctrl.getEventsForDay(currentIso);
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
		const grid = document.createElement('div');
		grid.className = `tht-sched-day-grid${hasPeriods ? ' has-periods' : ''}`;
		grid.dataset.mobileLane = hasPeriods ? mobileLane : 'schedule';

		if (hasPeriods) {
			const laneHeads = document.createElement('div');
			laneHeads.className = 'tht-sched-lane-heads';
			laneHeads.innerHTML = `<span></span><span>Schedule</span><span>Activities</span>`;
			main.appendChild(laneHeads);
		}

		const mobileBar = document.createElement('div');
		mobileBar.className = 'tht-sched-mobile-bar';
		if (hasPeriods) {
			const mobileTabs = createSegmentedControl([
				{ id: 'schedule', label: 'Schedule' },
				{ id: 'activities', label: 'Activities' }
			], mobileLane, 'tht-sched-mobile-tabs', (id, btn, segEl) => {
				if (mobileLane === id) return;
				mobileLane = id;
				grid.dataset.mobileLane = mobileLane;
				for (const child of segEl.children) {
					const active = child === btn;
					child.classList.toggle('is-active', active);
					child.setAttribute('aria-pressed', String(active));
				}
				trackRaf(syncCrampedPlannerCards);
			});
			mobileBar.appendChild(mobileTabs);
		} else {
			const lbl = document.createElement('span');
			lbl.className = 'tht-sched-mobile-lbl';
			lbl.textContent = 'Schedule';
			mobileBar.appendChild(lbl);
		}
		mobileBar.appendChild(createZoomControl());
		main.appendChild(mobileBar);
		grid.appendChild(renderHourGutter());

		const dayCol = createHourColumn('tht-sched-day-col');
		if (currentIso === getLocalIsoDate()) appendNowLine(dayCol);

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
				if (memTimer) { clearTrackedTimer(memTimer); memTimer = null; }
				if (ta.value !== (activeEntry.memory || '')) {
					if (activeSession) activeSession.setMemory(ta.value);
					else activeEntry.memory = ta.value;
				}
			};
			ta.addEventListener('input', () => { autoGrow(); if (memTimer) clearTrackedTimer(memTimer); memTimer = trackTimer(flushMem, 250); });
			ta.addEventListener('blur', flushMem);
			memBody.appendChild(ta);
			trackRaf(autoGrow);
			rail.appendChild(memSec);
		}

		// Populate Schedule lane
		const hh = getHourHeight();
		const dayTimedItems = [];
		for (const pt of dayTaskMetas.filter((t) => Boolean(t.startTime))) {
			const slot = parsePeriodSlot({ startTime: pt.startTime, endTime: pt.endTime }, 0);
			const { topPx, heightPx } = computeBlockRect(slot, hh, 30);
			const tBlock = createPlannerBlockCard({
				color: pt.isDone ? 'green' : 'purple',
				topPx,
				heightPx,
				className: `tht-sched-task-slot${pt.isDone ? ' is-done' : ''}`,
				titleHtml: `<i class="ti ${pt.isDone ? 'ti-check' : 'ti-checkbox'}" aria-hidden="true"></i><span>${escapeHtml(pt.label)}</span>`,
				timeLabel: slot.label,
				onClick: (anchor) => {
					openTimeEditPopover('Task time', pt.startTime, pt.endTime, anchor, async (s, e) => {
						await plannerRepo?.updateTaskTime(pt, s, e, currentIso);
						await switchDate(currentIso);
					});
				}
			});
			dayTimedItems.push({ startMin: slot.startMin, endMin: slot.endMin, el: tBlock });
		}

		for (const ev of timedEvents) {
			dayTimedItems.push(createTimedEventBlock(ev, hh, { compact: false }));
		}

		timedHabits.forEach((h, idx) => {
			dayTimedItems.push(createTimedHabitBlock(h, idx, null, hh, { compact: false }));
		});

		layoutTimedBlocks(dayCol, dayTimedItems, 5);
		grid.appendChild(dayCol);

		// Populate Periods lane
		if (hasPeriods) {
			const periodsCol = createHourColumn('tht-sched-day-col tht-sched-periods-col');
			if (currentIso === getLocalIsoDate()) appendNowLine(periodsCol);

			const periodTimedItems = periods.map((period, idx) =>
				createPeriodBlock({ period, idx, iso: currentIso, hh, entry: activeEntry, allTags })
			);

			layoutTimedBlocks(periodsCol, periodTimedItems, 5);
			grid.appendChild(periodsCol);
		}

		main.appendChild(grid);
		shell.append(rail, main);
		return shell;
	};

	const renderMultiDayView = () => {
		const catalog = workspace.getCatalog();
		const currentIso = ctrl.getCurrentIso();
		const viewMode = ctrl.getViewMode();
		const numDays = viewMode === '3days' ? 3 : 7;
		const startIso = viewMode === '3days' ? currentIso : getWeekStartIso(currentIso);
		const todayIso = getLocalIsoDate();

		const board = document.createElement('div');
		board.className = 'tht-sched-week-board';
		board.style.setProperty('--tht-wk-cols', String(numDays));

		const days = [];
		for (let i = 0; i < numDays; i++) {
			days.push(ctrl.getDayData(addDaysIso(startIso, i)));
		}

		const activePeriods = (catalog.activities?.periods || []).filter((p) => p.active).sort((a, b) => a.order - b.order);
		const allTags = catalog.activities?.tags || [];
		const hasPeriods = activePeriods.length > 0;
		const lane = hasPeriods ? mobileLane : 'schedule';

		if (hasPeriods) {
			const tabsWrap = document.createElement('div');
			tabsWrap.className = 'tht-sched-multiday-bar';
			tabsWrap.appendChild(createSegmentedControl([
				{ id: 'schedule', label: 'Schedule' },
				{ id: 'activities', label: 'Activities' }
			], lane, 'tht-sched-multiday-tabs', (id) => {
				if (mobileLane === id) return;
				mobileLane = id;
				render();
			}));
			board.appendChild(tabsWrap);
		}

		const headRow = document.createElement('div');
		headRow.className = 'tht-sched-week-head';
		const corner = document.createElement('div');
		corner.className = 'tht-sched-week-corner';
		headRow.appendChild(corner);

		for (const day of days) {
			const dObj = fromIsoDate(day.iso);
			const dowLbl = dObj.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
			const prog = computeDayProgress(catalog, day.entry.values, day.iso, day.entry.extraHabits, day.entry.skippedHabits);
			const progHtml = prog.total > 0
				? `<span class="tht-sched-week-prog${prog.done === prog.total ? ' is-complete' : ''}">${prog.done}/${prog.total}</span>`
				: '';
			const dayHead = document.createElement('div');
			dayHead.className = `tht-sched-week-dayhead${day.iso === todayIso ? ' is-today' : ''}`;
			dayHead.innerHTML = `<span class="tht-sched-week-daynum">${dObj.getDate()}</span><span>${escapeHtml(dowLbl)}</span>${progHtml}`;
			dayHead.appendChild(
				createOpenNoteButton({
					title: `Open ${day.iso} in Day view`,
					onOpen: () => switchDate(day.iso, 'day')
				})
			);
			headRow.appendChild(dayHead);
		}
		board.appendChild(headRow);

		const anytimeCols = days.map((day) => ({
			habits: (catalog.habits || [])
				.filter((h) => (isHabitActiveOnDate(h, day.iso) || hasRecordedValue(h, day.entry.values?.[h.id])) && isHabitScheduledForDate(h, day.iso, catalog, day.entry) && !formatHabitTimeRange(resolveScheduleForDate(h, day.iso)))
				.sort((a, b) => a.order - b.order),
			events: ctrl.getEventsForDay(day.iso).filter((ev) => !ev.startTime),
			offs: ctrl.getOffPeriodsForDay(day.iso)
		}));

		const hasAllDayStrip = anytimeCols.some((c) => c.events.length > 0 || c.offs.length > 0);
		const hasHabitsStrip = lane === 'schedule' && anytimeCols.some((c) => c.habits.length > 0);

		if (hasAllDayStrip) {
			const allDayRow = document.createElement('div');
			allDayRow.className = `tht-sched-week-anyrow tht-sched-week-allday${!hasHabitsStrip ? ' is-last-strip' : ''}`;
			const allDayCorner = document.createElement('div');
			allDayCorner.className = 'tht-sched-week-corner';
			allDayCorner.textContent = 'All day';
			allDayRow.appendChild(allDayCorner);
			days.forEach((_day, di) => {
				const cell = document.createElement('div');
				cell.className = 'tht-sched-week-anycell';
				for (const op of anytimeCols[di].offs) {
					cell.appendChild(createOffPill(op));
				}
				for (const ev of anytimeCols[di].events) {
					cell.appendChild(renderEventCard(ev, { compact: true }));
				}
				allDayRow.appendChild(cell);
			});
			board.appendChild(allDayRow);
		}

		if (hasHabitsStrip) {
			const habitsRow = document.createElement('div');
			habitsRow.className = 'tht-sched-week-anyrow tht-sched-week-habits is-last-strip';
			const habCorner = document.createElement('div');
			habCorner.className = 'tht-sched-week-corner';
			habCorner.textContent = 'Habits';
			habitsRow.appendChild(habCorner);
			days.forEach((day, di) => {
				const cell = document.createElement('div');
				cell.className = 'tht-sched-week-anycell';
				if (anytimeCols[di].habits.length > 0) {
					cell.appendChild(
						renderAnytimeHabitsList({
							habits: anytimeCols[di].habits,
							dayIso: day.iso,
							entry: day.entry,
							session: day.session,
							streaks: day.session?.getStreaks?.() || {}
						})
					);
				}
				habitsRow.appendChild(cell);
			});
			board.appendChild(habitsRow);
		}

		const gridBody = document.createElement('div');
		gridBody.className = 'tht-sched-week-body';
		gridBody.appendChild(renderHourGutter());

		for (const day of days) {
			const col = createHourColumn(`tht-sched-week-col${day.iso === todayIso ? ' is-today' : ''}`);
			if (day.iso === todayIso) appendNowLine(col);

			const hh = getHourHeight();
			const colTimedItems = [];
			if (lane === 'schedule') {
				for (const ev of ctrl.getEventsForDay(day.iso).filter((e) => Boolean(e.startTime))) {
					colTimedItems.push(createTimedEventBlock(ev, hh, { compact: true }));
				}

				const dayTimedHabits = (catalog.habits || [])
					.filter((h) => (isHabitActiveOnDate(h, day.iso) || hasRecordedValue(h, day.entry.values?.[h.id])) && isHabitScheduledForDate(h, day.iso, catalog, day.entry) && Boolean(formatHabitTimeRange(resolveScheduleForDate(h, day.iso))))
					.sort((a, b) => a.order - b.order);
				dayTimedHabits.forEach((h, idx) => {
					colTimedItems.push(createTimedHabitBlock(h, idx, day, hh, { compact: true }));
				});
			}

			if (lane === 'activities') {
				activePeriods.forEach((p, idx) => {
					if (!isPeriodActiveOnDate(p, day.iso) || !isPeriodScheduledForDate(p, day.iso, catalog)) return;
					colTimedItems.push(createPeriodBlock({
						period: p,
						idx,
						iso: day.iso,
						hh,
						entry: day.entry,
						allTags,
						compact: true
					}));
				});
			}

			layoutTimedBlocks(col, colTimedItems, 3);
			gridBody.appendChild(col);
		}

		board.appendChild(gridBody);
		return board;
	};

	const renderMonthView = () => {
		const catalog = workspace.getCatalog();
		const anchor = fromIsoDate(ctrl.getCurrentIso());
		const viewYear = anchor.getFullYear();
		const viewMonth = anchor.getMonth();
		const todayIso = getLocalIsoDate();

		const firstOfMonth = new Date(viewYear, viewMonth, 1, 12, 0, 0);
		const startCell = new Date(viewYear, viewMonth, 1 - ((firstOfMonth.getDay() + 6) % 7), 12, 0, 0);

		const wrap = document.createElement('div');
		wrap.className = 'tht-sched-month-wrap';

		const activePeriods = (catalog.activities?.periods || []).filter((p) => p.active).sort((a, b) => a.order - b.order);
		const allTags = catalog.activities?.tags || [];
		const monthTabsList = [
			{ id: 'events', label: 'Events' },
			{ id: 'tasks', label: 'Tasks' },
			{ id: 'schedule', label: 'Schedule' },
			...(activePeriods.length > 0 ? [{ id: 'activities', label: 'Activities' }] : [])
		];
		if (!monthTabsList.some((t) => t.id === monthTab)) monthTab = 'events';

		const monthKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
		if (monthTab === 'tasks' && (!cachedAllTasks || cachedTasksMonthKey !== monthKey) && !loadingAllTasks && plannerRepo?.getTasksForRange) {
			loadingAllTasks = true;
			const monthRecordsMap = new Map();
			for (let i = 0; i < 42; i++) {
				const cellDate = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i, 12, 0, 0);
				const cellIso = getLocalIsoDate(cellDate);
				const rec = ctrl.getDayData(cellIso)?.rec;
				if (rec) monthRecordsMap.set(cellIso, rec);
			}
			plannerRepo.getTasksForRange('', '', todayIso, monthRecordsMap)
				.then((all) => {
					loadingAllTasks = false;
					cachedAllTasks = all || [];
					cachedTasksMonthKey = monthKey;
					if (!destroyed) render();
				})
				.catch(() => { loadingAllTasks = false; });
		}

		const tabsBar = document.createElement('div');
		tabsBar.className = 'tht-sched-multiday-bar tht-sched-month-bar';
		tabsBar.appendChild(createSegmentedControl(monthTabsList, monthTab, 'tht-sched-multiday-tabs', (id) => {
			if (monthTab === id) return;
			monthTab = id;
			render();
		}));

		const isSpanTab = monthTab === 'events' || monthTab === 'tasks';
		const getFilterState = () => {
			const pinnedLowers = monthPinnedFilters.map((f) => f.trim().toLowerCase()).filter(Boolean);
			const queryTrim = monthEventQuery.trim().toLowerCase();
			const hasActiveFilter = pinnedLowers.length > 0 || Boolean(queryTrim);
			const matchesQuery = (ev) => {
				if (!hasActiveFilter) return true;
				const haystack = `${String(ev.title || '')} ${String(ev.journalTag || '')}`.toLowerCase();
				if (pinnedLowers.some((q) => haystack.includes(q))) return true;
				if (queryTrim && haystack.includes(queryTrim)) return true;
				return false;
			};
			return { queryTrim, hasActiveFilter, matchesQuery };
		};
		let goToSlot = null;
		const monthGridHost = document.createElement('div');
		let renderMonthGrid = () => {};

		if (isSpanTab) {
			const searchWrap = document.createElement('div');
			searchWrap.className = 'tht-sched-month-search';

			const inputBox = document.createElement('div');
			inputBox.className = 'tht-month-search-box';

			const searchIn = document.createElement('input');
			searchIn.type = 'text';
			searchIn.className = 'tui-input tht-sched-month-search-in';
			searchIn.placeholder = monthTab === 'tasks' ? 'Filter tasks…' : 'Filter events…';
			searchIn.value = monthEventQuery;
			searchIn.setAttribute('aria-label', monthTab === 'tasks' ? 'Filter tasks' : 'Filter events');

			const clearBtn = document.createElement('button');
			clearBtn.type = 'button';
			clearBtn.className = 'tht-month-search-clear';
			clearBtn.textContent = '×';
			clearBtn.title = 'Clear search';
			clearBtn.setAttribute('aria-label', 'Clear search');

			const pinBtn = document.createElement('button');
			pinBtn.type = 'button';
			pinBtn.className = 'tht-month-search-pin';
			pinBtn.innerHTML = PIN_SVG;
			pinBtn.title = 'Pin filter';
			pinBtn.setAttribute('aria-label', 'Pin filter');

			const chipsWrap = document.createElement('div');
			chipsWrap.className = 'tht-month-pinned-list';

			const syncFilterControls = () => {
				const hasQuery = Boolean(monthEventQuery.trim());
				clearBtn.style.display = hasQuery ? '' : 'none';
				pinBtn.style.display = hasQuery ? '' : 'none';
				chipsWrap.innerHTML = '';
				chipsWrap.style.display = monthPinnedFilters.length > 0 ? '' : 'none';
				for (const filterText of monthPinnedFilters) {
					const chip = document.createElement('span');
					chip.className = 'tht-month-filter-chip';
					chip.innerHTML = `${PIN_SVG}<span>${escapeHtml(filterText)}</span>`;
					const rm = document.createElement('button');
					rm.type = 'button';
					rm.className = 'tht-month-filter-chip-rm';
					rm.textContent = '×';
					rm.title = `Remove filter "${filterText}"`;
					rm.setAttribute('aria-label', `Remove filter ${filterText}`);
					rm.addEventListener('click', () => {
						monthPinnedFilters = monthPinnedFilters.filter((f) => f !== filterText);
						syncFilterControls();
						renderMonthGrid();
					});
					chip.appendChild(rm);
					chipsWrap.appendChild(chip);
				}
			};

			const pinCurrentQuery = () => {
				const raw = monthEventQuery.trim();
				if (!raw) return;
				const lower = raw.toLowerCase();
				if (!monthPinnedFilters.some((f) => f.toLowerCase() === lower)) {
					monthPinnedFilters = [...monthPinnedFilters, raw];
				}
				monthEventQuery = '';
				searchIn.value = '';
				syncFilterControls();
				renderMonthGrid();
				searchIn.focus();
			};

			let isComposing = false;
			searchIn.addEventListener('compositionstart', () => { isComposing = true; });
			searchIn.addEventListener('compositionend', () => {
				isComposing = false;
				monthEventQuery = searchIn.value;
				syncFilterControls();
				renderMonthGrid();
			});
			searchIn.addEventListener('input', () => {
				if (isComposing) return;
				monthEventQuery = searchIn.value;
				syncFilterControls();
				renderMonthGrid();
			});
			searchIn.addEventListener('keydown', (ev) => {
				if (isComposing) return;
				if (ev.key === 'Enter' && monthEventQuery.trim()) {
					ev.preventDefault();
					pinCurrentQuery();
				}
			});
			clearBtn.addEventListener('click', () => {
				monthEventQuery = '';
				searchIn.value = '';
				syncFilterControls();
				renderMonthGrid();
				searchIn.focus();
			});
			pinBtn.addEventListener('click', pinCurrentQuery);

			inputBox.append(searchIn, clearBtn);
			searchWrap.append(inputBox, pinBtn, chipsWrap);

			goToSlot = document.createElement('span');
			goToSlot.className = 'tht-sched-month-goto-slot';
			searchWrap.appendChild(goToSlot);
			tabsBar.appendChild(searchWrap);
			syncFilterControls();
		}
		wrap.appendChild(tabsBar);
		wrap.appendChild(monthGridHost);

		const sortMonthTasks = (items) => [...items].sort((a, b) => {
			if (Boolean(a.isDone) !== Boolean(b.isDone)) return a.isDone ? 1 : -1;
			return String(a.title || '').localeCompare(String(b.title || ''), undefined, { sensitivity: 'base' });
		});

		renderMonthGrid = () => {
			monthGridHost.innerHTML = '';
			if (goToSlot) goToSlot.innerHTML = '';
			const { queryTrim, hasActiveFilter, matchesQuery } = getFilterState();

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
		cellsGrid.className = 'tht-sched-month-weeks';

		const sortByTimeWithAllDayFirst = (items) => [...items].sort((a, b) => {
			const aAll = !a.sortTime;
			const bAll = !b.sortTime;
			if (aAll !== bAll) return aAll ? -1 : 1;
			return String(a.sortTime || '').localeCompare(String(b.sortTime || ''));
		});

		const createCompactMonthItem = ({
			color = 'blue',
			iconHtml = '',
			timeStr = '',
			label = '',
			valueHtml = '',
			done = false,
			checked = false,
			onOpenNote = null,
			openNoteTitle = 'Open page',
			onClick = null
		}) => {
			const el = document.createElement('div');
			el.className = `tht-sched-month-item${done ? ' is-done' : ''}${onClick ? ' is-clickable' : ''}${valueHtml ? ' has-value' : ''}`;
			if (onClick) {
				el.setAttribute('role', 'button');
				el.tabIndex = 0;
			}
			el.dataset.color = color;
			const checkBadge = checked
				? '<span class="tht-sched-month-done-badge" aria-hidden="true"><i class="ti ti-check"></i></span>'
				: '';
			const timeChip = timeStr
				? `<span class="tht-time-chip tht-sched-month-time"><i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(timeStr)}</span></span>`
				: '';
			const valSpan = valueHtml ? `<span class="tht-sched-month-val">${valueHtml}</span>` : '';
			el.innerHTML = label
				? `${iconHtml ? `<span class="tht-sched-month-item-ic">${iconHtml}</span>` : ''}<span class="tht-sched-month-item-lbl">${escapeHtml(label)}</span>${timeChip}${valSpan}${checkBadge}`
				: `${iconHtml ? `<span class="tht-sched-month-item-ic">${iconHtml}</span>` : ''}${valSpan}${checkBadge}${timeChip}`;
			if (typeof onOpenNote === 'function') {
				el.appendChild(createOpenNoteButton({ title: openNoteTitle, onOpen: onOpenNote }));
			}
			if (onClick) {
				el.addEventListener('click', (ev) => {
					if (ev.target.closest('.tht-open-note-btn')) return;
					ev.stopPropagation();
					onClick(el);
				});
				el.addEventListener('keydown', (ev) => {
					if (ev.target !== el) return;
					if (ev.key === 'Enter' || ev.key === ' ') {
						ev.preventDefault();
						onClick(el);
					}
				});
			}
			return el;
		};

		let monthMatchedSpanCount = 0;
		const renderMonthSpanCard = (item, { isSpan = false, contLeft = false, contRight = false, colSpan = null, lane = null } = {}) => {
			if (monthTab === 'events' && !isSpan) {
				return renderEventCard(item, { compact: true, monthCompact: true });
			}
			const isTask = monthTab === 'tasks';
			const bar = document.createElement('div');
			bar.setAttribute('role', 'button');
			bar.tabIndex = 0;
			bar.className = `tht-sched-event is-compact is-month-compact${item.isDone ? ' is-done' : ''}${item.isJournalLog ? ' is-journal-log' : ''}${isSpan ? ` tht-sched-month-span${contLeft ? ' is-cont-left' : ''}${contRight ? ' is-cont-right' : ''}` : ''}`;
			bar.dataset.color = item.color || (item.isJournalLog ? 'purple' : 'blue');
			if (item.isJournalLog) {
				const timeLabel = item.startTime
					? (item.endTime ? `${item.startTime} – ${item.endTime}` : item.startTime)
					: 'All day';
				const tagPrefix = item.journalTag ? `${item.journalTag} · ` : '';
				bar.dataset.tooltip = `${tagPrefix}${item.title} (${timeLabel})`;
			}
			if (colSpan) bar.style.gridColumn = colSpan;
			if (lane !== null) bar.style.gridRow = String(lane);

			const titleWrap = document.createElement('span');
			titleWrap.className = 'tht-sched-event-title';
			if (isTask) {
				const { el: cb, setChecked } = createCheckbox({
					checked: Boolean(item.isDone),
					label: item.title,
					className: 'tht-card-action-btn tht-month-task-check'
				});
				cb.addEventListener('click', (cbEv) => {
					cbEv.preventDefault();
					cbEv.stopPropagation();
					const nextDone = !item.isDone;
					item.isDone = nextDone;
					item.color = nextDone ? 'green' : (item.isOverdue ? 'red' : 'blue');
					setChecked(nextDone);
					bar.classList.toggle('is-done', nextDone);
					bar.dataset.color = item.color;
					Promise.resolve(item.task?.setTaskStatus?.(nextDone ? 'done' : 'none')).catch(() => {});
				});
				titleWrap.appendChild(cb);
			} else {
				const ic = document.createElement('i');
				ic.className = `ti ${item.icon || 'ti-calendar-event'}`;
				ic.setAttribute('aria-hidden', 'true');
				titleWrap.appendChild(ic);
			}
			const titleTxt = document.createElement('span');
			titleTxt.textContent = item.title;
			titleWrap.appendChild(titleTxt);
			bar.appendChild(titleWrap);

			if (!isSpan && item.startTime) {
				const timeEl = document.createElement('span');
				timeEl.className = 'tht-time-chip tht-sched-month-time';
				timeEl.innerHTML = `<i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(item.startTime)}</span>`;
				bar.appendChild(timeEl);
			}
			if (item.record) {
				bar.appendChild(createOpenNoteButton({
					title: isTask ? 'Open task page' : (item.isJournalLine ? 'Open journal page' : 'Open event page'),
					onOpen: () => ctx.onOpenRecord?.(item.record)
				}));
			}
			const onActivate = () => {
				if (isTask) {
					if (item.record) ctx.onOpenRecord?.(item.record);
				} else {
					openEventOrRecord(item, bar);
				}
			};
			bar.addEventListener('click', (clickEv) => {
				if (clickEv.target.closest('.tht-open-note-btn, .tht-month-task-check')) return;
				clickEv.stopPropagation();
				onActivate();
			});
			bar.addEventListener('keydown', (keyEv) => {
				if (keyEv.target !== bar) return;
				if (keyEv.key === 'Enter' || keyEv.key === ' ') {
					keyEv.preventDefault();
					onActivate();
				}
			});
			return bar;
		};

		for (let w = 0; w < 6; w++) {
			const weekDays = [];
			const weekItems = [];
			for (let d = 0; d < 7; d++) {
				const cellDate = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + w * 7 + d, 12, 0, 0);
				const iso = getLocalIsoDate(cellDate);
				const rawEvs = monthTab === 'tasks'
					? (cachedAllTasks || []).filter((t) => t.startIso <= iso && (t.endIso || t.startIso) >= iso)
					: ctrl.getEventsForDay(iso);
				const items = isSpanTab && hasActiveFilter ? rawEvs.filter(matchesQuery) : rawEvs;
				if (isSpanTab) monthMatchedSpanCount += items.length;
				weekDays.push({ cellDate, iso, events: items });
				if (isSpanTab) weekItems.push(...items);
			}

			const packed = isSpanTab
				? packMonthWeekSpans(weekDays.map((wd) => wd.iso), weekItems)
				: { spans: [], laneCount: 0, spannedEvents: new Set() };
			const spans = monthTab === 'tasks'
				? packed.spans.filter((s) => s.lane < 4)
				: packed.spans;
			const laneCount = monthTab === 'tasks' ? Math.min(4, packed.laneCount) : packed.laneCount;
			const spannedEvents = monthTab === 'tasks'
				? new Set(spans.map((s) => s.event))
				: packed.spannedEvents;

			const weekRow = document.createElement('div');
			weekRow.className = 'tht-sched-month-week';

			const weekCells = document.createElement('div');
			weekCells.className = 'tht-sched-month-week-cells';

			for (const { cellDate, iso, events } of weekDays) {
				const { entry } = ctrl.getDayData(iso);
				const offs = ctrl.getOffPeriodsForDay(iso);

				const cell = document.createElement('div');
				cell.className = `tht-sched-month-cell${cellDate.getMonth() !== viewMonth ? ' is-out' : ''}${iso === todayIso ? ' is-today' : ''}`;
				cell.addEventListener('click', (ev) => {
					if (ev.target.closest('.tht-open-note-btn, .tht-sched-event, [role="button"]')) return;
					ctx.onNavigate?.('tracker', iso);
				});

				const top = document.createElement('div');
				top.className = 'tht-sched-month-cell-top';
				const topLeft = document.createElement('div');
				topLeft.className = 'tht-sched-month-top-left';
				const numSpan = document.createElement('span');
				numSpan.className = 'tht-sched-month-num';
				numSpan.textContent = String(cellDate.getDate());
				topLeft.append(
					numSpan,
					createOpenNoteButton({
						title: `Open ${iso} in Journal`,
						onOpen: () => {
							const rec = ctrl.getDayData(iso)?.rec;
							if (rec) ctx.onOpenRecord?.(rec);
							else ctx.onNavigate?.('journal', iso);
						}
					})
				);
				top.appendChild(topLeft);

				if (monthTab === 'schedule' || monthTab === 'activities') {
					const prog = monthTab === 'activities'
						? (() => {
							const ap = computeActivitiesProgress(catalog, entry.activities, iso);
							return { done: ap.filled, total: ap.total };
						})()
						: computeDayProgress(catalog, entry.values, iso, entry.extraHabits, entry.skippedHabits);
					if (prog.total > 0) {
						const progSpan = document.createElement('span');
						progSpan.className = `tht-sched-week-prog${prog.done === prog.total ? ' is-complete' : ''}`;
						progSpan.textContent = `${prog.done}/${prog.total}`;
						top.appendChild(progSpan);
					}
				}
				cell.appendChild(top);

				const body = document.createElement('div');
				body.className = 'tht-sched-month-cell-body';

				if (isSpanTab) {
					if (laneCount > 0) {
						const spacer = document.createElement('div');
						spacer.className = 'tht-sched-month-span-spacer';
						spacer.style.height = `${laneCount * 33 - 5}px`;
						body.appendChild(spacer);
					}
					if (monthTab === 'events') {
						for (const op of offs.slice(0, 1)) {
							body.appendChild(createOffPill(op));
						}
					}
					const singleDayRaw = events.filter((ev) => !spannedEvents.has(ev));
					const singleDayItems = monthTab === 'tasks'
						? sortMonthTasks(singleDayRaw)
						: sortByTimeWithAllDayFirst(
							singleDayRaw.map((ev) => ({ ev, sortTime: ev.startTime || '' }))
						).map((x) => x.ev);
					if (monthTab === 'tasks') {
						const maxSingleSlots = Math.max(0, 5 - laneCount);
						if (singleDayItems.length > maxSingleSlots) {
							const visibleCount = Math.max(0, maxSingleSlots - 1);
							for (const ev of singleDayItems.slice(0, visibleCount)) {
								body.appendChild(renderMonthSpanCard(ev));
							}
							const hiddenCount = singleDayItems.length - visibleCount;
							const moreBtn = document.createElement('button');
							moreBtn.type = 'button';
							moreBtn.className = 'tht-sched-month-more';
							moreBtn.textContent = `+${hiddenCount} task${hiddenCount === 1 ? '' : 's'}`;
							moreBtn.addEventListener('click', (moreEv) => {
								moreEv.preventDefault();
								moreEv.stopPropagation();
								const pop = document.createElement('div');
								pop.className = 'tui-popover tht-month-more-popover';
								const head = document.createElement('div');
								head.className = 'tht-month-more-head';
								head.textContent = `${cellDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · ${events.length} task${events.length === 1 ? '' : 's'}`;
								const list = document.createElement('div');
								list.className = 'tht-month-more-list tui-scroll';
								for (const t of sortMonthTasks(events)) {
									list.appendChild(renderMonthSpanCard(t));
								}
								pop.append(head, list);
								mountPopover(pop, moreBtn, { minWidth: 260, maxWidth: 340 });
							});
							body.appendChild(moreBtn);
						} else {
							for (const ev of singleDayItems) {
								body.appendChild(renderMonthSpanCard(ev));
							}
						}
					} else {
						for (const ev of singleDayItems) {
							body.appendChild(renderMonthSpanCard(ev));
						}
					}
				} else if (monthTab === 'schedule') {
					for (const op of offs.slice(0, 1)) {
						body.appendChild(createOffPill(op));
					}
					const schedItems = [];
					for (const ev of events) {
						schedItems.push({
							sortTime: ev.startTime || '',
							el: createCompactMonthItem({
								color: ev.color || 'blue',
								iconHtml: '<i class="ti ti-calendar-event" aria-hidden="true"></i>',
								timeStr: ev.startTime || '',
								label: ev.title,
								onOpenNote: ev.record ? () => ctx.onOpenRecord?.(ev.record) : null,
								openNoteTitle: 'Open event page'
							})
						});
					}
					const dayHabits = (catalog.habits || [])
						.filter((h) => {
							const val = entry.values?.[h.id];
							const filled = hasRecordedValue(h, val) || isHabitCompleted(h, val);
							if (!filled) return false;
							return (isHabitActiveOnDate(h, iso) || hasRecordedValue(h, val)) && isHabitScheduledForDate(h, iso, catalog, entry);
						});
					for (const h of dayHabits) {
						const sched = resolveScheduleForDate(h, iso);
						const val = entry.values?.[h.id];
						const done = isHabitCompleted(h, val);
						let valueHtml = '';

						if (h.type === 'select' || h.type === 'multiselect') {
							const selIds = Array.isArray(val) ? val : (val ? [val] : []);
							const opts = workspace.getCatalog()?.habits?.find((item) => item.id === h.id)?.options || h.options || [];
							const selOpts = selIds.map((id) => opts.find((o) => o.id === id)).filter(Boolean);
							if (selOpts.length > 0) {
								valueHtml = selOpts
									.map((o) => `<span class="tht-pill tht-sched-month-pill" data-color="${escapeHtml(o.color || 'blue')}">${o.icon ? renderIconHtml(o.icon) : ''}<span>${escapeHtml(o.label)}</span></span>`)
									.join('');
							}
						} else if (h.type === 'number') {
							const cur = typeof val === 'number' ? val : 0;
							const target = typeof h.target === 'number' && h.target > 0 ? h.target : 0;
							if (cur > 0 || target > 0) {
								valueHtml = `<span class="tht-sched-month-numval">${target > 0 ? `${cur}/${target}` : cur}</span>`;
							}
						} else if (h.type === 'quit') {
							const startIso = normalizeQuitStartDate(h.quitStartedAt);
							if (iso <= todayIso && iso >= startIso) {
								if (val === 'slipped' || val?.slipped === true) {
									valueHtml = '<span class="tht-sched-month-numval">0d</span>';
								} else {
									const diffDays = Math.max(1, Math.floor((fromIsoDate(iso) - fromIsoDate(startIso)) / 86400000) + 1);
									valueHtml = `<span class="tht-sched-month-numval">${formatQuitDaysSummary(diffDays, h.target || 0).label}</span>`;
								}
							}
						} else if (typeof val === 'string' && val.trim()) {
							valueHtml = `<span class="tht-sched-month-numval">${escapeHtml(val.trim())}</span>`;
						}

						schedItems.push({
							sortTime: sched.startTime || '',
							el: createCompactMonthItem({
								color: h.color || 'blue',
								iconHtml: renderIconHtml(h.icon),
								timeStr: sched.startTime || '',
								label: h.name,
								valueHtml,
								done,
								checked: h.type === 'checkbox' && done
							})
						});
					}
					for (const item of sortByTimeWithAllDayFirst(schedItems)) body.appendChild(item.el);
				} else if (monthTab === 'activities') {
					const periodItems = [];
					const dayPeriods = activePeriods.filter((p) => isPeriodScheduledForDate(p, iso, catalog));
					for (const p of dayPeriods) {
						const tagIds = Array.isArray(entry.activities?.[p.id]) ? entry.activities[p.id] : [];
						if (tagIds.length === 0) continue;
						const rawTime = String(p.time || '').trim();
						const m = rawTime.match(/(\d{1,2}:\d{2})/);
						const sortTime = m ? m[1].padStart(5, '0') : '';
						const resolvedTags = tagIds
							.map((id) => allTags.find((t) => t.id === id))
							.filter(Boolean);
						if (resolvedTags.length === 0) continue;
						const valueHtml = resolvedTags
							.map((t) => `<span class="tht-pill tht-sched-month-pill" data-color="${escapeHtml(t.color || 'blue')}">${t.icon ? renderIconHtml(t.icon) : ''}<span>${escapeHtml(t.label)}</span></span>`)
							.join('');
						periodItems.push({
							sortTime,
							el: createCompactMonthItem({
								color: p.color || 'blue',
								iconHtml: renderIconHtml(p.icon),
								timeStr: sortTime,
								label: '',
								valueHtml,
								done: false
							})
						});
					}
					for (const item of sortByTimeWithAllDayFirst(periodItems)) body.appendChild(item.el);
				}

				cell.appendChild(body);
				weekCells.appendChild(cell);
			}
			weekRow.appendChild(weekCells);

			if (isSpanTab && spans.length > 0) {
				const spansLayer = document.createElement('div');
				spansLayer.className = 'tht-sched-month-spans';
				for (const span of spans) {
					spansLayer.appendChild(
						renderMonthSpanCard(span.event, {
							isSpan: true,
							contLeft: span.contLeft,
							contRight: span.contRight,
							colSpan: `${span.startCol + 1} / ${span.endCol + 2}`,
							lane: span.lane + 1
						})
					);
				}
				weekRow.appendChild(spansLayer);
			}

			cellsGrid.appendChild(weekRow);
		}
		grid.appendChild(cellsGrid);
		monthGridHost.appendChild(grid);

		if (isSpanTab && hasActiveFilter && monthMatchedSpanCount === 0 && goToSlot && plannerRepo) {
			const renderGoToBestMatch = (allItems) => {
				if (destroyed || !goToSlot.isConnected) return;
				goToSlot.innerHTML = '';
				const matches = (allItems || []).filter(matchesQuery);
				if (matches.length === 0) return;
				const viewCenterMs = new Date(viewYear, viewMonth, 15, 12, 0, 0).getTime();
				const monthStartIso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-01`;
				const byNearest = (a, b) => {
					const aDist = Math.abs(fromIsoDate(a.startIso).getTime() - viewCenterMs);
					const bDist = Math.abs(fromIsoDate(b.startIso).getTime() - viewCenterMs);
					if (aDist !== bDist) return aDist - bDist;
					const aPrefix = queryTrim && String(a.title || '').toLowerCase().startsWith(queryTrim) ? 0 : 1;
					const bPrefix = queryTrim && String(b.title || '').toLowerCase().startsWith(queryTrim) ? 0 : 1;
					return aPrefix - bPrefix;
				};
				const prevMatches = matches.filter((m) => m.startIso < monthStartIso).sort(byNearest);
				const nextMatches = matches.filter((m) => m.startIso >= monthStartIso).sort(byNearest);
				const sortedAll = [...matches].sort(byNearest);
				const targets = [];
				if (prevMatches[0] && nextMatches[0]) {
					targets.push(
						{ item: prevMatches[0], icon: 'ti-arrow-left' },
						{ item: nextMatches[0], icon: 'ti-arrow-right' }
					);
				} else {
					targets.push({ item: sortedAll[0], icon: sortedAll[0].startIso < monthStartIso ? 'ti-arrow-left' : 'ti-arrow-right' });
				}
				for (const { item: best, icon } of targets) {
					const shortDate = fromIsoDate(best.startIso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
					goToSlot.appendChild(
						createButton({
							label: `Go to ${best.title} (${shortDate})`,
							icon,
							variant: 'ghost',
							onClick: () => switchDate(best.startIso, 'month')
						})
					);
				}
			};
			if (monthTab === 'tasks') {
				if (cachedAllTasks) renderGoToBestMatch(cachedAllTasks);
			} else if (cachedAllEvents) {
				renderGoToBestMatch(cachedAllEvents);
			} else if (!loadingAllEvents) {
				loadingAllEvents = true;
				plannerRepo.getEventsForRange(addDaysIso(todayIso, -730), addDaysIso(todayIso, 730))
					.then((all) => {
						loadingAllEvents = false;
						cachedAllEvents = all || [];
						renderGoToBestMatch(cachedAllEvents);
					})
					.catch(() => { loadingAllEvents = false; });
			}
		}
		};

		renderMonthGrid();
		return wrap;
	};

	const COMPACT_PRIORITY_CLASSES = [
		'is-tiny-slot',
		'is-hover-ctrl',
		'is-no-time',
		'is-no-name',
		'is-ctrl-only',
		'is-hover-no-name',
		'is-hover-ctrl-only',
		'is-wrapped-habit',
		'is-icon-only'
	];

	const computeCompactClasses = (m) => {
		const out = [];
		if (m.availW <= 0) return out;
		const minLegibleNamePx = 40;
		const { availW, iconW, timeW, ctrlW, headNaturalW, hasTimeEl, hasCtrl, hasNameSpan, isVerticalStackedBody, canWrap, isBlock, clientH, clientW, isFilled } = m;

		if (!hasCtrl) {
			if (availW - iconW - timeW < minLegibleNamePx) {
				out.push('is-no-name');
				if (availW < iconW + 12) out.push('is-icon-only');
			}
			return out;
		}

		if (isVerticalStackedBody) {
			if (headNaturalW <= availW) return out;
			const availForNameOnly = availW - iconW;
			if (hasTimeEl && availForNameOnly >= minLegibleNamePx) {
				out.push('is-no-time');
			} else if (availForNameOnly < minLegibleNamePx) {
				out.push('is-no-name');
				if (availW < iconW + 12) out.push('is-icon-only');
			}
			return out;
		}

		if (canWrap && headNaturalW + ctrlW + 6 > availW && clientH >= 56 && clientW >= 140) {
			out.push('is-wrapped-habit');
			return out;
		}

		const availForNameWithCtrl = availW - iconW - timeW - ctrlW - 6;
		const fitsFullRow = headNaturalW + ctrlW + 4 <= availW && (!isBlock || clientH >= 24) && (!hasNameSpan || availForNameWithCtrl >= minLegibleNamePx);
		if (fitsFullRow) return out;

		if (isFilled) {
			if (iconW + timeW + ctrlW + 4 <= availW) {
				out.push('is-no-name');
			} else if (iconW + ctrlW + 4 <= availW) {
				out.push('is-no-name');
				if (hasTimeEl) out.push('is-no-time');
			} else {
				out.push('is-ctrl-only');
			}
			return out;
		}

		out.push('is-tiny-slot', 'is-hover-ctrl');
		const availForNameAtRest = availW - iconW - timeW;
		if (availW < 34) {
			out.push('is-ctrl-only', 'is-hover-ctrl-only');
		} else if (hasNameSpan && availForNameAtRest < minLegibleNamePx) {
			if (hasTimeEl && availW - iconW >= minLegibleNamePx) {
				out.push('is-no-time');
			} else {
				out.push('is-no-name');
				if (hasTimeEl && iconW + timeW > availW) out.push('is-no-time');
			}
		} else if (hasTimeEl && iconW + timeW > availW) {
			out.push('is-no-time');
		}

		if (headNaturalW + ctrlW + 4 > availW || (hasNameSpan && availForNameWithCtrl < minLegibleNamePx)) {
			out.push(iconW + ctrlW + 4 <= availW ? 'is-hover-no-name' : 'is-hover-ctrl-only');
		}
		return out;
	};

	const syncCrampedPlannerCards = () => {
		if (destroyed || ctrl.getViewMode() === 'month') return;
		const mobile = isMobilePlanner();
		const blocks = Array.from(container.querySelectorAll('.tht-sched-block'));

		if (mobile) {
			// Pass 1: reset classes
			for (const block of blocks) {
				block.classList.remove('is-mobile-stacked', ...COMPACT_PRIORITY_CLASSES);
			}
			// Pass 2: measure
			const overflowing = blocks.map((block) => (
				block.scrollHeight > block.clientHeight + 2 || block.scrollWidth > block.clientWidth + 1
			));
			// Pass 3: write
			blocks.forEach((block, idx) => {
				if (overflowing[idx]) block.classList.add('is-mobile-stacked');
			});
			return;
		}

		const targets = blocks.map((block) => ({
			el: block,
			headEl: block.querySelector('.tht-sched-block-head'),
			titleEl: block.querySelector('.tht-habit-pill, .tht-sched-event-title'),
			nameSpan: block.querySelector('.tht-habit-name, .tht-sched-event-title > span, .tht-sched-block-title > span:not(.tht-period-icon)'),
			ctrlEl: block.querySelector('.tht-sched-habit-ctrl, .tht-sched-act-trigger'),
			isFilled: block.dataset.filled === '1' || block.classList.contains('is-complete'),
			canWrap: Boolean(block.querySelector('.tht-sched-habit-card')),
			isBlock: true
		}));

		for (const card of container.querySelectorAll('.tht-sched-anytime-list .tht-card')) {
			targets.push({
				el: card,
				headEl: card.querySelector('.tht-card-left'),
				titleEl: card.querySelector('.tht-habit-pill'),
				nameSpan: card.querySelector('.tht-habit-name'),
				ctrlEl: card.querySelector('.tht-card-right'),
				isFilled: card.dataset.filled === '1' || card.classList.contains('is-complete'),
				canWrap: false,
				isBlock: false
			});
		}

		// Pass 1: reset all classes in one batch
		for (const t of targets) {
			t.el.classList.remove(...COMPACT_PRIORITY_CLASSES);
		}

		// Pass 2: measure all layout metrics in one batch (single reflow)
		const measured = targets.map((t) => {
			const { el, headEl, titleEl, nameSpan, ctrlEl, isFilled, canWrap, isBlock } = t;
			const clientW = el.clientWidth;
			const clientH = el.clientHeight;
			const availW = clientW - (isBlock ? 16 : 14);
			const iconEl = el.querySelector('.tht-habit-icon, .tht-period-icon, .tht-sched-event-title > i, .tht-sched-block-title > i');
			const iconW = iconEl ? (iconEl.offsetWidth + 6) : 20;
			const timeEl = el.querySelector('.tht-time-chip');
			const timeW = timeEl ? (timeEl.offsetWidth + 6) : 0;
			const ctrlW = ctrlEl ? ctrlEl.offsetWidth : 0;
			const headNaturalW = headEl ? headEl.scrollWidth : (titleEl ? titleEl.scrollWidth : 0);
			const isVerticalStackedBody = isBlock && !el.classList.contains('is-short-period') && clientH > 46 && !el.querySelector('.tht-sched-habit-card');
			return {
				el,
				availW,
				iconW,
				timeW,
				ctrlW,
				headNaturalW,
				hasTimeEl: Boolean(timeEl),
				hasCtrl: Boolean(ctrlEl),
				hasNameSpan: Boolean(nameSpan),
				isVerticalStackedBody,
				canWrap,
				isBlock,
				clientH,
				clientW,
				isFilled
			};
		});

		// Pass 3: apply resulting classes in one batch
		for (const m of measured) {
			const classes = computeCompactClasses(m);
			if (classes.length > 0) m.el.classList.add(...classes);
		}
	};

	const onWindowResize = () => {
		if (destroyed) return;
		if (isMobilePlanner() && ctrl.getViewMode() !== 'day') {
			ctrl.setViewMode('day');
			render();
			return;
		}
		if (ctrl.getViewMode() === 'month') return;
		trackRaf(syncCrampedPlannerCards);
	};
	window.addEventListener('resize', onWindowResize, { passive: true });

	const render = () => {
		if (destroyed) return;
		if (isMobilePlanner() && ctrl.getViewMode() !== 'day') {
			ctrl.setViewMode('day');
		}
		const viewMode = ctrl.getViewMode();
		closeActivePopover();
		container.innerHTML = '';
		container.appendChild(renderTopBar());
		if (viewMode === 'month') {
			container.appendChild(renderMonthView());
		} else if (viewMode === 'week' || viewMode === '3days') {
			container.appendChild(renderMultiDayView());
			trackRaf(syncCrampedPlannerCards);
		} else {
			container.appendChild(renderDayView());
			trackRaf(syncCrampedPlannerCards);
		}
		if (!didInitialScroll && viewMode !== 'month') {
			didInitialScroll = true;
			trackRaf(() => {
				if (!destroyed) container.scrollTop = 6 * getHourHeight() - 16;
			});
		}
	};

	let hasRenderedOnce = false;
	const refresh = async () => {
		if (destroyed || (hasRenderedOnce && !container.isConnected)) return;
		cachedAllEvents = null;
		cachedAllTasks = null;
		const ok = await ctrl.load(ctrl.getCurrentIso(), ctrl.getViewMode());
		if (ok && !destroyed) {
			hasRenderedOnce = true;
			render();
		}
	};

	refresh();

	return {
		refresh,
		setView: ({ viewMode, monthTab: nextMonthTab, iso } = {}) => {
			if (destroyed) return;
			if (nextMonthTab) monthTab = nextMonthTab;
			const targetMode = viewMode && !isMobilePlanner() ? viewMode : ctrl.getViewMode();
			switchDate(iso || ctrl.getCurrentIso(), targetMode);
		},
		destroy: () => {
			destroyed = true;
			for (const id of rafIds) cancelAnimationFrame(id);
			rafIds.clear();
			for (const id of timerIds) clearTimeout(id);
			timerIds.clear();
			window.removeEventListener('resize', onWindowResize);
			ctrl.flushAll();
			closeActivePopover({ all: true });
		}
	};
}
