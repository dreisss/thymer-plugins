import { addOptionToHabit, addActivityTag } from './schema.js';
import {
	findJournalCollection,
	ensureTrackerField,
	readDayEntry,
	writeDayEntry,
	loadCatalog,
	saveCatalog,
	loadSectionCollapsed,
	saveSectionCollapsed,
	loadActivitiesCollapsed,
	saveActivitiesCollapsed,
	loadCollapsedGroups,
	saveCollapsedGroups
} from './storage.js';
import { buildStyles } from './styles.js';
import {
	createTrackerSection,
	closeActiveTrackerDropdown
} from './tracker-section.js';
import { createActivitiesSection } from './activities-section.js';
import {
	openManageHabitsModal,
	closeActiveManageModal
} from './manage-modal.js';

export class Plugin extends AppPlugin {
	onLoad() {
		this._unloaded = false;
		this._eventIds = [];
		this._uiHandles = [];
		this._rafIds = new Set();
		this._journalCol = null;
		this._journalGuid = null;
		this._catalogVersion = 0;

		this._catalog = loadCatalog(this);
		this._collapsed = loadSectionCollapsed();
		this._activitiesCollapsed = loadActivitiesCollapsed();
		this._collapsedGroups = loadCollapsedGroups();

		this.ui.injectCSS(buildStyles());
		this._registerCommands();
		this._registerEvents();

		this._initJournal().then(() => {
			if (!this._unloaded) this._syncAllPanels(true);
		});
	}

	onUnload() {
		this._unloaded = true;
		closeActiveTrackerDropdown();
		closeActiveManageModal();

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
			document.querySelectorAll('.tht-container').forEach((el) => el.remove());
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
			})
		);
	}

	_registerEvents() {
		const scheduleSync = () => this._schedulePanelSync(0);

		this._eventIds.push(
			this.events.on('panel.navigated', scheduleSync),
			this.events.on('panel.focused', scheduleSync),
			this.events.on('reload', () => {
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

	_isJournalRecord(record, panelEl = null) {
		if (!record) return false;
		const col = record.collection;
		if (col && typeof col.isJournalPlugin === 'function' && col.isJournalPlugin()) return true;
		if (this._journalGuid && col?.getGuid?.() === this._journalGuid) return true;
		if (panelEl && panelEl.querySelector?.('.upcoming-container')) return true;
		return false;
	}

	_findMountTarget(panelEl) {
		if (!panelEl) return null;
		const upcoming = panelEl.querySelector('.upcoming-container');
		if (upcoming && upcoming.parentElement) {
			return { parent: upcoming.parentElement, before: upcoming };
		}
		// Fallback on days where Upcoming might not be rendered: mount right before the main listview-editor
		const editors = panelEl.querySelectorAll('listview-editor');
		for (const ed of editors) {
			if (!ed.closest('.id--auxiliary-listview') && ed.parentElement) {
				return { parent: ed.parentElement, before: ed };
			}
		}
		return null;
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

			const record = panel.getActiveRecord?.();
			const existingTracker = panelEl.querySelector('.tht-container:not(.tht-activities-container)');
			const existingActivities = panelEl.querySelector('.tht-activities-container');

			if (!record || !this._isJournalRecord(record, panelEl)) {
				if (existingTracker) existingTracker.remove();
				if (existingActivities) existingActivities.remove();
				continue;
			}

			const mount = this._findMountTarget(panelEl);
			if (!mount) {
				needsRetry = true;
				continue;
			}

			const verStr = String(this._catalogVersion);
			if (
				!forceRerender &&
				existingTracker &&
				existingActivities &&
				existingTracker.dataset.recordGuid === record.guid &&
				existingTracker.dataset.catalogVersion === verStr &&
				existingTracker.parentElement === mount.parent &&
				existingActivities.parentElement === mount.parent
			) {
				// Ensure order stays: Tracker -> Activities -> Upcoming
				if (existingActivities.nextElementSibling !== mount.before) {
					mount.parent.insertBefore(existingActivities, mount.before);
				}
				if (existingTracker.nextElementSibling !== existingActivities) {
					mount.parent.insertBefore(existingTracker, existingActivities);
				}
				continue;
			}

			if (existingTracker) existingTracker.remove();
			if (existingActivities) existingActivities.remove();

			const dayEntry = readDayEntry(record);

			const trackerEl = createTrackerSection({
				recordGuid: record.guid,
				catalog: this._catalog,
				values: dayEntry.values,
				collapsed: this._collapsed,
				collapsedGroups: this._collapsedGroups,
				onToggleSection: () => this._toggleSection(false),
				onToggleGroup: (groupId) => this._toggleGroup(groupId),
				onValueChange: (habitId, nextVal) => {
					const current = readDayEntry(record);
					current.values[habitId] = nextVal;
					writeDayEntry(record, current, this._journalCol);
				},
				onAddOption: async (habitId, label) => {
					const { catalog: nextCatalog, option } = addOptionToHabit(this._catalog, habitId, label);
					if (!option) return null;
					this._catalog = nextCatalog;
					this._catalogVersion++;
					await saveCatalog(this, this._catalog);
					return option;
				},
				onOpenManage: () => this._openManageModal('active')
			});
			trackerEl.dataset.catalogVersion = verStr;

			const activitiesEl = createActivitiesSection({
				recordGuid: record.guid,
				catalog: this._catalog,
				activities: dayEntry.activities,
				memory: dayEntry.memory,
				collapsed: this._activitiesCollapsed,
				onToggleSection: () => this._toggleActivitiesSection(false),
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
					this._catalog = nextCatalog;
					this._catalogVersion++;
					await saveCatalog(this, this._catalog);
					return tag;
				},
				onOpenManage: () => this._openManageModal('activities')
			});
			activitiesEl.dataset.catalogVersion = verStr;

			mount.parent.insertBefore(trackerEl, mount.before);
			mount.parent.insertBefore(activitiesEl, mount.before);
		}

		return needsRetry;
	}

	_toggleSection(syncDom = true) {
		this._collapsed = !this._collapsed;
		saveSectionCollapsed(this._collapsed);
		if (syncDom && typeof document !== 'undefined') {
			document.querySelectorAll('.tht-container:not(.tht-activities-container)').forEach((el) => {
				el.classList.toggle('is-collapsed', this._collapsed);
			});
		}
	}

	_toggleActivitiesSection(syncDom = true) {
		this._activitiesCollapsed = !this._activitiesCollapsed;
		saveActivitiesCollapsed(this._activitiesCollapsed);
		if (syncDom && typeof document !== 'undefined') {
			document.querySelectorAll('.tht-activities-container').forEach((el) => {
				el.classList.toggle('is-collapsed', this._activitiesCollapsed);
			});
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
		openManageHabitsModal({
			catalog: this._catalog,
			initialTab,
			ui: this.ui,
			onSaveCatalog: async (nextCatalog) => {
				this._catalog = nextCatalog;
				this._catalogVersion++;
				await saveCatalog(this, this._catalog);
				this._syncAllPanels(true);
			}
		});
	}
}
