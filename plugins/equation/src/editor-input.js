import { highlightLatex } from './latex-catalog.js';

/** Builds the shared source layer and native textarea used by the Equation editor. */
export function createHighlightedTextarea(latex = '') {
	const wrap = document.createElement('div');
	wrap.className = 'teq-editor-input';

	const backdrop = document.createElement('pre');
	backdrop.className = 'teq-editor-source';
	backdrop.setAttribute('aria-hidden', 'true');

	const textarea = document.createElement('textarea');
	textarea.className = 'teq-textarea tui-scroll';
	textarea.rows = 1;
	textarea.wrap = 'soft';
	textarea.placeholder = 'E = mc^2';
	textarea.setAttribute('aria-label', 'LaTeX equation');
	textarea.spellcheck = false;
	textarea.autocomplete = 'off';
	textarea.setAttribute('autocapitalize', 'off');
	textarea.setAttribute('autocorrect', 'off');
	textarea.value = latex || '';

	const sync = () => {
		backdrop.innerHTML = highlightLatex(textarea.value);
		backdrop.scrollTop = textarea.scrollTop;
		backdrop.scrollLeft = textarea.scrollLeft;
	};

	textarea.addEventListener('scroll', sync, { passive: true });
	wrap.appendChild(backdrop);
	wrap.appendChild(textarea);
	sync();

	return { wrap, textarea, sync };
}
