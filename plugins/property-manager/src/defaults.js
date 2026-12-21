/**
 * Pure Default Values engine (browser-independent ES module).
 *
 * Applies configured default property values when a new record is created in a
 * matching collection, never overwriting values that are already populated.
 */

export const DATE_DEFAULT_PRESETS = [
	{ value: 'today', label: 'Today (date only)', icon: 'ti-calendar' },
	{ value: 'now', label: 'Now (date & time)', icon: 'ti-clock' }
];

/**
 * Determine if a PluginProperty already has a non-empty value.
 *
 * @param {any} prop
 * @param {string} fieldType
 * @returns {boolean}
 */
export function isPropertyPopulated(prop, fieldType) {
	if (!prop) return false;
	try {
		if (fieldType === 'choice') {
			const selected = prop.selectedChoices?.();
			if (Array.isArray(selected) && selected.length > 0) return true;
			return Boolean(prop.choice?.());
		}
		if (fieldType === 'number') {
			const n = prop.number?.();
			return n !== null && n !== undefined && !Number.isNaN(n);
		}
		if (fieldType === 'datetime') {
			return Boolean(prop.datetime?.() || prop.text?.());
		}
		const texts = prop.texts?.();
		if (Array.isArray(texts) && texts.some((t) => String(t || '').trim() !== '')) {
			return true;
		}
		const txt = prop.text?.();
		return txt !== null && txt !== undefined && String(txt).trim() !== '';
	} catch {
		return false;
	}
}

/**
 * Apply matching enabled default rules to a newly created PluginRecord.
 *
 * @param {any} record - PluginRecord
 * @param {string} collectionGuid
 * @param {{ enabled: boolean, rules: object[] }} defaultsConfig
 * @param {{ DateTimeClass?: any, now?: Date }} [env]
 * @returns {number} Count of properties populated
 */
export function applyDefaultRulesToRecord(record, collectionGuid, defaultsConfig, env = {}) {
	if (!record || !collectionGuid || !defaultsConfig?.enabled) return 0;
	const rules = (defaultsConfig.rules || []).filter(
		(r) => r && r.enabled !== false && r.collectionGuid === collectionGuid
	);
	if (rules.length === 0) return 0;

	const DateTimeCtor = env.DateTimeClass || (typeof DateTime !== 'undefined' ? DateTime : null);
	const now = env.now || new Date();
	let applied = 0;

	for (const rule of rules) {
		const rawVal = rule.value;
		if (rawVal === '' || rawVal === null || rawVal === undefined) continue;

		const prop =
			(rule.fieldLabel && record.prop?.(rule.fieldLabel)) ||
			(rule.fieldId && record.prop?.(rule.fieldId)) ||
			null;
		if (!prop) continue;
		if (isPropertyPopulated(prop, rule.fieldType)) continue;

		try {
			if (rule.fieldType === 'choice') {
				if (typeof prop.setChoice === 'function') {
					prop.setChoice(String(rawVal));
				} else {
					prop.set(String(rawVal));
				}
				applied++;
			} else if (rule.fieldType === 'number') {
				const num = Number(rawVal);
				if (!Number.isNaN(num)) {
					prop.set(num);
					applied++;
				}
			} else if (rule.fieldType === 'datetime') {
				if (DateTimeCtor) {
					const dt =
						rawVal === 'today'
							? DateTimeCtor.dateOnly(now.getFullYear(), now.getMonth(), now.getDate())
							: new DateTimeCtor(now);
					prop.set(dt.value());
					applied++;
				} else if (typeof prop.setFromDate === 'function') {
					prop.setFromDate(now);
					applied++;
				}
			} else if (rule.fieldType === 'hashtag') {
				const tags = String(rawVal)
					.split(',')
					.map((s) => s.trim())
					.filter(Boolean);
				if (tags.length > 0) {
					prop.set(tags.length === 1 ? tags[0] : tags);
					applied++;
				}
			} else {
				prop.set(String(rawVal));
				applied++;
			}
		} catch (err) {
			console.error('[Property Manager] Failed to apply default rule:', rule.fieldLabel, err);
		}
	}

	return applied;
}
