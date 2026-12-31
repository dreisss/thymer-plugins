import test from 'node:test';
import assert from 'node:assert/strict';
import {
	BASE_UNIT_PX,
	PLANNER_ZOOM_LEVELS,
	getMinVisualDurationMin,
	snapTopPx,
	snapSlotPx,
	parsePeriodSlot,
	computeOverlapColumns,
	parseTaskMeta,
	parseJournalTagLine,
	parseJournalTimedLine,
	packMonthWeekSpans
} from '../src/planner-layout.js';
import { createPlannerController } from '../src/planner-controller.js';

test('snapTopPx and snapSlotPx align to 16px base multiples', () => {
	assert.equal(BASE_UNIT_PX, 16);
	assert.equal(snapTopPx(0), 0);
	assert.equal(snapTopPx(15), 16);
	assert.equal(snapTopPx(25), 32);
	assert.equal(snapSlotPx(10), 32);
	assert.equal(snapSlotPx(48), 48);
	assert.equal(snapSlotPx(63), 64);
});

test('parsePeriodSlot handles ranges and single times', () => {
	const r = parsePeriodSlot({ startTime: '06:00', endTime: '07:20' }, 0);
	assert.equal(r.startMin, 360);
	assert.equal(r.endMin, 440);
	assert.equal(r.label, '06:00 – 07:20');

	const s = parsePeriodSlot({ startTime: '08:00' }, 0);
	assert.equal(s.startMin, 480);
	assert.equal(s.endMin, 510);
	assert.equal(s.label, '08:00');
});

test('computeOverlapColumns assigns side-by-side columns to overlapping clusters', () => {
	const out = computeOverlapColumns([
		{ id: 'a', startMin: 360, endMin: 420 },
		{ id: 'b', startMin: 360, endMin: 390 },
		{ id: 'c', startMin: 480, endMin: 540 }
	]);
	const byId = Object.fromEntries(out.map((x) => [x.id, x]));
	assert.equal(byId.a.totalCols, 2);
	assert.equal(byId.b.totalCols, 2);
	assert.notEqual(byId.a.col, byId.b.col);
	assert.equal(byId.c.totalCols, 1);
	assert.equal(byId.c.col, 0);
});

test('zoom levels span 2h to 15m and visual-height clustering prevents short-card overlap', () => {
	assert.equal(PLANNER_ZOOM_LEVELS[0].slotMin, 120);
	assert.equal(PLANNER_ZOOM_LEVELS[PLANNER_ZOOM_LEVELS.length - 1].slotMin, 15);
	const minVisAt2h = getMinVisualDurationMin(36, 28);
	assert.equal(minVisAt2h, 47);
	const minVisAt15m = getMinVisualDurationMin(176, 28);
	assert.equal(minVisAt15m, 15);

	const shortPair = [
		{ id: 't1', startMin: 420, endMin: 440 },
		{ id: 't2', startMin: 440, endMin: 460 }
	];
	// At 2h zoom (28px min card height = 47min visual height), back-to-back 20m cards cluster side-by-side
	const at2h = computeOverlapColumns(shortPair, minVisAt2h);
	assert.equal(at2h[0].totalCols, 2);
	assert.notEqual(at2h[0].col, at2h[1].col);

	// At 15m zoom (176px/h), 20m cards fit naturally and stack in 1 column
	const at15m = computeOverlapColumns(shortPair, minVisAt15m);
	assert.equal(at15m[0].totalCols, 1);
});

test('parseTaskMeta extracts label, link tags, overdue state, and times', () => {
	const meta = parseTaskMeta({
		props: { done: 'none' },
		segments: [
			{ type: 'text', text: 'Enviar fotos ' },
			{ type: 'ref', text: { title: 'Tapajós Formaturas' } },
			{ type: 'datetime', text: { d: '20261228', t: { t: '143000' } } }
		]
	}, '2026-12-29');

	assert.equal(meta.label, 'Enviar fotos Tapajós Formaturas');
	assert.deepEqual(meta.linkTags, ['Tapajós Formaturas']);
	assert.equal(meta.taskIso, '2026-12-28');
	assert.equal(meta.startIso, '2026-12-28');
	assert.equal(meta.endIso, '2026-12-28');
	assert.equal(meta.isOverdue, true);
	assert.equal(meta.startTime, '14:30');

	const completedMeta = parseTaskMeta({
		props: { done: 'done', completed_at: '2026-12-28' },
		getUpdatedAt: () => new Date(2026, 11, 30, 10, 0, 0),
		segments: [
			{ type: 'text', text: 'Finish report' },
			{ type: 'datetime', text: { d: '20261226' } }
		]
	}, '2026-12-30');
	assert.equal(completedMeta.isDone, true);
	assert.equal(completedMeta.startIso, '2026-12-26');
	assert.equal(completedMeta.endIso, '2026-12-28');

	// getUpdatedAt alone must not stretch a completed task to today
	const touchedLaterMeta = parseTaskMeta({
		props: { done: 'done' },
		getUpdatedAt: () => new Date(2026, 11, 30, 10, 0, 0),
		segments: [
			{ type: 'text', text: 'Old task' },
			{ type: 'datetime', text: { d: '20261210' } }
		]
	}, '2026-12-30');
	assert.equal(touchedLaterMeta.startIso, '2026-12-10');
	assert.equal(touchedLaterMeta.endIso, '2026-12-10');

	const refResolvedMeta = parseTaskMeta({
		props: { done: 'none' },
		segments: [
			{ type: 'ref', text: { guid: 'g-free' } },
			{ type: 'text', text: ' SESI ABC da ' },
			{ type: 'ref', text: { guid: 'g-tap' } }
		]
	}, '2026-12-30', (guid) => ({ 'g-free': 'Freelance', 'g-tap': 'Tapajós Formaturas' }[guid] || ''));
	assert.equal(refResolvedMeta.label, 'Freelance SESI ABC da Tapajós Formaturas');
	assert.deepEqual(refResolvedMeta.linkTags, ['Freelance', 'Tapajós Formaturas']);
});

test('createPlannerController preloads multi-day range and routes all day edits through session', async () => {
	const sessionCalls = [];
	const records = {
		'2026-12-30': { guid: 'r30' },
		'2026-12-31': { guid: 'r31' },
		'2027-01-01': { guid: 'r01' }
	};
	const entries = {
		r30: { v: 1, values: {}, activities: {}, memory: '', extraHabits: [] },
		r31: { v: 1, values: {}, activities: {}, memory: '', extraHabits: [] },
		r01: { v: 1, values: {}, activities: {}, memory: '', extraHabits: [] }
	};
	const workspace = {
		getCatalog: () => ({ habits: [], offPeriods: [] }),
		getRecordByIso: async (iso) => records[iso] || null,
		readEntry: (rec) => entries[rec.guid],
		writeEntry: async () => true,
		flush: () => {},
		createDaySession: (rec, iso) => {
			const entry = entries[rec.guid];
			return {
				getState: () => ({ record: rec, dayIso: iso }),
				getEntry: () => entry,
				setHabitValue: (habitId, val) => {
					sessionCalls.push({ iso, habitId, val });
					entry.values[habitId] = val;
				},
				setPeriodTags: (periodId, ids) => {
					entry.activities[periodId] = ids;
				},
				flush: async () => {}
			};
		}
	};
	const plannerRepo = {
		getTasksForDay: async () => [],
		getEventsForRange: async (s, e) => [{ title: 'Trip', startIso: s, endIso: e }]
	};

	const ctrl = createPlannerController({ workspace, plannerRepo, initialIso: '2026-12-30' });
	const ok = await ctrl.load('2026-12-30', '3days');
	assert.equal(ok, true);
	assert.equal(ctrl.getEventsForDay('2026-12-31').length, 1);

	await ctrl.setHabitValue('2026-12-31', 'walk', true);
	assert.deepEqual(sessionCalls, [{ iso: '2026-12-31', habitId: 'walk', val: true }]);
	assert.equal(ctrl.getDayData('2026-12-31').entry.values.walk, true);
});

test('packMonthWeekSpans packs multi-day events into non-overlapping week lanes with continuation flags', () => {
	const weekIsos = [
		'2026-12-28', '2026-12-29', '2026-12-30',
		'2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'
	];
	const trip = { title: 'Trip', startIso: '2026-12-26', endIso: '2026-12-30' };
	const conf = { title: 'Conf', startIso: '2026-12-29', endIso: '2027-01-05' };
	const sprint = { title: 'Sprint', startIso: '2026-12-31', endIso: '2027-01-02' };
	const single = { title: '1-day', startIso: '2026-12-30', endIso: '2026-12-30' };

	const res = packMonthWeekSpans(weekIsos, [trip, conf, sprint, single]);
	assert.equal(res.laneCount, 2);
	assert.equal(res.spannedEvents.has(single), false);
	assert.equal(res.spans.length, 3);
	assert.deepEqual(res.spans.map((s) => ({
		title: s.event.title, startCol: s.startCol, endCol: s.endCol, lane: s.lane, contLeft: s.contLeft, contRight: s.contRight
	})), [
		{ title: 'Trip', startCol: 0, endCol: 2, lane: 0, contLeft: true, contRight: false },
		{ title: 'Conf', startCol: 1, endCol: 6, lane: 1, contLeft: false, contRight: true },
		{ title: 'Sprint', startCol: 3, endCol: 5, lane: 0, contLeft: false, contRight: false }
	]);
});

test('parseJournalTimedLine converts timed non-task journal lines into event-shaped entries', () => {
	const timeOnly = parseJournalTimedLine({
		guid: 'ln-1',
		type: 'text',
		segments: [
			{ type: 'text', text: 'Dentist appointment' },
			{ type: 'datetime', text: { t: { t: '1430' }, r: { t: { t: '1530' } } } }
		]
	}, '2026-12-31');
	assert.deepEqual(timeOnly, {
		guid: 'ln-1',
		title: 'Dentist appointment',
		icon: 'ti-notes',
		isJournalLine: true,
		startIso: '2026-12-31',
		endIso: '2026-12-31',
		startTime: '14:30',
		endTime: '15:30',
		color: 'blue'
	});

	// Tasks and lines without a time marker are ignored
	assert.equal(parseJournalTimedLine({
		guid: 'ln-task',
		type: 'task',
		segments: [{ type: 'text', text: 'Task' }, { type: 'datetime', text: { d: '20261231', t: { t: '0900' } } }]
	}, '2026-12-31'), null);
	assert.equal(parseJournalTimedLine({
		guid: 'ln-notime',
		type: 'text',
		segments: [{ type: 'text', text: 'Note' }, { type: 'datetime', text: { d: '20261231' } }]
	}, '2026-12-31'), null);
});

test('parseJournalTagLine converts tagged non-task journal lines into dedicated log cards', () => {
	const rules = [
		{ id: 'log', tag: '#log', icon: 'ti-notebook', color: 'purple', enabled: true },
		{ id: 'milestone', tag: '#milestone', icon: 'ti-flag', color: 'orange', enabled: true }
	];

	const allDayLog = parseJournalTagLine({
		guid: 'log-1',
		type: 'text',
		segments: [
			{ type: 'hashtag', text: '#log' },
			{ type: 'text', text: ' ' },
			{ type: 'ref', text: { guid: 'proj-1' } },
			{ type: 'text', text: ' Shipped v2 release ' },
			{ type: 'datetime', text: { d: '20261231' } }
		]
	}, '2026-12-31', rules, (guid) => (guid === 'proj-1' ? 'Alpha' : ''));

	assert.deepEqual(allDayLog, {
		guid: 'log-1',
		title: 'Alpha Shipped v2 release',
		icon: 'ti-notebook',
		color: 'purple',
		isJournalLine: true,
		isJournalLog: true,
		journalTag: '#log',
		startIso: '2026-12-31',
		endIso: '2026-12-31',
		startTime: '',
		endTime: ''
	});

	// Timed custom tag line uses tag icon/color and keeps start/end time
	const timedMilestone = parseJournalTagLine({
		guid: 'ms-1',
		type: 'ulist',
		segments: [
			{ type: 'text', text: '#Milestone Demo presentation' },
			{ type: 'datetime', text: { t: { t: '1600' }, r: { t: { t: '1700' } } } }
		]
	}, '2026-12-31', rules);

	assert.equal(timedMilestone.title, 'Demo presentation');
	assert.equal(timedMilestone.icon, 'ti-flag');
	assert.equal(timedMilestone.color, 'orange');
	assert.equal(timedMilestone.isJournalLog, true);
	assert.equal(timedMilestone.journalTag, '#milestone');
	assert.equal(timedMilestone.startTime, '16:00');
	assert.equal(timedMilestone.endTime, '17:00');

	// Tasks and non-matching hashtags are ignored
	assert.equal(parseJournalTagLine({
		guid: 'log-task',
		type: 'task',
		segments: [{ type: 'hashtag', text: '#log' }, { type: 'text', text: ' Do something' }]
	}, '2026-12-31', rules), null);
	assert.equal(parseJournalTagLine({
		guid: 'other-tag',
		type: 'text',
		segments: [{ type: 'hashtag', text: '#random' }, { type: 'text', text: ' Note' }]
	}, '2026-12-31', rules), null);
});
