/**
 * Habit Tracker Settings & Management Modal powered by @shared/thymer-ui
 * (2-column Thymer-native Settings shell with custom select, icon picker,
 * color swatch picker, and icon-based action buttons).
 */

import {
	HABIT_TYPES,
	OPTION_COLORS,
	ALL_DAYS_OF_WEEK,
	normalizeDaysOfWeek,
	formatScheduleLabel,
	generateUniqueId,
	addHabit,
	updateHabit,
	setHabitActive,
	deleteHabit,
	moveHabitInGroup,
	addGroup,
	updateGroup,
	moveGroup,
	deleteGroup,
	addActivityPeriod,
	updateActivityPeriod,
	setActivityPeriodActive,
	deleteActivityPeriod,
	moveActivityPeriod,
	addActivityTag,
	updateActivityTag,
	deleteActivityTag,
	setActivitiesShowMemory,
	getLocalIsoDate,
	formatHabitTimeRange,
	addOffPeriod,
	updateOffPeriod,
	deleteOffPeriod,
	updateCalendarIntegration,
	DEFAULT_PLANNER_JOURNAL_TAGS,
	normalizeJournalTagValue,
	SIDEBAR_SHORTCUTS,
	setSidebarShortcutEnabled
} from './schema.js';
import {
	buildPeriodDates,
	shiftPeriodAnchor,
	exportReportAsCsv,
	exportReportAsJson,
	fromIsoDate,
	addDaysIso
} from './analytics.js';
import {
	openSettingsModal,
	createPageHeader,
	createToggleRow,
	createEmptyHint,
	createButton,
	createIconButton,
	createSelect,
	createColorPicker,
	createColorIconPicker,
	createDateTimePicker,
	createDateNavigator,
	createTimeRangeInput,
	createDragHandle,
	makeSortableList,
	renderIconHtml,
	escapeHtml,
	closeModalGroup
} from '../../../shared/thymer-ui/index.js';

const RESTORE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.05 11a8 8 0 1 1 .5 4m-.5 5v-5h5"/></svg>';

/**
 * Shared borderless inline rename input (commits trimmed non-empty changes on blur/Enter,
 * reverting cleanly if cleared).
 */
function createInlineRenameInput({ getValue, onCommit, placeholder = '' }) {
	const input = document.createElement('input');
	input.type = 'text';
	input.className = 'tui-input tui-input-inline';
	input.value = getValue();
	if (placeholder) input.placeholder = placeholder;

	const commit = () => {
		const trimmed = input.value.trim();
		const current = getValue();
		if (trimmed && trimmed !== current) {
			onCommit(trimmed);
		} else {
			input.value = current;
		}
	};
	input.addEventListener('blur', commit);
	input.addEventListener('keydown', (ev) => {
		if (ev.key === 'Enter') {
			ev.preventDefault();
			input.blur();
		}
	});
	return input;
}

const WEEKDAY_ITEMS = [
	{ d: 1, label: 'M', title: 'Monday' },
	{ d: 2, label: 'T', title: 'Tuesday' },
	{ d: 3, label: 'W', title: 'Wednesday' },
	{ d: 4, label: 'T', title: 'Thursday' },
	{ d: 5, label: 'F', title: 'Friday' },
	{ d: 6, label: 'S', title: 'Saturday' },
	{ d: 0, label: 'S', title: 'Sunday' }
];

function createWeekdayPills(initialDays, onChange, { stacked = false } = {}) {
	const selectedDays = new Set(normalizeDaysOfWeek(initialDays));
	const daysRow = document.createElement('div');
	daysRow.className = stacked ? 'tht-sched-col' : 'tht-days-row';

	const daysLbl = document.createElement('span');
	daysLbl.className = 'tht-options-label';
	daysLbl.textContent = 'Active days';
	daysRow.appendChild(daysLbl);

	const dayBtnsWrap = document.createElement('div');
	dayBtnsWrap.className = 'tht-days-pills';

	for (const item of WEEKDAY_ITEMS) {
		const dBtn = document.createElement('button');
		dBtn.type = 'button';
		dBtn.className = `tht-day-pill${selectedDays.has(item.d) ? ' is-active' : ''}`;
		dBtn.textContent = item.label;
		dBtn.title = item.title;
		dBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			if (selectedDays.has(item.d)) {
				if (selectedDays.size <= 1) return;
				selectedDays.delete(item.d);
			} else {
				selectedDays.add(item.d);
			}
			dBtn.classList.toggle('is-active', selectedDays.has(item.d));
			if (typeof onChange === 'function') onChange([...selectedDays]);
		});
		dayBtnsWrap.appendChild(dBtn);
	}
	daysRow.appendChild(dayBtnsWrap);
	return { el: daysRow, getDays: () => [...selectedDays] };
}

function createScheduleApplyControl(item, onRemoveSnapshot) {
	const todayIso = getLocalIsoDate();
	let mode = 'today'; // 'today' | 'custom' | 'all'
	let customIso = todayIso;

	const row = document.createElement('div');
	row.className = 'tui-row-wrap tht-sched-apply-row';

	const lbl = document.createElement('span');
	lbl.className = 'tht-options-label';
	lbl.textContent = 'Apply changes:';

	const datePicker = createDateTimePicker({
		value: customIso,
		includeTime: false,
		allowTimeToggle: false,
		title: 'Effective from date',
		onChange: (iso) => {
			const d = new Date(iso);
			if (!Number.isNaN(d.getTime())) customIso = getLocalIsoDate(d);
		}
	});
	datePicker.el.style.display = 'none';

	const modeSel = createSelect({
		value: mode,
		options: [
			{ value: 'today', label: `From today (${todayIso})`, icon: 'ti-calendar-event' },
			{ value: 'custom', label: 'From specific date…', icon: 'ti-calendar' },
			{ value: 'all', label: 'All history (overwrite)', icon: 'ti-refresh' }
		],
		title: 'When should schedule/time changes take effect?',
		minWidth: 185,
		onChange: (val) => {
			mode = val;
			datePicker.el.style.display = mode === 'custom' ? '' : 'none';
		}
	});

	row.append(lbl, modeSel.el, datePicker.el);

	let historyEl = null;
	const history = Array.isArray(item?.scheduleHistory) ? item.scheduleHistory : [];
	if (history.length > 1) {
		historyEl = document.createElement('div');
		historyEl.className = 'tht-sched-history-list';
		for (let i = 0; i < history.length; i++) {
			const snap = history[i];
			const chip = document.createElement('span');
			chip.className = 'tht-type-chip';
			const timePart = formatHabitTimeRange(snap);
			const effLabel = snap.effectiveFrom === '1970-01-01' ? 'Initial' : `From ${snap.effectiveFrom}`;
			chip.textContent = `${effLabel}: ${formatScheduleLabel(snap.daysOfWeek)}${timePart ? ` · ${timePart}` : ''}`;
			if (i > 0 && typeof onRemoveSnapshot === 'function') {
				const rm = document.createElement('button');
				rm.type = 'button';
				rm.className = 'tht-extra-tag-rm';
				rm.textContent = '×';
				rm.title = `Remove snapshot (${snap.effectiveFrom})`;
				rm.addEventListener('click', (ev) => {
					ev.preventDefault();
					ev.stopPropagation();
					onRemoveSnapshot(snap.effectiveFrom);
				});
				chip.appendChild(rm);
			}
			historyEl.appendChild(chip);
		}
	}

	return {
		el: row,
		historyEl,
		getEffectiveFrom: () => (mode === 'today' ? todayIso : (mode === 'custom' ? customIso : null))
	};
}

function showSettingsToast(message) {
	if (!message || typeof document === 'undefined') return;
	document.querySelectorAll('.tht-toast').forEach((el) => el.remove());
	const toast = document.createElement('div');
	toast.className = 'tht-toast';
	toast.setAttribute('role', 'status');
	toast.innerHTML = `<i class="ti ti-check" aria-hidden="true"></i><span>${escapeHtml(message)}</span>`;
	document.body.appendChild(toast);
	setTimeout(() => {
		toast.classList.add('is-leaving');
		setTimeout(() => toast.remove(), 180);
	}, 2000);
}

function createScheduleSplitRow({
	daysOfWeek = ALL_DAYS_OF_WEEK,
	weeklyTarget = null,
	showWeeklyTarget = false,
	startTime = '',
	endTime = '',
	onDaysChange = null,
	onWeeklyTargetChange = null,
	onTimeChange = null
} = {}) {
	const splitRow = document.createElement('div');
	splitRow.className = 'tht-sched-split-row';

	const daysCtrl = createWeekdayPills(daysOfWeek, onDaysChange, { stacked: true });

	let currentWeeklyTarget = Number.isInteger(Number(weeklyTarget)) && Number(weeklyTarget) >= 1 && Number(weeklyTarget) <= 6
		? Number(weeklyTarget)
		: null;

	const timeCol = document.createElement('div');
	timeCol.className = 'tht-sched-col';
	const timeLbl = document.createElement('span');
	timeLbl.className = 'tht-options-label';
	timeLbl.textContent = 'Planned time (optional)';
	const timeRange = createTimeRangeInput({
		startTime,
		endTime,
		onChange: onTimeChange
	});
	timeCol.append(timeLbl, timeRange.el);

	splitRow.append(daysCtrl.el, timeCol);

	if (showWeeklyTarget) {
		const wkCol = document.createElement('div');
		wkCol.className = 'tht-sched-col';
		const wkLbl = document.createElement('span');
		wkLbl.className = 'tht-options-label';
		wkLbl.textContent = 'Weekly goal';
		const wkSelect = createSelect({
			value: currentWeeklyTarget ? String(currentWeeklyTarget) : '',
			minWidth: 124,
			title: 'Flexible weekly frequency',
			options: [
				{ value: '', label: 'Fixed days', icon: 'ti-calendar-event' },
				...[1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: `${n}× / week`, icon: 'ti-repeat' }))
			],
			onChange: (val) => {
				currentWeeklyTarget = val ? Number(val) : null;
				if (typeof onWeeklyTargetChange === 'function') onWeeklyTargetChange(currentWeeklyTarget);
			}
		});
		wkCol.append(wkLbl, wkSelect.el);
		splitRow.appendChild(wkCol);
	}

	return {
		el: splitRow,
		getDays: daysCtrl.getDays,
		getWeeklyTarget: () => currentWeeklyTarget,
		getStartTime: timeRange.getStartTime,
		getEndTime: timeRange.getEndTime
	};
}

function createEditFooter({ applyControl = null, onDiscard, onFinish }) {
	const footerRow = document.createElement('div');
	footerRow.className = 'tht-edit-footer-row';
	const footerActs = document.createElement('div');
	footerActs.className = 'tht-edit-footer-actions';
	footerActs.append(
		createButton({
			label: 'Discard',
			variant: 'ghost',
			title: 'Discard changes',
			onClick: onDiscard
		}),
		createIconButton({
			icon: 'ti-check',
			label: 'Finish editing',
			variant: 'primary',
			title: 'Finish editing',
			onClick: onFinish
		})
	);
	if (applyControl) footerRow.append(applyControl.el, footerActs);
	else footerRow.append(footerActs);
	return footerRow;
}

function createHabitOptionsEditor({
	initialOptions = [],
	initialPreferredIds = [],
	inlineRename = false,
	removeIcon = 'ti-circle-minus',
	fallbackIcon = 'ti-circle',
	extraClass = '',
	onChange = null
} = {}) {
	const curOpts = Array.isArray(initialOptions) ? initialOptions.map((o) => ({ ...o })) : [];
	const prefSet = new Set(Array.isArray(initialPreferredIds) ? initialPreferredIds : []);

	const wrap = document.createElement('div');
	wrap.className = `tht-options-editor${extraClass ? ` ${extraClass}` : ''}`;

	const lbl = document.createElement('div');
	lbl.className = 'tht-options-label';
	lbl.textContent = 'Options';

	const listEl = document.createElement('div');
	listEl.className = inlineRename ? 'tui-native-list' : 'tht-options-editor';

	const notify = (structural) => {
		if (typeof onChange === 'function') {
			onChange({
				options: curOpts.map((o) => ({ ...o })),
				preferredOptionIds: [...prefSet],
				structural
			});
		}
	};

	const renderRows = () => {
		listEl.innerHTML = '';
		const rowEls = [];
		for (let oi = 0; oi < curOpts.length; oi++) {
			const opt = curOpts[oi];
			const isStar = prefSet.has(opt.id);
			const row = document.createElement('div');
			row.className = `tui-native-row${isStar ? ' has-preferred' : ''}`;

			const grip = createDragHandle('Drag to reorder option');
			const ciPicker = createColorIconPicker({
				color: opt.color || OPTION_COLORS[oi % OPTION_COLORS.length],
				icon: inlineRename ? (opt.icon || '') : (opt.icon || 'ti-circle'),
				colors: OPTION_COLORS,
				fallbackIcon,
				title: 'Option color & icon',
				onChange: ({ color: c, icon: ic }) => {
					opt.color = c;
					opt.icon = !inlineRename && ic === 'ti-circle' ? '' : ic;
					notify(false);
				}
			});

			let nameCtrl;
			if (inlineRename) {
				nameCtrl = createInlineRenameInput({
					getValue: () => opt.label,
					onCommit: (trimmed) => {
						opt.label = trimmed;
						notify(false);
					}
				});
			} else {
				nameCtrl = document.createElement('input');
				nameCtrl.type = 'text';
				nameCtrl.className = 'tui-input tui-input-inline';
				nameCtrl.value = opt.label;
				nameCtrl.placeholder = 'Option name';
				nameCtrl.addEventListener('input', () => {
					opt.label = nameCtrl.value;
					notify(false);
				});
			}

			const starBtn = createIconButton({
				icon: 'ti-star',
				variant: 'ghost',
				title: isStar
					? 'Preferred option (counts toward completion & streaks)'
					: 'Mark as preferred option',
				onClick: () => {
					if (prefSet.has(opt.id)) prefSet.delete(opt.id);
					else prefSet.add(opt.id);
					if (!inlineRename) renderRows();
					notify(true);
				}
			});
			starBtn.classList.add('tht-opt-pref-btn');
			if (isStar) starBtn.classList.add('is-preferred');
			starBtn.setAttribute('aria-pressed', String(isStar));
			starBtn.setAttribute('aria-label', isStar ? 'Preferred option' : 'Mark as preferred option');

			const rmBtn = createIconButton({
				icon: removeIcon,
				variant: 'ghost',
				title: 'Remove option',
				onClick: () => {
					curOpts.splice(oi, 1);
					prefSet.delete(opt.id);
					if (!inlineRename) renderRows();
					notify(true);
				}
			});
			rmBtn.classList.add('tht-opt-remove-btn');

			const acts = document.createElement('div');
			acts.className = 'tui-native-row-actions';
			acts.append(rmBtn, starBtn);

			row.append(grip, ciPicker.el, nameCtrl, acts);
			listEl.appendChild(row);
			rowEls.push(row);
		}
		makeSortableList(listEl, {
			items: rowEls,
			onReorder: (from, to) => {
				const [moved] = curOpts.splice(from, 1);
				curOpts.splice(to, 0, moved);
				if (!inlineRename) renderRows();
				notify(true);
			}
		});
	};

	const addRow = document.createElement('div');
	addRow.className = 'tui-add-inline-row';
	const dashedSpacer = document.createElement('span');
	dashedSpacer.className = 'tui-drag-handle';
	dashedSpacer.style.visibility = 'hidden';
	const dashedBox = document.createElement('span');
	dashedBox.className = 'tui-dashed-swatch';
	const addInput = document.createElement('input');
	addInput.type = 'text';
	addInput.className = 'tui-input tui-input-inline';
	addInput.placeholder = 'Add an option…';
	const enterHint = document.createElement('span');
	enterHint.className = 'tui-enter-hint';
	enterHint.textContent = '↵';

	const pushOption = () => {
		const clean = addInput.value.trim();
		if (!clean) return;
		const id = generateUniqueId(clean, curOpts.map((o) => o.id), 'opt');
		curOpts.push({ id, label: clean, color: OPTION_COLORS[curOpts.length % OPTION_COLORS.length], icon: '' });
		addInput.value = '';
		if (!inlineRename) renderRows();
		notify(true);
		if (!inlineRename) addInput.focus();
	};

	addInput.addEventListener('keydown', (ev) => {
		if (ev.key === 'Enter') {
			ev.preventDefault();
			ev.stopPropagation();
			pushOption();
		}
	});

	addRow.append(dashedSpacer, dashedBox, addInput, enterHint);

	const hint = document.createElement('div');
	hint.className = 'tht-options-hint';
	hint.textContent = 'Starred options count toward completion & streaks (if none are starred, any option counts).';

	wrap.append(lbl, listEl, addRow, hint);
	renderRows();

	return {
		el: wrap,
		flushPending: () => {
			if (addInput.value.trim()) pushOption();
		},
		getOptions: () => curOpts.map((o) => ({ ...o })),
		getPreferredIds: () => [...prefSet]
	};
}

const TYPE_META = {
	checkbox: { label: 'Checkbox', icon: 'ti-check' },
	number: { label: 'Number', icon: 'ti-hash' },
	select: { label: 'Select', icon: 'ti-select' },
	multiselect: { label: 'Multi-select', icon: 'ti-tag' },
	text: { label: 'Text', icon: 'ti-align-left' },
	quit: { label: 'Quit / Limit', icon: 'ti-circle-minus' }
};

/**
 * Open the 2-column Habit Tracker Settings modal.
 * @param {{
 *   catalog: any,
 *   initialTab?: string,
 *   ui?: any,
 *   onChangeCatalog?: (nextCatalog: any) => Promise<void> | void,
 *   onClose?: (finalCatalog: any) => Promise<void> | void
 * }} opts
 */
export function openManageHabitsModal({
	catalog: initialCatalog,
	collections = [],
	initialTab = 'active',
	ui = null,
	onCreateColorField = null,
	collectJournalHistory = null,
	onChangeCatalog,
	onOpenTracker,
	onOpenPlanner,
	onOpenReports,
	onClose
}) {
	const notifyChange = onChangeCatalog;
	let catalog = initialCatalog;
	let editingHabitId = null;
	let editingPeriodId = null;
	let editingOffId = null;
	let editingSnapshot = null;
	let pendingDeleteKey = null;

	const startEditSnapshot = () => {
		editingSnapshot = JSON.parse(JSON.stringify(catalog));
	};
	const discardEditSnapshot = async () => {
		if (editingSnapshot) {
			const prev = editingSnapshot;
			editingSnapshot = null;
			editingHabitId = null;
			editingPeriodId = null;
			editingOffId = null;
			await commitCatalog(prev, true);
		} else {
			editingHabitId = null;
			editingPeriodId = null;
			editingOffId = null;
			handle?.rerender();
		}
	};

	let draftOffName = '';
	let draftOffStart = getLocalIsoDate();
	let draftOffEnd = getLocalIsoDate();
	let draftOffScope = 'all';
	let draftOffHabitIds = [];
	let draftOffPeriodIds = [];

	const navItems = [
		{
			id: 'active',
			group: 'Tracking',
			label: 'Habits',
			icon: 'ti-checkbox',
			keywords: 'habits tracker checkbox number select multiselect text',
			badge: () => catalog.habits.filter((h) => h.active).length
		},
		{
			id: 'activities',
			group: 'Tracking',
			label: 'Activities',
			icon: 'ti-clock',
			keywords: 'activities periods day morning afternoon night tags memory',
			badge: () => (catalog.activities?.periods || []).filter((p) => p.active).length
		},
		{
			id: 'timeoff',
			group: 'Tracking',
			label: 'Time Off',
			icon: 'ti-calendar-event',
			keywords: 'vacation holiday time off pause break streak',
			badge: () => (catalog.offPeriods || []).length
		},
		{
			id: 'groups',
			group: 'Organization',
			label: 'Groups',
			icon: 'ti-folder',
			keywords: 'groups categories goals tasks',
			badge: () => catalog.groups.length
		},
		{
			id: 'archived',
			group: 'Organization',
			label: 'Archived',
			icon: 'ti-archive',
			keywords: 'archived deactivated inactive history restore reactivate delete',
			badge: () => catalog.habits.filter((h) => !h.active).length
		},
		{
			id: 'planner',
			group: 'Organization',
			label: 'Planner & Events',
			icon: 'ti-calendar-event',
			keywords: 'planner calendar events integration collection date journal tags log logs',
			badge: () => (catalog.calendarIntegration?.enabled !== false ? 'On' : 'Off')
		},
		{
			id: 'sidebar',
			group: 'Organization',
			label: 'Sidebar',
			icon: 'ti-select',
			keywords: 'sidebar shortcuts buttons navigation tracker planner calendar tasks reports',
			badge: () => {
				const prefs = catalog.sidebarShortcuts || {};
				return SIDEBAR_SHORTCUTS.filter((s) => prefs[s.id] !== false).length;
			}
		},
		{
			id: 'export',
			group: 'Organization',
			label: 'Export Data',
			icon: 'ti-download',
			keywords: 'export csv json backup download data period month range'
		}
	];

	let handle = null;
	const commitCatalog = async (next, rerender = true) => {
		pendingDeleteKey = null;
		catalog = next;
		if (typeof notifyChange === 'function') {
			await notifyChange(catalog);
		}
		if (rerender) handle?.rerender();
	};

	const createDeleteButton = (key, onConfirm, { disabled = false, disabledTitle = '' } = {}) => {
		const isConfirming = !disabled && pendingDeleteKey === key;
		return createIconButton({
			icon: 'ti-trash',
			label: isConfirming ? 'Confirm?' : '',
			variant: isConfirming ? 'danger' : 'ghost',
			disabled,
			title: disabled
				? (disabledTitle || 'Cannot delete')
				: isConfirming
					? 'Click again to delete permanently'
					: 'Delete permanently',
			onClick: () => {
				if (disabled) return;
				if (pendingDeleteKey === key) {
					onConfirm();
				} else {
					pendingDeleteKey = key;
					handle?.rerender();
				}
			}
		});
	};

	const renderActiveTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Habits',
				'Tracked daily in your Journal. Renaming keeps past entries intact.'
			)
		);

		// Top creator card for adding new habits; existing habits are edited inline below each row
		const form = document.createElement('div');
		form.className = 'tui-section-card';

		const row1 = document.createElement('div');
		row1.className = 'tui-row-wrap tht-hab-row1';

		const colorIconPicker = createColorIconPicker({
			color: OPTION_COLORS[catalog.habits.length % OPTION_COLORS.length],
			icon: 'ti-circle',
			colors: OPTION_COLORS,
			fallbackIcon: 'ti-circle',
			title: 'Habit color & icon'
		});

		const nameInput = document.createElement('input');
		nameInput.type = 'text';
		nameInput.className = 'tui-input tht-hab-name-input';
		nameInput.placeholder = 'New habit name…';
		nameInput.value = '';

		const groupSelect = createSelect({
			value: catalog.groups[0]?.id,
			options: catalog.groups.map((g) => ({ value: g.id, label: g.name, icon: g.icon })),
			title: 'Group',
			header: 'Select or create group',
			minWidth: 130,
			onCreateOption: (label) => {
				const next = addGroup(catalog, { name: label, icon: 'ti-folder' });
				const created = next.groups[next.groups.length - 1];
				commitCatalog(next, false);
				return created ? { value: created.id, label: created.name, icon: created.icon } : null;
			}
		});
		groupSelect.el.classList.add('tht-hab-select');

		const typeSelect = createSelect({
			value: 'checkbox',
			options: HABIT_TYPES.map((t) => ({ value: t, label: TYPE_META[t].label, icon: TYPE_META[t].icon })),
			title: 'Habit type',
			header: 'Select type',
			minWidth: 140,
			onChange: () => syncTypeFields()
		});
		typeSelect.el.classList.add('tht-hab-select');

		row1.append(colorIconPicker.el, nameInput, groupSelect.el, typeSelect.el);

		// Schedule row: Active days (left) + Planned time + Weekly goal
		const schedSplitCtrl = createScheduleSplitRow({
			daysOfWeek: normalizeDaysOfWeek(),
			showWeeklyTarget: true
		});
		const schedSplitRow = schedSplitCtrl.el;

		// Optional daily target & unit for Number habits
		const numGoalRow = document.createElement('div');
		numGoalRow.className = 'tui-row-wrap tht-hab-meta-row';

		const targetInput = document.createElement('input');
		targetInput.type = 'number';
		targetInput.min = '0';
		targetInput.step = '1';
		targetInput.className = 'tui-input';
		targetInput.placeholder = 'Daily goal (optional)';
		targetInput.value = '';

		const unitInput = document.createElement('input');
		unitInput.type = 'text';
		unitInput.className = 'tui-input';
		unitInput.placeholder = 'Unit (e.g. pages, min)';
		unitInput.value = '';

		numGoalRow.append(targetInput, unitInput);

		// Quit / Limit habit start date & optional milestone days (no time needed; supports Active days)
		const quitRow = document.createElement('div');
		quitRow.className = 'tui-row-wrap tht-hab-meta-row';

		const quitStartLbl = document.createElement('span');
		quitStartLbl.className = 'tht-options-label';
		quitStartLbl.textContent = 'Started:';

		const quitStartPicker = createDateTimePicker({
			value: getLocalIsoDate(),
			includeTime: false,
			allowTimeToggle: false,
			title: 'Start date'
		});

		const quitGoalInput = document.createElement('input');
		quitGoalInput.type = 'number';
		quitGoalInput.min = '0';
		quitGoalInput.step = '1';
		quitGoalInput.className = 'tui-input';
		quitGoalInput.placeholder = 'Milestone (e.g. 30 days, optional)';
		quitGoalInput.value = '';

		quitRow.append(quitStartLbl, quitStartPicker.el, quitGoalInput);

		// Per-option editor with native square color swatch in front of each option
		const optionsCtrl = createHabitOptionsEditor();
		const optionsEditor = optionsCtrl.el;

		const syncTypeFields = () => {
			const curType = typeSelect.getValue();
			const needsOpts = curType === 'select' || curType === 'multiselect';
			optionsEditor.style.display = needsOpts ? '' : 'none';
			numGoalRow.style.display = curType === 'number' ? '' : 'none';
			quitRow.style.display = curType === 'quit' ? '' : 'none';
		};
		syncTypeFields();

		const submitHabit = () => {
			const cleanName = nameInput.value.trim();
			if (!cleanName) {
				nameInput.focus();
				return;
			}
			optionsCtrl.flushPending();

			const cleanOpts = optionsCtrl.getOptions()
				.map((o) => ({ id: o.id, label: String(o.label || '').trim(), color: o.color, icon: o.icon || '' }))
				.filter((o) => o.label.length > 0);

			const resolvedType = typeSelect.getValue();
			const payload = {
				name: cleanName,
				icon: colorIconPicker.getIcon() || 'ti-circle',
				color: colorIconPicker.getColor(),
				groupId: groupSelect.getValue(),
				type: resolvedType,
				daysOfWeek: schedSplitCtrl.getDays(),
				weeklyTarget: schedSplitCtrl.getWeeklyTarget(),
				startTime: schedSplitCtrl.getStartTime(),
				endTime: schedSplitCtrl.getEndTime(),
				options: cleanOpts,
				preferredOptionIds: optionsCtrl.getPreferredIds()
			};
			if (resolvedType === 'number') {
				const parsedTarget = Number(targetInput.value);
				payload.target = Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : 0;
				payload.unit = unitInput.value.trim();
			} else if (resolvedType === 'quit') {
				const parsedDate = new Date(quitStartPicker.getValue());
				payload.quitStartedAt = !Number.isNaN(parsedDate.getTime()) ? getLocalIsoDate(parsedDate) : getLocalIsoDate();
				const parsedGoalDays = Number(quitGoalInput.value);
				payload.target = Number.isFinite(parsedGoalDays) && parsedGoalDays > 0 ? parsedGoalDays : 0;
			}

			commitCatalog(addHabit(catalog, payload));
		};

		const saveBtn = createIconButton({
			icon: 'ti-plus',
			label: 'Add Habit',
			variant: 'primary',
			title: 'Add habit',
			onClick: submitHabit
		});
		nameInput.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') { ev.preventDefault(); submitHabit(); }
		});

		const formFoot = document.createElement('div');
		formFoot.className = 'tht-hab-form-foot';

		const formActions = document.createElement('div');
		formActions.className = 'tht-hab-form-actions';
		formActions.appendChild(saveBtn);
		formFoot.append(formActions);

		form.append(row1, schedSplitRow, numGoalRow, quitRow, optionsEditor, formFoot);
		pane.appendChild(form);

		const list = document.createElement('div');
		list.className = 'tui-list';

		for (const group of catalog.groups) {
			const groupHabits = catalog.habits
				.filter((h) => h.active && h.groupId === group.id)
				.sort((a, b) => a.order - b.order);
			if (groupHabits.length === 0) continue;

			const gTitle = document.createElement('div');
			gTitle.className = 'tui-field-label';
			gTitle.style.marginTop = '8px';
			gTitle.style.marginBottom = '2px';
			gTitle.style.display = 'flex';
			gTitle.style.alignItems = 'center';
			gTitle.style.gap = '6px';
			gTitle.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(group.icon)}</span><span>${escapeHtml(group.name)}</span>`;
			list.appendChild(gTitle);

			const gList = document.createElement('div');
			gList.className = 'tui-native-list';
			const itemEls = [];

			for (let i = 0; i < groupHabits.length; i++) {
				const h = groupHabits[i];
				const item = document.createElement('div');
				item.className = 'tui-native-row';

				const grip = createDragHandle('Drag to reorder habit');

				const rowCi = createColorIconPicker({
					color: h.color || 'blue',
					icon: h.icon,
					colors: OPTION_COLORS,
					fallbackIcon: 'ti-circle',
					title: 'Change color & icon',
					onChange: ({ color: nextColor, icon: nextIcon }) => {
						h.color = nextColor;
						h.icon = nextIcon;
						commitCatalog(updateHabit(catalog, h.id, { color: nextColor, icon: nextIcon }), false);
					}
				});

				const rowNameIn = createInlineRenameInput({
					getValue: () => h.name,
					onCommit: (trimmed) => {
						h.name = trimmed;
						commitCatalog(updateHabit(catalog, h.id, { name: trimmed }), false);
					}
				});

				const rowTail = document.createElement('div');
				rowTail.className = 'tht-habit-row-tail';

				const metaWrap = document.createElement('div');
				metaWrap.className = 'tht-habit-row-meta';
				const typeLbl = TYPE_META[h.type]?.label || h.type;
				const schedLbl = formatScheduleLabel(h.daysOfWeek, h.weeklyTarget);
				const timeLbl = formatHabitTimeRange(h);
				const goalLbl = h.type === 'number' && h.target > 0
					? `${h.target}${h.unit ? ` ${h.unit}` : ''}/day`
					: (h.type === 'quit' && h.target > 0 ? `${h.target}d milestone` : '');
				metaWrap.innerHTML = `
					<span class="tht-type-chip">${escapeHtml(typeLbl)}</span>
					<span class="tht-type-chip tht-sched-chip">${escapeHtml(schedLbl)}</span>
					${timeLbl ? `<span class="tht-type-chip">${escapeHtml(timeLbl)}</span>` : ''}
					${goalLbl ? `<span class="tht-type-chip">${escapeHtml(goalLbl)}</span>` : ''}
				`;

				const acts = document.createElement('div');
				acts.className = 'tui-native-row-actions tht-habit-row-actions';
				const isEditingHabit = editingHabitId === h.id;
				item.classList.toggle('is-editing', isEditingHabit);

				acts.append(
					createIconButton({
						icon: isEditingHabit ? 'ti-chevron-up' : 'ti-pencil',
						variant: 'ghost',
						title: isEditingHabit ? 'Collapse editor' : 'Edit habit details',
						onClick: () => {
							if (isEditingHabit) {
								editingHabitId = null;
								editingSnapshot = null;
							} else {
								startEditSnapshot();
								editingHabitId = h.id;
								editingPeriodId = null;
								editingOffId = null;
							}
							handle?.rerender();
						}
					}),
					createIconButton({
						icon: 'ti-archive',
						variant: 'ghost',
						title: 'Archive habit (preserves history)',
						onClick: () => {
							if (editingHabitId === h.id) {
								editingHabitId = null;
								editingSnapshot = null;
							}
							commitCatalog(setHabitActive(catalog, h.id, false));
						}
					})
				);

				rowTail.append(metaWrap, acts);
				item.append(grip, rowCi.el, rowNameIn, rowTail);
				gList.appendChild(item);
				itemEls.push(item);

				if (isEditingHabit) {
					const editBox = document.createElement('div');
					editBox.className = 'tht-off-edit tht-hab-edit-box';

					const eMetaRow = document.createElement('div');
					eMetaRow.className = 'tui-row-wrap tht-hab-meta-row tht-edit-top-row';

					const eGroupSelect = createSelect({
						value: h.groupId,
						options: catalog.groups.map((g) => ({ value: g.id, label: g.name, icon: g.icon })),
						title: 'Group',
						header: 'Select group',
						minWidth: 130,
						onChange: (nextGroupId) => commitCatalog(updateHabit(catalog, h.id, { groupId: nextGroupId }))
					});

					eMetaRow.appendChild(eGroupSelect.el);
					editBox.appendChild(eMetaRow);

					let eApplyCtrl = null;
					const eSchedSplitCtrl = createScheduleSplitRow({
						daysOfWeek: h.daysOfWeek,
						weeklyTarget: h.weeklyTarget || null,
						showWeeklyTarget: true,
						startTime: h.startTime || '',
						endTime: h.endTime || '',
						onDaysChange: (nextDays) => {
							commitCatalog(updateHabit(catalog, h.id, {
								daysOfWeek: nextDays,
								effectiveFrom: eApplyCtrl?.getEffectiveFrom() ?? null
							}), false);
						},
						onWeeklyTargetChange: (nextWeeklyTarget) => {
							commitCatalog(updateHabit(catalog, h.id, {
								weeklyTarget: nextWeeklyTarget
							}), false);
						},
						onTimeChange: ({ startTime: nextStart, endTime: nextEnd }) => {
							commitCatalog(updateHabit(catalog, h.id, {
								startTime: nextStart,
								endTime: nextEnd,
								effectiveFrom: eApplyCtrl?.getEffectiveFrom() ?? null
							}), false);
						}
					});
					editBox.appendChild(eSchedSplitCtrl.el);

					if (h.type === 'number') {
						const eNumRow = document.createElement('div');
						eNumRow.className = 'tui-row-wrap tht-hab-meta-row';
						const eTarget = document.createElement('input');
						eTarget.type = 'number';
						eTarget.min = '0';
						eTarget.className = 'tui-input tht-edit-goal-in';
						eTarget.placeholder = 'Daily goal';
						eTarget.value = h.target ? String(h.target) : '';
						const eUnit = document.createElement('input');
						eUnit.type = 'text';
						eUnit.className = 'tui-input tht-edit-unit-in';
						eUnit.placeholder = 'Unit (e.g. pages, min)';
						eUnit.value = h.unit || '';
						const saveNum = () => {
							const tNum = Number(eTarget.value);
							commitCatalog(updateHabit(catalog, h.id, {
								target: Number.isFinite(tNum) && tNum > 0 ? tNum : 0,
								unit: eUnit.value.trim()
							}), false);
						};
						eTarget.addEventListener('blur', saveNum);
						eUnit.addEventListener('blur', saveNum);
						eNumRow.append(eTarget, eUnit);
						editBox.appendChild(eNumRow);
					} else if (h.type === 'quit') {
						const eQuitRow = document.createElement('div');
						eQuitRow.className = 'tui-row-wrap tht-hab-meta-row';
						const eQuitLbl = document.createElement('span');
						eQuitLbl.className = 'tht-options-label';
						eQuitLbl.textContent = 'Started:';
						const eQuitStart = createDateTimePicker({
							value: h.quitStartedAt || getLocalIsoDate(),
							includeTime: false,
							allowTimeToggle: false,
							title: 'Start date',
							onChange: (iso) => {
								const d = new Date(iso);
								if (!Number.isNaN(d.getTime())) {
									commitCatalog(updateHabit(catalog, h.id, { quitStartedAt: getLocalIsoDate(d) }), false);
								}
							}
						});
						const eQuitGoal = document.createElement('input');
						eQuitGoal.type = 'number';
						eQuitGoal.min = '0';
						eQuitGoal.className = 'tui-input tht-edit-goal-in';
						eQuitGoal.placeholder = 'Milestone (days, optional)';
						eQuitGoal.value = h.target ? String(h.target) : '';
						eQuitGoal.addEventListener('blur', () => {
							const dNum = Number(eQuitGoal.value);
							commitCatalog(updateHabit(catalog, h.id, {
								target: Number.isFinite(dNum) && dNum > 0 ? dNum : 0
							}), false);
						});
						eQuitRow.append(eQuitLbl, eQuitStart.el, eQuitGoal);
						editBox.appendChild(eQuitRow);
					} else if (h.type === 'select' || h.type === 'multiselect') {
						const eOptsCtrl = createHabitOptionsEditor({
							initialOptions: h.options,
							initialPreferredIds: h.preferredOptionIds,
							inlineRename: true,
							removeIcon: 'ti-trash',
							fallbackIcon: 'ti-tag',
							extraClass: 'tht-edit-options-sec',
							onChange: ({ options, preferredOptionIds, structural }) => {
								commitCatalog(updateHabit(catalog, h.id, { options, preferredOptionIds }), structural);
							}
						});
						editBox.appendChild(eOptsCtrl.el);
					}

					eApplyCtrl = createScheduleApplyControl(h, (eff) => {
						commitCatalog(updateHabit(catalog, h.id, { removeScheduleFrom: eff }));
					});
					editBox.appendChild(createEditFooter({
						applyControl: eApplyCtrl,
						onDiscard: () => discardEditSnapshot(),
						onFinish: () => {
							editingHabitId = null;
							editingSnapshot = null;
							handle?.rerender();
						}
					}));
					if (eApplyCtrl.historyEl) editBox.appendChild(eApplyCtrl.historyEl);

					gList.appendChild(editBox);
				}
			}

			makeSortableList(gList, {
				items: itemEls,
				onReorder: (from, to) => commitCatalog(moveHabitInGroup(catalog, group.id, from, to))
			});
			list.appendChild(gList);
		}

		pane.appendChild(list);
	};

	const renderActivitiesTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Activities',
				'Time-of-day periods and shared activity tags.'
			)
		);

		pane.appendChild(
			createToggleRow({
				title: 'Daily memory',
				description: 'Show a Memory note at the bottom of Activities.',
				checked: catalog.activities?.showMemory !== false,
				onChange: (v) => commitCatalog(setActivitiesShowMemory(catalog, v), false)
			})
		);

		const periods = catalog.activities?.periods || [];
		const tags = catalog.activities?.tags || [];

		// Periods of the day
		const pHeading = document.createElement('div');
		pHeading.className = 'tui-field-label';
		pHeading.textContent = 'Periods of the day';
		pane.appendChild(pHeading);

		const pForm = document.createElement('div');
		pForm.className = 'tui-section-card';
		const pRow = document.createElement('div');
		pRow.className = 'tui-row-wrap tht-hab-row1';

		const pColorIconPicker = createColorIconPicker({
			color: OPTION_COLORS[periods.length % OPTION_COLORS.length],
			icon: 'ti-clock',
			colors: OPTION_COLORS,
			fallbackIcon: 'ti-clock',
			title: 'Period color & icon'
		});

		const pName = document.createElement('input');
		pName.type = 'text';
		pName.className = 'tui-input tht-hab-name-input';
		pName.placeholder = 'New period name…';

		const pSchedCtrl = createScheduleSplitRow({ daysOfWeek: ALL_DAYS_OF_WEEK });
		const pSchedSplit = pSchedCtrl.el;

		const submitPeriod = () => {
			const clean = pName.value.trim();
			if (!clean) { pName.focus(); return; }
			commitCatalog(addActivityPeriod(catalog, {
				name: clean,
				icon: pColorIconPicker.getIcon() || 'ti-clock',
				color: pColorIconPicker.getColor(),
				daysOfWeek: pSchedCtrl.getDays(),
				startTime: pSchedCtrl.getStartTime(),
				endTime: pSchedCtrl.getEndTime()
			}));
		};
		pName.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') { ev.preventDefault(); submitPeriod(); }
		});

		pRow.append(pColorIconPicker.el, pName);

		const pFoot = document.createElement('div');
		pFoot.className = 'tht-hab-form-foot';
		const pFootActions = document.createElement('div');
		pFootActions.className = 'tht-hab-form-actions';
		pFootActions.appendChild(
			createIconButton({ icon: 'ti-plus', label: 'Add Period', variant: 'primary', title: 'Add period', onClick: submitPeriod })
		);
		pFoot.append(pFootActions);

		pForm.append(pRow, pSchedSplit, pFoot);
		pane.appendChild(pForm);

		const pList = document.createElement('div');
		pList.className = 'tui-native-list';
		pList.style.marginBottom = '20px';

		const activePeriods = periods.filter((p) => p.active).sort((a, b) => a.order - b.order);
		const archivedPeriods = periods.filter((p) => !p.active);

		const activePeriodEls = [];
		for (let i = 0; i < activePeriods.length; i++) {
			const p = activePeriods[i];
			const item = document.createElement('div');
			item.className = 'tui-native-row';

			const grip = createDragHandle('Drag to reorder period');

			const icPicker = createColorIconPicker({
				color: p.color,
				icon: p.icon,
				colors: OPTION_COLORS,
				fallbackIcon: 'ti-clock',
				title: 'Change period color & icon',
				onChange: ({ color: nextColor, icon: nextIcon }) => {
					p.color = nextColor;
					p.icon = nextIcon;
					commitCatalog(updateActivityPeriod(catalog, p.id, { color: nextColor, icon: nextIcon }), false);
				}
			});

			const nm = createInlineRenameInput({
				getValue: () => p.name,
				onCommit: (trimmed) => {
					p.name = trimmed;
					commitCatalog(updateActivityPeriod(catalog, p.id, { name: trimmed }), false);
				}
			});

			const rowTail = document.createElement('div');
			rowTail.className = 'tht-habit-row-tail';
			const metaWrap = document.createElement('div');
			metaWrap.className = 'tht-habit-row-meta';
			const schedLbl = formatScheduleLabel(p.daysOfWeek);
			const timeLbl = formatHabitTimeRange(p);
			metaWrap.innerHTML = `<span class="tht-type-chip tht-sched-chip">${escapeHtml(schedLbl)}</span>${timeLbl ? `<span class="tht-type-chip">${escapeHtml(timeLbl)}</span>` : ''}`;

			const acts = document.createElement('div');
			acts.className = 'tui-native-row-actions tht-habit-row-actions';
			const isEditingPeriod = editingPeriodId === p.id;
			item.classList.toggle('is-editing', isEditingPeriod);
			acts.append(
				createIconButton({
					icon: isEditingPeriod ? 'ti-chevron-up' : 'ti-pencil',
					variant: 'ghost',
					title: isEditingPeriod ? 'Collapse editor' : 'Edit days & time',
					onClick: () => {
						if (isEditingPeriod) {
							editingPeriodId = null;
							editingSnapshot = null;
						} else {
							startEditSnapshot();
							editingPeriodId = p.id;
							editingHabitId = null;
							editingOffId = null;
						}
						handle?.rerender();
					}
				}),
				createIconButton({ icon: 'ti-archive', variant: 'ghost', title: 'Archive period', onClick: () => commitCatalog(setActivityPeriodActive(catalog, p.id, false)) })
			);

			rowTail.append(metaWrap, acts);
			item.append(grip, icPicker.el, nm, rowTail);
			pList.appendChild(item);
			activePeriodEls.push(item);

			if (isEditingPeriod) {
				const editBox = document.createElement('div');
				editBox.className = 'tht-off-edit tht-hab-edit-box';

				let pApplyCtrl = null;
				const pSchedCtrl = createScheduleSplitRow({
					daysOfWeek: p.daysOfWeek,
					startTime: p.startTime || '',
					endTime: p.endTime || '',
					onDaysChange: (nextDays) => {
						commitCatalog(updateActivityPeriod(catalog, p.id, {
							daysOfWeek: nextDays,
							effectiveFrom: pApplyCtrl?.getEffectiveFrom() ?? null
						}), false);
					},
					onTimeChange: ({ startTime: nextStart, endTime: nextEnd }) => {
						commitCatalog(updateActivityPeriod(catalog, p.id, {
							startTime: nextStart,
							endTime: nextEnd,
							effectiveFrom: pApplyCtrl?.getEffectiveFrom() ?? null
						}), false);
					}
				});

				pApplyCtrl = createScheduleApplyControl(p, (eff) => {
					commitCatalog(updateActivityPeriod(catalog, p.id, { removeScheduleFrom: eff }));
				});

				const pFooterRow = createEditFooter({
					applyControl: pApplyCtrl,
					onDiscard: () => discardEditSnapshot(),
					onFinish: () => {
						editingPeriodId = null;
						editingSnapshot = null;
						handle?.rerender();
					}
				});

				editBox.append(pSchedCtrl.el, pFooterRow);
				if (pApplyCtrl.historyEl) editBox.appendChild(pApplyCtrl.historyEl);
				pList.appendChild(editBox);
			}
		}
		makeSortableList(pList, {
			items: activePeriodEls,
			onReorder: (from, to) => commitCatalog(moveActivityPeriod(catalog, from, to))
		});

		for (const p of archivedPeriods) {
			const item = document.createElement('div');
			item.className = 'tui-list-item';
			const main = document.createElement('div');
			main.className = 'tht-list-item-main';
			main.innerHTML = `<span class="tht-period-icon" data-color="${escapeHtml(p.color || 'blue')}">${renderIconHtml(p.icon)}</span><span class="tht-list-item-name">${escapeHtml(p.name)}</span><span class="tht-type-chip">archived</span>`;
			const acts = document.createElement('div');
			acts.className = 'tht-list-actions';
			acts.append(
				createIconButton({ iconHtml: RESTORE_SVG, variant: 'ghost', title: 'Reactivate period', onClick: () => commitCatalog(setActivityPeriodActive(catalog, p.id, true)) }),
				createDeleteButton(`period:${p.id}`, () => commitCatalog(deleteActivityPeriod(catalog, p.id)))
			);
			item.append(main, acts);
			pList.appendChild(item);
		}
		pane.appendChild(pList);

		// Shared Activity Tags
		const tHeading = document.createElement('div');
		tHeading.className = 'tui-field-label';
		tHeading.textContent = 'Shared Activity Tags';
		pane.appendChild(tHeading);

		const tForm = document.createElement('div');
		tForm.className = 'tui-section-card';
		const tRow = document.createElement('div');
		tRow.className = 'tui-row';

		const tColorPicker = createColorIconPicker({
			color: OPTION_COLORS[tags.length % OPTION_COLORS.length],
			icon: 'ti-tag',
			colors: OPTION_COLORS,
			fallbackIcon: 'ti-tag',
			title: 'Tag color & icon'
		});

		const tLabel = document.createElement('input');
		tLabel.type = 'text';
		tLabel.className = 'tui-input';
		tLabel.placeholder = 'New tag…';

		const submitTag = () => {
			const clean = tLabel.value.trim();
			if (!clean) { tLabel.focus(); return; }
			const { catalog: next, tag } = addActivityTag(catalog, clean, tColorPicker.getColor());
			const nextWithIcon = tag ? updateActivityTag(next, tag.id, { icon: tColorPicker.getIcon() }) : next;
			commitCatalog(nextWithIcon);
		};
		tLabel.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') { ev.preventDefault(); submitTag(); }
		});

		tRow.append(
			tColorPicker.el,
			tLabel,
			createIconButton({ icon: 'ti-plus', label: 'Add Tag', variant: 'primary', title: 'Add tag', onClick: submitTag })
		);
		tForm.appendChild(tRow);
		pane.appendChild(tForm);

		const tagSearch = document.createElement('input');
		tagSearch.type = 'search';
		tagSearch.className = 'tui-input';
		tagSearch.placeholder = 'Search activities…';
		tagSearch.setAttribute('aria-label', 'Search activities');
		tagSearch.style.margin = '0 0 8px';
		pane.appendChild(tagSearch);

		const tList = document.createElement('div');
		tList.className = 'tui-native-list';
		const tagItems = [];
		const sortedTags = [...tags].sort((a, b) => a.label.localeCompare(b.label, undefined, {
			sensitivity: 'base',
			numeric: true
		}));
		for (const tag of sortedTags) {
			const item = document.createElement('div');
			item.className = 'tui-native-row';

			const colPicker = createColorIconPicker({
				color: tag.color,
				icon: tag.icon || 'ti-tag',
				colors: OPTION_COLORS,
				fallbackIcon: 'ti-tag',
				title: 'Change tag color & icon',
				onChange: ({ color: nextColor, icon: nextIcon }) => {
					tag.color = nextColor;
					tag.icon = nextIcon;
					commitCatalog(updateActivityTag(catalog, tag.id, { color: nextColor, icon: nextIcon }), false);
				}
			});

			const lblIn = createInlineRenameInput({
				getValue: () => tag.label,
				onCommit: (trimmed) => {
					tag.label = trimmed;
					commitCatalog(updateActivityTag(catalog, tag.id, { label: trimmed }));
				}
			});

			const acts = document.createElement('div');
			acts.className = 'tui-native-row-actions';
			const isArchived = tag.active === false;
			acts.append(
				createIconButton({
					icon: isArchived ? '' : 'ti-archive',
					iconHtml: isArchived ? RESTORE_SVG : '',
					variant: 'ghost',
					title: isArchived ? 'Reactivate tag' : 'Archive tag',
					onClick: () => commitCatalog(updateActivityTag(catalog, tag.id, { active: isArchived }))
				})
			);
			if (isArchived) {
				acts.appendChild(
					createDeleteButton(`tag:${tag.id}`, () => commitCatalog(deleteActivityTag(catalog, tag.id)))
				);
			}

			item.append(colPicker.el, lblIn, acts);
			tList.appendChild(item);
			tagItems.push({ tag, item });
		}
		const normalizeSearch = (value) => value
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLocaleLowerCase();
		tagSearch.addEventListener('input', () => {
			const query = normalizeSearch(tagSearch.value.trim());
			for (const { tag, item } of tagItems) {
				item.style.display = normalizeSearch(tag.label).includes(query) ? '' : 'none';
			}
		});
		pane.appendChild(tList);
	};

	const renderGroupsTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Groups',
				'Collapsible groups in Tracker. Deleting a group moves its habits to the first group.'
			)
		);

		const form = document.createElement('div');
		form.className = 'tui-section-card';
		const row = document.createElement('div');
		row.className = 'tui-row';

		const iconPicker = createColorIconPicker({
			icon: 'ti-folder',
			showColor: false,
			fallbackIcon: 'ti-folder',
			title: 'Group icon'
		});

		const nameIn = document.createElement('input');
		nameIn.type = 'text';
		nameIn.className = 'tui-input';
		nameIn.placeholder = 'New group name…';

		const submitGroup = () => {
			const name = nameIn.value.trim();
			if (!name) { nameIn.focus(); return; }
			commitCatalog(addGroup(catalog, { name, icon: iconPicker.getIcon() || 'ti-folder' }));
		};
		nameIn.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') { ev.preventDefault(); submitGroup(); }
		});

		row.append(
			iconPicker.el,
			nameIn,
			createIconButton({ icon: 'ti-plus', variant: 'primary', title: 'Add group', onClick: submitGroup })
		);
		form.appendChild(row);
		pane.appendChild(form);

		const list = document.createElement('div');
		list.className = 'tui-native-list';
		const groupEls = [];
		for (let i = 0; i < catalog.groups.length; i++) {
			const g = catalog.groups[i];
			const item = document.createElement('div');
			item.className = 'tui-native-row';

			const grip = createDragHandle('Drag to reorder group');

			const gIconPicker = createColorIconPicker({
				icon: g.icon,
				showColor: false,
				fallbackIcon: 'ti-folder',
				title: 'Change group icon',
				onChange: ({ icon: nextIcon }) => commitCatalog(updateGroup(catalog, g.id, { icon: nextIcon }), false)
			});

			const gName = createInlineRenameInput({
				getValue: () => g.name,
				onCommit: (trimmed) => {
					g.name = trimmed;
					commitCatalog(updateGroup(catalog, g.id, { name: trimmed }), false);
				}
			});

			const acts = document.createElement('div');
			acts.className = 'tui-native-row-actions';
			acts.append(
				createDeleteButton(
					`group:${g.id}`,
					() => commitCatalog(deleteGroup(catalog, g.id)),
					{ disabled: catalog.groups.length <= 1, disabledTitle: 'At least one group is required' }
				)
			);

			item.append(grip, gIconPicker.el, gName, acts);
			list.appendChild(item);
			groupEls.push(item);
		}
		makeSortableList(list, {
			items: groupEls,
			onReorder: (from, to) => commitCatalog(moveGroup(catalog, from, to))
		});
		pane.appendChild(list);
	};

	const renderArchivedTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Archived Habits',
				'Hidden on new days; past entries remain visible.'
			)
		);

		const archived = catalog.habits.filter((h) => !h.active);
		if (archived.length === 0) {
			pane.appendChild(createEmptyHint('No archived habits yet.'));
			return;
		}

		const list = document.createElement('div');
		list.className = 'tui-list';

		for (const h of archived) {
			const item = document.createElement('div');
			item.className = 'tui-list-item';

			const group = catalog.groups.find((g) => g.id === h.groupId);
			const meta = [TYPE_META[h.type]?.label || h.type, group?.name, h.archivedAt ? `archived ${h.archivedAt}` : null]
				.filter(Boolean)
				.join(' · ');

			const main = document.createElement('div');
			main.className = 'tht-list-item-main';
			main.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(h.icon)}</span><span class="tht-list-item-name">${escapeHtml(h.name)}</span><span class="tht-type-chip">${escapeHtml(meta)}</span>`;

			const acts = document.createElement('div');
			acts.className = 'tht-list-actions';
			acts.append(
				createIconButton({ iconHtml: RESTORE_SVG, variant: 'ghost', title: 'Reactivate habit', onClick: () => commitCatalog(setHabitActive(catalog, h.id, true)) }),
				createDeleteButton(`habit:${h.id}`, () => commitCatalog(deleteHabit(catalog, h.id)))
			);

			item.append(main, acts);
			list.appendChild(item);
		}
		pane.appendChild(list);
	};

	const renderHabitScopePicker = (selectedHabitIds, onHabitChange, selectedPeriodIds = [], onPeriodChange = null) => {
		const wrap = document.createElement('div');
		wrap.className = 'tht-off-habits-wrap';
		const activeHabits = catalog.habits.filter((h) => h.active).sort((a, b) => a.order - b.order);
		const activePeriods = (catalog.activities?.periods || []).filter((p) => p.active).sort((a, b) => a.order - b.order);
		if (activeHabits.length === 0 && activePeriods.length === 0) {
			wrap.appendChild(createEmptyHint('No active habits or periods available.'));
			return wrap;
		}
		for (const h of activeHabits) {
			const chip = document.createElement('button');
			chip.type = 'button';
			chip.className = 'tht-off-habit-chip';
			chip.dataset.color = h.color || 'blue';
			if (selectedHabitIds.includes(h.id)) chip.classList.add('is-selected');
			chip.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(h.icon)}</span><span>${escapeHtml(h.name)}</span>`;
			chip.addEventListener('click', (ev) => {
				ev.preventDefault();
				const next = selectedHabitIds.includes(h.id)
					? selectedHabitIds.filter((id) => id !== h.id)
					: [...selectedHabitIds, h.id];
				onHabitChange(next);
			});
			wrap.appendChild(chip);
		}
		if (typeof onPeriodChange === 'function') {
			for (const p of activePeriods) {
				const chip = document.createElement('button');
				chip.type = 'button';
				chip.className = 'tht-off-habit-chip';
				chip.dataset.color = p.color || 'blue';
				if (selectedPeriodIds.includes(p.id)) chip.classList.add('is-selected');
				chip.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(p.icon)}</span><span>${escapeHtml(p.name)}</span>`;
				chip.addEventListener('click', (ev) => {
					ev.preventDefault();
					const next = selectedPeriodIds.includes(p.id)
						? selectedPeriodIds.filter((id) => id !== p.id)
						: [...selectedPeriodIds, p.id];
					onPeriodChange(next);
				});
				wrap.appendChild(chip);
			}
		}
		return wrap;
	};

	const renderTimeOffTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Time Off & Holidays',
				'Scheduled habits pause during these dates without breaking streaks.'
			)
		);

		const form = document.createElement('div');
		form.className = 'tui-section-card';

		const row1 = document.createElement('div');
		row1.className = 'tht-off-row';

		const nameInput = document.createElement('input');
		nameInput.type = 'text';
		nameInput.className = 'tui-input';
		nameInput.placeholder = 'Vacation or holiday name…';
		nameInput.value = draftOffName;
		nameInput.addEventListener('input', () => { draftOffName = nameInput.value; });

		const scopeSel = createSelect({
			value: draftOffScope,
			options: [
				{ value: 'all', label: 'All habits & periods' },
				{ value: 'selected', label: 'Selected items' }
			],
			onChange: (val) => {
				draftOffScope = val;
				handle?.rerender();
			}
		});

		row1.append(nameInput, scopeSel.el);

		const row2 = document.createElement('div');
		row2.className = 'tht-off-row';

		const rangePicker = createDateTimePicker({
			value: draftOffStart,
			endValue: draftOffEnd && draftOffEnd !== draftOffStart ? draftOffEnd : null,
			allowRange: true,
			allowTimeToggle: false,
			includeTime: false,
			title: 'Period dates',
			onChange: (iso, range) => {
				const startDt = range?.start ? new Date(range.start) : (iso ? new Date(iso) : null);
				if (startDt && !Number.isNaN(startDt.getTime())) {
					draftOffStart = getLocalIsoDate(startDt);
				}
				const endDt = range?.end ? new Date(range.end) : null;
				draftOffEnd = endDt && !Number.isNaN(endDt.getTime()) ? getLocalIsoDate(endDt) : draftOffStart;
			}
		});

		const addBtn = createButton({
			label: 'Add Period',
			icon: 'ti-plus',
			variant: 'primary',
			onClick: () => {
				const startDate = draftOffStart || getLocalIsoDate();
				const endDate = draftOffEnd || startDate;
				const next = addOffPeriod(catalog, {
					name: draftOffName.trim() || 'Time Off',
					startDate,
					endDate,
					scope: draftOffScope,
					habitIds: draftOffScope === 'selected' ? draftOffHabitIds : [],
					periodIds: draftOffScope === 'selected' ? draftOffPeriodIds : []
				});
				draftOffName = '';
				draftOffHabitIds = [];
				draftOffPeriodIds = [];
				draftOffScope = 'all';
				commitCatalog(next);
			}
		});

		row2.append(rangePicker.el, addBtn);
		form.append(row1, row2);

		if (draftOffScope === 'selected') {
			form.appendChild(renderHabitScopePicker(
				draftOffHabitIds,
				(nextIds) => {
					draftOffHabitIds = nextIds;
					handle?.rerender();
				},
				draftOffPeriodIds,
				(nextPids) => {
					draftOffPeriodIds = nextPids;
					handle?.rerender();
				}
			));
		}

		pane.appendChild(form);

		const periods = catalog.offPeriods || [];
		if (periods.length === 0) {
			pane.appendChild(createEmptyHint('No vacations or holidays configured.'));
			return;
		}

		const list = document.createElement('div');
		list.className = 'tui-list';

		for (const p of periods) {
			const wrap = document.createElement('div');
			wrap.className = 'tht-off-item-wrap';

			const item = document.createElement('div');
			item.className = 'tui-list-item';

			const main = document.createElement('div');
			main.className = 'tht-list-item-main';

			const ic = document.createElement('span');
			ic.className = 'tht-habit-icon';
			ic.innerHTML = renderIconHtml('ti-calendar-event');

			const nameInp = createInlineRenameInput({
				getValue: () => p.name,
				onCommit: (nextName) => commitCatalog(updateOffPeriod(catalog, p.id, { name: nextName }))
			});

			const dateText = p.startDate === p.endDate ? p.startDate : `${p.startDate} → ${p.endDate}`;
			const hCount = (p.habitIds || []).length;
			const pCount = (p.periodIds || []).length;
			const scopeText = p.scope === 'selected'
				? `${hCount} habit${hCount === 1 ? '' : 's'}${pCount > 0 ? `, ${pCount} period${pCount === 1 ? '' : 's'}` : ''}`
				: 'All habits & periods';
			const meta = document.createElement('span');
			meta.className = 'tht-type-chip';
			meta.textContent = `${dateText} · ${scopeText}`;

			main.append(ic, nameInp, meta);

			const acts = document.createElement('div');
			acts.className = 'tht-list-actions';
			const isEditing = editingOffId === p.id;
			item.classList.toggle('is-editing', isEditing);
			acts.append(
				createIconButton({
					icon: isEditing ? 'ti-chevron-up' : 'ti-pencil',
					variant: 'ghost',
					title: isEditing ? 'Collapse editor' : 'Edit period',
					onClick: () => {
						if (isEditing) {
							editingOffId = null;
							editingSnapshot = null;
						} else {
							startEditSnapshot();
							editingOffId = p.id;
							editingHabitId = null;
							editingPeriodId = null;
						}
						handle?.rerender();
					}
				}),
				createDeleteButton(`off:${p.id}`, () => {
					if (editingOffId === p.id) {
						editingOffId = null;
						editingSnapshot = null;
					}
					commitCatalog(deleteOffPeriod(catalog, p.id));
				})
			);

			item.append(main, acts);
			wrap.appendChild(item);

			if (isEditing) {
				const editBox = document.createElement('div');
				editBox.className = 'tht-off-edit tht-hab-edit-box';
				const eRow = document.createElement('div');
				eRow.className = 'tht-off-row';
				const eRange = createDateTimePicker({
					value: p.startDate,
					endValue: p.endDate && p.endDate !== p.startDate ? p.endDate : null,
					allowRange: true,
					allowTimeToggle: false,
					includeTime: false,
					title: 'Period dates',
					onChange: (iso, range) => {
						const startDt = range?.start ? new Date(range.start) : (iso ? new Date(iso) : null);
						const nextStart = startDt && !Number.isNaN(startDt.getTime()) ? getLocalIsoDate(startDt) : p.startDate;
						const endDt = range?.end ? new Date(range.end) : null;
						const nextEnd = endDt && !Number.isNaN(endDt.getTime()) ? getLocalIsoDate(endDt) : nextStart;
						p.startDate = nextStart;
						p.endDate = nextEnd;
						const nextDateText = nextStart === nextEnd ? nextStart : `${nextStart} → ${nextEnd}`;
						meta.textContent = `${nextDateText} · ${scopeText}`;
						commitCatalog(updateOffPeriod(catalog, p.id, { startDate: nextStart, endDate: nextEnd }), false);
					}
				});
				const eScope = createSelect({
					value: p.scope || 'all',
					options: [
						{ value: 'all', label: 'All habits & periods' },
						{ value: 'selected', label: 'Selected items' }
					],
					onChange: (val) => commitCatalog(updateOffPeriod(catalog, p.id, { scope: val }))
				});
				eRow.append(eRange.el, eScope.el);
				editBox.appendChild(eRow);

				if (p.scope === 'selected') {
					editBox.appendChild(renderHabitScopePicker(
						p.habitIds || [],
						(nextIds) => commitCatalog(updateOffPeriod(catalog, p.id, { habitIds: nextIds })),
						p.periodIds || [],
						(nextPids) => commitCatalog(updateOffPeriod(catalog, p.id, { periodIds: nextPids }))
					));
				}

				editBox.appendChild(createEditFooter({
					onDiscard: () => discardEditSnapshot(),
					onFinish: () => {
						editingOffId = null;
						editingSnapshot = null;
						handle?.rerender();
					}
				}));

				wrap.appendChild(editBox);
			}

			list.appendChild(wrap);
		}
		pane.appendChild(list);
	};

	const renderPlannerTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Planner & Events',
				'Connect one or more Thymer collections with a date property (such as Calendar, Classes, or Deadlines) to centralize everything in your Planner.'
			)
		);

		const cfg = catalog.calendarIntegration || { enabled: true, sources: [{ collectionGuid: '', dateFieldId: '', colorFieldId: '', enabled: true }] };
		const sources = Array.isArray(cfg.sources) && cfg.sources.length > 0
			? cfg.sources.map((s) => ({ ...s }))
			: [{ collectionGuid: cfg.collectionGuid || '', dateFieldId: cfg.dateFieldId || '', colorFieldId: cfg.colorFieldId || '', enabled: true }];

		pane.appendChild(
			createToggleRow({
				title: 'Show collection events in Planner',
				description: 'Display timed and all-day events alongside your habits and periods.',
				checked: cfg.enabled !== false,
				onChange: (val) => commitCatalog(updateCalendarIntegration(catalog, { enabled: val }))
			})
		);

		const eligibleCollections = (Array.isArray(collections) ? collections : []).filter((c) => !c.isJournal);
		const autoCol = eligibleCollections.find((c) => c.name.toLowerCase() === 'calendar')
			|| eligibleCollections.find((c) => c.hasCalendarView)
			|| eligibleCollections.find((c) => c.dateFields.length > 0)
			|| null;

		const saveSources = (nextSources, rerender = true) => {
			commitCatalog(updateCalendarIntegration(catalog, {
				sources: nextSources,
				collectionGuid: nextSources[0]?.collectionGuid || '',
				dateFieldId: nextSources[0]?.dateFieldId || '',
				colorFieldId: nextSources[0]?.colorFieldId || ''
			}), rerender);
		};

		sources.forEach((src, idx) => {
			const resolvedCol = src.collectionGuid
				? eligibleCollections.find((c) => c.guid === src.collectionGuid) || autoCol
				: autoCol;

			const card = document.createElement('div');
			card.className = 'tui-section-card';

			const colRow = document.createElement('div');
			colRow.className = 'tui-row-wrap';
			colRow.style.justifyContent = 'space-between';
			const colLbl = document.createElement('span');
			colLbl.className = 'tht-setting-row-label';
			colLbl.textContent = idx === 0 ? 'Primary collection:' : `Collection #${idx + 1}:`;
			const colRight = document.createElement('div');
			colRight.className = 'tui-row';
			const colSel = createSelect({
				value: src.collectionGuid || '',
				options: [
					...(idx === 0 ? [{
						value: '',
						label: autoCol ? `Auto-detect (${autoCol.name})` : 'Auto-detect (Calendar)',
						icon: 'ti-calendar-event'
					}] : []),
					...eligibleCollections.map((c) => ({
						value: c.guid,
						label: c.name,
						icon: c.icon || 'ti-folder'
					}))
				],
				minWidth: 200,
				onChange: (val) => {
					sources[idx] = { ...src, collectionGuid: val, dateFieldId: '', colorFieldId: '' };
					saveSources(sources, true);
				}
			});
			colRight.appendChild(colSel.el);
			if (sources.length > 1) {
				colRight.appendChild(
					createIconButton({
						icon: 'ti-trash',
						variant: 'ghost',
						title: 'Remove collection',
						onClick: () => {
							const next = sources.filter((_, si) => si !== idx);
							saveSources(next, true);
						}
					})
				);
			}
			colRow.append(colLbl, colRight);
			card.appendChild(colRow);

			const dateFields = resolvedCol?.dateFields || [];
			const dateRow = document.createElement('div');
			dateRow.className = 'tui-row-wrap';
			dateRow.style.justifyContent = 'space-between';
			const dateLbl = document.createElement('span');
			dateLbl.className = 'tht-setting-row-label';
			dateLbl.textContent = 'Date property:';
			const dateSel = createSelect({
				value: src.dateFieldId || '',
				options: [
					{
						value: '',
						label: dateFields[0] ? `Auto-detect (${dateFields[0].label})` : 'Auto-detect',
						icon: 'ti-clock'
					},
					...dateFields.map((f) => ({ value: f.id, label: f.label, icon: f.icon || 'ti-calendar-event' }))
				],
				minWidth: 200,
				disabled: dateFields.length === 0,
				onChange: (val) => {
					sources[idx] = { ...src, dateFieldId: val };
					saveSources(sources, false);
				}
			});
			dateRow.append(dateLbl, dateSel.el);
			card.appendChild(dateRow);

			const choiceFields = resolvedCol?.choiceFields || [];
			const colorRow = document.createElement('div');
			colorRow.className = 'tui-row-wrap';
			colorRow.style.justifyContent = 'space-between';
			const colorLbl = document.createElement('span');
			colorLbl.className = 'tht-setting-row-label';
			colorLbl.textContent = 'Color / category property:';
			const colorSel = createSelect({
				value: src.colorFieldId || '',
				options: [
					{
						value: '',
						label: choiceFields[0] ? `Auto-detect (${choiceFields[0].label})` : 'None (default color)',
						icon: 'ti-tag'
					},
					...choiceFields.map((f) => ({ value: f.id, label: f.label, icon: f.icon || 'ti-tag' }))
				],
				minWidth: 200,
				disabled: choiceFields.length === 0,
				onChange: (val) => {
					sources[idx] = { ...src, colorFieldId: val };
					saveSources(sources, false);
				}
			});
			const colorRight = document.createElement('div');
			colorRight.className = 'tui-row';
			colorRight.appendChild(colorSel.el);
			const hasColorChoice = choiceFields.some((f) => f.label?.toLowerCase() === 'color');
			if (resolvedCol && typeof onCreateColorField === 'function' && !hasColorChoice) {
				colorRight.appendChild(
					createButton({
						label: 'Create Color',
						icon: 'ti-plus',
						variant: 'ghost',
						title: `Add a Color choice property to ${resolvedCol.name}`,
						onClick: async () => {
							const created = await onCreateColorField(resolvedCol.guid);
							if (created) {
								resolvedCol.choiceFields = [...(resolvedCol.choiceFields || []), created];
								sources[idx] = { ...src, colorFieldId: created.id };
								await saveSources(sources, true);
							}
						}
					})
				);
			}
			colorRow.append(colorLbl, colorRight);
			card.appendChild(colorRow);

			const defColorRow = document.createElement('div');
			defColorRow.className = 'tui-row-wrap';
			defColorRow.style.justifyContent = 'space-between';
			const defColorLbl = document.createElement('span');
			defColorLbl.className = 'tht-setting-row-label';
			defColorLbl.textContent = 'Default collection color:';
			const defColorPicker = createColorPicker({
				value: src.defaultColor || 'blue',
				onChange: (val) => {
					sources[idx] = { ...src, defaultColor: val };
					saveSources(sources, false);
				}
			});
			defColorRow.append(defColorLbl, defColorPicker.el);
			card.appendChild(defColorRow);

			pane.appendChild(card);
		});

		if (eligibleCollections.length > 0) {
			const addWrap = document.createElement('div');
			addWrap.style.marginTop = '4px';
			addWrap.appendChild(
				createButton({
					label: 'Add Collection',
					icon: 'ti-plus',
					variant: 'default',
					onClick: () => {
						const firstCol = eligibleCollections.find((c) => c.dateFields.length > 0) || eligibleCollections[0];
						sources.push({
							collectionGuid: firstCol?.guid || '',
							dateFieldId: '',
							colorFieldId: '',
							enabled: true
						});
						saveSources(sources, true);
					}
				})
			);
			pane.appendChild(addWrap);
		} else {
			pane.appendChild(createEmptyHint('No collections with date properties were found in this workspace.'));
		}

		// --- Journal Tag Cards (#log, #logs, or user-configured tags) ---
		const jtHeading = document.createElement('div');
		jtHeading.className = 'tui-field-label';
		jtHeading.style.marginTop = '18px';
		jtHeading.textContent = 'Journal Tags';
		pane.appendChild(jtHeading);

		pane.appendChild(
			createToggleRow({
				title: 'Show tagged Journal notes in Planner',
				description: 'Display Journal lines with configured hashtags (such as #log or #logs) as dedicated cards across all Planner views.',
				checked: cfg.journalTagsEnabled !== false,
				onChange: (val) => commitCatalog(updateCalendarIntegration(catalog, { journalTagsEnabled: val }))
			})
		);

		const journalTags = Array.isArray(cfg.journalTags)
			? cfg.journalTags.map((t) => ({ ...t }))
			: DEFAULT_PLANNER_JOURNAL_TAGS.map((t) => ({ ...t }));

		const saveJournalTags = (nextTags, rerender = true) => {
			commitCatalog(updateCalendarIntegration(catalog, { journalTags: nextTags }), rerender);
		};

		const jtForm = document.createElement('div');
		jtForm.className = 'tui-section-card';
		const jtRow = document.createElement('div');
		jtRow.className = 'tui-row';

		const jtPicker = createColorIconPicker({
			color: 'purple',
			icon: 'ti-notebook',
			colors: OPTION_COLORS,
			fallbackIcon: 'ti-notebook',
			title: 'Tag card color & icon'
		});

		const jtInput = document.createElement('input');
		jtInput.type = 'text';
		jtInput.className = 'tui-input';
		jtInput.placeholder = '#log, #milestone…';
		jtInput.setAttribute('aria-label', 'New journal tag');

		const submitJournalTag = () => {
			const normTag = normalizeJournalTagValue(jtInput.value);
			if (!normTag) { jtInput.focus(); return; }
			const exists = journalTags.some((t) => t.tag.toLowerCase() === normTag.toLowerCase());
			if (exists) { jtInput.value = ''; jtInput.focus(); return; }
			const next = [
				...journalTags,
				{
					id: generateUniqueId(normTag.slice(1), journalTags.map((t) => t.id), 'jtag'),
					tag: normTag,
					icon: jtPicker.getIcon() || 'ti-notebook',
					color: jtPicker.getColor() || 'purple',
					enabled: true
				}
			];
			saveJournalTags(next, true);
		};
		jtInput.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') { ev.preventDefault(); submitJournalTag(); }
		});

		jtRow.append(
			jtPicker.el,
			jtInput,
			createIconButton({ icon: 'ti-plus', label: 'Add Tag', variant: 'primary', onClick: submitJournalTag })
		);
		jtForm.appendChild(jtRow);
		pane.appendChild(jtForm);

		if (journalTags.length > 0) {
			const jtList = document.createElement('div');
			jtList.className = 'tui-native-list';
			journalTags.forEach((tagItem, idx) => {
				const row = document.createElement('div');
				row.className = 'tui-native-row';

				const picker = createColorIconPicker({
					color: tagItem.color || 'purple',
					icon: tagItem.icon || 'ti-notebook',
					colors: OPTION_COLORS,
					fallbackIcon: 'ti-notebook',
					title: 'Change tag card color & icon',
					onChange: ({ color: nextColor, icon: nextIcon }) => {
						journalTags[idx] = { ...tagItem, color: nextColor, icon: nextIcon };
						saveJournalTags(journalTags, false);
					}
				});

				const nameIn = createInlineRenameInput({
					getValue: () => tagItem.tag,
					onCommit: (trimmed) => {
						const normTag = normalizeJournalTagValue(trimmed);
						if (!normTag) return;
						const dup = journalTags.some((other, oi) => oi !== idx && other.tag.toLowerCase() === normTag.toLowerCase());
						if (dup) return;
						journalTags[idx] = { ...tagItem, tag: normTag };
						saveJournalTags(journalTags, true);
					}
				});

				const acts = document.createElement('div');
				acts.className = 'tui-native-row-actions';
				acts.appendChild(
					createIconButton({
						icon: 'ti-trash',
						variant: 'ghost',
						title: 'Remove tag',
						onClick: () => {
							saveJournalTags(journalTags.filter((_, oi) => oi !== idx), true);
						}
					})
				);

				row.append(picker.el, nameIn, acts);
				jtList.appendChild(row);
			});
			pane.appendChild(jtList);
		} else {
			pane.appendChild(createEmptyHint('No journal tags configured. Add a hashtag like #log to show matching Journal notes in the Planner.'));
		}
	};

	const todayIso = getLocalIsoDate();
	let exportScope = 'month'; // 'all' | 'month' | 'range'
	let exportMonthAnchor = todayIso;
	let exportStartIso = addDaysIso(todayIso, -29);
	let exportEndIso = todayIso;
	let exportEntriesCache = null;
	let exportLoading = false;

	const downloadTextFile = (filename, content, mimeType) => {
		try {
			const blob = new Blob([content], { type: mimeType });
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = filename;
			document.body.appendChild(a);
			a.click();
			a.remove();
			setTimeout(() => URL.revokeObjectURL(url), 1000);
		} catch (err) {
			console.error('[Habit Tracker] Failed to export data:', err);
		}
	};

	const renderSidebarTab = (pane) => {
		pane.appendChild(createPageHeader(
			'Sidebar',
			'Choose which Habit Tracker shortcuts appear in the Thymer sidebar.'
		));

		const prefs = catalog.sidebarShortcuts || {};
		const list = document.createElement('div');
		list.className = 'tui-list';

		for (const item of SIDEBAR_SHORTCUTS) {
			list.appendChild(
				createToggleRow({
					title: item.label,
					description: item.description,
					checked: prefs[item.id] !== false,
					onChange: (checked) => {
						commitCatalog(setSidebarShortcutEnabled(catalog, item.id, checked), false);
						handle?.rerender();
					}
				})
			);
		}
		pane.appendChild(list);
	};

	const renderExportTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Export Data',
				'Download your habits, activities, and daily memories as CSV or JSON.'
			)
		);

		if (!exportEntriesCache && typeof collectJournalHistory === 'function') {
			if (!exportLoading) {
				exportLoading = true;
				collectJournalHistory()
					.then((res) => {
						exportLoading = false;
						exportEntriesCache = res?.entriesByDate || {};
						handle?.rerender();
					})
					.catch(() => {
						exportLoading = false;
						exportEntriesCache = {};
						handle?.rerender();
					});
			}
			pane.appendChild(createEmptyHint('Loading Journal history…'));
			return;
		}

		const entriesByDate = exportEntriesCache || {};
		const allRecordedDates = Object.keys(entriesByDate)
			.filter((iso) => /^\d{4}-\d{2}-\d{2}$/.test(iso))
			.sort();

		const card = document.createElement('div');
		card.className = 'tui-section-card';
		card.style.gap = '12px';
		card.style.marginBottom = '0';

		const scopeRow = document.createElement('div');
		scopeRow.className = 'tui-row-wrap';
		scopeRow.style.justifyContent = 'space-between';
		scopeRow.style.gap = '10px';

		const scopeLbl = document.createElement('span');
		scopeLbl.className = 'tht-setting-row-label';
		scopeLbl.textContent = 'Export range';

		const scopeSelect = createSelect({
			value: exportScope,
			minWidth: 190,
			options: [
				{ value: 'month', label: 'By month', icon: 'ti-calendar-event' },
				{ value: 'range', label: 'Custom date range', icon: 'ti-calendar-event' },
				{ value: 'all', label: 'All records', icon: 'ti-folder' }
			],
			onChange: (val) => {
				exportScope = val;
				handle?.rerender();
			}
		});
		scopeRow.append(scopeLbl, scopeSelect.el);
		card.appendChild(scopeRow);

		let targetDates = [];
		let periodLabel = '';
		let slug = 'all';

		if (exportScope === 'month') {
			const monthPeriod = buildPeriodDates('month', exportMonthAnchor);
			targetDates = monthPeriod.dates;
			periodLabel = monthPeriod.label;
			slug = `month-${exportMonthAnchor.slice(0, 7)}`;

			const navRow = document.createElement('div');
			navRow.className = 'tui-row-wrap';
			navRow.style.justifyContent = 'space-between';
			navRow.style.gap = '10px';
			const mLbl = document.createElement('span');
			mLbl.className = 'tht-setting-row-label';
			mLbl.textContent = 'Month';
			const nav = createDateNavigator({
				value: exportMonthAnchor,
				label: periodLabel,
				title: 'Jump to current month',
				isCurrent: exportMonthAnchor.slice(0, 7) === todayIso.slice(0, 7),
				onPrev: () => { exportMonthAnchor = shiftPeriodAnchor('month', exportMonthAnchor, -1); handle?.rerender(); },
				onToday: () => { exportMonthAnchor = todayIso; handle?.rerender(); },
				onNext: () => { exportMonthAnchor = shiftPeriodAnchor('month', exportMonthAnchor, 1); handle?.rerender(); },
				onSelectDate: (iso) => { exportMonthAnchor = iso; handle?.rerender(); }
			});
			navRow.append(mLbl, nav);
			card.appendChild(navRow);
		} else if (exportScope === 'range') {
			const sIso = exportStartIso <= exportEndIso ? exportStartIso : exportEndIso;
			const eIso = exportStartIso <= exportEndIso ? exportEndIso : exportStartIso;
			const rangeDates = [];
			let cur = fromIsoDate(sIso);
			const end = fromIsoDate(eIso);
			let guard = 0;
			while (cur <= end && guard < 3660) {
				rangeDates.push(getLocalIsoDate(cur));
				cur.setDate(cur.getDate() + 1);
				guard++;
			}
			targetDates = rangeDates;
			periodLabel = `${sIso} to ${eIso}`;
			slug = `${sIso}_to_${eIso}`;

			const makeDateRow = (labelText, isoVal, titleText, onPick) => {
				const row = document.createElement('div');
				row.className = 'tui-row-wrap';
				row.style.justifyContent = 'space-between';
				row.style.gap = '10px';

				const lbl = document.createElement('span');
				lbl.className = 'tht-setting-row-label';
				lbl.textContent = labelText;

				const picker = createDateTimePicker({
					value: fromIsoDate(isoVal),
					includeTime: false,
					allowTimeToggle: false,
					title: titleText,
					onChange: (nextIso) => {
						const d = new Date(nextIso);
						if (!Number.isNaN(d.getTime())) {
							onPick(getLocalIsoDate(d));
							handle?.rerender();
						}
					}
				});

				row.append(lbl, picker.el);
				return row;
			};

			card.append(
				makeDateRow('Start date', exportStartIso, 'Start date', (iso) => { exportStartIso = iso; }),
				makeDateRow('End date', exportEndIso, 'End date', (iso) => { exportEndIso = iso; })
			);
		} else {
			if (allRecordedDates.length > 0) {
				const first = allRecordedDates[0];
				const last = allRecordedDates[allRecordedDates.length - 1];
				targetDates = allRecordedDates;
				periodLabel = `All records (${first} to ${last})`;
				slug = `all-${first}_to_${last}`;
			} else {
				targetDates = [];
				periodLabel = 'All records';
				slug = 'all';
			}
		}

		const loggedCount = targetDates.filter((iso) => {
			const e = entriesByDate[iso];
			return e && (
				Object.keys(e.values || {}).length > 0 ||
				Object.keys(e.activities || {}).length > 0 ||
				Boolean(String(e.memory || '').trim())
			);
		}).length;

		const summary = document.createElement('div');
		summary.className = 'tui-field-desc';
		summary.style.margin = '2px 0 0';
		summary.textContent = targetDates.length > 0
			? `${loggedCount} logged day${loggedCount === 1 ? '' : 's'} across ${targetDates.length} day${targetDates.length === 1 ? '' : 's'} (${periodLabel}).`
			: 'No recorded Journal entries found for this selection.';
		card.appendChild(summary);

		const btnRow = document.createElement('div');
		btnRow.className = 'tui-row-wrap';
		btnRow.style.gap = '8px';
		btnRow.style.paddingTop = '2px';

		const csvBtn = createIconButton({
			icon: 'ti-download',
			label: 'Export CSV',
			variant: 'default',
			title: 'Download CSV spreadsheet',
			onClick: () => {
				downloadTextFile(
					`habit-tracker-${slug}.csv`,
					exportReportAsCsv(catalog, entriesByDate, targetDates),
					'text/csv;charset=utf-8'
				);
				showSettingsToast('CSV exported');
			}
		});
		const jsonBtn = createIconButton({
			icon: 'ti-download',
			label: 'Export JSON',
			variant: 'primary',
			title: 'Download JSON backup',
			onClick: () => {
				downloadTextFile(
					`habit-tracker-${slug}.json`,
					exportReportAsJson(catalog, entriesByDate, targetDates, periodLabel),
					'application/json;charset=utf-8'
				);
				showSettingsToast('JSON exported');
			}
		});
		if (targetDates.length === 0) {
			csvBtn.disabled = true;
			jsonBtn.disabled = true;
		}
		btnRow.append(csvBtn, jsonBtn);
		card.appendChild(btnRow);

		pane.appendChild(card);
	};

	const flushFocusedInput = () => {
		const active = typeof document !== 'undefined' ? document.activeElement : null;
		if (active && typeof active.blur === 'function' && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
			try { active.blur(); } catch {}
		}
	};

	const footerActions = [];
	if (typeof onOpenTracker === 'function') {
		footerActions.push({
			label: 'Tracker',
			icon: 'ti-checkbox',
			variant: 'default',
			onClick: ({ close }) => {
				flushFocusedInput();
				close();
				onOpenTracker();
			}
		});
	}
	if (typeof onOpenPlanner === 'function') {
		footerActions.push({
			label: 'Planner',
			icon: 'ti-calendar-event',
			variant: 'default',
			onClick: ({ close }) => {
				flushFocusedInput();
				close();
				onOpenPlanner();
			}
		});
	}
	if (typeof onOpenReports === 'function') {
		footerActions.push({
			label: 'Reports',
			icon: 'ti-chart-bar',
			variant: 'default',
			onClick: ({ close }) => {
				flushFocusedInput();
				close();
				onOpenReports();
			}
		});
	}
	footerActions.push({
		label: 'Done',
		variant: 'primary',
		onClick: ({ close }) => {
			flushFocusedInput();
			close();
		}
	});

	handle = openSettingsModal({
		title: 'Habit Tracker',
		iconClass: 'ti-checkbox',
		replaceGroup: 'habit-tracker',
		navItems,
		initialTab,
		searchPlaceholder: 'Search...',
		footerNote: 'Saved on close.',
		footerActions,
		ui,
		onBeforeEscape: () => {
			if (editingHabitId || editingPeriodId || editingOffId) {
				discardEditSnapshot();
				return true;
			}
			return false;
		},
		onClose: () => {
			if (typeof onClose === 'function') onClose(catalog);
		},
		renderPage: (tabId, pane) => {
			if (tabId === 'active') renderActiveTab(pane);
			else if (tabId === 'activities') renderActivitiesTab(pane);
			else if (tabId === 'timeoff') renderTimeOffTab(pane);
			else if (tabId === 'groups') renderGroupsTab(pane);
			else if (tabId === 'planner') renderPlannerTab(pane);
			else if (tabId === 'sidebar') renderSidebarTab(pane);
			else if (tabId === 'export') renderExportTab(pane);
			else renderArchivedTab(pane);
		}
	});

}
