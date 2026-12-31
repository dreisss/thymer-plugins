/**
 * Shared Thymer-native UI CSS (2-column Settings shell, compact dialogs,
 * inputs, buttons, radio cards, list rows, code editor, mobile responsive).
 *
 * Uses exclusively Thymer's native CSS tokens so every plugin screen adapts
 * seamlessly to any active light or dark Thymer theme.
 */

const STYLE_ELEMENT_ID = 'thymer-shared-ui-styles-v1';
import { ensureThymerTooltip } from './tooltip.js';

export function buildThymerUICSS() {
	return /* css */ `
		/* ====== Shared Backdrop ====== */
		html.tui-modal-open,
		body.tui-modal-open {
			overflow: hidden !important;
		}

		.tui-backdrop {
			position: fixed;
			inset: 0;
			z-index: 10010;
			background: color-mix(in srgb, #000 54%, transparent);
			backdrop-filter: blur(2px);
			display: flex;
			align-items: center;
			justify-content: center;
			padding: 32px;
			box-sizing: border-box;
			overscroll-behavior: contain;
			user-select: none;
			-webkit-user-select: none;
			animation: tui-fade-in 95ms ease-out;
		}

		@keyframes tui-fade-in {
			from { opacity: 0; }
			to { opacity: 1; }
		}

		@keyframes tui-pop-in {
			from { opacity: 0; transform: scale(0.985) translateY(3px); }
			to { opacity: 1; transform: scale(1) translateY(0); }
		}

		/* ====== 2-Column Settings Shell (matches Thymer's native Settings window size & spacing) ====== */
		.tui-settings-shell {
			position: relative;
			width: 1120px;
			max-width: calc(100vw - 64px);
			height: 760px;
			max-height: calc(100vh - 64px);
			display: flex;
			border-radius: var(--modal-radius, 10px);
			background: var(--panel-bg-color, var(--cards-bg));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			box-shadow: 0 28px 80px color-mix(in srgb, #000 52%, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			font-weight: var(--font-weight-normal, 400);
			overflow: hidden;
			animation: tui-pop-in 125ms cubic-bezier(0.16, 1, 0.3, 1);
		}

		.tui-settings-nav {
			width: 248px;
			flex-shrink: 0;
			display: flex;
			flex-direction: column;
			background: var(--side-bg-color, var(--cards-bg));
			color: var(--side-fg-color, var(--text-default));
			border-right: 1px solid var(--sidebar-divider-color, var(--divider-color));
			padding: 20px 14px 16px;
			box-sizing: border-box;
			overflow-y: auto;
			overscroll-behavior: contain;
		}

		.tui-settings-brand {
			display: flex;
			align-items: center;
			gap: 8px;
			font-size: 16px;
			font-weight: 700;
			line-height: 1.25;
			padding: 2px 6px 14px;
			color: var(--text-default);
		}
		.tui-settings-brand .ti,
		.tui-nav-btn-main .ti {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 16px;
			height: 16px;
			font-size: 15px;
			line-height: 1;
			flex-shrink: 0;
		}

		.tui-settings-search {
			width: 100%;
			padding: 6px 9px;
			margin-bottom: 14px;
			border-radius: var(--radius-normal, 5px);
			border: var(--input-border, 1px solid var(--thin-divider-color, var(--divider-color)));
			background: var(--input-bg-color, var(--panel-bg-color));
			color: var(--input-fg-color, var(--text-default));
			font-family: inherit;
			font-size: 12.5px;
			box-sizing: border-box;
			outline: none;
			user-select: text;
			-webkit-user-select: text;
		}
		.tui-settings-search:focus {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
			box-shadow: var(--input-border-shadow, 0 0 0 2px color-mix(in srgb, var(--color-primary-500) 22%, transparent));
		}
		.tui-settings-search::placeholder {
			color: var(--text-muted);
		}

		.tui-nav-group {
			font-size: 11.5px;
			font-weight: 500;
			color: var(--text-muted);
			padding: 12px 8px 5px;
		}
		.tui-nav-group:first-child {
			padding-top: 4px;
		}

		.tui-nav-btn {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			width: 100%;
			padding: 6px 8px;
			margin-bottom: 2px;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--side-fg-color, var(--text-default));
			font-family: inherit;
			font-size: 13px;
			text-align: left;
			cursor: pointer;
			transition: background-color 80ms ease, color 80ms ease;
		}
		.tui-nav-btn-main {
			display: inline-flex;
			align-items: center;
			gap: 8px;
			min-width: 0;
		}
		.tui-nav-badge {
			font-size: 11px;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted);
		}
		.tui-nav-btn:hover {
			background: var(--sidebar-bg-hover, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 8%, transparent)));
			color: var(--sidebar-fg-hover, var(--text-default));
		}
		.tui-nav-btn.tui-nav-active {
			background: var(--sidebar-bg-hover, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 12%, transparent)));
			color: var(--text-default);
			font-weight: 500;
		}
		.tui-nav-empty {
			padding: 12px 10px;
			font-size: 12.5px;
			color: var(--text-muted);
			text-align: center;
		}

		.tui-settings-main {
			flex: 1;
			min-width: 0;
			min-height: 0;
			display: flex;
			flex-direction: column;
			position: relative;
			background: var(--panel-bg-color, var(--cards-bg));
			overflow: hidden;
		}

		.tui-close-btn {
			position: absolute;
			top: 12px;
			right: 12px;
			z-index: 2;
			width: 28px;
			height: 28px;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-muted);
			font-size: 14px;
			cursor: pointer;
		}
		.tui-close-btn:hover {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 8%, transparent)));
			color: var(--text-default);
		}

		.tui-settings-scroll {
			flex: 1;
			overflow-y: auto;
			scrollbar-gutter: stable;
			overscroll-behavior: contain;
			padding: 28px 34px 24px;
			box-sizing: border-box;
		}

		.tui-settings-foot {
			display: flex;
			align-items: center;
			justify-content: flex-end;
			gap: 10px;
			padding: 14px 28px 18px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
		}

		.tui-settings-foot-note {
			margin-right: auto;
			font-size: 12px;
			color: var(--text-muted);
		}

		/* ====== Compact Dialog Shell (e.g. URL prompts, confirmations) ====== */
		.tui-dialog {
			position: relative;
			width: 520px;
			max-width: calc(100vw - 32px);
			padding: 18px 20px 16px;
			border-radius: var(--modal-radius, 10px);
			background: var(--panel-bg-color, var(--cards-bg));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			box-shadow: 0 24px 64px color-mix(in srgb, #000 42%, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			font-weight: var(--font-weight-normal, 400);
			box-sizing: border-box;
		}

		.tui-dialog-title {
			display: flex;
			align-items: center;
			gap: 8px;
			font-size: 15px;
			font-weight: 600;
			margin: 0 28px 12px 0;
			color: var(--text-default);
		}

		.tui-dialog-body {
			display: flex;
			flex-direction: column;
			gap: 8px;
		}

		.tui-dialog-actions {
			display: flex;
			align-items: center;
			justify-content: flex-end;
			gap: 8px;
			margin-top: 14px;
		}

		/* ====== Typography & Section Primitives ====== */
		.tui-page-title {
			font-size: 22px;
			font-weight: 700;
			margin: 0 0 8px;
			color: var(--text-default);
		}

		.tui-page-desc {
			font-size: 13px;
			line-height: 1.5;
			color: var(--text-muted);
			margin: 0 0 20px;
		}

		.tui-field-label {
			font-size: 12.5px;
			font-weight: 500;
			color: var(--text-default);
			margin: 0 0 8px;
		}

		.tui-field-block {
			margin-bottom: 20px;
		}

		.tui-section-card {
			display: flex;
			flex-direction: column;
			gap: 8px;
			padding: 12px;
			margin-bottom: 14px;
			border-radius: var(--radius-normal, 7px);
			background: var(--cards-bg, rgba(128, 128, 128, 0.05));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
		}

		.tui-row {
			display: flex;
			align-items: center;
			gap: 8px;
		}

		.tui-row-wrap {
			display: flex;
			align-items: center;
			gap: 8px;
			flex-wrap: wrap;
		}

		.tui-list {
			display: flex;
			flex-direction: column;
			gap: 8px;
		}

		.tui-list-item {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			padding: 8px 10px;
			border-radius: var(--radius-normal, 6px);
			background: var(--cards-bg, rgba(128, 128, 128, 0.04));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			font-size: 13px;
		}

		.tui-empty-hint {
			padding: 16px;
			border-radius: var(--radius-normal, 6px);
			border: 1px dashed var(--divider-color);
			color: var(--text-muted);
			font-size: 12.5px;
			line-height: 1.5;
			margin-bottom: 10px;
		}

		/* ====== Inputs & Buttons ====== */
		.tui-input {
			flex: 1 1 auto;
			min-width: 0;
			height: 30px;
			min-height: 30px;
			padding: 0 10px;
			border-radius: var(--radius-normal, 3px);
			border: var(--input-border, 1px solid var(--thin-divider-color, var(--divider-color)));
			background: var(--input-bg-color, var(--cards-bg));
			color: var(--input-fg-color, var(--text-default));
			accent-color: var(--color-primary-500);
			font-family: inherit;
			font-size: 13px;
			line-height: 1.3;
			outline: none;
			box-sizing: border-box;
			user-select: text;
			-webkit-user-select: text;
		}

		/* ====== Keyboard Focus-Visible Rings ====== */
		.tui-check {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 15px;
			height: 15px;
			padding: 0;
			box-sizing: border-box;
			border-radius: 2px;
			border: 2px solid var(--ed-check-div-border, var(--text-muted));
			background: transparent;
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, #ffffff));
			cursor: pointer;
			flex-shrink: 0;
			transition: background-color 110ms ease, border-color 110ms ease;
		}

		.tui-check:hover {
			border-color: var(--ed-check-div-hover-border, var(--text-default));
			background: color-mix(in srgb, var(--ed-check-div-border, var(--text-muted)) 14%, transparent);
		}

		.tui-check.is-checked {
			background: var(--ed-check-done-bg, var(--button-primary-bg-color, var(--color-primary-500)));
			border-color: var(--ed-check-done-bg, var(--button-primary-bg-color, var(--color-primary-500)));
		}

		.tui-check svg {
			width: 10px;
			height: 10px;
			opacity: 0;
			transform: scale(0.75);
			transition: opacity 100ms ease, transform 100ms ease;
		}

		.tui-check.is-checked svg {
			opacity: 1;
			transform: scale(1);
		}

		.tui-check:focus-visible,
		.tui-btn:focus-visible,
		.tui-nav-btn:focus-visible,
		.tui-close-btn:focus-visible,
		.tui-select-btn:focus-visible,
		.tui-icon-picker-btn:focus-visible,
		.tui-ci-btn:focus-visible,
		.tui-color-swatch-btn:focus-visible,
		.tui-color-dot:focus-visible,
		.tui-switch:focus-visible,
		.tui-dt-day:focus-visible,
		.tui-dt-tab:focus-visible,
		.tui-dt-month:focus-visible,
		.tui-dt-year:focus-visible,
		.tui-dt-nav-dot:focus-visible,
		.tui-dt-summary:focus-visible,
		.tui-time-clear:focus-visible {
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 2px;
		}

		.tui-popover .tui-input {
			flex: 0 0 auto;
			width: 100%;
			box-sizing: border-box;
		}

		.tui-input.tui-mono {
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 12.5px;
		}

		.tui-input:focus {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
			box-shadow: var(--input-border-shadow, 0 0 0 2px color-mix(in srgb, var(--color-primary-500) 22%, transparent));
		}

		/* Borderless-until-hover/focus inline row input (matches Thymer's native Choices editor) */
		.tui-input.tui-input-inline {
			border-color: transparent;
			background: transparent;
			transition: border-color 100ms ease, background-color 100ms ease, box-shadow 110ms ease;
		}

		.tui-input.tui-input-inline:hover {
			border-color: var(--thin-divider-color, var(--divider-color));
			background: color-mix(in srgb, var(--input-bg-color, var(--cards-bg)) 55%, transparent);
		}

		.tui-input.tui-input-inline:focus {
			background: var(--input-bg-color, var(--panel-bg-color));
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
			box-shadow: var(--input-border-shadow, 0 0 0 2px color-mix(in srgb, var(--color-primary-500) 22%, transparent));
		}

		/* ====== Native Toggle Switch Row ====== */
		.tui-toggle-row {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 16px;
			padding: 12px 0;
			margin-bottom: 10px;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
		}

		.tui-toggle-text {
			min-width: 0;
			flex: 1;
		}

		.tui-toggle-title {
			font-size: 13.5px;
			font-weight: 600;
			color: var(--text-default);
			line-height: 1.3;
		}

		.tui-toggle-desc {
			font-size: 12.5px;
			color: var(--text-muted);
			line-height: 1.45;
			margin-top: 3px;
		}

		.tui-switch {
			position: relative;
			width: 38px;
			height: 22px;
			padding: 0;
			border: none;
			border-radius: 999px;
			background: color-mix(in srgb, var(--text-muted, #888) 32%, transparent);
			cursor: pointer;
			flex-shrink: 0;
			transition: background-color 150ms ease;
		}

		.tui-switch.is-on {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
		}

		.tui-switch-thumb {
			position: absolute;
			top: 3px;
			left: 3px;
			width: 16px;
			height: 16px;
			border-radius: 50%;
			background: var(--button-primary-fg-color, #ffffff);
			box-shadow: 0 1px 3px rgba(0, 0, 0, 0.28);
			transition: transform 160ms cubic-bezier(0.2, 0.9, 0.3, 1);
		}

		.tui-switch.is-on .tui-switch-thumb {
			transform: translateX(16px);
		}

		.tui-input::placeholder {
			color: var(--text-muted);
		}

		.tui-input:disabled {
			opacity: 0.55;
			cursor: not-allowed;
		}

		.tui-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			gap: 5px;
			height: 30px;
			padding: 0 12px;
			border-radius: var(--button-radius, var(--radius-normal, 5px));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			background: var(--cards-bg, transparent);
			color: var(--text-default);
			font-family: inherit;
			font-size: 12.5px;
			font-weight: 500;
			line-height: 1;
			cursor: pointer;
			white-space: nowrap;
			box-sizing: border-box;
			transition: background-color 80ms ease, border-color 80ms ease, opacity 80ms ease;
		}

		.tui-btn:hover:not(:disabled) {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 8%, transparent)));
		}

		.tui-btn:disabled {
			opacity: 0.42;
			cursor: not-allowed;
		}

		.tui-btn-primary {
			height: 30px;
			padding: 0 13px;
			background: var(--button-primary-bg-color, var(--color-primary-500));
			color: var(--button-primary-fg-color, var(--color-primary-text-100, #ffffff));
			border-color: var(--button-primary-border-color, transparent);
		}

		.tui-btn-primary:hover:not(:disabled) {
			background: var(--button-primary-bg-hover-color, var(--color-primary-400, var(--button-primary-bg-color)));
			border-color: var(--button-primary-border-hover-color, var(--button-primary-border-color, transparent));
		}

		.tui-btn-ghost {
			border-color: transparent;
			background: transparent;
			color: var(--text-muted);
		}

		.tui-btn-ghost:hover:not(:disabled) {
			color: var(--text-default);
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 6%, transparent));
		}

		.tui-btn-danger {
			border-color: color-mix(in srgb, var(--enum-red-fg, #e5484d) 45%, transparent);
			background: var(--enum-red-bg, color-mix(in srgb, #e5484d 14%, transparent));
			color: var(--enum-red-fg, #e5484d);
		}

		.tui-btn-danger:hover:not(:disabled) {
			border-color: var(--enum-red-fg, #e5484d);
			background: color-mix(in srgb, var(--enum-red-fg, #e5484d) 22%, transparent);
		}

		.tui-icon-btn {
			width: 28px;
			height: 28px;
			padding: 0;
			font-size: 15px;
			line-height: 1;
			flex-shrink: 0;
		}

		.tui-icon-btn .ti {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			line-height: 1;
		}

		.tui-icon-btn svg {
			width: 15px;
			height: 15px;
			display: block;
			flex-shrink: 0;
		}

		.tui-icon-btn.tui-btn-primary:not(.tui-icon-btn-labeled) {
			width: 30px;
			height: 30px;
		}

		.tui-icon-btn-labeled {
			width: auto;
			height: 30px;
			padding: 0 12px;
			font-size: 12.5px;
			gap: 5px;
		}

		/* ====== Custom Select, Icon Picker & Color Swatch ====== */
		.tui-select-btn,
		.tui-icon-picker-btn {
			display: inline-flex;
			align-items: center;
			justify-content: space-between;
			gap: 6px;
			height: 30px;
			padding: 0 9px;
			border-radius: var(--button-radius, var(--radius-normal, 5px));
			border: var(--input-border, 1px solid var(--thin-divider-color, var(--divider-color)));
			background: var(--input-bg-color, var(--cards-bg));
			color: var(--input-fg-color, var(--text-default));
			font-family: inherit;
			font-size: 12.5px;
			font-weight: 500;
			line-height: 1;
			cursor: pointer;
			white-space: nowrap;
			flex-shrink: 0;
			box-sizing: border-box;
			transition: background-color 80ms ease, border-color 80ms ease;
		}

		.tui-select-btn:hover:not(:disabled),
		.tui-icon-picker-btn:hover:not(:disabled) {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 7%, transparent));
		}

		.tui-select-btn:disabled,
		.tui-icon-picker-btn:disabled {
			opacity: 0.55;
			cursor: not-allowed;
		}

		.tui-select-btn-label {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			min-width: 0;
			line-height: 1.25;
		}

		.tui-select-opt-icon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 16px;
			height: 16px;
			font-size: 15px;
			line-height: 1;
			flex-shrink: 0;
		}

		.tui-select-opt-icon .ti,
		.tui-icon-picker-preview .ti,
		.tui-select-chevron {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			line-height: 1;
		}

		.tui-select-chevron {
			font-size: 13px;
			color: var(--text-muted);
			opacity: 0.8;
			flex-shrink: 0;
		}

		.tui-icon-picker-btn {
			padding: 0 7px 0 8px;
			gap: 4px;
		}

		.tui-icon-picker-preview {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 16px;
			height: 16px;
			font-size: 15px;
			line-height: 1;
		}

		.tui-color-swatch-btn {
			width: 22px;
			height: 22px;
			padding: 0;
			border-radius: 5px;
			border: 1.5px solid var(--tui-swatch-fg, var(--divider-color));
			background: var(--tui-swatch-bg, var(--cards-bg));
			cursor: pointer;
			flex-shrink: 0;
			box-sizing: border-box;
			transition: transform 80ms ease, box-shadow 80ms ease;
		}

		.tui-color-swatch-btn:hover {
			transform: scale(1.06);
		}

		.tui-color-swatch-btn[data-color="red"],
		.tui-color-dot[data-color="red"] { --tui-swatch-bg: var(--enum-red-bg, rgba(229, 72, 77, 0.22)); --tui-swatch-fg: var(--enum-red-fg, #e5484d); }
		.tui-color-swatch-btn[data-color="orange"],
		.tui-color-dot[data-color="orange"] { --tui-swatch-bg: var(--enum-orange-bg, rgba(247, 107, 21, 0.22)); --tui-swatch-fg: var(--enum-orange-fg, #f76b15); }
		.tui-color-swatch-btn[data-color="yellow"],
		.tui-color-dot[data-color="yellow"] { --tui-swatch-bg: var(--enum-yellow-bg, rgba(235, 190, 40, 0.24)); --tui-swatch-fg: var(--enum-yellow-fg, #c29200); }
		.tui-color-swatch-btn[data-color="green"],
		.tui-color-dot[data-color="green"] { --tui-swatch-bg: var(--enum-green-bg, rgba(48, 164, 108, 0.22)); --tui-swatch-fg: var(--enum-green-fg, #30a46c); }
		.tui-color-swatch-btn[data-color="cyan"],
		.tui-color-dot[data-color="cyan"] { --tui-swatch-bg: var(--enum-cyan-bg, rgba(0, 162, 199, 0.22)); --tui-swatch-fg: var(--enum-cyan-fg, #00a2c7); }
		.tui-color-swatch-btn[data-color="blue"],
		.tui-color-dot[data-color="blue"] { --tui-swatch-bg: var(--enum-blue-bg, rgba(0, 144, 255, 0.22)); --tui-swatch-fg: var(--enum-blue-fg, #0090ff); }
		.tui-color-swatch-btn[data-color="purple"],
		.tui-color-dot[data-color="purple"] { --tui-swatch-bg: var(--enum-purple-bg, rgba(142, 78, 198, 0.22)); --tui-swatch-fg: var(--enum-purple-fg, #8e4ec6); }
		.tui-color-swatch-btn[data-color="pink"],
		.tui-color-dot[data-color="pink"] { --tui-swatch-bg: var(--enum-pink-bg, rgba(214, 64, 159, 0.22)); --tui-swatch-fg: var(--enum-pink-fg, #d6409f); }
		.tui-color-swatch-btn[data-color="fuchsia"],
		.tui-color-dot[data-color="fuchsia"] { --tui-swatch-bg: var(--enum-fuchsia-bg, rgba(192, 38, 211, 0.22)); --tui-swatch-fg: var(--enum-fuchsia-fg, #c026d3); }
		.tui-color-swatch-btn[data-color="rose"],
		.tui-color-dot[data-color="rose"] { --tui-swatch-bg: var(--enum-rose-bg, rgba(225, 29, 72, 0.22)); --tui-swatch-fg: var(--enum-rose-fg, #e11d48); }
		.tui-color-swatch-btn[data-color="stone"],
		.tui-color-dot[data-color="stone"] { --tui-swatch-bg: var(--enum-stone-bg, rgba(120, 113, 108, 0.22)); --tui-swatch-fg: var(--enum-stone-fg, #78716c); }
		.tui-color-swatch-btn[data-color="teal"],
		.tui-color-dot[data-color="teal"] { --tui-swatch-bg: var(--enum-teal-bg, rgba(13, 148, 136, 0.22)); --tui-swatch-fg: var(--enum-teal-fg, #0d9488); }
		.tui-color-swatch-btn[data-color="sky"],
		.tui-color-dot[data-color="sky"] { --tui-swatch-bg: var(--enum-sky-bg, rgba(2, 132, 199, 0.22)); --tui-swatch-fg: var(--enum-sky-fg, #0284c7); }
		.tui-color-swatch-btn[data-color="indigo"],
		.tui-color-dot[data-color="indigo"] { --tui-swatch-bg: var(--enum-indigo-bg, rgba(79, 70, 229, 0.22)); --tui-swatch-fg: var(--enum-indigo-fg, #4f46e5); }
		.tui-color-swatch-btn[data-color="zinc"],
		.tui-color-dot[data-color="zinc"] { --tui-swatch-bg: var(--enum-zinc-bg, rgba(113, 113, 122, 0.22)); --tui-swatch-fg: var(--enum-zinc-fg, #71717a); }

		/* ====== Floating Popovers (Select / Color / Icon) ====== */
		.tui-popover {
			position: fixed;
			z-index: 10030;
			border-radius: var(--modal-radius, 8px);
			background: var(--cmdpal-bg-color, var(--panel-bg-color, var(--cards-bg)));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			box-shadow: 0 12px 32px color-mix(in srgb, #000 32%, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			box-sizing: border-box;
			animation: tui-fade-in 75ms ease-out;
		}

		.tui-select-popover {
			padding: 0;
			overflow: hidden;
			display: flex;
			flex-direction: column;
			animation: tui-pop-in 95ms cubic-bezier(0.16, 1, 0.3, 1);
		}

		.tui-select-search {
			width: 100%;
			padding: 9px 12px;
			border: none;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
			border-radius: 0;
			background: transparent;
			color: var(--input-fg-color, var(--text-default));
			font-family: inherit;
			font-size: var(--text-size-small, 13.5px);
			outline: none;
			box-sizing: border-box;
			user-select: text;
			-webkit-user-select: text;
		}

		.tui-select-search::placeholder {
			color: var(--text-muted);
		}

		.tui-select-empty {
			padding: 8px 10px;
			font-size: 12.5px;
			color: var(--text-muted);
		}

		.tui-select-menu {
			padding: 5px;
			max-height: 260px;
			overflow-y: auto;
			display: flex;
			flex-direction: column;
			gap: 2px;
		}

		.tui-popover-item {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			width: 100%;
			padding: 7px 10px;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-default);
			font-family: inherit;
			font-size: var(--text-size-small, 13.5px);
			line-height: 1.3;
			text-align: left;
			cursor: pointer;
			box-sizing: border-box;
			transition: background-color 75ms ease, color 75ms ease;
		}

		.tui-popover-item-main {
			display: inline-flex;
			align-items: center;
			gap: 8px;
			min-width: 0;
		}

		/* Matches Thymer's native select: current value = subtle surface, hover = hover surface, keyboard/active = theme accent */
		.tui-popover-item.is-selected {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 10%, transparent)));
			color: var(--text-default);
		}

		.tui-popover-item:hover {
			background: var(--cmdpal-hover-bg-color, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 12%, transparent)));
			color: var(--cmdpal-hover-fg-color, var(--text-default));
		}

		.tui-popover-item.is-highlighted,
		.tui-popover-item.is-highlighted:hover {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
		}

		/* ====== Combined [■ icon] Picker & Native Flat Sortable Rows ====== */
		.tui-ci-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 24px;
			height: 24px;
			padding: 0;
			border-radius: var(--radius-normal, 5px);
			border: 1.5px solid var(--tui-swatch-fg, var(--divider-color));
			background: var(--tui-swatch-bg, var(--cards-bg));
			color: var(--tui-swatch-fg, var(--text-default));
			font-size: 14px;
			line-height: 1;
			cursor: pointer;
			flex-shrink: 0;
			box-sizing: border-box;
			transition: transform 80ms ease, border-color 90ms ease, background-color 90ms ease;
		}

		.tui-ci-btn .ti {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			line-height: 1;
		}

		.tui-ci-btn:hover {
			transform: scale(1.06);
		}

		.tui-ci-btn[data-color="red"] { --tui-swatch-bg: var(--enum-red-bg, rgba(229, 72, 77, 0.22)); --tui-swatch-fg: var(--enum-red-fg, #e5484d); }
		.tui-ci-btn[data-color="orange"] { --tui-swatch-bg: var(--enum-orange-bg, rgba(247, 107, 21, 0.22)); --tui-swatch-fg: var(--enum-orange-fg, #f76b15); }
		.tui-ci-btn[data-color="yellow"] { --tui-swatch-bg: var(--enum-yellow-bg, rgba(235, 190, 40, 0.24)); --tui-swatch-fg: var(--enum-yellow-fg, #c29200); }
		.tui-ci-btn[data-color="green"] { --tui-swatch-bg: var(--enum-green-bg, rgba(48, 164, 108, 0.22)); --tui-swatch-fg: var(--enum-green-fg, #30a46c); }
		.tui-ci-btn[data-color="cyan"] { --tui-swatch-bg: var(--enum-cyan-bg, rgba(0, 162, 199, 0.22)); --tui-swatch-fg: var(--enum-cyan-fg, #00a2c7); }
		.tui-ci-btn[data-color="blue"] { --tui-swatch-bg: var(--enum-blue-bg, rgba(0, 144, 255, 0.22)); --tui-swatch-fg: var(--enum-blue-fg, #0090ff); }
		.tui-ci-btn[data-color="purple"] { --tui-swatch-bg: var(--enum-purple-bg, rgba(142, 78, 198, 0.22)); --tui-swatch-fg: var(--enum-purple-fg, #8e4ec6); }
		.tui-ci-btn[data-color="pink"] { --tui-swatch-bg: var(--enum-pink-bg, rgba(214, 64, 159, 0.22)); --tui-swatch-fg: var(--enum-pink-fg, #d6409f); }
		.tui-ci-btn[data-color="fuchsia"] { --tui-swatch-bg: var(--enum-fuchsia-bg, rgba(192, 38, 211, 0.22)); --tui-swatch-fg: var(--enum-fuchsia-fg, #c026d3); }
		.tui-ci-btn[data-color="rose"] { --tui-swatch-bg: var(--enum-rose-bg, rgba(225, 29, 72, 0.22)); --tui-swatch-fg: var(--enum-rose-fg, #e11d48); }
		.tui-ci-btn[data-color="stone"] { --tui-swatch-bg: var(--enum-stone-bg, rgba(120, 113, 108, 0.22)); --tui-swatch-fg: var(--enum-stone-fg, #78716c); }
		.tui-ci-btn[data-color="teal"] { --tui-swatch-bg: var(--enum-teal-bg, rgba(13, 148, 136, 0.22)); --tui-swatch-fg: var(--enum-teal-fg, #0d9488); }
		.tui-ci-btn[data-color="sky"] { --tui-swatch-bg: var(--enum-sky-bg, rgba(2, 132, 199, 0.22)); --tui-swatch-fg: var(--enum-sky-fg, #0284c7); }
		.tui-ci-btn[data-color="indigo"] { --tui-swatch-bg: var(--enum-indigo-bg, rgba(79, 70, 229, 0.22)); --tui-swatch-fg: var(--enum-indigo-fg, #4f46e5); }
		.tui-ci-btn[data-color="zinc"] { --tui-swatch-bg: var(--enum-zinc-bg, rgba(113, 113, 122, 0.22)); --tui-swatch-fg: var(--enum-zinc-fg, #71717a); }

		.tui-ci-popover {
			width: 268px;
			padding: 0;
			overflow: hidden;
			display: flex;
			flex-direction: column;
			animation: tui-pop-in 95ms cubic-bezier(0.16, 1, 0.3, 1);
		}

		.tui-ci-palette {
			display: grid;
			grid-template-columns: repeat(8, 22px);
			gap: 8px;
			padding: 10px 12px;
			justify-content: space-between;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
		}

		.tui-ci-palette .tui-color-dot {
			width: 22px;
			height: 22px;
		}

		/* Native flat row (matches Thymer's Choices editor: no heavy box per row, actions reveal on hover) */
		.tui-native-list {
			display: flex;
			flex-direction: column;
			gap: 3px;
		}

		.tui-native-row {
			display: flex;
			align-items: center;
			gap: 8px;
			padding: 3px 4px;
			border-radius: var(--radius-normal, 6px);
			background: transparent;
			border: 1px solid transparent;
			transition: background-color 85ms ease;
		}

		.tui-native-row-actions {
			display: inline-flex;
			align-items: center;
			gap: 2px;
			opacity: 0;
			transition: opacity 100ms ease;
		}

		.tui-native-row:hover .tui-native-row-actions,
		.tui-native-row:focus-within .tui-native-row-actions {
			opacity: 1;
		}

		@media (hover: none) {
			.tui-native-row-actions {
				opacity: 1;
			}
		}

		.tui-add-inline-row {
			display: flex;
			align-items: center;
			gap: 8px;
			padding: 3px 4px;
			margin-top: 2px;
		}

		.tui-dashed-swatch {
			width: 24px;
			height: 24px;
			border-radius: var(--radius-normal, 5px);
			border: 1.5px dashed var(--text-muted, var(--divider-color));
			opacity: 0.72;
			flex-shrink: 0;
			box-sizing: border-box;
		}

		.tui-enter-hint {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			height: 20px;
			padding: 0 6px;
			border-radius: var(--radius-normal, 4px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--cards-bg, transparent);
			color: var(--text-muted);
			font-size: 11px;
			line-height: 1;
			flex-shrink: 0;
			user-select: none;
		}

		/* ====== Pointer-based Live Drag-and-Drop Ghost & Placeholder ====== */
		body.tui-is-dragging,
		body.tui-is-dragging * {
			cursor: grabbing !important;
			user-select: none !important;
			-webkit-user-select: none !important;
		}

		.tui-drag-placeholder {
			opacity: 0.25 !important;
			border: 1px dashed var(--divider-color, var(--text-muted)) !important;
			background: color-mix(in srgb, var(--cards-bg, transparent) 50%, transparent) !important;
		}

		.tui-drag-ghost {
			position: fixed !important;
			z-index: 10050 !important;
			pointer-events: none !important;
			margin: 0 !important;
			background: var(--cmdpal-bg-color, var(--panel-bg-color, var(--cards-bg))) !important;
			border: 1px solid var(--divider-color, var(--cards-border-color)) !important;
			border-radius: var(--radius-normal, 6px) !important;
			box-shadow: 0 12px 30px color-mix(in srgb, #000 42%, transparent) !important;
			opacity: 0.96 !important;
			box-sizing: border-box !important;
		}

		/* ====== Drag-and-Drop Reorder Handle ====== */
		.tui-drag-handle {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 18px;
			height: 24px;
			color: var(--text-muted);
			opacity: 0.5;
			cursor: grab;
			flex-shrink: 0;
			user-select: none;
			touch-action: none;
			transition: opacity 90ms ease, color 90ms ease;
		}

		.tui-drag-handle svg {
			width: 11px;
			height: 15px;
			display: block;
		}

		.tui-sortable-item:hover .tui-drag-handle,
		.tui-drag-handle:hover {
			opacity: 1;
			color: var(--text-default);
		}

		.tui-drag-handle:active {
			cursor: grabbing;
		}

		.tui-color-popover {
			padding: 10px;
		}

		.tui-color-grid {
			display: grid;
			grid-template-columns: repeat(4, 24px);
			gap: 8px;
			justify-content: center;
		}

		.tui-color-dot {
			width: 24px;
			height: 24px;
			padding: 0;
			border-radius: 50%;
			border: 1.5px solid color-mix(in srgb, var(--tui-swatch-fg) 40%, transparent);
			background: var(--tui-swatch-bg);
			cursor: pointer;
			box-sizing: border-box;
			transition: transform 80ms ease, border-color 80ms ease;
		}

		.tui-color-dot:hover {
			transform: scale(1.1);
			border-color: var(--tui-swatch-fg);
		}

		.tui-color-dot.is-selected {
			border: 2px solid var(--tui-swatch-fg);
			box-shadow: 0 0 0 2px color-mix(in srgb, var(--tui-swatch-fg) 22%, transparent);
		}

		.tui-icon-popover {
			width: 264px;
			padding: 0;
			overflow: hidden;
			display: flex;
			flex-direction: column;
		}

		.tui-icon-search {
			width: 100%;
			padding: 9px 11px;
			border: none;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
			border-radius: 0;
			background: transparent;
			color: var(--input-fg-color, var(--text-default));
			font-family: inherit;
			font-size: var(--text-size-small, 13.5px);
			outline: none;
			box-sizing: border-box;
			user-select: text;
			-webkit-user-select: text;
		}

		.tui-icon-search::placeholder {
			color: var(--text-muted);
		}

		.tui-icon-list {
			max-height: 260px;
			padding: 4px;
			overflow-y: auto;
			display: flex;
			flex-direction: column;
			gap: 2px;
		}

		.tui-error {
			margin: 2px 0 0;
			font-size: 12px;
			color: var(--enum-red-fg, #e5484d);
		}

		.tui-hint {
			margin: 2px 0 0;
			font-size: 12px;
			color: var(--text-muted);
		}

		/* ====== Code Editor with Line Gutter ====== */
		.tui-code-editor {
			display: flex;
			border-radius: var(--radius-normal, 6px);
			border: var(--input-border, 1px solid var(--thin-divider-color, var(--divider-color)));
			background: var(--input-bg-color, var(--cards-bg));
			overflow: hidden;
			height: 290px;
		}
		.tui-code-editor:focus-within {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
		}
		.tui-code-gutter {
			width: 42px;
			height: 100%;
			padding: 10px 8px 10px 0;
			text-align: right;
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 12.5px;
			line-height: 1.55;
			white-space: pre;
			overflow: hidden;
			color: var(--text-muted);
			opacity: 0.6;
			border-right: 1px solid var(--thin-divider-color, var(--divider-color));
			user-select: none;
			flex-shrink: 0;
			box-sizing: border-box;
		}
		.tui-code-textarea {
			flex: 1;
			width: 100%;
			height: 100%;
			padding: 10px 12px;
			border: none;
			background: transparent;
			color: var(--input-fg-color, var(--text-default));
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 12.5px;
			line-height: 1.55;
			white-space: pre;
			overflow: auto;
			resize: none;
			box-sizing: border-box;
			outline: none;
			user-select: text;
			-webkit-user-select: text;
		}

		/* ====== Thymer-native ASCII Shade (░) Scrollbar ====== */
		.tui-scroll::-webkit-scrollbar,
		.tui-settings-nav::-webkit-scrollbar,
		.tui-settings-scroll::-webkit-scrollbar,
		.tui-code-textarea::-webkit-scrollbar {
			width: 14px;
			height: 14px;
		}

		.tui-scroll::-webkit-scrollbar-track,
		.tui-settings-nav::-webkit-scrollbar-track,
		.tui-settings-scroll::-webkit-scrollbar-track,
		.tui-code-textarea::-webkit-scrollbar-track {
			background: transparent;
		}

		.tui-scroll::-webkit-scrollbar-thumb,
		.tui-settings-nav::-webkit-scrollbar-thumb,
		.tui-settings-scroll::-webkit-scrollbar-thumb,
		.tui-code-textarea::-webkit-scrollbar-thumb {
			background-color: transparent;
			background-image: url("data:image/svg+xml;utf8,<svg width='10' height='10' xmlns='http://www.w3.org/2000/svg'><text x='0' y='10' font-size='14' fill='rgba(128,142,160,0.55)'>%E2%96%91</text></svg>");
			background-repeat: repeat;
			border-radius: 1px;
		}

		.tui-scroll::-webkit-scrollbar-thumb:hover,
		.tui-settings-nav::-webkit-scrollbar-thumb:hover,
		.tui-settings-scroll::-webkit-scrollbar-thumb:hover,
		.tui-code-textarea::-webkit-scrollbar-thumb:hover {
			background-image: url("data:image/svg+xml;utf8,<svg width='10' height='10' xmlns='http://www.w3.org/2000/svg'><text x='0' y='10' font-size='14' fill='rgba(148,163,184,0.92)'>%E2%96%91</text></svg>");
		}

		.tui-scroll::-webkit-scrollbar-corner,
		.tui-settings-nav::-webkit-scrollbar-corner,
		.tui-settings-scroll::-webkit-scrollbar-corner,
		.tui-code-textarea::-webkit-scrollbar-corner {
			background: transparent;
		}

		@supports not selector(::-webkit-scrollbar) {
			.tui-scroll,
			.tui-settings-nav,
			.tui-settings-scroll,
			.tui-code-textarea {
				scrollbar-width: thin;
				scrollbar-color: color-mix(in srgb, var(--text-muted, currentColor) 45%, transparent) transparent;
			}
		}

		/* ====== Theme-Native Date & Time Picker Popover (matches Thymer native) ====== */
		.tui-dt-popover {
			width: 278px;
			padding: 0;
			display: flex;
			flex-direction: column;
			overflow: hidden;
			background: var(--cmdpal-bg-color, var(--panel-bg-color, var(--cards-bg)));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			border-radius: var(--modal-radius, 8px);
			box-shadow: 0 14px 38px color-mix(in srgb, #000 44%, transparent);
			animation: tui-pop-in 95ms cubic-bezier(0.16, 1, 0.3, 1);
		}

		.tui-dt-quick {
			width: 100%;
			padding: 10px 12px;
			border: none;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
			border-radius: 0;
			background: transparent;
			color: var(--input-fg-color, var(--text-default));
			font-family: inherit;
			font-size: 13px;
			outline: none;
			box-sizing: border-box;
			user-select: text;
			-webkit-user-select: text;
		}

		.tui-dt-quick::placeholder {
			color: var(--text-muted);
		}

		.tui-dt-tabs {
			display: flex;
			align-items: center;
			gap: 14px;
			padding: 6px 12px 0;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
		}

		.tui-dt-tab {
			position: relative;
			display: inline-flex;
			align-items: center;
			gap: 5px;
			padding: 4px 2px 7px;
			border: none;
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 12.5px;
			font-weight: 500;
			cursor: pointer;
		}

		.tui-dt-tab-x {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 14px;
			height: 14px;
			border-radius: 3px;
			font-size: 11px;
			line-height: 1;
			opacity: 0.7;
		}

		.tui-dt-tab-x:hover {
			opacity: 1;
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 12%, transparent));
		}

		.tui-dt-tab:hover {
			color: var(--text-default);
		}

		.tui-dt-tab.is-active {
			color: var(--text-default);
			font-weight: 600;
		}

		.tui-dt-tab.is-active::after {
			content: '';
			position: absolute;
			left: 0;
			right: 0;
			bottom: -1px;
			height: 2px;
			background: var(--text-default);
			border-radius: 1px;
		}

		.tui-dt-body {
			padding: 10px 12px 8px;
			display: flex;
			flex-direction: column;
			gap: 8px;
		}

		.tui-dt-inline {
			display: flex;
			flex-direction: column;
			background: transparent;
		}

		.tui-dt-inline .tui-dt-body {
			padding: 2px 0;
		}

		.tui-dt-head .tui-dt-month:not(:hover),
		.tui-dt-head .tui-dt-nav-dot:not(:hover),
		button.tui-dt-month:not(:hover),
		button.tui-dt-nav-dot:not(:hover) {
			background: transparent;
			border: none;
			box-shadow: none;
		}

		.tui-dt-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 6px;
		}

		.tui-dt-month {
			font-size: 13px;
			font-weight: 600;
			color: var(--text-default);
			text-align: left;
			border: none;
			background: transparent;
			font-family: inherit;
			padding: 2px 6px;
			margin-left: -6px;
			border-radius: var(--radius-normal, 5px);
			cursor: pointer;
			transition: background-color 75ms ease;
		}

		.tui-dt-month:hover {
			background: var(--cmdpal-hover-bg-color, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 10%, transparent)));
		}

		.tui-dt-year-grid {
			display: grid;
			grid-template-columns: repeat(5, minmax(0, 1fr));
			gap: 4px;
			padding: 2px 0;
		}

		.tui-dt-year {
			height: 30px;
			padding: 0;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-default);
			font-family: inherit;
			font-size: 12.5px;
			font-variant-numeric: tabular-nums;
			cursor: pointer;
			transition: background-color 75ms ease, color 75ms ease;
		}

		.tui-dt-year:hover {
			background: var(--cmdpal-hover-bg-color, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 14%, transparent)));
		}

		.tui-dt-year.is-selected,
		.tui-dt-year.is-selected:hover {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
			font-weight: 600;
		}

		.tui-dt-nav-btns {
			display: inline-flex;
			align-items: center;
			gap: 2px;
		}

		.tui-dt-nav-dot {
			width: 24px;
			height: 24px;
			padding: 0;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-muted);
			display: inline-flex;
			align-items: center;
			justify-content: center;
			cursor: pointer;
			font-size: 12px;
		}

		.tui-dt-nav-dot:hover {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 8%, transparent));
			color: var(--text-default);
		}

		.tui-dt-weekdays,
		.tui-dt-grid {
			display: grid;
			grid-template-columns: repeat(7, minmax(0, 1fr));
			gap: 2px;
		}

		.tui-dt-weekday {
			font-size: 11px;
			font-weight: 500;
			color: var(--text-muted);
			text-align: center;
			padding: 2px 0;
			user-select: none;
		}

		.tui-dt-day {
			position: relative;
			height: 28px;
			padding: 0;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-default);
			font-family: inherit;
			font-size: 12.5px;
			font-variant-numeric: tabular-nums;
			cursor: pointer;
			transition: background-color 75ms ease, color 75ms ease;
		}

		.tui-dt-day:hover {
			background: var(--cmdpal-hover-bg-color, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 14%, transparent)));
		}

		.tui-dt-day.is-outside {
			color: var(--text-muted);
			opacity: 0.45;
		}

		.tui-dt-day.is-today {
			box-shadow: inset 0 0 0 1.5px var(--cmdpal-selected-bg-color, var(--color-primary-500));
		}

		.tui-dt-day.is-in-range {
			background: color-mix(in srgb, var(--cmdpal-selected-bg-color, var(--color-primary-500)) 18%, transparent);
			border-radius: 3px;
		}

		.tui-dt-day.is-selected,
		.tui-dt-day.is-selected:hover {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
			font-weight: 600;
		}

		.tui-dt-day.is-disabled {
			opacity: 0.4;
			cursor: not-allowed;
		}

		.tui-dt-day.is-disabled:hover {
			background: transparent;
			opacity: 1;
			color: transparent;
		}

		.tui-dt-day.is-disabled:hover::after {
			content: '×';
			position: absolute;
			inset: 0;
			margin: auto;
			width: 18px;
			height: 18px;
			border-radius: 999px;
			background: var(--enum-red-fg, #e5484d);
			color: var(--button-primary-fg-color, #ffffff);
			font-size: 13px;
			font-weight: 700;
			line-height: 18px;
			text-align: center;
		}

		.tui-dt-controls {
			display: flex;
			align-items: center;
			justify-content: space-between;
			flex-wrap: wrap;
			gap: 6px 8px;
			padding-top: 8px;
			margin-top: 2px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
		}

		.tui-dt-controls .tui-btn {
			white-space: nowrap;
			flex-shrink: 0;
		}

		.tui-dt-time-toggle {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			font-size: 12.5px;
			color: var(--text-muted);
			white-space: nowrap;
		}

		.tui-dt-time-toggle.is-on {
			color: var(--text-default);
		}

		.tui-dt-time-fields {
			display: inline-flex;
			align-items: center;
			gap: 3px;
		}

		.tui-dt-time-input,
		.tui-popover .tui-input.tui-dt-time-input {
			width: 34px;
			min-width: 34px;
			height: 24px;
			min-height: 24px;
			flex: 0 0 34px;
			text-align: center;
			padding: 0 2px;
			font-size: 12.5px;
			font-variant-numeric: tabular-nums;
		}

		.tui-dt-summary {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			width: calc(100% - 20px);
			margin: 2px 10px 10px;
			padding: 5px 6px 5px 10px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid color-mix(in srgb, var(--cmdpal-selected-bg-color, var(--color-primary-500)) 26%, transparent);
			background: color-mix(in srgb, var(--cmdpal-selected-bg-color, var(--color-primary-500)) 15%, transparent);
			font-family: inherit;
			text-align: left;
			cursor: pointer;
			box-sizing: border-box;
			transition: background-color 90ms ease, border-color 90ms ease;
		}

		.tui-dt-summary:hover {
			background: color-mix(in srgb, var(--cmdpal-selected-bg-color, var(--color-primary-500)) 22%, transparent);
			border-color: color-mix(in srgb, var(--cmdpal-selected-bg-color, var(--color-primary-500)) 40%, transparent);
		}

		.tui-dt-summary-label {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			min-width: 0;
			flex: 1;
			font-size: 12.5px;
			font-weight: 500;
			color: var(--text-default);
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
		}

		.tui-dt-summary-label i {
			color: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			font-size: 14px;
			flex-shrink: 0;
		}

		.tui-dt-ok-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			height: 22px;
			padding: 0 8px;
			font-size: 11.5px;
			font-weight: 600;
			border-radius: var(--radius-normal, 4px);
			border: 1px solid var(--divider-color, color-mix(in srgb, var(--text-default) 14%, transparent));
			background: color-mix(in srgb, var(--text-default) 8%, transparent);
			color: var(--text-default);
			flex-shrink: 0;
		}

		.tui-dt-summary:hover .tui-dt-ok-btn {
			background: color-mix(in srgb, var(--text-default) 14%, transparent);
		}

		/* ====== Interactive Numeric Time Range Input (Start → End) ====== */
		.tui-time-range {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			flex-wrap: wrap;
		}

		.tui-time-box {
			display: inline-flex;
			align-items: center;
			gap: 2px;
			height: 30px;
			padding: 0 7px;
			border-radius: var(--radius-normal, 5px);
			border: var(--input-border, 1px solid var(--thin-divider-color, var(--divider-color)));
			background: var(--input-bg-color, var(--cards-bg));
			color: var(--input-fg-color, var(--text-default));
			box-sizing: border-box;
			transition: border-color 100ms ease, box-shadow 100ms ease, opacity 100ms ease;
		}

		.tui-time-box:focus-within {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
			box-shadow: var(--input-border-shadow, 0 0 0 2px color-mix(in srgb, var(--color-primary-500) 22%, transparent));
		}

		.tui-time-box.is-disabled {
			opacity: 0.45;
			cursor: not-allowed;
		}

		.tui-time-ic {
			font-size: 14px;
			color: var(--text-muted);
			margin-right: 3px;
			flex-shrink: 0;
		}

		.tui-time-seg {
			width: 24px;
			height: 22px;
			padding: 0;
			border: none;
			background: transparent;
			color: var(--text-default);
			font-family: inherit;
			font-size: 12.5px;
			font-weight: 500;
			font-variant-numeric: tabular-nums;
			text-align: center;
			outline: none;
		}

		.tui-time-seg::placeholder {
			color: var(--text-muted);
			opacity: 0.7;
		}

		.tui-time-seg:disabled {
			cursor: not-allowed;
		}

		.tui-time-colon,
		.tui-time-sep {
			font-size: 12.5px;
			color: var(--text-muted);
			user-select: none;
		}

		.tui-time-clear {
			display: none;
			align-items: center;
			justify-content: center;
			width: 16px;
			height: 16px;
			padding: 0;
			margin-left: 2px;
			border: none;
			border-radius: 50%;
			background: transparent;
			color: var(--text-muted);
			font-size: 13px;
			line-height: 1;
			cursor: pointer;
		}

		.tui-time-box.is-filled:not(.is-disabled) .tui-time-clear {
			display: inline-flex;
		}

		.tui-time-clear:hover {
			background: color-mix(in srgb, var(--text-default) 12%, transparent);
			color: var(--text-default);
		}

		/* ====== Standardized Date / Period Navigator (< Today > 📅) ====== */
		.tui-date-nav {
			display: inline-flex;
			align-items: center;
			gap: 2px;
			flex-shrink: 0;
		}

		.tui-date-nav-center {
			height: 28px;
			padding: 0 10px;
			font-size: 13px;
			font-weight: 500;
		}

		.tui-date-nav .tui-icon-btn,
		.tui-date-nav-picker.tui-select-btn {
			width: 28px;
			min-width: 28px;
			height: 28px;
			padding: 0;
			justify-content: center;
			background: transparent;
			border-color: transparent;
			color: var(--text-muted);
		}

		.tui-date-nav-picker.tui-select-btn:hover {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 8%, transparent)));
			color: var(--text-default);
		}

		.tui-date-nav-picker .tui-select-btn-label {
			justify-content: center;
		}

		.tui-date-nav-picker .tui-select-btn-label > span:last-child,
		.tui-date-nav-picker .tui-select-chevron {
			display: none;
		}

		/* ====== Mobile Responsive (<= 640px) ====== */
		@media (max-width: 640px) {
			.tui-backdrop {
				padding: 0;
				width: 100vw;
				height: 100vh;
				height: 100dvh;
				align-items: stretch;
				justify-content: stretch;
			}
			.tui-settings-shell {
				flex-direction: column;
				width: 100vw;
				max-width: 100vw;
				height: 100vh;
				height: 100dvh;
				max-height: 100vh;
				max-height: 100dvh;
				border: 0;
				border-radius: 0;
			}
			.tui-dialog {
				box-sizing: border-box;
				display: flex;
				flex-direction: column;
				width: 100vw;
				max-width: 100vw;
				height: 100vh;
				height: 100dvh;
				max-height: 100vh;
				max-height: 100dvh;
				padding: calc(18px + env(safe-area-inset-top, 0px)) 20px calc(16px + env(safe-area-inset-bottom, 0px));
				border: 0;
				border-radius: 0;
				overflow: hidden;
			}
			.tui-dialog-body {
				flex: 1;
				min-height: 0;
				overflow-y: auto;
				-webkit-overflow-scrolling: touch;
			}
			.tui-close-btn {
				top: calc(8px + env(safe-area-inset-top, 0px));
				right: 8px;
				width: 36px;
				height: 36px;
				font-size: 17px;
			}
			.tui-settings-nav {
				width: 100%;
				flex-shrink: 0;
				border-right: none;
				border-bottom: 1px solid var(--sidebar-divider-color, var(--divider-color));
				padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 8px;
				-webkit-overflow-scrolling: touch;
				overscroll-behavior: contain;
			}
			.tui-settings-brand {
				padding: 0 36px 6px 2px;
			}
			.tui-settings-search {
				margin-bottom: 8px;
				height: 34px;
				font-size: 14px;
				padding: 6px 10px;
			}
			.tui-nav-list {
				display: flex;
				flex-wrap: nowrap;
				overflow-x: auto;
				gap: 4px;
				scrollbar-width: none;
				-webkit-overflow-scrolling: touch;
			}
			.tui-nav-list::-webkit-scrollbar {
				display: none;
			}
			.tui-nav-group {
				display: none;
			}
			.tui-nav-btn {
				flex: 0 0 auto;
				width: auto;
				margin-bottom: 0;
				min-height: 32px;
				padding: 5px 10px;
				font-size: 13px;
				white-space: nowrap;
			}
			.tui-settings-scroll {
				padding: 16px 14px 18px;
				-webkit-overflow-scrolling: touch;
				overscroll-behavior: contain;
				touch-action: pan-y;
			}
			.tui-row {
				flex-wrap: wrap;
			}
			.tui-input {
				height: 36px;
				font-size: 16px;
			}
			.tui-btn,
			.tui-select-btn,
			.tui-icon-picker-btn {
				min-height: 36px;
				height: 36px;
				padding: 0 14px;
				font-size: 13.5px;
			}
			.tui-settings-foot .tui-btn-has-icon .tui-btn-lbl {
				display: none;
			}
			.tui-settings-foot .tui-btn-has-icon {
				width: 36px;
				min-width: 36px;
				height: 36px;
				padding: 0;
				justify-content: center;
			}
			.tui-icon-btn:not(.tui-icon-btn-labeled) {
				width: 36px;
				height: 36px;
				padding: 0;
				font-size: 16px;
			}
			.tui-icon-btn:not(.tui-icon-btn-labeled) svg {
				width: 16px;
				height: 16px;
			}
			.tui-icon-btn.tui-icon-btn-labeled,
			.tui-icon-btn.tui-btn-primary.tui-icon-btn-labeled {
				width: auto;
				min-height: 36px;
				height: 36px;
				padding: 0 14px;
				font-size: 13.5px;
			}
			.tui-icon-btn.tui-btn-primary:not(.tui-icon-btn-labeled) {
				width: 36px;
				height: 36px;
				padding: 0;
			}
			.tui-color-swatch-btn,
			.tui-ci-btn {
				width: 32px;
				height: 32px;
			}
			.tui-native-row {
				gap: 8px;
				padding: 7px 8px;
				font-size: 14px;
			}
			.tui-drag-handle {
				width: 28px;
				height: 32px;
			}
			.tui-dt-time-input {
				height: 34px;
				font-size: 16px;
			}
			.tui-select-search,
			.tui-icon-search {
				font-size: 16px;
				padding: 10px 12px;
			}
			.tui-popover-item {
				min-height: 38px;
				padding: 8px 10px;
				font-size: 14.5px;
			}
			.tui-dt-day {
				height: 34px;
				font-size: 14px;
			}
			.tui-dt-year {
				height: 36px;
				font-size: 14px;
			}
			.tui-dt-nav-dot {
				width: 32px;
				height: 32px;
				font-size: 14px;
			}
			.tui-dt-tab {
				padding: 6px 4px 8px;
				font-size: 14px;
			}
			.tui-dt-quick {
				height: 36px;
				font-size: 16px;
			}
			.tui-dt-summary {
				min-height: 36px;
				font-size: 13.5px;
			}
			.tui-date-nav-center {
				height: 36px;
				padding: 0 10px;
				font-size: 13.5px;
			}
			.tui-date-nav .tui-icon-btn,
			.tui-date-nav-picker.tui-select-btn {
				width: 36px;
				min-width: 36px;
				height: 36px;
			}
			.tui-settings-foot {
				flex-wrap: wrap;
				padding: 10px 14px calc(12px + env(safe-area-inset-bottom, 0px));
				gap: 8px;
			}
			.tui-settings-foot-note {
				flex-basis: 100%;
			}
		}

		@media (prefers-reduced-motion: reduce) {
			.tui-backdrop,
			.tui-settings-shell,
			.tui-popover,
			.tui-select-popover,
			.tui-ci-popover,
			.tui-dt-popover {
				animation: none !important;
			}
			.tui-nav-btn,
			.tui-input,
			.tui-switch,
			.tui-switch-thumb,
			.tui-btn,
			.tui-select-btn,
			.tui-icon-picker-btn,
			.tui-color-swatch-btn,
			.tui-popover-item,
			.tui-ci-btn,
			.tui-native-row,
			.tui-native-row-actions,
			.tui-drag-handle,
			.tui-color-dot,
			.tui-dt-day,
			.tui-tooltip {
				transition: none !important;
			}
		}

		.tui-tooltip {
			position: fixed;
			z-index: 2147483645;
			max-width: 300px;
			padding: 4px 8px;
			border-radius: 6px;
			background: var(--cmdpal-bg-color, var(--panel-bg-color, #1e1e1e));
			color: var(--text-default, #f3f3f3);
			border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.25));
			box-shadow: 0 6px 18px rgba(0, 0, 0, 0.24);
			font-family: var(--font-sans, inherit);
			font-size: 12px;
			font-weight: 500;
			line-height: 1.35;
			white-space: normal;
			word-break: break-word;
			pointer-events: none;
			opacity: 0;
			visibility: hidden;
			transform: translateX(6px);
			transition: opacity 130ms cubic-bezier(0.22, 1, 0.36, 1), transform 130ms cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 130ms;
		}
		.tui-tooltip.is-visible {
			opacity: 1;
			visibility: visible;
			transform: translateX(0);
			transition: opacity 130ms cubic-bezier(0.22, 1, 0.36, 1), transform 130ms cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0s;
		}
		@media (hover: none) {
			.tui-tooltip {
				display: none;
			}
		}
	`;
}

/**
 * Inject shared Thymer UI CSS once per document (deduplicated across multiple plugins).
 * @param {any} [ui]
 */
export function ensureThymerUIStyles(ui = null) {
	if (typeof document !== 'undefined') {
		const css = buildThymerUICSS();
		let style = document.getElementById(STYLE_ELEMENT_ID);
		if (!style) {
			style = document.createElement('style');
			style.id = STYLE_ELEMENT_ID;
			document.head?.appendChild?.(style);
		}
		if (style.textContent !== css) {
			style.textContent = css;
		}
		ensureThymerTooltip();
		return;
	}
	if (ui && typeof ui.injectCSS === 'function') {
		ui.injectCSS(buildThymerUICSS());
	}
}
