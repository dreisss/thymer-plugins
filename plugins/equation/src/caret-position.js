export const readCaretDestination = (caretEl) => {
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
