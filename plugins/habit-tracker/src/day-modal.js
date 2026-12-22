/**
 * Clean Daily Tracker & Activities Popup Modal.
 * Desktop: Settings-sized centered dialog.
 * Mobile (<= 640px): Full-screen view.
 */

import {
	ensureThymerUIStyles,
	attachScrollLock,
	createIconButton,
	createButton,
	hasActivePopover,
	closeActivePopover,
	escapeHtml
} from '../../../shared/thymer-ui/index.js';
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
	const dateText = opts.dayLabel || opts.dayIso || 'Today';
	titleWrap.innerHTML = `
		<i class="ti ti-checkbox" aria-hidden="true"></i>
		<span class="tht-day-head-date">${escapeHtml(dateText)}</span>
	`;

	const headActions = document.createElement('div');
	headActions.className = 'tht-day-head-actions';

	const reportsBtn = createIconButton({
		icon: 'ti-chart-bar',
		title: 'Habit Reports',
		variant: 'ghost',
		onClick: () => {
			close();
			opts.onOpenReports?.('overview');
		}
	});
	reportsBtn.setAttribute('aria-label', 'Habit Reports');

	const settingsBtn = createIconButton({
		icon: 'ti-settings',
		title: 'Habit Tracker Settings',
		variant: 'ghost',
		onClick: () => {
			close();
			opts.onOpenManage?.('active');
		}
	});
	settingsBtn.setAttribute('aria-label', 'Habit Tracker Settings');

	const closeBtn = document.createElement('button');
	closeBtn.type = 'button';
	closeBtn.className = 'tui-close-btn tht-day-close';
	closeBtn.setAttribute('aria-label', 'Close');
	closeBtn.innerHTML = '&times;';

	headActions.append(reportsBtn, settingsBtn, closeBtn);
	header.append(titleWrap, headActions);

	const body = document.createElement('div');
	body.className = 'tht-day-body tui-scroll';

	const footer = document.createElement('div');
	footer.className = 'tht-day-foot';
	const doneBtn = createButton({
		label: 'Done',
		variant: 'primary',
		onClick: () => close()
	});
	footer.appendChild(doneBtn);

	shell.append(header, body, footer);

	const renderContent = () => {
		closeActiveTrackerDropdown();
		stopQuitTimers();
		body.innerHTML = '';
		const entry = opts.getEntry();

		const trackerEl = createTrackerSection({
			recordGuid: opts.recordGuid,
			dayIso: opts.dayIso,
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
			recordGuid: opts.recordGuid,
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

	renderContent();

	const handle = {
		backdrop,
		recordGuid: opts.recordGuid,
		close,
		rerender: (nextCatalog) => {
			if (nextCatalog) opts.catalog = nextCatalog;
			if (!closed) renderContent();
		}
	};
	activeDayModalHandle = handle;
	return handle;
}
