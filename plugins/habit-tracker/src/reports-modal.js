/**
 * Habit Tracker Overview & Reports Modal powered by @shared/thymer-ui.
 * Inspired by HelloHabit Reports (Week / Month / Year heatmaps & %),
 * HabitBox (numeric bar charts), and Bullet Journal monthly dot trackers —
 * adapted 100% to Thymer's native theme tokens.
 */

import {
	getLocalIsoDate,
	hasRecordedValue,
	isHabitActiveOnDate,
	normalizeQuitStartDate,
	formatScheduleLabel,
	formatHabitTimeRange
} from './schema.js';
import {
	buildPeriodDates,
	shiftPeriodAnchor,
	computeHabitStats,
	computeNumericLineChartData,
	computeActivitiesBreakdown,
	exportReportAsCsv,
	exportReportAsJson,
	addDaysIso,
	fromIsoDate
} from './analytics.js';
import {
	openSettingsModal,
	createPageHeader,
	createEmptyHint,
	createDateNavigator,
	renderIconHtml,
	escapeHtml,
	closeModalGroup
} from '../../../shared/thymer-ui/index.js';

export function closeActiveReportsModal() {
	closeModalGroup('habit-tracker');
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
 *   onOpenTracker?: (iso?: string) => void,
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
	onOpenTracker = null,
	onOpenPlanner = null,
	onOpenSettings = null
}) {
	const todayIso = getLocalIsoDate();
	let mode = 'month'; // 'week' | 'month' | 'year'
	let anchorIso = todayIso;
	let activeTab = initialTab;
	let handle = null;
	const colorByTypeMap = new Map();
	const pinnedOptionMap = new Map();
	const getPeriod = () => buildPeriodDates(activeTab === 'matrix' ? 'month' : mode, anchorIso);

	const openDayFromReport = (iso) => {
		if (!iso) return;
		if (typeof onOpenTracker === 'function') {
			handle?.close();
			onOpenTracker(iso);
			return;
		}
		const rec = recordsByDate[iso];
		if (rec && typeof onOpenRecord === 'function') {
			handle?.close();
			onOpenRecord(rec);
		}
	};

	const canOpenDay = (iso) => typeof onOpenTracker === 'function' || (Boolean(recordsByDate[iso]) && typeof onOpenRecord === 'function');

	const hasAnyMemory = Object.values(entriesByDate || {}).some(
		(e) => typeof e?.memory === 'string' && e.memory.trim().length > 0
	);
	const showMemoriesTab = catalog.activities?.showMemory !== false || hasAnyMemory;

	const isHabitVisibleInPeriod = (habit, dates) => {
		const startQuit = habit.type === 'quit' ? normalizeQuitStartDate(habit.quitStartedAt) : null;
		return (dates || []).some((iso) => {
			if (hasRecordedValue(habit, entriesByDate[iso]?.values?.[habit.id])) return true;
			if (!isHabitActiveOnDate(habit, iso)) return false;
			if (startQuit && (iso < startQuit || iso > todayIso)) return false;
			return true;
		});
	};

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
			label: 'Activities',
			icon: 'ti-clock',
			keywords: 'activities tags periods journal log'
		},
		...(showMemoriesTab ? [{
			id: 'memories',
			group: 'Reports',
			label: 'Memories',
			icon: 'ti-sparkles',
			keywords: 'memories highlights bullet journal diary notes'
		}] : []),
		{
			id: 'archived',
			group: 'History',
			label: 'Archived & Changes',
			icon: 'ti-archive',
			keywords: 'archived old habits periods history routine changes schedule',
			badge: () => catalog.habits.filter((h) => !h.active).length + (catalog.activities?.periods || []).filter((p) => !p.active).length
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

		const activeMode = allowModeSwitch ? mode : 'month';
		const nav = createDateNavigator({
			value: anchorIso,
			label: period.label,
			title: 'Jump to Today',
			isCurrent: period.dates.includes(todayIso),
			prevTitle: `Previous ${activeMode}`,
			nextTitle: `Next ${activeMode}`,
			calendarTitle: 'Select date',
			onPrev: () => {
				anchorIso = shiftPeriodAnchor(activeMode, anchorIso, -1);
				handle?.rerender();
			},
			onToday: () => {
				anchorIso = todayIso;
				handle?.rerender();
			},
			onNext: () => {
				anchorIso = shiftPeriodAnchor(activeMode, anchorIso, 1);
				handle?.rerender();
			},
			onSelectDate: (iso) => {
				anchorIso = iso;
				handle?.rerender();
			}
		});
		nav.classList.add('tht-rep-nav');
		bar.appendChild(nav);

		return { bar, period };
	};

	const renderOverviewTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Habit Overview',
				'Streaks and completion across your Journal.'
			)
		);

		const { bar, period } = createPeriodToolbar({ allowModeSwitch: true });
		pane.appendChild(bar);

		const visibleHabits = catalog.habits.filter((h) => isHabitVisibleInPeriod(h, period.dates));
		if (visibleHabits.length === 0) {
			pane.appendChild(createEmptyHint('No habits in this period.'));
			return;
		}

		const allStats = visibleHabits.map((h) => ({
			habit: h,
			stats: computeHabitStats(h, entriesByDate, period.dates, todayIso, catalog)
		}));

		const activeStats = allStats.filter((s) => s.habit.active);
		const kpiStats = activeStats.length > 0 ? activeStats : allStats;

		// Summary KPI cards
		const avgRate = Math.round(kpiStats.reduce((sum, s) => sum + s.stats.rate, 0) / kpiStats.length);
		const bestCurrentStreak = kpiStats.reduce((max, s) => Math.max(max, s.stats.currentStreak), 0);
		const totalChecks = kpiStats.reduce((sum, s) => sum + s.stats.completedDays, 0);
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
				: (habit.type === 'quit' && stats.target > 0
					? `<span class="tht-rep-meta">· ${stats.currentStreak}/${stats.target}d goal</span>`
					: '');
			const archivedBadge = !habit.active ? '<span class="tht-badge-archived">archived</span>' : '';
			titlePart.innerHTML = `
				<span class="tht-rep-card-icon">${renderIconHtml(habit.icon)}</span>
				<span class="tht-rep-card-name">${escapeHtml(habit.name)}</span>
				${goalMeta}
				${archivedBadge}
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
				<span title="Best streak in this period (All-time best: ${stats.allTimeBestStreak || 0}d)">Best streak: ${stats.bestStreak || 0}d</span>
			`;
			card.appendChild(subRow);

			const progBar = document.createElement('div');
			progBar.className = 'tht-rep-progress-bar';
			progBar.innerHTML = `<div class="tht-rep-progress-fill" style="width:${Math.max(0, Math.min(100, stats.rate))}%"></div>`;
			card.appendChild(progBar);

			const isChoiceHabit = habit.type === 'select' || habit.type === 'multiselect';
			const optionColorMap = new Map((habit.options || []).map((o) => [o.id, o.color || habit.color || 'blue']));
			const optionLabelMap = new Map((habit.options || []).map((o) => [o.id, o.label || o.id]));
			const getSelectedIds = (pt) => {
				if (!isChoiceHabit) return [];
				if (habit.type === 'select') return typeof pt.value === 'string' && pt.value ? [pt.value] : [];
				return Array.isArray(pt.value) ? pt.value.filter(Boolean) : [];
			};
			const formatCellTitle = (pt) => {
				if (pt.isBeforeStart) return `${pt.iso} · Before start`;
				if (pt.isFuture) return `${pt.iso} · Future`;
				if (isChoiceHabit) {
					const ids = getSelectedIds(pt);
					const labels = ids.map((id) => optionLabelMap.get(id) || id);
					if (labels.length > 0) return `${pt.iso} · ${labels.join(', ')}`;
					return `${pt.iso}${!pt.scheduled ? ' · Rest day' : ''}`;
				}
				if (habit.type === 'quit') {
					if (pt.value === 'slipped' || pt.value?.slipped === true) return `${pt.iso} · Slipped`;
					if (pt.done) return `${pt.iso} · Clean`;
					return `${pt.iso}${!pt.scheduled ? ' · Rest day' : ''}`;
				}
				return `${pt.iso}${pt.done ? (habit.type === 'number' ? `: ${pt.numVal}` : ' · Done') : (!pt.scheduled ? ' · Rest day' : '')}`;
			};
			const dayCells = [];

			// Visualization: Line chart for numeric habits, Week grid or Heatmap grid otherwise
			if (habit.type === 'number') {
				const chartWrap = document.createElement('div');
				chartWrap.className = 'tht-rep-line-wrap';

				const chartData = computeNumericLineChartData(stats.series, stats.target);
				const svgNS = 'http://www.w3.org/2000/svg';
				const svg = document.createElementNS(svgNS, 'svg');
				svg.setAttribute('class', 'tht-rep-line-svg');
				svg.setAttribute('viewBox', `0 0 ${chartData.width} ${chartData.height}`);
				svg.setAttribute('preserveAspectRatio', 'none');

				const gradId = `tht-line-grad-${String(habit.id).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
				const defs = document.createElementNS(svgNS, 'defs');
				const grad = document.createElementNS(svgNS, 'linearGradient');
				grad.setAttribute('id', gradId);
				grad.setAttribute('x1', '0');
				grad.setAttribute('y1', '0');
				grad.setAttribute('x2', '0');
				grad.setAttribute('y2', '1');
				const stop1 = document.createElementNS(svgNS, 'stop');
				stop1.setAttribute('offset', '0%');
				stop1.setAttribute('stop-color', 'var(--rep-fg)');
				stop1.setAttribute('stop-opacity', '0.26');
				const stop2 = document.createElementNS(svgNS, 'stop');
				stop2.setAttribute('offset', '100%');
				stop2.setAttribute('stop-color', 'var(--rep-fg)');
				stop2.setAttribute('stop-opacity', '0.02');
				grad.append(stop1, stop2);
				defs.appendChild(grad);
				svg.appendChild(defs);

				const baseLine = document.createElementNS(svgNS, 'line');
				baseLine.setAttribute('x1', '10');
				baseLine.setAttribute('y1', String(chartData.baselineY));
				baseLine.setAttribute('x2', String(chartData.width - 10));
				baseLine.setAttribute('y2', String(chartData.baselineY));
				baseLine.setAttribute('class', 'tht-rep-line-baseline');
				svg.appendChild(baseLine);

				if (chartData.targetY !== null) {
					const targetLine = document.createElementNS(svgNS, 'line');
					targetLine.setAttribute('x1', '10');
					targetLine.setAttribute('y1', String(chartData.targetY));
					targetLine.setAttribute('x2', String(chartData.width - 10));
					targetLine.setAttribute('y2', String(chartData.targetY));
					targetLine.setAttribute('class', 'tht-rep-line-target');
					svg.appendChild(targetLine);
				}

				if (chartData.areaPoints) {
					const area = document.createElementNS(svgNS, 'polygon');
					area.setAttribute('points', chartData.areaPoints);
					area.setAttribute('fill', `url(#${gradId})`);
					svg.appendChild(area);
				}

				if (chartData.polylinePoints) {
					const line = document.createElementNS(svgNS, 'polyline');
					line.setAttribute('points', chartData.polylinePoints);
					line.setAttribute('class', 'tht-rep-line-path');
					svg.appendChild(line);
				}

				chartWrap.appendChild(svg);

				// Interactive clickable dot overlay in week & month modes
				if (mode !== 'year') {
					const dotsLayer = document.createElement('div');
					dotsLayer.className = 'tht-rep-line-dots';
					const unitStr = habit.unit ? ` ${habit.unit}` : '';
					for (const pt of chartData.elapsedPoints) {
						const dotBtn = document.createElement('button');
						dotBtn.type = 'button';
						dotBtn.className = `tht-rep-line-dot${pt.hasValue ? ' is-val' : ''}${pt.iso === todayIso ? ' is-today' : ''}`;
						dotBtn.style.left = `${(pt.x / chartData.width) * 100}%`;
						dotBtn.style.top = `${(pt.y / chartData.height) * 100}%`;
						dotBtn.title = `${pt.iso}: ${pt.numVal}${unitStr}`;
						if (canOpenDay(pt.iso)) {
							dotBtn.addEventListener('click', () => openDayFromReport(pt.iso));
						}
						dotsLayer.appendChild(dotBtn);
					}
					chartWrap.appendChild(dotsLayer);
				}

				const axis = document.createElement('div');
				axis.className = 'tht-rep-line-axis';
				const unitStr = habit.unit ? ` ${escapeHtml(habit.unit)}` : '';
				if (mode === 'week') {
					axis.innerHTML = stats.series.map((pt) => {
						const d = fromIsoDate(pt.iso);
						const lbl = `${d.toLocaleDateString('en-US', { weekday: 'short' })} ${d.getDate()}`;
						return `<span class="${pt.iso === todayIso ? 'is-today' : ''}">${escapeHtml(lbl)}</span>`;
					}).join('');
				} else if (mode === 'year') {
					axis.innerHTML = `<span>Jan</span><span>Apr</span><span>Jul</span><span>Oct</span><span>Max: ${stats.maxValue}${unitStr}</span>`;
				} else {
					const midIdx = Math.floor(stats.series.length / 2);
					const startLbl = stats.series[0]?.iso.slice(8).replace(/^0/, '') || '1';
					const midLbl = stats.series[midIdx]?.iso.slice(8).replace(/^0/, '') || '15';
					const endLbl = stats.series[stats.series.length - 1]?.iso.slice(8).replace(/^0/, '') || '30';
					axis.innerHTML = `<span>${startLbl}</span><span>${midLbl}</span><span>${endLbl}</span><span>Max: ${stats.maxValue}${unitStr}</span>`;
				}
				chartWrap.appendChild(axis);
				card.appendChild(chartWrap);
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
					cell.title = formatCellTitle(pt);
					cell.innerHTML = `<span class="tht-rep-week-dow">${escapeHtml(dow)}</span><span class="tht-rep-week-num">${dayNum}</span>`;
					if (canOpenDay(pt.iso)) {
						cell.addEventListener('click', () => openDayFromReport(pt.iso));
					}
					dayCells.push({ el: cell, ids: getSelectedIds(pt) });
					weekGrid.appendChild(cell);
				}
				card.appendChild(weekGrid);
			} else if (mode === 'year') {
				const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
				const yearWrap = document.createElement('div');
				yearWrap.className = 'tht-rep-year-wrap';

				const weekdaysEl = document.createElement('div');
				weekdaysEl.className = 'tht-rep-year-weekdays';
				weekdaysEl.setAttribute('aria-hidden', 'true');
				const wdLabels = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];
				for (const lbl of wdLabels) {
					const sp = document.createElement('span');
					sp.textContent = lbl;
					weekdaysEl.appendChild(sp);
				}

				const scrollEl = document.createElement('div');
				scrollEl.className = 'tht-rep-year-scroll tui-scroll';

				const monthsEl = document.createElement('div');
				monthsEl.className = 'tht-rep-year-months';
				monthsEl.setAttribute('aria-hidden', 'true');

				const heat = document.createElement('div');
				heat.className = 'tht-rep-heatmap is-year';

				let leadOffset = 0;
				if (stats.series.length > 0) {
					const [y0, m0, d0] = stats.series[0].iso.split('-').map(Number);
					const dow0 = new Date(y0, m0 - 1, d0, 12, 0, 0).getDay();
					leadOffset = (dow0 + 6) % 7; // Monday = 0 .. Sunday = 6
					for (let s = 0; s < leadOffset; s++) {
						const spacer = document.createElement('span');
						spacer.className = 'tht-rep-heat-spacer';
						spacer.setAttribute('aria-hidden', 'true');
						heat.appendChild(spacer);
					}
				}

				let lastMonth = -1;
				let lastLabelCol = -3;
				const monthLabelEls = [];
				const syncMonthHover = (activeMonth) => {
					for (const { el, month } of dayCells) {
						if (activeMonth == null) {
							el.classList.remove('is-month-dim', 'is-month-match');
						} else {
							el.classList.toggle('is-month-match', month === activeMonth);
							el.classList.toggle('is-month-dim', month !== activeMonth);
						}
					}
					for (const { el, month } of monthLabelEls) {
						el.classList.toggle('is-active', activeMonth === month);
					}
				};

				stats.series.forEach((pt, idx) => {
					const col = Math.floor((leadOffset + idx) / 7);
					const [, m] = pt.iso.split('-').map(Number);
					if (m !== lastMonth) {
						lastMonth = m;
						if (col - lastLabelCol >= 2) {
							const mLbl = document.createElement('span');
							mLbl.className = 'tht-rep-year-month-lbl';
							mLbl.textContent = MONTH_SHORT[m - 1] || '';
							mLbl.style.gridColumn = String(col + 1);
							mLbl.addEventListener('mouseenter', () => syncMonthHover(m));
							mLbl.addEventListener('mouseleave', () => syncMonthHover(null));
							monthsEl.appendChild(mLbl);
							monthLabelEls.push({ el: mLbl, month: m });
							lastLabelCol = col;
						}
					}

					const cell = document.createElement('button');
					cell.type = 'button';
					cell.className = `tht-rep-heat-cell${pt.done ? ' is-done' : ''}${!pt.scheduled ? ' is-rest' : ''}${pt.isFuture ? ' is-future' : ''}${pt.iso === todayIso ? ' is-today' : ''}`;
					if (pt.done && pt.intensity > 0 && pt.intensity < 1) {
						cell.style.opacity = String(0.35 + pt.intensity * 0.65);
					}
					cell.title = formatCellTitle(pt);
					if (canOpenDay(pt.iso)) {
						cell.addEventListener('click', () => openDayFromReport(pt.iso));
					}
					dayCells.push({ el: cell, ids: getSelectedIds(pt), month: m });
					heat.appendChild(cell);
				});

				scrollEl.append(monthsEl, heat);
				yearWrap.append(weekdaysEl, scrollEl);
				card.appendChild(yearWrap);
			} else {
				const heat = document.createElement('div');
				heat.className = 'tht-rep-heatmap is-month';
				for (const pt of stats.series) {
					const cell = document.createElement('button');
					cell.type = 'button';
					cell.className = `tht-rep-heat-cell${pt.done ? ' is-done' : ''}${!pt.scheduled ? ' is-rest' : ''}${pt.isFuture ? ' is-future' : ''}${pt.iso === todayIso ? ' is-today' : ''}`;
					if (pt.done && pt.intensity > 0 && pt.intensity < 1) {
						cell.style.opacity = String(0.35 + pt.intensity * 0.65);
					}
					cell.title = formatCellTitle(pt);
					if (canOpenDay(pt.iso)) {
						cell.addEventListener('click', () => openDayFromReport(pt.iso));
					}
					dayCells.push({ el: cell, ids: getSelectedIds(pt) });
					heat.appendChild(cell);
				}
				card.appendChild(heat);
			}

			// Option breakdown for select / multiselect habits ("by type")
			if (stats.optionBreakdown?.items?.length > 0) {
				let hoverOptionId = null;
				const prefSet = new Set(Array.isArray(habit.preferredOptionIds) ? habit.preferredOptionIds : []);
				const optRowEls = [];

				const syncChoiceVisuals = () => {
					const pinnedId = pinnedOptionMap.get(habit.id) || null;
					const activeFilterId = hoverOptionId || pinnedId;
					const isColorByType = Boolean(colorByTypeMap.get(habit.id));

					for (const { el, ids } of dayCells) {
						if (activeFilterId) {
							const isMatch = ids.includes(activeFilterId);
							el.classList.toggle('is-opt-match', isMatch);
							el.classList.toggle('is-opt-dim', !isMatch);
							if (isMatch) {
								el.dataset.color = optionColorMap.get(activeFilterId) || habit.color || 'blue';
								el.classList.add('has-opt-color');
							} else if (isColorByType && ids.length > 0) {
								el.dataset.color = optionColorMap.get(ids[0]) || habit.color || 'blue';
								el.classList.add('has-opt-color');
							} else {
								delete el.dataset.color;
								el.classList.remove('has-opt-color');
							}
						} else {
							el.classList.remove('is-opt-match', 'is-opt-dim');
							if (isColorByType && ids.length > 0) {
								el.dataset.color = optionColorMap.get(ids[0]) || habit.color || 'blue';
								el.classList.add('has-opt-color');
							} else {
								delete el.dataset.color;
								el.classList.remove('has-opt-color');
							}
						}
					}

					for (const { id, row } of optRowEls) {
						row.classList.toggle('is-pinned', pinnedId === id);
					}
				};

				const bdWrap = document.createElement('div');
				bdWrap.className = 'tht-rep-opt-breakdown';

				const bdHead = document.createElement('div');
				bdHead.className = 'tht-rep-opt-head';

				const bdTitle = document.createElement('div');
				bdTitle.className = 'tht-rep-opt-title';
				bdTitle.textContent = `By type (${stats.optionBreakdown.totalSelections})`;

				const colorToggle = document.createElement('button');
				colorToggle.type = 'button';
				colorToggle.className = `tht-rep-color-btn${colorByTypeMap.get(habit.id) ? ' is-active' : ''}`;
				colorToggle.innerHTML = `<i class="ti ti-palette" aria-hidden="true"></i><span>Color by type</span>`;
				colorToggle.title = 'Color each day by its selected choice';
				colorToggle.setAttribute('aria-pressed', String(Boolean(colorByTypeMap.get(habit.id))));
				colorToggle.addEventListener('click', () => {
					const next = !colorByTypeMap.get(habit.id);
					colorByTypeMap.set(habit.id, next);
					colorToggle.classList.toggle('is-active', next);
					colorToggle.setAttribute('aria-pressed', String(next));
					syncChoiceVisuals();
				});

				bdHead.append(bdTitle, colorToggle);
				bdWrap.appendChild(bdHead);

				const optList = document.createElement('div');
				optList.className = 'tht-rep-tag-bars';
				const maxOptCount = stats.optionBreakdown.items[0].count || 1;
				for (const item of stats.optionBreakdown.items) {
					const row = document.createElement('button');
					row.type = 'button';
					row.className = 'tht-rep-tag-row tht-rep-opt-row';
					row.dataset.color = item.color;
					row.title = 'Hover to preview days · Click to pin filter';
					const barPct = Math.max(6, Math.round((item.count / maxOptCount) * 100));
					const starHtml = prefSet.has(item.id)
						? `<i class="ti ti-star tht-rep-pref-star" title="Preferred choice" aria-hidden="true"></i>`
						: '';
					row.innerHTML = `
						<span class="tht-pill" data-color="${escapeHtml(item.color)}">
							${item.icon ? `<span class="tht-pill-icon">${renderIconHtml(item.icon)}</span>` : ''}
							<span>${escapeHtml(item.label)}</span>
							${starHtml}
						</span>
						<span class="tht-rep-tag-track"><span class="tht-rep-tag-fill" style="width:${barPct}%"></span></span>
						<span class="tht-rep-tag-count">${item.count} · ${item.pct}%</span>
					`;
					row.addEventListener('mouseenter', () => {
						hoverOptionId = item.id;
						syncChoiceVisuals();
					});
					row.addEventListener('mouseleave', () => {
						if (hoverOptionId === item.id) {
							hoverOptionId = null;
							syncChoiceVisuals();
						}
					});
					row.addEventListener('focus', () => {
						hoverOptionId = item.id;
						syncChoiceVisuals();
					});
					row.addEventListener('blur', () => {
						if (hoverOptionId === item.id) {
							hoverOptionId = null;
							syncChoiceVisuals();
						}
					});
					row.addEventListener('click', () => {
						const cur = pinnedOptionMap.get(habit.id);
						if (cur === item.id) pinnedOptionMap.delete(habit.id);
						else pinnedOptionMap.set(habit.id, item.id);
						syncChoiceVisuals();
					});
					optRowEls.push({ id: item.id, row });
					optList.appendChild(row);
				}
				bdWrap.appendChild(optList);
				card.appendChild(bdWrap);
				syncChoiceVisuals();
			}

			cardsWrap.appendChild(card);
		}

		pane.appendChild(cardsWrap);
	};

	const renderMatrixTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Monthly Matrix',
				'Monthly dot grid. Click a day to open it.'
			)
		);

		const { bar, period } = createPeriodToolbar({ allowModeSwitch: false });
		pane.appendChild(bar);

		const visibleHabits = catalog.habits.filter((h) => isHabitVisibleInPeriod(h, period.dates));
		if (visibleHabits.length === 0) {
			pane.appendChild(createEmptyHint('No habits in this period.'));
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
			const dow = fromIsoDate(iso).getDay();
			const isWeekend = dow === 0 || dow === 6;
			const th = document.createElement('th');
			th.className = `tht-matrix-day-col${isWeekend ? ' is-weekend' : ''}${iso === todayIso ? ' is-today' : ''}`;
			th.textContent = iso.slice(8).replace(/^0/, '');
			th.title = iso;
			if (canOpenDay(iso)) {
				th.style.cursor = 'pointer';
				th.addEventListener('click', () => openDayFromReport(iso));
			}
			hRow.appendChild(th);
		}
		const rateTh = document.createElement('th');
		rateTh.className = 'tht-matrix-rate-col';
		rateTh.textContent = '%';
		rateTh.title = 'Completion rate in this month';
		hRow.appendChild(rateTh);
		thead.appendChild(hRow);
		table.appendChild(thead);

		const tbody = document.createElement('tbody');
		for (const habit of visibleHabits) {
			const stats = computeHabitStats(habit, entriesByDate, period.dates, todayIso, catalog);
			const tr = document.createElement('tr');
			tr.dataset.color = habit.color || 'blue';

			const nameTd = document.createElement('td');
			nameTd.className = 'tht-matrix-habit-col';
			const archivedBadge = !habit.active ? '<span class="tht-badge-archived">archived</span>' : '';
			nameTd.innerHTML = `<span class="tht-matrix-habit-lbl"><span class="tht-habit-icon">${renderIconHtml(habit.icon)}</span><span>${escapeHtml(habit.name)}</span>${archivedBadge}</span>`;
			tr.appendChild(nameTd);

			for (const pt of stats.series) {
				const td = document.createElement('td');
				td.className = `tht-matrix-cell${pt.iso === todayIso ? ' is-today' : ''}`;
				const dot = document.createElement('span');
				dot.className = `tht-matrix-dot${pt.done ? ' is-done' : ''}${!pt.scheduled ? ' is-rest' : ''}${pt.isFuture ? ' is-future' : ''}`;
				td.title = `${habit.name} · ${pt.iso}${pt.done ? (habit.type === 'number' ? `: ${pt.numVal}` : ' · Done') : (!pt.scheduled ? ' · Rest day' : '')}`;
				td.appendChild(dot);
				if (canOpenDay(pt.iso)) {
					td.style.cursor = 'pointer';
					td.addEventListener('click', () => openDayFromReport(pt.iso));
				}
				tr.appendChild(td);
			}
			const rateTd = document.createElement('td');
			rateTd.className = 'tht-matrix-rate-col';
			rateTd.textContent = `${stats.rate}%`;
			rateTd.title = `${stats.completedDays}/${stats.elapsedDays} days`;
			tr.appendChild(rateTd);
			tbody.appendChild(tr);
		}
		table.appendChild(tbody);
		scrollWrap.appendChild(table);
		pane.appendChild(scrollWrap);
	};

	const renderActivitiesTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Activities',
				'Activity tag breakdown and period coverage.'
			)
		);

		const { bar, period } = createPeriodToolbar({ allowModeSwitch: true });
		pane.appendChild(bar);

		const { tags, periods } = computeActivitiesBreakdown(catalog, entriesByDate, period.dates);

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
			{ label: 'Unique Tags', value: String(tags.length) }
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
			pane.appendChild(createEmptyHint('No activities in this period.'));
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
					<div class="tht-rep-kpi-lbl tht-rep-kpi-lbl-row"><span class="tht-period-icon" data-color="${escapeHtml(p.color || 'blue')}">${renderIconHtml(p.icon)}</span><span>${escapeHtml(p.name)}</span></div>
				`;
				pGrid.appendChild(card);
			}
			pane.appendChild(pGrid);
		}
	};

	const renderMemoriesTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Memories',
				'Daily highlights listed in bullet-journal order. Click any entry to open that day.'
			)
		);

		const { bar, period } = createPeriodToolbar({ allowModeSwitch: true });
		pane.appendChild(bar);

		const { memories } = computeActivitiesBreakdown(catalog, entriesByDate, period.dates);

		if (memories.length === 0) {
			pane.appendChild(createEmptyHint('No memories logged in this period.'));
			return;
		}

		const summary = document.createElement('div');
		summary.className = 'tui-field-label';
		summary.textContent = `${memories.length} memor${memories.length === 1 ? 'y' : 'ies'} in ${period.label}`;
		pane.appendChild(summary);

		const mList = document.createElement('div');
		mList.className = 'tui-list tht-memories-bujo';
		for (const m of memories) {
			const dObj = fromIsoDate(m.iso);
			const dateBadge = dObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
			const item = document.createElement('div');
			item.className = 'tui-list-item tht-memory-item';
			item.innerHTML = `
				<span class="tht-memory-date" title="${escapeHtml(m.iso)}">${escapeHtml(dateBadge)}</span>
				<span class="tht-memory-text">${escapeHtml(m.text)}</span>
			`;
			if (canOpenDay(m.iso)) {
				item.style.cursor = 'pointer';
				item.addEventListener('click', () => openDayFromReport(m.iso));
			}
			mList.appendChild(item);
		}
		pane.appendChild(mList);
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

	const renderArchivedTab = (pane) => {
		pane.appendChild(
			createPageHeader(
				'Archived & Routine History',
				'Historical performance for archived habits and periods, plus all scheduled routine changes.'
			)
		);

		const allEntryDates = Object.keys(entriesByDate || {}).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
		const earliestEntryIso = allEntryDates[0] || todayIso;

		const buildRangeDates = (startIso, endIso) => {
			const out = [];
			if (!startIso || !endIso || startIso > endIso) return out;
			let cur = startIso;
			let safety = 0;
			while (cur <= endIso && safety < 4000) {
				safety++;
				out.push(cur);
				cur = addDaysIso(cur, 1);
			}
			return out;
		};

		const renderScheduleTimeline = (item) => {
			const hist = Array.isArray(item?.scheduleHistory) ? item.scheduleHistory : [];
			if (hist.length === 0) return null;
			const wrap = document.createElement('div');
			wrap.className = 'tht-sched-history-list';
			wrap.style.marginTop = '8px';
			for (const snap of hist) {
				const chip = document.createElement('span');
				chip.className = 'tht-type-chip';
				const t = formatHabitTimeRange(snap);
				const eff = snap.effectiveFrom === '1970-01-01' ? 'Initial' : `From ${snap.effectiveFrom}`;
				chip.textContent = `${eff}: ${formatScheduleLabel(snap.daysOfWeek)}${t ? ` · ${t}` : ''}`;
				wrap.appendChild(chip);
			}
			return wrap;
		};

		const archivedHabits = (catalog.habits || []).filter((h) => !h.active);
		const hHeading = document.createElement('div');
		hHeading.className = 'tui-field-label';
		hHeading.textContent = `Archived Habits (${archivedHabits.length})`;
		pane.appendChild(hHeading);

		if (archivedHabits.length === 0) {
			pane.appendChild(createEmptyHint('No archived habits yet.'));
		} else {
			const cardsWrap = document.createElement('div');
			cardsWrap.className = 'tht-rep-cards';
			cardsWrap.style.marginBottom = '18px';

			for (const habit of archivedHabits) {
				const startIso = habit.createdAt || earliestEntryIso;
				const endIso = habit.archivedAt && habit.archivedAt > startIso
					? addDaysIso(habit.archivedAt, -1)
					: (habit.archivedAt || todayIso);
				const spanDates = buildRangeDates(startIso, endIso <= todayIso ? endIso : todayIso);
				const stats = computeHabitStats(habit, entriesByDate, spanDates, todayIso, catalog);

				const card = document.createElement('div');
				card.className = 'tht-rep-card';
				card.dataset.color = habit.color || 'blue';

				const head = document.createElement('div');
				head.className = 'tht-rep-card-head';

				const titlePart = document.createElement('div');
				titlePart.className = 'tht-rep-card-title';
				const lifeStr = `${startIso} → ${habit.archivedAt || 'archived'}`;
				titlePart.innerHTML = `
					<span class="tht-rep-card-icon">${renderIconHtml(habit.icon)}</span>
					<span class="tht-rep-card-name">${escapeHtml(habit.name)}</span>
					<span class="tht-rep-meta">· ${escapeHtml(lifeStr)}</span>
				`;

				const rightPart = document.createElement('div');
				rightPart.className = 'tht-rep-card-stats';
				if (habit.type === 'number' && stats.totalValue > 0) {
					const unitStr = habit.unit ? ` ${escapeHtml(habit.unit)}` : '';
					rightPart.innerHTML += `<span class="tht-rep-meta">${stats.totalValue}${unitStr}</span>`;
				}
				rightPart.innerHTML += `<span class="tht-rep-rate">${stats.rate}%</span>`;

				head.append(titlePart, rightPart);
				card.appendChild(head);

				const subRow = document.createElement('div');
				subRow.className = 'tht-rep-card-sub';
				subRow.innerHTML = `
					<span>${stats.completedDays}/${stats.elapsedDays} scheduled days</span>
					<span>Best streak: ${stats.bestStreak || 0}d</span>
				`;
				card.appendChild(subRow);

				const progBar = document.createElement('div');
				progBar.className = 'tht-rep-progress-bar';
				progBar.innerHTML = `<div class="tht-rep-progress-fill" style="width:${Math.max(0, Math.min(100, stats.rate))}%"></div>`;
				card.appendChild(progBar);

				const timeline = renderScheduleTimeline(habit);
				if (timeline) card.appendChild(timeline);

				cardsWrap.appendChild(card);
			}
			pane.appendChild(cardsWrap);
		}

		const archivedPeriods = (catalog.activities?.periods || []).filter((p) => !p.active);
		const pHeading = document.createElement('div');
		pHeading.className = 'tui-field-label';
		pHeading.textContent = `Archived Activity Periods (${archivedPeriods.length})`;
		pane.appendChild(pHeading);

		if (archivedPeriods.length === 0) {
			pane.appendChild(createEmptyHint('No archived activity periods yet.'));
		} else {
			const pCards = document.createElement('div');
			pCards.className = 'tht-rep-cards';
			pCards.style.marginBottom = '18px';
			const tagsMap = new Map((catalog.activities?.tags || []).map((t) => [t.id, t]));

			for (const p of archivedPeriods) {
				let loggedDays = 0;
				const tagCounts = new Map();
				for (const iso of allEntryDates) {
					const arr = entriesByDate[iso]?.activities?.[p.id];
					if (Array.isArray(arr) && arr.length > 0) {
						loggedDays++;
						for (const tid of arr) {
							tagCounts.set(tid, (tagCounts.get(tid) || 0) + 1);
						}
					}
				}
				const topTags = [...tagCounts.entries()]
					.sort((a, b) => b[1] - a[1])
					.slice(0, 5)
					.map(([tid, cnt]) => `${tagsMap.get(tid)?.label || tid} (${cnt})`)
					.join(', ');

				const card = document.createElement('div');
				card.className = 'tht-rep-card';
				card.dataset.color = p.color || 'blue';
				const lifeStr = `${p.createdAt || earliestEntryIso} → ${p.archivedAt || 'archived'}`;
				card.innerHTML = `
					<div class="tht-rep-card-head">
						<div class="tht-rep-card-title">
							<span class="tht-rep-card-icon">${renderIconHtml(p.icon)}</span>
							<span class="tht-rep-card-name">${escapeHtml(p.name)}</span>
							<span class="tht-rep-meta">· ${escapeHtml(lifeStr)}</span>
						</div>
						<div class="tht-rep-card-stats">
							<span class="tht-rep-rate">${loggedDays}d logged</span>
						</div>
					</div>
					${topTags ? `<div class="tht-rep-card-sub"><span>Top activities: ${escapeHtml(topTags)}</span></div>` : ''}
				`;
				const timeline = renderScheduleTimeline(p);
				if (timeline) card.appendChild(timeline);
				pCards.appendChild(card);
			}
			pane.appendChild(pCards);
		}

		const activeChanged = [
			...(catalog.habits || []).filter((h) => h.active && Array.isArray(h.scheduleHistory) && h.scheduleHistory.length > 1)
				.map((h) => ({ kind: 'Habit', item: h })),
			...(catalog.activities?.periods || []).filter((p) => p.active && Array.isArray(p.scheduleHistory) && p.scheduleHistory.length > 1)
				.map((p) => ({ kind: 'Period', item: p }))
		];
		if (activeChanged.length > 0) {
			const cHeading = document.createElement('div');
			cHeading.className = 'tui-field-label';
			cHeading.textContent = `Active Routine Transitions (${activeChanged.length})`;
			pane.appendChild(cHeading);

			const cCards = document.createElement('div');
			cCards.className = 'tht-rep-cards';
			for (const { kind, item } of activeChanged) {
				const card = document.createElement('div');
				card.className = 'tht-rep-card';
				card.dataset.color = item.color || 'blue';
				card.innerHTML = `
					<div class="tht-rep-card-head">
						<div class="tht-rep-card-title">
							<span class="tht-rep-card-icon">${renderIconHtml(item.icon)}</span>
							<span class="tht-rep-card-name">${escapeHtml(item.name)}</span>
							<span class="tht-rep-meta">· ${kind}</span>
						</div>
					</div>
				`;
				const timeline = renderScheduleTimeline(item);
				if (timeline) card.appendChild(timeline);
				cCards.appendChild(card);
			}
			pane.appendChild(cCards);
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
	if (typeof onOpenTracker === 'function') {
		footerActions.push({
			label: 'Tracker',
			icon: 'ti-checkbox',
			variant: 'default',
			onClick: ({ close }) => {
				close();
				onOpenTracker();
			}
		});
	}
	if (typeof onOpenPlanner === 'function') {
		footerActions.push({
			label: 'Planner',
			icon: 'ti-calendar-event',
			variant: 'default',
			onClick: ({ close }) => {
				close();
				onOpenPlanner();
			}
		});
	}
	if (typeof onOpenSettings === 'function') {
		footerActions.push({
			label: 'Settings',
			icon: 'ti-settings',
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
		replaceGroup: 'habit-tracker',
		navItems,
		initialTab,
		searchPlaceholder: 'Search...',
		footerNote: 'Click a day to open its Tracker.',
		footerActions,
		ui,
		renderPage: (tabId, pane) => {
			activeTab = tabId;
			if (tabId === 'overview') renderOverviewTab(pane);
			else if (tabId === 'matrix') renderMatrixTab(pane);
			else if (tabId === 'memories') renderMemoriesTab(pane);
			else if (tabId === 'archived') renderArchivedTab(pane);
			else renderActivitiesTab(pane);
		}
	});
}
