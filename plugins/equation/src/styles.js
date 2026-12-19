// =============================================================================
// CSS 100% ADAPTÁVEL A QUALQUER TEMA DO THYMER (CLARO OU ESCURO)
// Usa exclusivamente os tokens CSS nativos do Thymer (--panel-bg-color,
// --side-bg-color, --cards-bg, --divider-color, --text-default, --text-muted,
// --input-*, --button-primary-*, --selection-*, --font-sans, --font-mono, etc.)
// =============================================================================

export function buildCSS() {
	return /* css */ `
		body.teq-editing-active .listview-caret-self {
			opacity: 0 !important;
			visibility: hidden !important;
			pointer-events: none !important;
		}

		/* Transição sincronizada de altura e deslocamento vertical do cursor ao entrar/sair de blocos maiores */
		div.listview-caret-self {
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

		a[href^="https://thymer.eq/#"]:not([data-teq-rendered="1"]) {
			color: transparent !important;
			background: transparent !important;
		}

		.teq-inline:hover {
			background-color: var(--cards-hover-bg, color-mix(in srgb, var(--text-default, currentColor) 8%, transparent)) !important;
			text-decoration: none !important;
		}

		.teq-inline:not(.teq-empty):not(.teq-invalid):not(.teq-scroll):hover,
		.teq-inline.teq-editing:not(.teq-empty):not(.teq-invalid):not(.teq-scroll) {
			padding-right: 0.25em !important;
			margin-right: -0.25em !important;
		}

		/* Chip de edição estritamente limitado ao conteúdo (como @ e /) */
		.teq-inline.teq-editing {
			background-color: var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default, currentColor) 12%, transparent)) !important;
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
			background: var(--cards-bg, var(--panel-bg-color, var(--color-bg-800)));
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
			min-height: 28px;
			max-height: 180px;
			padding: 4px 8px;
			margin: 0;
			border: none;
			outline: none;
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 13.5px;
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
			caret-color: var(--color-primary-500, var(--text-default));
			user-select: text;
			-webkit-user-select: text;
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
			height: 30px;
			padding: 0 12px;
			border: 1px solid var(--button-primary-border-color, transparent);
			border-radius: var(--button-radius, var(--radius-normal, 5px));
			background: var(--button-primary-bg-color, var(--color-primary-500));
			color: var(--button-primary-fg-color, var(--color-primary-text-100, #ffffff));
			font-family: inherit;
			font-size: 12.5px;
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
		.teq-done-btn:disabled { opacity: 0.4; cursor: not-allowed; }

		.teq-error-box {
			margin-top: 6px;
			padding: 3px 6px 2px;
			color: var(--enum-red-fg, #e5484d);
			font-size: 12px;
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
			background: var(--cards-bg, var(--panel-bg-color, var(--color-bg-800)));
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
			font-size: 11px;
			color: var(--text-muted);
		}

		.teq-ac-item {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			width: 100%;
			padding: 5px 8px;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: inherit;
			font-size: 12.5px;
			cursor: pointer;
			text-align: left;
			box-sizing: border-box;
			transition: background-color 75ms ease;
		}

		.teq-ac-item:hover:not(.teq-ac-selected) {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 8%, transparent)));
		}

		.teq-ac-item.teq-ac-selected {
			background: var(--color-primary-500, var(--button-primary-bg-color));
			color: var(--color-primary-text-100, var(--button-primary-fg-color, #ffffff));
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
			padding: 10px 12px;
			border-radius: var(--modal-radius, 8px);
			background: var(--cards-bg, var(--panel-bg-color, var(--color-bg-800)));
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
			font-size: 12.5px;
			font-weight: 600;
			color: var(--color-primary-500, var(--link-color));
			word-break: break-all;
		}

		.teq-doc-badge {
			font-size: 10px;
			padding: 1px 6px;
			border-radius: 99px;
			background: var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 10%, transparent));
			color: var(--text-muted);
			flex-shrink: 0;
		}

		.teq-doc-desc {
			font-size: 12px;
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
			font-size: 11px;
			color: var(--text-muted);
			word-break: break-all;
		}

		/* ====== Modal de Configurações (Layout 2 colunas fiel ao Settings do Thymer) ====== */
		.teq-modal-backdrop {
			position: fixed;
			inset: 0;
			z-index: 10010;
			background: color-mix(in srgb, #000 48%, transparent);
			backdrop-filter: blur(2px);
			display: flex;
			align-items: center;
			justify-content: center;
			padding: 24px;
			box-sizing: border-box;
			user-select: none;
			-webkit-user-select: none;
		}

		.teq-settings-shell {
			width: 820px;
			max-width: 96vw;
			height: 580px;
			max-height: 88vh;
			display: flex;
			border-radius: var(--modal-radius, 10px);
			background: var(--panel-bg-color, var(--cards-bg));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			box-shadow: 0 24px 64px color-mix(in srgb, #000 42%, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			font-weight: var(--font-weight-normal, 400);
			overflow: hidden;
		}

		/* Coluna esquerda: Sidebar de navegação igual ao Settings nativo */
		.teq-settings-nav {
			width: 215px;
			flex-shrink: 0;
			display: flex;
			flex-direction: column;
			background: var(--side-bg-color, var(--cards-bg));
			color: var(--side-fg-color, var(--text-default));
			border-right: 1px solid var(--sidebar-divider-color, var(--divider-color));
			padding: 16px 12px 14px;
			box-sizing: border-box;
			overflow-y: auto;
		}

		.teq-settings-brand {
			display: flex;
			align-items: center;
			gap: 8px;
			font-size: 15px;
			font-weight: 600;
			padding: 2px 6px 12px;
			color: var(--text-default);
		}

		.teq-settings-search {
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
		.teq-settings-search:focus {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
		}
		.teq-settings-search::placeholder {
			color: var(--text-muted);
		}

		.teq-nav-group {
			font-size: 11px;
			font-weight: 500;
			color: var(--text-muted);
			padding: 8px 8px 4px;
		}

		.teq-nav-btn {
			display: flex;
			align-items: center;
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

		.teq-nav-btn:hover {
			background: var(--sidebar-bg-hover, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 8%, transparent)));
			color: var(--sidebar-fg-hover, var(--text-default));
		}

		.teq-nav-btn.teq-nav-active {
			background: var(--sidebar-bg-hover, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 12%, transparent)));
			color: var(--text-default);
			font-weight: 500;
		}

		/* Coluna direita: Área de conteúdo + footer fixo */
		.teq-settings-main {
			flex: 1;
			min-width: 0;
			display: flex;
			flex-direction: column;
			position: relative;
			background: var(--panel-bg-color, var(--cards-bg));
		}

		.teq-settings-close {
			position: absolute;
			top: 12px;
			right: 12px;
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
		.teq-settings-close:hover {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 8%, transparent)));
			color: var(--text-default);
		}

		.teq-settings-scroll {
			flex: 1;
			overflow-y: auto;
			padding: 24px 28px 20px;
			box-sizing: border-box;
		}

		.teq-page-title {
			font-size: 20px;
			font-weight: 600;
			margin: 0 0 6px;
			color: var(--text-default);
		}

		.teq-page-desc {
			font-size: 13px;
			line-height: 1.5;
			color: var(--text-muted);
			margin: 0 0 20px;
		}

		.teq-field-label {
			font-size: 12.5px;
			font-weight: 500;
			color: var(--text-default);
			margin: 0 0 8px;
		}

		.teq-field-block {
			margin-bottom: 20px;
		}

		/* Radio/Option Cards (estilo Auto / Light / Dark e Minimal / Medium / High do Settings nativo) */
		.teq-option-grid {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 8px;
		}

		.teq-option-card {
			display: flex;
			align-items: center;
			gap: 10px;
			padding: 10px 12px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid var(--divider-color, var(--cards-border-color));
			background: var(--cards-bg, transparent);
			color: var(--text-default);
			font-family: inherit;
			font-size: 13px;
			text-align: left;
			cursor: pointer;
			transition: border-color 90ms ease, background-color 90ms ease;
		}

		.teq-option-card:hover {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 5%, transparent));
		}

		.teq-option-card.teq-option-active {
			border-color: var(--color-primary-500);
			box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-primary-500) 40%, transparent);
		}

		.teq-radio-dot {
			width: 14px;
			height: 14px;
			border-radius: 50%;
			border: 1.5px solid var(--text-muted);
			display: inline-flex;
			align-items: center;
			justify-content: center;
			flex-shrink: 0;
			box-sizing: border-box;
		}

		.teq-option-card.teq-option-active .teq-radio-dot {
			border-color: var(--color-primary-500);
		}

		.teq-option-card.teq-option-active .teq-radio-dot::after {
			content: '';
			width: 7px;
			height: 7px;
			border-radius: 50%;
			background: var(--color-primary-500);
		}

		.teq-list-rows {
			display: flex;
			flex-direction: column;
			gap: 8px;
		}

		.teq-kv-row {
			display: flex;
			align-items: center;
			gap: 8px;
		}

		.teq-input {
			flex: 1;
			min-width: 0;
			padding: 7px 10px;
			border-radius: var(--radius-normal, 5px);
			border: var(--input-border, 1px solid var(--thin-divider-color, var(--divider-color)));
			background: var(--input-bg-color, var(--cards-bg));
			color: var(--input-fg-color, var(--text-default));
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 12.5px;
			outline: none;
			user-select: text;
			-webkit-user-select: text;
		}
		.teq-input:focus {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
		}
		.teq-input::placeholder {
			color: var(--text-muted);
		}

		.teq-small-btn {
			padding: 6px 11px;
			border-radius: var(--button-radius, var(--radius-normal, 5px));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			background: var(--cards-bg, transparent);
			color: var(--text-default);
			font-family: inherit;
			font-size: 12.5px;
			cursor: pointer;
			transition: background-color 80ms ease;
		}
		.teq-small-btn:hover {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 8%, transparent)));
		}

		.teq-link-btn {
			padding: 6px 10px;
			border: none;
			border-radius: var(--button-radius, var(--radius-normal, 5px));
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 12.5px;
			cursor: pointer;
		}
		.teq-link-btn:hover {
			color: var(--text-default);
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 6%, transparent));
		}

		/* Editor de Preâmbulo com gutter de números de linha (igual ao Keyboard Shortcuts em 00:21) */
		.teq-code-editor {
			display: flex;
			border-radius: var(--radius-normal, 6px);
			border: var(--input-border, 1px solid var(--thin-divider-color, var(--divider-color)));
			background: var(--input-bg-color, var(--cards-bg));
			overflow: hidden;
			min-height: 290px;
		}
		.teq-code-editor:focus-within {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
		}

		.teq-code-gutter {
			width: 38px;
			padding: 10px 8px 10px 0;
			text-align: right;
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 12.5px;
			line-height: 1.55;
			color: var(--text-muted);
			opacity: 0.6;
			border-right: 1px solid var(--thin-divider-color, var(--divider-color));
			user-select: none;
			flex-shrink: 0;
			box-sizing: border-box;
		}

		.teq-preamble-ta {
			flex: 1;
			width: 100%;
			min-height: 290px;
			padding: 10px 12px;
			border: none;
			background: transparent;
			color: var(--input-fg-color, var(--text-default));
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 12.5px;
			line-height: 1.55;
			resize: none;
			box-sizing: border-box;
			outline: none;
			user-select: text;
			-webkit-user-select: text;
		}

		.teq-empty-hint {
			padding: 16px;
			border-radius: var(--radius-normal, 6px);
			border: 1px dashed var(--divider-color);
			color: var(--text-muted);
			font-size: 12.5px;
			line-height: 1.5;
			margin-bottom: 10px;
		}

		.teq-settings-foot {
			display: flex;
			align-items: center;
			justify-content: flex-end;
			gap: 10px;
			padding: 12px 24px 16px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
		}

		/* ====== Responsividade Mobile (<= 640px) ====== */
		@media (max-width: 640px) {
			.teq-ac-container {
				flex-direction: column;
				max-width: calc(100vw - 20px);
			}
			.teq-ac-menu {
				width: min(280px, calc(100vw - 20px));
				max-height: 180px;
			}
			.teq-ac-doc {
				width: min(280px, calc(100vw - 20px));
				max-height: 160px;
				overflow-y: auto;
			}
			.teq-modal-backdrop {
				padding: 12px;
			}
			.teq-settings-shell {
				flex-direction: column;
				width: 100%;
				max-width: 100%;
				height: 86vh;
				max-height: 86vh;
			}
			.teq-settings-nav {
				width: 100%;
				border-right: none;
				border-bottom: 1px solid var(--sidebar-divider-color, var(--divider-color));
				padding: 12px 12px 8px;
				max-height: 36%;
			}
			.teq-settings-brand {
				padding: 0 4px 8px;
			}
			.teq-settings-search {
				margin-bottom: 8px;
			}
			.teq-nav-list {
				display: flex;
				flex-wrap: wrap;
				gap: 4px;
			}
			.teq-nav-group {
				display: none;
			}
			.teq-nav-btn {
				width: auto;
				margin-bottom: 0;
				padding: 5px 9px;
				font-size: 12px;
			}
			.teq-settings-scroll {
				padding: 16px 16px 14px;
			}
			.teq-option-grid {
				grid-template-columns: 1fr;
			}
			.teq-kv-row {
				flex-wrap: wrap;
			}
			.teq-settings-foot {
				padding: 10px 16px 12px;
			}
		}
	`;
}

