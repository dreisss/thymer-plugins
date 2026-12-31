/**
 * Pure data model, defaults, validation, CRUD helpers, and daily entry codec
 * for the Habit Tracker plugin.
 */

export const HABIT_TYPES = ['checkbox', 'number', 'select', 'multiselect', 'text', 'quit'];

export const OPTION_COLORS = ['blue', 'green', 'orange', 'purple', 'pink', 'cyan', 'yellow', 'red'];

export const ALL_DAYS_OF_WEEK = [0, 1, 2, 3, 4, 5, 6]; // 0 = Sun .. 6 = Sat

/**
 * Normalize a daysOfWeek array to sorted unique integers 0..6 (defaults to all 7 days).
 * @param {any} raw
 * @returns {number[]}
 */
export function normalizeDaysOfWeek(raw) {
	if (!Array.isArray(raw) || raw.length === 0) return [...ALL_DAYS_OF_WEEK];
	const set = new Set();
	for (const d of raw) {
		const n = Number(d);
		if (Number.isInteger(n) && n >= 0 && n <= 6) set.add(n);
	}
	return set.size > 0 ? [...set].sort((a, b) => a - b) : [...ALL_DAYS_OF_WEEK];
}

/**
 * Return true if `habit` is scheduled for the given `YYYY-MM-DD` date.
 * @param {{daysOfWeek?: number[]}} habit
 * @param {string|null|undefined} isoDate
 * @returns {boolean}
 */
function isItemInOffPeriod(item, isoDate, catalog, idKey) {
	if (!isoDate || typeof isoDate !== 'string' || !Array.isArray(catalog?.offPeriods)) return false;
	for (const off of catalog.offPeriods) {
		if (!off?.startDate || !off?.endDate) continue;
		if (isoDate < off.startDate || isoDate > off.endDate) continue;
		if (off.scope === 'all') return true;
		if (Array.isArray(off[idKey]) && item?.id && off[idKey].includes(item.id)) return true;
	}
	return false;
}

export function isHabitInOffPeriod(habit, isoDate, catalog = null) {
	return isItemInOffPeriod(habit, isoDate, catalog, 'habitIds');
}

export function isPeriodInOffPeriod(period, isoDate, catalog = null) {
	return isItemInOffPeriod(period, isoDate, catalog, 'periodIds');
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function normalizeScheduleHistory(rawHistory, fallback = {}) {
	if (!Array.isArray(rawHistory) || rawHistory.length === 0) return [];
	const byDate = new Map();
	for (const snap of rawHistory) {
		if (!snap || typeof snap !== 'object') continue;
		const eff = typeof snap.effectiveFrom === 'string' && ISO_DATE_RE.test(snap.effectiveFrom.trim())
			? snap.effectiveFrom.trim()
			: '';
		if (!eff) continue;
		const { startTime, endTime } = parseTimeRangeParts(snap);
		byDate.set(eff, {
			effectiveFrom: eff,
			daysOfWeek: normalizeDaysOfWeek(snap.daysOfWeek ?? fallback.daysOfWeek),
			startTime,
			endTime
		});
	}
	return [...byDate.values()].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
}

export function resolveScheduleForDate(item, isoDate = null) {
	const baseDays = normalizeDaysOfWeek(item?.daysOfWeek);
	const baseTimes = parseTimeRangeParts(item);
	const history = Array.isArray(item?.scheduleHistory) ? item.scheduleHistory : [];
	if (history.length === 0 || !isoDate || typeof isoDate !== 'string') {
		return { daysOfWeek: baseDays, startTime: baseTimes.startTime, endTime: baseTimes.endTime };
	}
	let chosen = history[0];
	for (const snap of history) {
		if (snap.effectiveFrom <= isoDate) chosen = snap;
		else break;
	}
	return {
		daysOfWeek: normalizeDaysOfWeek(chosen.daysOfWeek),
		startTime: chosen.startTime || '',
		endTime: chosen.startTime ? (chosen.endTime || '') : ''
	};
}

function isItemActiveOnDate(item, isoDate = null) {
	if (!item) return false;
	if (!isoDate || typeof isoDate !== 'string') return item.active !== false;
	if (item.createdAt && ISO_DATE_RE.test(item.createdAt) && isoDate < item.createdAt) return false;
	if (item.active === false) {
		if (item.archivedAt && ISO_DATE_RE.test(item.archivedAt)) {
			return isoDate < item.archivedAt;
		}
		return false;
	}
	return true;
}

export function isHabitActiveOnDate(habit, isoDate = null) {
	return isItemActiveOnDate(habit, isoDate);
}

export function isPeriodActiveOnDate(period, isoDate = null) {
	return isItemActiveOnDate(period, isoDate);
}

function applyScheduleSnapshot(item, nextSchedule, effectiveFrom = null) {
	const prevDays = normalizeDaysOfWeek(item.daysOfWeek);
	const prevTimes = parseTimeRangeParts(item);
	const nextDays = normalizeDaysOfWeek(nextSchedule.daysOfWeek ?? prevDays);
	const nextStart = nextSchedule.startTime !== undefined ? nextSchedule.startTime : prevTimes.startTime;
	const nextEnd = nextStart ? (nextSchedule.endTime !== undefined ? nextSchedule.endTime : prevTimes.endTime) : '';

	const eff = typeof effectiveFrom === 'string' && ISO_DATE_RE.test(effectiveFrom.trim())
		? effectiveFrom.trim()
		: '';

	if (eff) {
		const history = normalizeScheduleHistory(item.scheduleHistory, { daysOfWeek: prevDays });
		if (history.length === 0) {
			const baselineDate = (typeof item.createdAt === 'string' && ISO_DATE_RE.test(item.createdAt) && item.createdAt < eff)
				? item.createdAt
				: '1970-01-01';
			history.push({
				effectiveFrom: baselineDate,
				daysOfWeek: prevDays,
				startTime: prevTimes.startTime,
				endTime: prevTimes.endTime
			});
		}
		const filtered = history.filter((s) => s.effectiveFrom !== eff);
		filtered.push({
			effectiveFrom: eff,
			daysOfWeek: nextDays,
			startTime: nextStart,
			endTime: nextEnd
		});
		filtered.sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
		item.scheduleHistory = filtered;
		const latest = filtered[filtered.length - 1];
		item.daysOfWeek = [...latest.daysOfWeek];
		item.startTime = latest.startTime;
		item.endTime = latest.endTime;
	} else {
		item.daysOfWeek = nextDays;
		item.startTime = nextStart;
		item.endTime = nextEnd;
		if (Array.isArray(item.scheduleHistory) && item.scheduleHistory.length > 0) {
			const last = item.scheduleHistory[item.scheduleHistory.length - 1];
			last.daysOfWeek = [...nextDays];
			last.startTime = nextStart;
			last.endTime = nextEnd;
		}
	}
}

function isItemScheduledForDate(item, isoDate, catalog, kind) {
	if (!isoDate || typeof isoDate !== 'string') return true;
	const resolved = resolveScheduleForDate(item, isoDate);
	const days = resolved.daysOfWeek;
	if (Array.isArray(days) && days.length > 0 && days.length < 7) {
		const [y, m, d] = isoDate.split('-').map(Number);
		if (y && m && d) {
			const dow = new Date(y, m - 1, d, 12, 0, 0).getDay();
			if (!days.includes(dow)) return false;
		}
	}
	if (kind === 'period' ? isPeriodInOffPeriod(item, isoDate, catalog) : isHabitInOffPeriod(item, isoDate, catalog)) {
		return false;
	}
	return true;
}

export function isPeriodScheduledForDate(period, isoDate, catalog = null) {
	return isItemScheduledForDate(period, isoDate, catalog, 'period');
}

export function isHabitScheduledForDate(habit, isoDate, catalog = null, entry = null) {
	if (!isoDate || typeof isoDate !== 'string') return true;
	if (Array.isArray(entry?.skippedHabits) && habit?.id && entry.skippedHabits.includes(habit.id)) {
		return false;
	}
	if (Array.isArray(entry?.extraHabits) && habit?.id && entry.extraHabits.includes(habit.id)) {
		return true;
	}
	return isItemScheduledForDate(habit, isoDate, catalog, 'habit');
}

/**
 * Format a compact human-readable label for a habit's active weekdays
 * with consecutive-day range collapsing (e.g. "All week", "Mon–Fri", "Mon–Wed, Fri–Sat").
 * @param {number[]|undefined} daysOfWeek
 * @returns {string}
 */
export function normalizeWeeklyTarget(val) {
	const num = Number(val);
	if (!Number.isInteger(num) || num < 1 || num > 7) return null;
	return num;
}

export function formatScheduleLabel(daysOfWeek, weeklyTarget = null) {
	const wt = normalizeWeeklyTarget(weeklyTarget);
	if (wt && wt < 7) return `${wt}× / week`;
	const days = normalizeDaysOfWeek(daysOfWeek);
	if (days.length === 7) return 'All week';

	const set = new Set(days);
	// Order Mon..Sun for natural weekly ranges (e.g. Fri-Sun, Mon-Wed, Fri-Sat)
	const ordered = [1, 2, 3, 4, 5, 6, 0].filter((d) => set.has(d));
	if (ordered.length === 2 && set.has(6) && set.has(0)) return 'Weekends';

	const shortNames = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat', 0: 'Sun' };
	const orderIdx = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 0: 6 };

	const ranges = [];
	let start = ordered[0];
	let prev = ordered[0];

	for (let i = 1; i < ordered.length; i++) {
		const cur = ordered[i];
		if (orderIdx[cur] === orderIdx[prev] + 1) {
			prev = cur;
		} else {
			ranges.push(start === prev ? shortNames[start] : `${shortNames[start]}–${shortNames[prev]}`);
			start = cur;
			prev = cur;
		}
	}
	ranges.push(start === prev ? shortNames[start] : `${shortNames[start]}–${shortNames[prev]}`);
	return ranges.join(', ');
}

export const TRACKER_FIELD_ID = 'tracker_data';
export const TRACKER_FIELD_LABEL = 'Tracker Data';

export const LEGACY_DEFAULT_ICONS = {
	'🎯': 'ti-target',
	'📝': 'ti-checkbox',
	'ti-checklist': 'ti-checkbox',
	'ti-list-check': 'ti-checkbox',
	'📄': 'ti-book',
	'📖': 'ti-books',
	'🤸': 'ti-activity',
	'🚴': 'ti-bike',
	'⏰': 'ti-alarm',
	'🛏️': 'ti-bed',
	'🍳': 'ti-coffee',
	'🍗': 'ti-tools-kitchen-2',
	'🌅': 'ti-sunrise',
	'🏙️': 'ti-sun',
	'🌆': 'ti-sunset',
	'🌃': 'ti-moon',
	'🕒': 'ti-clock',
	'📌': 'ti-folder',
	'•': 'ti-circle',
	'ti-point': 'ti-circle'
};

function normalizeIcon(icon, fallback) {
	const raw = typeof icon === 'string' ? icon.trim() : '';
	if (!raw) return fallback;
	return LEGACY_DEFAULT_ICONS[raw] || raw;
}

const DEFAULT_PERIOD_COLORS = {
	morning: 'orange',
	after_lunch: 'yellow',
	before_night: 'purple',
	night: 'blue'
};

export const DEFAULT_ACTIVITIES_CONFIG = {
	periods: [
		{ id: 'morning', name: 'Morning free time', icon: 'ti-sunrise', color: 'orange', active: true, order: 0 },
		{ id: 'after_lunch', name: 'After lunch free time', icon: 'ti-sun', color: 'yellow', active: true, order: 1 },
		{ id: 'before_night', name: 'Before night free time', icon: 'ti-sunset', color: 'purple', active: true, order: 2 },
		{ id: 'night', name: 'Night free time', icon: 'ti-moon', color: 'blue', active: true, order: 3 }
	],
	tags: [
		{ id: 'reading', label: 'Reading', color: 'blue', icon: 'ti-book', active: true },
		{ id: 'study', label: 'Study', color: 'purple', icon: 'ti-school', active: true },
		{ id: 'coding', label: 'Coding', color: 'cyan', icon: 'ti-code', active: true },
		{ id: 'exercise', label: 'Exercise', color: 'green', icon: 'ti-activity', active: true },
		{ id: 'rest', label: 'Rest', color: 'orange', icon: 'ti-coffee', active: true }
	],
	showMemory: true
};

export const DEFAULT_CATALOG = {
	version: 1,
	groups: [
		{ id: 'goals', name: 'goals', icon: 'ti-target', order: 0 },
		{ id: 'tasks', name: 'tasks', icon: 'ti-checkbox', order: 1 }
	],
	habits: [
		{ id: 'pages_read', groupId: 'goals', name: 'Pages Read', icon: 'ti-books', color: 'green', type: 'number', target: 20, unit: 'pages', active: true, order: 0 },
		{ id: 'stretching', groupId: 'goals', name: 'Stretching', icon: 'ti-activity', color: 'purple', type: 'checkbox', active: true, order: 1 },
		{
			id: 'exercise',
			groupId: 'goals',
			name: 'Exercise',
			icon: 'ti-bike',
			color: 'orange',
			type: 'multiselect',
			options: [
				{ id: 'gym', label: 'Gym', color: 'blue', icon: 'ti-barbell' },
				{ id: 'run', label: 'Run', color: 'green', icon: 'ti-run' },
				{ id: 'walk', label: 'Walk', color: 'orange', icon: 'ti-walk' }
			],
			active: true,
			order: 2
		},
		{ id: 'wake_up', groupId: 'tasks', name: 'Wake up in time', icon: 'ti-alarm', color: 'yellow', type: 'checkbox', active: true, order: 0 },
		{ id: 'make_bed', groupId: 'tasks', name: 'Make the bed', icon: 'ti-bed', color: 'cyan', type: 'checkbox', active: true, order: 1 },
		{ id: 'breakfast', groupId: 'tasks', name: 'Breakfast', icon: 'ti-coffee', color: 'orange', type: 'checkbox', active: true, order: 2 },
		{ id: 'lunch', groupId: 'tasks', name: 'Lunch', icon: 'ti-tools-kitchen-2', color: 'pink', type: 'checkbox', active: true, order: 3 }
	],
	activities: DEFAULT_ACTIVITIES_CONFIG
};

/**
 * Generate a stable URL/key-safe ID from a label, guaranteed unique against `existingIds`.
 * @param {string} label
 * @param {Iterable<string>} existingIds
 * @param {string} [fallbackPrefix='item']
 * @returns {string}
 */
export function generateUniqueId(label, existingIds = [], fallbackPrefix = 'item') {
	const used = new Set(existingIds);
	const base = String(label || '')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '') || fallbackPrefix;

	if (!used.has(base)) return base;
	let n = 2;
	while (used.has(`${base}_${n}`)) n++;
	return `${base}_${n}`;
}

/**
 * Return today's date as YYYY-MM-DD in local time.
 * @param {Date} [now]
 * @returns {string}
 */
export function getLocalIsoDate(now = new Date()) {
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, '0');
	const d = String(now.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

/**
 * Normalize an option list for select / multiselect habits.
 * @param {any} rawOptions
 * @returns {Array<{id: string, label: string, color: string}>}
 */
export function parseTimeRangeParts(item) {
	let startTime = typeof item?.startTime === 'string' ? item.startTime.trim() : '';
	let endTime = typeof item?.endTime === 'string' ? item.endTime.trim() : '';
	if (!startTime && !endTime && typeof item?.time === 'string' && item.time.trim()) {
		const raw = item.time.trim();
		const parts = raw.split(/\s*[-–—]\s*/);
		startTime = (parts[0] || '').trim();
		endTime = (parts[1] || '').trim();
	}
	if (!startTime) endTime = '';
	return { startTime, endTime };
}

export function formatHabitTimeRange(item) {
	const { startTime, endTime } = parseTimeRangeParts(item);
	if (startTime && endTime) return `${startTime}–${endTime}`;
	return startTime || endTime || '';
}

export function normalizeQuitStartDate(raw) {
	if (typeof raw === 'string' && raw.trim()) {
		const s = raw.trim();
		const isoMatch = s.match(/^(\d{4}-\d{2}-\d{2})/);
		if (isoMatch) return isoMatch[1];
		const parsed = new Date(s);
		if (!Number.isNaN(parsed.getTime())) return getLocalIsoDate(parsed);
	}
	return getLocalIsoDate();
}

export function normalizeOptions(rawOptions) {
	if (!Array.isArray(rawOptions)) return [];
	const seen = new Set();
	const out = [];
	for (let i = 0; i < rawOptions.length; i++) {
		const item = rawOptions[i];
		const label = typeof item === 'string' ? item.trim() : String(item?.label || '').trim();
		if (!label) continue;
		const id = (typeof item === 'object' && item?.id && !seen.has(item.id))
			? String(item.id)
			: generateUniqueId(label, seen, 'opt');
		seen.add(id);
		const color = (typeof item === 'object' && OPTION_COLORS.includes(item.color))
			? item.color
			: OPTION_COLORS[out.length % OPTION_COLORS.length];
		const icon = (typeof item === 'object' && typeof item.icon === 'string' && item.icon.trim())
			? normalizeIcon(item.icon, '')
			: '';
		const opt = { id, label, color };
		if (icon) opt.icon = icon;
		out.push(opt);
	}
	return out;
}

/**
 * Normalize the dedicated Activities section configuration (periods of the day + shared activity tags).
 * @param {any} raw
 * @returns {{periods: Array<any>, tags: Array<any>, showMemory: boolean}}
 */
export function normalizeActivitiesConfig(raw) {
	const src = (raw && typeof raw === 'object' && Array.isArray(raw.periods))
		? raw
		: DEFAULT_ACTIVITIES_CONFIG;

	const periodIds = new Set();
	const periods = [];
	for (let i = 0; i < src.periods.length; i++) {
		const p = src.periods[i];
		if (!p || typeof p !== 'object') continue;
		const name = String(p.name || '').trim();
		if (!name) continue;
		const id = (p.id && !periodIds.has(String(p.id)))
			? String(p.id)
			: generateUniqueId(name, periodIds, 'period');
		periodIds.add(id);
		const color = OPTION_COLORS.includes(p.color)
			? p.color
			: (DEFAULT_PERIOD_COLORS[id] || OPTION_COLORS[periods.length % OPTION_COLORS.length]);
		const { startTime: pStart, endTime: pEnd } = parseTimeRangeParts(p);
		const pTimeStr = pStart && pEnd ? `${pStart}–${pEnd}` : (pStart || pEnd || '');
		const periodObj = {
			id,
			name,
			icon: normalizeIcon(p.icon, 'ti-clock'),
			color,
			daysOfWeek: normalizeDaysOfWeek(p.daysOfWeek),
			startTime: pStart,
			endTime: pEnd,
			time: pTimeStr,
			active: p.active !== false,
			order: typeof p.order === 'number' && Number.isFinite(p.order) ? p.order : i,
			createdAt: typeof p.createdAt === 'string' ? p.createdAt : null,
			archivedAt: typeof p.archivedAt === 'string' ? p.archivedAt : null
		};
		const pHist = normalizeScheduleHistory(p.scheduleHistory, { daysOfWeek: periodObj.daysOfWeek });
		if (pHist.length > 0) periodObj.scheduleHistory = pHist;
		periods.push(periodObj);
	}
	periods.sort((a, b) => a.order - b.order);
	periods.forEach((p, idx) => { p.order = idx; });

	const rawTags = Array.isArray(src.tags) ? src.tags : DEFAULT_ACTIVITIES_CONFIG.tags;
	const tagIds = new Set();
	const tags = [];
	for (let i = 0; i < rawTags.length; i++) {
		const t = rawTags[i];
		const label = typeof t === 'string' ? t.trim() : String(t?.label || '').trim();
		if (!label) continue;
		const id = (typeof t === 'object' && t?.id && !tagIds.has(String(t.id)))
			? String(t.id)
			: generateUniqueId(label, tagIds, 'act');
		tagIds.add(id);
		const color = (typeof t === 'object' && OPTION_COLORS.includes(t.color))
			? t.color
			: OPTION_COLORS[tags.length % OPTION_COLORS.length];
		const icon = (typeof t === 'object' && typeof t.icon === 'string' && t.icon.trim())
			? normalizeIcon(t.icon, '')
			: '';
		const tagObj = {
			id,
			label,
			color,
			active: typeof t === 'object' ? t.active !== false : true
		};
		if (icon) tagObj.icon = icon;
		tags.push(tagObj);
	}

	return {
		periods,
		tags,
		showMemory: src.showMemory !== false
	};
}

/**
 * Deep-clone and normalize a tracker catalog so all fields have safe defaults.
 * @param {any} raw
 * @returns {{version: number, groups: Array<any>, habits: Array<any>, activities: {periods: Array<any>, tags: Array<any>, showMemory: boolean}}}
 */
export const SIDEBAR_SHORTCUTS = [
	{
		id: 'tracker',
		label: 'Tracker',
		icon: 'ti-checkbox',
		tooltip: 'Open Habit Tracker',
		description: 'Open today’s habits, activities, and memory popup.'
	},
	{
		id: 'planner',
		label: 'Planner',
		icon: 'ti-calendar-event',
		tooltip: 'Open Planner',
		description: 'Open the Daily / 3-Day / Week / Month planner.'
	},
	{
		id: 'reports',
		label: 'Reports',
		icon: 'ti-chart-bar',
		tooltip: 'Open Habit Reports',
		description: 'View streaks, heatmaps, charts, and archived history.'
	}
];

export const DEFAULT_PLANNER_JOURNAL_TAGS = [
	{ id: 'log', tag: '#log', icon: 'ti-notebook', color: 'purple', enabled: true },
	{ id: 'logs', tag: '#logs', icon: 'ti-notebook', color: 'purple', enabled: true }
];

export function normalizeJournalTagValue(raw) {
	if (typeof raw !== 'string') return '';
	const cleaned = raw.trim().replace(/^#+/, '').split(/[\s,;#]+/)[0] || '';
	return cleaned ? `#${cleaned}` : '';
}

export function normalizePlannerJournalTags(raw) {
	if (raw === undefined) {
		return DEFAULT_PLANNER_JOURNAL_TAGS.map((t) => ({ ...t }));
	}
	if (!Array.isArray(raw)) return [];
	const seenIds = new Set();
	const seenTags = new Set();
	const out = [];
	for (const item of raw) {
		if (!item || typeof item !== 'object') continue;
		const tag = normalizeJournalTagValue(item.tag);
		if (!tag) continue;
		const key = tag.toLowerCase();
		if (seenTags.has(key)) continue;
		seenTags.add(key);
		const id = generateUniqueId(item.id || tag.slice(1), seenIds, 'jtag');
		seenIds.add(id);
		out.push({
			id,
			tag,
			icon: typeof item.icon === 'string' && item.icon.trim() ? item.icon.trim() : 'ti-notebook',
			color: OPTION_COLORS.includes(item.color) ? item.color : 'purple',
			enabled: item.enabled !== false
		});
	}
	return out;
}

export function normalizeSidebarShortcuts(raw) {
	const src = raw && typeof raw === 'object' ? raw : {};
	const out = {};
	for (const item of SIDEBAR_SHORTCUTS) {
		out[item.id] = src[item.id] !== false;
	}
	return out;
}

export function setSidebarShortcutEnabled(catalog, shortcutId, enabled) {
	const next = normalizeCatalog(catalog);
	if (!SIDEBAR_SHORTCUTS.some((item) => item.id === shortcutId)) return next;
	next.sidebarShortcuts[shortcutId] = Boolean(enabled);
	return next;
}

export function normalizeCatalog(raw) {
	const src = (raw && typeof raw === 'object' && Array.isArray(raw.groups) && Array.isArray(raw.habits))
		? raw
		: DEFAULT_CATALOG;

	const groupIds = new Set();
	const groups = [];
	for (let i = 0; i < src.groups.length; i++) {
		const g = src.groups[i];
		if (!g || typeof g !== 'object') continue;
		const name = String(g.name || '').trim() || `Group ${i + 1}`;
		const id = (g.id && !groupIds.has(String(g.id)))
			? String(g.id)
			: generateUniqueId(name, groupIds, 'group');
		groupIds.add(id);
		groups.push({
			id,
			name,
			icon: normalizeIcon(g.icon, 'ti-folder'),
			order: typeof g.order === 'number' && Number.isFinite(g.order) ? g.order : i
		});
	}

	if (groups.length === 0) {
		groups.push({ id: 'general', name: 'general', icon: 'ti-folder', order: 0 });
		groupIds.add('general');
	}
	groups.sort((a, b) => a.order - b.order);
	groups.forEach((g, idx) => { g.order = idx; });

	const fallbackGroupId = groups[0].id;
	const habitIds = new Set();
	const habits = [];

	for (let i = 0; i < src.habits.length; i++) {
		const h = src.habits[i];
		if (!h || typeof h !== 'object') continue;
		const name = String(h.name || '').trim();
		if (!name) continue;
		const id = (h.id && !habitIds.has(String(h.id)))
			? String(h.id)
			: generateUniqueId(name, habitIds, 'habit');
		habitIds.add(id);
		const type = HABIT_TYPES.includes(h.type) ? h.type : 'checkbox';
		const groupId = groupIds.has(h.groupId) ? h.groupId : fallbackGroupId;
		const color = OPTION_COLORS.includes(h.color)
			? h.color
			: OPTION_COLORS[habits.length % OPTION_COLORS.length];
		const { startTime: hStart, endTime: hEnd } = parseTimeRangeParts(h);
		const normalized = {
			id,
			groupId,
			name,
			icon: normalizeIcon(h.icon, 'ti-circle'),
			color,
			type,
			daysOfWeek: normalizeDaysOfWeek(h.daysOfWeek),
			weeklyTarget: normalizeWeeklyTarget(h.weeklyTarget),
			startTime: hStart,
			endTime: hEnd,
			active: h.active !== false,
			order: typeof h.order === 'number' && Number.isFinite(h.order) ? h.order : i,
			createdAt: typeof h.createdAt === 'string' ? h.createdAt : null,
			archivedAt: typeof h.archivedAt === 'string' ? h.archivedAt : null
		};
		const hHist = normalizeScheduleHistory(h.scheduleHistory, { daysOfWeek: normalized.daysOfWeek });
		if (hHist.length > 0) normalized.scheduleHistory = hHist;
		if (type === 'number') {
			const targetNum = Number(h.target);
			if (Number.isFinite(targetNum) && targetNum > 0) normalized.target = targetNum;
			if (typeof h.unit === 'string' && h.unit.trim()) normalized.unit = h.unit.trim();
		}
		if (type === 'quit') {
			normalized.quitStartedAt = normalizeQuitStartDate(h.quitStartedAt);
			const targetDays = Number(h.target);
			if (Number.isFinite(targetDays) && targetDays > 0) normalized.target = targetDays;
		}
		if (type === 'select' || type === 'multiselect') {
			normalized.options = normalizeOptions(h.options);
			if (Array.isArray(h.preferredOptionIds)) {
				const validIds = new Set(normalized.options.map((o) => o.id));
				const pref = [...new Set(h.preferredOptionIds.filter((id) => typeof id === 'string' && validIds.has(id)))];
				if (pref.length > 0) normalized.preferredOptionIds = pref;
			}
		}
		habits.push(normalized);
	}

function normalizeOffPeriods(raw) {
	if (!Array.isArray(raw)) return [];
	const seenIds = new Set();
	const result = [];
	const isoRe = /^\d{4}-\d{2}-\d{2}$/;
	for (const item of raw) {
		if (!item || typeof item !== 'object') continue;
		const s = typeof item.startDate === 'string' && isoRe.test(item.startDate) ? item.startDate : '';
		const e = typeof item.endDate === 'string' && isoRe.test(item.endDate) ? item.endDate : '';
		if (!s || !e) continue;
		const startDate = s <= e ? s : e;
		const endDate = s <= e ? e : s;
		const id = generateUniqueId(item.id || item.name || 'off', seenIds, 'off');
		seenIds.add(id);
		const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim() : 'Time Off';
		const scope = item.scope === 'selected' ? 'selected' : 'all';
		const habitIds = scope === 'selected' && Array.isArray(item.habitIds)
			? [...new Set(item.habitIds.filter((hid) => typeof hid === 'string' && hid.trim()))]
			: [];
		const periodIds = scope === 'selected' && Array.isArray(item.periodIds)
			? [...new Set(item.periodIds.filter((pid) => typeof pid === 'string' && pid.trim()))]
			: [];
		result.push({ id, name, startDate, endDate, scope, habitIds, periodIds });
	}
	result.sort((a, b) => a.startDate.localeCompare(b.startDate) || a.endDate.localeCompare(b.endDate));
	return result;
}

function normalizeCalendarSource(src) {
	if (!src || typeof src !== 'object') return null;
	return {
		collectionGuid: typeof src.collectionGuid === 'string' ? src.collectionGuid.trim() : '',
		dateFieldId: typeof src.dateFieldId === 'string' ? src.dateFieldId.trim() : '',
		colorFieldId: typeof src.colorFieldId === 'string' ? src.colorFieldId.trim() : '',
		defaultColor: OPTION_COLORS.includes(src.defaultColor) ? src.defaultColor : 'blue',
		enabled: src.enabled !== false
	};
}

function normalizeCalendarIntegration(raw) {
	const src = raw && typeof raw === 'object' ? raw : {};
	let sources = [];
	if (Array.isArray(src.sources)) {
		const seen = new Set();
		for (const item of src.sources) {
			const norm = normalizeCalendarSource(item);
			if (!norm) continue;
			const key = `${norm.collectionGuid}|${norm.dateFieldId}`;
			if (seen.has(key)) continue;
			seen.add(key);
			sources.push(norm);
		}
	}
	if (sources.length === 0) {
		sources = [{
			collectionGuid: typeof src.collectionGuid === 'string' ? src.collectionGuid.trim() : '',
			dateFieldId: typeof src.dateFieldId === 'string' ? src.dateFieldId.trim() : '',
			colorFieldId: typeof src.colorFieldId === 'string' ? src.colorFieldId.trim() : '',
			enabled: true
		}];
	}
	return {
		enabled: src.enabled !== false,
		collectionGuid: sources[0]?.collectionGuid || '',
		dateFieldId: sources[0]?.dateFieldId || '',
		colorFieldId: sources[0]?.colorFieldId || '',
		sources,
		journalTagsEnabled: src.journalTagsEnabled !== false,
		journalTags: normalizePlannerJournalTags(src.journalTags)
	};
}

	return {
		version: 1,
		groups,
		habits,
		activities: normalizeActivitiesConfig(src.activities),
		offPeriods: normalizeOffPeriods(src.offPeriods),
		calendarIntegration: normalizeCalendarIntegration(src.calendarIntegration),
		sidebarShortcuts: normalizeSidebarShortcuts(src.sidebarShortcuts)
	};
}

/**
 * Parse the JSON string stored in a Journal record's hidden `tracker_data` property.
 * @param {string|null|undefined} rawText
 * @returns {{v: number, values: Record<string, any>, activities: Record<string, string[]>, memory: string}}
 */
export function parseDailyEntry(rawText) {
	const empty = { v: 1, values: {}, activities: {}, memory: '', extraHabits: [], skippedHabits: [] };
	if (!rawText || typeof rawText !== 'string') return empty;
	const trimmed = rawText.trim();
	if (!trimmed) return empty;
	try {
		const parsed = JSON.parse(trimmed);
		if (parsed && typeof parsed === 'object') {
			const values = (parsed.values && typeof parsed.values === 'object' && !Array.isArray(parsed.values))
				? { ...parsed.values }
				: {};
			const activities = {};
			if (parsed.activities && typeof parsed.activities === 'object' && !Array.isArray(parsed.activities)) {
				for (const [pid, arr] of Object.entries(parsed.activities)) {
					if (Array.isArray(arr)) {
						const clean = arr.filter((id) => typeof id === 'string' && id.trim().length > 0);
						if (clean.length > 0) activities[pid] = clean;
					}
				}
			}
			const memory = typeof parsed.memory === 'string' ? parsed.memory : '';
			const extraHabits = Array.isArray(parsed.extraHabits)
				? [...new Set(parsed.extraHabits.filter((id) => typeof id === 'string' && id.trim().length > 0))]
				: [];
			const skippedHabits = Array.isArray(parsed.skippedHabits)
				? [...new Set(parsed.skippedHabits.filter((id) => typeof id === 'string' && id.trim().length > 0))]
				: [];
			return { v: 1, values, activities, memory, extraHabits, skippedHabits };
		}
	} catch {
		// Ignore corrupted JSON and return clean entry
	}
	return empty;
}

/**
 * Serialize a daily entry to a compact JSON string, omitting empty values.
 * @param {{v?: number, values?: Record<string, any>, activities?: Record<string, string[]>, memory?: string, extraHabits?: string[], skippedHabits?: string[]}} entry
 * @returns {string}
 */
export function serializeDailyEntry(entry) {
	const cleanValues = {};
	const values = entry?.values || {};
	for (const [k, v] of Object.entries(values)) {
		if (v === undefined || v === null || v === false || v === '') continue;
		if (Array.isArray(v) && v.length === 0) continue;
		cleanValues[k] = v;
	}

	const cleanActivities = {};
	const activities = entry?.activities || {};
	for (const [pid, arr] of Object.entries(activities)) {
		if (!Array.isArray(arr)) continue;
		const list = arr.filter((id) => typeof id === 'string' && id.trim().length > 0);
		if (list.length > 0) cleanActivities[pid] = list;
	}

	const memory = typeof entry?.memory === 'string' ? entry.memory.trim() : '';
	const cleanExtraHabits = Array.isArray(entry?.extraHabits)
		? [...new Set(entry.extraHabits.filter((id) => typeof id === 'string' && id.trim().length > 0))]
		: [];
	const cleanSkippedHabits = Array.isArray(entry?.skippedHabits)
		? [...new Set(entry.skippedHabits.filter((id) => typeof id === 'string' && id.trim().length > 0))]
		: [];

	const hasValues = Object.keys(cleanValues).length > 0;
	const hasActivities = Object.keys(cleanActivities).length > 0;
	if (!hasValues && !hasActivities && !memory && cleanExtraHabits.length === 0 && cleanSkippedHabits.length === 0) return '';

	const payload = { v: 1, values: cleanValues };
	if (hasActivities) payload.activities = cleanActivities;
	if (memory) payload.memory = memory;
	if (cleanExtraHabits.length > 0) payload.extraHabits = cleanExtraHabits;
	if (cleanSkippedHabits.length > 0) payload.skippedHabits = cleanSkippedHabits;
	return JSON.stringify(payload);
}

/**
 * Check whether a habit has a meaningful/completed value for the day.
 * For numeric habits with a daily target, any value > 0 is recorded, while
 * `isHabitGoalComplete` checks whether the daily target was fully met.
 * @param {{type: string, target?: number}} habit
 * @param {any} value
 * @returns {boolean}
 */
export function hasRecordedValue(habit, value) {
	if (value === undefined || value === null) return false;
	switch (habit?.type) {
		case 'checkbox':
			return value === true;
		case 'number':
			return typeof value === 'number' && Number.isFinite(value) && value > 0;
		case 'select':
			return typeof value === 'string' && value.trim().length > 0;
		case 'multiselect':
			return Array.isArray(value) && value.length > 0;
		case 'text':
			return typeof value === 'string' && value.trim().length > 0;
		case 'quit':
			return value === 'slipped' || value?.slipped === true;
		default:
			return Boolean(value);
	}
}

/**
 * Check whether a habit is fully completed for the day (for numeric habits with a target, requires value >= target;
 * for quit habits, completed means NO slip recorded on that day).
 * @param {{type: string, target?: number}} habit
 * @param {any} value
 * @returns {boolean}
 */
export function isHabitCompleted(habit, value, dayIso = null, todayIso = getLocalIsoDate()) {
	if (habit?.type === 'quit') {
		if (dayIso && typeof dayIso === 'string') {
			const startIso = normalizeQuitStartDate(habit.quitStartedAt);
			if (dayIso < startIso || dayIso > todayIso) return false;
		}
		return !(value === 'slipped' || value?.slipped === true);
	}
	if (habit?.type === 'number' && typeof habit.target === 'number' && habit.target > 0) {
		return typeof value === 'number' && Number.isFinite(value) && value >= habit.target;
	}
	if ((habit?.type === 'select' || habit?.type === 'multiselect') && Array.isArray(habit.preferredOptionIds) && habit.preferredOptionIds.length > 0) {
		const prefSet = new Set(habit.preferredOptionIds);
		if (habit.type === 'select') {
			return typeof value === 'string' && prefSet.has(value);
		}
		return Array.isArray(value) && value.some((id) => prefSet.has(id));
	}
	return hasRecordedValue(habit, value);
}

/**
 * Format elapsed abstinence duration for a `quit` habit (matching `35d, 2h` / `15m, 33s` or `18h, 30m` / `23s`).
 * @param {string} startIso
 * @param {number} [targetDays=0]
 * @param {number} [nowMs=Date.now()]
 * @returns {{line1: string, line2: string, days: number, totalMs: number, pct: number}}
 */
export function formatQuitElapsed(startIso, targetDays = 0, nowMs = Date.now()) {
	const startMs = Date.parse(startIso || '');
	const totalMs = Number.isFinite(startMs) ? Math.max(0, nowMs - startMs) : 0;
	const totalSec = Math.floor(totalMs / 1000);
	const days = Math.floor(totalSec / 86400);
	const hours = Math.floor((totalSec % 86400) / 3600);
	const mins = Math.floor((totalSec % 3600) / 60);
	const secs = totalSec % 60;

	let line1 = '';
	let line2 = '';
	if (days > 0) {
		line1 = `${days}d, ${hours}h`;
		line2 = `${mins}m, ${secs}s`;
	} else if (hours > 0) {
		line1 = `${hours}h, ${mins}m`;
		line2 = `${secs}s`;
	} else {
		line1 = `${mins}m, ${secs}s`;
		line2 = '';
	}

	const elapsedDays = totalMs / 86400000;
	const goalDays = targetDays > 0
		? targetDays
		: (elapsedDays < 1 ? 1 : elapsedDays < 7 ? 7 : elapsedDays < 30 ? 30 : elapsedDays < 90 ? 90 : 365);
	const pct = Math.min(100, Math.round((elapsedDays / goalDays) * 100));

	return { line1, line2, days, totalMs, pct };
}

/**
 * Reset a `quit` habit's abstinence start timestamp (pure, returns new catalog).
 * @param {any} catalog
 * @param {string} habitId
 * @param {string} [atIso]
 */
export function formatQuitDaysSummary(cleanDays, targetDays = 0) {
	const days = Math.max(0, Math.floor(Number(cleanDays) || 0));
	const target = Number(targetDays) > 0 ? Math.floor(Number(targetDays)) : 0;
	const label = target > 0 ? `${days} / ${target}d` : `${days}d`;
	const goal = target > 0 ? target : (days < 7 ? 7 : days < 30 ? 30 : days < 90 ? 90 : 365);
	const pct = Math.min(100, Math.round((days / Math.max(1, goal)) * 100));
	return { days, label, pct };
}

export function resetQuitHabit(catalog, habitId, atIso = getLocalIsoDate()) {
	const next = normalizeCatalog(catalog);
	const habit = next.habits.find((h) => h.id === habitId);
	if (!habit || habit.type !== 'quit') return next;
	habit.quitStartedAt = normalizeQuitStartDate(atIso);
	return next;
}

/**
 * Return visible habits for a given day, grouped by category.
 * Active habits scheduled for `dayIso` always appear; archived or unscheduled (rest-day) habits
 * appear ONLY if the day already has a recorded value.
 *
 * @param {{groups: Array<any>, habits: Array<any>}} catalog
 * @param {Record<string, any>} values
 * @param {string|null} [dayIso]
 * @returns {Array<{group: any, habits: Array<any>}>}
 */
export function getVisibleGroupsForDay(catalog, values = {}, dayIso = null, extraHabits = [], skippedHabits = []) {
	const cleanSkipped = Array.isArray(skippedHabits) ? skippedHabits : [];
	const entry = {
		extraHabits: Array.isArray(extraHabits) ? extraHabits : [],
		skippedHabits: cleanSkipped
	};
	const byGroup = new Map();
	for (const g of catalog.groups) {
		byGroup.set(g.id, []);
	}

	for (const habit of catalog.habits) {
		const val = values[habit.id];
		const isSkipped = cleanSkipped.includes(habit.id);
		const scheduled = isHabitScheduledForDate(habit, dayIso, catalog, entry);
		const isVisible = (habit.active && (scheduled || isSkipped)) || hasRecordedValue(habit, val);
		if (!isVisible) continue;
		const bucket = byGroup.get(habit.groupId) || byGroup.get(catalog.groups[0]?.id);
		if (bucket) bucket.push(habit);
	}

	const result = [];
	for (const group of catalog.groups) {
		const list = byGroup.get(group.id) || [];
		if (list.length === 0) continue;
		list.sort((a, b) => a.order - b.order);
		result.push({ group, habits: list });
	}
	return result;
}

/**
 * Return active habits that are currently unscheduled/paused on `dayIso` and have no recorded value.
 * Used to populate the "+ Extraordinary" picker for extraordinary days.
 */
export function getUnscheduledActiveHabitsForDay(catalog, values = {}, dayIso = null, extraHabits = [], skippedHabits = []) {
	const cleanSkipped = Array.isArray(skippedHabits) ? skippedHabits : [];
	const entry = {
		extraHabits: Array.isArray(extraHabits) ? extraHabits : [],
		skippedHabits: cleanSkipped
	};
	return (catalog?.habits || [])
		.filter((habit) => {
			if (!habit.active) return false;
			if (cleanSkipped.includes(habit.id)) return false;
			if (isHabitScheduledForDate(habit, dayIso, catalog, entry)) return false;
			if (hasRecordedValue(habit, values[habit.id])) return false;
			return true;
		})
		.sort((a, b) => a.order - b.order);
}

/**
 * Compute completion progress across active habits scheduled for `dayIso`.
 * @param {{habits: Array<any>}} catalog
 * @param {Record<string, any>} values
 * @param {string|null} [dayIso]
 * @param {string[]} [extraHabits]
 * @param {string[]} [skippedHabits]
 * @returns {{done: number, total: number}}
 */
export function computeDayProgress(catalog, values = {}, dayIso = null, extraHabits = [], skippedHabits = []) {
	const entry = {
		extraHabits: Array.isArray(extraHabits) ? extraHabits : [],
		skippedHabits: Array.isArray(skippedHabits) ? skippedHabits : []
	};
	const todayIso = getLocalIsoDate();
	let done = 0;
	let total = 0;
	for (const habit of catalog.habits) {
		const isActiveDay = dayIso ? isHabitActiveOnDate(habit, dayIso) : habit.active;
		if (!isActiveDay || !isHabitScheduledForDate(habit, dayIso, catalog, entry)) continue;
		if (habit.type === 'quit' && dayIso) {
			const startIso = normalizeQuitStartDate(habit.quitStartedAt);
			if (dayIso < startIso || dayIso > todayIso) continue;
		}
		total++;
		if (isHabitCompleted(habit, values[habit.id], dayIso, todayIso)) done++;
	}
	return { done, total };
}

/**
 * Add a new habit to a catalog (pure, returns new catalog).
 * @param {any} catalog
 * @param {{name: string, groupId: string, icon?: string, type?: string, options?: Array<any>}} input
 */
export function addHabit(catalog, input) {
	const next = normalizeCatalog(catalog);
	const name = String(input?.name || '').trim();
	if (!name) return next;

	const id = generateUniqueId(name, next.habits.map((h) => h.id), 'habit');
	const groupId = next.groups.some((g) => g.id === input.groupId) ? input.groupId : next.groups[0].id;
	const type = HABIT_TYPES.includes(input.type) ? input.type : 'checkbox';
	const groupHabits = next.habits.filter((h) => h.groupId === groupId);
	const order = groupHabits.length > 0 ? Math.max(...groupHabits.map((h) => h.order)) + 1 : 0;

	const { startTime, endTime } = parseTimeRangeParts(input);
	const habit = {
		id,
		groupId,
		name,
		icon: normalizeIcon(input.icon, 'ti-circle'),
		color: OPTION_COLORS.includes(input.color)
			? input.color
			: OPTION_COLORS[next.habits.length % OPTION_COLORS.length],
		type,
		daysOfWeek: normalizeDaysOfWeek(input.daysOfWeek),
		weeklyTarget: normalizeWeeklyTarget(input.weeklyTarget),
		startTime,
		endTime,
		active: true,
		order,
		createdAt: getLocalIsoDate(),
		archivedAt: null
	};
	if (type === 'number') {
		const targetNum = Number(input.target);
		if (Number.isFinite(targetNum) && targetNum > 0) habit.target = targetNum;
		if (typeof input.unit === 'string' && input.unit.trim()) habit.unit = input.unit.trim();
	}
	if (type === 'quit') {
		habit.quitStartedAt = normalizeQuitStartDate(input.quitStartedAt);
		const targetDays = Number(input.target);
		if (Number.isFinite(targetDays) && targetDays > 0) habit.target = targetDays;
	}
	if (type === 'select' || type === 'multiselect') {
		habit.options = normalizeOptions(input.options);
		if (Array.isArray(input.preferredOptionIds)) {
			const validIds = new Set(habit.options.map((o) => o.id));
			const pref = [...new Set(input.preferredOptionIds.filter((id) => typeof id === 'string' && validIds.has(id)))];
			if (pref.length > 0) habit.preferredOptionIds = pref;
		}
	}
	next.habits.push(habit);
	return next;
}

/**
 * Update an existing habit's metadata without changing its stable ID (preserves all history).
 * @param {any} catalog
 * @param {string} habitId
 * @param {Partial<{name: string, groupId: string, icon: string, type: string, options: Array<any>}>} patch
 */
function patchItemSchedule(item, patch) {
	if (patch.removeScheduleFrom && Array.isArray(item.scheduleHistory)) {
		item.scheduleHistory = item.scheduleHistory.filter((s) => s.effectiveFrom !== patch.removeScheduleFrom);
		if (item.scheduleHistory.length > 0) {
			const latest = item.scheduleHistory[item.scheduleHistory.length - 1];
			item.daysOfWeek = [...latest.daysOfWeek];
			item.startTime = latest.startTime;
			item.endTime = latest.endTime;
		}
	}
	const hasSchedulePatch = Array.isArray(patch.daysOfWeek) || patch.startTime !== undefined || patch.endTime !== undefined || patch.time !== undefined;
	if (hasSchedulePatch) {
		let nextStart = patch.startTime !== undefined ? (typeof patch.startTime === 'string' ? patch.startTime.trim() : '') : item.startTime;
		let nextEnd = patch.endTime !== undefined ? (typeof patch.endTime === 'string' ? patch.endTime.trim() : '') : item.endTime;
		if (patch.time !== undefined && patch.startTime === undefined && patch.endTime === undefined) {
			const parsed = parseTimeRangeParts(patch);
			nextStart = parsed.startTime;
			nextEnd = parsed.endTime;
		}
		if (!nextStart) nextEnd = '';
		applyScheduleSnapshot(item, {
			daysOfWeek: Array.isArray(patch.daysOfWeek) ? patch.daysOfWeek : item.daysOfWeek,
			startTime: nextStart,
			endTime: nextEnd
		}, patch.effectiveFrom || null);
	}
}

export function updateHabit(catalog, habitId, patch) {
	const next = normalizeCatalog(catalog);
	const habit = next.habits.find((h) => h.id === habitId);
	if (!habit || !patch) return next;

	if (typeof patch.name === 'string' && patch.name.trim()) habit.name = patch.name.trim();
	if (typeof patch.icon === 'string' && patch.icon.trim()) habit.icon = patch.icon.trim();
	if (typeof patch.color === 'string' && OPTION_COLORS.includes(patch.color)) habit.color = patch.color;
	if (typeof patch.groupId === 'string' && next.groups.some((g) => g.id === patch.groupId)) {
		habit.groupId = patch.groupId;
	}
	patchItemSchedule(habit, patch);
	if (patch.weeklyTarget !== undefined) {
		habit.weeklyTarget = normalizeWeeklyTarget(patch.weeklyTarget);
	}
	if (habit.type === 'number' || patch.type === 'number') {
		if (patch.target !== undefined) {
			const tNum = Number(patch.target);
			if (Number.isFinite(tNum) && tNum > 0) habit.target = tNum;
			else delete habit.target;
		}
		if (patch.unit !== undefined) {
			const cleanUnit = String(patch.unit || '').trim();
			if (cleanUnit) habit.unit = cleanUnit;
			else delete habit.unit;
		}
	}
	if (habit.type === 'quit' || patch.type === 'quit') {
		if (patch.quitStartedAt !== undefined) {
			habit.quitStartedAt = normalizeQuitStartDate(patch.quitStartedAt);
		}
		if (patch.target !== undefined) {
			const tDays = Number(patch.target);
			if (Number.isFinite(tDays) && tDays > 0) habit.target = tDays;
			else delete habit.target;
		}
	}
	if (typeof patch.type === 'string' && HABIT_TYPES.includes(patch.type)) {
		habit.type = patch.type;
		if (patch.type === 'select' || patch.type === 'multiselect') {
			habit.options = normalizeOptions(patch.options ?? habit.options);
		} else {
			delete habit.options;
			delete habit.preferredOptionIds;
		}
	} else if (patch.options !== undefined && (habit.type === 'select' || habit.type === 'multiselect')) {
		habit.options = normalizeOptions(patch.options);
	}
	if ((habit.type === 'select' || habit.type === 'multiselect')) {
		const rawPref = patch.preferredOptionIds !== undefined ? patch.preferredOptionIds : habit.preferredOptionIds;
		if (Array.isArray(rawPref)) {
			const validIds = new Set((habit.options || []).map((o) => o.id));
			const pref = [...new Set(rawPref.filter((id) => typeof id === 'string' && validIds.has(id)))];
			if (pref.length > 0) habit.preferredOptionIds = pref;
			else delete habit.preferredOptionIds;
		}
	}
	return next;
}

/**
 * Deactivate or reactivate a habit without deleting its definition or historical data.
 * @param {any} catalog
 * @param {string} habitId
 * @param {boolean} active
 */
export function setHabitActive(catalog, habitId, active) {
	const next = normalizeCatalog(catalog);
	const habit = next.habits.find((h) => h.id === habitId);
	if (!habit) return next;
	habit.active = Boolean(active);
	habit.archivedAt = habit.active ? null : getLocalIsoDate();
	return next;
}

/**
 * Permanently remove a habit from the catalog.
 * @param {any} catalog
 * @param {string} habitId
 */
export function deleteHabit(catalog, habitId) {
	const next = normalizeCatalog(catalog);
	next.habits = next.habits.filter((h) => h.id !== habitId);
	return next;
}

/**
 * Move a habit up (-1) or down (+1) within its group.
 * @param {any} catalog
 * @param {string} habitId
 * @param {-1|1} delta
 */
export function reorderHabitInGroup(catalog, habitId, delta) {
	const next = normalizeCatalog(catalog);
	const target = next.habits.find((h) => h.id === habitId);
	if (!target) return next;

	const siblings = next.habits
		.filter((h) => h.groupId === target.groupId && h.active === target.active)
		.sort((a, b) => a.order - b.order);
	const idx = siblings.findIndex((h) => h.id === habitId);
	const swapIdx = idx + delta;
	if (idx === -1 || swapIdx < 0 || swapIdx >= siblings.length) return next;

	const tmp = siblings[idx];
	siblings[idx] = siblings[swapIdx];
	siblings[swapIdx] = tmp;
	siblings.forEach((h, i) => { h.order = i; });
	return next;
}

/**
 * Move an active habit within a group from `fromIndex` to `toIndex` (for drag-and-drop).
 * @param {any} catalog
 * @param {string} groupId
 * @param {number} fromIndex
 * @param {number} toIndex
 */
export function moveHabitInGroup(catalog, groupId, fromIndex, toIndex) {
	const next = normalizeCatalog(catalog);
	const siblings = next.habits
		.filter((h) => h.groupId === groupId && h.active)
		.sort((a, b) => a.order - b.order);
	if (fromIndex < 0 || toIndex < 0 || fromIndex >= siblings.length || toIndex >= siblings.length || fromIndex === toIndex) {
		return next;
	}
	const [moved] = siblings.splice(fromIndex, 1);
	siblings.splice(toIndex, 0, moved);
	siblings.forEach((h, i) => { h.order = i; });
	return next;
}

/**
 * Add a new category group to the catalog.
 * @param {any} catalog
 * @param {{name: string, icon?: string}} input
 */
export function addGroup(catalog, input) {
	const next = normalizeCatalog(catalog);
	const name = String(input?.name || '').trim();
	if (!name) return next;
	const id = generateUniqueId(name, next.groups.map((g) => g.id), 'group');
	next.groups.push({
		id,
		name,
		icon: normalizeIcon(input.icon, 'ti-folder'),
		order: next.groups.length
	});
	return next;
}

/**
 * Rename or update icon of an existing group.
 * @param {any} catalog
 * @param {string} groupId
 * @param {{name?: string, icon?: string}} patch
 */
export function updateGroup(catalog, groupId, patch) {
	const next = normalizeCatalog(catalog);
	const group = next.groups.find((g) => g.id === groupId);
	if (!group || !patch) return next;
	if (typeof patch.name === 'string' && patch.name.trim()) group.name = patch.name.trim();
	if (typeof patch.icon === 'string' && patch.icon.trim()) group.icon = patch.icon.trim();
	return next;
}

export function reorderGroup(catalog, groupId, delta) {
	const next = normalizeCatalog(catalog);
	const idx = next.groups.findIndex((g) => g.id === groupId);
	const swapIdx = idx + delta;
	if (idx === -1 || swapIdx < 0 || swapIdx >= next.groups.length) return next;
	const tmp = next.groups[idx];
	next.groups[idx] = next.groups[swapIdx];
	next.groups[swapIdx] = tmp;
	next.groups.forEach((g, i) => { g.order = i; });
	return next;
}

export function moveGroup(catalog, fromIndex, toIndex) {
	const next = normalizeCatalog(catalog);
	if (fromIndex < 0 || toIndex < 0 || fromIndex >= next.groups.length || toIndex >= next.groups.length || fromIndex === toIndex) {
		return next;
	}
	const [moved] = next.groups.splice(fromIndex, 1);
	next.groups.splice(toIndex, 0, moved);
	next.groups.forEach((g, i) => { g.order = i; });
	return next;
}

/**
 * Delete a group (when at least one other group remains), moving its habits
 * to the first remaining group so no habits or history are lost.
 * @param {any} catalog
 * @param {string} groupId
 */
export function deleteGroup(catalog, groupId) {
	const next = normalizeCatalog(catalog);
	if (next.groups.length <= 1) return next;
	const remaining = next.groups.filter((g) => g.id !== groupId);
	if (remaining.length === next.groups.length) return next;

	remaining.forEach((g, i) => { g.order = i; });
	const fallbackGroupId = remaining[0].id;
	let nextOrder = next.habits
		.filter((h) => h.groupId === fallbackGroupId)
		.reduce((max, h) => Math.max(max, h.order), -1) + 1;

	for (const h of next.habits) {
		if (h.groupId === groupId) {
			h.groupId = fallbackGroupId;
			h.order = nextOrder++;
		}
	}

	next.groups = remaining;
	return next;
}

export function setActivitiesShowMemory(catalog, showMemory) {
	const next = normalizeCatalog(catalog);
	next.activities.showMemory = Boolean(showMemory);
	return next;
}

/**
 * Add a new option to a select/multiselect habit (used for inline "+ Add option").
 * @param {any} catalog
 * @param {string} habitId
 * @param {string} label
 * @returns {{catalog: any, option: {id: string, label: string, color: string} | null}}
 */
export function addOptionToHabit(catalog, habitId, label) {
	const next = normalizeCatalog(catalog);
	const habit = next.habits.find((h) => h.id === habitId);
	const clean = String(label || '').trim();
	if (!habit || !clean || (habit.type !== 'select' && habit.type !== 'multiselect')) {
		return { catalog: next, option: null };
	}
	habit.options = normalizeOptions(habit.options);
	const existing = habit.options.find((o) => o.label.toLowerCase() === clean.toLowerCase());
	if (existing) return { catalog: next, option: existing };

	const id = generateUniqueId(clean, habit.options.map((o) => o.id), 'opt');
	const color = OPTION_COLORS[habit.options.length % OPTION_COLORS.length];
	const option = { id, label: clean, color };
	habit.options.push(option);
	return { catalog: next, option };
}

/**
 * Return visible periods for a day (active periods + archived periods that have recorded activities on that day).
 * @param {any} catalog
 * @param {Record<string, string[]>} activitiesMap
 * @returns {Array<any>}
 */
export function getVisiblePeriodsForDay(catalog, activitiesMap = {}, dayIso = null, includeUnscheduled = false) {
	const periods = catalog?.activities?.periods || [];
	return periods
		.filter((p) => {
			const hasRecorded = Array.isArray(activitiesMap[p.id]) && activitiesMap[p.id].length > 0;
			if (hasRecorded) return true;
			if (!p.active) return false;
			if (includeUnscheduled) return true;
			return isPeriodScheduledForDate(p, dayIso, catalog);
		})
		.sort((a, b) => a.order - b.order);
}

/**
 * Count how many active periods scheduled for `dayIso` have at least one activity logged on a day.
 * @param {any} catalog
 * @param {Record<string, string[]>} activitiesMap
 * @param {string|null} [dayIso]
 * @returns {{filled: number, total: number}}
 */
export function computeActivitiesProgress(catalog, activitiesMap = {}, dayIso = null) {
	const periods = catalog?.activities?.periods || [];
	let filled = 0;
	let total = 0;
	for (const p of periods) {
		const isActiveDay = dayIso ? isPeriodActiveOnDate(p, dayIso) : p.active;
		if (!isActiveDay || !isPeriodScheduledForDate(p, dayIso, catalog)) continue;
		total++;
		if (Array.isArray(activitiesMap[p.id]) && activitiesMap[p.id].length > 0) filled++;
	}
	return { filled, total };
}

export function addActivityPeriod(catalog, input) {
	const next = normalizeCatalog(catalog);
	const name = String(input?.name || '').trim();
	if (!name) return next;
	const id = generateUniqueId(name, next.activities.periods.map((p) => p.id), 'period');
	const color = OPTION_COLORS.includes(input?.color)
		? input.color
		: OPTION_COLORS[next.activities.periods.length % OPTION_COLORS.length];
	const { startTime, endTime } = parseTimeRangeParts(input);
	const timeStr = startTime && endTime ? `${startTime}–${endTime}` : (startTime || endTime || '');
	next.activities.periods.push({
		id,
		name,
		icon: normalizeIcon(input.icon, 'ti-clock'),
		color,
		daysOfWeek: normalizeDaysOfWeek(input.daysOfWeek),
		startTime,
		endTime,
		time: timeStr,
		active: true,
		order: next.activities.periods.length,
		createdAt: getLocalIsoDate(),
		archivedAt: null
	});
	return next;
}

export function updateActivityPeriod(catalog, periodId, patch) {
	const next = normalizeCatalog(catalog);
	const period = next.activities.periods.find((p) => p.id === periodId);
	if (!period || !patch) return next;
	if (typeof patch.name === 'string' && patch.name.trim()) period.name = patch.name.trim();
	if (typeof patch.icon === 'string' && patch.icon.trim()) period.icon = patch.icon.trim();
	if (typeof patch.color === 'string' && OPTION_COLORS.includes(patch.color)) period.color = patch.color;
	patchItemSchedule(period, patch);
	period.time = formatHabitTimeRange(period);
	return next;
}

export function setActivityPeriodActive(catalog, periodId, active) {
	const next = normalizeCatalog(catalog);
	const period = next.activities.periods.find((p) => p.id === periodId);
	if (!period) return next;
	period.active = Boolean(active);
	period.archivedAt = period.active ? null : getLocalIsoDate();
	return next;
}

export function deleteActivityPeriod(catalog, periodId) {
	const next = normalizeCatalog(catalog);
	next.activities.periods = next.activities.periods.filter((p) => p.id !== periodId);
	next.activities.periods.forEach((p, idx) => { p.order = idx; });
	return next;
}

export function moveActivityPeriod(catalog, fromIndex, toIndex) {
	const next = normalizeCatalog(catalog);
	const activeList = next.activities.periods.filter((p) => p.active).sort((a, b) => a.order - b.order);
	if (fromIndex < 0 || toIndex < 0 || fromIndex >= activeList.length || toIndex >= activeList.length || fromIndex === toIndex) {
		return next;
	}
	const [moved] = activeList.splice(fromIndex, 1);
	activeList.splice(toIndex, 0, moved);
	activeList.forEach((p, i) => { p.order = i; });
	return next;
}

export function addActivityTag(catalog, label, color = null) {
	const next = normalizeCatalog(catalog);
	const clean = String(label || '').trim();
	if (!clean) return { catalog: next, tag: null };

	const existing = next.activities.tags.find((t) => t.label.toLowerCase() === clean.toLowerCase());
	if (existing) {
		existing.active = true;
		return { catalog: next, tag: existing };
	}

	const id = generateUniqueId(clean, next.activities.tags.map((t) => t.id), 'act');
	const tag = {
		id,
		label: clean,
		color: OPTION_COLORS.includes(color) ? color : OPTION_COLORS[next.activities.tags.length % OPTION_COLORS.length],
		active: true
	};
	next.activities.tags.push(tag);
	return { catalog: next, tag };
}

export function updateActivityTag(catalog, tagId, patch) {
	const next = normalizeCatalog(catalog);
	const tag = next.activities.tags.find((t) => t.id === tagId);
	if (!tag || !patch) return next;
	if (typeof patch.label === 'string' && patch.label.trim()) tag.label = patch.label.trim();
	if (typeof patch.color === 'string' && OPTION_COLORS.includes(patch.color)) tag.color = patch.color;
	if (typeof patch.icon === 'string') {
		const clean = patch.icon.trim();
		if (clean) tag.icon = normalizeIcon(clean, '');
		else delete tag.icon;
	}
	if (typeof patch.active === 'boolean') tag.active = patch.active;
	return next;
}

export function deleteActivityTag(catalog, tagId) {
	const next = normalizeCatalog(catalog);
	next.activities.tags = next.activities.tags.filter((t) => t.id !== tagId);
	return next;
}

export function addOffPeriod(catalog, { name, startDate, endDate, scope = 'all', habitIds = [], periodIds = [] }) {
	const next = normalizeCatalog(catalog);
	const cleanName = String(name || '').trim() || 'Time Off';
	const id = generateUniqueId(cleanName, (next.offPeriods || []).map((p) => p.id), 'off');
	const updated = normalizeCatalog({
		...next,
		offPeriods: [
			...(next.offPeriods || []),
			{ id, name: cleanName, startDate, endDate, scope, habitIds, periodIds }
		]
	});
	return updated;
}

export function updateOffPeriod(catalog, id, patch) {
	const next = normalizeCatalog(catalog);
	const updatedList = (next.offPeriods || []).map((p) => (p.id === id ? { ...p, ...patch, id } : p));
	return normalizeCatalog({ ...next, offPeriods: updatedList });
}

export function deleteOffPeriod(catalog, id) {
	const next = normalizeCatalog(catalog);
	return normalizeCatalog({
		...next,
		offPeriods: (next.offPeriods || []).filter((p) => p.id !== id)
	});
}

export function updateCalendarIntegration(catalog, patch) {
	const next = normalizeCatalog(catalog);
	return normalizeCatalog({
		...next,
		calendarIntegration: {
			...next.calendarIntegration,
			...(patch && typeof patch === 'object' ? patch : {})
		}
	});
}
