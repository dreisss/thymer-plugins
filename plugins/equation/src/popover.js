import { escapeHtml } from '../../../shared/thymer-ui/index.js';
import { highlightLatex } from './latex-catalog.js';
import { EQ_NEW_TOKEN, EQ_SELECTOR } from './constants.js';
import {
	getEquationHref,
	encodeEquationUrl,
	decodeEquationUrl
} from './segments.js';

const isMobileViewport = () => {
	try {
		return Boolean(typeof window !== 'undefined' && window.matchMedia?.('(hover: none), (max-width: 640px)')?.matches);
	} catch {
		return false;
	}
};

const popoverImpl = {
	// =========================================================================
	// 6. POPOVER NATIVO + SYNTAX HIGHLIGHTING + AUTOCOMPLETE COM DOCUMENTAÇÃO
	// =========================================================================

	openEquationByElement(widgetEl, entryMode = 'click') {
		const lineEl = this.findLineElement(widgetEl);
		const href = getEquationHref(widgetEl);
		const fromHref = decodeEquationUrl(href);
		const latex = fromHref !== null
			? (fromHref === EQ_NEW_TOKEN ? '' : fromHref)
			: (widgetEl.dataset.teqLatex || '');

		this.openPopover({
			widgetEl,
			latex,
			isNew: fromHref === EQ_NEW_TOKEN,
			occIndex: Number(widgetEl.dataset.teqIndex) || 0,
			lineEl,
			entryMode: fromHref === EQ_NEW_TOKEN ? 'new' : entryMode
		});
	},

	async openPopover({ widgetEl, latex, isNew, occIndex, lineEl, entryMode = 'click' }) {
		if (!this.katex) await this.ensureKaTeX();
		if (this.unloaded) return;
		if (this.activeSession) await this.closePopover(true, 'none');

		// Salva o elemento de foco real do editor do Thymer antes de focar o popover
		const prevFocus = /** @type {HTMLElement|null} */ (document.activeElement);
		const savedEditorFocus =
			prevFocus &&
			prevFocus !== document.body &&
			prevFocus !== document.documentElement &&
			!prevFocus.closest?.('.teq-popover, .teq-modal-backdrop')
				? prevFocus
				: this.lastThymerFocusEl;
		if (savedEditorFocus) this.lastThymerFocusEl = savedEditorFocus;

		// Ao entrar por clique do mouse, limpa seleção para evitar drag-selection ao redor;
		// ao entrar por teclado (← / →), preserva o estado interno de cursor do Thymer para sair nativamente!
		if (entryMode === 'click') {
			try { window.getSelection()?.removeAllRanges(); } catch {}
		}
		if (prevFocus && prevFocus !== document.body && prevFocus !== document.documentElement) {
			try { prevFocus.blur(); } catch {}
		}

		const panel = this.ui.getActivePanel();
		const record = panel?.getActiveRecord() || null;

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

		const caretEl = document.createElement('div');
		caretEl.className = 'teq-caret listview-caret listview-caret-self caret-blink';
		caretEl.setAttribute('aria-hidden', 'true');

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
		wrap.appendChild(caretEl);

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

		// Barra rápida de símbolos LaTeX (visível apenas em mobile/touch via CSS)
		const mobileBar = document.createElement('div');
		mobileBar.className = 'teq-mobile-bar';
		const quickKeys = [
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
		for (const qk of quickKeys) {
			const kb = document.createElement('button');
			kb.type = 'button';
			kb.className = 'teq-mobile-key';
			kb.textContent = qk.label;
			let tapStart = null;
			kb.addEventListener('mousedown', (ev) => {
				// Prevent stealing focus from textarea on mouse click without blocking touch scroll
				ev.preventDefault();
			});
			kb.addEventListener('pointerdown', (ev) => {
				tapStart = {
					x: ev.clientX,
					y: ev.clientY,
					scrollLeft: mobileBar.scrollLeft
				};
			}, { passive: true });
			kb.addEventListener('pointercancel', () => {
				tapStart = null;
			}, { passive: true });
			kb.addEventListener('pointerup', (ev) => {
				if (!tapStart) return;
				const dx = Math.abs(ev.clientX - tapStart.x);
				const dy = Math.abs(ev.clientY - tapStart.y);
				const ds = Math.abs(mobileBar.scrollLeft - tapStart.scrollLeft);
				tapStart = null;
				// Ignore swipe/scroll gestures on the horizontal quick bar
				if (dx > 10 || dy > 10 || ds > 6) return;
				ev.preventDefault();
				ev.stopPropagation();
				const s = textarea.selectionStart;
				const e = textarea.selectionEnd;
				const val = textarea.value;
				textarea.value = val.slice(0, s) + qk.insert + val.slice(e);
				const nextPos = s + qk.insert.length + (qk.cursorOffset || 0);
				textarea.setSelectionRange(nextPos, nextPos);
				textarea.dispatchEvent(new Event('input', { bubbles: true }));
				textarea.focus({ preventScroll: true });
			});
			mobileBar.appendChild(kb);
		}
		popover.appendChild(mobileBar);

		document.body.appendChild(popover);

		const initialRect = widgetEl?.isConnected ? widgetEl.getBoundingClientRect() : null;
		const resolvedLineEl = lineEl || this.findLineElement(widgetEl);
		const resolvedLineGuid = this.extractGuid(resolvedLineEl);

		this.activeSession = {
			panel,
			record,
			widgetEl,
			popoverEl: popover,
			backdropEl: backdrop,
			textareaEl: textarea,
			doneBtnEl: doneBtn,
			errorBoxEl: errorBox,
			acContainerEl: null,
			acItems: [],
			acIndex: 0,
			acStart: 0,
			initialLatex: isNew ? EQ_NEW_TOKEN : latex,
			prevValidLatex: isNew ? '' : latex,
			isValid: true,
			occIndex,
			lineEl: resolvedLineEl,
			lineGuid: resolvedLineGuid,
			anchorRect: initialRect ? { left: initialRect.left, top: initialRect.top, right: initialRect.right, bottom: initialRect.bottom } : null,
			entryMode: isNew ? 'new' : entryMode,
			prevFocus: savedEditorFocus || null,
			closing: false
		};

		document.body.classList.add('teq-editing-active');
		this.clearTallCaret();

		const syncCaret = (restartBlink = false) => {
			if (!this.activeSession || this.activeSession.textareaEl !== textarea || this.activeSession.closing) {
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
					if (this.activeSession?.textareaEl === textarea) caretEl.style.transition = '';
				});
			}
			if (restartBlink) {
				caretEl.classList.remove('caret-blink');
				requestAnimationFrame(() => {
					if (this.activeSession?.textareaEl === textarea && !this.activeSession.closing) {
						caretEl.classList.add('caret-blink');
					}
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
			if (!this.activeSession) return;
			this.activeSession.acContainerEl?.remove();
			this.activeSession.acContainerEl = null;
			this.activeSession.acDocEl = null;
			this.activeSession.acButtons = [];
			this.activeSession.acItems = [];
			this.activeSession.acIndex = 0;
		};

		const posAC = () => {
			const cont = this.activeSession?.acContainerEl;
			if (!cont || !popover.isConnected) return;
			const pr = popover.getBoundingClientRect();
			const cr = cont.getBoundingClientRect();
			const vv = typeof window !== 'undefined' ? window.visualViewport : null;
			const vpTop = vv ? vv.offsetTop : 0;
			const vpLeft = vv ? vv.offsetLeft : 0;
			const vpWidth = vv ? vv.width : window.innerWidth;
			const vpHeight = vv ? vv.height : window.innerHeight;

			let top;
			if (isMobileViewport()) {
				// On mobile, always place suggestions ABOVE the popover so they stay clear of the virtual keyboard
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

		if (this.activeSession) {
			this.activeSession.posAC = posAC;
		}

		const applyAC = (item) => {
			if (!this.activeSession || !item) return;
			const s = this.activeSession.acStart;
			const e = textarea.selectionStart;
			textarea.value = textarea.value.slice(0, s) + item.insert + textarea.value.slice(e);
			const pos = s + item.cursor;
			textarea.setSelectionRange(pos, pos);
			closeAC();
			syncPreview();
			textarea.focus({ preventScroll: true });
			syncCaret(true);
		};

		const renderDocPanel = (docEl, item) => {
			if (!docEl || !item) return;
			const previewRes = this.renderKaTeX(item.ex || item.cmd);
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

		const renderAC = () => {
			if (!this.activeSession) return;
			const items = this.activeSession.acItems;
			if (!items.length) { closeAC(); return; }

			let cont = this.activeSession.acContainerEl;
			if (!cont) {
				cont = document.createElement('div');
				cont.className = 'teq-ac-container';
				document.body.appendChild(cont);
				this.activeSession.acContainerEl = cont;
			}
			cont.innerHTML = '';

			const menu = document.createElement('div');
			menu.className = 'teq-ac-menu tui-scroll';

			const head = document.createElement('div');
			head.className = 'teq-ac-head';
			head.innerHTML = '<span>Suggestions</span><span>Tab / ↵</span>';
			menu.appendChild(head);

			let docEl = null;
			if (this.settings.showAutocompleteDocs !== false) {
				docEl = document.createElement('div');
				docEl.className = 'teq-ac-doc tui-scroll';
				renderDocPanel(docEl, items[this.activeSession.acIndex] || items[0]);
			}

			const showHints = this.settings.showInputHints !== false;
			const buttons = [];

			items.forEach((item, i) => {
				const b = document.createElement('button');
				b.type = 'button';
				b.className = `teq-ac-item${i === this.activeSession.acIndex ? ' teq-ac-selected' : ''}`;
				const hintHtml = (showHints && item.args) ? `<span class="teq-ac-args">${escapeHtml(item.args)}</span>` : '';
				b.innerHTML = `<span class="teq-ac-left"><span class="teq-ac-cmd">${escapeHtml(item.cmd)}</span>${hintHtml}</span><span class="teq-ac-cat">${escapeHtml(item.cat)}</span>`;
				b.addEventListener('mouseenter', () => {
					if (docEl) renderDocPanel(docEl, item);
				});
				b.addEventListener('pointerdown', (ev) => {
					ev.preventDefault();
					ev.stopPropagation();
					applyAC(item);
				});
				menu.appendChild(b);
				buttons.push(b);
			});

			this.activeSession.acDocEl = docEl;
			this.activeSession.acButtons = buttons;

			cont.appendChild(menu);
			if (docEl) cont.appendChild(docEl);

			posAC();
			buttons[this.activeSession.acIndex]?.scrollIntoView?.({ block: 'nearest' });
		};

		const updateACSelection = (prevIdx, nextIdx) => {
			if (!this.activeSession) return;
			const buttons = this.activeSession.acButtons || [];
			if (!buttons.length) { renderAC(); return; }
			buttons[prevIdx]?.classList.remove('teq-ac-selected');
			const nextBtn = buttons[nextIdx];
			if (nextBtn) {
				nextBtn.classList.add('teq-ac-selected');
				nextBtn.scrollIntoView?.({ block: 'nearest' });
			}
			const item = this.activeSession.acItems[nextIdx];
			if (this.activeSession.acDocEl && item) {
				renderDocPanel(this.activeSession.acDocEl, item);
			}
		};

		const updateAC = () => {
			if (!this.activeSession || textarea.selectionStart !== textarea.selectionEnd) { closeAC(); return; }
			const m = textarea.value.slice(0, textarea.selectionStart).match(/(\\[a-zA-Z]*(?:\{[a-zA-Z0-9_*]*)?)$/);
			if (!m) { closeAC(); return; }
			const q = m[1].toLowerCase();
			const matches = [];
			for (let i = 0; i < this.autocompleteList.length; i++) {
				const c = this.autocompleteList[i];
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
			this.activeSession.acItems = matches;
			this.activeSession.acIndex = Math.min(this.activeSession.acIndex, matches.length - 1);
			this.activeSession.acStart = textarea.selectionStart - m[1].length;
			renderAC();
		};

		let previewTimer = null;

		const renderPreviewVisual = () => {
			if (!this.activeSession || this.activeSession.textareaEl !== textarea) return;
			const w = this.activeSession.widgetEl;
			const isBlock = w?.isConnected ? this.isStandaloneEquationOnLine(w, this.activeSession.lineEl) : false;
			const res = w?.isConnected
				? this.updateWidgetVisual(w, textarea.value, true, null, isBlock)
				: this.renderKaTeX(textarea.value, null, isBlock);
			this.activeSession.isValid = res.ok;

			if (res.ok) {
				errorBox.style.display = 'none';
				errorBox.innerHTML = '';
				doneBtn.disabled = false;
			} else {
				errorBox.style.display = 'block';
				errorBox.innerHTML = `<strong>Invalid equation:</strong> ${escapeHtml(res.error || 'Syntax error')} <a class="teq-error-link" href="https://katex.org/docs/supported.html" target="_blank" rel="noopener noreferrer">Learn more</a>`;
				doneBtn.disabled = true;
			}
			this.positionPopover();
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

		this.activeSession.flushPreview = flushPreview;
		this.activeSession.cancelPreview = cancelPreview;

		const syncPreview = (immediate = true) => {
			if (!this.activeSession || this.activeSession.textareaEl !== textarea) return;
			backdrop.innerHTML = highlightLatex(textarea.value);
			resize();
			// Equações curtas ou chamadas explícitas renderizam sincronamente;
			// equações longas durante digitação rápida usam debounce leve (32ms) para manter 60fps no mobile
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

			if (this.activeSession?.acItems?.length > 0) {
				if (e.key === 'ArrowDown') {
					e.preventDefault();
					const prev = this.activeSession.acIndex;
					const next = (prev + 1) % this.activeSession.acItems.length;
					this.activeSession.acIndex = next;
					updateACSelection(prev, next);
					return;
				}
				if (e.key === 'ArrowUp') {
					e.preventDefault();
					const n = this.activeSession.acItems.length;
					const prev = this.activeSession.acIndex;
					const next = (prev - 1 + n) % n;
					this.activeSession.acIndex = next;
					updateACSelection(prev, next);
					return;
				}
				if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) {
					e.preventDefault();
					applyAC(this.activeSession.acItems[this.activeSession.acIndex]);
					return;
				}
				if (e.key === 'Escape') {
					e.preventDefault();
					closeAC();
					return;
				}
			}

			if (e.key === 'Enter' && !e.shiftKey) {
				e.preventDefault();
				flushPreview();
				if (this.activeSession?.isValid) this.closePopover(true, 'after');
				return;
			}

			// Esc sai e devolve o cursor para DEPOIS (ao final) do bloco de equação, igual à seta direita
			if (e.key === 'Escape') {
				e.preventDefault();
				flushPreview();
				this.closePopover(Boolean(this.activeSession?.isValid && textarea.value.trim().length > 0), 'after');
				return;
			}

			// ← no início absoluto sai para ANTES do bloco
			if (e.key === 'ArrowLeft' && !e.shiftKey && !e.ctrlKey && !e.metaKey && textarea.selectionStart === 0 && textarea.selectionEnd === 0) {
				e.preventDefault();
				flushPreview();
				this.closePopover(Boolean(this.activeSession?.isValid), 'before');
				return;
			}

			// → no final absoluto sai para DEPOIS do bloco
			if (e.key === 'ArrowRight' && !e.shiftKey && !e.ctrlKey && !e.metaKey && textarea.selectionStart === textarea.value.length && textarea.selectionEnd === textarea.value.length) {
				e.preventDefault();
				flushPreview();
				this.closePopover(Boolean(this.activeSession?.isValid), 'after');
				return;
			}

			if (e.key === 'Backspace' && textarea.value.length === 0) {
				userInteracted = true;
				e.preventDefault();
				cancelPreview();
				this.closePopover(true, 'before');
				return;
			}

			userInteracted = true;
			requestAnimationFrame(() => syncCaret(true));
		});

		doneBtn.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			flushPreview();
			if (this.activeSession?.isValid) this.closePopover(true, 'after');
		});

		syncPreview();
		this.positionPopover();

		const onViewportChange = () => this.positionPopover();
		const onDocSelectionChange = () => {
			if (document.activeElement === textarea) syncCaret(false);
		};
		document.addEventListener?.('selectionchange', onDocSelectionChange);
		if (typeof window !== 'undefined' && window.visualViewport) {
			window.visualViewport.addEventListener('resize', onViewportChange, { passive: true });
			window.visualViewport.addEventListener('scroll', onViewportChange, { passive: true });
		}
		if (this.activeSession) {
			this.activeSession.cleanupViewport = () => {
				document.removeEventListener?.('selectionchange', onDocSelectionChange);
				window.visualViewport?.removeEventListener('resize', onViewportChange);
				window.visualViewport?.removeEventListener('scroll', onViewportChange);
			};
		}

		// 2º move o foco exclusivamente para o textarea e só então seleciona o conteúdo interno
		const applyInitialSelection = () => {
			if (!this.activeSession || this.activeSession.textareaEl !== textarea || this.activeSession.closing) return;
			try { window.getSelection()?.removeAllRanges(); } catch {}
			textarea.focus({ preventScroll: true });
			if (!isNew && textarea.value.length > 0) {
				textarea.setSelectionRange(0, textarea.value.length);
			} else {
				textarea.setSelectionRange(textarea.value.length, textarea.value.length);
			}
			syncCaret(true);
			this.positionPopover();
		};

		applyInitialSelection();
		requestAnimationFrame(() => {
			if (!this.activeSession || this.activeSession.textareaEl !== textarea || this.activeSession.closing) return;
			if (!userInteracted && (document.activeElement !== textarea || (!isNew && textarea.value.length > 0 && (textarea.selectionStart !== 0 || textarea.selectionEnd !== textarea.value.length)))) {
				applyInitialSelection();
			} else {
				syncCaret(false);
				this.positionPopover();
			}
		});
		if (isNew) {
			setTimeout(() => {
				if (this.activeSession?.textareaEl === textarea && !this.activeSession.closing && document.activeElement !== textarea) {
					applyInitialSelection();
				}
			}, 75);
		}
	},

	positionPopover() {
		if (!this.activeSession) return;
		const { widgetEl, popoverEl } = this.activeSession;
		if (!widgetEl?.isConnected || !popoverEl) return;

		const rect = widgetEl.getBoundingClientRect();
		const pop = popoverEl.getBoundingClientRect();
		const vv = typeof window !== 'undefined' ? window.visualViewport : null;
		const vpTop = vv ? vv.offsetTop : 0;
		const vpLeft = vv ? vv.offsetLeft : 0;
		const vpWidth = vv ? vv.width : window.innerWidth;
		const vpHeight = vv ? vv.height : window.innerHeight;
		const isMobile = isMobileViewport();

		let top;
		if (isMobile) {
			// Anchor popover cleanly above the mobile virtual keyboard
			top = Math.max(vpTop + 8, vpTop + vpHeight - pop.height - 8);
			// Ensure the rendered equation stays clearly visible ABOVE the popover
			const safeTop = vpTop + 56;
			const safeBottom = top - 16;
			if (rect.bottom > safeBottom || rect.top < safeTop) {
				let scroller = widgetEl.parentElement;
				while (scroller && scroller !== document.body) {
					const st = getComputedStyle(scroller);
					if (/(auto|scroll)/.test(st.overflowY) && scroller.scrollHeight > scroller.clientHeight + 4) {
						break;
					}
					scroller = scroller.parentElement;
				}
				const targetY = safeTop + Math.max(12, Math.min(80, (safeBottom - safeTop - rect.height) * 0.45));
				const delta = rect.top - targetY;
				if (Math.abs(delta) > 6) {
					if (scroller && scroller !== document.body) {
						scroller.scrollTop += delta;
					} else {
						window.scrollBy(0, delta);
					}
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
		this.activeSession.posAC?.();
	},

	/**
	 * Dispara estritamente UM único clique sintético (nunca `pointerdown` + `mousedown` duplicados):
	 * em navegadores reais, se o app chama `preventDefault()` em `pointerdown` (ou já move o caret),
	 * o `mousedown` é suprimido. Disparar ambos incondicionalmente fazia o Thymer receber 2 cliques em 0ms
	 * (double-click), selecionando toda a palavra colada ao bloco!
	 */
	dispatchSingleSyntheticClick(container, px, py) {
		if (!container?.isConnected) return;
		const panelEl = this.ui.getActivePanel()?.getElement() || null;
		const beforeCaret = this.getVisibleCaret(panelEl);
		const beforeRect = beforeCaret ? beforeCaret.getBoundingClientRect() : null;

		try { window.getSelection()?.removeAllRanges(); } catch {}
		this.isSyntheticPlacement = true;
		try {
			const mouseInit = { bubbles: true, cancelable: true, clientX: px, clientY: py, button: 0, buttons: 1, detail: 1 };
			const ptrInit = { ...mouseInit, pointerId: 1, pointerType: 'mouse', isPrimary: true };

			const pdNotPrevented = container.dispatchEvent(new PointerEvent('pointerdown', ptrInit));
			container.dispatchEvent(new PointerEvent('pointerup', { ...ptrInit, buttons: 0 }));

			const afterCaret = this.getVisibleCaret(panelEl);
			const afterRect = afterCaret ? afterCaret.getBoundingClientRect() : null;
			const caretMoved = Boolean(
				beforeRect &&
				afterRect &&
				(Math.abs(beforeRect.left - afterRect.left) > 1 || Math.abs(beforeRect.top - afterRect.top) > 1)
			);

			if (pdNotPrevented && !caretMoved) {
				container.dispatchEvent(new MouseEvent('mousedown', mouseInit));
				container.dispatchEvent(new MouseEvent('mouseup', { ...mouseInit, buttons: 0 }));
				container.dispatchEvent(new MouseEvent('click', { ...mouseInit, buttons: 0 }));
			}
		} catch {} finally {
			this.isSyntheticPlacement = false;
		}
	},

	placeThymerCaretAtPoint(x, y, fallbackContainer = null) {
		let target = document.elementFromPoint(x, y);
		if (target?.closest?.('.teq-popover, .teq-ac-container, button, input, textarea, select')) return;

		// Quando há dois blocos LaTeX encostados ([eq1][eq2]), o ponto logo após eq1 (ou antes de eq2)
		// cai em cima do bloco vizinho (.teq-inline / <a>). Despachamos no container da linha (pai)
		// mantendo exatamente as coordenadas (x, y) para o Thymer posicionar o caret visível entre os dois.
		if (!target || target.closest?.('.teq-inline, a')) {
			if (!fallbackContainer || !fallbackContainer.isConnected) return;
			target = fallbackContainer;
		}

		this.dispatchSingleSyntheticClick(target, x, y);
	},

	/**
	 * Mede o retângulo do primeiro caractere imediatamente após `widgetEl` na mesma linha.
	 * Para imediatamente se encontrar outro bloco `.teq-inline` antes de qualquer texto (preservando `[eq1][eq2]`).
	 */
	getNextSiblingStartRect(widgetEl) {
		const lineEl = this.findLineElement(widgetEl);
		if (!lineEl || !widgetEl?.isConnected) return null;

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
			const pos = widgetEl.compareDocumentPosition(node);
			if (!(pos & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
			if (node.nodeType === 1) return null; // Outro bloco LaTeX está imediatamente à direita
			range.setStart(node, 0);
			range.setEnd(node, 1);
			const nr = range.getBoundingClientRect();
			if (nr.height > 0) return nr;
		}
		return null;
	},

	/**
	 * Mede o retângulo do último caractere imediatamente ANTES de `widgetEl` na mesma linha.
	 * Reseta se houver outro bloco `.teq-inline` entre o texto e `widgetEl` (preservando `[eq1][eq2]`).
	 */
	getPrevSiblingEndRect(widgetEl) {
		const lineEl = this.findLineElement(widgetEl);
		if (!lineEl || !widgetEl?.isConnected) return null;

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
		let lastRect = null;
		let node;
		while ((node = walker.nextNode())) {
			const pos = widgetEl.compareDocumentPosition(node);
			if (!(pos & Node.DOCUMENT_POSITION_PRECEDING)) continue;
			if (node.nodeType === 1) {
				lastRect = null; // Outro bloco LaTeX aparece depois do texto anterior
				continue;
			}
			const len = node.nodeValue.length;
			range.setStart(node, Math.max(0, len - 1));
			range.setEnd(node, len);
			const nr = range.getBoundingClientRect();
			if (nr.height > 0) lastRect = nr;
		}
		return lastRect;
	},

	/**
	 * Devolve foco de teclado real ao elemento editável do Thymer para que digitar texto
	 * funcione imediatamente após fechar o popover (sem travar até apertar setas).
	 */
	restoreThymerEditorFocus(panelEl = null, savedFocusEl = null) {
		// No Thymer, o input real de texto é `<textarea id="virtualinput">` dentro do shadowRoot
		// de `#virtualinput-wrapper`. Focar apenas o host `<div>` deixa o `<textarea>` sem foco
		// (setas funcionam via document keydown, mas digitar letras fica bloqueado).
		const resolveVirtualInput = (el) => {
			if (!el) return null;
			if (el.id === 'virtualinput-wrapper' && el.shadowRoot) {
				return el.shadowRoot.querySelector('textarea#virtualinput, textarea, input, [contenteditable="true"]') || el;
			}
			return el;
		};

		const isEditableHost = (el) =>
			el &&
			el.isConnected &&
			el !== document.body &&
			el !== document.documentElement &&
			!el.closest?.('.teq-popover, .teq-modal-backdrop') &&
			(
				el.id === 'virtualinput-wrapper' ||
				el.id === 'virtualinput' ||
				el.tagName === 'LISTVIEW-EDITOR' ||
				el.isContentEditable ||
				(el.tagName === 'TEXTAREA' && !el.classList?.contains('teq-textarea'))
			);

		let target = null;
		if (typeof document !== 'undefined') {
			const wrapper = document.getElementById('virtualinput-wrapper');
			if (wrapper?.isConnected) {
				target = resolveVirtualInput(wrapper);
			}
		}
		if (!target) {
			target = isEditableHost(savedFocusEl)
				? resolveVirtualInput(savedFocusEl)
				: (isEditableHost(this.lastThymerFocusEl) ? resolveVirtualInput(this.lastThymerFocusEl) : null);
		}
		if (!target && panelEl) {
			target = /** @type {HTMLElement|null} */ (
				panelEl.querySelector('listview-editor, [contenteditable="true"], textarea:not(.teq-textarea)')
			);
		}
		if (target) {
			try { target.focus({ preventScroll: true }); } catch {}
		}
		return target;
	},

	placeThymerCaretAround(widgetEl, side, savedFocusEl = null) {
		if (!widgetEl?.isConnected || (side !== 'before' && side !== 'after')) return;
		const r = widgetEl.getBoundingClientRect();
		if (r.width === 0 && r.height === 0) return;

		const lineEl = this.findLineElement(widgetEl);
		const fallbackContainer = widgetEl.parentElement || lineEl;
		const activePanelEl = this.ui.getActivePanel()?.getElement() || null;

		// Restaura o foco do editor ANTES do clique sintético para que o Thymer pinte o caret imediatamente
		this.restoreThymerEditorFocus(activePanelEl, savedFocusEl);

		const computePoint = (el) => {
			const er = el.getBoundingClientRect();
			const midY = this.getLineTextMidY(el);
			const lineRect = lineEl?.getBoundingClientRect?.() || null;

			if (side === 'before') {
				const prevRect = this.getPrevSiblingEndRect(el);
				if (prevRect && prevRect.height > 0) {
					const prevMidY = prevRect.top + prevRect.height / 2;
					const gap = er.left - prevRect.right;
					if (Math.abs(prevMidY - midY) <= 14 && gap >= -3 && gap <= 12) {
						return { x: Math.max(2, prevRect.right - 0.5), y: prevMidY, useFallback: false };
					}
				}
				// Bloco no início da linha ou com espaço largo à esquerda: despacha no container de texto
				// imediatamente à esquerda da borda do bloco (nunca dentro de <a>)
				const minLeft = lineRect ? Math.max(2, lineRect.left + 1) : 2;
				return { x: Math.max(minLeft, er.left - 1), y: midY, useFallback: true };
			}

			// Saída à direita:
			// 1º: se há caractere de texto imediatamente após o bloco (sem outro bloco no meio), posiciona nele
			// (usando margem >= 2px após `nextRect.left` para não cair na área de `caret-input-ref` do bloco <a>)
			const nextRect = this.getNextSiblingStartRect(el);
			if (nextRect && nextRect.height > 0) {
				const inset = Math.max(3, Math.min(5, nextRect.width * 0.75));
				return { x: Math.max(2, nextRect.left + inset), y: nextRect.top + nextRect.height / 2, useFallback: false };
			}
			// 2º: se há outro bloco vizinho [eq1][eq2] colado à direita, posiciona exatamente na divisória entre os dois
			const neighborAfter = this.findNeighborEquation(el, 'after');
			if (neighborAfter) {
				return { x: Math.min(window.innerWidth - 2, er.right + 0.25), y: midY, useFallback: true };
			}
			// 3º: final da linha (inclusive blocos 100% largos com `.teq-scroll`):
			// garante que o ponto fique à direita de `er.right` e dentro da largura do painel/linha
			const maxRight = lineRect ? Math.max(er.right + 6, lineRect.right - 2) : (window.innerWidth - 2);
			return { x: Math.min(window.innerWidth - 2, maxRight, er.right + 6), y: midY, useFallback: true };
		};

		const pt0 = computePoint(widgetEl);
		if (pt0.useFallback) {
			const target = (pt0.x > (fallbackContainer?.getBoundingClientRect?.().right || 0) + 1 && lineEl)
				? lineEl
				: fallbackContainer;
			this.dispatchSingleSyntheticClick(target, pt0.x, pt0.y);
		} else {
			const hit = document.elementFromPoint(pt0.x, pt0.y);
			if (hit && lineEl && lineEl.contains(hit) && !hit.closest?.('.teq-inline, a')) {
				this.dispatchSingleSyntheticClick(hit, pt0.x, pt0.y);
			} else {
				this.dispatchSingleSyntheticClick(fallbackContainer, pt0.x, pt0.y);
			}
		}

		try { window.getSelection()?.removeAllRanges(); } catch {}

		// Garante foco real de teclado no editor do Thymer logo após posicionar o caret
		this.restoreThymerEditorFocus(activePanelEl, savedFocusEl);

		// Sincroniza a posição exata na borda direita (se caiu 1 char após espaço/texto, recua 1 passo)
		// e a altura do cursor nos frames imediatos (NUNCA dispara 2º clique em <350ms).
		requestAnimationFrame(() => {
			if (!this.unloaded && !this.activeSession && widgetEl.isConnected) {
				const panelEl = this.ui.getActivePanel()?.getElement() || null;
				const focusedTarget = this.restoreThymerEditorFocus(panelEl, savedFocusEl);
				if (side === 'after') {
					const nextRect = this.getNextSiblingStartRect(widgetEl);
					const caret = this.getVisibleCaret(panelEl);
					if (nextRect && caret) {
						const er = widgetEl.getBoundingClientRect();
						const cr = caret.getBoundingClientRect();
						const rightEdge = Math.min(er.right, nextRect.left);
						if (cr.left > rightEdge + 1.5 && cr.left <= nextRect.right + 4) {
							this.isSyntheticPlacement = true;
							try {
								const keyTarget = focusedTarget || document;
								const evInit = { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37, which: 37, bubbles: true, cancelable: true, composed: true };
								keyTarget.dispatchEvent(new KeyboardEvent('keydown', evInit));
								keyTarget.dispatchEvent(new KeyboardEvent('keyup', evInit));
							} catch {} finally {
								this.isSyntheticPlacement = false;
							}
						}
					}
				}
				this.syncCaretScale();
			}
		});
		this.setTrackedTimeout(() => {
			if (!this.unloaded && !this.activeSession && widgetEl.isConnected) {
				const panelEl = this.ui.getActivePanel()?.getElement() || null;
				const wrapper = typeof document !== 'undefined' ? document.getElementById('virtualinput-wrapper') : null;
				const shadowActive = wrapper?.shadowRoot?.activeElement || null;
				if (document.activeElement?.id !== 'virtualinput-wrapper' || (wrapper?.shadowRoot && !shadowActive)) {
					this.restoreThymerEditorFocus(panelEl, savedFocusEl);
				}
				this.syncCaretScale();
			}
		}, 60);

		// Recuperação de último recurso apenas APÓS a janela de double-click (> 360ms) se o caret não existir
		this.setTrackedTimeout(() => {
			if (this.unloaded || this.activeSession || !widgetEl.isConnected) return;
			const panelEl = this.ui.getActivePanel()?.getElement() || null;
			if (this.getVisibleCaret(panelEl)) {
				this.syncCaretScale();
				return;
			}
			const curLine = this.findLineElement(widgetEl);
			const curContainer = widgetEl.parentElement || curLine;
			const pt = computePoint(widgetEl);
			this.dispatchSingleSyntheticClick(curContainer, pt.x, pt.y);
			this.restoreThymerEditorFocus(panelEl, savedFocusEl);
			this.syncCaretScale();
		}, 380);
	},

	/** Encontra um bloco LaTeX vizinho imediatamente encostado à esquerda ('before') ou direita ('after') de `widgetEl` */
	findNeighborEquation(widgetEl, side) {
		if (!widgetEl?.isConnected) return null;
		const r = widgetEl.getBoundingClientRect();
		const cy = (r.top + r.bottom) / 2;
		const panelEl = this.ui.getActivePanel()?.getElement() || document;
		let best = null;
		let bestDist = Infinity;

		for (const w of panelEl.querySelectorAll(`${EQ_SELECTOR}, .teq-inline`)) {
			const el = /** @type {HTMLElement} */ (w);
			if (el === widgetEl) continue;
			const nr = el.getBoundingClientRect();
			if (nr.width === 0 && nr.height === 0) continue;
			if (cy < nr.top - 8 || cy > nr.bottom + 8) continue;

			if (side === 'after') {
				const dist = nr.left - r.right;
				if (dist >= -4 && dist <= 6 && dist < bestDist) {
					bestDist = dist;
					best = el;
				}
			} else if (side === 'before') {
				const dist = r.left - nr.right;
				if (dist >= -4 && dist <= 6 && dist < bestDist) {
					bestDist = dist;
					best = el;
				}
			}
		}
		return best;
	},

	async closePopover(commit = true, exitSide = 'after', clickPoint = null) {
		const s = this.activeSession;
		if (!s || s.closing) return;
		if (commit) s.flushPreview?.();
		else s.cancelPreview?.();
		s.closing = true;
		this.activeSession = null;

		const finalLatex = (s.textareaEl?.value || '').trim();
		const okCommit = commit && s.isValid;
		const empty = finalLatex.length === 0;
		const wasNew = s.initialLatex === EQ_NEW_TOKEN;

		// Captura posição da linha ANTES de deletar o bloco para restaurar o foco/cursor no lugar exato
		const deleteAnchor = s.widgetEl?.isConnected
			? {
				x: Math.max(2, s.widgetEl.getBoundingClientRect().left + 1),
				y: this.getLineTextMidY(s.widgetEl),
				lineEl: s.lineEl || this.findLineElement(s.widgetEl)
			}
			: null;

		// Limpeza visual e de foco SÍNCRONA antes de qualquer await
		document.body.classList.remove('teq-editing-active');
		this.clearTallCaret();
		try { s.textareaEl?.setSelectionRange?.(0, 0); } catch {}
		try { s.textareaEl?.blur(); } catch {}
		if (s.entryMode === 'click') {
			try { window.getSelection()?.removeAllRanges(); } catch {}
		}
		s.cleanupViewport?.();
		s.acContainerEl?.remove();
		s.popoverEl?.remove();

		let kept = false;
		let didPersist = false;
		if (okCommit) {
			if (empty) {
				didPersist = true;
				await this.persistEquation(s, '', true);
			} else {
				kept = true;
				if (s.widgetEl?.isConnected) {
					const newHref = encodeEquationUrl(finalLatex);
					const isBlock = this.isStandaloneEquationOnLine(s.widgetEl, s.lineEl);
					s.widgetEl.dataset.teqLatex = finalLatex;
					s.widgetEl.dataset.teqHref = newHref;
					s.widgetEl.dataset.teqDisplay = isBlock ? '1' : '0';
					this.updateWidgetVisual(s.widgetEl, finalLatex, false, null, isBlock);
					this.recordEquationDimensions(s.widgetEl, newHref);
				}
				if (finalLatex !== s.initialLatex) {
					didPersist = true;
					await this.persistEquation(s, finalLatex, false);
				}
			}
			this.hydrateAll();
		} else {
			if (wasNew) {
				didPersist = true;
				await this.persistEquation(s, '', true);
			} else if (s.widgetEl?.isConnected) {
				kept = true;
				s.widgetEl.dataset.teqLatex = s.prevValidLatex;
				this.updateWidgetVisual(s.widgetEl, s.prevValidLatex, false);
			}
		}

		// Re-localiza o widget na MESMA linha caso `persistEquation()` ou quebra automática de linha
		// tenha feito o Thymer recriar/mover o nó DOM
		const resolveLiveWidget = () => {
			if (s.widgetEl?.isConnected) return s.widgetEl;
			const expectedHref = encodeEquationUrl(okCommit ? finalLatex : s.prevValidLatex);
			const panelEl = (s.panel || this.ui.getActivePanel())?.getElement() || document;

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

			if (s.lineEl?.isConnected) {
				const inSameLine = Array.from(s.lineEl.querySelectorAll('.teq-inline')).filter(
					(el) => /** @type {HTMLElement} */ (el).dataset?.teqHref === expectedHref
				);
				if (inSameLine.length > 0) return pickFromList(inSameLine);
			}

			const allMatches = Array.from(panelEl.querySelectorAll('.teq-inline')).filter(
				(el) => /** @type {HTMLElement} */ (el).dataset?.teqHref === expectedHref
			);
			if (s.lineGuid) {
				const sameGuidMatches = allMatches.filter(
					(el) => this.extractGuid(this.findLineElement(el)) === s.lineGuid
				);
				if (sameGuidMatches.length > 0) return pickFromList(sameGuidMatches);
			}

			return pickFromList(allMatches);
		};

		// Se o bloco se tornou grande e ocupa a linha inteira junto com outro conteúdo,
		// quebra em uma linha real própria (antes / equação isolada / depois)
		let didSplitLine = false;
		if (kept && !empty) {
			const preSplitWidget = resolveLiveWidget();
			if (preSplitWidget?.isConnected) {
				const splitRes = await this.promoteFullWidthEquationToOwnLine(preSplitWidget, s);
				if (splitRes?.eqLineGuid) {
					didSplitLine = true;
					s.lineGuid = splitRes.eqLineGuid;
					s.occIndex = 0;
					s.widgetEl = null;
					s.lineEl = null;
				}
			}
		}

		if (exitSide === 'click') {
			this.lastClosedEq = null;
			if ((didPersist || didSplitLine) && clickPoint && typeof clickPoint.x === 'number' && typeof clickPoint.y === 'number') {
				const panelEl = (s.panel || this.ui.getActivePanel())?.getElement() || null;
				const clickedInsideEditor = panelEl && clickPoint.target && panelEl.contains(clickPoint.target) &&
					!clickPoint.target.closest?.('button, a, input, textarea, select, [role="button"]');
				if (clickedInsideEditor) {
					const caret = this.getVisibleCaret(panelEl);
					const cr = caret?.getBoundingClientRect();
					const caretNearClick = cr && Math.abs(cr.left - clickPoint.x) < 40 && Math.abs((cr.top + cr.height / 2) - clickPoint.y) < 28;
					if (!caretNearClick) {
						this.placeThymerCaretAtPoint(clickPoint.x, clickPoint.y);
					}
				}
			}
			return;
		}

		const liveWidget = kept ? resolveLiveWidget() : null;

		if (kept && (liveWidget || didSplitLine) && (exitSide === 'before' || exitSide === 'after')) {
			if (liveWidget) this.lastClosedEq = { widgetEl: liveWidget, side: exitSide };
			const placeAfterClose = (attempt = 0) => {
				if (this.activeSession || this.unloaded) return;
				this.hydrateAll();
				const w = resolveLiveWidget();
				if (w?.isConnected) {
					this.lastClosedEq = { widgetEl: w, side: exitSide };
					this.placeThymerCaretAround(w, exitSide, s.prevFocus);
				} else if (didSplitLine && attempt < 4) {
					setTimeout(() => placeAfterClose(attempt + 1), 40);
				}
			};
			requestAnimationFrame(() => placeAfterClose(0));
		} else if (exitSide !== 'none') {
			this.lastClosedEq = null;
			// Quando o bloco foi deletado (kept === false), clica na posição exata onde o bloco estava
			// para devolver foco de teclado real ao editor do Thymer (sem travar o cursor!)
			const restoreAfterDelete = () => {
				if (this.activeSession || this.unloaded) return;
				const panelEl = (s.panel || this.ui.getActivePanel())?.getElement() || null;
				if (deleteAnchor) {
					const fallback = deleteAnchor.lineEl?.isConnected ? deleteAnchor.lineEl : panelEl;
					this.placeThymerCaretAtPoint(deleteAnchor.x, deleteAnchor.y, fallback);
				}
				this.restoreThymerEditorFocus(panelEl, s.prevFocus);
			};
			requestAnimationFrame(restoreAfterDelete);
			setTimeout(() => {
				if (this.activeSession || this.unloaded) return;
				const panelEl = (s.panel || this.ui.getActivePanel())?.getElement() || null;
				if (!this.getVisibleCaret(panelEl)) {
					restoreAfterDelete();
				}
			}, 380);
		} else {
			this.lastClosedEq = null;
		}
	}
};

export function createEquationPopoverController(adapter) {
	const state = {
		activeSession: null,
		lastClosedEq: null,
		lastThymerFocusEl: null
	};

	const ctx = Object.create(adapter, {
		activeSession: {
			get: () => state.activeSession,
			set: (v) => { state.activeSession = v; },
			enumerable: true
		},
		lastClosedEq: {
			get: () => state.lastClosedEq,
			set: (v) => { state.lastClosedEq = v; },
			enumerable: true
		},
		lastThymerFocusEl: {
			get: () => state.lastThymerFocusEl,
			set: (v) => { state.lastThymerFocusEl = v; },
			enumerable: true
		},
		isSyntheticPlacement: {
			get: () => Boolean(adapter.isSyntheticPlacement),
			set: (v) => { adapter.isSyntheticPlacement = Boolean(v); },
			enumerable: true
		}
	});
	const invoke = (method, args) => popoverImpl[method].apply(ctx, args);
	const boundMethods = [
		'openEquationByElement',
		'openPopover',
		'positionPopover',
		'closePopover',
		'dispatchSingleSyntheticClick',
		'placeThymerCaretAtPoint',
		'getNextSiblingStartRect',
		'getPrevSiblingEndRect',
		'restoreThymerEditorFocus',
		'placeThymerCaretAround',
		'findNeighborEquation'
	];
	const controller = {
		getActiveSession: () => state.activeSession,
		getLastClosedEquation: () => state.lastClosedEq,
		setLastClosedEquation: (value) => { state.lastClosedEq = value; },
		getLastThymerFocus: () => state.lastThymerFocusEl,
		setLastThymerFocus: (value) => { state.lastThymerFocusEl = value; }
	};
	for (const method of boundMethods) {
		const fn = (...args) => invoke(method, args);
		ctx[method] = fn;
		controller[method] = fn;
	}
	return controller;
}
