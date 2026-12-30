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
import { createTrackerSection } from './tracker-section.js';
import { createActivitiesSection } from './activities-section.js';

/**
 * Open the clean Habit Tracker & Activities modal for a Journal day record.
 * @param {{
 *   session: any,
 *   workspace: any,
 *   dayLabel?: string,
 *   collapsedGroups: Set<string>,
 *   onToggleGroup: (id: string) => void,
 *   onNavigate: (target: 'planner' | 'reports' | 'manage', tab?: string) => void,
 *   onClose?: () => void,
 *   ui?: any
 * }} opts
 */
export function openDayTrackerModal(opts) {
	const { session, workspace, collapsedGroups, onToggleGroup, onNavigate } = opts;
	const initialState = session.getState();
	let currentRecordGuid = initialState.record?.guid || '';
	let currentDayIso = initialState.dayIso || getLocalIsoDate();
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
		if (document.activeElement && body.contains(document.activeElement)) {
			try { /** @type {HTMLElement} */ (document.activeElement).blur(); } catch {}
		}
		session.flush();
	};

	let modal = null;
	const close = () => {
		flushPendingInputs();
		modal?.close();
	};

	const selectDate = async (nextIso) => {
		if (!nextIso || nextIso === currentDayIso || switchingDate || modal?.isClosed()) return;
		flushPendingInputs();
		switchingDate = true;
		try {
			const nextState = await session.selectDate(nextIso);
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
			onNavigate?.('planner');
		}
	});

	const reportsBtn = createButton({
		label: 'Reports',
		icon: 'ti-chart-bar',
		title: 'Habit Reports',
		variant: 'default',
		onClick: () => {
			close();
			onNavigate?.('reports', 'overview');
		}
	});

	const settingsBtn = createButton({
		label: 'Settings',
		icon: 'ti-settings',
		title: 'Habit Tracker Settings',
		variant: 'default',
		onClick: () => {
			flushPendingInputs();
			onNavigate?.('manage', 'active');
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
		body.innerHTML = '';

		const trackerEl = createTrackerSection({
			session,
			workspace,
			sectionTitle: 'Habits',
			collapsedGroups,
			onToggleGroup,
			onOpenManage: () => {
				flushPendingInputs();
				onNavigate?.('manage', 'active');
			},
			onOpenReports: () => {
				close();
				onNavigate?.('reports', 'overview');
			}
		});

		const activitiesEl = createActivitiesSection({
			session,
			workspace,
			onOpenManage: () => {
				flushPendingInputs();
				onNavigate?.('manage', 'activities');
			},
			onOpenReports: () => {
				close();
				onNavigate?.('reports', 'activities');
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
			opts.onClose?.();
		},
		ui: opts.ui
	});

	renderDayNav();
	renderContent();

	const handle = {
		backdrop: modal.backdrop,
		recordGuid: currentRecordGuid,
		close,
		rerender: () => {
			if (!modal.isClosed()) {
				renderDayNav();
				renderContent();
			}
		}
	};
	return handle;
}
