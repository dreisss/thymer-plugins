import test from 'node:test';
import assert from 'node:assert/strict';

import { parseVideoUrl, isUrlLike } from '../src/url-parser.js';
import { getThumbnailCandidates } from '../src/thumbnail.js';
import {
	normalizeAuthorKey,
	extractAuthorHandle,
	matchAuthorCandidate
} from '../src/author-matcher.js';
import { findProperty } from '../src/enricher.js';

test('parseVideoUrl normalizes YouTube formats to short youtu.be URL and strips tracking params', () => {
	const watch = parseVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&si=abc123&feature=share');
	assert.equal(watch.provider, 'youtube');
	assert.equal(watch.videoId, 'dQw4w9WgXcQ');
	assert.equal(watch.normalizedUrl, 'https://youtu.be/dQw4w9WgXcQ');
	assert.equal(watch.isShort, false);

	const shortLink = parseVideoUrl('https://youtu.be/l29oqG3iL1A?si=YwfYSx7QH_Zb3HKt');
	assert.equal(shortLink.provider, 'youtube');
	assert.equal(shortLink.videoId, 'l29oqG3iL1A');
	assert.equal(shortLink.normalizedUrl, 'https://youtu.be/l29oqG3iL1A');

	const shorts = parseVideoUrl('https://youtube.com/shorts/dQw4w9WgXcQ?feature=share');
	assert.equal(shorts.provider, 'youtube');
	assert.equal(shorts.isShort, true);
	assert.equal(shorts.normalizedUrl, 'https://youtu.be/dQw4w9WgXcQ');

	const bare = parseVideoUrl('youtu.be/dQw4w9WgXcQ');
	assert.equal(bare.provider, 'youtube');
	assert.equal(bare.normalizedUrl, 'https://youtu.be/dQw4w9WgXcQ');
});

test('parseVideoUrl handles Vimeo and generic URLs', () => {
	const vimeo = parseVideoUrl('https://vimeo.com/123456789?share=copy');
	assert.equal(vimeo.provider, 'vimeo');
	assert.equal(vimeo.videoId, '123456789');
	assert.equal(vimeo.normalizedUrl, 'https://vimeo.com/123456789');

	const generic = parseVideoUrl('https://example.com/video?id=10&utm_source=x&fbclid=y');
	assert.equal(generic.provider, 'generic');
	assert.equal(generic.normalizedUrl, 'https://example.com/video?id=10');

	assert.equal(parseVideoUrl('not a url'), null);
	assert.equal(isUrlLike('https://youtu.be/dQw4w9WgXcQ'), true);
	assert.equal(isUrlLike('My video title'), false);
});

test('getThumbnailCandidates orders YouTube resolutions from highest to lowest', () => {
	const candidates = getThumbnailCandidates(
		{ provider: 'youtube', videoId: 'dQw4w9WgXcQ' },
		{ thumbnailUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg' }
	);
	assert.deepEqual(candidates, [
		'https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
		'https://i.ytimg.com/vi/dQw4w9WgXcQ/sddefault.jpg',
		'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
		'https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg'
	]);
});

test('author matching works by normalized name, accent-insensitive, url, and handle', () => {
	assert.equal(normalizeAuthorKey('Café & Código'), 'cafe codigo');
	assert.equal(extractAuthorHandle('https://www.youtube.com/@Fireship'), '@Fireship');

	const humans = [
		{ guid: 'h1', name: 'Fireship', texts: ['https://www.youtube.com/@Fireship'] },
		{ guid: 'h2', name: 'Café & Código', texts: [] },
		{ guid: 'h3', name: 'Veritasium', texts: ['@veritasium'] }
	];

	assert.deepEqual(
		matchAuthorCandidate({ authorName: 'fireship' }, humans),
		{ guid: 'h1', name: 'Fireship' }
	);
	assert.deepEqual(
		matchAuthorCandidate({ authorName: 'Cafe e Codigo' }, humans),
		null
	);
	assert.deepEqual(
		matchAuthorCandidate({ authorName: 'Cafe & Codigo' }, humans),
		{ guid: 'h2', name: 'Café & Código' }
	);
	assert.deepEqual(
		matchAuthorCandidate({ authorName: 'Different Display', authorUrl: 'https://www.youtube.com/@veritasium' }, humans),
		{ guid: 'h3', name: 'Veritasium' }
	);
});

test('findProperty falls back to case-insensitive property lookup', () => {
	const fakeLink = { name: 'link', text: () => 'https://youtu.be/dQw4w9WgXcQ' };
	const record = {
		prop: () => null,
		getAllProperties: () => [fakeLink]
	};
	assert.equal(findProperty(record, 'Link'), fakeLink);
	assert.equal(findProperty(record, 'Missing'), null);
});
