/**
 * Thymer-native interactive pickers & icon buttons:
 * - renderIconHtml / setIconContent (supports both Tabler `ti-*` icons and custom emojis)
 * - createIconButton (compact icon-only or icon+label action button)
 * - createSelect (themed popover dropdown matching Thymer's `[Choice ↕]` control)
 * - createColorPicker (themed square swatch + circular palette popover)
 * - createIconPicker (themed `[icon ↕]` button + searchable Thymer-native Tabler icon popover)
 */

import { escapeHtml } from './components.js';

const TABLER_ICON_RE = /^ti-[a-z0-9-]+$/i;

export const NEUTRAL_DEFAULT_ICON = 'ti-circle';

export const DEFAULT_ENUM_COLORS = [
	'red',
	'orange',
	'yellow',
	'green',
	'cyan',
	'blue',
	'purple',
	'pink'
];

/**
 * Comprehensive alphabetical catalog of Tabler icons shipped natively by Thymer.
 */
export const CURATED_ICONS = [
	{ value: 'ti-activity', label: 'Activity', keywords: 'pulse health heart' },
	{ value: 'ti-adjustments', label: 'Adjustments / Settings', keywords: 'config options' },
	{ value: 'ti-alarm', label: 'Alarm', keywords: 'wake clock morning time' },
	{ value: 'ti-alert-triangle', label: 'Alert', keywords: 'warning important' },
	{ value: 'ti-ambulance', label: 'Ambulance', keywords: 'emergency medical' },
	{ value: 'ti-anchor', label: 'Anchor', keywords: 'stable habit' },
	{ value: 'ti-apple', label: 'Apple / Fruit / Health', keywords: 'food nutrition diet' },
	{ value: 'ti-archive', label: 'Archive', keywords: 'box store' },
	{ value: 'ti-article', label: 'Article', keywords: 'read news blog' },
	{ value: 'ti-atom', label: 'Atom', keywords: 'science physics' },
	{ value: 'ti-backpack', label: 'Backpack', keywords: 'school travel bag' },
	{ value: 'ti-badge', label: 'Badge / ID', keywords: 'award' },
	{ value: 'ti-ban', label: 'Ban / Quit / Avoid', keywords: 'stop no limit quit' },
	{ value: 'ti-building-bank', label: 'Bank / Finance', keywords: 'money' },
	{ value: 'ti-chart-bar', label: 'Bar chart', keywords: 'stats analytics' },
	{ value: 'ti-barbell', label: 'Barbell / Weight', keywords: 'gym workout exercise fitness' },
	{ value: 'ti-basket', label: 'Basket', keywords: 'groceries shop' },
	{ value: 'ti-ball-basketball', label: 'Basketball', keywords: 'sport game' },
	{ value: 'ti-bath', label: 'Bath', keywords: 'shower relax hygiene' },
	{ value: 'ti-battery', label: 'Battery', keywords: 'energy charge' },
	{ value: 'ti-beach', label: 'Beach / Vacation', keywords: 'holiday rest' },
	{ value: 'ti-bed', label: 'Bed', keywords: 'sleep rest night nap' },
	{ value: 'ti-beer', label: 'Beer', keywords: 'drink alcohol social' },
	{ value: 'ti-bell', label: 'Bell', keywords: 'reminder notification' },
	{ value: 'ti-bike', label: 'Bicycle', keywords: 'cycling exercise ride sport' },
	{ value: 'ti-bluetooth', label: 'Bluetooth', keywords: 'wireless tech' },
	{ value: 'ti-book', label: 'Book', keywords: 'read reading pages' },
	{ value: 'ti-bookmark', label: 'Bookmark', keywords: 'save read' },
	{ value: 'ti-books', label: 'Books', keywords: 'study library reading' },
	{ value: 'ti-bottle', label: 'Bottle / Water', keywords: 'drink hydrate' },
	{ value: 'ti-soup', label: 'Bowl / Soup / Food', keywords: 'meal eat dinner' },
	{ value: 'ti-box', label: 'Box', keywords: 'package organize' },
	{ value: 'ti-brain', label: 'Brain / Mental', keywords: 'mind focus think meditation' },
	{ value: 'ti-briefcase', label: 'Briefcase / Work', keywords: 'job office career work' },
	{ value: 'ti-broom', label: 'Broom / Cleaning', keywords: 'clean sweep chores' },
	{ value: 'ti-brush', label: 'Brush', keywords: 'art paint clean' },
	{ value: 'ti-bug', label: 'Bug', keywords: 'code debug fix' },
	{ value: 'ti-bus', label: 'Bus / Transit', keywords: 'commute transport' },
	{ value: 'ti-building', label: 'Business / Building', keywords: 'office work' },
	{ value: 'ti-cake', label: 'Cake / Birthday', keywords: 'celebration sweet' },
	{ value: 'ti-calculator', label: 'Calculator', keywords: 'math budget finance' },
	{ value: 'ti-calendar', label: 'Calendar', keywords: 'schedule plan date' },
	{ value: 'ti-calendar-event', label: 'Calendar event', keywords: 'meeting appointment' },
	{ value: 'ti-camera', label: 'Camera', keywords: 'photo memory' },
	{ value: 'ti-car', label: 'Car', keywords: 'drive commute' },
	{ value: 'ti-carrot', label: 'Carrot / Vegetable', keywords: 'healthy food diet' },
	{ value: 'ti-cash', label: 'Cash', keywords: 'money finance' },
	{ value: 'ti-cat', label: 'Cat', keywords: 'pet animal' },
	{ value: 'ti-certificate', label: 'Certificate', keywords: 'course diploma' },
	{ value: 'ti-chalkboard', label: 'Chalkboard', keywords: 'teach study class' },
	{ value: 'ti-chart-line', label: 'Chart line', keywords: 'progress trend' },
	{ value: 'ti-chart-pie', label: 'Chart pie', keywords: 'stats breakdown' },
	{ value: 'ti-check', label: 'Check', keywords: 'done complete' },
	{ value: 'ti-checkbox', label: 'Checklist / To-do', keywords: 'tasks habit list checkbox' },
	{ value: 'ti-circle', label: 'Circle (Neutral)', keywords: 'default dot neutral' },
	{ value: 'ti-clipboard', label: 'Clipboard', keywords: 'notes log' },
	{ value: 'ti-clipboard-check', label: 'Clipboard check', keywords: 'review audit done' },
	{ value: 'ti-clock', label: 'Clock', keywords: 'time period schedule' },
	{ value: 'ti-cloud', label: 'Cloud', keywords: 'weather sync' },
	{ value: 'ti-code', label: 'Code', keywords: 'programming dev' },
	{ value: 'ti-coffee', label: 'Coffee', keywords: 'morning breakfast cafe' },
	{ value: 'ti-coin', label: 'Coin', keywords: 'save money' },
	{ value: 'ti-compass', label: 'Compass', keywords: 'direction goal explore' },
	{ value: 'ti-confetti', label: 'Confetti / Party', keywords: 'celebrate fun' },
	{ value: 'ti-credit-card', label: 'Credit card', keywords: 'spend finance' },
	{ value: 'ti-crown', label: 'Crown', keywords: 'top win goal' },
	{ value: 'ti-cup', label: 'Cup / Tea', keywords: 'drink tea coffee' },
	{ value: 'ti-dashboard', label: 'Dashboard', keywords: 'overview metrics' },
	{ value: 'ti-database', label: 'Database', keywords: 'data storage' },
	{ value: 'ti-devices', label: 'Devices', keywords: 'screen tech' },
	{ value: 'ti-diamond', label: 'Diamond', keywords: 'value gem' },
	{ value: 'ti-dice', label: 'Dice', keywords: 'game board fun' },
	{ value: 'ti-message-circle', label: 'Discussion / Comment', keywords: 'chat talk' },
	{ value: 'ti-dna', label: 'DNA', keywords: 'biology health' },
	{ value: 'ti-stethoscope', label: 'Doctor / Medical', keywords: 'health checkup' },
	{ value: 'ti-file-text', label: 'Document', keywords: 'write note page' },
	{ value: 'ti-dog', label: 'Dog', keywords: 'pet walk animal' },
	{ value: 'ti-currency-dollar', label: 'Dollar', keywords: 'money finance' },
	{ value: 'ti-glass', label: 'Drink / Beverage', keywords: 'water hydrate' },
	{ value: 'ti-droplet', label: 'Droplet', keywords: 'water hydration drink' },
	{ value: 'ti-bolt', label: 'Energy / Bolt / Fuel', keywords: 'focus power' },
	{ value: 'ti-currency-euro', label: 'Euro', keywords: 'money finance' },
	{ value: 'ti-eye', label: 'Eye', keywords: 'focus watch review' },
	{ value: 'ti-feather', label: 'Feather', keywords: 'write light calm' },
	{ value: 'ti-files', label: 'Files', keywords: 'docs organize' },
	{ value: 'ti-first-aid-kit', label: 'First Aid', keywords: 'health medicine' },
	{ value: 'ti-fish', label: 'Fish', keywords: 'food omega diet' },
	{ value: 'ti-flag', label: 'Flag / Milestone', keywords: 'goal target' },
	{ value: 'ti-flame', label: 'Flame / Streak', keywords: 'fire habit energy' },
	{ value: 'ti-flower', label: 'Flower', keywords: 'nature garden calm' },
	{ value: 'ti-folder', label: 'Folder', keywords: 'group category' },
	{ value: 'ti-ball-football', label: 'Football', keywords: 'soccer sport exercise' },
	{ value: 'ti-users', label: 'Friends / Social', keywords: 'people family' },
	{ value: 'ti-device-gamepad-2', label: 'Gaming', keywords: 'games play fun' },
	{ value: 'ti-gift', label: 'Gift', keywords: 'present reward birthday' },
	{ value: 'ti-git-branch', label: 'Git / Branch', keywords: 'code dev' },
	{ value: 'ti-headphones', label: 'Headphones', keywords: 'music podcast audio' },
	{ value: 'ti-heart', label: 'Heart', keywords: 'health care love wellness' },
	{ value: 'ti-heartbeat', label: 'Heartbeat', keywords: 'cardio pulse health' },
	{ value: 'ti-help', label: 'Help', keywords: 'question' },
	{ value: 'ti-hexagon', label: 'Hexagon', keywords: 'shape neutral' },
	{ value: 'ti-home', label: 'Home', keywords: 'house chores family' },
	{ value: 'ti-hourglass', label: 'Hourglass / Time', keywords: 'focus timer' },
	{ value: 'ti-ice-cream', label: 'Ice cream', keywords: 'treat dessert' },
	{ value: 'ti-infinity', label: 'Infinity', keywords: 'continuous loop' },
	{ value: 'ti-tools-kitchen-2', label: 'Knife / Fork / Meals', keywords: 'lunch dinner cook eat' },
	{ value: 'ti-lamp', label: 'Lamp', keywords: 'desk study evening' },
	{ value: 'ti-device-laptop', label: 'Laptop', keywords: 'work computer code' },
	{ value: 'ti-leaf', label: 'Leaf', keywords: 'nature outdoor calm' },
	{ value: 'ti-bulb', label: 'Lightbulb', keywords: 'idea creative' },
	{ value: 'ti-link', label: 'Link / URL', keywords: 'web connect' },
	{ value: 'ti-list', label: 'List', keywords: 'items tasks' },
	{ value: 'ti-location', label: 'Location', keywords: 'place travel' },
	{ value: 'ti-lock', label: 'Lock / Privacy', keywords: 'security secret' },
	{ value: 'ti-luggage', label: 'Luggage', keywords: 'trip travel' },
	{ value: 'ti-lungs', label: 'Lungs', keywords: 'breathing meditation cardio' },
	{ value: 'ti-mail', label: 'Mail', keywords: 'email inbox' },
	{ value: 'ti-map', label: 'Map', keywords: 'explore travel' },
	{ value: 'ti-math', label: 'Math', keywords: 'study numbers' },
	{ value: 'ti-award', label: 'Medal / Achievement', keywords: 'reward win' },
	{ value: 'ti-microphone', label: 'Microphone', keywords: 'voice audio record' },
	{ value: 'ti-device-mobile', label: 'Mobile / Phone', keywords: 'screen time phone app' },
	{ value: 'ti-mood-smile', label: 'Mood', keywords: 'happy feeling' },
	{ value: 'ti-moon', label: 'Moon / Night', keywords: 'evening sleep' },
	{ value: 'ti-mountain', label: 'Mountain / Hike', keywords: 'outdoor nature climb' },
	{ value: 'ti-mug', label: 'Mug / Coffee', keywords: 'tea drink morning' },
	{ value: 'ti-music', label: 'Music', keywords: 'song instrument play' },
	{ value: 'ti-notebook', label: 'Notebook / Journal', keywords: 'diary write bujo' },
	{ value: 'ti-notes', label: 'Notes', keywords: 'write memo' },
	{ value: 'ti-package', label: 'Package', keywords: 'delivery box' },
	{ value: 'ti-palette', label: 'Palette / Art', keywords: 'creative draw design' },
	{ value: 'ti-paperclip', label: 'Paperclip', keywords: 'attachment' },
	{ value: 'ti-paw', label: 'Paw', keywords: 'pet animal' },
	{ value: 'ti-pencil', label: 'Pencil', keywords: 'write edit draw' },
	{ value: 'ti-phone', label: 'Phone call', keywords: 'call family friends' },
	{ value: 'ti-pig-money', label: 'Piggy Bank / Savings', keywords: 'save money finance' },
	{ value: 'ti-pill', label: 'Pill / Vitamins', keywords: 'medicine supplement health' },
	{ value: 'ti-pin', label: 'Pin', keywords: 'important save' },
	{ value: 'ti-pizza', label: 'Pizza', keywords: 'food meal' },
	{ value: 'ti-plane', label: 'Plane', keywords: 'flight travel' },
	{ value: 'ti-plant', label: 'Plant / Garden', keywords: 'water grow nature' },
	{ value: 'ti-player-play', label: 'Play / Media', keywords: 'video movie watch' },
	{ value: 'ti-plug', label: 'Plug / Power', keywords: 'disconnect recharge' },
	{ value: 'ti-presentation', label: 'Presentation', keywords: 'meeting slides work' },
	{ value: 'ti-puzzle', label: 'Puzzle', keywords: 'problem hobby' },
	{ value: 'ti-refresh', label: 'Refresh / Repeat', keywords: 'repeat loop cycle habit recurring sync' },
	{ value: 'ti-robot', label: 'Robot', keywords: 'ai tech automation' },
	{ value: 'ti-rocket', label: 'Rocket', keywords: 'launch productivity' },
	{ value: 'ti-ruler', label: 'Ruler', keywords: 'measure track' },
	{ value: 'ti-run', label: 'Running', keywords: 'jog cardio exercise' },
	{ value: 'ti-salad', label: 'Salad / Food', keywords: 'healthy diet greens' },
	{ value: 'ti-scale', label: 'Scale', keywords: 'weight balance' },
	{ value: 'ti-school', label: 'School / Education', keywords: 'study class learn' },
	{ value: 'ti-search', label: 'Search', keywords: 'research find' },
	{ value: 'ti-settings', label: 'Settings / Gear', keywords: 'config preferences' },
	{ value: 'ti-shopping-bag', label: 'Shopping Bag', keywords: 'buy store' },
	{ value: 'ti-shopping-cart', label: 'Shopping Cart', keywords: 'groceries buy' },
	{ value: 'ti-sparkles', label: 'Sparkles / Memory', keywords: 'highlight special' },
	{ value: 'ti-stack', label: 'Stack', keywords: 'layers organize' },
	{ value: 'ti-star', label: 'Star', keywords: 'favorite goal' },
	{ value: 'ti-stopwatch', label: 'Stopwatch / Timer', keywords: 'time focus workout' },
	{ value: 'ti-sun', label: 'Sun / Day', keywords: 'morning afternoon daytime' },
	{ value: 'ti-sunrise', label: 'Sunrise', keywords: 'early morning' },
	{ value: 'ti-sunset', label: 'Sunset', keywords: 'evening dusk' },
	{ value: 'ti-swimming', label: 'Swimming', keywords: 'pool sport exercise' },
	{ value: 'ti-table', label: 'Table', keywords: 'tracker data' },
	{ value: 'ti-tag', label: 'Tag', keywords: 'label category' },
	{ value: 'ti-target', label: 'Target / Goals', keywords: 'aim focus' },
	{ value: 'ti-users-group', label: 'Team / Group', keywords: 'collaboration people' },
	{ value: 'ti-tent', label: 'Tent / Camping', keywords: 'outdoor nature' },
	{ value: 'ti-terminal', label: 'Terminal / CLI', keywords: 'code dev shell' },
	{ value: 'ti-letter-t', label: 'Text', keywords: 'note write' },
	{ value: 'ti-ticket', label: 'Ticket', keywords: 'event movie' },
	{ value: 'ti-tools', label: 'Tools / Project', keywords: 'build fix diy' },
	{ value: 'ti-train', label: 'Train', keywords: 'commute travel' },
	{ value: 'ti-trash', label: 'Trash / Delete', keywords: 'bin garbage chores lixeira remove' },
	{ value: 'ti-tree', label: 'Tree / Park', keywords: 'nature walk' },
	{ value: 'ti-trending-up', label: 'Trending / Growth', keywords: 'progress habit' },
	{ value: 'ti-trophy', label: 'Trophy', keywords: 'win achievement goal' },
	{ value: 'ti-device-tv', label: 'TV / TV Shows', keywords: 'watch series movie' },
	{ value: 'ti-umbrella', label: 'Umbrella / Rainy Day', keywords: 'weather' },
	{ value: 'ti-user', label: 'User / Person', keywords: 'self personal' },
	{ value: 'ti-video', label: 'Video', keywords: 'watch record' },
	{ value: 'ti-walk', label: 'Walking', keywords: 'steps outdoor exercise' },
	{ value: 'ti-wallet', label: 'Wallet', keywords: 'finance budget' },
	{ value: 'ti-wand', label: 'Wand / Magic / AI', keywords: 'creative ai' },
	{ value: 'ti-wifi', label: 'WiFi / Internet', keywords: 'online network' },
	{ value: 'ti-world', label: 'World / Earth', keywords: 'language travel' },
	{ value: 'ti-writing', label: 'Writing / Blog', keywords: 'journal essay' },
	{ value: 'ti-yoga', label: 'Yoga / Meditation', keywords: 'stretching mobility calm' }
];

let activePopoverCleanup = null;
let activePopoverTrigger = null;

export function hasActivePopover() {
	return typeof activePopoverCleanup === 'function';
}

export function closeActivePopover({ restoreFocus = false } = {}) {
	if (typeof activePopoverCleanup === 'function') {
		const trigger = activePopoverTrigger;
		const cleanup = activePopoverCleanup;
		activePopoverCleanup = null;
		activePopoverTrigger = null;
		cleanup();
		if (restoreFocus && trigger && typeof trigger.focus === 'function') {
			trigger.focus();
		}
	}
}

let cachedAvailableIcons = null;

/**
 * Scan loaded same-origin stylesheets once for `.ti-<name>::before` rules so icon pickers
 * only show Tabler icons that actually exist in Thymer's bundled icon font.
 * Returns `null` if stylesheets are unavailable or cross-origin (falls back to full list).
 * @returns {Set<string>|null}
 */
export function getAvailableTablerIcons() {
	if (cachedAvailableIcons !== null) return cachedAvailableIcons;
	if (typeof document === 'undefined' || !document.styleSheets) return null;

	const found = new Set();
	const tiRuleRe = /\.ti-([a-z0-9-]+)(?:::?before)/gi;

	const scanRules = (rules) => {
		if (!rules) return;
		for (let i = 0; i < rules.length; i++) {
			const rule = rules[i];
			if (rule.selectorText) {
				tiRuleRe.lastIndex = 0;
				let m;
				while ((m = tiRuleRe.exec(rule.selectorText)) !== null) {
					found.add(`ti-${m[1].toLowerCase()}`);
				}
			} else if (rule.cssRules) {
				scanRules(rule.cssRules);
			}
		}
	};

	for (let i = 0; i < document.styleSheets.length; i++) {
		try {
			scanRules(document.styleSheets[i].cssRules);
		} catch {
			// Cross-origin stylesheet — skip safely
		}
	}

	cachedAvailableIcons = found.size >= 20 ? found : null;
	return cachedAvailableIcons;
}

export function isTablerIcon(icon) {
	return typeof icon === 'string' && TABLER_ICON_RE.test(icon.trim());
}

export function isAvailableTablerIcon(icon) {
	if (!isTablerIcon(icon)) return false;
	const avail = getAvailableTablerIcons();
	return avail ? avail.has(icon.trim().toLowerCase()) : true;
}

export function getSelectableIcons() {
	const avail = getAvailableTablerIcons();
	if (!avail) return CURATED_ICONS;
	const filtered = CURATED_ICONS.filter((item) => avail.has(item.value.toLowerCase()));
	return filtered.length > 0 ? filtered : CURATED_ICONS;
}

/**
 * Return true only for a valid Tabler class (`ti-*`) or a single emoji/non-ASCII symbol,
 * preventing plain text search queries (like "repea") from being used as an icon.
 * @param {string} raw
 * @returns {boolean}
 */
export function isCustomIconToken(raw) {
	const s = String(raw || '').trim();
	if (!s) return false;
	if (isTablerIcon(s)) return isAvailableTablerIcon(s);
	return [...s].length <= 2 && /[^\x00-\x7F]/.test(s);
}

/**
 * Render either a Tabler `<i class="ti ...">` or escaped text/emoji.
 * Always falls back to the neutral default icon when empty or unavailable in Thymer's font.
 * @param {string} icon
 * @param {string} [fallback]
 * @returns {string}
 */
export function renderIconHtml(icon, fallback = NEUTRAL_DEFAULT_ICON) {
	const clean = String(icon || '').trim() || fallback;
	if (isTablerIcon(clean)) {
		const resolved = isAvailableTablerIcon(clean) ? clean : fallback;
		return `<i class="ti ${escapeHtml(resolved)}" aria-hidden="true"></i>`;
	}
	return escapeHtml(clean);
}

/**
 * Populate an element with a Tabler icon or emoji safely.
 * @param {HTMLElement} el
 * @param {string} icon
 * @param {string} [fallback]
 */
export function setIconContent(el, icon, fallback = NEUTRAL_DEFAULT_ICON) {
	el.innerHTML = renderIconHtml(icon, fallback);
}

function isCoarsePointer() {
	try {
		return Boolean(window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth <= 640);
	} catch {
		return false;
	}
}

/**
 * Position a fixed popover relative to a trigger element with viewport clamping.
 */
function positionPopover(popover, triggerEl, minWidth = 0) {
	const rect = triggerEl.getBoundingClientRect();
	const vv = typeof window !== 'undefined' ? window.visualViewport : null;
	const vpTop = vv ? vv.offsetTop : 0;
	const vpLeft = vv ? vv.offsetLeft : 0;
	const vw = vv ? vv.width : (typeof window !== 'undefined' ? window.innerWidth : 1024);
	const vh = vv ? vv.height : (typeof window !== 'undefined' ? window.innerHeight : 768);

	if (minWidth > 0) {
		popover.style.minWidth = `${Math.min(Math.max(minWidth, Math.round(rect.width)), vw - 24)}px`;
	}
	popover.style.maxWidth = `${Math.max(180, vw - 24)}px`;
	popover.style.maxHeight = `${Math.max(180, vh - 24)}px`;

	popover.style.left = `${Math.round(rect.left)}px`;
	popover.style.top = `${Math.round(rect.bottom + 4)}px`;

	const popRect = popover.getBoundingClientRect();
	let left = rect.left;
	let top = rect.bottom + 4;

	if (left + popRect.width > vpLeft + vw - 12) {
		left = Math.max(vpLeft + 12, rect.right - popRect.width);
	}
	if (top + popRect.height > vpTop + vh - 12) {
		if (rect.top - popRect.height - 4 >= vpTop + 12) {
			top = rect.top - popRect.height - 4;
		} else {
			top = Math.max(vpTop + 12, vpTop + vh - popRect.height - 12);
		}
	}

	popover.style.left = `${Math.round(Math.max(vpLeft + 12, left))}px`;
	popover.style.top = `${Math.round(Math.max(vpTop + 12, top))}px`;
}

/**
 * Mount a floating popover with automatic outside-click & Escape dismissal.
 */
export function mountPopover(popover, triggerEl, {
	minWidth = 0,
	onClose = null,
	onKeyDown: customKeyDown = null,
	closeOnScroll = false
} = {}) {
	closeActivePopover();
	document.body.appendChild(popover);
	positionPopover(popover, triggerEl, minWidth);

	let lastWidth = typeof window !== 'undefined' ? window.innerWidth : 0;

	const onPointerDown = (ev) => {
		if (popover.contains(ev.target) || triggerEl.contains(ev.target)) return;
		closeActivePopover();
	};
	const onKeyDown = (ev) => {
		if (typeof customKeyDown === 'function') {
			const handled = customKeyDown(ev);
			if (handled) return;
		}
		if (ev.key === 'Escape') {
			ev.preventDefault();
			ev.stopPropagation();
			closeActivePopover({ restoreFocus: true });
		}
	};
	const onScroll = (ev) => {
		if (popover.contains(ev.target)) return;
		closeActivePopover();
	};

	// On mobile, opening the virtual keyboard fires window.resize (height-only change).
	// Reposition instead of closing unless viewport width actually changed.
	const onResize = () => {
		const curWidth = typeof window !== 'undefined' ? window.innerWidth : lastWidth;
		if (Math.abs(curWidth - lastWidth) > 2) {
			closeActivePopover();
			return;
		}
		if (popover.isConnected && triggerEl.isConnected) {
			positionPopover(popover, triggerEl, minWidth);
		}
	};

	const onViewportChange = () => {
		if (popover.isConnected && triggerEl.isConnected) {
			positionPopover(popover, triggerEl, minWidth);
		}
	};

	const timerId = setTimeout(() => {
		document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
		document.addEventListener('keydown', onKeyDown, true);
		if (typeof window !== 'undefined') {
			if (closeOnScroll) window.addEventListener('scroll', onScroll, { capture: true, passive: true });
			window.addEventListener('resize', onResize, { passive: true });
			window.visualViewport?.addEventListener('resize', onViewportChange, { passive: true });
			window.visualViewport?.addEventListener('scroll', onViewportChange, { passive: true });
		}
	}, 0);

	activePopoverTrigger = triggerEl;
	activePopoverCleanup = () => {
		clearTimeout(timerId);
		document.removeEventListener('pointerdown', onPointerDown, true);
		document.removeEventListener('keydown', onKeyDown, true);
		if (typeof window !== 'undefined') {
			if (closeOnScroll) window.removeEventListener('scroll', onScroll, true);
			window.removeEventListener('resize', onResize);
			window.visualViewport?.removeEventListener('resize', onViewportChange);
			window.visualViewport?.removeEventListener('scroll', onViewportChange);
		}
		popover.remove();
		if (typeof onClose === 'function') onClose();
	};
}

/**
 * Create a compact icon button (icon-only or icon + short label).
 * @param {{
 *   icon?: string,
 *   iconHtml?: string,
 *   label?: string,
 *   variant?: 'default'|'primary'|'ghost'|'danger',
 *   title?: string,
 *   disabled?: boolean,
 *   onClick?: (ev: MouseEvent) => void
 * }} opts
 * @returns {HTMLButtonElement}
 */
export function createIconButton({ icon = '', iconHtml = '', label = '', variant = 'ghost', title = '', disabled = false, onClick }) {
	const btn = document.createElement('button');
	btn.type = 'button';
	const variantCls = variant === 'primary'
		? ' tui-btn-primary'
		: variant === 'ghost'
			? ' tui-btn-ghost'
			: variant === 'danger'
				? ' tui-btn-danger'
				: '';
	btn.className = `tui-btn tui-icon-btn${label ? ' tui-icon-btn-labeled' : ''}${variantCls}`;
	const glyph = iconHtml || renderIconHtml(icon);
	btn.innerHTML = `${glyph}${label ? `<span>${escapeHtml(label)}</span>` : ''}`;
	if (title) {
		btn.title = title;
		btn.setAttribute('aria-label', title);
	}
	if (disabled) btn.disabled = true;
	if (typeof onClick === 'function') btn.addEventListener('click', onClick);
	return btn;
}

/**
 * Create a Thymer-native custom dropdown select (`[Label ↕]`).
 * @param {{
 *   value: string,
 *   options: Array<{value: string, label: string, icon?: string}>,
 *   onChange?: (nextValue: string) => void,
 *   disabled?: boolean,
 *   title?: string,
 *   minWidth?: number
 * }} opts
 * @returns {{el: HTMLButtonElement, getValue: () => string, setValue: (v: string) => void}}
 */
export function createSelect({ value, options = [], onChange, onCreateOption = null, disabled = false, title = '', header = '', minWidth = 160 }) {
	let current = value;

	const trigger = document.createElement('button');
	trigger.type = 'button';
	trigger.className = 'tui-select-btn';
	if (disabled) trigger.disabled = true;
	if (title) trigger.title = title;

	const contentSpan = document.createElement('span');
	contentSpan.className = 'tui-select-btn-label';

	const chevron = document.createElement('i');
	chevron.className = 'ti ti-selector tui-select-chevron';
	chevron.setAttribute('aria-hidden', 'true');

	trigger.append(contentSpan, chevron);

	const renderTrigger = () => {
		const found = options.find((o) => o.value === current) || (current == null ? options[0] : null);
		if (!found) {
			contentSpan.textContent = title || 'Select…';
			return;
		}
		if (current == null) current = found.value;
		contentSpan.innerHTML = found.icon
			? `<span class="tui-select-opt-icon">${renderIconHtml(found.icon)}</span><span>${escapeHtml(found.label)}</span>`
			: escapeHtml(found.label);
	};
	renderTrigger();

	trigger.addEventListener('click', (ev) => {
		if (disabled) return;
		ev.preventDefault();
		ev.stopPropagation();

		const pop = document.createElement('div');
		pop.className = 'tui-popover tui-select-popover';
		pop.setAttribute('role', 'listbox');

		const searchInput = document.createElement('input');
		searchInput.type = 'text';
		searchInput.className = 'tui-select-search';
		searchInput.placeholder = header || (title ? `Select ${title.toLowerCase()}` : 'Select…');
		pop.appendChild(searchInput);

		const menu = document.createElement('div');
		menu.className = 'tui-select-menu tui-scroll';
		pop.appendChild(menu);

		let filtered = [...options];
		let hiIndex = Math.max(0, filtered.findIndex((o) => o.value === current));

		const choose = (opt) => {
			if (!opt) return;
			const changed = opt.value !== current;
			current = opt.value;
			renderTrigger();
			closeActivePopover();
			if (changed && typeof onChange === 'function') onChange(current);
		};

		const createAndChoose = async (rawLabel) => {
			if (typeof onCreateOption !== 'function') return;
			const clean = String(rawLabel || '').trim();
			if (!clean) return;
			const created = await onCreateOption(clean);
			if (!created) return;
			const opt = typeof created === 'object' ? created : { value: String(created), label: clean };
			if (!options.some((o) => o.value === opt.value)) {
				options.push(opt);
			}
			choose(opt);
		};

		const renderMenu = () => {
			menu.innerHTML = '';
			const rawQ = searchInput.value.trim();
			const q = rawQ.toLowerCase();
			filtered = q
				? options.filter((o) => String(o.label || '').toLowerCase().includes(q))
				: [...options];
			if (hiIndex >= filtered.length) hiIndex = Math.max(0, filtered.length - 1);

			const hasExact = q && options.some((o) => String(o.label || '').trim().toLowerCase() === q);
			const canCreate = Boolean(q && !hasExact && typeof onCreateOption === 'function');

			if (filtered.length === 0 && !canCreate) {
				const empty = document.createElement('div');
				empty.className = 'tui-select-empty';
				empty.textContent = 'No matches';
				menu.appendChild(empty);
				return;
			}

			filtered.forEach((opt, idx) => {
				const item = document.createElement('button');
				item.type = 'button';
				const isCur = opt.value === current;
				const isHi = idx === hiIndex;
				item.className = `tui-popover-item${isCur ? ' is-selected' : ''}${isHi ? ' is-highlighted' : ''}`;
				item.setAttribute('role', 'option');
				item.setAttribute('aria-selected', String(isCur));
				item.innerHTML = `
					<span class="tui-popover-item-main">
						${opt.icon ? `<span class="tui-select-opt-icon">${renderIconHtml(opt.icon)}</span>` : ''}
						<span>${escapeHtml(opt.label)}</span>
					</span>
				`;
				item.addEventListener('click', (clickEv) => {
					clickEv.preventDefault();
					clickEv.stopPropagation();
					choose(opt);
				});
				menu.appendChild(item);
			});

			if (canCreate) {
				const createItem = document.createElement('button');
				createItem.type = 'button';
				const isCreateHi = hiIndex === filtered.length || filtered.length === 0;
				createItem.className = `tui-popover-item${isCreateHi ? ' is-highlighted' : ''}`;
				createItem.innerHTML = `
					<span class="tui-popover-item-main">
						<span class="tui-select-opt-icon">${renderIconHtml('ti-plus')}</span>
						<span>Create "<strong>${escapeHtml(rawQ)}</strong>"</span>
					</span>
				`;
				createItem.addEventListener('click', (clickEv) => {
					clickEv.preventDefault();
					clickEv.stopPropagation();
					createAndChoose(rawQ);
				});
				menu.appendChild(createItem);
			}
		};

		searchInput.addEventListener('input', () => {
			hiIndex = 0;
			renderMenu();
		});
		searchInput.addEventListener('keydown', (keyEv) => {
			const q = searchInput.value.trim().toLowerCase();
			const hasExact = q && options.some((o) => String(o.label || '').trim().toLowerCase() === q);
			const canCreate = Boolean(q && !hasExact && typeof onCreateOption === 'function');
			const totalItems = filtered.length + (canCreate ? 1 : 0);

			if (keyEv.key === 'ArrowDown') {
				keyEv.preventDefault();
				keyEv.stopPropagation();
				if (totalItems > 0) {
					hiIndex = (hiIndex + 1) % totalItems;
					renderMenu();
					menu.children[hiIndex]?.scrollIntoView?.({ block: 'nearest' });
				}
			} else if (keyEv.key === 'ArrowUp') {
				keyEv.preventDefault();
				keyEv.stopPropagation();
				if (totalItems > 0) {
					hiIndex = (hiIndex - 1 + totalItems) % totalItems;
					renderMenu();
					menu.children[hiIndex]?.scrollIntoView?.({ block: 'nearest' });
				}
			} else if (keyEv.key === 'Enter') {
				keyEv.preventDefault();
				keyEv.stopPropagation();
				if (filtered[hiIndex]) choose(filtered[hiIndex]);
				else if (canCreate) {
					createAndChoose(searchInput.value.trim());
				}
			}
		});

		renderMenu();
		mountPopover(pop, trigger, { minWidth: Math.max(minWidth, 180) });
		if (!isCoarsePointer()) searchInput.focus();
	});

	return {
		el: trigger,
		getValue: () => current,
		setValue: (v) => {
			current = v;
			renderTrigger();
		}
	};
}

const GRIP_SVG = '<svg viewBox="0 0 12 16" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="3.5" r="1.15"/><circle cx="8.5" cy="3.5" r="1.15"/><circle cx="3.5" cy="8" r="1.15"/><circle cx="8.5" cy="8" r="1.15"/><circle cx="3.5" cy="12.5" r="1.15"/><circle cx="8.5" cy="12.5" r="1.15"/></svg>';

/**
 * Shared deep helper for searchable Tabler icon pickers: owns search input,
 * availability-filtered icon list, keyboard navigation (↑/↓/Enter), empty state,
 * and safe custom icon token validation.
 * @param {{
 *   getSelected: () => string,
 *   fallback: string,
 *   onPick: (icon: string) => void
 * }} opts
 * @returns {{searchInput: HTMLInputElement, list: HTMLDivElement}}
 */
function createSearchableIconList({ getSelected, fallback, onPick }) {
	const searchInput = document.createElement('input');
	searchInput.type = 'text';
	searchInput.className = 'tui-icon-search';
	searchInput.placeholder = 'Search icons…';

	const list = document.createElement('div');
	list.className = 'tui-icon-list tui-scroll';

	let matches = [];
	let hiIndex = 0;

	const renderList = () => {
		list.innerHTML = '';
		const q = searchInput.value.trim().toLowerCase();
		const selected = getSelected();

		matches = getSelectableIcons().filter((item) =>
			!q ||
			item.label.toLowerCase().includes(q) ||
			item.value.toLowerCase().includes(q) ||
			item.keywords.includes(q)
		);
		if (hiIndex >= matches.length) hiIndex = Math.max(0, matches.length - 1);

		matches.forEach((item, idx) => {
			const btn = document.createElement('button');
			btn.type = 'button';
			const isCur = selected === item.value;
			const isHi = idx === hiIndex;
			btn.className = `tui-popover-item${isCur ? ' is-selected' : ''}${isHi ? ' is-highlighted' : ''}`;
			btn.innerHTML = `
				<span class="tui-popover-item-main">
					<span class="tui-select-opt-icon"><i class="ti ${escapeHtml(item.value)}" aria-hidden="true"></i></span>
					<span>${escapeHtml(item.label)}</span>
				</span>
			`;
			btn.addEventListener('click', (clickEv) => {
				clickEv.preventDefault();
				clickEv.stopPropagation();
				onPick(item.value);
			});
			list.appendChild(btn);
		});

		if (q && matches.length === 0) {
			const raw = searchInput.value.trim();
			if (isCustomIconToken(raw)) {
				const customBtn = document.createElement('button');
				customBtn.type = 'button';
				customBtn.className = 'tui-popover-item is-highlighted';
				customBtn.innerHTML = `
					<span class="tui-popover-item-main">
						<span class="tui-select-opt-icon">${renderIconHtml(raw, fallback)}</span>
						<span>Use "${escapeHtml(raw)}"</span>
					</span>
				`;
				customBtn.addEventListener('click', (clickEv) => {
					clickEv.preventDefault();
					clickEv.stopPropagation();
					onPick(raw);
				});
				list.appendChild(customBtn);
			} else {
				const empty = document.createElement('div');
				empty.className = 'tui-select-empty';
				empty.textContent = 'No matching icons';
				list.appendChild(empty);
			}
		}
	};

	searchInput.addEventListener('input', () => {
		hiIndex = 0;
		renderList();
	});
	searchInput.addEventListener('keydown', (keyEv) => {
		if (keyEv.key === 'ArrowDown') {
			keyEv.preventDefault();
			keyEv.stopPropagation();
			if (matches.length > 0) {
				hiIndex = (hiIndex + 1) % matches.length;
				renderList();
				list.children[hiIndex]?.scrollIntoView?.({ block: 'nearest' });
			}
		} else if (keyEv.key === 'ArrowUp') {
			keyEv.preventDefault();
			keyEv.stopPropagation();
			if (matches.length > 0) {
				hiIndex = (hiIndex - 1 + matches.length) % matches.length;
				renderList();
				list.children[hiIndex]?.scrollIntoView?.({ block: 'nearest' });
			}
		} else if (keyEv.key === 'Enter') {
			keyEv.preventDefault();
			keyEv.stopPropagation();
			if (matches[hiIndex]) onPick(matches[hiIndex].value);
			else if (isCustomIconToken(searchInput.value)) onPick(searchInput.value.trim());
		}
	});

	renderList();
	return { searchInput, list };
}

/**
 * Create a native Thymer combined `[■ icon]` square picker.
 * Clicking opens a single unified popover with Search icons + Color palette dots + Icon list
 * (matching Thymer's native Choices color/icon picker).
 *
 * @param {{
 *   color?: string,
 *   icon?: string,
 *   colors?: string[],
 *   showColor?: boolean,
 *   fallbackIcon?: string,
 *   title?: string,
 *   onChange?: (next: {color: string, icon: string}) => void
 * }} opts
 */
export function createColorIconPicker({
	color = 'blue',
	icon = '',
	colors = DEFAULT_ENUM_COLORS,
	showColor = true,
	fallbackIcon = NEUTRAL_DEFAULT_ICON,
	title = 'Change color & icon',
	onChange
}) {
	let currentColor = colors.includes(color) ? color : colors[0];
	let currentIcon = String(icon || '').trim() || fallbackIcon;

	const trigger = document.createElement('button');
	trigger.type = 'button';
	trigger.className = 'tui-ci-btn';
	trigger.title = title;
	trigger.setAttribute('aria-label', title);

	const syncTrigger = () => {
		if (showColor) trigger.dataset.color = currentColor;
		else delete trigger.dataset.color;
		trigger.innerHTML = renderIconHtml(currentIcon, fallbackIcon);
	};
	syncTrigger();

	trigger.addEventListener('click', (ev) => {
		ev.preventDefault();
		ev.stopPropagation();

		const pop = document.createElement('div');
		pop.className = 'tui-popover tui-ci-popover';

		const pickIcon = (nextIcon) => {
			const clean = String(nextIcon || '').trim() || fallbackIcon;
			const changed = clean !== currentIcon;
			currentIcon = clean;
			syncTrigger();
			closeActivePopover();
			if (changed && typeof onChange === 'function') {
				onChange({ color: currentColor, icon: currentIcon });
			}
		};

		const { searchInput, list } = createSearchableIconList({
			getSelected: () => currentIcon,
			fallback: fallbackIcon,
			onPick: pickIcon
		});
		pop.appendChild(searchInput);

		if (showColor) {
			const palette = document.createElement('div');
			palette.className = 'tui-ci-palette';

			for (const c of colors) {
				const dot = document.createElement('button');
				dot.type = 'button';
				dot.className = `tui-color-dot${c === currentColor ? ' is-selected' : ''}`;
				dot.dataset.color = c;
				dot.title = c;
				dot.setAttribute('aria-label', c);
				dot.addEventListener('click', (clickEv) => {
					clickEv.preventDefault();
					clickEv.stopPropagation();
					if (c === currentColor) return;
					currentColor = c;
					syncTrigger();
					palette.querySelectorAll('.tui-color-dot').forEach((d) => {
						d.classList.toggle('is-selected', d.dataset.color === currentColor);
					});
					if (typeof onChange === 'function') {
						onChange({ color: currentColor, icon: currentIcon });
					}
				});
				palette.appendChild(dot);
			}
			pop.appendChild(palette);
		}

		pop.appendChild(list);
		mountPopover(pop, trigger, { minWidth: 268 });
		if (!isCoarsePointer()) searchInput.focus();
	});

	return {
		el: trigger,
		getColor: () => currentColor,
		getIcon: () => currentIcon,
		setValue: ({ color: nextC, icon: nextI }) => {
			if (nextC && colors.includes(nextC)) currentColor = nextC;
			if (nextI !== undefined) currentIcon = String(nextI || '').trim() || fallbackIcon;
			syncTrigger();
		}
	};
}

/**
 * Create a native 6-dot drag handle (`⋮⋮`) matching Thymer's Choices / list editor.
 * @param {string} [title='Drag to reorder']
 * @returns {HTMLSpanElement}
 */
export function createDragHandle(title = 'Drag to reorder') {
	const handle = document.createElement('span');
	handle.className = 'tui-drag-handle';
	handle.title = title;
	handle.setAttribute('aria-label', title);
	handle.innerHTML = GRIP_SVG;
	return handle;
}

/**
 * Enable smooth pointer-based live drag-and-drop reordering on a list of items
 * (matches Thymer's native floating ghost + live DOM slot swapping on desktop & touch).
 *
 * @param {HTMLElement} containerEl
 * @param {{
 *   items: HTMLElement[],
 *   onReorder: (fromIndex: number, toIndex: number) => void
 * }} opts
 */
export function makeSortableList(containerEl, { items, onReorder }) {
	if (!containerEl || !Array.isArray(items) || items.length < 2) return;

	items.forEach((item) => {
		item.classList.add('tui-sortable-item');
		const handle = item.querySelector('.tui-drag-handle') || item;

		handle.addEventListener('pointerdown', (startEv) => {
			if (startEv.button !== 0 && startEv.pointerType === 'mouse') return;
			startEv.preventDefault();
			startEv.stopPropagation();

			// Current ordered list of managed items in DOM
			const ordered = [...items].sort((a, b) => {
				const pos = a.compareDocumentPosition(b);
				return pos & 4 ? -1 : 1;
			});
			const initialIndex = ordered.indexOf(item);
			if (initialIndex === -1) return;

			let currentIndex = initialIndex;
			const rect = item.getBoundingClientRect();
			const offsetX = startEv.clientX - rect.left;
			const offsetY = startEv.clientY - rect.top;

			// Create lifted floating ghost matching Thymer's drag visual
			const ghost = item.cloneNode(true);
			ghost.classList.add('tui-drag-ghost');
			ghost.style.width = `${Math.round(rect.width)}px`;
			ghost.style.left = `${Math.round(rect.left)}px`;
			ghost.style.top = `${Math.round(rect.top)}px`;
			document.body.appendChild(ghost);

			item.classList.add('tui-drag-placeholder');
			document.body.classList.add('tui-is-dragging');

			const onMove = (moveEv) => {
				moveEv.preventDefault();
				ghost.style.left = `${Math.round(moveEv.clientX - offsetX)}px`;
				ghost.style.top = `${Math.round(moveEv.clientY - offsetY)}px`;

				const pointerY = moveEv.clientY;
				for (let i = 0; i < ordered.length; i++) {
					if (i === currentIndex) continue;
					const sibling = ordered[i];
					const sRect = sibling.getBoundingClientRect();
					const midY = sRect.top + sRect.height / 2;

					if (i < currentIndex && pointerY < midY) {
						containerEl.insertBefore(item, sibling);
						ordered.splice(currentIndex, 1);
						ordered.splice(i, 0, item);
						currentIndex = i;
						break;
					} else if (i > currentIndex && pointerY > midY) {
						containerEl.insertBefore(item, sibling.nextSibling);
						ordered.splice(currentIndex, 1);
						ordered.splice(i, 0, item);
						currentIndex = i;
						break;
					}
				}
			};

			const finish = () => {
				document.removeEventListener('pointermove', onMove, true);
				document.removeEventListener('pointerup', finish, true);
				document.removeEventListener('pointercancel', finish, true);
				ghost.remove();
				item.classList.remove('tui-drag-placeholder');
				document.body.classList.remove('tui-is-dragging');

				if (currentIndex !== initialIndex && typeof onReorder === 'function') {
					onReorder(initialIndex, currentIndex);
				}
			};

			document.addEventListener('pointermove', onMove, true);
			document.addEventListener('pointerup', finish, true);
			document.addEventListener('pointercancel', finish, true);
		});
	});
}

/**
 * Create a Thymer-native square color swatch button with circular palette popover.
 * @param {{
 *   value: string,
 *   colors?: string[],
 *   onChange?: (nextColor: string) => void,
 *   title?: string
 * }} opts
 * @returns {{el: HTMLButtonElement, getValue: () => string, setValue: (c: string) => void}}
 */
export function createColorPicker({ value = 'blue', colors = DEFAULT_ENUM_COLORS, onChange, title = 'Change color' }) {
	let current = colors.includes(value) ? value : colors[0];

	const trigger = document.createElement('button');
	trigger.type = 'button';
	trigger.className = 'tui-color-swatch-btn';
	trigger.title = title;
	trigger.setAttribute('aria-label', title);

	const applySwatch = () => {
		trigger.dataset.color = current;
	};
	applySwatch();

	trigger.addEventListener('click', (ev) => {
		ev.preventDefault();
		ev.stopPropagation();

		const pop = document.createElement('div');
		pop.className = 'tui-popover tui-color-popover';

		const grid = document.createElement('div');
		grid.className = 'tui-color-grid';

		for (const c of colors) {
			const dot = document.createElement('button');
			dot.type = 'button';
			dot.className = `tui-color-dot${c === current ? ' is-selected' : ''}`;
			dot.dataset.color = c;
			dot.title = c;
			dot.setAttribute('aria-label', c);
			dot.addEventListener('click', (clickEv) => {
				clickEv.preventDefault();
				clickEv.stopPropagation();
				const changed = c !== current;
				current = c;
				applySwatch();
				closeActivePopover();
				if (changed && typeof onChange === 'function') onChange(current);
			});
			grid.appendChild(dot);
		}

		pop.appendChild(grid);
		mountPopover(pop, trigger, { minWidth: 168 });
	});

	return {
		el: trigger,
		getValue: () => current,
		setValue: (c) => {
			if (colors.includes(c)) {
				current = c;
				applySwatch();
			}
		}
	};
}

/**
 * Create a Thymer-native `[icon ↕]` picker with searchable Tabler icons.
 * Always keeps a neutral default icon (no blank/None state).
 * @param {{
 *   value?: string,
 *   onChange?: (nextIcon: string) => void,
 *   title?: string,
 *   fallback?: string
 * }} opts
 * @returns {{el: HTMLButtonElement, getValue: () => string, setValue: (v: string) => void}}
 */
export function createIconPicker({ value = '', onChange, title = 'Choose icon', fallback = NEUTRAL_DEFAULT_ICON }) {
	let current = String(value || '').trim() || fallback;

	const trigger = document.createElement('button');
	trigger.type = 'button';
	trigger.className = 'tui-icon-picker-btn';
	trigger.title = title;
	trigger.setAttribute('aria-label', title);

	const preview = document.createElement('span');
	preview.className = 'tui-icon-picker-preview';

	const chevron = document.createElement('i');
	chevron.className = 'ti ti-selector tui-select-chevron';
	chevron.setAttribute('aria-hidden', 'true');

	trigger.append(preview, chevron);

	const renderPreview = () => {
		setIconContent(preview, current, fallback);
	};
	renderPreview();

	trigger.addEventListener('click', (ev) => {
		ev.preventDefault();
		ev.stopPropagation();

		const pop = document.createElement('div');
		pop.className = 'tui-popover tui-icon-popover';

		const pickValue = (nextVal) => {
			const clean = String(nextVal || '').trim() || fallback;
			const changed = clean !== current;
			current = clean;
			renderPreview();
			closeActivePopover();
			if (changed && typeof onChange === 'function') onChange(current);
		};

		const { searchInput, list } = createSearchableIconList({
			getSelected: () => current,
			fallback,
			onPick: pickValue
		});

		pop.append(searchInput, list);
		mountPopover(pop, trigger, { minWidth: 256 });
		if (!isCoarsePointer()) searchInput.focus();
	});

	return {
		el: trigger,
		getValue: () => current || fallback,
		setValue: (v) => {
			current = String(v || '').trim() || fallback;
			renderPreview();
		}
	};
}

/**
 * Create a Thymer-native date & time picker matching Thymer's built-in date popover:
 * - Quick natural-language input ("Try: today, Aug 1, monday 3pm")
 * - Optional Start / End range tabs ("+ End date")
 * - Month header with < · ○ (today) · > navigation and Monday-first calendar grid
 * - "Set time" toggle switch + inline HH:MM inputs + summary bar with OK button
 *
 * @param {{
 *   value?: string|Date,
 *   endValue?: string|Date|null,
 *   title?: string,
 *   includeTime?: boolean,
 *   allowTimeToggle?: boolean,
 *   allowRange?: boolean,
 *   showFooter?: boolean,
 *   onChange?: (nextIso: string, range?: { start: string, end: string|null, includeTime: boolean }) => void
 * }} opts
 * @returns {{el: HTMLButtonElement, getValue: () => string, getRange: () => { start: string, end: string|null, includeTime: boolean }, setValue: (v: string|Date, endV?: string|Date|null) => void}}
 */
export function createDateTimePicker({
	value = '',
	endValue = null,
	title = 'Choose date & time',
	includeTime = true,
	allowTimeToggle = includeTime,
	allowRange = false,
	showFooter = allowRange || allowTimeToggle,
	onChange
} = {}) {
	const parseDate = (v) => {
		if (v instanceof Date) return Number.isNaN(v.getTime()) ? new Date() : new Date(v.getTime());
		if (typeof v === 'string') {
			const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
			if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
			const d = v ? new Date(v) : new Date();
			return Number.isNaN(d.getTime()) ? new Date() : d;
		}
		return new Date();
	};
	const sameDay = (a, b) =>
		Boolean(a && b) &&
		a.getFullYear() === b.getFullYear() &&
		a.getMonth() === b.getMonth() &&
		a.getDate() === b.getDate();
	const dayKey = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
	const pad2 = (n) => String(n).padStart(2, '0');
	const formatShortDate = (d) => {
		const weekday = d.toLocaleDateString('en-US', { weekday: 'short' });
		const month = d.toLocaleDateString('en-US', { month: 'short' });
		const nowYear = new Date().getFullYear();
		const yearPart = d.getFullYear() !== nowYear ? ` ${d.getFullYear()}` : '';
		return `${weekday} ${month} ${d.getDate()}${yearPart}`;
	};
	const formatDisplay = (s, e, withTime) => {
		const sTime = withTime ? ` ${pad2(s.getHours())}:${pad2(s.getMinutes())}` : '';
		if (e && !sameDay(s, e)) {
			const eTime = withTime ? ` ${pad2(e.getHours())}:${pad2(e.getMinutes())}` : '';
			return `${formatShortDate(s)}${sTime} – ${formatShortDate(e)}${eTime}`;
		}
		return `${formatShortDate(s)}${sTime}`;
	};

	const parseQuickDateText = (raw, baseDate) => {
		let q = String(raw || '').trim().toLowerCase();
		if (!q) return null;

		const now = new Date();
		let parsedTime = null;
		const timeMatch = q.match(/(?:^|\s)(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|(?:^|\s)(\d{1,2}):(\d{2})\b/);
		if (timeMatch) {
			if (timeMatch[3]) {
				let h = Number(timeMatch[1]);
				const m = Number(timeMatch[2] || 0);
				if (timeMatch[3] === 'pm' && h < 12) h += 12;
				if (timeMatch[3] === 'am' && h === 12) h = 0;
				if (h >= 0 && h <= 23 && m >= 0 && m <= 59) parsedTime = { h, m };
			} else {
				const h = Number(timeMatch[4]);
				const m = Number(timeMatch[5]);
				if (h >= 0 && h <= 23 && m >= 0 && m <= 59) parsedTime = { h, m };
			}
			q = q.replace(timeMatch[0], ' ').trim();
		}

		const numWords = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
		const wordKeys = Object.keys(numWords).join('|');
		let d = null;

		const relMatch = q.match(new RegExp(`^(?:in\\s+)?(\\d+|${wordKeys})\\s+(day|days|week|weeks|month|months|year|years)$`));
		if (!q && parsedTime) {
			d = new Date(baseDate.getTime());
		} else if (q === 'today' || q === 'hoje') {
			d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
		} else if (q === 'tomorrow' || q === 'amanha' || q === 'amanhã') {
			d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
		} else if (q === 'yesterday' || q === 'ontem') {
			d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
		} else if (relMatch) {
			const count = /^\d+$/.test(relMatch[1]) ? Number(relMatch[1]) : numWords[relMatch[1]];
			const unit = relMatch[2];
			d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
			if (unit.startsWith('day')) d.setDate(d.getDate() + count);
			else if (unit.startsWith('week')) d.setDate(d.getDate() + count * 7);
			else if (unit.startsWith('month')) d.setMonth(d.getMonth() + count);
			else if (unit.startsWith('year')) d.setFullYear(d.getFullYear() + count);
		} else if (/^\d{4}-\d{2}-\d{2}$/.test(q)) {
			const [y, m, day] = q.split('-').map(Number);
			d = new Date(y, m - 1, day);
		} else {
			const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
			const shortDays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
			const wdClean = q.replace(/^next\s+/, '');
			const wdIdx = weekdays.findIndex((w, idx) => w === wdClean || shortDays[idx] === wdClean);
			if (wdIdx !== -1) {
				const diff = (wdIdx - now.getDay() + 7) % 7 || 7;
				d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
			} else {
				const months = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
				const shortMonths = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
				const mOnly = q.match(/^([a-z]+)(?:\s+(\d{1,2}))?(?:[,\s]+(\d{4}))?$/);
				if (mOnly) {
					const mIdx = months.findIndex((m, idx) => m === mOnly[1] || shortMonths[idx] === mOnly[1]);
					if (mIdx !== -1) {
						const dayNum = mOnly[2] ? Math.max(1, Math.min(31, Number(mOnly[2]))) : 1;
						let yr = mOnly[3] ? Number(mOnly[3]) : now.getFullYear();
						if (!mOnly[3]) {
							const cand = new Date(yr, mIdx, dayNum);
							if (cand < new Date(now.getFullYear(), now.getMonth(), now.getDate())) yr++;
						}
						d = new Date(yr, mIdx, dayNum);
					}
				}
				if (!d) {
					const parsed = new Date(raw);
					if (!Number.isNaN(parsed.getTime())) {
						if (parsed.getFullYear() < 2000 && !/\b\d{4}\b/.test(q)) parsed.setFullYear(now.getFullYear());
						d = parsed;
					}
				}
			}
		}

		if (!d || Number.isNaN(d.getTime())) return null;
		d.setHours(
			parsedTime ? parsedTime.h : baseDate.getHours(),
			parsedTime ? parsedTime.m : baseDate.getMinutes(),
			0,
			0
		);
		return { date: d, hasTime: Boolean(parsedTime) };
	};

	let startDate = parseDate(value);
	let hasEnd = Boolean(allowRange && endValue);
	let endDate = hasEnd ? parseDate(endValue) : null;
	let timeEnabled = Boolean(includeTime);

	const trigger = document.createElement('button');
	trigger.type = 'button';
	trigger.className = 'tui-select-btn';
	trigger.title = title;
	trigger.setAttribute('aria-label', title);

	const labelSpan = document.createElement('span');
	labelSpan.className = 'tui-select-btn-label';

	const chevron = document.createElement('i');
	chevron.className = 'ti ti-selector tui-select-chevron';
	chevron.setAttribute('aria-hidden', 'true');

	trigger.append(labelSpan, chevron);

	const renderTrigger = () => {
		const txt = formatDisplay(startDate, hasEnd ? endDate : null, timeEnabled);
		labelSpan.innerHTML = `<span class="tui-select-opt-icon"><i class="ti ti-calendar-event" aria-hidden="true"></i></span><span>${escapeHtml(txt)}</span>`;
	};
	renderTrigger();

	const emitChange = () => {
		renderTrigger();
		if (typeof onChange === 'function') {
			onChange(startDate.toISOString(), {
				start: startDate.toISOString(),
				end: hasEnd && endDate ? endDate.toISOString() : null,
				includeTime: timeEnabled
			});
		}
	};

	trigger.addEventListener('click', (ev) => {
		ev.preventDefault();
		ev.stopPropagation();

		let activeTab = 'start';
		let viewMode = 'days';
		const getTargetDate = () => (activeTab === 'end' && hasEnd && endDate ? endDate : startDate);
		let viewYear = getTargetDate().getFullYear();
		let viewMonth = getTargetDate().getMonth();

		const pop = document.createElement('div');
		pop.className = 'tui-popover tui-dt-popover';
		pop.setAttribute('role', 'dialog');
		pop.setAttribute('aria-label', title);

		const quickInput = document.createElement('input');
		quickInput.type = 'text';
		quickInput.className = 'tui-dt-quick';
		quickInput.placeholder = 'Try: today, Aug 1, monday 3pm';
		quickInput.setAttribute('aria-label', 'Type a date');

		const tabsBar = document.createElement('div');
		tabsBar.className = 'tui-dt-tabs';

		const startTab = document.createElement('button');
		startTab.type = 'button';
		startTab.className = 'tui-dt-tab';
		startTab.textContent = 'Start';

		const endTab = document.createElement('button');
		endTab.type = 'button';
		endTab.className = 'tui-dt-tab';

		const endTabLabel = document.createElement('span');
		endTabLabel.textContent = 'End';

		const endTabClose = document.createElement('span');
		endTabClose.className = 'tui-dt-tab-x';
		endTabClose.title = 'Remove end date';
		endTabClose.setAttribute('aria-label', 'Remove end date');
		endTabClose.textContent = '×';

		endTab.append(endTabLabel, endTabClose);

		tabsBar.append(startTab, endTab);

		const body = document.createElement('div');
		body.className = 'tui-dt-body';

		const head = document.createElement('div');
		head.className = 'tui-dt-head';

		const monthLabel = document.createElement('button');
		monthLabel.type = 'button';
		monthLabel.className = 'tui-dt-month';
		monthLabel.title = 'Select year';

		const navBtns = document.createElement('div');
		navBtns.className = 'tui-dt-nav-btns';

		const prevBtn = document.createElement('button');
		prevBtn.type = 'button';
		prevBtn.className = 'tui-dt-nav-dot';
		prevBtn.title = 'Previous month';
		prevBtn.innerHTML = '<i class="ti ti-chevron-left" aria-hidden="true"></i>';

		const todayDotBtn = document.createElement('button');
		todayDotBtn.type = 'button';
		todayDotBtn.className = 'tui-dt-nav-dot';
		todayDotBtn.title = 'Jump to today';
		todayDotBtn.innerHTML = '<i class="ti ti-circle" aria-hidden="true"></i>';

		const nextBtn = document.createElement('button');
		nextBtn.type = 'button';
		nextBtn.className = 'tui-dt-nav-dot';
		nextBtn.title = 'Next month';
		nextBtn.innerHTML = '<i class="ti ti-chevron-right" aria-hidden="true"></i>';

		navBtns.append(prevBtn, todayDotBtn, nextBtn);
		head.append(monthLabel, navBtns);

		const weekdays = document.createElement('div');
		weekdays.className = 'tui-dt-weekdays';
		for (const wd of ['M', 'T', 'W', 'T', 'F', 'S', 'S']) {
			const w = document.createElement('span');
			w.className = 'tui-dt-weekday';
			w.textContent = wd;
			weekdays.appendChild(w);
		}

		const grid = document.createElement('div');
		grid.className = 'tui-dt-grid';

		const controls = document.createElement('div');
		controls.className = 'tui-dt-controls';

		const timeToggleWrap = document.createElement('div');
		timeToggleWrap.className = 'tui-dt-time-toggle';

		const timeSwitch = document.createElement('button');
		timeSwitch.type = 'button';
		timeSwitch.className = 'tui-switch';
		timeSwitch.setAttribute('role', 'switch');
		timeSwitch.setAttribute('aria-label', 'Set time');

		const timeLbl = document.createElement('span');
		timeLbl.textContent = 'Set time';

		const timeFields = document.createElement('div');
		timeFields.className = 'tui-dt-time-fields';

		const hourIn = document.createElement('input');
		hourIn.type = 'text';
		hourIn.inputMode = 'numeric';
		hourIn.maxLength = 2;
		hourIn.className = 'tui-input tui-dt-time-input';
		hourIn.setAttribute('aria-label', 'Hours');

		const colon = document.createElement('span');
		colon.textContent = ':';
		colon.style.color = 'var(--text-muted)';

		const minIn = document.createElement('input');
		minIn.type = 'text';
		minIn.inputMode = 'numeric';
		minIn.maxLength = 2;
		minIn.className = 'tui-input tui-dt-time-input';
		minIn.setAttribute('aria-label', 'Minutes');

		timeFields.append(hourIn, colon, minIn);
		timeToggleWrap.append(timeSwitch, timeLbl, timeFields);

		const rangeBtn = document.createElement('button');
		rangeBtn.type = 'button';
		rangeBtn.className = 'tui-btn tui-btn-ghost';
		rangeBtn.style.height = '24px';
		rangeBtn.style.padding = '0 6px';
		rangeBtn.style.fontSize = '12px';

		controls.append(timeToggleWrap, rangeBtn);

		const summary = document.createElement('button');
		summary.type = 'button';
		summary.className = 'tui-dt-summary';

		const summaryLabel = document.createElement('span');
		summaryLabel.className = 'tui-dt-summary-label';

		const okBtn = document.createElement('span');
		okBtn.className = 'tui-dt-ok-btn';
		okBtn.textContent = 'OK';

		summary.append(summaryLabel, okBtn);

		const syncTimeInputsFromTarget = () => {
			const target = getTargetDate();
			hourIn.value = pad2(target.getHours());
			minIn.value = pad2(target.getMinutes());
		};

		const applyPickedDate = (cellDate, preserveTime = true, commit = true) => {
			if (activeTab === 'end' && hasEnd) {
				const base = endDate || startDate;
				const nextEnd = new Date(
					cellDate.getFullYear(),
					cellDate.getMonth(),
					cellDate.getDate(),
					preserveTime ? base.getHours() : cellDate.getHours(),
					preserveTime ? base.getMinutes() : cellDate.getMinutes(),
					0,
					0
				);
				if (dayKey(nextEnd) < dayKey(startDate)) {
					endDate = new Date(startDate.getTime());
					startDate = nextEnd;
				} else {
					endDate = nextEnd;
				}
			} else {
				const nextStart = new Date(
					cellDate.getFullYear(),
					cellDate.getMonth(),
					cellDate.getDate(),
					preserveTime ? startDate.getHours() : cellDate.getHours(),
					preserveTime ? startDate.getMinutes() : cellDate.getMinutes(),
					0,
					0
				);
				startDate = nextStart;
				if (hasEnd && endDate && dayKey(endDate) < dayKey(startDate)) {
					endDate = new Date(startDate.getTime());
				}
			}
			viewYear = cellDate.getFullYear();
			viewMonth = cellDate.getMonth();
			if (commit) emitChange();
		};

		const updateRangePreview = (hoverKey) => {
			if (!allowRange || !hasEnd || viewMode !== 'days') return;
			const sKey = dayKey(startDate);
			const eKey = endDate ? dayKey(endDate) : sKey;
			let lo = sKey;
			let hi = eKey;
			if (hoverKey) {
				if (activeTab === 'end') {
					if (hoverKey < sKey) {
						lo = sKey;
						hi = eKey;
					} else {
						lo = sKey;
						hi = hoverKey;
					}
				} else {
					lo = hoverKey > eKey ? eKey : hoverKey;
					hi = hoverKey > eKey ? hoverKey : eKey;
				}
			}
			for (const cellBtn of grid.children) {
				const k = cellBtn.dataset.dayKey || '';
				cellBtn.classList.toggle('is-in-range', Boolean(k && k > lo && k < hi));
			}
		};

		const renderAll = () => {
			tabsBar.style.display = allowRange && hasEnd ? 'flex' : 'none';
			startTab.classList.toggle('is-active', activeTab === 'start');
			endTab.classList.toggle('is-active', activeTab === 'end');

			timeToggleWrap.style.display = allowTimeToggle ? 'inline-flex' : 'none';
			timeToggleWrap.classList.toggle('is-on', timeEnabled);
			timeSwitch.classList.toggle('is-on', timeEnabled);
			timeSwitch.setAttribute('aria-checked', timeEnabled ? 'true' : 'false');
			timeLbl.textContent = timeEnabled ? 'Set time:' : 'Set time';
			timeFields.style.display = timeEnabled ? 'inline-flex' : 'none';
			syncTimeInputsFromTarget();

			rangeBtn.style.display = allowRange && !hasEnd ? 'inline-flex' : 'none';
			rangeBtn.textContent = '+ End date';
			controls.style.display = (allowTimeToggle || (allowRange && !hasEnd)) ? 'flex' : 'none';
			summary.style.display = showFooter ? 'flex' : 'none';

			const firstOfMonth = new Date(viewYear, viewMonth, 1);
			monthLabel.textContent = firstOfMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
			grid.innerHTML = '';

			if (viewMode === 'years') {
				weekdays.style.display = 'none';
				grid.className = 'tui-dt-year-grid';
				const startYear = Math.floor((viewYear - 1) / 30) * 30 + 1;
				for (let y = startYear; y < startYear + 30; y++) {
					const yBtn = document.createElement('button');
					yBtn.type = 'button';
					yBtn.className = `tui-dt-year${y === viewYear ? ' is-selected' : ''}`;
					yBtn.textContent = String(y);
					yBtn.addEventListener('click', (clickEv) => {
						clickEv.preventDefault();
						clickEv.stopPropagation();
						viewYear = y;
						viewMode = 'days';
						renderAll();
					});
					grid.appendChild(yBtn);
				}
			} else {
				weekdays.style.display = 'grid';
				grid.className = 'tui-dt-grid';

				const today = new Date();
				const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
				const startCell = new Date(viewYear, viewMonth, 1 - mondayOffset);
				const sKey = dayKey(startDate);
				const eKey = hasEnd && endDate ? dayKey(endDate) : sKey;

				for (let i = 0; i < 42; i++) {
					const cellDate = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i);
					const cKey = dayKey(cellDate);
					const isOutside = cellDate.getMonth() !== viewMonth;
					const isStart = cKey === sKey;
					const isEnd = hasEnd && endDate && cKey === eKey;
					const isSelected = isStart || isEnd;
					const isInRange = hasEnd && endDate && cKey > sKey && cKey < eKey;
					const isToday = sameDay(cellDate, today);
					const isDisabled = allowRange && hasEnd && activeTab === 'end' && cKey < sKey;

					const btn = document.createElement('button');
					btn.type = 'button';
					btn.className = `tui-dt-day${isOutside ? ' is-outside' : ''}${isToday ? ' is-today' : ''}${isInRange ? ' is-in-range' : ''}${isSelected ? ' is-selected' : ''}${isDisabled ? ' is-disabled' : ''}`;
					btn.dataset.dayKey = cKey;
					btn.textContent = String(cellDate.getDate());
					btn.addEventListener('mouseenter', () => updateRangePreview(cKey));
					btn.addEventListener('click', (clickEv) => {
						clickEv.preventDefault();
						clickEv.stopPropagation();
						if (isDisabled) return;
						applyPickedDate(cellDate);
						if (!timeEnabled && !allowRange && !allowTimeToggle) {
							closeActivePopover({ restoreFocus: true });
						} else {
							renderAll();
						}
					});
					grid.appendChild(btn);
				}
			}

			const txt = formatDisplay(startDate, hasEnd ? endDate : null, timeEnabled);
			summaryLabel.innerHTML = `<i class="ti ti-calendar-event" aria-hidden="true"></i><span>${escapeHtml(txt)}</span>`;
		};

		grid.addEventListener('mouseleave', () => updateRangePreview(null));

		startTab.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			activeTab = 'start';
			viewYear = startDate.getFullYear();
			viewMonth = startDate.getMonth();
			renderAll();
		});
		endTabClose.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			hasEnd = false;
			endDate = null;
			activeTab = 'start';
			viewYear = startDate.getFullYear();
			viewMonth = startDate.getMonth();
			emitChange();
			renderAll();
		});
		endTab.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			if (!hasEnd) return;
			activeTab = 'end';
			const target = endDate || startDate;
			viewYear = target.getFullYear();
			viewMonth = target.getMonth();
			renderAll();
		});

		monthLabel.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			viewMode = viewMode === 'years' ? 'days' : 'years';
			renderAll();
		});

		prevBtn.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			if (viewMode === 'years') {
				viewYear -= 30;
			} else {
				viewMonth--;
				if (viewMonth < 0) { viewMonth = 11; viewYear--; }
			}
			renderAll();
		});
		nextBtn.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			if (viewMode === 'years') {
				viewYear += 30;
			} else {
				viewMonth++;
				if (viewMonth > 11) { viewMonth = 0; viewYear++; }
			}
			renderAll();
		});
		todayDotBtn.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			viewMode = 'days';
			const now = new Date();
			applyPickedDate(now, true, showFooter);
			renderAll();
		});

		timeSwitch.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			timeEnabled = !timeEnabled;
			emitChange();
			renderAll();
		});

		rangeBtn.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			if (hasEnd) {
				hasEnd = false;
				endDate = null;
				activeTab = 'start';
			} else {
				hasEnd = true;
				endDate = new Date(startDate.getTime());
				activeTab = 'end';
			}
			emitChange();
			renderAll();
		});

		const syncTimeFromInputs = () => {
			const h = Math.max(0, Math.min(23, Number.parseInt(hourIn.value, 10) || 0));
			const m = Math.max(0, Math.min(59, Number.parseInt(minIn.value, 10) || 0));
			const target = getTargetDate();
			target.setHours(h, m, 0, 0);
			emitChange();
		};
		hourIn.addEventListener('input', () => {
			syncTimeFromInputs();
			const txt = formatDisplay(startDate, hasEnd ? endDate : null, timeEnabled);
			summaryLabel.innerHTML = `<i class="ti ti-calendar-event" aria-hidden="true"></i><span>${escapeHtml(txt)}</span>`;
		});
		hourIn.addEventListener('change', () => {
			syncTimeFromInputs();
			renderAll();
		});
		minIn.addEventListener('input', () => {
			syncTimeFromInputs();
			const txt = formatDisplay(startDate, hasEnd ? endDate : null, timeEnabled);
			summaryLabel.innerHTML = `<i class="ti ti-calendar-event" aria-hidden="true"></i><span>${escapeHtml(txt)}</span>`;
		});
		minIn.addEventListener('change', () => {
			syncTimeFromInputs();
			renderAll();
		});

		quickInput.addEventListener('input', () => {
			const parsed = parseQuickDateText(quickInput.value, getTargetDate());
			if (!parsed) return;
			if (parsed.hasTime && allowTimeToggle) {
				timeEnabled = true;
			}
			applyPickedDate(parsed.date, !parsed.hasTime, showFooter);
			renderAll();
		});

		quickInput.addEventListener('keydown', (e) => {
			if (e.key === 'Enter') {
				e.preventDefault();
				e.stopPropagation();
				const parsed = parseQuickDateText(quickInput.value, getTargetDate());
				if (parsed) {
					if (parsed.hasTime && allowTimeToggle) {
						timeEnabled = true;
					}
					applyPickedDate(parsed.date, !parsed.hasTime, true);
				}
				closeActivePopover({ restoreFocus: true });
			}
		});

		summary.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			if (timeEnabled) syncTimeFromInputs();
			closeActivePopover({ restoreFocus: true });
		});

		body.append(head, weekdays, grid, controls);
		pop.append(quickInput, tabsBar, body, summary);
		renderAll();
		mountPopover(pop, trigger, { minWidth: 296 });
		if (!isCoarsePointer()) quickInput.focus();
	});

	return {
		el: trigger,
		getValue: () => startDate.toISOString(),
		getRange: () => ({
			start: startDate.toISOString(),
			end: hasEnd && endDate ? endDate.toISOString() : null,
			includeTime: timeEnabled
		}),
		setValue: (v, endV = null) => {
			startDate = parseDate(v);
			if (allowRange) {
				hasEnd = Boolean(endV);
				endDate = hasEnd ? parseDate(endV) : null;
			}
			renderTrigger();
		}
	};
}

/**
 * Create an embedded inline calendar using the exact same Thymer-native Day Picker UI
 * (`.tui-dt-body`, `.tui-dt-head`, `.tui-dt-month` year-grid toggle, `.tui-dt-weekdays`,
 * `.tui-dt-grid`, `.tui-dt-day`) without a duplicate popover trigger.
 *
 * @param {{
 *   value?: string|Date,
 *   onSelectDate?: (isoDate: string) => void,
 *   onPrevDay?: () => void,
 *   onNextDay?: () => void,
 *   onToday?: () => void
 * }} [opts]
 * @returns {{ el: HTMLDivElement, setValue: (v: string|Date) => void }}
 */
export function createInlineCalendar({
	value = '',
	onSelectDate,
	onPrevDay,
	onNextDay,
	onToday
} = {}) {
	const parseLocal = (v) => {
		if (v instanceof Date) return Number.isNaN(v.getTime()) ? new Date() : new Date(v.getTime());
		const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
		if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
		return new Date();
	};
	const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

	let selected = parseLocal(value);
	let viewYear = selected.getFullYear();
	let viewMonth = selected.getMonth();
	let viewMode = 'days';

	const wrap = document.createElement('div');
	wrap.className = 'tui-dt-inline';

	const body = document.createElement('div');
	body.className = 'tui-dt-body';

	const head = document.createElement('div');
	head.className = 'tui-dt-head';

	const monthLabel = document.createElement('button');
	monthLabel.type = 'button';
	monthLabel.className = 'tui-dt-month';
	monthLabel.title = 'Select year';

	const navBtns = document.createElement('div');
	navBtns.className = 'tui-dt-nav-btns';

	const prevBtn = document.createElement('button');
	prevBtn.type = 'button';
	prevBtn.className = 'tui-dt-nav-dot';
	prevBtn.title = 'Previous month';
	prevBtn.innerHTML = '<i class="ti ti-chevron-left" aria-hidden="true"></i>';

	const todayDotBtn = document.createElement('button');
	todayDotBtn.type = 'button';
	todayDotBtn.className = 'tui-dt-nav-dot';
	todayDotBtn.title = 'Jump to today';
	todayDotBtn.innerHTML = '<i class="ti ti-circle" aria-hidden="true"></i>';

	const nextBtn = document.createElement('button');
	nextBtn.type = 'button';
	nextBtn.className = 'tui-dt-nav-dot';
	nextBtn.title = 'Next month';
	nextBtn.innerHTML = '<i class="ti ti-chevron-right" aria-hidden="true"></i>';

	navBtns.append(prevBtn, todayDotBtn, nextBtn);
	head.append(monthLabel, navBtns);

	const weekdays = document.createElement('div');
	weekdays.className = 'tui-dt-weekdays';
	for (const wd of ['M', 'T', 'W', 'T', 'F', 'S', 'S']) {
		const w = document.createElement('span');
		w.className = 'tui-dt-weekday';
		w.textContent = wd;
		weekdays.appendChild(w);
	}

	const grid = document.createElement('div');
	grid.className = 'tui-dt-grid';

	const dayBar = document.createElement('div');
	dayBar.className = 'tui-dt-inline-daybar';

	const prevDayBtn = document.createElement('button');
	prevDayBtn.type = 'button';
	prevDayBtn.className = 'tui-btn tui-btn-ghost tui-dt-inline-step';
	prevDayBtn.title = 'Previous day';
	prevDayBtn.innerHTML = '<i class="ti ti-chevron-left" aria-hidden="true"></i>';

	const todayBtn = document.createElement('button');
	todayBtn.type = 'button';
	todayBtn.className = 'tui-btn tui-btn-ghost tui-dt-inline-today';
	todayBtn.textContent = 'Today';
	todayBtn.title = 'Jump to Today';

	const nextDayBtn = document.createElement('button');
	nextDayBtn.type = 'button';
	nextDayBtn.className = 'tui-btn tui-btn-ghost tui-dt-inline-step';
	nextDayBtn.title = 'Next day';
	nextDayBtn.innerHTML = '<i class="ti ti-chevron-right" aria-hidden="true"></i>';

	dayBar.append(prevDayBtn, todayBtn, nextDayBtn);

	const render = () => {
		const today = new Date();
		todayBtn.disabled = sameDay(selected, today);

		const firstOfMonth = new Date(viewYear, viewMonth, 1);
		monthLabel.textContent = firstOfMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
		grid.innerHTML = '';

		if (viewMode === 'years') {
			weekdays.style.display = 'none';
			grid.className = 'tui-dt-year-grid';
			const startYear = Math.floor((viewYear - 1) / 30) * 30 + 1;
			for (let y = startYear; y < startYear + 30; y++) {
				const yBtn = document.createElement('button');
				yBtn.type = 'button';
				yBtn.className = `tui-dt-year${y === viewYear ? ' is-selected' : ''}`;
				yBtn.textContent = String(y);
				yBtn.addEventListener('click', () => {
					viewYear = y;
					viewMode = 'days';
					render();
				});
				grid.appendChild(yBtn);
			}
		} else {
			weekdays.style.display = 'grid';
			grid.className = 'tui-dt-grid';
			const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
			const startCell = new Date(viewYear, viewMonth, 1 - mondayOffset);
			for (let i = 0; i < 42; i++) {
				const cellDate = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i);
				const btn = document.createElement('button');
				btn.type = 'button';
				btn.className = `tui-dt-day${cellDate.getMonth() !== viewMonth ? ' is-outside' : ''}${sameDay(cellDate, today) ? ' is-today' : ''}${sameDay(cellDate, selected) ? ' is-selected' : ''}`;
				btn.textContent = String(cellDate.getDate());
				btn.addEventListener('click', () => {
					selected = new Date(cellDate.getFullYear(), cellDate.getMonth(), cellDate.getDate(), 12, 0, 0, 0);
					viewYear = selected.getFullYear();
					viewMonth = selected.getMonth();
					render();
					onSelectDate?.(toIso(selected));
				});
				grid.appendChild(btn);
			}
		}
	};

	monthLabel.addEventListener('click', () => {
		viewMode = viewMode === 'years' ? 'days' : 'years';
		render();
	});
	prevBtn.addEventListener('click', () => {
		if (viewMode === 'years') viewYear -= 30;
		else { viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } }
		render();
	});
	nextBtn.addEventListener('click', () => {
		if (viewMode === 'years') viewYear += 30;
		else { viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } }
		render();
	});
	todayDotBtn.addEventListener('click', () => {
		const now = new Date();
		selected = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
		viewYear = selected.getFullYear();
		viewMonth = selected.getMonth();
		viewMode = 'days';
		render();
		onToday ? onToday() : onSelectDate?.(toIso(selected));
	});
	prevDayBtn.addEventListener('click', () => {
		if (onPrevDay) onPrevDay();
		else {
			selected = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate() - 1, 12, 0, 0, 0);
			viewYear = selected.getFullYear();
			viewMonth = selected.getMonth();
			render();
			onSelectDate?.(toIso(selected));
		}
	});
	nextDayBtn.addEventListener('click', () => {
		if (onNextDay) onNextDay();
		else {
			selected = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate() + 1, 12, 0, 0, 0);
			viewYear = selected.getFullYear();
			viewMonth = selected.getMonth();
			render();
			onSelectDate?.(toIso(selected));
		}
	});
	todayBtn.addEventListener('click', () => {
		if (onToday) onToday();
		else todayDotBtn.click();
	});

	body.append(head, weekdays, grid);
	wrap.append(body, dayBar);
	render();

	return {
		el: wrap,
		setValue: (v) => {
			selected = parseLocal(v);
			viewYear = selected.getFullYear();
			viewMonth = selected.getMonth();
			viewMode = 'days';
			render();
		}
	};
}

/**
 * Create a standardized Thymer-native date/period navigator (`<  [label]  >  📅`)
 * matching Thymer's Journal day selector across all plugins.
 *
 * @param {{
 *   value?: string,
 *   label?: string,
 *   title?: string,
 *   isCurrent?: boolean,
 *   prevTitle?: string,
 *   nextTitle?: string,
 *   calendarTitle?: string,
 *   onPrev?: () => void,
 *   onNext?: () => void,
 *   onToday?: () => void,
 *   onSelectDate?: (isoDate: string) => void
 * }} opts
 * @returns {HTMLDivElement}
 */
export function createDateNavigator({
	value = '',
	label = 'Today',
	title = 'Jump to Today',
	isCurrent = false,
	prevTitle = 'Previous',
	nextTitle = 'Next',
	calendarTitle = 'Select date',
	onPrev,
	onNext,
	onToday,
	onSelectDate
} = {}) {
	const parseLocalIso = (raw) => {
		const m = String(raw || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
		if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
		return new Date();
	};
	const toLocalIso = (d) => {
		const y = d.getFullYear();
		const m = String(d.getMonth() + 1).padStart(2, '0');
		const day = String(d.getDate()).padStart(2, '0');
		return `${y}-${m}-${day}`;
	};

	const nav = document.createElement('div');
	nav.className = 'tui-date-nav';

	const prevBtn = createIconButton({
		icon: 'ti-chevron-left',
		variant: 'ghost',
		title: prevTitle,
		onClick: () => onPrev?.()
	});
	prevBtn.setAttribute('aria-label', prevTitle);

	const centerBtn = document.createElement('button');
	centerBtn.type = 'button';
	centerBtn.className = 'tui-btn tui-btn-ghost tui-date-nav-center';
	centerBtn.textContent = label;
	centerBtn.title = title;
	centerBtn.disabled = Boolean(isCurrent);
	centerBtn.addEventListener('click', () => onToday?.());

	const nextBtn = createIconButton({
		icon: 'ti-chevron-right',
		variant: 'ghost',
		title: nextTitle,
		onClick: () => onNext?.()
	});
	nextBtn.setAttribute('aria-label', nextTitle);

	const picker = createDateTimePicker({
		value: parseLocalIso(value),
		title: calendarTitle,
		includeTime: false,
		onChange: (nextIsoStr) => {
			if (!nextIsoStr || typeof onSelectDate !== 'function') return;
			const parsed = new Date(nextIsoStr);
			if (!Number.isNaN(parsed.getTime())) {
				onSelectDate(toLocalIso(parsed));
			}
		}
	});
	picker.el.className = `${picker.el.className ? `${picker.el.className} ` : ''}tui-date-nav-picker`;

	nav.append(prevBtn, centerBtn, nextBtn, picker.el);
	return nav;
}

/**
 * Interactive, digits-only HH:MM time range input (Start → End) styled like the day picker's time fields.
 * End time is only enabled once Start time is filled, and clears automatically if Start is cleared.
 * @param {{
 *   startTime?: string,
 *   endTime?: string,
 *   onChange?: (range: { startTime: string, endTime: string }) => void
 * }} [opts]
 */
export function createTimeRangeInput({ startTime = '', endTime = '', onChange = null } = {}) {
	const parseParts = (str) => {
		const m = String(str || '').trim().match(/^(\d{1,2}):(\d{1,2})$/);
		if (!m) return { h: '', m: '' };
		const hh = Math.max(0, Math.min(23, Number.parseInt(m[1], 10)));
		const mm = Math.max(0, Math.min(59, Number.parseInt(m[2], 10)));
		return { h: String(hh).padStart(2, '0'), m: String(mm).padStart(2, '0') };
	};

	const buildSegment = (initialVal, { label, showClock = false, onUpdate }) => {
		const box = document.createElement('div');
		box.className = 'tui-time-box';

		if (showClock) {
			const ic = document.createElement('i');
			ic.className = 'ti ti-clock tui-time-ic';
			ic.setAttribute('aria-hidden', 'true');
			box.appendChild(ic);
		}

		const parts = parseParts(initialVal);

		const hIn = document.createElement('input');
		hIn.type = 'text';
		hIn.inputMode = 'numeric';
		hIn.maxLength = 2;
		hIn.placeholder = 'HH';
		hIn.className = 'tui-time-seg';
		hIn.setAttribute('aria-label', `${label} hour`);
		hIn.value = parts.h;

		const sep = document.createElement('span');
		sep.className = 'tui-time-colon';
		sep.textContent = ':';

		const mIn = document.createElement('input');
		mIn.type = 'text';
		mIn.inputMode = 'numeric';
		mIn.maxLength = 2;
		mIn.placeholder = 'MM';
		mIn.className = 'tui-time-seg';
		mIn.setAttribute('aria-label', `${label} minute`);
		mIn.value = parts.m;

		const clearBtn = document.createElement('button');
		clearBtn.type = 'button';
		clearBtn.className = 'tui-time-clear';
		clearBtn.title = `Clear ${label.toLowerCase()} time`;
		clearBtn.setAttribute('aria-label', `Clear ${label.toLowerCase()} time`);
		clearBtn.textContent = '×';

		const getFormatted = () => {
			const hv = hIn.value.trim();
			const mv = mIn.value.trim();
			if (!hv && !mv) return '';
			const hh = Math.max(0, Math.min(23, Number.parseInt(hv || '0', 10) || 0));
			const mm = Math.max(0, Math.min(59, Number.parseInt(mv || '0', 10) || 0));
			return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
		};

		const syncFilledClass = () => {
			const hasAny = Boolean(hIn.value.trim() || mIn.value.trim());
			box.classList.toggle('is-filled', hasAny);
		};

		const commit = () => {
			const hv = hIn.value.trim();
			const mv = mIn.value.trim();
			if (!hv && !mv) {
				syncFilledClass();
				onUpdate('');
				return;
			}
			const hh = Math.max(0, Math.min(23, Number.parseInt(hv || '0', 10) || 0));
			const mm = Math.max(0, Math.min(59, Number.parseInt(mv || '0', 10) || 0));
			hIn.value = String(hh).padStart(2, '0');
			mIn.value = String(mm).padStart(2, '0');
			syncFilledClass();
			onUpdate(`${hIn.value}:${mIn.value}`);
		};

		const handleNumericInput = (inp, maxVal, nextEl = null) => {
			const digits = inp.value.replace(/\D/g, '').slice(0, 2);
			inp.value = digits;
			syncFilledClass();
			if (digits.length === 2) {
				const num = Number.parseInt(digits, 10);
				if (num > maxVal) inp.value = String(maxVal).padStart(2, '0');
				if (nextEl) {
					nextEl.focus();
					nextEl.select();
				}
			}
			if (hIn.value.length === 2 && mIn.value.length === 2) {
				onUpdate(getFormatted());
			} else if (!hIn.value && !mIn.value) {
				onUpdate('');
			}
		};

		const handleStepKey = (ev, inp, maxVal, prevEl = null) => {
			if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
				ev.preventDefault();
				const delta = ev.key === 'ArrowUp' ? 1 : -1;
				const cur = Number.parseInt(inp.value || '0', 10) || 0;
				const next = (cur + delta + (maxVal + 1)) % (maxVal + 1);
				inp.value = String(next).padStart(2, '0');
				if (inp === hIn && !mIn.value) mIn.value = '00';
				if (inp === mIn && !hIn.value) hIn.value = '00';
				syncFilledClass();
				onUpdate(getFormatted());
			} else if (ev.key === 'Backspace' && !inp.value && prevEl) {
				ev.preventDefault();
				prevEl.focus();
			} else if (ev.key === 'Enter') {
				ev.preventDefault();
				commit();
				inp.blur();
			}
		};

		hIn.addEventListener('input', () => handleNumericInput(hIn, 23, mIn));
		mIn.addEventListener('input', () => handleNumericInput(mIn, 59, null));
		hIn.addEventListener('keydown', (ev) => handleStepKey(ev, hIn, 23, null));
		mIn.addEventListener('keydown', (ev) => handleStepKey(ev, mIn, 59, hIn));

		box.addEventListener('focusout', (ev) => {
			if (!box.contains(ev.relatedTarget)) commit();
		});

		clearBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			hIn.value = '';
			mIn.value = '';
			syncFilledClass();
			onUpdate('');
		});

		box.append(hIn, sep, mIn, clearBtn);
		syncFilledClass();

		return {
			el: box,
			getValue: getFormatted,
			setDisabled: (disabled) => {
				box.classList.toggle('is-disabled', disabled);
				hIn.disabled = disabled;
				mIn.disabled = disabled;
				clearBtn.disabled = disabled;
				if (disabled) {
					hIn.value = '';
					mIn.value = '';
					syncFilledClass();
				}
			}
		};
	};

	let curStart = parseParts(startTime).h ? `${parseParts(startTime).h}:${parseParts(startTime).m}` : '';
	let curEnd = curStart && parseParts(endTime).h ? `${parseParts(endTime).h}:${parseParts(endTime).m}` : '';

	const wrap = document.createElement('div');
	wrap.className = 'tui-time-range';

	const emit = () => {
		onChange?.({ startTime: curStart, endTime: curEnd });
	};

	let endSeg = null;
	const startSeg = buildSegment(curStart, {
		label: 'Start',
		showClock: true,
		onUpdate: (nextStart) => {
			const prevStart = curStart;
			curStart = nextStart;
			if (!curStart) {
				curEnd = '';
				endSeg?.setDisabled(true);
			} else {
				endSeg?.setDisabled(false);
			}
			if (curStart !== prevStart) emit();
		}
	});

	const arrow = document.createElement('span');
	arrow.className = 'tui-time-sep';
	arrow.textContent = '→';

	endSeg = buildSegment(curEnd, {
		label: 'End',
		showClock: false,
		onUpdate: (nextEnd) => {
			if (!curStart) return;
			if (nextEnd !== curEnd) {
				curEnd = nextEnd;
				emit();
			}
		}
	});
	endSeg.setDisabled(!curStart);

	wrap.append(startSeg.el, arrow, endSeg.el);

	return {
		el: wrap,
		getStartTime: () => curStart,
		getEndTime: () => (curStart ? curEnd : ''),
		getValues: () => ({ startTime: curStart, endTime: curStart ? curEnd : '' })
	};
}
