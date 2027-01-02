import { EQ_URL_PREFIX, EQ_NEW_TOKEN, EQ_ANCHOR_CHAR } from './constants.js';
import { escapeHtml } from '../../../shared/thymer-ui/components.js';

export function getEquationHref(el) {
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

export function encodeEquationUrl(latex) {
	return EQ_URL_PREFIX + encodeURIComponent(latex);
}

export function decodeEquationUrl(url) {
	if (!url || typeof url !== 'string' || !url.startsWith(EQ_URL_PREFIX)) return null;
	try {
		return decodeURIComponent(url.slice(EQ_URL_PREFIX.length));
	} catch {
		return url.slice(EQ_URL_PREFIX.length);
	}
}

export function makeEquationSegment(latex) {
	return {
		type: 'linkobj',
		text: { link: encodeEquationUrl(latex), title: equationLinkTitle(latex) }
	};
}

/** Keep the source readable when Equation is disabled. Drafts retain their placeholder. */
export function equationLinkTitle(latex) {
	if (!latex || latex === EQ_NEW_TOKEN) return EQ_ANCHOR_CHAR;
	return latex.includes('\n') ? formatEquationMarkdown(latex) : `$${latex}$`;
}

/** Convert Equation links to ordinary source text for Thymer's disabled-plugin view. */
export function flattenEquationSegments(segments) {
	if (!Array.isArray(segments)) return { changed: false, segments: [] };
	let changed = false;
	const next = segments.map((segment) => {
		if (!isEquationSegment(segment)) return segment;
		const latex = decodeEquationUrl(segment.text.link);
		if (!latex || latex === EQ_NEW_TOKEN) return segment;
		changed = true;
		return { type: 'text', text: equationLinkTitle(latex) };
	});
	return { changed, segments: next };
}

export function isEquationSegment(seg) {
	return Boolean(
		seg &&
		seg.type === 'linkobj' &&
		seg.text &&
		typeof seg.text.link === 'string' &&
		seg.text.link.startsWith(EQ_URL_PREFIX)
	);
}

export function parseLegacyDollarTokens(text) {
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

export function formatEquationMarkdown(latex) {
	const clean = (latex || '').trim();
	if (!clean || clean === EQ_NEW_TOKEN) return '';
	return `$$${clean}$$`;
}

export function replaceEqLinksInPlain(text, fallbackLatexList = null) {
	if (!text || typeof text !== 'string') return text;
	let out = text;

	// Match generated Markdown links, including LaTeX titles containing brackets.
	out = out.replace(/\[((?:\\[\s\S]|[^\[\]\\]|\[[^\[\]]*\])*)\]\((https:\/\/thymer\.eq\/#[^)\s]+)\)/g, (_, _title, url) => {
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

export function extractEqLatexFromHtml(html) {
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

export function replaceEqLinksInHtml(html) {
	if (!html || typeof html !== 'string' || !html.includes('thymer.eq/#')) return html;
	return html.replace(/<a\b[^>]*href=["'](https:\/\/thymer\.eq\/#[^"']+)["'][^>]*>[\s\S]*?<\/a>/gi, (full, url) => {
		const dec = decodeEquationUrl(url);
		return dec !== null ? escapeHtml(formatEquationMarkdown(dec)) : full;
	});
}

export function getLinePlainText(segments) {
	if (!Array.isArray(segments)) return '';
	return segments.map((s) => (typeof s.text === 'string' ? s.text : '')).join('');
}

export function convertDollarTokensInSegments(segments, caretOffset, forceAll = false, isValidLatex = null) {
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

export function findBoundaryDollarToken(segments, caretOffset, dir) {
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

/**
 * Divide os segmentos de uma linha ao redor da equação `targetEqIndex` em:
 * `before` (conteúdo antes), `eqSeg` (a equação isolada) e `after` (conteúdo depois).
 */
export function splitSegmentsAroundEquation(segments, targetEqIndex) {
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

export function updateEquationLinkSegment(segments, targetEqIndex, newLatex, remove, matchNewToken) {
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
export function insertEquationAtOffset(segments, caretOffset) {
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

