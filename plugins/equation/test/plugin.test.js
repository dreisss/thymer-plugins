import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
	DEFAULT_SETTINGS,
	compileLatexConfig,
	buildAutocompleteList,
	highlightLatex
} from '../src/latex-catalog.js';
function createMockClassList(initial = []) {
	const set = new Set(initial);
	return {
		add(...cls) { cls.forEach((c) => set.add(c)); },
		remove(...cls) { cls.forEach((c) => set.delete(c)); },
		contains(c) { return set.has(c); },
		toggle(c, force) {
			if (force === undefined) {
				if (set.has(c)) { set.delete(c); return false; }
				set.add(c); return true;
			}
			if (force) set.add(c); else set.delete(c);
			return Boolean(force);
		},
		toArray() { return Array.from(set); }
	};
}

function createMockElement(tag = 'div', opts = {}) {
	const attrs = new Map(Object.entries(opts.attrs || {}));
	const dataset = { ...(opts.dataset || {}) };
	const classList = createMockClassList(opts.classes || []);
	const children = [];
	const el = {
		nodeType: 1,
		tagName: tag.toUpperCase(),
		id: opts.id || '',
		style: { ...(opts.style || {}) },
		dataset,
		classList,
		parentElement: null,
		isConnected: opts.isConnected ?? true,
		childNodes: children,
		_listeners: new Map(),
		addEventListener(type, fn) {
			if (!this._listeners.has(type)) this._listeners.set(type, []);
			this._listeners.get(type).push(fn);
		},
		dispatchEvent(ev) {
			for (const fn of (this._listeners.get(ev.type) || [])) fn(ev);
			return true;
		},
		focus() {},
		blur() {},
		setSelectionRange(s, e) { this.selectionStart = s; this.selectionEnd = e; },
		get className() { return classList.toArray().join(' '); },
		set className(v) {
			classList.toArray().forEach((c) => classList.remove(c));
			String(v || '').split(/\s+/).filter(Boolean).forEach((c) => classList.add(c));
		},
		get childElementCount() { return children.filter((c) => c.nodeType === 1).length; },
		get firstElementChild() { return children.find((c) => c.nodeType === 1) || null; },
		scrollWidth: opts.scrollWidth ?? 50,
		clientWidth: opts.clientWidth ?? 100,
		scrollLeft: 0,
		textContent: opts.textContent ?? '',
		_innerHTML: '',
		get innerHTML() { return this._innerHTML; },
		set innerHTML(v) {
			this._innerHTML = String(v);
			// Reflect minimal rendered marker for querySelector('.katex, .teq-icon')
			children.length = 0;
			if (this._innerHTML.includes('class="katex"') || this._innerHTML.includes('teq-icon')) {
				const child = createMockElement('span', { classes: [this._innerHTML.includes('katex') ? 'katex' : 'teq-icon'] });
				child.parentElement = this;
				children.push(child);
			}
		},
		get attributes() {
			const list = [];
			for (const [name, value] of attrs.entries()) list.push({ name, value });
			for (const [k, value] of Object.entries(dataset)) {
				const attrName = 'data-' + k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
				if (!attrs.has(attrName)) list.push({ name: attrName, value: String(value) });
			}
			return list;
		},
		getAttribute(name) {
			if (attrs.has(name)) return attrs.get(name);
			if (name.startsWith('data-')) {
				const key = name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
				if (key in dataset) return String(dataset[key]);
			}
			return null;
		},
		hasAttribute(name) {
			return this.getAttribute(name) !== null;
		},
		setAttribute(name, val) {
			attrs.set(name, String(val));
		},
		removeAttribute(name) {
			attrs.delete(name);
		},
		appendChild(child) {
			child.parentElement = this;
			child.isConnected = this.isConnected;
			children.push(child);
			return child;
		},
		remove() {
			this.isConnected = false;
			if (this.parentElement) {
				const idx = this.parentElement.childNodes.indexOf(this);
				if (idx !== -1) this.parentElement.childNodes.splice(idx, 1);
				this.parentElement = null;
			}
		},
		contains(other) {
			let cur = other;
			while (cur) {
				if (cur === this) return true;
				cur = cur.parentElement;
			}
			return false;
		},
		matches(selector) {
			const parts = selector.split(',').map((s) => s.trim());
			for (const part of parts) {
				if (part.startsWith('.')) {
					const classes = part.slice(1).split('.');
					if (classes.every((c) => classList.contains(c))) return true;
				} else if (part.startsWith('#')) {
					if (this.id === part.slice(1)) return true;
				} else if (part.startsWith('a[href^="') && this.tagName === 'A') {
					const prefix = part.slice('a[href^="'.length, -2);
					if ((this.getAttribute('href') || '').startsWith(prefix)) return true;
				} else if (part.startsWith('[data-teq-href^="')) {
					const prefix = part.slice('[data-teq-href^="'.length, -2);
					if ((this.dataset.teqHref || '').startsWith(prefix)) return true;
				}
			}
			return false;
		},
		closest(selector) {
			let cur = this;
			while (cur && cur.nodeType === 1) {
				if (cur.matches(selector)) return cur;
				cur = cur.parentElement;
			}
			return null;
		},
		querySelectorAll(selector) {
			const out = [];
			const walk = (node) => {
				for (const c of node.childNodes) {
					if (c.nodeType !== 1) continue;
					if (c.matches(selector)) out.push(c);
					walk(c);
				}
			};
			walk(this);
			return out;
		},
		querySelector(selector) {
			return this.querySelectorAll(selector)[0] || null;
		},
		getBoundingClientRect: opts.getBoundingClientRect || (() => ({ left: 10, top: 10, right: 60, bottom: 30, width: 50, height: 20 }))
	};
	return el;
}

function createMockTextNode(text) {
	return {
		nodeType: 3,
		nodeValue: text,
		parentElement: null
	};
}

function installBrowserEnv() {
	const head = createMockElement('head');
	const body = createMockElement('body');
	const windowListeners = [];
	const rafQueue = [];
	let rafSeq = 1;
	const observerInstances = [];
	let elementsFromPointCalls = 0;
	let getComputedStyleCalls = 0;
	let injectedCSS = '';
	let windowResizeEvents = 0;

	class MockMutationObserver {
		constructor(cb) {
			this.cb = cb;
			this.connected = false;
			observerInstances.push(this);
		}
		observe() { this.connected = true; }
		disconnect() { this.connected = false; }
		takeRecords() { return []; }
		trigger(mutations) { if (this.connected) this.cb(mutations); }
	}

	const mockDocument = {
		head,
		body,
		documentElement: createMockElement('html'),
		activeElement: body,
		createElement: (tag) => createMockElement(tag),
		getElementById: (id) => {
			for (const root of [head, body]) {
				const found = root.querySelector(`#${id}`);
				if (found) return found;
			}
			return null;
		},
		querySelectorAll: (sel) => body.querySelectorAll(sel),
		querySelector: (sel) => body.querySelector(sel),
		elementsFromPoint: () => {
			elementsFromPointCalls++;
			return [];
		},
		createTreeWalker(root, whatToShow, filter) {
			const nodes = [];
			const walk = (n) => {
				for (const c of (n.childNodes || [])) {
					if (c.nodeType === 3 && (whatToShow & 4)) {
						const res = filter?.acceptNode ? filter.acceptNode(c) : 1;
						if (res === 1) nodes.push(c);
					} else if (c.nodeType === 1) {
						walk(c);
					}
				}
			};
			walk(root);
			let idx = -1;
			return {
				nextNode() {
					idx++;
					return idx < nodes.length ? nodes[idx] : null;
				}
			};
		},
		createRange() {
			return {
				_node: null,
				_start: 0,
				_end: 0,
				selectNodeContents(n) { this._node = n; this._start = 0; this._end = (n.nodeValue || '').length; },
				setStart(n, i) { this._node = n; this._start = i; },
				setEnd(n, i) { this._node = n; this._end = i; },
				getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
			};
		},
		dispatchEvent() { return true; }
	};

	const mockWindow = {
		innerWidth: 390,
		innerHeight: 844,
		addEventListener(type, fn, opts) {
			windowListeners.push({ type, fn, opts });
		},
		removeEventListener(type, fn) {
			const idx = windowListeners.findIndex((l) => l.type === type && l.fn === fn);
			if (idx !== -1) windowListeners.splice(idx, 1);
		},
		getComputedStyle() {
			getComputedStyleCalls++;
			return { fontSize: '16px', marginTop: '0px', display: 'block', visibility: 'visible', opacity: '1', borderTopWidth: '0px', borderLeftWidth: '0px', paddingLeft: '0px', paddingRight: '0px' };
		},
		getSelection() { return { rangeCount: 0, isCollapsed: true, removeAllRanges() {} }; },
		dispatchEvent(ev) {
			if (ev?.type === 'resize') windowResizeEvents++;
			return true;
		}
	};

	globalThis.window = mockWindow;
	globalThis.document = mockDocument;
	globalThis.NodeFilter = { SHOW_TEXT: 4, SHOW_ELEMENT: 1, FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3 };
	globalThis.MutationObserver = MockMutationObserver;
	globalThis.localStorage = { getItem: () => null, setItem: () => {} };
	globalThis.requestAnimationFrame = (cb) => {
		const id = rafSeq++;
		rafQueue.push({ id, cb, cancelled: false });
		return id;
	};
	globalThis.cancelAnimationFrame = (id) => {
		const item = rafQueue.find((r) => r.id === id);
		if (item) item.cancelled = true;
	};
	globalThis.__mockInjectCSS = (css) => { injectedCSS += css; };
	globalThis.AppPlugin = class AppPlugin {
		constructor() {
			this._events = new Map();
			this.ui = {
				injectCSS(css) { globalThis.__mockInjectCSS?.(css); },
				addCommandPaletteCommand(cmd) { return { ...cmd, remove() {} }; },
				getPanels: () => [],
				getActivePanel: () => null,
				addToaster() {}
			};
			this.events = {
				on: (name, fn) => {
					if (!this._events.has(name)) this._events.set(name, []);
					this._events.get(name).push(fn);
					return `${name}:${this._events.get(name).length}`;
				},
				off() {}
			};
			this.data = {
				getLineItem: async () => null,
				getPluginByGuid: () => null
			};
		}
		getConfiguration() { return { custom: {} }; }
		getGuid() { return 'plugin-guid'; }
		emitEvent(name, payload) {
			for (const fn of (this._events.get(name) || [])) fn(payload);
		}
	};

	const flushRaf = () => {
		const batch = rafQueue.splice(0, rafQueue.length);
		for (const item of batch) {
			if (!item.cancelled) item.cb();
		}
	};

	return {
		head,
		body,
		windowListeners,
		observerInstances,
		flushRaf,
		getElementsFromPointCalls: () => elementsFromPointCalls,
		resetElementsFromPointCalls: () => { elementsFromPointCalls = 0; },
		getComputedStyleCalls: () => getComputedStyleCalls,
		resetComputedStyleCalls: () => { getComputedStyleCalls = 0; },
		getInjectedCSS: () => injectedCSS,
		getWindowResizeEvents: () => windowResizeEvents,
		resetWindowResizeEvents: () => { windowResizeEvents = 0; }
	};
}

// =============================================================================
// 1. Unit Tests: latex-catalog.js
// =============================================================================

describe('latex-catalog', () => {
	it('compiles macros, environments, counters and preamble cleanly', () => {
		const compiled = compileLatexConfig({
			...DEFAULT_SETTINGS,
			macros: { R: '\\mathbb{R}', '\\norm': '\\left\\|#1\\right\\|' },
			environments: [{ name: 'box', args: 0, before: '\\boxed{', after: '}' }],
			counters: [{ name: 'eq', initial: 0 }],
			customPreamble: `
				% comment line
				\\newcommand{\\Z}{\\mathbb{Z}}
				\\DeclareMathOperator*{\\argmin}{arg\\,min}
				\\newenvironment{wrap}[1]{\\textcolor{#1}{}}{}
				\\newcounter{sec}
				\\setcounter{sec}{2}
			`
		});

		assert.equal(compiled.macros['\\R'], '\\mathbb{R}');
		assert.equal(compiled.macros['\\norm'], '\\left\\|#1\\right\\|');
		assert.equal(compiled.macros['\\Z'], '\\mathbb{Z}');
		assert.equal(compiled.macros['\\argmin'], '\\operatorname*{arg\\,min}');
		assert.equal(compiled.counterDefaults.eq, 0);
		assert.equal(compiled.counterDefaults.sec, 2);

		// Environment expansion
		assert.equal(compiled.preprocess('\\begin{box}x^2\\end{box}', null), '\\boxed{x^2}');

		// Fast path (no counters, no environments)
		assert.equal(compiled.preprocess('E = mc^2', null), 'E = mc^2');

		// Shared counter state across equations
		const state = { ...compiled.counterDefaults };
		assert.equal(compiled.preprocess('\\stepcounter{eq}(\\arabic{eq})', state), '(1)');
		assert.equal(compiled.preprocess('\\stepcounter{eq}(\\theeq)', state), '(2)');
		assert.equal(compiled.preprocess('\\addtocounter{eq}{2}(\\Roman{eq})', state), '(IV)');
		assert.equal(compiled.preprocess('\\roman{sec}', state), 'ii');
	});

	it('buildAutocompleteList includes custom items and precomputed cmdLower', () => {
		const compiled = compileLatexConfig({
			...DEFAULT_SETTINGS,
			macros: { '\\MyVec': '\\mathbf{#1}' },
			environments: [{ name: 'mybox', args: 0, before: '\\boxed{', after: '}' }],
			counters: [{ name: 'thm', initial: 1 }]
		});

		const list = buildAutocompleteList(compiled);
		const macro = list.find((i) => i.cmd === '\\MyVec');
		assert.ok(macro);
		assert.equal(macro.cmdLower, '\\myvec');
		assert.equal(macro.insert, '\\MyVec{}');

		const env = list.find((i) => i.cmd === '\\begin{mybox}');
		assert.ok(env);
		assert.equal(env.cmdLower, '\\begin{mybox}');

		const cnt = list.find((i) => i.cmd === '\\thethm');
		assert.ok(cnt);
		assert.equal(cnt.cmdLower, '\\thethm');

		// Every built-in item has cmdLower
		assert.ok(list.every((i) => i.cmdLower === i.cmd.toLowerCase()));
	});

	it('highlightLatex highlights commands, braces, operators, numbers, comments and escapes HTML', () => {
		const html = highlightLatex('\\frac{1}{2} + x_1 < y % note\n');
		assert.ok(html.includes('<span class="teq-hl-cmd">\\frac</span>'));
		assert.ok(html.includes('<span class="teq-hl-brace">{</span>'));
		assert.ok(html.includes('<span class="teq-hl-num">1</span>'));
		assert.ok(html.includes('<span class="teq-hl-op">_</span>'));
		assert.ok(html.includes('&lt;'));
		assert.ok(html.includes('<span class="teq-hl-comment">% note</span>'));
		assert.ok(html.endsWith(' '));
	});
});

// =============================================================================
// 2. Unit & Regression Tests: Plugin behavior + performance invariants
// =============================================================================

describe('Plugin performance & behavior regression tests', () => {
	let env;
	let PluginClass;
	let plugin;

	beforeEach(async () => {
		env = installBrowserEnv();
		globalThis.katex = {
			renderCount: 0,
			renderToString(expr) {
				this.renderCount++;
				return `<span class="katex">${expr}</span>`;
			}
		};
		const mod = await import('../src/plugin.js');
		PluginClass = mod.Plugin;
		plugin = new PluginClass();
		plugin.onLoad();
		await Promise.resolve();
		await Promise.resolve();
	});

	afterEach(() => {
		plugin?.onUnload();
	});

	it('owns editor state per plugin and cancels pending placement on unload', () => {
		assert.equal(Object.getPrototypeOf(PluginClass.prototype), AppPlugin.prototype);
		assert.equal(Object.hasOwn(plugin, 'activeSession'), false);
		let placed = false;
		plugin.editor.queuePlacement(() => { placed = true; });
		plugin.onUnload();
		env.flushRaf();
		assert.equal(placed, false);
		assert.equal(plugin.editor.pendingPlacement, null);
		assert.equal(plugin.editor.editorFrames.size, 0);
		assert.equal(plugin.editor.activeSession, null);
	});

	it('registers passive scroll & resize listeners and defers pointermove/mousemove until eqClickPending', () => {
		const scrollListener = env.windowListeners.find((l) => l.type === 'scroll');
		assert.ok(scrollListener);
		assert.deepEqual(scrollListener.opts, { capture: true, passive: true });

		const resizeListener = env.windowListeners.find((l) => l.type === 'resize');
		assert.ok(resizeListener);
		assert.deepEqual(resizeListener.opts, { passive: true });

		// pointermove / mousemove should NOT be attached initially
		assert.equal(env.windowListeners.some((l) => l.type === 'pointermove'), false);
		assert.equal(env.windowListeners.some((l) => l.type === 'mousemove'), false);

		// Setting eqClickPending attaches them; clearing detaches them
		const fakeEq = createMockElement('a', { classes: ['teq-inline'] });
		plugin.setEqClickPending(fakeEq);
		assert.equal(env.windowListeners.some((l) => l.type === 'pointermove'), true);
		assert.equal(env.windowListeners.some((l) => l.type === 'mousemove'), true);

		plugin.setEqClickPending(null);
		assert.equal(env.windowListeners.some((l) => l.type === 'pointermove'), false);
		assert.equal(env.windowListeners.some((l) => l.type === 'mousemove'), false);
	});

	it('skips document.elementsFromPoint when clicking plain text on a page without equations', () => {
		plugin.hasEquationsInView = false;
		const plainTextEl = createMockElement('span', { textContent: 'hello' });
		env.resetElementsFromPointCalls();

		const ev = {
			button: 0,
			clientX: 100,
			clientY: 100,
			target: plainTextEl,
			preventDefault() {},
			stopPropagation() {},
			stopImmediatePropagation() {}
		};
		plugin.onPointerdown(ev);
		plugin.onMousedown(ev);
		plugin.onMouseup(ev);
		plugin.onClick(ev);

		assert.equal(env.getElementsFromPointCalls(), 0);
	});

	it('batches rebuildDimCacheCSS to a single call when hydrating many equations and skips re-render on repeat', () => {
		const panel = createMockElement('div', { classes: ['panel'] });
		env.body.appendChild(panel);

		for (let i = 0; i < 10; i++) {
			const line = createMockElement('div', { classes: ['line-div'] });
			const a = createMockElement('a', {
				attrs: { href: `https://thymer.eq/#x_${i}` },
				getBoundingClientRect: () => ({ left: 10, top: 20 * i, right: 80, bottom: 20 * i + 20, width: 70, height: 20 })
			});
			line.appendChild(a);
			panel.appendChild(line);
		}

		let rebuildCalls = 0;
		const origRebuild = plugin.rebuildDimCacheCSS.bind(plugin);
		plugin.rebuildDimCacheCSS = () => {
			rebuildCalls++;
			return origRebuild();
		};

		globalThis.katex.renderCount = 0;
		plugin.hydrateAll();

		assert.equal(plugin.hasEquationsInView, true);
		assert.equal(globalThis.katex.renderCount, 10);
		assert.equal(rebuildCalls, 1, 'rebuildDimCacheCSS should be called ONCE for the whole batch');

		// Repeat hydrateAll() should skip all 10 already-rendered equations
		plugin.hydrateAll();
		assert.equal(globalThis.katex.renderCount, 10, 'already-rendered equations must not re-render');
		assert.equal(rebuildCalls, 1);
	});

	it('skips KaTeX re-render for unchanged equations even when counters are enabled', () => {
		plugin.compiled = compileLatexConfig({
			...DEFAULT_SETTINGS,
			counters: [{ name: 'eq', initial: 0 }]
		});

		const panel = createMockElement('div', { classes: ['panel'] });
		env.body.appendChild(panel);
		const line1 = createMockElement('div', { classes: ['line-div'] });
		const eq1 = createMockElement('a', { attrs: { href: 'https://thymer.eq/#%5Cstepcounter%7Beq%7D%5Carabic%7Beq%7D' } });
		line1.appendChild(eq1);
		panel.appendChild(line1);

		globalThis.katex.renderCount = 0;
		plugin.hydrateAll();
		assert.equal(globalThis.katex.renderCount, 1);
		assert.equal(eq1.dataset.teqProcessed, '1');

		// Second hydrate with identical counter output must skip KaTeX render
		plugin.hydrateAll();
		assert.equal(globalThis.katex.renderCount, 1);
	});

	it('caps katexCache at 400 entries (LRU eviction)', () => {
		for (let i = 0; i < 450; i++) {
			const res = plugin.renderKaTeX(`x_{${i}}`);
			assert.equal(res.ok, true);
		}
		assert.equal(plugin.katexCache.size, 400);
	});

	it('short-circuits syncCaretScale when no equations are in view', () => {
		plugin.hasEquationsInView = false;
		const caret = createMockElement('div', { classes: ['listview-caret-self', 'teq-caret-tall'] });
		env.body.appendChild(caret);

		env.resetComputedStyleCalls();
		env.resetElementsFromPointCalls();

		plugin.syncCaretScale(caret);

		assert.equal(caret.classList.contains('teq-caret-tall'), false);
		assert.equal(env.getComputedStyleCalls(), 0);
		assert.equal(env.getElementsFromPointCalls(), 0);
	});

	it('coalesces multiple MutationObserver events into a single rAF hydrate and ignores characterData without equations', () => {
		let hydrateCalls = 0;
		plugin.hydrateAll = () => { hydrateCalls++; };
		plugin.hasEquationsInView = false;
		plugin.startObserver();

		const domObs = env.observerInstances[env.observerInstances.length - 1];
		const textNode = createMockTextNode('typing...');
		const lineEl = createMockElement('div', { classes: ['line-div'] });
		textNode.parentElement = lineEl;

		// characterData without equations in view -> should NOT schedule hydrate
		domObs.trigger([{ type: 'characterData', target: textNode, addedNodes: [], removedNodes: [] }]);
		env.flushRaf();
		assert.equal(hydrateCalls, 0);

		// Multiple element insertions in the same frame -> pre-paint hydrate runs per mutation,
		// while follow-up rAF scheduleHydrate() coalesces into ONE rAF call.
		let rafHydrateCalls = 0;
		plugin.scheduleHydrate = () => {
			if (plugin.hydrateRafId !== null) return;
			plugin.hydrateRafId = requestAnimationFrame(() => {
				plugin.hydrateRafId = null;
				rafHydrateCalls++;
			});
		};
		const added1 = createMockElement('div');
		const added2 = createMockElement('div');
		domObs.trigger([{ type: 'childList', target: lineEl, addedNodes: [added1], removedNodes: [] }]);
		domObs.trigger([{ type: 'childList', target: lineEl, addedNodes: [added2], removedNodes: [] }]);
		assert.equal(hydrateCalls, 2, 'runs pre-paint hydrateAll synchronously for relevant childList mutations');
		assert.equal(rafHydrateCalls, 0, 'follow-up rAF hydrate does not run synchronously');
		env.flushRaf();
		assert.equal(rafHydrateCalls, 1, 'coalesces follow-up scheduleHydrate into one rAF call');
	});

	it('measureCaretOffsetInLine binary search matches linear scan exactly with O(log N) calls', () => {
		// Simulate a 200-char wrapped text node (2 visual lines of 100 chars each, 8px per char, 20px line height)
		const text = 'a'.repeat(50) + '\u200b' + 'b'.repeat(149);
		const textNode = createMockTextNode(text);
		const lineEl = createMockElement('div', { classes: ['line-div'] });
		lineEl.appendChild(textNode);

		let rectCalls = 0;
		const charRect = (i) => {
			if (text[i] === '\u200b') return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
			const row = Math.floor(i / 100);
			const col = i % 100;
			const left = 10 + col * 8;
			const top = 10 + row * 24;
			return { left, top, right: left + 8, bottom: top + 18, width: 8, height: 18 };
		};

		globalThis.document.createRange = () => ({
			_start: 0,
			_end: 0,
			selectNodeContents(n) { this._start = 0; this._end = n.nodeValue.length; },
			setStart(_n, i) { this._start = i; },
			setEnd(_n, i) { this._end = i; },
			getBoundingClientRect() {
				rectCalls++;
				if (this._end - this._start > 1) {
					return { left: 10, top: 10, right: 810, bottom: 52, width: 800, height: 42 };
				}
				return charRect(this._start);
			}
		});

		// Reference linear implementation
		const linearOffset = (caretX, cy) => {
			let off = 0;
			for (let i = 0; i < text.length; i++) {
				const r = charRect(i);
				if (r.width === 0 && r.height === 0) { off++; continue; }
				if (cy < r.top - 4) return off;
				if (cy <= r.bottom + 6 && caretX <= r.left + r.width * 0.5) return off;
				off++;
			}
			return off;
		};

		const testCases = [
			{ left: 5, top: 10, bottom: 28 },     // before start
			{ left: 10 + 25 * 8, top: 10, bottom: 28 },  // middle of line 1
			{ left: 10 + 50 * 8, top: 10, bottom: 28 },  // at zero-width char
			{ left: 10 + 99 * 8, top: 10, bottom: 28 },  // end of line 1
			{ left: 10 + 10 * 8, top: 34, bottom: 52 },  // line 2 col 10
			{ left: 10 + 75 * 8, top: 34, bottom: 52 },  // line 2 col 75
			{ left: 900, top: 34, bottom: 52 },          // past end of line 2
			{ left: 50, top: 80, bottom: 98 }            // below text node
		];

		for (const cr of testCases) {
			rectCalls = 0;
			const actual = plugin.measureCaretOffsetInLine(lineEl, cr);
			const expected = linearOffset(cr.left, (cr.top + cr.bottom) / 2);
			assert.equal(actual, expected, `offset mismatch for caret (${cr.left}, ${cr.top})`);
			assert.ok(rectCalls <= 25, `expected O(log N) rect calls, got ${rectCalls}`);
		}
	});

	it('updates lineitem.created incrementally without calling record.getLineItems()', async () => {
		let getLineItemsCalls = 0;
		const newItem = { guid: 'line-new-123', segments: [{ type: 'text', text: 'hello' }] };
		plugin.activeRecordGuid = 'rec-1';
		plugin.ui.getActivePanel = () => ({
			getActiveRecord: () => ({
				guid: 'rec-1',
				getLineItems: async () => { getLineItemsCalls++; return []; }
			})
		});
		plugin.data.getLineItem = async (guid) => (guid === 'line-new-123' ? newItem : null);

		plugin.emitEvent('lineitem.created', {
			recordGuid: 'rec-1',
			lineItemGuid: 'line-new-123',
			source: { isLocal: true }
		});
		await Promise.resolve();
		await Promise.resolve();

		assert.equal(getLineItemsCalls, 0);
		assert.equal(plugin.lineItemsByGuid.get('line-new-123'), newItem);
	});

	it('extractGuid uses fast-path dataset and fallback attribute scan identically', () => {
		plugin.lineItemsByGuid.set('abc12345', { guid: 'abc12345' });
		plugin.lineItemsByGuid.set('xyz98765', { guid: 'xyz98765' });

		const fastEl = createMockElement('div', { dataset: { guid: 'abc12345' } });
		assert.equal(plugin.extractGuid(fastEl), 'abc12345');

		const fallbackParent = createMockElement('div', { attrs: { id: 'row-xyz98765' } });
		const child = createMockElement('span');
		fallbackParent.appendChild(child);
		assert.equal(plugin.extractGuid(child), 'xyz98765');
	});

	it('coalesces multiple requestThymerCaretRelayout calls into a single rAF resize event', () => {
		env.resetWindowResizeEvents();
		plugin.requestThymerCaretRelayout();
		plugin.requestThymerCaretRelayout();
		plugin.requestThymerCaretRelayout();
		assert.equal(env.getWindowResizeEvents(), 0, 'should not dispatch synchronously');
		env.flushRaf();
		assert.equal(env.getWindowResizeEvents(), 1, 'should coalesce into a single resize dispatch');
	});

	it('includes mobile responsive CSS rules for settings modal and autocomplete', () => {
		const css = env.getInjectedCSS();
		assert.ok(css.includes('@media (max-width: 640px)'));
		assert.ok(css.includes('.tui-settings-shell'));
		assert.ok(css.includes('.tui-nav-list'));
		assert.ok(css.includes('.teq-ac-container'));
		assert.ok(css.includes('.teq-ac-doc'));
		assert.match(css, /\.teq-editor-source\s*,\s*\.teq-textarea\s*\{/, 'highlight source and textarea must share layout metrics');
		assert.match(css, /\.teq-textarea\s*\{[^}]*color:\s*transparent/s, 'highlighted source must remain visible through the textarea');
		assert.match(css, /\.teq-textarea\s*\{[^}]*caret-color:\s*var\(--color-primary-500/s, 'native caret must use the active theme accent');
		assert.match(css, /\.teq-textarea::selection\s*\{[^}]*-webkit-text-fill-color:\s*var\(--selection-fg/s, 'selected source text must remain visible with the theme selection foreground');
		assert.match(css, /\.teq-hl-cmd\s*\{\s*color:/, 'LaTeX command highlighting must be styled');
	});

	it('focuses the mobile textarea during opening and dismisses it on Done without restoring editor focus', async () => {
		window.matchMedia = () => ({ matches: true });
		const createElement = document.createElement;
		document.createElement = tag => {
			const el = createElement(tag);
			if (tag === 'textarea') {
				el.focus = () => { document.activeElement = el; };
				el.blur = () => { document.activeElement = env.body; };
			}
			return el;
		};
		const lineEl = createMockElement('div', { classes: ['line-div'] });
		const widgetEl = createMockElement('a', { classes: ['teq-inline'] });
		widgetEl.getBoundingClientRect = () => ({ left: 30, right: 80, top: 100, bottom: 120, width: 50, height: 20 });
		lineEl.appendChild(widgetEl);
		env.body.appendChild(lineEl);
		let restored = false;
		plugin.editor.restoreThymerEditorFocus = () => { restored = true; };
		const opening = plugin.editor.openPopover({ widgetEl, latex: 'x\ny', isNew: false, occIndex: 0, lineEl });
		const session = plugin.editor.activeSession;
		assert.equal(document.activeElement, session.textareaEl, 'focus must occur before the opening call yields');
		await opening;
		assert.equal(session.doneBtnEl.getAttribute('aria-label'), 'Done');
		session.doneBtnEl.dispatchEvent({ type: 'click', preventDefault() {}, stopPropagation() {} });
		env.flushRaf();
		assert.equal(plugin.editor.activeSession, null);
		assert.equal(document.activeElement, env.body);
		assert.equal(restored, false);
	});

	it('keeps popover pointer and click events from bubbling into the Thymer editor', async () => {
		const lineEl = createMockElement('div', { classes: ['line-div'] });
		const widgetEl = createMockElement('a', { classes: ['teq-inline'], dataset: { teqLatex: 'x' } });
		lineEl.appendChild(widgetEl);
		env.body.appendChild(lineEl);
		await plugin.editor.openPopover({ widgetEl, latex: 'x', isNew: false, occIndex: 0, lineEl });
		const popover = plugin.editor.activeSession.popoverEl;
		for (const type of ['pointerdown', 'mousedown', 'click', 'dblclick']) {
			let stopped = false;
			popover.dispatchEvent({ type, stopPropagation() { stopped = true; } });
			assert.equal(stopped, true, `${type} must stay inside the editor popover`);
		}
	});

	it('isolates the full mouse sequence inside the popover without cancelling native caret placement', () => {
		let markedInteracted = false;
		let syncedSelection = false;
		const target = createMockElement('textarea', { classes: ['teq-textarea'] });
		target.closest = (selector) => selector === '.teq-popover' ? {} : null;
		const previousSession = plugin.editor.activeSession;
		plugin.editor.activeSession = {
			markInteracted() { markedInteracted = true; },
			syncSelectionFromPointer() { syncedSelection = true; }
		};
		for (const [handler, type] of [
			['onPointerdown', 'pointerdown'], ['onMousedown', 'mousedown'],
			['onPointermove', 'pointermove'], ['onMousemove', 'mousemove'],
			['onPointerup', 'pointerup'], ['onMouseup', 'mouseup'],
			['onClick', 'click'], ['onSelectstart', 'selectstart']
		]) {
			let prevented = false;
			let stopped = false;
			let immediateStopped = false;
			plugin[handler]({
				type, button: 0, target,
				preventDefault() { prevented = true; },
				stopPropagation() { stopped = true; },
				stopImmediatePropagation() { immediateStopped = true; }
			});
			assert.equal(prevented, false, `${type} must not cancel native textarea behavior`);
			assert.equal(stopped, true, `${type} must not reach the Thymer editor`);
			assert.equal(immediateStopped, true, `${type} must not reach later global handlers`);
		}
		plugin.editor.activeSession = previousSession;
		assert.equal(markedInteracted, true);
		assert.equal(syncedSelection, true, 'native pointer events must refresh selection-dependent autocomplete');
	});

	it('undoes and redoes the most recently committed Equation line change', async () => {
		const before = [{ type: 'text', text: 'before' }];
		const after = [{ type: 'text', text: 'after' }];
		const item = {
			guid: 'line-undo-1',
			segments: after,
			async setSegments(next) { this.segments = next; return true; }
		};
		plugin.data = { getLineItem: async () => item };
		plugin.refreshRecordItems = async () => {};
		plugin.hydrateAll = () => {};
		plugin.equationUndo.push({ lineGuid: item.guid, before, after });
		assert.equal(await plugin.undoEquationEdit(false), true);
		assert.deepEqual(item.segments, before);
		assert.equal(plugin.equationUndo.length, 0);
		assert.equal(plugin.equationRedo.length, 1);
		assert.equal(await plugin.undoEquationEdit(true), true);
		assert.deepEqual(item.segments, after);
		assert.equal(plugin.equationUndo.length, 1);
	});

	it('replaces equation link segments with plain Markdown text when disabling the plugin', async () => {
		const equation = { type: 'linkobj', text: { link: 'https://thymer.eq/#x%5E2', title: '$x^2$' } };
		const item = {
			guid: 'line-disable-1',
			segments: [{ type: 'text', text: 'before ' }, equation, { type: 'text', text: ' after' }],
			async setSegments(next) { this.segments = next; return true; }
		};
		plugin.data = { getAllRecords: () => [{ guid: 'record-disable-1', getLineItems: async () => [item] }] };
		assert.equal(await plugin.flattenEquationsForDisabledPlugin(), 1);
		assert.deepEqual(item.segments, [
			{ type: 'text', text: 'before ' },
			{ type: 'text', text: '$x^2$' },
			{ type: 'text', text: ' after' }
		]);
	});

	it('does not flatten saved equations during hot reload or ordinary unload', () => {
		let flattenCalls = 0;
		plugin.flattenEquationsForDisabledPlugin = () => { flattenCalls++; return Promise.resolve(0); };
		plugin.getConfiguration = () => ({ off: false });
		plugin.onUnload();
		assert.equal(flattenCalls, 0);
	});

	it('debounces long KaTeX preview on rapid input and flushes synchronously on Enter', async () => {
		const lineEl = createMockElement('div', { classes: ['line-div'] });
		const widgetEl = createMockElement('a', { classes: ['teq-inline'], dataset: { teqLatex: 'x' } });
		lineEl.appendChild(widgetEl);
		env.body.appendChild(lineEl);

		await plugin.editor.openPopover({ widgetEl, latex: 'x', isNew: false, occIndex: 0, lineEl });
		const ta = plugin.editor.activeSession.textareaEl;
		globalThis.katex.renderCount = 0;

		// Short equation renders synchronously on input
		ta.value = 'x^2 + y^2';
		ta.selectionStart = ta.value.length;
		ta.selectionEnd = ta.value.length;
		ta.dispatchEvent({ type: 'input' });
		assert.equal(globalThis.katex.renderCount, 1);

		// Long equation (> 40 chars) debounces KaTeX on rapid input, then flushes synchronously on Enter
		const long1 = '\\frac{a_1 + a_2 + a_3 + a_4 + a_5}{b_1 + b_2 + b_3 + b_4}';
		const long2 = '\\frac{a_1 + a_2 + a_3 + a_4 + a_5}{b_1 + b_2 + b_3 + b_4 + b_5}';
		ta.value = long1;
		ta.selectionStart = ta.value.length;
		ta.selectionEnd = ta.value.length;
		ta.dispatchEvent({ type: 'input' });
		ta.value = long2;
		ta.selectionStart = ta.value.length;
		ta.selectionEnd = ta.value.length;
		ta.dispatchEvent({ type: 'input' });
		assert.equal(globalThis.katex.renderCount, 1, 'long rapid input should debounce KaTeX');

		// Pressing Enter immediately flushes preview synchronously before closing
		ta.dispatchEvent({
			type: 'keydown',
			key: 'Enter',
			shiftKey: false,
			preventDefault() {},
			stopPropagation() {}
		});
		assert.equal(globalThis.katex.renderCount, 2, 'Enter must flush pending preview synchronously');
		assert.equal(plugin.editor.activeSession, null);
	});

	// v1.0.0 (5154924): exercise the real textarea handler, never call the
	// focus helper from the test. Simulate a host that cannot itself take focus.
	for (const key of ['ArrowLeft', 'ArrowRight', 'Escape', 'Enter']) {
		it(`returns keyboard input to the editor after ${key}`, async () => {
			const lineEl = createMockElement('div', { classes: ['line-div'] });
			const widgetEl = createMockElement('a', { classes: ['teq-inline'], dataset: { teqLatex: 'x' } });
			lineEl.appendChild(widgetEl);
			env.body.appendChild(lineEl);
			const wrapper = createMockElement('div', { id: 'virtualinput-wrapper' });
			const input = createMockElement('textarea', { id: 'virtualinput' });
			wrapper.shadowRoot = { activeElement: input, querySelector: () => input };
			document.activeElement = wrapper;
			wrapper.blur = () => {
				document.activeElement = env.body;
				wrapper.shadowRoot.activeElement = null;
			};
			input.focus = () => {
				document.activeElement = wrapper;
				wrapper.shadowRoot.activeElement = input;
			};
			const original = document.getElementById;
			document.getElementById = id => id === wrapper.id ? wrapper : original?.(id);
			try {
				await plugin.editor.openPopover({ widgetEl, latex: 'x', isNew: false, occIndex: 0, lineEl, entryMode: 'arrow-left-edge' });
				const { textareaEl, popoverEl } = plugin.editor.activeSession;
				textareaEl.focus = () => { document.activeElement = textareaEl; };
				textareaEl.blur = () => { document.activeElement = env.body; };
				env.flushRaf();
				assert.equal(document.activeElement, textareaEl);
				const offset = key === 'ArrowLeft' ? 0 : 1;
				textareaEl.setSelectionRange(offset, offset);
				textareaEl.dispatchEvent({ type: 'keydown', key, preventDefault() {}, stopPropagation() {} });
				assert.equal(popoverEl.isConnected, false);
				env.flushRaf();
				assert.equal(plugin.editor.lastClosedEq.side, offset ? 'after' : 'before');
				assert.equal(document.activeElement, wrapper);
				assert.equal(wrapper.shadowRoot.activeElement, input);
			} finally {
				document.getElementById = original;
			}
		});
	}

	it('propagates isSyntheticPlacement to host, selects all on open, and restores #virtualinput-wrapper focus', async () => {
		const lineEl = createMockElement('div', { classes: ['line-div'] });
		const widgetEl = createMockElement('a', { classes: ['teq-inline'], dataset: { teqLatex: 'E = mc^2' } });
		lineEl.appendChild(widgetEl);
		env.body.appendChild(lineEl);

		const virtualInput = createMockElement('div', { attrs: { id: 'virtualinput-wrapper' } });
		virtualInput.id = 'virtualinput-wrapper';
		const shadowTextarea = createMockElement('textarea', { attrs: { id: 'virtualinput' } });
		shadowTextarea.id = 'virtualinput';
		let viFocused = 0;
		virtualInput.focus = () => {
			viFocused++;
			document.activeElement = virtualInput;
			virtualInput.shadowRoot.activeElement = shadowTextarea;
		};
		document.activeElement = virtualInput;
		virtualInput.shadowRoot = {
			activeElement: null,
			querySelector: (sel) => (sel.includes('virtualinput') ? shadowTextarea : null)
		};
		env.body.appendChild(virtualInput);

		// Verify getElementById finds #virtualinput-wrapper in mock document
		const origGetById = globalThis.document.getElementById;
		const origPointerEvent = globalThis.PointerEvent;
		const origMouseEvent = globalThis.MouseEvent;
		globalThis.document.getElementById = (id) => (id === 'virtualinput-wrapper' ? virtualInput : origGetById?.(id) || null);
		globalThis.PointerEvent = class PointerEvent { constructor(type, init) { this.type = type; Object.assign(this, init); } };
		globalThis.MouseEvent = class MouseEvent { constructor(type, init) { this.type = type; Object.assign(this, init); } };

		try {
			await plugin.editor.openPopover({ widgetEl, latex: 'E = mc^2', isNew: false, occIndex: 0, lineEl, entryMode: 'arrow-right-edge' });
			env.flushRaf();
			const ta = plugin.editor.activeSession.textareaEl;
			assert.equal(ta.selectionStart, 0);
			assert.equal(ta.selectionEnd, 'E = mc^2'.length);

			// Keep the native textarea caret over a separately painted source layer.
			assert.equal(plugin.editor.activeSession.popoverEl.querySelector('.teq-caret'), null);
			const source = plugin.editor.activeSession.popoverEl.querySelector('.teq-editor-source');
			assert.ok(source, 'editor should include its syntax-highlight source layer');
			assert.match(source.innerHTML, /teq-hl-num/, 'source layer should render syntax-highlighted LaTeX');
			assert.equal(source.getAttribute('aria-hidden'), 'true');
			const css = env.getInjectedCSS();
			assert.ok(css.includes('body.teq-editing-active .listview-caret-self'));

			// Verify isSyntheticPlacement propagates to plugin during dispatchSingleSyntheticClick
			let observedHostFlag = false;
			lineEl.dispatchEvent = () => {
				if (plugin.editor.isSyntheticPlacement) observedHostFlag = true;
				return true;
			};
			plugin.editor.dispatchSingleSyntheticClick(lineEl, 10, 10);
			assert.equal(observedHostFlag, true, 'isSyntheticPlacement must be visible on plugin during synthetic click');
			assert.equal(plugin.editor.isSyntheticPlacement, false);

			// Verify ArrowLeft at (0, 0) exits to before and restores #virtualinput-wrapper focus
			ta.setSelectionRange(0, 0);
			ta.dispatchEvent({
				type: 'keydown',
				key: 'ArrowLeft',
				shiftKey: false,
				ctrlKey: false,
				metaKey: false,
				preventDefault() {},
				stopPropagation() {}
			});
			assert.equal(plugin.editor.activeSession, null);
			assert.equal(viFocused, 0);
			env.flushRaf();
			assert.equal(document.activeElement, virtualInput);
			assert.equal(virtualInput.shadowRoot.activeElement, shadowTextarea);
			assert.ok(viFocused > 0, 'shadowRoot textarea#virtualinput should receive focus');
		} finally {
			globalThis.document.getElementById = origGetById;
			globalThis.PointerEvent = origPointerEvent;
			globalThis.MouseEvent = origMouseEvent;
		}
	});

	it('findAdjacentEquation only enters when caret is immediately adjacent to block edge (<= 3px)', () => {
		const lineEl = createMockElement('div', { classes: ['line-div'] });
		const widgetEl = createMockElement('a', {
			classes: ['teq-inline'],
			dataset: { teqLatex: 'E = mc^2' }
		});
		widgetEl.getBoundingClientRect = () => ({ left: 640.5, right: 701.3, top: 230, bottom: 250, width: 60.8, height: 20 });
		lineEl.appendChild(widgetEl);
		env.body.appendChild(lineEl);

		let mockCaretRect = { left: 626.5, right: 636.4, top: 230, bottom: 250, width: 9.9, height: 20 };
		const mockCaret = createMockElement('div', { classes: ['listview-caret-self'] });
		mockCaret.getBoundingClientRect = () => mockCaretRect;
		plugin.getVisibleCaret = () => mockCaret;
		plugin.findLineUnderCaret = () => lineEl;
		plugin.editor.getNextSiblingStartRect = () => ({ left: 701.3, right: 705.4, top: 230, bottom: 250, width: 4.1, height: 20 });

		// 2 chars before block ("Hell|o [eq]") — must NOT enter
		assert.equal(plugin.findAdjacentEquation('right'), null);

		// Before space ("Hello| [eq]") — must NOT skip space
		mockCaretRect = { left: 636.4, right: 640.5, top: 230, bottom: 250, width: 4.1, height: 20 };
		assert.equal(plugin.findAdjacentEquation('right'), null);

		// Immediately at left edge ("Hello |[eq]") — MUST enter
		mockCaretRect = { left: 640.5, right: 649.4, top: 230, bottom: 250, width: 8.9, height: 20 };
		assert.equal(plugin.findAdjacentEquation('right')?.el, widgetEl);

		// After space on right ("[eq] |world") — must NOT skip space
		mockCaretRect = { left: 705.4, right: 718.1, top: 230, bottom: 250, width: 12.7, height: 20 };
		assert.equal(plugin.findAdjacentEquation('left'), null);

		// Immediately at right edge ("[eq]| world"), even when hovered (+4px padding-right) — MUST enter
		widgetEl.getBoundingClientRect = () => ({ left: 640.5, right: 705.3, top: 230, bottom: 250, width: 64.8, height: 20 });
		mockCaretRect = { left: 701.3, right: 705.4, top: 230, bottom: 250, width: 4.1, height: 20 };
		assert.equal(plugin.findAdjacentEquation('left')?.el, widgetEl);
	});

	it('unloads any previous active instance on reload so duplicate window listeners never accumulate', () => {
		let prevUnloaded = false;
		const origUnload = plugin.onUnload.bind(plugin);
		plugin.onUnload = () => {
			prevUnloaded = true;
			origUnload();
		};
		const second = new PluginClass();
		second.onLoad();
		assert.equal(prevUnloaded, true, 'loading a second instance must unload the prior instance');
		assert.equal(globalThis.window.__teqActiveInstance, second);
		second.onUnload();
		assert.equal(globalThis.window.__teqActiveInstance, null);
	});

});
