import test from 'node:test';
import assert from 'node:assert/strict';

import {
	buildThymerUICSS,
	ensureThymerUIStyles,
	escapeHtml,
	openSettingsModal,
	openDialog,
	isTablerIcon,
	isCustomIconToken,
	renderIconHtml,
	createIconButton,
	createButton,
	createSelect,
	createColorPicker,
	createIconPicker,
	createColorIconPicker,
	createDateTimePicker,
	createDateNavigator,
	hasActivePopover,
	createSyncedConfigStore,
	createThymerCustomConfigStore,
	setTooltip
} from '../index.js';

function installMinimalDom() {
	const headChildren = [];
	const bodyChildren = [];
	const docListeners = new Map();

	const makeEl = (tag) => {
		const children = [];
		const listeners = new Map();
		const el = {
			tagName: tag.toUpperCase(),
			id: '',
			className: '',
			textContent: '',
			value: '',
			style: {},
			_innerHTML: '',
			children,
			parentElement: null,
			get innerHTML() { return this._innerHTML; },
			set innerHTML(v) {
				this._innerHTML = String(v);
				if (v === '') children.length = 0;
			},
			setAttribute() {},
			classList: {
				contains(cls) {
					return el.className.split(/\s+/).filter(Boolean).includes(cls);
				},
				add(...classes) {
					const set = new Set(el.className.split(/\s+/).filter(Boolean));
					for (const cls of classes) if (cls) set.add(cls);
					el.className = [...set].join(' ');
				},
				remove(...classes) {
					const drop = new Set(classes);
					el.className = el.className.split(/\s+/).filter((c) => c && !drop.has(c)).join(' ');
				},
				toggle(cls, force) {
					const has = this.contains(cls);
					const next = force === undefined ? !has : Boolean(force);
					if (next) this.add(cls);
					else this.remove(cls);
					return next;
				}
			},
			appendChild(c) {
				if (c && c.isFragment) {
					for (const fc of c.children) this.appendChild(fc);
					return c;
				}
				c.parentElement = this;
				children.push(c);
				return c;
			},
			append(...nodes) {
				for (const n of nodes) this.appendChild(n);
			},
			remove() {
				const arr = this.parentElement?.children;
				if (!arr) return;
				const idx = arr.indexOf(this);
				if (idx !== -1) arr.splice(idx, 1);
				this.parentElement = null;
			},
			addEventListener(type, fn) {
				if (!listeners.has(type)) listeners.set(type, []);
				listeners.get(type).push(fn);
			},
			dispatchEvent(ev) {
				for (const fn of listeners.get(ev.type) || []) fn(ev);
			}
		};
		return el;
	};

	const head = { children: headChildren, appendChild(c) { c.parentElement = head; headChildren.push(c); return c; } };
	const body = { children: bodyChildren, appendChild(c) { c.parentElement = body; bodyChildren.push(c); return c; } };

	globalThis.document = {
		head,
		body,
		createElement: makeEl,
		createDocumentFragment() {
			const children = [];
			return {
				isFragment: true,
				children,
				appendChild(c) { children.push(c); return c; }
			};
		},
		getElementById(id) {
			return headChildren.find((c) => c.id === id) || bodyChildren.find((c) => c.id === id) || null;
		},
		addEventListener(type, fn) {
			if (!docListeners.has(type)) docListeners.set(type, []);
			docListeners.get(type).push(fn);
		},
		removeEventListener(type, fn) {
			const list = docListeners.get(type);
			if (!list) return;
			const idx = list.indexOf(fn);
			if (idx !== -1) list.splice(idx, 1);
		},
		dispatchEvent(ev) {
			for (const fn of [...(docListeners.get(ev.type) || [])]) fn(ev);
		}
	};

	return { headChildren, bodyChildren, docListeners };
}

test('buildThymerUICSS includes 2-column settings shell, ASCII scrollbar, and mobile rules', () => {
	const css = buildThymerUICSS();
	assert.ok(css.includes('.tui-settings-shell'));
	assert.ok(css.includes('.tui-dialog'));
	assert.ok(css.includes('%E2%96%91'));
	assert.ok(css.includes('@media (max-width: 640px)'));
	assert.ok(css.includes('height: 100dvh'));
	assert.ok(css.includes('max-height: 100dvh'));
	assert.ok(css.includes('border-radius: 0'));
});

test('escapeHtml escapes HTML special characters safely', () => {
	assert.equal(escapeHtml('<script>&"test"</script>'), '&lt;script&gt;&amp;"test"&lt;/script&gt;');
});

test('ensureThymerUIStyles deduplicates and updates stale style elements on reload', () => {
	const { headChildren } = installMinimalDom();

	ensureThymerUIStyles();
	assert.equal(headChildren.length, 1);
	const styleEl = headChildren[0];
	assert.equal(styleEl.id, 'thymer-shared-ui-styles-v1');

	// Simulate an outdated cached style from a previous hot reload
	styleEl.textContent = '/* old */';
	ensureThymerUIStyles();
	assert.equal(headChildren.length, 1);
	assert.ok(styleEl.textContent.includes('%E2%96%91'));

	delete globalThis.document;
});

test('openSettingsModal renders pages, filters nav by search, and closes cleanly on Escape', () => {
	const { bodyChildren, docListeners } = installMinimalDom();
	let renderedTabs = [];
	let closedFlag = false;

	const handle = openSettingsModal({
		title: 'Demo Settings',
		navItems: [
			{ id: 'one', group: 'General', label: 'Alpha', keywords: 'first' },
			{ id: 'two', group: 'Advanced', label: 'Beta', keywords: 'second' }
		],
		renderPage: (tabId) => { renderedTabs.push(tabId); },
		onClose: () => { closedFlag = true; }
	});

	assert.equal(bodyChildren.length, 1);
	assert.deepEqual(renderedTabs, ['one']);

	handle.setTab('two');
	assert.deepEqual(renderedTabs, ['one', 'two']);

	// Pressing Escape closes modal and removes document keydown listener
	globalThis.document.dispatchEvent({
		type: 'keydown',
		key: 'Escape',
		preventDefault() {},
		stopPropagation() {}
	});
	assert.equal(closedFlag, true);
	assert.equal(bodyChildren.length, 0);
	assert.equal((docListeners.get('keydown') || []).length, 0);

	delete globalThis.document;
});

test('openDialog mounts dialog and closes cleanly on Escape', () => {
	const { bodyChildren } = installMinimalDom();
	let closedFlag = false;

	openDialog({
		title: 'Quick Prompt',
		renderBody: () => {},
		onClose: () => { closedFlag = true; }
	});

	assert.equal(bodyChildren.length, 1);
	globalThis.document.dispatchEvent({
		type: 'keydown',
		key: 'Escape',
		preventDefault() {},
		stopPropagation() {}
	});
	assert.equal(closedFlag, true);
	assert.equal(bodyChildren.length, 0);

	delete globalThis.document;
});

test('pickers and icon helpers render Tabler icons, emojis, selects, and color swatches', () => {
	installMinimalDom();
	// Add dataset support for minimal DOM elements
	const origCreate = globalThis.document.createElement;
	globalThis.document.createElement = (tag) => {
		const el = origCreate(tag);
		el.dataset = {};
		return el;
	};

	assert.equal(isTablerIcon('ti-pencil'), true);
	assert.equal(isTablerIcon('🎯'), false);
	assert.equal(isCustomIconToken('ti-repeat'), true);
	assert.equal(isCustomIconToken('🔥'), true);
	assert.equal(isCustomIconToken('repea'), false);
	assert.equal(isCustomIconToken(''), false);
	assert.ok(renderIconHtml('ti-trash').includes('class="ti ti-trash"'));
	assert.equal(renderIconHtml('🎯'), '🎯');

	const btn = createIconButton({ icon: 'ti-pencil', title: 'Edit' });
	assert.ok(btn.innerHTML.includes('ti-pencil'));

	const sel = createSelect({
		value: 'number',
		options: [
			{ value: 'checkbox', label: 'Checkbox' },
			{ value: 'number', label: 'Number' }
		]
	});
	assert.equal(sel.getValue(), 'number');
	sel.setValue('checkbox');
	assert.equal(sel.getValue(), 'checkbox');

	const cp = createColorPicker({ value: 'green' });
	assert.equal(cp.getValue(), 'green');
	assert.equal(cp.el.dataset.color, 'green');
	cp.setValue('purple');
	assert.equal(cp.getValue(), 'purple');

	const ip = createIconPicker({ value: 'ti-book' });
	assert.equal(ip.getValue(), 'ti-book');
	ip.setValue('🎯');
	assert.equal(ip.getValue(), '🎯');

	delete globalThis.document;
});

test('Escape closes popovers and onBeforeEscape levels before closing Settings modal', () => {
	installMinimalDom();
	const origCreate = globalThis.document.createElement;
	globalThis.document.createElement = (tag) => {
		const el = origCreate(tag);
		el.dataset = {};
		el.getBoundingClientRect = () => ({ left: 10, top: 10, right: 40, bottom: 34, width: 30, height: 24 });
		el.focus = () => {};
		return el;
	};

	let closed = false;
	let editMode = true;
	let pickerTrigger = null;

	openSettingsModal({
		title: 'Layered Esc',
		navItems: [{ id: 'a', label: 'A' }],
		onBeforeEscape: () => {
			if (editMode) {
				editMode = false;
				return true;
			}
			return false;
		},
		onClose: () => { closed = true; },
		renderPage: (_tab, pane) => {
			const ci = createColorIconPicker({ color: 'blue', icon: 'ti-book' });
			pickerTrigger = ci.el;
			pane.appendChild(ci.el);
		}
	});

	// Open the color+icon popover
	pickerTrigger.dispatchEvent({ type: 'click', preventDefault() {}, stopPropagation() {} });
	assert.equal(hasActivePopover(), true);

	const sendEsc = () => globalThis.document.dispatchEvent({
		type: 'keydown',
		key: 'Escape',
		preventDefault() {},
		stopPropagation() {}
	});

	// 1st Escape: closes only the popover
	sendEsc();
	assert.equal(hasActivePopover(), false);
	assert.equal(editMode, true);
	assert.equal(closed, false);

	// 2nd Escape: cancels editMode via onBeforeEscape
	sendEsc();
	assert.equal(editMode, false);
	assert.equal(closed, false);

	// 3rd Escape: closes the Settings modal
	sendEsc();
	assert.equal(closed, true);

	delete globalThis.document;
});

test('createDateTimePicker renders theme-native popover and updates ISO value cleanly', async () => {
	installMinimalDom();
	const origCreate = globalThis.document.createElement;
	globalThis.document.createElement = (tag) => {
		const el = origCreate(tag);
		el.dataset = {};
		el.getBoundingClientRect = () => ({ left: 10, top: 10, right: 160, bottom: 40, width: 150, height: 30 });
		el.focus = () => {};
		return el;
	};

	const initial = new Date(2026, 5, 15, 9, 30, 0, 0);
	const dt = createDateTimePicker({ value: initial.toISOString(), title: 'Start time' });
	assert.equal(new Date(dt.getValue()).getFullYear(), 2026);
	assert.equal(new Date(dt.getValue()).getHours(), 9);

	const updated = new Date(2026, 6, 20, 14, 45, 0, 0);
	dt.setValue(updated.toISOString());
	assert.equal(new Date(dt.getValue()).getMonth(), 6);
	assert.equal(new Date(dt.getValue()).getMinutes(), 45);

	// Opening popover mounts a floating dialog and Escape dismisses it
	dt.el.dispatchEvent({ type: 'click', preventDefault() {}, stopPropagation() {} });
	assert.equal(hasActivePopover(), true);
	await new Promise((r) => setTimeout(r, 10));
	globalThis.document.dispatchEvent({
		type: 'keydown',
		key: 'Escape',
		preventDefault() {},
		stopPropagation() {}
	});
	assert.equal(hasActivePopover(), false);

	delete globalThis.document;
});

test('openSettingsModal exposes syncFooter for live footer button state updates', () => {
	installMinimalDom();
	let dirty = false;
	const handle = openSettingsModal({
		title: 'Sync Footer Test',
		navItems: [{ id: 'a', label: 'A' }],
		footerActions: [
			{ label: 'Revert', variant: 'ghost', isDisabled: () => !dirty, onClick: () => {} }
		],
		renderPage: () => {}
	});

	assert.equal(typeof handle.syncFooter, 'function');
	dirty = true;
	handle.syncFooter();
	handle.close();

	delete globalThis.document;
});

test('createDateNavigator renders < [label] > calendar controls and fires callbacks', () => {
	installMinimalDom();
	let prevCalls = 0;
	let nextCalls = 0;
	let todayCalls = 0;

	const nav = createDateNavigator({
		value: '2026-12-21',
		label: 'Today',
		isCurrent: false,
		onPrev: () => { prevCalls++; },
		onToday: () => { todayCalls++; },
		onNext: () => { nextCalls++; }
	});

	assert.equal(nav.className, 'tui-date-nav');
	assert.equal(nav.children.length, 4);
	nav.children[0].dispatchEvent({ type: 'click' });
	nav.children[1].dispatchEvent({ type: 'click' });
	nav.children[2].dispatchEvent({ type: 'click' });
	assert.equal(prevCalls, 1);
	assert.equal(todayCalls, 1);
	assert.equal(nextCalls, 1);
	assert.ok(nav.children[3].className.includes('tui-date-nav-picker'));

	delete globalThis.document;
});

test('createSyncedConfigStore guards against stale reloads and defers flush during edit sessions', async () => {
	const mem = new Map();
	const storage = {
		getItem: (k) => (mem.has(k) ? mem.get(k) : null),
		setItem: (k, v) => mem.set(k, v)
	};
	let nowMs = 1000;
	let remote = { count: 1 };
	let remoteSaves = 0;

	const store = createSyncedConfigStore({
		cacheKey: 'test_ws',
		guardMs: 5000,
		storage,
		now: () => nowMs,
		normalize: (raw) => ({ count: typeof raw?.count === 'number' ? raw.count : 0 }),
		loadRemote: () => remote,
		saveRemote: async (next) => {
			remoteSaves++;
			remote = next;
			// Thymer saveConfiguration may resolve without a return value.
		}
	});

	assert.deepEqual(store.load(), { count: 1 });

	// Inside edit session: stage updates memory + cache without flushing remotely
	store.beginEdit();
	store.stage({ count: 42 });
	assert.deepEqual(store.get(), { count: 42 });
	assert.equal(remoteSaves, 0);
	assert.equal(store.isDirty(), true);

	// Reload during edit session is ignored
	remote = { count: 1 };
	assert.deepEqual(store.handleReload(), { count: 42 });

	// Ending edit flushes once
	await store.endEdit();
	assert.equal(remoteSaves, 1);
	assert.deepEqual(remote, { count: 42 });
	assert.equal(store.isDirty(), false);

	// Simulate stale remote right after reload within guardMs (5000ms)
	remote = { count: 1 };
	nowMs = 3000;
	const storeAfterReload = createSyncedConfigStore({
		cacheKey: 'test_ws',
		guardMs: 5000,
		storage,
		now: () => nowMs,
		normalize: (raw) => ({ count: typeof raw?.count === 'number' ? raw.count : 0 }),
		loadRemote: () => remote
	});
	assert.deepEqual(storeAfterReload.load(), { count: 42 });

	// After guardMs expires, remote wins
	nowMs = 10000;
	assert.deepEqual(storeAfterReload.load(), { count: 1 });
});

test('createSyncedConfigStore keeps failed remote saves dirty for a later retry', async () => {
	let saveResult = false;
	const store = createSyncedConfigStore({
		storage: null,
		loadRemote: () => ({ value: 0 }),
		saveRemote: async () => saveResult,
		normalize: (raw) => ({ value: raw?.value ?? 0 })
	});
	store.load();
	store.stage({ value: 1 });
	assert.equal(await store.flush(), false);
	assert.equal(store.isDirty(), true);

	saveResult = true;
	assert.equal(await store.flush(), true);
	assert.equal(store.isDirty(), false);
});

test('createSyncedConfigStore migrates a legacy local mirror without losing its timestamp', () => {
	const mem = new Map([['legacy', JSON.stringify({ count: 9 })]]);
	const storage = {
		getItem: (key) => mem.get(key) ?? null,
		setItem: (key, value) => mem.set(key, value)
	};
	const store = createSyncedConfigStore({
		cacheKey: 'current',
		storage,
		now: () => 2000,
		loadRemote: () => ({ count: 1 }),
		normalize: (raw) => ({ count: raw?.count ?? 0 }),
		readLegacyLocal: (local) => ({ data: JSON.parse(local.getItem('legacy')), savedAt: 1800 })
	});

	assert.deepEqual(store.load(), { count: 9 });
	assert.deepEqual(JSON.parse(mem.get('current')), { savedAt: 1800, data: { count: 9 } });
});

test('createThymerCustomConfigStore migrates legacy config and preserves unrelated custom fields on save', async () => {
	const mem = new Map([['equation', JSON.stringify({ macros: { old: '\\old' }, customValue: 'kept' })]]);
	const storage = {
		getItem: (key) => mem.get(key) ?? null,
		setItem: (key, value) => mem.set(key, value)
	};
	let cfg = { custom: { anotherPlugin: { keep: true }, macros: { remote: '\\remote' } } };
	const pluginApi = {
		getConfiguration: () => cfg,
		saveConfiguration: async (next) => { cfg = next; }
	};
	const plugin = {
		getWorkspaceGuid: () => 'workspace',
		getGuid: () => 'plugin-guid',
		getConfiguration: () => cfg,
		data: { getPluginByGuid: () => pluginApi }
	};
	const normalize = (raw) => ({ ...raw, macros: { ...(raw?.macros || {}) } });
	const store = createThymerCustomConfigStore({
		plugin,
		customKey: null,
		cachePrefix: 'equation',
		storage,
		normalize,
		readLegacyLocal: (local) => {
			const raw = local.getItem('equation');
			return raw ? { data: JSON.parse(raw), savedAt: 0 } : null;
		},
		mergeLegacyWithRemote: (remote, legacy) => ({
			...remote,
			...legacy,
			macros: { ...remote.macros, ...legacy.macros }
		})
	});

	assert.deepEqual(store.load(), {
		macros: { remote: '\\remote', old: '\\old' },
		anotherPlugin: { keep: true },
		customValue: 'kept'
	});
	store.stage({ macros: { old: '\\updated' }, customValue: 'kept' });
	assert.equal(await store.flush(), true);
	assert.deepEqual(cfg.custom.anotherPlugin, { keep: true });
	assert.equal(cfg.custom.macros.old, '\\updated');
	assert.equal(cfg.custom.customValue, 'kept');
});

test('setTooltip stores data-tooltip and strips native title, and CSS includes .tui-tooltip', () => {
	assert.match(buildThymerUICSS(), /\.tui-tooltip\s*\{/);
	const removed = [];
	const el = {
		dataset: {},
		hasAttribute: (k) => k === 'title',
		removeAttribute: (k) => removed.push(k)
	};
	setTooltip(el, '  Jump to Today  ');
	assert.equal(el.dataset.tooltip, 'Jump to Today');
	assert.deepEqual(removed, ['title']);
	setTooltip(el, '');
	assert.equal(el.dataset.tooltip, undefined);
});

test('createButton avoids redundant title when label is visible', () => {
	installMinimalDom();
	const btnDefault = createButton({ label: 'Done', icon: 'ti-check' });
	assert.equal(btnDefault.title, undefined);
	const btnCustom = createButton({ label: 'Done', icon: 'ti-check', title: 'Save and close' });
	assert.equal(btnCustom.title, 'Save and close');
});
