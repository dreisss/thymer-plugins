/**
 * Deep, DOM-free controller for Habit Planner.
 * Owns view-mode & visible-range state, parallel record/event/task loading,
 * and unified multi-day TrackerSession mutations so edits on any visible day
 * keep historyByDate, live streaks, and progress synchronized.
 */

import { getLocalIsoDate } from './schema.js';
import { addDaysIso, buildPeriodDates } from './analytics.js';
import { getWeekStartIso } from './planner-layout.js';

export function createPlannerController({
	workspace,
	plannerRepo = null,
	initialIso = null,
	todayIso = () => getLocalIsoDate()
}) {
	let viewMode = 'day'; // 'day' | '3days' | 'week' | 'month'
	let currentIso = initialIso || todayIso();
	let loadSeq = 0;
	let activeRecord = null;
	let activeSession = null;
	let activeEntry = { v: 1, values: {}, activities: {}, memory: '', extraHabits: [] };
	let dayTaskMetas = [];
	let cachedEvents = [];
	const sessionsByIso = new Map();
	const daysByIso = new Map();

	const getVisibleRange = (iso = currentIso, mode = viewMode) => {
		if (mode === 'month') {
			const p = buildPeriodDates('month', iso);
			return { startIso: p.startIso, endIso: p.endIso };
		}
		if (mode === 'week') {
			const s = getWeekStartIso(iso);
			return { startIso: s, endIso: addDaysIso(s, 6) };
		}
		if (mode === '3days') {
			return { startIso: iso, endIso: addDaysIso(iso, 2) };
		}
		return { startIso: iso, endIso: iso };
	};

	const getOrCreateDaySession = (iso, rec) => {
		if (!rec || typeof workspace.createDaySession !== 'function') return null;
		const existing = sessionsByIso.get(iso);
		if (existing && existing.getState().record?.guid === rec.guid) {
			return existing;
		}
		const session = workspace.createDaySession(rec, iso);
		sessionsByIso.set(iso, session);
		return session;
	};

	const getVisibleIsoList = (iso = currentIso, mode = viewMode) => {
		if (mode === 'day') return [iso];
		if (mode === '3days') return [0, 1, 2].map((i) => addDaysIso(iso, i));
		if (mode === 'week') {
			const s = getWeekStartIso(iso);
			return [0, 1, 2, 3, 4, 5, 6].map((i) => addDaysIso(s, i));
		}
		// month: 42 cells starting Monday before the 1st of month
		const [y, m] = iso.split('-').map(Number);
		const first = new Date(y, (m || 1) - 1, 1, 12, 0, 0);
		const startCell = new Date(y, (m || 1) - 1, 1 - ((first.getDay() + 6) % 7), 12, 0, 0);
		const list = [];
		for (let i = 0; i < 42; i++) {
			list.push(getLocalIsoDate(new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i, 12, 0, 0)));
		}
		return list;
	};

	const flushAll = async () => {
		const flushes = [];
		for (const session of sessionsByIso.values()) {
			flushes.push(session.flush().catch(() => {}));
		}
		if (activeSession?.flush) flushes.push(activeSession.flush().catch(() => {}));
		await Promise.all(flushes);
		workspace.flush?.();
	};

	const load = async (iso = currentIso, nextMode = viewMode) => {
		const seq = ++loadSeq;
		const targetIso = iso || todayIso();
		viewMode = nextMode || viewMode;

		await flushAll();
		const rec = await workspace.getRecordByIso(targetIso);
		if (seq !== loadSeq) return false;

		currentIso = targetIso;
		activeRecord = rec;
		if (activeRecord) {
			activeSession = getOrCreateDaySession(currentIso, activeRecord);
			activeEntry = activeSession ? activeSession.getEntry() : workspace.readEntry(activeRecord);
		} else {
			activeSession = null;
			activeEntry = { v: 1, values: {}, activities: {}, memory: '', extraHabits: [] };
		}

		const { startIso, endIso } = getVisibleRange(currentIso, viewMode);
		const visibleIsos = getVisibleIsoList(currentIso, viewMode);
		const missingIsos = visibleIsos.filter((dIso) => dIso !== currentIso);

		const [tasks, events, resolvedMap] = await Promise.all([
			viewMode === 'day' && plannerRepo
				? plannerRepo.getTasksForDay(currentIso, activeRecord)
				: Promise.resolve([]),
			plannerRepo ? plannerRepo.getEventsForRange(startIso, endIso) : Promise.resolve([]),
			typeof workspace.getRecordsByIsos === 'function'
				? workspace.getRecordsByIsos(missingIsos)
				: Promise.all(missingIsos.map((dIso) => workspace.getRecordByIso(dIso))).then(
					(recs) => new Map(missingIsos.map((dIso, i) => [dIso, recs[i] || null]))
				)
		]);
		if (seq !== loadSeq) return false;

		dayTaskMetas = tasks || [];
		daysByIso.clear();
		const dayRecordsByIso = new Map();
		const visibleSet = new Set(visibleIsos);
		for (const isoKey of sessionsByIso.keys()) {
			if (!visibleSet.has(isoKey)) sessionsByIso.delete(isoKey);
		}

		for (const dIso of visibleIsos) {
			const dRec = dIso === currentIso ? activeRecord : (resolvedMap.get(dIso) || null);
			if (dRec) dayRecordsByIso.set(dIso, dRec);
			const session = dRec ? getOrCreateDaySession(dIso, dRec) : null;
			const entry = session
				? session.getEntry()
				: (dRec ? workspace.readEntry(dRec) : { v: 1, values: {}, activities: {}, memory: '', extraHabits: [] });
			daysByIso.set(dIso, { iso: dIso, rec: dRec, session, entry });
		}

		const journalEvents = plannerRepo?.getJournalTimedEvents
			? await plannerRepo.getJournalTimedEvents(dayRecordsByIso, startIso, endIso)
			: [];
		if (seq !== loadSeq) return false;
		cachedEvents = [...(events || []), ...(journalEvents || [])];

		return true;
	};

	const getDayData = (iso) => daysByIso.get(iso) || {
		iso,
		rec: null,
		session: null,
		entry: { v: 1, values: {}, activities: {}, memory: '', extraHabits: [] }
	};

	const setHabitValue = async (iso, habitId, nextVal) => {
		const targetIso = iso || currentIso;
		const day = getDayData(targetIso);
		if (day.session) {
			day.session.setHabitValue(habitId, nextVal);
			day.entry = day.session.getEntry();
			if (targetIso === currentIso) activeEntry = day.entry;
			return;
		}
		day.entry.values[habitId] = nextVal;
		if (day.rec) await workspace.writeEntry(day.rec, day.entry);
	};

	const setPeriodTags = async (iso, periodId, nextIds) => {
		const targetIso = iso || currentIso;
		const day = getDayData(targetIso);
		if (day.session) {
			day.session.setPeriodTags(periodId, nextIds);
			day.entry = day.session.getEntry();
			if (targetIso === currentIso) activeEntry = day.entry;
			return;
		}
		day.entry.activities[periodId] = nextIds;
		if (day.rec) await workspace.writeEntry(day.rec, day.entry);
	};

	return {
		getViewMode: () => viewMode,
		setViewMode: (nextMode) => { viewMode = nextMode; },
		getCurrentIso: () => currentIso,
		getActiveRecord: () => activeRecord,
		getActiveSession: () => activeSession,
		getActiveEntry: () => activeEntry,
		getDayTasks: () => dayTaskMetas,
		getEventsForDay: (iso) => (cachedEvents || []).filter((ev) => ev.startIso <= iso && ev.endIso >= iso),
		getOffPeriodsForDay: (iso) => (workspace.getCatalog()?.offPeriods || []).filter(
			(op) => op?.startDate && op?.endDate && iso >= op.startDate && iso <= op.endDate
		),
		getDayData,
		getVisibleRange,
		getLoadSeq: () => loadSeq,
		load,
		setHabitValue,
		setPeriodTags,
		flushAll
	};
}
