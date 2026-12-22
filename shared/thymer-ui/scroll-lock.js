/**
 * Prevent scrolling the Thymer workspace while a modal is open, while keeping
 * scrollable content inside that modal usable.
 */
let openModalCount = 0;

export function attachScrollLock(backdropEl) {
	openModalCount++;
	try {
		document.documentElement?.classList?.add('tui-modal-open');
		document.body?.classList?.add('tui-modal-open');
	} catch {}

	const scrollableSelector = '.tui-settings-scroll, .tui-settings-nav, .tui-scroll, .tui-code-textarea, .tui-icon-list, .tui-select-menu, .tui-popover, .tht-matrix-wrap';

	const findScrollableAncestor = (startEl, axis) => {
		let cur = startEl && typeof startEl.closest === 'function' ? startEl.closest(scrollableSelector) : null;
		while (cur && backdropEl.contains(cur)) {
			const hasOverflow = axis === 'x'
				? cur.scrollWidth > cur.clientWidth + 1
				: cur.scrollHeight > cur.clientHeight + 1;
			if (hasOverflow) return cur;
			cur = cur.parentElement?.closest?.(scrollableSelector) || null;
		}
		return null;
	};

	const onWheel = (ev) => {
		const target = ev.target;
		const isHorizontal = Math.abs(ev.deltaX) > Math.abs(ev.deltaY);
		const scrollable = findScrollableAncestor(target, isHorizontal ? 'x' : 'y');
		if (!scrollable) {
			ev.preventDefault();
			return;
		}
		if (isHorizontal) {
			const atLeft = scrollable.scrollLeft <= 0 && ev.deltaX < 0;
			const atRight = scrollable.scrollLeft + scrollable.clientWidth >= scrollable.scrollWidth - 1 && ev.deltaX > 0;
			if (atLeft || atRight) ev.preventDefault();
		} else {
			const atTop = scrollable.scrollTop <= 0 && ev.deltaY < 0;
			const atBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1 && ev.deltaY > 0;
			if (atTop || atBottom) ev.preventDefault();
		}
	};

	const onTouchMove = (ev) => {
		if (!ev.target?.closest?.(scrollableSelector)) ev.preventDefault();
	};

	backdropEl.addEventListener('wheel', onWheel, { passive: false });
	backdropEl.addEventListener('touchmove', onTouchMove, { passive: false });

	return () => {
		backdropEl.removeEventListener?.('wheel', onWheel);
		backdropEl.removeEventListener?.('touchmove', onTouchMove);
		openModalCount = Math.max(0, openModalCount - 1);
		if (openModalCount === 0) {
			try {
				document.documentElement?.classList?.remove('tui-modal-open');
				document.body?.classList?.remove('tui-modal-open');
			} catch {}
		}
	};
}
