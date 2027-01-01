// =============================================================================
// CSS 100% ADAPTÁVEL A QUALQUER TEMA DO THYMER (CLARO OU ESCURO)
// Usa exclusivamente os tokens CSS nativos do Thymer (--panel-bg-color,
// --side-bg-color, --cards-bg, --divider-color, --text-default, --text-muted,
// --input-*, --button-primary-*, --selection-*, --font-sans, --font-mono, etc.)
// =============================================================================

import { buildThymerUICSS } from '../../../shared/thymer-ui/index.js';

export function buildCSS() {
	return buildThymerUICSS() + /* css */ `
		body.teq-editing-active .listview-caret-self:not(.teq-caret) {
			opacity: 0 !important;
			visibility: hidden !important;
			pointer-events: none !important;
		}

		/* Transição sincronizada de altura e deslocamento vertical do cursor nativo ao entrar/sair de blocos maiores */
		div.listview-caret-self:not(.teq-caret) {
			transition: rotate 0.1s ease-in-out, height 90ms cubic-bezier(0.2, 0.9, 0.3, 1), margin-top 90ms cubic-bezier(0.2, 0.9, 0.3, 1) !important;
		}

		/* ====== Equação Inline/Bloco (inline-block único de 1 linha com limite da página + scroll horizontal quando longa) ====== */
		a[href^="https://thymer.eq/#"],
		.teq-inline {
			display: inline-block !important;
			vertical-align: baseline;
			max-width: 100% !important;
			box-sizing: border-box !important;
			padding: 0 !important;
			margin: 0 !important;
			border-radius: 3px;
			border: none !important;
			box-shadow: none !important;
			text-decoration: none !important;
			cursor: pointer !important;
			color: inherit !important;
			font-family: inherit;
			font-size: 1em;
			line-height: 1.35;
			white-space: nowrap !important;
			background: transparent !important;
			transition: none !important;
			user-select: none !important;
			-webkit-user-select: none !important;
		}

		.teq-inline * {
			user-select: none !important;
			-webkit-user-select: none !important;
		}

		a[href^="https://thymer.eq/#"]:not(.teq-inline) {
			color: transparent !important;
			font-size: 0 !important;
			line-height: 0 !important;
		}

		a[href^="https://thymer.eq/#"]:not([data-teq-rendered="1"]) {
			color: transparent !important;
			background: transparent !important;
		}

		.teq-inline:hover {
			background-color: var(--cards-hover-bg, color-mix(in srgb, var(--text-default, currentColor) 8%, transparent)) !important;
			box-shadow: 0 0 0 2px var(--cards-hover-bg, color-mix(in srgb, var(--text-default, currentColor) 8%, transparent)) !important;
			text-decoration: none !important;
		}

		/* Chip de edição estritamente limitado ao conteúdo (zero shift horizontal no hover/edição) */
		.teq-inline.teq-editing {
			background-color: var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default, currentColor) 12%, transparent)) !important;
			box-shadow: none !important;
			color: var(--text-default, inherit) !important;
		}

		.teq-inline.teq-empty {
			display: inline-flex !important;
			align-items: baseline;
			gap: 4px;
			background-color: var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default, currentColor) 10%, transparent)) !important;
			color: var(--text-muted, inherit) !important;
			padding: 0 3px !important;
			font-size: 0.92em;
		}

		.teq-inline.teq-invalid {
			display: inline-flex !important;
			align-items: baseline;
			gap: 4px;
			background-color: var(--enum-red-bg, color-mix(in srgb, #e5484d 16%, transparent)) !important;
			box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--enum-red-fg, #e5484d) 36%, transparent) !important;
			color: var(--enum-red-fg, #e5484d) !important;
			padding: 0 3px !important;
			font-size: 0.92em;
			font-weight: 500;
		}

		.teq-inline.teq-block {
			padding: 2px 0 !important;
		}

		/* Equação mais larga que a página: mantém o mesmo bloco inline de 1 linha com scroll horizontal
		   ultrafiníssimo (3px) que só aparece no hover SEM layout shift + fade dinâmico nas bordas */
		.teq-inline.teq-scroll {
			overflow-x: auto !important;
			overflow-y: hidden !important;
			vertical-align: middle !important;
		}
		.teq-inline.teq-scroll::-webkit-scrollbar {
			height: 3px;
		}
		.teq-inline.teq-scroll::-webkit-scrollbar-track {
			background: transparent;
		}
		.teq-inline.teq-scroll::-webkit-scrollbar-thumb {
			background: transparent;
			border-radius: 999px;
			transition: background-color 140ms ease;
		}
		.teq-inline.teq-scroll:hover::-webkit-scrollbar-thumb,
		.teq-inline.teq-scroll.teq-editing::-webkit-scrollbar-thumb {
			background: color-mix(in srgb, var(--text-muted, currentColor) 32%, transparent);
		}
		.teq-inline.teq-scroll::-webkit-scrollbar-thumb:hover {
			background: color-mix(in srgb, var(--text-default, currentColor) 52%, transparent);
		}
		@supports not selector(::-webkit-scrollbar) {
			.teq-inline.teq-scroll {
				scrollbar-width: thin;
				scrollbar-color: transparent transparent;
			}
			.teq-inline.teq-scroll:hover,
			.teq-inline.teq-scroll.teq-editing {
				scrollbar-color: color-mix(in srgb, var(--text-muted, currentColor) 32%, transparent) transparent;
			}
		}

		/* Fade lateral (mask-image) adaptativo a qualquer tema indicando conteúdo oculto à esquerda e/ou direita */
		.teq-inline.teq-scroll.teq-fade-right:not(.teq-fade-left) {
			-webkit-mask-image: linear-gradient(to right, #000 0, #000 calc(100% - 28px), transparent 100%);
			mask-image: linear-gradient(to right, #000 0, #000 calc(100% - 28px), transparent 100%);
		}
		.teq-inline.teq-scroll.teq-fade-left:not(.teq-fade-right) {
			-webkit-mask-image: linear-gradient(to right, transparent 0, #000 28px, #000 100%);
			mask-image: linear-gradient(to right, transparent 0, #000 28px, #000 100%);
		}
		.teq-inline.teq-scroll.teq-fade-left.teq-fade-right {
			-webkit-mask-image: linear-gradient(to right, transparent 0, #000 28px, #000 calc(100% - 28px), transparent 100%);
			mask-image: linear-gradient(to right, transparent 0, #000 28px, #000 calc(100% - 28px), transparent 100%);
		}

		.teq-anchor {
			display: inline !important;
			font-family: inherit !important;
			font-size: 1em !important;
			line-height: inherit !important;
			vertical-align: baseline !important;
			pointer-events: none !important;
		}

		.teq-icon {
			display: inline-block;
			flex-shrink: 0;
			vertical-align: -0.14em;
			opacity: 0.88;
		}

		/* Herança total da fonte ativa do Thymer no KaTeX */
		.teq-inline .katex {
			font-family: inherit !important;
			font-size: 1.02em !important;
			font-weight: inherit;
			color: inherit !important;
		}
		.teq-inline .katex .katex-html {
			color: inherit !important;
		}
		.teq-inline .katex .mathnormal,
		.teq-inline .katex .mathit { font-family: inherit !important; font-style: italic; }
		.teq-inline .katex .mathrm,
		.teq-inline .katex .mathsf,
		.teq-inline .katex .mathbf,
		.teq-inline .katex .text,
		.teq-inline .katex .textrm,
		.teq-inline .katex .textsf,
		.teq-inline .katex .textbf,
		.teq-inline .katex .textit { font-family: inherit !important; }
		.teq-inline .katex .mathtt,
		.teq-inline .katex .texttt { font-family: var(--font-mono, ui-monospace, monospace) !important; }

		/* ====== Popover Nativo (100% dinâmico com o tema ativo do Thymer) ====== */
		.teq-popover {
			position: fixed;
			z-index: 9999;
			width: 448px;
			max-width: calc(100vw - 24px);
			padding: 6px;
			border-radius: var(--modal-radius, 8px);
			background: var(--cmdpal-bg-color, var(--cards-bg, var(--panel-bg-color)));
			border: 1px solid var(--divider-color, var(--cards-border-color, currentColor));
			box-shadow: 0 12px 32px color-mix(in srgb, #000 32%, transparent), 0 2px 8px color-mix(in srgb, #000 16%, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			font-weight: var(--font-weight-normal, 400);
			box-sizing: border-box;
			user-select: none;
			-webkit-user-select: none;
			animation: teq-fade-in 85ms cubic-bezier(0.2, 0.9, 0.3, 1);
		}

		@keyframes teq-fade-in {
			from { opacity: 0; transform: translateY(-3px); }
			to { opacity: 1; transform: translateY(0); }
		}

		.teq-popover-row {
			display: flex;
			align-items: flex-start;
			gap: 6px;
		}

		.teq-editor-wrap {
			position: relative;
			flex: 1;
			min-width: 0;
			border-radius: var(--radius-normal, 5px);
			background: var(--input-bg-color, var(--panel-bg-color, var(--color-bg-900)));
			border: var(--input-border, 1px solid var(--thin-divider-color, var(--divider-color)));
			transition: border-color 110ms ease;
		}

		.teq-editor-wrap:focus-within {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
		}

		.teq-hl-backdrop,
		.teq-textarea {
			width: 100%;
			min-height: 30px;
			max-height: 180px;
			padding: 4px 8px;
			margin: 0;
			border: none;
			outline: none;
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: var(--text-size-small, 14px);
			line-height: 1.48;
			letter-spacing: normal;
			tab-size: 2;
			white-space: pre-wrap;
			word-wrap: break-word;
			overflow-wrap: break-word;
			box-sizing: border-box;
		}

		.teq-hl-backdrop {
			position: absolute;
			inset: 0;
			pointer-events: none;
			overflow: hidden;
			color: var(--input-fg-color, var(--text-default));
		}

		/* Syntax highlighting adaptativo para temas claros e escuros usando variáveis do Thymer */
		.teq-hl-cmd { color: var(--color-primary-500, var(--link-color)); font-weight: 500; }
		.teq-hl-brace { color: var(--enum-orange-fg, var(--enum-yellow-fg, color-mix(in srgb, var(--text-default) 72%, #d97706))); }
		.teq-hl-op { color: var(--enum-cyan-fg, var(--enum-blue-fg, color-mix(in srgb, var(--text-default) 72%, #0891b2))); }
		.teq-hl-num { color: var(--enum-green-fg, color-mix(in srgb, var(--text-default) 72%, #16a34a)); }
		.teq-hl-comment { color: var(--text-muted); font-style: italic; }

		.teq-textarea {
			position: relative;
			display: block;
			resize: none;
			overflow-y: auto;
			background: transparent;
			color: transparent;
			-webkit-text-fill-color: transparent;
			caret-color: transparent !important;
			user-select: text;
			-webkit-user-select: text;
		}

		.teq-caret-mirror {
			visibility: hidden !important;
			pointer-events: none !important;
			z-index: 0;
		}

		.teq-caret-anchor {
			display: inline-block;
			width: 0;
		}

		.teq-caret-layer {
			position: absolute;
			inset: 0;
			pointer-events: none;
			z-index: 3;
			overflow: hidden;
		}

		.teq-caret {
			position: absolute;
			pointer-events: none;
			z-index: 3;
			margin: 0;
			box-sizing: border-box;
			display: none;
			transition: left 55ms cubic-bezier(0.2, 0.9, 0.3, 1), top 55ms cubic-bezier(0.2, 0.9, 0.3, 1), height 55ms cubic-bezier(0.2, 0.9, 0.3, 1), rotate 0.1s ease-in-out;
		}

		@media (prefers-reduced-motion: reduce) {
			.teq-caret {
				transition: none !important;
				animation: none !important;
			}
		}

		/* Seleção 100% legível e sincronizada com o tema atual (--selection-bg / --selection-fg) */
		.teq-textarea::selection {
			background: var(--selection-bg, var(--color-primary-500)) !important;
			color: var(--selection-fg, var(--color-primary-text-100, #ffffff)) !important;
			-webkit-text-fill-color: var(--selection-fg, var(--color-primary-text-100, #ffffff)) !important;
		}

		.teq-textarea::placeholder {
			color: var(--text-muted);
			-webkit-text-fill-color: var(--text-muted);
			opacity: 0.72;
		}

		.teq-done-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			gap: 5px;
			height: 32px;
			padding: 0 12px;
			box-sizing: border-box;
			border: 1px solid var(--button-primary-border-color, transparent);
			border-radius: var(--button-radius, var(--radius-normal, 5px));
			background: var(--button-primary-bg-color, var(--color-primary-500));
			color: var(--button-primary-fg-color, var(--color-primary-text-100, #ffffff));
			font-family: inherit;
			font-size: var(--text-size-small, 13.5px);
			font-weight: 500;
			cursor: pointer;
			flex-shrink: 0;
			transition: background-color 100ms ease, border-color 100ms ease, opacity 100ms ease;
			white-space: nowrap;
		}

		.teq-done-btn:hover:not(:disabled) {
			background: var(--button-primary-bg-hover-color, var(--color-primary-400, var(--button-primary-bg-color)));
			border-color: var(--button-primary-border-hover-color, var(--button-primary-border-color, transparent));
		}
		.teq-done-btn:focus-visible,
		.teq-mobile-key:focus-visible {
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 2px;
		}
		.teq-done-btn:disabled { opacity: 0.4; cursor: not-allowed; }

		.teq-error-box {
			margin-top: 6px;
			padding: 3px 6px 2px;
			color: var(--enum-red-fg, #e5484d);
			font-size: 13px;
			line-height: 1.45;
			word-break: break-word;
		}
		.teq-error-box strong { font-weight: 600; }
		.teq-error-link {
			color: var(--enum-red-fg, #e5484d);
			text-decoration: underline;
			text-underline-offset: 2px;
			margin-left: 4px;
		}

		/* ====== Autocomplete + Painel Lateral de Documentação ====== */
		.teq-ac-container {
			position: fixed;
			z-index: 10000;
			display: flex;
			align-items: flex-start;
			gap: 6px;
			user-select: none;
			-webkit-user-select: none;
		}

		.teq-ac-menu {
			width: 280px;
			max-height: 256px;
			overflow-y: auto;
			padding: 5px;
			border-radius: var(--modal-radius, 8px);
			background: var(--cmdpal-bg-color, var(--cards-bg, var(--panel-bg-color)));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			box-shadow: 0 12px 32px color-mix(in srgb, #000 32%, transparent), 0 2px 8px color-mix(in srgb, #000 16%, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			box-sizing: border-box;
		}

		.teq-ac-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			padding: 3px 8px 5px;
			font-size: 12px;
			color: var(--text-muted);
		}

		.teq-ac-item {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			width: 100%;
			padding: 6px 8px;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: inherit;
			font-size: var(--text-size-small, 14px);
			cursor: pointer;
			text-align: left;
			box-sizing: border-box;
			transition: background-color 75ms ease;
		}

		.teq-ac-item:hover:not(.teq-ac-selected) {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 8%, transparent)));
		}

		.teq-ac-item.teq-ac-selected {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500, var(--button-primary-bg-color)));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, var(--color-primary-text-100, #ffffff)));
		}

		.teq-ac-left {
			display: flex;
			align-items: baseline;
			gap: 2px;
			min-width: 0;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.teq-ac-cmd {
			font-family: var(--font-mono, ui-monospace, monospace);
			font-weight: 500;
		}

		.teq-ac-args {
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 11px;
			opacity: 0.62;
		}

		.teq-ac-item.teq-ac-selected .teq-ac-args,
		.teq-ac-item.teq-ac-selected .teq-ac-cat {
			opacity: 0.88;
		}

		.teq-ac-cat {
			font-size: 10.5px;
			color: var(--text-muted);
			flex-shrink: 0;
		}
		.teq-ac-item.teq-ac-selected .teq-ac-cat { color: inherit; }

		.teq-ac-doc {
			width: 248px;
			max-height: 256px;
			overflow-y: auto;
			padding: 10px 12px;
			border-radius: var(--modal-radius, 8px);
			background: var(--cmdpal-bg-color, var(--cards-bg, var(--panel-bg-color)));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			box-shadow: 0 12px 32px color-mix(in srgb, #000 32%, transparent), 0 2px 8px color-mix(in srgb, #000 16%, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			box-sizing: border-box;
		}

		.teq-doc-header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 6px;
			margin-bottom: 6px;
		}

		.teq-doc-sig {
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: var(--text-size-small, 14px);
			font-weight: 600;
			color: var(--color-primary-500, var(--link-color));
			word-break: break-all;
		}

		.teq-doc-badge {
			font-size: 11px;
			padding: 2px 7px;
			border-radius: 99px;
			background: var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 10%, transparent));
			color: var(--text-muted);
			flex-shrink: 0;
		}

		.teq-doc-desc {
			font-size: 13px;
			line-height: 1.45;
			color: var(--text-muted);
			margin-bottom: 8px;
		}

		.teq-doc-preview {
			padding: 8px;
			border-radius: var(--radius-normal, 5px);
			background: var(--input-bg-color, var(--panel-bg-color));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			display: flex;
			align-items: center;
			justify-content: center;
			min-height: 30px;
			margin-bottom: 6px;
			overflow-x: auto;
		}

		.teq-doc-code {
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 12.5px;
			color: var(--text-muted);
			word-break: break-all;
		}

		.teq-mobile-bar {
			display: none;
			align-items: center;
			gap: 5px;
			margin-top: 6px;
			padding-top: 6px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
			overflow-x: auto;
			-webkit-overflow-scrolling: touch;
			scrollbar-width: none;
		}
		.teq-mobile-bar::-webkit-scrollbar {
			display: none;
		}

		.teq-mobile-key {
			flex-shrink: 0;
			min-width: 34px;
			height: 30px;
			padding: 0 8px;
			border-radius: var(--radius-normal, 5px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--input-bg-color, var(--panel-bg-color));
			color: var(--text-default);
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 13px;
			font-weight: 500;
			cursor: pointer;
			display: inline-flex;
			align-items: center;
			justify-content: center;
		}

		.teq-mobile-key:active {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, #ffffff);
		}

		.teq-macro-key { max-width: 160px; }
		.teq-env-name { max-width: 130px; }
		.teq-counter-init { max-width: 110px; }
		.teq-preamble-editor { height: min(420px, 52vh); }

		/* ====== Responsividade Mobile do Popover & Autocomplete ====== */
		@media (max-width: 640px) {
			.teq-modal-backdrop .tui-native-row {
				flex-wrap: wrap;
			}
			.teq-macro-key,
			.teq-env-name,
			.teq-counter-init {
				max-width: none;
				flex: 1 1 120px;
			}
			.teq-preamble-editor {
				height: min(360px, 44dvh);
			}
		}

		@media (hover: none), (max-width: 640px) {
			.teq-popover {
				width: min(448px, calc(100vw - 16px));
				max-width: calc(100vw - 16px);
				padding: 8px;
			}
			.teq-hl-backdrop,
			.teq-textarea {
				font-size: 16px;
				min-height: 46px;
				padding: 6px 10px;
			}
			.teq-done-btn {
				align-self: flex-start;
				width: 44px;
				height: 48px;
				padding: 0;
				font-size: 20px;
			}
			.teq-done-label { display: none; }
			.teq-textarea {
				color: var(--input-fg-color, var(--text-default, CanvasText));
				-webkit-text-fill-color: var(--input-fg-color, var(--text-default, CanvasText));
				caret-color: var(--input-fg-color, var(--text-default, CanvasText)) !important;
			}
			.teq-caret-layer { display: none; }
			/* Keep text, native selection and caret on the same wrapping layout. */
			.teq-hl-backdrop { display: none; }
			.teq-mobile-bar {
				display: flex;
				gap: 6px;
				margin-top: 8px;
				padding-top: 8px;
				padding-bottom: 2px;
				touch-action: pan-x;
			}
			.teq-mobile-key {
				min-width: 44px;
				height: 40px;
				padding: 0 11px;
				font-size: 16px;
				border-radius: var(--radius-normal, 6px);
				touch-action: pan-x;
			}
			.teq-ac-container {
				flex-direction: column;
				max-width: calc(100vw - 16px);
			}
			.teq-ac-menu {
				width: min(320px, calc(100vw - 16px));
				max-height: 180px;
			}
			.teq-ac-item {
				padding: 9px 10px;
				font-size: 14px;
			}
			.teq-ac-doc {
				display: none;
			}
		}

		@media (prefers-reduced-motion: reduce) {
			.teq-popover {
				animation: none !important;
			}
			div.listview-caret-self,
			.teq-editor-wrap,
			.teq-done-btn,
			.teq-ac-item,
			.teq-inline.teq-scroll::-webkit-scrollbar-thumb {
				transition: none !important;
			}
		}
	`;
}

