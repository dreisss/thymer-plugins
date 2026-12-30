/**
 * Clean Daily Tracker & Activities Popup Modal.
 * Desktop: Settings-sized centered dialog.
 * Mobile (<= 640px): Full-screen view.
 */

import {
	createModalShell,
	createDateNavigator,
	createButton,
	closeActivePopover,
	closeModalGroup,
	escapeHtml
} from '../../../shared/thymer-ui/index.js';
import { getLocalIsoDate } from './schema.js';
import { addDaysIso, fromIsoDate } from './analytics.js';
import {
	createTrackerSection,
	stopQuitTimers
} from './tracker-section.js';
import { createActivitiesSection } from './activities-section.js';

export function closeActiveDayModal() {
	closeModalGroup('habit-tracker');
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
 *   actions: {
 *     selectDate: (iso: string) => Promise<any>, toggleGroup: (id: string) => void,
 *     setHabitValue: (id: string, value: any) => void, addOption: (id: string, label: string) => Promise<any>,
 *     addExtraHabit: (id: string) => void, removeExtraHabit: (id: string) => void,
 *     setPeriodTags: (id: string, tagIds: string[]) => void, setMemory: (value: string) => void,
 *     addActivityTag: (label: string) => Promise<any>, flushCatalog: () => void,
 *     resetQuit: (id: string, atIso: string) => Promise<void>, openManage: (tab?: string) => void,
 *     openReports: (tab?: string) => void, onClose: () => void
 *   },
 *   onClose?: () => void,
 *   ui?: any
 * }} opts
 */
export function openDayTrackerModal(opts) {
	let currentRecordGuid = opts.recordGuid;
	let currentDayIso = opts.dayIso || getLocalIsoDate();
	let switchingDate = false;
	const todayIso = getLocalIsoDate();

	const shell = document.createElement('div');
	shell.className = 'tht-day-shell';
	shell.setAttribute('role', 'dialog');
	shell.setAttribute('aria-modal', 'true');
	shell.setAttribute('aria-label', opts.dayLabel ? `Habit Tracker — ${opts.dayLabel}` : 'Habit Tracker');

	const header = document.createElement('div');
	header.className = 'tht-day-head';

	const titleWrap = document.createElement('div');
	titleWrap.className = 'tht-day-head-title';
	const formatShortDate = (iso) => {
		const d = fromIsoDate(iso);
		return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
	};
	const renderTitle = () => {
		const formatted = formatShortDate(currentDayIso);
		shell.setAttribute('aria-label', `Habit Tracker — ${formatted}`);
		titleWrap.innerHTML = `
			<i class="ti ti-checkbox" aria-hidden="true"></i>
			<span class="tht-day-head-brand">Habit Tracker</span>
			<span class="tht-day-head-date">${escapeHtml(formatted)}</span>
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

	const body = document.createElement('div');
	body.className = 'tht-day-body tui-scroll';

	const flushPendingInputs = () => {
		body.querySelectorAll('input, textarea').forEach((el) => {
			try { el.dispatchEvent(new CustomEvent('tht:flush')); } catch {}
		});
		if (document.activeElement && body.contains(document.activeElement)) {
			try { /** @type {HTMLElement} */ (document.activeElement).blur(); } catch {}
		}
		opts.actions.flushEntry?.();
	};

	let modal = null;
	const close = () => {
		flushPendingInputs();
		modal?.close();
	};

	const selectDate = async (nextIso) => {
		if (!nextIso || nextIso === currentDayIso || switchingDate || modal?.isClosed()) return;
		if (typeof opts.actions?.selectDate !== 'function') return;
		flushPendingInputs();
		switchingDate = true;
		try {
			const nextState = await opts.actions.selectDate(nextIso);
			if (modal?.isClosed() || !nextState) return;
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
		const nav = createDateNavigator({
			value: currentDayIso,
			label: 'Today',
			title: 'Jump to Today',
			isCurrent: currentDayIso === todayIso,
			prevTitle: 'Previous day',
			nextTitle: 'Next day',
			calendarTitle: 'Select date',
			onPrev: () => selectDate(addDaysIso(currentDayIso, -1)),
			onToday: () => selectDate(todayIso),
			onNext: () => selectDate(addDaysIso(currentDayIso, 1)),
			onSelectDate: (iso) => selectDate(iso)
		});
		dayNav.appendChild(nav);
	};

	const footer = document.createElement('div');
	footer.className = 'tui-settings-foot tht-day-foot';

	const plannerBtn = createButton({
		label: 'Planner',
		icon: 'ti-calendar-event',
		title: 'Open Daily & Weekly Planner',
		variant: 'default',
		onClick: () => {
			close();
			opts.actions.openPlanner?.();
		}
	});

	const reportsBtn = createButton({
		label: 'Reports',
		icon: 'ti-chart-bar',
		title: 'Habit Reports',
		variant: 'default',
		onClick: () => {
			close();
			opts.actions.openReports?.('overview');
		}
	});

	const settingsBtn = createButton({
		label: 'Settings',
		icon: 'ti-settings',
		title: 'Habit Tracker Settings',
		variant: 'default',
		onClick: () => {
			flushPendingInputs();
			opts.actions.openManage?.('active');
		}
	});

	const doneBtn = createButton({
		label: 'Done',
		variant: 'primary',
		onClick: () => close()
	});
	footer.append(plannerBtn, reportsBtn, settingsBtn, doneBtn);

	shell.append(header, body, footer);

	const renderContent = () => {
		closeActivePopover();
		stopQuitTimers();
		body.innerHTML = '';
		const entry = opts.getEntry();
		const activeCatalog = typeof opts.getCatalog === 'function' ? opts.getCatalog() : opts.catalog;

		const trackerEl = createTrackerSection({
			recordGuid: currentRecordGuid,
			dayIso: currentDayIso,
			sectionTitle: 'Habits',
			catalog: activeCatalog,
			values: entry.values,
			extraHabits: entry.extraHabits || [],
			streaks: opts.streaks,
			collapsed: false,
			collapsedGroups: opts.collapsedGroups,
			onToggleSection: () => {},
			onToggleGroup: opts.actions.toggleGroup,
			onValueChange: opts.actions.setHabitValue,
			onAddOption: opts.actions.addOption,
			onAddExtraHabit: opts.actions.addExtraHabit,
			onRemoveExtraHabit: opts.actions.removeExtraHabit,
			onDropdownClose: null,
			onResetQuit: opts.actions.resetQuit,
			onOpenManage: () => {
				flushPendingInputs();
				opts.actions.openManage?.('active');
			},
			onOpenReports: () => {
				close();
				opts.actions.openReports?.('overview');
			}
		});

		const activitiesEl = createActivitiesSection({
			recordGuid: currentRecordGuid,
			dayIso: currentDayIso,
			catalog: activeCatalog,
			activities: entry.activities,
			memory: entry.memory,
			collapsed: false,
			onToggleSection: () => {},
			onPeriodChange: opts.actions.setPeriodTags,
			onMemoryChange: opts.actions.setMemory,
			onAddActivityTag: opts.actions.addActivityTag,
			onDropdownClose: null,
			onOpenManage: () => {
				flushPendingInputs();
				opts.actions.openManage?.('activities');
			},
			onOpenReports: () => {
				close();
				opts.actions.openReports?.('activities');
			}
		});

		body.append(trackerEl, activitiesEl);
	};

	closeBtn.addEventListener('click', close);

	modal = createModalShell({
		shellEl: shell,
		backdropClass: 'tht-day-modal',
		replaceGroup: 'habit-tracker',
		onClose: () => {
			flushPendingInputs();
			stopQuitTimers();
			opts.actions.onClose?.();
		},
		ui: opts.ui
	});

	renderDayNav();
	renderContent();

	const handle = {
		backdrop: modal.backdrop,
		recordGuid: currentRecordGuid,
		close,
		rerender: (nextCatalog) => {
			if (nextCatalog) opts.catalog = nextCatalog;
			if (!modal.isClosed()) {
				renderDayNav();
				renderContent();
			}
		}
	};
	return handle;
}
