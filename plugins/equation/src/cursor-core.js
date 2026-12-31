/**
 * Pure, DOM-free cursor geometry, directional-entry, popover key policy,
 * Thymer Ac(x) landing point calculation, and double-click cooldown rules.
 *
 * Every constant here is derived directly from Thymer's live editor contract:
 * - Caret placement (`Ac(x)`):
 *   - `x = eq.left + min(0.5, eq.width * 0.25)` skips the preceding span and
 *     lands on `(eqSpan, 0, "L")` (exact left edge of the equation).
 *   - `x = eq.right + 0.5` skips the equation span and lands on the right edge
 *     `(nextSpan, 0, "L")` or `(eqSpan, 1, "R")`, except when `nextChar` is
 *     narrower than `charWidth / 2` (e.g. a space `' '`), in which case one
 *     synchronous `ArrowLeft` restores the exact right edge.
 * - Double-click window (`rW`): two pointerdowns within ~400ms at the same
 *   caret position select the adjacent word; enforce a hard 420ms cooldown.
 */

export const EDGE_TOLERANCE_PX = 3;
export const VERTICAL_TOLERANCE_PX = 10;
export const NARROW_CHAR_MAX_WIDTH_PX = 7.5;
export const SYNTHETIC_CLICK_COOLDOWN_MS = 420;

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

/**
 * Computes the exact `(x, y)` coordinate to dispatch to Thymer's `rW` / `Ac(x)`
 * so the caret lands immediately before (`'before'`) or after (`'after'`) the equation.
 *
 * @param {{ left: number, right: number, top: number, bottom: number, width: number, height: number, textMidY?: number }} eqGeom
 * @param {{ left: number, right: number, top: number, bottom: number } | null} lineRect
 * @param {'before' | 'after'} side
 * @param {number} viewportWidth
 */
export function computeLandingPoint(eqGeom, lineRect, side, viewportWidth = 1024) {
	const midY = typeof eqGeom.textMidY === 'number'
		? eqGeom.textMidY
		: (eqGeom.top + eqGeom.bottom) / 2;
	const clampX = (x) => Math.max(2, Math.min(Math.max(2, viewportWidth - 2), x));

	if (side === 'before') {
		const inset = Math.min(0.5, Math.max(0.1, (eqGeom.width || 0) * 0.25));
		return {
			x: clampX(eqGeom.left + inset),
			y: midY,
			expectedEdgeX: eqGeom.left
		};
	}

	// 'after': +0.5px past eqGeom.right causes Ac(x) to skip the equation span
	return {
		x: clampX(eqGeom.right + 0.5),
		y: midY,
		expectedEdgeX: eqGeom.right
	};
}

/**
 * Predicts synchronously (before rAF paint) whether Thymer's `Ac(landingX)` will
 * skip past the first character immediately following `eqGeom`.
 *
 * In Thymer's `Ac(x)`, a text character `u = 0` receives `(nextSpan, 0, "L")` iff
 * `nextChar.right >= landingX + charWidth / 2` (where `charWidth ≈ fontSize * 0.551`).
 * Spaces (`' '`, ~4.1px at 16px font) fail this inequality (`4.1 < 0.5 + 4.41`),
 * so Thymer deterministically lands 1 char past the space.
 *
 * Returns:
 * - `'sure'`   — guaranteed overshoot; safe to step left synchronously at 0ms.
 * - `'maybe'`  — within ±1.2px of the midpoint threshold; verify on rAF via `needsNarrowCharStepBack`.
 * - `'no'`     — guaranteed exact landing; never step back.
 */
export function classifyRightClickOvershoot(eqGeom, landingX, fontSizePx = 16) {
	const nc = eqGeom?.nextChar;
	if (!nc || !(nc.width > 0)) return 'no';
	// Must be on the same visual line
	const eqMidY = (eqGeom.top + eqGeom.bottom) / 2;
	if (typeof nc.top === 'number' && typeof nc.bottom === 'number') {
		const ncMidY = (nc.top + nc.bottom) / 2;
		if (Math.abs(ncMidY - eqMidY) > VERTICAL_TOLERANCE_PX + 8) return 'no';
	}
	const halfCharW = Math.max(2.5, (fontSizePx || 16) * 0.551 / 2);
	const threshold = landingX + halfCharW;
	const delta = nc.right - threshold;
	if (delta < -0.5) return 'sure';
	if (delta <= 1.2) return 'maybe';
	return 'no';
}

/**
 * Determines whether a single synthetic `ArrowLeft` step-back is needed after
 * a right-side landing click. Triggers ONLY when:
 * 1. `side === 'after'`
 * 2. The character immediately following the equation is narrow (`width <= 7.5px`, e.g. `' '`)
 * 3. The caret's DESTINATION `left` actually landed past that narrow character
 *    (strictly `> eq.right + 1.5` AND near `nextChar.right`).
 *
 * Never triggers when the caret already sits at `eq.right`, preventing the
 * S2.1 bug of stepping backward over the equation onto its left side.
 */
export function needsNarrowCharStepBack(caretDest, eqGeom, side) {
	if (side !== 'after' || !caretDest || !eqGeom?.nextChar) return false;
	const nc = eqGeom.nextChar;
	if (!(nc.width > 0 && nc.width <= NARROW_CHAR_MAX_WIDTH_PX)) return false;

	const rightEdge = Math.min(eqGeom.right, nc.left);
	const landedPastRightEdge = caretDest.left > rightEdge + 1.5;
	const landedAtNextCharEnd = caretDest.left >= nc.right - 1.5 && caretDest.left <= nc.right + 3.5;
	return landedPastRightEdge && landedAtNextCharEnd;
}

/**
 * Guards against dispatching a second synthetic click inside Thymer's ~400ms
 * double-click word-selection window (`rW` click counter `Oi`).
 */
export function canDispatchSyntheticClick(lastClickAt, nowMs, cooldownMs = SYNTHETIC_CLICK_COOLDOWN_MS) {
	if (!lastClickAt || lastClickAt <= 0) return true;
	return (nowMs - lastClickAt) >= cooldownMs;
}
