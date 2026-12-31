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

  // plugins/property-manager/src/plugin.js
  var plugin_exports = {};
  __export(plugin_exports, {
    Plugin: () => Plugin
  });

  // plugins/property-manager/src/colors.js
  var THYMER_ENUM_COLORS = [
    { code: "0", name: "red" },
    { code: "1", name: "orange" },
    { code: "14", name: "yellow" },
    { code: "2", name: "green" },
    { code: "10", name: "teal" },
    { code: "3", name: "cyan" },
    { code: "11", name: "sky" },
    { code: "4", name: "blue" },
    { code: "12", name: "indigo" },
    { code: "5", name: "purple" },
    { code: "7", name: "fuchsia" },
    { code: "6", name: "pink" },
    { code: "8", name: "rose" },
    { code: "9", name: "stone" },
    { code: "13", name: "zinc" }
  ];
  var ALL_ENUM_COLOR_NAMES = THYMER_ENUM_COLORS.map((c) => c.name);
  var CODE_TO_NAME = new Map(THYMER_ENUM_COLORS.map((c) => [c.code, c.name]));
  var NAME_TO_CODE = new Map(THYMER_ENUM_COLORS.map((c) => [c.name, c.code]));
  function enumCodeToName(raw) {
    if (raw === null || raw === void 0) return "zinc";
    const str = String(raw).trim().toLowerCase();
    if (!str) return "zinc";
    if (CODE_TO_NAME.has(str)) return CODE_TO_NAME.get(str);
    if (NAME_TO_CODE.has(str)) return str;
    return "zinc";
  }
  __name(enumCodeToName, "enumCodeToName");
  function enumNameToCode(raw) {
    if (raw === null || raw === void 0) return "13";
    const str = String(raw).trim().toLowerCase();
    if (!str) return "13";
    if (NAME_TO_CODE.has(str)) return NAME_TO_CODE.get(str);
    if (CODE_TO_NAME.has(str)) return str;
    return "13";
  }
  __name(enumNameToCode, "enumNameToCode");

  // plugins/property-manager/src/schema.js
  var SCHEMA_VERSION = 1;
  var BUILTIN_FIELD_IDS = /* @__PURE__ */ new Set([
    "parent_page",
    "title",
    "updated_at",
    "created_at",
    "banner",
    "collection",
    "icon"
  ]);
  var SUPPORTED_FIELD_TYPES = [
    { value: "choice", label: "Choice", icon: "ti-tag" },
    { value: "text", label: "Text", icon: "ti-align-left" },
    { value: "number", label: "Number", icon: "ti-hash" },
    { value: "datetime", label: "Date / Time", icon: "ti-calendar" },
    { value: "url", label: "URL", icon: "ti-link" },
    { value: "hashtag", label: "Tags", icon: "ti-tag" },
    { value: "record", label: "Relation", icon: "ti-link" }
  ];
  var SUPPORTED_TYPE_SET = new Set(SUPPORTED_FIELD_TYPES.map((t) => t.value));
  var ALPHANUM = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  function generateStableId(prefix = "GP", len = 12) {
    let out = prefix;
    for (let i = 0; i < len; i++) {
      out += ALPHANUM[Math.floor(Math.random() * ALPHANUM.length)];
    }
    return out;
  }
  __name(generateStableId, "generateStableId");
  function normalizeChoice(raw) {
    const id = String(raw?.id || "").trim() || generateStableId("C", 13);
    const label = String(raw?.label || "").trim() || "Option";
    const color = raw?.color !== void 0 && raw?.color !== null && String(raw.color).trim() !== "" ? enumNameToCode(raw.color) : "13";
    const icon = String(raw?.icon || "").trim();
    const active = raw?.active !== false;
    return { id, label, color, icon, active };
  }
  __name(normalizeChoice, "normalizeChoice");
  function normalizeGlobalProperty(raw) {
    const type = SUPPORTED_TYPE_SET.has(raw?.type) ? raw.type : "choice";
    const id = String(raw?.id || "").trim() || generateStableId("GP", 10);
    const fieldId = String(raw?.fieldId || "").trim() || generateStableId("F", 14);
    const label = String(raw?.label || "").trim() || "Untitled Property";
    const icon = String(raw?.icon || "").trim() || defaultIconForType(type);
    const many = Boolean(raw?.many);
    const collections = Array.isArray(raw?.collections) ? [...new Set(raw.collections.map((c) => String(c || "").trim()).filter(Boolean))] : [];
    const choices = type === "choice" && Array.isArray(raw?.choices) ? deduplicateById(raw.choices.map(normalizeChoice)) : [];
    const filterColGuid = type === "record" ? String(raw?.filterColGuid || "").trim() : "";
    const numberFormat = type === "number" ? String(raw?.numberFormat || "").trim() : "";
    const updateViewQueries = raw?.updateViewQueries !== false;
    const archived = Boolean(raw?.archived);
    return {
      id,
      fieldId,
      label,
      type,
      icon,
      many,
      collections,
      choices,
      filterColGuid,
      numberFormat,
      updateViewQueries,
      archived
    };
  }
  __name(normalizeGlobalProperty, "normalizeGlobalProperty");
  function deduplicateById(items) {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const item of items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
    }
    return out;
  }
  __name(deduplicateById, "deduplicateById");
  function defaultIconForType(type) {
    const found = SUPPORTED_FIELD_TYPES.find((t) => t.value === type);
    return found ? found.icon : "ti-tag";
  }
  __name(defaultIconForType, "defaultIconForType");
  function normalizeTemplate(raw) {
    const id = String(raw?.id || "").trim() || generateStableId("TPL", 10);
    const name = String(raw?.name || "").trim() || "Untitled Template";
    const icon = String(raw?.icon || "").trim() || "ti-folder";
    const fields = Array.isArray(raw?.fields) ? raw.fields.filter((f) => f && !BUILTIN_FIELD_IDS.has(f.id) && SUPPORTED_TYPE_SET.has(f.type)).map((f) => {
      const out = {
        id: String(f.id || "").trim() || generateStableId("F", 14),
        label: String(f.label || "").trim() || "Property",
        type: f.type,
        icon: String(f.icon || "").trim() || defaultIconForType(f.type),
        many: Boolean(f.many),
        active: true,
        read_only: false
      };
      if (f.type === "choice") {
        out.choices = Array.isArray(f.choices) ? deduplicateById(f.choices.map(normalizeChoice)) : [];
      }
      if (f.type === "record" && f.filter_colguid) {
        out.filter_colguid = String(f.filter_colguid).trim();
      }
      if (f.type === "number" && f.number_format) {
        out.number_format = String(f.number_format).trim();
      }
      return out;
    }) : [];
    return { id, name, icon, fields };
  }
  __name(normalizeTemplate, "normalizeTemplate");
  function normalizeDefaultRule(raw) {
    const id = String(raw?.id || "").trim() || generateStableId("DEF", 10);
    const collectionGuid = String(raw?.collectionGuid || "").trim();
    const fieldId = String(raw?.fieldId || "").trim();
    const fieldLabel = String(raw?.fieldLabel || "").trim();
    const fieldType = SUPPORTED_TYPE_SET.has(raw?.fieldType) ? raw.fieldType : "choice";
    const value = raw?.value !== void 0 && raw?.value !== null ? raw.value : "";
    const enabled = raw?.enabled !== false;
    return { id, collectionGuid, fieldId, fieldLabel, fieldType, value, enabled };
  }
  __name(normalizeDefaultRule, "normalizeDefaultRule");
  function normalizeConfig(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const props = Array.isArray(src.properties) ? deduplicateById(src.properties.map(normalizeGlobalProperty)) : [];
    const templates = Array.isArray(src.templates) ? deduplicateById(src.templates.map(normalizeTemplate)) : [];
    const rawDefaults = src.defaults && typeof src.defaults === "object" ? src.defaults : {};
    const rules = Array.isArray(rawDefaults.rules) ? deduplicateById(
      rawDefaults.rules.map(normalizeDefaultRule).filter((r) => r.collectionGuid && (r.fieldId || r.fieldLabel))
    ) : [];
    return {
      version: SCHEMA_VERSION,
      properties: props,
      templates,
      defaults: {
        enabled: rawDefaults.enabled !== false,
        rules
      }
    };
  }
  __name(normalizeConfig, "normalizeConfig");
  function cloneConfig(cfg) {
    return normalizeConfig(JSON.parse(JSON.stringify(cfg)));
  }
  __name(cloneConfig, "cloneConfig");
  function discoverSharedProperties(collections, existingManaged = []) {
    const managedFieldIds = new Set(
      existingManaged.filter((p) => !p.archived).map((p) => p.fieldId)
    );
    const managedLabelTypes = new Set(
      existingManaged.filter((p) => !p.archived).map((p) => `${p.label.trim().toLowerCase()}::${p.type}`)
    );
    const groupsByKey = /* @__PURE__ */ new Map();
    const idToKey = /* @__PURE__ */ new Map();
    for (const col of collections || []) {
      const fields = Array.isArray(col?.config?.fields) ? col.config.fields : [];
      for (const f of fields) {
        if (!f || !f.id || f.active === false) continue;
        if (BUILTIN_FIELD_IDS.has(f.id)) continue;
        if (!SUPPORTED_TYPE_SET.has(f.type)) continue;
        const labelKey = `${String(f.label || "").trim().toLowerCase()}::${f.type}`;
        const key = idToKey.get(f.id) || labelKey;
        idToKey.set(f.id, key);
        if (!groupsByKey.has(key)) {
          groupsByKey.set(key, {
            key,
            occurrences: []
          });
        }
        groupsByKey.get(key).occurrences.push({
          colGuid: col.guid,
          colName: col.name || col.config?.name || "Collection",
          field: f
        });
      }
    }
    const candidates = [];
    for (const group of groupsByKey.values()) {
      const { occurrences } = group;
      if (occurrences.length === 0) continue;
      const primary = occurrences[0].field;
      const labelKey = `${String(primary.label || "").trim().toLowerCase()}::${primary.type}`;
      const alreadyManaged = occurrences.some((o) => managedFieldIds.has(o.field.id)) || managedLabelTypes.has(labelKey);
      const mergedProperty = buildGlobalPropertyFromOccurrences(occurrences);
      const hasDrift = detectOccurrenceDrift(occurrences);
      candidates.push({
        key: group.key,
        fieldId: mergedProperty.fieldId,
        label: mergedProperty.label,
        type: mergedProperty.type,
        icon: mergedProperty.icon,
        many: mergedProperty.many,
        collections: occurrences.map((o) => ({
          guid: o.colGuid,
          name: o.colName,
          fieldId: o.field.id
        })),
        hasDrift,
        alreadyManaged,
        mergedProperty
      });
    }
    candidates.sort((a, b) => {
      const cmp = a.label.localeCompare(b.label, void 0, { sensitivity: "base" });
      if (cmp !== 0) return cmp;
      return a.type.localeCompare(b.type);
    });
    return candidates;
  }
  __name(discoverSharedProperties, "discoverSharedProperties");
  function buildGlobalPropertyFromOccurrences(occurrences) {
    const idCounts = /* @__PURE__ */ new Map();
    for (const o of occurrences) {
      idCounts.set(o.field.id, (idCounts.get(o.field.id) || 0) + 1);
    }
    let bestFieldId = occurrences[0].field.id;
    let bestCount = 0;
    for (const [id, count] of idCounts.entries()) {
      if (count > bestCount) {
        bestFieldId = id;
        bestCount = count;
      }
    }
    const first = occurrences[0].field;
    const mergedChoices = [];
    const seenChoiceIds = /* @__PURE__ */ new Set();
    const seenChoiceLabels = /* @__PURE__ */ new Set();
    if (first.type === "choice") {
      for (const o of occurrences) {
        const list = Array.isArray(o.field.choices) ? o.field.choices : [];
        for (const rawChoice of list) {
          const norm = normalizeChoice(rawChoice);
          const normLabel = norm.label.trim().toLowerCase();
          if (seenChoiceIds.has(norm.id) || seenChoiceLabels.has(normLabel)) continue;
          seenChoiceIds.add(norm.id);
          seenChoiceLabels.add(normLabel);
          mergedChoices.push(norm);
        }
      }
    }
    return normalizeGlobalProperty({
      id: generateStableId("GP", 10),
      fieldId: bestFieldId,
      label: first.label,
      type: first.type,
      icon: first.icon || defaultIconForType(first.type),
      many: Boolean(first.many),
      collections: occurrences.map((o) => o.colGuid),
      choices: mergedChoices,
      filterColGuid: first.filter_colguid || "",
      numberFormat: first.number_format || "",
      updateViewQueries: true,
      archived: false
    });
  }
  __name(buildGlobalPropertyFromOccurrences, "buildGlobalPropertyFromOccurrences");
  function detectOccurrenceDrift(occurrences) {
    if (occurrences.length < 2) return false;
    const sig = /* @__PURE__ */ __name((f) => {
      const base = `${f.label}|${f.icon || ""}|${Boolean(f.many)}`;
      if (f.type !== "choice") return base;
      const choices = (f.choices || []).filter((c) => c.active !== false).map((c) => `${c.label}:${c.color || ""}:${c.icon || ""}`).join(",");
      return `${base}|${choices}`;
    }, "sig");
    const firstSig = sig(occurrences[0].field);
    return occurrences.some((o) => sig(o.field) !== firstSig);
  }
  __name(detectOccurrenceDrift, "detectOccurrenceDrift");

  // plugins/property-manager/src/defaults.js
  var DATE_DEFAULT_PRESETS = [
    { value: "today", label: "Today (date only)", icon: "ti-calendar" },
    { value: "now", label: "Now (date & time)", icon: "ti-clock" }
  ];
  function isPropertyPopulated(prop, fieldType) {
    if (!prop) return false;
    try {
      if (fieldType === "choice") {
        const selected = prop.selectedChoices?.();
        if (Array.isArray(selected) && selected.length > 0) return true;
        return Boolean(prop.choice?.());
      }
      if (fieldType === "number") {
        const n = prop.number?.();
        return n !== null && n !== void 0 && !Number.isNaN(n);
      }
      if (fieldType === "datetime") {
        return Boolean(prop.datetime?.() || prop.text?.());
      }
      const texts = prop.texts?.();
      if (Array.isArray(texts) && texts.some((t) => String(t || "").trim() !== "")) {
        return true;
      }
      const txt = prop.text?.();
      return txt !== null && txt !== void 0 && String(txt).trim() !== "";
    } catch {
      return false;
    }
  }
  __name(isPropertyPopulated, "isPropertyPopulated");
  function applyDefaultRulesToRecord(record, collectionGuid, defaultsConfig, env = {}) {
    if (!record || !collectionGuid || !defaultsConfig?.enabled) return 0;
    const rules = (defaultsConfig.rules || []).filter(
      (r) => r && r.enabled !== false && r.collectionGuid === collectionGuid
    );
    if (rules.length === 0) return 0;
    const DateTimeCtor = env.DateTimeClass || (typeof DateTime !== "undefined" ? DateTime : null);
    const now = env.now || /* @__PURE__ */ new Date();
    let applied = 0;
    for (const rule of rules) {
      const rawVal = rule.value;
      if (rawVal === "" || rawVal === null || rawVal === void 0) continue;
      const prop = rule.fieldLabel && record.prop?.(rule.fieldLabel) || rule.fieldId && record.prop?.(rule.fieldId) || null;
      if (!prop) continue;
      if (isPropertyPopulated(prop, rule.fieldType)) continue;
      try {
        if (rule.fieldType === "choice") {
          if (typeof prop.setChoice === "function") {
            prop.setChoice(String(rawVal));
          } else {
            prop.set(String(rawVal));
          }
          applied++;
        } else if (rule.fieldType === "number") {
          const num = Number(rawVal);
          if (!Number.isNaN(num)) {
            prop.set(num);
            applied++;
          }
        } else if (rule.fieldType === "datetime") {
          if (DateTimeCtor) {
            const dt = rawVal === "today" ? DateTimeCtor.dateOnly(now.getFullYear(), now.getMonth(), now.getDate()) : new DateTimeCtor(now);
            prop.set(dt.value());
            applied++;
          } else if (typeof prop.setFromDate === "function") {
            prop.setFromDate(now);
            applied++;
          }
        } else if (rule.fieldType === "hashtag") {
          const tags = String(rawVal).split(",").map((s) => s.trim()).filter(Boolean);
          if (tags.length > 0) {
            prop.set(tags.length === 1 ? tags[0] : tags);
            applied++;
          }
        } else {
          prop.set(String(rawVal));
          applied++;
        }
      } catch (err) {
        console.error("[Property Manager] Failed to apply default rule:", rule.fieldLabel, err);
      }
    }
    return applied;
  }
  __name(applyDefaultRulesToRecord, "applyDefaultRulesToRecord");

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
  function createEmptyHint(text) {
    const el = document.createElement("div");
    el.className = "tui-empty-hint";
    el.textContent = text;
    return el;
  }
  __name(createEmptyHint, "createEmptyHint");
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
  var TABLER_ICON_RE = /^ti-[a-z0-9-]+$/i;
  var NEUTRAL_DEFAULT_ICON = "ti-circle";
  var DEFAULT_ENUM_COLORS = [
    "red",
    "orange",
    "yellow",
    "green",
    "cyan",
    "blue",
    "purple",
    "pink"
  ];
  var CURATED_ICONS = [
    { value: "ti-activity", label: "Activity", keywords: "pulse health heart" },
    { value: "ti-adjustments", label: "Adjustments / Settings", keywords: "config options" },
    { value: "ti-alarm", label: "Alarm", keywords: "wake clock morning time" },
    { value: "ti-alert-triangle", label: "Alert", keywords: "warning important" },
    { value: "ti-ambulance", label: "Ambulance", keywords: "emergency medical" },
    { value: "ti-anchor", label: "Anchor", keywords: "stable habit" },
    { value: "ti-apple", label: "Apple / Fruit / Health", keywords: "food nutrition diet" },
    { value: "ti-archive", label: "Archive", keywords: "box store" },
    { value: "ti-article", label: "Article", keywords: "read news blog" },
    { value: "ti-atom", label: "Atom", keywords: "science physics" },
    { value: "ti-backpack", label: "Backpack", keywords: "school travel bag" },
    { value: "ti-badge", label: "Badge / ID", keywords: "award" },
    { value: "ti-ban", label: "Ban / Quit / Avoid", keywords: "stop no limit quit" },
    { value: "ti-building-bank", label: "Bank / Finance", keywords: "money" },
    { value: "ti-chart-bar", label: "Bar chart", keywords: "stats analytics" },
    { value: "ti-barbell", label: "Barbell / Weight", keywords: "gym workout exercise fitness" },
    { value: "ti-basket", label: "Basket", keywords: "groceries shop" },
    { value: "ti-ball-basketball", label: "Basketball", keywords: "sport game" },
    { value: "ti-bath", label: "Bath", keywords: "shower relax hygiene" },
    { value: "ti-battery", label: "Battery", keywords: "energy charge" },
    { value: "ti-beach", label: "Beach / Vacation", keywords: "holiday rest" },
    { value: "ti-bed", label: "Bed", keywords: "sleep rest night nap" },
    { value: "ti-beer", label: "Beer", keywords: "drink alcohol social" },
    { value: "ti-bell", label: "Bell", keywords: "reminder notification" },
    { value: "ti-bike", label: "Bicycle", keywords: "cycling exercise ride sport" },
    { value: "ti-bluetooth", label: "Bluetooth", keywords: "wireless tech" },
    { value: "ti-book", label: "Book", keywords: "read reading pages" },
    { value: "ti-bookmark", label: "Bookmark", keywords: "save read" },
    { value: "ti-books", label: "Books", keywords: "study library reading" },
    { value: "ti-bottle", label: "Bottle / Water", keywords: "drink hydrate" },
    { value: "ti-soup", label: "Bowl / Soup / Food", keywords: "meal eat dinner" },
    { value: "ti-box", label: "Box", keywords: "package organize" },
    { value: "ti-brain", label: "Brain / Mental", keywords: "mind focus think meditation" },
    { value: "ti-briefcase", label: "Briefcase / Work", keywords: "job office career work" },
    { value: "ti-broom", label: "Broom / Cleaning", keywords: "clean sweep chores" },
    { value: "ti-brush", label: "Brush", keywords: "art paint clean" },
    { value: "ti-bug", label: "Bug", keywords: "code debug fix" },
    { value: "ti-bus", label: "Bus / Transit", keywords: "commute transport" },
    { value: "ti-building", label: "Business / Building", keywords: "office work" },
    { value: "ti-cake", label: "Cake / Birthday", keywords: "celebration sweet" },
    { value: "ti-calculator", label: "Calculator", keywords: "math budget finance" },
    { value: "ti-calendar", label: "Calendar", keywords: "schedule plan date" },
    { value: "ti-calendar-event", label: "Calendar event", keywords: "meeting appointment" },
    { value: "ti-camera", label: "Camera", keywords: "photo memory" },
    { value: "ti-car", label: "Car", keywords: "drive commute" },
    { value: "ti-carrot", label: "Carrot / Vegetable", keywords: "healthy food diet" },
    { value: "ti-cash", label: "Cash", keywords: "money finance" },
    { value: "ti-cat", label: "Cat", keywords: "pet animal" },
    { value: "ti-certificate", label: "Certificate", keywords: "course diploma" },
    { value: "ti-chalkboard", label: "Chalkboard", keywords: "teach study class" },
    { value: "ti-chart-line", label: "Chart line", keywords: "progress trend" },
    { value: "ti-chart-pie", label: "Chart pie", keywords: "stats breakdown" },
    { value: "ti-check", label: "Check", keywords: "done complete" },
    { value: "ti-checkbox", label: "Checklist / To-do", keywords: "tasks habit list checkbox" },
    { value: "ti-circle", label: "Circle (Neutral)", keywords: "default dot neutral" },
    { value: "ti-clipboard", label: "Clipboard", keywords: "notes log" },
    { value: "ti-clipboard-check", label: "Clipboard check", keywords: "review audit done" },
    { value: "ti-clock", label: "Clock", keywords: "time period schedule" },
    { value: "ti-cloud", label: "Cloud", keywords: "weather sync" },
    { value: "ti-code", label: "Code", keywords: "programming dev" },
    { value: "ti-coffee", label: "Coffee", keywords: "morning breakfast cafe" },
    { value: "ti-coin", label: "Coin", keywords: "save money" },
    { value: "ti-compass", label: "Compass", keywords: "direction goal explore" },
    { value: "ti-confetti", label: "Confetti / Party", keywords: "celebrate fun" },
    { value: "ti-credit-card", label: "Credit card", keywords: "spend finance" },
    { value: "ti-crown", label: "Crown", keywords: "top win goal" },
    { value: "ti-cup", label: "Cup / Tea", keywords: "drink tea coffee" },
    { value: "ti-dashboard", label: "Dashboard", keywords: "overview metrics" },
    { value: "ti-database", label: "Database", keywords: "data storage" },
    { value: "ti-devices", label: "Devices", keywords: "screen tech" },
    { value: "ti-diamond", label: "Diamond", keywords: "value gem" },
    { value: "ti-dice", label: "Dice", keywords: "game board fun" },
    { value: "ti-message-circle", label: "Discussion / Comment", keywords: "chat talk" },
    { value: "ti-dna", label: "DNA", keywords: "biology health" },
    { value: "ti-stethoscope", label: "Doctor / Medical", keywords: "health checkup" },
    { value: "ti-file-text", label: "Document", keywords: "write note page" },
    { value: "ti-dog", label: "Dog", keywords: "pet walk animal" },
    { value: "ti-currency-dollar", label: "Dollar", keywords: "money finance" },
    { value: "ti-glass", label: "Drink / Beverage", keywords: "water hydrate" },
    { value: "ti-droplet", label: "Droplet", keywords: "water hydration drink" },
    { value: "ti-bolt", label: "Energy / Bolt / Fuel", keywords: "focus power" },
    { value: "ti-currency-euro", label: "Euro", keywords: "money finance" },
    { value: "ti-eye", label: "Eye", keywords: "focus watch review" },
    { value: "ti-feather", label: "Feather", keywords: "write light calm" },
    { value: "ti-files", label: "Files", keywords: "docs organize" },
    { value: "ti-first-aid-kit", label: "First Aid", keywords: "health medicine" },
    { value: "ti-fish", label: "Fish", keywords: "food omega diet" },
    { value: "ti-flag", label: "Flag / Milestone", keywords: "goal target" },
    { value: "ti-flame", label: "Flame / Streak", keywords: "fire habit energy" },
    { value: "ti-flower", label: "Flower", keywords: "nature garden calm" },
    { value: "ti-folder", label: "Folder", keywords: "group category" },
    { value: "ti-ball-football", label: "Football", keywords: "soccer sport exercise" },
    { value: "ti-users", label: "Friends / Social", keywords: "people family" },
    { value: "ti-device-gamepad-2", label: "Gaming", keywords: "games play fun" },
    { value: "ti-gift", label: "Gift", keywords: "present reward birthday" },
    { value: "ti-git-branch", label: "Git / Branch", keywords: "code dev" },
    { value: "ti-headphones", label: "Headphones", keywords: "music podcast audio" },
    { value: "ti-heart", label: "Heart", keywords: "health care love wellness" },
    { value: "ti-heartbeat", label: "Heartbeat", keywords: "cardio pulse health" },
    { value: "ti-help", label: "Help", keywords: "question" },
    { value: "ti-hexagon", label: "Hexagon", keywords: "shape neutral" },
    { value: "ti-home", label: "Home", keywords: "house chores family" },
    { value: "ti-hourglass", label: "Hourglass / Time", keywords: "focus timer" },
    { value: "ti-ice-cream", label: "Ice cream", keywords: "treat dessert" },
    { value: "ti-infinity", label: "Infinity", keywords: "continuous loop" },
    { value: "ti-tools-kitchen-2", label: "Knife / Fork / Meals", keywords: "lunch dinner cook eat" },
    { value: "ti-lamp", label: "Lamp", keywords: "desk study evening" },
    { value: "ti-device-laptop", label: "Laptop", keywords: "work computer code" },
    { value: "ti-leaf", label: "Leaf", keywords: "nature outdoor calm" },
    { value: "ti-bulb", label: "Lightbulb", keywords: "idea creative" },
    { value: "ti-link", label: "Link / URL", keywords: "web connect" },
    { value: "ti-list", label: "List", keywords: "items tasks" },
    { value: "ti-location", label: "Location", keywords: "place travel" },
    { value: "ti-lock", label: "Lock / Privacy", keywords: "security secret" },
    { value: "ti-luggage", label: "Luggage", keywords: "trip travel" },
    { value: "ti-lungs", label: "Lungs", keywords: "breathing meditation cardio" },
    { value: "ti-mail", label: "Mail", keywords: "email inbox" },
    { value: "ti-map", label: "Map", keywords: "explore travel" },
    { value: "ti-math", label: "Math", keywords: "study numbers" },
    { value: "ti-award", label: "Medal / Achievement", keywords: "reward win" },
    { value: "ti-microphone", label: "Microphone", keywords: "voice audio record" },
    { value: "ti-device-mobile", label: "Mobile / Phone", keywords: "screen time phone app" },
    { value: "ti-mood-smile", label: "Mood", keywords: "happy feeling" },
    { value: "ti-moon", label: "Moon / Night", keywords: "evening sleep" },
    { value: "ti-mountain", label: "Mountain / Hike", keywords: "outdoor nature climb" },
    { value: "ti-mug", label: "Mug / Coffee", keywords: "tea drink morning" },
    { value: "ti-music", label: "Music", keywords: "song instrument play" },
    { value: "ti-notebook", label: "Notebook / Journal", keywords: "diary write bujo" },
    { value: "ti-notes", label: "Notes", keywords: "write memo" },
    { value: "ti-package", label: "Package", keywords: "delivery box" },
    { value: "ti-palette", label: "Palette / Art", keywords: "creative draw design" },
    { value: "ti-paperclip", label: "Paperclip", keywords: "attachment" },
    { value: "ti-paw", label: "Paw", keywords: "pet animal" },
    { value: "ti-pencil", label: "Pencil", keywords: "write edit draw" },
    { value: "ti-phone", label: "Phone call", keywords: "call family friends" },
    { value: "ti-pig-money", label: "Piggy Bank / Savings", keywords: "save money finance" },
    { value: "ti-pill", label: "Pill / Vitamins", keywords: "medicine supplement health" },
    { value: "ti-pin", label: "Pin", keywords: "important save" },
    { value: "ti-pizza", label: "Pizza", keywords: "food meal" },
    { value: "ti-plane", label: "Plane", keywords: "flight travel" },
    { value: "ti-plant", label: "Plant / Garden", keywords: "water grow nature" },
    { value: "ti-player-play", label: "Play / Media", keywords: "video movie watch" },
    { value: "ti-plug", label: "Plug / Power", keywords: "disconnect recharge" },
    { value: "ti-presentation", label: "Presentation", keywords: "meeting slides work" },
    { value: "ti-puzzle", label: "Puzzle", keywords: "problem hobby" },
    { value: "ti-refresh", label: "Refresh / Repeat", keywords: "repeat loop cycle habit recurring sync" },
    { value: "ti-robot", label: "Robot", keywords: "ai tech automation" },
    { value: "ti-rocket", label: "Rocket", keywords: "launch productivity" },
    { value: "ti-ruler", label: "Ruler", keywords: "measure track" },
    { value: "ti-run", label: "Running", keywords: "jog cardio exercise" },
    { value: "ti-salad", label: "Salad / Food", keywords: "healthy diet greens" },
    { value: "ti-scale", label: "Scale", keywords: "weight balance" },
    { value: "ti-school", label: "School / Education", keywords: "study class learn" },
    { value: "ti-search", label: "Search", keywords: "research find" },
    { value: "ti-settings", label: "Settings / Gear", keywords: "config preferences" },
    { value: "ti-shopping-bag", label: "Shopping Bag", keywords: "buy store" },
    { value: "ti-shopping-cart", label: "Shopping Cart", keywords: "groceries buy" },
    { value: "ti-sparkles", label: "Sparkles / Memory", keywords: "highlight special" },
    { value: "ti-stack", label: "Stack", keywords: "layers organize" },
    { value: "ti-star", label: "Star", keywords: "favorite goal" },
    { value: "ti-stopwatch", label: "Stopwatch / Timer", keywords: "time focus workout" },
    { value: "ti-sun", label: "Sun / Day", keywords: "morning afternoon daytime" },
    { value: "ti-sunrise", label: "Sunrise", keywords: "early morning" },
    { value: "ti-sunset", label: "Sunset", keywords: "evening dusk" },
    { value: "ti-swimming", label: "Swimming", keywords: "pool sport exercise" },
    { value: "ti-table", label: "Table", keywords: "tracker data" },
    { value: "ti-tag", label: "Tag", keywords: "label category" },
    { value: "ti-target", label: "Target / Goals", keywords: "aim focus" },
    { value: "ti-users-group", label: "Team / Group", keywords: "collaboration people" },
    { value: "ti-tent", label: "Tent / Camping", keywords: "outdoor nature" },
    { value: "ti-terminal", label: "Terminal / CLI", keywords: "code dev shell" },
    { value: "ti-letter-t", label: "Text", keywords: "note write" },
    { value: "ti-ticket", label: "Ticket", keywords: "event movie" },
    { value: "ti-tools", label: "Tools / Project", keywords: "build fix diy" },
    { value: "ti-train", label: "Train", keywords: "commute travel" },
    { value: "ti-trash", label: "Trash / Delete", keywords: "bin garbage chores lixeira remove" },
    { value: "ti-tree", label: "Tree / Park", keywords: "nature walk" },
    { value: "ti-trending-up", label: "Trending / Growth", keywords: "progress habit" },
    { value: "ti-trophy", label: "Trophy", keywords: "win achievement goal" },
    { value: "ti-device-tv", label: "TV / TV Shows", keywords: "watch series movie" },
    { value: "ti-umbrella", label: "Umbrella / Rainy Day", keywords: "weather" },
    { value: "ti-user", label: "User / Person", keywords: "self personal" },
    { value: "ti-video", label: "Video", keywords: "watch record" },
    { value: "ti-walk", label: "Walking", keywords: "steps outdoor exercise" },
    { value: "ti-wallet", label: "Wallet", keywords: "finance budget" },
    { value: "ti-wand", label: "Wand / Magic / AI", keywords: "creative ai" },
    { value: "ti-wifi", label: "WiFi / Internet", keywords: "online network" },
    { value: "ti-world", label: "World / Earth", keywords: "language travel" },
    { value: "ti-writing", label: "Writing / Blog", keywords: "journal essay" },
    { value: "ti-yoga", label: "Yoga / Meditation", keywords: "stretching mobility calm" }
  ];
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
  function getSelectableIcons() {
    const avail = getAvailableTablerIcons();
    if (!avail) return CURATED_ICONS;
    const filtered = CURATED_ICONS.filter((item) => avail.has(item.value.toLowerCase()));
    return filtered.length > 0 ? filtered : CURATED_ICONS;
  }
  __name(getSelectableIcons, "getSelectableIcons");
  function isCustomIconToken(raw) {
    const s = String(raw || "").trim();
    if (!s) return false;
    if (isTablerIcon(s)) return isAvailableTablerIcon(s);
    return [...s].length <= 2 && /[^\x00-\x7F]/.test(s);
  }
  __name(isCustomIconToken, "isCustomIconToken");
  function renderIconHtml(icon, fallback = NEUTRAL_DEFAULT_ICON) {
    const clean = String(icon || "").trim() || fallback;
    if (isTablerIcon(clean)) {
      const resolved = isAvailableTablerIcon(clean) ? clean : fallback;
      return `<i class="ti ${escapeHtml(resolved)}" aria-hidden="true"></i>`;
    }
    return escapeHtml(clean);
  }
  __name(renderIconHtml, "renderIconHtml");
  function setIconContent(el, icon, fallback = NEUTRAL_DEFAULT_ICON) {
    el.innerHTML = renderIconHtml(icon, fallback);
  }
  __name(setIconContent, "setIconContent");
  function isCoarsePointer() {
    try {
      return Boolean(window.matchMedia?.("(pointer: coarse)")?.matches || window.innerWidth <= 640);
    } catch {
      return false;
    }
  }
  __name(isCoarsePointer, "isCoarsePointer");
  function positionPopover(popover, triggerEl, minWidth = 0) {
    const rect = triggerEl.getBoundingClientRect();
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    const vpTop = vv ? vv.offsetTop : 0;
    const vpLeft = vv ? vv.offsetLeft : 0;
    const vw = vv ? vv.width : typeof window !== "undefined" ? window.innerWidth : 1024;
    const vh = vv ? vv.height : typeof window !== "undefined" ? window.innerHeight : 768;
    if (minWidth > 0) {
      popover.style.minWidth = `${Math.min(Math.max(minWidth, Math.round(rect.width)), vw - 24)}px`;
    }
    popover.style.maxWidth = `${Math.max(180, vw - 24)}px`;
    popover.style.maxHeight = `${Math.max(180, vh - 24)}px`;
    popover.style.left = `${Math.round(rect.left)}px`;
    popover.style.top = `${Math.round(rect.bottom + 4)}px`;
    const popRect = popover.getBoundingClientRect();
    let left = rect.left;
    let top = rect.bottom + 4;
    if (left + popRect.width > vpLeft + vw - 12) {
      left = Math.max(vpLeft + 12, rect.right - popRect.width);
    }
    if (top + popRect.height > vpTop + vh - 12) {
      if (rect.top - popRect.height - 4 >= vpTop + 12) {
        top = rect.top - popRect.height - 4;
      } else {
        top = Math.max(vpTop + 12, vpTop + vh - popRect.height - 12);
      }
    }
    popover.style.left = `${Math.round(Math.max(vpLeft + 12, left))}px`;
    popover.style.top = `${Math.round(Math.max(vpTop + 12, top))}px`;
  }
  __name(positionPopover, "positionPopover");
  function mountPopover(popover, triggerEl, {
    minWidth = 0,
    onClose = null,
    onKeyDown: customKeyDown = null,
    closeOnScroll = false
  } = {}) {
    while (popoverStack.length > 0) {
      const top = popoverStack[popoverStack.length - 1];
      if (top.popover.contains(triggerEl)) break;
      closeActivePopover();
    }
    document.body.appendChild(popover);
    positionPopover(popover, triggerEl, minWidth);
    let lastWidth = typeof window !== "undefined" ? window.innerWidth : 0;
    const isTop = /* @__PURE__ */ __name(() => popoverStack[popoverStack.length - 1]?.popover === popover, "isTop");
    const onPointerDown = /* @__PURE__ */ __name((ev) => {
      if (!isTop()) return;
      if (popover.contains(ev.target) || triggerEl.contains(ev.target)) return;
      while (popoverStack.length > 0) {
        const top = popoverStack[popoverStack.length - 1];
        if (top.popover.contains(ev.target) || top.trigger.contains(ev.target)) break;
        closeActivePopover();
      }
    }, "onPointerDown");
    const onKeyDown = /* @__PURE__ */ __name((ev) => {
      if (!isTop()) return;
      if (typeof customKeyDown === "function") {
        const handled = customKeyDown(ev);
        if (handled) return;
      }
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        closeActivePopover({ restoreFocus: true });
      }
    }, "onKeyDown");
    const onScroll = /* @__PURE__ */ __name((ev) => {
      if (!isTop() || popover.contains(ev.target)) return;
      closeActivePopover();
    }, "onScroll");
    const onResize = /* @__PURE__ */ __name(() => {
      const curWidth = typeof window !== "undefined" ? window.innerWidth : lastWidth;
      if (Math.abs(curWidth - lastWidth) > 2) {
        closeActivePopover({ all: true });
        return;
      }
      if (popover.isConnected && triggerEl.isConnected) {
        positionPopover(popover, triggerEl, minWidth);
      }
    }, "onResize");
    const onViewportChange = /* @__PURE__ */ __name(() => {
      if (popover.isConnected && triggerEl.isConnected) {
        positionPopover(popover, triggerEl, minWidth);
      }
    }, "onViewportChange");
    const timerId = setTimeout(() => {
      document.addEventListener("pointerdown", onPointerDown, { capture: true, passive: true });
      document.addEventListener("keydown", onKeyDown, true);
      if (typeof window !== "undefined") {
        if (closeOnScroll) window.addEventListener("scroll", onScroll, { capture: true, passive: true });
        window.addEventListener("resize", onResize, { passive: true });
        window.visualViewport?.addEventListener("resize", onViewportChange, { passive: true });
        window.visualViewport?.addEventListener("scroll", onViewportChange, { passive: true });
      }
    }, 0);
    popoverStack.push({
      popover,
      trigger: triggerEl,
      cleanup: /* @__PURE__ */ __name(() => {
        clearTimeout(timerId);
        document.removeEventListener("pointerdown", onPointerDown, true);
        document.removeEventListener("keydown", onKeyDown, true);
        if (typeof window !== "undefined") {
          if (closeOnScroll) window.removeEventListener("scroll", onScroll, true);
          window.removeEventListener("resize", onResize);
          window.visualViewport?.removeEventListener("resize", onViewportChange);
          window.visualViewport?.removeEventListener("scroll", onViewportChange);
        }
        popover.remove();
        if (typeof onClose === "function") onClose();
      }, "cleanup")
    });
  }
  __name(mountPopover, "mountPopover");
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
  function openSelectPopover({
    triggerEl,
    getOptions,
    getValue,
    multiple = false,
    sortSelectedFirst = false,
    onChange,
    onCreateOption = null,
    header = "",
    emptyText = "No matches",
    emptyAllText = "",
    minWidth = 180,
    renderOption = null,
    onClose = null
  }) {
    const pop = document.createElement("div");
    pop.className = "tui-popover tui-select-popover";
    pop.setAttribute("role", "listbox");
    const searchInput = document.createElement("input");
    searchInput.type = "text";
    searchInput.className = "tui-select-search";
    searchInput.placeholder = header || "Search\u2026";
    searchInput.autocomplete = "off";
    pop.appendChild(searchInput);
    const menu = document.createElement("div");
    menu.className = "tui-select-menu tui-scroll";
    pop.appendChild(menu);
    let filtered = [];
    let hiIndex = -1;
    let adding = false;
    const getSelectedSet = /* @__PURE__ */ __name(() => {
      const v = typeof getValue === "function" ? getValue() : void 0;
      if (multiple) return new Set(Array.isArray(v) ? v : []);
      return new Set(typeof v === "string" && v ? [v] : v != null && v !== "" ? [v] : []);
    }, "getSelectedSet");
    const choose = /* @__PURE__ */ __name((opt) => {
      if (!opt) return;
      const selectedSet = getSelectedSet();
      if (multiple) {
        const next = new Set(selectedSet);
        if (next.has(opt.value)) next.delete(opt.value);
        else next.add(opt.value);
        if (typeof onChange === "function") onChange([...next]);
        renderMenu();
      } else {
        const next = selectedSet.has(opt.value) && emptyAllText ? "" : opt.value;
        closeActivePopover();
        if (typeof onChange === "function") onChange(next);
      }
    }, "choose");
    const createAndChoose = /* @__PURE__ */ __name(async (rawLabel) => {
      if (adding || typeof onCreateOption !== "function") return;
      const clean = String(rawLabel || "").trim();
      if (!clean) return;
      adding = true;
      try {
        const created = await onCreateOption(clean);
        searchInput.value = "";
        if (!created) return;
        const opt = typeof created === "object" ? created : { value: String(created), label: clean };
        const list = typeof getOptions === "function" ? getOptions() : [];
        if (Array.isArray(list) && !list.some((o) => o.value === opt.value)) {
          list.push(opt);
        }
        if (multiple) {
          const cur = Array.isArray(getValue?.()) ? getValue() : [];
          if (!cur.includes(opt.value) && typeof onChange === "function") onChange([...cur, opt.value]);
          renderMenu();
        } else {
          choose(opt);
        }
      } finally {
        adding = false;
      }
    }, "createAndChoose");
    const renderMenu = /* @__PURE__ */ __name(() => {
      menu.innerHTML = "";
      const options = (typeof getOptions === "function" ? getOptions() : []) || [];
      const selectedSet = getSelectedSet();
      const rawQ = searchInput.value.trim();
      const q = rawQ.toLowerCase();
      const matching = q ? options.filter((o) => String(o.label || "").toLowerCase().includes(q)) : [...options];
      filtered = sortSelectedFirst ? [...matching.filter((o) => selectedSet.has(o.value)), ...matching.filter((o) => !selectedSet.has(o.value))] : matching;
      if (hiIndex < 0 && !q) hiIndex = Math.max(0, filtered.findIndex((o) => selectedSet.has(o.value)));
      if (hiIndex >= filtered.length) hiIndex = Math.max(0, filtered.length - 1);
      const hasExact = q && options.some((o) => String(o.label || "").trim().toLowerCase() === q);
      const canCreate = Boolean(q && !hasExact && typeof onCreateOption === "function");
      if (filtered.length === 0 && !canCreate) {
        const empty = document.createElement("div");
        empty.className = "tui-select-empty";
        empty.textContent = options.length === 0 && emptyAllText ? emptyAllText : emptyText;
        menu.appendChild(empty);
        return;
      }
      filtered.forEach((opt, idx) => {
        const item = document.createElement("button");
        item.type = "button";
        const isCur = selectedSet.has(opt.value);
        const isHi = idx === hiIndex;
        item.className = `tui-popover-item${isCur ? " is-selected" : ""}${isHi ? " is-highlighted" : ""}`;
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", String(isCur));
        if (typeof renderOption === "function") {
          const customNode = renderOption(opt, isCur);
          if (customNode) item.appendChild(customNode);
        } else {
          item.innerHTML = `
					<span class="tui-popover-item-main">
						${opt.icon ? `<span class="tui-select-opt-icon">${renderIconHtml(opt.icon)}</span>` : ""}
						<span>${escapeHtml(opt.label)}</span>
					</span>
				`;
        }
        item.addEventListener("click", (clickEv) => {
          clickEv.preventDefault();
          clickEv.stopPropagation();
          choose(opt);
        });
        menu.appendChild(item);
      });
      if (canCreate) {
        const createItem = document.createElement("button");
        createItem.type = "button";
        const isCreateHi = hiIndex === filtered.length || filtered.length === 0;
        createItem.className = `tui-popover-item${isCreateHi ? " is-highlighted" : ""}`;
        createItem.innerHTML = `
				<span class="tui-popover-item-main">
					<span class="tui-select-opt-icon">${renderIconHtml("ti-plus")}</span>
					<span>Create "<strong>${escapeHtml(rawQ)}</strong>"</span>
				</span>
			`;
        createItem.addEventListener("click", (clickEv) => {
          clickEv.preventDefault();
          clickEv.stopPropagation();
          createAndChoose(rawQ);
        });
        menu.appendChild(createItem);
      }
    }, "renderMenu");
    const moveHighlight = /* @__PURE__ */ __name((delta) => {
      const options = (typeof getOptions === "function" ? getOptions() : []) || [];
      const q = searchInput.value.trim().toLowerCase();
      const hasExact = q && options.some((o) => String(o.label || "").trim().toLowerCase() === q);
      const canCreate = Boolean(q && !hasExact && typeof onCreateOption === "function");
      const totalItems = filtered.length + (canCreate ? 1 : 0);
      if (totalItems <= 0) return;
      hiIndex = (hiIndex + delta + totalItems) % totalItems;
      renderMenu();
      menu.children[hiIndex]?.scrollIntoView?.({ block: "nearest" });
    }, "moveHighlight");
    searchInput.addEventListener("input", () => {
      hiIndex = 0;
      renderMenu();
    });
    searchInput.addEventListener("keydown", (keyEv) => {
      const options = (typeof getOptions === "function" ? getOptions() : []) || [];
      const q = searchInput.value.trim().toLowerCase();
      const hasExact = q && options.some((o) => String(o.label || "").trim().toLowerCase() === q);
      const canCreate = Boolean(q && !hasExact && typeof onCreateOption === "function");
      if (keyEv.key === "ArrowDown") {
        keyEv.preventDefault();
        keyEv.stopPropagation();
        moveHighlight(1);
      } else if (keyEv.key === "ArrowUp") {
        keyEv.preventDefault();
        keyEv.stopPropagation();
        moveHighlight(-1);
      } else if (keyEv.key === "Enter") {
        keyEv.preventDefault();
        keyEv.stopPropagation();
        if (filtered[hiIndex]) choose(filtered[hiIndex]);
        else if (canCreate) createAndChoose(searchInput.value.trim());
      }
    });
    renderMenu();
    mountPopover(pop, triggerEl, {
      minWidth: Math.max(minWidth, 180),
      onClose,
      onKeyDown: /* @__PURE__ */ __name((ev) => {
        if (ev.key === "ArrowDown") {
          ev.preventDefault();
          ev.stopPropagation();
          moveHighlight(1);
          return true;
        }
        if (ev.key === "ArrowUp") {
          ev.preventDefault();
          ev.stopPropagation();
          moveHighlight(-1);
          return true;
        }
        if (ev.key === "Enter" && ev.target !== searchInput && filtered[hiIndex]) {
          ev.preventDefault();
          ev.stopPropagation();
          choose(filtered[hiIndex]);
          return true;
        }
        return false;
      }, "onKeyDown")
    });
    if (!isCoarsePointer()) requestAnimationFrame(() => searchInput.focus());
  }
  __name(openSelectPopover, "openSelectPopover");
  function createSelect({ value, options = [], onChange, onCreateOption = null, disabled = false, title = "", header = "", minWidth = 160 }) {
    let current = value;
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "tui-select-btn";
    if (disabled) trigger.disabled = true;
    if (title) trigger.title = title;
    const contentSpan = document.createElement("span");
    contentSpan.className = "tui-select-btn-label";
    const chevron = document.createElement("i");
    chevron.className = "ti ti-selector tui-select-chevron";
    chevron.setAttribute("aria-hidden", "true");
    trigger.append(contentSpan, chevron);
    const renderTrigger = /* @__PURE__ */ __name(() => {
      const found = options.find((o) => o.value === current) || (current == null ? options[0] : null);
      if (!found) {
        contentSpan.textContent = title || "Select\u2026";
        return;
      }
      if (current == null) current = found.value;
      contentSpan.innerHTML = found.icon ? `<span class="tui-select-opt-icon">${renderIconHtml(found.icon)}</span><span>${escapeHtml(found.label)}</span>` : escapeHtml(found.label);
    }, "renderTrigger");
    renderTrigger();
    trigger.addEventListener("click", (ev) => {
      if (disabled) return;
      ev.preventDefault();
      ev.stopPropagation();
      openSelectPopover({
        triggerEl: trigger,
        getOptions: /* @__PURE__ */ __name(() => options, "getOptions"),
        getValue: /* @__PURE__ */ __name(() => current, "getValue"),
        onChange: /* @__PURE__ */ __name((next) => {
          const changed = next !== current;
          current = next;
          renderTrigger();
          if (changed && typeof onChange === "function") onChange(current);
        }, "onChange"),
        onCreateOption,
        header: header || (title ? `Select ${title.toLowerCase()}` : "Select\u2026"),
        minWidth
      });
    });
    return {
      el: trigger,
      getValue: /* @__PURE__ */ __name(() => current, "getValue"),
      setValue: /* @__PURE__ */ __name((v) => {
        current = v;
        renderTrigger();
      }, "setValue")
    };
  }
  __name(createSelect, "createSelect");
  function createSearchableIconList({ getSelected, fallback, onPick }) {
    const searchInput = document.createElement("input");
    searchInput.type = "text";
    searchInput.className = "tui-icon-search";
    searchInput.placeholder = "Search icons\u2026";
    const list = document.createElement("div");
    list.className = "tui-icon-list tui-scroll";
    let matches = [];
    let hiIndex = 0;
    const renderList = /* @__PURE__ */ __name(() => {
      list.innerHTML = "";
      const q = searchInput.value.trim().toLowerCase();
      const selected = getSelected();
      matches = getSelectableIcons().filter(
        (item) => !q || item.label.toLowerCase().includes(q) || item.value.toLowerCase().includes(q) || item.keywords.includes(q)
      );
      if (hiIndex >= matches.length) hiIndex = Math.max(0, matches.length - 1);
      matches.forEach((item, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        const isCur = selected === item.value;
        const isHi = idx === hiIndex;
        btn.className = `tui-popover-item${isCur ? " is-selected" : ""}${isHi ? " is-highlighted" : ""}`;
        btn.innerHTML = `
				<span class="tui-popover-item-main">
					<span class="tui-select-opt-icon"><i class="ti ${escapeHtml(item.value)}" aria-hidden="true"></i></span>
					<span>${escapeHtml(item.label)}</span>
				</span>
			`;
        btn.addEventListener("click", (clickEv) => {
          clickEv.preventDefault();
          clickEv.stopPropagation();
          onPick(item.value);
        });
        list.appendChild(btn);
      });
      if (q && matches.length === 0) {
        const raw = searchInput.value.trim();
        if (isCustomIconToken(raw)) {
          const customBtn = document.createElement("button");
          customBtn.type = "button";
          customBtn.className = "tui-popover-item is-highlighted";
          customBtn.innerHTML = `
					<span class="tui-popover-item-main">
						<span class="tui-select-opt-icon">${renderIconHtml(raw, fallback)}</span>
						<span>Use "${escapeHtml(raw)}"</span>
					</span>
				`;
          customBtn.addEventListener("click", (clickEv) => {
            clickEv.preventDefault();
            clickEv.stopPropagation();
            onPick(raw);
          });
          list.appendChild(customBtn);
        } else {
          const empty = document.createElement("div");
          empty.className = "tui-select-empty";
          empty.textContent = "No matching icons";
          list.appendChild(empty);
        }
      }
    }, "renderList");
    searchInput.addEventListener("input", () => {
      hiIndex = 0;
      renderList();
    });
    searchInput.addEventListener("keydown", (keyEv) => {
      if (keyEv.key === "ArrowDown") {
        keyEv.preventDefault();
        keyEv.stopPropagation();
        if (matches.length > 0) {
          hiIndex = (hiIndex + 1) % matches.length;
          renderList();
          list.children[hiIndex]?.scrollIntoView?.({ block: "nearest" });
        }
      } else if (keyEv.key === "ArrowUp") {
        keyEv.preventDefault();
        keyEv.stopPropagation();
        if (matches.length > 0) {
          hiIndex = (hiIndex - 1 + matches.length) % matches.length;
          renderList();
          list.children[hiIndex]?.scrollIntoView?.({ block: "nearest" });
        }
      } else if (keyEv.key === "Enter") {
        keyEv.preventDefault();
        keyEv.stopPropagation();
        if (matches[hiIndex]) onPick(matches[hiIndex].value);
        else if (isCustomIconToken(searchInput.value)) onPick(searchInput.value.trim());
      }
    });
    renderList();
    return { searchInput, list };
  }
  __name(createSearchableIconList, "createSearchableIconList");
  function createColorIconPicker({
    color = "blue",
    icon = "",
    colors = DEFAULT_ENUM_COLORS,
    showColor = true,
    fallbackIcon = NEUTRAL_DEFAULT_ICON,
    title = "Change color & icon",
    onChange
  }) {
    let currentColor = colors.includes(color) ? color : colors[0];
    let currentIcon = String(icon || "").trim() || fallbackIcon;
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "tui-ci-btn";
    trigger.title = title;
    trigger.setAttribute("aria-label", title);
    const syncTrigger = /* @__PURE__ */ __name(() => {
      if (showColor) trigger.dataset.color = currentColor;
      else delete trigger.dataset.color;
      trigger.innerHTML = renderIconHtml(currentIcon, fallbackIcon);
    }, "syncTrigger");
    syncTrigger();
    trigger.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const pop = document.createElement("div");
      pop.className = "tui-popover tui-ci-popover";
      const pickIcon = /* @__PURE__ */ __name((nextIcon) => {
        const clean = String(nextIcon || "").trim() || fallbackIcon;
        const changed = clean !== currentIcon;
        currentIcon = clean;
        syncTrigger();
        closeActivePopover();
        if (changed && typeof onChange === "function") {
          onChange({ color: currentColor, icon: currentIcon });
        }
      }, "pickIcon");
      const { searchInput, list } = createSearchableIconList({
        getSelected: /* @__PURE__ */ __name(() => currentIcon, "getSelected"),
        fallback: fallbackIcon,
        onPick: pickIcon
      });
      pop.appendChild(searchInput);
      if (showColor) {
        const palette = document.createElement("div");
        palette.className = "tui-ci-palette";
        for (const c of colors) {
          const dot = document.createElement("button");
          dot.type = "button";
          dot.className = `tui-color-dot${c === currentColor ? " is-selected" : ""}`;
          dot.dataset.color = c;
          dot.title = c;
          dot.setAttribute("aria-label", c);
          dot.addEventListener("click", (clickEv) => {
            clickEv.preventDefault();
            clickEv.stopPropagation();
            if (c === currentColor) return;
            currentColor = c;
            syncTrigger();
            palette.querySelectorAll(".tui-color-dot").forEach((d) => {
              d.classList.toggle("is-selected", d.dataset.color === currentColor);
            });
            if (typeof onChange === "function") {
              onChange({ color: currentColor, icon: currentIcon });
            }
          });
          palette.appendChild(dot);
        }
        pop.appendChild(palette);
      }
      pop.appendChild(list);
      mountPopover(pop, trigger, { minWidth: 268 });
      if (!isCoarsePointer()) searchInput.focus();
    });
    return {
      el: trigger,
      getColor: /* @__PURE__ */ __name(() => currentColor, "getColor"),
      getIcon: /* @__PURE__ */ __name(() => currentIcon, "getIcon"),
      setValue: /* @__PURE__ */ __name(({ color: nextC, icon: nextI }) => {
        if (nextC && colors.includes(nextC)) currentColor = nextC;
        if (nextI !== void 0) currentIcon = String(nextI || "").trim() || fallbackIcon;
        syncTrigger();
      }, "setValue")
    };
  }
  __name(createColorIconPicker, "createColorIconPicker");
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
  function createIconPicker({ value = "", onChange, title = "Choose icon", fallback = NEUTRAL_DEFAULT_ICON }) {
    let current = String(value || "").trim() || fallback;
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "tui-icon-picker-btn";
    trigger.title = title;
    trigger.setAttribute("aria-label", title);
    const preview = document.createElement("span");
    preview.className = "tui-icon-picker-preview";
    const chevron = document.createElement("i");
    chevron.className = "ti ti-selector tui-select-chevron";
    chevron.setAttribute("aria-hidden", "true");
    trigger.append(preview, chevron);
    const renderPreview = /* @__PURE__ */ __name(() => {
      setIconContent(preview, current, fallback);
    }, "renderPreview");
    renderPreview();
    trigger.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const pop = document.createElement("div");
      pop.className = "tui-popover tui-icon-popover";
      const pickValue = /* @__PURE__ */ __name((nextVal) => {
        const clean = String(nextVal || "").trim() || fallback;
        const changed = clean !== current;
        current = clean;
        renderPreview();
        closeActivePopover();
        if (changed && typeof onChange === "function") onChange(current);
      }, "pickValue");
      const { searchInput, list } = createSearchableIconList({
        getSelected: /* @__PURE__ */ __name(() => current, "getSelected"),
        fallback,
        onPick: pickValue
      });
      pop.append(searchInput, list);
      mountPopover(pop, trigger, { minWidth: 256 });
      if (!isCoarsePointer()) searchInput.focus();
    });
    return {
      el: trigger,
      getValue: /* @__PURE__ */ __name(() => current || fallback, "getValue"),
      setValue: /* @__PURE__ */ __name((v) => {
        current = String(v || "").trim() || fallback;
        renderPreview();
      }, "setValue")
    };
  }
  __name(createIconPicker, "createIconPicker");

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

  // plugins/property-manager/src/sync.js
  function findMatchingFieldIndex(fields, globalProp) {
    if (!Array.isArray(fields) || !globalProp) return -1;
    const byId = fields.findIndex(
      (f) => f && f.active !== false && !BUILTIN_FIELD_IDS.has(f.id) && f.id === globalProp.fieldId
    );
    if (byId !== -1) return byId;
    const targetLabel = String(globalProp.label || "").trim().toLowerCase();
    return fields.findIndex(
      (f) => f && f.active !== false && !BUILTIN_FIELD_IDS.has(f.id) && f.type === globalProp.type && String(f.label || "").trim().toLowerCase() === targetLabel
    );
  }
  __name(findMatchingFieldIndex, "findMatchingFieldIndex");
  var ID_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  function deriveFreeFieldId(preferredId, takenIds) {
    const base = String(preferredId || "").trim();
    if (!takenIds.has(base)) return base;
    if (base.length >= 2) {
      for (const c of ID_ALPHABET) {
        const cand = base.slice(0, -1) + c;
        if (!takenIds.has(cand)) return cand;
      }
      for (const c1 of ID_ALPHABET) {
        for (const c2 of ID_ALPHABET) {
          const cand = base.slice(0, -2) + c1 + c2;
          if (!takenIds.has(cand)) return cand;
        }
      }
    }
    let suffix = 1;
    while (takenIds.has(`${base}_${suffix}`)) suffix++;
    return `${base}_${suffix}`;
  }
  __name(deriveFreeFieldId, "deriveFreeFieldId");
  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  __name(escapeRegex, "escapeRegex");
  function computeNextViewQuery(query, colName, oldFieldLabel, newFieldLabel, renamedChoices) {
    if (typeof query !== "string" || !query.trim()) return query;
    let nextQuery = query;
    const fieldLabelChanged = oldFieldLabel && newFieldLabel && oldFieldLabel !== newFieldLabel;
    if (fieldLabelChanged && colName) {
      const fieldPattern = new RegExp(
        `@${escapeRegex(colName)}\\.${escapeRegex(oldFieldLabel)}\\b`,
        "g"
      );
      nextQuery = nextQuery.replace(fieldPattern, `@${colName}.${newFieldLabel}`);
    }
    const activeFieldLabel = newFieldLabel || oldFieldLabel;
    if (activeFieldLabel && renamedChoices.length > 0) {
      const hasFieldRef = nextQuery.includes(`.${activeFieldLabel}`) || oldFieldLabel && nextQuery.includes(`.${oldFieldLabel}`);
      if (hasFieldRef) {
        for (const { oldLabel, newLabel } of renamedChoices) {
          if (!oldLabel || !newLabel || oldLabel === newLabel) continue;
          const quotedOld = `"${oldLabel}"`;
          const quotedNew = `"${newLabel}"`;
          if (nextQuery.includes(quotedOld)) {
            nextQuery = nextQuery.split(quotedOld).join(quotedNew);
          }
        }
      }
    }
    return nextQuery;
  }
  __name(computeNextViewQuery, "computeNextViewQuery");
  function reconcileChoices(existingChoices, globalChoices) {
    const localList = Array.isArray(existingChoices) ? existingChoices : [];
    const byId = /* @__PURE__ */ new Map();
    const byLowerLabel = /* @__PURE__ */ new Map();
    for (const c of localList) {
      if (!c || !c.id) continue;
      byId.set(c.id, c);
      const lower = String(c.label || "").trim().toLowerCase();
      if (lower && !byLowerLabel.has(lower)) {
        byLowerLabel.set(lower, c);
      }
    }
    const matchedLocalIds = /* @__PURE__ */ new Set();
    const nextChoices = [];
    const renamedChoices = [];
    let added = 0;
    let updated = 0;
    let archived = 0;
    for (const rawGlobal of globalChoices || []) {
      const g = normalizeChoice(rawGlobal);
      let local = byId.get(g.id);
      if (!local) {
        const byLabel = byLowerLabel.get(g.label.trim().toLowerCase());
        if (byLabel && !matchedLocalIds.has(byLabel.id)) {
          local = byLabel;
        }
      }
      if (local) {
        matchedLocalIds.add(local.id);
        const nextChoice = {
          id: local.id,
          label: g.label,
          color: g.color,
          icon: g.icon,
          active: g.active
        };
        if (local.label !== nextChoice.label || String(local.color || "") !== nextChoice.color || String(local.icon || "") !== nextChoice.icon || local.active !== false !== nextChoice.active) {
          updated++;
          if (local.label && local.label !== nextChoice.label) {
            renamedChoices.push({ oldLabel: local.label, newLabel: nextChoice.label });
          }
        }
        nextChoices.push(nextChoice);
      } else {
        added++;
        nextChoices.push({
          id: g.id,
          label: g.label,
          color: g.color,
          icon: g.icon,
          active: g.active
        });
      }
    }
    for (const local of localList) {
      if (!local || !local.id || matchedLocalIds.has(local.id)) continue;
      const wasActive = local.active !== false;
      if (wasActive) archived++;
      nextChoices.push({
        ...local,
        active: false
      });
    }
    return {
      choices: nextChoices,
      added,
      updated,
      archived,
      renamedChoices
    };
  }
  __name(reconcileChoices, "reconcileChoices");
  function choicesEqual(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b)) return a === b;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      const y = b[i];
      if (x.id !== y.id || x.label !== y.label || String(x.color || "") !== String(y.color || "") || String(x.icon || "") !== String(y.icon || "") || x.active !== false !== (y.active !== false)) {
        return false;
      }
    }
    return true;
  }
  __name(choicesEqual, "choicesEqual");
  function inspectCollectionField(collectionConfig, globalProp, { addIfMissing = true } = {}) {
    const fields = Array.isArray(collectionConfig?.fields) ? collectionConfig.fields : [];
    const idx = findMatchingFieldIndex(fields, globalProp);
    const summary = {
      addedField: false,
      updatedField: false,
      choicesAdded: 0,
      choicesUpdated: 0,
      choicesArchived: 0,
      viewsUpdated: 0
    };
    if (idx === -1) {
      if (addIfMissing) {
        summary.addedField = true;
        if (globalProp.type === "choice") {
          summary.choicesAdded = (globalProp.choices || []).length;
        }
      }
      return {
        idx: -1,
        changed: Boolean(addIfMissing),
        status: "missing_field",
        nextField: null,
        renamedChoices: [],
        oldLabel: "",
        summary
      };
    }
    const existing = fields[idx];
    const oldLabel = existing.label;
    const nextField = { ...existing };
    nextField.label = globalProp.label;
    nextField.icon = globalProp.icon;
    nextField.many = Boolean(globalProp.many);
    nextField.active = true;
    if (globalProp.type === "record") {
      if (globalProp.filterColGuid) nextField.filter_colguid = globalProp.filterColGuid;
      else delete nextField.filter_colguid;
    }
    if (globalProp.type === "number") {
      if (globalProp.numberFormat) nextField.number_format = globalProp.numberFormat;
      else delete nextField.number_format;
    }
    let renamedChoices = [];
    let choicesDiffer = false;
    if (globalProp.type === "choice" && existing.type === "choice") {
      const rec = reconcileChoices(existing.choices, globalProp.choices);
      nextField.choices = rec.choices;
      summary.choicesAdded = rec.added;
      summary.choicesUpdated = rec.updated;
      summary.choicesArchived = rec.archived;
      renamedChoices = rec.renamedChoices;
      choicesDiffer = !choicesEqual(existing.choices, nextField.choices);
    }
    const fieldChanged = existing.label !== nextField.label || String(existing.icon || "") !== String(nextField.icon || "") || Boolean(existing.many) !== Boolean(nextField.many) || existing.active !== false !== true || globalProp.type === "record" && String(existing.filter_colguid || "") !== String(nextField.filter_colguid || "") || globalProp.type === "number" && String(existing.number_format || "") !== String(nextField.number_format || "") || choicesDiffer;
    if (fieldChanged) {
      summary.updatedField = true;
    }
    if (globalProp.updateViewQueries !== false && Array.isArray(collectionConfig?.views)) {
      const colName = String(collectionConfig.name || "").trim();
      for (const view of collectionConfig.views) {
        if (!view || typeof view.query !== "string" || !view.query.trim()) continue;
        const nextQuery = computeNextViewQuery(
          view.query,
          colName,
          oldLabel,
          globalProp.label,
          renamedChoices
        );
        if (nextQuery !== view.query) summary.viewsUpdated++;
      }
    }
    const changed = fieldChanged || summary.viewsUpdated > 0;
    return {
      idx,
      changed,
      status: changed ? "out_of_sync" : "synced",
      nextField,
      renamedChoices,
      oldLabel,
      summary
    };
  }
  __name(inspectCollectionField, "inspectCollectionField");
  function applyGlobalPropertyToCollectionConfig(collectionConfig, globalProp, { addIfMissing = true } = {}) {
    const inspection = inspectCollectionField(collectionConfig, globalProp, { addIfMissing });
    if (!inspection.changed) {
      return {
        changed: false,
        status: inspection.status,
        config: collectionConfig,
        summary: inspection.summary
      };
    }
    const nextConfig = JSON.parse(JSON.stringify(collectionConfig || {}));
    if (!Array.isArray(nextConfig.fields)) nextConfig.fields = [];
    if (inspection.idx === -1) {
      const takenIds = new Set(nextConfig.fields.map((f) => f?.id).filter(Boolean));
      const safeFieldId = deriveFreeFieldId(globalProp.fieldId, takenIds);
      const newField = {
        id: safeFieldId,
        label: globalProp.label,
        type: globalProp.type,
        icon: globalProp.icon,
        active: true,
        many: Boolean(globalProp.many),
        read_only: false
      };
      if (globalProp.type === "choice") {
        newField.choices = (globalProp.choices || []).map((c) => normalizeChoice(c));
      }
      if (globalProp.type === "record" && globalProp.filterColGuid) {
        newField.filter_colguid = globalProp.filterColGuid;
      }
      if (globalProp.type === "number" && globalProp.numberFormat) {
        newField.number_format = globalProp.numberFormat;
      }
      nextConfig.fields.push(newField);
      return {
        changed: true,
        status: "missing_field",
        config: nextConfig,
        summary: inspection.summary
      };
    }
    if (inspection.summary.updatedField && inspection.nextField) {
      nextConfig.fields[inspection.idx] = inspection.nextField;
    }
    if (inspection.summary.viewsUpdated > 0 && Array.isArray(nextConfig.views)) {
      const colName = String(nextConfig.name || "").trim();
      for (const view of nextConfig.views) {
        if (!view || typeof view.query !== "string" || !view.query.trim()) continue;
        view.query = computeNextViewQuery(
          view.query,
          colName,
          inspection.oldLabel,
          globalProp.label,
          inspection.renamedChoices
        );
      }
    }
    return {
      changed: true,
      status: "out_of_sync",
      config: nextConfig,
      summary: inspection.summary
    };
  }
  __name(applyGlobalPropertyToCollectionConfig, "applyGlobalPropertyToCollectionConfig");
  function inspectPropertySyncStatus(collections, globalProp) {
    const map = /* @__PURE__ */ new Map();
    for (const col of collections || []) {
      const res = inspectCollectionField(col.config, globalProp, { addIfMissing: true });
      map.set(col.guid, {
        status: res.status,
        changed: res.changed,
        summary: res.summary
      });
    }
    return map;
  }
  __name(inspectPropertySyncStatus, "inspectPropertySyncStatus");
  function buildBatchedSyncPlan(collections, globalProps) {
    const colByGuid = new Map((collections || []).map((c) => [c.guid, c]));
    const workingConfigs = /* @__PURE__ */ new Map();
    const appliedByCol = /* @__PURE__ */ new Map();
    for (const prop of globalProps || []) {
      if (!prop || prop.archived) continue;
      for (const colGuid of prop.collections || []) {
        const col = colByGuid.get(colGuid);
        if (!col) continue;
        const currentConfig = workingConfigs.get(colGuid) || col.config;
        const res = applyGlobalPropertyToCollectionConfig(currentConfig, prop, {
          addIfMissing: true
        });
        if (res.changed) {
          workingConfigs.set(colGuid, res.config);
          if (!appliedByCol.has(colGuid)) appliedByCol.set(colGuid, []);
          appliedByCol.get(colGuid).push(prop.label);
        }
      }
    }
    const plan = [];
    for (const [guid, nextConfig] of workingConfigs.entries()) {
      const col = colByGuid.get(guid);
      plan.push({
        guid,
        name: col?.name || nextConfig.name || guid,
        nextConfig,
        appliedProps: appliedByCol.get(guid) || []
      });
    }
    return plan;
  }
  __name(buildBatchedSyncPlan, "buildBatchedSyncPlan");
  function formatSyncSummary(summary) {
    if (!summary) return "";
    if (summary.addedField) {
      return summary.choicesAdded > 0 ? `Add field (${summary.choicesAdded} ${summary.choicesAdded === 1 ? "option" : "options"})` : "Add field";
    }
    const parts = [];
    if (summary.choicesAdded > 0) {
      parts.push(`+${summary.choicesAdded} ${summary.choicesAdded === 1 ? "option" : "options"}`);
    }
    if (summary.choicesUpdated > 0) {
      parts.push(`${summary.choicesUpdated} updated`);
    }
    if (summary.choicesArchived > 0) {
      parts.push(`${summary.choicesArchived} archived`);
    }
    if (summary.viewsUpdated > 0) {
      parts.push(`${summary.viewsUpdated} ${summary.viewsUpdated === 1 ? "view" : "views"}`);
    }
    if (parts.length === 0 && summary.updatedField) {
      parts.push("Settings / order updated");
    }
    return parts.join(" \xB7 ");
  }
  __name(formatSyncSummary, "formatSyncSummary");
  function pullFromCollectionField(globalProp, collectionConfig) {
    const fields = Array.isArray(collectionConfig?.fields) ? collectionConfig.fields : [];
    const idx = findMatchingFieldIndex(fields, globalProp);
    if (idx === -1) {
      return { found: false, nextProp: globalProp };
    }
    const src = fields[idx];
    const nextProp = {
      ...globalProp,
      label: String(src.label || globalProp.label).trim() || globalProp.label,
      icon: String(src.icon || "").trim() || globalProp.icon,
      many: Boolean(src.many)
    };
    if (globalProp.type === "record") {
      nextProp.filterColGuid = String(src.filter_colguid || "").trim();
    }
    if (globalProp.type === "number") {
      nextProp.numberFormat = String(src.number_format || "").trim();
    }
    if (globalProp.type === "choice" && src.type === "choice") {
      const pulled = (Array.isArray(src.choices) ? src.choices : []).map(normalizeChoice);
      const seenIds = new Set(pulled.map((c) => c.id));
      const seenLabels = new Set(pulled.map((c) => c.label.trim().toLowerCase()));
      for (const prev of globalProp.choices || []) {
        if (prev.active !== false) continue;
        if (seenIds.has(prev.id) || seenLabels.has(prev.label.trim().toLowerCase())) continue;
        pulled.push(normalizeChoice(prev));
      }
      nextProp.choices = pulled;
    }
    return { found: true, nextProp };
  }
  __name(pullFromCollectionField, "pullFromCollectionField");

  // plugins/property-manager/src/styles.js
  var GLOBAL_PROPS_STYLE_ID = "tgp-plugin-styles";
  function buildGlobalPropertiesCSS() {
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
  __name(buildGlobalPropertiesCSS, "buildGlobalPropertiesCSS");
  function ensureGlobalPropertiesStyles(ui) {
    const css = buildGlobalPropertiesCSS();
    if (typeof document !== "undefined") {
      let el = document.getElementById(GLOBAL_PROPS_STYLE_ID);
      if (!el) {
        el = document.createElement("style");
        el.id = GLOBAL_PROPS_STYLE_ID;
        document.head.appendChild(el);
      }
      if (el.textContent !== css) el.textContent = css;
      return;
    }
    ui?.injectCSS?.(css);
  }
  __name(ensureGlobalPropertiesStyles, "ensureGlobalPropertiesStyles");

  // plugins/property-manager/src/templates.js
  function globalPropertyToTemplateField(prop) {
    const out = {
      id: prop.fieldId || generateStableId("F", 14),
      label: prop.label,
      type: prop.type,
      icon: prop.icon || defaultIconForType(prop.type),
      many: Boolean(prop.many),
      active: true,
      read_only: false
    };
    if (prop.type === "choice") {
      out.choices = (prop.choices || []).map(normalizeChoice);
    }
    if (prop.type === "record" && prop.filterColGuid) {
      out.filter_colguid = prop.filterColGuid;
    }
    if (prop.type === "number" && prop.numberFormat) {
      out.number_format = prop.numberFormat;
    }
    return out;
  }
  __name(globalPropertyToTemplateField, "globalPropertyToTemplateField");
  function collectAvailablePropertiesForTemplates(managedProperties = [], discoveredProperties = []) {
    const byKey = /* @__PURE__ */ new Map();
    for (const p of managedProperties) {
      if (!p || p.archived) continue;
      const key = `${String(p.label || "").trim().toLowerCase()}::${p.type}`;
      if (byKey.has(key)) continue;
      byKey.set(key, {
        key,
        field: globalPropertyToTemplateField(p),
        isManaged: true,
        colCount: (p.collections || []).length
      });
    }
    for (const d of discoveredProperties) {
      if (!d?.mergedProperty) continue;
      const p = d.mergedProperty;
      const key = `${String(p.label || "").trim().toLowerCase()}::${p.type}`;
      if (byKey.has(key)) continue;
      byKey.set(key, {
        key,
        field: globalPropertyToTemplateField(p),
        isManaged: false,
        colCount: (d.collections || []).length
      });
    }
    return [...byKey.values()].sort(
      (a, b) => a.field.label.localeCompare(b.field.label, void 0, { sensitivity: "base" })
    );
  }
  __name(collectAvailablePropertiesForTemplates, "collectAvailablePropertiesForTemplates");
  function createTemplateFromFields(name, fields, options = {}) {
    return normalizeTemplate({
      id: generateStableId("TPL", 10),
      name: String(name || "Untitled Template").trim() || "Untitled Template",
      icon: options.icon || "ti-folder",
      fields: JSON.parse(JSON.stringify(fields || []))
    });
  }
  __name(createTemplateFromFields, "createTemplateFromFields");
  function planTemplateApply(template, collectionConfig) {
    const existingFields = Array.isArray(collectionConfig?.fields) ? collectionConfig.fields : [];
    const liveLabels = new Set(
      existingFields.filter((f) => f && f.active !== false).map((f) => String(f.label || "").trim().toLowerCase())
    );
    const takenIds = new Set(existingFields.map((f) => f?.id).filter(Boolean));
    const byId = new Map(existingFields.filter((f) => f?.id).map((f) => [f.id, f]));
    const toAdd = [];
    const skipped = [];
    const reided = [];
    for (const rawField of template?.fields || []) {
      if (!rawField || !rawField.label) continue;
      const normLabel = String(rawField.label).trim().toLowerCase();
      if (liveLabels.has(normLabel)) {
        skipped.push({ label: rawField.label, reason: "Already exists" });
        continue;
      }
      let fieldCopy = JSON.parse(JSON.stringify(rawField));
      fieldCopy.active = true;
      if (takenIds.has(fieldCopy.id)) {
        const existing = byId.get(fieldCopy.id);
        if (existing && existing.active !== false) {
          skipped.push({
            label: rawField.label,
            reason: `ID already used by "${existing.label}"`
          });
          continue;
        }
        const freeId = deriveFreeFieldId(fieldCopy.id, takenIds);
        reided.push({ label: rawField.label, oldId: fieldCopy.id, newId: freeId });
        fieldCopy.id = freeId;
      }
      toAdd.push(fieldCopy);
      liveLabels.add(normLabel);
      takenIds.add(fieldCopy.id);
    }
    return { toAdd, skipped, reided };
  }
  __name(planTemplateApply, "planTemplateApply");
  function applyTemplateToCollectionConfig(template, collectionConfig) {
    const plan = planTemplateApply(template, collectionConfig);
    if (plan.toAdd.length === 0) {
      return {
        changed: false,
        config: collectionConfig,
        addedCount: 0,
        skippedCount: plan.skipped.length
      };
    }
    const nextConfig = JSON.parse(JSON.stringify(collectionConfig || {}));
    if (!Array.isArray(nextConfig.fields)) nextConfig.fields = [];
    nextConfig.fields.push(...plan.toAdd);
    return {
      changed: true,
      config: nextConfig,
      addedCount: plan.toAdd.length,
      skippedCount: plan.skipped.length
    };
  }
  __name(applyTemplateToCollectionConfig, "applyTemplateToCollectionConfig");

  // plugins/property-manager/src/rearrange.js
  function getOrderableFields(collectionConfig) {
    const fields = Array.isArray(collectionConfig?.fields) ? collectionConfig.fields : [];
    return fields.filter(
      (f) => f && f.id && f.active !== false && !BUILTIN_FIELD_IDS.has(f.id)
    );
  }
  __name(getOrderableFields, "getOrderableFields");
  function reorderCollectionFields(collectionConfig, orderedIds) {
    const liveFields = Array.isArray(collectionConfig?.fields) ? collectionConfig.fields : [];
    const orderable = getOrderableFields(collectionConfig);
    const orderableIds = new Set(orderable.map((f) => f.id));
    const currentOrder = orderable.map((f) => f.id);
    const byId = new Map(orderable.map((f) => [f.id, f]));
    const spine = [];
    const placedInSpine = /* @__PURE__ */ new Set();
    for (const id of orderedIds || []) {
      if (!byId.has(id) || placedInSpine.has(id)) continue;
      spine.push(byId.get(id));
      placedInSpine.add(id);
    }
    for (const f of orderable) {
      if (!placedInSpine.has(f.id)) {
        spine.push(f);
        placedInSpine.add(f.id);
      }
    }
    const nextOrder = spine.map((f) => f.id);
    const sameOrder = currentOrder.length === nextOrder.length && currentOrder.every((id, idx) => id === nextOrder[idx]);
    if (sameOrder) {
      return { changed: false, config: collectionConfig };
    }
    const anchored = [];
    let seenOrderable = 0;
    for (const f of liveFields) {
      if (orderableIds.has(f?.id)) {
        seenOrderable++;
      } else {
        anchored.push({ field: f, after: seenOrderable });
      }
    }
    const rebuilt = [];
    let placed = 0;
    const drain = /* @__PURE__ */ __name(() => {
      while (anchored.length > 0 && anchored[0].after <= placed) {
        rebuilt.push(anchored.shift().field);
      }
    }, "drain");
    drain();
    for (const f of spine) {
      rebuilt.push(f);
      placed++;
      drain();
    }
    for (const rem of anchored) {
      rebuilt.push(rem.field);
    }
    const nextConfig = { ...collectionConfig, fields: JSON.parse(JSON.stringify(rebuilt)) };
    return { changed: true, config: nextConfig };
  }
  __name(reorderCollectionFields, "reorderCollectionFields");

  // plugins/property-manager/src/extra-tabs.js
  function createSelectableChip({
    selected = false,
    icon = "",
    fallbackIcon = NEUTRAL_DEFAULT_ICON,
    label = "",
    badgeText = "",
    badgeClass = "",
    title = "",
    onClick
  }) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `tgp-col-chip${selected ? " is-linked" : ""}`;
    if (title) chip.title = title;
    const pillHtml = badgeText ? `<span class="tgp-pill${badgeClass ? ` ${badgeClass}` : ""}">${escapeHtml(badgeText)}</span>` : "";
    chip.innerHTML = `
		<span class="tgp-col-check" aria-hidden="true">${selected ? '<i class="ti ti-check"></i>' : ""}</span>
		<span class="tgp-col-main">
			${renderIconHtml(icon, fallbackIcon)}
			<span class="tgp-col-name">${escapeHtml(label)}</span>
		</span>
		${pillHtml}
	`;
    if (onClick) chip.addEventListener("click", onClick);
    return chip;
  }
  __name(createSelectableChip, "createSelectableChip");
  function createConfirmDeleteButton({
    confirming = false,
    title = "Delete permanently",
    confirmLabel = "Confirm delete",
    onArm,
    onConfirm
  }) {
    if (confirming) {
      return createButton({
        label: confirmLabel,
        variant: "danger",
        onClick: onConfirm
      });
    }
    return createIconButton({
      icon: "ti-trash",
      title,
      onClick: onArm
    });
  }
  __name(createConfirmDeleteButton, "createConfirmDeleteButton");
  function createExtraTabRenderers({
    draft,
    colSnapshots,
    getDiscovered,
    markDirty,
    refreshLiveSnapshot,
    onToast
  }) {
    let newTplName = "";
    let newTplFilter = "";
    let selectedNewTplKeys = /* @__PURE__ */ new Set();
    let activeApplyTplId = null;
    let activeEditTplId = null;
    let editTplFilter = "";
    let applyTargetGuids = /* @__PURE__ */ new Set();
    let confirmDeleteTplId = null;
    let applyingTemplate = false;
    let rearrangeColGuid = colSnapshots[0]?.guid || "";
    let rearrangeDraftOrder = null;
    let savingOrder = false;
    let defColGuid = colSnapshots[0]?.guid || "";
    let defFieldId = "";
    let defValue = "";
    const getFieldsForCollection = /* @__PURE__ */ __name((colGuid) => {
      const col = colSnapshots.find((c) => c.guid === colGuid);
      if (!col) return [];
      return (col.config?.fields || []).filter(
        (f) => f && f.id && f.active !== false && !BUILTIN_FIELD_IDS.has(f.id) && SUPPORTED_FIELD_TYPES.some((t) => t.value === f.type)
      );
    }, "getFieldsForCollection");
    const renderTemplatesPage = /* @__PURE__ */ __name((container, ctx) => {
      container.appendChild(
        createPageHeader(
          "Property Templates",
          "Reusable property sets you can apply to any collection."
        )
      );
      const discovered = typeof getDiscovered === "function" ? getDiscovered() : discoverSharedProperties(colSnapshots, draft.properties);
      const available = collectAvailablePropertiesForTemplates(draft.properties, discovered);
      const createSec = document.createElement("div");
      createSec.className = "tgp-section";
      const createHead = document.createElement("div");
      createHead.className = "tgp-section-head";
      const createTitle = document.createElement("span");
      createTitle.className = "tgp-section-title";
      const clearSelBtn = createButton({
        label: "Clear selection",
        variant: "ghost",
        onClick: /* @__PURE__ */ __name(() => {
          selectedNewTplKeys.clear();
          syncCreateControls();
          renderAvailableGrid();
        }, "onClick")
      });
      createHead.append(createTitle, clearSelBtn);
      createSec.appendChild(createHead);
      let saveBtn = null;
      let renderAvailableGrid = /* @__PURE__ */ __name(() => {
      }, "renderAvailableGrid");
      const syncCreateControls = /* @__PURE__ */ __name(() => {
        createTitle.textContent = `New Template (${selectedNewTplKeys.size} selected)`;
        clearSelBtn.style.display = selectedNewTplKeys.size > 0 ? "" : "none";
        if (saveBtn) {
          saveBtn.textContent = selectedNewTplKeys.size > 0 ? `Save Template (${selectedNewTplKeys.size})` : "Save Template";
          saveBtn.disabled = selectedNewTplKeys.size === 0;
        }
      }, "syncCreateControls");
      if (available.length === 0) {
        syncCreateControls();
        createSec.appendChild(createEmptyHint("No properties available yet. Create or import properties first."));
      } else {
        const createBar = document.createElement("div");
        createBar.className = "tgp-inline-bar";
        createBar.style.marginBottom = "8px";
        const nameInput = document.createElement("input");
        nameInput.type = "text";
        nameInput.className = "tui-input";
        nameInput.style.flex = "1 1 200px";
        nameInput.value = newTplName;
        nameInput.placeholder = "Template name";
        nameInput.addEventListener("input", () => {
          newTplName = nameInput.value;
        });
        const filterInput = document.createElement("input");
        filterInput.type = "text";
        filterInput.className = "tui-input";
        filterInput.style.flex = "1 1 180px";
        filterInput.value = newTplFilter;
        filterInput.placeholder = "Filter properties\u2026";
        saveBtn = createButton({
          label: "Save Template",
          variant: "primary",
          onClick: /* @__PURE__ */ __name(() => {
            const pickedFields = available.filter((a) => selectedNewTplKeys.has(a.key)).map((a) => a.field);
            if (pickedFields.length === 0) {
              onToast?.("Select at least one property for the template.");
              return;
            }
            const tplName = newTplName.trim() || `Template ${draft.templates.length + 1}`;
            const tpl = createTemplateFromFields(tplName, pickedFields);
            draft.templates.push(tpl);
            newTplName = "";
            newTplFilter = "";
            selectedNewTplKeys.clear();
            activeApplyTplId = tpl.id;
            activeEditTplId = null;
            applyTargetGuids = /* @__PURE__ */ new Set();
            markDirty();
            onToast?.(`Saved template "${tpl.name}" (${tpl.fields.length} properties).`);
            ctx.rerender();
          }, "onClick")
        });
        syncCreateControls();
        nameInput.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" && selectedNewTplKeys.size > 0) {
            ev.preventDefault();
            saveBtn.click();
          }
        });
        createBar.append(nameInput, filterInput, saveBtn);
        createSec.appendChild(createBar);
        const pickerGrid = document.createElement("div");
        pickerGrid.className = "tgp-col-grid tgp-tpl-picker-grid tui-scroll";
        createSec.appendChild(pickerGrid);
        renderAvailableGrid = /* @__PURE__ */ __name(() => {
          const prevScroll = pickerGrid.scrollTop;
          pickerGrid.innerHTML = "";
          const q = newTplFilter.trim().toLowerCase();
          const list2 = q ? available.filter((a) => a.field.label.toLowerCase().includes(q) || a.field.type.toLowerCase().includes(q)) : available;
          if (list2.length === 0) {
            pickerGrid.appendChild(createEmptyHint("No matching properties."));
            return;
          }
          for (const item of list2) {
            const isSel = selectedNewTplKeys.has(item.key);
            const typeInfo = SUPPORTED_FIELD_TYPES.find((t) => t.value === item.field.type);
            pickerGrid.appendChild(
              createSelectableChip({
                selected: isSel,
                icon: item.field.icon,
                fallbackIcon: NEUTRAL_DEFAULT_ICON,
                label: item.field.label,
                badgeText: typeInfo?.label || item.field.type,
                onClick: /* @__PURE__ */ __name(() => {
                  if (selectedNewTplKeys.has(item.key)) selectedNewTplKeys.delete(item.key);
                  else selectedNewTplKeys.add(item.key);
                  syncCreateControls();
                  renderAvailableGrid();
                }, "onClick")
              })
            );
          }
          pickerGrid.scrollTop = prevScroll;
        }, "renderAvailableGrid");
        filterInput.addEventListener("input", () => {
          newTplFilter = filterInput.value;
          renderAvailableGrid();
        });
        renderAvailableGrid();
      }
      container.appendChild(createSec);
      const listSec = document.createElement("div");
      listSec.className = "tgp-section";
      listSec.innerHTML = `<div class="tgp-section-head"><span class="tgp-section-title">Saved Templates (${draft.templates.length})</span></div>`;
      if (draft.templates.length === 0) {
        listSec.appendChild(
          createEmptyHint("No templates yet.")
        );
        container.appendChild(listSec);
        return;
      }
      const list = document.createElement("div");
      list.className = "tgp-discover-list";
      for (const tpl of draft.templates) {
        const card = document.createElement("div");
        card.className = "tgp-tpl-card";
        const top = document.createElement("div");
        top.className = "tgp-tpl-head";
        const left = document.createElement("div");
        left.className = "tgp-discover-left";
        const iconEl = document.createElement("span");
        iconEl.className = "tgp-discover-icon";
        iconEl.innerHTML = renderIconHtml(tpl.icon, "ti-folder");
        const metaEl = document.createElement("div");
        metaEl.className = "tgp-discover-meta tgp-tpl-meta";
        const nameIn = document.createElement("input");
        nameIn.type = "text";
        nameIn.className = "tui-input tui-input-inline tgp-tpl-name-input";
        nameIn.value = tpl.name;
        nameIn.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            nameIn.blur();
          }
        });
        nameIn.addEventListener("change", () => {
          const clean = nameIn.value.trim();
          if (clean && clean !== tpl.name) {
            tpl.name = clean;
            markDirty();
          } else {
            nameIn.value = tpl.name;
          }
        });
        const subEl = document.createElement("div");
        subEl.className = "tgp-discover-sub tgp-tpl-sub";
        subEl.textContent = `${tpl.fields.length} ${tpl.fields.length === 1 ? "property" : "properties"}`;
        metaEl.append(nameIn, subEl);
        left.append(iconEl, metaEl);
        const right = document.createElement("div");
        right.className = "tgp-discover-right";
        const isEditing = activeEditTplId === tpl.id;
        right.appendChild(
          createButton({
            label: isEditing ? "Done editing" : "Edit fields",
            variant: "ghost",
            onClick: /* @__PURE__ */ __name(() => {
              if (isEditing) {
                activeEditTplId = null;
                editTplFilter = "";
              } else {
                activeEditTplId = tpl.id;
                activeApplyTplId = null;
                editTplFilter = "";
              }
              ctx.rerender();
            }, "onClick")
          })
        );
        const isApplying = activeApplyTplId === tpl.id;
        right.appendChild(
          createButton({
            label: isApplying ? "Close" : "Apply\u2026",
            variant: isApplying ? "ghost" : "default",
            onClick: /* @__PURE__ */ __name(() => {
              if (isApplying) {
                activeApplyTplId = null;
                applyTargetGuids = /* @__PURE__ */ new Set();
              } else {
                activeApplyTplId = tpl.id;
                activeEditTplId = null;
                applyTargetGuids = /* @__PURE__ */ new Set();
              }
              ctx.rerender();
            }, "onClick")
          })
        );
        right.appendChild(
          createConfirmDeleteButton({
            confirming: confirmDeleteTplId === tpl.id,
            title: "Delete template",
            onArm: /* @__PURE__ */ __name(() => {
              confirmDeleteTplId = tpl.id;
              ctx.rerender();
            }, "onArm"),
            onConfirm: /* @__PURE__ */ __name(() => {
              draft.templates = draft.templates.filter((t) => t.id !== tpl.id);
              if (activeApplyTplId === tpl.id) activeApplyTplId = null;
              confirmDeleteTplId = null;
              markDirty();
              ctx.rerender();
            }, "onConfirm")
          })
        );
        top.append(left, right);
        card.appendChild(top);
        const pillsWrap = document.createElement("div");
        pillsWrap.className = "tgp-tpl-fields";
        for (const f of tpl.fields) {
          const pill = document.createElement("span");
          pill.className = "tgp-tpl-pill";
          pill.innerHTML = `${renderIconHtml(f.icon, NEUTRAL_DEFAULT_ICON)}<span>${escapeHtml(f.label)}</span>`;
          const rmBtn = document.createElement("button");
          rmBtn.type = "button";
          rmBtn.className = "tgp-tpl-pill-rm";
          rmBtn.title = `Remove ${f.label} from template`;
          rmBtn.textContent = "\xD7";
          rmBtn.addEventListener("click", () => {
            tpl.fields = tpl.fields.filter((x) => x.id !== f.id);
            markDirty();
            ctx.rerender();
          });
          pill.appendChild(rmBtn);
          pillsWrap.appendChild(pill);
        }
        card.appendChild(pillsWrap);
        if (isEditing) {
          const editBox = document.createElement("div");
          editBox.className = "tgp-tpl-apply";
          const editHead = document.createElement("div");
          editHead.className = "tgp-inline-bar";
          editHead.style.marginBottom = "8px";
          const editSearch = document.createElement("input");
          editSearch.type = "text";
          editSearch.className = "tui-input";
          editSearch.style.flex = "1";
          editSearch.value = editTplFilter;
          editSearch.placeholder = "Search properties to add or remove\u2026";
          editHead.appendChild(editSearch);
          editBox.appendChild(editHead);
          const editGrid = document.createElement("div");
          editGrid.className = "tgp-col-grid tgp-tpl-picker-grid tui-scroll";
          editBox.appendChild(editGrid);
          const renderEditGrid = /* @__PURE__ */ __name(() => {
            editGrid.innerHTML = "";
            const q = editTplFilter.trim().toLowerCase();
            const list2 = q ? available.filter((a) => a.field.label.toLowerCase().includes(q) || a.field.type.toLowerCase().includes(q)) : available;
            const existingKeys = new Set(
              tpl.fields.map((f) => `${String(f.label || "").trim().toLowerCase()}::${f.type}`)
            );
            for (const item of list2) {
              const hasField = existingKeys.has(item.key);
              const typeInfo = SUPPORTED_FIELD_TYPES.find((t) => t.value === item.field.type);
              const chip = createSelectableChip({
                selected: hasField,
                icon: item.field.icon,
                fallbackIcon: NEUTRAL_DEFAULT_ICON,
                label: item.field.label,
                badgeText: typeInfo?.label || item.field.type,
                onClick: /* @__PURE__ */ __name(() => {
                  if (hasField) {
                    tpl.fields = tpl.fields.filter(
                      (f) => `${String(f.label || "").trim().toLowerCase()}::${f.type}` !== item.key
                    );
                  } else {
                    tpl.fields.push(JSON.parse(JSON.stringify(item.field)));
                  }
                  markDirty();
                  ctx.rerender();
                }, "onClick")
              });
              editGrid.appendChild(chip);
            }
          }, "renderEditGrid");
          editSearch.addEventListener("input", () => {
            editTplFilter = editSearch.value;
            renderEditGrid();
          });
          renderEditGrid();
          card.appendChild(editBox);
        }
        if (isApplying) {
          const applyBox = document.createElement("div");
          applyBox.className = "tgp-tpl-apply";
          const applyHead = document.createElement("div");
          applyHead.className = "tgp-section-head";
          applyHead.innerHTML = '<span class="tgp-section-title">Select target collections</span>';
          const selectedCount = applyTargetGuids.size;
          const applyBtn = createButton({
            label: applyingTemplate ? "Applying\u2026" : selectedCount > 0 ? `Apply to ${selectedCount} ${selectedCount === 1 ? "collection" : "collections"}` : "Select collections",
            variant: selectedCount > 0 ? "primary" : "default",
            onClick: /* @__PURE__ */ __name(async () => {
              if (selectedCount === 0 || applyingTemplate) return;
              applyingTemplate = true;
              ctx.rerender();
              let appliedCols = 0;
              let totalAdded = 0;
              for (const guid of applyTargetGuids) {
                const snap = colSnapshots.find((c) => c.guid === guid);
                if (!snap?.api?.saveConfiguration) continue;
                refreshLiveSnapshot(snap);
                const res = applyTemplateToCollectionConfig(tpl, snap.config);
                if (!res.changed) continue;
                try {
                  const ok = await snap.api.saveConfiguration(res.config);
                  if (ok !== false) {
                    snap.config = JSON.parse(JSON.stringify(res.config));
                    appliedCols++;
                    totalAdded += res.addedCount;
                  }
                } catch (err) {
                  console.error("[Property Manager] Template apply failed:", snap.name, err);
                }
              }
              applyingTemplate = false;
              applyTargetGuids = /* @__PURE__ */ new Set();
              onToast?.(
                appliedCols > 0 ? `Added ${totalAdded} ${totalAdded === 1 ? "property" : "properties"} across ${appliedCols} ${appliedCols === 1 ? "collection" : "collections"}.` : "Selected collections already had all template properties."
              );
              ctx.rerender();
            }, "onClick")
          });
          if (selectedCount === 0 || applyingTemplate) applyBtn.disabled = true;
          applyHead.appendChild(applyBtn);
          applyBox.appendChild(applyHead);
          const grid = document.createElement("div");
          grid.className = "tgp-col-grid";
          for (const col of colSnapshots) {
            const plan = planTemplateApply(tpl, col.config);
            const isSel = applyTargetGuids.has(col.guid);
            const chip = createSelectableChip({
              selected: isSel,
              icon: col.icon,
              fallbackIcon: "ti-folder",
              label: col.name,
              badgeText: plan.toAdd.length > 0 ? `+${plan.toAdd.length}` : "Present",
              badgeClass: plan.toAdd.length > 0 ? "is-add" : "is-synced",
              onClick: /* @__PURE__ */ __name(() => {
                if (isSel) applyTargetGuids.delete(col.guid);
                else applyTargetGuids.add(col.guid);
                ctx.rerender();
              }, "onClick")
            });
            grid.appendChild(chip);
          }
          applyBox.appendChild(grid);
          card.appendChild(applyBox);
        }
        list.appendChild(card);
      }
      listSec.appendChild(list);
      container.appendChild(listSec);
    }, "renderTemplatesPage");
    const renderRearrangePage = /* @__PURE__ */ __name((container, ctx) => {
      container.appendChild(
        createPageHeader(
          "Rearrange Properties",
          "Drag to reorder fields. System and archived fields stay fixed."
        )
      );
      if (colSnapshots.length === 0) {
        container.appendChild(createEmptyHint("No collections available."));
        return;
      }
      if (!colSnapshots.some((c) => c.guid === rearrangeColGuid)) {
        rearrangeColGuid = colSnapshots[0].guid;
      }
      const col = colSnapshots.find((c) => c.guid === rearrangeColGuid);
      const liveOrderable = getOrderableFields(col.config);
      if (!rearrangeDraftOrder || rearrangeDraftOrder.colGuid !== col.guid) {
        rearrangeDraftOrder = {
          colGuid: col.guid,
          ids: liveOrderable.map((f) => f.id)
        };
      }
      const fieldById = new Map(liveOrderable.map((f) => [f.id, f]));
      const orderedFields = rearrangeDraftOrder.ids.map((id) => fieldById.get(id)).filter(Boolean);
      const liveIds = liveOrderable.map((f) => f.id);
      const hasChanges = orderedFields.length === liveIds.length && orderedFields.some((f, idx) => f.id !== liveIds[idx]);
      const topBar = document.createElement("div");
      topBar.className = "tgp-inline-bar";
      topBar.style.marginBottom = "16px";
      const colSelect = createSelect({
        options: colSnapshots.map((c) => ({
          value: c.guid,
          label: c.name,
          icon: c.icon || "ti-folder"
        })),
        value: rearrangeColGuid,
        title: "Collection to rearrange",
        header: "Select collection",
        onChange: /* @__PURE__ */ __name((val) => {
          rearrangeColGuid = val;
          rearrangeDraftOrder = null;
          ctx.rerender();
        }, "onChange")
      });
      const resetBtn = createButton({
        label: "Reset",
        variant: "ghost",
        onClick: /* @__PURE__ */ __name(() => {
          rearrangeDraftOrder = { colGuid: col.guid, ids: [...liveIds] };
          ctx.rerender();
        }, "onClick")
      });
      if (!hasChanges || savingOrder) resetBtn.disabled = true;
      const saveBtn = createButton({
        label: savingOrder ? "Saving\u2026" : hasChanges ? "Save Order" : "Saved",
        variant: hasChanges ? "primary" : "default",
        onClick: /* @__PURE__ */ __name(async () => {
          if (!hasChanges || savingOrder || !col?.api?.saveConfiguration) return;
          savingOrder = true;
          ctx.rerender();
          refreshLiveSnapshot(col);
          const res = reorderCollectionFields(col.config, rearrangeDraftOrder.ids);
          if (res.changed) {
            try {
              const ok = await col.api.saveConfiguration(res.config);
              if (ok !== false) {
                col.config = JSON.parse(JSON.stringify(res.config));
                onToast?.(`Saved property order for ${col.name}.`);
              } else {
                onToast?.(`Failed to save order for ${col.name}.`);
              }
            } catch (err) {
              console.error("[Property Manager] Rearrange save failed:", col.name, err);
              onToast?.(`Failed to save order for ${col.name}.`);
            }
          }
          savingOrder = false;
          rearrangeDraftOrder = null;
          ctx.rerender();
        }, "onClick")
      });
      if (!hasChanges || savingOrder) saveBtn.disabled = true;
      const spacer = document.createElement("div");
      spacer.style.flex = "1";
      topBar.append(colSelect.el, spacer, resetBtn, saveBtn);
      container.appendChild(topBar);
      if (orderedFields.length === 0) {
        container.appendChild(createEmptyHint(`${col.name} has no custom properties to reorder.`));
        return;
      }
      const listEl = document.createElement("div");
      listEl.className = "tui-native-list";
      const rowEls = [];
      for (const f of orderedFields) {
        const row = document.createElement("div");
        row.className = "tui-native-row tgp-rearrange-row";
        const handle = createDragHandle("Drag to reorder property");
        const iconEl = document.createElement("span");
        iconEl.className = "tgp-rearrange-icon";
        iconEl.innerHTML = renderIconHtml(f.icon, NEUTRAL_DEFAULT_ICON);
        const labelEl = document.createElement("span");
        labelEl.className = "tgp-rearrange-label";
        labelEl.textContent = f.label;
        const typeInfo = SUPPORTED_FIELD_TYPES.find((t) => t.value === f.type);
        const pill = document.createElement("span");
        pill.className = "tgp-pill";
        pill.textContent = typeInfo?.label || f.type;
        row.append(handle, iconEl, labelEl, pill);
        listEl.appendChild(row);
        rowEls.push(row);
      }
      if (rowEls.length > 1) {
        makeSortableList(listEl, {
          items: rowEls,
          onReorder: /* @__PURE__ */ __name((fromIdx, toIdx) => {
            const nextIds = [...rearrangeDraftOrder.ids];
            const [moved] = nextIds.splice(fromIdx, 1);
            nextIds.splice(toIdx, 0, moved);
            rearrangeDraftOrder = { colGuid: col.guid, ids: nextIds };
            ctx.rerender();
          }, "onReorder")
        });
      }
      container.appendChild(listEl);
    }, "renderRearrangePage");
    const renderDefaultsPage = /* @__PURE__ */ __name((container, ctx) => {
      container.appendChild(
        createPageHeader(
          "Default Values",
          "Auto-fill empty fields when creating a record."
        )
      );
      container.appendChild(
        createToggleRow({
          title: "Enable default values",
          description: "Apply the rules below when a new record is created.",
          checked: draft.defaults.enabled !== false,
          onChange: /* @__PURE__ */ __name((checked) => {
            draft.defaults.enabled = checked;
            markDirty();
            ctx.rerender();
          }, "onChange")
        })
      );
      const addSec = document.createElement("div");
      addSec.className = "tgp-section";
      addSec.innerHTML = '<div class="tgp-section-head"><span class="tgp-section-title">Add Default Rule</span></div>';
      if (colSnapshots.length === 0) {
        addSec.appendChild(createEmptyHint("No collections available."));
      } else {
        if (!colSnapshots.some((c) => c.guid === defColGuid)) {
          defColGuid = colSnapshots[0].guid;
        }
        const colFields = getFieldsForCollection(defColGuid).filter((f) => f.type !== "record");
        if (!colFields.some((f) => f.id === defFieldId)) {
          defFieldId = colFields[0]?.id || "";
          defValue = "";
        }
        const activeField = colFields.find((f) => f.id === defFieldId) || null;
        const addBar = document.createElement("div");
        addBar.className = "tgp-inline-bar";
        const colSelect = createSelect({
          options: colSnapshots.map((c) => ({
            value: c.guid,
            label: c.name,
            icon: c.icon || "ti-folder"
          })),
          value: defColGuid,
          title: "Collection",
          header: "Collection",
          onChange: /* @__PURE__ */ __name((val) => {
            defColGuid = val;
            defFieldId = "";
            defValue = "";
            ctx.rerender();
          }, "onChange")
        });
        addBar.appendChild(colSelect.el);
        if (colFields.length > 0) {
          const fieldSelect = createSelect({
            options: colFields.map((f) => ({
              value: f.id,
              label: f.label,
              icon: f.icon || NEUTRAL_DEFAULT_ICON
            })),
            value: defFieldId,
            title: "Property",
            header: "Property",
            onChange: /* @__PURE__ */ __name((val) => {
              defFieldId = val;
              defValue = "";
              ctx.rerender();
            }, "onChange")
          });
          addBar.appendChild(fieldSelect.el);
          if (activeField?.type === "choice") {
            const activeChoices = (activeField.choices || []).filter((c) => c.active !== false);
            if (!activeChoices.some((c) => c.label === defValue)) {
              defValue = activeChoices[0]?.label || "";
            }
            const choiceSelect = createSelect({
              options: activeChoices.map((c) => ({
                value: c.label,
                label: c.label,
                icon: c.icon || NEUTRAL_DEFAULT_ICON
              })),
              value: defValue,
              title: "Default option",
              header: "Default option",
              onChange: /* @__PURE__ */ __name((val) => {
                defValue = val;
              }, "onChange")
            });
            addBar.appendChild(choiceSelect.el);
          } else if (activeField?.type === "datetime") {
            if (!DATE_DEFAULT_PRESETS.some((p) => p.value === defValue)) {
              defValue = "today";
            }
            const dateSelect = createSelect({
              options: DATE_DEFAULT_PRESETS,
              value: defValue,
              title: "Default date",
              header: "Default date",
              onChange: /* @__PURE__ */ __name((val) => {
                defValue = val;
              }, "onChange")
            });
            addBar.appendChild(dateSelect.el);
          } else if (activeField) {
            const valInput = document.createElement("input");
            valInput.type = activeField.type === "number" ? "number" : "text";
            valInput.className = "tui-input";
            valInput.style.flex = "1";
            valInput.value = defValue;
            valInput.placeholder = activeField.type === "hashtag" ? "Tags (comma-separated)" : "Default value\u2026";
            valInput.addEventListener("input", () => {
              defValue = valInput.value;
            });
            addBar.appendChild(valInput);
          }
          const addRuleBtn = createButton({
            label: "Add Rule",
            variant: "primary",
            onClick: /* @__PURE__ */ __name(() => {
              if (!activeField || !String(defValue || "").trim()) return;
              const existingIdx = draft.defaults.rules.findIndex(
                (r) => r.collectionGuid === defColGuid && r.fieldId === activeField.id
              );
              const nextRule = normalizeDefaultRule({
                id: existingIdx !== -1 ? draft.defaults.rules[existingIdx].id : generateStableId("DEF", 10),
                collectionGuid: defColGuid,
                fieldId: activeField.id,
                fieldLabel: activeField.label,
                fieldType: activeField.type,
                value: String(defValue).trim(),
                enabled: true
              });
              if (existingIdx !== -1) {
                draft.defaults.rules[existingIdx] = nextRule;
              } else {
                draft.defaults.rules.push(nextRule);
              }
              markDirty();
              ctx.rerender();
            }, "onClick")
          });
          addBar.appendChild(addRuleBtn);
        }
        addSec.appendChild(addBar);
      }
      container.appendChild(addSec);
      const rulesSec = document.createElement("div");
      rulesSec.className = "tgp-section";
      rulesSec.innerHTML = `<div class="tgp-section-head"><span class="tgp-section-title">Active Rules (${draft.defaults.rules.length})</span></div>`;
      if (draft.defaults.rules.length === 0) {
        rulesSec.appendChild(
          createEmptyHint("No default rules yet.")
        );
        container.appendChild(rulesSec);
        return;
      }
      const list = document.createElement("div");
      list.className = "tgp-discover-list";
      for (const rule of draft.defaults.rules) {
        const col = colSnapshots.find((c) => c.guid === rule.collectionGuid);
        const row = document.createElement("div");
        row.className = `tgp-discover-row${rule.enabled === false ? " tgp-muted-row" : ""}`;
        const left = document.createElement("div");
        left.className = "tgp-discover-left";
        const displayVal = rule.fieldType === "datetime" ? DATE_DEFAULT_PRESETS.find((p) => p.value === rule.value)?.label || rule.value : rule.value;
        left.innerHTML = `
				<span class="tgp-discover-icon">${renderIconHtml(col?.icon, "ti-folder")}</span>
				<div class="tgp-discover-meta">
					<div class="tgp-discover-title">
						<span>${escapeHtml(col?.name || "Collection")}</span>
						<span class="tgp-inline-sep">\xB7</span>
						<span>${escapeHtml(rule.fieldLabel)}</span>
						<span class="tgp-pill is-synced">${escapeHtml(displayVal)}</span>
					</div>
					<div class="tgp-discover-sub">${escapeHtml(rule.fieldType)}</div>
				</div>
			`;
        const right = document.createElement("div");
        right.className = "tgp-discover-right";
        right.appendChild(
          createIconButton({
            icon: rule.enabled === false ? "ti-refresh" : "ti-circle-minus",
            title: rule.enabled === false ? "Enable rule" : "Disable rule",
            onClick: /* @__PURE__ */ __name(() => {
              rule.enabled = rule.enabled === false;
              markDirty();
              ctx.rerender();
            }, "onClick")
          })
        );
        right.appendChild(
          createIconButton({
            icon: "ti-trash",
            title: "Delete rule",
            onClick: /* @__PURE__ */ __name(() => {
              draft.defaults.rules = draft.defaults.rules.filter((r) => r.id !== rule.id);
              markDirty();
              ctx.rerender();
            }, "onClick")
          })
        );
        row.append(left, right);
        list.appendChild(row);
      }
      rulesSec.appendChild(list);
      container.appendChild(rulesSec);
    }, "renderDefaultsPage");
    return {
      renderTemplatesPage,
      renderRearrangePage,
      renderDefaultsPage
    };
  }
  __name(createExtraTabRenderers, "createExtraTabRenderers");

  // plugins/property-manager/src/modal.js
  var TAB_DISCOVER = "__discover__";
  var TAB_NEW = "__new__";
  var TAB_TEMPLATES = "__templates__";
  var TAB_REARRANGE = "__rearrange__";
  var TAB_DEFAULTS = "__defaults__";
  var TAB_ARCHIVED = "__archived__";
  function openGlobalPropertiesModal({
    config,
    collections,
    onSaveConfig,
    onToast,
    ui
  }) {
    ensureGlobalPropertiesStyles(ui);
    const draft = cloneConfig(config);
    let configDirty = false;
    let syncing = false;
    let confirmDeletePropId = null;
    let discoverQuery = "";
    let discoverType = "all";
    let discoverFilter = "all";
    let refocusAddOptionForPropId = null;
    const colSnapshots = (collections || []).map((c) => ({
      guid: c.guid,
      name: c.name || c.config?.name || "Collection",
      icon: c.icon || c.config?.icon || "ti-folder",
      config: JSON.parse(JSON.stringify(c.config || {})),
      api: c.api
    }));
    const markDirty = /* @__PURE__ */ __name(() => {
      configDirty = true;
    }, "markDirty");
    const getActiveProps = /* @__PURE__ */ __name(() => draft.properties.filter((p) => !p.archived), "getActiveProps");
    const getArchivedProps = /* @__PURE__ */ __name(() => draft.properties.filter((p) => p.archived), "getArchivedProps");
    let renderCache = null;
    const rebuildRenderCache = /* @__PURE__ */ __name(() => {
      const activeProps = getActiveProps();
      const statusByPropId = /* @__PURE__ */ new Map();
      const pendingCols = /* @__PURE__ */ new Set();
      for (const prop of activeProps) {
        const statusMap = inspectPropertySyncStatus(colSnapshots, prop);
        let pendingCount = 0;
        for (const guid of prop.collections || []) {
          const st = statusMap.get(guid);
          if (st && st.changed) {
            pendingCount++;
            pendingCols.add(guid);
          }
        }
        statusByPropId.set(prop.id, { statusMap, pendingCount });
      }
      renderCache = {
        discovered: discoverSharedProperties(colSnapshots, draft.properties),
        statusByPropId,
        totalPendingCols: pendingCols.size
      };
    }, "rebuildRenderCache");
    rebuildRenderCache();
    const getPropStatus = /* @__PURE__ */ __name((prop) => {
      const cached = renderCache?.statusByPropId.get(prop.id);
      if (cached) return cached;
      const statusMap = inspectPropertySyncStatus(colSnapshots, prop);
      let pendingCount = 0;
      for (const guid of prop.collections || []) {
        const st = statusMap.get(guid);
        if (st && st.changed) pendingCount++;
      }
      return { statusMap, pendingCount };
    }, "getPropStatus");
    const getTotalPendingCollections = /* @__PURE__ */ __name(() => renderCache?.totalPendingCols || 0, "getTotalPendingCollections");
    const refreshLiveSnapshot = /* @__PURE__ */ __name((snap) => {
      if (!snap?.api?.getConfiguration) return;
      try {
        const live = snap.api.getConfiguration();
        if (live && typeof live === "object") {
          snap.config = JSON.parse(JSON.stringify(live));
        }
      } catch {
      }
    }, "refreshLiveSnapshot");
    const runSync = /* @__PURE__ */ __name(async (propsToSync, ctx) => {
      if (syncing) return;
      const targetGuids = /* @__PURE__ */ new Set();
      for (const p of propsToSync || []) {
        if (!p || p.archived) continue;
        for (const g of p.collections || []) targetGuids.add(g);
      }
      for (const snap of colSnapshots) {
        if (targetGuids.has(snap.guid)) refreshLiveSnapshot(snap);
      }
      const plan = buildBatchedSyncPlan(colSnapshots, propsToSync);
      if (plan.length === 0) {
        onToast?.("All linked collections are already in sync.");
        return;
      }
      syncing = true;
      ctx.rerender();
      let savedCount = 0;
      const failed = [];
      await Promise.all(plan.map(async (item) => {
        const snap = colSnapshots.find((c) => c.guid === item.guid);
        if (!snap?.api?.saveConfiguration) {
          failed.push(item.name);
          return;
        }
        try {
          const ok = await snap.api.saveConfiguration(item.nextConfig);
          if (ok === false) {
            failed.push(item.name);
          } else {
            snap.config = JSON.parse(JSON.stringify(item.nextConfig));
            savedCount++;
          }
        } catch (err) {
          console.error("[Global Properties] Failed to sync collection:", item.name, err);
          failed.push(item.name);
        }
      }));
      syncing = false;
      if (failed.length === 0) {
        onToast?.(
          `Synced ${savedCount} ${savedCount === 1 ? "collection" : "collections"}.`
        );
      } else {
        onToast?.(
          `Synced ${savedCount}; failed on ${failed.join(", ")}.`,
          "warning"
        );
      }
      ctx.rerender();
    }, "runSync");
    const buildNavItems = /* @__PURE__ */ __name(() => {
      const items = [];
      const discovered = renderCache?.discovered || [];
      const unmanagedCount = discovered.filter((d) => !d.alreadyManaged).length;
      items.push({
        id: TAB_DISCOVER,
        group: "Workspace",
        label: "Discover & Import",
        icon: "ti-sparkles",
        keywords: "import scan collections drift",
        badge: unmanagedCount > 0 ? unmanagedCount : null
      });
      items.push({
        id: TAB_NEW,
        group: "Workspace",
        label: "New Property",
        icon: "ti-plus",
        keywords: "create add new choice"
      });
      items.push({
        id: TAB_TEMPLATES,
        group: "Tools",
        label: "Templates",
        icon: "ti-folder",
        keywords: "bundles sets copy template apply",
        badge: draft.templates.length > 0 ? draft.templates.length : null
      });
      items.push({
        id: TAB_REARRANGE,
        group: "Tools",
        label: "Rearrange",
        icon: "ti-list",
        keywords: "reorder sort order fields drag"
      });
      items.push({
        id: TAB_DEFAULTS,
        group: "Tools",
        label: "Default Values",
        icon: "ti-flag",
        keywords: "defaults auto fill create rule",
        badge: draft.defaults.rules.length > 0 ? draft.defaults.rules.length : null
      });
      for (const prop of getActiveProps()) {
        const { pendingCount } = getPropStatus(prop);
        items.push({
          id: `prop:${prop.id}`,
          group: "Global Properties",
          label: prop.label,
          icon: prop.icon || defaultIconForType(prop.type),
          keywords: `${prop.type} ${prop.choices?.map((c) => c.label).join(" ") || ""}`,
          badge: pendingCount > 0 ? pendingCount : null
        });
      }
      const archivedCount = getArchivedProps().length;
      items.push({
        id: TAB_ARCHIVED,
        group: "Archive",
        label: "Archived",
        icon: "ti-archive",
        keywords: "restore delete archived",
        badge: archivedCount > 0 ? archivedCount : null
      });
      return items;
    }, "buildNavItems");
    const renderDiscoverPage = /* @__PURE__ */ __name((container, ctx) => {
      container.appendChild(
        createPageHeader(
          "Discover & Import",
          "Properties found across your collections."
        )
      );
      const discovered = renderCache?.discovered || [];
      if (discovered.length === 0) {
        container.appendChild(
          createEmptyHint("No custom properties found.")
        );
        return;
      }
      const filterBar = document.createElement("div");
      filterBar.className = "tgp-filter-bar";
      const searchInput = document.createElement("input");
      searchInput.type = "text";
      searchInput.className = "tui-input tgp-filter-search";
      searchInput.value = discoverQuery;
      searchInput.placeholder = "Filter properties\u2026";
      const presentTypes = new Set(discovered.map((d) => d.type));
      const typeOptions = [
        { value: "all", label: "All types", icon: "ti-filter" },
        ...SUPPORTED_FIELD_TYPES.filter((t) => presentTypes.has(t.value))
      ];
      if (discoverType !== "all" && !presentTypes.has(discoverType)) {
        discoverType = "all";
      }
      const typeSelect = createSelect({
        options: typeOptions,
        value: discoverType,
        title: "Filter by type",
        header: "Filter by type",
        onChange: /* @__PURE__ */ __name((val) => {
          discoverType = val;
          renderDiscoverList();
        }, "onChange")
      });
      const quickFilterSelect = createSelect({
        options: [
          { value: "all", label: "All properties", icon: "ti-list" },
          { value: "unmanaged", label: "Not managed yet", icon: "ti-sparkles" },
          { value: "drift", label: "Out of sync", icon: "ti-refresh" },
          { value: "shared", label: "Shared (2+ cols)", icon: "ti-folder" },
          { value: "with_options", label: "Has options", icon: "ti-tag" }
        ],
        value: discoverFilter,
        title: "Quick filter",
        header: "Filter properties",
        onChange: /* @__PURE__ */ __name((val) => {
          discoverFilter = val;
          renderDiscoverList();
        }, "onChange")
      });
      filterBar.append(searchInput, typeSelect.el, quickFilterSelect.el);
      container.appendChild(filterBar);
      const metaBar = document.createElement("div");
      metaBar.className = "tgp-filter-meta";
      const countEl = document.createElement("span");
      countEl.className = "tgp-filter-count";
      const metaActions = document.createElement("div");
      metaActions.className = "tgp-section-actions";
      metaBar.append(countEl, metaActions);
      container.appendChild(metaBar);
      const listHost = document.createElement("div");
      listHost.className = "tgp-discover-list";
      container.appendChild(listHost);
      const renderDiscoverList = /* @__PURE__ */ __name(() => {
        listHost.innerHTML = "";
        metaActions.innerHTML = "";
        const q = discoverQuery.trim().toLowerCase();
        const hasActiveFilters = Boolean(q || discoverType !== "all" || discoverFilter !== "all");
        const unmanagedShared = discovered.filter(
          (d) => !d.alreadyManaged && d.collections.length >= 2
        );
        if (unmanagedShared.length > 0) {
          metaActions.appendChild(
            createButton({
              label: `Manage all shared (${unmanagedShared.length})`,
              variant: "ghost",
              onClick: /* @__PURE__ */ __name(() => {
                for (const item of unmanagedShared) {
                  draft.properties.push(normalizeGlobalProperty(item.mergedProperty));
                }
                markDirty();
                onToast?.(`Added ${unmanagedShared.length} shared properties.`);
                ctx.rerender();
              }, "onClick")
            })
          );
        }
        if (hasActiveFilters) {
          metaActions.appendChild(
            createButton({
              label: "Clear filters",
              variant: "ghost",
              onClick: /* @__PURE__ */ __name(() => {
                discoverQuery = "";
                discoverType = "all";
                discoverFilter = "all";
                searchInput.value = "";
                typeSelect.setValue("all");
                quickFilterSelect.setValue("all");
                renderDiscoverList();
              }, "onClick")
            })
          );
        }
        const filtered = discovered.filter((item) => {
          if (discoverType !== "all" && item.type !== discoverType) return false;
          if (discoverFilter === "unmanaged" && item.alreadyManaged) return false;
          if (discoverFilter === "drift" && !item.hasDrift) return false;
          if (discoverFilter === "shared" && item.collections.length < 2) return false;
          if (discoverFilter === "with_options" && (item.type !== "choice" || (item.mergedProperty.choices || []).length === 0)) {
            return false;
          }
          if (q) {
            const labelMatch = item.label.toLowerCase().includes(q);
            const colMatch = item.collections.some((c) => c.name.toLowerCase().includes(q));
            const optMatch = item.type === "choice" && (item.mergedProperty.choices || []).some(
              (ch) => String(ch.label || "").toLowerCase().includes(q)
            );
            if (!labelMatch && !colMatch && !optMatch) return false;
          }
          return true;
        });
        countEl.textContent = filtered.length === discovered.length ? `Showing ${discovered.length} ${discovered.length === 1 ? "property" : "properties"}` : `Showing ${filtered.length} of ${discovered.length} properties`;
        if (filtered.length === 0) {
          listHost.appendChild(
            createEmptyHint("No properties match your current filters.")
          );
          return;
        }
        for (const item of filtered) {
          const row = document.createElement("div");
          row.className = "tgp-discover-row";
          const left = document.createElement("div");
          left.className = "tgp-discover-left";
          const iconBox = document.createElement("span");
          iconBox.className = "tgp-discover-icon";
          iconBox.innerHTML = renderIconHtml(item.icon, NEUTRAL_DEFAULT_ICON);
          const meta = document.createElement("div");
          meta.className = "tgp-discover-meta";
          const title = document.createElement("div");
          title.className = "tgp-discover-title";
          const typeInfo = SUPPORTED_FIELD_TYPES.find((t) => t.value === item.type);
          title.innerHTML = `
					<span>${escapeHtml(item.label)}</span>
					<span class="tgp-pill">${escapeHtml(typeInfo?.label || item.type)}</span>
					${item.hasDrift ? '<span class="tgp-pill is-drift">Out of sync</span>' : ""}
				`;
          const sub = document.createElement("div");
          sub.className = "tgp-discover-sub";
          const colNames = item.collections.map((c) => c.name).join(", ");
          const choiceCount = item.type === "choice" ? `${item.mergedProperty.choices.length} options \xB7 ` : "";
          sub.textContent = `${choiceCount}${item.collections.length} ${item.collections.length === 1 ? "collection" : "collections"}: ${colNames}`;
          meta.append(title, sub);
          left.append(iconBox, meta);
          const right = document.createElement("div");
          right.className = "tgp-discover-right";
          if (item.alreadyManaged) {
            const managed = draft.properties.find(
              (p) => !p.archived && (p.fieldId === item.fieldId || p.label.trim().toLowerCase() === item.label.trim().toLowerCase() && p.type === item.type)
            );
            right.appendChild(
              createButton({
                label: "Open",
                variant: "ghost",
                onClick: /* @__PURE__ */ __name(() => {
                  if (managed) ctx.setTab(`prop:${managed.id}`);
                }, "onClick")
              })
            );
          } else {
            right.appendChild(
              createButton({
                label: "Manage",
                variant: "primary",
                onClick: /* @__PURE__ */ __name(() => {
                  const created = normalizeGlobalProperty(item.mergedProperty);
                  draft.properties.push(created);
                  markDirty();
                  onToast?.(`"${created.label}" added to Global Properties.`);
                  ctx.rerender();
                }, "onClick")
              })
            );
          }
          row.append(left, right);
          listHost.appendChild(row);
        }
      }, "renderDiscoverList");
      searchInput.addEventListener("input", () => {
        discoverQuery = searchInput.value;
        renderDiscoverList();
      });
      renderDiscoverList();
    }, "renderDiscoverPage");
    const renderNewPropertyPage = /* @__PURE__ */ __name((container, ctx) => {
      container.appendChild(
        createPageHeader(
          "New Global Property",
          "Create a property shared across collections."
        )
      );
      let newLabel = "";
      let newType = "choice";
      let newIcon = defaultIconForType("choice");
      let newMany = false;
      const form = document.createElement("div");
      form.className = "tgp-form-grid";
      const bar = document.createElement("div");
      bar.className = "tgp-prop-bar";
      const iconPicker = createIconPicker({
        value: newIcon,
        fallbackIcon: NEUTRAL_DEFAULT_ICON,
        title: "Property icon",
        onChange: /* @__PURE__ */ __name((nextIcon) => {
          newIcon = nextIcon;
        }, "onChange")
      });
      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.className = "tui-input tgp-prop-name";
      nameInput.placeholder = "Property name";
      nameInput.addEventListener("input", () => {
        newLabel = nameInput.value;
      });
      const typeSelect = createSelect({
        options: SUPPORTED_FIELD_TYPES,
        value: newType,
        title: "Property type",
        header: "Property type",
        onChange: /* @__PURE__ */ __name((val) => {
          newType = val;
          newIcon = defaultIconForType(val);
          iconPicker.setValue(newIcon);
        }, "onChange")
      });
      bar.append(iconPicker.el, nameInput, typeSelect.el);
      form.appendChild(bar);
      form.appendChild(
        createToggleRow({
          title: "Allow multiple values",
          description: "Allow picking more than one value.",
          checked: newMany,
          onChange: /* @__PURE__ */ __name((checked) => {
            newMany = checked;
          }, "onChange")
        })
      );
      const actions = document.createElement("div");
      actions.style.display = "flex";
      actions.style.justifyContent = "flex-end";
      actions.style.marginTop = "8px";
      const createProp = /* @__PURE__ */ __name(() => {
        const clean = newLabel.trim();
        if (!clean) {
          nameInput.focus();
          return;
        }
        const created = normalizeGlobalProperty({
          id: generateStableId("GP", 10),
          fieldId: generateStableId("F", 14),
          label: clean,
          type: newType,
          icon: newIcon,
          many: newMany,
          collections: [],
          choices: newType === "choice" ? [normalizeChoice({ label: "Option 1", color: "4", active: true })] : [],
          updateViewQueries: true,
          archived: false
        });
        draft.properties.push(created);
        markDirty();
        ctx.setTab(`prop:${created.id}`);
      }, "createProp");
      nameInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          createProp();
        }
      });
      actions.appendChild(
        createButton({
          label: "Create Property",
          variant: "primary",
          onClick: createProp
        })
      );
      form.appendChild(actions);
      container.appendChild(form);
      setTimeout(() => nameInput.focus(), 0);
    }, "renderNewPropertyPage");
    const renderPropertyPage = /* @__PURE__ */ __name((prop, container, ctx) => {
      const { statusMap, pendingCount } = getPropStatus(prop);
      const linkedCount = prop.collections.length;
      const headerBar = document.createElement("div");
      headerBar.className = "tgp-prop-bar";
      const iconPicker = createIconPicker({
        value: prop.icon,
        fallbackIcon: NEUTRAL_DEFAULT_ICON,
        title: "Change property icon",
        onChange: /* @__PURE__ */ __name((nextIcon) => {
          prop.icon = nextIcon;
          markDirty();
          ctx.rerender();
        }, "onChange")
      });
      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.className = "tui-input tgp-prop-name";
      nameInput.value = prop.label;
      nameInput.placeholder = "Property name";
      nameInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          nameInput.blur();
        }
      });
      nameInput.addEventListener("change", () => {
        const trimmed = nameInput.value.trim();
        if (trimmed && trimmed !== prop.label) {
          prop.label = trimmed;
          markDirty();
          ctx.rerender();
        } else {
          nameInput.value = prop.label;
        }
      });
      const typeInfo = SUPPORTED_FIELD_TYPES.find((t) => t.value === prop.type);
      const typeBadge = document.createElement("span");
      typeBadge.className = "tgp-pill";
      typeBadge.textContent = typeInfo?.label || prop.type;
      const archiveBtn = createIconButton({
        icon: "ti-archive",
        title: "Archive global property (keeps collection fields untouched)",
        onClick: /* @__PURE__ */ __name(() => {
          prop.archived = true;
          markDirty();
          const nextActive = getActiveProps()[0];
          ctx.setTab(nextActive ? `prop:${nextActive.id}` : TAB_DISCOVER);
        }, "onClick")
      });
      headerBar.append(iconPicker.el, nameInput, typeBadge, archiveBtn);
      container.appendChild(headerBar);
      const syncBox = document.createElement("div");
      syncBox.className = "tgp-sync-box";
      const syncBar = document.createElement("div");
      syncBar.className = "tgp-sync-bar";
      const syncInfo = document.createElement("div");
      if (linkedCount === 0) {
        syncInfo.className = "tgp-sync-info is-empty";
        syncInfo.innerHTML = `<i class="ti ti-help" aria-hidden="true"></i><span>Select collections below to sync.</span>`;
      } else if (pendingCount === 0) {
        syncInfo.className = "tgp-sync-info is-synced";
        syncInfo.innerHTML = `<i class="ti ti-check" aria-hidden="true"></i><span>In sync across ${linkedCount} ${linkedCount === 1 ? "collection" : "collections"}.</span>`;
      } else {
        syncInfo.className = "tgp-sync-info is-pending";
        syncInfo.innerHTML = `<i class="ti ti-refresh" aria-hidden="true"></i><span>${pendingCount} of ${linkedCount} ${linkedCount === 1 ? "collection" : "collections"} out of sync.</span>`;
      }
      const syncBtn = createButton({
        label: syncing ? "Syncing\u2026" : pendingCount > 0 ? `Sync to ${pendingCount} ${pendingCount === 1 ? "collection" : "collections"}` : "Synced",
        variant: pendingCount > 0 ? "primary" : "default",
        onClick: /* @__PURE__ */ __name(() => {
          if (pendingCount > 0 && !syncing) runSync([prop], ctx);
        }, "onClick")
      });
      if (pendingCount === 0 || syncing) syncBtn.disabled = true;
      syncBar.append(syncInfo, syncBtn);
      syncBox.appendChild(syncBar);
      if (pendingCount > 0) {
        const diffList = document.createElement("div");
        diffList.className = "tgp-diff-list";
        for (const col of colSnapshots) {
          if (!prop.collections.includes(col.guid)) continue;
          const st = statusMap.get(col.guid);
          if (!st || !st.changed) continue;
          const desc = formatSyncSummary(st.summary) || "Updates pending";
          const item = document.createElement("div");
          item.className = "tgp-diff-item";
          item.innerHTML = `
					<span class="tgp-diff-col">${renderIconHtml(col.icon, "ti-folder")}<span>${escapeHtml(col.name)}</span></span>
					<span class="tgp-diff-desc">${escapeHtml(desc)}</span>
				`;
          diffList.appendChild(item);
        }
        syncBox.appendChild(diffList);
      }
      container.appendChild(syncBox);
      if (prop.type === "choice") {
        const choicesSec = document.createElement("div");
        choicesSec.className = "tgp-section";
        const head = document.createElement("div");
        head.className = "tgp-section-head";
        head.innerHTML = `<span class="tgp-section-title">Options (${prop.choices.filter((c) => c.active !== false).length})</span>`;
        choicesSec.appendChild(head);
        const activeChoices = prop.choices.filter((c) => c.active !== false);
        const archivedChoices = prop.choices.filter((c) => c.active === false);
        const listEl = document.createElement("div");
        listEl.className = "tui-native-list";
        const rowEls = [];
        for (const choice of activeChoices) {
          const row = document.createElement("div");
          row.className = "tui-native-row";
          const handle = createDragHandle("Drag to reorder option");
          const ciPicker = createColorIconPicker({
            color: enumCodeToName(choice.color),
            icon: choice.icon || NEUTRAL_DEFAULT_ICON,
            colors: ALL_ENUM_COLOR_NAMES,
            showColor: true,
            fallbackIcon: NEUTRAL_DEFAULT_ICON,
            title: "Option color & icon",
            onChange: /* @__PURE__ */ __name(({ color, icon }) => {
              choice.color = enumNameToCode(color);
              choice.icon = icon === NEUTRAL_DEFAULT_ICON ? "" : icon;
              markDirty();
              ctx.rerender();
            }, "onChange")
          });
          const input = document.createElement("input");
          input.type = "text";
          input.className = "tui-input tui-input-inline";
          input.value = choice.label;
          input.placeholder = "Option label";
          input.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") {
              ev.preventDefault();
              input.blur();
            }
          });
          input.addEventListener("change", () => {
            const nextLabel = input.value.trim();
            if (nextLabel && nextLabel !== choice.label) {
              choice.label = nextLabel;
              markDirty();
              ctx.rerender();
            } else {
              input.value = choice.label;
            }
          });
          const actions = document.createElement("div");
          actions.className = "tui-native-row-actions";
          actions.appendChild(
            createIconButton({
              icon: "ti-archive",
              title: "Archive option (preserves historical records)",
              onClick: /* @__PURE__ */ __name(() => {
                choice.active = false;
                markDirty();
                ctx.rerender();
              }, "onClick")
            })
          );
          row.append(handle, ciPicker.el, input, actions);
          listEl.appendChild(row);
          rowEls.push(row);
        }
        if (rowEls.length > 1) {
          makeSortableList(listEl, {
            items: rowEls,
            onReorder: /* @__PURE__ */ __name((fromIdx, toIdx) => {
              const reorderedActive = [...activeChoices];
              const [moved] = reorderedActive.splice(fromIdx, 1);
              reorderedActive.splice(toIdx, 0, moved);
              prop.choices = [...reorderedActive, ...archivedChoices];
              markDirty();
              ctx.rerender();
            }, "onReorder")
          });
        }
        if (activeChoices.length === 0) {
          choicesSec.appendChild(createEmptyHint("No active options yet. Add one below."));
        } else {
          choicesSec.appendChild(listEl);
        }
        const addRow = document.createElement("div");
        addRow.className = "tui-add-inline-row tgp-add-row";
        const addInput = document.createElement("input");
        addInput.type = "text";
        addInput.className = "tui-input";
        addInput.placeholder = "Add option\u2026";
        const addOption = /* @__PURE__ */ __name((keepFocus = false) => {
          const label = addInput.value.trim();
          if (!label) return;
          const nextColorCode = ALL_ENUM_COLOR_NAMES[prop.choices.length % ALL_ENUM_COLOR_NAMES.length];
          prop.choices.push(
            normalizeChoice({
              id: generateStableId("C", 13),
              label,
              color: nextColorCode,
              icon: "",
              active: true
            })
          );
          if (keepFocus) refocusAddOptionForPropId = prop.id;
          markDirty();
          ctx.rerender();
        }, "addOption");
        addInput.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            addOption(true);
          }
        });
        addRow.append(
          addInput,
          createButton({
            label: "Add",
            variant: "default",
            onClick: /* @__PURE__ */ __name(() => addOption(true), "onClick")
          })
        );
        choicesSec.appendChild(addRow);
        if (refocusAddOptionForPropId === prop.id) {
          refocusAddOptionForPropId = null;
          setTimeout(() => addInput.focus(), 0);
        }
        if (archivedChoices.length > 0) {
          const archBox = document.createElement("div");
          archBox.className = "tgp-archived-box";
          const archHead = document.createElement("div");
          archHead.className = "tgp-section-head";
          archHead.innerHTML = `<span class="tgp-section-title">Archived Options (${archivedChoices.length})</span>`;
          archBox.appendChild(archHead);
          const archList = document.createElement("div");
          archList.className = "tui-native-list";
          for (const choice of archivedChoices) {
            const row = document.createElement("div");
            row.className = "tui-native-row tgp-muted-row";
            const labelSpan = document.createElement("span");
            labelSpan.style.flex = "1";
            labelSpan.style.fontSize = "13px";
            labelSpan.textContent = choice.label;
            const restoreBtn = createIconButton({
              icon: "ti-refresh",
              title: "Restore option",
              onClick: /* @__PURE__ */ __name(() => {
                choice.active = true;
                markDirty();
                ctx.rerender();
              }, "onClick")
            });
            row.append(labelSpan, restoreBtn);
            archList.appendChild(row);
          }
          archBox.appendChild(archList);
          choicesSec.appendChild(archBox);
        }
        container.appendChild(choicesSec);
      }
      const colSec = document.createElement("div");
      colSec.className = "tgp-section";
      const colHead = document.createElement("div");
      colHead.className = "tgp-section-head";
      const colTitle = document.createElement("span");
      colTitle.className = "tgp-section-title";
      colTitle.textContent = `Linked Collections (${linkedCount}/${colSnapshots.length})`;
      const colActions = document.createElement("div");
      colActions.className = "tgp-section-actions";
      colActions.append(
        createButton({
          label: "Select all",
          variant: "ghost",
          onClick: /* @__PURE__ */ __name(() => {
            prop.collections = colSnapshots.map((c) => c.guid);
            markDirty();
            ctx.rerender();
          }, "onClick")
        }),
        createButton({
          label: "Clear",
          variant: "ghost",
          onClick: /* @__PURE__ */ __name(() => {
            prop.collections = [];
            markDirty();
            ctx.rerender();
          }, "onClick")
        })
      );
      colHead.append(colTitle, colActions);
      colSec.appendChild(colHead);
      const colGrid = document.createElement("div");
      colGrid.className = "tgp-col-grid";
      for (const col of colSnapshots) {
        const isLinked = prop.collections.includes(col.guid);
        const st = statusMap.get(col.guid);
        const summaryText = isLinked && st?.changed ? formatSyncSummary(st.summary) : "";
        let badgeText = "";
        let badgeClass = "";
        if (isLinked && st) {
          if (st.status === "synced") {
            badgeText = "Synced";
            badgeClass = "is-synced";
          } else if (st.status === "missing_field") {
            badgeText = "Will add";
            badgeClass = "is-add";
          } else {
            badgeText = "Out of sync";
            badgeClass = "is-drift";
          }
        }
        const chip = createSelectableChip({
          selected: isLinked,
          icon: col.icon,
          fallbackIcon: "ti-folder",
          label: col.name,
          badgeText,
          badgeClass,
          title: summaryText,
          onClick: /* @__PURE__ */ __name(() => {
            if (isLinked) {
              prop.collections = prop.collections.filter((g) => g !== col.guid);
            } else {
              prop.collections = [...prop.collections, col.guid];
            }
            markDirty();
            ctx.rerender();
          }, "onClick")
        });
        colGrid.appendChild(chip);
      }
      colSec.appendChild(colGrid);
      container.appendChild(colSec);
      const settingsSec = document.createElement("div");
      settingsSec.className = "tgp-section";
      const settingsHead = document.createElement("div");
      settingsHead.className = "tgp-section-head";
      settingsHead.innerHTML = '<span class="tgp-section-title">Property Settings</span>';
      settingsSec.appendChild(settingsHead);
      settingsSec.appendChild(
        createToggleRow({
          title: "Allow multiple values",
          description: "Sync multi-select across linked collections.",
          checked: Boolean(prop.many),
          onChange: /* @__PURE__ */ __name((checked) => {
            prop.many = checked;
            markDirty();
            ctx.rerender();
          }, "onChange")
        })
      );
      if (prop.type === "choice") {
        settingsSec.appendChild(
          createToggleRow({
            title: "Update view queries on rename",
            description: "Update filter queries when an option or property is renamed.",
            checked: prop.updateViewQueries !== false,
            onChange: /* @__PURE__ */ __name((checked) => {
              prop.updateViewQueries = checked;
              markDirty();
              ctx.rerender();
            }, "onChange")
          })
        );
      }
      if (prop.type === "record") {
        const relRow = document.createElement("div");
        relRow.className = "tgp-field-row";
        relRow.style.marginTop = "10px";
        const relLabel = document.createElement("div");
        relLabel.innerHTML = '<div class="tgp-field-label">Filter target collection</div><div class="tgp-field-hint">Limit linked records to one collection.</div>';
        const relOptions = [
          { value: "", label: "Any collection", icon: "ti-folder" },
          ...colSnapshots.map((c) => ({
            value: c.guid,
            label: c.name,
            icon: c.icon || "ti-folder"
          }))
        ];
        const relSelect = createSelect({
          options: relOptions,
          value: prop.filterColGuid || "",
          title: "Target collection",
          header: "Filter collection",
          onChange: /* @__PURE__ */ __name((val) => {
            prop.filterColGuid = val;
            markDirty();
            ctx.rerender();
          }, "onChange")
        });
        relRow.append(relLabel, relSelect.el);
        settingsSec.appendChild(relRow);
      }
      const pullSources = colSnapshots.filter(
        (c) => findMatchingFieldIndex(c.config?.fields, prop) !== -1
      );
      if (pullSources.length > 0) {
        let selectedPullGuid = pullSources[0].guid;
        const pullRow = document.createElement("div");
        pullRow.className = "tgp-field-row";
        pullRow.style.marginTop = "12px";
        const pullLabel = document.createElement("div");
        pullLabel.innerHTML = '<div class="tgp-field-label">Pull from collection</div><div class="tgp-field-hint">Copy options and settings from a collection.</div>';
        const pullControls = document.createElement("div");
        pullControls.className = "tgp-pull-controls";
        const pullSelect = createSelect({
          options: pullSources.map((c) => ({
            value: c.guid,
            label: c.name,
            icon: c.icon || "ti-folder"
          })),
          value: selectedPullGuid,
          title: "Source collection",
          header: "Pull from collection",
          onChange: /* @__PURE__ */ __name((val) => {
            selectedPullGuid = val;
          }, "onChange")
        });
        const pullBtn = createButton({
          label: "Pull",
          variant: "default",
          onClick: /* @__PURE__ */ __name(() => {
            const snap = colSnapshots.find((c) => c.guid === selectedPullGuid);
            if (!snap) return;
            refreshLiveSnapshot(snap);
            const res = pullFromCollectionField(prop, snap.config);
            if (!res.found) {
              onToast?.(`Property not found in ${snap.name}.`);
              return;
            }
            Object.assign(prop, res.nextProp);
            if (!prop.collections.includes(snap.guid)) {
              prop.collections.push(snap.guid);
            }
            markDirty();
            onToast?.(`Pulled latest definition from ${snap.name}.`);
            ctx.rerender();
          }, "onClick")
        });
        pullControls.append(pullSelect.el, pullBtn);
        pullRow.append(pullLabel, pullControls);
        settingsSec.appendChild(pullRow);
      }
      if (prop.type !== "record" && prop.collections.length > 0) {
        const linkedRules = draft.defaults.rules.filter(
          (r) => r.enabled !== false && prop.collections.includes(r.collectionGuid) && (r.fieldId === prop.fieldId || r.fieldLabel.trim().toLowerCase() === prop.label.trim().toLowerCase())
        );
        const uniqueValues = [...new Set(linkedRules.map((r) => String(r.value || "")))];
        const currentSharedDefault = linkedRules.length === prop.collections.length && uniqueValues.length === 1 ? uniqueValues[0] : "";
        const setDefaultForLinked = /* @__PURE__ */ __name((nextVal) => {
          const clean = String(nextVal || "").trim();
          draft.defaults.rules = draft.defaults.rules.filter(
            (r) => !(prop.collections.includes(r.collectionGuid) && (r.fieldId === prop.fieldId || r.fieldLabel.trim().toLowerCase() === prop.label.trim().toLowerCase()))
          );
          if (clean) {
            draft.defaults.enabled = true;
            for (const colGuid of prop.collections) {
              draft.defaults.rules.push(
                normalizeDefaultRule({
                  id: generateStableId("DEF", 10),
                  collectionGuid: colGuid,
                  fieldId: prop.fieldId,
                  fieldLabel: prop.label,
                  fieldType: prop.type,
                  value: clean,
                  enabled: true
                })
              );
            }
            onToast?.(`Default "${clean}" set for ${prop.collections.length} linked collections.`);
          } else {
            onToast?.(`Cleared default value for ${prop.label}.`);
          }
          markDirty();
          ctx.rerender();
        }, "setDefaultForLinked");
        const defRow = document.createElement("div");
        defRow.className = "tgp-field-row";
        defRow.style.marginTop = "12px";
        const defLabel = document.createElement("div");
        defLabel.innerHTML = '<div class="tgp-field-label">Default value on create</div><div class="tgp-field-hint">Set automatically on new records in linked collections.</div>';
        if (prop.type === "choice") {
          const opts = [
            { value: "", label: "None", icon: "ti-circle-minus" },
            ...prop.choices.filter((c) => c.active !== false).map((c) => ({
              value: c.label,
              label: c.label,
              icon: c.icon || NEUTRAL_DEFAULT_ICON
            }))
          ];
          const defSelect = createSelect({
            options: opts,
            value: currentSharedDefault,
            title: "Default option for linked collections",
            header: "Default value",
            onChange: /* @__PURE__ */ __name((val) => setDefaultForLinked(val), "onChange")
          });
          defRow.append(defLabel, defSelect.el);
          settingsSec.appendChild(defRow);
        } else if (prop.type === "datetime") {
          const opts = [
            { value: "", label: "None", icon: "ti-circle-minus" },
            ...DATE_DEFAULT_PRESETS
          ];
          const defSelect = createSelect({
            options: opts,
            value: currentSharedDefault,
            title: "Default date for linked collections",
            header: "Default date",
            onChange: /* @__PURE__ */ __name((val) => setDefaultForLinked(val), "onChange")
          });
          defRow.append(defLabel, defSelect.el);
          settingsSec.appendChild(defRow);
        } else {
          const defWrap = document.createElement("div");
          defWrap.className = "tgp-pull-controls";
          const defInput = document.createElement("input");
          defInput.type = prop.type === "number" ? "number" : "text";
          defInput.className = "tui-input tgp-default-input";
          defInput.value = currentSharedDefault;
          defInput.placeholder = "None";
          defInput.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") {
              ev.preventDefault();
              setDefaultForLinked(defInput.value);
            }
          });
          defInput.addEventListener("change", () => setDefaultForLinked(defInput.value));
          defWrap.appendChild(defInput);
          defRow.append(defLabel, defWrap);
          settingsSec.appendChild(defRow);
        }
      }
      container.appendChild(settingsSec);
    }, "renderPropertyPage");
    const renderArchivedPage = /* @__PURE__ */ __name((container, ctx) => {
      container.appendChild(
        createPageHeader(
          "Archived Global Properties",
          "Deleting removes the shared link only; collection fields and records stay untouched."
        )
      );
      const archived = getArchivedProps();
      if (archived.length === 0) {
        container.appendChild(createEmptyHint("No archived global properties."));
        return;
      }
      const list = document.createElement("div");
      list.className = "tgp-discover-list";
      for (const prop of archived) {
        const row = document.createElement("div");
        row.className = "tgp-discover-row";
        const left = document.createElement("div");
        left.className = "tgp-discover-left";
        left.innerHTML = `
				<span class="tgp-discover-icon">${renderIconHtml(prop.icon, NEUTRAL_DEFAULT_ICON)}</span>
				<div class="tgp-discover-meta">
					<div class="tgp-discover-title">${escapeHtml(prop.label)}</div>
					<div class="tgp-discover-sub">${escapeHtml(prop.type)} \xB7 ${prop.collections.length} linked</div>
				</div>
			`;
        const right = document.createElement("div");
        right.className = "tgp-discover-right";
        right.appendChild(
          createIconButton({
            icon: "ti-refresh",
            title: "Restore global property",
            onClick: /* @__PURE__ */ __name(() => {
              prop.archived = false;
              confirmDeletePropId = null;
              markDirty();
              ctx.setTab(`prop:${prop.id}`);
            }, "onClick")
          })
        );
        right.appendChild(
          createConfirmDeleteButton({
            confirming: confirmDeletePropId === prop.id,
            title: "Delete permanently",
            onArm: /* @__PURE__ */ __name(() => {
              confirmDeletePropId = prop.id;
              ctx.rerender();
            }, "onArm"),
            onConfirm: /* @__PURE__ */ __name(() => {
              draft.properties = draft.properties.filter((p) => p.id !== prop.id);
              confirmDeletePropId = null;
              markDirty();
              ctx.rerender();
            }, "onConfirm")
          })
        );
        row.append(left, right);
        list.appendChild(row);
      }
      container.appendChild(list);
    }, "renderArchivedPage");
    const {
      renderTemplatesPage,
      renderRearrangePage,
      renderDefaultsPage
    } = createExtraTabRenderers({
      draft,
      colSnapshots,
      getDiscovered: /* @__PURE__ */ __name(() => renderCache?.discovered || [], "getDiscovered"),
      markDirty,
      refreshLiveSnapshot,
      onToast
    });
    const initialTab = getActiveProps().length > 0 ? `prop:${getActiveProps()[0].id}` : TAB_DISCOVER;
    const modal = openSettingsModal({
      title: "Property Manager",
      iconClass: "ti-adjustments",
      searchPlaceholder: "Search\u2026",
      navItems: buildNavItems,
      initialTab,
      onBeforeRender: rebuildRenderCache,
      footerNote: /* @__PURE__ */ __name(() => {
        const total = getTotalPendingCollections();
        if (total === 0) return "All collections in sync.";
        return `${total} ${total === 1 ? "collection" : "collections"} out of sync.`;
      }, "footerNote"),
      footerActions: [
        {
          label: "Sync All",
          getLabel: /* @__PURE__ */ __name(() => {
            if (syncing) return "Syncing\u2026";
            const total = getTotalPendingCollections();
            return total > 0 ? `Sync All (${total})` : "Sync All";
          }, "getLabel"),
          isDisabled: /* @__PURE__ */ __name(() => syncing || getTotalPendingCollections() === 0, "isDisabled"),
          variant: "default",
          onClick: /* @__PURE__ */ __name((ctx) => runSync(getActiveProps(), ctx), "onClick")
        },
        {
          label: "Done",
          variant: "primary",
          onClick: /* @__PURE__ */ __name((ctx) => ctx.close(), "onClick")
        }
      ],
      renderPage: /* @__PURE__ */ __name((tabId, container, ctx) => {
        if (tabId === TAB_DISCOVER) {
          renderDiscoverPage(container, ctx);
          return;
        }
        if (tabId === TAB_NEW) {
          renderNewPropertyPage(container, ctx);
          return;
        }
        if (tabId === TAB_TEMPLATES) {
          renderTemplatesPage(container, ctx);
          return;
        }
        if (tabId === TAB_REARRANGE) {
          renderRearrangePage(container, ctx);
          return;
        }
        if (tabId === TAB_DEFAULTS) {
          renderDefaultsPage(container, ctx);
          return;
        }
        if (tabId === TAB_ARCHIVED) {
          renderArchivedPage(container, ctx);
          return;
        }
        if (tabId.startsWith("prop:")) {
          const propId = tabId.slice(5);
          const prop = draft.properties.find((p) => p.id === propId && !p.archived);
          if (prop) {
            renderPropertyPage(prop, container, ctx);
            return;
          }
        }
        renderDiscoverPage(container, ctx);
      }, "renderPage"),
      onClose: /* @__PURE__ */ __name(() => {
        if (configDirty) {
          onSaveConfig(draft);
        }
      }, "onClose"),
      ui
    });
    return modal;
  }
  __name(openGlobalPropertiesModal, "openGlobalPropertiesModal");

  // plugins/property-manager/src/plugin.js
  var Plugin = class extends AppPlugin {
    static {
      __name(this, "Plugin");
    }
    onLoad() {
      this._activeModal = null;
      this._cmdHandle = null;
      this._recordCreatedHandlerId = null;
      this._pendingTimers = /* @__PURE__ */ new Set();
      this._configStore = createThymerCustomConfigStore({
        plugin: this,
        customKey: "globalProperties",
        cachePrefix: "tgp_config_cache_v1",
        guardMs: 1e4,
        normalize: normalizeConfig,
        onUpdate: /* @__PURE__ */ __name((nextCfg) => {
          this._config = nextCfg;
          this._syncDefaultsListener();
        }, "onUpdate")
      });
      this._config = this._configStore.load();
      this._cmdHandle = this.ui.addCommandPaletteCommand({
        label: "Property Manager",
        icon: "ti-adjustments",
        onSelected: /* @__PURE__ */ __name(() => {
          this._openModal();
        }, "onSelected")
      });
      this._syncDefaultsListener();
    }
    onUnload() {
      for (const tid of this._pendingTimers || []) {
        clearTimeout(tid);
      }
      this._pendingTimers?.clear?.();
      if (this._recordCreatedHandlerId) {
        try {
          this.events?.off?.(this._recordCreatedHandlerId);
        } catch {
        }
        this._recordCreatedHandlerId = null;
      }
      try {
        this._activeModal?.close?.();
      } catch {
      }
      this._activeModal = null;
      try {
        this._cmdHandle?.remove?.();
      } catch {
      }
      this._cmdHandle = null;
    }
    _syncDefaultsListener() {
      const shouldListen = this._config?.defaults?.enabled !== false && (this._config?.defaults?.rules || []).some((r) => r.enabled !== false);
      if (!shouldListen) {
        if (this._recordCreatedHandlerId) {
          try {
            this.events?.off?.(this._recordCreatedHandlerId);
          } catch {
          }
          this._recordCreatedHandlerId = null;
        }
        return;
      }
      if (this._recordCreatedHandlerId || !this.events?.on) return;
      this._recordCreatedHandlerId = this.events.on("record.created", (ev) => {
        if (!ev?.recordGuid || !ev?.collectionGuid) return;
        const tid = setTimeout(() => {
          this._pendingTimers.delete(tid);
          try {
            const rec = this.data?.getRecord?.(ev.recordGuid);
            if (!rec) return;
            applyDefaultRulesToRecord(rec, ev.collectionGuid, this._config.defaults);
          } catch (err) {
            console.error("[Property Manager] Default values error:", err);
          }
        }, 60);
        this._pendingTimers.add(tid);
      });
    }
    _persistConfig(nextConfig) {
      this._configStore.commit(nextConfig).catch((err) => {
        console.error("[Property Manager] Failed to save plugin configuration:", err);
      });
    }
    async _openModal() {
      if (this._activeModal) {
        this._activeModal.close();
        this._activeModal = null;
      }
      let rawCollections = [];
      try {
        rawCollections = await this.data.getAllCollections() || [];
      } catch (err) {
        console.error("[Property Manager] Failed to load collections:", err);
        this.ui?.addToaster?.({
          title: "Property Manager",
          message: "Could not load workspace collections.",
          dismissible: true
        });
        return;
      }
      const collections = rawCollections.map((colApi) => {
        const cfg = colApi.getConfiguration?.() || {};
        return {
          guid: colApi.getGuid?.() || colApi.guid || "",
          name: colApi.getName?.() || cfg.name || "Collection",
          icon: cfg.icon || "ti-folder",
          managedFields: Boolean(cfg.managed?.fields),
          config: cfg,
          api: colApi
        };
      }).filter((c) => c.guid && !c.managedFields).sort((a, b) => a.name.localeCompare(b.name));
      this._activeModal = openGlobalPropertiesModal({
        config: this._config,
        collections,
        onSaveConfig: /* @__PURE__ */ __name((nextCfg) => this._persistConfig(nextCfg), "onSaveConfig"),
        onToast: /* @__PURE__ */ __name((message) => {
          this.ui?.addToaster?.({
            title: "Property Manager",
            message,
            dismissible: true,
            autoDestroyTime: 3500
          });
        }, "onToast"),
        ui: this.ui
      });
    }
  };
  return __toCommonJS(plugin_exports);
})();
