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
	buildAutocompleteList,
	highlightLatex
} from './latex-catalog.js';

const EQ_URL_PREFIX = 'https://thymer.eq/#';
const EQ_NEW_TOKEN = '__new__';
const EQ_ANCHOR_CHAR = '∑';
const EQ_SELECTOR = 'a[href^="https://thymer.eq/#"], [data-teq-href^="https://thymer.eq/#"], [data-href^="https://thymer.eq/#"], [data-url^="https://thymer.eq/#"], [data-link^="https://thymer.eq/#"]';
const SETTINGS_STORAGE_KEY = 'thymer.equation.settings.v1';
const KATEX_CACHE_MAX = 400;
const DIM_CACHE_MAX = 250;

const KATEX_CDNS = [
	{
		js: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js',
		css: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css'
	},
	{
		js: 'https://unpkg.com/katex@0.16.11/dist/katex.min.js',
		css: 'https://unpkg.com/katex@0.16.11/dist/katex.min.css'
	}
];

const SQRT_X_SVG = '<svg class="teq-icon" width="15" height="14" viewBox="0 0 18 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M1.5 9.2L4.1 13.5L7.6 2.5H16.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.2 6.8L14.8 12.2M14.8 6.8L10.2 12.2" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/></svg>';

const SETTINGS_NAV = [
	{ id: 'general', group: 'Preferences', label: 'Autocomplete', icon: 'ti-sparkles', keywords: 'autocomplete docs hints documentation suggestions' },
	{ id: 'macros', group: 'LaTeX Engine', label: 'Macros', icon: 'ti-math-function', keywords: 'macros newcommand shortcuts commands' },
	{ id: 'environments', group: 'LaTeX Engine', label: 'Environments', icon: 'ti-brackets', keywords: 'environments begin end newenvironment' },
	{ id: 'counters', group: 'LaTeX Engine', label: 'Counters', icon: 'ti-hash', keywords: 'counters stepcounter setcounter numbering' },
	{ id: 'preamble', group: 'LaTeX Engine', label: 'Global Preamble', icon: 'ti-code', keywords: 'preamble global custom latex code header' }
];

// =============================================================================
// UTILITÁRIOS DE DADOS & SEGMENTS
// =============================================================================

function escapeHtml(str) {
	return String(str)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}

function getEquationHref(el) {
	if (!el || !el.getAttribute) return '';
	return (
		el.dataset?.teqHref ||
		el.getAttribute('href') ||
		el.getAttribute('data-href') ||
		el.getAttribute('data-url') ||
		el.getAttribute('data-link') ||
		''
	);
}

function encodeEquationUrl(latex) {
	return EQ_URL_PREFIX + encodeURIComponent(latex);
}

function decodeEquationUrl(url) {
	if (!url || typeof url !== 'string' || !url.startsWith(EQ_URL_PREFIX)) return null;
	try {
		return decodeURIComponent(url.slice(EQ_URL_PREFIX.length));
	} catch {
		return url.slice(EQ_URL_PREFIX.length);
	}
}

function makeEquationSegment(latex) {
	return {
		type: 'linkobj',
		text: { link: encodeEquationUrl(latex), title: EQ_ANCHOR_CHAR }
	};
}

function isEquationSegment(seg) {
	return Boolean(
		seg &&
		seg.type === 'linkobj' &&
		seg.text &&
		typeof seg.text.link === 'string' &&
		seg.text.link.startsWith(EQ_URL_PREFIX)
	);
}

function parseLegacyDollarTokens(text) {
	if (!text || text.indexOf('$') === -1) {
		return [{ type: 'text', raw: text || '', start: 0, end: (text || '').length }];
	}
	const tokens = [];
	const len = text.length;
	let i = 0;
	let textStart = 0;

	const isEscaped = (idx) => {
		let bs = 0;
		for (let k = idx - 1; k >= 0 && text[k] === '\\'; k--) bs++;
		return (bs % 2) === 1;
	};
	const flush = (endIdx) => {
		if (endIdx > textStart) {
			tokens.push({ type: 'text', raw: text.slice(textStart, endIdx), start: textStart, end: endIdx });
		}
	};

	while (i < len) {
		if (text[i] === '$' && !isEscaped(i)) {
			if (i + 1 < len && text[i + 1] === '$') {
				let close = -1;
				for (let j = i + 2; j < len - 1; j++) {
					if (text[j] === '$' && text[j + 1] === '$' && !isEscaped(j)) { close = j; break; }
				}
				if (close !== -1) {
					const inner = text.slice(i + 2, close).trim();
					if (inner.length > 0) {
						flush(i);
						tokens.push({ type: 'math', raw: text.slice(i, close + 2), latex: inner, start: i, end: close + 2 });
						i = close + 2;
						textStart = i;
						continue;
					}
				}
			}
			if (i + 1 < len && text[i + 1] !== ' ' && text[i + 1] !== '\t' && text[i + 1] !== '$') {
				let close = -1;
				for (let j = i + 1; j < len; j++) {
					if (text[j] === '\\') { j++; continue; }
					if (text[j] === '$' && text[j - 1] !== ' ' && text[j - 1] !== '\t') { close = j; break; }
				}
				if (close !== -1) {
					const inner = text.slice(i + 1, close);
					if (inner.trim().length > 0) {
						flush(i);
						tokens.push({ type: 'math', raw: text.slice(i, close + 1), latex: inner, start: i, end: close + 1 });
						i = close + 1;
						textStart = i;
						continue;
					}
				}
			}
		}
		i++;
	}
	flush(len);
	return tokens;
}

function formatEquationMarkdown(latex) {
	const clean = (latex || '').trim();
	if (!clean || clean === EQ_NEW_TOKEN) return '';
	return `$$${clean}$$`;
}

function replaceEqLinksInPlain(text, fallbackLatexList = null) {
	if (!text || typeof text !== 'string') return text;
	let out = text;

	// [∑](https://thymer.eq/#...) ou [qualquer texto](https://thymer.eq/#...)
	out = out.replace(/\[[^\]]*\]\((https:\/\/thymer\.eq\/#[^)\s]+)\)/g, (_, url) => {
		const dec = decodeEquationUrl(url);
		return dec !== null ? formatEquationMarkdown(dec) : _;
	});

	// URL solta https://thymer.eq/#...
	out = out.replace(/https:\/\/thymer\.eq\/#[^\s)<>"']+/g, (url) => {
		const dec = decodeEquationUrl(url);
		return dec !== null ? formatEquationMarkdown(dec) : url;
	});

	// Caso o Thymer tenha copiado apenas o caractere âncora '∑' no text/plain
	if (out.includes(EQ_ANCHOR_CHAR) && Array.isArray(fallbackLatexList) && fallbackLatexList.length > 0) {
		let idx = 0;
		out = out.replaceAll(EQ_ANCHOR_CHAR, () => {
			const latex = fallbackLatexList[idx++];
			return latex ? formatEquationMarkdown(latex) : EQ_ANCHOR_CHAR;
		});
	}

	return out.replace(/\u200b/g, '');
}

function extractEqLatexFromHtml(html) {
	if (!html || typeof html !== 'string') return [];
	const found = [];
	const re = /href=["'](https:\/\/thymer\.eq\/#[^"']+)["']/gi;
	let m;
	while ((m = re.exec(html)) !== null) {
		const dec = decodeEquationUrl(m[1]);
		if (dec !== null && dec !== EQ_NEW_TOKEN) found.push(dec);
	}
	return found;
}

function replaceEqLinksInHtml(html) {
	if (!html || typeof html !== 'string' || !html.includes('thymer.eq/#')) return html;
	return html.replace(/<a\b[^>]*href=["'](https:\/\/thymer\.eq\/#[^"']+)["'][^>]*>[\s\S]*?<\/a>/gi, (full, url) => {
		const dec = decodeEquationUrl(url);
		return dec !== null ? escapeHtml(formatEquationMarkdown(dec)) : full;
	});
}

function getLinePlainText(segments) {
	if (!Array.isArray(segments)) return '';
	return segments.map((s) => (typeof s.text === 'string' ? s.text : '')).join('');
}

function convertDollarTokensInSegments(segments, caretOffset, forceAll = false, isValidLatex = null) {
	if (!Array.isArray(segments)) return { changed: false, segments: [], convertedEqIndex: -1 };
	let changed = false;
	let segOffset = 0;
	let eqCount = 0;
	let lastConvertedEqIdx = -1;
	const out = [];

	const pushText = (txt) => {
		if (!txt) return;
		if (out.length > 0 && out[out.length - 1].type === 'text' && typeof out[out.length - 1].text === 'string') {
			out[out.length - 1].text += txt;
		} else {
			out.push({ type: 'text', text: txt });
		}
	};

	for (const seg of segments) {
		if (seg.type === 'text' && typeof seg.text === 'string') {
			if (seg.text.includes('$')) {
				const tokens = parseLegacyDollarTokens(seg.text);
				if (tokens.some((t) => t.type === 'math')) {
					for (const tok of tokens) {
						if (tok.type === 'text') {
							pushText(tok.raw);
						} else {
							const absStart = segOffset + tok.start;
							const absEnd = segOffset + tok.end;
							const outside = forceAll || caretOffset === null || caretOffset < absStart || caretOffset > absEnd;
							const valid = !isValidLatex || isValidLatex(tok.latex);
							if (outside && valid) {
								changed = true;
								out.push(makeEquationSegment(tok.latex));
								lastConvertedEqIdx = eqCount;
								eqCount++;
							} else {
								pushText(tok.raw);
							}
						}
					}
					segOffset += seg.text.length;
					continue;
				}
			}
			pushText(seg.text);
			segOffset += seg.text.length;
			continue;
		}

		if (isEquationSegment(seg)) eqCount++;
		out.push({ type: seg.type, text: seg.text });
		segOffset += typeof seg.text === 'string'
			? seg.text.length
			: (isEquationSegment(seg) ? 1 : (typeof seg.text?.title === 'string' ? seg.text.title.length : 1));
	}

	if (changed && out.length > 0 && isEquationSegment(out[out.length - 1])) {
		out.push({ type: 'text', text: ' ' });
	}
	return { changed, segments: out, convertedEqIndex: lastConvertedEqIdx };
}

function findBoundaryDollarToken(segments, caretOffset, dir) {
	if (!Array.isArray(segments) || typeof caretOffset !== 'number') return null;
	let segOffset = 0;
	for (const seg of segments) {
		if (seg.type === 'text' && typeof seg.text === 'string') {
			if (seg.text.includes('$')) {
				for (const tok of parseLegacyDollarTokens(seg.text)) {
					if (tok.type !== 'math') continue;
					const absStart = segOffset + tok.start;
					const absEnd = segOffset + tok.end;
					if (dir === 'right' && caretOffset === absEnd) return { ...tok, absStart, absEnd };
					if (dir === 'left' && caretOffset === absStart) return { ...tok, absStart, absEnd };
				}
			}
			segOffset += seg.text.length;
		} else {
			segOffset += typeof seg.text === 'string'
				? seg.text.length
				: (isEquationSegment(seg) ? 1 : (typeof seg.text?.title === 'string' ? seg.text.title.length : 1));
		}
	}
	return null;
}

function upgradeLegacyDollarsInSegments(segments) {
	const res = convertDollarTokensInSegments(segments, null, true, null);
	return { changed: res.changed, segments: res.segments };
}

/**
 * Divide os segmentos de uma linha ao redor da equação `targetEqIndex` em:
 * `before` (conteúdo antes), `eqSeg` (a equação isolada) e `after` (conteúdo depois).
 */
function splitSegmentsAroundEquation(segments, targetEqIndex) {
	if (!Array.isArray(segments)) return null;
	let eqIdx = 0;
	let splitPos = -1;
	for (let i = 0; i < segments.length; i++) {
		if (isEquationSegment(segments[i])) {
			if (eqIdx === targetEqIndex) {
				splitPos = i;
				break;
			}
			eqIdx++;
		}
	}
	if (splitPos === -1) return null;

	const cloneList = (arr) => arr.map((s) => ({ type: s.type, text: s.text }));
	const before = cloneList(segments.slice(0, splitPos));
	const eqSeg = [{ type: segments[splitPos].type, text: segments[splitPos].text }];
	const after = cloneList(segments.slice(splitPos + 1));

	// Remove espaços supérfluos na fronteira do corte
	while (before.length > 0 && before[before.length - 1].type === 'text' && typeof before[before.length - 1].text === 'string') {
		const trimmed = before[before.length - 1].text.replace(/\s+$/, '');
		if (trimmed.length === 0) before.pop();
		else { before[before.length - 1].text = trimmed; break; }
	}
	while (after.length > 0 && after[0].type === 'text' && typeof after[0].text === 'string') {
		const trimmed = after[0].text.replace(/^\s+/, '');
		if (trimmed.length === 0) after.shift();
		else { after[0].text = trimmed; break; }
	}

	const hasMeaningful = (list) => list.some((s) => s.type !== 'text' || (typeof s.text === 'string' && s.text.trim().length > 0));
	return {
		before,
		eqSeg,
		after,
		hasBefore: hasMeaningful(before),
		hasAfter: hasMeaningful(after)
	};
}

function updateEquationLinkSegment(segments, targetEqIndex, newLatex, remove, matchNewToken) {
	if (!Array.isArray(segments)) return { changed: false, segments: [] };
	let eqIdx = 0;
	let changed = false;
	const next = [];
	for (const seg of segments) {
		if (!changed && isEquationSegment(seg)) {
			const decoded = decodeEquationUrl(seg.text.link);
			const isTarget = matchNewToken ? decoded === EQ_NEW_TOKEN : eqIdx === targetEqIndex;
			if (isTarget) {
				changed = true;
				const clean = (newLatex || '').trim();
				if (!remove && clean.length > 0) next.push(makeEquationSegment(clean));
				eqIdx++;
				continue;
			}
			eqIdx++;
		}
		next.push({ type: seg.type, text: seg.text });
	}
	if (next.length === 0) next.push({ type: 'text', text: '' });
	return { changed, segments: next };
}

/**
 * Insere uma nova equação exatamente na posição `caretOffset` dentro dos segmentos da linha
 * (dividindo o segmento de texto no ponto exato do cursor, como se o usuário estivesse digitando).
 */
function insertEquationAtOffset(segments, caretOffset) {
	const list = Array.isArray(segments)
		? segments.map((s) => ({ type: s.type, text: s.text }))
		: [];

	if (list.length === 0 || (list.length === 1 && list[0].type === 'text' && list[0].text === '')) {
		return [makeEquationSegment(EQ_NEW_TOKEN), { type: 'text', text: ' ' }];
	}

	// Se não temos offset válido, insere no final
	if (typeof caretOffset !== 'number' || caretOffset < 0 || Number.isNaN(caretOffset)) {
		const out = [...list];
		out.push(makeEquationSegment(EQ_NEW_TOKEN));
		out.push({ type: 'text', text: ' ' });
		return out;
	}

	let rem = Math.max(0, Math.floor(caretOffset));
	const out = [];
	let inserted = false;

	for (let i = 0; i < list.length; i++) {
		const seg = list[i];
		if (!inserted) {
			if (typeof seg.text === 'string') {
				const len = seg.text.length;
				if (rem <= len) {
					const before = seg.text.slice(0, rem);
					const after = seg.text.slice(rem);
					if (before.length > 0) out.push({ type: seg.type, text: before });
					out.push(makeEquationSegment(EQ_NEW_TOKEN));
					if (after.length > 0) {
						out.push({ type: seg.type, text: after });
					} else if (i === list.length - 1) {
						out.push({ type: 'text', text: ' ' });
					}
					inserted = true;
					continue;
				}
				rem -= len;
			} else {
				const segLen = isEquationSegment(seg)
					? 1
					: (typeof seg.text?.title === 'string' ? seg.text.title.length : 1);
				if (rem === 0) {
					out.push(makeEquationSegment(EQ_NEW_TOKEN));
					out.push(seg);
					inserted = true;
					continue;
				}
				rem = Math.max(0, rem - segLen);
			}
		}
		out.push(seg);
	}

	if (!inserted) {
		out.push(makeEquationSegment(EQ_NEW_TOKEN));
		out.push({ type: 'text', text: ' ' });
	}

	return out;
}

// =============================================================================
// CSS 100% ADAPTÁVEL A QUALQUER TEMA DO THYMER (CLARO OU ESCURO)
// Usa exclusivamente os tokens CSS nativos do Thymer (--panel-bg-color,
// --side-bg-color, --cards-bg, --divider-color, --text-default, --text-muted,
// --input-*, --button-primary-*, --selection-*, --font-sans, --font-mono, etc.)
// =============================================================================

function buildCSS() {
	return /* css */ `
		body.teq-editing-active .listview-caret-self {
			opacity: 0 !important;
			visibility: hidden !important;
			pointer-events: none !important;
		}

		/* Transição sincronizada de altura e deslocamento vertical do cursor ao entrar/sair de blocos maiores */
		div.listview-caret-self {
			transition: rotate 0.1s ease-in-out, height 90ms cubic-bezier(0.2, 0.9, 0.3, 1), margin-top 90ms cubic-bezier(0.2, 0.9, 0.3, 1) !important;
		}

		/* ====== Equação Inline/Bloco (inline-block único de 1 linha com limite da página + scroll horizontal quando longa) ====== */
		a[href^="https://thymer.eq/#"],
		.teq-inline {
			display: inline-block !important;
			vertical-align: baseline;
			max-width: 100% !important;
			box-sizing: border-box !important;
			padding: 0 !important;
			margin: 0 !important;
			border-radius: 3px;
			border: none !important;
			box-shadow: none !important;
			text-decoration: none !important;
			cursor: pointer !important;
			color: inherit !important;
			font-family: inherit;
			font-size: 1em;
			line-height: 1.35;
			white-space: nowrap !important;
			background: transparent !important;
			transition: none !important;
			user-select: none !important;
			-webkit-user-select: none !important;
		}

		.teq-inline * {
			user-select: none !important;
			-webkit-user-select: none !important;
		}

		a[href^="https://thymer.eq/#"]:not([data-teq-rendered="1"]) {
			color: transparent !important;
			background: transparent !important;
		}

		.teq-inline:hover {
			background-color: var(--cards-hover-bg, color-mix(in srgb, var(--text-default, currentColor) 8%, transparent)) !important;
			text-decoration: none !important;
		}

		.teq-inline:not(.teq-empty):not(.teq-invalid):not(.teq-scroll):hover,
		.teq-inline.teq-editing:not(.teq-empty):not(.teq-invalid):not(.teq-scroll) {
			padding-right: 0.25em !important;
			margin-right: -0.25em !important;
		}

		/* Chip de edição estritamente limitado ao conteúdo (como @ e /) */
		.teq-inline.teq-editing {
			background-color: var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default, currentColor) 12%, transparent)) !important;
			color: var(--text-default, inherit) !important;
		}

		.teq-inline.teq-empty {
			display: inline-flex !important;
			align-items: baseline;
			gap: 4px;
			background-color: var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default, currentColor) 10%, transparent)) !important;
			color: var(--text-muted, inherit) !important;
			padding: 0 3px !important;
			font-size: 0.92em;
		}

		.teq-inline.teq-invalid {
			display: inline-flex !important;
			align-items: baseline;
			gap: 4px;
			background-color: var(--enum-red-bg, color-mix(in srgb, #e5484d 16%, transparent)) !important;
			box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--enum-red-fg, #e5484d) 36%, transparent) !important;
			color: var(--enum-red-fg, #e5484d) !important;
			padding: 0 3px !important;
			font-size: 0.92em;
			font-weight: 500;
		}

		.teq-inline.teq-block {
			padding: 2px 0 !important;
		}

		/* Equação mais larga que a página: mantém o mesmo bloco inline de 1 linha com scroll horizontal
		   ultrafiníssimo (3px) que só aparece no hover SEM layout shift + fade dinâmico nas bordas */
		.teq-inline.teq-scroll {
			overflow-x: auto !important;
			overflow-y: hidden !important;
			vertical-align: middle !important;
		}
		.teq-inline.teq-scroll::-webkit-scrollbar {
			height: 3px;
		}
		.teq-inline.teq-scroll::-webkit-scrollbar-track {
			background: transparent;
		}
		.teq-inline.teq-scroll::-webkit-scrollbar-thumb {
			background: transparent;
			border-radius: 999px;
			transition: background-color 140ms ease;
		}
		.teq-inline.teq-scroll:hover::-webkit-scrollbar-thumb,
		.teq-inline.teq-scroll.teq-editing::-webkit-scrollbar-thumb {
			background: color-mix(in srgb, var(--text-muted, currentColor) 32%, transparent);
		}
		.teq-inline.teq-scroll::-webkit-scrollbar-thumb:hover {
			background: color-mix(in srgb, var(--text-default, currentColor) 52%, transparent);
		}
		@supports not selector(::-webkit-scrollbar) {
			.teq-inline.teq-scroll {
				scrollbar-width: thin;
				scrollbar-color: transparent transparent;
			}
			.teq-inline.teq-scroll:hover,
			.teq-inline.teq-scroll.teq-editing {
				scrollbar-color: color-mix(in srgb, var(--text-muted, currentColor) 32%, transparent) transparent;
			}
		}

		/* Fade lateral (mask-image) adaptativo a qualquer tema indicando conteúdo oculto à esquerda e/ou direita */
		.teq-inline.teq-scroll.teq-fade-right:not(.teq-fade-left) {
			-webkit-mask-image: linear-gradient(to right, #000 0, #000 calc(100% - 28px), transparent 100%);
			mask-image: linear-gradient(to right, #000 0, #000 calc(100% - 28px), transparent 100%);
		}
		.teq-inline.teq-scroll.teq-fade-left:not(.teq-fade-right) {
			-webkit-mask-image: linear-gradient(to right, transparent 0, #000 28px, #000 100%);
			mask-image: linear-gradient(to right, transparent 0, #000 28px, #000 100%);
		}
		.teq-inline.teq-scroll.teq-fade-left.teq-fade-right {
			-webkit-mask-image: linear-gradient(to right, transparent 0, #000 28px, #000 calc(100% - 28px), transparent 100%);
			mask-image: linear-gradient(to right, transparent 0, #000 28px, #000 calc(100% - 28px), transparent 100%);
		}

		.teq-anchor {
			display: inline !important;
			font-family: inherit !important;
			font-size: 1em !important;
			line-height: inherit !important;
			vertical-align: baseline !important;
			pointer-events: none !important;
		}

		.teq-icon {
			display: inline-block;
			flex-shrink: 0;
			vertical-align: -0.14em;
			opacity: 0.88;
		}

		/* Herança total da fonte ativa do Thymer no KaTeX */
		.teq-inline .katex {
			font-family: inherit !important;
			font-size: 1.02em !important;
			font-weight: inherit;
			color: inherit !important;
		}
		.teq-inline .katex .katex-html {
			color: inherit !important;
		}
		.teq-inline .katex .mathnormal,
		.teq-inline .katex .mathit { font-family: inherit !important; font-style: italic; }
		.teq-inline .katex .mathrm,
		.teq-inline .katex .mathsf,
		.teq-inline .katex .mathbf,
		.teq-inline .katex .text,
		.teq-inline .katex .textrm,
		.teq-inline .katex .textsf,
		.teq-inline .katex .textbf,
		.teq-inline .katex .textit { font-family: inherit !important; }
		.teq-inline .katex .mathtt,
		.teq-inline .katex .texttt { font-family: var(--font-mono, ui-monospace, monospace) !important; }

		/* ====== Popover Nativo (100% dinâmico com o tema ativo do Thymer) ====== */
		.teq-popover {
			position: fixed;
			z-index: 9999;
			width: 448px;
			max-width: calc(100vw - 24px);
			padding: 6px;
			border-radius: var(--modal-radius, 8px);
			background: var(--cards-bg, var(--panel-bg-color, var(--color-bg-800)));
			border: 1px solid var(--divider-color, var(--cards-border-color, currentColor));
			box-shadow: 0 12px 32px color-mix(in srgb, #000 32%, transparent), 0 2px 8px color-mix(in srgb, #000 16%, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			font-weight: var(--font-weight-normal, 400);
			box-sizing: border-box;
			user-select: none;
			-webkit-user-select: none;
			animation: teq-fade-in 85ms cubic-bezier(0.2, 0.9, 0.3, 1);
		}

		@keyframes teq-fade-in {
			from { opacity: 0; transform: translateY(-3px); }
			to { opacity: 1; transform: translateY(0); }
		}

		.teq-popover-row {
			display: flex;
			align-items: flex-start;
			gap: 6px;
		}

		.teq-editor-wrap {
			position: relative;
			flex: 1;
			min-width: 0;
			border-radius: var(--radius-normal, 5px);
			background: var(--input-bg-color, var(--panel-bg-color, var(--color-bg-900)));
			border: var(--input-border, 1px solid var(--thin-divider-color, var(--divider-color)));
			transition: border-color 110ms ease;
		}

		.teq-editor-wrap:focus-within {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
		}

		.teq-hl-backdrop,
		.teq-textarea {
			width: 100%;
			min-height: 28px;
			max-height: 180px;
			padding: 4px 8px;
			margin: 0;
			border: none;
			outline: none;
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 13.5px;
			line-height: 1.48;
			letter-spacing: normal;
			tab-size: 2;
			white-space: pre-wrap;
			word-wrap: break-word;
			overflow-wrap: break-word;
			box-sizing: border-box;
		}

		.teq-hl-backdrop {
			position: absolute;
			inset: 0;
			pointer-events: none;
			overflow: hidden;
			color: var(--input-fg-color, var(--text-default));
		}

		/* Syntax highlighting adaptativo para temas claros e escuros usando variáveis do Thymer */
		.teq-hl-cmd { color: var(--color-primary-500, var(--link-color)); font-weight: 500; }
		.teq-hl-brace { color: var(--enum-orange-fg, var(--enum-yellow-fg, color-mix(in srgb, var(--text-default) 72%, #d97706))); }
		.teq-hl-op { color: var(--enum-cyan-fg, var(--enum-blue-fg, color-mix(in srgb, var(--text-default) 72%, #0891b2))); }
		.teq-hl-num { color: var(--enum-green-fg, color-mix(in srgb, var(--text-default) 72%, #16a34a)); }
		.teq-hl-comment { color: var(--text-muted); font-style: italic; }

		.teq-textarea {
			position: relative;
			display: block;
			resize: none;
			overflow-y: auto;
			background: transparent;
			color: transparent;
			-webkit-text-fill-color: transparent;
			caret-color: var(--color-primary-500, var(--text-default));
			user-select: text;
			-webkit-user-select: text;
		}

		/* Seleção 100% legível e sincronizada com o tema atual (--selection-bg / --selection-fg) */
		.teq-textarea::selection {
			background: var(--selection-bg, var(--color-primary-500)) !important;
			color: var(--selection-fg, var(--color-primary-text-100, #ffffff)) !important;
			-webkit-text-fill-color: var(--selection-fg, var(--color-primary-text-100, #ffffff)) !important;
		}

		.teq-textarea::placeholder {
			color: var(--text-muted);
			-webkit-text-fill-color: var(--text-muted);
			opacity: 0.72;
		}

		.teq-done-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			gap: 5px;
			height: 30px;
			padding: 0 12px;
			border: 1px solid var(--button-primary-border-color, transparent);
			border-radius: var(--button-radius, var(--radius-normal, 5px));
			background: var(--button-primary-bg-color, var(--color-primary-500));
			color: var(--button-primary-fg-color, var(--color-primary-text-100, #ffffff));
			font-family: inherit;
			font-size: 12.5px;
			font-weight: 500;
			cursor: pointer;
			flex-shrink: 0;
			transition: background-color 100ms ease, border-color 100ms ease, opacity 100ms ease;
			white-space: nowrap;
		}

		.teq-done-btn:hover:not(:disabled) {
			background: var(--button-primary-bg-hover-color, var(--color-primary-400, var(--button-primary-bg-color)));
			border-color: var(--button-primary-border-hover-color, var(--button-primary-border-color, transparent));
		}
		.teq-done-btn:disabled { opacity: 0.4; cursor: not-allowed; }

		.teq-error-box {
			margin-top: 6px;
			padding: 3px 6px 2px;
			color: var(--enum-red-fg, #e5484d);
			font-size: 12px;
			line-height: 1.45;
			word-break: break-word;
		}
		.teq-error-box strong { font-weight: 600; }
		.teq-error-link {
			color: var(--enum-red-fg, #e5484d);
			text-decoration: underline;
			text-underline-offset: 2px;
			margin-left: 4px;
		}

		/* ====== Autocomplete + Painel Lateral de Documentação ====== */
		.teq-ac-container {
			position: fixed;
			z-index: 10000;
			display: flex;
			align-items: flex-start;
			gap: 6px;
			user-select: none;
			-webkit-user-select: none;
		}

		.teq-ac-menu {
			width: 280px;
			max-height: 256px;
			overflow-y: auto;
			padding: 5px;
			border-radius: var(--modal-radius, 8px);
			background: var(--cards-bg, var(--panel-bg-color, var(--color-bg-800)));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			box-shadow: 0 12px 32px color-mix(in srgb, #000 32%, transparent), 0 2px 8px color-mix(in srgb, #000 16%, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			box-sizing: border-box;
		}

		.teq-ac-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 3px 8px 5px;
			font-size: 11px;
			color: var(--text-muted);
		}

		.teq-ac-item {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			width: 100%;
			padding: 5px 8px;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: inherit;
			font-size: 12.5px;
			cursor: pointer;
			text-align: left;
			box-sizing: border-box;
			transition: background-color 75ms ease;
		}

		.teq-ac-item:hover:not(.teq-ac-selected) {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 8%, transparent)));
		}

		.teq-ac-item.teq-ac-selected {
			background: var(--color-primary-500, var(--button-primary-bg-color));
			color: var(--color-primary-text-100, var(--button-primary-fg-color, #ffffff));
		}

		.teq-ac-left {
			display: flex;
			align-items: baseline;
			gap: 2px;
			min-width: 0;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.teq-ac-cmd {
			font-family: var(--font-mono, ui-monospace, monospace);
			font-weight: 500;
		}

		.teq-ac-args {
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 11px;
			opacity: 0.62;
		}

		.teq-ac-item.teq-ac-selected .teq-ac-args,
		.teq-ac-item.teq-ac-selected .teq-ac-cat {
			opacity: 0.88;
		}

		.teq-ac-cat {
			font-size: 10.5px;
			color: var(--text-muted);
			flex-shrink: 0;
		}
		.teq-ac-item.teq-ac-selected .teq-ac-cat { color: inherit; }

		.teq-ac-doc {
			width: 248px;
			padding: 10px 12px;
			border-radius: var(--modal-radius, 8px);
			background: var(--cards-bg, var(--panel-bg-color, var(--color-bg-800)));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			box-shadow: 0 12px 32px color-mix(in srgb, #000 32%, transparent), 0 2px 8px color-mix(in srgb, #000 16%, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			box-sizing: border-box;
		}

		.teq-doc-header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 6px;
			margin-bottom: 6px;
		}

		.teq-doc-sig {
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 12.5px;
			font-weight: 600;
			color: var(--color-primary-500, var(--link-color));
			word-break: break-all;
		}

		.teq-doc-badge {
			font-size: 10px;
			padding: 1px 6px;
			border-radius: 99px;
			background: var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 10%, transparent));
			color: var(--text-muted);
			flex-shrink: 0;
		}

		.teq-doc-desc {
			font-size: 12px;
			line-height: 1.45;
			color: var(--text-muted);
			margin-bottom: 8px;
		}

		.teq-doc-preview {
			padding: 8px;
			border-radius: var(--radius-normal, 5px);
			background: var(--input-bg-color, var(--panel-bg-color));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			display: flex;
			align-items: center;
			justify-content: center;
			min-height: 30px;
			margin-bottom: 6px;
			overflow-x: auto;
		}

		.teq-doc-code {
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 11px;
			color: var(--text-muted);
			word-break: break-all;
		}

		/* ====== Modal de Configurações (Layout 2 colunas fiel ao Settings do Thymer) ====== */
		.teq-modal-backdrop {
			position: fixed;
			inset: 0;
			z-index: 10010;
			background: color-mix(in srgb, #000 48%, transparent);
			backdrop-filter: blur(2px);
			display: flex;
			align-items: center;
			justify-content: center;
			padding: 24px;
			box-sizing: border-box;
			user-select: none;
			-webkit-user-select: none;
		}

		.teq-settings-shell {
			width: 820px;
			max-width: 96vw;
			height: 580px;
			max-height: 88vh;
			display: flex;
			border-radius: var(--modal-radius, 10px);
			background: var(--panel-bg-color, var(--cards-bg));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			box-shadow: 0 24px 64px color-mix(in srgb, #000 42%, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			font-weight: var(--font-weight-normal, 400);
			overflow: hidden;
		}

		/* Coluna esquerda: Sidebar de navegação igual ao Settings nativo */
		.teq-settings-nav {
			width: 215px;
			flex-shrink: 0;
			display: flex;
			flex-direction: column;
			background: var(--side-bg-color, var(--cards-bg));
			color: var(--side-fg-color, var(--text-default));
			border-right: 1px solid var(--sidebar-divider-color, var(--divider-color));
			padding: 16px 12px 14px;
			box-sizing: border-box;
			overflow-y: auto;
		}

		.teq-settings-brand {
			display: flex;
			align-items: center;
			gap: 8px;
			font-size: 15px;
			font-weight: 600;
			padding: 2px 6px 12px;
			color: var(--text-default);
		}

		.teq-settings-search {
			width: 100%;
			padding: 6px 9px;
			margin-bottom: 14px;
			border-radius: var(--radius-normal, 5px);
			border: var(--input-border, 1px solid var(--thin-divider-color, var(--divider-color)));
			background: var(--input-bg-color, var(--panel-bg-color));
			color: var(--input-fg-color, var(--text-default));
			font-family: inherit;
			font-size: 12.5px;
			box-sizing: border-box;
			outline: none;
			user-select: text;
			-webkit-user-select: text;
		}
		.teq-settings-search:focus {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
		}
		.teq-settings-search::placeholder {
			color: var(--text-muted);
		}

		.teq-nav-group {
			font-size: 11px;
			font-weight: 500;
			color: var(--text-muted);
			padding: 8px 8px 4px;
		}

		.teq-nav-btn {
			display: flex;
			align-items: center;
			gap: 8px;
			width: 100%;
			padding: 6px 8px;
			margin-bottom: 2px;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--side-fg-color, var(--text-default));
			font-family: inherit;
			font-size: 13px;
			text-align: left;
			cursor: pointer;
			transition: background-color 80ms ease, color 80ms ease;
		}

		.teq-nav-btn:hover {
			background: var(--sidebar-bg-hover, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 8%, transparent)));
			color: var(--sidebar-fg-hover, var(--text-default));
		}

		.teq-nav-btn.teq-nav-active {
			background: var(--sidebar-bg-hover, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 12%, transparent)));
			color: var(--text-default);
			font-weight: 500;
		}

		/* Coluna direita: Área de conteúdo + footer fixo */
		.teq-settings-main {
			flex: 1;
			min-width: 0;
			display: flex;
			flex-direction: column;
			position: relative;
			background: var(--panel-bg-color, var(--cards-bg));
		}

		.teq-settings-close {
			position: absolute;
			top: 12px;
			right: 12px;
			width: 28px;
			height: 28px;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-muted);
			font-size: 14px;
			cursor: pointer;
		}
		.teq-settings-close:hover {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 8%, transparent)));
			color: var(--text-default);
		}

		.teq-settings-scroll {
			flex: 1;
			overflow-y: auto;
			padding: 24px 28px 20px;
			box-sizing: border-box;
		}

		.teq-page-title {
			font-size: 20px;
			font-weight: 600;
			margin: 0 0 6px;
			color: var(--text-default);
		}

		.teq-page-desc {
			font-size: 13px;
			line-height: 1.5;
			color: var(--text-muted);
			margin: 0 0 20px;
		}

		.teq-field-label {
			font-size: 12.5px;
			font-weight: 500;
			color: var(--text-default);
			margin: 0 0 8px;
		}

		.teq-field-block {
			margin-bottom: 20px;
		}

		/* Radio/Option Cards (estilo Auto / Light / Dark e Minimal / Medium / High do Settings nativo) */
		.teq-option-grid {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 8px;
		}

		.teq-option-card {
			display: flex;
			align-items: center;
			gap: 10px;
			padding: 10px 12px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid var(--divider-color, var(--cards-border-color));
			background: var(--cards-bg, transparent);
			color: var(--text-default);
			font-family: inherit;
			font-size: 13px;
			text-align: left;
			cursor: pointer;
			transition: border-color 90ms ease, background-color 90ms ease;
		}

		.teq-option-card:hover {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 5%, transparent));
		}

		.teq-option-card.teq-option-active {
			border-color: var(--color-primary-500);
			box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-primary-500) 40%, transparent);
		}

		.teq-radio-dot {
			width: 14px;
			height: 14px;
			border-radius: 50%;
			border: 1.5px solid var(--text-muted);
			display: inline-flex;
			align-items: center;
			justify-content: center;
			flex-shrink: 0;
			box-sizing: border-box;
		}

		.teq-option-card.teq-option-active .teq-radio-dot {
			border-color: var(--color-primary-500);
		}

		.teq-option-card.teq-option-active .teq-radio-dot::after {
			content: '';
			width: 7px;
			height: 7px;
			border-radius: 50%;
			background: var(--color-primary-500);
		}

		.teq-list-rows {
			display: flex;
			flex-direction: column;
			gap: 8px;
		}

		.teq-kv-row {
			display: flex;
			align-items: center;
			gap: 8px;
		}

		.teq-input {
			flex: 1;
			min-width: 0;
			padding: 7px 10px;
			border-radius: var(--radius-normal, 5px);
			border: var(--input-border, 1px solid var(--thin-divider-color, var(--divider-color)));
			background: var(--input-bg-color, var(--cards-bg));
			color: var(--input-fg-color, var(--text-default));
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 12.5px;
			outline: none;
			user-select: text;
			-webkit-user-select: text;
		}
		.teq-input:focus {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
		}
		.teq-input::placeholder {
			color: var(--text-muted);
		}

		.teq-small-btn {
			padding: 6px 11px;
			border-radius: var(--button-radius, var(--radius-normal, 5px));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			background: var(--cards-bg, transparent);
			color: var(--text-default);
			font-family: inherit;
			font-size: 12.5px;
			cursor: pointer;
			transition: background-color 80ms ease;
		}
		.teq-small-btn:hover {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 8%, transparent)));
		}

		.teq-link-btn {
			padding: 6px 10px;
			border: none;
			border-radius: var(--button-radius, var(--radius-normal, 5px));
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 12.5px;
			cursor: pointer;
		}
		.teq-link-btn:hover {
			color: var(--text-default);
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 6%, transparent));
		}

		/* Editor de Preâmbulo com gutter de números de linha (igual ao Keyboard Shortcuts em 00:21) */
		.teq-code-editor {
			display: flex;
			border-radius: var(--radius-normal, 6px);
			border: var(--input-border, 1px solid var(--thin-divider-color, var(--divider-color)));
			background: var(--input-bg-color, var(--cards-bg));
			overflow: hidden;
			min-height: 290px;
		}
		.teq-code-editor:focus-within {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
		}

		.teq-code-gutter {
			width: 38px;
			padding: 10px 8px 10px 0;
			text-align: right;
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 12.5px;
			line-height: 1.55;
			color: var(--text-muted);
			opacity: 0.6;
			border-right: 1px solid var(--thin-divider-color, var(--divider-color));
			user-select: none;
			flex-shrink: 0;
			box-sizing: border-box;
		}

		.teq-preamble-ta {
			flex: 1;
			width: 100%;
			min-height: 290px;
			padding: 10px 12px;
			border: none;
			background: transparent;
			color: var(--input-fg-color, var(--text-default));
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 12.5px;
			line-height: 1.55;
			resize: none;
			box-sizing: border-box;
			outline: none;
			user-select: text;
			-webkit-user-select: text;
		}

		.teq-empty-hint {
			padding: 16px;
			border-radius: var(--radius-normal, 6px);
			border: 1px dashed var(--divider-color);
			color: var(--text-muted);
			font-size: 12.5px;
			line-height: 1.5;
			margin-bottom: 10px;
		}

		.teq-settings-foot {
			display: flex;
			align-items: center;
			justify-content: flex-end;
			gap: 10px;
			padding: 12px 24px 16px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
		}

		/* ====== Responsividade Mobile (<= 640px) ====== */
		@media (max-width: 640px) {
			.teq-ac-container {
				flex-direction: column;
				max-width: calc(100vw - 20px);
			}
			.teq-ac-menu {
				width: min(280px, calc(100vw - 20px));
				max-height: 180px;
			}
			.teq-ac-doc {
				width: min(280px, calc(100vw - 20px));
				max-height: 160px;
				overflow-y: auto;
			}
			.teq-modal-backdrop {
				padding: 12px;
			}
			.teq-settings-shell {
				flex-direction: column;
				width: 100%;
				max-width: 100%;
				height: 86vh;
				max-height: 86vh;
			}
			.teq-settings-nav {
				width: 100%;
				border-right: none;
				border-bottom: 1px solid var(--sidebar-divider-color, var(--divider-color));
				padding: 12px 12px 8px;
				max-height: 36%;
			}
			.teq-settings-brand {
				padding: 0 4px 8px;
			}
			.teq-settings-search {
				margin-bottom: 8px;
			}
			.teq-nav-list {
				display: flex;
				flex-wrap: wrap;
				gap: 4px;
			}
			.teq-nav-group {
				display: none;
			}
			.teq-nav-btn {
				width: auto;
				margin-bottom: 0;
				padding: 5px 9px;
				font-size: 12px;
			}
			.teq-settings-scroll {
				padding: 16px 16px 14px;
			}
			.teq-option-grid {
				grid-template-columns: 1fr;
			}
			.teq-kv-row {
				flex-wrap: wrap;
			}
			.teq-settings-foot {
				padding: 10px 16px 12px;
			}
		}
	`;
}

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

		this.settings = this.loadSettings();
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

		this.activeSession = null;
		this.settingsModalEl = null;
		this.lastClosedEq = null;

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
		this.lastThymerFocusEl = null;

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

	loadSettings() {
		const fromConf = this.getConfiguration()?.custom || {};
		let fromLocal = {};
		try {
			const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
			if (raw) fromLocal = JSON.parse(raw) || {};
		} catch {}
		return {
			...DEFAULT_SETTINGS,
			...fromConf,
			...fromLocal,
			macros: { ...(fromConf.macros || {}), ...(fromLocal.macros || {}) },
			environments: Array.isArray(fromLocal.environments)
				? fromLocal.environments
				: (Array.isArray(fromConf.environments) ? fromConf.environments : []),
			counters: Array.isArray(fromLocal.counters)
				? fromLocal.counters
				: (Array.isArray(fromConf.counters) ? fromConf.counters : [])
		};
	}

	async saveSettings(next) {
		this.settings = { ...DEFAULT_SETTINGS, ...next };
		this.compiled = compileLatexConfig(this.settings);
		this.autocompleteList = buildAutocompleteList(this.compiled);
		this.katexCache.clear();
		this.dimCache.clear();
		if (this.dimStyleEl) this.dimStyleEl.textContent = '';

		try {
			localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
		} catch {}

		try {
			const api = this.data.getPluginByGuid(this.getGuid());
			if (api && typeof api.saveConfiguration === 'function') {
				const curConf = api.getConfiguration() || {};
				await api.saveConfiguration({ ...curConf, custom: this.settings });
			}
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
					this.placeThymerCaretAround(/** @type {HTMLElement} */ (newEq), placeAfterDir === 'right' ? 'after' : 'before');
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
			this.dispatchSingleSyntheticClick(/** @type {HTMLElement} */ (target), lastRect.right + 1, lastRect.top + lastRect.height / 2);
		} else {
			const lr = target.getBoundingClientRect();
			this.dispatchSingleSyntheticClick(/** @type {HTMLElement} */ (target), lr.left + 2, lr.top + lr.height / 2);
		}
		this.restoreThymerEditorFocus(panelEl, this.lastThymerFocusEl);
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
	}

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

		const row = document.createElement('div');
		row.className = 'teq-popover-row';

		const wrap = document.createElement('div');
		wrap.className = 'teq-editor-wrap';

		const backdrop = document.createElement('pre');
		backdrop.className = 'teq-hl-backdrop';
		backdrop.setAttribute('aria-hidden', 'true');

		const textarea = document.createElement('textarea');
		textarea.className = 'teq-textarea';
		textarea.rows = 1;
		textarea.placeholder = 'E = mc^2';
		textarea.spellcheck = false;
		textarea.autocomplete = 'off';
		textarea.value = latex || '';

		wrap.appendChild(backdrop);
		wrap.appendChild(textarea);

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

		const resize = () => {
			textarea.style.height = 'auto';
			const h = Math.min(180, Math.max(28, textarea.scrollHeight));
			textarea.style.height = `${h}px`;
			backdrop.style.height = `${h}px`;
			backdrop.scrollTop = textarea.scrollTop;
			backdrop.scrollLeft = textarea.scrollLeft;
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
			let top = pr.bottom + 5;
			if (top + cr.height > window.innerHeight - 10) top = Math.max(10, pr.top - cr.height - 5);
			const left = Math.max(10, Math.min(window.innerWidth - cr.width - 10, pr.left));
			cont.style.top = `${Math.round(top)}px`;
			cont.style.left = `${Math.round(left)}px`;
		};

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
			menu.className = 'teq-ac-menu';

			const head = document.createElement('div');
			head.className = 'teq-ac-head';
			head.innerHTML = '<span>Suggestions</span><span>Tab / ↵</span>';
			menu.appendChild(head);

			let docEl = null;
			if (this.settings.showAutocompleteDocs !== false) {
				docEl = document.createElement('div');
				docEl.className = 'teq-ac-doc';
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

		textarea.addEventListener('input', () => { syncPreview(false); updateAC(); });
		textarea.addEventListener('scroll', () => {
			backdrop.scrollTop = textarea.scrollTop;
			backdrop.scrollLeft = textarea.scrollLeft;
		});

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
				e.preventDefault();
				cancelPreview();
				this.closePopover(true, 'before');
			}
		});

		doneBtn.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			flushPreview();
			if (this.activeSession?.isValid) this.closePopover(true, 'after');
		});

		syncPreview();
		this.positionPopover();

		// 2º move o foco exclusivamente para o textarea e só então seleciona o conteúdo interno
		const focusInput = () => {
			if (!this.activeSession || this.activeSession.textareaEl !== textarea || this.activeSession.closing) return;
			try { window.getSelection()?.removeAllRanges(); } catch {}
			textarea.focus({ preventScroll: true });
			if (!isNew && textarea.value.length > 0) {
				textarea.setSelectionRange(0, textarea.value.length);
			} else {
				textarea.setSelectionRange(textarea.value.length, textarea.value.length);
			}
			this.positionPopover();
		};

		requestAnimationFrame(focusInput);
		if (isNew) {
			setTimeout(() => {
				if (this.activeSession?.textareaEl === textarea && !this.activeSession.closing && document.activeElement !== textarea) {
					focusInput();
				}
			}, 75);
		}
	}

	positionPopover() {
		if (!this.activeSession) return;
		const { widgetEl, popoverEl } = this.activeSession;
		if (!widgetEl?.isConnected || !popoverEl) return;

		const rect = widgetEl.getBoundingClientRect();
		const pop = popoverEl.getBoundingClientRect();
		let top = rect.bottom + 5;
		if (top + pop.height > window.innerHeight - 12 && rect.top - pop.height - 5 > 12) {
			top = rect.top - pop.height - 5;
		}
		const left = Math.max(12, Math.min(window.innerWidth - pop.width - 12, rect.left));
		popoverEl.style.top = `${Math.round(top)}px`;
		popoverEl.style.left = `${Math.round(left)}px`;
	}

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
			const caretChanged = Boolean(
				(!beforeRect && afterRect) ||
				(beforeRect && afterRect && (Math.abs(beforeRect.left - afterRect.left) > 1 || Math.abs(beforeRect.top - afterRect.top) > 1))
			);
			const caretAtTarget = Boolean(
				afterRect &&
				Math.abs(afterRect.left - px) <= 28 &&
				Math.abs((afterRect.top + afterRect.height / 2) - py) <= 28
			);

			if (pdNotPrevented && !caretChanged && !caretAtTarget) {
				container.dispatchEvent(new MouseEvent('mousedown', mouseInit));
				container.dispatchEvent(new MouseEvent('mouseup', { ...mouseInit, buttons: 0 }));
			}
		} catch {} finally {
			this.isSyntheticPlacement = false;
		}
	}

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
	}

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
	}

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
	}

	/**
	 * Devolve foco de teclado real ao elemento editável do Thymer para que digitar texto
	 * funcione imediatamente após fechar o popover (sem travar até apertar setas).
	 */
	restoreThymerEditorFocus(panelEl = null, savedFocusEl = null) {
		const isValidFocusTarget = (el) =>
			el &&
			el.isConnected &&
			el !== document.body &&
			el !== document.documentElement &&
			!el.closest?.('.teq-popover, .teq-modal-backdrop');

		let target = isValidFocusTarget(savedFocusEl)
			? savedFocusEl
			: (isValidFocusTarget(this.lastThymerFocusEl) ? this.lastThymerFocusEl : null);

		if (!target && panelEl) {
			target = /** @type {HTMLElement|null} */ (
				panelEl.querySelector('[contenteditable="true"], textarea:not(.teq-textarea)')
			);
		}
		if (target) {
			try { target.focus({ preventScroll: true }); } catch {}
		}
		return target;
	}

	placeThymerCaretAround(widgetEl, side, savedFocusEl = null) {
		if (!widgetEl?.isConnected || (side !== 'before' && side !== 'after')) return;
		const r = widgetEl.getBoundingClientRect();
		if (r.width === 0 && r.height === 0) return;

		const lineEl = this.findLineElement(widgetEl);
		const fallbackContainer = widgetEl.parentElement || lineEl;

		const computePoint = (el) => {
			const er = el.getBoundingClientRect();
			const midY = this.getLineTextMidY(el);

			if (side === 'before') {
				const prevRect = this.getPrevSiblingEndRect(el);
				if (prevRect && prevRect.height > 0) {
					const prevMidY = prevRect.top + prevRect.height / 2;
					const gap = er.left - prevRect.right;
					if (Math.abs(prevMidY - midY) <= 14 && gap >= -3 && gap <= 12) {
						return { x: Math.max(2, prevRect.right - 0.5), y: prevMidY, useFallback: false };
					}
				}
				// Bloco no início da linha: despacha diretamente no container de texto (span.lineitem-text)
				// na borda esquerda do bloco, evitando cair fora em div.line-div
				return { x: Math.max(2, er.left + 0.5), y: midY, useFallback: true };
			}

			// Saída à direita:
			// 1º: se há caractere de texto imediatamente após o bloco (sem outro bloco no meio), posiciona nele
			const nextRect = this.getNextSiblingStartRect(el);
			if (nextRect && nextRect.height > 0) {
				return { x: Math.max(2, nextRect.left + 0.5), y: nextRect.top + nextRect.height / 2, useFallback: false };
			}
			// 2º: se há outro bloco vizinho [eq1][eq2] colado à direita, posiciona exatamente na divisória entre os dois
			const neighborAfter = this.findNeighborEquation(el, 'after');
			if (neighborAfter) {
				return { x: Math.min(window.innerWidth - 2, er.right + 0.25), y: midY, useFallback: true };
			}
			// 3º: final da linha (inclusive blocos 100% largos com `.teq-scroll`): NUNCA limitar `x` abaixo de `er.right`
			// (clamping para `eLineRect.right - 2` caía DENTRO do `<a>` e jogava o cursor para a esquerda!)
			return { x: Math.min(window.innerWidth - 2, er.right + 6), y: midY, useFallback: true };
		};

		const pt0 = computePoint(widgetEl);
		if (pt0.useFallback) {
			this.dispatchSingleSyntheticClick(fallbackContainer, pt0.x, pt0.y);
		} else {
			const hit = document.elementFromPoint(pt0.x, pt0.y);
			if (hit && lineEl && lineEl.contains(hit) && !hit.closest?.('.teq-inline, a')) {
				this.dispatchSingleSyntheticClick(hit, pt0.x, pt0.y);
			} else {
				this.dispatchSingleSyntheticClick(fallbackContainer, pt0.x, pt0.y);
			}
		}

		// Garante foco real de teclado no editor do Thymer logo após posicionar o caret
		const activePanelEl = this.ui.getActivePanel()?.getElement() || null;
		this.restoreThymerEditorFocus(activePanelEl, savedFocusEl);

		// Sincroniza apenas a altura do cursor nos frames imediatos (NUNCA dispara 2º clique em <350ms,
		// impedindo 100% qualquer double-click que selecione o bloco ou o texto adjacente)
		requestAnimationFrame(() => {
			if (!this.activeSession && widgetEl.isConnected) {
				this.restoreThymerEditorFocus(this.ui.getActivePanel()?.getElement() || null, savedFocusEl);
				this.syncCaretScale();
			}
		});
		setTimeout(() => {
			if (!this.activeSession && widgetEl.isConnected) this.syncCaretScale();
		}, 60);

		// Recuperação de último recurso apenas APÓS a janela de double-click (> 360ms) se o caret não existir
		setTimeout(() => {
			if (this.activeSession || !widgetEl.isConnected) return;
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
	}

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
	}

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

	// =========================================================================
	// 7. MODAL DE CONFIGURAÇÕES (ESTILO NATIVO 2 COLUNAS DO THYMER)
	// =========================================================================

	openSettingsModal() {
		this.closeSettingsModal();
		this.closePopover(true, 'none');

		const cloneDraftFromSettings = () => ({
			showAutocompleteDocs: this.settings.showAutocompleteDocs !== false,
			showInputHints: this.settings.showInputHints !== false,
			macros: Object.entries(this.settings.macros || {}).map(([k, v]) => ({ key: k, val: v })),
			environments: (this.settings.environments || []).map((e) => ({ ...e })),
			counters: (this.settings.counters || []).map((c) => ({ ...c })),
			customPreamble: this.settings.customPreamble || ''
		});

		let draft = cloneDraftFromSettings();
		let activeTab = 'general';
		let searchQuery = '';

		const backdrop = document.createElement('div');
		backdrop.className = 'teq-modal-backdrop';

		const shell = document.createElement('div');
		shell.className = 'teq-settings-shell';
		backdrop.appendChild(shell);

		// Sidebar fixa
		const navCol = document.createElement('div');
		navCol.className = 'teq-settings-nav';

		const brand = document.createElement('div');
		brand.className = 'teq-settings-brand';
		brand.innerHTML = `${SQRT_X_SVG}<span>Equation Settings</span>`;

		const searchInput = document.createElement('input');
		searchInput.className = 'teq-settings-search';
		searchInput.type = 'text';
		searchInput.placeholder = 'Search settings...';

		const navList = document.createElement('div');
		navList.className = 'teq-nav-list';
		navCol.append(brand, searchInput, navList);

		// Painel direito
		const mainCol = document.createElement('div');
		mainCol.className = 'teq-settings-main';

		const closeBtn = document.createElement('button');
		closeBtn.type = 'button';
		closeBtn.className = 'teq-settings-close';
		closeBtn.textContent = '✕';
		closeBtn.addEventListener('click', () => this.closeSettingsModal());

		const scrollPane = document.createElement('div');
		scrollPane.className = 'teq-settings-scroll';

		const footer = document.createElement('div');
		footer.className = 'teq-settings-foot';

		const revertBtn = document.createElement('button');
		revertBtn.type = 'button';
		revertBtn.className = 'teq-link-btn';
		revertBtn.textContent = 'Revert changes';
		revertBtn.addEventListener('click', () => {
			draft = cloneDraftFromSettings();
			renderContent();
		});

		const saveBtn = document.createElement('button');
		saveBtn.type = 'button';
		saveBtn.className = 'teq-done-btn';
		saveBtn.textContent = 'Save';
		saveBtn.addEventListener('click', async () => {
			const macrosObj = {};
			for (const m of draft.macros) {
				const k = (m.key || '').trim();
				if (k && k !== '\\' && m.val) macrosObj[k.startsWith('\\') ? k : `\\${k}`] = m.val;
			}
			await this.saveSettings({
				showAutocompleteDocs: draft.showAutocompleteDocs,
				showInputHints: draft.showInputHints,
				macros: macrosObj,
				environments: draft.environments.filter((e) => e.name && e.name.trim()),
				counters: draft.counters.filter((c) => c.name && c.name.trim()),
				customPreamble: draft.customPreamble
			});
			this.closeSettingsModal();
			this.ui.addToaster({
				title: 'Equation Settings saved',
				dismissible: true,
				autoDestroyTime: 2000
			});
		});

		footer.append(revertBtn, saveBtn);
		mainCol.append(closeBtn, scrollPane, footer);
		shell.append(navCol, mainCol);

		const renderNav = () => {
			navList.innerHTML = '';
			const q = searchQuery.trim().toLowerCase();
			const filtered = SETTINGS_NAV.filter((item) =>
				!q || item.label.toLowerCase().includes(q) || item.keywords.includes(q)
			);
			let lastGroup = null;
			for (const item of filtered) {
				if (item.group !== lastGroup) {
					const g = document.createElement('div');
					g.className = 'teq-nav-group';
					g.textContent = item.group;
					navList.appendChild(g);
					lastGroup = item.group;
				}
				const btn = document.createElement('button');
				btn.type = 'button';
				btn.className = `teq-nav-btn${activeTab === item.id ? ' teq-nav-active' : ''}`;
				btn.innerHTML = `<i class="ti ${item.icon}"></i><span>${item.label}</span>`;
				btn.addEventListener('click', () => {
					activeTab = item.id;
					renderNav();
					renderContent();
				});
				navList.appendChild(btn);
			}
		};

		const makeRadioPair = (title, desc, currentBool, onLabel, offLabel, onChange) => {
			const block = document.createElement('div');
			block.className = 'teq-field-block';
			block.innerHTML = `<div class="teq-field-label">${escapeHtml(title)}</div>`;
			const grid = document.createElement('div');
			grid.className = 'teq-option-grid';

			const mkCard = (label, val) => {
				const btn = document.createElement('button');
				btn.type = 'button';
				btn.className = `teq-option-card${currentBool === val ? ' teq-option-active' : ''}`;
				btn.innerHTML = `<span class="teq-radio-dot"></span><span>${escapeHtml(label)}</span>`;
				btn.addEventListener('click', () => {
					onChange(val);
					renderContent();
				});
				return btn;
			};

			grid.append(mkCard(onLabel, true), mkCard(offLabel, false));
			block.appendChild(grid);
			if (desc) {
				const d = document.createElement('div');
				d.className = 'teq-page-desc';
				d.style.marginTop = '8px';
				d.style.marginBottom = '0';
				d.textContent = desc;
				block.appendChild(d);
			}
			return block;
		};

		const renderContent = () => {
			scrollPane.innerHTML = '';

			if (activeTab === 'general') {
				scrollPane.innerHTML = `
					<h2 class="teq-page-title">Autocomplete</h2>
					<p class="teq-page-desc">Configure how LaTeX command suggestions, argument hints, and inline documentation behave inside the equation popover.</p>
				`;
				scrollPane.appendChild(
					makeRadioPair(
						'Side documentation panel',
						'Displays command descriptions, argument signatures, and a live KaTeX preview next to autocomplete suggestions.',
						draft.showAutocompleteDocs,
						'Shown',
						'Hidden',
						(v) => { draft.showAutocompleteDocs = v; }
					)
				);
				scrollPane.appendChild(
					makeRadioPair(
						'Command argument hints',
						'Shows inline parameter placeholders such as {num}{den} and _{lower}^{upper} beside each LaTeX command.',
						draft.showInputHints,
						'Enabled',
						'Disabled',
						(v) => { draft.showInputHints = v; }
					)
				);
				return;
			}

			if (activeTab === 'macros') {
				scrollPane.innerHTML = `
					<h2 class="teq-page-title">Macros</h2>
					<p class="teq-page-desc">Define reusable LaTeX commands applied globally across every equation on all pages. Arguments like #1 and #2 are supported.</p>
				`;
				const list = document.createElement('div');
				list.className = 'teq-list-rows';
				if (draft.macros.length === 0) {
					list.innerHTML = '<div class="teq-empty-hint">No custom macros yet. Example: <code>\\R</code> → <code>\\mathbb{R}</code> or <code>\\norm</code> → <code>\\left\\|#1\\right\\|</code>.</div>';
				}
				draft.macros.forEach((m, idx) => {
					const r = document.createElement('div');
					r.className = 'teq-kv-row';
					const kIn = document.createElement('input');
					kIn.className = 'teq-input';
					kIn.style.maxWidth = '150px';
					kIn.placeholder = '\\R';
					kIn.value = m.key;
					kIn.addEventListener('input', () => { m.key = kIn.value; });
					const vIn = document.createElement('input');
					vIn.className = 'teq-input';
					vIn.placeholder = '\\mathbb{R}';
					vIn.value = m.val;
					vIn.addEventListener('input', () => { m.val = vIn.value; });
					const del = document.createElement('button');
					del.type = 'button';
					del.className = 'teq-small-btn';
					del.textContent = '✕';
					del.addEventListener('click', () => { draft.macros.splice(idx, 1); renderContent(); });
					r.append(kIn, vIn, del);
					list.appendChild(r);
				});
				const addBtn = document.createElement('button');
				addBtn.type = 'button';
				addBtn.className = 'teq-small-btn';
				addBtn.style.marginTop = '10px';
				addBtn.textContent = '+ Add macro';
				addBtn.addEventListener('click', () => { draft.macros.push({ key: '\\', val: '' }); renderContent(); });
				scrollPane.append(list, addBtn);
				return;
			}

			if (activeTab === 'environments') {
				scrollPane.innerHTML = `
					<h2 class="teq-page-title">Environments</h2>
					<p class="teq-page-desc">Create custom <code>\\begin{name}...\\end{name}</code> environments by specifying the LaTeX wrapper inserted before and after the body.</p>
				`;
				const list = document.createElement('div');
				list.className = 'teq-list-rows';
				if (draft.environments.length === 0) {
					list.innerHTML = '<div class="teq-empty-hint">No custom environments yet. Example: name <code>box</code>, before <code>\\boxed{</code>, after <code>}</code>.</div>';
				}
				draft.environments.forEach((env, idx) => {
					const r = document.createElement('div');
					r.className = 'teq-kv-row';
					const nIn = document.createElement('input');
					nIn.className = 'teq-input';
					nIn.style.maxWidth = '120px';
					nIn.placeholder = 'name';
					nIn.value = env.name || '';
					nIn.addEventListener('input', () => { env.name = nIn.value; });
					const bIn = document.createElement('input');
					bIn.className = 'teq-input';
					bIn.placeholder = 'before (\\boxed{)';
					bIn.value = env.before || '';
					bIn.addEventListener('input', () => { env.before = bIn.value; });
					const aIn = document.createElement('input');
					aIn.className = 'teq-input';
					aIn.placeholder = 'after (})';
					aIn.value = env.after || '';
					aIn.addEventListener('input', () => { env.after = aIn.value; });
					const del = document.createElement('button');
					del.type = 'button';
					del.className = 'teq-small-btn';
					del.textContent = '✕';
					del.addEventListener('click', () => { draft.environments.splice(idx, 1); renderContent(); });
					r.append(nIn, bIn, aIn, del);
					list.appendChild(r);
				});
				const addBtn = document.createElement('button');
				addBtn.type = 'button';
				addBtn.className = 'teq-small-btn';
				addBtn.style.marginTop = '10px';
				addBtn.textContent = '+ Add environment';
				addBtn.addEventListener('click', () => { draft.environments.push({ name: '', args: 0, before: '', after: '' }); renderContent(); });
				scrollPane.append(list, addBtn);
				return;
			}

			if (activeTab === 'counters') {
				scrollPane.innerHTML = `
					<h2 class="teq-page-title">Counters</h2>
					<p class="teq-page-desc">Define page-scoped counters usable with <code>\\stepcounter{name}</code>, <code>\\setcounter{name}{n}</code>, <code>\\addtocounter</code>, <code>\\arabic</code>, <code>\\roman</code>, <code>\\Roman</code>, and <code>\\the&lt;name&gt;</code>.</p>
				`;
				const list = document.createElement('div');
				list.className = 'teq-list-rows';
				if (draft.counters.length === 0) {
					list.innerHTML = '<div class="teq-empty-hint">No custom counters yet. Example: name <code>eq</code> with initial value <code>0</code>.</div>';
				}
				draft.counters.forEach((c, idx) => {
					const r = document.createElement('div');
					r.className = 'teq-kv-row';
					const nIn = document.createElement('input');
					nIn.className = 'teq-input';
					nIn.placeholder = 'counter name (ex: eq)';
					nIn.value = c.name || '';
					nIn.addEventListener('input', () => { c.name = nIn.value; });
					const iIn = document.createElement('input');
					iIn.type = 'number';
					iIn.className = 'teq-input';
					iIn.style.maxWidth = '100px';
					iIn.placeholder = '0';
					iIn.value = String(c.initial ?? 0);
					iIn.addEventListener('input', () => { c.initial = Number(iIn.value) || 0; });
					const del = document.createElement('button');
					del.type = 'button';
					del.className = 'teq-small-btn';
					del.textContent = '✕';
					del.addEventListener('click', () => { draft.counters.splice(idx, 1); renderContent(); });
					r.append(nIn, iIn, del);
					list.appendChild(r);
				});
				const addBtn = document.createElement('button');
				addBtn.type = 'button';
				addBtn.className = 'teq-small-btn';
				addBtn.style.marginTop = '10px';
				addBtn.textContent = '+ Add counter';
				addBtn.addEventListener('click', () => { draft.counters.push({ name: '', initial: 0 }); renderContent(); });
				scrollPane.append(list, addBtn);
				return;
			}

			// Global Preamble (editor com números de linha igual ao Keyboard Shortcuts do Thymer)
			scrollPane.innerHTML = `
				<h2 class="teq-page-title">Global Preamble</h2>
				<p class="teq-page-desc">Custom LaTeX code applied to every equation across all pages. Supports <code>\\newcommand</code>, <code>\\DeclareMathOperator</code>, <code>\\def</code>, <code>\\newenvironment</code>, and <code>\\newcounter</code>.</p>
			`;
			const editorBox = document.createElement('div');
			editorBox.className = 'teq-code-editor';

			const gutter = document.createElement('div');
			gutter.className = 'teq-code-gutter';

			const preTa = document.createElement('textarea');
			preTa.className = 'teq-preamble-ta';
			preTa.spellcheck = false;
			preTa.placeholder = '% Example global LaTeX preamble:\n\\newcommand{\\R}{\\mathbb{R}}\n\\newcommand{\\norm}[1]{\\left\\|#1\\right\\|}\n\\DeclareMathOperator{\\Tr}{Tr}\n\\newcounter{eq}';
			preTa.value = draft.customPreamble;

			const updateGutter = () => {
				const lines = Math.max(12, preTa.value.split('\n').length);
				gutter.innerHTML = Array.from({ length: lines }, (_, i) => i + 1).join('<br>');
			};
			preTa.addEventListener('input', () => {
				draft.customPreamble = preTa.value;
				updateGutter();
			});
			preTa.addEventListener('scroll', () => {
				gutter.scrollTop = preTa.scrollTop;
			});

			updateGutter();
			editorBox.append(gutter, preTa);
			scrollPane.appendChild(editorBox);
		};

		searchInput.addEventListener('input', () => {
			searchQuery = searchInput.value;
			renderNav();
		});

		backdrop.addEventListener('mousedown', (e) => {
			if (e.target === backdrop) this.closeSettingsModal();
		});
		backdrop.addEventListener('keydown', (e) => {
			e.stopPropagation();
			if (e.key === 'Escape') { e.preventDefault(); this.closeSettingsModal(); }
		});

		renderNav();
		renderContent();
		document.body.appendChild(backdrop);
		this.settingsModalEl = backdrop;
	}

	closeSettingsModal() {
		if (this.settingsModalEl) {
			this.settingsModalEl.remove();
			this.settingsModalEl = null;
		}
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
			const tol = 3.5;

			const caretLineEl = this.findLineUnderCaret(panelEl, caret);
			for (const w of (panelEl || document).querySelectorAll(`${EQ_SELECTOR}, .teq-inline`)) {
				const el = /** @type {HTMLElement} */ (w);
				const r = el.getBoundingClientRect();
				if (r.width === 0 && r.height === 0) continue;

				if (dir === 'right') {
					if (cy < r.top - 8 || cy > r.bottom + 8) continue;
					const inset = Math.min(tol, r.width * 0.45);
					const onFirstChar = cr.left >= r.left - tol && cr.left <= r.left + inset;
					const rightBeforeFirstChar = cr.right >= r.left - tol && cr.right <= r.left + inset;
					if (onFirstChar) return { el, entryMode: 'on-start' };
					if (rightBeforeFirstChar) return { el, entryMode: 'before-gap' };
					continue;
				}

				// dir === 'left': 1º verifica se o cursor está exatamente sobre o 1º caractere após a equação
				const nextRect = this.getNextSiblingStartRect(el);
				if (nextRect && nextRect.height > 0) {
					const ncy = (nextRect.top + nextRect.bottom) / 2;
					if (Math.abs(cy - ncy) <= 10 && Math.abs(cr.left - nextRect.left) <= 4.5) {
						return { el, entryMode: 'after' };
					}
				}

				// 2º verifica encostado à direita da borda visível do bloco
				if (cy >= r.top - 8 && cy <= r.bottom + 8) {
					const inset = Math.min(tol, r.width * 0.45);
					if (cr.left >= r.right - inset && cr.left <= r.right + tol) {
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
				const nb = this.findNeighborEquation(this.lastClosedEq.widgetEl, 'after');
				return nb ? { el: nb, entryMode: 'on-start' } : null;
			}
			if (dir === 'left' && this.lastClosedEq.side === 'before') {
				const nb = this.findNeighborEquation(this.lastClosedEq.widgetEl, 'before');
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
}
