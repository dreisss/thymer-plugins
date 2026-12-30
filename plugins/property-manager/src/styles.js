/**
 * Plugin-specific CSS for Property Sync (strictly theme-native Thymer CSS variables).
 * All modal shell, scrollbar, button, select, picker, input, and sortable list styles
 * come from shared/thymer-ui.
 */

export const GLOBAL_PROPS_STYLE_ID = 'tgp-plugin-styles';

export function buildGlobalPropertiesCSS() {
	return `
		/* ====== Section Layout ====== */
		.tgp-section {
			margin-bottom: 20px;
		}
		.tgp-section-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			margin-bottom: 8px;
		}
		.tgp-section-title {
			font-size: 11.5px;
			font-weight: 600;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--text-muted);
		}
		.tgp-section-actions {
			display: flex;
			align-items: center;
			gap: 4px;
		}

		/* ====== Property Header Bar ====== */
		.tgp-prop-bar {
			display: flex;
			align-items: center;
			gap: 8px;
			flex-wrap: wrap;
			margin-bottom: 14px;
		}
		.tgp-prop-name {
			flex: 1 1 200px;
			min-width: 150px;
			font-size: 14px;
			font-weight: 600;
		}

		/* ====== Inline Sync Banner & Diff Preview ====== */
		.tgp-sync-box {
			border-radius: var(--radius-normal, 6px);
			background: var(--cards-bg, var(--panel-bg-color));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			margin-bottom: 18px;
			overflow: hidden;
		}
		.tgp-sync-bar {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 12px;
			padding: 10px 12px;
			flex-wrap: wrap;
		}
		.tgp-diff-list {
			display: flex;
			flex-direction: column;
			gap: 4px;
			padding: 8px 12px 10px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
			background: color-mix(in srgb, var(--panel-bg-color, transparent) 55%, transparent);
		}
		.tgp-diff-item {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			font-size: 12px;
		}
		.tgp-diff-col {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			color: var(--text-default);
			font-weight: 500;
			min-width: 0;
		}
		.tgp-diff-col > i {
			color: var(--text-muted);
			font-size: 13px;
		}
		.tgp-diff-desc {
			color: var(--text-muted);
			text-align: right;
		}
		.tgp-pull-controls {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			flex-shrink: 0;
		}
		.tgp-inline-bar {
			display: flex;
			align-items: center;
			gap: 8px;
			flex-wrap: wrap;
		}
		.tgp-inline-sep {
			color: var(--text-muted);
			font-weight: 400;
		}

		/* ====== Templates ====== */
		.tgp-tpl-card {
			border-radius: var(--radius-normal, 6px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--cards-bg, var(--panel-bg-color));
			overflow: hidden;
		}
		.tgp-tpl-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 12px;
			padding: 10px 12px 8px;
			background: transparent;
		}
		.tgp-tpl-meta {
			flex: 1;
			gap: 2px;
		}
		.tgp-tpl-name-input {
			font-weight: 600;
			font-size: 13.5px;
			height: 26px;
			padding: 0 6px;
			margin-left: -7px;
			width: calc(100% + 7px);
		}
		.tgp-tpl-sub {
			padding-left: 0;
			line-height: 1.25;
		}
		.tgp-tpl-fields {
			display: flex;
			flex-wrap: wrap;
			gap: 6px;
			padding: 8px 12px 11px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tgp-tpl-pill {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			height: 24px;
			padding: 0 8px;
			border-radius: 999px;
			font-size: 12px;
			line-height: 1;
			box-sizing: border-box;
			background: var(--panel-bg-color, rgba(128, 128, 128, 0.12));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			color: var(--text-default);
		}
		.tgp-tpl-pill > i {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			font-size: 13px;
			line-height: 1;
			color: var(--text-muted);
		}
		.tgp-tpl-pill-rm {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			border: none;
			background: transparent;
			color: var(--text-muted);
			cursor: pointer;
			width: 14px;
			height: 14px;
			padding: 0;
			margin-left: 1px;
			font-size: 14px;
			line-height: 1;
		}
		.tgp-tpl-pill-rm:hover {
			color: var(--text-default);
		}
		.tgp-tpl-apply {
			padding: 10px 12px 12px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
			background: color-mix(in srgb, var(--panel-bg-color, transparent) 55%, transparent);
		}
		.tgp-tpl-picker-grid {
			max-height: 220px;
			overflow-y: auto;
			padding-right: 4px;
		}

		/* ====== Rearrange ====== */
		.tgp-rearrange-row {
			padding: 6px 8px;
		}
		.tgp-rearrange-icon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 20px;
			color: var(--text-muted);
			font-size: 15px;
			flex-shrink: 0;
		}
		.tgp-rearrange-label {
			flex: 1;
			font-size: 13.5px;
			color: var(--text-default);
		}
		.tgp-sync-info {
			display: flex;
			align-items: center;
			gap: 8px;
			font-size: 13px;
			color: var(--text-default);
		}
		.tgp-sync-info i {
			font-size: 15px;
		}
		.tgp-sync-info.is-synced i {
			color: var(--enum-green-fg, #30a46c);
		}
		.tgp-sync-info.is-pending i {
			color: var(--enum-orange-fg, #f76b15);
		}
		.tgp-sync-info.is-empty i {
			color: var(--text-muted);
		}

		/* ====== Collections Picker Grid ====== */
		.tgp-col-grid {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(235px, 1fr));
			gap: 6px;
		}
		.tgp-col-chip {
			display: flex;
			align-items: center;
			gap: 8px;
			padding: 7px 10px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--cards-bg, transparent);
			color: var(--text-default);
			cursor: pointer;
			user-select: none;
			text-align: left;
			font-family: inherit;
			font-size: 13px;
			transition: background-color 100ms ease, border-color 100ms ease;
		}
		.tgp-col-chip:hover {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 6%, transparent));
		}
		.tgp-col-chip.is-linked {
			border-color: color-mix(in srgb, var(--button-primary-bg-color, var(--color-primary-500)) 60%, var(--divider-color));
			background: color-mix(in srgb, var(--button-primary-bg-color, var(--color-primary-500)) 10%, var(--cards-bg, transparent));
		}
		.tgp-col-chip.is-linked:hover {
			background: color-mix(in srgb, var(--button-primary-bg-color, var(--color-primary-500)) 15%, var(--cards-bg, transparent));
		}
		.tgp-col-check {
			width: 15px;
			height: 15px;
			border-radius: 2px;
			border: 2px solid var(--text-muted);
			display: inline-flex;
			align-items: center;
			justify-content: center;
			flex-shrink: 0;
			font-size: 11px;
			color: var(--button-primary-fg-color, var(--button-primary-text-color, #fff));
			background: transparent;
			box-sizing: border-box;
		}
		.tgp-col-chip.is-linked .tgp-col-check {
			border-color: var(--button-primary-bg-color, var(--color-primary-500));
			background: var(--button-primary-bg-color, var(--color-primary-500));
		}
		.tgp-col-main {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			min-width: 0;
			flex: 1;
		}
		.tgp-col-main > i {
			color: var(--text-muted);
			font-size: 14px;
			flex-shrink: 0;
		}
		.tgp-col-name {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		/* ====== Status Pills ====== */
		.tgp-pill {
			display: inline-flex;
			align-items: center;
			gap: 4px;
			padding: 2px 7px;
			border-radius: 999px;
			font-size: 11px;
			font-weight: 500;
			white-space: nowrap;
			flex-shrink: 0;
			background: var(--cards-bg, color-mix(in srgb, var(--text-default) 8%, transparent));
			color: var(--text-muted);
		}
		.tgp-pill.is-synced {
			background: var(--enum-green-bg, color-mix(in srgb, var(--enum-green-fg, #30a46c) 18%, transparent));
			color: var(--enum-green-fg, #30a46c);
		}
		.tgp-pill.is-drift {
			background: var(--enum-orange-bg, color-mix(in srgb, var(--enum-orange-fg, #f76b15) 18%, transparent));
			color: var(--enum-orange-fg, #f76b15);
		}
		.tgp-pill.is-add {
			background: var(--enum-blue-bg, color-mix(in srgb, var(--enum-blue-fg, #0090ff) 18%, transparent));
			color: var(--enum-blue-fg, #0090ff);
		}

		/* ====== Add Choice Row ====== */
		.tgp-add-row {
			margin-top: 8px;
			padding-left: 0;
			padding-right: 0;
		}
		.tgp-add-row .tui-input {
			flex: 1;
		}

		/* ====== Discover List & Quick Filters ====== */
		.tgp-filter-bar {
			display: flex;
			align-items: center;
			gap: 8px;
			flex-wrap: wrap;
			margin-bottom: 8px;
		}
		.tgp-filter-search {
			flex: 1 1 200px;
			min-width: 160px;
		}
		.tgp-filter-meta {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			margin-bottom: 10px;
			min-height: 26px;
		}
		.tgp-filter-count {
			font-size: 12px;
			color: var(--text-muted);
		}
		.tgp-discover-list {
			display: flex;
			flex-direction: column;
			gap: 6px;
		}
		.tgp-discover-row {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 12px;
			padding: 9px 12px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--cards-bg, var(--panel-bg-color));
		}
		.tgp-discover-left {
			display: flex;
			align-items: center;
			gap: 10px;
			min-width: 0;
			flex: 1;
		}
		.tgp-discover-icon {
			width: 28px;
			height: 28px;
			border-radius: var(--radius-normal, 6px);
			background: var(--panel-bg-color, rgba(128, 128, 128, 0.12));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			display: inline-flex;
			align-items: center;
			justify-content: center;
			color: var(--text-default);
			font-size: 15px;
			flex-shrink: 0;
		}
		.tgp-discover-meta {
			display: flex;
			flex-direction: column;
			min-width: 0;
		}
		.tgp-discover-title {
			display: flex;
			align-items: center;
			gap: 6px;
			font-size: 13.5px;
			font-weight: 600;
			color: var(--text-default);
		}
		.tgp-discover-sub {
			font-size: 12px;
			color: var(--text-muted);
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.tgp-discover-right {
			display: flex;
			align-items: center;
			gap: 8px;
			flex-shrink: 0;
		}

		/* ====== Archived Sub-list ====== */
		.tgp-archived-box {
			margin-top: 14px;
			padding-top: 12px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tgp-muted-row {
			opacity: 0.72;
		}
		.tgp-form-grid {
			display: flex;
			flex-direction: column;
			gap: 12px;
		}
		.tgp-field-row {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 12px;
		}
		.tgp-field-label {
			font-size: 13px;
			color: var(--text-default);
			font-weight: 500;
		}
		.tgp-field-hint {
			font-size: 12px;
			color: var(--text-muted);
		}
		.tgp-default-input {
			width: 180px;
			max-width: 100%;
		}
		.tgp-col-chip:focus-visible,
		.tgp-tpl-pill-rm:focus-visible {
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 2px;
		}

		/* ====== Mobile Responsive (<= 640px) ====== */
		@media (max-width: 640px) {
			.tgp-section-head,
			.tgp-field-row,
			.tgp-discover-row,
			.tgp-tpl-head,
			.tgp-diff-item {
				flex-wrap: wrap;
			}
			.tgp-field-row {
				align-items: flex-start;
				gap: 8px;
			}
			.tgp-pull-controls {
				width: 100%;
				flex-wrap: wrap;
			}
			.tgp-default-input {
				width: 100%;
			}
			.tgp-discover-left {
				flex: 1 1 100%;
			}
			.tgp-discover-right {
				margin-left: auto;
				flex-wrap: wrap;
			}
			.tgp-col-grid {
				grid-template-columns: 1fr;
			}
			.tgp-prop-name {
				flex: 1 1 100%;
			}
			.tgp-diff-desc {
				text-align: left;
			}
			.tgp-col-chip {
				min-height: 34px;
				padding: 5px 10px;
				font-size: 13px;
			}
		}

		@media (prefers-reduced-motion: reduce) {
			.tgp-col-chip,
			.tgp-tpl-pill-rm {
				transition: none !important;
			}
		}
	`;
}

export function ensureGlobalPropertiesStyles(ui) {
	const css = buildGlobalPropertiesCSS();
	if (typeof document !== 'undefined') {
		let el = document.getElementById(GLOBAL_PROPS_STYLE_ID);
		if (!el) {
			el = document.createElement('style');
			el.id = GLOBAL_PROPS_STYLE_ID;
			document.head.appendChild(el);
		}
		if (el.textContent !== css) el.textContent = css;
		return;
	}
	ui?.injectCSS?.(css);
}
