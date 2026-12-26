import test from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import path from "node:path";

const registry = new Map();

globalThis.HTMLElement = class {
  attachShadow() {
    this.shadowRoot = {};
    return this.shadowRoot;
  }
  dispatchEvent() {}
};

globalThis.CustomEvent = class {
  constructor(type, options = {}) {
    this.type = type;
    this.detail = options.detail;
  }
};

globalThis.window = {
  customCards: [],
  addEventListener() {},
  removeEventListener() {},
  visualViewport: {
    addEventListener() {},
    removeEventListener() {},
  },
  innerWidth: 1280,
  innerHeight: 720,
};

globalThis.document = {
  addEventListener() {},
  removeEventListener() {},
  documentElement: {
    clientWidth: 1280,
    clientHeight: 720,
  },
  createElement(name) {
    const ctor = registry.get(name);
    return ctor ? new ctor() : { tagName: name.toUpperCase() };
  },
};

globalThis.customElements = {
  define(name, ctor) {
    registry.set(name, ctor);
  },
  get(name) {
    return registry.get(name);
  },
};

const moduleUrl = pathToFileURL(
  path.resolve("custom_components/maintenance_tracker/static/maintenance-tracker-manager.js"),
);
await import(moduleUrl.href);

const MaintenanceTrackerManager = registry.get("maintenance-tracker-manager");
const MaintenanceTrackerManagerEditor = registry.get("maintenance-tracker-manager-editor");

test("tracker handle prefers slug and falls back to id", () => {
  const manager = new MaintenanceTrackerManager();
  assert.equal(manager._trackerHandle({ slug: "water_filter", id: "tracker_1" }), "water_filter");
  assert.equal(manager._trackerHandle({ id: "tracker_2" }), "tracker_2");
});

test("sortTrackers orders by urgency, then overdue, then title", () => {
  const manager = new MaintenanceTrackerManager();
  const trackers = [
    { id: "fresh_b", title: "B Task", days_since_done: 1, lifespan_days: 10, days_overdue: 0, days_remaining: 9 },
    { id: "overdue", title: "A Task", days_since_done: 11, lifespan_days: 10, days_overdue: 1, days_remaining: 0 },
    { id: "fresh_a", title: "A Task", days_since_done: 1, lifespan_days: 10, days_overdue: 0, days_remaining: 9 },
  ];
  const sorted = manager._sortTrackers(trackers);
  assert.deepEqual(sorted.map((item) => item.id), ["overdue", "fresh_a", "fresh_b"]);
});

test("delete and reset service calls use the public tracker field", async () => {
  const manager = new MaintenanceTrackerManager();
  const calls = [];
  manager._hass = {
    callService: async (domain, service, payload) => {
      calls.push({ domain, service, payload });
    },
  };
  manager._loadTrackers = async () => {};
  manager._render = () => {};
  manager._showToast = () => {};

  await manager._deleteTracker({ slug: "bedsheets", id: "tracker_1" });
  await manager._resetTracker({ slug: "bedsheets", id: "tracker_1", title: "Bedsheets" });

  assert.deepEqual(calls, [
    {
      domain: "maintenance_tracker",
      service: "delete_tracker",
      payload: { tracker: "bedsheets" },
    },
    {
      domain: "maintenance_tracker",
      service: "reset",
      payload: { tracker: "bedsheets" },
    },
  ]);
});

test("display strings follow Home Assistant selected language", () => {
  const manager = new MaintenanceTrackerManager();
  manager._hass = { selectedLanguage: "nl" };

  assert.equal(manager._t("reset"), "Resetten");
  assert.equal(manager._summaryText({ status: "due" }), "vandaag");
  assert.equal(manager._summaryText({ days_remaining: 14 }), "over 2 weken");
  assert.equal(manager._summaryText({ days_overdue: 1 }, { natural: true }), "gisteren");
});

test("Manager background strength applies in both modes and retains adaptive defaults", () => {
  const manager = new MaintenanceTrackerManager();
  const properties = new Map();
  manager.style = { setProperty: (name, value) => properties.set(name, value) };
  manager._ensureEventSubscription = () => {};
  manager._lastLoadedAt = Date.now();
  manager.hass = { themes: { darkMode: true } };
  assert.equal(properties.get("--mt-manager-tint-base"), "color-mix(in srgb, var(--mt-surface-base) 92%, var(--primary-text-color) 8%)");
  assert.equal(properties.get("--mt-manager-tint-strength"), "50%");
  manager._render = () => {};
  manager.setConfig({ mode: "manager", manager_background_strength: 50 });
  assert.equal(properties.get("--mt-manager-tint-strength"), "50%");
  manager.hass = { themes: { darkMode: false } };
  assert.equal(properties.get("--mt-manager-tint-base"), "var(--mt-surface-base)");
  assert.equal(properties.get("--mt-manager-tint-strength"), "50%");
  manager.setConfig({ mode: "manager", manager_background_strength: null });
  assert.equal(properties.get("--mt-manager-tint-strength"), "20%");
  manager.hass = { themes: { darkMode: true } };
  assert.equal(properties.get("--mt-manager-tint-strength"), "50%");
  assert.equal(MaintenanceTrackerManager.normalizeBackgroundStrength(90), 70);
  assert.equal(MaintenanceTrackerManager.normalizeBackgroundStrength(37), 35);
  assert.equal(MaintenanceTrackerManager.normalizeBackgroundStrength(null), 20);
  assert.equal(MaintenanceTrackerManager.normalizeBackgroundStrength(null, true), 50);
});

test("manager category bubbles filter the shared tracker list and prefill new trackers", () => {
  const manager = new MaintenanceTrackerManager();
  manager._config = { mode: "manager", selected_trackers: [] };
  manager._trackers = [
    { id: "pet_1", slug: "pet_1", category: "Pet" },
    { id: "pet_2", slug: "pet_2", category: "pet" },
    { id: "house", slug: "house", category: "Household" },
    { id: "other", slug: "other", category: "" },
  ];
  assert.deepEqual(manager._categoryOptions(), ["Household", "Pet"]);
  manager._activeCategory = "Pet";
  assert.deepEqual(manager._displayTrackers().map((item) => item.id), ["pet_1", "pet_2"]);
  manager._render = () => {};
  manager._openDialog("create");
  assert.equal(manager._dialog.tracker.category, "Pet");
  manager._activeCategory = "";
  assert.equal(manager._displayTrackers().length, 4);
});

test("Manager status totals show each present urgency level as a separate chip", () => {
  const manager = new MaintenanceTrackerManager();
  const markup = manager._headerSummary([
    { days_since_done: 11, lifespan_days: 10 },
    { days_since_done: 9, lifespan_days: 10 },
    { days_since_done: 2, lifespan_days: 10 },
  ]);
  assert.match(markup, /summary-critical[^>]*>.*<strong>1<\/strong> critical/);
  assert.match(markup, /summary-high[^>]*>.*<strong>1<\/strong> high/);
  assert.match(markup, /summary-low[^>]*>.*<strong>1<\/strong> low/);
  assert.doesNotMatch(markup, /summary-medium/);
});

test("Manager tracker urgency appears above its category", () => {
  const manager = new MaintenanceTrackerManager();
  const markup = manager._renderTracker({
    id: "filter", title: "Air Filter", category: "Home", days_since_done: 10, lifespan_days: 10,
  });
  assert.ok(markup.indexOf('class="tracker-state-chip"') < markup.indexOf('class="tracker-category"'));
  assert.match(markup, /tracker-labels[\s\S]*tracker-state-chip[\s\S]*tracker-category/);
});

test("compact Category option displays metadata without filtering trackers", () => {
  const manager = new MaintenanceTrackerManager();
  manager._trackers = [
    { id: "pet", slug: "pet", category: "Pet", days_remaining: 1 },
    { id: "home", slug: "home", category: "Home", days_remaining: 1 },
  ];
  manager._config = { mode: "compact", compact_count: 2, visibility_due_days: 3, visibility_overdue_days: 14, compact_show_category: false };
  manager._activeCategory = "Home";
  assert.deepEqual(manager._displayTrackers().map((item) => item.id), ["pet", "home"]);
  assert.doesNotMatch(manager._renderCompactTracker(manager._trackers[0]), /compact-category/);
  manager._config.compact_show_category = true;
  assert.match(manager._renderCompactTracker(manager._trackers[0]), /class="compact-category">Pet</);
});

test("a Manager card can pin one category without changing shared tracker data", () => {
  const manager = new MaintenanceTrackerManager();
  manager._config = { mode: "manager", selected_trackers: ["indoor"], manager_category: "Outdoor" };
  manager._trackers = [
    { id: "outdoor", category: "outdoor" },
    { id: "indoor", category: "Household" },
  ];
  assert.deepEqual(manager._displayTrackers().map((item) => item.id), ["outdoor"]);
  manager._render = () => {};
  manager._openDialog("create");
  assert.equal(manager._dialog.tracker.category, "Outdoor");
  assert.equal(manager._trackers.length, 2);
});

test("the editor only presents controls relevant to the selected display mode", () => {
  const editor = new MaintenanceTrackerManagerEditor();
  editor.shadowRoot = { innerHTML: "" };
  editor._bindEditorControls = () => {};
  editor._config = { mode: "manager", manager_category: "Outdoor", manager_show_title_icon: false };
  editor._render();
  assert.match(editor.shadowRoot.innerHTML, /This card automatically shows every tracker/);
  assert.match(editor.shadowRoot.innerHTML, /id="manager-style"/);
  assert.match(editor.shadowRoot.innerHTML, /data-manager-color="#1e88e5"/);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /id="manager-title"|id="manager-icon-search"/);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /id="compact-count"|id="compact-show-category"|data-slug=/);

  editor._config = { mode: "manager", manager_show_title_icon: true };
  editor._render();
  assert.match(editor.shadowRoot.innerHTML, /id="manager-title"/);
  assert.match(editor.shadowRoot.innerHTML, /id="manager-icon-search"/);
  assert.match(editor.shadowRoot.innerHTML, /id="manager-style"/);

  editor._config = { mode: "manager", manager_style: "background", manager_color: "#1e88e5", manager_background_strength: 50 };
  editor._render();
  assert.match(editor.shadowRoot.innerHTML, /Background color strength/);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /Background color strength \(dark mode\)/);
  assert.match(editor.shadowRoot.innerHTML, /id="manager-background-strength"[^>]*value="50"/);
  assert.match(editor.shadowRoot.innerHTML, /id="manager-background-strength-reset"/);
  editor._config.manager_background_strength = null;
  editor._render();
  assert.match(editor.shadowRoot.innerHTML, /id="manager-background-strength"[^>]*value="20"/);
  assert.match(editor.shadowRoot.innerHTML, /id="manager-background-strength-reset"[^>]*disabled/);

  editor._config = { mode: "compact" };
  editor._render();
  assert.match(editor.shadowRoot.innerHTML, /id="compact-count"/);
  assert.match(editor.shadowRoot.innerHTML, /id="compact-show-category"/);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /id="manager-category"/);

  editor._config = { mode: "badge" };
  editor._render();
  assert.match(editor.shadowRoot.innerHTML, /id="compact-count"/);
  assert.doesNotMatch(editor.shadowRoot.innerHTML, /id="compact-show-category"/);
});
