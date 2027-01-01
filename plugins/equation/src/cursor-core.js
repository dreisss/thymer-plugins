/** Directional entry and keyboard policy. Thymer handles text insertion. */
export const EDGE_TOLERANCE_PX = 3;
const VERTICAL_TOLERANCE_PX = 10;

/** Places the caret at the equation boundary, before any following character. */
export function computeRightExitPoint(eqRect, nextRect, viewportWidth = 1024) {
	const x = Math.min(viewportWidth - 2, Math.max(2, eqRect.right + 0.25));
	const y = nextRect?.height > 0
		? nextRect.top + nextRect.height / 2
		: (eqRect.top + eqRect.bottom) / 2;
	return { x, y };
}

/**
 * Resolves whether an unmodified `ArrowLeft` or `ArrowRight` keydown should
 * enter an immediately adjacent equation block on the current visual line.
 *
 * @param {{ left: number, top: number, height: number } | null} caretDest
 * @param {Array<{ id: any, left: number, right: number, top: number, bottom: number, width: number, height: number, nextChar?: { left: number, right: number, width: number, height: number } | null, lineLeft?: number, sameLine?: boolean }>} lineEquations
 * @param {'left' | 'right'} dir
 * @param {{ id: any, side: 'before' | 'after' } | null} lastClosed
 * @returns {{ id: any, entryMode: 'arrow-left-edge' | 'arrow-right-edge' } | null}
 */
export function resolveDirectionalEntry(caretDest, lineEquations, dir, lastClosed = null) {
	if (dir !== 'left' && dir !== 'right') return null;

	if (caretDest) {
		const cy = caretDest.top + (caretDest.height || 20) / 2;

		for (const eq of lineEquations || []) {
			if (!eq || (eq.width <= 0 && eq.height <= 0)) continue;

			if (dir === 'right') {
				if (cy < eq.top - VERTICAL_TOLERANCE_PX || cy > eq.bottom + VERTICAL_TOLERANCE_PX) continue;
				if (Math.abs(caretDest.left - eq.left) <= EDGE_TOLERANCE_PX) {
					return { id: eq.id, entryMode: 'arrow-left-edge' };
				}
				continue;
			}

			// dir === 'left': strictly at right edge of equation (never skipping a space)
			if (cy >= eq.top - VERTICAL_TOLERANCE_PX && cy <= eq.bottom + VERTICAL_TOLERANCE_PX) {
				const rightEdge = (
					eq.nextChar &&
					eq.nextChar.height > 0 &&
					eq.nextChar.left >= eq.left &&
					eq.nextChar.left <= eq.right + 4
				)
					? Math.min(eq.right, eq.nextChar.left)
					: eq.right;

				if (Math.abs(caretDest.left - rightEdge) <= EDGE_TOLERANCE_PX) {
					return { id: eq.id, entryMode: 'arrow-right-edge' };
				}
			}

			// Full-width wrapped equation whose caret wrapped to the start of the line directly below
			if (
				eq.sameLine &&
				caretDest.top >= eq.bottom - 4 &&
				caretDest.top <= eq.bottom + 26
			) {
				const lineLeft = typeof eq.lineLeft === 'number' ? eq.lineLeft : eq.left;
				if (caretDest.left <= Math.max(lineLeft, eq.left) + 8) {
					return { id: eq.id, entryMode: 'arrow-right-edge' };
				}
			}
		}
		return null;
	}

	// Fallback only when no visible caret exists yet right after closing
	if (lastClosed && lastClosed.id != null) {
		if (dir === 'left' && lastClosed.side === 'after') {
			return { id: lastClosed.id, entryMode: 'arrow-right-edge' };
		}
		if (dir === 'right' && lastClosed.side === 'before') {
			return { id: lastClosed.id, entryMode: 'arrow-left-edge' };
		}
	}
	return null;
}

/**
 * Pure keyboard decision table for the popover `<textarea>`.
 *
 * @param {{ key: string, shiftKey?: boolean, ctrlKey?: boolean, metaKey?: boolean, altKey?: boolean }} keyInput
 * @param {{ start: number, end: number }} selection
 * @param {string} value
 * @param {number} acCount
 * @param {boolean} isValid
 */
export function decidePopoverKey(keyInput, selection, value, acCount = 0, isValid = true) {
	const key = keyInput?.key || '';
	const shift = Boolean(keyInput?.shiftKey);
	const mod = Boolean(keyInput?.ctrlKey || keyInput?.metaKey || keyInput?.altKey);
	const start = selection?.start ?? 0;
	const end = selection?.end ?? 0;
	const len = (value || '').length;

	if (acCount > 0) {
		if (key === 'ArrowDown') return { kind: 'ac-move', delta: 1 };
		if (key === 'ArrowUp') return { kind: 'ac-move', delta: -1 };
		if (key === 'Tab' || (key === 'Enter' && !shift)) return { kind: 'ac-apply' };
		if (key === 'Escape') return { kind: 'ac-close' };
	}

	if (key === 'Enter' && !shift && !mod) {
		return isValid ? { kind: 'exit', side: 'after', commit: true } : { kind: 'noop' };
	}

	if (key === 'Escape') {
		return { kind: 'exit', side: 'after', commit: Boolean(isValid && (value || '').trim().length > 0) };
	}

	if (key === 'ArrowLeft' && !shift && !mod && start === 0 && end === 0) {
		return { kind: 'exit', side: 'before', commit: Boolean(isValid) };
	}

	if (key === 'ArrowRight' && !shift && !mod && start === len && end === len) {
		return { kind: 'exit', side: 'after', commit: Boolean(isValid) };
	}

	if (key === 'Backspace' && !mod && len === 0) {
		return { kind: 'exit', side: 'delete', commit: true };
	}

	return { kind: 'native' };
}
