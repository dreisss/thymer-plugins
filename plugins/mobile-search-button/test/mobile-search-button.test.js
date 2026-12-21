import test from 'node:test';
import assert from 'node:assert/strict';

import { findMobilePlusButton, triggerThymerSearch } from '../src/helpers.js';

test('findMobilePlusButton locates bottom-right floating + button', () => {
	const fakePlus = {
		id: '',
		textContent: '+',
		getBoundingClientRect: () => ({ left: 320, top: 720, right: 376, bottom: 776, width: 56, height: 56 }),
		querySelector: () => null,
		getAttribute: () => 'Add'
	};
	const fakeTopBtn = {
		id: '',
		textContent: '+',
		getBoundingClientRect: () => ({ left: 10, top: 10, right: 50, bottom: 50, width: 40, height: 40 }),
		querySelector: () => null,
		getAttribute: () => 'Add'
	};
	const fakeDoc = {
		querySelectorAll: () => [fakeTopBtn, fakePlus]
	};
	const fakeWin = {
		innerWidth: 390,
		innerHeight: 844,
		getComputedStyle: () => ({ display: 'flex', visibility: 'visible', opacity: '1', position: 'fixed' })
	};

	assert.equal(findMobilePlusButton(fakeDoc, fakeWin), fakePlus);
});

test('triggerThymerSearch clicks native search button when present', () => {
	let clicked = false;
	const fakeDoc = {
		querySelector: (sel) => (sel === 'button[aria-label*="Search" i]' ? { id: 'nat', click: () => { clicked = true; } } : null)
	};
	assert.equal(triggerThymerSearch(fakeDoc, {}), true);
	assert.equal(clicked, true);
});
