import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
	resolveDirectionalEntry,
	decidePopoverKey,
	computeLandingPoint,
	classifyRightClickOvershoot,
	needsNarrowCharStepBack,
	canDispatchSyntheticClick
} from '../src/cursor-core.js';

describe('cursor-core: resolveDirectionalEntry', () => {
	const eq = {
		id: 'eq1',
		left: 640.5,
		right: 701.3,
		top: 230,
		bottom: 250,
		width: 60.8,
		height: 20,
		nextChar: { left: 701.3, right: 705.4, top: 230, bottom: 250, width: 4.1, height: 20 }
	};

	it('enters on ArrowRight ONLY when destination caret left is within 3px of eq.left', () => {
		// 2 chars before block ("Hell|o [eq]")
		assert.equal(resolveDirectionalEntry({ left: 626.5, top: 230, height: 20 }, [eq], 'right', null), null);
		// Before space ("Hello| [eq]")
		assert.equal(resolveDirectionalEntry({ left: 636.4, top: 230, height: 20 }, [eq], 'right', null), null);
		// Exactly at left edge ("Hello |[eq]")
		const hit = resolveDirectionalEntry({ left: 640.5, top: 230, height: 20 }, [eq], 'right', null);
		assert.deepEqual(hit, { id: 'eq1', entryMode: 'arrow-left-edge' });
	});

	it('enters on ArrowLeft ONLY when destination caret left is within 3px of eq.right (never skipping space)', () => {
		// After space ("[eq] |Beta") -> must NOT skip space
		assert.equal(resolveDirectionalEntry({ left: 705.4, top: 230, height: 20 }, [eq], 'left', null), null);
		// 2 chars after ("[eq] B|eta") -> must NOT open early
		assert.equal(resolveDirectionalEntry({ left: 718.1, top: 230, height: 20 }, [eq], 'left', null), null);
		// Immediately at right edge ("[eq]| Beta") -> MUST enter
		const hit = resolveDirectionalEntry({ left: 701.3, top: 230, height: 20 }, [eq], 'left', null);
		assert.deepEqual(hit, { id: 'eq1', entryMode: 'arrow-right-edge' });
	});

	it('ignores equations on a different visual line', () => {
		assert.equal(resolveDirectionalEntry({ left: 640.5, top: 280, height: 20 }, [eq], 'right', null), null);
	});

	it('supports wrapped full-width equation where caret sits at start of next visual line', () => {
		const fullEq = {
			id: 'eqFull',
			left: 100,
			right: 700,
			top: 200,
			bottom: 244,
			width: 600,
			height: 44,
			lineLeft: 100,
			sameLine: true,
			nextChar: null
		};
		const hit = resolveDirectionalEntry({ left: 100, top: 248, height: 20 }, [fullEq], 'left', null);
		assert.deepEqual(hit, { id: 'eqFull', entryMode: 'arrow-right-edge' });
	});

	it('uses lastClosed fallback only when no visible caret exists yet', () => {
		const hit = resolveDirectionalEntry(null, [eq], 'right', { id: 'eq1', side: 'before' });
		assert.deepEqual(hit, { id: 'eq1', entryMode: 'arrow-left-edge' });
		assert.equal(resolveDirectionalEntry(null, [eq], 'left', { id: 'eq1', side: 'before' }), null);
	});
});

describe('cursor-core: decidePopoverKey', () => {
	it('collapses full selection natively on 1st ArrowLeft/ArrowRight and exits on 2nd press at edge', () => {
		// 1st ArrowLeft with full selection 0..8 -> native collapse
		assert.deepEqual(
			decidePopoverKey({ key: 'ArrowLeft' }, { start: 0, end: 8 }, 'E = mc^2', 0, true),
			{ kind: 'native' }
		);
		// 2nd ArrowLeft at 0..0 -> exit before
		assert.deepEqual(
			decidePopoverKey({ key: 'ArrowLeft' }, { start: 0, end: 0 }, 'E = mc^2', 0, true),
			{ kind: 'exit', side: 'before', commit: true }
		);
		// 1st ArrowRight with full selection 0..8 -> native collapse
		assert.deepEqual(
			decidePopoverKey({ key: 'ArrowRight' }, { start: 0, end: 8 }, 'E = mc^2', 0, true),
			{ kind: 'native' }
		);
		// 2nd ArrowRight at 8..8 -> exit after
		assert.deepEqual(
			decidePopoverKey({ key: 'ArrowRight' }, { start: 8, end: 8 }, 'E = mc^2', 0, true),
			{ kind: 'exit', side: 'after', commit: true }
		);
	});

	it('exits right on Enter (no Shift) when valid, blocks Enter when invalid, and lets Shift+Enter insert newline', () => {
		assert.deepEqual(
			decidePopoverKey({ key: 'Enter' }, { start: 0, end: 8 }, 'E = mc^2', 0, true),
			{ kind: 'exit', side: 'after', commit: true }
		);
		assert.deepEqual(
			decidePopoverKey({ key: 'Enter' }, { start: 0, end: 3 }, '\\fr', 0, false),
			{ kind: 'noop' }
		);
		assert.deepEqual(
			decidePopoverKey({ key: 'Enter', shiftKey: true }, { start: 2, end: 2 }, 'a+b', 0, true),
			{ kind: 'native' }
		);
	});

	it('exits right on Escape and deletes on Backspace when empty', () => {
		assert.deepEqual(
			decidePopoverKey({ key: 'Escape' }, { start: 0, end: 4 }, 'x^2 ', 0, true),
			{ kind: 'exit', side: 'after', commit: true }
		);
		assert.deepEqual(
			decidePopoverKey({ key: 'Escape' }, { start: 0, end: 0 }, '   ', 0, true),
			{ kind: 'exit', side: 'after', commit: false }
		);
		assert.deepEqual(
			decidePopoverKey({ key: 'Backspace' }, { start: 0, end: 0 }, '', 0, true),
			{ kind: 'exit', side: 'delete', commit: true }
		);
	});

	it('routes ArrowDown/ArrowUp/Tab/Enter/Escape to autocomplete when suggestions are open', () => {
		assert.deepEqual(decidePopoverKey({ key: 'ArrowDown' }, { start: 2, end: 2 }, '\\f', 5, true), { kind: 'ac-move', delta: 1 });
		assert.deepEqual(decidePopoverKey({ key: 'ArrowUp' }, { start: 2, end: 2 }, '\\f', 5, true), { kind: 'ac-move', delta: -1 });
		assert.deepEqual(decidePopoverKey({ key: 'Tab' }, { start: 2, end: 2 }, '\\f', 5, true), { kind: 'ac-apply' });
		assert.deepEqual(decidePopoverKey({ key: 'Enter' }, { start: 2, end: 2 }, '\\f', 5, true), { kind: 'ac-apply' });
		assert.deepEqual(decidePopoverKey({ key: 'Escape' }, { start: 2, end: 2 }, '\\f', 5, true), { kind: 'ac-close' });
	});
});

describe('cursor-core: computeLandingPoint & needsNarrowCharStepBack (Thymer Ac(x) contract)', () => {
	const eq = {
		left: 646,
		right: 707,
		top: 375,
		bottom: 396,
		width: 61,
		height: 21,
		textMidY: 385,
		nextChar: { left: 707, right: 711.1, top: 375, bottom: 396, width: 4.1, height: 21 }
	};
	const lineRect = { left: 598, right: 1200, top: 375, bottom: 396, width: 602, height: 21 };

	it('places left landing point just inside eq.left (+0.5) so Ac(x) returns (eqSpan, 0, L)', () => {
		const pt = computeLandingPoint(eq, lineRect, 'before', 1400);
		assert.equal(pt.x, 646.5);
		assert.equal(pt.y, 385);
	});

	it('places right landing point just past eq.right (+0.5) so Ac(x) skips eqSpan', () => {
		const pt = computeLandingPoint(eq, lineRect, 'after', 1400);
		assert.equal(pt.x, 707.5);
		assert.equal(pt.y, 385);
	});

	it('steps back ONLY when destination caret actually overshot a narrow next char (never when already at eq.right)', () => {
		// Caret already landed at eq.right (707) -> MUST NOT step back (prevents S2.1 bug!)
		assert.equal(needsNarrowCharStepBack({ left: 707.0, top: 375, height: 20 }, eq, 'after'), false);
		// Caret overshot the 4.1px space to 711.1 -> MUST step back 1 char
		assert.equal(needsNarrowCharStepBack({ left: 711.1, top: 375, height: 20 }, eq, 'after'), true);
		// Next char is a wide letter ('B', width 10px) -> must NOT step back
		const wideNextEq = { ...eq, nextChar: { left: 707, right: 717, width: 10, top: 375, bottom: 396, height: 21 } };
		assert.equal(needsNarrowCharStepBack({ left: 717, top: 375, height: 20 }, wideNextEq, 'after'), false);
		// Never steps back on 'before' exit
		assert.equal(needsNarrowCharStepBack({ left: 711.1, top: 375, height: 20 }, eq, 'before'), false);
	});

	it('classifies right-click overshoot synchronously from Thymer Ac(x) half-charWidth rule', () => {
		// Space (4.1px at 16px font): 711.1 - (707.5 + 4.41) = -0.81 < -0.5 -> 'sure'
		assert.equal(classifyRightClickOvershoot(eq, 707.5, 16), 'sure');
		// Wide letter 'Z' (9.2px): 716.2 - (707.5 + 4.41) = +4.29 > 1.2 -> 'no'
		const wideEq = { ...eq, nextChar: { left: 707, right: 716.2, width: 9.2, top: 375, bottom: 396, height: 21 } };
		assert.equal(classifyRightClickOvershoot(wideEq, 707.5, 16), 'no');
		// End of line / adjacent equation (nextChar === null) -> 'no'
		assert.equal(classifyRightClickOvershoot({ ...eq, nextChar: null }, 707.5, 16), 'no');
	});

	it('enforces 420ms cooldown against Thymer double-click word selection', () => {
		assert.equal(canDispatchSyntheticClick(0, 500), true);
		assert.equal(canDispatchSyntheticClick(1000, 1100), false);
		assert.equal(canDispatchSyntheticClick(1000, 1420), true);
	});
});
