import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlannerRepository } from '../src/planner-repo.js';

test('createPlannerRepository reads many:true datetime fields and choice colors across collections', async () => {
	const fakeCol = {
		guid: 'col-classes',
		getName: () => 'Classes',
		isJournalPlugin: () => false,
		getConfiguration: () => ({
			name: 'Classes',
			fields: [
				{ id: 'FDATE', label: 'Date', type: 'datetime', active: true },
				{ id: 'FSTATUS', label: 'Status', type: 'choice', active: true, choices: [{ id: 'done', color: '2' }] }
			],
			views: [{ type: 'calendar' }]
		}),
		getAllRecords: async () => [
			{
				guid: 'rec-1',
				getName: () => 'DATA: Aula 04',
				prop: (id) => {
					if (id === 'FDATE') {
						return {
							datetimes: () => [{ value: () => ({ d: '20261229', t: { t: '090000' }, r: { d: '20261229', t: { t: '103000' } } }) }]
						};
					}
					if (id === 'FSTATUS') return { choice: () => 'done' };
					return null;
				}
			}
		]
	};

	const repo = createPlannerRepository(
		{ getAllCollections: async () => [fakeCol] },
		() => ({ calendarIntegration: { enabled: true, sources: [{ collectionGuid: 'col-classes', dateFieldId: 'FDATE', colorFieldId: 'FSTATUS', enabled: true }] } })
	);

	const events = await repo.getEventsForRange('2026-12-29', '2026-12-29');
	assert.equal(events.length, 1);
	assert.equal(events[0].title, 'DATA: Aula 04');
	assert.equal(events[0].startTime, '09:00');
	assert.equal(events[0].endTime, '10:30');
	assert.equal(events[0].color, 'orange');
});

test('createPlannerRepository merges due and overdue tasks and updates datetime segments', async () => {
	let savedSegments = null;
	let savedMetaTime = null;
	const overdueTask = {
		guid: 't-1',
		type: 'task',
		props: { done: 'none' },
		segments: [
			{ type: 'text', text: 'Revisar contrato' },
			{ type: 'datetime', text: { d: '20261228' } }
		],
		setMetaProperty: async (_k, v) => { savedMetaTime = v; },
		setSegments: async (segs) => { savedSegments = segs; }
	};
	const futureTask = {
		guid: 't-2',
		type: 'task',
		props: { done: 'none' },
		segments: [{ type: 'text', text: 'Futuro' }, { type: 'datetime', text: { d: '20261231' } }]
	};

	const repo = createPlannerRepository(
		{ searchByQuery: async () => ({ lines: [overdueTask, futureTask] }) },
		() => ({})
	);

	const tasks = await repo.getTasksForDay('2026-12-29', null);
	assert.equal(tasks.length, 1);
	assert.equal(tasks[0].label, 'Revisar contrato');
	assert.equal(tasks[0].isOverdue, true);

	await repo.updateTaskTime(tasks[0], '15:00', '15:30', '2026-12-29');
	assert.equal(savedMetaTime, '15:00-15:30');
	assert.equal(savedSegments[1].text.t.t, '150000');
	assert.equal(savedSegments[1].text.r.t.t, '153000');
});

test('getJournalTimedEvents extracts timed journal lines across visible day records', async () => {
	const repo = createPlannerRepository({ getAllCollections: async () => [] }, () => ({}));
	const dayRec = {
		guid: 'day-20261231',
		getLineItems: async () => [
			{
				guid: 'j-line-1',
				type: 'ulist',
				segments: [
					{ type: 'text', text: 'Deep work block' },
					{ type: 'datetime', text: { t: { t: '0900' }, r: { t: { t: '1100' } } } }
				]
			},
			{
				guid: 'j-task-1',
				type: 'task',
				segments: [
					{ type: 'text', text: 'Buy milk' },
					{ type: 'datetime', text: { d: '20261231', t: { t: '1200' } } }
				]
			}
		]
	};
	const events = await repo.getJournalTimedEvents(
		new Map([['2026-12-31', dayRec]]),
		'2026-12-01',
		'2026-12-31'
	);
	assert.equal(events.length, 1);
	assert.equal(events[0].title, 'Deep work block');
	assert.equal(events[0].icon, 'ti-notes');
	assert.equal(events[0].isJournalLine, true);
	assert.equal(events[0].startTime, '09:00');
	assert.equal(events[0].endTime, '11:00');
	assert.equal(events[0].record, dayRec);
});
