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
	{ value: 'ti-building-bank', label: 'Bank / Finance', keywords: 'money' },
	{ value: 'ti-chart-bar', label: 'Bar chart', keywords: 'stats analytics' },
	{ value: 'ti-barbell', label: 'Barbell / Weight', keywords: 'gym workout exercise fitness' },
	{ value: 'ti-basket', label: 'Basket', keywords: 'groceries shop' },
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
	{ value: 'ti-soup', label: 'Bowl / Soup / Food', keywords: 'meal eat dinner' },
	{ value: 'ti-box', label: 'Box', keywords: 'package organize' },
	{ value: 'ti-brain', label: 'Brain / Mental', keywords: 'mind focus think meditation' },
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
	{ value: 'ti-luggage', label: 'Luggage', keywords: 'trip travel' },
	{ value: 'ti-lungs', label: 'Lungs', keywords: 'breathing meditation cardio' },
	{ value: 'ti-mail', label: 'Mail', keywords: 'email inbox' },
	{ value: 'ti-map', label: 'Map', keywords: 'explore travel' },
	{ value: 'ti-math', label: 'Math', keywords: 'study numbers' },
	{ value: 'ti-award', label: 'Medal / Achievement', keywords: 'reward win' },
	{ value: 'ti-mood-smile', label: 'Mood', keywords: 'happy feeling' },
	{ value: 'ti-moon', label: 'Moon / Night', keywords: 'evening sleep' },
	{ value: 'ti-music', label: 'Music', keywords: 'song instrument play' },
	{ value: 'ti-notebook', label: 'Notebook / Journal', keywords: 'diary write bujo' },
	{ value: 'ti-notes', label: 'Notes', keywords: 'write memo' },
	{ value: 'ti-package', label: 'Package', keywords: 'delivery box' },
	{ value: 'ti-palette', label: 'Palette / Art', keywords: 'creative draw design' },
	{ value: 'ti-paperclip', label: 'Paperclip', keywords: 'attachment' },
	{ value: 'ti-paw', label: 'Paw', keywords: 'pet animal' },
	{ value: 'ti-pencil', label: 'Pencil', keywords: 'write edit draw' },
	{ value: 'ti-phone', label: 'Phone call', keywords: 'call family friends' },
	{ value: 'ti-pill', label: 'Pill / Vitamins', keywords: 'medicine supplement health' },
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
	{ value: 'ti-shopping-cart', label: 'Shopping Cart', keywords: 'groceries buy' },
	{ value: 'ti-sparkles', label: 'Sparkles / Memory', keywords: 'highlight special' },
	{ value: 'ti-stack', label: 'Stack', keywords: 'layers organize' },
	{ value: 'ti-star', label: 'Star', keywords: 'favorite goal' },
	{ value: 'ti-sun', label: 'Sun / Day', keywords: 'morning afternoon daytime' },
	{ value: 'ti-sunrise', label: 'Sunrise', keywords: 'early morning' },
	{ value: 'ti-sunset', label: 'Sunset', keywords: 'evening dusk' },
	{ value: 'ti-table', label: 'Table', keywords: 'tracker data' },
	{ value: 'ti-tag', label: 'Tag', keywords: 'label category' },
	{ value: 'ti-target', label: 'Target / Goals', keywords: 'aim focus' },
	{ value: 'ti-users-group', label: 'Team / Group', keywords: 'collaboration people' },
	{ value: 'ti-tent', label: 'Tent / Camping', keywords: 'outdoor nature' },
	{ value: 'ti-letter-t', label: 'Text', keywords: 'note write' },
	{ value: 'ti-ticket', label: 'Ticket', keywords: 'event movie' },
	{ value: 'ti-tools', label: 'Tools / Project', keywords: 'build fix diy' },
	{ value: 'ti-train', label: 'Train', keywords: 'commute travel' },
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
export function createSelect({ value, options = [], onChange, disabled = false, title = '', header = '', minWidth = 160 }) {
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
		const found = options.find((o) => o.value === current) || options[0];
		if (!found) {
			contentSpan.textContent = '';
			return;
		}
		current = found.value;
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

		const renderMenu = () => {
			menu.innerHTML = '';
			const q = searchInput.value.trim().toLowerCase();
			filtered = q
				? options.filter((o) => String(o.label || '').toLowerCase().includes(q))
				: [...options];
			if (hiIndex >= filtered.length) hiIndex = Math.max(0, filtered.length - 1);

			if (filtered.length === 0) {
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
		};

		searchInput.addEventListener('input', () => {
			hiIndex = 0;
			renderMenu();
		});
		searchInput.addEventListener('keydown', (keyEv) => {
			if (keyEv.key === 'ArrowDown') {
				keyEv.preventDefault();
				keyEv.stopPropagation();
				if (filtered.length > 0) {
					hiIndex = (hiIndex + 1) % filtered.length;
					renderMenu();
					menu.children[hiIndex]?.scrollIntoView?.({ block: 'nearest' });
				}
			} else if (keyEv.key === 'ArrowUp') {
				keyEv.preventDefault();
				keyEv.stopPropagation();
				if (filtered.length > 0) {
					hiIndex = (hiIndex - 1 + filtered.length) % filtered.length;
					renderMenu();
					menu.children[hiIndex]?.scrollIntoView?.({ block: 'nearest' });
				}
			} else if (keyEv.key === 'Enter') {
				keyEv.preventDefault();
				keyEv.stopPropagation();
				if (filtered[hiIndex]) choose(filtered[hiIndex]);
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
 * Create a Thymer-native date & time picker (`[📅 Dec 21, 2026 · 06:30 ↕]`)
 * with a custom calendar month grid + HH:MM time inputs inside a themed popover.
 * Avoids raw browser `<input type="date">`, `<input type="time">`, and `<input type="datetime-local">`.
 *
 * @param {{
 *   value?: string|Date,
 *   title?: string,
 *   onChange?: (nextIso: string) => void
 * }} opts
 * @returns {{el: HTMLButtonElement, getValue: () => string, setValue: (v: string|Date) => void}}
 */
export function createDateTimePicker({ value = '', title = 'Choose date & time', includeTime = true, onChange } = {}) {
	const parseDate = (v) => {
		const d = v instanceof Date ? new Date(v.getTime()) : (v ? new Date(v) : new Date());
		return Number.isNaN(d.getTime()) ? new Date() : d;
	};
	const pad2 = (n) => String(n).padStart(2, '0');
	const formatDisplay = (d) => {
		const month = d.toLocaleDateString('en-US', { month: 'short' });
		if (!includeTime) return `${month} ${d.getDate()}, ${d.getFullYear()}`;
		return `${month} ${d.getDate()}, ${d.getFullYear()} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
	};

	let current = parseDate(value);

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
		labelSpan.innerHTML = `<span class="tui-select-opt-icon"><i class="ti ti-calendar-event" aria-hidden="true"></i></span><span>${escapeHtml(formatDisplay(current))}</span>`;
	};
	renderTrigger();

	const commit = (nextDate) => {
		current = new Date(nextDate.getTime());
		renderTrigger();
		if (typeof onChange === 'function') onChange(current.toISOString());
	};

	trigger.addEventListener('click', (ev) => {
		ev.preventDefault();
		ev.stopPropagation();

		let viewYear = current.getFullYear();
		let viewMonth = current.getMonth();

		const pop = document.createElement('div');
		pop.className = 'tui-popover tui-dt-popover';
		pop.setAttribute('role', 'dialog');
		pop.setAttribute('aria-label', title);

		const head = document.createElement('div');
		head.className = 'tui-dt-head';

		const prevBtn = createIconButton({
			icon: 'ti-chevron-left',
			variant: 'ghost',
			title: 'Previous month',
			onClick: () => {
				viewMonth--;
				if (viewMonth < 0) { viewMonth = 11; viewYear--; }
				renderCalendar();
			}
		});

		const monthLabel = document.createElement('span');
		monthLabel.className = 'tui-dt-month';

		const nextBtn = createIconButton({
			icon: 'ti-chevron-right',
			variant: 'ghost',
			title: 'Next month',
			onClick: () => {
				viewMonth++;
				if (viewMonth > 11) { viewMonth = 0; viewYear++; }
				renderCalendar();
			}
		});

		head.append(prevBtn, monthLabel, nextBtn);

		const weekdays = document.createElement('div');
		weekdays.className = 'tui-dt-weekdays';
		for (const wd of ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']) {
			const w = document.createElement('span');
			w.className = 'tui-dt-weekday';
			w.textContent = wd;
			weekdays.appendChild(w);
		}

		const grid = document.createElement('div');
		grid.className = 'tui-dt-grid';

		const renderCalendar = () => {
			const firstOfMonth = new Date(viewYear, viewMonth, 1);
			monthLabel.textContent = firstOfMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
			grid.innerHTML = '';

			const today = new Date();
			const startDow = firstOfMonth.getDay();
			const startCell = new Date(viewYear, viewMonth, 1 - startDow);

			for (let i = 0; i < 42; i++) {
				const cellDate = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i);
				const isOutside = cellDate.getMonth() !== viewMonth;
				const isSelected =
					cellDate.getFullYear() === current.getFullYear() &&
					cellDate.getMonth() === current.getMonth() &&
					cellDate.getDate() === current.getDate();
				const isToday =
					cellDate.getFullYear() === today.getFullYear() &&
					cellDate.getMonth() === today.getMonth() &&
					cellDate.getDate() === today.getDate();

				const btn = document.createElement('button');
				btn.type = 'button';
				btn.className = `tui-dt-day${isOutside ? ' is-outside' : ''}${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`;
				btn.textContent = String(cellDate.getDate());
				btn.addEventListener('click', (clickEv) => {
					clickEv.preventDefault();
					clickEv.stopPropagation();
					const next = new Date(
						cellDate.getFullYear(),
						cellDate.getMonth(),
						cellDate.getDate(),
						current.getHours(),
						current.getMinutes(),
						0,
						0
					);
					viewYear = next.getFullYear();
					viewMonth = next.getMonth();
					commit(next);
					if (!includeTime) {
						closeActivePopover({ restoreFocus: true });
					} else {
						renderCalendar();
					}
				});
				grid.appendChild(btn);
			}
		};

		const timeRow = document.createElement('div');
		timeRow.className = 'tui-dt-time';

		const timeLbl = document.createElement('span');
		timeLbl.className = 'tui-dt-time-label';
		timeLbl.textContent = 'Time';

		const timeFields = document.createElement('div');
		timeFields.className = 'tui-dt-time-fields';

		const hourIn = document.createElement('input');
		hourIn.type = 'number';
		hourIn.min = '0';
		hourIn.max = '23';
		hourIn.className = 'tui-input tui-dt-time-input';
		hourIn.value = pad2(current.getHours());
		hourIn.setAttribute('aria-label', 'Hours');

		const colon = document.createElement('span');
		colon.textContent = ':';
		colon.style.color = 'var(--text-muted)';

		const minIn = document.createElement('input');
		minIn.type = 'number';
		minIn.min = '0';
		minIn.max = '59';
		minIn.className = 'tui-input tui-dt-time-input';
		minIn.value = pad2(current.getMinutes());
		minIn.setAttribute('aria-label', 'Minutes');

		const syncTimeFromInputs = () => {
			const h = Math.max(0, Math.min(23, Number.parseInt(hourIn.value, 10) || 0));
			const m = Math.max(0, Math.min(59, Number.parseInt(minIn.value, 10) || 0));
			const next = new Date(current.getTime());
			next.setHours(h, m, 0, 0);
			commit(next);
		};
		hourIn.addEventListener('change', () => {
			syncTimeFromInputs();
			hourIn.value = pad2(current.getHours());
		});
		minIn.addEventListener('change', () => {
			syncTimeFromInputs();
			minIn.value = pad2(current.getMinutes());
		});

		timeFields.append(hourIn, colon, minIn);
		timeRow.append(timeLbl, timeFields);

		const foot = document.createElement('div');
		foot.className = 'tui-dt-foot';

		const nowBtn = document.createElement('button');
		nowBtn.type = 'button';
		nowBtn.className = 'tui-btn tui-btn-ghost';
		nowBtn.textContent = includeTime ? 'Now' : 'Today';
		nowBtn.addEventListener('click', (clickEv) => {
			clickEv.preventDefault();
			clickEv.stopPropagation();
			const now = new Date();
			now.setSeconds(0, 0);
			viewYear = now.getFullYear();
			viewMonth = now.getMonth();
			hourIn.value = pad2(now.getHours());
			minIn.value = pad2(now.getMinutes());
			commit(now);
			if (!includeTime) {
				closeActivePopover({ restoreFocus: true });
			} else {
				renderCalendar();
			}
		});

		const doneBtn = document.createElement('button');
		doneBtn.type = 'button';
		doneBtn.className = 'tui-btn tui-btn-primary';
		doneBtn.textContent = 'Done';
		doneBtn.addEventListener('click', (clickEv) => {
			clickEv.preventDefault();
			clickEv.stopPropagation();
			if (includeTime) syncTimeFromInputs();
			closeActivePopover({ restoreFocus: true });
		});

		foot.append(nowBtn, doneBtn);
		if (includeTime) {
			pop.append(head, weekdays, grid, timeRow, foot);
		} else {
			pop.append(head, weekdays, grid, foot);
		}
		renderCalendar();
		mountPopover(pop, trigger, { minWidth: 268 });
	});

	return {
		el: trigger,
		getValue: () => current.toISOString(),
		setValue: (v) => {
			current = parseDate(v);
			renderTrigger();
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
