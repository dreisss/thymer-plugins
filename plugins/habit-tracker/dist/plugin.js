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

  // plugins/habit-tracker/src/plugin.js
  var plugin_exports = {};
  __export(plugin_exports, {
    Plugin: () => Plugin
  });

  // plugins/habit-tracker/src/schema.js
  var HABIT_TYPES = ["checkbox", "number", "select", "multiselect", "text", "quit"];
  var OPTION_COLORS = ["blue", "green", "orange", "purple", "pink", "cyan", "yellow", "red"];
  var ALL_DAYS_OF_WEEK = [0, 1, 2, 3, 4, 5, 6];
  function normalizeDaysOfWeek(raw) {
    if (!Array.isArray(raw) || raw.length === 0) return [...ALL_DAYS_OF_WEEK];
    const set = /* @__PURE__ */ new Set();
    for (const d of raw) {
      const n = Number(d);
      if (Number.isInteger(n) && n >= 0 && n <= 6) set.add(n);
    }
    return set.size > 0 ? [...set].sort((a, b) => a - b) : [...ALL_DAYS_OF_WEEK];
  }
  __name(normalizeDaysOfWeek, "normalizeDaysOfWeek");
  function isHabitInOffPeriod(habit, isoDate, catalog = null) {
    if (!isoDate || typeof isoDate !== "string" || !Array.isArray(catalog?.offPeriods)) return false;
    for (const period of catalog.offPeriods) {
      if (!period?.startDate || !period?.endDate) continue;
      if (isoDate < period.startDate || isoDate > period.endDate) continue;
      if (period.scope === "all") return true;
      if (Array.isArray(period.habitIds) && habit?.id && period.habitIds.includes(habit.id)) return true;
    }
    return false;
  }
  __name(isHabitInOffPeriod, "isHabitInOffPeriod");
  function isHabitScheduledForDate(habit, isoDate, catalog = null, entry = null) {
    if (!isoDate || typeof isoDate !== "string") return true;
    if (Array.isArray(entry?.extraHabits) && habit?.id && entry.extraHabits.includes(habit.id)) {
      return true;
    }
    const days = habit?.daysOfWeek;
    if (Array.isArray(days) && days.length > 0 && days.length < 7) {
      const [y, m, d] = isoDate.split("-").map(Number);
      if (y && m && d) {
        const dow = new Date(y, m - 1, d, 12, 0, 0).getDay();
        if (!days.includes(dow)) return false;
      }
    }
    if (isHabitInOffPeriod(habit, isoDate, catalog)) return false;
    return true;
  }
  __name(isHabitScheduledForDate, "isHabitScheduledForDate");
  function formatScheduleLabel(daysOfWeek) {
    const days = normalizeDaysOfWeek(daysOfWeek);
    if (days.length === 7) return "All week";
    const set = new Set(days);
    const ordered = [1, 2, 3, 4, 5, 6, 0].filter((d) => set.has(d));
    if (ordered.length === 2 && set.has(6) && set.has(0)) return "Weekends";
    const shortNames = { 1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat", 0: "Sun" };
    const orderIdx = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 0: 6 };
    const ranges = [];
    let start = ordered[0];
    let prev = ordered[0];
    for (let i = 1; i < ordered.length; i++) {
      const cur = ordered[i];
      if (orderIdx[cur] === orderIdx[prev] + 1) {
        prev = cur;
      } else {
        ranges.push(start === prev ? shortNames[start] : `${shortNames[start]}\u2013${shortNames[prev]}`);
        start = cur;
        prev = cur;
      }
    }
    ranges.push(start === prev ? shortNames[start] : `${shortNames[start]}\u2013${shortNames[prev]}`);
    return ranges.join(", ");
  }
  __name(formatScheduleLabel, "formatScheduleLabel");
  var TRACKER_FIELD_ID = "tracker_data";
  var TRACKER_FIELD_LABEL = "Tracker Data";
  var LEGACY_DEFAULT_ICONS = {
    "\u{1F3AF}": "ti-target",
    "\u{1F4DD}": "ti-checkbox",
    "ti-checklist": "ti-checkbox",
    "ti-list-check": "ti-checkbox",
    "\u{1F4C4}": "ti-book",
    "\u{1F4D6}": "ti-books",
    "\u{1F938}": "ti-activity",
    "\u{1F6B4}": "ti-bike",
    "\u23F0": "ti-alarm",
    "\u{1F6CF}\uFE0F": "ti-bed",
    "\u{1F373}": "ti-coffee",
    "\u{1F357}": "ti-tools-kitchen-2",
    "\u{1F305}": "ti-sunrise",
    "\u{1F3D9}\uFE0F": "ti-sun",
    "\u{1F306}": "ti-sunset",
    "\u{1F303}": "ti-moon",
    "\u{1F552}": "ti-clock",
    "\u{1F4CC}": "ti-folder",
    "\u2022": "ti-circle",
    "ti-point": "ti-circle"
  };
  function normalizeIcon(icon, fallback) {
    const raw = typeof icon === "string" ? icon.trim() : "";
    if (!raw) return fallback;
    return LEGACY_DEFAULT_ICONS[raw] || raw;
  }
  __name(normalizeIcon, "normalizeIcon");
  var DEFAULT_PERIOD_COLORS = {
    morning: "orange",
    after_lunch: "yellow",
    before_night: "purple",
    night: "blue"
  };
  var DEFAULT_ACTIVITIES_CONFIG = {
    periods: [
      { id: "morning", name: "Morning free time", icon: "ti-sunrise", color: "orange", active: true, order: 0 },
      { id: "after_lunch", name: "After lunch free time", icon: "ti-sun", color: "yellow", active: true, order: 1 },
      { id: "before_night", name: "Before night free time", icon: "ti-sunset", color: "purple", active: true, order: 2 },
      { id: "night", name: "Night free time", icon: "ti-moon", color: "blue", active: true, order: 3 }
    ],
    tags: [
      { id: "reading", label: "Reading", color: "blue", icon: "ti-book", active: true },
      { id: "study", label: "Study", color: "purple", icon: "ti-school", active: true },
      { id: "coding", label: "Coding", color: "cyan", icon: "ti-code", active: true },
      { id: "exercise", label: "Exercise", color: "green", icon: "ti-activity", active: true },
      { id: "rest", label: "Rest", color: "orange", icon: "ti-coffee", active: true }
    ],
    showMemory: true
  };
  var DEFAULT_CATALOG = {
    version: 1,
    groups: [
      { id: "goals", name: "goals", icon: "ti-target", order: 0 },
      { id: "tasks", name: "tasks", icon: "ti-checkbox", order: 1 }
    ],
    habits: [
      { id: "pages_read", groupId: "goals", name: "Pages Read", icon: "ti-books", color: "green", type: "number", target: 20, unit: "pages", active: true, order: 0 },
      { id: "stretching", groupId: "goals", name: "Stretching", icon: "ti-activity", color: "purple", type: "checkbox", active: true, order: 1 },
      {
        id: "exercise",
        groupId: "goals",
        name: "Exercise",
        icon: "ti-bike",
        color: "orange",
        type: "multiselect",
        options: [
          { id: "gym", label: "Gym", color: "blue", icon: "ti-barbell" },
          { id: "run", label: "Run", color: "green", icon: "ti-run" },
          { id: "walk", label: "Walk", color: "orange", icon: "ti-walk" }
        ],
        active: true,
        order: 2
      },
      { id: "wake_up", groupId: "tasks", name: "Wake up in time", icon: "ti-alarm", color: "yellow", type: "checkbox", active: true, order: 0 },
      { id: "make_bed", groupId: "tasks", name: "Make the bed", icon: "ti-bed", color: "cyan", type: "checkbox", active: true, order: 1 },
      { id: "breakfast", groupId: "tasks", name: "Breakfast", icon: "ti-coffee", color: "orange", type: "checkbox", active: true, order: 2 },
      { id: "lunch", groupId: "tasks", name: "Lunch", icon: "ti-tools-kitchen-2", color: "pink", type: "checkbox", active: true, order: 3 }
    ],
    activities: DEFAULT_ACTIVITIES_CONFIG
  };
  function generateUniqueId(label, existingIds = [], fallbackPrefix = "item") {
    const used = new Set(existingIds);
    const base = String(label || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || fallbackPrefix;
    if (!used.has(base)) return base;
    let n = 2;
    while (used.has(`${base}_${n}`)) n++;
    return `${base}_${n}`;
  }
  __name(generateUniqueId, "generateUniqueId");
  function getLocalIsoDate(now = /* @__PURE__ */ new Date()) {
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  __name(getLocalIsoDate, "getLocalIsoDate");
  function normalizeOptions(rawOptions) {
    if (!Array.isArray(rawOptions)) return [];
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (let i = 0; i < rawOptions.length; i++) {
      const item = rawOptions[i];
      const label = typeof item === "string" ? item.trim() : String(item?.label || "").trim();
      if (!label) continue;
      const id = typeof item === "object" && item?.id && !seen.has(item.id) ? String(item.id) : generateUniqueId(label, seen, "opt");
      seen.add(id);
      const color = typeof item === "object" && OPTION_COLORS.includes(item.color) ? item.color : OPTION_COLORS[out.length % OPTION_COLORS.length];
      const icon = typeof item === "object" && typeof item.icon === "string" && item.icon.trim() ? normalizeIcon(item.icon, "") : "";
      const opt = { id, label, color };
      if (icon) opt.icon = icon;
      out.push(opt);
    }
    return out;
  }
  __name(normalizeOptions, "normalizeOptions");
  function normalizeActivitiesConfig(raw) {
    const src = raw && typeof raw === "object" && Array.isArray(raw.periods) ? raw : DEFAULT_ACTIVITIES_CONFIG;
    const periodIds = /* @__PURE__ */ new Set();
    const periods = [];
    for (let i = 0; i < src.periods.length; i++) {
      const p = src.periods[i];
      if (!p || typeof p !== "object") continue;
      const name = String(p.name || "").trim();
      if (!name) continue;
      const id = p.id && !periodIds.has(String(p.id)) ? String(p.id) : generateUniqueId(name, periodIds, "period");
      periodIds.add(id);
      const color = OPTION_COLORS.includes(p.color) ? p.color : DEFAULT_PERIOD_COLORS[id] || OPTION_COLORS[periods.length % OPTION_COLORS.length];
      periods.push({
        id,
        name,
        icon: normalizeIcon(p.icon, "ti-clock"),
        color,
        active: p.active !== false,
        order: typeof p.order === "number" && Number.isFinite(p.order) ? p.order : i,
        archivedAt: typeof p.archivedAt === "string" ? p.archivedAt : null
      });
    }
    periods.sort((a, b) => a.order - b.order);
    periods.forEach((p, idx) => {
      p.order = idx;
    });
    const rawTags = Array.isArray(src.tags) ? src.tags : DEFAULT_ACTIVITIES_CONFIG.tags;
    const tagIds = /* @__PURE__ */ new Set();
    const tags = [];
    for (let i = 0; i < rawTags.length; i++) {
      const t = rawTags[i];
      const label = typeof t === "string" ? t.trim() : String(t?.label || "").trim();
      if (!label) continue;
      const id = typeof t === "object" && t?.id && !tagIds.has(String(t.id)) ? String(t.id) : generateUniqueId(label, tagIds, "act");
      tagIds.add(id);
      const color = typeof t === "object" && OPTION_COLORS.includes(t.color) ? t.color : OPTION_COLORS[tags.length % OPTION_COLORS.length];
      const icon = typeof t === "object" && typeof t.icon === "string" && t.icon.trim() ? normalizeIcon(t.icon, "") : "";
      const tagObj = {
        id,
        label,
        color,
        active: typeof t === "object" ? t.active !== false : true
      };
      if (icon) tagObj.icon = icon;
      tags.push(tagObj);
    }
    return {
      periods,
      tags,
      showMemory: src.showMemory !== false
    };
  }
  __name(normalizeActivitiesConfig, "normalizeActivitiesConfig");
  function normalizeCatalog(raw) {
    const src = raw && typeof raw === "object" && Array.isArray(raw.groups) && Array.isArray(raw.habits) ? raw : DEFAULT_CATALOG;
    const groupIds = /* @__PURE__ */ new Set();
    const groups = [];
    for (let i = 0; i < src.groups.length; i++) {
      const g = src.groups[i];
      if (!g || typeof g !== "object") continue;
      const name = String(g.name || "").trim() || `Group ${i + 1}`;
      const id = g.id && !groupIds.has(String(g.id)) ? String(g.id) : generateUniqueId(name, groupIds, "group");
      groupIds.add(id);
      groups.push({
        id,
        name,
        icon: normalizeIcon(g.icon, "ti-folder"),
        order: typeof g.order === "number" && Number.isFinite(g.order) ? g.order : i
      });
    }
    if (groups.length === 0) {
      groups.push({ id: "general", name: "general", icon: "ti-folder", order: 0 });
      groupIds.add("general");
    }
    groups.sort((a, b) => a.order - b.order);
    groups.forEach((g, idx) => {
      g.order = idx;
    });
    const fallbackGroupId = groups[0].id;
    const habitIds = /* @__PURE__ */ new Set();
    const habits = [];
    for (let i = 0; i < src.habits.length; i++) {
      const h = src.habits[i];
      if (!h || typeof h !== "object") continue;
      const name = String(h.name || "").trim();
      if (!name) continue;
      const id = h.id && !habitIds.has(String(h.id)) ? String(h.id) : generateUniqueId(name, habitIds, "habit");
      habitIds.add(id);
      const type = HABIT_TYPES.includes(h.type) ? h.type : "checkbox";
      const groupId = groupIds.has(h.groupId) ? h.groupId : fallbackGroupId;
      const color = OPTION_COLORS.includes(h.color) ? h.color : OPTION_COLORS[habits.length % OPTION_COLORS.length];
      const normalized = {
        id,
        groupId,
        name,
        icon: normalizeIcon(h.icon, "ti-circle"),
        color,
        type,
        daysOfWeek: normalizeDaysOfWeek(h.daysOfWeek),
        active: h.active !== false,
        order: typeof h.order === "number" && Number.isFinite(h.order) ? h.order : i,
        createdAt: typeof h.createdAt === "string" ? h.createdAt : null,
        archivedAt: typeof h.archivedAt === "string" ? h.archivedAt : null
      };
      if (type === "number") {
        const targetNum = Number(h.target);
        if (Number.isFinite(targetNum) && targetNum > 0) normalized.target = targetNum;
        if (typeof h.unit === "string" && h.unit.trim()) normalized.unit = h.unit.trim();
      }
      if (type === "quit") {
        const ts = typeof h.quitStartedAt === "string" && !Number.isNaN(Date.parse(h.quitStartedAt)) ? h.quitStartedAt : (/* @__PURE__ */ new Date()).toISOString();
        normalized.quitStartedAt = ts;
        const targetDays = Number(h.target);
        if (Number.isFinite(targetDays) && targetDays > 0) normalized.target = targetDays;
      }
      if (type === "select" || type === "multiselect") {
        normalized.options = normalizeOptions(h.options);
        if (Array.isArray(h.preferredOptionIds)) {
          const validIds = new Set(normalized.options.map((o) => o.id));
          const pref = [...new Set(h.preferredOptionIds.filter((id2) => typeof id2 === "string" && validIds.has(id2)))];
          if (pref.length > 0) normalized.preferredOptionIds = pref;
        }
      }
      habits.push(normalized);
    }
    function normalizeOffPeriods(raw2) {
      if (!Array.isArray(raw2)) return [];
      const seenIds = /* @__PURE__ */ new Set();
      const result = [];
      const isoRe = /^\d{4}-\d{2}-\d{2}$/;
      for (const item of raw2) {
        if (!item || typeof item !== "object") continue;
        const s = typeof item.startDate === "string" && isoRe.test(item.startDate) ? item.startDate : "";
        const e = typeof item.endDate === "string" && isoRe.test(item.endDate) ? item.endDate : "";
        if (!s || !e) continue;
        const startDate = s <= e ? s : e;
        const endDate = s <= e ? e : s;
        const id = generateUniqueId(item.id || item.name || "off", seenIds, "off");
        seenIds.add(id);
        const name = typeof item.name === "string" && item.name.trim() ? item.name.trim() : "Time Off";
        const scope = item.scope === "selected" ? "selected" : "all";
        const habitIds2 = scope === "selected" && Array.isArray(item.habitIds) ? [...new Set(item.habitIds.filter((hid) => typeof hid === "string" && hid.trim()))] : [];
        result.push({ id, name, startDate, endDate, scope, habitIds: habitIds2 });
      }
      result.sort((a, b) => a.startDate.localeCompare(b.startDate) || a.endDate.localeCompare(b.endDate));
      return result;
    }
    __name(normalizeOffPeriods, "normalizeOffPeriods");
    return {
      version: 1,
      groups,
      habits,
      activities: normalizeActivitiesConfig(src.activities),
      offPeriods: normalizeOffPeriods(src.offPeriods)
    };
  }
  __name(normalizeCatalog, "normalizeCatalog");
  function parseDailyEntry(rawText) {
    const empty = { v: 1, values: {}, activities: {}, memory: "", extraHabits: [] };
    if (!rawText || typeof rawText !== "string") return empty;
    const trimmed = rawText.trim();
    if (!trimmed) return empty;
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === "object") {
        const values = parsed.values && typeof parsed.values === "object" && !Array.isArray(parsed.values) ? { ...parsed.values } : {};
        const activities = {};
        if (parsed.activities && typeof parsed.activities === "object" && !Array.isArray(parsed.activities)) {
          for (const [pid, arr] of Object.entries(parsed.activities)) {
            if (Array.isArray(arr)) {
              const clean = arr.filter((id) => typeof id === "string" && id.trim().length > 0);
              if (clean.length > 0) activities[pid] = clean;
            }
          }
        }
        const memory = typeof parsed.memory === "string" ? parsed.memory : "";
        const extraHabits = Array.isArray(parsed.extraHabits) ? [...new Set(parsed.extraHabits.filter((id) => typeof id === "string" && id.trim().length > 0))] : [];
        return { v: 1, values, activities, memory, extraHabits };
      }
    } catch {
    }
    return empty;
  }
  __name(parseDailyEntry, "parseDailyEntry");
  function serializeDailyEntry(entry) {
    const cleanValues = {};
    const values = entry?.values || {};
    for (const [k, v] of Object.entries(values)) {
      if (v === void 0 || v === null || v === false || v === "") continue;
      if (Array.isArray(v) && v.length === 0) continue;
      cleanValues[k] = v;
    }
    const cleanActivities = {};
    const activities = entry?.activities || {};
    for (const [pid, arr] of Object.entries(activities)) {
      if (!Array.isArray(arr)) continue;
      const list = arr.filter((id) => typeof id === "string" && id.trim().length > 0);
      if (list.length > 0) cleanActivities[pid] = list;
    }
    const memory = typeof entry?.memory === "string" ? entry.memory.trim() : "";
    const cleanExtraHabits = Array.isArray(entry?.extraHabits) ? [...new Set(entry.extraHabits.filter((id) => typeof id === "string" && id.trim().length > 0))] : [];
    const hasValues = Object.keys(cleanValues).length > 0;
    const hasActivities = Object.keys(cleanActivities).length > 0;
    if (!hasValues && !hasActivities && !memory && cleanExtraHabits.length === 0) return "";
    const payload = { v: 1, values: cleanValues };
    if (hasActivities) payload.activities = cleanActivities;
    if (memory) payload.memory = memory;
    if (cleanExtraHabits.length > 0) payload.extraHabits = cleanExtraHabits;
    return JSON.stringify(payload);
  }
  __name(serializeDailyEntry, "serializeDailyEntry");
  function hasRecordedValue(habit, value) {
    if (value === void 0 || value === null) return false;
    switch (habit?.type) {
      case "checkbox":
        return value === true;
      case "number":
        return typeof value === "number" && Number.isFinite(value) && value > 0;
      case "select":
        return typeof value === "string" && value.trim().length > 0;
      case "multiselect":
        return Array.isArray(value) && value.length > 0;
      case "text":
        return typeof value === "string" && value.trim().length > 0;
      case "quit":
        return value === "slipped" || value?.slipped === true;
      default:
        return Boolean(value);
    }
  }
  __name(hasRecordedValue, "hasRecordedValue");
  function isHabitCompleted(habit, value) {
    if (habit?.type === "quit") {
      return !(value === "slipped" || value?.slipped === true);
    }
    if (habit?.type === "number" && typeof habit.target === "number" && habit.target > 0) {
      return typeof value === "number" && Number.isFinite(value) && value >= habit.target;
    }
    if ((habit?.type === "select" || habit?.type === "multiselect") && Array.isArray(habit.preferredOptionIds) && habit.preferredOptionIds.length > 0) {
      const prefSet = new Set(habit.preferredOptionIds);
      if (habit.type === "select") {
        return typeof value === "string" && prefSet.has(value);
      }
      return Array.isArray(value) && value.some((id) => prefSet.has(id));
    }
    return hasRecordedValue(habit, value);
  }
  __name(isHabitCompleted, "isHabitCompleted");
  function formatQuitElapsed(startIso, targetDays = 0, nowMs = Date.now()) {
    const startMs = Date.parse(startIso || "");
    const totalMs = Number.isFinite(startMs) ? Math.max(0, nowMs - startMs) : 0;
    const totalSec = Math.floor(totalMs / 1e3);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor(totalSec % 86400 / 3600);
    const mins = Math.floor(totalSec % 3600 / 60);
    const secs = totalSec % 60;
    let line1 = "";
    let line2 = "";
    if (days > 0) {
      line1 = `${days}d, ${hours}h`;
      line2 = `${mins}m, ${secs}s`;
    } else if (hours > 0) {
      line1 = `${hours}h, ${mins}m`;
      line2 = `${secs}s`;
    } else {
      line1 = `${mins}m, ${secs}s`;
      line2 = "";
    }
    const elapsedDays = totalMs / 864e5;
    const goalDays = targetDays > 0 ? targetDays : elapsedDays < 1 ? 1 : elapsedDays < 7 ? 7 : elapsedDays < 30 ? 30 : elapsedDays < 90 ? 90 : 365;
    const pct = Math.min(100, Math.round(elapsedDays / goalDays * 100));
    return { line1, line2, days, totalMs, pct };
  }
  __name(formatQuitElapsed, "formatQuitElapsed");
  function resetQuitHabit(catalog, habitId, atIso = (/* @__PURE__ */ new Date()).toISOString()) {
    const next = normalizeCatalog(catalog);
    const habit = next.habits.find((h) => h.id === habitId);
    if (!habit || habit.type !== "quit") return next;
    habit.quitStartedAt = atIso;
    return next;
  }
  __name(resetQuitHabit, "resetQuitHabit");
  function getVisibleGroupsForDay(catalog, values = {}, dayIso = null, extraHabits = []) {
    const entry = { extraHabits: Array.isArray(extraHabits) ? extraHabits : [] };
    const byGroup = /* @__PURE__ */ new Map();
    for (const g of catalog.groups) {
      byGroup.set(g.id, []);
    }
    for (const habit of catalog.habits) {
      const val = values[habit.id];
      const scheduled = isHabitScheduledForDate(habit, dayIso, catalog, entry);
      const isVisible = habit.active && scheduled || hasRecordedValue(habit, val);
      if (!isVisible) continue;
      const bucket = byGroup.get(habit.groupId) || byGroup.get(catalog.groups[0]?.id);
      if (bucket) bucket.push(habit);
    }
    const result = [];
    for (const group of catalog.groups) {
      const list = byGroup.get(group.id) || [];
      if (list.length === 0) continue;
      list.sort((a, b) => a.order - b.order);
      result.push({ group, habits: list });
    }
    return result;
  }
  __name(getVisibleGroupsForDay, "getVisibleGroupsForDay");
  function getUnscheduledActiveHabitsForDay(catalog, values = {}, dayIso = null, extraHabits = []) {
    const entry = { extraHabits: Array.isArray(extraHabits) ? extraHabits : [] };
    return (catalog?.habits || []).filter((habit) => {
      if (!habit.active) return false;
      if (isHabitScheduledForDate(habit, dayIso, catalog, entry)) return false;
      if (hasRecordedValue(habit, values[habit.id])) return false;
      return true;
    }).sort((a, b) => a.order - b.order);
  }
  __name(getUnscheduledActiveHabitsForDay, "getUnscheduledActiveHabitsForDay");
  function computeDayProgress(catalog, values = {}, dayIso = null, extraHabits = []) {
    const entry = { extraHabits: Array.isArray(extraHabits) ? extraHabits : [] };
    let done = 0;
    let total = 0;
    for (const habit of catalog.habits) {
      if (!habit.active || !isHabitScheduledForDate(habit, dayIso, catalog, entry)) continue;
      total++;
      if (isHabitCompleted(habit, values[habit.id])) done++;
    }
    return { done, total };
  }
  __name(computeDayProgress, "computeDayProgress");
  function addHabit(catalog, input) {
    const next = normalizeCatalog(catalog);
    const name = String(input?.name || "").trim();
    if (!name) return next;
    const id = generateUniqueId(name, next.habits.map((h) => h.id), "habit");
    const groupId = next.groups.some((g) => g.id === input.groupId) ? input.groupId : next.groups[0].id;
    const type = HABIT_TYPES.includes(input.type) ? input.type : "checkbox";
    const groupHabits = next.habits.filter((h) => h.groupId === groupId);
    const order = groupHabits.length > 0 ? Math.max(...groupHabits.map((h) => h.order)) + 1 : 0;
    const habit = {
      id,
      groupId,
      name,
      icon: normalizeIcon(input.icon, "ti-circle"),
      color: OPTION_COLORS.includes(input.color) ? input.color : OPTION_COLORS[next.habits.length % OPTION_COLORS.length],
      type,
      daysOfWeek: normalizeDaysOfWeek(input.daysOfWeek),
      active: true,
      order,
      createdAt: getLocalIsoDate(),
      archivedAt: null
    };
    if (type === "number") {
      const targetNum = Number(input.target);
      if (Number.isFinite(targetNum) && targetNum > 0) habit.target = targetNum;
      if (typeof input.unit === "string" && input.unit.trim()) habit.unit = input.unit.trim();
    }
    if (type === "quit") {
      habit.quitStartedAt = typeof input.quitStartedAt === "string" && !Number.isNaN(Date.parse(input.quitStartedAt)) ? input.quitStartedAt : (/* @__PURE__ */ new Date()).toISOString();
      const targetDays = Number(input.target);
      if (Number.isFinite(targetDays) && targetDays > 0) habit.target = targetDays;
    }
    if (type === "select" || type === "multiselect") {
      habit.options = normalizeOptions(input.options);
      if (Array.isArray(input.preferredOptionIds)) {
        const validIds = new Set(habit.options.map((o) => o.id));
        const pref = [...new Set(input.preferredOptionIds.filter((id2) => typeof id2 === "string" && validIds.has(id2)))];
        if (pref.length > 0) habit.preferredOptionIds = pref;
      }
    }
    next.habits.push(habit);
    return next;
  }
  __name(addHabit, "addHabit");
  function updateHabit(catalog, habitId, patch) {
    const next = normalizeCatalog(catalog);
    const habit = next.habits.find((h) => h.id === habitId);
    if (!habit || !patch) return next;
    if (typeof patch.name === "string" && patch.name.trim()) habit.name = patch.name.trim();
    if (typeof patch.icon === "string" && patch.icon.trim()) habit.icon = patch.icon.trim();
    if (typeof patch.color === "string" && OPTION_COLORS.includes(patch.color)) habit.color = patch.color;
    if (typeof patch.groupId === "string" && next.groups.some((g) => g.id === patch.groupId)) {
      habit.groupId = patch.groupId;
    }
    if (Array.isArray(patch.daysOfWeek)) {
      habit.daysOfWeek = normalizeDaysOfWeek(patch.daysOfWeek);
    }
    if (habit.type === "number" || patch.type === "number") {
      if (patch.target !== void 0) {
        const tNum = Number(patch.target);
        if (Number.isFinite(tNum) && tNum > 0) habit.target = tNum;
        else delete habit.target;
      }
      if (patch.unit !== void 0) {
        const cleanUnit = String(patch.unit || "").trim();
        if (cleanUnit) habit.unit = cleanUnit;
        else delete habit.unit;
      }
    }
    if (habit.type === "quit" || patch.type === "quit") {
      if (typeof patch.quitStartedAt === "string" && !Number.isNaN(Date.parse(patch.quitStartedAt))) {
        habit.quitStartedAt = patch.quitStartedAt;
      }
      if (patch.target !== void 0) {
        const tDays = Number(patch.target);
        if (Number.isFinite(tDays) && tDays > 0) habit.target = tDays;
        else delete habit.target;
      }
    }
    if (typeof patch.type === "string" && HABIT_TYPES.includes(patch.type)) {
      habit.type = patch.type;
      if (patch.type === "select" || patch.type === "multiselect") {
        habit.options = normalizeOptions(patch.options ?? habit.options);
      } else {
        delete habit.options;
        delete habit.preferredOptionIds;
      }
    } else if (patch.options !== void 0 && (habit.type === "select" || habit.type === "multiselect")) {
      habit.options = normalizeOptions(patch.options);
    }
    if (habit.type === "select" || habit.type === "multiselect") {
      const rawPref = patch.preferredOptionIds !== void 0 ? patch.preferredOptionIds : habit.preferredOptionIds;
      if (Array.isArray(rawPref)) {
        const validIds = new Set((habit.options || []).map((o) => o.id));
        const pref = [...new Set(rawPref.filter((id) => typeof id === "string" && validIds.has(id)))];
        if (pref.length > 0) habit.preferredOptionIds = pref;
        else delete habit.preferredOptionIds;
      }
    }
    return next;
  }
  __name(updateHabit, "updateHabit");
  function setHabitActive(catalog, habitId, active) {
    const next = normalizeCatalog(catalog);
    const habit = next.habits.find((h) => h.id === habitId);
    if (!habit) return next;
    habit.active = Boolean(active);
    habit.archivedAt = habit.active ? null : getLocalIsoDate();
    return next;
  }
  __name(setHabitActive, "setHabitActive");
  function deleteHabit(catalog, habitId) {
    const next = normalizeCatalog(catalog);
    next.habits = next.habits.filter((h) => h.id !== habitId);
    return next;
  }
  __name(deleteHabit, "deleteHabit");
  function moveHabitInGroup(catalog, groupId, fromIndex, toIndex) {
    const next = normalizeCatalog(catalog);
    const siblings = next.habits.filter((h) => h.groupId === groupId && h.active).sort((a, b) => a.order - b.order);
    if (fromIndex < 0 || toIndex < 0 || fromIndex >= siblings.length || toIndex >= siblings.length || fromIndex === toIndex) {
      return next;
    }
    const [moved] = siblings.splice(fromIndex, 1);
    siblings.splice(toIndex, 0, moved);
    siblings.forEach((h, i) => {
      h.order = i;
    });
    return next;
  }
  __name(moveHabitInGroup, "moveHabitInGroup");
  function addGroup(catalog, input) {
    const next = normalizeCatalog(catalog);
    const name = String(input?.name || "").trim();
    if (!name) return next;
    const id = generateUniqueId(name, next.groups.map((g) => g.id), "group");
    next.groups.push({
      id,
      name,
      icon: normalizeIcon(input.icon, "ti-folder"),
      order: next.groups.length
    });
    return next;
  }
  __name(addGroup, "addGroup");
  function updateGroup(catalog, groupId, patch) {
    const next = normalizeCatalog(catalog);
    const group = next.groups.find((g) => g.id === groupId);
    if (!group || !patch) return next;
    if (typeof patch.name === "string" && patch.name.trim()) group.name = patch.name.trim();
    if (typeof patch.icon === "string" && patch.icon.trim()) group.icon = patch.icon.trim();
    return next;
  }
  __name(updateGroup, "updateGroup");
  function moveGroup(catalog, fromIndex, toIndex) {
    const next = normalizeCatalog(catalog);
    if (fromIndex < 0 || toIndex < 0 || fromIndex >= next.groups.length || toIndex >= next.groups.length || fromIndex === toIndex) {
      return next;
    }
    const [moved] = next.groups.splice(fromIndex, 1);
    next.groups.splice(toIndex, 0, moved);
    next.groups.forEach((g, i) => {
      g.order = i;
    });
    return next;
  }
  __name(moveGroup, "moveGroup");
  function deleteGroup(catalog, groupId) {
    const next = normalizeCatalog(catalog);
    if (next.groups.length <= 1) return next;
    const remaining = next.groups.filter((g) => g.id !== groupId);
    if (remaining.length === next.groups.length) return next;
    remaining.forEach((g, i) => {
      g.order = i;
    });
    const fallbackGroupId = remaining[0].id;
    let nextOrder = next.habits.filter((h) => h.groupId === fallbackGroupId).reduce((max, h) => Math.max(max, h.order), -1) + 1;
    for (const h of next.habits) {
      if (h.groupId === groupId) {
        h.groupId = fallbackGroupId;
        h.order = nextOrder++;
      }
    }
    next.groups = remaining;
    return next;
  }
  __name(deleteGroup, "deleteGroup");
  function setActivitiesShowMemory(catalog, showMemory) {
    const next = normalizeCatalog(catalog);
    next.activities.showMemory = Boolean(showMemory);
    return next;
  }
  __name(setActivitiesShowMemory, "setActivitiesShowMemory");
  function addOptionToHabit(catalog, habitId, label) {
    const next = normalizeCatalog(catalog);
    const habit = next.habits.find((h) => h.id === habitId);
    const clean = String(label || "").trim();
    if (!habit || !clean || habit.type !== "select" && habit.type !== "multiselect") {
      return { catalog: next, option: null };
    }
    habit.options = normalizeOptions(habit.options);
    const existing = habit.options.find((o) => o.label.toLowerCase() === clean.toLowerCase());
    if (existing) return { catalog: next, option: existing };
    const id = generateUniqueId(clean, habit.options.map((o) => o.id), "opt");
    const color = OPTION_COLORS[habit.options.length % OPTION_COLORS.length];
    const option = { id, label: clean, color };
    habit.options.push(option);
    return { catalog: next, option };
  }
  __name(addOptionToHabit, "addOptionToHabit");
  function getVisiblePeriodsForDay(catalog, activitiesMap = {}) {
    const periods = catalog?.activities?.periods || [];
    return periods.filter((p) => p.active || Array.isArray(activitiesMap[p.id]) && activitiesMap[p.id].length > 0).sort((a, b) => a.order - b.order);
  }
  __name(getVisiblePeriodsForDay, "getVisiblePeriodsForDay");
  function computeActivitiesProgress(catalog, activitiesMap = {}) {
    const periods = catalog?.activities?.periods || [];
    let filled = 0;
    let total = 0;
    for (const p of periods) {
      if (!p.active) continue;
      total++;
      if (Array.isArray(activitiesMap[p.id]) && activitiesMap[p.id].length > 0) filled++;
    }
    return { filled, total };
  }
  __name(computeActivitiesProgress, "computeActivitiesProgress");
  function addActivityPeriod(catalog, input) {
    const next = normalizeCatalog(catalog);
    const name = String(input?.name || "").trim();
    if (!name) return next;
    const id = generateUniqueId(name, next.activities.periods.map((p) => p.id), "period");
    const color = OPTION_COLORS.includes(input?.color) ? input.color : OPTION_COLORS[next.activities.periods.length % OPTION_COLORS.length];
    next.activities.periods.push({
      id,
      name,
      icon: normalizeIcon(input.icon, "ti-clock"),
      color,
      active: true,
      order: next.activities.periods.length,
      archivedAt: null
    });
    return next;
  }
  __name(addActivityPeriod, "addActivityPeriod");
  function updateActivityPeriod(catalog, periodId, patch) {
    const next = normalizeCatalog(catalog);
    const period = next.activities.periods.find((p) => p.id === periodId);
    if (!period || !patch) return next;
    if (typeof patch.name === "string" && patch.name.trim()) period.name = patch.name.trim();
    if (typeof patch.icon === "string" && patch.icon.trim()) period.icon = patch.icon.trim();
    if (typeof patch.color === "string" && OPTION_COLORS.includes(patch.color)) period.color = patch.color;
    return next;
  }
  __name(updateActivityPeriod, "updateActivityPeriod");
  function setActivityPeriodActive(catalog, periodId, active) {
    const next = normalizeCatalog(catalog);
    const period = next.activities.periods.find((p) => p.id === periodId);
    if (!period) return next;
    period.active = Boolean(active);
    period.archivedAt = period.active ? null : getLocalIsoDate();
    return next;
  }
  __name(setActivityPeriodActive, "setActivityPeriodActive");
  function deleteActivityPeriod(catalog, periodId) {
    const next = normalizeCatalog(catalog);
    next.activities.periods = next.activities.periods.filter((p) => p.id !== periodId);
    next.activities.periods.forEach((p, idx) => {
      p.order = idx;
    });
    return next;
  }
  __name(deleteActivityPeriod, "deleteActivityPeriod");
  function moveActivityPeriod(catalog, fromIndex, toIndex) {
    const next = normalizeCatalog(catalog);
    const activeList = next.activities.periods.filter((p) => p.active).sort((a, b) => a.order - b.order);
    if (fromIndex < 0 || toIndex < 0 || fromIndex >= activeList.length || toIndex >= activeList.length || fromIndex === toIndex) {
      return next;
    }
    const [moved] = activeList.splice(fromIndex, 1);
    activeList.splice(toIndex, 0, moved);
    activeList.forEach((p, i) => {
      p.order = i;
    });
    return next;
  }
  __name(moveActivityPeriod, "moveActivityPeriod");
  function addActivityTag(catalog, label, color = null) {
    const next = normalizeCatalog(catalog);
    const clean = String(label || "").trim();
    if (!clean) return { catalog: next, tag: null };
    const existing = next.activities.tags.find((t) => t.label.toLowerCase() === clean.toLowerCase());
    if (existing) {
      existing.active = true;
      return { catalog: next, tag: existing };
    }
    const id = generateUniqueId(clean, next.activities.tags.map((t) => t.id), "act");
    const tag = {
      id,
      label: clean,
      color: OPTION_COLORS.includes(color) ? color : OPTION_COLORS[next.activities.tags.length % OPTION_COLORS.length],
      active: true
    };
    next.activities.tags.push(tag);
    return { catalog: next, tag };
  }
  __name(addActivityTag, "addActivityTag");
  function updateActivityTag(catalog, tagId, patch) {
    const next = normalizeCatalog(catalog);
    const tag = next.activities.tags.find((t) => t.id === tagId);
    if (!tag || !patch) return next;
    if (typeof patch.label === "string" && patch.label.trim()) tag.label = patch.label.trim();
    if (typeof patch.color === "string" && OPTION_COLORS.includes(patch.color)) tag.color = patch.color;
    if (typeof patch.icon === "string") {
      const clean = patch.icon.trim();
      if (clean) tag.icon = normalizeIcon(clean, "");
      else delete tag.icon;
    }
    if (typeof patch.active === "boolean") tag.active = patch.active;
    return next;
  }
  __name(updateActivityTag, "updateActivityTag");
  function deleteActivityTag(catalog, tagId) {
    const next = normalizeCatalog(catalog);
    next.activities.tags = next.activities.tags.filter((t) => t.id !== tagId);
    return next;
  }
  __name(deleteActivityTag, "deleteActivityTag");
  function addOffPeriod(catalog, { name, startDate, endDate, scope = "all", habitIds = [] }) {
    const next = normalizeCatalog(catalog);
    const cleanName = String(name || "").trim() || "Time Off";
    const id = generateUniqueId(cleanName, (next.offPeriods || []).map((p) => p.id), "off");
    const updated = normalizeCatalog({
      ...next,
      offPeriods: [
        ...next.offPeriods || [],
        { id, name: cleanName, startDate, endDate, scope, habitIds }
      ]
    });
    return updated;
  }
  __name(addOffPeriod, "addOffPeriod");
  function updateOffPeriod(catalog, id, patch) {
    const next = normalizeCatalog(catalog);
    const updatedList = (next.offPeriods || []).map((p) => p.id === id ? { ...p, ...patch, id } : p);
    return normalizeCatalog({ ...next, offPeriods: updatedList });
  }
  __name(updateOffPeriod, "updateOffPeriod");
  function deleteOffPeriod(catalog, id) {
    const next = normalizeCatalog(catalog);
    return normalizeCatalog({
      ...next,
      offPeriods: (next.offPeriods || []).filter((p) => p.id !== id)
    });
  }
  __name(deleteOffPeriod, "deleteOffPeriod");

  // plugins/habit-tracker/src/storage.js
  var COLLAPSED_GROUPS_KEY = "dreisss.habitTracker.collapsedGroups.v1";
  var CATALOG_CACHE_KEY = "dreisss.habitTracker.catalog.v1";
  var CATALOG_SAVED_AT_KEY = "dreisss.habitTracker.catalogSavedAt.v1";
  async function findJournalCollection(dataApi) {
    if (!dataApi || typeof dataApi.getAllCollections !== "function") return null;
    try {
      const collections = await dataApi.getAllCollections();
      return collections.find((col) => typeof col.isJournalPlugin === "function" && col.isJournalPlugin()) || null;
    } catch {
      return null;
    }
  }
  __name(findJournalCollection, "findJournalCollection");
  async function ensureTrackerField(journalCol) {
    if (!journalCol || typeof journalCol.getConfiguration !== "function") return false;
    const cfg = journalCol.getConfiguration();
    if (!cfg || !Array.isArray(cfg.fields)) return false;
    const existing = cfg.fields.find(
      (f) => f && (f.id === TRACKER_FIELD_ID || f.label === TRACKER_FIELD_LABEL)
    );
    const isInPageFields = Array.isArray(cfg.page_field_ids) && cfg.page_field_ids.some((id) => id === TRACKER_FIELD_ID || id === existing?.id);
    if (existing && existing.active !== false && !isInPageFields) {
      return true;
    }
    const nextFields = existing ? cfg.fields.map((f) => f === existing ? { ...f, active: true, type: "text" } : f) : [
      ...cfg.fields,
      {
        id: TRACKER_FIELD_ID,
        label: TRACKER_FIELD_LABEL,
        type: "text",
        icon: "ti-checkbox",
        active: true,
        many: false,
        read_only: false
      }
    ];
    const nextPageFieldIds = Array.isArray(cfg.page_field_ids) ? cfg.page_field_ids.filter((id) => id !== TRACKER_FIELD_ID && id !== existing?.id) : [];
    const nextCfg = {
      ...cfg,
      fields: nextFields,
      page_field_ids: nextPageFieldIds
    };
    try {
      if (typeof journalCol.saveConfiguration === "function") {
        return Boolean(await journalCol.saveConfiguration(nextCfg));
      }
    } catch (err) {
      console.error("[Habit Tracker] Failed to register tracker_data field on Journal:", err);
    }
    return false;
  }
  __name(ensureTrackerField, "ensureTrackerField");
  function getTrackerProperty(record) {
    if (!record || typeof record.prop !== "function") return null;
    return record.prop(TRACKER_FIELD_ID) || record.prop(TRACKER_FIELD_LABEL) || null;
  }
  __name(getTrackerProperty, "getTrackerProperty");
  function readDayEntry(record) {
    const prop = getTrackerProperty(record);
    const raw = prop?.text?.() || "";
    return parseDailyEntry(raw);
  }
  __name(readDayEntry, "readDayEntry");
  async function writeDayEntry(record, entry, journalCol = null) {
    if (!record) return false;
    let prop = getTrackerProperty(record);
    if (!prop && journalCol) {
      await ensureTrackerField(journalCol);
      prop = getTrackerProperty(record);
    }
    if (!prop || typeof prop.set !== "function") return false;
    const serialized = serializeDailyEntry(entry);
    if ((prop.text?.() || "") === serialized) return true;
    prop.set(serialized);
    return true;
  }
  __name(writeDayEntry, "writeDayEntry");
  function readLegacyCatalogCache(storage) {
    if (!storage || typeof storage.getItem !== "function") return null;
    try {
      const raw = storage.getItem(CATALOG_CACHE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || !Array.isArray(data.habits)) return null;
      return {
        data: normalizeCatalog(data),
        savedAt: Number(storage.getItem(CATALOG_SAVED_AT_KEY) || 0) || 0
      };
    } catch {
      return null;
    }
  }
  __name(readLegacyCatalogCache, "readLegacyCatalogCache");
  function loadCollapsedGroups() {
    try {
      if (typeof localStorage === "undefined") return /* @__PURE__ */ new Set();
      const raw = localStorage.getItem(COLLAPSED_GROUPS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return /* @__PURE__ */ new Set();
    }
  }
  __name(loadCollapsedGroups, "loadCollapsedGroups");
  function saveCollapsedGroups(set) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(COLLAPSED_GROUPS_KEY, JSON.stringify([...set]));
      }
    } catch {
    }
  }
  __name(saveCollapsedGroups, "saveCollapsedGroups");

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

		/* ====== Radio / Option Cards ====== */
		.tui-option-grid {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 8px;
		}

		.tui-option-card {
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

		.tui-option-card:hover {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 5%, transparent));
		}

		.tui-option-card.tui-option-active {
			border-color: var(--color-primary-500);
			box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-primary-500) 40%, transparent);
		}

		.tui-radio-dot {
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

		.tui-option-card.tui-option-active .tui-radio-dot {
			border-color: var(--color-primary-500);
		}

		.tui-option-card.tui-option-active .tui-radio-dot::after {
			content: '';
			width: 7px;
			height: 7px;
			border-radius: 50%;
			background: var(--color-primary-500);
		}

		/* ====== Inputs & Buttons ====== */
		.tui-input,
		.tui-select {
			flex: 1;
			min-width: 0;
			height: 30px;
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

		.tui-select option {
			background: var(--cmdpal-bg-color, var(--panel-bg-color));
			color: var(--text-default, inherit);
		}

		.tui-select option:checked {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-600));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
		}

		/* ====== Keyboard Focus-Visible Rings ====== */
		.tui-btn:focus-visible,
		.tui-nav-btn:focus-visible,
		.tui-close-btn:focus-visible,
		.tui-select-btn:focus-visible,
		.tui-icon-picker-btn:focus-visible,
		.tui-ci-btn:focus-visible,
		.tui-color-swatch-btn:focus-visible,
		.tui-color-dot:focus-visible,
		.tui-switch:focus-visible,
		.tui-option-card:focus-visible,
		.tui-dt-day:focus-visible {
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 2px;
		}

		.tui-input.tui-mono {
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 12.5px;
		}

		.tui-input:focus,
		.tui-select:focus {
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

		.tui-input:disabled,
		.tui-select:disabled {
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
			height: 28px;
			padding: 0 9px;
			font-size: 12px;
			gap: 5px;
		}

		.tui-icon-btn-labeled.tui-btn-primary {
			height: 30px;
			padding: 0 12px;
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

		.tui-icon-empty {
			opacity: 0.55;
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
			border: 1.5px dashed var(--divider-color, var(--text-muted));
			opacity: 0.55;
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

		.tui-popover-check {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			font-size: 13px;
			line-height: 1;
			opacity: 0.9;
			flex-shrink: 0;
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

		/* ====== Theme-Native Date & Time Picker Popover ====== */
		.tui-dt-popover {
			width: 268px;
			padding: 10px;
			display: flex;
			flex-direction: column;
			gap: 8px;
			animation: tui-pop-in 95ms cubic-bezier(0.16, 1, 0.3, 1);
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
			text-align: center;
			flex: 1;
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
			background: var(--cmdpal-hover-bg-color, var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 10%, transparent)));
		}

		.tui-dt-day.is-outside {
			color: var(--text-muted);
			opacity: 0.48;
		}

		.tui-dt-day.is-today {
			box-shadow: inset 0 0 0 1px var(--color-primary-500, var(--divider-color));
		}

		.tui-dt-day.is-selected,
		.tui-dt-day.is-selected:hover {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
			font-weight: 600;
		}

		.tui-dt-time {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			padding-top: 8px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
		}

		.tui-dt-time-label {
			font-size: 12px;
			color: var(--text-muted);
		}

		.tui-dt-time-fields {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}

		.tui-dt-time-input {
			width: 46px;
			flex: 0 0 46px;
			text-align: center;
			padding: 0 4px;
			font-variant-numeric: tabular-nums;
		}

		.tui-dt-foot {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 6px;
			padding-top: 6px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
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
				width: 34px;
				height: 34px;
				font-size: 16px;
			}
			.tui-settings-nav {
				width: 100%;
				flex-shrink: 0;
				border-right: none;
				border-bottom: 1px solid var(--sidebar-divider-color, var(--divider-color));
				padding: calc(12px + env(safe-area-inset-top, 0px)) 12px 8px;
				max-height: 36%;
				-webkit-overflow-scrolling: touch;
				overscroll-behavior: contain;
			}
			.tui-settings-brand {
				padding: 0 36px 8px 4px;
			}
			.tui-settings-search {
				margin-bottom: 8px;
				font-size: 16px;
				padding: 8px 10px;
			}
			.tui-nav-list {
				display: flex;
				flex-wrap: wrap;
				gap: 4px;
			}
			.tui-nav-group {
				display: none;
			}
			.tui-nav-btn {
				width: auto;
				margin-bottom: 0;
				padding: 6px 10px;
				font-size: 12.5px;
			}
			.tui-settings-scroll {
				padding: 16px 14px 18px;
				-webkit-overflow-scrolling: touch;
				overscroll-behavior: contain;
				touch-action: pan-y;
			}
			.tui-option-grid {
				grid-template-columns: 1fr;
			}
			.tui-row {
				flex-wrap: wrap;
			}
			.tui-input,
			.tui-select {
				height: 36px;
				font-size: 16px;
			}
			.tui-btn,
			.tui-select-btn,
			.tui-icon-picker-btn {
				min-height: 36px;
				font-size: 13.5px;
			}
			.tui-settings-foot .tui-btn-has-icon .tui-btn-lbl,
			.tht-day-foot .tui-btn-has-icon .tui-btn-lbl {
				display: none;
			}
			.tui-settings-foot .tui-btn-has-icon,
			.tht-day-foot .tui-btn-has-icon {
				min-width: 36px;
				padding: 0 10px;
				justify-content: center;
			}
			.tui-icon-btn {
				width: 34px;
				height: 34px;
			}
			.tui-icon-btn.tui-btn-primary:not(.tui-icon-btn-labeled) {
				width: 36px;
				height: 36px;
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
			.tui-date-nav-center {
				height: 32px;
				padding: 0 8px;
				font-size: 12.5px;
			}
			.tui-date-nav .tui-icon-btn,
			.tui-date-nav-picker.tui-select-btn {
				width: 32px;
				min-width: 32px;
				height: 32px;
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
			.tui-option-card,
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
			.tui-dt-day {
				transition: none !important;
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
  function createButton({ label, icon = "", variant = "default", onClick, title, disabled = false }) {
    const btn = document.createElement("button");
    btn.type = "button";
    const baseClass = variant === "primary" ? "tui-btn tui-btn-primary" : variant === "ghost" ? "tui-btn tui-btn-ghost" : variant === "danger" ? "tui-btn tui-btn-danger" : "tui-btn";
    btn.className = icon ? `${baseClass} tui-btn-has-icon` : baseClass;
    if (icon) {
      btn.innerHTML = `<i class="ti ${escapeHtml(icon)}" aria-hidden="true"></i><span class="tui-btn-lbl">${escapeHtml(label)}</span>`;
      btn.setAttribute("aria-label", label);
      btn.title = title || label;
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
    const scrollableSelector = ".tui-settings-scroll, .tui-settings-nav, .tui-scroll, .tui-code-textarea, .tui-icon-list, .tui-select-menu, .tui-popover, .tht-matrix-wrap";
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
    { value: "ti-building-bank", label: "Bank / Finance", keywords: "money" },
    { value: "ti-chart-bar", label: "Bar chart", keywords: "stats analytics" },
    { value: "ti-barbell", label: "Barbell / Weight", keywords: "gym workout exercise fitness" },
    { value: "ti-basket", label: "Basket", keywords: "groceries shop" },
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
    { value: "ti-soup", label: "Bowl / Soup / Food", keywords: "meal eat dinner" },
    { value: "ti-box", label: "Box", keywords: "package organize" },
    { value: "ti-brain", label: "Brain / Mental", keywords: "mind focus think meditation" },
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
    { value: "ti-luggage", label: "Luggage", keywords: "trip travel" },
    { value: "ti-lungs", label: "Lungs", keywords: "breathing meditation cardio" },
    { value: "ti-mail", label: "Mail", keywords: "email inbox" },
    { value: "ti-map", label: "Map", keywords: "explore travel" },
    { value: "ti-math", label: "Math", keywords: "study numbers" },
    { value: "ti-award", label: "Medal / Achievement", keywords: "reward win" },
    { value: "ti-mood-smile", label: "Mood", keywords: "happy feeling" },
    { value: "ti-moon", label: "Moon / Night", keywords: "evening sleep" },
    { value: "ti-music", label: "Music", keywords: "song instrument play" },
    { value: "ti-notebook", label: "Notebook / Journal", keywords: "diary write bujo" },
    { value: "ti-notes", label: "Notes", keywords: "write memo" },
    { value: "ti-package", label: "Package", keywords: "delivery box" },
    { value: "ti-palette", label: "Palette / Art", keywords: "creative draw design" },
    { value: "ti-paperclip", label: "Paperclip", keywords: "attachment" },
    { value: "ti-paw", label: "Paw", keywords: "pet animal" },
    { value: "ti-pencil", label: "Pencil", keywords: "write edit draw" },
    { value: "ti-phone", label: "Phone call", keywords: "call family friends" },
    { value: "ti-pill", label: "Pill / Vitamins", keywords: "medicine supplement health" },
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
    { value: "ti-shopping-cart", label: "Shopping Cart", keywords: "groceries buy" },
    { value: "ti-sparkles", label: "Sparkles / Memory", keywords: "highlight special" },
    { value: "ti-stack", label: "Stack", keywords: "layers organize" },
    { value: "ti-star", label: "Star", keywords: "favorite goal" },
    { value: "ti-sun", label: "Sun / Day", keywords: "morning afternoon daytime" },
    { value: "ti-sunrise", label: "Sunrise", keywords: "early morning" },
    { value: "ti-sunset", label: "Sunset", keywords: "evening dusk" },
    { value: "ti-table", label: "Table", keywords: "tracker data" },
    { value: "ti-tag", label: "Tag", keywords: "label category" },
    { value: "ti-target", label: "Target / Goals", keywords: "aim focus" },
    { value: "ti-users-group", label: "Team / Group", keywords: "collaboration people" },
    { value: "ti-tent", label: "Tent / Camping", keywords: "outdoor nature" },
    { value: "ti-letter-t", label: "Text", keywords: "note write" },
    { value: "ti-ticket", label: "Ticket", keywords: "event movie" },
    { value: "ti-tools", label: "Tools / Project", keywords: "build fix diy" },
    { value: "ti-train", label: "Train", keywords: "commute travel" },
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
  var activePopoverCleanup = null;
  var activePopoverTrigger = null;
  function hasActivePopover() {
    return typeof activePopoverCleanup === "function";
  }
  __name(hasActivePopover, "hasActivePopover");
  function closeActivePopover({ restoreFocus = false } = {}) {
    if (typeof activePopoverCleanup === "function") {
      const trigger = activePopoverTrigger;
      const cleanup = activePopoverCleanup;
      activePopoverCleanup = null;
      activePopoverTrigger = null;
      cleanup();
      if (restoreFocus && trigger && typeof trigger.focus === "function") {
        trigger.focus();
      }
    }
  }
  __name(closeActivePopover, "closeActivePopover");
  var cachedAvailableIcons = null;
  function getAvailableTablerIcons() {
    if (cachedAvailableIcons !== null) return cachedAvailableIcons;
    if (typeof document === "undefined" || !document.styleSheets) return null;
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
    closeActivePopover();
    document.body.appendChild(popover);
    positionPopover(popover, triggerEl, minWidth);
    let lastWidth = typeof window !== "undefined" ? window.innerWidth : 0;
    const onPointerDown = /* @__PURE__ */ __name((ev) => {
      if (popover.contains(ev.target) || triggerEl.contains(ev.target)) return;
      closeActivePopover();
    }, "onPointerDown");
    const onKeyDown = /* @__PURE__ */ __name((ev) => {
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
      if (popover.contains(ev.target)) return;
      closeActivePopover();
    }, "onScroll");
    const onResize = /* @__PURE__ */ __name(() => {
      const curWidth = typeof window !== "undefined" ? window.innerWidth : lastWidth;
      if (Math.abs(curWidth - lastWidth) > 2) {
        closeActivePopover();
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
    activePopoverTrigger = triggerEl;
    activePopoverCleanup = /* @__PURE__ */ __name(() => {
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
    }, "activePopoverCleanup");
  }
  __name(mountPopover, "mountPopover");
  function createIconButton({ icon = "", iconHtml = "", label = "", variant = "ghost", title = "", disabled = false, onClick }) {
    const btn = document.createElement("button");
    btn.type = "button";
    const variantCls = variant === "primary" ? " tui-btn-primary" : variant === "ghost" ? " tui-btn-ghost" : variant === "danger" ? " tui-btn-danger" : "";
    btn.className = `tui-btn tui-icon-btn${label ? " tui-icon-btn-labeled" : ""}${variantCls}`;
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
  function createSelect({ value, options = [], onChange, disabled = false, title = "", header = "", minWidth = 160 }) {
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
      const found = options.find((o) => o.value === current) || options[0];
      if (!found) {
        contentSpan.textContent = "";
        return;
      }
      current = found.value;
      contentSpan.innerHTML = found.icon ? `<span class="tui-select-opt-icon">${renderIconHtml(found.icon)}</span><span>${escapeHtml(found.label)}</span>` : escapeHtml(found.label);
    }, "renderTrigger");
    renderTrigger();
    trigger.addEventListener("click", (ev) => {
      if (disabled) return;
      ev.preventDefault();
      ev.stopPropagation();
      const pop = document.createElement("div");
      pop.className = "tui-popover tui-select-popover";
      pop.setAttribute("role", "listbox");
      const searchInput = document.createElement("input");
      searchInput.type = "text";
      searchInput.className = "tui-select-search";
      searchInput.placeholder = header || (title ? `Select ${title.toLowerCase()}` : "Select\u2026");
      pop.appendChild(searchInput);
      const menu = document.createElement("div");
      menu.className = "tui-select-menu tui-scroll";
      pop.appendChild(menu);
      let filtered = [...options];
      let hiIndex = Math.max(0, filtered.findIndex((o) => o.value === current));
      const choose = /* @__PURE__ */ __name((opt) => {
        if (!opt) return;
        const changed = opt.value !== current;
        current = opt.value;
        renderTrigger();
        closeActivePopover();
        if (changed && typeof onChange === "function") onChange(current);
      }, "choose");
      const renderMenu = /* @__PURE__ */ __name(() => {
        menu.innerHTML = "";
        const q = searchInput.value.trim().toLowerCase();
        filtered = q ? options.filter((o) => String(o.label || "").toLowerCase().includes(q)) : [...options];
        if (hiIndex >= filtered.length) hiIndex = Math.max(0, filtered.length - 1);
        if (filtered.length === 0) {
          const empty = document.createElement("div");
          empty.className = "tui-select-empty";
          empty.textContent = "No matches";
          menu.appendChild(empty);
          return;
        }
        filtered.forEach((opt, idx) => {
          const item = document.createElement("button");
          item.type = "button";
          const isCur = opt.value === current;
          const isHi = idx === hiIndex;
          item.className = `tui-popover-item${isCur ? " is-selected" : ""}${isHi ? " is-highlighted" : ""}`;
          item.setAttribute("role", "option");
          item.setAttribute("aria-selected", String(isCur));
          item.innerHTML = `
					<span class="tui-popover-item-main">
						${opt.icon ? `<span class="tui-select-opt-icon">${renderIconHtml(opt.icon)}</span>` : ""}
						<span>${escapeHtml(opt.label)}</span>
					</span>
				`;
          item.addEventListener("click", (clickEv) => {
            clickEv.preventDefault();
            clickEv.stopPropagation();
            choose(opt);
          });
          menu.appendChild(item);
        });
      }, "renderMenu");
      searchInput.addEventListener("input", () => {
        hiIndex = 0;
        renderMenu();
      });
      searchInput.addEventListener("keydown", (keyEv) => {
        if (keyEv.key === "ArrowDown") {
          keyEv.preventDefault();
          keyEv.stopPropagation();
          if (filtered.length > 0) {
            hiIndex = (hiIndex + 1) % filtered.length;
            renderMenu();
            menu.children[hiIndex]?.scrollIntoView?.({ block: "nearest" });
          }
        } else if (keyEv.key === "ArrowUp") {
          keyEv.preventDefault();
          keyEv.stopPropagation();
          if (filtered.length > 0) {
            hiIndex = (hiIndex - 1 + filtered.length) % filtered.length;
            renderMenu();
            menu.children[hiIndex]?.scrollIntoView?.({ block: "nearest" });
          }
        } else if (keyEv.key === "Enter") {
          keyEv.preventDefault();
          keyEv.stopPropagation();
          if (filtered[hiIndex]) choose(filtered[hiIndex]);
        }
      });
      renderMenu();
      mountPopover(pop, trigger, { minWidth: Math.max(minWidth, 180) });
      if (!isCoarsePointer()) searchInput.focus();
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
  var GRIP_SVG = '<svg viewBox="0 0 12 16" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="3.5" r="1.15"/><circle cx="8.5" cy="3.5" r="1.15"/><circle cx="3.5" cy="8" r="1.15"/><circle cx="8.5" cy="8" r="1.15"/><circle cx="3.5" cy="12.5" r="1.15"/><circle cx="8.5" cy="12.5" r="1.15"/></svg>';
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
  function createDateTimePicker({ value = "", title = "Choose date & time", includeTime = true, onChange } = {}) {
    const parseDate = /* @__PURE__ */ __name((v) => {
      const d = v instanceof Date ? new Date(v.getTime()) : v ? new Date(v) : /* @__PURE__ */ new Date();
      return Number.isNaN(d.getTime()) ? /* @__PURE__ */ new Date() : d;
    }, "parseDate");
    const pad2 = /* @__PURE__ */ __name((n) => String(n).padStart(2, "0"), "pad2");
    const formatDisplay = /* @__PURE__ */ __name((d) => {
      const month = d.toLocaleDateString("en-US", { month: "short" });
      if (!includeTime) return `${month} ${d.getDate()}, ${d.getFullYear()}`;
      return `${month} ${d.getDate()}, ${d.getFullYear()} \xB7 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    }, "formatDisplay");
    let current = parseDate(value);
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "tui-select-btn";
    trigger.title = title;
    trigger.setAttribute("aria-label", title);
    const labelSpan = document.createElement("span");
    labelSpan.className = "tui-select-btn-label";
    const chevron = document.createElement("i");
    chevron.className = "ti ti-selector tui-select-chevron";
    chevron.setAttribute("aria-hidden", "true");
    trigger.append(labelSpan, chevron);
    const renderTrigger = /* @__PURE__ */ __name(() => {
      labelSpan.innerHTML = `<span class="tui-select-opt-icon"><i class="ti ti-calendar-event" aria-hidden="true"></i></span><span>${escapeHtml(formatDisplay(current))}</span>`;
    }, "renderTrigger");
    renderTrigger();
    const commit = /* @__PURE__ */ __name((nextDate) => {
      current = new Date(nextDate.getTime());
      renderTrigger();
      if (typeof onChange === "function") onChange(current.toISOString());
    }, "commit");
    trigger.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      let viewYear = current.getFullYear();
      let viewMonth = current.getMonth();
      const pop = document.createElement("div");
      pop.className = "tui-popover tui-dt-popover";
      pop.setAttribute("role", "dialog");
      pop.setAttribute("aria-label", title);
      const head = document.createElement("div");
      head.className = "tui-dt-head";
      const prevBtn = createIconButton({
        icon: "ti-chevron-left",
        variant: "ghost",
        title: "Previous month",
        onClick: /* @__PURE__ */ __name(() => {
          viewMonth--;
          if (viewMonth < 0) {
            viewMonth = 11;
            viewYear--;
          }
          renderCalendar();
        }, "onClick")
      });
      const monthLabel = document.createElement("span");
      monthLabel.className = "tui-dt-month";
      const nextBtn = createIconButton({
        icon: "ti-chevron-right",
        variant: "ghost",
        title: "Next month",
        onClick: /* @__PURE__ */ __name(() => {
          viewMonth++;
          if (viewMonth > 11) {
            viewMonth = 0;
            viewYear++;
          }
          renderCalendar();
        }, "onClick")
      });
      head.append(prevBtn, monthLabel, nextBtn);
      const weekdays = document.createElement("div");
      weekdays.className = "tui-dt-weekdays";
      for (const wd of ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]) {
        const w = document.createElement("span");
        w.className = "tui-dt-weekday";
        w.textContent = wd;
        weekdays.appendChild(w);
      }
      const grid = document.createElement("div");
      grid.className = "tui-dt-grid";
      const renderCalendar = /* @__PURE__ */ __name(() => {
        const firstOfMonth = new Date(viewYear, viewMonth, 1);
        monthLabel.textContent = firstOfMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" });
        grid.innerHTML = "";
        const today = /* @__PURE__ */ new Date();
        const startDow = firstOfMonth.getDay();
        const startCell = new Date(viewYear, viewMonth, 1 - startDow);
        for (let i = 0; i < 42; i++) {
          const cellDate = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i);
          const isOutside = cellDate.getMonth() !== viewMonth;
          const isSelected = cellDate.getFullYear() === current.getFullYear() && cellDate.getMonth() === current.getMonth() && cellDate.getDate() === current.getDate();
          const isToday = cellDate.getFullYear() === today.getFullYear() && cellDate.getMonth() === today.getMonth() && cellDate.getDate() === today.getDate();
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `tui-dt-day${isOutside ? " is-outside" : ""}${isToday ? " is-today" : ""}${isSelected ? " is-selected" : ""}`;
          btn.textContent = String(cellDate.getDate());
          btn.addEventListener("click", (clickEv) => {
            clickEv.preventDefault();
            clickEv.stopPropagation();
            const next = new Date(
              cellDate.getFullYear(),
              cellDate.getMonth(),
              cellDate.getDate(),
              current.getHours(),
              current.getMinutes(),
              0,
              0
            );
            viewYear = next.getFullYear();
            viewMonth = next.getMonth();
            commit(next);
            if (!includeTime) {
              closeActivePopover({ restoreFocus: true });
            } else {
              renderCalendar();
            }
          });
          grid.appendChild(btn);
        }
      }, "renderCalendar");
      const timeRow = document.createElement("div");
      timeRow.className = "tui-dt-time";
      const timeLbl = document.createElement("span");
      timeLbl.className = "tui-dt-time-label";
      timeLbl.textContent = "Time";
      const timeFields = document.createElement("div");
      timeFields.className = "tui-dt-time-fields";
      const hourIn = document.createElement("input");
      hourIn.type = "number";
      hourIn.min = "0";
      hourIn.max = "23";
      hourIn.className = "tui-input tui-dt-time-input";
      hourIn.value = pad2(current.getHours());
      hourIn.setAttribute("aria-label", "Hours");
      const colon = document.createElement("span");
      colon.textContent = ":";
      colon.style.color = "var(--text-muted)";
      const minIn = document.createElement("input");
      minIn.type = "number";
      minIn.min = "0";
      minIn.max = "59";
      minIn.className = "tui-input tui-dt-time-input";
      minIn.value = pad2(current.getMinutes());
      minIn.setAttribute("aria-label", "Minutes");
      const syncTimeFromInputs = /* @__PURE__ */ __name(() => {
        const h = Math.max(0, Math.min(23, Number.parseInt(hourIn.value, 10) || 0));
        const m = Math.max(0, Math.min(59, Number.parseInt(minIn.value, 10) || 0));
        const next = new Date(current.getTime());
        next.setHours(h, m, 0, 0);
        commit(next);
      }, "syncTimeFromInputs");
      hourIn.addEventListener("change", () => {
        syncTimeFromInputs();
        hourIn.value = pad2(current.getHours());
      });
      minIn.addEventListener("change", () => {
        syncTimeFromInputs();
        minIn.value = pad2(current.getMinutes());
      });
      timeFields.append(hourIn, colon, minIn);
      timeRow.append(timeLbl, timeFields);
      const foot = document.createElement("div");
      foot.className = "tui-dt-foot";
      const nowBtn = document.createElement("button");
      nowBtn.type = "button";
      nowBtn.className = "tui-btn tui-btn-ghost";
      nowBtn.textContent = includeTime ? "Now" : "Today";
      nowBtn.addEventListener("click", (clickEv) => {
        clickEv.preventDefault();
        clickEv.stopPropagation();
        const now = /* @__PURE__ */ new Date();
        now.setSeconds(0, 0);
        viewYear = now.getFullYear();
        viewMonth = now.getMonth();
        hourIn.value = pad2(now.getHours());
        minIn.value = pad2(now.getMinutes());
        commit(now);
        if (!includeTime) {
          closeActivePopover({ restoreFocus: true });
        } else {
          renderCalendar();
        }
      });
      const doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "tui-btn tui-btn-primary";
      doneBtn.textContent = "Done";
      doneBtn.addEventListener("click", (clickEv) => {
        clickEv.preventDefault();
        clickEv.stopPropagation();
        if (includeTime) syncTimeFromInputs();
        closeActivePopover({ restoreFocus: true });
      });
      foot.append(nowBtn, doneBtn);
      if (includeTime) {
        pop.append(head, weekdays, grid, timeRow, foot);
      } else {
        pop.append(head, weekdays, grid, foot);
      }
      renderCalendar();
      mountPopover(pop, trigger, { minWidth: 268 });
    });
    return {
      el: trigger,
      getValue: /* @__PURE__ */ __name(() => current.toISOString(), "getValue"),
      setValue: /* @__PURE__ */ __name((v) => {
        current = parseDate(v);
        renderTrigger();
      }, "setValue")
    };
  }
  __name(createDateTimePicker, "createDateTimePicker");
  function createDateNavigator({
    value = "",
    label = "Today",
    title = "Jump to Today",
    isCurrent = false,
    prevTitle = "Previous",
    nextTitle = "Next",
    calendarTitle = "Select date",
    onPrev,
    onNext,
    onToday,
    onSelectDate
  } = {}) {
    const parseLocalIso = /* @__PURE__ */ __name((raw) => {
      const m = String(raw || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
      return /* @__PURE__ */ new Date();
    }, "parseLocalIso");
    const toLocalIso = /* @__PURE__ */ __name((d) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    }, "toLocalIso");
    const nav = document.createElement("div");
    nav.className = "tui-date-nav";
    const prevBtn = createIconButton({
      icon: "ti-chevron-left",
      variant: "ghost",
      title: prevTitle,
      onClick: /* @__PURE__ */ __name(() => onPrev?.(), "onClick")
    });
    prevBtn.setAttribute("aria-label", prevTitle);
    const centerBtn = document.createElement("button");
    centerBtn.type = "button";
    centerBtn.className = "tui-btn tui-btn-ghost tui-date-nav-center";
    centerBtn.textContent = label;
    centerBtn.title = title;
    centerBtn.disabled = Boolean(isCurrent);
    centerBtn.addEventListener("click", () => onToday?.());
    const nextBtn = createIconButton({
      icon: "ti-chevron-right",
      variant: "ghost",
      title: nextTitle,
      onClick: /* @__PURE__ */ __name(() => onNext?.(), "onClick")
    });
    nextBtn.setAttribute("aria-label", nextTitle);
    const picker = createDateTimePicker({
      value: parseLocalIso(value),
      title: calendarTitle,
      includeTime: false,
      onChange: /* @__PURE__ */ __name((nextIsoStr) => {
        if (!nextIsoStr || typeof onSelectDate !== "function") return;
        const parsed = new Date(nextIsoStr);
        if (!Number.isNaN(parsed.getTime())) {
          onSelectDate(toLocalIso(parsed));
        }
      }, "onChange")
    });
    picker.el.className = `${picker.el.className ? `${picker.el.className} ` : ""}tui-date-nav-picker`;
    nav.append(prevBtn, centerBtn, nextBtn, picker.el);
    return nav;
  }
  __name(createDateNavigator, "createDateNavigator");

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

  // plugins/habit-tracker/src/analytics.js
  function toIsoDate(d) {
    return getLocalIsoDate(d);
  }
  __name(toIsoDate, "toIsoDate");
  function fromIsoDate(iso) {
    const [y, m, d] = String(iso).split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
  }
  __name(fromIsoDate, "fromIsoDate");
  function addDaysIso(iso, deltaDays) {
    const d = fromIsoDate(iso);
    d.setDate(d.getDate() + deltaDays);
    return toIsoDate(d);
  }
  __name(addDaysIso, "addDaysIso");
  function extractIsoDateFromRecord(record) {
    if (!record) return null;
    if (typeof record.getJournalDetails === "function") {
      try {
        const details = record.getJournalDetails();
        if (details?.date instanceof Date && !Number.isNaN(details.date.getTime())) {
          return toIsoDate(details.date);
        }
      } catch {
      }
    }
    const candidates = [
      record.guid,
      typeof record.getName === "function" ? record.getName() : record.name,
      record.prop?.("date")?.text?.()
    ];
    for (const raw of candidates) {
      if (!raw || typeof raw !== "string") continue;
      const s = raw.trim();
      const isoMatch = s.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
      if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
      const compactMatch = s.match(/^(\d{4})(\d{2})(\d{2})$/);
      if (compactMatch) {
        const y = Number(compactMatch[1]);
        const m = Number(compactMatch[2]);
        const d = Number(compactMatch[3]);
        if (y >= 1970 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
          return `${compactMatch[1]}-${compactMatch[2]}-${compactMatch[3]}`;
        }
      }
    }
    const name = typeof record.getName === "function" ? record.getName() : record.name;
    if (typeof name === "string" && name.trim()) {
      const ts = Date.parse(name.trim());
      if (Number.isFinite(ts)) {
        const d = new Date(ts);
        if (d.getFullYear() >= 1970 && d.getFullYear() <= 2100) {
          return toIsoDate(d);
        }
      }
    }
    return null;
  }
  __name(extractIsoDateFromRecord, "extractIsoDateFromRecord");
  function isJournalRecord(record) {
    if (!record || typeof record.getJournalDetails !== "function") return false;
    try {
      return Boolean(record.getJournalDetails());
    } catch {
      return false;
    }
  }
  __name(isJournalRecord, "isJournalRecord");
  function buildPeriodDates(mode, anchorIso) {
    const anchor = fromIsoDate(anchorIso);
    const dates = [];
    if (mode === "week") {
      const dow = (anchor.getDay() + 6) % 7;
      const start = new Date(anchor);
      start.setDate(anchor.getDate() - dow);
      for (let i = 0; i < 7; i++) {
        const cur2 = new Date(start);
        cur2.setDate(start.getDate() + i);
        dates.push(toIsoDate(cur2));
      }
      const end = fromIsoDate(dates[6]);
      const fmt = /* @__PURE__ */ __name((d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), "fmt");
      return {
        dates,
        label: `${fmt(start)} \u2013 ${fmt(end)}, ${end.getFullYear()}`,
        startIso: dates[0],
        endIso: dates[6]
      };
    }
    if (mode === "year") {
      const year2 = anchor.getFullYear();
      const cur2 = new Date(year2, 0, 1, 12, 0, 0);
      while (cur2.getFullYear() === year2) {
        dates.push(toIsoDate(cur2));
        cur2.setDate(cur2.getDate() + 1);
      }
      return {
        dates,
        label: String(year2),
        startIso: dates[0],
        endIso: dates[dates.length - 1]
      };
    }
    const year = anchor.getFullYear();
    const month = anchor.getMonth();
    const cur = new Date(year, month, 1, 12, 0, 0);
    while (cur.getMonth() === month) {
      dates.push(toIsoDate(cur));
      cur.setDate(cur.getDate() + 1);
    }
    const label = anchor.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    return {
      dates,
      label,
      startIso: dates[0],
      endIso: dates[dates.length - 1]
    };
  }
  __name(buildPeriodDates, "buildPeriodDates");
  function shiftPeriodAnchor(mode, anchorIso, delta) {
    const d = fromIsoDate(anchorIso);
    if (mode === "week") {
      d.setDate(d.getDate() + delta * 7);
    } else if (mode === "year") {
      d.setFullYear(d.getFullYear() + delta);
    } else {
      d.setDate(1);
      d.setMonth(d.getMonth() + delta);
    }
    return toIsoDate(d);
  }
  __name(shiftPeriodAnchor, "shiftPeriodAnchor");
  function computeHabitStreak(habit, entriesByDate, todayIso = getLocalIsoDate(), catalog = null) {
    if (habit?.type === "quit") {
      const startMs = Date.parse(habit.quitStartedAt || "");
      const days = Number.isFinite(startMs) ? Math.max(0, Math.floor((Date.now() - startMs) / 864e5)) : 0;
      return { current: days, best: days };
    }
    const doneDates = [];
    for (const [iso, entry] of Object.entries(entriesByDate || {})) {
      if (isHabitCompleted(habit, entry?.values?.[habit.id])) {
        doneDates.push(iso);
      }
    }
    if (doneDates.length === 0) return { current: 0, best: 0 };
    const doneSet = new Set(doneDates);
    doneDates.sort();
    const earliestIso = doneDates[0];
    let current = 0;
    let cursor = todayIso;
    let safety = 0;
    while (cursor >= earliestIso && safety < 4e3) {
      safety++;
      const done = doneSet.has(cursor);
      const scheduled = isHabitScheduledForDate(habit, cursor, catalog, entriesByDate?.[cursor]);
      if (done) {
        current++;
      } else if (cursor === todayIso) {
      } else if (scheduled) {
        break;
      }
      cursor = addDaysIso(cursor, -1);
    }
    const latestIso = doneDates[doneDates.length - 1];
    let best = 0;
    let run = 0;
    let walk = earliestIso;
    let fwdSafety = 0;
    while (walk <= latestIso && fwdSafety < 4e3) {
      fwdSafety++;
      if (doneSet.has(walk)) {
        run++;
        if (run > best) best = run;
      } else if (isHabitScheduledForDate(habit, walk, catalog, entriesByDate?.[walk])) {
        run = 0;
      }
      walk = addDaysIso(walk, 1);
    }
    return { current, best };
  }
  __name(computeHabitStreak, "computeHabitStreak");
  function computeCurrentHabitStreak(habit, entriesByDate, todayIso, catalog, completionIndex) {
    if (habit?.type === "quit") return computeHabitStreak(habit, entriesByDate, todayIso, catalog).current;
    if (!completionIndex?.dates?.size || !completionIndex.earliestIso) return 0;
    let current = 0;
    let cursor = todayIso;
    let safety = 0;
    while (cursor >= completionIndex.earliestIso && safety < 4e3) {
      safety++;
      if (completionIndex.dates.has(cursor)) {
        current++;
      } else if (cursor !== todayIso && isHabitScheduledForDate(habit, cursor, catalog, entriesByDate?.[cursor])) {
        break;
      }
      cursor = addDaysIso(cursor, -1);
    }
    return current;
  }
  __name(computeCurrentHabitStreak, "computeCurrentHabitStreak");
  function computeHabitStats(habit, entriesByDate, dates, todayIso = getLocalIsoDate(), catalog = null) {
    let completedDays = 0;
    let scheduledElapsedDays = 0;
    let totalValue = 0;
    let maxValue = 0;
    let targetHits = 0;
    const target = typeof habit.target === "number" && habit.target > 0 ? habit.target : 0;
    const series = dates.map((iso) => {
      const isFuture = iso > todayIso;
      const scheduled = isHabitScheduledForDate(habit, iso, catalog, entriesByDate?.[iso]);
      if (!isFuture && scheduled) scheduledElapsedDays++;
      const val = entriesByDate?.[iso]?.values?.[habit.id];
      const done = isHabitCompleted(habit, val);
      const recorded = hasRecordedValue(habit, val);
      if (done) completedDays++;
      let numVal = 0;
      let intensity = 0;
      if (habit.type === "number") {
        numVal = typeof val === "number" && Number.isFinite(val) && val > 0 ? val : 0;
        totalValue += numVal;
        if (numVal > maxValue) maxValue = numVal;
        if (target > 0) {
          if (numVal >= target) targetHits++;
          intensity = Math.min(1, numVal / target);
        } else {
          intensity = numVal > 0 ? 1 : 0;
        }
      } else {
        intensity = done ? 1 : 0;
      }
      return { iso, isFuture, scheduled, done, recorded, value: val, numVal, intensity };
    });
    if (habit.type === "number" && !target && maxValue > 0) {
      for (const pt of series) {
        pt.intensity = pt.numVal > 0 ? Math.max(0.25, pt.numVal / maxValue) : 0;
      }
    }
    const denom = Math.max(1, scheduledElapsedDays);
    const rate = Math.min(100, Math.round(completedDays / denom * 100));
    const avgValue = completedDays > 0 ? Math.round(totalValue / completedDays * 10) / 10 : 0;
    const streaks = computeHabitStreak(habit, entriesByDate, todayIso, catalog);
    const optionBreakdown = habit.type === "select" || habit.type === "multiselect" ? computeOptionBreakdown(habit, entriesByDate, dates) : { items: [], totalSelections: 0 };
    return {
      completedDays,
      elapsedDays: scheduledElapsedDays,
      totalDays: dates.length,
      rate,
      totalValue,
      avgValue,
      maxValue,
      target,
      targetHits,
      currentStreak: streaks.current,
      bestStreak: streaks.best,
      optionBreakdown,
      series
    };
  }
  __name(computeHabitStats, "computeHabitStats");
  function computeOptionBreakdown(habit, entriesByDate, dates) {
    if (!habit || habit.type !== "select" && habit.type !== "multiselect") {
      return { items: [], totalSelections: 0 };
    }
    const counts = /* @__PURE__ */ new Map();
    let totalSelections = 0;
    for (const iso of dates || []) {
      const val = entriesByDate?.[iso]?.values?.[habit.id];
      if (habit.type === "select") {
        if (typeof val === "string" && val.trim()) {
          const id = val.trim();
          counts.set(id, (counts.get(id) || 0) + 1);
          totalSelections++;
        }
      } else if (Array.isArray(val)) {
        const seenToday = /* @__PURE__ */ new Set();
        for (const rawId of val) {
          if (typeof rawId !== "string" || !rawId.trim()) continue;
          const id = rawId.trim();
          if (seenToday.has(id)) continue;
          seenToday.add(id);
          counts.set(id, (counts.get(id) || 0) + 1);
          totalSelections++;
        }
      }
    }
    const optDefs = Array.isArray(habit.options) ? habit.options : [];
    const items = [...counts.entries()].map(([id, count]) => {
      const def = optDefs.find((o) => o.id === id);
      return {
        id,
        label: def?.label || id,
        color: def?.color || habit.color || "blue",
        icon: def?.icon || "",
        count,
        pct: totalSelections > 0 ? Math.round(count / totalSelections * 100) : 0
      };
    }).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
    return { items, totalSelections };
  }
  __name(computeOptionBreakdown, "computeOptionBreakdown");
  function computeNumericLineChartData(series = [], target = 0, { width = 560, height = 96, padX = 10, padTop = 12, padBottom = 18 } = {}) {
    const plotW = Math.max(1, width - padX * 2);
    const baselineY = height - padBottom;
    const plotH = Math.max(1, baselineY - padTop);
    let maxSeriesVal = 0;
    for (const pt of series) {
      if (!pt.isFuture && pt.numVal > maxSeriesVal) maxSeriesVal = pt.numVal;
    }
    const safeTarget = typeof target === "number" && Number.isFinite(target) && target > 0 ? target : 0;
    const maxY = Math.max(safeTarget, maxSeriesVal, 1);
    const yFor = /* @__PURE__ */ __name((val) => {
      const clamped = Math.max(0, Math.min(maxY, val));
      return Number((baselineY - clamped / maxY * plotH).toFixed(2));
    }, "yFor");
    const n = series.length;
    const points = series.map((pt, idx) => {
      const x = n <= 1 ? Number((padX + plotW / 2).toFixed(2)) : Number((padX + idx / (n - 1) * plotW).toFixed(2));
      const y = yFor(pt.numVal || 0);
      return {
        iso: pt.iso,
        numVal: pt.numVal || 0,
        isFuture: Boolean(pt.isFuture),
        hasValue: (pt.numVal || 0) > 0,
        x,
        y
      };
    });
    const elapsed = points.filter((p) => !p.isFuture);
    const polylinePoints = elapsed.map((p) => `${p.x},${p.y}`).join(" ");
    const areaPoints = elapsed.length > 0 ? `${elapsed[0].x},${baselineY} ${polylinePoints} ${elapsed[elapsed.length - 1].x},${baselineY}` : "";
    const targetY = safeTarget > 0 ? yFor(safeTarget) : null;
    return {
      width,
      height,
      maxY,
      target: safeTarget,
      targetY,
      baselineY,
      points,
      elapsedPoints: elapsed,
      polylinePoints,
      areaPoints
    };
  }
  __name(computeNumericLineChartData, "computeNumericLineChartData");
  function computeActivitiesBreakdown(catalog, entriesByDate, dates) {
    const tagCounts = /* @__PURE__ */ new Map();
    const periodCounts = /* @__PURE__ */ new Map();
    const memories = [];
    for (const iso of dates) {
      const entry = entriesByDate?.[iso];
      if (!entry) continue;
      if (entry.activities && typeof entry.activities === "object") {
        for (const [periodId, tagIds] of Object.entries(entry.activities)) {
          if (!Array.isArray(tagIds) || tagIds.length === 0) continue;
          periodCounts.set(periodId, (periodCounts.get(periodId) || 0) + 1);
          for (const tagId of tagIds) {
            tagCounts.set(tagId, (tagCounts.get(tagId) || 0) + 1);
          }
        }
      }
      if (typeof entry.memory === "string" && entry.memory.trim()) {
        memories.push({ iso, text: entry.memory.trim() });
      }
    }
    const tagDefs = catalog?.activities?.tags || [];
    const tags = [...tagCounts.entries()].map(([id, count]) => {
      const def = tagDefs.find((t) => t.id === id);
      return {
        id,
        label: def?.label || id,
        color: def?.color || "blue",
        icon: def?.icon || "",
        count
      };
    }).sort((a, b) => b.count - a.count);
    const periodDefs = catalog?.activities?.periods || [];
    const periods = periodDefs.filter((p) => p.active || periodCounts.has(p.id)).sort((a, b) => a.order - b.order).map((p) => ({
      id: p.id,
      name: p.name,
      icon: p.icon,
      color: p.color || "blue",
      daysLogged: periodCounts.get(p.id) || 0
    }));
    memories.reverse();
    return { tags, periods, memories };
  }
  __name(computeActivitiesBreakdown, "computeActivitiesBreakdown");
  function escapeCsvCell(val) {
    const s = String(val ?? "");
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  }
  __name(escapeCsvCell, "escapeCsvCell");
  function exportReportAsCsv(catalog, entriesByDate, dates) {
    const habits = (catalog?.habits || []).filter((h) => h.active);
    const periods = (catalog?.activities?.periods || []).filter((p) => p.active);
    const tagLabels = new Map((catalog?.activities?.tags || []).map((t) => [t.id, t.label]));
    const header = [
      "Date",
      ...habits.map((h) => h.name),
      ...periods.map((p) => p.name),
      "Memory"
    ];
    const rows = [header.map(escapeCsvCell).join(",")];
    for (const iso of dates) {
      const entry = entriesByDate?.[iso] || {};
      const values = entry.values || {};
      const activities = entry.activities || {};
      const habitCells = habits.map((h) => {
        const v = values[h.id];
        if (h.type === "checkbox") return v === true ? "1" : "";
        if (h.type === "number") return typeof v === "number" && Number.isFinite(v) ? String(v) : "";
        if (h.type === "select") {
          const opt = (h.options || []).find((o) => o.id === v);
          return opt ? opt.label : v || "";
        }
        if (h.type === "multiselect" && Array.isArray(v)) {
          return v.map((id) => (h.options || []).find((o) => o.id === id)?.label || id).join("; ");
        }
        if (h.type === "text") return typeof v === "string" ? v : "";
        if (h.type === "quit") return h.quitStartedAt || "";
        return "";
      });
      const periodCells = periods.map((p) => {
        const ids = activities[p.id];
        if (!Array.isArray(ids) || ids.length === 0) return "";
        return ids.map((id) => tagLabels.get(id) || id).join("; ");
      });
      rows.push([iso, ...habitCells, ...periodCells, entry.memory || ""].map(escapeCsvCell).join(","));
    }
    return rows.join("\n");
  }
  __name(exportReportAsCsv, "exportReportAsCsv");
  function exportReportAsJson(catalog, entriesByDate, dates, periodLabel = "") {
    const days = {};
    for (const iso of dates) {
      if (entriesByDate?.[iso]) days[iso] = entriesByDate[iso];
    }
    return JSON.stringify(
      {
        exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
        period: periodLabel,
        range: { start: dates[0] || null, end: dates[dates.length - 1] || null },
        habits: catalog?.habits || [],
        activities: catalog?.activities || {},
        days
      },
      null,
      2
    );
  }
  __name(exportReportAsJson, "exportReportAsJson");

  // plugins/habit-tracker/src/styles.js
  function buildStyles() {
    return (
      /* css */
      `
		/* Hide internal tracker_data JSON field if rendered in any property bar */
		[data-field-id="tracker_data"],
		[data-prop-id="tracker_data"],
		[data-property-id="tracker_data"] {
			display: none !important;
		}

		/* ====== Embedded Journal Section (matches Upcoming look & spacing) ====== */
		.tht-container {
			padding-bottom: 8px;
			margin-bottom: 7px;
			border-bottom: 1px solid var(--divider-color, rgba(128, 128, 128, 0.18));
			color: var(--text-default, inherit);
			font-family: inherit;
			font-size: var(--text-size-small, 14px);
		}

		.tht-header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			min-height: 22px;
			padding-bottom: 4px;
			font-size: var(--text-size-small, 14px);
			color: var(--text-muted, currentColor);
		}

		.tht-container.is-collapsed .tht-header {
			padding-bottom: 0;
		}

		.tht-toggle {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			padding: 0;
			margin: 0;
			border: none;
			background: transparent;
			color: inherit;
			font: inherit;
			line-height: 1;
			cursor: pointer;
			user-select: none;
		}

		.tht-toggle:hover {
			color: var(--text-default, currentColor);
		}

		.tht-caret {
			display: inline-block;
			flex-shrink: 0;
			width: 8px;
			height: 8px;
			background: currentColor;
			opacity: 0.7;
			clip-path: polygon(12.5% 25%, 87.5% 25%, 50% 78%);
			transform: rotate(0deg);
			transition: transform 0.14s ease;
		}

		.tht-container.is-collapsed .tht-toggle .tht-caret,
		.tht-group.is-collapsed .tht-group-toggle .tht-caret {
			transform: rotate(-90deg);
		}

		.tht-badge {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			box-sizing: border-box;
			min-width: 18px;
			height: 18px;
			padding: 1px 6px 0;
			font-size: 11px;
			font-weight: 500;
			font-variant-numeric: tabular-nums;
			line-height: 1;
			border-radius: 999px;
			color: var(--text-muted, currentColor);
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
			opacity: 0.85;
		}

		.tht-badge.is-complete {
			color: var(--enum-green-fg, #22c55e);
			background: var(--enum-green-bg, rgba(34, 197, 94, 0.16));
			opacity: 1;
		}

		.tht-header-actions {
			display: inline-flex;
			align-items: center;
			gap: 2px;
			opacity: 0;
			transition: opacity 120ms ease;
		}

		.tht-container:hover .tht-header-actions,
		.tht-container:focus-within .tht-header-actions {
			opacity: 1;
		}

		.tht-icon-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 22px;
			height: 22px;
			padding: 0;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-muted, currentColor);
			cursor: pointer;
			font-size: 14px;
			transition: background-color 100ms ease, color 100ms ease;
		}

		.tht-icon-btn:hover {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
			color: var(--text-default, currentColor);
		}

		.tht-body {
			display: flex;
			flex-direction: column;
			gap: 4px;
			padding-top: 4px;
		}

		.tht-container.is-collapsed .tht-body {
			display: none;
		}

		/* ====== Collapsible Group ====== */
		.tht-group {
			display: flex;
			flex-direction: column;
			gap: 6px;
			margin-top: 4px;
		}

		.tht-group-toggle {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			width: 100%;
			padding: 4px 6px;
			margin: 0;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-default, inherit);
			font-family: inherit;
			font-size: 0.92em;
			font-weight: 500;
			line-height: 1.2;
			cursor: pointer;
			user-select: none;
			box-sizing: border-box;
		}

		.tht-group-toggle:hover {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.1));
		}

		.tht-group-left {
			display: inline-flex;
			align-items: center;
			gap: 7px;
			min-width: 0;
		}

		.tht-group-right {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			flex-shrink: 0;
		}

		.tht-group-count {
			font-size: 11.5px;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted, currentColor);
		}

		.tht-group-ring {
			position: relative;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 20px;
			height: 20px;
		}

		.tht-group-ring svg {
			position: absolute;
			inset: 0;
			width: 20px;
			height: 20px;
		}

		.tht-group-ring-track {
			stroke: var(--divider-color, rgba(128, 128, 128, 0.28));
		}

		.tht-group-ring-bar {
			stroke: var(--color-primary-500, #5b8cff);
			stroke-linecap: round;
			transition: stroke-dashoffset 180ms ease, stroke 180ms ease;
		}

		.tht-group-ring-bar.is-complete {
			stroke: var(--enum-green-fg, #30a46c);
		}

		.tht-group-icon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 16px;
			height: 16px;
			font-size: 15px;
			line-height: 1;
			flex-shrink: 0;
			color: var(--text-muted, currentColor);
		}

		.tht-group-icon .ti,
		.tht-habit-icon .ti {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			line-height: 1;
		}

		.tht-group-rows {
			display: flex;
			flex-direction: column;
			gap: 6px;
			padding-left: 0;
		}

		.tht-group.is-collapsed .tht-group-rows {
			display: none;
		}

		/* ====== Habit Progress Card (inspired by HelloHabit, adapted 100% to Thymer theme) ====== */
		.tht-card {
			--hab-fg: var(--color-primary-500, #5b8cff);
			--hab-bg: color-mix(in srgb, var(--color-primary-500, #5b8cff) 18%, transparent);
			position: relative;
			overflow: hidden;
			border-radius: var(--radius-normal, 8px);
			border: 1px solid var(--thin-divider-color, var(--divider-color, rgba(128, 128, 128, 0.22)));
			background: var(--cards-bg, color-mix(in srgb, var(--panel-bg-color, transparent) 92%, var(--text-default, #888) 8%));
			transition: border-color 120ms ease, background-color 120ms ease;
		}

		.tht-card[data-color="blue"], .tht-period-icon[data-color="blue"] { --hab-fg: var(--enum-blue-fg, #60a5fa); --hab-bg: var(--enum-blue-bg, rgba(59, 130, 246, 0.2)); }
		.tht-card[data-color="green"], .tht-period-icon[data-color="green"] { --hab-fg: var(--enum-green-fg, #4ade80); --hab-bg: var(--enum-green-bg, rgba(34, 197, 94, 0.2)); }
		.tht-card[data-color="orange"], .tht-period-icon[data-color="orange"] { --hab-fg: var(--enum-orange-fg, #fb923c); --hab-bg: var(--enum-orange-bg, rgba(249, 115, 22, 0.2)); }
		.tht-card[data-color="purple"], .tht-period-icon[data-color="purple"] { --hab-fg: var(--enum-purple-fg, #c084fc); --hab-bg: var(--enum-purple-bg, rgba(168, 85, 247, 0.2)); }
		.tht-card[data-color="pink"], .tht-period-icon[data-color="pink"] { --hab-fg: var(--enum-pink-fg, #f472b6); --hab-bg: var(--enum-pink-bg, rgba(236, 72, 153, 0.2)); }
		.tht-card[data-color="cyan"], .tht-period-icon[data-color="cyan"] { --hab-fg: var(--enum-cyan-fg, #22d3ee); --hab-bg: var(--enum-cyan-bg, rgba(6, 182, 212, 0.2)); }
		.tht-card[data-color="yellow"], .tht-period-icon[data-color="yellow"] { --hab-fg: var(--enum-yellow-fg, #facc15); --hab-bg: var(--enum-yellow-bg, rgba(234, 179, 8, 0.2)); }
		.tht-card[data-color="red"], .tht-period-icon[data-color="red"] { --hab-fg: var(--enum-red-fg, #f87171); --hab-bg: var(--enum-red-bg, rgba(239, 68, 68, 0.2)); }

		.tht-card:hover {
			border-color: color-mix(in srgb, var(--hab-fg) 42%, var(--divider-color, transparent));
		}

		.tht-card.is-complete {
			border-color: color-mix(in srgb, var(--hab-fg) 38%, var(--thin-divider-color, transparent));
		}

		.tht-card.is-archived {
			opacity: 0.72;
		}

		.tht-card-fill {
			position: absolute;
			inset: 0 auto 0 0;
			width: 0%;
			background: color-mix(in srgb, var(--hab-bg) 52%, transparent);
			pointer-events: none;
			transition: width 200ms cubic-bezier(0.2, 0.9, 0.3, 1);
		}

		.tht-card-content {
			position: relative;
			z-index: 1;
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			min-height: 34px;
			padding: 4px 8px;
			box-sizing: border-box;
		}

		.tht-card-left {
			display: flex;
			align-items: center;
			gap: 7px;
			min-width: 0;
			flex: 1 1 auto;
		}

		.tht-habit-pill {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			max-width: 100%;
			padding: 4px 10px;
			border-radius: var(--radius-normal, 6px);
			background: var(--hab-bg);
			color: var(--hab-fg);
			border: 1px solid color-mix(in srgb, var(--hab-fg) 26%, transparent);
			font-size: 1em;
			font-weight: 600;
			line-height: 1.25;
			user-select: none;
			min-width: 0;
		}

		.tht-card.is-complete .tht-habit-pill .tht-habit-name {
			text-decoration: line-through;
			opacity: 0.85;
		}

		.tht-card-quit-badge {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 24px;
			height: 24px;
			flex-shrink: 0;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid var(--thin-divider-color, var(--divider-color, rgba(128, 128, 128, 0.24)));
			background: var(--panel-bg-color, transparent);
			color: var(--text-muted, currentColor);
		}

		.tht-card-quit-badge svg {
			width: 13px;
			height: 13px;
		}

		.tht-quit-timer {
			display: flex;
			flex-direction: column;
			align-items: flex-end;
			justify-content: center;
			font-variant-numeric: tabular-nums;
			line-height: 1.2;
			user-select: none;
		}

		.tht-quit-line1 {
			font-size: 12.5px;
			font-weight: 600;
			color: var(--text-default, currentColor);
		}

		.tht-quit-line2 {
			font-size: 11px;
			color: var(--text-muted, currentColor);
		}

		.tht-card-reset-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			min-width: 28px;
			height: 28px;
			padding: 0 6px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid var(--thin-divider-color, var(--divider-color, rgba(128, 128, 128, 0.28)));
			background: var(--panel-bg-color, transparent);
			color: var(--text-muted, currentColor);
			font-family: inherit;
			font-size: 11.5px;
			font-weight: 600;
			cursor: pointer;
			flex-shrink: 0;
			transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
		}

		.tht-card-reset-btn svg {
			width: 14px;
			height: 14px;
		}

		.tht-card-reset-btn:hover {
			color: var(--text-default, currentColor);
			border-color: var(--hab-fg);
			background: var(--hab-bg);
		}

		.tht-card-reset-btn.is-confirming {
			border-color: var(--enum-red-fg, #e5484d);
			background: var(--enum-red-bg, rgba(229, 72, 77, 0.16));
			color: var(--enum-red-fg, #e5484d);
		}

		.tht-card-streak {
			display: inline-flex;
			align-items: center;
			gap: 3px;
			flex-shrink: 0;
			height: 24px;
			padding: 0 7px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid var(--thin-divider-color, var(--divider-color, rgba(128, 128, 128, 0.24)));
			background: var(--panel-bg-color, transparent);
			color: var(--text-muted, currentColor);
			font-size: 11.5px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			user-select: none;
		}

		.tht-card-streak .ti {
			font-size: 12px;
			line-height: 1;
			opacity: 0.7;
		}

		.tht-card.is-complete .tht-card-streak {
			color: var(--text-default, currentColor);
			border-color: color-mix(in srgb, var(--hab-fg) 35%, transparent);
		}

		.tht-card.is-complete .tht-card-streak .ti {
			color: var(--hab-fg);
			opacity: 1;
		}

		.tht-card-right {
			display: flex;
			align-items: center;
			justify-content: flex-end;
			gap: 8px;
			flex-shrink: 0;
			min-width: 0;
		}

		.tht-card-status {
			font-size: 0.93em;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted, currentColor);
			user-select: none;
		}

		.tht-card.is-complete .tht-card-status {
			color: var(--text-default, currentColor);
		}

		.tht-card-action-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 15px;
			height: 15px;
			padding: 0;
			margin: 0 4px;
			box-sizing: border-box;
			border-radius: 2px;
			border: 2px solid var(--hab-fg);
			background: transparent;
			color: transparent;
			cursor: pointer;
			flex-shrink: 0;
			transition: background-color 110ms ease, border-color 110ms ease, color 110ms ease;
		}

		.tht-card-action-btn svg {
			width: 10px;
			height: 10px;
		}

		.tht-card-action-btn:hover {
			border-color: var(--hab-fg);
			background: color-mix(in srgb, var(--hab-fg) 16%, transparent);
		}

		.tht-card.is-complete .tht-card-action-btn {
			background: var(--hab-fg);
			border-color: var(--hab-fg);
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, var(--panel-bg-color, #ffffff)));
		}

		.tht-card-num-input {
			width: 48px;
			height: 26px;
			padding: 0 5px;
			border: 1px solid transparent;
			border-radius: var(--radius-normal, 4px);
			background: transparent;
			color: var(--text-default, inherit);
			font-family: inherit;
			font-size: 1em;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			text-align: right;
			outline: none;
			-moz-appearance: textfield;
		}

		.tht-card-num-input::-webkit-inner-spin-button,
		.tht-card-num-input::-webkit-outer-spin-button {
			-webkit-appearance: none;
			margin: 0;
		}

		.tht-card-num-input:hover {
			background: var(--cards-hover-bg, rgba(128, 128, 128, 0.1));
			border-color: var(--divider-color, rgba(128, 128, 128, 0.22));
		}

		.tht-card-num-input:focus {
			background: var(--input-bg-color, var(--panel-bg-color));
			border: var(--input-border-focus, 1px solid var(--hab-fg));
		}

		.tht-card-goal {
			font-size: 0.93em;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted, currentColor);
			white-space: nowrap;
			margin-left: 2px;
		}

		.tht-card-ring-btn {
			position: relative;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 24px;
			height: 24px;
			padding: 0;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: var(--panel-bg-color, transparent);
			color: var(--text-default, currentColor);
			cursor: pointer;
			flex-shrink: 0;
			transition: background-color 120ms ease, color 120ms ease;
		}

		.tht-card-ring-btn:hover {
			background: var(--hab-bg);
		}

		.tht-card-ring-btn.is-complete {
			background: var(--hab-fg);
			color: var(--button-primary-fg-color, var(--panel-bg-color, #ffffff));
		}

		.tht-ring-svg {
			position: absolute;
			inset: 0;
			width: 24px;
			height: 24px;
			pointer-events: none;
		}

		.tht-ring-track {
			stroke: var(--divider-color, rgba(128, 128, 128, 0.3));
		}

		.tht-ring-bar {
			stroke: var(--hab-fg);
			stroke-linecap: round;
			transition: stroke-dashoffset 180ms ease;
		}

		.tht-ring-glyph {
			position: relative;
			z-index: 1;
			display: inline-flex;
			align-items: center;
			justify-content: center;
		}

		.tht-ring-glyph svg {
			width: 13px;
			height: 13px;
		}

		.tht-card:hover .tht-num-step,
		.tht-card:focus-within .tht-num-step {
			opacity: 1;
		}

		.tht-card-select {
			justify-content: flex-end;
			margin-left: 0;
			white-space: nowrap;
		}

		.tht-card-text {
			max-width: 220px;
			text-align: right;
			margin-left: 0;
		}

		/* ====== Habits Add/Edit Card Responsive Layout ====== */
		.tht-hab-row1 {
			align-items: center;
			gap: 8px;
		}
		.tht-hab-name-input {
			flex: 1 1 170px;
			min-width: 140px;
		}
		.tht-hab-select {
			flex: 0 1 auto;
		}
		.tht-hab-meta-row .tui-input {
			flex: 1 1 140px;
			max-width: 210px;
		}
		.tht-hab-form-foot {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			flex-wrap: wrap;
			padding-top: 2px;
		}
		.tht-hab-form-actions {
			display: flex;
			align-items: center;
			gap: 8px;
			margin-left: auto;
		}

		@media (max-width: 640px) {
			.tht-hab-name-input {
				flex: 1 1 calc(100% - 48px);
			}
			.tht-hab-select {
				flex: 1 1 130px;
			}
			.tht-hab-meta-row .tui-input {
				max-width: none;
			}
			.tht-hab-form-foot {
				flex-direction: column;
				align-items: stretch;
			}
			.tht-hab-form-actions {
				margin-left: 0;
				justify-content: flex-end;
			}
		}

		/* ====== Active Days Selector in Settings ====== */
		.tht-days-row {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			flex-wrap: wrap;
		}

		.tht-days-pills {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}

		.tht-day-pill {
			width: 26px;
			height: 26px;
			padding: 0;
			border-radius: 50%;
			border: 1px solid var(--divider-color, var(--cards-border-color));
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 11.5px;
			font-weight: 600;
			cursor: pointer;
			transition: background-color 90ms ease, border-color 90ms ease, color 90ms ease;
		}

		.tht-day-pill:hover {
			color: var(--text-default);
			border-color: var(--text-muted);
		}

		.tht-day-pill.is-active {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			border-color: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
		}

		.tht-rep-week-cell.is-rest:not(.is-done),
		.tht-rep-heat-cell.is-rest:not(.is-done),
		.tht-matrix-dot.is-rest:not(.is-done) {
			opacity: 0.22;
		}

		/* ====== Habit Row (2-column layout inspired by reference) ====== */
		.tht-row {
			display: grid;
			grid-template-columns: minmax(140px, 230px) minmax(0, 1fr);
			align-items: center;
			gap: 12px;
			min-height: 30px;
			padding: 3px 6px;
			margin: 0 -6px;
			border-radius: var(--radius-normal, 5px);
			font-size: 1em;
			transition: background-color 90ms ease;
		}

		.tht-row:hover {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default, currentColor) 4%, transparent));
		}

		.tht-row.is-archived {
			opacity: 0.72;
		}

		.tht-label {
			display: flex;
			align-items: center;
			gap: 7px;
			min-width: 0;
			color: var(--text-muted, inherit);
			user-select: none;
		}

		.tht-habit-icon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			flex-shrink: 0;
			width: 16px;
			height: 16px;
			font-size: 15px;
			line-height: 1;
		}

		.tht-period-icon {
			--hab-fg: var(--enum-blue-fg, #60a5fa);
			--hab-bg: var(--enum-blue-bg, rgba(59, 130, 246, 0.2));
			display: inline-flex;
			align-items: center;
			justify-content: center;
			flex-shrink: 0;
			width: 22px;
			height: 22px;
			border-radius: var(--radius-normal, 5px);
			background: var(--hab-bg);
			color: var(--hab-fg);
			border: 1px solid color-mix(in srgb, var(--hab-fg) 26%, transparent);
			font-size: 13.5px;
			line-height: 1;
			vertical-align: middle;
		}

		.tht-period-icon .ti {
			line-height: 1;
		}

		.tht-habit-name {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			line-height: 1.3;
		}

		.tht-archived-tag {
			flex-shrink: 0;
			font-size: 10px;
			line-height: 1;
			padding: 2px 5px;
			border-radius: 999px;
			color: var(--text-muted, currentColor);
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
		}

		.tht-control {
			display: flex;
			align-items: center;
			min-width: 0;
		}

		/* ====== Type 1: Checkbox (exact match to Thymer's .line-check-div) ====== */
		.tht-check {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 14px;
			height: 14px;
			padding: 0;
			box-sizing: border-box;
			border-radius: 2px;
			border: 2px solid var(--ed-check-div-border, var(--color-primary-500, rgba(128, 128, 128, 0.6)));
			background: transparent;
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, #ffffff));
			cursor: pointer;
			transition: background-color 110ms ease, border-color 110ms ease, box-shadow 110ms ease;
		}

		.tht-check:hover {
			border-color: var(--ed-check-div-hover-border, var(--color-primary-400, var(--text-default, currentColor)));
			background: color-mix(in srgb, var(--ed-check-div-border, var(--color-primary-500)) 14%, transparent);
		}

		.tht-check.is-checked {
			background: var(--ed-check-done-bg, var(--color-primary-500, #5b8cff));
			border-color: var(--ed-check-done-bg, var(--color-primary-500, #5b8cff));
		}

		.tht-check svg {
			width: 9px;
			height: 9px;
			opacity: 0;
			transform: scale(0.7);
			transition: opacity 100ms ease, transform 100ms ease;
		}

		.tht-check.is-checked svg {
			opacity: 1;
			transform: scale(1);
		}

		/* ====== Type 2: Number (matches Thymer's native inline input) ====== */
		.tht-num-wrap {
			display: inline-flex;
			align-items: center;
			gap: 2px;
		}

		.tht-num-input {
			width: 58px;
			height: 24px;
			padding: 0 6px;
			border: 1px solid transparent;
			border-radius: var(--radius-normal, 3px);
			background: transparent;
			color: var(--input-fg-color, var(--text-default, inherit));
			font-family: inherit;
			font-size: inherit;
			font-variant-numeric: tabular-nums;
			outline: none;
			transition: background-color 90ms ease, border-color 90ms ease, box-shadow 90ms ease;
			-moz-appearance: textfield;
		}

		.tht-num-input::-webkit-inner-spin-button,
		.tht-num-input::-webkit-outer-spin-button {
			-webkit-appearance: none;
			margin: 0;
		}

		.tht-num-input:hover {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, rgba(128, 128, 128, 0.1)));
			border-color: var(--divider-color, rgba(128, 128, 128, 0.2));
		}

		.tht-num-input:focus {
			background: var(--input-bg-color, var(--panel-bg-color));
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
			box-shadow: var(--input-border-shadow, none);
		}

		.tht-num-step {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 20px;
			height: 20px;
			padding: 0;
			border: none;
			border-radius: var(--button-radius, var(--radius-normal, 3px));
			background: transparent;
			color: var(--text-muted, currentColor);
			cursor: pointer;
			font-size: 13px;
			line-height: 1;
			opacity: 0;
			transition: opacity 100ms ease, background-color 100ms ease;
		}

		.tht-row:hover .tht-num-step,
		.tht-num-wrap:focus-within .tht-num-step {
			opacity: 1;
		}

		.tht-num-step:hover {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.16));
			color: var(--text-default, currentColor);
		}

		/* ====== Type 3 & 4: Select / Multiselect Pills (matches Thymer's native choice pills) ====== */
		.tht-select-trigger {
			display: inline-flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 4px;
			min-height: 24px;
			max-width: 100%;
			padding: 2px 5px;
			margin-left: -5px;
			border: 1px solid transparent;
			border-radius: var(--radius-normal, 3px);
			background: transparent;
			color: var(--text-muted, currentColor);
			font: inherit;
			text-align: left;
			cursor: pointer;
			transition: background-color 90ms ease, border-color 90ms ease;
		}

		.tht-select-trigger:hover {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, rgba(128, 128, 128, 0.1)));
			border-color: var(--divider-color, rgba(128, 128, 128, 0.16));
		}

		.tht-placeholder {
			color: var(--text-muted, currentColor);
			opacity: 0.6;
			white-space: nowrap;
		}

		.tht-pill {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			padding: 2px 8px;
			border-radius: var(--radius-normal, 4px);
			font-size: 0.96em;
			line-height: 1.35;
			font-weight: 500;
			white-space: nowrap;
			color: var(--text-default, currentColor);
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.16));
			box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 20%, transparent);
		}

		.tht-pill-remove {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 12px;
			height: 12px;
			margin-right: -2px;
			border-radius: 2px;
			font-size: 11px;
			line-height: 1;
			opacity: 0.55;
			cursor: pointer;
			transition: opacity 90ms ease, background-color 90ms ease;
		}

		.tht-pill-remove:hover {
			opacity: 1;
			background: color-mix(in srgb, currentColor 18%, transparent);
		}

		.tht-pill[data-color="blue"] { color: var(--enum-blue-fg, #60a5fa); background: var(--enum-blue-bg, rgba(59, 130, 246, 0.16)); }
		.tht-pill[data-color="green"] { color: var(--enum-green-fg, #4ade80); background: var(--enum-green-bg, rgba(34, 197, 94, 0.16)); }
		.tht-pill[data-color="orange"] { color: var(--enum-orange-fg, #fb923c); background: var(--enum-orange-bg, rgba(249, 115, 22, 0.16)); }
		.tht-pill[data-color="purple"] { color: var(--enum-purple-fg, #c084fc); background: var(--enum-purple-bg, rgba(168, 85, 247, 0.16)); }
		.tht-pill[data-color="pink"] { color: var(--enum-pink-fg, #f472b6); background: var(--enum-pink-bg, rgba(236, 72, 153, 0.16)); }
		.tht-pill[data-color="cyan"] { color: var(--enum-cyan-fg, #22d3ee); background: var(--enum-cyan-bg, rgba(6, 182, 212, 0.16)); }
		.tht-pill[data-color="yellow"] { color: var(--enum-yellow-fg, #facc15); background: var(--enum-yellow-bg, rgba(234, 179, 8, 0.16)); }
		.tht-pill[data-color="red"] { color: var(--enum-red-fg, #f87171); background: var(--enum-red-bg, rgba(239, 68, 68, 0.16)); }

		/* ====== Type 5: Inline Text (matches Thymer's native input) ====== */
		.tht-text-input {
			width: 100%;
			height: 24px;
			padding: 0 6px;
			margin-left: -6px;
			border: 1px solid transparent;
			border-radius: var(--radius-normal, 3px);
			background: transparent;
			color: var(--input-fg-color, var(--text-default, inherit));
			font-family: inherit;
			font-size: inherit;
			outline: none;
			box-sizing: border-box;
			transition: background-color 90ms ease, border-color 90ms ease, box-shadow 90ms ease;
		}

		.tht-text-input::placeholder {
			color: var(--text-muted, currentColor);
			opacity: 0.6;
		}

		.tht-text-input:hover {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, rgba(128, 128, 128, 0.1)));
			border-color: var(--divider-color, rgba(128, 128, 128, 0.16));
		}

		.tht-text-input:focus {
			background: var(--input-bg-color, var(--panel-bg-color));
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
			box-shadow: var(--input-border-shadow, none);
		}

		.tht-memory-row {
			grid-template-columns: 1fr !important;
			align-items: stretch;
			gap: 6px;
			margin-top: 10px;
			padding-top: 4px;
			border-top: none;
		}

		.tht-memory-row .tht-label {
			padding-top: 0;
		}

		.tht-memory-row .tht-control {
			width: 100%;
		}

		.tht-memory-textarea {
			width: 100%;
			height: auto;
			min-height: 76px;
			padding: 8px 10px;
			line-height: 1.45;
			border-radius: var(--radius-normal, 5px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--input-bg-color, var(--cards-bg, rgba(128, 128, 128, 0.06)));
			resize: none;
			overflow: hidden;
			white-space: pre-wrap;
			word-wrap: break-word;
			overflow-wrap: break-word;
			box-sizing: border-box;
		}

		.tht-memory-textarea:focus {
			border-color: var(--input-border-focus, var(--color-primary-500));
			outline: none;
		}

		/* ====== Select / Multiselect Floating Popover (matches Thymer's native cmdpal/choice menu) ====== */
		.tht-dropdown {
			position: fixed;
			z-index: 10040;
			min-width: 204px;
			max-width: 280px;
			padding: 5px;
			border-radius: var(--radius-normal, 5px);
			background: var(--cmdpal-bg-color, var(--panel-bg-color, var(--cards-bg)));
			border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.22));
			box-shadow: var(--color-extra-shadow-cards, 0 12px 32px color-mix(in srgb, #000 38%, transparent));
			color: var(--text-default, inherit);
			font-family: var(--font-sans, inherit);
			font-size: var(--text-size-small, 14px);
			box-sizing: border-box;
		}

		.tht-dropdown-list {
			display: flex;
			flex-direction: column;
			gap: 2px;
			max-height: 220px;
			overflow-y: auto;
			padding-right: 4px;
			box-sizing: border-box;
		}

		.tht-dropdown-item {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			width: 100%;
			padding: 5px 8px;
			border: none;
			border-radius: var(--radius-normal, 4px);
			background: transparent;
			color: inherit;
			font: inherit;
			cursor: pointer;
			text-align: left;
			box-sizing: border-box;
		}

		.tht-dropdown-item:hover,
		.tht-dropdown-item.is-highlighted {
			background: var(--cmdpal-hover-bg-color, var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14)));
			color: var(--cmdpal-hover-fg-color, var(--text-default, inherit));
		}

		.tht-dropdown-item.is-selected,
		.tht-dropdown-item.is-selected:hover {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-600, var(--color-primary-500)));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
		}

		.tht-dropdown-item.is-selected .tht-pill {
			color: var(--cmdpal-selected-fg-color, #ffffff);
			background: color-mix(in srgb, var(--cmdpal-selected-fg-color, #ffffff) 16%, transparent);
			box-shadow: none;
		}

		.tht-dropdown-check {
			font-size: 12px;
			font-weight: 600;
			color: var(--cmdpal-selected-fg-color, var(--ed-check-done-fg, #ffffff));
			opacity: 0;
		}

		.tht-dropdown-item.is-selected .tht-dropdown-check {
			opacity: 1;
		}

		.tht-dropdown-add {
			display: flex;
			align-items: center;
			gap: 6px;
			margin-top: 6px;
			padding-top: 6px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color, rgba(128, 128, 128, 0.18)));
		}

		.tht-dropdown-input {
			flex: 1;
			min-width: 0;
			height: 26px;
			padding: 0 7px;
			border-radius: var(--radius-normal, 3px);
			background: var(--input-bg-color, var(--panel-bg-color));
			border: var(--input-border, 1px solid var(--divider-color, rgba(128, 128, 128, 0.22)));
			color: var(--input-fg-color, var(--text-default, inherit));
			font: inherit;
			font-size: var(--text-size-small, 14px);
			outline: none;
		}

		.tht-dropdown-input:focus {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
			box-shadow: var(--input-border-shadow, none);
		}

		.tht-dropdown-add-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 26px;
			height: 26px;
			padding: 0;
			flex-shrink: 0;
			border-radius: var(--radius-normal, 3px);
			border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.24));
			background: var(--cards-bg, transparent);
			color: var(--text-muted, currentColor);
			cursor: pointer;
			transition: background-color 90ms ease, color 90ms ease, border-color 90ms ease;
		}

		.tht-dropdown-add-btn svg {
			width: 13px;
			height: 13px;
		}

		.tht-dropdown-add-btn:hover {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			border-color: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
		}

		.tht-empty-hint {
			padding: 6px 2px;
			font-size: 0.88em;
			color: var(--text-muted, currentColor);
		}

		/* ====== Habit Tracker-specific helpers inside @shared/thymer-ui Settings modal ====== */
		.tht-options-editor {
			display: flex;
			flex-direction: column;
			gap: 6px;
			padding-top: 2px;
		}

		.tht-options-label {
			font-size: 11.5px;
			color: var(--text-muted, currentColor);
		}

		.tht-list-item-main {
			display: flex;
			align-items: center;
			gap: 8px;
			min-width: 0;
			flex: 1;
		}

		.tht-list-item-name {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			line-height: 1.3;
		}

		.tht-habit-row-tail {
			position: relative;
			display: inline-flex;
			align-items: center;
			justify-content: flex-end;
			flex-shrink: 0;
			min-height: 28px;
		}

		.tht-habit-row-meta {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			user-select: none;
			transition: opacity 90ms ease;
		}

		.tht-habit-row-actions {
			position: absolute;
			right: 0;
			top: 50%;
			transform: translateY(-50%);
			pointer-events: none;
		}

		.tui-native-row:hover .tht-habit-row-meta,
		.tui-native-row:focus-within .tht-habit-row-meta {
			opacity: 0;
			pointer-events: none;
		}

		.tui-native-row:hover .tht-habit-row-actions,
		.tui-native-row:focus-within .tht-habit-row-actions {
			pointer-events: auto;
		}

		@media (hover: none) {
			.tht-habit-row-tail {
				gap: 6px;
			}
			.tht-habit-row-actions {
				position: static;
				transform: none;
				pointer-events: auto;
			}
			.tui-native-row:hover .tht-habit-row-meta,
			.tui-native-row:focus-within .tht-habit-row-meta {
				opacity: 1;
				pointer-events: auto;
			}
		}

		.tht-type-chip {
			flex-shrink: 0;
			font-size: 11px;
			line-height: 1.2;
			padding: 2px 6px;
			border-radius: 999px;
			color: var(--text-muted, currentColor);
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
		}

		.tht-sched-chip {
			color: var(--text-muted, currentColor);
			background: transparent;
			border: 1px solid var(--thin-divider-color, var(--divider-color, rgba(128, 128, 128, 0.2)));
		}

		.tht-list-actions {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}

		.tht-pill-icon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			font-size: 0.95em;
			line-height: 1;
		}

		.tht-streak-pill {
			display: inline-flex;
			align-items: center;
			gap: 2px;
			flex-shrink: 0;
			padding: 1px 5px;
			border-radius: 999px;
			font-size: 10.5px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			line-height: 1.2;
			color: var(--enum-orange-fg, #f76b15);
			background: var(--enum-orange-bg, rgba(247, 107, 21, 0.14));
		}

		.tht-streak-pill .ti {
			font-size: 11px;
			line-height: 1;
		}

		/* ====== Reports & Overview Modal (100% Thymer-theme native) ====== */
		.tht-rep-toolbar {
			display: flex;
			align-items: center;
			justify-content: space-between;
			flex-wrap: wrap;
			gap: 10px;
			margin-bottom: 16px;
		}

		.tht-rep-segmented {
			display: inline-flex;
			padding: 2px;
			border-radius: var(--radius-normal, 6px);
			background: var(--cards-bg, rgba(128, 128, 128, 0.08));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			gap: 2px;
		}

		.tht-rep-seg-btn {
			padding: 4px 11px;
			border: none;
			border-radius: var(--radius-normal, 4px);
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 12.5px;
			font-weight: 500;
			cursor: pointer;
			transition: background-color 90ms ease, color 90ms ease;
		}

		.tht-rep-seg-btn:hover {
			color: var(--text-default);
		}

		.tht-rep-seg-btn.is-active {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
		}

		.tht-rep-nav {
			margin-left: auto;
		}

		.tht-rep-nav .tui-date-nav-center {
			min-width: 140px;
			font-weight: 600;
			color: var(--text-default);
		}

		.tht-rep-kpis {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
			gap: 8px;
			margin-bottom: 16px;
		}

		.tht-rep-kpi {
			padding: 10px 12px;
			border-radius: var(--radius-normal, 7px);
			background: var(--cards-bg, rgba(128, 128, 128, 0.05));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
		}

		.tht-rep-kpi-val {
			font-size: 20px;
			font-weight: 700;
			font-variant-numeric: tabular-nums;
			color: var(--text-default);
			line-height: 1.2;
		}

		.tht-rep-kpi-lbl {
			font-size: 11.5px;
			color: var(--text-muted);
			margin-top: 3px;
		}

		.tht-rep-kpi-lbl-row {
			display: inline-flex;
			align-items: center;
			gap: 6px;
		}

		.tht-rep-cards {
			display: flex;
			flex-direction: column;
			gap: 10px;
		}

		.tht-rep-card {
			--rep-fg: var(--color-primary-500, #5b8cff);
			--rep-bg: color-mix(in srgb, var(--color-primary-500, #5b8cff) 20%, transparent);
			padding: 12px 14px;
			border-radius: var(--radius-normal, 8px);
			background: var(--cards-bg, rgba(128, 128, 128, 0.05));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
		}

		.tht-rep-card[data-color="blue"], .tht-matrix-table tr[data-color="blue"], .tht-rep-tag-row[data-color="blue"], .tht-rep-week-cell[data-color="blue"], .tht-rep-heat-cell[data-color="blue"] { --rep-fg: var(--enum-blue-fg, #60a5fa); --rep-bg: var(--enum-blue-bg, rgba(59, 130, 246, 0.22)); }
		.tht-rep-card[data-color="green"], .tht-matrix-table tr[data-color="green"], .tht-rep-tag-row[data-color="green"], .tht-rep-week-cell[data-color="green"], .tht-rep-heat-cell[data-color="green"] { --rep-fg: var(--enum-green-fg, #4ade80); --rep-bg: var(--enum-green-bg, rgba(34, 197, 94, 0.22)); }
		.tht-rep-card[data-color="orange"], .tht-matrix-table tr[data-color="orange"], .tht-rep-tag-row[data-color="orange"], .tht-rep-week-cell[data-color="orange"], .tht-rep-heat-cell[data-color="orange"] { --rep-fg: var(--enum-orange-fg, #fb923c); --rep-bg: var(--enum-orange-bg, rgba(249, 115, 22, 0.22)); }
		.tht-rep-card[data-color="purple"], .tht-matrix-table tr[data-color="purple"], .tht-rep-tag-row[data-color="purple"], .tht-rep-week-cell[data-color="purple"], .tht-rep-heat-cell[data-color="purple"] { --rep-fg: var(--enum-purple-fg, #c084fc); --rep-bg: var(--enum-purple-bg, rgba(168, 85, 247, 0.22)); }
		.tht-rep-card[data-color="pink"], .tht-matrix-table tr[data-color="pink"], .tht-rep-tag-row[data-color="pink"], .tht-rep-week-cell[data-color="pink"], .tht-rep-heat-cell[data-color="pink"] { --rep-fg: var(--enum-pink-fg, #f472b6); --rep-bg: var(--enum-pink-bg, rgba(236, 72, 153, 0.22)); }
		.tht-rep-card[data-color="cyan"], .tht-matrix-table tr[data-color="cyan"], .tht-rep-tag-row[data-color="cyan"], .tht-rep-week-cell[data-color="cyan"], .tht-rep-heat-cell[data-color="cyan"] { --rep-fg: var(--enum-cyan-fg, #22d3ee); --rep-bg: var(--enum-cyan-bg, rgba(6, 182, 212, 0.22)); }
		.tht-rep-card[data-color="yellow"], .tht-matrix-table tr[data-color="yellow"], .tht-rep-tag-row[data-color="yellow"], .tht-rep-week-cell[data-color="yellow"], .tht-rep-heat-cell[data-color="yellow"] { --rep-fg: var(--enum-yellow-fg, #facc15); --rep-bg: var(--enum-yellow-bg, rgba(234, 179, 8, 0.22)); }
		.tht-rep-card[data-color="red"], .tht-matrix-table tr[data-color="red"], .tht-rep-tag-row[data-color="red"], .tht-rep-week-cell[data-color="red"], .tht-rep-heat-cell[data-color="red"] { --rep-fg: var(--enum-red-fg, #f87171); --rep-bg: var(--enum-red-bg, rgba(239, 68, 68, 0.22)); }

		.tht-rep-card-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			margin-bottom: 10px;
		}

		.tht-rep-card-title {
			display: flex;
			align-items: center;
			gap: 7px;
			min-width: 0;
			font-size: 13.5px;
			font-weight: 600;
			color: var(--text-default);
		}

		.tht-rep-card-icon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 22px;
			height: 22px;
			border-radius: 5px;
			background: var(--rep-bg);
			color: var(--rep-fg);
			font-size: 14px;
			flex-shrink: 0;
		}

		.tht-rep-card-stats {
			display: inline-flex;
			align-items: center;
			gap: 8px;
			flex-shrink: 0;
		}

		.tht-rep-meta {
			font-size: 12px;
			font-weight: 400;
			color: var(--text-muted);
		}

		.tht-rep-rate {
			font-size: 13px;
			font-weight: 700;
			font-variant-numeric: tabular-nums;
			color: var(--rep-fg);
			min-width: 34px;
			text-align: right;
		}

		.tht-rep-week-grid {
			display: grid;
			grid-template-columns: repeat(7, minmax(0, 1fr));
			gap: 6px;
		}

		.tht-rep-week-cell {
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: 2px;
			padding: 7px 4px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--panel-bg-color, transparent);
			color: var(--text-muted);
			font-family: inherit;
			cursor: pointer;
			transition: border-color 90ms ease, background-color 90ms ease;
		}

		.tht-rep-week-cell.is-done {
			background: var(--rep-bg);
			border-color: var(--rep-fg);
			color: var(--rep-fg);
		}

		.tht-rep-week-cell.is-today {
			box-shadow: inset 0 0 0 1px var(--text-default);
		}

		.tht-rep-week-cell.is-future {
			opacity: 0.42;
		}

		.tht-rep-week-dow {
			font-size: 10.5px;
			text-transform: uppercase;
		}

		.tht-rep-week-num {
			font-size: 13px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
		}

		.tht-rep-heatmap {
			display: grid;
			gap: 3px;
		}

		.tht-rep-heatmap.is-month {
			grid-template-columns: repeat(auto-fill, minmax(14px, 1fr));
		}

		.tht-rep-year-wrap {
			display: flex;
			align-items: flex-start;
			gap: 6px;
		}

		.tht-rep-year-weekdays {
			display: grid;
			grid-template-rows: repeat(7, 9px);
			gap: 3px;
			padding-top: 19px;
			flex-shrink: 0;
			font-size: 11px;
			line-height: 9px;
			color: var(--text-muted, #888);
			opacity: 0.85;
			user-select: none;
		}

		.tht-rep-year-scroll {
			flex: 1;
			min-width: 0;
			overflow-x: auto;
			overflow-y: hidden;
			touch-action: pan-x pan-y;
			padding-bottom: 4px;
		}

		.tht-rep-year-months {
			display: grid;
			grid-auto-flow: column;
			grid-auto-columns: 9px;
			gap: 3px;
			height: 16px;
			margin-bottom: 3px;
			font-size: 11px;
			line-height: 16px;
			color: var(--text-muted, #888);
			opacity: 0.85;
			user-select: none;
		}

		.tht-rep-year-months > span {
			white-space: nowrap;
			overflow: visible;
			cursor: default;
			transition: color 0.12s ease, opacity 0.12s ease;
		}

		.tht-rep-year-month-lbl:hover,
		.tht-rep-year-month-lbl.is-active {
			color: var(--text-default, inherit);
			font-weight: 600;
		}

		.tht-rep-heat-cell.is-month-dim {
			opacity: 0.18 !important;
		}

		.tht-rep-heat-cell.is-month-match {
			box-shadow: 0 0 0 1px color-mix(in srgb, var(--text-default, #fff) 28%, transparent);
		}

		.tht-rep-heatmap.is-year {
			grid-template-rows: repeat(7, 9px);
			grid-auto-flow: column;
			grid-auto-columns: 9px;
		}

		.tht-rep-heat-spacer {
			width: 9px;
			height: 9px;
		}

		.tht-rep-heat-cell {
			width: 100%;
			aspect-ratio: 1 / 1;
			min-height: 9px;
			padding: 0;
			border: none;
			border-radius: 2px;
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.16));
			cursor: pointer;
		}

		.tht-rep-heat-cell.is-done {
			background: var(--rep-fg);
		}

		.tht-rep-heat-cell.is-future {
			opacity: 0.3;
		}

		.tht-rep-heat-cell.is-today {
			outline: 1.5px solid var(--text-default);
			outline-offset: -1px;
		}

		.tht-rep-bars {
			display: flex;
			align-items: flex-end;
			gap: 3px;
			height: 76px;
			padding-top: 4px;
		}

		.tht-rep-bar-col {
			flex: 1;
			min-width: 0;
			height: 100%;
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 3px;
			padding: 0;
			border: none;
			background: transparent;
			cursor: pointer;
		}

		.tht-rep-bar-col.is-future {
			opacity: 0.35;
		}

		.tht-rep-bar-track {
			flex: 1;
			width: 100%;
			max-width: 14px;
			border-radius: 3px;
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
			display: flex;
			align-items: flex-end;
			overflow: hidden;
		}

		.tht-rep-bar-fill {
			width: 100%;
			border-radius: 3px;
			background: var(--rep-fg);
		}

		.tht-rep-bar-lbl {
			font-size: 9.5px;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
			line-height: 1;
		}

		.tht-rep-bar-col.is-today .tht-rep-bar-lbl {
			color: var(--text-default);
			font-weight: 700;
		}

		.tht-rep-line-wrap {
			position: relative;
			padding-top: 2px;
		}

		.tht-rep-line-svg {
			display: block;
			width: 100%;
			height: 96px;
			overflow: visible;
		}

		.tht-rep-line-baseline {
			stroke: var(--thin-divider-color, var(--divider-color));
			stroke-width: 1;
		}

		.tht-rep-line-target {
			stroke: var(--text-muted);
			stroke-width: 1;
			stroke-dasharray: 4 3;
			opacity: 0.55;
		}

		.tht-rep-line-path {
			fill: none;
			stroke: var(--rep-fg);
			stroke-width: 2;
			stroke-linecap: round;
			stroke-linejoin: round;
			vector-effect: non-scaling-stroke;
		}

		.tht-rep-line-dots {
			position: absolute;
			top: 2px;
			left: 0;
			right: 0;
			height: 96px;
			pointer-events: none;
		}

		.tht-rep-line-dot {
			position: absolute;
			width: 8px;
			height: 8px;
			padding: 0;
			border-radius: 999px;
			border: 1.5px solid var(--rep-fg);
			background: var(--panel-bg-color, #1e1e1e);
			transform: translate(-50%, -50%);
			pointer-events: auto;
			cursor: pointer;
			opacity: 0.55;
			transition: transform 0.12s ease, opacity 0.12s ease;
		}

		.tht-rep-line-dot.is-val {
			background: var(--rep-fg);
			opacity: 1;
		}

		.tht-rep-line-dot.is-today {
			width: 10px;
			height: 10px;
			box-shadow: 0 0 0 2px var(--panel-bg-color, #1e1e1e), 0 0 0 3.5px var(--text-default);
			opacity: 1;
		}

		.tht-rep-line-dot:hover,
		.tht-rep-line-dot:focus-visible {
			transform: translate(-50%, -50%) scale(1.35);
			opacity: 1;
			outline: none;
		}

		.tht-rep-line-axis {
			display: flex;
			justify-content: space-between;
			align-items: center;
			font-size: 10px;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
			margin-top: 2px;
			padding: 0 4px;
		}

		.tht-rep-line-axis .is-today {
			color: var(--text-default);
			font-weight: 700;
		}

		.tht-rep-opt-breakdown {
			margin-top: 10px;
			padding-top: 10px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
			display: flex;
			flex-direction: column;
			gap: 8px;
		}

		.tht-rep-opt-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
		}

		.tht-rep-opt-title {
			font-size: 11px;
			font-weight: 600;
			color: var(--text-muted);
			text-transform: uppercase;
			letter-spacing: 0.04em;
		}

		.tht-rep-color-btn {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			height: 24px;
			padding: 0 8px;
			border-radius: 5px;
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 11.5px;
			font-weight: 500;
			cursor: pointer;
			transition: background 0.1s ease, color 0.1s ease, border-color 0.1s ease;
		}

		.tht-rep-color-btn:hover {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.12));
			color: var(--text-default);
		}

		.tht-rep-color-btn.is-active {
			background: var(--rep-bg);
			border-color: color-mix(in srgb, var(--rep-fg) 48%, transparent);
			color: var(--rep-fg);
		}

		.tht-rep-opt-row {
			width: 100%;
			padding: 3px 4px;
			margin: 0 -4px;
			border: none;
			border-radius: 5px;
			background: transparent;
			font-family: inherit;
			text-align: left;
			cursor: pointer;
			transition: background 0.1s ease;
		}

		.tht-rep-opt-row:hover {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.1));
		}

		.tht-rep-opt-row.is-pinned {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.18));
			box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--rep-fg) 45%, transparent);
		}

		.tht-rep-pref-star {
			font-size: 11px;
			color: var(--enum-yellow-fg, #facc15);
		}

		.tht-rep-week-cell.has-opt-color {
			background: var(--rep-bg);
			border-color: color-mix(in srgb, var(--rep-fg) 48%, transparent);
			color: var(--rep-fg);
		}

		.tht-rep-heat-cell.has-opt-color {
			background: var(--rep-fg);
		}

		.tht-rep-week-cell.is-opt-dim,
		.tht-rep-heat-cell.is-opt-dim {
			opacity: 0.18 !important;
		}

		.tht-rep-week-cell.is-opt-match,
		.tht-rep-heat-cell.is-opt-match {
			opacity: 1 !important;
			outline: 1.5px solid var(--rep-fg);
			outline-offset: -1px;
		}

		.tht-opt-pref-btn.is-preferred {
			opacity: 1 !important;
			color: var(--enum-yellow-fg, #facc15) !important;
		}

		.tht-options-hint {
			font-size: 11.5px;
			color: var(--text-muted);
			margin-top: 2px;
		}

		/* ====== Monthly Dot Matrix (Bullet Journal style) ====== */
		.tht-matrix-wrap {
			overflow-x: auto;
			border-radius: var(--radius-normal, 8px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--cards-bg, rgba(128, 128, 128, 0.04));
		}

		.tht-matrix-table {
			width: 100%;
			border-collapse: collapse;
			font-size: 12px;
		}

		.tht-matrix-table th,
		.tht-matrix-table td {
			padding: 6px 3px;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
			text-align: center;
		}

		.tht-matrix-table tbody tr:last-child td {
			border-bottom: none;
		}

		.tht-matrix-habit-col {
			text-align: left !important;
			padding: 6px 10px !important;
			white-space: nowrap;
			position: sticky;
			left: 0;
			background: var(--panel-bg-color, var(--cards-bg));
			z-index: 1;
		}

		.tht-matrix-habit-lbl {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			font-weight: 500;
		}

		.tht-matrix-day-col {
			font-size: 10.5px;
			font-weight: 500;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
			min-width: 18px;
		}

		.tht-matrix-day-col.is-today,
		.tht-matrix-cell.is-today {
			background: color-mix(in srgb, var(--color-primary-500, #5b8cff) 10%, transparent);
		}

		.tht-matrix-dot {
			display: inline-block;
			width: 8px;
			height: 8px;
			border-radius: 50%;
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.2));
			vertical-align: middle;
		}

		.tht-matrix-dot.is-done {
			background: var(--rep-fg, var(--color-primary-500));
		}

		.tht-matrix-dot.is-future {
			opacity: 0.3;
		}

		/* ====== Activities Report & Memories ====== */
		.tht-rep-tag-bars {
			display: flex;
			flex-direction: column;
			gap: 8px;
		}

		.tht-rep-tag-row {
			display: grid;
			grid-template-columns: minmax(100px, 140px) minmax(0, 1fr) minmax(58px, auto);
			align-items: center;
			gap: 10px;
		}

		.tht-rep-tag-track {
			height: 8px;
			border-radius: 999px;
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
			overflow: hidden;
		}

		.tht-rep-tag-fill {
			display: block;
			height: 100%;
			border-radius: 999px;
			background: var(--rep-fg, var(--color-primary-500));
		}

		.tht-rep-tag-count {
			font-size: 12px;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted);
			text-align: right;
			white-space: nowrap;
		}

		.tht-memory-item {
			justify-content: flex-start !important;
			gap: 12px !important;
		}

		.tht-memory-date {
			font-size: 11.5px;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted);
			flex-shrink: 0;
		}

		.tht-memory-text {
			color: var(--text-default);
			line-height: 1.4;
		}

		/* ====== Mobile & Touch Usability (fixes missing hover icons & small text) ====== */
		@media (hover: none), (max-width: 768px) {
			.tht-header {
				font-size: 15px;
				padding-bottom: 6px;
			}
			.tht-header-actions {
				opacity: 1;
				gap: 4px;
			}
			.tht-icon-btn {
				width: 30px;
				height: 30px;
				font-size: 17px;
			}
			.tht-badge {
				height: 20px;
				font-size: 12px;
				padding: 0 7px;
			}
			.tht-group-toggle {
				font-size: 15px;
				padding: 5px 4px;
			}
			.tht-group-icon,
			.tht-habit-icon {
				width: 18px;
				height: 18px;
				font-size: 17px;
			}
			.tht-card-content {
				min-height: 44px;
				padding: 6px 9px;
			}
			.tht-habit-pill {
				font-size: 14px;
				padding: 5px 10px;
			}
			.tht-card-reset-btn {
				min-width: 34px;
				height: 34px;
				padding: 0 8px;
			}
			.tht-card-streak {
				height: 26px;
				font-size: 12.5px;
				padding: 0 8px;
			}
			.tht-card-status,
			.tht-card-goal {
				font-size: 13.5px;
			}
			.tht-card-num-input {
				width: 54px;
				height: 30px;
				font-size: 16px;
			}
			.tht-card-action-btn {
				width: 18px;
				height: 18px;
			}
			.tht-card-action-btn svg {
				width: 11px;
				height: 11px;
			}
			.tht-card-ring-btn {
				width: 30px;
				height: 30px;
			}
			.tht-ring-svg {
				width: 30px;
				height: 30px;
			}
			.tht-row {
				font-size: 15px;
				min-height: 38px;
				padding: 4px 6px;
				gap: 10px;
			}
			.tht-check {
				width: 20px;
				height: 20px;
				border-radius: 3px;
			}
			.tht-check svg {
				width: 12px;
				height: 12px;
			}
			.tht-num-input {
				width: 64px;
				height: 30px;
				font-size: 16px;
			}
			.tht-num-step {
				opacity: 1;
				width: 28px;
				height: 28px;
				font-size: 16px;
			}
			.tht-text-input {
				height: 32px;
				font-size: 16px;
			}
			.tht-memory-textarea {
				height: auto;
				min-height: 84px;
			}
			.tht-select-trigger {
				min-height: 32px;
				padding: 3px 6px;
			}
			.tht-pill {
				font-size: 13.5px;
				padding: 3px 8px;
			}
			.tht-dropdown {
				min-width: 268px;
				max-width: calc(100vw - 24px);
				padding: 8px;
				font-size: 15px;
			}
			.tht-dropdown-list {
				max-height: 270px;
				gap: 4px;
				padding-right: 6px;
			}
			.tht-dropdown-item {
				min-height: 42px;
				padding: 8px 10px;
			}
			.tht-dropdown-add {
				margin-top: 8px;
				padding-top: 8px;
				gap: 8px;
			}
			.tht-dropdown-input {
				height: 38px;
				padding: 0 10px;
				font-size: 16px;
			}
			.tht-dropdown-add-btn {
				width: 38px;
				height: 38px;
			}
			.tht-dropdown-add-btn svg {
				width: 16px;
				height: 16px;
			}
			.tht-header {
				min-height: 30px;
			}
			.tht-rep-toolbar {
				flex-direction: column;
				align-items: stretch;
				gap: 8px;
			}
			.tht-rep-segmented {
				width: 100%;
			}
			.tht-rep-seg-btn {
				flex: 1;
				min-height: 36px;
				font-size: 13.5px;
			}
			.tht-rep-nav {
				justify-content: space-between;
				width: 100%;
			}
			.tht-rep-kpis {
				grid-template-columns: repeat(2, 1fr) !important;
			}
			.tht-matrix-wrap {
				overflow-x: auto;
				-webkit-overflow-scrolling: touch;
				touch-action: pan-x pan-y;
			}
			.tht-reports-modal .tui-settings-search {
				display: none;
			}
			.tht-reports-modal .tui-settings-foot-note {
				display: none;
			}
		}

		.tht-toggle:focus-visible,
		.tht-icon-btn:focus-visible,
		.tht-group-toggle:focus-visible,
		.tht-card-action-btn:focus-visible,
		.tht-card-ring-btn:focus-visible,
		.tht-card-reset-btn:focus-visible,
		.tht-day-pill:focus-visible,
		.tht-rep-seg-btn:focus-visible {
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 2px;
		}

		.tht-rep-progress-bar {
			height: 5px;
			border-radius: 999px;
			background: var(--thin-divider-color, rgba(128, 128, 128, 0.2));
			overflow: hidden;
			margin: 2px 0 8px;
		}
		.tht-rep-progress-fill {
			height: 100%;
			border-radius: 999px;
			background: var(--rep-fg, var(--color-primary-500));
			transition: width 180ms ease;
		}
		.tht-rep-card-sub {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			font-size: 11.5px;
			color: var(--text-muted);
			margin-bottom: 6px;
		}

		/* ====== Journal Header Trigger & Clean Day Popup Modal ====== */
		.tht-journal-trigger {
			margin-left: auto;
			display: inline-flex;
			align-items: center;
			gap: 5px;
			height: 27px;
			padding: 0 7px;
			border: 1px solid transparent;
			border-radius: 3px;
			color: var(--text-muted);
			font-size: 14px;
			font-weight: 400;
			cursor: pointer;
			box-sizing: border-box;
		}

		.tht-journal-trigger:hover {
			color: var(--text-default);
		}

		.tht-journal-trigger:focus-visible {
			outline: 2px solid var(--input-border-focus, #3b82f6);
			outline-offset: 2px;
		}

		.tht-journal-trigger .ti {
			font-size: 14px;
		}

		.tht-journal-trigger-badge {
			font-size: 11.5px;
			font-variant-numeric: tabular-nums;
			padding: 1px 6px;
			border-radius: 999px;
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
			color: var(--text-muted);
			font-weight: 600;
			line-height: 1.3;
		}

		.tht-journal-trigger-badge.is-complete {
			background: var(--enum-green-bg, rgba(34, 197, 94, 0.2));
			color: var(--enum-green-fg, #4ade80);
		}

		/* Match .tui-settings-shell exact desktop dimensions & tokens */
		.tht-day-shell {
			position: relative;
			width: 1120px;
			max-width: calc(100vw - 64px);
			height: 760px;
			max-height: calc(100vh - 64px);
			background: var(--panel-bg-color, var(--cards-bg));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			border-radius: var(--modal-radius, 10px);
			box-shadow: 0 28px 80px color-mix(in srgb, #000 52%, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			display: flex;
			flex-direction: column;
			overflow: hidden;
			animation: tui-pop-in 125ms cubic-bezier(0.16, 1, 0.3, 1);
		}

		.tht-day-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 12px;
			height: 54px;
			padding: 0 52px 0 24px;
			box-sizing: border-box;
			background: var(--side-bg-color, var(--cards-bg));
			color: var(--side-fg-color, var(--text-default));
			flex-shrink: 0;
		}

		.tht-day-modal .tui-close-btn {
			top: 13px;
			right: 14px;
		}

		.tht-day-head-title {
			display: flex;
			align-items: center;
			gap: 8px;
			font-size: 16px;
			font-weight: 700;
			line-height: 1.25;
			color: var(--text-default);
			min-width: 0;
		}

		.tht-day-head-title i {
			font-size: 16px;
			color: var(--text-muted);
		}

		.tht-day-head-date {
			font-size: 13.5px;
			font-weight: 500;
			color: var(--text-muted);
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
		}

		.tht-day-nav {
			display: inline-flex;
			align-items: center;
			flex-shrink: 0;
		}

		.tht-day-close {
			position: static !important;
			margin-left: 4px;
		}

		/* Desktop 2-column layout: Tracker (left) | Activities & Memory (right) */
		.tht-day-body {
			flex: 1;
			overflow-y: auto;
			scrollbar-gutter: stable;
			padding: 24px 28px 24px;
			display: grid;
			grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
			gap: 28px;
			align-items: start;
			-webkit-overflow-scrolling: touch;
			overscroll-behavior: contain;
			touch-action: pan-y;
		}

		.tht-day-body .tht-container {
			margin: 0;
			padding-bottom: 0;
			border-bottom: none;
			font-size: 13.5px;
		}

		.tht-day-body .tht-container + .tht-container {
			border-left: 1px solid var(--thin-divider-color, var(--divider-color));
			padding-left: 28px;
		}

		.tht-day-body .tht-header {
			cursor: default;
			pointer-events: none;
			padding: 0 0 12px;
			border-bottom: none;
			font-size: 16px;
			font-weight: 700;
			letter-spacing: -0.01em;
			color: var(--text-default);
		}

		.tht-day-body .tht-header-actions,
		.tht-day-body .tht-header .tht-caret {
			display: none;
		}

		/* Typographic hierarchy & choice pill sizing inside the day popup */
		.tht-day-body .tht-group-toggle,
		.tht-day-body .tht-group-label {
			font-size: 13.5px;
			font-weight: 600;
			text-transform: none;
			letter-spacing: normal;
			color: var(--text-default);
		}

		.tht-day-body .tht-card-title,
		.tht-day-body .tht-habit-name,
		.tht-day-body .tht-row-label,
		.tht-day-body .tht-placeholder,
		.tht-day-body .tht-pill,
		.tht-day-body .tht-select-trigger,
		.tht-day-body .tht-num-input,
		.tht-day-body .tht-text-input,
		.tht-day-body .tht-memory-textarea,
		.tht-day-body .tht-memory-input,
		.tht-dropdown .tht-pill {
			font-size: 13.5px;
		}

		.tht-day-body .tht-select-trigger {
			min-height: 28px;
			padding: 2px 6px;
		}

		.tht-day-body .tht-card-select {
			flex-wrap: wrap;
			white-space: normal;
		}

		.tht-day-body .tht-pill,
		.tht-dropdown .tht-pill {
			min-height: 24px;
			padding: 2px 8px;
			line-height: 1.3;
			box-sizing: border-box;
		}

		.tht-day-body .tht-progress,
		.tht-day-body .tht-group-count,
		.tht-day-body .tht-streak-pill,
		.tht-day-body .tht-card-sub,
		.tht-day-body .tht-num-unit,
		.tht-day-body .tht-badge-archived {
			font-size: 11.5px;
		}

		.tht-day-shell .tht-day-foot {
			background: var(--side-bg-color, var(--cards-bg));
			border-top: none;
			flex-shrink: 0;
		}

		@media (max-width: 860px) {
			.tht-day-body {
				grid-template-columns: 1fr;
				gap: 18px;
			}
			.tht-day-body .tht-container + .tht-container {
				border-left: none;
				padding-left: 0;
				padding-top: 4px;
				border-top: none;
			}
		}

		@media (max-width: 640px) {
			.tui-backdrop.tht-day-modal {
				padding: 0;
			}
			.tht-day-shell {
				width: 100vw;
				max-width: 100vw;
				height: 100vh;
				height: 100dvh;
				max-height: 100vh;
				max-height: 100dvh;
				border-radius: 0;
				border: none;
			}
			.tht-day-head {
				height: calc(52px + env(safe-area-inset-top, 0px));
				padding: env(safe-area-inset-top, 0px) 50px 0 14px;
				gap: 8px;
			}
			.tht-day-modal .tui-close-btn {
				top: calc(9px + env(safe-area-inset-top, 0px));
				right: 10px;
				width: 34px;
				height: 34px;
			}
			.tht-day-modal .tui-date-nav .tui-icon-btn,
			.tht-day-modal .tui-date-nav-picker.tui-select-btn {
				width: 34px;
				min-width: 34px;
				height: 34px;
			}
			.tht-day-modal .tui-date-nav-center {
				height: 34px;
				min-height: 34px;
			}
			.tht-day-head-brand {
				display: none;
			}
			.tht-day-head-date {
				font-size: 13.5px;
				font-weight: 600;
				color: var(--text-default);
			}
			.tht-day-nav {
				flex: 1;
				justify-content: flex-end;
			}
			.tht-day-body .tht-select-trigger {
				min-height: 34px;
			}
			.tht-day-body .tht-pill,
			.tht-dropdown .tht-pill {
				min-height: 28px;
				padding: 3px 9px;
			}
			.tht-day-body {
				padding: 14px 14px calc(20px + env(safe-area-inset-bottom, 0px));
			}
			.tht-day-foot {
				padding: 10px 14px calc(10px + env(safe-area-inset-bottom, 0px));
			}
			.tht-off-row .tui-input {
				flex: 1 1 100%;
			}
			.tht-off-row .tui-btn {
				margin-left: auto;
			}
		}

		@media (max-width: 560px) {
			.tht-row {
				grid-template-columns: minmax(120px, 46%) minmax(0, 1fr);
				gap: 8px;
			}
			.tht-card-content {
				flex-wrap: wrap;
				row-gap: 6px;
			}
			.tht-card-right {
				margin-left: auto;
			}
			.tht-card-text {
				max-width: 100%;
			}
		}

		.tht-extra-row {
			display: flex;
			align-items: center;
			padding: 6px 2px 2px;
		}
		.tht-extra-btn {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			padding: 4px 10px;
			border-radius: 6px;
			border: 1px dashed var(--divider-color, rgba(128,128,128,0.28));
			background: transparent;
			color: var(--text-muted, #888);
			font-size: var(--text-size-small, 14px);
			cursor: pointer;
			transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
		}
		.tht-extra-btn svg {
			width: 12px;
			height: 12px;
		}
		.tht-extra-btn:hover {
			background: var(--cmdpal-selected-bg-color, rgba(128,128,128,0.1));
			color: var(--text-default, inherit);
			border-color: var(--text-muted, #888);
		}
		.tht-extra-btn:focus-visible {
			outline: 2px solid var(--input-border-focus, #5b8af5);
			outline-offset: 2px;
		}
		.tht-extra-tag {
			display: inline-flex;
			align-items: center;
			gap: 4px;
			padding: 1px 6px;
			border-radius: 4px;
			font-size: 11px;
			font-weight: 500;
			color: var(--text-muted, #888);
			background: var(--cards-bg, rgba(128,128,128,0.1));
			border: 1px solid var(--thin-divider-color, rgba(128,128,128,0.2));
		}
		.tht-extra-tag-rm {
			border: none;
			background: transparent;
			color: inherit;
			cursor: pointer;
			padding: 0 2px;
			font-size: 13px;
			line-height: 1;
			opacity: 0.7;
		}
		.tht-extra-tag-rm:hover {
			opacity: 1;
			color: var(--text-default, inherit);
		}
		.tht-off-row {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 8px;
		}
		.tht-off-row .tui-input {
			flex: 1 1 180px;
		}
		.tht-off-sep {
			color: var(--text-muted, #888);
			font-size: var(--text-size-small, 14px);
		}
		.tht-off-habits-wrap {
			display: flex;
			flex-wrap: wrap;
			gap: 6px;
			padding-top: 4px;
		}
		.tht-off-habit-chip {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			padding: 4px 9px;
			border-radius: 999px;
			border: 1px solid var(--thin-divider-color, rgba(128,128,128,0.25));
			background: transparent;
			color: var(--text-muted, #888);
			font-size: 12px;
			cursor: pointer;
			transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
		}
		.tht-off-habit-chip.is-selected {
			background: var(--hab-bg, var(--cmdpal-selected-bg-color, rgba(91,138,245,0.16)));
			border-color: var(--hab-fg, var(--input-border-focus, #5b8af5));
			color: var(--text-default, inherit);
		}
		.tht-off-habit-chip:focus-visible {
			outline: 2px solid var(--input-border-focus, #5b8af5);
			outline-offset: 2px;
		}
		.tht-off-edit {
			display: flex;
			flex-direction: column;
			gap: 8px;
			padding: 8px 12px 10px;
			border-top: 1px solid var(--thin-divider-color, rgba(128,128,128,0.16));
		}

		@media (prefers-reduced-motion: reduce) {
			.tht-caret,
			.tht-header-actions,
			.tht-icon-btn,
			.tht-group-ring-bar,
			.tht-card,
			.tht-card-fill,
			.tht-card-reset-btn,
			.tht-card-action-btn,
			.tht-card-ring-btn,
			.tht-ring-bar,
			.tht-day-pill,
			.tht-row,
			.tht-check,
			.tht-check svg,
			.tht-num-input,
			.tht-num-step,
			.tht-select-trigger,
			.tht-pill-remove,
			.tht-text-input,
			.tht-dropdown-add-btn,
			.tht-habit-row-meta,
			.tht-rep-seg-btn,
			.tht-rep-week-cell,
			.tht-rep-progress-fill,
			.tht-extra-btn,
			.tht-off-habit-chip {
				transition: none !important;
			}
		}
	`
    );
  }
  __name(buildStyles, "buildStyles");

  // plugins/habit-tracker/src/dom-sync.js
  var JOURNAL_PROPERTIES_SELECTOR = ".page-props-pills, .page-props-inline-button, .page-props-view-trigger, .tht-journal-trigger";
  function containsJournalProperties(node) {
    return Boolean(
      node?.nodeType === 1 && (node.matches?.(JOURNAL_PROPERTIES_SELECTOR) || node.querySelector?.(JOURNAL_PROPERTIES_SELECTOR))
    );
  }
  __name(containsJournalProperties, "containsJournalProperties");
  function shouldSyncTrackerForMutation(mutation) {
    const target = mutation?.target?.nodeType === 1 ? mutation.target : mutation?.target?.parentElement;
    if (target?.closest?.(JOURNAL_PROPERTIES_SELECTOR)) return true;
    for (const node of [...mutation?.addedNodes || [], ...mutation?.removedNodes || []]) {
      if (containsJournalProperties(node)) return true;
    }
    return false;
  }
  __name(shouldSyncTrackerForMutation, "shouldSyncTrackerForMutation");
  function shouldSyncTrackerForRecordUpdate(record, isJournalRecord2) {
    return typeof isJournalRecord2 === "function" && isJournalRecord2(record);
  }
  __name(shouldSyncTrackerForRecordUpdate, "shouldSyncTrackerForRecordUpdate");

  // plugins/habit-tracker/src/tracker-section.js
  var CHECK_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.4 6.3L4.9 8.8L9.6 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var PLUS_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M6 2.5v7M2.5 6h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var BAN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/></svg>';
  var RESET_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/></svg>';
  var quitTickers = /* @__PURE__ */ new Set();
  var quitIntervalId = null;
  function registerQuitTicker(el, fn) {
    const entry = { el, fn };
    quitTickers.add(entry);
    if (!quitIntervalId && typeof setInterval === "function") {
      quitIntervalId = setInterval(() => {
        for (const item of [...quitTickers]) {
          if (!item.el?.isConnected) {
            quitTickers.delete(item);
          } else {
            item.fn();
          }
        }
        if (quitTickers.size === 0) {
          clearInterval(quitIntervalId);
          quitIntervalId = null;
        }
      }, 1e3);
    }
  }
  __name(registerQuitTicker, "registerQuitTicker");
  function stopQuitTimers() {
    quitTickers.clear();
    if (quitIntervalId) {
      clearInterval(quitIntervalId);
      quitIntervalId = null;
    }
  }
  __name(stopQuitTimers, "stopQuitTimers");
  function buildProgressRingSvg(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    const perimeter = 92;
    const offset = perimeter - perimeter * clamped / 100;
    return `<svg class="tht-ring-svg" viewBox="0 0 28 28" aria-hidden="true">
		<rect class="tht-ring-track" x="1.5" y="1.5" width="25" height="25" rx="6" fill="none" stroke-width="2"/>
		<rect class="tht-ring-bar" x="1.5" y="1.5" width="25" height="25" rx="6" fill="none" stroke-width="2" stroke-dasharray="${perimeter}" stroke-dashoffset="${offset.toFixed(1)}"/>
	</svg>`;
  }
  __name(buildProgressRingSvg, "buildProgressRingSvg");
  var closeActiveTrackerDropdown = closeActivePopover;
  function resolveOption(habit, optId) {
    const found = (habit.options || []).find((o) => o.id === optId);
    if (found) return found;
    return { id: optId, label: optId, color: "blue" };
  }
  __name(resolveOption, "resolveOption");
  function renderSelectTriggerContent(triggerEl, habit, value, onRemoveId = null) {
    triggerEl.innerHTML = "";
    const selectedIds = habit.type === "multiselect" ? Array.isArray(value) ? value : [] : typeof value === "string" && value ? [value] : [];
    if (selectedIds.length === 0) {
      const ph = document.createElement("span");
      ph.className = "tht-placeholder";
      ph.textContent = habit.type === "multiselect" ? "Select options" : "Select option";
      triggerEl.appendChild(ph);
      return;
    }
    for (const id of selectedIds) {
      const opt = resolveOption(habit, id);
      const pill = document.createElement("span");
      pill.className = "tht-pill";
      pill.dataset.color = opt.color;
      if (opt.icon) {
        const ic = document.createElement("span");
        ic.className = "tht-pill-icon";
        ic.innerHTML = renderIconHtml(opt.icon);
        pill.appendChild(ic);
      }
      const txt = document.createElement("span");
      txt.textContent = opt.label;
      pill.appendChild(txt);
      if (typeof onRemoveId === "function") {
        const rm = document.createElement("span");
        rm.className = "tht-pill-remove";
        rm.textContent = "\xD7";
        rm.title = `Remove ${opt.label}`;
        rm.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          onRemoveId(id);
        });
        pill.appendChild(rm);
      }
      triggerEl.appendChild(pill);
    }
  }
  __name(renderSelectTriggerContent, "renderSelectTriggerContent");
  function openSelectDropdown({ triggerEl, habit, getValue, onChangeValue, onAddOption, onClose }) {
    closeActiveTrackerDropdown();
    const menu = document.createElement("div");
    menu.className = "tht-dropdown";
    menu.setAttribute("role", "listbox");
    const list = document.createElement("div");
    list.className = "tht-dropdown-list tui-scroll";
    let hiIndex = -1;
    let optionButtons = [];
    const toggleOption = /* @__PURE__ */ __name((opt) => {
      const currentVal = getValue();
      const selectedSet = new Set(
        habit.type === "multiselect" ? Array.isArray(currentVal) ? currentVal : [] : typeof currentVal === "string" && currentVal ? [currentVal] : []
      );
      if (habit.type === "multiselect") {
        const next = new Set(selectedSet);
        if (next.has(opt.id)) next.delete(opt.id);
        else next.add(opt.id);
        onChangeValue([...next]);
        renderOptions();
      } else {
        const next = selectedSet.has(opt.id) ? "" : opt.id;
        onChangeValue(next);
        closeActiveTrackerDropdown();
      }
    }, "toggleOption");
    const syncHighlight = /* @__PURE__ */ __name(() => {
      optionButtons.forEach((b, idx) => {
        b.classList.toggle("is-highlighted", idx === hiIndex);
      });
      if (hiIndex >= 0 && optionButtons[hiIndex]) {
        optionButtons[hiIndex].scrollIntoView?.({ block: "nearest" });
      }
    }, "syncHighlight");
    const renderOptions = /* @__PURE__ */ __name(() => {
      list.innerHTML = "";
      optionButtons = [];
      const currentVal = getValue();
      const selectedSet = new Set(
        habit.type === "multiselect" ? Array.isArray(currentVal) ? currentVal : [] : typeof currentVal === "string" && currentVal ? [currentVal] : []
      );
      const options = habit.options || [];
      if (hiIndex >= options.length) hiIndex = options.length - 1;
      if (options.length === 0) {
        const empty = document.createElement("div");
        empty.className = "tht-empty-hint";
        empty.style.padding = "6px 8px";
        empty.textContent = "No options yet. Add one below.";
        list.appendChild(empty);
      }
      options.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tht-dropdown-item";
        if (selectedSet.has(opt.id)) btn.classList.add("is-selected");
        if (idx === hiIndex) btn.classList.add("is-highlighted");
        const pill = document.createElement("span");
        pill.className = "tht-pill";
        pill.dataset.color = opt.color;
        if (opt.icon) {
          const ic = document.createElement("span");
          ic.className = "tht-pill-icon";
          ic.innerHTML = renderIconHtml(opt.icon);
          pill.appendChild(ic);
        }
        const lbl = document.createElement("span");
        lbl.textContent = opt.label;
        pill.appendChild(lbl);
        const check = document.createElement("span");
        check.className = "tht-dropdown-check";
        check.textContent = "\u2713";
        btn.append(pill, check);
        btn.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          toggleOption(opt);
        });
        list.appendChild(btn);
        optionButtons.push(btn);
      });
    }, "renderOptions");
    const addRow = document.createElement("div");
    addRow.className = "tht-dropdown-add";
    const addInput = document.createElement("input");
    addInput.type = "text";
    addInput.className = "tht-dropdown-input";
    addInput.placeholder = "Add option\u2026";
    addInput.autocomplete = "off";
    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "tht-dropdown-add-btn";
    addBtn.title = "Add option";
    addBtn.setAttribute("aria-label", "Add option");
    addBtn.innerHTML = PLUS_SVG;
    let adding = false;
    const commitAdd = /* @__PURE__ */ __name(async () => {
      if (adding) return;
      const label = addInput.value.trim();
      if (!label) return;
      adding = true;
      try {
        const created = await onAddOption(habit.id, label);
        addInput.value = "";
        if (!created) return;
        if (!habit.options) habit.options = [];
        if (!habit.options.some((o) => o.id === created.id)) {
          habit.options.push(created);
        }
        if (habit.type === "multiselect") {
          const cur = Array.isArray(getValue()) ? getValue() : [];
          if (!cur.includes(created.id)) onChangeValue([...cur, created.id]);
          renderOptions();
        } else {
          onChangeValue(created.id);
          closeActiveTrackerDropdown();
        }
      } finally {
        adding = false;
      }
    }, "commitAdd");
    addBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      commitAdd();
    });
    addInput.addEventListener("keydown", (ev) => {
      ev.stopPropagation();
      const options = habit.options || [];
      if (ev.key === "ArrowDown" && options.length > 0) {
        ev.preventDefault();
        hiIndex = (hiIndex + 1) % options.length;
        syncHighlight();
      } else if (ev.key === "ArrowUp" && options.length > 0) {
        ev.preventDefault();
        hiIndex = hiIndex <= 0 ? options.length - 1 : hiIndex - 1;
        syncHighlight();
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        if (addInput.value.trim()) {
          commitAdd();
        } else if (hiIndex >= 0 && options[hiIndex]) {
          toggleOption(options[hiIndex]);
        }
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        closeActiveTrackerDropdown();
        try {
          triggerEl.focus?.();
        } catch {
        }
      }
    });
    addRow.append(addInput, addBtn);
    menu.append(list, addRow);
    renderOptions();
    const onMenuKeyDown = /* @__PURE__ */ __name((ev) => {
      const options = habit.options || [];
      if (ev.key === "ArrowDown" && options.length > 0) {
        ev.preventDefault();
        ev.stopPropagation();
        hiIndex = (hiIndex + 1) % options.length;
        syncHighlight();
        return true;
      }
      if (ev.key === "ArrowUp" && options.length > 0) {
        ev.preventDefault();
        ev.stopPropagation();
        hiIndex = hiIndex <= 0 ? options.length - 1 : hiIndex - 1;
        syncHighlight();
        return true;
      }
      if (ev.key === "Enter" && ev.target !== addInput && hiIndex >= 0 && options[hiIndex]) {
        ev.preventDefault();
        ev.stopPropagation();
        toggleOption(options[hiIndex]);
        return true;
      }
      return false;
    }, "onMenuKeyDown");
    mountPopover(menu, triggerEl, {
      onClose,
      closeOnScroll: true,
      onKeyDown: onMenuKeyDown
    });
  }
  __name(openSelectDropdown, "openSelectDropdown");
  function openExtraHabitDropdown(triggerEl, habits, onSelectHabit) {
    const menu = document.createElement("div");
    menu.className = "tht-dropdown";
    menu.setAttribute("role", "listbox");
    const list = document.createElement("div");
    list.className = "tht-dropdown-list";
    for (const habit of habits) {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "tht-dropdown-item";
      item.dataset.color = habit.color || "blue";
      item.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(habit.icon)}</span><span class="tht-dropdown-item-label"></span>`;
      item.querySelector(".tht-dropdown-item-label").textContent = habit.name;
      item.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        closeActivePopover();
        onSelectHabit(habit.id);
      });
      list.appendChild(item);
    }
    menu.appendChild(list);
    mountPopover(menu, triggerEl, { closeOnScroll: true });
  }
  __name(openExtraHabitDropdown, "openExtraHabitDropdown");
  function createTrackerSection(opts) {
    const {
      recordGuid,
      dayIso = null,
      catalog,
      streaks = {},
      collapsed,
      collapsedGroups,
      onToggleSection,
      onToggleGroup,
      onValueChange,
      onAddOption,
      onDropdownClose,
      onResetQuit,
      onAddExtraHabit,
      onRemoveExtraHabit,
      onOpenManage,
      onOpenReports
    } = opts;
    const values = { ...opts.values || {} };
    const extraHabits = Array.isArray(opts.extraHabits) ? opts.extraHabits : [];
    const container = document.createElement("div");
    container.className = "tht-container";
    if (collapsed) container.classList.add("is-collapsed");
    container.dataset.recordGuid = recordGuid;
    const header = document.createElement("div");
    header.className = "tht-header";
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "tht-toggle";
    const caret = document.createElement("span");
    caret.className = "tht-caret";
    caret.setAttribute("aria-hidden", "true");
    const titleSpan = document.createElement("span");
    titleSpan.textContent = opts.sectionTitle || "Tracker";
    const badge = document.createElement("span");
    badge.className = "tht-badge";
    const refreshBadge = /* @__PURE__ */ __name(() => {
      const { done, total } = computeDayProgress(catalog, values, dayIso, extraHabits);
      if (total === 0) {
        badge.style.display = "none";
        return;
      }
      badge.style.display = "";
      badge.textContent = `${done}/${total}`;
      badge.classList.toggle("is-complete", done === total && total > 0);
    }, "refreshBadge");
    refreshBadge();
    toggleBtn.append(caret, titleSpan, badge);
    toggleBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      container.classList.toggle("is-collapsed");
      onToggleSection();
    });
    const actions = document.createElement("div");
    actions.className = "tht-header-actions";
    if (typeof onOpenReports === "function") {
      const reportsBtn = document.createElement("button");
      reportsBtn.type = "button";
      reportsBtn.className = "tht-icon-btn";
      reportsBtn.title = "Habit overview & reports";
      reportsBtn.setAttribute("aria-label", "Habit overview & reports");
      reportsBtn.innerHTML = '<i class="ti ti-chart-bar" aria-hidden="true"></i>';
      reportsBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        onOpenReports();
      });
      actions.appendChild(reportsBtn);
    }
    const manageBtn = document.createElement("button");
    manageBtn.type = "button";
    manageBtn.className = "tht-icon-btn";
    manageBtn.title = "Manage habits";
    manageBtn.setAttribute("aria-label", "Manage habits");
    manageBtn.innerHTML = '<i class="ti ti-settings" aria-hidden="true"></i>';
    manageBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      onOpenManage();
    });
    actions.appendChild(manageBtn);
    header.append(toggleBtn, actions);
    const body = document.createElement("div");
    body.className = "tht-body";
    const groupRefreshers = [];
    const emitChange = /* @__PURE__ */ __name((habitId, nextVal) => {
      values[habitId] = nextVal;
      refreshBadge();
      for (const fn of groupRefreshers) fn();
      onValueChange(habitId, nextVal);
    }, "emitChange");
    const visibleGroups = getVisibleGroupsForDay(catalog, values, dayIso, extraHabits);
    if (visibleGroups.length === 0) {
      const empty = document.createElement("div");
      empty.className = "tht-empty-hint";
      empty.textContent = "No habits scheduled for this day.";
      body.appendChild(empty);
    } else {
      for (const { group, habits } of visibleGroups) {
        const groupEl = document.createElement("div");
        groupEl.className = "tht-group";
        if (collapsedGroups.has(group.id)) groupEl.classList.add("is-collapsed");
        const groupBtn = document.createElement("button");
        groupBtn.type = "button";
        groupBtn.className = "tht-group-toggle";
        const gLeft = document.createElement("span");
        gLeft.className = "tht-group-left";
        const gIcon = document.createElement("span");
        gIcon.className = "tht-group-icon";
        setIconContent(gIcon, group.icon);
        const gName = document.createElement("span");
        gName.textContent = group.name;
        gLeft.append(gIcon, gName);
        const gRight = document.createElement("span");
        gRight.className = "tht-group-right";
        const gCount = document.createElement("span");
        gCount.className = "tht-group-count";
        const gRingWrap = document.createElement("span");
        gRingWrap.className = "tht-group-ring";
        const gCaret = document.createElement("span");
        gCaret.className = "tht-caret";
        gCaret.setAttribute("aria-hidden", "true");
        const refreshGroupProgress = /* @__PURE__ */ __name(() => {
          const activeInGroup = habits.filter((h) => h.active);
          const gTotal = activeInGroup.length;
          const gDone = activeInGroup.filter((h) => isHabitCompleted(h, values[h.id])).length;
          gCount.textContent = gTotal > 0 ? `${gDone}/${gTotal}` : "";
          const pct = gTotal > 0 ? Math.round(gDone / gTotal * 100) : 0;
          const circ = 50.3;
          const off = circ - circ * pct / 100;
          gRingWrap.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" class="tht-group-ring-track" stroke-width="2"/><circle cx="10" cy="10" r="8" fill="none" class="tht-group-ring-bar${pct === 100 ? " is-complete" : ""}" stroke-width="2" stroke-dasharray="${circ}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 10 10)"/></svg>`;
          gRingWrap.appendChild(gCaret);
        }, "refreshGroupProgress");
        refreshGroupProgress();
        groupRefreshers.push(refreshGroupProgress);
        gRight.append(gCount, gRingWrap);
        groupBtn.append(gLeft, gRight);
        groupBtn.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          groupEl.classList.toggle("is-collapsed");
          onToggleGroup(group.id);
        });
        const rowsEl = document.createElement("div");
        rowsEl.className = "tht-group-rows";
        for (const habit of habits) {
          rowsEl.appendChild(buildHabitRow(habit, values, emitChange, onAddOption, onDropdownClose, streaks[habit.id] || 0, onResetQuit, extraHabits.includes(habit.id), onRemoveExtraHabit));
        }
        groupEl.append(groupBtn, rowsEl);
        body.appendChild(groupEl);
      }
    }
    const unscheduled = getUnscheduledActiveHabitsForDay(catalog, values, dayIso, extraHabits);
    if (unscheduled.length > 0 && typeof onAddExtraHabit === "function") {
      const extraRow = document.createElement("div");
      extraRow.className = "tht-extra-row";
      const extraBtn = document.createElement("button");
      extraBtn.type = "button";
      extraBtn.className = "tht-extra-btn";
      extraBtn.innerHTML = `${PLUS_SVG}<span>Extraordinary</span>`;
      extraBtn.title = "Add an unscheduled or paused habit for this extraordinary day";
      extraBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        openExtraHabitDropdown(extraBtn, unscheduled, onAddExtraHabit);
      });
      extraRow.appendChild(extraBtn);
      body.appendChild(extraRow);
    }
    container.append(header, body);
    return container;
  }
  __name(createTrackerSection, "createTrackerSection");
  function buildHabitRow(habit, values, emitChange, onAddOption, onDropdownClose = null, streakCount = 0, onResetQuit = null, isExtra = false, onRemoveExtraHabit = null) {
    const card = document.createElement("div");
    card.className = "tht-card";
    card.dataset.color = habit.color || "blue";
    if (!habit.active) card.classList.add("is-archived");
    const fillBg = document.createElement("div");
    fillBg.className = "tht-card-fill";
    card.appendChild(fillBg);
    const content = document.createElement("div");
    content.className = "tht-card-content";
    const left = document.createElement("div");
    left.className = "tht-card-left";
    const pill = document.createElement("span");
    pill.className = "tht-habit-pill";
    const icon = document.createElement("span");
    icon.className = "tht-habit-icon";
    setIconContent(icon, habit.icon);
    const name = document.createElement("span");
    name.className = "tht-habit-name";
    name.textContent = habit.name;
    name.title = habit.name;
    pill.append(icon, name);
    left.appendChild(pill);
    if (habit.type === "quit") {
      const banBadge = document.createElement("span");
      banBadge.className = "tht-card-quit-badge";
      banBadge.title = "Quit / Limit habit";
      banBadge.innerHTML = BAN_SVG;
      left.appendChild(banBadge);
    } else if (habit.active) {
      const streakEl = document.createElement("span");
      streakEl.className = "tht-card-streak";
      streakEl.dataset.habitStreak = habit.id;
      streakEl.style.display = streakCount > 0 ? "" : "none";
      streakEl.title = `${streakCount}-day streak`;
      streakEl.innerHTML = `<span>${streakCount}</span><i class="ti ti-flame" aria-hidden="true"></i>`;
      left.appendChild(streakEl);
    }
    if (!habit.active) {
      const archived = document.createElement("span");
      archived.className = "tht-archived-tag";
      archived.textContent = "archived";
      left.appendChild(archived);
    } else if (isExtra) {
      const extraTag = document.createElement("span");
      extraTag.className = "tht-extra-tag";
      extraTag.textContent = "extra";
      extraTag.title = "Added for extraordinary day";
      if (!hasRecordedValue(habit, values[habit.id]) && typeof onRemoveExtraHabit === "function") {
        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "tht-extra-tag-rm";
        rm.textContent = "\xD7";
        rm.title = "Remove extraordinary habit";
        rm.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          onRemoveExtraHabit(habit.id);
        });
        extraTag.appendChild(rm);
      }
      left.appendChild(extraTag);
    }
    const right = document.createElement("div");
    right.className = "tht-card-right";
    const applyProgress = /* @__PURE__ */ __name((pct, complete) => {
      const clamped = Math.max(0, Math.min(100, pct));
      fillBg.style.width = `${clamped}%`;
      card.classList.toggle("is-complete", Boolean(complete));
    }, "applyProgress");
    if (habit.type === "checkbox") {
      const isChecked = values[habit.id] === true;
      const statusSpan = document.createElement("span");
      statusSpan.className = "tht-card-status";
      statusSpan.textContent = isChecked ? "1 / 1" : "0 / 1";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tht-card-action-btn";
      btn.setAttribute("role", "checkbox");
      btn.setAttribute("aria-checked", String(isChecked));
      btn.setAttribute("aria-label", habit.name);
      btn.innerHTML = CHECK_SVG;
      const syncCheckbox = /* @__PURE__ */ __name((checked) => {
        btn.setAttribute("aria-checked", String(checked));
        statusSpan.textContent = checked ? "1 / 1" : "0 / 1";
        applyProgress(checked ? 100 : 0, checked);
      }, "syncCheckbox");
      syncCheckbox(isChecked);
      const toggleCheckbox = /* @__PURE__ */ __name((ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const next = values[habit.id] !== true;
        syncCheckbox(next);
        emitChange(habit.id, next);
      }, "toggleCheckbox");
      btn.addEventListener("click", toggleCheckbox);
      card.style.cursor = "pointer";
      card.addEventListener("click", toggleCheckbox);
      right.append(statusSpan, btn);
    } else if (habit.type === "number") {
      const wrap = document.createElement("div");
      wrap.className = "tht-num-wrap";
      const input = document.createElement("input");
      input.type = "number";
      input.min = "0";
      input.step = "1";
      input.className = "tht-card-num-input";
      const initialNum = typeof values[habit.id] === "number" ? values[habit.id] : 0;
      input.value = String(initialNum);
      input.setAttribute("aria-label", habit.name);
      const target = typeof habit.target === "number" && habit.target > 0 ? habit.target : 0;
      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "tht-num-step";
      decBtn.textContent = "\u2212";
      decBtn.title = "Decrease";
      const goalSpan = document.createElement("span");
      goalSpan.className = "tht-card-goal";
      if (target > 0) {
        goalSpan.textContent = `/ ${target}${habit.unit ? ` ${habit.unit}` : ""}`;
      } else if (habit.unit) {
        goalSpan.textContent = habit.unit;
      }
      const ringBtn = document.createElement("button");
      ringBtn.type = "button";
      ringBtn.className = "tht-card-ring-btn";
      ringBtn.title = "Add +1";
      ringBtn.setAttribute("aria-label", `Increment ${habit.name}`);
      const syncNumberUI = /* @__PURE__ */ __name((val) => {
        const cleanVal = Math.max(0, Number(val) || 0);
        const complete = target > 0 ? cleanVal >= target : cleanVal > 0;
        const pct = target > 0 ? Math.min(100, Math.round(cleanVal / target * 100)) : cleanVal > 0 ? 100 : 0;
        applyProgress(pct, complete);
        ringBtn.classList.toggle("is-complete", complete);
        ringBtn.innerHTML = complete ? `<span class="tht-ring-glyph">${CHECK_SVG}</span>` : `${buildProgressRingSvg(pct)}<span class="tht-ring-glyph">${PLUS_SVG}</span>`;
      }, "syncNumberUI");
      syncNumberUI(initialNum);
      let numTimer = null;
      const commitNumber = /* @__PURE__ */ __name((val) => {
        const parsed = Number(val);
        const clean = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
        syncNumberUI(clean);
        emitChange(habit.id, clean > 0 ? clean : void 0);
      }, "commitNumber");
      input.addEventListener("input", () => {
        syncNumberUI(Number(input.value) || 0);
        if (numTimer) clearTimeout(numTimer);
        numTimer = setTimeout(() => {
          numTimer = null;
          commitNumber(input.value);
        }, 180);
      });
      input.addEventListener("blur", () => {
        if (numTimer) {
          clearTimeout(numTimer);
          numTimer = null;
        }
        const parsed = Number(input.value);
        const clean = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
        input.value = String(clean);
        commitNumber(clean);
      });
      input.addEventListener("keydown", (ev) => {
        ev.stopPropagation();
        if (ev.key === "Enter") input.blur();
      });
      decBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const cur = Number(input.value) || 0;
        const next = Math.max(0, cur - 1);
        input.value = String(next);
        commitNumber(next);
      });
      ringBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const cur = Number(input.value) || 0;
        const next = cur + 1;
        input.value = String(next);
        commitNumber(next);
      });
      wrap.append(decBtn, input);
      if (goalSpan.textContent) wrap.appendChild(goalSpan);
      right.append(wrap, ringBtn);
    } else if (habit.type === "quit") {
      let startIso = habit.quitStartedAt || (/* @__PURE__ */ new Date()).toISOString();
      const targetDays = typeof habit.target === "number" && habit.target > 0 ? habit.target : 0;
      const timerEl = document.createElement("div");
      timerEl.className = "tht-quit-timer";
      const line1El = document.createElement("div");
      line1El.className = "tht-quit-line1";
      const line2El = document.createElement("div");
      line2El.className = "tht-quit-line2";
      timerEl.append(line1El, line2El);
      const syncTimer = /* @__PURE__ */ __name(() => {
        const info = formatQuitElapsed(startIso, targetDays, Date.now());
        line1El.textContent = info.line1;
        line2El.textContent = info.line2;
        line2El.style.display = info.line2 ? "" : "none";
        applyProgress(info.pct, false);
      }, "syncTimer");
      syncTimer();
      registerQuitTicker(card, syncTimer);
      let confirmResetTimer = null;
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "tht-card-reset-btn";
      resetBtn.title = "Reset timer (log slip)";
      resetBtn.setAttribute("aria-label", `Reset ${habit.name} timer`);
      resetBtn.innerHTML = RESET_SVG;
      resetBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (!resetBtn.classList.contains("is-confirming")) {
          resetBtn.classList.add("is-confirming");
          resetBtn.title = "Click again to confirm reset";
          resetBtn.textContent = "Reset?";
          confirmResetTimer = setTimeout(() => {
            confirmResetTimer = null;
            resetBtn.classList.remove("is-confirming");
            resetBtn.title = "Reset timer (log slip)";
            resetBtn.innerHTML = RESET_SVG;
          }, 3e3);
          return;
        }
        if (confirmResetTimer) {
          clearTimeout(confirmResetTimer);
          confirmResetTimer = null;
        }
        resetBtn.classList.remove("is-confirming");
        resetBtn.title = "Reset timer (log slip)";
        resetBtn.innerHTML = RESET_SVG;
        startIso = (/* @__PURE__ */ new Date()).toISOString();
        habit.quitStartedAt = startIso;
        syncTimer();
        emitChange(habit.id, "slipped");
        if (typeof onResetQuit === "function") onResetQuit(habit.id, startIso);
      });
      right.append(timerEl, resetBtn);
    } else if (habit.type === "select" || habit.type === "multiselect") {
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "tht-select-trigger tht-card-select";
      const syncSelectState = /* @__PURE__ */ __name((val) => {
        const done = isHabitCompleted(habit, val);
        applyProgress(done ? 100 : 0, done);
      }, "syncSelectState");
      const removeOption = /* @__PURE__ */ __name((optId) => {
        if (habit.type === "multiselect") {
          const cur = Array.isArray(values[habit.id]) ? values[habit.id] : [];
          const nextVal = cur.filter((id) => id !== optId);
          emitChange(habit.id, nextVal);
          renderSelectTriggerContent(trigger, habit, nextVal, removeOption);
          syncSelectState(nextVal);
        } else {
          emitChange(habit.id, "");
          renderSelectTriggerContent(trigger, habit, "", removeOption);
          syncSelectState("");
        }
      }, "removeOption");
      renderSelectTriggerContent(trigger, habit, values[habit.id], removeOption);
      syncSelectState(values[habit.id]);
      trigger.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        openSelectDropdown({
          triggerEl: trigger,
          habit,
          getValue: /* @__PURE__ */ __name(() => values[habit.id], "getValue"),
          onChangeValue: /* @__PURE__ */ __name((nextVal) => {
            emitChange(habit.id, nextVal);
            renderSelectTriggerContent(trigger, habit, nextVal, removeOption);
            syncSelectState(nextVal);
          }, "onChangeValue"),
          onAddOption,
          onClose: onDropdownClose
        });
      });
      right.appendChild(trigger);
    } else {
      const input = document.createElement("input");
      input.type = "text";
      input.className = "tht-text-input tht-card-text";
      input.placeholder = "Enter note\u2026";
      const initialTxt = typeof values[habit.id] === "string" ? values[habit.id] : "";
      input.value = initialTxt;
      input.setAttribute("aria-label", habit.name);
      const syncTextState = /* @__PURE__ */ __name((val) => {
        const done = typeof val === "string" && val.trim().length > 0;
        applyProgress(done ? 100 : 0, done);
      }, "syncTextState");
      syncTextState(initialTxt);
      let txtTimer = null;
      input.addEventListener("input", () => {
        syncTextState(input.value);
        if (txtTimer) clearTimeout(txtTimer);
        txtTimer = setTimeout(() => {
          txtTimer = null;
          emitChange(habit.id, input.value);
        }, 250);
      });
      input.addEventListener("blur", () => {
        if (txtTimer) {
          clearTimeout(txtTimer);
          txtTimer = null;
        }
        syncTextState(input.value);
        emitChange(habit.id, input.value);
      });
      input.addEventListener("keydown", (ev) => {
        ev.stopPropagation();
        if (ev.key === "Enter") input.blur();
      });
      right.appendChild(input);
    }
    content.append(left, right);
    card.appendChild(content);
    return card;
  }
  __name(buildHabitRow, "buildHabitRow");

  // plugins/habit-tracker/src/tracker-session.js
  function createTrackerSession({
    initialRecord,
    initialDayIso,
    getCatalog,
    historyByDate = {},
    streaksByHabitId = {},
    readEntry,
    writeEntry,
    resolveRecordByIso,
    todayIso = /* @__PURE__ */ __name(() => getLocalIsoDate(), "todayIso"),
    onProgressChange = null,
    onStreakChange = null,
    onRerender = null
  }) {
    let activeRecord = initialRecord;
    let activeDayIso = initialDayIso || todayIso();
    const completionIndexes = /* @__PURE__ */ new Map();
    const getCompletionIndex = /* @__PURE__ */ __name((habit) => {
      let index = completionIndexes.get(habit.id);
      if (index) return index;
      const dates = /* @__PURE__ */ new Set();
      for (const [iso, entry] of Object.entries(historyByDate)) {
        if (isHabitCompleted(habit, entry?.values?.[habit.id])) dates.add(iso);
      }
      index = {
        dates,
        earliestIso: dates.size ? [...dates].sort()[0] : null
      };
      completionIndexes.set(habit.id, index);
      return index;
    }, "getCompletionIndex");
    const syncCompletionIndex = /* @__PURE__ */ __name((habit, entry) => {
      const index = getCompletionIndex(habit);
      const completed = isHabitCompleted(habit, entry?.values?.[habit.id]);
      if (completed) index.dates.add(activeDayIso);
      else index.dates.delete(activeDayIso);
      if (completed && (!index.earliestIso || activeDayIso < index.earliestIso)) {
        index.earliestIso = activeDayIso;
      } else if (!completed && index.earliestIso === activeDayIso) {
        index.earliestIso = index.dates.size ? [...index.dates].sort()[0] : null;
      }
      return index;
    }, "syncCompletionIndex");
    const syncHistory = /* @__PURE__ */ __name((entry) => {
      if (activeDayIso) {
        historyByDate[activeDayIso] = entry;
      }
    }, "syncHistory");
    const notifyProgress = /* @__PURE__ */ __name((entry) => {
      const progress = computeDayProgress(getCatalog(), entry.values, activeDayIso, entry.extraHabits);
      onProgressChange?.(activeRecord, activeDayIso, progress);
      return progress;
    }, "notifyProgress");
    const getEntry = /* @__PURE__ */ __name(() => readEntry(activeRecord), "getEntry");
    const setHabitValue = /* @__PURE__ */ __name((habitId, nextVal) => {
      const entry = readEntry(activeRecord);
      entry.values[habitId] = nextVal;
      writeEntry(activeRecord, entry);
      syncHistory(entry);
      const catalog = getCatalog();
      const habit = catalog.habits.find((h) => h.id === habitId);
      let streak = streaksByHabitId[habitId] || 0;
      if (habit && habit.active && habit.type !== "quit") {
        const completionIndex = syncCompletionIndex(habit, entry);
        streak = computeCurrentHabitStreak(habit, historyByDate, todayIso(), catalog, completionIndex);
        streaksByHabitId[habitId] = streak;
        onStreakChange?.(habitId, streak);
      }
      const progress = notifyProgress(entry);
      return { entry, progress, streak };
    }, "setHabitValue");
    const addExtraHabit = /* @__PURE__ */ __name((habitId) => {
      const entry = readEntry(activeRecord);
      if (entry.extraHabits.includes(habitId)) return { entry, changed: false };
      entry.extraHabits = [...entry.extraHabits, habitId];
      writeEntry(activeRecord, entry);
      syncHistory(entry);
      const progress = notifyProgress(entry);
      onRerender?.();
      return { entry, progress, changed: true };
    }, "addExtraHabit");
    const removeExtraHabit = /* @__PURE__ */ __name((habitId) => {
      const entry = readEntry(activeRecord);
      if (!entry.extraHabits.includes(habitId)) return { entry, changed: false };
      entry.extraHabits = entry.extraHabits.filter((id) => id !== habitId);
      writeEntry(activeRecord, entry);
      syncHistory(entry);
      const progress = notifyProgress(entry);
      onRerender?.();
      return { entry, progress, changed: true };
    }, "removeExtraHabit");
    const setPeriodTags = /* @__PURE__ */ __name((periodId, tagIds) => {
      const entry = readEntry(activeRecord);
      entry.activities[periodId] = tagIds;
      writeEntry(activeRecord, entry);
      syncHistory(entry);
      return entry;
    }, "setPeriodTags");
    const setMemory = /* @__PURE__ */ __name((nextMemory) => {
      const entry = readEntry(activeRecord);
      entry.memory = nextMemory;
      writeEntry(activeRecord, entry);
      syncHistory(entry);
      return entry;
    }, "setMemory");
    const selectDate = /* @__PURE__ */ __name(async (nextIso) => {
      if (!nextIso || typeof resolveRecordByIso !== "function") return null;
      const nextRec = await resolveRecordByIso(nextIso);
      if (!nextRec) return null;
      activeRecord = nextRec;
      activeDayIso = nextIso;
      return { recordGuid: nextRec.guid, dayIso: nextIso };
    }, "selectDate");
    const getState = /* @__PURE__ */ __name(() => ({ record: activeRecord, dayIso: activeDayIso }), "getState");
    return {
      getState,
      getEntry,
      setHabitValue,
      addExtraHabit,
      removeExtraHabit,
      setPeriodTags,
      setMemory,
      selectDate
    };
  }
  __name(createTrackerSession, "createTrackerSession");

  // plugins/habit-tracker/src/activities-section.js
  function createActivitiesSection(opts) {
    const {
      recordGuid,
      catalog,
      collapsed,
      onToggleSection,
      onPeriodChange,
      onMemoryChange,
      onAddActivityTag,
      onDropdownClose,
      onOpenManage,
      onOpenReports
    } = opts;
    const activitiesMap = {};
    for (const [k, v] of Object.entries(opts.activities || {})) {
      if (Array.isArray(v)) activitiesMap[k] = [...v];
    }
    const container = document.createElement("div");
    container.className = "tht-container tht-activities-container";
    if (collapsed) container.classList.add("is-collapsed");
    container.dataset.recordGuid = recordGuid;
    const header = document.createElement("div");
    header.className = "tht-header";
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "tht-toggle";
    const caret = document.createElement("span");
    caret.className = "tht-caret";
    caret.setAttribute("aria-hidden", "true");
    const titleSpan = document.createElement("span");
    titleSpan.textContent = "Activities";
    const badge = document.createElement("span");
    badge.className = "tht-badge";
    const refreshBadge = /* @__PURE__ */ __name(() => {
      const { filled, total } = computeActivitiesProgress(catalog, activitiesMap);
      if (total === 0) {
        badge.style.display = "none";
        return;
      }
      badge.style.display = "";
      badge.textContent = `${filled}/${total}`;
      badge.classList.toggle("is-complete", filled === total && total > 0);
    }, "refreshBadge");
    refreshBadge();
    toggleBtn.append(caret, titleSpan, badge);
    toggleBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      container.classList.toggle("is-collapsed");
      onToggleSection();
    });
    const actions = document.createElement("div");
    actions.className = "tht-header-actions";
    if (typeof onOpenReports === "function") {
      const reportsBtn = document.createElement("button");
      reportsBtn.type = "button";
      reportsBtn.className = "tht-icon-btn";
      reportsBtn.title = "Activities & memories report";
      reportsBtn.setAttribute("aria-label", "Activities & memories report");
      reportsBtn.innerHTML = '<i class="ti ti-chart-bar" aria-hidden="true"></i>';
      reportsBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        onOpenReports();
      });
      actions.appendChild(reportsBtn);
    }
    const manageBtn = document.createElement("button");
    manageBtn.type = "button";
    manageBtn.className = "tht-icon-btn";
    manageBtn.title = "Manage periods & activities";
    manageBtn.setAttribute("aria-label", "Manage periods & activities");
    manageBtn.innerHTML = '<i class="ti ti-settings" aria-hidden="true"></i>';
    manageBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      onOpenManage();
    });
    actions.appendChild(manageBtn);
    header.append(toggleBtn, actions);
    const body = document.createElement("div");
    body.className = "tht-body";
    const periods = getVisiblePeriodsForDay(catalog, activitiesMap);
    const allTags = catalog?.activities?.tags || [];
    const getActiveTags = /* @__PURE__ */ __name(() => allTags.filter((t) => t.active !== false), "getActiveTags");
    if (periods.length === 0 && !catalog?.activities?.showMemory) {
      const empty = document.createElement("div");
      empty.className = "tht-empty-hint";
      empty.textContent = "No active periods.";
      body.appendChild(empty);
    } else {
      const rowsWrap = document.createElement("div");
      rowsWrap.className = "tht-group-rows";
      rowsWrap.style.paddingLeft = "6px";
      for (const period of periods) {
        const row = document.createElement("div");
        row.className = "tht-row tht-period-row";
        row.dataset.color = period.color || "blue";
        if (!period.active) row.classList.add("is-archived");
        const label = document.createElement("div");
        label.className = "tht-label";
        const icon = document.createElement("span");
        icon.className = "tht-period-icon";
        icon.dataset.color = period.color || "blue";
        setIconContent(icon, period.icon);
        const name = document.createElement("span");
        name.className = "tht-habit-name";
        name.textContent = period.name;
        name.title = period.name;
        label.append(icon, name);
        if (!period.active) {
          const archived = document.createElement("span");
          archived.className = "tht-archived-tag";
          archived.textContent = "archived";
          label.appendChild(archived);
        }
        const control = document.createElement("div");
        control.className = "tht-control";
        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "tht-select-trigger";
        const displayDescriptor = { type: "multiselect", options: allTags };
        const removeTag = /* @__PURE__ */ __name((tagId) => {
          const cur = Array.isArray(activitiesMap[period.id]) ? activitiesMap[period.id] : [];
          const nextIds = cur.filter((id) => id !== tagId);
          activitiesMap[period.id] = nextIds;
          refreshBadge();
          renderSelectTriggerContent(trigger, { type: "multiselect", options: allTags }, nextIds, removeTag);
          onPeriodChange(period.id, nextIds);
        }, "removeTag");
        renderSelectTriggerContent(trigger, displayDescriptor, activitiesMap[period.id] || [], removeTag);
        trigger.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const dropdownDescriptor = {
            id: period.id,
            type: "multiselect",
            options: getActiveTags()
          };
          openSelectDropdown({
            triggerEl: trigger,
            habit: dropdownDescriptor,
            getValue: /* @__PURE__ */ __name(() => activitiesMap[period.id] || [], "getValue"),
            onChangeValue: /* @__PURE__ */ __name((nextIds) => {
              activitiesMap[period.id] = nextIds;
              refreshBadge();
              renderSelectTriggerContent(trigger, { type: "multiselect", options: allTags }, nextIds, removeTag);
              onPeriodChange(period.id, nextIds);
            }, "onChangeValue"),
            onAddOption: /* @__PURE__ */ __name(async (_id, labelText) => {
              const created = await onAddActivityTag(labelText);
              if (created && !allTags.some((t) => t.id === created.id)) {
                allTags.push(created);
              }
              return created;
            }, "onAddOption"),
            onClose: onDropdownClose
          });
        });
        control.appendChild(trigger);
        row.append(label, control);
        rowsWrap.appendChild(row);
      }
      if (catalog?.activities?.showMemory !== false) {
        const memRow = document.createElement("div");
        memRow.className = "tht-row tht-memory-row";
        const label = document.createElement("div");
        label.className = "tht-label";
        label.innerHTML = '<span class="tht-habit-icon"><i class="ti ti-sparkles" aria-hidden="true"></i></span><span class="tht-habit-name">Memory</span>';
        const control = document.createElement("div");
        control.className = "tht-control";
        const textarea = document.createElement("textarea");
        textarea.className = "tht-text-input tht-memory-textarea";
        textarea.rows = 1;
        textarea.placeholder = "Add a memory\u2026";
        textarea.value = typeof opts.memory === "string" ? opts.memory : "";
        textarea.setAttribute("aria-label", "Memory");
        const autoResize = /* @__PURE__ */ __name(() => {
          textarea.style.height = "auto";
          if (textarea.scrollHeight > 0) {
            textarea.style.height = `${textarea.scrollHeight}px`;
          }
        }, "autoResize");
        let memTimer = null;
        textarea.addEventListener("input", () => {
          autoResize();
          if (memTimer) clearTimeout(memTimer);
          memTimer = setTimeout(() => {
            memTimer = null;
            onMemoryChange(textarea.value);
          }, 250);
        });
        textarea.addEventListener("blur", () => {
          if (memTimer) {
            clearTimeout(memTimer);
            memTimer = null;
          }
          onMemoryChange(textarea.value);
        });
        textarea.addEventListener("keydown", (ev) => {
          ev.stopPropagation();
          if (ev.key === "Escape") textarea.blur();
        });
        control.appendChild(textarea);
        memRow.append(label, control);
        rowsWrap.appendChild(memRow);
        if (typeof requestAnimationFrame === "function") {
          requestAnimationFrame(autoResize);
        }
      }
      body.appendChild(rowsWrap);
    }
    container.append(header, body);
    return container;
  }
  __name(createActivitiesSection, "createActivitiesSection");

  // plugins/habit-tracker/src/day-modal.js
  function openDayTrackerModal(opts) {
    let currentRecordGuid = opts.recordGuid;
    let currentDayIso = opts.dayIso || getLocalIsoDate();
    let switchingDate = false;
    const todayIso = getLocalIsoDate();
    const shell = document.createElement("div");
    shell.className = "tht-day-shell";
    shell.setAttribute("role", "dialog");
    shell.setAttribute("aria-modal", "true");
    shell.setAttribute("aria-label", opts.dayLabel ? `Habit Tracker \u2014 ${opts.dayLabel}` : "Habit Tracker");
    const header = document.createElement("div");
    header.className = "tht-day-head";
    const titleWrap = document.createElement("div");
    titleWrap.className = "tht-day-head-title";
    const formatShortDate = /* @__PURE__ */ __name((iso) => {
      const d = fromIsoDate(iso);
      return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    }, "formatShortDate");
    const renderTitle = /* @__PURE__ */ __name(() => {
      titleWrap.innerHTML = `
			<i class="ti ti-checkbox" aria-hidden="true"></i>
			<span class="tht-day-head-brand">Habit Tracker</span>
			<span class="tht-day-head-date">${escapeHtml(formatShortDate(currentDayIso))}</span>
		`;
    }, "renderTitle");
    renderTitle();
    const dayNav = document.createElement("div");
    dayNav.className = "tht-day-nav";
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "tui-close-btn";
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.textContent = "\u2715";
    header.append(titleWrap, dayNav);
    shell.appendChild(closeBtn);
    let modal = null;
    const close = /* @__PURE__ */ __name(() => modal?.close(), "close");
    const selectDate = /* @__PURE__ */ __name(async (nextIso) => {
      if (!nextIso || nextIso === currentDayIso || switchingDate || modal?.isClosed()) return;
      if (typeof opts.actions?.selectDate !== "function") return;
      switchingDate = true;
      try {
        const nextState = await opts.actions.selectDate(nextIso);
        if (modal?.isClosed() || !nextState) return;
        currentRecordGuid = nextState.recordGuid;
        currentDayIso = nextState.dayIso || nextIso;
        handle.recordGuid = currentRecordGuid;
        renderTitle();
        renderDayNav();
        renderContent();
      } finally {
        switchingDate = false;
      }
    }, "selectDate");
    const renderDayNav = /* @__PURE__ */ __name(() => {
      dayNav.innerHTML = "";
      const nav = createDateNavigator({
        value: currentDayIso,
        label: "Today",
        title: "Jump to Today",
        isCurrent: currentDayIso === todayIso,
        prevTitle: "Previous day",
        nextTitle: "Next day",
        calendarTitle: "Select date",
        onPrev: /* @__PURE__ */ __name(() => selectDate(addDaysIso(currentDayIso, -1)), "onPrev"),
        onToday: /* @__PURE__ */ __name(() => selectDate(todayIso), "onToday"),
        onNext: /* @__PURE__ */ __name(() => selectDate(addDaysIso(currentDayIso, 1)), "onNext"),
        onSelectDate: /* @__PURE__ */ __name((iso) => selectDate(iso), "onSelectDate")
      });
      dayNav.appendChild(nav);
    }, "renderDayNav");
    const body = document.createElement("div");
    body.className = "tht-day-body tui-scroll";
    const footer = document.createElement("div");
    footer.className = "tui-settings-foot tht-day-foot";
    const reportsBtn = createButton({
      label: "Reports",
      icon: "ti-chart-bar",
      title: "Habit Reports",
      variant: "default",
      onClick: /* @__PURE__ */ __name(() => {
        close();
        opts.actions.openReports?.("overview");
      }, "onClick")
    });
    const settingsBtn = createButton({
      label: "Settings",
      icon: "ti-settings",
      title: "Habit Tracker Settings",
      variant: "default",
      onClick: /* @__PURE__ */ __name(() => {
        close();
        opts.actions.openManage?.("active");
      }, "onClick")
    });
    const doneBtn = createButton({
      label: "Done",
      variant: "primary",
      onClick: /* @__PURE__ */ __name(() => close(), "onClick")
    });
    footer.append(reportsBtn, settingsBtn, doneBtn);
    shell.append(header, body, footer);
    const renderContent = /* @__PURE__ */ __name(() => {
      closeActivePopover();
      stopQuitTimers();
      body.innerHTML = "";
      const entry = opts.getEntry();
      const trackerEl = createTrackerSection({
        recordGuid: currentRecordGuid,
        dayIso: currentDayIso,
        sectionTitle: "Habits",
        catalog: opts.catalog,
        values: entry.values,
        extraHabits: entry.extraHabits || [],
        streaks: opts.streaks,
        collapsed: false,
        collapsedGroups: opts.collapsedGroups,
        onToggleSection: /* @__PURE__ */ __name(() => {
        }, "onToggleSection"),
        onToggleGroup: opts.actions.toggleGroup,
        onValueChange: opts.actions.setHabitValue,
        onAddOption: opts.actions.addOption,
        onAddExtraHabit: opts.actions.addExtraHabit,
        onRemoveExtraHabit: opts.actions.removeExtraHabit,
        onDropdownClose: opts.actions.flushCatalog,
        onResetQuit: opts.actions.resetQuit,
        onOpenManage: /* @__PURE__ */ __name(() => {
          close();
          opts.actions.openManage?.("active");
        }, "onOpenManage"),
        onOpenReports: /* @__PURE__ */ __name(() => {
          close();
          opts.actions.openReports?.("overview");
        }, "onOpenReports")
      });
      const activitiesEl = createActivitiesSection({
        recordGuid: currentRecordGuid,
        catalog: opts.catalog,
        activities: entry.activities,
        memory: entry.memory,
        collapsed: false,
        onToggleSection: /* @__PURE__ */ __name(() => {
        }, "onToggleSection"),
        onPeriodChange: opts.actions.setPeriodTags,
        onMemoryChange: opts.actions.setMemory,
        onAddActivityTag: opts.actions.addActivityTag,
        onDropdownClose: opts.actions.flushCatalog,
        onOpenManage: /* @__PURE__ */ __name(() => {
          close();
          opts.actions.openManage?.("activities");
        }, "onOpenManage"),
        onOpenReports: /* @__PURE__ */ __name(() => {
          close();
          opts.actions.openReports?.("activities");
        }, "onOpenReports")
      });
      body.append(trackerEl, activitiesEl);
    }, "renderContent");
    closeBtn.addEventListener("click", close);
    modal = createModalShell({
      shellEl: shell,
      backdropClass: "tht-day-modal",
      replaceGroup: "habit-tracker",
      onClose: /* @__PURE__ */ __name(() => {
        stopQuitTimers();
        opts.actions.onClose?.();
      }, "onClose"),
      ui: opts.ui
    });
    renderDayNav();
    renderContent();
    const handle = {
      backdrop: modal.backdrop,
      recordGuid: currentRecordGuid,
      close,
      rerender: /* @__PURE__ */ __name((nextCatalog) => {
        if (nextCatalog) opts.catalog = nextCatalog;
        if (!modal.isClosed()) {
          renderDayNav();
          renderContent();
        }
      }, "rerender")
    };
    return handle;
  }
  __name(openDayTrackerModal, "openDayTrackerModal");

  // plugins/habit-tracker/src/manage-modal.js
  var RESTORE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.05 11a8 8 0 1 1 .5 4m-.5 5v-5h5"/></svg>';
  function createInlineRenameInput({ getValue, onCommit, placeholder = "" }) {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "tui-input tui-input-inline";
    input.value = getValue();
    if (placeholder) input.placeholder = placeholder;
    const commit = /* @__PURE__ */ __name(() => {
      const trimmed = input.value.trim();
      const current = getValue();
      if (trimmed && trimmed !== current) {
        onCommit(trimmed);
      } else {
        input.value = current;
      }
    }, "commit");
    input.addEventListener("blur", commit);
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        input.blur();
      }
    });
    return input;
  }
  __name(createInlineRenameInput, "createInlineRenameInput");
  var TYPE_META = {
    checkbox: { label: "Checkbox", icon: "ti-check" },
    number: { label: "Number", icon: "ti-hash" },
    select: { label: "Select", icon: "ti-select" },
    multiselect: { label: "Multi-select", icon: "ti-tag" },
    text: { label: "Text", icon: "ti-align-left" },
    quit: { label: "Quit / Limit", icon: "ti-circle-minus" }
  };
  function openManageHabitsModal({
    catalog: initialCatalog,
    initialTab = "active",
    ui = null,
    onChangeCatalog,
    onSaveCatalog,
    onOpenTracker,
    onOpenReports,
    onClose
  }) {
    const notifyChange = onChangeCatalog || onSaveCatalog;
    let catalog = initialCatalog;
    let editingHabitId = null;
    let editingOffId = null;
    let focusEditName = false;
    let pendingDeleteKey = null;
    let draftOffName = "";
    let draftOffStart = getLocalIsoDate();
    let draftOffEnd = getLocalIsoDate();
    let draftOffScope = "all";
    let draftOffHabitIds = [];
    const navItems = [
      {
        id: "active",
        group: "Tracking",
        label: "Habits",
        icon: "ti-checkbox",
        keywords: "habits tracker checkbox number select multiselect text",
        badge: /* @__PURE__ */ __name(() => catalog.habits.filter((h) => h.active).length, "badge")
      },
      {
        id: "activities",
        group: "Tracking",
        label: "Activities",
        icon: "ti-clock",
        keywords: "activities periods day morning afternoon night tags memory",
        badge: /* @__PURE__ */ __name(() => (catalog.activities?.periods || []).filter((p) => p.active).length, "badge")
      },
      {
        id: "timeoff",
        group: "Tracking",
        label: "Time Off",
        icon: "ti-calendar-event",
        keywords: "vacation holiday time off pause break streak",
        badge: /* @__PURE__ */ __name(() => (catalog.offPeriods || []).length, "badge")
      },
      {
        id: "groups",
        group: "Organization",
        label: "Groups",
        icon: "ti-folder",
        keywords: "groups categories goals tasks",
        badge: /* @__PURE__ */ __name(() => catalog.groups.length, "badge")
      },
      {
        id: "archived",
        group: "Organization",
        label: "Archived",
        icon: "ti-archive",
        keywords: "archived deactivated inactive history restore reactivate delete",
        badge: /* @__PURE__ */ __name(() => catalog.habits.filter((h) => !h.active).length, "badge")
      }
    ];
    let handle = null;
    const commitCatalog = /* @__PURE__ */ __name(async (next, rerender = true) => {
      pendingDeleteKey = null;
      catalog = next;
      if (typeof notifyChange === "function") {
        await notifyChange(catalog);
      }
      if (rerender) handle?.rerender();
    }, "commitCatalog");
    const createDeleteButton = /* @__PURE__ */ __name((key, onConfirm, { disabled = false, disabledTitle = "" } = {}) => {
      const isConfirming = !disabled && pendingDeleteKey === key;
      return createIconButton({
        icon: "ti-trash",
        label: isConfirming ? "Confirm?" : "",
        variant: isConfirming ? "danger" : "ghost",
        disabled,
        title: disabled ? disabledTitle || "Cannot delete" : isConfirming ? "Click again to delete permanently" : "Delete permanently",
        onClick: /* @__PURE__ */ __name(() => {
          if (disabled) return;
          if (pendingDeleteKey === key) {
            onConfirm();
          } else {
            pendingDeleteKey = key;
            handle?.rerender();
          }
        }, "onClick")
      });
    }, "createDeleteButton");
    const renderActiveTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Habits",
          "Tracked daily in your Journal. Renaming keeps past entries intact."
        )
      );
      const editing = editingHabitId ? catalog.habits.find((h) => h.id === editingHabitId) : null;
      const form = document.createElement("div");
      form.className = "tui-section-card";
      const row1 = document.createElement("div");
      row1.className = "tui-row-wrap tht-hab-row1";
      const colorIconPicker = createColorIconPicker({
        color: editing?.color || OPTION_COLORS[catalog.habits.length % OPTION_COLORS.length],
        icon: editing ? editing.icon : "ti-circle",
        colors: OPTION_COLORS,
        fallbackIcon: "ti-circle",
        title: "Habit color & icon"
      });
      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.className = "tui-input tht-hab-name-input";
      nameInput.placeholder = editing ? "Habit name" : "New habit name\u2026";
      nameInput.value = editing ? editing.name : "";
      const groupSelect = createSelect({
        value: editing ? editing.groupId : catalog.groups[0]?.id,
        options: catalog.groups.map((g) => ({ value: g.id, label: g.name, icon: g.icon })),
        title: "Group",
        header: "Select group",
        minWidth: 130
      });
      groupSelect.el.classList.add("tht-hab-select");
      const typeSelect = createSelect({
        value: editing ? editing.type : "checkbox",
        options: HABIT_TYPES.map((t) => ({ value: t, label: TYPE_META[t].label, icon: TYPE_META[t].icon })),
        disabled: Boolean(editing),
        title: editing ? "Type cannot be changed after creation." : "Habit type",
        header: "Select type",
        minWidth: 140,
        onChange: /* @__PURE__ */ __name(() => syncTypeFields(), "onChange")
      });
      typeSelect.el.classList.add("tht-hab-select");
      row1.append(colorIconPicker.el, nameInput, groupSelect.el, typeSelect.el);
      const numGoalRow = document.createElement("div");
      numGoalRow.className = "tui-row-wrap tht-hab-meta-row";
      const targetInput = document.createElement("input");
      targetInput.type = "number";
      targetInput.min = "0";
      targetInput.step = "1";
      targetInput.className = "tui-input";
      targetInput.placeholder = "Daily goal (optional)";
      targetInput.value = editing?.target ? String(editing.target) : "";
      const unitInput = document.createElement("input");
      unitInput.type = "text";
      unitInput.className = "tui-input";
      unitInput.placeholder = "Unit (e.g. pages, min)";
      unitInput.value = editing?.unit || "";
      numGoalRow.append(targetInput, unitInput);
      const quitRow = document.createElement("div");
      quitRow.className = "tui-row-wrap tht-hab-meta-row";
      const quitStartPicker = createDateTimePicker({
        value: editing?.quitStartedAt || (/* @__PURE__ */ new Date()).toISOString(),
        title: "Abstinence start date & time"
      });
      const quitGoalInput = document.createElement("input");
      quitGoalInput.type = "number";
      quitGoalInput.min = "0";
      quitGoalInput.step = "1";
      quitGoalInput.className = "tui-input";
      quitGoalInput.placeholder = "Goal days (optional)";
      quitGoalInput.value = editing?.type === "quit" && editing?.target ? String(editing.target) : "";
      quitRow.append(quitStartPicker.el, quitGoalInput);
      const selectedDays = new Set(normalizeDaysOfWeek(editing?.daysOfWeek));
      const daysRow = document.createElement("div");
      daysRow.className = "tht-days-row";
      const daysLbl = document.createElement("span");
      daysLbl.className = "tht-options-label";
      daysLbl.textContent = "Active days:";
      daysRow.appendChild(daysLbl);
      const dayBtnsWrap = document.createElement("div");
      dayBtnsWrap.className = "tht-days-pills";
      const WEEKDAY_ITEMS = [
        { d: 1, label: "M", title: "Monday" },
        { d: 2, label: "T", title: "Tuesday" },
        { d: 3, label: "W", title: "Wednesday" },
        { d: 4, label: "T", title: "Thursday" },
        { d: 5, label: "F", title: "Friday" },
        { d: 6, label: "S", title: "Saturday" },
        { d: 0, label: "S", title: "Sunday" }
      ];
      for (const item of WEEKDAY_ITEMS) {
        const dBtn = document.createElement("button");
        dBtn.type = "button";
        dBtn.className = `tht-day-pill${selectedDays.has(item.d) ? " is-active" : ""}`;
        dBtn.textContent = item.label;
        dBtn.title = item.title;
        dBtn.addEventListener("click", () => {
          if (selectedDays.has(item.d)) {
            if (selectedDays.size <= 1) return;
            selectedDays.delete(item.d);
          } else {
            selectedDays.add(item.d);
          }
          dBtn.classList.toggle("is-active", selectedDays.has(item.d));
        });
        dayBtnsWrap.appendChild(dBtn);
      }
      daysRow.appendChild(dayBtnsWrap);
      const draftOptions = editing && Array.isArray(editing.options) ? editing.options.map((o) => ({ id: o.id, label: o.label, color: o.color, icon: o.icon || "" })) : [];
      const draftPreferred = new Set(
        editing && Array.isArray(editing.preferredOptionIds) ? editing.preferredOptionIds : []
      );
      const optionsEditor = document.createElement("div");
      optionsEditor.className = "tht-options-editor";
      const optionsLabel = document.createElement("div");
      optionsLabel.className = "tht-options-label";
      optionsLabel.textContent = "Options";
      const optionRowsWrap = document.createElement("div");
      optionRowsWrap.className = "tht-options-editor";
      const renderOptionRows = /* @__PURE__ */ __name(() => {
        optionRowsWrap.innerHTML = "";
        const optRowEls = [];
        for (let idx = 0; idx < draftOptions.length; idx++) {
          const opt = draftOptions[idx];
          const optRow = document.createElement("div");
          optRow.className = "tui-native-row";
          const grip = createDragHandle("Drag to reorder choice");
          const ciPicker = createColorIconPicker({
            color: opt.color,
            icon: opt.icon || "ti-circle",
            colors: OPTION_COLORS,
            fallbackIcon: "ti-circle",
            title: "Choice color & icon",
            onChange: /* @__PURE__ */ __name(({ color: nextColor, icon: nextIcon }) => {
              opt.color = nextColor;
              opt.icon = nextIcon === "ti-circle" ? "" : nextIcon;
            }, "onChange")
          });
          const lblIn = document.createElement("input");
          lblIn.type = "text";
          lblIn.className = "tui-input tui-input-inline";
          lblIn.value = opt.label;
          lblIn.placeholder = "Choice name";
          lblIn.addEventListener("input", () => {
            opt.label = lblIn.value;
          });
          const isPref = draftPreferred.has(opt.id);
          const prefBtn = createIconButton({
            icon: "ti-star",
            variant: "ghost",
            title: isPref ? "Preferred choice (counts toward completion & streaks)" : "Mark as preferred choice",
            onClick: /* @__PURE__ */ __name(() => {
              if (draftPreferred.has(opt.id)) draftPreferred.delete(opt.id);
              else draftPreferred.add(opt.id);
              renderOptionRows();
            }, "onClick")
          });
          prefBtn.classList.add("tht-opt-pref-btn");
          if (isPref) prefBtn.classList.add("is-preferred");
          prefBtn.setAttribute("aria-pressed", String(isPref));
          prefBtn.setAttribute("aria-label", isPref ? "Preferred choice" : "Mark as preferred choice");
          const acts = document.createElement("div");
          acts.className = "tui-native-row-actions";
          acts.append(
            prefBtn,
            createIconButton({
              icon: "ti-circle-minus",
              variant: "ghost",
              title: "Remove choice",
              onClick: /* @__PURE__ */ __name(() => {
                draftPreferred.delete(opt.id);
                draftOptions.splice(idx, 1);
                renderOptionRows();
              }, "onClick")
            })
          );
          optRow.append(grip, ciPicker.el, lblIn, acts);
          optionRowsWrap.appendChild(optRow);
          optRowEls.push(optRow);
        }
        makeSortableList(optionRowsWrap, {
          items: optRowEls,
          onReorder: /* @__PURE__ */ __name((from, to) => {
            const [moved] = draftOptions.splice(from, 1);
            draftOptions.splice(to, 0, moved);
            renderOptionRows();
          }, "onReorder")
        });
      }, "renderOptionRows");
      const addOptRow = document.createElement("div");
      addOptRow.className = "tui-add-inline-row";
      const dashedSpacer = document.createElement("span");
      dashedSpacer.className = "tui-drag-handle";
      dashedSpacer.style.visibility = "hidden";
      const dashedBox = document.createElement("span");
      dashedBox.className = "tui-dashed-swatch";
      const newOptInput = document.createElement("input");
      newOptInput.type = "text";
      newOptInput.className = "tui-input tui-input-inline";
      newOptInput.placeholder = "Add a choice\u2026";
      const enterHint = document.createElement("span");
      enterHint.className = "tui-enter-hint";
      enterHint.textContent = "\u21B5";
      const pushDraftOption = /* @__PURE__ */ __name(() => {
        const lbl = newOptInput.value.trim();
        if (!lbl) return;
        const id = generateUniqueId(lbl, draftOptions.map((o) => o.id), "opt");
        const color = OPTION_COLORS[draftOptions.length % OPTION_COLORS.length];
        draftOptions.push({ id, label: lbl, color, icon: "" });
        newOptInput.value = "";
        renderOptionRows();
        newOptInput.focus();
      }, "pushDraftOption");
      newOptInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          ev.stopPropagation();
          pushDraftOption();
        }
      });
      const prefHint = document.createElement("div");
      prefHint.className = "tht-options-hint";
      prefHint.textContent = "Starred choices count toward completion & streaks (if none are starred, any choice counts).";
      addOptRow.append(dashedSpacer, dashedBox, newOptInput, enterHint);
      optionsEditor.append(optionsLabel, optionRowsWrap, addOptRow, prefHint);
      renderOptionRows();
      const syncTypeFields = /* @__PURE__ */ __name(() => {
        const curType = editing ? editing.type : typeSelect.getValue();
        const needsOpts = curType === "select" || curType === "multiselect";
        optionsEditor.style.display = needsOpts ? "" : "none";
        numGoalRow.style.display = curType === "number" ? "" : "none";
        quitRow.style.display = curType === "quit" ? "" : "none";
        daysRow.style.display = curType === "quit" ? "none" : "";
      }, "syncTypeFields");
      syncTypeFields();
      const submitHabit = /* @__PURE__ */ __name(() => {
        const cleanName = nameInput.value.trim();
        if (!cleanName) {
          nameInput.focus();
          return;
        }
        if (newOptInput.value.trim()) pushDraftOption();
        const cleanOpts = draftOptions.map((o) => ({ id: o.id, label: String(o.label || "").trim(), color: o.color, icon: o.icon || "" })).filter((o) => o.label.length > 0);
        const resolvedType = editing ? editing.type : typeSelect.getValue();
        const payload = {
          name: cleanName,
          icon: colorIconPicker.getIcon() || "ti-circle",
          color: colorIconPicker.getColor(),
          groupId: groupSelect.getValue(),
          type: resolvedType,
          daysOfWeek: [...selectedDays],
          options: cleanOpts,
          preferredOptionIds: [...draftPreferred]
        };
        if (resolvedType === "number") {
          const parsedTarget = Number(targetInput.value);
          payload.target = Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : 0;
          payload.unit = unitInput.value.trim();
        } else if (resolvedType === "quit") {
          const parsedDate = new Date(quitStartPicker.getValue());
          payload.quitStartedAt = !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : (/* @__PURE__ */ new Date()).toISOString();
          const parsedGoalDays = Number(quitGoalInput.value);
          payload.target = Number.isFinite(parsedGoalDays) && parsedGoalDays > 0 ? parsedGoalDays : 0;
        }
        if (editing) {
          editingHabitId = null;
          commitCatalog(updateHabit(catalog, editing.id, payload));
        } else {
          commitCatalog(addHabit(catalog, payload));
        }
      }, "submitHabit");
      const saveBtn = createIconButton({
        icon: editing ? "ti-check" : "ti-plus",
        label: editing ? "Save" : "Add Habit",
        variant: "primary",
        title: editing ? "Save changes" : "Add habit",
        onClick: submitHabit
      });
      nameInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submitHabit();
        }
      });
      const formFoot = document.createElement("div");
      formFoot.className = "tht-hab-form-foot";
      const formActions = document.createElement("div");
      formActions.className = "tht-hab-form-actions";
      if (editing) {
        formActions.appendChild(
          createButton({
            label: "Cancel",
            variant: "ghost",
            onClick: /* @__PURE__ */ __name(() => {
              editingHabitId = null;
              handle?.rerender();
            }, "onClick")
          })
        );
      }
      formActions.appendChild(saveBtn);
      formFoot.append(daysRow, formActions);
      form.append(row1, numGoalRow, quitRow, optionsEditor, formFoot);
      pane.appendChild(form);
      if (focusEditName && editing) {
        focusEditName = false;
        pane.scrollTop = 0;
        requestAnimationFrame(() => {
          nameInput.focus();
          nameInput.select();
        });
      }
      const list = document.createElement("div");
      list.className = "tui-list";
      for (const group of catalog.groups) {
        const groupHabits = catalog.habits.filter((h) => h.active && h.groupId === group.id).sort((a, b) => a.order - b.order);
        if (groupHabits.length === 0) continue;
        const gTitle = document.createElement("div");
        gTitle.className = "tui-field-label";
        gTitle.style.marginTop = "8px";
        gTitle.style.marginBottom = "2px";
        gTitle.style.display = "flex";
        gTitle.style.alignItems = "center";
        gTitle.style.gap = "6px";
        gTitle.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(group.icon)}</span><span>${escapeHtml(group.name)}</span>`;
        list.appendChild(gTitle);
        const gList = document.createElement("div");
        gList.className = "tui-native-list";
        const itemEls = [];
        for (let i = 0; i < groupHabits.length; i++) {
          const h = groupHabits[i];
          const item = document.createElement("div");
          item.className = "tui-native-row";
          const grip = createDragHandle("Drag to reorder habit");
          const rowCi = createColorIconPicker({
            color: h.color || "blue",
            icon: h.icon,
            colors: OPTION_COLORS,
            fallbackIcon: "ti-circle",
            title: "Change color & icon",
            onChange: /* @__PURE__ */ __name(({ color: nextColor, icon: nextIcon }) => {
              h.color = nextColor;
              h.icon = nextIcon;
              commitCatalog(updateHabit(catalog, h.id, { color: nextColor, icon: nextIcon }), false);
            }, "onChange")
          });
          const rowNameIn = createInlineRenameInput({
            getValue: /* @__PURE__ */ __name(() => h.name, "getValue"),
            onCommit: /* @__PURE__ */ __name((trimmed) => {
              h.name = trimmed;
              commitCatalog(updateHabit(catalog, h.id, { name: trimmed }), false);
            }, "onCommit")
          });
          const rowTail = document.createElement("div");
          rowTail.className = "tht-habit-row-tail";
          const metaWrap = document.createElement("div");
          metaWrap.className = "tht-habit-row-meta";
          const typeLbl = TYPE_META[h.type]?.label || h.type;
          const schedLbl = h.type === "quit" ? "Continuous" : formatScheduleLabel(h.daysOfWeek);
          const goalLbl = h.type === "number" && h.target > 0 ? `${h.target}${h.unit ? ` ${h.unit}` : ""}/day` : "";
          metaWrap.innerHTML = `
					<span class="tht-type-chip">${escapeHtml(typeLbl)}</span>
					<span class="tht-type-chip tht-sched-chip">${escapeHtml(schedLbl)}</span>
					${goalLbl ? `<span class="tht-type-chip">${escapeHtml(goalLbl)}</span>` : ""}
				`;
          const acts = document.createElement("div");
          acts.className = "tui-native-row-actions tht-habit-row-actions";
          acts.append(
            createIconButton({
              icon: "ti-pencil",
              variant: "ghost",
              title: "Edit habit details",
              onClick: /* @__PURE__ */ __name(() => {
                editingHabitId = h.id;
                focusEditName = true;
                handle?.rerender();
              }, "onClick")
            }),
            createIconButton({
              icon: "ti-archive",
              variant: "ghost",
              title: "Archive habit (preserves history)",
              onClick: /* @__PURE__ */ __name(() => {
                if (editingHabitId === h.id) editingHabitId = null;
                commitCatalog(setHabitActive(catalog, h.id, false));
              }, "onClick")
            })
          );
          rowTail.append(metaWrap, acts);
          item.append(grip, rowCi.el, rowNameIn, rowTail);
          gList.appendChild(item);
          itemEls.push(item);
        }
        makeSortableList(gList, {
          items: itemEls,
          onReorder: /* @__PURE__ */ __name((from, to) => commitCatalog(moveHabitInGroup(catalog, group.id, from, to)), "onReorder")
        });
        list.appendChild(gList);
      }
      pane.appendChild(list);
    }, "renderActiveTab");
    const renderActivitiesTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Activities",
          "Time-of-day periods and shared activity tags."
        )
      );
      pane.appendChild(
        createToggleRow({
          title: "Daily memory",
          description: "Show a Memory note at the bottom of Activities.",
          checked: catalog.activities?.showMemory !== false,
          onChange: /* @__PURE__ */ __name((v) => commitCatalog(setActivitiesShowMemory(catalog, v), false), "onChange")
        })
      );
      const periods = catalog.activities?.periods || [];
      const tags = catalog.activities?.tags || [];
      const pHeading = document.createElement("div");
      pHeading.className = "tui-field-label";
      pHeading.textContent = "Periods of the day";
      pane.appendChild(pHeading);
      const pForm = document.createElement("div");
      pForm.className = "tui-section-card";
      const pRow = document.createElement("div");
      pRow.className = "tui-row";
      const pColorIconPicker = createColorIconPicker({
        color: OPTION_COLORS[periods.length % OPTION_COLORS.length],
        icon: "ti-clock",
        colors: OPTION_COLORS,
        fallbackIcon: "ti-clock",
        title: "Period color & icon"
      });
      const pName = document.createElement("input");
      pName.type = "text";
      pName.className = "tui-input";
      pName.placeholder = "New period\u2026";
      const submitPeriod = /* @__PURE__ */ __name(() => {
        const clean = pName.value.trim();
        if (!clean) {
          pName.focus();
          return;
        }
        commitCatalog(addActivityPeriod(catalog, {
          name: clean,
          icon: pColorIconPicker.getIcon() || "ti-clock",
          color: pColorIconPicker.getColor()
        }));
      }, "submitPeriod");
      pName.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submitPeriod();
        }
      });
      pRow.append(
        pColorIconPicker.el,
        pName,
        createIconButton({ icon: "ti-plus", variant: "primary", title: "Add period", onClick: submitPeriod })
      );
      pForm.appendChild(pRow);
      pane.appendChild(pForm);
      const pList = document.createElement("div");
      pList.className = "tui-native-list";
      pList.style.marginBottom = "20px";
      const activePeriods = periods.filter((p) => p.active).sort((a, b) => a.order - b.order);
      const archivedPeriods = periods.filter((p) => !p.active);
      const activePeriodEls = [];
      for (let i = 0; i < activePeriods.length; i++) {
        const p = activePeriods[i];
        const item = document.createElement("div");
        item.className = "tui-native-row";
        const grip = createDragHandle("Drag to reorder period");
        const icPicker = createColorIconPicker({
          color: p.color,
          icon: p.icon,
          colors: OPTION_COLORS,
          fallbackIcon: "ti-clock",
          title: "Change period color & icon",
          onChange: /* @__PURE__ */ __name(({ color: nextColor, icon: nextIcon }) => {
            p.color = nextColor;
            p.icon = nextIcon;
            commitCatalog(updateActivityPeriod(catalog, p.id, { color: nextColor, icon: nextIcon }), false);
          }, "onChange")
        });
        const nm = createInlineRenameInput({
          getValue: /* @__PURE__ */ __name(() => p.name, "getValue"),
          onCommit: /* @__PURE__ */ __name((trimmed) => {
            p.name = trimmed;
            commitCatalog(updateActivityPeriod(catalog, p.id, { name: trimmed }), false);
          }, "onCommit")
        });
        const acts = document.createElement("div");
        acts.className = "tui-native-row-actions";
        acts.append(
          createIconButton({ icon: "ti-archive", variant: "ghost", title: "Archive period", onClick: /* @__PURE__ */ __name(() => commitCatalog(setActivityPeriodActive(catalog, p.id, false)), "onClick") })
        );
        item.append(grip, icPicker.el, nm, acts);
        pList.appendChild(item);
        activePeriodEls.push(item);
      }
      makeSortableList(pList, {
        items: activePeriodEls,
        onReorder: /* @__PURE__ */ __name((from, to) => commitCatalog(moveActivityPeriod(catalog, from, to)), "onReorder")
      });
      for (const p of archivedPeriods) {
        const item = document.createElement("div");
        item.className = "tui-list-item";
        const main = document.createElement("div");
        main.className = "tht-list-item-main";
        main.innerHTML = `<span class="tht-period-icon" data-color="${escapeHtml(p.color || "blue")}">${renderIconHtml(p.icon)}</span><span class="tht-list-item-name">${escapeHtml(p.name)}</span><span class="tht-type-chip">archived</span>`;
        const acts = document.createElement("div");
        acts.className = "tht-list-actions";
        acts.append(
          createIconButton({ iconHtml: RESTORE_SVG, variant: "ghost", title: "Reactivate period", onClick: /* @__PURE__ */ __name(() => commitCatalog(setActivityPeriodActive(catalog, p.id, true)), "onClick") }),
          createDeleteButton(`period:${p.id}`, () => commitCatalog(deleteActivityPeriod(catalog, p.id)))
        );
        item.append(main, acts);
        pList.appendChild(item);
      }
      pane.appendChild(pList);
      const tHeading = document.createElement("div");
      tHeading.className = "tui-field-label";
      tHeading.textContent = "Shared Activity Tags";
      pane.appendChild(tHeading);
      const tForm = document.createElement("div");
      tForm.className = "tui-section-card";
      const tRow = document.createElement("div");
      tRow.className = "tui-row";
      const tColorPicker = createColorIconPicker({
        color: OPTION_COLORS[tags.length % OPTION_COLORS.length],
        icon: "ti-tag",
        colors: OPTION_COLORS,
        fallbackIcon: "ti-tag",
        title: "Tag color & icon"
      });
      const tLabel = document.createElement("input");
      tLabel.type = "text";
      tLabel.className = "tui-input";
      tLabel.placeholder = "New tag\u2026";
      const submitTag = /* @__PURE__ */ __name(() => {
        const clean = tLabel.value.trim();
        if (!clean) {
          tLabel.focus();
          return;
        }
        const { catalog: next, tag } = addActivityTag(catalog, clean, tColorPicker.getColor());
        const nextWithIcon = tag ? updateActivityTag(next, tag.id, { icon: tColorPicker.getIcon() }) : next;
        commitCatalog(nextWithIcon);
      }, "submitTag");
      tLabel.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submitTag();
        }
      });
      tRow.append(
        tColorPicker.el,
        tLabel,
        createIconButton({ icon: "ti-plus", variant: "primary", title: "Add tag", onClick: submitTag })
      );
      tForm.appendChild(tRow);
      pane.appendChild(tForm);
      const tagSearch = document.createElement("input");
      tagSearch.type = "search";
      tagSearch.className = "tui-input";
      tagSearch.placeholder = "Search activities\u2026";
      tagSearch.setAttribute("aria-label", "Search activities");
      tagSearch.style.margin = "0 0 8px";
      pane.appendChild(tagSearch);
      const tList = document.createElement("div");
      tList.className = "tui-native-list";
      const tagItems = [];
      const sortedTags = [...tags].sort((a, b) => a.label.localeCompare(b.label, void 0, {
        sensitivity: "base",
        numeric: true
      }));
      for (const tag of sortedTags) {
        const item = document.createElement("div");
        item.className = "tui-native-row";
        const colPicker = createColorIconPicker({
          color: tag.color,
          icon: tag.icon || "ti-tag",
          colors: OPTION_COLORS,
          fallbackIcon: "ti-tag",
          title: "Change tag color & icon",
          onChange: /* @__PURE__ */ __name(({ color: nextColor, icon: nextIcon }) => {
            tag.color = nextColor;
            tag.icon = nextIcon;
            commitCatalog(updateActivityTag(catalog, tag.id, { color: nextColor, icon: nextIcon }), false);
          }, "onChange")
        });
        const lblIn = createInlineRenameInput({
          getValue: /* @__PURE__ */ __name(() => tag.label, "getValue"),
          onCommit: /* @__PURE__ */ __name((trimmed) => {
            tag.label = trimmed;
            commitCatalog(updateActivityTag(catalog, tag.id, { label: trimmed }));
          }, "onCommit")
        });
        const acts = document.createElement("div");
        acts.className = "tui-native-row-actions";
        const isArchived = tag.active === false;
        acts.append(
          createIconButton({
            icon: isArchived ? "" : "ti-archive",
            iconHtml: isArchived ? RESTORE_SVG : "",
            variant: "ghost",
            title: isArchived ? "Reactivate tag" : "Archive tag",
            onClick: /* @__PURE__ */ __name(() => commitCatalog(updateActivityTag(catalog, tag.id, { active: isArchived })), "onClick")
          })
        );
        if (isArchived) {
          acts.appendChild(
            createDeleteButton(`tag:${tag.id}`, () => commitCatalog(deleteActivityTag(catalog, tag.id)))
          );
        }
        item.append(colPicker.el, lblIn, acts);
        tList.appendChild(item);
        tagItems.push({ tag, item });
      }
      const normalizeSearch = /* @__PURE__ */ __name((value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase(), "normalizeSearch");
      tagSearch.addEventListener("input", () => {
        const query = normalizeSearch(tagSearch.value.trim());
        for (const { tag, item } of tagItems) {
          item.style.display = normalizeSearch(tag.label).includes(query) ? "" : "none";
        }
      });
      pane.appendChild(tList);
    }, "renderActivitiesTab");
    const renderGroupsTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Groups",
          "Collapsible groups in Tracker. Deleting a group moves its habits to the first group."
        )
      );
      const form = document.createElement("div");
      form.className = "tui-section-card";
      const row = document.createElement("div");
      row.className = "tui-row";
      const iconPicker = createColorIconPicker({
        icon: "ti-folder",
        showColor: false,
        fallbackIcon: "ti-folder",
        title: "Group icon"
      });
      const nameIn = document.createElement("input");
      nameIn.type = "text";
      nameIn.className = "tui-input";
      nameIn.placeholder = "New group name\u2026";
      const submitGroup = /* @__PURE__ */ __name(() => {
        const name = nameIn.value.trim();
        if (!name) {
          nameIn.focus();
          return;
        }
        commitCatalog(addGroup(catalog, { name, icon: iconPicker.getIcon() || "ti-folder" }));
      }, "submitGroup");
      nameIn.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submitGroup();
        }
      });
      row.append(
        iconPicker.el,
        nameIn,
        createIconButton({ icon: "ti-plus", variant: "primary", title: "Add group", onClick: submitGroup })
      );
      form.appendChild(row);
      pane.appendChild(form);
      const list = document.createElement("div");
      list.className = "tui-native-list";
      const groupEls = [];
      for (let i = 0; i < catalog.groups.length; i++) {
        const g = catalog.groups[i];
        const item = document.createElement("div");
        item.className = "tui-native-row";
        const grip = createDragHandle("Drag to reorder group");
        const gIconPicker = createColorIconPicker({
          icon: g.icon,
          showColor: false,
          fallbackIcon: "ti-folder",
          title: "Change group icon",
          onChange: /* @__PURE__ */ __name(({ icon: nextIcon }) => commitCatalog(updateGroup(catalog, g.id, { icon: nextIcon }), false), "onChange")
        });
        const gName = createInlineRenameInput({
          getValue: /* @__PURE__ */ __name(() => g.name, "getValue"),
          onCommit: /* @__PURE__ */ __name((trimmed) => {
            g.name = trimmed;
            commitCatalog(updateGroup(catalog, g.id, { name: trimmed }), false);
          }, "onCommit")
        });
        const acts = document.createElement("div");
        acts.className = "tui-native-row-actions";
        acts.append(
          createDeleteButton(
            `group:${g.id}`,
            () => commitCatalog(deleteGroup(catalog, g.id)),
            { disabled: catalog.groups.length <= 1, disabledTitle: "At least one group is required" }
          )
        );
        item.append(grip, gIconPicker.el, gName, acts);
        list.appendChild(item);
        groupEls.push(item);
      }
      makeSortableList(list, {
        items: groupEls,
        onReorder: /* @__PURE__ */ __name((from, to) => commitCatalog(moveGroup(catalog, from, to)), "onReorder")
      });
      pane.appendChild(list);
    }, "renderGroupsTab");
    const renderArchivedTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Archived Habits",
          "Hidden on new days; past entries remain visible."
        )
      );
      const archived = catalog.habits.filter((h) => !h.active);
      if (archived.length === 0) {
        pane.appendChild(createEmptyHint("No archived habits yet."));
        return;
      }
      const list = document.createElement("div");
      list.className = "tui-list";
      for (const h of archived) {
        const item = document.createElement("div");
        item.className = "tui-list-item";
        const group = catalog.groups.find((g) => g.id === h.groupId);
        const meta = [TYPE_META[h.type]?.label || h.type, group?.name, h.archivedAt ? `archived ${h.archivedAt}` : null].filter(Boolean).join(" \xB7 ");
        const main = document.createElement("div");
        main.className = "tht-list-item-main";
        main.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(h.icon)}</span><span class="tht-list-item-name">${escapeHtml(h.name)}</span><span class="tht-type-chip">${escapeHtml(meta)}</span>`;
        const acts = document.createElement("div");
        acts.className = "tht-list-actions";
        acts.append(
          createIconButton({ iconHtml: RESTORE_SVG, variant: "ghost", title: "Reactivate habit", onClick: /* @__PURE__ */ __name(() => commitCatalog(setHabitActive(catalog, h.id, true)), "onClick") }),
          createDeleteButton(`habit:${h.id}`, () => commitCatalog(deleteHabit(catalog, h.id)))
        );
        item.append(main, acts);
        list.appendChild(item);
      }
      pane.appendChild(list);
    }, "renderArchivedTab");
    const renderHabitScopePicker = /* @__PURE__ */ __name((selectedIds, onChange) => {
      const wrap = document.createElement("div");
      wrap.className = "tht-off-habits-wrap";
      const activeHabits = catalog.habits.filter((h) => h.active).sort((a, b) => a.order - b.order);
      if (activeHabits.length === 0) {
        wrap.appendChild(createEmptyHint("No active habits available."));
        return wrap;
      }
      for (const h of activeHabits) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "tht-off-habit-chip";
        chip.dataset.color = h.color || "blue";
        const active = selectedIds.includes(h.id);
        if (active) chip.classList.add("is-selected");
        chip.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(h.icon)}</span><span>${escapeHtml(h.name)}</span>`;
        chip.addEventListener("click", (ev) => {
          ev.preventDefault();
          const next = selectedIds.includes(h.id) ? selectedIds.filter((id) => id !== h.id) : [...selectedIds, h.id];
          onChange(next);
        });
        wrap.appendChild(chip);
      }
      return wrap;
    }, "renderHabitScopePicker");
    const renderTimeOffTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Time Off & Holidays",
          "Scheduled habits pause during these dates without breaking streaks."
        )
      );
      const form = document.createElement("div");
      form.className = "tui-section-card";
      const row1 = document.createElement("div");
      row1.className = "tht-off-row";
      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.className = "tui-input";
      nameInput.placeholder = "Vacation or holiday name\u2026";
      nameInput.value = draftOffName;
      nameInput.addEventListener("input", () => {
        draftOffName = nameInput.value;
      });
      const scopeSel = createSelect({
        value: draftOffScope,
        options: [
          { value: "all", label: "All habits" },
          { value: "selected", label: "Selected habits" }
        ],
        onChange: /* @__PURE__ */ __name((val) => {
          draftOffScope = val;
          handle?.rerender();
        }, "onChange")
      });
      row1.append(nameInput, scopeSel.el);
      const row2 = document.createElement("div");
      row2.className = "tht-off-row";
      const startPicker = createDateTimePicker({
        value: draftOffStart,
        includeTime: false,
        title: "Start date",
        onChange: /* @__PURE__ */ __name((iso) => {
          if (iso) draftOffStart = iso.slice(0, 10);
        }, "onChange")
      });
      const sep = document.createElement("span");
      sep.className = "tht-off-sep";
      sep.textContent = "\u2192";
      const endPicker = createDateTimePicker({
        value: draftOffEnd,
        includeTime: false,
        title: "End date",
        onChange: /* @__PURE__ */ __name((iso) => {
          if (iso) draftOffEnd = iso.slice(0, 10);
        }, "onChange")
      });
      const addBtn = createButton({
        label: "Add Period",
        icon: "ti-plus",
        variant: "primary",
        onClick: /* @__PURE__ */ __name(() => {
          const startDate = draftOffStart || getLocalIsoDate();
          const endDate = draftOffEnd || startDate;
          const next = addOffPeriod(catalog, {
            name: draftOffName.trim() || "Time Off",
            startDate,
            endDate,
            scope: draftOffScope,
            habitIds: draftOffScope === "selected" ? draftOffHabitIds : []
          });
          draftOffName = "";
          draftOffHabitIds = [];
          draftOffScope = "all";
          commitCatalog(next);
        }, "onClick")
      });
      row2.append(startPicker.el, sep, endPicker.el, addBtn);
      form.append(row1, row2);
      if (draftOffScope === "selected") {
        form.appendChild(renderHabitScopePicker(draftOffHabitIds, (nextIds) => {
          draftOffHabitIds = nextIds;
          handle?.rerender();
        }));
      }
      pane.appendChild(form);
      const periods = catalog.offPeriods || [];
      if (periods.length === 0) {
        pane.appendChild(createEmptyHint("No vacations or holidays configured."));
        return;
      }
      const list = document.createElement("div");
      list.className = "tui-list";
      for (const p of periods) {
        const wrap = document.createElement("div");
        wrap.className = "tht-off-item-wrap";
        const item = document.createElement("div");
        item.className = "tui-list-item";
        const main = document.createElement("div");
        main.className = "tht-list-item-main";
        const ic = document.createElement("span");
        ic.className = "tht-habit-icon";
        ic.innerHTML = renderIconHtml("ti-calendar-event");
        const nameInp = createInlineRenameInput({
          getValue: /* @__PURE__ */ __name(() => p.name, "getValue"),
          onCommit: /* @__PURE__ */ __name((nextName) => commitCatalog(updateOffPeriod(catalog, p.id, { name: nextName })), "onCommit")
        });
        const dateText = p.startDate === p.endDate ? p.startDate : `${p.startDate} \u2192 ${p.endDate}`;
        const scopeText = p.scope === "selected" ? `${(p.habitIds || []).length} habit${(p.habitIds || []).length === 1 ? "" : "s"}` : "All habits";
        const meta = document.createElement("span");
        meta.className = "tht-type-chip";
        meta.textContent = `${dateText} \xB7 ${scopeText}`;
        main.append(ic, nameInp, meta);
        const acts = document.createElement("div");
        acts.className = "tht-list-actions";
        const isEditing = editingOffId === p.id;
        acts.append(
          createIconButton({
            icon: isEditing ? "ti-check" : "ti-pencil",
            variant: "ghost",
            title: isEditing ? "Finish editing" : "Edit period",
            onClick: /* @__PURE__ */ __name(() => {
              editingOffId = isEditing ? null : p.id;
              handle?.rerender();
            }, "onClick")
          }),
          createDeleteButton(`off:${p.id}`, () => {
            if (editingOffId === p.id) editingOffId = null;
            commitCatalog(deleteOffPeriod(catalog, p.id));
          })
        );
        item.append(main, acts);
        wrap.appendChild(item);
        if (isEditing) {
          const editBox = document.createElement("div");
          editBox.className = "tht-off-edit";
          const eRow = document.createElement("div");
          eRow.className = "tht-off-row";
          const eStart = createDateTimePicker({
            value: p.startDate,
            includeTime: false,
            title: "Start date",
            onChange: /* @__PURE__ */ __name((iso) => {
              if (iso) commitCatalog(updateOffPeriod(catalog, p.id, { startDate: iso.slice(0, 10) }));
            }, "onChange")
          });
          const eSep = document.createElement("span");
          eSep.className = "tht-off-sep";
          eSep.textContent = "\u2192";
          const eEnd = createDateTimePicker({
            value: p.endDate,
            includeTime: false,
            title: "End date",
            onChange: /* @__PURE__ */ __name((iso) => {
              if (iso) commitCatalog(updateOffPeriod(catalog, p.id, { endDate: iso.slice(0, 10) }));
            }, "onChange")
          });
          const eScope = createSelect({
            value: p.scope || "all",
            options: [
              { value: "all", label: "All habits" },
              { value: "selected", label: "Selected habits" }
            ],
            onChange: /* @__PURE__ */ __name((val) => commitCatalog(updateOffPeriod(catalog, p.id, { scope: val })), "onChange")
          });
          eRow.append(eStart.el, eSep, eEnd.el, eScope.el);
          editBox.appendChild(eRow);
          if (p.scope === "selected") {
            editBox.appendChild(renderHabitScopePicker(p.habitIds || [], (nextIds) => {
              commitCatalog(updateOffPeriod(catalog, p.id, { habitIds: nextIds }));
            }));
          }
          wrap.appendChild(editBox);
        }
        list.appendChild(wrap);
      }
      pane.appendChild(list);
    }, "renderTimeOffTab");
    const footerActions = [];
    if (typeof onOpenTracker === "function") {
      footerActions.push({
        label: "Tracker",
        icon: "ti-checkbox",
        variant: "default",
        onClick: /* @__PURE__ */ __name(({ close }) => {
          close();
          onOpenTracker();
        }, "onClick")
      });
    }
    if (typeof onOpenReports === "function") {
      footerActions.push({
        label: "Reports",
        icon: "ti-chart-bar",
        variant: "default",
        onClick: /* @__PURE__ */ __name(({ close }) => {
          close();
          onOpenReports();
        }, "onClick")
      });
    }
    footerActions.push({
      label: "Done",
      variant: "primary",
      onClick: /* @__PURE__ */ __name(({ close }) => close(), "onClick")
    });
    handle = openSettingsModal({
      title: "Habit Tracker",
      iconClass: "ti-checkbox",
      replaceGroup: "habit-tracker",
      navItems,
      initialTab,
      searchPlaceholder: "Search...",
      footerNote: "Saved on close.",
      footerActions,
      ui,
      onBeforeEscape: /* @__PURE__ */ __name(() => {
        if (editingHabitId) {
          editingHabitId = null;
          handle?.rerender();
          return true;
        }
        if (editingOffId) {
          editingOffId = null;
          handle?.rerender();
          return true;
        }
        return false;
      }, "onBeforeEscape"),
      onClose: /* @__PURE__ */ __name(() => {
        if (typeof onClose === "function") onClose(catalog);
      }, "onClose"),
      renderPage: /* @__PURE__ */ __name((tabId, pane) => {
        if (tabId === "active") renderActiveTab(pane);
        else if (tabId === "activities") renderActivitiesTab(pane);
        else if (tabId === "timeoff") renderTimeOffTab(pane);
        else if (tabId === "groups") renderGroupsTab(pane);
        else renderArchivedTab(pane);
      }, "renderPage")
    });
  }
  __name(openManageHabitsModal, "openManageHabitsModal");

  // plugins/habit-tracker/src/reports-modal.js
  function openReportsModal({
    catalog,
    entriesByDate = {},
    recordsByDate = {},
    initialTab = "overview",
    ui = null,
    onOpenRecord = null,
    onOpenTracker = null,
    onOpenSettings = null
  }) {
    const todayIso = getLocalIsoDate();
    let mode = "month";
    let anchorIso = todayIso;
    let activeTab = initialTab;
    let handle = null;
    const colorByTypeMap = /* @__PURE__ */ new Map();
    const pinnedOptionMap = /* @__PURE__ */ new Map();
    const getPeriod = /* @__PURE__ */ __name(() => buildPeriodDates(activeTab === "matrix" ? "month" : mode, anchorIso), "getPeriod");
    const openDayFromReport = /* @__PURE__ */ __name((iso) => {
      if (!iso) return;
      if (typeof onOpenTracker === "function") {
        handle?.close();
        onOpenTracker(iso);
        return;
      }
      const rec = recordsByDate[iso];
      if (rec && typeof onOpenRecord === "function") {
        handle?.close();
        onOpenRecord(rec);
      }
    }, "openDayFromReport");
    const canOpenDay = /* @__PURE__ */ __name((iso) => typeof onOpenTracker === "function" || Boolean(recordsByDate[iso]) && typeof onOpenRecord === "function", "canOpenDay");
    const navItems = [
      {
        id: "overview",
        group: "Reports",
        label: "Overview",
        icon: "ti-chart-bar",
        keywords: "overview heatmap streaks progress week month year"
      },
      {
        id: "matrix",
        group: "Reports",
        label: "Monthly Matrix",
        icon: "ti-table",
        keywords: "matrix bullet journal bujo calendar grid dots"
      },
      {
        id: "activities",
        group: "Reports",
        label: "Activities & Memories",
        icon: "ti-clock",
        keywords: "activities tags periods memory journal log"
      }
    ];
    const createPeriodToolbar = /* @__PURE__ */ __name(({ allowModeSwitch = true } = {}) => {
      const bar = document.createElement("div");
      bar.className = "tht-rep-toolbar";
      const period = buildPeriodDates(allowModeSwitch ? mode : "month", anchorIso);
      if (allowModeSwitch) {
        const seg = document.createElement("div");
        seg.className = "tht-rep-segmented";
        for (const m of [
          { id: "week", label: "Week" },
          { id: "month", label: "Month" },
          { id: "year", label: "Year" }
        ]) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `tht-rep-seg-btn${mode === m.id ? " is-active" : ""}`;
          btn.textContent = m.label;
          btn.addEventListener("click", () => {
            if (mode !== m.id) {
              mode = m.id;
              handle?.rerender();
            }
          });
          seg.appendChild(btn);
        }
        bar.appendChild(seg);
      }
      const activeMode = allowModeSwitch ? mode : "month";
      const nav = createDateNavigator({
        value: anchorIso,
        label: period.label,
        title: "Jump to Today",
        isCurrent: period.dates.includes(todayIso),
        prevTitle: `Previous ${activeMode}`,
        nextTitle: `Next ${activeMode}`,
        calendarTitle: "Select date",
        onPrev: /* @__PURE__ */ __name(() => {
          anchorIso = shiftPeriodAnchor(activeMode, anchorIso, -1);
          handle?.rerender();
        }, "onPrev"),
        onToday: /* @__PURE__ */ __name(() => {
          anchorIso = todayIso;
          handle?.rerender();
        }, "onToday"),
        onNext: /* @__PURE__ */ __name(() => {
          anchorIso = shiftPeriodAnchor(activeMode, anchorIso, 1);
          handle?.rerender();
        }, "onNext"),
        onSelectDate: /* @__PURE__ */ __name((iso) => {
          anchorIso = iso;
          handle?.rerender();
        }, "onSelectDate")
      });
      nav.classList.add("tht-rep-nav");
      bar.appendChild(nav);
      return { bar, period };
    }, "createPeriodToolbar");
    const renderOverviewTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Habit Overview",
          "Streaks and completion across your Journal."
        )
      );
      const { bar, period } = createPeriodToolbar({ allowModeSwitch: true });
      pane.appendChild(bar);
      const visibleHabits = catalog.habits.filter(
        (h) => h.active || period.dates.some((iso) => hasRecordedValue(h, entriesByDate[iso]?.values?.[h.id]))
      );
      if (visibleHabits.length === 0) {
        pane.appendChild(createEmptyHint("No habits in this period."));
        return;
      }
      const allStats = visibleHabits.map((h) => ({
        habit: h,
        stats: computeHabitStats(h, entriesByDate, period.dates, todayIso, catalog)
      }));
      const activeStats = allStats.filter((s) => s.habit.active);
      const kpiStats = activeStats.length > 0 ? activeStats : allStats;
      const avgRate = Math.round(kpiStats.reduce((sum, s) => sum + s.stats.rate, 0) / kpiStats.length);
      const bestCurrentStreak = kpiStats.reduce((max, s) => Math.max(max, s.stats.currentStreak), 0);
      const totalChecks = kpiStats.reduce((sum, s) => sum + s.stats.completedDays, 0);
      const loggedDays = period.dates.filter((iso) => {
        const e = entriesByDate[iso];
        return e && (Object.keys(e.values || {}).length > 0 || Object.keys(e.activities || {}).length > 0);
      }).length;
      const kpis = document.createElement("div");
      kpis.className = "tht-rep-kpis";
      for (const k of [
        { label: "Completion", value: `${avgRate}%` },
        { label: "Best Active Streak", value: `${bestCurrentStreak}d` },
        { label: "Days Logged", value: String(loggedDays) },
        { label: "Total Completions", value: String(totalChecks) }
      ]) {
        const card = document.createElement("div");
        card.className = "tht-rep-kpi";
        card.innerHTML = `<div class="tht-rep-kpi-val">${escapeHtml(k.value)}</div><div class="tht-rep-kpi-lbl">${escapeHtml(k.label)}</div>`;
        kpis.appendChild(card);
      }
      pane.appendChild(kpis);
      const cardsWrap = document.createElement("div");
      cardsWrap.className = "tht-rep-cards";
      for (const { habit, stats } of allStats) {
        const card = document.createElement("div");
        card.className = "tht-rep-card";
        card.dataset.color = habit.color || "blue";
        const head = document.createElement("div");
        head.className = "tht-rep-card-head";
        const titlePart = document.createElement("div");
        titlePart.className = "tht-rep-card-title";
        const goalMeta = habit.type === "number" && stats.target > 0 ? `<span class="tht-rep-meta">\xB7 ${stats.target}${habit.unit ? ` ${escapeHtml(habit.unit)}` : ""}/day</span>` : "";
        const archivedBadge = !habit.active ? '<span class="tht-badge-archived">archived</span>' : "";
        titlePart.innerHTML = `
				<span class="tht-rep-card-icon">${renderIconHtml(habit.icon)}</span>
				<span class="tht-rep-card-name">${escapeHtml(habit.name)}</span>
				${goalMeta}
				${archivedBadge}
			`;
        const rightPart = document.createElement("div");
        rightPart.className = "tht-rep-card-stats";
        if (stats.currentStreak > 0) {
          rightPart.innerHTML += `<span class="tht-streak-pill" title="Current streak (best: ${stats.bestStreak}d)"><i class="ti ti-flame" aria-hidden="true"></i>${stats.currentStreak}d</span>`;
        }
        if (habit.type === "number" && stats.totalValue > 0) {
          const unitStr = habit.unit ? ` ${escapeHtml(habit.unit)}` : "";
          rightPart.innerHTML += `<span class="tht-rep-meta">${stats.totalValue}${unitStr}</span>`;
        }
        rightPart.innerHTML += `<span class="tht-rep-rate">${stats.rate}%</span>`;
        head.append(titlePart, rightPart);
        card.appendChild(head);
        const subRow = document.createElement("div");
        subRow.className = "tht-rep-card-sub";
        const scheduledDays = stats.scheduledDays ?? period.dates.length;
        const avgNumStr = habit.type === "number" && stats.completedDays > 0 ? ` \xB7 avg ${Math.round(stats.totalValue / stats.completedDays * 10) / 10}${habit.unit ? ` ${escapeHtml(habit.unit)}` : ""}` : "";
        subRow.innerHTML = `
				<span>${stats.completedDays}/${scheduledDays} days${avgNumStr}</span>
				<span>Best streak: ${stats.bestStreak || 0}d</span>
			`;
        card.appendChild(subRow);
        const progBar = document.createElement("div");
        progBar.className = "tht-rep-progress-bar";
        progBar.innerHTML = `<div class="tht-rep-progress-fill" style="width:${Math.max(0, Math.min(100, stats.rate))}%"></div>`;
        card.appendChild(progBar);
        const isChoiceHabit = habit.type === "select" || habit.type === "multiselect";
        const optionColorMap = new Map((habit.options || []).map((o) => [o.id, o.color || habit.color || "blue"]));
        const optionLabelMap = new Map((habit.options || []).map((o) => [o.id, o.label || o.id]));
        const getSelectedIds = /* @__PURE__ */ __name((pt) => {
          if (!isChoiceHabit) return [];
          if (habit.type === "select") return typeof pt.value === "string" && pt.value ? [pt.value] : [];
          return Array.isArray(pt.value) ? pt.value.filter(Boolean) : [];
        }, "getSelectedIds");
        const formatCellTitle = /* @__PURE__ */ __name((pt) => {
          if (isChoiceHabit) {
            const ids = getSelectedIds(pt);
            const labels = ids.map((id) => optionLabelMap.get(id) || id);
            if (labels.length > 0) return `${pt.iso} \xB7 ${labels.join(", ")}`;
            return `${pt.iso}${!pt.scheduled ? " \xB7 Rest day" : ""}`;
          }
          return `${pt.iso}${pt.done ? habit.type === "number" ? `: ${pt.numVal}` : " \xB7 Done" : !pt.scheduled ? " \xB7 Rest day" : ""}`;
        }, "formatCellTitle");
        const dayCells = [];
        if (habit.type === "number") {
          const chartWrap = document.createElement("div");
          chartWrap.className = "tht-rep-line-wrap";
          const chartData = computeNumericLineChartData(stats.series, stats.target);
          const svgNS = "http://www.w3.org/2000/svg";
          const svg = document.createElementNS(svgNS, "svg");
          svg.setAttribute("class", "tht-rep-line-svg");
          svg.setAttribute("viewBox", `0 0 ${chartData.width} ${chartData.height}`);
          svg.setAttribute("preserveAspectRatio", "none");
          const gradId = `tht-line-grad-${String(habit.id).replace(/[^a-zA-Z0-9_-]/g, "_")}`;
          const defs = document.createElementNS(svgNS, "defs");
          const grad = document.createElementNS(svgNS, "linearGradient");
          grad.setAttribute("id", gradId);
          grad.setAttribute("x1", "0");
          grad.setAttribute("y1", "0");
          grad.setAttribute("x2", "0");
          grad.setAttribute("y2", "1");
          const stop1 = document.createElementNS(svgNS, "stop");
          stop1.setAttribute("offset", "0%");
          stop1.setAttribute("stop-color", "var(--rep-fg)");
          stop1.setAttribute("stop-opacity", "0.26");
          const stop2 = document.createElementNS(svgNS, "stop");
          stop2.setAttribute("offset", "100%");
          stop2.setAttribute("stop-color", "var(--rep-fg)");
          stop2.setAttribute("stop-opacity", "0.02");
          grad.append(stop1, stop2);
          defs.appendChild(grad);
          svg.appendChild(defs);
          const baseLine = document.createElementNS(svgNS, "line");
          baseLine.setAttribute("x1", "10");
          baseLine.setAttribute("y1", String(chartData.baselineY));
          baseLine.setAttribute("x2", String(chartData.width - 10));
          baseLine.setAttribute("y2", String(chartData.baselineY));
          baseLine.setAttribute("class", "tht-rep-line-baseline");
          svg.appendChild(baseLine);
          if (chartData.targetY !== null) {
            const targetLine = document.createElementNS(svgNS, "line");
            targetLine.setAttribute("x1", "10");
            targetLine.setAttribute("y1", String(chartData.targetY));
            targetLine.setAttribute("x2", String(chartData.width - 10));
            targetLine.setAttribute("y2", String(chartData.targetY));
            targetLine.setAttribute("class", "tht-rep-line-target");
            svg.appendChild(targetLine);
          }
          if (chartData.areaPoints) {
            const area = document.createElementNS(svgNS, "polygon");
            area.setAttribute("points", chartData.areaPoints);
            area.setAttribute("fill", `url(#${gradId})`);
            svg.appendChild(area);
          }
          if (chartData.polylinePoints) {
            const line = document.createElementNS(svgNS, "polyline");
            line.setAttribute("points", chartData.polylinePoints);
            line.setAttribute("class", "tht-rep-line-path");
            svg.appendChild(line);
          }
          chartWrap.appendChild(svg);
          if (mode !== "year") {
            const dotsLayer = document.createElement("div");
            dotsLayer.className = "tht-rep-line-dots";
            const unitStr2 = habit.unit ? ` ${habit.unit}` : "";
            for (const pt of chartData.elapsedPoints) {
              const dotBtn = document.createElement("button");
              dotBtn.type = "button";
              dotBtn.className = `tht-rep-line-dot${pt.hasValue ? " is-val" : ""}${pt.iso === todayIso ? " is-today" : ""}`;
              dotBtn.style.left = `${pt.x / chartData.width * 100}%`;
              dotBtn.style.top = `${pt.y / chartData.height * 100}%`;
              dotBtn.title = `${pt.iso}: ${pt.numVal}${unitStr2}`;
              if (canOpenDay(pt.iso)) {
                dotBtn.addEventListener("click", () => openDayFromReport(pt.iso));
              }
              dotsLayer.appendChild(dotBtn);
            }
            chartWrap.appendChild(dotsLayer);
          }
          const axis = document.createElement("div");
          axis.className = "tht-rep-line-axis";
          const unitStr = habit.unit ? ` ${escapeHtml(habit.unit)}` : "";
          if (mode === "week") {
            axis.innerHTML = stats.series.map((pt) => {
              const d = fromIsoDate(pt.iso);
              const lbl = `${d.toLocaleDateString("en-US", { weekday: "short" })} ${d.getDate()}`;
              return `<span class="${pt.iso === todayIso ? "is-today" : ""}">${escapeHtml(lbl)}</span>`;
            }).join("");
          } else if (mode === "year") {
            axis.innerHTML = `<span>Jan</span><span>Apr</span><span>Jul</span><span>Oct</span><span>Max: ${stats.maxValue}${unitStr}</span>`;
          } else {
            const midIdx = Math.floor(stats.series.length / 2);
            const startLbl = stats.series[0]?.iso.slice(8).replace(/^0/, "") || "1";
            const midLbl = stats.series[midIdx]?.iso.slice(8).replace(/^0/, "") || "15";
            const endLbl = stats.series[stats.series.length - 1]?.iso.slice(8).replace(/^0/, "") || "30";
            axis.innerHTML = `<span>${startLbl}</span><span>${midLbl}</span><span>${endLbl}</span><span>Max: ${stats.maxValue}${unitStr}</span>`;
          }
          chartWrap.appendChild(axis);
          card.appendChild(chartWrap);
        } else if (mode === "week") {
          const weekGrid = document.createElement("div");
          weekGrid.className = "tht-rep-week-grid";
          for (const pt of stats.series) {
            const d = fromIsoDate(pt.iso);
            const dow = d.toLocaleDateString("en-US", { weekday: "short" });
            const dayNum = d.getDate();
            const cell = document.createElement("button");
            cell.type = "button";
            cell.className = `tht-rep-week-cell${pt.done ? " is-done" : ""}${!pt.scheduled ? " is-rest" : ""}${pt.isFuture ? " is-future" : ""}${pt.iso === todayIso ? " is-today" : ""}`;
            cell.title = formatCellTitle(pt);
            cell.innerHTML = `<span class="tht-rep-week-dow">${escapeHtml(dow)}</span><span class="tht-rep-week-num">${dayNum}</span>`;
            if (canOpenDay(pt.iso)) {
              cell.addEventListener("click", () => openDayFromReport(pt.iso));
            }
            dayCells.push({ el: cell, ids: getSelectedIds(pt) });
            weekGrid.appendChild(cell);
          }
          card.appendChild(weekGrid);
        } else if (mode === "year") {
          const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          const yearWrap = document.createElement("div");
          yearWrap.className = "tht-rep-year-wrap";
          const weekdaysEl = document.createElement("div");
          weekdaysEl.className = "tht-rep-year-weekdays";
          weekdaysEl.setAttribute("aria-hidden", "true");
          const wdLabels = ["Mon", "", "Wed", "", "Fri", "", ""];
          for (const lbl of wdLabels) {
            const sp = document.createElement("span");
            sp.textContent = lbl;
            weekdaysEl.appendChild(sp);
          }
          const scrollEl = document.createElement("div");
          scrollEl.className = "tht-rep-year-scroll tui-scroll";
          const monthsEl = document.createElement("div");
          monthsEl.className = "tht-rep-year-months";
          monthsEl.setAttribute("aria-hidden", "true");
          const heat = document.createElement("div");
          heat.className = "tht-rep-heatmap is-year";
          let leadOffset = 0;
          if (stats.series.length > 0) {
            const [y0, m0, d0] = stats.series[0].iso.split("-").map(Number);
            const dow0 = new Date(y0, m0 - 1, d0, 12, 0, 0).getDay();
            leadOffset = (dow0 + 6) % 7;
            for (let s = 0; s < leadOffset; s++) {
              const spacer = document.createElement("span");
              spacer.className = "tht-rep-heat-spacer";
              spacer.setAttribute("aria-hidden", "true");
              heat.appendChild(spacer);
            }
          }
          let lastMonth = -1;
          let lastLabelCol = -3;
          const monthLabelEls = [];
          const syncMonthHover = /* @__PURE__ */ __name((activeMonth) => {
            for (const { el, month } of dayCells) {
              if (activeMonth == null) {
                el.classList.remove("is-month-dim", "is-month-match");
              } else {
                el.classList.toggle("is-month-match", month === activeMonth);
                el.classList.toggle("is-month-dim", month !== activeMonth);
              }
            }
            for (const { el, month } of monthLabelEls) {
              el.classList.toggle("is-active", activeMonth === month);
            }
          }, "syncMonthHover");
          stats.series.forEach((pt, idx) => {
            const col = Math.floor((leadOffset + idx) / 7);
            const [, m] = pt.iso.split("-").map(Number);
            if (m !== lastMonth) {
              lastMonth = m;
              if (col - lastLabelCol >= 2) {
                const mLbl = document.createElement("span");
                mLbl.className = "tht-rep-year-month-lbl";
                mLbl.textContent = MONTH_SHORT[m - 1] || "";
                mLbl.style.gridColumn = String(col + 1);
                mLbl.addEventListener("mouseenter", () => syncMonthHover(m));
                mLbl.addEventListener("mouseleave", () => syncMonthHover(null));
                monthsEl.appendChild(mLbl);
                monthLabelEls.push({ el: mLbl, month: m });
                lastLabelCol = col;
              }
            }
            const cell = document.createElement("button");
            cell.type = "button";
            cell.className = `tht-rep-heat-cell${pt.done ? " is-done" : ""}${!pt.scheduled ? " is-rest" : ""}${pt.isFuture ? " is-future" : ""}${pt.iso === todayIso ? " is-today" : ""}`;
            if (pt.done && pt.intensity > 0 && pt.intensity < 1) {
              cell.style.opacity = String(0.35 + pt.intensity * 0.65);
            }
            cell.title = formatCellTitle(pt);
            if (canOpenDay(pt.iso)) {
              cell.addEventListener("click", () => openDayFromReport(pt.iso));
            }
            dayCells.push({ el: cell, ids: getSelectedIds(pt), month: m });
            heat.appendChild(cell);
          });
          scrollEl.append(monthsEl, heat);
          yearWrap.append(weekdaysEl, scrollEl);
          card.appendChild(yearWrap);
        } else {
          const heat = document.createElement("div");
          heat.className = "tht-rep-heatmap is-month";
          for (const pt of stats.series) {
            const cell = document.createElement("button");
            cell.type = "button";
            cell.className = `tht-rep-heat-cell${pt.done ? " is-done" : ""}${!pt.scheduled ? " is-rest" : ""}${pt.isFuture ? " is-future" : ""}${pt.iso === todayIso ? " is-today" : ""}`;
            if (pt.done && pt.intensity > 0 && pt.intensity < 1) {
              cell.style.opacity = String(0.35 + pt.intensity * 0.65);
            }
            cell.title = formatCellTitle(pt);
            if (canOpenDay(pt.iso)) {
              cell.addEventListener("click", () => openDayFromReport(pt.iso));
            }
            dayCells.push({ el: cell, ids: getSelectedIds(pt) });
            heat.appendChild(cell);
          }
          card.appendChild(heat);
        }
        if (stats.optionBreakdown?.items?.length > 0) {
          let hoverOptionId = null;
          const prefSet = new Set(Array.isArray(habit.preferredOptionIds) ? habit.preferredOptionIds : []);
          const optRowEls = [];
          const syncChoiceVisuals = /* @__PURE__ */ __name(() => {
            const pinnedId = pinnedOptionMap.get(habit.id) || null;
            const activeFilterId = hoverOptionId || pinnedId;
            const isColorByType = Boolean(colorByTypeMap.get(habit.id));
            for (const { el, ids } of dayCells) {
              if (activeFilterId) {
                const isMatch = ids.includes(activeFilterId);
                el.classList.toggle("is-opt-match", isMatch);
                el.classList.toggle("is-opt-dim", !isMatch);
                if (isMatch) {
                  el.dataset.color = optionColorMap.get(activeFilterId) || habit.color || "blue";
                  el.classList.add("has-opt-color");
                } else if (isColorByType && ids.length > 0) {
                  el.dataset.color = optionColorMap.get(ids[0]) || habit.color || "blue";
                  el.classList.add("has-opt-color");
                } else {
                  delete el.dataset.color;
                  el.classList.remove("has-opt-color");
                }
              } else {
                el.classList.remove("is-opt-match", "is-opt-dim");
                if (isColorByType && ids.length > 0) {
                  el.dataset.color = optionColorMap.get(ids[0]) || habit.color || "blue";
                  el.classList.add("has-opt-color");
                } else {
                  delete el.dataset.color;
                  el.classList.remove("has-opt-color");
                }
              }
            }
            for (const { id, row } of optRowEls) {
              row.classList.toggle("is-pinned", pinnedId === id);
            }
          }, "syncChoiceVisuals");
          const bdWrap = document.createElement("div");
          bdWrap.className = "tht-rep-opt-breakdown";
          const bdHead = document.createElement("div");
          bdHead.className = "tht-rep-opt-head";
          const bdTitle = document.createElement("div");
          bdTitle.className = "tht-rep-opt-title";
          bdTitle.textContent = `By type (${stats.optionBreakdown.totalSelections})`;
          const colorToggle = document.createElement("button");
          colorToggle.type = "button";
          colorToggle.className = `tht-rep-color-btn${colorByTypeMap.get(habit.id) ? " is-active" : ""}`;
          colorToggle.innerHTML = `<i class="ti ti-palette" aria-hidden="true"></i><span>Color by type</span>`;
          colorToggle.title = "Color each day by its selected choice";
          colorToggle.setAttribute("aria-pressed", String(Boolean(colorByTypeMap.get(habit.id))));
          colorToggle.addEventListener("click", () => {
            const next = !colorByTypeMap.get(habit.id);
            colorByTypeMap.set(habit.id, next);
            colorToggle.classList.toggle("is-active", next);
            colorToggle.setAttribute("aria-pressed", String(next));
            syncChoiceVisuals();
          });
          bdHead.append(bdTitle, colorToggle);
          bdWrap.appendChild(bdHead);
          const optList = document.createElement("div");
          optList.className = "tht-rep-tag-bars";
          const maxOptCount = stats.optionBreakdown.items[0].count || 1;
          for (const item of stats.optionBreakdown.items) {
            const row = document.createElement("button");
            row.type = "button";
            row.className = "tht-rep-tag-row tht-rep-opt-row";
            row.dataset.color = item.color;
            row.title = "Hover to preview days \xB7 Click to pin filter";
            const barPct = Math.max(6, Math.round(item.count / maxOptCount * 100));
            const starHtml = prefSet.has(item.id) ? `<i class="ti ti-star tht-rep-pref-star" title="Preferred choice" aria-hidden="true"></i>` : "";
            row.innerHTML = `
						<span class="tht-pill" data-color="${escapeHtml(item.color)}">
							${item.icon ? `<span class="tht-pill-icon">${renderIconHtml(item.icon)}</span>` : ""}
							<span>${escapeHtml(item.label)}</span>
							${starHtml}
						</span>
						<span class="tht-rep-tag-track"><span class="tht-rep-tag-fill" style="width:${barPct}%"></span></span>
						<span class="tht-rep-tag-count">${item.count} \xB7 ${item.pct}%</span>
					`;
            row.addEventListener("mouseenter", () => {
              hoverOptionId = item.id;
              syncChoiceVisuals();
            });
            row.addEventListener("mouseleave", () => {
              if (hoverOptionId === item.id) {
                hoverOptionId = null;
                syncChoiceVisuals();
              }
            });
            row.addEventListener("focus", () => {
              hoverOptionId = item.id;
              syncChoiceVisuals();
            });
            row.addEventListener("blur", () => {
              if (hoverOptionId === item.id) {
                hoverOptionId = null;
                syncChoiceVisuals();
              }
            });
            row.addEventListener("click", () => {
              const cur = pinnedOptionMap.get(habit.id);
              if (cur === item.id) pinnedOptionMap.delete(habit.id);
              else pinnedOptionMap.set(habit.id, item.id);
              syncChoiceVisuals();
            });
            optRowEls.push({ id: item.id, row });
            optList.appendChild(row);
          }
          bdWrap.appendChild(optList);
          card.appendChild(bdWrap);
          syncChoiceVisuals();
        }
        cardsWrap.appendChild(card);
      }
      pane.appendChild(cardsWrap);
    }, "renderOverviewTab");
    const renderMatrixTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Monthly Matrix",
          "Monthly dot grid. Click a day to open it."
        )
      );
      const { bar, period } = createPeriodToolbar({ allowModeSwitch: false });
      pane.appendChild(bar);
      const visibleHabits = catalog.habits.filter(
        (h) => h.active || period.dates.some((iso) => hasRecordedValue(h, entriesByDate[iso]?.values?.[h.id]))
      );
      if (visibleHabits.length === 0) {
        pane.appendChild(createEmptyHint("No habits in this period."));
        return;
      }
      const scrollWrap = document.createElement("div");
      scrollWrap.className = "tht-matrix-wrap tui-scroll";
      const table = document.createElement("table");
      table.className = "tht-matrix-table";
      const thead = document.createElement("thead");
      const hRow = document.createElement("tr");
      const corner = document.createElement("th");
      corner.className = "tht-matrix-habit-col";
      corner.textContent = "Habit";
      hRow.appendChild(corner);
      for (const iso of period.dates) {
        const th = document.createElement("th");
        th.className = `tht-matrix-day-col${iso === todayIso ? " is-today" : ""}`;
        th.textContent = iso.slice(8).replace(/^0/, "");
        th.title = iso;
        if (canOpenDay(iso)) {
          th.style.cursor = "pointer";
          th.addEventListener("click", () => openDayFromReport(iso));
        }
        hRow.appendChild(th);
      }
      thead.appendChild(hRow);
      table.appendChild(thead);
      const tbody = document.createElement("tbody");
      for (const habit of visibleHabits) {
        const stats = computeHabitStats(habit, entriesByDate, period.dates, todayIso, catalog);
        const tr = document.createElement("tr");
        tr.dataset.color = habit.color || "blue";
        const nameTd = document.createElement("td");
        nameTd.className = "tht-matrix-habit-col";
        const archivedBadge = !habit.active ? '<span class="tht-badge-archived">archived</span>' : "";
        nameTd.innerHTML = `<span class="tht-matrix-habit-lbl"><span class="tht-habit-icon">${renderIconHtml(habit.icon)}</span><span>${escapeHtml(habit.name)}</span>${archivedBadge}</span>`;
        tr.appendChild(nameTd);
        for (const pt of stats.series) {
          const td = document.createElement("td");
          td.className = `tht-matrix-cell${pt.iso === todayIso ? " is-today" : ""}`;
          const dot = document.createElement("span");
          dot.className = `tht-matrix-dot${pt.done ? " is-done" : ""}${!pt.scheduled ? " is-rest" : ""}${pt.isFuture ? " is-future" : ""}`;
          td.title = `${habit.name} \xB7 ${pt.iso}${pt.done ? habit.type === "number" ? `: ${pt.numVal}` : " \xB7 Done" : !pt.scheduled ? " \xB7 Rest day" : ""}`;
          td.appendChild(dot);
          if (canOpenDay(pt.iso)) {
            td.style.cursor = "pointer";
            td.addEventListener("click", () => openDayFromReport(pt.iso));
          }
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      scrollWrap.appendChild(table);
      pane.appendChild(scrollWrap);
    }, "renderMatrixTab");
    const renderActivitiesTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Activities & Memories",
          "Activity breakdown and daily memories."
        )
      );
      const { bar, period } = createPeriodToolbar({ allowModeSwitch: true });
      pane.appendChild(bar);
      const { tags, periods, memories } = computeActivitiesBreakdown(catalog, entriesByDate, period.dates);
      const totalTagLogs = tags.reduce((s, t) => s + (t.count || 0), 0);
      const topTagLabel = tags[0]?.label || "\u2014";
      const activeActivityDays = period.dates.filter((iso) => {
        const act = entriesByDate[iso]?.activities || {};
        return Object.values(act).some((arr) => Array.isArray(arr) && arr.length > 0);
      }).length;
      const actKpis = document.createElement("div");
      actKpis.className = "tht-rep-kpis";
      for (const k of [
        { label: "Activities Logged", value: String(totalTagLogs) },
        { label: "Top Activity", value: topTagLabel },
        { label: "Active Days", value: `${activeActivityDays}/${period.dates.length}` },
        { label: "Memories", value: String(memories.length) }
      ]) {
        const c = document.createElement("div");
        c.className = "tht-rep-kpi";
        c.innerHTML = `<div class="tht-rep-kpi-val">${escapeHtml(k.value)}</div><div class="tht-rep-kpi-lbl">${escapeHtml(k.label)}</div>`;
        actKpis.appendChild(c);
      }
      pane.appendChild(actKpis);
      const tagHeading = document.createElement("div");
      tagHeading.className = "tui-field-label";
      tagHeading.textContent = "Top Activities";
      pane.appendChild(tagHeading);
      if (tags.length === 0) {
        pane.appendChild(createEmptyHint("No activities in this period."));
      } else {
        const maxCount = tags[0].count || 1;
        const tagList = document.createElement("div");
        tagList.className = "tht-rep-tag-bars";
        for (const t of tags) {
          const row = document.createElement("div");
          row.className = "tht-rep-tag-row";
          row.dataset.color = t.color;
          const pct = Math.max(6, Math.round(t.count / maxCount * 100));
          const share = totalTagLogs > 0 ? Math.round(t.count / totalTagLogs * 100) : 0;
          row.innerHTML = `
					<span class="tht-pill" data-color="${escapeHtml(t.color)}">
						${t.icon ? `<span class="tht-pill-icon">${renderIconHtml(t.icon)}</span>` : ""}
						<span>${escapeHtml(t.label)}</span>
					</span>
					<span class="tht-rep-tag-track"><span class="tht-rep-tag-fill" style="width:${pct}%"></span></span>
					<span class="tht-rep-tag-count">${t.count} \xB7 ${share}%</span>
				`;
          tagList.appendChild(row);
        }
        pane.appendChild(tagList);
      }
      if (periods.length > 0) {
        const pHeading = document.createElement("div");
        pHeading.className = "tui-field-label";
        pHeading.style.marginTop = "18px";
        pHeading.textContent = "Periods Logged";
        pane.appendChild(pHeading);
        const pGrid = document.createElement("div");
        pGrid.className = "tht-rep-kpis";
        for (const p of periods) {
          const card = document.createElement("div");
          card.className = "tht-rep-kpi";
          card.innerHTML = `
					<div class="tht-rep-kpi-val">${p.daysLogged}</div>
					<div class="tht-rep-kpi-lbl tht-rep-kpi-lbl-row"><span class="tht-period-icon" data-color="${escapeHtml(p.color || "blue")}">${renderIconHtml(p.icon)}</span><span>${escapeHtml(p.name)}</span></div>
				`;
          pGrid.appendChild(card);
        }
        pane.appendChild(pGrid);
      }
      const mHeading = document.createElement("div");
      mHeading.className = "tui-field-label";
      mHeading.style.marginTop = "18px";
      mHeading.textContent = "Memories";
      pane.appendChild(mHeading);
      if (memories.length === 0) {
        pane.appendChild(createEmptyHint("No memories in this period."));
      } else {
        const mList = document.createElement("div");
        mList.className = "tui-list";
        for (const m of memories) {
          const item = document.createElement("div");
          item.className = "tui-list-item tht-memory-item";
          item.innerHTML = `<span class="tht-memory-date">${escapeHtml(m.iso)}</span><span class="tht-memory-text">${escapeHtml(m.text)}</span>`;
          if (canOpenDay(m.iso)) {
            item.style.cursor = "pointer";
            item.addEventListener("click", () => openDayFromReport(m.iso));
          }
          mList.appendChild(item);
        }
        pane.appendChild(mList);
      }
    }, "renderActivitiesTab");
    const downloadTextFile = /* @__PURE__ */ __name((filename, content, mimeType) => {
      try {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1e3);
      } catch (err) {
        console.error("[Habit Tracker] Failed to export report:", err);
      }
    }, "downloadTextFile");
    const footerActions = [
      {
        label: "Export CSV",
        variant: "ghost",
        onClick: /* @__PURE__ */ __name(() => {
          const p = getPeriod();
          const slug = `${mode}-${p.dates[0] || todayIso}`;
          downloadTextFile(`habit-tracker-${slug}.csv`, exportReportAsCsv(catalog, entriesByDate, p.dates), "text/csv;charset=utf-8");
        }, "onClick")
      },
      {
        label: "Export JSON",
        variant: "ghost",
        onClick: /* @__PURE__ */ __name(() => {
          const p = getPeriod();
          const slug = `${mode}-${p.dates[0] || todayIso}`;
          downloadTextFile(`habit-tracker-${slug}.json`, exportReportAsJson(catalog, entriesByDate, p.dates, p.label), "application/json;charset=utf-8");
        }, "onClick")
      }
    ];
    if (typeof onOpenTracker === "function") {
      footerActions.push({
        label: "Tracker",
        icon: "ti-checkbox",
        variant: "default",
        onClick: /* @__PURE__ */ __name(({ close }) => {
          close();
          onOpenTracker();
        }, "onClick")
      });
    }
    if (typeof onOpenSettings === "function") {
      footerActions.push({
        label: "Settings",
        icon: "ti-settings",
        variant: "default",
        onClick: /* @__PURE__ */ __name(({ close }) => {
          close();
          onOpenSettings();
        }, "onClick")
      });
    }
    footerActions.push({
      label: "Done",
      variant: "primary",
      onClick: /* @__PURE__ */ __name(({ close }) => close(), "onClick")
    });
    handle = openSettingsModal({
      title: "Habit Reports",
      iconClass: "ti-chart-bar",
      backdropClass: "tht-reports-modal",
      replaceGroup: "habit-tracker",
      navItems,
      initialTab,
      searchPlaceholder: "Search...",
      footerNote: "Click a day to open its Tracker.",
      footerActions,
      ui,
      renderPage: /* @__PURE__ */ __name((tabId, pane) => {
        activeTab = tabId;
        if (tabId === "overview") renderOverviewTab(pane);
        else if (tabId === "matrix") renderMatrixTab(pane);
        else renderActivitiesTab(pane);
      }, "renderPage")
    });
  }
  __name(openReportsModal, "openReportsModal");

  // plugins/habit-tracker/src/plugin.js
  var Plugin = class extends AppPlugin {
    static {
      __name(this, "Plugin");
    }
    onLoad() {
      this._unloaded = false;
      this._eventIds = [];
      this._uiHandles = [];
      this._rafIds = /* @__PURE__ */ new Set();
      this._journalCol = null;
      this._catalogVersion = 0;
      this._streaksByHabitId = {};
      this._historyByDate = {};
      this._catalogStore = createThymerCustomConfigStore({
        plugin: this,
        customKey: "tracker",
        cachePrefix: "dreisss.habitTracker.catalog.v1",
        guardMs: 4e3,
        normalize: normalizeCatalog,
        readLegacyLocal: readLegacyCatalogCache,
        onUpdate: /* @__PURE__ */ __name((nextCatalog) => {
          this._catalog = nextCatalog;
          this._catalogVersion++;
        }, "onUpdate")
      });
      this._catalog = this._catalogStore.load();
      this._collapsedGroups = loadCollapsedGroups();
      this._activeDayModal = null;
      this._journalDomObserver = null;
      this.ui.injectCSS(buildStyles());
      this._registerCommands();
      this._registerEvents();
      this._initJournal().then(() => {
        if (!this._unloaded) {
          this._refreshStreaks().then(() => {
            if (!this._unloaded) this._syncAllPanels(true);
          });
        }
      });
    }
    onUnload() {
      this._unloaded = true;
      this._journalDomObserver?.disconnect();
      this._journalDomObserver = null;
      closeActiveTrackerDropdown();
      closeModalGroup("habit-tracker");
      stopQuitTimers();
      for (const id of this._rafIds || []) {
        if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(id);
      }
      this._rafIds?.clear?.();
      for (const id of this._eventIds || []) {
        try {
          this.events.off(id);
        } catch {
        }
      }
      this._eventIds = [];
      for (const handle of this._uiHandles || []) {
        try {
          handle?.remove?.();
        } catch {
        }
      }
      this._uiHandles = [];
      if (typeof document !== "undefined") {
        document.querySelectorAll(".tht-container, .tht-journal-trigger").forEach((el) => el.remove());
      }
    }
    async _initJournal() {
      this._journalCol = await findJournalCollection(this.data);
      if (this._journalCol) {
        await ensureTrackerField(this._journalCol);
      }
    }
    _registerCommands() {
      this._uiHandles.push(
        this.ui.addCommandPaletteCommand({
          label: "Habit Tracker: Open Tracker",
          icon: "checkbox",
          onSelected: /* @__PURE__ */ __name(() => this._openTrackerForIso(), "onSelected")
        }),
        this.ui.addCommandPaletteCommand({
          label: "Habit Tracker: Settings",
          icon: "settings",
          onSelected: /* @__PURE__ */ __name(() => this._openManageModal("active"), "onSelected")
        }),
        this.ui.addCommandPaletteCommand({
          label: "Habit Tracker: Reports",
          icon: "chart-bar",
          onSelected: /* @__PURE__ */ __name(() => this._openReportsModal("overview"), "onSelected")
        })
      );
    }
    _registerEvents() {
      const scheduleSync = /* @__PURE__ */ __name(() => this._schedulePanelSync(0), "scheduleSync");
      this._eventIds.push(
        this.events.on("panel.navigated", scheduleSync),
        this.events.on("panel.focused", scheduleSync),
        this.events.on("reload", () => {
          const prevVer = this._catalogVersion;
          this._catalog = this._catalogStore.handleReload();
          if (this._catalogVersion !== prevVer) {
            scheduleSync();
          }
        }),
        this.events.on("record.updated", (ev) => {
          const rec = ev?.getRecord?.();
          if (!shouldSyncTrackerForRecordUpdate(rec, this._isJournalRecord.bind(this))) return;
          if (ev?.source?.isLocal) scheduleSync();
          else this._syncAllPanels(true);
        })
      );
      if (typeof MutationObserver === "function" && typeof document !== "undefined" && document.body) {
        this._journalDomObserver = new MutationObserver((mutations) => {
          if (mutations.some(shouldSyncTrackerForMutation)) this._schedulePanelSync(0);
        });
        this._journalDomObserver.observe(document.body, { childList: true, subtree: true });
      }
    }
    _schedulePanelSync(attempt = 0) {
      if (this._unloaded || typeof requestAnimationFrame !== "function") return;
      const id = requestAnimationFrame(() => {
        this._rafIds.delete(id);
        if (this._unloaded) return;
        const needsRetry = this._syncAllPanels(false);
        if (needsRetry && attempt < 8) {
          this._schedulePanelSync(attempt + 1);
        }
      });
      this._rafIds.add(id);
    }
    _isJournalRecord(record) {
      return isJournalRecord(record);
    }
    async _collectJournalHistory() {
      if (!this._journalCol) {
        await this._initJournal();
      }
      const entriesByDate = {};
      const recordsByDate = {};
      if (!this._journalCol || typeof this._journalCol.getAllRecords !== "function") {
        return { entriesByDate, recordsByDate };
      }
      try {
        const records = await this._journalCol.getAllRecords();
        for (const rec of records || []) {
          const iso = extractIsoDateFromRecord(rec);
          if (!iso) continue;
          recordsByDate[iso] = rec;
          const entry = readDayEntry(rec);
          if (Object.keys(entry.values || {}).length > 0 || Object.keys(entry.activities || {}).length > 0 || entry.memory && entry.memory.trim()) {
            entriesByDate[iso] = entry;
          }
        }
      } catch (err) {
        console.error("[Habit Tracker] Failed to read Journal history:", err);
      }
      return { entriesByDate, recordsByDate };
    }
    async _refreshStreaks() {
      const { entriesByDate } = await this._collectJournalHistory();
      this._historyByDate = entriesByDate;
      const todayIso = getLocalIsoDate();
      const streaks = {};
      for (const habit of this._catalog.habits) {
        if (!habit.active) continue;
        streaks[habit.id] = computeHabitStreak(habit, entriesByDate, todayIso, this._catalog).current;
      }
      this._streaksByHabitId = streaks;
    }
    _findPropsBarTarget(panelEl) {
      if (!panelEl) return null;
      const pills = panelEl.querySelector(".page-props-pills");
      if (pills) return pills;
      const fallbackBtn = panelEl.querySelector(".page-props-inline-button, .page-props-view-trigger");
      return fallbackBtn?.parentElement || null;
    }
    _updateTriggerProgress(record, dayIso) {
      if (!record || typeof document === "undefined") return;
      const entry = readDayEntry(record);
      const { done, total } = computeDayProgress(this._catalog, entry.values, dayIso, entry.extraHabits);
      document.querySelectorAll(`.tht-journal-trigger[data-record-guid="${record.guid}"]`).forEach((btn) => {
        const badge = btn.querySelector(".tht-journal-trigger-badge");
        if (badge) {
          badge.textContent = `${done}/${total}`;
          badge.classList.toggle("is-complete", total > 0 && done === total);
        }
      });
    }
    _syncAllPanels(forceRerender = false) {
      if (this._unloaded || typeof document === "undefined") return false;
      const panels = [...this.ui.getPanels?.() || []];
      const active = this.ui.getActivePanel?.();
      if (active && !panels.includes(active)) panels.push(active);
      let needsRetry = false;
      for (const panel of panels) {
        const panelEl = panel?.getElement?.();
        if (!panelEl) continue;
        panelEl.querySelectorAll(".tht-container").forEach((el) => el.remove());
        const record = panel.getActiveRecord?.();
        const existingBtn = panelEl.querySelector(".tht-journal-trigger");
        if (!record || !this._isJournalRecord(record)) {
          if (existingBtn) existingBtn.remove();
          continue;
        }
        const bar = this._findPropsBarTarget(panelEl);
        if (!bar) {
          needsRetry = true;
          continue;
        }
        const verStr = String(this._catalogVersion);
        if (!forceRerender && existingBtn && existingBtn.dataset.recordGuid === record.guid && existingBtn.dataset.catalogVersion === verStr && existingBtn.parentElement === bar) {
          continue;
        }
        if (existingBtn) existingBtn.remove();
        const dayEntry = readDayEntry(record);
        const dayIso = extractIsoDateFromRecord(record);
        const { done, total } = computeDayProgress(this._catalog, dayEntry.values, dayIso, dayEntry.extraHabits);
        const triggerBtn = document.createElement("button");
        triggerBtn.type = "button";
        triggerBtn.className = "tht-journal-trigger button-none button-small button-minimal-hover";
        triggerBtn.dataset.recordGuid = record.guid;
        triggerBtn.dataset.catalogVersion = verStr;
        triggerBtn.title = "Open Habit Tracker & Activities";
        triggerBtn.setAttribute("aria-label", "Open Habit Tracker & Activities");
        triggerBtn.innerHTML = `
				<span class="ti ti-checkbox" aria-hidden="true"></span>
				<span class="tht-journal-trigger-label">Tracker</span>
				<span class="tht-journal-trigger-badge${total > 0 && done === total ? " is-complete" : ""}">${done}/${total}</span>
			`;
        triggerBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          this._openDayModal(record);
        });
        bar.appendChild(triggerBtn);
      }
      if (this._activeDayModal && this._activeDayModal.recordGuid && forceRerender) {
        this._activeDayModal.rerender(this._catalog);
      }
      return needsRetry;
    }
    async _getJournalRecordByIso(iso) {
      if (!iso) return null;
      if (!this._journalCol) await this._initJournal();
      if (!this._journalCol) return null;
      try {
        if (typeof this._journalCol.getJournalRecord === "function") {
          const user = this.data?.getActiveUsers?.()?.[0];
          if (user && typeof DateTime !== "undefined" && typeof DateTime.parseDateTimeString === "function") {
            const dt = DateTime.parseDateTimeString(iso);
            if (dt) {
              const rec = await this._journalCol.getJournalRecord(user, dt);
              if (rec) return rec;
            }
          }
        }
        const records = await this._journalCol.getAllRecords?.();
        return (records || []).find((r) => extractIsoDateFromRecord(r) === iso) || null;
      } catch (err) {
        console.error("[Habit Tracker] Failed to resolve Journal record for date:", iso, err);
        return null;
      }
    }
    async _openTrackerForIso(targetIso = null) {
      let rec = null;
      if (targetIso) {
        rec = await this._getJournalRecordByIso(targetIso);
      } else {
        const activeRec = this.ui.getActivePanel?.()?.getActiveRecord?.();
        if (activeRec && this._isJournalRecord(activeRec)) {
          rec = activeRec;
        } else {
          rec = await this._getJournalRecordByIso(getLocalIsoDate());
        }
      }
      if (rec && !this._unloaded) {
        this._openDayModal(rec);
      }
    }
    _closeAllModals() {
      closeActivePopover();
      closeModalGroup("habit-tracker");
      this._activeDayModal = null;
    }
    _openDayModal(record) {
      if (!record) return;
      this._closeAllModals();
      const initialDayIso = extractIsoDateFromRecord(record) || getLocalIsoDate();
      const dayLabel = (typeof record.getName === "function" ? record.getName() : record.name) || initialDayIso || "Today";
      const session = createTrackerSession({
        initialRecord: record,
        initialDayIso,
        getCatalog: /* @__PURE__ */ __name(() => this._catalog, "getCatalog"),
        historyByDate: this._historyByDate,
        streaksByHabitId: this._streaksByHabitId,
        readEntry: /* @__PURE__ */ __name((rec) => readDayEntry(rec), "readEntry"),
        writeEntry: /* @__PURE__ */ __name((rec, entry) => writeDayEntry(rec, entry, this._journalCol), "writeEntry"),
        resolveRecordByIso: /* @__PURE__ */ __name((iso) => this._getJournalRecordByIso(iso), "resolveRecordByIso"),
        onProgressChange: /* @__PURE__ */ __name((rec, dayIso) => this._updateTriggerProgress(rec, dayIso), "onProgressChange"),
        onStreakChange: /* @__PURE__ */ __name((habitId, count) => {
          if (typeof document !== "undefined") {
            document.querySelectorAll(`[data-habit-streak="${habitId}"]`).forEach((el) => {
              el.style.display = count > 0 ? "" : "none";
              el.title = `${count}-day streak`;
              const num = el.querySelector("span");
              if (num) num.textContent = String(count);
            });
          }
        }, "onStreakChange"),
        onRerender: /* @__PURE__ */ __name(() => this._activeDayModal?.rerender(this._catalog), "onRerender")
      });
      this._activeDayModal = openDayTrackerModal({
        recordGuid: record.guid,
        dayIso: initialDayIso,
        dayLabel,
        catalog: this._catalog,
        getEntry: /* @__PURE__ */ __name(() => session.getEntry(), "getEntry"),
        streaks: this._streaksByHabitId,
        collapsedGroups: this._collapsedGroups,
        ui: this.ui,
        actions: {
          selectDate: /* @__PURE__ */ __name((nextIso) => session.selectDate(nextIso), "selectDate"),
          toggleGroup: /* @__PURE__ */ __name((groupId) => this._toggleGroup(groupId), "toggleGroup"),
          setHabitValue: /* @__PURE__ */ __name((habitId, nextVal) => session.setHabitValue(habitId, nextVal), "setHabitValue"),
          addOption: /* @__PURE__ */ __name(async (habitId, label) => {
            const { catalog: nextCatalog, option } = addOptionToHabit(this._catalog, habitId, label);
            if (!option) return null;
            this._catalogStore.stage(nextCatalog);
            return option;
          }, "addOption"),
          addExtraHabit: /* @__PURE__ */ __name((habitId) => session.addExtraHabit(habitId), "addExtraHabit"),
          removeExtraHabit: /* @__PURE__ */ __name((habitId) => session.removeExtraHabit(habitId), "removeExtraHabit"),
          setPeriodTags: /* @__PURE__ */ __name((periodId, tagIds) => session.setPeriodTags(periodId, tagIds), "setPeriodTags"),
          setMemory: /* @__PURE__ */ __name((nextMemory) => session.setMemory(nextMemory), "setMemory"),
          addActivityTag: /* @__PURE__ */ __name(async (label) => {
            const { catalog: nextCatalog, tag } = addActivityTag(this._catalog, label);
            if (!tag) return null;
            this._catalogStore.stage(nextCatalog);
            return tag;
          }, "addActivityTag"),
          flushCatalog: /* @__PURE__ */ __name(() => {
            if (!this._unloaded) this._catalogStore.flush();
          }, "flushCatalog"),
          resetQuit: /* @__PURE__ */ __name(async (habitId, atIso) => {
            await this._catalogStore.commit(resetQuitHabit(this._catalog, habitId, atIso));
          }, "resetQuit"),
          openManage: /* @__PURE__ */ __name((tab = "active") => this._openManageModal(tab), "openManage"),
          openReports: /* @__PURE__ */ __name((tab = "overview") => this._openReportsModal(tab), "openReports"),
          onClose: /* @__PURE__ */ __name(() => {
            this._activeDayModal = null;
            if (!this._unloaded) this._catalogStore.flush();
            const { record: activeRec, dayIso } = session.getState();
            this._updateTriggerProgress(activeRec, dayIso);
          }, "onClose")
        }
      });
    }
    _toggleGroup(groupId) {
      if (this._collapsedGroups.has(groupId)) {
        this._collapsedGroups.delete(groupId);
      } else {
        this._collapsedGroups.add(groupId);
      }
      saveCollapsedGroups(this._collapsedGroups);
    }
    _openManageModal(initialTab = "active") {
      this._closeAllModals();
      this._catalogStore.beginEdit();
      openManageHabitsModal({
        catalog: this._catalog,
        initialTab,
        ui: this.ui,
        onChangeCatalog: /* @__PURE__ */ __name((nextCatalog) => {
          this._catalogStore.stage(nextCatalog);
          this._syncAllPanels(true);
        }, "onChangeCatalog"),
        onOpenTracker: /* @__PURE__ */ __name(() => this._openTrackerForIso(), "onOpenTracker"),
        onOpenReports: /* @__PURE__ */ __name(() => this._openReportsModal("overview"), "onOpenReports"),
        onClose: /* @__PURE__ */ __name(() => {
          if (!this._unloaded) this._catalogStore.endEdit();
        }, "onClose")
      });
    }
    async _openReportsModal(initialTab = "overview") {
      this._closeAllModals();
      const { entriesByDate, recordsByDate } = await this._collectJournalHistory();
      if (this._unloaded) return;
      openReportsModal({
        catalog: this._catalog,
        entriesByDate,
        recordsByDate,
        initialTab,
        ui: this.ui,
        onOpenTracker: /* @__PURE__ */ __name((iso) => this._openTrackerForIso(iso), "onOpenTracker"),
        onOpenSettings: /* @__PURE__ */ __name(() => this._openManageModal("active"), "onOpenSettings")
      });
    }
  };
  return __toCommonJS(plugin_exports);
})();
