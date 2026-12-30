import test from 'node:test';
import assert from 'node:assert/strict';
import {
	BASE_UNIT_PX,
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
