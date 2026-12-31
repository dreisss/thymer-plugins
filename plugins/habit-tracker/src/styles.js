/**
 * 100% theme-native CSS for Habit Tracker.
 * Uses Thymer's built-in CSS tokens so it adapts seamlessly to any light or dark theme.
 */

export function buildStyles() {
	return /* css */ `
		/* Hide internal tracker_data JSON field if rendered in any property bar */
		[data-field-id="tracker_data"],
		[data-prop-id="tracker_data"],
		[data-property-id="tracker_data"] {
			display: none !important;
		}

		/* ====== Embedded Journal Section (matches Upcoming look & spacing) ====== */
		.tht-container {
			padding-bottom: 8px;
			margin-bottom: 7px;
			border-bottom: 1px solid var(--divider-color, rgba(128, 128, 128, 0.18));
			color: var(--text-default, inherit);
			font-family: inherit;
			font-size: var(--text-size-small, 14px);
		}

		.tht-header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			min-height: 22px;
			padding-bottom: 4px;
			font-size: var(--text-size-small, 14px);
			color: var(--text-muted, currentColor);
		}

		.tht-container.is-collapsed .tht-header {
			padding-bottom: 0;
		}

		.tht-toggle {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			padding: 0;
			margin: 0;
			border: none;
			background: transparent;
			color: inherit;
			font: inherit;
			line-height: 1;
			cursor: pointer;
			user-select: none;
		}

		.tht-toggle:hover {
			color: var(--text-default, currentColor);
		}

		.tht-caret {
			display: inline-block;
			flex-shrink: 0;
			width: 8px;
			height: 8px;
			background: currentColor;
			opacity: 0.7;
			clip-path: polygon(12.5% 25%, 87.5% 25%, 50% 78%);
			transform: rotate(0deg);
			transition: transform 0.14s ease;
		}

		.tht-container.is-collapsed .tht-toggle .tht-caret,
		.tht-group.is-collapsed .tht-group-toggle .tht-caret {
			transform: rotate(-90deg);
		}

		.tht-badge {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			box-sizing: border-box;
			min-width: 18px;
			height: 18px;
			padding: 1px 6px 0;
			font-size: 11px;
			font-weight: 500;
			font-variant-numeric: tabular-nums;
			line-height: 1;
			border-radius: 999px;
			color: var(--text-muted, currentColor);
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
			opacity: 0.85;
		}

		.tht-badge.is-complete {
			color: var(--enum-green-fg, #22c55e);
			background: var(--enum-green-bg, rgba(34, 197, 94, 0.16));
			opacity: 1;
		}

		.tht-header-actions {
			display: inline-flex;
			align-items: center;
			gap: 2px;
			opacity: 0;
			transition: opacity 120ms ease;
		}

		.tht-container:hover .tht-header-actions,
		.tht-container:focus-within .tht-header-actions {
			opacity: 1;
		}

		.tht-icon-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 22px;
			height: 22px;
			padding: 0;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-muted, currentColor);
			cursor: pointer;
			font-size: 14px;
			transition: background-color 100ms ease, color 100ms ease;
		}

		.tht-icon-btn:hover {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
			color: var(--text-default, currentColor);
		}

		.tht-body {
			display: flex;
			flex-direction: column;
			gap: 4px;
			padding-top: 4px;
		}

		.tht-container.is-collapsed .tht-body {
			display: none;
		}

		/* ====== Collapsible Group ====== */
		.tht-group {
			display: flex;
			flex-direction: column;
			gap: 6px;
			margin-top: 4px;
		}

		.tht-group-toggle {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			width: 100%;
			padding: 4px 6px;
			margin: 0;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-default, inherit);
			font-family: inherit;
			font-size: 0.92em;
			font-weight: 500;
			line-height: 1.2;
			cursor: pointer;
			user-select: none;
			box-sizing: border-box;
		}

		.tht-group-toggle:hover {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.1));
		}

		.tht-group-left {
			display: inline-flex;
			align-items: center;
			gap: 7px;
			min-width: 0;
		}

		.tht-group-right {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			flex-shrink: 0;
		}

		.tht-group-count {
			font-size: 11.5px;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted, currentColor);
		}

		.tht-group-ring {
			position: relative;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 20px;
			height: 20px;
		}

		.tht-group-ring svg {
			position: absolute;
			inset: 0;
			width: 20px;
			height: 20px;
		}

		.tht-group-ring-track {
			stroke: var(--divider-color, rgba(128, 128, 128, 0.28));
		}

		.tht-group-ring-bar {
			stroke: var(--color-primary-500, #5b8cff);
			stroke-linecap: round;
			transition: stroke-dashoffset 180ms ease, stroke 180ms ease;
		}

		.tht-group-ring-bar.is-complete {
			stroke: var(--enum-green-fg, #30a46c);
		}

		.tht-group-icon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 16px;
			height: 16px;
			font-size: 15px;
			line-height: 1;
			flex-shrink: 0;
			color: var(--text-muted, currentColor);
		}

		.tht-group-icon .ti,
		.tht-habit-icon .ti {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			line-height: 1;
		}

		.tht-group-rows {
			display: flex;
			flex-direction: column;
			gap: 6px;
			padding-left: 0;
		}

		.tht-group.is-collapsed .tht-group-rows {
			display: none;
		}

		/* ====== Habit Progress Card (inspired by HelloHabit, adapted 100% to Thymer theme) ====== */
		.tht-card {
			--hab-fg: var(--color-primary-500, #5b8cff);
			--hab-bg: color-mix(in srgb, var(--color-primary-500, #5b8cff) 18%, transparent);
			position: relative;
			overflow: hidden;
			border-radius: var(--radius-normal, 8px);
			border: 1px solid var(--thin-divider-color, var(--divider-color, rgba(128, 128, 128, 0.22)));
			background: var(--cards-bg, color-mix(in srgb, var(--panel-bg-color, transparent) 92%, var(--text-default, #888) 8%));
			transition: border-color 120ms ease, background-color 120ms ease;
		}

		.tht-card[data-color="blue"], .tht-period-icon[data-color="blue"], .tht-sched-block[data-color="blue"], .tht-sched-event[data-color="blue"], .tht-sched-tag[data-color="blue"], .tht-sched-month-item[data-color="blue"] { --hab-fg: var(--enum-blue-fg, #60a5fa); --hab-bg: var(--enum-blue-bg, rgba(59, 130, 246, 0.2)); }
		.tht-card[data-color="green"], .tht-period-icon[data-color="green"], .tht-sched-block[data-color="green"], .tht-sched-event[data-color="green"], .tht-sched-tag[data-color="green"], .tht-sched-month-item[data-color="green"] { --hab-fg: var(--enum-green-fg, #4ade80); --hab-bg: var(--enum-green-bg, rgba(34, 197, 94, 0.2)); }
		.tht-card[data-color="orange"], .tht-period-icon[data-color="orange"], .tht-sched-block[data-color="orange"], .tht-sched-event[data-color="orange"], .tht-sched-tag[data-color="orange"], .tht-sched-month-item[data-color="orange"] { --hab-fg: var(--enum-orange-fg, #fb923c); --hab-bg: var(--enum-orange-bg, rgba(249, 115, 22, 0.2)); }
		.tht-card[data-color="purple"], .tht-period-icon[data-color="purple"], .tht-sched-block[data-color="purple"], .tht-sched-event[data-color="purple"], .tht-sched-tag[data-color="purple"], .tht-sched-month-item[data-color="purple"] { --hab-fg: var(--enum-purple-fg, #c084fc); --hab-bg: var(--enum-purple-bg, rgba(168, 85, 247, 0.2)); }
		.tht-card[data-color="pink"], .tht-period-icon[data-color="pink"], .tht-sched-block[data-color="pink"], .tht-sched-event[data-color="pink"], .tht-sched-tag[data-color="pink"], .tht-sched-month-item[data-color="pink"] { --hab-fg: var(--enum-pink-fg, #f472b6); --hab-bg: var(--enum-pink-bg, rgba(236, 72, 153, 0.2)); }
		.tht-card[data-color="cyan"], .tht-period-icon[data-color="cyan"], .tht-sched-block[data-color="cyan"], .tht-sched-event[data-color="cyan"], .tht-sched-tag[data-color="cyan"], .tht-sched-month-item[data-color="cyan"] { --hab-fg: var(--enum-cyan-fg, #22d3ee); --hab-bg: var(--enum-cyan-bg, rgba(6, 182, 212, 0.2)); }
		.tht-card[data-color="yellow"], .tht-period-icon[data-color="yellow"], .tht-sched-block[data-color="yellow"], .tht-sched-event[data-color="yellow"], .tht-sched-tag[data-color="yellow"], .tht-sched-month-item[data-color="yellow"] { --hab-fg: var(--enum-yellow-fg, #facc15); --hab-bg: var(--enum-yellow-bg, rgba(234, 179, 8, 0.2)); }
		.tht-card[data-color="red"], .tht-period-icon[data-color="red"], .tht-sched-block[data-color="red"], .tht-sched-event[data-color="red"], .tht-sched-tag[data-color="red"], .tht-sched-month-item[data-color="red"] { --hab-fg: var(--enum-red-fg, #f87171); --hab-bg: var(--enum-red-bg, rgba(239, 68, 68, 0.2)); }

		.tht-card:hover {
			border-color: color-mix(in srgb, var(--hab-fg) 42%, var(--divider-color, transparent));
		}

		.tht-card.is-complete {
			border-color: color-mix(in srgb, var(--hab-fg) 38%, var(--thin-divider-color, transparent));
		}

		.tht-card.is-archived {
			opacity: 0.72;
		}

		.tht-card-fill {
			position: absolute;
			inset: 0 auto 0 0;
			width: 0%;
			background: color-mix(in srgb, var(--hab-bg) 52%, transparent);
			pointer-events: none;
			transition: width 200ms cubic-bezier(0.2, 0.9, 0.3, 1);
		}

		.tht-card-content {
			position: relative;
			z-index: 1;
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			min-height: 40px;
			padding: 6px 10px;
			box-sizing: border-box;
		}

		.tht-card-left {
			display: flex;
			align-items: center;
			gap: 7px;
			min-width: 0;
			flex: 1 1 auto;
		}

		.tht-habit-pill {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			max-width: 100%;
			padding: 3px 9px;
			border-radius: var(--radius-normal, 6px);
			background: var(--hab-bg);
			color: var(--hab-fg);
			border: 1px solid color-mix(in srgb, var(--hab-fg) 26%, transparent);
			font-size: 0.95em;
			font-weight: 600;
			line-height: 1.3;
			user-select: none;
			min-width: 0;
		}

		.tht-card.is-complete .tht-habit-pill .tht-habit-name {
			text-decoration: line-through;
			opacity: 0.85;
		}

		.tht-card-quit-badge {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 24px;
			height: 24px;
			flex-shrink: 0;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid var(--thin-divider-color, var(--divider-color, rgba(128, 128, 128, 0.24)));
			background: var(--panel-bg-color, transparent);
			color: var(--text-muted, currentColor);
		}

		.tht-card-quit-badge svg {
			width: 13px;
			height: 13px;
		}

		.tht-quit-timer {
			display: flex;
			flex-direction: column;
			align-items: flex-end;
			justify-content: center;
			font-variant-numeric: tabular-nums;
			line-height: 1.2;
			user-select: none;
		}

		.tht-quit-line1 {
			font-size: 12.5px;
			font-weight: 600;
			color: var(--text-default, currentColor);
		}

		.tht-card-reset-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			min-width: 26px;
			height: 26px;
			padding: 0 6px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid var(--thin-divider-color, var(--divider-color, rgba(128, 128, 128, 0.28)));
			background: var(--panel-bg-color, transparent);
			color: var(--text-muted, currentColor);
			font-family: inherit;
			font-size: 11.5px;
			font-weight: 600;
			cursor: pointer;
			flex-shrink: 0;
			transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
		}

		.tht-card-reset-btn svg {
			width: 14px;
			height: 14px;
		}

		.tht-card-reset-btn:hover {
			color: var(--text-default, currentColor);
			border-color: var(--hab-fg);
			background: var(--hab-bg);
		}

		.tht-card-reset-btn.is-confirming {
			border-color: var(--enum-red-fg, #e5484d);
			background: var(--enum-red-bg, rgba(229, 72, 77, 0.16));
			color: var(--enum-red-fg, #e5484d);
		}

		.tht-card-streak {
			display: inline-flex;
			align-items: center;
			gap: 3px;
			flex-shrink: 0;
			height: 24px;
			padding: 0 7px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid var(--thin-divider-color, var(--divider-color, rgba(128, 128, 128, 0.24)));
			background: var(--panel-bg-color, transparent);
			color: var(--text-muted, currentColor);
			font-size: 11.5px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			user-select: none;
		}

		.tht-card-streak .ti {
			font-size: 12px;
			line-height: 1;
			opacity: 0.7;
		}

		.tht-card.is-complete .tht-card-streak {
			color: var(--text-default, currentColor);
			border-color: color-mix(in srgb, var(--hab-fg) 35%, transparent);
		}

		.tht-card.is-complete .tht-card-streak .ti {
			color: var(--hab-fg);
			opacity: 1;
		}

		.tht-card-right {
			display: flex;
			align-items: center;
			justify-content: flex-end;
			gap: 6px;
			min-height: 28px;
			flex-shrink: 0;
			min-width: 0;
		}

		.tht-card-status {
			font-size: 0.9em;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted, currentColor);
			user-select: none;
		}

		.tht-card.is-complete .tht-card-status {
			color: var(--text-default, currentColor);
		}

		.tht-card-action-btn,
		.tht-card-action-btn.tui-check {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 16px;
			height: 16px;
			padding: 0;
			margin: 0 5px;
			box-sizing: border-box;
			border-radius: 3px;
			border: 2px solid var(--hab-fg);
			background: transparent;
			color: transparent;
			cursor: pointer;
			flex-shrink: 0;
			transition: background-color 110ms ease, border-color 110ms ease, color 110ms ease;
		}

		.tht-card-action-btn svg {
			width: 10px;
			height: 10px;
		}

		.tht-card-action-btn:hover,
		.tht-card-action-btn.tui-check:hover {
			border-color: var(--hab-fg);
			background: color-mix(in srgb, var(--hab-fg) 16%, transparent);
		}

		.tht-card.is-complete .tht-card-action-btn,
		.tht-card.is-complete .tht-card-action-btn.tui-check.is-checked,
		.tht-card-action-btn.tui-check.is-checked {
			background: var(--hab-fg);
			border-color: var(--hab-fg);
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, var(--panel-bg-color, #ffffff)));
		}

		.tht-card-num-input {
			width: 42px;
			height: 26px;
			padding: 0 5px;
			border: 1px solid transparent;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-default, inherit);
			font-family: inherit;
			font-size: 0.95em;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			text-align: right;
			outline: none;
			-moz-appearance: textfield;
		}

		.tht-card-num-input::-webkit-inner-spin-button,
		.tht-card-num-input::-webkit-outer-spin-button {
			-webkit-appearance: none;
			margin: 0;
		}

		.tht-card-num-input:hover {
			background: var(--cards-hover-bg, rgba(128, 128, 128, 0.1));
			border-color: var(--divider-color, rgba(128, 128, 128, 0.22));
		}

		.tht-card-num-input:focus {
			background: var(--input-bg-color, var(--panel-bg-color));
			border: var(--input-border-focus, 1px solid var(--hab-fg));
		}

		.tht-card-goal {
			font-size: 0.9em;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted, currentColor);
			white-space: nowrap;
			margin-left: 2px;
		}

		.tht-card-ring-btn {
			position: relative;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 26px;
			height: 26px;
			padding: 0;
			box-sizing: border-box;
			border: none;
			box-shadow: inset 0 0 0 1px var(--thin-divider-color, var(--divider-color));
			border-radius: var(--radius-normal, 6px);
			background: transparent;
			color: var(--text-muted, currentColor);
			cursor: pointer;
			flex-shrink: 0;
			transition: background-color 120ms ease, box-shadow 120ms ease, color 120ms ease;
		}

		.tht-card-ring-btn:hover {
			color: var(--hab-fg);
			box-shadow: inset 0 0 0 2px var(--hab-fg);
			background: var(--hab-bg);
		}

		.tht-card-ring-btn.is-complete {
			box-shadow: none;
			background: var(--hab-fg);
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, var(--panel-bg-color)));
		}

		.tht-ring-svg {
			position: absolute;
			inset: 0;
			width: 24px;
			height: 24px;
			pointer-events: none;
		}

		.tht-ring-track {
			stroke: var(--divider-color, rgba(128, 128, 128, 0.3));
		}

		.tht-ring-bar {
			stroke: var(--hab-fg);
			stroke-linecap: round;
			transition: stroke-dashoffset 180ms ease;
		}

		.tht-ring-glyph {
			position: relative;
			z-index: 1;
			display: inline-flex;
			align-items: center;
			justify-content: center;
		}

		.tht-ring-glyph svg {
			width: 13px;
			height: 13px;
		}

		.tht-card:hover .tht-num-step,
		.tht-card:focus-within .tht-num-step {
			opacity: 1;
		}

		.tht-card .tht-card-select {
			justify-content: flex-end;
			min-height: 28px;
			padding: 2px 6px;
			box-sizing: border-box;
			margin-left: 0;
			white-space: nowrap;
		}

		.tht-card-text {
			height: 28px;
			max-width: 220px;
			text-align: right;
			margin-left: 0;
		}

		.tht-sched-history-list {
			display: flex;
			flex-wrap: wrap;
			gap: 6px;
			margin-top: 2px;
			max-height: 88px;
			overflow-y: auto;
			padding-right: 2px;
		}
		.tht-sched-apply-row {
			align-items: center;
			gap: 8px;
			margin-top: 0;
		}
		.tht-sched-history-list .tht-type-chip {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}

		.tht-matrix-day-col.is-weekend {
			opacity: 0.65;
		}
		.tht-matrix-rate-col {
			text-align: right;
			padding-left: 10px;
			font-size: 11px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted);
			white-space: nowrap;
		}
		.tht-memories-bujo {
			gap: 6px;
		}
		.tht-memory-item {
			align-items: flex-start;
			gap: 12px;
			padding: 10px 12px;
		}
		.tht-memory-item:hover {
			border-color: var(--divider-color);
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 5%, transparent));
		}
		.tht-memory-date {
			flex: 0 0 auto;
			min-width: 92px;
			font-size: 11.5px;
			font-weight: 600;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
		}
		.tht-memory-text {
			flex: 1 1 auto;
			min-width: 0;
			font-size: 13px;
			line-height: 1.45;
			color: var(--text-default);
			white-space: pre-wrap;
		}

		/* ====== Habits Add/Edit Card Responsive Layout ====== */
		.tht-hab-row1 {
			align-items: center;
			gap: 8px;
		}
		.tht-hab-name-input {
			flex: 1 1 170px;
			min-width: 140px;
		}
		.tht-hab-select {
			flex: 0 1 auto;
		}
		.tht-hab-meta-row .tui-input {
			flex: 1 1 140px;
		}
		.tht-sched-split-row {
			display: flex;
			flex-wrap: wrap;
			align-items: flex-start;
			justify-content: flex-start;
			gap: 12px 24px;
		}
		.tht-sched-col {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			gap: 6px;
			min-width: 0;
		}
		.tht-setting-row-label {
			font-size: 13px;
			font-weight: 500;
			color: var(--text-default);
		}
		.tht-hab-edit-box {
			margin: 4px 0 10px 24px;
			padding: 12px 14px;
			border-radius: var(--radius-normal, 7px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--cards-bg, rgba(128, 128, 128, 0.04));
			gap: 10px;
		}
		.tht-edit-top-row {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 8px 10px;
		}
		.tht-edit-goal-in {
			flex: 0 1 140px;
			min-width: 110px;
		}
		.tht-edit-unit-in {
			flex: 1 1 140px;
			min-width: 120px;
		}
		.tht-edit-footer-row {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			justify-content: space-between;
			gap: 10px 14px;
			padding-top: 8px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-edit-footer-actions {
			display: inline-flex;
			align-items: center;
			gap: 8px;
			margin-left: auto;
		}
		.tht-edit-options-sec {
			padding-top: 6px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-hab-form-foot {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			flex-wrap: wrap;
			padding-top: 2px;
		}
		.tht-hab-form-actions {
			display: flex;
			align-items: center;
			gap: 8px;
			margin-left: auto;
		}

		@media (max-width: 640px) {
			.tht-hab-name-input {
				flex: 1 1 calc(100% - 48px);
			}
			.tht-hab-select {
				flex: 1 1 130px;
			}
			.tht-hab-meta-row .tui-input,
			.tht-edit-goal-in,
			.tht-edit-unit-in {
				max-width: none;
				flex: 1 1 100%;
			}
			.tht-hab-edit-box {
				margin: 4px 0 10px 0;
				padding: 10px;
			}
			.tht-hab-form-foot {
				flex-direction: column;
				align-items: stretch;
			}
			.tht-hab-form-actions {
				margin-left: 0;
				justify-content: flex-end;
			}
			.tht-day-pill {
				width: 32px;
				height: 32px;
				font-size: 13px;
			}
			.tht-off-habit-chip {
				min-height: 34px;
				padding: 5px 12px;
				font-size: 13px;
			}
		}

		/* ====== Active Days Selector in Settings ====== */
		.tht-days-row {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			flex-wrap: wrap;
		}

		.tht-days-pills {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}

		.tht-day-pill {
			width: 26px;
			height: 26px;
			padding: 0;
			border-radius: 50%;
			border: 1px solid var(--divider-color, var(--cards-border-color));
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 11.5px;
			font-weight: 600;
			cursor: pointer;
			transition: background-color 90ms ease, border-color 90ms ease, color 90ms ease;
		}

		.tht-day-pill:hover {
			color: var(--text-default);
			border-color: var(--text-muted);
		}

		.tht-day-pill.is-active {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			border-color: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
		}

		.tht-rep-week-cell.is-rest:not(.is-done),
		.tht-rep-heat-cell.is-rest:not(.is-done),
		.tht-matrix-dot.is-rest:not(.is-done) {
			opacity: 0.22;
		}

		/* ====== Habit Row (2-column layout inspired by reference) ====== */
		.tht-row {
			display: grid;
			grid-template-columns: minmax(140px, 230px) minmax(0, 1fr);
			align-items: center;
			gap: 12px;
			min-height: 30px;
			padding: 3px 6px;
			margin: 0 -6px;
			border-radius: var(--radius-normal, 5px);
			font-size: 1em;
			transition: background-color 90ms ease;
		}

		.tht-row:hover {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default, currentColor) 4%, transparent));
		}

		.tht-row.is-archived {
			opacity: 0.72;
		}

		.tht-label {
			display: flex;
			align-items: center;
			gap: 7px;
			min-width: 0;
			color: var(--text-muted, inherit);
			user-select: none;
		}

		.tht-habit-icon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			flex-shrink: 0;
			width: 16px;
			height: 16px;
			font-size: 15px;
			line-height: 1;
		}

		.tht-period-icon {
			--hab-fg: var(--enum-blue-fg, #60a5fa);
			--hab-bg: var(--enum-blue-bg, rgba(59, 130, 246, 0.2));
			display: inline-flex;
			align-items: center;
			justify-content: center;
			flex-shrink: 0;
			width: 22px;
			height: 22px;
			border-radius: var(--radius-normal, 5px);
			background: var(--hab-bg);
			color: var(--hab-fg);
			border: 1px solid color-mix(in srgb, var(--hab-fg) 26%, transparent);
			font-size: 13.5px;
			line-height: 1;
			vertical-align: middle;
		}

		.tht-period-icon .ti {
			line-height: 1;
		}

		.tht-habit-name {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			line-height: 1.3;
		}

		.tht-archived-tag {
			flex-shrink: 0;
			font-size: 10px;
			line-height: 1;
			padding: 2px 5px;
			border-radius: 999px;
			color: var(--text-muted, currentColor);
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
		}

		.tht-control {
			display: flex;
			align-items: center;
			min-width: 0;
		}

		/* ====== Type 2: Number (matches Thymer's native inline input) ====== */
		.tht-num-wrap {
			display: inline-flex;
			align-items: center;
			gap: 2px;
		}

		.tht-num-step {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 20px;
			height: 20px;
			padding: 0;
			border: none;
			border-radius: var(--button-radius, var(--radius-normal, 3px));
			background: transparent;
			color: var(--text-muted, currentColor);
			cursor: pointer;
			font-size: 13px;
			line-height: 1;
			opacity: 0;
			transition: opacity 100ms ease, background-color 100ms ease;
		}

		.tht-row:hover .tht-num-step,
		.tht-num-wrap:focus-within .tht-num-step {
			opacity: 1;
		}

		.tht-num-step:hover {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.16));
			color: var(--text-default, currentColor);
		}

		/* ====== Type 3 & 4: Select / Multiselect Pills (matches Thymer's native choice pills) ====== */
		.tht-select-trigger {
			display: inline-flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 4px;
			min-height: 24px;
			max-width: 100%;
			padding: 2px 5px;
			margin-left: -5px;
			border: 1px solid transparent;
			border-radius: var(--radius-normal, 3px);
			background: transparent;
			color: var(--text-muted, currentColor);
			font: inherit;
			text-align: left;
			cursor: pointer;
			transition: background-color 90ms ease, border-color 90ms ease;
		}

		.tht-select-trigger:hover {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, rgba(128, 128, 128, 0.1)));
			border-color: var(--divider-color, rgba(128, 128, 128, 0.16));
		}

		.tht-placeholder {
			display: inline-flex;
			align-items: center;
			height: 22px;
			box-sizing: border-box;
			color: var(--text-muted, currentColor);
			opacity: 0.6;
			font-size: 0.92em;
			line-height: 22px;
			padding: 0;
			white-space: nowrap;
		}

		.tht-pill {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			height: 22px;
			padding: 0 7px;
			box-sizing: border-box;
			border-radius: var(--radius-normal, 4px);
			font-size: 0.92em;
			line-height: 22px;
			font-weight: 500;
			white-space: nowrap;
			color: var(--text-default, currentColor);
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.16));
			box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 20%, transparent);
		}

		.tht-pill-icon {
			display: inline-flex;
			align-items: center;
			line-height: 1;
			font-size: 0.95em;
		}

		.tht-pill-remove {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 12px;
			height: 12px;
			margin-right: -2px;
			border-radius: 2px;
			font-size: 11px;
			line-height: 1;
			opacity: 0.55;
			cursor: pointer;
			transition: opacity 90ms ease, background-color 90ms ease;
		}

		.tht-pill-remove:hover {
			opacity: 1;
			background: color-mix(in srgb, currentColor 18%, transparent);
		}

		.tht-pill[data-color="blue"] { color: var(--enum-blue-fg, #60a5fa); background: var(--enum-blue-bg, rgba(59, 130, 246, 0.16)); }
		.tht-pill[data-color="green"] { color: var(--enum-green-fg, #4ade80); background: var(--enum-green-bg, rgba(34, 197, 94, 0.16)); }
		.tht-pill[data-color="orange"] { color: var(--enum-orange-fg, #fb923c); background: var(--enum-orange-bg, rgba(249, 115, 22, 0.16)); }
		.tht-pill[data-color="purple"] { color: var(--enum-purple-fg, #c084fc); background: var(--enum-purple-bg, rgba(168, 85, 247, 0.16)); }
		.tht-pill[data-color="pink"] { color: var(--enum-pink-fg, #f472b6); background: var(--enum-pink-bg, rgba(236, 72, 153, 0.16)); }
		.tht-pill[data-color="cyan"] { color: var(--enum-cyan-fg, #22d3ee); background: var(--enum-cyan-bg, rgba(6, 182, 212, 0.16)); }
		.tht-pill[data-color="yellow"] { color: var(--enum-yellow-fg, #facc15); background: var(--enum-yellow-bg, rgba(234, 179, 8, 0.16)); }
		.tht-pill[data-color="red"] { color: var(--enum-red-fg, #f87171); background: var(--enum-red-bg, rgba(239, 68, 68, 0.16)); }

		/* ====== Type 5: Inline Text (matches Thymer's native input) ====== */
		.tht-text-input {
			width: 100%;
			height: 24px;
			padding: 0 6px;
			margin-left: -6px;
			border: 1px solid transparent;
			border-radius: var(--radius-normal, 3px);
			background: transparent;
			color: var(--input-fg-color, var(--text-default, inherit));
			font-family: inherit;
			font-size: inherit;
			outline: none;
			box-sizing: border-box;
			transition: background-color 90ms ease, border-color 90ms ease, box-shadow 90ms ease;
		}

		.tht-text-input::placeholder {
			color: var(--text-muted, currentColor);
			opacity: 0.6;
		}

		.tht-text-input:hover {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, rgba(128, 128, 128, 0.1)));
			border-color: var(--divider-color, rgba(128, 128, 128, 0.16));
		}

		.tht-text-input:focus {
			background: var(--input-bg-color, var(--panel-bg-color));
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
			box-shadow: var(--input-border-shadow, none);
		}

		.tht-memory-row {
			grid-template-columns: 1fr !important;
			align-items: stretch;
			gap: 6px;
			margin-top: 10px;
			padding-top: 4px;
			border-top: none;
		}

		.tht-memory-row:hover {
			background: transparent;
		}

		.tht-memory-row .tht-label {
			padding-top: 0;
		}

		.tht-memory-row .tht-control {
			width: 100%;
		}

		.tht-memory-textarea {
			width: 100%;
			height: auto;
			min-height: 76px;
			margin-left: 0;
			padding: 8px 10px;
			line-height: 1.45;
			border-radius: var(--radius-normal, 5px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--input-bg-color, var(--cards-bg));
			resize: none;
			overflow: hidden;
			white-space: pre-wrap;
			word-wrap: break-word;
			overflow-wrap: break-word;
			box-sizing: border-box;
			transition: border-color 120ms ease, background-color 120ms ease;
		}

		.tht-memory-textarea:hover {
			border-color: var(--divider-color);
			background: var(--cards-hover-bg, var(--input-bg-color, var(--cards-bg)));
		}

		.tht-memory-textarea:focus {
			border-color: var(--input-border-focus, var(--color-primary-500));
			background: var(--input-bg-color, var(--panel-bg-color));
			outline: none;
		}

		.tht-time-chip {
			display: inline-flex;
			align-items: center;
			gap: 3px;
			height: 18px;
			padding: 0 6px;
			border-radius: var(--radius-normal, 4px);
			background: color-mix(in srgb, var(--text-muted) 12%, transparent);
			color: var(--text-muted);
			font-size: 11px;
			font-weight: 500;
			font-variant-numeric: tabular-nums;
			line-height: 1;
			white-space: nowrap;
			flex-shrink: 0;
		}

		.tht-time-chip .ti {
			font-size: 11px;
			opacity: 0.8;
		}

		/* ====== Select / Multiselect Floating Popover (matches Thymer's native choice menu) ====== */
		.tht-dropdown {
			position: fixed;
			z-index: 10040;
			min-width: 220px;
			max-width: 290px;
			padding: 0;
			border-radius: var(--modal-radius, 8px);
			background: var(--cmdpal-bg-color, var(--panel-bg-color, var(--cards-bg)));
			border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.22));
			box-shadow: var(--color-extra-shadow-cards, 0 12px 32px color-mix(in srgb, #000 42%, transparent));
			color: var(--text-default, inherit);
			font-family: var(--font-sans, inherit);
			font-size: var(--text-size-small, 13.5px);
			box-sizing: border-box;
			overflow: hidden;
		}

		.tht-dropdown-list {
			display: flex;
			flex-direction: column;
			gap: 1px;
			max-height: 240px;
			overflow-y: auto;
			padding: 5px;
			box-sizing: border-box;
		}

		.tht-dropdown-item {
			display: flex;
			align-items: center;
			justify-content: flex-start;
			gap: 8px;
			width: 100%;
			padding: 5px 8px;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-default, inherit);
			font: inherit;
			cursor: pointer;
			text-align: left;
			box-sizing: border-box;
		}

		.tht-dropdown-item:hover,
		.tht-dropdown-item.is-highlighted {
			background: var(--cmdpal-hover-bg-color, var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14)));
			color: var(--cmdpal-hover-fg-color, var(--text-default, inherit));
		}

		.tht-dropdown-item.is-selected,
		.tht-dropdown-item.is-selected:hover {
			background: color-mix(in srgb, var(--cmdpal-selected-bg-color, var(--color-primary-500)) 16%, transparent);
			color: var(--text-default, inherit);
		}

		.tht-dropdown-dot-check {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 14px;
			height: 14px;
			border-radius: 50%;
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, #ffffff);
			flex-shrink: 0;
		}

		.tht-dropdown-dot-check svg {
			width: 9px;
			height: 9px;
		}

		.tht-dropdown-create {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			color: var(--text-default, inherit);
		}

		.tht-dropdown-create svg {
			width: 13px;
			height: 13px;
			color: var(--text-muted, inherit);
		}

		.tht-dropdown-add {
			display: flex;
			align-items: center;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color, rgba(128, 128, 128, 0.18)));
		}

		.tht-dropdown-input {
			flex: 1;
			width: 100%;
			min-width: 0;
			padding: 9px 12px;
			border: none;
			border-radius: 0;
			background: transparent;
			color: var(--input-fg-color, var(--text-default, inherit));
			font: inherit;
			font-size: 13px;
			outline: none;
			box-sizing: border-box;
		}

		.tht-dropdown-input::placeholder {
			color: var(--text-muted, inherit);
		}

		.tht-empty-hint {
			padding: 6px 2px;
			font-size: 0.88em;
			color: var(--text-muted, currentColor);
		}

		/* ====== Habit Tracker-specific helpers inside @shared/thymer-ui Settings modal ====== */
		.tht-options-editor {
			display: flex;
			flex-direction: column;
			gap: 6px;
			padding-top: 2px;
		}

		.tht-options-label {
			font-size: 11.5px;
			color: var(--text-muted, currentColor);
		}

		.tht-list-item-main {
			display: flex;
			align-items: center;
			gap: 8px;
			min-width: 0;
			flex: 1;
		}

		.tht-list-item-name {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			font-size: 14px;
			font-weight: 500;
			line-height: 1.3;
		}

		.tht-habit-row-tail {
			position: relative;
			display: inline-flex;
			align-items: center;
			justify-content: flex-end;
			flex-shrink: 0;
			min-height: 28px;
		}

		.tht-habit-row-meta {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			user-select: none;
			transition: opacity 90ms ease;
		}

		.tht-habit-row-actions {
			position: absolute;
			right: 0;
			top: 50%;
			transform: translateY(-50%);
			pointer-events: none;
		}

		.tui-native-row:hover .tht-habit-row-meta,
		.tui-native-row:focus-within .tht-habit-row-meta,
		.tui-native-row.is-editing .tht-habit-row-meta {
			opacity: 0;
			pointer-events: none;
		}

		.tui-native-row:hover .tht-habit-row-actions,
		.tui-native-row:focus-within .tht-habit-row-actions,
		.tui-native-row.is-editing .tht-habit-row-actions {
			opacity: 1;
			pointer-events: auto;
		}

		.tui-native-row.has-preferred .tui-native-row-actions {
			opacity: 1;
		}

		.tui-native-row.has-preferred:not(:hover):not(:focus-within) .tht-opt-remove-btn {
			display: none;
		}

		.tht-opt-pref-btn.is-preferred {
			opacity: 1;
			color: var(--enum-yellow-fg, #eab308);
		}
		.tht-opt-pref-btn.is-preferred:hover {
			color: var(--enum-yellow-fg, #eab308);
		}

		@media (hover: none) {
			.tht-habit-row-tail {
				gap: 6px;
			}
			.tui-native-row:has(.tht-habit-row-tail) {
				flex-wrap: wrap;
				row-gap: 6px;
				padding-top: 6px;
				padding-bottom: 6px;
			}
			.tui-native-row:has(.tht-habit-row-tail) .tui-input-inline {
				flex: 1 1 140px;
				min-width: 120px;
			}
			.tui-native-row:has(.tht-habit-row-tail) .tht-habit-row-tail {
				flex: 1 0 100%;
				justify-content: space-between;
				padding-left: 26px;
				box-sizing: border-box;
			}
			.tht-habit-row-actions {
				position: static;
				transform: none;
				pointer-events: auto;
			}
			.tui-native-row:hover .tht-habit-row-meta,
			.tui-native-row:focus-within .tht-habit-row-meta {
				opacity: 1;
				pointer-events: auto;
			}
		}

		.tht-type-chip {
			flex-shrink: 0;
			font-size: 11px;
			line-height: 1.2;
			padding: 2px 6px;
			border-radius: 999px;
			color: var(--text-muted, currentColor);
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
		}

		.tht-sched-chip {
			color: var(--text-muted, currentColor);
			background: transparent;
			border: 1px solid var(--thin-divider-color, var(--divider-color, rgba(128, 128, 128, 0.2)));
		}

		.tht-list-actions {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}

		.tht-pill-icon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			font-size: 0.95em;
			line-height: 1;
		}

		.tht-streak-pill {
			display: inline-flex;
			align-items: center;
			gap: 2px;
			flex-shrink: 0;
			padding: 1px 5px;
			border-radius: 999px;
			font-size: 10.5px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			line-height: 1.2;
			color: var(--enum-orange-fg, #f76b15);
			background: var(--enum-orange-bg, rgba(247, 107, 21, 0.14));
		}

		.tht-streak-pill .ti {
			font-size: 11px;
			line-height: 1;
		}

		/* ====== Reports & Overview Modal (100% Thymer-theme native) ====== */
		.tht-rep-toolbar {
			display: flex;
			align-items: center;
			justify-content: space-between;
			flex-wrap: wrap;
			gap: 10px;
			margin-bottom: 16px;
		}

		.tht-rep-segmented {
			display: inline-flex;
			align-items: center;
			height: 30px;
			padding: 2px;
			box-sizing: border-box;
			border-radius: var(--radius-normal, 6px);
			background: var(--cards-bg, rgba(128, 128, 128, 0.08));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			gap: 2px;
		}

		.tht-rep-seg-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			height: 24px;
			padding: 0 11px;
			border: none;
			border-radius: var(--radius-normal, 4px);
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 12.5px;
			font-weight: 500;
			line-height: 1;
			cursor: pointer;
			transition: background-color 90ms ease, color 90ms ease;
		}

		.tht-rep-seg-btn:hover {
			color: var(--text-default);
		}

		.tht-rep-seg-btn.is-active {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
		}

		.tht-rep-nav {
			margin-left: auto;
		}

		.tht-rep-nav .tui-date-nav-center {
			min-width: 140px;
			font-weight: 600;
			color: var(--text-default);
		}

		.tht-rep-kpis {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
			gap: 8px;
			margin-bottom: 16px;
		}

		.tht-rep-kpi {
			padding: 10px 12px;
			border-radius: var(--radius-normal, 7px);
			background: var(--cards-bg, rgba(128, 128, 128, 0.05));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
		}

		.tht-rep-kpi-val {
			font-size: 20px;
			font-weight: 700;
			font-variant-numeric: tabular-nums;
			color: var(--text-default);
			line-height: 1.2;
		}

		.tht-rep-kpi-lbl {
			font-size: 11.5px;
			color: var(--text-muted);
			margin-top: 3px;
		}

		.tht-rep-kpi-lbl-row {
			display: inline-flex;
			align-items: center;
			gap: 6px;
		}

		.tht-rep-cards {
			display: flex;
			flex-direction: column;
			gap: 10px;
		}

		.tht-rep-card {
			--rep-fg: var(--color-primary-500, #5b8cff);
			--rep-bg: color-mix(in srgb, var(--color-primary-500, #5b8cff) 20%, transparent);
			padding: 12px 14px;
			border-radius: var(--radius-normal, 8px);
			background: var(--cards-bg, rgba(128, 128, 128, 0.05));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
		}

		.tht-rep-card[data-color="blue"], .tht-matrix-table tr[data-color="blue"], .tht-rep-tag-row[data-color="blue"], .tht-rep-week-cell[data-color="blue"], .tht-rep-heat-cell[data-color="blue"] { --rep-fg: var(--enum-blue-fg, #60a5fa); --rep-bg: var(--enum-blue-bg, rgba(59, 130, 246, 0.22)); }
		.tht-rep-card[data-color="green"], .tht-matrix-table tr[data-color="green"], .tht-rep-tag-row[data-color="green"], .tht-rep-week-cell[data-color="green"], .tht-rep-heat-cell[data-color="green"] { --rep-fg: var(--enum-green-fg, #4ade80); --rep-bg: var(--enum-green-bg, rgba(34, 197, 94, 0.22)); }
		.tht-rep-card[data-color="orange"], .tht-matrix-table tr[data-color="orange"], .tht-rep-tag-row[data-color="orange"], .tht-rep-week-cell[data-color="orange"], .tht-rep-heat-cell[data-color="orange"] { --rep-fg: var(--enum-orange-fg, #fb923c); --rep-bg: var(--enum-orange-bg, rgba(249, 115, 22, 0.22)); }
		.tht-rep-card[data-color="purple"], .tht-matrix-table tr[data-color="purple"], .tht-rep-tag-row[data-color="purple"], .tht-rep-week-cell[data-color="purple"], .tht-rep-heat-cell[data-color="purple"] { --rep-fg: var(--enum-purple-fg, #c084fc); --rep-bg: var(--enum-purple-bg, rgba(168, 85, 247, 0.22)); }
		.tht-rep-card[data-color="pink"], .tht-matrix-table tr[data-color="pink"], .tht-rep-tag-row[data-color="pink"], .tht-rep-week-cell[data-color="pink"], .tht-rep-heat-cell[data-color="pink"] { --rep-fg: var(--enum-pink-fg, #f472b6); --rep-bg: var(--enum-pink-bg, rgba(236, 72, 153, 0.22)); }
		.tht-rep-card[data-color="cyan"], .tht-matrix-table tr[data-color="cyan"], .tht-rep-tag-row[data-color="cyan"], .tht-rep-week-cell[data-color="cyan"], .tht-rep-heat-cell[data-color="cyan"] { --rep-fg: var(--enum-cyan-fg, #22d3ee); --rep-bg: var(--enum-cyan-bg, rgba(6, 182, 212, 0.22)); }
		.tht-rep-card[data-color="yellow"], .tht-matrix-table tr[data-color="yellow"], .tht-rep-tag-row[data-color="yellow"], .tht-rep-week-cell[data-color="yellow"], .tht-rep-heat-cell[data-color="yellow"] { --rep-fg: var(--enum-yellow-fg, #facc15); --rep-bg: var(--enum-yellow-bg, rgba(234, 179, 8, 0.22)); }
		.tht-rep-card[data-color="red"], .tht-matrix-table tr[data-color="red"], .tht-rep-tag-row[data-color="red"], .tht-rep-week-cell[data-color="red"], .tht-rep-heat-cell[data-color="red"] { --rep-fg: var(--enum-red-fg, #f87171); --rep-bg: var(--enum-red-bg, rgba(239, 68, 68, 0.22)); }

		.tht-rep-card-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			margin-bottom: 10px;
		}

		.tht-rep-card-title {
			display: flex;
			align-items: center;
			gap: 7px;
			min-width: 0;
			font-size: 13.5px;
			font-weight: 600;
			color: var(--text-default);
		}

		.tht-rep-card-icon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 22px;
			height: 22px;
			border-radius: 5px;
			background: var(--rep-bg);
			color: var(--rep-fg);
			font-size: 14px;
			flex-shrink: 0;
		}

		.tht-rep-card-stats {
			display: inline-flex;
			align-items: center;
			gap: 8px;
			flex-shrink: 0;
		}

		.tht-rep-meta {
			font-size: 12px;
			font-weight: 400;
			color: var(--text-muted);
		}

		.tht-rep-rate {
			font-size: 13px;
			font-weight: 700;
			font-variant-numeric: tabular-nums;
			color: var(--rep-fg);
			min-width: 34px;
			text-align: right;
		}

		.tht-rep-week-grid {
			display: grid;
			grid-template-columns: repeat(7, minmax(0, 1fr));
			gap: 6px;
		}

		.tht-rep-week-cell {
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: 2px;
			padding: 7px 4px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--panel-bg-color, transparent);
			color: var(--text-muted);
			font-family: inherit;
			cursor: pointer;
			transition: border-color 90ms ease, background-color 90ms ease;
		}

		.tht-rep-week-cell.is-done {
			background: var(--rep-bg);
			border-color: var(--rep-fg);
			color: var(--rep-fg);
		}

		.tht-rep-week-cell.is-today {
			box-shadow: inset 0 0 0 1px var(--text-default);
		}

		.tht-rep-week-cell.is-future {
			opacity: 0.42;
		}

		.tht-rep-week-dow {
			font-size: 10.5px;
			text-transform: uppercase;
		}

		.tht-rep-week-num {
			font-size: 13px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
		}

		.tht-rep-heatmap {
			display: grid;
			gap: 3px;
		}

		.tht-rep-heatmap.is-month {
			grid-template-columns: repeat(auto-fill, minmax(14px, 1fr));
		}

		.tht-rep-year-wrap {
			display: flex;
			align-items: flex-start;
			gap: 6px;
		}

		.tht-rep-year-weekdays {
			display: grid;
			grid-template-rows: repeat(7, 9px);
			gap: 3px;
			padding-top: 19px;
			flex-shrink: 0;
			font-size: 11px;
			line-height: 9px;
			color: var(--text-muted, #888);
			opacity: 0.85;
			user-select: none;
		}

		.tht-rep-year-scroll {
			flex: 1;
			min-width: 0;
			overflow-x: auto;
			overflow-y: hidden;
			touch-action: pan-x pan-y;
			padding-bottom: 4px;
		}

		.tht-rep-year-months {
			display: grid;
			grid-auto-flow: column;
			grid-auto-columns: 9px;
			gap: 3px;
			height: 16px;
			margin-bottom: 3px;
			font-size: 11px;
			line-height: 16px;
			color: var(--text-muted, #888);
			opacity: 0.85;
			user-select: none;
		}

		.tht-rep-year-months > span {
			white-space: nowrap;
			overflow: visible;
			cursor: default;
			transition: color 0.12s ease, opacity 0.12s ease;
		}

		.tht-rep-year-month-lbl:hover,
		.tht-rep-year-month-lbl.is-active {
			color: var(--text-default, inherit);
			font-weight: 600;
		}

		.tht-rep-heat-cell.is-month-dim {
			opacity: 0.18 !important;
		}

		.tht-rep-heat-cell.is-month-match {
			box-shadow: 0 0 0 1px color-mix(in srgb, var(--text-default, #fff) 28%, transparent);
		}

		.tht-rep-heatmap.is-year {
			grid-template-rows: repeat(7, 9px);
			grid-auto-flow: column;
			grid-auto-columns: 9px;
		}

		.tht-rep-heat-spacer {
			width: 9px;
			height: 9px;
		}

		.tht-rep-heat-cell {
			width: 100%;
			aspect-ratio: 1 / 1;
			min-height: 9px;
			padding: 0;
			border: none;
			border-radius: 2px;
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.16));
			cursor: pointer;
		}

		.tht-rep-heat-cell.is-done {
			background: var(--rep-fg);
		}

		.tht-rep-heat-cell.is-future {
			opacity: 0.3;
		}

		.tht-rep-heat-cell.is-today {
			outline: 1.5px solid var(--text-default);
			outline-offset: -1px;
		}

		.tht-rep-line-wrap {
			position: relative;
			padding-top: 2px;
		}

		.tht-rep-line-svg {
			display: block;
			width: 100%;
			height: 96px;
			overflow: visible;
		}

		.tht-rep-line-baseline {
			stroke: var(--thin-divider-color, var(--divider-color));
			stroke-width: 1;
		}

		.tht-rep-line-target {
			stroke: var(--text-muted);
			stroke-width: 1;
			stroke-dasharray: 4 3;
			opacity: 0.55;
		}

		.tht-rep-line-path {
			fill: none;
			stroke: var(--rep-fg);
			stroke-width: 2;
			stroke-linecap: round;
			stroke-linejoin: round;
			vector-effect: non-scaling-stroke;
		}

		.tht-rep-line-dots {
			position: absolute;
			top: 2px;
			left: 0;
			right: 0;
			height: 96px;
			pointer-events: none;
		}

		.tht-rep-line-dot {
			position: absolute;
			width: 8px;
			height: 8px;
			padding: 0;
			border-radius: 999px;
			border: 1.5px solid var(--rep-fg);
			background: var(--panel-bg-color, #1e1e1e);
			transform: translate(-50%, -50%);
			pointer-events: auto;
			cursor: pointer;
			opacity: 0.55;
			transition: transform 0.12s ease, opacity 0.12s ease;
		}

		.tht-rep-line-dot.is-val {
			background: var(--rep-fg);
			opacity: 1;
		}

		.tht-rep-line-dot.is-today {
			width: 10px;
			height: 10px;
			box-shadow: 0 0 0 2px var(--panel-bg-color, #1e1e1e), 0 0 0 3.5px var(--text-default);
			opacity: 1;
		}

		.tht-rep-line-dot:hover,
		.tht-rep-line-dot:focus-visible {
			transform: translate(-50%, -50%) scale(1.35);
			opacity: 1;
			outline: none;
		}

		.tht-rep-line-axis {
			display: flex;
			justify-content: space-between;
			align-items: center;
			font-size: 10px;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
			margin-top: 2px;
			padding: 0 4px;
		}

		.tht-rep-line-axis .is-today {
			color: var(--text-default);
			font-weight: 700;
		}

		.tht-rep-opt-breakdown {
			margin-top: 10px;
			padding-top: 10px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
			display: flex;
			flex-direction: column;
			gap: 8px;
		}

		.tht-rep-opt-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
		}

		.tht-rep-opt-title {
			font-size: 11px;
			font-weight: 600;
			color: var(--text-muted);
			text-transform: uppercase;
			letter-spacing: 0.04em;
		}

		.tht-rep-color-btn {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			height: 24px;
			padding: 0 8px;
			border-radius: 5px;
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 11.5px;
			font-weight: 500;
			cursor: pointer;
			transition: background 0.1s ease, color 0.1s ease, border-color 0.1s ease;
		}

		.tht-rep-color-btn:hover {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.12));
			color: var(--text-default);
		}

		.tht-rep-color-btn.is-active {
			background: var(--rep-bg);
			border-color: color-mix(in srgb, var(--rep-fg) 48%, transparent);
			color: var(--rep-fg);
		}

		.tht-rep-opt-row {
			width: 100%;
			padding: 3px 4px;
			margin: 0 -4px;
			border: none;
			border-radius: 5px;
			background: transparent;
			font-family: inherit;
			text-align: left;
			cursor: pointer;
			transition: background 0.1s ease;
		}

		.tht-rep-opt-row:hover {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.1));
		}

		.tht-rep-opt-row.is-pinned {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.18));
			box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--rep-fg) 45%, transparent);
		}

		.tht-rep-pref-star {
			font-size: 11px;
			color: var(--enum-yellow-fg, #facc15);
		}

		.tht-rep-week-cell.has-opt-color {
			background: var(--rep-bg);
			border-color: color-mix(in srgb, var(--rep-fg) 48%, transparent);
			color: var(--rep-fg);
		}

		.tht-rep-heat-cell.has-opt-color {
			background: var(--rep-fg);
		}

		.tht-rep-week-cell.is-opt-dim,
		.tht-rep-heat-cell.is-opt-dim {
			opacity: 0.18 !important;
		}

		.tht-rep-week-cell.is-opt-match,
		.tht-rep-heat-cell.is-opt-match {
			opacity: 1 !important;
			outline: 1.5px solid var(--rep-fg);
			outline-offset: -1px;
		}

		.tht-opt-pref-btn.is-preferred {
			opacity: 1 !important;
			color: var(--enum-yellow-fg, #facc15) !important;
		}

		.tht-options-hint {
			font-size: 11.5px;
			color: var(--text-muted);
			margin-top: 2px;
		}

		/* ====== Monthly Dot Matrix (Bullet Journal style) ====== */
		.tht-matrix-wrap {
			overflow-x: auto;
			border-radius: var(--radius-normal, 8px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--cards-bg, rgba(128, 128, 128, 0.04));
		}

		.tht-matrix-table {
			width: 100%;
			border-collapse: collapse;
			font-size: 12px;
		}

		.tht-matrix-table th,
		.tht-matrix-table td {
			padding: 6px 3px;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
			text-align: center;
		}

		.tht-matrix-table tbody tr:last-child td {
			border-bottom: none;
		}

		.tht-matrix-habit-col {
			text-align: left !important;
			padding: 6px 10px !important;
			white-space: nowrap;
			position: sticky;
			left: 0;
			background: var(--panel-bg-color, var(--cards-bg));
			z-index: 1;
		}

		.tht-matrix-habit-lbl {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			font-weight: 500;
		}

		.tht-matrix-day-col {
			font-size: 10.5px;
			font-weight: 500;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
			min-width: 18px;
		}

		.tht-matrix-day-col.is-today,
		.tht-matrix-cell.is-today {
			background: color-mix(in srgb, var(--color-primary-500, #5b8cff) 10%, transparent);
		}

		.tht-matrix-dot {
			display: inline-block;
			width: 8px;
			height: 8px;
			border-radius: 50%;
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.2));
			vertical-align: middle;
		}

		.tht-matrix-dot.is-done {
			background: var(--rep-fg, var(--color-primary-500));
		}

		.tht-matrix-dot.is-future {
			opacity: 0.3;
		}

		/* ====== Activities Report & Memories ====== */
		.tht-rep-tag-bars {
			display: flex;
			flex-direction: column;
			gap: 8px;
		}

		.tht-rep-tag-row {
			display: grid;
			grid-template-columns: minmax(100px, 165px) minmax(0, 1fr) minmax(58px, auto);
			align-items: center;
			gap: 10px;
		}
		.tht-rep-tag-row > .tht-pill {
			max-width: 100%;
			overflow: hidden;
		}

		.tht-rep-tag-track {
			height: 8px;
			border-radius: 999px;
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
			overflow: hidden;
		}

		.tht-rep-tag-fill {
			display: block;
			height: 100%;
			border-radius: 999px;
			background: var(--rep-fg, var(--color-primary-500));
		}

		.tht-rep-tag-count {
			font-size: 12px;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted);
			text-align: right;
			white-space: nowrap;
		}

		.tht-memory-item {
			justify-content: flex-start !important;
			gap: 12px !important;
		}

		.tht-memory-date {
			font-size: 11.5px;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted);
			flex-shrink: 0;
		}

		.tht-memory-text {
			color: var(--text-default);
			line-height: 1.4;
		}

		/* ====== Mobile & Touch Usability (fixes missing hover icons & small text) ====== */
		@media (hover: none), (max-width: 768px) {
			.tht-header {
				font-size: 15px;
				padding-bottom: 6px;
			}
			.tht-header-actions {
				opacity: 1;
				gap: 4px;
			}
			.tht-icon-btn {
				width: 34px;
				height: 34px;
				font-size: 18px;
			}
			.tht-filter-chip {
				min-height: 30px;
				padding: 0 10px;
				font-size: 12.5px;
			}
			.tht-badge {
				height: 20px;
				font-size: 12px;
				padding: 0 7px;
			}
			.tht-group-toggle {
				font-size: 15px;
				padding: 5px 4px;
			}
			.tht-group-icon,
			.tht-habit-icon {
				width: 18px;
				height: 18px;
				font-size: 17px;
			}
			.tht-card-content {
				min-height: 44px;
				padding: 6px 9px;
			}
			.tht-habit-pill {
				font-size: 14px;
				padding: 5px 10px;
			}
			.tht-card-reset-btn {
				min-width: 34px;
				height: 34px;
				padding: 0 8px;
			}
			.tht-card-streak {
				height: 26px;
				font-size: 12.5px;
				padding: 0 8px;
			}
			.tht-card-status,
			.tht-card-goal {
				font-size: 13.5px;
			}
			.tht-card-num-input {
				width: 54px;
				height: 30px;
				font-size: 16px;
			}
			.tht-card-action-btn {
				width: 20px;
				height: 20px;
			}
			.tht-card-action-btn svg {
				width: 12px;
				height: 12px;
			}
			.tht-card-ring-btn {
				width: 30px;
				height: 30px;
			}
			.tht-ring-svg {
				width: 30px;
				height: 30px;
			}
			.tht-row {
				font-size: 15px;
				min-height: 38px;
				padding: 4px 6px;
				gap: 10px;
			}
			.tht-check {
				width: 20px;
				height: 20px;
				border-radius: 3px;
			}
			.tht-check svg {
				width: 12px;
				height: 12px;
			}
			.tht-num-input {
				width: 64px;
				height: 30px;
				font-size: 16px;
			}
			.tht-num-step {
				opacity: 1;
				width: 34px;
				height: 34px;
				font-size: 17px;
			}
			.tht-text-input {
				height: 34px;
				font-size: 16px;
			}
			.tht-memory-textarea {
				height: auto;
				min-height: 84px;
			}
			.tht-select-trigger {
				min-height: 36px;
				padding: 4px 8px;
			}
			.tht-period-row {
				align-items: center;
				justify-content: space-between;
				gap: 10px;
			}
			.tht-period-row .tht-label {
				display: grid;
				grid-template-columns: 22px minmax(0, 1fr);
				column-gap: 8px;
				row-gap: 3px;
				align-items: center;
				flex: 1 1 auto;
				min-width: 0;
			}
			.tht-period-row .tht-period-icon {
				grid-column: 1;
				grid-row: 1 / span 2;
			}
			.tht-period-row .tht-habit-name {
				grid-column: 2;
				grid-row: 1;
			}
			.tht-period-row .tht-time-chip,
			.tht-period-row .tht-archived-tag {
				grid-column: 2;
				grid-row: 2;
				justify-self: start;
			}
			.tht-period-row .tht-control {
				flex: 0 1 auto;
				max-width: 56%;
				min-width: 0;
				margin-left: auto;
				display: flex;
				justify-content: flex-end;
			}
			.tht-period-row .tht-select-trigger {
				width: auto;
				max-width: 100%;
				justify-content: flex-end;
				text-align: right;
			}
			.tht-period-row .tht-select-trigger .tht-select-pills {
				justify-content: flex-end;
			}
			.tht-pill-remove {
				padding: 2px 5px;
				font-size: 14px;
			}
			.tht-extra-tag-rm {
				padding: 2px 6px;
				font-size: 15px;
			}
			.tht-extra-btn {
				min-height: 36px;
				padding: 6px 12px;
			}
			.tht-pill {
				font-size: 13.5px;
				padding: 3px 8px;
			}
			.tht-dropdown {
				min-width: 268px;
				max-width: calc(100vw - 24px);
				padding: 8px;
				font-size: 15px;
			}
			.tht-dropdown-list {
				max-height: 270px;
				gap: 4px;
				padding-right: 6px;
			}
			.tht-dropdown-item {
				min-height: 42px;
				padding: 8px 10px;
			}
			.tht-dropdown-add {
				margin-top: 8px;
				padding-top: 8px;
				gap: 8px;
			}
			.tht-dropdown-input {
				height: 38px;
				padding: 0 10px;
				font-size: 16px;
			}
			.tht-header {
				min-height: 30px;
			}
			.tht-rep-toolbar {
				flex-direction: column;
				align-items: stretch;
				gap: 8px;
			}
			.tht-rep-segmented {
				width: 100%;
			}
			.tht-rep-seg-btn {
				flex: 1;
				min-height: 36px;
				font-size: 13.5px;
			}
			.tht-rep-nav {
				justify-content: space-between;
				width: 100%;
			}
			.tht-rep-kpis {
				grid-template-columns: repeat(2, 1fr) !important;
			}
			.tht-matrix-wrap {
				overflow-x: auto;
				-webkit-overflow-scrolling: touch;
				touch-action: pan-x pan-y;
			}
			.tht-reports-modal .tui-settings-search {
				display: none;
			}
			.tht-reports-modal .tui-settings-foot-note {
				display: none;
			}
		}

		.tht-toggle:focus-visible,
		.tht-icon-btn:focus-visible,
		.tht-group-toggle:focus-visible,
		.tht-card-action-btn:focus-visible,
		.tht-card-ring-btn:focus-visible,
		.tht-card-reset-btn:focus-visible,
		.tht-day-pill:focus-visible,
		.tht-rep-seg-btn:focus-visible {
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 2px;
		}

		.tht-rep-progress-bar {
			height: 5px;
			border-radius: 999px;
			background: var(--thin-divider-color, rgba(128, 128, 128, 0.2));
			overflow: hidden;
			margin: 2px 0 8px;
		}
		.tht-rep-progress-fill {
			height: 100%;
			border-radius: 999px;
			background: var(--rep-fg, var(--color-primary-500));
			transition: width 180ms ease;
		}
		.tht-rep-card-sub {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			font-size: 11.5px;
			color: var(--text-muted);
			margin-bottom: 6px;
		}

		/* ====== Journal Header Trigger & Clean Day Popup Modal ====== */
		.tht-journal-trigger {
			margin-left: 2px;
			display: inline-flex;
			align-items: center;
			gap: 5px;
			height: 27px;
			padding: 0 7px;
			border: 1px solid transparent;
			border-radius: 3px;
			color: var(--text-muted);
			font-size: 14px;
			font-weight: 400;
			cursor: pointer;
			box-sizing: border-box;
		}

		.tht-planner-trigger {
			margin-left: auto;
		}

		.tht-journal-trigger:hover {
			color: var(--text-default);
		}

		.tht-journal-trigger:focus-visible {
			outline: 2px solid var(--input-border-focus, #3b82f6);
			outline-offset: 2px;
		}

		.tht-journal-trigger .ti {
			font-size: 14px;
		}

		.tht-journal-trigger-badge {
			font-size: 11.5px;
			font-variant-numeric: tabular-nums;
			padding: 1px 6px;
			border-radius: 999px;
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
			color: var(--text-muted);
			font-weight: 600;
			line-height: 1.3;
		}

		.tht-journal-trigger-badge.is-complete {
			background: var(--enum-green-bg, rgba(34, 197, 94, 0.2));
			color: var(--enum-green-fg, #4ade80);
		}

		/* Match .tui-settings-shell exact desktop dimensions & tokens */
		.tht-day-shell {
			position: relative;
			width: 1120px;
			max-width: calc(100vw - 64px);
			height: 760px;
			max-height: calc(100vh - 64px);
			background: var(--panel-bg-color, var(--cards-bg));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			border-radius: var(--modal-radius, 10px);
			box-shadow: 0 28px 80px color-mix(in srgb, #000 52%, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			display: flex;
			flex-direction: column;
			overflow: hidden;
			animation: tui-pop-in 125ms cubic-bezier(0.16, 1, 0.3, 1);
		}

		.tht-day-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 12px;
			height: 54px;
			padding: 0 52px 0 24px;
			box-sizing: border-box;
			background: var(--side-bg-color, var(--cards-bg));
			color: var(--side-fg-color, var(--text-default));
			flex-shrink: 0;
		}

		.tht-day-modal .tui-close-btn {
			top: 13px;
			right: 14px;
		}

		.tht-day-head-title {
			display: flex;
			align-items: center;
			gap: 8px;
			font-size: 16px;
			font-weight: 700;
			line-height: 1.25;
			color: var(--text-default);
			min-width: 0;
		}

		.tht-day-head-title i {
			font-size: 16px;
			color: var(--text-muted);
		}

		.tht-day-head-date {
			font-size: 13.5px;
			font-weight: 500;
			color: var(--text-muted);
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
		}

		.tht-day-nav {
			display: inline-flex;
			align-items: center;
			flex-shrink: 0;
		}

		.tht-day-close {
			position: static !important;
			margin-left: 4px;
		}

		/* Desktop 2-column layout: Tracker (left) | Activities & Memory (right) */
		.tht-day-body {
			flex: 1;
			overflow-y: auto;
			scrollbar-gutter: stable;
			padding: 24px 28px 24px;
			display: grid;
			grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
			gap: 28px;
			align-items: start;
			-webkit-overflow-scrolling: touch;
			overscroll-behavior: contain;
			touch-action: pan-y;
		}

		.tht-day-body .tht-container {
			margin: 0;
			padding-bottom: 0;
			border-bottom: none;
			font-size: 13.5px;
		}

		.tht-day-body .tht-container + .tht-container {
			border-left: 1px solid var(--thin-divider-color, var(--divider-color));
			padding-left: 28px;
		}

		.tht-day-body .tht-header {
			cursor: default;
			pointer-events: none;
			padding: 0 0 12px;
			border-bottom: none;
			font-size: 16px;
			font-weight: 700;
			letter-spacing: -0.01em;
			color: var(--text-default);
		}

		.tht-day-body .tht-header-actions,
		.tht-day-body .tht-header .tht-caret {
			display: none;
		}

		/* Typographic hierarchy & choice pill sizing inside the day popup */
		.tht-day-body .tht-group-toggle,
		.tht-day-body .tht-group-label {
			font-size: 13.5px;
			font-weight: 600;
			text-transform: none;
			letter-spacing: normal;
			color: var(--text-default);
		}

		.tht-day-body .tht-card-title,
		.tht-day-body .tht-habit-name,
		.tht-day-body .tht-row-label,
		.tht-day-body .tht-placeholder,
		.tht-day-body .tht-pill,
		.tht-day-body .tht-select-trigger,
		.tht-day-body .tht-num-input,
		.tht-day-body .tht-text-input,
		.tht-day-body .tht-memory-textarea,
		.tht-day-body .tht-memory-input,
		.tht-dropdown .tht-pill {
			font-size: 13.5px;
		}

		.tht-day-body .tht-select-trigger {
			min-height: 28px;
			padding: 2px 6px;
		}

		.tht-day-body .tht-card-select {
			flex-wrap: wrap;
			white-space: normal;
		}

		.tht-day-body .tht-pill,
		.tht-dropdown .tht-pill {
			min-height: 24px;
			padding: 2px 8px;
			line-height: 1.3;
			box-sizing: border-box;
		}

		.tht-day-body .tht-progress,
		.tht-day-body .tht-group-count,
		.tht-day-body .tht-streak-pill,
		.tht-day-body .tht-card-sub,
		.tht-day-body .tht-num-unit,
		.tht-day-body .tht-badge-archived {
			font-size: 11.5px;
		}

		.tht-day-shell .tht-day-foot {
			background: var(--side-bg-color, var(--cards-bg));
			border-top: none;
			flex-shrink: 0;
		}

		@media (max-width: 860px) {
			.tht-day-body {
				grid-template-columns: 1fr;
				gap: 18px;
			}
			.tht-day-body .tht-container + .tht-container {
				border-left: none;
				padding-left: 0;
				padding-top: 4px;
				border-top: none;
			}
		}

		@media (max-width: 640px) {
			.tui-backdrop.tht-day-modal {
				padding: 0;
			}
			.tht-day-shell {
				width: 100vw;
				max-width: 100vw;
				height: 100vh;
				height: 100dvh;
				max-height: 100vh;
				max-height: 100dvh;
				border-radius: 0;
				border: none;
			}
			.tht-day-head {
				height: calc(52px + env(safe-area-inset-top, 0px));
				padding: env(safe-area-inset-top, 0px) 50px 0 14px;
				gap: 8px;
			}
			.tht-day-modal .tui-close-btn {
				top: calc(9px + env(safe-area-inset-top, 0px));
				right: 10px;
				width: 34px;
				height: 34px;
			}
			.tht-day-modal .tui-date-nav .tui-icon-btn,
			.tht-day-modal .tui-date-nav-picker.tui-select-btn {
				width: 34px;
				min-width: 34px;
				height: 34px;
			}
			.tht-day-modal .tui-date-nav-center {
				height: 34px;
				min-height: 34px;
			}
			.tht-day-head-brand {
				display: none;
			}
			.tht-day-head-date {
				font-size: 13.5px;
				font-weight: 600;
				color: var(--text-default);
			}
			.tht-day-nav {
				flex: 1;
				justify-content: flex-end;
			}
			.tht-day-body .tht-select-trigger {
				min-height: 34px;
			}
			.tht-day-body .tht-pill,
			.tht-dropdown .tht-pill {
				min-height: 28px;
				padding: 3px 9px;
			}
			.tht-day-body {
				padding: 14px 14px calc(20px + env(safe-area-inset-bottom, 0px));
			}
			.tht-day-foot {
				padding: 10px 14px calc(10px + env(safe-area-inset-bottom, 0px));
			}
			.tht-off-row .tui-input {
				flex: 1 1 100%;
			}
			.tht-off-row .tui-btn {
				margin-left: auto;
			}
		}

		@media (max-width: 560px) {
			.tht-row {
				grid-template-columns: minmax(120px, 46%) minmax(0, 1fr);
				gap: 8px;
			}
			.tht-card-content {
				flex-wrap: wrap;
				row-gap: 6px;
			}
			.tht-card-right {
				margin-left: auto;
			}
			.tht-card-text {
				max-width: 100%;
			}
		}

		.tht-extra-row {
			display: flex;
			align-items: center;
			padding: 6px 2px 2px;
		}
		.tht-extra-btn {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			padding: 4px 10px;
			border-radius: 6px;
			border: 1px dashed var(--divider-color, rgba(128,128,128,0.28));
			background: transparent;
			color: var(--text-muted, #888);
			font-size: var(--text-size-small, 14px);
			cursor: pointer;
			transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
		}
		.tht-extra-btn svg {
			width: 12px;
			height: 12px;
		}
		.tht-extra-btn:hover {
			background: var(--cmdpal-selected-bg-color, rgba(128,128,128,0.1));
			color: var(--text-default, inherit);
			border-color: var(--text-muted, #888);
		}
		.tht-extra-btn:focus-visible {
			outline: 2px solid var(--input-border-focus, #5b8af5);
			outline-offset: 2px;
		}
		.tht-extra-tag {
			display: inline-flex;
			align-items: center;
			gap: 4px;
			padding: 1px 6px;
			border-radius: 4px;
			font-size: 11px;
			font-weight: 500;
			color: var(--text-muted, #888);
			background: var(--cards-bg, rgba(128,128,128,0.1));
			border: 1px solid var(--thin-divider-color, rgba(128,128,128,0.2));
		}
		.tht-extra-tag-rm {
			border: none;
			background: transparent;
			color: inherit;
			cursor: pointer;
			padding: 0 2px;
			font-size: 13px;
			line-height: 1;
			opacity: 0.7;
		}
		.tht-extra-tag-rm:hover {
			opacity: 1;
			color: var(--text-default, inherit);
		}
		.tht-off-row {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 8px;
		}
		.tht-off-row .tui-input {
			flex: 1 1 180px;
		}
		.tht-off-habits-wrap {
			display: flex;
			flex-wrap: wrap;
			gap: 6px;
			padding-top: 4px;
		}
		.tht-off-habit-chip {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			padding: 4px 9px;
			border-radius: 999px;
			border: 1px solid var(--thin-divider-color, rgba(128,128,128,0.25));
			background: transparent;
			color: var(--text-muted, #888);
			font-size: 12px;
			cursor: pointer;
			transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
		}
		.tht-off-habit-chip.is-selected {
			background: var(--hab-bg, var(--cmdpal-selected-bg-color, rgba(91,138,245,0.16)));
			border-color: var(--hab-fg, var(--input-border-focus, #5b8af5));
			color: var(--text-default, inherit);
		}
		.tht-off-habit-chip:focus-visible {
			outline: 2px solid var(--input-border-focus, #5b8af5);
			outline-offset: 2px;
		}
		.tht-off-edit {
			display: flex;
			flex-direction: column;
			gap: 8px;
			padding: 8px 12px 10px;
			border-top: 1px solid var(--thin-divider-color, rgba(128,128,128,0.16));
		}

		.tht-filter-chip {
			display: inline-flex;
			align-items: center;
			height: 24px;
			padding: 0 9px;
			border-radius: var(--button-radius, var(--radius-normal, 5px));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--cards-bg, transparent);
			color: var(--text-muted);
			font-family: inherit;
			font-size: 12px;
			font-weight: 500;
			line-height: 1;
			cursor: pointer;
			transition: background-color 100ms ease, color 100ms ease, border-color 100ms ease;
		}
		.tht-filter-chip:hover {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 8%, transparent));
			color: var(--text-default);
		}
		.tht-filter-chip.is-active {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500, #5b8cff));
			border-color: var(--cmdpal-selected-bg-color, var(--color-primary-500, #5b8cff));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
		}
		.tht-filter-chip:focus-visible {
			outline: 2px solid var(--color-primary-500, #5b8cff);
			outline-offset: 2px;
		}

		/* ====== Schedule-style Habit Planner (full-width, theme-native, colorful) ====== */
		:not(html):not(body):not(.panels):not(.panel):not([data-panel-id]):has(> .tht-sched),
		:not(html):not(body):not(.panels):not(.panel):not([data-panel-id]):has(> * > .tht-sched) {
			width: 100% !important;
			max-width: none !important;
			margin-left: 0 !important;
			margin-right: 0 !important;
			grid-column: 1 / -1 !important;
			justify-self: stretch !important;
		}
		.tht-sched {
			width: 100%;
			max-width: none;
			min-width: 0;
			height: 100%;
			overflow-y: auto;
			overflow-x: hidden;
			padding: 12px 16px 24px;
			box-sizing: border-box;
			background: var(--panel-bg-color, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			font-size: var(--text-size-small, 14px);
		}
		.tht-sched-topbar {
			display: flex;
			flex-direction: row;
			flex-wrap: wrap;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			padding-bottom: 10px;
			margin-bottom: 12px;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-sched-top-left,
		.tht-sched-top-right {
			display: flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 10px;
		}
		.tht-sched-util-right {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}
		.tht-sched-zoom {
			display: inline-flex;
			align-items: center;
			gap: 2px;
			padding: 2px;
			border-radius: var(--radius-normal, 6px);
			background: var(--cards-bg, color-mix(in srgb, var(--text-default) 4%, transparent));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-sched-zoom-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 24px;
			height: 24px;
			padding: 0;
			border: none;
			border-radius: var(--radius-normal, 4px);
			background: transparent;
			color: var(--text-muted);
			font-size: 13px;
			cursor: pointer;
		}
		.tht-sched-zoom-btn svg {
			width: 12px;
			height: 12px;
		}
		.tht-sched-zoom-btn:hover:not(:disabled) {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 9%, transparent));
			color: var(--text-default);
		}
		.tht-sched-zoom-btn:disabled {
			opacity: 0.35;
			cursor: default;
		}
		.tht-sched-zoom-btn:focus-visible {
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 2px;
		}
		.tht-sched-zoom-lbl {
			min-width: 28px;
			text-align: center;
			font-size: 11.5px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted);
			user-select: none;
		}
		.tht-sched-heading {
			display: inline-flex;
			align-items: baseline;
			gap: 8px;
			font-size: 20px;
			line-height: 1.2;
		}
		.tht-sched-heading-main {
			font-weight: 700;
			color: var(--text-default);
		}
		.tht-sched-heading-year {
			font-weight: 400;
			color: var(--text-muted);
		}
		.tht-sched-day-shell {
			display: grid;
			grid-template-columns: 280px minmax(0, 1fr);
			gap: 20px;
			align-items: start;
		}
		.tht-sched-day-rail {
			display: flex;
			flex-direction: column;
			gap: 14px;
			min-width: 0;
		}
		.tht-sched-day-main {
			min-width: 0;
		}
		.tht-sched-rail-sec {
			display: flex;
			flex-direction: column;
			gap: 6px;
			padding-top: 10px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-sched-rail-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 6px;
			font-size: 11px;
			font-weight: 600;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--text-muted);
		}
		.tht-sched-rail-toggle {
			display: inline-flex;
			align-items: center;
			gap: 4px;
			padding: 2px 4px;
			margin-left: -4px;
			border: none;
			border-radius: 4px;
			background: transparent;
			color: inherit;
			font-family: inherit;
			font-size: inherit;
			font-weight: inherit;
			letter-spacing: inherit;
			text-transform: inherit;
			cursor: pointer;
		}
		.tht-sched-rail-toggle:hover {
			color: var(--text-default);
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 7%, transparent));
		}
		.tht-sched-rail-toggle:focus-visible {
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 2px;
		}
		.tht-sched-rail-count {
			font-variant-numeric: tabular-nums;
			opacity: 0.78;
			margin-left: 2px;
		}
		.tht-sched-rail-body {
			display: flex;
			flex-direction: column;
			gap: 6px;
		}
		.tht-sched-prog-track {
			width: 100%;
			height: 4px;
			border-radius: 2px;
			background: color-mix(in srgb, var(--text-default) 10%, transparent);
			overflow: hidden;
		}
		.tht-sched-prog-fill {
			height: 100%;
			background: var(--button-primary-bg-color, var(--color-primary-500, #5b8cff));
			border-radius: 2px;
		}
		.tht-sched-minical {
			display: flex;
			flex-direction: column;
			gap: 6px;
		}
		.tht-sched-minical-top {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 4px;
		}
		.tht-sched-minical-lbl {
			font-size: 10.5px;
			font-weight: 600;
			letter-spacing: 0.04em;
			color: var(--text-muted);
		}
		.tht-sched-rail-head .tht-extra-btn {
			padding: 2px 7px;
			font-size: 11px;
			line-height: 1.2;
			border-radius: 5px;
		}
		.tht-sched-anytime-list {
			display: flex;
			flex-direction: column;
			gap: 4px;
		}
		.tht-sched-anytime-list .tht-card {
			margin: 0;
		}
		.tht-sched-anytime-list .tht-card-content {
			padding: 4px 8px;
			gap: 6px;
			height: 34px;
			min-height: 34px;
			min-width: 0;
			overflow: hidden;
			box-sizing: border-box;
		}
		.tht-sched-anytime-list .tht-card-left {
			min-width: 0;
			flex: 1 1 auto;
			overflow: hidden;
		}
		.tht-sched-anytime-list .tht-card-right {
			flex-shrink: 0;
			max-width: 100%;
		}
		.tht-sched-anytime-list .tht-habit-pill {
			font-size: 13px;
			padding: 2px 6px;
			gap: 5px;
			max-width: 100%;
		}
		.tht-sched-anytime-list .tht-habit-icon,
		.tht-sched-block .tht-habit-icon {
			width: 16px;
			height: 16px;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			flex-shrink: 0;
		}
		.tht-sched-anytime-list .tht-card-status,
		.tht-sched-anytime-list .tht-card-quit-badge {
			display: none;
		}
		.tht-sched-anytime-list .tht-card-text {
			max-width: 110px;
		}
		.tht-sched-anytime-list .tht-card.is-no-name .tht-habit-name,
		.tht-sched-block.is-no-name .tht-habit-name,
		.tht-sched-block.is-no-name .tht-sched-event-title > span,
		.tht-sched-block.is-no-name .tht-sched-block-title > span {
			display: none;
		}
		.tht-sched-block.is-no-time .tht-time-chip {
			display: none;
		}
		.tht-sched-anytime-list .tht-card.is-ctrl-only .tht-card-left,
		.tht-sched-block.is-ctrl-only .tht-sched-block-head {
			display: none;
		}
		.tht-sched-anytime-list .tht-card.is-hover-ctrl .tht-card-right {
			display: none;
		}
		.tht-sched-anytime-list .tht-card.is-hover-ctrl:hover .tht-card-right,
		.tht-sched-anytime-list .tht-card.is-hover-ctrl:focus-within .tht-card-right {
			display: flex;
		}
		.tht-sched-anytime-list .tht-card.is-hover-no-name:hover .tht-habit-name,
		.tht-sched-anytime-list .tht-card.is-hover-no-name:focus-within .tht-habit-name,
		.tht-sched-block.is-hover-no-name:hover .tht-habit-name,
		.tht-sched-block.is-hover-no-name:focus-within .tht-habit-name {
			display: none;
		}
		.tht-sched-anytime-list .tht-card.is-hover-ctrl-only:hover .tht-card-left,
		.tht-sched-anytime-list .tht-card.is-hover-ctrl-only:focus-within .tht-card-left,
		.tht-sched-block.is-hover-ctrl-only:hover .tht-sched-block-head,
		.tht-sched-block.is-hover-ctrl-only:focus-within .tht-sched-block-head {
			display: none;
		}
		@media (hover: none) {
			.tht-sched-anytime-list .tht-card.is-hover-ctrl .tht-card-right {
				display: flex;
			}
			.tht-sched-anytime-list .tht-card.is-hover-no-name .tht-habit-name,
			.tht-sched-block.is-hover-no-name .tht-habit-name {
				display: none;
			}
			.tht-sched-anytime-list .tht-card.is-hover-ctrl-only .tht-card-left,
			.tht-sched-block.is-hover-ctrl-only .tht-sched-block-head {
				display: none;
			}
		}
		.tht-sched-time-edit {
			cursor: pointer;
			border: none;
			font-family: inherit;
		}
		.tht-sched-edit-pop {
			display: flex;
			flex-direction: column;
			gap: 8px;
			padding: 10px 12px;
		}
		.tht-sched-num-lbl {
			font-size: 11.5px;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
		}
		.tht-sched-act-trigger {
			width: auto;
			max-width: 240px;
			min-height: 24px;
			font-size: 13px;
		}
		.tht-sched-tags {
			display: flex;
			flex-wrap: wrap;
			gap: 3px;
			margin-top: 2px;
		}
		.tht-sched-tag {
			font-size: 10px;
			padding: 1px 5px;
			border-radius: 999px;
			color: var(--hab-fg, var(--text-muted));
			background: var(--hab-bg, color-mix(in srgb, var(--text-muted) 12%, transparent));
		}
		/* ====== Real Hourly Schedule Grid (matches reference/ screenshots) ====== */
		.tht-sched-allday {
			display: flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 8px;
			padding: 2px 10px 10px;
			margin-bottom: 10px;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-sched-allday-lbl {
			font-size: 11px;
			font-weight: 600;
			color: var(--text-muted);
			text-transform: uppercase;
			letter-spacing: 0.04em;
			min-width: 52px;
		}
		.tht-sched-allday-items {
			display: flex;
			flex-wrap: wrap;
			gap: 6px;
			flex: 1;
		}
		.tht-sched-allday-items .tht-sched-event,
		.tht-sched-week-anycell .tht-sched-event {
			height: 28px;
			min-height: 28px;
			flex-direction: row;
			align-items: center;
			gap: 6px;
			padding: 3px 8px;
			font-size: 12.5px;
			min-width: 0;
			overflow: hidden;
		}
		.tht-sched-allday-items .tht-sched-event {
			width: auto;
			max-width: 100%;
		}
		.tht-sched-week-anycell .tht-sched-event {
			width: 100%;
		}
		.tht-sched-lane-heads {
			display: grid;
			grid-template-columns: 52px minmax(0, 1.35fr) minmax(220px, 0.85fr);
			align-items: center;
			padding: 2px 0;
			margin-bottom: 8px;
			font-size: 11px;
			font-weight: 600;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--text-muted);
		}
		.tht-sched-lane-heads > span:nth-child(2),
		.tht-sched-lane-heads > span:nth-child(3) {
			padding-left: 10px;
		}
		.tht-sched-day-grid {
			display: grid;
			grid-template-columns: 52px minmax(0, 1fr);
			position: relative;
		}
		.tht-sched-day-grid.has-periods {
			grid-template-columns: 52px minmax(0, 1.35fr) minmax(220px, 0.85fr);
		}
		.tht-sched-hours {
			position: relative;
			user-select: none;
		}
		.tht-sched-hour-lbl {
			font-size: 11px;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
			text-align: right;
			padding-right: 10px;
			line-height: 1;
			transform: translateY(-5px);
			box-sizing: border-box;
		}
		.tht-sched-hour-lbl.is-sub {
			font-size: 10px;
			opacity: 0.65;
		}
		.tht-sched-day-col,
		.tht-sched-week-col {
			position: relative;
			border-left: 1px solid var(--thin-divider-color, var(--divider-color));
			min-width: 0;
		}
		.tht-sched-week-col.is-today {
			background: color-mix(in srgb, var(--button-primary-bg-color, var(--color-primary-500, #5b8cff)) 4%, transparent);
		}
		.tht-sched-hour-line {
			position: absolute;
			left: 0;
			right: 0;
			height: 1px;
			background: var(--thin-divider-color, var(--divider-color));
			pointer-events: none;
		}
		.tht-sched-hour-line.is-sub {
			opacity: 0.42;
		}
		.tht-sched-now-line {
			position: absolute;
			left: 0;
			right: 0;
			height: 1.5px;
			background: var(--enum-red-fg, #e5484d);
			z-index: 4;
			pointer-events: none;
		}
		.tht-sched-now-line::before {
			content: '';
			position: absolute;
			left: -4px;
			top: -3px;
			width: 7px;
			height: 7px;
			border-radius: 50%;
			background: var(--enum-red-fg, #e5484d);
		}
		.tht-sched-block {
			position: absolute;
			left: 6px;
			right: 6px;
			z-index: 2;
			padding: 6px 10px;
			min-height: 28px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid color-mix(in srgb, var(--hab-fg, var(--divider-color)) 26%, var(--thin-divider-color, var(--divider-color)));
			background: color-mix(in srgb, var(--hab-bg, var(--cards-bg)) 24%, var(--cards-bg, var(--panel-bg-color, transparent)));
			display: flex;
			flex-direction: column;
			gap: 5px;
			box-sizing: border-box;
			overflow: hidden;
			min-width: 0;
			transition: border-color 90ms ease, background-color 90ms ease;
		}
		.tht-sched-block:hover {
			border-color: color-mix(in srgb, var(--hab-fg, var(--divider-color)) 50%, var(--divider-color));
			box-shadow: none;
		}
		.tht-sched-block.is-habit-slot {
			padding: 6px 10px;
			min-height: 28px;
			justify-content: flex-start;
		}
		.tht-sched-habit-card {
			display: flex;
			flex-direction: row;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			width: 100%;
			min-width: 0;
			overflow: hidden;
		}
		.tht-sched-habit-card .tht-sched-block-head {
			flex: 1 1 auto;
			min-width: 0;
			overflow: hidden;
			gap: 6px;
		}
		.tht-sched-habit-card .tht-sched-habit-ctrl {
			flex: 0 1 auto;
			margin-left: auto;
			min-width: 0;
			max-width: 100%;
			overflow: hidden;
		}
		.tht-sched-habit-card .tht-sched-habit-ctrl .tht-select-trigger,
		.tht-sched-habit-card .tht-sched-habit-ctrl .tht-pill {
			max-width: 100%;
			min-width: 0;
			overflow: hidden;
		}
		.tht-sched-habit-card .tht-sched-habit-ctrl .tht-pill-label {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.tht-sched-block.is-wrapped-habit .tht-sched-habit-card {
			flex-direction: column;
			align-items: stretch;
			gap: 5px;
		}
		.tht-sched-block.is-wrapped-habit .tht-sched-habit-ctrl {
			margin-left: 0;
		}
		.tht-sched-habit-card.is-complete .tht-habit-pill .tht-habit-name {
			text-decoration: line-through;
			opacity: 0.72;
		}
		.tht-sched-habit-card .tht-habit-pill {
			font-size: 13px;
			padding: 2px 8px;
		}
		.tht-sched-habit-card .tht-card-action-btn,
		.tht-sched-habit-card .tht-card-action-btn.tui-check {
			width: 16px;
			height: 16px;
			border-radius: 3px;
			border: 2px solid var(--hab-fg);
			background: transparent;
			color: transparent;
			margin: 0;
		}
		.tht-sched-habit-card.is-complete .tht-card-action-btn,
		.tht-sched-habit-card.is-complete .tht-card-action-btn.tui-check.is-checked,
		.tht-sched-habit-card .tht-card-action-btn.tui-check.is-checked {
			background: var(--hab-fg);
			border-color: var(--hab-fg);
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, var(--panel-bg-color, #ffffff)));
		}
		.tht-sched-habit-card .tht-habit-icon {
			color: var(--hab-fg, var(--text-muted));
		}
		.tht-sched-habit-ctrl {
			display: flex;
			align-items: center;
			gap: 6px;
			min-width: 0;
		}
		.tht-sched-block.is-icon-only .tht-habit-name,
		.tht-sched-block.is-icon-only .tht-sched-event-title > span,
		.tht-sched-block.is-icon-only .tht-sched-block-title > span,
		.tht-sched-block.is-icon-only .tht-time-chip {
			display: none;
		}
		.tht-sched-block.is-icon-only .tht-habit-pill {
			padding: 2px 4px;
			gap: 0;
		}
		.tht-open-note-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 20px;
			height: 20px;
			padding: 0;
			border: none;
			border-radius: 5px;
			background: transparent;
			color: var(--text-muted);
			font-size: 13px;
			line-height: 1;
			cursor: pointer;
			flex-shrink: 0;
			opacity: 0;
			pointer-events: none;
			transition: opacity 90ms ease, background-color 90ms ease, color 90ms ease;
		}
		.tht-sched-event,
		.tht-sched-block-head,
		.tht-sched-month-item,
		.tht-sched-week-dayhead {
			position: relative;
		}
		.tht-sched-event > .tht-open-note-btn,
		.tht-sched-block-head > .tht-open-note-btn,
		.tht-sched-month-item > .tht-open-note-btn,
		.tht-sched-week-dayhead > .tht-open-note-btn {
			position: absolute;
			right: 4px;
			top: 50%;
			transform: translateY(-50%);
			z-index: 2;
			background: var(--cards-bg, var(--panel-bg-color, transparent));
		}
		.tht-open-note-btn:hover {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 14%, transparent));
			color: var(--text-default);
		}
		.tht-open-note-btn:focus-visible {
			opacity: 1;
			pointer-events: auto;
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 1px;
		}
		.tht-sched-heading:hover > .tht-open-note-btn,
		.tht-sched-heading:focus-within > .tht-open-note-btn,
		.tht-sched-event:hover > .tht-open-note-btn,
		.tht-sched-event:focus-within > .tht-open-note-btn,
		.tht-sched-event:hover > .tht-sched-block-head > .tht-open-note-btn,
		.tht-sched-event:focus-within > .tht-sched-block-head > .tht-open-note-btn,
		.tht-sched-block:hover > .tht-sched-block-head > .tht-open-note-btn,
		.tht-sched-block:focus-within > .tht-sched-block-head > .tht-open-note-btn,
		.tht-sched-week-dayhead:hover > .tht-open-note-btn,
		.tht-sched-week-dayhead:focus-within > .tht-open-note-btn,
		.tht-sched-month-cell:hover > .tht-sched-month-cell-top .tht-open-note-btn,
		.tht-sched-month-cell:focus-within > .tht-sched-month-cell-top .tht-open-note-btn,
		.tht-sched-month-item:hover > .tht-open-note-btn,
		.tht-sched-month-item:focus-within > .tht-open-note-btn {
			opacity: 1;
			pointer-events: auto;
		}
		@media (hover: none) {
			.tht-open-note-btn {
				opacity: 0.78;
				pointer-events: auto;
			}
		}
		/* Tooltip styles now live in shared/thymer-ui (.tui-tooltip) */
		.tht-sched-time-edit {
			border: none;
			cursor: pointer;
			font-family: inherit;
		}
		.tht-sched-time-edit:hover {
			color: var(--text-default);
			background: color-mix(in srgb, var(--text-muted) 22%, transparent);
		}
		.tht-sched-block.is-habit-slot.is-short-period,
		.tht-sched-block.is-habit-slot.is-tiny-slot {
			justify-content: center;
		}
		.tht-sched-block.is-short-period {
			flex-direction: row;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			padding: 4px 10px;
		}
		.tht-sched-block.is-short-period .tht-sched-block-head {
			flex: 0 1 auto;
			min-width: 0;
			gap: 6px;
		}
		.tht-sched-block.is-short-period .tht-sched-act-trigger {
			flex: 0 1 auto;
			min-width: 0;
			margin-left: auto;
		}
		.tht-sched-block.is-tiny-slot {
			flex-direction: row;
			align-items: center;
			justify-content: space-between;
			gap: 6px;
			padding: 3px 8px;
		}
		.tht-sched-block.is-tiny-slot .tht-sched-block-head {
			flex: 1 1 auto;
			min-width: 0;
			gap: 6px;
		}
		.tht-sched-block.is-tiny-slot .tht-sched-habit-ctrl,
		.tht-sched-block.is-tiny-slot .tht-sched-act-trigger {
			display: none;
			flex: 0 1 auto;
			min-width: 0;
			margin-left: auto;
		}
		.tht-sched-block.is-tiny-slot:hover .tht-time-chip,
		.tht-sched-block.is-tiny-slot:focus-within .tht-time-chip {
			display: none;
		}
		.tht-sched-block.is-tiny-slot:hover .tht-sched-habit-ctrl,
		.tht-sched-block.is-tiny-slot:hover .tht-sched-act-trigger,
		.tht-sched-block.is-tiny-slot:focus-within .tht-sched-habit-ctrl,
		.tht-sched-block.is-tiny-slot:focus-within .tht-sched-act-trigger {
			display: flex;
		}
		@media (hover: none) {
			.tht-sched-block.is-tiny-slot .tht-sched-habit-ctrl,
			.tht-sched-block.is-tiny-slot .tht-sched-act-trigger {
				display: flex;
			}
			.tht-sched-block.is-tiny-slot .tht-time-chip {
				display: none;
			}
		}
		.tht-sched-event {
			display: flex;
			flex-direction: column;
			align-items: stretch;
			gap: 3px;
			padding: 6px 10px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid color-mix(in srgb, var(--hab-fg, var(--divider-color)) 28%, var(--thin-divider-color, var(--divider-color)));
			background: color-mix(in srgb, var(--hab-bg, var(--cards-bg)) 28%, var(--cards-bg, var(--panel-bg-color, transparent)));
			color: var(--text-default);
			font-family: inherit;
			font-size: 13px;
			text-align: left;
			cursor: pointer;
			box-sizing: border-box;
			width: 100%;
			transition: border-color 90ms ease, background-color 90ms ease, box-shadow 90ms ease;
		}
		.tht-sched-event.is-timed {
			position: absolute;
			left: 6px;
			right: 6px;
			width: auto;
			z-index: 3;
			padding: 6px 10px;
			justify-content: flex-start;
		}
		.tht-sched-event.is-compact {
			flex-direction: row;
			align-items: center;
			justify-content: space-between;
			gap: 6px;
			padding: 3px 8px;
			font-size: 12.5px;
			min-height: 28px;
			min-width: 0;
			overflow: hidden;
		}
		.tht-sched-event.is-compact.is-timed {
			flex-direction: column;
			align-items: stretch;
			min-height: 0;
			left: 3px;
			right: 3px;
			padding: 4px 8px;
		}
		.tht-sched-event:hover {
			border-color: color-mix(in srgb, var(--hab-fg, var(--divider-color)) 52%, var(--divider-color));
			box-shadow: none;
		}
		.tht-sched-event-title {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			font-weight: 400;
			flex: 1 1 auto;
			min-width: 0;
			max-width: 100%;
		}
		.tht-sched-event-title > span {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			flex: 1 1 auto;
			min-width: 0;
			line-height: 1.25;
		}
		.tht-sched-event-title i {
			color: var(--hab-fg, var(--color-primary-500));
			flex-shrink: 0;
			margin-top: 0;
			font-size: 13px;
		}
		.tht-sched-event-time {
			font-size: 10.5px;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
		}
		.tht-sched-off-list {
			display: flex;
			flex-wrap: wrap;
			gap: 4px;
		}
		.tht-sched-off-pill {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			min-height: 28px;
			padding: 3px 8px;
			box-sizing: border-box;
			border-radius: var(--radius-normal, 6px);
			font-size: 12.5px;
			font-weight: 400;
			background: var(--enum-yellow-bg, color-mix(in srgb, var(--enum-yellow-fg, #facc15) 16%, transparent));
			color: var(--enum-yellow-fg, #facc15);
			border: 1px solid color-mix(in srgb, var(--enum-yellow-fg, #facc15) 30%, transparent);
		}
		.tht-sched-off-pill i {
			font-size: 13px;
			flex-shrink: 0;
		}
		.tht-sched-week-prog {
			font-size: 10.5px;
			font-weight: 600;
			padding: 1px 5px;
			border-radius: 999px;
			background: var(--cards-bg, color-mix(in srgb, var(--text-default) 8%, transparent));
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
		}
		.tht-sched-week-prog.is-complete {
			background: var(--enum-green-bg, color-mix(in srgb, var(--enum-green-fg, #4ade80) 18%, transparent));
			color: var(--enum-green-fg, #4ade80);
		}
		.tht-sched-month-board {
			display: flex;
			flex-direction: column;
			width: 100%;
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			border-radius: var(--radius-normal, 6px);
			overflow: hidden;
		}
		.tht-sched-week-anycell .tht-sched-off-pill,
		.tht-sched-month-cell-body .tht-sched-off-pill {
			height: 28px;
			min-height: 28px;
			padding: 3px 8px;
			font-size: 12.5px;
			border-radius: var(--radius-normal, 6px);
			width: 100%;
			box-sizing: border-box;
		}
		.tht-sched-month-bar {
			justify-content: space-between;
			flex-wrap: wrap;
			gap: 10px;
		}
		.tht-sched-month-search {
			display: inline-flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 8px;
		}
		.tht-sched-month-search-in {
			width: 210px;
			height: 30px;
			padding: 0 10px;
			font-size: 13px;
		}
		.tht-sched-month-goto-slot {
			display: inline-flex;
			align-items: center;
		}
		.tht-sched-month-head,
		.tht-sched-month-week-cells {
			display: grid;
			grid-template-columns: repeat(7, minmax(0, 1fr));
		}
		.tht-sched-month-weeks {
			display: grid;
			grid-auto-rows: 1fr;
		}
		.tht-sched-month-week {
			position: relative;
			display: flex;
			flex-direction: column;
		}
		.tht-sched-month-week-cells {
			flex: 1;
		}
		.tht-sched-month-cell.is-tracker-link {
			cursor: pointer;
		}
		.tht-sched-month-top-left {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}
		.tht-sched-month-done-badge {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 16px;
			height: 16px;
			border-radius: 3px;
			background: var(--hab-fg);
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, var(--panel-bg-color, #ffffff)));
			font-size: 11px;
			flex-shrink: 0;
			margin-left: auto;
		}
		.tht-sched-month-spans {
			position: absolute;
			top: 36px;
			left: 0;
			right: 0;
			display: grid;
			grid-template-columns: repeat(7, minmax(0, 1fr));
			grid-auto-rows: 28px;
			gap: 5px 0;
			pointer-events: none;
			z-index: 2;
		}
		.tht-sched-month-span {
			pointer-events: auto;
			width: auto;
			height: 28px;
			min-height: 28px;
			margin: 0 8px;
			flex-direction: row;
			align-items: center;
			justify-content: flex-start;
			min-width: 0;
			overflow: hidden;
		}
		.tht-sched-event.is-month-compact.tht-sched-month-span.is-cont-left,
		.tht-sched-month-span.is-cont-left {
			margin-left: 0;
			border-left: none;
			padding-left: 17px;
			border-top-left-radius: 0;
			border-bottom-left-radius: 0;
		}
		.tht-sched-month-span.is-cont-right {
			margin-right: 0;
			border-right: none;
			border-top-right-radius: 0;
			border-bottom-right-radius: 0;
		}
		.tht-sched-month-span-spacer {
			flex-shrink: 0;
		}
		.tht-sched-month-dow {
			padding: 6px 8px;
			font-size: 11px;
			font-weight: 600;
			letter-spacing: 0.04em;
			color: var(--text-muted);
			text-align: center;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
			border-left: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-sched-month-dow:first-child {
			border-left: none;
		}
		.tht-sched-month-cell {
			min-width: 0;
			min-height: 136px;
			padding: 8px;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
			border-left: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--cards-bg, transparent);
			display: flex;
			flex-direction: column;
			gap: 6px;
			cursor: pointer;
			box-sizing: border-box;
			overflow: hidden;
			transition: background-color 90ms ease;
		}
		.tht-sched-month-top-right {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}
		.tht-sched-event.is-month-compact {
			height: 28px;
			min-height: 28px;
			padding: 3px 8px;
			font-size: 12.5px;
			align-items: center;
			min-width: 0;
			overflow: hidden;
		}
		.tht-sched-event.is-month-compact .tht-sched-event-title {
			align-items: center;
		}
		.tht-sched-event.is-month-compact .tht-sched-event-title > span {
			line-height: 1.25;
		}
		.tht-sched-event.is-month-compact .tht-sched-event-title i,
		.tht-sched-event.is-month-compact .tht-month-task-check.tui-check {
			margin-top: 0;
		}
		.tht-sched-month-item .tht-card-action-btn {
			width: 15px;
			height: 15px;
			border-radius: 3px;
			border: 2px solid var(--hab-fg);
			background: transparent;
			color: transparent;
			margin: 0 0 0 auto;
			flex-shrink: 0;
			opacity: 0;
			transition: opacity 90ms ease;
		}
		.tht-sched-month-item.is-done .tht-card-action-btn {
			background: var(--hab-fg);
			border-color: var(--hab-fg);
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, var(--panel-bg-color, #ffffff)));
			opacity: 1;
		}
		.tht-sched-month-item:hover .tht-card-action-btn,
		.tht-sched-month-item:focus-within .tht-card-action-btn {
			opacity: 1;
		}
		.tht-sched-month-cell:nth-child(7n+1) {
			border-left: none;
		}
		.tht-sched-month-cell:hover {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 4%, transparent));
		}
		.tht-sched-month-cell.is-out {
			opacity: 0.45;
			background: color-mix(in srgb, var(--text-default) 2%, transparent);
		}
		.tht-sched-month-cell.is-today {
			background: color-mix(in srgb, var(--button-primary-bg-color, var(--color-primary-500, #5b8cff)) 6%, transparent);
		}
		.tht-sched-month-cell-top {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 4px;
		}
		.tht-sched-month-num {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 22px;
			height: 22px;
			border-radius: 50%;
			font-size: 12px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
		}
		.tht-sched-month-cell.is-today .tht-sched-month-num {
			background: var(--button-primary-bg-color, var(--color-primary-500, #5b8cff));
			color: var(--button-primary-fg-color, #ffffff);
		}
		.tht-sched-month-cell-body {
			display: flex;
			flex-direction: column;
			gap: 5px;
			min-width: 0;
		}
		.tht-sched-month-more {
			font-size: 11px;
			color: var(--text-muted);
			padding-left: 4px;
		}
		.tht-sched-month-item {
			display: flex;
			align-items: center;
			gap: 6px;
			width: 100%;
			min-width: 0;
			min-height: 28px;
			padding: 3px 8px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid color-mix(in srgb, var(--hab-fg, var(--divider-color)) 32%, transparent);
			background: color-mix(in srgb, var(--hab-bg, var(--cards-bg)) 34%, var(--cards-bg, transparent));
			color: var(--text-default);
			font-family: inherit;
			font-size: 12.5px;
			text-align: left;
			box-sizing: border-box;
			transition: border-color 110ms ease;
		}
		.tht-sched-month-item.is-clickable {
			cursor: pointer;
		}
		.tht-sched-month-item.is-clickable:hover {
			border-color: color-mix(in srgb, var(--hab-fg, var(--divider-color)) 72%, transparent);
		}
		.tht-sched-month-item.is-done {
			opacity: 0.65;
		}
		.tht-sched-month-item.is-done .tht-sched-month-item-lbl {
			text-decoration: line-through;
			color: var(--text-muted);
		}
		.tht-sched-month-item-ic {
			color: var(--hab-fg, var(--text-muted));
			display: inline-flex;
			align-items: center;
			flex-shrink: 0;
			font-size: 13px;
		}
		.tht-sched-month-time {
			padding: 1px 5px;
			font-size: 11px;
			flex-shrink: 0;
		}
		.tht-sched-month-item-lbl {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			flex: 1 1 auto;
			min-width: 0;
		}
		.tht-sched-month-val {
			display: inline-flex;
			align-items: center;
			justify-content: flex-end;
			gap: 3px;
			flex-wrap: wrap;
			min-width: 0;
			margin-left: auto;
		}
		.tht-sched-month-item-ic + .tht-sched-month-val {
			flex: 1 1 auto;
			justify-content: flex-start;
			margin-left: 0;
		}
		.tht-sched-month-item-ic + .tht-sched-month-val + .tht-sched-month-time,
		.tht-sched-month-item-ic + .tht-sched-month-val + .tht-sched-month-done-badge + .tht-sched-month-time {
			margin-left: auto;
		}
		.tht-sched-month-pill {
			font-size: 11px;
			padding: 1px 6px;
			line-height: 1.3;
		}
		.tht-sched-month-numval {
			font-size: 11.5px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			color: var(--hab-fg, var(--text-default));
			white-space: nowrap;
		}
		.tht-month-task-check.tui-check {
			width: 14px;
			height: 14px;
			margin-top: 2px;
			flex-shrink: 0;
			border-color: var(--hab-fg, var(--color-primary-500));
		}
		.tht-sched-event.is-done .tht-sched-event-title > span {
			text-decoration: line-through;
			opacity: 0.72;
		}
		.tht-sched-month-more {
			display: inline-flex;
			align-items: center;
			justify-content: flex-start;
			width: 100%;
			height: 28px;
			min-height: 28px;
			padding: 3px 8px;
			box-sizing: border-box;
			border: 1px dashed var(--thin-divider-color, var(--divider-color));
			border-radius: var(--radius-normal, 6px);
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 12.5px;
			font-weight: 500;
			cursor: pointer;
			transition: color 80ms ease, background-color 80ms ease, border-color 80ms ease;
		}
		.tht-sched-month-more:hover {
			color: var(--text-default);
			background: color-mix(in srgb, var(--text-default) 6%, transparent);
			border-color: var(--divider-color, var(--cards-border-color));
		}
		.tht-month-more-popover {
			display: flex;
			flex-direction: column;
			gap: 8px;
			padding: 10px;
			max-height: 340px;
		}
		.tht-month-more-head {
			font-size: 12.5px;
			font-weight: 600;
			color: var(--text-default);
			padding: 0 2px;
		}
		.tht-month-more-list {
			display: flex;
			flex-direction: column;
			gap: 4px;
			overflow-y: auto;
			padding-right: 2px;
		}
		.tht-sched-block.is-compact {
			left: 3px;
			right: 3px;
		}
		.tht-sched-block-head {
			display: flex;
			align-items: center;
			justify-content: flex-start;
			gap: 8px;
			min-width: 0;
		}
		.tht-sched-block-title {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			font-size: 13px;
			font-weight: 500;
			color: var(--text-default);
			min-width: 0;
			max-width: 100%;
		}
		.tht-sched-block-title > i {
			color: var(--hab-fg, var(--color-primary-500));
			flex-shrink: 0;
		}
		.tht-sched-block-title > span:last-child {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.tht-sched-task-slot.is-done {
			opacity: 0.65;
		}
		.tht-sched-task-slot.is-done .tht-sched-event-title > span {
			text-decoration: line-through;
			color: var(--text-muted);
		}
		.tht-sched-event:focus-visible,
		.tht-sched-time-edit:focus-visible,
		.tht-sched-week-dayhead:focus-visible,
		.tht-sched-month-cell:focus-visible {
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 2px;
		}
		.tht-sched-block-time {
			font-size: 11px;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
			flex-shrink: 0;
		}
		.tht-sched-week-board {
			display: flex;
			flex-direction: column;
			overflow-x: auto;
		}
		.tht-sched-week-head,
		.tht-sched-week-anyrow,
		.tht-sched-week-body {
			display: grid;
			grid-template-columns: 52px repeat(var(--tht-wk-cols, 7), minmax(160px, 1fr));
		}
		.tht-sched-week-head {
			position: sticky;
			top: 0;
			z-index: 6;
			background: var(--panel-bg-color, var(--bg-color, transparent));
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
			padding-bottom: 6px;
			margin-bottom: 0;
		}
		.tht-sched-week-anyrow {
			padding: 6px 0;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-sched-week-anyrow.is-last-strip {
			margin-bottom: 8px;
		}
		.tht-sched-week-corner {
			font-size: 11px;
			font-weight: 600;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--text-muted);
			display: flex;
			align-items: flex-start;
			justify-content: flex-end;
			padding: 8px 8px 0 0;
		}
		.tht-sched-week-anycell {
			padding: 2px 8px;
			border-left: 1px solid var(--thin-divider-color, var(--divider-color));
			display: flex;
			flex-direction: column;
			gap: 6px;
			min-width: 0;
		}
		.tht-sched-week-dayhead {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			gap: 6px;
			padding: 5px 6px;
			border: none;
			border-left: 1px solid var(--thin-divider-color, var(--divider-color));
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 11.5px;
			font-weight: 600;
			letter-spacing: 0.04em;
		}
		.tht-sched-week-daynum {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 20px;
			height: 20px;
			border-radius: 50%;
			font-variant-numeric: tabular-nums;
		}
		.tht-sched-week-dayhead.is-today {
			color: var(--button-primary-bg-color, var(--color-primary-500, #5b8cff));
		}
		.tht-sched-week-dayhead.is-today .tht-sched-week-daynum {
			background: var(--button-primary-bg-color, var(--color-primary-500, #5b8cff));
			color: var(--button-primary-fg-color, #ffffff);
		}

		.tht-sched-mobile-bar {
			display: none;
		}
		.tht-sched-multiday-bar {
			display: flex;
			align-items: center;
			justify-content: flex-start;
			margin-bottom: 10px;
		}
		.tht-sched-multiday-tabs {
			display: inline-flex;
		}
		@media (max-width: 760px) {
			.tht-sched {
				padding: 10px 6px 24px;
			}
			.tht-sched-anytime-list .tht-card-content {
				height: auto;
				min-height: 44px;
				padding: 7px 10px;
			}
			.tht-sched-anytime-list .tht-habit-pill {
				font-size: 13.5px;
				padding: 3px 8px;
			}
			.tht-sched-day-rail .tht-memory-textarea {
				font-size: 14px;
				line-height: 1.45;
				min-height: 84px;
				padding: 10px 12px;
			}
			.tht-sched-topbar {
				flex-wrap: nowrap;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				padding: 6px 0 12px;
				margin-bottom: 14px;
			}
			.tht-sched-top-left {
				min-width: 0;
				flex: 1 1 auto;
			}
			.tht-sched-top-right {
				flex-wrap: nowrap;
				flex-shrink: 0;
				gap: 6px;
			}
			.tht-sched-heading {
				font-size: 16px;
				gap: 4px;
				min-width: 0;
				max-width: 100%;
			}
			.tht-sched-heading-main {
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
			}
			.tht-sched-heading-year {
				display: none;
			}
			.tht-sched-view-seg,
			.tht-sched-zoom-desktop {
				display: none;
			}
			.tht-sched-util-right {
				gap: 4px;
			}
			.tht-sched-zoom {
				height: 36px;
				box-sizing: border-box;
				padding: 2px;
				gap: 2px;
			}
			.tht-sched-zoom-btn {
				width: 32px;
				height: 32px;
			}
			.tht-sched-zoom-btn svg {
				width: 14px;
				height: 14px;
			}
			.tht-sched-zoom-lbl {
				min-width: 24px;
				font-size: 12px;
			}
			.tht-sched-rail-toggle {
				min-height: 32px;
				font-size: 12px;
			}
			.tht-sched-rail-head .tht-extra-btn {
				min-height: 32px;
				padding: 4px 10px;
				font-size: 13px;
			}
			.tht-sched-allday {
				padding: 8px 6px;
			}
			.tht-sched-allday-items .tht-sched-event {
				max-width: 100%;
				height: 36px;
			}
			.tht-sched-day-shell {
				grid-template-columns: 1fr;
				gap: 24px;
			}
			.tht-sched-day-rail {
				gap: 18px;
			}
			.tht-sched-day-main {
				padding-top: 6px;
			}
			.tht-sched-lane-heads {
				display: none;
			}
			.tht-sched-day-grid,
			.tht-sched-day-grid.has-periods {
				grid-template-columns: 44px minmax(0, 1fr);
			}
			.tht-sched-hour-lbl {
				padding-right: 6px;
				font-size: 10.5px;
			}
			.tht-sched-mobile-bar {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				margin-bottom: 18px;
			}
			.tht-sched-mobile-lbl {
				font-size: 11px;
				font-weight: 600;
				letter-spacing: 0.04em;
				text-transform: uppercase;
				color: var(--text-muted);
			}
			.tht-sched-mobile-tabs {
				display: flex;
				flex: 1 1 auto;
				min-width: 0;
			}
			.tht-sched-mobile-tabs .tht-rep-seg-btn {
				flex: 1;
				min-height: 36px;
				font-size: 13.5px;
			}
			.tht-sched-day-grid.has-periods[data-mobile-lane="schedule"] .tht-sched-periods-col {
				display: none;
			}
			.tht-sched-day-grid.has-periods[data-mobile-lane="activities"] .tht-sched-day-col:not(.tht-sched-periods-col) {
				display: none;
			}
			.tht-sched-day-grid.has-periods[data-mobile-lane="activities"] .tht-sched-periods-col {
				display: block;
			}
			.tht-sched-block {
				left: 4px;
				right: 4px;
				padding: 6px 9px;
				gap: 4px;
				min-height: 44px;
			}
			.tht-sched-block.is-habit-slot,
			.tht-sched-block.is-habit-slot.is-short-period {
				padding: 8px 10px;
				min-height: 44px;
				justify-content: flex-start;
			}
			.tht-sched-block,
			.tht-sched-block.is-short-period {
				flex-direction: column;
				align-items: stretch;
				justify-content: flex-start;
				gap: 6px;
				padding: 8px 10px;
			}
			.tht-sched-block .tht-sched-block-head,
			.tht-sched-habit-card .tht-sched-block-head {
				flex: 0 0 auto;
				flex-direction: column;
				align-items: flex-start;
				gap: 4px;
				width: 100%;
				min-width: 0;
				overflow: visible;
			}
			.tht-sched-block .tht-sched-block-title,
			.tht-sched-block .tht-habit-pill,
			.tht-sched-block .tht-sched-event-title {
				max-width: 100%;
				width: 100%;
			}
			.tht-sched-habit-card {
				flex-direction: column;
				align-items: stretch;
				justify-content: flex-start;
				gap: 6px;
				flex: 1 1 auto;
				overflow: visible;
			}
			.tht-sched-habit-card .tht-sched-habit-ctrl {
				flex: 0 0 auto;
				width: 100%;
				justify-content: flex-end;
				margin-left: 0;
				gap: 8px;
				overflow: visible;
			}
			.tht-sched-habit-card .tht-card-action-btn {
				width: 20px;
				height: 20px;
			}
			.tht-sched-block.is-mobile-stacked {
				height: auto !important;
				min-height: 76px;
			}
			.tht-sched-block .tht-time-chip {
				display: inline-flex !important;
			}
			.tht-sched-time-edit {
				min-height: 26px;
				padding: 0 8px;
				font-size: 12px;
			}
			.tht-sched-block .tht-num-step {
				width: 30px;
				height: 30px;
			}
			.tht-sched-block .tht-text-input {
				width: 100%;
				height: 32px;
				font-size: 16px;
			}
			.tht-sched-block .tht-select-trigger,
			.tht-sched-block .tht-sched-act-trigger {
				width: 100%;
				max-width: 100%;
				min-height: 32px;
				padding: 3px 8px;
				margin-left: 0;
				justify-content: space-between;
			}
			.tht-sched-week-head,
			.tht-sched-week-anyrow,
			.tht-sched-week-body {
				grid-template-columns: 44px repeat(var(--tht-wk-cols, 7), minmax(112px, 1fr));
			}
			.tht-sched-week-corner {
				padding-right: 6px;
				font-size: 10px;
			}
			.tht-sched-month-dow {
				padding: 4px 2px;
				font-size: 10px;
			}
			.tht-sched-month-cell {
				min-height: 68px;
				padding: 4px;
			}
			.tht-day-foot .tui-btn-has-icon .tui-btn-lbl,
			.tht-sched-util-right .tui-btn-has-icon .tui-btn-lbl {
				display: none;
			}
			.tht-day-foot .tui-btn-has-icon,
			.tht-sched-util-right .tui-btn-has-icon {
				width: 36px;
				min-width: 36px;
				height: 36px;
				padding: 0;
				justify-content: center;
			}
			.tht-sched-util-right .tui-btn-has-icon .ti {
				font-size: 16px;
			}
			.tui-native-row:has(.tht-habit-row-tail) {
				flex-wrap: wrap;
				row-gap: 6px;
				align-items: center;
			}
			.tui-native-row:has(.tht-habit-row-tail) .tht-list-item-main {
				flex: 1 1 calc(100% - 40px);
				min-width: 0;
			}
			.tui-native-row:has(.tht-habit-row-tail) .tht-habit-row-tail {
				width: 100%;
				justify-content: space-between;
				padding-left: 40px;
				box-sizing: border-box;
				gap: 8px;
			}
			.tui-native-row:has(.tht-habit-row-tail) .tht-habit-row-meta {
				flex-wrap: wrap;
				opacity: 1 !important;
				pointer-events: auto !important;
			}
			.tui-native-row:has(.tht-habit-row-tail) .tht-habit-row-actions {
				position: static;
				transform: none;
				opacity: 1;
				pointer-events: auto;
			}
		}

		.tht-weekly-pill {
			display: inline-flex;
			align-items: center;
			height: 20px;
			padding: 0 7px;
			border-radius: 999px;
			font-size: 11px;
			font-weight: 500;
			color: var(--text-muted);
			background: color-mix(in srgb, var(--text-default) 6%, transparent);
			white-space: nowrap;
			flex-shrink: 0;
		}
		.tht-weekly-pill.is-met {
			color: var(--hab-fg, var(--color-primary-500));
			background: color-mix(in srgb, var(--hab-fg, var(--color-primary-500)) 14%, transparent);
		}
		.tht-card.is-skipped {
			opacity: 0.72;
		}
		.tht-skip-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 24px;
			height: 24px;
			padding: 0;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-muted);
			font-size: 14px;
			cursor: pointer;
			opacity: 0;
			transition: opacity 90ms ease, background-color 80ms ease, color 80ms ease;
		}
		.tht-card:hover .tht-skip-btn,
		.tht-card:focus-within .tht-skip-btn,
		.tht-skip-btn:focus-visible {
			opacity: 1;
		}
		.tht-skip-btn:hover {
			color: var(--text-default);
			background: color-mix(in srgb, var(--text-default) 8%, transparent);
		}
		@media (pointer: coarse) {
			.tht-skip-btn {
				opacity: 0.85;
				width: 28px;
				height: 28px;
			}
		}
		.tht-undo-skip-btn {
			height: 24px;
			padding: 0 9px;
			border-radius: var(--radius-normal, 5px);
			border: 1px solid var(--divider-color, var(--cards-border-color));
			background: transparent;
			color: var(--text-default);
			font-family: inherit;
			font-size: 12px;
			font-weight: 500;
			cursor: pointer;
		}
		.tht-undo-skip-btn:hover {
			background: color-mix(in srgb, var(--text-default) 8%, transparent);
		}
		.tht-today-btn {
			height: 26px !important;
			min-height: 26px !important;
			padding: 0 9px !important;
			font-size: 12px !important;
		}
		.tht-month-search-box {
			position: relative;
			display: inline-flex;
			align-items: center;
		}
		.tht-month-search-box .tht-sched-month-search-in {
			padding-right: 26px;
		}
		.tht-month-search-clear {
			position: absolute;
			right: 5px;
			width: 20px;
			height: 20px;
			border: none;
			border-radius: 999px;
			background: transparent;
			color: var(--text-muted);
			font-size: 14px;
			line-height: 1;
			cursor: pointer;
			display: inline-flex;
			align-items: center;
			justify-content: center;
		}
		.tht-month-search-clear:hover {
			color: var(--text-default);
			background: color-mix(in srgb, var(--text-default) 10%, transparent);
		}
		.tht-month-search-pin {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 28px;
			height: 28px;
			padding: 0;
			border: 1px solid var(--divider-color, var(--cards-border-color));
			border-radius: var(--radius-normal, 5px);
			background: var(--cards-bg, transparent);
			color: var(--text-muted);
			cursor: pointer;
			flex-shrink: 0;
			transition: color 80ms ease, background-color 80ms ease, border-color 80ms ease;
		}
		.tht-month-search-pin svg {
			width: 14px;
			height: 14px;
		}
		.tht-month-search-pin:hover {
			color: var(--text-default);
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 8%, transparent));
		}
		.tht-month-pinned-list {
			display: inline-flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 5px;
		}
		.tht-month-filter-chip {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			height: 26px;
			padding: 0 6px 0 8px;
			border-radius: 999px;
			border: 1px solid color-mix(in srgb, var(--color-primary-500, #3b82f6) 40%, transparent);
			background: color-mix(in srgb, var(--color-primary-500, #3b82f6) 14%, transparent);
			color: var(--text-default);
			font-size: 12px;
			font-weight: 500;
			white-space: nowrap;
		}
		.tht-month-filter-chip svg {
			width: 12px;
			height: 12px;
			color: var(--color-primary-500, #3b82f6);
			flex-shrink: 0;
		}
		.tht-month-filter-chip-rm {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 16px;
			height: 16px;
			padding: 0;
			border: none;
			border-radius: 999px;
			background: transparent;
			color: var(--text-muted);
			font-size: 13px;
			line-height: 1;
			cursor: pointer;
		}
		.tht-month-filter-chip-rm:hover {
			color: var(--text-default);
			background: color-mix(in srgb, var(--text-default) 12%, transparent);
		}
		.tht-toast {
			position: fixed;
			left: 50%;
			bottom: 20px;
			transform: translateX(-50%);
			z-index: 2147483640;
			display: inline-flex;
			align-items: center;
			gap: 6px;
			padding: 7px 14px;
			border-radius: 999px;
			background: var(--cmdpal-bg-color, var(--panel-bg-color));
			color: var(--text-default);
			border: 1px solid var(--divider-color, var(--cards-border-color));
			box-shadow: var(--popover-shadow, 0 8px 24px rgba(0, 0, 0, 0.25));
			font-size: 12.5px;
			font-weight: 500;
			pointer-events: none;
			transition: opacity 160ms ease, transform 160ms ease;
		}
		.tht-toast.is-leaving {
			opacity: 0;
			transform: translateX(-50%) translateY(6px);
		}

		@media (prefers-reduced-motion: reduce) {
			.tht-caret,
			.tht-header-actions,
			.tht-icon-btn,
			.tht-group-ring-bar,
			.tht-card,
			.tht-card-fill,
			.tht-card-reset-btn,
			.tht-card-action-btn,
			.tht-card-ring-btn,
			.tht-ring-bar,
			.tht-day-pill,
			.tht-row,
			.tht-check,
			.tht-check svg,
			.tht-num-input,
			.tht-num-step,
			.tht-select-trigger,
			.tht-pill-remove,
			.tht-text-input,
			.tht-habit-row-meta,
			.tht-rep-seg-btn,
			.tht-rep-week-cell,
			.tht-rep-progress-fill,
			.tht-extra-btn,
			.tht-off-habit-chip,
			.tht-filter-chip,
			.tht-sched-block,
			.tht-sched-event,
			.tht-sched-week-dayhead,
			.tht-sched-month-cell {
				transition: none !important;
			}
		}
	`;
}
