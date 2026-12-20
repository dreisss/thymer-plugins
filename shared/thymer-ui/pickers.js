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

/**
 * Position a fixed popover relative to a trigger element with viewport clamping.
 */
function positionPopover(popover, triggerEl, minWidth = 0) {
	const rect = triggerEl.getBoundingClientRect();
	const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
	const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

	popover.style.minWidth = `${Math.max(minWidth, Math.round(rect.width))}px`;
	popover.style.left = `${Math.round(rect.left)}px`;
	popover.style.top = `${Math.round(rect.bottom + 4)}px`;

	const popRect = popover.getBoundingClientRect();
	let left = rect.left;
	let top = rect.bottom + 4;

	if (left + popRect.width > vw - 12) {
		left = Math.max(12, rect.right - popRect.width);
	}
	if (top + popRect.height > vh - 12 && rect.top - popRect.height - 4 > 12) {
		top = rect.top - popRect.height - 4;
	}

	popover.style.left = `${Math.round(Math.max(12, left))}px`;
	popover.style.top = `${Math.round(Math.max(12, top))}px`;
}

/**
 * Mount a floating popover with automatic outside-click & Escape dismissal.
 */
function mountPopover(popover, triggerEl, { minWidth = 0 } = {}) {
	closeActivePopover();
	document.body.appendChild(popover);
	positionPopover(popover, triggerEl, minWidth);

	const onPointerDown = (ev) => {
		if (popover.contains(ev.target) || triggerEl.contains(ev.target)) return;
		closeActivePopover();
	};
	const onKeyDown = (ev) => {
		if (ev.key === 'Escape') {
			ev.preventDefault();
			ev.stopPropagation();
			closeActivePopover({ restoreFocus: true });
		}
	};

	const onResize = () => {
		closeActivePopover();
	};

	const timerId = setTimeout(() => {
		document.addEventListener('pointerdown', onPointerDown, true);
		document.addEventListener('keydown', onKeyDown, true);
		if (typeof window !== 'undefined') {
			window.addEventListener('resize', onResize, { passive: true });
		}
	}, 0);

	activePopoverTrigger = triggerEl;
	activePopoverCleanup = () => {
		clearTimeout(timerId);
		document.removeEventListener('pointerdown', onPointerDown, true);
		document.removeEventListener('keydown', onKeyDown, true);
		if (typeof window !== 'undefined') {
			window.removeEventListener('resize', onResize);
		}
		popover.remove();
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
		searchInput.focus();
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

		const searchInput = document.createElement('input');
		searchInput.type = 'text';
		searchInput.className = 'tui-icon-search';
		searchInput.placeholder = 'Search icons…';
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

		const list = document.createElement('div');
		list.className = 'tui-icon-list tui-scroll';
		pop.appendChild(list);

		let matches = [];
		let hiIndex = 0;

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

		const renderList = () => {
			list.innerHTML = '';
			const q = searchInput.value.trim().toLowerCase();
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
				const isCur = currentIcon === item.value;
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
					pickIcon(item.value);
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
							<span class="tui-select-opt-icon">${renderIconHtml(raw, fallbackIcon)}</span>
							<span>Use "${escapeHtml(raw)}"</span>
						</span>
					`;
					customBtn.addEventListener('click', (clickEv) => {
						clickEv.preventDefault();
						clickEv.stopPropagation();
						pickIcon(raw);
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
				if (matches[hiIndex]) pickIcon(matches[hiIndex].value);
				else if (isCustomIconToken(searchInput.value)) pickIcon(searchInput.value.trim());
			}
		});

		renderList();
		mountPopover(pop, trigger, { minWidth: 268 });
		searchInput.focus();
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

		const searchInput = document.createElement('input');
		searchInput.type = 'text';
		searchInput.className = 'tui-icon-search';
		searchInput.placeholder = 'Search icons…';

		const pickValue = (nextVal) => {
			const clean = String(nextVal || '').trim() || fallback;
			const changed = clean !== current;
			current = clean;
			renderPreview();
			closeActivePopover();
			if (changed && typeof onChange === 'function') onChange(current);
		};

		const list = document.createElement('div');
		list.className = 'tui-icon-list tui-scroll';

		let matches = [];
		let hiIndex = 0;

		const renderList = () => {
			list.innerHTML = '';
			const q = searchInput.value.trim().toLowerCase();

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
				const isCur = current === item.value;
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
					pickValue(item.value);
				});
				list.appendChild(btn);
			});

			// Allow applying any custom Tabler class (`ti-*`) or emoji directly if not in list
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
						pickValue(raw);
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
				if (matches[hiIndex]) pickValue(matches[hiIndex].value);
				else if (isCustomIconToken(searchInput.value)) pickValue(searchInput.value.trim());
			}
		});

		renderList();
		pop.append(searchInput, list);
		mountPopover(pop, trigger, { minWidth: 256 });
		searchInput.focus();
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
