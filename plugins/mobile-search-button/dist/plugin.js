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
  function findMobilePlusButton(doc = document, win = window) {
    if (!doc || !win) return null;
    const vw = win.innerWidth || 0;
    const vh = win.innerHeight || 0;
    if (!vw || !vh) return null;
    const candidates = doc.querySelectorAll('button, [role="button"]');
    let best = null;
    let bestScore = -1;
    for (const el of candidates) {
      if (!el || el.id === BTN_ID) continue;
      const rect = el.getBoundingClientRect?.();
      if (!rect || rect.width < 32 || rect.width > 84 || rect.height < 32 || rect.height > 84) continue;
      if (rect.right < vw * 0.65 || rect.bottom < vh * 0.65) continue;
      const st = win.getComputedStyle?.(el);
      if (st && (st.display === "none" || st.visibility === "hidden" || Number(st.opacity) === 0)) continue;
      const isFixed = st ? st.position === "fixed" || st.position === "absolute" : false;
      const hasPlusIcon = Boolean(el.querySelector?.('.ti-plus, [class*="plus"]'));
      const txt = (el.textContent || "").trim();
      const aria = `${el.getAttribute?.("aria-label") || ""} ${el.getAttribute?.("title") || ""}`.toLowerCase();
      const isPlus = hasPlusIcon || txt === "+" || aria.includes("add") || aria.includes("new") || aria.includes("create");
      if (!isPlus) continue;
      const score = (isFixed ? 10 : 0) + (hasPlusIcon ? 5 : 0) + rect.bottom / vh;
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }
    return best;
  }
  __name(findMobilePlusButton, "findMobilePlusButton");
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
      const el = doc.querySelector?.(sel);
      if (el && el.id !== BTN_ID) {
        el.click();
        return true;
      }
    }
    const isMac = /mac|iphone|ipad/i.test(win?.navigator?.platform || "");
    const target = doc.body || doc.documentElement || win;
    const evInit = {
      key: "k",
      code: "KeyK",
      keyCode: 75,
      which: 75,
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
  var SEARCH_SVG = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
  function buildCSS() {
    return (
      /* css */
      `
		#${BTN_ID} {
			display: none !important;
			position: fixed !important;
			right: 16px;
			bottom: 84px;
			z-index: 9500 !important;
			width: 48px;
			height: 48px;
			padding: 0;
			border-radius: 999px;
			border: 1px solid var(--divider-color, var(--cards-border-color, rgba(128, 128, 128, 0.35)));
			background: var(--cards-bg, var(--panel-bg-color, #1e1e22));
			color: var(--text-default, currentColor);
			box-shadow: var(--color-extra-shadow-cards, 0 6px 20px color-mix(in srgb, #000 38%, transparent));
			align-items: center;
			justify-content: center;
			cursor: pointer;
			user-select: none;
			-webkit-tap-highlight-color: transparent;
			transition: transform 90ms ease, opacity 120ms ease, background-color 100ms ease;
		}
		#${BTN_ID}:active {
			transform: scale(0.94);
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, #ffffff);
		}
		#${BTN_ID}.is-hidden {
			opacity: 0 !important;
			pointer-events: none !important;
		}
		@media (max-width: 900px), (pointer: coarse), (hover: none) {
			#${BTN_ID} {
				display: inline-flex !important;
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
      if (this.events?.on) {
        this._navHandlerId = this.events.on("panel.navigated", () => {
          this._cachedPlusBtn = null;
          this._schedulePosition();
        });
      }
      const OVERLAY_SEL = ".tui-backdrop, .teq-popover, .tht-dropdown";
      this._observer = new MutationObserver((mutations) => {
        if (!this._isMobileViewport()) return;
        let relevant = !this._cachedPlusBtn?.isConnected;
        if (!relevant) {
          for (const m of mutations) {
            for (const n of m.addedNodes) {
              if (n.nodeType === 1 && (n.matches?.(OVERLAY_SEL) || n.querySelector?.(OVERLAY_SEL))) {
                relevant = true;
                break;
              }
            }
            if (relevant) break;
            for (const n of m.removedNodes) {
              if (n.nodeType === 1 && (n.matches?.(OVERLAY_SEL) || n.querySelector?.(OVERLAY_SEL))) {
                relevant = true;
                break;
              }
            }
            if (relevant) break;
          }
        }
        if (relevant) this._schedulePosition();
      });
      this._observer.observe(document.body, { childList: true });
      this._positionButton();
      this._initTimers.push(setTimeout(() => this._positionButton(), 350));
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
      this._observer?.disconnect();
      this._observer = null;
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
      try {
        this.ui?.injectCSS?.(css);
      } catch {
      }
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
        triggerThymerSearch(document, window);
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
        document.querySelector(".tui-backdrop, .teq-popover, .tht-dropdown")
      );
      this._btn.classList.toggle("is-hidden", kbOpen || overlayOpen);
      if (kbOpen || overlayOpen) return;
      if (!this._cachedPlusBtn?.isConnected) {
        this._cachedPlusBtn = findMobilePlusButton(document, window);
      }
      const plusBtn = this._cachedPlusBtn;
      if (plusBtn) {
        const r = plusBtn.getBoundingClientRect();
        const size = Math.round(Math.max(44, Math.min(56, r.width)));
        const right = Math.max(12, Math.round(window.innerWidth - r.right + (r.width - size) / 2));
        const bottom = Math.max(76, Math.round(window.innerHeight - r.top + 12));
        this._btn.style.width = `${size}px`;
        this._btn.style.height = `${size}px`;
        this._btn.style.right = `${right}px`;
        this._btn.style.bottom = `${bottom}px`;
      } else {
        this._btn.style.width = "48px";
        this._btn.style.height = "48px";
        this._btn.style.right = "16px";
        this._btn.style.bottom = "84px";
      }
    }
  };
  return __toCommonJS(plugin_exports);
})();
