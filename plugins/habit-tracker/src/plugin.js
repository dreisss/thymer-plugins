import { addOptionToHabit, addActivityTag, resetQuitHabit, computeDayProgress, getLocalIsoDate } from './schema.js';
import {
	findJournalCollection,
	ensureTrackerField,
	readDayEntry,
	writeDayEntry,
	loadCatalog,
	cacheCatalogLocally,
	saveCatalog,
	loadCollapsedGroups,
	saveCollapsedGroups
} from './storage.js';
import {
	extractIsoDateFromRecord,
	computeHabitStreak
} from './analytics.js';
import { buildStyles } from './styles.js';
import {
	closeActiveTrackerDropdown,
	stopQuitTimers
} from './tracker-section.js';
import {
	openDayTrackerModal,
	closeActiveDayModal
} from './day-modal.js';
import {
	openManageHabitsModal,
	closeActiveManageModal
} from './manage-modal.js';
import {
	openReportsModal,
	closeActiveReportsModal
} from './reports-modal.js';

export class Plugin extends AppPlugin {
	onLoad() {
		this._unloaded = false;
		this._eventIds = [];
		this._uiHandles = [];
		this._rafIds = new Set();
		this._journalCol = null;
		this._journalGuid = null;
		this._catalogVersion = 0;
		this._manageModalOpen = false;
		this._catalogDirty = false;
		this._pendingInlineSave = false;
		this._savingCatalog = false;
		this._streaksByHabitId = {};
		this._historyByDate = {};

		this._catalog = loadCatalog(this);
		this._collapsedGroups = loadCollapsedGroups();
		this._activeDayModal = null;

		this.ui.injectCSS(buildStyles());
		this._registerCommands();
		this._registerEvents();

		this._initJournal().then(() => {
			if (!this._unloaded) {
				this._refreshStreaks().then(() => {
					if (!this._unloaded) this._syncAllPanels(true);
				});
			}
		});
	}

	onUnload() {
		this._unloaded = true;
		closeActiveTrackerDropdown();
		closeActiveDayModal();
		closeActiveManageModal();
		closeActiveReportsModal();
		stopQuitTimers();

		for (const id of this._rafIds || []) {
			if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id);
		}
		this._rafIds?.clear?.();

		for (const id of this._eventIds || []) {
			try { this.events.off(id); } catch {}
		}
		this._eventIds = [];

		for (const handle of this._uiHandles || []) {
			try { handle?.remove?.(); } catch {}
		}
		this._uiHandles = [];

		if (typeof document !== 'undefined') {
			document.querySelectorAll('.tht-container, .tht-journal-trigger').forEach((el) => el.remove());
		}
	}

	async _initJournal() {
		this._journalCol = await findJournalCollection(this.data);
		this._journalGuid = this._journalCol?.getGuid?.() || null;
		if (this._journalCol) {
			await ensureTrackerField(this._journalCol);
		}
	}

	_registerCommands() {
		this._uiHandles.push(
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

	_registerEvents() {
		const scheduleSync = () => this._schedulePanelSync(0);

		this._eventIds.push(
			this.events.on('panel.navigated', scheduleSync),
			this.events.on('panel.focused', scheduleSync),
			this.events.on('reload', () => {
				if (this._manageModalOpen || this._savingCatalog) return;
				this._catalog = loadCatalog(this);
				this._catalogVersion++;
				scheduleSync();
			}),
			this.events.on('record.updated', (ev) => {
				// Re-render only when updated from another device/tab (avoid interrupting local typing)
				if (ev?.source?.isLocal) return;
				const rec = ev?.getRecord?.();
				if (!rec) return;
				if (this._isJournalRecord(rec)) {
					this._syncAllPanels(true);
				}
			})
		);
	}

	_schedulePanelSync(attempt = 0) {
		if (this._unloaded || typeof requestAnimationFrame !== 'function') return;
		const id = requestAnimationFrame(() => {
			this._rafIds.delete(id);
			if (this._unloaded) return;
			const needsRetry = this._syncAllPanels(false);
			if (needsRetry && attempt < 8) {
				this._schedulePanelSync(attempt + 1);
			}
		});
		this._rafIds.add(id);
	}

	_isJournalRecord(record) {
		if (!record) return false;
		if (typeof record.getJournalDetails === 'function') {
			return Boolean(record.getJournalDetails());
		}
		const col = record.collection;
		if (col && typeof col.isJournalPlugin === 'function') {
			return Boolean(col.isJournalPlugin());
		}
		if (this._journalGuid && col?.getGuid?.() === this._journalGuid) return true;
		return false;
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
			streaks[habit.id] = computeHabitStreak(habit, entriesByDate, todayIso).current;
		}
		this._streaksByHabitId = streaks;
	}

	_updateHabitStreakLive(habitId, dayIso, dayEntry) {
		if (!dayIso) return;
		this._historyByDate[dayIso] = dayEntry;
		const habit = this._catalog.habits.find((h) => h.id === habitId);
		if (!habit || !habit.active || habit.type === 'quit') return;
		const count = computeHabitStreak(habit, this._historyByDate, getLocalIsoDate()).current;
		this._streaksByHabitId[habitId] = count;
		if (typeof document !== 'undefined') {
			document.querySelectorAll(`[data-habit-streak="${habitId}"]`).forEach((el) => {
				el.style.display = count > 0 ? '' : 'none';
				el.title = `${count}-day streak`;
				const num = el.querySelector('span');
				if (num) num.textContent = String(count);
			});
		}
	}

	_findPropsBarTarget(panelEl) {
		if (!panelEl) return null;
		const pills = panelEl.querySelector('.page-props-pills');
		if (pills) return pills;
		const fallbackBtn = panelEl.querySelector('.page-props-inline-button, .page-props-view-trigger');
		return fallbackBtn?.parentElement || null;
	}

	_updateTriggerProgress(record, dayIso) {
		if (!record || typeof document === 'undefined') return;
		const entry = readDayEntry(record);
		const { done, total } = computeDayProgress(this._catalog, entry.values, dayIso);
		document.querySelectorAll(`.tht-journal-trigger[data-record-guid="${record.guid}"]`).forEach((btn) => {
			const badge = btn.querySelector('.tht-journal-trigger-badge');
			if (badge) {
				badge.textContent = `${done}/${total}`;
				badge.classList.toggle('is-complete', total > 0 && done === total);
			}
		});
	}

	_syncAllPanels(forceRerender = false) {
		if (this._unloaded || typeof document === 'undefined') return false;
		const panels = [...(this.ui.getPanels?.() || [])];
		const active = this.ui.getActivePanel?.();
		if (active && !panels.includes(active)) panels.push(active);

		let needsRetry = false;

		for (const panel of panels) {
			const panelEl = panel?.getElement?.();
			if (!panelEl) continue;

			// Remove any legacy embedded sections if present
			panelEl.querySelectorAll('.tht-container').forEach((el) => el.remove());

			const record = panel.getActiveRecord?.();
			const existingBtn = panelEl.querySelector('.tht-journal-trigger');

			if (!record || !this._isJournalRecord(record)) {
				if (existingBtn) existingBtn.remove();
				continue;
			}

			const bar = this._findPropsBarTarget(panelEl);
			if (!bar) {
				needsRetry = true;
				continue;
			}

			const verStr = String(this._catalogVersion);
			if (
				!forceRerender &&
				existingBtn &&
				existingBtn.dataset.recordGuid === record.guid &&
				existingBtn.dataset.catalogVersion === verStr &&
				existingBtn.parentElement === bar
			) {
				continue;
			}

			if (existingBtn) existingBtn.remove();

			const dayEntry = readDayEntry(record);
			const dayIso = extractIsoDateFromRecord(record);
			const { done, total } = computeDayProgress(this._catalog, dayEntry.values, dayIso);

			const triggerBtn = document.createElement('button');
			triggerBtn.type = 'button';
			triggerBtn.className = 'tht-journal-trigger button-none button-small button-minimal-hover';
			triggerBtn.dataset.recordGuid = record.guid;
			triggerBtn.dataset.catalogVersion = verStr;
			triggerBtn.title = 'Open Habit Tracker & Activities';
			triggerBtn.setAttribute('aria-label', 'Open Habit Tracker & Activities');
			triggerBtn.innerHTML = `
				<span class="ti ti-checkbox" aria-hidden="true"></span>
				<span class="tht-journal-trigger-label">Tracker</span>
				<span class="tht-journal-trigger-badge${total > 0 && done === total ? ' is-complete' : ''}">${done}/${total}</span>
			`;
			triggerBtn.addEventListener('click', (ev) => {
				ev.stopPropagation();
				this._openDayModal(record);
			});

			bar.appendChild(triggerBtn);
		}

		if (this._activeDayModal && this._activeDayModal.recordGuid && forceRerender) {
			this._activeDayModal.rerender(this._catalog);
		}

		return needsRetry;
	}

	_openDayModal(record) {
		if (!record) return;
		closeActiveManageModal();
		closeActiveReportsModal();
		const dayIso = extractIsoDateFromRecord(record);
		const dayLabel = (typeof record.getName === 'function' ? record.getName() : record.name) || dayIso || 'Today';

		this._activeDayModal = openDayTrackerModal({
			recordGuid: record.guid,
			dayIso,
			dayLabel,
			catalog: this._catalog,
			getEntry: () => readDayEntry(record),
			streaks: this._streaksByHabitId,
			collapsedGroups: this._collapsedGroups,
			ui: this.ui,
			onToggleGroup: (groupId) => this._toggleGroup(groupId),
			onValueChange: (habitId, nextVal) => {
				const current = readDayEntry(record);
				current.values[habitId] = nextVal;
				writeDayEntry(record, current, this._journalCol);
				this._updateHabitStreakLive(habitId, dayIso, current);
				this._updateTriggerProgress(record, dayIso);
			},
			onAddOption: async (habitId, label) => {
				const { catalog: nextCatalog, option } = addOptionToHabit(this._catalog, habitId, label);
				if (!option) return null;
				this._catalog = cacheCatalogLocally(nextCatalog);
				this._catalogVersion++;
				this._pendingInlineSave = true;
				return option;
			},
			onPeriodChange: (periodId, tagIds) => {
				const current = readDayEntry(record);
				current.activities[periodId] = tagIds;
				writeDayEntry(record, current, this._journalCol);
			},
			onMemoryChange: (nextMemory) => {
				const current = readDayEntry(record);
				current.memory = nextMemory;
				writeDayEntry(record, current, this._journalCol);
			},
			onAddActivityTag: async (label) => {
				const { catalog: nextCatalog, tag } = addActivityTag(this._catalog, label);
				if (!tag) return null;
				this._catalog = cacheCatalogLocally(nextCatalog);
				this._catalogVersion++;
				this._pendingInlineSave = true;
				return tag;
			},
			onDropdownClose: () => this._flushInlineCatalogSave(),
			onResetQuit: async (habitId, atIso) => {
				this._catalog = resetQuitHabit(this._catalog, habitId, atIso);
				this._catalogVersion++;
				await saveCatalog(this, this._catalog);
			},
			onOpenManage: (tab = 'active') => this._openManageModal(tab),
			onOpenReports: (tab = 'overview') => this._openReportsModal(tab),
			onClose: () => {
				this._activeDayModal = null;
				this._flushInlineCatalogSave();
				this._updateTriggerProgress(record, dayIso);
			}
		});
	}

	async _flushInlineCatalogSave() {
		if (!this._pendingInlineSave || this._unloaded) return;
		this._pendingInlineSave = false;
		this._savingCatalog = true;
		try {
			await saveCatalog(this, this._catalog);
		} finally {
			this._savingCatalog = false;
		}
	}

	_toggleGroup(groupId) {
		if (this._collapsedGroups.has(groupId)) {
			this._collapsedGroups.delete(groupId);
		} else {
			this._collapsedGroups.add(groupId);
		}
		saveCollapsedGroups(this._collapsedGroups);
	}

	_openManageModal(initialTab = 'active') {
		closeActiveTrackerDropdown();
		closeActiveReportsModal();
		this._manageModalOpen = true;
		this._catalogDirty = false;
		openManageHabitsModal({
			catalog: this._catalog,
			initialTab,
			ui: this.ui,
			onChangeCatalog: (nextCatalog) => {
				this._catalog = cacheCatalogLocally(nextCatalog);
				this._catalogVersion++;
				this._catalogDirty = true;
				this._syncAllPanels(true);
			},
			onOpenReports: () => this._openReportsModal('overview'),
			onClose: () => {
				this._manageModalOpen = false;
				if (this._catalogDirty && !this._unloaded) {
					this._catalogDirty = false;
					saveCatalog(this, this._catalog);
				}
			}
		});
	}

	async _openReportsModal(initialTab = 'overview') {
		closeActiveTrackerDropdown();
		const { entriesByDate, recordsByDate } = await this._collectJournalHistory();
		if (this._unloaded) return;
		openReportsModal({
			catalog: this._catalog,
			entriesByDate,
			recordsByDate,
			initialTab,
			ui: this.ui,
			onOpenRecord: (rec) => {
				const panel = this.ui.getActivePanel?.();
				if (panel && typeof panel.navigateTo === 'function' && rec?.guid) {
					panel.navigateTo({
						type: 'edit_panel',
						rootId: rec.guid,
						workspaceGuid: this.getWorkspaceGuid?.()
					});
				}
			},
			onOpenSettings: () => this._openManageModal('active')
		});
	}
}
