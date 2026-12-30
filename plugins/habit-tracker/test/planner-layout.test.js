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
	parseTaskMeta
} from '../src/planner-layout.js';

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
	const minVisAt1h = getMinVisualDurationMin(64, 44);
	assert.equal(minVisAt1h, 42);
	const minVisAt15m = getMinVisualDurationMin(176, 44);
	assert.equal(minVisAt15m, 15);

	const shortPair = [
		{ id: 't1', startMin: 420, endMin: 440 },
		{ id: 't2', startMin: 440, endMin: 460 }
	];
	// At 1h zoom (44px min card height = 42min visual height), back-to-back 20m cards cluster side-by-side
	const at1h = computeOverlapColumns(shortPair, minVisAt1h);
	assert.equal(at1h[0].totalCols, 2);
	assert.notEqual(at1h[0].col, at1h[1].col);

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
	assert.equal(meta.isOverdue, true);
	assert.equal(meta.startTime, '14:30');
});
