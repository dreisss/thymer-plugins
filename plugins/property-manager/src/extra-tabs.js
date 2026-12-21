/**
 * Native UI renderers for the Templates, Rearrange, and Default Values tabs
 * inside Property Manager (powered by shared/thymer-ui).
 */

import {
	escapeHtml,
	createPageHeader,
	createToggleRow,
	createEmptyHint,
	createButton,
	createIconButton,
	createSelect,
	createDragHandle,
	makeSortableList,
	renderIconHtml,
	NEUTRAL_DEFAULT_ICON
} from '../../../shared/thymer-ui/index.js';

import {
	BUILTIN_FIELD_IDS,
	SUPPORTED_FIELD_TYPES,
	discoverSharedProperties,
	generateStableId,
	normalizeDefaultRule
} from './schema.js';
import {
	collectAvailablePropertiesForTemplates,
	createTemplateFromFields,
	planTemplateApply,
	applyTemplateToCollectionConfig
} from './templates.js';
import {
	getOrderableFields,
	reorderCollectionFields
} from './rearrange.js';
import { DATE_DEFAULT_PRESETS } from './defaults.js';

/**
 * Create stateful UI controllers for Templates, Rearrange, and Default Values tabs.
 */
export function createExtraTabRenderers({
	draft,
	colSnapshots,
	getDiscovered,
	markDirty,
	refreshLiveSnapshot,
	onToast
}) {
	// Templates UI state
	let newTplName = '';
	let newTplFilter = '';
	let selectedNewTplKeys = new Set();
	let activeApplyTplId = null;
	let activeEditTplId = null;
	let editTplFilter = '';
	let applyTargetGuids = new Set();
	let confirmDeleteTplId = null;
	let applyingTemplate = false;

	// Rearrange UI state
	let rearrangeColGuid = colSnapshots[0]?.guid || '';
	let rearrangeDraftOrder = null; // { colGuid, ids: string[] }
	let savingOrder = false;

	// Defaults UI state
	let defColGuid = colSnapshots[0]?.guid || '';
	let defFieldId = '';
	let defValue = '';

	const getFieldsForCollection = (colGuid) => {
		const col = colSnapshots.find((c) => c.guid === colGuid);
		if (!col) return [];
		return (col.config?.fields || []).filter(
			(f) =>
				f &&
				f.id &&
				f.active !== false &&
				!BUILTIN_FIELD_IDS.has(f.id) &&
				SUPPORTED_FIELD_TYPES.some((t) => t.value === f.type)
		);
	};

	// =========================================================================
	// 1. Templates Tab
	// =========================================================================
	const renderTemplatesPage = (container, ctx) => {
		container.appendChild(
			createPageHeader(
				'Property Templates',
				'Assemble reusable property bundles from any available properties in your workspace and apply them to collections in one click.'
			)
		);

		const discovered = typeof getDiscovered === 'function'
			? getDiscovered()
			: discoverSharedProperties(colSnapshots, draft.properties);
		const available = collectAvailablePropertiesForTemplates(draft.properties, discovered);

		// Create Template Builder (from available properties)
		const createSec = document.createElement('div');
		createSec.className = 'tgp-section';

		const createHead = document.createElement('div');
		createHead.className = 'tgp-section-head';
		const createTitle = document.createElement('span');
		createTitle.className = 'tgp-section-title';
		const clearSelBtn = createButton({
			label: 'Clear selection',
			variant: 'ghost',
			onClick: () => {
				selectedNewTplKeys.clear();
				syncCreateControls();
				renderAvailableGrid();
			}
		});
		createHead.append(createTitle, clearSelBtn);
		createSec.appendChild(createHead);

		let saveBtn = null;
		let renderAvailableGrid = () => {};
		const syncCreateControls = () => {
			createTitle.textContent = `New Template (${selectedNewTplKeys.size} selected)`;
			clearSelBtn.style.display = selectedNewTplKeys.size > 0 ? '' : 'none';
			if (saveBtn) {
				saveBtn.textContent = selectedNewTplKeys.size > 0
					? `Save Template (${selectedNewTplKeys.size})`
					: 'Save Template';
				saveBtn.disabled = selectedNewTplKeys.size === 0;
			}
		};

		if (available.length === 0) {
			syncCreateControls();
			createSec.appendChild(createEmptyHint('No properties available yet. Create or import properties first.'));
		} else {
			const createBar = document.createElement('div');
			createBar.className = 'tgp-inline-bar';
			createBar.style.marginBottom = '8px';

			const nameInput = document.createElement('input');
			nameInput.type = 'text';
			nameInput.className = 'tui-input';
			nameInput.style.flex = '1 1 200px';
			nameInput.value = newTplName;
			nameInput.placeholder = 'Template name (e.g. Media Bundle)';
			nameInput.addEventListener('input', () => {
				newTplName = nameInput.value;
			});

			const filterInput = document.createElement('input');
			filterInput.type = 'text';
			filterInput.className = 'tui-input';
			filterInput.style.flex = '1 1 180px';
			filterInput.value = newTplFilter;
			filterInput.placeholder = 'Filter available properties…';

			saveBtn = createButton({
				label: 'Save Template',
				variant: 'primary',
				onClick: () => {
					const pickedFields = available
						.filter((a) => selectedNewTplKeys.has(a.key))
						.map((a) => a.field);
					if (pickedFields.length === 0) {
						onToast?.('Select at least one property for the template.');
						return;
					}
					const tplName = newTplName.trim() || `Template ${draft.templates.length + 1}`;
					const tpl = createTemplateFromFields(tplName, pickedFields);
					draft.templates.push(tpl);
					newTplName = '';
					newTplFilter = '';
					selectedNewTplKeys.clear();
					activeApplyTplId = tpl.id;
					activeEditTplId = null;
					applyTargetGuids = new Set();
					markDirty();
					onToast?.(`Saved template "${tpl.name}" (${tpl.fields.length} properties).`);
					ctx.rerender();
				}
			});
			syncCreateControls();

			nameInput.addEventListener('keydown', (ev) => {
				if (ev.key === 'Enter' && selectedNewTplKeys.size > 0) {
					ev.preventDefault();
					saveBtn.click();
				}
			});

			createBar.append(nameInput, filterInput, saveBtn);
			createSec.appendChild(createBar);

			const pickerGrid = document.createElement('div');
			pickerGrid.className = 'tgp-col-grid tgp-tpl-picker-grid tui-scroll';
			createSec.appendChild(pickerGrid);

			renderAvailableGrid = () => {
				const prevScroll = pickerGrid.scrollTop;
				pickerGrid.innerHTML = '';
				const q = newTplFilter.trim().toLowerCase();
				const list = q
					? available.filter((a) => a.field.label.toLowerCase().includes(q) || a.field.type.toLowerCase().includes(q))
					: available;

				if (list.length === 0) {
					pickerGrid.appendChild(createEmptyHint('No matching properties.'));
					return;
				}

				for (const item of list) {
					const isSel = selectedNewTplKeys.has(item.key);
					const typeInfo = SUPPORTED_FIELD_TYPES.find((t) => t.value === item.field.type);
					const chip = document.createElement('button');
					chip.type = 'button';
					chip.className = `tgp-col-chip${isSel ? ' is-linked' : ''}`;
					chip.innerHTML = `
						<span class="tgp-col-check" aria-hidden="true">${isSel ? '<i class="ti ti-check"></i>' : ''}</span>
						<span class="tgp-col-main">
							${renderIconHtml(item.field.icon, NEUTRAL_DEFAULT_ICON)}
							<span class="tgp-col-name">${escapeHtml(item.field.label)}</span>
						</span>
						<span class="tgp-pill">${escapeHtml(typeInfo?.label || item.field.type)}</span>
					`;
					chip.addEventListener('click', () => {
						if (selectedNewTplKeys.has(item.key)) selectedNewTplKeys.delete(item.key);
						else selectedNewTplKeys.add(item.key);
						syncCreateControls();
						renderAvailableGrid();
					});
					pickerGrid.appendChild(chip);
				}
				pickerGrid.scrollTop = prevScroll;
			};

			filterInput.addEventListener('input', () => {
				newTplFilter = filterInput.value;
				renderAvailableGrid();
			});
			renderAvailableGrid();
		}
		container.appendChild(createSec);

		// Saved templates list
		const listSec = document.createElement('div');
		listSec.className = 'tgp-section';
		listSec.innerHTML = `<div class="tgp-section-head"><span class="tgp-section-title">Saved Templates (${draft.templates.length})</span></div>`;

		if (draft.templates.length === 0) {
			listSec.appendChild(
				createEmptyHint('No templates yet. Save a collection’s properties above to reuse them anywhere.')
			);
			container.appendChild(listSec);
			return;
		}

		const list = document.createElement('div');
		list.className = 'tgp-discover-list';

		for (const tpl of draft.templates) {
			const card = document.createElement('div');
			card.className = 'tgp-tpl-card';

			const top = document.createElement('div');
			top.className = 'tgp-discover-row tgp-tpl-head';

			const left = document.createElement('div');
			left.className = 'tgp-discover-left';

			const iconEl = document.createElement('span');
			iconEl.className = 'tgp-discover-icon';
			iconEl.innerHTML = renderIconHtml(tpl.icon, 'ti-folder');

			const metaEl = document.createElement('div');
			metaEl.className = 'tgp-discover-meta';
			metaEl.style.flex = '1';

			const nameIn = document.createElement('input');
			nameIn.type = 'text';
			nameIn.className = 'tui-input tui-input-inline';
			nameIn.style.fontWeight = '600';
			nameIn.style.height = '26px';
			nameIn.style.padding = '0 6px';
			nameIn.value = tpl.name;
			nameIn.addEventListener('keydown', (ev) => {
				if (ev.key === 'Enter') {
					ev.preventDefault();
					nameIn.blur();
				}
			});
			nameIn.addEventListener('change', () => {
				const clean = nameIn.value.trim();
				if (clean && clean !== tpl.name) {
					tpl.name = clean;
					markDirty();
				} else {
					nameIn.value = tpl.name;
				}
			});

			const subEl = document.createElement('div');
			subEl.className = 'tgp-discover-sub';
			subEl.style.paddingLeft = '6px';
			subEl.textContent = `${tpl.fields.length} ${tpl.fields.length === 1 ? 'property' : 'properties'}`;

			metaEl.append(nameIn, subEl);
			left.append(iconEl, metaEl);

			const right = document.createElement('div');
			right.className = 'tgp-discover-right';

			const isEditing = activeEditTplId === tpl.id;
			right.appendChild(
				createButton({
					label: isEditing ? 'Done editing' : 'Edit fields',
					variant: 'ghost',
					onClick: () => {
						if (isEditing) {
							activeEditTplId = null;
							editTplFilter = '';
						} else {
							activeEditTplId = tpl.id;
							activeApplyTplId = null;
							editTplFilter = '';
						}
						ctx.rerender();
					}
				})
			);

			const isApplying = activeApplyTplId === tpl.id;
			right.appendChild(
				createButton({
					label: isApplying ? 'Close' : 'Apply…',
					variant: isApplying ? 'ghost' : 'default',
					onClick: () => {
						if (isApplying) {
							activeApplyTplId = null;
							applyTargetGuids = new Set();
						} else {
							activeApplyTplId = tpl.id;
							activeEditTplId = null;
							applyTargetGuids = new Set();
						}
						ctx.rerender();
					}
				})
			);

			if (confirmDeleteTplId === tpl.id) {
				right.appendChild(
					createButton({
						label: 'Confirm delete',
						variant: 'primary',
						onClick: () => {
							draft.templates = draft.templates.filter((t) => t.id !== tpl.id);
							if (activeApplyTplId === tpl.id) activeApplyTplId = null;
							confirmDeleteTplId = null;
							markDirty();
							ctx.rerender();
						}
					})
				);
			} else {
				right.appendChild(
					createIconButton({
						icon: 'ti-trash',
						title: 'Delete template',
						onClick: () => {
							confirmDeleteTplId = tpl.id;
							ctx.rerender();
						}
					})
				);
			}

			top.append(left, right);
			card.appendChild(top);

			// Field pills (click × to drop a field from the template)
			const pillsWrap = document.createElement('div');
			pillsWrap.className = 'tgp-tpl-fields';
			for (const f of tpl.fields) {
				const pill = document.createElement('span');
				pill.className = 'tgp-tpl-pill';
				pill.innerHTML = `${renderIconHtml(f.icon, NEUTRAL_DEFAULT_ICON)}<span>${escapeHtml(f.label)}</span>`;
				const rmBtn = document.createElement('button');
				rmBtn.type = 'button';
				rmBtn.className = 'tgp-tpl-pill-rm';
				rmBtn.title = `Remove ${f.label} from template`;
				rmBtn.textContent = '×';
				rmBtn.addEventListener('click', () => {
					tpl.fields = tpl.fields.filter((x) => x.id !== f.id);
					markDirty();
					ctx.rerender();
				});
				pill.appendChild(rmBtn);
				pillsWrap.appendChild(pill);
			}
			card.appendChild(pillsWrap);

			// Expandable Edit Fields panel (add/remove from all available workspace properties)
			if (isEditing) {
				const editBox = document.createElement('div');
				editBox.className = 'tgp-tpl-apply';

				const editHead = document.createElement('div');
				editHead.className = 'tgp-inline-bar';
				editHead.style.marginBottom = '8px';

				const editSearch = document.createElement('input');
				editSearch.type = 'text';
				editSearch.className = 'tui-input';
				editSearch.style.flex = '1';
				editSearch.value = editTplFilter;
				editSearch.placeholder = 'Search properties to add or remove…';
				editHead.appendChild(editSearch);
				editBox.appendChild(editHead);

				const editGrid = document.createElement('div');
				editGrid.className = 'tgp-col-grid tgp-tpl-picker-grid tui-scroll';
				editBox.appendChild(editGrid);

				const renderEditGrid = () => {
					editGrid.innerHTML = '';
					const q = editTplFilter.trim().toLowerCase();
					const list = q
						? available.filter((a) => a.field.label.toLowerCase().includes(q) || a.field.type.toLowerCase().includes(q))
						: available;
					const existingKeys = new Set(
						tpl.fields.map((f) => `${String(f.label || '').trim().toLowerCase()}::${f.type}`)
					);
					for (const item of list) {
						const hasField = existingKeys.has(item.key);
						const typeInfo = SUPPORTED_FIELD_TYPES.find((t) => t.value === item.field.type);
						const chip = document.createElement('button');
						chip.type = 'button';
						chip.className = `tgp-col-chip${hasField ? ' is-linked' : ''}`;
						chip.innerHTML = `
							<span class="tgp-col-check" aria-hidden="true">${hasField ? '<i class="ti ti-check"></i>' : ''}</span>
							<span class="tgp-col-main">
								${renderIconHtml(item.field.icon, NEUTRAL_DEFAULT_ICON)}
								<span class="tgp-col-name">${escapeHtml(item.field.label)}</span>
							</span>
							<span class="tgp-pill">${escapeHtml(typeInfo?.label || item.field.type)}</span>
						`;
						chip.addEventListener('click', () => {
							if (hasField) {
								tpl.fields = tpl.fields.filter(
									(f) => `${String(f.label || '').trim().toLowerCase()}::${f.type}` !== item.key
								);
							} else {
								tpl.fields.push(JSON.parse(JSON.stringify(item.field)));
							}
							markDirty();
							ctx.rerender();
						});
						editGrid.appendChild(chip);
					}
				};

				editSearch.addEventListener('input', () => {
					editTplFilter = editSearch.value;
					renderEditGrid();
				});
				renderEditGrid();
				card.appendChild(editBox);
			}

			// Expandable Apply to Collections panel
			if (isApplying) {
				const applyBox = document.createElement('div');
				applyBox.className = 'tgp-tpl-apply';

				const applyHead = document.createElement('div');
				applyHead.className = 'tgp-section-head';
				applyHead.innerHTML = '<span class="tgp-section-title">Select target collections</span>';

				const selectedCount = applyTargetGuids.size;
				const applyBtn = createButton({
					label: applyingTemplate
						? 'Applying…'
						: (selectedCount > 0 ? `Apply to ${selectedCount} ${selectedCount === 1 ? 'collection' : 'collections'}` : 'Select collections'),
					variant: selectedCount > 0 ? 'primary' : 'default',
					onClick: async () => {
						if (selectedCount === 0 || applyingTemplate) return;
						applyingTemplate = true;
						ctx.rerender();

						let appliedCols = 0;
						let totalAdded = 0;
						for (const guid of applyTargetGuids) {
							const snap = colSnapshots.find((c) => c.guid === guid);
							if (!snap?.api?.saveConfiguration) continue;
							refreshLiveSnapshot(snap);
							const res = applyTemplateToCollectionConfig(tpl, snap.config);
							if (!res.changed) continue;
							try {
								const ok = await snap.api.saveConfiguration(res.config);
								if (ok !== false) {
									snap.config = JSON.parse(JSON.stringify(res.config));
									appliedCols++;
									totalAdded += res.addedCount;
								}
							} catch (err) {
								console.error('[Property Manager] Template apply failed:', snap.name, err);
							}
						}

						applyingTemplate = false;
						applyTargetGuids = new Set();
						onToast?.(
							appliedCols > 0
								? `Added ${totalAdded} ${totalAdded === 1 ? 'property' : 'properties'} across ${appliedCols} ${appliedCols === 1 ? 'collection' : 'collections'}.`
								: 'Selected collections already had all template properties.'
						);
						ctx.rerender();
					}
				});
				if (selectedCount === 0 || applyingTemplate) applyBtn.disabled = true;
				applyHead.appendChild(applyBtn);
				applyBox.appendChild(applyHead);

				const grid = document.createElement('div');
				grid.className = 'tgp-col-grid';
				for (const col of colSnapshots) {
					const plan = planTemplateApply(tpl, col.config);
					const isSel = applyTargetGuids.has(col.guid);
					const chip = document.createElement('button');
					chip.type = 'button';
					chip.className = `tgp-col-chip${isSel ? ' is-linked' : ''}`;
					const badgeHtml = plan.toAdd.length > 0
						? `<span class="tgp-pill is-add">+${plan.toAdd.length}</span>`
						: '<span class="tgp-pill is-synced">Present</span>';

					chip.innerHTML = `
						<span class="tgp-col-check" aria-hidden="true">${isSel ? '<i class="ti ti-check"></i>' : ''}</span>
						<span class="tgp-col-main">
							${renderIconHtml(col.icon, 'ti-folder')}
							<span class="tgp-col-name">${escapeHtml(col.name)}</span>
						</span>
						${badgeHtml}
					`;
					chip.addEventListener('click', () => {
						if (isSel) applyTargetGuids.delete(col.guid);
						else applyTargetGuids.add(col.guid);
						ctx.rerender();
					});
					grid.appendChild(chip);
				}
				applyBox.appendChild(grid);
				card.appendChild(applyBox);
			}

			list.appendChild(card);
		}

		listSec.appendChild(list);
		container.appendChild(listSec);
	};

	// =========================================================================
	// 2. Rearrange Tab
	// =========================================================================
	const renderRearrangePage = (container, ctx) => {
		container.appendChild(
			createPageHeader(
				'Rearrange Properties',
				'Drag and drop properties to reorder them in any collection. System and archived fields stay anchored safely in place.'
			)
		);

		if (colSnapshots.length === 0) {
			container.appendChild(createEmptyHint('No collections available.'));
			return;
		}
		if (!colSnapshots.some((c) => c.guid === rearrangeColGuid)) {
			rearrangeColGuid = colSnapshots[0].guid;
		}

		const col = colSnapshots.find((c) => c.guid === rearrangeColGuid);
		const liveOrderable = getOrderableFields(col.config);
		if (!rearrangeDraftOrder || rearrangeDraftOrder.colGuid !== col.guid) {
			rearrangeDraftOrder = {
				colGuid: col.guid,
				ids: liveOrderable.map((f) => f.id)
			};
		}

		const fieldById = new Map(liveOrderable.map((f) => [f.id, f]));
		const orderedFields = rearrangeDraftOrder.ids
			.map((id) => fieldById.get(id))
			.filter(Boolean);
		const liveIds = liveOrderable.map((f) => f.id);
		const hasChanges =
			orderedFields.length === liveIds.length &&
			orderedFields.some((f, idx) => f.id !== liveIds[idx]);

		const topBar = document.createElement('div');
		topBar.className = 'tgp-inline-bar';
		topBar.style.marginBottom = '16px';

		const colSelect = createSelect({
			options: colSnapshots.map((c) => ({
				value: c.guid,
				label: c.name,
				icon: c.icon || 'ti-folder'
			})),
			value: rearrangeColGuid,
			title: 'Collection to rearrange',
			header: 'Select collection',
			onChange: (val) => {
				rearrangeColGuid = val;
				rearrangeDraftOrder = null;
				ctx.rerender();
			}
		});

		const resetBtn = createButton({
			label: 'Reset',
			variant: 'ghost',
			onClick: () => {
				rearrangeDraftOrder = { colGuid: col.guid, ids: [...liveIds] };
				ctx.rerender();
			}
		});
		if (!hasChanges || savingOrder) resetBtn.disabled = true;

		const saveBtn = createButton({
			label: savingOrder ? 'Saving…' : (hasChanges ? 'Save Order' : 'Saved'),
			variant: hasChanges ? 'primary' : 'default',
			onClick: async () => {
				if (!hasChanges || savingOrder || !col?.api?.saveConfiguration) return;
				savingOrder = true;
				ctx.rerender();

				refreshLiveSnapshot(col);
				const res = reorderCollectionFields(col.config, rearrangeDraftOrder.ids);
				if (res.changed) {
					try {
						const ok = await col.api.saveConfiguration(res.config);
						if (ok !== false) {
							col.config = JSON.parse(JSON.stringify(res.config));
							onToast?.(`Saved property order for ${col.name}.`);
						} else {
							onToast?.(`Failed to save order for ${col.name}.`);
						}
					} catch (err) {
						console.error('[Property Manager] Rearrange save failed:', col.name, err);
						onToast?.(`Failed to save order for ${col.name}.`);
					}
				}
				savingOrder = false;
				rearrangeDraftOrder = null;
				ctx.rerender();
			}
		});
		if (!hasChanges || savingOrder) saveBtn.disabled = true;

		const spacer = document.createElement('div');
		spacer.style.flex = '1';
		topBar.append(colSelect.el, spacer, resetBtn, saveBtn);
		container.appendChild(topBar);

		if (orderedFields.length === 0) {
			container.appendChild(createEmptyHint(`${col.name} has no custom properties to reorder.`));
			return;
		}

		const listEl = document.createElement('div');
		listEl.className = 'tui-native-list';
		const rowEls = [];

		for (const f of orderedFields) {
			const row = document.createElement('div');
			row.className = 'tui-native-row tgp-rearrange-row';

			const handle = createDragHandle('Drag to reorder property');
			const iconEl = document.createElement('span');
			iconEl.className = 'tgp-rearrange-icon';
			iconEl.innerHTML = renderIconHtml(f.icon, NEUTRAL_DEFAULT_ICON);

			const labelEl = document.createElement('span');
			labelEl.className = 'tgp-rearrange-label';
			labelEl.textContent = f.label;

			const typeInfo = SUPPORTED_FIELD_TYPES.find((t) => t.value === f.type);
			const pill = document.createElement('span');
			pill.className = 'tgp-pill';
			pill.textContent = typeInfo?.label || f.type;

			row.append(handle, iconEl, labelEl, pill);
			listEl.appendChild(row);
			rowEls.push(row);
		}

		if (rowEls.length > 1) {
			makeSortableList(listEl, {
				items: rowEls,
				onReorder: (fromIdx, toIdx) => {
					const nextIds = [...rearrangeDraftOrder.ids];
					const [moved] = nextIds.splice(fromIdx, 1);
					nextIds.splice(toIdx, 0, moved);
					rearrangeDraftOrder = { colGuid: col.guid, ids: nextIds };
					ctx.rerender();
				}
			});
		}

		container.appendChild(listEl);
	};

	// =========================================================================
	// 3. Default Values Tab
	// =========================================================================
	const renderDefaultsPage = (container, ctx) => {
		container.appendChild(
			createPageHeader(
				'Default Values',
				'Automatically populate empty properties whenever a new record is created in a collection. Existing values are never overwritten.'
			)
		);

		container.appendChild(
			createToggleRow({
				title: 'Enable default values on record creation',
				description: 'Runs automatically when you create a new record in any collection with rules below.',
				checked: draft.defaults.enabled !== false,
				onChange: (checked) => {
					draft.defaults.enabled = checked;
					markDirty();
					ctx.rerender();
				}
			})
		);

		// Add Rule section
		const addSec = document.createElement('div');
		addSec.className = 'tgp-section';
		addSec.innerHTML = '<div class="tgp-section-head"><span class="tgp-section-title">Add Default Rule</span></div>';

		if (colSnapshots.length === 0) {
			addSec.appendChild(createEmptyHint('No collections available.'));
		} else {
			if (!colSnapshots.some((c) => c.guid === defColGuid)) {
				defColGuid = colSnapshots[0].guid;
			}
			const colFields = getFieldsForCollection(defColGuid).filter((f) => f.type !== 'record');
			if (!colFields.some((f) => f.id === defFieldId)) {
				defFieldId = colFields[0]?.id || '';
				defValue = '';
			}
			const activeField = colFields.find((f) => f.id === defFieldId) || null;

			const addBar = document.createElement('div');
			addBar.className = 'tgp-inline-bar';

			const colSelect = createSelect({
				options: colSnapshots.map((c) => ({
					value: c.guid,
					label: c.name,
					icon: c.icon || 'ti-folder'
				})),
				value: defColGuid,
				title: 'Collection',
				header: 'Collection',
				onChange: (val) => {
					defColGuid = val;
					defFieldId = '';
					defValue = '';
					ctx.rerender();
				}
			});
			addBar.appendChild(colSelect.el);

			if (colFields.length > 0) {
				const fieldSelect = createSelect({
					options: colFields.map((f) => ({
						value: f.id,
						label: f.label,
						icon: f.icon || NEUTRAL_DEFAULT_ICON
					})),
					value: defFieldId,
					title: 'Property',
					header: 'Property',
					onChange: (val) => {
						defFieldId = val;
						defValue = '';
						ctx.rerender();
					}
				});
				addBar.appendChild(fieldSelect.el);

				if (activeField?.type === 'choice') {
					const activeChoices = (activeField.choices || []).filter((c) => c.active !== false);
					if (!activeChoices.some((c) => c.label === defValue)) {
						defValue = activeChoices[0]?.label || '';
					}
					const choiceSelect = createSelect({
						options: activeChoices.map((c) => ({
							value: c.label,
							label: c.label,
							icon: c.icon || NEUTRAL_DEFAULT_ICON
						})),
						value: defValue,
						title: 'Default option',
						header: 'Default option',
						onChange: (val) => {
							defValue = val;
						}
					});
					addBar.appendChild(choiceSelect.el);
				} else if (activeField?.type === 'datetime') {
					if (!DATE_DEFAULT_PRESETS.some((p) => p.value === defValue)) {
						defValue = 'today';
					}
					const dateSelect = createSelect({
						options: DATE_DEFAULT_PRESETS,
						value: defValue,
						title: 'Default date',
						header: 'Default date',
						onChange: (val) => {
							defValue = val;
						}
					});
					addBar.appendChild(dateSelect.el);
				} else if (activeField) {
					const valInput = document.createElement('input');
					valInput.type = activeField.type === 'number' ? 'number' : 'text';
					valInput.className = 'tui-input';
					valInput.style.flex = '1';
					valInput.value = defValue;
					valInput.placeholder =
						activeField.type === 'hashtag'
							? 'Tags (comma-separated)'
							: 'Default value…';
					valInput.addEventListener('input', () => {
						defValue = valInput.value;
					});
					addBar.appendChild(valInput);
				}

				const addRuleBtn = createButton({
					label: 'Add Rule',
					variant: 'primary',
					onClick: () => {
						if (!activeField || !String(defValue || '').trim()) return;
						const existingIdx = draft.defaults.rules.findIndex(
							(r) => r.collectionGuid === defColGuid && r.fieldId === activeField.id
						);
						const nextRule = normalizeDefaultRule({
							id: existingIdx !== -1 ? draft.defaults.rules[existingIdx].id : generateStableId('DEF', 10),
							collectionGuid: defColGuid,
							fieldId: activeField.id,
							fieldLabel: activeField.label,
							fieldType: activeField.type,
							value: String(defValue).trim(),
							enabled: true
						});
						if (existingIdx !== -1) {
							draft.defaults.rules[existingIdx] = nextRule;
						} else {
							draft.defaults.rules.push(nextRule);
						}
						markDirty();
						ctx.rerender();
					}
				});
				addBar.appendChild(addRuleBtn);
			}

			addSec.appendChild(addBar);
		}
		container.appendChild(addSec);

		// Configured Rules list
		const rulesSec = document.createElement('div');
		rulesSec.className = 'tgp-section';
		rulesSec.innerHTML = `<div class="tgp-section-head"><span class="tgp-section-title">Active Rules (${draft.defaults.rules.length})</span></div>`;

		if (draft.defaults.rules.length === 0) {
			rulesSec.appendChild(
				createEmptyHint('No default rules configured yet. Add one above (e.g. Books · Status → Not Started).')
			);
			container.appendChild(rulesSec);
			return;
		}

		const list = document.createElement('div');
		list.className = 'tgp-discover-list';

		for (const rule of draft.defaults.rules) {
			const col = colSnapshots.find((c) => c.guid === rule.collectionGuid);
			const row = document.createElement('div');
			row.className = `tgp-discover-row${rule.enabled === false ? ' tgp-muted-row' : ''}`;

			const left = document.createElement('div');
			left.className = 'tgp-discover-left';
			const displayVal =
				rule.fieldType === 'datetime'
					? (DATE_DEFAULT_PRESETS.find((p) => p.value === rule.value)?.label || rule.value)
					: rule.value;

			left.innerHTML = `
				<span class="tgp-discover-icon">${renderIconHtml(col?.icon, 'ti-folder')}</span>
				<div class="tgp-discover-meta">
					<div class="tgp-discover-title">
						<span>${escapeHtml(col?.name || 'Collection')}</span>
						<span class="tgp-inline-sep">·</span>
						<span>${escapeHtml(rule.fieldLabel)}</span>
						<span class="tgp-pill is-synced">${escapeHtml(displayVal)}</span>
					</div>
					<div class="tgp-discover-sub">${escapeHtml(rule.fieldType)}</div>
				</div>
			`;

			const right = document.createElement('div');
			right.className = 'tgp-discover-right';

			right.appendChild(
				createIconButton({
					icon: rule.enabled === false ? 'ti-refresh' : 'ti-circle-minus',
					title: rule.enabled === false ? 'Enable rule' : 'Disable rule',
					onClick: () => {
						rule.enabled = rule.enabled === false;
						markDirty();
						ctx.rerender();
					}
				})
			);
			right.appendChild(
				createIconButton({
					icon: 'ti-trash',
					title: 'Delete rule',
					onClick: () => {
						draft.defaults.rules = draft.defaults.rules.filter((r) => r.id !== rule.id);
						markDirty();
						ctx.rerender();
					}
				})
			);

			row.append(left, right);
			list.appendChild(row);
		}

		rulesSec.appendChild(list);
		container.appendChild(rulesSec);
	};

	return {
		renderTemplatesPage,
		renderRearrangePage,
		renderDefaultsPage
	};
}
