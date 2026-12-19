export const EQ_URL_PREFIX = 'https://thymer.eq/#';
export const EQ_NEW_TOKEN = '__new__';
export const EQ_ANCHOR_CHAR = '∑';
export const EQ_SELECTOR = 'a[href^="https://thymer.eq/#"], [data-teq-href^="https://thymer.eq/#"], [data-href^="https://thymer.eq/#"], [data-url^="https://thymer.eq/#"], [data-link^="https://thymer.eq/#"]';
export const SETTINGS_STORAGE_KEY = 'thymer.equation.settings.v1';
export const KATEX_CACHE_MAX = 400;
export const DIM_CACHE_MAX = 250;

export const KATEX_CDNS = [
	{
		js: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js',
		css: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css'
	},
	{
		js: 'https://unpkg.com/katex@0.16.11/dist/katex.min.js',
		css: 'https://unpkg.com/katex@0.16.11/dist/katex.min.css'
	}
];

export const SQRT_X_SVG = '<svg class="teq-icon" width="15" height="14" viewBox="0 0 18 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M1.5 9.2L4.1 13.5L7.6 2.5H16.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.2 6.8L14.8 12.2M14.8 6.8L10.2 12.2" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/></svg>';

export const SETTINGS_NAV = [
	{ id: 'general', group: 'Preferences', label: 'Autocomplete', icon: 'ti-sparkles', keywords: 'autocomplete docs hints documentation suggestions' },
	{ id: 'macros', group: 'LaTeX Engine', label: 'Macros', icon: 'ti-math-function', keywords: 'macros newcommand shortcuts commands' },
	{ id: 'environments', group: 'LaTeX Engine', label: 'Environments', icon: 'ti-brackets', keywords: 'environments begin end newenvironment' },
	{ id: 'counters', group: 'LaTeX Engine', label: 'Counters', icon: 'ti-hash', keywords: 'counters stepcounter setcounter numbering' },
	{ id: 'preamble', group: 'LaTeX Engine', label: 'Global Preamble', icon: 'ti-code', keywords: 'preamble global custom latex code header' }
];
