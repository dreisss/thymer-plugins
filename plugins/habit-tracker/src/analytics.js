/**
 * Pure date & analytics helpers for Habit Tracker streaks,
 * Week / Month / Year reports, Monthly Matrix, and Activities breakdown.
 */

import {
	hasRecordedValue,
	isHabitCompleted,
	isHabitScheduledForDate,
	isHabitActiveOnDate,
	normalizeQuitStartDate,
	getLocalIsoDate
} from './schema.js';

/**
 * Format a Date object as local YYYY-MM-DD.
 * @param {Date} d
 * @returns {string}
 */
export function toIsoDate(d) {
	return getLocalIsoDate(d);
}

/**
 * Parse a YYYY-MM-DD string into a local Date (noon to avoid DST shifts).
 * @param {string} iso
 * @returns {Date}
 */
export function fromIsoDate(iso) {
	const [y, m, d] = String(iso).split('-').map(Number);
	return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

/**
 * Shift an ISO date string by `deltaDays`.
 * @param {string} iso
 * @param {number} deltaDays
 * @returns {string}
 */
export function addDaysIso(iso, deltaDays) {
	const d = fromIsoDate(iso);
	d.setDate(d.getDate() + deltaDays);
	return toIsoDate(d);
}

/**
 * Extract a YYYY-MM-DD string from a Thymer Journal record.
 * Handles YYYYMMDD guids (Thymer's standard journal guid), YYYY-MM-DD strings,
 * and human-readable date titles (e.g. "Dec 20, 2026").
 * @param {any} record
 * @returns {string|null}
 */
export function extractIsoDateFromRecord(record) {
	if (!record) return null;

	// Native Thymer SDK API for Journal pages
	if (typeof record.getJournalDetails === 'function') {
		try {
			const details = record.getJournalDetails();
			if (details?.date instanceof Date && !Number.isNaN(details.date.getTime())) {
				return toIsoDate(details.date);
			}
		} catch {}
	}

	const candidates = [
		record.guid,
		typeof record.getName === 'function' ? record.getName() : record.name,
		record.prop?.('date')?.text?.()
	];

	for (const raw of candidates) {
		if (!raw || typeof raw !== 'string') continue;
		const s = raw.trim();
		// Standard YYYY-MM-DD
		const isoMatch = s.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
		if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
		// Compact YYYYMMDD (Thymer Journal record GUID format)
		const compactMatch = s.match(/^(\d{4})(\d{2})(\d{2})$/);
		if (compactMatch) {
			const y = Number(compactMatch[1]);
			const m = Number(compactMatch[2]);
			const d = Number(compactMatch[3]);
			if (y >= 1970 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
				return `${compactMatch[1]}-${compactMatch[2]}-${compactMatch[3]}`;
			}
		}
	}

	// Fallback: Date.parse on record name (e.g., "December 20, 2026" or "Sun, Dec 20, 2026")
	const name = typeof record.getName === 'function' ? record.getName() : record.name;
	if (typeof name === 'string' && name.trim()) {
		const ts = Date.parse(name.trim());
		if (Number.isFinite(ts)) {
			const d = new Date(ts);
			if (d.getFullYear() >= 1970 && d.getFullYear() <= 2100) {
				return toIsoDate(d);
			}
		}
	}

	return null;
}

/** Journal pages are identified through Thymer's supported PluginRecord API. */
export function isJournalRecord(record) {
	if (!record || typeof record.getJournalDetails !== 'function') return false;
	try {
		return Boolean(record.getJournalDetails());
	} catch {
		return false;
	}
}

/**
 * Build an ordered array of YYYY-MM-DD strings for a given period mode and anchor date.
 * @param {'week'|'month'|'year'} mode
 * @param {string} anchorIso
 * @returns {{dates: string[], label: string, startIso: string, endIso: string}}
 */
export function buildPeriodDates(mode, anchorIso) {
	const anchor = fromIsoDate(anchorIso);
	const dates = [];

	if (mode === 'week') {
		// Monday-based week
		const dow = (anchor.getDay() + 6) % 7;
		const start = new Date(anchor);
		start.setDate(anchor.getDate() - dow);
		for (let i = 0; i < 7; i++) {
			const cur = new Date(start);
			cur.setDate(start.getDate() + i);
			dates.push(toIsoDate(cur));
		}
		const end = fromIsoDate(dates[6]);
		const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
		return {
			dates,
			label: `${fmt(start)} – ${fmt(end)}, ${end.getFullYear()}`,
			startIso: dates[0],
			endIso: dates[6]
		};
	}

	if (mode === 'year') {
		const year = anchor.getFullYear();
		const cur = new Date(year, 0, 1, 12, 0, 0);
		while (cur.getFullYear() === year) {
			dates.push(toIsoDate(cur));
			cur.setDate(cur.getDate() + 1);
		}
		return {
			dates,
			label: String(year),
			startIso: dates[0],
			endIso: dates[dates.length - 1]
		};
	}

	// Default: month
	const year = anchor.getFullYear();
	const month = anchor.getMonth();
	const cur = new Date(year, month, 1, 12, 0, 0);
	while (cur.getMonth() === month) {
		dates.push(toIsoDate(cur));
		cur.setDate(cur.getDate() + 1);
	}
	const label = anchor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
	return {
		dates,
		label,
		startIso: dates[0],
		endIso: dates[dates.length - 1]
	};
}

/**
 * Shift an anchor ISO date by -1 or +1 period (`week`, `month`, `year`).
 * @param {'week'|'month'|'year'} mode
 * @param {string} anchorIso
 * @param {-1|1} delta
 * @returns {string}
 */
export function shiftPeriodAnchor(mode, anchorIso, delta) {
	const d = fromIsoDate(anchorIso);
	if (mode === 'week') {
		d.setDate(d.getDate() + delta * 7);
	} else if (mode === 'year') {
		d.setFullYear(d.getFullYear() + delta);
	} else {
		d.setDate(1);
		d.setMonth(d.getMonth() + delta);
	}
	return toIsoDate(d);
}

/**
 * Compute current streak and all-time best streak while respecting `habit.daysOfWeek`.
 * Unscheduled (rest) days NEVER break a streak; completing on a rest day still counts as +1.
 * @param {any} habit
 * @param {Record<string, {values?: Record<string, any>}>} entriesByDate
 * @param {string} [todayIso]
 * @returns {{current: number, best: number}}
 */
function getMondayWeekKey(iso) {
	const d = fromIsoDate(iso);
	const dow = (d.getDay() + 6) % 7;
	d.setDate(d.getDate() - dow);
	return toIsoDate(d);
}

function getWeekDoneCount(weekKey, doneSet) {
	let count = 0;
	for (let i = 0; i < 7; i++) {
		if (doneSet.has(addDaysIso(weekKey, i))) count++;
	}
	return count;
}

function shouldBreakStreakOnMiss(habit, iso, doneSet, entriesByDate, catalog, currentWeekKey, weekCountCache) {
	if (!isHabitScheduledForDate(habit, iso, catalog, entriesByDate?.[iso])) return false;
	const wt = Number(habit?.weeklyTarget);
	if (Number.isInteger(wt) && wt >= 1 && wt <= 7) {
		const wk = getMondayWeekKey(iso);
		if (wk === currentWeekKey) return false;
		let count = weekCountCache.get(wk);
		if (count === undefined) {
			count = getWeekDoneCount(wk, doneSet);
			weekCountCache.set(wk, count);
		}
		return count < wt;
	}
	return true;
}

export function computeWeeklyHabitProgress(habit, entriesByDate, dayIso) {
	const target = Number(habit?.weeklyTarget);
	if (!habit || !Number.isInteger(target) || target < 1 || target > 7 || !dayIso) return null;
	const wk = getMondayWeekKey(dayIso);
	let done = 0;
	for (let i = 0; i < 7; i++) {
		const iso = addDaysIso(wk, i);
		if (isHabitCompleted(habit, entriesByDate?.[iso]?.values?.[habit.id], iso)) done++;
	}
	return { done, target };
}

export function computeHabitStreak(habit, entriesByDate, todayIso = getLocalIsoDate(), catalog = null) {
	if (habit?.type === 'quit') {
		const rawStart = String(habit.quitStartedAt || '').trim();
		const startIsoMatch = rawStart.match(/^(\d{4}-\d{2}-\d{2})/);
		const startIso = startIsoMatch ? startIsoMatch[1] : (Number.isFinite(Date.parse(rawStart)) ? toIsoDate(new Date(rawStart)) : todayIso);
		if (startIso > todayIso) return { current: 0, best: 0 };

		let current = 0;
		let cursor = todayIso;
		let safety = 0;
		while (cursor >= startIso && safety < 4000) {
			safety++;
			const val = entriesByDate?.[cursor]?.values?.[habit.id];
			const slipped = val === 'slipped' || val?.slipped === true;
			const scheduled = isHabitScheduledForDate(habit, cursor, catalog, entriesByDate?.[cursor]);
			if (slipped) break;
			if (scheduled) current++;
			cursor = addDaysIso(cursor, -1);
		}

		let best = current;
		let run = 0;
		let walk = startIso;
		let fwdSafety = 0;
		while (walk <= todayIso && fwdSafety < 4000) {
			fwdSafety++;
			const val = entriesByDate?.[walk]?.values?.[habit.id];
			const slipped = val === 'slipped' || val?.slipped === true;
			const scheduled = isHabitScheduledForDate(habit, walk, catalog, entriesByDate?.[walk]);
			if (slipped) {
				run = 0;
			} else if (scheduled) {
				run++;
				if (run > best) best = run;
			}
			walk = addDaysIso(walk, 1);
		}
		return { current, best };
	}

	const doneDates = [];
	for (const [iso, entry] of Object.entries(entriesByDate || {})) {
		if (isHabitCompleted(habit, entry?.values?.[habit.id])) {
			doneDates.push(iso);
		}
	}
	if (doneDates.length === 0) return { current: 0, best: 0 };

	const doneSet = new Set(doneDates);
	doneDates.sort();
	const earliestIso = doneDates[0];
	const currentWeekKey = getMondayWeekKey(todayIso);
	const weekCountCache = new Map();

	// Current streak: walk backwards from today (today itself is optional if not yet completed)
	let current = 0;
	let cursor = todayIso;
	let safety = 0;
	while (cursor >= earliestIso && safety < 4000) {
		safety++;
		const done = doneSet.has(cursor);
		if (done) {
			current++;
		} else if (cursor !== todayIso && shouldBreakStreakOnMiss(habit, cursor, doneSet, entriesByDate, catalog, currentWeekKey, weekCountCache)) {
			break;
		}
		cursor = addDaysIso(cursor, -1);
	}

	// Best streak: walk forward from earliest completed date to latest completed date
	const latestIso = doneDates[doneDates.length - 1];
	let best = 0;
	let run = 0;
	let walk = earliestIso;
	let fwdSafety = 0;
	while (walk <= latestIso && fwdSafety < 4000) {
		fwdSafety++;
		if (doneSet.has(walk)) {
			run++;
			if (run > best) best = run;
		} else if (shouldBreakStreakOnMiss(habit, walk, doneSet, entriesByDate, catalog, currentWeekKey, weekCountCache)) {
			run = 0;
		}
		walk = addDaysIso(walk, 1);
	}

	return { current, best };
}

/** Compute only the current streak from a maintained completion-date index. */
export function computeCurrentHabitStreak(habit, entriesByDate, todayIso, catalog, completionIndex) {
	if (habit?.type === 'quit') return computeHabitStreak(habit, entriesByDate, todayIso, catalog).current;
	if (!completionIndex?.dates?.size || !completionIndex.earliestIso) return 0;

	const currentWeekKey = getMondayWeekKey(todayIso);
	const weekCountCache = new Map();
	let current = 0;
	let cursor = todayIso;
	let safety = 0;
	while (cursor >= completionIndex.earliestIso && safety < 4000) {
		safety++;
		if (completionIndex.dates.has(cursor)) {
			current++;
		} else if (cursor !== todayIso && shouldBreakStreakOnMiss(habit, cursor, completionIndex.dates, entriesByDate, catalog, currentWeekKey, weekCountCache)) {
			break;
		}
		cursor = addDaysIso(cursor, -1);
	}
	return current;
}

/**
 * Compute statistics and daily series for a single habit across `dates`.
 * @param {any} habit
 * @param {Record<string, {values?: Record<string, any>}>} entriesByDate
 * @param {string[]} dates
 * @param {string} [todayIso]
 * @param {any} [catalog]
 */
export function computeHabitStats(habit, entriesByDate, dates, todayIso = getLocalIsoDate(), catalog = null) {
	let completedDays = 0;
	let scheduledElapsedDays = 0;
	let totalValue = 0;
	let maxValue = 0;
	let targetHits = 0;
	const target = typeof habit.target === 'number' && habit.target > 0 ? habit.target : 0;

	const quitStartIso = habit.type === 'quit' ? normalizeQuitStartDate(habit.quitStartedAt) : null;

	const series = dates.map((iso) => {
		const isFuture = iso > todayIso;
		const activeOnDay = isHabitActiveOnDate(habit, iso);
		const isBeforeStart = Boolean((quitStartIso && iso < quitStartIso) || (habit.createdAt && iso < habit.createdAt));
		const isAfterArchive = Boolean(!habit.active && habit.archivedAt && iso >= habit.archivedAt);
		const scheduled = isHabitScheduledForDate(habit, iso, catalog, entriesByDate?.[iso]);
		const val = entriesByDate?.[iso]?.values?.[habit.id];
		const recorded = hasRecordedValue(habit, val);
		const countsInSchedule = !isFuture && scheduled && (activeOnDay || recorded);
		if (countsInSchedule && (!quitStartIso || iso >= quitStartIso)) scheduledElapsedDays++;
		const done = habit.type === 'quit'
			? (!isFuture && !isBeforeStart && !isAfterArchive && scheduled && isHabitCompleted(habit, val, iso, todayIso))
			: isHabitCompleted(habit, val);
		if (done) completedDays++;

		let numVal = 0;
		let intensity = 0; // 0..1 for heatmap shading
		if (habit.type === 'number') {
			numVal = typeof val === 'number' && Number.isFinite(val) && val > 0 ? val : 0;
			totalValue += numVal;
			if (numVal > maxValue) maxValue = numVal;
			if (target > 0) {
				if (numVal >= target) targetHits++;
				intensity = Math.min(1, numVal / target);
			} else {
				intensity = numVal > 0 ? 1 : 0;
			}
		} else {
			intensity = done ? 1 : 0;
		}

		return {
			iso,
			isFuture,
			isBeforeStart,
			isAfterArchive,
			scheduled: scheduled && !isBeforeStart && !isAfterArchive,
			done,
			recorded: habit.type === 'quit' ? (!isFuture && !isBeforeStart && !isAfterArchive && scheduled && recorded) : recorded,
			value: val,
			numVal,
			intensity
		};
	});

	// Normalize intensity for number habits without explicit target
	if (habit.type === 'number' && !target && maxValue > 0) {
		for (const pt of series) {
			pt.intensity = pt.numVal > 0 ? Math.max(0.25, pt.numVal / maxValue) : 0;
		}
	}

	const denom = Math.max(1, scheduledElapsedDays);
	const rate = Math.min(100, Math.round((completedDays / denom) * 100));
	const avgValue = completedDays > 0 ? Math.round((totalValue / completedDays) * 10) / 10 : 0;
	const streaks = computeHabitStreak(habit, entriesByDate, todayIso, catalog);
	let periodBestStreak = 0;
	let periodRun = 0;
	for (const pt of series) {
		if (pt.isFuture || pt.isBeforeStart) continue;
		if (pt.done) {
			periodRun++;
			if (periodRun > periodBestStreak) periodBestStreak = periodRun;
		} else if (pt.scheduled) {
			periodRun = 0;
		}
	}
	const optionBreakdown = (habit.type === 'select' || habit.type === 'multiselect')
		? computeOptionBreakdown(habit, entriesByDate, dates)
		: { items: [], totalSelections: 0 };

	return {
		completedDays,
		elapsedDays: scheduledElapsedDays,
		totalDays: dates.length,
		rate,
		totalValue,
		avgValue,
		maxValue,
		target,
		targetHits,
		currentStreak: streaks.current,
		bestStreak: periodBestStreak,
		allTimeBestStreak: streaks.best,
		optionBreakdown,
		series
	};
}

/**
 * Aggregate per-option counts and shares for `select` / `multiselect` habits across `dates`.
 * @param {any} habit
 * @param {Record<string, {values?: Record<string, any>}>} entriesByDate
 * @param {string[]} dates
 * @returns {{items: Array<{id: string, label: string, color: string, icon: string, count: number, pct: number}>, totalSelections: number}}
 */
export function computeOptionBreakdown(habit, entriesByDate, dates) {
	if (!habit || (habit.type !== 'select' && habit.type !== 'multiselect')) {
		return { items: [], totalSelections: 0 };
	}
	const counts = new Map();
	let totalSelections = 0;

	for (const iso of dates || []) {
		const val = entriesByDate?.[iso]?.values?.[habit.id];
		if (habit.type === 'select') {
			if (typeof val === 'string' && val.trim()) {
				const id = val.trim();
				counts.set(id, (counts.get(id) || 0) + 1);
				totalSelections++;
			}
		} else if (Array.isArray(val)) {
			const seenToday = new Set();
			for (const rawId of val) {
				if (typeof rawId !== 'string' || !rawId.trim()) continue;
				const id = rawId.trim();
				if (seenToday.has(id)) continue;
				seenToday.add(id);
				counts.set(id, (counts.get(id) || 0) + 1);
				totalSelections++;
			}
		}
	}

	const optDefs = Array.isArray(habit.options) ? habit.options : [];
	const items = [...counts.entries()]
		.map(([id, count]) => {
			const def = optDefs.find((o) => o.id === id);
			return {
				id,
				label: def?.label || id,
				color: def?.color || habit.color || 'blue',
				icon: def?.icon || '',
				count,
				pct: totalSelections > 0 ? Math.round((count / totalSelections) * 100) : 0
			};
		})
		.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

	return { items, totalSelections };
}

/**
 * Compute SVG line-chart coordinates for a numeric habit's daily series.
 * Only non-future points are connected into the polyline/area so future days do not drop to 0.
 * @param {Array<{iso: string, numVal: number, isFuture: boolean}>} series
 * @param {number} [target=0]
 * @param {{width?: number, height?: number, padX?: number, padTop?: number, padBottom?: number}} [dims]
 */
export function computeNumericLineChartData(
	series = [],
	target = 0,
	{ width = 560, height = 96, padX = 10, padTop = 12, padBottom = 18 } = {}
) {
	const plotW = Math.max(1, width - padX * 2);
	const baselineY = height - padBottom;
	const plotH = Math.max(1, baselineY - padTop);

	let maxSeriesVal = 0;
	for (const pt of series) {
		if (!pt.isFuture && pt.numVal > maxSeriesVal) maxSeriesVal = pt.numVal;
	}
	const safeTarget = typeof target === 'number' && Number.isFinite(target) && target > 0 ? target : 0;
	const maxY = Math.max(safeTarget, maxSeriesVal, 1);

	const yFor = (val) => {
		const clamped = Math.max(0, Math.min(maxY, val));
		return Number((baselineY - (clamped / maxY) * plotH).toFixed(2));
	};

	const n = series.length;
	const points = series.map((pt, idx) => {
		const x = n <= 1
			? Number((padX + plotW / 2).toFixed(2))
			: Number((padX + (idx / (n - 1)) * plotW).toFixed(2));
		const y = yFor(pt.numVal || 0);
		return {
			iso: pt.iso,
			numVal: pt.numVal || 0,
			isFuture: Boolean(pt.isFuture),
			hasValue: (pt.numVal || 0) > 0,
			x,
			y
		};
	});

	const elapsed = points.filter((p) => !p.isFuture);
	const polylinePoints = elapsed.map((p) => `${p.x},${p.y}`).join(' ');
	const areaPoints = elapsed.length > 0
		? `${elapsed[0].x},${baselineY} ${polylinePoints} ${elapsed[elapsed.length - 1].x},${baselineY}`
		: '';
	const targetY = safeTarget > 0 ? yFor(safeTarget) : null;

	return {
		width,
		height,
		maxY,
		target: safeTarget,
		targetY,
		baselineY,
		points,
		elapsedPoints: elapsed,
		polylinePoints,
		areaPoints
	};
}

/**
 * Aggregate Activity Tag usage and Daily Memories across `dates`.
 * @param {any} catalog
 * @param {Record<string, {activities?: Record<string, string[]>, memory?: string}>} entriesByDate
 * @param {string[]} dates
 */
export function computeActivitiesBreakdown(catalog, entriesByDate, dates) {
	const tagCounts = new Map();
	const periodCounts = new Map();
	const memories = [];

	for (const iso of dates) {
		const entry = entriesByDate?.[iso];
		if (!entry) continue;

		if (entry.activities && typeof entry.activities === 'object') {
			for (const [periodId, tagIds] of Object.entries(entry.activities)) {
				if (!Array.isArray(tagIds) || tagIds.length === 0) continue;
				periodCounts.set(periodId, (periodCounts.get(periodId) || 0) + 1);
				for (const tagId of tagIds) {
					tagCounts.set(tagId, (tagCounts.get(tagId) || 0) + 1);
				}
			}
		}

		if (typeof entry.memory === 'string' && entry.memory.trim()) {
			memories.push({ iso, text: entry.memory.trim() });
		}
	}

	const tagDefs = catalog?.activities?.tags || [];
	const tags = [...tagCounts.entries()]
		.map(([id, count]) => {
			const def = tagDefs.find((t) => t.id === id);
			return {
				id,
				label: def?.label || id,
				color: def?.color || 'blue',
				icon: def?.icon || '',
				count
			};
		})
		.sort((a, b) => b.count - a.count);

	const periodDefs = catalog?.activities?.periods || [];
	const periods = periodDefs
		.filter((p) => p.active || periodCounts.has(p.id))
		.sort((a, b) => a.order - b.order)
		.map((p) => ({
			id: p.id,
			name: p.name,
			icon: p.icon,
			color: p.color || 'blue',
			daysLogged: periodCounts.get(p.id) || 0
		}));

	memories.reverse(); // newest first
	return { tags, periods, memories };
}

function escapeCsvCell(val) {
	const s = String(val ?? '');
	if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
	return s;
}

/**
 * Export the selected period's habit values, activities, and daily memories as RFC-4180 CSV.
 * @param {any} catalog
 * @param {Record<string, any>} entriesByDate
 * @param {string[]} dates
 * @returns {string}
 */
export function exportReportAsCsv(catalog, entriesByDate, dates) {
	const habits = (catalog?.habits || []).filter((h) => h.active);
	const periods = (catalog?.activities?.periods || []).filter((p) => p.active);
	const tagLabels = new Map((catalog?.activities?.tags || []).map((t) => [t.id, t.label]));

	const header = [
		'Date',
		...habits.map((h) => h.name),
		...periods.map((p) => p.name),
		'Memory'
	];
	const rows = [header.map(escapeCsvCell).join(',')];

	for (const iso of dates) {
		const entry = entriesByDate?.[iso] || {};
		const values = entry.values || {};
		const activities = entry.activities || {};

		const habitCells = habits.map((h) => {
			const v = values[h.id];
			if (h.type === 'checkbox') return v === true ? '1' : '';
			if (h.type === 'number') return typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
			if (h.type === 'select') {
				const opt = (h.options || []).find((o) => o.id === v);
				return opt ? opt.label : (v || '');
			}
			if (h.type === 'multiselect' && Array.isArray(v)) {
				return v.map((id) => (h.options || []).find((o) => o.id === id)?.label || id).join('; ');
			}
			if (h.type === 'text') return typeof v === 'string' ? v : '';
			if (h.type === 'quit') return h.quitStartedAt || '';
			return '';
		});

		const periodCells = periods.map((p) => {
			const ids = activities[p.id];
			if (!Array.isArray(ids) || ids.length === 0) return '';
			return ids.map((id) => tagLabels.get(id) || id).join('; ');
		});

		rows.push([iso, ...habitCells, ...periodCells, entry.memory || ''].map(escapeCsvCell).join(','));
	}

	return rows.join('\n');
}

/**
 * Export the selected period's tracker data as pretty-printed JSON.
 * @param {any} catalog
 * @param {Record<string, any>} entriesByDate
 * @param {string[]} dates
 * @param {string} [periodLabel]
 * @returns {string}
 */
export function exportReportAsJson(catalog, entriesByDate, dates, periodLabel = '') {
	const days = {};
	for (const iso of dates) {
		if (entriesByDate?.[iso]) days[iso] = entriesByDate[iso];
	}
	return JSON.stringify(
		{
			exportedAt: new Date().toISOString(),
			period: periodLabel,
			range: { start: dates[0] || null, end: dates[dates.length - 1] || null },
			habits: catalog?.habits || [],
			activities: catalog?.activities || {},
			days
		},
		null,
		2
	);
}
