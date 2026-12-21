/**
 * Habit Tracker Overview & Reports Modal powered by @shared/thymer-ui.
 * Inspired by HelloHabit Reports (Week / Month / Year heatmaps & %),
 * HabitBox (numeric bar charts), and Bullet Journal monthly dot trackers —
 * adapted 100% to Thymer's native theme tokens.
 */

import { getLocalIsoDate } from './schema.js';
import {
	buildPeriodDates,
	shiftPeriodAnchor,
	computeHabitStats,
	computeActivitiesBreakdown,
	exportReportAsCsv,
	exportReportAsJson,
	fromIsoDate
} from './analytics.js';
import {
	openSettingsModal,
	createPageHeader,
	createEmptyHint,
	createIconButton,
	renderIconHtml,
	escapeHtml
} from '../../../shared/thymer-ui/index.js';

let activeReportsHandle = null;

export function closeActiveReportsModal() {
	if (activeReportsHandle) {
		const h = activeReportsHandle;
		activeReportsHandle = null;
		h.close();
	}
}

/**
 * Open the Habit Tracker Overview & Reports modal.
 * @param {{
 *   catalog: any,
 *   entriesByDate: Record<string, any>,
 *   recordsByDate?: Record<string, any>,
 *   initialTab?: 'overview'|'matrix'|'activities',
 *   ui?: any,
 *   onOpenRecord?: (record: any) => void,
 *   onOpenSettings?: () => void
 * }} opts
 */
export function openReportsModal({
	catalog,
	entriesByDate = {},
	recordsByDate = {},
	initialTab = 'overview',
	ui = null,
	onOpenRecord = null,
	onOpenSettings = null
}) {
	closeActiveReportsModal();

	const todayIso = getLocalIsoDate();
	let mode = 'month'; // 'week' | 'month' | 'year'
	let anchorIso = todayIso;
	let handle = null;

	const navItems = [
		{
			id: 'overview',
			group: 'Reports',
			label: 'Overview',
			icon: 'ti-chart-bar',
			keywords: 'overview heatmap streaks progress week month year'
		},
		{
			id: 'matrix',
			group: 'Reports',
			label: 'Monthly Matrix',
			icon: 'ti-table',
			keywords: 'matrix bullet journal bujo calendar grid dots'
		},
		{
			id: 'activities',
			group: 'Reports',
			label: 'Activities & Memories',
			icon: 'ti-clock',
			keywords: 'activities tags periods memory journal log'
		}
	];

	const createPeriodToolbar = ({ allowModeSwitch = true } = {}) => {
		const bar = document.createElement('div');
		bar.className = 'tht-rep-toolbar';

		const period = buildPeriodDates(allowModeSwitch ? mode : 'month', anchorIso);

		if (allowModeSwitch) {
			const seg = document.createElement('div');
			seg.className = 'tht-rep-segmented';
			for (const m of [
				{ id: 'week', label: 'Week' },
				{ id: 'month', label: 'Month' },
				{ id: 'year', label: 'Year' }
			]) {
				const btn = document.createElement('button');
				btn.type = 'button';
				btn.className = `tht-rep-seg-btn${mode === m.id ? ' is-active' : ''}`;
				btn.textContent = m.label;
				btn.addEventListener('click', () => {
					if (mode !== m.id) {
						mode = m.id;
						handle?.rerender();
					}
				});
				seg.appendChild(btn);
			}
			bar.appendChild(seg);
		}

		const nav = document.createElement('div');
		nav.className = 'tht-rep-nav';

		const activeMode = allowModeSwitch ? mode : 'month';
		const prevBtn = createIconButton({
			icon: 'ti-chevron-left',
			variant: 'default',
			title: `Previous ${activeMode}`,
			onClick: () => {
				anchorIso = shiftPeriodAnchor(activeMode, anchorIso, -1);
				handle?.rerender();
			}
		});

		const labelEl = document.createElement('span');
		labelEl.className = 'tht-rep-period-label';
		labelEl.textContent = period.label;

		const todayBtn = document.createElement('button');
		todayBtn.type = 'button';
		todayBtn.className = 'tui-btn';
		todayBtn.textContent = 'Today';
		todayBtn.disabled = period.dates.includes(todayIso);
		todayBtn.addEventListener('click', () => {
			anchorIso = todayIso;
			handle?.rerender();
		});

		const nextBtn = createIconButton({
			icon: 'ti-chevron-right',
			variant: 'default',
			title: `Next ${activeMode}`,
			onClick: () => {
				anchorIso = shiftPeriodAnchor(activeMode, anchorIso, 1);
				handle?.rerender();
			}
		});

		nav.append(prevBtn, labelEl, todayBtn, nextBtn);
		bar.appendChild(nav);

		return { bar, period };
	};

	const renderOverviewTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Habit Overview',
				'Track consistency, streaks, and numeric progress across your Journal.'
			)
		);

		const { bar, period } = createPeriodToolbar({ allowModeSwitch: true });
		pane.appendChild(bar);

		const activeHabits = catalog.habits.filter((h) => h.active);
		if (activeHabits.length === 0) {
			pane.appendChild(createEmptyHint('No active habits configured yet.'));
			return;
		}

		const allStats = activeHabits.map((h) => ({
			habit: h,
			stats: computeHabitStats(h, entriesByDate, period.dates, todayIso)
		}));

		// Summary KPI cards
		const avgRate = Math.round(allStats.reduce((sum, s) => sum + s.stats.rate, 0) / allStats.length);
		const bestCurrentStreak = allStats.reduce((max, s) => Math.max(max, s.stats.currentStreak), 0);
		const totalChecks = allStats.reduce((sum, s) => sum + s.stats.completedDays, 0);
		const loggedDays = period.dates.filter((iso) => {
			const e = entriesByDate[iso];
			return e && (Object.keys(e.values || {}).length > 0 || Object.keys(e.activities || {}).length > 0);
		}).length;

		const kpis = document.createElement('div');
		kpis.className = 'tht-rep-kpis';
		for (const k of [
			{ label: 'Completion', value: `${avgRate}%` },
			{ label: 'Best Active Streak', value: `${bestCurrentStreak}d` },
			{ label: 'Days Logged', value: String(loggedDays) },
			{ label: 'Total Completions', value: String(totalChecks) }
		]) {
			const card = document.createElement('div');
			card.className = 'tht-rep-kpi';
			card.innerHTML = `<div class="tht-rep-kpi-val">${escapeHtml(k.value)}</div><div class="tht-rep-kpi-lbl">${escapeHtml(k.label)}</div>`;
			kpis.appendChild(card);
		}
		pane.appendChild(kpis);

		// Per-habit cards
		const cardsWrap = document.createElement('div');
		cardsWrap.className = 'tht-rep-cards';

		for (const { habit, stats } of allStats) {
			const card = document.createElement('div');
			card.className = 'tht-rep-card';
			card.dataset.color = habit.color || 'blue';

			const head = document.createElement('div');
			head.className = 'tht-rep-card-head';

			const titlePart = document.createElement('div');
			titlePart.className = 'tht-rep-card-title';
			const goalMeta = habit.type === 'number' && stats.target > 0
				? `<span class="tht-rep-meta">· ${stats.target}${habit.unit ? ` ${escapeHtml(habit.unit)}` : ''}/day</span>`
				: '';
			titlePart.innerHTML = `
				<span class="tht-rep-card-icon">${renderIconHtml(habit.icon)}</span>
				<span class="tht-rep-card-name">${escapeHtml(habit.name)}</span>
				${goalMeta}
			`;

			const rightPart = document.createElement('div');
			rightPart.className = 'tht-rep-card-stats';
			if (stats.currentStreak > 0) {
				rightPart.innerHTML += `<span class="tht-streak-pill" title="Current streak (best: ${stats.bestStreak}d)"><i class="ti ti-flame" aria-hidden="true"></i>${stats.currentStreak}d</span>`;
			}
			if (habit.type === 'number' && stats.totalValue > 0) {
				const unitStr = habit.unit ? ` ${escapeHtml(habit.unit)}` : '';
				rightPart.innerHTML += `<span class="tht-rep-meta">${stats.totalValue}${unitStr}</span>`;
			}
			rightPart.innerHTML += `<span class="tht-rep-rate">${stats.rate}%</span>`;

			head.append(titlePart, rightPart);
			card.appendChild(head);

			// Metric sub-row + visual completion bar
			const subRow = document.createElement('div');
			subRow.className = 'tht-rep-card-sub';
			const scheduledDays = stats.scheduledDays ?? period.dates.length;
			const avgNumStr = habit.type === 'number' && stats.completedDays > 0
				? ` · avg ${Math.round((stats.totalValue / stats.completedDays) * 10) / 10}${habit.unit ? ` ${escapeHtml(habit.unit)}` : ''}`
				: '';
			subRow.innerHTML = `
				<span>${stats.completedDays}/${scheduledDays} days${avgNumStr}</span>
				<span>Best streak: ${stats.bestStreak || 0}d</span>
			`;
			card.appendChild(subRow);

			const progBar = document.createElement('div');
			progBar.className = 'tht-rep-progress-bar';
			progBar.innerHTML = `<div class="tht-rep-progress-fill" style="width:${Math.max(0, Math.min(100, stats.rate))}%"></div>`;
			card.appendChild(progBar);

			// Visualization: Bar chart for numeric habits in week/month, Heatmap grid otherwise
			if (habit.type === 'number' && mode !== 'year') {
				const chart = document.createElement('div');
				chart.className = 'tht-rep-bars';
				const denom = Math.max(stats.target || 0, stats.maxValue || 1);
				for (const pt of stats.series) {
					const col = document.createElement('button');
					col.type = 'button';
					col.className = `tht-rep-bar-col${pt.isFuture ? ' is-future' : ''}${pt.iso === todayIso ? ' is-today' : ''}`;
					const pct = pt.numVal > 0 ? Math.max(8, Math.min(100, Math.round((pt.numVal / denom) * 100))) : 0;
					const dayNum = pt.iso.slice(8).replace(/^0/, '');
					col.title = `${pt.iso}: ${pt.numVal}${habit.unit ? ` ${habit.unit}` : ''}`;
					col.innerHTML = `
						<span class="tht-rep-bar-track"><span class="tht-rep-bar-fill" style="height:${pct}%"></span></span>
						<span class="tht-rep-bar-lbl">${escapeHtml(dayNum)}</span>
					`;
					const rec = recordsByDate[pt.iso];
					if (rec && typeof onOpenRecord === 'function') {
						col.addEventListener('click', () => { handle?.close(); onOpenRecord(rec); });
					}
					chart.appendChild(col);
				}
				card.appendChild(chart);
			} else if (mode === 'week') {
				const weekGrid = document.createElement('div');
				weekGrid.className = 'tht-rep-week-grid';
				for (const pt of stats.series) {
					const d = fromIsoDate(pt.iso);
					const dow = d.toLocaleDateString('en-US', { weekday: 'short' });
					const dayNum = d.getDate();
					const cell = document.createElement('button');
					cell.type = 'button';
					cell.className = `tht-rep-week-cell${pt.done ? ' is-done' : ''}${!pt.scheduled ? ' is-rest' : ''}${pt.isFuture ? ' is-future' : ''}${pt.iso === todayIso ? ' is-today' : ''}`;
					cell.title = `${pt.iso}${pt.done ? ' · Done' : (!pt.scheduled ? ' · Rest day' : '')}`;
					cell.innerHTML = `<span class="tht-rep-week-dow">${escapeHtml(dow)}</span><span class="tht-rep-week-num">${dayNum}</span>`;
					const rec = recordsByDate[pt.iso];
					if (rec && typeof onOpenRecord === 'function') {
						cell.addEventListener('click', () => { handle?.close(); onOpenRecord(rec); });
					}
					weekGrid.appendChild(cell);
				}
				card.appendChild(weekGrid);
			} else {
				const heat = document.createElement('div');
				heat.className = `tht-rep-heatmap${mode === 'year' ? ' is-year' : ' is-month'}`;
				for (const pt of stats.series) {
					const cell = document.createElement('button');
					cell.type = 'button';
					cell.className = `tht-rep-heat-cell${pt.done ? ' is-done' : ''}${!pt.scheduled ? ' is-rest' : ''}${pt.isFuture ? ' is-future' : ''}${pt.iso === todayIso ? ' is-today' : ''}`;
					if (pt.done && pt.intensity > 0 && pt.intensity < 1) {
						cell.style.opacity = String(0.35 + pt.intensity * 0.65);
					}
					cell.title = `${pt.iso}${pt.done ? (habit.type === 'number' ? `: ${pt.numVal}` : ' · Done') : (!pt.scheduled ? ' · Rest day' : '')}`;
					const rec = recordsByDate[pt.iso];
					if (rec && typeof onOpenRecord === 'function') {
						cell.addEventListener('click', () => { handle?.close(); onOpenRecord(rec); });
					}
					heat.appendChild(cell);
				}
				card.appendChild(heat);
			}

			cardsWrap.appendChild(card);
		}

		pane.appendChild(cardsWrap);
	};

	const renderMatrixTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Monthly Matrix',
				'Bullet Journal-style dot matrix across the month. Click any day to open its Journal entry.'
			)
		);

		const { bar, period } = createPeriodToolbar({ allowModeSwitch: false });
		pane.appendChild(bar);

		const activeHabits = catalog.habits.filter((h) => h.active);
		if (activeHabits.length === 0) {
			pane.appendChild(createEmptyHint('No active habits configured yet.'));
			return;
		}

		const scrollWrap = document.createElement('div');
		scrollWrap.className = 'tht-matrix-wrap tui-scroll';

		const table = document.createElement('table');
		table.className = 'tht-matrix-table';

		const thead = document.createElement('thead');
		const hRow = document.createElement('tr');
		const corner = document.createElement('th');
		corner.className = 'tht-matrix-habit-col';
		corner.textContent = 'Habit';
		hRow.appendChild(corner);

		for (const iso of period.dates) {
			const th = document.createElement('th');
			th.className = `tht-matrix-day-col${iso === todayIso ? ' is-today' : ''}`;
			th.textContent = iso.slice(8).replace(/^0/, '');
			th.title = iso;
			const rec = recordsByDate[iso];
			if (rec && typeof onOpenRecord === 'function') {
				th.style.cursor = 'pointer';
				th.addEventListener('click', () => { handle?.close(); onOpenRecord(rec); });
			}
			hRow.appendChild(th);
		}
		thead.appendChild(hRow);
		table.appendChild(thead);

		const tbody = document.createElement('tbody');
		for (const habit of activeHabits) {
			const stats = computeHabitStats(habit, entriesByDate, period.dates, todayIso);
			const tr = document.createElement('tr');
			tr.dataset.color = habit.color || 'blue';

			const nameTd = document.createElement('td');
			nameTd.className = 'tht-matrix-habit-col';
			nameTd.innerHTML = `<span class="tht-matrix-habit-lbl"><span class="tht-habit-icon">${renderIconHtml(habit.icon)}</span><span>${escapeHtml(habit.name)}</span></span>`;
			tr.appendChild(nameTd);

			for (const pt of stats.series) {
				const td = document.createElement('td');
				td.className = `tht-matrix-cell${pt.iso === todayIso ? ' is-today' : ''}`;
				const dot = document.createElement('span');
				dot.className = `tht-matrix-dot${pt.done ? ' is-done' : ''}${!pt.scheduled ? ' is-rest' : ''}${pt.isFuture ? ' is-future' : ''}`;
				td.title = `${habit.name} · ${pt.iso}${pt.done ? (habit.type === 'number' ? `: ${pt.numVal}` : ' · Done') : (!pt.scheduled ? ' · Rest day' : '')}`;
				td.appendChild(dot);
				const rec = recordsByDate[pt.iso];
				if (rec && typeof onOpenRecord === 'function') {
					td.style.cursor = 'pointer';
					td.addEventListener('click', () => { handle?.close(); onOpenRecord(rec); });
				}
				tr.appendChild(td);
			}
			tbody.appendChild(tr);
		}
		table.appendChild(tbody);
		scrollWrap.appendChild(table);
		pane.appendChild(scrollWrap);
	};

	const renderActivitiesTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Activities & Memories',
				'See how you spent your time across periods of the day and revisit your daily memories.'
			)
		);

		const { bar, period } = createPeriodToolbar({ allowModeSwitch: true });
		pane.appendChild(bar);

		const { tags, periods, memories } = computeActivitiesBreakdown(catalog, entriesByDate, period.dates);

		// Activities KPI summary strip
		const totalTagLogs = tags.reduce((s, t) => s + (t.count || 0), 0);
		const topTagLabel = tags[0]?.label || '—';
		const activeActivityDays = period.dates.filter((iso) => {
			const act = entriesByDate[iso]?.activities || {};
			return Object.values(act).some((arr) => Array.isArray(arr) && arr.length > 0);
		}).length;

		const actKpis = document.createElement('div');
		actKpis.className = 'tht-rep-kpis';
		for (const k of [
			{ label: 'Activities Logged', value: String(totalTagLogs) },
			{ label: 'Top Activity', value: topTagLabel },
			{ label: 'Active Days', value: `${activeActivityDays}/${period.dates.length}` },
			{ label: 'Memories', value: String(memories.length) }
		]) {
			const c = document.createElement('div');
			c.className = 'tht-rep-kpi';
			c.innerHTML = `<div class="tht-rep-kpi-val">${escapeHtml(k.value)}</div><div class="tht-rep-kpi-lbl">${escapeHtml(k.label)}</div>`;
			actKpis.appendChild(c);
		}
		pane.appendChild(actKpis);

		// Top Activity Tags horizontal bars
		const tagHeading = document.createElement('div');
		tagHeading.className = 'tui-field-label';
		tagHeading.textContent = 'Top Activities';
		pane.appendChild(tagHeading);

		if (tags.length === 0) {
			pane.appendChild(createEmptyHint('No activities logged in this period yet.'));
		} else {
			const maxCount = tags[0].count || 1;
			const tagList = document.createElement('div');
			tagList.className = 'tht-rep-tag-bars';
			for (const t of tags) {
				const row = document.createElement('div');
				row.className = 'tht-rep-tag-row';
				row.dataset.color = t.color;
				const pct = Math.max(6, Math.round((t.count / maxCount) * 100));
				const share = totalTagLogs > 0 ? Math.round((t.count / totalTagLogs) * 100) : 0;
				row.innerHTML = `
					<span class="tht-pill" data-color="${escapeHtml(t.color)}">
						${t.icon ? `<span class="tht-pill-icon">${renderIconHtml(t.icon)}</span>` : ''}
						<span>${escapeHtml(t.label)}</span>
					</span>
					<span class="tht-rep-tag-track"><span class="tht-rep-tag-fill" style="width:${pct}%"></span></span>
					<span class="tht-rep-tag-count">${t.count} · ${share}%</span>
				`;
				tagList.appendChild(row);
			}
			pane.appendChild(tagList);
		}

		// Period coverage
		if (periods.length > 0) {
			const pHeading = document.createElement('div');
			pHeading.className = 'tui-field-label';
			pHeading.style.marginTop = '18px';
			pHeading.textContent = 'Periods Logged';
			pane.appendChild(pHeading);

			const pGrid = document.createElement('div');
			pGrid.className = 'tht-rep-kpis';
			for (const p of periods) {
				const card = document.createElement('div');
				card.className = 'tht-rep-kpi';
				card.innerHTML = `
					<div class="tht-rep-kpi-val">${p.daysLogged}</div>
					<div class="tht-rep-kpi-lbl"><span class="tht-period-icon" data-color="${escapeHtml(p.color || 'blue')}" style="margin-right:6px;">${renderIconHtml(p.icon)}</span>${escapeHtml(p.name)}</div>
				`;
				pGrid.appendChild(card);
			}
			pane.appendChild(pGrid);
		}

		// Daily Memories timeline
		const mHeading = document.createElement('div');
		mHeading.className = 'tui-field-label';
		mHeading.style.marginTop = '18px';
		mHeading.textContent = 'Memories';
		pane.appendChild(mHeading);

		if (memories.length === 0) {
			pane.appendChild(createEmptyHint('No daily memories recorded in this period yet.'));
		} else {
			const mList = document.createElement('div');
			mList.className = 'tui-list';
			for (const m of memories) {
				const item = document.createElement('div');
				item.className = 'tui-list-item tht-memory-item';
				item.innerHTML = `<span class="tht-memory-date">${escapeHtml(m.iso)}</span><span class="tht-memory-text">${escapeHtml(m.text)}</span>`;
				const rec = recordsByDate[m.iso];
				if (rec && typeof onOpenRecord === 'function') {
					item.style.cursor = 'pointer';
					item.addEventListener('click', () => { handle?.close(); onOpenRecord(rec); });
				}
				mList.appendChild(item);
			}
			pane.appendChild(mList);
		}
	};

	const downloadTextFile = (filename, content, mimeType) => {
		try {
			const blob = new Blob([content], { type: mimeType });
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = filename;
			document.body.appendChild(a);
			a.click();
			a.remove();
			setTimeout(() => URL.revokeObjectURL(url), 1000);
		} catch (err) {
			console.error('[Habit Tracker] Failed to export report:', err);
		}
	};

	const footerActions = [
		{
			label: 'Export CSV',
			variant: 'ghost',
			onClick: () => {
				const p = getPeriod();
				const slug = `${mode}-${p.dates[0] || todayIso}`;
				downloadTextFile(`habit-tracker-${slug}.csv`, exportReportAsCsv(catalog, entriesByDate, p.dates), 'text/csv;charset=utf-8');
			}
		},
		{
			label: 'Export JSON',
			variant: 'ghost',
			onClick: () => {
				const p = getPeriod();
				const slug = `${mode}-${p.dates[0] || todayIso}`;
				downloadTextFile(`habit-tracker-${slug}.json`, exportReportAsJson(catalog, entriesByDate, p.dates, p.label), 'application/json;charset=utf-8');
			}
		}
	];
	if (typeof onOpenSettings === 'function') {
		footerActions.push({
			label: 'Settings',
			variant: 'default',
			onClick: ({ close }) => {
				close();
				onOpenSettings();
			}
		});
	}
	footerActions.push({
		label: 'Done',
		variant: 'primary',
		onClick: ({ close }) => close()
	});

	handle = openSettingsModal({
		title: 'Habit Reports',
		iconClass: 'ti-chart-bar',
		backdropClass: 'tht-reports-modal',
		navItems,
		initialTab,
		searchPlaceholder: 'Search reports...',
		footerNote: 'Click any day cell to open its Journal entry.',
		footerActions,
		ui,
		onClose: () => {
			if (activeReportsHandle === handle) activeReportsHandle = null;
		},
		renderPage: (tabId, pane) => {
			if (tabId === 'overview') renderOverviewTab(pane);
			else if (tabId === 'matrix') renderMatrixTab(pane);
			else renderActivitiesTab(pane);
		}
	});

	activeReportsHandle = handle;
}
