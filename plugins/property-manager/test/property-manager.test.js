import test from 'node:test';
import assert from 'node:assert/strict';

import { enumCodeToName, enumNameToCode, THYMER_ENUM_COLORS } from '../src/colors.js';
import {
	normalizeConfig,
	normalizeGlobalProperty,
	discoverSharedProperties
} from '../src/schema.js';
import {
	applyGlobalPropertyToCollectionConfig,
	buildBatchedSyncPlan,
	deriveFreeFieldId,
	formatSyncSummary,
	inspectCollectionField,
	inspectPropertySyncStatus,
	pullFromCollectionField
} from '../src/sync.js';
import {
	collectAvailablePropertiesForTemplates,
	createTemplateFromCollection,
	createTemplateFromFields,
	planTemplateApply,
	applyTemplateToCollectionConfig
} from '../src/templates.js';
import {
	getOrderableFields,
	reorderCollectionFields
} from '../src/rearrange.js';
import {
	applyDefaultRulesToRecord
} from '../src/defaults.js';

test('colors: bidirectional mapping covers all 15 Thymer ENUM_COLORS', () => {
	assert.equal(THYMER_ENUM_COLORS.length, 15);
	for (const { code, name } of THYMER_ENUM_COLORS) {
		assert.equal(enumCodeToName(code), name);
		assert.equal(enumNameToCode(name), code);
	}
	assert.equal(enumCodeToName(''), 'zinc');
	assert.equal(enumCodeToName(null), 'zinc');
	assert.equal(enumNameToCode('unknown'), '13');
});

test('discoverSharedProperties: groups shared fields, skips builtins, detects drift', () => {
	const collections = [
		{
			guid: 'col_books',
			name: 'Books',
			config: {
				name: 'Books',
				fields: [
					{ id: 'title', label: 'Title', type: 'text', active: true },
					{
						id: 'F_STATUS',
						label: 'Status',
						type: 'choice',
						icon: 'ti-activity',
						many: false,
						active: true,
						choices: [
							{ id: 'c_prog', label: 'In Progress', color: '1', icon: '', active: true },
							{ id: 'c_done', label: 'Finished', color: '2', icon: '', active: true }
						]
					},
					{
						id: 'F_LINK',
						label: 'Link',
						type: 'url',
						icon: 'ti-link',
						many: false,
						active: true
					}
				]
			}
		},
		{
			guid: 'col_videos',
			name: 'Videos',
			config: {
				name: 'Videos',
				fields: [
					{
						id: 'F_STATUS',
						label: 'Status',
						type: 'choice',
						icon: 'ti-activity',
						many: false,
						active: true,
						choices: [
							{ id: 'c_prog', label: 'In Progress', color: '1', icon: '', active: true },
							{ id: 'c_done', label: 'Finished', color: '2', icon: '', active: true },
							{ id: 'c_drop', label: 'Dropped', color: '0', icon: '', active: true }
						]
					},
					{
						id: 'F_LINK',
						label: 'Link',
						type: 'url',
						icon: 'ti-link',
						many: false,
						active: true
					}
				]
			}
		}
	];

	const discovered = discoverSharedProperties(collections, []);
	// Title is builtin and skipped; sorted alphabetically (Link before Status)
	assert.equal(discovered.length, 2);
	assert.equal(discovered[0].label, 'Link');
	assert.equal(discovered[0].hasDrift, false);

	assert.equal(discovered[1].label, 'Status');
	assert.equal(discovered[1].collections.length, 2);
	assert.equal(discovered[1].hasDrift, true);
	// Merged property includes all 3 choices without duplicates
	assert.deepEqual(
		discovered[1].mergedProperty.choices.map((c) => c.label),
		['In Progress', 'Finished', 'Dropped']
	);
});

test('applyGlobalPropertyToCollectionConfig: preserves local IDs, updates labels/order, archives removed, updates view queries', () => {
	const originalConfig = {
		name: 'Videos',
		fields: [
			{
				id: 'F_STATUS',
				label: 'Status',
				type: 'choice',
				icon: 'ti-activity',
				many: false,
				active: true,
				choices: [
					{ id: 'c_ongoing', label: 'On Going', color: '1', icon: '', active: true },
					{ id: 'local_custom_id', label: 'Planned', color: '3', icon: '', active: true },
					{ id: 'c_legacy', label: 'Old Option', color: '0', icon: '', active: true }
				]
			}
		],
		views: [
			{
				id: 'v1',
				label: 'Active',
				query: '@Videos.Status = "On Going" OR @Videos.Status = "Planned"'
			}
		]
	};

	const globalProp = normalizeGlobalProperty({
		id: 'gp_status',
		fieldId: 'F_STATUS',
		label: 'Status',
		type: 'choice',
		icon: 'ti-activity',
		many: false,
		collections: ['col_videos'],
		choices: [
			// Reordered: Planned first (with different global id, matched by label!)
			{ id: 'global_planned_id', label: 'Planned', color: '4', icon: 'ti-clock', active: true },
			// Renamed: On Going -> In Progress (matched by id!)
			{ id: 'c_ongoing', label: 'In Progress', color: '1', icon: 'ti-flame', active: true },
			// Brand new choice
			{ id: 'c_finished', label: 'Finished', color: '2', icon: 'ti-check', active: true }
		],
		updateViewQueries: true
	});

	const snapshot = JSON.stringify(originalConfig);
	const res = applyGlobalPropertyToCollectionConfig(originalConfig, globalProp);

	// Original config is never mutated
	assert.equal(JSON.stringify(originalConfig), snapshot);
	assert.equal(res.changed, true);
	assert.equal(res.status, 'out_of_sync');

	const syncedField = res.config.fields[0];
	assert.deepEqual(
		syncedField.choices.map((c) => ({ id: c.id, label: c.label, active: c.active })),
		[
			// Local ID preserved for Planned!
			{ id: 'local_custom_id', label: 'Planned', active: true },
			// ID preserved and label renamed for In Progress!
			{ id: 'c_ongoing', label: 'In Progress', active: true },
			// New option added
			{ id: 'c_finished', label: 'Finished', active: true },
			// Unmatched local option archived (active: false), never hard-deleted!
			{ id: 'c_legacy', label: 'Old Option', active: false }
		]
	);

	// View query updated automatically
	assert.equal(
		res.config.views[0].query,
		'@Videos.Status = "In Progress" OR @Videos.Status = "Planned"'
	);
	assert.equal(res.summary.viewsUpdated, 1);

	// Re-applying produces changed: false, status: 'synced', and returns same config reference (zero-clone fast path)
	const secondPass = applyGlobalPropertyToCollectionConfig(res.config, globalProp);
	assert.equal(secondPass.changed, false);
	assert.equal(secondPass.status, 'synced');
	assert.equal(secondPass.config, res.config);

	const inspected = inspectCollectionField(res.config, globalProp);
	assert.equal(inspected.changed, false);
	assert.equal(inspected.status, 'synced');
});

test('applyGlobalPropertyToCollectionConfig: adds missing field when linked to a new collection', () => {
	const emptyCol = { name: 'Notes', fields: [] };
	const prop = normalizeGlobalProperty({
		fieldId: 'F_PRIORITY',
		label: 'Priority',
		type: 'choice',
		icon: 'ti-flag',
		many: false,
		choices: [
			{ id: 'c_hi', label: 'High', color: 'red', icon: '', active: true }
		]
	});

	const res = applyGlobalPropertyToCollectionConfig(emptyCol, prop, { addIfMissing: true });
	assert.equal(res.changed, true);
	assert.equal(res.status, 'missing_field');
	assert.equal(res.summary.addedField, true);
	assert.equal(res.config.fields.length, 1);
	assert.equal(res.config.fields[0].id, 'F_PRIORITY');
	assert.equal(res.config.fields[0].choices[0].color, '0'); // red -> "0"
});

test('buildBatchedSyncPlan: batches multiple global properties into one save per collection', () => {
	const collections = [
		{
			guid: 'col_a',
			name: 'Books',
			config: { name: 'Books', fields: [] }
		},
		{
			guid: 'col_b',
			name: 'Videos',
			config: { name: 'Videos', fields: [] }
		}
	];

	const cfg = normalizeConfig({
		properties: [
			{
				id: 'gp_1',
				fieldId: 'F_STATUS',
				label: 'Status',
				type: 'choice',
				collections: ['col_a', 'col_b'],
				choices: [{ id: 'c1', label: 'Done', color: '2', active: true }]
			},
			{
				id: 'gp_2',
				fieldId: 'F_RATING',
				label: 'Rating',
				type: 'choice',
				collections: ['col_a'],
				choices: [{ id: 'r1', label: '5 Stars', color: '14', active: true }]
			}
		]
	});

	const plan = buildBatchedSyncPlan(collections, cfg.properties);
	assert.equal(plan.length, 2);

	const colA = plan.find((p) => p.guid === 'col_a');
	assert.deepEqual(colA.appliedProps, ['Status', 'Rating']);
	assert.equal(colA.nextConfig.fields.length, 2);

	const colB = plan.find((p) => p.guid === 'col_b');
	assert.deepEqual(colB.appliedProps, ['Status']);
	assert.equal(colB.nextConfig.fields.length, 1);

	const statusMap = inspectPropertySyncStatus(collections, cfg.properties[0]);
	assert.equal(statusMap.get('col_a').status, 'missing_field');
});

test('archived field collision guard: never resurrects deleted field and derives a free fieldId', () => {
	const colWithArchived = {
		name: 'ArchiveTest',
		fields: [
			{
				id: 'F_STATUS',
				label: 'Deleted (Old Status)',
				type: 'choice',
				active: false,
				choices: [{ id: 'old1', label: 'Legacy', color: '0', active: true }]
			}
		]
	};

	const prop = normalizeGlobalProperty({
		fieldId: 'F_STATUS',
		label: 'Status',
		type: 'choice',
		choices: [{ id: 'c1', label: 'Active', color: '2', active: true }]
	});

	const res = applyGlobalPropertyToCollectionConfig(colWithArchived, prop);
	assert.equal(res.changed, true);
	assert.equal(res.status, 'missing_field');
	assert.equal(res.config.fields.length, 2);
	assert.equal(res.config.fields[0].active, false);
	assert.notEqual(res.config.fields[1].id, 'F_STATUS');
	assert.equal(res.config.fields[1].label, 'Status');

	assert.equal(deriveFreeFieldId('F_STATUS', new Set(['F_STATUS'])), 'F_STATU0');
});

test('formatSyncSummary and pullFromCollectionField work cleanly', () => {
	assert.equal(
		formatSyncSummary({ addedField: true, choicesAdded: 3 }),
		'Add field (3 options)'
	);
	assert.equal(
		formatSyncSummary({
			addedField: false,
			updatedField: true,
			choicesAdded: 1,
			choicesUpdated: 2,
			choicesArchived: 1,
			viewsUpdated: 1
		}),
		'+1 option · 2 updated · 1 archived · 1 view'
	);

	const prop = normalizeGlobalProperty({
		fieldId: 'F_STATUS',
		label: 'Status',
		type: 'choice',
		choices: [
			{ id: 'c1', label: 'Open', color: '4', active: true },
			{ id: 'c_arch', label: 'Old', color: '0', active: false }
		]
	});

	const sourceCol = {
		name: 'Books',
		fields: [
			{
				id: 'F_STATUS',
				label: 'Status',
				type: 'choice',
				icon: 'ti-star',
				many: false,
				active: true,
				choices: [
					{ id: 'c1', label: 'Open', color: '4', icon: '', active: true },
					{ id: 'c2', label: 'Reading', color: '1', icon: 'ti-book', active: true }
				]
			}
		]
	};

	const pulled = pullFromCollectionField(prop, sourceCol);
	assert.equal(pulled.found, true);
	assert.equal(pulled.nextProp.icon, 'ti-star');
	assert.deepEqual(
		pulled.nextProp.choices.map((c) => ({ id: c.id, label: c.label, active: c.active })),
		[
			{ id: 'c1', label: 'Open', active: true },
			{ id: 'c2', label: 'Reading', active: true },
			{ id: 'c_arch', label: 'Old', active: false }
		]
	);
});

test('templates: captures user fields, skips existing labels, and re-ids archived collisions', () => {
	const srcCol = {
		name: 'Books',
		icon: 'ti-books',
		fields: [
			{ id: 'title', label: 'Title', type: 'text', active: true },
			{ id: 'F_STATUS', label: 'Status', type: 'choice', active: true, choices: [{ id: 'c1', label: 'Done', color: '2', active: true }] },
			{ id: 'F_RATING', label: 'Rating', type: 'choice', active: true, choices: [{ id: 'r1', label: '5', color: '14', active: true }] },
			{ id: 'F_OLD', label: 'Deleted', type: 'text', active: false },
			{ id: 'progress', label: 'Progress', type: 'dynamic', active: true }
		]
	};

	const tpl = createTemplateFromCollection('Media Bundle', srcCol);
	assert.equal(tpl.fields.length, 2); // Only Status and Rating (Title/Deleted/Dynamic excluded)

	const targetCol = {
		name: 'Podcasts',
		fields: [
			{ id: 'F_EXISTING', label: 'Status', type: 'choice', active: true, choices: [] },
			{ id: 'F_RATING', label: 'Deleted (Old Rating)', type: 'choice', active: false, choices: [] }
		]
	};

	const plan = planTemplateApply(tpl, targetCol);
	assert.equal(plan.skipped.length, 1);
	assert.equal(plan.skipped[0].label, 'Status');
	assert.equal(plan.toAdd.length, 1);
	assert.equal(plan.reided.length, 1);
	assert.notEqual(plan.toAdd[0].id, 'F_RATING');

	const applied = applyTemplateToCollectionConfig(tpl, targetCol);
	assert.equal(applied.changed, true);
	assert.equal(applied.addedCount, 1);
	assert.equal(applied.config.fields.length, 3);

	// Assembling a template directly from available workspace properties (A-Z, managed preferred)
	const managed = [
		normalizeGlobalProperty({
			fieldId: 'F_STATUS',
			label: 'Status',
			type: 'choice',
			icon: 'ti-activity',
			choices: [{ id: 'c1', label: 'Active', color: '2', active: true }]
		})
	];
	const discovered = [
		{
			collections: [{ guid: 'col1', name: 'Books' }],
			mergedProperty: normalizeGlobalProperty({
				fieldId: 'F_AUTHOR',
				label: 'Author',
				type: 'text',
				icon: 'ti-user'
			})
		},
		{
			collections: [{ guid: 'col1', name: 'Books' }],
			mergedProperty: normalizeGlobalProperty({
				fieldId: 'F_STATUS_DUP',
				label: 'Status',
				type: 'choice',
				icon: 'ti-tag'
			})
		}
	];
	const avail = collectAvailablePropertiesForTemplates(managed, discovered);
	assert.deepEqual(avail.map((a) => a.field.label), ['Author', 'Status']);
	assert.equal(avail[1].isManaged, true); // Managed version wins over duplicate

	const customTpl = createTemplateFromFields('Custom Pack', avail.map((a) => a.field));
	assert.equal(customTpl.name, 'Custom Pack');
	assert.equal(customTpl.fields.length, 2);
});

test('rearrange: reorders user fields while keeping system and archived fields anchored', () => {
	const col = {
		name: 'Books',
		fields: [
			{ id: 'title', label: 'Title', type: 'text', active: true },
			{ id: 'F_A', label: 'A', type: 'text', active: true },
			{ id: 'F_DEL', label: 'Deleted', type: 'text', active: false },
			{ id: 'F_B', label: 'B', type: 'text', active: true },
			{ id: 'F_C', label: 'C', type: 'text', active: true },
			{ id: 'icon', label: 'Icon', type: 'text', active: true }
		]
	};

	const orderable = getOrderableFields(col);
	assert.deepEqual(orderable.map((f) => f.id), ['F_A', 'F_B', 'F_C']);

	const noop = reorderCollectionFields(col, ['F_A', 'F_B', 'F_C']);
	assert.equal(noop.changed, false);

	const moved = reorderCollectionFields(col, ['F_C', 'F_A', 'F_B']);
	assert.equal(moved.changed, true);
	// System 'title' stays at 0, archived 'F_DEL' stays after 1st user field, 'icon' stays at end
	assert.deepEqual(
		moved.config.fields.map((f) => f.id),
		['title', 'F_C', 'F_DEL', 'F_A', 'F_B', 'icon']
	);
});

test('defaults: applies default values without overwriting already populated fields', () => {
	const state = {
		Status: null,
		Rating: '5',
		Pages: null,
		Date: null
	};
	const makeProp = (name) => ({
		choice: () => state[name],
		selectedChoices: () => (state[name] ? [state[name]] : []),
		number: () => state[name],
		datetime: () => state[name],
		text: () => state[name],
		texts: () => (state[name] ? [String(state[name])] : []),
		setChoice: (v) => { state[name] = v; },
		set: (v) => { state[name] = v; }
	});
	const record = {
		prop: (key) => (key in state ? makeProp(key) : null)
	};

	const fakeDateTime = {
		dateOnly: (y, m, d) => ({ value: () => `${y}-${m + 1}-${d}` })
	};

	const defaultsCfg = {
		enabled: true,
		rules: [
			{ id: 'r1', collectionGuid: 'col_books', fieldId: 'f1', fieldLabel: 'Status', fieldType: 'choice', value: 'Not Started', enabled: true },
			{ id: 'r2', collectionGuid: 'col_books', fieldId: 'f2', fieldLabel: 'Rating', fieldType: 'choice', value: '1', enabled: true },
			{ id: 'r3', collectionGuid: 'col_books', fieldId: 'f3', fieldLabel: 'Pages', fieldType: 'number', value: '0', enabled: true },
			{ id: 'r4', collectionGuid: 'col_books', fieldId: 'f4', fieldLabel: 'Date', fieldType: 'datetime', value: 'today', enabled: true }
		]
	};

	const count = applyDefaultRulesToRecord(record, 'col_books', defaultsCfg, {
		DateTimeClass: fakeDateTime,
		now: new Date(2026, 11, 20)
	});

	assert.equal(count, 3); // Rating was already populated so skipped
	assert.equal(state.Status, 'Not Started');
	assert.equal(state.Rating, '5');
	assert.equal(state.Pages, 0);
	assert.equal(state.Date, '2026-12-20');
});
