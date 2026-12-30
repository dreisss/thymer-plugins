/**
 * Explicit seam adapter between Equation's Plugin host and Popover controller,
 * replacing implicit `Proxy` access with a documented, testable interface.
 *
 * @param {any} plugin
 */
export function createEquationEditorAdapter(plugin) {
	return {
		get unloaded() {
			return Boolean(plugin.unloaded);
		},
		get katex() {
			return plugin.katex;
		},
		get ui() {
			return plugin.ui;
		},
		get compiled() {
			return plugin.compiled;
		},
		get autocompleteList() {
			return plugin.autocompleteList;
		},
		get settings() {
			return plugin.settings;
		},
		ensureKaTeX: () => plugin.ensureKaTeX(),
		renderKaTeX: (latex, displayMode) => plugin.renderKaTeX(latex, displayMode),
		findLineElement: (el) => plugin.findLineElement(el),
		extractGuid: (el) => plugin.extractGuid(el),
		getLineTextMidY: (el) => plugin.getLineTextMidY(el),
		isStandaloneEquationOnLine: (w, l) => plugin.isStandaloneEquationOnLine(w, l),
		updateWidgetVisual: (...args) => plugin.updateWidgetVisual(...args),
		recordEquationDimensions: (w, href) => plugin.recordEquationDimensions(w, href),
		persistEquation: (session, newLatex, remove) => plugin.persistEquation(session, newLatex, remove),
		promoteFullWidthEquationToOwnLine: (w, s) => plugin.promoteFullWidthEquationToOwnLine(w, s),
		hydrateAll: () => plugin.hydrateAll(),
		clearTallCaret: () => plugin.clearTallCaret(),
		getVisibleCaret: (panelEl) => plugin.getVisibleCaret(panelEl),
		placeThymerCaretAtPoint: (x, y, fallback) => plugin.placeThymerCaretAtPoint(x, y, fallback),
		placeThymerCaretAround: (w, side, prevFocus) => plugin.placeThymerCaretAround(w, side, prevFocus),
		restoreThymerEditorFocus: (panelEl, prevFocus) => plugin.restoreThymerEditorFocus(panelEl, prevFocus)
	};
}
