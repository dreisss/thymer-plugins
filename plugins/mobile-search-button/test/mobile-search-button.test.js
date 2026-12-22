import test from 'node:test';
import assert from 'node:assert/strict';

import {
	findMobilePlusButton,
	computeSearchButtonStyle,
	triggerThymerSearch,
	SEARCH_OVERLAY_SELECTOR,
	isSearchOverlayMutation,
	isMobileSidebarOpen
} from '../src/helpers.js';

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

test('triggerThymerSearch clicks native search button when present and skips self', () => {
	let clicked = false;
	const fakeDoc = {
		querySelectorAll: (sel) => (sel === 'button[aria-label*="Search" i]'
			? [{ id: 'tmsb-search-fab', click: () => { throw new Error('should skip self'); } }, { id: 'nat', click: () => { clicked = true; } }]
			: [])
	};
	assert.equal(triggerThymerSearch(fakeDoc, {}), true);
	assert.equal(clicked, true);
});

test('triggerThymerSearch falls back to Ctrl+P / Cmd+P when no native search button is visible', () => {
	let dispatched = null;
	const prevKeyboardEvent = globalThis.KeyboardEvent;
	globalThis.KeyboardEvent = class FakeKeyboardEvent {
		constructor(type, init) {
			this.type = type;
			Object.assign(this, init);
		}
	};
	try {
		const fakeDoc = {
			querySelectorAll: () => [],
			body: {
				dispatchEvent: (ev) => { dispatched = ev; }
			}
		};
		assert.equal(triggerThymerSearch(fakeDoc, { navigator: { platform: 'Linux' } }), true);
		assert.equal(dispatched?.key, 'p');
		assert.equal(dispatched?.ctrlKey, true);
		assert.equal(dispatched?.metaKey, false);
	} finally {
		globalThis.KeyboardEvent = prevKeyboardEvent;
	}
});

test('computeSearchButtonStyle aligns exact geometry and mirrors visual style of + FAB', () => {
	const fakePlus = {
		getBoundingClientRect: () => ({ left: 318, top: 740, right: 374, bottom: 796, width: 56, height: 56 }),
		querySelector: () => null
	};
	const fakeWin = {
		getComputedStyle: () => ({
			borderRadius: '16px',
			backgroundColor: 'rgb(22, 24, 29)',
			backgroundImage: 'none',
			borderTopWidth: '1px',
			borderTopStyle: 'solid',
			borderTopColor: 'rgb(112, 130, 165)',
			color: 'rgb(220, 232, 255)',
			boxShadow: 'none',
			backdropFilter: 'none'
		})
	};

	const res = computeSearchButtonStyle(fakePlus, fakeWin);
	assert.equal(res.width, 56);
	assert.equal(res.height, 56);
	assert.equal(res.left, 318);
	assert.equal(res.top, 672);
	assert.equal(res.visual.borderRadius, '16px');
	assert.equal(res.visual.backgroundColor, 'rgb(22, 24, 29)');
	assert.equal(res.visual.border, '1px solid rgb(112, 130, 165)');
	assert.equal(res.visual.color, 'rgb(220, 232, 255)');
});

test('removing the native search dialog requests a visibility refresh', () => {
	const dialog = { nodeType: 1, matches: (selector) => selector.includes('.cmdpal--dialog') };
	const mutation = { addedNodes: [], removedNodes: [dialog] };
	assert.ok(SEARCH_OVERLAY_SELECTOR.includes('.cmdpal--dialog'));
	assert.equal(isSearchOverlayMutation(mutation, true), true);
});

test('mobile sidebar state follows the accessible menu toggle', () => {
	let expanded = true;
	const control = {
		getAttribute: (name) => name === 'aria-label' ? 'Open navigation menu' : (name === 'aria-controls' ? 'mobile-sidebar' : null)
	};
	const doc = {
		body: { classList: [] },
		querySelectorAll: (selector) => selector === '[aria-expanded="true"]' && expanded ? [control] : []
	};
	assert.equal(isMobileSidebarOpen(doc), true);
	expanded = false;
	assert.equal(isMobileSidebarOpen(doc), false);
});
