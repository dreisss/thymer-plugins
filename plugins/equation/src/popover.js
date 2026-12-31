import { escapeHtml } from '../../../shared/thymer-ui/index.js';
import { highlightLatex } from './latex-catalog.js';
import { EQ_NEW_TOKEN } from './constants.js';
import {
	getEquationHref,
	encodeEquationUrl,
	decodeEquationUrl
} from './segments.js';
import { decidePopoverKey } from './cursor-core.js';
import { createThymerEditorBridge } from './thymer-editor-bridge.js';

const isMobileViewport = () => {
	try {
		return Boolean(typeof window !== 'undefined' && window.matchMedia?.('(hover: none), (max-width: 640px)')?.matches);
	} catch {
		return false;
	}
};

const QUICK_KEYS = [
	{ label: '\\', insert: '\\', cursorOffset: 0 },
	{ label: '{ }', insert: '{}', cursorOffset: -1 },
	{ label: '^', insert: '^{}', cursorOffset: -1 },
	{ label: '_', insert: '_{}', cursorOffset: -1 },
	{ label: 'a/b', insert: '\\frac{}{}', cursorOffset: -3 },
	{ label: '√', insert: '\\sqrt{}', cursorOffset: -1 },
	{ label: '∑', insert: '\\sum_{}^{}', cursorOffset: -4 },
	{ label: '∫', insert: '\\int_{}^{}', cursorOffset: -4 },
	{ label: '·', insert: '\\cdot ', cursorOffset: 0 },
	{ label: '±', insert: '\\pm ', cursorOffset: 0 },
	{ label: 'α', insert: '\\alpha ', cursorOffset: 0 },
	{ label: 'π', insert: '\\pi ', cursorOffset: 0 }
];

/**
 * Deep Popover & Session Controller for inline/block LaTeX equations.
 *
 * Explicit lifecycle phases: `'idle' | 'editing' | 'exiting' | 'disposed'`.
 *
 * Key focus & caret invariants:
 * 1. Never calls `prevFocus.blur()` before `textarea.focus()` on open (avoids Thymer's
 *    `shouldRecaptureFocus` fight; direct `textarea.focus()` yields a single clean blur
 *    with `relatedTarget === textarea`).
 * 2. Never calls `textarea.blur()` or removes `.teq-popover` BEFORE transferring focus
 *    to Thymer's `#virtualinput` on keyboard/`Done`/`Escape` exit — guaranteeing zero
 *    `document.activeElement === BODY` focus black-hole and zero dropped keystrokes.
 * 3. Uses `ThymerEditorBridge` (single-click `PointerEvent` on `.line-div`/`.listitem` +
 *    420ms double-click cooldown + synchronous narrow-char `' '` compensation).
 */
export function createEquationPopoverController(host, injectedBridge = null) {
	const bridge = injectedBridge || createThymerEditorBridge({
		getActivePanelEl: () => host.ui?.getActivePanel?.()?.getElement?.() || null,
		findLineElement: (el) => host.findLineElement?.(el) || el?.closest?.('.line-div, .listitem, .line-item, .ed-line') || el?.parentElement || null,
		findLineUnderCaret: (panelEl, caretEl) => host.findLineUnderCaret?.(panelEl, caretEl) || null,
		getLineTextMidY: (el) => host.getLineTextMidY?.(el) ?? ((el.getBoundingClientRect().top + el.getBoundingClientRect().bottom) / 2),
		onSyntheticChange: (active) => { host.isSyntheticPlacement = Boolean(active); },
		onCaretPlaced: () => host.syncCaretScale?.()
	});

	let phase = 'idle'; // 'idle' | 'editing' | 'exiting' | 'disposed'
	let activeSession = null;
	let lastClosedEq = null;
	let lastThymerFocusEl = null;
	let sessionEpoch = 0;

	const resolveLiveWidget = (s, finalLatex, okCommit) => {
		if (s.widgetEl?.isConnected) return s.widgetEl;
		const expectedHref = encodeEquationUrl(okCommit ? finalLatex : s.prevValidLatex);
		const panelEl = (s.panel || host.ui?.getActivePanel?.())?.getElement?.() || document;
		if (!panelEl?.querySelectorAll) return null;

		const pickFromList = (list) => {
			if (!list.length) return null;
			const exactIdx = list.filter((el) => /** @type {HTMLElement} */ (el).dataset?.teqIndex === String(s.occIndex));
			const pool = exactIdx.length > 0 ? exactIdx : list;
			if (pool.length === 1 || !s.anchorRect) return /** @type {HTMLElement} */ (pool[0]);
			let best = pool[0];
			let bestDist = Infinity;
			for (const el of pool) {
				const br = el.getBoundingClientRect();
				const dist = Math.abs(br.top - s.anchorRect.top) * 4 + Math.abs(br.left - s.anchorRect.left);
				if (dist < bestDist) {
					bestDist = dist;
					best = el;
				}
			}
			return /** @type {HTMLElement} */ (best);
		};

		if (s.lineEl?.isConnected && s.lineEl.querySelectorAll) {
			const inSameLine = Array.from(s.lineEl.querySelectorAll('.teq-inline')).filter(
				(el) => /** @type {HTMLElement} */ (el).dataset?.teqHref === expectedHref
			);
			if (inSameLine.length > 0) return pickFromList(inSameLine);
		}

		const allMatches = Array.from(panelEl.querySelectorAll('.teq-inline')).filter(
			(el) => /** @type {HTMLElement} */ (el).dataset?.teqHref === expectedHref
		);
		if (s.lineGuid && host.extractGuid) {
			const sameGuidMatches = allMatches.filter(
				(el) => host.extractGuid(host.findLineElement(el)) === s.lineGuid
			);
			if (sameGuidMatches.length > 0) return pickFromList(sameGuidMatches);
		}
		return pickFromList(allMatches);
	};

	const positionPopover = () => {
		const s = activeSession;
		if (!s) return;
		const { widgetEl, popoverEl } = s;
		if (!widgetEl?.isConnected || !popoverEl) return;

		const rect = widgetEl.getBoundingClientRect();
		const pop = popoverEl.getBoundingClientRect();
		const vv = typeof window !== 'undefined' ? window.visualViewport : null;
		const vpTop = vv ? vv.offsetTop : 0;
		const vpLeft = vv ? vv.offsetLeft : 0;
		const vpWidth = vv ? vv.width : (typeof window !== 'undefined' ? window.innerWidth : 1024);
		const vpHeight = vv ? vv.height : (typeof window !== 'undefined' ? window.innerHeight : 768);
		const isMobile = isMobileViewport();

		let top;
		if (isMobile) {
			top = Math.max(vpTop + 8, vpTop + vpHeight - pop.height - 8);
			const safeTop = vpTop + 56;
			const safeBottom = top - 16;
			if (rect.bottom > safeBottom || rect.top < safeTop) {
				let scroller = widgetEl.parentElement;
				while (scroller && scroller !== document.body) {
					const st = getComputedStyle(scroller);
					if (/(auto|scroll)/.test(st.overflowY) && scroller.scrollHeight > scroller.clientHeight + 4) break;
					scroller = scroller.parentElement;
				}
				const targetY = safeTop + Math.max(12, Math.min(80, (safeBottom - safeTop - rect.height) * 0.45));
				const delta = rect.top - targetY;
				if (Math.abs(delta) > 6) {
					if (scroller && scroller !== document.body) scroller.scrollTop += delta;
					else window.scrollBy?.(0, delta);
				}
			}
		} else {
			top = rect.bottom + 5;
			if (top + pop.height > vpTop + vpHeight - 10) {
				if (rect.top - pop.height - 5 >= vpTop + 8) {
					top = rect.top - pop.height - 5;
				} else {
					top = Math.max(vpTop + 8, vpTop + vpHeight - pop.height - 10);
				}
			}
		}

		const left = isMobile
			? Math.max(vpLeft + 8, Math.round(vpLeft + (vpWidth - pop.width) / 2))
			: Math.max(vpLeft + 8, Math.min(vpLeft + vpWidth - pop.width - 8, rect.left));
		popoverEl.style.top = `${Math.round(top)}px`;
		popoverEl.style.left = `${Math.round(left)}px`;
		s.posAC?.();
	};

	const teardownSessionDom = (s) => {
		if (!s) return;
		s.cleanupViewport?.();
		s.acContainerEl?.remove?.();
		s.popoverEl?.remove?.();
		bridge.setEditingChrome(false);
	};

	const openEquationByElement = (widgetEl, entryMode = 'click') => {
		if (phase === 'disposed' || host.unloaded || !widgetEl?.isConnected) return;
		const lineEl = host.findLineElement?.(widgetEl) || null;
		const href = getEquationHref(widgetEl);
		const fromHref = decodeEquationUrl(href);
		const latex = fromHref !== null
			? (fromHref === EQ_NEW_TOKEN ? '' : fromHref)
			: (widgetEl.dataset?.teqLatex || '');

		return openPopover({
			widgetEl,
			latex,
			isNew: fromHref === EQ_NEW_TOKEN,
			occIndex: Number(widgetEl.dataset?.teqIndex) || 0,
			lineEl,
			entryMode: fromHref === EQ_NEW_TOKEN ? 'new' : entryMode
		});
	};

	const openPopover = async ({ widgetEl, latex, isNew, occIndex, lineEl, entryMode = 'click' }) => {
		if (phase === 'disposed' || host.unloaded) return;
		const myOpenEpoch = ++sessionEpoch;

		if (!host.katex && host.ensureKaTeX) {
			await host.ensureKaTeX();
			if (phase === 'disposed' || host.unloaded || myOpenEpoch !== sessionEpoch) return;
		}
		if (activeSession) {
			await closePopover(true, 'none');
			if (phase === 'disposed' || host.unloaded || myOpenEpoch !== sessionEpoch) return;
		}
		if (!widgetEl?.isConnected) return;

		bridge.cancelPending();

		// Record previous editor focus WITHOUT calling prevFocus.blur() (calling blur() with
		// relatedTarget=null triggers Thymer's shouldRecaptureFocus loop; focusing our textarea
		// directly sends a single clean blur with relatedTarget=textarea).
		const prevFocus = /** @type {HTMLElement|null} */ (typeof document !== 'undefined' ? document.activeElement : null);
		const savedEditorFocus =
			prevFocus &&
			prevFocus !== document.body &&
			prevFocus !== document.documentElement &&
			!prevFocus.closest?.('.teq-popover, .teq-modal-backdrop')
				? prevFocus
				: lastThymerFocusEl;
		if (savedEditorFocus) lastThymerFocusEl = savedEditorFocus;

		if (entryMode === 'click') {
			try { window.getSelection?.()?.removeAllRanges?.(); } catch {}
		}

		const panel = host.ui?.getActivePanel?.() || null;
		const record = panel?.getActiveRecord?.() || null;

		const popover = document.createElement('div');
		popover.className = 'teq-popover';
		popover.setAttribute('role', 'dialog');
		popover.setAttribute('aria-label', 'Edit LaTeX equation');

		const row = document.createElement('div');
		row.className = 'teq-popover-row';

		const wrap = document.createElement('div');
		wrap.className = 'teq-editor-wrap';

		const backdrop = document.createElement('pre');
		backdrop.className = 'teq-hl-backdrop';
		backdrop.setAttribute('aria-hidden', 'true');

		const caretMirror = document.createElement('pre');
		caretMirror.className = 'teq-hl-backdrop teq-caret-mirror';
		caretMirror.setAttribute('aria-hidden', 'true');

		// Wrap `.teq-caret` inside `.listview-carets` so every Thymer theme's native
		// caret tokens, color, width, and animation apply seamlessly inside the editor.
		const caretLayer = document.createElement('div');
		caretLayer.className = 'teq-caret-layer listview-carets';
		caretLayer.setAttribute('aria-hidden', 'true');

		const caretEl = document.createElement('div');
		caretEl.className = 'teq-caret listview-caret listview-caret-self caret-blink';
		caretEl.setAttribute('aria-hidden', 'true');
		caretLayer.appendChild(caretEl);

		const textarea = document.createElement('textarea');
		textarea.className = 'teq-textarea tui-scroll';
		textarea.rows = 1;
		textarea.placeholder = 'E = mc^2';
		textarea.setAttribute('aria-label', 'LaTeX equation');
		textarea.spellcheck = false;
		textarea.autocomplete = 'off';
		textarea.setAttribute('autocapitalize', 'off');
		textarea.setAttribute('autocorrect', 'off');
		textarea.value = latex || '';

		wrap.appendChild(backdrop);
		wrap.appendChild(caretMirror);
		wrap.appendChild(textarea);
		wrap.appendChild(caretLayer);

		const doneBtn = document.createElement('button');
		doneBtn.type = 'button';
		doneBtn.className = 'teq-done-btn';
		doneBtn.innerHTML = '<span>Done</span><span>↵</span>';

		row.appendChild(wrap);
		row.appendChild(doneBtn);
		popover.appendChild(row);

		const errorBox = document.createElement('div');
		errorBox.className = 'teq-error-box';
		errorBox.style.display = 'none';
		popover.appendChild(errorBox);

		const mobileBar = document.createElement('div');
		mobileBar.className = 'teq-mobile-bar';
		for (const qk of QUICK_KEYS) {
			const kb = document.createElement('button');
			kb.type = 'button';
			kb.className = 'teq-mobile-key';
			kb.textContent = qk.label;
			let tapStart = null;
			kb.addEventListener('mousedown', (ev) => { ev.preventDefault(); });
			kb.addEventListener('pointerdown', (ev) => {
				tapStart = { x: ev.clientX, y: ev.clientY, scrollLeft: mobileBar.scrollLeft };
			}, { passive: true });
			kb.addEventListener('pointercancel', () => { tapStart = null; }, { passive: true });
			kb.addEventListener('pointerup', (ev) => {
				if (!tapStart) return;
				const dx = Math.abs(ev.clientX - tapStart.x);
				const dy = Math.abs(ev.clientY - tapStart.y);
				const ds = Math.abs(mobileBar.scrollLeft - tapStart.scrollLeft);
				tapStart = null;
				if (dx > 10 || dy > 10 || ds > 6) return;
				ev.preventDefault();
				ev.stopPropagation();
				const sPos = textarea.selectionStart;
				const ePos = textarea.selectionEnd;
				const val = textarea.value;
				textarea.value = val.slice(0, sPos) + qk.insert + val.slice(ePos);
				const nextPos = sPos + qk.insert.length + (qk.cursorOffset || 0);
				textarea.setSelectionRange(nextPos, nextPos);
				textarea.dispatchEvent(new Event('input', { bubbles: true }));
				textarea.focus({ preventScroll: true });
			});
			mobileBar.appendChild(kb);
		}
		popover.appendChild(mobileBar);

		document.body.appendChild(popover);

		const initialRect = widgetEl?.isConnected ? widgetEl.getBoundingClientRect() : null;
		const resolvedLineEl = lineEl || host.findLineElement?.(widgetEl) || null;
		const resolvedLineGuid = host.extractGuid?.(resolvedLineEl) || null;

		const session = {
			epoch: myOpenEpoch,
			panel,
			record,
			widgetEl,
			popoverEl: popover,
			backdropEl: backdrop,
			textareaEl: textarea,
			doneBtnEl: doneBtn,
			errorBoxEl: errorBox,
			acContainerEl: null,
			acDocEl: null,
			acButtons: [],
			acItems: [],
			acIndex: 0,
			acStart: 0,
			initialLatex: isNew ? EQ_NEW_TOKEN : (latex || ''),
			prevValidLatex: isNew ? '' : (latex || ''),
			isValid: true,
			occIndex,
			lineEl: resolvedLineEl,
			lineGuid: resolvedLineGuid,
			anchorRect: initialRect
				? { left: initialRect.left, top: initialRect.top, right: initialRect.right, bottom: initialRect.bottom }
				: null,
			entryMode: isNew ? 'new' : entryMode,
			prevFocus: savedEditorFocus || null,
			closing: false
		};

		activeSession = session;
		phase = 'editing';
		bridge.setEditingChrome(true);
		host.clearTallCaret?.();

		const isCurrent = () => activeSession === session && !session.closing && phase === 'editing';

		const syncCaret = (restartBlink = false) => {
			if (!isCurrent()) {
				caretEl.style.display = 'none';
				return;
			}
			const focused = document.activeElement === textarea;
			const start = textarea.selectionStart ?? 0;
			const end = textarea.selectionEnd ?? 0;
			if (!focused || start !== end) {
				caretEl.style.display = 'none';
				return;
			}
			if (textarea.clientWidth > 0) {
				caretMirror.style.width = `${textarea.clientWidth}px`;
			}
			const val = textarea.value || '';
			caretMirror.textContent = '';
			caretMirror.appendChild(document.createTextNode(val.slice(0, start)));
			const anchor = document.createElement('span');
			anchor.className = 'teq-caret-anchor';
			anchor.textContent = '\u200b';
			caretMirror.appendChild(anchor);
			caretMirror.appendChild(document.createTextNode(val.slice(start)));

			const wasHidden = caretEl.style.display === 'none' || !caretEl.style.display;
			const left = Math.max(0, (anchor.offsetLeft || 0) - (textarea.scrollLeft || 0));
			const top = Math.max(0, (anchor.offsetTop || 0) - (textarea.scrollTop || 0));
			const height = anchor.offsetHeight || 20;
			if (wasHidden) caretEl.style.transition = 'none';
			caretEl.style.left = `${left}px`;
			caretEl.style.top = `${top}px`;
			caretEl.style.height = `${height}px`;
			caretEl.style.display = 'block';
			if (wasHidden) {
				requestAnimationFrame(() => {
					if (isCurrent()) caretEl.style.transition = '';
				});
			}
			if (restartBlink) {
				caretEl.classList.remove('caret-blink');
				requestAnimationFrame(() => {
					if (isCurrent()) caretEl.classList.add('caret-blink');
				});
			}
		};

		const resize = () => {
			textarea.style.height = 'auto';
			const minH = isMobileViewport() ? 36 : 30;
			const h = Math.min(180, Math.max(minH, textarea.scrollHeight));
			textarea.style.height = `${h}px`;
			backdrop.style.height = `${h}px`;
			caretMirror.style.height = `${h}px`;
			backdrop.scrollTop = textarea.scrollTop;
			backdrop.scrollLeft = textarea.scrollLeft;
			syncCaret(false);
		};

		const closeAC = () => {
			session.acContainerEl?.remove?.();
			session.acContainerEl = null;
			session.acDocEl = null;
			session.acButtons = [];
			session.acItems = [];
			session.acIndex = 0;
		};

		const posAC = () => {
			const cont = session.acContainerEl;
			if (!cont || !popover.isConnected) return;
			const pr = popover.getBoundingClientRect();
			const cr = cont.getBoundingClientRect();
			const vv = typeof window !== 'undefined' ? window.visualViewport : null;
			const vpTop = vv ? vv.offsetTop : 0;
			const vpLeft = vv ? vv.offsetLeft : 0;
			const vpWidth = vv ? vv.width : (typeof window !== 'undefined' ? window.innerWidth : 1024);
			const vpHeight = vv ? vv.height : (typeof window !== 'undefined' ? window.innerHeight : 768);

			let top;
			if (isMobileViewport()) {
				const aboveTop = pr.top - cr.height - 6;
				if (aboveTop >= vpTop + 8) {
					top = aboveTop;
				} else {
					const maxAvailAbove = Math.max(100, pr.top - vpTop - 14);
					const menuEl = cont.querySelector('.teq-ac-menu');
					if (menuEl) menuEl.style.maxHeight = `${Math.round(maxAvailAbove)}px`;
					const updatedCr = cont.getBoundingClientRect();
					top = Math.max(vpTop + 8, pr.top - updatedCr.height - 6);
				}
			} else {
				top = pr.bottom + 5;
				if (top + cr.height > vpTop + vpHeight - 10) {
					top = Math.max(vpTop + 10, pr.top - cr.height - 5);
				}
			}
			const left = Math.max(vpLeft + 8, Math.min(vpLeft + vpWidth - cr.width - 8, pr.left));
			cont.style.top = `${Math.round(top)}px`;
			cont.style.left = `${Math.round(left)}px`;
		};
		session.posAC = posAC;

		const renderDocPanel = (docEl, item) => {
			if (!docEl || !item) return;
			const previewRes = host.renderKaTeX ? host.renderKaTeX(item.ex || item.cmd) : { ok: false };
			const previewHtml = previewRes.ok ? (previewRes.html || '') : escapeHtml(item.ex || item.cmd);
			docEl.innerHTML = `
				<div class="teq-doc-header">
					<span class="teq-doc-sig">${escapeHtml(item.cmd)}${escapeHtml(item.args || '')}</span>
					<span class="teq-doc-badge">${escapeHtml(item.cat)}</span>
				</div>
				<div class="teq-doc-desc">${escapeHtml(item.doc || '')}</div>
				<div class="teq-doc-preview">${previewHtml}</div>
				<div class="teq-doc-code">${escapeHtml(item.ex || item.insert)}</div>
			`;
		};

		let previewTimer = null;
		const renderPreviewVisual = () => {
			if (!isCurrent()) return;
			const w = session.widgetEl;
			const isBlock = w?.isConnected ? Boolean(host.isStandaloneEquationOnLine?.(w, session.lineEl)) : false;
			const res = w?.isConnected && host.updateWidgetVisual
				? host.updateWidgetVisual(w, textarea.value, true, null, isBlock)
				: (host.renderKaTeX ? host.renderKaTeX(textarea.value, null, isBlock) : { ok: true });
			session.isValid = Boolean(res?.ok);

			if (session.isValid) {
				errorBox.style.display = 'none';
				errorBox.innerHTML = '';
				doneBtn.disabled = false;
			} else {
				errorBox.style.display = 'block';
				errorBox.innerHTML = `<strong>Invalid equation:</strong> ${escapeHtml(res?.error || 'Syntax error')} <a class="teq-error-link" href="https://katex.org/docs/supported.html" target="_blank" rel="noopener noreferrer">Learn more</a>`;
				doneBtn.disabled = true;
			}
			positionPopover();
			posAC();
		};

		const flushPreview = () => {
			if (previewTimer !== null) {
				clearTimeout(previewTimer);
				previewTimer = null;
				renderPreviewVisual();
			}
		};
		const cancelPreview = () => {
			if (previewTimer !== null) {
				clearTimeout(previewTimer);
				previewTimer = null;
			}
		};
		session.flushPreview = flushPreview;
		session.cancelPreview = cancelPreview;

		const syncPreview = (immediate = true) => {
			if (!isCurrent()) return;
			backdrop.innerHTML = highlightLatex(textarea.value);
			resize();
			if (immediate || textarea.value.length <= 40) {
				cancelPreview();
				renderPreviewVisual();
				return;
			}
			cancelPreview();
			previewTimer = setTimeout(() => {
				previewTimer = null;
				renderPreviewVisual();
			}, 32);
		};

		const applyAC = (item) => {
			if (!isCurrent() || !item) return;
			const sPos = session.acStart;
			const ePos = textarea.selectionStart;
			textarea.value = textarea.value.slice(0, sPos) + item.insert + textarea.value.slice(ePos);
			const pos = sPos + item.cursor;
			textarea.setSelectionRange(pos, pos);
			closeAC();
			syncPreview(true);
			textarea.focus({ preventScroll: true });
			syncCaret(true);
		};

		const renderAC = () => {
			if (!isCurrent()) return;
			const items = session.acItems;
			if (!items.length) { closeAC(); return; }

			let cont = session.acContainerEl;
			if (!cont) {
				cont = document.createElement('div');
				cont.className = 'teq-ac-container';
				document.body.appendChild(cont);
				session.acContainerEl = cont;
			}
			cont.innerHTML = '';

			const menu = document.createElement('div');
			menu.className = 'teq-ac-menu tui-scroll';

			const head = document.createElement('div');
			head.className = 'teq-ac-head';
			head.innerHTML = '<span>Suggestions</span><span>Tab / ↵</span>';
			menu.appendChild(head);

			let docEl = null;
			if (host.settings?.showAutocompleteDocs !== false) {
				docEl = document.createElement('div');
				docEl.className = 'teq-ac-doc tui-scroll';
				renderDocPanel(docEl, items[session.acIndex] || items[0]);
			}

			const showHints = host.settings?.showInputHints !== false;
			const buttons = [];
			items.forEach((item, i) => {
				const b = document.createElement('button');
				b.type = 'button';
				b.className = `teq-ac-item${i === session.acIndex ? ' teq-ac-selected' : ''}`;
				const hintHtml = (showHints && item.args) ? `<span class="teq-ac-args">${escapeHtml(item.args)}</span>` : '';
				b.innerHTML = `<span class="teq-ac-left"><span class="teq-ac-cmd">${escapeHtml(item.cmd)}</span>${hintHtml}</span><span class="teq-ac-cat">${escapeHtml(item.cat)}</span>`;
				b.addEventListener('mouseenter', () => { if (docEl) renderDocPanel(docEl, item); });
				b.addEventListener('pointerdown', (ev) => {
					ev.preventDefault();
					ev.stopPropagation();
					applyAC(item);
				});
				menu.appendChild(b);
				buttons.push(b);
			});

			session.acDocEl = docEl;
			session.acButtons = buttons;
			cont.appendChild(menu);
			if (docEl) cont.appendChild(docEl);
			posAC();
			buttons[session.acIndex]?.scrollIntoView?.({ block: 'nearest' });
		};

		const updateACSelection = (prevIdx, nextIdx) => {
			const buttons = session.acButtons || [];
			if (!buttons.length) { renderAC(); return; }
			buttons[prevIdx]?.classList.remove('teq-ac-selected');
			const nextBtn = buttons[nextIdx];
			if (nextBtn) {
				nextBtn.classList.add('teq-ac-selected');
				nextBtn.scrollIntoView?.({ block: 'nearest' });
			}
			const item = session.acItems[nextIdx];
			if (session.acDocEl && item) renderDocPanel(session.acDocEl, item);
		};

		const updateAC = () => {
			if (!isCurrent() || textarea.selectionStart !== textarea.selectionEnd) { closeAC(); return; }
			const m = textarea.value.slice(0, textarea.selectionStart).match(/(\\[a-zA-Z]*(?:\{[a-zA-Z0-9_*]*)?)$/);
			if (!m) { closeAC(); return; }
			const q = m[1].toLowerCase();
			const acList = host.autocompleteList || [];
			const matches = [];
			for (let i = 0; i < acList.length; i++) {
				const c = acList[i];
				const lower = c.cmdLower || c.cmd.toLowerCase();
				if (lower.startsWith(q)) {
					matches.push(c);
					if (matches.length >= 12) break;
				}
			}
			if (!matches.length || (matches.length === 1 && (matches[0].cmdLower || matches[0].cmd.toLowerCase()) === q && matches[0].insert === matches[0].cmd)) {
				closeAC();
				return;
			}
			session.acItems = matches;
			session.acIndex = Math.min(session.acIndex, matches.length - 1);
			session.acStart = textarea.selectionStart - m[1].length;
			renderAC();
		};

		let userInteracted = false;
		const markInteracted = () => { userInteracted = true; };
		textarea.addEventListener('pointerdown', markInteracted, { passive: true });
		textarea.addEventListener('input', () => { userInteracted = true; syncPreview(false); updateAC(); syncCaret(true); });
		textarea.addEventListener('scroll', () => {
			backdrop.scrollTop = textarea.scrollTop;
			backdrop.scrollLeft = textarea.scrollLeft;
			syncCaret(false);
		}, { passive: true });
		textarea.addEventListener('keyup', () => syncCaret(true));
		textarea.addEventListener('click', () => syncCaret(true));
		textarea.addEventListener('focus', () => syncCaret(true));
		textarea.addEventListener('blur', () => { caretEl.style.display = 'none'; });

		textarea.addEventListener('keydown', (e) => {
			e.stopPropagation();

			// Synchronously flush any pending debounced preview before making commit/exit decisions
			if (e.key === 'Enter' || e.key === 'Escape' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
				flushPreview();
			}

			const decision = decidePopoverKey(
				{ key: e.key, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey },
				{ start: textarea.selectionStart ?? 0, end: textarea.selectionEnd ?? 0 },
				textarea.value || '',
				session.acItems?.length || 0,
				session.isValid
			);

			if (decision.kind === 'ac-move') {
				e.preventDefault();
				const n = session.acItems.length;
				const prev = session.acIndex;
				const next = (prev + decision.delta + n) % n;
				session.acIndex = next;
				updateACSelection(prev, next);
				return;
			}
			if (decision.kind === 'ac-apply') {
				e.preventDefault();
				applyAC(session.acItems[session.acIndex]);
				return;
			}
			if (decision.kind === 'ac-close') {
				e.preventDefault();
				closeAC();
				return;
			}
			if (decision.kind === 'noop') {
				e.preventDefault();
				return;
			}
			if (decision.kind === 'exit') {
				e.preventDefault();
				userInteracted = true;
				if (decision.side === 'delete') {
					cancelPreview();
					closePopover(true, 'before');
				} else {
					closePopover(decision.commit, decision.side);
				}
				return;
			}

			userInteracted = true;
			requestAnimationFrame(() => syncCaret(true));
		});

		doneBtn.addEventListener('mousedown', (e) => { e.preventDefault(); });
		doneBtn.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			flushPreview();
			if (session.isValid) closePopover(true, 'after');
		});

		syncPreview(true);
		positionPopover();

		const onViewportChange = () => positionPopover();
		const onDocSelectionChange = () => {
			if (document.activeElement === textarea) syncCaret(false);
		};
		document.addEventListener?.('selectionchange', onDocSelectionChange);
		if (typeof window !== 'undefined' && window.visualViewport) {
			window.visualViewport.addEventListener('resize', onViewportChange, { passive: true });
			window.visualViewport.addEventListener('scroll', onViewportChange, { passive: true });
		}
		session.cleanupViewport = () => {
			document.removeEventListener?.('selectionchange', onDocSelectionChange);
			window.visualViewport?.removeEventListener('resize', onViewportChange);
			window.visualViewport?.removeEventListener('scroll', onViewportChange);
		};

		// Focus textarea directly & select all existing LaTeX (0..len)
		const applyInitialSelection = () => {
			if (!isCurrent()) return;
			try { window.getSelection?.()?.removeAllRanges?.(); } catch {}
			textarea.focus({ preventScroll: true });
			if (!isNew && textarea.value.length > 0) {
				textarea.setSelectionRange(0, textarea.value.length);
			} else {
				textarea.setSelectionRange(textarea.value.length, textarea.value.length);
			}
			syncCaret(true);
			positionPopover();
		};

		applyInitialSelection();
		requestAnimationFrame(() => {
			if (!isCurrent()) return;
			if (!userInteracted && (document.activeElement !== textarea || (!isNew && textarea.value.length > 0 && (textarea.selectionStart !== 0 || textarea.selectionEnd !== textarea.value.length)))) {
				applyInitialSelection();
			} else {
				syncCaret(false);
				positionPopover();
			}
		});
		if (isNew) {
			setTimeout(() => {
				if (isCurrent() && !userInteracted && document.activeElement !== textarea) {
					applyInitialSelection();
				}
			}, 75);
		}
	};

	const closePopover = async (commit = true, exitSide = 'after', clickPoint = null) => {
		const s = activeSession;
		if (!s || s.closing) return;

		const myCloseEpoch = ++sessionEpoch;
		if (commit) s.flushPreview?.();
		else s.cancelPreview?.();
		s.closing = true;
		activeSession = null;
		phase = 'exiting';

		const finalLatex = (s.textareaEl?.value || '').trim();
		const okCommit = Boolean(commit && s.isValid);
		const empty = finalLatex.length === 0;
		const wasNew = s.initialLatex === EQ_NEW_TOKEN;
		const willDelete = (okCommit && empty) || (!okCommit && wasNew);
		const dirty = okCommit && !empty && finalLatex !== s.initialLatex;
		const kept = !willDelete;
		const panelEl = (s.panel || host.ui?.getActivePanel?.())?.getElement?.() || null;

		// Capture delete anchor BEFORE mutating DOM
		const deleteAnchor = s.widgetEl?.isConnected
			? (() => {
				const r = s.widgetEl.getBoundingClientRect();
				const lineEl = s.lineEl?.isConnected ? s.lineEl : host.findLineElement?.(s.widgetEl) || null;
				return {
					// r.left - 0.5 avoids Thymer's Ac(x) skipping over a narrow space immediately after a deleted equation
					x: Math.max(2, r.left - 0.5),
					y: host.getLineTextMidY?.(s.widgetEl) ?? ((r.top + r.bottom) / 2),
					lineEl
				};
			})()
			: null;

		// 1. Optimistically update the equation widget visual BEFORE measuring landing point
		if (kept && s.widgetEl?.isConnected) {
			const displayLatex = okCommit ? finalLatex : s.prevValidLatex;
			const newHref = encodeEquationUrl(displayLatex);
			const isBlock = Boolean(host.isStandaloneEquationOnLine?.(s.widgetEl, s.lineEl));
			s.widgetEl.dataset.teqLatex = displayLatex;
			if (okCommit) s.widgetEl.dataset.teqHref = newHref;
			s.widgetEl.dataset.teqDisplay = isBlock ? '1' : '0';
			host.updateWidgetVisual?.(s.widgetEl, displayLatex, false, null, isBlock);
			if (okCommit) host.recordEquationDimensions?.(s.widgetEl, newHref);
		}

		// 2. ATOMIC FOCUS HANDOFF (SYNCHRONOUS 0ms — BEFORE removing `.teq-popover`!)
		//    Because `textarea` is still mounted and focused when `placeCaretAround` / `focusVirtualInput`
		//    runs, focus moves straight from `textarea` -> `#virtualinput` with ZERO `BODY` black-hole!
		let placedSynchronously = false;
		if (exitSide === 'before' || exitSide === 'after') {
			if (kept) {
				const w = resolveLiveWidget(s, finalLatex, okCommit);
				if (w?.isConnected) {
					lastClosedEq = { widgetEl: w, side: exitSide };
					const res = bridge.placeCaretAround(w, exitSide, {
						panelEl,
						shouldCancel: () => phase !== 'idle' || myCloseEpoch !== sessionEpoch
					});
					placedSynchronously = res.placed;
				} else {
					lastClosedEq = null;
					bridge.focusVirtualInput(panelEl);
				}
			} else {
				lastClosedEq = null;
				// Deleting empty equation: hold focus on VirtualInput immediately during async delete
				bridge.focusVirtualInput(panelEl);
			}
		} else if (exitSide === 'click') {
			lastClosedEq = null;
			// Do NOT blur textarea or steal focus; let Thymer's own pointerdown take focus cleanly
		} else {
			lastClosedEq = null;
		}

		// 3. Tear down popover DOM now that focus has already moved cleanly off textarea
		teardownSessionDom(s);
		if (phase === 'exiting') phase = 'idle';

		// 4. Async persistence (ONLY when actually mutating/deleting the equation)
		if (willDelete) {
			try {
				await host.persistEquation?.(s, '', true);
			} catch (err) {
				console.error('[Equation] Failed to delete equation:', err);
			}
			if (phase === 'disposed' || host.unloaded) return;
			host.hydrateAll?.();

			if (myCloseEpoch === sessionEpoch && (exitSide === 'before' || exitSide === 'after') && deleteAnchor) {
				const targetLine = deleteAnchor.lineEl?.isConnected ? deleteAnchor.lineEl : panelEl;
				bridge.placeCaretAtPoint(targetLine, deleteAnchor.x, deleteAnchor.y, {
					panelEl,
					bypassCooldown: true
				});
			}
			return;
		}

		if (dirty) {
			try {
				await host.persistEquation?.(s, finalLatex, false);
			} catch (err) {
				console.error('[Equation] Failed to save equation:', err);
			}
			if (phase === 'disposed' || host.unloaded) return;
			host.hydrateAll?.();

			// Promote full-width equation to its own line if it grew to fill the line alongside other text
			let didSplitLine = false;
			if (myCloseEpoch === sessionEpoch) {
				const preSplitWidget = resolveLiveWidget(s, finalLatex, true);
				if (preSplitWidget?.isConnected && host.promoteFullWidthEquationToOwnLine) {
					const splitRes = await host.promoteFullWidthEquationToOwnLine(preSplitWidget, s);
					if (splitRes?.eqLineGuid) {
						didSplitLine = true;
						s.lineGuid = splitRes.eqLineGuid;
						s.occIndex = 0;
						s.widgetEl = null;
						s.lineEl = null;
					}
				}
			}

			if (phase === 'disposed' || host.unloaded || myCloseEpoch !== sessionEpoch) return;

			if (exitSide === 'before' || exitSide === 'after') {
				if (didSplitLine || !placedSynchronously) {
					const afterWidget = resolveLiveWidget(s, finalLatex, true);
					if (afterWidget?.isConnected) {
						lastClosedEq = { widgetEl: afterWidget, side: exitSide };
						bridge.placeCaretAround(afterWidget, exitSide, {
							panelEl,
							bypassCooldown: true,
							shouldCancel: () => phase !== 'idle' || myCloseEpoch !== sessionEpoch
						});
					} else if (!bridge.isVirtualInputFocused()) {
						bridge.focusVirtualInput(panelEl);
					}
				} else {
					// Keep VirtualInput focused without dispatching a second click inside 420ms
					if (!bridge.isVirtualInputFocused()) {
						bridge.focusVirtualInput(panelEl);
					}
					host.syncCaretScale?.();
				}
			} else if (exitSide === 'click' && didSplitLine && clickPoint && typeof clickPoint.x === 'number' && typeof clickPoint.y === 'number') {
				const clickedInsideEditor = panelEl && clickPoint.target && panelEl.contains(clickPoint.target) &&
					!clickPoint.target.closest?.('button, a, input, textarea, select, [role="button"]');
				if (clickedInsideEditor) {
					const targetLine = host.findLineElement?.(clickPoint.target) || clickPoint.target;
					bridge.placeCaretAtPoint(targetLine, clickPoint.x, clickPoint.y, { panelEl, bypassCooldown: true });
				}
			}
		}
	};

	const dispose = () => {
		phase = 'disposed';
		sessionEpoch++;
		bridge.cancelPending();
		const s = activeSession;
		activeSession = null;
		lastClosedEq = null;
		if (s) {
			s.closing = true;
			s.cancelPreview?.();
			teardownSessionDom(s);
		}
		bridge.setEditingChrome(false);
	};

	return {
		bridge,
		openEquationByElement,
		openPopover,
		positionPopover,
		closePopover,
		dispose,
		getPhase: () => phase,
		getActiveSession: () => activeSession,
		getLastClosedEquation: () => lastClosedEq,
		setLastClosedEquation: (value) => { lastClosedEq = value; },
		getLastThymerFocus: () => lastThymerFocusEl,
		setLastThymerFocus: (value) => { lastThymerFocusEl = value; },
		// Clean bridge delegates for non-session callers ($...$ conversion, full-width line split)
		placeThymerCaretAround: (widgetEl, side, _savedFocus, opts) => bridge.placeCaretAround(widgetEl, side, opts),
		placeThymerCaretAtPoint: (x, y, fallbackContainer) => bridge.placeCaretAtPoint(fallbackContainer, x, y),
		dispatchSingleSyntheticClick: (container, x, y) => bridge.dispatchSinglePointerClick(container, x, y, { bypassCooldown: true }),
		restoreThymerEditorFocus: (panelEl) => bridge.focusVirtualInput(panelEl),
		getNextSiblingStartRect: (widgetEl) => bridge.getNextSiblingCharRect(widgetEl),
		findNeighborEquation: (widgetEl, side) => bridge.findNeighborEquation(widgetEl, side)
	};
}
