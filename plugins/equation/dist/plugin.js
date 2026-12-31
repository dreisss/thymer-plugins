var plugins = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // plugins/equation/src/plugin.js
  var plugin_exports = {};
  __export(plugin_exports, {
    Plugin: () => Plugin
  });

  // shared/thymer-ui/tooltip.js
  var PLUGIN_SCOPE_SELECTOR = ".tht-container, .tht-sched, .tht-sched-shell, .tui-backdrop, .tui-popover, .teq-popover, .teq-ac-container, [data-tui-root]";
  var TRUNCATABLE_SELECTOR = ".tht-habit-name, .tht-sched-event-title > span, .tht-sched-block-title > span, .tht-sched-month-item-lbl, .tht-list-item-name";
  var GLOBAL_STATE_KEY = "__thymerSharedTooltipV1";
  var TOOLTIP_VERSION = 6;
  var INITIAL_HOVER_DELAY_MS = 350;
  var WARM_WINDOW_MS = 450;
  function getGlobalState() {
    if (typeof window === "undefined") return null;
    if (!window[GLOBAL_STATE_KEY]) {
      window[GLOBAL_STATE_KEY] = {
        initialized: false,
        version: 0,
        el: null,
        target: null,
        hoverTimer: null,
        pendingTarget: null,
        lastShownAt: 0,
        lastHiddenAt: 0
      };
    }
    return window[GLOBAL_STATE_KEY];
  }
  __name(getGlobalState, "getGlobalState");
  function clearHoverTimer(state) {
    if (state?.hoverTimer) {
      clearTimeout(state.hoverTimer);
      state.hoverTimer = null;
    }
    if (state) state.pendingTarget = null;
  }
  __name(clearHoverTimer, "clearHoverTimer");
  function hideThymerTooltip() {
    const state = getGlobalState();
    if (!state) return;
    clearHoverTimer(state);
    if (state.target) state.lastHiddenAt = Date.now();
    state.target = null;
    if (state.el) {
      state.el.classList.remove("is-visible");
      state.el.style.opacity = "";
      state.el.style.visibility = "";
    }
  }
  __name(hideThymerTooltip, "hideThymerTooltip");
  function getVisibleButtonText(btn) {
    if (!btn || btn.tagName !== "BUTTON") return "";
    const lblEl = btn.querySelector?.(".tui-btn-lbl");
    if (lblEl) {
      if (typeof getComputedStyle === "function" && getComputedStyle(lblEl).display === "none") return "";
      return lblEl.textContent?.trim() || "";
    }
    let text = "";
    const walk = /* @__PURE__ */ __name((node) => {
      for (const child of node.childNodes || []) {
        if (child.nodeType === 3) {
          text += child.nodeValue || "";
        } else if (child.nodeType === 1) {
          const tag = child.tagName;
          if (tag === "I" || tag === "SVG" || child.getAttribute?.("aria-hidden") === "true") continue;
          if (typeof getComputedStyle === "function" && getComputedStyle(child).display === "none") continue;
          walk(child);
        }
      }
    }, "walk");
    walk(btn);
    return text.trim();
  }
  __name(getVisibleButtonText, "getVisibleButtonText");
  function resolveTooltipCandidate(startNode) {
    if (typeof Element === "undefined" || !(startNode instanceof Element)) return null;
    if (!startNode.closest(PLUGIN_SCOPE_SELECTOR)) return null;
    const explicit = startNode.closest("[data-tooltip], [title]");
    if (explicit && explicit.closest(PLUGIN_SCOPE_SELECTOR)) {
      if (explicit.hasAttribute("title")) {
        const nat = explicit.getAttribute("title");
        if (nat) {
          explicit.dataset.tooltip = nat;
          explicit.removeAttribute("title");
        }
      }
      if (explicit.dataset.tooltip) {
        return {
          target: explicit,
          resolve: /* @__PURE__ */ __name(() => {
            const txt = explicit.dataset.tooltip?.trim();
            if (!txt) return null;
            if (explicit.tagName === "BUTTON") {
              const visibleText = getVisibleButtonText(explicit);
              if (/\p{L}/u.test(visibleText) && explicit.scrollWidth <= explicit.clientWidth) {
                return null;
              }
            }
            return { target: explicit, text: txt };
          }, "resolve")
        };
      }
    }
    const nameEl = startNode.closest(TRUNCATABLE_SELECTOR) || startNode.closest(".tht-sched-event, .tht-sched-month-item")?.querySelector(".tht-sched-event-title > span, .tht-sched-month-item-lbl");
    if (nameEl) {
      return {
        target: nameEl,
        resolve: /* @__PURE__ */ __name(() => {
          const parentCard = nameEl.closest(".tht-card, .tht-sched-block, .tht-sched-event, .tht-sched-month-item");
          const titleWrap = nameEl.closest(".tht-sched-event-title");
          const hiddenByCompact = parentCard && (parentCard.classList.contains("is-no-name") || parentCard.classList.contains("is-ctrl-only"));
          const isOverflowing = nameEl.scrollWidth > nameEl.clientWidth || titleWrap && titleWrap.scrollWidth > titleWrap.clientWidth || parentCard && parentCard.scrollWidth > parentCard.clientWidth;
          if (hiddenByCompact || isOverflowing) {
            const txt = nameEl.textContent?.trim();
            if (txt) return { target: nameEl, text: txt };
          }
          return null;
        }, "resolve")
      };
    }
    return null;
  }
  __name(resolveTooltipCandidate, "resolveTooltipCandidate");
  function showTooltipFor(info) {
    const state = getGlobalState();
    if (!state || !info || !info.text || typeof document === "undefined" || !document.body) {
      hideThymerTooltip();
      return;
    }
    if (!state.el || !state.el.isConnected) {
      const tip2 = document.createElement("div");
      tip2.className = "tui-tooltip";
      tip2.setAttribute("role", "tooltip");
      document.body.appendChild(tip2);
      state.el = tip2;
    }
    const tip = state.el;
    tip.style.opacity = "";
    tip.style.visibility = "";
    const wasVisible = tip.classList.contains("is-visible");
    state.target = info.target;
    state.lastShownAt = Date.now();
    tip.textContent = info.text;
    const rect = info.target.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    const vw = window.innerWidth || 1024;
    const vh = window.innerHeight || 768;
    let left = rect.left + rect.width / 2 - tipRect.width / 2;
    left = Math.max(8, Math.min(vw - tipRect.width - 8, left));
    let top = rect.top - tipRect.height - 6;
    if (top < 8) top = Math.min(vh - tipRect.height - 8, rect.bottom + 6);
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
    if (!wasVisible) {
      void tip.offsetWidth;
      tip.classList.add("is-visible");
    }
  }
  __name(showTooltipFor, "showTooltipFor");
  function ensureThymerTooltip() {
    if (typeof document === "undefined") return;
    const state = getGlobalState();
    if (!state) return;
    if (state.initialized && (state.version || 1) >= TOOLTIP_VERSION) return;
    if (typeof state.cleanup === "function") state.cleanup();
    state.initialized = true;
    state.version = TOOLTIP_VERSION;
    const scheduleShow = /* @__PURE__ */ __name((cand, immediate = false) => {
      if (!cand) {
        hideThymerTooltip();
        return;
      }
      if (state.target === cand.target && state.el?.classList.contains("is-visible")) {
        const liveInfo = cand.resolve();
        if (!liveInfo) {
          hideThymerTooltip();
        } else if (state.el.textContent !== liveInfo.text) {
          showTooltipFor(liveInfo);
        }
        return;
      }
      clearHoverTimer(state);
      const isWarm = Boolean(state.target) || Date.now() - (state.lastHiddenAt || 0) < WARM_WINDOW_MS;
      const delay = immediate ? 0 : isWarm ? 50 : INITIAL_HOVER_DELAY_MS;
      if (delay === 0) {
        showTooltipFor(cand.resolve());
        return;
      }
      state.pendingTarget = cand.target;
      state.hoverTimer = setTimeout(() => {
        state.hoverTimer = null;
        if (state.pendingTarget !== cand.target || !cand.target.isConnected) return;
        state.pendingTarget = null;
        showTooltipFor(cand.resolve());
      }, delay);
    }, "scheduleShow");
    const onOver = /* @__PURE__ */ __name((ev) => {
      scheduleShow(resolveTooltipCandidate(ev.target), false);
    }, "onOver");
    const onFocusIn = /* @__PURE__ */ __name((ev) => {
      scheduleShow(resolveTooltipCandidate(ev.target), true);
    }, "onFocusIn");
    const onOut = /* @__PURE__ */ __name((ev) => {
      const rel = ev.relatedTarget;
      if (state.pendingTarget && typeof Node !== "undefined" && rel instanceof Node && state.pendingTarget.contains(rel)) {
        return;
      }
      clearHoverTimer(state);
      if (!state.target) return;
      if (typeof Node !== "undefined" && rel instanceof Node && state.target.contains(rel)) return;
      hideThymerTooltip();
    }, "onOut");
    const onKeyDown = /* @__PURE__ */ __name((ev) => {
      if (ev.key === "Escape") hideThymerTooltip();
    }, "onKeyDown");
    document.addEventListener("mouseover", onOver, { passive: true });
    document.addEventListener("mouseout", onOut, { passive: true });
    document.addEventListener("mouseleave", hideThymerTooltip, { passive: true });
    document.addEventListener("focusin", onFocusIn, { passive: true });
    document.addEventListener("focusout", hideThymerTooltip, { passive: true });
    document.addEventListener("pointerdown", hideThymerTooltip, { passive: true, capture: true });
    document.addEventListener("scroll", hideThymerTooltip, { passive: true, capture: true });
    document.addEventListener("keydown", onKeyDown, { passive: true });
    state.cleanup = () => {
      clearHoverTimer(state);
      document.removeEventListener("mouseover", onOver, { passive: true });
      document.removeEventListener("mouseout", onOut, { passive: true });
      document.removeEventListener("mouseleave", hideThymerTooltip, { passive: true });
      document.removeEventListener("focusin", onFocusIn, { passive: true });
      document.removeEventListener("focusout", hideThymerTooltip, { passive: true });
      document.removeEventListener("pointerdown", hideThymerTooltip, { passive: true, capture: true });
      document.removeEventListener("scroll", hideThymerTooltip, { passive: true, capture: true });
      document.removeEventListener("keydown", onKeyDown, { passive: true });
    };
  }
  __name(ensureThymerTooltip, "ensureThymerTooltip");

  // shared/thymer-ui/styles.js
  var STYLE_ELEMENT_ID = "thymer-shared-ui-styles-v1";
  function buildThymerUICSS() {
    return (
      /* css */
      `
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

		/* ====== Combined [\u25A0 icon] Picker & Native Flat Sortable Rows ====== */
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

		/* ====== Thymer-native ASCII Shade (\u2591) Scrollbar ====== */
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
			content: '\xD7';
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

		/* ====== Interactive Numeric Time Range Input (Start \u2192 End) ====== */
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

		/* ====== Standardized Date / Period Navigator (< Today > \u{1F4C5}) ====== */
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
	`
    );
  }
  __name(buildThymerUICSS, "buildThymerUICSS");
  function ensureThymerUIStyles(ui = null) {
    if (typeof document !== "undefined") {
      const css = buildThymerUICSS();
      let style = document.getElementById(STYLE_ELEMENT_ID);
      if (!style) {
        style = document.createElement("style");
        style.id = STYLE_ELEMENT_ID;
        document.head?.appendChild?.(style);
      }
      if (style.textContent !== css) {
        style.textContent = css;
      }
      ensureThymerTooltip();
      return;
    }
    if (ui && typeof ui.injectCSS === "function") {
      ui.injectCSS(buildThymerUICSS());
    }
  }
  __name(ensureThymerUIStyles, "ensureThymerUIStyles");

  // shared/thymer-ui/components.js
  var GRIP_SVG = '<svg viewBox="0 0 12 16" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="3.5" r="1.15"/><circle cx="8.5" cy="3.5" r="1.15"/><circle cx="3.5" cy="8" r="1.15"/><circle cx="8.5" cy="8" r="1.15"/><circle cx="3.5" cy="12.5" r="1.15"/><circle cx="8.5" cy="12.5" r="1.15"/></svg>';
  function escapeHtml(str) {
    return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  __name(escapeHtml, "escapeHtml");
  function createPageHeader(title, description = "") {
    const frag = document.createDocumentFragment();
    const h = document.createElement("h2");
    h.className = "tui-page-title";
    h.textContent = title;
    frag.appendChild(h);
    if (description) {
      const p = document.createElement("p");
      p.className = "tui-page-desc";
      p.textContent = description;
      frag.appendChild(p);
    }
    return frag;
  }
  __name(createPageHeader, "createPageHeader");
  function createToggleRow({ title, description = "", checked = false, onChange }) {
    const row = document.createElement("div");
    row.className = "tui-toggle-row";
    const textWrap = document.createElement("div");
    textWrap.className = "tui-toggle-text";
    const titleEl = document.createElement("div");
    titleEl.className = "tui-toggle-title";
    titleEl.textContent = title;
    textWrap.appendChild(titleEl);
    if (description) {
      const descEl = document.createElement("div");
      descEl.className = "tui-toggle-desc";
      descEl.textContent = description;
      textWrap.appendChild(descEl);
    }
    const sw = document.createElement("button");
    sw.type = "button";
    sw.className = `tui-switch${checked ? " is-on" : ""}`;
    sw.setAttribute("role", "switch");
    sw.setAttribute("aria-checked", String(Boolean(checked)));
    sw.setAttribute("aria-label", title);
    sw.innerHTML = '<span class="tui-switch-thumb"></span>';
    let isOn = Boolean(checked);
    sw.addEventListener("click", () => {
      isOn = !isOn;
      sw.classList.toggle("is-on", isOn);
      sw.setAttribute("aria-checked", String(isOn));
      if (typeof onChange === "function") onChange(isOn);
    });
    row.append(textWrap, sw);
    return row;
  }
  __name(createToggleRow, "createToggleRow");
  function getButtonVariantClass(variant = "default") {
    if (variant === "primary") return "tui-btn-primary";
    if (variant === "ghost") return "tui-btn-ghost";
    if (variant === "danger") return "tui-btn-danger";
    return "";
  }
  __name(getButtonVariantClass, "getButtonVariantClass");
  function createButton({ label, icon = "", variant = "default", onClick, title, disabled = false, className = "" }) {
    const btn = document.createElement("button");
    btn.type = "button";
    const variantCls = getButtonVariantClass(variant);
    const baseClass = variantCls ? `tui-btn ${variantCls}` : "tui-btn";
    btn.className = `${icon ? `${baseClass} tui-btn-has-icon` : baseClass}${className ? ` ${className}` : ""}`;
    if (icon) {
      btn.innerHTML = `<i class="ti ${escapeHtml(icon)}" aria-hidden="true"></i><span class="tui-btn-lbl">${escapeHtml(label)}</span>`;
      btn.setAttribute("aria-label", label);
      if (title && title !== label) btn.title = title;
    } else {
      btn.textContent = label;
      if (title) btn.title = title;
    }
    if (disabled) btn.disabled = true;
    if (typeof onClick === "function") btn.addEventListener("click", onClick);
    return btn;
  }
  __name(createButton, "createButton");
  function createCodeEditor({ value = "", placeholder = "", onInput }) {
    const wrap = document.createElement("div");
    wrap.className = "tui-code-editor";
    const gutter = document.createElement("div");
    gutter.className = "tui-code-gutter";
    const ta = document.createElement("textarea");
    ta.className = "tui-code-textarea";
    ta.value = value;
    ta.placeholder = placeholder;
    ta.spellcheck = false;
    const syncGutter = /* @__PURE__ */ __name(() => {
      const count = Math.max(12, ta.value.split("\n").length + 1);
      gutter.textContent = Array.from({ length: count }, (_, i) => String(i + 1)).join("\n");
    }, "syncGutter");
    syncGutter();
    ta.addEventListener("input", () => {
      syncGutter();
      if (typeof onInput === "function") onInput(ta.value);
    });
    ta.addEventListener("scroll", () => {
      gutter.scrollTop = ta.scrollTop;
    }, { passive: true });
    wrap.append(gutter, ta);
    return wrap;
  }
  __name(createCodeEditor, "createCodeEditor");

  // shared/thymer-ui/scroll-lock.js
  var openModalCount = 0;
  function attachScrollLock(backdropEl) {
    openModalCount++;
    try {
      document.documentElement?.classList?.add("tui-modal-open");
      document.body?.classList?.add("tui-modal-open");
    } catch {
    }
    const scrollableSelector = ".tui-settings-scroll, .tui-settings-nav, .tui-scroll, .tui-code-textarea, .tui-icon-list, .tui-select-menu, .tui-popover";
    const findScrollableAncestor = /* @__PURE__ */ __name((startEl, axis) => {
      let cur = startEl && typeof startEl.closest === "function" ? startEl.closest(scrollableSelector) : null;
      while (cur && backdropEl.contains(cur)) {
        const hasOverflow = axis === "x" ? cur.scrollWidth > cur.clientWidth + 1 : cur.scrollHeight > cur.clientHeight + 1;
        if (hasOverflow) return cur;
        cur = cur.parentElement?.closest?.(scrollableSelector) || null;
      }
      return null;
    }, "findScrollableAncestor");
    const onWheel = /* @__PURE__ */ __name((ev) => {
      const target = ev.target;
      const isHorizontal = Math.abs(ev.deltaX) > Math.abs(ev.deltaY);
      const scrollable = findScrollableAncestor(target, isHorizontal ? "x" : "y");
      if (!scrollable) {
        ev.preventDefault();
        return;
      }
      if (isHorizontal) {
        const atLeft = scrollable.scrollLeft <= 0 && ev.deltaX < 0;
        const atRight = scrollable.scrollLeft + scrollable.clientWidth >= scrollable.scrollWidth - 1 && ev.deltaX > 0;
        if (atLeft || atRight) ev.preventDefault();
      } else {
        const atTop = scrollable.scrollTop <= 0 && ev.deltaY < 0;
        const atBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1 && ev.deltaY > 0;
        if (atTop || atBottom) ev.preventDefault();
      }
    }, "onWheel");
    const onTouchMove = /* @__PURE__ */ __name((ev) => {
      if (!ev.target?.closest?.(scrollableSelector)) ev.preventDefault();
    }, "onTouchMove");
    backdropEl.addEventListener("wheel", onWheel, { passive: false });
    backdropEl.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      backdropEl.removeEventListener?.("wheel", onWheel);
      backdropEl.removeEventListener?.("touchmove", onTouchMove);
      openModalCount = Math.max(0, openModalCount - 1);
      if (openModalCount === 0) {
        try {
          document.documentElement?.classList?.remove("tui-modal-open");
          document.body?.classList?.remove("tui-modal-open");
        } catch {
        }
      }
    };
  }
  __name(attachScrollLock, "attachScrollLock");

  // shared/thymer-ui/pickers.js
  var TABLER_ICON_RE = /^ti-[a-z0-9-]+$/i;
  var NEUTRAL_DEFAULT_ICON = "ti-circle";
  var popoverStack = [];
  function hasActivePopover() {
    return popoverStack.length > 0;
  }
  __name(hasActivePopover, "hasActivePopover");
  function closeActivePopover({ restoreFocus = false, all = false } = {}) {
    if (all) {
      while (popoverStack.length > 0) {
        const top2 = popoverStack.pop();
        top2.cleanup();
      }
      return;
    }
    const top = popoverStack.pop();
    if (top) {
      top.cleanup();
      if (restoreFocus && top.trigger && typeof top.trigger.focus === "function") {
        top.trigger.focus();
      }
    }
  }
  __name(closeActivePopover, "closeActivePopover");
  var cachedAvailableIcons = null;
  var hasScannedAvailableIcons = false;
  function getAvailableTablerIcons() {
    if (hasScannedAvailableIcons) return cachedAvailableIcons;
    if (typeof document === "undefined" || !document.styleSheets) return null;
    hasScannedAvailableIcons = true;
    const found = /* @__PURE__ */ new Set();
    const tiRuleRe = /\.ti-([a-z0-9-]+)(?:::?before)/gi;
    const scanRules = /* @__PURE__ */ __name((rules) => {
      if (!rules) return;
      for (let i = 0; i < rules.length; i++) {
        const rule = rules[i];
        if (rule.selectorText) {
          tiRuleRe.lastIndex = 0;
          let m;
          while ((m = tiRuleRe.exec(rule.selectorText)) !== null) {
            found.add(`ti-${m[1].toLowerCase()}`);
          }
        } else if (rule.cssRules) {
          scanRules(rule.cssRules);
        }
      }
    }, "scanRules");
    for (let i = 0; i < document.styleSheets.length; i++) {
      try {
        scanRules(document.styleSheets[i].cssRules);
      } catch {
      }
    }
    cachedAvailableIcons = found.size >= 20 ? found : null;
    return cachedAvailableIcons;
  }
  __name(getAvailableTablerIcons, "getAvailableTablerIcons");
  function isTablerIcon(icon) {
    return typeof icon === "string" && TABLER_ICON_RE.test(icon.trim());
  }
  __name(isTablerIcon, "isTablerIcon");
  function isAvailableTablerIcon(icon) {
    if (!isTablerIcon(icon)) return false;
    const avail = getAvailableTablerIcons();
    return avail ? avail.has(icon.trim().toLowerCase()) : true;
  }
  __name(isAvailableTablerIcon, "isAvailableTablerIcon");
  function renderIconHtml(icon, fallback = NEUTRAL_DEFAULT_ICON) {
    const clean = String(icon || "").trim() || fallback;
    if (isTablerIcon(clean)) {
      const resolved = isAvailableTablerIcon(clean) ? clean : fallback;
      return `<i class="ti ${escapeHtml(resolved)}" aria-hidden="true"></i>`;
    }
    return escapeHtml(clean);
  }
  __name(renderIconHtml, "renderIconHtml");
  function createIconButton({ icon = "", iconHtml = "", label = "", variant = "ghost", title = "", disabled = false, onClick }) {
    const btn = document.createElement("button");
    btn.type = "button";
    const variantCls = getButtonVariantClass(variant);
    btn.className = `tui-btn tui-icon-btn${label ? " tui-icon-btn-labeled" : ""}${variantCls ? ` ${variantCls}` : ""}`;
    const glyph = iconHtml || renderIconHtml(icon);
    btn.innerHTML = `${glyph}${label ? `<span>${escapeHtml(label)}</span>` : ""}`;
    if (title) {
      btn.title = title;
      btn.setAttribute("aria-label", title);
    }
    if (disabled) btn.disabled = true;
    if (typeof onClick === "function") btn.addEventListener("click", onClick);
    return btn;
  }
  __name(createIconButton, "createIconButton");
  function createDragHandle(title = "Drag to reorder") {
    const handle = document.createElement("span");
    handle.className = "tui-drag-handle";
    handle.title = title;
    handle.setAttribute("aria-label", title);
    handle.innerHTML = GRIP_SVG;
    return handle;
  }
  __name(createDragHandle, "createDragHandle");
  function makeSortableList(containerEl, { items, onReorder }) {
    if (!containerEl || !Array.isArray(items) || items.length < 2) return;
    items.forEach((item) => {
      item.classList.add("tui-sortable-item");
      const handle = item.querySelector(".tui-drag-handle") || item;
      handle.addEventListener("pointerdown", (startEv) => {
        if (startEv.button !== 0 && startEv.pointerType === "mouse") return;
        startEv.preventDefault();
        startEv.stopPropagation();
        const ordered = [...items].sort((a, b) => {
          const pos = a.compareDocumentPosition(b);
          return pos & 4 ? -1 : 1;
        });
        const initialIndex = ordered.indexOf(item);
        if (initialIndex === -1) return;
        let currentIndex = initialIndex;
        const rect = item.getBoundingClientRect();
        const offsetX = startEv.clientX - rect.left;
        const offsetY = startEv.clientY - rect.top;
        const ghost = item.cloneNode(true);
        ghost.classList.add("tui-drag-ghost");
        ghost.style.width = `${Math.round(rect.width)}px`;
        ghost.style.left = `${Math.round(rect.left)}px`;
        ghost.style.top = `${Math.round(rect.top)}px`;
        document.body.appendChild(ghost);
        item.classList.add("tui-drag-placeholder");
        document.body.classList.add("tui-is-dragging");
        const onMove = /* @__PURE__ */ __name((moveEv) => {
          moveEv.preventDefault();
          ghost.style.left = `${Math.round(moveEv.clientX - offsetX)}px`;
          ghost.style.top = `${Math.round(moveEv.clientY - offsetY)}px`;
          const pointerY = moveEv.clientY;
          for (let i = 0; i < ordered.length; i++) {
            if (i === currentIndex) continue;
            const sibling = ordered[i];
            const sRect = sibling.getBoundingClientRect();
            const midY = sRect.top + sRect.height / 2;
            if (i < currentIndex && pointerY < midY) {
              containerEl.insertBefore(item, sibling);
              ordered.splice(currentIndex, 1);
              ordered.splice(i, 0, item);
              currentIndex = i;
              break;
            } else if (i > currentIndex && pointerY > midY) {
              containerEl.insertBefore(item, sibling.nextSibling);
              ordered.splice(currentIndex, 1);
              ordered.splice(i, 0, item);
              currentIndex = i;
              break;
            }
          }
        }, "onMove");
        const finish = /* @__PURE__ */ __name(() => {
          document.removeEventListener("pointermove", onMove, true);
          document.removeEventListener("pointerup", finish, true);
          document.removeEventListener("pointercancel", finish, true);
          ghost.remove();
          item.classList.remove("tui-drag-placeholder");
          document.body.classList.remove("tui-is-dragging");
          if (currentIndex !== initialIndex && typeof onReorder === "function") {
            onReorder(initialIndex, currentIndex);
          }
        }, "finish");
        document.addEventListener("pointermove", onMove, true);
        document.addEventListener("pointerup", finish, true);
        document.addEventListener("pointercancel", finish, true);
      });
    });
  }
  __name(makeSortableList, "makeSortableList");

  // shared/thymer-ui/modal-shell.js
  var activeGroupModals = /* @__PURE__ */ new Map();
  function closeModalGroup(groupName) {
    const handle = activeGroupModals.get(groupName);
    if (handle) {
      activeGroupModals.delete(groupName);
      handle.close();
    }
  }
  __name(closeModalGroup, "closeModalGroup");
  function createModalShell(opts) {
    ensureThymerUIStyles(opts.ui);
    if (opts.replaceGroup) {
      closeModalGroup(opts.replaceGroup);
    }
    let closed = false;
    const previouslyFocused = typeof document !== "undefined" ? document.activeElement : null;
    const backdrop = document.createElement("div");
    backdrop.className = opts.backdropClass ? `tui-backdrop ${opts.backdropClass}` : "tui-backdrop";
    backdrop.appendChild(opts.shellEl);
    const releaseScrollLock = attachScrollLock(backdrop);
    const onKeyDown = /* @__PURE__ */ __name((ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        if (hasActivePopover()) {
          closeActivePopover({ restoreFocus: true });
          return;
        }
        if (typeof opts.onBeforeEscape === "function" && opts.onBeforeEscape() === true) {
          return;
        }
        close();
      }
    }, "onKeyDown");
    const close = /* @__PURE__ */ __name(() => {
      if (closed) return;
      closed = true;
      if (opts.replaceGroup && activeGroupModals.get(opts.replaceGroup) === handle) {
        activeGroupModals.delete(opts.replaceGroup);
      }
      closeActivePopover();
      releaseScrollLock();
      document.removeEventListener("keydown", onKeyDown, true);
      backdrop.remove();
      try {
        if (previouslyFocused && previouslyFocused.isConnected && typeof previouslyFocused.focus === "function") {
          previouslyFocused.focus();
        }
      } catch {
      }
      opts.onClose?.();
    }, "close");
    backdrop.addEventListener("mousedown", (ev) => {
      if (ev.target === backdrop) {
        if (hasActivePopover()) {
          closeActivePopover();
          return;
        }
        close();
      }
    });
    backdrop.addEventListener("keydown", (ev) => {
      const tag = ev.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") {
        ev.stopPropagation();
      }
    }, false);
    document.addEventListener("keydown", onKeyDown, true);
    document.body.appendChild(backdrop);
    const handle = {
      backdrop,
      close,
      isClosed: /* @__PURE__ */ __name(() => closed, "isClosed")
    };
    if (opts.replaceGroup) {
      activeGroupModals.set(opts.replaceGroup, handle);
    }
    return handle;
  }
  __name(createModalShell, "createModalShell");

  // shared/thymer-ui/settings-shell.js
  function openSettingsModal(opts) {
    let activeTab = opts.initialTab || (typeof opts.navItems === "function" ? opts.navItems()?.[0]?.id : opts.navItems?.[0]?.id) || "";
    let searchQuery = "";
    const shell = document.createElement("div");
    shell.className = "tui-settings-shell";
    shell.setAttribute("role", "dialog");
    shell.setAttribute("aria-modal", "true");
    shell.setAttribute("aria-label", opts.title);
    const navCol = document.createElement("div");
    navCol.className = "tui-settings-nav";
    const brand = document.createElement("div");
    brand.className = "tui-settings-brand";
    const brandIcon = opts.iconHtml ? opts.iconHtml : opts.iconClass ? `<i class="ti ${escapeHtml(opts.iconClass)}" aria-hidden="true"></i>` : "";
    brand.innerHTML = `${brandIcon}<span>${escapeHtml(opts.title)}</span>`;
    const searchInput = document.createElement("input");
    searchInput.className = "tui-settings-search";
    searchInput.type = "text";
    searchInput.placeholder = opts.searchPlaceholder || "Search settings...";
    const navList = document.createElement("div");
    navList.className = "tui-nav-list";
    navCol.append(brand, searchInput, navList);
    const mainCol = document.createElement("div");
    mainCol.className = "tui-settings-main";
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "tui-close-btn";
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.textContent = "\u2715";
    const scrollPane = document.createElement("div");
    scrollPane.className = "tui-settings-scroll";
    const footer = document.createElement("div");
    footer.className = "tui-settings-foot";
    let footerNoteEl = null;
    if (opts.footerNote) {
      footerNoteEl = document.createElement("span");
      footerNoteEl.className = "tui-settings-foot-note";
      footerNoteEl.textContent = typeof opts.footerNote === "function" ? opts.footerNote() : opts.footerNote;
      footer.appendChild(footerNoteEl);
    }
    let modal = null;
    const close = /* @__PURE__ */ __name(() => modal?.close(), "close");
    let lastFilteredNav = [];
    const renderNav = /* @__PURE__ */ __name(() => {
      navList.innerHTML = "";
      const q = searchQuery.trim().toLowerCase();
      const navItems = typeof opts.navItems === "function" ? opts.navItems() || [] : opts.navItems || [];
      const filtered = navItems.filter((item) => {
        if (!q) return true;
        const hay = `${item.label || ""} ${item.group || ""} ${item.keywords || ""}`.toLowerCase();
        return hay.includes(q);
      });
      lastFilteredNav = filtered;
      if (filtered.length === 0) {
        const empty = document.createElement("div");
        empty.className = "tui-nav-empty";
        empty.textContent = "No matching pages";
        navList.appendChild(empty);
        return;
      }
      let lastGroup = null;
      for (const item of filtered) {
        if (item.group && item.group !== lastGroup) {
          const g = document.createElement("div");
          g.className = "tui-nav-group";
          g.textContent = item.group;
          navList.appendChild(g);
          lastGroup = item.group;
        }
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `tui-nav-btn${activeTab === item.id ? " tui-nav-active" : ""}`;
        const iconPart = item.icon ? `<i class="ti ${escapeHtml(item.icon)}" aria-hidden="true"></i>` : "";
        const badgeVal = typeof item.badge === "function" ? item.badge() : item.badge;
        const badgePart = badgeVal !== void 0 && badgeVal !== null && badgeVal !== "" ? `<span class="tui-nav-badge">${escapeHtml(badgeVal)}</span>` : "";
        btn.innerHTML = `<span class="tui-nav-btn-main">${iconPart}<span>${escapeHtml(item.label)}</span></span>${badgePart}`;
        btn.addEventListener("click", () => {
          activeTab = item.id;
          rerender();
        });
        navList.appendChild(btn);
      }
    }, "renderNav");
    let lastRenderedTab = null;
    const ctx = {
      setTab: /* @__PURE__ */ __name((id) => {
        activeTab = id;
        scrollPane.scrollTop = 0;
        rerender();
      }, "setTab"),
      rerender: /* @__PURE__ */ __name(() => rerender(), "rerender"),
      syncFooter: /* @__PURE__ */ __name(() => syncFooter(), "syncFooter"),
      close
    };
    const rerender = /* @__PURE__ */ __name(() => {
      const keepScroll = lastRenderedTab === activeTab ? scrollPane.scrollTop : 0;
      lastRenderedTab = activeTab;
      opts.onBeforeRender?.();
      renderNav();
      syncFooter();
      scrollPane.innerHTML = "";
      opts.renderPage(activeTab, scrollPane, ctx);
      scrollPane.scrollTop = keepScroll;
    }, "rerender");
    const footerButtons = [];
    for (const act of opts.footerActions || []) {
      const btn = createButton({
        label: typeof act.getLabel === "function" ? act.getLabel() : act.label,
        icon: act.icon || "",
        title: act.title,
        variant: act.variant || "default",
        onClick: /* @__PURE__ */ __name(() => act.onClick(ctx), "onClick")
      });
      if (typeof act.isDisabled === "function") {
        btn.disabled = Boolean(act.isDisabled());
      }
      footerButtons.push({ act, btn });
      footer.appendChild(btn);
    }
    const syncFooter = /* @__PURE__ */ __name(() => {
      if (footerNoteEl && typeof opts.footerNote === "function") {
        footerNoteEl.textContent = opts.footerNote();
      }
      for (const { act, btn } of footerButtons) {
        if (typeof act.getLabel === "function") {
          const lblEl = btn.querySelector(".tui-btn-lbl");
          if (lblEl) lblEl.textContent = act.getLabel();
          else btn.textContent = act.getLabel();
        }
        if (typeof act.isDisabled === "function") {
          btn.disabled = Boolean(act.isDisabled());
        }
      }
    }, "syncFooter");
    closeBtn.addEventListener("click", close);
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value;
      renderNav();
    });
    searchInput.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && lastFilteredNav.length > 0) {
        ev.preventDefault();
        ctx.setTab(lastFilteredNav[0].id);
      }
    });
    mainCol.appendChild(scrollPane);
    if (opts.footerNote || opts.footerActions && opts.footerActions.length > 0) {
      mainCol.appendChild(footer);
    }
    shell.append(closeBtn, navCol, mainCol);
    modal = createModalShell({
      shellEl: shell,
      backdropClass: opts.backdropClass,
      replaceGroup: opts.replaceGroup,
      onBeforeEscape: opts.onBeforeEscape,
      onClose: opts.onClose,
      ui: opts.ui
    });
    rerender();
    return {
      backdrop: modal.backdrop,
      close,
      rerender,
      syncFooter,
      setTab: ctx.setTab
    };
  }
  __name(openSettingsModal, "openSettingsModal");

  // shared/thymer-ui/config-store.js
  function createSyncedConfigStore({
    loadRemote,
    saveRemote,
    normalize = /* @__PURE__ */ __name((x) => x, "normalize"),
    cacheKey = "tui.config.v1",
    guardMs = 6e3,
    storage = typeof localStorage !== "undefined" ? localStorage : null,
    now = /* @__PURE__ */ __name(() => Date.now(), "now"),
    readLegacyLocal = null,
    onUpdate = null
  }) {
    let current = normalize(null);
    let editingDepth = 0;
    let dirty = false;
    let saving = false;
    let pendingFlush = false;
    const readLocal = /* @__PURE__ */ __name(() => {
      if (!storage || typeof storage.getItem !== "function") return null;
      try {
        const raw = storage.getItem(cacheKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object" && "data" in parsed) {
            return {
              savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : 0,
              data: normalize(parsed.data)
            };
          }
        }
      } catch {
      }
      try {
        const legacy = readLegacyLocal?.(storage);
        if (legacy && legacy.data && typeof legacy.data === "object") {
          return {
            savedAt: typeof legacy.savedAt === "number" ? legacy.savedAt : 0,
            data: normalize(legacy.data),
            legacy: true
          };
        }
      } catch {
      }
      return null;
    }, "readLocal");
    const writeLocal = /* @__PURE__ */ __name((data, stampSave) => {
      if (!storage || typeof storage.setItem !== "function") return;
      try {
        const existing = readLocal();
        const savedAt = stampSave ? now() : existing?.savedAt || 0;
        storage.setItem(cacheKey, JSON.stringify({ savedAt, data }));
      } catch {
      }
    }, "writeLocal");
    const isWithinGuard = /* @__PURE__ */ __name((cached) => {
      if (!cached || !cached.savedAt) return false;
      const age = now() - cached.savedAt;
      return age >= 0 && age < guardMs;
    }, "isWithinGuard");
    const load = /* @__PURE__ */ __name(() => {
      const cached = readLocal();
      const remoteRaw = typeof loadRemote === "function" ? loadRemote() : null;
      if (cached && isWithinGuard(cached)) {
        current = cached.data;
        if (cached.legacy) writeLocal(current, false);
        return current;
      }
      if (remoteRaw !== void 0 && remoteRaw !== null) {
        current = normalize(remoteRaw);
        writeLocal(current, false);
        return current;
      }
      current = cached ? cached.data : normalize(null);
      if (cached?.legacy) writeLocal(current, false);
      return current;
    }, "load");
    const get = /* @__PURE__ */ __name(() => current, "get");
    const stage = /* @__PURE__ */ __name((nextRaw) => {
      current = normalize(nextRaw);
      dirty = true;
      writeLocal(current, true);
      onUpdate?.(current, { source: "stage" });
      return current;
    }, "stage");
    const beginEdit = /* @__PURE__ */ __name(() => {
      editingDepth++;
    }, "beginEdit");
    const flush = /* @__PURE__ */ __name(async () => {
      if (!dirty) return false;
      if (saving) {
        pendingFlush = true;
        return false;
      }
      saving = true;
      let ok = false;
      try {
        do {
          pendingFlush = false;
          const snapshot = current;
          dirty = false;
          writeLocal(snapshot, true);
          if (typeof saveRemote === "function") {
            const result = await saveRemote(snapshot);
            ok = result !== false;
            if (!ok) {
              dirty = true;
              break;
            }
          } else {
            ok = true;
          }
        } while (pendingFlush);
      } catch (err) {
        dirty = true;
        throw err;
      } finally {
        saving = false;
      }
      return ok;
    }, "flush");
    const endEdit = /* @__PURE__ */ __name(async () => {
      editingDepth = Math.max(0, editingDepth - 1);
      if (editingDepth === 0 && dirty) {
        return flush();
      }
      return false;
    }, "endEdit");
    const commit = /* @__PURE__ */ __name(async (nextRaw) => {
      stage(nextRaw);
      if (editingDepth > 0) return false;
      return flush();
    }, "commit");
    const handleReload = /* @__PURE__ */ __name(() => {
      if (saving || dirty || editingDepth > 0) return current;
      const cached = readLocal();
      if (cached && isWithinGuard(cached)) {
        if (cached.legacy) writeLocal(cached.data, false);
        return current;
      }
      const remoteRaw = typeof loadRemote === "function" ? loadRemote() : null;
      if (remoteRaw !== void 0 && remoteRaw !== null) {
        current = normalize(remoteRaw);
        writeLocal(current, false);
        onUpdate?.(current, { source: "reload" });
      }
      return current;
    }, "handleReload");
    return {
      load,
      get,
      beginEdit,
      stage,
      endEdit,
      flush,
      commit,
      handleReload,
      isSaving: /* @__PURE__ */ __name(() => saving, "isSaving"),
      isDirty: /* @__PURE__ */ __name(() => dirty, "isDirty"),
      isEditing: /* @__PURE__ */ __name(() => editingDepth > 0, "isEditing")
    };
  }
  __name(createSyncedConfigStore, "createSyncedConfigStore");
  function createThymerCustomConfigStore({
    plugin,
    customKey,
    cachePrefix,
    normalize,
    guardMs = 6e3,
    storage = typeof localStorage !== "undefined" ? localStorage : null,
    readLegacyLocal = null,
    mergeLegacyWithRemote = null,
    onUpdate = null
  }) {
    const ws = plugin?.getWorkspaceGuid?.() || "default";
    const cacheKey = `${cachePrefix}_${ws}`;
    return createSyncedConfigStore({
      cacheKey,
      guardMs,
      storage,
      normalize,
      readLegacyLocal,
      onUpdate,
      loadRemote: /* @__PURE__ */ __name(() => {
        const cfg = plugin?.getConfiguration?.();
        const remote = customKey ? cfg?.custom?.[customKey] : cfg?.custom;
        if (typeof mergeLegacyWithRemote !== "function") return remote;
        try {
          if (storageHasKey(storage, cacheKey)) return remote;
          const legacy = readLegacyLocal?.(storage);
          return legacy?.data ? mergeLegacyWithRemote(remote, legacy.data) : remote;
        } catch {
          return remote;
        }
      }, "loadRemote"),
      saveRemote: /* @__PURE__ */ __name(async (snapshot) => {
        const guid = plugin?.getGuid?.();
        const pluginApi = guid ? plugin?.data?.getPluginByGuid?.(guid) : null;
        const cfg = pluginApi?.getConfiguration?.() || plugin?.getConfiguration?.();
        if (!pluginApi || typeof pluginApi.saveConfiguration !== "function" || !cfg) {
          return false;
        }
        const nextCustom = customKey ? { ...cfg.custom || {}, [customKey]: snapshot } : { ...cfg.custom || {}, ...snapshot };
        await pluginApi.saveConfiguration({ ...cfg, custom: nextCustom });
        return true;
      }, "saveRemote")
    });
  }
  __name(createThymerCustomConfigStore, "createThymerCustomConfigStore");
  function storageHasKey(storage, key) {
    if (!storage || typeof storage.getItem !== "function") return false;
    try {
      return storage.getItem(key) !== null;
    } catch {
      return false;
    }
  }
  __name(storageHasKey, "storageHasKey");

  // plugins/equation/src/latex-catalog.js
  var DEFAULT_SETTINGS = {
    showAutocompleteDocs: true,
    showInputHints: true,
    macros: {},
    environments: [],
    counters: [],
    customPreamble: ""
  };
  var LATEX_CATALOG = [
    // --- Fractions & Binomials ---
    { cmd: "\\frac", args: "{num}{den}", insert: "\\frac{}{}", cursor: 6, cat: "Fraction", doc: "Standard fraction with numerator and denominator.", ex: "\\frac{a}{b}" },
    { cmd: "\\dfrac", args: "{num}{den}", insert: "\\dfrac{}{}", cursor: 7, cat: "Fraction", doc: "Display-style large fraction even inside inline math.", ex: "\\dfrac{a}{b}" },
    { cmd: "\\tfrac", args: "{num}{den}", insert: "\\tfrac{}{}", cursor: 7, cat: "Fraction", doc: "Compact text-style fraction.", ex: "\\tfrac{a}{b}" },
    { cmd: "\\cfrac", args: "{num}{den}", insert: "\\cfrac{}{}", cursor: 7, cat: "Fraction", doc: "Continued fraction without shrinking nested levels.", ex: "\\cfrac{1}{1+\\cfrac{1}{x}}" },
    { cmd: "\\binom", args: "{n}{k}", insert: "\\binom{}{}", cursor: 7, cat: "Fraction", doc: "Binomial coefficient (n choose k).", ex: "\\binom{n}{k}" },
    { cmd: "\\dbinom", args: "{n}{k}", insert: "\\dbinom{}{}", cursor: 8, cat: "Fraction", doc: "Display-style binomial coefficient.", ex: "\\dbinom{n}{k}" },
    { cmd: "\\tbinom", args: "{n}{k}", insert: "\\tbinom{}{}", cursor: 8, cat: "Fraction", doc: "Compact text-style binomial coefficient.", ex: "\\tbinom{n}{k}" },
    // --- Roots ---
    { cmd: "\\sqrt", args: "[n]{x}", insert: "\\sqrt{}", cursor: 6, cat: "Root", doc: "Square root or n-th root when optional [n] is provided.", ex: "\\sqrt{x^2+1}" },
    { cmd: "\\sqrt[]", args: "[n]{x}", insert: "\\sqrt[]{}", cursor: 6, cat: "Root", doc: "Explicit n-th root with index argument.", ex: "\\sqrt[3]{x}" },
    // --- Styles & Sizes ---
    { cmd: "\\displaystyle", args: "", insert: "\\displaystyle ", cursor: 14, cat: "Style", doc: "Renders following math in full display size (tall integrals, limits above/below).", ex: "\\displaystyle \\sum_{i=1}^n i" },
    { cmd: "\\textstyle", args: "", insert: "\\textstyle ", cursor: 11, cat: "Style", doc: "Compact inline math style.", ex: "\\textstyle \\sum_{i=1}^n i" },
    { cmd: "\\scriptstyle", args: "", insert: "\\scriptstyle ", cursor: 13, cat: "Style", doc: "Subscript/superscript size style.", ex: "\\scriptstyle x+y" },
    { cmd: "\\scriptscriptstyle", args: "", insert: "\\scriptscriptstyle ", cursor: 19, cat: "Style", doc: "Smallest nested script size.", ex: "\\scriptscriptstyle x" },
    { cmd: "\\limits", args: "", insert: "\\limits", cursor: 7, cat: "Style", doc: "Forces limits above and below an operator.", ex: "\\sum\\limits_{i=1}^n" },
    { cmd: "\\nolimits", args: "", insert: "\\nolimits", cursor: 9, cat: "Style", doc: "Places limits to the side of an operator.", ex: "\\sum\\nolimits_{i=1}^n" },
    { cmd: "\\tiny", args: "", insert: "\\tiny ", cursor: 6, cat: "Size", doc: "Tiny font size.", ex: "\\tiny x" },
    { cmd: "\\scriptsize", args: "", insert: "\\scriptsize ", cursor: 12, cat: "Size", doc: "Script font size.", ex: "\\scriptsize x" },
    { cmd: "\\small", args: "", insert: "\\small ", cursor: 7, cat: "Size", doc: "Small font size.", ex: "\\small x" },
    { cmd: "\\normalsize", args: "", insert: "\\normalsize ", cursor: 12, cat: "Size", doc: "Normal font size.", ex: "\\normalsize x" },
    { cmd: "\\large", args: "", insert: "\\large ", cursor: 7, cat: "Size", doc: "Large font size.", ex: "\\large x" },
    { cmd: "\\Large", args: "", insert: "\\Large ", cursor: 7, cat: "Size", doc: "Larger font size.", ex: "\\Large x" },
    { cmd: "\\LARGE", args: "", insert: "\\LARGE ", cursor: 7, cat: "Size", doc: "Very large font size.", ex: "\\LARGE x" },
    { cmd: "\\huge", args: "", insert: "\\huge ", cursor: 6, cat: "Size", doc: "Huge font size.", ex: "\\huge x" },
    { cmd: "\\Huge", args: "", insert: "\\Huge ", cursor: 6, cat: "Size", doc: "Largest font size.", ex: "\\Huge x" },
    // --- Big Operators & Calculus ---
    { cmd: "\\sum", args: "_{lower}^{upper}", insert: "\\sum_{}^{}", cursor: 6, cat: "Calculus", doc: "Summation operator with lower and upper bounds.", ex: "\\sum_{k=1}^{n} k" },
    { cmd: "\\prod", args: "_{lower}^{upper}", insert: "\\prod_{}^{}", cursor: 7, cat: "Calculus", doc: "Product operator with bounds.", ex: "\\prod_{i=1}^{n} x_i" },
    { cmd: "\\coprod", args: "_{lower}^{upper}", insert: "\\coprod_{}^{}", cursor: 9, cat: "Calculus", doc: "Coproduct operator.", ex: "\\coprod_{i} A_i" },
    { cmd: "\\int", args: "_{a}^{b}", insert: "\\int_{}^{}", cursor: 6, cat: "Calculus", doc: "Definite or indefinite integral.", ex: "\\int_0^\\infty e^{-x}\\,dx" },
    { cmd: "\\iint", args: "_{D}", insert: "\\iint_{}", cursor: 7, cat: "Calculus", doc: "Double integral.", ex: "\\iint_D f\\,dA" },
    { cmd: "\\iiint", args: "_{V}", insert: "\\iiint_{}", cursor: 8, cat: "Calculus", doc: "Triple integral.", ex: "\\iiint_V \\rho\\,dV" },
    { cmd: "\\oint", args: "_{C}", insert: "\\oint_{}", cursor: 7, cat: "Calculus", doc: "Contour / closed-loop integral.", ex: "\\oint_C \\vec{F}\\cdot d\\vec{r}" },
    { cmd: "\\oiint", args: "_{S}", insert: "\\oiint_{}", cursor: 8, cat: "Calculus", doc: "Closed surface integral.", ex: "\\oiint_S \\vec{E}\\cdot d\\vec{A}" },
    { cmd: "\\bigcup", args: "_{i}^{n}", insert: "\\bigcup_{}^{}", cursor: 9, cat: "Calculus", doc: "Indexed union over a family of sets.", ex: "\\bigcup_{i=1}^n A_i" },
    { cmd: "\\bigcap", args: "_{i}^{n}", insert: "\\bigcap_{}^{}", cursor: 9, cat: "Calculus", doc: "Indexed intersection over a family of sets.", ex: "\\bigcap_{i=1}^n A_i" },
    { cmd: "\\bigoplus", args: "_{i}", insert: "\\bigoplus_{}", cursor: 11, cat: "Calculus", doc: "Indexed direct sum.", ex: "\\bigoplus_{i} V_i" },
    { cmd: "\\bigotimes", args: "_{i}", insert: "\\bigotimes_{}", cursor: 12, cat: "Calculus", doc: "Indexed tensor product.", ex: "\\bigotimes_{i} V_i" },
    { cmd: "\\bigvee", args: "_{i}", insert: "\\bigvee_{}", cursor: 9, cat: "Calculus", doc: "Indexed logical OR / join.", ex: "\\bigvee_{i=1}^n P_i" },
    { cmd: "\\bigwedge", args: "_{i}", insert: "\\bigwedge_{}", cursor: 11, cat: "Calculus", doc: "Indexed logical AND / meet.", ex: "\\bigwedge_{i=1}^n P_i" },
    { cmd: "\\lim", args: "_{x \\to a}", insert: "\\lim_{ \\to }", cursor: 6, cat: "Calculus", doc: "Limit as variable approaches a target.", ex: "\\lim_{x \\to 0} \\frac{\\sin x}{x}" },
    { cmd: "\\limsup", args: "_{n \\to \\infty}", insert: "\\limsup_{}", cursor: 9, cat: "Calculus", doc: "Limit superior.", ex: "\\limsup_{n\\to\\infty} a_n" },
    { cmd: "\\liminf", args: "_{n \\to \\infty}", insert: "\\liminf_{}", cursor: 9, cat: "Calculus", doc: "Limit inferior.", ex: "\\liminf_{n\\to\\infty} a_n" },
    { cmd: "\\sup", args: "", insert: "\\sup", cursor: 4, cat: "Calculus", doc: "Supremum (least upper bound).", ex: "\\sup S" },
    { cmd: "\\inf", args: "", insert: "\\inf", cursor: 4, cat: "Calculus", doc: "Infimum (greatest lower bound).", ex: "\\inf S" },
    { cmd: "\\max", args: "", insert: "\\max", cursor: 4, cat: "Calculus", doc: "Maximum operator.", ex: "\\max(a,b)" },
    { cmd: "\\min", args: "", insert: "\\min", cursor: 4, cat: "Calculus", doc: "Minimum operator.", ex: "\\min(a,b)" },
    { cmd: "\\partial", args: "", insert: "\\partial", cursor: 8, cat: "Calculus", doc: "Partial derivative symbol.", ex: "\\frac{\\partial f}{\\partial x}" },
    { cmd: "\\nabla", args: "", insert: "\\nabla", cursor: 6, cat: "Calculus", doc: "Gradient / del / nabla operator.", ex: "\\nabla f" },
    { cmd: "\\infty", args: "", insert: "\\infty", cursor: 6, cat: "Calculus", doc: "Infinity symbol.", ex: "\\infty" },
    // --- Functions & Trigonometry ---
    { cmd: "\\sin", args: "", insert: "\\sin", cursor: 4, cat: "Function", doc: "Sine function.", ex: "\\sin(\\theta)" },
    { cmd: "\\cos", args: "", insert: "\\cos", cursor: 4, cat: "Function", doc: "Cosine function.", ex: "\\cos(\\theta)" },
    { cmd: "\\tan", args: "", insert: "\\tan", cursor: 4, cat: "Function", doc: "Tangent function.", ex: "\\tan(\\theta)" },
    { cmd: "\\cot", args: "", insert: "\\cot", cursor: 4, cat: "Function", doc: "Cotangent function.", ex: "\\cot(\\theta)" },
    { cmd: "\\sec", args: "", insert: "\\sec", cursor: 4, cat: "Function", doc: "Secant function.", ex: "\\sec(\\theta)" },
    { cmd: "\\csc", args: "", insert: "\\csc", cursor: 4, cat: "Function", doc: "Cosecant function.", ex: "\\csc(\\theta)" },
    { cmd: "\\arcsin", args: "", insert: "\\arcsin", cursor: 7, cat: "Function", doc: "Inverse sine.", ex: "\\arcsin(x)" },
    { cmd: "\\arccos", args: "", insert: "\\arccos", cursor: 7, cat: "Function", doc: "Inverse cosine.", ex: "\\arccos(x)" },
    { cmd: "\\arctan", args: "", insert: "\\arctan", cursor: 7, cat: "Function", doc: "Inverse tangent.", ex: "\\arctan(x)" },
    { cmd: "\\sinh", args: "", insert: "\\sinh", cursor: 5, cat: "Function", doc: "Hyperbolic sine.", ex: "\\sinh(x)" },
    { cmd: "\\cosh", args: "", insert: "\\cosh", cursor: 5, cat: "Function", doc: "Hyperbolic cosine.", ex: "\\cosh(x)" },
    { cmd: "\\tanh", args: "", insert: "\\tanh", cursor: 5, cat: "Function", doc: "Hyperbolic tangent.", ex: "\\tanh(x)" },
    { cmd: "\\coth", args: "", insert: "\\coth", cursor: 5, cat: "Function", doc: "Hyperbolic cotangent.", ex: "\\coth(x)" },
    { cmd: "\\log", args: "_{base}", insert: "\\log", cursor: 4, cat: "Function", doc: "Logarithm.", ex: "\\log_2(n)" },
    { cmd: "\\ln", args: "", insert: "\\ln", cursor: 3, cat: "Function", doc: "Natural logarithm.", ex: "\\ln(x)" },
    { cmd: "\\lg", args: "", insert: "\\lg", cursor: 3, cat: "Function", doc: "Base-10 / base-2 logarithm.", ex: "\\lg(n)" },
    { cmd: "\\exp", args: "", insert: "\\exp", cursor: 4, cat: "Function", doc: "Exponential function.", ex: "\\exp(x)" },
    { cmd: "\\arg", args: "", insert: "\\arg", cursor: 4, cat: "Function", doc: "Complex argument.", ex: "\\arg(z)" },
    { cmd: "\\det", args: "", insert: "\\det", cursor: 4, cat: "Function", doc: "Determinant of a matrix.", ex: "\\det(A)" },
    { cmd: "\\dim", args: "", insert: "\\dim", cursor: 4, cat: "Function", doc: "Dimension of a space.", ex: "\\dim(V)" },
    { cmd: "\\gcd", args: "", insert: "\\gcd", cursor: 4, cat: "Function", doc: "Greatest common divisor.", ex: "\\gcd(a,b)" },
    { cmd: "\\hom", args: "", insert: "\\hom", cursor: 4, cat: "Function", doc: "Homomorphism set.", ex: "\\hom(A,B)" },
    { cmd: "\\ker", args: "", insert: "\\ker", cursor: 4, cat: "Function", doc: "Kernel of a linear map.", ex: "\\ker(T)" },
    { cmd: "\\deg", args: "", insert: "\\deg", cursor: 4, cat: "Function", doc: "Degree of a polynomial.", ex: "\\deg(p)" },
    { cmd: "\\Pr", args: "", insert: "\\Pr", cursor: 3, cat: "Function", doc: "Probability operator.", ex: "\\Pr(X=k)" },
    { cmd: "\\operatorname", args: "{name}", insert: "\\operatorname{}", cursor: 14, cat: "Function", doc: "Defines an upright math operator name.", ex: "\\operatorname{Tr}(A)" },
    // --- Greek Letters (Lowercase) ---
    { cmd: "\\alpha", args: "", insert: "\\alpha", cursor: 6, cat: "Greek", doc: "Greek lowercase alpha.", ex: "\\alpha" },
    { cmd: "\\beta", args: "", insert: "\\beta", cursor: 5, cat: "Greek", doc: "Greek lowercase beta.", ex: "\\beta" },
    { cmd: "\\gamma", args: "", insert: "\\gamma", cursor: 6, cat: "Greek", doc: "Greek lowercase gamma.", ex: "\\gamma" },
    { cmd: "\\delta", args: "", insert: "\\delta", cursor: 6, cat: "Greek", doc: "Greek lowercase delta.", ex: "\\delta" },
    { cmd: "\\epsilon", args: "", insert: "\\epsilon", cursor: 8, cat: "Greek", doc: "Greek lowercase epsilon.", ex: "\\epsilon" },
    { cmd: "\\varepsilon", args: "", insert: "\\varepsilon", cursor: 11, cat: "Greek", doc: "Variant lowercase epsilon.", ex: "\\varepsilon" },
    { cmd: "\\zeta", args: "", insert: "\\zeta", cursor: 5, cat: "Greek", doc: "Greek lowercase zeta.", ex: "\\zeta" },
    { cmd: "\\eta", args: "", insert: "\\eta", cursor: 4, cat: "Greek", doc: "Greek lowercase eta.", ex: "\\eta" },
    { cmd: "\\theta", args: "", insert: "\\theta", cursor: 6, cat: "Greek", doc: "Greek lowercase theta.", ex: "\\theta" },
    { cmd: "\\vartheta", args: "", insert: "\\vartheta", cursor: 9, cat: "Greek", doc: "Variant lowercase theta.", ex: "\\vartheta" },
    { cmd: "\\iota", args: "", insert: "\\iota", cursor: 5, cat: "Greek", doc: "Greek lowercase iota.", ex: "\\iota" },
    { cmd: "\\kappa", args: "", insert: "\\kappa", cursor: 6, cat: "Greek", doc: "Greek lowercase kappa.", ex: "\\kappa" },
    { cmd: "\\lambda", args: "", insert: "\\lambda", cursor: 7, cat: "Greek", doc: "Greek lowercase lambda.", ex: "\\lambda" },
    { cmd: "\\mu", args: "", insert: "\\mu", cursor: 3, cat: "Greek", doc: "Greek lowercase mu.", ex: "\\mu" },
    { cmd: "\\nu", args: "", insert: "\\nu", cursor: 3, cat: "Greek", doc: "Greek lowercase nu.", ex: "\\nu" },
    { cmd: "\\xi", args: "", insert: "\\xi", cursor: 3, cat: "Greek", doc: "Greek lowercase xi.", ex: "\\xi" },
    { cmd: "\\pi", args: "", insert: "\\pi", cursor: 3, cat: "Greek", doc: "Greek lowercase pi.", ex: "\\pi" },
    { cmd: "\\varpi", args: "", insert: "\\varpi", cursor: 6, cat: "Greek", doc: "Variant lowercase pi.", ex: "\\varpi" },
    { cmd: "\\rho", args: "", insert: "\\rho", cursor: 4, cat: "Greek", doc: "Greek lowercase rho.", ex: "\\rho" },
    { cmd: "\\varrho", args: "", insert: "\\varrho", cursor: 7, cat: "Greek", doc: "Variant lowercase rho.", ex: "\\varrho" },
    { cmd: "\\sigma", args: "", insert: "\\sigma", cursor: 6, cat: "Greek", doc: "Greek lowercase sigma.", ex: "\\sigma" },
    { cmd: "\\varsigma", args: "", insert: "\\varsigma", cursor: 9, cat: "Greek", doc: "Final-form lowercase sigma.", ex: "\\varsigma" },
    { cmd: "\\tau", args: "", insert: "\\tau", cursor: 4, cat: "Greek", doc: "Greek lowercase tau.", ex: "\\tau" },
    { cmd: "\\upsilon", args: "", insert: "\\upsilon", cursor: 8, cat: "Greek", doc: "Greek lowercase upsilon.", ex: "\\upsilon" },
    { cmd: "\\phi", args: "", insert: "\\phi", cursor: 4, cat: "Greek", doc: "Greek lowercase phi.", ex: "\\phi" },
    { cmd: "\\varphi", args: "", insert: "\\varphi", cursor: 7, cat: "Greek", doc: "Variant lowercase phi.", ex: "\\varphi" },
    { cmd: "\\chi", args: "", insert: "\\chi", cursor: 4, cat: "Greek", doc: "Greek lowercase chi.", ex: "\\chi" },
    { cmd: "\\psi", args: "", insert: "\\psi", cursor: 4, cat: "Greek", doc: "Greek lowercase psi.", ex: "\\psi" },
    { cmd: "\\omega", args: "", insert: "\\omega", cursor: 6, cat: "Greek", doc: "Greek lowercase omega.", ex: "\\omega" },
    // --- Greek Letters (Uppercase) ---
    { cmd: "\\Gamma", args: "", insert: "\\Gamma", cursor: 6, cat: "Greek", doc: "Greek uppercase Gamma.", ex: "\\Gamma" },
    { cmd: "\\Delta", args: "", insert: "\\Delta", cursor: 6, cat: "Greek", doc: "Greek uppercase Delta.", ex: "\\Delta" },
    { cmd: "\\Theta", args: "", insert: "\\Theta", cursor: 6, cat: "Greek", doc: "Greek uppercase Theta.", ex: "\\Theta" },
    { cmd: "\\Lambda", args: "", insert: "\\Lambda", cursor: 7, cat: "Greek", doc: "Greek uppercase Lambda.", ex: "\\Lambda" },
    { cmd: "\\Xi", args: "", insert: "\\Xi", cursor: 3, cat: "Greek", doc: "Greek uppercase Xi.", ex: "\\Xi" },
    { cmd: "\\Pi", args: "", insert: "\\Pi", cursor: 3, cat: "Greek", doc: "Greek uppercase Pi.", ex: "\\Pi" },
    { cmd: "\\Sigma", args: "", insert: "\\Sigma", cursor: 6, cat: "Greek", doc: "Greek uppercase Sigma.", ex: "\\Sigma" },
    { cmd: "\\Upsilon", args: "", insert: "\\Upsilon", cursor: 8, cat: "Greek", doc: "Greek uppercase Upsilon.", ex: "\\Upsilon" },
    { cmd: "\\Phi", args: "", insert: "\\Phi", cursor: 4, cat: "Greek", doc: "Greek uppercase Phi.", ex: "\\Phi" },
    { cmd: "\\Psi", args: "", insert: "\\Psi", cursor: 4, cat: "Greek", doc: "Greek uppercase Psi.", ex: "\\Psi" },
    { cmd: "\\Omega", args: "", insert: "\\Omega", cursor: 6, cat: "Greek", doc: "Greek uppercase Omega.", ex: "\\Omega" },
    // --- Binary Operators ---
    { cmd: "\\pm", args: "", insert: "\\pm", cursor: 3, cat: "Operator", doc: "Plus-minus sign.", ex: "a \\pm b" },
    { cmd: "\\mp", args: "", insert: "\\mp", cursor: 3, cat: "Operator", doc: "Minus-plus sign.", ex: "a \\mp b" },
    { cmd: "\\times", args: "", insert: "\\times", cursor: 6, cat: "Operator", doc: "Multiplication / cross product.", ex: "a \\times b" },
    { cmd: "\\div", args: "", insert: "\\div", cursor: 4, cat: "Operator", doc: "Division symbol.", ex: "a \\div b" },
    { cmd: "\\cdot", args: "", insert: "\\cdot", cursor: 5, cat: "Operator", doc: "Centered dot / dot product.", ex: "a \\cdot b" },
    { cmd: "\\ast", args: "", insert: "\\ast", cursor: 4, cat: "Operator", doc: "Asterisk / convolution.", ex: "f \\ast g" },
    { cmd: "\\star", args: "", insert: "\\star", cursor: 5, cat: "Operator", doc: "Five-pointed star operator.", ex: "a \\star b" },
    { cmd: "\\circ", args: "", insert: "\\circ", cursor: 5, cat: "Operator", doc: "Function composition circle.", ex: "f \\circ g" },
    { cmd: "\\bullet", args: "", insert: "\\bullet", cursor: 7, cat: "Operator", doc: "Bullet operator.", ex: "a \\bullet b" },
    { cmd: "\\oplus", args: "", insert: "\\oplus", cursor: 6, cat: "Operator", doc: "Direct sum / XOR.", ex: "A \\oplus B" },
    { cmd: "\\ominus", args: "", insert: "\\ominus", cursor: 7, cat: "Operator", doc: "Circled minus.", ex: "A \\ominus B" },
    { cmd: "\\otimes", args: "", insert: "\\otimes", cursor: 7, cat: "Operator", doc: "Tensor product.", ex: "A \\otimes B" },
    { cmd: "\\oslash", args: "", insert: "\\oslash", cursor: 7, cat: "Operator", doc: "Circled slash.", ex: "A \\oslash B" },
    { cmd: "\\odot", args: "", insert: "\\odot", cursor: 5, cat: "Operator", doc: "Hadamard / elementwise product.", ex: "A \\odot B" },
    { cmd: "\\setminus", args: "", insert: "\\setminus", cursor: 9, cat: "Operator", doc: "Set difference.", ex: "A \\setminus B" },
    { cmd: "\\cup", args: "", insert: "\\cup", cursor: 4, cat: "Operator", doc: "Set union.", ex: "A \\cup B" },
    { cmd: "\\cap", args: "", insert: "\\cap", cursor: 4, cat: "Operator", doc: "Set intersection.", ex: "A \\cap B" },
    { cmd: "\\wedge", args: "", insert: "\\wedge", cursor: 6, cat: "Operator", doc: "Logical AND / exterior product.", ex: "p \\wedge q" },
    { cmd: "\\vee", args: "", insert: "\\vee", cursor: 4, cat: "Operator", doc: "Logical OR.", ex: "p \\vee q" },
    { cmd: "\\land", args: "", insert: "\\land", cursor: 5, cat: "Operator", doc: "Logical conjunction (AND).", ex: "p \\land q" },
    { cmd: "\\lor", args: "", insert: "\\lor", cursor: 4, cat: "Operator", doc: "Logical disjunction (OR).", ex: "p \\lor q" },
    { cmd: "\\bmod", args: "", insert: "\\bmod", cursor: 5, cat: "Operator", doc: "Binary modulo operator.", ex: "a \\bmod n" },
    { cmd: "\\pmod", args: "{n}", insert: "\\pmod{}", cursor: 6, cat: "Operator", doc: "Parenthesized modulo congruence.", ex: "a \\equiv b \\pmod{n}" },
    { cmd: "\\dagger", args: "", insert: "\\dagger", cursor: 7, cat: "Operator", doc: "Hermitian adjoint / dagger.", ex: "A^\\dagger" },
    // --- Relations ---
    { cmd: "\\neq", args: "", insert: "\\neq", cursor: 4, cat: "Relation", doc: "Not equal to.", ex: "a \\neq b" },
    { cmd: "\\leq", args: "", insert: "\\leq", cursor: 4, cat: "Relation", doc: "Less than or equal to.", ex: "a \\leq b" },
    { cmd: "\\le", args: "", insert: "\\le", cursor: 3, cat: "Relation", doc: "Shorthand for \\leq.", ex: "a \\le b" },
    { cmd: "\\geq", args: "", insert: "\\geq", cursor: 4, cat: "Relation", doc: "Greater than or equal to.", ex: "a \\geq b" },
    { cmd: "\\ge", args: "", insert: "\\ge", cursor: 3, cat: "Relation", doc: "Shorthand for \\geq.", ex: "a \\ge b" },
    { cmd: "\\ll", args: "", insert: "\\ll", cursor: 3, cat: "Relation", doc: "Much less than.", ex: "a \\ll b" },
    { cmd: "\\gg", args: "", insert: "\\gg", cursor: 3, cat: "Relation", doc: "Much greater than.", ex: "a \\gg b" },
    { cmd: "\\approx", args: "", insert: "\\approx", cursor: 7, cat: "Relation", doc: "Approximately equal to.", ex: "\\pi \\approx 3.14" },
    { cmd: "\\sim", args: "", insert: "\\sim", cursor: 4, cat: "Relation", doc: "Similar to / distributed as.", ex: "X \\sim \\mathcal{N}(0,1)" },
    { cmd: "\\simeq", args: "", insert: "\\simeq", cursor: 6, cat: "Relation", doc: "Asymptotically equal / isomorphic.", ex: "A \\simeq B" },
    { cmd: "\\cong", args: "", insert: "\\cong", cursor: 5, cat: "Relation", doc: "Congruent / isomorphic to.", ex: "G \\cong H" },
    { cmd: "\\equiv", args: "", insert: "\\equiv", cursor: 6, cat: "Relation", doc: "Identically equal / congruent.", ex: "a \\equiv b" },
    { cmd: "\\propto", args: "", insert: "\\propto", cursor: 7, cat: "Relation", doc: "Proportional to.", ex: "F \\propto a" },
    { cmd: "\\coloneqq", args: "", insert: "\\coloneqq", cursor: 9, cat: "Relation", doc: "Defined as (:=).", ex: "f(x) \\coloneqq x^2" },
    { cmd: "\\doteq", args: "", insert: "\\doteq", cursor: 6, cat: "Relation", doc: "Approaches the limit / dot equal.", ex: "a \\doteq b" },
    { cmd: "\\in", args: "", insert: "\\in", cursor: 3, cat: "Relation", doc: "Element of a set.", ex: "x \\in \\mathbb{R}" },
    { cmd: "\\notin", args: "", insert: "\\notin", cursor: 6, cat: "Relation", doc: "Not an element of a set.", ex: "x \\notin S" },
    { cmd: "\\ni", args: "", insert: "\\ni", cursor: 3, cat: "Relation", doc: "Contains as member.", ex: "S \\ni x" },
    { cmd: "\\subset", args: "", insert: "\\subset", cursor: 7, cat: "Relation", doc: "Proper subset.", ex: "A \\subset B" },
    { cmd: "\\subseteq", args: "", insert: "\\subseteq", cursor: 9, cat: "Relation", doc: "Subset or equal.", ex: "A \\subseteq B" },
    { cmd: "\\supset", args: "", insert: "\\supset", cursor: 7, cat: "Relation", doc: "Superset.", ex: "A \\supset B" },
    { cmd: "\\supseteq", args: "", insert: "\\supseteq", cursor: 9, cat: "Relation", doc: "Superset or equal.", ex: "A \\supseteq B" },
    { cmd: "\\subsetneq", args: "", insert: "\\subsetneq", cursor: 10, cat: "Relation", doc: "Strictly proper subset.", ex: "A \\subsetneq B" },
    { cmd: "\\perp", args: "", insert: "\\perp", cursor: 5, cat: "Relation", doc: "Perpendicular / orthogonal.", ex: "u \\perp v" },
    { cmd: "\\parallel", args: "", insert: "\\parallel", cursor: 9, cat: "Relation", doc: "Parallel to.", ex: "l_1 \\parallel l_2" },
    { cmd: "\\mid", args: "", insert: "\\mid", cursor: 4, cat: "Relation", doc: "Divides / conditional bar.", ex: "P(A \\mid B)" },
    { cmd: "\\nmid", args: "", insert: "\\nmid", cursor: 5, cat: "Relation", doc: "Does not divide.", ex: "a \\nmid b" },
    { cmd: "\\prec", args: "", insert: "\\prec", cursor: 5, cat: "Relation", doc: "Precedes.", ex: "a \\prec b" },
    { cmd: "\\succ", args: "", insert: "\\succ", cursor: 5, cat: "Relation", doc: "Succeeds.", ex: "a \\succ b" },
    { cmd: "\\models", args: "", insert: "\\models", cursor: 7, cat: "Relation", doc: "Models / entails.", ex: "\\Gamma \\models \\phi" },
    { cmd: "\\vdash", args: "", insert: "\\vdash", cursor: 6, cat: "Relation", doc: "Proves / syntactic entailment.", ex: "\\Gamma \\vdash \\phi" },
    // --- Arrows ---
    { cmd: "\\to", args: "", insert: "\\to", cursor: 3, cat: "Arrow", doc: "Right arrow (mapping / limit).", ex: "f: X \\to Y" },
    { cmd: "\\gets", args: "", insert: "\\gets", cursor: 5, cat: "Arrow", doc: "Left arrow (assignment).", ex: "x \\gets x + 1" },
    { cmd: "\\rightarrow", args: "", insert: "\\rightarrow", cursor: 11, cat: "Arrow", doc: "Right arrow.", ex: "A \\rightarrow B" },
    { cmd: "\\leftarrow", args: "", insert: "\\leftarrow", cursor: 10, cat: "Arrow", doc: "Left arrow.", ex: "A \\leftarrow B" },
    { cmd: "\\leftrightarrow", args: "", insert: "\\leftrightarrow", cursor: 15, cat: "Arrow", doc: "Left-right arrow.", ex: "A \\leftrightarrow B" },
    { cmd: "\\Rightarrow", args: "", insert: "\\Rightarrow", cursor: 11, cat: "Arrow", doc: "Double right arrow (implies).", ex: "P \\Rightarrow Q" },
    { cmd: "\\Leftarrow", args: "", insert: "\\Leftarrow", cursor: 10, cat: "Arrow", doc: "Double left arrow.", ex: "P \\Leftarrow Q" },
    { cmd: "\\Leftrightarrow", args: "", insert: "\\Leftrightarrow", cursor: 15, cat: "Arrow", doc: "Double left-right arrow (iff).", ex: "P \\Leftrightarrow Q" },
    { cmd: "\\implies", args: "", insert: "\\implies", cursor: 8, cat: "Arrow", doc: "Spaced logical implication arrow.", ex: "P \\implies Q" },
    { cmd: "\\impliedby", args: "", insert: "\\impliedby", cursor: 10, cat: "Arrow", doc: "Spaced reverse implication arrow.", ex: "P \\impliedby Q" },
    { cmd: "\\iff", args: "", insert: "\\iff", cursor: 4, cat: "Arrow", doc: "If and only if arrow.", ex: "P \\iff Q" },
    { cmd: "\\mapsto", args: "", insert: "\\mapsto", cursor: 7, cat: "Arrow", doc: "Maps element to image.", ex: "x \\mapsto x^2" },
    { cmd: "\\longmapsto", args: "", insert: "\\longmapsto", cursor: 11, cat: "Arrow", doc: "Long maps-to arrow.", ex: "x \\longmapsto x^2" },
    { cmd: "\\longrightarrow", args: "", insert: "\\longrightarrow", cursor: 15, cat: "Arrow", doc: "Long right arrow.", ex: "A \\longrightarrow B" },
    { cmd: "\\longleftarrow", args: "", insert: "\\longleftarrow", cursor: 14, cat: "Arrow", doc: "Long left arrow.", ex: "A \\longleftarrow B" },
    { cmd: "\\uparrow", args: "", insert: "\\uparrow", cursor: 8, cat: "Arrow", doc: "Up arrow.", ex: "\\uparrow" },
    { cmd: "\\downarrow", args: "", insert: "\\downarrow", cursor: 10, cat: "Arrow", doc: "Down arrow.", ex: "\\downarrow" },
    { cmd: "\\nearrow", args: "", insert: "\\nearrow", cursor: 8, cat: "Arrow", doc: "Northeast diagonal arrow.", ex: "\\nearrow" },
    { cmd: "\\searrow", args: "", insert: "\\searrow", cursor: 8, cat: "Arrow", doc: "Southeast diagonal arrow.", ex: "\\searrow" },
    { cmd: "\\hookrightarrow", args: "", insert: "\\hookrightarrow", cursor: 15, cat: "Arrow", doc: "Injective / inclusion arrow.", ex: "A \\hookrightarrow B" },
    { cmd: "\\xrightarrow", args: "[below]{above}", insert: "\\xrightarrow{}", cursor: 13, cat: "Arrow", doc: "Extensible right arrow with label above.", ex: "A \\xrightarrow{f} B" },
    { cmd: "\\xleftarrow", args: "[below]{above}", insert: "\\xleftarrow{}", cursor: 12, cat: "Arrow", doc: "Extensible left arrow with label above.", ex: "A \\xleftarrow{g} B" },
    // --- Logic & Symbols ---
    { cmd: "\\forall", args: "", insert: "\\forall", cursor: 7, cat: "Logic", doc: "Universal quantifier (for all).", ex: "\\forall x \\in S" },
    { cmd: "\\exists", args: "", insert: "\\exists", cursor: 7, cat: "Logic", doc: "Existential quantifier (there exists).", ex: "\\exists x" },
    { cmd: "\\nexists", args: "", insert: "\\nexists", cursor: 8, cat: "Logic", doc: "Does not exist.", ex: "\\nexists x" },
    { cmd: "\\neg", args: "", insert: "\\neg", cursor: 4, cat: "Logic", doc: "Logical negation.", ex: "\\neg P" },
    { cmd: "\\emptyset", args: "", insert: "\\emptyset", cursor: 9, cat: "Symbol", doc: "Empty set.", ex: "\\emptyset" },
    { cmd: "\\varnothing", args: "", insert: "\\varnothing", cursor: 11, cat: "Symbol", doc: "Slashed circle empty set.", ex: "\\varnothing" },
    { cmd: "\\top", args: "", insert: "\\top", cursor: 4, cat: "Symbol", doc: "Tautology / transpose symbol.", ex: "A^\\top" },
    { cmd: "\\bot", args: "", insert: "\\bot", cursor: 4, cat: "Symbol", doc: "Contradiction / bottom.", ex: "\\bot" },
    { cmd: "\\therefore", args: "", insert: "\\therefore", cursor: 10, cat: "Symbol", doc: "Therefore symbol.", ex: "\\therefore x=1" },
    { cmd: "\\because", args: "", insert: "\\because", cursor: 8, cat: "Symbol", doc: "Because symbol.", ex: "\\because a=b" },
    { cmd: "\\aleph", args: "", insert: "\\aleph", cursor: 6, cat: "Symbol", doc: "Aleph cardinal number.", ex: "\\aleph_0" },
    { cmd: "\\hbar", args: "", insert: "\\hbar", cursor: 5, cat: "Symbol", doc: "Reduced Planck constant.", ex: "\\hbar" },
    { cmd: "\\ell", args: "", insert: "\\ell", cursor: 4, cat: "Symbol", doc: "Script lowercase l.", ex: "\\ell" },
    { cmd: "\\Re", args: "", insert: "\\Re", cursor: 3, cat: "Symbol", doc: "Real part symbol.", ex: "\\Re(z)" },
    { cmd: "\\Im", args: "", insert: "\\Im", cursor: 3, cat: "Symbol", doc: "Imaginary part symbol.", ex: "\\Im(z)" },
    { cmd: "\\angle", args: "", insert: "\\angle", cursor: 6, cat: "Symbol", doc: "Geometric angle.", ex: "\\angle ABC" },
    { cmd: "\\degree", args: "", insert: "\\degree", cursor: 7, cat: "Symbol", doc: "Degree symbol.", ex: "90\\degree" },
    { cmd: "\\dots", args: "", insert: "\\dots", cursor: 5, cat: "Symbol", doc: "Smart ellipsis.", ex: "1, 2, \\dots, n" },
    { cmd: "\\ldots", args: "", insert: "\\ldots", cursor: 6, cat: "Symbol", doc: "Baseline ellipsis.", ex: "x_1, \\ldots, x_n" },
    { cmd: "\\cdots", args: "", insert: "\\cdots", cursor: 6, cat: "Symbol", doc: "Centered ellipsis.", ex: "1 + \\cdots + n" },
    { cmd: "\\vdots", args: "", insert: "\\vdots", cursor: 6, cat: "Symbol", doc: "Vertical ellipsis.", ex: "\\vdots" },
    { cmd: "\\ddots", args: "", insert: "\\ddots", cursor: 6, cat: "Symbol", doc: "Diagonal ellipsis.", ex: "\\ddots" },
    { cmd: "\\prime", args: "", insert: "\\prime", cursor: 6, cat: "Symbol", doc: "Prime symbol.", ex: "f^\\prime(x)" },
    { cmd: "\\square", args: "", insert: "\\square", cursor: 7, cat: "Symbol", doc: "QED / d'Alembertian square.", ex: "\\square" },
    { cmd: "\\blacksquare", args: "", insert: "\\blacksquare", cursor: 12, cat: "Symbol", doc: "Filled QED square.", ex: "\\blacksquare" },
    { cmd: "\\checkmark", args: "", insert: "\\checkmark", cursor: 10, cat: "Symbol", doc: "Checkmark symbol.", ex: "\\checkmark" },
    // --- Delimiters ---
    { cmd: "\\left(", args: "... \\right)", insert: "\\left(  \\right)", cursor: 7, cat: "Delimiter", doc: "Auto-scaling parentheses.", ex: "\\left(\\frac{a}{b}\\right)" },
    { cmd: "\\left[", args: "... \\right]", insert: "\\left[  \\right]", cursor: 7, cat: "Delimiter", doc: "Auto-scaling square brackets.", ex: "\\left[\\frac{a}{b}\\right]" },
    { cmd: "\\left\\{", args: "... \\right\\}", insert: "\\left\\{  \\right\\}", cursor: 8, cat: "Delimiter", doc: "Auto-scaling curly braces.", ex: "\\left\\{x \\mid x>0\\right\\}" },
    { cmd: "\\left|", args: "... \\right|", insert: "\\left|  \\right|", cursor: 7, cat: "Delimiter", doc: "Auto-scaling absolute value bars.", ex: "\\left|\\frac{a}{b}\\right|" },
    { cmd: "\\left\\|", args: "... \\right\\|", insert: "\\left\\|  \\right\\|", cursor: 8, cat: "Delimiter", doc: "Auto-scaling norm double bars.", ex: "\\left\\|\\vec{v}\\right\\|" },
    { cmd: "\\langle", args: "... \\rangle", insert: "\\langle , \\rangle", cursor: 8, cat: "Delimiter", doc: "Angle brackets / inner product.", ex: "\\langle u, v \\rangle" },
    { cmd: "\\lfloor", args: "... \\rfloor", insert: "\\lfloor  \\rfloor", cursor: 8, cat: "Delimiter", doc: "Floor brackets.", ex: "\\lfloor x \\rfloor" },
    { cmd: "\\lceil", args: "... \\rceil", insert: "\\lceil  \\rceil", cursor: 7, cat: "Delimiter", doc: "Ceiling brackets.", ex: "\\lceil x \\rceil" },
    { cmd: "\\right", args: "delim", insert: "\\right", cursor: 6, cat: "Delimiter", doc: "Closing auto-scaling delimiter.", ex: "\\left(x\\right)" },
    // --- Accents & Annotations ---
    { cmd: "\\hat", args: "{x}", insert: "\\hat{}", cursor: 5, cat: "Accent", doc: "Hat accent (estimator / unit vector).", ex: "\\hat{x}" },
    { cmd: "\\widehat", args: "{xy}", insert: "\\widehat{}", cursor: 9, cat: "Accent", doc: "Wide hat accent over multiple symbols.", ex: "\\widehat{ABC}" },
    { cmd: "\\tilde", args: "{x}", insert: "\\tilde{}", cursor: 7, cat: "Accent", doc: "Tilde accent.", ex: "\\tilde{x}" },
    { cmd: "\\widetilde", args: "{xy}", insert: "\\widetilde{}", cursor: 11, cat: "Accent", doc: "Wide tilde accent.", ex: "\\widetilde{xy}" },
    { cmd: "\\bar", args: "{x}", insert: "\\bar{}", cursor: 5, cat: "Accent", doc: "Overbar (mean / conjugate).", ex: "\\bar{x}" },
    { cmd: "\\overline", args: "{expr}", insert: "\\overline{}", cursor: 10, cat: "Accent", doc: "Line over an expression.", ex: "\\overline{x+y}" },
    { cmd: "\\underline", args: "{expr}", insert: "\\underline{}", cursor: 11, cat: "Accent", doc: "Line under an expression.", ex: "\\underline{x+y}" },
    { cmd: "\\vec", args: "{v}", insert: "\\vec{}", cursor: 5, cat: "Accent", doc: "Vector arrow accent.", ex: "\\vec{v}" },
    { cmd: "\\overrightarrow", args: "{AB}", insert: "\\overrightarrow{}", cursor: 16, cat: "Accent", doc: "Wide right arrow over symbols.", ex: "\\overrightarrow{AB}" },
    { cmd: "\\dot", args: "{x}", insert: "\\dot{}", cursor: 5, cat: "Accent", doc: "Single time-derivative dot.", ex: "\\dot{x}" },
    { cmd: "\\ddot", args: "{x}", insert: "\\ddot{}", cursor: 6, cat: "Accent", doc: "Second time-derivative double dot.", ex: "\\ddot{x}" },
    { cmd: "\\overbrace", args: "{expr}^{label}", insert: "\\overbrace{}^{}", cursor: 11, cat: "Accent", doc: "Horizontal brace above expression with label.", ex: "\\overbrace{a+b}^{2}" },
    { cmd: "\\underbrace", args: "{expr}_{label}", insert: "\\underbrace{}_{}", cursor: 12, cat: "Accent", doc: "Horizontal brace below expression with label.", ex: "\\underbrace{a+b}_{n}" },
    { cmd: "\\overset", args: "{top}{base}", insert: "\\overset{}{}", cursor: 9, cat: "Accent", doc: "Places a symbol above another.", ex: "\\overset{?}{=}" },
    { cmd: "\\underset", args: "{bot}{base}", insert: "\\underset{}{}", cursor: 10, cat: "Accent", doc: "Places a symbol below another.", ex: "\\underset{x}{\\min}" },
    { cmd: "\\cancel", args: "{expr}", insert: "\\cancel{}", cursor: 8, cat: "Accent", doc: "Draws a diagonal strike-through cancellation.", ex: "\\cancel{x}" },
    { cmd: "\\boxed", args: "{expr}", insert: "\\boxed{}", cursor: 7, cat: "Accent", doc: "Frames the expression in a box.", ex: "\\boxed{E=mc^2}" },
    // --- Fonts & Colors ---
    { cmd: "\\text", args: "{words}", insert: "\\text{}", cursor: 6, cat: "Font", doc: "Normal upright text inside math.", ex: "x \\text{ if } x>0" },
    { cmd: "\\mathrm", args: "{text}", insert: "\\mathrm{}", cursor: 8, cat: "Font", doc: "Upright Roman math font.", ex: "\\mathrm{d}x" },
    { cmd: "\\mathbf", args: "{text}", insert: "\\mathbf{}", cursor: 8, cat: "Font", doc: "Bold upright math font.", ex: "\\mathbf{v}" },
    { cmd: "\\mathit", args: "{text}", insert: "\\mathit{}", cursor: 8, cat: "Font", doc: "Italic math font.", ex: "\\mathit{diff}" },
    { cmd: "\\mathsf", args: "{text}", insert: "\\mathsf{}", cursor: 8, cat: "Font", doc: "Sans-serif math font.", ex: "\\mathsf{T}" },
    { cmd: "\\mathtt", args: "{text}", insert: "\\mathtt{}", cursor: 8, cat: "Font", doc: "Monospace typewriter math font.", ex: "\\mathtt{code}" },
    { cmd: "\\mathbb", args: "{R}", insert: "\\mathbb{}", cursor: 8, cat: "Font", doc: "Blackboard bold (sets \u211D, \u2115, \u2124, \u2102).", ex: "\\mathbb{R}^n" },
    { cmd: "\\mathcal", args: "{L}", insert: "\\mathcal{}", cursor: 9, cat: "Font", doc: "Calligraphic uppercase math font.", ex: "\\mathcal{L}" },
    { cmd: "\\mathfrak", args: "{g}", insert: "\\mathfrak{}", cursor: 10, cat: "Font", doc: "Fraktur / Lie algebra font.", ex: "\\mathfrak{g}" },
    { cmd: "\\mathscr", args: "{F}", insert: "\\mathscr{}", cursor: 9, cat: "Font", doc: "Formal script font.", ex: "\\mathscr{F}" },
    { cmd: "\\boldsymbol", args: "{sym}", insert: "\\boldsymbol{}", cursor: 12, cat: "Font", doc: "Bold Greek or math symbols.", ex: "\\boldsymbol{\\alpha}" },
    { cmd: "\\textcolor", args: "{color}{expr}", insert: "\\textcolor{}{}", cursor: 11, cat: "Color", doc: "Colors a math subexpression.", ex: "\\textcolor{crimson}{x^2}" },
    { cmd: "\\color", args: "{color}", insert: "\\color{}", cursor: 7, cat: "Color", doc: "Switches text color for following tokens.", ex: "{\\color{teal} x+y}" },
    { cmd: "\\colorbox", args: "{color}{text}", insert: "\\colorbox{}{}", cursor: 10, cat: "Color", doc: "Colored background box around text.", ex: "\\colorbox{gold}{x}" },
    // --- Spacing ---
    { cmd: "\\,", args: "", insert: "\\,", cursor: 2, cat: "Space", doc: "Thin space (3/18 em), standard before dx.", ex: "\\int x\\,dx" },
    { cmd: "\\;", args: "", insert: "\\;", cursor: 2, cat: "Space", doc: "Thick space (5/18 em).", ex: "a\\;b" },
    { cmd: "\\:", args: "", insert: "\\:", cursor: 2, cat: "Space", doc: "Medium space (4/18 em).", ex: "a\\:b" },
    { cmd: "\\!", args: "", insert: "\\!", cursor: 2, cat: "Space", doc: "Negative thin space.", ex: "a\\!b" },
    { cmd: "\\quad", args: "", insert: "\\quad", cursor: 5, cat: "Space", doc: "1em horizontal space.", ex: "a \\quad b" },
    { cmd: "\\qquad", args: "", insert: "\\qquad", cursor: 6, cat: "Space", doc: "2em horizontal space.", ex: "a \\qquad b" },
    { cmd: "\\phantom", args: "{expr}", insert: "\\phantom{}", cursor: 9, cat: "Space", doc: "Invisible box matching width & height of expr.", ex: "a\\phantom{=}b" },
    // --- Environments ---
    { cmd: "\\begin{aligned}", args: "... \\end{aligned}", insert: "\\begin{aligned}\n  &= \n\\end{aligned}", cursor: 18, cat: "Environment", doc: "Multi-line equations aligned at &.", ex: "\\begin{aligned} a &= 1 \\\\ b &= 2 \\end{aligned}" },
    { cmd: "\\begin{gathered}", args: "... \\end{gathered}", insert: "\\begin{gathered}\n  \n\\end{gathered}", cursor: 19, cat: "Environment", doc: "Centered multi-line equations.", ex: "\\begin{gathered} a=1 \\\\ b=2 \\end{gathered}" },
    { cmd: "\\begin{matrix}", args: "... \\end{matrix}", insert: "\\begin{matrix}\n   &  \\\\\n   & \n\\end{matrix}", cursor: 17, cat: "Environment", doc: "Plain matrix without brackets.", ex: "\\begin{matrix} a & b \\\\ c & d \\end{matrix}" },
    { cmd: "\\begin{pmatrix}", args: "... \\end{pmatrix}", insert: "\\begin{pmatrix}\n   &  \\\\\n   & \n\\end{pmatrix}", cursor: 18, cat: "Environment", doc: "Parenthesized matrix.", ex: "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}" },
    { cmd: "\\begin{bmatrix}", args: "... \\end{bmatrix}", insert: "\\begin{bmatrix}\n   &  \\\\\n   & \n\\end{bmatrix}", cursor: 18, cat: "Environment", doc: "Square-bracket matrix.", ex: "\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}" },
    { cmd: "\\begin{Bmatrix}", args: "... \\end{Bmatrix}", insert: "\\begin{Bmatrix}\n   &  \\\\\n   & \n\\end{Bmatrix}", cursor: 18, cat: "Environment", doc: "Curly-brace matrix.", ex: "\\begin{Bmatrix} a & b \\\\ c & d \\end{Bmatrix}" },
    { cmd: "\\begin{vmatrix}", args: "... \\end{vmatrix}", insert: "\\begin{vmatrix}\n   &  \\\\\n   & \n\\end{vmatrix}", cursor: 18, cat: "Environment", doc: "Determinant matrix with single vertical bars.", ex: "\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}" },
    { cmd: "\\begin{Vmatrix}", args: "... \\end{Vmatrix}", insert: "\\begin{Vmatrix}\n   &  \\\\\n   & \n\\end{Vmatrix}", cursor: 18, cat: "Environment", doc: "Norm matrix with double vertical bars.", ex: "\\begin{Vmatrix} a & b \\\\ c & d \\end{Vmatrix}" },
    { cmd: "\\begin{cases}", args: "... \\end{cases}", insert: "\\begin{cases}\n   & \\text{if }  \\\\\n   & \\text{otherwise}\n\\end{cases}", cursor: 16, cat: "Environment", doc: "Piecewise function definition.", ex: "\\begin{cases} x & x\\ge 0 \\\\ -x & x<0 \\end{cases}" },
    { cmd: "\\begin{dcases}", args: "... \\end{dcases}", insert: "\\begin{dcases}\n   & \\text{if }  \\\\\n   & \\text{otherwise}\n\\end{dcases}", cursor: 17, cat: "Environment", doc: "Display-style piecewise cases.", ex: "\\begin{dcases} \\frac{1}{x} & x\\neq 0 \\\\ 0 & x=0 \\end{dcases}" },
    { cmd: "\\begin{array}", args: "{cols} ... \\end{array}", insert: "\\begin{array}{cc}\n   &  \\\\\n   & \n\\end{array}", cursor: 20, cat: "Environment", doc: "Custom column-aligned array (l, c, r, |).", ex: "\\begin{array}{c|c} 1 & 2 \\\\ \\hline 3 & 4 \\end{array}" },
    // --- Counters ---
    { cmd: "\\stepcounter", args: "{name}", insert: "\\stepcounter{}", cursor: 13, cat: "Counter", doc: "Increments a custom counter by 1.", ex: "\\text{(counter +1)}" },
    { cmd: "\\setcounter", args: "{name}{val}", insert: "\\setcounter{}{}", cursor: 12, cat: "Counter", doc: "Sets a custom counter to a specific integer.", ex: "\\text{(set counter)}" },
    { cmd: "\\addtocounter", args: "{name}{delta}", insert: "\\addtocounter{}{}", cursor: 14, cat: "Counter", doc: "Adds an integer delta to a custom counter.", ex: "\\text{(add counter)}" },
    { cmd: "\\arabic", args: "{name}", insert: "\\arabic{}", cursor: 8, cat: "Counter", doc: "Prints a custom counter as Arabic numerals (1, 2, 3).", ex: "1, 2, 3" },
    { cmd: "\\roman", args: "{name}", insert: "\\roman{}", cursor: 7, cat: "Counter", doc: "Prints a custom counter as lowercase Roman numerals.", ex: "\\text{i, ii, iii}" },
    { cmd: "\\Roman", args: "{name}", insert: "\\Roman{}", cursor: 7, cat: "Counter", doc: "Prints a custom counter as uppercase Roman numerals.", ex: "\\text{I, II, III}" }
  ];
  function toRoman(num) {
    const n = Math.max(0, Math.floor(Number(num) || 0));
    if (n === 0) return "0";
    const map = [[1e3, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
    let rem = n;
    let out = "";
    for (const [val, sym] of map) {
      while (rem >= val) {
        out += sym;
        rem -= val;
      }
    }
    return out;
  }
  __name(toRoman, "toRoman");
  function toAlph(num) {
    const n = Math.max(1, Math.floor(Number(num) || 1));
    return String.fromCharCode(96 + ((n - 1) % 26 + 1));
  }
  __name(toAlph, "toAlph");
  function readBalancedBraces(src, startIdx) {
    if (src[startIdx] !== "{") return null;
    let depth = 0;
    for (let i = startIdx; i < src.length; i++) {
      if (src[i] === "\\") {
        i++;
        continue;
      }
      if (src[i] === "{") depth++;
      else if (src[i] === "}") {
        depth--;
        if (depth === 0) return { content: src.slice(startIdx + 1, i), end: i + 1 };
      }
    }
    return null;
  }
  __name(readBalancedBraces, "readBalancedBraces");
  function compileLatexConfig(settings) {
    const cfg = { ...DEFAULT_SETTINGS, ...settings || {} };
    const macros = {};
    const environments = [];
    const counterDefaults = {};
    if (cfg.macros && typeof cfg.macros === "object") {
      for (const [k, v] of Object.entries(cfg.macros)) {
        if (!k || typeof v !== "string") continue;
        const key = k.startsWith("\\") ? k.trim() : `\\${k.trim()}`;
        macros[key] = v;
      }
    }
    if (Array.isArray(cfg.environments)) {
      for (const env of cfg.environments) {
        if (env && env.name) {
          environments.push({
            name: String(env.name).trim(),
            args: Number(env.args) || 0,
            before: String(env.before || ""),
            after: String(env.after || "")
          });
        }
      }
    }
    if (Array.isArray(cfg.counters)) {
      for (const c of cfg.counters) {
        if (c && c.name) {
          counterDefaults[String(c.name).trim()] = Number(c.initial) || 0;
        }
      }
    }
    let rawPrefix = "";
    const preamble = typeof cfg.customPreamble === "string" ? cfg.customPreamble : "";
    if (preamble.trim().length > 0) {
      const stripped = preamble.replace(/(^|[^\\])%[^\n]*/g, "$1");
      let i = 0;
      const leftovers = [];
      while (i < stripped.length) {
        const rest = stripped.slice(i);
        const nc = rest.match(/^\\(?:re|provide)?newcommand\*?\s*\{\s*(\\[a-zA-Z]+)\s*\}\s*(?:\[(\d+)\])?\s*/);
        if (nc) {
          const body = readBalancedBraces(stripped, i + nc[0].length);
          if (body) {
            macros[nc[1]] = body.content;
            i = body.end;
            continue;
          }
        }
        const dmo = rest.match(/^\\DeclareMathOperator(\*?)\s*\{\s*(\\[a-zA-Z]+)\s*\}\s*/);
        if (dmo) {
          const body = readBalancedBraces(stripped, i + dmo[0].length);
          if (body) {
            macros[dmo[2]] = dmo[1] ? `\\operatorname*{${body.content}}` : `\\operatorname{${body.content}}`;
            i = body.end;
            continue;
          }
        }
        const defM = rest.match(/^\\(?:g|e|x)?def\s*(\\[a-zA-Z]+)\s*(?:#\d)*\s*/);
        if (defM) {
          const body = readBalancedBraces(stripped, i + defM[0].length);
          if (body) {
            macros[defM[1]] = body.content;
            i = body.end;
            continue;
          }
        }
        const ne = rest.match(/^\\(?:re)?newenvironment\s*\{\s*([a-zA-Z0-9_*]+)\s*\}\s*(?:\[(\d+)\])?\s*/);
        if (ne) {
          const beforeGrp = readBalancedBraces(stripped, i + ne[0].length);
          if (beforeGrp) {
            let afterIdx = beforeGrp.end;
            while (afterIdx < stripped.length && /\s/.test(stripped[afterIdx])) afterIdx++;
            const afterGrp = readBalancedBraces(stripped, afterIdx);
            if (afterGrp) {
              environments.push({
                name: ne[1],
                args: Number(ne[2]) || 0,
                before: beforeGrp.content,
                after: afterGrp.content
              });
              i = afterGrp.end;
              continue;
            }
          }
        }
        const ncnt = rest.match(/^\\newcounter\s*\{\s*([a-zA-Z0-9_]+)\s*\}/);
        if (ncnt) {
          if (!(ncnt[1] in counterDefaults)) counterDefaults[ncnt[1]] = 0;
          i += ncnt[0].length;
          continue;
        }
        const scnt = rest.match(/^\\setcounter\s*\{\s*([a-zA-Z0-9_]+)\s*\}\s*\{\s*(-?\d+)\s*\}/);
        if (scnt) {
          counterDefaults[scnt[1]] = Number(scnt[2]) || 0;
          i += scnt[0].length;
          continue;
        }
        leftovers.push(stripped[i]);
        i++;
      }
      rawPrefix = leftovers.join("").trim();
    }
    const compiledEnvs = environments.map((env) => {
      const escName = env.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return {
        ...env,
        re: new RegExp(`\\\\begin\\{${escName}\\}([\\s\\S]*?)\\\\end\\{${escName}\\}`, "g")
      };
    });
    const hasDefaultCounters = Object.keys(counterDefaults).length > 0;
    const theCounterRegexCache = /* @__PURE__ */ new Map();
    const getTheCounterRe = /* @__PURE__ */ __name((name) => {
      let re = theCounterRegexCache.get(name);
      if (!re) {
        re = new RegExp(`\\\\the${name}\\b`, "g");
        theCounterRegexCache.set(name, re);
      }
      return re;
    }, "getTheCounterRe");
    const COUNTER_CMD_RE = /\\(?:(?:ref)?stepcounter|setcounter|addtocounter|arabic|roman|Roman|alph|Alph|the[a-zA-Z0-9_]+)\b/;
    const preprocess = /* @__PURE__ */ __name((latex, counterState) => {
      let out = rawPrefix ? `${rawPrefix} ${latex}` : latex;
      if (compiledEnvs.length > 0 && out.includes("\\begin{")) {
        for (const env of compiledEnvs) {
          env.re.lastIndex = 0;
          out = out.replace(env.re, (_, body) => {
            let inner = body;
            const capturedArgs = [];
            for (let a = 0; a < env.args; a++) {
              inner = inner.trimStart();
              const grp = readBalancedBraces(inner, 0);
              if (!grp) break;
              capturedArgs.push(grp.content);
              inner = inner.slice(grp.end);
            }
            const sub = /* @__PURE__ */ __name((tpl) => tpl.replace(/#(\d)/g, (__, idx) => capturedArgs[Number(idx) - 1] ?? ""), "sub");
            return `${sub(env.before)}${inner}${sub(env.after)}`;
          });
        }
      }
      if (!COUNTER_CMD_RE.test(out)) {
        return out;
      }
      const state = counterState || { ...counterDefaults };
      const ensure = /* @__PURE__ */ __name((name) => {
        if (!(name in state)) state[name] = counterDefaults[name] || 0;
        return state[name];
      }, "ensure");
      out = out.replace(/\\(?:ref)?stepcounter\{([a-zA-Z0-9_]+)\}/g, (_, name) => {
        state[name] = ensure(name) + 1;
        return "";
      });
      out = out.replace(/\\setcounter\{([a-zA-Z0-9_]+)\}\{(-?\d+)\}/g, (_, name, val) => {
        state[name] = Number(val) || 0;
        return "";
      });
      out = out.replace(/\\addtocounter\{([a-zA-Z0-9_]+)\}\{(-?\d+)\}/g, (_, name, delta) => {
        state[name] = ensure(name) + (Number(delta) || 0);
        return "";
      });
      out = out.replace(/\\arabic\{([a-zA-Z0-9_]+)\}/g, (_, name) => String(ensure(name)));
      out = out.replace(/\\roman\{([a-zA-Z0-9_]+)\}/g, (_, name) => toRoman(ensure(name)).toLowerCase());
      out = out.replace(/\\Roman\{([a-zA-Z0-9_]+)\}/g, (_, name) => toRoman(ensure(name)));
      out = out.replace(/\\alph\{([a-zA-Z0-9_]+)\}/g, (_, name) => toAlph(ensure(name)));
      out = out.replace(/\\Alph\{([a-zA-Z0-9_]+)\}/g, (_, name) => toAlph(ensure(name)).toUpperCase());
      if (hasDefaultCounters || out.includes("\\the")) {
        const seen = /* @__PURE__ */ new Set();
        for (const name of Object.keys(counterDefaults)) {
          seen.add(name);
          if (out.includes(`\\the${name}`)) {
            const theRe = getTheCounterRe(name);
            theRe.lastIndex = 0;
            out = out.replace(theRe, () => String(ensure(name)));
          }
        }
        for (const name of Object.keys(state)) {
          if (seen.has(name)) continue;
          if (out.includes(`\\the${name}`)) {
            const theRe = getTheCounterRe(name);
            theRe.lastIndex = 0;
            out = out.replace(theRe, () => String(ensure(name)));
          }
        }
      }
      return out;
    }, "preprocess");
    return { macros, environments, counterDefaults, rawPrefix, preprocess };
  }
  __name(compileLatexConfig, "compileLatexConfig");
  function buildAutocompleteList(compiled) {
    const list = [...LATEX_CATALOG];
    const existing = new Set(list.map((c) => c.cmd));
    for (const [cmd, body] of Object.entries(compiled.macros || {})) {
      if (existing.has(cmd)) continue;
      const argCount = (body.match(/#\d/g) || []).reduce((max, t) => Math.max(max, Number(t[1])), 0);
      const argsHint = argCount > 0 ? Array.from({ length: argCount }, (_, i) => `{#${i + 1}}`).join("") : "";
      const insert = argCount > 0 ? `${cmd}${"{}".repeat(argCount)}` : cmd;
      const cursor = argCount > 0 ? cmd.length + 1 : cmd.length;
      list.unshift({
        cmd,
        args: argsHint,
        insert,
        cursor,
        cat: "Custom Macro",
        doc: `User macro \u2192 ${body}`,
        ex: argCount === 0 ? cmd : body
      });
      existing.add(cmd);
    }
    for (const env of compiled.environments || []) {
      const cmd = `\\begin{${env.name}}`;
      if (existing.has(cmd)) continue;
      const insert = `\\begin{${env.name}}
  
\\end{${env.name}}`;
      list.unshift({
        cmd,
        args: env.args > 0 ? `${"{arg}".repeat(env.args)} ...` : `... \\end{${env.name}}`,
        insert,
        cursor: cmd.length + 3,
        cat: "Custom Env",
        doc: `User environment (${env.before} ... ${env.after})`,
        ex: `${env.before} x ${env.after}`
      });
      existing.add(cmd);
    }
    for (const name of Object.keys(compiled.counterDefaults || {})) {
      const cmd = `\\the${name}`;
      if (existing.has(cmd)) continue;
      list.unshift({
        cmd,
        args: "",
        insert: cmd,
        cursor: cmd.length,
        cat: "Custom Counter",
        doc: `Prints current value of custom counter "${name}".`,
        ex: String(compiled.counterDefaults[name] || 0)
      });
      existing.add(cmd);
    }
    return list.map((item) => ({
      ...item,
      cmdLower: item.cmd.toLowerCase()
    }));
  }
  __name(buildAutocompleteList, "buildAutocompleteList");
  function highlightLatex(src) {
    if (!src) return "";
    const re = /(%[^\n]*)|(\\[a-zA-Z]+|\\[^a-zA-Z\s])|([{}[\]()])|([\^_&])|(\d+(?:\.\d+)?)/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = re.exec(src)) !== null) {
      if (m.index > last) out += escapeHtml(src.slice(last, m.index));
      if (m[1]) out += `<span class="teq-hl-comment">${escapeHtml(m[1])}</span>`;
      else if (m[2]) out += `<span class="teq-hl-cmd">${escapeHtml(m[2])}</span>`;
      else if (m[3]) out += `<span class="teq-hl-brace">${escapeHtml(m[3])}</span>`;
      else if (m[4]) out += `<span class="teq-hl-op">${escapeHtml(m[4])}</span>`;
      else if (m[5]) out += `<span class="teq-hl-num">${escapeHtml(m[5])}</span>`;
      last = re.lastIndex;
    }
    if (last < src.length) out += escapeHtml(src.slice(last));
    if (src.endsWith("\n")) out += " ";
    return out;
  }
  __name(highlightLatex, "highlightLatex");

  // plugins/equation/src/constants.js
  var EQ_URL_PREFIX = "https://thymer.eq/#";
  var EQ_NEW_TOKEN = "__new__";
  var EQ_ANCHOR_CHAR = "\u2211";
  var EQ_SELECTOR = 'a[href^="https://thymer.eq/#"], [data-teq-href^="https://thymer.eq/#"], [data-href^="https://thymer.eq/#"], [data-url^="https://thymer.eq/#"], [data-link^="https://thymer.eq/#"]';
  var SETTINGS_STORAGE_KEY = "thymer.equation.settings.v1";
  var KATEX_CACHE_MAX = 400;
  var DIM_CACHE_MAX = 250;
  var KATEX_CDNS = [
    {
      js: "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js",
      css: "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css"
    },
    {
      js: "https://unpkg.com/katex@0.16.11/dist/katex.min.js",
      css: "https://unpkg.com/katex@0.16.11/dist/katex.min.css"
    }
  ];
  var SQRT_X_SVG = '<svg class="teq-icon" width="15" height="14" viewBox="0 0 18 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M1.5 9.2L4.1 13.5L7.6 2.5H16.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.2 6.8L14.8 12.2M14.8 6.8L10.2 12.2" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/></svg>';
  var SETTINGS_NAV = [
    { id: "general", group: "Preferences", label: "Autocomplete", icon: "ti-sparkles", keywords: "autocomplete docs hints documentation suggestions" },
    { id: "macros", group: "LaTeX Engine", label: "Macros", icon: "ti-math-function", keywords: "macros newcommand shortcuts commands" },
    { id: "environments", group: "LaTeX Engine", label: "Environments", icon: "ti-brackets", keywords: "environments begin end newenvironment" },
    { id: "counters", group: "LaTeX Engine", label: "Counters", icon: "ti-hash", keywords: "counters stepcounter setcounter numbering" },
    { id: "preamble", group: "LaTeX Engine", label: "Global Preamble", icon: "ti-code", keywords: "preamble global custom latex code header" }
  ];

  // plugins/equation/src/segments.js
  function getEquationHref(el) {
    if (!el || !el.getAttribute) return "";
    return el.dataset?.teqHref || el.getAttribute("href") || el.getAttribute("data-href") || el.getAttribute("data-url") || el.getAttribute("data-link") || "";
  }
  __name(getEquationHref, "getEquationHref");
  function encodeEquationUrl(latex) {
    return EQ_URL_PREFIX + encodeURIComponent(latex);
  }
  __name(encodeEquationUrl, "encodeEquationUrl");
  function decodeEquationUrl(url) {
    if (!url || typeof url !== "string" || !url.startsWith(EQ_URL_PREFIX)) return null;
    try {
      return decodeURIComponent(url.slice(EQ_URL_PREFIX.length));
    } catch {
      return url.slice(EQ_URL_PREFIX.length);
    }
  }
  __name(decodeEquationUrl, "decodeEquationUrl");
  function makeEquationSegment(latex) {
    return {
      type: "linkobj",
      text: { link: encodeEquationUrl(latex), title: EQ_ANCHOR_CHAR }
    };
  }
  __name(makeEquationSegment, "makeEquationSegment");
  function isEquationSegment(seg) {
    return Boolean(
      seg && seg.type === "linkobj" && seg.text && typeof seg.text.link === "string" && seg.text.link.startsWith(EQ_URL_PREFIX)
    );
  }
  __name(isEquationSegment, "isEquationSegment");
  function parseLegacyDollarTokens(text) {
    if (!text || text.indexOf("$") === -1) {
      return [{ type: "text", raw: text || "", start: 0, end: (text || "").length }];
    }
    const tokens = [];
    const len = text.length;
    let i = 0;
    let textStart = 0;
    const isEscaped = /* @__PURE__ */ __name((idx) => {
      let bs = 0;
      for (let k = idx - 1; k >= 0 && text[k] === "\\"; k--) bs++;
      return bs % 2 === 1;
    }, "isEscaped");
    const flush = /* @__PURE__ */ __name((endIdx) => {
      if (endIdx > textStart) {
        tokens.push({ type: "text", raw: text.slice(textStart, endIdx), start: textStart, end: endIdx });
      }
    }, "flush");
    while (i < len) {
      if (text[i] === "$" && !isEscaped(i)) {
        if (i + 1 < len && text[i + 1] === "$") {
          let close = -1;
          for (let j = i + 2; j < len - 1; j++) {
            if (text[j] === "$" && text[j + 1] === "$" && !isEscaped(j)) {
              close = j;
              break;
            }
          }
          if (close !== -1) {
            const inner = text.slice(i + 2, close).trim();
            if (inner.length > 0) {
              flush(i);
              tokens.push({ type: "math", raw: text.slice(i, close + 2), latex: inner, start: i, end: close + 2 });
              i = close + 2;
              textStart = i;
              continue;
            }
          }
        }
        if (i + 1 < len && text[i + 1] !== " " && text[i + 1] !== "	" && text[i + 1] !== "$") {
          let close = -1;
          for (let j = i + 1; j < len; j++) {
            if (text[j] === "\\") {
              j++;
              continue;
            }
            if (text[j] === "$" && text[j - 1] !== " " && text[j - 1] !== "	") {
              close = j;
              break;
            }
          }
          if (close !== -1) {
            const inner = text.slice(i + 1, close);
            if (inner.trim().length > 0) {
              flush(i);
              tokens.push({ type: "math", raw: text.slice(i, close + 1), latex: inner, start: i, end: close + 1 });
              i = close + 1;
              textStart = i;
              continue;
            }
          }
        }
      }
      i++;
    }
    flush(len);
    return tokens;
  }
  __name(parseLegacyDollarTokens, "parseLegacyDollarTokens");
  function formatEquationMarkdown(latex) {
    const clean = (latex || "").trim();
    if (!clean || clean === EQ_NEW_TOKEN) return "";
    return `$$${clean}$$`;
  }
  __name(formatEquationMarkdown, "formatEquationMarkdown");
  function replaceEqLinksInPlain(text, fallbackLatexList = null) {
    if (!text || typeof text !== "string") return text;
    let out = text;
    out = out.replace(/\[[^\]]*\]\((https:\/\/thymer\.eq\/#[^)\s]+)\)/g, (_, url) => {
      const dec = decodeEquationUrl(url);
      return dec !== null ? formatEquationMarkdown(dec) : _;
    });
    out = out.replace(/https:\/\/thymer\.eq\/#[^\s)<>"']+/g, (url) => {
      const dec = decodeEquationUrl(url);
      return dec !== null ? formatEquationMarkdown(dec) : url;
    });
    if (out.includes(EQ_ANCHOR_CHAR) && Array.isArray(fallbackLatexList) && fallbackLatexList.length > 0) {
      let idx = 0;
      out = out.replaceAll(EQ_ANCHOR_CHAR, () => {
        const latex = fallbackLatexList[idx++];
        return latex ? formatEquationMarkdown(latex) : EQ_ANCHOR_CHAR;
      });
    }
    return out.replace(/\u200b/g, "");
  }
  __name(replaceEqLinksInPlain, "replaceEqLinksInPlain");
  function extractEqLatexFromHtml(html) {
    if (!html || typeof html !== "string") return [];
    const found = [];
    const re = /href=["'](https:\/\/thymer\.eq\/#[^"']+)["']/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      const dec = decodeEquationUrl(m[1]);
      if (dec !== null && dec !== EQ_NEW_TOKEN) found.push(dec);
    }
    return found;
  }
  __name(extractEqLatexFromHtml, "extractEqLatexFromHtml");
  function replaceEqLinksInHtml(html) {
    if (!html || typeof html !== "string" || !html.includes("thymer.eq/#")) return html;
    return html.replace(/<a\b[^>]*href=["'](https:\/\/thymer\.eq\/#[^"']+)["'][^>]*>[\s\S]*?<\/a>/gi, (full, url) => {
      const dec = decodeEquationUrl(url);
      return dec !== null ? escapeHtml(formatEquationMarkdown(dec)) : full;
    });
  }
  __name(replaceEqLinksInHtml, "replaceEqLinksInHtml");
  function getLinePlainText(segments) {
    if (!Array.isArray(segments)) return "";
    return segments.map((s) => typeof s.text === "string" ? s.text : "").join("");
  }
  __name(getLinePlainText, "getLinePlainText");
  function convertDollarTokensInSegments(segments, caretOffset, forceAll = false, isValidLatex = null) {
    if (!Array.isArray(segments)) return { changed: false, segments: [], convertedEqIndex: -1 };
    let changed = false;
    let segOffset = 0;
    let eqCount = 0;
    let lastConvertedEqIdx = -1;
    const out = [];
    const pushText = /* @__PURE__ */ __name((txt) => {
      if (!txt) return;
      if (out.length > 0 && out[out.length - 1].type === "text" && typeof out[out.length - 1].text === "string") {
        out[out.length - 1].text += txt;
      } else {
        out.push({ type: "text", text: txt });
      }
    }, "pushText");
    for (const seg of segments) {
      if (seg.type === "text" && typeof seg.text === "string") {
        if (seg.text.includes("$")) {
          const tokens = parseLegacyDollarTokens(seg.text);
          if (tokens.some((t) => t.type === "math")) {
            for (const tok of tokens) {
              if (tok.type === "text") {
                pushText(tok.raw);
              } else {
                const absStart = segOffset + tok.start;
                const absEnd = segOffset + tok.end;
                const outside = forceAll || caretOffset === null || caretOffset < absStart || caretOffset > absEnd;
                const valid = !isValidLatex || isValidLatex(tok.latex);
                if (outside && valid) {
                  changed = true;
                  out.push(makeEquationSegment(tok.latex));
                  lastConvertedEqIdx = eqCount;
                  eqCount++;
                } else {
                  pushText(tok.raw);
                }
              }
            }
            segOffset += seg.text.length;
            continue;
          }
        }
        pushText(seg.text);
        segOffset += seg.text.length;
        continue;
      }
      if (isEquationSegment(seg)) eqCount++;
      out.push({ type: seg.type, text: seg.text });
      segOffset += typeof seg.text === "string" ? seg.text.length : isEquationSegment(seg) ? 1 : typeof seg.text?.title === "string" ? seg.text.title.length : 1;
    }
    if (changed && out.length > 0 && isEquationSegment(out[out.length - 1])) {
      out.push({ type: "text", text: " " });
    }
    return { changed, segments: out, convertedEqIndex: lastConvertedEqIdx };
  }
  __name(convertDollarTokensInSegments, "convertDollarTokensInSegments");
  function findBoundaryDollarToken(segments, caretOffset, dir) {
    if (!Array.isArray(segments) || typeof caretOffset !== "number") return null;
    let segOffset = 0;
    for (const seg of segments) {
      if (seg.type === "text" && typeof seg.text === "string") {
        if (seg.text.includes("$")) {
          for (const tok of parseLegacyDollarTokens(seg.text)) {
            if (tok.type !== "math") continue;
            const absStart = segOffset + tok.start;
            const absEnd = segOffset + tok.end;
            if (dir === "right" && caretOffset === absEnd) return { ...tok, absStart, absEnd };
            if (dir === "left" && caretOffset === absStart) return { ...tok, absStart, absEnd };
          }
        }
        segOffset += seg.text.length;
      } else {
        segOffset += typeof seg.text === "string" ? seg.text.length : isEquationSegment(seg) ? 1 : typeof seg.text?.title === "string" ? seg.text.title.length : 1;
      }
    }
    return null;
  }
  __name(findBoundaryDollarToken, "findBoundaryDollarToken");
  function splitSegmentsAroundEquation(segments, targetEqIndex) {
    if (!Array.isArray(segments)) return null;
    let eqIdx = 0;
    let splitPos = -1;
    for (let i = 0; i < segments.length; i++) {
      if (isEquationSegment(segments[i])) {
        if (eqIdx === targetEqIndex) {
          splitPos = i;
          break;
        }
        eqIdx++;
      }
    }
    if (splitPos === -1) return null;
    const cloneList = /* @__PURE__ */ __name((arr) => arr.map((s) => ({ type: s.type, text: s.text })), "cloneList");
    const before = cloneList(segments.slice(0, splitPos));
    const eqSeg = [{ type: segments[splitPos].type, text: segments[splitPos].text }];
    const after = cloneList(segments.slice(splitPos + 1));
    while (before.length > 0 && before[before.length - 1].type === "text" && typeof before[before.length - 1].text === "string") {
      const trimmed = before[before.length - 1].text.replace(/\s+$/, "");
      if (trimmed.length === 0) before.pop();
      else {
        before[before.length - 1].text = trimmed;
        break;
      }
    }
    while (after.length > 0 && after[0].type === "text" && typeof after[0].text === "string") {
      const trimmed = after[0].text.replace(/^\s+/, "");
      if (trimmed.length === 0) after.shift();
      else {
        after[0].text = trimmed;
        break;
      }
    }
    const hasMeaningful = /* @__PURE__ */ __name((list) => list.some((s) => s.type !== "text" || typeof s.text === "string" && s.text.trim().length > 0), "hasMeaningful");
    return {
      before,
      eqSeg,
      after,
      hasBefore: hasMeaningful(before),
      hasAfter: hasMeaningful(after)
    };
  }
  __name(splitSegmentsAroundEquation, "splitSegmentsAroundEquation");
  function updateEquationLinkSegment(segments, targetEqIndex, newLatex, remove, matchNewToken) {
    if (!Array.isArray(segments)) return { changed: false, segments: [] };
    let eqIdx = 0;
    let changed = false;
    const next = [];
    for (const seg of segments) {
      if (!changed && isEquationSegment(seg)) {
        const decoded = decodeEquationUrl(seg.text.link);
        const isTarget = matchNewToken ? decoded === EQ_NEW_TOKEN : eqIdx === targetEqIndex;
        if (isTarget) {
          changed = true;
          const clean = (newLatex || "").trim();
          if (!remove && clean.length > 0) next.push(makeEquationSegment(clean));
          eqIdx++;
          continue;
        }
        eqIdx++;
      }
      next.push({ type: seg.type, text: seg.text });
    }
    if (next.length === 0) next.push({ type: "text", text: "" });
    return { changed, segments: next };
  }
  __name(updateEquationLinkSegment, "updateEquationLinkSegment");
  function insertEquationAtOffset(segments, caretOffset) {
    const list = Array.isArray(segments) ? segments.map((s) => ({ type: s.type, text: s.text })) : [];
    if (list.length === 0 || list.length === 1 && list[0].type === "text" && list[0].text === "") {
      return [makeEquationSegment(EQ_NEW_TOKEN), { type: "text", text: " " }];
    }
    if (typeof caretOffset !== "number" || caretOffset < 0 || Number.isNaN(caretOffset)) {
      const out2 = [...list];
      out2.push(makeEquationSegment(EQ_NEW_TOKEN));
      out2.push({ type: "text", text: " " });
      return out2;
    }
    let rem = Math.max(0, Math.floor(caretOffset));
    const out = [];
    let inserted = false;
    for (let i = 0; i < list.length; i++) {
      const seg = list[i];
      if (!inserted) {
        if (typeof seg.text === "string") {
          const len = seg.text.length;
          if (rem <= len) {
            const before = seg.text.slice(0, rem);
            const after = seg.text.slice(rem);
            if (before.length > 0) out.push({ type: seg.type, text: before });
            out.push(makeEquationSegment(EQ_NEW_TOKEN));
            if (after.length > 0) {
              out.push({ type: seg.type, text: after });
            } else if (i === list.length - 1) {
              out.push({ type: "text", text: " " });
            }
            inserted = true;
            continue;
          }
          rem -= len;
        } else {
          const segLen = isEquationSegment(seg) ? 1 : typeof seg.text?.title === "string" ? seg.text.title.length : 1;
          if (rem === 0) {
            out.push(makeEquationSegment(EQ_NEW_TOKEN));
            out.push(seg);
            inserted = true;
            continue;
          }
          rem = Math.max(0, rem - segLen);
        }
      }
      out.push(seg);
    }
    if (!inserted) {
      out.push(makeEquationSegment(EQ_NEW_TOKEN));
      out.push({ type: "text", text: " " });
    }
    return out;
  }
  __name(insertEquationAtOffset, "insertEquationAtOffset");

  // plugins/equation/src/styles.js
  function buildCSS() {
    return buildThymerUICSS() + /* css */
    `
		body.teq-editing-active .listview-caret-self:not(.teq-caret) {
			opacity: 0 !important;
			visibility: hidden !important;
			pointer-events: none !important;
		}

		/* Transi\xE7\xE3o sincronizada de altura e deslocamento vertical do cursor nativo ao entrar/sair de blocos maiores */
		div.listview-caret-self:not(.teq-caret) {
			transition: rotate 0.1s ease-in-out, height 90ms cubic-bezier(0.2, 0.9, 0.3, 1), margin-top 90ms cubic-bezier(0.2, 0.9, 0.3, 1) !important;
		}

		/* ====== Equa\xE7\xE3o Inline/Bloco (inline-block \xFAnico de 1 linha com limite da p\xE1gina + scroll horizontal quando longa) ====== */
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

		/* Chip de edi\xE7\xE3o estritamente limitado ao conte\xFAdo (zero shift horizontal no hover/edi\xE7\xE3o) */
		.teq-inline.teq-editing {
			background-color: var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default, currentColor) 12%, transparent)) !important;
			box-shadow: 0 0 0 2px var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default, currentColor) 12%, transparent)) !important;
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

		/* Equa\xE7\xE3o mais larga que a p\xE1gina: mant\xE9m o mesmo bloco inline de 1 linha com scroll horizontal
		   ultrafin\xEDssimo (3px) que s\xF3 aparece no hover SEM layout shift + fade din\xE2mico nas bordas */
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

		/* Fade lateral (mask-image) adaptativo a qualquer tema indicando conte\xFAdo oculto \xE0 esquerda e/ou direita */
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

		/* Heran\xE7a total da fonte ativa do Thymer no KaTeX */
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

		/* ====== Popover Nativo (100% din\xE2mico com o tema ativo do Thymer) ====== */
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

		/* Syntax highlighting adaptativo para temas claros e escuros usando vari\xE1veis do Thymer */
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

		/* Sele\xE7\xE3o 100% leg\xEDvel e sincronizada com o tema atual (--selection-bg / --selection-fg) */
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

		/* ====== Autocomplete + Painel Lateral de Documenta\xE7\xE3o ====== */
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
				min-height: 36px;
				padding: 6px 10px;
			}
			.teq-done-btn {
				height: 38px;
				padding: 0 14px;
				font-size: 14px;
			}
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
  __name(buildCSS, "buildCSS");

  // plugins/equation/src/cursor-core.js
  var EDGE_TOLERANCE_PX = 3;
  var VERTICAL_TOLERANCE_PX = 10;
  var NARROW_CHAR_MAX_WIDTH_PX = 7.5;
  var SYNTHETIC_CLICK_COOLDOWN_MS = 420;
  function resolveDirectionalEntry(caretDest, lineEquations, dir, lastClosed = null) {
    if (dir !== "left" && dir !== "right") return null;
    if (caretDest) {
      const cy = caretDest.top + (caretDest.height || 20) / 2;
      for (const eq of lineEquations || []) {
        if (!eq || eq.width <= 0 && eq.height <= 0) continue;
        if (dir === "right") {
          if (cy < eq.top - VERTICAL_TOLERANCE_PX || cy > eq.bottom + VERTICAL_TOLERANCE_PX) continue;
          if (Math.abs(caretDest.left - eq.left) <= EDGE_TOLERANCE_PX) {
            return { id: eq.id, entryMode: "arrow-left-edge" };
          }
          continue;
        }
        if (cy >= eq.top - VERTICAL_TOLERANCE_PX && cy <= eq.bottom + VERTICAL_TOLERANCE_PX) {
          const rightEdge = eq.nextChar && eq.nextChar.height > 0 && eq.nextChar.left >= eq.left && eq.nextChar.left <= eq.right + 4 ? Math.min(eq.right, eq.nextChar.left) : eq.right;
          if (Math.abs(caretDest.left - rightEdge) <= EDGE_TOLERANCE_PX) {
            return { id: eq.id, entryMode: "arrow-right-edge" };
          }
        }
        if (eq.sameLine && caretDest.top >= eq.bottom - 4 && caretDest.top <= eq.bottom + 26) {
          const lineLeft = typeof eq.lineLeft === "number" ? eq.lineLeft : eq.left;
          if (caretDest.left <= Math.max(lineLeft, eq.left) + 8) {
            return { id: eq.id, entryMode: "arrow-right-edge" };
          }
        }
      }
      return null;
    }
    if (lastClosed && lastClosed.id != null) {
      if (dir === "left" && lastClosed.side === "after") {
        return { id: lastClosed.id, entryMode: "arrow-right-edge" };
      }
      if (dir === "right" && lastClosed.side === "before") {
        return { id: lastClosed.id, entryMode: "arrow-left-edge" };
      }
    }
    return null;
  }
  __name(resolveDirectionalEntry, "resolveDirectionalEntry");
  function decidePopoverKey(keyInput, selection, value, acCount = 0, isValid = true) {
    const key = keyInput?.key || "";
    const shift = Boolean(keyInput?.shiftKey);
    const mod = Boolean(keyInput?.ctrlKey || keyInput?.metaKey || keyInput?.altKey);
    const start = selection?.start ?? 0;
    const end = selection?.end ?? 0;
    const len = (value || "").length;
    if (acCount > 0) {
      if (key === "ArrowDown") return { kind: "ac-move", delta: 1 };
      if (key === "ArrowUp") return { kind: "ac-move", delta: -1 };
      if (key === "Tab" || key === "Enter" && !shift) return { kind: "ac-apply" };
      if (key === "Escape") return { kind: "ac-close" };
    }
    if (key === "Enter" && !shift && !mod) {
      return isValid ? { kind: "exit", side: "after", commit: true } : { kind: "noop" };
    }
    if (key === "Escape") {
      return { kind: "exit", side: "after", commit: Boolean(isValid && (value || "").trim().length > 0) };
    }
    if (key === "ArrowLeft" && !shift && !mod && start === 0 && end === 0) {
      return { kind: "exit", side: "before", commit: Boolean(isValid) };
    }
    if (key === "ArrowRight" && !shift && !mod && start === len && end === len) {
      return { kind: "exit", side: "after", commit: Boolean(isValid) };
    }
    if (key === "Backspace" && !mod && len === 0) {
      return { kind: "exit", side: "delete", commit: true };
    }
    return { kind: "native" };
  }
  __name(decidePopoverKey, "decidePopoverKey");
  function computeLandingPoint(eqGeom, lineRect, side, viewportWidth = 1024) {
    const midY = typeof eqGeom.textMidY === "number" ? eqGeom.textMidY : (eqGeom.top + eqGeom.bottom) / 2;
    const clampX = /* @__PURE__ */ __name((x) => Math.max(2, Math.min(Math.max(2, viewportWidth - 2), x)), "clampX");
    if (side === "before") {
      const inset = Math.min(0.5, Math.max(0.1, (eqGeom.width || 0) * 0.25));
      return {
        x: clampX(eqGeom.left + inset),
        y: midY,
        expectedEdgeX: eqGeom.left
      };
    }
    return {
      x: clampX(eqGeom.right + 0.5),
      y: midY,
      expectedEdgeX: eqGeom.right
    };
  }
  __name(computeLandingPoint, "computeLandingPoint");
  function classifyRightClickOvershoot(eqGeom, landingX, fontSizePx = 16) {
    const nc = eqGeom?.nextChar;
    if (!nc || !(nc.width > 0)) return "no";
    const eqMidY = (eqGeom.top + eqGeom.bottom) / 2;
    if (typeof nc.top === "number" && typeof nc.bottom === "number") {
      const ncMidY = (nc.top + nc.bottom) / 2;
      if (Math.abs(ncMidY - eqMidY) > VERTICAL_TOLERANCE_PX + 8) return "no";
    }
    const halfCharW = Math.max(2.5, (fontSizePx || 16) * 0.551 / 2);
    const threshold = landingX + halfCharW;
    const delta = nc.right - threshold;
    if (delta < -0.5) return "sure";
    if (delta <= 1.2) return "maybe";
    return "no";
  }
  __name(classifyRightClickOvershoot, "classifyRightClickOvershoot");
  function needsNarrowCharStepBack(caretDest, eqGeom, side) {
    if (side !== "after" || !caretDest || !eqGeom?.nextChar) return false;
    const nc = eqGeom.nextChar;
    if (!(nc.width > 0 && nc.width <= NARROW_CHAR_MAX_WIDTH_PX)) return false;
    const rightEdge = Math.min(eqGeom.right, nc.left);
    const landedPastRightEdge = caretDest.left > rightEdge + 1.5;
    const landedAtNextCharEnd = caretDest.left >= nc.right - 1.5 && caretDest.left <= nc.right + 3.5;
    return landedPastRightEdge && landedAtNextCharEnd;
  }
  __name(needsNarrowCharStepBack, "needsNarrowCharStepBack");
  function canDispatchSyntheticClick(lastClickAt, nowMs, cooldownMs = SYNTHETIC_CLICK_COOLDOWN_MS) {
    if (!lastClickAt || lastClickAt <= 0) return true;
    return nowMs - lastClickAt >= cooldownMs;
  }
  __name(canDispatchSyntheticClick, "canDispatchSyntheticClick");

  // plugins/equation/src/thymer-editor-bridge.js
  function createThymerEditorBridge(deps = {}) {
    const getActivePanelEl = deps.getActivePanelEl || (() => null);
    const findLineElement = deps.findLineElement || ((el) => el?.closest?.(".line-div, .listitem, .line-item, .ed-line") || el?.parentElement || null);
    const findLineUnderCaret = deps.findLineUnderCaret || (() => null);
    const getLineTextMidY = deps.getLineTextMidY || ((el) => {
      const r = el.getBoundingClientRect();
      return (r.top + r.bottom) / 2;
    });
    const onSyntheticChange = deps.onSyntheticChange || (() => {
    });
    const onCaretPlaced = deps.onCaretPlaced || (() => {
    });
    const nowMs = deps.clock || (() => typeof performance !== "undefined" ? performance.now() : Date.now());
    let lastSyntheticClick = { at: 0, x: -9999, y: -9999 };
    let pendingVerifyRaf = null;
    const cancelPending = /* @__PURE__ */ __name(() => {
      if (pendingVerifyRaf !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(pendingVerifyRaf);
      }
      pendingVerifyRaf = null;
    }, "cancelPending");
    const withSyntheticGuard = /* @__PURE__ */ __name((fn) => {
      onSyntheticChange(true);
      try {
        return fn();
      } finally {
        onSyntheticChange(false);
      }
    }, "withSyntheticGuard");
    const getVisibleCaret = /* @__PURE__ */ __name((panelEl = null) => {
      const root = panelEl || (typeof document !== "undefined" ? document : null);
      if (!root?.querySelectorAll) return null;
      const carets = root.querySelectorAll(".listview-caret-self");
      for (const c of carets) {
        const el = (
          /** @type {HTMLElement} */
          c
        );
        if (el.classList?.contains?.("teq-caret")) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        const cs = typeof window !== "undefined" && window.getComputedStyle ? window.getComputedStyle(el) : null;
        if (cs && (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0")) continue;
        return el;
      }
      return panelEl ? getVisibleCaret(null) : null;
    }, "getVisibleCaret");
    const readCaretDestination = /* @__PURE__ */ __name((caretEl) => {
      if (!caretEl?.isConnected) return null;
      const cr = caretEl.getBoundingClientRect();
      if (cr.width === 0 && cr.height === 0) return null;
      const cs = typeof window !== "undefined" && window.getComputedStyle ? window.getComputedStyle(caretEl) : null;
      const currentMarginTop = cs ? parseFloat(cs.marginTop) || 0 : 0;
      let left = cr.left;
      let top = cr.top - currentMarginTop;
      const inlineH = parseFloat(caretEl.style?.height);
      const height = Number.isFinite(inlineH) && inlineH > 0 ? inlineH : cr.height || 20;
      let destLeft = parseFloat(caretEl.style?.left);
      let destTop = parseFloat(caretEl.style?.top);
      if ((Number.isNaN(destLeft) || Number.isNaN(destTop)) && caretEl.style?.transform) {
        const tm = caretEl.style.transform.match(/translate(?:3d)?\(\s*(-?[\d.]+)px\s*,\s*(-?[\d.]+)px/);
        if (tm) {
          if (Number.isNaN(destLeft)) destLeft = parseFloat(tm[1]);
          if (Number.isNaN(destTop)) destTop = parseFloat(tm[2]);
        }
      }
      if (caretEl.offsetParent && (!Number.isNaN(destLeft) || !Number.isNaN(destTop))) {
        const op = (
          /** @type {HTMLElement} */
          caretEl.offsetParent
        );
        const opRect = op.getBoundingClientRect();
        const opCs = typeof window !== "undefined" && window.getComputedStyle ? window.getComputedStyle(op) : null;
        const bl = opCs ? parseFloat(opCs.borderLeftWidth) || 0 : 0;
        const bt = opCs ? parseFloat(opCs.borderTopWidth) || 0 : 0;
        if (!Number.isNaN(destLeft)) left = opRect.left + bl - (op.scrollLeft || 0) + destLeft;
        if (!Number.isNaN(destTop)) top = opRect.top + bt - (op.scrollTop || 0) + destTop;
      }
      return { left, top, height };
    }, "readCaretDestination");
    const readDestinationCaret = /* @__PURE__ */ __name((panelEl = null) => {
      const caretEl = getVisibleCaret(panelEl ?? getActivePanelEl());
      return caretEl ? readCaretDestination(caretEl) : null;
    }, "readDestinationCaret");
    const getNextSiblingCharRect = /* @__PURE__ */ __name((widgetEl) => {
      const lineEl = findLineElement(widgetEl);
      if (!lineEl || !widgetEl?.isConnected || typeof document === "undefined" || !document.createTreeWalker) {
        return null;
      }
      const walker = document.createTreeWalker(lineEl, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode: /* @__PURE__ */ __name((n) => {
          if (n.nodeType === 1) {
            const el = (
              /** @type {HTMLElement} */
              n
            );
            if (el === widgetEl) return NodeFilter.FILTER_SKIP;
            if (el.classList?.contains("teq-inline")) return NodeFilter.FILTER_ACCEPT;
            if (el.classList?.contains("listview-caret-self")) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_SKIP;
          }
          if (!n.nodeValue || n.nodeValue.length === 0) return NodeFilter.FILTER_REJECT;
          const p = n.parentElement;
          if (!p || p.closest(".teq-inline, .listview-caret-self")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }, "acceptNode")
      });
      const range = document.createRange();
      let node;
      while (node = walker.nextNode()) {
        const pos = widgetEl.compareDocumentPosition ? widgetEl.compareDocumentPosition(node) : 0;
        if (!(pos & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
        if (node.nodeType === 1) return null;
        range.setStart(node, 0);
        range.setEnd(node, 1);
        const nr = range.getBoundingClientRect();
        if (nr.height > 0) {
          return {
            left: nr.left,
            right: nr.right,
            top: nr.top,
            bottom: nr.bottom,
            width: nr.width,
            height: nr.height
          };
        }
      }
      return null;
    }, "getNextSiblingCharRect");
    const readEquationGeometry = /* @__PURE__ */ __name((widgetEl) => {
      if (!widgetEl?.isConnected) return null;
      const r = widgetEl.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return null;
      const lineEl = findLineElement(widgetEl);
      const lineRect = lineEl?.getBoundingClientRect?.() || null;
      const fontHost = lineEl?.querySelector?.(".lineitem-text") || lineEl || widgetEl;
      const cs = typeof window !== "undefined" && window.getComputedStyle && fontHost ? window.getComputedStyle(fontHost) : null;
      const fontSize = cs ? parseFloat(cs.fontSize) || 16 : 16;
      return {
        id: widgetEl,
        el: widgetEl,
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
        textMidY: getLineTextMidY(widgetEl),
        nextChar: getNextSiblingCharRect(widgetEl),
        lineEl,
        lineRect,
        lineLeft: lineRect ? lineRect.left : r.left,
        fontSize
      };
    }, "readEquationGeometry");
    const readLineContext = /* @__PURE__ */ __name((panelEl = null) => {
      const resolvedPanel = panelEl ?? getActivePanelEl();
      const caretEl = getVisibleCaret(resolvedPanel);
      const caret = caretEl ? readCaretDestination(caretEl) : null;
      const caretLineEl = caretEl ? findLineUnderCaret(resolvedPanel, caretEl) : null;
      const scope = caretLineEl || resolvedPanel || (typeof document !== "undefined" ? document : null);
      const equations = [];
      if (scope?.querySelectorAll) {
        for (const w of scope.querySelectorAll(`${EQ_SELECTOR}, .teq-inline`)) {
          const el = (
            /** @type {HTMLElement} */
            w
          );
          const geom = readEquationGeometry(el);
          if (!geom) continue;
          geom.sameLine = Boolean(caretLineEl && geom.lineEl === caretLineEl);
          equations.push(geom);
        }
      }
      return { caret, caretEl, lineEl: caretLineEl, equations };
    }, "readLineContext");
    const findNeighborEquation = /* @__PURE__ */ __name((widgetEl, side) => {
      if (!widgetEl?.isConnected) return null;
      const r = widgetEl.getBoundingClientRect();
      const cy = (r.top + r.bottom) / 2;
      const panelEl = getActivePanelEl() || (typeof document !== "undefined" ? document : null);
      if (!panelEl?.querySelectorAll) return null;
      let best = null;
      let bestDist = Infinity;
      for (const w of panelEl.querySelectorAll(`${EQ_SELECTOR}, .teq-inline`)) {
        const el = (
          /** @type {HTMLElement} */
          w
        );
        if (el === widgetEl) continue;
        const nr = el.getBoundingClientRect();
        if (nr.width === 0 && nr.height === 0) continue;
        if (cy < nr.top - 8 || cy > nr.bottom + 8) continue;
        const dist = side === "after" ? nr.left - r.right : r.left - nr.right;
        if (dist >= -4 && dist <= 6 && dist < bestDist) {
          bestDist = dist;
          best = el;
        }
      }
      return best;
    }, "findNeighborEquation");
    const resolveVirtualInput = /* @__PURE__ */ __name((panelEl = null) => {
      if (typeof document !== "undefined") {
        const wrapper = document.getElementById("virtualinput-wrapper");
        if (wrapper?.isConnected) {
          if (wrapper.shadowRoot) {
            const inner = wrapper.shadowRoot.querySelector('textarea#virtualinput, textarea, input, [contenteditable="true"]');
            if (inner) return (
              /** @type {HTMLElement} */
              inner
            );
          }
          return wrapper;
        }
      }
      const scope = panelEl ?? getActivePanelEl();
      if (scope?.querySelector) {
        return (
          /** @type {HTMLElement|null} */
          scope.querySelector('listview-editor, [contenteditable="true"], textarea:not(.teq-textarea)')
        );
      }
      return null;
    }, "resolveVirtualInput");
    const isVirtualInputFocused = /* @__PURE__ */ __name(() => {
      if (typeof document === "undefined") return false;
      const wrapper = document.getElementById("virtualinput-wrapper");
      if (!wrapper?.isConnected) return false;
      if (document.activeElement !== wrapper) return false;
      if (wrapper.shadowRoot) {
        return Boolean(wrapper.shadowRoot.activeElement);
      }
      return true;
    }, "isVirtualInputFocused");
    const focusVirtualInput = /* @__PURE__ */ __name((panelEl = null) => {
      const target = resolveVirtualInput(panelEl);
      if (target && typeof target.focus === "function") {
        try {
          target.focus({ preventScroll: true });
        } catch {
        }
      }
      return target;
    }, "focusVirtualInput");
    const resolveSafeClickTarget = /* @__PURE__ */ __name((lineEl, widgetEl = null) => {
      const isSafe = /* @__PURE__ */ __name((el) => {
        if (!el?.isConnected) return false;
        if (el.tagName === "A" || el.tagName === "LISTVIEW-EDITOR") return false;
        if (el.classList?.contains?.("teq-inline") || el.classList?.contains?.("clickable")) return false;
        if (el.closest?.(".teq-inline, a, .item-drag-handle")) return false;
        return true;
      }, "isSafe");
      const directLineDiv = widgetEl?.closest?.(".line-div") || (lineEl?.classList?.contains?.("line-div") ? lineEl : lineEl?.querySelector?.(".line-div"));
      if (isSafe(directLineDiv)) return directLineDiv;
      if (isSafe(lineEl)) return lineEl;
      const parent = widgetEl?.parentElement || null;
      if (isSafe(parent)) return parent;
      const listItem = (lineEl || widgetEl)?.closest?.(".listitem, .line-item, .ed-line") || null;
      if (isSafe(listItem)) return listItem;
      return null;
    }, "resolveSafeClickTarget");
    const dispatchSinglePointerClick = /* @__PURE__ */ __name((target, x, y, opts = {}) => {
      if (!target?.isConnected || typeof PointerEvent === "undefined") return false;
      const now = nowMs();
      const sameSpot = Math.abs(lastSyntheticClick.x - x) <= 8 && Math.abs(lastSyntheticClick.y - y) <= 8;
      if (!opts.bypassCooldown && sameSpot && !canDispatchSyntheticClick(lastSyntheticClick.at, now)) {
        return false;
      }
      try {
        window.getSelection?.()?.removeAllRanges?.();
      } catch {
      }
      const ptrInit = {
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y,
        button: 0,
        buttons: 1,
        detail: 1,
        pointerId: 1,
        pointerType: "mouse",
        isPrimary: true
      };
      withSyntheticGuard(() => {
        try {
          target.dispatchEvent(new PointerEvent("pointerdown", ptrInit));
          target.dispatchEvent(new PointerEvent("pointerup", { ...ptrInit, buttons: 0 }));
        } catch {
        }
      });
      lastSyntheticClick = { at: now, x, y };
      return true;
    }, "dispatchSinglePointerClick");
    const stepCaretLeft = /* @__PURE__ */ __name((panelEl = null) => {
      const target = focusVirtualInput(panelEl) || (typeof document !== "undefined" ? document : null);
      if (!target?.dispatchEvent || typeof KeyboardEvent === "undefined") return;
      const evInit = {
        key: "ArrowLeft",
        code: "ArrowLeft",
        keyCode: 37,
        which: 37,
        bubbles: true,
        cancelable: true,
        composed: true
      };
      withSyntheticGuard(() => {
        try {
          target.dispatchEvent(new KeyboardEvent("keydown", evInit));
          target.dispatchEvent(new KeyboardEvent("keyup", evInit));
        } catch {
        }
      });
    }, "stepCaretLeft");
    const placeCaretAround = /* @__PURE__ */ __name((widgetEl, side, opts = {}) => {
      cancelPending();
      if (!widgetEl?.isConnected || side !== "before" && side !== "after") {
        focusVirtualInput(opts.panelEl);
        return { placed: false, eqGeom: null, landing: null };
      }
      const eqGeom = readEquationGeometry(widgetEl);
      if (!eqGeom) {
        focusVirtualInput(opts.panelEl);
        return { placed: false, eqGeom: null, landing: null };
      }
      const viewportW = typeof window !== "undefined" ? window.innerWidth || 1024 : 1024;
      const landing = computeLandingPoint(eqGeom, eqGeom.lineRect, side, viewportW);
      const safeTarget = resolveSafeClickTarget(eqGeom.lineEl, widgetEl);
      let placed = false;
      if (safeTarget) {
        placed = dispatchSinglePointerClick(safeTarget, landing.x, landing.y, { bypassCooldown: Boolean(opts.bypassCooldown) });
      }
      try {
        window.getSelection?.()?.removeAllRanges?.();
      } catch {
      }
      if (!isVirtualInputFocused()) {
        focusVirtualInput(opts.panelEl);
      }
      if (placed && side === "after") {
        const overshoot = classifyRightClickOvershoot(eqGeom, landing.x, eqGeom.fontSize);
        if (overshoot === "sure") {
          stepCaretLeft(opts.panelEl);
        } else if (overshoot === "maybe" && typeof requestAnimationFrame === "function") {
          pendingVerifyRaf = requestAnimationFrame(() => {
            pendingVerifyRaf = null;
            if (opts.shouldCancel?.()) return;
            const caretDest = readDestinationCaret(opts.panelEl);
            if (needsNarrowCharStepBack(caretDest, eqGeom, "after")) {
              stepCaretLeft(opts.panelEl);
            }
            onCaretPlaced();
          });
        }
      }
      onCaretPlaced();
      return { placed, eqGeom, landing };
    }, "placeCaretAround");
    const placeCaretAtPoint = /* @__PURE__ */ __name((lineEl, x, y, opts = {}) => {
      cancelPending();
      const safeTarget = resolveSafeClickTarget(lineEl, null);
      let placed = false;
      if (safeTarget) {
        placed = dispatchSinglePointerClick(safeTarget, x, y, { bypassCooldown: Boolean(opts.bypassCooldown) });
      }
      try {
        window.getSelection?.()?.removeAllRanges?.();
      } catch {
      }
      if (!isVirtualInputFocused()) {
        focusVirtualInput(opts.panelEl);
      }
      onCaretPlaced();
      return placed;
    }, "placeCaretAtPoint");
    const setEditingChrome = /* @__PURE__ */ __name((active) => {
      if (typeof document !== "undefined" && document.body?.classList) {
        document.body.classList.toggle("teq-editing-active", Boolean(active));
      }
    }, "setEditingChrome");
    return {
      getVisibleCaret,
      readCaretDestination,
      readDestinationCaret,
      getNextSiblingCharRect,
      readEquationGeometry,
      readLineContext,
      findNeighborEquation,
      resolveVirtualInput,
      isVirtualInputFocused,
      focusVirtualInput,
      resolveSafeClickTarget,
      dispatchSinglePointerClick,
      stepCaretLeft,
      placeCaretAround,
      placeCaretAtPoint,
      setEditingChrome,
      cancelPending
    };
  }
  __name(createThymerEditorBridge, "createThymerEditorBridge");

  // plugins/equation/src/popover.js
  var isMobileViewport = /* @__PURE__ */ __name(() => {
    try {
      return Boolean(typeof window !== "undefined" && window.matchMedia?.("(hover: none), (max-width: 640px)")?.matches);
    } catch {
      return false;
    }
  }, "isMobileViewport");
  var QUICK_KEYS = [
    { label: "\\", insert: "\\", cursorOffset: 0 },
    { label: "{ }", insert: "{}", cursorOffset: -1 },
    { label: "^", insert: "^{}", cursorOffset: -1 },
    { label: "_", insert: "_{}", cursorOffset: -1 },
    { label: "a/b", insert: "\\frac{}{}", cursorOffset: -3 },
    { label: "\u221A", insert: "\\sqrt{}", cursorOffset: -1 },
    { label: "\u2211", insert: "\\sum_{}^{}", cursorOffset: -4 },
    { label: "\u222B", insert: "\\int_{}^{}", cursorOffset: -4 },
    { label: "\xB7", insert: "\\cdot ", cursorOffset: 0 },
    { label: "\xB1", insert: "\\pm ", cursorOffset: 0 },
    { label: "\u03B1", insert: "\\alpha ", cursorOffset: 0 },
    { label: "\u03C0", insert: "\\pi ", cursorOffset: 0 }
  ];
  function createEquationPopoverController(host, injectedBridge = null) {
    const bridge = injectedBridge || createThymerEditorBridge({
      getActivePanelEl: /* @__PURE__ */ __name(() => host.ui?.getActivePanel?.()?.getElement?.() || null, "getActivePanelEl"),
      findLineElement: /* @__PURE__ */ __name((el) => host.findLineElement?.(el) || el?.closest?.(".line-div, .listitem, .line-item, .ed-line") || el?.parentElement || null, "findLineElement"),
      findLineUnderCaret: /* @__PURE__ */ __name((panelEl, caretEl) => host.findLineUnderCaret?.(panelEl, caretEl) || null, "findLineUnderCaret"),
      getLineTextMidY: /* @__PURE__ */ __name((el) => host.getLineTextMidY?.(el) ?? (el.getBoundingClientRect().top + el.getBoundingClientRect().bottom) / 2, "getLineTextMidY"),
      onSyntheticChange: /* @__PURE__ */ __name((active) => {
        host.isSyntheticPlacement = Boolean(active);
      }, "onSyntheticChange"),
      onCaretPlaced: /* @__PURE__ */ __name(() => host.syncCaretScale?.(), "onCaretPlaced")
    });
    let phase = "idle";
    let activeSession = null;
    let lastClosedEq = null;
    let lastThymerFocusEl = null;
    let sessionEpoch = 0;
    const resolveLiveWidget = /* @__PURE__ */ __name((s, finalLatex, okCommit) => {
      if (s.widgetEl?.isConnected) return s.widgetEl;
      const expectedHref = encodeEquationUrl(okCommit ? finalLatex : s.prevValidLatex);
      const panelEl = (s.panel || host.ui?.getActivePanel?.())?.getElement?.() || document;
      if (!panelEl?.querySelectorAll) return null;
      const pickFromList = /* @__PURE__ */ __name((list) => {
        if (!list.length) return null;
        const exactIdx = list.filter((el) => (
          /** @type {HTMLElement} */
          el.dataset?.teqIndex === String(s.occIndex)
        ));
        const pool = exactIdx.length > 0 ? exactIdx : list;
        if (pool.length === 1 || !s.anchorRect) return (
          /** @type {HTMLElement} */
          pool[0]
        );
        let best = pool[0];
        let bestDist = Infinity;
        for (const el of pool) {
          const br = el.getBoundingClientRect();
          const dist = Math.abs(br.top - s.anchorRect.top) * 4 + Math.abs(br.left - s.anchorRect.left);
          if (dist < bestDist) {
            bestDist = dist;
            best = el;
          }
        }
        return (
          /** @type {HTMLElement} */
          best
        );
      }, "pickFromList");
      if (s.lineEl?.isConnected && s.lineEl.querySelectorAll) {
        const inSameLine = Array.from(s.lineEl.querySelectorAll(".teq-inline")).filter(
          (el) => (
            /** @type {HTMLElement} */
            el.dataset?.teqHref === expectedHref
          )
        );
        if (inSameLine.length > 0) return pickFromList(inSameLine);
      }
      const allMatches = Array.from(panelEl.querySelectorAll(".teq-inline")).filter(
        (el) => (
          /** @type {HTMLElement} */
          el.dataset?.teqHref === expectedHref
        )
      );
      if (s.lineGuid && host.extractGuid) {
        const sameGuidMatches = allMatches.filter(
          (el) => host.extractGuid(host.findLineElement(el)) === s.lineGuid
        );
        if (sameGuidMatches.length > 0) return pickFromList(sameGuidMatches);
      }
      return pickFromList(allMatches);
    }, "resolveLiveWidget");
    const positionPopover = /* @__PURE__ */ __name(() => {
      const s = activeSession;
      if (!s) return;
      const { widgetEl, popoverEl } = s;
      if (!widgetEl?.isConnected || !popoverEl) return;
      const rect = widgetEl.getBoundingClientRect();
      const pop = popoverEl.getBoundingClientRect();
      const vv = typeof window !== "undefined" ? window.visualViewport : null;
      const vpTop = vv ? vv.offsetTop : 0;
      const vpLeft = vv ? vv.offsetLeft : 0;
      const vpWidth = vv ? vv.width : typeof window !== "undefined" ? window.innerWidth : 1024;
      const vpHeight = vv ? vv.height : typeof window !== "undefined" ? window.innerHeight : 768;
      const isMobile = isMobileViewport();
      let top;
      if (isMobile) {
        top = Math.max(vpTop + 8, vpTop + vpHeight - pop.height - 8);
        const safeTop = vpTop + 56;
        const safeBottom = top - 16;
        if (rect.bottom > safeBottom || rect.top < safeTop) {
          let scroller = widgetEl.parentElement;
          while (scroller && scroller !== document.body) {
            const st = getComputedStyle(scroller);
            if (/(auto|scroll)/.test(st.overflowY) && scroller.scrollHeight > scroller.clientHeight + 4) break;
            scroller = scroller.parentElement;
          }
          const targetY = safeTop + Math.max(12, Math.min(80, (safeBottom - safeTop - rect.height) * 0.45));
          const delta = rect.top - targetY;
          if (Math.abs(delta) > 6) {
            if (scroller && scroller !== document.body) scroller.scrollTop += delta;
            else window.scrollBy?.(0, delta);
          }
        }
      } else {
        top = rect.bottom + 5;
        if (top + pop.height > vpTop + vpHeight - 10) {
          if (rect.top - pop.height - 5 >= vpTop + 8) {
            top = rect.top - pop.height - 5;
          } else {
            top = Math.max(vpTop + 8, vpTop + vpHeight - pop.height - 10);
          }
        }
      }
      const left = isMobile ? Math.max(vpLeft + 8, Math.round(vpLeft + (vpWidth - pop.width) / 2)) : Math.max(vpLeft + 8, Math.min(vpLeft + vpWidth - pop.width - 8, rect.left));
      popoverEl.style.top = `${Math.round(top)}px`;
      popoverEl.style.left = `${Math.round(left)}px`;
      s.posAC?.();
    }, "positionPopover");
    const teardownSessionDom = /* @__PURE__ */ __name((s) => {
      if (!s) return;
      s.cleanupViewport?.();
      s.acContainerEl?.remove?.();
      s.popoverEl?.remove?.();
      bridge.setEditingChrome(false);
    }, "teardownSessionDom");
    const openEquationByElement = /* @__PURE__ */ __name((widgetEl, entryMode = "click") => {
      if (phase === "disposed" || host.unloaded || !widgetEl?.isConnected) return;
      const lineEl = host.findLineElement?.(widgetEl) || null;
      const href = getEquationHref(widgetEl);
      const fromHref = decodeEquationUrl(href);
      const latex = fromHref !== null ? fromHref === EQ_NEW_TOKEN ? "" : fromHref : widgetEl.dataset?.teqLatex || "";
      return openPopover({
        widgetEl,
        latex,
        isNew: fromHref === EQ_NEW_TOKEN,
        occIndex: Number(widgetEl.dataset?.teqIndex) || 0,
        lineEl,
        entryMode: fromHref === EQ_NEW_TOKEN ? "new" : entryMode
      });
    }, "openEquationByElement");
    const openPopover = /* @__PURE__ */ __name(async ({ widgetEl, latex, isNew, occIndex, lineEl, entryMode = "click" }) => {
      if (phase === "disposed" || host.unloaded) return;
      const myOpenEpoch = ++sessionEpoch;
      if (!host.katex && host.ensureKaTeX) {
        await host.ensureKaTeX();
        if (phase === "disposed" || host.unloaded || myOpenEpoch !== sessionEpoch) return;
      }
      if (activeSession) {
        await closePopover(true, "none");
        if (phase === "disposed" || host.unloaded || myOpenEpoch !== sessionEpoch) return;
      }
      if (!widgetEl?.isConnected) return;
      bridge.cancelPending();
      const prevFocus = (
        /** @type {HTMLElement|null} */
        typeof document !== "undefined" ? document.activeElement : null
      );
      const savedEditorFocus = prevFocus && prevFocus !== document.body && prevFocus !== document.documentElement && !prevFocus.closest?.(".teq-popover, .teq-modal-backdrop") ? prevFocus : lastThymerFocusEl;
      if (savedEditorFocus) lastThymerFocusEl = savedEditorFocus;
      if (entryMode === "click") {
        try {
          window.getSelection?.()?.removeAllRanges?.();
        } catch {
        }
      }
      const panel = host.ui?.getActivePanel?.() || null;
      const record = panel?.getActiveRecord?.() || null;
      const popover = document.createElement("div");
      popover.className = "teq-popover";
      popover.setAttribute("role", "dialog");
      popover.setAttribute("aria-label", "Edit LaTeX equation");
      const row = document.createElement("div");
      row.className = "teq-popover-row";
      const wrap = document.createElement("div");
      wrap.className = "teq-editor-wrap";
      const backdrop = document.createElement("pre");
      backdrop.className = "teq-hl-backdrop";
      backdrop.setAttribute("aria-hidden", "true");
      const caretMirror = document.createElement("pre");
      caretMirror.className = "teq-hl-backdrop teq-caret-mirror";
      caretMirror.setAttribute("aria-hidden", "true");
      const caretLayer = document.createElement("div");
      caretLayer.className = "teq-caret-layer listview-carets";
      caretLayer.setAttribute("aria-hidden", "true");
      const caretEl = document.createElement("div");
      caretEl.className = "teq-caret listview-caret listview-caret-self caret-blink";
      caretEl.setAttribute("aria-hidden", "true");
      caretLayer.appendChild(caretEl);
      const textarea = document.createElement("textarea");
      textarea.className = "teq-textarea tui-scroll";
      textarea.rows = 1;
      textarea.placeholder = "E = mc^2";
      textarea.setAttribute("aria-label", "LaTeX equation");
      textarea.spellcheck = false;
      textarea.autocomplete = "off";
      textarea.setAttribute("autocapitalize", "off");
      textarea.setAttribute("autocorrect", "off");
      textarea.value = latex || "";
      wrap.appendChild(backdrop);
      wrap.appendChild(caretMirror);
      wrap.appendChild(textarea);
      wrap.appendChild(caretLayer);
      const doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "teq-done-btn";
      doneBtn.innerHTML = "<span>Done</span><span>\u21B5</span>";
      row.appendChild(wrap);
      row.appendChild(doneBtn);
      popover.appendChild(row);
      const errorBox = document.createElement("div");
      errorBox.className = "teq-error-box";
      errorBox.style.display = "none";
      popover.appendChild(errorBox);
      const mobileBar = document.createElement("div");
      mobileBar.className = "teq-mobile-bar";
      for (const qk of QUICK_KEYS) {
        const kb = document.createElement("button");
        kb.type = "button";
        kb.className = "teq-mobile-key";
        kb.textContent = qk.label;
        let tapStart = null;
        kb.addEventListener("mousedown", (ev) => {
          ev.preventDefault();
        });
        kb.addEventListener("pointerdown", (ev) => {
          tapStart = { x: ev.clientX, y: ev.clientY, scrollLeft: mobileBar.scrollLeft };
        }, { passive: true });
        kb.addEventListener("pointercancel", () => {
          tapStart = null;
        }, { passive: true });
        kb.addEventListener("pointerup", (ev) => {
          if (!tapStart) return;
          const dx = Math.abs(ev.clientX - tapStart.x);
          const dy = Math.abs(ev.clientY - tapStart.y);
          const ds = Math.abs(mobileBar.scrollLeft - tapStart.scrollLeft);
          tapStart = null;
          if (dx > 10 || dy > 10 || ds > 6) return;
          ev.preventDefault();
          ev.stopPropagation();
          const sPos = textarea.selectionStart;
          const ePos = textarea.selectionEnd;
          const val = textarea.value;
          textarea.value = val.slice(0, sPos) + qk.insert + val.slice(ePos);
          const nextPos = sPos + qk.insert.length + (qk.cursorOffset || 0);
          textarea.setSelectionRange(nextPos, nextPos);
          textarea.dispatchEvent(new Event("input", { bubbles: true }));
          textarea.focus({ preventScroll: true });
        });
        mobileBar.appendChild(kb);
      }
      popover.appendChild(mobileBar);
      document.body.appendChild(popover);
      const initialRect = widgetEl?.isConnected ? widgetEl.getBoundingClientRect() : null;
      const resolvedLineEl = lineEl || host.findLineElement?.(widgetEl) || null;
      const resolvedLineGuid = host.extractGuid?.(resolvedLineEl) || null;
      const session = {
        epoch: myOpenEpoch,
        panel,
        record,
        widgetEl,
        popoverEl: popover,
        backdropEl: backdrop,
        textareaEl: textarea,
        doneBtnEl: doneBtn,
        errorBoxEl: errorBox,
        acContainerEl: null,
        acDocEl: null,
        acButtons: [],
        acItems: [],
        acIndex: 0,
        acStart: 0,
        initialLatex: isNew ? EQ_NEW_TOKEN : latex || "",
        prevValidLatex: isNew ? "" : latex || "",
        isValid: true,
        occIndex,
        lineEl: resolvedLineEl,
        lineGuid: resolvedLineGuid,
        anchorRect: initialRect ? { left: initialRect.left, top: initialRect.top, right: initialRect.right, bottom: initialRect.bottom } : null,
        entryMode: isNew ? "new" : entryMode,
        prevFocus: savedEditorFocus || null,
        closing: false
      };
      activeSession = session;
      phase = "editing";
      bridge.setEditingChrome(true);
      host.clearTallCaret?.();
      const isCurrent = /* @__PURE__ */ __name(() => activeSession === session && !session.closing && phase === "editing", "isCurrent");
      const syncCaret = /* @__PURE__ */ __name((restartBlink = false) => {
        if (!isCurrent()) {
          caretEl.style.display = "none";
          return;
        }
        const focused = document.activeElement === textarea;
        const start = textarea.selectionStart ?? 0;
        const end = textarea.selectionEnd ?? 0;
        if (!focused || start !== end) {
          caretEl.style.display = "none";
          return;
        }
        if (textarea.clientWidth > 0) {
          caretMirror.style.width = `${textarea.clientWidth}px`;
        }
        const val = textarea.value || "";
        caretMirror.textContent = "";
        caretMirror.appendChild(document.createTextNode(val.slice(0, start)));
        const anchor = document.createElement("span");
        anchor.className = "teq-caret-anchor";
        anchor.textContent = "\u200B";
        caretMirror.appendChild(anchor);
        caretMirror.appendChild(document.createTextNode(val.slice(start)));
        const wasHidden = caretEl.style.display === "none" || !caretEl.style.display;
        const left = Math.max(0, (anchor.offsetLeft || 0) - (textarea.scrollLeft || 0));
        const top = Math.max(0, (anchor.offsetTop || 0) - (textarea.scrollTop || 0));
        const height = anchor.offsetHeight || 20;
        if (wasHidden) caretEl.style.transition = "none";
        caretEl.style.left = `${left}px`;
        caretEl.style.top = `${top}px`;
        caretEl.style.height = `${height}px`;
        caretEl.style.display = "block";
        if (wasHidden) {
          requestAnimationFrame(() => {
            if (isCurrent()) caretEl.style.transition = "";
          });
        }
        if (restartBlink) {
          caretEl.classList.remove("caret-blink");
          requestAnimationFrame(() => {
            if (isCurrent()) caretEl.classList.add("caret-blink");
          });
        }
      }, "syncCaret");
      const resize = /* @__PURE__ */ __name(() => {
        textarea.style.height = "auto";
        const minH = isMobileViewport() ? 36 : 30;
        const h = Math.min(180, Math.max(minH, textarea.scrollHeight));
        textarea.style.height = `${h}px`;
        backdrop.style.height = `${h}px`;
        caretMirror.style.height = `${h}px`;
        backdrop.scrollTop = textarea.scrollTop;
        backdrop.scrollLeft = textarea.scrollLeft;
        syncCaret(false);
      }, "resize");
      const closeAC = /* @__PURE__ */ __name(() => {
        session.acContainerEl?.remove?.();
        session.acContainerEl = null;
        session.acDocEl = null;
        session.acButtons = [];
        session.acItems = [];
        session.acIndex = 0;
      }, "closeAC");
      const posAC = /* @__PURE__ */ __name(() => {
        const cont = session.acContainerEl;
        if (!cont || !popover.isConnected) return;
        const pr = popover.getBoundingClientRect();
        const cr = cont.getBoundingClientRect();
        const vv = typeof window !== "undefined" ? window.visualViewport : null;
        const vpTop = vv ? vv.offsetTop : 0;
        const vpLeft = vv ? vv.offsetLeft : 0;
        const vpWidth = vv ? vv.width : typeof window !== "undefined" ? window.innerWidth : 1024;
        const vpHeight = vv ? vv.height : typeof window !== "undefined" ? window.innerHeight : 768;
        let top;
        if (isMobileViewport()) {
          const aboveTop = pr.top - cr.height - 6;
          if (aboveTop >= vpTop + 8) {
            top = aboveTop;
          } else {
            const maxAvailAbove = Math.max(100, pr.top - vpTop - 14);
            const menuEl = cont.querySelector(".teq-ac-menu");
            if (menuEl) menuEl.style.maxHeight = `${Math.round(maxAvailAbove)}px`;
            const updatedCr = cont.getBoundingClientRect();
            top = Math.max(vpTop + 8, pr.top - updatedCr.height - 6);
          }
        } else {
          top = pr.bottom + 5;
          if (top + cr.height > vpTop + vpHeight - 10) {
            top = Math.max(vpTop + 10, pr.top - cr.height - 5);
          }
        }
        const left = Math.max(vpLeft + 8, Math.min(vpLeft + vpWidth - cr.width - 8, pr.left));
        cont.style.top = `${Math.round(top)}px`;
        cont.style.left = `${Math.round(left)}px`;
      }, "posAC");
      session.posAC = posAC;
      const renderDocPanel = /* @__PURE__ */ __name((docEl, item) => {
        if (!docEl || !item) return;
        const previewRes = host.renderKaTeX ? host.renderKaTeX(item.ex || item.cmd) : { ok: false };
        const previewHtml = previewRes.ok ? previewRes.html || "" : escapeHtml(item.ex || item.cmd);
        docEl.innerHTML = `
				<div class="teq-doc-header">
					<span class="teq-doc-sig">${escapeHtml(item.cmd)}${escapeHtml(item.args || "")}</span>
					<span class="teq-doc-badge">${escapeHtml(item.cat)}</span>
				</div>
				<div class="teq-doc-desc">${escapeHtml(item.doc || "")}</div>
				<div class="teq-doc-preview">${previewHtml}</div>
				<div class="teq-doc-code">${escapeHtml(item.ex || item.insert)}</div>
			`;
      }, "renderDocPanel");
      let previewTimer = null;
      const renderPreviewVisual = /* @__PURE__ */ __name(() => {
        if (!isCurrent()) return;
        const w = session.widgetEl;
        const isBlock = w?.isConnected ? Boolean(host.isStandaloneEquationOnLine?.(w, session.lineEl)) : false;
        const res = w?.isConnected && host.updateWidgetVisual ? host.updateWidgetVisual(w, textarea.value, true, null, isBlock) : host.renderKaTeX ? host.renderKaTeX(textarea.value, null, isBlock) : { ok: true };
        session.isValid = Boolean(res?.ok);
        if (session.isValid) {
          errorBox.style.display = "none";
          errorBox.innerHTML = "";
          doneBtn.disabled = false;
        } else {
          errorBox.style.display = "block";
          errorBox.innerHTML = `<strong>Invalid equation:</strong> ${escapeHtml(res?.error || "Syntax error")} <a class="teq-error-link" href="https://katex.org/docs/supported.html" target="_blank" rel="noopener noreferrer">Learn more</a>`;
          doneBtn.disabled = true;
        }
        positionPopover();
        posAC();
      }, "renderPreviewVisual");
      const flushPreview = /* @__PURE__ */ __name(() => {
        if (previewTimer !== null) {
          clearTimeout(previewTimer);
          previewTimer = null;
          renderPreviewVisual();
        }
      }, "flushPreview");
      const cancelPreview = /* @__PURE__ */ __name(() => {
        if (previewTimer !== null) {
          clearTimeout(previewTimer);
          previewTimer = null;
        }
      }, "cancelPreview");
      session.flushPreview = flushPreview;
      session.cancelPreview = cancelPreview;
      const syncPreview = /* @__PURE__ */ __name((immediate = true) => {
        if (!isCurrent()) return;
        backdrop.innerHTML = highlightLatex(textarea.value);
        resize();
        if (immediate || textarea.value.length <= 40) {
          cancelPreview();
          renderPreviewVisual();
          return;
        }
        cancelPreview();
        previewTimer = setTimeout(() => {
          previewTimer = null;
          renderPreviewVisual();
        }, 32);
      }, "syncPreview");
      const applyAC = /* @__PURE__ */ __name((item) => {
        if (!isCurrent() || !item) return;
        const sPos = session.acStart;
        const ePos = textarea.selectionStart;
        textarea.value = textarea.value.slice(0, sPos) + item.insert + textarea.value.slice(ePos);
        const pos = sPos + item.cursor;
        textarea.setSelectionRange(pos, pos);
        closeAC();
        syncPreview(true);
        textarea.focus({ preventScroll: true });
        syncCaret(true);
      }, "applyAC");
      const renderAC = /* @__PURE__ */ __name(() => {
        if (!isCurrent()) return;
        const items = session.acItems;
        if (!items.length) {
          closeAC();
          return;
        }
        let cont = session.acContainerEl;
        if (!cont) {
          cont = document.createElement("div");
          cont.className = "teq-ac-container";
          document.body.appendChild(cont);
          session.acContainerEl = cont;
        }
        cont.innerHTML = "";
        const menu = document.createElement("div");
        menu.className = "teq-ac-menu tui-scroll";
        const head = document.createElement("div");
        head.className = "teq-ac-head";
        head.innerHTML = "<span>Suggestions</span><span>Tab / \u21B5</span>";
        menu.appendChild(head);
        let docEl = null;
        if (host.settings?.showAutocompleteDocs !== false) {
          docEl = document.createElement("div");
          docEl.className = "teq-ac-doc tui-scroll";
          renderDocPanel(docEl, items[session.acIndex] || items[0]);
        }
        const showHints = host.settings?.showInputHints !== false;
        const buttons = [];
        items.forEach((item, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `teq-ac-item${i === session.acIndex ? " teq-ac-selected" : ""}`;
          const hintHtml = showHints && item.args ? `<span class="teq-ac-args">${escapeHtml(item.args)}</span>` : "";
          b.innerHTML = `<span class="teq-ac-left"><span class="teq-ac-cmd">${escapeHtml(item.cmd)}</span>${hintHtml}</span><span class="teq-ac-cat">${escapeHtml(item.cat)}</span>`;
          b.addEventListener("mouseenter", () => {
            if (docEl) renderDocPanel(docEl, item);
          });
          b.addEventListener("pointerdown", (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            applyAC(item);
          });
          menu.appendChild(b);
          buttons.push(b);
        });
        session.acDocEl = docEl;
        session.acButtons = buttons;
        cont.appendChild(menu);
        if (docEl) cont.appendChild(docEl);
        posAC();
        buttons[session.acIndex]?.scrollIntoView?.({ block: "nearest" });
      }, "renderAC");
      const updateACSelection = /* @__PURE__ */ __name((prevIdx, nextIdx) => {
        const buttons = session.acButtons || [];
        if (!buttons.length) {
          renderAC();
          return;
        }
        buttons[prevIdx]?.classList.remove("teq-ac-selected");
        const nextBtn = buttons[nextIdx];
        if (nextBtn) {
          nextBtn.classList.add("teq-ac-selected");
          nextBtn.scrollIntoView?.({ block: "nearest" });
        }
        const item = session.acItems[nextIdx];
        if (session.acDocEl && item) renderDocPanel(session.acDocEl, item);
      }, "updateACSelection");
      const updateAC = /* @__PURE__ */ __name(() => {
        if (!isCurrent() || textarea.selectionStart !== textarea.selectionEnd) {
          closeAC();
          return;
        }
        const m = textarea.value.slice(0, textarea.selectionStart).match(/(\\[a-zA-Z]*(?:\{[a-zA-Z0-9_*]*)?)$/);
        if (!m) {
          closeAC();
          return;
        }
        const q = m[1].toLowerCase();
        const acList = host.autocompleteList || [];
        const matches = [];
        for (let i = 0; i < acList.length; i++) {
          const c = acList[i];
          const lower = c.cmdLower || c.cmd.toLowerCase();
          if (lower.startsWith(q)) {
            matches.push(c);
            if (matches.length >= 12) break;
          }
        }
        if (!matches.length || matches.length === 1 && (matches[0].cmdLower || matches[0].cmd.toLowerCase()) === q && matches[0].insert === matches[0].cmd) {
          closeAC();
          return;
        }
        session.acItems = matches;
        session.acIndex = Math.min(session.acIndex, matches.length - 1);
        session.acStart = textarea.selectionStart - m[1].length;
        renderAC();
      }, "updateAC");
      let userInteracted = false;
      const markInteracted = /* @__PURE__ */ __name(() => {
        userInteracted = true;
      }, "markInteracted");
      textarea.addEventListener("pointerdown", markInteracted, { passive: true });
      textarea.addEventListener("input", () => {
        userInteracted = true;
        syncPreview(false);
        updateAC();
        syncCaret(true);
      });
      textarea.addEventListener("scroll", () => {
        backdrop.scrollTop = textarea.scrollTop;
        backdrop.scrollLeft = textarea.scrollLeft;
        syncCaret(false);
      }, { passive: true });
      textarea.addEventListener("keyup", () => syncCaret(true));
      textarea.addEventListener("click", () => syncCaret(true));
      textarea.addEventListener("focus", () => syncCaret(true));
      textarea.addEventListener("blur", () => {
        caretEl.style.display = "none";
      });
      textarea.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter" || e.key === "Escape" || e.key === "ArrowLeft" || e.key === "ArrowRight") {
          flushPreview();
        }
        const decision = decidePopoverKey(
          { key: e.key, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey },
          { start: textarea.selectionStart ?? 0, end: textarea.selectionEnd ?? 0 },
          textarea.value || "",
          session.acItems?.length || 0,
          session.isValid
        );
        if (decision.kind === "ac-move") {
          e.preventDefault();
          const n = session.acItems.length;
          const prev = session.acIndex;
          const next = (prev + decision.delta + n) % n;
          session.acIndex = next;
          updateACSelection(prev, next);
          return;
        }
        if (decision.kind === "ac-apply") {
          e.preventDefault();
          applyAC(session.acItems[session.acIndex]);
          return;
        }
        if (decision.kind === "ac-close") {
          e.preventDefault();
          closeAC();
          return;
        }
        if (decision.kind === "noop") {
          e.preventDefault();
          return;
        }
        if (decision.kind === "exit") {
          e.preventDefault();
          userInteracted = true;
          if (decision.side === "delete") {
            cancelPreview();
            closePopover(true, "before");
          } else {
            closePopover(decision.commit, decision.side);
          }
          return;
        }
        userInteracted = true;
        requestAnimationFrame(() => syncCaret(true));
      });
      doneBtn.addEventListener("mousedown", (e) => {
        e.preventDefault();
      });
      doneBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        flushPreview();
        if (session.isValid) closePopover(true, "after");
      });
      syncPreview(true);
      positionPopover();
      const onViewportChange = /* @__PURE__ */ __name(() => positionPopover(), "onViewportChange");
      const onDocSelectionChange = /* @__PURE__ */ __name(() => {
        if (document.activeElement === textarea) syncCaret(false);
      }, "onDocSelectionChange");
      document.addEventListener?.("selectionchange", onDocSelectionChange);
      if (typeof window !== "undefined" && window.visualViewport) {
        window.visualViewport.addEventListener("resize", onViewportChange, { passive: true });
        window.visualViewport.addEventListener("scroll", onViewportChange, { passive: true });
      }
      session.cleanupViewport = () => {
        document.removeEventListener?.("selectionchange", onDocSelectionChange);
        window.visualViewport?.removeEventListener("resize", onViewportChange);
        window.visualViewport?.removeEventListener("scroll", onViewportChange);
      };
      const applyInitialSelection = /* @__PURE__ */ __name(() => {
        if (!isCurrent()) return;
        try {
          window.getSelection?.()?.removeAllRanges?.();
        } catch {
        }
        textarea.focus({ preventScroll: true });
        if (!isNew && textarea.value.length > 0) {
          textarea.setSelectionRange(0, textarea.value.length);
        } else {
          textarea.setSelectionRange(textarea.value.length, textarea.value.length);
        }
        syncCaret(true);
        positionPopover();
      }, "applyInitialSelection");
      applyInitialSelection();
      requestAnimationFrame(() => {
        if (!isCurrent()) return;
        if (!userInteracted && (document.activeElement !== textarea || !isNew && textarea.value.length > 0 && (textarea.selectionStart !== 0 || textarea.selectionEnd !== textarea.value.length))) {
          applyInitialSelection();
        } else {
          syncCaret(false);
          positionPopover();
        }
      });
      if (isNew) {
        setTimeout(() => {
          if (isCurrent() && !userInteracted && document.activeElement !== textarea) {
            applyInitialSelection();
          }
        }, 75);
      }
    }, "openPopover");
    const closePopover = /* @__PURE__ */ __name(async (commit = true, exitSide = "after", clickPoint = null) => {
      const s = activeSession;
      if (!s || s.closing) return;
      const myCloseEpoch = ++sessionEpoch;
      if (commit) s.flushPreview?.();
      else s.cancelPreview?.();
      s.closing = true;
      activeSession = null;
      phase = "exiting";
      const finalLatex = (s.textareaEl?.value || "").trim();
      const okCommit = Boolean(commit && s.isValid);
      const empty = finalLatex.length === 0;
      const wasNew = s.initialLatex === EQ_NEW_TOKEN;
      const willDelete = okCommit && empty || !okCommit && wasNew;
      const dirty = okCommit && !empty && finalLatex !== s.initialLatex;
      const kept = !willDelete;
      const panelEl = (s.panel || host.ui?.getActivePanel?.())?.getElement?.() || null;
      const deleteAnchor = s.widgetEl?.isConnected ? (() => {
        const r = s.widgetEl.getBoundingClientRect();
        const lineEl = s.lineEl?.isConnected ? s.lineEl : host.findLineElement?.(s.widgetEl) || null;
        return {
          // r.left - 0.5 avoids Thymer's Ac(x) skipping over a narrow space immediately after a deleted equation
          x: Math.max(2, r.left - 0.5),
          y: host.getLineTextMidY?.(s.widgetEl) ?? (r.top + r.bottom) / 2,
          lineEl
        };
      })() : null;
      if (kept && s.widgetEl?.isConnected) {
        const displayLatex = okCommit ? finalLatex : s.prevValidLatex;
        const newHref = encodeEquationUrl(displayLatex);
        const isBlock = Boolean(host.isStandaloneEquationOnLine?.(s.widgetEl, s.lineEl));
        s.widgetEl.dataset.teqLatex = displayLatex;
        if (okCommit) s.widgetEl.dataset.teqHref = newHref;
        s.widgetEl.dataset.teqDisplay = isBlock ? "1" : "0";
        host.updateWidgetVisual?.(s.widgetEl, displayLatex, false, null, isBlock);
        if (okCommit) host.recordEquationDimensions?.(s.widgetEl, newHref);
      }
      let placedSynchronously = false;
      if (exitSide === "before" || exitSide === "after") {
        if (kept) {
          const w = resolveLiveWidget(s, finalLatex, okCommit);
          if (w?.isConnected) {
            lastClosedEq = { widgetEl: w, side: exitSide };
            const res = bridge.placeCaretAround(w, exitSide, {
              panelEl,
              shouldCancel: /* @__PURE__ */ __name(() => phase !== "idle" || myCloseEpoch !== sessionEpoch, "shouldCancel")
            });
            placedSynchronously = res.placed;
          } else {
            lastClosedEq = null;
            bridge.focusVirtualInput(panelEl);
          }
        } else {
          lastClosedEq = null;
          bridge.focusVirtualInput(panelEl);
        }
      } else if (exitSide === "click") {
        lastClosedEq = null;
      } else {
        lastClosedEq = null;
      }
      teardownSessionDom(s);
      if (phase === "exiting") phase = "idle";
      if (willDelete) {
        try {
          await host.persistEquation?.(s, "", true);
        } catch (err) {
          console.error("[Equation] Failed to delete equation:", err);
        }
        if (phase === "disposed" || host.unloaded) return;
        host.hydrateAll?.();
        if (myCloseEpoch === sessionEpoch && (exitSide === "before" || exitSide === "after") && deleteAnchor) {
          const targetLine = deleteAnchor.lineEl?.isConnected ? deleteAnchor.lineEl : panelEl;
          bridge.placeCaretAtPoint(targetLine, deleteAnchor.x, deleteAnchor.y, {
            panelEl,
            bypassCooldown: true
          });
        }
        return;
      }
      if (dirty) {
        try {
          await host.persistEquation?.(s, finalLatex, false);
        } catch (err) {
          console.error("[Equation] Failed to save equation:", err);
        }
        if (phase === "disposed" || host.unloaded) return;
        host.hydrateAll?.();
        let didSplitLine = false;
        if (myCloseEpoch === sessionEpoch) {
          const preSplitWidget = resolveLiveWidget(s, finalLatex, true);
          if (preSplitWidget?.isConnected && host.promoteFullWidthEquationToOwnLine) {
            const splitRes = await host.promoteFullWidthEquationToOwnLine(preSplitWidget, s);
            if (splitRes?.eqLineGuid) {
              didSplitLine = true;
              s.lineGuid = splitRes.eqLineGuid;
              s.occIndex = 0;
              s.widgetEl = null;
              s.lineEl = null;
            }
          }
        }
        if (phase === "disposed" || host.unloaded || myCloseEpoch !== sessionEpoch) return;
        if (exitSide === "before" || exitSide === "after") {
          if (didSplitLine || !placedSynchronously) {
            const afterWidget = resolveLiveWidget(s, finalLatex, true);
            if (afterWidget?.isConnected) {
              lastClosedEq = { widgetEl: afterWidget, side: exitSide };
              bridge.placeCaretAround(afterWidget, exitSide, {
                panelEl,
                bypassCooldown: true,
                shouldCancel: /* @__PURE__ */ __name(() => phase !== "idle" || myCloseEpoch !== sessionEpoch, "shouldCancel")
              });
            } else if (!bridge.isVirtualInputFocused()) {
              bridge.focusVirtualInput(panelEl);
            }
          } else {
            if (!bridge.isVirtualInputFocused()) {
              bridge.focusVirtualInput(panelEl);
            }
            host.syncCaretScale?.();
          }
        } else if (exitSide === "click" && didSplitLine && clickPoint && typeof clickPoint.x === "number" && typeof clickPoint.y === "number") {
          const clickedInsideEditor = panelEl && clickPoint.target && panelEl.contains(clickPoint.target) && !clickPoint.target.closest?.('button, a, input, textarea, select, [role="button"]');
          if (clickedInsideEditor) {
            const targetLine = host.findLineElement?.(clickPoint.target) || clickPoint.target;
            bridge.placeCaretAtPoint(targetLine, clickPoint.x, clickPoint.y, { panelEl, bypassCooldown: true });
          }
        }
      }
    }, "closePopover");
    const dispose = /* @__PURE__ */ __name(() => {
      phase = "disposed";
      sessionEpoch++;
      bridge.cancelPending();
      const s = activeSession;
      activeSession = null;
      lastClosedEq = null;
      if (s) {
        s.closing = true;
        s.cancelPreview?.();
        teardownSessionDom(s);
      }
      bridge.setEditingChrome(false);
    }, "dispose");
    return {
      bridge,
      openEquationByElement,
      openPopover,
      positionPopover,
      closePopover,
      dispose,
      getPhase: /* @__PURE__ */ __name(() => phase, "getPhase"),
      getActiveSession: /* @__PURE__ */ __name(() => activeSession, "getActiveSession"),
      getLastClosedEquation: /* @__PURE__ */ __name(() => lastClosedEq, "getLastClosedEquation"),
      setLastClosedEquation: /* @__PURE__ */ __name((value) => {
        lastClosedEq = value;
      }, "setLastClosedEquation"),
      getLastThymerFocus: /* @__PURE__ */ __name(() => lastThymerFocusEl, "getLastThymerFocus"),
      setLastThymerFocus: /* @__PURE__ */ __name((value) => {
        lastThymerFocusEl = value;
      }, "setLastThymerFocus"),
      // Clean bridge delegates for non-session callers ($...$ conversion, full-width line split)
      placeThymerCaretAround: /* @__PURE__ */ __name((widgetEl, side, _savedFocus, opts) => bridge.placeCaretAround(widgetEl, side, opts), "placeThymerCaretAround"),
      placeThymerCaretAtPoint: /* @__PURE__ */ __name((x, y, fallbackContainer) => bridge.placeCaretAtPoint(fallbackContainer, x, y), "placeThymerCaretAtPoint"),
      dispatchSingleSyntheticClick: /* @__PURE__ */ __name((container, x, y) => bridge.dispatchSinglePointerClick(container, x, y, { bypassCooldown: true }), "dispatchSingleSyntheticClick"),
      restoreThymerEditorFocus: /* @__PURE__ */ __name((panelEl) => bridge.focusVirtualInput(panelEl), "restoreThymerEditorFocus"),
      getNextSiblingStartRect: /* @__PURE__ */ __name((widgetEl) => bridge.getNextSiblingCharRect(widgetEl), "getNextSiblingStartRect"),
      findNeighborEquation: /* @__PURE__ */ __name((widgetEl, side) => bridge.findNeighborEquation(widgetEl, side), "findNeighborEquation")
    };
  }
  __name(createEquationPopoverController, "createEquationPopoverController");

  // plugins/equation/src/katex-renderer.js
  function createKaTeXRenderer({
    getCompiled,
    cdns = [],
    cacheMax = 400,
    isUnloaded = /* @__PURE__ */ __name(() => false, "isUnloaded")
  }) {
    let katexInstance = null;
    let katexPromise = null;
    const cache = /* @__PURE__ */ new Map();
    const loadScript = /* @__PURE__ */ __name((src) => new Promise((resolve, reject) => {
      if (globalThis.katex && typeof globalThis.katex.renderToString === "function") {
        resolve(globalThis.katex);
        return;
      }
      const waitForKatex = /* @__PURE__ */ __name((intervalMs, maxAttempts = 200) => {
        let attempts = 0;
        const poll = /* @__PURE__ */ __name(() => {
          if (isUnloaded()) return reject(new Error("Plugin unloaded"));
          if (globalThis.katex && typeof globalThis.katex.renderToString === "function") {
            return resolve(globalThis.katex);
          }
          if (++attempts >= maxAttempts) {
            return reject(new Error(`Timed out waiting for KaTeX from ${src}`));
          }
          setTimeout(poll, intervalMs);
        }, "poll");
        poll();
      }, "waitForKatex");
      const existing = document.querySelector(`script[data-teq-src="${src}"]`);
      if (existing) {
        waitForKatex(20);
        return;
      }
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.setAttribute("data-teq-src", src);
      script.onerror = () => reject(new Error(`Failed to load ${src}`));
      script.onload = () => waitForKatex(15);
      document.head.appendChild(script);
    }), "loadScript");
    const ensureKaTeX = /* @__PURE__ */ __name(() => {
      if (katexInstance) return Promise.resolve(katexInstance);
      if (globalThis.katex && typeof globalThis.katex.renderToString === "function") {
        katexInstance = globalThis.katex;
        return Promise.resolve(katexInstance);
      }
      if (katexPromise) return katexPromise;
      katexPromise = (async () => {
        let lastErr = null;
        for (const cdn of cdns) {
          try {
            if (!document.getElementById("teq-katex-css")) {
              const link = document.createElement("link");
              link.id = "teq-katex-css";
              link.rel = "stylesheet";
              link.href = cdn.css;
              link.crossOrigin = "anonymous";
              document.head.appendChild(link);
            }
            katexInstance = await loadScript(cdn.js);
            return katexInstance;
          } catch (err) {
            lastErr = err;
          }
        }
        throw lastErr || new Error("KaTeX CDN unavailable");
      })();
      return katexPromise;
    }, "ensureKaTeX");
    const render = /* @__PURE__ */ __name((latex, counterState = null, displayMode = false, precomputedProcessed = null) => {
      const trimmed = (latex || "").trim();
      if (!trimmed) return { ok: true, html: "", processed: "" };
      if (!katexInstance) return { ok: false, error: "KaTeX is still loading..." };
      const compiled = getCompiled();
      const processed = precomputedProcessed !== null ? precomputedProcessed : compiled.preprocess(trimmed, counterState);
      const cacheKey = `${displayMode ? "D:" : "I:"}${processed}`;
      const cached = cache.get(cacheKey);
      if (cached !== void 0) {
        return { ok: true, html: cached, processed };
      }
      try {
        const expr = displayMode ? `\\displaystyle ${processed}` : processed;
        const html = katexInstance.renderToString(expr, {
          displayMode: false,
          output: "html",
          throwOnError: true,
          strict: "ignore",
          macros: { ...compiled.macros }
        });
        if (cache.size >= cacheMax) {
          const oldestKey = cache.keys().next().value;
          if (oldestKey !== void 0) cache.delete(oldestKey);
        }
        cache.set(cacheKey, html);
        return { ok: true, html, processed };
      } catch (err) {
        const msg = err && err.message ? String(err.message).replace(/^KaTeX parse error:\s*/i, "") : "Syntax error";
        return { ok: false, error: msg, processed };
      }
    }, "render");
    return {
      getKatex: /* @__PURE__ */ __name(() => katexInstance, "getKatex"),
      setKatex: /* @__PURE__ */ __name((next) => {
        katexInstance = next;
      }, "setKatex"),
      getCache: /* @__PURE__ */ __name(() => cache, "getCache"),
      clearCache: /* @__PURE__ */ __name(() => cache.clear(), "clearCache"),
      ensureKaTeX,
      render
    };
  }
  __name(createKaTeXRenderer, "createKaTeXRenderer");

  // plugins/equation/src/settings-modal.js
  function openEquationSettingsModal({ settings, ui, onSave }) {
    const cloneDraftFromSettings = /* @__PURE__ */ __name(() => ({
      showAutocompleteDocs: settings.showAutocompleteDocs !== false,
      showInputHints: settings.showInputHints !== false,
      macros: Object.entries(settings.macros || {}).map(([k, v]) => ({ key: k, val: v })),
      environments: (settings.environments || []).map((e) => ({ ...e })),
      counters: (settings.counters || []).map((c) => ({ ...c })),
      customPreamble: settings.customPreamble || ""
    }), "cloneDraftFromSettings");
    let draft = cloneDraftFromSettings();
    const initialSnapshot = JSON.stringify(draft);
    const isDirty = /* @__PURE__ */ __name(() => JSON.stringify(draft) !== initialSnapshot, "isDirty");
    let handle = null;
    const saveAll = /* @__PURE__ */ __name(async () => {
      const macrosObj = {};
      for (const m of draft.macros) {
        const k = (m.key || "").trim();
        if (k && k !== "\\" && m.val) macrosObj[k.startsWith("\\") ? k : `\\${k}`] = m.val;
      }
      await onSave?.({
        showAutocompleteDocs: draft.showAutocompleteDocs,
        showInputHints: draft.showInputHints,
        macros: macrosObj,
        environments: draft.environments.filter((e) => e.name && e.name.trim()),
        counters: draft.counters.filter((c) => c.name && c.name.trim()),
        customPreamble: draft.customPreamble
      });
      handle?.close();
      ui?.addToaster?.({
        title: "Settings saved",
        dismissible: true,
        autoDestroyTime: 2e3
      });
    }, "saveAll");
    handle = openSettingsModal({
      title: "Equation",
      iconHtml: SQRT_X_SVG,
      navItems: SETTINGS_NAV,
      initialTab: "general",
      searchPlaceholder: "Search...",
      backdropClass: "teq-modal-backdrop",
      replaceGroup: "equation-settings",
      ui,
      footerActions: [
        {
          label: "Revert",
          variant: "ghost",
          isDisabled: /* @__PURE__ */ __name(() => !isDirty(), "isDisabled"),
          onClick: /* @__PURE__ */ __name(({ rerender }) => {
            draft = cloneDraftFromSettings();
            rerender();
          }, "onClick")
        },
        {
          label: "Save",
          variant: "primary",
          onClick: saveAll
        }
      ],
      renderPage: /* @__PURE__ */ __name((activeTab, scrollPane, { rerender, syncFooter }) => {
        if (activeTab === "general") {
          scrollPane.appendChild(
            createPageHeader(
              "Autocomplete",
              "Command suggestions and docs while editing."
            )
          );
          scrollPane.appendChild(
            createToggleRow({
              title: "Documentation panel",
              description: "Show command signature and live preview next to suggestions.",
              checked: draft.showAutocompleteDocs,
              onChange: /* @__PURE__ */ __name((v) => {
                draft.showAutocompleteDocs = v;
                syncFooter();
              }, "onChange")
            })
          );
          scrollPane.appendChild(
            createToggleRow({
              title: "Argument hints",
              description: "Show placeholders like {num}{den} next to commands.",
              checked: draft.showInputHints,
              onChange: /* @__PURE__ */ __name((v) => {
                draft.showInputHints = v;
                syncFooter();
              }, "onChange")
            })
          );
          return;
        }
        if (activeTab === "macros") {
          scrollPane.appendChild(
            createPageHeader(
              "Macros",
              "Custom commands available in all equations. Supports #1, #2, etc."
            )
          );
          const list = document.createElement("div");
          list.className = "tui-native-list";
          if (draft.macros.length === 0) {
            list.innerHTML = '<div class="tui-empty-hint">No macros yet. Example: <code>\\R</code> \u2192 <code>\\mathbb{R}</code>.</div>';
          }
          const rowEls = [];
          draft.macros.forEach((m, idx) => {
            const r = document.createElement("div");
            r.className = "tui-native-row";
            const grip = createDragHandle("Drag to reorder macro");
            const kIn = document.createElement("input");
            kIn.className = "tui-input tui-input-inline tui-mono teq-macro-key";
            kIn.placeholder = "\\R";
            kIn.value = m.key;
            kIn.addEventListener("input", () => {
              m.key = kIn.value;
              syncFooter();
            });
            const vIn = document.createElement("input");
            vIn.className = "tui-input tui-input-inline tui-mono";
            vIn.placeholder = "\\mathbb{R}";
            vIn.value = m.val;
            vIn.addEventListener("input", () => {
              m.val = vIn.value;
              syncFooter();
            });
            const acts = document.createElement("div");
            acts.className = "tui-native-row-actions";
            acts.appendChild(createIconButton({
              icon: "ti-circle-minus",
              variant: "ghost",
              title: "Remove macro",
              onClick: /* @__PURE__ */ __name(() => {
                draft.macros.splice(idx, 1);
                rerender();
              }, "onClick")
            }));
            r.append(grip, kIn, vIn, acts);
            list.appendChild(r);
            rowEls.push(r);
          });
          makeSortableList(list, {
            items: rowEls,
            onReorder: /* @__PURE__ */ __name((from, to) => {
              const [moved] = draft.macros.splice(from, 1);
              draft.macros.splice(to, 0, moved);
              rerender();
            }, "onReorder")
          });
          const addBtn = createIconButton({
            icon: "ti-plus",
            label: "Add macro",
            variant: "default",
            title: "Add custom macro",
            onClick: /* @__PURE__ */ __name(() => {
              draft.macros.push({ key: "\\", val: "" });
              rerender();
            }, "onClick")
          });
          addBtn.style.marginTop = "12px";
          scrollPane.append(list, addBtn);
          return;
        }
        if (activeTab === "environments") {
          scrollPane.appendChild(createPageHeader({
            title: "Environments",
            description: "Wrap \\begin{name}...\\end{name} blocks with custom LaTeX."
          }));
          const list = document.createElement("div");
          list.className = "tui-native-list";
          if (draft.environments.length === 0) {
            list.innerHTML = '<div class="tui-empty-hint">No environments yet. Example: <code>box</code>, <code>\\boxed{</code>, <code>}</code>.</div>';
          }
          const rowEls = [];
          draft.environments.forEach((env, idx) => {
            const r = document.createElement("div");
            r.className = "tui-native-row";
            const grip = createDragHandle("Drag to reorder environment");
            const nIn = document.createElement("input");
            nIn.className = "tui-input tui-input-inline tui-mono teq-env-name";
            nIn.placeholder = "name";
            nIn.value = env.name || "";
            nIn.addEventListener("input", () => {
              env.name = nIn.value;
              syncFooter();
            });
            const bIn = document.createElement("input");
            bIn.className = "tui-input tui-input-inline tui-mono";
            bIn.placeholder = "before (\\boxed{)";
            bIn.value = env.before || "";
            bIn.addEventListener("input", () => {
              env.before = bIn.value;
              syncFooter();
            });
            const aIn = document.createElement("input");
            aIn.className = "tui-input tui-input-inline tui-mono";
            aIn.placeholder = "after (})";
            aIn.value = env.after || "";
            aIn.addEventListener("input", () => {
              env.after = aIn.value;
              syncFooter();
            });
            const acts = document.createElement("div");
            acts.className = "tui-native-row-actions";
            acts.appendChild(createIconButton({
              icon: "ti-circle-minus",
              variant: "ghost",
              title: "Remove environment",
              onClick: /* @__PURE__ */ __name(() => {
                draft.environments.splice(idx, 1);
                rerender();
              }, "onClick")
            }));
            r.append(grip, nIn, bIn, aIn, acts);
            list.appendChild(r);
            rowEls.push(r);
          });
          makeSortableList(list, {
            items: rowEls,
            onReorder: /* @__PURE__ */ __name((from, to) => {
              const [moved] = draft.environments.splice(from, 1);
              draft.environments.splice(to, 0, moved);
              rerender();
            }, "onReorder")
          });
          const addBtn = createIconButton({
            icon: "ti-plus",
            label: "Add environment",
            variant: "default",
            title: "Add custom environment",
            onClick: /* @__PURE__ */ __name(() => {
              draft.environments.push({ name: "", args: 0, before: "", after: "" });
              rerender();
            }, "onClick")
          });
          addBtn.style.marginTop = "12px";
          scrollPane.append(list, addBtn);
          return;
        }
        if (activeTab === "counters") {
          scrollPane.appendChild(createPageHeader({
            title: "Counters",
            description: "Page-scoped counters for \\stepcounter, \\setcounter, and \\the<name>."
          }));
          const list = document.createElement("div");
          list.className = "tui-native-list";
          if (draft.counters.length === 0) {
            list.innerHTML = '<div class="tui-empty-hint">No counters yet. Example: <code>eq</code> starting at <code>0</code>.</div>';
          }
          const rowEls = [];
          draft.counters.forEach((c, idx) => {
            const r = document.createElement("div");
            r.className = "tui-native-row";
            const grip = createDragHandle("Drag to reorder counter");
            const nIn = document.createElement("input");
            nIn.className = "tui-input tui-input-inline tui-mono";
            nIn.placeholder = "Name (e.g. eq)";
            nIn.value = c.name || "";
            nIn.addEventListener("input", () => {
              c.name = nIn.value;
              syncFooter();
            });
            const iIn = document.createElement("input");
            iIn.type = "number";
            iIn.className = "tui-input tui-input-inline tui-mono teq-counter-init";
            iIn.placeholder = "0";
            iIn.value = String(c.initial ?? 0);
            iIn.addEventListener("input", () => {
              c.initial = Number(iIn.value) || 0;
              syncFooter();
            });
            const acts = document.createElement("div");
            acts.className = "tui-native-row-actions";
            acts.appendChild(createIconButton({
              icon: "ti-circle-minus",
              variant: "ghost",
              title: "Remove counter",
              onClick: /* @__PURE__ */ __name(() => {
                draft.counters.splice(idx, 1);
                rerender();
              }, "onClick")
            }));
            r.append(grip, nIn, iIn, acts);
            list.appendChild(r);
            rowEls.push(r);
          });
          makeSortableList(list, {
            items: rowEls,
            onReorder: /* @__PURE__ */ __name((from, to) => {
              const [moved] = draft.counters.splice(from, 1);
              draft.counters.splice(to, 0, moved);
              rerender();
            }, "onReorder")
          });
          const addBtn = createIconButton({
            icon: "ti-plus",
            label: "Add counter",
            variant: "default",
            title: "Add custom counter",
            onClick: /* @__PURE__ */ __name(() => {
              draft.counters.push({ name: "", initial: 0 });
              rerender();
            }, "onClick")
          });
          addBtn.style.marginTop = "12px";
          scrollPane.append(list, addBtn);
          return;
        }
        scrollPane.innerHTML = `
					<h2 class="tui-page-title">Global Preamble</h2>
					<p class="tui-page-desc">LaTeX prepended to every equation (<code>\\newcommand</code>, <code>\\DeclareMathOperator</code>, <code>\\def</code>, <code>\\newenvironment</code>, <code>\\newcounter</code>).</p>
				`;
        const editor = createCodeEditor({
          value: draft.customPreamble,
          placeholder: "\\newcommand{\\R}{\\mathbb{R}}\n\\newcommand{\\norm}[1]{\\left\\|#1\\right\\|}\n\\DeclareMathOperator{\\Tr}{Tr}",
          onInput: /* @__PURE__ */ __name((val) => {
            draft.customPreamble = val;
            syncFooter();
          }, "onInput")
        });
        editor.classList.add("teq-preamble-editor");
        scrollPane.appendChild(editor);
      }, "renderPage")
    });
    handle.backdrop?.addEventListener("keydown", (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === "s" || ev.key === "S" || ev.key === "Enter")) {
        ev.preventDefault();
        ev.stopPropagation();
        saveAll();
      }
    }, true);
    return handle;
  }
  __name(openEquationSettingsModal, "openEquationSettingsModal");

  // plugins/equation/src/plugin.js
  var Plugin = class extends AppPlugin {
    static {
      __name(this, "Plugin");
    }
    get katex() {
      return this._katexRenderer?.getKatex?.() || null;
    }
    set katex(next) {
      this._katexRenderer?.setKatex?.(next);
    }
    get katexCache() {
      return this._katexRenderer?.getCache?.() || /* @__PURE__ */ new Map();
    }
    onLoad() {
      if (typeof window !== "undefined") {
        const prev = window.__teqActiveInstance;
        if (prev && prev !== this) {
          try {
            prev.onUnload?.();
          } catch {
          }
        }
        window.__teqActiveInstance = this;
      }
      this._katexRenderer = createKaTeXRenderer({
        getCompiled: /* @__PURE__ */ __name(() => this.compiled, "getCompiled"),
        cdns: KATEX_CDNS,
        cacheMax: KATEX_CACHE_MAX,
        isUnloaded: /* @__PURE__ */ __name(() => Boolean(this.unloaded), "isUnloaded")
      });
      this.dimCache = /* @__PURE__ */ new Map();
      this.dimStyleEl = null;
      this.caretStyleEl = null;
      this.caretObservers = /* @__PURE__ */ new Map();
      this.tallCaretEl = null;
      this.pendingTimers = /* @__PURE__ */ new Set();
      this.baseCaretHeight = 20;
      this.lastTypingAt = 0;
      this.isInternalResize = false;
      this.unloaded = false;
      this.isHydrating = false;
      this.isSyntheticPlacement = false;
      this.popoverController = createEquationPopoverController(this);
      this.configStore = createThymerCustomConfigStore({
        plugin: this,
        customKey: null,
        cachePrefix: SETTINGS_STORAGE_KEY,
        guardMs: 6e3,
        readLegacyLocal: /* @__PURE__ */ __name((storage) => {
          try {
            const raw = storage?.getItem(SETTINGS_STORAGE_KEY);
            const data = raw ? JSON.parse(raw) : null;
            return data && typeof data === "object" ? { data, savedAt: 0 } : null;
          } catch {
            return null;
          }
        }, "readLegacyLocal"),
        mergeLegacyWithRemote: /* @__PURE__ */ __name((remote, legacy) => {
          const current = remote && typeof remote === "object" ? remote : {};
          return {
            ...current,
            ...legacy,
            macros: { ...current.macros || {}, ...legacy.macros || {} },
            environments: Array.isArray(legacy.environments) ? legacy.environments : current.environments || [],
            counters: Array.isArray(legacy.counters) ? legacy.counters : current.counters || []
          };
        }, "mergeLegacyWithRemote"),
        normalize: /* @__PURE__ */ __name((raw) => {
          const src = raw && typeof raw === "object" ? raw : {};
          return {
            ...DEFAULT_SETTINGS,
            ...src,
            macros: { ...src.macros || {} },
            environments: Array.isArray(src.environments) ? src.environments : [],
            counters: Array.isArray(src.counters) ? src.counters : []
          };
        }, "normalize")
      });
      this.settings = this.configStore.load();
      this.compiled = compileLatexConfig(this.settings);
      this.autocompleteList = buildAutocompleteList(this.compiled);
      this.activeRecordGuid = null;
      this.lastCaretSnapshot = null;
      this.lastEditedLineGuid = null;
      this.dollarEditingLineGuid = null;
      this.pendingPasteUpgradeUntil = 0;
      this.isUpgradingDollars = false;
      this.isSplittingLine = false;
      this.lineItemsByGuid = /* @__PURE__ */ new Map();
      this.lineItemsList = [];
      this.eventIds = [];
      this.commands = [];
      this.domObserver = null;
      this.hydrateRafId = null;
      this.caretScaleRafId = null;
      this.pendingCaretEl = null;
      this.caretSnapshotTimer = null;
      this.resizeRafId = null;
      this.relayoutRafId = null;
      this.scrollFadeRafId = null;
      this.pendingScrollFadeEls = /* @__PURE__ */ new Set();
      this.hasEquationsInView = false;
      this.moveListenersAttached = false;
      this.eqClickPending = null;
      this.origClipboardWriteText = null;
      this.lastCopyHandledSetData = false;
      this.onKeydown = null;
      this.onPointerdown = null;
      this.onPointermove = null;
      this.onPointerup = null;
      this.onMousedown = null;
      this.onMousemove = null;
      this.onMouseup = null;
      this.onClick = null;
      this.onSelectstart = null;
      this.onMouseover = null;
      this.onCopyCapture = null;
      this.onCopyBubble = null;
      this.onPaste = null;
      this.onWindowBlur = null;
      this.onReposition = null;
      try {
        this.ui.injectCSS(buildCSS());
        document.getElementById("teq-dim-cache")?.remove();
        this.dimStyleEl = document.createElement("style");
        this.dimStyleEl.id = "teq-dim-cache";
        document.head.appendChild(this.dimStyleEl);
        document.getElementById("teq-caret-scale")?.remove();
        this.caretStyleEl = document.createElement("style");
        this.caretStyleEl.id = "teq-caret-scale";
        document.head.appendChild(this.caretStyleEl);
        this.commands.push(
          this.ui.addCommandPaletteCommand({
            label: "Equation",
            icon: "math-function",
            onSelected: /* @__PURE__ */ __name(() => this.insertEquationOnActiveLine(), "onSelected")
          }),
          this.ui.addCommandPaletteCommand({
            label: "Equation: Settings",
            icon: "settings",
            onSelected: /* @__PURE__ */ __name(() => this.openSettingsModal(), "onSelected")
          })
        );
        this.bindThymerEvents();
        this.bindDomListeners();
        this.ensureKaTeX().then(() => {
          if (this.unloaded) return;
          this.refreshRecordItems().then(() => {
            this.upgradeLegacyDollarsInActiveRecord();
            this.startObserver();
            this.hydrateAll();
          });
        }).catch((err) => console.error("[Equation] Failed to load KaTeX:", err));
      } catch (err) {
        console.error("[Equation] onLoad error:", err);
      }
    }
    onUnload() {
      this.unloaded = true;
      if (typeof window !== "undefined" && window.__teqActiveInstance === this) {
        window.__teqActiveInstance = null;
      }
      try {
        this.popoverController?.dispose?.();
      } catch {
      }
      try {
        this.closeSettingsModal();
      } catch {
      }
      try {
        if (this.caretResyncTimer) {
          clearTimeout(this.caretResyncTimer);
          this.caretResyncTimer = null;
        }
        if (this.caretSnapshotTimer) {
          clearTimeout(this.caretSnapshotTimer);
          this.caretSnapshotTimer = null;
        }
        for (const tid of this.pendingTimers || []) clearTimeout(tid);
        this.pendingTimers?.clear();
        if (this.hydrateRafId !== null) {
          cancelAnimationFrame(this.hydrateRafId);
          this.hydrateRafId = null;
        }
        if (this.caretScaleRafId !== null) {
          cancelAnimationFrame(this.caretScaleRafId);
          this.caretScaleRafId = null;
        }
        if (this.resizeRafId !== null) {
          cancelAnimationFrame(this.resizeRafId);
          this.resizeRafId = null;
        }
        if (this.relayoutRafId !== null) {
          cancelAnimationFrame(this.relayoutRafId);
          this.relayoutRafId = null;
        }
        if (this.scrollFadeRafId !== null) {
          cancelAnimationFrame(this.scrollFadeRafId);
          this.scrollFadeRafId = null;
        }
        this.pendingScrollFadeEls?.clear();
        this.pendingCaretEl = null;
        this.setEqClickPending?.(null);
        if (this.domObserver) {
          this.domObserver.disconnect();
          this.domObserver = null;
        }
        for (const obs of this.caretObservers?.values?.() || []) {
          try {
            obs.disconnect();
          } catch {
          }
        }
        this.caretObservers?.clear?.();
        this.clearTallCaret();
        document.querySelectorAll(".listview-caret-self.teq-caret-tall").forEach((el) => el.classList.remove("teq-caret-tall"));
        this.caretStyleEl?.remove();
        this.caretStyleEl = null;
        if (this.onKeydown) window.removeEventListener("keydown", this.onKeydown, true);
        if (this.onPointerdown) window.removeEventListener("pointerdown", this.onPointerdown, true);
        if (this.onPointermove) window.removeEventListener("pointermove", this.onPointermove, true);
        if (this.onPointerup) {
          window.removeEventListener("pointerup", this.onPointerup, true);
          window.removeEventListener("pointercancel", this.onPointerup, true);
        }
        if (this.onMousedown) window.removeEventListener("mousedown", this.onMousedown, true);
        if (this.onMousemove) window.removeEventListener("mousemove", this.onMousemove, true);
        if (this.onMouseup) window.removeEventListener("mouseup", this.onMouseup, true);
        if (this.onClick) window.removeEventListener("click", this.onClick, true);
        if (this.onSelectstart) window.removeEventListener("selectstart", this.onSelectstart, true);
        if (this.onMouseover) {
          window.removeEventListener("mouseover", this.onMouseover, true);
          window.removeEventListener("pointerover", this.onMouseover, true);
        }
        if (this.onCopyCapture) {
          window.removeEventListener("copy", this.onCopyCapture, true);
          window.removeEventListener("cut", this.onCopyCapture, true);
        }
        if (this.onCopyBubble) {
          window.removeEventListener("copy", this.onCopyBubble, false);
          window.removeEventListener("cut", this.onCopyBubble, false);
        }
        if (this.onPaste) window.removeEventListener("paste", this.onPaste, true);
        if (this.origClipboardWriteText && navigator.clipboard) {
          try {
            navigator.clipboard.writeText = this.origClipboardWriteText;
          } catch {
          }
          this.origClipboardWriteText = null;
        }
        if (this.onWindowBlur) window.removeEventListener("blur", this.onWindowBlur);
        if (this.onReposition) {
          window.removeEventListener("scroll", this.onReposition, { capture: true });
          window.removeEventListener("resize", this.onReposition);
        }
        for (const id of this.eventIds || []) this.events.off(id);
        this.eventIds = [];
        for (const cmd of this.commands || []) {
          try {
            cmd.remove();
          } catch {
          }
        }
        this.commands = [];
        this.dimStyleEl?.remove();
        this.dimStyleEl = null;
        document.body.classList.remove("teq-editing-active");
      } catch (err) {
        console.error("[Equation] onUnload error:", err);
      }
    }
    // =========================================================================
    // 1. CONFIGURAÇÕES (plugin.json + localStorage + saveConfiguration)
    // =========================================================================
    async saveSettings(next) {
      this.settings = this.configStore.stage(next);
      this.compiled = compileLatexConfig(this.settings);
      this.autocompleteList = buildAutocompleteList(this.compiled);
      this.katexCache.clear();
      this.dimCache.clear();
      if (this.dimStyleEl) this.dimStyleEl.textContent = "";
      try {
        await this.configStore.flush();
      } catch {
      }
      document.querySelectorAll(".teq-inline").forEach((el) => {
        el.dataset.teqRendered = "0";
      });
      this.hydrateAll();
    }
    // =========================================================================
    // 2. KATEX UMD
    // =========================================================================
    ensureKaTeX() {
      return this._katexRenderer.ensureKaTeX();
    }
    renderKaTeX(latex, counterState = null, displayMode = false, precomputedProcessed = null) {
      return this._katexRenderer.render(latex, counterState, displayMode, precomputedProcessed);
    }
    // =========================================================================
    // 3. EVENTOS DO THYMER & INSERÇÃO NA POSIÇÃO EXATA DO CURSOR
    // =========================================================================
    bindThymerEvents() {
      const reload = /* @__PURE__ */ __name(() => this.refreshRecordItems().then(() => {
        this.upgradeLegacyDollarsInActiveRecord();
        this.hydrateAll();
      }), "reload");
      const onFocused = /* @__PURE__ */ __name(() => {
        const record = this.ui.getActivePanel()?.getActiveRecord() || null;
        if (record && record.guid === this.activeRecordGuid && this.lineItemsList.length > 0) {
          if (this.hasEquationsInView) this.scheduleHydrate();
          return;
        }
        reload();
      }, "onFocused");
      this.eventIds.push(
        this.events.on("panel.navigated", reload),
        this.events.on("panel.focused", onFocused),
        this.events.on("reload", reload),
        this.events.on("lineitem.created", (ev) => {
          if (ev.recordGuid !== this.activeRecordGuid) return;
          if (ev.source?.isLocal && ev.lineItemGuid) this.lastEditedLineGuid = ev.lineItemGuid;
          if (Date.now() < this.pendingPasteUpgradeUntil) {
            this.refreshRecordItems().then(() => this.upgradePastedDollarsInActiveRecord());
            return;
          }
          if (ev.lineItemGuid) {
            this.data.getLineItem(ev.lineItemGuid).then((item) => {
              if (this.unloaded || ev.recordGuid !== this.activeRecordGuid) return;
              if (item) {
                if (!this.lineItemsByGuid.has(item.guid)) {
                  this.lineItemsList.push(item);
                }
                this.lineItemsByGuid.set(item.guid, item);
                if ((item.segments || []).some(isEquationSegment)) {
                  this.hasEquationsInView = true;
                }
              }
              if (this.hasEquationsInView || (item?.segments || []).some(isEquationSegment)) {
                this.scheduleHydrate();
              }
            }).catch(() => {
            });
            return;
          }
          this.refreshRecordItems().then(() => this.scheduleHydrate());
        }),
        this.events.on("lineitem.updated", (ev) => {
          if (ev.recordGuid !== this.activeRecordGuid) return;
          let hasEqSeg = false;
          if (ev.lineItemGuid && ev.hasSegments()) {
            const segs = ev.getSegments();
            if (segs) {
              const existing = this.lineItemsByGuid.get(ev.lineItemGuid);
              if (existing) existing.segments = segs;
              hasEqSeg = segs.some(isEquationSegment);
              if (hasEqSeg) this.hasEquationsInView = true;
              if (ev.source?.isLocal) {
                this.lastEditedLineGuid = ev.lineItemGuid;
                const hasDollar = segs.some((s) => s.type === "text" && typeof s.text === "string" && s.text.includes("$"));
                if (hasDollar) {
                  if (Date.now() < this.pendingPasteUpgradeUntil) {
                    this.upgradePastedDollarsInActiveRecord();
                  } else {
                    this.dollarEditingLineGuid = ev.lineItemGuid;
                    requestAnimationFrame(() => {
                      if (this.unloaded) return;
                      this.captureCaretSnapshot();
                      this.checkAndConvertDollarTokens();
                    });
                  }
                } else {
                  if (this.dollarEditingLineGuid === ev.lineItemGuid) this.dollarEditingLineGuid = null;
                  this.scheduleCaretSnapshot(120);
                }
              }
            }
          }
          if (this.hasEquationsInView || hasEqSeg) {
            this.scheduleHydrate();
          }
        }),
        this.events.on("lineitem.deleted", (ev) => {
          if (ev.recordGuid !== this.activeRecordGuid) return;
          if (ev.lineItemGuid) {
            this.lineItemsByGuid.delete(ev.lineItemGuid);
            const idx = this.lineItemsList.findIndex((it) => it?.guid === ev.lineItemGuid);
            if (idx !== -1) this.lineItemsList.splice(idx, 1);
          }
          if (this.hasEquationsInView) {
            this.scheduleHydrate();
          }
        })
      );
    }
    async refreshRecordItems() {
      const record = this.ui.getActivePanel()?.getActiveRecord() || null;
      this.activeRecordGuid = record ? record.guid : null;
      this.lineItemsByGuid.clear();
      this.lineItemsList = [];
      if (!record) return;
      try {
        const items = await record.getLineItems();
        if (record.guid !== this.activeRecordGuid) return;
        this.lineItemsList = items || [];
        for (const it of this.lineItemsList) this.lineItemsByGuid.set(it.guid, it);
      } catch {
      }
    }
    async upgradeLegacyDollarsInActiveRecord() {
      if (this.isUpgradingDollars) return;
      this.isUpgradingDollars = true;
      let anyChanged = false;
      try {
        const isValid = /* @__PURE__ */ __name((ltx) => !this.katex || this.renderKaTeX(ltx).ok, "isValid");
        for (const item of [...this.lineItemsList]) {
          if (!item || !Array.isArray(item.segments)) continue;
          const hasDollar = item.segments.some((s) => s.type === "text" && typeof s.text === "string" && s.text.includes("$"));
          if (!hasDollar) continue;
          const { changed, segments } = convertDollarTokensInSegments(item.segments, null, true, isValid);
          if (!changed) continue;
          try {
            await item.setSegments(segments);
            item.segments = segments;
            anyChanged = true;
          } catch {
          }
        }
      } finally {
        this.isUpgradingDollars = false;
      }
      if (anyChanged) this.hydrateAll();
    }
    /**
     * Converte automaticamente texto Markdown colado com $...$, $$...$$ ou blocos multilinhas:
     * $$
     *   <latex>
     * $$
     */
    async upgradePastedDollarsInActiveRecord() {
      if (this.isUpgradingDollars || this.unloaded) return;
      this.isUpgradingDollars = true;
      try {
        await this.refreshRecordItems();
        const list = [...this.lineItemsList];
        const deletedGuids = /* @__PURE__ */ new Set();
        const isValid = /* @__PURE__ */ __name((ltx) => !this.katex || this.renderKaTeX(ltx).ok, "isValid");
        for (let i = 0; i < list.length; i++) {
          const startItem = list[i];
          if (!startItem || deletedGuids.has(startItem.guid)) continue;
          const startTxt = getLinePlainText(startItem.segments).trim();
          if (!startTxt.startsWith("$$")) continue;
          if (startTxt.length >= 4 && startTxt.endsWith("$$")) continue;
          let endIdx = -1;
          const bodyParts = [];
          const firstRemainder = startTxt.slice(2).trim();
          if (firstRemainder) bodyParts.push(firstRemainder);
          for (let j = i + 1; j < Math.min(list.length, i + 28); j++) {
            const cur = list[j];
            if (!cur || cur.parent_guid !== startItem.parent_guid) break;
            const curTxt = getLinePlainText(cur.segments).trim();
            if (curTxt === "$$") {
              endIdx = j;
              break;
            }
            if (curTxt.endsWith("$$")) {
              const rem = curTxt.slice(0, -2).trim();
              if (rem) bodyParts.push(rem);
              endIdx = j;
              break;
            }
            if (curTxt) bodyParts.push(curTxt);
          }
          if (endIdx !== -1 && bodyParts.length > 0) {
            const mergedLatex = bodyParts.join(" ");
            if (isValid(mergedLatex)) {
              try {
                const nextSegs = [makeEquationSegment(mergedLatex), { type: "text", text: " " }];
                await startItem.setSegments(nextSegs);
                startItem.segments = nextSegs;
                for (let k = endIdx; k > i; k--) {
                  const delItem = list[k];
                  if (!delItem) continue;
                  const children = await delItem.getChildren().catch(() => []);
                  if (!children || children.length === 0) {
                    await delItem.delete().catch(() => {
                    });
                    deletedGuids.add(delItem.guid);
                  }
                }
                i = endIdx;
              } catch {
              }
            }
          }
        }
        for (const item of list) {
          if (!item || deletedGuids.has(item.guid) || !Array.isArray(item.segments)) continue;
          const hasDollar = item.segments.some((s) => s.type === "text" && typeof s.text === "string" && s.text.includes("$"));
          if (!hasDollar) continue;
          const { changed, segments } = convertDollarTokensInSegments(item.segments, null, true, isValid);
          if (!changed) continue;
          try {
            await item.setSegments(segments);
            item.segments = segments;
          } catch {
          }
        }
      } finally {
        this.isUpgradingDollars = false;
      }
      this.hydrateAll();
      requestAnimationFrame(() => this.hydrateAll());
    }
    /**
     * Verifica se o cursor saiu do espaço delimitado por $...$ ou $$...$$ na linha em edição.
     * Só converte os tokens cujo intervalo [absStart, absEnd] NÃO contém mais o cursor (ou se mudou de linha).
     */
    async checkAndConvertDollarTokens(forceLineGuid = null, forceAll = false, placeAfterDir = null) {
      const targetGuid = forceLineGuid || this.dollarEditingLineGuid;
      if (!targetGuid || this.activeSession || this.isUpgradingDollars) return false;
      const item = await this.data.getLineItem(targetGuid) || this.lineItemsByGuid.get(targetGuid);
      if (!item || !Array.isArray(item.segments)) {
        if (this.dollarEditingLineGuid === targetGuid) this.dollarEditingLineGuid = null;
        return false;
      }
      const hasDollar = item.segments.some((s) => s.type === "text" && typeof s.text === "string" && s.text.includes("$"));
      if (!hasDollar) {
        if (this.dollarEditingLineGuid === targetGuid) this.dollarEditingLineGuid = null;
        return false;
      }
      let caretOffset = null;
      let sameLine = false;
      if (!forceAll) {
        const panelEl = this.ui.getActivePanel()?.getElement() || null;
        const caretEl = this.getVisibleCaret(panelEl);
        if (caretEl) {
          const lineEl = this.findLineUnderCaret(panelEl, caretEl);
          const caretGuid = this.extractGuid(lineEl);
          if (caretGuid === targetGuid) {
            sameLine = true;
            caretOffset = this.measureCaretOffsetInLine(lineEl, caretEl.getBoundingClientRect());
          }
        } else if (this.lastCaretSnapshot?.lineGuid === targetGuid) {
          sameLine = true;
          caretOffset = this.lastCaretSnapshot.offset;
        }
      }
      const shouldForce = forceAll || !sameLine;
      const isValid = /* @__PURE__ */ __name((ltx) => !this.katex || this.renderKaTeX(ltx).ok, "isValid");
      const res = convertDollarTokensInSegments(item.segments, caretOffset, shouldForce, isValid);
      if (!res.changed) return false;
      this.isUpgradingDollars = true;
      try {
        await item.setSegments(res.segments);
        item.segments = res.segments;
        this.lineItemsByGuid.set(item.guid, item);
        const stillHasDollar = res.segments.some((s) => s.type === "text" && typeof s.text === "string" && s.text.includes("$"));
        if (!stillHasDollar && this.dollarEditingLineGuid === targetGuid) {
          this.dollarEditingLineGuid = null;
        }
      } catch {
        return false;
      } finally {
        this.isUpgradingDollars = false;
      }
      this.hydrateAll();
      requestAnimationFrame(() => {
        this.hydrateAll();
        if (placeAfterDir && res.convertedEqIndex >= 0) {
          const panelEl = this.ui.getActivePanel()?.getElement() || document;
          const eqs = Array.from(panelEl.querySelectorAll(".teq-inline")).filter((el) => {
            const g = this.extractGuid(this.findLineElement(el));
            return g === targetGuid;
          });
          const newEq = eqs[res.convertedEqIndex];
          if (newEq) {
            this.popoverController.placeThymerCaretAround(
              /** @type {HTMLElement} */
              newEq,
              placeAfterDir === "right" ? "after" : "before"
            );
          }
        }
      });
      return true;
    }
    /** Coleta a lista ordenada de LaTeX das equações presentes na seleção atual (ou linha ativa) */
    collectActiveSelectionLatexList() {
      const out = [];
      try {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
          const range = sel.getRangeAt(0);
          const panelEl = this.ui.getActivePanel()?.getElement() || document.body;
          for (const el of panelEl.querySelectorAll(".teq-inline")) {
            if (range.intersectsNode(el)) {
              const ltx = (
                /** @type {HTMLElement} */
                el.dataset?.teqLatex || decodeEquationUrl(getEquationHref(el))
              );
              if (ltx && ltx !== EQ_NEW_TOKEN) out.push(ltx);
            }
          }
          if (out.length > 0) return out;
        }
      } catch {
      }
      const lineGuid = this.lastCaretSnapshot?.lineGuid || this.lastEditedLineGuid;
      if (lineGuid) {
        const item = this.lineItemsByGuid.get(lineGuid);
        if (item && Array.isArray(item.segments)) {
          for (const seg of item.segments) {
            if (isEquationSegment(seg)) {
              const ltx = decodeEquationUrl(seg.text.link);
              if (ltx && ltx !== EQ_NEW_TOKEN) out.push(ltx);
            }
          }
          if (out.length > 0) return out;
        }
      }
      for (const item of this.lineItemsList) {
        for (const seg of item.segments || []) {
          if (isEquationSegment(seg)) {
            const ltx = decodeEquationUrl(seg.text.link);
            if (ltx && ltx !== EQ_NEW_TOKEN) out.push(ltx);
          }
        }
      }
      return out;
    }
    /**
     * Mede exatamente em qual linha e em qual deslocamento de caractere está o caret do Thymer,
     * permitindo inserir a equação exatamente na posição do cursor (não depois dele).
     */
    measureCaretOffsetInLine(lineEl, caretRect) {
      if (!lineEl || !caretRect) return null;
      const caretX = caretRect.left;
      const cy = (caretRect.top + caretRect.bottom) / 2;
      let offset = 0;
      const range = document.createRange();
      const walk = /* @__PURE__ */ __name((node) => {
        if (node.nodeType === 1) {
          const el = (
            /** @type {HTMLElement} */
            node
          );
          if (el.classList?.contains("listview-caret-self")) return false;
          if (el.classList?.contains("teq-inline")) {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) {
              if (cy < r.top - 4) return true;
              if (cy >= r.top - 8 && cy <= r.bottom + 8 && caretX <= r.left + r.width / 2) {
                return true;
              }
            }
            offset += 1;
            return false;
          }
          for (const child of Array.from(el.childNodes)) {
            if (walk(child)) return true;
          }
          return false;
        }
        if (node.nodeType === 3) {
          const txt = node.nodeValue || "";
          const len = txt.length;
          if (len === 0) return false;
          if (len > 4) {
            range.selectNodeContents(node);
            const nr = range.getBoundingClientRect();
            if (nr.width > 0 || nr.height > 0) {
              if (cy < nr.top - 4) return true;
              if (cy > nr.bottom + 6) {
                offset += len;
                return false;
              }
              if (nr.height <= 36 && caretX > nr.right + 2) {
                offset += len;
                return false;
              }
            }
          }
          const isAtOrAfter = /* @__PURE__ */ __name((idx) => {
            range.setStart(node, idx);
            range.setEnd(node, idx + 1);
            const r = range.getBoundingClientRect();
            if (r.width === 0 && r.height === 0) return null;
            if (cy < r.top - 4) return true;
            if (cy <= r.bottom + 6 && caretX <= r.left + r.width * 0.5) return true;
            return false;
          }, "isAtOrAfter");
          let lo = 0;
          let hi = len;
          while (hi - lo > 8) {
            const mid = lo + hi >> 1;
            let probe = mid;
            let cmp = isAtOrAfter(probe);
            if (cmp === null) {
              let found = false;
              for (let step = 1; step <= 4 && !found; step++) {
                if (mid + step < hi) {
                  const c2 = isAtOrAfter(mid + step);
                  if (c2 !== null) {
                    probe = mid + step;
                    cmp = c2;
                    found = true;
                    break;
                  }
                }
                if (mid - step >= lo) {
                  const c2 = isAtOrAfter(mid - step);
                  if (c2 !== null) {
                    probe = mid - step;
                    cmp = c2;
                    found = true;
                    break;
                  }
                }
              }
              if (!found) break;
            }
            if (cmp) {
              hi = probe;
            } else {
              lo = probe + 1;
            }
          }
          offset += lo;
          for (let i = lo; i < len; i++) {
            const cmp = isAtOrAfter(i);
            if (cmp === true) return true;
            offset += 1;
          }
        }
        return false;
      }, "walk");
      walk(lineEl);
      return offset;
    }
    scheduleCaretSnapshot(delayMs = 120) {
      if (this.unloaded || this.activeSession) return;
      if (this.caretSnapshotTimer) clearTimeout(this.caretSnapshotTimer);
      this.caretSnapshotTimer = setTimeout(() => {
        this.caretSnapshotTimer = null;
        if (!this.unloaded && !this.activeSession) {
          this.captureCaretSnapshot();
        }
      }, delayMs);
    }
    captureCaretSnapshot() {
      if (this.activeSession) return;
      if (this.caretSnapshotTimer) {
        clearTimeout(this.caretSnapshotTimer);
        this.caretSnapshotTimer = null;
      }
      const panelEl = this.ui.getActivePanel()?.getElement() || null;
      const caretEl = this.getVisibleCaret(panelEl);
      if (!caretEl) return;
      this.attachCaretObserver(caretEl);
      if (this.hasEquationsInView) this.scheduleSyncCaretScale(caretEl);
      const cr = caretEl.getBoundingClientRect();
      const lineEl = this.findLineUnderCaret(panelEl, caretEl);
      const lineGuid = this.extractGuid(lineEl);
      if (!lineGuid) return;
      const offset = this.measureCaretOffsetInLine(lineEl, cr);
      this.lastCaretSnapshot = { lineGuid, offset };
    }
    async insertEquationOnActiveLine() {
      await this.ensureKaTeX();
      const panel = this.ui.getActivePanel();
      const record = panel?.getActiveRecord() || null;
      if (!record) return;
      if (this.lineItemsList.length === 0 || record.guid !== this.activeRecordGuid) {
        await this.refreshRecordItems();
      }
      const panelEl = panel?.getElement() || null;
      const caretEl = this.getVisibleCaret(panelEl);
      let targetGuid = null;
      let targetOffset = null;
      if (caretEl) {
        const lineEl = this.findLineUnderCaret(panelEl, caretEl);
        const g = this.extractGuid(lineEl);
        if (g) {
          targetGuid = g;
          targetOffset = this.measureCaretOffsetInLine(lineEl, caretEl.getBoundingClientRect());
        }
      }
      if (!targetGuid && this.lastCaretSnapshot?.lineGuid) {
        targetGuid = this.lastCaretSnapshot.lineGuid;
        targetOffset = this.lastCaretSnapshot.offset;
      }
      if (!targetGuid) {
        targetGuid = this.lastEditedLineGuid;
      }
      if (targetGuid) {
        const item = await this.data.getLineItem(targetGuid);
        if (item && item.getRecord()?.guid === record.guid) {
          const updated = insertEquationAtOffset(item.segments || [], targetOffset);
          await item.setSegments(updated);
          item.segments = updated;
          this.lineItemsByGuid.set(item.guid, item);
          this.scheduleHydrateBurst();
          return;
        }
      }
      const after = this.lineItemsList.length > 0 ? this.lineItemsList[this.lineItemsList.length - 1] : null;
      await record.createLineItem(
        null,
        after,
        "text",
        [makeEquationSegment(EQ_NEW_TOKEN), { type: "text", text: " " }],
        null
      );
      await this.refreshRecordItems();
      this.scheduleHydrateBurst();
    }
    scheduleHydrateBurst() {
      this.hydrateAll();
      this.scheduleHydrate();
      this.setTrackedTimeout(() => this.hydrateAll(), 60);
      this.setTrackedTimeout(() => this.hydrateAll(), 140);
    }
    // =========================================================================
    // 4. LISTENERS GLOBAIS EM WINDOW (CAPTURE) — ZERO SELEÇÃO EXTRA, ZERO DELAY
    // =========================================================================
    bindDomListeners() {
      const isOnEquationScrollbar = /* @__PURE__ */ __name((eq, e) => {
        if (!eq?.classList?.contains?.("teq-scroll") || typeof e.clientY !== "number") return false;
        const r = eq.getBoundingClientRect();
        return e.clientY >= r.bottom - 6 && e.clientY <= r.bottom + 2;
      }, "isOnEquationScrollbar");
      const hitEquation = /* @__PURE__ */ __name((e) => {
        const t = (
          /** @type {HTMLElement|null} */
          e.target
        );
        const direct = t?.closest?.(`${EQ_SELECTOR}, .teq-inline`);
        if (direct) return isOnEquationScrollbar(direct, e) ? null : (
          /** @type {HTMLElement} */
          direct
        );
        if (!this.hasEquationsInView) return null;
        if (t?.closest?.(".teq-popover, .teq-ac-container, .teq-modal-backdrop")) return null;
        const line = t?.closest?.(".line-div, .listitem, .line-item, .ed-line");
        if (line && !line.querySelector('.teq-inline, a[href^="https://thymer.eq/#"]')) return null;
        if (typeof e.clientX === "number" && typeof e.clientY === "number" && document.elementsFromPoint) {
          for (const node of document.elementsFromPoint(e.clientX, e.clientY)) {
            const eq = (
              /** @type {HTMLElement} */
              node?.closest?.(`${EQ_SELECTOR}, .teq-inline`)
            );
            if (eq) return isOnEquationScrollbar(eq, e) ? null : (
              /** @type {HTMLElement} */
              eq
            );
          }
        }
        return null;
      }, "hitEquation");
      this.setEqClickPending = (eq) => {
        const prev = this.eqClickPending;
        this.eqClickPending = eq || null;
        if (this.eqClickPending && !this.moveListenersAttached) {
          window.addEventListener("pointermove", this.onPointermove, true);
          window.addEventListener("mousemove", this.onMousemove, true);
          this.moveListenersAttached = true;
        } else if (!this.eqClickPending && this.moveListenersAttached && prev) {
          window.removeEventListener("pointermove", this.onPointermove, true);
          window.removeEventListener("mousemove", this.onMousemove, true);
          this.moveListenersAttached = false;
        }
      };
      const swallow = /* @__PURE__ */ __name((e) => {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }, "swallow");
      this.onKeydown = (e) => {
        if (this.unloaded || this.isSyntheticPlacement) return;
        this.popoverController?.bridge?.cancelPending?.();
        const target = (
          /** @type {HTMLElement|null} */
          e.target
        );
        if (target?.closest?.(".teq-popover, .teq-modal-backdrop")) return;
        const curActive = (
          /** @type {HTMLElement|null} */
          document.activeElement
        );
        if (curActive && curActive !== document.body && curActive !== document.documentElement && !curActive.closest?.(".teq-popover, .teq-modal-backdrop")) {
          this.lastThymerFocusEl = curActive;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p" && !this.activeSession) {
          this.captureCaretSnapshot();
          return;
        }
        if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !this.activeSession) {
          const dir = e.key === "ArrowLeft" ? "left" : "right";
          if (this.dollarEditingLineGuid) {
            const panelEl = this.ui.getActivePanel()?.getElement() || null;
            const caretEl = this.getVisibleCaret(panelEl);
            const lineEl = caretEl ? this.findLineUnderCaret(panelEl, caretEl) : null;
            const curGuid = this.extractGuid(lineEl);
            if (curGuid === this.dollarEditingLineGuid && caretEl) {
              const item = this.lineItemsByGuid.get(curGuid);
              const off = this.measureCaretOffsetInLine(lineEl, caretEl.getBoundingClientRect());
              const boundaryTok = item ? findBoundaryDollarToken(item.segments, off, dir) : null;
              if (boundaryTok && (!this.katex || this.renderKaTeX(boundaryTok.latex).ok)) {
                swallow(e);
                this.checkAndConvertDollarTokens(curGuid, true, dir);
                return;
              }
            }
          }
          const match = this.findAdjacentEquation(dir);
          if (match?.el) {
            swallow(e);
            this.openEquationByElement(match.el, match.entryMode);
            return;
          }
          this.lastClosedEq = null;
        }
        if (!this.activeSession) {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
            this.lastTypingAt = 0;
          } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey || e.key === "Backspace" || e.key === "Delete") {
            this.lastTypingAt = Date.now();
          }
          const prevDollarGuid = this.dollarEditingLineGuid;
          const forceLeave = e.key === "Enter" || e.key === "Escape";
          if (prevDollarGuid) {
            requestAnimationFrame(() => {
              if (this.unloaded) return;
              this.captureCaretSnapshot();
              this.checkAndConvertDollarTokens(prevDollarGuid, forceLeave);
            });
          } else {
            this.scheduleCaretSnapshot(120);
          }
        }
        if (this.lastClosedEq && e.key.length === 1) this.lastClosedEq = null;
      };
      const closePopoverOnOutsideEvent = /* @__PURE__ */ __name((ev, target) => {
        if (!this.activeSession || !target) return false;
        if (target.closest?.(".teq-popover, .teq-ac-container") || this.activeSession.widgetEl?.contains(target)) return false;
        this.activeSession.flushPreview?.();
        this.closePopover(this.activeSession.isValid !== false, "click", {
          x: ev.clientX,
          y: ev.clientY,
          target
        });
        return true;
      }, "closePopoverOnOutsideEvent");
      this.onPointerdown = (e) => {
        if (this.unloaded || this.isSyntheticPlacement) return;
        this.popoverController?.bridge?.cancelPending?.();
        const pe = (
          /** @type {PointerEvent} */
          e
        );
        if (pe.button !== 0) return;
        const eq = hitEquation(pe);
        if (eq) {
          swallow(pe);
          try {
            window.getSelection()?.removeAllRanges();
          } catch {
          }
          const active = (
            /** @type {HTMLElement|null} */
            document.activeElement
          );
          if (active && active !== document.body && active !== document.documentElement && active !== this.activeSession?.textareaEl && !active.closest?.(".teq-popover, .teq-modal-backdrop")) {
            this.lastThymerFocusEl = active;
          }
          this.setEqClickPending(eq);
          return;
        }
        const target = (
          /** @type {HTMLElement|null} */
          pe.target
        );
        closePopoverOnOutsideEvent(pe, target);
        if (this.dollarEditingLineGuid || target?.closest?.(".listview-items, .line-div, .listitem, .line-item, .ed-line, [contenteditable]")) {
          requestAnimationFrame(() => {
            if (this.unloaded) return;
            this.captureCaretSnapshot();
            if (this.dollarEditingLineGuid) this.checkAndConvertDollarTokens();
          });
        }
      };
      this.onMousedown = (e) => {
        if (this.unloaded || this.isSyntheticPlacement) return;
        if (this.eqClickPending || e.button === 0 && hitEquation(e)) {
          swallow(e);
          try {
            window.getSelection()?.removeAllRanges();
          } catch {
          }
          return;
        }
        const target = (
          /** @type {HTMLElement|null} */
          e.target
        );
        if (this.lastClosedEq && target && !target.closest?.(".teq-popover, .teq-ac-container")) {
          this.lastClosedEq = null;
        }
        closePopoverOnOutsideEvent(e, target);
      };
      const swallowMoveIfPending = /* @__PURE__ */ __name((e) => {
        if (this.unloaded || !this.eqClickPending) return;
        swallow(e);
        try {
          window.getSelection()?.removeAllRanges();
        } catch {
        }
      }, "swallowMoveIfPending");
      this.onPointermove = swallowMoveIfPending;
      this.onMousemove = swallowMoveIfPending;
      this.onPointerup = (e) => {
        if (this.unloaded || this.isSyntheticPlacement) return;
        const eq = this.eqClickPending;
        if (!eq) return;
        this.setEqClickPending(null);
        swallow(e);
        try {
          window.getSelection()?.removeAllRanges();
        } catch {
        }
        if (e.type === "pointercancel") return;
        if (this.activeSession?.widgetEl === eq) {
          this.activeSession.textareaEl?.focus({ preventScroll: true });
          return;
        }
        this.openEquationByElement(eq);
      };
      this.onMouseup = (e) => {
        if (this.unloaded || this.isSyntheticPlacement) return;
        if (this.eqClickPending || hitEquation(e)) {
          swallow(e);
          try {
            window.getSelection()?.removeAllRanges();
          } catch {
          }
        }
      };
      this.onClick = (e) => {
        if (this.unloaded || this.isSyntheticPlacement) return;
        if (hitEquation(e)) {
          swallow(e);
          try {
            window.getSelection()?.removeAllRanges();
          } catch {
          }
        }
      };
      this.onSelectstart = (e) => {
        if (this.unloaded) return;
        if (this.eqClickPending) {
          swallow(e);
          return;
        }
        const t = (
          /** @type {HTMLElement|null} */
          e.target
        );
        if (t?.closest?.(".teq-inline")) {
          e.preventDefault();
          e.stopPropagation();
        }
      };
      this.onMouseover = (e) => {
        if (this.unloaded || !this.hasEquationsInView) return;
        const t = (
          /** @type {HTMLElement|null} */
          e.target
        );
        if (t?.closest?.(".teq-inline")) {
          e.stopPropagation();
        }
      };
      this.onCopyCapture = (e) => {
        if (this.unloaded) return;
        const target = (
          /** @type {HTMLElement|null} */
          e.target
        );
        if (target?.closest?.(".teq-popover, .teq-modal-backdrop, input, textarea")) return;
        this.lastCopyHandledSetData = false;
        const cd = (
          /** @type {ClipboardEvent} */
          e.clipboardData
        );
        if (!cd || typeof cd.setData !== "function") return;
        const origSetData = cd.setData.bind(cd);
        let lastRawPlain = null;
        let htmlLatexList = [];
        const fallbackLatexList = this.collectActiveSelectionLatexList();
        cd.setData = (type, data) => {
          this.lastCopyHandledSetData = true;
          const t = String(type || "").toLowerCase();
          const val = typeof data === "string" ? data : String(data ?? "");
          if (t === "text/plain" || t === "text/markdown" || t === "text") {
            lastRawPlain = val;
            const list = htmlLatexList.length > 0 ? htmlLatexList : fallbackLatexList;
            return origSetData(type, replaceEqLinksInPlain(val, list));
          }
          if (t === "text/html") {
            const extracted = extractEqLatexFromHtml(val);
            if (extracted.length > 0) {
              htmlLatexList = extracted;
              if (lastRawPlain !== null && lastRawPlain.includes(EQ_ANCHOR_CHAR)) {
                origSetData("text/plain", replaceEqLinksInPlain(lastRawPlain, htmlLatexList));
              }
            }
            return origSetData(type, replaceEqLinksInHtml(val));
          }
          return origSetData(type, data);
        };
      };
      this.onCopyBubble = (e) => {
        if (this.unloaded || this.lastCopyHandledSetData) return;
        const target = (
          /** @type {HTMLElement|null} */
          e.target
        );
        if (target?.closest?.(".teq-popover, .teq-modal-backdrop, input, textarea")) return;
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
        const range = sel.getRangeAt(0);
        const frag = range.cloneContents();
        const eqNodes = frag.querySelectorAll('.teq-inline, [data-teq-href^="https://thymer.eq/#"], a[href^="https://thymer.eq/#"]');
        if (!eqNodes.length) return;
        eqNodes.forEach((node) => {
          const el = (
            /** @type {HTMLElement} */
            node
          );
          const ltx = el.dataset?.teqLatex || decodeEquationUrl(getEquationHref(el)) || "";
          el.replaceWith(document.createTextNode(formatEquationMarkdown(ltx)));
        });
        const mdText = frag.textContent || "";
        const cd = (
          /** @type {ClipboardEvent} */
          e.clipboardData
        );
        if (cd) {
          e.preventDefault();
          cd.setData("text/plain", mdText);
        }
      };
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function" && !this.origClipboardWriteText) {
        const origWrite = navigator.clipboard.writeText.bind(navigator.clipboard);
        this.origClipboardWriteText = navigator.clipboard.writeText;
        try {
          navigator.clipboard.writeText = (text) => {
            const active = (
              /** @type {HTMLElement|null} */
              document.activeElement
            );
            if (active?.closest?.(".teq-popover, .teq-modal-backdrop, input, textarea")) {
              return origWrite(text);
            }
            const str = typeof text === "string" ? text : String(text ?? "");
            if (str.includes("thymer.eq/#") || str.includes(EQ_ANCHOR_CHAR)) {
              const fallback = this.collectActiveSelectionLatexList();
              return origWrite(replaceEqLinksInPlain(str, fallback));
            }
            return origWrite(text);
          };
        } catch {
          this.origClipboardWriteText = null;
        }
      }
      this.onPaste = (e) => {
        if (this.unloaded) return;
        const target = (
          /** @type {HTMLElement|null} */
          e.target
        );
        if (target?.closest?.(".teq-popover, .teq-modal-backdrop, input, textarea")) return;
        const cd = (
          /** @type {ClipboardEvent} */
          e.clipboardData
        );
        const plain = cd?.getData("text/plain") || "";
        const html = cd?.getData("text/html") || "";
        if (!plain.includes("$") && !html.includes("$")) return;
        this.pendingPasteUpgradeUntil = Date.now() + 1200;
        this.setTrackedTimeout(() => this.upgradePastedDollarsInActiveRecord(), 45);
        this.setTrackedTimeout(() => this.upgradePastedDollarsInActiveRecord(), 150);
        this.setTrackedTimeout(() => this.upgradePastedDollarsInActiveRecord(), 340);
      };
      this.onWindowBlur = () => {
        this.setEqClickPending(null);
      };
      this.onReposition = (e) => {
        if (this.isInternalResize) return;
        if (e?.type === "scroll") {
          if (e.target?.classList?.contains?.("teq-inline")) {
            this.updateScrollFade(
              /** @type {HTMLElement} */
              e.target
            );
            return;
          }
          if (this.activeSession) this.positionPopover();
          return;
        }
        if (e?.type === "resize") {
          if (this.activeSession) this.positionPopover();
          if (!this.hasEquationsInView || this.resizeRafId !== null) return;
          this.resizeRafId = requestAnimationFrame(() => {
            this.resizeRafId = null;
            if (this.unloaded || !this.hasEquationsInView) return;
            document.querySelectorAll(".teq-inline").forEach((el) => {
              this.updateScrollFade(
                /** @type {HTMLElement} */
                el
              );
            });
          });
          return;
        }
        if (this.activeSession) this.positionPopover();
      };
      window.addEventListener("keydown", this.onKeydown, true);
      window.addEventListener("pointerdown", this.onPointerdown, true);
      window.addEventListener("pointerup", this.onPointerup, true);
      window.addEventListener("pointercancel", this.onPointerup, true);
      window.addEventListener("mousedown", this.onMousedown, true);
      window.addEventListener("mouseup", this.onMouseup, true);
      window.addEventListener("click", this.onClick, true);
      window.addEventListener("selectstart", this.onSelectstart, true);
      window.addEventListener("mouseover", this.onMouseover, { capture: true, passive: true });
      window.addEventListener("pointerover", this.onMouseover, { capture: true, passive: true });
      window.addEventListener("copy", this.onCopyCapture, true);
      window.addEventListener("cut", this.onCopyCapture, true);
      window.addEventListener("copy", this.onCopyBubble, false);
      window.addEventListener("cut", this.onCopyBubble, false);
      window.addEventListener("paste", this.onPaste, true);
      window.addEventListener("blur", this.onWindowBlur);
      window.addEventListener("scroll", this.onReposition, { capture: true, passive: true });
      window.addEventListener("resize", this.onReposition, { passive: true });
    }
    // =========================================================================
    // 5. HIDRATAÇÃO ATÔMICA (SEM HREF VISÍVEL, SEM TOOLTIP, COM COUNTERS)
    // =========================================================================
    scheduleHydrate() {
      if (this.unloaded || this.hydrateRafId !== null) return;
      this.hydrateRafId = requestAnimationFrame(() => {
        this.hydrateRafId = null;
        if (!this.unloaded) this.hydrateAll();
      });
    }
    scheduleSyncCaretScale(specificCaret = null) {
      if (this.unloaded) return;
      if (specificCaret) this.pendingCaretEl = specificCaret;
      if (this.caretScaleRafId !== null) return;
      this.caretScaleRafId = requestAnimationFrame(() => {
        this.caretScaleRafId = null;
        const target = this.pendingCaretEl;
        this.pendingCaretEl = null;
        if (!this.unloaded) this.syncCaretScale(target?.isConnected ? target : null);
      });
    }
    scheduleScrollFade(el) {
      if (this.unloaded || !el) return;
      this.pendingScrollFadeEls.add(el);
      if (this.scrollFadeRafId !== null) return;
      this.scrollFadeRafId = requestAnimationFrame(() => {
        this.scrollFadeRafId = null;
        if (this.unloaded) {
          this.pendingScrollFadeEls.clear();
          return;
        }
        const batch = Array.from(this.pendingScrollFadeEls);
        this.pendingScrollFadeEls.clear();
        for (const node of batch) {
          if (node?.isConnected) this.updateScrollFade(node);
        }
      });
    }
    setTrackedTimeout(fn, ms) {
      if (this.unloaded) return null;
      const id = setTimeout(() => {
        this.pendingTimers?.delete(id);
        if (!this.unloaded) fn();
      }, ms);
      this.pendingTimers?.add(id);
      return id;
    }
    clearTallCaret(keepEl = null) {
      if (this.tallCaretEl && this.tallCaretEl !== keepEl) {
        this.tallCaretEl.classList.remove("teq-caret-tall");
        this.tallCaretEl = null;
      }
    }
    attachCaretObserver(caretEl) {
      if (!caretEl || caretEl.classList?.contains("teq-caret") || this.caretObservers.has(caretEl)) return;
      for (const [el, obs2] of this.caretObservers.entries()) {
        if (!el.isConnected) {
          try {
            obs2.disconnect();
          } catch {
          }
          this.caretObservers.delete(el);
        }
      }
      const obs = new MutationObserver(() => {
        if (!this.unloaded && this.hasEquationsInView) this.scheduleSyncCaretScale(caretEl);
      });
      obs.observe(caretEl, { attributes: true, attributeFilter: ["data-x", "data-y", "style"] });
      this.caretObservers.set(caretEl, obs);
      if (this.hasEquationsInView) this.scheduleSyncCaretScale(caretEl);
    }
    /**
     * Mede a altura e o `top` reais de um caractere de texto normal na linha (fora de `.teq-inline`),
     * na mesma faixa vertical `refY` quando disponível, para nunca deixar o cursor encolher ou desalinhar.
     */
    measureLineTextBaseline(lineEl, refY = null) {
      if (!lineEl?.isConnected) return null;
      const textHost = (
        /** @type {HTMLElement|null} */
        lineEl.querySelector(".lineitem-text") || lineEl
      );
      const fs = parseFloat(window.getComputedStyle(textHost).fontSize) || 16;
      const fallbackH = Math.round(fs * 1.2 * 10) / 10;
      const walker = document.createTreeWalker(lineEl, NodeFilter.SHOW_TEXT, {
        acceptNode: /* @__PURE__ */ __name((n) => {
          if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          const p = n.parentElement;
          if (!p || p.closest(".teq-inline, .listview-caret-self")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }, "acceptNode")
      });
      const range = document.createRange();
      let best = null;
      let bestDist = Infinity;
      let tn;
      while (tn = walker.nextNode()) {
        const txt = tn.nodeValue || "";
        if (refY !== null && txt.length > 4) {
          range.selectNodeContents(tn);
          const nr = range.getBoundingClientRect();
          if (nr.height > 0) {
            if (refY < nr.top - 28 || refY > nr.bottom + 28) continue;
            if (nr.height <= fs * 2) {
              for (let i = 0; i < txt.length; i++) {
                if (txt[i] === " " || txt[i] === "\n" || txt[i] === "\u200B") continue;
                range.setStart(tn, i);
                range.setEnd(tn, i + 1);
                const tr = range.getBoundingClientRect();
                if (tr.width <= 0 || tr.height <= 4) continue;
                const dist = Math.abs((tr.top + tr.bottom) / 2 - refY);
                if (dist < bestDist) {
                  bestDist = dist;
                  best = tr;
                  if (dist <= 6) return { top: tr.top, height: tr.height, fallbackH };
                }
                break;
              }
              continue;
            }
          }
        }
        for (let i = 0; i < txt.length; i++) {
          if (txt[i] === " " || txt[i] === "\n" || txt[i] === "\u200B") continue;
          range.setStart(tn, i);
          range.setEnd(tn, i + 1);
          const tr = range.getBoundingClientRect();
          if (tr.width <= 0 || tr.height <= 4) continue;
          if (refY === null) {
            return { top: tr.top, height: tr.height, fallbackH };
          }
          const dist = Math.abs((tr.top + tr.bottom) / 2 - refY);
          if (dist < bestDist) {
            bestDist = dist;
            best = tr;
            if (dist <= 6) return { top: tr.top, height: tr.height, fallbackH };
          }
        }
      }
      if (best && (refY === null || bestDist <= 28)) {
        return { top: best.top, height: best.height, fallbackH };
      }
      return { top: null, height: fallbackH, fallbackH };
    }
    /**
     * Ajusta suavemente a altura e o alinhamento vertical do cursor nativo do Thymer:
     * - Em blocos LaTeX altos (\displaystyle, frações grandes, matrizes): expande suavemente igual aos títulos.
     * - Em equações inline normais ou texto ao redor: garante que o cursor NUNCA encolha nem desalinhe
     *   (ex: quando o range nativo do Thymer toca sub-elementos KaTeX menores ou deslocados).
     */
    syncCaretScale(specificCaret = null) {
      if (this.unloaded || !this.caretStyleEl) return;
      if (this.activeSession || !this.hasEquationsInView) {
        this.clearTallCaret();
        if (specificCaret?.classList?.contains("teq-caret-tall")) {
          specificCaret.classList.remove("teq-caret-tall");
        }
        return;
      }
      const panelEl = this.ui.getActivePanel()?.getElement() || null;
      const caret = specificCaret || this.getVisibleCaret(panelEl);
      if (!caret || !caret.isConnected) return;
      const cr = caret.getBoundingClientRect();
      if (cr.width === 0 && cr.height === 0) return;
      const isTyping = Date.now() - this.lastTypingAt < 180;
      if (isTyping) {
        if (this.caretResyncTimer) clearTimeout(this.caretResyncTimer);
        this.caretResyncTimer = setTimeout(() => {
          this.caretResyncTimer = null;
          if (!this.unloaded && !this.activeSession && this.hasEquationsInView) this.syncCaretScale();
        }, 190);
      }
      const cs = window.getComputedStyle(caret);
      const currentMarginTop = parseFloat(cs.marginTop) || 0;
      const styleTop = parseFloat(caret.style.top);
      const styleLeft = parseFloat(caret.style.left);
      let nativeTop = cr.top - currentMarginTop;
      let caretLeft = cr.left;
      let destTop = styleTop;
      let destLeft = styleLeft;
      if ((Number.isNaN(destTop) || Number.isNaN(destLeft)) && caret.style.transform) {
        const tm = caret.style.transform.match(/translate(?:3d)?\(\s*(-?[\d.]+)px\s*,\s*(-?[\d.]+)px/);
        if (tm) {
          if (Number.isNaN(destLeft)) destLeft = parseFloat(tm[1]);
          if (Number.isNaN(destTop)) destTop = parseFloat(tm[2]);
        }
      }
      if (caret.offsetParent && (!Number.isNaN(destTop) || !Number.isNaN(destLeft))) {
        const op = (
          /** @type {HTMLElement} */
          caret.offsetParent
        );
        const opRect = op.getBoundingClientRect();
        const opCs = window.getComputedStyle(op);
        const bt = parseFloat(opCs.borderTopWidth) || 0;
        const bl = parseFloat(opCs.borderLeftWidth) || 0;
        if (!Number.isNaN(destTop)) nativeTop = opRect.top + bt - op.scrollTop + destTop;
        if (!Number.isNaN(destLeft)) caretLeft = opRect.left + bl - op.scrollLeft + destLeft;
      }
      const inlineH = parseFloat(caret.style.height);
      const provisionalH = inlineH > 0 ? inlineH : this.baseCaretHeight || 19.2;
      const nativeCy = nativeTop + provisionalH / 2;
      const lineEl = this.findLineAtPoint(panelEl, caretLeft, nativeCy);
      const eqScope = lineEl || panelEl || document;
      const eqs = eqScope.querySelectorAll(`${EQ_SELECTOR}, .teq-inline`);
      if (lineEl && eqs.length === 0) {
        if (inlineH >= 12 && inlineH <= 36) {
          this.baseCaretHeight = inlineH;
        } else if (!caret.classList.contains("teq-caret-tall") && cr.height >= 12 && cr.height <= 36) {
          this.baseCaretHeight = cr.height;
        }
        if (caret.classList.contains("teq-caret-tall")) {
          caret.classList.remove("teq-caret-tall");
        }
        return;
      }
      const lineMetrics = lineEl ? this.measureLineTextBaseline(lineEl, nativeCy) : null;
      const expectedTextH = lineMetrics?.height || this.baseCaretHeight || 19.2;
      if (inlineH >= expectedTextH - 1.5 && inlineH <= 36) {
        this.baseCaretHeight = inlineH;
      } else if (!caret.classList.contains("teq-caret-tall") && cr.height >= expectedTextH - 1.5 && cr.height <= 36) {
        this.baseCaretHeight = cr.height;
      }
      const nativeH = inlineH > 0 ? inlineH : expectedTextH;
      let matchedRuleRect = null;
      let onAnyEquation = false;
      for (const w of eqs) {
        const el = (
          /** @type {HTMLElement} */
          w
        );
        const r = el.getBoundingClientRect();
        if (r.width <= 0.5 || r.height <= 0.5) continue;
        if (nativeCy < r.top - 10 || nativeCy > r.bottom + 10) continue;
        const onBlock = caretLeft >= r.left - 1.5 && caretLeft <= r.right - 1.5;
        if (!onBlock) continue;
        onAnyEquation = true;
        if (r.height > expectedTextH + 3.5) {
          if (!isTyping) {
            matchedRuleRect = { top: r.top, height: r.height };
          }
        } else {
          const sib = this.getSiblingTextRect(el);
          const targetH = sib ? sib.height : expectedTextH;
          const targetTop = sib ? sib.top : r.top + (r.height - targetH) / 2;
          if (Math.abs(nativeH - targetH) > 1.5 || Math.abs(nativeTop - targetTop) > 1.5) {
            matchedRuleRect = { top: targetTop, height: targetH };
          }
        }
        break;
      }
      if (!onAnyEquation && eqs.length > 0 && lineMetrics) {
        const shrunk = inlineH > 0 && inlineH < expectedTextH - 2;
        const misaligned = lineMetrics.top !== null && Math.abs(nativeTop - lineMetrics.top) > 3.5;
        if (shrunk || misaligned) {
          matchedRuleRect = {
            top: lineMetrics.top !== null ? lineMetrics.top : nativeTop,
            height: expectedTextH
          };
        }
      }
      this.clearTallCaret(matchedRuleRect ? caret : null);
      if (matchedRuleRect) {
        const targetH = Math.round(matchedRuleRect.height * 10) / 10;
        const targetDy = Math.round((matchedRuleRect.top - nativeTop) * 10) / 10;
        const rule = `div.listview-caret-self.teq-caret-tall{height:${targetH}px!important;margin-top:${targetDy}px!important;}`;
        if (this.caretStyleEl.textContent !== rule) {
          this.caretStyleEl.textContent = rule;
        }
        if (!caret.classList.contains("teq-caret-tall")) {
          caret.classList.add("teq-caret-tall");
        }
        this.tallCaretEl = caret;
      }
    }
    /** Encontra a `.line-div` / `.listitem` que contém o ponto `(px, py)` no painel */
    findLineAtPoint(panelEl, px, py) {
      const root = panelEl || document;
      if (document.elementsFromPoint) {
        for (const node of document.elementsFromPoint(px, py)) {
          const el = (
            /** @type {HTMLElement} */
            node
          );
          if (el.closest?.(".teq-popover, .teq-ac-container, .listview-caret-self")) continue;
          const line = el.closest?.(".line-div, .listitem, .line-item, .ed-line");
          if (line && root.contains(line)) return (
            /** @type {HTMLElement} */
            line
          );
        }
      }
      for (const el of root.querySelectorAll(".line-div, .listitem, .line-item, .ed-line")) {
        const r = el.getBoundingClientRect();
        if (r.height > 0 && py >= r.top - 2 && py <= r.bottom + 2) {
          return (
            /** @type {HTMLElement} */
            el
          );
        }
      }
      return null;
    }
    startObserver() {
      if (this.domObserver) this.domObserver.disconnect();
      document.querySelectorAll(".listview-caret-self").forEach((c) => this.attachCaretObserver(c));
      this.domObserver = new MutationObserver((mutations) => {
        if (this.unloaded || this.isHydrating) return;
        let relevant = false;
        for (const m of mutations) {
          const t = (
            /** @type {HTMLElement|null} */
            m.target
          );
          const tEl = t?.nodeType === 1 ? t : t?.parentElement;
          if (tEl && tEl.closest?.(".teq-popover, .teq-ac-container, .teq-modal-backdrop, .listview-caret-self, #teq-dim-cache, #teq-caret-scale")) {
            continue;
          }
          if (m.type === "characterData") {
            if (this.hasEquationsInView) relevant = true;
            continue;
          }
          for (const node of m.addedNodes) {
            if (node.nodeType !== 1) continue;
            const el = (
              /** @type {HTMLElement} */
              node
            );
            if (el.classList?.contains("listview-caret-self")) {
              this.attachCaretObserver(el);
              continue;
            }
            if (el.childElementCount > 0 && !el.classList?.contains("teq-inline") && el.querySelectorAll) {
              el.querySelectorAll(".listview-caret-self").forEach((c) => this.attachCaretObserver(c));
            }
            relevant = true;
          }
          if (!relevant && m.removedNodes.length > 0 && this.hasEquationsInView) {
            relevant = true;
          }
        }
        if (!relevant) return;
        this.hydrateAll();
        this.scheduleHydrate();
        if (this.hasEquationsInView) this.scheduleSyncCaretScale();
      });
      this.domObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
    /**
     * Mede o retângulo do caractere de texto irmão que está ESTRITAMENTE na mesma linha visual
     * do bloco LaTeX (nunca pegando texto de uma linha visual acima/abaixo em parágrafos quebrados).
     */
    getSiblingTextRect(widgetEl) {
      const lineEl = this.findLineElement(widgetEl);
      if (!lineEl) return null;
      const wr = widgetEl.getBoundingClientRect();
      if (wr.width === 0 && wr.height === 0) return null;
      const walker = document.createTreeWalker(lineEl, NodeFilter.SHOW_TEXT, {
        acceptNode: /* @__PURE__ */ __name((n) => {
          if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          const p = n.parentElement;
          if (!p || p.closest(".teq-inline, .listview-caret-self")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }, "acceptNode")
      });
      const range = document.createRange();
      let best = null;
      let bestDist = Infinity;
      let tn;
      const checkChar = /* @__PURE__ */ __name((node, idx) => {
        range.setStart(node, idx);
        range.setEnd(node, idx + 1);
        const tr = range.getBoundingClientRect();
        if (tr.width <= 0 || tr.height <= 0) return false;
        const tcy = (tr.top + tr.bottom) / 2;
        if (tcy >= wr.top + 1 && tcy <= wr.bottom - 1) {
          const dist = Math.min(Math.abs(tr.right - wr.left), Math.abs(tr.left - wr.right));
          if (dist < bestDist) {
            bestDist = dist;
            best = tr;
            if (dist < 16) return true;
          }
        }
        return false;
      }, "checkChar");
      while (tn = walker.nextNode()) {
        const txt = tn.nodeValue || "";
        range.selectNodeContents(tn);
        const nr = range.getBoundingClientRect();
        if (nr.bottom < wr.top + 1 || nr.top > wr.bottom - 1) continue;
        if (nr.right <= wr.left + 8) {
          for (let i = txt.length - 1; i >= 0; i--) {
            if (txt[i] !== " " && txt[i] !== "\n") {
              if (checkChar(tn, i)) return best;
              break;
            }
          }
        } else if (nr.left >= wr.right - 8) {
          for (let i = 0; i < txt.length; i++) {
            if (txt[i] !== " " && txt[i] !== "\n") {
              if (checkChar(tn, i)) return best;
              break;
            }
          }
        }
        for (let i = 0; i < txt.length; i++) {
          if (txt[i] === " " || txt[i] === "\n") continue;
          if (checkChar(tn, i)) return best;
        }
      }
      return best;
    }
    getLineTextMidY(widgetEl) {
      const tr = this.getSiblingTextRect(widgetEl);
      if (tr) return (tr.top + tr.bottom) / 2;
      const wr = widgetEl.getBoundingClientRect();
      return wr.top + wr.height / 2;
    }
    /**
     * Solicita ao Thymer o recálculo imediato da posição (left, top) do caret quando uma equação
     * muda de geometria na linha ativa (ex: transição modo bloco \displaystyle ↔ modo inline ao digitar).
     */
    requestThymerCaretRelayout() {
      if (this.unloaded || this.activeSession || this.relayoutRafId !== null) return;
      this.relayoutRafId = requestAnimationFrame(() => {
        this.relayoutRafId = null;
        if (this.unloaded || this.activeSession) return;
        this.isInternalResize = true;
        try {
          window.dispatchEvent(new Event("resize"));
          document.dispatchEvent(new Event("selectionchange"));
        } catch {
        } finally {
          this.isInternalResize = false;
        }
        this.syncCaretScale();
      });
    }
    recordEquationDimensions(el, href, deferRebuild = false) {
      if (!el?.isConnected || !href || href.endsWith(EQ_NEW_TOKEN) || !this.dimStyleEl) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      const isScroll = el.classList.contains("teq-scroll");
      let vAlign = 0;
      if (!isScroll) {
        const strut = (
          /** @type {HTMLElement|null} */
          el.querySelector(".katex .strut")
        );
        const strutVaEm = strut?.style?.verticalAlign ? parseFloat(strut.style.verticalAlign) : NaN;
        if (!Number.isNaN(strutVaEm) && strutVaEm <= 0) {
          const fontSize = parseFloat(window.getComputedStyle(el).fontSize) || 15;
          vAlign = strutVaEm * fontSize;
        } else {
          const tr = this.getSiblingTextRect(el);
          if (tr) vAlign = -Math.max(0, r.bottom - (tr.bottom - 3));
        }
      }
      const prev = this.dimCache.get(href);
      if (prev && prev.scroll === isScroll && Math.abs(prev.w - r.width) < 0.6 && Math.abs(prev.h - r.height) < 0.6 && Math.abs(prev.va - vAlign) < 0.8) {
        return false;
      }
      if (!this.dimCache.has(href) && this.dimCache.size >= DIM_CACHE_MAX) {
        const oldestKey = this.dimCache.keys().next().value;
        if (oldestKey !== void 0) this.dimCache.delete(oldestKey);
      }
      this.dimCache.set(href, { w: r.width, h: r.height, va: vAlign, scroll: isScroll });
      if (!deferRebuild) this.rebuildDimCacheCSS();
      return true;
    }
    rebuildDimCacheCSS() {
      if (!this.dimStyleEl) return;
      let css = "";
      for (const [href, d] of this.dimCache.entries()) {
        const escHref = href.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
        const vaRule = d.scroll ? "middle" : `${d.va.toFixed(1)}px`;
        css += `a[href="${escHref}"]:not([data-teq-rendered="1"]){display:inline-block!important;box-sizing:border-box!important;width:${d.w.toFixed(1)}px!important;height:${d.h.toFixed(1)}px!important;vertical-align:${vaRule}!important;color:transparent!important;background:transparent!important;overflow:hidden!important;}
`;
      }
      this.dimStyleEl.textContent = css;
    }
    hydrateAll() {
      if (this.unloaded || !this.katex || this.isHydrating) return;
      this.isHydrating = true;
      try {
        const roots = /* @__PURE__ */ new Set();
        const panels = [...this.ui.getPanels() || []];
        const active = this.ui.getActivePanel();
        if (active && !panels.includes(active)) panels.push(active);
        for (const p of panels) {
          if (!p?.getActiveRecord()) continue;
          const el = p.getElement();
          if (el) roots.add(el);
        }
        if (roots.size === 0) {
          document.querySelectorAll(".panel").forEach((el) => roots.add(el));
        }
        let totalLinks = 0;
        for (const root of roots) {
          totalLinks += this.hydrateEquationLinks(
            /** @type {HTMLElement} */
            root
          );
        }
        this.hasEquationsInView = totalLinks > 0;
      } finally {
        try {
          this.domObserver?.takeRecords();
        } catch {
        }
        this.isHydrating = false;
      }
    }
    /**
     * Retorna true quando o bloco LaTeX está sozinho na linha (sem nenhum texto visível ou outro bloco
     * além de espaços em branco) → ativa o modo bloco com \displaystyle por padrão.
     */
    isStandaloneEquationOnLine(el, lineEl = null) {
      const line = lineEl || this.findLineElement(el);
      if (!line) return false;
      const eqsInLine = line.querySelectorAll(`${EQ_SELECTOR}, .teq-inline`);
      if (eqsInLine.length > 1) return false;
      const otherInline = line.querySelector('a:not(.teq-inline), img, [data-type="mention"], [data-type="ref"], [data-type="datetime"], [data-type="hashtag"]');
      if (otherInline && !el.contains(otherInline)) return false;
      const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT, {
        acceptNode: /* @__PURE__ */ __name((n) => {
          const p = n.parentElement;
          if (!p || p.closest(".teq-inline, .listview-caret-self")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }, "acceptNode")
      });
      let tn;
      while (tn = walker.nextNode()) {
        if ((tn.nodeValue || "").trim().length > 0) return false;
      }
      return true;
    }
    hydrateEquationLinks(container) {
      const links = Array.from(container.querySelectorAll(EQ_SELECTOR));
      if (links.length === 0 && this.lineItemsList.some((it) => (it.segments || []).some(isEquationSegment))) {
        const eqItems = this.lineItemsList.filter((it) => (it.segments || []).some(isEquationSegment));
        for (const node of container.querySelectorAll('a, [class*="link"], [data-type="linkobj"]')) {
          const el = (
            /** @type {HTMLElement} */
            node
          );
          if (el.classList.contains("teq-inline")) {
            links.push(el);
            continue;
          }
          if ((el.textContent || "").trim() !== EQ_ANCHOR_CHAR) continue;
          const lineEl = this.findLineElement(el);
          const guid = this.extractGuid(lineEl);
          const item = guid && this.lineItemsByGuid.get(guid) || eqItems[0];
          const eqSegs = (item?.segments || []).filter(isEquationSegment);
          if (!eqSegs.length) continue;
          const existingInLine = lineEl ? lineEl.querySelectorAll(".teq-inline").length : 0;
          const seg = eqSegs[existingInLine] || eqSegs[0];
          if (seg?.text?.link) {
            el.dataset.teqHref = seg.text.link;
            links.push(el);
          }
        }
      }
      if (links.length === 0) return 0;
      const hasCounters = Object.keys(this.compiled.counterDefaults).length > 0 || links.some((el) => /\\(?:ref)?stepcounter|\\setcounter|\\addtocounter/.test(decodeEquationUrl(getEquationHref(el)) || ""));
      const counterState = hasCounters ? { ...this.compiled.counterDefaults } : null;
      const lineCounter = /* @__PURE__ */ new Map();
      let autoOpen = null;
      let layoutDeltaDetected = false;
      let fullWidthCandidate = null;
      const toRender = [];
      const pendingMeasures = [];
      for (const node of links) {
        const el = (
          /** @type {HTMLElement} */
          node
        );
        const href = getEquationHref(el);
        const decoded = decodeEquationUrl(href);
        if (decoded === null) continue;
        const lineEl = this.findLineElement(el);
        const occ = lineEl ? lineCounter.get(lineEl) || 0 : 0;
        if (lineEl) lineCounter.set(lineEl, occ + 1);
        const isNew = decoded === EQ_NEW_TOKEN;
        const latex = isNew ? "" : decoded;
        const isBlock = this.isStandaloneEquationOnLine(el, lineEl);
        const displayFlag = isBlock ? "1" : "0";
        const occStr = String(occ);
        if (el.dataset.teqHref !== href) el.dataset.teqHref = href;
        if (el.hasAttribute("href")) el.removeAttribute("href");
        if (el.hasAttribute("title")) el.removeAttribute("title");
        if (el.hasAttribute("data-tooltip")) el.removeAttribute("data-tooltip");
        if (!el.classList.contains("teq-inline")) el.classList.add("teq-inline");
        if (el.dataset.teqIndex !== occStr) el.dataset.teqIndex = occStr;
        if (this.activeSession && !this.activeSession.widgetEl?.isConnected && (isNew && this.activeSession.initialLatex === EQ_NEW_TOKEN || !isNew && this.activeSession.occIndex === occ && this.activeSession.initialLatex === latex)) {
          const sess = this.activeSession;
          const elGuid = this.extractGuid(lineEl);
          const sameLine = sess.lineEl && lineEl === sess.lineEl || sess.lineGuid && elGuid && elGuid === sess.lineGuid || !sess.lineGuid && sess.anchorRect && Math.abs(el.getBoundingClientRect().top - sess.anchorRect.top) <= 24;
          if (sameLine) {
            sess.widgetEl = el;
            sess.lineEl = lineEl;
            if (elGuid) sess.lineGuid = elGuid;
            el.dataset.teqLatex = latex;
            el.dataset.teqDisplay = displayFlag;
            el.dataset.teqRendered = "1";
            this.updateWidgetVisual(el, sess.textareaEl?.value || latex, true, counterState, isBlock);
            continue;
          }
        }
        if (this.activeSession && this.activeSession.widgetEl === el) continue;
        const precomputedProcessed = hasCounters && !isNew && latex ? this.compiled.preprocess(latex.trim(), counterState) : null;
        if (el.dataset.teqRendered === "1" && el.dataset.teqLatex === latex && el.dataset.teqDisplay === displayFlag && (!hasCounters || el.dataset.teqProcessed === (precomputedProcessed ?? "")) && el.firstElementChild && el.querySelector(".katex, .teq-icon")) {
          continue;
        }
        toRender.push({
          el,
          href,
          latex,
          isNew,
          isBlock,
          displayFlag,
          occ,
          lineEl,
          precomputedProcessed,
          beforeW: 0,
          beforeH: 0
        });
      }
      for (const item of toRender) {
        if (!item.isNew && item.latex) {
          const beforeBox = item.el.getBoundingClientRect();
          item.beforeW = beforeBox.width;
          item.beforeH = beforeBox.height;
        }
      }
      for (const item of toRender) {
        const { el, href, latex, isNew, isBlock, displayFlag, occ, lineEl, precomputedProcessed } = item;
        el.dataset.teqLatex = latex;
        el.dataset.teqDisplay = displayFlag;
        if (precomputedProcessed !== null) el.dataset.teqProcessed = precomputedProcessed;
        el.dataset.teqRendered = "1";
        this.updateWidgetVisual(el, latex, isNew, counterState, isBlock, true, precomputedProcessed);
        if (!isNew && latex) {
          pendingMeasures.push({
            el,
            href,
            lineEl,
            isBlock,
            beforeW: item.beforeW,
            beforeH: item.beforeH
          });
        }
        if (isNew && !this.activeSession) {
          autoOpen = { widgetEl: el, occ, lineEl };
        }
      }
      if (pendingMeasures.length > 0) {
        const scrollStates = pendingMeasures.map((m) => {
          const el = m.el;
          const overflows = el.scrollWidth > el.clientWidth + 2;
          const canLeft = overflows && el.scrollLeft > 2;
          const canRight = overflows && el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
          const afterBox = el.getBoundingClientRect();
          return { m, overflows, canLeft, canRight, afterBox };
        });
        for (const s of scrollStates) {
          const el = s.m.el;
          el.classList.toggle("teq-scroll", s.overflows);
          el.classList.toggle("teq-fade-left", s.canLeft);
          el.classList.toggle("teq-fade-right", s.canRight);
          this.scheduleScrollFade(el);
        }
        let dimCacheChanged = false;
        for (const s of scrollStates) {
          const { m, afterBox } = s;
          if (this.recordEquationDimensions(m.el, m.href, true)) {
            dimCacheChanged = true;
          }
          if (Math.abs(afterBox.width - m.beforeW) > 1.5 || Math.abs(afterBox.height - m.beforeH) > 1.5) {
            layoutDeltaDetected = true;
          }
          if (!m.isBlock && !fullWidthCandidate && this.isEquationFullLineWidth(m.el, m.lineEl)) {
            fullWidthCandidate = m.el;
          }
        }
        if (dimCacheChanged) {
          this.rebuildDimCacheCSS();
        }
      }
      if (layoutDeltaDetected && !this.activeSession && !autoOpen) {
        this.requestThymerCaretRelayout();
      }
      if (fullWidthCandidate && !this.activeSession && !autoOpen && !this.isSplittingLine) {
        const cand = fullWidthCandidate;
        this.setTrackedTimeout(() => {
          if (!this.activeSession && !this.isSplittingLine && !this.unloaded && cand.isConnected) {
            this.checkAndPromoteFullWidthOnLine(cand);
          }
        }, 30);
      }
      if (autoOpen) {
        this.openPopover({
          widgetEl: autoOpen.widgetEl,
          latex: "",
          isNew: true,
          occIndex: autoOpen.occ,
          lineEl: autoOpen.lineEl
        });
      }
      return links.length;
    }
    /** Verifica se a equação já ocupa praticamente toda a largura disponível da linha (100% ou em overflow) */
    isEquationFullLineWidth(el, lineEl = null) {
      if (!el?.isConnected) return false;
      if (el.classList.contains("teq-scroll") || el.scrollWidth > el.clientWidth + 2) return true;
      const r = el.getBoundingClientRect();
      if (r.width <= 40) return false;
      let blockParent = el.parentElement;
      while (blockParent && blockParent !== document.body) {
        const cs = window.getComputedStyle(blockParent);
        if (cs.display !== "inline" && blockParent.clientWidth > 80) {
          const pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
          const availW = blockParent.clientWidth - pad;
          if (availW > 80) return r.width >= availW - 10;
          break;
        }
        blockParent = blockParent.parentElement;
      }
      const fallbackW = lineEl?.clientWidth || 0;
      return fallbackW > 80 && r.width >= fallbackW - 10;
    }
    /** Encontra o elemento DOM de uma linha pelo seu `guid` dentro do painel ativo */
    findLineElementByGuid(guid, panelEl = null) {
      if (!guid) return null;
      const root = panelEl || this.ui.getActivePanel()?.getElement() || document;
      const direct = root.querySelector(`[data-guid="${guid}"], [data-item-guid="${guid}"], [data-line-guid="${guid}"]`);
      if (direct) return (
        /** @type {HTMLElement} */
        direct
      );
      for (const el of root.querySelectorAll(".line-div, .listitem, .line-item, .ed-line")) {
        if (this.extractGuid(el) === guid) return (
          /** @type {HTMLElement} */
          el
        );
      }
      return null;
    }
    /** Posiciona o cursor no final do texto de uma linha (usado após quebrar automaticamente uma linha cheia) */
    placeCaretAtEndOfLineGuid(guid) {
      const panelEl = this.ui.getActivePanel()?.getElement() || null;
      const lineEl = this.findLineElementByGuid(guid, panelEl);
      if (!lineEl?.isConnected) return false;
      const walker = document.createTreeWalker(lineEl, NodeFilter.SHOW_TEXT, {
        acceptNode: /* @__PURE__ */ __name((n) => {
          if (!n.nodeValue || n.nodeValue.length === 0) return NodeFilter.FILTER_REJECT;
          const p = n.parentElement;
          if (!p || p.closest(".teq-inline, .listview-caret-self")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }, "acceptNode")
      });
      const range = document.createRange();
      let lastRect = null;
      let tn;
      while (tn = walker.nextNode()) {
        const len = tn.nodeValue.length;
        range.setStart(tn, Math.max(0, len - 1));
        range.setEnd(tn, len);
        const r = range.getBoundingClientRect();
        if (r.height > 0) lastRect = r;
      }
      const target = lineEl.querySelector(".lineitem-text") || lineEl;
      if (lastRect) {
        this.popoverController.dispatchSingleSyntheticClick(
          /** @type {HTMLElement} */
          target,
          lastRect.right + 1,
          lastRect.top + lastRect.height / 2
        );
      } else {
        const lr = target.getBoundingClientRect();
        this.popoverController.dispatchSingleSyntheticClick(
          /** @type {HTMLElement} */
          target,
          lr.left + 2,
          lr.top + lr.height / 2
        );
      }
      this.popoverController.restoreThymerEditorFocus(panelEl, this.lastThymerFocusEl);
      return true;
    }
    /**
     * Quando um bloco LaTeX fica grande e ocupa a linha inteira, divide a linha real do Thymer
     * em novas linhas separadas (antes / equação isolada / depois), em vez de mantê-lo na mesma linha.
     */
    async promoteFullWidthEquationToOwnLine(el, session = null) {
      if (this.isSplittingLine || this.unloaded || !el?.isConnected) return null;
      const lineEl = session?.lineEl?.isConnected ? session.lineEl : this.findLineElement(el);
      if (!this.isEquationFullLineWidth(el, lineEl)) return null;
      if (this.isStandaloneEquationOnLine(el, lineEl)) return null;
      const record = session?.record || this.ui.getActivePanel()?.getActiveRecord() || null;
      if (!record) return null;
      const lineGuid = session?.lineGuid || this.extractGuid(lineEl);
      if (!lineGuid) return null;
      let item = await this.data.getLineItem(lineGuid) || this.lineItemsByGuid.get(lineGuid) || null;
      if (!item || !Array.isArray(item.segments)) return null;
      const occIndex = Number(el.dataset?.teqIndex ?? session?.occIndex ?? 0) || 0;
      const split = splitSegmentsAroundEquation(item.segments, occIndex);
      if (!split || !split.hasBefore && !split.hasAfter) return null;
      this.isSplittingLine = true;
      try {
        const rawParent = await item.getParent().catch(() => null);
        const parentItem = rawParent && rawParent.guid && rawParent.guid !== record.guid ? rawParent : null;
        const lineType = item.type || "text";
        let eqLineGuid = null;
        let beforeLineGuid = null;
        let afterLineGuid = null;
        if (split.hasBefore && split.hasAfter) {
          await item.setSegments(split.before);
          item.segments = split.before;
          beforeLineGuid = item.guid;
          const eqLine = await record.createLineItem(parentItem, item, "text", split.eqSeg, null);
          eqLineGuid = eqLine?.guid || null;
          if (eqLine) {
            const afterLine = await record.createLineItem(parentItem, eqLine, lineType, split.after, null);
            afterLineGuid = afterLine?.guid || null;
          }
        } else if (split.hasBefore) {
          await item.setSegments(split.before);
          item.segments = split.before;
          beforeLineGuid = item.guid;
          const eqLine = await record.createLineItem(parentItem, item, "text", split.eqSeg, null);
          eqLineGuid = eqLine?.guid || null;
        } else {
          await item.setSegments(split.eqSeg);
          item.segments = split.eqSeg;
          eqLineGuid = item.guid;
          const afterLine = await record.createLineItem(parentItem, item, lineType, split.after, null);
          afterLineGuid = afterLine?.guid || null;
        }
        await this.refreshRecordItems();
        this.hydrateAll();
        requestAnimationFrame(() => this.hydrateAll());
        return { eqLineGuid, beforeLineGuid, afterLineGuid };
      } catch (err) {
        console.error("[Equation] Failed to split full-width equation to own line:", err);
        return null;
      } finally {
        this.isSplittingLine = false;
      }
    }
    /** Usado quando o usuário digita/cola conteúdo na mesma linha de um bloco já de largura total */
    async checkAndPromoteFullWidthOnLine(el) {
      if (this.activeSession || this.isSplittingLine || this.unloaded || !el?.isConnected) return;
      const panelEl = this.ui.getActivePanel()?.getElement() || null;
      const caret = this.getVisibleCaret(panelEl);
      const cr = caret ? caret.getBoundingClientRect() : null;
      const er = el.getBoundingClientRect();
      const typingBefore = Boolean(cr && (cr.top + cr.height / 2 < er.top + 4 || cr.top <= er.bottom && cr.left <= er.left + 4));
      const typingAfter = Boolean(cr && !typingBefore);
      const res = await this.promoteFullWidthEquationToOwnLine(el, null);
      if (!res) return;
      const targetLineGuid = typingAfter && res.afterLineGuid ? res.afterLineGuid : typingBefore && res.beforeLineGuid ? res.beforeLineGuid : null;
      if (targetLineGuid) {
        const tryPlace = /* @__PURE__ */ __name(() => {
          if (this.activeSession || this.unloaded) return;
          this.placeCaretAtEndOfLineGuid(targetLineGuid);
        }, "tryPlace");
        requestAnimationFrame(tryPlace);
        this.setTrackedTimeout(tryPlace, 55);
      }
    }
    /** Atualiza classes de scroll horizontal e fade dinâmico (esquerda/direita) sem causar layout shift */
    updateScrollFade(el) {
      if (!el?.isConnected) return;
      const overflows = el.scrollWidth > el.clientWidth + 2;
      el.classList.toggle("teq-scroll", overflows);
      if (!overflows) {
        el.classList.remove("teq-fade-left", "teq-fade-right");
        return;
      }
      const canLeft = el.scrollLeft > 2;
      const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
      el.classList.toggle("teq-fade-left", canLeft);
      el.classList.toggle("teq-fade-right", canRight);
    }
    updateWidgetVisual(el, latex, isEditing, counterState = null, displayMode = null, skipScrollFade = false, precomputedProcessed = null) {
      const trimmed = (latex || "").trim();
      const isBlock = displayMode === null ? this.isStandaloneEquationOnLine(el) : Boolean(displayMode);
      el.classList.remove("teq-editing", "teq-empty", "teq-invalid", "teq-block", "teq-scroll", "teq-fade-left", "teq-fade-right");
      if (!trimmed) {
        if (isEditing) {
          el.classList.add("teq-empty");
          el.innerHTML = `${SQRT_X_SVG}<span>New equation</span>`;
        } else {
          el.innerHTML = "";
        }
        return { ok: true };
      }
      const res = this.renderKaTeX(trimmed, counterState, isBlock, precomputedProcessed);
      if (res.ok) {
        if (isBlock) el.classList.add("teq-block");
        if (isEditing) el.classList.add("teq-editing");
        el.innerHTML = `<span class="teq-anchor" aria-hidden="true">\u200B</span>${res.html || ""}<span class="teq-anchor" aria-hidden="true">\u200B</span>`;
        if (!skipScrollFade) {
          this.updateScrollFade(el);
          this.scheduleScrollFade(el);
        }
        return { ok: true };
      }
      el.classList.add("teq-invalid");
      el.innerHTML = `${SQRT_X_SVG}<span>Invalid equation</span>`;
      return { ok: false, error: res.error };
    }
    // =========================================================================
    // 8. CURSOR DIRECIONAL, LINHAS E PERSISTÊNCIA ATÔMICA
    // =========================================================================
    getVisibleCaret(panelEl = null) {
      if (this.popoverController?.bridge) {
        return this.popoverController.bridge.getVisibleCaret(panelEl);
      }
      const carets = (panelEl || document).querySelectorAll(".listview-caret-self");
      for (const c of carets) {
        const el = (
          /** @type {HTMLElement} */
          c
        );
        if (el.classList?.contains("teq-caret")) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        const cs = window.getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") continue;
        return el;
      }
      return panelEl ? this.getVisibleCaret(null) : null;
    }
    /**
     * Entrada estritamente direcional e simétrica nos dois lados do bloco usando
     * coordenadas de DESTINO do caret do Thymer (nunca o `getBoundingClientRect()`
     * atrasado durante a transição CSS):
     * - Seta direita (→): abre apenas quando o cursor está imediatamente na borda esquerda (`eq.left ± 3px`).
     * - Seta esquerda (←): abre apenas quando o cursor está imediatamente na borda direita (`eq.right ± 3px`,
     *   sem pular espaços, ou na linha visual logo abaixo de um bloco 100% largo).
     */
    findAdjacentEquation(dir) {
      const panelEl = this.ui.getActivePanel()?.getElement() || null;
      const bridge = this.popoverController?.bridge;
      const caretEl = this.getVisibleCaret(panelEl);
      const caretDest = caretEl ? bridge?.readCaretDestination?.(caretEl) || (() => {
        const cr = caretEl.getBoundingClientRect();
        return { left: cr.left, top: cr.top, height: cr.height || 20 };
      })() : null;
      const caretLineEl = caretEl ? this.findLineUnderCaret(panelEl, caretEl) : null;
      const scope = caretLineEl || panelEl || document;
      const lineEquations = [];
      for (const w of scope.querySelectorAll(`${EQ_SELECTOR}, .teq-inline`)) {
        const el = (
          /** @type {HTMLElement} */
          w
        );
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        const elLineEl = this.findLineElement(el);
        const nextChar = this.popoverController?.getNextSiblingStartRect?.(el) || null;
        lineEquations.push({
          id: el,
          left: r.left,
          right: r.right,
          top: r.top,
          bottom: r.bottom,
          width: r.width,
          height: r.height,
          nextChar,
          lineLeft: elLineEl?.getBoundingClientRect?.()?.left ?? r.left,
          sameLine: Boolean(caretLineEl && elLineEl === caretLineEl)
        });
      }
      const lastClosed = this.lastClosedEq?.widgetEl?.isConnected ? { id: this.lastClosedEq.widgetEl, side: this.lastClosedEq.side } : null;
      const hit = resolveDirectionalEntry(caretDest, lineEquations, dir, lastClosed);
      if (hit?.id) {
        return { el: hit.id, entryMode: hit.entryMode };
      }
      if (!caretDest && this.lastClosedEq?.widgetEl?.isConnected) {
        if (dir === "right" && this.lastClosedEq.side === "after") {
          const nb = this.popoverController?.findNeighborEquation?.(this.lastClosedEq.widgetEl, "after");
          return nb ? { el: nb, entryMode: "arrow-left-edge" } : null;
        }
        if (dir === "left" && this.lastClosedEq.side === "before") {
          const nb = this.popoverController?.findNeighborEquation?.(this.lastClosedEq.widgetEl, "before");
          return nb ? { el: nb, entryMode: "arrow-right-edge" } : null;
        }
      }
      return null;
    }
    findLineUnderCaret(panelEl, caretEl) {
      if (!caretEl) return null;
      const r = caretEl.getBoundingClientRect();
      const stack = document.elementsFromPoint ? document.elementsFromPoint(r.left + 2, r.top + Math.max(4, r.height / 2)) : [];
      for (const hit of stack) {
        const h = (
          /** @type {HTMLElement} */
          hit
        );
        if (h.closest?.(".listview-caret-self, .teq-popover, .teq-ac-container")) continue;
        if (panelEl && !panelEl.contains(h)) continue;
        const line = this.findLineElement(h);
        if (line) return line;
      }
      return null;
    }
    extractGuid(el) {
      let cur = el;
      for (let d = 0; cur && cur.nodeType === 1 && d < 12; d++, cur = cur.parentElement) {
        const ds = cur.dataset;
        if (ds) {
          const fast = ds.guid || ds.itemGuid || ds.lineGuid;
          if (fast && this.lineItemsByGuid.has(fast)) return fast;
        }
        const attrs = cur.attributes;
        if (!attrs) continue;
        for (let i = 0; i < attrs.length; i++) {
          const v = attrs[i].value;
          if (!v || v.length < 6) continue;
          if (this.lineItemsByGuid.has(v)) return v;
          const idx = v.indexOf("-");
          if (idx > 0 && this.lineItemsByGuid.has(v.slice(idx + 1))) return v.slice(idx + 1);
        }
      }
      return null;
    }
    findLineElement(el) {
      if (!el) return null;
      let cur = el;
      for (let d = 0; cur && cur.nodeType === 1 && d < 10; d++, cur = cur.parentElement) {
        const ds = cur.dataset;
        if (ds) {
          const fast = ds.guid || ds.itemGuid || ds.lineGuid;
          if (fast && this.lineItemsByGuid.has(fast)) return cur;
        }
        const attrs = cur.attributes;
        if (attrs) {
          for (let i = 0; i < attrs.length; i++) {
            const v = attrs[i].value;
            if (v && this.lineItemsByGuid.has(v)) return cur;
          }
        }
      }
      return el.closest?.("[data-guid], [data-item-guid], [data-line-guid], .listitem, .line-item, .ed-line") || el.parentElement;
    }
    async resolveLineItem(session) {
      const record = session.record || this.ui.getActivePanel()?.getActiveRecord();
      if (!record) return null;
      if (this.lineItemsList.length === 0 || record.guid !== this.activeRecordGuid) {
        await this.refreshRecordItems();
      }
      if (session.initialLatex === EQ_NEW_TOKEN) {
        for (const item of this.lineItemsList) {
          if ((item.segments || []).some((seg) => isEquationSegment(seg) && decodeEquationUrl(seg.text.link) === EQ_NEW_TOKEN)) {
            return item;
          }
        }
      }
      const guid = session.lineGuid || this.extractGuid(session.lineEl);
      if (guid) {
        return await this.data.getLineItem(guid) || this.lineItemsByGuid.get(guid) || null;
      }
      const expectedUrl = encodeEquationUrl(session.initialLatex);
      for (const item of this.lineItemsList) {
        if ((item.segments || []).some((seg) => isEquationSegment(seg) && seg.text.link === expectedUrl)) {
          return item;
        }
      }
      const fallbackGuid = this.lastCaretSnapshot?.lineGuid || this.lastEditedLineGuid;
      if (fallbackGuid) {
        return await this.data.getLineItem(fallbackGuid) || this.lineItemsByGuid.get(fallbackGuid) || null;
      }
      return null;
    }
    async persistEquation(session, newLatex, remove) {
      let item = await this.resolveLineItem(session);
      if (!item) {
        await this.refreshRecordItems();
        item = await this.resolveLineItem(session);
        if (!item) return;
      }
      if (item.guid) {
        const fresh = await this.data.getLineItem(item.guid);
        if (fresh) {
          item = fresh;
          this.lineItemsByGuid.set(item.guid, item);
        }
      }
      const { changed, segments } = updateEquationLinkSegment(
        item.segments || [],
        session.occIndex,
        newLatex,
        remove,
        session.initialLatex === EQ_NEW_TOKEN
      );
      if (!changed) return;
      try {
        await item.setSegments(segments);
        item.segments = segments;
      } catch (err) {
        console.error("[Equation] Failed to persist equation:", err);
      }
    }
    openEquationByElement(widgetEl, entryMode = "click") {
      return this.popoverController?.openEquationByElement(widgetEl, entryMode);
    }
    openPopover(opts) {
      return this.popoverController?.openPopover(opts);
    }
    positionPopover() {
      return this.popoverController?.positionPopover();
    }
    closePopover(commit = true, exitSide = "after", clickPoint = null) {
      return this.popoverController?.closePopover(commit, exitSide, clickPoint);
    }
    openSettingsModal() {
      this.closeSettingsModal();
      this.closePopover(true, "none");
      openEquationSettingsModal({
        settings: this.settings,
        ui: this.ui,
        onSave: /* @__PURE__ */ __name((next) => this.saveSettings(next), "onSave")
      });
    }
    closeSettingsModal() {
      closeModalGroup("equation-settings");
    }
    get activeSession() {
      return this.popoverController?.getActiveSession() || null;
    }
    get lastClosedEq() {
      return this.popoverController?.getLastClosedEquation() || null;
    }
    set lastClosedEq(value) {
      this.popoverController?.setLastClosedEquation(value);
    }
    get lastThymerFocusEl() {
      return this.popoverController?.getLastThymerFocus() || null;
    }
    set lastThymerFocusEl(value) {
      this.popoverController?.setLastThymerFocus(value);
    }
  };
  return __toCommonJS(plugin_exports);
})();
