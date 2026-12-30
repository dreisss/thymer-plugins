/**
 * Equation — Native Inline LaTeX Plugin for Thymer
 *
 * - Acionado via Command Palette ("Equation" e "Equation: Settings")
 * - Armazenamento atômico via linkobj (zero código LaTeX bruto fora do popover, zero flash, zero tooltips)
 * - 100% adaptável a qualquer tema do Thymer (claro ou escuro): cores, fontes, bordas, raios e seleção nativos
 * - Modal de configurações com layout lateral fiel ao Settings nativo do Thymer (General, Macros, Environments, Counters, Preamble)
 * - Navegação direcional exata: ← só abre se o cursor estiver à direita; → só abre se o cursor estiver à esquerda
 * - Inserção exatamente na posição do cursor atual + clique sem seleção extra + clique fora instantâneo
 */

import {
	DEFAULT_SETTINGS,
	compileLatexConfig,
	buildAutocompleteList
} from './latex-catalog.js';
import { createThymerCustomConfigStore, closeModalGroup } from '../../../shared/thymer-ui/index.js';

import {
	EQ_NEW_TOKEN,
	EQ_ANCHOR_CHAR,
	EQ_SELECTOR,
	SETTINGS_STORAGE_KEY,
	KATEX_CACHE_MAX,
	DIM_CACHE_MAX,
	KATEX_CDNS,
	SQRT_X_SVG
} from './constants.js';
import {
	getEquationHref,
	encodeEquationUrl,
	decodeEquationUrl,
	makeEquationSegment,
	isEquationSegment,
	formatEquationMarkdown,
	replaceEqLinksInPlain,
	extractEqLatexFromHtml,
	replaceEqLinksInHtml,
	getLinePlainText,
	convertDollarTokensInSegments,
	findBoundaryDollarToken,
	splitSegmentsAroundEquation,
	updateEquationLinkSegment,
	insertEquationAtOffset
} from './segments.js';
import { buildCSS } from './styles.js';
import { createEquationPopoverController } from './popover.js';
import { createEquationEditorAdapter } from './editor-adapter.js';
import { openEquationSettingsModal } from './settings-modal.js';

// =============================================================================
// CLASSE PRINCIPAL DO PLUGIN
// =============================================================================

export class Plugin extends AppPlugin {

	onLoad() {
		this.katex = null;
		this.katexPromise = null;
		this.katexCache = new Map();
		this.dimCache = new Map();
		this.dimStyleEl = null;
		this.caretStyleEl = null;
		this.caretObservers = new Map();
		this.tallCaretEl = null;
		this.pendingTimers = new Set();
		this.baseCaretHeight = 20;
		this.lastTypingAt = 0;
		this.isInternalResize = false;
		this.unloaded = false;
		this.isHydrating = false;
		this.isSyntheticPlacement = false;
		this.popoverController = createEquationPopoverController(createEquationEditorAdapter(this));

		this.configStore = createThymerCustomConfigStore({
			plugin: this,
			customKey: null,
			cachePrefix: SETTINGS_STORAGE_KEY,
			guardMs: 6000,
			readLegacyLocal: (storage) => {
				try {
					const raw = storage?.getItem(SETTINGS_STORAGE_KEY);
					const data = raw ? JSON.parse(raw) : null;
					return data && typeof data === 'object' ? { data, savedAt: 0 } : null;
				} catch {
					return null;
				}
			},
			mergeLegacyWithRemote: (remote, legacy) => {
				const current = remote && typeof remote === 'object' ? remote : {};
				return {
					...current,
					...legacy,
					macros: { ...(current.macros || {}), ...(legacy.macros || {}) },
					environments: Array.isArray(legacy.environments) ? legacy.environments : (current.environments || []),
					counters: Array.isArray(legacy.counters) ? legacy.counters : (current.counters || [])
				};
			},
			normalize: (raw) => {
				const src = raw && typeof raw === 'object' ? raw : {};
				return {
					...DEFAULT_SETTINGS,
					...src,
					macros: { ...(src.macros || {}) },
					environments: Array.isArray(src.environments) ? src.environments : [],
					counters: Array.isArray(src.counters) ? src.counters : []
				};
			}
		});
		this.settings = this.configStore.load();
		this.compiled = compileLatexConfig(this.settings);
		this.autocompleteList = buildAutocompleteList(this.compiled);

		this.activeRecordGuid = null;
		this.lastCaretSnapshot = null; // { lineGuid, offset }
		this.lastEditedLineGuid = null;
		this.dollarEditingLineGuid = null;
		this.pendingPasteUpgradeUntil = 0;
		this.isUpgradingDollars = false;
		this.isSplittingLine = false;
		this.lineItemsByGuid = new Map();
		this.lineItemsList = [];

		this.eventIds = [];
		this.commands = [];
		this.domObserver = null;
		this.hydrateRafId = null;
		this.caretScaleRafId = null;
		this.pendingCaretEl = null;
		this.caretSnapshotTimer = null;
		this.resizeRafId = null;
		this.relayoutRafId = null;
		this.scrollFadeRafId = null;
		this.pendingScrollFadeEls = new Set();
		this.hasEquationsInView = false;
		this.moveListenersAttached = false;

		// Estado de clique em equação (capturado em window antes do Thymer para 0% de seleção extra)
		this.eqClickPending = null;
		this.origClipboardWriteText = null;
		this.lastCopyHandledSetData = false;

		this.onKeydown = null;
		this.onPointerdown = null;
		this.onPointermove = null;
		this.onPointerup = null;
		this.onMousedown = null;
		this.onMousemove = null;
		this.onMouseup = null;
		this.onClick = null;
		this.onSelectstart = null;
		this.onMouseover = null;
		this.onCopyCapture = null;
		this.onCopyBubble = null;
		this.onPaste = null;
		this.onWindowBlur = null;
		this.onReposition = null;

		try {
			this.ui.injectCSS(buildCSS());
			document.getElementById('teq-dim-cache')?.remove();
			this.dimStyleEl = document.createElement('style');
			this.dimStyleEl.id = 'teq-dim-cache';
			document.head.appendChild(this.dimStyleEl);

			document.getElementById('teq-caret-scale')?.remove();
			this.caretStyleEl = document.createElement('style');
			this.caretStyleEl.id = 'teq-caret-scale';
			document.head.appendChild(this.caretStyleEl);

			this.commands.push(
				this.ui.addCommandPaletteCommand({
					label: 'Equation',
					icon: 'math-function',
					onSelected: () => this.insertEquationOnActiveLine()
				}),
				this.ui.addCommandPaletteCommand({
					label: 'Equation: Settings',
					icon: 'settings',
					onSelected: () => this.openSettingsModal()
				})
			);

			this.bindThymerEvents();
			this.bindDomListeners();

			this.ensureKaTeX()
				.then(() => {
					if (this.unloaded) return;
					this.refreshRecordItems().then(() => {
						this.upgradeLegacyDollarsInActiveRecord();
						this.startObserver();
						this.hydrateAll();
					});
				})
				.catch((err) => console.error('[Equation] Failed to load KaTeX:', err));
		} catch (err) {
			console.error('[Equation] onLoad error:', err);
		}
	}

	onUnload() {
		this.unloaded = true;
		try { this.closePopover(false, 'none'); } catch {}
		try { this.closeSettingsModal(); } catch {}

		try {
			if (this.caretResyncTimer) { clearTimeout(this.caretResyncTimer); this.caretResyncTimer = null; }
			if (this.caretSnapshotTimer) { clearTimeout(this.caretSnapshotTimer); this.caretSnapshotTimer = null; }
			for (const tid of this.pendingTimers || []) clearTimeout(tid);
			this.pendingTimers?.clear();
			if (this.hydrateRafId !== null) { cancelAnimationFrame(this.hydrateRafId); this.hydrateRafId = null; }
			if (this.caretScaleRafId !== null) { cancelAnimationFrame(this.caretScaleRafId); this.caretScaleRafId = null; }
			if (this.resizeRafId !== null) { cancelAnimationFrame(this.resizeRafId); this.resizeRafId = null; }
			if (this.relayoutRafId !== null) { cancelAnimationFrame(this.relayoutRafId); this.relayoutRafId = null; }
			if (this.scrollFadeRafId !== null) { cancelAnimationFrame(this.scrollFadeRafId); this.scrollFadeRafId = null; }
			this.pendingScrollFadeEls?.clear();
			this.pendingCaretEl = null;
			this.setEqClickPending?.(null);
			if (this.domObserver) { this.domObserver.disconnect(); this.domObserver = null; }
			for (const obs of this.caretObservers?.values?.() || []) { try { obs.disconnect(); } catch {} }
			this.caretObservers?.clear?.();
			this.clearTallCaret();
			document.querySelectorAll('.listview-caret-self.teq-caret-tall').forEach((el) => el.classList.remove('teq-caret-tall'));
			this.caretStyleEl?.remove();
			this.caretStyleEl = null;
			if (this.onKeydown) window.removeEventListener('keydown', this.onKeydown, true);
			if (this.onPointerdown) window.removeEventListener('pointerdown', this.onPointerdown, true);
			if (this.onPointermove) window.removeEventListener('pointermove', this.onPointermove, true);
			if (this.onPointerup) {
				window.removeEventListener('pointerup', this.onPointerup, true);
				window.removeEventListener('pointercancel', this.onPointerup, true);
			}
			if (this.onMousedown) window.removeEventListener('mousedown', this.onMousedown, true);
			if (this.onMousemove) window.removeEventListener('mousemove', this.onMousemove, true);
			if (this.onMouseup) window.removeEventListener('mouseup', this.onMouseup, true);
			if (this.onClick) window.removeEventListener('click', this.onClick, true);
			if (this.onSelectstart) window.removeEventListener('selectstart', this.onSelectstart, true);
			if (this.onMouseover) {
				window.removeEventListener('mouseover', this.onMouseover, true);
				window.removeEventListener('pointerover', this.onMouseover, true);
			}
			if (this.onCopyCapture) {
				window.removeEventListener('copy', this.onCopyCapture, true);
				window.removeEventListener('cut', this.onCopyCapture, true);
			}
			if (this.onCopyBubble) {
				window.removeEventListener('copy', this.onCopyBubble, false);
				window.removeEventListener('cut', this.onCopyBubble, false);
			}
			if (this.onPaste) window.removeEventListener('paste', this.onPaste, true);
			if (this.origClipboardWriteText && navigator.clipboard) {
				try { navigator.clipboard.writeText = this.origClipboardWriteText; } catch {}
				this.origClipboardWriteText = null;
			}
			if (this.onWindowBlur) window.removeEventListener('blur', this.onWindowBlur);
			if (this.onReposition) {
				window.removeEventListener('scroll', this.onReposition, { capture: true });
				window.removeEventListener('resize', this.onReposition);
			}
			for (const id of this.eventIds || []) this.events.off(id);
			this.eventIds = [];
			for (const cmd of this.commands || []) { try { cmd.remove(); } catch {} }
			this.commands = [];
			this.dimStyleEl?.remove();
			this.dimStyleEl = null;
			document.body.classList.remove('teq-editing-active');
		} catch (err) {
			console.error('[Equation] onUnload error:', err);
		}
	}

	// =========================================================================
	// 1. CONFIGURAÇÕES (plugin.json + localStorage + saveConfiguration)
	// =========================================================================

	async saveSettings(next) {
		this.settings = this.configStore.stage(next);
		this.compiled = compileLatexConfig(this.settings);
		this.autocompleteList = buildAutocompleteList(this.compiled);
		this.katexCache.clear();
		this.dimCache.clear();
		if (this.dimStyleEl) this.dimStyleEl.textContent = '';

		try {
			await this.configStore.flush();
		} catch {}

		document.querySelectorAll('.teq-inline').forEach((el) => {
			/** @type {HTMLElement} */ (el).dataset.teqRendered = '0';
		});
		this.hydrateAll();
	}

	// =========================================================================
	// 2. KATEX UMD
	// =========================================================================

	loadScript(src) {
		return new Promise((resolve, reject) => {
			if (globalThis.katex && typeof globalThis.katex.renderToString === 'function') {
				resolve(globalThis.katex);
				return;
			}
			const waitForKatex = (intervalMs, maxAttempts = 200) => {
				let attempts = 0;
				const poll = () => {
					if (this.unloaded) return reject(new Error('Plugin unloaded'));
					if (globalThis.katex && typeof globalThis.katex.renderToString === 'function') {
						return resolve(globalThis.katex);
					}
					if (++attempts >= maxAttempts) {
						return reject(new Error(`Timed out waiting for KaTeX from ${src}`));
					}
					setTimeout(poll, intervalMs);
				};
				poll();
			};
			const existing = document.querySelector(`script[data-teq-src="${src}"]`);
			if (existing) {
				waitForKatex(20);
				return;
			}
			const script = document.createElement('script');
			script.src = src;
			script.async = true;
			script.crossOrigin = 'anonymous';
			script.setAttribute('data-teq-src', src);
			script.onerror = () => reject(new Error(`Failed to load ${src}`));
			script.onload = () => waitForKatex(15);
			document.head.appendChild(script);
		});
	}

	ensureKaTeX() {
		if (this.katex) return Promise.resolve(this.katex);
		if (globalThis.katex && typeof globalThis.katex.renderToString === 'function') {
			this.katex = globalThis.katex;
			return Promise.resolve(this.katex);
		}
		if (this.katexPromise) return this.katexPromise;

		this.katexPromise = (async () => {
			let lastErr = null;
			for (const cdn of KATEX_CDNS) {
				try {
					if (!document.getElementById('teq-katex-css')) {
						const link = document.createElement('link');
						link.id = 'teq-katex-css';
						link.rel = 'stylesheet';
						link.href = cdn.css;
						link.crossOrigin = 'anonymous';
						document.head.appendChild(link);
					}
					this.katex = await this.loadScript(cdn.js);
					return this.katex;
				} catch (err) {
					lastErr = err;
				}
			}
			throw lastErr || new Error('KaTeX CDN unavailable');
		})();
		return this.katexPromise;
	}

	renderKaTeX(latex, counterState = null, displayMode = false, precomputedProcessed = null) {
		const trimmed = (latex || '').trim();
		if (!trimmed) return { ok: true, html: '', processed: '' };
		if (!this.katex) return { ok: false, error: 'KaTeX is still loading...' };

		const processed = precomputedProcessed !== null
			? precomputedProcessed
			: this.compiled.preprocess(trimmed, counterState);
		const cacheKey = `${displayMode ? 'D:' : 'I:'}${processed}`;
		const cached = this.katexCache.get(cacheKey);
		if (cached !== undefined) {
			return { ok: true, html: cached, processed };
		}

		try {
			// Para modo bloco (sozinho na linha), prefixa `\displaystyle ` mantendo o mesmo tamanho de fonte inline
			const expr = displayMode ? `\\displaystyle ${processed}` : processed;
			const html = this.katex.renderToString(expr, {
				displayMode: false,
				output: 'html',
				throwOnError: true,
				strict: 'ignore',
				macros: { ...this.compiled.macros }
			});
			if (this.katexCache.size >= KATEX_CACHE_MAX) {
				const oldestKey = this.katexCache.keys().next().value;
				if (oldestKey !== undefined) this.katexCache.delete(oldestKey);
			}
			this.katexCache.set(cacheKey, html);
			return { ok: true, html, processed };
		} catch (err) {
			const msg = err && err.message ? String(err.message).replace(/^KaTeX parse error:\s*/i, '') : 'Syntax error';
			return { ok: false, error: msg, processed };
		}
	}

	// =========================================================================
	// 3. EVENTOS DO THYMER & INSERÇÃO NA POSIÇÃO EXATA DO CURSOR
	// =========================================================================

	bindThymerEvents() {
		const reload = () => this.refreshRecordItems().then(() => {
			this.upgradeLegacyDollarsInActiveRecord();
			this.hydrateAll();
		});
		const onFocused = () => {
			const record = this.ui.getActivePanel()?.getActiveRecord() || null;
			if (record && record.guid === this.activeRecordGuid && this.lineItemsList.length > 0) {
				if (this.hasEquationsInView) this.scheduleHydrate();
				return;
			}
			reload();
		};

		this.eventIds.push(
			this.events.on('panel.navigated', reload),
			this.events.on('panel.focused', onFocused),
			this.events.on('reload', reload),
			this.events.on('lineitem.created', (ev) => {
				if (ev.recordGuid !== this.activeRecordGuid) return;
				if (ev.source?.isLocal && ev.lineItemGuid) this.lastEditedLineGuid = ev.lineItemGuid;
				if (Date.now() < this.pendingPasteUpgradeUntil) {
					this.refreshRecordItems().then(() => this.upgradePastedDollarsInActiveRecord());
					return;
				}
				if (ev.lineItemGuid) {
					this.data.getLineItem(ev.lineItemGuid).then((item) => {
						if (this.unloaded || ev.recordGuid !== this.activeRecordGuid) return;
						if (item) {
							if (!this.lineItemsByGuid.has(item.guid)) {
								this.lineItemsList.push(item);
							}
							this.lineItemsByGuid.set(item.guid, item);
							if ((item.segments || []).some(isEquationSegment)) {
								this.hasEquationsInView = true;
							}
						}
						if (this.hasEquationsInView || (item?.segments || []).some(isEquationSegment)) {
							this.scheduleHydrate();
						}
					}).catch(() => {});
					return;
				}
				this.refreshRecordItems().then(() => this.scheduleHydrate());
			}),
			this.events.on('lineitem.updated', (ev) => {
				if (ev.recordGuid !== this.activeRecordGuid) return;
				let hasEqSeg = false;
				if (ev.lineItemGuid && ev.hasSegments()) {
					const segs = ev.getSegments();
					if (segs) {
						const existing = this.lineItemsByGuid.get(ev.lineItemGuid);
						if (existing) existing.segments = segs;
						hasEqSeg = segs.some(isEquationSegment);
						if (hasEqSeg) this.hasEquationsInView = true;
						if (ev.source?.isLocal) {
							this.lastEditedLineGuid = ev.lineItemGuid;
							const hasDollar = segs.some((s) => s.type === 'text' && typeof s.text === 'string' && s.text.includes('$'));
							if (hasDollar) {
								if (Date.now() < this.pendingPasteUpgradeUntil) {
									this.upgradePastedDollarsInActiveRecord();
								} else {
									this.dollarEditingLineGuid = ev.lineItemGuid;
									requestAnimationFrame(() => {
										this.captureCaretSnapshot();
										this.checkAndConvertDollarTokens();
									});
								}
							} else {
								if (this.dollarEditingLineGuid === ev.lineItemGuid) this.dollarEditingLineGuid = null;
								this.scheduleCaretSnapshot(120);
							}
						}
					}
				}
				if (this.hasEquationsInView || hasEqSeg) {
					this.scheduleHydrate();
				}
			}),
			this.events.on('lineitem.deleted', (ev) => {
				if (ev.recordGuid !== this.activeRecordGuid) return;
				if (ev.lineItemGuid) {
					this.lineItemsByGuid.delete(ev.lineItemGuid);
					const idx = this.lineItemsList.findIndex((it) => it?.guid === ev.lineItemGuid);
					if (idx !== -1) this.lineItemsList.splice(idx, 1);
				}
				if (this.hasEquationsInView) {
					this.scheduleHydrate();
				}
			})
		);
	}

	async refreshRecordItems() {
		const record = this.ui.getActivePanel()?.getActiveRecord() || null;
		this.activeRecordGuid = record ? record.guid : null;
		this.lineItemsByGuid.clear();
		this.lineItemsList = [];
		if (!record) return;
		try {
			const items = await record.getLineItems();
			if (record.guid !== this.activeRecordGuid) return;
			this.lineItemsList = items || [];
			for (const it of this.lineItemsList) this.lineItemsByGuid.set(it.guid, it);
		} catch {}
	}

	async upgradeLegacyDollarsInActiveRecord() {
		if (this.isUpgradingDollars) return;
		this.isUpgradingDollars = true;
		let anyChanged = false;
		try {
			const isValid = (ltx) => !this.katex || this.renderKaTeX(ltx).ok;
			for (const item of [...this.lineItemsList]) {
				if (!item || !Array.isArray(item.segments)) continue;
				const hasDollar = item.segments.some((s) => s.type === 'text' && typeof s.text === 'string' && s.text.includes('$'));
				if (!hasDollar) continue;
				const { changed, segments } = convertDollarTokensInSegments(item.segments, null, true, isValid);
				if (!changed) continue;
				try {
					await item.setSegments(segments);
					item.segments = segments;
					anyChanged = true;
				} catch {}
			}
		} finally {
			this.isUpgradingDollars = false;
		}
		if (anyChanged) this.hydrateAll();
	}

	/**
	 * Converte automaticamente texto Markdown colado com $...$, $$...$$ ou blocos multilinhas:
	 * $$
	 *   <latex>
	 * $$
	 */
	async upgradePastedDollarsInActiveRecord() {
		if (this.isUpgradingDollars || this.unloaded) return;
		this.isUpgradingDollars = true;
		try {
			await this.refreshRecordItems();
			const list = [...this.lineItemsList];
			const deletedGuids = new Set();
			const isValid = (ltx) => !this.katex || this.renderKaTeX(ltx).ok;

			// 1. Blocos multilinhas $$\n...\n$$ em linhas consecutivas do mesmo pai
			for (let i = 0; i < list.length; i++) {
				const startItem = list[i];
				if (!startItem || deletedGuids.has(startItem.guid)) continue;
				const startTxt = getLinePlainText(startItem.segments).trim();
				if (!startTxt.startsWith('$$')) continue;
				// Se já fecha na mesma linha (ex: $$x^2$$), deixa para a passada inline
				if (startTxt.length >= 4 && startTxt.endsWith('$$')) continue;

				let endIdx = -1;
				const bodyParts = [];
				const firstRemainder = startTxt.slice(2).trim();
				if (firstRemainder) bodyParts.push(firstRemainder);

				for (let j = i + 1; j < Math.min(list.length, i + 28); j++) {
					const cur = list[j];
					if (!cur || cur.parent_guid !== startItem.parent_guid) break;
					const curTxt = getLinePlainText(cur.segments).trim();
					if (curTxt === '$$') {
						endIdx = j;
						break;
					}
					if (curTxt.endsWith('$$')) {
						const rem = curTxt.slice(0, -2).trim();
						if (rem) bodyParts.push(rem);
						endIdx = j;
						break;
					}
					if (curTxt) bodyParts.push(curTxt);
				}

				if (endIdx !== -1 && bodyParts.length > 0) {
					const mergedLatex = bodyParts.join(' ');
					if (isValid(mergedLatex)) {
						try {
							const nextSegs = [makeEquationSegment(mergedLatex), { type: 'text', text: ' ' }];
							await startItem.setSegments(nextSegs);
							startItem.segments = nextSegs;
							for (let k = endIdx; k > i; k--) {
								const delItem = list[k];
								if (!delItem) continue;
								const children = await delItem.getChildren().catch(() => []);
								if (!children || children.length === 0) {
									await delItem.delete().catch(() => {});
									deletedGuids.add(delItem.guid);
								}
							}
							i = endIdx;
						} catch {}
					}
				}
			}

			// 2. Equações inline $...$ e single-line $$...$$
			for (const item of list) {
				if (!item || deletedGuids.has(item.guid) || !Array.isArray(item.segments)) continue;
				const hasDollar = item.segments.some((s) => s.type === 'text' && typeof s.text === 'string' && s.text.includes('$'));
				if (!hasDollar) continue;
				const { changed, segments } = convertDollarTokensInSegments(item.segments, null, true, isValid);
				if (!changed) continue;
				try {
					await item.setSegments(segments);
					item.segments = segments;
				} catch {}
			}
		} finally {
			this.isUpgradingDollars = false;
		}
		this.hydrateAll();
		requestAnimationFrame(() => this.hydrateAll());
	}

	/**
	 * Verifica se o cursor saiu do espaço delimitado por $...$ ou $$...$$ na linha em edição.
	 * Só converte os tokens cujo intervalo [absStart, absEnd] NÃO contém mais o cursor (ou se mudou de linha).
	 */
	async checkAndConvertDollarTokens(forceLineGuid = null, forceAll = false, placeAfterDir = null) {
		const targetGuid = forceLineGuid || this.dollarEditingLineGuid;
		if (!targetGuid || this.activeSession || this.isUpgradingDollars) return false;

		const item = (await this.data.getLineItem(targetGuid)) || this.lineItemsByGuid.get(targetGuid);
		if (!item || !Array.isArray(item.segments)) {
			if (this.dollarEditingLineGuid === targetGuid) this.dollarEditingLineGuid = null;
			return false;
		}

		const hasDollar = item.segments.some((s) => s.type === 'text' && typeof s.text === 'string' && s.text.includes('$'));
		if (!hasDollar) {
			if (this.dollarEditingLineGuid === targetGuid) this.dollarEditingLineGuid = null;
			return false;
		}

		let caretOffset = null;
		let sameLine = false;
		if (!forceAll) {
			const panelEl = this.ui.getActivePanel()?.getElement() || null;
			const caretEl = this.getVisibleCaret(panelEl);
			if (caretEl) {
				const lineEl = this.findLineUnderCaret(panelEl, caretEl);
				const caretGuid = this.extractGuid(lineEl);
				if (caretGuid === targetGuid) {
					sameLine = true;
					caretOffset = this.measureCaretOffsetInLine(lineEl, caretEl.getBoundingClientRect());
				}
			} else if (this.lastCaretSnapshot?.lineGuid === targetGuid) {
				sameLine = true;
				caretOffset = this.lastCaretSnapshot.offset;
			}
		}

		const shouldForce = forceAll || !sameLine;
		const isValid = (ltx) => !this.katex || this.renderKaTeX(ltx).ok;
		const res = convertDollarTokensInSegments(item.segments, caretOffset, shouldForce, isValid);
		if (!res.changed) return false;

		this.isUpgradingDollars = true;
		try {
			await item.setSegments(res.segments);
			item.segments = res.segments;
			this.lineItemsByGuid.set(item.guid, item);
			const stillHasDollar = res.segments.some((s) => s.type === 'text' && typeof s.text === 'string' && s.text.includes('$'));
			if (!stillHasDollar && this.dollarEditingLineGuid === targetGuid) {
				this.dollarEditingLineGuid = null;
			}
		} catch {
			return false;
		} finally {
			this.isUpgradingDollars = false;
		}

		this.hydrateAll();
		requestAnimationFrame(() => {
			this.hydrateAll();
			if (placeAfterDir && res.convertedEqIndex >= 0) {
				const panelEl = this.ui.getActivePanel()?.getElement() || document;
				const eqs = Array.from(panelEl.querySelectorAll('.teq-inline')).filter((el) => {
					const g = this.extractGuid(this.findLineElement(el));
					return g === targetGuid;
				});
				const newEq = eqs[res.convertedEqIndex];
				if (newEq) {
					this.popoverController.placeThymerCaretAround(/** @type {HTMLElement} */ (newEq), placeAfterDir === 'right' ? 'after' : 'before');
				}
			}
		});
		return true;
	}

	/** Coleta a lista ordenada de LaTeX das equações presentes na seleção atual (ou linha ativa) */
	collectActiveSelectionLatexList() {
		const out = [];
		try {
			const sel = window.getSelection();
			if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
				const range = sel.getRangeAt(0);
				const panelEl = this.ui.getActivePanel()?.getElement() || document.body;
				for (const el of panelEl.querySelectorAll('.teq-inline')) {
					if (range.intersectsNode(el)) {
						const ltx = /** @type {HTMLElement} */ (el).dataset?.teqLatex || decodeEquationUrl(getEquationHref(el));
						if (ltx && ltx !== EQ_NEW_TOKEN) out.push(ltx);
					}
				}
				if (out.length > 0) return out;
			}
		} catch {}

		// Fallback: equações da linha focada / editada atualmente
		const lineGuid = this.lastCaretSnapshot?.lineGuid || this.lastEditedLineGuid;
		if (lineGuid) {
			const item = this.lineItemsByGuid.get(lineGuid);
			if (item && Array.isArray(item.segments)) {
				for (const seg of item.segments) {
					if (isEquationSegment(seg)) {
						const ltx = decodeEquationUrl(seg.text.link);
						if (ltx && ltx !== EQ_NEW_TOKEN) out.push(ltx);
					}
				}
				if (out.length > 0) return out;
			}
		}

		// Último fallback: todas as equações visíveis no documento em ordem
		for (const item of this.lineItemsList) {
			for (const seg of (item.segments || [])) {
				if (isEquationSegment(seg)) {
					const ltx = decodeEquationUrl(seg.text.link);
					if (ltx && ltx !== EQ_NEW_TOKEN) out.push(ltx);
				}
			}
		}
		return out;
	}

	/**
	 * Mede exatamente em qual linha e em qual deslocamento de caractere está o caret do Thymer,
	 * permitindo inserir a equação exatamente na posição do cursor (não depois dele).
	 */
	measureCaretOffsetInLine(lineEl, caretRect) {
		if (!lineEl || !caretRect) return null;
		// Em cursores de bloco (como no Thymer), a posição lógica exata de inserção é `caretRect.left`
		const caretX = caretRect.left;
		const cy = (caretRect.top + caretRect.bottom) / 2;

		let offset = 0;
		const range = document.createRange();

		const walk = (node) => {
			if (node.nodeType === 1) {
				const el = /** @type {HTMLElement} */ (node);
				if (el.classList?.contains('listview-caret-self')) return false;
				if (el.classList?.contains('teq-inline')) {
					const r = el.getBoundingClientRect();
					if (r.width > 0 && r.height > 0) {
						if (cy < r.top - 4) return true;
						if (cy >= r.top - 8 && cy <= r.bottom + 8 && caretX <= r.left + r.width / 2) {
							return true;
						}
					}
					offset += 1;
					return false;
				}
				for (const child of Array.from(el.childNodes)) {
					if (walk(child)) return true;
				}
				return false;
			}

			if (node.nodeType === 3) {
				const txt = node.nodeValue || '';
				const len = txt.length;
				if (len === 0) return false;

				// Fast-path: checa o retângulo do TextNode inteiro antes de medir caracteres individuais
				if (len > 4) {
					range.selectNodeContents(node);
					const nr = range.getBoundingClientRect();
					if (nr.width > 0 || nr.height > 0) {
						if (cy < nr.top - 4) return true;
						if (cy > nr.bottom + 6) {
							offset += len;
							return false;
						}
						// Linha visual única e cursor à direita de todo o texto
						if (nr.height <= 36 && caretX > nr.right + 2) {
							offset += len;
							return false;
						}
					}
				}

				const isAtOrAfter = (idx) => {
					range.setStart(node, idx);
					range.setEnd(node, idx + 1);
					const r = range.getBoundingClientRect();
					if (r.width === 0 && r.height === 0) return null;
					if (cy < r.top - 4) return true;
					if (cy <= r.bottom + 6 && caretX <= r.left + r.width * 0.5) return true;
					return false;
				};

				// Busca binária O(log N) para textos longos; varredura linear para trechos curtos
				let lo = 0;
				let hi = len;
				while (hi - lo > 8) {
					const mid = (lo + hi) >> 1;
					let probe = mid;
					let cmp = isAtOrAfter(probe);
					// Se cair em caractere invisível/largura zero, procura vizinho próximo
					if (cmp === null) {
						let found = false;
						for (let step = 1; step <= 4 && !found; step++) {
							if (mid + step < hi) {
								const c2 = isAtOrAfter(mid + step);
								if (c2 !== null) { probe = mid + step; cmp = c2; found = true; break; }
							}
							if (mid - step >= lo) {
								const c2 = isAtOrAfter(mid - step);
								if (c2 !== null) { probe = mid - step; cmp = c2; found = true; break; }
							}
						}
						if (!found) break;
					}
					if (cmp) {
						hi = probe;
					} else {
						lo = probe + 1;
					}
				}

				offset += lo;
				for (let i = lo; i < len; i++) {
					const cmp = isAtOrAfter(i);
					if (cmp === true) return true;
					offset += 1;
				}
			}
			return false;
		};

		walk(lineEl);
		return offset;
	}

	scheduleCaretSnapshot(delayMs = 120) {
		if (this.unloaded || this.activeSession) return;
		if (this.caretSnapshotTimer) clearTimeout(this.caretSnapshotTimer);
		this.caretSnapshotTimer = setTimeout(() => {
			this.caretSnapshotTimer = null;
			if (!this.unloaded && !this.activeSession) {
				this.captureCaretSnapshot();
			}
		}, delayMs);
	}

	captureCaretSnapshot() {
		if (this.activeSession) return;
		if (this.caretSnapshotTimer) {
			clearTimeout(this.caretSnapshotTimer);
			this.caretSnapshotTimer = null;
		}
		const panelEl = this.ui.getActivePanel()?.getElement() || null;
		const caretEl = this.getVisibleCaret(panelEl);
		if (!caretEl) return;
		this.attachCaretObserver(caretEl);
		if (this.hasEquationsInView) this.scheduleSyncCaretScale(caretEl);
		const cr = caretEl.getBoundingClientRect();
		const lineEl = this.findLineUnderCaret(panelEl, caretEl);
		const lineGuid = this.extractGuid(lineEl);
		if (!lineGuid) return;
		const offset = this.measureCaretOffsetInLine(lineEl, cr);
		this.lastCaretSnapshot = { lineGuid, offset };
	}

	async insertEquationOnActiveLine() {
		await this.ensureKaTeX();
		const panel = this.ui.getActivePanel();
		const record = panel?.getActiveRecord() || null;
		if (!record) return;

		if (this.lineItemsList.length === 0 || record.guid !== this.activeRecordGuid) {
			await this.refreshRecordItems();
		}

		// Tenta medir o cursor atual primeiro; se a Command Palette já ocultou o caret, usa o snapshot tirado antes dela abrir
		const panelEl = panel?.getElement() || null;
		const caretEl = this.getVisibleCaret(panelEl);
		let targetGuid = null;
		let targetOffset = null;

		if (caretEl) {
			const lineEl = this.findLineUnderCaret(panelEl, caretEl);
			const g = this.extractGuid(lineEl);
			if (g) {
				targetGuid = g;
				targetOffset = this.measureCaretOffsetInLine(lineEl, caretEl.getBoundingClientRect());
			}
		}

		if (!targetGuid && this.lastCaretSnapshot?.lineGuid) {
			targetGuid = this.lastCaretSnapshot.lineGuid;
			targetOffset = this.lastCaretSnapshot.offset;
		}
		if (!targetGuid) {
			targetGuid = this.lastEditedLineGuid;
		}

		if (targetGuid) {
			const item = await this.data.getLineItem(targetGuid);
			if (item && item.getRecord()?.guid === record.guid) {
				const updated = insertEquationAtOffset(item.segments || [], targetOffset);
				await item.setSegments(updated);
				item.segments = updated;
				this.lineItemsByGuid.set(item.guid, item);
				this.hydrateAll();
				this.scheduleHydrate();
				this.setTrackedTimeout(() => this.hydrateAll(), 60);
				this.setTrackedTimeout(() => this.hydrateAll(), 140);
				return;
			}
		}

		const after = this.lineItemsList.length > 0 ? this.lineItemsList[this.lineItemsList.length - 1] : null;
		await record.createLineItem(
			null,
			after,
			'text',
			[makeEquationSegment(EQ_NEW_TOKEN), { type: 'text', text: ' ' }],
			null
		);
		await this.refreshRecordItems();
		this.hydrateAll();
		this.scheduleHydrate();
		this.setTrackedTimeout(() => this.hydrateAll(), 60);
		this.setTrackedTimeout(() => this.hydrateAll(), 140);
	}

	// =========================================================================
	// 4. LISTENERS GLOBAIS EM WINDOW (CAPTURE) — ZERO SELEÇÃO EXTRA, ZERO DELAY
	// =========================================================================

	bindDomListeners() {
		const isOnEquationScrollbar = (eq, e) => {
			if (!eq?.classList?.contains?.('teq-scroll') || typeof e.clientY !== 'number') return false;
			const r = eq.getBoundingClientRect();
			return e.clientY >= r.bottom - 6 && e.clientY <= r.bottom + 2;
		};

		const hitEquation = (e) => {
			const t = /** @type {HTMLElement|null} */ (e.target);
			const direct = t?.closest?.(`${EQ_SELECTOR}, .teq-inline`);
			if (direct) return isOnEquationScrollbar(direct, e) ? null : /** @type {HTMLElement} */ (direct);
			if (!this.hasEquationsInView) return null;
			if (t?.closest?.('.teq-popover, .teq-ac-container, .teq-modal-backdrop')) return null;
			// Evita elementsFromPoint() (layout + hit-test síncrono) ao tocar em linhas sem equações
			const line = t?.closest?.('.line-div, .listitem, .line-item, .ed-line');
			if (line && !line.querySelector('.teq-inline, a[href^="https://thymer.eq/#"]')) return null;
			if (typeof e.clientX === 'number' && typeof e.clientY === 'number' && document.elementsFromPoint) {
				for (const node of document.elementsFromPoint(e.clientX, e.clientY)) {
					const eq = /** @type {HTMLElement} */ (node)?.closest?.(`${EQ_SELECTOR}, .teq-inline`);
					if (eq) return isOnEquationScrollbar(eq, e) ? null : /** @type {HTMLElement} */ (eq);
				}
			}
			return null;
		};

		this.setEqClickPending = (eq) => {
			const prev = this.eqClickPending;
			this.eqClickPending = eq || null;
			if (this.eqClickPending && !this.moveListenersAttached) {
				window.addEventListener('pointermove', this.onPointermove, true);
				window.addEventListener('mousemove', this.onMousemove, true);
				this.moveListenersAttached = true;
			} else if (!this.eqClickPending && this.moveListenersAttached && prev) {
				window.removeEventListener('pointermove', this.onPointermove, true);
				window.removeEventListener('mousemove', this.onMousemove, true);
				this.moveListenersAttached = false;
			}
		};

		const swallow = (e) => {
			e.preventDefault();
			e.stopPropagation();
			e.stopImmediatePropagation();
		};

		this.onKeydown = (e) => {
			if (this.unloaded || this.isSyntheticPlacement) return;
			const target = /** @type {HTMLElement|null} */ (e.target);
			if (target?.closest?.('.teq-popover, .teq-modal-backdrop')) return;

			// Registra o elemento real que detém o foco de edição no Thymer (contenteditable / textarea oculto)
			const curActive = /** @type {HTMLElement|null} */ (document.activeElement);
			if (curActive && curActive !== document.body && curActive !== document.documentElement && !curActive.closest?.('.teq-popover, .teq-modal-backdrop')) {
				this.lastThymerFocusEl = curActive;
			}

			// Antes da Command Palette (Ctrl/Cmd+P) abrir, registra a posição exata do cursor na linha
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p' && !this.activeSession) {
				this.captureCaretSnapshot();
				return;
			}

			// A. Entrada direcional na equação via ← / → + saída de $...$ / $$...$$ nas bordas
			if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !this.activeSession) {
				const dir = e.key === 'ArrowLeft' ? 'left' : 'right';

				// Se está exatamente na borda externa de um $...$ ou $$...$$ e apertou seta para sair, converte agora
				if (this.dollarEditingLineGuid) {
					const panelEl = this.ui.getActivePanel()?.getElement() || null;
					const caretEl = this.getVisibleCaret(panelEl);
					const lineEl = caretEl ? this.findLineUnderCaret(panelEl, caretEl) : null;
					const curGuid = this.extractGuid(lineEl);
					if (curGuid === this.dollarEditingLineGuid && caretEl) {
						const item = this.lineItemsByGuid.get(curGuid);
						const off = this.measureCaretOffsetInLine(lineEl, caretEl.getBoundingClientRect());
						const boundaryTok = item ? findBoundaryDollarToken(item.segments, off, dir) : null;
						if (boundaryTok && (!this.katex || this.renderKaTeX(boundaryTok.latex).ok)) {
							swallow(e);
							this.checkAndConvertDollarTokens(curGuid, true, dir);
							return;
						}
					}
				}

				const match = this.findAdjacentEquation(dir);
				if (match?.el) {
					swallow(e);
					this.openEquationByElement(match.el, match.entryMode);
					return;
				}
				// Se se afastou do último bloco fechado, limpa o estado de saída
				this.lastClosedEq = null;
			}

			// B. Enter sobrepondo equação abre editor em vez de quebrar linha
			if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !this.activeSession) {
				const overlap = this.findOverlappingEquation();
				if (overlap) {
					swallow(e);
					this.openEquationByElement(overlap, 'on-start');
					return;
				}
			}

			if (!this.activeSession) {
				if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
					this.lastTypingAt = 0;
				} else if ((e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) || e.key === 'Backspace' || e.key === 'Delete') {
					this.lastTypingAt = Date.now();
				}
				const prevDollarGuid = this.dollarEditingLineGuid;
				const forceLeave = e.key === 'Enter' || e.key === 'Escape';
				if (prevDollarGuid) {
					requestAnimationFrame(() => {
						this.captureCaretSnapshot();
						this.checkAndConvertDollarTokens(prevDollarGuid, forceLeave);
					});
				} else {
					this.scheduleCaretSnapshot(120);
				}
			}
			if (this.lastClosedEq && e.key.length === 1) this.lastClosedEq = null;
		};

		// Registrado em `window` (capture): executa ANTES de qualquer listener do Thymer no document,
		// impedindo 100% que clicar na equação estenda seleção do cursor anterior até o popover.
		this.onPointerdown = (e) => {
			if (this.unloaded || this.isSyntheticPlacement) return;
			const pe = /** @type {PointerEvent} */ (e);
			if (pe.button !== 0) return;

			const eq = hitEquation(pe);
			if (eq) {
				swallow(pe);
				// Limpa seleção e desvincula foco do editor ANTES de abrir o popover no pointerup
				try { window.getSelection()?.removeAllRanges(); } catch {}
				const active = /** @type {HTMLElement|null} */ (document.activeElement);
				if (active && active !== this.activeSession?.textareaEl && !active.closest?.('.teq-popover, .teq-modal-backdrop')) {
					if (active !== document.body && active !== document.documentElement) {
						this.lastThymerFocusEl = active;
					}
					try { active.blur(); } catch {}
				}
				this.setEqClickPending(eq);
				return;
			}

			const target = /** @type {HTMLElement|null} */ (pe.target);

			// Clique fora do popover: fecha síncronamente ANTES do Thymer processar o clique
			if (this.activeSession && target && !target.closest?.('.teq-popover, .teq-ac-container') && !this.activeSession.widgetEl?.contains(target)) {
				this.activeSession.flushPreview?.();
				this.closePopover(this.activeSession.isValid !== false, 'click', {
					x: pe.clientX,
					y: pe.clientY,
					target
				});
			}

			if (this.dollarEditingLineGuid || target?.closest?.('.listview-items, .line-div, .listitem, .line-item, .ed-line, [contenteditable]')) {
				requestAnimationFrame(() => {
					if (this.unloaded) return;
					this.captureCaretSnapshot();
					if (this.dollarEditingLineGuid) this.checkAndConvertDollarTokens();
				});
			}
		};

		this.onMousedown = (e) => {
			if (this.unloaded || this.isSyntheticPlacement) return;
			if (this.eqClickPending || (e.button === 0 && hitEquation(e))) {
				swallow(e);
				try { window.getSelection()?.removeAllRanges(); } catch {}
				return;
			}
			const target = /** @type {HTMLElement|null} */ (e.target);
			if (this.lastClosedEq && target && !target.closest?.('.teq-popover, .teq-ac-container')) {
				this.lastClosedEq = null;
			}
			if (!this.activeSession || !target) return;
			if (target.closest?.('.teq-popover, .teq-ac-container') || this.activeSession.widgetEl?.contains(target)) return;

			this.activeSession.flushPreview?.();
			this.closePopover(this.activeSession.isValid !== false, 'click', {
				x: e.clientX,
				y: e.clientY,
				target
			});
		};

		this.onPointermove = (e) => {
			if (this.unloaded || !this.eqClickPending) return;
			swallow(e);
			try { window.getSelection()?.removeAllRanges(); } catch {}
		};

		this.onMousemove = (e) => {
			if (this.unloaded || !this.eqClickPending) return;
			swallow(e);
			try { window.getSelection()?.removeAllRanges(); } catch {}
		};

		// Abre o popover APÓS o botão do mouse ser solto (garantindo zero drag-selection residual!)
		this.onPointerup = (e) => {
			if (this.unloaded || this.isSyntheticPlacement) return;
			const eq = this.eqClickPending;
			if (!eq) return;
			this.setEqClickPending(null);
			swallow(e);
			try { window.getSelection()?.removeAllRanges(); } catch {}

			if (e.type === 'pointercancel') return;
			if (this.activeSession?.widgetEl === eq) {
				this.activeSession.textareaEl?.focus({ preventScroll: true });
				return;
			}
			this.openEquationByElement(eq);
		};

		this.onMouseup = (e) => {
			if (this.unloaded || this.isSyntheticPlacement) return;
			if (this.eqClickPending || hitEquation(e)) {
				swallow(e);
				try { window.getSelection()?.removeAllRanges(); } catch {}
			}
		};

		this.onClick = (e) => {
			if (this.unloaded || this.isSyntheticPlacement) return;
			if (hitEquation(e)) {
				swallow(e);
				try { window.getSelection()?.removeAllRanges(); } catch {}
			}
		};

		this.onSelectstart = (e) => {
			if (this.unloaded) return;
			if (this.eqClickPending) {
				swallow(e);
				return;
			}
			const t = /** @type {HTMLElement|null} */ (e.target);
			if (t?.closest?.('.teq-inline')) {
				e.preventDefault();
				e.stopPropagation();
			}
		};

		// Impede qualquer tooltip de link do Thymer ao passar o mouse sobre a equação
		this.onMouseover = (e) => {
			if (this.unloaded || !this.hasEquationsInView) return;
			const t = /** @type {HTMLElement|null} */ (e.target);
			if (t?.closest?.('.teq-inline')) {
				e.stopPropagation();
			}
		};

		// ====== Clipboard: Copy / Cut exporta $$<latex>$$ em Markdown ======
		this.onCopyCapture = (e) => {
			if (this.unloaded) return;
			const target = /** @type {HTMLElement|null} */ (e.target);
			if (target?.closest?.('.teq-popover, .teq-modal-backdrop, input, textarea')) return;

			this.lastCopyHandledSetData = false;
			const cd = /** @type {ClipboardEvent} */ (e).clipboardData;
			if (!cd || typeof cd.setData !== 'function') return;

			const origSetData = cd.setData.bind(cd);
			let lastRawPlain = null;
			let htmlLatexList = [];
			const fallbackLatexList = this.collectActiveSelectionLatexList();

			cd.setData = (type, data) => {
				this.lastCopyHandledSetData = true;
				const t = String(type || '').toLowerCase();
				const val = typeof data === 'string' ? data : String(data ?? '');

				if (t === 'text/plain' || t === 'text/markdown' || t === 'text') {
					lastRawPlain = val;
					const list = htmlLatexList.length > 0 ? htmlLatexList : fallbackLatexList;
					return origSetData(type, replaceEqLinksInPlain(val, list));
				}

				if (t === 'text/html') {
					const extracted = extractEqLatexFromHtml(val);
					if (extracted.length > 0) {
						htmlLatexList = extracted;
						// Se text/plain foi escrito antes com '∑' solto, reescreve agora usando os LaTeX exatos do HTML
						if (lastRawPlain !== null && lastRawPlain.includes(EQ_ANCHOR_CHAR)) {
							origSetData('text/plain', replaceEqLinksInPlain(lastRawPlain, htmlLatexList));
						}
					}
					return origSetData(type, replaceEqLinksInHtml(val));
				}

				return origSetData(type, data);
			};
		};

		this.onCopyBubble = (e) => {
			if (this.unloaded || this.lastCopyHandledSetData) return;
			const target = /** @type {HTMLElement|null} */ (e.target);
			if (target?.closest?.('.teq-popover, .teq-modal-backdrop, input, textarea')) return;

			const sel = window.getSelection();
			if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
			const range = sel.getRangeAt(0);
			const frag = range.cloneContents();
			const eqNodes = frag.querySelectorAll('.teq-inline, [data-teq-href^="https://thymer.eq/#"], a[href^="https://thymer.eq/#"]');
			if (!eqNodes.length) return;

			eqNodes.forEach((node) => {
				const el = /** @type {HTMLElement} */ (node);
				const ltx = el.dataset?.teqLatex || decodeEquationUrl(getEquationHref(el)) || '';
				el.replaceWith(document.createTextNode(formatEquationMarkdown(ltx)));
			});

			const mdText = frag.textContent || '';
			const cd = /** @type {ClipboardEvent} */ (e).clipboardData;
			if (cd) {
				e.preventDefault();
				cd.setData('text/plain', mdText);
			}
		};

		// Intercepta também cópias via navigator.clipboard.writeText (usado por alguns atalhos do Thymer)
		if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && !this.origClipboardWriteText) {
			const origWrite = navigator.clipboard.writeText.bind(navigator.clipboard);
			this.origClipboardWriteText = navigator.clipboard.writeText;
			try {
				navigator.clipboard.writeText = (text) => {
					const active = /** @type {HTMLElement|null} */ (document.activeElement);
					if (active?.closest?.('.teq-popover, .teq-modal-backdrop, input, textarea')) {
						return origWrite(text);
					}
					const str = typeof text === 'string' ? text : String(text ?? '');
					if (str.includes('thymer.eq/#') || str.includes(EQ_ANCHOR_CHAR)) {
						const fallback = this.collectActiveSelectionLatexList();
						return origWrite(replaceEqLinksInPlain(str, fallback));
					}
					return origWrite(text);
				};
			} catch {
				this.origClipboardWriteText = null;
			}
		}

		// ====== Clipboard: Paste converte automaticamente Markdown $...$ / $$...$$ ======
		this.onPaste = (e) => {
			if (this.unloaded) return;
			const target = /** @type {HTMLElement|null} */ (e.target);
			if (target?.closest?.('.teq-popover, .teq-modal-backdrop, input, textarea')) return;

			const cd = /** @type {ClipboardEvent} */ (e).clipboardData;
			const plain = cd?.getData('text/plain') || '';
			const html = cd?.getData('text/html') || '';
			if (!plain.includes('$') && !html.includes('$')) return;

			this.pendingPasteUpgradeUntil = Date.now() + 1200;
			this.setTrackedTimeout(() => this.upgradePastedDollarsInActiveRecord(), 45);
			this.setTrackedTimeout(() => this.upgradePastedDollarsInActiveRecord(), 150);
			this.setTrackedTimeout(() => this.upgradePastedDollarsInActiveRecord(), 340);
		};

		this.onWindowBlur = () => {
			this.setEqClickPending(null);
		};

		this.onReposition = (e) => {
			if (this.isInternalResize) return;
			if (e?.type === 'scroll') {
				if (e.target?.classList?.contains?.('teq-inline')) {
					this.updateScrollFade(/** @type {HTMLElement} */ (e.target));
					return;
				}
				if (this.activeSession) this.positionPopover();
				return;
			}
			if (e?.type === 'resize') {
				if (this.activeSession) this.positionPopover();
				if (!this.hasEquationsInView || this.resizeRafId !== null) return;
				this.resizeRafId = requestAnimationFrame(() => {
					this.resizeRafId = null;
					if (this.unloaded || !this.hasEquationsInView) return;
					document.querySelectorAll('.teq-inline').forEach((el) => {
						this.updateScrollFade(/** @type {HTMLElement} */ (el));
					});
				});
				return;
			}
			if (this.activeSession) this.positionPopover();
		};

		window.addEventListener('keydown', this.onKeydown, true);
		window.addEventListener('pointerdown', this.onPointerdown, true);
		window.addEventListener('pointerup', this.onPointerup, true);
		window.addEventListener('pointercancel', this.onPointerup, true);
		window.addEventListener('mousedown', this.onMousedown, true);
		window.addEventListener('mouseup', this.onMouseup, true);
		window.addEventListener('click', this.onClick, true);
		window.addEventListener('selectstart', this.onSelectstart, true);
		window.addEventListener('mouseover', this.onMouseover, true);
		window.addEventListener('pointerover', this.onMouseover, true);
		window.addEventListener('copy', this.onCopyCapture, true);
		window.addEventListener('cut', this.onCopyCapture, true);
		window.addEventListener('copy', this.onCopyBubble, false);
		window.addEventListener('cut', this.onCopyBubble, false);
		window.addEventListener('paste', this.onPaste, true);
		window.addEventListener('blur', this.onWindowBlur);
		window.addEventListener('scroll', this.onReposition, { capture: true, passive: true });
		window.addEventListener('resize', this.onReposition, { passive: true });
	}

	// =========================================================================
	// 5. HIDRATAÇÃO ATÔMICA (SEM HREF VISÍVEL, SEM TOOLTIP, COM COUNTERS)
	// =========================================================================

	scheduleHydrate() {
		if (this.unloaded || this.hydrateRafId !== null) return;
		this.hydrateRafId = requestAnimationFrame(() => {
			this.hydrateRafId = null;
			if (!this.unloaded) this.hydrateAll();
		});
	}

	scheduleSyncCaretScale(specificCaret = null) {
		if (this.unloaded) return;
		if (specificCaret) this.pendingCaretEl = specificCaret;
		if (this.caretScaleRafId !== null) return;
		this.caretScaleRafId = requestAnimationFrame(() => {
			this.caretScaleRafId = null;
			const target = this.pendingCaretEl;
			this.pendingCaretEl = null;
			if (!this.unloaded) this.syncCaretScale(target?.isConnected ? target : null);
		});
	}

	scheduleScrollFade(el) {
		if (this.unloaded || !el) return;
		this.pendingScrollFadeEls.add(el);
		if (this.scrollFadeRafId !== null) return;
		this.scrollFadeRafId = requestAnimationFrame(() => {
			this.scrollFadeRafId = null;
			if (this.unloaded) {
				this.pendingScrollFadeEls.clear();
				return;
			}
			const batch = Array.from(this.pendingScrollFadeEls);
			this.pendingScrollFadeEls.clear();
			for (const node of batch) {
				if (node?.isConnected) this.updateScrollFade(node);
			}
		});
	}

	setTrackedTimeout(fn, ms) {
		if (this.unloaded) return null;
		const id = setTimeout(() => {
			this.pendingTimers?.delete(id);
			if (!this.unloaded) fn();
		}, ms);
		this.pendingTimers?.add(id);
		return id;
	}

	clearTallCaret(keepEl = null) {
		if (this.tallCaretEl && this.tallCaretEl !== keepEl) {
			this.tallCaretEl.classList.remove('teq-caret-tall');
			this.tallCaretEl = null;
		}
	}

	attachCaretObserver(caretEl) {
		if (!caretEl || this.caretObservers.has(caretEl)) return;
		// Prune detached caret observers to prevent memory & observer leaks across panel navigations
		for (const [el, obs] of this.caretObservers.entries()) {
			if (!el.isConnected) {
				try { obs.disconnect(); } catch {}
				this.caretObservers.delete(el);
			}
		}
		const obs = new MutationObserver(() => {
			if (!this.unloaded && this.hasEquationsInView) this.scheduleSyncCaretScale(caretEl);
		});
		obs.observe(caretEl, { attributes: true, attributeFilter: ['data-x', 'data-y', 'style'] });
		this.caretObservers.set(caretEl, obs);
		if (this.hasEquationsInView) this.scheduleSyncCaretScale(caretEl);
	}

	/**
	 * Mede a altura e o `top` reais de um caractere de texto normal na linha (fora de `.teq-inline`),
	 * na mesma faixa vertical `refY` quando disponível, para nunca deixar o cursor encolher ou desalinhar.
	 */
	measureLineTextBaseline(lineEl, refY = null) {
		if (!lineEl?.isConnected) return null;
		const textHost = /** @type {HTMLElement|null} */ (lineEl.querySelector('.lineitem-text') || lineEl);
		const fs = parseFloat(window.getComputedStyle(textHost).fontSize) || 16;
		const fallbackH = Math.round(fs * 1.2 * 10) / 10;

		const walker = document.createTreeWalker(lineEl, NodeFilter.SHOW_TEXT, {
			acceptNode: (n) => {
				if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
				const p = n.parentElement;
				if (!p || p.closest('.teq-inline, .listview-caret-self')) return NodeFilter.FILTER_REJECT;
				return NodeFilter.FILTER_ACCEPT;
			}
		});
		const range = document.createRange();
		let best = null;
		let bestDist = Infinity;
		let tn;
		while ((tn = walker.nextNode())) {
			const txt = tn.nodeValue || '';
			if (refY !== null && txt.length > 4) {
				range.selectNodeContents(tn);
				const nr = range.getBoundingClientRect();
				if (nr.height > 0) {
					if (refY < nr.top - 28 || refY > nr.bottom + 28) continue;
					// TextNode em uma única linha visual: basta medir o primeiro caractere visível
					if (nr.height <= fs * 2) {
						for (let i = 0; i < txt.length; i++) {
							if (txt[i] === ' ' || txt[i] === '\n' || txt[i] === '\u200b') continue;
							range.setStart(tn, i);
							range.setEnd(tn, i + 1);
							const tr = range.getBoundingClientRect();
							if (tr.width <= 0 || tr.height <= 4) continue;
							const dist = Math.abs((tr.top + tr.bottom) / 2 - refY);
							if (dist < bestDist) {
								bestDist = dist;
								best = tr;
								if (dist <= 6) return { top: tr.top, height: tr.height, fallbackH };
							}
							break;
						}
						continue;
					}
				}
			}
			for (let i = 0; i < txt.length; i++) {
				if (txt[i] === ' ' || txt[i] === '\n' || txt[i] === '\u200b') continue;
				range.setStart(tn, i);
				range.setEnd(tn, i + 1);
				const tr = range.getBoundingClientRect();
				if (tr.width <= 0 || tr.height <= 4) continue;
				if (refY === null) {
					return { top: tr.top, height: tr.height, fallbackH };
				}
				const dist = Math.abs((tr.top + tr.bottom) / 2 - refY);
				if (dist < bestDist) {
					bestDist = dist;
					best = tr;
					if (dist <= 6) return { top: tr.top, height: tr.height, fallbackH };
				}
			}
		}
		if (best && (refY === null || bestDist <= 28)) {
			return { top: best.top, height: best.height, fallbackH };
		}
		return { top: null, height: fallbackH, fallbackH };
	}

	/**
	 * Ajusta suavemente a altura e o alinhamento vertical do cursor nativo do Thymer:
	 * - Em blocos LaTeX altos (\displaystyle, frações grandes, matrizes): expande suavemente igual aos títulos.
	 * - Em equações inline normais ou texto ao redor: garante que o cursor NUNCA encolha nem desalinhe
	 *   (ex: quando o range nativo do Thymer toca sub-elementos KaTeX menores ou deslocados).
	 */
	syncCaretScale(specificCaret = null) {
		if (this.unloaded || !this.caretStyleEl) return;

		if (this.activeSession || !this.hasEquationsInView) {
			this.clearTallCaret();
			if (specificCaret?.classList?.contains('teq-caret-tall')) {
				specificCaret.classList.remove('teq-caret-tall');
			}
			return;
		}

		const panelEl = this.ui.getActivePanel()?.getElement() || null;
		const caret = specificCaret || this.getVisibleCaret(panelEl);
		if (!caret || !caret.isConnected) return;

		const cr = caret.getBoundingClientRect();
		if (cr.width === 0 && cr.height === 0) return;

		const isTyping = Date.now() - this.lastTypingAt < 180;
		if (isTyping) {
			if (this.caretResyncTimer) clearTimeout(this.caretResyncTimer);
			this.caretResyncTimer = setTimeout(() => {
				this.caretResyncTimer = null;
				if (!this.unloaded && !this.activeSession && this.hasEquationsInView) this.syncCaretScale();
			}, 190);
		}

		// Usa as coordenadas de DESTINO imediatas (`style.left` / `style.top`) quando disponíveis,
		// evitando ler posições intermediárias de transição CSS que causavam desalinhamento inicial + salto.
		const cs = window.getComputedStyle(caret);
		const currentMarginTop = parseFloat(cs.marginTop) || 0;
		const styleTop = parseFloat(caret.style.top);
		const styleLeft = parseFloat(caret.style.left);

		let nativeTop = cr.top - currentMarginTop;
		let caretLeft = cr.left;
		let destTop = styleTop;
		let destLeft = styleLeft;
		if ((Number.isNaN(destTop) || Number.isNaN(destLeft)) && caret.style.transform) {
			const tm = caret.style.transform.match(/translate(?:3d)?\(\s*(-?[\d.]+)px\s*,\s*(-?[\d.]+)px/);
			if (tm) {
				if (Number.isNaN(destLeft)) destLeft = parseFloat(tm[1]);
				if (Number.isNaN(destTop)) destTop = parseFloat(tm[2]);
			}
		}
		if (caret.offsetParent && (!Number.isNaN(destTop) || !Number.isNaN(destLeft))) {
			const op = /** @type {HTMLElement} */ (caret.offsetParent);
			const opRect = op.getBoundingClientRect();
			const opCs = window.getComputedStyle(op);
			const bt = parseFloat(opCs.borderTopWidth) || 0;
			const bl = parseFloat(opCs.borderLeftWidth) || 0;
			if (!Number.isNaN(destTop)) nativeTop = opRect.top + bt - op.scrollTop + destTop;
			if (!Number.isNaN(destLeft)) caretLeft = opRect.left + bl - op.scrollLeft + destLeft;
		}

		const inlineH = parseFloat(caret.style.height);
		const provisionalH = inlineH > 0 ? inlineH : (this.baseCaretHeight || 19.2);
		const nativeCy = nativeTop + provisionalH / 2;

		// Localiza a linha real sob o cursor pelas coordenadas nativas (sem margin-top residual)
		const lineEl = this.findLineAtPoint(panelEl, caretLeft, nativeCy);
		const eqScope = lineEl || panelEl || document;
		const eqs = eqScope.querySelectorAll(`${EQ_SELECTOR}, .teq-inline`);

		// Fast-path: se a linha sob o cursor não contém nenhuma equação, evita measureLineTextBaseline()
		if (lineEl && eqs.length === 0) {
			if (inlineH >= 12 && inlineH <= 36) {
				this.baseCaretHeight = inlineH;
			} else if (!caret.classList.contains('teq-caret-tall') && cr.height >= 12 && cr.height <= 36) {
				this.baseCaretHeight = cr.height;
			}
			if (caret.classList.contains('teq-caret-tall')) {
				caret.classList.remove('teq-caret-tall');
			}
			return;
		}

		const lineMetrics = lineEl ? this.measureLineTextBaseline(lineEl, nativeCy) : null;
		const expectedTextH = lineMetrics?.height || this.baseCaretHeight || 19.2;

		// Só atualiza `baseCaretHeight` com alturas saudáveis (nunca contaminada por sub-glifo KaTeX encolhido)
		if (inlineH >= expectedTextH - 1.5 && inlineH <= 36) {
			this.baseCaretHeight = inlineH;
		} else if (!caret.classList.contains('teq-caret-tall') && cr.height >= expectedTextH - 1.5 && cr.height <= 36) {
			this.baseCaretHeight = cr.height;
		}
		const nativeH = inlineH > 0 ? inlineH : expectedTextH;

		let matchedRuleRect = null;
		let onAnyEquation = false;

		for (const w of eqs) {
			const el = /** @type {HTMLElement} */ (w);
			const r = el.getBoundingClientRect();
			if (r.width <= 0.5 || r.height <= 0.5) continue;
			if (nativeCy < r.top - 10 || nativeCy > r.bottom + 10) continue;

			const onBlock = caretLeft >= r.left - 1.5 && caretLeft <= r.right - 1.5;
			if (!onBlock) continue;
			onAnyEquation = true;

			if (r.height > expectedTextH + 3.5) {
				if (!isTyping) {
					matchedRuleRect = { top: r.top, height: r.height };
				}
			} else {
				const sib = this.getSiblingTextRect(el);
				const targetH = sib ? sib.height : expectedTextH;
				const targetTop = sib ? sib.top : (r.top + (r.height - targetH) / 2);
				if (Math.abs(nativeH - targetH) > 1.5 || Math.abs(nativeTop - targetTop) > 1.5) {
					matchedRuleRect = { top: targetTop, height: targetH };
				}
			}
			break;
		}

		// Se está no texto ao redor de uma equação e o Thymer encolheu ou desalinhou o cursor, restaura à linha base normal
		if (!onAnyEquation && eqs.length > 0 && lineMetrics) {
			const shrunk = inlineH > 0 && inlineH < expectedTextH - 2;
			const misaligned = lineMetrics.top !== null && Math.abs(nativeTop - lineMetrics.top) > 3.5;
			if (shrunk || misaligned) {
				matchedRuleRect = {
					top: lineMetrics.top !== null ? lineMetrics.top : nativeTop,
					height: expectedTextH
				};
			}
		}

		// Garante que nenhum outro caret residual no DOM fique com `.teq-caret-tall` (evita cursor duplicado)
		this.clearTallCaret(matchedRuleRect ? caret : null);

		if (matchedRuleRect) {
			const targetH = Math.round(matchedRuleRect.height * 10) / 10;
			const targetDy = Math.round((matchedRuleRect.top - nativeTop) * 10) / 10;
			const rule = `div.listview-caret-self.teq-caret-tall{height:${targetH}px!important;margin-top:${targetDy}px!important;}`;
			if (this.caretStyleEl.textContent !== rule) {
				this.caretStyleEl.textContent = rule;
			}
			if (!caret.classList.contains('teq-caret-tall')) {
				caret.classList.add('teq-caret-tall');
			}
			this.tallCaretEl = caret;
		}
	}

	/** Encontra a `.line-div` / `.listitem` que contém o ponto `(px, py)` no painel */
	findLineAtPoint(panelEl, px, py) {
		const root = panelEl || document;
		if (document.elementsFromPoint) {
			for (const node of document.elementsFromPoint(px, py)) {
				const el = /** @type {HTMLElement} */ (node);
				if (el.closest?.('.teq-popover, .teq-ac-container, .listview-caret-self')) continue;
				const line = el.closest?.('.line-div, .listitem, .line-item, .ed-line');
				if (line && root.contains(line)) return /** @type {HTMLElement} */ (line);
			}
		}
		for (const el of root.querySelectorAll('.line-div, .listitem, .line-item, .ed-line')) {
			const r = el.getBoundingClientRect();
			if (r.height > 0 && py >= r.top - 2 && py <= r.bottom + 2) {
				return /** @type {HTMLElement} */ (el);
			}
		}
		return null;
	}

	startObserver() {
		if (this.domObserver) this.domObserver.disconnect();
		document.querySelectorAll('.listview-caret-self').forEach((c) => this.attachCaretObserver(c));
		this.domObserver = new MutationObserver((mutations) => {
			if (this.unloaded || this.isHydrating) return;
			let relevant = false;
			for (const m of mutations) {
				const t = /** @type {HTMLElement|null} */ (m.target);
				const tEl = t?.nodeType === 1 ? t : t?.parentElement;
				if (tEl && tEl.closest?.('.teq-popover, .teq-ac-container, .teq-modal-backdrop, .listview-caret-self, #teq-dim-cache, #teq-caret-scale')) {
					continue;
				}
				if (m.type === 'characterData') {
					if (this.hasEquationsInView) relevant = true;
					continue;
				}
				for (const node of m.addedNodes) {
					if (node.nodeType !== 1) continue;
					const el = /** @type {HTMLElement} */ (node);
					if (el.classList?.contains('listview-caret-self')) {
						this.attachCaretObserver(el);
						continue;
					}
					if (el.childElementCount > 0 && !el.classList?.contains('teq-inline') && el.querySelectorAll) {
						el.querySelectorAll('.listview-caret-self').forEach((c) => this.attachCaretObserver(c));
					}
					relevant = true;
				}
				if (!relevant && m.removedNodes.length > 0 && this.hasEquationsInView) {
					relevant = true;
				}
			}
			if (!relevant) return;
			// Hydrate synchronously inside MutationObserver (before browser paint) so recreated links never flash '∑'
			this.hydrateAll();
			this.scheduleHydrate();
			if (this.hasEquationsInView) this.scheduleSyncCaretScale();
		});
		this.domObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
	}

	/**
	 * Mede o retângulo do caractere de texto irmão que está ESTRITAMENTE na mesma linha visual
	 * do bloco LaTeX (nunca pegando texto de uma linha visual acima/abaixo em parágrafos quebrados).
	 */
	getSiblingTextRect(widgetEl) {
		const lineEl = this.findLineElement(widgetEl);
		if (!lineEl) return null;
		const wr = widgetEl.getBoundingClientRect();
		if (wr.width === 0 && wr.height === 0) return null;

		const walker = document.createTreeWalker(lineEl, NodeFilter.SHOW_TEXT, {
			acceptNode: (n) => {
				if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
				const p = n.parentElement;
				if (!p || p.closest('.teq-inline, .listview-caret-self')) return NodeFilter.FILTER_REJECT;
				return NodeFilter.FILTER_ACCEPT;
			}
		});
		const range = document.createRange();
		let best = null;
		let bestDist = Infinity;
		let tn;
		const checkChar = (node, idx) => {
			range.setStart(node, idx);
			range.setEnd(node, idx + 1);
			const tr = range.getBoundingClientRect();
			if (tr.width <= 0 || tr.height <= 0) return false;
			const tcy = (tr.top + tr.bottom) / 2;
			if (tcy >= wr.top + 1 && tcy <= wr.bottom - 1) {
				const dist = Math.min(Math.abs(tr.right - wr.left), Math.abs(tr.left - wr.right));
				if (dist < bestDist) {
					bestDist = dist;
					best = tr;
					if (dist < 16) return true;
				}
			}
			return false;
		};

		while ((tn = walker.nextNode())) {
			const txt = tn.nodeValue || '';
			// Fast skip: if the entire text node lies outside the vertical band of the equation, skip all chars
			range.selectNodeContents(tn);
			const nr = range.getBoundingClientRect();
			if (nr.bottom < wr.top + 1 || nr.top > wr.bottom - 1) continue;

			// Fast edge probe: check the character closest to the equation first (usually hits dist < 16 in 1 read)
			if (nr.right <= wr.left + 8) {
				for (let i = txt.length - 1; i >= 0; i--) {
					if (txt[i] !== ' ' && txt[i] !== '\n') {
						if (checkChar(tn, i)) return best;
						break;
					}
				}
			} else if (nr.left >= wr.right - 8) {
				for (let i = 0; i < txt.length; i++) {
					if (txt[i] !== ' ' && txt[i] !== '\n') {
						if (checkChar(tn, i)) return best;
						break;
					}
				}
			}

			for (let i = 0; i < txt.length; i++) {
				if (txt[i] === ' ' || txt[i] === '\n') continue;
				if (checkChar(tn, i)) return best;
			}
		}
		return best;
	}

	getLineTextMidY(widgetEl) {
		const tr = this.getSiblingTextRect(widgetEl);
		if (tr) return (tr.top + tr.bottom) / 2;
		const wr = widgetEl.getBoundingClientRect();
		return wr.top + wr.height / 2;
	}

	/**
	 * Solicita ao Thymer o recálculo imediato da posição (left, top) do caret quando uma equação
	 * muda de geometria na linha ativa (ex: transição modo bloco \displaystyle ↔ modo inline ao digitar).
	 */
	requestThymerCaretRelayout() {
		if (this.unloaded || this.activeSession || this.relayoutRafId !== null) return;
		this.relayoutRafId = requestAnimationFrame(() => {
			this.relayoutRafId = null;
			if (this.unloaded || this.activeSession) return;
			this.isInternalResize = true;
			try {
				window.dispatchEvent(new Event('resize'));
				document.dispatchEvent(new Event('selectionchange'));
			} catch {} finally {
				this.isInternalResize = false;
			}
			this.syncCaretScale();
		});
	}

	recordEquationDimensions(el, href, deferRebuild = false) {
		if (!el?.isConnected || !href || href.endsWith(EQ_NEW_TOKEN) || !this.dimStyleEl) return false;

		const r = el.getBoundingClientRect();
		if (r.width < 2 || r.height < 2) return false;

		const isScroll = el.classList.contains('teq-scroll');
		let vAlign = 0;
		if (!isScroll) {
			const strut = /** @type {HTMLElement|null} */ (el.querySelector('.katex .strut'));
			const strutVaEm = strut?.style?.verticalAlign ? parseFloat(strut.style.verticalAlign) : NaN;
			if (!Number.isNaN(strutVaEm) && strutVaEm <= 0) {
				const fontSize = parseFloat(window.getComputedStyle(el).fontSize) || 15;
				vAlign = strutVaEm * fontSize;
			} else {
				const tr = this.getSiblingTextRect(el);
				if (tr) vAlign = -Math.max(0, r.bottom - (tr.bottom - 3));
			}
		}

		const prev = this.dimCache.get(href);
		if (
			prev &&
			prev.scroll === isScroll &&
			Math.abs(prev.w - r.width) < 0.6 &&
			Math.abs(prev.h - r.height) < 0.6 &&
			Math.abs(prev.va - vAlign) < 0.8
		) {
			return false;
		}
		if (!this.dimCache.has(href) && this.dimCache.size >= DIM_CACHE_MAX) {
			const oldestKey = this.dimCache.keys().next().value;
			if (oldestKey !== undefined) this.dimCache.delete(oldestKey);
		}
		this.dimCache.set(href, { w: r.width, h: r.height, va: vAlign, scroll: isScroll });
		if (!deferRebuild) this.rebuildDimCacheCSS();
		return true;
	}

	rebuildDimCacheCSS() {
		if (!this.dimStyleEl) return;
		let css = '';
		for (const [href, d] of this.dimCache.entries()) {
			const escHref = href.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
			const vaRule = d.scroll ? 'middle' : `${d.va.toFixed(1)}px`;
			css += `a[href="${escHref}"]:not([data-teq-rendered="1"]){display:inline-block!important;box-sizing:border-box!important;width:${d.w.toFixed(1)}px!important;height:${d.h.toFixed(1)}px!important;vertical-align:${vaRule}!important;color:transparent!important;background:transparent!important;overflow:hidden!important;}\n`;
		}
		this.dimStyleEl.textContent = css;
	}

	hydrateAll() {
		if (this.unloaded || !this.katex || this.isHydrating) return;
		this.isHydrating = true;
		try {
			const roots = new Set();
			const panels = [...(this.ui.getPanels() || [])];
			const active = this.ui.getActivePanel();
			if (active && !panels.includes(active)) panels.push(active);

			for (const p of panels) {
				if (!p?.getActiveRecord()) continue;
				const el = p.getElement();
				if (el) roots.add(el);
			}
			if (roots.size === 0) {
				document.querySelectorAll('.panel').forEach((el) => roots.add(el));
			}

			let totalLinks = 0;
			for (const root of roots) {
				totalLinks += this.hydrateEquationLinks(/** @type {HTMLElement} */ (root));
			}
			this.hasEquationsInView = totalLinks > 0;
		} finally {
			try { this.domObserver?.takeRecords(); } catch {}
			this.isHydrating = false;
		}
	}

	/**
	 * Retorna true quando o bloco LaTeX está sozinho na linha (sem nenhum texto visível ou outro bloco
	 * além de espaços em branco) → ativa o modo bloco com \displaystyle por padrão.
	 */
	isStandaloneEquationOnLine(el, lineEl = null) {
		const line = lineEl || this.findLineElement(el);
		if (!line) return false;

		// Se houver mais de uma equação na mesma linha, fica em modo inline
		const eqsInLine = line.querySelectorAll(`${EQ_SELECTOR}, .teq-inline`);
		if (eqsInLine.length > 1) return false;

		// Verifica se há outros elementos inline não-equação (links, menções, refs, datas, imagens)
		const otherInline = line.querySelector('a:not(.teq-inline), img, [data-type="mention"], [data-type="ref"], [data-type="datetime"], [data-type="hashtag"]');
		if (otherInline && !el.contains(otherInline)) return false;

		// Percorre nós de texto da linha fora da equação e do cursor
		const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT, {
			acceptNode: (n) => {
				const p = n.parentElement;
				if (!p || p.closest('.teq-inline, .listview-caret-self')) return NodeFilter.FILTER_REJECT;
				return NodeFilter.FILTER_ACCEPT;
			}
		});
		let tn;
		while ((tn = walker.nextNode())) {
			if ((tn.nodeValue || '').trim().length > 0) return false;
		}
		return true;
	}

	hydrateEquationLinks(container) {
		const links = Array.from(container.querySelectorAll(EQ_SELECTOR));

		if (links.length === 0 && this.lineItemsList.some((it) => (it.segments || []).some(isEquationSegment))) {
			const eqItems = this.lineItemsList.filter((it) => (it.segments || []).some(isEquationSegment));
			for (const node of container.querySelectorAll('a, [class*="link"], [data-type="linkobj"]')) {
				const el = /** @type {HTMLElement} */ (node);
				if (el.classList.contains('teq-inline')) { links.push(el); continue; }
				if ((el.textContent || '').trim() !== EQ_ANCHOR_CHAR) continue;
				const lineEl = this.findLineElement(el);
				const guid = this.extractGuid(lineEl);
				const item = (guid && this.lineItemsByGuid.get(guid)) || eqItems[0];
				const eqSegs = (item?.segments || []).filter(isEquationSegment);
				if (!eqSegs.length) continue;
				const existingInLine = lineEl ? lineEl.querySelectorAll('.teq-inline').length : 0;
				const seg = eqSegs[existingInLine] || eqSegs[0];
				if (seg?.text?.link) {
					el.dataset.teqHref = seg.text.link;
					links.push(el);
				}
			}
		}

		if (links.length === 0) return 0;

		const hasCounters = Object.keys(this.compiled.counterDefaults).length > 0 ||
			links.some((el) => /\\(?:ref)?stepcounter|\\setcounter|\\addtocounter/.test(decodeEquationUrl(getEquationHref(el)) || ''));
		const counterState = hasCounters ? { ...this.compiled.counterDefaults } : null;

		const lineCounter = new Map();
		let autoOpen = null;
		let layoutDeltaDetected = false;
		let fullWidthCandidate = null;
		/** @type {Array<{el: HTMLElement, href: string, latex: string, isNew: boolean, isBlock: boolean, displayFlag: string, occ: number, lineEl: HTMLElement|null, precomputedProcessed: string|null, beforeW: number, beforeH: number}>} */
		const toRender = [];
		/** @type {Array<{el: HTMLElement, href: string, lineEl: HTMLElement|null, isBlock: boolean, beforeW: number, beforeH: number}>} */
		const pendingMeasures = [];

		for (const node of links) {
			const el = /** @type {HTMLElement} */ (node);
			const href = getEquationHref(el);
			const decoded = decodeEquationUrl(href);
			if (decoded === null) continue;

			const lineEl = this.findLineElement(el);
			const occ = lineEl ? (lineCounter.get(lineEl) || 0) : 0;
			if (lineEl) lineCounter.set(lineEl, occ + 1);

			const isNew = decoded === EQ_NEW_TOKEN;
			const latex = isNew ? '' : decoded;
			const isBlock = this.isStandaloneEquationOnLine(el, lineEl);
			const displayFlag = isBlock ? '1' : '0';
			const occStr = String(occ);

			if (el.dataset.teqHref !== href) el.dataset.teqHref = href;
			if (el.hasAttribute('href')) el.removeAttribute('href');
			if (el.hasAttribute('title')) el.removeAttribute('title');
			if (el.hasAttribute('data-tooltip')) el.removeAttribute('data-tooltip');
			if (!el.classList.contains('teq-inline')) el.classList.add('teq-inline');
			if (el.dataset.teqIndex !== occStr) el.dataset.teqIndex = occStr;

			if (
				this.activeSession &&
				!this.activeSession.widgetEl?.isConnected &&
				((isNew && this.activeSession.initialLatex === EQ_NEW_TOKEN) ||
					(!isNew && this.activeSession.occIndex === occ && this.activeSession.initialLatex === latex))
			) {
				const sess = this.activeSession;
				const elGuid = this.extractGuid(lineEl);
				const sameLine =
					(sess.lineEl && lineEl === sess.lineEl) ||
					(sess.lineGuid && elGuid && elGuid === sess.lineGuid) ||
					(!sess.lineGuid && sess.anchorRect && Math.abs(el.getBoundingClientRect().top - sess.anchorRect.top) <= 24);
				if (sameLine) {
					sess.widgetEl = el;
					sess.lineEl = lineEl;
					if (elGuid) sess.lineGuid = elGuid;
					el.dataset.teqLatex = latex;
					el.dataset.teqDisplay = displayFlag;
					el.dataset.teqRendered = '1';
					this.updateWidgetVisual(el, sess.textareaEl?.value || latex, true, counterState, isBlock);
					continue;
				}
			}

			if (this.activeSession && this.activeSession.widgetEl === el) continue;

			// Pré-processa counters uma única vez para permitir cache e early-skip mesmo com counters ativos
			const precomputedProcessed = hasCounters && !isNew && latex
				? this.compiled.preprocess(latex.trim(), counterState)
				: null;

			if (
				el.dataset.teqRendered === '1' &&
				el.dataset.teqLatex === latex &&
				el.dataset.teqDisplay === displayFlag &&
				(!hasCounters || el.dataset.teqProcessed === (precomputedProcessed ?? '')) &&
				el.firstElementChild &&
				el.querySelector('.katex, .teq-icon')
			) {
				continue;
			}

			toRender.push({
				el,
				href,
				latex,
				isNew,
				isBlock,
				displayFlag,
				occ,
				lineEl,
				precomputedProcessed,
				beforeW: 0,
				beforeH: 0
			});
		}

		// Fase 0 (leitura em lote antes de qualquer mutação DOM — evita layout thrashing read->write->read)
		for (const item of toRender) {
			if (!item.isNew && item.latex) {
				const beforeBox = item.el.getBoundingClientRect();
				item.beforeW = beforeBox.width;
				item.beforeH = beforeBox.height;
			}
		}

		// Fase 1 (escrita em lote — nenhuma leitura de layout durante o loop)
		for (const item of toRender) {
			const { el, href, latex, isNew, isBlock, displayFlag, occ, lineEl, precomputedProcessed } = item;
			el.dataset.teqLatex = latex;
			el.dataset.teqDisplay = displayFlag;
			if (precomputedProcessed !== null) el.dataset.teqProcessed = precomputedProcessed;
			el.dataset.teqRendered = '1';
			this.updateWidgetVisual(el, latex, isNew, counterState, isBlock, true, precomputedProcessed);
			if (!isNew && latex) {
				pendingMeasures.push({
					el,
					href,
					lineEl,
					isBlock,
					beforeW: item.beforeW,
					beforeH: item.beforeH
				});
			}

			if (isNew && !this.activeSession) {
				autoOpen = { widgetEl: el, occ, lineEl };
			}
		}

		// Fase 2 (leitura em lote + escrita em lote + única reconstrução de CSS de dimensões)
		if (pendingMeasures.length > 0) {
			// 2a. Lê geometria e overflow de todos antes de alternar classes
			const scrollStates = pendingMeasures.map((m) => {
				const el = m.el;
				const overflows = el.scrollWidth > el.clientWidth + 2;
				const canLeft = overflows && el.scrollLeft > 2;
				const canRight = overflows && el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
				const afterBox = el.getBoundingClientRect();
				return { m, overflows, canLeft, canRight, afterBox };
			});

			// 2b. Aplica classes de scroll/fade em lote
			for (const s of scrollStates) {
				const el = s.m.el;
				el.classList.toggle('teq-scroll', s.overflows);
				el.classList.toggle('teq-fade-left', s.canLeft);
				el.classList.toggle('teq-fade-right', s.canRight);
				this.scheduleScrollFade(el);
			}

			// 2c. Registra dimensões no cache e detecta delta/overflow de linha
			let dimCacheChanged = false;
			for (const s of scrollStates) {
				const { m, afterBox } = s;
				if (this.recordEquationDimensions(m.el, m.href, true)) {
					dimCacheChanged = true;
				}
				if (Math.abs(afterBox.width - m.beforeW) > 1.5 || Math.abs(afterBox.height - m.beforeH) > 1.5) {
					layoutDeltaDetected = true;
				}
				if (!m.isBlock && !fullWidthCandidate && this.isEquationFullLineWidth(m.el, m.lineEl)) {
					fullWidthCandidate = m.el;
				}
			}
			if (dimCacheChanged) {
				this.rebuildDimCacheCSS();
			}
		}

		if (layoutDeltaDetected && !this.activeSession && !autoOpen) {
			this.requestThymerCaretRelayout();
		}

		if (fullWidthCandidate && !this.activeSession && !autoOpen && !this.isSplittingLine) {
			const cand = fullWidthCandidate;
			setTimeout(() => {
				if (!this.activeSession && !this.isSplittingLine && !this.unloaded && cand.isConnected) {
					this.checkAndPromoteFullWidthOnLine(cand);
				}
			}, 30);
		}

		if (autoOpen) {
			this.openPopover({
				widgetEl: autoOpen.widgetEl,
				latex: '',
				isNew: true,
				occIndex: autoOpen.occ,
				lineEl: autoOpen.lineEl
			});
		}

		return links.length;
	}

	/** Verifica se a equação já ocupa praticamente toda a largura disponível da linha (100% ou em overflow) */
	isEquationFullLineWidth(el, lineEl = null) {
		if (!el?.isConnected) return false;
		if (el.classList.contains('teq-scroll') || el.scrollWidth > el.clientWidth + 2) return true;
		const r = el.getBoundingClientRect();
		if (r.width <= 40) return false;

		// Encontra o ancestral de bloco mais próximo (ex: .line-div) para obter a largura útil real da linha
		let blockParent = el.parentElement;
		while (blockParent && blockParent !== document.body) {
			const cs = window.getComputedStyle(blockParent);
			if (cs.display !== 'inline' && blockParent.clientWidth > 80) {
				const pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
				const availW = blockParent.clientWidth - pad;
				if (availW > 80) return r.width >= availW - 10;
				break;
			}
			blockParent = blockParent.parentElement;
		}
		const fallbackW = lineEl?.clientWidth || 0;
		return fallbackW > 80 && r.width >= fallbackW - 10;
	}

	/** Encontra o elemento DOM de uma linha pelo seu `guid` dentro do painel ativo */
	findLineElementByGuid(guid, panelEl = null) {
		if (!guid) return null;
		const root = panelEl || this.ui.getActivePanel()?.getElement() || document;
		const direct = root.querySelector(`[data-guid="${guid}"], [data-item-guid="${guid}"], [data-line-guid="${guid}"]`);
		if (direct) return /** @type {HTMLElement} */ (direct);
		for (const el of root.querySelectorAll('.line-div, .listitem, .line-item, .ed-line')) {
			if (this.extractGuid(el) === guid) return /** @type {HTMLElement} */ (el);
		}
		return null;
	}

	/** Posiciona o cursor no final do texto de uma linha (usado após quebrar automaticamente uma linha cheia) */
	placeCaretAtEndOfLineGuid(guid) {
		const panelEl = this.ui.getActivePanel()?.getElement() || null;
		const lineEl = this.findLineElementByGuid(guid, panelEl);
		if (!lineEl?.isConnected) return false;
		const walker = document.createTreeWalker(lineEl, NodeFilter.SHOW_TEXT, {
			acceptNode: (n) => {
				if (!n.nodeValue || n.nodeValue.length === 0) return NodeFilter.FILTER_REJECT;
				const p = n.parentElement;
				if (!p || p.closest('.teq-inline, .listview-caret-self')) return NodeFilter.FILTER_REJECT;
				return NodeFilter.FILTER_ACCEPT;
			}
		});
		const range = document.createRange();
		let lastRect = null;
		let tn;
		while ((tn = walker.nextNode())) {
			const len = tn.nodeValue.length;
			range.setStart(tn, Math.max(0, len - 1));
			range.setEnd(tn, len);
			const r = range.getBoundingClientRect();
			if (r.height > 0) lastRect = r;
		}
		const target = lineEl.querySelector('.lineitem-text') || lineEl;
		if (lastRect) {
			this.popoverController.dispatchSingleSyntheticClick(/** @type {HTMLElement} */ (target), lastRect.right + 1, lastRect.top + lastRect.height / 2);
		} else {
			const lr = target.getBoundingClientRect();
			this.popoverController.dispatchSingleSyntheticClick(/** @type {HTMLElement} */ (target), lr.left + 2, lr.top + lr.height / 2);
		}
		this.popoverController.restoreThymerEditorFocus(panelEl, this.lastThymerFocusEl);
		return true;
	}

	/**
	 * Quando um bloco LaTeX fica grande e ocupa a linha inteira, divide a linha real do Thymer
	 * em novas linhas separadas (antes / equação isolada / depois), em vez de mantê-lo na mesma linha.
	 */
	async promoteFullWidthEquationToOwnLine(el, session = null) {
		if (this.isSplittingLine || this.unloaded || !el?.isConnected) return null;
		const lineEl = session?.lineEl?.isConnected ? session.lineEl : this.findLineElement(el);
		if (!this.isEquationFullLineWidth(el, lineEl)) return null;
		if (this.isStandaloneEquationOnLine(el, lineEl)) return null;

		const record = session?.record || this.ui.getActivePanel()?.getActiveRecord() || null;
		if (!record) return null;

		const lineGuid = session?.lineGuid || this.extractGuid(lineEl);
		if (!lineGuid) return null;

		let item = (await this.data.getLineItem(lineGuid)) || this.lineItemsByGuid.get(lineGuid) || null;
		if (!item || !Array.isArray(item.segments)) return null;

		const occIndex = Number(el.dataset?.teqIndex ?? session?.occIndex ?? 0) || 0;
		const split = splitSegmentsAroundEquation(item.segments, occIndex);
		if (!split || (!split.hasBefore && !split.hasAfter)) return null;

		this.isSplittingLine = true;
		try {
			const rawParent = await item.getParent().catch(() => null);
			const parentItem = rawParent && rawParent.guid && rawParent.guid !== record.guid ? rawParent : null;
			const lineType = item.type || 'text';

			let eqLineGuid = null;
			let beforeLineGuid = null;
			let afterLineGuid = null;

			if (split.hasBefore && split.hasAfter) {
				await item.setSegments(split.before);
				item.segments = split.before;
				beforeLineGuid = item.guid;
				const eqLine = await record.createLineItem(parentItem, item, 'text', split.eqSeg, null);
				eqLineGuid = eqLine?.guid || null;
				if (eqLine) {
					const afterLine = await record.createLineItem(parentItem, eqLine, lineType, split.after, null);
					afterLineGuid = afterLine?.guid || null;
				}
			} else if (split.hasBefore) {
				await item.setSegments(split.before);
				item.segments = split.before;
				beforeLineGuid = item.guid;
				const eqLine = await record.createLineItem(parentItem, item, 'text', split.eqSeg, null);
				eqLineGuid = eqLine?.guid || null;
			} else {
				await item.setSegments(split.eqSeg);
				item.segments = split.eqSeg;
				eqLineGuid = item.guid;
				const afterLine = await record.createLineItem(parentItem, item, lineType, split.after, null);
				afterLineGuid = afterLine?.guid || null;
			}

			await this.refreshRecordItems();
			this.hydrateAll();
			requestAnimationFrame(() => this.hydrateAll());
			return { eqLineGuid, beforeLineGuid, afterLineGuid };
		} catch (err) {
			console.error('[Equation] Failed to split full-width equation to own line:', err);
			return null;
		} finally {
			this.isSplittingLine = false;
		}
	}

	/** Usado quando o usuário digita/cola conteúdo na mesma linha de um bloco já de largura total */
	async checkAndPromoteFullWidthOnLine(el) {
		if (this.activeSession || this.isSplittingLine || this.unloaded || !el?.isConnected) return;
		const panelEl = this.ui.getActivePanel()?.getElement() || null;
		const caret = this.getVisibleCaret(panelEl);
		const cr = caret ? caret.getBoundingClientRect() : null;
		const er = el.getBoundingClientRect();
		const typingBefore = Boolean(cr && (cr.top + cr.height / 2 < er.top + 4 || (cr.top <= er.bottom && cr.left <= er.left + 4)));
		const typingAfter = Boolean(cr && !typingBefore);

		const res = await this.promoteFullWidthEquationToOwnLine(el, null);
		if (!res) return;

		const targetLineGuid = typingAfter && res.afterLineGuid
			? res.afterLineGuid
			: (typingBefore && res.beforeLineGuid ? res.beforeLineGuid : null);
		if (targetLineGuid) {
			const tryPlace = () => {
				if (this.activeSession || this.unloaded) return;
				this.placeCaretAtEndOfLineGuid(targetLineGuid);
			};
			requestAnimationFrame(tryPlace);
			setTimeout(tryPlace, 55);
		}
	}

	/** Atualiza classes de scroll horizontal e fade dinâmico (esquerda/direita) sem causar layout shift */
	updateScrollFade(el) {
		if (!el?.isConnected) return;
		const overflows = el.scrollWidth > el.clientWidth + 2;
		el.classList.toggle('teq-scroll', overflows);
		if (!overflows) {
			el.classList.remove('teq-fade-left', 'teq-fade-right');
			return;
		}
		const canLeft = el.scrollLeft > 2;
		const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
		el.classList.toggle('teq-fade-left', canLeft);
		el.classList.toggle('teq-fade-right', canRight);
	}

	updateWidgetVisual(el, latex, isEditing, counterState = null, displayMode = null, skipScrollFade = false, precomputedProcessed = null) {
		const trimmed = (latex || '').trim();
		const isBlock = displayMode === null ? this.isStandaloneEquationOnLine(el) : Boolean(displayMode);
		el.classList.remove('teq-editing', 'teq-empty', 'teq-invalid', 'teq-block', 'teq-scroll', 'teq-fade-left', 'teq-fade-right');

		if (!trimmed) {
			if (isEditing) {
				el.classList.add('teq-empty');
				el.innerHTML = `${SQRT_X_SVG}<span>New equation</span>`;
			} else {
				el.innerHTML = '';
			}
			return { ok: true };
		}

		const res = this.renderKaTeX(trimmed, counterState, isBlock, precomputedProcessed);
		if (res.ok) {
			if (isBlock) el.classList.add('teq-block');
			if (isEditing) el.classList.add('teq-editing');
			// Âncoras de largura zero na linha-base normal evitam que o medidor nativo do Thymer
			// caia em sub-glifos KaTeX menores (ex: numerador/denominador 0.7em) e encolha/desalinhe o cursor
			el.innerHTML = `<span class="teq-anchor" aria-hidden="true">\u200b</span>${res.html || ''}<span class="teq-anchor" aria-hidden="true">\u200b</span>`;
			// Ativa scroll horizontal discreto + fade lateral apenas se exceder o limite da página
			if (!skipScrollFade) {
				this.updateScrollFade(el);
				this.scheduleScrollFade(el);
			}
			return { ok: true };
		}

		el.classList.add('teq-invalid');
		el.innerHTML = `${SQRT_X_SVG}<span>Invalid equation</span>`;
		return { ok: false, error: res.error };
	}

	// =========================================================================
	// 8. CURSOR DIRECIONAL, LINHAS E PERSISTÊNCIA ATÔMICA
	// =========================================================================

	getVisibleCaret(panelEl = null) {
		const carets = (panelEl || document).querySelectorAll('.listview-caret-self');
		for (const c of carets) {
			const el = /** @type {HTMLElement} */ (c);
			const r = el.getBoundingClientRect();
			if (r.width === 0 && r.height === 0) continue;
			const cs = window.getComputedStyle(el);
			if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
			return el;
		}
		return panelEl ? this.getVisibleCaret(null) : null;
	}

	findOverlappingEquation() {
		const panelEl = this.ui.getActivePanel()?.getElement() || null;
		const caret = this.getVisibleCaret(panelEl);
		if (!caret) return null;
		const cr = caret.getBoundingClientRect();
		const cx = (cr.left + cr.right) / 2;
		const cy = (cr.top + cr.bottom) / 2;
		for (const w of (panelEl || document).querySelectorAll(`${EQ_SELECTOR}, .teq-inline`)) {
			const el = /** @type {HTMLElement} */ (w);
			const r = el.getBoundingClientRect();
			if (r.width === 0 && r.height === 0) continue;
			if (cy >= r.top - 6 && cy <= r.bottom + 6 && cx >= r.left + 1 && cx <= r.right - 1) {
				return el;
			}
		}
		return null;
	}

	/**
	 * Entrada estritamente direcional e simétrica nos dois lados do bloco (usa o bounding box visível,
	 * essencial inclusive para blocos `.teq-scroll` com overflow horizontal):
	 * - Seta direita (→): abre quando a borda direita do cursor encosta em `r.left` (antes do 1º caractere)
	 *   OU quando a borda esquerda está sobre `r.left` (em cima do 1º caractere).
	 * - Seta esquerda (←): abre quando o cursor está exatamente no 1º caractere seguinte (`nextRect`),
	 *   OU encostado em `r.right`, OU quebrado para o início da linha visual logo abaixo de um bloco 100%.
	 */
	findAdjacentEquation(dir) {
		const panelEl = this.ui.getActivePanel()?.getElement() || null;
		const caret = this.getVisibleCaret(panelEl);
		if (caret) {
			const cr = caret.getBoundingClientRect();
			const cy = (cr.top + cr.bottom) / 2;

			const caretLineEl = this.findLineUnderCaret(panelEl, caret);
			for (const w of (panelEl || document).querySelectorAll(`${EQ_SELECTOR}, .teq-inline`)) {
				const el = /** @type {HTMLElement} */ (w);
				const r = el.getBoundingClientRect();
				if (r.width === 0 && r.height === 0) continue;

				if (dir === 'right') {
					if (cy < r.top - 10 || cy > r.bottom + 10) continue;
					const inset = Math.min(8, r.width * 0.45);
					const onFirstChar = cr.left >= r.left - 8 && cr.left <= r.left + inset;
					const rightBeforeFirstChar = cr.right >= r.left - 8 && cr.right <= r.left + inset;
					if (onFirstChar) return { el, entryMode: 'on-start' };
					if (rightBeforeFirstChar) return { el, entryMode: 'before-gap' };
					const prevRect = this.popoverController.getPrevSiblingEndRect(el);
					if (prevRect && prevRect.height > 0) {
						const pcy = (prevRect.top + prevRect.bottom) / 2;
						if (Math.abs(cy - pcy) <= 14 && cr.right >= prevRect.right - 2 && cr.left <= r.left + 4) {
							return { el, entryMode: 'before-gap' };
						}
					}
					continue;
				}

				// dir === 'left': 1º verifica se o cursor está exatamente sobre o 1º caractere após a equação
				const nextRect = this.popoverController.getNextSiblingStartRect(el);
				if (nextRect && nextRect.height > 0) {
					const ncy = (nextRect.top + nextRect.bottom) / 2;
					if (Math.abs(cy - ncy) <= 14 && cr.left >= r.right - 8 && cr.left <= nextRect.right + 8) {
						return { el, entryMode: 'after' };
					}
				}

				// 2º verifica encostado à direita da borda visível do bloco (inclui espaço simples após o bloco)
				if (cy >= r.top - 10 && cy <= r.bottom + 10) {
					const inset = Math.min(8, r.width * 0.45);
					const rightTol = nextRect ? 10 : 18;
					if (
						(cr.left >= r.right - inset && cr.left <= r.right + rightTol) ||
						(cr.right >= r.right - inset && cr.right <= r.right + rightTol)
					) {
						return { el, entryMode: 'after' };
					}
				}

				// 3º fallback para bloco 100% largo cujo cursor à direita quebrou para o início da linha logo abaixo
				const elLineEl = this.findLineElement(el);
				if (
					caretLineEl &&
					elLineEl === caretLineEl &&
					cr.top >= r.bottom - 4 &&
					cr.top <= r.bottom + 26
				) {
					const lineLeft = elLineEl.getBoundingClientRect().left;
					if (cr.left <= Math.max(lineLeft, r.left) + 8) {
						return { el, entryMode: 'after' };
					}
				}
			}
			return null;
		}

		// Fallback se o caret ainda não foi pintado imediatamente após fechar (inclui salto entre blocos vizinhos [eq1][eq2])
		if (this.lastClosedEq?.widgetEl?.isConnected) {
			if (dir === 'left' && this.lastClosedEq.side === 'after') {
				return { el: this.lastClosedEq.widgetEl, entryMode: 'after' };
			}
			if (dir === 'right' && this.lastClosedEq.side === 'before') {
				return { el: this.lastClosedEq.widgetEl, entryMode: 'on-start' };
			}
			if (dir === 'right' && this.lastClosedEq.side === 'after') {
				const nb = this.popoverController.findNeighborEquation(this.lastClosedEq.widgetEl, 'after');
				return nb ? { el: nb, entryMode: 'on-start' } : null;
			}
			if (dir === 'left' && this.lastClosedEq.side === 'before') {
				const nb = this.popoverController.findNeighborEquation(this.lastClosedEq.widgetEl, 'before');
				return nb ? { el: nb, entryMode: 'after' } : null;
			}
		}
		return null;
	}

	findLineUnderCaret(panelEl, caretEl) {
		if (!caretEl) return null;
		const r = caretEl.getBoundingClientRect();
		const stack = document.elementsFromPoint ? document.elementsFromPoint(r.left + 2, r.top + Math.max(4, r.height / 2)) : [];
		for (const hit of stack) {
			const h = /** @type {HTMLElement} */ (hit);
			if (h.closest?.('.listview-caret-self, .teq-popover, .teq-ac-container')) continue;
			if (panelEl && !panelEl.contains(h)) continue;
			const line = this.findLineElement(h);
			if (line) return line;
		}
		return null;
	}

	extractGuid(el) {
		let cur = el;
		for (let d = 0; cur && cur.nodeType === 1 && d < 12; d++, cur = cur.parentElement) {
			const ds = cur.dataset;
			if (ds) {
				const fast = ds.guid || ds.itemGuid || ds.lineGuid;
				if (fast && this.lineItemsByGuid.has(fast)) return fast;
			}
			const attrs = cur.attributes;
			if (!attrs) continue;
			for (let i = 0; i < attrs.length; i++) {
				const v = attrs[i].value;
				if (!v || v.length < 6) continue;
				if (this.lineItemsByGuid.has(v)) return v;
				const idx = v.indexOf('-');
				if (idx > 0 && this.lineItemsByGuid.has(v.slice(idx + 1))) return v.slice(idx + 1);
			}
		}
		return null;
	}

	findLineElement(el) {
		if (!el) return null;
		let cur = el;
		for (let d = 0; cur && cur.nodeType === 1 && d < 10; d++, cur = cur.parentElement) {
			const ds = cur.dataset;
			if (ds) {
				const fast = ds.guid || ds.itemGuid || ds.lineGuid;
				if (fast && this.lineItemsByGuid.has(fast)) return cur;
			}
			const attrs = cur.attributes;
			if (attrs) {
				for (let i = 0; i < attrs.length; i++) {
					const v = attrs[i].value;
					if (v && this.lineItemsByGuid.has(v)) return cur;
				}
			}
		}
		return el.closest?.('[data-guid], [data-item-guid], [data-line-guid], .listitem, .line-item, .ed-line') || el.parentElement;
	}

	async resolveLineItem(session) {
		const record = session.record || this.ui.getActivePanel()?.getActiveRecord();
		if (!record) return null;
		if (this.lineItemsList.length === 0 || record.guid !== this.activeRecordGuid) {
			await this.refreshRecordItems();
		}

		if (session.initialLatex === EQ_NEW_TOKEN) {
			for (const item of this.lineItemsList) {
				if ((item.segments || []).some((seg) => isEquationSegment(seg) && decodeEquationUrl(seg.text.link) === EQ_NEW_TOKEN)) {
					return item;
				}
			}
		}

		const guid = session.lineGuid || this.extractGuid(session.lineEl);
		if (guid) {
			return (await this.data.getLineItem(guid)) || this.lineItemsByGuid.get(guid) || null;
		}

		const expectedUrl = encodeEquationUrl(session.initialLatex);
		for (const item of this.lineItemsList) {
			if ((item.segments || []).some((seg) => isEquationSegment(seg) && seg.text.link === expectedUrl)) {
				return item;
			}
		}

		const fallbackGuid = this.lastCaretSnapshot?.lineGuid || this.lastEditedLineGuid;
		if (fallbackGuid) {
			return (await this.data.getLineItem(fallbackGuid)) || this.lineItemsByGuid.get(fallbackGuid) || null;
		}
		return null;
	}

	async persistEquation(session, newLatex, remove) {
		let item = await this.resolveLineItem(session);
		if (!item) {
			await this.refreshRecordItems();
			item = await this.resolveLineItem(session);
			if (!item) return;
		}
		if (item.guid) {
			const fresh = await this.data.getLineItem(item.guid);
			if (fresh) {
				item = fresh;
				this.lineItemsByGuid.set(item.guid, item);
			}
		}

		const { changed, segments } = updateEquationLinkSegment(
			item.segments || [],
			session.occIndex,
			newLatex,
			remove,
			session.initialLatex === EQ_NEW_TOKEN
		);
		if (!changed) return;

		try {
			await item.setSegments(segments);
			item.segments = segments;
		} catch (err) {
			console.error('[Equation] Failed to persist equation:', err);
		}
	}

	openEquationByElement(widgetEl, entryMode = 'click') {
		return this.popoverController?.openEquationByElement(widgetEl, entryMode);
	}

	openPopover(opts) {
		return this.popoverController?.openPopover(opts);
	}

	positionPopover() {
		return this.popoverController?.positionPopover();
	}

	closePopover(commit = true, exitSide = 'after', clickPoint = null) {
		return this.popoverController?.closePopover(commit, exitSide, clickPoint);
	}

	openSettingsModal() {
		this.closeSettingsModal();
		this.closePopover(true, 'none');
		openEquationSettingsModal({
			settings: this.settings,
			ui: this.ui,
			onSave: (next) => this.saveSettings(next)
		});
	}

	closeSettingsModal() {
		closeModalGroup('equation-settings');
	}

	get activeSession() {
		return this.popoverController?.getActiveSession() || null;
	}

	get lastClosedEq() {
		return this.popoverController?.getLastClosedEquation() || null;
	}

	set lastClosedEq(value) {
		this.popoverController?.setLastClosedEquation(value);
	}

	get lastThymerFocusEl() {
		return this.popoverController?.getLastThymerFocus() || null;
	}

	set lastThymerFocusEl(value) {
		this.popoverController?.setLastThymerFocus(value);
	}
}
