/**
 * Clean Daily Tracker & Activities Popup Modal.
 * Desktop: Settings-sized centered dialog.
 * Mobile (<= 640px): Full-screen view.
 */

import {
	ensureThymerUIStyles,
	attachScrollLock,
	createIconButton,
	createDateTimePicker,
	createButton,
	hasActivePopover,
	closeActivePopover,
	escapeHtml
} from '../../../shared/thymer-ui/index.js';
import { getLocalIsoDate } from './schema.js';
import { addDaysIso, fromIsoDate } from './analytics.js';
import {
	createTrackerSection,
	closeActiveTrackerDropdown,
	stopQuitTimers
} from './tracker-section.js';
import { createActivitiesSection } from './activities-section.js';

let activeDayModalHandle = null;

export function closeActiveDayModal() {
	if (activeDayModalHandle) {
		const h = activeDayModalHandle;
		activeDayModalHandle = null;
		h.close();
	}
}

/**
 * Open the clean Habit Tracker & Activities modal for a Journal day record.
 * @param {{
 *   recordGuid: string,
 *   dayIso: string|null,
 *   dayLabel?: string,
 *   catalog: any,
 *   getEntry: () => {values: Record<string, any>, activities: Record<string, string[]>, memory: string},
 *   streaks: Record<string, number>,
 *   collapsedGroups: Set<string>,
 *   onToggleGroup: (groupId: string) => void,
 *   onValueChange: (habitId: string, nextVal: any) => void,
 *   onAddOption: (habitId: string, label: string) => Promise<any>,
 *   onPeriodChange: (periodId: string, tagIds: string[]) => void,
 *   onMemoryChange: (nextMemory: string) => void,
 *   onAddActivityTag: (label: string) => Promise<any>,
 *   onDropdownClose: () => void,
 *   onResetQuit: (habitId: string, atIso: string) => Promise<void>,
 *   onOpenManage: (tab?: string) => void,
 *   onOpenReports: (tab?: string) => void,
 *   onClose?: () => void,
 *   ui?: any
 * }} opts
 */
export function openDayTrackerModal(opts) {
	closeActiveDayModal();
	ensureThymerUIStyles(opts.ui);

	let closed = false;
	let currentRecordGuid = opts.recordGuid;
	let currentDayIso = opts.dayIso || getLocalIsoDate();
	let switchingDate = false;
	const todayIso = getLocalIsoDate();
	const previouslyFocused = typeof document !== 'undefined' ? document.activeElement : null;

	const backdrop = document.createElement('div');
	backdrop.className = 'tui-backdrop tht-day-modal';

	const shell = document.createElement('div');
	shell.className = 'tht-day-shell';
	shell.setAttribute('role', 'dialog');
	shell.setAttribute('aria-modal', 'true');
	shell.setAttribute('aria-label', opts.dayLabel ? `Habit Tracker — ${opts.dayLabel}` : 'Habit Tracker');
	backdrop.appendChild(shell);

	const header = document.createElement('div');
	header.className = 'tht-day-head';

	const titleWrap = document.createElement('div');
	titleWrap.className = 'tht-day-head-title';
	const formatShortDate = (iso) => {
		const d = fromIsoDate(iso);
		return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
	};
	const renderTitle = () => {
		titleWrap.innerHTML = `
			<i class="ti ti-checkbox" aria-hidden="true"></i>
			<span class="tht-day-head-brand">Habit Tracker</span>
			<span class="tht-day-head-date">${escapeHtml(formatShortDate(currentDayIso))}</span>
		`;
	};
	renderTitle();

	const dayNav = document.createElement('div');
	dayNav.className = 'tht-day-nav';

	const closeBtn = document.createElement('button');
	closeBtn.type = 'button';
	closeBtn.className = 'tui-close-btn';
	closeBtn.setAttribute('aria-label', 'Close');
	closeBtn.textContent = '✕';

	header.append(titleWrap, dayNav);
	shell.appendChild(closeBtn);

	const selectDate = async (nextIso) => {
		if (!nextIso || nextIso === currentDayIso || switchingDate || closed) return;
		if (typeof opts.onSelectDate !== 'function') return;
		switchingDate = true;
		try {
			const nextState = await opts.onSelectDate(nextIso);
			if (closed || !nextState) return;
			currentRecordGuid = nextState.recordGuid;
			currentDayIso = nextState.dayIso || nextIso;
			handle.recordGuid = currentRecordGuid;
			renderTitle();
			renderDayNav();
			renderContent();
		} finally {
			switchingDate = false;
		}
	};

	const renderDayNav = () => {
		dayNav.innerHTML = '';
		const prevBtn = createIconButton({
			icon: 'ti-chevron-left',
			variant: 'ghost',
			title: 'Previous day',
			onClick: () => selectDate(addDaysIso(currentDayIso, -1))
		});
		prevBtn.setAttribute('aria-label', 'Previous day');

		const todayBtn = document.createElement('button');
		todayBtn.type = 'button';
		todayBtn.className = 'tui-btn tui-btn-ghost tht-day-today-btn';
		todayBtn.textContent = 'Today';
		todayBtn.disabled = currentDayIso === todayIso;
		todayBtn.title = 'Jump to Today';
		todayBtn.addEventListener('click', () => selectDate(todayIso));

		const nextBtn = createIconButton({
			icon: 'ti-chevron-right',
			variant: 'ghost',
			title: 'Next day',
			onClick: () => selectDate(addDaysIso(currentDayIso, 1))
		});
		nextBtn.setAttribute('aria-label', 'Next day');

		const datePicker = createDateTimePicker({
			value: fromIsoDate(currentDayIso),
			title: 'Select date',
			includeTime: false,
			onChange: (nextIsoStr) => {
				if (!nextIsoStr) return;
				const parsed = new Date(nextIsoStr);
				if (!Number.isNaN(parsed.getTime())) {
					selectDate(getLocalIsoDate(parsed));
				}
			}
		});
		datePicker.el.classList.add('tht-day-picker');

		dayNav.append(prevBtn, todayBtn, nextBtn, datePicker.el);
	};

	const body = document.createElement('div');
	body.className = 'tht-day-body tui-scroll';

	const footer = document.createElement('div');
	footer.className = 'tui-settings-foot tht-day-foot';

	const reportsBtn = createButton({
		label: 'Reports',
		icon: 'ti-chart-bar',
		title: 'Habit Reports',
		variant: 'default',
		onClick: () => {
			close();
			opts.onOpenReports?.('overview');
		}
	});

	const settingsBtn = createButton({
		label: 'Settings',
		icon: 'ti-settings',
		title: 'Habit Tracker Settings',
		variant: 'default',
		onClick: () => {
			close();
			opts.onOpenManage?.('active');
		}
	});

	const doneBtn = createButton({
		label: 'Done',
		variant: 'primary',
		onClick: () => close()
	});
	footer.append(reportsBtn, settingsBtn, doneBtn);

	shell.append(header, body, footer);

	const renderContent = () => {
		closeActiveTrackerDropdown();
		stopQuitTimers();
		body.innerHTML = '';
		const entry = opts.getEntry();

		const trackerEl = createTrackerSection({
			recordGuid: currentRecordGuid,
			dayIso: currentDayIso,
			catalog: opts.catalog,
			values: entry.values,
			streaks: opts.streaks,
			collapsed: false,
			collapsedGroups: opts.collapsedGroups,
			onToggleSection: () => {},
			onToggleGroup: opts.onToggleGroup,
			onValueChange: opts.onValueChange,
			onAddOption: opts.onAddOption,
			onDropdownClose: opts.onDropdownClose,
			onResetQuit: opts.onResetQuit,
			onOpenManage: () => {
				close();
				opts.onOpenManage?.('active');
			},
			onOpenReports: () => {
				close();
				opts.onOpenReports?.('overview');
			}
		});

		const activitiesEl = createActivitiesSection({
			recordGuid: currentRecordGuid,
			catalog: opts.catalog,
			activities: entry.activities,
			memory: entry.memory,
			collapsed: false,
			onToggleSection: () => {},
			onPeriodChange: opts.onPeriodChange,
			onMemoryChange: opts.onMemoryChange,
			onAddActivityTag: opts.onAddActivityTag,
			onDropdownClose: opts.onDropdownClose,
			onOpenManage: () => {
				close();
				opts.onOpenManage?.('activities');
			},
			onOpenReports: () => {
				close();
				opts.onOpenReports?.('activities');
			}
		});

		body.append(trackerEl, activitiesEl);
	};

	const close = () => {
		if (closed) return;
		closed = true;
		if (activeDayModalHandle === handle) activeDayModalHandle = null;
		closeActiveTrackerDropdown();
		closeActivePopover();
		stopQuitTimers();
		detachScrollLock?.();
		document.removeEventListener('keydown', onKeyDown, true);
		backdrop.remove();
		opts.onClose?.();
		if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
			try { previouslyFocused.focus(); } catch {}
		}
	};

	const onKeyDown = (ev) => {
		if (ev.key === 'Escape') {
			if (document.querySelector('.tht-dropdown') || hasActivePopover()) {
				ev.preventDefault();
				ev.stopPropagation();
				closeActiveTrackerDropdown();
				closeActivePopover({ restoreFocus: true });
				return;
			}
			ev.preventDefault();
			ev.stopPropagation();
			close();
		}
	};

	closeBtn.addEventListener('click', close);
	backdrop.addEventListener('mousedown', (ev) => {
		if (ev.target === backdrop) {
			if (document.querySelector('.tht-dropdown') || hasActivePopover()) {
				closeActiveTrackerDropdown();
				closeActivePopover();
				return;
			}
			close();
		}
	});

	document.body.appendChild(backdrop);
	const detachScrollLock = attachScrollLock(backdrop);
	document.addEventListener('keydown', onKeyDown, true);

	renderDayNav();
	renderContent();

	const handle = {
		backdrop,
		recordGuid: currentRecordGuid,
		close,
		rerender: (nextCatalog) => {
			if (nextCatalog) opts.catalog = nextCatalog;
			if (!closed) {
				renderDayNav();
				renderContent();
			}
		}
	};
	activeDayModalHandle = handle;
	return handle;
}
