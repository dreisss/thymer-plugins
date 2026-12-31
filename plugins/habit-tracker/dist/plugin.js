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
  function isItemInOffPeriod(item, isoDate, catalog, idKey) {
    if (!isoDate || typeof isoDate !== "string" || !Array.isArray(catalog?.offPeriods)) return false;
    for (const off of catalog.offPeriods) {
      if (!off?.startDate || !off?.endDate) continue;
      if (isoDate < off.startDate || isoDate > off.endDate) continue;
      if (off.scope === "all") return true;
      if (Array.isArray(off[idKey]) && item?.id && off[idKey].includes(item.id)) return true;
    }
    return false;
  }
  __name(isItemInOffPeriod, "isItemInOffPeriod");
  function isHabitInOffPeriod(habit, isoDate, catalog = null) {
    return isItemInOffPeriod(habit, isoDate, catalog, "habitIds");
  }
  __name(isHabitInOffPeriod, "isHabitInOffPeriod");
  function isPeriodInOffPeriod(period, isoDate, catalog = null) {
    return isItemInOffPeriod(period, isoDate, catalog, "periodIds");
  }
  __name(isPeriodInOffPeriod, "isPeriodInOffPeriod");
  var ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  function normalizeScheduleHistory(rawHistory, fallback = {}) {
    if (!Array.isArray(rawHistory) || rawHistory.length === 0) return [];
    const byDate = /* @__PURE__ */ new Map();
    for (const snap of rawHistory) {
      if (!snap || typeof snap !== "object") continue;
      const eff = typeof snap.effectiveFrom === "string" && ISO_DATE_RE.test(snap.effectiveFrom.trim()) ? snap.effectiveFrom.trim() : "";
      if (!eff) continue;
      const { startTime, endTime } = parseTimeRangeParts(snap);
      byDate.set(eff, {
        effectiveFrom: eff,
        daysOfWeek: normalizeDaysOfWeek(snap.daysOfWeek ?? fallback.daysOfWeek),
        startTime,
        endTime
      });
    }
    return [...byDate.values()].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
  }
  __name(normalizeScheduleHistory, "normalizeScheduleHistory");
  function resolveScheduleForDate(item, isoDate = null) {
    const baseDays = normalizeDaysOfWeek(item?.daysOfWeek);
    const baseTimes = parseTimeRangeParts(item);
    const history = Array.isArray(item?.scheduleHistory) ? item.scheduleHistory : [];
    if (history.length === 0 || !isoDate || typeof isoDate !== "string") {
      return { daysOfWeek: baseDays, startTime: baseTimes.startTime, endTime: baseTimes.endTime };
    }
    let chosen = history[0];
    for (const snap of history) {
      if (snap.effectiveFrom <= isoDate) chosen = snap;
      else break;
    }
    return {
      daysOfWeek: normalizeDaysOfWeek(chosen.daysOfWeek),
      startTime: chosen.startTime || "",
      endTime: chosen.startTime ? chosen.endTime || "" : ""
    };
  }
  __name(resolveScheduleForDate, "resolveScheduleForDate");
  function isItemActiveOnDate(item, isoDate = null) {
    if (!item) return false;
    if (!isoDate || typeof isoDate !== "string") return item.active !== false;
    if (item.createdAt && ISO_DATE_RE.test(item.createdAt) && isoDate < item.createdAt) return false;
    if (item.active === false) {
      if (item.archivedAt && ISO_DATE_RE.test(item.archivedAt)) {
        return isoDate < item.archivedAt;
      }
      return false;
    }
    return true;
  }
  __name(isItemActiveOnDate, "isItemActiveOnDate");
  function isHabitActiveOnDate(habit, isoDate = null) {
    return isItemActiveOnDate(habit, isoDate);
  }
  __name(isHabitActiveOnDate, "isHabitActiveOnDate");
  function isPeriodActiveOnDate(period, isoDate = null) {
    return isItemActiveOnDate(period, isoDate);
  }
  __name(isPeriodActiveOnDate, "isPeriodActiveOnDate");
  function applyScheduleSnapshot(item, nextSchedule, effectiveFrom = null) {
    const prevDays = normalizeDaysOfWeek(item.daysOfWeek);
    const prevTimes = parseTimeRangeParts(item);
    const nextDays = normalizeDaysOfWeek(nextSchedule.daysOfWeek ?? prevDays);
    const nextStart = nextSchedule.startTime !== void 0 ? nextSchedule.startTime : prevTimes.startTime;
    const nextEnd = nextStart ? nextSchedule.endTime !== void 0 ? nextSchedule.endTime : prevTimes.endTime : "";
    const eff = typeof effectiveFrom === "string" && ISO_DATE_RE.test(effectiveFrom.trim()) ? effectiveFrom.trim() : "";
    if (eff) {
      const history = normalizeScheduleHistory(item.scheduleHistory, { daysOfWeek: prevDays });
      if (history.length === 0) {
        const baselineDate = typeof item.createdAt === "string" && ISO_DATE_RE.test(item.createdAt) && item.createdAt < eff ? item.createdAt : "1970-01-01";
        history.push({
          effectiveFrom: baselineDate,
          daysOfWeek: prevDays,
          startTime: prevTimes.startTime,
          endTime: prevTimes.endTime
        });
      }
      const filtered = history.filter((s) => s.effectiveFrom !== eff);
      filtered.push({
        effectiveFrom: eff,
        daysOfWeek: nextDays,
        startTime: nextStart,
        endTime: nextEnd
      });
      filtered.sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
      item.scheduleHistory = filtered;
      const latest = filtered[filtered.length - 1];
      item.daysOfWeek = [...latest.daysOfWeek];
      item.startTime = latest.startTime;
      item.endTime = latest.endTime;
    } else {
      item.daysOfWeek = nextDays;
      item.startTime = nextStart;
      item.endTime = nextEnd;
      if (Array.isArray(item.scheduleHistory) && item.scheduleHistory.length > 0) {
        const last = item.scheduleHistory[item.scheduleHistory.length - 1];
        last.daysOfWeek = [...nextDays];
        last.startTime = nextStart;
        last.endTime = nextEnd;
      }
    }
  }
  __name(applyScheduleSnapshot, "applyScheduleSnapshot");
  function isItemScheduledForDate(item, isoDate, catalog, kind) {
    if (!isoDate || typeof isoDate !== "string") return true;
    const resolved = resolveScheduleForDate(item, isoDate);
    const days = resolved.daysOfWeek;
    if (Array.isArray(days) && days.length > 0 && days.length < 7) {
      const [y, m, d] = isoDate.split("-").map(Number);
      if (y && m && d) {
        const dow = new Date(y, m - 1, d, 12, 0, 0).getDay();
        if (!days.includes(dow)) return false;
      }
    }
    if (kind === "period" ? isPeriodInOffPeriod(item, isoDate, catalog) : isHabitInOffPeriod(item, isoDate, catalog)) {
      return false;
    }
    return true;
  }
  __name(isItemScheduledForDate, "isItemScheduledForDate");
  function isPeriodScheduledForDate(period, isoDate, catalog = null) {
    return isItemScheduledForDate(period, isoDate, catalog, "period");
  }
  __name(isPeriodScheduledForDate, "isPeriodScheduledForDate");
  function isHabitScheduledForDate(habit, isoDate, catalog = null, entry = null) {
    if (!isoDate || typeof isoDate !== "string") return true;
    if (Array.isArray(entry?.skippedHabits) && habit?.id && entry.skippedHabits.includes(habit.id)) {
      return false;
    }
    if (Array.isArray(entry?.extraHabits) && habit?.id && entry.extraHabits.includes(habit.id)) {
      return true;
    }
    return isItemScheduledForDate(habit, isoDate, catalog, "habit");
  }
  __name(isHabitScheduledForDate, "isHabitScheduledForDate");
  function normalizeWeeklyTarget(val) {
    const num = Number(val);
    if (!Number.isInteger(num) || num < 1 || num > 7) return null;
    return num;
  }
  __name(normalizeWeeklyTarget, "normalizeWeeklyTarget");
  function formatScheduleLabel(daysOfWeek, weeklyTarget = null) {
    const wt = normalizeWeeklyTarget(weeklyTarget);
    if (wt && wt < 7) return `${wt}\xD7 / week`;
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
  function parseTimeRangeParts(item) {
    let startTime = typeof item?.startTime === "string" ? item.startTime.trim() : "";
    let endTime = typeof item?.endTime === "string" ? item.endTime.trim() : "";
    if (!startTime && !endTime && typeof item?.time === "string" && item.time.trim()) {
      const raw = item.time.trim();
      const parts = raw.split(/\s*[-–—]\s*/);
      startTime = (parts[0] || "").trim();
      endTime = (parts[1] || "").trim();
    }
    if (!startTime) endTime = "";
    return { startTime, endTime };
  }
  __name(parseTimeRangeParts, "parseTimeRangeParts");
  function formatHabitTimeRange(item) {
    const { startTime, endTime } = parseTimeRangeParts(item);
    if (startTime && endTime) return `${startTime}\u2013${endTime}`;
    return startTime || endTime || "";
  }
  __name(formatHabitTimeRange, "formatHabitTimeRange");
  function normalizeQuitStartDate(raw) {
    if (typeof raw === "string" && raw.trim()) {
      const s = raw.trim();
      const isoMatch = s.match(/^(\d{4}-\d{2}-\d{2})/);
      if (isoMatch) return isoMatch[1];
      const parsed = new Date(s);
      if (!Number.isNaN(parsed.getTime())) return getLocalIsoDate(parsed);
    }
    return getLocalIsoDate();
  }
  __name(normalizeQuitStartDate, "normalizeQuitStartDate");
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
      const { startTime: pStart, endTime: pEnd } = parseTimeRangeParts(p);
      const pTimeStr = pStart && pEnd ? `${pStart}\u2013${pEnd}` : pStart || pEnd || "";
      const periodObj = {
        id,
        name,
        icon: normalizeIcon(p.icon, "ti-clock"),
        color,
        daysOfWeek: normalizeDaysOfWeek(p.daysOfWeek),
        startTime: pStart,
        endTime: pEnd,
        time: pTimeStr,
        active: p.active !== false,
        order: typeof p.order === "number" && Number.isFinite(p.order) ? p.order : i,
        createdAt: typeof p.createdAt === "string" ? p.createdAt : null,
        archivedAt: typeof p.archivedAt === "string" ? p.archivedAt : null
      };
      const pHist = normalizeScheduleHistory(p.scheduleHistory, { daysOfWeek: periodObj.daysOfWeek });
      if (pHist.length > 0) periodObj.scheduleHistory = pHist;
      periods.push(periodObj);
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
  var SIDEBAR_SHORTCUTS = [
    {
      id: "tracker",
      label: "Tracker",
      icon: "ti-checkbox",
      tooltip: "Open Habit Tracker",
      description: "Open today\u2019s habits, activities, and memory popup."
    },
    {
      id: "planner",
      label: "Planner",
      icon: "ti-calendar-event",
      tooltip: "Open Planner",
      description: "Open the Daily / 3-Day / Week / Month planner."
    },
    {
      id: "reports",
      label: "Reports",
      icon: "ti-chart-bar",
      tooltip: "Open Habit Reports",
      description: "View streaks, heatmaps, charts, and archived history."
    }
  ];
  var DEFAULT_PLANNER_JOURNAL_TAGS = [
    { id: "log", tag: "#log", icon: "ti-notebook", color: "purple", enabled: true },
    { id: "logs", tag: "#logs", icon: "ti-notebook", color: "purple", enabled: true }
  ];
  function normalizeJournalTagValue(raw) {
    if (typeof raw !== "string") return "";
    const cleaned = raw.trim().replace(/^#+/, "").split(/[\s,;#]+/)[0] || "";
    return cleaned ? `#${cleaned}` : "";
  }
  __name(normalizeJournalTagValue, "normalizeJournalTagValue");
  function normalizePlannerJournalTags(raw) {
    if (raw === void 0) {
      return DEFAULT_PLANNER_JOURNAL_TAGS.map((t) => ({ ...t }));
    }
    if (!Array.isArray(raw)) return [];
    const seenIds = /* @__PURE__ */ new Set();
    const seenTags = /* @__PURE__ */ new Set();
    const out = [];
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      const tag = normalizeJournalTagValue(item.tag);
      if (!tag) continue;
      const key = tag.toLowerCase();
      if (seenTags.has(key)) continue;
      seenTags.add(key);
      const id = generateUniqueId(item.id || tag.slice(1), seenIds, "jtag");
      seenIds.add(id);
      out.push({
        id,
        tag,
        icon: typeof item.icon === "string" && item.icon.trim() ? item.icon.trim() : "ti-notebook",
        color: OPTION_COLORS.includes(item.color) ? item.color : "purple",
        enabled: item.enabled !== false
      });
    }
    return out;
  }
  __name(normalizePlannerJournalTags, "normalizePlannerJournalTags");
  function normalizeSidebarShortcuts(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const out = {};
    for (const item of SIDEBAR_SHORTCUTS) {
      out[item.id] = src[item.id] !== false;
    }
    return out;
  }
  __name(normalizeSidebarShortcuts, "normalizeSidebarShortcuts");
  function setSidebarShortcutEnabled(catalog, shortcutId, enabled) {
    const next = normalizeCatalog(catalog);
    if (!SIDEBAR_SHORTCUTS.some((item) => item.id === shortcutId)) return next;
    next.sidebarShortcuts[shortcutId] = Boolean(enabled);
    return next;
  }
  __name(setSidebarShortcutEnabled, "setSidebarShortcutEnabled");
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
      const { startTime: hStart, endTime: hEnd } = parseTimeRangeParts(h);
      const normalized = {
        id,
        groupId,
        name,
        icon: normalizeIcon(h.icon, "ti-circle"),
        color,
        type,
        daysOfWeek: normalizeDaysOfWeek(h.daysOfWeek),
        weeklyTarget: normalizeWeeklyTarget(h.weeklyTarget),
        startTime: hStart,
        endTime: hEnd,
        active: h.active !== false,
        order: typeof h.order === "number" && Number.isFinite(h.order) ? h.order : i,
        createdAt: typeof h.createdAt === "string" ? h.createdAt : null,
        archivedAt: typeof h.archivedAt === "string" ? h.archivedAt : null
      };
      const hHist = normalizeScheduleHistory(h.scheduleHistory, { daysOfWeek: normalized.daysOfWeek });
      if (hHist.length > 0) normalized.scheduleHistory = hHist;
      if (type === "number") {
        const targetNum = Number(h.target);
        if (Number.isFinite(targetNum) && targetNum > 0) normalized.target = targetNum;
        if (typeof h.unit === "string" && h.unit.trim()) normalized.unit = h.unit.trim();
      }
      if (type === "quit") {
        normalized.quitStartedAt = normalizeQuitStartDate(h.quitStartedAt);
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
        const periodIds = scope === "selected" && Array.isArray(item.periodIds) ? [...new Set(item.periodIds.filter((pid) => typeof pid === "string" && pid.trim()))] : [];
        result.push({ id, name, startDate, endDate, scope, habitIds: habitIds2, periodIds });
      }
      result.sort((a, b) => a.startDate.localeCompare(b.startDate) || a.endDate.localeCompare(b.endDate));
      return result;
    }
    __name(normalizeOffPeriods, "normalizeOffPeriods");
    function normalizeCalendarSource(src2) {
      if (!src2 || typeof src2 !== "object") return null;
      return {
        collectionGuid: typeof src2.collectionGuid === "string" ? src2.collectionGuid.trim() : "",
        dateFieldId: typeof src2.dateFieldId === "string" ? src2.dateFieldId.trim() : "",
        colorFieldId: typeof src2.colorFieldId === "string" ? src2.colorFieldId.trim() : "",
        defaultColor: OPTION_COLORS.includes(src2.defaultColor) ? src2.defaultColor : "blue",
        enabled: src2.enabled !== false
      };
    }
    __name(normalizeCalendarSource, "normalizeCalendarSource");
    function normalizeCalendarIntegration(raw2) {
      const src2 = raw2 && typeof raw2 === "object" ? raw2 : {};
      let sources = [];
      if (Array.isArray(src2.sources)) {
        const seen = /* @__PURE__ */ new Set();
        for (const item of src2.sources) {
          const norm = normalizeCalendarSource(item);
          if (!norm) continue;
          const key = `${norm.collectionGuid}|${norm.dateFieldId}`;
          if (seen.has(key)) continue;
          seen.add(key);
          sources.push(norm);
        }
      }
      if (sources.length === 0) {
        sources = [{
          collectionGuid: typeof src2.collectionGuid === "string" ? src2.collectionGuid.trim() : "",
          dateFieldId: typeof src2.dateFieldId === "string" ? src2.dateFieldId.trim() : "",
          colorFieldId: typeof src2.colorFieldId === "string" ? src2.colorFieldId.trim() : "",
          enabled: true
        }];
      }
      return {
        enabled: src2.enabled !== false,
        collectionGuid: sources[0]?.collectionGuid || "",
        dateFieldId: sources[0]?.dateFieldId || "",
        colorFieldId: sources[0]?.colorFieldId || "",
        sources,
        journalTagsEnabled: src2.journalTagsEnabled !== false,
        journalTags: normalizePlannerJournalTags(src2.journalTags)
      };
    }
    __name(normalizeCalendarIntegration, "normalizeCalendarIntegration");
    return {
      version: 1,
      groups,
      habits,
      activities: normalizeActivitiesConfig(src.activities),
      offPeriods: normalizeOffPeriods(src.offPeriods),
      calendarIntegration: normalizeCalendarIntegration(src.calendarIntegration),
      sidebarShortcuts: normalizeSidebarShortcuts(src.sidebarShortcuts)
    };
  }
  __name(normalizeCatalog, "normalizeCatalog");
  function parseDailyEntry(rawText) {
    const empty = { v: 1, values: {}, activities: {}, memory: "", extraHabits: [], skippedHabits: [] };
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
        const skippedHabits = Array.isArray(parsed.skippedHabits) ? [...new Set(parsed.skippedHabits.filter((id) => typeof id === "string" && id.trim().length > 0))] : [];
        return { v: 1, values, activities, memory, extraHabits, skippedHabits };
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
    const cleanSkippedHabits = Array.isArray(entry?.skippedHabits) ? [...new Set(entry.skippedHabits.filter((id) => typeof id === "string" && id.trim().length > 0))] : [];
    const hasValues = Object.keys(cleanValues).length > 0;
    const hasActivities = Object.keys(cleanActivities).length > 0;
    if (!hasValues && !hasActivities && !memory && cleanExtraHabits.length === 0 && cleanSkippedHabits.length === 0) return "";
    const payload = { v: 1, values: cleanValues };
    if (hasActivities) payload.activities = cleanActivities;
    if (memory) payload.memory = memory;
    if (cleanExtraHabits.length > 0) payload.extraHabits = cleanExtraHabits;
    if (cleanSkippedHabits.length > 0) payload.skippedHabits = cleanSkippedHabits;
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
  function isHabitCompleted(habit, value, dayIso = null, todayIso = getLocalIsoDate()) {
    if (habit?.type === "quit") {
      if (dayIso && typeof dayIso === "string") {
        const startIso = normalizeQuitStartDate(habit.quitStartedAt);
        if (dayIso < startIso || dayIso > todayIso) return false;
      }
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
  function formatQuitDaysSummary(cleanDays, targetDays = 0) {
    const days = Math.max(0, Math.floor(Number(cleanDays) || 0));
    const target = Number(targetDays) > 0 ? Math.floor(Number(targetDays)) : 0;
    const label = target > 0 ? `${days} / ${target}d` : `${days}d`;
    const goal = target > 0 ? target : days < 7 ? 7 : days < 30 ? 30 : days < 90 ? 90 : 365;
    const pct = Math.min(100, Math.round(days / Math.max(1, goal) * 100));
    return { days, label, pct };
  }
  __name(formatQuitDaysSummary, "formatQuitDaysSummary");
  function resetQuitHabit(catalog, habitId, atIso = getLocalIsoDate()) {
    const next = normalizeCatalog(catalog);
    const habit = next.habits.find((h) => h.id === habitId);
    if (!habit || habit.type !== "quit") return next;
    habit.quitStartedAt = normalizeQuitStartDate(atIso);
    return next;
  }
  __name(resetQuitHabit, "resetQuitHabit");
  function getVisibleGroupsForDay(catalog, values = {}, dayIso = null, extraHabits = [], skippedHabits = []) {
    const cleanSkipped = Array.isArray(skippedHabits) ? skippedHabits : [];
    const entry = {
      extraHabits: Array.isArray(extraHabits) ? extraHabits : [],
      skippedHabits: cleanSkipped
    };
    const byGroup = /* @__PURE__ */ new Map();
    for (const g of catalog.groups) {
      byGroup.set(g.id, []);
    }
    for (const habit of catalog.habits) {
      const val = values[habit.id];
      const isSkipped = cleanSkipped.includes(habit.id);
      const scheduled = isHabitScheduledForDate(habit, dayIso, catalog, entry);
      const isVisible = habit.active && (scheduled || isSkipped) || hasRecordedValue(habit, val);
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
  function getUnscheduledActiveHabitsForDay(catalog, values = {}, dayIso = null, extraHabits = [], skippedHabits = []) {
    const cleanSkipped = Array.isArray(skippedHabits) ? skippedHabits : [];
    const entry = {
      extraHabits: Array.isArray(extraHabits) ? extraHabits : [],
      skippedHabits: cleanSkipped
    };
    return (catalog?.habits || []).filter((habit) => {
      if (!habit.active) return false;
      if (cleanSkipped.includes(habit.id)) return false;
      if (isHabitScheduledForDate(habit, dayIso, catalog, entry)) return false;
      if (hasRecordedValue(habit, values[habit.id])) return false;
      return true;
    }).sort((a, b) => a.order - b.order);
  }
  __name(getUnscheduledActiveHabitsForDay, "getUnscheduledActiveHabitsForDay");
  function computeDayProgress(catalog, values = {}, dayIso = null, extraHabits = [], skippedHabits = []) {
    const entry = {
      extraHabits: Array.isArray(extraHabits) ? extraHabits : [],
      skippedHabits: Array.isArray(skippedHabits) ? skippedHabits : []
    };
    const todayIso = getLocalIsoDate();
    let done = 0;
    let total = 0;
    for (const habit of catalog.habits) {
      const isActiveDay = dayIso ? isHabitActiveOnDate(habit, dayIso) : habit.active;
      if (!isActiveDay || !isHabitScheduledForDate(habit, dayIso, catalog, entry)) continue;
      if (habit.type === "quit" && dayIso) {
        const startIso = normalizeQuitStartDate(habit.quitStartedAt);
        if (dayIso < startIso || dayIso > todayIso) continue;
      }
      total++;
      if (isHabitCompleted(habit, values[habit.id], dayIso, todayIso)) done++;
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
    const { startTime, endTime } = parseTimeRangeParts(input);
    const habit = {
      id,
      groupId,
      name,
      icon: normalizeIcon(input.icon, "ti-circle"),
      color: OPTION_COLORS.includes(input.color) ? input.color : OPTION_COLORS[next.habits.length % OPTION_COLORS.length],
      type,
      daysOfWeek: normalizeDaysOfWeek(input.daysOfWeek),
      weeklyTarget: normalizeWeeklyTarget(input.weeklyTarget),
      startTime,
      endTime,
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
      habit.quitStartedAt = normalizeQuitStartDate(input.quitStartedAt);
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
  function patchItemSchedule(item, patch) {
    if (patch.removeScheduleFrom && Array.isArray(item.scheduleHistory)) {
      item.scheduleHistory = item.scheduleHistory.filter((s) => s.effectiveFrom !== patch.removeScheduleFrom);
      if (item.scheduleHistory.length > 0) {
        const latest = item.scheduleHistory[item.scheduleHistory.length - 1];
        item.daysOfWeek = [...latest.daysOfWeek];
        item.startTime = latest.startTime;
        item.endTime = latest.endTime;
      }
    }
    const hasSchedulePatch = Array.isArray(patch.daysOfWeek) || patch.startTime !== void 0 || patch.endTime !== void 0 || patch.time !== void 0;
    if (hasSchedulePatch) {
      let nextStart = patch.startTime !== void 0 ? typeof patch.startTime === "string" ? patch.startTime.trim() : "" : item.startTime;
      let nextEnd = patch.endTime !== void 0 ? typeof patch.endTime === "string" ? patch.endTime.trim() : "" : item.endTime;
      if (patch.time !== void 0 && patch.startTime === void 0 && patch.endTime === void 0) {
        const parsed = parseTimeRangeParts(patch);
        nextStart = parsed.startTime;
        nextEnd = parsed.endTime;
      }
      if (!nextStart) nextEnd = "";
      applyScheduleSnapshot(item, {
        daysOfWeek: Array.isArray(patch.daysOfWeek) ? patch.daysOfWeek : item.daysOfWeek,
        startTime: nextStart,
        endTime: nextEnd
      }, patch.effectiveFrom || null);
    }
  }
  __name(patchItemSchedule, "patchItemSchedule");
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
    patchItemSchedule(habit, patch);
    if (patch.weeklyTarget !== void 0) {
      habit.weeklyTarget = normalizeWeeklyTarget(patch.weeklyTarget);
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
      if (patch.quitStartedAt !== void 0) {
        habit.quitStartedAt = normalizeQuitStartDate(patch.quitStartedAt);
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
  function getVisiblePeriodsForDay(catalog, activitiesMap = {}, dayIso = null, includeUnscheduled = false) {
    const periods = catalog?.activities?.periods || [];
    return periods.filter((p) => {
      const hasRecorded = Array.isArray(activitiesMap[p.id]) && activitiesMap[p.id].length > 0;
      if (hasRecorded) return true;
      if (!p.active) return false;
      if (includeUnscheduled) return true;
      return isPeriodScheduledForDate(p, dayIso, catalog);
    }).sort((a, b) => a.order - b.order);
  }
  __name(getVisiblePeriodsForDay, "getVisiblePeriodsForDay");
  function computeActivitiesProgress(catalog, activitiesMap = {}, dayIso = null) {
    const periods = catalog?.activities?.periods || [];
    let filled = 0;
    let total = 0;
    for (const p of periods) {
      const isActiveDay = dayIso ? isPeriodActiveOnDate(p, dayIso) : p.active;
      if (!isActiveDay || !isPeriodScheduledForDate(p, dayIso, catalog)) continue;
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
    const { startTime, endTime } = parseTimeRangeParts(input);
    const timeStr = startTime && endTime ? `${startTime}\u2013${endTime}` : startTime || endTime || "";
    next.activities.periods.push({
      id,
      name,
      icon: normalizeIcon(input.icon, "ti-clock"),
      color,
      daysOfWeek: normalizeDaysOfWeek(input.daysOfWeek),
      startTime,
      endTime,
      time: timeStr,
      active: true,
      order: next.activities.periods.length,
      createdAt: getLocalIsoDate(),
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
    patchItemSchedule(period, patch);
    period.time = formatHabitTimeRange(period);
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
  function addOffPeriod(catalog, { name, startDate, endDate, scope = "all", habitIds = [], periodIds = [] }) {
    const next = normalizeCatalog(catalog);
    const cleanName = String(name || "").trim() || "Time Off";
    const id = generateUniqueId(cleanName, (next.offPeriods || []).map((p) => p.id), "off");
    const updated = normalizeCatalog({
      ...next,
      offPeriods: [
        ...next.offPeriods || [],
        { id, name: cleanName, startDate, endDate, scope, habitIds, periodIds }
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
  function updateCalendarIntegration(catalog, patch) {
    const next = normalizeCatalog(catalog);
    return normalizeCatalog({
      ...next,
      calendarIntegration: {
        ...next.calendarIntegration,
        ...patch && typeof patch === "object" ? patch : {}
      }
    });
  }
  __name(updateCalendarIntegration, "updateCalendarIntegration");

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
  var CHECK_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.4 6.3L4.9 8.8L9.6 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var PLUS_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M6 2.5v7M2.5 6h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var GRIP_SVG = '<svg viewBox="0 0 12 16" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="3.5" r="1.15"/><circle cx="8.5" cy="3.5" r="1.15"/><circle cx="3.5" cy="8" r="1.15"/><circle cx="8.5" cy="8" r="1.15"/><circle cx="3.5" cy="12.5" r="1.15"/><circle cx="8.5" cy="12.5" r="1.15"/></svg>';
  function createCheckbox({ checked = false, label = "", className = "", onChange } = {}) {
    let isChecked = Boolean(checked);
    const el = document.createElement("button");
    el.type = "button";
    el.className = `tui-check${isChecked ? " is-checked" : ""}${className ? ` ${className}` : ""}`;
    el.setAttribute("role", "checkbox");
    el.setAttribute("aria-checked", String(isChecked));
    if (label) el.setAttribute("aria-label", label);
    el.innerHTML = CHECK_SVG;
    const setChecked = /* @__PURE__ */ __name((next) => {
      isChecked = Boolean(next);
      el.classList.toggle("is-checked", isChecked);
      el.setAttribute("aria-checked", String(isChecked));
    }, "setChecked");
    if (typeof onChange === "function") {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setChecked(!isChecked);
        onChange(isChecked, ev);
      });
    }
    return { el, isChecked: /* @__PURE__ */ __name(() => isChecked, "isChecked"), setChecked };
  }
  __name(createCheckbox, "createCheckbox");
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
  function createColorPicker({ value = "blue", colors = DEFAULT_ENUM_COLORS, onChange, title = "Change color" }) {
    let current = colors.includes(value) ? value : colors[0];
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "tui-color-swatch-btn";
    trigger.title = title;
    trigger.setAttribute("aria-label", title);
    const applySwatch = /* @__PURE__ */ __name(() => {
      trigger.dataset.color = current;
    }, "applySwatch");
    applySwatch();
    trigger.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const pop = document.createElement("div");
      pop.className = "tui-popover tui-color-popover";
      const grid = document.createElement("div");
      grid.className = "tui-color-grid";
      for (const c of colors) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = `tui-color-dot${c === current ? " is-selected" : ""}`;
        dot.dataset.color = c;
        dot.title = c;
        dot.setAttribute("aria-label", c);
        dot.addEventListener("click", (clickEv) => {
          clickEv.preventDefault();
          clickEv.stopPropagation();
          const changed = c !== current;
          current = c;
          applySwatch();
          closeActivePopover();
          if (changed && typeof onChange === "function") onChange(current);
        });
        grid.appendChild(dot);
      }
      pop.appendChild(grid);
      mountPopover(pop, trigger, { minWidth: 168 });
    });
    return {
      el: trigger,
      getValue: /* @__PURE__ */ __name(() => current, "getValue"),
      setValue: /* @__PURE__ */ __name((c) => {
        if (colors.includes(c)) {
          current = c;
          applySwatch();
        }
      }, "setValue")
    };
  }
  __name(createColorPicker, "createColorPicker");
  function createCalendarGrid({
    initialYear,
    initialMonth,
    stopPropagation = false,
    getDayState,
    onDayClick,
    onDayHover = null,
    onGridLeave = null,
    onJumpToday
  }) {
    let viewYear = initialYear;
    let viewMonth = initialMonth;
    let viewMode = "days";
    const head = document.createElement("div");
    head.className = "tui-dt-head";
    const monthLabel = document.createElement("button");
    monthLabel.type = "button";
    monthLabel.className = "tui-dt-month";
    monthLabel.title = "Select year";
    const navBtns = document.createElement("div");
    navBtns.className = "tui-dt-nav-btns";
    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "tui-dt-nav-dot";
    prevBtn.title = "Previous month";
    prevBtn.innerHTML = '<i class="ti ti-chevron-left" aria-hidden="true"></i>';
    const todayDotBtn = document.createElement("button");
    todayDotBtn.type = "button";
    todayDotBtn.className = "tui-dt-nav-dot";
    todayDotBtn.title = "Jump to today";
    todayDotBtn.innerHTML = '<i class="ti ti-circle" aria-hidden="true"></i>';
    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "tui-dt-nav-dot";
    nextBtn.title = "Next month";
    nextBtn.innerHTML = '<i class="ti ti-chevron-right" aria-hidden="true"></i>';
    navBtns.append(prevBtn, todayDotBtn, nextBtn);
    head.append(monthLabel, navBtns);
    const weekdays = document.createElement("div");
    weekdays.className = "tui-dt-weekdays";
    for (const wd of ["M", "T", "W", "T", "F", "S", "S"]) {
      const w = document.createElement("span");
      w.className = "tui-dt-weekday";
      w.textContent = wd;
      weekdays.appendChild(w);
    }
    const grid = document.createElement("div");
    grid.className = "tui-dt-grid";
    const stop = /* @__PURE__ */ __name((e) => {
      if (stopPropagation) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, "stop");
    const render = /* @__PURE__ */ __name(() => {
      const firstOfMonth = new Date(viewYear, viewMonth, 1);
      monthLabel.textContent = firstOfMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      grid.innerHTML = "";
      if (viewMode === "years") {
        weekdays.style.display = "none";
        grid.className = "tui-dt-year-grid";
        const startYear = Math.floor((viewYear - 1) / 30) * 30 + 1;
        for (let y = startYear; y < startYear + 30; y++) {
          const yBtn = document.createElement("button");
          yBtn.type = "button";
          yBtn.className = `tui-dt-year${y === viewYear ? " is-selected" : ""}`;
          yBtn.textContent = String(y);
          yBtn.addEventListener("click", (e) => {
            stop(e);
            viewYear = y;
            viewMode = "days";
            render();
          });
          grid.appendChild(yBtn);
        }
        return;
      }
      weekdays.style.display = "grid";
      grid.className = "tui-dt-grid";
      const today = /* @__PURE__ */ new Date();
      const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
      const startCell = new Date(viewYear, viewMonth, 1 - mondayOffset);
      for (let i = 0; i < 42; i++) {
        const cellDate = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i);
        const state = getDayState(cellDate, { viewYear, viewMonth, today }) || {};
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `tui-dt-day${state.outside ? " is-outside" : ""}${state.today ? " is-today" : ""}${state.inRange ? " is-in-range" : ""}${state.selected ? " is-selected" : ""}${state.disabled ? " is-disabled" : ""}`;
        if (state.key) btn.dataset.dayKey = state.key;
        btn.textContent = String(cellDate.getDate());
        if (typeof onDayHover === "function" && state.key) {
          btn.addEventListener("mouseenter", () => onDayHover(state.key));
        }
        btn.addEventListener("click", (e) => {
          stop(e);
          if (state.disabled) return;
          onDayClick(cellDate, state);
        });
        grid.appendChild(btn);
      }
    }, "render");
    if (typeof onGridLeave === "function") {
      grid.addEventListener("mouseleave", () => onGridLeave());
    }
    monthLabel.addEventListener("click", (e) => {
      stop(e);
      viewMode = viewMode === "years" ? "days" : "years";
      render();
    });
    prevBtn.addEventListener("click", (e) => {
      stop(e);
      if (viewMode === "years") viewYear -= 30;
      else {
        viewMonth--;
        if (viewMonth < 0) {
          viewMonth = 11;
          viewYear--;
        }
      }
      render();
    });
    nextBtn.addEventListener("click", (e) => {
      stop(e);
      if (viewMode === "years") viewYear += 30;
      else {
        viewMonth++;
        if (viewMonth > 11) {
          viewMonth = 0;
          viewYear++;
        }
      }
      render();
    });
    todayDotBtn.addEventListener("click", (e) => {
      stop(e);
      viewMode = "days";
      const now = /* @__PURE__ */ new Date();
      viewYear = now.getFullYear();
      viewMonth = now.getMonth();
      if (typeof onJumpToday === "function") onJumpToday(now);
      else render();
    });
    return {
      head,
      weekdays,
      grid,
      render,
      setView: /* @__PURE__ */ __name((year, month, mode = "days") => {
        viewYear = year;
        viewMonth = month;
        if (mode) viewMode = mode;
      }, "setView"),
      getViewMode: /* @__PURE__ */ __name(() => viewMode, "getViewMode")
    };
  }
  __name(createCalendarGrid, "createCalendarGrid");
  function parseLocalDate(v) {
    if (v instanceof Date) return Number.isNaN(v.getTime()) ? /* @__PURE__ */ new Date() : new Date(v.getTime());
    if (typeof v === "string") {
      const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
      const d = v ? new Date(v) : /* @__PURE__ */ new Date();
      return Number.isNaN(d.getTime()) ? /* @__PURE__ */ new Date() : d;
    }
    return /* @__PURE__ */ new Date();
  }
  __name(parseLocalDate, "parseLocalDate");
  function formatLocalIso(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  __name(formatLocalIso, "formatLocalIso");
  function isSameDay(a, b) {
    return Boolean(a && b) && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }
  __name(isSameDay, "isSameDay");
  function createDateTimePicker({
    value = "",
    endValue = null,
    title = "Choose date & time",
    includeTime = true,
    allowTimeToggle = includeTime,
    allowRange = false,
    showFooter = allowRange || allowTimeToggle,
    onChange
  } = {}) {
    const parseDate = parseLocalDate;
    const sameDay = isSameDay;
    const dayKey = /* @__PURE__ */ __name((d) => d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(), "dayKey");
    const pad2 = /* @__PURE__ */ __name((n) => String(n).padStart(2, "0"), "pad2");
    const formatShortDate = /* @__PURE__ */ __name((d) => {
      const weekday = d.toLocaleDateString("en-US", { weekday: "short" });
      const month = d.toLocaleDateString("en-US", { month: "short" });
      const nowYear = (/* @__PURE__ */ new Date()).getFullYear();
      const yearPart = d.getFullYear() !== nowYear ? ` ${d.getFullYear()}` : "";
      return `${weekday} ${month} ${d.getDate()}${yearPart}`;
    }, "formatShortDate");
    const formatDisplay = /* @__PURE__ */ __name((s, e, withTime) => {
      const sTime = withTime ? ` ${pad2(s.getHours())}:${pad2(s.getMinutes())}` : "";
      if (e && !sameDay(s, e)) {
        const eTime = withTime ? ` ${pad2(e.getHours())}:${pad2(e.getMinutes())}` : "";
        return `${formatShortDate(s)}${sTime} \u2013 ${formatShortDate(e)}${eTime}`;
      }
      return `${formatShortDate(s)}${sTime}`;
    }, "formatDisplay");
    const parseQuickDateText = /* @__PURE__ */ __name((raw, baseDate) => {
      let q = String(raw || "").trim().toLowerCase();
      if (!q) return null;
      const now = /* @__PURE__ */ new Date();
      let parsedTime = null;
      const timeMatch = q.match(/(?:^|\s)(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|(?:^|\s)(\d{1,2}):(\d{2})\b/);
      if (timeMatch) {
        if (timeMatch[3]) {
          let h = Number(timeMatch[1]);
          const m = Number(timeMatch[2] || 0);
          if (timeMatch[3] === "pm" && h < 12) h += 12;
          if (timeMatch[3] === "am" && h === 12) h = 0;
          if (h >= 0 && h <= 23 && m >= 0 && m <= 59) parsedTime = { h, m };
        } else {
          const h = Number(timeMatch[4]);
          const m = Number(timeMatch[5]);
          if (h >= 0 && h <= 23 && m >= 0 && m <= 59) parsedTime = { h, m };
        }
        q = q.replace(timeMatch[0], " ").trim();
      }
      const numWords = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
      const wordKeys = Object.keys(numWords).join("|");
      let d = null;
      const relMatch = q.match(new RegExp(`^(?:in\\s+)?(\\d+|${wordKeys})\\s+(day|days|week|weeks|month|months|year|years)$`));
      if (!q && parsedTime) {
        d = new Date(baseDate.getTime());
      } else if (q === "today" || q === "hoje") {
        d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (q === "tomorrow" || q === "amanha" || q === "amanh\xE3") {
        d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      } else if (q === "yesterday" || q === "ontem") {
        d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      } else if (relMatch) {
        const count = /^\d+$/.test(relMatch[1]) ? Number(relMatch[1]) : numWords[relMatch[1]];
        const unit = relMatch[2];
        d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (unit.startsWith("day")) d.setDate(d.getDate() + count);
        else if (unit.startsWith("week")) d.setDate(d.getDate() + count * 7);
        else if (unit.startsWith("month")) d.setMonth(d.getMonth() + count);
        else if (unit.startsWith("year")) d.setFullYear(d.getFullYear() + count);
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(q)) {
        const [y, m, day] = q.split("-").map(Number);
        d = new Date(y, m - 1, day);
      } else {
        const weekdays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
        const shortDays = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
        const wdClean = q.replace(/^next\s+/, "");
        const wdIdx = weekdays.findIndex((w, idx) => w === wdClean || shortDays[idx] === wdClean);
        if (wdIdx !== -1) {
          const diff = (wdIdx - now.getDay() + 7) % 7 || 7;
          d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
        } else {
          const months = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
          const shortMonths = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
          const mOnly = q.match(/^([a-z]+)(?:\s+(\d{1,2}))?(?:[,\s]+(\d{4}))?$/);
          if (mOnly) {
            const mIdx = months.findIndex((m, idx) => m === mOnly[1] || shortMonths[idx] === mOnly[1]);
            if (mIdx !== -1) {
              const dayNum = mOnly[2] ? Math.max(1, Math.min(31, Number(mOnly[2]))) : 1;
              let yr = mOnly[3] ? Number(mOnly[3]) : now.getFullYear();
              if (!mOnly[3]) {
                const cand = new Date(yr, mIdx, dayNum);
                if (cand < new Date(now.getFullYear(), now.getMonth(), now.getDate())) yr++;
              }
              d = new Date(yr, mIdx, dayNum);
            }
          }
          if (!d) {
            const parsed = new Date(raw);
            if (!Number.isNaN(parsed.getTime())) {
              if (parsed.getFullYear() < 2e3 && !/\b\d{4}\b/.test(q)) parsed.setFullYear(now.getFullYear());
              d = parsed;
            }
          }
        }
      }
      if (!d || Number.isNaN(d.getTime())) return null;
      d.setHours(
        parsedTime ? parsedTime.h : baseDate.getHours(),
        parsedTime ? parsedTime.m : baseDate.getMinutes(),
        0,
        0
      );
      return { date: d, hasTime: Boolean(parsedTime) };
    }, "parseQuickDateText");
    let startDate = parseDate(value);
    let hasEnd = Boolean(allowRange && endValue);
    let endDate = hasEnd ? parseDate(endValue) : null;
    let timeEnabled = Boolean(includeTime);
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
      const txt = formatDisplay(startDate, hasEnd ? endDate : null, timeEnabled);
      labelSpan.innerHTML = `<span class="tui-select-opt-icon"><i class="ti ti-calendar-event" aria-hidden="true"></i></span><span>${escapeHtml(txt)}</span>`;
    }, "renderTrigger");
    renderTrigger();
    const emitChange = /* @__PURE__ */ __name(() => {
      renderTrigger();
      if (typeof onChange === "function") {
        onChange(startDate.toISOString(), {
          start: startDate.toISOString(),
          end: hasEnd && endDate ? endDate.toISOString() : null,
          includeTime: timeEnabled
        });
      }
    }, "emitChange");
    trigger.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      let activeTab = "start";
      const getTargetDate = /* @__PURE__ */ __name(() => activeTab === "end" && hasEnd && endDate ? endDate : startDate, "getTargetDate");
      const pop = document.createElement("div");
      pop.className = "tui-popover tui-dt-popover";
      pop.setAttribute("role", "dialog");
      pop.setAttribute("aria-label", title);
      const quickInput = document.createElement("input");
      quickInput.type = "text";
      quickInput.className = "tui-dt-quick";
      quickInput.placeholder = "Try: today, Aug 1, monday 3pm";
      quickInput.setAttribute("aria-label", "Type a date");
      const tabsBar = document.createElement("div");
      tabsBar.className = "tui-dt-tabs";
      const startTab = document.createElement("button");
      startTab.type = "button";
      startTab.className = "tui-dt-tab";
      startTab.textContent = "Start";
      const endTab = document.createElement("button");
      endTab.type = "button";
      endTab.className = "tui-dt-tab";
      const endTabLabel = document.createElement("span");
      endTabLabel.textContent = "End";
      const endTabClose = document.createElement("span");
      endTabClose.className = "tui-dt-tab-x";
      endTabClose.title = "Remove end date";
      endTabClose.setAttribute("aria-label", "Remove end date");
      endTabClose.textContent = "\xD7";
      endTab.append(endTabLabel, endTabClose);
      tabsBar.append(startTab, endTab);
      const body = document.createElement("div");
      body.className = "tui-dt-body";
      const updateRangePreview = /* @__PURE__ */ __name((hoverKey) => {
        if (!allowRange || !hasEnd || cal.getViewMode() !== "days") return;
        const sKey = dayKey(startDate);
        const eKey = endDate ? dayKey(endDate) : sKey;
        let lo = sKey;
        let hi = eKey;
        if (hoverKey) {
          if (activeTab === "end") {
            if (hoverKey < sKey) {
              lo = sKey;
              hi = eKey;
            } else {
              lo = sKey;
              hi = hoverKey;
            }
          } else {
            lo = hoverKey > eKey ? eKey : hoverKey;
            hi = hoverKey > eKey ? hoverKey : eKey;
          }
        }
        for (const cellBtn of cal.grid.children) {
          const k = cellBtn.dataset.dayKey || "";
          cellBtn.classList.toggle("is-in-range", Boolean(k && k > lo && k < hi));
        }
      }, "updateRangePreview");
      const cal = createCalendarGrid({
        initialYear: getTargetDate().getFullYear(),
        initialMonth: getTargetDate().getMonth(),
        stopPropagation: true,
        getDayState: /* @__PURE__ */ __name((cellDate, { viewMonth, today }) => {
          const cKey = dayKey(cellDate);
          const sKey = dayKey(startDate);
          const eKey = hasEnd && endDate ? dayKey(endDate) : sKey;
          const isStart = cKey === sKey;
          const isEnd = hasEnd && endDate && cKey === eKey;
          return {
            key: cKey,
            outside: cellDate.getMonth() !== viewMonth,
            today: sameDay(cellDate, today),
            selected: isStart || isEnd,
            inRange: Boolean(hasEnd && endDate && cKey > sKey && cKey < eKey),
            disabled: Boolean(allowRange && hasEnd && activeTab === "end" && cKey < sKey)
          };
        }, "getDayState"),
        onDayHover: /* @__PURE__ */ __name((cKey) => updateRangePreview(cKey), "onDayHover"),
        onGridLeave: /* @__PURE__ */ __name(() => updateRangePreview(null), "onGridLeave"),
        onDayClick: /* @__PURE__ */ __name((cellDate) => {
          applyPickedDate(cellDate);
          if (!timeEnabled && !allowRange && !allowTimeToggle) {
            closeActivePopover({ restoreFocus: true });
          } else {
            renderAll();
          }
        }, "onDayClick"),
        onJumpToday: /* @__PURE__ */ __name((now) => {
          applyPickedDate(now, true, showFooter);
          renderAll();
        }, "onJumpToday")
      });
      const controls = document.createElement("div");
      controls.className = "tui-dt-controls";
      const timeToggleWrap = document.createElement("div");
      timeToggleWrap.className = "tui-dt-time-toggle";
      const timeSwitch = document.createElement("button");
      timeSwitch.type = "button";
      timeSwitch.className = "tui-switch";
      timeSwitch.setAttribute("role", "switch");
      timeSwitch.setAttribute("aria-label", "Set time");
      const timeSwitchThumb = document.createElement("span");
      timeSwitchThumb.className = "tui-switch-thumb";
      timeSwitch.appendChild(timeSwitchThumb);
      const timeLbl = document.createElement("span");
      timeLbl.textContent = "Set time";
      const timeFields = document.createElement("div");
      timeFields.className = "tui-dt-time-fields";
      const hourIn = document.createElement("input");
      hourIn.type = "text";
      hourIn.inputMode = "numeric";
      hourIn.maxLength = 2;
      hourIn.className = "tui-input tui-dt-time-input";
      hourIn.setAttribute("aria-label", "Hours");
      const colon = document.createElement("span");
      colon.textContent = ":";
      colon.style.color = "var(--text-muted)";
      const minIn = document.createElement("input");
      minIn.type = "text";
      minIn.inputMode = "numeric";
      minIn.maxLength = 2;
      minIn.className = "tui-input tui-dt-time-input";
      minIn.setAttribute("aria-label", "Minutes");
      timeFields.append(hourIn, colon, minIn);
      timeToggleWrap.append(timeSwitch, timeLbl, timeFields);
      const rangeBtn = document.createElement("button");
      rangeBtn.type = "button";
      rangeBtn.className = "tui-btn tui-btn-ghost";
      rangeBtn.style.height = "24px";
      rangeBtn.style.padding = "0 6px";
      rangeBtn.style.fontSize = "12px";
      controls.append(timeToggleWrap, rangeBtn);
      const summary = document.createElement("button");
      summary.type = "button";
      summary.className = "tui-dt-summary";
      const summaryLabel = document.createElement("span");
      summaryLabel.className = "tui-dt-summary-label";
      const okBtn = document.createElement("span");
      okBtn.className = "tui-dt-ok-btn";
      okBtn.textContent = "OK";
      summary.append(summaryLabel, okBtn);
      const syncTimeInputsFromTarget = /* @__PURE__ */ __name(() => {
        const target = getTargetDate();
        hourIn.value = pad2(target.getHours());
        minIn.value = pad2(target.getMinutes());
      }, "syncTimeInputsFromTarget");
      const applyPickedDate = /* @__PURE__ */ __name((cellDate, preserveTime = true, commit = true) => {
        if (activeTab === "end" && hasEnd) {
          const base = endDate || startDate;
          const nextEnd = new Date(
            cellDate.getFullYear(),
            cellDate.getMonth(),
            cellDate.getDate(),
            preserveTime ? base.getHours() : cellDate.getHours(),
            preserveTime ? base.getMinutes() : cellDate.getMinutes(),
            0,
            0
          );
          if (dayKey(nextEnd) < dayKey(startDate)) {
            endDate = new Date(startDate.getTime());
            startDate = nextEnd;
          } else {
            endDate = nextEnd;
          }
        } else {
          const nextStart = new Date(
            cellDate.getFullYear(),
            cellDate.getMonth(),
            cellDate.getDate(),
            preserveTime ? startDate.getHours() : cellDate.getHours(),
            preserveTime ? startDate.getMinutes() : cellDate.getMinutes(),
            0,
            0
          );
          startDate = nextStart;
          if (hasEnd && endDate && dayKey(endDate) < dayKey(startDate)) {
            endDate = new Date(startDate.getTime());
          }
        }
        cal.setView(cellDate.getFullYear(), cellDate.getMonth());
        if (commit) emitChange();
      }, "applyPickedDate");
      const renderAll = /* @__PURE__ */ __name(() => {
        tabsBar.style.display = allowRange && hasEnd ? "flex" : "none";
        startTab.classList.toggle("is-active", activeTab === "start");
        endTab.classList.toggle("is-active", activeTab === "end");
        timeToggleWrap.style.display = allowTimeToggle ? "inline-flex" : "none";
        timeToggleWrap.classList.toggle("is-on", timeEnabled);
        timeSwitch.classList.toggle("is-on", timeEnabled);
        timeSwitch.setAttribute("aria-checked", timeEnabled ? "true" : "false");
        timeLbl.textContent = timeEnabled ? "Set time:" : "Set time";
        timeFields.style.display = timeEnabled ? "inline-flex" : "none";
        syncTimeInputsFromTarget();
        rangeBtn.style.display = allowRange && !hasEnd ? "inline-flex" : "none";
        rangeBtn.textContent = "+ End date";
        controls.style.display = allowTimeToggle || allowRange && !hasEnd ? "flex" : "none";
        summary.style.display = showFooter ? "flex" : "none";
        cal.render();
        const txt = formatDisplay(startDate, hasEnd ? endDate : null, timeEnabled);
        summaryLabel.innerHTML = `<i class="ti ti-calendar-event" aria-hidden="true"></i><span>${escapeHtml(txt)}</span>`;
      }, "renderAll");
      startTab.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        activeTab = "start";
        cal.setView(startDate.getFullYear(), startDate.getMonth());
        renderAll();
      });
      endTabClose.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        hasEnd = false;
        endDate = null;
        activeTab = "start";
        cal.setView(startDate.getFullYear(), startDate.getMonth());
        emitChange();
        renderAll();
      });
      endTab.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!hasEnd) return;
        activeTab = "end";
        const target = endDate || startDate;
        cal.setView(target.getFullYear(), target.getMonth());
        renderAll();
      });
      timeSwitch.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        timeEnabled = !timeEnabled;
        emitChange();
        renderAll();
      });
      rangeBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (hasEnd) {
          hasEnd = false;
          endDate = null;
          activeTab = "start";
        } else {
          hasEnd = true;
          endDate = new Date(startDate.getTime());
          activeTab = "end";
        }
        emitChange();
        renderAll();
      });
      const syncTimeFromInputs = /* @__PURE__ */ __name(() => {
        const h = Math.max(0, Math.min(23, Number.parseInt(hourIn.value, 10) || 0));
        const m = Math.max(0, Math.min(59, Number.parseInt(minIn.value, 10) || 0));
        const target = getTargetDate();
        target.setHours(h, m, 0, 0);
        emitChange();
      }, "syncTimeFromInputs");
      hourIn.addEventListener("input", () => {
        syncTimeFromInputs();
        const txt = formatDisplay(startDate, hasEnd ? endDate : null, timeEnabled);
        summaryLabel.innerHTML = `<i class="ti ti-calendar-event" aria-hidden="true"></i><span>${escapeHtml(txt)}</span>`;
      });
      hourIn.addEventListener("change", () => {
        syncTimeFromInputs();
        renderAll();
      });
      minIn.addEventListener("input", () => {
        syncTimeFromInputs();
        const txt = formatDisplay(startDate, hasEnd ? endDate : null, timeEnabled);
        summaryLabel.innerHTML = `<i class="ti ti-calendar-event" aria-hidden="true"></i><span>${escapeHtml(txt)}</span>`;
      });
      minIn.addEventListener("change", () => {
        syncTimeFromInputs();
        renderAll();
      });
      quickInput.addEventListener("input", () => {
        const parsed = parseQuickDateText(quickInput.value, getTargetDate());
        if (!parsed) return;
        if (parsed.hasTime && allowTimeToggle) {
          timeEnabled = true;
        }
        applyPickedDate(parsed.date, !parsed.hasTime, showFooter);
        renderAll();
      });
      quickInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          const parsed = parseQuickDateText(quickInput.value, getTargetDate());
          if (parsed) {
            if (parsed.hasTime && allowTimeToggle) {
              timeEnabled = true;
            }
            applyPickedDate(parsed.date, !parsed.hasTime, true);
          }
          closeActivePopover({ restoreFocus: true });
        }
      });
      summary.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (timeEnabled) syncTimeFromInputs();
        closeActivePopover({ restoreFocus: true });
      });
      body.append(cal.head, cal.weekdays, cal.grid, controls);
      pop.append(quickInput, tabsBar, body, summary);
      renderAll();
      mountPopover(pop, trigger, { minWidth: 296 });
      if (!isCoarsePointer()) quickInput.focus();
    });
    return {
      el: trigger,
      getValue: /* @__PURE__ */ __name(() => startDate.toISOString(), "getValue"),
      getRange: /* @__PURE__ */ __name(() => ({
        start: startDate.toISOString(),
        end: hasEnd && endDate ? endDate.toISOString() : null,
        includeTime: timeEnabled
      }), "getRange"),
      setValue: /* @__PURE__ */ __name((v, endV = null) => {
        startDate = parseDate(v);
        if (allowRange) {
          hasEnd = Boolean(endV);
          endDate = hasEnd ? parseDate(endV) : null;
        }
        renderTrigger();
      }, "setValue")
    };
  }
  __name(createDateTimePicker, "createDateTimePicker");
  function createInlineCalendar({
    value = "",
    onSelectDate,
    onToday
  } = {}) {
    let selected = parseLocalDate(value);
    const wrap = document.createElement("div");
    wrap.className = "tui-dt-inline";
    const body = document.createElement("div");
    body.className = "tui-dt-body";
    const cal = createCalendarGrid({
      initialYear: selected.getFullYear(),
      initialMonth: selected.getMonth(),
      getDayState: /* @__PURE__ */ __name((cellDate, { viewMonth, today }) => ({
        outside: cellDate.getMonth() !== viewMonth,
        today: isSameDay(cellDate, today),
        selected: isSameDay(cellDate, selected)
      }), "getDayState"),
      onDayClick: /* @__PURE__ */ __name((cellDate) => {
        selected = new Date(cellDate.getFullYear(), cellDate.getMonth(), cellDate.getDate(), 12, 0, 0, 0);
        cal.setView(selected.getFullYear(), selected.getMonth(), "days");
        cal.render();
        onSelectDate?.(formatLocalIso(selected));
      }, "onDayClick"),
      onJumpToday: /* @__PURE__ */ __name((now) => {
        selected = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
        cal.setView(selected.getFullYear(), selected.getMonth(), "days");
        cal.render();
        onToday ? onToday() : onSelectDate?.(formatLocalIso(selected));
      }, "onJumpToday")
    });
    body.append(cal.head, cal.weekdays, cal.grid);
    wrap.append(body);
    cal.render();
    return {
      el: wrap,
      setValue: /* @__PURE__ */ __name((v) => {
        selected = parseLocalDate(v);
        cal.setView(selected.getFullYear(), selected.getMonth(), "days");
        cal.render();
      }, "setValue")
    };
  }
  __name(createInlineCalendar, "createInlineCalendar");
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
    const parseLocalIso = parseLocalDate;
    const toLocalIso = formatLocalIso;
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
  function createTimeRangeInput({ startTime = "", endTime = "", onChange = null } = {}) {
    const parseParts = /* @__PURE__ */ __name((str) => {
      const m = String(str || "").trim().match(/^(\d{1,2}):(\d{1,2})$/);
      if (!m) return { h: "", m: "" };
      const hh = Math.max(0, Math.min(23, Number.parseInt(m[1], 10)));
      const mm = Math.max(0, Math.min(59, Number.parseInt(m[2], 10)));
      return { h: String(hh).padStart(2, "0"), m: String(mm).padStart(2, "0") };
    }, "parseParts");
    const buildSegment = /* @__PURE__ */ __name((initialVal, { label, showClock = false, onUpdate }) => {
      const box = document.createElement("div");
      box.className = "tui-time-box";
      if (showClock) {
        const ic = document.createElement("i");
        ic.className = "ti ti-clock tui-time-ic";
        ic.setAttribute("aria-hidden", "true");
        box.appendChild(ic);
      }
      const parts = parseParts(initialVal);
      const hIn = document.createElement("input");
      hIn.type = "text";
      hIn.inputMode = "numeric";
      hIn.maxLength = 2;
      hIn.placeholder = "HH";
      hIn.className = "tui-time-seg";
      hIn.setAttribute("aria-label", `${label} hour`);
      hIn.value = parts.h;
      const sep = document.createElement("span");
      sep.className = "tui-time-colon";
      sep.textContent = ":";
      const mIn = document.createElement("input");
      mIn.type = "text";
      mIn.inputMode = "numeric";
      mIn.maxLength = 2;
      mIn.placeholder = "MM";
      mIn.className = "tui-time-seg";
      mIn.setAttribute("aria-label", `${label} minute`);
      mIn.value = parts.m;
      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "tui-time-clear";
      clearBtn.title = `Clear ${label.toLowerCase()} time`;
      clearBtn.setAttribute("aria-label", `Clear ${label.toLowerCase()} time`);
      clearBtn.textContent = "\xD7";
      const getFormatted = /* @__PURE__ */ __name(() => {
        const hv = hIn.value.trim();
        const mv = mIn.value.trim();
        if (!hv && !mv) return "";
        const hh = Math.max(0, Math.min(23, Number.parseInt(hv || "0", 10) || 0));
        const mm = Math.max(0, Math.min(59, Number.parseInt(mv || "0", 10) || 0));
        return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
      }, "getFormatted");
      const syncFilledClass = /* @__PURE__ */ __name(() => {
        const hasAny = Boolean(hIn.value.trim() || mIn.value.trim());
        box.classList.toggle("is-filled", hasAny);
      }, "syncFilledClass");
      const commit = /* @__PURE__ */ __name(() => {
        const hv = hIn.value.trim();
        const mv = mIn.value.trim();
        if (!hv && !mv) {
          syncFilledClass();
          onUpdate("");
          return;
        }
        const hh = Math.max(0, Math.min(23, Number.parseInt(hv || "0", 10) || 0));
        const mm = Math.max(0, Math.min(59, Number.parseInt(mv || "0", 10) || 0));
        hIn.value = String(hh).padStart(2, "0");
        mIn.value = String(mm).padStart(2, "0");
        syncFilledClass();
        onUpdate(`${hIn.value}:${mIn.value}`);
      }, "commit");
      const handleNumericInput = /* @__PURE__ */ __name((inp, maxVal, nextEl = null) => {
        const digits = inp.value.replace(/\D/g, "").slice(0, 2);
        inp.value = digits;
        syncFilledClass();
        if (digits.length === 2) {
          const num = Number.parseInt(digits, 10);
          if (num > maxVal) inp.value = String(maxVal).padStart(2, "0");
          if (nextEl) {
            nextEl.focus();
            nextEl.select();
          }
        }
        if (hIn.value.length === 2 && mIn.value.length === 2) {
          onUpdate(getFormatted());
        } else if (!hIn.value && !mIn.value) {
          onUpdate("");
        }
      }, "handleNumericInput");
      const handleStepKey = /* @__PURE__ */ __name((ev, inp, maxVal, prevEl = null) => {
        if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
          ev.preventDefault();
          const delta = ev.key === "ArrowUp" ? 1 : -1;
          const cur = Number.parseInt(inp.value || "0", 10) || 0;
          const next = (cur + delta + (maxVal + 1)) % (maxVal + 1);
          inp.value = String(next).padStart(2, "0");
          if (inp === hIn && !mIn.value) mIn.value = "00";
          if (inp === mIn && !hIn.value) hIn.value = "00";
          syncFilledClass();
          onUpdate(getFormatted());
        } else if (ev.key === "Backspace" && !inp.value && prevEl) {
          ev.preventDefault();
          prevEl.focus();
        } else if (ev.key === "Enter") {
          ev.preventDefault();
          commit();
          inp.blur();
        }
      }, "handleStepKey");
      hIn.addEventListener("input", () => handleNumericInput(hIn, 23, mIn));
      mIn.addEventListener("input", () => handleNumericInput(mIn, 59, null));
      hIn.addEventListener("keydown", (ev) => handleStepKey(ev, hIn, 23, null));
      mIn.addEventListener("keydown", (ev) => handleStepKey(ev, mIn, 59, hIn));
      box.addEventListener("focusout", (ev) => {
        if (!box.contains(ev.relatedTarget)) commit();
      });
      clearBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        hIn.value = "";
        mIn.value = "";
        syncFilledClass();
        onUpdate("");
      });
      box.append(hIn, sep, mIn, clearBtn);
      syncFilledClass();
      return {
        el: box,
        getValue: getFormatted,
        setDisabled: /* @__PURE__ */ __name((disabled) => {
          box.classList.toggle("is-disabled", disabled);
          hIn.disabled = disabled;
          mIn.disabled = disabled;
          clearBtn.disabled = disabled;
          if (disabled) {
            hIn.value = "";
            mIn.value = "";
            syncFilledClass();
          }
        }, "setDisabled")
      };
    }, "buildSegment");
    let curStart = parseParts(startTime).h ? `${parseParts(startTime).h}:${parseParts(startTime).m}` : "";
    let curEnd = curStart && parseParts(endTime).h ? `${parseParts(endTime).h}:${parseParts(endTime).m}` : "";
    const wrap = document.createElement("div");
    wrap.className = "tui-time-range";
    const emit = /* @__PURE__ */ __name(() => {
      onChange?.({ startTime: curStart, endTime: curEnd });
    }, "emit");
    let endSeg = null;
    const startSeg = buildSegment(curStart, {
      label: "Start",
      showClock: true,
      onUpdate: /* @__PURE__ */ __name((nextStart) => {
        const prevStart = curStart;
        curStart = nextStart;
        if (!curStart) {
          curEnd = "";
          endSeg?.setDisabled(true);
        } else {
          endSeg?.setDisabled(false);
        }
        if (curStart !== prevStart) emit();
      }, "onUpdate")
    });
    const arrow = document.createElement("span");
    arrow.className = "tui-time-sep";
    arrow.textContent = "\u2192";
    endSeg = buildSegment(curEnd, {
      label: "End",
      showClock: false,
      onUpdate: /* @__PURE__ */ __name((nextEnd) => {
        if (!curStart) return;
        if (nextEnd !== curEnd) {
          curEnd = nextEnd;
          emit();
        }
      }, "onUpdate")
    });
    endSeg.setDisabled(!curStart);
    wrap.append(startSeg.el, arrow, endSeg.el);
    return {
      el: wrap,
      getStartTime: /* @__PURE__ */ __name(() => curStart, "getStartTime"),
      getEndTime: /* @__PURE__ */ __name(() => curStart ? curEnd : "", "getEndTime"),
      getValues: /* @__PURE__ */ __name(() => ({ startTime: curStart, endTime: curStart ? curEnd : "" }), "getValues")
    };
  }
  __name(createTimeRangeInput, "createTimeRangeInput");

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
  function getMondayWeekKey(iso) {
    const d = fromIsoDate(iso);
    const dow = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - dow);
    return toIsoDate(d);
  }
  __name(getMondayWeekKey, "getMondayWeekKey");
  function getWeekDoneCount(weekKey, doneSet) {
    let count = 0;
    for (let i = 0; i < 7; i++) {
      if (doneSet.has(addDaysIso(weekKey, i))) count++;
    }
    return count;
  }
  __name(getWeekDoneCount, "getWeekDoneCount");
  function shouldBreakStreakOnMiss(habit, iso, doneSet, entriesByDate, catalog, currentWeekKey, weekCountCache) {
    if (!isHabitScheduledForDate(habit, iso, catalog, entriesByDate?.[iso])) return false;
    const wt = Number(habit?.weeklyTarget);
    if (Number.isInteger(wt) && wt >= 1 && wt <= 7) {
      const wk = getMondayWeekKey(iso);
      if (wk === currentWeekKey) return false;
      let count = weekCountCache.get(wk);
      if (count === void 0) {
        count = getWeekDoneCount(wk, doneSet);
        weekCountCache.set(wk, count);
      }
      return count < wt;
    }
    return true;
  }
  __name(shouldBreakStreakOnMiss, "shouldBreakStreakOnMiss");
  function computeWeeklyHabitProgress(habit, entriesByDate, dayIso) {
    const target = Number(habit?.weeklyTarget);
    if (!habit || !Number.isInteger(target) || target < 1 || target > 7 || !dayIso) return null;
    const wk = getMondayWeekKey(dayIso);
    let done = 0;
    for (let i = 0; i < 7; i++) {
      const iso = addDaysIso(wk, i);
      if (isHabitCompleted(habit, entriesByDate?.[iso]?.values?.[habit.id], iso)) done++;
    }
    return { done, target };
  }
  __name(computeWeeklyHabitProgress, "computeWeeklyHabitProgress");
  function computeHabitStreak(habit, entriesByDate, todayIso = getLocalIsoDate(), catalog = null) {
    if (habit?.type === "quit") {
      const rawStart = String(habit.quitStartedAt || "").trim();
      const startIsoMatch = rawStart.match(/^(\d{4}-\d{2}-\d{2})/);
      const startIso = startIsoMatch ? startIsoMatch[1] : Number.isFinite(Date.parse(rawStart)) ? toIsoDate(new Date(rawStart)) : todayIso;
      if (startIso > todayIso) return { current: 0, best: 0 };
      let current2 = 0;
      let cursor2 = todayIso;
      let safety2 = 0;
      while (cursor2 >= startIso && safety2 < 4e3) {
        safety2++;
        const val = entriesByDate?.[cursor2]?.values?.[habit.id];
        const slipped = val === "slipped" || val?.slipped === true;
        const scheduled = isHabitScheduledForDate(habit, cursor2, catalog, entriesByDate?.[cursor2]);
        if (slipped) break;
        if (scheduled) current2++;
        cursor2 = addDaysIso(cursor2, -1);
      }
      let best2 = current2;
      let run2 = 0;
      let walk2 = startIso;
      let fwdSafety2 = 0;
      while (walk2 <= todayIso && fwdSafety2 < 4e3) {
        fwdSafety2++;
        const val = entriesByDate?.[walk2]?.values?.[habit.id];
        const slipped = val === "slipped" || val?.slipped === true;
        const scheduled = isHabitScheduledForDate(habit, walk2, catalog, entriesByDate?.[walk2]);
        if (slipped) {
          run2 = 0;
        } else if (scheduled) {
          run2++;
          if (run2 > best2) best2 = run2;
        }
        walk2 = addDaysIso(walk2, 1);
      }
      return { current: current2, best: best2 };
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
    const currentWeekKey = getMondayWeekKey(todayIso);
    const weekCountCache = /* @__PURE__ */ new Map();
    let current = 0;
    let cursor = todayIso;
    let safety = 0;
    while (cursor >= earliestIso && safety < 4e3) {
      safety++;
      const done = doneSet.has(cursor);
      if (done) {
        current++;
      } else if (cursor !== todayIso && shouldBreakStreakOnMiss(habit, cursor, doneSet, entriesByDate, catalog, currentWeekKey, weekCountCache)) {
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
      } else if (shouldBreakStreakOnMiss(habit, walk, doneSet, entriesByDate, catalog, currentWeekKey, weekCountCache)) {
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
    const currentWeekKey = getMondayWeekKey(todayIso);
    const weekCountCache = /* @__PURE__ */ new Map();
    let current = 0;
    let cursor = todayIso;
    let safety = 0;
    while (cursor >= completionIndex.earliestIso && safety < 4e3) {
      safety++;
      if (completionIndex.dates.has(cursor)) {
        current++;
      } else if (cursor !== todayIso && shouldBreakStreakOnMiss(habit, cursor, completionIndex.dates, entriesByDate, catalog, currentWeekKey, weekCountCache)) {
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
    const quitStartIso = habit.type === "quit" ? normalizeQuitStartDate(habit.quitStartedAt) : null;
    const series = dates.map((iso) => {
      const isFuture = iso > todayIso;
      const activeOnDay = isHabitActiveOnDate(habit, iso);
      const isBeforeStart = Boolean(quitStartIso && iso < quitStartIso || habit.createdAt && iso < habit.createdAt);
      const isAfterArchive = Boolean(!habit.active && habit.archivedAt && iso >= habit.archivedAt);
      const scheduled = isHabitScheduledForDate(habit, iso, catalog, entriesByDate?.[iso]);
      const val = entriesByDate?.[iso]?.values?.[habit.id];
      const recorded = hasRecordedValue(habit, val);
      const countsInSchedule = !isFuture && scheduled && (activeOnDay || recorded);
      if (countsInSchedule && (!quitStartIso || iso >= quitStartIso)) scheduledElapsedDays++;
      const done = habit.type === "quit" ? !isFuture && !isBeforeStart && !isAfterArchive && scheduled && isHabitCompleted(habit, val, iso, todayIso) : isHabitCompleted(habit, val);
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
      return {
        iso,
        isFuture,
        isBeforeStart,
        isAfterArchive,
        scheduled: scheduled && !isBeforeStart && !isAfterArchive,
        done,
        recorded: habit.type === "quit" ? !isFuture && !isBeforeStart && !isAfterArchive && scheduled && recorded : recorded,
        value: val,
        numVal,
        intensity
      };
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
    let periodBestStreak = 0;
    let periodRun = 0;
    for (const pt of series) {
      if (pt.isFuture || pt.isBeforeStart) continue;
      if (pt.done) {
        periodRun++;
        if (periodRun > periodBestStreak) periodBestStreak = periodRun;
      } else if (pt.scheduled) {
        periodRun = 0;
      }
    }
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
      bestStreak: periodBestStreak,
      allTimeBestStreak: streaks.best,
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
    let activeEntry = readEntry(activeRecord);
    let pendingWrite = Promise.resolve();
    const pendingTimers = /* @__PURE__ */ new Map();
    const completionIndexes = /* @__PURE__ */ new Map();
    const schedulePending = /* @__PURE__ */ __name((key, commitFn, delayMs = 180) => {
      const prev = pendingTimers.get(key);
      if (prev) clearTimeout(prev.timer);
      const timer = setTimeout(() => {
        pendingTimers.delete(key);
        commitFn();
      }, delayMs);
      pendingTimers.set(key, { timer, commit: commitFn });
    }, "schedulePending");
    const flushPending = /* @__PURE__ */ __name((key = null) => {
      if (key !== null) {
        const entry = pendingTimers.get(key);
        if (entry) {
          clearTimeout(entry.timer);
          pendingTimers.delete(key);
          entry.commit();
        }
        return;
      }
      for (const [k, entry] of [...pendingTimers.entries()]) {
        clearTimeout(entry.timer);
        pendingTimers.delete(k);
        entry.commit();
      }
    }, "flushPending");
    const persistEntry = /* @__PURE__ */ __name((rec, entry) => {
      const snapshot = {
        ...entry,
        values: { ...entry?.values || {} },
        activities: { ...entry?.activities || {} },
        extraHabits: Array.isArray(entry?.extraHabits) ? [...entry.extraHabits] : [],
        skippedHabits: Array.isArray(entry?.skippedHabits) ? [...entry.skippedHabits] : []
      };
      const p = Promise.resolve(writeEntry(rec, snapshot)).catch(() => {
      });
      pendingWrite = pendingWrite.then(() => p, () => p);
      return p;
    }, "persistEntry");
    const flush = /* @__PURE__ */ __name(async () => {
      flushPending();
      await pendingWrite;
    }, "flush");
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
      const progress = computeDayProgress(
        getCatalog(),
        entry.values,
        activeDayIso,
        entry.extraHabits,
        entry.skippedHabits
      );
      onProgressChange?.(activeRecord, activeDayIso, progress);
      return progress;
    }, "notifyProgress");
    const getEntry = /* @__PURE__ */ __name(() => activeEntry, "getEntry");
    const setHabitValue = /* @__PURE__ */ __name((habitId, nextVal) => {
      const entry = activeEntry;
      entry.values[habitId] = nextVal;
      persistEntry(activeRecord, entry);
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
      const entry = activeEntry;
      if (entry.extraHabits.includes(habitId)) return { entry, changed: false };
      entry.extraHabits = [...entry.extraHabits, habitId];
      persistEntry(activeRecord, entry);
      syncHistory(entry);
      const progress = notifyProgress(entry);
      onRerender?.();
      return { entry, progress, changed: true };
    }, "addExtraHabit");
    const removeExtraHabit = /* @__PURE__ */ __name((habitId) => {
      const entry = activeEntry;
      if (!entry.extraHabits.includes(habitId)) return { entry, changed: false };
      entry.extraHabits = entry.extraHabits.filter((id) => id !== habitId);
      persistEntry(activeRecord, entry);
      syncHistory(entry);
      const progress = notifyProgress(entry);
      onRerender?.();
      return { entry, progress, changed: true };
    }, "removeExtraHabit");
    const skipHabitForDay = /* @__PURE__ */ __name((habitId) => {
      const entry = activeEntry;
      const prev = Array.isArray(entry.skippedHabits) ? entry.skippedHabits : [];
      if (prev.includes(habitId)) return { entry, changed: false };
      entry.skippedHabits = [...prev, habitId];
      persistEntry(activeRecord, entry);
      syncHistory(entry);
      const progress = notifyProgress(entry);
      onRerender?.();
      return { entry, progress, changed: true };
    }, "skipHabitForDay");
    const unskipHabitForDay = /* @__PURE__ */ __name((habitId) => {
      const entry = activeEntry;
      const prev = Array.isArray(entry.skippedHabits) ? entry.skippedHabits : [];
      if (!prev.includes(habitId)) return { entry, changed: false };
      entry.skippedHabits = prev.filter((id) => id !== habitId);
      persistEntry(activeRecord, entry);
      syncHistory(entry);
      const progress = notifyProgress(entry);
      onRerender?.();
      return { entry, progress, changed: true };
    }, "unskipHabitForDay");
    const setPeriodTags = /* @__PURE__ */ __name((periodId, tagIds) => {
      const entry = activeEntry;
      entry.activities[periodId] = tagIds;
      persistEntry(activeRecord, entry);
      syncHistory(entry);
      return entry;
    }, "setPeriodTags");
    const setMemory = /* @__PURE__ */ __name((nextMemory) => {
      const entry = activeEntry;
      entry.memory = nextMemory;
      persistEntry(activeRecord, entry);
      syncHistory(entry);
      return entry;
    }, "setMemory");
    const selectDate = /* @__PURE__ */ __name(async (nextIso) => {
      if (!nextIso || typeof resolveRecordByIso !== "function") return null;
      await flush();
      const nextRec = await resolveRecordByIso(nextIso);
      if (!nextRec) return null;
      activeRecord = nextRec;
      activeDayIso = nextIso;
      activeEntry = readEntry(activeRecord);
      return { recordGuid: nextRec.guid, dayIso: nextIso };
    }, "selectDate");
    const getState = /* @__PURE__ */ __name(() => ({ record: activeRecord, dayIso: activeDayIso }), "getState");
    return {
      getState,
      getEntry,
      setHabitValue,
      addExtraHabit,
      removeExtraHabit,
      skipHabitForDay,
      unskipHabitForDay,
      setPeriodTags,
      setMemory,
      selectDate,
      schedulePending,
      flushPending,
      flush
    };
  }
  __name(createTrackerSession, "createTrackerSession");

  // plugins/habit-tracker/src/storage.js
  var COLLAPSED_GROUPS_KEY = "dreisss.habitTracker.collapsedGroups.v1";
  var CATALOG_CACHE_KEY = "dreisss.habitTracker.catalog.v1";
  var CATALOG_SAVED_AT_KEY = "dreisss.habitTracker.catalogSavedAt.v1";
  var JOURNAL_CATALOG_CUSTOM_KEY = "habitTrackerCatalog";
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
  function readCatalogFromJournal(journalCol) {
    try {
      const raw = journalCol?.getConfiguration?.()?.custom?.[JOURNAL_CATALOG_CUSTOM_KEY];
      if (raw && typeof raw === "object" && Array.isArray(raw.habits)) {
        return normalizeCatalog(raw);
      }
    } catch {
    }
    return null;
  }
  __name(readCatalogFromJournal, "readCatalogFromJournal");
  async function writeCatalogToJournal(journalCol, catalog) {
    if (!journalCol || typeof journalCol.getConfiguration !== "function" || typeof journalCol.saveConfiguration !== "function") {
      return false;
    }
    const cfg = journalCol.getConfiguration();
    if (!cfg) return false;
    const nextCfg = {
      ...cfg,
      custom: {
        ...cfg.custom || {},
        [JOURNAL_CATALOG_CUSTOM_KEY]: normalizeCatalog(catalog)
      }
    };
    try {
      return Boolean(await journalCol.saveConfiguration(nextCfg));
    } catch (err) {
      console.error("[Habit Tracker] Failed to save catalog to Journal config:", err);
      return false;
    }
  }
  __name(writeCatalogToJournal, "writeCatalogToJournal");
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
  function createHabitCatalogStore(plugin, { ensureJournalCol, getJournalCol, onUpdate } = {}) {
    const ws = plugin?.getWorkspaceGuid?.() || "default";
    return createSyncedConfigStore({
      cacheKey: `dreisss.habitTracker.catalog.v1_${ws}`,
      guardMs: 4e3,
      normalize: normalizeCatalog,
      readLegacyLocal: readLegacyCatalogCache,
      loadRemote: /* @__PURE__ */ __name(() => {
        const fromJournal = readCatalogFromJournal(getJournalCol?.());
        if (fromJournal) return fromJournal;
        return plugin?.getConfiguration?.()?.custom?.tracker ?? null;
      }, "loadRemote"),
      saveRemote: /* @__PURE__ */ __name(async (snapshot) => {
        const journalCol = getJournalCol?.() || await ensureJournalCol?.();
        if (!journalCol) return false;
        return writeCatalogToJournal(journalCol, snapshot);
      }, "saveRemote"),
      onUpdate
    });
  }
  __name(createHabitCatalogStore, "createHabitCatalogStore");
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
  function createHabitWorkspaceStore({
    plugin,
    dataApi,
    dateTimeApi = typeof DateTime !== "undefined" ? DateTime : null,
    onCatalogChange = null,
    onStreakChange = null,
    onProgressChange = null
  }) {
    let journalCol = null;
    let catalog = null;
    let catalogVersion = 0;
    let historyByDate = {};
    let streaksByHabitId = {};
    const catalogStore = createHabitCatalogStore(plugin, {
      getJournalCol: /* @__PURE__ */ __name(() => journalCol, "getJournalCol"),
      ensureJournalCol: /* @__PURE__ */ __name(async () => {
        if (!journalCol) journalCol = await findJournalCollection(dataApi);
        return journalCol;
      }, "ensureJournalCol"),
      onUpdate: /* @__PURE__ */ __name((nextCatalog) => {
        catalog = nextCatalog;
        catalogVersion++;
        onCatalogChange?.(catalog, catalogVersion);
      }, "onUpdate")
    });
    catalog = catalogStore.load();
    const initJournal = /* @__PURE__ */ __name(async () => {
      journalCol = await findJournalCollection(dataApi);
      if (journalCol) {
        await ensureTrackerField(journalCol);
        const existingInJournal = readCatalogFromJournal(journalCol);
        if (existingInJournal) {
          if (!catalogStore.isDirty() && !catalogStore.isEditing()) {
            catalog = catalogStore.handleReload();
          }
        } else if (catalog) {
          await writeCatalogToJournal(journalCol, catalog);
        }
      }
      return journalCol;
    }, "initJournal");
    const collectJournalHistory = /* @__PURE__ */ __name(async () => {
      if (!journalCol) await initJournal();
      const entriesByDate = {};
      const recordsByDate = {};
      if (!journalCol || typeof journalCol.getAllRecords !== "function") {
        return { entriesByDate, recordsByDate };
      }
      try {
        const records = await journalCol.getAllRecords();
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
    }, "collectJournalHistory");
    const refreshStreaks = /* @__PURE__ */ __name(async () => {
      const { entriesByDate } = await collectJournalHistory();
      historyByDate = entriesByDate;
      const todayIso = getLocalIsoDate();
      const streaks = {};
      for (const habit of catalog?.habits || []) {
        if (!habit.active) continue;
        streaks[habit.id] = computeHabitStreak(habit, entriesByDate, todayIso, catalog).current;
      }
      streaksByHabitId = streaks;
      return streaks;
    }, "refreshStreaks");
    const getRecordByIso = /* @__PURE__ */ __name(async (iso) => {
      if (!iso) return null;
      const map = await getRecordsByIsos([iso]);
      return map.get(iso) || null;
    }, "getRecordByIso");
    const getRecordsByIsos = /* @__PURE__ */ __name(async (isos = []) => {
      const out = /* @__PURE__ */ new Map();
      const uniqueIsos = [...new Set((isos || []).filter(Boolean))];
      if (uniqueIsos.length === 0) return out;
      if (!journalCol) await initJournal();
      if (!journalCol) return out;
      const missing = [];
      try {
        if (typeof journalCol.getJournalRecord === "function") {
          const user = dataApi?.getActiveUsers?.()?.[0];
          if (user && dateTimeApi && typeof dateTimeApi.parseDateTimeString === "function") {
            await Promise.all(
              uniqueIsos.map(async (iso) => {
                try {
                  const dt = dateTimeApi.parseDateTimeString(iso);
                  const rec = dt ? await journalCol.getJournalRecord(user, dt) : null;
                  if (rec) out.set(iso, rec);
                  else missing.push(iso);
                } catch {
                  missing.push(iso);
                }
              })
            );
          } else {
            missing.push(...uniqueIsos);
          }
        } else {
          missing.push(...uniqueIsos);
        }
        if (missing.length > 0 && typeof journalCol.getAllRecords === "function") {
          const missingSet = new Set(missing);
          const records = await journalCol.getAllRecords();
          for (const r of records || []) {
            const rIso = extractIsoDateFromRecord(r);
            if (rIso && missingSet.has(rIso) && !out.has(rIso)) {
              out.set(rIso, r);
            }
          }
        }
      } catch (err) {
        console.error("[Habit Tracker] Failed to resolve Journal records:", err);
      }
      return out;
    }, "getRecordsByIsos");
    const addOption = /* @__PURE__ */ __name(async (habitId, label) => {
      const { catalog: nextCatalog, option } = addOptionToHabit(catalog, habitId, label);
      if (!option) return null;
      catalogStore.stage(nextCatalog);
      return option;
    }, "addOption");
    const addTag = /* @__PURE__ */ __name(async (label) => {
      const { catalog: nextCatalog, tag } = addActivityTag(catalog, label);
      if (!tag) return null;
      catalogStore.stage(nextCatalog);
      return tag;
    }, "addTag");
    const resetQuit = /* @__PURE__ */ __name(async (habitId, atIso) => {
      await catalogStore.commit(resetQuitHabit(catalog, habitId, atIso));
    }, "resetQuit");
    const updateHabitTime = /* @__PURE__ */ __name(async (habitId, startTime, endTime) => {
      await catalogStore.commit(updateHabit(catalog, habitId, { startTime, endTime }));
    }, "updateHabitTime");
    const createDaySession = /* @__PURE__ */ __name((initialRecord, initialDayIso, onRerender = null) => createTrackerSession({
      initialRecord,
      initialDayIso,
      getCatalog: /* @__PURE__ */ __name(() => catalog, "getCatalog"),
      historyByDate,
      streaksByHabitId,
      readEntry: /* @__PURE__ */ __name((rec) => readDayEntry(rec), "readEntry"),
      writeEntry: /* @__PURE__ */ __name((rec, entry) => writeDayEntry(rec, entry, journalCol), "writeEntry"),
      resolveRecordByIso: /* @__PURE__ */ __name((iso) => getRecordByIso(iso), "resolveRecordByIso"),
      onProgressChange,
      onStreakChange,
      onRerender
    }), "createDaySession");
    return {
      getCatalog: /* @__PURE__ */ __name(() => catalog, "getCatalog"),
      getCatalogVersion: /* @__PURE__ */ __name(() => catalogVersion, "getCatalogVersion"),
      getStreaks: /* @__PURE__ */ __name(() => streaksByHabitId, "getStreaks"),
      getHistoryByDate: /* @__PURE__ */ __name(() => historyByDate, "getHistoryByDate"),
      getJournalCol: /* @__PURE__ */ __name(() => journalCol, "getJournalCol"),
      beginEdit: /* @__PURE__ */ __name(() => catalogStore.beginEdit(), "beginEdit"),
      endEdit: /* @__PURE__ */ __name(() => catalogStore.endEdit(), "endEdit"),
      isEditing: /* @__PURE__ */ __name(() => catalogStore.isEditing(), "isEditing"),
      stage: /* @__PURE__ */ __name((next) => catalogStore.stage(next), "stage"),
      commit: /* @__PURE__ */ __name((next) => catalogStore.commit(next), "commit"),
      flush: /* @__PURE__ */ __name(() => catalogStore.flush(), "flush"),
      handleReload: /* @__PURE__ */ __name(() => {
        catalog = catalogStore.handleReload();
        return catalog;
      }, "handleReload"),
      initJournal,
      collectJournalHistory,
      refreshStreaks,
      getRecordByIso,
      getRecordsByIsos,
      readEntry: /* @__PURE__ */ __name((rec) => readDayEntry(rec), "readEntry"),
      writeEntry: /* @__PURE__ */ __name((rec, entry) => writeDayEntry(rec, entry, journalCol), "writeEntry"),
      addOption,
      addActivityTag: addTag,
      resetQuit,
      updateHabitTime,
      createDaySession
    };
  }
  __name(createHabitWorkspaceStore, "createHabitWorkspaceStore");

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

		.tht-card[data-color="blue"], .tht-period-icon[data-color="blue"], .tht-sched-block[data-color="blue"], .tht-sched-event[data-color="blue"], .tht-sched-tag[data-color="blue"], .tht-sched-month-item[data-color="blue"] { --hab-fg: var(--enum-blue-fg, #60a5fa); --hab-bg: var(--enum-blue-bg, rgba(59, 130, 246, 0.2)); }
		.tht-card[data-color="green"], .tht-period-icon[data-color="green"], .tht-sched-block[data-color="green"], .tht-sched-event[data-color="green"], .tht-sched-tag[data-color="green"], .tht-sched-month-item[data-color="green"] { --hab-fg: var(--enum-green-fg, #4ade80); --hab-bg: var(--enum-green-bg, rgba(34, 197, 94, 0.2)); }
		.tht-card[data-color="orange"], .tht-period-icon[data-color="orange"], .tht-sched-block[data-color="orange"], .tht-sched-event[data-color="orange"], .tht-sched-tag[data-color="orange"], .tht-sched-month-item[data-color="orange"] { --hab-fg: var(--enum-orange-fg, #fb923c); --hab-bg: var(--enum-orange-bg, rgba(249, 115, 22, 0.2)); }
		.tht-card[data-color="purple"], .tht-period-icon[data-color="purple"], .tht-sched-block[data-color="purple"], .tht-sched-event[data-color="purple"], .tht-sched-tag[data-color="purple"], .tht-sched-month-item[data-color="purple"] { --hab-fg: var(--enum-purple-fg, #c084fc); --hab-bg: var(--enum-purple-bg, rgba(168, 85, 247, 0.2)); }
		.tht-card[data-color="pink"], .tht-period-icon[data-color="pink"], .tht-sched-block[data-color="pink"], .tht-sched-event[data-color="pink"], .tht-sched-tag[data-color="pink"], .tht-sched-month-item[data-color="pink"] { --hab-fg: var(--enum-pink-fg, #f472b6); --hab-bg: var(--enum-pink-bg, rgba(236, 72, 153, 0.2)); }
		.tht-card[data-color="cyan"], .tht-period-icon[data-color="cyan"], .tht-sched-block[data-color="cyan"], .tht-sched-event[data-color="cyan"], .tht-sched-tag[data-color="cyan"], .tht-sched-month-item[data-color="cyan"] { --hab-fg: var(--enum-cyan-fg, #22d3ee); --hab-bg: var(--enum-cyan-bg, rgba(6, 182, 212, 0.2)); }
		.tht-card[data-color="yellow"], .tht-period-icon[data-color="yellow"], .tht-sched-block[data-color="yellow"], .tht-sched-event[data-color="yellow"], .tht-sched-tag[data-color="yellow"], .tht-sched-month-item[data-color="yellow"] { --hab-fg: var(--enum-yellow-fg, #facc15); --hab-bg: var(--enum-yellow-bg, rgba(234, 179, 8, 0.2)); }
		.tht-card[data-color="red"], .tht-period-icon[data-color="red"], .tht-sched-block[data-color="red"], .tht-sched-event[data-color="red"], .tht-sched-tag[data-color="red"], .tht-sched-month-item[data-color="red"] { --hab-fg: var(--enum-red-fg, #f87171); --hab-bg: var(--enum-red-bg, rgba(239, 68, 68, 0.2)); }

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
			min-height: 40px;
			padding: 6px 10px;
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
			padding: 3px 9px;
			border-radius: var(--radius-normal, 6px);
			background: var(--hab-bg);
			color: var(--hab-fg);
			border: 1px solid color-mix(in srgb, var(--hab-fg) 26%, transparent);
			font-size: 0.95em;
			font-weight: 600;
			line-height: 1.3;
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

		.tht-card-reset-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			min-width: 26px;
			height: 26px;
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
			gap: 6px;
			min-height: 28px;
			flex-shrink: 0;
			min-width: 0;
		}

		.tht-card-status {
			font-size: 0.9em;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted, currentColor);
			user-select: none;
		}

		.tht-card.is-complete .tht-card-status {
			color: var(--text-default, currentColor);
		}

		.tht-card-action-btn,
		.tht-card-action-btn.tui-check {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 16px;
			height: 16px;
			padding: 0;
			margin: 0 5px;
			box-sizing: border-box;
			border-radius: 3px;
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

		.tht-card-action-btn:hover,
		.tht-card-action-btn.tui-check:hover {
			border-color: var(--hab-fg);
			background: color-mix(in srgb, var(--hab-fg) 16%, transparent);
		}

		.tht-card.is-complete .tht-card-action-btn,
		.tht-card.is-complete .tht-card-action-btn.tui-check.is-checked,
		.tht-card-action-btn.tui-check.is-checked {
			background: var(--hab-fg);
			border-color: var(--hab-fg);
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, var(--panel-bg-color, #ffffff)));
		}

		.tht-card-num-input {
			width: 42px;
			height: 26px;
			padding: 0 5px;
			border: 1px solid transparent;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-default, inherit);
			font-family: inherit;
			font-size: 0.95em;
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
			font-size: 0.9em;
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
			width: 26px;
			height: 26px;
			padding: 0;
			box-sizing: border-box;
			border: none;
			box-shadow: inset 0 0 0 1px var(--thin-divider-color, var(--divider-color));
			border-radius: var(--radius-normal, 6px);
			background: transparent;
			color: var(--text-muted, currentColor);
			cursor: pointer;
			flex-shrink: 0;
			transition: background-color 120ms ease, box-shadow 120ms ease, color 120ms ease;
		}

		.tht-card-ring-btn:hover {
			color: var(--hab-fg);
			box-shadow: inset 0 0 0 2px var(--hab-fg);
			background: var(--hab-bg);
		}

		.tht-card-ring-btn.is-complete {
			box-shadow: none;
			background: var(--hab-fg);
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, var(--panel-bg-color)));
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

		.tht-card .tht-card-select {
			justify-content: flex-end;
			min-height: 28px;
			padding: 2px 6px;
			box-sizing: border-box;
			margin-left: 0;
			white-space: nowrap;
		}

		.tht-card-text {
			height: 28px;
			max-width: 220px;
			text-align: right;
			margin-left: 0;
		}

		.tht-sched-history-list {
			display: flex;
			flex-wrap: wrap;
			gap: 6px;
			margin-top: 2px;
			max-height: 88px;
			overflow-y: auto;
			padding-right: 2px;
		}
		.tht-sched-apply-row {
			align-items: center;
			gap: 8px;
			margin-top: 0;
		}
		.tht-sched-history-list .tht-type-chip {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}

		.tht-matrix-day-col.is-weekend {
			opacity: 0.65;
		}
		.tht-matrix-rate-col {
			text-align: right;
			padding-left: 10px;
			font-size: 11px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted);
			white-space: nowrap;
		}
		.tht-memories-bujo {
			gap: 6px;
		}
		.tht-memory-item {
			align-items: flex-start;
			gap: 12px;
			padding: 10px 12px;
		}
		.tht-memory-item:hover {
			border-color: var(--divider-color);
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 5%, transparent));
		}
		.tht-memory-date {
			flex: 0 0 auto;
			min-width: 92px;
			font-size: 11.5px;
			font-weight: 600;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
		}
		.tht-memory-text {
			flex: 1 1 auto;
			min-width: 0;
			font-size: 13px;
			line-height: 1.45;
			color: var(--text-default);
			white-space: pre-wrap;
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
		}
		.tht-sched-split-row {
			display: flex;
			flex-wrap: wrap;
			align-items: flex-start;
			justify-content: flex-start;
			gap: 12px 24px;
		}
		.tht-sched-col {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			gap: 6px;
			min-width: 0;
		}
		.tht-setting-row-label {
			font-size: 13px;
			font-weight: 500;
			color: var(--text-default);
		}
		.tht-hab-edit-box {
			margin: 4px 0 10px 24px;
			padding: 12px 14px;
			border-radius: var(--radius-normal, 7px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--cards-bg, rgba(128, 128, 128, 0.04));
			gap: 10px;
		}
		.tht-edit-top-row {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 8px 10px;
		}
		.tht-edit-goal-in {
			flex: 0 1 140px;
			min-width: 110px;
		}
		.tht-edit-unit-in {
			flex: 1 1 140px;
			min-width: 120px;
		}
		.tht-edit-footer-row {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			justify-content: space-between;
			gap: 10px 14px;
			padding-top: 8px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-edit-footer-actions {
			display: inline-flex;
			align-items: center;
			gap: 8px;
			margin-left: auto;
		}
		.tht-edit-options-sec {
			padding-top: 6px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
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
			.tht-hab-meta-row .tui-input,
			.tht-edit-goal-in,
			.tht-edit-unit-in {
				max-width: none;
				flex: 1 1 100%;
			}
			.tht-hab-edit-box {
				margin: 4px 0 10px 0;
				padding: 10px;
			}
			.tht-hab-form-foot {
				flex-direction: column;
				align-items: stretch;
			}
			.tht-hab-form-actions {
				margin-left: 0;
				justify-content: flex-end;
			}
			.tht-day-pill {
				width: 32px;
				height: 32px;
				font-size: 13px;
			}
			.tht-off-habit-chip {
				min-height: 34px;
				padding: 5px 12px;
				font-size: 13px;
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

		/* ====== Type 2: Number (matches Thymer's native inline input) ====== */
		.tht-num-wrap {
			display: inline-flex;
			align-items: center;
			gap: 2px;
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
			display: inline-flex;
			align-items: center;
			height: 22px;
			box-sizing: border-box;
			color: var(--text-muted, currentColor);
			opacity: 0.6;
			font-size: 0.92em;
			line-height: 22px;
			padding: 0;
			white-space: nowrap;
		}

		.tht-pill {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			height: 22px;
			padding: 0 7px;
			box-sizing: border-box;
			border-radius: var(--radius-normal, 4px);
			font-size: 0.92em;
			line-height: 22px;
			font-weight: 500;
			white-space: nowrap;
			color: var(--text-default, currentColor);
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.16));
			box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 20%, transparent);
		}

		.tht-pill-icon {
			display: inline-flex;
			align-items: center;
			line-height: 1;
			font-size: 0.95em;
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

		.tht-memory-row:hover {
			background: transparent;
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
			margin-left: 0;
			padding: 8px 10px;
			line-height: 1.45;
			border-radius: var(--radius-normal, 5px);
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--input-bg-color, var(--cards-bg));
			resize: none;
			overflow: hidden;
			white-space: pre-wrap;
			word-wrap: break-word;
			overflow-wrap: break-word;
			box-sizing: border-box;
			transition: border-color 120ms ease, background-color 120ms ease;
		}

		.tht-memory-textarea:hover {
			border-color: var(--divider-color);
			background: var(--cards-hover-bg, var(--input-bg-color, var(--cards-bg)));
		}

		.tht-memory-textarea:focus {
			border-color: var(--input-border-focus, var(--color-primary-500));
			background: var(--input-bg-color, var(--panel-bg-color));
			outline: none;
		}

		.tht-time-chip {
			display: inline-flex;
			align-items: center;
			gap: 3px;
			height: 18px;
			padding: 0 6px;
			border-radius: var(--radius-normal, 4px);
			background: color-mix(in srgb, var(--text-muted) 12%, transparent);
			color: var(--text-muted);
			font-size: 11px;
			font-weight: 500;
			font-variant-numeric: tabular-nums;
			line-height: 1;
			white-space: nowrap;
			flex-shrink: 0;
		}

		.tht-time-chip .ti {
			font-size: 11px;
			opacity: 0.8;
		}

		/* ====== Select / Multiselect Floating Popover (matches Thymer's native choice menu) ====== */
		.tht-dropdown {
			position: fixed;
			z-index: 10040;
			min-width: 220px;
			max-width: 290px;
			padding: 0;
			border-radius: var(--modal-radius, 8px);
			background: var(--cmdpal-bg-color, var(--panel-bg-color, var(--cards-bg)));
			border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.22));
			box-shadow: var(--color-extra-shadow-cards, 0 12px 32px color-mix(in srgb, #000 42%, transparent));
			color: var(--text-default, inherit);
			font-family: var(--font-sans, inherit);
			font-size: var(--text-size-small, 13.5px);
			box-sizing: border-box;
			overflow: hidden;
		}

		.tht-dropdown-list {
			display: flex;
			flex-direction: column;
			gap: 1px;
			max-height: 240px;
			overflow-y: auto;
			padding: 5px;
			box-sizing: border-box;
		}

		.tht-dropdown-item {
			display: flex;
			align-items: center;
			justify-content: flex-start;
			gap: 8px;
			width: 100%;
			padding: 5px 8px;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-default, inherit);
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
			background: color-mix(in srgb, var(--cmdpal-selected-bg-color, var(--color-primary-500)) 16%, transparent);
			color: var(--text-default, inherit);
		}

		.tht-dropdown-dot-check {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 14px;
			height: 14px;
			border-radius: 50%;
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500));
			color: var(--cmdpal-selected-fg-color, #ffffff);
			flex-shrink: 0;
		}

		.tht-dropdown-dot-check svg {
			width: 9px;
			height: 9px;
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
			font-size: 14px;
			font-weight: 500;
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
		.tui-native-row:focus-within .tht-habit-row-meta,
		.tui-native-row.is-editing .tht-habit-row-meta {
			opacity: 0;
			pointer-events: none;
		}

		.tui-native-row:hover .tht-habit-row-actions,
		.tui-native-row:focus-within .tht-habit-row-actions,
		.tui-native-row.is-editing .tht-habit-row-actions {
			opacity: 1;
			pointer-events: auto;
		}

		.tui-native-row.has-preferred .tui-native-row-actions {
			opacity: 1;
		}

		.tui-native-row.has-preferred:not(:hover):not(:focus-within) .tht-opt-remove-btn {
			display: none;
		}

		.tht-opt-pref-btn.is-preferred {
			opacity: 1;
			color: var(--enum-yellow-fg, #eab308);
		}
		.tht-opt-pref-btn.is-preferred:hover {
			color: var(--enum-yellow-fg, #eab308);
		}

		@media (hover: none) {
			.tht-habit-row-tail {
				gap: 6px;
			}
			.tui-native-row:has(.tht-habit-row-tail) {
				flex-wrap: wrap;
				row-gap: 6px;
				padding-top: 6px;
				padding-bottom: 6px;
			}
			.tui-native-row:has(.tht-habit-row-tail) .tui-input-inline {
				flex: 1 1 140px;
				min-width: 120px;
			}
			.tui-native-row:has(.tht-habit-row-tail) .tht-habit-row-tail {
				flex: 1 0 100%;
				justify-content: space-between;
				padding-left: 26px;
				box-sizing: border-box;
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
			align-items: center;
			height: 30px;
			padding: 2px;
			box-sizing: border-box;
			border-radius: var(--radius-normal, 6px);
			background: var(--cards-bg, rgba(128, 128, 128, 0.08));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			gap: 2px;
		}

		.tht-rep-seg-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			height: 24px;
			padding: 0 11px;
			border: none;
			border-radius: var(--radius-normal, 4px);
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 12.5px;
			font-weight: 500;
			line-height: 1;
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
			grid-template-columns: minmax(100px, 165px) minmax(0, 1fr) minmax(58px, auto);
			align-items: center;
			gap: 10px;
		}
		.tht-rep-tag-row > .tht-pill {
			max-width: 100%;
			overflow: hidden;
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
				width: 34px;
				height: 34px;
				font-size: 18px;
			}
			.tht-filter-chip {
				min-height: 30px;
				padding: 0 10px;
				font-size: 12.5px;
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
				width: 20px;
				height: 20px;
			}
			.tht-card-action-btn svg {
				width: 12px;
				height: 12px;
			}
			.tht-card-ring-btn {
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
			.tht-num-step {
				opacity: 1;
				width: 34px;
				height: 34px;
				font-size: 17px;
			}
			.tht-text-input {
				height: 34px;
				font-size: 16px;
			}
			.tht-memory-textarea {
				height: auto;
				min-height: 84px;
			}
			.tht-select-trigger {
				min-height: 36px;
				padding: 4px 8px;
			}
			.tht-period-row {
				align-items: center;
				justify-content: space-between;
				gap: 10px;
			}
			.tht-period-row .tht-label {
				display: grid;
				grid-template-columns: 22px minmax(0, 1fr);
				column-gap: 8px;
				row-gap: 3px;
				align-items: center;
				flex: 1 1 auto;
				min-width: 0;
			}
			.tht-period-row .tht-period-icon {
				grid-column: 1;
				grid-row: 1 / span 2;
			}
			.tht-period-row .tht-habit-name {
				grid-column: 2;
				grid-row: 1;
			}
			.tht-period-row .tht-time-chip,
			.tht-period-row .tht-archived-tag {
				grid-column: 2;
				grid-row: 2;
				justify-self: start;
			}
			.tht-period-row .tht-control {
				flex: 0 1 auto;
				max-width: 56%;
				min-width: 0;
				margin-left: auto;
				display: flex;
				justify-content: flex-end;
			}
			.tht-period-row .tht-select-trigger {
				width: auto;
				max-width: 100%;
				justify-content: flex-end;
				text-align: right;
			}
			.tht-pill-remove {
				padding: 2px 5px;
				font-size: 14px;
			}
			.tht-extra-tag-rm {
				padding: 2px 6px;
				font-size: 15px;
			}
			.tht-extra-btn {
				min-height: 36px;
				padding: 6px 12px;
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
		.tht-journal-trigger,
		.tht-journal-trigger.button-minimal-hover {
			margin-left: 2px;
			display: inline-flex;
			align-items: center;
			gap: 5px;
			height: 27px;
			padding: 0 7px;
			border: 1px solid transparent;
			border-radius: var(--radius-normal, 6px);
			color: var(--text-muted);
			font-size: 14px;
			font-weight: 400;
			cursor: pointer;
			box-sizing: border-box;
		}

		.tht-planner-trigger {
			margin-left: auto;
		}

		.tht-journal-trigger:hover,
		.tht-journal-trigger.button-minimal-hover:hover {
			color: var(--text-default);
			border-radius: var(--radius-normal, 6px);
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

		.tht-filter-chip {
			display: inline-flex;
			align-items: center;
			height: 24px;
			padding: 0 9px;
			border-radius: var(--button-radius, var(--radius-normal, 5px));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--cards-bg, transparent);
			color: var(--text-muted);
			font-family: inherit;
			font-size: 12px;
			font-weight: 500;
			line-height: 1;
			cursor: pointer;
			transition: background-color 100ms ease, color 100ms ease, border-color 100ms ease;
		}
		.tht-filter-chip:hover {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 8%, transparent));
			color: var(--text-default);
		}
		.tht-filter-chip.is-active {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-500, #5b8cff));
			border-color: var(--cmdpal-selected-bg-color, var(--color-primary-500, #5b8cff));
			color: var(--cmdpal-selected-fg-color, var(--button-primary-fg-color, #ffffff));
		}
		.tht-filter-chip:focus-visible {
			outline: 2px solid var(--color-primary-500, #5b8cff);
			outline-offset: 2px;
		}

		/* ====== Schedule-style Habit Planner (full-width, theme-native, colorful) ====== */
		:not(html):not(body):not(.panels):not(.panel):not([data-panel-id]):has(> .tht-sched),
		:not(html):not(body):not(.panels):not(.panel):not([data-panel-id]):has(> * > .tht-sched),
		.layout-margin:has(.tht-sched),
		html[data-mobile-type="phone"] .layout-margin:has(.tht-sched),
		html[data-mobile-type="phone"] .editor-panel .layout-margin:has(.tht-sched) {
			width: 100% !important;
			max-width: none !important;
			margin-left: 0 !important;
			margin-right: 0 !important;
			padding-left: 0 !important;
			padding-right: 0 !important;
			grid-column: 1 / -1 !important;
			justify-self: stretch !important;
		}
		.tht-sched {
			width: 100%;
			max-width: none;
			min-width: 0;
			height: 100%;
			overflow-y: auto;
			overflow-x: hidden;
			padding: 12px 16px 24px;
			box-sizing: border-box;
			background: var(--panel-bg-color, transparent);
			color: var(--text-default, var(--panel-fg-color));
			font-family: var(--font-sans, inherit);
			font-size: var(--text-size-small, 14px);
		}
		.tht-sched-topbar {
			display: flex;
			flex-direction: row;
			flex-wrap: wrap;
			align-items: center;
			justify-content: space-between;
			gap: 10px;
			padding-bottom: 10px;
			margin-bottom: 12px;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-sched-top-left,
		.tht-sched-top-right {
			display: flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 10px;
		}
		.tht-sched-util-right {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}
		.tht-sched-zoom {
			display: inline-flex;
			align-items: center;
			gap: 2px;
			padding: 2px;
			border-radius: var(--radius-normal, 6px);
			background: var(--cards-bg, color-mix(in srgb, var(--text-default) 4%, transparent));
			border: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-sched-zoom-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 24px;
			height: 24px;
			padding: 0;
			border: none;
			border-radius: var(--radius-normal, 4px);
			background: transparent;
			color: var(--text-muted);
			font-size: 13px;
			cursor: pointer;
		}
		.tht-sched-zoom-btn svg {
			width: 12px;
			height: 12px;
		}
		.tht-sched-zoom-btn:hover:not(:disabled) {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 9%, transparent));
			color: var(--text-default);
		}
		.tht-sched-zoom-btn:disabled {
			opacity: 0.35;
			cursor: default;
		}
		.tht-sched-zoom-btn:focus-visible {
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 2px;
		}
		.tht-sched-zoom-lbl {
			min-width: 28px;
			text-align: center;
			font-size: 11.5px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			color: var(--text-muted);
			user-select: none;
		}
		.tht-sched-heading {
			display: inline-flex;
			align-items: baseline;
			gap: 8px;
			font-size: 20px;
			line-height: 1.2;
		}
		.tht-sched-heading-main {
			font-weight: 700;
			color: var(--text-default);
		}
		.tht-sched-heading-year {
			font-weight: 400;
			color: var(--text-muted);
		}
		.tht-sched-day-shell {
			display: grid;
			grid-template-columns: 280px minmax(0, 1fr);
			gap: 20px;
			align-items: start;
		}
		.tht-sched-day-rail {
			display: flex;
			flex-direction: column;
			gap: 14px;
			min-width: 0;
		}
		.tht-sched-day-main {
			min-width: 0;
		}
		.tht-sched-rail-sec {
			display: flex;
			flex-direction: column;
			gap: 6px;
			padding-top: 10px;
			border-top: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-sched-rail-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 6px;
			font-size: 11px;
			font-weight: 600;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--text-muted);
		}
		.tht-sched-rail-toggle {
			display: inline-flex;
			align-items: center;
			gap: 4px;
			padding: 2px 4px;
			margin-left: -4px;
			border: none;
			border-radius: 4px;
			background: transparent;
			color: inherit;
			font-family: inherit;
			font-size: inherit;
			font-weight: inherit;
			letter-spacing: inherit;
			text-transform: inherit;
			cursor: pointer;
		}
		.tht-sched-rail-toggle:hover {
			color: var(--text-default);
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 7%, transparent));
		}
		.tht-sched-rail-toggle:focus-visible {
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 2px;
		}
		.tht-sched-rail-count {
			font-variant-numeric: tabular-nums;
			opacity: 0.78;
			margin-left: 2px;
		}
		.tht-sched-rail-body {
			display: flex;
			flex-direction: column;
			gap: 6px;
		}
		.tht-sched-prog-track {
			width: 100%;
			height: 4px;
			border-radius: 2px;
			background: color-mix(in srgb, var(--text-default) 10%, transparent);
			overflow: hidden;
		}
		.tht-sched-prog-fill {
			height: 100%;
			background: var(--button-primary-bg-color, var(--color-primary-500, #5b8cff));
			border-radius: 2px;
		}
		.tht-sched-minical {
			display: flex;
			flex-direction: column;
			gap: 6px;
		}
		.tht-sched-minical-top {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 4px;
		}
		.tht-sched-minical-lbl {
			font-size: 10.5px;
			font-weight: 600;
			letter-spacing: 0.04em;
			color: var(--text-muted);
		}
		.tht-sched-rail-head .tht-extra-btn {
			padding: 2px 7px;
			font-size: 11px;
			line-height: 1.2;
			border-radius: 5px;
		}
		.tht-sched-anytime-list {
			display: flex;
			flex-direction: column;
			gap: 4px;
		}
		.tht-sched-anytime-list .tht-card {
			margin: 0;
		}
		.tht-sched-anytime-list .tht-card-content {
			padding: 4px 8px;
			gap: 6px;
			height: 34px;
			min-height: 34px;
			min-width: 0;
			overflow: hidden;
			box-sizing: border-box;
		}
		.tht-sched-anytime-list .tht-card-left {
			min-width: 0;
			flex: 1 1 auto;
			overflow: hidden;
		}
		.tht-sched-anytime-list .tht-card-right {
			flex-shrink: 0;
			max-width: 100%;
		}
		.tht-sched-anytime-list .tht-habit-pill {
			font-size: 13px;
			padding: 2px 6px;
			gap: 5px;
			max-width: 100%;
		}
		.tht-sched-anytime-list .tht-habit-icon,
		.tht-sched-block .tht-habit-icon {
			width: 16px;
			height: 16px;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			flex-shrink: 0;
		}
		.tht-sched-anytime-list .tht-card-status,
		.tht-sched-anytime-list .tht-card-quit-badge {
			display: none;
		}
		.tht-sched-anytime-list .tht-card-text {
			max-width: 110px;
		}
		.tht-sched-anytime-list .tht-card.is-no-name .tht-habit-name,
		.tht-sched-block.is-no-name .tht-habit-name,
		.tht-sched-block.is-no-name .tht-sched-event-title > span,
		.tht-sched-block.is-no-name .tht-sched-block-title > span {
			display: none;
		}
		.tht-sched-block.is-no-time .tht-time-chip {
			display: none;
		}
		.tht-sched-anytime-list .tht-card.is-ctrl-only .tht-card-left,
		.tht-sched-block.is-ctrl-only .tht-sched-block-head {
			display: none;
		}
		.tht-sched-anytime-list .tht-card.is-hover-ctrl .tht-card-right {
			display: none;
		}
		.tht-sched-anytime-list .tht-card.is-hover-ctrl:hover .tht-card-right,
		.tht-sched-anytime-list .tht-card.is-hover-ctrl:focus-within .tht-card-right {
			display: flex;
		}
		.tht-sched-anytime-list .tht-card.is-hover-no-name:hover .tht-habit-name,
		.tht-sched-anytime-list .tht-card.is-hover-no-name:focus-within .tht-habit-name,
		.tht-sched-block.is-hover-no-name:hover .tht-habit-name,
		.tht-sched-block.is-hover-no-name:focus-within .tht-habit-name {
			display: none;
		}
		.tht-sched-anytime-list .tht-card.is-hover-ctrl-only:hover .tht-card-left,
		.tht-sched-anytime-list .tht-card.is-hover-ctrl-only:focus-within .tht-card-left,
		.tht-sched-block.is-hover-ctrl-only:hover .tht-sched-block-head,
		.tht-sched-block.is-hover-ctrl-only:focus-within .tht-sched-block-head {
			display: none;
		}
		@media (hover: none) {
			.tht-sched-anytime-list .tht-card.is-hover-ctrl .tht-card-right {
				display: flex;
			}
			.tht-sched-anytime-list .tht-card.is-hover-no-name .tht-habit-name,
			.tht-sched-block.is-hover-no-name .tht-habit-name {
				display: none;
			}
			.tht-sched-anytime-list .tht-card.is-hover-ctrl-only .tht-card-left,
			.tht-sched-block.is-hover-ctrl-only .tht-sched-block-head {
				display: none;
			}
		}
		.tht-sched-time-edit {
			cursor: pointer;
			border: none;
			font-family: inherit;
		}
		.tht-sched-edit-pop {
			display: flex;
			flex-direction: column;
			gap: 8px;
			padding: 10px 12px;
		}
		.tht-sched-num-lbl {
			font-size: 11.5px;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
		}
		.tht-sched-act-trigger {
			width: auto;
			max-width: 240px;
			min-height: 24px;
			font-size: 13px;
		}
		.tht-sched-tags {
			display: flex;
			flex-wrap: wrap;
			gap: 3px;
			margin-top: 2px;
		}
		.tht-sched-tag {
			font-size: 10px;
			padding: 1px 5px;
			border-radius: 999px;
			color: var(--hab-fg, var(--text-muted));
			background: var(--hab-bg, color-mix(in srgb, var(--text-muted) 12%, transparent));
		}
		/* ====== Real Hourly Schedule Grid (matches reference/ screenshots) ====== */
		.tht-sched-allday {
			display: flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 8px;
			padding: 2px 10px 10px;
			margin-bottom: 10px;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-sched-allday-lbl {
			font-size: 11px;
			font-weight: 600;
			color: var(--text-muted);
			text-transform: uppercase;
			letter-spacing: 0.04em;
			min-width: 52px;
		}
		.tht-sched-allday-items {
			display: flex;
			flex-wrap: wrap;
			gap: 6px;
			flex: 1;
		}
		.tht-sched-allday-items .tht-sched-event,
		.tht-sched-week-anycell .tht-sched-event {
			height: 28px;
			min-height: 28px;
			flex-direction: row;
			align-items: center;
			gap: 6px;
			padding: 3px 8px;
			font-size: 12.5px;
			min-width: 0;
			overflow: hidden;
		}
		.tht-sched-allday-items .tht-sched-event {
			width: auto;
			max-width: 100%;
		}
		.tht-sched-week-anycell .tht-sched-event {
			width: 100%;
		}
		.tht-sched-lane-heads {
			display: grid;
			grid-template-columns: 52px minmax(0, 1.35fr) minmax(220px, 0.85fr);
			align-items: center;
			padding: 2px 0;
			margin-bottom: 8px;
			font-size: 11px;
			font-weight: 600;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--text-muted);
		}
		.tht-sched-lane-heads > span:nth-child(2),
		.tht-sched-lane-heads > span:nth-child(3) {
			padding-left: 10px;
		}
		.tht-sched-day-grid {
			display: grid;
			grid-template-columns: 52px minmax(0, 1fr);
			position: relative;
		}
		.tht-sched-day-grid.has-periods {
			grid-template-columns: 52px minmax(0, 1.35fr) minmax(220px, 0.85fr);
		}
		.tht-sched-hours {
			position: relative;
			user-select: none;
		}
		.tht-sched-hour-lbl {
			font-size: 11px;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
			text-align: right;
			padding-right: 10px;
			line-height: 1;
			transform: translateY(-5px);
			box-sizing: border-box;
		}
		.tht-sched-hour-lbl.is-sub {
			font-size: 10px;
			opacity: 0.65;
		}
		.tht-sched-day-col,
		.tht-sched-week-col {
			position: relative;
			border-left: 1px solid var(--thin-divider-color, var(--divider-color));
			min-width: 0;
		}
		.tht-sched-week-col.is-today {
			background: color-mix(in srgb, var(--button-primary-bg-color, var(--color-primary-500, #5b8cff)) 4%, transparent);
		}
		.tht-sched-hour-line {
			position: absolute;
			left: 0;
			right: 0;
			height: 1px;
			background: var(--thin-divider-color, var(--divider-color));
			pointer-events: none;
		}
		.tht-sched-hour-line.is-sub {
			opacity: 0.42;
		}
		.tht-sched-now-line {
			position: absolute;
			left: 0;
			right: 0;
			height: 1.5px;
			background: var(--enum-red-fg, #e5484d);
			z-index: 4;
			pointer-events: none;
		}
		.tht-sched-now-line::before {
			content: '';
			position: absolute;
			left: -4px;
			top: -3px;
			width: 7px;
			height: 7px;
			border-radius: 50%;
			background: var(--enum-red-fg, #e5484d);
		}
		.tht-sched-block {
			position: absolute;
			left: 6px;
			right: 6px;
			z-index: 2;
			padding: 6px 10px;
			min-height: 28px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid color-mix(in srgb, var(--hab-fg, var(--divider-color)) 26%, var(--thin-divider-color, var(--divider-color)));
			background: color-mix(in srgb, var(--hab-bg, var(--cards-bg)) 24%, var(--cards-bg, var(--panel-bg-color, transparent)));
			display: flex;
			flex-direction: column;
			gap: 5px;
			box-sizing: border-box;
			overflow: hidden;
			min-width: 0;
			transition: border-color 90ms ease, background-color 90ms ease;
		}
		.tht-sched-block:hover {
			border-color: color-mix(in srgb, var(--hab-fg, var(--divider-color)) 50%, var(--divider-color));
			box-shadow: none;
		}
		.tht-sched-block.is-habit-slot {
			padding: 6px 10px;
			min-height: 28px;
			justify-content: flex-start;
		}
		.tht-sched-habit-card {
			display: flex;
			flex-direction: row;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			width: 100%;
			min-width: 0;
			overflow: hidden;
		}
		.tht-sched-habit-card .tht-sched-block-head {
			flex: 1 1 auto;
			min-width: 0;
			overflow: hidden;
			gap: 6px;
		}
		.tht-sched-habit-card .tht-sched-habit-ctrl {
			flex: 0 1 auto;
			margin-left: auto;
			min-width: 0;
			max-width: 100%;
			overflow: hidden;
		}
		.tht-sched-habit-card .tht-sched-habit-ctrl .tht-select-trigger,
		.tht-sched-habit-card .tht-sched-habit-ctrl .tht-pill {
			max-width: 100%;
			min-width: 0;
			overflow: hidden;
		}
		.tht-sched-habit-card .tht-sched-habit-ctrl .tht-pill-label {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.tht-sched-block.is-wrapped-habit .tht-sched-habit-card {
			flex-direction: column;
			align-items: stretch;
			gap: 5px;
		}
		.tht-sched-block.is-wrapped-habit .tht-sched-habit-ctrl {
			margin-left: 0;
		}
		.tht-sched-habit-card.is-complete .tht-habit-pill .tht-habit-name {
			text-decoration: line-through;
			opacity: 0.72;
		}
		.tht-sched-habit-card .tht-habit-pill {
			font-size: 13px;
			padding: 2px 8px;
		}
		.tht-sched-habit-card .tht-card-action-btn,
		.tht-sched-habit-card .tht-card-action-btn.tui-check {
			width: 16px;
			height: 16px;
			border-radius: 3px;
			border: 2px solid var(--hab-fg);
			background: transparent;
			color: transparent;
			margin: 0;
		}
		.tht-sched-habit-card.is-complete .tht-card-action-btn,
		.tht-sched-habit-card.is-complete .tht-card-action-btn.tui-check.is-checked,
		.tht-sched-habit-card .tht-card-action-btn.tui-check.is-checked {
			background: var(--hab-fg);
			border-color: var(--hab-fg);
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, var(--panel-bg-color, #ffffff)));
		}
		.tht-sched-habit-card .tht-habit-icon {
			color: var(--hab-fg, var(--text-muted));
		}
		.tht-sched-habit-ctrl {
			display: flex;
			align-items: center;
			gap: 6px;
			min-width: 0;
		}
		.tht-sched-block.is-icon-only .tht-habit-name,
		.tht-sched-block.is-icon-only .tht-sched-event-title > span,
		.tht-sched-block.is-icon-only .tht-sched-block-title > span,
		.tht-sched-block.is-icon-only .tht-time-chip {
			display: none;
		}
		.tht-sched-block.is-icon-only .tht-habit-pill {
			padding: 2px 4px;
			gap: 0;
		}
		.tht-open-note-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 20px;
			height: 20px;
			padding: 0;
			border: none;
			border-radius: 5px;
			background: transparent;
			color: var(--text-muted);
			font-size: 13px;
			line-height: 1;
			cursor: pointer;
			flex-shrink: 0;
			opacity: 0;
			pointer-events: none;
			transition: opacity 90ms ease, background-color 90ms ease, color 90ms ease;
		}
		.tht-sched-event,
		.tht-sched-block-head,
		.tht-sched-month-item,
		.tht-sched-week-dayhead {
			position: relative;
		}
		.tht-sched-event > .tht-open-note-btn,
		.tht-sched-block-head > .tht-open-note-btn,
		.tht-sched-month-item > .tht-open-note-btn,
		.tht-sched-week-dayhead > .tht-open-note-btn {
			position: absolute;
			right: 4px;
			top: 50%;
			transform: translateY(-50%);
			z-index: 2;
			background: var(--cards-bg, var(--panel-bg-color, transparent));
		}
		.tht-open-note-btn:hover {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 14%, transparent));
			color: var(--text-default);
		}
		.tht-open-note-btn:focus-visible {
			opacity: 1;
			pointer-events: auto;
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 1px;
		}
		.tht-sched-heading:hover > .tht-open-note-btn,
		.tht-sched-heading:focus-within > .tht-open-note-btn,
		.tht-sched-event:hover > .tht-open-note-btn,
		.tht-sched-event:focus-within > .tht-open-note-btn,
		.tht-sched-event:hover > .tht-sched-block-head > .tht-open-note-btn,
		.tht-sched-event:focus-within > .tht-sched-block-head > .tht-open-note-btn,
		.tht-sched-block:hover > .tht-sched-block-head > .tht-open-note-btn,
		.tht-sched-block:focus-within > .tht-sched-block-head > .tht-open-note-btn,
		.tht-sched-week-dayhead:hover > .tht-open-note-btn,
		.tht-sched-week-dayhead:focus-within > .tht-open-note-btn,
		.tht-sched-month-cell:hover > .tht-sched-month-cell-top .tht-open-note-btn,
		.tht-sched-month-cell:focus-within > .tht-sched-month-cell-top .tht-open-note-btn,
		.tht-sched-month-item:hover > .tht-open-note-btn,
		.tht-sched-month-item:focus-within > .tht-open-note-btn {
			opacity: 1;
			pointer-events: auto;
		}
		@media (hover: none) {
			.tht-open-note-btn {
				opacity: 0.78;
				pointer-events: auto;
			}
		}
		/* Tooltip styles now live in shared/thymer-ui (.tui-tooltip) */
		.tht-sched-time-edit {
			border: none;
			cursor: pointer;
			font-family: inherit;
		}
		.tht-sched-time-edit:hover {
			color: var(--text-default);
			background: color-mix(in srgb, var(--text-muted) 22%, transparent);
		}
		.tht-sched-block.is-habit-slot.is-short-period,
		.tht-sched-block.is-habit-slot.is-tiny-slot {
			justify-content: center;
		}
		.tht-sched-block.is-short-period {
			flex-direction: row;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			padding: 4px 10px;
		}
		.tht-sched-block.is-short-period .tht-sched-block-head {
			flex: 0 1 auto;
			min-width: 0;
			gap: 6px;
		}
		.tht-sched-block.is-short-period .tht-sched-act-trigger {
			flex: 0 1 auto;
			min-width: 0;
			margin-left: auto;
		}
		.tht-sched-block.is-tiny-slot {
			flex-direction: row;
			align-items: center;
			justify-content: space-between;
			gap: 6px;
			padding: 3px 8px;
		}
		.tht-sched-block.is-tiny-slot .tht-sched-block-head {
			flex: 1 1 auto;
			min-width: 0;
			gap: 6px;
		}
		.tht-sched-block.is-tiny-slot .tht-sched-habit-ctrl,
		.tht-sched-block.is-tiny-slot .tht-sched-act-trigger {
			display: none;
			flex: 0 1 auto;
			min-width: 0;
			margin-left: auto;
		}
		.tht-sched-block.is-tiny-slot:hover .tht-time-chip,
		.tht-sched-block.is-tiny-slot:focus-within .tht-time-chip {
			display: none;
		}
		.tht-sched-block.is-tiny-slot:hover .tht-sched-habit-ctrl,
		.tht-sched-block.is-tiny-slot:hover .tht-sched-act-trigger,
		.tht-sched-block.is-tiny-slot:focus-within .tht-sched-habit-ctrl,
		.tht-sched-block.is-tiny-slot:focus-within .tht-sched-act-trigger {
			display: flex;
		}
		@media (hover: none) {
			.tht-sched-block.is-tiny-slot .tht-sched-habit-ctrl,
			.tht-sched-block.is-tiny-slot .tht-sched-act-trigger {
				display: flex;
			}
			.tht-sched-block.is-tiny-slot .tht-time-chip {
				display: none;
			}
		}
		.tht-sched-event {
			display: flex;
			flex-direction: column;
			align-items: stretch;
			gap: 3px;
			padding: 6px 10px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid color-mix(in srgb, var(--hab-fg, var(--divider-color)) 28%, var(--thin-divider-color, var(--divider-color)));
			background: color-mix(in srgb, var(--hab-bg, var(--cards-bg)) 28%, var(--cards-bg, var(--panel-bg-color, transparent)));
			color: var(--text-default);
			font-family: inherit;
			font-size: 13px;
			text-align: left;
			cursor: pointer;
			box-sizing: border-box;
			width: 100%;
			transition: border-color 90ms ease, background-color 90ms ease, box-shadow 90ms ease;
		}
		.tht-sched-event.is-timed {
			position: absolute;
			left: 6px;
			right: 6px;
			width: auto;
			z-index: 3;
			padding: 6px 10px;
			justify-content: flex-start;
		}
		.tht-sched-event.is-compact {
			flex-direction: row;
			align-items: center;
			justify-content: space-between;
			gap: 6px;
			padding: 3px 8px;
			font-size: 12.5px;
			min-height: 28px;
			min-width: 0;
			overflow: hidden;
		}
		.tht-sched-event.is-compact.is-timed {
			flex-direction: column;
			align-items: stretch;
			min-height: 0;
			left: 3px;
			right: 3px;
			padding: 4px 8px;
		}
		.tht-sched-event:hover {
			border-color: color-mix(in srgb, var(--hab-fg, var(--divider-color)) 52%, var(--divider-color));
			box-shadow: none;
		}
		.tht-sched-event.is-journal-log,
		.tht-sched-block.is-journal-log {
			border-style: dashed;
			border-color: color-mix(in srgb, var(--hab-fg, var(--enum-purple-fg, var(--divider-color))) 38%, var(--thin-divider-color, var(--divider-color)));
			background: color-mix(in srgb, var(--hab-bg, var(--cards-bg)) 22%, var(--cards-bg, var(--panel-bg-color, transparent)));
			box-shadow: inset 2.5px 0 0 var(--hab-fg, var(--enum-purple-fg, var(--color-primary-500)));
		}
		.tht-sched-event.is-journal-log:hover,
		.tht-sched-block.is-journal-log:hover {
			border-color: color-mix(in srgb, var(--hab-fg, var(--enum-purple-fg, var(--divider-color))) 62%, var(--divider-color));
			background: color-mix(in srgb, var(--hab-bg, var(--cards-bg)) 30%, var(--cards-bg, var(--panel-bg-color, transparent)));
			box-shadow: inset 2.5px 0 0 var(--hab-fg, var(--enum-purple-fg, var(--color-primary-500)));
		}
		.tht-sched-month-span.is-journal-log.is-cont-left,
		.tht-sched-month-span.is-journal-log.is-cont-left:hover {
			box-shadow: none;
		}
		.tht-sched-event-title {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			font-weight: 400;
			flex: 1 1 auto;
			min-width: 0;
			max-width: 100%;
		}
		.tht-sched-event-title > span {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			flex: 1 1 auto;
			min-width: 0;
			line-height: 1.25;
		}
		.tht-sched-event-title i {
			color: var(--hab-fg, var(--color-primary-500));
			flex-shrink: 0;
			margin-top: 0;
			font-size: 13px;
		}
		.tht-sched-event-time {
			font-size: 10.5px;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
		}
		.tht-sched-off-list {
			display: flex;
			flex-wrap: wrap;
			gap: 4px;
		}
		.tht-sched-off-pill {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			min-height: 28px;
			padding: 3px 8px;
			box-sizing: border-box;
			border-radius: var(--radius-normal, 6px);
			font-size: 12.5px;
			font-weight: 400;
			background: var(--enum-yellow-bg, color-mix(in srgb, var(--enum-yellow-fg, #facc15) 16%, transparent));
			color: var(--enum-yellow-fg, #facc15);
			border: 1px solid color-mix(in srgb, var(--enum-yellow-fg, #facc15) 30%, transparent);
		}
		.tht-sched-off-pill i {
			font-size: 13px;
			flex-shrink: 0;
		}
		.tht-sched-week-prog {
			font-size: 10.5px;
			font-weight: 600;
			padding: 1px 5px;
			border-radius: 999px;
			background: var(--cards-bg, color-mix(in srgb, var(--text-default) 8%, transparent));
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
		}
		.tht-sched-week-prog.is-complete {
			background: var(--enum-green-bg, color-mix(in srgb, var(--enum-green-fg, #4ade80) 18%, transparent));
			color: var(--enum-green-fg, #4ade80);
		}
		.tht-sched-month-board {
			display: flex;
			flex-direction: column;
			width: 100%;
			border: 1px solid var(--thin-divider-color, var(--divider-color));
			border-radius: var(--radius-normal, 6px);
			overflow: hidden;
		}
		.tht-sched-week-anycell .tht-sched-off-pill,
		.tht-sched-month-cell-body .tht-sched-off-pill {
			height: 28px;
			min-height: 28px;
			padding: 3px 8px;
			font-size: 12.5px;
			border-radius: var(--radius-normal, 6px);
			width: 100%;
			box-sizing: border-box;
		}
		.tht-sched-month-bar {
			justify-content: space-between;
			flex-wrap: wrap;
			gap: 10px;
		}
		.tht-sched-month-search {
			display: inline-flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 8px;
		}
		.tht-sched-month-search-in {
			width: 210px;
			height: 30px;
			padding: 0 10px;
			font-size: 13px;
		}
		.tht-sched-month-goto-slot {
			display: inline-flex;
			align-items: center;
		}
		.tht-sched-month-head,
		.tht-sched-month-week-cells {
			display: grid;
			grid-template-columns: repeat(7, minmax(0, 1fr));
		}
		.tht-sched-month-weeks {
			display: grid;
			grid-auto-rows: 1fr;
		}
		.tht-sched-month-week {
			position: relative;
			display: flex;
			flex-direction: column;
		}
		.tht-sched-month-week-cells {
			flex: 1;
		}
		.tht-sched-month-cell.is-tracker-link {
			cursor: pointer;
		}
		.tht-sched-month-top-left {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}
		.tht-sched-month-done-badge {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 16px;
			height: 16px;
			border-radius: 3px;
			background: var(--hab-fg);
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, var(--panel-bg-color, #ffffff)));
			font-size: 11px;
			flex-shrink: 0;
			margin-left: auto;
		}
		.tht-sched-month-spans {
			position: absolute;
			top: 36px;
			left: 0;
			right: 0;
			display: grid;
			grid-template-columns: repeat(7, minmax(0, 1fr));
			grid-auto-rows: 28px;
			gap: 5px 0;
			pointer-events: none;
			z-index: 2;
		}
		.tht-sched-month-span {
			pointer-events: auto;
			width: auto;
			height: 28px;
			min-height: 28px;
			margin: 0 8px;
			flex-direction: row;
			align-items: center;
			justify-content: flex-start;
			min-width: 0;
			overflow: hidden;
		}
		.tht-sched-event.is-month-compact.tht-sched-month-span.is-cont-left,
		.tht-sched-month-span.is-cont-left {
			margin-left: 0;
			border-left: none;
			padding-left: 17px;
			border-top-left-radius: 0;
			border-bottom-left-radius: 0;
		}
		.tht-sched-month-span.is-cont-right {
			margin-right: 0;
			border-right: none;
			border-top-right-radius: 0;
			border-bottom-right-radius: 0;
		}
		.tht-sched-month-span-spacer {
			flex-shrink: 0;
		}
		.tht-sched-month-dow {
			padding: 6px 8px;
			font-size: 11px;
			font-weight: 600;
			letter-spacing: 0.04em;
			color: var(--text-muted);
			text-align: center;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
			border-left: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-sched-month-dow:first-child {
			border-left: none;
		}
		.tht-sched-month-cell {
			min-width: 0;
			min-height: 136px;
			padding: 8px;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
			border-left: 1px solid var(--thin-divider-color, var(--divider-color));
			background: var(--cards-bg, transparent);
			display: flex;
			flex-direction: column;
			gap: 6px;
			cursor: pointer;
			box-sizing: border-box;
			overflow: hidden;
			transition: background-color 90ms ease;
		}
		.tht-sched-month-top-right {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}
		.tht-sched-event.is-month-compact {
			height: 28px;
			min-height: 28px;
			padding: 3px 8px;
			font-size: 12.5px;
			align-items: center;
			min-width: 0;
			overflow: hidden;
		}
		.tht-sched-event.is-month-compact .tht-sched-event-title {
			align-items: center;
		}
		.tht-sched-event.is-month-compact .tht-sched-event-title > span {
			line-height: 1.25;
		}
		.tht-sched-event.is-month-compact .tht-sched-event-title i,
		.tht-sched-event.is-month-compact .tht-month-task-check.tui-check {
			margin-top: 0;
		}
		.tht-sched-month-item .tht-card-action-btn {
			width: 15px;
			height: 15px;
			border-radius: 3px;
			border: 2px solid var(--hab-fg);
			background: transparent;
			color: transparent;
			margin: 0 0 0 auto;
			flex-shrink: 0;
			opacity: 0;
			transition: opacity 90ms ease;
		}
		.tht-sched-month-item.is-done .tht-card-action-btn {
			background: var(--hab-fg);
			border-color: var(--hab-fg);
			color: var(--ed-check-done-fg, var(--button-primary-fg-color, var(--panel-bg-color, #ffffff)));
			opacity: 1;
		}
		.tht-sched-month-item:hover .tht-card-action-btn,
		.tht-sched-month-item:focus-within .tht-card-action-btn {
			opacity: 1;
		}
		.tht-sched-month-cell:nth-child(7n+1) {
			border-left: none;
		}
		.tht-sched-month-cell:hover {
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 4%, transparent));
		}
		.tht-sched-month-cell.is-out {
			opacity: 0.45;
			background: color-mix(in srgb, var(--text-default) 2%, transparent);
		}
		.tht-sched-month-cell.is-today {
			background: color-mix(in srgb, var(--button-primary-bg-color, var(--color-primary-500, #5b8cff)) 6%, transparent);
		}
		.tht-sched-month-cell-top {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 4px;
		}
		.tht-sched-month-num {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 22px;
			height: 22px;
			border-radius: 50%;
			font-size: 12px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
		}
		.tht-sched-month-cell.is-today .tht-sched-month-num {
			background: var(--button-primary-bg-color, var(--color-primary-500, #5b8cff));
			color: var(--button-primary-fg-color, #ffffff);
		}
		.tht-sched-month-cell-body {
			display: flex;
			flex-direction: column;
			gap: 5px;
			min-width: 0;
		}
		.tht-sched-month-more {
			font-size: 11px;
			color: var(--text-muted);
			padding-left: 4px;
		}
		.tht-sched-month-item {
			display: flex;
			align-items: center;
			gap: 6px;
			width: 100%;
			min-width: 0;
			min-height: 28px;
			padding: 3px 8px;
			border-radius: var(--radius-normal, 6px);
			border: 1px solid color-mix(in srgb, var(--hab-fg, var(--divider-color)) 32%, transparent);
			background: color-mix(in srgb, var(--hab-bg, var(--cards-bg)) 34%, var(--cards-bg, transparent));
			color: var(--text-default);
			font-family: inherit;
			font-size: 12.5px;
			text-align: left;
			box-sizing: border-box;
			transition: border-color 110ms ease;
		}
		.tht-sched-month-item.is-clickable {
			cursor: pointer;
		}
		.tht-sched-month-item.is-clickable:hover {
			border-color: color-mix(in srgb, var(--hab-fg, var(--divider-color)) 72%, transparent);
		}
		.tht-sched-month-item.is-done {
			opacity: 0.65;
		}
		.tht-sched-month-item.is-done .tht-sched-month-item-lbl {
			text-decoration: line-through;
			color: var(--text-muted);
		}
		.tht-sched-month-item-ic {
			color: var(--hab-fg, var(--text-muted));
			display: inline-flex;
			align-items: center;
			flex-shrink: 0;
			font-size: 13px;
		}
		.tht-sched-month-time {
			padding: 1px 5px;
			font-size: 11px;
			flex-shrink: 0;
		}
		.tht-sched-month-item-lbl {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			flex: 1 1 auto;
			min-width: 0;
		}
		.tht-sched-month-val {
			display: inline-flex;
			align-items: center;
			justify-content: flex-end;
			gap: 3px;
			flex-wrap: wrap;
			min-width: 0;
			margin-left: auto;
		}
		.tht-sched-month-item-ic + .tht-sched-month-val {
			flex: 1 1 auto;
			justify-content: flex-start;
			margin-left: 0;
		}
		.tht-sched-month-item-ic + .tht-sched-month-val + .tht-sched-month-time,
		.tht-sched-month-item-ic + .tht-sched-month-val + .tht-sched-month-done-badge + .tht-sched-month-time {
			margin-left: auto;
		}
		.tht-sched-month-pill {
			font-size: 11px;
			padding: 1px 6px;
			line-height: 1.3;
		}
		.tht-sched-month-numval {
			font-size: 11.5px;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			color: var(--hab-fg, var(--text-default));
			white-space: nowrap;
		}
		.tht-month-task-check.tui-check {
			width: 14px;
			height: 14px;
			margin-top: 2px;
			flex-shrink: 0;
			border-color: var(--hab-fg, var(--color-primary-500));
		}
		.tht-sched-event.is-done .tht-sched-event-title > span {
			text-decoration: line-through;
			opacity: 0.72;
		}
		.tht-sched-month-more {
			display: inline-flex;
			align-items: center;
			justify-content: flex-start;
			width: 100%;
			height: 28px;
			min-height: 28px;
			padding: 3px 8px;
			box-sizing: border-box;
			border: 1px dashed var(--thin-divider-color, var(--divider-color));
			border-radius: var(--radius-normal, 6px);
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 12.5px;
			font-weight: 500;
			cursor: pointer;
			transition: color 80ms ease, background-color 80ms ease, border-color 80ms ease;
		}
		.tht-sched-month-more:hover {
			color: var(--text-default);
			background: color-mix(in srgb, var(--text-default) 6%, transparent);
			border-color: var(--divider-color, var(--cards-border-color));
		}
		.tht-month-more-popover {
			display: flex;
			flex-direction: column;
			gap: 8px;
			padding: 10px;
			max-height: 340px;
		}
		.tht-month-more-head {
			font-size: 12.5px;
			font-weight: 600;
			color: var(--text-default);
			padding: 0 2px;
		}
		.tht-month-more-list {
			display: flex;
			flex-direction: column;
			gap: 4px;
			overflow-y: auto;
			padding-right: 2px;
		}
		.tht-sched-block.is-compact {
			left: 3px;
			right: 3px;
		}
		.tht-sched-block-head {
			display: flex;
			align-items: center;
			justify-content: flex-start;
			gap: 8px;
			min-width: 0;
		}
		.tht-sched-block-title {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			font-size: 13px;
			font-weight: 500;
			color: var(--text-default);
			min-width: 0;
			max-width: 100%;
		}
		.tht-sched-block-title > i {
			color: var(--hab-fg, var(--color-primary-500));
			flex-shrink: 0;
		}
		.tht-sched-block-title > span:last-child {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.tht-sched-task-slot.is-done {
			opacity: 0.65;
		}
		.tht-sched-task-slot.is-done .tht-sched-event-title > span {
			text-decoration: line-through;
			color: var(--text-muted);
		}
		.tht-sched-event:focus-visible,
		.tht-sched-time-edit:focus-visible,
		.tht-sched-week-dayhead:focus-visible,
		.tht-sched-month-cell:focus-visible {
			outline: 2px solid var(--color-primary-500, var(--button-primary-bg-color));
			outline-offset: 2px;
		}
		.tht-sched-block-time {
			font-size: 11px;
			color: var(--text-muted);
			font-variant-numeric: tabular-nums;
			flex-shrink: 0;
		}
		.tht-sched-week-board {
			display: flex;
			flex-direction: column;
			overflow-x: auto;
		}
		.tht-sched-week-head,
		.tht-sched-week-anyrow,
		.tht-sched-week-body {
			display: grid;
			grid-template-columns: 52px repeat(var(--tht-wk-cols, 7), minmax(160px, 1fr));
		}
		.tht-sched-week-head {
			position: sticky;
			top: 0;
			z-index: 6;
			background: var(--panel-bg-color, var(--bg-color, transparent));
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
			padding-bottom: 6px;
			margin-bottom: 0;
		}
		.tht-sched-week-anyrow {
			padding: 6px 0;
			border-bottom: 1px solid var(--thin-divider-color, var(--divider-color));
		}
		.tht-sched-week-anyrow.is-last-strip {
			margin-bottom: 8px;
		}
		.tht-sched-week-corner {
			font-size: 11px;
			font-weight: 600;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			color: var(--text-muted);
			display: flex;
			align-items: flex-start;
			justify-content: flex-end;
			padding: 8px 8px 0 0;
		}
		.tht-sched-week-anycell {
			padding: 2px 8px;
			border-left: 1px solid var(--thin-divider-color, var(--divider-color));
			display: flex;
			flex-direction: column;
			gap: 6px;
			min-width: 0;
		}
		.tht-sched-week-dayhead {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			gap: 6px;
			padding: 5px 6px;
			border: none;
			border-left: 1px solid var(--thin-divider-color, var(--divider-color));
			background: transparent;
			color: var(--text-muted);
			font-family: inherit;
			font-size: 11.5px;
			font-weight: 600;
			letter-spacing: 0.04em;
		}
		.tht-sched-week-daynum {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 20px;
			height: 20px;
			border-radius: 50%;
			font-variant-numeric: tabular-nums;
		}
		.tht-sched-week-dayhead.is-today {
			color: var(--button-primary-bg-color, var(--color-primary-500, #5b8cff));
		}
		.tht-sched-week-dayhead.is-today .tht-sched-week-daynum {
			background: var(--button-primary-bg-color, var(--color-primary-500, #5b8cff));
			color: var(--button-primary-fg-color, #ffffff);
		}

		.tht-sched-mobile-bar {
			display: none;
		}
		.tht-sched-multiday-bar {
			display: flex;
			align-items: center;
			justify-content: flex-start;
			margin-bottom: 10px;
		}
		.tht-sched-multiday-tabs {
			display: inline-flex;
		}
		@media (max-width: 760px) {
			.tht-sched {
				padding: 10px max(12px, var(--mobile-visible-safe-area-right, 0px)) 24px max(12px, var(--mobile-visible-safe-area-left, 0px));
			}
			.tht-sched-anytime-list .tht-card-content {
				height: auto;
				min-height: 44px;
				padding: 7px 10px;
			}
			.tht-sched-anytime-list .tht-habit-pill {
				font-size: 13.5px;
				padding: 3px 8px;
			}
			.tht-sched-day-rail .tht-memory-textarea {
				font-size: 14px;
				line-height: 1.45;
				min-height: 84px;
				padding: 10px 12px;
			}
			.tht-sched-topbar {
				flex-wrap: nowrap;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				padding: 6px 0 12px;
				margin-bottom: 14px;
			}
			.tht-sched-top-left {
				min-width: 0;
				flex: 1 1 auto;
			}
			.tht-sched-top-right {
				flex-wrap: nowrap;
				flex-shrink: 0;
				gap: 6px;
			}
			.tht-sched-heading {
				font-size: 16px;
				gap: 4px;
				min-width: 0;
				max-width: 100%;
			}
			.tht-sched-heading-main {
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
			}
			.tht-sched-heading-year {
				display: none;
			}
			.tht-sched-view-seg,
			.tht-sched-zoom-desktop {
				display: none;
			}
			.tht-sched-util-right {
				gap: 4px;
			}
			.tht-sched-zoom {
				height: 36px;
				box-sizing: border-box;
				padding: 2px;
				gap: 2px;
			}
			.tht-sched-zoom-btn {
				width: 32px;
				height: 32px;
			}
			.tht-sched-zoom-btn svg {
				width: 14px;
				height: 14px;
			}
			.tht-sched-zoom-lbl {
				min-width: 24px;
				font-size: 12px;
			}
			.tht-sched-rail-toggle {
				min-height: 32px;
				font-size: 12px;
			}
			.tht-sched-rail-head .tht-extra-btn {
				min-height: 32px;
				padding: 4px 10px;
				font-size: 13px;
			}
			.tht-sched-allday {
				padding: 8px 0;
			}
			.tht-sched-allday-items .tht-sched-event {
				max-width: 100%;
				height: 36px;
			}
			.tht-sched-day-shell {
				grid-template-columns: 1fr;
				gap: 24px;
			}
			.tht-sched-day-rail {
				gap: 18px;
			}
			.tht-sched-day-main {
				padding-top: 6px;
			}
			.tht-sched-lane-heads {
				display: none;
			}
			.tht-sched-day-grid,
			.tht-sched-day-grid.has-periods {
				grid-template-columns: 44px minmax(0, 1fr);
			}
			.tht-sched-hour-lbl {
				padding-right: 6px;
				font-size: 10.5px;
			}
			.tht-sched-mobile-bar {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				margin-bottom: 18px;
			}
			.tht-sched-mobile-lbl {
				font-size: 11px;
				font-weight: 600;
				letter-spacing: 0.04em;
				text-transform: uppercase;
				color: var(--text-muted);
			}
			.tht-sched-mobile-tabs {
				display: flex;
				flex: 1 1 auto;
				min-width: 0;
			}
			.tht-sched-mobile-tabs .tht-rep-seg-btn {
				flex: 1;
				min-height: 36px;
				font-size: 13.5px;
			}
			.tht-sched-day-grid.has-periods[data-mobile-lane="schedule"] .tht-sched-periods-col {
				display: none;
			}
			.tht-sched-day-grid.has-periods[data-mobile-lane="activities"] .tht-sched-day-col:not(.tht-sched-periods-col) {
				display: none;
			}
			.tht-sched-day-grid.has-periods[data-mobile-lane="activities"] .tht-sched-periods-col {
				display: block;
			}
			.tht-sched-block {
				left: 4px;
				right: 4px;
				padding: 6px 9px;
				gap: 4px;
				min-height: 44px;
			}
			.tht-sched-block.is-habit-slot,
			.tht-sched-block.is-habit-slot.is-short-period {
				padding: 8px 10px;
				min-height: 44px;
				justify-content: flex-start;
			}
			.tht-sched-block,
			.tht-sched-block.is-short-period {
				flex-direction: column;
				align-items: stretch;
				justify-content: flex-start;
				gap: 6px;
				padding: 8px 10px;
			}
			.tht-sched-block .tht-sched-block-head,
			.tht-sched-habit-card .tht-sched-block-head {
				flex: 0 0 auto;
				flex-direction: column;
				align-items: flex-start;
				gap: 4px;
				width: 100%;
				min-width: 0;
				overflow: visible;
			}
			.tht-sched-block .tht-sched-block-title,
			.tht-sched-block .tht-habit-pill,
			.tht-sched-block .tht-sched-event-title {
				max-width: 100%;
				width: 100%;
			}
			.tht-sched-habit-card {
				flex-direction: column;
				align-items: stretch;
				justify-content: flex-start;
				gap: 6px;
				flex: 1 1 auto;
				overflow: visible;
			}
			.tht-sched-habit-card .tht-sched-habit-ctrl {
				flex: 0 0 auto;
				width: 100%;
				justify-content: flex-end;
				margin-left: 0;
				gap: 8px;
				overflow: visible;
			}
			.tht-sched-habit-card .tht-card-action-btn {
				width: 20px;
				height: 20px;
			}
			.tht-sched-block.is-mobile-stacked {
				height: auto !important;
				min-height: 76px;
			}
			.tht-sched-block .tht-time-chip {
				display: inline-flex !important;
			}
			.tht-sched-time-edit {
				min-height: 26px;
				padding: 0 8px;
				font-size: 12px;
			}
			.tht-sched-block .tht-num-step {
				width: 30px;
				height: 30px;
			}
			.tht-sched-block .tht-text-input {
				width: 100%;
				height: 32px;
				font-size: 16px;
			}
			.tht-sched-block .tht-select-trigger,
			.tht-sched-block .tht-sched-act-trigger {
				width: 100%;
				max-width: 100%;
				min-height: 32px;
				padding: 3px 8px;
				margin-left: 0;
				justify-content: space-between;
			}
			.tht-sched-week-head,
			.tht-sched-week-anyrow,
			.tht-sched-week-body {
				grid-template-columns: 44px repeat(var(--tht-wk-cols, 7), minmax(112px, 1fr));
			}
			.tht-sched-week-corner {
				padding-right: 6px;
				font-size: 10px;
			}
			.tht-sched-month-dow {
				padding: 4px 2px;
				font-size: 10px;
			}
			.tht-sched-month-cell {
				min-height: 68px;
				padding: 4px;
			}
			.tht-day-foot .tui-btn-has-icon .tui-btn-lbl,
			.tht-sched-util-right .tui-btn-has-icon .tui-btn-lbl {
				display: none;
			}
			.tht-day-foot .tui-btn-has-icon,
			.tht-sched-util-right .tui-btn-has-icon {
				width: 36px;
				min-width: 36px;
				height: 36px;
				padding: 0;
				justify-content: center;
			}
			.tht-sched-util-right .tui-btn-has-icon .ti {
				font-size: 16px;
			}
			.tui-native-row:has(.tht-habit-row-tail) {
				flex-wrap: wrap;
				row-gap: 6px;
				align-items: center;
			}
			.tui-native-row:has(.tht-habit-row-tail) .tht-list-item-main {
				flex: 1 1 calc(100% - 40px);
				min-width: 0;
			}
			.tui-native-row:has(.tht-habit-row-tail) .tht-habit-row-tail {
				width: 100%;
				justify-content: space-between;
				padding-left: 40px;
				box-sizing: border-box;
				gap: 8px;
			}
			.tui-native-row:has(.tht-habit-row-tail) .tht-habit-row-meta {
				flex-wrap: wrap;
				opacity: 1 !important;
				pointer-events: auto !important;
			}
			.tui-native-row:has(.tht-habit-row-tail) .tht-habit-row-actions {
				position: static;
				transform: none;
				opacity: 1;
				pointer-events: auto;
			}
		}

		.tht-weekly-pill {
			display: inline-flex;
			align-items: center;
			height: 20px;
			padding: 0 7px;
			border-radius: 999px;
			font-size: 11px;
			font-weight: 500;
			color: var(--text-muted);
			background: color-mix(in srgb, var(--text-default) 6%, transparent);
			white-space: nowrap;
			flex-shrink: 0;
		}
		.tht-weekly-pill.is-met {
			color: var(--hab-fg, var(--color-primary-500));
			background: color-mix(in srgb, var(--hab-fg, var(--color-primary-500)) 14%, transparent);
		}
		.tht-card.is-skipped {
			opacity: 0.72;
		}
		.tht-skip-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 24px;
			height: 24px;
			padding: 0;
			border: none;
			border-radius: var(--radius-normal, 5px);
			background: transparent;
			color: var(--text-muted);
			font-size: 14px;
			cursor: pointer;
			opacity: 0;
			transition: opacity 90ms ease, background-color 80ms ease, color 80ms ease;
		}
		.tht-card:hover .tht-skip-btn,
		.tht-card:focus-within .tht-skip-btn,
		.tht-skip-btn:focus-visible {
			opacity: 1;
		}
		.tht-skip-btn:hover {
			color: var(--text-default);
			background: color-mix(in srgb, var(--text-default) 8%, transparent);
		}
		@media (pointer: coarse) {
			.tht-skip-btn {
				opacity: 0.85;
				width: 28px;
				height: 28px;
			}
		}
		.tht-undo-skip-btn {
			height: 24px;
			padding: 0 9px;
			border-radius: var(--radius-normal, 5px);
			border: 1px solid var(--divider-color, var(--cards-border-color));
			background: transparent;
			color: var(--text-default);
			font-family: inherit;
			font-size: 12px;
			font-weight: 500;
			cursor: pointer;
		}
		.tht-undo-skip-btn:hover {
			background: color-mix(in srgb, var(--text-default) 8%, transparent);
		}
		.tht-today-btn {
			height: 26px !important;
			min-height: 26px !important;
			padding: 0 9px !important;
			font-size: 12px !important;
		}
		.tht-month-search-box {
			position: relative;
			display: inline-flex;
			align-items: center;
		}
		.tht-month-search-box .tht-sched-month-search-in {
			padding-right: 26px;
		}
		.tht-month-search-clear {
			position: absolute;
			right: 5px;
			width: 20px;
			height: 20px;
			border: none;
			border-radius: 999px;
			background: transparent;
			color: var(--text-muted);
			font-size: 14px;
			line-height: 1;
			cursor: pointer;
			display: inline-flex;
			align-items: center;
			justify-content: center;
		}
		.tht-month-search-clear:hover {
			color: var(--text-default);
			background: color-mix(in srgb, var(--text-default) 10%, transparent);
		}
		.tht-month-search-pin {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 28px;
			height: 28px;
			padding: 0;
			border: 1px solid var(--divider-color, var(--cards-border-color));
			border-radius: var(--radius-normal, 5px);
			background: var(--cards-bg, transparent);
			color: var(--text-muted);
			cursor: pointer;
			flex-shrink: 0;
			transition: color 80ms ease, background-color 80ms ease, border-color 80ms ease;
		}
		.tht-month-search-pin svg {
			width: 14px;
			height: 14px;
		}
		.tht-month-search-pin:hover {
			color: var(--text-default);
			background: var(--cards-hover-bg, color-mix(in srgb, var(--text-default) 8%, transparent));
		}
		.tht-month-pinned-list {
			display: inline-flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 5px;
		}
		.tht-month-filter-chip {
			display: inline-flex;
			align-items: center;
			gap: 5px;
			height: 26px;
			padding: 0 6px 0 8px;
			border-radius: 999px;
			border: 1px solid color-mix(in srgb, var(--color-primary-500, #3b82f6) 40%, transparent);
			background: color-mix(in srgb, var(--color-primary-500, #3b82f6) 14%, transparent);
			color: var(--text-default);
			font-size: 12px;
			font-weight: 500;
			white-space: nowrap;
		}
		.tht-month-filter-chip svg {
			width: 12px;
			height: 12px;
			color: var(--color-primary-500, #3b82f6);
			flex-shrink: 0;
		}
		.tht-month-filter-chip-rm {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 16px;
			height: 16px;
			padding: 0;
			border: none;
			border-radius: 999px;
			background: transparent;
			color: var(--text-muted);
			font-size: 13px;
			line-height: 1;
			cursor: pointer;
		}
		.tht-month-filter-chip-rm:hover {
			color: var(--text-default);
			background: color-mix(in srgb, var(--text-default) 12%, transparent);
		}
		.tht-toast {
			position: fixed;
			left: 50%;
			bottom: 20px;
			transform: translateX(-50%);
			z-index: 2147483640;
			display: inline-flex;
			align-items: center;
			gap: 6px;
			padding: 7px 14px;
			border-radius: 999px;
			background: var(--cmdpal-bg-color, var(--panel-bg-color));
			color: var(--text-default);
			border: 1px solid var(--divider-color, var(--cards-border-color));
			box-shadow: var(--popover-shadow, 0 8px 24px rgba(0, 0, 0, 0.25));
			font-size: 12.5px;
			font-weight: 500;
			pointer-events: none;
			transition: opacity 160ms ease, transform 160ms ease;
		}
		.tht-toast.is-leaving {
			opacity: 0;
			transform: translateX(-50%) translateY(6px);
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
			.tht-day-pill,
			.tht-row,
			.tht-check,
			.tht-check svg,
			.tht-num-step,
			.tht-select-trigger,
			.tht-pill-remove,
			.tht-text-input,
			.tht-habit-row-meta,
			.tht-rep-seg-btn,
			.tht-rep-week-cell,
			.tht-rep-progress-fill,
			.tht-extra-btn,
			.tht-off-habit-chip,
			.tht-filter-chip,
			.tht-sched-block,
			.tht-sched-event,
			.tht-sched-week-dayhead,
			.tht-sched-month-cell {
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
  function findPropsBarTarget(panelEl) {
    if (!panelEl) return null;
    const pills = panelEl.querySelector(".page-props-pills");
    if (pills) return pills;
    const fallbackBtn = panelEl.querySelector(".page-props-inline-button, .page-props-view-trigger");
    return fallbackBtn?.parentElement || null;
  }
  __name(findPropsBarTarget, "findPropsBarTarget");
  function createJournalTriggerController({
    ui,
    getCatalog,
    getCatalogVersion,
    isJournalRecord: isJournalRecord2,
    onOpenTracker,
    onOpenPlanner,
    onSyncActiveModal
  }) {
    let observer = null;
    let unloaded = false;
    const rafIds = /* @__PURE__ */ new Set();
    const updateProgress = /* @__PURE__ */ __name((record, dayIso) => {
      if (!record || typeof document === "undefined") return;
      const entry = readDayEntry(record);
      const { done, total } = computeDayProgress(getCatalog(), entry.values, dayIso, entry.extraHabits);
      document.querySelectorAll(`.tht-journal-trigger[data-record-guid="${record.guid}"]`).forEach((btn) => {
        const badge = btn.querySelector(".tht-journal-trigger-badge");
        if (badge) {
          badge.textContent = `${done}/${total}`;
          badge.classList.toggle("is-complete", total > 0 && done === total);
        }
      });
    }, "updateProgress");
    const syncAllPanels = /* @__PURE__ */ __name((forceRerender = false) => {
      if (unloaded || typeof document === "undefined") return false;
      const panels = [...ui.getPanels?.() || []];
      const active = ui.getActivePanel?.();
      if (active && !panels.includes(active)) panels.push(active);
      let needsRetry = false;
      const catalog = getCatalog();
      const verStr = String(getCatalogVersion());
      for (const panel of panels) {
        const panelEl = panel?.getElement?.();
        if (!panelEl) continue;
        panelEl.querySelectorAll(".tht-container").forEach((el) => el.remove());
        const record = panel.getActiveRecord?.();
        const existingBtn = panelEl.querySelector(".tht-journal-trigger");
        const existingPlannerBtn = panelEl.querySelector(".tht-planner-trigger");
        if (!record || !isJournalRecord2(record)) {
          if (existingBtn) existingBtn.remove();
          if (existingPlannerBtn) existingPlannerBtn.remove();
          continue;
        }
        const bar = findPropsBarTarget(panelEl);
        if (!bar) {
          needsRetry = true;
          continue;
        }
        if (!forceRerender && existingBtn && existingPlannerBtn && existingBtn.dataset.recordGuid === record.guid && existingBtn.dataset.catalogVersion === verStr && existingBtn.parentElement === bar && existingPlannerBtn.parentElement === bar) {
          continue;
        }
        if (existingBtn) existingBtn.remove();
        if (existingPlannerBtn) existingPlannerBtn.remove();
        const dayEntry = readDayEntry(record);
        const dayIso = extractIsoDateFromRecord(record);
        const { done, total } = computeDayProgress(catalog, dayEntry.values, dayIso, dayEntry.extraHabits);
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
          onOpenTracker?.(record);
        });
        const plannerBtn = document.createElement("button");
        plannerBtn.type = "button";
        plannerBtn.className = "tht-planner-trigger tht-journal-trigger button-none button-small button-minimal-hover";
        plannerBtn.dataset.recordGuid = record.guid;
        plannerBtn.dataset.catalogVersion = verStr;
        plannerBtn.title = "Open Habit Planner";
        plannerBtn.setAttribute("aria-label", "Open Habit Planner");
        plannerBtn.innerHTML = `
				<span class="ti ti-calendar-event" aria-hidden="true"></span>
				<span class="tht-journal-trigger-label">Planner</span>
			`;
        plannerBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          onOpenPlanner?.(dayIso);
        });
        bar.append(plannerBtn, triggerBtn);
      }
      if (forceRerender) onSyncActiveModal?.();
      return needsRetry;
    }, "syncAllPanels");
    const scheduleSync = /* @__PURE__ */ __name((attempt = 0) => {
      if (unloaded || typeof requestAnimationFrame !== "function") return;
      const id = requestAnimationFrame(() => {
        rafIds.delete(id);
        if (unloaded) return;
        const needsRetry = syncAllPanels(false);
        if (needsRetry && attempt < 8) {
          scheduleSync(attempt + 1);
        }
      });
      rafIds.add(id);
    }, "scheduleSync");
    const startObserver = /* @__PURE__ */ __name(() => {
      if (observer || typeof MutationObserver !== "function" || typeof document === "undefined" || !document.body) return;
      observer = new MutationObserver((mutations) => {
        if (mutations.some(shouldSyncTrackerForMutation)) scheduleSync(0);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }, "startObserver");
    const dispose = /* @__PURE__ */ __name(() => {
      unloaded = true;
      observer?.disconnect();
      observer = null;
      for (const id of rafIds) {
        if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(id);
      }
      rafIds.clear();
      if (typeof document !== "undefined") {
        document.querySelectorAll(".tht-container, .tht-journal-trigger, .tht-planner-trigger").forEach((el) => el.remove());
      }
    }, "dispose");
    return {
      startObserver,
      scheduleSync,
      syncAllPanels,
      updateProgress,
      dispose
    };
  }
  __name(createJournalTriggerController, "createJournalTriggerController");

  // plugins/habit-tracker/src/planner-layout.js
  var GRID_START_HOUR = 0;
  var GRID_END_HOUR = 23;
  var HOUR_HEIGHT = 64;
  var BASE_UNIT_PX = 16;
  var MIN_CARD_HEIGHT_PX = 28;
  var PLANNER_ZOOM_LEVELS = [
    { id: "2h", label: "2h", slotMin: 120, hourHeight: 36 },
    { id: "1h", label: "1h", slotMin: 60, hourHeight: 64 },
    { id: "30m", label: "30m", slotMin: 30, hourHeight: 96 },
    { id: "15m", label: "15m", slotMin: 15, hourHeight: 176 }
  ];
  var DEFAULT_ZOOM_INDEX = 1;
  function getMinVisualDurationMin(hourHeight = HOUR_HEIGHT, minHeightPx = MIN_CARD_HEIGHT_PX) {
    const hh = Math.max(16, Number(hourHeight) || HOUR_HEIGHT);
    return Math.max(15, Math.ceil(minHeightPx / hh * 60));
  }
  __name(getMinVisualDurationMin, "getMinVisualDurationMin");
  function snapTopPx(px) {
    return Math.max(0, Math.round(px / BASE_UNIT_PX) * BASE_UNIT_PX);
  }
  __name(snapTopPx, "snapTopPx");
  function snapSlotPx(px) {
    return Math.max(BASE_UNIT_PX * 2, Math.round(px / BASE_UNIT_PX) * BASE_UNIT_PX);
  }
  __name(snapSlotPx, "snapSlotPx");
  function getIsoWeekNumber(d) {
    const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    return Math.ceil(((tmp - yearStart) / 864e5 + 1) / 7);
  }
  __name(getIsoWeekNumber, "getIsoWeekNumber");
  function getWeekStartIso(iso) {
    const d = fromIsoDate(iso);
    const dow = d.getDay();
    const diffToMon = dow === 0 ? -6 : 1 - dow;
    return addDaysIso(iso, diffToMon);
  }
  __name(getWeekStartIso, "getWeekStartIso");
  function parsePeriodSlot(period, idx = 0, isoDate = null) {
    const resolved = isoDate ? resolveScheduleForDate(period, isoDate) : period;
    const raw = formatHabitTimeRange(resolved) || String(period?.time || "").trim();
    const rangeMatch = raw.match(/(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})/);
    if (rangeMatch) {
      const sMin2 = Math.min(23, Number(rangeMatch[1])) * 60 + Math.min(59, Number(rangeMatch[2]));
      const eMin2 = Math.min(24, Number(rangeMatch[3])) * 60 + Math.min(59, Number(rangeMatch[4]));
      const safeEnd = Math.max(sMin2 + 30, eMin2);
      return {
        startMin: sMin2,
        endMin: safeEnd,
        label: `${String(Math.floor(sMin2 / 60)).padStart(2, "0")}:${String(sMin2 % 60).padStart(2, "0")} \u2013 ${String(Math.floor(safeEnd / 60)).padStart(2, "0")}:${String(safeEnd % 60).padStart(2, "0")}`
      };
    }
    const singleMatch = raw.match(/(\d{1,2}):(\d{2})/);
    if (singleMatch) {
      const sMin2 = Math.min(23, Number(singleMatch[1])) * 60 + Math.min(59, Number(singleMatch[2]));
      const eMin2 = Math.min(24 * 60, sMin2 + 30);
      return {
        startMin: sMin2,
        endMin: eMin2,
        label: `${String(Math.floor(sMin2 / 60)).padStart(2, "0")}:${String(sMin2 % 60).padStart(2, "0")}`
      };
    }
    const id = String(period?.id || "").toLowerCase();
    let defaultHour = 8 + idx * 2;
    if (id.includes("morning")) defaultHour = 8;
    else if (id.includes("lunch") || id.includes("afternoon")) defaultHour = 13;
    else if (id.includes("evening") || id.includes("before_night")) defaultHour = 17;
    else if (id.includes("night")) defaultHour = 20;
    defaultHour = Math.max(GRID_START_HOUR, Math.min(GRID_END_HOUR - 1, defaultHour));
    const sMin = defaultHour * 60;
    const eMin = sMin + 60;
    return {
      startMin: sMin,
      endMin: eMin,
      label: `${String(defaultHour).padStart(2, "0")}:00 \u2013 ${String(defaultHour + 1).padStart(2, "0")}:00`
    };
  }
  __name(parsePeriodSlot, "parsePeriodSlot");
  function computeOverlapColumns(items, minDurationMin = 30) {
    if (!Array.isArray(items) || items.length === 0) return [];
    const minDur = Math.max(15, Number(minDurationMin) || 30);
    const normalized = items.map((it) => ({
      ...it,
      startMin: Number(it.startMin) || 0,
      endMin: Math.max((Number(it.startMin) || 0) + minDur, Number(it.endMin) || 0)
    })).sort((a, b) => a.startMin - b.startMin || b.endMin - b.startMin - (a.endMin - a.startMin));
    const clusters = [];
    let curCluster = [];
    let clusterEnd = -Infinity;
    for (const item of normalized) {
      if (curCluster.length === 0 || item.startMin < clusterEnd) {
        curCluster.push(item);
        if (item.endMin > clusterEnd) clusterEnd = item.endMin;
      } else {
        clusters.push(curCluster);
        curCluster = [item];
        clusterEnd = item.endMin;
      }
    }
    if (curCluster.length > 0) clusters.push(curCluster);
    const out = [];
    for (const cluster of clusters) {
      const colEnds = [];
      for (const item of cluster) {
        let placed = -1;
        for (let c = 0; c < colEnds.length; c++) {
          if (colEnds[c] <= item.startMin) {
            placed = c;
            colEnds[c] = item.endMin;
            break;
          }
        }
        if (placed === -1) {
          placed = colEnds.length;
          colEnds.push(item.endMin);
        }
        item.col = placed;
      }
      const totalCols = Math.max(1, colEnds.length);
      for (const item of cluster) {
        item.totalCols = totalCols;
        out.push(item);
      }
    }
    return out;
  }
  __name(computeOverlapColumns, "computeOverlapColumns");
  function normIsoDate(raw) {
    const s = String(raw || "").trim();
    if (/^\d{8}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
  }
  __name(normIsoDate, "normIsoDate");
  function normClockTime(raw) {
    const t = typeof raw === "string" ? raw : raw?.t || "";
    const s = String(t || "").trim();
    if (/^\d{4,6}$/.test(s)) return `${s.slice(0, 2)}:${s.slice(2, 4)}`;
    const m = s.match(/^(\d{1,2}):(\d{2})$/);
    return m ? `${m[1].padStart(2, "0")}:${m[2]}` : "";
  }
  __name(normClockTime, "normClockTime");
  function parseDtTimeRange(dtSeg, fallbackTime = "") {
    const rawStart = dtSeg?.text?.t?.t || fallbackTime || "";
    const rawEnd = dtSeg?.text?.r?.t?.t || "";
    let startTime = "";
    let endTime = normClockTime(rawEnd);
    const mRange = String(rawStart || "").match(/^(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})$/);
    if (mRange) {
      startTime = mRange[1].padStart(5, "0");
      endTime = mRange[2].padStart(5, "0");
    } else {
      startTime = normClockTime(rawStart);
    }
    return { startTime, endTime };
  }
  __name(parseDtTimeRange, "parseDtTimeRange");
  function extractLineLabelAndLinks(segments = [], resolveRefTitle = null, { stripTags = null } = {}) {
    const textParts = [];
    const linkTags = [];
    for (const s of segments || []) {
      if (!s || s.type === "datetime") continue;
      if (s.type === "hashtag" && typeof s.text === "string") {
        const normTag = s.text.trim().replace(/^#+/, "").toLowerCase();
        if (stripTags && normTag && stripTags.has(normTag)) continue;
        textParts.push(s.text);
      } else if (typeof s.text === "string") {
        let txt = s.text;
        if (stripTags && stripTags.size > 0 && txt.includes("#")) {
          txt = txt.replace(/(^|\s)#([^\s#.,;:!?()[\]{}]+)/g, (full, pre, tok) => stripTags.has(tok.toLowerCase()) ? pre : full);
        }
        textParts.push(txt);
      } else if (s.text && typeof s.text === "object") {
        const resolved = s.text.title || s.text.name || s.text.label || (s.text.guid && typeof resolveRefTitle === "function" ? resolveRefTitle(s.text.guid) : "") || s.text.url || "";
        if (resolved) {
          const clean = String(resolved).trim();
          textParts.push(clean);
          if (s.type === "ref" || s.type === "linkobj" || s.type === "mention" || s.text.guid) {
            linkTags.push(clean);
          }
        }
      } else if (typeof s.title === "string" && s.title.trim()) {
        const clean = s.title.trim();
        textParts.push(clean);
        linkTags.push(clean);
      }
    }
    return {
      label: textParts.join(" ").replace(/\s+/g, " ").trim(),
      linkTags
    };
  }
  __name(extractLineLabelAndLinks, "extractLineLabelAndLinks");
  function parseTaskMeta(task, currentIso, resolveRefTitle = null) {
    const isDone = task?.isTaskCompleted?.() === true || task?.props?.done === "done" || task?.status === "done";
    const { label: rawLabel, linkTags } = extractLineLabelAndLinks(task?.segments, resolveRefTitle);
    const label = rawLabel || "Untitled task";
    const dtSeg = (task?.segments || []).find((s) => s.type === "datetime");
    const taskIso = normIsoDate(dtSeg?.text?.d);
    const rangeEndIso = normIsoDate(dtSeg?.text?.r?.d);
    let completedIso = "";
    if (isDone) {
      const rawComp = task?.props?.completed_at;
      if (rawComp instanceof Date && !Number.isNaN(rawComp.getTime())) {
        const y = rawComp.getFullYear();
        const m = String(rawComp.getMonth() + 1).padStart(2, "0");
        const d = String(rawComp.getDate()).padStart(2, "0");
        completedIso = `${y}-${m}-${d}`;
      } else if (typeof rawComp === "string") {
        completedIso = normIsoDate(rawComp.slice(0, 10));
      }
    }
    let startIso = taskIso || completedIso || "";
    let endIso = startIso;
    if (startIso && rangeEndIso && rangeEndIso > endIso) endIso = rangeEndIso;
    if (isDone && completedIso && startIso) {
      if (completedIso < startIso) startIso = completedIso;
      if (completedIso > endIso) endIso = completedIso;
    }
    const isOverdue = Boolean(taskIso && currentIso && taskIso < currentIso && !isDone);
    const { startTime, endTime } = parseDtTimeRange(dtSeg, typeof task?.props?.time === "string" ? task.props.time : "");
    return { task, isDone, isOverdue, taskIso, startIso, endIso, completedIso, label, linkTags, startTime, endTime };
  }
  __name(parseTaskMeta, "parseTaskMeta");
  function parseJournalTimedLine(lineItem, dayIso, resolveRefTitle = null) {
    if (!lineItem || lineItem.type === "task") return null;
    const dtSeg = (lineItem.segments || []).find((s) => s?.type === "datetime");
    if (!dtSeg) return null;
    const { startTime, endTime } = parseDtTimeRange(dtSeg);
    if (!startTime) return null;
    const startIso = normIsoDate(dtSeg?.text?.d) || normIsoDate(dayIso);
    if (!startIso) return null;
    const rangeEndIso = normIsoDate(dtSeg?.text?.r?.d);
    const endIso = rangeEndIso && rangeEndIso > startIso ? rangeEndIso : startIso;
    const { label } = extractLineLabelAndLinks(lineItem.segments, resolveRefTitle);
    if (!label) return null;
    return {
      guid: lineItem.guid || `journal:${startIso}:${startTime}:${label}`,
      title: label,
      icon: "ti-notes",
      isJournalLine: true,
      startIso,
      endIso,
      startTime,
      endTime,
      color: "blue"
    };
  }
  __name(parseJournalTimedLine, "parseJournalTimedLine");
  function parseJournalTagLine(lineItem, dayIso, tagRules = [], resolveRefTitle = null) {
    if (!lineItem || lineItem.type === "task") return null;
    if (!Array.isArray(tagRules) || tagRules.length === 0) return null;
    const rulesByKey = /* @__PURE__ */ new Map();
    for (const rule of tagRules) {
      if (!rule || rule.enabled === false || typeof rule.tag !== "string") continue;
      const key = rule.tag.trim().replace(/^#+/, "").toLowerCase();
      if (key && !rulesByKey.has(key)) rulesByKey.set(key, rule);
    }
    if (rulesByKey.size === 0) return null;
    let matchedRule = null;
    const matchedKeys = /* @__PURE__ */ new Set();
    for (const s of lineItem.segments || []) {
      if (!s) continue;
      if (s.type === "hashtag" && typeof s.text === "string") {
        const key = s.text.trim().replace(/^#+/, "").toLowerCase();
        const rule = rulesByKey.get(key);
        if (rule) {
          if (!matchedRule) matchedRule = rule;
          matchedKeys.add(key);
        }
      } else if (s.type === "text" && typeof s.text === "string" && s.text.includes("#")) {
        const re = /(^|\s)#([^\s#.,;:!?()[\]{}]+)/g;
        let m;
        while (m = re.exec(s.text)) {
          const key = m[2].toLowerCase();
          const rule = rulesByKey.get(key);
          if (rule) {
            if (!matchedRule) matchedRule = rule;
            matchedKeys.add(key);
          }
        }
      }
    }
    if (!matchedRule) return null;
    const dtSeg = (lineItem.segments || []).find((s) => s?.type === "datetime");
    const startIso = normIsoDate(dtSeg?.text?.d) || normIsoDate(dayIso);
    if (!startIso) return null;
    const rangeEndIso = normIsoDate(dtSeg?.text?.r?.d);
    const endIso = rangeEndIso && rangeEndIso > startIso ? rangeEndIso : startIso;
    const { startTime, endTime } = dtSeg ? parseDtTimeRange(dtSeg) : { startTime: "", endTime: "" };
    const { label: cleanLabel } = extractLineLabelAndLinks(lineItem.segments, resolveRefTitle, { stripTags: matchedKeys });
    const title = cleanLabel || matchedRule.tag;
    const journalTag = matchedRule.tag.startsWith("#") ? matchedRule.tag : `#${matchedRule.tag}`;
    return {
      guid: lineItem.guid || `journal-tag:${journalTag.toLowerCase()}:${startIso}:${startTime}:${title}`,
      title,
      icon: matchedRule.icon || "ti-notebook",
      color: matchedRule.color || "purple",
      isJournalLine: true,
      isJournalLog: true,
      journalTag,
      startIso,
      endIso,
      startTime,
      endTime
    };
  }
  __name(parseJournalTagLine, "parseJournalTagLine");
  function packMonthWeekSpans(weekIsos, events = []) {
    if (!Array.isArray(weekIsos) || weekIsos.length !== 7) {
      return { spans: [], laneCount: 0, spannedEvents: /* @__PURE__ */ new Set() };
    }
    const weekStart = weekIsos[0];
    const weekEnd = weekIsos[6];
    const seen = /* @__PURE__ */ new Set();
    const multi = [];
    for (const ev of events || []) {
      if (!ev || seen.has(ev)) continue;
      if (!ev.startIso || !ev.endIso || ev.endIso <= ev.startIso) continue;
      if (ev.startIso > weekEnd || ev.endIso < weekStart) continue;
      seen.add(ev);
      const startCol = ev.startIso <= weekStart ? 0 : weekIsos.indexOf(ev.startIso);
      const endCol = ev.endIso >= weekEnd ? 6 : weekIsos.indexOf(ev.endIso);
      if (startCol < 0 || endCol < 0 || endCol < startCol) continue;
      multi.push({
        event: ev,
        startCol,
        endCol,
        contLeft: ev.startIso < weekStart,
        contRight: ev.endIso > weekEnd
      });
    }
    multi.sort((a, b) => a.startCol - b.startCol || b.endCol - b.startCol - (a.endCol - a.startCol));
    const laneEndCol = [];
    const spans = [];
    for (const item of multi) {
      let lane = laneEndCol.findIndex((lastCol) => lastCol < item.startCol);
      if (lane < 0) {
        lane = laneEndCol.length;
        laneEndCol.push(item.endCol);
      } else {
        laneEndCol[lane] = item.endCol;
      }
      spans.push({ ...item, lane });
    }
    return { spans, laneCount: laneEndCol.length, spannedEvents: seen };
  }
  __name(packMonthWeekSpans, "packMonthWeekSpans");

  // plugins/habit-tracker/src/planner-repo.js
  var COLOR_PALETTE = ["blue", "green", "orange", "purple", "pink", "cyan", "yellow", "red"];
  function createPlannerRepository(dataApi, getCatalog) {
    const getCollectionsMeta = /* @__PURE__ */ __name(async () => {
      if (!dataApi || typeof dataApi.getAllCollections !== "function") return [];
      try {
        const cols = await dataApi.getAllCollections();
        return (cols || []).map((col) => {
          const cfg = col.getConfiguration?.() || {};
          const fields = Array.isArray(cfg.fields) ? cfg.fields.filter((f) => f && f.active !== false) : [];
          const views = Array.isArray(cfg.views) ? cfg.views : [];
          const dateFields = fields.filter((f) => f.type === "datetime" && f.id !== "created_at" && f.id !== "updated_at").map((f) => ({ id: f.id, label: f.label || f.id, icon: f.icon || "ti-calendar-event" }));
          const choiceFields = fields.filter((f) => f.type === "choice" && f.id !== "collection").map((f) => ({ id: f.id, label: f.label || f.id, icon: f.icon || "ti-tag", choices: f.choices || [] }));
          return {
            guid: col.guid,
            name: col.getName?.() || cfg.name || "Collection",
            icon: cfg.icon || "ti-folder",
            isJournal: typeof col.isJournalPlugin === "function" && col.isJournalPlugin(),
            hasCalendarView: views.some((v) => v?.type === "calendar"),
            dateFields,
            choiceFields,
            _col: col
          };
        });
      } catch {
        return [];
      }
    }, "getCollectionsMeta");
    const getEventsForRange = /* @__PURE__ */ __name(async (startIso, endIso) => {
      const integ = getCatalog()?.calendarIntegration;
      if (integ?.enabled === false) return [];
      const cols = await getCollectionsMeta();
      const eligible = cols.filter((c) => !c.isJournal);
      const sources = Array.isArray(integ?.sources) && integ.sources.length > 0 ? integ.sources.filter((s) => s && s.enabled !== false) : [{
        collectionGuid: integ?.collectionGuid || "",
        dateFieldId: integ?.dateFieldId || "",
        colorFieldId: integ?.colorFieldId || "",
        enabled: true
      }];
      const events = [];
      const seenEventKeys = /* @__PURE__ */ new Set();
      const sourceConfigs = sources.map((src) => {
        const targetColMeta = src.collectionGuid && eligible.find((c) => c.guid === src.collectionGuid) || !src.collectionGuid && (eligible.find((c) => c.name.toLowerCase() === "calendar") || eligible.find((c) => c.hasCalendarView) || eligible.find((c) => c.dateFields.length > 0)) || null;
        if (!targetColMeta || !targetColMeta._col) return null;
        const dateField = src.dateFieldId && targetColMeta.dateFields.find((f) => f.id === src.dateFieldId) || targetColMeta.dateFields[0] || null;
        if (!dateField) return null;
        const colorField = src.colorFieldId && targetColMeta.choiceFields.find((f) => f.id === src.colorFieldId) || targetColMeta.choiceFields[0] || null;
        return { src, targetColMeta, dateField, colorField };
      }).filter(Boolean);
      const recordsBySource = await Promise.all(
        sourceConfigs.map(async (cfg) => {
          try {
            return await cfg.targetColMeta._col.getAllRecords?.() || [];
          } catch (err) {
            console.error("[Habit Tracker] Failed to load events for Planner:", err);
            return [];
          }
        })
      );
      sourceConfigs.forEach(({ src, targetColMeta, dateField, colorField }, idx) => {
        const choiceColorMap = /* @__PURE__ */ new Map();
        if (colorField && Array.isArray(colorField.choices)) {
          colorField.choices.forEach((ch, chIdx) => {
            if (!ch?.id) return;
            const rawC = String(ch.color || "").toLowerCase();
            const mapped = COLOR_PALETTE.includes(rawC) ? rawC : COLOR_PALETTE[(Number.isFinite(Number(ch.color)) ? Math.abs(Number(ch.color)) : chIdx) % COLOR_PALETTE.length];
            choiceColorMap.set(ch.id, mapped);
          });
        }
        for (const rec of recordsBySource[idx]) {
          const prop = rec?.prop?.(dateField.id) || rec?.prop?.(dateField.label);
          if (!prop) continue;
          const dtList = [];
          if (typeof prop.datetimes === "function") {
            for (const dt of prop.datetimes() || []) {
              const v = typeof dt?.value === "function" ? dt.value() : dt;
              if (v && typeof v === "object") dtList.push(v);
            }
          }
          if (dtList.length === 0 && typeof prop.datetime === "function") {
            const dt = prop.datetime();
            const v = typeof dt?.value === "function" ? dt.value() : dt;
            if (v && typeof v === "object") dtList.push(v);
          }
          if (dtList.length === 0 && typeof prop.val === "function") {
            const rawVal = prop.val();
            if (Array.isArray(rawVal)) {
              for (const item of rawVal) {
                if (item && typeof item === "object" && item.d) dtList.push(item);
              }
            } else if (rawVal && typeof rawVal === "object" && rawVal.d) {
              dtList.push(rawVal);
            }
          }
          if (dtList.length === 0) continue;
          let color = COLOR_PALETTE.includes(src.defaultColor) ? src.defaultColor : "blue";
          if (colorField) {
            const cProp = rec.prop?.(colorField.id) || rec.prop?.(colorField.label);
            const cid = (typeof cProp?.choice === "function" ? cProp.choice() : null) || (typeof cProp?.selectedChoices === "function" ? cProp.selectedChoices()[0] : null) || (typeof cProp?.val === "function" ? Array.isArray(cProp.val()) ? cProp.val()[0] : cProp.val() : null);
            if (cid && choiceColorMap.has(cid)) color = choiceColorMap.get(cid);
          }
          const title = (typeof rec.getName === "function" ? rec.getName() : rec.name) || "Event";
          dtList.forEach((dtObj, dtIdx) => {
            if (!dtObj || !dtObj.d) return;
            const evStart = normIsoDate(dtObj.d);
            if (!evStart) return;
            const evEnd = dtObj.r?.d ? normIsoDate(dtObj.r.d) || evStart : evStart;
            if (evEnd < startIso || evStart > endIso) return;
            const dedupKey = `${rec.guid}|${dateField.id}|${dtIdx}`;
            if (seenEventKeys.has(dedupKey)) return;
            seenEventKeys.add(dedupKey);
            events.push({
              guid: rec.guid,
              title,
              collectionGuid: targetColMeta.guid,
              collectionName: targetColMeta.name,
              dateFieldId: dateField.id,
              colorFieldId: colorField?.id || "",
              colorChoices: colorField?.choices || [],
              startIso: evStart,
              endIso: evEnd,
              startTime: normClockTime(dtObj.t),
              endTime: normClockTime(dtObj.r?.t),
              color,
              record: rec
            });
          });
        }
      });
      return events;
    }, "getEventsForRange");
    const updateEvent = /* @__PURE__ */ __name(async (ev, patch) => {
      const rec = ev?.record;
      if (!rec || !patch) return false;
      try {
        if (typeof patch.title === "string" && patch.title.trim() && patch.title.trim() !== ev.title) {
          const cleanTitle = patch.title.trim();
          if (typeof rec.setName === "function") {
            await rec.setName(cleanTitle);
          } else {
            const tProp = rec.prop?.("title");
            if (typeof tProp?.set === "function") await tProp.set(cleanTitle);
          }
        }
        if (patch.startIso) {
          const prop = rec.prop?.(ev.dateFieldId || "when") || rec.prop?.("When") || rec.prop?.("Date");
          if (prop && typeof prop.set === "function") {
            const toCompact = /* @__PURE__ */ __name((iso) => String(iso).replace(/-/g, ""), "toCompact");
            const toTimeCompact = /* @__PURE__ */ __name((hhmm) => hhmm ? String(hhmm).replace(":", "") : "", "toTimeCompact");
            const nextVal = { d: toCompact(patch.startIso) };
            if (patch.startTime) nextVal.t = { t: toTimeCompact(patch.startTime) };
            if (patch.endIso && patch.endIso !== patch.startIso || patch.endTime) {
              nextVal.r = { d: toCompact(patch.endIso || patch.startIso) };
              if (patch.endTime) nextVal.r.t = { t: toTimeCompact(patch.endTime) };
            }
            await prop.set(nextVal);
          }
        }
        if (typeof patch.color === "string" && patch.color && patch.color !== ev.color) {
          let fieldId = ev.colorFieldId;
          let choices = ev.colorChoices || [];
          if (!fieldId && ev.collectionGuid) {
            const created = await createColorChoiceField(ev.collectionGuid);
            if (created) {
              fieldId = created.id;
              choices = created.choices || [];
              ev.colorFieldId = fieldId;
              ev.colorChoices = choices;
            }
          }
          const cProp = (fieldId ? rec.prop?.(fieldId) : null) || rec.prop?.("Color") || rec.prop?.("color");
          if (cProp && typeof cProp.set === "function") {
            const matched = choices.find((c) => c && (c.color === patch.color || c.id === patch.color || c.label?.toLowerCase() === patch.color));
            await cProp.set(matched ? matched.id : patch.color);
          }
        }
        return true;
      } catch (err) {
        console.error("[Habit Tracker] Failed to update event:", err);
        return false;
      }
    }, "updateEvent");
    const refTitleCache = /* @__PURE__ */ new Map();
    const resolveRefTitle = /* @__PURE__ */ __name((guid) => {
      if (!guid) return "";
      if (refTitleCache.has(guid)) return refTitleCache.get(guid);
      let title = "";
      try {
        const rec = dataApi?.getRecord?.(guid);
        title = (typeof rec?.getName === "function" ? rec.getName() : rec?.name) || "";
      } catch {
      }
      refTitleCache.set(guid, title);
      return title;
    }, "resolveRefTitle");
    const getTasksForDay = /* @__PURE__ */ __name(async (iso, dayRecord = null) => {
      refTitleCache.clear();
      const seen = /* @__PURE__ */ new Set();
      const metas = [];
      const addTask = /* @__PURE__ */ __name((item, sourceKind = "journal", precomputed = null) => {
        if (!item || item.type !== "task") return null;
        const id = item.guid || `${sourceKind}:${metas.length}`;
        if (seen.has(id)) return null;
        seen.add(id);
        const meta = precomputed || parseTaskMeta(item, iso, resolveRefTitle);
        metas.push(meta);
        return meta;
      }, "addTask");
      if (dayRecord && typeof dayRecord.getLineItems === "function") {
        try {
          const items = await dayRecord.getLineItems(false);
          for (const it of items || []) addTask(it, "journal");
        } catch {
        }
      }
      if (dataApi && typeof dataApi.searchByQuery === "function") {
        try {
          const res = await dataApi.searchByQuery("@task", 250);
          for (const item of res?.lines || []) {
            if (!item || item.type !== "task") continue;
            const meta = parseTaskMeta(item, iso, resolveRefTitle);
            if (!meta.taskIso) continue;
            if (meta.taskIso === iso || meta.isOverdue) {
              addTask(item, "upcoming", meta);
            }
          }
        } catch {
        }
      }
      return metas.sort((a, b) => {
        if (a.isDone !== b.isDone) return a.isDone ? 1 : -1;
        if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
        return 0;
      });
    }, "getTasksForDay");
    const toLocalIsoFromDate = /* @__PURE__ */ __name((dt) => dt instanceof Date && !Number.isNaN(dt.getTime()) ? getLocalIsoDate(dt) : "", "toLocalIsoFromDate");
    const getTasksForRange = /* @__PURE__ */ __name(async (startIso = "", endIso = "", todayIso = "", dayRecordsByIso = null) => {
      refTitleCache.clear();
      const items = [];
      const byGuid = /* @__PURE__ */ new Map();
      const mentionsByGuid = /* @__PURE__ */ new Map();
      const recordMention = /* @__PURE__ */ __name((guid, iso) => {
        if (!guid || !iso) return;
        const cur = mentionsByGuid.get(guid);
        if (!cur) {
          mentionsByGuid.set(guid, { first: iso, last: iso });
        } else {
          if (iso < cur.first) cur.first = iso;
          if (iso > cur.last) cur.last = iso;
        }
      }, "recordMention");
      if (dayRecordsByIso && typeof dayRecordsByIso.entries === "function") {
        await Promise.all(
          [...dayRecordsByIso.entries()].map(async ([iso, rec]) => {
            if (!rec || typeof rec.getLineItems !== "function") return;
            try {
              const lineItems = await rec.getLineItems(false);
              for (const li of lineItems || []) {
                if (!li) continue;
                if (li.type === "task" && li.guid) {
                  if (!byGuid.has(li.guid)) byGuid.set(li.guid, li);
                  recordMention(li.guid, iso);
                }
                for (const seg of li.segments || []) {
                  if (seg?.type === "ref" && seg.text?.guid) {
                    recordMention(seg.text.guid, iso);
                  }
                }
              }
            } catch {
            }
          })
        );
      }
      if (dataApi && typeof dataApi.searchByQuery === "function") {
        try {
          const res = await dataApi.searchByQuery("@task", 1e3);
          for (const item of res?.lines || []) {
            if (!item || item.type !== "task") continue;
            const id = item.guid || `task:${byGuid.size}`;
            if (!byGuid.has(id)) byGuid.set(id, item);
          }
        } catch {
        }
      }
      for (const [id, item] of byGuid.entries()) {
        const meta = parseTaskMeta(item, todayIso || endIso || startIso, resolveRefTitle);
        let record = null;
        try {
          record = item.getRecord?.() || null;
        } catch {
        }
        let journalIso = "";
        if (record && typeof record.getJournalDetails === "function") {
          const jd = record.getJournalDetails();
          const rawJd = String(jd?.date || "").trim();
          if (/^\d{8}$/.test(rawJd)) journalIso = `${rawJd.slice(0, 4)}-${rawJd.slice(4, 6)}-${rawJd.slice(6, 8)}`;
          else if (/^\d{4}-\d{2}-\d{2}$/.test(rawJd)) journalIso = rawJd;
        }
        const mention = mentionsByGuid.get(id) || (record?.guid ? mentionsByGuid.get(record.guid) : null);
        const dates = [];
        if (meta.startIso) dates.push(meta.startIso);
        if (meta.endIso) dates.push(meta.endIso);
        if (journalIso) dates.push(journalIso);
        if (mention) {
          dates.push(mention.first, mention.last);
        }
        if (dates.length === 0) {
          const singleDay = meta.isDone ? toLocalIsoFromDate(item.getUpdatedAt?.()) : toLocalIsoFromDate(item.getCreatedAt?.()) || toLocalIsoFromDate(item.getUpdatedAt?.());
          if (singleDay) dates.push(singleDay);
        }
        if (dates.length === 0) continue;
        dates.sort();
        const tStart = dates[0];
        const tEnd = dates[dates.length - 1];
        if (startIso && endIso && (tEnd < startIso || tStart > endIso)) continue;
        items.push({
          guid: id,
          title: meta.label,
          startIso: tStart,
          endIso: tEnd,
          startTime: meta.startTime || "",
          endTime: meta.endTime || "",
          isDone: meta.isDone,
          isOverdue: meta.isOverdue,
          color: meta.isDone ? "green" : meta.isOverdue ? "red" : "blue",
          task: item,
          record
        });
      }
      return items.sort((a, b) => {
        if (a.startIso !== b.startIso) return a.startIso.localeCompare(b.startIso);
        return String(a.startTime || "").localeCompare(String(b.startTime || ""));
      });
    }, "getTasksForRange");
    const updateTaskTime = /* @__PURE__ */ __name(async (pt, startTime, endTime, fallbackIso) => {
      const task = pt?.task;
      if (!task) return false;
      const nextVal = startTime ? endTime ? `${startTime}-${endTime}` : startTime : "";
      try {
        await task.setMetaProperty?.("time", nextVal || null);
        if (Array.isArray(task.segments) && typeof task.setSegments === "function") {
          const segs = task.segments.map((seg) => seg && typeof seg.text === "object" && seg.text !== null ? { ...seg, text: { ...seg.text } } : { ...seg });
          const dtIdx = segs.findIndex((seg) => seg?.type === "datetime");
          const compactDate = (pt.taskIso || fallbackIso).replace(/-/g, "");
          const toT = /* @__PURE__ */ __name((hhmm) => hhmm ? { t: `${hhmm.replace(":", "")}00` } : null, "toT");
          if (dtIdx !== -1) {
            const curDt = { ...segs[dtIdx].text || {}, d: segs[dtIdx].text?.d || compactDate };
            if (startTime) {
              curDt.t = toT(startTime);
              if (endTime) curDt.r = { d: curDt.r?.d || curDt.d, t: toT(endTime) };
              else if (curDt.r && !curDt.r.d) delete curDt.r;
              else if (curDt.r) delete curDt.r.t;
            } else {
              delete curDt.t;
              if (curDt.r) delete curDt.r.t;
            }
            segs[dtIdx].text = curDt;
            await task.setSegments(segs);
          } else if (startTime) {
            const newDt = { d: compactDate, t: toT(startTime) };
            if (endTime) newDt.r = { d: compactDate, t: toT(endTime) };
            segs.push({ type: "datetime", text: newDt });
            await task.setSegments(segs);
          }
        }
        return true;
      } catch {
        return false;
      }
    }, "updateTaskTime");
    const createColorChoiceField = /* @__PURE__ */ __name(async (collectionGuid) => {
      if (!collectionGuid || !dataApi || typeof dataApi.getAllCollections !== "function") return null;
      try {
        const cols = await dataApi.getAllCollections();
        const col = (cols || []).find((c) => c?.guid === collectionGuid);
        if (!col || typeof col.getConfiguration !== "function" || typeof col.saveConfiguration !== "function") return null;
        const cfg = col.getConfiguration();
        if (!cfg || !Array.isArray(cfg.fields)) return null;
        const existing = cfg.fields.find((f) => f && f.active !== false && f.type === "choice" && f.label?.toLowerCase() === "color");
        if (existing) return { id: existing.id, label: existing.label, icon: existing.icon || "ti-palette", choices: existing.choices || [] };
        const usedIds = new Set(cfg.fields.map((f) => f?.id).filter(Boolean));
        let id = "color";
        let n = 2;
        while (usedIds.has(id)) {
          id = `color_${n++}`;
        }
        const choices = COLOR_PALETTE.map((c) => ({
          id: c,
          label: c.charAt(0).toUpperCase() + c.slice(1),
          color: c,
          active: true
        }));
        const newField = { id, label: "Color", type: "choice", icon: "ti-palette", choices, active: true };
        const pageFieldIds = Array.isArray(cfg.page_field_ids) ? [...cfg.page_field_ids, id] : void 0;
        await col.saveConfiguration({
          ...cfg,
          fields: [...cfg.fields, newField],
          ...pageFieldIds ? { page_field_ids: pageFieldIds } : {}
        });
        return { id, label: newField.label, icon: newField.icon, choices };
      } catch (err) {
        console.error("[Habit Tracker] Failed to create Color field:", err);
        return null;
      }
    }, "createColorChoiceField");
    const getJournalTimedEvents = /* @__PURE__ */ __name(async (dayRecordsByIso, startIso = "", endIso = "") => {
      refTitleCache.clear();
      if (!dayRecordsByIso || typeof dayRecordsByIso.entries !== "function") return [];
      const integ = getCatalog?.()?.calendarIntegration;
      const rawTagRules = integ?.journalTags === void 0 ? DEFAULT_PLANNER_JOURNAL_TAGS : integ.journalTags;
      const tagRules = integ?.journalTagsEnabled === false ? [] : Array.isArray(rawTagRules) ? rawTagRules.filter((t) => t && t.enabled !== false && t.tag) : [];
      const events = [];
      const seen = /* @__PURE__ */ new Set();
      await Promise.all(
        Array.from(dayRecordsByIso.entries()).map(async ([dayIso, rec]) => {
          if (!rec || typeof rec.getLineItems !== "function") return;
          try {
            const items = await rec.getLineItems(false);
            for (const li of items || []) {
              const ev = (tagRules.length > 0 ? parseJournalTagLine(li, dayIso, tagRules, resolveRefTitle) : null) || parseJournalTimedLine(li, dayIso, resolveRefTitle);
              if (!ev) continue;
              if (startIso && ev.endIso < startIso) continue;
              if (endIso && ev.startIso > endIso) continue;
              if (seen.has(ev.guid)) continue;
              seen.add(ev.guid);
              events.push({ ...ev, record: rec });
            }
          } catch {
          }
        })
      );
      return events;
    }, "getJournalTimedEvents");
    return {
      getCollectionsMeta,
      getEventsForRange,
      getJournalTimedEvents,
      updateEvent,
      getTasksForDay,
      getTasksForRange,
      updateTaskTime,
      createColorChoiceField
    };
  }
  __name(createPlannerRepository, "createPlannerRepository");

  // plugins/habit-tracker/src/pill-select.js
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
  function openSelectDropdown({ triggerEl, habit, getOptions = null, getValue, onChangeValue, onAddOption, onClose }) {
    closeActivePopover();
    const isMulti = habit.type === "multiselect";
    const toSelectOpt = /* @__PURE__ */ __name((o) => ({ value: o.id, label: o.label, color: o.color, icon: o.icon }), "toSelectOpt");
    const readOptions = /* @__PURE__ */ __name(() => typeof getOptions === "function" ? getOptions() : habit.options || [], "readOptions");
    openSelectPopover({
      triggerEl,
      getOptions: /* @__PURE__ */ __name(() => (readOptions() || []).map(toSelectOpt), "getOptions"),
      getValue,
      multiple: isMulti,
      sortSelectedFirst: true,
      header: "Search option\u2026",
      emptyText: "No matching options.",
      emptyAllText: "No options yet. Type to create one.",
      minWidth: 210,
      onChange: /* @__PURE__ */ __name((next) => onChangeValue(next), "onChange"),
      onCreateOption: typeof onAddOption === "function" ? async (label) => {
        const created = await onAddOption(habit.id, label);
        return created ? toSelectOpt(created) : null;
      } : null,
      renderOption: /* @__PURE__ */ __name((opt, isSelected) => {
        const main = document.createElement("span");
        main.className = "tui-popover-item-main";
        if (isSelected) {
          const dotCheck = document.createElement("span");
          dotCheck.className = "tht-dropdown-dot-check";
          dotCheck.innerHTML = CHECK_SVG;
          main.appendChild(dotCheck);
        }
        const pill = document.createElement("span");
        pill.className = "tht-pill";
        pill.dataset.color = opt.color || "blue";
        if (opt.icon) {
          const ic = document.createElement("span");
          ic.className = "tht-pill-icon";
          ic.innerHTML = renderIconHtml(opt.icon);
          pill.appendChild(ic);
        }
        const lbl = document.createElement("span");
        lbl.textContent = opt.label;
        pill.appendChild(lbl);
        main.appendChild(pill);
        return main;
      }, "renderOption"),
      onClose
    });
  }
  __name(openSelectDropdown, "openSelectDropdown");

  // plugins/habit-tracker/src/tracker-section.js
  var BAN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/></svg>';
  var RESET_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/></svg>';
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
      session,
      workspace,
      collapsedGroups,
      onToggleGroup,
      onOpenManage,
      onOpenReports
    } = opts;
    const { record, dayIso } = session.getState();
    const recordGuid = record?.guid || "";
    const entry = session.getEntry();
    const catalog = workspace.getCatalog();
    const streaks = workspace.getStreaks();
    const values = { ...entry.values || {} };
    const extraHabits = Array.isArray(entry.extraHabits) ? entry.extraHabits : [];
    const skippedHabits = Array.isArray(entry.skippedHabits) ? entry.skippedHabits : [];
    const container = document.createElement("div");
    container.className = "tht-container";
    container.dataset.recordGuid = recordGuid;
    const header = document.createElement("div");
    header.className = "tht-header";
    const toggleBtn = document.createElement("div");
    toggleBtn.className = "tht-toggle";
    const titleSpan = document.createElement("span");
    titleSpan.textContent = opts.sectionTitle || "Habits";
    const badge = document.createElement("span");
    badge.className = "tht-badge";
    const refreshBadge = /* @__PURE__ */ __name(() => {
      const { done, total } = computeDayProgress(workspace.getCatalog(), values, dayIso, extraHabits, skippedHabits);
      if (total === 0) {
        badge.style.display = "none";
        return;
      }
      badge.style.display = "";
      badge.textContent = `${done}/${total}`;
      badge.classList.toggle("is-complete", done === total && total > 0);
    }, "refreshBadge");
    refreshBadge();
    toggleBtn.append(titleSpan, badge);
    const actions = document.createElement("div");
    actions.className = "tht-header-actions";
    let statusFilter = "all";
    const filterBtn = document.createElement("button");
    filterBtn.type = "button";
    filterBtn.className = "tht-filter-chip";
    filterBtn.textContent = "All";
    filterBtn.title = "Filter habits: All / Pending / Done";
    actions.appendChild(filterBtn);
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
      session.setHabitValue(habitId, nextVal);
    }, "emitChange");
    const renderBody = /* @__PURE__ */ __name(() => {
      body.innerHTML = "";
      groupRefreshers.length = 0;
      const activeCatalog = workspace.getCatalog();
      const rawGroups = getVisibleGroupsForDay(activeCatalog, values, dayIso, extraHabits, skippedHabits);
      const visibleGroups = rawGroups.map(({ group, habits }) => {
        const filtered = habits.filter((h) => {
          if (statusFilter === "all") return true;
          const done = isHabitCompleted(h, values[h.id]);
          return statusFilter === "done" ? done : !done;
        });
        return { group, habits: filtered };
      }).filter(({ habits }) => habits.length > 0);
      if (visibleGroups.length === 0) {
        const empty = document.createElement("div");
        empty.className = "tht-empty-hint";
        empty.textContent = statusFilter === "all" ? "No habits scheduled for this day." : `No ${statusFilter === "done" ? "completed" : "pending"} habits for this day.`;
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
            const historyByDate = workspace.getHistoryByDate?.() || {};
            rowsEl.appendChild(buildHabitRow({
              habit,
              values,
              dayIso,
              getOptions: /* @__PURE__ */ __name(() => workspace.getCatalog()?.habits?.find((h) => h.id === habit.id)?.options || habit.options || [], "getOptions"),
              streakCount: streaks[habit.id] || 0,
              weeklyProgress: computeWeeklyHabitProgress(habit, historyByDate, dayIso),
              isExtra: extraHabits.includes(habit.id),
              isSkipped: skippedHabits.includes(habit.id),
              emitChange,
              schedulePending: session.schedulePending,
              flushPendingKey: session.flushPending,
              onAddOption: /* @__PURE__ */ __name((id, label) => workspace.addOption(id, label), "onAddOption"),
              onResetQuit: /* @__PURE__ */ __name((id, atIso) => workspace.resetQuit(id, atIso), "onResetQuit"),
              onRemoveExtraHabit: /* @__PURE__ */ __name((id) => session.removeExtraHabit(id), "onRemoveExtraHabit"),
              onSkipHabit: /* @__PURE__ */ __name((id) => session.skipHabitForDay(id), "onSkipHabit"),
              onUnskipHabit: /* @__PURE__ */ __name((id) => session.unskipHabitForDay(id), "onUnskipHabit")
            }));
          }
          groupEl.append(groupBtn, rowsEl);
          body.appendChild(groupEl);
        }
      }
      const unscheduled = getUnscheduledActiveHabitsForDay(activeCatalog, values, dayIso, extraHabits, skippedHabits);
      if (unscheduled.length > 0) {
        const extraRow = document.createElement("div");
        extraRow.className = "tht-extra-row";
        const extraBtn = document.createElement("button");
        extraBtn.type = "button";
        extraBtn.className = "tht-extra-btn";
        extraBtn.innerHTML = `${PLUS_SVG}<span>Add extra</span>`;
        extraBtn.title = "Add an unscheduled or paused habit for this day";
        extraBtn.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          openExtraHabitDropdown(extraBtn, unscheduled, (id) => session.addExtraHabit(id));
        });
        extraRow.appendChild(extraBtn);
        body.appendChild(extraRow);
      }
    }, "renderBody");
    filterBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      statusFilter = statusFilter === "all" ? "pending" : statusFilter === "pending" ? "done" : "all";
      filterBtn.textContent = statusFilter === "all" ? "All" : statusFilter === "pending" ? "Pending" : "Done";
      filterBtn.classList.toggle("is-active", statusFilter !== "all");
      renderBody();
    });
    renderBody();
    container.append(header, body);
    return container;
  }
  __name(createTrackerSection, "createTrackerSection");
  function buildHabitRow({
    habit,
    values,
    dayIso = null,
    getOptions = null,
    streakCount = 0,
    weeklyProgress = null,
    isExtra = false,
    isSkipped = false,
    emitChange,
    schedulePending = null,
    flushPendingKey = null,
    onAddOption = null,
    onResetQuit = null,
    onRemoveExtraHabit = null,
    onSkipHabit = null,
    onUnskipHabit = null
  }) {
    const card = document.createElement("div");
    card.className = "tht-card";
    card.dataset.color = habit.color || "blue";
    if (!habit.active) card.classList.add("is-archived");
    if (isSkipped) card.classList.add("is-skipped");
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
    pill.append(icon, name);
    left.appendChild(pill);
    const timeRange = formatHabitTimeRange(resolveScheduleForDate(habit, dayIso));
    if (timeRange) {
      const timeTag = document.createElement("span");
      timeTag.className = "tht-time-chip";
      timeTag.innerHTML = `<i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(timeRange)}</span>`;
      left.appendChild(timeTag);
    }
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
    if (weeklyProgress && Number.isFinite(weeklyProgress.target)) {
      const wkPill = document.createElement("span");
      wkPill.className = "tht-weekly-pill";
      if (weeklyProgress.done >= weeklyProgress.target) wkPill.classList.add("is-met");
      wkPill.textContent = `${weeklyProgress.done}/${weeklyProgress.target} wk`;
      wkPill.title = `Weekly goal: ${weeklyProgress.done} of ${weeklyProgress.target} days this week`;
      left.appendChild(wkPill);
    }
    if (isSkipped) {
      const restTag = document.createElement("span");
      restTag.className = "tht-extra-tag";
      restTag.textContent = "Rest day";
      restTag.title = "Skipped for this day without breaking your streak";
      left.appendChild(restTag);
    } else if (!habit.active) {
      const archived = document.createElement("span");
      archived.className = "tht-archived-tag";
      archived.textContent = "archived";
      left.appendChild(archived);
    } else if (isExtra) {
      const extraTag = document.createElement("span");
      extraTag.className = "tht-extra-tag";
      extraTag.textContent = "extra";
      extraTag.title = "Added for this day";
      if (!hasRecordedValue(habit, values[habit.id]) && typeof onRemoveExtraHabit === "function") {
        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "tht-extra-tag-rm";
        rm.textContent = "\xD7";
        rm.title = "Remove extra habit";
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
      const { el: btn, setChecked } = createCheckbox({
        checked: isChecked,
        label: habit.name,
        className: "tht-card-action-btn"
      });
      const syncCheckbox = /* @__PURE__ */ __name((checked) => {
        setChecked(checked);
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
        ringBtn.innerHTML = `<span class="tht-ring-glyph">${complete ? CHECK_SVG : PLUS_SVG}</span>`;
      }, "syncNumberUI");
      syncNumberUI(initialNum);
      const pendingKey = `habit:${habit.id}`;
      const commitNumber = /* @__PURE__ */ __name((val) => {
        const parsed = Number(val);
        const clean = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
        syncNumberUI(clean);
        emitChange(habit.id, clean > 0 ? clean : void 0);
      }, "commitNumber");
      input.addEventListener("input", () => {
        syncNumberUI(Number(input.value) || 0);
        if (typeof schedulePending === "function") {
          schedulePending(pendingKey, () => commitNumber(input.value), 180);
        }
      });
      const flushNumber = /* @__PURE__ */ __name(() => {
        if (typeof flushPendingKey === "function") flushPendingKey(pendingKey);
        const parsed = Number(input.value);
        const clean = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
        input.value = String(clean);
        commitNumber(clean);
      }, "flushNumber");
      input.addEventListener("blur", flushNumber);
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
      const incrementNumber = /* @__PURE__ */ __name((ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const cur = Number(input.value) || 0;
        const next = cur + 1;
        input.value = String(next);
        commitNumber(next);
      }, "incrementNumber");
      ringBtn.addEventListener("click", incrementNumber);
      card.style.cursor = "pointer";
      card.addEventListener("click", (ev) => {
        const targetEl = (
          /** @type {HTMLElement|null} */
          ev.target
        );
        if (targetEl?.closest("input, button")) return;
        incrementNumber(ev);
      });
      wrap.append(decBtn, input);
      if (goalSpan.textContent) wrap.appendChild(goalSpan);
      right.append(wrap, ringBtn);
    } else if (habit.type === "quit") {
      const targetDays = typeof habit.target === "number" && habit.target > 0 ? habit.target : 0;
      const timerEl = document.createElement("div");
      timerEl.className = "tht-quit-timer";
      const line1El = document.createElement("div");
      line1El.className = "tht-quit-line1";
      timerEl.appendChild(line1El);
      const syncQuitState = /* @__PURE__ */ __name((days) => {
        const todayIso = getLocalIsoDate();
        const startIso = normalizeQuitStartDate(habit.quitStartedAt);
        if (dayIso && dayIso > todayIso) {
          line1El.textContent = "Future";
          applyProgress(0, false);
          return;
        }
        if (dayIso && dayIso < startIso) {
          line1El.textContent = "Not started";
          applyProgress(0, false);
          return;
        }
        const slippedToday = values[habit.id] === "slipped" || values[habit.id]?.slipped === true;
        const info = formatQuitDaysSummary(slippedToday ? 0 : days, targetDays);
        if (slippedToday) {
          line1El.textContent = "Reset today";
        } else if (targetDays > 0) {
          line1El.innerHTML = `${info.days} <span class="tht-card-goal">/ ${targetDays}d</span>`;
        } else {
          line1El.textContent = info.label;
        }
        applyProgress(slippedToday ? 0 : info.pct, !slippedToday && (targetDays > 0 ? info.days >= targetDays : info.days > 0));
      }, "syncQuitState");
      syncQuitState(streakCount);
      let confirmResetTimer = null;
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "tht-card-reset-btn";
      resetBtn.title = "Reset streak (log slip)";
      resetBtn.setAttribute("aria-label", `Reset ${habit.name} streak`);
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
            resetBtn.title = "Reset streak (log slip)";
            resetBtn.innerHTML = RESET_SVG;
          }, 3e3);
          return;
        }
        if (confirmResetTimer) {
          clearTimeout(confirmResetTimer);
          confirmResetTimer = null;
        }
        resetBtn.classList.remove("is-confirming");
        resetBtn.title = "Reset streak (log slip)";
        resetBtn.innerHTML = RESET_SVG;
        const resetDate = dayIso || getLocalIsoDate();
        emitChange(habit.id, "slipped");
        syncQuitState(0);
        if (typeof onResetQuit === "function") onResetQuit(habit.id, resetDate);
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
          getOptions,
          getValue: /* @__PURE__ */ __name(() => values[habit.id], "getValue"),
          onChangeValue: /* @__PURE__ */ __name((nextVal) => {
            emitChange(habit.id, nextVal);
            const liveHabit = typeof getOptions === "function" ? { ...habit, options: getOptions() } : habit;
            renderSelectTriggerContent(trigger, liveHabit, nextVal, removeOption);
            syncSelectState(nextVal);
          }, "onChangeValue"),
          onAddOption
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
      const pendingKey = `habit:${habit.id}`;
      const flushText = /* @__PURE__ */ __name(() => {
        if (typeof flushPendingKey === "function") flushPendingKey(pendingKey);
        syncTextState(input.value);
        emitChange(habit.id, input.value);
      }, "flushText");
      input.addEventListener("input", () => {
        syncTextState(input.value);
        if (typeof schedulePending === "function") {
          schedulePending(pendingKey, () => emitChange(habit.id, input.value), 250);
        }
      });
      input.addEventListener("blur", flushText);
      input.addEventListener("keydown", (ev) => {
        ev.stopPropagation();
        if (ev.key === "Enter") input.blur();
      });
      right.appendChild(input);
    }
    if (isSkipped) {
      right.innerHTML = "";
      card.style.cursor = "";
      applyProgress(0, false);
      if (typeof onUnskipHabit === "function") {
        const undoBtn = document.createElement("button");
        undoBtn.type = "button";
        undoBtn.className = "tht-undo-skip-btn";
        undoBtn.textContent = "Undo";
        undoBtn.title = "Restore habit for this day";
        undoBtn.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          onUnskipHabit(habit.id);
        });
        right.appendChild(undoBtn);
      }
    } else if (habit.active && !hasRecordedValue(habit, values[habit.id]) && typeof onSkipHabit === "function") {
      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.className = "tht-skip-btn";
      skipBtn.title = "Rest today (keep streak)";
      skipBtn.setAttribute("aria-label", `Skip ${habit.name} for today`);
      skipBtn.innerHTML = '<i class="ti ti-circle-minus" aria-hidden="true"></i>';
      skipBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        onSkipHabit(habit.id);
      });
      right.prepend(skipBtn);
    }
    content.append(left, right);
    card.appendChild(content);
    return card;
  }
  __name(buildHabitRow, "buildHabitRow");

  // plugins/habit-tracker/src/activities-section.js
  function createActivitiesSection(opts) {
    const {
      session,
      workspace,
      onOpenManage,
      onOpenReports
    } = opts;
    const { record, dayIso } = session.getState();
    const recordGuid = record?.guid || "";
    const entry = session.getEntry();
    const readCatalog = /* @__PURE__ */ __name(() => workspace.getCatalog(), "readCatalog");
    let showAllDays = false;
    let currentMemory = typeof entry.memory === "string" ? entry.memory : "";
    const activitiesMap = {};
    for (const [k, v] of Object.entries(entry.activities || {})) {
      if (Array.isArray(v)) activitiesMap[k] = [...v];
    }
    const container = document.createElement("div");
    container.className = "tht-container tht-activities-container";
    container.dataset.recordGuid = recordGuid;
    const header = document.createElement("div");
    header.className = "tht-header";
    const toggleBtn = document.createElement("div");
    toggleBtn.className = "tht-toggle";
    const titleSpan = document.createElement("span");
    titleSpan.textContent = "Activities";
    const badge = document.createElement("span");
    badge.className = "tht-badge";
    const refreshBadge = /* @__PURE__ */ __name(() => {
      const { filled, total } = computeActivitiesProgress(readCatalog(), activitiesMap, dayIso);
      if (total === 0) {
        badge.style.display = "none";
        return;
      }
      badge.style.display = "";
      badge.textContent = `${filled}/${total}`;
      badge.classList.toggle("is-complete", filled === total && total > 0);
    }, "refreshBadge");
    refreshBadge();
    toggleBtn.append(titleSpan, badge);
    const actions = document.createElement("div");
    actions.className = "tht-header-actions";
    const filterBtn = document.createElement("button");
    filterBtn.type = "button";
    filterBtn.className = "tht-filter-chip";
    filterBtn.textContent = "Scheduled";
    filterBtn.title = "Toggle between periods scheduled for this day and all active periods";
    actions.appendChild(filterBtn);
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
    const getAllTags = /* @__PURE__ */ __name(() => readCatalog()?.activities?.tags || [], "getAllTags");
    const getActiveTags = /* @__PURE__ */ __name(() => getAllTags().filter((t) => t.active !== false), "getActiveTags");
    const renderBody = /* @__PURE__ */ __name(() => {
      body.innerHTML = "";
      const periods = getVisiblePeriodsForDay(readCatalog(), activitiesMap, dayIso, showAllDays);
      if (periods.length === 0 && readCatalog()?.activities?.showMemory === false) {
        const empty = document.createElement("div");
        empty.className = "tht-empty-hint";
        empty.textContent = showAllDays ? "No active periods." : "No periods scheduled for this day.";
        body.appendChild(empty);
        return;
      }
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
        label.append(icon, name);
        if (period.time) {
          const timeTag = document.createElement("span");
          timeTag.className = "tht-time-chip";
          timeTag.innerHTML = `<i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(period.time)}</span>`;
          label.appendChild(timeTag);
        }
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
        const removeTag = /* @__PURE__ */ __name((tagId) => {
          const cur = Array.isArray(activitiesMap[period.id]) ? activitiesMap[period.id] : [];
          const nextIds = cur.filter((id) => id !== tagId);
          activitiesMap[period.id] = nextIds;
          refreshBadge();
          renderSelectTriggerContent(trigger, { type: "multiselect", options: getAllTags() }, nextIds, removeTag);
          session.setPeriodTags(period.id, nextIds);
        }, "removeTag");
        renderSelectTriggerContent(trigger, { type: "multiselect", options: getAllTags() }, activitiesMap[period.id] || [], removeTag);
        trigger.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          openSelectDropdown({
            triggerEl: trigger,
            habit: { id: period.id, type: "multiselect", options: getActiveTags() },
            getOptions: /* @__PURE__ */ __name(() => getActiveTags(), "getOptions"),
            getValue: /* @__PURE__ */ __name(() => activitiesMap[period.id] || [], "getValue"),
            onChangeValue: /* @__PURE__ */ __name((nextIds) => {
              activitiesMap[period.id] = nextIds;
              refreshBadge();
              renderSelectTriggerContent(trigger, { type: "multiselect", options: getAllTags() }, nextIds, removeTag);
              session.setPeriodTags(period.id, nextIds);
            }, "onChangeValue"),
            onAddOption: /* @__PURE__ */ __name(async (_id, labelText) => workspace.addActivityTag(labelText), "onAddOption")
          });
        });
        control.appendChild(trigger);
        row.append(label, control);
        rowsWrap.appendChild(row);
      }
      if (readCatalog()?.activities?.showMemory !== false) {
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
        textarea.value = currentMemory;
        textarea.setAttribute("aria-label", "Memory");
        const autoResize = /* @__PURE__ */ __name(() => {
          textarea.style.height = "auto";
          if (textarea.scrollHeight > 0) {
            textarea.style.height = `${textarea.scrollHeight}px`;
          }
        }, "autoResize");
        const flushMemory = /* @__PURE__ */ __name(() => {
          session.flushPending("memory");
          currentMemory = textarea.value;
          session.setMemory(currentMemory);
        }, "flushMemory");
        textarea.addEventListener("input", () => {
          currentMemory = textarea.value;
          autoResize();
          session.schedulePending("memory", () => session.setMemory(textarea.value), 250);
        });
        textarea.addEventListener("blur", flushMemory);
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
    }, "renderBody");
    filterBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      showAllDays = !showAllDays;
      filterBtn.textContent = showAllDays ? "All days" : "Scheduled";
      filterBtn.classList.toggle("is-active", showAllDays);
      renderBody();
    });
    renderBody();
    container.append(header, body);
    return container;
  }
  __name(createActivitiesSection, "createActivitiesSection");

  // plugins/habit-tracker/src/day-modal.js
  function openDayTrackerModal(opts) {
    const { session, workspace, collapsedGroups, onToggleGroup, onNavigate } = opts;
    const initialState = session.getState();
    let currentRecordGuid = initialState.record?.guid || "";
    let currentDayIso = initialState.dayIso || getLocalIsoDate();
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
      const formatted = formatShortDate(currentDayIso);
      shell.setAttribute("aria-label", `Habit Tracker \u2014 ${formatted}`);
      titleWrap.innerHTML = `
			<i class="ti ti-checkbox" aria-hidden="true"></i>
			<span class="tht-day-head-brand">Habit Tracker</span>
			<span class="tht-day-head-date">${escapeHtml(formatted)}</span>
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
    const body = document.createElement("div");
    body.className = "tht-day-body tui-scroll";
    const flushPendingInputs = /* @__PURE__ */ __name(() => {
      if (document.activeElement && body.contains(document.activeElement)) {
        try {
          document.activeElement.blur();
        } catch {
        }
      }
      session.flush();
    }, "flushPendingInputs");
    let modal = null;
    const close = /* @__PURE__ */ __name(() => {
      flushPendingInputs();
      modal?.close();
    }, "close");
    const selectDate = /* @__PURE__ */ __name(async (nextIso) => {
      if (!nextIso || nextIso === currentDayIso || switchingDate || modal?.isClosed()) return;
      flushPendingInputs();
      switchingDate = true;
      try {
        const nextState = await session.selectDate(nextIso);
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
    const footer = document.createElement("div");
    footer.className = "tui-settings-foot tht-day-foot";
    const plannerBtn = createButton({
      label: "Planner",
      icon: "ti-calendar-event",
      title: "Open Daily & Weekly Planner",
      variant: "default",
      onClick: /* @__PURE__ */ __name(() => {
        close();
        onNavigate?.("planner");
      }, "onClick")
    });
    const reportsBtn = createButton({
      label: "Reports",
      icon: "ti-chart-bar",
      title: "Habit Reports",
      variant: "default",
      onClick: /* @__PURE__ */ __name(() => {
        close();
        onNavigate?.("reports", "overview");
      }, "onClick")
    });
    const settingsBtn = createButton({
      label: "Settings",
      icon: "ti-settings",
      title: "Habit Tracker Settings",
      variant: "default",
      onClick: /* @__PURE__ */ __name(() => {
        flushPendingInputs();
        onNavigate?.("manage", "active");
      }, "onClick")
    });
    const doneBtn = createButton({
      label: "Done",
      variant: "primary",
      onClick: /* @__PURE__ */ __name(() => close(), "onClick")
    });
    footer.append(plannerBtn, reportsBtn, settingsBtn, doneBtn);
    shell.append(header, body, footer);
    const renderContent = /* @__PURE__ */ __name(() => {
      closeActivePopover();
      body.innerHTML = "";
      const trackerEl = createTrackerSection({
        session,
        workspace,
        sectionTitle: "Habits",
        collapsedGroups,
        onToggleGroup,
        onOpenManage: /* @__PURE__ */ __name(() => {
          flushPendingInputs();
          onNavigate?.("manage", "active");
        }, "onOpenManage"),
        onOpenReports: /* @__PURE__ */ __name(() => {
          close();
          onNavigate?.("reports", "overview");
        }, "onOpenReports")
      });
      const activitiesEl = createActivitiesSection({
        session,
        workspace,
        onOpenManage: /* @__PURE__ */ __name(() => {
          flushPendingInputs();
          onNavigate?.("manage", "activities");
        }, "onOpenManage"),
        onOpenReports: /* @__PURE__ */ __name(() => {
          close();
          onNavigate?.("reports", "activities");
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
        flushPendingInputs();
        opts.onClose?.();
      }, "onClose"),
      ui: opts.ui
    });
    renderDayNav();
    renderContent();
    const handle = {
      backdrop: modal.backdrop,
      recordGuid: currentRecordGuid,
      close,
      rerender: /* @__PURE__ */ __name(() => {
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
  var WEEKDAY_ITEMS = [
    { d: 1, label: "M", title: "Monday" },
    { d: 2, label: "T", title: "Tuesday" },
    { d: 3, label: "W", title: "Wednesday" },
    { d: 4, label: "T", title: "Thursday" },
    { d: 5, label: "F", title: "Friday" },
    { d: 6, label: "S", title: "Saturday" },
    { d: 0, label: "S", title: "Sunday" }
  ];
  function createWeekdayPills(initialDays, onChange, { stacked = false } = {}) {
    const selectedDays = new Set(normalizeDaysOfWeek(initialDays));
    const daysRow = document.createElement("div");
    daysRow.className = stacked ? "tht-sched-col" : "tht-days-row";
    const daysLbl = document.createElement("span");
    daysLbl.className = "tht-options-label";
    daysLbl.textContent = "Active days";
    daysRow.appendChild(daysLbl);
    const dayBtnsWrap = document.createElement("div");
    dayBtnsWrap.className = "tht-days-pills";
    for (const item of WEEKDAY_ITEMS) {
      const dBtn = document.createElement("button");
      dBtn.type = "button";
      dBtn.className = `tht-day-pill${selectedDays.has(item.d) ? " is-active" : ""}`;
      dBtn.textContent = item.label;
      dBtn.title = item.title;
      dBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        if (selectedDays.has(item.d)) {
          if (selectedDays.size <= 1) return;
          selectedDays.delete(item.d);
        } else {
          selectedDays.add(item.d);
        }
        dBtn.classList.toggle("is-active", selectedDays.has(item.d));
        if (typeof onChange === "function") onChange([...selectedDays]);
      });
      dayBtnsWrap.appendChild(dBtn);
    }
    daysRow.appendChild(dayBtnsWrap);
    return { el: daysRow, getDays: /* @__PURE__ */ __name(() => [...selectedDays], "getDays") };
  }
  __name(createWeekdayPills, "createWeekdayPills");
  function createScheduleApplyControl(item, onRemoveSnapshot) {
    const todayIso = getLocalIsoDate();
    let mode = "today";
    let customIso = todayIso;
    const row = document.createElement("div");
    row.className = "tui-row-wrap tht-sched-apply-row";
    const lbl = document.createElement("span");
    lbl.className = "tht-options-label";
    lbl.textContent = "Apply changes:";
    const datePicker = createDateTimePicker({
      value: customIso,
      includeTime: false,
      allowTimeToggle: false,
      title: "Effective from date",
      onChange: /* @__PURE__ */ __name((iso) => {
        const d = new Date(iso);
        if (!Number.isNaN(d.getTime())) customIso = getLocalIsoDate(d);
      }, "onChange")
    });
    datePicker.el.style.display = "none";
    const modeSel = createSelect({
      value: mode,
      options: [
        { value: "today", label: `From today (${todayIso})`, icon: "ti-calendar-event" },
        { value: "custom", label: "From specific date\u2026", icon: "ti-calendar" },
        { value: "all", label: "All history (overwrite)", icon: "ti-refresh" }
      ],
      title: "When should schedule/time changes take effect?",
      minWidth: 185,
      onChange: /* @__PURE__ */ __name((val) => {
        mode = val;
        datePicker.el.style.display = mode === "custom" ? "" : "none";
      }, "onChange")
    });
    row.append(lbl, modeSel.el, datePicker.el);
    let historyEl = null;
    const history = Array.isArray(item?.scheduleHistory) ? item.scheduleHistory : [];
    if (history.length > 1) {
      historyEl = document.createElement("div");
      historyEl.className = "tht-sched-history-list";
      for (let i = 0; i < history.length; i++) {
        const snap = history[i];
        const chip = document.createElement("span");
        chip.className = "tht-type-chip";
        const timePart = formatHabitTimeRange(snap);
        const effLabel = snap.effectiveFrom === "1970-01-01" ? "Initial" : `From ${snap.effectiveFrom}`;
        chip.textContent = `${effLabel}: ${formatScheduleLabel(snap.daysOfWeek)}${timePart ? ` \xB7 ${timePart}` : ""}`;
        if (i > 0 && typeof onRemoveSnapshot === "function") {
          const rm = document.createElement("button");
          rm.type = "button";
          rm.className = "tht-extra-tag-rm";
          rm.textContent = "\xD7";
          rm.title = `Remove snapshot (${snap.effectiveFrom})`;
          rm.addEventListener("click", (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            onRemoveSnapshot(snap.effectiveFrom);
          });
          chip.appendChild(rm);
        }
        historyEl.appendChild(chip);
      }
    }
    return {
      el: row,
      historyEl,
      getEffectiveFrom: /* @__PURE__ */ __name(() => mode === "today" ? todayIso : mode === "custom" ? customIso : null, "getEffectiveFrom")
    };
  }
  __name(createScheduleApplyControl, "createScheduleApplyControl");
  function showSettingsToast(message) {
    if (!message || typeof document === "undefined") return;
    document.querySelectorAll(".tht-toast").forEach((el) => el.remove());
    const toast = document.createElement("div");
    toast.className = "tht-toast";
    toast.setAttribute("role", "status");
    toast.innerHTML = `<i class="ti ti-check" aria-hidden="true"></i><span>${escapeHtml(message)}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.classList.add("is-leaving");
      setTimeout(() => toast.remove(), 180);
    }, 2e3);
  }
  __name(showSettingsToast, "showSettingsToast");
  function createScheduleSplitRow({
    daysOfWeek = ALL_DAYS_OF_WEEK,
    weeklyTarget = null,
    showWeeklyTarget = false,
    startTime = "",
    endTime = "",
    onDaysChange = null,
    onWeeklyTargetChange = null,
    onTimeChange = null
  } = {}) {
    const splitRow = document.createElement("div");
    splitRow.className = "tht-sched-split-row";
    const daysCtrl = createWeekdayPills(daysOfWeek, onDaysChange, { stacked: true });
    let currentWeeklyTarget = Number.isInteger(Number(weeklyTarget)) && Number(weeklyTarget) >= 1 && Number(weeklyTarget) <= 6 ? Number(weeklyTarget) : null;
    const timeCol = document.createElement("div");
    timeCol.className = "tht-sched-col";
    const timeLbl = document.createElement("span");
    timeLbl.className = "tht-options-label";
    timeLbl.textContent = "Planned time (optional)";
    const timeRange = createTimeRangeInput({
      startTime,
      endTime,
      onChange: onTimeChange
    });
    timeCol.append(timeLbl, timeRange.el);
    splitRow.append(daysCtrl.el, timeCol);
    if (showWeeklyTarget) {
      const wkCol = document.createElement("div");
      wkCol.className = "tht-sched-col";
      const wkLbl = document.createElement("span");
      wkLbl.className = "tht-options-label";
      wkLbl.textContent = "Weekly goal";
      const wkSelect = createSelect({
        value: currentWeeklyTarget ? String(currentWeeklyTarget) : "",
        minWidth: 124,
        title: "Flexible weekly frequency",
        options: [
          { value: "", label: "Fixed days", icon: "ti-calendar-event" },
          ...[1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: `${n}\xD7 / week`, icon: "ti-repeat" }))
        ],
        onChange: /* @__PURE__ */ __name((val) => {
          currentWeeklyTarget = val ? Number(val) : null;
          if (typeof onWeeklyTargetChange === "function") onWeeklyTargetChange(currentWeeklyTarget);
        }, "onChange")
      });
      wkCol.append(wkLbl, wkSelect.el);
      splitRow.appendChild(wkCol);
    }
    return {
      el: splitRow,
      getDays: daysCtrl.getDays,
      getWeeklyTarget: /* @__PURE__ */ __name(() => currentWeeklyTarget, "getWeeklyTarget"),
      getStartTime: timeRange.getStartTime,
      getEndTime: timeRange.getEndTime
    };
  }
  __name(createScheduleSplitRow, "createScheduleSplitRow");
  function createEditFooter({ applyControl = null, onDiscard, onFinish }) {
    const footerRow = document.createElement("div");
    footerRow.className = "tht-edit-footer-row";
    const footerActs = document.createElement("div");
    footerActs.className = "tht-edit-footer-actions";
    footerActs.append(
      createButton({
        label: "Discard",
        variant: "ghost",
        title: "Discard changes",
        onClick: onDiscard
      }),
      createIconButton({
        icon: "ti-check",
        label: "Finish editing",
        variant: "primary",
        title: "Finish editing",
        onClick: onFinish
      })
    );
    if (applyControl) footerRow.append(applyControl.el, footerActs);
    else footerRow.append(footerActs);
    return footerRow;
  }
  __name(createEditFooter, "createEditFooter");
  function createHabitOptionsEditor({
    initialOptions = [],
    initialPreferredIds = [],
    inlineRename = false,
    removeIcon = "ti-circle-minus",
    fallbackIcon = "ti-circle",
    extraClass = "",
    onChange = null
  } = {}) {
    const curOpts = Array.isArray(initialOptions) ? initialOptions.map((o) => ({ ...o })) : [];
    const prefSet = new Set(Array.isArray(initialPreferredIds) ? initialPreferredIds : []);
    const wrap = document.createElement("div");
    wrap.className = `tht-options-editor${extraClass ? ` ${extraClass}` : ""}`;
    const lbl = document.createElement("div");
    lbl.className = "tht-options-label";
    lbl.textContent = "Options";
    const listEl = document.createElement("div");
    listEl.className = inlineRename ? "tui-native-list" : "tht-options-editor";
    const notify = /* @__PURE__ */ __name((structural) => {
      if (typeof onChange === "function") {
        onChange({
          options: curOpts.map((o) => ({ ...o })),
          preferredOptionIds: [...prefSet],
          structural
        });
      }
    }, "notify");
    const renderRows = /* @__PURE__ */ __name(() => {
      listEl.innerHTML = "";
      const rowEls = [];
      for (let oi = 0; oi < curOpts.length; oi++) {
        const opt = curOpts[oi];
        const isStar = prefSet.has(opt.id);
        const row = document.createElement("div");
        row.className = `tui-native-row${isStar ? " has-preferred" : ""}`;
        const grip = createDragHandle("Drag to reorder option");
        const ciPicker = createColorIconPicker({
          color: opt.color || OPTION_COLORS[oi % OPTION_COLORS.length],
          icon: inlineRename ? opt.icon || "" : opt.icon || "ti-circle",
          colors: OPTION_COLORS,
          fallbackIcon,
          title: "Option color & icon",
          onChange: /* @__PURE__ */ __name(({ color: c, icon: ic }) => {
            opt.color = c;
            opt.icon = !inlineRename && ic === "ti-circle" ? "" : ic;
            notify(false);
          }, "onChange")
        });
        let nameCtrl;
        if (inlineRename) {
          nameCtrl = createInlineRenameInput({
            getValue: /* @__PURE__ */ __name(() => opt.label, "getValue"),
            onCommit: /* @__PURE__ */ __name((trimmed) => {
              opt.label = trimmed;
              notify(false);
            }, "onCommit")
          });
        } else {
          nameCtrl = document.createElement("input");
          nameCtrl.type = "text";
          nameCtrl.className = "tui-input tui-input-inline";
          nameCtrl.value = opt.label;
          nameCtrl.placeholder = "Option name";
          nameCtrl.addEventListener("input", () => {
            opt.label = nameCtrl.value;
            notify(false);
          });
        }
        const starBtn = createIconButton({
          icon: "ti-star",
          variant: "ghost",
          title: isStar ? "Preferred option (counts toward completion & streaks)" : "Mark as preferred option",
          onClick: /* @__PURE__ */ __name(() => {
            if (prefSet.has(opt.id)) prefSet.delete(opt.id);
            else prefSet.add(opt.id);
            if (!inlineRename) renderRows();
            notify(true);
          }, "onClick")
        });
        starBtn.classList.add("tht-opt-pref-btn");
        if (isStar) starBtn.classList.add("is-preferred");
        starBtn.setAttribute("aria-pressed", String(isStar));
        starBtn.setAttribute("aria-label", isStar ? "Preferred option" : "Mark as preferred option");
        const rmBtn = createIconButton({
          icon: removeIcon,
          variant: "ghost",
          title: "Remove option",
          onClick: /* @__PURE__ */ __name(() => {
            curOpts.splice(oi, 1);
            prefSet.delete(opt.id);
            if (!inlineRename) renderRows();
            notify(true);
          }, "onClick")
        });
        rmBtn.classList.add("tht-opt-remove-btn");
        const acts = document.createElement("div");
        acts.className = "tui-native-row-actions";
        acts.append(rmBtn, starBtn);
        row.append(grip, ciPicker.el, nameCtrl, acts);
        listEl.appendChild(row);
        rowEls.push(row);
      }
      makeSortableList(listEl, {
        items: rowEls,
        onReorder: /* @__PURE__ */ __name((from, to) => {
          const [moved] = curOpts.splice(from, 1);
          curOpts.splice(to, 0, moved);
          if (!inlineRename) renderRows();
          notify(true);
        }, "onReorder")
      });
    }, "renderRows");
    const addRow = document.createElement("div");
    addRow.className = "tui-add-inline-row";
    const dashedSpacer = document.createElement("span");
    dashedSpacer.className = "tui-drag-handle";
    dashedSpacer.style.visibility = "hidden";
    const dashedBox = document.createElement("span");
    dashedBox.className = "tui-dashed-swatch";
    const addInput = document.createElement("input");
    addInput.type = "text";
    addInput.className = "tui-input tui-input-inline";
    addInput.placeholder = "Add an option\u2026";
    const enterHint = document.createElement("span");
    enterHint.className = "tui-enter-hint";
    enterHint.textContent = "\u21B5";
    const pushOption = /* @__PURE__ */ __name(() => {
      const clean = addInput.value.trim();
      if (!clean) return;
      const id = generateUniqueId(clean, curOpts.map((o) => o.id), "opt");
      curOpts.push({ id, label: clean, color: OPTION_COLORS[curOpts.length % OPTION_COLORS.length], icon: "" });
      addInput.value = "";
      if (!inlineRename) renderRows();
      notify(true);
      if (!inlineRename) addInput.focus();
    }, "pushOption");
    addInput.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        ev.stopPropagation();
        pushOption();
      }
    });
    addRow.append(dashedSpacer, dashedBox, addInput, enterHint);
    const hint = document.createElement("div");
    hint.className = "tht-options-hint";
    hint.textContent = "Starred options count toward completion & streaks (if none are starred, any option counts).";
    wrap.append(lbl, listEl, addRow, hint);
    renderRows();
    return {
      el: wrap,
      flushPending: /* @__PURE__ */ __name(() => {
        if (addInput.value.trim()) pushOption();
      }, "flushPending"),
      getOptions: /* @__PURE__ */ __name(() => curOpts.map((o) => ({ ...o })), "getOptions"),
      getPreferredIds: /* @__PURE__ */ __name(() => [...prefSet], "getPreferredIds")
    };
  }
  __name(createHabitOptionsEditor, "createHabitOptionsEditor");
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
    collections = [],
    initialTab = "active",
    ui = null,
    onCreateColorField = null,
    collectJournalHistory = null,
    onChangeCatalog,
    onOpenTracker,
    onOpenPlanner,
    onOpenReports,
    onClose
  }) {
    const notifyChange = onChangeCatalog;
    let catalog = initialCatalog;
    let editingHabitId = null;
    let editingPeriodId = null;
    let editingOffId = null;
    let editingSnapshot = null;
    let pendingDeleteKey = null;
    const startEditSnapshot = /* @__PURE__ */ __name(() => {
      editingSnapshot = JSON.parse(JSON.stringify(catalog));
    }, "startEditSnapshot");
    const discardEditSnapshot = /* @__PURE__ */ __name(async () => {
      if (editingSnapshot) {
        const prev = editingSnapshot;
        editingSnapshot = null;
        editingHabitId = null;
        editingPeriodId = null;
        editingOffId = null;
        await commitCatalog(prev, true);
      } else {
        editingHabitId = null;
        editingPeriodId = null;
        editingOffId = null;
        handle?.rerender();
      }
    }, "discardEditSnapshot");
    let draftOffName = "";
    let draftOffStart = getLocalIsoDate();
    let draftOffEnd = getLocalIsoDate();
    let draftOffScope = "all";
    let draftOffHabitIds = [];
    let draftOffPeriodIds = [];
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
      },
      {
        id: "planner",
        group: "Organization",
        label: "Planner & Events",
        icon: "ti-calendar-event",
        keywords: "planner calendar events integration collection date journal tags log logs",
        badge: /* @__PURE__ */ __name(() => catalog.calendarIntegration?.enabled !== false ? "On" : "Off", "badge")
      },
      {
        id: "sidebar",
        group: "Organization",
        label: "Sidebar",
        icon: "ti-select",
        keywords: "sidebar shortcuts buttons navigation tracker planner calendar tasks reports",
        badge: /* @__PURE__ */ __name(() => {
          const prefs = catalog.sidebarShortcuts || {};
          return SIDEBAR_SHORTCUTS.filter((s) => prefs[s.id] !== false).length;
        }, "badge")
      },
      {
        id: "export",
        group: "Organization",
        label: "Export Data",
        icon: "ti-download",
        keywords: "export csv json backup download data period month range"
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
      const form = document.createElement("div");
      form.className = "tui-section-card";
      const row1 = document.createElement("div");
      row1.className = "tui-row-wrap tht-hab-row1";
      const colorIconPicker = createColorIconPicker({
        color: OPTION_COLORS[catalog.habits.length % OPTION_COLORS.length],
        icon: "ti-circle",
        colors: OPTION_COLORS,
        fallbackIcon: "ti-circle",
        title: "Habit color & icon"
      });
      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.className = "tui-input tht-hab-name-input";
      nameInput.placeholder = "New habit name\u2026";
      nameInput.value = "";
      const groupSelect = createSelect({
        value: catalog.groups[0]?.id,
        options: catalog.groups.map((g) => ({ value: g.id, label: g.name, icon: g.icon })),
        title: "Group",
        header: "Select or create group",
        minWidth: 130,
        onCreateOption: /* @__PURE__ */ __name((label) => {
          const next = addGroup(catalog, { name: label, icon: "ti-folder" });
          const created = next.groups[next.groups.length - 1];
          commitCatalog(next, false);
          return created ? { value: created.id, label: created.name, icon: created.icon } : null;
        }, "onCreateOption")
      });
      groupSelect.el.classList.add("tht-hab-select");
      const typeSelect = createSelect({
        value: "checkbox",
        options: HABIT_TYPES.map((t) => ({ value: t, label: TYPE_META[t].label, icon: TYPE_META[t].icon })),
        title: "Habit type",
        header: "Select type",
        minWidth: 140,
        onChange: /* @__PURE__ */ __name(() => syncTypeFields(), "onChange")
      });
      typeSelect.el.classList.add("tht-hab-select");
      row1.append(colorIconPicker.el, nameInput, groupSelect.el, typeSelect.el);
      const schedSplitCtrl = createScheduleSplitRow({
        daysOfWeek: normalizeDaysOfWeek(),
        showWeeklyTarget: true
      });
      const schedSplitRow = schedSplitCtrl.el;
      const numGoalRow = document.createElement("div");
      numGoalRow.className = "tui-row-wrap tht-hab-meta-row";
      const targetInput = document.createElement("input");
      targetInput.type = "number";
      targetInput.min = "0";
      targetInput.step = "1";
      targetInput.className = "tui-input";
      targetInput.placeholder = "Daily goal (optional)";
      targetInput.value = "";
      const unitInput = document.createElement("input");
      unitInput.type = "text";
      unitInput.className = "tui-input";
      unitInput.placeholder = "Unit (e.g. pages, min)";
      unitInput.value = "";
      numGoalRow.append(targetInput, unitInput);
      const quitRow = document.createElement("div");
      quitRow.className = "tui-row-wrap tht-hab-meta-row";
      const quitStartLbl = document.createElement("span");
      quitStartLbl.className = "tht-options-label";
      quitStartLbl.textContent = "Started:";
      const quitStartPicker = createDateTimePicker({
        value: getLocalIsoDate(),
        includeTime: false,
        allowTimeToggle: false,
        title: "Start date"
      });
      const quitGoalInput = document.createElement("input");
      quitGoalInput.type = "number";
      quitGoalInput.min = "0";
      quitGoalInput.step = "1";
      quitGoalInput.className = "tui-input";
      quitGoalInput.placeholder = "Milestone (e.g. 30 days, optional)";
      quitGoalInput.value = "";
      quitRow.append(quitStartLbl, quitStartPicker.el, quitGoalInput);
      const optionsCtrl = createHabitOptionsEditor();
      const optionsEditor = optionsCtrl.el;
      const syncTypeFields = /* @__PURE__ */ __name(() => {
        const curType = typeSelect.getValue();
        const needsOpts = curType === "select" || curType === "multiselect";
        optionsEditor.style.display = needsOpts ? "" : "none";
        numGoalRow.style.display = curType === "number" ? "" : "none";
        quitRow.style.display = curType === "quit" ? "" : "none";
      }, "syncTypeFields");
      syncTypeFields();
      const submitHabit = /* @__PURE__ */ __name(() => {
        const cleanName = nameInput.value.trim();
        if (!cleanName) {
          nameInput.focus();
          return;
        }
        optionsCtrl.flushPending();
        const cleanOpts = optionsCtrl.getOptions().map((o) => ({ id: o.id, label: String(o.label || "").trim(), color: o.color, icon: o.icon || "" })).filter((o) => o.label.length > 0);
        const resolvedType = typeSelect.getValue();
        const payload = {
          name: cleanName,
          icon: colorIconPicker.getIcon() || "ti-circle",
          color: colorIconPicker.getColor(),
          groupId: groupSelect.getValue(),
          type: resolvedType,
          daysOfWeek: schedSplitCtrl.getDays(),
          weeklyTarget: schedSplitCtrl.getWeeklyTarget(),
          startTime: schedSplitCtrl.getStartTime(),
          endTime: schedSplitCtrl.getEndTime(),
          options: cleanOpts,
          preferredOptionIds: optionsCtrl.getPreferredIds()
        };
        if (resolvedType === "number") {
          const parsedTarget = Number(targetInput.value);
          payload.target = Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : 0;
          payload.unit = unitInput.value.trim();
        } else if (resolvedType === "quit") {
          const parsedDate = new Date(quitStartPicker.getValue());
          payload.quitStartedAt = !Number.isNaN(parsedDate.getTime()) ? getLocalIsoDate(parsedDate) : getLocalIsoDate();
          const parsedGoalDays = Number(quitGoalInput.value);
          payload.target = Number.isFinite(parsedGoalDays) && parsedGoalDays > 0 ? parsedGoalDays : 0;
        }
        commitCatalog(addHabit(catalog, payload));
      }, "submitHabit");
      const saveBtn = createIconButton({
        icon: "ti-plus",
        label: "Add Habit",
        variant: "primary",
        title: "Add habit",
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
      formActions.appendChild(saveBtn);
      formFoot.append(formActions);
      form.append(row1, schedSplitRow, numGoalRow, quitRow, optionsEditor, formFoot);
      pane.appendChild(form);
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
          const schedLbl = formatScheduleLabel(h.daysOfWeek, h.weeklyTarget);
          const timeLbl = formatHabitTimeRange(h);
          const goalLbl = h.type === "number" && h.target > 0 ? `${h.target}${h.unit ? ` ${h.unit}` : ""}/day` : h.type === "quit" && h.target > 0 ? `${h.target}d milestone` : "";
          metaWrap.innerHTML = `
					<span class="tht-type-chip">${escapeHtml(typeLbl)}</span>
					<span class="tht-type-chip tht-sched-chip">${escapeHtml(schedLbl)}</span>
					${timeLbl ? `<span class="tht-type-chip">${escapeHtml(timeLbl)}</span>` : ""}
					${goalLbl ? `<span class="tht-type-chip">${escapeHtml(goalLbl)}</span>` : ""}
				`;
          const acts = document.createElement("div");
          acts.className = "tui-native-row-actions tht-habit-row-actions";
          const isEditingHabit = editingHabitId === h.id;
          item.classList.toggle("is-editing", isEditingHabit);
          acts.append(
            createIconButton({
              icon: isEditingHabit ? "ti-chevron-up" : "ti-pencil",
              variant: "ghost",
              title: isEditingHabit ? "Collapse editor" : "Edit habit details",
              onClick: /* @__PURE__ */ __name(() => {
                if (isEditingHabit) {
                  editingHabitId = null;
                  editingSnapshot = null;
                } else {
                  startEditSnapshot();
                  editingHabitId = h.id;
                  editingPeriodId = null;
                  editingOffId = null;
                }
                handle?.rerender();
              }, "onClick")
            }),
            createIconButton({
              icon: "ti-archive",
              variant: "ghost",
              title: "Archive habit (preserves history)",
              onClick: /* @__PURE__ */ __name(() => {
                if (editingHabitId === h.id) {
                  editingHabitId = null;
                  editingSnapshot = null;
                }
                commitCatalog(setHabitActive(catalog, h.id, false));
              }, "onClick")
            })
          );
          rowTail.append(metaWrap, acts);
          item.append(grip, rowCi.el, rowNameIn, rowTail);
          gList.appendChild(item);
          itemEls.push(item);
          if (isEditingHabit) {
            const editBox = document.createElement("div");
            editBox.className = "tht-off-edit tht-hab-edit-box";
            const eMetaRow = document.createElement("div");
            eMetaRow.className = "tui-row-wrap tht-hab-meta-row tht-edit-top-row";
            const eGroupSelect = createSelect({
              value: h.groupId,
              options: catalog.groups.map((g) => ({ value: g.id, label: g.name, icon: g.icon })),
              title: "Group",
              header: "Select group",
              minWidth: 130,
              onChange: /* @__PURE__ */ __name((nextGroupId) => commitCatalog(updateHabit(catalog, h.id, { groupId: nextGroupId })), "onChange")
            });
            eMetaRow.appendChild(eGroupSelect.el);
            editBox.appendChild(eMetaRow);
            let eApplyCtrl = null;
            const eSchedSplitCtrl = createScheduleSplitRow({
              daysOfWeek: h.daysOfWeek,
              weeklyTarget: h.weeklyTarget || null,
              showWeeklyTarget: true,
              startTime: h.startTime || "",
              endTime: h.endTime || "",
              onDaysChange: /* @__PURE__ */ __name((nextDays) => {
                commitCatalog(updateHabit(catalog, h.id, {
                  daysOfWeek: nextDays,
                  effectiveFrom: eApplyCtrl?.getEffectiveFrom() ?? null
                }), false);
              }, "onDaysChange"),
              onWeeklyTargetChange: /* @__PURE__ */ __name((nextWeeklyTarget) => {
                commitCatalog(updateHabit(catalog, h.id, {
                  weeklyTarget: nextWeeklyTarget
                }), false);
              }, "onWeeklyTargetChange"),
              onTimeChange: /* @__PURE__ */ __name(({ startTime: nextStart, endTime: nextEnd }) => {
                commitCatalog(updateHabit(catalog, h.id, {
                  startTime: nextStart,
                  endTime: nextEnd,
                  effectiveFrom: eApplyCtrl?.getEffectiveFrom() ?? null
                }), false);
              }, "onTimeChange")
            });
            editBox.appendChild(eSchedSplitCtrl.el);
            if (h.type === "number") {
              const eNumRow = document.createElement("div");
              eNumRow.className = "tui-row-wrap tht-hab-meta-row";
              const eTarget = document.createElement("input");
              eTarget.type = "number";
              eTarget.min = "0";
              eTarget.className = "tui-input tht-edit-goal-in";
              eTarget.placeholder = "Daily goal";
              eTarget.value = h.target ? String(h.target) : "";
              const eUnit = document.createElement("input");
              eUnit.type = "text";
              eUnit.className = "tui-input tht-edit-unit-in";
              eUnit.placeholder = "Unit (e.g. pages, min)";
              eUnit.value = h.unit || "";
              const saveNum = /* @__PURE__ */ __name(() => {
                const tNum = Number(eTarget.value);
                commitCatalog(updateHabit(catalog, h.id, {
                  target: Number.isFinite(tNum) && tNum > 0 ? tNum : 0,
                  unit: eUnit.value.trim()
                }), false);
              }, "saveNum");
              eTarget.addEventListener("blur", saveNum);
              eUnit.addEventListener("blur", saveNum);
              eNumRow.append(eTarget, eUnit);
              editBox.appendChild(eNumRow);
            } else if (h.type === "quit") {
              const eQuitRow = document.createElement("div");
              eQuitRow.className = "tui-row-wrap tht-hab-meta-row";
              const eQuitLbl = document.createElement("span");
              eQuitLbl.className = "tht-options-label";
              eQuitLbl.textContent = "Started:";
              const eQuitStart = createDateTimePicker({
                value: h.quitStartedAt || getLocalIsoDate(),
                includeTime: false,
                allowTimeToggle: false,
                title: "Start date",
                onChange: /* @__PURE__ */ __name((iso) => {
                  const d = new Date(iso);
                  if (!Number.isNaN(d.getTime())) {
                    commitCatalog(updateHabit(catalog, h.id, { quitStartedAt: getLocalIsoDate(d) }), false);
                  }
                }, "onChange")
              });
              const eQuitGoal = document.createElement("input");
              eQuitGoal.type = "number";
              eQuitGoal.min = "0";
              eQuitGoal.className = "tui-input tht-edit-goal-in";
              eQuitGoal.placeholder = "Milestone (days, optional)";
              eQuitGoal.value = h.target ? String(h.target) : "";
              eQuitGoal.addEventListener("blur", () => {
                const dNum = Number(eQuitGoal.value);
                commitCatalog(updateHabit(catalog, h.id, {
                  target: Number.isFinite(dNum) && dNum > 0 ? dNum : 0
                }), false);
              });
              eQuitRow.append(eQuitLbl, eQuitStart.el, eQuitGoal);
              editBox.appendChild(eQuitRow);
            } else if (h.type === "select" || h.type === "multiselect") {
              const eOptsCtrl = createHabitOptionsEditor({
                initialOptions: h.options,
                initialPreferredIds: h.preferredOptionIds,
                inlineRename: true,
                removeIcon: "ti-trash",
                fallbackIcon: "ti-tag",
                extraClass: "tht-edit-options-sec",
                onChange: /* @__PURE__ */ __name(({ options, preferredOptionIds, structural }) => {
                  commitCatalog(updateHabit(catalog, h.id, { options, preferredOptionIds }), structural);
                }, "onChange")
              });
              editBox.appendChild(eOptsCtrl.el);
            }
            eApplyCtrl = createScheduleApplyControl(h, (eff) => {
              commitCatalog(updateHabit(catalog, h.id, { removeScheduleFrom: eff }));
            });
            editBox.appendChild(createEditFooter({
              applyControl: eApplyCtrl,
              onDiscard: /* @__PURE__ */ __name(() => discardEditSnapshot(), "onDiscard"),
              onFinish: /* @__PURE__ */ __name(() => {
                editingHabitId = null;
                editingSnapshot = null;
                handle?.rerender();
              }, "onFinish")
            }));
            if (eApplyCtrl.historyEl) editBox.appendChild(eApplyCtrl.historyEl);
            gList.appendChild(editBox);
          }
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
      pRow.className = "tui-row-wrap tht-hab-row1";
      const pColorIconPicker = createColorIconPicker({
        color: OPTION_COLORS[periods.length % OPTION_COLORS.length],
        icon: "ti-clock",
        colors: OPTION_COLORS,
        fallbackIcon: "ti-clock",
        title: "Period color & icon"
      });
      const pName = document.createElement("input");
      pName.type = "text";
      pName.className = "tui-input tht-hab-name-input";
      pName.placeholder = "New period name\u2026";
      const pSchedCtrl = createScheduleSplitRow({ daysOfWeek: ALL_DAYS_OF_WEEK });
      const pSchedSplit = pSchedCtrl.el;
      const submitPeriod = /* @__PURE__ */ __name(() => {
        const clean = pName.value.trim();
        if (!clean) {
          pName.focus();
          return;
        }
        commitCatalog(addActivityPeriod(catalog, {
          name: clean,
          icon: pColorIconPicker.getIcon() || "ti-clock",
          color: pColorIconPicker.getColor(),
          daysOfWeek: pSchedCtrl.getDays(),
          startTime: pSchedCtrl.getStartTime(),
          endTime: pSchedCtrl.getEndTime()
        }));
      }, "submitPeriod");
      pName.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submitPeriod();
        }
      });
      pRow.append(pColorIconPicker.el, pName);
      const pFoot = document.createElement("div");
      pFoot.className = "tht-hab-form-foot";
      const pFootActions = document.createElement("div");
      pFootActions.className = "tht-hab-form-actions";
      pFootActions.appendChild(
        createIconButton({ icon: "ti-plus", label: "Add Period", variant: "primary", title: "Add period", onClick: submitPeriod })
      );
      pFoot.append(pFootActions);
      pForm.append(pRow, pSchedSplit, pFoot);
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
        const rowTail = document.createElement("div");
        rowTail.className = "tht-habit-row-tail";
        const metaWrap = document.createElement("div");
        metaWrap.className = "tht-habit-row-meta";
        const schedLbl = formatScheduleLabel(p.daysOfWeek);
        const timeLbl = formatHabitTimeRange(p);
        metaWrap.innerHTML = `<span class="tht-type-chip tht-sched-chip">${escapeHtml(schedLbl)}</span>${timeLbl ? `<span class="tht-type-chip">${escapeHtml(timeLbl)}</span>` : ""}`;
        const acts = document.createElement("div");
        acts.className = "tui-native-row-actions tht-habit-row-actions";
        const isEditingPeriod = editingPeriodId === p.id;
        item.classList.toggle("is-editing", isEditingPeriod);
        acts.append(
          createIconButton({
            icon: isEditingPeriod ? "ti-chevron-up" : "ti-pencil",
            variant: "ghost",
            title: isEditingPeriod ? "Collapse editor" : "Edit days & time",
            onClick: /* @__PURE__ */ __name(() => {
              if (isEditingPeriod) {
                editingPeriodId = null;
                editingSnapshot = null;
              } else {
                startEditSnapshot();
                editingPeriodId = p.id;
                editingHabitId = null;
                editingOffId = null;
              }
              handle?.rerender();
            }, "onClick")
          }),
          createIconButton({ icon: "ti-archive", variant: "ghost", title: "Archive period", onClick: /* @__PURE__ */ __name(() => commitCatalog(setActivityPeriodActive(catalog, p.id, false)), "onClick") })
        );
        rowTail.append(metaWrap, acts);
        item.append(grip, icPicker.el, nm, rowTail);
        pList.appendChild(item);
        activePeriodEls.push(item);
        if (isEditingPeriod) {
          const editBox = document.createElement("div");
          editBox.className = "tht-off-edit tht-hab-edit-box";
          let pApplyCtrl = null;
          const pSchedCtrl2 = createScheduleSplitRow({
            daysOfWeek: p.daysOfWeek,
            startTime: p.startTime || "",
            endTime: p.endTime || "",
            onDaysChange: /* @__PURE__ */ __name((nextDays) => {
              commitCatalog(updateActivityPeriod(catalog, p.id, {
                daysOfWeek: nextDays,
                effectiveFrom: pApplyCtrl?.getEffectiveFrom() ?? null
              }), false);
            }, "onDaysChange"),
            onTimeChange: /* @__PURE__ */ __name(({ startTime: nextStart, endTime: nextEnd }) => {
              commitCatalog(updateActivityPeriod(catalog, p.id, {
                startTime: nextStart,
                endTime: nextEnd,
                effectiveFrom: pApplyCtrl?.getEffectiveFrom() ?? null
              }), false);
            }, "onTimeChange")
          });
          pApplyCtrl = createScheduleApplyControl(p, (eff) => {
            commitCatalog(updateActivityPeriod(catalog, p.id, { removeScheduleFrom: eff }));
          });
          const pFooterRow = createEditFooter({
            applyControl: pApplyCtrl,
            onDiscard: /* @__PURE__ */ __name(() => discardEditSnapshot(), "onDiscard"),
            onFinish: /* @__PURE__ */ __name(() => {
              editingPeriodId = null;
              editingSnapshot = null;
              handle?.rerender();
            }, "onFinish")
          });
          editBox.append(pSchedCtrl2.el, pFooterRow);
          if (pApplyCtrl.historyEl) editBox.appendChild(pApplyCtrl.historyEl);
          pList.appendChild(editBox);
        }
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
        createIconButton({ icon: "ti-plus", label: "Add Tag", variant: "primary", title: "Add tag", onClick: submitTag })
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
    const renderHabitScopePicker = /* @__PURE__ */ __name((selectedHabitIds, onHabitChange, selectedPeriodIds = [], onPeriodChange = null) => {
      const wrap = document.createElement("div");
      wrap.className = "tht-off-habits-wrap";
      const activeHabits = catalog.habits.filter((h) => h.active).sort((a, b) => a.order - b.order);
      const activePeriods = (catalog.activities?.periods || []).filter((p) => p.active).sort((a, b) => a.order - b.order);
      if (activeHabits.length === 0 && activePeriods.length === 0) {
        wrap.appendChild(createEmptyHint("No active habits or periods available."));
        return wrap;
      }
      for (const h of activeHabits) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "tht-off-habit-chip";
        chip.dataset.color = h.color || "blue";
        if (selectedHabitIds.includes(h.id)) chip.classList.add("is-selected");
        chip.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(h.icon)}</span><span>${escapeHtml(h.name)}</span>`;
        chip.addEventListener("click", (ev) => {
          ev.preventDefault();
          const next = selectedHabitIds.includes(h.id) ? selectedHabitIds.filter((id) => id !== h.id) : [...selectedHabitIds, h.id];
          onHabitChange(next);
        });
        wrap.appendChild(chip);
      }
      if (typeof onPeriodChange === "function") {
        for (const p of activePeriods) {
          const chip = document.createElement("button");
          chip.type = "button";
          chip.className = "tht-off-habit-chip";
          chip.dataset.color = p.color || "blue";
          if (selectedPeriodIds.includes(p.id)) chip.classList.add("is-selected");
          chip.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(p.icon)}</span><span>${escapeHtml(p.name)}</span>`;
          chip.addEventListener("click", (ev) => {
            ev.preventDefault();
            const next = selectedPeriodIds.includes(p.id) ? selectedPeriodIds.filter((id) => id !== p.id) : [...selectedPeriodIds, p.id];
            onPeriodChange(next);
          });
          wrap.appendChild(chip);
        }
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
          { value: "all", label: "All habits & periods" },
          { value: "selected", label: "Selected items" }
        ],
        onChange: /* @__PURE__ */ __name((val) => {
          draftOffScope = val;
          handle?.rerender();
        }, "onChange")
      });
      row1.append(nameInput, scopeSel.el);
      const row2 = document.createElement("div");
      row2.className = "tht-off-row";
      const rangePicker = createDateTimePicker({
        value: draftOffStart,
        endValue: draftOffEnd && draftOffEnd !== draftOffStart ? draftOffEnd : null,
        allowRange: true,
        allowTimeToggle: false,
        includeTime: false,
        title: "Period dates",
        onChange: /* @__PURE__ */ __name((iso, range) => {
          const startDt = range?.start ? new Date(range.start) : iso ? new Date(iso) : null;
          if (startDt && !Number.isNaN(startDt.getTime())) {
            draftOffStart = getLocalIsoDate(startDt);
          }
          const endDt = range?.end ? new Date(range.end) : null;
          draftOffEnd = endDt && !Number.isNaN(endDt.getTime()) ? getLocalIsoDate(endDt) : draftOffStart;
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
            habitIds: draftOffScope === "selected" ? draftOffHabitIds : [],
            periodIds: draftOffScope === "selected" ? draftOffPeriodIds : []
          });
          draftOffName = "";
          draftOffHabitIds = [];
          draftOffPeriodIds = [];
          draftOffScope = "all";
          commitCatalog(next);
        }, "onClick")
      });
      row2.append(rangePicker.el, addBtn);
      form.append(row1, row2);
      if (draftOffScope === "selected") {
        form.appendChild(renderHabitScopePicker(
          draftOffHabitIds,
          (nextIds) => {
            draftOffHabitIds = nextIds;
            handle?.rerender();
          },
          draftOffPeriodIds,
          (nextPids) => {
            draftOffPeriodIds = nextPids;
            handle?.rerender();
          }
        ));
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
        const hCount = (p.habitIds || []).length;
        const pCount = (p.periodIds || []).length;
        const scopeText = p.scope === "selected" ? `${hCount} habit${hCount === 1 ? "" : "s"}${pCount > 0 ? `, ${pCount} period${pCount === 1 ? "" : "s"}` : ""}` : "All habits & periods";
        const meta = document.createElement("span");
        meta.className = "tht-type-chip";
        meta.textContent = `${dateText} \xB7 ${scopeText}`;
        main.append(ic, nameInp, meta);
        const acts = document.createElement("div");
        acts.className = "tht-list-actions";
        const isEditing = editingOffId === p.id;
        item.classList.toggle("is-editing", isEditing);
        acts.append(
          createIconButton({
            icon: isEditing ? "ti-chevron-up" : "ti-pencil",
            variant: "ghost",
            title: isEditing ? "Collapse editor" : "Edit period",
            onClick: /* @__PURE__ */ __name(() => {
              if (isEditing) {
                editingOffId = null;
                editingSnapshot = null;
              } else {
                startEditSnapshot();
                editingOffId = p.id;
                editingHabitId = null;
                editingPeriodId = null;
              }
              handle?.rerender();
            }, "onClick")
          }),
          createDeleteButton(`off:${p.id}`, () => {
            if (editingOffId === p.id) {
              editingOffId = null;
              editingSnapshot = null;
            }
            commitCatalog(deleteOffPeriod(catalog, p.id));
          })
        );
        item.append(main, acts);
        wrap.appendChild(item);
        if (isEditing) {
          const editBox = document.createElement("div");
          editBox.className = "tht-off-edit tht-hab-edit-box";
          const eRow = document.createElement("div");
          eRow.className = "tht-off-row";
          const eRange = createDateTimePicker({
            value: p.startDate,
            endValue: p.endDate && p.endDate !== p.startDate ? p.endDate : null,
            allowRange: true,
            allowTimeToggle: false,
            includeTime: false,
            title: "Period dates",
            onChange: /* @__PURE__ */ __name((iso, range) => {
              const startDt = range?.start ? new Date(range.start) : iso ? new Date(iso) : null;
              const nextStart = startDt && !Number.isNaN(startDt.getTime()) ? getLocalIsoDate(startDt) : p.startDate;
              const endDt = range?.end ? new Date(range.end) : null;
              const nextEnd = endDt && !Number.isNaN(endDt.getTime()) ? getLocalIsoDate(endDt) : nextStart;
              p.startDate = nextStart;
              p.endDate = nextEnd;
              const nextDateText = nextStart === nextEnd ? nextStart : `${nextStart} \u2192 ${nextEnd}`;
              meta.textContent = `${nextDateText} \xB7 ${scopeText}`;
              commitCatalog(updateOffPeriod(catalog, p.id, { startDate: nextStart, endDate: nextEnd }), false);
            }, "onChange")
          });
          const eScope = createSelect({
            value: p.scope || "all",
            options: [
              { value: "all", label: "All habits & periods" },
              { value: "selected", label: "Selected items" }
            ],
            onChange: /* @__PURE__ */ __name((val) => commitCatalog(updateOffPeriod(catalog, p.id, { scope: val })), "onChange")
          });
          eRow.append(eRange.el, eScope.el);
          editBox.appendChild(eRow);
          if (p.scope === "selected") {
            editBox.appendChild(renderHabitScopePicker(
              p.habitIds || [],
              (nextIds) => commitCatalog(updateOffPeriod(catalog, p.id, { habitIds: nextIds })),
              p.periodIds || [],
              (nextPids) => commitCatalog(updateOffPeriod(catalog, p.id, { periodIds: nextPids }))
            ));
          }
          editBox.appendChild(createEditFooter({
            onDiscard: /* @__PURE__ */ __name(() => discardEditSnapshot(), "onDiscard"),
            onFinish: /* @__PURE__ */ __name(() => {
              editingOffId = null;
              editingSnapshot = null;
              handle?.rerender();
            }, "onFinish")
          }));
          wrap.appendChild(editBox);
        }
        list.appendChild(wrap);
      }
      pane.appendChild(list);
    }, "renderTimeOffTab");
    const renderPlannerTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Planner & Events",
          "Connect one or more Thymer collections with a date property (such as Calendar, Classes, or Deadlines) to centralize everything in your Planner."
        )
      );
      const cfg = catalog.calendarIntegration || { enabled: true, sources: [{ collectionGuid: "", dateFieldId: "", colorFieldId: "", enabled: true }] };
      const sources = Array.isArray(cfg.sources) && cfg.sources.length > 0 ? cfg.sources.map((s) => ({ ...s })) : [{ collectionGuid: cfg.collectionGuid || "", dateFieldId: cfg.dateFieldId || "", colorFieldId: cfg.colorFieldId || "", enabled: true }];
      pane.appendChild(
        createToggleRow({
          title: "Show collection events in Planner",
          description: "Display timed and all-day events alongside your habits and periods.",
          checked: cfg.enabled !== false,
          onChange: /* @__PURE__ */ __name((val) => commitCatalog(updateCalendarIntegration(catalog, { enabled: val })), "onChange")
        })
      );
      const eligibleCollections = (Array.isArray(collections) ? collections : []).filter((c) => !c.isJournal);
      const autoCol = eligibleCollections.find((c) => c.name.toLowerCase() === "calendar") || eligibleCollections.find((c) => c.hasCalendarView) || eligibleCollections.find((c) => c.dateFields.length > 0) || null;
      const saveSources = /* @__PURE__ */ __name((nextSources, rerender = true) => {
        commitCatalog(updateCalendarIntegration(catalog, {
          sources: nextSources,
          collectionGuid: nextSources[0]?.collectionGuid || "",
          dateFieldId: nextSources[0]?.dateFieldId || "",
          colorFieldId: nextSources[0]?.colorFieldId || ""
        }), rerender);
      }, "saveSources");
      sources.forEach((src, idx) => {
        const resolvedCol = src.collectionGuid ? eligibleCollections.find((c) => c.guid === src.collectionGuid) || autoCol : autoCol;
        const card = document.createElement("div");
        card.className = "tui-section-card";
        const colRow = document.createElement("div");
        colRow.className = "tui-row-wrap";
        colRow.style.justifyContent = "space-between";
        const colLbl = document.createElement("span");
        colLbl.className = "tht-setting-row-label";
        colLbl.textContent = idx === 0 ? "Primary collection:" : `Collection #${idx + 1}:`;
        const colRight = document.createElement("div");
        colRight.className = "tui-row";
        const colSel = createSelect({
          value: src.collectionGuid || "",
          options: [
            ...idx === 0 ? [{
              value: "",
              label: autoCol ? `Auto-detect (${autoCol.name})` : "Auto-detect (Calendar)",
              icon: "ti-calendar-event"
            }] : [],
            ...eligibleCollections.map((c) => ({
              value: c.guid,
              label: c.name,
              icon: c.icon || "ti-folder"
            }))
          ],
          minWidth: 200,
          onChange: /* @__PURE__ */ __name((val) => {
            sources[idx] = { ...src, collectionGuid: val, dateFieldId: "", colorFieldId: "" };
            saveSources(sources, true);
          }, "onChange")
        });
        colRight.appendChild(colSel.el);
        if (sources.length > 1) {
          colRight.appendChild(
            createIconButton({
              icon: "ti-trash",
              variant: "ghost",
              title: "Remove collection",
              onClick: /* @__PURE__ */ __name(() => {
                const next = sources.filter((_, si) => si !== idx);
                saveSources(next, true);
              }, "onClick")
            })
          );
        }
        colRow.append(colLbl, colRight);
        card.appendChild(colRow);
        const dateFields = resolvedCol?.dateFields || [];
        const dateRow = document.createElement("div");
        dateRow.className = "tui-row-wrap";
        dateRow.style.justifyContent = "space-between";
        const dateLbl = document.createElement("span");
        dateLbl.className = "tht-setting-row-label";
        dateLbl.textContent = "Date property:";
        const dateSel = createSelect({
          value: src.dateFieldId || "",
          options: [
            {
              value: "",
              label: dateFields[0] ? `Auto-detect (${dateFields[0].label})` : "Auto-detect",
              icon: "ti-clock"
            },
            ...dateFields.map((f) => ({ value: f.id, label: f.label, icon: f.icon || "ti-calendar-event" }))
          ],
          minWidth: 200,
          disabled: dateFields.length === 0,
          onChange: /* @__PURE__ */ __name((val) => {
            sources[idx] = { ...src, dateFieldId: val };
            saveSources(sources, false);
          }, "onChange")
        });
        dateRow.append(dateLbl, dateSel.el);
        card.appendChild(dateRow);
        const choiceFields = resolvedCol?.choiceFields || [];
        const colorRow = document.createElement("div");
        colorRow.className = "tui-row-wrap";
        colorRow.style.justifyContent = "space-between";
        const colorLbl = document.createElement("span");
        colorLbl.className = "tht-setting-row-label";
        colorLbl.textContent = "Color / category property:";
        const colorSel = createSelect({
          value: src.colorFieldId || "",
          options: [
            {
              value: "",
              label: choiceFields[0] ? `Auto-detect (${choiceFields[0].label})` : "None (default color)",
              icon: "ti-tag"
            },
            ...choiceFields.map((f) => ({ value: f.id, label: f.label, icon: f.icon || "ti-tag" }))
          ],
          minWidth: 200,
          disabled: choiceFields.length === 0,
          onChange: /* @__PURE__ */ __name((val) => {
            sources[idx] = { ...src, colorFieldId: val };
            saveSources(sources, false);
          }, "onChange")
        });
        const colorRight = document.createElement("div");
        colorRight.className = "tui-row";
        colorRight.appendChild(colorSel.el);
        const hasColorChoice = choiceFields.some((f) => f.label?.toLowerCase() === "color");
        if (resolvedCol && typeof onCreateColorField === "function" && !hasColorChoice) {
          colorRight.appendChild(
            createButton({
              label: "Create Color",
              icon: "ti-plus",
              variant: "ghost",
              title: `Add a Color choice property to ${resolvedCol.name}`,
              onClick: /* @__PURE__ */ __name(async () => {
                const created = await onCreateColorField(resolvedCol.guid);
                if (created) {
                  resolvedCol.choiceFields = [...resolvedCol.choiceFields || [], created];
                  sources[idx] = { ...src, colorFieldId: created.id };
                  await saveSources(sources, true);
                }
              }, "onClick")
            })
          );
        }
        colorRow.append(colorLbl, colorRight);
        card.appendChild(colorRow);
        const defColorRow = document.createElement("div");
        defColorRow.className = "tui-row-wrap";
        defColorRow.style.justifyContent = "space-between";
        const defColorLbl = document.createElement("span");
        defColorLbl.className = "tht-setting-row-label";
        defColorLbl.textContent = "Default collection color:";
        const defColorPicker = createColorPicker({
          value: src.defaultColor || "blue",
          onChange: /* @__PURE__ */ __name((val) => {
            sources[idx] = { ...src, defaultColor: val };
            saveSources(sources, false);
          }, "onChange")
        });
        defColorRow.append(defColorLbl, defColorPicker.el);
        card.appendChild(defColorRow);
        pane.appendChild(card);
      });
      if (eligibleCollections.length > 0) {
        const addWrap = document.createElement("div");
        addWrap.style.marginTop = "4px";
        addWrap.appendChild(
          createButton({
            label: "Add Collection",
            icon: "ti-plus",
            variant: "default",
            onClick: /* @__PURE__ */ __name(() => {
              const firstCol = eligibleCollections.find((c) => c.dateFields.length > 0) || eligibleCollections[0];
              sources.push({
                collectionGuid: firstCol?.guid || "",
                dateFieldId: "",
                colorFieldId: "",
                enabled: true
              });
              saveSources(sources, true);
            }, "onClick")
          })
        );
        pane.appendChild(addWrap);
      } else {
        pane.appendChild(createEmptyHint("No collections with date properties were found in this workspace."));
      }
      const jtHeading = document.createElement("div");
      jtHeading.className = "tui-field-label";
      jtHeading.style.marginTop = "18px";
      jtHeading.textContent = "Journal Tags";
      pane.appendChild(jtHeading);
      pane.appendChild(
        createToggleRow({
          title: "Show tagged Journal notes in Planner",
          description: "Display Journal lines with configured hashtags (such as #log or #logs) as dedicated cards across all Planner views.",
          checked: cfg.journalTagsEnabled !== false,
          onChange: /* @__PURE__ */ __name((val) => commitCatalog(updateCalendarIntegration(catalog, { journalTagsEnabled: val })), "onChange")
        })
      );
      const journalTags = Array.isArray(cfg.journalTags) ? cfg.journalTags.map((t) => ({ ...t })) : DEFAULT_PLANNER_JOURNAL_TAGS.map((t) => ({ ...t }));
      const saveJournalTags = /* @__PURE__ */ __name((nextTags, rerender = true) => {
        commitCatalog(updateCalendarIntegration(catalog, { journalTags: nextTags }), rerender);
      }, "saveJournalTags");
      const jtForm = document.createElement("div");
      jtForm.className = "tui-section-card";
      const jtRow = document.createElement("div");
      jtRow.className = "tui-row";
      const jtPicker = createColorIconPicker({
        color: "purple",
        icon: "ti-notebook",
        colors: OPTION_COLORS,
        fallbackIcon: "ti-notebook",
        title: "Tag card color & icon"
      });
      const jtInput = document.createElement("input");
      jtInput.type = "text";
      jtInput.className = "tui-input";
      jtInput.placeholder = "#log, #milestone\u2026";
      jtInput.setAttribute("aria-label", "New journal tag");
      const submitJournalTag = /* @__PURE__ */ __name(() => {
        const normTag = normalizeJournalTagValue(jtInput.value);
        if (!normTag) {
          jtInput.focus();
          return;
        }
        const exists = journalTags.some((t) => t.tag.toLowerCase() === normTag.toLowerCase());
        if (exists) {
          jtInput.value = "";
          jtInput.focus();
          return;
        }
        const next = [
          ...journalTags,
          {
            id: generateUniqueId(normTag.slice(1), journalTags.map((t) => t.id), "jtag"),
            tag: normTag,
            icon: jtPicker.getIcon() || "ti-notebook",
            color: jtPicker.getColor() || "purple",
            enabled: true
          }
        ];
        saveJournalTags(next, true);
      }, "submitJournalTag");
      jtInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submitJournalTag();
        }
      });
      jtRow.append(
        jtPicker.el,
        jtInput,
        createIconButton({ icon: "ti-plus", label: "Add Tag", variant: "primary", onClick: submitJournalTag })
      );
      jtForm.appendChild(jtRow);
      pane.appendChild(jtForm);
      if (journalTags.length > 0) {
        const jtList = document.createElement("div");
        jtList.className = "tui-native-list";
        journalTags.forEach((tagItem, idx) => {
          const row = document.createElement("div");
          row.className = "tui-native-row";
          const picker = createColorIconPicker({
            color: tagItem.color || "purple",
            icon: tagItem.icon || "ti-notebook",
            colors: OPTION_COLORS,
            fallbackIcon: "ti-notebook",
            title: "Change tag card color & icon",
            onChange: /* @__PURE__ */ __name(({ color: nextColor, icon: nextIcon }) => {
              journalTags[idx] = { ...tagItem, color: nextColor, icon: nextIcon };
              saveJournalTags(journalTags, false);
            }, "onChange")
          });
          const nameIn = createInlineRenameInput({
            getValue: /* @__PURE__ */ __name(() => tagItem.tag, "getValue"),
            onCommit: /* @__PURE__ */ __name((trimmed) => {
              const normTag = normalizeJournalTagValue(trimmed);
              if (!normTag) return;
              const dup = journalTags.some((other, oi) => oi !== idx && other.tag.toLowerCase() === normTag.toLowerCase());
              if (dup) return;
              journalTags[idx] = { ...tagItem, tag: normTag };
              saveJournalTags(journalTags, true);
            }, "onCommit")
          });
          const acts = document.createElement("div");
          acts.className = "tui-native-row-actions";
          acts.appendChild(
            createIconButton({
              icon: "ti-trash",
              variant: "ghost",
              title: "Remove tag",
              onClick: /* @__PURE__ */ __name(() => {
                saveJournalTags(journalTags.filter((_, oi) => oi !== idx), true);
              }, "onClick")
            })
          );
          row.append(picker.el, nameIn, acts);
          jtList.appendChild(row);
        });
        pane.appendChild(jtList);
      } else {
        pane.appendChild(createEmptyHint("No journal tags configured. Add a hashtag like #log to show matching Journal notes in the Planner."));
      }
    }, "renderPlannerTab");
    const todayIso = getLocalIsoDate();
    let exportScope = "month";
    let exportMonthAnchor = todayIso;
    let exportStartIso = addDaysIso(todayIso, -29);
    let exportEndIso = todayIso;
    let exportEntriesCache = null;
    let exportLoading = false;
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
        console.error("[Habit Tracker] Failed to export data:", err);
      }
    }, "downloadTextFile");
    const renderSidebarTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(createPageHeader(
        "Sidebar",
        "Choose which Habit Tracker shortcuts appear in the Thymer sidebar."
      ));
      const prefs = catalog.sidebarShortcuts || {};
      const list = document.createElement("div");
      list.className = "tui-list";
      for (const item of SIDEBAR_SHORTCUTS) {
        list.appendChild(
          createToggleRow({
            title: item.label,
            description: item.description,
            checked: prefs[item.id] !== false,
            onChange: /* @__PURE__ */ __name((checked) => {
              commitCatalog(setSidebarShortcutEnabled(catalog, item.id, checked), false);
              handle?.rerender();
            }, "onChange")
          })
        );
      }
      pane.appendChild(list);
    }, "renderSidebarTab");
    const renderExportTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Export Data",
          "Download your habits, activities, and daily memories as CSV or JSON."
        )
      );
      if (!exportEntriesCache && typeof collectJournalHistory === "function") {
        if (!exportLoading) {
          exportLoading = true;
          collectJournalHistory().then((res) => {
            exportLoading = false;
            exportEntriesCache = res?.entriesByDate || {};
            handle?.rerender();
          }).catch(() => {
            exportLoading = false;
            exportEntriesCache = {};
            handle?.rerender();
          });
        }
        pane.appendChild(createEmptyHint("Loading Journal history\u2026"));
        return;
      }
      const entriesByDate = exportEntriesCache || {};
      const allRecordedDates = Object.keys(entriesByDate).filter((iso) => /^\d{4}-\d{2}-\d{2}$/.test(iso)).sort();
      const card = document.createElement("div");
      card.className = "tui-section-card";
      card.style.gap = "12px";
      card.style.marginBottom = "0";
      const scopeRow = document.createElement("div");
      scopeRow.className = "tui-row-wrap";
      scopeRow.style.justifyContent = "space-between";
      scopeRow.style.gap = "10px";
      const scopeLbl = document.createElement("span");
      scopeLbl.className = "tht-setting-row-label";
      scopeLbl.textContent = "Export range";
      const scopeSelect = createSelect({
        value: exportScope,
        minWidth: 190,
        options: [
          { value: "month", label: "By month", icon: "ti-calendar-event" },
          { value: "range", label: "Custom date range", icon: "ti-calendar-event" },
          { value: "all", label: "All records", icon: "ti-folder" }
        ],
        onChange: /* @__PURE__ */ __name((val) => {
          exportScope = val;
          handle?.rerender();
        }, "onChange")
      });
      scopeRow.append(scopeLbl, scopeSelect.el);
      card.appendChild(scopeRow);
      let targetDates = [];
      let periodLabel = "";
      let slug = "all";
      if (exportScope === "month") {
        const monthPeriod = buildPeriodDates("month", exportMonthAnchor);
        targetDates = monthPeriod.dates;
        periodLabel = monthPeriod.label;
        slug = `month-${exportMonthAnchor.slice(0, 7)}`;
        const navRow = document.createElement("div");
        navRow.className = "tui-row-wrap";
        navRow.style.justifyContent = "space-between";
        navRow.style.gap = "10px";
        const mLbl = document.createElement("span");
        mLbl.className = "tht-setting-row-label";
        mLbl.textContent = "Month";
        const nav = createDateNavigator({
          value: exportMonthAnchor,
          label: periodLabel,
          title: "Jump to current month",
          isCurrent: exportMonthAnchor.slice(0, 7) === todayIso.slice(0, 7),
          onPrev: /* @__PURE__ */ __name(() => {
            exportMonthAnchor = shiftPeriodAnchor("month", exportMonthAnchor, -1);
            handle?.rerender();
          }, "onPrev"),
          onToday: /* @__PURE__ */ __name(() => {
            exportMonthAnchor = todayIso;
            handle?.rerender();
          }, "onToday"),
          onNext: /* @__PURE__ */ __name(() => {
            exportMonthAnchor = shiftPeriodAnchor("month", exportMonthAnchor, 1);
            handle?.rerender();
          }, "onNext"),
          onSelectDate: /* @__PURE__ */ __name((iso) => {
            exportMonthAnchor = iso;
            handle?.rerender();
          }, "onSelectDate")
        });
        navRow.append(mLbl, nav);
        card.appendChild(navRow);
      } else if (exportScope === "range") {
        const sIso = exportStartIso <= exportEndIso ? exportStartIso : exportEndIso;
        const eIso = exportStartIso <= exportEndIso ? exportEndIso : exportStartIso;
        const rangeDates = [];
        let cur = fromIsoDate(sIso);
        const end = fromIsoDate(eIso);
        let guard = 0;
        while (cur <= end && guard < 3660) {
          rangeDates.push(getLocalIsoDate(cur));
          cur.setDate(cur.getDate() + 1);
          guard++;
        }
        targetDates = rangeDates;
        periodLabel = `${sIso} to ${eIso}`;
        slug = `${sIso}_to_${eIso}`;
        const makeDateRow = /* @__PURE__ */ __name((labelText, isoVal, titleText, onPick) => {
          const row = document.createElement("div");
          row.className = "tui-row-wrap";
          row.style.justifyContent = "space-between";
          row.style.gap = "10px";
          const lbl = document.createElement("span");
          lbl.className = "tht-setting-row-label";
          lbl.textContent = labelText;
          const picker = createDateTimePicker({
            value: fromIsoDate(isoVal),
            includeTime: false,
            allowTimeToggle: false,
            title: titleText,
            onChange: /* @__PURE__ */ __name((nextIso) => {
              const d = new Date(nextIso);
              if (!Number.isNaN(d.getTime())) {
                onPick(getLocalIsoDate(d));
                handle?.rerender();
              }
            }, "onChange")
          });
          row.append(lbl, picker.el);
          return row;
        }, "makeDateRow");
        card.append(
          makeDateRow("Start date", exportStartIso, "Start date", (iso) => {
            exportStartIso = iso;
          }),
          makeDateRow("End date", exportEndIso, "End date", (iso) => {
            exportEndIso = iso;
          })
        );
      } else {
        if (allRecordedDates.length > 0) {
          const first = allRecordedDates[0];
          const last = allRecordedDates[allRecordedDates.length - 1];
          targetDates = allRecordedDates;
          periodLabel = `All records (${first} to ${last})`;
          slug = `all-${first}_to_${last}`;
        } else {
          targetDates = [];
          periodLabel = "All records";
          slug = "all";
        }
      }
      const loggedCount = targetDates.filter((iso) => {
        const e = entriesByDate[iso];
        return e && (Object.keys(e.values || {}).length > 0 || Object.keys(e.activities || {}).length > 0 || Boolean(String(e.memory || "").trim()));
      }).length;
      const summary = document.createElement("div");
      summary.className = "tui-field-desc";
      summary.style.margin = "2px 0 0";
      summary.textContent = targetDates.length > 0 ? `${loggedCount} logged day${loggedCount === 1 ? "" : "s"} across ${targetDates.length} day${targetDates.length === 1 ? "" : "s"} (${periodLabel}).` : "No recorded Journal entries found for this selection.";
      card.appendChild(summary);
      const btnRow = document.createElement("div");
      btnRow.className = "tui-row-wrap";
      btnRow.style.gap = "8px";
      btnRow.style.paddingTop = "2px";
      const csvBtn = createIconButton({
        icon: "ti-download",
        label: "Export CSV",
        variant: "default",
        title: "Download CSV spreadsheet",
        onClick: /* @__PURE__ */ __name(() => {
          downloadTextFile(
            `habit-tracker-${slug}.csv`,
            exportReportAsCsv(catalog, entriesByDate, targetDates),
            "text/csv;charset=utf-8"
          );
          showSettingsToast("CSV exported");
        }, "onClick")
      });
      const jsonBtn = createIconButton({
        icon: "ti-download",
        label: "Export JSON",
        variant: "primary",
        title: "Download JSON backup",
        onClick: /* @__PURE__ */ __name(() => {
          downloadTextFile(
            `habit-tracker-${slug}.json`,
            exportReportAsJson(catalog, entriesByDate, targetDates, periodLabel),
            "application/json;charset=utf-8"
          );
          showSettingsToast("JSON exported");
        }, "onClick")
      });
      if (targetDates.length === 0) {
        csvBtn.disabled = true;
        jsonBtn.disabled = true;
      }
      btnRow.append(csvBtn, jsonBtn);
      card.appendChild(btnRow);
      pane.appendChild(card);
    }, "renderExportTab");
    const flushFocusedInput = /* @__PURE__ */ __name(() => {
      const active = typeof document !== "undefined" ? document.activeElement : null;
      if (active && typeof active.blur === "function" && (active.tagName === "INPUT" || active.tagName === "TEXTAREA")) {
        try {
          active.blur();
        } catch {
        }
      }
    }, "flushFocusedInput");
    const footerActions = [];
    if (typeof onOpenTracker === "function") {
      footerActions.push({
        label: "Tracker",
        icon: "ti-checkbox",
        variant: "default",
        onClick: /* @__PURE__ */ __name(({ close }) => {
          flushFocusedInput();
          close();
          onOpenTracker();
        }, "onClick")
      });
    }
    if (typeof onOpenPlanner === "function") {
      footerActions.push({
        label: "Planner",
        icon: "ti-calendar-event",
        variant: "default",
        onClick: /* @__PURE__ */ __name(({ close }) => {
          flushFocusedInput();
          close();
          onOpenPlanner();
        }, "onClick")
      });
    }
    if (typeof onOpenReports === "function") {
      footerActions.push({
        label: "Reports",
        icon: "ti-chart-bar",
        variant: "default",
        onClick: /* @__PURE__ */ __name(({ close }) => {
          flushFocusedInput();
          close();
          onOpenReports();
        }, "onClick")
      });
    }
    footerActions.push({
      label: "Done",
      variant: "primary",
      onClick: /* @__PURE__ */ __name(({ close }) => {
        flushFocusedInput();
        close();
      }, "onClick")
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
        if (editingHabitId || editingPeriodId || editingOffId) {
          discardEditSnapshot();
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
        else if (tabId === "planner") renderPlannerTab(pane);
        else if (tabId === "sidebar") renderSidebarTab(pane);
        else if (tabId === "export") renderExportTab(pane);
        else renderArchivedTab(pane);
      }, "renderPage")
    });
  }
  __name(openManageHabitsModal, "openManageHabitsModal");

  // plugins/habit-tracker/src/reports-modal.js
  function renderKpiGrid(items) {
    const kpis = document.createElement("div");
    kpis.className = "tht-rep-kpis";
    for (const k of items) {
      const card = document.createElement("div");
      card.className = "tht-rep-kpi";
      card.innerHTML = `<div class="tht-rep-kpi-val">${escapeHtml(k.value)}</div><div class="tht-rep-kpi-lbl">${escapeHtml(k.label)}</div>`;
      kpis.appendChild(card);
    }
    return kpis;
  }
  __name(renderKpiGrid, "renderKpiGrid");
  function renderBreakdownBars(items, {
    interactive = false,
    prefSet = null,
    total = 0,
    onHover = null,
    onClick = null,
    onRowCreated = null
  } = {}) {
    const list = document.createElement("div");
    list.className = "tht-rep-tag-bars";
    const maxCount = items[0]?.count || 1;
    for (const item of items) {
      const row = document.createElement(interactive ? "button" : "div");
      if (interactive) row.type = "button";
      row.className = `tht-rep-tag-row${interactive ? " tht-rep-opt-row" : ""}`;
      row.dataset.color = item.color;
      if (interactive) row.title = "Hover to preview days \xB7 Click to pin filter";
      const barPct = Math.max(6, Math.round(item.count / maxCount * 100));
      const sharePct = item.pct !== void 0 ? item.pct : total > 0 ? Math.round(item.count / total * 100) : 0;
      const starHtml = prefSet?.has(item.id) ? '<i class="ti ti-star tht-rep-pref-star" title="Preferred choice" aria-hidden="true"></i>' : "";
      row.innerHTML = `
			<span class="tht-pill" data-color="${escapeHtml(item.color)}">
				${item.icon ? `<span class="tht-pill-icon">${renderIconHtml(item.icon)}</span>` : ""}
				<span>${escapeHtml(item.label)}</span>
				${starHtml}
			</span>
			<span class="tht-rep-tag-track"><span class="tht-rep-tag-fill" style="width:${barPct}%"></span></span>
			<span class="tht-rep-tag-count">${item.count} \xB7 ${sharePct}%</span>
		`;
      if (interactive && onHover) {
        row.addEventListener("mouseenter", () => onHover(item.id, true));
        row.addEventListener("mouseleave", () => onHover(item.id, false));
        row.addEventListener("focus", () => onHover(item.id, true));
        row.addEventListener("blur", () => onHover(item.id, false));
      }
      if (interactive && onClick) {
        row.addEventListener("click", () => onClick(item, row));
      }
      if (onRowCreated) onRowCreated(item, row);
      list.appendChild(row);
    }
    return list;
  }
  __name(renderBreakdownBars, "renderBreakdownBars");
  function createHeatCell(pt, { todayIso, titleText, clickable, onOpen }) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = `tht-rep-heat-cell${pt.done ? " is-done" : ""}${!pt.scheduled ? " is-rest" : ""}${pt.isFuture ? " is-future" : ""}${pt.iso === todayIso ? " is-today" : ""}`;
    if (pt.done && pt.intensity > 0 && pt.intensity < 1) {
      cell.style.opacity = String(0.35 + pt.intensity * 0.65);
    }
    cell.title = titleText;
    if (clickable) cell.addEventListener("click", () => onOpen(pt.iso));
    return cell;
  }
  __name(createHeatCell, "createHeatCell");
  function openReportsModal({
    catalog,
    entriesByDate = {},
    recordsByDate = {},
    initialTab = "overview",
    ui = null,
    onOpenRecord = null,
    onOpenTracker = null,
    onOpenPlanner = null,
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
    const hasAnyMemory = Object.values(entriesByDate || {}).some(
      (e) => typeof e?.memory === "string" && e.memory.trim().length > 0
    );
    const showMemoriesTab = catalog.activities?.showMemory !== false || hasAnyMemory;
    const isHabitVisibleInPeriod = /* @__PURE__ */ __name((habit, dates) => {
      const startQuit = habit.type === "quit" ? normalizeQuitStartDate(habit.quitStartedAt) : null;
      return (dates || []).some((iso) => {
        if (hasRecordedValue(habit, entriesByDate[iso]?.values?.[habit.id])) return true;
        if (!isHabitActiveOnDate(habit, iso)) return false;
        if (startQuit && (iso < startQuit || iso > todayIso)) return false;
        return true;
      });
    }, "isHabitVisibleInPeriod");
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
        label: "Activities",
        icon: "ti-clock",
        keywords: "activities tags periods journal log"
      },
      ...showMemoriesTab ? [{
        id: "memories",
        group: "Reports",
        label: "Memories",
        icon: "ti-sparkles",
        keywords: "memories highlights bullet journal diary notes"
      }] : [],
      {
        id: "archived",
        group: "History",
        label: "Archived & Changes",
        icon: "ti-archive",
        keywords: "archived old habits periods history routine changes schedule",
        badge: /* @__PURE__ */ __name(() => catalog.habits.filter((h) => !h.active).length + (catalog.activities?.periods || []).filter((p) => !p.active).length, "badge")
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
      const visibleHabits = catalog.habits.filter((h) => isHabitVisibleInPeriod(h, period.dates));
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
      pane.appendChild(renderKpiGrid([
        { label: "Completion", value: `${avgRate}%` },
        { label: "Best Active Streak", value: `${bestCurrentStreak}d` },
        { label: "Days Logged", value: String(loggedDays) },
        { label: "Total Completions", value: String(totalChecks) }
      ]));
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
        const goalMeta = habit.type === "number" && stats.target > 0 ? `<span class="tht-rep-meta">\xB7 ${stats.target}${habit.unit ? ` ${escapeHtml(habit.unit)}` : ""}/day</span>` : habit.type === "quit" && stats.target > 0 ? `<span class="tht-rep-meta">\xB7 ${stats.currentStreak}/${stats.target}d goal</span>` : "";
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
				<span title="Best streak in this period (All-time best: ${stats.allTimeBestStreak || 0}d)">Best streak: ${stats.bestStreak || 0}d</span>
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
          if (pt.isBeforeStart) return `${pt.iso} \xB7 Before start`;
          if (pt.isFuture) return `${pt.iso} \xB7 Future`;
          if (isChoiceHabit) {
            const ids = getSelectedIds(pt);
            const labels = ids.map((id) => optionLabelMap.get(id) || id);
            if (labels.length > 0) return `${pt.iso} \xB7 ${labels.join(", ")}`;
            return `${pt.iso}${!pt.scheduled ? " \xB7 Rest day" : ""}`;
          }
          if (habit.type === "quit") {
            if (pt.value === "slipped" || pt.value?.slipped === true) return `${pt.iso} \xB7 Slipped`;
            if (pt.done) return `${pt.iso} \xB7 Clean`;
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
          const wdLabels = ["Mon", "", "Wed", "", "Fri", "", "Sun"];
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
            const cell = createHeatCell(pt, {
              todayIso,
              titleText: formatCellTitle(pt),
              clickable: canOpenDay(pt.iso),
              onOpen: openDayFromReport
            });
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
            const cell = createHeatCell(pt, {
              todayIso,
              titleText: formatCellTitle(pt),
              clickable: canOpenDay(pt.iso),
              onOpen: openDayFromReport
            });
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
          const optList = renderBreakdownBars(stats.optionBreakdown.items, {
            interactive: true,
            prefSet,
            onHover: /* @__PURE__ */ __name((id, entering) => {
              if (entering) {
                hoverOptionId = id;
                syncChoiceVisuals();
              } else if (hoverOptionId === id) {
                hoverOptionId = null;
                syncChoiceVisuals();
              }
            }, "onHover"),
            onClick: /* @__PURE__ */ __name((item) => {
              const cur = pinnedOptionMap.get(habit.id);
              if (cur === item.id) pinnedOptionMap.delete(habit.id);
              else pinnedOptionMap.set(habit.id, item.id);
              syncChoiceVisuals();
            }, "onClick"),
            onRowCreated: /* @__PURE__ */ __name((item, row) => optRowEls.push({ id: item.id, row }), "onRowCreated")
          });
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
      const visibleHabits = catalog.habits.filter((h) => isHabitVisibleInPeriod(h, period.dates));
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
        const dow = fromIsoDate(iso).getDay();
        const isWeekend = dow === 0 || dow === 6;
        const th = document.createElement("th");
        th.className = `tht-matrix-day-col${isWeekend ? " is-weekend" : ""}${iso === todayIso ? " is-today" : ""}`;
        th.textContent = iso.slice(8).replace(/^0/, "");
        th.title = iso;
        if (canOpenDay(iso)) {
          th.style.cursor = "pointer";
          th.addEventListener("click", () => openDayFromReport(iso));
        }
        hRow.appendChild(th);
      }
      const rateTh = document.createElement("th");
      rateTh.className = "tht-matrix-rate-col";
      rateTh.textContent = "%";
      rateTh.title = "Completion rate in this month";
      hRow.appendChild(rateTh);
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
        const rateTd = document.createElement("td");
        rateTd.className = "tht-matrix-rate-col";
        rateTd.textContent = `${stats.rate}%`;
        rateTd.title = `${stats.completedDays}/${stats.elapsedDays} days`;
        tr.appendChild(rateTd);
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      scrollWrap.appendChild(table);
      pane.appendChild(scrollWrap);
    }, "renderMatrixTab");
    const renderActivitiesTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Activities",
          "Activity tag breakdown and period coverage."
        )
      );
      const { bar, period } = createPeriodToolbar({ allowModeSwitch: true });
      pane.appendChild(bar);
      const { tags, periods } = computeActivitiesBreakdown(catalog, entriesByDate, period.dates);
      const totalTagLogs = tags.reduce((s, t) => s + (t.count || 0), 0);
      const topTagLabel = tags[0]?.label || "\u2014";
      const activeActivityDays = period.dates.filter((iso) => {
        const act = entriesByDate[iso]?.activities || {};
        return Object.values(act).some((arr) => Array.isArray(arr) && arr.length > 0);
      }).length;
      pane.appendChild(renderKpiGrid([
        { label: "Activities Logged", value: String(totalTagLogs) },
        { label: "Top Activity", value: topTagLabel },
        { label: "Active Days", value: `${activeActivityDays}/${period.dates.length}` },
        { label: "Unique Tags", value: String(tags.length) }
      ]));
      const tagHeading = document.createElement("div");
      tagHeading.className = "tui-field-label";
      tagHeading.textContent = "Top Activities";
      pane.appendChild(tagHeading);
      if (tags.length === 0) {
        pane.appendChild(createEmptyHint("No activities in this period."));
      } else {
        pane.appendChild(renderBreakdownBars(tags, { total: totalTagLogs }));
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
    }, "renderActivitiesTab");
    const renderMemoriesTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Memories",
          "Daily highlights listed in bullet-journal order. Click any entry to open that day."
        )
      );
      const { bar, period } = createPeriodToolbar({ allowModeSwitch: true });
      pane.appendChild(bar);
      const { memories } = computeActivitiesBreakdown(catalog, entriesByDate, period.dates);
      if (memories.length === 0) {
        pane.appendChild(createEmptyHint("No memories logged in this period."));
        return;
      }
      const summary = document.createElement("div");
      summary.className = "tui-field-label";
      summary.textContent = `${memories.length} memor${memories.length === 1 ? "y" : "ies"} in ${period.label}`;
      pane.appendChild(summary);
      const mList = document.createElement("div");
      mList.className = "tui-list tht-memories-bujo";
      for (const m of memories) {
        const dObj = fromIsoDate(m.iso);
        const dateBadge = dObj.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
        const item = document.createElement("div");
        item.className = "tui-list-item tht-memory-item";
        item.innerHTML = `
				<span class="tht-memory-date" title="${escapeHtml(m.iso)}">${escapeHtml(dateBadge)}</span>
				<span class="tht-memory-text">${escapeHtml(m.text)}</span>
			`;
        if (canOpenDay(m.iso)) {
          item.style.cursor = "pointer";
          item.addEventListener("click", () => openDayFromReport(m.iso));
        }
        mList.appendChild(item);
      }
      pane.appendChild(mList);
    }, "renderMemoriesTab");
    const renderArchivedTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Archived & Routine History",
          "Historical performance for archived habits and periods, plus all scheduled routine changes."
        )
      );
      const allEntryDates = Object.keys(entriesByDate || {}).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
      const earliestEntryIso = allEntryDates[0] || todayIso;
      const buildRangeDates = /* @__PURE__ */ __name((startIso, endIso) => {
        const out = [];
        if (!startIso || !endIso || startIso > endIso) return out;
        let cur = startIso;
        let safety = 0;
        while (cur <= endIso && safety < 4e3) {
          safety++;
          out.push(cur);
          cur = addDaysIso(cur, 1);
        }
        return out;
      }, "buildRangeDates");
      const renderScheduleTimeline = /* @__PURE__ */ __name((item) => {
        const hist = Array.isArray(item?.scheduleHistory) ? item.scheduleHistory : [];
        if (hist.length === 0) return null;
        const wrap = document.createElement("div");
        wrap.className = "tht-sched-history-list";
        wrap.style.marginTop = "8px";
        for (const snap of hist) {
          const chip = document.createElement("span");
          chip.className = "tht-type-chip";
          const t = formatHabitTimeRange(snap);
          const eff = snap.effectiveFrom === "1970-01-01" ? "Initial" : `From ${snap.effectiveFrom}`;
          chip.textContent = `${eff}: ${formatScheduleLabel(snap.daysOfWeek)}${t ? ` \xB7 ${t}` : ""}`;
          wrap.appendChild(chip);
        }
        return wrap;
      }, "renderScheduleTimeline");
      const archivedHabits = (catalog.habits || []).filter((h) => !h.active);
      const hHeading = document.createElement("div");
      hHeading.className = "tui-field-label";
      hHeading.textContent = `Archived Habits (${archivedHabits.length})`;
      pane.appendChild(hHeading);
      if (archivedHabits.length === 0) {
        pane.appendChild(createEmptyHint("No archived habits yet."));
      } else {
        const cardsWrap = document.createElement("div");
        cardsWrap.className = "tht-rep-cards";
        cardsWrap.style.marginBottom = "18px";
        for (const habit of archivedHabits) {
          const startIso = habit.createdAt || earliestEntryIso;
          const endIso = habit.archivedAt && habit.archivedAt > startIso ? addDaysIso(habit.archivedAt, -1) : habit.archivedAt || todayIso;
          const spanDates = buildRangeDates(startIso, endIso <= todayIso ? endIso : todayIso);
          const stats = computeHabitStats(habit, entriesByDate, spanDates, todayIso, catalog);
          const card = document.createElement("div");
          card.className = "tht-rep-card";
          card.dataset.color = habit.color || "blue";
          const head = document.createElement("div");
          head.className = "tht-rep-card-head";
          const titlePart = document.createElement("div");
          titlePart.className = "tht-rep-card-title";
          const lifeStr = `${startIso} \u2192 ${habit.archivedAt || "archived"}`;
          titlePart.innerHTML = `
					<span class="tht-rep-card-icon">${renderIconHtml(habit.icon)}</span>
					<span class="tht-rep-card-name">${escapeHtml(habit.name)}</span>
					<span class="tht-rep-meta">\xB7 ${escapeHtml(lifeStr)}</span>
				`;
          const rightPart = document.createElement("div");
          rightPart.className = "tht-rep-card-stats";
          if (habit.type === "number" && stats.totalValue > 0) {
            const unitStr = habit.unit ? ` ${escapeHtml(habit.unit)}` : "";
            rightPart.innerHTML += `<span class="tht-rep-meta">${stats.totalValue}${unitStr}</span>`;
          }
          rightPart.innerHTML += `<span class="tht-rep-rate">${stats.rate}%</span>`;
          head.append(titlePart, rightPart);
          card.appendChild(head);
          const subRow = document.createElement("div");
          subRow.className = "tht-rep-card-sub";
          subRow.innerHTML = `
					<span>${stats.completedDays}/${stats.elapsedDays} scheduled days</span>
					<span>Best streak: ${stats.bestStreak || 0}d</span>
				`;
          card.appendChild(subRow);
          const progBar = document.createElement("div");
          progBar.className = "tht-rep-progress-bar";
          progBar.innerHTML = `<div class="tht-rep-progress-fill" style="width:${Math.max(0, Math.min(100, stats.rate))}%"></div>`;
          card.appendChild(progBar);
          const timeline = renderScheduleTimeline(habit);
          if (timeline) card.appendChild(timeline);
          cardsWrap.appendChild(card);
        }
        pane.appendChild(cardsWrap);
      }
      const archivedPeriods = (catalog.activities?.periods || []).filter((p) => !p.active);
      const pHeading = document.createElement("div");
      pHeading.className = "tui-field-label";
      pHeading.textContent = `Archived Activity Periods (${archivedPeriods.length})`;
      pane.appendChild(pHeading);
      if (archivedPeriods.length === 0) {
        pane.appendChild(createEmptyHint("No archived activity periods yet."));
      } else {
        const pCards = document.createElement("div");
        pCards.className = "tht-rep-cards";
        pCards.style.marginBottom = "18px";
        const tagsMap = new Map((catalog.activities?.tags || []).map((t) => [t.id, t]));
        for (const p of archivedPeriods) {
          let loggedDays = 0;
          const tagCounts = /* @__PURE__ */ new Map();
          for (const iso of allEntryDates) {
            const arr = entriesByDate[iso]?.activities?.[p.id];
            if (Array.isArray(arr) && arr.length > 0) {
              loggedDays++;
              for (const tid of arr) {
                tagCounts.set(tid, (tagCounts.get(tid) || 0) + 1);
              }
            }
          }
          const topTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([tid, cnt]) => `${tagsMap.get(tid)?.label || tid} (${cnt})`).join(", ");
          const card = document.createElement("div");
          card.className = "tht-rep-card";
          card.dataset.color = p.color || "blue";
          const lifeStr = `${p.createdAt || earliestEntryIso} \u2192 ${p.archivedAt || "archived"}`;
          card.innerHTML = `
					<div class="tht-rep-card-head">
						<div class="tht-rep-card-title">
							<span class="tht-rep-card-icon">${renderIconHtml(p.icon)}</span>
							<span class="tht-rep-card-name">${escapeHtml(p.name)}</span>
							<span class="tht-rep-meta">\xB7 ${escapeHtml(lifeStr)}</span>
						</div>
						<div class="tht-rep-card-stats">
							<span class="tht-rep-rate">${loggedDays}d logged</span>
						</div>
					</div>
					${topTags ? `<div class="tht-rep-card-sub"><span>Top activities: ${escapeHtml(topTags)}</span></div>` : ""}
				`;
          const timeline = renderScheduleTimeline(p);
          if (timeline) card.appendChild(timeline);
          pCards.appendChild(card);
        }
        pane.appendChild(pCards);
      }
      const activeChanged = [
        ...(catalog.habits || []).filter((h) => h.active && Array.isArray(h.scheduleHistory) && h.scheduleHistory.length > 1).map((h) => ({ kind: "Habit", item: h })),
        ...(catalog.activities?.periods || []).filter((p) => p.active && Array.isArray(p.scheduleHistory) && p.scheduleHistory.length > 1).map((p) => ({ kind: "Period", item: p }))
      ];
      if (activeChanged.length > 0) {
        const cHeading = document.createElement("div");
        cHeading.className = "tui-field-label";
        cHeading.textContent = `Active Routine Transitions (${activeChanged.length})`;
        pane.appendChild(cHeading);
        const cCards = document.createElement("div");
        cCards.className = "tht-rep-cards";
        for (const { kind, item } of activeChanged) {
          const card = document.createElement("div");
          card.className = "tht-rep-card";
          card.dataset.color = item.color || "blue";
          card.innerHTML = `
					<div class="tht-rep-card-head">
						<div class="tht-rep-card-title">
							<span class="tht-rep-card-icon">${renderIconHtml(item.icon)}</span>
							<span class="tht-rep-card-name">${escapeHtml(item.name)}</span>
							<span class="tht-rep-meta">\xB7 ${kind}</span>
						</div>
					</div>
				`;
          const timeline = renderScheduleTimeline(item);
          if (timeline) card.appendChild(timeline);
          cCards.appendChild(card);
        }
        pane.appendChild(cCards);
      }
    }, "renderArchivedTab");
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
    if (typeof onOpenPlanner === "function") {
      footerActions.push({
        label: "Planner",
        icon: "ti-calendar-event",
        variant: "default",
        onClick: /* @__PURE__ */ __name(({ close }) => {
          close();
          onOpenPlanner();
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
        else if (tabId === "memories") renderMemoriesTab(pane);
        else if (tabId === "archived") renderArchivedTab(pane);
        else renderActivitiesTab(pane);
      }, "renderPage")
    });
  }
  __name(openReportsModal, "openReportsModal");

  // plugins/habit-tracker/src/planner-controller.js
  function createPlannerController({
    workspace,
    plannerRepo = null,
    initialIso = null,
    todayIso = /* @__PURE__ */ __name(() => getLocalIsoDate(), "todayIso")
  }) {
    let viewMode = "day";
    let currentIso = initialIso || todayIso();
    let loadSeq = 0;
    let activeRecord = null;
    let activeSession = null;
    let activeEntry = { v: 1, values: {}, activities: {}, memory: "", extraHabits: [] };
    let dayTaskMetas = [];
    let cachedEvents = [];
    const sessionsByIso = /* @__PURE__ */ new Map();
    const daysByIso = /* @__PURE__ */ new Map();
    const getVisibleRange = /* @__PURE__ */ __name((iso = currentIso, mode = viewMode) => {
      if (mode === "month") {
        const p = buildPeriodDates("month", iso);
        return { startIso: p.startIso, endIso: p.endIso };
      }
      if (mode === "week") {
        const s = getWeekStartIso(iso);
        return { startIso: s, endIso: addDaysIso(s, 6) };
      }
      if (mode === "3days") {
        return { startIso: iso, endIso: addDaysIso(iso, 2) };
      }
      return { startIso: iso, endIso: iso };
    }, "getVisibleRange");
    const getOrCreateDaySession = /* @__PURE__ */ __name((iso, rec) => {
      if (!rec || typeof workspace.createDaySession !== "function") return null;
      const existing = sessionsByIso.get(iso);
      if (existing && existing.getState().record?.guid === rec.guid) {
        return existing;
      }
      const session = workspace.createDaySession(rec, iso);
      sessionsByIso.set(iso, session);
      return session;
    }, "getOrCreateDaySession");
    const getVisibleIsoList = /* @__PURE__ */ __name((iso = currentIso, mode = viewMode) => {
      if (mode === "day") return [iso];
      if (mode === "3days") return [0, 1, 2].map((i) => addDaysIso(iso, i));
      if (mode === "week") {
        const s = getWeekStartIso(iso);
        return [0, 1, 2, 3, 4, 5, 6].map((i) => addDaysIso(s, i));
      }
      const [y, m] = iso.split("-").map(Number);
      const first = new Date(y, (m || 1) - 1, 1, 12, 0, 0);
      const startCell = new Date(y, (m || 1) - 1, 1 - (first.getDay() + 6) % 7, 12, 0, 0);
      const list = [];
      for (let i = 0; i < 42; i++) {
        list.push(getLocalIsoDate(new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i, 12, 0, 0)));
      }
      return list;
    }, "getVisibleIsoList");
    const flushAll = /* @__PURE__ */ __name(async () => {
      const flushes = [];
      for (const session of sessionsByIso.values()) {
        flushes.push(session.flush().catch(() => {
        }));
      }
      if (activeSession?.flush) flushes.push(activeSession.flush().catch(() => {
      }));
      await Promise.all(flushes);
      workspace.flush?.();
    }, "flushAll");
    const load = /* @__PURE__ */ __name(async (iso = currentIso, nextMode = viewMode) => {
      const seq = ++loadSeq;
      const targetIso = iso || todayIso();
      viewMode = nextMode || viewMode;
      await flushAll();
      const rec = await workspace.getRecordByIso(targetIso);
      if (seq !== loadSeq) return false;
      currentIso = targetIso;
      activeRecord = rec;
      if (activeRecord) {
        activeSession = getOrCreateDaySession(currentIso, activeRecord);
        activeEntry = activeSession ? activeSession.getEntry() : workspace.readEntry(activeRecord);
      } else {
        activeSession = null;
        activeEntry = { v: 1, values: {}, activities: {}, memory: "", extraHabits: [] };
      }
      const { startIso, endIso } = getVisibleRange(currentIso, viewMode);
      const visibleIsos = getVisibleIsoList(currentIso, viewMode);
      const missingIsos = visibleIsos.filter((dIso) => dIso !== currentIso);
      const [tasks, events, resolvedMap] = await Promise.all([
        viewMode === "day" && plannerRepo ? plannerRepo.getTasksForDay(currentIso, activeRecord) : Promise.resolve([]),
        plannerRepo ? plannerRepo.getEventsForRange(startIso, endIso) : Promise.resolve([]),
        typeof workspace.getRecordsByIsos === "function" ? workspace.getRecordsByIsos(missingIsos) : Promise.all(missingIsos.map((dIso) => workspace.getRecordByIso(dIso))).then(
          (recs) => new Map(missingIsos.map((dIso, i) => [dIso, recs[i] || null]))
        )
      ]);
      if (seq !== loadSeq) return false;
      dayTaskMetas = tasks || [];
      daysByIso.clear();
      const dayRecordsByIso = /* @__PURE__ */ new Map();
      const visibleSet = new Set(visibleIsos);
      for (const isoKey of sessionsByIso.keys()) {
        if (!visibleSet.has(isoKey)) sessionsByIso.delete(isoKey);
      }
      for (const dIso of visibleIsos) {
        const dRec = dIso === currentIso ? activeRecord : resolvedMap.get(dIso) || null;
        if (dRec) dayRecordsByIso.set(dIso, dRec);
        const session = dRec ? getOrCreateDaySession(dIso, dRec) : null;
        const entry = session ? session.getEntry() : dRec ? workspace.readEntry(dRec) : { v: 1, values: {}, activities: {}, memory: "", extraHabits: [] };
        daysByIso.set(dIso, { iso: dIso, rec: dRec, session, entry });
      }
      const journalEvents = plannerRepo?.getJournalTimedEvents ? await plannerRepo.getJournalTimedEvents(dayRecordsByIso, startIso, endIso) : [];
      if (seq !== loadSeq) return false;
      cachedEvents = [...events || [], ...journalEvents || []];
      return true;
    }, "load");
    const getDayData = /* @__PURE__ */ __name((iso) => daysByIso.get(iso) || {
      iso,
      rec: null,
      session: null,
      entry: { v: 1, values: {}, activities: {}, memory: "", extraHabits: [] }
    }, "getDayData");
    const setHabitValue = /* @__PURE__ */ __name(async (iso, habitId, nextVal) => {
      const targetIso = iso || currentIso;
      const day = getDayData(targetIso);
      if (day.session) {
        day.session.setHabitValue(habitId, nextVal);
        day.entry = day.session.getEntry();
        if (targetIso === currentIso) activeEntry = day.entry;
        return;
      }
      day.entry.values[habitId] = nextVal;
      if (day.rec) await workspace.writeEntry(day.rec, day.entry);
    }, "setHabitValue");
    const setPeriodTags = /* @__PURE__ */ __name(async (iso, periodId, nextIds) => {
      const targetIso = iso || currentIso;
      const day = getDayData(targetIso);
      if (day.session) {
        day.session.setPeriodTags(periodId, nextIds);
        day.entry = day.session.getEntry();
        if (targetIso === currentIso) activeEntry = day.entry;
        return;
      }
      day.entry.activities[periodId] = nextIds;
      if (day.rec) await workspace.writeEntry(day.rec, day.entry);
    }, "setPeriodTags");
    return {
      getViewMode: /* @__PURE__ */ __name(() => viewMode, "getViewMode"),
      setViewMode: /* @__PURE__ */ __name((nextMode) => {
        viewMode = nextMode;
      }, "setViewMode"),
      getCurrentIso: /* @__PURE__ */ __name(() => currentIso, "getCurrentIso"),
      getActiveRecord: /* @__PURE__ */ __name(() => activeRecord, "getActiveRecord"),
      getActiveSession: /* @__PURE__ */ __name(() => activeSession, "getActiveSession"),
      getActiveEntry: /* @__PURE__ */ __name(() => activeEntry, "getActiveEntry"),
      getDayTasks: /* @__PURE__ */ __name(() => dayTaskMetas, "getDayTasks"),
      getEventsForDay: /* @__PURE__ */ __name((iso) => (cachedEvents || []).filter((ev) => ev.startIso <= iso && ev.endIso >= iso), "getEventsForDay"),
      getOffPeriodsForDay: /* @__PURE__ */ __name((iso) => (workspace.getCatalog()?.offPeriods || []).filter(
        (op) => op?.startDate && op?.endDate && iso >= op.startDate && iso <= op.endDate
      ), "getOffPeriodsForDay"),
      getDayData,
      getVisibleRange,
      getLoadSeq: /* @__PURE__ */ __name(() => loadSeq, "getLoadSeq"),
      load,
      setHabitValue,
      setPeriodTags,
      flushAll
    };
  }
  __name(createPlannerController, "createPlannerController");

  // plugins/habit-tracker/src/planner-panel.js
  var MINUS_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 6h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var PIN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4.5l-4 4l-4 1.5l-1.5 1.5l7 7l1.5 -1.5l1.5 -4l4 -4"/><path d="M9 15l-4.5 4.5"/><path d="M14.5 4l5.5 5.5"/></svg>';
  function mountPlannerPanel(panel, ctx) {
    const root = panel?.getElement?.();
    if (!root) return () => {
    };
    if (ctx.ui) ensureThymerUIStyles(ctx.ui);
    const { workspace, plannerRepo } = ctx;
    let destroyed = false;
    const isMobilePlanner = /* @__PURE__ */ __name(() => typeof window !== "undefined" && window.innerWidth <= 760, "isMobilePlanner");
    const getMinZoomIndex = /* @__PURE__ */ __name(() => isMobilePlanner() ? 2 : 0, "getMinZoomIndex");
    const ctrl = createPlannerController({
      workspace,
      plannerRepo,
      initialIso: ctx.initialIso
    });
    if (ctx.initialViewMode && !isMobilePlanner()) {
      ctrl.setViewMode(ctx.initialViewMode);
    }
    let didInitialScroll = false;
    let mobileLane = "schedule";
    let monthTab = ctx.initialMonthTab || "events";
    let monthEventQuery = "";
    let monthPinnedFilters = [];
    let cachedAllEvents = null;
    let loadingAllEvents = false;
    let cachedAllTasks = null;
    let cachedTasksMonthKey = "";
    let loadingAllTasks = false;
    const rafIds = /* @__PURE__ */ new Set();
    const timerIds = /* @__PURE__ */ new Set();
    const trackRaf = /* @__PURE__ */ __name((fn) => {
      if (destroyed) return 0;
      const id = requestAnimationFrame((ts) => {
        rafIds.delete(id);
        if (!destroyed) fn(ts);
      });
      rafIds.add(id);
      return id;
    }, "trackRaf");
    const trackTimer = /* @__PURE__ */ __name((fn, ms) => {
      if (destroyed) return null;
      const id = setTimeout(() => {
        timerIds.delete(id);
        if (!destroyed) fn();
      }, ms);
      timerIds.add(id);
      return id;
    }, "trackTimer");
    const clearTrackedTimer = /* @__PURE__ */ __name((id) => {
      if (!id) return;
      clearTimeout(id);
      timerIds.delete(id);
    }, "clearTrackedTimer");
    const ZOOM_KEY = "tht_planner_zoom_index";
    let zoomIndex = DEFAULT_ZOOM_INDEX;
    try {
      const rawZoom = Number(localStorage.getItem(ZOOM_KEY));
      if (Number.isInteger(rawZoom) && rawZoom >= 0 && rawZoom < PLANNER_ZOOM_LEVELS.length) {
        zoomIndex = rawZoom;
      }
    } catch {
    }
    const getEffectiveZoomIndex = /* @__PURE__ */ __name(() => Math.max(getMinZoomIndex(), Math.min(PLANNER_ZOOM_LEVELS.length - 1, zoomIndex)), "getEffectiveZoomIndex");
    const getZoomLevel = /* @__PURE__ */ __name(() => PLANNER_ZOOM_LEVELS[getEffectiveZoomIndex()] || PLANNER_ZOOM_LEVELS[DEFAULT_ZOOM_INDEX], "getZoomLevel");
    const getHourHeight = /* @__PURE__ */ __name(() => getZoomLevel().hourHeight, "getHourHeight");
    const setZoomIndex = /* @__PURE__ */ __name((nextIdx) => {
      const clamped = Math.max(getMinZoomIndex(), Math.min(PLANNER_ZOOM_LEVELS.length - 1, nextIdx));
      if (clamped === getEffectiveZoomIndex()) return;
      const prevHH = getHourHeight();
      const scrollRatio = prevHH > 0 ? container.scrollTop / prevHH : 6;
      zoomIndex = clamped;
      try {
        localStorage.setItem(ZOOM_KEY, String(zoomIndex));
      } catch {
      }
      render();
      trackRaf(() => {
        if (!destroyed) container.scrollTop = Math.max(0, Math.round(scrollRatio * getHourHeight()));
      });
    }, "setZoomIndex");
    const COLLAPSE_KEY = "tht_planner_collapsed_rail";
    let collapsedRail = /* @__PURE__ */ new Set();
    try {
      const raw = localStorage.getItem(COLLAPSE_KEY);
      if (raw) collapsedRail = new Set(JSON.parse(raw));
    } catch {
    }
    const toggleRailCollapse = /* @__PURE__ */ __name((key) => {
      if (collapsedRail.has(key)) collapsedRail.delete(key);
      else collapsedRail.add(key);
      try {
        localStorage.setItem(COLLAPSE_KEY, JSON.stringify([...collapsedRail]));
      } catch {
      }
    }, "toggleRailCollapse");
    const createRailSection = /* @__PURE__ */ __name((key, title, badgeText = "", extraEl = null) => {
      const sec = document.createElement("div");
      sec.className = "tht-sched-rail-sec";
      const head = document.createElement("div");
      head.className = "tht-sched-rail-head";
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "tht-sched-rail-toggle";
      const isCollapsed = collapsedRail.has(key);
      toggleBtn.setAttribute("aria-expanded", isCollapsed ? "false" : "true");
      toggleBtn.innerHTML = `<i class="ti ${isCollapsed ? "ti-chevron-right" : "ti-chevron-down"}" aria-hidden="true"></i><span>${escapeHtml(title)}</span>${badgeText !== "" ? `<span class="tht-sched-rail-count">${escapeHtml(String(badgeText))}</span>` : ""}`;
      const body = document.createElement("div");
      body.className = "tht-sched-rail-body";
      if (isCollapsed) body.style.display = "none";
      toggleBtn.addEventListener("click", () => {
        toggleRailCollapse(key);
        const nowCollapsed = collapsedRail.has(key);
        toggleBtn.setAttribute("aria-expanded", nowCollapsed ? "false" : "true");
        const ico = toggleBtn.querySelector("i");
        if (ico) ico.className = `ti ${nowCollapsed ? "ti-chevron-right" : "ti-chevron-down"}`;
        body.style.display = nowCollapsed ? "none" : "";
      });
      head.appendChild(toggleBtn);
      if (extraEl) head.appendChild(extraEl);
      sec.append(head, body);
      return { sec, body };
    }, "createRailSection");
    panel.setTitle?.("Habit Planner");
    root.innerHTML = "";
    const container = document.createElement("div");
    container.className = "tht-sched tui-scroll";
    root.appendChild(container);
    const switchDate = /* @__PURE__ */ __name(async (iso, nextMode = ctrl.getViewMode()) => {
      const ok = await ctrl.load(iso, nextMode);
      if (ok && !destroyed) render();
    }, "switchDate");
    const flushInputs = /* @__PURE__ */ __name(() => {
      const active = typeof document !== "undefined" ? document.activeElement : null;
      if (active && root.contains(active) && typeof active.blur === "function") {
        try {
          active.blur();
        } catch {
        }
      }
      ctrl.flushAll();
    }, "flushInputs");
    const createZoomControl = /* @__PURE__ */ __name((extraClass = "") => {
      const zoomCtrl = document.createElement("div");
      zoomCtrl.className = `tht-sched-zoom${extraClass ? ` ${extraClass}` : ""}`;
      zoomCtrl.dataset.tooltip = "Timeline zoom (2h to 15m)";
      const curZoomIdx = getEffectiveZoomIndex();
      const zOut = document.createElement("button");
      zOut.type = "button";
      zOut.className = "tht-sched-zoom-btn";
      zOut.dataset.tooltip = isMobilePlanner() ? "Zoom out (toward 30m)" : "Zoom out (toward 2h)";
      zOut.setAttribute("aria-label", "Zoom out");
      zOut.disabled = curZoomIdx <= getMinZoomIndex();
      zOut.innerHTML = MINUS_SVG;
      zOut.addEventListener("click", () => setZoomIndex(curZoomIdx - 1));
      const zLbl = document.createElement("span");
      zLbl.className = "tht-sched-zoom-lbl";
      zLbl.textContent = getZoomLevel().label;
      const zIn = document.createElement("button");
      zIn.type = "button";
      zIn.className = "tht-sched-zoom-btn";
      zIn.dataset.tooltip = "Zoom in (toward 15m)";
      zIn.setAttribute("aria-label", "Zoom in");
      zIn.disabled = curZoomIdx >= PLANNER_ZOOM_LEVELS.length - 1;
      zIn.innerHTML = PLUS_SVG;
      zIn.addEventListener("click", () => setZoomIndex(curZoomIdx + 1));
      zoomCtrl.append(zOut, zLbl, zIn);
      return zoomCtrl;
    }, "createZoomControl");
    const renderTopBar = /* @__PURE__ */ __name(() => {
      const currentIso = ctrl.getCurrentIso();
      const viewMode = ctrl.getViewMode();
      const dObj = fromIsoDate(currentIso);
      const isToday = currentIso === getLocalIsoDate();
      const yearStr = String(dObj.getFullYear());
      let mainTitle = "";
      if (viewMode === "day") {
        mainTitle = dObj.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "long" });
      } else if (viewMode === "3days") {
        const endObj = fromIsoDate(addDaysIso(currentIso, 2));
        const m1 = dObj.toLocaleDateString("en-US", { month: "short" });
        const m2 = endObj.toLocaleDateString("en-US", { month: "short" });
        mainTitle = m1 === m2 ? `${m1} ${dObj.getDate()} \u2013 ${endObj.getDate()},` : `${m1} ${dObj.getDate()} \u2013 ${m2} ${endObj.getDate()},`;
      } else if (viewMode === "month") {
        mainTitle = dObj.toLocaleDateString("en-US", { month: "long" });
      } else {
        mainTitle = `W${getIsoWeekNumber(dObj)}, ${dObj.toLocaleDateString("en-US", { month: "long" })}`;
      }
      const wrap = document.createElement("div");
      wrap.className = "tht-sched-topbar";
      const leftGroup = document.createElement("div");
      leftGroup.className = "tht-sched-top-left";
      const heading = document.createElement("div");
      heading.className = "tht-sched-heading";
      heading.innerHTML = `<span class="tht-sched-heading-main">${escapeHtml(mainTitle)}</span><span class="tht-sched-heading-year">${escapeHtml(yearStr)}</span>`;
      if (viewMode === "day" && ctrl.getActiveRecord?.()) {
        heading.appendChild(
          createOpenNoteButton({
            title: "Open day journal note",
            onOpen: /* @__PURE__ */ __name(() => ctx.onOpenRecord?.(ctrl.getActiveRecord()), "onOpen")
          })
        );
      }
      leftGroup.appendChild(heading);
      if (viewMode === "day" && !isToday) {
        leftGroup.appendChild(
          createButton({
            label: "Today",
            variant: "default",
            className: "tht-today-btn",
            title: "Jump to Today",
            onClick: /* @__PURE__ */ __name(() => switchDate(getLocalIsoDate()), "onClick")
          })
        );
      }
      if (viewMode !== "day") {
        const stepIso = /* @__PURE__ */ __name((delta) => viewMode === "month" ? shiftPeriodAnchor("month", currentIso, delta) : addDaysIso(currentIso, delta * (viewMode === "week" ? 7 : 3)), "stepIso");
        leftGroup.appendChild(
          createDateNavigator({
            value: currentIso,
            label: viewMode === "month" ? "This Month" : viewMode === "week" ? "This Week" : "Today",
            title: "Jump to Today",
            isCurrent: isToday,
            onPrev: /* @__PURE__ */ __name(() => switchDate(stepIso(-1)), "onPrev"),
            onToday: /* @__PURE__ */ __name(() => switchDate(getLocalIsoDate()), "onToday"),
            onNext: /* @__PURE__ */ __name(() => switchDate(stepIso(1)), "onNext"),
            onSelectDate: /* @__PURE__ */ __name((iso) => switchDate(iso), "onSelectDate")
          })
        );
      }
      const rightGroup = document.createElement("div");
      rightGroup.className = "tht-sched-top-right";
      const utilRight = document.createElement("div");
      utilRight.className = "tht-sched-util-right";
      utilRight.append(
        createButton({
          label: "Tracker",
          icon: "ti-checkbox",
          variant: "ghost",
          title: "Habit Tracker: Tracker",
          onClick: /* @__PURE__ */ __name(() => {
            flushInputs();
            ctx.onNavigate?.("tracker", ctrl.getCurrentIso());
          }, "onClick")
        }),
        createButton({
          label: "Reports",
          icon: "ti-chart-bar",
          variant: "ghost",
          title: "Habit Tracker: Reports",
          onClick: /* @__PURE__ */ __name(() => {
            flushInputs();
            ctx.onNavigate?.("reports");
          }, "onClick")
        }),
        createButton({
          label: "Settings",
          icon: "ti-settings",
          variant: "ghost",
          title: "Habit Tracker: Settings",
          onClick: /* @__PURE__ */ __name(() => {
            flushInputs();
            ctx.onNavigate?.("settings");
          }, "onClick")
        })
      );
      const seg = createSegmentedControl([
        { id: "day", label: "Day" },
        { id: "3days", label: "3 Days" },
        { id: "week", label: "Week" },
        { id: "month", label: "Month" }
      ], viewMode, "tht-sched-view-seg", (id) => {
        if (ctrl.getViewMode() === id) return;
        switchDate(ctrl.getCurrentIso(), id);
      });
      if (viewMode !== "month") {
        rightGroup.append(utilRight, createZoomControl("tht-sched-zoom-desktop"), seg);
      } else {
        rightGroup.append(utilRight, seg);
      }
      wrap.append(leftGroup, rightGroup);
      return wrap;
    }, "renderTopBar");
    const openTimeEditPopover = /* @__PURE__ */ __name((title, initialStart, initialEnd, anchorEl, onSave) => {
      closeActivePopover();
      const pop = document.createElement("div");
      pop.className = "tui-popover tht-sched-edit-pop";
      pop.setAttribute("role", "dialog");
      pop.setAttribute("aria-label", title);
      const head = document.createElement("div");
      head.className = "tht-options-label";
      head.textContent = title;
      const tr = createTimeRangeInput({ startTime: initialStart || "", endTime: initialEnd || "" });
      const acts = document.createElement("div");
      acts.className = "tui-row";
      acts.style.justifyContent = "flex-end";
      acts.style.marginTop = "4px";
      acts.appendChild(
        createButton({
          label: "Apply",
          icon: "ti-check",
          variant: "primary",
          onClick: /* @__PURE__ */ __name(async () => {
            const vals = tr.getValues();
            closeActivePopover();
            await onSave(vals.startTime, vals.endTime);
          }, "onClick")
        })
      );
      pop.append(head, tr.el, acts);
      mountPopover(pop, anchorEl, { minWidth: 240 });
    }, "openTimeEditPopover");
    const openEventEditPopover = /* @__PURE__ */ __name((ev, anchorEl) => {
      closeActivePopover();
      const pop = document.createElement("div");
      pop.className = "tui-popover tht-sched-edit-pop";
      pop.setAttribute("role", "dialog");
      pop.setAttribute("aria-label", `Edit ${ev.title}`);
      const titleIn = document.createElement("input");
      titleIn.type = "text";
      titleIn.className = "tui-input";
      titleIn.value = ev.title || "";
      titleIn.placeholder = "Event title\u2026";
      let draftStartIso = ev.startIso;
      let draftEndIso = ev.endIso || ev.startIso;
      let draftStartTime = ev.startTime || "";
      let draftEndTime = ev.endTime || "";
      let draftColor = ev.color || "blue";
      const startVal = ev.startTime ? `${ev.startIso}T${ev.startTime}:00` : ev.startIso;
      const endVal = ev.endIso && (ev.endIso !== ev.startIso || ev.endTime) ? ev.endTime ? `${ev.endIso}T${ev.endTime}:00` : ev.endIso : null;
      const dtPicker = createDateTimePicker({
        value: startVal,
        endValue: endVal,
        allowRange: true,
        allowTimeToggle: true,
        includeTime: Boolean(ev.startTime),
        title: "Event date & time",
        onChange: /* @__PURE__ */ __name((iso, range) => {
          const sDt = range?.start ? new Date(range.start) : new Date(iso);
          if (!Number.isNaN(sDt.getTime())) {
            draftStartIso = getLocalIsoDate(sDt);
            draftStartTime = range?.includeTime ? `${String(sDt.getHours()).padStart(2, "0")}:${String(sDt.getMinutes()).padStart(2, "0")}` : "";
          }
          if (range?.end) {
            const eDt = new Date(range.end);
            if (!Number.isNaN(eDt.getTime())) {
              draftEndIso = getLocalIsoDate(eDt);
              draftEndTime = range?.includeTime ? `${String(eDt.getHours()).padStart(2, "0")}:${String(eDt.getMinutes()).padStart(2, "0")}` : "";
            }
          } else {
            draftEndIso = draftStartIso;
            draftEndTime = "";
          }
        }, "onChange")
      });
      const colorRow = document.createElement("div");
      colorRow.className = "tui-row";
      colorRow.style.justifyContent = "space-between";
      const colorLbl = document.createElement("span");
      colorLbl.className = "tht-setting-row-label";
      colorLbl.textContent = "Color";
      const colorPicker = createColorPicker({
        value: draftColor,
        title: "Event color",
        onChange: /* @__PURE__ */ __name((nextColor) => {
          draftColor = nextColor;
        }, "onChange")
      });
      colorRow.append(colorLbl, colorPicker.el);
      const actions = document.createElement("div");
      actions.className = "tui-row";
      actions.style.justifyContent = "flex-end";
      actions.style.marginTop = "4px";
      actions.append(
        createButton({
          label: "Save",
          icon: "ti-check",
          variant: "primary",
          onClick: /* @__PURE__ */ __name(async () => {
            closeActivePopover();
            if (plannerRepo) {
              await plannerRepo.updateEvent(ev, {
                title: titleIn.value.trim() || ev.title,
                startIso: draftStartIso,
                endIso: draftEndIso,
                startTime: draftStartTime,
                endTime: draftEndTime,
                color: draftColor
              });
              await switchDate(ctrl.getCurrentIso());
            }
          }, "onClick")
        })
      );
      pop.append(titleIn, dtPicker.el, colorRow, actions);
      mountPopover(pop, anchorEl, { minWidth: 280 });
      trackRaf(() => {
        if (!destroyed) titleIn.focus();
      });
    }, "openEventEditPopover");
    const createOpenNoteButton = /* @__PURE__ */ __name(({ title = "Open page", onOpen }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tht-open-note-btn";
      btn.dataset.tooltip = title;
      btn.setAttribute("aria-label", title);
      btn.innerHTML = '<i class="ti ti-arrow-up-right" aria-hidden="true"></i>';
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
        onOpen(btn);
      });
      return btn;
    }, "createOpenNoteButton");
    const createOffPill = /* @__PURE__ */ __name((op) => {
      const pill = document.createElement("span");
      pill.className = "tht-sched-off-pill";
      pill.innerHTML = `<i class="ti ti-circle-minus" aria-hidden="true"></i><span>${escapeHtml(op.name)}</span>`;
      return pill;
    }, "createOffPill");
    const openEventOrRecord = /* @__PURE__ */ __name((ev, anchorEl) => {
      if (ev?.isJournalLine) {
        if (ev.record) ctx.onOpenRecord?.(ev.record);
        return;
      }
      if (plannerRepo) openEventEditPopover(ev, anchorEl);
      else ctx.onOpenRecord?.(ev.record);
    }, "openEventOrRecord");
    const renderEventCard = /* @__PURE__ */ __name((ev, { compact = false, timed = false, monthCompact = false } = {}) => {
      const card = document.createElement("div");
      card.setAttribute("role", "button");
      card.tabIndex = 0;
      card.className = `tht-sched-event${compact ? " is-compact" : ""}${timed ? " is-timed" : ""}${monthCompact ? " is-month-compact" : ""}${ev.isJournalLog ? " is-journal-log" : ""}`;
      card.dataset.color = ev.color || (ev.isJournalLog ? "purple" : "blue");
      const timeLabel = ev.startTime ? ev.endTime ? `${ev.startTime} \u2013 ${ev.endTime}` : ev.startTime : "All day";
      const tagPrefix = ev.isJournalLog && ev.journalTag ? `${ev.journalTag} \xB7 ` : "";
      card.dataset.tooltip = ev.isJournalLine ? `${tagPrefix}${ev.title} (${timeLabel})` : `${ev.title} (${timeLabel}) \u2014 Click to edit`;
      const iconCls = escapeHtml(ev.icon || (ev.isJournalLog ? "ti-notebook" : "ti-calendar-event"));
      const openLabel = ev.isJournalLine ? "Open journal page" : "Open event page";
      if (timed) {
        card.innerHTML = `
				<div class="tht-sched-block-head">
					<span class="tht-sched-event-title">
						<i class="ti ${iconCls}" aria-hidden="true"></i>
						<span>${escapeHtml(ev.title)}</span>
					</span>
					<span class="tht-sched-block-time">${escapeHtml(timeLabel)}</span>
				</div>
			`;
        if (ev.record) {
          card.querySelector(".tht-sched-block-head")?.appendChild(
            createOpenNoteButton({ title: openLabel, onOpen: /* @__PURE__ */ __name(() => ctx.onOpenRecord?.(ev.record), "onOpen") })
          );
        }
      } else {
        card.innerHTML = `
				<span class="tht-sched-event-title">
					<i class="ti ${iconCls}" aria-hidden="true"></i>
					<span>${escapeHtml(ev.title)}</span>
				</span>
			`;
        if (ev.record) {
          card.appendChild(
            createOpenNoteButton({ title: openLabel, onOpen: /* @__PURE__ */ __name(() => ctx.onOpenRecord?.(ev.record), "onOpen") })
          );
        }
      }
      card.addEventListener("click", (clickEv) => {
        if (clickEv.target.closest(".tht-open-note-btn")) return;
        clickEv.stopPropagation();
        openEventOrRecord(ev, card);
      });
      card.addEventListener("keydown", (keyEv) => {
        if (keyEv.target !== card) return;
        if (keyEv.key === "Enter" || keyEv.key === " ") {
          keyEv.preventDefault();
          openEventOrRecord(ev, card);
        }
      });
      return card;
    }, "renderEventCard");
    const renderTimedHabitRow = /* @__PURE__ */ __name((habit, dayCtx = null) => {
      const targetIso = dayCtx?.iso || ctrl.getCurrentIso();
      const targetEntry = dayCtx?.entry || ctrl.getActiveEntry();
      const wrap = document.createElement("div");
      wrap.className = "tht-sched-habit-card";
      wrap.dataset.color = habit.color || "blue";
      const val = targetEntry.values[habit.id];
      const isDone = isHabitCompleted(habit, val);
      if (isDone) wrap.classList.add("is-complete");
      const resolvedSched = resolveScheduleForDate(habit, targetIso);
      const timeRange = formatHabitTimeRange(resolvedSched);
      const head = document.createElement("div");
      head.className = "tht-sched-block-head";
      const pill = document.createElement("span");
      pill.className = "tht-habit-pill";
      pill.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(habit.icon)}</span><span class="tht-habit-name">${escapeHtml(habit.name)}</span>`;
      head.appendChild(pill);
      if (timeRange) {
        const timeBtn = document.createElement("button");
        timeBtn.type = "button";
        timeBtn.className = "tht-time-chip tht-sched-time-edit";
        timeBtn.dataset.tooltip = "Edit planned time";
        timeBtn.innerHTML = `<i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(timeRange)}</span>`;
        timeBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          openTimeEditPopover(`Time \u2014 ${habit.name}`, resolvedSched.startTime, resolvedSched.endTime, timeBtn, async (s, e) => {
            await workspace.updateHabitTime?.(habit.id, s, e);
            render();
          });
        });
        head.appendChild(timeBtn);
      }
      const ctrlEl = document.createElement("div");
      ctrlEl.className = "tht-sched-habit-ctrl";
      const commitHabitVal = /* @__PURE__ */ __name((nextVal) => ctrl.setHabitValue(targetIso, habit.id, nextVal), "commitHabitVal");
      if (habit.type === "checkbox") {
        const toggle = /* @__PURE__ */ __name(async () => {
          await commitHabitVal(targetEntry.values[habit.id] !== true);
          render();
        }, "toggle");
        const { el: box } = createCheckbox({
          checked: isDone,
          label: habit.name,
          className: "tht-card-action-btn",
          onChange: toggle
        });
        wrap.addEventListener("click", (ev) => {
          if (ev.target !== box && !box.contains(ev.target) && !ev.target.closest("button")) toggle();
        });
        ctrlEl.appendChild(box);
      } else if (habit.type === "number") {
        const cur = typeof val === "number" ? val : 0;
        const target = typeof habit.target === "number" && habit.target > 0 ? habit.target : 0;
        const lbl = document.createElement("span");
        lbl.className = "tht-sched-num-lbl";
        lbl.textContent = target > 0 ? `${cur} / ${target}${habit.unit ? ` ${habit.unit}` : ""}` : String(cur);
        const plus = document.createElement("button");
        plus.type = "button";
        plus.className = "tht-card-action-btn";
        plus.innerHTML = '<i class="ti ti-plus" aria-hidden="true"></i>';
        plus.addEventListener("click", async () => {
          await commitHabitVal(cur + 1);
          render();
        });
        ctrlEl.append(lbl, plus);
      } else if (habit.type === "select" || habit.type === "multiselect") {
        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "tht-select-trigger tht-sched-act-trigger";
        renderSelectTriggerContent(trigger, habit, val);
        trigger.addEventListener("click", (ev) => {
          ev.stopPropagation();
          openSelectDropdown({
            triggerEl: trigger,
            habit,
            getOptions: /* @__PURE__ */ __name(() => workspace.getCatalog()?.habits?.find((h) => h.id === habit.id)?.options || habit.options || [], "getOptions"),
            getValue: /* @__PURE__ */ __name(() => targetEntry.values[habit.id], "getValue"),
            onChangeValue: /* @__PURE__ */ __name(async (nextVal) => {
              await commitHabitVal(nextVal);
              render();
            }, "onChangeValue"),
            onAddOption: /* @__PURE__ */ __name((id, label) => workspace.addOption(id, label), "onAddOption"),
            onClose: /* @__PURE__ */ __name(() => workspace.flush(), "onClose")
          });
        });
        ctrlEl.appendChild(trigger);
      } else if (habit.type === "quit") {
        const lbl = document.createElement("span");
        lbl.className = "tht-sched-num-lbl";
        const startIso = normalizeQuitStartDate(habit.quitStartedAt);
        const todayIso = getLocalIsoDate();
        if (targetIso > todayIso) lbl.textContent = "Future";
        else if (targetIso < startIso) lbl.textContent = "Not started";
        else if (val === "slipped" || val?.slipped === true) lbl.textContent = "Reset";
        else {
          const diffDays = Math.max(1, Math.floor((fromIsoDate(targetIso) - fromIsoDate(startIso)) / 864e5) + 1);
          lbl.textContent = formatQuitDaysSummary(diffDays, habit.target || 0).label;
        }
        ctrlEl.appendChild(lbl);
      } else {
        const inp = document.createElement("input");
        inp.type = "text";
        inp.className = "tht-text-input";
        inp.placeholder = "Note\u2026";
        inp.value = typeof val === "string" ? val : "";
        inp.addEventListener("blur", () => {
          if (inp.value !== (targetEntry.values[habit.id] || "")) commitHabitVal(inp.value);
        });
        ctrlEl.appendChild(inp);
      }
      wrap.append(head, ctrlEl);
      return wrap;
    }, "renderTimedHabitRow");
    const renderHourGutter = /* @__PURE__ */ __name(() => {
      const hh = getHourHeight();
      const stepMin = getZoomLevel().slotMin;
      const totalMin = (GRID_END_HOUR - GRID_START_HOUR + 1) * 60;
      const gutter = document.createElement("div");
      gutter.className = "tht-sched-hours";
      gutter.style.height = `${(GRID_END_HOUR - GRID_START_HOUR + 1) * hh}px`;
      for (let m = GRID_START_HOUR * 60; m < GRID_START_HOUR * 60 + totalMin; m += stepMin) {
        const h = Math.floor(m / 60);
        const min = m % 60;
        const lbl = document.createElement("div");
        lbl.className = `tht-sched-hour-lbl${min !== 0 ? " is-sub" : ""}`;
        lbl.style.position = "absolute";
        lbl.style.top = `${Math.round((m - GRID_START_HOUR * 60) / 60 * hh)}px`;
        lbl.style.right = "0";
        lbl.textContent = `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
        gutter.appendChild(lbl);
      }
      return gutter;
    }, "renderHourGutter");
    const createHourColumn = /* @__PURE__ */ __name((className) => {
      const hh = getHourHeight();
      const stepMin = Math.min(60, getZoomLevel().slotMin);
      const totalMin = (GRID_END_HOUR - GRID_START_HOUR + 1) * 60;
      const col = document.createElement("div");
      col.className = className;
      col.style.height = `${(GRID_END_HOUR - GRID_START_HOUR + 1) * hh}px`;
      for (let m = GRID_START_HOUR * 60; m < GRID_START_HOUR * 60 + totalMin; m += stepMin) {
        const line = document.createElement("div");
        line.className = `tht-sched-hour-line${m % 60 !== 0 ? " is-sub" : ""}`;
        line.style.top = `${Math.round((m - GRID_START_HOUR * 60) / 60 * hh)}px`;
        col.appendChild(line);
      }
      return col;
    }, "createHourColumn");
    const appendNowLine = /* @__PURE__ */ __name((colEl) => {
      const now = /* @__PURE__ */ new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      if (nowMin < GRID_START_HOUR * 60 || nowMin > (GRID_END_HOUR + 1) * 60) return;
      const line = document.createElement("div");
      line.className = "tht-sched-now-line";
      line.style.top = `${Math.round((nowMin - GRID_START_HOUR * 60) / 60 * getHourHeight())}px`;
      colEl.appendChild(line);
    }, "appendNowLine");
    const layoutTimedBlocks = /* @__PURE__ */ __name((colEl, items, padPx = 4) => {
      const minCardPx = isMobilePlanner() ? 68 : MIN_CARD_HEIGHT_PX;
      const minVisualDur = getMinVisualDurationMin(getHourHeight(), minCardPx);
      for (const item of computeOverlapColumns(items, minVisualDur)) {
        const leftPct = item.col / item.totalCols * 100;
        const widthPct = 1 / item.totalCols * 100;
        item.el.style.left = `calc(${leftPct}% + ${padPx}px)`;
        item.el.style.width = `calc(${widthPct}% - ${padPx * 2}px)`;
        item.el.style.right = "auto";
        colEl.appendChild(item.el);
      }
    }, "layoutTimedBlocks");
    const SINGLE_LINE_CENTER_MAX_PX = 46;
    const computeBlockRect = /* @__PURE__ */ __name((slot, hh, minDur = 30) => {
      const durMin = Math.max(minDur, slot.endMin - slot.startMin);
      const topPx = snapTopPx((slot.startMin - GRID_START_HOUR * 60) / 60 * hh) + 1;
      const heightPx = Math.max(MIN_CARD_HEIGHT_PX, snapSlotPx(durMin / 60 * hh) - 2);
      return { topPx, heightPx };
    }, "computeBlockRect");
    const createSegmentedControl = /* @__PURE__ */ __name((items, activeId, extraClass, onSelect) => {
      const seg = document.createElement("div");
      seg.className = `tht-rep-segmented${extraClass ? ` ${extraClass}` : ""}`;
      for (const item of items) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `tht-rep-seg-btn${activeId === item.id ? " is-active" : ""}`;
        btn.setAttribute("aria-pressed", String(activeId === item.id));
        btn.textContent = item.label;
        btn.addEventListener("click", () => onSelect(item.id, btn, seg));
        seg.appendChild(btn);
      }
      return seg;
    }, "createSegmentedControl");
    const createPeriodBlock = /* @__PURE__ */ __name(({ period, idx, iso, hh, entry, allTags, compact = false }) => {
      const slot = parsePeriodSlot(period, idx, iso);
      const { topPx, heightPx } = computeBlockRect(slot, hh, 30);
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "tht-select-trigger tht-sched-act-trigger";
      renderSelectTriggerContent(trigger, { type: "multiselect", options: allTags }, entry.activities?.[period.id] || []);
      trigger.addEventListener("click", (ev) => {
        ev.stopPropagation();
        openSelectDropdown({
          triggerEl: trigger,
          habit: { id: period.id, type: "multiselect", options: allTags.filter((t) => t.active !== false) },
          getOptions: /* @__PURE__ */ __name(() => (workspace.getCatalog()?.activities?.tags || []).filter((t) => t.active !== false), "getOptions"),
          getValue: /* @__PURE__ */ __name(() => entry.activities?.[period.id] || [], "getValue"),
          onChangeValue: /* @__PURE__ */ __name(async (nextIds) => {
            await ctrl.setPeriodTags(iso, period.id, nextIds);
            render();
          }, "onChangeValue"),
          onAddOption: /* @__PURE__ */ __name(async (_id, labelText) => workspace.addActivityTag(labelText), "onAddOption"),
          onClose: /* @__PURE__ */ __name(() => workspace.flush(), "onClose")
        });
      });
      const block = createPlannerBlockCard({
        color: period.color || "blue",
        topPx,
        heightPx,
        className: compact ? "is-compact" : "",
        titleHtml: `<span class="tht-period-icon" data-color="${escapeHtml(period.color || "blue")}">${renderIconHtml(period.icon)}</span><span>${escapeHtml(period.name)}</span>`,
        timeLabel: slot.label,
        bodyEl: trigger
      });
      block.dataset.filled = entry.activities?.[period.id]?.length > 0 ? "1" : "0";
      return { startMin: slot.startMin, endMin: slot.endMin, el: block };
    }, "createPeriodBlock");
    const createPlannerBlockCard = /* @__PURE__ */ __name(({
      color = "blue",
      topPx,
      heightPx,
      className = "",
      titleHtml,
      timeLabel = "",
      onTimeClick = null,
      onOpenNote = null,
      openNoteTitle = "Open page",
      onClick = null,
      bodyEl = null
    }) => {
      const isSingleLine = heightPx <= SINGLE_LINE_CENTER_MAX_PX;
      const block = document.createElement("div");
      block.className = `tht-sched-block${isSingleLine ? " is-short-period" : ""}${className ? ` ${className}` : ""}`;
      block.dataset.color = color;
      block.style.top = `${topPx}px`;
      block.style.height = `${heightPx}px`;
      const bHead = document.createElement("div");
      bHead.className = "tht-sched-block-head";
      bHead.innerHTML = `<span class="tht-sched-block-title">${titleHtml}</span>`;
      if (typeof onOpenNote === "function") {
        bHead.appendChild(createOpenNoteButton({ title: openNoteTitle, onOpen: onOpenNote }));
      }
      if (timeLabel) {
        const timeEl = document.createElement(onTimeClick ? "button" : "span");
        if (onTimeClick) {
          timeEl.type = "button";
          timeEl.className = "tht-time-chip tht-sched-time-edit";
          timeEl.dataset.tooltip = "Edit planned time";
          timeEl.addEventListener("click", (ev) => {
            ev.stopPropagation();
            onTimeClick(timeEl);
          });
        } else {
          timeEl.className = "tht-time-chip";
        }
        timeEl.innerHTML = `<i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(timeLabel)}</span>`;
        bHead.appendChild(timeEl);
      }
      block.appendChild(bHead);
      if (bodyEl) block.appendChild(bodyEl);
      if (typeof onClick === "function") {
        block.style.cursor = "pointer";
        block.addEventListener("click", (ev) => {
          if (ev.target.closest("button, input, a")) return;
          onClick(block);
        });
      }
      return block;
    }, "createPlannerBlockCard");
    const renderAnytimeHabitsList = /* @__PURE__ */ __name(({ habits, dayIso, entry, session, streaks = {} }) => {
      const habList = document.createElement("div");
      habList.className = "tht-sched-anytime-list";
      for (const h of habits) {
        const rowEl = buildHabitRow({
          habit: h,
          values: entry.values,
          dayIso,
          getOptions: /* @__PURE__ */ __name(() => workspace.getCatalog()?.habits?.find((item) => item.id === h.id)?.options || h.options || [], "getOptions"),
          streakCount: streaks[h.id] || 0,
          isExtra: Array.isArray(entry.extraHabits) && entry.extraHabits.includes(h.id),
          emitChange: /* @__PURE__ */ __name((habitId, nextVal) => ctrl.setHabitValue(dayIso, habitId, nextVal), "emitChange"),
          schedulePending: session?.schedulePending,
          flushPendingKey: session?.flushPending,
          onAddOption: /* @__PURE__ */ __name((id, label) => workspace.addOption(id, label), "onAddOption")
        });
        rowEl.dataset.filled = hasRecordedValue(h, entry.values?.[h.id]) ? "1" : "0";
        if (h.type === "quit") {
          const numEl = rowEl.querySelector(".tht-card-num");
          if (numEl && numEl.textContent === "Reset today") numEl.textContent = "0d";
        }
        habList.appendChild(rowEl);
      }
      return habList;
    }, "renderAnytimeHabitsList");
    const createTimedEventBlock = /* @__PURE__ */ __name((ev, hh, { compact = false } = {}) => {
      const slot = parsePeriodSlot({ startTime: ev.startTime, endTime: ev.endTime }, 0);
      const { topPx, heightPx } = computeBlockRect(slot, hh, 30);
      const timeLabel = ev.endTime ? `${ev.startTime}\u2013${ev.endTime}` : ev.startTime;
      const iconCls = escapeHtml(ev.icon || (ev.isJournalLog ? "ti-notebook" : "ti-calendar-event"));
      const cls = [compact ? "is-compact" : "", ev.isJournalLog ? "is-journal-log" : ""].filter(Boolean).join(" ");
      const evCard = createPlannerBlockCard({
        color: ev.color || (ev.isJournalLog ? "purple" : "blue"),
        topPx,
        heightPx,
        className: cls,
        titleHtml: `<i class="ti ${iconCls}" aria-hidden="true"></i><span>${escapeHtml(ev.title)}</span>`,
        timeLabel,
        onOpenNote: ev.record ? () => ctx.onOpenRecord?.(ev.record) : null,
        openNoteTitle: ev.isJournalLine ? "Open journal page" : "Open event page",
        onClick: /* @__PURE__ */ __name((anchor) => openEventOrRecord(ev, anchor), "onClick")
      });
      if (ev.isJournalLog) {
        const tagPrefix = ev.journalTag ? `${ev.journalTag} \xB7 ` : "";
        evCard.dataset.tooltip = `${tagPrefix}${ev.title} (${timeLabel})`;
      }
      return { startMin: slot.startMin, endMin: slot.endMin, el: evCard };
    }, "createTimedEventBlock");
    const createTimedHabitBlock = /* @__PURE__ */ __name((habit, idx, dayCtx, hh, { compact = false } = {}) => {
      const targetIso = dayCtx?.iso || ctrl.getCurrentIso();
      const targetEntry = dayCtx?.entry || ctrl.getActiveEntry();
      const slot = parsePeriodSlot(habit, idx, targetIso);
      const { topPx, heightPx } = computeBlockRect(slot, hh, 15);
      const isSingleLine = heightPx <= SINGLE_LINE_CENTER_MAX_PX;
      const block = document.createElement("div");
      block.className = `tht-sched-block${compact ? " is-compact" : ""} is-habit-slot${isSingleLine ? " is-short-period" : ""}`;
      block.dataset.color = habit.color || "blue";
      block.dataset.filled = hasRecordedValue(habit, targetEntry.values?.[habit.id]) ? "1" : "0";
      block.style.top = `${topPx}px`;
      block.style.height = `${heightPx}px`;
      block.appendChild(renderTimedHabitRow(habit, dayCtx));
      return { startMin: slot.startMin, endMin: slot.endMin, el: block };
    }, "createTimedHabitBlock");
    const renderDayView = /* @__PURE__ */ __name(() => {
      const catalog = workspace.getCatalog();
      const streaks = workspace.getStreaks() || {};
      const currentIso = ctrl.getCurrentIso();
      const activeEntry = ctrl.getActiveEntry();
      const activeSession = ctrl.getActiveSession();
      const dayTaskMetas = ctrl.getDayTasks();
      const shell = document.createElement("div");
      shell.className = "tht-sched-day-shell";
      const rail = document.createElement("div");
      rail.className = "tht-sched-day-rail";
      rail.appendChild(
        createInlineCalendar({
          value: currentIso,
          onSelectDate: /* @__PURE__ */ __name((iso) => switchDate(iso), "onSelectDate"),
          onToday: /* @__PURE__ */ __name(() => switchDate(getLocalIsoDate()), "onToday")
        }).el
      );
      const dayOffs = ctrl.getOffPeriodsForDay(currentIso);
      if (dayOffs.length > 0) {
        const offWrap = document.createElement("div");
        offWrap.className = "tht-sched-off-list";
        for (const op of dayOffs) {
          offWrap.appendChild(createOffPill(op));
        }
        rail.appendChild(offWrap);
      }
      const scheduledHabits = (catalog.habits || []).filter((h) => (isHabitActiveOnDate(h, currentIso) || hasRecordedValue(h, activeEntry.values?.[h.id])) && isHabitScheduledForDate(h, currentIso, catalog, activeEntry)).sort((a, b) => a.order - b.order);
      const anytimeHabits = scheduledHabits.filter((h) => !formatHabitTimeRange(resolveScheduleForDate(h, currentIso)));
      const timedHabits = scheduledHabits.filter((h) => Boolean(formatHabitTimeRange(resolveScheduleForDate(h, currentIso))));
      const unscheduled = getUnscheduledActiveHabitsForDay(catalog, activeEntry.values, currentIso, activeEntry.extraHabits);
      if (anytimeHabits.length > 0 || unscheduled.length > 0) {
        let extraTriggerBtn = null;
        if (unscheduled.length > 0) {
          extraTriggerBtn = document.createElement("button");
          extraTriggerBtn.type = "button";
          extraTriggerBtn.className = "tht-extra-btn";
          extraTriggerBtn.innerHTML = `<i class="ti ti-plus" aria-hidden="true"></i><span>Extra</span>`;
          extraTriggerBtn.title = "Add unscheduled habit for today";
          extraTriggerBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            const pop = document.createElement("div");
            pop.className = "tui-popover tht-sched-edit-pop";
            const chips = document.createElement("div");
            chips.className = "tht-off-habits-wrap";
            for (const h of unscheduled) {
              const btn = document.createElement("button");
              btn.type = "button";
              btn.className = "tht-off-habit-chip";
              btn.dataset.color = h.color || "blue";
              btn.innerHTML = `<span class="tht-habit-icon">${renderIconHtml(h.icon)}</span><span>${escapeHtml(h.name)}</span>`;
              btn.addEventListener("click", () => {
                if (activeSession) activeSession.addExtraHabit(h.id);
                else if (!activeEntry.extraHabits.includes(h.id)) activeEntry.extraHabits = [...activeEntry.extraHabits, h.id];
                closeActivePopover();
                render();
              });
              chips.appendChild(btn);
            }
            pop.appendChild(chips);
            mountPopover(pop, extraTriggerBtn, { minWidth: 220 });
          });
        }
        const { sec: habSec, body: habBody } = createRailSection("anytime", "Anytime Habits", anytimeHabits.length, extraTriggerBtn);
        if (anytimeHabits.length > 0) {
          habBody.appendChild(
            renderAnytimeHabitsList({
              habits: anytimeHabits,
              dayIso: currentIso,
              entry: activeEntry,
              session: activeSession,
              streaks
            })
          );
        } else {
          habBody.appendChild(createEmptyHint("No anytime habits scheduled today."));
        }
        rail.appendChild(habSec);
      }
      const main = document.createElement("div");
      main.className = "tht-sched-day-main";
      const periods = (catalog.activities?.periods || []).filter((p) => (isPeriodActiveOnDate(p, currentIso) || activeEntry.activities?.[p.id]?.length > 0) && isPeriodScheduledForDate(p, currentIso, catalog)).sort((a, b) => a.order - b.order);
      const allTags = catalog.activities?.tags || [];
      const dayEvents = ctrl.getEventsForDay(currentIso);
      const allDayEvents = dayEvents.filter((ev) => !ev.startTime);
      const timedEvents = dayEvents.filter((ev) => Boolean(ev.startTime));
      if (allDayEvents.length > 0) {
        const anyBar = document.createElement("div");
        anyBar.className = "tht-sched-allday";
        anyBar.innerHTML = `<span class="tht-sched-allday-lbl">All day</span>`;
        const anyItems = document.createElement("div");
        anyItems.className = "tht-sched-allday-items";
        for (const ev of allDayEvents) anyItems.appendChild(renderEventCard(ev, { compact: true }));
        anyBar.appendChild(anyItems);
        main.appendChild(anyBar);
      }
      const hasPeriods = periods.length > 0;
      const grid = document.createElement("div");
      grid.className = `tht-sched-day-grid${hasPeriods ? " has-periods" : ""}`;
      grid.dataset.mobileLane = hasPeriods ? mobileLane : "schedule";
      if (hasPeriods) {
        const laneHeads = document.createElement("div");
        laneHeads.className = "tht-sched-lane-heads";
        laneHeads.innerHTML = `<span></span><span>Schedule</span><span>Activities</span>`;
        main.appendChild(laneHeads);
      }
      const mobileBar = document.createElement("div");
      mobileBar.className = "tht-sched-mobile-bar";
      if (hasPeriods) {
        const mobileTabs = createSegmentedControl([
          { id: "schedule", label: "Schedule" },
          { id: "activities", label: "Activities" }
        ], mobileLane, "tht-sched-mobile-tabs", (id, btn, segEl) => {
          if (mobileLane === id) return;
          mobileLane = id;
          grid.dataset.mobileLane = mobileLane;
          for (const child of segEl.children) {
            const active = child === btn;
            child.classList.toggle("is-active", active);
            child.setAttribute("aria-pressed", String(active));
          }
          trackRaf(syncCrampedPlannerCards);
        });
        mobileBar.appendChild(mobileTabs);
      } else {
        const lbl = document.createElement("span");
        lbl.className = "tht-sched-mobile-lbl";
        lbl.textContent = "Schedule";
        mobileBar.appendChild(lbl);
      }
      mobileBar.appendChild(createZoomControl());
      main.appendChild(mobileBar);
      grid.appendChild(renderHourGutter());
      const dayCol = createHourColumn("tht-sched-day-col");
      if (currentIso === getLocalIsoDate()) appendNowLine(dayCol);
      if (catalog.activities?.showMemory !== false) {
        const { sec: memSec, body: memBody } = createRailSection("memory", "Memory");
        const ta = document.createElement("textarea");
        ta.className = "tht-text-input tht-memory-textarea";
        ta.rows = 1;
        ta.placeholder = "Highlight of the day\u2026";
        ta.value = activeEntry.memory || "";
        const autoGrow = /* @__PURE__ */ __name(() => {
          ta.style.height = "auto";
          if (ta.scrollHeight > 0) ta.style.height = `${ta.scrollHeight}px`;
        }, "autoGrow");
        let memTimer = null;
        const flushMem = /* @__PURE__ */ __name(() => {
          if (memTimer) {
            clearTrackedTimer(memTimer);
            memTimer = null;
          }
          if (ta.value !== (activeEntry.memory || "")) {
            if (activeSession) activeSession.setMemory(ta.value);
            else activeEntry.memory = ta.value;
          }
        }, "flushMem");
        ta.addEventListener("input", () => {
          autoGrow();
          if (memTimer) clearTrackedTimer(memTimer);
          memTimer = trackTimer(flushMem, 250);
        });
        ta.addEventListener("blur", flushMem);
        memBody.appendChild(ta);
        trackRaf(autoGrow);
        rail.appendChild(memSec);
      }
      const hh = getHourHeight();
      const dayTimedItems = [];
      for (const pt of dayTaskMetas.filter((t) => Boolean(t.startTime))) {
        const slot = parsePeriodSlot({ startTime: pt.startTime, endTime: pt.endTime }, 0);
        const { topPx, heightPx } = computeBlockRect(slot, hh, 30);
        const tBlock = createPlannerBlockCard({
          color: pt.isDone ? "green" : "purple",
          topPx,
          heightPx,
          className: `tht-sched-task-slot${pt.isDone ? " is-done" : ""}`,
          titleHtml: `<i class="ti ${pt.isDone ? "ti-check" : "ti-checkbox"}" aria-hidden="true"></i><span>${escapeHtml(pt.label)}</span>`,
          timeLabel: slot.label,
          onClick: /* @__PURE__ */ __name((anchor) => {
            openTimeEditPopover("Task time", pt.startTime, pt.endTime, anchor, async (s, e) => {
              await plannerRepo?.updateTaskTime(pt, s, e, currentIso);
              await switchDate(currentIso);
            });
          }, "onClick")
        });
        dayTimedItems.push({ startMin: slot.startMin, endMin: slot.endMin, el: tBlock });
      }
      for (const ev of timedEvents) {
        dayTimedItems.push(createTimedEventBlock(ev, hh, { compact: false }));
      }
      timedHabits.forEach((h, idx) => {
        dayTimedItems.push(createTimedHabitBlock(h, idx, null, hh, { compact: false }));
      });
      layoutTimedBlocks(dayCol, dayTimedItems, 5);
      grid.appendChild(dayCol);
      if (hasPeriods) {
        const periodsCol = createHourColumn("tht-sched-day-col tht-sched-periods-col");
        if (currentIso === getLocalIsoDate()) appendNowLine(periodsCol);
        const periodTimedItems = periods.map(
          (period, idx) => createPeriodBlock({ period, idx, iso: currentIso, hh, entry: activeEntry, allTags })
        );
        layoutTimedBlocks(periodsCol, periodTimedItems, 5);
        grid.appendChild(periodsCol);
      }
      main.appendChild(grid);
      shell.append(rail, main);
      return shell;
    }, "renderDayView");
    const renderMultiDayView = /* @__PURE__ */ __name(() => {
      const catalog = workspace.getCatalog();
      const currentIso = ctrl.getCurrentIso();
      const viewMode = ctrl.getViewMode();
      const numDays = viewMode === "3days" ? 3 : 7;
      const startIso = viewMode === "3days" ? currentIso : getWeekStartIso(currentIso);
      const todayIso = getLocalIsoDate();
      const board = document.createElement("div");
      board.className = "tht-sched-week-board";
      board.style.setProperty("--tht-wk-cols", String(numDays));
      const days = [];
      for (let i = 0; i < numDays; i++) {
        days.push(ctrl.getDayData(addDaysIso(startIso, i)));
      }
      const activePeriods = (catalog.activities?.periods || []).filter((p) => p.active).sort((a, b) => a.order - b.order);
      const allTags = catalog.activities?.tags || [];
      const hasPeriods = activePeriods.length > 0;
      const lane = hasPeriods ? mobileLane : "schedule";
      if (hasPeriods) {
        const tabsWrap = document.createElement("div");
        tabsWrap.className = "tht-sched-multiday-bar";
        tabsWrap.appendChild(createSegmentedControl([
          { id: "schedule", label: "Schedule" },
          { id: "activities", label: "Activities" }
        ], lane, "tht-sched-multiday-tabs", (id) => {
          if (mobileLane === id) return;
          mobileLane = id;
          render();
        }));
        board.appendChild(tabsWrap);
      }
      const headRow = document.createElement("div");
      headRow.className = "tht-sched-week-head";
      const corner = document.createElement("div");
      corner.className = "tht-sched-week-corner";
      headRow.appendChild(corner);
      for (const day of days) {
        const dObj = fromIsoDate(day.iso);
        const dowLbl = dObj.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
        const prog = computeDayProgress(catalog, day.entry.values, day.iso, day.entry.extraHabits, day.entry.skippedHabits);
        const progHtml = prog.total > 0 ? `<span class="tht-sched-week-prog${prog.done === prog.total ? " is-complete" : ""}">${prog.done}/${prog.total}</span>` : "";
        const dayHead = document.createElement("div");
        dayHead.className = `tht-sched-week-dayhead${day.iso === todayIso ? " is-today" : ""}`;
        dayHead.innerHTML = `<span class="tht-sched-week-daynum">${dObj.getDate()}</span><span>${escapeHtml(dowLbl)}</span>${progHtml}`;
        dayHead.appendChild(
          createOpenNoteButton({
            title: `Open ${day.iso} in Day view`,
            onOpen: /* @__PURE__ */ __name(() => switchDate(day.iso, "day"), "onOpen")
          })
        );
        headRow.appendChild(dayHead);
      }
      board.appendChild(headRow);
      const anytimeCols = days.map((day) => ({
        habits: (catalog.habits || []).filter((h) => (isHabitActiveOnDate(h, day.iso) || hasRecordedValue(h, day.entry.values?.[h.id])) && isHabitScheduledForDate(h, day.iso, catalog, day.entry) && !formatHabitTimeRange(resolveScheduleForDate(h, day.iso))).sort((a, b) => a.order - b.order),
        events: ctrl.getEventsForDay(day.iso).filter((ev) => !ev.startTime),
        offs: ctrl.getOffPeriodsForDay(day.iso)
      }));
      const hasAllDayStrip = anytimeCols.some((c) => c.events.length > 0 || c.offs.length > 0);
      const hasHabitsStrip = lane === "schedule" && anytimeCols.some((c) => c.habits.length > 0);
      if (hasAllDayStrip) {
        const allDayRow = document.createElement("div");
        allDayRow.className = `tht-sched-week-anyrow tht-sched-week-allday${!hasHabitsStrip ? " is-last-strip" : ""}`;
        const allDayCorner = document.createElement("div");
        allDayCorner.className = "tht-sched-week-corner";
        allDayCorner.textContent = "All day";
        allDayRow.appendChild(allDayCorner);
        days.forEach((_day, di) => {
          const cell = document.createElement("div");
          cell.className = "tht-sched-week-anycell";
          for (const op of anytimeCols[di].offs) {
            cell.appendChild(createOffPill(op));
          }
          for (const ev of anytimeCols[di].events) {
            cell.appendChild(renderEventCard(ev, { compact: true }));
          }
          allDayRow.appendChild(cell);
        });
        board.appendChild(allDayRow);
      }
      if (hasHabitsStrip) {
        const habitsRow = document.createElement("div");
        habitsRow.className = "tht-sched-week-anyrow tht-sched-week-habits is-last-strip";
        const habCorner = document.createElement("div");
        habCorner.className = "tht-sched-week-corner";
        habCorner.textContent = "Habits";
        habitsRow.appendChild(habCorner);
        days.forEach((day, di) => {
          const cell = document.createElement("div");
          cell.className = "tht-sched-week-anycell";
          if (anytimeCols[di].habits.length > 0) {
            cell.appendChild(
              renderAnytimeHabitsList({
                habits: anytimeCols[di].habits,
                dayIso: day.iso,
                entry: day.entry,
                session: day.session,
                streaks: day.session?.getStreaks?.() || {}
              })
            );
          }
          habitsRow.appendChild(cell);
        });
        board.appendChild(habitsRow);
      }
      const gridBody = document.createElement("div");
      gridBody.className = "tht-sched-week-body";
      gridBody.appendChild(renderHourGutter());
      for (const day of days) {
        const col = createHourColumn(`tht-sched-week-col${day.iso === todayIso ? " is-today" : ""}`);
        if (day.iso === todayIso) appendNowLine(col);
        const hh = getHourHeight();
        const colTimedItems = [];
        if (lane === "schedule") {
          for (const ev of ctrl.getEventsForDay(day.iso).filter((e) => Boolean(e.startTime))) {
            colTimedItems.push(createTimedEventBlock(ev, hh, { compact: true }));
          }
          const dayTimedHabits = (catalog.habits || []).filter((h) => (isHabitActiveOnDate(h, day.iso) || hasRecordedValue(h, day.entry.values?.[h.id])) && isHabitScheduledForDate(h, day.iso, catalog, day.entry) && Boolean(formatHabitTimeRange(resolveScheduleForDate(h, day.iso)))).sort((a, b) => a.order - b.order);
          dayTimedHabits.forEach((h, idx) => {
            colTimedItems.push(createTimedHabitBlock(h, idx, day, hh, { compact: true }));
          });
        }
        if (lane === "activities") {
          activePeriods.forEach((p, idx) => {
            if (!isPeriodActiveOnDate(p, day.iso) || !isPeriodScheduledForDate(p, day.iso, catalog)) return;
            colTimedItems.push(createPeriodBlock({
              period: p,
              idx,
              iso: day.iso,
              hh,
              entry: day.entry,
              allTags,
              compact: true
            }));
          });
        }
        layoutTimedBlocks(col, colTimedItems, 3);
        gridBody.appendChild(col);
      }
      board.appendChild(gridBody);
      return board;
    }, "renderMultiDayView");
    const renderMonthView = /* @__PURE__ */ __name(() => {
      const catalog = workspace.getCatalog();
      const anchor = fromIsoDate(ctrl.getCurrentIso());
      const viewYear = anchor.getFullYear();
      const viewMonth = anchor.getMonth();
      const todayIso = getLocalIsoDate();
      const firstOfMonth = new Date(viewYear, viewMonth, 1, 12, 0, 0);
      const startCell = new Date(viewYear, viewMonth, 1 - (firstOfMonth.getDay() + 6) % 7, 12, 0, 0);
      const wrap = document.createElement("div");
      wrap.className = "tht-sched-month-wrap";
      const activePeriods = (catalog.activities?.periods || []).filter((p) => p.active).sort((a, b) => a.order - b.order);
      const allTags = catalog.activities?.tags || [];
      const monthTabsList = [
        { id: "events", label: "Events" },
        { id: "tasks", label: "Tasks" },
        { id: "schedule", label: "Schedule" },
        ...activePeriods.length > 0 ? [{ id: "activities", label: "Activities" }] : []
      ];
      if (!monthTabsList.some((t) => t.id === monthTab)) monthTab = "events";
      const monthKey = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
      if (monthTab === "tasks" && (!cachedAllTasks || cachedTasksMonthKey !== monthKey) && !loadingAllTasks && plannerRepo?.getTasksForRange) {
        loadingAllTasks = true;
        const monthRecordsMap = /* @__PURE__ */ new Map();
        for (let i = 0; i < 42; i++) {
          const cellDate = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + i, 12, 0, 0);
          const cellIso = getLocalIsoDate(cellDate);
          const rec = ctrl.getDayData(cellIso)?.rec;
          if (rec) monthRecordsMap.set(cellIso, rec);
        }
        plannerRepo.getTasksForRange("", "", todayIso, monthRecordsMap).then((all) => {
          loadingAllTasks = false;
          cachedAllTasks = all || [];
          cachedTasksMonthKey = monthKey;
          if (!destroyed) render();
        }).catch(() => {
          loadingAllTasks = false;
        });
      }
      const tabsBar = document.createElement("div");
      tabsBar.className = "tht-sched-multiday-bar tht-sched-month-bar";
      tabsBar.appendChild(createSegmentedControl(monthTabsList, monthTab, "tht-sched-multiday-tabs", (id) => {
        if (monthTab === id) return;
        monthTab = id;
        render();
      }));
      const isSpanTab = monthTab === "events" || monthTab === "tasks";
      const getFilterState = /* @__PURE__ */ __name(() => {
        const pinnedLowers = monthPinnedFilters.map((f) => f.trim().toLowerCase()).filter(Boolean);
        const queryTrim = monthEventQuery.trim().toLowerCase();
        const hasActiveFilter = pinnedLowers.length > 0 || Boolean(queryTrim);
        const matchesQuery = /* @__PURE__ */ __name((ev) => {
          if (!hasActiveFilter) return true;
          const haystack = `${String(ev.title || "")} ${String(ev.journalTag || "")}`.toLowerCase();
          if (pinnedLowers.some((q) => haystack.includes(q))) return true;
          if (queryTrim && haystack.includes(queryTrim)) return true;
          return false;
        }, "matchesQuery");
        return { queryTrim, hasActiveFilter, matchesQuery };
      }, "getFilterState");
      let goToSlot = null;
      const monthGridHost = document.createElement("div");
      let renderMonthGrid = /* @__PURE__ */ __name(() => {
      }, "renderMonthGrid");
      if (isSpanTab) {
        const searchWrap = document.createElement("div");
        searchWrap.className = "tht-sched-month-search";
        const inputBox = document.createElement("div");
        inputBox.className = "tht-month-search-box";
        const searchIn = document.createElement("input");
        searchIn.type = "text";
        searchIn.className = "tui-input tht-sched-month-search-in";
        searchIn.placeholder = monthTab === "tasks" ? "Filter tasks\u2026" : "Filter events\u2026";
        searchIn.value = monthEventQuery;
        searchIn.setAttribute("aria-label", monthTab === "tasks" ? "Filter tasks" : "Filter events");
        const clearBtn = document.createElement("button");
        clearBtn.type = "button";
        clearBtn.className = "tht-month-search-clear";
        clearBtn.textContent = "\xD7";
        clearBtn.title = "Clear search";
        clearBtn.setAttribute("aria-label", "Clear search");
        const pinBtn = document.createElement("button");
        pinBtn.type = "button";
        pinBtn.className = "tht-month-search-pin";
        pinBtn.innerHTML = PIN_SVG;
        pinBtn.title = "Pin filter";
        pinBtn.setAttribute("aria-label", "Pin filter");
        const chipsWrap = document.createElement("div");
        chipsWrap.className = "tht-month-pinned-list";
        const syncFilterControls = /* @__PURE__ */ __name(() => {
          const hasQuery = Boolean(monthEventQuery.trim());
          clearBtn.style.display = hasQuery ? "" : "none";
          pinBtn.style.display = hasQuery ? "" : "none";
          chipsWrap.innerHTML = "";
          chipsWrap.style.display = monthPinnedFilters.length > 0 ? "" : "none";
          for (const filterText of monthPinnedFilters) {
            const chip = document.createElement("span");
            chip.className = "tht-month-filter-chip";
            chip.innerHTML = `${PIN_SVG}<span>${escapeHtml(filterText)}</span>`;
            const rm = document.createElement("button");
            rm.type = "button";
            rm.className = "tht-month-filter-chip-rm";
            rm.textContent = "\xD7";
            rm.title = `Remove filter "${filterText}"`;
            rm.setAttribute("aria-label", `Remove filter ${filterText}`);
            rm.addEventListener("click", () => {
              monthPinnedFilters = monthPinnedFilters.filter((f) => f !== filterText);
              syncFilterControls();
              renderMonthGrid();
            });
            chip.appendChild(rm);
            chipsWrap.appendChild(chip);
          }
        }, "syncFilterControls");
        const pinCurrentQuery = /* @__PURE__ */ __name(() => {
          const raw = monthEventQuery.trim();
          if (!raw) return;
          const lower = raw.toLowerCase();
          if (!monthPinnedFilters.some((f) => f.toLowerCase() === lower)) {
            monthPinnedFilters = [...monthPinnedFilters, raw];
          }
          monthEventQuery = "";
          searchIn.value = "";
          syncFilterControls();
          renderMonthGrid();
          searchIn.focus();
        }, "pinCurrentQuery");
        let isComposing = false;
        searchIn.addEventListener("compositionstart", () => {
          isComposing = true;
        });
        searchIn.addEventListener("compositionend", () => {
          isComposing = false;
          monthEventQuery = searchIn.value;
          syncFilterControls();
          renderMonthGrid();
        });
        searchIn.addEventListener("input", () => {
          if (isComposing) return;
          monthEventQuery = searchIn.value;
          syncFilterControls();
          renderMonthGrid();
        });
        searchIn.addEventListener("keydown", (ev) => {
          if (isComposing) return;
          if (ev.key === "Enter" && monthEventQuery.trim()) {
            ev.preventDefault();
            pinCurrentQuery();
          }
        });
        clearBtn.addEventListener("click", () => {
          monthEventQuery = "";
          searchIn.value = "";
          syncFilterControls();
          renderMonthGrid();
          searchIn.focus();
        });
        pinBtn.addEventListener("click", pinCurrentQuery);
        inputBox.append(searchIn, clearBtn);
        searchWrap.append(inputBox, pinBtn, chipsWrap);
        goToSlot = document.createElement("span");
        goToSlot.className = "tht-sched-month-goto-slot";
        searchWrap.appendChild(goToSlot);
        tabsBar.appendChild(searchWrap);
        syncFilterControls();
      }
      wrap.appendChild(tabsBar);
      wrap.appendChild(monthGridHost);
      const sortMonthTasks = /* @__PURE__ */ __name((items) => [...items].sort((a, b) => {
        if (Boolean(a.isDone) !== Boolean(b.isDone)) return a.isDone ? 1 : -1;
        return String(a.title || "").localeCompare(String(b.title || ""), void 0, { sensitivity: "base" });
      }), "sortMonthTasks");
      renderMonthGrid = /* @__PURE__ */ __name(() => {
        monthGridHost.innerHTML = "";
        if (goToSlot) goToSlot.innerHTML = "";
        const { queryTrim, hasActiveFilter, matchesQuery } = getFilterState();
        const grid = document.createElement("div");
        grid.className = "tht-sched-month-board";
        const dowHead = document.createElement("div");
        dowHead.className = "tht-sched-month-head";
        for (const wd of ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]) {
          const h = document.createElement("div");
          h.className = "tht-sched-month-dow";
          h.textContent = wd;
          dowHead.appendChild(h);
        }
        grid.appendChild(dowHead);
        const cellsGrid = document.createElement("div");
        cellsGrid.className = "tht-sched-month-weeks";
        const sortByTimeWithAllDayFirst = /* @__PURE__ */ __name((items) => [...items].sort((a, b) => {
          const aAll = !a.sortTime;
          const bAll = !b.sortTime;
          if (aAll !== bAll) return aAll ? -1 : 1;
          return String(a.sortTime || "").localeCompare(String(b.sortTime || ""));
        }), "sortByTimeWithAllDayFirst");
        const createCompactMonthItem = /* @__PURE__ */ __name(({
          color = "blue",
          iconHtml = "",
          timeStr = "",
          label = "",
          valueHtml = "",
          done = false,
          checked = false,
          onOpenNote = null,
          openNoteTitle = "Open page",
          onClick = null
        }) => {
          const el = document.createElement("div");
          el.className = `tht-sched-month-item${done ? " is-done" : ""}${onClick ? " is-clickable" : ""}${valueHtml ? " has-value" : ""}`;
          if (onClick) {
            el.setAttribute("role", "button");
            el.tabIndex = 0;
          }
          el.dataset.color = color;
          const checkBadge = checked ? '<span class="tht-sched-month-done-badge" aria-hidden="true"><i class="ti ti-check"></i></span>' : "";
          const timeChip = timeStr ? `<span class="tht-time-chip tht-sched-month-time"><i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(timeStr)}</span></span>` : "";
          const valSpan = valueHtml ? `<span class="tht-sched-month-val">${valueHtml}</span>` : "";
          el.innerHTML = label ? `${iconHtml ? `<span class="tht-sched-month-item-ic">${iconHtml}</span>` : ""}<span class="tht-sched-month-item-lbl">${escapeHtml(label)}</span>${timeChip}${valSpan}${checkBadge}` : `${iconHtml ? `<span class="tht-sched-month-item-ic">${iconHtml}</span>` : ""}${valSpan}${checkBadge}${timeChip}`;
          if (typeof onOpenNote === "function") {
            el.appendChild(createOpenNoteButton({ title: openNoteTitle, onOpen: onOpenNote }));
          }
          if (onClick) {
            el.addEventListener("click", (ev) => {
              if (ev.target.closest(".tht-open-note-btn")) return;
              ev.stopPropagation();
              onClick(el);
            });
            el.addEventListener("keydown", (ev) => {
              if (ev.target !== el) return;
              if (ev.key === "Enter" || ev.key === " ") {
                ev.preventDefault();
                onClick(el);
              }
            });
          }
          return el;
        }, "createCompactMonthItem");
        let monthMatchedSpanCount = 0;
        const renderMonthSpanCard = /* @__PURE__ */ __name((item, { isSpan = false, contLeft = false, contRight = false, colSpan = null, lane = null } = {}) => {
          if (monthTab === "events" && !isSpan) {
            return renderEventCard(item, { compact: true, monthCompact: true });
          }
          const isTask = monthTab === "tasks";
          const bar = document.createElement("div");
          bar.setAttribute("role", "button");
          bar.tabIndex = 0;
          bar.className = `tht-sched-event is-compact is-month-compact${item.isDone ? " is-done" : ""}${item.isJournalLog ? " is-journal-log" : ""}${isSpan ? ` tht-sched-month-span${contLeft ? " is-cont-left" : ""}${contRight ? " is-cont-right" : ""}` : ""}`;
          bar.dataset.color = item.color || (item.isJournalLog ? "purple" : "blue");
          if (item.isJournalLog) {
            const timeLabel = item.startTime ? item.endTime ? `${item.startTime} \u2013 ${item.endTime}` : item.startTime : "All day";
            const tagPrefix = item.journalTag ? `${item.journalTag} \xB7 ` : "";
            bar.dataset.tooltip = `${tagPrefix}${item.title} (${timeLabel})`;
          }
          if (colSpan) bar.style.gridColumn = colSpan;
          if (lane !== null) bar.style.gridRow = String(lane);
          const titleWrap = document.createElement("span");
          titleWrap.className = "tht-sched-event-title";
          if (isTask) {
            const { el: cb, setChecked } = createCheckbox({
              checked: Boolean(item.isDone),
              label: item.title,
              className: "tht-card-action-btn tht-month-task-check"
            });
            cb.addEventListener("click", (cbEv) => {
              cbEv.preventDefault();
              cbEv.stopPropagation();
              const nextDone = !item.isDone;
              item.isDone = nextDone;
              item.color = nextDone ? "green" : item.isOverdue ? "red" : "blue";
              setChecked(nextDone);
              bar.classList.toggle("is-done", nextDone);
              bar.dataset.color = item.color;
              Promise.resolve(item.task?.setTaskStatus?.(nextDone ? "done" : "none")).catch(() => {
              });
            });
            titleWrap.appendChild(cb);
          } else {
            const ic = document.createElement("i");
            ic.className = `ti ${item.icon || "ti-calendar-event"}`;
            ic.setAttribute("aria-hidden", "true");
            titleWrap.appendChild(ic);
          }
          const titleTxt = document.createElement("span");
          titleTxt.textContent = item.title;
          titleWrap.appendChild(titleTxt);
          bar.appendChild(titleWrap);
          if (!isSpan && item.startTime) {
            const timeEl = document.createElement("span");
            timeEl.className = "tht-time-chip tht-sched-month-time";
            timeEl.innerHTML = `<i class="ti ti-clock" aria-hidden="true"></i><span>${escapeHtml(item.startTime)}</span>`;
            bar.appendChild(timeEl);
          }
          if (item.record) {
            bar.appendChild(createOpenNoteButton({
              title: isTask ? "Open task page" : item.isJournalLine ? "Open journal page" : "Open event page",
              onOpen: /* @__PURE__ */ __name(() => ctx.onOpenRecord?.(item.record), "onOpen")
            }));
          }
          const onActivate = /* @__PURE__ */ __name(() => {
            if (isTask) {
              if (item.record) ctx.onOpenRecord?.(item.record);
            } else {
              openEventOrRecord(item, bar);
            }
          }, "onActivate");
          bar.addEventListener("click", (clickEv) => {
            if (clickEv.target.closest(".tht-open-note-btn, .tht-month-task-check")) return;
            clickEv.stopPropagation();
            onActivate();
          });
          bar.addEventListener("keydown", (keyEv) => {
            if (keyEv.target !== bar) return;
            if (keyEv.key === "Enter" || keyEv.key === " ") {
              keyEv.preventDefault();
              onActivate();
            }
          });
          return bar;
        }, "renderMonthSpanCard");
        for (let w = 0; w < 6; w++) {
          const weekDays = [];
          const weekItems = [];
          for (let d = 0; d < 7; d++) {
            const cellDate = new Date(startCell.getFullYear(), startCell.getMonth(), startCell.getDate() + w * 7 + d, 12, 0, 0);
            const iso = getLocalIsoDate(cellDate);
            const rawEvs = monthTab === "tasks" ? (cachedAllTasks || []).filter((t) => t.startIso <= iso && (t.endIso || t.startIso) >= iso) : ctrl.getEventsForDay(iso);
            const items = isSpanTab && hasActiveFilter ? rawEvs.filter(matchesQuery) : rawEvs;
            if (isSpanTab) monthMatchedSpanCount += items.length;
            weekDays.push({ cellDate, iso, events: items });
            if (isSpanTab) weekItems.push(...items);
          }
          const packed = isSpanTab ? packMonthWeekSpans(weekDays.map((wd) => wd.iso), weekItems) : { spans: [], laneCount: 0, spannedEvents: /* @__PURE__ */ new Set() };
          const spans = monthTab === "tasks" ? packed.spans.filter((s) => s.lane < 4) : packed.spans;
          const laneCount = monthTab === "tasks" ? Math.min(4, packed.laneCount) : packed.laneCount;
          const spannedEvents = monthTab === "tasks" ? new Set(spans.map((s) => s.event)) : packed.spannedEvents;
          const weekRow = document.createElement("div");
          weekRow.className = "tht-sched-month-week";
          const weekCells = document.createElement("div");
          weekCells.className = "tht-sched-month-week-cells";
          for (const { cellDate, iso, events } of weekDays) {
            const { entry } = ctrl.getDayData(iso);
            const offs = ctrl.getOffPeriodsForDay(iso);
            const cell = document.createElement("div");
            cell.className = `tht-sched-month-cell${cellDate.getMonth() !== viewMonth ? " is-out" : ""}${iso === todayIso ? " is-today" : ""}`;
            cell.addEventListener("click", (ev) => {
              if (ev.target.closest('.tht-open-note-btn, .tht-sched-event, [role="button"]')) return;
              ctx.onNavigate?.("tracker", iso);
            });
            const top = document.createElement("div");
            top.className = "tht-sched-month-cell-top";
            const topLeft = document.createElement("div");
            topLeft.className = "tht-sched-month-top-left";
            const numSpan = document.createElement("span");
            numSpan.className = "tht-sched-month-num";
            numSpan.textContent = String(cellDate.getDate());
            topLeft.append(
              numSpan,
              createOpenNoteButton({
                title: `Open ${iso} in Journal`,
                onOpen: /* @__PURE__ */ __name(() => {
                  const rec = ctrl.getDayData(iso)?.rec;
                  if (rec) ctx.onOpenRecord?.(rec);
                  else ctx.onNavigate?.("journal", iso);
                }, "onOpen")
              })
            );
            top.appendChild(topLeft);
            if (monthTab === "schedule" || monthTab === "activities") {
              const prog = monthTab === "activities" ? (() => {
                const ap = computeActivitiesProgress(catalog, entry.activities, iso);
                return { done: ap.filled, total: ap.total };
              })() : computeDayProgress(catalog, entry.values, iso, entry.extraHabits, entry.skippedHabits);
              if (prog.total > 0) {
                const progSpan = document.createElement("span");
                progSpan.className = `tht-sched-week-prog${prog.done === prog.total ? " is-complete" : ""}`;
                progSpan.textContent = `${prog.done}/${prog.total}`;
                top.appendChild(progSpan);
              }
            }
            cell.appendChild(top);
            const body = document.createElement("div");
            body.className = "tht-sched-month-cell-body";
            if (isSpanTab) {
              if (laneCount > 0) {
                const spacer = document.createElement("div");
                spacer.className = "tht-sched-month-span-spacer";
                spacer.style.height = `${laneCount * 33 - 5}px`;
                body.appendChild(spacer);
              }
              if (monthTab === "events") {
                for (const op of offs.slice(0, 1)) {
                  body.appendChild(createOffPill(op));
                }
              }
              const singleDayRaw = events.filter((ev) => !spannedEvents.has(ev));
              const singleDayItems = monthTab === "tasks" ? sortMonthTasks(singleDayRaw) : sortByTimeWithAllDayFirst(
                singleDayRaw.map((ev) => ({ ev, sortTime: ev.startTime || "" }))
              ).map((x) => x.ev);
              if (monthTab === "tasks") {
                const maxSingleSlots = Math.max(0, 5 - laneCount);
                if (singleDayItems.length > maxSingleSlots) {
                  const visibleCount = Math.max(0, maxSingleSlots - 1);
                  for (const ev of singleDayItems.slice(0, visibleCount)) {
                    body.appendChild(renderMonthSpanCard(ev));
                  }
                  const hiddenCount = singleDayItems.length - visibleCount;
                  const moreBtn = document.createElement("button");
                  moreBtn.type = "button";
                  moreBtn.className = "tht-sched-month-more";
                  moreBtn.textContent = `+${hiddenCount} task${hiddenCount === 1 ? "" : "s"}`;
                  moreBtn.addEventListener("click", (moreEv) => {
                    moreEv.preventDefault();
                    moreEv.stopPropagation();
                    const pop = document.createElement("div");
                    pop.className = "tui-popover tht-month-more-popover";
                    const head = document.createElement("div");
                    head.className = "tht-month-more-head";
                    head.textContent = `${cellDate.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} \xB7 ${events.length} task${events.length === 1 ? "" : "s"}`;
                    const list = document.createElement("div");
                    list.className = "tht-month-more-list tui-scroll";
                    for (const t of sortMonthTasks(events)) {
                      list.appendChild(renderMonthSpanCard(t));
                    }
                    pop.append(head, list);
                    mountPopover(pop, moreBtn, { minWidth: 260, maxWidth: 340 });
                  });
                  body.appendChild(moreBtn);
                } else {
                  for (const ev of singleDayItems) {
                    body.appendChild(renderMonthSpanCard(ev));
                  }
                }
              } else {
                for (const ev of singleDayItems) {
                  body.appendChild(renderMonthSpanCard(ev));
                }
              }
            } else if (monthTab === "schedule") {
              for (const op of offs.slice(0, 1)) {
                body.appendChild(createOffPill(op));
              }
              const schedItems = [];
              for (const ev of events) {
                schedItems.push({
                  sortTime: ev.startTime || "",
                  el: createCompactMonthItem({
                    color: ev.color || "blue",
                    iconHtml: '<i class="ti ti-calendar-event" aria-hidden="true"></i>',
                    timeStr: ev.startTime || "",
                    label: ev.title,
                    onOpenNote: ev.record ? () => ctx.onOpenRecord?.(ev.record) : null,
                    openNoteTitle: "Open event page"
                  })
                });
              }
              const dayHabits = (catalog.habits || []).filter((h) => {
                const val = entry.values?.[h.id];
                const filled = hasRecordedValue(h, val) || isHabitCompleted(h, val);
                if (!filled) return false;
                return (isHabitActiveOnDate(h, iso) || hasRecordedValue(h, val)) && isHabitScheduledForDate(h, iso, catalog, entry);
              });
              for (const h of dayHabits) {
                const sched = resolveScheduleForDate(h, iso);
                const val = entry.values?.[h.id];
                const done = isHabitCompleted(h, val);
                let valueHtml = "";
                if (h.type === "select" || h.type === "multiselect") {
                  const selIds = Array.isArray(val) ? val : val ? [val] : [];
                  const opts = workspace.getCatalog()?.habits?.find((item) => item.id === h.id)?.options || h.options || [];
                  const selOpts = selIds.map((id) => opts.find((o) => o.id === id)).filter(Boolean);
                  if (selOpts.length > 0) {
                    valueHtml = selOpts.map((o) => `<span class="tht-pill tht-sched-month-pill" data-color="${escapeHtml(o.color || "blue")}">${o.icon ? renderIconHtml(o.icon) : ""}<span>${escapeHtml(o.label)}</span></span>`).join("");
                  }
                } else if (h.type === "number") {
                  const cur = typeof val === "number" ? val : 0;
                  const target = typeof h.target === "number" && h.target > 0 ? h.target : 0;
                  if (cur > 0 || target > 0) {
                    valueHtml = `<span class="tht-sched-month-numval">${target > 0 ? `${cur}/${target}` : cur}</span>`;
                  }
                } else if (h.type === "quit") {
                  const startIso = normalizeQuitStartDate(h.quitStartedAt);
                  if (iso <= todayIso && iso >= startIso) {
                    if (val === "slipped" || val?.slipped === true) {
                      valueHtml = '<span class="tht-sched-month-numval">0d</span>';
                    } else {
                      const diffDays = Math.max(1, Math.floor((fromIsoDate(iso) - fromIsoDate(startIso)) / 864e5) + 1);
                      valueHtml = `<span class="tht-sched-month-numval">${formatQuitDaysSummary(diffDays, h.target || 0).label}</span>`;
                    }
                  }
                } else if (typeof val === "string" && val.trim()) {
                  valueHtml = `<span class="tht-sched-month-numval">${escapeHtml(val.trim())}</span>`;
                }
                schedItems.push({
                  sortTime: sched.startTime || "",
                  el: createCompactMonthItem({
                    color: h.color || "blue",
                    iconHtml: renderIconHtml(h.icon),
                    timeStr: sched.startTime || "",
                    label: h.name,
                    valueHtml,
                    done,
                    checked: h.type === "checkbox" && done
                  })
                });
              }
              for (const item of sortByTimeWithAllDayFirst(schedItems)) body.appendChild(item.el);
            } else if (monthTab === "activities") {
              const periodItems = [];
              const dayPeriods = activePeriods.filter((p) => isPeriodScheduledForDate(p, iso, catalog));
              for (const p of dayPeriods) {
                const tagIds = Array.isArray(entry.activities?.[p.id]) ? entry.activities[p.id] : [];
                if (tagIds.length === 0) continue;
                const rawTime = String(p.time || "").trim();
                const m = rawTime.match(/(\d{1,2}:\d{2})/);
                const sortTime = m ? m[1].padStart(5, "0") : "";
                const resolvedTags = tagIds.map((id) => allTags.find((t) => t.id === id)).filter(Boolean);
                if (resolvedTags.length === 0) continue;
                const valueHtml = resolvedTags.map((t) => `<span class="tht-pill tht-sched-month-pill" data-color="${escapeHtml(t.color || "blue")}">${t.icon ? renderIconHtml(t.icon) : ""}<span>${escapeHtml(t.label)}</span></span>`).join("");
                periodItems.push({
                  sortTime,
                  el: createCompactMonthItem({
                    color: p.color || "blue",
                    iconHtml: renderIconHtml(p.icon),
                    timeStr: sortTime,
                    label: "",
                    valueHtml,
                    done: false
                  })
                });
              }
              for (const item of sortByTimeWithAllDayFirst(periodItems)) body.appendChild(item.el);
            }
            cell.appendChild(body);
            weekCells.appendChild(cell);
          }
          weekRow.appendChild(weekCells);
          if (isSpanTab && spans.length > 0) {
            const spansLayer = document.createElement("div");
            spansLayer.className = "tht-sched-month-spans";
            for (const span of spans) {
              spansLayer.appendChild(
                renderMonthSpanCard(span.event, {
                  isSpan: true,
                  contLeft: span.contLeft,
                  contRight: span.contRight,
                  colSpan: `${span.startCol + 1} / ${span.endCol + 2}`,
                  lane: span.lane + 1
                })
              );
            }
            weekRow.appendChild(spansLayer);
          }
          cellsGrid.appendChild(weekRow);
        }
        grid.appendChild(cellsGrid);
        monthGridHost.appendChild(grid);
        if (isSpanTab && hasActiveFilter && monthMatchedSpanCount === 0 && goToSlot && plannerRepo) {
          const renderGoToBestMatch = /* @__PURE__ */ __name((allItems) => {
            if (destroyed || !goToSlot.isConnected) return;
            goToSlot.innerHTML = "";
            const matches = (allItems || []).filter(matchesQuery);
            if (matches.length === 0) return;
            const viewCenterMs = new Date(viewYear, viewMonth, 15, 12, 0, 0).getTime();
            const monthStartIso = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-01`;
            const byNearest = /* @__PURE__ */ __name((a, b) => {
              const aDist = Math.abs(fromIsoDate(a.startIso).getTime() - viewCenterMs);
              const bDist = Math.abs(fromIsoDate(b.startIso).getTime() - viewCenterMs);
              if (aDist !== bDist) return aDist - bDist;
              const aPrefix = queryTrim && String(a.title || "").toLowerCase().startsWith(queryTrim) ? 0 : 1;
              const bPrefix = queryTrim && String(b.title || "").toLowerCase().startsWith(queryTrim) ? 0 : 1;
              return aPrefix - bPrefix;
            }, "byNearest");
            const prevMatches = matches.filter((m) => m.startIso < monthStartIso).sort(byNearest);
            const nextMatches = matches.filter((m) => m.startIso >= monthStartIso).sort(byNearest);
            const sortedAll = [...matches].sort(byNearest);
            const targets = [];
            if (prevMatches[0] && nextMatches[0]) {
              targets.push(
                { item: prevMatches[0], icon: "ti-arrow-left" },
                { item: nextMatches[0], icon: "ti-arrow-right" }
              );
            } else {
              targets.push({ item: sortedAll[0], icon: sortedAll[0].startIso < monthStartIso ? "ti-arrow-left" : "ti-arrow-right" });
            }
            for (const { item: best, icon } of targets) {
              const shortDate = fromIsoDate(best.startIso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
              goToSlot.appendChild(
                createButton({
                  label: `Go to ${best.title} (${shortDate})`,
                  icon,
                  variant: "ghost",
                  onClick: /* @__PURE__ */ __name(() => switchDate(best.startIso, "month"), "onClick")
                })
              );
            }
          }, "renderGoToBestMatch");
          if (monthTab === "tasks") {
            if (cachedAllTasks) renderGoToBestMatch(cachedAllTasks);
          } else if (cachedAllEvents) {
            renderGoToBestMatch(cachedAllEvents);
          } else if (!loadingAllEvents) {
            loadingAllEvents = true;
            plannerRepo.getEventsForRange(addDaysIso(todayIso, -730), addDaysIso(todayIso, 730)).then((all) => {
              loadingAllEvents = false;
              cachedAllEvents = all || [];
              renderGoToBestMatch(cachedAllEvents);
            }).catch(() => {
              loadingAllEvents = false;
            });
          }
        }
      }, "renderMonthGrid");
      renderMonthGrid();
      return wrap;
    }, "renderMonthView");
    const COMPACT_PRIORITY_CLASSES = [
      "is-tiny-slot",
      "is-hover-ctrl",
      "is-no-time",
      "is-no-name",
      "is-ctrl-only",
      "is-hover-no-name",
      "is-hover-ctrl-only",
      "is-wrapped-habit",
      "is-icon-only"
    ];
    const computeCompactClasses = /* @__PURE__ */ __name((m) => {
      const out = [];
      if (m.availW <= 0) return out;
      const minLegibleNamePx = 40;
      const { availW, iconW, timeW, ctrlW, headNaturalW, hasTimeEl, hasCtrl, hasNameSpan, isVerticalStackedBody, canWrap, isBlock, clientH, clientW, isFilled } = m;
      if (!hasCtrl) {
        if (availW - iconW - timeW < minLegibleNamePx) {
          out.push("is-no-name");
          if (availW < iconW + 12) out.push("is-icon-only");
        }
        return out;
      }
      if (isVerticalStackedBody) {
        if (headNaturalW <= availW) return out;
        const availForNameOnly = availW - iconW;
        if (hasTimeEl && availForNameOnly >= minLegibleNamePx) {
          out.push("is-no-time");
        } else if (availForNameOnly < minLegibleNamePx) {
          out.push("is-no-name");
          if (availW < iconW + 12) out.push("is-icon-only");
        }
        return out;
      }
      if (canWrap && headNaturalW + ctrlW + 6 > availW && clientH >= 56 && clientW >= 140) {
        out.push("is-wrapped-habit");
        return out;
      }
      const availForNameWithCtrl = availW - iconW - timeW - ctrlW - 6;
      const fitsFullRow = headNaturalW + ctrlW + 4 <= availW && (!isBlock || clientH >= 24) && (!hasNameSpan || availForNameWithCtrl >= minLegibleNamePx);
      if (fitsFullRow) return out;
      if (isFilled) {
        if (iconW + timeW + ctrlW + 4 <= availW) {
          out.push("is-no-name");
        } else if (iconW + ctrlW + 4 <= availW) {
          out.push("is-no-name");
          if (hasTimeEl) out.push("is-no-time");
        } else {
          out.push("is-ctrl-only");
        }
        return out;
      }
      out.push("is-tiny-slot", "is-hover-ctrl");
      const availForNameAtRest = availW - iconW - timeW;
      if (availW < 34) {
        out.push("is-ctrl-only", "is-hover-ctrl-only");
      } else if (hasNameSpan && availForNameAtRest < minLegibleNamePx) {
        if (hasTimeEl && availW - iconW >= minLegibleNamePx) {
          out.push("is-no-time");
        } else {
          out.push("is-no-name");
          if (hasTimeEl && iconW + timeW > availW) out.push("is-no-time");
        }
      } else if (hasTimeEl && iconW + timeW > availW) {
        out.push("is-no-time");
      }
      if (headNaturalW + ctrlW + 4 > availW || hasNameSpan && availForNameWithCtrl < minLegibleNamePx) {
        out.push(iconW + ctrlW + 4 <= availW ? "is-hover-no-name" : "is-hover-ctrl-only");
      }
      return out;
    }, "computeCompactClasses");
    const syncCrampedPlannerCards = /* @__PURE__ */ __name(() => {
      if (destroyed || ctrl.getViewMode() === "month") return;
      const mobile = isMobilePlanner();
      const blocks = Array.from(container.querySelectorAll(".tht-sched-block"));
      if (mobile) {
        for (const block of blocks) {
          block.classList.remove("is-mobile-stacked", ...COMPACT_PRIORITY_CLASSES);
        }
        const overflowing = blocks.map((block) => block.scrollHeight > block.clientHeight + 2 || block.scrollWidth > block.clientWidth + 1);
        blocks.forEach((block, idx) => {
          if (overflowing[idx]) block.classList.add("is-mobile-stacked");
        });
        return;
      }
      const targets = blocks.map((block) => ({
        el: block,
        headEl: block.querySelector(".tht-sched-block-head"),
        titleEl: block.querySelector(".tht-habit-pill, .tht-sched-event-title"),
        nameSpan: block.querySelector(".tht-habit-name, .tht-sched-event-title > span, .tht-sched-block-title > span:not(.tht-period-icon)"),
        ctrlEl: block.querySelector(".tht-sched-habit-ctrl, .tht-sched-act-trigger"),
        isFilled: block.dataset.filled === "1" || block.classList.contains("is-complete"),
        canWrap: Boolean(block.querySelector(".tht-sched-habit-card")),
        isBlock: true
      }));
      for (const card of container.querySelectorAll(".tht-sched-anytime-list .tht-card")) {
        targets.push({
          el: card,
          headEl: card.querySelector(".tht-card-left"),
          titleEl: card.querySelector(".tht-habit-pill"),
          nameSpan: card.querySelector(".tht-habit-name"),
          ctrlEl: card.querySelector(".tht-card-right"),
          isFilled: card.dataset.filled === "1" || card.classList.contains("is-complete"),
          canWrap: false,
          isBlock: false
        });
      }
      for (const t of targets) {
        t.el.classList.remove(...COMPACT_PRIORITY_CLASSES);
      }
      const measured = targets.map((t) => {
        const { el, headEl, titleEl, nameSpan, ctrlEl, isFilled, canWrap, isBlock } = t;
        const clientW = el.clientWidth;
        const clientH = el.clientHeight;
        const availW = clientW - (isBlock ? 16 : 14);
        const iconEl = el.querySelector(".tht-habit-icon, .tht-period-icon, .tht-sched-event-title > i, .tht-sched-block-title > i");
        const iconW = iconEl ? iconEl.offsetWidth + 6 : 20;
        const timeEl = el.querySelector(".tht-time-chip");
        const timeW = timeEl ? timeEl.offsetWidth + 6 : 0;
        const ctrlW = ctrlEl ? ctrlEl.offsetWidth : 0;
        const headNaturalW = headEl ? headEl.scrollWidth : titleEl ? titleEl.scrollWidth : 0;
        const isVerticalStackedBody = isBlock && !el.classList.contains("is-short-period") && clientH > 46 && !el.querySelector(".tht-sched-habit-card");
        return {
          el,
          availW,
          iconW,
          timeW,
          ctrlW,
          headNaturalW,
          hasTimeEl: Boolean(timeEl),
          hasCtrl: Boolean(ctrlEl),
          hasNameSpan: Boolean(nameSpan),
          isVerticalStackedBody,
          canWrap,
          isBlock,
          clientH,
          clientW,
          isFilled
        };
      });
      for (const m of measured) {
        const classes = computeCompactClasses(m);
        if (classes.length > 0) m.el.classList.add(...classes);
      }
    }, "syncCrampedPlannerCards");
    const onWindowResize = /* @__PURE__ */ __name(() => {
      if (destroyed) return;
      if (isMobilePlanner() && ctrl.getViewMode() !== "day") {
        ctrl.setViewMode("day");
        render();
        return;
      }
      if (ctrl.getViewMode() === "month") return;
      trackRaf(syncCrampedPlannerCards);
    }, "onWindowResize");
    window.addEventListener("resize", onWindowResize, { passive: true });
    const render = /* @__PURE__ */ __name(() => {
      if (destroyed) return;
      if (isMobilePlanner() && ctrl.getViewMode() !== "day") {
        ctrl.setViewMode("day");
      }
      const viewMode = ctrl.getViewMode();
      closeActivePopover();
      container.innerHTML = "";
      container.appendChild(renderTopBar());
      if (viewMode === "month") {
        container.appendChild(renderMonthView());
      } else if (viewMode === "week" || viewMode === "3days") {
        container.appendChild(renderMultiDayView());
        trackRaf(syncCrampedPlannerCards);
      } else {
        container.appendChild(renderDayView());
        trackRaf(syncCrampedPlannerCards);
      }
      if (!didInitialScroll && viewMode !== "month") {
        didInitialScroll = true;
        trackRaf(() => {
          if (!destroyed) container.scrollTop = 6 * getHourHeight() - 16;
        });
      }
    }, "render");
    let hasRenderedOnce = false;
    const refresh = /* @__PURE__ */ __name(async () => {
      if (destroyed || hasRenderedOnce && !container.isConnected) return;
      cachedAllEvents = null;
      cachedAllTasks = null;
      const ok = await ctrl.load(ctrl.getCurrentIso(), ctrl.getViewMode());
      if (ok && !destroyed) {
        hasRenderedOnce = true;
        render();
      }
    }, "refresh");
    refresh();
    return {
      refresh,
      setView: /* @__PURE__ */ __name(({ viewMode, monthTab: nextMonthTab, iso } = {}) => {
        if (destroyed) return;
        if (nextMonthTab) monthTab = nextMonthTab;
        const targetMode = viewMode && !isMobilePlanner() ? viewMode : ctrl.getViewMode();
        switchDate(iso || ctrl.getCurrentIso(), targetMode);
      }, "setView"),
      destroy: /* @__PURE__ */ __name(() => {
        destroyed = true;
        for (const id of rafIds) cancelAnimationFrame(id);
        rafIds.clear();
        for (const id of timerIds) clearTimeout(id);
        timerIds.clear();
        window.removeEventListener("resize", onWindowResize);
        ctrl.flushAll();
        closeActivePopover({ all: true });
      }, "destroy")
    };
  }
  __name(mountPlannerPanel, "mountPlannerPanel");

  // plugins/habit-tracker/src/plugin.js
  var Plugin = class extends AppPlugin {
    static {
      __name(this, "Plugin");
    }
    onLoad() {
      this._unloaded = false;
      this._eventIds = [];
      this._uiHandles = [];
      this._sidebarHandles = [];
      this._workspace = createHabitWorkspaceStore({
        plugin: this,
        dataApi: this.data,
        onProgressChange: /* @__PURE__ */ __name((rec, dayIso) => this._triggerCtrl.updateProgress(rec, dayIso), "onProgressChange"),
        onStreakChange: /* @__PURE__ */ __name((habitId, count) => {
          if (typeof document !== "undefined") {
            document.querySelectorAll(`[data-habit-streak="${habitId}"]`).forEach((el) => {
              el.style.display = count > 0 ? "" : "none";
              el.title = `${count}-day streak`;
              const num = el.querySelector("span");
              if (num) num.textContent = String(count);
            });
          }
        }, "onStreakChange")
      });
      this._collapsedGroups = loadCollapsedGroups();
      this._activeDayModal = null;
      this._plannerHandle = null;
      this._plannerRefreshRaf = null;
      this._plannerRepo = createPlannerRepository(this.data, () => this._workspace.getCatalog());
      this._triggerCtrl = createJournalTriggerController({
        ui: this.ui,
        getCatalog: /* @__PURE__ */ __name(() => this._workspace.getCatalog(), "getCatalog"),
        getCatalogVersion: /* @__PURE__ */ __name(() => this._workspace.getCatalogVersion(), "getCatalogVersion"),
        isJournalRecord: /* @__PURE__ */ __name((rec) => isJournalRecord(rec), "isJournalRecord"),
        onOpenTracker: /* @__PURE__ */ __name((rec) => this._openDayModal(rec), "onOpenTracker"),
        onOpenPlanner: /* @__PURE__ */ __name((dayIso) => this._openPlannerPanel(dayIso), "onOpenPlanner"),
        onSyncActiveModal: /* @__PURE__ */ __name(() => {
          if (this._activeDayModal && this._activeDayModal.recordGuid) {
            this._activeDayModal.rerender(this._workspace.getCatalog());
          }
        }, "onSyncActiveModal")
      });
      ensureThymerUIStyles(this.ui);
      this.ui.injectCSS(buildStyles());
      this._registerPlannerPanel();
      this._registerCommands();
      this._syncSidebarItems();
      this._registerEvents();
      this._triggerCtrl.startObserver();
      this._workspace.initJournal().then(() => {
        if (!this._unloaded) {
          this._syncSidebarItems();
          this._workspace.refreshStreaks().then(() => {
            if (!this._unloaded) this._triggerCtrl.syncAllPanels(true);
          });
        }
      });
    }
    onUnload() {
      this._unloaded = true;
      if (this._plannerRefreshRaf !== null) {
        cancelAnimationFrame(this._plannerRefreshRaf);
        this._plannerRefreshRaf = null;
      }
      this._plannerHandle?.destroy?.();
      this._plannerHandle = null;
      this._triggerCtrl?.dispose();
      closeActivePopover();
      closeModalGroup("habit-tracker");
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
      for (const handle of this._sidebarHandles || []) {
        try {
          handle?.remove?.();
        } catch {
        }
      }
      this._sidebarHandles = [];
    }
    _syncSidebarItems(catalogOverride = null) {
      if (this._unloaded || typeof this.ui?.addSidebarItem !== "function") return;
      for (const handle of this._sidebarHandles || []) {
        try {
          handle?.remove?.();
        } catch {
        }
      }
      this._sidebarHandles = [];
      const prefs = (catalogOverride || this._workspace?.getCatalog?.())?.sidebarShortcuts || {};
      const handlers = {
        tracker: /* @__PURE__ */ __name(() => this._openTrackerForIso(), "tracker"),
        planner: /* @__PURE__ */ __name(() => this._openPlannerPanel(), "planner"),
        reports: /* @__PURE__ */ __name(() => this._openReportsModal("overview"), "reports")
      };
      for (const item of SIDEBAR_SHORTCUTS) {
        if (prefs[item.id] === false) continue;
        const onClick = handlers[item.id];
        if (!onClick) continue;
        try {
          const handle = this.ui.addSidebarItem({
            label: item.label,
            icon: item.icon,
            tooltip: item.tooltip,
            onClick
          });
          if (handle) this._sidebarHandles.push(handle);
        } catch {
        }
      }
    }
    _registerPlannerPanel() {
      if (typeof this.ui?.registerCustomPanelType !== "function") return;
      this.ui.registerCustomPanelType("habit-planner", (panel) => {
        this._plannerHandle?.destroy?.();
        const initialIso = this._pendingPlannerIso || getLocalIsoDate();
        const pendingView = this._pendingPlannerView || null;
        this._pendingPlannerIso = null;
        this._pendingPlannerView = null;
        this._plannerHandle = mountPlannerPanel(panel, {
          initialIso,
          initialViewMode: pendingView?.viewMode || null,
          initialMonthTab: pendingView?.monthTab || null,
          workspace: this._workspace,
          plannerRepo: this._plannerRepo,
          onOpenRecord: /* @__PURE__ */ __name(async (rec) => {
            const guid = typeof rec === "string" ? rec : rec?.guid;
            if (!guid) return;
            const panelTarget = this.ui?.getActivePanel?.() || panel;
            if (panelTarget && typeof panelTarget.navigateTo === "function") {
              await panelTarget.navigateTo({
                type: "edit_panel",
                rootId: guid,
                subId: null,
                workspaceGuid: this.getWorkspaceGuid?.() || null
              });
            }
          }, "onOpenRecord"),
          onNavigate: /* @__PURE__ */ __name((target, iso) => {
            if (target === "tracker") this._openTrackerForIso(iso || null);
            else if (target === "journal") this._openJournalForIso(iso || null);
            else if (target === "settings") this._openManageModal("active");
            else if (target === "reports") this._openReportsModal("overview");
          }, "onNavigate"),
          ui: this.ui
        });
      });
    }
    async _openPlannerPanel(targetIso = null, viewOpts = null) {
      await this._workspace.flush();
      this._pendingPlannerIso = targetIso || null;
      this._pendingPlannerView = viewOpts || null;
      let panel = this.ui?.getActivePanel?.();
      if (!panel && typeof this.ui?.createPanel === "function") {
        panel = await this.ui.createPanel();
      }
      if (panel?.getCustomType?.() === "habit-planner" && this._plannerHandle?.setView && viewOpts) {
        this._pendingPlannerView = null;
        this._plannerHandle.setView({
          viewMode: viewOpts.viewMode,
          monthTab: viewOpts.monthTab,
          iso: targetIso || void 0
        });
        return;
      }
      panel?.navigateToCustomType?.("habit-planner");
    }
    _registerCommands() {
      this._uiHandles.push(
        this.ui.addCommandPaletteCommand({
          label: "Habit Tracker: Tracker",
          icon: "checkbox",
          onSelected: /* @__PURE__ */ __name(() => this._openTrackerForIso(), "onSelected")
        }),
        this.ui.addCommandPaletteCommand({
          label: "Habit Tracker: Planner",
          icon: "calendar-event",
          onSelected: /* @__PURE__ */ __name(() => this._openPlannerPanel(), "onSelected")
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
    _schedulePlannerRefresh() {
      if (this._unloaded || !this._plannerHandle?.refresh || typeof requestAnimationFrame !== "function") return;
      if (this._plannerRefreshRaf !== null) return;
      this._plannerRefreshRaf = requestAnimationFrame(() => {
        this._plannerRefreshRaf = null;
        if (!this._unloaded) this._plannerHandle?.refresh?.();
      });
    }
    _registerEvents() {
      const scheduleSync = /* @__PURE__ */ __name(() => {
        this._triggerCtrl.scheduleSync(0);
        this._schedulePlannerRefresh();
      }, "scheduleSync");
      this._eventIds.push(
        this.events.on("panel.navigated", scheduleSync),
        this.events.on("panel.focused", scheduleSync),
        this.events.on("reload", () => {
          const prevVer = this._workspace.getCatalogVersion();
          this._workspace.handleReload();
          this._syncSidebarItems();
          if (this._workspace.getCatalogVersion() !== prevVer) {
            scheduleSync();
          }
        }),
        this.events.on("record.updated", (ev) => {
          this._schedulePlannerRefresh();
          const rec = ev?.getRecord?.();
          if (!isJournalRecord(rec)) return;
          if (ev?.source?.isLocal) this._triggerCtrl.scheduleSync(0);
          else this._triggerCtrl.syncAllPanels(true);
        }),
        this.events.on("lineitem.created", () => this._schedulePlannerRefresh()),
        this.events.on("lineitem.updated", () => this._schedulePlannerRefresh()),
        this.events.on("lineitem.deleted", () => this._schedulePlannerRefresh())
      );
    }
    async _openTrackerForIso(targetIso = null) {
      let rec = null;
      if (targetIso) {
        rec = await this._workspace.getRecordByIso(targetIso);
      } else {
        const activeRec = this.ui.getActivePanel?.()?.getActiveRecord?.();
        if (activeRec && isJournalRecord(activeRec)) {
          rec = activeRec;
        } else {
          rec = await this._workspace.getRecordByIso(getLocalIsoDate());
        }
      }
      if (rec && !this._unloaded) {
        this._openDayModal(rec);
      }
    }
    async _openJournalForIso(targetIso = null) {
      const iso = targetIso || getLocalIsoDate();
      const rec = await this._workspace.getRecordByIso(iso);
      if (!rec || this._unloaded) return;
      const panel = this.ui?.getActivePanel?.();
      if (panel && typeof panel.navigateTo === "function") {
        await panel.navigateTo({
          type: "edit_panel",
          rootId: rec.guid,
          subId: null,
          workspaceGuid: null
        });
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
      const session = this._workspace.createDaySession(record, initialDayIso, () => this._activeDayModal?.rerender(this._workspace.getCatalog()));
      this._activeDayModal = openDayTrackerModal({
        session,
        workspace: this._workspace,
        dayLabel,
        collapsedGroups: this._collapsedGroups,
        onToggleGroup: /* @__PURE__ */ __name((groupId) => this._toggleGroup(groupId), "onToggleGroup"),
        onNavigate: /* @__PURE__ */ __name((target, tab) => {
          if (target === "planner") this._openPlannerPanel();
          else if (target === "reports") this._openReportsModal(tab || "overview");
          else if (target === "manage") this._openManageModal(tab || "active");
        }, "onNavigate"),
        onClose: /* @__PURE__ */ __name(async () => {
          this._activeDayModal = null;
          await session.flush();
          if (!this._unloaded && !this._workspace.isEditing()) {
            this._workspace.flush();
          }
          const { record: activeRec, dayIso } = session.getState();
          this._triggerCtrl.updateProgress(activeRec, dayIso);
          this._schedulePlannerRefresh();
        }, "onClose"),
        ui: this.ui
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
    async _openManageModal(initialTab = "active") {
      this._workspace.beginEdit();
      this._closeAllModals();
      await this._workspace.flush();
      const collections = await this._plannerRepo.getCollectionsMeta();
      if (this._unloaded) return;
      openManageHabitsModal({
        catalog: this._workspace.getCatalog(),
        collections,
        onCreateColorField: /* @__PURE__ */ __name((colGuid) => this._plannerRepo.createColorChoiceField(colGuid), "onCreateColorField"),
        collectJournalHistory: /* @__PURE__ */ __name(() => this._workspace.collectJournalHistory(), "collectJournalHistory"),
        initialTab,
        ui: this.ui,
        onChangeCatalog: /* @__PURE__ */ __name((nextCatalog) => {
          this._workspace.stage(nextCatalog);
          this._triggerCtrl.syncAllPanels(true);
          this._syncSidebarItems(nextCatalog);
        }, "onChangeCatalog"),
        onOpenTracker: /* @__PURE__ */ __name(async () => {
          await this._workspace.flush();
          if (!this._unloaded) this._openTrackerForIso();
        }, "onOpenTracker"),
        onOpenPlanner: /* @__PURE__ */ __name(async () => {
          await this._workspace.flush();
          if (!this._unloaded) this._openPlannerPanel();
        }, "onOpenPlanner"),
        onOpenReports: /* @__PURE__ */ __name(async () => {
          await this._workspace.flush();
          if (!this._unloaded) this._openReportsModal("overview");
        }, "onOpenReports"),
        onClose: /* @__PURE__ */ __name(async () => {
          if (!this._unloaded) {
            await this._workspace.endEdit();
            this._syncSidebarItems();
            this._triggerCtrl.syncAllPanels(true);
            this._schedulePlannerRefresh();
          }
        }, "onClose")
      });
    }
    async _openReportsModal(initialTab = "overview") {
      this._closeAllModals();
      await this._workspace.flush();
      const { entriesByDate, recordsByDate } = await this._workspace.collectJournalHistory();
      if (this._unloaded) return;
      openReportsModal({
        catalog: this._workspace.getCatalog(),
        entriesByDate,
        recordsByDate,
        initialTab,
        ui: this.ui,
        onOpenTracker: /* @__PURE__ */ __name((iso) => this._openTrackerForIso(iso), "onOpenTracker"),
        onOpenPlanner: /* @__PURE__ */ __name(() => this._openPlannerPanel(), "onOpenPlanner"),
        onOpenSettings: /* @__PURE__ */ __name(() => this._openManageModal("active"), "onOpenSettings")
      });
    }
  };
  return __toCommonJS(plugin_exports);
})();
