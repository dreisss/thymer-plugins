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
  var HABIT_TYPES = ["checkbox", "number", "select", "multiselect", "text"];
  var OPTION_COLORS = ["blue", "green", "orange", "purple", "pink", "cyan", "yellow", "red"];
  var TRACKER_FIELD_ID = "tracker_data";
  var TRACKER_FIELD_LABEL = "Tracker Data";
  var DEFAULT_ACTIVITIES_CONFIG = {
    periods: [
      { id: "morning", name: "Morning free time", icon: "\u{1F305}", active: true, order: 0 },
      { id: "after_lunch", name: "After lunch free time", icon: "\u{1F3D9}\uFE0F", active: true, order: 1 },
      { id: "before_night", name: "Before night free time", icon: "\u{1F306}", active: true, order: 2 },
      { id: "night", name: "Night free time", icon: "\u{1F303}", active: true, order: 3 }
    ],
    tags: [
      { id: "reading", label: "Reading", color: "blue", active: true },
      { id: "study", label: "Study", color: "purple", active: true },
      { id: "coding", label: "Coding", color: "cyan", active: true },
      { id: "exercise", label: "Exercise", color: "green", active: true },
      { id: "rest", label: "Rest", color: "orange", active: true }
    ],
    showMemory: true
  };
  var DEFAULT_CATALOG = {
    version: 1,
    groups: [
      { id: "goals", name: "goals", icon: "\u{1F3AF}", order: 0 },
      { id: "tasks", name: "tasks", icon: "\u{1F4DD}", order: 1 }
    ],
    habits: [
      { id: "read", groupId: "goals", name: "Read", icon: "\u{1F4C4}", type: "checkbox", active: true, order: 0 },
      { id: "pages_read", groupId: "goals", name: "Pages Read", icon: "\u{1F4D6}", type: "number", active: true, order: 1 },
      { id: "stretching", groupId: "goals", name: "Stretching", icon: "\u{1F938}", type: "checkbox", active: true, order: 2 },
      {
        id: "exercise",
        groupId: "goals",
        name: "Exercise",
        icon: "\u{1F6B4}",
        type: "multiselect",
        options: [
          { id: "gym", label: "Gym", color: "blue" },
          { id: "run", label: "Run", color: "green" },
          { id: "walk", label: "Walk", color: "orange" }
        ],
        active: true,
        order: 3
      },
      { id: "wake_up", groupId: "tasks", name: "Wake up in time", icon: "\u23F0", type: "checkbox", active: true, order: 0 },
      { id: "make_bed", groupId: "tasks", name: "Make the bed", icon: "\u{1F6CF}\uFE0F", type: "checkbox", active: true, order: 1 },
      { id: "breakfast", groupId: "tasks", name: "Breakfast", icon: "\u{1F373}", type: "checkbox", active: true, order: 2 },
      { id: "lunch", groupId: "tasks", name: "Lunch", icon: "\u{1F357}", type: "checkbox", active: true, order: 3 }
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
      out.push({ id, label, color });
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
      periods.push({
        id,
        name,
        icon: typeof p.icon === "string" && p.icon.trim() ? p.icon.trim() : "\u{1F552}",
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
      tags.push({
        id,
        label,
        color,
        active: typeof t === "object" ? t.active !== false : true
      });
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
        icon: typeof g.icon === "string" && g.icon.trim() ? g.icon.trim() : "\u{1F4CC}",
        order: typeof g.order === "number" && Number.isFinite(g.order) ? g.order : i
      });
    }
    if (groups.length === 0) {
      groups.push({ id: "general", name: "general", icon: "\u{1F4CC}", order: 0 });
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
      const normalized = {
        id,
        groupId,
        name,
        icon: typeof h.icon === "string" && h.icon.trim() ? h.icon.trim() : "\u2022",
        type,
        active: h.active !== false,
        order: typeof h.order === "number" && Number.isFinite(h.order) ? h.order : i,
        createdAt: typeof h.createdAt === "string" ? h.createdAt : null,
        archivedAt: typeof h.archivedAt === "string" ? h.archivedAt : null
      };
      if (type === "select" || type === "multiselect") {
        normalized.options = normalizeOptions(h.options);
      }
      habits.push(normalized);
    }
    return {
      version: 1,
      groups,
      habits,
      activities: normalizeActivitiesConfig(src.activities)
    };
  }
  __name(normalizeCatalog, "normalizeCatalog");
  function parseDailyEntry(rawText) {
    const empty = { v: 1, values: {}, activities: {}, memory: "" };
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
        return { v: 1, values, activities, memory };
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
    const hasValues = Object.keys(cleanValues).length > 0;
    const hasActivities = Object.keys(cleanActivities).length > 0;
    if (!hasValues && !hasActivities && !memory) return "";
    const payload = { v: 1, values: cleanValues };
    if (hasActivities) payload.activities = cleanActivities;
    if (memory) payload.memory = memory;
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
      default:
        return Boolean(value);
    }
  }
  __name(hasRecordedValue, "hasRecordedValue");
  function getVisibleGroupsForDay(catalog, values = {}) {
    const byGroup = /* @__PURE__ */ new Map();
    for (const g of catalog.groups) {
      byGroup.set(g.id, []);
    }
    for (const habit of catalog.habits) {
      const val = values[habit.id];
      const isVisible = habit.active || hasRecordedValue(habit, val);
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
  function computeDayProgress(catalog, values = {}) {
    let done = 0;
    let total = 0;
    for (const habit of catalog.habits) {
      if (!habit.active) continue;
      total++;
      if (hasRecordedValue(habit, values[habit.id])) done++;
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
      icon: String(input.icon || "").trim() || "\u2022",
      type,
      active: true,
      order,
      createdAt: getLocalIsoDate(),
      archivedAt: null
    };
    if (type === "select" || type === "multiselect") {
      habit.options = normalizeOptions(input.options);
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
    if (typeof patch.groupId === "string" && next.groups.some((g) => g.id === patch.groupId)) {
      habit.groupId = patch.groupId;
    }
    if (typeof patch.type === "string" && HABIT_TYPES.includes(patch.type)) {
      habit.type = patch.type;
      if (patch.type === "select" || patch.type === "multiselect") {
        habit.options = normalizeOptions(patch.options ?? habit.options);
      } else {
        delete habit.options;
      }
    } else if (patch.options !== void 0 && (habit.type === "select" || habit.type === "multiselect")) {
      habit.options = normalizeOptions(patch.options);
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
  function reorderHabitInGroup(catalog, habitId, delta) {
    const next = normalizeCatalog(catalog);
    const target = next.habits.find((h) => h.id === habitId);
    if (!target) return next;
    const siblings = next.habits.filter((h) => h.groupId === target.groupId && h.active === target.active).sort((a, b) => a.order - b.order);
    const idx = siblings.findIndex((h) => h.id === habitId);
    const swapIdx = idx + delta;
    if (idx === -1 || swapIdx < 0 || swapIdx >= siblings.length) return next;
    const tmp = siblings[idx];
    siblings[idx] = siblings[swapIdx];
    siblings[swapIdx] = tmp;
    siblings.forEach((h, i) => {
      h.order = i;
    });
    return next;
  }
  __name(reorderHabitInGroup, "reorderHabitInGroup");
  function addGroup(catalog, input) {
    const next = normalizeCatalog(catalog);
    const name = String(input?.name || "").trim();
    if (!name) return next;
    const id = generateUniqueId(name, next.groups.map((g) => g.id), "group");
    next.groups.push({
      id,
      name,
      icon: String(input.icon || "").trim() || "\u{1F4CC}",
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
  function reorderGroup(catalog, groupId, delta) {
    const next = normalizeCatalog(catalog);
    const idx = next.groups.findIndex((g) => g.id === groupId);
    const swapIdx = idx + delta;
    if (idx === -1 || swapIdx < 0 || swapIdx >= next.groups.length) return next;
    const tmp = next.groups[idx];
    next.groups[idx] = next.groups[swapIdx];
    next.groups[swapIdx] = tmp;
    next.groups.forEach((g, i) => {
      g.order = i;
    });
    return next;
  }
  __name(reorderGroup, "reorderGroup");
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
    next.activities.periods.push({
      id,
      name,
      icon: String(input.icon || "").trim() || "\u{1F552}",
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
  function reorderActivityPeriod(catalog, periodId, delta) {
    const next = normalizeCatalog(catalog);
    const activeList = next.activities.periods.filter((p) => p.active).sort((a, b) => a.order - b.order);
    const idx = activeList.findIndex((p) => p.id === periodId);
    const swapIdx = idx + delta;
    if (idx === -1 || swapIdx < 0 || swapIdx >= activeList.length) return next;
    const tmp = activeList[idx];
    activeList[idx] = activeList[swapIdx];
    activeList[swapIdx] = tmp;
    activeList.forEach((p, i) => {
      p.order = i;
    });
    return next;
  }
  __name(reorderActivityPeriod, "reorderActivityPeriod");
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
    if (typeof patch.active === "boolean") tag.active = patch.active;
    return next;
  }
  __name(updateActivityTag, "updateActivityTag");

  // plugins/habit-tracker/src/storage.js
  var COLLAPSED_KEY = "dreisss.habitTracker.collapsed.v1";
  var ACTIVITIES_COLLAPSED_KEY = "dreisss.habitTracker.activitiesCollapsed.v1";
  var COLLAPSED_GROUPS_KEY = "dreisss.habitTracker.collapsedGroups.v1";
  var CATALOG_CACHE_KEY = "dreisss.habitTracker.catalog.v1";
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
        icon: "ti-checklist",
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
  function loadCatalog(plugin) {
    const fromConfig = plugin?.getConfiguration?.()?.custom?.tracker;
    if (fromConfig && typeof fromConfig === "object" && Array.isArray(fromConfig.habits)) {
      const normalized = normalizeCatalog(fromConfig);
      mirrorCatalogToLocalStorage(normalized);
      return normalized;
    }
    try {
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(CATALOG_CACHE_KEY);
        if (raw) {
          return normalizeCatalog(JSON.parse(raw));
        }
      }
    } catch {
    }
    return normalizeCatalog(null);
  }
  __name(loadCatalog, "loadCatalog");
  function mirrorCatalogToLocalStorage(catalog) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(catalog));
      }
    } catch {
    }
  }
  __name(mirrorCatalogToLocalStorage, "mirrorCatalogToLocalStorage");
  async function saveCatalog(plugin, catalog) {
    const normalized = normalizeCatalog(catalog);
    mirrorCatalogToLocalStorage(normalized);
    try {
      const guid = plugin?.getGuid?.();
      const pluginApi = guid ? plugin?.data?.getPluginByGuid?.(guid) : null;
      const cfg = pluginApi?.getConfiguration?.() || plugin?.getConfiguration?.();
      if (pluginApi && typeof pluginApi.saveConfiguration === "function" && cfg) {
        const nextCfg = {
          ...cfg,
          custom: {
            ...cfg.custom || {},
            tracker: normalized
          }
        };
        return Boolean(await pluginApi.saveConfiguration(nextCfg));
      }
    } catch (err) {
      console.error("[Habit Tracker] Failed to save catalog to plugin configuration:", err);
    }
    return false;
  }
  __name(saveCatalog, "saveCatalog");
  function loadSectionCollapsed() {
    try {
      return typeof localStorage !== "undefined" && localStorage.getItem(COLLAPSED_KEY) === "1";
    } catch {
      return false;
    }
  }
  __name(loadSectionCollapsed, "loadSectionCollapsed");
  function saveSectionCollapsed(collapsed) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(COLLAPSED_KEY, collapsed ? "1" : "0");
      }
    } catch {
    }
  }
  __name(saveSectionCollapsed, "saveSectionCollapsed");
  function loadActivitiesCollapsed() {
    try {
      return typeof localStorage !== "undefined" && localStorage.getItem(ACTIVITIES_COLLAPSED_KEY) === "1";
    } catch {
      return false;
    }
  }
  __name(loadActivitiesCollapsed, "loadActivitiesCollapsed");
  function saveActivitiesCollapsed(collapsed) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(ACTIVITIES_COLLAPSED_KEY, collapsed ? "1" : "0");
      }
    } catch {
    }
  }
  __name(saveActivitiesCollapsed, "saveActivitiesCollapsed");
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
		}

		.tht-header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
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
		}

		.tht-group-toggle {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			align-self: flex-start;
			padding: 3px 4px;
			margin-left: -4px;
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
		}

		.tht-group-toggle:hover {
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.1));
		}

		.tht-group-icon {
			font-size: 1em;
			line-height: 1;
		}

		.tht-group-rows {
			display: flex;
			flex-direction: column;
			padding-left: 16px;
		}

		.tht-group.is-collapsed .tht-group-rows {
			display: none;
		}

		/* ====== Habit Row (2-column layout inspired by reference) ====== */
		.tht-row {
			display: grid;
			grid-template-columns: minmax(140px, 230px) minmax(0, 1fr);
			align-items: center;
			gap: 12px;
			min-height: 28px;
			padding: 2px 6px;
			margin: 0 -6px;
			border-radius: var(--radius-normal, 5px);
			font-size: 0.9em;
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
			flex-shrink: 0;
			font-size: 1em;
			line-height: 1;
			width: 18px;
			text-align: center;
		}

		.tht-habit-name {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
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
		}

		.tht-pill {
			display: inline-flex;
			align-items: center;
			gap: 4px;
			padding: 1px 6px;
			border-radius: var(--radius-normal, 3px);
			font-size: 0.88em;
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

		/* ====== Select / Multiselect Floating Popover (matches Thymer's native cmdpal/choice menu) ====== */
		.tht-dropdown {
			position: fixed;
			z-index: 9999;
			min-width: 204px;
			max-width: 280px;
			padding: 5px;
			border-radius: var(--radius-normal, 5px);
			background: var(--cmdpal-bg-color, var(--cards-bg, var(--panel-bg-color, #1e1e22)));
			border: 1px solid var(--divider-color, rgba(128, 128, 128, 0.22));
			box-shadow: var(--color-extra-shadow-cards, 0 12px 32px color-mix(in srgb, #000 38%, transparent));
			color: var(--text-default, inherit);
			font-family: var(--font-sans, inherit);
			font-size: 13px;
			box-sizing: border-box;
		}

		.tht-dropdown-list {
			display: flex;
			flex-direction: column;
			gap: 2px;
			max-height: 220px;
			overflow-y: auto;
		}

		.tht-dropdown-item {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
			width: 100%;
			padding: 5px 7px;
			border: none;
			border-radius: var(--radius-normal, 3px);
			background: transparent;
			color: inherit;
			font: inherit;
			cursor: pointer;
			text-align: left;
		}

		.tht-dropdown-item:hover {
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
			gap: 4px;
			margin-top: 5px;
			padding-top: 5px;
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
			font-size: 12.5px;
			outline: none;
		}

		.tht-dropdown-input:focus {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
			box-shadow: var(--input-border-shadow, none);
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

		.tht-type-chip {
			font-size: 11px;
			padding: 1px 6px;
			border-radius: 999px;
			color: var(--text-muted, currentColor);
			background: var(--sidebar-bg-hover, rgba(128, 128, 128, 0.14));
		}

		.tht-list-actions {
			display: inline-flex;
			align-items: center;
			gap: 4px;
		}

		@media (max-width: 560px) {
			.tht-row {
				grid-template-columns: minmax(110px, 1fr) minmax(0, 1.2fr);
				gap: 8px;
			}
		}
	`
    );
  }
  __name(buildStyles, "buildStyles");

  // plugins/habit-tracker/src/tracker-section.js
  var CHECK_SVG = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.4 6.3L4.9 8.8L9.6 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var activeDropdownCleanup = null;
  function closeActiveTrackerDropdown() {
    if (typeof activeDropdownCleanup === "function") {
      activeDropdownCleanup();
      activeDropdownCleanup = null;
    }
  }
  __name(closeActiveTrackerDropdown, "closeActiveTrackerDropdown");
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
  function openSelectDropdown({ triggerEl, habit, getValue, onChangeValue, onAddOption }) {
    closeActiveTrackerDropdown();
    const menu = document.createElement("div");
    menu.className = "tht-dropdown";
    menu.setAttribute("role", "listbox");
    const list = document.createElement("div");
    list.className = "tht-dropdown-list tui-scroll";
    const renderOptions = /* @__PURE__ */ __name(() => {
      list.innerHTML = "";
      const currentVal = getValue();
      const selectedSet = new Set(
        habit.type === "multiselect" ? Array.isArray(currentVal) ? currentVal : [] : typeof currentVal === "string" && currentVal ? [currentVal] : []
      );
      const options = habit.options || [];
      if (options.length === 0) {
        const empty = document.createElement("div");
        empty.className = "tht-empty-hint";
        empty.style.padding = "6px 8px";
        empty.textContent = "No options yet. Add one below.";
        list.appendChild(empty);
      }
      for (const opt of options) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tht-dropdown-item";
        if (selectedSet.has(opt.id)) btn.classList.add("is-selected");
        const pill = document.createElement("span");
        pill.className = "tht-pill";
        pill.dataset.color = opt.color;
        pill.textContent = opt.label;
        const check = document.createElement("span");
        check.className = "tht-dropdown-check";
        check.textContent = "\u2713";
        btn.append(pill, check);
        btn.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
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
        });
        list.appendChild(btn);
      }
    }, "renderOptions");
    const addRow = document.createElement("div");
    addRow.className = "tht-dropdown-add";
    const addInput = document.createElement("input");
    addInput.type = "text";
    addInput.className = "tht-dropdown-input";
    addInput.placeholder = "Add option\u2026";
    addInput.autocomplete = "off";
    const commitAdd = /* @__PURE__ */ __name(async () => {
      const label = addInput.value.trim();
      if (!label) return;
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
    }, "commitAdd");
    addInput.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        ev.stopPropagation();
        commitAdd();
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        closeActiveTrackerDropdown();
      }
    });
    addRow.appendChild(addInput);
    menu.append(list, addRow);
    document.body.appendChild(menu);
    renderOptions();
    const rect = triggerEl.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow >= menuRect.height + 10 ? rect.bottom + 4 : Math.max(8, rect.top - menuRect.height - 4);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - menuRect.width - 8);
    menu.style.top = `${Math.round(top)}px`;
    menu.style.left = `${Math.round(left)}px`;
    const onPointerDownOutside = /* @__PURE__ */ __name((ev) => {
      if (menu.contains(ev.target) || triggerEl.contains(ev.target)) return;
      closeActiveTrackerDropdown();
    }, "onPointerDownOutside");
    const onKeyDown = /* @__PURE__ */ __name((ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        closeActiveTrackerDropdown();
      }
    }, "onKeyDown");
    const onScroll = /* @__PURE__ */ __name((ev) => {
      if (menu.contains(ev.target)) return;
      closeActiveTrackerDropdown();
    }, "onScroll");
    document.addEventListener("pointerdown", onPointerDownOutside, true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("scroll", onScroll, true);
    activeDropdownCleanup = /* @__PURE__ */ __name(() => {
      document.removeEventListener("pointerdown", onPointerDownOutside, true);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("scroll", onScroll, true);
      menu.remove();
    }, "activeDropdownCleanup");
  }
  __name(openSelectDropdown, "openSelectDropdown");
  function createTrackerSection(opts) {
    const {
      recordGuid,
      catalog,
      collapsed,
      collapsedGroups,
      onToggleSection,
      onToggleGroup,
      onValueChange,
      onAddOption,
      onOpenManage
    } = opts;
    const values = { ...opts.values || {} };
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
    titleSpan.textContent = "Tracker";
    const badge = document.createElement("span");
    badge.className = "tht-badge";
    const refreshBadge = /* @__PURE__ */ __name(() => {
      const { done, total } = computeDayProgress(catalog, values);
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
    const emitChange = /* @__PURE__ */ __name((habitId, nextVal) => {
      values[habitId] = nextVal;
      refreshBadge();
      onValueChange(habitId, nextVal);
    }, "emitChange");
    const visibleGroups = getVisibleGroupsForDay(catalog, values);
    if (visibleGroups.length === 0) {
      const empty = document.createElement("div");
      empty.className = "tht-empty-hint";
      empty.textContent = "No active habits yet. Click the gear icon to add habits.";
      body.appendChild(empty);
    } else {
      for (const { group, habits } of visibleGroups) {
        const groupEl = document.createElement("div");
        groupEl.className = "tht-group";
        if (collapsedGroups.has(group.id)) groupEl.classList.add("is-collapsed");
        const groupBtn = document.createElement("button");
        groupBtn.type = "button";
        groupBtn.className = "tht-group-toggle";
        const gCaret = document.createElement("span");
        gCaret.className = "tht-caret";
        gCaret.setAttribute("aria-hidden", "true");
        const gIcon = document.createElement("span");
        gIcon.className = "tht-group-icon";
        gIcon.textContent = group.icon;
        const gName = document.createElement("span");
        gName.textContent = group.name;
        groupBtn.append(gCaret, gIcon, gName);
        groupBtn.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          groupEl.classList.toggle("is-collapsed");
          onToggleGroup(group.id);
        });
        const rowsEl = document.createElement("div");
        rowsEl.className = "tht-group-rows";
        for (const habit of habits) {
          rowsEl.appendChild(buildHabitRow(habit, values, emitChange, onAddOption));
        }
        groupEl.append(groupBtn, rowsEl);
        body.appendChild(groupEl);
      }
    }
    container.append(header, body);
    return container;
  }
  __name(createTrackerSection, "createTrackerSection");
  function buildHabitRow(habit, values, emitChange, onAddOption) {
    const row = document.createElement("div");
    row.className = "tht-row";
    if (!habit.active) row.classList.add("is-archived");
    const label = document.createElement("div");
    label.className = "tht-label";
    const icon = document.createElement("span");
    icon.className = "tht-habit-icon";
    icon.textContent = habit.icon;
    const name = document.createElement("span");
    name.className = "tht-habit-name";
    name.textContent = habit.name;
    name.title = habit.name;
    label.append(icon, name);
    if (!habit.active) {
      const archived = document.createElement("span");
      archived.className = "tht-archived-tag";
      archived.textContent = "archived";
      label.appendChild(archived);
    }
    const control = document.createElement("div");
    control.className = "tht-control";
    if (habit.type === "checkbox") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tht-check";
      btn.setAttribute("role", "checkbox");
      const isChecked = values[habit.id] === true;
      btn.classList.toggle("is-checked", isChecked);
      btn.setAttribute("aria-checked", String(isChecked));
      btn.setAttribute("aria-label", habit.name);
      btn.innerHTML = CHECK_SVG;
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const next = values[habit.id] !== true;
        btn.classList.toggle("is-checked", next);
        btn.setAttribute("aria-checked", String(next));
        emitChange(habit.id, next);
      });
      control.appendChild(btn);
    } else if (habit.type === "number") {
      const wrap = document.createElement("div");
      wrap.className = "tht-num-wrap";
      const input = document.createElement("input");
      input.type = "number";
      input.min = "0";
      input.step = "1";
      input.className = "tht-num-input";
      const initialNum = typeof values[habit.id] === "number" ? values[habit.id] : 0;
      input.value = String(initialNum);
      input.setAttribute("aria-label", habit.name);
      let numTimer = null;
      const commitNumber = /* @__PURE__ */ __name((val) => {
        const parsed = Number(val);
        const clean = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
        emitChange(habit.id, clean > 0 ? clean : void 0);
      }, "commitNumber");
      input.addEventListener("input", () => {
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
      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "tht-num-step";
      decBtn.textContent = "\u2212";
      decBtn.title = "Decrease";
      decBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const cur = Number(input.value) || 0;
        const next = Math.max(0, cur - 1);
        input.value = String(next);
        commitNumber(next);
      });
      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.className = "tht-num-step";
      incBtn.textContent = "+";
      incBtn.title = "Increase";
      incBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const cur = Number(input.value) || 0;
        const next = cur + 1;
        input.value = String(next);
        commitNumber(next);
      });
      wrap.append(input, decBtn, incBtn);
      control.appendChild(wrap);
    } else if (habit.type === "select" || habit.type === "multiselect") {
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "tht-select-trigger";
      const removeOption = /* @__PURE__ */ __name((optId) => {
        if (habit.type === "multiselect") {
          const cur = Array.isArray(values[habit.id]) ? values[habit.id] : [];
          const nextVal = cur.filter((id) => id !== optId);
          emitChange(habit.id, nextVal);
          renderSelectTriggerContent(trigger, habit, nextVal, removeOption);
        } else {
          emitChange(habit.id, "");
          renderSelectTriggerContent(trigger, habit, "", removeOption);
        }
      }, "removeOption");
      renderSelectTriggerContent(trigger, habit, values[habit.id], removeOption);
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
          }, "onChangeValue"),
          onAddOption
        });
      });
      control.appendChild(trigger);
    } else {
      const input = document.createElement("input");
      input.type = "text";
      input.className = "tht-text-input";
      input.placeholder = "Enter text";
      input.value = typeof values[habit.id] === "string" ? values[habit.id] : "";
      input.setAttribute("aria-label", habit.name);
      let txtTimer = null;
      input.addEventListener("input", () => {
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
        emitChange(habit.id, input.value);
      });
      input.addEventListener("keydown", (ev) => {
        ev.stopPropagation();
        if (ev.key === "Enter") input.blur();
      });
      control.appendChild(input);
    }
    row.append(label, control);
    return row;
  }
  __name(buildHabitRow, "buildHabitRow");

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
      onOpenManage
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
      empty.textContent = "No active periods yet. Click the gear icon to configure periods and activities.";
      body.appendChild(empty);
    } else {
      const rowsWrap = document.createElement("div");
      rowsWrap.className = "tht-group-rows";
      rowsWrap.style.paddingLeft = "6px";
      for (const period of periods) {
        const row = document.createElement("div");
        row.className = "tht-row";
        if (!period.active) row.classList.add("is-archived");
        const label = document.createElement("div");
        label.className = "tht-label";
        const icon = document.createElement("span");
        icon.className = "tht-habit-icon";
        icon.textContent = period.icon;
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
            }, "onAddOption")
          });
        });
        control.appendChild(trigger);
        row.append(label, control);
        rowsWrap.appendChild(row);
      }
      if (catalog?.activities?.showMemory !== false) {
        const memRow = document.createElement("div");
        memRow.className = "tht-row";
        const label = document.createElement("div");
        label.className = "tht-label";
        label.innerHTML = '<span class="tht-habit-icon">\u{1F39E}\uFE0F</span><span class="tht-habit-name">Memory</span>';
        const control = document.createElement("div");
        control.className = "tht-control";
        const input = document.createElement("input");
        input.type = "text";
        input.className = "tht-text-input";
        input.placeholder = "Enter text";
        input.value = typeof opts.memory === "string" ? opts.memory : "";
        input.setAttribute("aria-label", "Memory");
        let memTimer = null;
        input.addEventListener("input", () => {
          if (memTimer) clearTimeout(memTimer);
          memTimer = setTimeout(() => {
            memTimer = null;
            onMemoryChange(input.value);
          }, 250);
        });
        input.addEventListener("blur", () => {
          if (memTimer) {
            clearTimeout(memTimer);
            memTimer = null;
          }
          onMemoryChange(input.value);
        });
        input.addEventListener("keydown", (ev) => {
          ev.stopPropagation();
          if (ev.key === "Enter") input.blur();
        });
        control.appendChild(input);
        memRow.append(label, control);
        rowsWrap.appendChild(memRow);
      }
      body.appendChild(rowsWrap);
    }
    container.append(header, body);
    return container;
  }
  __name(createActivitiesSection, "createActivitiesSection");

  // shared/thymer-ui/styles.js
  var STYLE_ELEMENT_ID = "thymer-shared-ui-styles-v1";
  function buildThymerUICSS() {
    return (
      /* css */
      `
		/* ====== Shared Backdrop ====== */
		.tui-backdrop {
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
			animation: tui-fade-in 95ms ease-out;
		}

		@keyframes tui-fade-in {
			from { opacity: 0; }
			to { opacity: 1; }
		}

		/* ====== 2-Column Settings Shell (Thymer Native Settings Pattern) ====== */
		.tui-settings-shell {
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

		.tui-settings-nav {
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

		.tui-settings-brand {
			display: flex;
			align-items: center;
			gap: 8px;
			font-size: 15px;
			font-weight: 600;
			padding: 2px 6px 12px;
			color: var(--text-default);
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
			box-shadow: var(--input-border-shadow, none);
		}
		.tui-settings-search::placeholder {
			color: var(--text-muted);
		}

		.tui-nav-group {
			font-size: 11px;
			font-weight: 500;
			color: var(--text-muted);
			padding: 8px 8px 4px;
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

		.tui-settings-main {
			flex: 1;
			min-width: 0;
			display: flex;
			flex-direction: column;
			position: relative;
			background: var(--panel-bg-color, var(--cards-bg));
		}

		.tui-close-btn {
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
		.tui-close-btn:hover {
			background: var(--cards-hover-bg, var(--sidebar-bg-hover, color-mix(in srgb, var(--text-default) 8%, transparent)));
			color: var(--text-default);
		}

		.tui-settings-scroll {
			flex: 1;
			overflow-y: auto;
			padding: 24px 28px 20px;
			box-sizing: border-box;
		}

		.tui-settings-foot {
			display: flex;
			align-items: center;
			justify-content: flex-end;
			gap: 10px;
			padding: 12px 24px 16px;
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
			background: var(--panel-bg-color, var(--cards-bg, #1e1e22));
			border: 1px solid var(--divider-color, var(--cards-border-color, rgba(255, 255, 255, 0.14)));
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
			font-size: 20px;
			font-weight: 600;
			margin: 0 0 6px;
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
			padding: 7px 10px;
			border-radius: var(--radius-normal, 3px);
			border: var(--input-border, 1px solid var(--thin-divider-color, var(--divider-color)));
			background: var(--input-bg-color, var(--cards-bg));
			color: var(--input-fg-color, var(--text-default));
			accent-color: var(--color-primary-500);
			font-family: inherit;
			font-size: 13px;
			outline: none;
			box-sizing: border-box;
			user-select: text;
			-webkit-user-select: text;
		}

		.tui-select option {
			background: var(--cmdpal-bg-color, var(--panel-bg-color, #1e1e22));
			color: var(--text-default, #ffffff);
		}

		.tui-select option:checked {
			background: var(--cmdpal-selected-bg-color, var(--color-primary-600));
			color: var(--cmdpal-selected-fg-color, #ffffff);
		}

		.tui-input.tui-mono {
			font-family: var(--font-mono, ui-monospace, monospace);
			font-size: 12.5px;
		}

		.tui-input:focus,
		.tui-select:focus {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
			box-shadow: var(--input-border-shadow, none);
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
			padding: 6px 12px;
			border-radius: var(--button-radius, var(--radius-normal, 5px));
			border: 1px solid var(--divider-color, var(--cards-border-color));
			background: var(--cards-bg, transparent);
			color: var(--text-default);
			font-family: inherit;
			font-size: 12.5px;
			font-weight: 500;
			cursor: pointer;
			white-space: nowrap;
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
			min-height: 290px;
		}
		.tui-code-editor:focus-within {
			border: var(--input-border-focus, 1px solid var(--color-primary-500));
		}
		.tui-code-gutter {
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
		.tui-code-textarea {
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

		/* ====== Mobile Responsive (<= 640px) ====== */
		@media (max-width: 640px) {
			.tui-backdrop {
				padding: 12px;
			}
			.tui-settings-shell {
				flex-direction: column;
				width: 100%;
				max-width: 100%;
				height: 86vh;
				max-height: 86vh;
			}
			.tui-settings-nav {
				width: 100%;
				border-right: none;
				border-bottom: 1px solid var(--sidebar-divider-color, var(--divider-color));
				padding: 12px 12px 8px;
				max-height: 36%;
			}
			.tui-settings-brand {
				padding: 0 4px 8px;
			}
			.tui-settings-search {
				margin-bottom: 8px;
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
				padding: 5px 9px;
				font-size: 12px;
			}
			.tui-settings-scroll {
				padding: 16px 16px 14px;
			}
			.tui-option-grid {
				grid-template-columns: 1fr;
			}
			.tui-row {
				flex-wrap: wrap;
			}
			.tui-settings-foot {
				padding: 10px 16px 12px;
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
  function createRadioGroup({ title, description = "", value, options, onChange }) {
    const block = document.createElement("div");
    block.className = "tui-field-block";
    const label = document.createElement("div");
    label.className = "tui-field-label";
    label.textContent = title;
    block.appendChild(label);
    const grid = document.createElement("div");
    grid.className = "tui-option-grid";
    for (const opt of options) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tui-option-card${value === opt.value ? " tui-option-active" : ""}`;
      btn.innerHTML = `<span class="tui-radio-dot"></span><span>${escapeHtml(opt.label)}</span>`;
      btn.addEventListener("click", () => onChange(opt.value));
      grid.appendChild(btn);
    }
    block.appendChild(grid);
    if (description) {
      const desc = document.createElement("div");
      desc.className = "tui-page-desc";
      desc.style.marginTop = "8px";
      desc.style.marginBottom = "0";
      desc.textContent = description;
      block.appendChild(desc);
    }
    return block;
  }
  __name(createRadioGroup, "createRadioGroup");
  function createEmptyHint(text) {
    const el = document.createElement("div");
    el.className = "tui-empty-hint";
    el.textContent = text;
    return el;
  }
  __name(createEmptyHint, "createEmptyHint");
  function createButton({ label, variant = "default", onClick, title, disabled = false }) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = variant === "primary" ? "tui-btn tui-btn-primary" : variant === "ghost" ? "tui-btn tui-btn-ghost" : "tui-btn";
    btn.textContent = label;
    if (title) btn.title = title;
    if (disabled) btn.disabled = true;
    if (typeof onClick === "function") btn.addEventListener("click", onClick);
    return btn;
  }
  __name(createButton, "createButton");

  // shared/thymer-ui/settings-shell.js
  function openSettingsModal(opts) {
    ensureThymerUIStyles(opts.ui);
    let activeTab = opts.initialTab || opts.navItems?.[0]?.id || "";
    let searchQuery = "";
    let closed = false;
    const backdrop = document.createElement("div");
    backdrop.className = opts.backdropClass ? `tui-backdrop ${opts.backdropClass}` : "tui-backdrop";
    const shell = document.createElement("div");
    shell.className = "tui-settings-shell";
    shell.setAttribute("role", "dialog");
    shell.setAttribute("aria-modal", "true");
    shell.setAttribute("aria-label", opts.title);
    backdrop.appendChild(shell);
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
    if (opts.footerNote) {
      const note = document.createElement("span");
      note.className = "tui-settings-foot-note";
      note.textContent = opts.footerNote;
      footer.appendChild(note);
    }
    const close = /* @__PURE__ */ __name(() => {
      if (closed) return;
      closed = true;
      document.removeEventListener("keydown", onKeyDown, true);
      backdrop.remove();
      opts.onClose?.();
    }, "close");
    const renderNav = /* @__PURE__ */ __name(() => {
      navList.innerHTML = "";
      const q = searchQuery.trim().toLowerCase();
      const filtered = (opts.navItems || []).filter((item) => {
        if (!q) return true;
        const hay = `${item.label || ""} ${item.group || ""} ${item.keywords || ""}`.toLowerCase();
        return hay.includes(q);
      });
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
    const ctx = {
      setTab: /* @__PURE__ */ __name((id) => {
        activeTab = id;
        rerender();
      }, "setTab"),
      rerender: /* @__PURE__ */ __name(() => rerender(), "rerender"),
      close
    };
    const rerender = /* @__PURE__ */ __name(() => {
      renderNav();
      scrollPane.innerHTML = "";
      opts.renderPage(activeTab, scrollPane, ctx);
    }, "rerender");
    for (const act of opts.footerActions || []) {
      footer.appendChild(
        createButton({
          label: act.label,
          variant: act.variant || "default",
          onClick: /* @__PURE__ */ __name(() => act.onClick(ctx), "onClick")
        })
      );
    }
    closeBtn.addEventListener("click", close);
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value;
      renderNav();
    });
    backdrop.addEventListener("mousedown", (ev) => {
      if (ev.target === backdrop) close();
    });
    const onKeyDown = /* @__PURE__ */ __name((ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        close();
      }
    }, "onKeyDown");
    document.addEventListener("keydown", onKeyDown, true);
    mainCol.append(closeBtn, scrollPane);
    if (opts.footerNote || opts.footerActions && opts.footerActions.length > 0) {
      mainCol.appendChild(footer);
    }
    shell.append(navCol, mainCol);
    document.body.appendChild(backdrop);
    rerender();
    return {
      backdrop,
      close,
      rerender,
      setTab: ctx.setTab
    };
  }
  __name(openSettingsModal, "openSettingsModal");

  // plugins/habit-tracker/src/manage-modal.js
  var TYPE_LABELS = {
    checkbox: "Checkbox",
    number: "Number",
    select: "Select",
    multiselect: "Multi-select",
    text: "Text"
  };
  var activeModalHandle = null;
  function closeActiveManageModal() {
    if (activeModalHandle) {
      const h = activeModalHandle;
      activeModalHandle = null;
      h.close();
    }
  }
  __name(closeActiveManageModal, "closeActiveManageModal");
  function openManageHabitsModal({ catalog: initialCatalog, initialTab = "active", ui = null, onSaveCatalog }) {
    closeActiveManageModal();
    let catalog = initialCatalog;
    let editingHabitId = null;
    const navItems = [
      {
        id: "active",
        group: "Tracking",
        label: "Habits",
        icon: "ti-checklist",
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
        id: "groups",
        group: "Organization",
        label: "Groups",
        icon: "ti-folders",
        keywords: "groups categories goals tasks",
        badge: /* @__PURE__ */ __name(() => catalog.groups.length, "badge")
      },
      {
        id: "archived",
        group: "Organization",
        label: "Archived",
        icon: "ti-archive",
        keywords: "archived deactivated inactive history restore reactivate",
        badge: /* @__PURE__ */ __name(() => catalog.habits.filter((h) => !h.active).length, "badge")
      }
    ];
    let handle = null;
    const commitCatalog = /* @__PURE__ */ __name(async (next) => {
      catalog = next;
      await onSaveCatalog(catalog);
      handle?.rerender();
    }, "commitCatalog");
    const renderActiveTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Habits",
          "Add, edit, reorder, or deactivate habits tracked in your daily Journal. Renaming habits or options always preserves historical data."
        )
      );
      const editing = editingHabitId ? catalog.habits.find((h) => h.id === editingHabitId) : null;
      const form = document.createElement("div");
      form.className = "tui-section-card";
      const row1 = document.createElement("div");
      row1.className = "tui-row-wrap";
      const iconInput = document.createElement("input");
      iconInput.type = "text";
      iconInput.className = "tui-input";
      iconInput.style.flex = "0 0 52px";
      iconInput.style.textAlign = "center";
      iconInput.placeholder = "\u2728";
      iconInput.value = editing ? editing.icon : "";
      iconInput.title = "Icon or emoji";
      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.className = "tui-input";
      nameInput.placeholder = editing ? "Habit name" : "New habit name\u2026";
      nameInput.value = editing ? editing.name : "";
      const groupSelect = document.createElement("select");
      groupSelect.className = "tui-select";
      groupSelect.style.flex = "0 0 auto";
      for (const g of catalog.groups) {
        const opt = document.createElement("option");
        opt.value = g.id;
        opt.textContent = `${g.icon} ${g.name}`;
        if (editing && editing.groupId === g.id) opt.selected = true;
        groupSelect.appendChild(opt);
      }
      const typeSelect = document.createElement("select");
      typeSelect.className = "tui-select";
      typeSelect.style.flex = "0 0 auto";
      for (const t of HABIT_TYPES) {
        const opt = document.createElement("option");
        opt.value = t;
        opt.textContent = TYPE_LABELS[t];
        if (editing && editing.type === t) opt.selected = true;
        typeSelect.appendChild(opt);
      }
      if (editing) {
        typeSelect.disabled = true;
        typeSelect.title = "Habit type is locked to preserve history. To change type, deactivate this habit and create a new one.";
      }
      row1.append(iconInput, nameInput, groupSelect, typeSelect);
      const draftOptions = editing && Array.isArray(editing.options) ? editing.options.map((o) => ({ id: o.id, label: o.label, color: o.color })) : [];
      const optionsEditor = document.createElement("div");
      optionsEditor.className = "tht-options-editor";
      const optionsLabel = document.createElement("div");
      optionsLabel.className = "tht-options-label";
      optionsLabel.textContent = "Options (renaming keeps past history intact):";
      const optionRowsWrap = document.createElement("div");
      optionRowsWrap.className = "tht-options-editor";
      const renderOptionRows = /* @__PURE__ */ __name(() => {
        optionRowsWrap.innerHTML = "";
        for (let idx = 0; idx < draftOptions.length; idx++) {
          const opt = draftOptions[idx];
          const optRow = document.createElement("div");
          optRow.className = "tui-row";
          const lblIn = document.createElement("input");
          lblIn.type = "text";
          lblIn.className = "tui-input";
          lblIn.value = opt.label;
          lblIn.placeholder = "Option label";
          lblIn.addEventListener("input", () => {
            opt.label = lblIn.value;
          });
          const colorSel = document.createElement("select");
          colorSel.className = "tui-select";
          colorSel.style.flex = "0 0 100px";
          for (const c of OPTION_COLORS) {
            const co = document.createElement("option");
            co.value = c;
            co.textContent = c;
            if (opt.color === c) co.selected = true;
            colorSel.appendChild(co);
          }
          colorSel.addEventListener("change", () => {
            opt.color = colorSel.value;
          });
          const delBtn = createButton({
            label: "\u2715",
            title: "Remove option",
            onClick: /* @__PURE__ */ __name(() => {
              draftOptions.splice(idx, 1);
              renderOptionRows();
            }, "onClick")
          });
          optRow.append(lblIn, colorSel, delBtn);
          optionRowsWrap.appendChild(optRow);
        }
      }, "renderOptionRows");
      const addOptRow = document.createElement("div");
      addOptRow.className = "tui-row";
      const newOptInput = document.createElement("input");
      newOptInput.type = "text";
      newOptInput.className = "tui-input";
      newOptInput.placeholder = "Add option\u2026";
      const pushDraftOption = /* @__PURE__ */ __name(() => {
        const lbl = newOptInput.value.trim();
        if (!lbl) return;
        const id = generateUniqueId(lbl, draftOptions.map((o) => o.id), "opt");
        const color = OPTION_COLORS[draftOptions.length % OPTION_COLORS.length];
        draftOptions.push({ id, label: lbl, color });
        newOptInput.value = "";
        renderOptionRows();
        newOptInput.focus();
      }, "pushDraftOption");
      const addOptBtn = createButton({ label: "+ Option", onClick: pushDraftOption });
      newOptInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          ev.stopPropagation();
          pushDraftOption();
        }
      });
      addOptRow.append(newOptInput, addOptBtn);
      optionsEditor.append(optionsLabel, optionRowsWrap, addOptRow);
      renderOptionRows();
      const syncOptionsVisibility = /* @__PURE__ */ __name(() => {
        const needsOpts = typeSelect.value === "select" || typeSelect.value === "multiselect";
        optionsEditor.style.display = needsOpts ? "" : "none";
      }, "syncOptionsVisibility");
      syncOptionsVisibility();
      typeSelect.addEventListener("change", syncOptionsVisibility);
      const row2 = document.createElement("div");
      row2.className = "tui-row";
      const submitHabit = /* @__PURE__ */ __name(() => {
        const cleanName = nameInput.value.trim();
        if (!cleanName) {
          nameInput.focus();
          return;
        }
        if (newOptInput.value.trim()) pushDraftOption();
        const cleanOpts = draftOptions.map((o) => ({ id: o.id, label: String(o.label || "").trim(), color: o.color })).filter((o) => o.label.length > 0);
        const payload = {
          name: cleanName,
          icon: iconInput.value.trim() || "\u2022",
          groupId: groupSelect.value,
          type: editing ? editing.type : typeSelect.value,
          options: cleanOpts
        };
        if (editing) {
          editingHabitId = null;
          commitCatalog(updateHabit(catalog, editing.id, payload));
        } else {
          commitCatalog(addHabit(catalog, payload));
        }
      }, "submitHabit");
      const saveBtn = createButton({
        label: editing ? "Save Changes" : "+ Add Habit",
        variant: "primary",
        onClick: submitHabit
      });
      nameInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submitHabit();
        }
      });
      row2.appendChild(saveBtn);
      if (editing) {
        row2.appendChild(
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
      form.append(row1, optionsEditor, row2);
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
        gTitle.textContent = `${group.icon} ${group.name}`;
        list.appendChild(gTitle);
        for (let i = 0; i < groupHabits.length; i++) {
          const h = groupHabits[i];
          const item = document.createElement("div");
          item.className = "tui-list-item";
          const main = document.createElement("div");
          main.className = "tht-list-item-main";
          main.innerHTML = `<span class="tht-habit-icon">${escapeHtml(h.icon)}</span><span>${escapeHtml(h.name)}</span><span class="tht-type-chip">${TYPE_LABELS[h.type] || h.type}</span>`;
          const acts = document.createElement("div");
          acts.className = "tht-list-actions";
          acts.append(
            createButton({
              label: "\u2191",
              variant: "ghost",
              title: "Move up",
              disabled: i === 0,
              onClick: /* @__PURE__ */ __name(() => commitCatalog(reorderHabitInGroup(catalog, h.id, -1)), "onClick")
            }),
            createButton({
              label: "\u2193",
              variant: "ghost",
              title: "Move down",
              disabled: i === groupHabits.length - 1,
              onClick: /* @__PURE__ */ __name(() => commitCatalog(reorderHabitInGroup(catalog, h.id, 1)), "onClick")
            }),
            createButton({
              label: "Edit",
              onClick: /* @__PURE__ */ __name(() => {
                editingHabitId = h.id;
                handle?.rerender();
              }, "onClick")
            }),
            createButton({
              label: "Deactivate",
              onClick: /* @__PURE__ */ __name(() => {
                if (editingHabitId === h.id) editingHabitId = null;
                commitCatalog(setHabitActive(catalog, h.id, false));
              }, "onClick")
            })
          );
          item.append(main, acts);
          list.appendChild(item);
        }
      }
      pane.appendChild(list);
    }, "renderActiveTab");
    const renderActivitiesTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Activities",
          "Configure the periods of your day and the shared activity tags available across every period."
        )
      );
      pane.appendChild(
        createRadioGroup({
          title: "Daily Memory field",
          description: 'Displays a quick "Memory" text row at the bottom of the Activities section.',
          value: catalog.activities?.showMemory !== false,
          options: [
            { label: "Shown", value: true },
            { label: "Hidden", value: false }
          ],
          onChange: /* @__PURE__ */ __name((v) => commitCatalog(setActivitiesShowMemory(catalog, v)), "onChange")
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
      const pIcon = document.createElement("input");
      pIcon.type = "text";
      pIcon.className = "tui-input";
      pIcon.style.flex = "0 0 52px";
      pIcon.style.textAlign = "center";
      pIcon.placeholder = "\u{1F552}";
      const pName = document.createElement("input");
      pName.type = "text";
      pName.className = "tui-input";
      pName.placeholder = "New period (e.g. Afternoon, Late night)\u2026";
      const submitPeriod = /* @__PURE__ */ __name(() => {
        const clean = pName.value.trim();
        if (!clean) {
          pName.focus();
          return;
        }
        commitCatalog(addActivityPeriod(catalog, { name: clean, icon: pIcon.value.trim() || "\u{1F552}" }));
      }, "submitPeriod");
      pName.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submitPeriod();
        }
      });
      pRow.append(pIcon, pName, createButton({ label: "+ Add Period", variant: "primary", onClick: submitPeriod }));
      pForm.appendChild(pRow);
      pane.appendChild(pForm);
      const pList = document.createElement("div");
      pList.className = "tui-list";
      pList.style.marginBottom = "20px";
      const activePeriods = periods.filter((p) => p.active).sort((a, b) => a.order - b.order);
      const archivedPeriods = periods.filter((p) => !p.active);
      for (let i = 0; i < activePeriods.length; i++) {
        const p = activePeriods[i];
        const item = document.createElement("div");
        item.className = "tui-list-item";
        const ic = document.createElement("input");
        ic.type = "text";
        ic.className = "tui-input";
        ic.style.flex = "0 0 52px";
        ic.style.textAlign = "center";
        ic.value = p.icon;
        const nm = document.createElement("input");
        nm.type = "text";
        nm.className = "tui-input";
        nm.value = p.name;
        item.append(
          ic,
          nm,
          createButton({ label: "\u2191", variant: "ghost", disabled: i === 0, onClick: /* @__PURE__ */ __name(() => commitCatalog(reorderActivityPeriod(catalog, p.id, -1)), "onClick") }),
          createButton({ label: "\u2193", variant: "ghost", disabled: i === activePeriods.length - 1, onClick: /* @__PURE__ */ __name(() => commitCatalog(reorderActivityPeriod(catalog, p.id, 1)), "onClick") }),
          createButton({ label: "Save", onClick: /* @__PURE__ */ __name(() => commitCatalog(updateActivityPeriod(catalog, p.id, { icon: ic.value, name: nm.value })), "onClick") }),
          createButton({ label: "Deactivate", onClick: /* @__PURE__ */ __name(() => commitCatalog(setActivityPeriodActive(catalog, p.id, false)), "onClick") })
        );
        pList.appendChild(item);
      }
      for (const p of archivedPeriods) {
        const item = document.createElement("div");
        item.className = "tui-list-item";
        const main = document.createElement("div");
        main.className = "tht-list-item-main";
        main.innerHTML = `<span class="tht-habit-icon">${escapeHtml(p.icon)}</span><span>${escapeHtml(p.name)}</span><span class="tht-type-chip">archived</span>`;
        item.append(main, createButton({ label: "Reactivate", onClick: /* @__PURE__ */ __name(() => commitCatalog(setActivityPeriodActive(catalog, p.id, true)), "onClick") }));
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
      const tLabel = document.createElement("input");
      tLabel.type = "text";
      tLabel.className = "tui-input";
      tLabel.placeholder = "New activity tag (e.g. Study, Coding, Gaming, Friends)\u2026";
      const tColor = document.createElement("select");
      tColor.className = "tui-select";
      tColor.style.flex = "0 0 100px";
      for (const c of OPTION_COLORS) {
        const co = document.createElement("option");
        co.value = c;
        co.textContent = c;
        tColor.appendChild(co);
      }
      const submitTag = /* @__PURE__ */ __name(() => {
        const clean = tLabel.value.trim();
        if (!clean) {
          tLabel.focus();
          return;
        }
        const { catalog: next } = addActivityTag(catalog, clean, tColor.value);
        commitCatalog(next);
      }, "submitTag");
      tLabel.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submitTag();
        }
      });
      tRow.append(tLabel, tColor, createButton({ label: "+ Add Tag", variant: "primary", onClick: submitTag }));
      tForm.appendChild(tRow);
      pane.appendChild(tForm);
      const tList = document.createElement("div");
      tList.className = "tui-list";
      for (const tag of tags) {
        const item = document.createElement("div");
        item.className = "tui-list-item";
        const lblIn = document.createElement("input");
        lblIn.type = "text";
        lblIn.className = "tui-input";
        lblIn.value = tag.label;
        const colSel = document.createElement("select");
        colSel.className = "tui-select";
        colSel.style.flex = "0 0 100px";
        for (const c of OPTION_COLORS) {
          const co = document.createElement("option");
          co.value = c;
          co.textContent = c;
          if (tag.color === c) co.selected = true;
          colSel.appendChild(co);
        }
        item.append(
          lblIn,
          colSel,
          createButton({ label: "Save", onClick: /* @__PURE__ */ __name(() => commitCatalog(updateActivityTag(catalog, tag.id, { label: lblIn.value, color: colSel.value })), "onClick") }),
          createButton({ label: tag.active === false ? "Reactivate" : "Deactivate", onClick: /* @__PURE__ */ __name(() => commitCatalog(updateActivityTag(catalog, tag.id, { active: tag.active === false })), "onClick") })
        );
        tList.appendChild(item);
      }
      pane.appendChild(tList);
    }, "renderActivitiesTab");
    const renderGroupsTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Groups",
          "Organize your habits into collapsible categories inside the Tracker section."
        )
      );
      const form = document.createElement("div");
      form.className = "tui-section-card";
      const row = document.createElement("div");
      row.className = "tui-row";
      const iconIn = document.createElement("input");
      iconIn.type = "text";
      iconIn.className = "tui-input";
      iconIn.style.flex = "0 0 52px";
      iconIn.style.textAlign = "center";
      iconIn.placeholder = "\u{1F4CC}";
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
        commitCatalog(addGroup(catalog, { name, icon: iconIn.value.trim() || "\u{1F4CC}" }));
      }, "submitGroup");
      nameIn.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submitGroup();
        }
      });
      row.append(iconIn, nameIn, createButton({ label: "+ Add Group", variant: "primary", onClick: submitGroup }));
      form.appendChild(row);
      pane.appendChild(form);
      const list = document.createElement("div");
      list.className = "tui-list";
      for (let i = 0; i < catalog.groups.length; i++) {
        const g = catalog.groups[i];
        const item = document.createElement("div");
        item.className = "tui-list-item";
        const gIcon = document.createElement("input");
        gIcon.type = "text";
        gIcon.className = "tui-input";
        gIcon.style.flex = "0 0 52px";
        gIcon.style.textAlign = "center";
        gIcon.value = g.icon;
        const gName = document.createElement("input");
        gName.type = "text";
        gName.className = "tui-input";
        gName.value = g.name;
        item.append(
          gIcon,
          gName,
          createButton({ label: "\u2191", variant: "ghost", title: "Move up", disabled: i === 0, onClick: /* @__PURE__ */ __name(() => commitCatalog(reorderGroup(catalog, g.id, -1)), "onClick") }),
          createButton({ label: "\u2193", variant: "ghost", title: "Move down", disabled: i === catalog.groups.length - 1, onClick: /* @__PURE__ */ __name(() => commitCatalog(reorderGroup(catalog, g.id, 1)), "onClick") }),
          createButton({ label: "Save", onClick: /* @__PURE__ */ __name(() => commitCatalog(updateGroup(catalog, g.id, { icon: gIcon.value, name: gName.value })), "onClick") })
        );
        list.appendChild(item);
      }
      pane.appendChild(list);
    }, "renderGroupsTab");
    const renderArchivedTab = /* @__PURE__ */ __name((pane) => {
      pane.appendChild(
        createPageHeader(
          "Archived Habits",
          "Deactivated habits are hidden from new days while preserving all past records in your Journal."
        )
      );
      const archived = catalog.habits.filter((h) => !h.active);
      if (archived.length === 0) {
        pane.appendChild(createEmptyHint("No deactivated habits yet."));
        return;
      }
      const list = document.createElement("div");
      list.className = "tui-list";
      for (const h of archived) {
        const item = document.createElement("div");
        item.className = "tui-list-item";
        const group = catalog.groups.find((g) => g.id === h.groupId);
        const meta = [TYPE_LABELS[h.type] || h.type, group?.name, h.archivedAt ? `archived ${h.archivedAt}` : null].filter(Boolean).join(" \xB7 ");
        const main = document.createElement("div");
        main.className = "tht-list-item-main";
        main.innerHTML = `<span class="tht-habit-icon">${escapeHtml(h.icon)}</span><span>${escapeHtml(h.name)}</span><span class="tht-type-chip">${escapeHtml(meta)}</span>`;
        item.append(
          main,
          createButton({ label: "Reactivate", onClick: /* @__PURE__ */ __name(() => commitCatalog(setHabitActive(catalog, h.id, true)), "onClick") })
        );
        list.appendChild(item);
      }
      pane.appendChild(list);
    }, "renderArchivedTab");
    handle = openSettingsModal({
      title: "Habit Tracker",
      iconClass: "ti-checklist",
      navItems,
      initialTab,
      searchPlaceholder: "Search tracker settings...",
      footerNote: "Changes are saved automatically and preserve all history.",
      footerActions: [
        {
          label: "Done",
          variant: "primary",
          onClick: /* @__PURE__ */ __name(({ close }) => close(), "onClick")
        }
      ],
      ui,
      onClose: /* @__PURE__ */ __name(() => {
        if (activeModalHandle === handle) activeModalHandle = null;
      }, "onClose"),
      renderPage: /* @__PURE__ */ __name((tabId, pane) => {
        if (tabId === "active") renderActiveTab(pane);
        else if (tabId === "activities") renderActivitiesTab(pane);
        else if (tabId === "groups") renderGroupsTab(pane);
        else renderArchivedTab(pane);
      }, "renderPage")
    });
    activeModalHandle = handle;
  }
  __name(openManageHabitsModal, "openManageHabitsModal");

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
      this._journalGuid = null;
      this._catalogVersion = 0;
      this._catalog = loadCatalog(this);
      this._collapsed = loadSectionCollapsed();
      this._activitiesCollapsed = loadActivitiesCollapsed();
      this._collapsedGroups = loadCollapsedGroups();
      this.ui.injectCSS(buildStyles());
      this._registerCommands();
      this._registerEvents();
      this._initJournal().then(() => {
        if (!this._unloaded) this._syncAllPanels(true);
      });
    }
    onUnload() {
      this._unloaded = true;
      closeActiveTrackerDropdown();
      closeActiveManageModal();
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
        document.querySelectorAll(".tht-container").forEach((el) => el.remove());
      }
    }
    async _initJournal() {
      this._journalCol = await findJournalCollection(this.data);
      this._journalGuid = this._journalCol?.getGuid?.() || null;
      if (this._journalCol) {
        await ensureTrackerField(this._journalCol);
      }
    }
    _registerCommands() {
      this._uiHandles.push(
        this.ui.addCommandPaletteCommand({
          label: "Habit Tracker: Settings",
          icon: "settings",
          onSelected: /* @__PURE__ */ __name(() => this._openManageModal("active"), "onSelected")
        })
      );
    }
    _registerEvents() {
      const scheduleSync = /* @__PURE__ */ __name(() => this._schedulePanelSync(0), "scheduleSync");
      this._eventIds.push(
        this.events.on("panel.navigated", scheduleSync),
        this.events.on("panel.focused", scheduleSync),
        this.events.on("reload", () => {
          this._catalog = loadCatalog(this);
          this._catalogVersion++;
          scheduleSync();
        }),
        this.events.on("record.updated", (ev) => {
          if (ev?.source?.isLocal) return;
          const rec = ev?.getRecord?.();
          if (!rec) return;
          if (this._isJournalRecord(rec)) {
            this._syncAllPanels(true);
          }
        })
      );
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
    _isJournalRecord(record, panelEl = null) {
      if (!record) return false;
      const col = record.collection;
      if (col && typeof col.isJournalPlugin === "function" && col.isJournalPlugin()) return true;
      if (this._journalGuid && col?.getGuid?.() === this._journalGuid) return true;
      if (panelEl && panelEl.querySelector?.(".upcoming-container")) return true;
      return false;
    }
    _findMountTarget(panelEl) {
      if (!panelEl) return null;
      const upcoming = panelEl.querySelector(".upcoming-container");
      if (upcoming && upcoming.parentElement) {
        return { parent: upcoming.parentElement, before: upcoming };
      }
      const editors = panelEl.querySelectorAll("listview-editor");
      for (const ed of editors) {
        if (!ed.closest(".id--auxiliary-listview") && ed.parentElement) {
          return { parent: ed.parentElement, before: ed };
        }
      }
      return null;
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
        const record = panel.getActiveRecord?.();
        const existingTracker = panelEl.querySelector(".tht-container:not(.tht-activities-container)");
        const existingActivities = panelEl.querySelector(".tht-activities-container");
        if (!record || !this._isJournalRecord(record, panelEl)) {
          if (existingTracker) existingTracker.remove();
          if (existingActivities) existingActivities.remove();
          continue;
        }
        const mount = this._findMountTarget(panelEl);
        if (!mount) {
          needsRetry = true;
          continue;
        }
        const verStr = String(this._catalogVersion);
        if (!forceRerender && existingTracker && existingActivities && existingTracker.dataset.recordGuid === record.guid && existingTracker.dataset.catalogVersion === verStr && existingTracker.parentElement === mount.parent && existingActivities.parentElement === mount.parent) {
          if (existingActivities.nextElementSibling !== mount.before) {
            mount.parent.insertBefore(existingActivities, mount.before);
          }
          if (existingTracker.nextElementSibling !== existingActivities) {
            mount.parent.insertBefore(existingTracker, existingActivities);
          }
          continue;
        }
        if (existingTracker) existingTracker.remove();
        if (existingActivities) existingActivities.remove();
        const dayEntry = readDayEntry(record);
        const trackerEl = createTrackerSection({
          recordGuid: record.guid,
          catalog: this._catalog,
          values: dayEntry.values,
          collapsed: this._collapsed,
          collapsedGroups: this._collapsedGroups,
          onToggleSection: /* @__PURE__ */ __name(() => this._toggleSection(false), "onToggleSection"),
          onToggleGroup: /* @__PURE__ */ __name((groupId) => this._toggleGroup(groupId), "onToggleGroup"),
          onValueChange: /* @__PURE__ */ __name((habitId, nextVal) => {
            const current = readDayEntry(record);
            current.values[habitId] = nextVal;
            writeDayEntry(record, current, this._journalCol);
          }, "onValueChange"),
          onAddOption: /* @__PURE__ */ __name(async (habitId, label) => {
            const { catalog: nextCatalog, option } = addOptionToHabit(this._catalog, habitId, label);
            if (!option) return null;
            this._catalog = nextCatalog;
            this._catalogVersion++;
            await saveCatalog(this, this._catalog);
            return option;
          }, "onAddOption"),
          onOpenManage: /* @__PURE__ */ __name(() => this._openManageModal("active"), "onOpenManage")
        });
        trackerEl.dataset.catalogVersion = verStr;
        const activitiesEl = createActivitiesSection({
          recordGuid: record.guid,
          catalog: this._catalog,
          activities: dayEntry.activities,
          memory: dayEntry.memory,
          collapsed: this._activitiesCollapsed,
          onToggleSection: /* @__PURE__ */ __name(() => this._toggleActivitiesSection(false), "onToggleSection"),
          onPeriodChange: /* @__PURE__ */ __name((periodId, tagIds) => {
            const current = readDayEntry(record);
            current.activities[periodId] = tagIds;
            writeDayEntry(record, current, this._journalCol);
          }, "onPeriodChange"),
          onMemoryChange: /* @__PURE__ */ __name((nextMemory) => {
            const current = readDayEntry(record);
            current.memory = nextMemory;
            writeDayEntry(record, current, this._journalCol);
          }, "onMemoryChange"),
          onAddActivityTag: /* @__PURE__ */ __name(async (label) => {
            const { catalog: nextCatalog, tag } = addActivityTag(this._catalog, label);
            if (!tag) return null;
            this._catalog = nextCatalog;
            this._catalogVersion++;
            await saveCatalog(this, this._catalog);
            return tag;
          }, "onAddActivityTag"),
          onOpenManage: /* @__PURE__ */ __name(() => this._openManageModal("activities"), "onOpenManage")
        });
        activitiesEl.dataset.catalogVersion = verStr;
        mount.parent.insertBefore(trackerEl, mount.before);
        mount.parent.insertBefore(activitiesEl, mount.before);
      }
      return needsRetry;
    }
    _toggleSection(syncDom = true) {
      this._collapsed = !this._collapsed;
      saveSectionCollapsed(this._collapsed);
      if (syncDom && typeof document !== "undefined") {
        document.querySelectorAll(".tht-container:not(.tht-activities-container)").forEach((el) => {
          el.classList.toggle("is-collapsed", this._collapsed);
        });
      }
    }
    _toggleActivitiesSection(syncDom = true) {
      this._activitiesCollapsed = !this._activitiesCollapsed;
      saveActivitiesCollapsed(this._activitiesCollapsed);
      if (syncDom && typeof document !== "undefined") {
        document.querySelectorAll(".tht-activities-container").forEach((el) => {
          el.classList.toggle("is-collapsed", this._activitiesCollapsed);
        });
      }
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
      closeActiveTrackerDropdown();
      openManageHabitsModal({
        catalog: this._catalog,
        initialTab,
        ui: this.ui,
        onSaveCatalog: /* @__PURE__ */ __name(async (nextCatalog) => {
          this._catalog = nextCatalog;
          this._catalogVersion++;
          await saveCatalog(this, this._catalog);
          this._syncAllPanels(true);
        }, "onSaveCatalog")
      });
    }
  };
  return __toCommonJS(plugin_exports);
})();
