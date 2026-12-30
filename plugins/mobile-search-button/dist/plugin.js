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

  // plugins/mobile-search-button/src/plugin.js
  var plugin_exports = {};
  __export(plugin_exports, {
    Plugin: () => Plugin
  });

  // plugins/mobile-search-button/src/helpers.js
  var BTN_ID = "tmsb-search-fab";
  var SEARCH_OVERLAY_SELECTOR = ".cmdpal--dialog, .tui-backdrop, .tui-popover, .teq-popover, .tht-dropdown";
  function isSearchOverlayMutation(mutation, cachedPlusConnected = true) {
    if (!cachedPlusConnected) return true;
    for (const node of [...mutation?.addedNodes || [], ...mutation?.removedNodes || []]) {
      if (node?.nodeType === 1 && (node.matches?.(SEARCH_OVERLAY_SELECTOR) || node.querySelector?.(SEARCH_OVERLAY_SELECTOR))) return true;
    }
    return false;
  }
  __name(isSearchOverlayMutation, "isSearchOverlayMutation");
  function isMobileSidebarOpen(doc = document) {
    const bodyClasses = [...doc?.body?.classList || []].join(" ").toLowerCase();
    if (/(?:sidebar|drawer|navigation|mobile[-_ ]?(?:menu|nav)|side[-_ ]?menu)[-_]?(?:open|visible|expanded)|(?:open|visible|expanded)[-_]?(?:sidebar|drawer|navigation|mobile[-_ ]?(?:menu|nav)|side[-_ ]?menu)/.test(bodyClasses)) {
      return true;
    }
    for (const control of doc?.querySelectorAll?.('[aria-expanded="true"]') || []) {
      const label = `${control.getAttribute?.("aria-label") || ""} ${control.getAttribute?.("title") || ""} ${control.getAttribute?.("aria-controls") || ""}`;
      if (/(sidebar|side[-_ ]?menu|mobile[-_ ]?menu|navigation|\bmenu\b)/i.test(label)) return true;
    }
    return false;
  }
  __name(isMobileSidebarOpen, "isMobileSidebarOpen");
  function findMobilePlusButton(doc = document, win = window) {
    if (!doc || !win) return null;
    const vw = win.innerWidth || 0;
    const vh = win.innerHeight || 0;
    if (!vw || !vh) return null;
    const candidates = new Set(
      doc.querySelectorAll(
        'button, [role="button"], [class*="fab" i], [class*="floating" i], [class*="add-btn" i], [class*="quick-add" i]'
      ) || []
    );
    for (const iconEl of doc.querySelectorAll?.('.ti-plus, [class*="plus"]') || []) {
      const host = iconEl.closest?.('button, [role="button"], a, div') || iconEl.parentElement;
      if (host) candidates.add(host);
    }
    let best = null;
    let bestScore = -1;
    for (const el of candidates) {
      if (!el || el.id === BTN_ID) continue;
      const rect = el.getBoundingClientRect?.();
      if (!rect || rect.width < 32 || rect.width > 96 || rect.height < 32 || rect.height > 96) continue;
      if (rect.right < vw * 0.65 || rect.bottom < vh * 0.65) continue;
      const st = win.getComputedStyle?.(el);
      if (st && (st.display === "none" || st.visibility === "hidden" || Number(st.opacity) === 0)) continue;
      const isFixed = st ? st.position === "fixed" || st.position === "absolute" : false;
      const hasPlusIcon = Boolean(el.querySelector?.('.ti-plus, [class*="plus"]'));
      const hasGraphic = Boolean(el.querySelector?.("svg, i"));
      const txt = (el.textContent || "").trim();
      const aria = `${el.getAttribute?.("aria-label") || ""} ${el.getAttribute?.("title") || ""}`.toLowerCase();
      const isSquareCornerFab = isFixed && Math.abs(rect.width - rect.height) <= 8 && rect.width >= 40 && rect.right >= vw * 0.72 && rect.bottom >= vh * 0.72 && (hasGraphic || txt === "+");
      const isPlus = hasPlusIcon || txt === "+" || aria.includes("add") || aria.includes("new") || aria.includes("create") || isSquareCornerFab;
      if (!isPlus) continue;
      const score = (isFixed ? 10 : 0) + (hasPlusIcon ? 6 : 0) + (txt === "+" ? 4 : 0) + (isSquareCornerFab ? 3 : 0) + rect.bottom / vh;
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }
    return best;
  }
  __name(findMobilePlusButton, "findMobilePlusButton");
  function computeSearchButtonStyle(plusBtn, win = window) {
    if (!plusBtn) return null;
    const r = plusBtn.getBoundingClientRect?.();
    if (!r || r.width < 24 || r.height < 24) return null;
    const width = Math.round(r.width);
    const height = Math.round(r.height);
    const left = Math.round(r.left);
    const top = Math.max(12, Math.round(r.top - r.height - 12));
    const st = win?.getComputedStyle?.(plusBtn) || null;
    const iconEl = plusBtn.querySelector?.("svg, i") || null;
    const iconSt = iconEl ? win?.getComputedStyle?.(iconEl) : null;
    const visual = {};
    if (st) {
      if (st.borderRadius && st.borderRadius !== "0px") {
        visual.borderRadius = st.borderRadius;
      }
      if (st.backgroundColor && st.backgroundColor !== "transparent" && st.backgroundColor !== "rgba(0, 0, 0, 0)") {
        visual.backgroundColor = st.backgroundColor;
      }
      if (st.backgroundImage && st.backgroundImage !== "none") {
        visual.backgroundImage = st.backgroundImage;
      }
      if (st.borderTopStyle && st.borderTopStyle !== "none" && st.borderTopWidth && st.borderTopWidth !== "0px") {
        visual.border = `${st.borderTopWidth} ${st.borderTopStyle} ${st.borderTopColor}`;
      }
      const resolvedColor = iconSt?.color && iconSt.color !== "rgba(0, 0, 0, 0)" ? iconSt.color : st.color;
      if (resolvedColor) {
        visual.color = resolvedColor;
      }
      if (st.boxShadow && st.boxShadow !== "none") {
        visual.boxShadow = st.boxShadow;
      }
      if (st.backdropFilter && st.backdropFilter !== "none") {
        visual.backdropFilter = st.backdropFilter;
      }
    }
    return { width, height, left, top, visual };
  }
  __name(computeSearchButtonStyle, "computeSearchButtonStyle");
  function triggerThymerSearch(doc = document, win = window) {
    const selectors = [
      '[data-testid="search-button"]',
      ".id--search-button",
      ".sidebar-search-btn",
      'button[aria-label*="Search" i]',
      'button[title*="Search" i]',
      'button[aria-label*="Command" i]'
    ];
    for (const sel of selectors) {
      const nodes = doc.querySelectorAll?.(sel) || [];
      for (const el of nodes) {
        if (!el || el.id === BTN_ID) continue;
        const st = win?.getComputedStyle?.(el);
        if (st && (st.display === "none" || st.visibility === "hidden")) continue;
        el.click();
        return true;
      }
    }
    const isMac = /mac|iphone|ipad/i.test(win?.navigator?.platform || "");
    const target = doc.body || doc.documentElement || win;
    const evInit = {
      key: "p",
      code: "KeyP",
      keyCode: 80,
      which: 80,
      ctrlKey: !isMac,
      metaKey: isMac,
      bubbles: true,
      cancelable: true
    };
    target?.dispatchEvent?.(new KeyboardEvent("keydown", evInit));
    return true;
  }
  __name(triggerThymerSearch, "triggerThymerSearch");

  // plugins/mobile-search-button/src/plugin.js
  var STYLE_ID = "tmsb-styles";
  var SEARCH_SVG = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
  function buildCSS() {
    return (
      /* css */
      `
		#${BTN_ID} {
			display: none !important;
			position: fixed !important;
			right: calc(16px + env(safe-area-inset-right, 0px));
			bottom: calc(88px + env(safe-area-inset-bottom, 0px));
			z-index: 9500 !important;
			width: 56px;
			height: 56px;
			padding: 0;
			box-sizing: border-box;
			border-radius: 16px;
			border: 1px solid var(--divider-color, var(--cards-border-color, rgba(128, 128, 128, 0.35)));
			background: var(--cards-bg, var(--panel-bg-color));
			color: var(--text-default, currentColor);
			box-shadow: var(--color-extra-shadow-cards, 0 6px 20px color-mix(in srgb, #000 38%, transparent));
			align-items: center;
			justify-content: center;
			cursor: pointer;
			user-select: none;
			-webkit-tap-highlight-color: transparent;
			transition: transform 90ms ease, opacity 120ms ease, background-color 100ms ease, border-color 100ms ease;
		}
		@media (hover: hover) {
			#${BTN_ID}:hover {
				background: var(--cards-hover-bg, var(--sidebar-bg-hover, var(--cards-bg)));
			}
		}
		#${BTN_ID}:focus-visible {
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 2px;
		}
		#${BTN_ID}:active {
			transform: scale(0.94);
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
		}
		#${BTN_ID}.is-hidden,
		body.is-cmdpal-open #${BTN_ID} {
			opacity: 0 !important;
			pointer-events: none !important;
			display: none !important;
		}
		@media (max-width: 900px), (pointer: coarse), (hover: none) {
			#${BTN_ID} {
				display: inline-flex !important;
			}
		}
		@media (prefers-reduced-motion: reduce) {
			#${BTN_ID} {
				transition: none !important;
			}
		}
	`
    );
  }
  __name(buildCSS, "buildCSS");
  var Plugin = class extends AppPlugin {
    static {
      __name(this, "Plugin");
    }
    onLoad() {
      this._rafId = null;
      this._btn = null;
      this._observer = null;
      this._cachedPlusBtn = null;
      this._navHandlerId = null;
      this._initTimers = [];
      this._injectStyles();
      this._mountButton();
      this._schedulePosition = () => {
        if (this._rafId !== null) return;
        this._rafId = requestAnimationFrame(() => {
          this._rafId = null;
          this._positionButton();
        });
      };
      this._onResize = () => {
        this._cachedPlusBtn = null;
        this._schedulePosition();
      };
      window.addEventListener("resize", this._onResize, { passive: true });
      window.visualViewport?.addEventListener("resize", this._schedulePosition, { passive: true });
      window.visualViewport?.addEventListener("scroll", this._schedulePosition, { passive: true });
      this._onExpandedControlClick = (ev) => {
        if (ev.target?.closest?.("[aria-expanded]")) this._schedulePosition();
      };
      document.addEventListener("click", this._onExpandedControlClick, true);
      if (this.events?.on) {
        this._navHandlerId = this.events.on("panel.navigated", () => {
          this._cachedPlusBtn = null;
          this._schedulePosition();
        });
      }
      this._observer = new MutationObserver((mutations) => {
        if (!this._isMobileViewport()) return;
        const relevant = mutations.some(
          (mutation) => isSearchOverlayMutation(mutation, Boolean(this._cachedPlusBtn?.isConnected))
        );
        if (relevant) this._schedulePosition();
      });
      this._observer.observe(document.body, { childList: true, subtree: true });
      this._themeObserver = new MutationObserver(() => {
        if (this._isMobileViewport()) this._schedulePosition();
      });
      this._themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class", "style", "data-theme"]
      });
      this._bodyAttrObserver = new MutationObserver(() => {
        if (this._isMobileViewport()) this._schedulePosition();
      });
      this._bodyAttrObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ["class"]
      });
      this._navStateObserver = new MutationObserver(() => {
        if (this._isMobileViewport()) this._schedulePosition();
      });
      this._navStateObserver.observe(document.body, {
        attributes: true,
        subtree: true,
        attributeFilter: ["aria-expanded", "aria-hidden"]
      });
      this._positionButton();
      this._initTimers.push(setTimeout(() => this._positionButton(), 150));
      this._initTimers.push(setTimeout(() => this._positionButton(), 500));
      this._initTimers.push(setTimeout(() => this._positionButton(), 1400));
    }
    onUnload() {
      for (const tid of this._initTimers || []) clearTimeout(tid);
      this._initTimers = [];
      if (this._rafId !== null) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
      if (this._navHandlerId) {
        try {
          this.events?.off?.(this._navHandlerId);
        } catch {
        }
        this._navHandlerId = null;
      }
      window.removeEventListener("resize", this._onResize);
      window.visualViewport?.removeEventListener("resize", this._schedulePosition);
      window.visualViewport?.removeEventListener("scroll", this._schedulePosition);
      document.removeEventListener("click", this._onExpandedControlClick, true);
      this._observer?.disconnect();
      this._observer = null;
      this._themeObserver?.disconnect();
      this._themeObserver = null;
      this._bodyAttrObserver?.disconnect();
      this._bodyAttrObserver = null;
      this._navStateObserver?.disconnect();
      this._navStateObserver = null;
      this._cachedPlusBtn = null;
      this._btn?.remove();
      this._btn = null;
      document.getElementById(STYLE_ID)?.remove();
    }
    _isMobileViewport() {
      try {
        return Boolean(
          window.matchMedia?.("(max-width: 900px), (pointer: coarse), (hover: none)")?.matches
        );
      } catch {
        return false;
      }
    }
    _injectStyles() {
      const css = buildCSS();
      let el = document.getElementById(STYLE_ID);
      if (!el) {
        el = document.createElement("style");
        el.id = STYLE_ID;
        document.head.appendChild(el);
      }
      el.textContent = css;
    }
    _mountButton() {
      document.getElementById(BTN_ID)?.remove();
      const btn = document.createElement("button");
      btn.id = BTN_ID;
      btn.type = "button";
      btn.setAttribute("aria-label", "Search");
      btn.title = "Search";
      btn.innerHTML = SEARCH_SVG;
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (document.body?.classList?.contains("is-cmdpal-open")) return;
        btn.blur?.();
        triggerThymerSearch(document, window);
        this._schedulePosition();
      });
      document.body.appendChild(btn);
      this._btn = btn;
    }
    _positionButton() {
      if (!this._btn?.isConnected || !this._isMobileViewport()) return;
      const vv = window.visualViewport;
      const ae = document.activeElement;
      const isEditing = Boolean(
        ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.isContentEditable)
      );
      const kbOpen = Boolean(
        isEditing && vv && window.innerHeight > 0 && vv.height < window.innerHeight * 0.82
      );
      const overlayOpen = Boolean(
        document.body?.classList?.contains("is-cmdpal-open") || document.querySelector(SEARCH_OVERLAY_SELECTOR) || isMobileSidebarOpen(document)
      );
      this._btn.classList.toggle("is-hidden", kbOpen || overlayOpen);
      if (kbOpen || overlayOpen) return;
      if (!this._cachedPlusBtn?.isConnected) {
        this._cachedPlusBtn = findMobilePlusButton(document, window);
      }
      const plusBtn = this._cachedPlusBtn;
      const matched = plusBtn ? computeSearchButtonStyle(plusBtn, window) : null;
      if (matched) {
        this._btn.style.width = `${matched.width}px`;
        this._btn.style.height = `${matched.height}px`;
        this._btn.style.left = `${matched.left}px`;
        this._btn.style.top = `${matched.top}px`;
        this._btn.style.right = "auto";
        this._btn.style.bottom = "auto";
        const v = matched.visual;
        this._btn.style.borderRadius = v.borderRadius || "";
        this._btn.style.backgroundColor = v.backgroundColor || "";
        this._btn.style.backgroundImage = v.backgroundImage || "";
        this._btn.style.border = v.border || "";
        this._btn.style.color = v.color || "";
        this._btn.style.boxShadow = v.boxShadow || "";
        this._btn.style.backdropFilter = v.backdropFilter || "";
      } else {
        this._btn.style.width = "";
        this._btn.style.height = "";
        this._btn.style.left = "";
        this._btn.style.top = "";
        this._btn.style.right = "";
        this._btn.style.bottom = "";
        this._btn.style.borderRadius = "";
        this._btn.style.backgroundColor = "";
        this._btn.style.backgroundImage = "";
        this._btn.style.border = "";
        this._btn.style.color = "";
        this._btn.style.boxShadow = "";
        this._btn.style.backdropFilter = "";
      }
    }
  };
  return __toCommonJS(plugin_exports);
})();
