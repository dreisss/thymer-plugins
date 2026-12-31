/**
 * Cohesive day-logging session for Habit Tracker.
 * Owns active day record switching, read-modify-write entry persistence,
 * synchronized `historyByDate` cache updates, and live streak/progress computation.
 */

import { computeDayProgress, getLocalIsoDate, isHabitCompleted } from './schema.js';
import { computeCurrentHabitStreak } from './analytics.js';

export function createTrackerSession({
	initialRecord,
	initialDayIso,
	getCatalog,
	historyByDate = {},
	streaksByHabitId = {},
	readEntry,
	writeEntry,
	resolveRecordByIso,
	todayIso = () => getLocalIsoDate(),
	onProgressChange = null,
	onStreakChange = null,
	onRerender = null
}) {
	let activeRecord = initialRecord;
	let activeDayIso = initialDayIso || todayIso();
	let activeEntry = readEntry(activeRecord);
	let pendingWrite = Promise.resolve();
	const pendingTimers = new Map();
	const completionIndexes = new Map();

	const schedulePending = (key, commitFn, delayMs = 180) => {
		const prev = pendingTimers.get(key);
		if (prev) clearTimeout(prev.timer);
		const timer = setTimeout(() => {
			pendingTimers.delete(key);
			commitFn();
		}, delayMs);
		pendingTimers.set(key, { timer, commit: commitFn });
	};

	const flushPending = (key = null) => {
		if (key !== null) {
			const entry = pendingTimers.get(key);
			if (entry) {
				clearTimeout(entry.timer);
				pendingTimers.delete(key);
				entry.commit();
			}
			return;
		}
		for (const [k, entry] of [...pendingTimers.entries()]) {
			clearTimeout(entry.timer);
			pendingTimers.delete(k);
			entry.commit();
		}
	};

	const persistEntry = (rec, entry) => {
		const snapshot = {
			...entry,
			values: { ...(entry?.values || {}) },
			activities: { ...(entry?.activities || {}) },
			extraHabits: Array.isArray(entry?.extraHabits) ? [...entry.extraHabits] : [],
			skippedHabits: Array.isArray(entry?.skippedHabits) ? [...entry.skippedHabits] : []
		};
		const p = Promise.resolve(writeEntry(rec, snapshot)).catch(() => {});
		pendingWrite = pendingWrite.then(() => p, () => p);
		return p;
	};

	const flush = async () => {
		flushPending();
		await pendingWrite;
	};

	const getCompletionIndex = (habit) => {
		let index = completionIndexes.get(habit.id);
		if (index) return index;
		const dates = new Set();
		for (const [iso, entry] of Object.entries(historyByDate)) {
			if (isHabitCompleted(habit, entry?.values?.[habit.id])) dates.add(iso);
		}
		index = {
			dates,
			earliestIso: dates.size ? [...dates].sort()[0] : null
		};
		completionIndexes.set(habit.id, index);
		return index;
	};

	const syncCompletionIndex = (habit, entry) => {
		const index = getCompletionIndex(habit);
		const completed = isHabitCompleted(habit, entry?.values?.[habit.id]);
		if (completed) index.dates.add(activeDayIso);
		else index.dates.delete(activeDayIso);
		if (completed && (!index.earliestIso || activeDayIso < index.earliestIso)) {
			index.earliestIso = activeDayIso;
		} else if (!completed && index.earliestIso === activeDayIso) {
			index.earliestIso = index.dates.size ? [...index.dates].sort()[0] : null;
		}
		return index;
	};

	const syncHistory = (entry) => {
		if (activeDayIso) {
			historyByDate[activeDayIso] = entry;
		}
	};

	const notifyProgress = (entry) => {
		const progress = computeDayProgress(
			getCatalog(),
			entry.values,
			activeDayIso,
			entry.extraHabits,
			entry.skippedHabits
		);
		onProgressChange?.(activeRecord, activeDayIso, progress);
		return progress;
	};

	const getEntry = () => activeEntry;

	const setHabitValue = (habitId, nextVal) => {
		const entry = activeEntry;
		entry.values[habitId] = nextVal;
		persistEntry(activeRecord, entry);
		syncHistory(entry);

		const catalog = getCatalog();
		const habit = catalog.habits.find((h) => h.id === habitId);
		let streak = streaksByHabitId[habitId] || 0;
		if (habit && habit.active && habit.type !== 'quit') {
			const completionIndex = syncCompletionIndex(habit, entry);
			streak = computeCurrentHabitStreak(habit, historyByDate, todayIso(), catalog, completionIndex);
			streaksByHabitId[habitId] = streak;
			onStreakChange?.(habitId, streak);
		}
		const progress = notifyProgress(entry);
		return { entry, progress, streak };
	};

	const addExtraHabit = (habitId) => {
		const entry = activeEntry;
		if (entry.extraHabits.includes(habitId)) return { entry, changed: false };
		entry.extraHabits = [...entry.extraHabits, habitId];
		persistEntry(activeRecord, entry);
		syncHistory(entry);
		const progress = notifyProgress(entry);
		onRerender?.();
		return { entry, progress, changed: true };
	};

	const removeExtraHabit = (habitId) => {
		const entry = activeEntry;
		if (!entry.extraHabits.includes(habitId)) return { entry, changed: false };
		entry.extraHabits = entry.extraHabits.filter((id) => id !== habitId);
		persistEntry(activeRecord, entry);
		syncHistory(entry);
		const progress = notifyProgress(entry);
		onRerender?.();
		return { entry, progress, changed: true };
	};

	const skipHabitForDay = (habitId) => {
		const entry = activeEntry;
		const prev = Array.isArray(entry.skippedHabits) ? entry.skippedHabits : [];
		if (prev.includes(habitId)) return { entry, changed: false };
		entry.skippedHabits = [...prev, habitId];
		persistEntry(activeRecord, entry);
		syncHistory(entry);
		const progress = notifyProgress(entry);
		onRerender?.();
		return { entry, progress, changed: true };
	};

	const unskipHabitForDay = (habitId) => {
		const entry = activeEntry;
		const prev = Array.isArray(entry.skippedHabits) ? entry.skippedHabits : [];
		if (!prev.includes(habitId)) return { entry, changed: false };
		entry.skippedHabits = prev.filter((id) => id !== habitId);
		persistEntry(activeRecord, entry);
		syncHistory(entry);
		const progress = notifyProgress(entry);
		onRerender?.();
		return { entry, progress, changed: true };
	};

	const setPeriodTags = (periodId, tagIds) => {
		const entry = activeEntry;
		entry.activities[periodId] = tagIds;
		persistEntry(activeRecord, entry);
		syncHistory(entry);
		return entry;
	};

	const setMemory = (nextMemory) => {
		const entry = activeEntry;
		entry.memory = nextMemory;
		persistEntry(activeRecord, entry);
		syncHistory(entry);
		return entry;
	};

	const selectDate = async (nextIso) => {
		if (!nextIso || typeof resolveRecordByIso !== 'function') return null;
		await flush();
		const nextRec = await resolveRecordByIso(nextIso);
		if (!nextRec) return null;
		activeRecord = nextRec;
		activeDayIso = nextIso;
		activeEntry = readEntry(activeRecord);
		return { recordGuid: nextRec.guid, dayIso: nextIso };
	};

	const getState = () => ({ record: activeRecord, dayIso: activeDayIso });

	return {
		getState,
		getEntry,
		setHabitValue,
		addExtraHabit,
		removeExtraHabit,
		skipHabitForDay,
		unskipHabitForDay,
		setPeriodTags,
		setMemory,
		selectDate,
		schedulePending,
		flushPending,
		flush
	};
}
