import { getLocalIsoDate, SIDEBAR_SHORTCUTS } from './schema.js';
import {
	createHabitWorkspaceStore,
	loadCollapsedGroups,
	saveCollapsedGroups
} from './storage.js';
import { closeActivePopover, closeModalGroup, ensureThymerUIStyles } from '../../../shared/thymer-ui/index.js';
import {
	extractIsoDateFromRecord,
	isJournalRecord
} from './analytics.js';
import { buildStyles } from './styles.js';
import { createJournalTriggerController } from './dom-sync.js';
import { createPlannerRepository } from './planner-repo.js';
import { openDayTrackerModal } from './day-modal.js';
import { openManageHabitsModal } from './manage-modal.js';
import { openReportsModal } from './reports-modal.js';
import { mountPlannerPanel } from './planner-panel.js';

export class Plugin extends AppPlugin {
	onLoad() {
		this._unloaded = false;
		this._eventIds = [];
		this._uiHandles = [];
		this._sidebarHandles = [];

		this._workspace = createHabitWorkspaceStore({
			plugin: this,
			dataApi: this.data,
			onProgressChange: (rec, dayIso) => this._triggerCtrl.updateProgress(rec, dayIso),
			onStreakChange: (habitId, count) => {
				if (typeof document !== 'undefined') {
					document.querySelectorAll(`[data-habit-streak="${habitId}"]`).forEach((el) => {
						el.style.display = count > 0 ? '' : 'none';
						el.title = `${count}-day streak`;
						const num = el.querySelector('span');
						if (num) num.textContent = String(count);
					});
				}
			}
		});
		this._collapsedGroups = loadCollapsedGroups();
		this._activeDayModal = null;
		this._plannerHandle = null;
		this._plannerRefreshRaf = null;

		this._plannerRepo = createPlannerRepository(this.data, () => this._workspace.getCatalog());
		this._triggerCtrl = createJournalTriggerController({
			ui: this.ui,
			getCatalog: () => this._workspace.getCatalog(),
			getCatalogVersion: () => this._workspace.getCatalogVersion(),
			isJournalRecord: (rec) => isJournalRecord(rec),
			onOpenTracker: (rec) => this._openDayModal(rec),
			onOpenPlanner: (dayIso) => this._openPlannerPanel(dayIso),
			onSyncActiveModal: () => {
				if (this._activeDayModal && this._activeDayModal.recordGuid) {
					this._activeDayModal.rerender(this._workspace.getCatalog());
				}
			}
		});

		ensureThymerUIStyles(this.ui);
		this.ui.injectCSS(buildStyles());
		this._registerPlannerPanel();
		this._registerCommands();
		this._syncSidebarItems();
		this._registerEvents();
		this._triggerCtrl.startObserver();

		this._workspace.initJournal().then(() => {
			if (!this._unloaded) {
				this._workspace.refreshStreaks().then(() => {
					if (!this._unloaded) this._triggerCtrl.syncAllPanels(true);
				});
			}
		});
	}

	onUnload() {
		this._unloaded = true;
		if (this._plannerRefreshRaf !== null) {
			cancelAnimationFrame(this._plannerRefreshRaf);
			this._plannerRefreshRaf = null;
		}
		this._plannerHandle?.destroy?.();
		this._plannerHandle = null;
		this._triggerCtrl?.dispose();
		closeActivePopover();
		closeModalGroup('habit-tracker');

		for (const id of this._eventIds || []) {
			try { this.events.off(id); } catch {}
		}
		this._eventIds = [];

		for (const handle of this._uiHandles || []) {
			try { handle?.remove?.(); } catch {}
		}
		this._uiHandles = [];

		for (const handle of this._sidebarHandles || []) {
			try { handle?.remove?.(); } catch {}
		}
		this._sidebarHandles = [];
	}

	_syncSidebarItems() {
		if (this._unloaded || typeof this.ui?.addSidebarItem !== 'function') return;
		for (const handle of this._sidebarHandles || []) {
			try { handle?.remove?.(); } catch {}
		}
		this._sidebarHandles = [];

		const prefs = this._workspace?.getCatalog?.()?.sidebarShortcuts || {};
		const handlers = {
			tracker: () => this._openTrackerForIso(),
			planner: () => this._openPlannerPanel(),
			calendar: () => this._openPlannerPanel(null, { viewMode: 'month', monthTab: 'events' }),
			tasks: () => this._openPlannerPanel(null, { viewMode: 'month', monthTab: 'tasks' }),
			reports: () => this._openReportsModal('overview')
		};

		for (const item of SIDEBAR_SHORTCUTS) {
			if (prefs[item.id] === false) continue;
			const onClick = handlers[item.id];
			if (!onClick) continue;
			try {
				const handle = this.ui.addSidebarItem({
					label: item.label,
					icon: item.icon,
					tooltip: item.tooltip,
					onClick
				});
				if (handle) this._sidebarHandles.push(handle);
			} catch {}
		}
	}

	_registerPlannerPanel() {
		if (typeof this.ui?.registerCustomPanelType !== 'function') return;
		this.ui.registerCustomPanelType('habit-planner', (panel) => {
			this._plannerHandle?.destroy?.();
			const initialIso = this._pendingPlannerIso || getLocalIsoDate();
			const pendingView = this._pendingPlannerView || null;
			this._pendingPlannerIso = null;
			this._pendingPlannerView = null;
			this._plannerHandle = mountPlannerPanel(panel, {
				initialIso,
				initialViewMode: pendingView?.viewMode || null,
				initialMonthTab: pendingView?.monthTab || null,
				workspace: this._workspace,
				plannerRepo: this._plannerRepo,
				onOpenRecord: async (rec) => {
					const guid = typeof rec === 'string' ? rec : rec?.guid;
					if (!guid) return;
					const panelTarget = this.ui?.getActivePanel?.() || panel;
					if (panelTarget && typeof panelTarget.navigateTo === 'function') {
						await panelTarget.navigateTo({
							type: 'edit_panel',
							rootId: guid,
							subId: null,
							workspaceGuid: this.getWorkspaceGuid?.() || null
						});
					}
				},
				onNavigate: (target, iso) => {
					if (target === 'tracker') this._openTrackerForIso(iso || null);
					else if (target === 'journal') this._openJournalForIso(iso || null);
					else if (target === 'settings') this._openManageModal('active');
					else if (target === 'reports') this._openReportsModal('overview');
				},
				ui: this.ui
			});
		});
	}

	async _openPlannerPanel(targetIso = null, viewOpts = null) {
		await this._workspace.flush();
		this._pendingPlannerIso = targetIso || null;
		this._pendingPlannerView = viewOpts || null;
		let panel = this.ui?.getActivePanel?.();
		if (!panel && typeof this.ui?.createPanel === 'function') {
			panel = await this.ui.createPanel();
		}
		if (panel?.getCustomType?.() === 'habit-planner' && this._plannerHandle?.setView && viewOpts) {
			this._pendingPlannerView = null;
			this._plannerHandle.setView({
				viewMode: viewOpts.viewMode,
				monthTab: viewOpts.monthTab,
				iso: targetIso || undefined
			});
			return;
		}
		panel?.navigateToCustomType?.('habit-planner');
	}

	_registerCommands() {
		this._uiHandles.push(
			this.ui.addCommandPaletteCommand({
				label: 'Habit Tracker: Tracker',
				icon: 'checkbox',
				onSelected: () => this._openTrackerForIso()
			}),
			this.ui.addCommandPaletteCommand({
				label: 'Habit Tracker: Planner',
				icon: 'calendar-event',
				onSelected: () => this._openPlannerPanel()
			}),
			this.ui.addCommandPaletteCommand({
				label: 'Habit Tracker: Tasks Calendar',
				icon: 'checkbox',
				onSelected: () => this._openPlannerPanel(null, { viewMode: 'month', monthTab: 'tasks' })
			}),
			this.ui.addCommandPaletteCommand({
				label: 'Habit Tracker: Settings',
				icon: 'settings',
				onSelected: () => this._openManageModal('active')
			}),
			this.ui.addCommandPaletteCommand({
				label: 'Habit Tracker: Reports',
				icon: 'chart-bar',
				onSelected: () => this._openReportsModal('overview')
			})
		);
	}

	_schedulePlannerRefresh() {
		if (this._unloaded || !this._plannerHandle?.refresh || typeof requestAnimationFrame !== 'function') return;
		if (this._plannerRefreshRaf !== null) return;
		this._plannerRefreshRaf = requestAnimationFrame(() => {
			this._plannerRefreshRaf = null;
			if (!this._unloaded) this._plannerHandle?.refresh?.();
		});
	}

	_registerEvents() {
		const scheduleSync = () => {
			this._triggerCtrl.scheduleSync(0);
			this._schedulePlannerRefresh();
		};

		this._eventIds.push(
			this.events.on('panel.navigated', scheduleSync),
			this.events.on('panel.focused', scheduleSync),
			this.events.on('reload', () => {
				const prevVer = this._workspace.getCatalogVersion();
				this._workspace.handleReload();
				if (this._workspace.getCatalogVersion() !== prevVer) {
					scheduleSync();
				}
			}),
			this.events.on('record.updated', (ev) => {
				this._schedulePlannerRefresh();
				const rec = ev?.getRecord?.();
				if (!isJournalRecord(rec)) return;
				if (ev?.source?.isLocal) this._triggerCtrl.scheduleSync(0);
				else this._triggerCtrl.syncAllPanels(true);
			}),
			this.events.on('lineitem.created', () => this._schedulePlannerRefresh()),
			this.events.on('lineitem.updated', () => this._schedulePlannerRefresh()),
			this.events.on('lineitem.deleted', () => this._schedulePlannerRefresh())
		);
	}

	async _openTrackerForIso(targetIso = null) {
		let rec = null;
		if (targetIso) {
			rec = await this._workspace.getRecordByIso(targetIso);
		} else {
			const activeRec = this.ui.getActivePanel?.()?.getActiveRecord?.();
			if (activeRec && isJournalRecord(activeRec)) {
				rec = activeRec;
			} else {
				rec = await this._workspace.getRecordByIso(getLocalIsoDate());
			}
		}
		if (rec && !this._unloaded) {
			this._openDayModal(rec);
		}
	}

	async _openJournalForIso(targetIso = null) {
		const iso = targetIso || getLocalIsoDate();
		const rec = await this._workspace.getRecordByIso(iso);
		if (!rec || this._unloaded) return;
		const panel = this.ui?.getActivePanel?.();
		if (panel && typeof panel.navigateTo === 'function') {
			await panel.navigateTo({
				type: 'edit_panel',
				rootId: rec.guid,
				subId: null,
				workspaceGuid: null
			});
		}
	}

	_closeAllModals() {
		closeActivePopover();
		closeModalGroup('habit-tracker');
		this._activeDayModal = null;
	}

	_openDayModal(record) {
		if (!record) return;
		this._closeAllModals();
		const initialDayIso = extractIsoDateFromRecord(record) || getLocalIsoDate();
		const dayLabel = (typeof record.getName === 'function' ? record.getName() : record.name) || initialDayIso || 'Today';

		const session = this._workspace.createDaySession(record, initialDayIso, () => this._activeDayModal?.rerender(this._workspace.getCatalog()));

		this._activeDayModal = openDayTrackerModal({
			session,
			workspace: this._workspace,
			dayLabel,
			collapsedGroups: this._collapsedGroups,
			onToggleGroup: (groupId) => this._toggleGroup(groupId),
			onNavigate: (target, tab) => {
				if (target === 'planner') this._openPlannerPanel();
				else if (target === 'reports') this._openReportsModal(tab || 'overview');
				else if (target === 'manage') this._openManageModal(tab || 'active');
			},
			onClose: async () => {
				this._activeDayModal = null;
				await session.flush();
				if (!this._unloaded && !this._workspace.isEditing()) {
					this._workspace.flush();
				}
				const { record: activeRec, dayIso } = session.getState();
				this._triggerCtrl.updateProgress(activeRec, dayIso);
				this._schedulePlannerRefresh();
			},
			ui: this.ui
		});
	}

	_toggleGroup(groupId) {
		if (this._collapsedGroups.has(groupId)) {
			this._collapsedGroups.delete(groupId);
		} else {
			this._collapsedGroups.add(groupId);
		}
		saveCollapsedGroups(this._collapsedGroups);
	}

	async _openManageModal(initialTab = 'active') {
		this._workspace.beginEdit();
		this._closeAllModals();
		await this._workspace.flush();
		const collections = await this._plannerRepo.getCollectionsMeta();
		if (this._unloaded) return;
		openManageHabitsModal({
			catalog: this._workspace.getCatalog(),
			collections,
			onCreateColorField: (colGuid) => this._plannerRepo.createColorChoiceField(colGuid),
			collectJournalHistory: () => this._workspace.collectJournalHistory(),
			initialTab,
			ui: this.ui,
			onChangeCatalog: (nextCatalog) => {
				this._workspace.stage(nextCatalog);
				this._triggerCtrl.syncAllPanels(true);
				this._syncSidebarItems();
			},
			onOpenTracker: async () => {
				await this._workspace.flush();
				if (!this._unloaded) this._openTrackerForIso();
			},
			onOpenPlanner: async () => {
				await this._workspace.flush();
				if (!this._unloaded) this._openPlannerPanel();
			},
			onOpenReports: async () => {
				await this._workspace.flush();
				if (!this._unloaded) this._openReportsModal('overview');
			},
			onClose: async () => {
				if (!this._unloaded) {
					await this._workspace.endEdit();
					this._triggerCtrl.syncAllPanels(true);
					this._schedulePlannerRefresh();
				}
			}
		});
	}

	async _openReportsModal(initialTab = 'overview') {
		this._closeAllModals();
		await this._workspace.flush();
		const { entriesByDate, recordsByDate } = await this._workspace.collectJournalHistory();
		if (this._unloaded) return;
		openReportsModal({
			catalog: this._workspace.getCatalog(),
			entriesByDate,
			recordsByDate,
			initialTab,
			ui: this.ui,
			onOpenTracker: (iso) => this._openTrackerForIso(iso),
			onOpenPlanner: () => this._openPlannerPanel(),
			onOpenSettings: () => this._openManageModal('active')
		});
	}
}
