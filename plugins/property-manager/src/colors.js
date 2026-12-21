/**
 * Bidirectional mapping between Thymer's numeric ENUM_COLORS ("0".."14")
 * and CSS token names used by shared/thymer-ui pickers.
 */

export const THYMER_ENUM_COLORS = [
	{ code: '0', name: 'red' },
	{ code: '1', name: 'orange' },
	{ code: '14', name: 'yellow' },
	{ code: '2', name: 'green' },
	{ code: '10', name: 'teal' },
	{ code: '3', name: 'cyan' },
	{ code: '11', name: 'sky' },
	{ code: '4', name: 'blue' },
	{ code: '12', name: 'indigo' },
	{ code: '5', name: 'purple' },
	{ code: '7', name: 'fuchsia' },
	{ code: '6', name: 'pink' },
	{ code: '8', name: 'rose' },
	{ code: '9', name: 'stone' },
	{ code: '13', name: 'zinc' }
];

export const ALL_ENUM_COLOR_NAMES = THYMER_ENUM_COLORS.map((c) => c.name);

const CODE_TO_NAME = new Map(THYMER_ENUM_COLORS.map((c) => [c.code, c.name]));
const NAME_TO_CODE = new Map(THYMER_ENUM_COLORS.map((c) => [c.name, c.code]));

/**
 * Convert a Thymer choice color code ("0".."14") or color name to a CSS color name.
 * Defaults to 'zinc' when empty or unrecognized.
 * @param {string|number|null|undefined} raw
 * @returns {string}
 */
export function enumCodeToName(raw) {
	if (raw === null || raw === undefined) return 'zinc';
	const str = String(raw).trim().toLowerCase();
	if (!str) return 'zinc';
	if (CODE_TO_NAME.has(str)) return CODE_TO_NAME.get(str);
	if (NAME_TO_CODE.has(str)) return str;
	return 'zinc';
}

/**
 * Convert a CSS color name (or already-numeric code) to Thymer's numeric ENUM_COLORS code.
 * @param {string|number|null|undefined} raw
 * @returns {string}
 */
export function enumNameToCode(raw) {
	if (raw === null || raw === undefined) return '13';
	const str = String(raw).trim().toLowerCase();
	if (!str) return '13';
	if (NAME_TO_CODE.has(str)) return NAME_TO_CODE.get(str);
	if (CODE_TO_NAME.has(str)) return str;
	return '13';
}
