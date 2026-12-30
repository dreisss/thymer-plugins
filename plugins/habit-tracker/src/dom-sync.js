import { computeDayProgress } from './schema.js';
import { readDayEntry } from './storage.js';
import { extractIsoDateFromRecord } from './analytics.js';

const JOURNAL_PROPERTIES_SELECTOR = '.page-props-pills, .page-props-inline-button, .page-props-view-trigger, .tht-journal-trigger';

function containsJournalProperties(node) {
	return Boolean(
		node?.nodeType === 1 && (
			node.matches?.(JOURNAL_PROPERTIES_SELECTOR) ||
			node.querySelector?.(JOURNAL_PROPERTIES_SELECTOR)
		)
	);
}

/** Detect Journal property-bar DOM changes that can detach the Tracker trigger. */
export function shouldSyncTrackerForMutation(mutation) {
	const target = mutation?.target?.nodeType === 1 ? mutation.target : mutation?.target?.parentElement;
	if (target?.closest?.(JOURNAL_PROPERTIES_SELECTOR)) return true;
	for (const node of [...(mutation?.addedNodes || []), ...(mutation?.removedNodes || [])]) {
		if (containsJournalProperties(node)) return true;
	}
	return false;
}

function findPropsBarTarget(panelEl) {
	if (!panelEl) return null;
	const pills = panelEl.querySelector('.page-props-pills');
	if (pills) return pills;
	const fallbackBtn = panelEl.querySelector('.page-props-inline-button, .page-props-view-trigger');
	return fallbackBtn?.parentElement || null;
}

/**
 * Deep controller owning Journal property-bar trigger buttons (`Planner`, `Tracker`),
 * MutationObserver recovery, and live progress badge updates.
 */
export function createJournalTriggerController({
	ui,
	getCatalog,
	getCatalogVersion,
	isJournalRecord,
	onOpenTracker,
	onOpenPlanner,
	onSyncActiveModal
}) {
	let observer = null;
	let unloaded = false;
	const rafIds = new Set();

	const updateProgress = (record, dayIso) => {
		if (!record || typeof document === 'undefined') return;
		const entry = readDayEntry(record);
		const { done, total } = computeDayProgress(getCatalog(), entry.values, dayIso, entry.extraHabits);
		document.querySelectorAll(`.tht-journal-trigger[data-record-guid="${record.guid}"]`).forEach((btn) => {
			const badge = btn.querySelector('.tht-journal-trigger-badge');
			if (badge) {
				badge.textContent = `${done}/${total}`;
				badge.classList.toggle('is-complete', total > 0 && done === total);
			}
		});
	};

	const syncAllPanels = (forceRerender = false) => {
		if (unloaded || typeof document === 'undefined') return false;
		const panels = [...(ui.getPanels?.() || [])];
		const active = ui.getActivePanel?.();
		if (active && !panels.includes(active)) panels.push(active);

		let needsRetry = false;
		const catalog = getCatalog();
		const verStr = String(getCatalogVersion());

		for (const panel of panels) {
			const panelEl = panel?.getElement?.();
			if (!panelEl) continue;

			panelEl.querySelectorAll('.tht-container').forEach((el) => el.remove());

			const record = panel.getActiveRecord?.();
			const existingBtn = panelEl.querySelector('.tht-journal-trigger');
			const existingPlannerBtn = panelEl.querySelector('.tht-planner-trigger');

			if (!record || !isJournalRecord(record)) {
				if (existingBtn) existingBtn.remove();
				if (existingPlannerBtn) existingPlannerBtn.remove();
				continue;
			}

			const bar = findPropsBarTarget(panelEl);
			if (!bar) {
				needsRetry = true;
				continue;
			}

			if (
				!forceRerender &&
				existingBtn &&
				existingPlannerBtn &&
				existingBtn.dataset.recordGuid === record.guid &&
				existingBtn.dataset.catalogVersion === verStr &&
				existingBtn.parentElement === bar &&
				existingPlannerBtn.parentElement === bar
			) {
				continue;
			}

			if (existingBtn) existingBtn.remove();
			if (existingPlannerBtn) existingPlannerBtn.remove();

			const dayEntry = readDayEntry(record);
			const dayIso = extractIsoDateFromRecord(record);
			const { done, total } = computeDayProgress(catalog, dayEntry.values, dayIso, dayEntry.extraHabits);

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
				onOpenTracker?.(record);
			});

			const plannerBtn = document.createElement('button');
			plannerBtn.type = 'button';
			plannerBtn.className = 'tht-planner-trigger tht-journal-trigger button-none button-small button-minimal-hover';
			plannerBtn.dataset.recordGuid = record.guid;
			plannerBtn.dataset.catalogVersion = verStr;
			plannerBtn.title = 'Open Habit Planner';
			plannerBtn.setAttribute('aria-label', 'Open Habit Planner');
			plannerBtn.innerHTML = `
				<span class="ti ti-calendar-event" aria-hidden="true"></span>
				<span class="tht-journal-trigger-label">Planner</span>
			`;
			plannerBtn.addEventListener('click', (ev) => {
				ev.stopPropagation();
				onOpenPlanner?.(dayIso);
			});

			bar.append(plannerBtn, triggerBtn);
		}

		if (forceRerender) onSyncActiveModal?.();
		return needsRetry;
	};

	const scheduleSync = (attempt = 0) => {
		if (unloaded || typeof requestAnimationFrame !== 'function') return;
		const id = requestAnimationFrame(() => {
			rafIds.delete(id);
			if (unloaded) return;
			const needsRetry = syncAllPanels(false);
			if (needsRetry && attempt < 8) {
				scheduleSync(attempt + 1);
			}
		});
		rafIds.add(id);
	};

	const startObserver = () => {
		if (observer || typeof MutationObserver !== 'function' || typeof document === 'undefined' || !document.body) return;
		observer = new MutationObserver((mutations) => {
			if (mutations.some(shouldSyncTrackerForMutation)) scheduleSync(0);
		});
		observer.observe(document.body, { childList: true, subtree: true });
	};

	const dispose = () => {
		unloaded = true;
		observer?.disconnect();
		observer = null;
		for (const id of rafIds) {
			if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id);
		}
		rafIds.clear();
		if (typeof document !== 'undefined') {
			document.querySelectorAll('.tht-container, .tht-journal-trigger, .tht-planner-trigger').forEach((el) => el.remove());
		}
	};

	return {
		startObserver,
		scheduleSync,
		syncAllPanels,
		updateProgress,
		dispose
	};
}
