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

  // plugins/videos/src/plugin.js
  var plugin_exports = {};
  __export(plugin_exports, {
    Plugin: () => Plugin,
    insertRefAtOffset: () => insertRefAtOffset
  });

  // plugins/videos/src/url-parser.js
  var TRACKING_PARAMS = /* @__PURE__ */ new Set([
    "si",
    "pp",
    "feature",
    "ab_channel",
    "ref",
    "fbclid",
    "gclid",
    "igshid"
  ]);
  var YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
  var VIMEO_ID_RE = /^\d{5,12}$/;
  function stripTrackingParams(url) {
    for (const key of [...url.searchParams.keys()]) {
      const lower = key.toLowerCase();
      if (TRACKING_PARAMS.has(lower) || lower.startsWith("utm_")) {
        url.searchParams.delete(key);
      }
    }
  }
  __name(stripTrackingParams, "stripTrackingParams");
  function extractYouTubeId(url) {
    const host = url.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
    let candidate = null;
    if (host === "youtu.be") {
      candidate = url.pathname.split("/").filter(Boolean)[0] || null;
    } else if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts[0] === "watch") {
        candidate = url.searchParams.get("v");
      } else if (parts[0] === "shorts" || parts[0] === "live" || parts[0] === "embed" || parts[0] === "v") {
        candidate = parts[1] || null;
      } else if (url.searchParams.has("v")) {
        candidate = url.searchParams.get("v");
      }
    }
    if (candidate && YOUTUBE_ID_RE.test(candidate)) {
      return candidate;
    }
    return null;
  }
  __name(extractYouTubeId, "extractYouTubeId");
  function extractVimeoId(url) {
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (host !== "vimeo.com" && host !== "player.vimeo.com") return null;
    const parts = url.pathname.split("/").filter(Boolean);
    for (let i = parts.length - 1; i >= 0; i--) {
      if (VIMEO_ID_RE.test(parts[i])) {
        return parts[i];
      }
    }
    return null;
  }
  __name(extractVimeoId, "extractVimeoId");
  function extractRawUrl(raw) {
    if (!raw || typeof raw !== "string") return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const match = trimmed.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/i);
    if (match) return match[0];
    if (/^(?:www\.|m\.)?(?:youtube\.com|youtu\.be|vimeo\.com)\//i.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return null;
  }
  __name(extractRawUrl, "extractRawUrl");
  function parseVideoUrl(rawInput) {
    const extracted = extractRawUrl(rawInput);
    if (!extracted) return null;
    let url;
    try {
      url = new URL(extracted);
    } catch {
      return null;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    const ytId = extractYouTubeId(url);
    if (ytId) {
      const isShort = url.pathname.toLowerCase().startsWith("/shorts/");
      return {
        provider: "youtube",
        videoId: ytId,
        originalUrl: extracted,
        normalizedUrl: `https://youtu.be/${ytId}`,
        isShort
      };
    }
    const vimeoId = extractVimeoId(url);
    if (vimeoId) {
      return {
        provider: "vimeo",
        videoId: vimeoId,
        originalUrl: extracted,
        normalizedUrl: `https://vimeo.com/${vimeoId}`,
        isShort: false
      };
    }
    stripTrackingParams(url);
    return {
      provider: "generic",
      videoId: null,
      originalUrl: extracted,
      normalizedUrl: url.toString(),
      isShort: false
    };
  }
  __name(parseVideoUrl, "parseVideoUrl");

  // plugins/videos/src/metadata.js
  var FETCH_TIMEOUT_MS = 1e4;
  async function fetchJson(url, timeoutMs = FETCH_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }
  __name(fetchJson, "fetchJson");
  function getMetadataEndpoints(parsed) {
    const encoded = encodeURIComponent(parsed.normalizedUrl);
    if (parsed.provider === "youtube") {
      return [
        `https://noembed.com/embed?url=${encoded}`,
        `https://www.youtube.com/oembed?url=${encoded}&format=json`
      ];
    }
    if (parsed.provider === "vimeo") {
      return [
        `https://vimeo.com/api/oembed.json?url=${encoded}`,
        `https://noembed.com/embed?url=${encoded}`
      ];
    }
    return [`https://noembed.com/embed?url=${encoded}`];
  }
  __name(getMetadataEndpoints, "getMetadataEndpoints");
  function normalizeOEmbed(data, parsed) {
    if (!data || typeof data !== "object" || data.error) return null;
    let thumbnailUrl = typeof data.thumbnail_url === "string" ? data.thumbnail_url : null;
    if (parsed.provider === "vimeo" && thumbnailUrl) {
      thumbnailUrl = thumbnailUrl.replace(/_\d+x\d+(\.[a-z]+)$/i, "$1");
    }
    return {
      title: typeof data.title === "string" ? data.title.trim() || null : null,
      authorName: typeof data.author_name === "string" ? data.author_name.trim() || null : null,
      authorUrl: typeof data.author_url === "string" ? data.author_url.trim() || null : null,
      thumbnailUrl,
      providerName: typeof data.provider_name === "string" ? data.provider_name.trim() || null : parsed.provider
    };
  }
  __name(normalizeOEmbed, "normalizeOEmbed");
  async function fetchVideoMetadata(parsed) {
    const endpoints = getMetadataEndpoints(parsed);
    for (const endpoint of endpoints) {
      try {
        const data = await fetchJson(endpoint);
        const normalized = normalizeOEmbed(data, parsed);
        if (normalized && (normalized.title || normalized.authorName || normalized.thumbnailUrl)) {
          return normalized;
        }
      } catch {
      }
    }
    return {
      title: null,
      authorName: null,
      authorUrl: null,
      thumbnailUrl: null,
      providerName: parsed.provider
    };
  }
  __name(fetchVideoMetadata, "fetchVideoMetadata");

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
  function escapeHtml(str) {
    return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  __name(escapeHtml, "escapeHtml");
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

  // shared/thymer-ui/dialog.js
  function openDialog(opts) {
    const dialog = document.createElement("div");
    dialog.className = "tui-dialog";
    if (typeof opts.width === "number") {
      dialog.style.width = `${opts.width}px`;
    }
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", opts.title);
    let modal = null;
    const close = /* @__PURE__ */ __name(() => modal?.close(), "close");
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "tui-close-btn";
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.textContent = "\u2715";
    closeBtn.addEventListener("click", close);
    const titleEl = document.createElement("div");
    titleEl.className = "tui-dialog-title";
    const iconHtml = opts.iconClass ? `<i class="ti ${escapeHtml(opts.iconClass)}" aria-hidden="true"></i>` : "";
    titleEl.innerHTML = `${iconHtml}<span>${escapeHtml(opts.title)}</span>`;
    const bodyEl = document.createElement("div");
    bodyEl.className = "tui-dialog-body";
    const ctx = { close };
    opts.renderBody(bodyEl, ctx);
    const actionsEl = document.createElement("div");
    actionsEl.className = "tui-dialog-actions";
    for (const act of opts.actions || []) {
      actionsEl.appendChild(
        createButton({
          label: act.label,
          variant: act.variant || "default",
          onClick: /* @__PURE__ */ __name(() => act.onClick(ctx), "onClick")
        })
      );
    }
    dialog.append(closeBtn, titleEl, bodyEl);
    if (opts.actions && opts.actions.length > 0) {
      dialog.appendChild(actionsEl);
    }
    modal = createModalShell({
      shellEl: dialog,
      replaceGroup: opts.replaceGroup,
      onClose: opts.onClose,
      ui: opts.ui
    });
    return { backdrop: modal.backdrop, close };
  }
  __name(openDialog, "openDialog");

  // plugins/videos/src/url-prompt.js
  var activePromptClose = null;
  function closeActiveVideoUrlPrompt() {
    if (typeof activePromptClose === "function") {
      const fn = activePromptClose;
      activePromptClose = null;
      fn(null);
    }
  }
  __name(closeActiveVideoUrlPrompt, "closeActiveVideoUrlPrompt");
  function promptForVideoUrl(ui) {
    closeActiveVideoUrlPrompt();
    return new Promise((resolve) => {
      let resolved = false;
      let inputEl = null;
      let errorEl = null;
      let handle = null;
      const finish = /* @__PURE__ */ __name((value) => {
        if (resolved) return;
        resolved = true;
        if (activePromptClose === finish) activePromptClose = null;
        handle?.close();
        resolve(value);
      }, "finish");
      const submit = /* @__PURE__ */ __name(() => {
        const val = inputEl?.value?.trim() || "";
        if (!val) {
          if (errorEl) {
            errorEl.textContent = "Please paste a video URL.";
            errorEl.style.display = "block";
          }
          inputEl?.focus();
          return;
        }
        finish(val);
      }, "submit");
      handle = openDialog({
        title: "Add Video from URL",
        iconClass: "ti-player-play",
        width: 520,
        ui,
        onClose: /* @__PURE__ */ __name(() => finish(null), "onClose"),
        renderBody: /* @__PURE__ */ __name((bodyEl) => {
          inputEl = document.createElement("input");
          inputEl.className = "tui-input";
          inputEl.type = "url";
          inputEl.placeholder = "https://youtu.be/...";
          inputEl.autocomplete = "off";
          inputEl.spellcheck = false;
          errorEl = document.createElement("div");
          errorEl.className = "tui-error";
          errorEl.style.display = "none";
          const hint = document.createElement("div");
          hint.className = "tui-hint";
          hint.textContent = "Paste a YouTube or Vimeo link. Enter to create, Esc to cancel.";
          inputEl.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") {
              ev.preventDefault();
              ev.stopPropagation();
              submit();
            }
          });
          bodyEl.append(inputEl, errorEl, hint);
          requestAnimationFrame(() => inputEl?.focus());
        }, "renderBody"),
        actions: [
          {
            label: "Cancel",
            variant: "ghost",
            onClick: /* @__PURE__ */ __name(() => finish(null), "onClick")
          },
          {
            label: "Create Video",
            variant: "primary",
            onClick: /* @__PURE__ */ __name(() => submit(), "onClick")
          }
        ]
      });
      activePromptClose = finish;
    });
  }
  __name(promptForVideoUrl, "promptForVideoUrl");

  // plugins/videos/src/thumbnail.js
  var FETCH_TIMEOUT_MS2 = 12e3;
  var YOUTUBE_MIN_VALID_WIDTH = 121;
  function getThumbnailCandidates(parsed, metadata = {}) {
    const urls = [];
    const pushUnique = /* @__PURE__ */ __name((u) => {
      if (u && typeof u === "string" && !urls.includes(u)) urls.push(u);
    }, "pushUnique");
    if (parsed.provider === "youtube" && parsed.videoId) {
      const id = parsed.videoId;
      pushUnique(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`);
      pushUnique(`https://i.ytimg.com/vi/${id}/sddefault.jpg`);
      pushUnique(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
      pushUnique(`https://i.ytimg.com/vi/${id}/mqdefault.jpg`);
    }
    if (metadata?.thumbnailUrl) {
      pushUnique(metadata.thumbnailUrl);
    }
    return urls;
  }
  __name(getThumbnailCandidates, "getThumbnailCandidates");
  async function fetchImageBlob(url, rejectTinyPlaceholder) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS2);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const contentType = res.headers.get("content-type") || "";
      if (contentType && !contentType.startsWith("image/")) return null;
      const blob = await res.blob();
      if (!blob || blob.size === 0) return null;
      let bitmap = null;
      let width = 0;
      let height = 0;
      if (typeof createImageBitmap === "function") {
        try {
          bitmap = await createImageBitmap(blob);
          width = bitmap.width;
          height = bitmap.height;
        } catch {
        }
      }
      if (rejectTinyPlaceholder && width > 0 && width < YOUTUBE_MIN_VALID_WIDTH) {
        bitmap?.close();
        return null;
      }
      return { blob, bitmap, width, height };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
  __name(fetchImageBlob, "fetchImageBlob");
  async function optimizeImageBlob(blob, existingBitmap, options) {
    const wantsWebp = (options.bannerFormat || "webp").toLowerCase() === "webp";
    const quality = typeof options.bannerQuality === "number" ? Math.min(1, Math.max(0.1, options.bannerQuality)) : 0.8;
    const maxWidth = typeof options.bannerMaxWidth === "number" && options.bannerMaxWidth > 0 ? options.bannerMaxWidth : 1280;
    const origMime = blob.type || "image/jpeg";
    const origExt = origMime.includes("png") ? "png" : origMime.includes("webp") ? "webp" : "jpg";
    if (!wantsWebp || typeof document === "undefined" || !existingBitmap && typeof createImageBitmap !== "function") {
      return { blob, ext: origExt, mime: origMime };
    }
    let ownedBitmap = false;
    let bitmap = existingBitmap;
    try {
      if (!bitmap) {
        bitmap = await createImageBitmap(blob);
        ownedBitmap = true;
      }
      const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
      const targetW = Math.round(bitmap.width * scale);
      const targetH = Math.round(bitmap.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return { blob, ext: origExt, mime: origMime };
      }
      ctx.drawImage(bitmap, 0, 0, targetW, targetH);
      const encoded = await new Promise((resolve) => {
        canvas.toBlob((out) => resolve(out), "image/webp", quality);
      });
      if (encoded && encoded.type === "image/webp" && encoded.size > 0 && encoded.size < blob.size) {
        return { blob: encoded, ext: "webp", mime: "image/webp" };
      }
    } catch {
    } finally {
      if (ownedBitmap) bitmap?.close();
    }
    return { blob, ext: origExt, mime: origMime };
  }
  __name(optimizeImageBlob, "optimizeImageBlob");
  async function applyBestBanner({ data, record, parsed, metadata, config }) {
    const candidates = getThumbnailCandidates(parsed, metadata);
    if (candidates.length === 0) return { mode: "none", url: null };
    const isYouTube = parsed.provider === "youtube";
    const shouldUpload = Boolean(config.uploadBannerAsBlob);
    let chosenUrl = null;
    let fetched = null;
    let startIdx = 0;
    if (isYouTube && candidates.length >= 2) {
      const [res0, res1] = await Promise.all([
        fetchImageBlob(candidates[0], true),
        fetchImageBlob(candidates[1], true)
      ]);
      if (res0) {
        chosenUrl = candidates[0];
        fetched = res0;
        res1?.bitmap?.close();
      } else if (res1) {
        chosenUrl = candidates[1];
        fetched = res1;
      }
      startIdx = 2;
    }
    if (!fetched) {
      for (let i = startIdx; i < candidates.length; i++) {
        const candidate = candidates[i];
        const result = await fetchImageBlob(candidate, isYouTube);
        if (result) {
          chosenUrl = candidate;
          fetched = result;
          break;
        }
      }
    }
    if (!chosenUrl) {
      chosenUrl = candidates[0];
    }
    if (shouldUpload && fetched && typeof data?.uploadBlob === "function") {
      try {
        const optimized = await optimizeImageBlob(fetched.blob, fetched.bitmap, config);
        const baseName = parsed.videoId ? `${parsed.provider}-${parsed.videoId}` : "video-thumbnail";
        const fileName = `${baseName}.${optimized.ext}`;
        const file = new File([optimized.blob], fileName, { type: optimized.mime });
        const uploaded = await data.uploadBlob(file);
        if (uploaded && record.setBannerFromBlob(uploaded)) {
          return { mode: "blob", url: chosenUrl };
        }
      } catch {
      } finally {
        fetched.bitmap?.close();
      }
    } else {
      fetched?.bitmap?.close();
    }
    if (typeof record.setBanner === "function") {
      const fileName = parsed.videoId ? `${parsed.provider}-${parsed.videoId}.jpg` : "video-thumbnail.jpg";
      record.setBanner({
        name: fileName,
        error: null,
        guid: null,
        imgData: null,
        imgUrl: chosenUrl,
        imgClass: null
      });
      return { mode: "url", url: chosenUrl };
    }
    return { mode: "none", url: null };
  }
  __name(applyBestBanner, "applyBestBanner");

  // plugins/videos/src/author-matcher.js
  function normalizeAuthorKey(value) {
    if (!value || typeof value !== "string") return "";
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/^@/, "").replace(/[^a-z0-9]+/g, " ").trim();
  }
  __name(normalizeAuthorKey, "normalizeAuthorKey");
  function extractAuthorHandle(authorUrl) {
    if (!authorUrl || typeof authorUrl !== "string") return null;
    try {
      const url = new URL(authorUrl);
      const parts = url.pathname.split("/").filter(Boolean);
      const atPart = parts.find((p) => p.startsWith("@"));
      if (atPart) return atPart;
      if (parts[0] === "c" || parts[0] === "user" || parts[0] === "channel") {
        return parts[1] || null;
      }
      if (parts.length === 1) return parts[0];
    } catch {
      return null;
    }
    return null;
  }
  __name(extractAuthorHandle, "extractAuthorHandle");
  async function findHumanCollection(dataApi, collectionName = "Human") {
    if (!dataApi || typeof dataApi.getAllCollections !== "function") return null;
    const collections = await dataApi.getAllCollections();
    const target = normalizeAuthorKey(collectionName);
    if (!target) return null;
    let match = collections.find((col) => normalizeAuthorKey(col.getName?.()) === target);
    if (match) return match;
    const altTarget = target.endsWith("s") ? target.slice(0, -1) : `${target}s`;
    match = collections.find((col) => normalizeAuthorKey(col.getName?.()) === altTarget);
    return match || null;
  }
  __name(findHumanCollection, "findHumanCollection");
  async function findMatchingHuman(dataApi, collectionName, author) {
    const collection = await findHumanCollection(dataApi, collectionName);
    if (!collection) return { collection: null, record: null };
    const records = await collection.getAllRecords();
    const targetName = normalizeAuthorKey(author?.authorName);
    if (targetName) {
      const exact = records.find((rec) => normalizeAuthorKey(rec.getName?.() || "") === targetName);
      if (exact) {
        return {
          collection,
          record: { guid: exact.guid, name: exact.getName?.() || "" }
        };
      }
    }
    const handle = extractAuthorHandle(author?.authorUrl);
    const targetHandle = normalizeAuthorKey(handle);
    const targetUrl = author?.authorUrl ? author.authorUrl.toLowerCase().replace(/\/+$/, "") : "";
    if (targetUrl || targetHandle) {
      for (const rec of records) {
        try {
          const props = rec.getAllProperties?.() || [];
          for (const prop of props) {
            const vals = prop.texts?.() || [];
            for (const raw of vals) {
              if (!raw || typeof raw !== "string") continue;
              const trimmed = raw.trim();
              if (!trimmed) continue;
              const lower = trimmed.toLowerCase().replace(/\/+$/, "");
              if (targetUrl && lower.includes(targetUrl)) {
                return { collection, record: { guid: rec.guid, name: rec.getName?.() || "" } };
              }
              if (targetHandle && normalizeAuthorKey(trimmed) === targetHandle) {
                return { collection, record: { guid: rec.guid, name: rec.getName?.() || "" } };
              }
            }
          }
        } catch {
        }
      }
    }
    if (targetHandle) {
      const handleMatch = records.find((rec) => normalizeAuthorKey(rec.getName?.() || "") === targetHandle);
      if (handleMatch) {
        return {
          collection,
          record: { guid: handleMatch.guid, name: handleMatch.getName?.() || "" }
        };
      }
    }
    return { collection, record: null };
  }
  __name(findMatchingHuman, "findMatchingHuman");

  // plugins/videos/src/enricher.js
  var DISMISSED_AUTHORS_KEY = "thymer.videos.dismissedAuthors.v1";
  var dismissedAuthorsCache = null;
  function loadDismissedAuthors() {
    if (dismissedAuthorsCache) return dismissedAuthorsCache;
    try {
      if (typeof localStorage === "undefined") {
        dismissedAuthorsCache = /* @__PURE__ */ new Set();
        return dismissedAuthorsCache;
      }
      const raw = localStorage.getItem(DISMISSED_AUTHORS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      dismissedAuthorsCache = new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      dismissedAuthorsCache = /* @__PURE__ */ new Set();
    }
    return dismissedAuthorsCache;
  }
  __name(loadDismissedAuthors, "loadDismissedAuthors");
  function rememberDismissedAuthor(authorName) {
    const key = normalizeAuthorKey(authorName);
    if (!key) return;
    const set = loadDismissedAuthors();
    set.add(key);
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(DISMISSED_AUTHORS_KEY, JSON.stringify([...set]));
      }
    } catch {
    }
  }
  __name(rememberDismissedAuthor, "rememberDismissedAuthor");
  function isAuthorDismissed(authorName) {
    const key = normalizeAuthorKey(authorName);
    if (!key) return false;
    return loadDismissedAuthors().has(key);
  }
  __name(isAuthorDismissed, "isAuthorDismissed");
  function findProperty(record, fieldName) {
    if (!record || !fieldName) return null;
    const direct = record.prop?.(fieldName);
    if (direct) return direct;
    const target = fieldName.trim().toLowerCase();
    const all = record.getAllProperties?.() || [];
    return all.find((p) => p?.name?.trim().toLowerCase() === target) || null;
  }
  __name(findProperty, "findProperty");
  function applyDefaultStatus(record, config) {
    if (!record || !config.defaultStatus) return false;
    const statusProp = findProperty(record, config.fields.status);
    if (!statusProp) return false;
    if (statusProp.choice?.()) return false;
    return Boolean(statusProp.setChoice?.(config.defaultStatus));
  }
  __name(applyDefaultStatus, "applyDefaultStatus");
  function linkAuthorGuid(authorProp, humanGuid) {
    if (!authorProp || !humanGuid) return false;
    const existing = authorProp.linkedRecords?.() || [];
    if (existing.some((r) => r.guid === humanGuid)) return false;
    if (authorProp.isMultiValue?.()) {
      authorProp.addValue?.(humanGuid);
    } else {
      authorProp.set?.(humanGuid);
    }
    return true;
  }
  __name(linkAuthorGuid, "linkAuthorGuid");
  function suggestCreateHuman({ ui, authorName, humanCollection, authorProp }) {
    if (!ui || typeof ui.addToaster !== "function" || !authorName || !humanCollection) return;
    const toaster = ui.addToaster({
      title: `Author "${authorName}" not found`,
      message: `Create a new record in ${humanCollection.getName()} and link it to this video?`,
      dismissible: true,
      autoDestroyTime: 15e3,
      primaryLabel: "Create in Humans",
      cancelLabel: "Dismiss",
      onPrimary: /* @__PURE__ */ __name(() => {
        try {
          const newGuid = humanCollection.createRecord(authorName);
          if (newGuid && authorProp) {
            linkAuthorGuid(authorProp, newGuid);
            ui.addToaster({
              title: "Author created",
              message: `Created "${authorName}" and linked it to this video.`,
              dismissible: true,
              autoDestroyTime: 4e3
            });
          }
        } catch (err) {
          ui.addToaster({
            title: "Failed to create author",
            message: err?.message || String(err),
            dismissible: true,
            autoDestroyTime: 6e3
          });
        }
        toaster?.destroy?.();
      }, "onPrimary"),
      onCancel: /* @__PURE__ */ __name(() => {
        rememberDismissedAuthor(authorName);
        toaster?.destroy?.();
      }, "onCancel")
    });
  }
  __name(suggestCreateHuman, "suggestCreateHuman");
  async function enrichVideoRecord({ data, ui, record, rawUrl, config, updateTitle = false, prefetchedMetadata = null }) {
    const parsed = parseVideoUrl(rawUrl);
    if (!parsed || !record) return { ok: false };
    const authorProp = findProperty(record, config.fields.author);
    const linkProp = findProperty(record, config.fields.link);
    if (linkProp && linkProp.text?.() !== parsed.normalizedUrl) {
      linkProp.set?.(parsed.normalizedUrl);
    }
    applyDefaultStatus(record, config);
    const metadata = prefetchedMetadata || await fetchVideoMetadata(parsed);
    if (updateTitle && metadata.title) {
      const titleProp = findProperty(record, "Title") || record.prop?.("title");
      if (titleProp && titleProp.text?.() !== metadata.title) {
        titleProp.set?.(metadata.title);
      }
    }
    const shouldMatchAuthor = Boolean(authorProp && metadata.authorName);
    const [banner, authorResult] = await Promise.all([
      applyBestBanner({
        data,
        record,
        parsed,
        metadata,
        config
      }),
      shouldMatchAuthor ? findMatchingHuman(data, config.humanCollectionName, {
        authorName: metadata.authorName,
        authorUrl: metadata.authorUrl
      }) : Promise.resolve({ collection: null, record: null })
    ]);
    let authorLinked = null;
    let authorMissing = null;
    if (shouldMatchAuthor) {
      const { collection: humanCol, record: matchedHuman } = authorResult;
      if (matchedHuman) {
        if (linkAuthorGuid(authorProp, matchedHuman.guid)) {
          authorLinked = matchedHuman.name;
        }
      } else if (humanCol && !isAuthorDismissed(metadata.authorName)) {
        authorMissing = metadata.authorName;
        suggestCreateHuman({
          ui,
          authorName: metadata.authorName,
          humanCollection: humanCol,
          authorProp
        });
      }
    }
    return {
      ok: true,
      normalizedUrl: parsed.normalizedUrl,
      title: metadata.title,
      bannerMode: banner.mode,
      authorLinked,
      authorMissing
    };
  }
  __name(enrichVideoRecord, "enrichVideoRecord");

  // plugins/videos/src/plugin.js
  var DEFAULT_CONFIG = {
    autoFillOnLinkChange: true,
    defaultStatus: "Not Started",
    humanCollectionName: "Humans",
    uploadBannerAsBlob: true,
    bannerFormat: "webp",
    bannerQuality: 0.8,
    bannerMaxWidth: 1280,
    fields: {
      status: "Status",
      author: "Author",
      link: "Link"
    }
  };
  function insertRefAtOffset(segments, recordGuid, caretOffset) {
    const refSeg = { type: "ref", text: { guid: recordGuid } };
    const list = Array.isArray(segments) ? segments.map((s) => ({ type: s.type, text: s.text })) : [];
    if (list.length === 0 || list.length === 1 && list[0].type === "text" && list[0].text === "") {
      return [refSeg, { type: "text", text: " " }];
    }
    if (typeof caretOffset !== "number" || caretOffset < 0 || Number.isNaN(caretOffset)) {
      const last = list[list.length - 1];
      const needsLeadingSpace = last?.type === "text" && typeof last.text === "string" && last.text.length > 0 && !/\s$/.test(last.text);
      if (needsLeadingSpace) return [...list, { type: "text", text: " " }, refSeg, { type: "text", text: " " }];
      return [...list, refSeg, { type: "text", text: " " }];
    }
    let rem = Math.max(0, Math.floor(caretOffset));
    const out = [];
    let inserted = false;
    for (const seg of list) {
      if (!inserted) {
        if (typeof seg.text === "string") {
          const len = seg.text.length;
          if (rem <= len) {
            const before = seg.text.slice(0, rem);
            const after = seg.text.slice(rem);
            if (before) out.push({ type: seg.type, text: before });
            out.push(refSeg);
            if (after) out.push({ type: seg.type, text: after });
            else out.push({ type: "text", text: " " });
            inserted = true;
            continue;
          }
          rem -= len;
        } else {
          const segLen = typeof seg.text?.title === "string" ? seg.text.title.length : 1;
          if (rem === 0) {
            out.push(refSeg, seg);
            inserted = true;
            continue;
          }
          rem = Math.max(0, rem - segLen);
        }
      }
      out.push(seg);
    }
    if (!inserted) {
      out.push(refSeg, { type: "text", text: " " });
    }
    return out;
  }
  __name(insertRefAtOffset, "insertRefAtOffset");
  function captureCursorSnapshot() {
    if (typeof window === "undefined" || typeof document === "undefined") return null;
    const sel = window.getSelection?.();
    const startNode = sel?.anchorNode || document.activeElement;
    if (!startNode) return null;
    let el = startNode.nodeType === 1 ? startNode : startNode.parentElement;
    let lineEl = null;
    let lineGuid = null;
    while (el && el !== document.body) {
      const candidate = el.getAttribute?.("data-guid") || el.getAttribute?.("data-item-guid") || el.getAttribute?.("data-line-guid") || el.dataset?.guid || el.dataset?.itemGuid || el.dataset?.lineGuid;
      if (candidate && typeof candidate === "string") {
        lineEl = el;
        lineGuid = candidate;
        break;
      }
      el = el.parentElement;
    }
    if (!lineGuid) return null;
    let offset = null;
    if (sel && sel.rangeCount > 0 && lineEl && lineEl.contains(sel.anchorNode)) {
      try {
        const range = document.createRange();
        range.selectNodeContents(lineEl);
        range.setEnd(sel.anchorNode, sel.anchorOffset);
        offset = range.toString().length;
      } catch {
        offset = null;
      }
    }
    return { lineGuid, offset };
  }
  __name(captureCursorSnapshot, "captureCursorSnapshot");
  var Plugin = class extends CollectionPlugin {
    static {
      __name(this, "Plugin");
    }
    onLoad() {
      this._unloaded = false;
      this._eventIds = [];
      this._uiHandles = [];
      this._processingRecords = /* @__PURE__ */ new Set();
      this._lastProcessedUrl = /* @__PURE__ */ new Map();
      this._handledNewVideoGuids = /* @__PURE__ */ new Set();
      this._isAutoPromptOpen = false;
      this._autoPromptTimers = /* @__PURE__ */ new Set();
      this._lastCursorSnapshot = null;
      this._cursorDebounceTimer = null;
      this._onSelectionChange = null;
      this._onPaletteShortcut = null;
      this._config = this._loadConfig();
      this._bindCursorTracker();
      this._registerCommands();
      this._registerEventHandlers();
    }
    onUnload() {
      this._unloaded = true;
      for (const tid of this._autoPromptTimers || []) clearTimeout(tid);
      this._autoPromptTimers?.clear();
      closeActiveVideoUrlPrompt();
      if (this._cursorDebounceTimer !== null) {
        clearTimeout(this._cursorDebounceTimer);
        this._cursorDebounceTimer = null;
      }
      if (this._onSelectionChange && typeof document !== "undefined") {
        document.removeEventListener("selectionchange", this._onSelectionChange);
        this._onSelectionChange = null;
      }
      if (this._onPaletteShortcut && typeof window !== "undefined") {
        window.removeEventListener("keydown", this._onPaletteShortcut, true);
        this._onPaletteShortcut = null;
      }
      for (const id of this._eventIds || []) {
        this.events.off(id);
      }
      for (const handle of this._uiHandles || []) {
        if (handle && typeof handle.remove === "function") {
          handle.remove();
        }
      }
      this._eventIds = [];
      this._uiHandles = [];
      this._processingRecords?.clear();
      this._lastProcessedUrl?.clear();
      this._handledNewVideoGuids?.clear();
      this._isAutoPromptOpen = false;
      this._lastCursorSnapshot = null;
    }
    _bindCursorTracker() {
      if (typeof document === "undefined") return;
      const captureNow = /* @__PURE__ */ __name(() => {
        const snap = captureCursorSnapshot();
        if (snap) this._lastCursorSnapshot = snap;
      }, "captureNow");
      this._onSelectionChange = () => {
        if (this._cursorDebounceTimer !== null) clearTimeout(this._cursorDebounceTimer);
        this._cursorDebounceTimer = setTimeout(() => {
          this._cursorDebounceTimer = null;
          captureNow();
        }, 250);
      };
      this._onPaletteShortcut = (ev) => {
        if ((ev.ctrlKey || ev.metaKey) && (ev.key === "p" || ev.key === "P" || ev.key === "k" || ev.key === "K")) {
          captureNow();
        }
      };
      document.addEventListener("selectionchange", this._onSelectionChange);
      if (typeof window !== "undefined") {
        window.addEventListener("keydown", this._onPaletteShortcut, true);
      }
    }
    _loadConfig() {
      const raw = this.getConfiguration()?.custom || {};
      return {
        ...DEFAULT_CONFIG,
        ...raw,
        fields: {
          ...DEFAULT_CONFIG.fields,
          ...raw.fields || {}
        }
      };
    }
    _registerCommands() {
      this._uiHandles.push(
        this.ui.addCommandPaletteCommand({
          label: "Videos: Add Video from URL",
          icon: "movie",
          onSelected: /* @__PURE__ */ __name(() => this._handleAddVideoFromUrl(), "onSelected")
        })
      );
      this._uiHandles.push(
        this.ui.addCommandPaletteCommand({
          label: "Videos: Update Current Video",
          icon: "refresh",
          onSelected: /* @__PURE__ */ __name(() => this._handleUpdateCurrentVideo(), "onSelected")
        })
      );
    }
    _registerEventHandlers() {
      this._eventIds.push(
        this.events.on("record.created", (ev) => {
          if (!ev.source?.isLocal) return;
          const record = ev.getRecord();
          if (!record) return;
          applyDefaultStatus(record, this._config);
          this._handleAutoOpenNewVideo(record);
        })
      );
      this._eventIds.push(
        this.events.on("record.updated", (ev) => {
          if (!ev.source?.isLocal) return;
          if (!this._config.autoFillOnLinkChange) return;
          this._handleRecordUpdated(ev);
        })
      );
    }
    async _openRecordInPanel(recordGuid) {
      if (!recordGuid) return;
      const navTarget = {
        type: typeof NAVIGATION_PANEL_EDITOR !== "undefined" ? NAVIGATION_PANEL_EDITOR : "edit_panel",
        rootId: recordGuid,
        subId: null,
        workspaceGuid: null
      };
      let panel = this.ui.getActivePanel();
      if (!panel && typeof this.ui.createPanel === "function") {
        panel = await this.ui.createPanel();
      }
      if (panel && typeof panel.navigateTo === "function") {
        await panel.navigateTo(navTarget);
      }
    }
    async _handleAutoOpenNewVideo(record) {
      if (!record?.guid) return;
      if (this._handledNewVideoGuids.has(record.guid) || this._isAutoPromptOpen) return;
      this._handledNewVideoGuids.add(record.guid);
      await new Promise((r) => {
        const tid = setTimeout(() => {
          this._autoPromptTimers?.delete(tid);
          r();
        }, 120);
        this._autoPromptTimers?.add(tid);
      });
      if (this._unloaded) return;
      if (this._processingRecords.has(record.guid)) return;
      const linkProp = findProperty(record, this._config.fields.link);
      if (!linkProp || linkProp.text?.()) return;
      await this._openRecordInPanel(record.guid);
      this._isAutoPromptOpen = true;
      let rawUrl = null;
      try {
        rawUrl = await promptForVideoUrl(this.ui);
      } finally {
        this._isAutoPromptOpen = false;
      }
      if (!rawUrl || this._unloaded) return;
      const parsed = parseVideoUrl(rawUrl);
      if (!parsed) {
        this.ui.addToaster({
          title: "Invalid video URL",
          message: "Please enter a valid http(s) video URL.",
          dismissible: true,
          autoDestroyTime: 5e3
        });
        return;
      }
      await this._runEnrichment(record, parsed.normalizedUrl, true, true);
    }
    async _handleAddVideoFromUrl() {
      const cursorSnapshot = captureCursorSnapshot() || this._lastCursorSnapshot;
      const rawUrl = await promptForVideoUrl(this.ui);
      if (!rawUrl) return;
      const parsed = parseVideoUrl(rawUrl);
      if (!parsed) {
        this.ui.addToaster({
          title: "Invalid video URL",
          message: "Please enter a valid http(s) video URL.",
          dismissible: true,
          autoDestroyTime: 5e3
        });
        return;
      }
      const metadata = await fetchVideoMetadata(parsed);
      const title = metadata.title || parsed.normalizedUrl;
      const newGuid = this.collection.createRecord(title);
      if (!newGuid) {
        this.ui.addToaster({
          title: "Failed to create video",
          message: "Could not create a new record in this collection.",
          dismissible: true,
          autoDestroyTime: 5e3
        });
        return;
      }
      this._handledNewVideoGuids.add(newGuid);
      if (cursorSnapshot?.lineGuid) {
        try {
          const lineItem = await this.data.getLineItem(cursorSnapshot.lineGuid);
          if (lineItem) {
            const nextSegments = insertRefAtOffset(lineItem.segments, newGuid, cursorSnapshot.offset);
            await lineItem.setSegments(nextSegments);
          }
        } catch {
        }
      }
      await this._openRecordInPanel(newGuid);
      const record = this.data.getRecord(newGuid);
      if (record) {
        await this._runEnrichment(record, parsed.normalizedUrl, true, false, metadata);
      }
    }
    async _handleUpdateCurrentVideo() {
      const panel = this.ui.getActivePanel();
      const record = panel?.getActiveRecord();
      if (!record) {
        this.ui.addToaster({
          title: "No video open",
          message: "Open a video record before running Update Current Video.",
          dismissible: true,
          autoDestroyTime: 4e3
        });
        return;
      }
      const linkProp = findProperty(record, this._config.fields.link);
      const rawUrl = linkProp?.text?.();
      if (!rawUrl) {
        this.ui.addToaster({
          title: "Missing Link",
          message: `Add a URL to "${this._config.fields.link}" first.`,
          dismissible: true,
          autoDestroyTime: 4e3
        });
        return;
      }
      const result = await this._runEnrichment(record, rawUrl, true, true);
      if (result?.ok) {
        const bannerNote = result.bannerMode === "blob" ? "Banner saved offline" : result.bannerMode === "url" ? "Banner linked via URL (offline upload unavailable)" : "No banner found";
        this.ui.addToaster({
          title: "Video updated",
          message: bannerNote,
          dismissible: true,
          autoDestroyTime: 4e3
        });
      }
    }
    _getLinkFieldId() {
      const target = (this._config?.fields?.link || "Link").trim().toLowerCase();
      const fields = this.getConfiguration()?.fields || [];
      const match = fields.find(
        (f) => f?.label?.trim().toLowerCase() === target || f?.id?.trim().toLowerCase() === target
      );
      return match?.id || null;
    }
    _handleRecordUpdated(ev) {
      const record = ev.getRecord();
      if (!record) return;
      if (this._processingRecords.has(record.guid)) return;
      const linkFieldId = this._getLinkFieldId();
      const changedProps = ev.properties;
      if (!changedProps || typeof changedProps !== "object") return;
      const changedKeys = Object.keys(changedProps);
      const linkChanged = linkFieldId ? changedKeys.includes(linkFieldId) : changedKeys.some((k) => k.toLowerCase() === (this._config.fields.link || "Link").toLowerCase());
      if (!linkChanged) return;
      const linkProp = findProperty(record, this._config.fields.link);
      const rawUrl = linkProp?.text?.();
      if (!rawUrl) {
        this._lastProcessedUrl.delete(record.guid);
        return;
      }
      const parsed = parseVideoUrl(rawUrl);
      if (!parsed) return;
      const lastUrl = this._lastProcessedUrl.get(record.guid);
      if (lastUrl === parsed.normalizedUrl) return;
      this._runEnrichment(record, parsed.normalizedUrl, false);
    }
    async _runEnrichment(record, rawUrl, notifyOnError, updateTitle = false, prefetchedMetadata = null) {
      const guid = record.guid;
      if (this._processingRecords.has(guid)) return null;
      const parsed = parseVideoUrl(rawUrl);
      if (!parsed) return null;
      this._processingRecords.add(guid);
      this._lastProcessedUrl.set(guid, parsed.normalizedUrl);
      try {
        return await enrichVideoRecord({
          data: this.data,
          ui: this.ui,
          record,
          rawUrl: parsed.normalizedUrl,
          config: this._config,
          updateTitle,
          prefetchedMetadata
        });
      } catch (err) {
        this._lastProcessedUrl.delete(guid);
        if (notifyOnError) {
          this.ui.addToaster({
            title: "Video enrichment failed",
            message: err?.message || String(err),
            dismissible: true,
            autoDestroyTime: 6e3
          });
        }
        return { ok: false };
      } finally {
        this._processingRecords.delete(guid);
      }
    }
  };
  return __toCommonJS(plugin_exports);
})();
