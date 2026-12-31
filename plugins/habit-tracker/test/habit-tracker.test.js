import test from 'node:test';
import assert from 'node:assert/strict';

import {
	DEFAULT_CATALOG,
	normalizeCatalog,
	parseDailyEntry,
	serializeDailyEntry,
	hasRecordedValue,
	isHabitCompleted,
	isHabitScheduledForDate,
	formatScheduleLabel,
	formatQuitElapsed,
	resetQuitHabit,
	getVisibleGroupsForDay,
	getUnscheduledActiveHabitsForDay,
	computeDayProgress,
	addOffPeriod,
	updateOffPeriod,
	deleteOffPeriod,
	addHabit,
	updateHabit,
	setHabitActive,
	deleteHabit,
	reorderHabitInGroup,
	moveHabitInGroup,
	addGroup,
	updateGroup,
	reorderGroup,
	moveGroup,
	deleteGroup,
	addOptionToHabit,
	getVisiblePeriodsForDay,
	computeActivitiesProgress,
	addActivityPeriod,
	updateActivityPeriod,
	setActivityPeriodActive,
	deleteActivityPeriod,
	moveActivityPeriod,
	addActivityTag,
	updateActivityTag,
	deleteActivityTag,
	setActivitiesShowMemory,
	SIDEBAR_SHORTCUTS,
	setSidebarShortcutEnabled
} from '../src/schema.js';
import {
	extractIsoDateFromRecord,
	isJournalRecord,
	buildPeriodDates,
	computeHabitStreak,
	computeCurrentHabitStreak,
	computeWeeklyHabitProgress,
	computeHabitStats,
	computeOptionBreakdown,
	computeNumericLineChartData,
	computeActivitiesBreakdown,
	exportReportAsCsv,
	exportReportAsJson
} from '../src/analytics.js';
import { createTrackerSession } from '../src/tracker-session.js';
import { shouldSyncTrackerForMutation } from '../src/dom-sync.js';

test('normalizeCatalog falls back to DEFAULT_CATALOG and preserves valid groups/habits', () => {
	const def = normalizeCatalog(null);
	assert.equal(def.groups.length, DEFAULT_CATALOG.groups.length);
	assert.equal(def.habits.length, DEFAULT_CATALOG.habits.length);

	const custom = normalizeCatalog({
		groups: [{ id: 'g1', name: 'Health', icon: '💚', order: 0 }],
		habits: [
			{ id: 'water', groupId: 'g1', name: 'Drink Water', type: 'number', active: true, order: 0 },
			{ id: 'bad_group', groupId: 'missing', name: 'Stretch', type: 'checkbox', active: true, order: 1 }
		]
	});
	assert.equal(custom.groups.length, 1);
	assert.equal(custom.habits[1].groupId, 'g1');
});

test('Journal detection uses getJournalDetails and does not inspect record.collection', () => {
	const journal = { getJournalDetails: () => ({ userGuid: 'u1', date: new Date(2026, 0, 1) }) };
	const nonJournal = { getJournalDetails: () => null, collection: { isJournalPlugin: () => true } };
	assert.equal(isJournalRecord(journal), true);
	assert.equal(isJournalRecord(nonJournal), false);
	assert.equal(isJournalRecord({ collection: { isJournalPlugin: () => true } }), false);
});

test('Journal property bar replacement schedules Tracker trigger synchronization', () => {
	const removedBar = {
		nodeType: 1,
		matches: (selector) => selector.includes('.page-props-pills'),
		querySelector: () => null
	};
	assert.equal(shouldSyncTrackerForMutation({ target: {}, removedNodes: [removedBar], addedNodes: [] }), true);
	assert.equal(shouldSyncTrackerForMutation({ target: {}, removedNodes: [], addedNodes: [] }), false);
});

test('daily entry codec round-trips all 5 types and strips empty values', () => {
	const raw = serializeDailyEntry({
		values: {
			read: true,
			stretching: false,
			pages_read: 32,
			exercise: ['gym', 'walk'],
			empty_multi: [],
			go_work: 'bus',
			memory: 'Great day',
			empty_text: ''
		}
	});
	const parsed = parseDailyEntry(raw);
	assert.deepEqual(parsed.values, {
		read: true,
		pages_read: 32,
		exercise: ['gym', 'walk'],
		go_work: 'bus',
		memory: 'Great day'
	});

	assert.equal(serializeDailyEntry({ values: { read: false, empty_text: '', arr: [] } }), '');
	assert.deepEqual(parseDailyEntry('not-json'), { v: 1, values: {}, activities: {}, memory: '', extraHabits: [], skippedHabits: [] });

	const withActivities = serializeDailyEntry({
		values: { read: true },
		activities: { morning: ['coding', 'reading'], night: [] },
		memory: 'Finished habit tracker'
	});
	assert.deepEqual(parseDailyEntry(withActivities), {
		v: 1,
		values: { read: true },
		activities: { morning: ['coding', 'reading'] },
		memory: 'Finished habit tracker',
		extraHabits: [],
		skippedHabits: []
	});
});

test('deactivating a habit hides it on new days while preserving visibility on past days with history', () => {
	let cat = normalizeCatalog(DEFAULT_CATALOG);
	cat = setHabitActive(cat, 'stretching', false);

	const stretching = cat.habits.find((h) => h.id === 'stretching');
	assert.equal(stretching.active, false);
	assert.ok(stretching.archivedAt);

	// New day (no value recorded for stretching): should be hidden
	const newDayGroups = getVisibleGroupsForDay(cat, {});
	const newDayIds = newDayGroups.flatMap((g) => g.habits.map((h) => h.id));
	assert.equal(newDayIds.includes('stretching'), false);

	// Past day (had stretching: true): must still be visible so history is never lost
	const pastDayGroups = getVisibleGroupsForDay(cat, { stretching: true });
	const pastDayIds = pastDayGroups.flatMap((g) => g.habits.map((h) => h.id));
	assert.equal(pastDayIds.includes('stretching'), true);

	// Progress only counts active habits
	const progress = computeDayProgress(cat, { wake_up: true, stretching: true });
	const activeCount = cat.habits.filter((h) => h.active).length;
	assert.equal(progress.total, activeCount);
	assert.equal(progress.done, 1);
});

test('CRUD helpers add, edit, reorder, and add options without mutating habit IDs', () => {
	let cat = normalizeCatalog(DEFAULT_CATALOG);
	const initialCount = cat.habits.length;

	cat = addHabit(cat, {
		name: 'Meditation',
		groupId: 'goals',
		icon: '🧘',
		type: 'select',
		options: ['10 min', '20 min']
	});
	assert.equal(cat.habits.length, initialCount + 1);
	const med = cat.habits.find((h) => h.name === 'Meditation');
	assert.ok(med);
	assert.equal(med.type, 'select');
	assert.equal(med.options.length, 2);

	const { catalog: cat2, option } = addOptionToHabit(cat, med.id, '30 min');
	assert.ok(option);
	assert.equal(cat2.habits.find((h) => h.id === med.id).options.length, 3);

	const cat3 = updateHabit(cat2, med.id, {
		name: 'Daily Meditation',
		options: cat2.habits.find((h) => h.id === med.id).options.map((o, idx) =>
			idx === 0 ? { ...o, label: 'Morning 10m' } : o
		)
	});
	const updatedMed = cat3.habits.find((h) => h.id === med.id);
	assert.equal(updatedMed.name, 'Daily Meditation');
	assert.equal(updatedMed.id, med.id);
	assert.equal(updatedMed.options[0].id, med.options[0].id);
	assert.equal(updatedMed.options[0].label, 'Morning 10m');

	const cat4 = reorderHabitInGroup(cat3, med.id, -1);
	const goalHabits = cat4.habits.filter((h) => h.groupId === 'goals').sort((a, b) => a.order - b.order);
	assert.equal(goalHabits[goalHabits.length - 2].id, med.id);

	let cat5 = addGroup(cat4, { name: 'health', icon: '💪' });
	const healthGroup = cat5.groups.find((g) => g.name === 'health');
	assert.ok(healthGroup);
	cat5 = updateGroup(cat5, healthGroup.id, { name: 'wellness' });
	assert.equal(cat5.groups.find((g) => g.id === healthGroup.id).name, 'wellness');
});

test('hasRecordedValue evaluates all 5 habit types accurately', () => {
	assert.equal(hasRecordedValue({ type: 'checkbox' }, true), true);
	assert.equal(hasRecordedValue({ type: 'checkbox' }, false), false);
	assert.equal(hasRecordedValue({ type: 'number' }, 5), true);
	assert.equal(hasRecordedValue({ type: 'number' }, 0), false);
	assert.equal(hasRecordedValue({ type: 'select' }, 'bus'), true);
	assert.equal(hasRecordedValue({ type: 'select' }, ''), false);
	assert.equal(hasRecordedValue({ type: 'multiselect' }, ['gym']), true);
	assert.equal(hasRecordedValue({ type: 'multiselect' }, []), false);
	assert.equal(hasRecordedValue({ type: 'text' }, 'note'), true);
	assert.equal(hasRecordedValue({ type: 'text' }, '   '), false);
});

test('activities periods and shared tags preserve IDs on rename and history on deactivation', () => {
	let cat = normalizeCatalog(DEFAULT_CATALOG);
	cat = addActivityPeriod(cat, { name: 'Late night', icon: '🌙' });
	const late = cat.activities.periods.find((p) => p.name === 'Late night');
	assert.ok(late);

	cat = updateActivityPeriod(cat, late.id, { name: 'Before sleep' });
	assert.equal(cat.activities.periods.find((p) => p.id === late.id).name, 'Before sleep');

	cat = setActivityPeriodActive(cat, late.id, false);
	// Hidden on empty day, visible on past day with logged activities
	assert.equal(getVisiblePeriodsForDay(cat, {}).some((p) => p.id === late.id), false);
	assert.equal(getVisiblePeriodsForDay(cat, { [late.id]: ['reading'] }).some((p) => p.id === late.id), true);

	const { catalog: cat2, tag } = addActivityTag(cat, 'Gaming', 'pink');
	assert.ok(tag);
	const cat3 = updateActivityTag(cat2, tag.id, { label: 'Video Games' });
	assert.equal(cat3.activities.tags.find((t) => t.id === tag.id).label, 'Video Games');

	const prog = computeActivitiesProgress(cat3, { morning: ['coding'], night: [tag.id] });
	assert.equal(prog.filled, 2);
	assert.equal(prog.total, 4);

	const cat4 = setActivitiesShowMemory(cat3, false);
	assert.equal(cat4.activities.showMemory, false);

	const cat5 = reorderGroup(cat4, 'tasks', -1);
	assert.equal(cat5.groups[0].id, 'tasks');
	assert.equal(cat5.groups[1].id, 'goals');
});

test('permanent deletion removes habits, periods, and tags from the catalog', () => {
	let cat = normalizeCatalog(DEFAULT_CATALOG);
	const initialHabitCount = cat.habits.length;
	cat = setHabitActive(cat, 'stretching', false);
	cat = deleteHabit(cat, 'stretching');
	assert.equal(cat.habits.length, initialHabitCount - 1);
	assert.equal(cat.habits.some((h) => h.id === 'stretching'), false);
	// Deleted habit is also omitted from past days
	const pastDayIds = getVisibleGroupsForDay(cat, { stretching: true }).flatMap((g) => g.habits.map((h) => h.id));
	assert.equal(pastDayIds.includes('stretching'), false);

	const initialPeriodCount = cat.activities.periods.length;
	cat = setActivityPeriodActive(cat, 'night', false);
	cat = deleteActivityPeriod(cat, 'night');
	assert.equal(cat.activities.periods.length, initialPeriodCount - 1);
	assert.equal(cat.activities.periods.some((p) => p.id === 'night'), false);

	const initialTagCount = cat.activities.tags.length;
	cat = updateActivityTag(cat, 'rest', { active: false });
	cat = deleteActivityTag(cat, 'rest');
	assert.equal(cat.activities.tags.length, initialTagCount - 1);
	assert.equal(cat.activities.tags.some((t) => t.id === 'rest'), false);

	// Deleting a group reassigns its habits to the remaining group, and never deletes the last group
	cat = deleteGroup(cat, 'tasks');
	assert.equal(cat.groups.length, 1);
	assert.equal(cat.groups[0].id, 'goals');
	assert.equal(cat.habits.every((h) => h.groupId === 'goals'), true);
	const afterAttemptLast = deleteGroup(cat, 'goals');
	assert.equal(afterAttemptLast.groups.length, 1);
});

test('analytics extracts dates, computes streaks, period stats, and activities breakdown', () => {
	assert.equal(extractIsoDateFromRecord({ guid: '20261220' }), '2026-12-20');
	assert.equal(extractIsoDateFromRecord({ guid: 'abc', getName: () => '2026-12-19' }), '2026-12-19');

	const cat = normalizeCatalog(DEFAULT_CATALOG);
	const wakeHabit = cat.habits.find((h) => h.id === 'wake_up');
	const pagesHabit = cat.habits.find((h) => h.id === 'pages_read');
	assert.equal(pagesHabit.target, 20);
	assert.equal(pagesHabit.unit, 'pages');

	const entries = {
		'2026-12-18': { values: { wake_up: true, pages_read: 15 }, activities: { morning: ['coding'] }, memory: 'Started' },
		'2026-12-19': { values: { wake_up: true, pages_read: 25 }, activities: { morning: ['coding', 'reading'] }, memory: 'Shipped' },
		'2026-12-20': { values: { wake_up: true, pages_read: 20 }, activities: { night: ['reading'] }, memory: '' }
	};

	const streak = computeHabitStreak(wakeHabit, entries, '2026-12-20');
	assert.equal(streak.current, 3);
	assert.equal(streak.best, 3);

	const week = buildPeriodDates('week', '2026-12-20');
	assert.equal(week.dates.length, 7);
	const stats = computeHabitStats(pagesHabit, entries, week.dates, '2026-12-20');
	assert.equal(stats.completedDays, 2);
	assert.equal(stats.totalValue, 60);
	assert.equal(stats.targetHits, 2);

	const act = computeActivitiesBreakdown(cat, entries, week.dates);
	assert.equal(act.tags[0].count, 2);
	assert.equal(act.memories.length, 2);
	assert.equal(act.memories[0].iso, '2026-12-19');
});

test('daysOfWeek hides rest-day habits and preserves streaks across unscheduled weekends', () => {
	let cat = normalizeCatalog(DEFAULT_CATALOG);
	// Schedule "wake_up" on Mon-Fri only (1..5)
	cat = updateHabit(cat, 'wake_up', { daysOfWeek: [1, 2, 3, 4, 5] });
	const wakeHabit = cat.habits.find((h) => h.id === 'wake_up');
	assert.equal(formatScheduleLabel(wakeHabit.daysOfWeek), 'Mon–Fri');
	assert.equal(formatScheduleLabel([0, 1, 2, 3, 4, 5, 6]), 'All week');
	assert.equal(formatScheduleLabel([1, 2, 3, 5, 6]), 'Mon–Wed, Fri–Sat');
	assert.equal(formatScheduleLabel([1, 3, 5]), 'Mon, Wed, Fri');
	assert.equal(formatScheduleLabel([5, 6, 0]), 'Fri–Sun');

	// 2026-12-18 = Fri, 2026-12-19 = Sat, 2026-12-20 = Sun, 2026-12-21 = Mon
	assert.equal(isHabitScheduledForDate(wakeHabit, '2026-12-18'), true);
	assert.equal(isHabitScheduledForDate(wakeHabit, '2026-12-19'), false);
	assert.equal(isHabitScheduledForDate(wakeHabit, '2026-12-20'), false);
	assert.equal(isHabitScheduledForDate(wakeHabit, '2026-12-21'), true);

	// Hidden on Saturday when empty, visible if user logged a bonus check
	const satEmpty = getVisibleGroupsForDay(cat, {}, '2026-12-19').flatMap((g) => g.habits.map((h) => h.id));
	assert.equal(satEmpty.includes('wake_up'), false);
	const satBonus = getVisibleGroupsForDay(cat, { wake_up: true }, '2026-12-19').flatMap((g) => g.habits.map((h) => h.id));
	assert.equal(satBonus.includes('wake_up'), true);

	// Streak across Thu + Fri, skipping Sat + Sun, continuing on Mon
	const entries = {
		'2026-12-17': { values: { wake_up: true } }, // Thu
		'2026-12-18': { values: { wake_up: true } }, // Fri
		// Sat 19 & Sun 20 intentionally empty (rest days)
		'2026-12-21': { values: { wake_up: true } }  // Mon
	};
	const streakOnMon = computeHabitStreak(wakeHabit, entries, '2026-12-21');
	assert.equal(streakOnMon.current, 3);
	assert.equal(streakOnMon.best, 3);

	// Numeric goal completion check
	const pagesHabit = cat.habits.find((h) => h.id === 'pages_read');
	assert.equal(isHabitCompleted(pagesHabit, 10), false);
	assert.equal(isHabitCompleted(pagesHabit, 20), true);

	// Quit / Limit habit elapsed formatting & reset
	const startIso = '2026-12-01T10:00:00.000Z';
	cat = addHabit(cat, { name: 'Limit Caffeine', groupId: 'goals', type: 'quit', quitStartedAt: startIso, target: 30 });
	const quitHabit = cat.habits.find((h) => h.name === 'Limit Caffeine');
	assert.equal(quitHabit.type, 'quit');
	assert.equal(quitHabit.quitStartedAt, '2026-12-01');
	const nowMs = Date.parse('2026-12-16T12:15:33.000Z');
	const elapsed = formatQuitElapsed(quitHabit.quitStartedAt, quitHabit.target, nowMs);
	assert.equal(elapsed.days, 15);
	assert.equal(elapsed.line1, '15d, 12h');
	assert.equal(elapsed.line2, '15m, 33s');
	assert.equal(elapsed.pct, 52);

	const exactElapsed = formatQuitElapsed(startIso, 30, nowMs);
	assert.equal(exactElapsed.line1, '15d, 2h');
	assert.equal(exactElapsed.pct, 50);

	const resetCat = resetQuitHabit(cat, quitHabit.id, '2026-12-20T00:00:00.000Z');
	assert.equal(resetCat.habits.find((h) => h.id === quitHabit.id).quitStartedAt, '2026-12-20');
});

test('period colors & legacy ti-list-check icon migration', () => {
	let cat = normalizeCatalog({
		groups: [{ id: 'tasks', name: 'tasks', icon: 'ti-list-check', order: 0 }],
		habits: [],
		activities: {
			periods: [
				{ id: 'morning', name: 'Morning', icon: 'ti-sunrise', active: true, order: 0 },
				{ id: 'custom', name: 'Custom', icon: 'ti-clock', active: true, order: 1 }
			],
			tags: []
		}
	});
	assert.equal(cat.groups[0].icon, 'ti-checkbox');
	assert.equal(cat.activities.periods[0].color, 'orange');
	assert.ok(cat.activities.periods[1].color);

	cat = addActivityPeriod(cat, { name: 'Late night', icon: 'ti-moon', color: 'purple' });
	const added = cat.activities.periods.find((p) => p.name === 'Late night');
	assert.equal(added.color, 'purple');

	cat = updateActivityPeriod(cat, added.id, { color: 'cyan' });
	assert.equal(cat.activities.periods.find((p) => p.id === added.id).color, 'cyan');
});

test('exportReportAsCsv and exportReportAsJson format habits, activities, and memories safely', () => {
	const cat = normalizeCatalog(null);
	const entries = {
		'2026-12-20': {
			values: { pages_read: 25, wake_up: true, exercise: ['gym', 'run'] },
			activities: { morning: ['reading', 'coding'] },
			memory: 'Great day, "productive"!'
		}
	};

	const csv = exportReportAsCsv(cat, entries, ['2026-12-20']);
	const lines = csv.split('\n');
	assert.equal(lines.length, 2);
	assert.ok(lines[0].startsWith('Date,Pages Read,'));
	assert.ok(lines[1].includes('2026-12-20,25,'));
	assert.ok(lines[1].includes('Gym; Run'));
	assert.ok(lines[1].includes('Reading; Coding'));
	assert.ok(lines[1].includes('"Great day, ""productive""!"'));

	const json = JSON.parse(exportReportAsJson(cat, entries, ['2026-12-20'], 'Dec 2026'));
	assert.equal(json.period, 'Dec 2026');
	assert.equal(json.days['2026-12-20'].values.pages_read, 25);
});

test('drag-and-drop move helpers reorder habits, groups, and periods cleanly', () => {
	let cat = normalizeCatalog(null);
	// Move first habit in goals (pages_read) to index 2
	cat = moveHabitInGroup(cat, 'goals', 0, 2);
	const goalIds = cat.habits.filter((h) => h.groupId === 'goals').sort((a, b) => a.order - b.order).map((h) => h.id);
	assert.deepEqual(goalIds, ['stretching', 'exercise', 'pages_read']);

	// Move group 0 (goals) to index 1
	cat = moveGroup(cat, 0, 1);
	assert.deepEqual(cat.groups.map((g) => g.id), ['tasks', 'goals']);

	// Move last period (night) to index 0
	cat = moveActivityPeriod(cat, 3, 0);
	const orderedPeriods = [...cat.activities.periods].sort((a, b) => a.order - b.order).map((p) => p.id);
	assert.equal(orderedPeriods[0], 'night');
});

test('computeOptionBreakdown aggregates select and multiselect habits by option with shares', () => {
	let cat = normalizeCatalog(null);
	cat = addHabit(cat, {
		name: 'Go to Work',
		groupId: 'tasks',
		type: 'select',
		options: [
			{ id: 'bus', label: 'Bus', color: 'blue', icon: 'ti-bus' },
			{ id: 'bike', label: 'Bike', color: 'green', icon: 'ti-bike' }
		]
	});
	const workHabit = cat.habits.find((h) => h.id === 'go_to_work');
	const exHabit = cat.habits.find((h) => h.id === 'exercise');

	const entries = {
		'2026-12-01': { values: { go_to_work: 'bus', exercise: ['walk', 'gym'] } },
		'2026-12-02': { values: { go_to_work: 'bus', exercise: ['walk'] } },
		'2026-12-03': { values: { go_to_work: 'bike', exercise: ['run', 'walk'] } }
	};
	const dates = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'];

	const workStats = computeHabitStats(workHabit, entries, dates, '2026-12-04');
	assert.equal(workStats.optionBreakdown.totalSelections, 3);
	assert.deepEqual(
		workStats.optionBreakdown.items.map((i) => ({ id: i.id, count: i.count, pct: i.pct })),
		[
			{ id: 'bus', count: 2, pct: 67 },
			{ id: 'bike', count: 1, pct: 33 }
		]
	);

	const exBreakdown = computeOptionBreakdown(exHabit, entries, dates);
	assert.equal(exBreakdown.totalSelections, 5);
	assert.equal(exBreakdown.items[0].id, 'walk');
	assert.equal(exBreakdown.items[0].count, 3);
	assert.equal(exBreakdown.items[0].pct, 60);
});

test('computeNumericLineChartData computes scaled coordinates and excludes future days from polyline', () => {
	const cat = normalizeCatalog(null);
	const pagesHabit = cat.habits.find((h) => h.id === 'pages_read');
	const entries = {
		'2026-12-01': { values: { pages_read: 10 } },
		'2026-12-02': { values: { pages_read: 30 } },
		'2026-12-03': { values: { pages_read: 0 } }
	};
	const dates = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'];
	const stats = computeHabitStats(pagesHabit, entries, dates, '2026-12-03');
	const chart = computeNumericLineChartData(stats.series, stats.target, { width: 120, height: 80, padX: 10, padTop: 10, padBottom: 10 });

	assert.equal(chart.maxY, 30);
	assert.equal(chart.points.length, 4);
	assert.equal(chart.elapsedPoints.length, 3);
	assert.equal(chart.points[3].isFuture, true);
	// Day 2 has max value (30), so y should equal padTop (10)
	assert.equal(chart.points[1].y, 10);
	// Day 3 has 0, so y should equal baselineY (70)
	assert.equal(chart.points[2].y, 70);
	assert.ok(chart.targetY > 10 && chart.targetY < 70);
	assert.equal(chart.polylinePoints.split(' ').length, 3);
});

test('preferredOptionIds counts select/multiselect completion and streaks only for preferred options', () => {
	let cat = normalizeCatalog(null);
	cat = addHabit(cat, {
		name: 'Go to Work',
		groupId: 'tasks',
		type: 'select',
		options: [
			{ id: 'bus', label: 'Bus', color: 'blue', icon: 'ti-bus' },
			{ id: 'moto', label: 'Moto Taxi', color: 'orange', icon: 'ti-car' }
		],
		preferredOptionIds: ['bus']
	});
	const work = cat.habits.find((h) => h.id === 'go_to_work');
	assert.deepEqual(work.preferredOptionIds, ['bus']);

	// Recorded value exists for both, but only 'bus' counts as completed
	assert.equal(hasRecordedValue(work, 'moto'), true);
	assert.equal(isHabitCompleted(work, 'moto'), false);
	assert.equal(isHabitCompleted(work, 'bus'), true);

	const entries = {
		'2026-12-19': { values: { go_to_work: 'bus' } },
		'2026-12-20': { values: { go_to_work: 'moto' } },
		'2026-12-21': { values: { go_to_work: 'bus' } }
	};
	const stats = computeHabitStats(work, entries, ['2026-12-19', '2026-12-20', '2026-12-21'], '2026-12-21');
	assert.equal(stats.completedDays, 2);
	assert.equal(stats.currentStreak, 1);
	assert.equal(stats.optionBreakdown.totalSelections, 3);

	// Clearing preferredOptionIds restores default (any selection = completed)
	cat = updateHabit(cat, work.id, { preferredOptionIds: [] });
	const updated = cat.habits.find((h) => h.id === 'go_to_work');
	assert.equal(updated.preferredOptionIds, undefined);
	assert.equal(isHabitCompleted(updated, 'moto'), true);
});

test('offPeriods pause scheduled habits, preserve streaks, and extraHabits override on extraordinary days', () => {
	let cat = normalizeCatalog(null);
	cat = addHabit(cat, { name: 'Commute', groupId: 'tasks', type: 'checkbox', daysOfWeek: [1, 2, 3, 4, 5] });
	const commute = cat.habits.find((h) => h.id === 'commute');
	const stretch = cat.habits.find((h) => h.id === 'stretching');

	// Add a vacation for 'commute' only (2026-12-22 .. 2026-12-24)
	cat = addOffPeriod(cat, {
		name: 'Holiday Break',
		startDate: '2026-12-24',
		endDate: '2026-12-22', // intentionally reversed to verify normalization
		scope: 'selected',
		habitIds: [commute.id]
	});
	assert.equal(cat.offPeriods.length, 1);
	assert.equal(cat.offPeriods[0].startDate, '2026-12-22');
	assert.equal(cat.offPeriods[0].endDate, '2026-12-24');

	// On 2026-12-23 (Wednesday, during vacation), commute is paused; stretch is still scheduled
	assert.equal(isHabitScheduledForDate(commute, '2026-12-23', cat), false);
	assert.equal(isHabitScheduledForDate(stretch, '2026-12-23', cat), true);

	const visibleNormal = getVisibleGroupsForDay(cat, {}, '2026-12-23');
	assert.equal(visibleNormal.some((g) => g.habits.some((h) => h.id === commute.id)), false);
	const unscheduled = getUnscheduledActiveHabitsForDay(cat, {}, '2026-12-23');
	assert.equal(unscheduled.some((h) => h.id === commute.id), true);

	// Extraordinary day override: enabling commute in extraHabits makes it scheduled & visible
	assert.equal(isHabitScheduledForDate(commute, '2026-12-23', cat, { extraHabits: [commute.id] }), true);
	const visibleExtra = getVisibleGroupsForDay(cat, {}, '2026-12-23', [commute.id]);
	assert.equal(visibleExtra.some((g) => g.habits.some((h) => h.id === commute.id)), true);

	// Daily entry round-trips extraHabits cleanly
	const raw = serializeDailyEntry({ values: {}, activities: {}, memory: '', extraHabits: [commute.id] });
	const parsed = parseDailyEntry(raw);
	assert.deepEqual(parsed.extraHabits, [commute.id]);
	assert.equal(serializeDailyEntry({ values: {}, activities: {}, memory: '', extraHabits: [] }), '');

	// Streak is preserved across the vacation (2026-12-21 Mon done, 22..24 vacation, 2026-12-25 Fri done)
	const entries = {
		'2026-12-21': { values: { commute: true } },
		'2026-12-25': { values: { commute: true } }
	};
	const stats = computeHabitStats(commute, entries, ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'], '2026-12-25', cat);
	assert.equal(stats.completedDays, 2);
	assert.equal(stats.elapsedDays, 2);
	assert.equal(stats.rate, 100);
	assert.equal(stats.currentStreak, 2);

	// Update to 'all' scope & delete
	cat = updateOffPeriod(cat, cat.offPeriods[0].id, { scope: 'all' });
	assert.equal(isHabitScheduledForDate(stretch, '2026-12-23', cat), false);
	cat = deleteOffPeriod(cat, cat.offPeriods[0].id);
	assert.equal(cat.offPeriods.length, 0);
	assert.equal(isHabitScheduledForDate(stretch, '2026-12-23', cat), true);
});

test('createTrackerSession keeps historyByDate, live streaks, and extraHabits synchronized', async () => {
	let cat = normalizeCatalog(null);
	cat = addHabit(cat, { name: 'Commute', groupId: 'tasks', type: 'checkbox', daysOfWeek: [1, 2, 3, 4, 5] });
	const store = new Map([
		['2026-12-19', { v: 1, values: {}, activities: {}, memory: '', extraHabits: [] }],
		['2026-12-21', { v: 1, values: {}, activities: {}, memory: '', extraHabits: [] }]
	]);
	const historyByDate = {};
	const streaksByHabitId = {};
	let progressUpdates = 0;

	const session = createTrackerSession({
		initialRecord: { guid: 'rec-21' },
		initialDayIso: '2026-12-21',
		getCatalog: () => cat,
		historyByDate,
		streaksByHabitId,
		todayIso: () => '2026-12-21',
		readEntry: (rec) => {
			const iso = rec.guid === 'rec-19' ? '2026-12-19' : '2026-12-21';
			return structuredClone(store.get(iso));
		},
		writeEntry: (rec, entry) => {
			const iso = rec.guid === 'rec-19' ? '2026-12-19' : '2026-12-21';
			store.set(iso, structuredClone(entry));
		},
		resolveRecordByIso: async (iso) => (iso === '2026-12-19' ? { guid: 'rec-19' } : null),
		onProgressChange: () => { progressUpdates++; }
	});

	const res1 = session.setHabitValue('wake_up', true);
	assert.equal(res1.streak, 1);
	assert.equal(historyByDate['2026-12-21'].values.wake_up, true);
	assert.equal(progressUpdates, 1);

	session.setMemory('Great Monday');
	assert.equal(historyByDate['2026-12-21'].memory, 'Great Monday');

	const switched = await session.selectDate('2026-12-19');
	assert.deepEqual(switched, { recordGuid: 'rec-19', dayIso: '2026-12-19' });

	const extra = session.addExtraHabit('commute');
	assert.equal(extra.changed, true);
	assert.deepEqual(historyByDate['2026-12-19'].extraHabits, ['commute']);
});

test('current streak index matches full calculation across missed and extra days', () => {
	const catalog = normalizeCatalog(null);
	const habit = catalog.habits.find((h) => h.id === 'wake_up');
	const entries = {
		'2026-12-17': { values: { wake_up: true } },
		'2026-12-18': { values: { wake_up: true } },
		'2026-12-19': { values: {} },
		'2026-12-20': { values: { wake_up: true } },
		'2026-12-21': { values: { wake_up: true } }
	};
	const index = { dates: new Set(['2026-12-17', '2026-12-18', '2026-12-20', '2026-12-21']), earliestIso: '2026-12-17' };
	assert.equal(computeCurrentHabitStreak(habit, entries, '2026-12-21', catalog, index), computeHabitStreak(habit, entries, '2026-12-21', catalog).current);

	entries['2026-12-19'] = { values: { wake_up: true } };
	index.dates.add('2026-12-19');
	assert.equal(computeCurrentHabitStreak(habit, entries, '2026-12-21', catalog, index), computeHabitStreak(habit, entries, '2026-12-21', catalog).current);
});

test('skippedHabits round-trips, excludes day progress, and preserves streaks', () => {
	const catalog = normalizeCatalog(null);
	const targetHabit = catalog.habits.find((h) => h.type === 'checkbox');
	const raw = serializeDailyEntry({
		v: 1,
		values: { [targetHabit.id]: true },
		skippedHabits: [targetHabit.id]
	});
	const parsed = parseDailyEntry(raw);
	assert.deepEqual(parsed.skippedHabits, [targetHabit.id]);
	assert.equal(isHabitScheduledForDate(targetHabit, '2026-12-20', catalog, parsed), false);

	const progBefore = computeDayProgress(catalog, {}, '2026-12-20', [], []);
	const progSkipped = computeDayProgress(catalog, {}, '2026-12-20', [], [targetHabit.id]);
	assert.equal(progSkipped.total, progBefore.total - 1);

	const entries = {
		'2026-12-19': { values: { [targetHabit.id]: true } },
		'2026-12-20': { values: {}, skippedHabits: [targetHabit.id] },
		'2026-12-21': { values: { [targetHabit.id]: true } }
	};
	assert.equal(computeHabitStreak(targetHabit, entries, '2026-12-21', catalog).current, 2);
});

test('weeklyTarget formats schedule label, tracks weekly progress, and preserves streaks across met weeks', () => {
	let catalog = addHabit(normalizeCatalog(null), {
		name: 'Gym',
		groupId: 'health',
		type: 'checkbox',
		weeklyTarget: 3
	});
	const gym = catalog.habits.find((h) => h.name === 'Gym');
	assert.equal(gym.weeklyTarget, 3);
	assert.equal(formatScheduleLabel(gym.daysOfWeek, gym.weeklyTarget), '3× / week');

	// Week of 2026-12-14 (Mon) to 2026-12-20 (Sun): 3 completions (Mon, Wed, Fri)
	// Current week starting 2026-12-21 (Mon): 1 completion on Mon 2026-12-21
	const entries = {
		'2026-12-14': { values: { [gym.id]: true } },
		'2026-12-16': { values: { [gym.id]: true } },
		'2026-12-18': { values: { [gym.id]: true } },
		'2026-12-21': { values: { [gym.id]: true } }
	};
	assert.deepEqual(computeWeeklyHabitProgress(gym, entries, '2026-12-18'), { done: 3, target: 3 });
	assert.deepEqual(computeWeeklyHabitProgress(gym, entries, '2026-12-21'), { done: 1, target: 3 });
	assert.equal(computeHabitStreak(gym, entries, '2026-12-22', catalog).current, 4);

	// Past week with only 2 completions (< 3) breaks the streak
	delete entries['2026-12-18'];
	assert.equal(computeHabitStreak(gym, entries, '2026-12-22', catalog).current, 1);
});

test('sidebarShortcuts defaults all shortcuts on and toggles individual buttons cleanly', () => {
	let catalog = normalizeCatalog(null);
	for (const item of SIDEBAR_SHORTCUTS) {
		assert.equal(catalog.sidebarShortcuts[item.id], true);
	}
	catalog = setSidebarShortcutEnabled(catalog, 'calendar', false);
	assert.equal(catalog.sidebarShortcuts.calendar, false);
	assert.equal(catalog.sidebarShortcuts.tasks, true);
	const reloaded = normalizeCatalog(catalog);
	assert.equal(reloaded.sidebarShortcuts.calendar, false);
});
