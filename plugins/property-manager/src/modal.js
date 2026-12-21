/**
 * Centralized Settings Modal UI for Global Properties (powered by shared/thymer-ui).
 *
 * Follows AGENTS.md standards:
 * - Zero raw browser <select> or OS controls.
 * - Layered Escape (popover -> modal) & scroll lock handled by openSettingsModal.
 * - Pointer-based drag-and-drop (makeSortableList + createDragHandle) for choice ordering.
 * - Never triggers pluginApi.saveConfiguration() on every edit; flushes once on modal close.
 * - Synchronizes collections explicitly when the user clicks Sync / Sync All.
 */

import {
	openSettingsModal,
	escapeHtml,
	createPageHeader,
	createToggleRow,
	createEmptyHint,
	createButton,
	createIconButton,
	createSelect,
	createIconPicker,
	createColorIconPicker,
	createDragHandle,
	makeSortableList,
	renderIconHtml,
	NEUTRAL_DEFAULT_ICON
} from '../../../shared/thymer-ui/index.js';

import { ALL_ENUM_COLOR_NAMES, enumCodeToName, enumNameToCode } from './colors.js';
import {
	SUPPORTED_FIELD_TYPES,
	cloneConfig,
	defaultIconForType,
	discoverSharedProperties,
	generateStableId,
	normalizeChoice,
	normalizeDefaultRule,
	normalizeGlobalProperty
} from './schema.js';
import { DATE_DEFAULT_PRESETS } from './defaults.js';
import {
	buildBatchedSyncPlan,
	findMatchingFieldIndex,
	formatSyncSummary,
	inspectPropertySyncStatus,
	pullFromCollectionField
} from './sync.js';
import { ensureGlobalPropertiesStyles } from './styles.js';
import { createExtraTabRenderers } from './extra-tabs.js';

const TAB_DISCOVER = '__discover__';
const TAB_NEW = '__new__';
const TAB_TEMPLATES = '__templates__';
const TAB_REARRANGE = '__rearrange__';
const TAB_DEFAULTS = '__defaults__';
const TAB_ARCHIVED = '__archived__';

/**
 * Open the Global Properties management modal.
 *
 * @param {{
 *   config: {version: number, properties: object[]},
 *   collections: Array<{guid: string, name: string, icon: string, config: object, api: any}>,
 *   onSaveConfig: (nextConfig: object) => void,
 *   onToast?: (msg: string, type?: string) => void,
 *   ui?: any
 * }} opts
 * @returns {{close: () => void}}
 */
export function openGlobalPropertiesModal({
	config,
	collections,
	onSaveConfig,
	onToast,
	ui
}) {
	ensureGlobalPropertiesStyles(ui);

	const draft = cloneConfig(config);
	let configDirty = false;
	let syncing = false;
	let confirmDeletePropId = null;

	// Persistent Discover & Import filter state
	let discoverQuery = '';
	let discoverType = 'all';
	let discoverFilter = 'all'; // 'all' | 'unmanaged' | 'drift' | 'shared' | 'with_options'
	let refocusAddOptionForPropId = null;

	// Local mutable snapshot of workspace collections (updated immediately after Sync)
	const colSnapshots = (collections || []).map((c) => ({
		guid: c.guid,
		name: c.name || c.config?.name || 'Collection',
		icon: c.icon || c.config?.icon || 'ti-folder',
		config: JSON.parse(JSON.stringify(c.config || {})),
		api: c.api
	}));

	const markDirty = () => {
		configDirty = true;
	};

	const getActiveProps = () => draft.properties.filter((p) => !p.archived);
	const getArchivedProps = () => draft.properties.filter((p) => p.archived);

	// Per-render cache so nav, footer, and active page share one lightweight scan
	let renderCache = null;
	const rebuildRenderCache = () => {
		const activeProps = getActiveProps();
		const statusByPropId = new Map();
		const pendingCols = new Set();

		for (const prop of activeProps) {
			const statusMap = inspectPropertySyncStatus(colSnapshots, prop);
			let pendingCount = 0;
			for (const guid of prop.collections || []) {
				const st = statusMap.get(guid);
				if (st && st.changed) {
					pendingCount++;
					pendingCols.add(guid);
				}
			}
			statusByPropId.set(prop.id, { statusMap, pendingCount });
		}

		renderCache = {
			discovered: discoverSharedProperties(colSnapshots, draft.properties),
			statusByPropId,
			totalPendingCols: pendingCols.size
		};
	};
	rebuildRenderCache();

	const getPropStatus = (prop) => {
		const cached = renderCache?.statusByPropId.get(prop.id);
		if (cached) return cached;
		const statusMap = inspectPropertySyncStatus(colSnapshots, prop);
		let pendingCount = 0;
		for (const guid of prop.collections || []) {
			const st = statusMap.get(guid);
			if (st && st.changed) pendingCount++;
		}
		return { statusMap, pendingCount };
	};

	const getTotalPendingCollections = () => renderCache?.totalPendingCols || 0;

	const refreshLiveSnapshot = (snap) => {
		if (!snap?.api?.getConfiguration) return;
		try {
			const live = snap.api.getConfiguration();
			if (live && typeof live === 'object') {
				snap.config = JSON.parse(JSON.stringify(live));
			}
		} catch {}
	};

	const runSync = async (propsToSync, ctx) => {
		if (syncing) return;

		// Fresh read from each linked collection right before computing the sync plan
		const targetGuids = new Set();
		for (const p of propsToSync || []) {
			if (!p || p.archived) continue;
			for (const g of p.collections || []) targetGuids.add(g);
		}
		for (const snap of colSnapshots) {
			if (targetGuids.has(snap.guid)) refreshLiveSnapshot(snap);
		}

		const plan = buildBatchedSyncPlan(colSnapshots, propsToSync);
		if (plan.length === 0) {
			onToast?.('All linked collections are already in sync.');
			return;
		}
		syncing = true;
		ctx.rerender();

		let savedCount = 0;
		const failed = [];
		for (const item of plan) {
			const snap = colSnapshots.find((c) => c.guid === item.guid);
			if (!snap?.api?.saveConfiguration) {
				failed.push(item.name);
				continue;
			}
			try {
				const ok = await snap.api.saveConfiguration(item.nextConfig);
				if (ok === false) {
					failed.push(item.name);
				} else {
					snap.config = JSON.parse(JSON.stringify(item.nextConfig));
					savedCount++;
				}
			} catch (err) {
				console.error('[Global Properties] Failed to sync collection:', item.name, err);
				failed.push(item.name);
			}
		}

		syncing = false;
		if (failed.length === 0) {
			onToast?.(
				`Synced ${savedCount} ${savedCount === 1 ? 'collection' : 'collections'}.`
			);
		} else {
			onToast?.(
				`Synced ${savedCount}; failed on ${failed.join(', ')}.`,
				'warning'
			);
		}
		ctx.rerender();
	};

	const buildNavItems = () => {
		const items = [];
		const discovered = renderCache?.discovered || [];
		const unmanagedCount = discovered.filter((d) => !d.alreadyManaged).length;

		items.push({
			id: TAB_DISCOVER,
			group: 'Workspace',
			label: 'Discover & Import',
			icon: 'ti-sparkles',
			keywords: 'import scan collections drift',
			badge: unmanagedCount > 0 ? unmanagedCount : null
		});
		items.push({
			id: TAB_NEW,
			group: 'Workspace',
			label: 'New Property',
			icon: 'ti-plus',
			keywords: 'create add new choice'
		});
		items.push({
			id: TAB_TEMPLATES,
			group: 'Tools',
			label: 'Templates',
			icon: 'ti-folder',
			keywords: 'bundles sets copy template apply',
			badge: draft.templates.length > 0 ? draft.templates.length : null
		});
		items.push({
			id: TAB_REARRANGE,
			group: 'Tools',
			label: 'Rearrange',
			icon: 'ti-list',
			keywords: 'reorder sort order fields drag'
		});
		items.push({
			id: TAB_DEFAULTS,
			group: 'Tools',
			label: 'Default Values',
			icon: 'ti-flag',
			keywords: 'defaults auto fill create rule',
			badge: draft.defaults.rules.length > 0 ? draft.defaults.rules.length : null
		});

		for (const prop of getActiveProps()) {
			const { pendingCount } = getPropStatus(prop);
			items.push({
				id: `prop:${prop.id}`,
				group: 'Global Properties',
				label: prop.label,
				icon: prop.icon || defaultIconForType(prop.type),
				keywords: `${prop.type} ${prop.choices?.map((c) => c.label).join(' ') || ''}`,
				badge: pendingCount > 0 ? pendingCount : null
			});
		}

		const archivedCount = getArchivedProps().length;
		items.push({
			id: TAB_ARCHIVED,
			group: 'Archive',
			label: 'Archived',
			icon: 'ti-archive',
			keywords: 'restore delete archived',
			badge: archivedCount > 0 ? archivedCount : null
		});

		return items;
	};

	const renderDiscoverPage = (container, ctx) => {
		container.appendChild(
			createPageHeader(
				'Discover & Import',
				'Properties detected across your collections (A–Z). Filter by name, option, or type and import in one click.'
			)
		);

		const discovered = renderCache?.discovered || [];
		if (discovered.length === 0) {
			container.appendChild(
				createEmptyHint('No custom properties found in your workspace collections yet.')
			);
			return;
		}

		// Quick filter bar (kept outside listHost so typing never loses focus)
		const filterBar = document.createElement('div');
		filterBar.className = 'tgp-filter-bar';

		const searchInput = document.createElement('input');
		searchInput.type = 'text';
		searchInput.className = 'tui-input tgp-filter-search';
		searchInput.value = discoverQuery;
		searchInput.placeholder = 'Search by property, option, or collection…';

		const presentTypes = new Set(discovered.map((d) => d.type));
		const typeOptions = [
			{ value: 'all', label: 'All types', icon: 'ti-filter' },
			...SUPPORTED_FIELD_TYPES.filter((t) => presentTypes.has(t.value))
		];
		if (discoverType !== 'all' && !presentTypes.has(discoverType)) {
			discoverType = 'all';
		}

		const typeSelect = createSelect({
			options: typeOptions,
			value: discoverType,
			title: 'Filter by type',
			header: 'Filter by type',
			onChange: (val) => {
				discoverType = val;
				renderDiscoverList();
			}
		});

		const quickFilterSelect = createSelect({
			options: [
				{ value: 'all', label: 'All properties', icon: 'ti-list' },
				{ value: 'unmanaged', label: 'Not managed yet', icon: 'ti-sparkles' },
				{ value: 'drift', label: 'Out of sync', icon: 'ti-refresh' },
				{ value: 'shared', label: 'Shared (2+ cols)', icon: 'ti-folder' },
				{ value: 'with_options', label: 'Has options', icon: 'ti-tag' }
			],
			value: discoverFilter,
			title: 'Quick filter',
			header: 'Filter properties',
			onChange: (val) => {
				discoverFilter = val;
				renderDiscoverList();
			}
		});

		filterBar.append(searchInput, typeSelect.el, quickFilterSelect.el);
		container.appendChild(filterBar);

		const metaBar = document.createElement('div');
		metaBar.className = 'tgp-filter-meta';
		const countEl = document.createElement('span');
		countEl.className = 'tgp-filter-count';
		const metaActions = document.createElement('div');
		metaActions.className = 'tgp-section-actions';
		metaBar.append(countEl, metaActions);
		container.appendChild(metaBar);

		const listHost = document.createElement('div');
		listHost.className = 'tgp-discover-list';
		container.appendChild(listHost);

		const renderDiscoverList = () => {
			listHost.innerHTML = '';
			metaActions.innerHTML = '';
			const q = discoverQuery.trim().toLowerCase();
			const hasActiveFilters = Boolean(q || discoverType !== 'all' || discoverFilter !== 'all');

			const unmanagedShared = discovered.filter(
				(d) => !d.alreadyManaged && d.collections.length >= 2
			);
			if (unmanagedShared.length > 0) {
				metaActions.appendChild(
					createButton({
						label: `Manage all shared (${unmanagedShared.length})`,
						variant: 'ghost',
						onClick: () => {
							for (const item of unmanagedShared) {
								draft.properties.push(normalizeGlobalProperty(item.mergedProperty));
							}
							markDirty();
							onToast?.(`Added ${unmanagedShared.length} shared properties.`);
							ctx.rerender();
						}
					})
				);
			}
			if (hasActiveFilters) {
				metaActions.appendChild(
					createButton({
						label: 'Clear filters',
						variant: 'ghost',
						onClick: () => {
							discoverQuery = '';
							discoverType = 'all';
							discoverFilter = 'all';
							searchInput.value = '';
							typeSelect.setValue('all');
							quickFilterSelect.setValue('all');
							renderDiscoverList();
						}
					})
				);
			}

			const filtered = discovered.filter((item) => {
				if (discoverType !== 'all' && item.type !== discoverType) return false;
				if (discoverFilter === 'unmanaged' && item.alreadyManaged) return false;
				if (discoverFilter === 'drift' && !item.hasDrift) return false;
				if (discoverFilter === 'shared' && item.collections.length < 2) return false;
				if (
					discoverFilter === 'with_options' &&
					(item.type !== 'choice' || (item.mergedProperty.choices || []).length === 0)
				) {
					return false;
				}
				if (q) {
					const labelMatch = item.label.toLowerCase().includes(q);
					const colMatch = item.collections.some((c) => c.name.toLowerCase().includes(q));
					const optMatch =
						item.type === 'choice' &&
						(item.mergedProperty.choices || []).some((ch) =>
							String(ch.label || '').toLowerCase().includes(q)
						);
					if (!labelMatch && !colMatch && !optMatch) return false;
				}
				return true;
			});

			countEl.textContent =
				filtered.length === discovered.length
					? `Showing ${discovered.length} ${discovered.length === 1 ? 'property' : 'properties'}`
					: `Showing ${filtered.length} of ${discovered.length} properties`;

			if (filtered.length === 0) {
				listHost.appendChild(
					createEmptyHint('No properties match your current filters.')
				);
				return;
			}

			for (const item of filtered) {
				const row = document.createElement('div');
				row.className = 'tgp-discover-row';

				const left = document.createElement('div');
				left.className = 'tgp-discover-left';

				const iconBox = document.createElement('span');
				iconBox.className = 'tgp-discover-icon';
				iconBox.innerHTML = renderIconHtml(item.icon, NEUTRAL_DEFAULT_ICON);

				const meta = document.createElement('div');
				meta.className = 'tgp-discover-meta';

				const title = document.createElement('div');
				title.className = 'tgp-discover-title';
				const typeInfo = SUPPORTED_FIELD_TYPES.find((t) => t.value === item.type);
				title.innerHTML = `
					<span>${escapeHtml(item.label)}</span>
					<span class="tgp-pill">${escapeHtml(typeInfo?.label || item.type)}</span>
					${item.hasDrift ? '<span class="tgp-pill is-drift">Out of sync</span>' : ''}
				`;

				const sub = document.createElement('div');
				sub.className = 'tgp-discover-sub';
				const colNames = item.collections.map((c) => c.name).join(', ');
				const choiceCount = item.type === 'choice' ? `${item.mergedProperty.choices.length} options · ` : '';
				sub.textContent = `${choiceCount}${item.collections.length} ${item.collections.length === 1 ? 'collection' : 'collections'}: ${colNames}`;

				meta.append(title, sub);
				left.append(iconBox, meta);

				const right = document.createElement('div');
				right.className = 'tgp-discover-right';

				if (item.alreadyManaged) {
					const managed = draft.properties.find(
						(p) =>
							!p.archived &&
							(p.fieldId === item.fieldId ||
								(p.label.trim().toLowerCase() === item.label.trim().toLowerCase() &&
									p.type === item.type))
					);
					right.appendChild(
						createButton({
							label: 'Open',
							variant: 'ghost',
							onClick: () => {
								if (managed) ctx.setTab(`prop:${managed.id}`);
							}
						})
					);
				} else {
					right.appendChild(
						createButton({
							label: 'Manage',
							variant: 'primary',
							onClick: () => {
								const created = normalizeGlobalProperty(item.mergedProperty);
								draft.properties.push(created);
								markDirty();
								onToast?.(`"${created.label}" added to Global Properties.`);
								ctx.rerender();
							}
						})
					);
				}

				row.append(left, right);
				listHost.appendChild(row);
			}
		};

		searchInput.addEventListener('input', () => {
			discoverQuery = searchInput.value;
			renderDiscoverList();
		});

		renderDiscoverList();
	};

	const renderNewPropertyPage = (container, ctx) => {
		container.appendChild(
			createPageHeader(
				'New Global Property',
				'Create a shared property and link it to any number of collections.'
			)
		);

		let newLabel = '';
		let newType = 'choice';
		let newIcon = defaultIconForType('choice');
		let newMany = false;

		const form = document.createElement('div');
		form.className = 'tgp-form-grid';

		const bar = document.createElement('div');
		bar.className = 'tgp-prop-bar';

		const iconPicker = createIconPicker({
			value: newIcon,
			fallbackIcon: NEUTRAL_DEFAULT_ICON,
			title: 'Property icon',
			onChange: (nextIcon) => {
				newIcon = nextIcon;
			}
		});

		const nameInput = document.createElement('input');
		nameInput.type = 'text';
		nameInput.className = 'tui-input tgp-prop-name';
		nameInput.placeholder = 'Property name (e.g. Status, Priority, Genre)';
		nameInput.addEventListener('input', () => {
			newLabel = nameInput.value;
		});

		const typeSelect = createSelect({
			options: SUPPORTED_FIELD_TYPES,
			value: newType,
			title: 'Property type',
			header: 'Property type',
			onChange: (val) => {
				newType = val;
				newIcon = defaultIconForType(val);
				iconPicker.setValue(newIcon);
			}
		});

		bar.append(iconPicker.el, nameInput, typeSelect.el);
		form.appendChild(bar);

		form.appendChild(
			createToggleRow({
				title: 'Allow multiple values',
				description: 'Enable multi-select for Choice, Tags, or Relation properties.',
				checked: newMany,
				onChange: (checked) => {
					newMany = checked;
				}
			})
		);

		const actions = document.createElement('div');
		actions.style.display = 'flex';
		actions.style.justifyContent = 'flex-end';
		actions.style.marginTop = '8px';

		const createProp = () => {
			const clean = newLabel.trim();
			if (!clean) {
				nameInput.focus();
				return;
			}
			const created = normalizeGlobalProperty({
				id: generateStableId('GP', 10),
				fieldId: generateStableId('F', 14),
				label: clean,
				type: newType,
				icon: newIcon,
				many: newMany,
				collections: [],
				choices: newType === 'choice'
					? [normalizeChoice({ label: 'Option 1', color: '4', active: true })]
					: [],
				updateViewQueries: true,
				archived: false
			});
			draft.properties.push(created);
			markDirty();
			ctx.setTab(`prop:${created.id}`);
		};

		nameInput.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') {
				ev.preventDefault();
				createProp();
			}
		});

		actions.appendChild(
			createButton({
				label: 'Create Property',
				variant: 'primary',
				onClick: createProp
			})
		);

		form.appendChild(actions);
		container.appendChild(form);
		setTimeout(() => nameInput.focus(), 0);
	};

	const renderPropertyPage = (prop, container, ctx) => {
		const { statusMap, pendingCount } = getPropStatus(prop);
		const linkedCount = prop.collections.length;

		// 1. Property Header Bar (Icon + Name + Type badge + Archive button)
		const headerBar = document.createElement('div');
		headerBar.className = 'tgp-prop-bar';

		const iconPicker = createIconPicker({
			value: prop.icon,
			fallbackIcon: NEUTRAL_DEFAULT_ICON,
			title: 'Change property icon',
			onChange: (nextIcon) => {
				prop.icon = nextIcon;
				markDirty();
				ctx.rerender();
			}
		});

		const nameInput = document.createElement('input');
		nameInput.type = 'text';
		nameInput.className = 'tui-input tgp-prop-name';
		nameInput.value = prop.label;
		nameInput.placeholder = 'Property name';
		nameInput.addEventListener('keydown', (ev) => {
			if (ev.key === 'Enter') {
				ev.preventDefault();
				nameInput.blur();
			}
		});
		nameInput.addEventListener('change', () => {
			const trimmed = nameInput.value.trim();
			if (trimmed && trimmed !== prop.label) {
				prop.label = trimmed;
				markDirty();
				ctx.rerender();
			} else {
				nameInput.value = prop.label;
			}
		});

		const typeInfo = SUPPORTED_FIELD_TYPES.find((t) => t.value === prop.type);
		const typeBadge = document.createElement('span');
		typeBadge.className = 'tgp-pill';
		typeBadge.textContent = typeInfo?.label || prop.type;

		const archiveBtn = createIconButton({
			icon: 'ti-archive',
			title: 'Archive global property (keeps collection fields untouched)',
			onClick: () => {
				prop.archived = true;
				markDirty();
				const nextActive = getActiveProps()[0];
				ctx.setTab(nextActive ? `prop:${nextActive.id}` : TAB_DISCOVER);
			}
		});

		headerBar.append(iconPicker.el, nameInput, typeBadge, archiveBtn);
		container.appendChild(headerBar);

		// 2. Sync Status Bar + Pending Diff Preview
		const syncBox = document.createElement('div');
		syncBox.className = 'tgp-sync-box';

		const syncBar = document.createElement('div');
		syncBar.className = 'tgp-sync-bar';

		const syncInfo = document.createElement('div');
		if (linkedCount === 0) {
			syncInfo.className = 'tgp-sync-info is-empty';
			syncInfo.innerHTML = `<i class="ti ti-help" aria-hidden="true"></i><span>Select at least one collection below to synchronize.</span>`;
		} else if (pendingCount === 0) {
			syncInfo.className = 'tgp-sync-info is-synced';
			syncInfo.innerHTML = `<i class="ti ti-check" aria-hidden="true"></i><span>In sync across ${linkedCount} ${linkedCount === 1 ? 'collection' : 'collections'}.</span>`;
		} else {
			syncInfo.className = 'tgp-sync-info is-pending';
			syncInfo.innerHTML = `<i class="ti ti-refresh" aria-hidden="true"></i><span>${pendingCount} of ${linkedCount} linked ${linkedCount === 1 ? 'collection has' : 'collections have'} pending updates.</span>`;
		}

		const syncBtn = createButton({
			label: syncing
				? 'Syncing…'
				: (pendingCount > 0 ? `Sync to ${pendingCount} ${pendingCount === 1 ? 'collection' : 'collections'}` : 'Synced'),
			variant: pendingCount > 0 ? 'primary' : 'default',
			onClick: () => {
				if (pendingCount > 0 && !syncing) runSync([prop], ctx);
			}
		});
		if (pendingCount === 0 || syncing) syncBtn.disabled = true;

		syncBar.append(syncInfo, syncBtn);
		syncBox.appendChild(syncBar);

		if (pendingCount > 0) {
			const diffList = document.createElement('div');
			diffList.className = 'tgp-diff-list';
			for (const col of colSnapshots) {
				if (!prop.collections.includes(col.guid)) continue;
				const st = statusMap.get(col.guid);
				if (!st || !st.changed) continue;
				const desc = formatSyncSummary(st.summary) || 'Updates pending';
				const item = document.createElement('div');
				item.className = 'tgp-diff-item';
				item.innerHTML = `
					<span class="tgp-diff-col">${renderIconHtml(col.icon, 'ti-folder')}<span>${escapeHtml(col.name)}</span></span>
					<span class="tgp-diff-desc">${escapeHtml(desc)}</span>
				`;
				diffList.appendChild(item);
			}
			syncBox.appendChild(diffList);
		}

		container.appendChild(syncBox);

		// 3. Choices Section (for type === 'choice')
		if (prop.type === 'choice') {
			const choicesSec = document.createElement('div');
			choicesSec.className = 'tgp-section';

			const head = document.createElement('div');
			head.className = 'tgp-section-head';
			head.innerHTML = `<span class="tgp-section-title">Options (${prop.choices.filter((c) => c.active !== false).length})</span>`;
			choicesSec.appendChild(head);

			const activeChoices = prop.choices.filter((c) => c.active !== false);
			const archivedChoices = prop.choices.filter((c) => c.active === false);

			const listEl = document.createElement('div');
			listEl.className = 'tui-native-list';
			const rowEls = [];

			for (const choice of activeChoices) {
				const row = document.createElement('div');
				row.className = 'tui-native-row';

				const handle = createDragHandle('Drag to reorder option');

				const ciPicker = createColorIconPicker({
					color: enumCodeToName(choice.color),
					icon: choice.icon || NEUTRAL_DEFAULT_ICON,
					colors: ALL_ENUM_COLOR_NAMES,
					showColor: true,
					fallbackIcon: NEUTRAL_DEFAULT_ICON,
					title: 'Option color & icon',
					onChange: ({ color, icon }) => {
						choice.color = enumNameToCode(color);
						choice.icon = icon === NEUTRAL_DEFAULT_ICON ? '' : icon;
						markDirty();
						ctx.rerender();
					}
				});

				const input = document.createElement('input');
				input.type = 'text';
				input.className = 'tui-input tui-input-inline';
				input.value = choice.label;
				input.placeholder = 'Option label';
				input.addEventListener('keydown', (ev) => {
					if (ev.key === 'Enter') {
						ev.preventDefault();
						input.blur();
					}
				});
				input.addEventListener('change', () => {
					const nextLabel = input.value.trim();
					if (nextLabel && nextLabel !== choice.label) {
						choice.label = nextLabel;
						markDirty();
						ctx.rerender();
					} else {
						input.value = choice.label;
					}
				});

				const actions = document.createElement('div');
				actions.className = 'tui-native-row-actions';

				actions.appendChild(
					createIconButton({
						icon: 'ti-archive',
						title: 'Archive option (preserves historical records)',
						onClick: () => {
							choice.active = false;
							markDirty();
							ctx.rerender();
						}
					})
				);

				row.append(handle, ciPicker.el, input, actions);
				listEl.appendChild(row);
				rowEls.push(row);
			}

			if (rowEls.length > 1) {
				makeSortableList(listEl, {
					items: rowEls,
					onReorder: (fromIdx, toIdx) => {
						const reorderedActive = [...activeChoices];
						const [moved] = reorderedActive.splice(fromIdx, 1);
						reorderedActive.splice(toIdx, 0, moved);
						prop.choices = [...reorderedActive, ...archivedChoices];
						markDirty();
						ctx.rerender();
					}
				});
			}

			if (activeChoices.length === 0) {
				choicesSec.appendChild(createEmptyHint('No active options yet. Add one below.'));
			} else {
				choicesSec.appendChild(listEl);
			}

			// Quick add option row
			const addRow = document.createElement('div');
			addRow.className = 'tui-add-inline-row tgp-add-row';
			const addInput = document.createElement('input');
			addInput.type = 'text';
			addInput.className = 'tui-input';
			addInput.placeholder = 'Add option…';

			const addOption = (keepFocus = false) => {
				const label = addInput.value.trim();
				if (!label) return;
				const nextColorCode = ALL_ENUM_COLOR_NAMES[prop.choices.length % ALL_ENUM_COLOR_NAMES.length];
				prop.choices.push(
					normalizeChoice({
						id: generateStableId('C', 13),
						label,
						color: nextColorCode,
						icon: '',
						active: true
					})
				);
				if (keepFocus) refocusAddOptionForPropId = prop.id;
				markDirty();
				ctx.rerender();
			};

			addInput.addEventListener('keydown', (ev) => {
				if (ev.key === 'Enter') {
					ev.preventDefault();
					addOption(true);
				}
			});

			addRow.append(
				addInput,
				createButton({
					label: 'Add',
					variant: 'default',
					onClick: () => addOption(true)
				})
			);
			choicesSec.appendChild(addRow);

			if (refocusAddOptionForPropId === prop.id) {
				refocusAddOptionForPropId = null;
				setTimeout(() => addInput.focus(), 0);
			}

			// Archived options sub-section (if any)
			if (archivedChoices.length > 0) {
				const archBox = document.createElement('div');
				archBox.className = 'tgp-archived-box';

				const archHead = document.createElement('div');
				archHead.className = 'tgp-section-head';
				archHead.innerHTML = `<span class="tgp-section-title">Archived Options (${archivedChoices.length})</span>`;
				archBox.appendChild(archHead);

				const archList = document.createElement('div');
				archList.className = 'tui-native-list';
				for (const choice of archivedChoices) {
					const row = document.createElement('div');
					row.className = 'tui-native-row tgp-muted-row';

					const labelSpan = document.createElement('span');
					labelSpan.style.flex = '1';
					labelSpan.style.fontSize = '13px';
					labelSpan.textContent = choice.label;

					const restoreBtn = createIconButton({
						icon: 'ti-refresh',
						title: 'Restore option',
						onClick: () => {
							choice.active = true;
							markDirty();
							ctx.rerender();
						}
					});

					row.append(labelSpan, restoreBtn);
					archList.appendChild(row);
				}
				archBox.appendChild(archList);
				choicesSec.appendChild(archBox);
			}

			container.appendChild(choicesSec);
		}

		// 4. Linked Collections Section
		const colSec = document.createElement('div');
		colSec.className = 'tgp-section';

		const colHead = document.createElement('div');
		colHead.className = 'tgp-section-head';
		const colTitle = document.createElement('span');
		colTitle.className = 'tgp-section-title';
		colTitle.textContent = `Linked Collections (${linkedCount}/${colSnapshots.length})`;

		const colActions = document.createElement('div');
		colActions.className = 'tgp-section-actions';
		colActions.append(
			createButton({
				label: 'Select all',
				variant: 'ghost',
				onClick: () => {
					prop.collections = colSnapshots.map((c) => c.guid);
					markDirty();
					ctx.rerender();
				}
			}),
			createButton({
				label: 'Clear',
				variant: 'ghost',
				onClick: () => {
					prop.collections = [];
					markDirty();
					ctx.rerender();
				}
			})
		);
		colHead.append(colTitle, colActions);
		colSec.appendChild(colHead);

		const colGrid = document.createElement('div');
		colGrid.className = 'tgp-col-grid';

		for (const col of colSnapshots) {
			const isLinked = prop.collections.includes(col.guid);
			const st = statusMap.get(col.guid);

			const chip = document.createElement('button');
			chip.type = 'button';
			chip.className = `tgp-col-chip${isLinked ? ' is-linked' : ''}`;
			if (isLinked && st?.changed) {
				const summaryText = formatSyncSummary(st.summary);
				if (summaryText) chip.title = summaryText;
			}

			let pillHtml = '';
			if (isLinked && st) {
				if (st.status === 'synced') {
					pillHtml = '<span class="tgp-pill is-synced">Synced</span>';
				} else if (st.status === 'missing_field') {
					pillHtml = '<span class="tgp-pill is-add">Will add</span>';
				} else {
					pillHtml = '<span class="tgp-pill is-drift">Out of sync</span>';
				}
			}

			chip.innerHTML = `
				<span class="tgp-col-check" aria-hidden="true">${isLinked ? '<i class="ti ti-check"></i>' : ''}</span>
				<span class="tgp-col-main">
					${renderIconHtml(col.icon, 'ti-folder')}
					<span class="tgp-col-name">${escapeHtml(col.name)}</span>
				</span>
				${pillHtml}
			`;

			chip.addEventListener('click', () => {
				if (isLinked) {
					prop.collections = prop.collections.filter((g) => g !== col.guid);
				} else {
					prop.collections = [...prop.collections, col.guid];
				}
				markDirty();
				ctx.rerender();
			});

			colGrid.appendChild(chip);
		}
		colSec.appendChild(colGrid);
		container.appendChild(colSec);

		// 5. Property Settings Section
		const settingsSec = document.createElement('div');
		settingsSec.className = 'tgp-section';

		const settingsHead = document.createElement('div');
		settingsHead.className = 'tgp-section-head';
		settingsHead.innerHTML = '<span class="tgp-section-title">Property Settings</span>';
		settingsSec.appendChild(settingsHead);

		settingsSec.appendChild(
			createToggleRow({
				title: 'Allow multiple values',
				description: 'Synchronizes the multi-select setting across linked collections.',
				checked: Boolean(prop.many),
				onChange: (checked) => {
					prop.many = checked;
					markDirty();
					ctx.rerender();
				}
			})
		);

		if (prop.type === 'choice') {
			settingsSec.appendChild(
				createToggleRow({
					title: 'Update view queries on rename',
					description: 'Automatically updates filter queries (e.g. @Videos.Status = "...") when an option or property is renamed.',
					checked: prop.updateViewQueries !== false,
					onChange: (checked) => {
						prop.updateViewQueries = checked;
						markDirty();
						ctx.rerender();
					}
				})
			);
		}

		if (prop.type === 'record') {
			const relRow = document.createElement('div');
			relRow.className = 'tgp-field-row';
			relRow.style.marginTop = '10px';

			const relLabel = document.createElement('div');
			relLabel.innerHTML = '<div class="tgp-field-label">Filter target collection</div><div class="tgp-field-hint">Restrict linked records to a specific collection.</div>';

			const relOptions = [
				{ value: '', label: 'Any collection', icon: 'ti-folder' },
				...colSnapshots.map((c) => ({
					value: c.guid,
					label: c.name,
					icon: c.icon || 'ti-folder'
				}))
			];
			const relSelect = createSelect({
				options: relOptions,
				value: prop.filterColGuid || '',
				title: 'Target collection',
				header: 'Filter collection',
				onChange: (val) => {
					prop.filterColGuid = val;
					markDirty();
					ctx.rerender();
				}
			});
			relRow.append(relLabel, relSelect.el);
			settingsSec.appendChild(relRow);
		}

		// Pull from collection (refresh global definition from a collection edited natively)
		const pullSources = colSnapshots.filter(
			(c) => findMatchingFieldIndex(c.config?.fields, prop) !== -1
		);
		if (pullSources.length > 0) {
			let selectedPullGuid = pullSources[0].guid;

			const pullRow = document.createElement('div');
			pullRow.className = 'tgp-field-row';
			pullRow.style.marginTop = '12px';

			const pullLabel = document.createElement('div');
			pullLabel.innerHTML =
				'<div class="tgp-field-label">Pull from collection</div>' +
				'<div class="tgp-field-hint">Import the latest options and settings edited directly in a collection.</div>';

			const pullControls = document.createElement('div');
			pullControls.className = 'tgp-pull-controls';

			const pullSelect = createSelect({
				options: pullSources.map((c) => ({
					value: c.guid,
					label: c.name,
					icon: c.icon || 'ti-folder'
				})),
				value: selectedPullGuid,
				title: 'Source collection',
				header: 'Pull from collection',
				onChange: (val) => {
					selectedPullGuid = val;
				}
			});

			const pullBtn = createButton({
				label: 'Pull',
				variant: 'default',
				onClick: () => {
					const snap = colSnapshots.find((c) => c.guid === selectedPullGuid);
					if (!snap) return;
					refreshLiveSnapshot(snap);
					const res = pullFromCollectionField(prop, snap.config);
					if (!res.found) {
						onToast?.(`Property not found in ${snap.name}.`);
						return;
					}
					Object.assign(prop, res.nextProp);
					if (!prop.collections.includes(snap.guid)) {
						prop.collections.push(snap.guid);
					}
					markDirty();
					onToast?.(`Pulled latest definition from ${snap.name}.`);
					ctx.rerender();
				}
			});

			pullControls.append(pullSelect.el, pullBtn);
			pullRow.append(pullLabel, pullControls);
			settingsSec.appendChild(pullRow);
		}

		// Inline Default Value control for all linked collections (avoids hopping to Default Values tab)
		if (prop.type !== 'record' && prop.collections.length > 0) {
			const linkedRules = draft.defaults.rules.filter(
				(r) =>
					r.enabled !== false &&
					prop.collections.includes(r.collectionGuid) &&
					(r.fieldId === prop.fieldId ||
						r.fieldLabel.trim().toLowerCase() === prop.label.trim().toLowerCase())
			);
			const uniqueValues = [...new Set(linkedRules.map((r) => String(r.value || '')))];
			const currentSharedDefault =
				linkedRules.length === prop.collections.length && uniqueValues.length === 1
					? uniqueValues[0]
					: '';

			const setDefaultForLinked = (nextVal) => {
				const clean = String(nextVal || '').trim();
				// Remove existing rules for this property across linked collections
				draft.defaults.rules = draft.defaults.rules.filter(
					(r) =>
						!(
							prop.collections.includes(r.collectionGuid) &&
							(r.fieldId === prop.fieldId ||
								r.fieldLabel.trim().toLowerCase() === prop.label.trim().toLowerCase())
						)
				);
				if (clean) {
					draft.defaults.enabled = true;
					for (const colGuid of prop.collections) {
						draft.defaults.rules.push(
							normalizeDefaultRule({
								id: generateStableId('DEF', 10),
								collectionGuid: colGuid,
								fieldId: prop.fieldId,
								fieldLabel: prop.label,
								fieldType: prop.type,
								value: clean,
								enabled: true
							})
						);
					}
					onToast?.(`Default "${clean}" set for ${prop.collections.length} linked collections.`);
				} else {
					onToast?.(`Cleared default value for ${prop.label}.`);
				}
				markDirty();
				ctx.rerender();
			};

			const defRow = document.createElement('div');
			defRow.className = 'tgp-field-row';
			defRow.style.marginTop = '12px';

			const defLabel = document.createElement('div');
			defLabel.innerHTML =
				'<div class="tgp-field-label">Default value on create</div>' +
				`<div class="tgp-field-hint">Applies automatically to new records in all ${prop.collections.length} linked ${prop.collections.length === 1 ? 'collection' : 'collections'}.</div>`;

			if (prop.type === 'choice') {
				const opts = [
					{ value: '', label: 'None', icon: 'ti-circle-minus' },
					...prop.choices
						.filter((c) => c.active !== false)
						.map((c) => ({
							value: c.label,
							label: c.label,
							icon: c.icon || NEUTRAL_DEFAULT_ICON
						}))
				];
				const defSelect = createSelect({
					options: opts,
					value: currentSharedDefault,
					title: 'Default option for linked collections',
					header: 'Default value',
					onChange: (val) => setDefaultForLinked(val)
				});
				defRow.append(defLabel, defSelect.el);
				settingsSec.appendChild(defRow);
			} else if (prop.type === 'datetime') {
				const opts = [
					{ value: '', label: 'None', icon: 'ti-circle-minus' },
					...DATE_DEFAULT_PRESETS
				];
				const defSelect = createSelect({
					options: opts,
					value: currentSharedDefault,
					title: 'Default date for linked collections',
					header: 'Default date',
					onChange: (val) => setDefaultForLinked(val)
				});
				defRow.append(defLabel, defSelect.el);
				settingsSec.appendChild(defRow);
			} else {
				const defWrap = document.createElement('div');
				defWrap.className = 'tgp-pull-controls';
				const defInput = document.createElement('input');
				defInput.type = prop.type === 'number' ? 'number' : 'text';
				defInput.className = 'tui-input';
				defInput.style.width = '180px';
				defInput.value = currentSharedDefault;
				defInput.placeholder = 'None';
				defInput.addEventListener('keydown', (ev) => {
					if (ev.key === 'Enter') {
						ev.preventDefault();
						setDefaultForLinked(defInput.value);
					}
				});
				defInput.addEventListener('change', () => setDefaultForLinked(defInput.value));
				defWrap.appendChild(defInput);
				defRow.append(defLabel, defWrap);
				settingsSec.appendChild(defRow);
			}
		}

		container.appendChild(settingsSec);
	};

	const renderArchivedPage = (container, ctx) => {
		container.appendChild(
			createPageHeader(
				'Archived Global Properties',
				'Restoring resumes central management. Deleting permanently only removes the link here — your collection fields and records are never deleted.'
			)
		);

		const archived = getArchivedProps();
		if (archived.length === 0) {
			container.appendChild(createEmptyHint('No archived global properties.'));
			return;
		}

		const list = document.createElement('div');
		list.className = 'tgp-discover-list';

		for (const prop of archived) {
			const row = document.createElement('div');
			row.className = 'tgp-discover-row';

			const left = document.createElement('div');
			left.className = 'tgp-discover-left';
			left.innerHTML = `
				<span class="tgp-discover-icon">${renderIconHtml(prop.icon, NEUTRAL_DEFAULT_ICON)}</span>
				<div class="tgp-discover-meta">
					<div class="tgp-discover-title">${escapeHtml(prop.label)}</div>
					<div class="tgp-discover-sub">${escapeHtml(prop.type)} · ${prop.collections.length} linked</div>
				</div>
			`;

			const right = document.createElement('div');
			right.className = 'tgp-discover-right';

			right.appendChild(
				createIconButton({
					icon: 'ti-refresh',
					title: 'Restore global property',
					onClick: () => {
						prop.archived = false;
						confirmDeletePropId = null;
						markDirty();
						ctx.setTab(`prop:${prop.id}`);
					}
				})
			);

			if (confirmDeletePropId === prop.id) {
				right.appendChild(
					createButton({
						label: 'Confirm delete',
						variant: 'primary',
						onClick: () => {
							draft.properties = draft.properties.filter((p) => p.id !== prop.id);
							confirmDeletePropId = null;
							markDirty();
							ctx.rerender();
						}
					})
				);
			} else {
				right.appendChild(
					createIconButton({
						icon: 'ti-trash',
						title: 'Delete permanently',
						onClick: () => {
							confirmDeletePropId = prop.id;
							ctx.rerender();
						}
					})
				);
			}

			row.append(left, right);
			list.appendChild(row);
		}

		container.appendChild(list);
	};

	const {
		renderTemplatesPage,
		renderRearrangePage,
		renderDefaultsPage
	} = createExtraTabRenderers({
		draft,
		colSnapshots,
		getDiscovered: () => renderCache?.discovered || [],
		markDirty,
		refreshLiveSnapshot,
		onToast
	});

	const initialTab = getActiveProps().length > 0
		? `prop:${getActiveProps()[0].id}`
		: TAB_DISCOVER;

	const modal = openSettingsModal({
		title: 'Property Manager',
		iconClass: 'ti-adjustments',
		searchPlaceholder: 'Search properties & tools…',
		navItems: buildNavItems,
		initialTab,
		onBeforeRender: rebuildRenderCache,
		footerNote: () => {
			const total = getTotalPendingCollections();
			if (total === 0) return 'All linked collections are in sync.';
			return `${total} ${total === 1 ? 'collection has' : 'collections have'} pending updates.`;
		},
		footerActions: [
			{
				label: 'Sync All',
				getLabel: () => {
					if (syncing) return 'Syncing…';
					const total = getTotalPendingCollections();
					return total > 0 ? `Sync All (${total})` : 'Sync All';
				},
				isDisabled: () => syncing || getTotalPendingCollections() === 0,
				variant: 'default',
				onClick: (ctx) => runSync(getActiveProps(), ctx)
			},
			{
				label: 'Done',
				variant: 'primary',
				onClick: (ctx) => ctx.close()
			}
		],
		renderPage: (tabId, container, ctx) => {
			if (tabId === TAB_DISCOVER) {
				renderDiscoverPage(container, ctx);
				return;
			}
			if (tabId === TAB_NEW) {
				renderNewPropertyPage(container, ctx);
				return;
			}
			if (tabId === TAB_TEMPLATES) {
				renderTemplatesPage(container, ctx);
				return;
			}
			if (tabId === TAB_REARRANGE) {
				renderRearrangePage(container, ctx);
				return;
			}
			if (tabId === TAB_DEFAULTS) {
				renderDefaultsPage(container, ctx);
				return;
			}
			if (tabId === TAB_ARCHIVED) {
				renderArchivedPage(container, ctx);
				return;
			}
			if (tabId.startsWith('prop:')) {
				const propId = tabId.slice(5);
				const prop = draft.properties.find((p) => p.id === propId && !p.archived);
				if (prop) {
					renderPropertyPage(prop, container, ctx);
					return;
				}
			}
			renderDiscoverPage(container, ctx);
		},
		onClose: () => {
			if (configDirty) {
				onSaveConfig(draft);
			}
		},
		ui
	});

	return modal;
}
