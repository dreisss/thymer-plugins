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

  // plugins/videos/src/url-prompt.js
  var cssInjected = false;
  var activePromptClose = null;
  function closeActiveVideoUrlPrompt() {
    if (typeof activePromptClose === "function") {
      activePromptClose(null);
    }
    cssInjected = false;
  }
  __name(closeActiveVideoUrlPrompt, "closeActiveVideoUrlPrompt");
  function injectVideosCSS(ui) {
    if (cssInjected || !ui || typeof ui.injectCSS !== "function") return;
    cssInjected = true;
    ui.injectCSS(
      /* css */
      `
		.tvid-backdrop {
			position: fixed;
			inset: 0;
			z-index: 9998;
			display: flex;
			align-items: flex-start;
			justify-content: center;
			padding-top: 18vh;
			background: color-mix(in srgb, #000 38%, transparent);
			backdrop-filter: blur(2px);
			animation: tvid-fade 100ms ease-out;
		}
		@keyframes tvid-fade {
			from { opacity: 0; }
			to { opacity: 1; }
		}
		.tvid-modal {
			width: 520px;
			max-width: calc(100vw - 32px);
			padding: 16px;
			border-radius: var(--modal-radius, 10px);
			background: var(--cards-bg, var(--panel-bg-color, #1e1e22));
			border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.12));
			box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4), 0 4px 12px rgba(0, 0, 0, 0.2);
			color: var(--text-default, #eee);
			font-family: var(--font-sans, inherit);
			box-sizing: border-box;
		}
		.tvid-title {
			display: flex;
			align-items: center;
			gap: 8px;
			font-size: 14px;
			font-weight: 600;
			margin: 0 0 10px;
			color: var(--text-default, #eee);
		}
		.tvid-input {
			width: 100%;
			height: 36px;
			padding: 0 10px;
			border-radius: var(--radius-normal, 6px);
			background: var(--input-bg-color, var(--panel-bg-color, #141417));
			border: var(--input-border, 1px solid var(--divider-color, rgba(255, 255, 255, 0.16)));
			color: var(--input-fg-color, var(--text-default, #eee));
			font-family: inherit;
			font-size: 13.5px;
			outline: none;
			box-sizing: border-box;
		}
		.tvid-input:focus {
			border: var(--input-border-focus, 1px solid var(--color-primary-500, #5b8cff));
		}
		.tvid-hint {
			margin: 8px 0 12px;
			font-size: 12px;
			color: var(--text-muted, #999);
		}
		.tvid-error {
			margin: 6px 0 0;
			font-size: 12px;
			color: var(--enum-red-fg, #e5484d);
		}
		.tvid-actions {
			display: flex;
			justify-content: flex-end;
			gap: 8px;
		}
		.tvid-btn {
			height: 32px;
			padding: 0 14px;
			border-radius: var(--button-radius, var(--radius-normal, 6px));
			font-family: inherit;
			font-size: 13px;
			font-weight: 500;
			cursor: pointer;
			border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.14));
			background: transparent;
			color: var(--text-default, #eee);
		}
		.tvid-btn:hover {
			background: var(--cards-hover-bg, rgba(255, 255, 255, 0.06));
		}
		.tvid-btn-primary {
			background: var(--button-primary-bg-color, var(--color-primary-500, #5b8cff));
			color: var(--button-primary-fg-color, #fff);
			border-color: var(--button-primary-border-color, transparent);
		}
		.tvid-btn-primary:hover {
			background: var(--button-primary-bg-hover-color, var(--color-primary-400, #4a7be8));
		}
	`
    );
  }
  __name(injectVideosCSS, "injectVideosCSS");
  function promptForVideoUrl(ui) {
    injectVideosCSS(ui);
    return new Promise((resolve) => {
      const backdrop = document.createElement("div");
      backdrop.className = "tvid-backdrop";
      const modal = document.createElement("div");
      modal.className = "tvid-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-label", "Add Video from URL");
      const title = document.createElement("div");
      title.className = "tvid-title";
      title.innerHTML = '<i class="ti ti-player-play" aria-hidden="true"></i><span>Add Video from URL</span>';
      const input = document.createElement("input");
      input.className = "tvid-input";
      input.type = "url";
      input.placeholder = "https://youtu.be/...";
      input.autocomplete = "off";
      input.spellcheck = false;
      const hint = document.createElement("div");
      hint.className = "tvid-hint";
      hint.textContent = "Paste a YouTube or Vimeo link. Enter to create, Esc to cancel.";
      const error = document.createElement("div");
      error.className = "tvid-error";
      error.style.display = "none";
      const actions = document.createElement("div");
      actions.className = "tvid-actions";
      const cancelBtn = document.createElement("button");
      cancelBtn.className = "tvid-btn";
      cancelBtn.type = "button";
      cancelBtn.textContent = "Cancel";
      const submitBtn = document.createElement("button");
      submitBtn.className = "tvid-btn tvid-btn-primary";
      submitBtn.type = "button";
      submitBtn.textContent = "Create Video";
      actions.append(cancelBtn, submitBtn);
      modal.append(title, input, error, hint, actions);
      backdrop.appendChild(modal);
      document.body.appendChild(backdrop);
      let closed = false;
      const close = /* @__PURE__ */ __name((value) => {
        if (closed) return;
        closed = true;
        if (activePromptClose === close) activePromptClose = null;
        document.removeEventListener("keydown", onKeyDown, true);
        backdrop.remove();
        resolve(value);
      }, "close");
      activePromptClose = close;
      const submit = /* @__PURE__ */ __name(() => {
        const val = input.value.trim();
        if (!val) {
          error.textContent = "Please paste a video URL.";
          error.style.display = "block";
          input.focus();
          return;
        }
        close(val);
      }, "submit");
      const onKeyDown = /* @__PURE__ */ __name((ev) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          close(null);
        } else if (ev.key === "Enter" && document.activeElement === input) {
          ev.preventDefault();
          ev.stopPropagation();
          submit();
        }
      }, "onKeyDown");
      cancelBtn.addEventListener("click", () => close(null));
      submitBtn.addEventListener("click", submit);
      backdrop.addEventListener("mousedown", (ev) => {
        if (ev.target === backdrop) close(null);
      });
      document.addEventListener("keydown", onKeyDown, true);
      requestAnimationFrame(() => input.focus());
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
    const statusProp = findProperty(record, config.fields.status);
    const authorProp = findProperty(record, config.fields.author);
    const linkProp = findProperty(record, config.fields.link);
    if (linkProp && linkProp.text?.() !== parsed.normalizedUrl) {
      linkProp.set?.(parsed.normalizedUrl);
    }
    if (statusProp && !statusProp.choice?.() && config.defaultStatus) {
      statusProp.setChoice?.(config.defaultStatus);
    }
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
      this._eventIds = [];
      this._uiHandles = [];
      this._processingRecords = /* @__PURE__ */ new Set();
      this._lastProcessedUrl = /* @__PURE__ */ new Map();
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
      const panel = this.ui.getActivePanel();
      if (panel) {
        panel.navigateTo({
          type: NAVIGATION_PANEL_EDITOR,
          rootId: newGuid,
          subId: null,
          workspaceGuid: null
        });
      }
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
