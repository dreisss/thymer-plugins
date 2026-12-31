/**
 * Pure, browser-independent scheduling, grid geometry, overlap clustering,
 * and task metadata parsing for the Habit Tracker Planner.
 */

import { formatHabitTimeRange, resolveScheduleForDate } from './schema.js';
import { addDaysIso, fromIsoDate } from './analytics.js';

export const GRID_START_HOUR = 0;
export const GRID_END_HOUR = 23;
export const HOUR_HEIGHT = 64;
export const BASE_UNIT_PX = 16; // 15 min = 16px, 30 min = 32px, 60 min = 64px
export const MIN_CARD_HEIGHT_PX = 28;

export const PLANNER_ZOOM_LEVELS = [
	{ id: '2h', label: '2h', slotMin: 120, hourHeight: 36 },
	{ id: '1h', label: '1h', slotMin: 60, hourHeight: 64 },
	{ id: '30m', label: '30m', slotMin: 30, hourHeight: 96 },
	{ id: '15m', label: '15m', slotMin: 15, hourHeight: 176 }
];
export const DEFAULT_ZOOM_INDEX = 1;

export function getMinVisualDurationMin(hourHeight = HOUR_HEIGHT, minHeightPx = MIN_CARD_HEIGHT_PX) {
	const hh = Math.max(16, Number(hourHeight) || HOUR_HEIGHT);
	return Math.max(15, Math.ceil((minHeightPx / hh) * 60));
}

export function snapTopPx(px) {
	return Math.max(0, Math.round(px / BASE_UNIT_PX) * BASE_UNIT_PX);
}

export function snapSlotPx(px) {
	return Math.max(BASE_UNIT_PX * 2, Math.round(px / BASE_UNIT_PX) * BASE_UNIT_PX);
}

export function getIsoWeekNumber(d) {
	const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
	const dayNum = tmp.getUTCDay() || 7;
	tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
	const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
	return Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
}

export function getWeekStartIso(iso) {
	const d = fromIsoDate(iso);
	const dow = d.getDay();
	const diffToMon = dow === 0 ? -6 : 1 - dow;
	return addDaysIso(iso, diffToMon);
}

export function parsePeriodSlot(period, idx = 0, isoDate = null) {
	const resolved = isoDate ? resolveScheduleForDate(period, isoDate) : period;
	const raw = formatHabitTimeRange(resolved) || String(period?.time || '').trim();
	const rangeMatch = raw.match(/(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})/);
	if (rangeMatch) {
		const sMin = Math.min(23, Number(rangeMatch[1])) * 60 + Math.min(59, Number(rangeMatch[2]));
		const eMin = Math.min(24, Number(rangeMatch[3])) * 60 + Math.min(59, Number(rangeMatch[4]));
		const safeEnd = Math.max(sMin + 30, eMin);
		return {
			startMin: sMin,
			endMin: safeEnd,
			label: `${String(Math.floor(sMin / 60)).padStart(2, '0')}:${String(sMin % 60).padStart(2, '0')} – ${String(Math.floor(safeEnd / 60)).padStart(2, '0')}:${String(safeEnd % 60).padStart(2, '0')}`
		};
	}

	const singleMatch = raw.match(/(\d{1,2}):(\d{2})/);
	if (singleMatch) {
		const sMin = Math.min(23, Number(singleMatch[1])) * 60 + Math.min(59, Number(singleMatch[2]));
		const eMin = Math.min(24 * 60, sMin + 30);
		return {
			startMin: sMin,
			endMin: eMin,
			label: `${String(Math.floor(sMin / 60)).padStart(2, '0')}:${String(sMin % 60).padStart(2, '0')}`
		};
	}

	const id = String(period?.id || '').toLowerCase();
	let defaultHour = 8 + (idx * 2);
	if (id.includes('morning')) defaultHour = 8;
	else if (id.includes('lunch') || id.includes('afternoon')) defaultHour = 13;
	else if (id.includes('evening') || id.includes('before_night')) defaultHour = 17;
	else if (id.includes('night')) defaultHour = 20;
	defaultHour = Math.max(GRID_START_HOUR, Math.min(GRID_END_HOUR - 1, defaultHour));
	const sMin = defaultHour * 60;
	const eMin = sMin + 60;
	return {
		startMin: sMin,
		endMin: eMin,
		label: `${String(defaultHour).padStart(2, '0')}:00 – ${String(defaultHour + 1).padStart(2, '0')}:00`
	};
}

/**
 * Cluster overlapping timed items and assign `{ col, totalCols }` to each item.
 * @template T
 * @param {Array<T & { startMin: number, endMin: number }>} items
 * @returns {Array<T & { startMin: number, endMin: number, col: number, totalCols: number }>}
 */
export function computeOverlapColumns(items, minDurationMin = 30) {
	if (!Array.isArray(items) || items.length === 0) return [];
	const minDur = Math.max(15, Number(minDurationMin) || 30);
	const normalized = items
		.map((it) => ({
			...it,
			startMin: Number(it.startMin) || 0,
			endMin: Math.max((Number(it.startMin) || 0) + minDur, Number(it.endMin) || 0)
		}))
		.sort((a, b) => a.startMin - b.startMin || (b.endMin - b.startMin) - (a.endMin - a.startMin));

	const clusters = [];
	let curCluster = [];
	let clusterEnd = -Infinity;
	for (const item of normalized) {
		if (curCluster.length === 0 || item.startMin < clusterEnd) {
			curCluster.push(item);
			if (item.endMin > clusterEnd) clusterEnd = item.endMin;
		} else {
			clusters.push(curCluster);
			curCluster = [item];
			clusterEnd = item.endMin;
		}
	}
	if (curCluster.length > 0) clusters.push(curCluster);

	const out = [];
	for (const cluster of clusters) {
		const colEnds = [];
		for (const item of cluster) {
			let placed = -1;
			for (let c = 0; c < colEnds.length; c++) {
				if (colEnds[c] <= item.startMin) {
					placed = c;
					colEnds[c] = item.endMin;
					break;
				}
			}
			if (placed === -1) {
				placed = colEnds.length;
				colEnds.push(item.endMin);
			}
			item.col = placed;
		}
		const totalCols = Math.max(1, colEnds.length);
		for (const item of cluster) {
			item.totalCols = totalCols;
			out.push(item);
		}
	}
	return out;
}

export function normIsoDate(raw) {
	const s = String(raw || '').trim();
	if (/^\d{8}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
	return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
}

export function normClockTime(raw) {
	const t = typeof raw === 'string' ? raw : (raw?.t || '');
	const s = String(t || '').trim();
	if (/^\d{4,6}$/.test(s)) return `${s.slice(0, 2)}:${s.slice(2, 4)}`;
	const m = s.match(/^(\d{1,2}):(\d{2})$/);
	return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
}

function parseDtTimeRange(dtSeg, fallbackTime = '') {
	const rawStart = dtSeg?.text?.t?.t || fallbackTime || '';
	const rawEnd = dtSeg?.text?.r?.t?.t || '';
	let startTime = '';
	let endTime = normClockTime(rawEnd);
	const mRange = String(rawStart || '').match(/^(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})$/);
	if (mRange) {
		startTime = mRange[1].padStart(5, '0');
		endTime = mRange[2].padStart(5, '0');
	} else {
		startTime = normClockTime(rawStart);
	}
	return { startTime, endTime };
}

function extractLineLabelAndLinks(segments = [], resolveRefTitle = null, { stripTags = null } = {}) {
	const textParts = [];
	const linkTags = [];
	for (const s of segments || []) {
		if (!s || s.type === 'datetime') continue;
		if (s.type === 'hashtag' && typeof s.text === 'string') {
			const normTag = s.text.trim().replace(/^#+/, '').toLowerCase();
			if (stripTags && normTag && stripTags.has(normTag)) continue;
			textParts.push(s.text);
		} else if (typeof s.text === 'string') {
			let txt = s.text;
			if (stripTags && stripTags.size > 0 && txt.includes('#')) {
				txt = txt.replace(/(^|\s)#([^\s#.,;:!?()[\]{}]+)/g, (full, pre, tok) => (
					stripTags.has(tok.toLowerCase()) ? pre : full
				));
			}
			textParts.push(txt);
		} else if (s.text && typeof s.text === 'object') {
			const resolved = s.text.title
				|| s.text.name
				|| s.text.label
				|| (s.text.guid && typeof resolveRefTitle === 'function' ? resolveRefTitle(s.text.guid) : '')
				|| s.text.url
				|| '';
			if (resolved) {
				const clean = String(resolved).trim();
				textParts.push(clean);
				if (s.type === 'ref' || s.type === 'linkobj' || s.type === 'mention' || s.text.guid) {
					linkTags.push(clean);
				}
			}
		} else if (typeof s.title === 'string' && s.title.trim()) {
			const clean = s.title.trim();
			textParts.push(clean);
			linkTags.push(clean);
		}
	}
	return {
		label: textParts.join(' ').replace(/\s+/g, ' ').trim(),
		linkTags
	};
}

/**
 * Extract display label, linked project/page tags, due date, overdue state,
 * and scheduled time range from a Thymer task line item.
 */
export function parseTaskMeta(task, currentIso, resolveRefTitle = null) {
	const isDone = task?.isTaskCompleted?.() === true || task?.props?.done === 'done' || task?.status === 'done';
	const { label: rawLabel, linkTags } = extractLineLabelAndLinks(task?.segments, resolveRefTitle);
	const label = rawLabel || 'Untitled task';
	const dtSeg = (task?.segments || []).find((s) => s.type === 'datetime');
	const taskIso = normIsoDate(dtSeg?.text?.d);
	const rangeEndIso = normIsoDate(dtSeg?.text?.r?.d);
	let completedIso = '';
	if (isDone) {
		const rawComp = task?.props?.completed_at;
		if (rawComp instanceof Date && !Number.isNaN(rawComp.getTime())) {
			const y = rawComp.getFullYear();
			const m = String(rawComp.getMonth() + 1).padStart(2, '0');
			const d = String(rawComp.getDate()).padStart(2, '0');
			completedIso = `${y}-${m}-${d}`;
		} else if (typeof rawComp === 'string') {
			completedIso = normIsoDate(rawComp.slice(0, 10));
		}
	}
	let startIso = taskIso || completedIso || '';
	let endIso = startIso;
	if (startIso && rangeEndIso && rangeEndIso > endIso) endIso = rangeEndIso;
	if (isDone && completedIso && startIso) {
		if (completedIso < startIso) startIso = completedIso;
		if (completedIso > endIso) endIso = completedIso;
	}
	const isOverdue = Boolean(taskIso && currentIso && taskIso < currentIso && !isDone);
	const { startTime, endTime } = parseDtTimeRange(dtSeg, typeof task?.props?.time === 'string' ? task.props.time : '');
	return { task, isDone, isOverdue, taskIso, startIso, endIso, completedIso, label, linkTags, startTime, endTime };
}

/**
 * Parse a non-task Journal line item that contains an inline `datetime` tag with a time marker
 * into a planner event-compatible descriptor.
 */
export function parseJournalTimedLine(lineItem, dayIso, resolveRefTitle = null) {
	if (!lineItem || lineItem.type === 'task') return null;
	const dtSeg = (lineItem.segments || []).find((s) => s?.type === 'datetime');
	if (!dtSeg) return null;
	const { startTime, endTime } = parseDtTimeRange(dtSeg);
	if (!startTime) return null;
	const startIso = normIsoDate(dtSeg?.text?.d) || normIsoDate(dayIso);
	if (!startIso) return null;
	const rangeEndIso = normIsoDate(dtSeg?.text?.r?.d);
	const endIso = rangeEndIso && rangeEndIso > startIso ? rangeEndIso : startIso;
	const { label } = extractLineLabelAndLinks(lineItem.segments, resolveRefTitle);
	if (!label) return null;
	return {
		guid: lineItem.guid || `journal:${startIso}:${startTime}:${label}`,
		title: label,
		icon: 'ti-notes',
		isJournalLine: true,
		startIso,
		endIso,
		startTime,
		endTime,
		color: 'blue'
	};
}

/**
 * Parse a non-task Journal line item that contains one of the user's configured hashtags
 * (e.g. `#log`, `#logs`) into a planner event-compatible log card descriptor.
 * Uses inline `datetime` date/time when present, or falls back to `dayIso` as all-day.
 */
export function parseJournalTagLine(lineItem, dayIso, tagRules = [], resolveRefTitle = null) {
	if (!lineItem || lineItem.type === 'task') return null;
	if (!Array.isArray(tagRules) || tagRules.length === 0) return null;

	const rulesByKey = new Map();
	for (const rule of tagRules) {
		if (!rule || rule.enabled === false || typeof rule.tag !== 'string') continue;
		const key = rule.tag.trim().replace(/^#+/, '').toLowerCase();
		if (key && !rulesByKey.has(key)) rulesByKey.set(key, rule);
	}
	if (rulesByKey.size === 0) return null;

	let matchedRule = null;
	const matchedKeys = new Set();
	for (const s of lineItem.segments || []) {
		if (!s) continue;
		if (s.type === 'hashtag' && typeof s.text === 'string') {
			const key = s.text.trim().replace(/^#+/, '').toLowerCase();
			const rule = rulesByKey.get(key);
			if (rule) {
				if (!matchedRule) matchedRule = rule;
				matchedKeys.add(key);
			}
		} else if (s.type === 'text' && typeof s.text === 'string' && s.text.includes('#')) {
			const re = /(^|\s)#([^\s#.,;:!?()[\]{}]+)/g;
			let m;
			while ((m = re.exec(s.text))) {
				const key = m[2].toLowerCase();
				const rule = rulesByKey.get(key);
				if (rule) {
					if (!matchedRule) matchedRule = rule;
					matchedKeys.add(key);
				}
			}
		}
	}
	if (!matchedRule) return null;

	const dtSeg = (lineItem.segments || []).find((s) => s?.type === 'datetime');
	const startIso = normIsoDate(dtSeg?.text?.d) || normIsoDate(dayIso);
	if (!startIso) return null;
	const rangeEndIso = normIsoDate(dtSeg?.text?.r?.d);
	const endIso = rangeEndIso && rangeEndIso > startIso ? rangeEndIso : startIso;
	const { startTime, endTime } = dtSeg ? parseDtTimeRange(dtSeg) : { startTime: '', endTime: '' };

	const { label: cleanLabel } = extractLineLabelAndLinks(lineItem.segments, resolveRefTitle, { stripTags: matchedKeys });
	const title = cleanLabel || matchedRule.tag;
	const journalTag = matchedRule.tag.startsWith('#') ? matchedRule.tag : `#${matchedRule.tag}`;

	return {
		guid: lineItem.guid || `journal-tag:${journalTag.toLowerCase()}:${startIso}:${startTime}:${title}`,
		title,
		icon: matchedRule.icon || 'ti-notebook',
		color: matchedRule.color || 'purple',
		isJournalLine: true,
		isJournalLog: true,
		journalTag,
		startIso,
		endIso,
		startTime,
		endTime
	};
}

/**
 * Pack multi-day events (`endIso > startIso`) for a 7-day Month view week row
 * into horizontal grid lanes (`startCol..endCol`, `0..6`) with continuation flags.
 *
 * @param {string[]} weekIsos 7 ISO dates (Mon..Sun)
 * @param {Array<{startIso: string, endIso: string}>} events
 */
export function packMonthWeekSpans(weekIsos, events = []) {
	if (!Array.isArray(weekIsos) || weekIsos.length !== 7) {
		return { spans: [], laneCount: 0, spannedEvents: new Set() };
	}
	const weekStart = weekIsos[0];
	const weekEnd = weekIsos[6];
	const seen = new Set();
	const multi = [];
	for (const ev of events || []) {
		if (!ev || seen.has(ev)) continue;
		if (!ev.startIso || !ev.endIso || ev.endIso <= ev.startIso) continue;
		if (ev.startIso > weekEnd || ev.endIso < weekStart) continue;
		seen.add(ev);
		const startCol = ev.startIso <= weekStart ? 0 : weekIsos.indexOf(ev.startIso);
		const endCol = ev.endIso >= weekEnd ? 6 : weekIsos.indexOf(ev.endIso);
		if (startCol < 0 || endCol < 0 || endCol < startCol) continue;
		multi.push({
			event: ev,
			startCol,
			endCol,
			contLeft: ev.startIso < weekStart,
			contRight: ev.endIso > weekEnd
		});
	}

	multi.sort((a, b) => (a.startCol - b.startCol) || ((b.endCol - b.startCol) - (a.endCol - a.startCol)));

	const laneEndCol = [];
	const spans = [];
	for (const item of multi) {
		let lane = laneEndCol.findIndex((lastCol) => lastCol < item.startCol);
		if (lane < 0) {
			lane = laneEndCol.length;
			laneEndCol.push(item.endCol);
		} else {
			laneEndCol[lane] = item.endCol;
		}
		spans.push({ ...item, lane });
	}
	return { spans, laneCount: laneEndCol.length, spannedEvents: seen };
}
