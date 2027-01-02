import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EQ_NEW_TOKEN, EQ_ANCHOR_CHAR } from '../src/constants.js';
import {
	makeEquationSegment, encodeEquationUrl, decodeEquationUrl,
	updateEquationLinkSegment, convertDollarTokensInSegments, flattenEquationSegments,
	insertEquationAtOffset, replaceEqLinksInPlain, isEquationSegment
} from '../src/segments.js';

describe('Equation link source titles', () => {
	it('stores readable LaTeX while keeping the existing link format', () => {
		const latex = String.raw`\sqrt[3]{x} + y^2`;
		const segment = makeEquationSegment(latex);
		assert.equal(segment.text.title, '$' + latex + '$');
		assert.equal(decodeEquationUrl(segment.text.link), latex);
		assert.equal(isEquationSegment(segment), true);
		assert.equal(replaceEqLinksInPlain(`[${segment.text.title}](${segment.text.link})`), '$$' + latex + '$$');
	});

	it('preserves the draft placeholder', () => {
		assert.equal(makeEquationSegment(EQ_NEW_TOKEN).text.title, EQ_ANCHOR_CHAR);
	});

	it('converts saved equations to plain Markdown text when the plugin is disabled', () => {
		const inline = makeEquationSegment('x^2');
		const block = makeEquationSegment('a + b\n= c');
		const source = [{ type: 'text', text: 'before ' }, inline, block, { type: 'text', text: ' after' }];
		const result = flattenEquationSegments(source);
		assert.equal(result.changed, true);
		assert.deepEqual(result.segments, [
			{ type: 'text', text: 'before ' },
			{ type: 'text', text: '$x^2$' },
			{ type: 'text', text: '$$a + b\n= c$$' },
			{ type: 'text', text: ' after' }
		]);
		assert.equal(flattenEquationSegments(result.segments).changed, false);
	});

	it('updates legacy titles when saving an edited equation', () => {
		const legacy = { type: 'linkobj', text: { link: encodeEquationUrl('x'), title: EQ_ANCHOR_CHAR } };
		const result = updateEquationLinkSegment([legacy, { type: 'text', text: ' after' }], 0, 'x^2', false, false);
		assert.deepEqual(result.segments, [makeEquationSegment('x^2'), { type: 'text', text: ' after' }]);
	});

	it('keeps equations atomic when calculating offsets despite longer titles', () => {
		const equation = makeEquationSegment('x^2 + y^2');
		const segments = [equation, { type: 'text', text: 'AB' }];
		const result = insertEquationAtOffset(segments, 2);
		assert.deepEqual(result, [equation, { type: 'text', text: 'A' }, makeEquationSegment(EQ_NEW_TOKEN), { type: 'text', text: 'B' }]);
	});

	it('converts Markdown into links with readable titles', () => {
		const result = convertDollarTokensInSegments([{ type: 'text', text: 'a $x^2$ b' }], null, true);
		assert.deepEqual(result.segments, [{ type: 'text', text: 'a ' }, makeEquationSegment('x^2'), { type: 'text', text: ' b' }]);
	});
});
