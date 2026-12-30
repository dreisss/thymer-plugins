/**
 * Renders and manages the dedicated collapsible "Activities" section inside each
 * daily Journal (BuJo) page — organized by periods of the day (e.g. Morning,
 * After lunch, Before night, Night) sharing a unified Activity Tag pool + daily Memory.
 */

import {
	getVisiblePeriodsForDay,
	computeActivitiesProgress
} from './schema.js';
import {
	renderSelectTriggerContent,
	openSelectDropdown
} from './pill-select.js';
import { setIconContent, escapeHtml } from '../../../shared/thymer-ui/index.js';

/**
 * Create the collapsible Activities DOM section for a Journal day record.
 *
 * @param {{
 *   recordGuid: string,
 *   catalog: any,
 *   activities: Record<string, string[]>,
 *   memory: string,
 *   collapsed: boolean,
 *   onToggleSection: () => void,
 *   onPeriodChange: (periodId: string, tagIds: string[]) => void,
 *   onMemoryChange: (nextMemory: string) => void,
 *   onAddActivityTag: (label: string) => Promise<{id: string, label: string, color: string} | null>,
 *   onOpenManage: () => void
 * }} opts
 * @returns {HTMLElement}
 */
export function createActivitiesSection(opts) {
	const {
		recordGuid,
		dayIso = null,
		catalog,
		collapsed,
		onToggleSection,
		onPeriodChange,
		onMemoryChange,
		onAddActivityTag,
		onDropdownClose,
		onOpenManage,
		onOpenReports
	} = opts;

	let showAllDays = false;
	let currentMemory = typeof opts.memory === 'string' ? opts.memory : '';

	const activitiesMap = {};
	for (const [k, v] of Object.entries(opts.activities || {})) {
		if (Array.isArray(v)) activitiesMap[k] = [...v];
	}

	const container = document.createElement('div');
	container.className = 'tht-container tht-activities-container';
	if (collapsed) container.classList.add('is-collapsed');
	container.dataset.recordGuid = recordGuid;

	// Header matching Tracker & Upcoming
	const header = document.createElement('div');
	header.className = 'tht-header';

	const toggleBtn = document.createElement('button');
	toggleBtn.type = 'button';
	toggleBtn.className = 'tht-toggle';

	const caret = document.createElement('span');
	caret.className = 'tht-caret';
	caret.setAttribute('aria-hidden', 'true');

	const titleSpan = document.createElement('span');
	titleSpan.textContent = 'Activities';

	const badge = document.createElement('span');
	badge.className = 'tht-badge';

	const refreshBadge = () => {
		const { filled, total } = computeActivitiesProgress(catalog, activitiesMap, dayIso);
		if (total === 0) {
			badge.style.display = 'none';
			return;
		}
		badge.style.display = '';
		badge.textContent = `${filled}/${total}`;
		badge.classList.toggle('is-complete', filled === total && total > 0);
	};
	refreshBadge();

	toggleBtn.append(caret, titleSpan, badge);
	toggleBtn.addEventListener('click', (ev) => {
		ev.preventDefault();
		ev.stopPropagation();
		container.classList.toggle('is-collapsed');
		onToggleSection();
	});

	const actions = document.createElement('div');
	actions.className = 'tht-header-actions';

	const filterBtn = document.createElement('button');
	filterBtn.type = 'button';
	filterBtn.className = 'tht-filter-chip';
	filterBtn.textContent = 'Scheduled';
	filterBtn.title = 'Toggle between periods scheduled for this day and all active periods';
	actions.appendChild(filterBtn);

	if (typeof onOpenReports === 'function') {
		const reportsBtn = document.createElement('button');
		reportsBtn.type = 'button';
		reportsBtn.className = 'tht-icon-btn';
		reportsBtn.title = 'Activities & memories report';
		reportsBtn.setAttribute('aria-label', 'Activities & memories report');
		reportsBtn.innerHTML = '<i class="ti ti-chart-bar" aria-hidden="true"></i>';
		reportsBtn.addEventListener('click', (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			onOpenReports();
		});
		actions.appendChild(reportsBtn);
	}

	const manageBtn = document.createElement('button');
	manageBtn.type = 'button';
	manageBtn.className = 'tht-icon-btn';
	manageBtn.title = 'Manage periods & activities';
	manageBtn.setAttribute('aria-label', 'Manage periods & activities');
	manageBtn.innerHTML = '<i class="ti ti-settings" aria-hidden="true"></i>';
	manageBtn.addEventListener('click', (ev) => {
		ev.preventDefault();
		ev.stopPropagation();
		onOpenManage();
	});

	actions.appendChild(manageBtn);
	header.append(toggleBtn, actions);

	const body = document.createElement('div');
	body.className = 'tht-body';

	const allTags = catalog?.activities?.tags || [];
	const getActiveTags = () => allTags.filter((t) => t.active !== false);

	const renderBody = () => {
		body.innerHTML = '';
		const periods = getVisiblePeriodsForDay(catalog, activitiesMap, dayIso, showAllDays);

		if (periods.length === 0 && !catalog?.activities?.showMemory) {
			const empty = document.createElement('div');
			empty.className = 'tht-empty-hint';
			empty.textContent = showAllDays ? 'No active periods.' : 'No periods scheduled for this day.';
			body.appendChild(empty);
			return;
		}

		const rowsWrap = document.createElement('div');
		rowsWrap.className = 'tht-group-rows';
		rowsWrap.style.paddingLeft = '6px';

		for (const period of periods) {
			const row = document.createElement('div');
			row.className = 'tht-row tht-period-row';
			row.dataset.color = period.color || 'blue';
			if (!period.active) row.classList.add('is-archived');

			const label = document.createElement('div');
			label.className = 'tht-label';

			const icon = document.createElement('span');
			icon.className = 'tht-period-icon';
			icon.dataset.color = period.color || 'blue';
			setIconContent(icon, period.icon);

			const name = document.createElement('span');
			name.className = 'tht-habit-name';
			name.textContent = period.name;
			name.title = period.name;

			label.append(icon, name);
			if (period.time) {
				const timeTag = document.createElement('span');
				timeTag.className = 'tht-time-chip';
				timeTag.innerHTML = `<i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(period.time)}</span>`;
				label.appendChild(timeTag);
			}
			if (!period.active) {
				const archived = document.createElement('span');
				archived.className = 'tht-archived-tag';
				archived.textContent = 'archived';
				label.appendChild(archived);
			}

			const control = document.createElement('div');
			control.className = 'tht-control';

			const trigger = document.createElement('button');
			trigger.type = 'button';
			trigger.className = 'tht-select-trigger';

			const displayDescriptor = { type: 'multiselect', options: allTags };
			const removeTag = (tagId) => {
				const cur = Array.isArray(activitiesMap[period.id]) ? activitiesMap[period.id] : [];
				const nextIds = cur.filter((id) => id !== tagId);
				activitiesMap[period.id] = nextIds;
				refreshBadge();
				renderSelectTriggerContent(trigger, { type: 'multiselect', options: allTags }, nextIds, removeTag);
				onPeriodChange(period.id, nextIds);
			};

			renderSelectTriggerContent(trigger, displayDescriptor, activitiesMap[period.id] || [], removeTag);

			trigger.addEventListener('click', (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				const dropdownDescriptor = {
					id: period.id,
					type: 'multiselect',
					options: getActiveTags()
				};
				openSelectDropdown({
					triggerEl: trigger,
					habit: dropdownDescriptor,
					getValue: () => activitiesMap[period.id] || [],
					onChangeValue: (nextIds) => {
						activitiesMap[period.id] = nextIds;
						refreshBadge();
						renderSelectTriggerContent(trigger, { type: 'multiselect', options: allTags }, nextIds, removeTag);
						onPeriodChange(period.id, nextIds);
					},
					onAddOption: async (_id, labelText) => {
						const created = await onAddActivityTag(labelText);
						if (created) {
							const idx = allTags.findIndex((t) => t.id === created.id);
							if (idx >= 0) allTags[idx] = created;
							else allTags.push(created);
						}
						return created;
					},
					onClose: onDropdownClose
				});
			});

			control.appendChild(trigger);
			row.append(label, control);
			rowsWrap.appendChild(row);
		}

		// Optional daily Memory row (auto-growing multiline textarea)
		if (catalog?.activities?.showMemory !== false) {
			const memRow = document.createElement('div');
			memRow.className = 'tht-row tht-memory-row';

			const label = document.createElement('div');
			label.className = 'tht-label';
			label.innerHTML = '<span class="tht-habit-icon"><i class="ti ti-sparkles" aria-hidden="true"></i></span><span class="tht-habit-name">Memory</span>';

			const control = document.createElement('div');
			control.className = 'tht-control';

			const textarea = document.createElement('textarea');
			textarea.className = 'tht-text-input tht-memory-textarea';
			textarea.rows = 1;
			textarea.placeholder = 'Add a memory…';
			textarea.value = currentMemory;
			textarea.setAttribute('aria-label', 'Memory');

			const autoResize = () => {
				textarea.style.height = 'auto';
				if (textarea.scrollHeight > 0) {
					textarea.style.height = `${textarea.scrollHeight}px`;
				}
			};

			let memTimer = null;
			const flushMemory = () => {
				if (memTimer) { clearTimeout(memTimer); memTimer = null; }
				currentMemory = textarea.value;
				onMemoryChange(currentMemory);
			};
			textarea.addEventListener('input', () => {
				currentMemory = textarea.value;
				autoResize();
				if (memTimer) clearTimeout(memTimer);
				memTimer = setTimeout(() => {
					memTimer = null;
					onMemoryChange(currentMemory);
				}, 250);
			});
			textarea.addEventListener('blur', flushMemory);
			textarea.addEventListener('tht:flush', flushMemory);
			textarea.addEventListener('keydown', (ev) => {
				ev.stopPropagation();
				if (ev.key === 'Escape') textarea.blur();
			});

			control.appendChild(textarea);
			memRow.append(label, control);
			rowsWrap.appendChild(memRow);

			if (typeof requestAnimationFrame === 'function') {
				requestAnimationFrame(autoResize);
			}
		}

		body.appendChild(rowsWrap);
	};

	filterBtn.addEventListener('click', (ev) => {
		ev.preventDefault();
		ev.stopPropagation();
		showAllDays = !showAllDays;
		filterBtn.textContent = showAllDays ? 'All days' : 'Scheduled';
		filterBtn.classList.toggle('is-active', showAllDays);
		renderBody();
	});

	renderBody();

	container.append(header, body);
	return container;
}
