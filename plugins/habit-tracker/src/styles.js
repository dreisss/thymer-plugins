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
		}

		.tht-header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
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
		}

		.tht-group-toggle {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			align-self: flex-start;
			padding: 3px 4px;
			margin-left: -4px;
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
		}

		.tht-group-toggle:hover {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.1));
		}

		.tht-group-icon {
			font-size: 1em;
			line-height: 1;
		}

		.tht-group-rows {
			display: flex;
			flex-direction: column;
			padding-left: 16px;
		}

		.tht-group.is-collapsed .tht-group-rows {
			display: none;
		}

		/* ====== Habit Row (2-column layout inspired by reference) ====== */
		.tht-row {
			display: grid;
			grid-template-columns: minmax(140px, 230px) minmax(0, 1fr);
			align-items: center;
			gap: 12px;
			min-height: 28px;
			padding: 2px 6px;
			margin: 0 -6px;
			border-radius: var(--radius-normal, 5px);
			font-size: 0.9em;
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
			flex-shrink: 0;
			font-size: 1em;
			line-height: 1;
			width: 18px;
			text-align: center;
		}

		.tht-habit-name {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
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

		/* ====== Type 1: Checkbox (exact match to Thymer's .line-check-div) ====== */
		.tht-check {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 14px;
			height: 14px;
			padding: 0;
			box-sizing: border-box;
			border-radius: 2px;
			border: 2px solid var(--ed-check-div-border, var(--color-primary-500, rgba(128, 128, 128, 0.6)));
			background: transparent;
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, #ffffff));
			cursor: pointer;
			transition: background-color 110ms ease, border-color 110ms ease, box-shadow 110ms ease;
		}

		.tht-check:hover {
			border-color: var(--ed-check-div-hover-border, var(--color-primary-400, var(--text-default, currentColor)));
			background: color-mix(in srgb, var(--ed-check-div-border, var(--color-primary-500)) 14%, transparent);
		}

		.tht-check.is-checked {
			background: var(--ed-check-done-bg, var(--color-primary-500, #5b8cff));
			border-color: var(--ed-check-done-bg, var(--color-primary-500, #5b8cff));
		}

		.tht-check svg {
			width: 9px;
			height: 9px;
			opacity: 0;
			transform: scale(0.7);
			transition: opacity 100ms ease, transform 100ms ease;
		}

		.tht-check.is-checked svg {
			opacity: 1;
			transform: scale(1);
		}

		/* ====== Type 2: Number (matches Thymer's native inline input) ====== */
		.tht-num-wrap {
			display: inline-flex;
			align-items: center;
			gap: 2px;
		}

		.tht-num-input {
			width: 58px;
			height: 24px;
			padding: 0 6px;
			border: 1px solid transparent;
			border-radius: var(--radius-normal, 3px);
			background: transparent;
			color: var(--input-fg-color, var(--text-default, inherit));
			font-family: inherit;
			font-size: inherit;
			font-variant-numeric: tabular-nums;
			outline: none;
			transition: background-color 90ms ease, border-color 90ms ease, box-shadow 90ms ease;
			-moz-appearance: textfield;
		}

		.tht-num-input::-webkit-inner-spin-button,
		.tht-num-input::-webkit-outer-spin-button {
			-webkit-appearance: none;
			margin: 0;
		}

		.tht-num-input:hover {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, rgba(128, 128, 128, 0.1)));
			border-color: var(--divider-color, rgba(128, 128, 128, 0.2));
		}

		.tht-num-input:focus {
			background: var(--input-bg-color, var(--panel-bg-color));
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
			box-shadow: var(--input-border-shadow, none);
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
			color: var(--text-muted, currentColor);
			opacity: 0.6;
		}

		.tht-pill {
			display: inline-flex;
			align-items: center;
			gap: 4px;
			padding: 1px 6px;
			border-radius: var(--radius-normal, 3px);
			font-size: 0.88em;
			line-height: 1.35;
			font-weight: 500;
			white-space: nowrap;
			color: var(--text-default, currentColor);
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.16));
			box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 20%, transparent);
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

		/* ====== Select / Multiselect Floating Popover (matches Thymer's native cmdpal/choice menu) ====== */
		.tht-dropdown {
			position: fixed;
			z-index: 9999;
			min-width: 204px;
			max-width: 280px;
			padding: 5px;
			border-radius: var(--radius-normal, 5px);
			background: var(--cmdpal-bg-color, var(--cards-bg, var(--panel-bg-color, #1e1e22)));
			border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.22));
			box-shadow: var(--color-extra-shadow-cards, 0 12px 32px color-mix(in srgb, #000 38%, transparent));
			color: var(--text-default, inherit);
			font-family: var(--font-sans, inherit);
			font-size: 13px;
			box-sizing: border-box;
		}

		.tht-dropdown-list {
			display: flex;
			flex-direction: column;
			gap: 2px;
			max-height: 220px;
			overflow-y: auto;
		}

		.tht-dropdown-item {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			width: 100%;
			padding: 5px 7px;
			border: none;
			border-radius: var(--radius-normal, 3px);
			background: transparent;
			color: inherit;
			font: inherit;
			cursor: pointer;
			text-align: left;
		}

		.tht-dropdown-item:hover {
			background: var(--cmdpal-hover-bg-color, var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14)));
			color: var(--cmdpal-hover-fg-color, var(--text-default, inherit));
		}

		.tht-dropdown-item.is-selected,
		.tht-dropdown-item.is-selected:hover {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-600, var(--color-primary-500)));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
		}

		.tht-dropdown-item.is-selected .tht-pill {
			color: var(--cmdpal-selected-fg-color, #ffffff);
			background: color-mix(in srgb, var(--cmdpal-selected-fg-color, #ffffff) 16%, transparent);
			box-shadow: none;
		}

		.tht-dropdown-check {
			font-size: 12px;
			font-weight: 600;
			color: var(--cmdpal-selected-fg-color, var(--ed-check-done-fg, #ffffff));
			opacity: 0;
		}

		.tht-dropdown-item.is-selected .tht-dropdown-check {
			opacity: 1;
		}

		.tht-dropdown-add {
			display: flex;
			gap: 4px;
			margin-top: 5px;
			padding-top: 5px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color, rgba(128, 128, 128, 0.18)));
		}

		.tht-dropdown-input {
			flex: 1;
			min-width: 0;
			height: 26px;
			padding: 0 7px;
			border-radius: var(--radius-normal, 3px);
			background: var(--input-bg-color, var(--panel-bg-color));
			border: var(--input-border, 1px solid var(--divider-color, rgba(128, 128, 128, 0.22)));
			color: var(--input-fg-color, var(--text-default, inherit));
			font: inherit;
			font-size: 12.5px;
			outline: none;
		}

		.tht-dropdown-input:focus {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
			box-shadow: var(--input-border-shadow, none);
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

		.tht-type-chip {
			font-size: 11px;
			padding: 1px 6px;
			border-radius: 999px;
			color: var(--text-muted, currentColor);
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
		}

		.tht-list-actions {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}

		@media (max-width: 560px) {
			.tht-row {
				grid-template-columns: minmax(110px, 1fr) minmax(0, 1.2fr);
				gap: 8px;
			}
		}
	`;
}
