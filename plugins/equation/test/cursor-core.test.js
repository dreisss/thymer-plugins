import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
	computeRightExitPoint,
	resolveDirectionalEntry,
	decidePopoverKey
} from '../src/cursor-core.js';

describe('cursor-core: computeRightExitPoint', () => {
	const equation = { left: 100, right: 160, top: 20, bottom: 40 };

	it('keeps the caret at the equation edge before following whitespace', () => {
		assert.deepEqual(computeRightExitPoint(equation, { left: 160, right: 164, top: 20, bottom: 40, height: 20 }), { x: 160.25, y: 30 });
	});

	it('keeps the caret at the same edge before an adjacent character', () => {
		assert.deepEqual(computeRightExitPoint(equation, { left: 160, right: 169, top: 20, bottom: 40, height: 20 }), { x: 160.25, y: 30 });
	});

});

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
