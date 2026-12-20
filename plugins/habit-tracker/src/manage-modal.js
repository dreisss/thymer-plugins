/**
 * Habit Tracker Settings & Management Modal powered by @shared/thymer-ui
 * (2-column Thymer-native Settings shell with searchable sidebar).
 */

import {
	HABIT_TYPES,
	OPTION_COLORS,
	generateUniqueId,
	addHabit,
	updateHabit,
	setHabitActive,
	reorderHabitInGroup,
	addGroup,
	updateGroup,
	reorderGroup,
	addActivityPeriod,
	updateActivityPeriod,
	setActivityPeriodActive,
	reorderActivityPeriod,
	addActivityTag,
	updateActivityTag,
	setActivitiesShowMemory
} from './schema.js';
import {
	openSettingsModal,
	createPageHeader,
	createRadioGroup,
	createEmptyHint,
	createButton,
	escapeHtml
} from '../../../shared/thymer-ui/index.js';

const TYPE_LABELS = {
	checkbox: 'Checkbox',
	number: 'Number',
	select: 'Select',
	multiselect: 'Multi-select',
	text: 'Text'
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
 *   onSaveCatalog: (nextCatalog: any) => Promise<void> | void
 * }} opts
 */
export function openManageHabitsModal({ catalog: initialCatalog, initialTab = 'active', ui = null, onSaveCatalog }) {
	closeActiveManageModal();

	let catalog = initialCatalog;
	let editingHabitId = null;

	const navItems = [
		{
			id: 'active',
			group: 'Tracking',
			label: 'Habits',
			icon: 'ti-checklist',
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
			icon: 'ti-folders',
			keywords: 'groups categories goals tasks',
			badge: () => catalog.groups.length
		},
		{
			id: 'archived',
			group: 'Organization',
			label: 'Archived',
			icon: 'ti-archive',
			keywords: 'archived deactivated inactive history restore reactivate',
			badge: () => catalog.habits.filter((h) => !h.active).length
		}
	];

	let handle = null;
	const commitCatalog = async (next) => {
		catalog = next;
		await onSaveCatalog(catalog);
		handle?.rerender();
	};

	const renderActiveTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Habits',
				'Add, edit, reorder, or deactivate habits tracked in your daily Journal. Renaming habits or options always preserves historical data.'
			)
		);

		const editing = editingHabitId ? catalog.habits.find((h) => h.id === editingHabitId) : null;

		const form = document.createElement('div');
		form.className = 'tui-section-card';

		const row1 = document.createElement('div');
		row1.className = 'tui-row-wrap';

		const iconInput = document.createElement('input');
		iconInput.type = 'text';
		iconInput.className = 'tui-input';
		iconInput.style.flex = '0 0 52px';
		iconInput.style.textAlign = 'center';
		iconInput.placeholder = '✨';
		iconInput.value = editing ? editing.icon : '';
		iconInput.title = 'Icon or emoji';

		const nameInput = document.createElement('input');
		nameInput.type = 'text';
		nameInput.className = 'tui-input';
		nameInput.placeholder = editing ? 'Habit name' : 'New habit name…';
		nameInput.value = editing ? editing.name : '';

		const groupSelect = document.createElement('select');
		groupSelect.className = 'tui-select';
		groupSelect.style.flex = '0 0 auto';
		for (const g of catalog.groups) {
			const opt = document.createElement('option');
			opt.value = g.id;
			opt.textContent = `${g.icon} ${g.name}`;
			if (editing && editing.groupId === g.id) opt.selected = true;
			groupSelect.appendChild(opt);
		}

		const typeSelect = document.createElement('select');
		typeSelect.className = 'tui-select';
		typeSelect.style.flex = '0 0 auto';
		for (const t of HABIT_TYPES) {
			const opt = document.createElement('option');
			opt.value = t;
			opt.textContent = TYPE_LABELS[t];
			if (editing && editing.type === t) opt.selected = true;
			typeSelect.appendChild(opt);
		}
		if (editing) {
			typeSelect.disabled = true;
			typeSelect.title = 'Habit type is locked to preserve history. To change type, deactivate this habit and create a new one.';
		}

		row1.append(iconInput, nameInput, groupSelect, typeSelect);

		// Per-option editor preserving each option's immutable ID on rename
		const draftOptions = editing && Array.isArray(editing.options)
			? editing.options.map((o) => ({ id: o.id, label: o.label, color: o.color }))
			: [];

		const optionsEditor = document.createElement('div');
		optionsEditor.className = 'tht-options-editor';

		const optionsLabel = document.createElement('div');
		optionsLabel.className = 'tht-options-label';
		optionsLabel.textContent = 'Options (renaming keeps past history intact):';

		const optionRowsWrap = document.createElement('div');
		optionRowsWrap.className = 'tht-options-editor';

		const renderOptionRows = () => {
			optionRowsWrap.innerHTML = '';
			for (let idx = 0; idx < draftOptions.length; idx++) {
				const opt = draftOptions[idx];
				const optRow = document.createElement('div');
				optRow.className = 'tui-row';

				const lblIn = document.createElement('input');
				lblIn.type = 'text';
				lblIn.className = 'tui-input';
				lblIn.value = opt.label;
				lblIn.placeholder = 'Option label';
				lblIn.addEventListener('input', () => { opt.label = lblIn.value; });

				const colorSel = document.createElement('select');
				colorSel.className = 'tui-select';
				colorSel.style.flex = '0 0 100px';
				for (const c of OPTION_COLORS) {
					const co = document.createElement('option');
					co.value = c;
					co.textContent = c;
					if (opt.color === c) co.selected = true;
					colorSel.appendChild(co);
				}
				colorSel.addEventListener('change', () => { opt.color = colorSel.value; });

				const delBtn = createButton({
					label: '✕',
					title: 'Remove option',
					onClick: () => {
						draftOptions.splice(idx, 1);
						renderOptionRows();
					}
				});

				optRow.append(lblIn, colorSel, delBtn);
				optionRowsWrap.appendChild(optRow);
			}
		};

		const addOptRow = document.createElement('div');
		addOptRow.className = 'tui-row';

		const newOptInput = document.createElement('input');
		newOptInput.type = 'text';
		newOptInput.className = 'tui-input';
		newOptInput.placeholder = 'Add option…';

		const pushDraftOption = () => {
			const lbl = newOptInput.value.trim();
			if (!lbl) return;
			const id = generateUniqueId(lbl, draftOptions.map((o) => o.id), 'opt');
			const color = OPTION_COLORS[draftOptions.length % OPTION_COLORS.length];
			draftOptions.push({ id, label: lbl, color });
			newOptInput.value = '';
			renderOptionRows();
			newOptInput.focus();
		};

		const addOptBtn = createButton({ label: '+ Option', onClick: pushDraftOption });
		newOptInput.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') {
				ev.preventDefault();
				ev.stopPropagation();
				pushDraftOption();
			}
		});

		addOptRow.append(newOptInput, addOptBtn);
		optionsEditor.append(optionsLabel, optionRowsWrap, addOptRow);
		renderOptionRows();

		const syncOptionsVisibility = () => {
			const needsOpts = typeSelect.value === 'select' || typeSelect.value === 'multiselect';
			optionsEditor.style.display = needsOpts ? '' : 'none';
		};
		syncOptionsVisibility();
		typeSelect.addEventListener('change', syncOptionsVisibility);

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
				.map((o) => ({ id: o.id, label: String(o.label || '').trim(), color: o.color }))
				.filter((o) => o.label.length > 0);

			const payload = {
				name: cleanName,
				icon: iconInput.value.trim() || '•',
				groupId: groupSelect.value,
				type: editing ? editing.type : typeSelect.value,
				options: cleanOpts
			};

			if (editing) {
				editingHabitId = null;
				commitCatalog(updateHabit(catalog, editing.id, payload));
			} else {
				commitCatalog(addHabit(catalog, payload));
			}
		};

		const saveBtn = createButton({
			label: editing ? 'Save Changes' : '+ Add Habit',
			variant: 'primary',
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

		form.append(row1, optionsEditor, row2);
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
			gTitle.textContent = `${group.icon} ${group.name}`;
			list.appendChild(gTitle);

			for (let i = 0; i < groupHabits.length; i++) {
				const h = groupHabits[i];
				const item = document.createElement('div');
				item.className = 'tui-list-item';

				const main = document.createElement('div');
				main.className = 'tht-list-item-main';
				main.innerHTML = `<span class="tht-habit-icon">${escapeHtml(h.icon)}</span><span>${escapeHtml(h.name)}</span><span class="tht-type-chip">${TYPE_LABELS[h.type] || h.type}</span>`;

				const acts = document.createElement('div');
				acts.className = 'tht-list-actions';

				acts.append(
					createButton({
						label: '↑',
						variant: 'ghost',
						title: 'Move up',
						disabled: i === 0,
						onClick: () => commitCatalog(reorderHabitInGroup(catalog, h.id, -1))
					}),
					createButton({
						label: '↓',
						variant: 'ghost',
						title: 'Move down',
						disabled: i === groupHabits.length - 1,
						onClick: () => commitCatalog(reorderHabitInGroup(catalog, h.id, 1))
					}),
					createButton({
						label: 'Edit',
						onClick: () => {
							editingHabitId = h.id;
							handle?.rerender();
						}
					}),
					createButton({
						label: 'Deactivate',
						onClick: () => {
							if (editingHabitId === h.id) editingHabitId = null;
							commitCatalog(setHabitActive(catalog, h.id, false));
						}
					})
				);

				item.append(main, acts);
				list.appendChild(item);
			}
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
			createRadioGroup({
				title: 'Daily Memory field',
				description: 'Displays a quick "Memory" text row at the bottom of the Activities section.',
				value: catalog.activities?.showMemory !== false,
				options: [
					{ label: 'Shown', value: true },
					{ label: 'Hidden', value: false }
				],
				onChange: (v) => commitCatalog(setActivitiesShowMemory(catalog, v))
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

		const pIcon = document.createElement('input');
		pIcon.type = 'text';
		pIcon.className = 'tui-input';
		pIcon.style.flex = '0 0 52px';
		pIcon.style.textAlign = 'center';
		pIcon.placeholder = '🕒';

		const pName = document.createElement('input');
		pName.type = 'text';
		pName.className = 'tui-input';
		pName.placeholder = 'New period (e.g. Afternoon, Late night)…';

		const submitPeriod = () => {
			const clean = pName.value.trim();
			if (!clean) { pName.focus(); return; }
			commitCatalog(addActivityPeriod(catalog, { name: clean, icon: pIcon.value.trim() || '🕒' }));
		};
		pName.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') { ev.preventDefault(); submitPeriod(); }
		});

		pRow.append(pIcon, pName, createButton({ label: '+ Add Period', variant: 'primary', onClick: submitPeriod }));
		pForm.appendChild(pRow);
		pane.appendChild(pForm);

		const pList = document.createElement('div');
		pList.className = 'tui-list';
		pList.style.marginBottom = '20px';

		const activePeriods = periods.filter((p) => p.active).sort((a, b) => a.order - b.order);
		const archivedPeriods = periods.filter((p) => !p.active);

		for (let i = 0; i < activePeriods.length; i++) {
			const p = activePeriods[i];
			const item = document.createElement('div');
			item.className = 'tui-list-item';

			const ic = document.createElement('input');
			ic.type = 'text';
			ic.className = 'tui-input';
			ic.style.flex = '0 0 52px';
			ic.style.textAlign = 'center';
			ic.value = p.icon;

			const nm = document.createElement('input');
			nm.type = 'text';
			nm.className = 'tui-input';
			nm.value = p.name;

			item.append(
				ic,
				nm,
				createButton({ label: '↑', variant: 'ghost', disabled: i === 0, onClick: () => commitCatalog(reorderActivityPeriod(catalog, p.id, -1)) }),
				createButton({ label: '↓', variant: 'ghost', disabled: i === activePeriods.length - 1, onClick: () => commitCatalog(reorderActivityPeriod(catalog, p.id, 1)) }),
				createButton({ label: 'Save', onClick: () => commitCatalog(updateActivityPeriod(catalog, p.id, { icon: ic.value, name: nm.value })) }),
				createButton({ label: 'Deactivate', onClick: () => commitCatalog(setActivityPeriodActive(catalog, p.id, false)) })
			);
			pList.appendChild(item);
		}

		for (const p of archivedPeriods) {
			const item = document.createElement('div');
			item.className = 'tui-list-item';
			const main = document.createElement('div');
			main.className = 'tht-list-item-main';
			main.innerHTML = `<span class="tht-habit-icon">${escapeHtml(p.icon)}</span><span>${escapeHtml(p.name)}</span><span class="tht-type-chip">archived</span>`;
			item.append(main, createButton({ label: 'Reactivate', onClick: () => commitCatalog(setActivityPeriodActive(catalog, p.id, true)) }));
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

		const tLabel = document.createElement('input');
		tLabel.type = 'text';
		tLabel.className = 'tui-input';
		tLabel.placeholder = 'New activity tag (e.g. Study, Coding, Gaming, Friends)…';

		const tColor = document.createElement('select');
		tColor.className = 'tui-select';
		tColor.style.flex = '0 0 100px';
		for (const c of OPTION_COLORS) {
			const co = document.createElement('option');
			co.value = c;
			co.textContent = c;
			tColor.appendChild(co);
		}

		const submitTag = () => {
			const clean = tLabel.value.trim();
			if (!clean) { tLabel.focus(); return; }
			const { catalog: next } = addActivityTag(catalog, clean, tColor.value);
			commitCatalog(next);
		};
		tLabel.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') { ev.preventDefault(); submitTag(); }
		});

		tRow.append(tLabel, tColor, createButton({ label: '+ Add Tag', variant: 'primary', onClick: submitTag }));
		tForm.appendChild(tRow);
		pane.appendChild(tForm);

		const tList = document.createElement('div');
		tList.className = 'tui-list';
		for (const tag of tags) {
			const item = document.createElement('div');
			item.className = 'tui-list-item';

			const lblIn = document.createElement('input');
			lblIn.type = 'text';
			lblIn.className = 'tui-input';
			lblIn.value = tag.label;

			const colSel = document.createElement('select');
			colSel.className = 'tui-select';
			colSel.style.flex = '0 0 100px';
			for (const c of OPTION_COLORS) {
				const co = document.createElement('option');
				co.value = c;
				co.textContent = c;
				if (tag.color === c) co.selected = true;
				colSel.appendChild(co);
			}

			item.append(
				lblIn,
				colSel,
				createButton({ label: 'Save', onClick: () => commitCatalog(updateActivityTag(catalog, tag.id, { label: lblIn.value, color: colSel.value })) }),
				createButton({ label: tag.active === false ? 'Reactivate' : 'Deactivate', onClick: () => commitCatalog(updateActivityTag(catalog, tag.id, { active: tag.active === false })) })
			);
			tList.appendChild(item);
		}
		pane.appendChild(tList);
	};

	const renderGroupsTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Groups',
				'Organize your habits into collapsible categories inside the Tracker section.'
			)
		);

		const form = document.createElement('div');
		form.className = 'tui-section-card';
		const row = document.createElement('div');
		row.className = 'tui-row';

		const iconIn = document.createElement('input');
		iconIn.type = 'text';
		iconIn.className = 'tui-input';
		iconIn.style.flex = '0 0 52px';
		iconIn.style.textAlign = 'center';
		iconIn.placeholder = '📌';

		const nameIn = document.createElement('input');
		nameIn.type = 'text';
		nameIn.className = 'tui-input';
		nameIn.placeholder = 'New group name…';

		const submitGroup = () => {
			const name = nameIn.value.trim();
			if (!name) { nameIn.focus(); return; }
			commitCatalog(addGroup(catalog, { name, icon: iconIn.value.trim() || '📌' }));
		};
		nameIn.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') { ev.preventDefault(); submitGroup(); }
		});

		row.append(iconIn, nameIn, createButton({ label: '+ Add Group', variant: 'primary', onClick: submitGroup }));
		form.appendChild(row);
		pane.appendChild(form);

		const list = document.createElement('div');
		list.className = 'tui-list';
		for (let i = 0; i < catalog.groups.length; i++) {
			const g = catalog.groups[i];
			const item = document.createElement('div');
			item.className = 'tui-list-item';

			const gIcon = document.createElement('input');
			gIcon.type = 'text';
			gIcon.className = 'tui-input';
			gIcon.style.flex = '0 0 52px';
			gIcon.style.textAlign = 'center';
			gIcon.value = g.icon;

			const gName = document.createElement('input');
			gName.type = 'text';
			gName.className = 'tui-input';
			gName.value = g.name;

			item.append(
				gIcon,
				gName,
				createButton({ label: '↑', variant: 'ghost', title: 'Move up', disabled: i === 0, onClick: () => commitCatalog(reorderGroup(catalog, g.id, -1)) }),
				createButton({ label: '↓', variant: 'ghost', title: 'Move down', disabled: i === catalog.groups.length - 1, onClick: () => commitCatalog(reorderGroup(catalog, g.id, 1)) }),
				createButton({ label: 'Save', onClick: () => commitCatalog(updateGroup(catalog, g.id, { icon: gIcon.value, name: gName.value })) })
			);
			list.appendChild(item);
		}
		pane.appendChild(list);
	};

	const renderArchivedTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Archived Habits',
				'Deactivated habits are hidden from new days while preserving all past records in your Journal.'
			)
		);

		const archived = catalog.habits.filter((h) => !h.active);
		if (archived.length === 0) {
			pane.appendChild(createEmptyHint('No deactivated habits yet.'));
			return;
		}

		const list = document.createElement('div');
		list.className = 'tui-list';

		for (const h of archived) {
			const item = document.createElement('div');
			item.className = 'tui-list-item';

			const group = catalog.groups.find((g) => g.id === h.groupId);
			const meta = [TYPE_LABELS[h.type] || h.type, group?.name, h.archivedAt ? `archived ${h.archivedAt}` : null]
				.filter(Boolean)
				.join(' · ');

			const main = document.createElement('div');
			main.className = 'tht-list-item-main';
			main.innerHTML = `<span class="tht-habit-icon">${escapeHtml(h.icon)}</span><span>${escapeHtml(h.name)}</span><span class="tht-type-chip">${escapeHtml(meta)}</span>`;

			item.append(
				main,
				createButton({ label: 'Reactivate', onClick: () => commitCatalog(setHabitActive(catalog, h.id, true)) })
			);
			list.appendChild(item);
		}
		pane.appendChild(list);
	};

	handle = openSettingsModal({
		title: 'Habit Tracker',
		iconClass: 'ti-checklist',
		navItems,
		initialTab,
		searchPlaceholder: 'Search tracker settings...',
		footerNote: 'Changes are saved automatically and preserve all history.',
		footerActions: [
			{
				label: 'Done',
				variant: 'primary',
				onClick: ({ close }) => close()
			}
		],
		ui,
		onClose: () => {
			if (activeModalHandle === handle) activeModalHandle = null;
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
