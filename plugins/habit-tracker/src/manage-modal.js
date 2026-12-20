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
	setActivitiesShowMemory
} from './schema.js';
import {
	openSettingsModal,
	createPageHeader,
	createToggleRow,
	createEmptyHint,
	createButton,
	createIconButton,
	createSelect,
	createColorIconPicker,
	createDragHandle,
	makeSortableList,
	renderIconHtml,
	escapeHtml
} from '../../../shared/thymer-ui/index.js';

const RESTORE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.05 11a8 8 0 1 1 .5 4m-.5 5v-5h5"/></svg>';

const TYPE_META = {
	checkbox: { label: 'Checkbox', icon: 'ti-check' },
	number: { label: 'Number', icon: 'ti-hash' },
	select: { label: 'Select', icon: 'ti-select' },
	multiselect: { label: 'Multi-select', icon: 'ti-tag' },
	text: { label: 'Text', icon: 'ti-align-left' },
	quit: { label: 'Quit / Limit', icon: 'ti-circle-minus' }
};

let activeModalHandle = null;

export function closeActiveManageModal() {
	if (activeModalHandle) {
		const h = activeModalHandle;
		activeModalHandle = null;
		h.close();
	}
}

/**
 * Open the 2-column Habit Tracker Settings modal.
 * @param {{
 *   catalog: any,
 *   initialTab?: string,
 *   ui?: any,
 *   onChangeCatalog?: (nextCatalog: any) => Promise<void> | void,
 *   onSaveCatalog?: (nextCatalog: any) => Promise<void> | void,
 *   onClose?: (finalCatalog: any) => Promise<void> | void
 * }} opts
 */
export function openManageHabitsModal({
	catalog: initialCatalog,
	initialTab = 'active',
	ui = null,
	onChangeCatalog,
	onSaveCatalog,
	onOpenReports,
	onClose
}) {
	closeActiveManageModal();

	const notifyChange = onChangeCatalog || onSaveCatalog;
	let catalog = initialCatalog;
	let editingHabitId = null;
	let focusEditName = false;
	let pendingDeleteKey = null;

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
				'Add, edit, reorder, or archive habits tracked in your daily Journal. Renaming habits or options always preserves historical data.'
			)
		);

		const editing = editingHabitId ? catalog.habits.find((h) => h.id === editingHabitId) : null;

		const form = document.createElement('div');
		form.className = 'tui-section-card';

		const row1 = document.createElement('div');
		row1.className = 'tui-row-wrap';

		const colorIconPicker = createColorIconPicker({
			color: editing?.color || OPTION_COLORS[catalog.habits.length % OPTION_COLORS.length],
			icon: editing ? editing.icon : 'ti-circle',
			colors: OPTION_COLORS,
			fallbackIcon: 'ti-circle',
			title: 'Habit color & icon'
		});

		const nameInput = document.createElement('input');
		nameInput.type = 'text';
		nameInput.className = 'tui-input';
		nameInput.placeholder = editing ? 'Habit name' : 'New habit name…';
		nameInput.value = editing ? editing.name : '';

		const groupSelect = createSelect({
			value: editing ? editing.groupId : catalog.groups[0]?.id,
			options: catalog.groups.map((g) => ({ value: g.id, label: g.name, icon: g.icon })),
			title: 'Group',
			header: 'Select group',
			minWidth: 160
		});

		const typeSelect = createSelect({
			value: editing ? editing.type : 'checkbox',
			options: HABIT_TYPES.map((t) => ({ value: t, label: TYPE_META[t].label, icon: TYPE_META[t].icon })),
			disabled: Boolean(editing),
			title: editing
				? 'Habit type is locked to preserve history. Archive this habit and create a new one to change type.'
				: 'Habit type',
			header: 'Select type',
			minWidth: 170,
			onChange: () => syncTypeFields()
		});

		row1.append(colorIconPicker.el, nameInput, groupSelect.el, typeSelect.el);

		// Optional daily target & unit for Number habits
		const numGoalRow = document.createElement('div');
		numGoalRow.className = 'tui-row';

		const targetInput = document.createElement('input');
		targetInput.type = 'number';
		targetInput.min = '0';
		targetInput.step = '1';
		targetInput.className = 'tui-input';
		targetInput.style.maxWidth = '150px';
		targetInput.placeholder = 'Daily goal (optional)';
		targetInput.value = editing?.target ? String(editing.target) : '';

		const unitInput = document.createElement('input');
		unitInput.type = 'text';
		unitInput.className = 'tui-input';
		unitInput.style.maxWidth = '150px';
		unitInput.placeholder = 'Unit (e.g. pages, min)';
		unitInput.value = editing?.unit || '';

		numGoalRow.append(targetInput, unitInput);

		// Quit / Limit habit start date & goal days
		const quitRow = document.createElement('div');
		quitRow.className = 'tui-row-wrap';

		const toLocalInputVal = (isoStr) => {
			const d = isoStr ? new Date(isoStr) : new Date();
			if (Number.isNaN(d.getTime())) return '';
			const pad = (n) => String(n).padStart(2, '0');
			return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
		};

		const quitStartInput = document.createElement('input');
		quitStartInput.type = 'datetime-local';
		quitStartInput.className = 'tui-input';
		quitStartInput.style.maxWidth = '210px';
		quitStartInput.title = 'Abstinence start date & time';
		quitStartInput.value = toLocalInputVal(editing?.quitStartedAt);

		const quitGoalInput = document.createElement('input');
		quitGoalInput.type = 'number';
		quitGoalInput.min = '0';
		quitGoalInput.step = '1';
		quitGoalInput.className = 'tui-input';
		quitGoalInput.style.maxWidth = '150px';
		quitGoalInput.placeholder = 'Goal days (optional)';
		quitGoalInput.value = editing?.type === 'quit' && editing?.target ? String(editing.target) : '';

		quitRow.append(quitStartInput, quitGoalInput);

		// Active days of the week selector (rest days don't break streaks)
		const selectedDays = new Set(normalizeDaysOfWeek(editing?.daysOfWeek));
		const daysRow = document.createElement('div');
		daysRow.className = 'tht-days-row';

		const daysLbl = document.createElement('span');
		daysLbl.className = 'tht-options-label';
		daysLbl.textContent = 'Active days:';
		daysRow.appendChild(daysLbl);

		const dayBtnsWrap = document.createElement('div');
		dayBtnsWrap.className = 'tht-days-pills';
		const WEEKDAY_ITEMS = [
			{ d: 1, label: 'M', title: 'Monday' },
			{ d: 2, label: 'T', title: 'Tuesday' },
			{ d: 3, label: 'W', title: 'Wednesday' },
			{ d: 4, label: 'T', title: 'Thursday' },
			{ d: 5, label: 'F', title: 'Friday' },
			{ d: 6, label: 'S', title: 'Saturday' },
			{ d: 0, label: 'S', title: 'Sunday' }
		];

		for (const item of WEEKDAY_ITEMS) {
			const dBtn = document.createElement('button');
			dBtn.type = 'button';
			dBtn.className = `tht-day-pill${selectedDays.has(item.d) ? ' is-active' : ''}`;
			dBtn.textContent = item.label;
			dBtn.title = item.title;
			dBtn.addEventListener('click', () => {
				if (selectedDays.has(item.d)) {
					if (selectedDays.size <= 1) return; // Require at least 1 active day
					selectedDays.delete(item.d);
				} else {
					selectedDays.add(item.d);
				}
				dBtn.classList.toggle('is-active', selectedDays.has(item.d));
			});
			dayBtnsWrap.appendChild(dBtn);
		}
		daysRow.appendChild(dayBtnsWrap);

		// Per-option editor with native square color swatch in front of each option
		const draftOptions = editing && Array.isArray(editing.options)
			? editing.options.map((o) => ({ id: o.id, label: o.label, color: o.color, icon: o.icon || '' }))
			: [];

		const optionsEditor = document.createElement('div');
		optionsEditor.className = 'tht-options-editor';

		const optionsLabel = document.createElement('div');
		optionsLabel.className = 'tht-options-label';
		optionsLabel.textContent = 'Choices (renaming keeps past history intact):';

		const optionRowsWrap = document.createElement('div');
		optionRowsWrap.className = 'tht-options-editor';

		const renderOptionRows = () => {
			optionRowsWrap.innerHTML = '';
			const optRowEls = [];
			for (let idx = 0; idx < draftOptions.length; idx++) {
				const opt = draftOptions[idx];
				const optRow = document.createElement('div');
				optRow.className = 'tui-native-row';

				const grip = createDragHandle('Drag to reorder choice');

				const ciPicker = createColorIconPicker({
					color: opt.color,
					icon: opt.icon || 'ti-circle',
					colors: OPTION_COLORS,
					fallbackIcon: 'ti-circle',
					title: 'Choice color & icon',
					onChange: ({ color: nextColor, icon: nextIcon }) => {
						opt.color = nextColor;
						opt.icon = nextIcon === 'ti-circle' ? '' : nextIcon;
					}
				});

				const lblIn = document.createElement('input');
				lblIn.type = 'text';
				lblIn.className = 'tui-input tui-input-inline';
				lblIn.value = opt.label;
				lblIn.placeholder = 'Choice name';
				lblIn.addEventListener('input', () => { opt.label = lblIn.value; });

				const acts = document.createElement('div');
				acts.className = 'tui-native-row-actions';
				acts.appendChild(
					createIconButton({
						icon: 'ti-circle-minus',
						variant: 'ghost',
						title: 'Remove choice',
						onClick: () => {
							draftOptions.splice(idx, 1);
							renderOptionRows();
						}
					})
				);

				optRow.append(grip, ciPicker.el, lblIn, acts);
				optionRowsWrap.appendChild(optRow);
				optRowEls.push(optRow);
			}
			makeSortableList(optionRowsWrap, {
				items: optRowEls,
				onReorder: (from, to) => {
					const [moved] = draftOptions.splice(from, 1);
					draftOptions.splice(to, 0, moved);
					renderOptionRows();
				}
			});
		};

		const addOptRow = document.createElement('div');
		addOptRow.className = 'tui-add-inline-row';

		const dashedSpacer = document.createElement('span');
		dashedSpacer.className = 'tui-drag-handle';
		dashedSpacer.style.visibility = 'hidden';

		const dashedBox = document.createElement('span');
		dashedBox.className = 'tui-dashed-swatch';

		const newOptInput = document.createElement('input');
		newOptInput.type = 'text';
		newOptInput.className = 'tui-input tui-input-inline';
		newOptInput.placeholder = 'Add a choice…';

		const enterHint = document.createElement('span');
		enterHint.className = 'tui-enter-hint';
		enterHint.textContent = '↵';

		const pushDraftOption = () => {
			const lbl = newOptInput.value.trim();
			if (!lbl) return;
			const id = generateUniqueId(lbl, draftOptions.map((o) => o.id), 'opt');
			const color = OPTION_COLORS[draftOptions.length % OPTION_COLORS.length];
			draftOptions.push({ id, label: lbl, color, icon: '' });
			newOptInput.value = '';
			renderOptionRows();
			newOptInput.focus();
		};

		newOptInput.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') {
				ev.preventDefault();
				ev.stopPropagation();
				pushDraftOption();
			}
		});

		addOptRow.append(dashedSpacer, dashedBox, newOptInput, enterHint);
		optionsEditor.append(optionsLabel, optionRowsWrap, addOptRow);
		renderOptionRows();

		const syncTypeFields = () => {
			const curType = editing ? editing.type : typeSelect.getValue();
			const needsOpts = curType === 'select' || curType === 'multiselect';
			optionsEditor.style.display = needsOpts ? '' : 'none';
			numGoalRow.style.display = curType === 'number' ? '' : 'none';
			quitRow.style.display = curType === 'quit' ? '' : 'none';
			daysRow.style.display = curType === 'quit' ? 'none' : '';
		};
		syncTypeFields();

		const row2 = document.createElement('div');
		row2.className = 'tui-row';

		const submitHabit = () => {
			const cleanName = nameInput.value.trim();
			if (!cleanName) {
				nameInput.focus();
				return;
			}
			if (newOptInput.value.trim()) pushDraftOption();

			const cleanOpts = draftOptions
				.map((o) => ({ id: o.id, label: String(o.label || '').trim(), color: o.color, icon: o.icon || '' }))
				.filter((o) => o.label.length > 0);

			const resolvedType = editing ? editing.type : typeSelect.getValue();
			const payload = {
				name: cleanName,
				icon: colorIconPicker.getIcon() || 'ti-circle',
				color: colorIconPicker.getColor(),
				groupId: groupSelect.getValue(),
				type: resolvedType,
				daysOfWeek: [...selectedDays],
				options: cleanOpts
			};
			if (resolvedType === 'number') {
				const parsedTarget = Number(targetInput.value);
				payload.target = Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : 0;
				payload.unit = unitInput.value.trim();
			} else if (resolvedType === 'quit') {
				const parsedDate = quitStartInput.value ? new Date(quitStartInput.value) : new Date();
				payload.quitStartedAt = !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : new Date().toISOString();
				const parsedGoalDays = Number(quitGoalInput.value);
				payload.target = Number.isFinite(parsedGoalDays) && parsedGoalDays > 0 ? parsedGoalDays : 0;
			}

			if (editing) {
				editingHabitId = null;
				commitCatalog(updateHabit(catalog, editing.id, payload));
			} else {
				commitCatalog(addHabit(catalog, payload));
			}
		};

		const saveBtn = createIconButton({
			icon: editing ? 'ti-check' : 'ti-plus',
			label: editing ? 'Save' : 'Add Habit',
			variant: 'primary',
			title: editing ? 'Save changes' : 'Add habit',
			onClick: submitHabit
		});
		nameInput.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') { ev.preventDefault(); submitHabit(); }
		});

		row2.appendChild(saveBtn);
		if (editing) {
			row2.appendChild(
				createButton({
					label: 'Cancel',
					variant: 'ghost',
					onClick: () => {
						editingHabitId = null;
						handle?.rerender();
					}
				})
			);
		}

		form.append(row1, numGoalRow, quitRow, daysRow, optionsEditor, row2);
		pane.appendChild(form);

		if (focusEditName && editing) {
			focusEditName = false;
			pane.scrollTop = 0;
			requestAnimationFrame(() => {
				nameInput.focus();
				nameInput.select();
			});
		}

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

				const rowNameIn = document.createElement('input');
				rowNameIn.type = 'text';
				rowNameIn.className = 'tui-input tui-input-inline';
				rowNameIn.value = h.name;
				const commitRowName = () => {
					const trimmed = rowNameIn.value.trim();
					if (trimmed && trimmed !== h.name) {
						h.name = trimmed;
						commitCatalog(updateHabit(catalog, h.id, { name: trimmed }), false);
					} else {
						rowNameIn.value = h.name;
					}
				};
				rowNameIn.addEventListener('blur', commitRowName);
				rowNameIn.addEventListener('keydown', (ev) => {
					if (ev.key === 'Enter') { ev.preventDefault(); rowNameIn.blur(); }
				});

				const rowTail = document.createElement('div');
				rowTail.className = 'tht-habit-row-tail';

				const metaWrap = document.createElement('div');
				metaWrap.className = 'tht-habit-row-meta';
				const typeLbl = TYPE_META[h.type]?.label || h.type;
				const schedLbl = h.type === 'quit' ? 'Continuous' : formatScheduleLabel(h.daysOfWeek);
				const goalLbl = h.type === 'number' && h.target > 0
					? `${h.target}${h.unit ? ` ${h.unit}` : ''}/day`
					: '';
				metaWrap.innerHTML = `
					<span class="tht-type-chip">${escapeHtml(typeLbl)}</span>
					<span class="tht-type-chip tht-sched-chip">${escapeHtml(schedLbl)}</span>
					${goalLbl ? `<span class="tht-type-chip">${escapeHtml(goalLbl)}</span>` : ''}
				`;

				const acts = document.createElement('div');
				acts.className = 'tui-native-row-actions tht-habit-row-actions';

				acts.append(
					createIconButton({
						icon: 'ti-pencil',
						variant: 'ghost',
						title: 'Edit habit details',
						onClick: () => {
							editingHabitId = h.id;
							focusEditName = true;
							handle?.rerender();
						}
					}),
					createIconButton({
						icon: 'ti-archive',
						variant: 'ghost',
						title: 'Archive habit (preserves history)',
						onClick: () => {
							if (editingHabitId === h.id) editingHabitId = null;
							commitCatalog(setHabitActive(catalog, h.id, false));
						}
					})
				);

				rowTail.append(metaWrap, acts);
				item.append(grip, rowCi.el, rowNameIn, rowTail);
				gList.appendChild(item);
				itemEls.push(item);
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
				'Configure the periods of your day and the shared activity tags available across every period.'
			)
		);

		pane.appendChild(
			createToggleRow({
				title: 'Daily Memory field',
				description: 'Displays a quick "Memory" text row at the bottom of the Activities section.',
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
		pRow.className = 'tui-row';

		const pColorIconPicker = createColorIconPicker({
			color: OPTION_COLORS[periods.length % OPTION_COLORS.length],
			icon: 'ti-clock',
			colors: OPTION_COLORS,
			fallbackIcon: 'ti-clock',
			title: 'Period color & icon'
		});

		const pName = document.createElement('input');
		pName.type = 'text';
		pName.className = 'tui-input';
		pName.placeholder = 'New period (e.g. Afternoon, Late night)…';

		const submitPeriod = () => {
			const clean = pName.value.trim();
			if (!clean) { pName.focus(); return; }
			commitCatalog(addActivityPeriod(catalog, {
				name: clean,
				icon: pColorIconPicker.getIcon() || 'ti-clock',
				color: pColorIconPicker.getColor()
			}));
		};
		pName.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') { ev.preventDefault(); submitPeriod(); }
		});

		pRow.append(
			pColorIconPicker.el,
			pName,
			createIconButton({ icon: 'ti-plus', variant: 'primary', title: 'Add period', onClick: submitPeriod })
		);
		pForm.appendChild(pRow);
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

			const nm = document.createElement('input');
			nm.type = 'text';
			nm.className = 'tui-input tui-input-inline';
			nm.value = p.name;
			const commitPeriodName = () => {
				const trimmed = nm.value.trim();
				if (trimmed && trimmed !== p.name) {
					p.name = trimmed;
					commitCatalog(updateActivityPeriod(catalog, p.id, { name: trimmed }), false);
				} else {
					nm.value = p.name;
				}
			};
			nm.addEventListener('blur', commitPeriodName);
			nm.addEventListener('keydown', (ev) => {
				if (ev.key === 'Enter') { ev.preventDefault(); nm.blur(); }
			});

			const acts = document.createElement('div');
			acts.className = 'tui-native-row-actions';
			acts.append(
				createIconButton({ icon: 'ti-archive', variant: 'ghost', title: 'Archive period', onClick: () => commitCatalog(setActivityPeriodActive(catalog, p.id, false)) })
			);

			item.append(grip, icPicker.el, nm, acts);
			pList.appendChild(item);
			activePeriodEls.push(item);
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
		tLabel.placeholder = 'New activity tag (e.g. Study, Coding, Gaming, Friends)…';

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
			createIconButton({ icon: 'ti-plus', variant: 'primary', title: 'Add tag', onClick: submitTag })
		);
		tForm.appendChild(tRow);
		pane.appendChild(tForm);

		const tList = document.createElement('div');
		tList.className = 'tui-native-list';
		for (const tag of tags) {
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

			const lblIn = document.createElement('input');
			lblIn.type = 'text';
			lblIn.className = 'tui-input tui-input-inline';
			lblIn.value = tag.label;
			const commitTagLabel = () => {
				const trimmed = lblIn.value.trim();
				if (trimmed && trimmed !== tag.label) {
					tag.label = trimmed;
					commitCatalog(updateActivityTag(catalog, tag.id, { label: trimmed }), false);
				} else {
					lblIn.value = tag.label;
				}
			};
			lblIn.addEventListener('blur', commitTagLabel);
			lblIn.addEventListener('keydown', (ev) => {
				if (ev.key === 'Enter') { ev.preventDefault(); lblIn.blur(); }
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
		}
		pane.appendChild(tList);
	};

	const renderGroupsTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Groups',
				'Organize your habits into collapsible categories inside the Tracker section. Deleting a group moves its habits to the first remaining group.'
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

			const gName = document.createElement('input');
			gName.type = 'text';
			gName.className = 'tui-input tui-input-inline';
			gName.value = g.name;
			const commitGroupName = () => {
				const trimmed = gName.value.trim();
				if (trimmed && trimmed !== g.name) {
					g.name = trimmed;
					commitCatalog(updateGroup(catalog, g.id, { name: trimmed }), false);
				} else {
					gName.value = g.name;
				}
			};
			gName.addEventListener('blur', commitGroupName);
			gName.addEventListener('keydown', (ev) => {
				if (ev.key === 'Enter') { ev.preventDefault(); gName.blur(); }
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
				'Archived habits are hidden from new days while preserving past records. You can reactivate them anytime or delete them permanently.'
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

	const footerActions = [];
	if (typeof onOpenReports === 'function') {
		footerActions.push({
			label: 'Reports',
			variant: 'default',
			onClick: ({ close }) => {
				close();
				onOpenReports();
			}
		});
	}
	footerActions.push({
		label: 'Done',
		variant: 'primary',
		onClick: ({ close }) => close()
	});

	handle = openSettingsModal({
		title: 'Habit Tracker',
		iconClass: 'ti-checkbox',
		navItems,
		initialTab,
		searchPlaceholder: 'Search tracker settings...',
		footerNote: 'Changes apply live and sync when you close Settings.',
		footerActions,
		ui,
		onBeforeEscape: () => {
			if (editingHabitId) {
				editingHabitId = null;
				handle?.rerender();
				return true;
			}
			return false;
		},
		onClose: () => {
			if (activeModalHandle === handle) activeModalHandle = null;
			if (typeof onClose === 'function') onClose(catalog);
		},
		renderPage: (tabId, pane) => {
			if (tabId === 'active') renderActiveTab(pane);
			else if (tabId === 'activities') renderActivitiesTab(pane);
			else if (tabId === 'groups') renderGroupsTab(pane);
			else renderArchivedTab(pane);
		}
	});

	activeModalHandle = handle;
}
