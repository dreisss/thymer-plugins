import { addOptionToHabit, addActivityTag, resetQuitHabit, getLocalIsoDate } from './schema.js';
import {
	findJournalCollection,
	ensureTrackerField,
	readDayEntry,
	writeDayEntry,
	readCatalogFromJournal,
	writeCatalogToJournal,
	createHabitCatalogStore,
	loadCollapsedGroups,
	saveCollapsedGroups
} from './storage.js';
import { closeActivePopover, closeModalGroup, ensureThymerUIStyles } from '../../../shared/thymer-ui/index.js';
import {
	extractIsoDateFromRecord,
	computeHabitStreak,
	isJournalRecord
} from './analytics.js';
import { buildStyles } from './styles.js';
import { createJournalTriggerController } from './dom-sync.js';
import { stopQuitTimers } from './tracker-section.js';
import { createTrackerSession } from './tracker-session.js';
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
		this._journalCol = null;
		this._catalogVersion = 0;
		this._streaksByHabitId = {};
		this._historyByDate = {};

		this._catalogStore = createHabitCatalogStore(this, {
			getJournalCol: () => this._journalCol,
			ensureJournalCol: async () => {
				if (!this._journalCol) this._journalCol = await findJournalCollection(this.data);
				return this._journalCol;
			},
			onUpdate: (nextCatalog) => {
				this._catalog = nextCatalog;
				this._catalogVersion++;
			}
		});
		this._catalog = this._catalogStore.load();
		this._collapsedGroups = loadCollapsedGroups();
		this._activeDayModal = null;
		this._plannerHandle = null;
		this._plannerRefreshRaf = null;

		this._plannerRepo = createPlannerRepository(this.data, () => this._catalog);
		this._triggerCtrl = createJournalTriggerController({
			ui: this.ui,
			getCatalog: () => this._catalog,
			getCatalogVersion: () => this._catalogVersion,
			isJournalRecord: (rec) => isJournalRecord(rec),
			onOpenTracker: (rec) => this._openDayModal(rec),
			onOpenPlanner: (dayIso) => this._openPlannerPanel(dayIso),
			onSyncActiveModal: () => {
				if (this._activeDayModal && this._activeDayModal.recordGuid) {
					this._activeDayModal.rerender(this._catalog);
				}
			}
		});

		ensureThymerUIStyles(this.ui);
		this.ui.injectCSS(buildStyles());
		this._registerPlannerPanel();
		this._registerCommands();
		this._registerEvents();
		this._triggerCtrl.startObserver();

		this._initJournal().then(() => {
			if (!this._unloaded) {
				this._refreshStreaks().then(() => {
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
		stopQuitTimers();

		for (const id of this._eventIds || []) {
			try { this.events.off(id); } catch {}
		}
		this._eventIds = [];

		for (const handle of this._uiHandles || []) {
			try { handle?.remove?.(); } catch {}
		}
		this._uiHandles = [];
	}

	async _initJournal() {
		this._journalCol = await findJournalCollection(this.data);
		if (this._journalCol) {
			await ensureTrackerField(this._journalCol);
			const existingInJournal = readCatalogFromJournal(this._journalCol);
			if (existingInJournal) {
				if (!this._catalogStore.isDirty() && !this._catalogStore.isEditing()) {
					this._catalog = this._catalogStore.handleReload();
				}
			} else if (this._catalog) {
				await writeCatalogToJournal(this._journalCol, this._catalog);
			}
		}
	}

	_createDaySession(initialRecord, initialDayIso, onRerender = null) {
		return createTrackerSession({
			initialRecord,
			initialDayIso,
			getCatalog: () => this._catalog,
			historyByDate: this._historyByDate,
			streaksByHabitId: this._streaksByHabitId,
			readEntry: (rec) => readDayEntry(rec),
			writeEntry: (rec, entry) => writeDayEntry(rec, entry, this._journalCol),
			resolveRecordByIso: (iso) => this._getJournalRecordByIso(iso),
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
			},
			onRerender
		});
	}

	_registerPlannerPanel() {
		if (typeof this.ui?.registerCustomPanelType !== 'function') return;
		this.ui.registerCustomPanelType('habit-planner', (panel) => {
			this._plannerHandle?.destroy?.();
			const initialIso = this._pendingPlannerIso || getLocalIsoDate();
			this._pendingPlannerIso = null;
			this._plannerHandle = mountPlannerPanel(panel, {
				initialIso,
				getCatalog: () => this._catalog,
				getStreaks: () => this._streaksByHabitId || {},
				getRecordByIso: (iso) => this._getJournalRecordByIso(iso),
				createSession: (rec, iso) => this._createDaySession(rec, iso),
				plannerRepo: this._plannerRepo,
				onUpdateHabitTime: async (habitId, startTime, endTime) => {
					const { updateHabit } = await import('./schema.js');
					await this._catalogStore.commit(updateHabit(this._catalog, habitId, { startTime, endTime }));
				},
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
				readEntry: (rec) => readDayEntry(rec),
				writeEntry: (rec, entry) => writeDayEntry(rec, entry, this._journalCol),
				onAddOption: async (habitId, label) => {
					const { catalog: nextCatalog, option } = addOptionToHabit(this._catalog, habitId, label);
					if (!option) return null;
					this._catalogStore.stage(nextCatalog);
					return option;
				},
				onAddActivityTag: async (label) => {
					const { catalog: nextCatalog, tag } = addActivityTag(this._catalog, label);
					if (!tag) return null;
					this._catalogStore.stage(nextCatalog);
					return tag;
				},
				onFlushCatalog: () => {
					if (!this._unloaded) this._catalogStore.flush();
				},
				ui: this.ui,
				onOpenTracker: (iso) => this._openTrackerForIso(iso || null),
				onOpenSettings: () => this._openManageModal('active'),
				onOpenReports: () => this._openReportsModal('overview'),
				onOpenTask: async (task) => {
					if (!task?.guid) return;
					const activePanel = this.ui?.getActivePanel?.();
					if (activePanel && typeof activePanel.navigateTo === 'function') {
						await activePanel.navigateTo({ itemGuid: task.guid, highlight: true });
					}
				},
				onOpenLinkedRecord: async (guid) => {
					if (!guid) return;
					const rec = this.data?.getRecord?.(guid);
					const activePanel = this.ui?.getActivePanel?.();
					if (rec && activePanel && typeof activePanel.navigateToRecord === 'function') {
						activePanel.navigateToRecord(rec);
					} else if (activePanel && typeof activePanel.navigateTo === 'function') {
						activePanel.navigateTo({ type: 'edit_panel', rootId: guid, subId: null, workspaceGuid: null });
					}
				}
			});
		});
	}

	async _openPlannerPanel(targetIso = null) {
		await this._catalogStore.flush();
		this._pendingPlannerIso = targetIso || null;
		let panel = this.ui?.getActivePanel?.();
		if (!panel && typeof this.ui?.createPanel === 'function') {
			panel = await this.ui.createPanel();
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
				const prevVer = this._catalogVersion;
				this._catalog = this._catalogStore.handleReload();
				if (this._catalogVersion !== prevVer) {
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

	async _collectJournalHistory() {
		if (!this._journalCol) {
			await this._initJournal();
		}
		const entriesByDate = {};
		const recordsByDate = {};
		if (!this._journalCol || typeof this._journalCol.getAllRecords !== 'function') {
			return { entriesByDate, recordsByDate };
		}
		try {
			const records = await this._journalCol.getAllRecords();
			for (const rec of records || []) {
				const iso = extractIsoDateFromRecord(rec);
				if (!iso) continue;
				recordsByDate[iso] = rec;
				const entry = readDayEntry(rec);
				if (
					Object.keys(entry.values || {}).length > 0 ||
					Object.keys(entry.activities || {}).length > 0 ||
					(entry.memory && entry.memory.trim())
				) {
					entriesByDate[iso] = entry;
				}
			}
		} catch (err) {
			console.error('[Habit Tracker] Failed to read Journal history:', err);
		}
		return { entriesByDate, recordsByDate };
	}

	async _refreshStreaks() {
		const { entriesByDate } = await this._collectJournalHistory();
		this._historyByDate = entriesByDate;
		const todayIso = getLocalIsoDate();
		const streaks = {};
		for (const habit of this._catalog.habits) {
			if (!habit.active) continue;
			streaks[habit.id] = computeHabitStreak(habit, entriesByDate, todayIso, this._catalog).current;
		}
		this._streaksByHabitId = streaks;
	}

	async _getJournalRecordByIso(iso) {
		if (!iso) return null;
		if (!this._journalCol) await this._initJournal();
		if (!this._journalCol) return null;
		try {
			if (typeof this._journalCol.getJournalRecord === 'function') {
				const user = this.data?.getActiveUsers?.()?.[0];
				if (user && typeof DateTime !== 'undefined' && typeof DateTime.parseDateTimeString === 'function') {
					const dt = DateTime.parseDateTimeString(iso);
					if (dt) {
						const rec = await this._journalCol.getJournalRecord(user, dt);
						if (rec) return rec;
					}
				}
			}
			const records = await this._journalCol.getAllRecords?.();
			return (records || []).find((r) => extractIsoDateFromRecord(r) === iso) || null;
		} catch (err) {
			console.error('[Habit Tracker] Failed to resolve Journal record for date:', iso, err);
			return null;
		}
	}

	async _openTrackerForIso(targetIso = null) {
		let rec = null;
		if (targetIso) {
			rec = await this._getJournalRecordByIso(targetIso);
		} else {
			const activeRec = this.ui.getActivePanel?.()?.getActiveRecord?.();
			if (activeRec && this._isJournalRecord(activeRec)) {
				rec = activeRec;
			} else {
				rec = await this._getJournalRecordByIso(getLocalIsoDate());
			}
		}
		if (rec && !this._unloaded) {
			this._openDayModal(rec);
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

		const session = this._createDaySession(record, initialDayIso, () => this._activeDayModal?.rerender(this._catalog));

		this._activeDayModal = openDayTrackerModal({
			recordGuid: record.guid,
			dayIso: initialDayIso,
			dayLabel,
			catalog: this._catalog,
			getCatalog: () => this._catalog,
			getEntry: () => session.getEntry(),
			streaks: this._streaksByHabitId,
			collapsedGroups: this._collapsedGroups,
			ui: this.ui,
			actions: {
				selectDate: (nextIso) => session.selectDate(nextIso),
				toggleGroup: (groupId) => this._toggleGroup(groupId),
				setHabitValue: (habitId, nextVal) => session.setHabitValue(habitId, nextVal),
				addOption: async (habitId, label) => {
					const { catalog: nextCatalog, option } = addOptionToHabit(this._catalog, habitId, label);
					if (!option) return null;
					this._catalogStore.stage(nextCatalog);
					return option;
				},
				addExtraHabit: (habitId) => session.addExtraHabit(habitId),
				removeExtraHabit: (habitId) => session.removeExtraHabit(habitId),
				setPeriodTags: (periodId, tagIds) => session.setPeriodTags(periodId, tagIds),
				setMemory: (nextMemory) => session.setMemory(nextMemory),
				addActivityTag: async (label) => {
					const { catalog: nextCatalog, tag } = addActivityTag(this._catalog, label);
					if (!tag) return null;
					this._catalogStore.stage(nextCatalog);
					return tag;
				},
				flushEntry: () => session.flush(),
				flushCatalog: () => {
					if (!this._unloaded) this._catalogStore.flush();
				},
				resetQuit: async (habitId, atIso) => {
					await this._catalogStore.commit(resetQuitHabit(this._catalog, habitId, atIso));
				},
				openManage: (tab = 'active') => this._openManageModal(tab),
				openReports: (tab = 'overview') => this._openReportsModal(tab),
				openPlanner: () => this._openPlannerPanel(),
				onClose: async () => {
					this._activeDayModal = null;
					await session.flush();
					if (!this._unloaded && !this._catalogStore.isEditing()) {
						this._catalogStore.flush();
					}
					const { record: activeRec, dayIso } = session.getState();
					this._triggerCtrl.updateProgress(activeRec, dayIso);
					this._schedulePlannerRefresh();
				}
			}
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
		this._catalogStore.beginEdit();
		this._closeAllModals();
		await this._catalogStore.flush();
		const collections = await this._plannerRepo.getCollectionsMeta();
		if (this._unloaded) return;
		openManageHabitsModal({
			catalog: this._catalog,
			collections,
			onCreateColorField: (colGuid) => this._plannerRepo.createColorChoiceField(colGuid),
			initialTab,
			ui: this.ui,
			onChangeCatalog: (nextCatalog) => {
				this._catalogStore.stage(nextCatalog);
				this._triggerCtrl.syncAllPanels(true);
			},
			onOpenTracker: async () => {
				await this._catalogStore.flush();
				if (!this._unloaded) this._openTrackerForIso();
			},
			onOpenPlanner: async () => {
				await this._catalogStore.flush();
				if (!this._unloaded) this._openPlannerPanel();
			},
			onOpenReports: async () => {
				await this._catalogStore.flush();
				if (!this._unloaded) this._openReportsModal('overview');
			},
			onClose: async () => {
				if (!this._unloaded) {
					await this._catalogStore.endEdit();
					this._triggerCtrl.syncAllPanels(true);
					this._schedulePlannerRefresh();
				}
			}
		});
	}

	async _openReportsModal(initialTab = 'overview') {
		this._closeAllModals();
		await this._catalogStore.flush();
		const { entriesByDate, recordsByDate } = await this._collectJournalHistory();
		if (this._unloaded) return;
		openReportsModal({
			catalog: this._catalog,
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
