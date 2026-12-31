import { EQ_SELECTOR } from './constants.js';
import {
	computeLandingPoint,
	classifyRightClickOvershoot,
	needsNarrowCharStepBack,
	canDispatchSyntheticClick
} from './cursor-core.js';

/**
 * Category 4 Adapter isolating all Thymer editor DOM mechanics behind one seam:
 * - Destination caret coordinates (bypassing mid-transition `getBoundingClientRect` lag)
 * - `#virtualinput-wrapper.shadowRoot` `<textarea id="virtualinput">` focus resolution
 * - Single-click `PointerEvent` handoff on `.line-div` / `.listitem` (matching Thymer `rW`/`Ac(x)`/`bX`)
 * - 420ms double-click cooldown & narrow-char (`' '`) synchronous `ArrowLeft` compensation
 */
export function createThymerEditorBridge(deps = {}) {
	const getActivePanelEl = deps.getActivePanelEl || (() => null);
	const findLineElement = deps.findLineElement || ((el) => el?.closest?.('.line-div, .listitem, .line-item, .ed-line') || el?.parentElement || null);
	const findLineUnderCaret = deps.findLineUnderCaret || (() => null);
	const getLineTextMidY = deps.getLineTextMidY || ((el) => {
		const r = el.getBoundingClientRect();
		return (r.top + r.bottom) / 2;
	});
	const onSyntheticChange = deps.onSyntheticChange || (() => {});
	const onCaretPlaced = deps.onCaretPlaced || (() => {});
	const nowMs = deps.clock || (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));

	let lastSyntheticClick = { at: 0, x: -9999, y: -9999 };
	let pendingVerifyRaf = null;

	const cancelPending = () => {
		if (pendingVerifyRaf !== null && typeof cancelAnimationFrame === 'function') {
			cancelAnimationFrame(pendingVerifyRaf);
		}
		pendingVerifyRaf = null;
	};

	const withSyntheticGuard = (fn) => {
		onSyntheticChange(true);
		try {
			return fn();
		} finally {
			onSyntheticChange(false);
		}
	};

	const getVisibleCaret = (panelEl = null) => {
		const root = panelEl || (typeof document !== 'undefined' ? document : null);
		if (!root?.querySelectorAll) return null;
		const carets = root.querySelectorAll('.listview-caret-self');
		for (const c of carets) {
			const el = /** @type {HTMLElement} */ (c);
			if (el.classList?.contains?.('teq-caret')) continue;
			const r = el.getBoundingClientRect();
			if (r.width === 0 && r.height === 0) continue;
			const cs = typeof window !== 'undefined' && window.getComputedStyle ? window.getComputedStyle(el) : null;
			if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0')) continue;
			return el;
		}
		return panelEl ? getVisibleCaret(null) : null;
	};

	/**
	 * Reads Thymer's caret DESTINATION coordinates (inline `style.left`/`style.top`
	 * or `transform` relative to `offsetParent`), avoiding lag from CSS transitions.
	 */
	const readCaretDestination = (caretEl) => {
		if (!caretEl?.isConnected) return null;
		const cr = caretEl.getBoundingClientRect();
		if (cr.width === 0 && cr.height === 0) return null;

		const cs = typeof window !== 'undefined' && window.getComputedStyle ? window.getComputedStyle(caretEl) : null;
		const currentMarginTop = cs ? (parseFloat(cs.marginTop) || 0) : 0;
		let left = cr.left;
		let top = cr.top - currentMarginTop;
		const inlineH = parseFloat(caretEl.style?.height);
		const height = Number.isFinite(inlineH) && inlineH > 0 ? inlineH : (cr.height || 20);

		let destLeft = parseFloat(caretEl.style?.left);
		let destTop = parseFloat(caretEl.style?.top);
		if ((Number.isNaN(destLeft) || Number.isNaN(destTop)) && caretEl.style?.transform) {
			const tm = caretEl.style.transform.match(/translate(?:3d)?\(\s*(-?[\d.]+)px\s*,\s*(-?[\d.]+)px/);
			if (tm) {
				if (Number.isNaN(destLeft)) destLeft = parseFloat(tm[1]);
				if (Number.isNaN(destTop)) destTop = parseFloat(tm[2]);
			}
		}

		if (caretEl.offsetParent && (!Number.isNaN(destLeft) || !Number.isNaN(destTop))) {
			const op = /** @type {HTMLElement} */ (caretEl.offsetParent);
			const opRect = op.getBoundingClientRect();
			const opCs = typeof window !== 'undefined' && window.getComputedStyle ? window.getComputedStyle(op) : null;
			const bl = opCs ? (parseFloat(opCs.borderLeftWidth) || 0) : 0;
			const bt = opCs ? (parseFloat(opCs.borderTopWidth) || 0) : 0;
			if (!Number.isNaN(destLeft)) left = opRect.left + bl - (op.scrollLeft || 0) + destLeft;
			if (!Number.isNaN(destTop)) top = opRect.top + bt - (op.scrollTop || 0) + destTop;
		}

		return { left, top, height };
	};

	const readDestinationCaret = (panelEl = null) => {
		const caretEl = getVisibleCaret(panelEl ?? getActivePanelEl());
		return caretEl ? readCaretDestination(caretEl) : null;
	};

	const getNextSiblingCharRect = (widgetEl) => {
		const lineEl = findLineElement(widgetEl);
		if (!lineEl || !widgetEl?.isConnected || typeof document === 'undefined' || !document.createTreeWalker) {
			return null;
		}

		const walker = document.createTreeWalker(lineEl, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
			acceptNode: (n) => {
				if (n.nodeType === 1) {
					const el = /** @type {HTMLElement} */ (n);
					if (el === widgetEl) return NodeFilter.FILTER_SKIP;
					if (el.classList?.contains('teq-inline')) return NodeFilter.FILTER_ACCEPT;
					if (el.classList?.contains('listview-caret-self')) return NodeFilter.FILTER_REJECT;
					return NodeFilter.FILTER_SKIP;
				}
				if (!n.nodeValue || n.nodeValue.length === 0) return NodeFilter.FILTER_REJECT;
				const p = n.parentElement;
				if (!p || p.closest('.teq-inline, .listview-caret-self')) return NodeFilter.FILTER_REJECT;
				return NodeFilter.FILTER_ACCEPT;
			}
		});
		const range = document.createRange();
		let node;
		while ((node = walker.nextNode())) {
			const pos = widgetEl.compareDocumentPosition ? widgetEl.compareDocumentPosition(node) : 0;
			if (!(pos & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
			if (node.nodeType === 1) return null; // Another equation immediately follows ([eq1][eq2])
			range.setStart(node, 0);
			range.setEnd(node, 1);
			const nr = range.getBoundingClientRect();
			if (nr.height > 0) {
				return {
					left: nr.left,
					right: nr.right,
					top: nr.top,
					bottom: nr.bottom,
					width: nr.width,
					height: nr.height
				};
			}
		}
		return null;
	};

	const readEquationGeometry = (widgetEl) => {
		if (!widgetEl?.isConnected) return null;
		const r = widgetEl.getBoundingClientRect();
		if (r.width === 0 && r.height === 0) return null;
		const lineEl = findLineElement(widgetEl);
		const lineRect = lineEl?.getBoundingClientRect?.() || null;
		const fontHost = lineEl?.querySelector?.('.lineitem-text') || lineEl || widgetEl;
		const cs = typeof window !== 'undefined' && window.getComputedStyle && fontHost ? window.getComputedStyle(fontHost) : null;
		const fontSize = cs ? (parseFloat(cs.fontSize) || 16) : 16;
		return {
			id: widgetEl,
			el: widgetEl,
			left: r.left,
			right: r.right,
			top: r.top,
			bottom: r.bottom,
			width: r.width,
			height: r.height,
			textMidY: getLineTextMidY(widgetEl),
			nextChar: getNextSiblingCharRect(widgetEl),
			lineEl,
			lineRect,
			lineLeft: lineRect ? lineRect.left : r.left,
			fontSize
		};
	};

	const readLineContext = (panelEl = null) => {
		const resolvedPanel = panelEl ?? getActivePanelEl();
		const caretEl = getVisibleCaret(resolvedPanel);
		const caret = caretEl ? readCaretDestination(caretEl) : null;
		const caretLineEl = caretEl ? findLineUnderCaret(resolvedPanel, caretEl) : null;
		const scope = caretLineEl || resolvedPanel || (typeof document !== 'undefined' ? document : null);
		const equations = [];
		if (scope?.querySelectorAll) {
			for (const w of scope.querySelectorAll(`${EQ_SELECTOR}, .teq-inline`)) {
				const el = /** @type {HTMLElement} */ (w);
				const geom = readEquationGeometry(el);
				if (!geom) continue;
				geom.sameLine = Boolean(caretLineEl && geom.lineEl === caretLineEl);
				equations.push(geom);
			}
		}
		return { caret, caretEl, lineEl: caretLineEl, equations };
	};

	const findNeighborEquation = (widgetEl, side) => {
		if (!widgetEl?.isConnected) return null;
		const r = widgetEl.getBoundingClientRect();
		const cy = (r.top + r.bottom) / 2;
		const panelEl = getActivePanelEl() || (typeof document !== 'undefined' ? document : null);
		if (!panelEl?.querySelectorAll) return null;
		let best = null;
		let bestDist = Infinity;

		for (const w of panelEl.querySelectorAll(`${EQ_SELECTOR}, .teq-inline`)) {
			const el = /** @type {HTMLElement} */ (w);
			if (el === widgetEl) continue;
			const nr = el.getBoundingClientRect();
			if (nr.width === 0 && nr.height === 0) continue;
			if (cy < nr.top - 8 || cy > nr.bottom + 8) continue;

			const dist = side === 'after' ? (nr.left - r.right) : (r.left - nr.right);
			if (dist >= -4 && dist <= 6 && dist < bestDist) {
				bestDist = dist;
				best = el;
			}
		}
		return best;
	};

	const resolveVirtualInput = (panelEl = null) => {
		if (typeof document !== 'undefined') {
			const wrapper = document.getElementById('virtualinput-wrapper');
			if (wrapper?.isConnected) {
				if (wrapper.shadowRoot) {
					const inner = wrapper.shadowRoot.querySelector('textarea#virtualinput, textarea, input, [contenteditable="true"]');
					if (inner) return /** @type {HTMLElement} */ (inner);
				}
				return wrapper;
			}
		}
		const scope = panelEl ?? getActivePanelEl();
		if (scope?.querySelector) {
			return /** @type {HTMLElement|null} */ (
				scope.querySelector('listview-editor, [contenteditable="true"], textarea:not(.teq-textarea)')
			);
		}
		return null;
	};

	const isVirtualInputFocused = () => {
		if (typeof document === 'undefined') return false;
		const wrapper = document.getElementById('virtualinput-wrapper');
		if (!wrapper?.isConnected) return false;
		if (document.activeElement !== wrapper) return false;
		if (wrapper.shadowRoot) {
			return Boolean(wrapper.shadowRoot.activeElement);
		}
		return true;
	};

	const focusVirtualInput = (panelEl = null) => {
		const target = resolveVirtualInput(panelEl);
		if (target && typeof target.focus === 'function') {
			try { target.focus({ preventScroll: true }); } catch {}
		}
		return target;
	};

	/**
	 * Resolves a safe target inside `listview-editor` for Thymer's `rW(o)` pointerdown handler.
	 * Strictly rejects `<a>`, `.teq-inline`, `.clickable`, `.drag-handle`, and `listview-editor` root
	 * (all of which cause `rW` to return early without calling `listview.he()` or moving the caret).
	 */
	const resolveSafeClickTarget = (lineEl, widgetEl = null) => {
		const isSafe = (el) => {
			if (!el?.isConnected) return false;
			if (el.tagName === 'A' || el.tagName === 'LISTVIEW-EDITOR') return false;
			if (el.classList?.contains?.('teq-inline') || el.classList?.contains?.('clickable')) return false;
			if (el.closest?.('.teq-inline, a, .item-drag-handle')) return false;
			return true;
		};

		const directLineDiv = widgetEl?.closest?.('.line-div') || (lineEl?.classList?.contains?.('line-div') ? lineEl : lineEl?.querySelector?.('.line-div'));
		if (isSafe(directLineDiv)) return directLineDiv;
		if (isSafe(lineEl)) return lineEl;
		const parent = widgetEl?.parentElement || null;
		if (isSafe(parent)) return parent;
		const listItem = (lineEl || widgetEl)?.closest?.('.listitem, .line-item, .ed-line') || null;
		if (isSafe(listItem)) return listItem;
		return null;
	};

	const dispatchSinglePointerClick = (target, x, y, opts = {}) => {
		if (!target?.isConnected || typeof PointerEvent === 'undefined') return false;
		const now = nowMs();
		const sameSpot = Math.abs(lastSyntheticClick.x - x) <= 8 && Math.abs(lastSyntheticClick.y - y) <= 8;
		if (!opts.bypassCooldown && sameSpot && !canDispatchSyntheticClick(lastSyntheticClick.at, now)) {
			return false;
		}

		try { window.getSelection?.()?.removeAllRanges?.(); } catch {}

		const ptrInit = {
			bubbles: true,
			cancelable: true,
			clientX: x,
			clientY: y,
			button: 0,
			buttons: 1,
			detail: 1,
			pointerId: 1,
			pointerType: 'mouse',
			isPrimary: true
		};

		withSyntheticGuard(() => {
			try {
				target.dispatchEvent(new PointerEvent('pointerdown', ptrInit));
				target.dispatchEvent(new PointerEvent('pointerup', { ...ptrInit, buttons: 0 }));
			} catch {}
		});

		lastSyntheticClick = { at: now, x, y };
		return true;
	};

	const stepCaretLeft = (panelEl = null) => {
		const target = focusVirtualInput(panelEl) || (typeof document !== 'undefined' ? document : null);
		if (!target?.dispatchEvent || typeof KeyboardEvent === 'undefined') return;
		const evInit = {
			key: 'ArrowLeft',
			code: 'ArrowLeft',
			keyCode: 37,
			which: 37,
			bubbles: true,
			cancelable: true,
			composed: true
		};
		withSyntheticGuard(() => {
			try {
				target.dispatchEvent(new KeyboardEvent('keydown', evInit));
				target.dispatchEvent(new KeyboardEvent('keyup', evInit));
			} catch {}
		});
	};

	const placeCaretAround = (widgetEl, side, opts = {}) => {
		cancelPending();
		if (!widgetEl?.isConnected || (side !== 'before' && side !== 'after')) {
			focusVirtualInput(opts.panelEl);
			return { placed: false, eqGeom: null, landing: null };
		}

		const eqGeom = readEquationGeometry(widgetEl);
		if (!eqGeom) {
			focusVirtualInput(opts.panelEl);
			return { placed: false, eqGeom: null, landing: null };
		}

		const viewportW = typeof window !== 'undefined' ? (window.innerWidth || 1024) : 1024;
		const landing = computeLandingPoint(eqGeom, eqGeom.lineRect, side, viewportW);
		const safeTarget = resolveSafeClickTarget(eqGeom.lineEl, widgetEl);

		let placed = false;
		if (safeTarget) {
			placed = dispatchSinglePointerClick(safeTarget, landing.x, landing.y, { bypassCooldown: Boolean(opts.bypassCooldown) });
		}

		try { window.getSelection?.()?.removeAllRanges?.(); } catch {}

		// Guarantee VirtualInput holds real keyboard focus synchronously (0ms)
		if (!isVirtualInputFocused()) {
			focusVirtualInput(opts.panelEl);
		}

		// Right-exit narrow-character (e.g. ' ') compensation:
		// 'sure' steps left synchronously at 0ms; 'maybe' verifies once on rAF
		if (placed && side === 'after') {
			const overshoot = classifyRightClickOvershoot(eqGeom, landing.x, eqGeom.fontSize);
			if (overshoot === 'sure') {
				stepCaretLeft(opts.panelEl);
			} else if (overshoot === 'maybe' && typeof requestAnimationFrame === 'function') {
				pendingVerifyRaf = requestAnimationFrame(() => {
					pendingVerifyRaf = null;
					if (opts.shouldCancel?.()) return;
					const caretDest = readDestinationCaret(opts.panelEl);
					if (needsNarrowCharStepBack(caretDest, eqGeom, 'after')) {
						stepCaretLeft(opts.panelEl);
					}
					onCaretPlaced();
				});
			}
		}

		onCaretPlaced();
		return { placed, eqGeom, landing };
	};

	const placeCaretAtPoint = (lineEl, x, y, opts = {}) => {
		cancelPending();
		const safeTarget = resolveSafeClickTarget(lineEl, null);
		let placed = false;
		if (safeTarget) {
			placed = dispatchSinglePointerClick(safeTarget, x, y, { bypassCooldown: Boolean(opts.bypassCooldown) });
		}
		try { window.getSelection?.()?.removeAllRanges?.(); } catch {}
		if (!isVirtualInputFocused()) {
			focusVirtualInput(opts.panelEl);
		}
		onCaretPlaced();
		return placed;
	};

	const setEditingChrome = (active) => {
		if (typeof document !== 'undefined' && document.body?.classList) {
			document.body.classList.toggle('teq-editing-active', Boolean(active));
		}
	};

	return {
		getVisibleCaret,
		readCaretDestination,
		readDestinationCaret,
		getNextSiblingCharRect,
		readEquationGeometry,
		readLineContext,
		findNeighborEquation,
		resolveVirtualInput,
		isVirtualInputFocused,
		focusVirtualInput,
		resolveSafeClickTarget,
		dispatchSinglePointerClick,
		stepCaretLeft,
		placeCaretAround,
		placeCaretAtPoint,
		setEditingChrome,
		cancelPending
	};
}
