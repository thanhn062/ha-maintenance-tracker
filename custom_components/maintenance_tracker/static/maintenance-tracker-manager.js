class MaintenanceTrackerManager extends HTMLElement {
  static getConfigElement() {
    return document.createElement("maintenance-tracker-manager-editor");
  }

  static getStubConfig() {
    return {
      mode: "manager",
      compact_count: 8,
      visibility_due_days: 3,
      visibility_overdue_days: 14,
      selected_trackers: [],
      manager_category: "",
      manager_title: "",
      manager_color: "",
      manager_style: "outline",
      manager_background_strength: null,
      manager_icon: "mdi:format-list-bulleted",
      manager_show_title_icon: false,
      compact_show_names: true,
      compact_show_age_lifespan: true,
      compact_show_summary: true,
      compact_show_notes: false,
      compact_show_urgency: false,
      compact_show_tile_background: true,
      compact_show_dial_background: false,
      compact_show_category: false,
    };
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._trackers = [];
    this._loading = false;
    this._error = "";
    this._dialog = null;
    this._refreshPending = false;
    this._suspendTrackerRefresh = false;
    this._lastLoadedAt = 0;
    this._loadIntervalMs = 60 * 60 * 1000;
    this._allIconOptions = null;
    this._allIconsPromise = null;
    this._compactResetArmedId = null;
    this._managerResetArmedId = null;
    this._managerDeleteArmedId = null;
    this._badgeResetArmedId = null;
    this._eventUnsubscribe = null;
    this._subscribedHass = null;
    this._preview = false;
    this._activeCategory = "";
    this._boundDocumentPointerHandler = this._handleDocumentPointer.bind(this);
    this._boundDialogViewportHandler = this._handleDialogViewportChange.bind(this);
  }

  static get ICON_OPTIONS() {
    return [
      "mdi:hammer-wrench",
      "mdi:bed",
      "mdi:curtains",
      "mdi:ceiling-light",
      "mdi:fan",
      "mdi:sofa",
      "mdi:vacuum",
      "mdi:washing-machine",
      "mdi:tshirt-crew",
      "mdi:shower",
      "mdi:toilet",
      "mdi:flower",
      "mdi:fridge-outline",
      "mdi:microwave",
      "mdi:air-purifier",
      "mdi:spray-bottle",
      "mdi:trash-can-outline",
      "mdi:calendar-check",
      "mdi:tools",
      "mdi:lightbulb",
      "mdi:lamp",
      "mdi:door-sliding",
      "mdi:window-open-variant",
      "mdi:desk",
      "mdi:toothbrush-paste",
      "mdi:paw",
      "mdi:leaf",
      "mdi:water",
      "mdi:home-heart",
      "mdi:broom",
      "mdi:car",
      "mdi:car-cog",
      "mdi:car-wrench"
    ];
  }

  static get MANAGER_COLORS() {
    return [
      { name: "Default", value: "" },
      { name: "Red", value: "#e53935", header: "#c62828" },
      { name: "Orange", value: "#ef6c00", header: "#a84800" },
      { name: "Amber", value: "#ffb300", header: "#805600" },
      { name: "Green", value: "#43a047", header: "#2e7d32" },
      { name: "Teal", value: "#2a9d8f", header: "#00796b" },
      { name: "Blue", value: "#1e88e5", header: "#1565c0" },
      { name: "Purple", value: "#8e24aa", header: "#7b1fa2" },
      { name: "Gray", value: "#78909c", header: "#455a64" },
    ];
  }

  static normalizeBackgroundStrength(value, darkMode = false) {
    const defaultStrength = darkMode ? 50 : 20;
    if (value === null || value === undefined || value === "") return defaultStrength;
    const strength = Number(value);
    return Number.isFinite(strength) ? Math.max(10, Math.min(70, Math.round(strength / 5) * 5)) : defaultStrength;
  }

  static get ICON_SEARCH_ALIASES() {
    return {
      "mdi:hammer-wrench": ["maintenance", "repair", "fix", "tools", "service"],
      "mdi:bed": ["bedsheet", "sheet", "sheets", "linen", "blanket", "pillow", "mattress", "bedding"],
      "mdi:curtains": ["curtain", "blinds", "drapes", "shade", "window treatment"],
      "mdi:ceiling-light": ["light", "lamp", "bulb", "fixture"],
      "mdi:fan": ["cooling", "air", "circulate", "vent"],
      "mdi:sofa": ["couch", "living room", "seat"],
      "mdi:vacuum": ["clean", "cleaning", "floor", "carpet", "dust"],
      "mdi:washing-machine": ["laundry", "wash", "washer", "clothes"],
      "mdi:tshirt-crew": ["clothes", "wardrobe", "shirt", "fabric"],
      "mdi:shower": ["bathroom", "bath", "rinse"],
      "mdi:toilet": ["bathroom", "restroom", "wc"],
      "mdi:flower": ["plant", "garden", "bloom"],
      "mdi:fridge-outline": ["refrigerator", "kitchen", "cooling"],
      "mdi:microwave": ["kitchen", "appliance", "oven"],
      "mdi:air-purifier": ["filter", "air", "purifier", "purify"],
      "mdi:spray-bottle": ["clean", "cleaning", "spray", "bottle"],
      "mdi:trash-can-outline": ["trash", "garbage", "bin", "waste", "recycle"],
      "mdi:calendar-check": ["schedule", "due", "date", "plan", "reminder"],
      "mdi:tools": ["toolbox", "gear", "equipment"],
      "mdi:lightbulb": ["light", "bulb", "lamp", "lighting"],
      "mdi:lamp": ["light", "bedside", "lighting"],
      "mdi:door-sliding": ["door", "entry", "patio"],
      "mdi:window-open-variant": ["window", "glass", "screen"],
      "mdi:desk": ["office", "computer", "pc", "workstation", "table"],
      "mdi:toothbrush-paste": ["toothbrush", "toothpaste", "dental", "teeth", "bathroom"],
      "mdi:paw": ["pet", "dog", "cat", "animal", "litter"],
      "mdi:leaf": ["plant", "green", "garden", "foliage"],
      "mdi:water": ["humidifier", "water", "tank", "refill"],
      "mdi:home-heart": ["home", "house", "care"],
      "mdi:broom": ["sweep", "sweeping", "clean", "cleaning", "floor"],
      "mdi:car": ["vehicle", "auto", "automobile", "sedan"],
      "mdi:car-cog": ["vehicle", "auto", "maintenance", "service", "repair"],
      "mdi:car-wrench": ["vehicle", "auto", "maintenance", "service", "repair", "fix"],
    };
  }

  static get ICON_GROUPS() {
    return [
      {
        label: "Cleaning",
        icons: [
          "mdi:vacuum",
          "mdi:broom",
          "mdi:spray-bottle",
          "mdi:trash-can-outline",
          "mdi:shower",
          "mdi:toilet",
          "mdi:washing-machine",
        ],
      },
      {
        label: "Bedroom",
        icons: [
          "mdi:bed",
          "mdi:curtains",
          "mdi:ceiling-light",
          "mdi:lamp",
          "mdi:tshirt-crew",
        ],
      },
      {
        label: "Home",
        icons: [
          "mdi:hammer-wrench",
          "mdi:tools",
          "mdi:home-heart",
          "mdi:door-sliding",
          "mdi:window-open-variant",
          "mdi:desk",
          "mdi:sofa",
        ],
      },
      {
        label: "Kitchen",
        icons: [
          "mdi:fridge-outline",
          "mdi:microwave",
          "mdi:water",
          "mdi:calendar-check",
        ],
      },
      {
        label: "Air And Light",
        icons: [
          "mdi:fan",
          "mdi:air-purifier",
          "mdi:lightbulb",
          "mdi:ceiling-light",
        ],
      },
      {
        label: "Vehicle",
        icons: [
          "mdi:car",
          "mdi:car-cog",
          "mdi:car-wrench",
          "mdi:car-brake-fluid-level",
          "mdi:car-coolant-level",
        ],
      },
      {
        label: "Plants And Pets",
        icons: [
          "mdi:flower",
          "mdi:leaf",
          "mdi:paw",
        ],
      },
    ];
  }

  static get TRANSLATIONS() {
    return {
      en: {
        addTracker: "Add tracker",
        age: "Age",
        allIcons: "All Icons",
        badge: "Badge",
        cancel: "Cancel",
        category: "Category",
        close: "Close",
        commonIcons: "Common icons",
        compact: "Compact",
        compactDisplayOptions: "Compact display options",
        confirm: "Confirm",
        create: "Create",
        createPersistentNotifications: "Create persistent notifications",
        critical: "Critical",
        day: "day",
        days: "days",
        delete: "Delete",
        dialPreview: "Dial preview updates while you edit",
        displayItemCount: "Display item count",
        displayMode: "Display mode",
        dueToday: "Due today",
        edit: "Edit",
        editTracker: "Edit tracker",
        high: "High",
        icon: "Icon",
        inDuration: "in {duration}",
        lastDone: "Last done",
        lifespan: "Lifespan",
        lifespanDays: "Lifespan days",
        loadingTrackers: "Loading trackers...",
        low: "Low",
        manager: "Manager",
        managerCategory: "Category",
        managerTitle: "Manager title",
        managerColor: "Manager color",
        managerStyle: "Manager style",
        coloredOutline: "Colored outline",
        coloredBackground: "Colored background",
        backgroundColorStrength: "Background color strength",
        backgroundColorStrengthDefault: "Default: 20% light · 50% dark",
        managerIcon: "Manager icon",
        showManagerTitleIcon: "Manager title and icon",
        medium: "Medium",
        month: "month",
        months: "months",
        noTrackers: "No trackers yet. Add one to get started.",
        noCategoryTrackers: "No trackers in this category yet.",
        allCategories: "All",
        noVisibleTasks: "No tasks are due in the current visibility window.",
        notes: "Notes",
        notifications: "Notifications",
        notifyHour: "Notify hour",
        overdue: "{duration} overdue",
        passed: "{duration} passed",
        reset: "Reset",
        resetDone: "{title} reset.",
        save: "Save",
        searchIcons: "Search icons",
        sendDueNotifications: "Send due notifications",
        showAgeLifespan: "Age/lifespan",
        showCategory: "Category",
        showDialSurfaces: "Dial surfaces",
        showNames: "Names",
        showNotes: "Notes",
        showSummary: "Summary",
        showTileBackground: "Tile background",
        showUrgency: "Urgency",
        showWhenDueWithin: "Show when due within days",
        showWhileOverdue: "Show while overdue up to days",
        savingNotificationSettings: "Saving notification settings...",
        subtitle: "Circular dials for quick maintenance status at a glance",
        tapAgainReset: "Tap again to reset",
        tapAgainResetTitle: "Tap again to reset {title}",
        title: "Title",
        today: "today",
        tomorrow: "tomorrow",
        trackerTitle: "Tracker title",
        trackersToDisplay: "Trackers to display",
        categoryDisplayHelp: "This card automatically shows every tracker in the selected category, including new ones.",
        trackerDisplayHelp: "Leave all unchecked to use automatic ordering. Compact and badge modes show up to the Display item count after visibility filtering.",
        visibilityEmptyTitle: "Maintenance Task",
        visibility: "Visibility",
        week: "week",
        weeks: "weeks",
        year: "year",
        years: "years",
        yesterday: "yesterday",
      },
      nl: {
        addTracker: "Tracker toevoegen",
        age: "Leeftijd",
        allIcons: "Alle iconen",
        badge: "Badge",
        cancel: "Annuleren",
        category: "Categorie",
        close: "Sluiten",
        commonIcons: "Veelgebruikte iconen",
        compact: "Compact",
        compactDisplayOptions: "Compacte weergaveopties",
        confirm: "Bevestigen",
        create: "Maken",
        createPersistentNotifications: "Blijvende meldingen maken",
        critical: "Kritiek",
        day: "dag",
        days: "dagen",
        delete: "Verwijderen",
        dialPreview: "Voorbeeld wordt bijgewerkt tijdens het bewerken",
        displayItemCount: "Aantal items weergeven",
        displayMode: "Weergavemodus",
        dueToday: "Vandaag nodig",
        edit: "Bewerken",
        editTracker: "Tracker bewerken",
        high: "Hoog",
        icon: "Icoon",
        inDuration: "over {duration}",
        lastDone: "Laatst gedaan",
        lifespan: "Levensduur",
        lifespanDays: "Levensduur in dagen",
        loadingTrackers: "Trackers laden...",
        low: "Laag",
        manager: "Beheer",
        managerCategory: "Categorie",
        managerTitle: "Beheertitel",
        managerColor: "Beheerkleur",
        managerStyle: "Beheerstijl",
        coloredOutline: "Gekleurde rand",
        coloredBackground: "Gekleurde achtergrond",
        backgroundColorStrength: "Sterkte achtergrondkleur",
        backgroundColorStrengthDefault: "Standaard: 20% licht · 50% donker",
        managerIcon: "Beheerpictogram",
        showManagerTitleIcon: "Beheertitel en pictogram",
        medium: "Gemiddeld",
        month: "maand",
        months: "maanden",
        noTrackers: "Nog geen trackers. Voeg er een toe om te beginnen.",
        noCategoryTrackers: "Nog geen trackers in deze categorie.",
        allCategories: "Alles",
        noVisibleTasks: "Geen taken binnen het huidige zichtbaarheidsvenster.",
        notes: "Notities",
        notifications: "Meldingen",
        notifyHour: "Meldingstijd",
        overdue: "{duration} te laat",
        passed: "{duration} geleden",
        reset: "Resetten",
        resetDone: "{title} gereset.",
        save: "Opslaan",
        searchIcons: "Iconen zoeken",
        sendDueNotifications: "Meldingen sturen voor taken die nodig zijn",
        showAgeLifespan: "Leeftijd/levensduur",
        showCategory: "Categorie",
        showDialSurfaces: "Meteroppervlakken",
        showNames: "Namen",
        showNotes: "Notities",
        showSummary: "Samenvatting",
        showTileBackground: "Tegelachtergrond",
        showUrgency: "Urgentie",
        showWhenDueWithin: "Tonen als nodig binnen dagen",
        showWhileOverdue: "Te late taken tonen tot aantal dagen",
        savingNotificationSettings: "Meldingsinstellingen opslaan...",
        subtitle: "Ronde meters voor snel overzicht van onderhoud",
        tapAgainReset: "Tik opnieuw om te resetten",
        tapAgainResetTitle: "Tik opnieuw om {title} te resetten",
        title: "Titel",
        today: "vandaag",
        tomorrow: "morgen",
        trackerTitle: "Tracker titel",
        trackersToDisplay: "Trackers om te tonen",
        categoryDisplayHelp: "Deze kaart toont automatisch alle trackers in de gekozen categorie, ook nieuwe.",
        trackerDisplayHelp: "Laat alles uitgevinkt voor automatische volgorde. Compacte en badge-modi tonen tot het ingestelde aantal items na zichtbaarheidsfiltering.",
        visibilityEmptyTitle: "Onderhoudstaak",
        visibility: "Zichtbaarheid",
        week: "week",
        weeks: "weken",
        year: "jaar",
        years: "jaar",
        yesterday: "gisteren",
      },
    };
  }

  setConfig(config) {
    this._config = {
      mode: "manager",
      compact_count: 8,
      selected_trackers: [],
      manager_category: "",
      manager_title: "",
      manager_color: "",
      manager_style: "outline",
      manager_background_strength: null,
      manager_icon: "mdi:format-list-bulleted",
      manager_show_title_icon: false,
      compact_show_names: true,
      compact_show_age_lifespan: true,
      compact_show_summary: true,
      compact_show_notes: false,
      compact_show_urgency: false,
      compact_show_tile_background: true,
      compact_show_dial_background: false,
      compact_show_category: false,
      ...config,
    };
    this._updateManagerTint();
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._updateManagerTint();
    this._ensureEventSubscription();
    if (this._dialog && this._suspendTrackerRefresh) {
      return;
    }
    const shouldRefresh = !this._lastLoadedAt || (Date.now() - this._lastLoadedAt) >= this._loadIntervalMs;
    if (shouldRefresh && !this._refreshPending) {
      this._refreshPending = true;
      Promise.resolve().then(async () => {
        this._refreshPending = false;
        await this._loadTrackers();
      });
    }
  }

  _updateManagerTint() {
    const darkMode = this._hass?.themes?.darkMode === true;
    const tintBase = darkMode
      ? "color-mix(in srgb, var(--mt-surface-base) 92%, var(--primary-text-color) 8%)"
      : "var(--mt-surface-base)";
    this.style.setProperty("--mt-manager-tint-base", tintBase);
    this.style.setProperty("--mt-manager-tint-strength", `${MaintenanceTrackerManager.normalizeBackgroundStrength(this._config.manager_background_strength, darkMode)}%`);
  }

  _language() {
    const language = this._hass?.selectedLanguage || this._hass?.language || this._hass?.locale?.language || globalThis.navigator?.language || "en";
    return String(language || "en").toLowerCase().split("-")[0];
  }

  _t(key, replacements = {}) {
    const dictionaries = MaintenanceTrackerManager.TRANSLATIONS;
    const template = dictionaries[this._language()]?.[key] || dictionaries.en[key] || key;
    return template.replace(/\{(\w+)\}/g, (_match, name) => replacements[name] ?? "");
  }

  connectedCallback() {
    this._ensureEventSubscription();
    document.addEventListener("pointerdown", this._boundDocumentPointerHandler, true);
    window.addEventListener("resize", this._boundDialogViewportHandler);
    window.visualViewport?.addEventListener("resize", this._boundDialogViewportHandler);
    window.visualViewport?.addEventListener("scroll", this._boundDialogViewportHandler);
    this._render();
  }

  disconnectedCallback() {
    document.removeEventListener("pointerdown", this._boundDocumentPointerHandler, true);
    window.removeEventListener("resize", this._boundDialogViewportHandler);
    window.visualViewport?.removeEventListener("resize", this._boundDialogViewportHandler);
    window.visualViewport?.removeEventListener("scroll", this._boundDialogViewportHandler);
    this._teardownEventSubscription();
  }

  getCardSize() {
    return Math.max(3, Math.ceil((this._trackers?.length || 1) * 1.5));
  }

  get preview() {
    return this._preview;
  }

  set preview(value) {
    this._preview = value === true;
    this._render();
  }

  async _callWS(type, payload = {}) {
    return this._hass.callWS({ type, ...payload });
  }

  _ensureEventSubscription() {
    if (!this._hass?.connection) return;
    if (this._subscribedHass === this._hass && this._eventUnsubscribe) return;
    this._teardownEventSubscription();
    this._subscribedHass = this._hass;
    this._hass.connection.subscribeEvents(
      () => {
        this._lastLoadedAt = 0;
        this._loadTrackers();
      },
      "maintenance_tracker_updated",
    ).then((unsubscribe) => {
      if (this._subscribedHass !== this._hass) {
        unsubscribe?.();
        return;
      }
      this._eventUnsubscribe = unsubscribe;
    }).catch(() => {});
  }

  _teardownEventSubscription() {
    if (this._eventUnsubscribe) {
      this._eventUnsubscribe();
    }
    this._eventUnsubscribe = null;
    this._subscribedHass = null;
  }

  _showToast(message) {
    if (!message) return;
    this.dispatchEvent(new CustomEvent("hass-notification", {
      detail: { message },
      bubbles: true,
      composed: true,
    }));
  }

  async _loadTrackers() {
    if (!this._hass) return;
    const initialLoad = !this._trackers.length;
    this._loading = initialLoad;
    this._error = "";
    if (initialLoad) {
      this._render();
    }
    try {
      const result = await this._callWS("maintenance_tracker/list_trackers");
      this._trackers = this._sortTrackers(result.trackers || []);
      this._lastLoadedAt = Date.now();
    } catch (err) {
      this._error = err?.message || String(err);
    } finally {
      this._loading = false;
      this._render();
    }
  }

  _urgencyInfo(tracker) {
    const visual = Math.round(
      ((Number(tracker.days_since_done || 0) / Math.max(Number(tracker.lifespan_days || 1), 1)) * 100)
    );
    if (visual >= 100) {
      return {
        priority: 0,
        label: `🔴 ${this._t("critical")}`,
        color: "#ef4444",
        accent: "rgba(217,72,95,0.18)",
      };
    }
    if (visual >= 80) {
      return {
        priority: 1,
        label: `🟠 ${this._t("high")}`,
        color: "#f97316",
        accent: "rgba(239,131,84,0.20)",
      };
    }
    if (visual >= 60) {
      return {
        priority: 2,
        label: `🟡 ${this._t("medium")}`,
        color: "#eab308",
        accent: "rgba(233,196,106,0.20)",
      };
    }
    return {
      priority: 3,
      label: `🟢 ${this._t("low")}`,
      color: "#22c55e",
      accent: "rgba(42,157,143,0.18)",
    };
  }

  _headerSummary(trackers = this._trackers) {
    const counts = [0, 0, 0, 0];
    for (const tracker of trackers) {
      const priority = this._urgencyInfo(tracker).priority;
      counts[priority] = (counts[priority] || 0) + 1;
    }
    return counts.map((count, priority) => {
      if (!count) return "";
      const names = ["critical", "high", "medium", "low"];
      const name = names[priority];
      return `<span class="summary-item summary-${name}"><span class="summary-dot" aria-hidden="true"></span><strong>${count}</strong> ${this._t(name).toLowerCase()}</span>`;
    }).join("");
  }

  _displayTrackers() {
    const selected = Array.isArray(this._config.selected_trackers) ? this._config.selected_trackers : [];
    const selectedSet = new Set(selected.map((item) => `${item}`.trim().toLowerCase()).filter(Boolean));
    const fixedCategory = this._config.mode === "manager" && `${this._config.manager_category || ""}`.trim();
    let visible = selectedSet.size && !fixedCategory
      ? this._trackers.filter((tracker) => selectedSet.has(this._trackerHandle(tracker).toLowerCase()))
      : [...this._trackers];
    const category = this._config.mode === "manager" && this._config.manager_category
      ? `${this._config.manager_category}`.trim()
      : this._activeCategory;
    if (this._config.mode === "manager" && category) {
      visible = visible.filter((tracker) => `${tracker.category || ""}`.trim().toLocaleLowerCase() === category.toLocaleLowerCase());
    }
    if (this._config.mode === "compact" || this._config.mode === "badge") {
      const dueDays = Math.max(0, Number(this._config.visibility_due_days ?? 3));
      const overdueDays = Math.max(0, Number(this._config.visibility_overdue_days ?? 14));
      const filtered = visible.filter((tracker) => {
        const trackerOverdueDays = Math.max(0, Number(tracker.days_overdue || 0));
        if (trackerOverdueDays > 0) return trackerOverdueDays <= overdueDays;
        const daysRemaining = Math.max(0, Number(tracker.days_remaining || 0));
        return daysRemaining <= dueDays;
      });
      const compactCount = Math.max(1, Math.min(Number(this._config.compact_count || 8), 8));
      return filtered.slice(0, compactCount);
    }
    return visible;
  }

  _trackerHandle(tracker) {
    return `${tracker?.slug || tracker?.id || ""}`.trim();
  }

  _categoryFilterTrackers() {
    const selected = new Set((this._config.selected_trackers || []).map((item) => `${item}`.trim().toLowerCase()).filter(Boolean));
    return selected.size
      ? this._trackers.filter((tracker) => selected.has(this._trackerHandle(tracker).toLowerCase()))
      : this._trackers;
  }

  _categoryOptions() {
    const categories = new Map();
    for (const tracker of this._categoryFilterTrackers()) {
      const category = `${tracker.category || ""}`.trim();
      if (category && !categories.has(category.toLocaleLowerCase())) categories.set(category.toLocaleLowerCase(), category);
    }
    return [...categories.values()].sort((a, b) => a.localeCompare(b));
  }

  _escapeHtml(value) {
    return `${value}`.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
  }

  _sortTrackers(trackers) {
    return trackers
      .map((tracker, index) => ({
        tracker,
        index,
        priority: this._urgencyInfo(tracker).priority,
      }))
      .sort((left, right) => {
        if (left.priority !== right.priority) return left.priority - right.priority;
        const overdueDiff = (right.tracker.days_overdue || 0) - (left.tracker.days_overdue || 0);
        if (overdueDiff !== 0) return overdueDiff;
        const remainingDiff = (left.tracker.days_remaining || 0) - (right.tracker.days_remaining || 0);
        if (remainingDiff !== 0) return remainingDiff;
        const titleDiff = (left.tracker.title || "").localeCompare(right.tracker.title || "");
        if (titleDiff !== 0) return titleDiff;
        return left.index - right.index;
      })
      .map(({ tracker }) => tracker);
  }

  _summaryText(tracker, options = {}) {
    const natural = options.natural === true;
    const overdueDays = Number(tracker.days_overdue || 0);
    const daysRemaining = Math.max(Number(tracker.days_remaining || 0), 0);
    const useFriendlyUnits = options.friendlyUnits !== false;

    if (overdueDays > 0) {
      if (natural && overdueDays === 1) return this._t("yesterday");
      const overdueLabel = useFriendlyUnits
        ? this._formatFriendlyDuration(overdueDays)
        : this._formatDayCount(overdueDays);
      return this._t("overdue", { duration: overdueLabel });
    }
    if (tracker.status === "due") {
      return this._t("today");
    }
    if (natural && daysRemaining === 1) {
      return this._t("tomorrow");
    }
    const remainingLabel = useFriendlyUnits
      ? this._formatFriendlyDuration(daysRemaining)
      : this._formatDayCount(daysRemaining);
    return this._t("inDuration", { duration: remainingLabel });
  }

  _formatDayCount(days) {
    return `${days} ${this._t(days === 1 ? "day" : "days")}`;
  }

  _formatFriendlyDuration(days) {
    const value = Math.max(Number(days || 0), 0);
    if (value === 0) return `0 ${this._t("days")}`;
    const units = [];
    let remaining = value;

    const years = Math.floor(remaining / 365);
    if (years > 0) {
      units.push(`${years} ${this._t(years === 1 ? "year" : "years")}`);
      remaining -= years * 365;
    }

    const months = Math.floor(remaining / 30);
    if (months > 0) {
      units.push(`${months} ${this._t(months === 1 ? "month" : "months")}`);
      remaining -= months * 30;
    }

    const weeks = Math.floor(remaining / 7);
    if (weeks > 0) {
      units.push(`${weeks} ${this._t(weeks === 1 ? "week" : "weeks")}`);
      remaining -= weeks * 7;
    }

    if (remaining > 0 || units.length === 0) {
      units.push(this._formatDayCount(remaining));
    }

    return units.slice(0, 2).join(" ");
  }

  _openDialog(mode, tracker = null) {
    const localToday = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
    const trackerState = tracker
      ? { ...tracker }
      : {
          title: "",
          slug: "",
          icon: "mdi:hammer-wrench",
          lifespan_days: 7,
          last_done: localToday,
          notes: "",
          category: this._config.mode === "manager" && this._config.manager_category ? this._config.manager_category : this._activeCategory,
        };
    this._dialog = {
      mode,
      tracker: trackerState,
      iconQuery: tracker ? this._iconLabel(trackerState.icon || "mdi:hammer-wrench") : "",
      iconPickerOpen: false,
      iconPickerMode: "common",
      allIconsLoading: false,
    };
    this._suspendTrackerRefresh = true;
    this._render();
  }

  _closeDialog() {
    this._dialog = null;
    this._suspendTrackerRefresh = false;
    this._render();
  }

  _handleDialogViewportChange() {
    if (!this._dialog) return;
    if (this._isBubblePopupContext()) return;
    this._updateDialogBackdropBounds();
  }

  _composedParent(node) {
    if (!node) return null;
    return node.assignedSlot || node.parentNode || node.host || null;
  }

  _isBubblePopupContext() {
    for (let node = this; node; node = this._composedParent(node)) {
      if (!(node instanceof Element)) continue;
      if (
        node.classList?.contains("bubble-pop-up") ||
        node.classList?.contains("bubble-pop-up-background") ||
        node.classList?.contains("bubble-pop-up-container")
      ) {
        return true;
      }
    }
    return false;
  }

  _findDialogAnchorRect() {
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 0;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;

    for (let node = this; node; node = this._composedParent(node)) {
      if (!(node instanceof Element)) continue;
      if (node === this) continue;

      const tagName = node.tagName || "";
      const role = node.getAttribute?.("role") || "";
      const classList = node.classList;
      const rect = node.getBoundingClientRect?.();
      if (!rect || rect.width < 40 || rect.height < 40) continue;

      const style = window.getComputedStyle(node);
      const isDialogLike =
        role === "dialog" ||
        tagName === "HA-DIALOG" ||
        tagName === "DIALOG" ||
        classList?.contains("mdc-dialog") ||
        classList?.contains("mdc-dialog__surface") ||
        classList?.contains("dialog-surface") ||
        classList?.contains("bubble-pop-up");

      const isConstrainedFixed =
        style.position === "fixed" &&
        (rect.width < viewportWidth - 24 || rect.height < viewportHeight - 24);

      if (!isDialogLike && !isConstrainedFixed) continue;

      return {
        top: Math.max(0, rect.top),
        left: Math.max(0, rect.left),
        width: Math.max(0, rect.width),
        height: Math.max(0, rect.height),
      };
    }

    return null;
  }

  _updateDialogBackdropBounds() {
    const backdrop = this.shadowRoot?.querySelector(".dialog-backdrop");
    if (!backdrop) return;

    const rect = this._findDialogAnchorRect();
    if (!rect) {
      backdrop.style.removeProperty("--mt-dialog-top");
      backdrop.style.removeProperty("--mt-dialog-left");
      backdrop.style.removeProperty("--mt-dialog-width");
      backdrop.style.removeProperty("--mt-dialog-height");
      return;
    }

    backdrop.style.setProperty("--mt-dialog-top", `${rect.top}px`);
    backdrop.style.setProperty("--mt-dialog-left", `${rect.left}px`);
    backdrop.style.setProperty("--mt-dialog-width", `${rect.width}px`);
    backdrop.style.setProperty("--mt-dialog-height", `${rect.height}px`);
  }

  _slugify(value) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
  }

  _normalizeIconQuery(value) {
    return `${value || ""}`
      .trim()
      .toLowerCase()
      .replace(/^mdi:/, "")
      .replace(/[_-]+/g, " ");
  }

  _iconLabel(icon) {
    return `${icon || ""}`
      .trim()
      .toLowerCase()
      .replace(/^mdi:/, "")
      .replace(/[_-]+/g, " ");
  }

  _iconDisplayLabel(icon) {
    return this._iconLabel(icon).replace(/\b\w/g, (match) => match.toUpperCase());
  }

  async _ensureAllIconsLoaded() {
    if (Array.isArray(this._allIconOptions) && this._allIconOptions.length) {
      return this._allIconOptions;
    }
    if (this._allIconsPromise) {
      return this._allIconsPromise;
    }

    this._allIconsPromise = fetch(new URL("./mdi-icons.json", import.meta.url))
      .then((response) => {
        if (!response.ok) {
          throw new Error(`mdi icon catalog fetch failed: ${response.status}`);
        }
        return response.json();
      })
      .then((icons) => {
        const normalized = Array.isArray(icons)
          ? icons
            .map((icon) => `${icon || ""}`.trim())
            .filter(Boolean)
            .map((icon) => (icon.startsWith("mdi:") ? icon : `mdi:${icon}`))
          : [];
        this._allIconOptions = normalized.length ? normalized : MaintenanceTrackerManager.ICON_OPTIONS;
        return this._allIconOptions;
      })
      .catch(() => {
        this._allIconOptions = MaintenanceTrackerManager.ICON_OPTIONS;
        return this._allIconOptions;
      })
      .finally(() => {
        this._allIconsPromise = null;
      });

    return this._allIconsPromise;
  }

  _iconSearchTerms(icon) {
    const label = this._iconLabel(icon);
    const slug = label.replace(/\s+/g, "-");
    const compact = label.replace(/\s+/g, "");
    const aliases = MaintenanceTrackerManager.ICON_SEARCH_ALIASES[icon] || [];
    return [label, slug, compact, ...aliases.map((alias) => this._normalizeIconQuery(alias))];
  }

  _iconSearchWords(term) {
    return `${term || ""}`.split(/\s+/).filter(Boolean);
  }

  _fuzzyMatches(term, token) {
    if (!token) return true;
    if (!term) return false;
    if (term.includes(token)) return true;
    let index = 0;
    for (const char of term) {
      if (char === token[index]) index += 1;
      if (index === token.length) return true;
    }
    return false;
  }

  _matchTermScore(term, token) {
    if (!term || !token) return null;
    const words = this._iconSearchWords(term);
    if (term === token) return 0;
    if (words.includes(token)) return 1;
    if (term.startsWith(token)) return 2;
    if (words.some((word) => word.startsWith(token))) return 3;
    if (term.includes(token)) return 4;
    if (token.length >= 3 && this._fuzzyMatches(term, token)) return 6;
    return null;
  }

  _iconQueryScore(icon, query) {
    const cleaned = this._normalizeIconQuery(query);
    if (!cleaned) return 0;
    const tokens = cleaned.split(/\s+/).filter(Boolean);
    const terms = this._iconSearchTerms(icon);
    const label = this._iconLabel(icon);
    const labelWords = this._iconSearchWords(label);
    let score = 0;

    for (const token of tokens) {
      let best = null;
      for (const term of terms) {
        const termScore = this._matchTermScore(term, token);
        if (termScore == null) continue;
        if (best == null || termScore < best) best = termScore;
      }
      if (best == null) return null;
      score += best * 100;
    }

    if (label === cleaned) score -= 60;
    else if (labelWords.join(" ") === cleaned) score -= 40;
    else if (label.startsWith(cleaned)) score -= 20;
    else if (labelWords.some((word) => word.startsWith(cleaned))) score -= 10;

    score += labelWords.length;
    score += label.length / 100;
    return score;
  }

  _matchesIconQuery(icon, query) {
    return this._iconQueryScore(icon, query) != null;
  }

  _allIconMatches(query) {
    const icons = Array.isArray(this._allIconOptions) && this._allIconOptions.length
      ? this._allIconOptions
      : MaintenanceTrackerManager.ICON_OPTIONS;
    const cleaned = this._normalizeIconQuery(query);
    const matches = icons
      .map((icon, index) => ({ icon, index, score: this._iconQueryScore(icon, cleaned) }))
      .filter((entry) => entry.score != null)
      .sort((a, b) => {
        if (a.score !== b.score) return a.score - b.score;
        return a.index - b.index;
      })
      .map((entry) => entry.icon);
    if (cleaned) {
      return matches.slice(0, 240);
    }
    return matches.slice(0, 160);
  }

  _syncDialogTrackerFromForm() {
    if (!this._dialog || !this.shadowRoot) return;
    const titleInput = this.shadowRoot.querySelector('input[name="title"]');
    const lifespanInput = this.shadowRoot.querySelector('input[name="lifespan_days"]');
    const lastDoneInput = this.shadowRoot.querySelector('input[name="last_done"]');
    const categoryInput = this.shadowRoot.querySelector('input[name="category"]');
    const notesInput = this.shadowRoot.querySelector('textarea[name="notes"]');
    if (titleInput) this._dialog.tracker.title = titleInput.value;
    if (lifespanInput) this._dialog.tracker.lifespan_days = Number(lifespanInput.value || 7);
    if (lastDoneInput) this._dialog.tracker.last_done = lastDoneInput.value;
    if (categoryInput) this._dialog.tracker.category = categoryInput.value;
    if (notesInput) this._dialog.tracker.notes = notesInput.value;
  }

  _keepFieldVisible(field) {
    if (!field) return;
    const scrollIntoView = () => {
      field.scrollIntoView({
        block: "center",
        inline: "nearest",
        behavior: "smooth",
      });
    };
    requestAnimationFrame(() => {
      setTimeout(scrollIntoView, 120);
      setTimeout(scrollIntoView, 320);
    });
  }

  _bindDialogFieldFocus(field, { preventEnterSubmit = false } = {}) {
    if (!field) return;
    field.addEventListener("focus", () => {
      this._keepFieldVisible(field);
    });
    if (preventEnterSubmit) {
      field.addEventListener("keydown", (event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        event.stopPropagation();
      });
    }
  }

  _rerenderDialogAndRestoreIconInput(selectionStart = null, selectionEnd = null) {
    this._syncDialogTrackerFromForm();
    this._render();
    requestAnimationFrame(() => {
      const nextInput = this.shadowRoot?.querySelector('input[name="icon"]');
      if (!nextInput) return;
      nextInput.focus();
      const end = nextInput.value.length;
      const startPos = selectionStart == null ? end : Math.min(selectionStart, end);
      const endPos = selectionEnd == null ? end : Math.min(selectionEnd, end);
      nextInput.setSelectionRange(startPos, endPos);
    });
  }

  _resolveIconValue(value, fallback = "mdi:hammer-wrench") {
    const raw = `${value || ""}`.trim();
    if (!raw) return fallback || "mdi:hammer-wrench";
    if (raw.includes(":")) return raw;
    const slug = raw
      .toLowerCase()
      .replace(/[_\s]+/g, "-")
      .replace(/[^a-z0-9-]+/g, "")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "");
    const candidate = `mdi:${slug}`;
    return MaintenanceTrackerManager.ICON_OPTIONS.includes(candidate) ? candidate : (fallback || candidate);
  }

  _filteredIcons(query) {
    const icons = MaintenanceTrackerManager.ICON_OPTIONS;
    return icons
      .map((icon, index) => ({ icon, index, score: this._iconQueryScore(icon, query) }))
      .filter((entry) => entry.score != null)
      .sort((a, b) => {
        if (a.score !== b.score) return a.score - b.score;
        return a.index - b.index;
      })
      .map((entry) => entry.icon);
  }

  _groupedIcons(query) {
    const groups = MaintenanceTrackerManager.ICON_GROUPS.map((group) => ({
      label: group.label,
      icons: group.icons.filter((icon) => this._matchesIconQuery(icon, query)),
    })).filter((group) => group.icons.length);

    if (groups.length || !this._normalizeIconQuery(query)) return groups;
    return [
      {
        label: "Matches",
        icons: this._filteredIcons(query),
      },
    ].filter((group) => group.icons.length);
  }

  async _submitDialog(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      title: `${data.get("title") || ""}`.trim(),
      slug: `${data.get("slug") || ""}`.trim() || this._slugify(`${data.get("title") || ""}`),
      icon: this._resolveIconValue(`${data.get("icon") || ""}`.trim(), this._dialog?.tracker?.icon),
      lifespan_days: Number(data.get("lifespan_days") || 0),
      last_done: `${data.get("last_done") || ""}`.trim(),
      notes: `${data.get("notes") || ""}`.trim(),
      category: `${data.get("category") || ""}`.trim(),
    };

    try {
      if (this._dialog.mode === "create") {
        await this._hass.callService("maintenance_tracker", "create_tracker", payload);
      } else {
        await this._hass.callService("maintenance_tracker", "update_tracker", {
          tracker: this._trackerHandle(this._dialog.tracker),
          title: payload.title,
          icon: payload.icon,
          lifespan_days: payload.lifespan_days,
          last_done: payload.last_done,
          notes: payload.notes,
          category: payload.category,
        });
      }
      this._lastLoadedAt = 0;
      this._closeDialog();
      await this._loadTrackers();
    } catch (err) {
      this._error = err?.message || String(err);
      this._render();
    }
  }

  async _deleteTracker(tracker) {
    try {
      await this._hass.callService("maintenance_tracker", "delete_tracker", {
        tracker: this._trackerHandle(tracker),
      });
      this._lastLoadedAt = 0;
      await this._loadTrackers();
    } catch (err) {
      this._error = err?.message || String(err);
      this._render();
    }
  }

  async _resetTracker(tracker) {
    try {
      await this._hass.callService("maintenance_tracker", "reset", {
        tracker: this._trackerHandle(tracker),
      });
      this._lastLoadedAt = 0;
      await this._loadTrackers();
      this._showToast(`${tracker.title} reset.`);
    } catch (err) {
      this._error = err?.message || String(err);
      this._render();
    }
  }

  _clearCompactResetArm() {
    this._compactResetArmedId = null;
  }

  _clearManagerResetArm() {
    this._managerResetArmedId = null;
  }

  _clearManagerDeleteArm() {
    this._managerDeleteArmedId = null;
  }

  _clearBadgeResetArm() {
    this._badgeResetArmedId = null;
  }

  _clearAllArms() {
    this._clearCompactResetArm();
    this._clearManagerResetArm();
    this._clearManagerDeleteArm();
    this._clearBadgeResetArm();
  }

  _handleDocumentPointer(event) {
    if (
      !this._compactResetArmedId &&
      !this._managerResetArmedId &&
      !this._managerDeleteArmedId &&
      !this._badgeResetArmedId
    ) {
      return;
    }
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    if (path.includes(this)) {
      return;
    }
    this._clearCompactResetArm();
    this._clearManagerResetArm();
    this._clearManagerDeleteArm();
    this._clearBadgeResetArm();
    this._render();
  }

  async _handleCompactTrackerTap(tracker) {
    if (!tracker) return;
    if (this._compactResetArmedId === tracker.id) {
      this._compactResetArmedId = null;
      await this._resetTracker(tracker);
      return;
    }
    this._compactResetArmedId = tracker.id;
    this._render();
  }

  _renderTracker(tracker) {
    const progress = Math.max(0, Math.min(1, Number(tracker.progress_ratio || 0)));
    const circumference = 2 * Math.PI * 42;
    const dashOffset = circumference * (1 - progress);
    const urgency = this._urgencyInfo(tracker);
    const color = urgency.color;
    const accent = urgency.accent;
    const overdueDays = Number(tracker.days_overdue || 0);
    const ageDays = Number(tracker.days_since_done || 0);
    const lifespanDays = Number(tracker.lifespan_days || 0);
    const summaryLine =
      tracker.status === "due"
        ? this._t("dueToday")
        : this._summaryText(tracker).replace(/^in /, "In ");
    const isManagerResetArmed = this._managerResetArmedId === tracker.id;
    const isManagerDeleteArmed = this._managerDeleteArmedId === tracker.id;
    return `
      <div class="tracker-card" style="--tracker-color:${color};--tracker-accent:${accent};">
        <div class="tracker-top">
          <div class="dial-wrap">
            <svg class="dial" viewBox="0 0 100 100" aria-hidden="true">
              <circle class="dial-bg" cx="50" cy="50" r="42"></circle>
              <circle class="dial-progress" cx="50" cy="50" r="42" style="stroke:${color};stroke-dasharray:${circumference};stroke-dashoffset:${dashOffset};"></circle>
            </svg>
            <div class="dial-center" style="color:${color};">
              <ha-icon icon="${tracker.icon || "mdi:hammer-wrench"}"></ha-icon>
              <div class="dial-progress-copy">
                <div class="dial-progress-value">${ageDays}/${lifespanDays}</div>
              </div>
            </div>
          </div>
          <div class="tracker-main">
            <div class="tracker-title-row">
              <div class="tracker-title">${tracker.title}</div>
              <div class="tracker-labels">
                <div class="tracker-state-chip">${urgency.label}</div>
                ${tracker.category ? `<div class="tracker-category">${tracker.category}</div>` : ""}
              </div>
            </div>
            <div class="tracker-status-row">
              <div class="tracker-status" style="color:${color};">${summaryLine}</div>
            </div>
            <div class="tracker-meta">
              <span>${this._t("age")}: ${this._formatFriendlyDuration(ageDays)}</span>
              <span>${this._t("lifespan")}: ${this._formatFriendlyDuration(lifespanDays)}</span>
            </div>
          </div>
        </div>
        ${tracker.notes ? `<div class="tracker-notes">${tracker.notes}</div>` : ""}
        <div class="tracker-actions">
          <button class="action ${isManagerResetArmed ? "action-danger" : "action-primary"}" data-action="reset" data-id="${tracker.id}">${isManagerResetArmed ? this._t("confirm") : this._t("reset")}</button>
          <button class="action" data-action="edit" data-id="${tracker.id}">${this._t("edit")}</button>
          <button class="action ${isManagerDeleteArmed ? "action-danger" : ""}" data-action="delete" data-id="${tracker.id}">${isManagerDeleteArmed ? this._t("confirm") : this._t("delete")}</button>
        </div>
      </div>
    `;
  }

  _renderCompactTracker(tracker) {
    const progress = Math.max(0, Math.min(1, Number(tracker.progress_ratio || 0)));
    const circumference = 2 * Math.PI * 24;
    const dashOffset = circumference * (1 - progress);
    const urgency = this._urgencyInfo(tracker);
    const ageDays = Number(tracker.days_since_done || 0);
    const lifespanDays = Number(tracker.lifespan_days || 0);
    const showNames = this._config.compact_show_names !== false;
    const showCategory = this._config.compact_show_category === true;
    const showAgeLifespan = this._config.compact_show_age_lifespan !== false;
    const showSummary = this._config.compact_show_summary === true;
    const showNotes = this._config.compact_show_notes === true;
    const showUrgency = this._config.compact_show_urgency === true;
    const showTileBackground = this._config.compact_show_tile_background !== false;
    const showDialBackground = this._config.compact_show_dial_background !== false;
    const isResetArmed = this._compactResetArmedId === tracker.id;
    const compactIcon = isResetArmed ? "mdi:refresh" : (tracker.icon || "mdi:hammer-wrench");
    const compactIconColor = isResetArmed ? "#ffffff" : urgency.color;
    const compactCenterFillBg = isResetArmed ? "#d9485f" : null;
    return `
      <button class="compact-tile ${showTileBackground ? "compact-tile-surface" : "compact-tile-plain"}" title="${isResetArmed ? this._t("tapAgainResetTitle", { title: tracker.title }) : `${tracker.title}: ${this._t("passed", { duration: this._formatDayCount(tracker.days_since_done) })}, ${urgency.label}`}" data-compact-id="${tracker.id}">
        <div class="compact-dial-wrap ${showDialBackground ? "compact-dial-wrap-solid" : "compact-dial-wrap-transparent"}" style="--tracker-color:${urgency.color};--tracker-accent:${urgency.accent};">
          <svg class="compact-dial" viewBox="0 0 60 60" aria-hidden="true">
            <circle class="dial-bg" cx="30" cy="30" r="24"></circle>
            <circle class="dial-progress" cx="30" cy="30" r="24" style="stroke:${urgency.color};stroke-dasharray:${circumference};stroke-dashoffset:${dashOffset};"></circle>
          </svg>
          <div class="compact-dial-center">
            <div class="compact-dial-center-fill ${isResetArmed ? "compact-dial-center-fill-reset" : ""}" style="color:${compactIconColor};${compactCenterFillBg ? `background:${compactCenterFillBg};` : ""}">
              <ha-icon icon="${compactIcon}"></ha-icon>
            </div>
          </div>
        </div>
        <div class="compact-meta">
          ${showNames ? `<div class="compact-title">${tracker.title}</div>` : ""}
          ${showCategory && tracker.category ? `<div class="compact-category">${this._escapeHtml(tracker.category)}</div>` : ""}
          ${showAgeLifespan ? `<div class="compact-subtitle">${ageDays}/${lifespanDays}</div>` : ""}
          ${showSummary ? `<div class="compact-summary">${this._summaryText(tracker, { natural: true })}</div>` : ""}
          ${showNotes && tracker.notes ? `<div class="compact-notes">${tracker.notes}</div>` : ""}
          ${showUrgency ? `<div class="compact-urgency">${urgency.label}</div>` : ""}
        </div>
      </button>
    `;
  }

  _renderBadgeTracker(tracker) {
    const urgency = this._urgencyInfo(tracker);
    const isBadgeResetArmed = this._badgeResetArmedId === tracker.id;
    const badgeIcon = isBadgeResetArmed ? "mdi:refresh" : (tracker.icon || "mdi:hammer-wrench");
    const badgeTitle = isBadgeResetArmed ? this._t("confirm") : tracker.title;
    const badgeSummary = isBadgeResetArmed
      ? this._t("tapAgainReset")
      : this._summaryText(tracker, { natural: true });
    const badgeStyle = isBadgeResetArmed
      ? "--badge-accent:#ffffff;--badge-accent-bg:#d9485f;--badge-border:#d9485f;--badge-bg:#d9485f;--badge-text:#ffffff;--badge-summary:#ffffff;"
      : `--badge-accent:${urgency.color};--badge-accent-bg:${urgency.accent};`;
    return `
      <button class="badge-tile ${isBadgeResetArmed ? "badge-tile-armed" : ""}" style="${badgeStyle}" title="${isBadgeResetArmed ? this._t("tapAgainResetTitle", { title: tracker.title }) : `${tracker.title}: ${this._summaryText(tracker, { natural: true })}`}" data-badge-id="${tracker.id}">
        <div class="badge-icon">
          <ha-icon icon="${badgeIcon}"></ha-icon>
        </div>
        <div class="badge-copy">
          <div class="badge-title">${badgeTitle}</div>
          <div class="badge-summary">${badgeSummary}</div>
        </div>
      </button>
    `;
  }

  _renderVisibilityEmptyState(mode) {
    const modeLabel = mode === "badge" ? "badge" : "compact";
    return `
      <div class="empty-state empty-state-visibility empty-state-${modeLabel}">
        <div class="empty-state-icon">
          <ha-icon icon="mdi:calendar-check-outline"></ha-icon>
        </div>
        <div class="empty-state-copy">
          <div class="empty-state-title">${this._t("visibilityEmptyTitle")}</div>
          <div class="empty-state-detail">${this._t("noVisibleTasks")}</div>
        </div>
      </div>
    `;
  }

  _renderDialogIconPicker({ tracker, iconPickerMode, groupedIcons, allIcons, hasQuery }) {
    return `
      <div class="icon-picker-shell">
        <label>${this._t("icon")}</label>
        <div class="icon-picker-bar">
          <div class="icon-picker-preview">
            <ha-icon icon="${tracker.icon || "mdi:hammer-wrench"}"></ha-icon>
          </div>
          <input name="icon" id="icon-search-input" value="${this._dialog.iconQuery || ""}" placeholder="${this._t("searchIcons")}" autocomplete="off" autocapitalize="off" spellcheck="false" />
          <div class="icon-picker-actions">
            <button type="button" class="action ${iconPickerMode === "common" ? "action-primary" : ""}" id="show-common-icons">${this._t("commonIcons")}</button>
            <button type="button" class="action ${iconPickerMode === "all" ? "action-primary" : ""}" id="show-all-icons">${this._t("allIcons")}</button>
          </div>
        </div>
        ${this._dialog.iconPickerOpen ? `
          <div class="icon-picker-panel">
            <div class="icon-picker-help">${this._dialog.allIconsLoading
              ? "Loading the full Material Design Icons catalog..."
              : iconPickerMode === "all"
                ? (hasQuery
                  ? "Search results from the full Material Design Icons catalog."
                  : "Press Enter in the search field to search all icons.")
                : "Common icons for common tasks. This list stays fixed; press Enter in the search field to search all icons."}</div>
            ${iconPickerMode === "all" ? `
              ${allIcons.length ? `
                <div class="icon-grid icon-grid-all">
                  ${allIcons.map((icon) => `
                    <button type="button" class="icon-tile ${icon === tracker.icon ? "icon-tile-active" : ""}" data-icon-choice="${icon}">
                      <ha-icon icon="${icon}"></ha-icon>
                      <span>${this._iconDisplayLabel(icon)}</span>
                    </button>
                  `).join("")}
                </div>
              ` : `<div class="icon-empty">No icons match that search.</div>`}
            ` : groupedIcons.length ? groupedIcons.map((group) => `
              <div class="icon-group">
                <div class="icon-group-label">${group.label}</div>
                <div class="icon-grid">
                  ${group.icons.map((icon) => `
                    <button type="button" class="icon-tile ${icon === tracker.icon ? "icon-tile-active" : ""}" data-icon-choice="${icon}">
                      <ha-icon icon="${icon}"></ha-icon>
                      <span>${this._iconDisplayLabel(icon)}</span>
                    </button>
                  `).join("")}
                </div>
              </div>
            `).join("") : `<div class="icon-empty">No icons match that search.</div>`}
          </div>
        ` : ""}
      </div>
    `;
  }

  _renderDialogMarkup({ contained, isEdit, tracker, previewTitle, previewIcon, previewCircumference, previewProgress, previewColor, iconPickerMode, groupedIcons, allIcons, hasQuery }) {
    const headerAction = contained
      ? `<button type="button" class="action dialog-header-action" data-close-dialog>${this._t("close")}</button>`
      : `<button class="icon-button" data-close-dialog>&times;</button>`;
    const shellClass = contained ? "dialog dialog-contained" : "dialog";
    const outerClass = contained ? "dialog-inline-shell" : "dialog-backdrop";

    return `
      <div class="${outerClass}">
        <div class="${shellClass}">
          <div class="dialog-header">
            <div class="dialog-title">${isEdit ? this._t("editTracker") : this._t("addTracker")}</div>
            ${headerAction}
          </div>
          <div class="dialog-preview">
            <div class="dialog-preview-dial">
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle class="dial-bg" cx="50" cy="50" r="32"></circle>
                <circle class="dial-progress" cx="50" cy="50" r="32" style="stroke:${previewColor};stroke-dasharray:${previewCircumference};stroke-dashoffset:${previewCircumference * (1 - previewProgress)};"></circle>
              </svg>
              <div class="dialog-preview-center">
                <ha-icon icon="${previewIcon}"></ha-icon>
              </div>
            </div>
            <div class="dialog-preview-copy">
              <div class="dialog-preview-title">${previewTitle}</div>
              <div class="dialog-preview-subtitle">${this._t("dialPreview")}</div>
            </div>
          </div>
          <form id="tracker-form">
            <label>${this._t("title")}<input name="title" value="${tracker.title || ""}" required /></label>
            ${this._renderDialogIconPicker({ tracker, iconPickerMode, groupedIcons, allIcons, hasQuery })}
            <label>${this._t("lifespanDays")}<input name="lifespan_days" type="number" min="1" value="${tracker.lifespan_days || 7}" required /></label>
            <label>${this._t("lastDone")}<input name="last_done" type="date" value="${tracker.last_done || ""}" required /></label>
            <label>${this._t("category")}<input name="category" value="${tracker.category || ""}" /></label>
            <label>${this._t("notes")}<textarea name="notes" rows="3">${tracker.notes || ""}</textarea></label>
            <div class="dialog-actions">
              <button type="button" class="action" data-close-dialog>${this._t("cancel")}</button>
              <button type="submit" class="action action-primary">${isEdit ? this._t("save") : this._t("create")}</button>
            </div>
            <div class="dialog-bottom-spacer" aria-hidden="true"></div>
          </form>
        </div>
      </div>
    `;
  }

  _renderDialog() {
    if (!this._dialog) return "";
    const contained = this._isBubblePopupContext();
    const tracker = this._dialog.tracker;
    const isEdit = this._dialog.mode === "edit";
    const previewTitle = tracker.title || this._t("trackerTitle");
    const previewIcon = tracker.icon || "mdi:hammer-wrench";
    const previewProgress = Math.max(
      0,
      Math.min(
        1,
        Number((tracker.days_since_done || 0) / Math.max(Number(tracker.lifespan_days || 7), 1))
      )
    );
    const previewCircumference = 2 * Math.PI * 32;
    const previewColor = "#2a9d8f";
    const iconPickerMode = this._dialog.iconPickerMode || "common";
    const groupedIcons = iconPickerMode === "all" ? [] : this._groupedIcons("");
    const allIcons = iconPickerMode === "all" ? this._allIconMatches(this._dialog.iconQuery) : [];
    const hasQuery = Boolean(this._normalizeIconQuery(this._dialog.iconQuery));
    return this._renderDialogMarkup({
      contained,
      isEdit,
      tracker,
      previewTitle,
      previewIcon,
      previewCircumference,
      previewProgress,
      previewColor,
      iconPickerMode,
      groupedIcons,
      allIcons,
      hasQuery,
    });
  }

  _setDialogIconPickerMode(mode) {
    if (!this._dialog) return;
    this._syncDialogTrackerFromForm();
    this._dialog.iconPickerOpen = true;
    this._dialog.iconPickerMode = mode;
  }

  _loadAllIconsAndRender() {
    if (!this._dialog || this._allIconOptions || this._dialog.allIconsLoading) {
      this._render();
      return;
    }
    this._dialog.allIconsLoading = true;
    this._render();
    void this._ensureAllIconsLoaded().then(() => {
      if (!this._dialog) return;
      this._dialog.allIconsLoading = false;
      this._render();
    });
  }

  _bindDialogControls() {
    const titleInput = this.shadowRoot.querySelector('input[name="title"]');
    const iconInput = this.shadowRoot.querySelector('input[name="icon"]');
    const previewTitle = this.shadowRoot.querySelector(".dialog-preview-title");
    const previewIcon = this.shadowRoot.querySelector(".dialog-preview-center ha-icon");
    const iconBarPreview = this.shadowRoot.querySelector(".icon-picker-preview ha-icon");
    const showCommonIcons = this.shadowRoot.getElementById("show-common-icons");
    const showAllIcons = this.shadowRoot.getElementById("show-all-icons");

    requestAnimationFrame(() => this._updateDialogBackdropBounds());

    if (titleInput && previewTitle) {
      this._bindDialogFieldFocus(titleInput, { preventEnterSubmit: true });
      titleInput.addEventListener("input", () => {
        if (this._dialog) {
          this._dialog.tracker.title = titleInput.value;
        }
        previewTitle.textContent = titleInput.value.trim() || this._t("trackerTitle");
      });
    }

    const bindTextField = (selector, key, transform = (value) => value, options = {}) => {
      const field = this.shadowRoot.querySelector(selector);
      this._bindDialogFieldFocus(field, options);
      field?.addEventListener("input", () => {
        if (this._dialog) {
          this._dialog.tracker[key] = transform(field.value);
        }
      });
      return field;
    };

    bindTextField('input[name="lifespan_days"]', "lifespan_days", (value) => Number(value || 7), { preventEnterSubmit: true });
    bindTextField('input[name="last_done"]', "last_done", (value) => value, { preventEnterSubmit: true });
    bindTextField('input[name="category"]', "category", (value) => value, { preventEnterSubmit: true });
    bindTextField('textarea[name="notes"]', "notes");

    if (iconInput && previewIcon) {
      this._bindDialogFieldFocus(iconInput);
      iconInput.addEventListener("input", () => {
        if (!this._dialog) return;
        this._syncDialogTrackerFromForm();
        this._dialog.iconQuery = iconInput.value.trim();
      });
      iconInput.addEventListener("keydown", (event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        event.stopPropagation();
        if (!this._dialog) return;
        this._syncDialogTrackerFromForm();
        const selectionStart = iconInput.selectionStart;
        const selectionEnd = iconInput.selectionEnd;
        this._dialog.iconQuery = iconInput.value.trim();
        this._dialog.iconPickerOpen = true;
        this._dialog.iconPickerMode = "all";
        if (!this._allIconOptions && !this._dialog.allIconsLoading) {
          this._dialog.allIconsLoading = true;
          this._rerenderDialogAndRestoreIconInput(selectionStart, selectionEnd);
          void this._ensureAllIconsLoaded().then(() => {
            if (!this._dialog) return;
            this._dialog.allIconsLoading = false;
            this._rerenderDialogAndRestoreIconInput(selectionStart, selectionEnd);
            requestAnimationFrame(() => {
              this.shadowRoot?.querySelector('input[name="icon"]')?.blur();
            });
          });
          return;
        }
        this._rerenderDialogAndRestoreIconInput(selectionStart, selectionEnd);
        requestAnimationFrame(() => {
          this.shadowRoot?.querySelector('input[name="icon"]')?.blur();
        });
      });
    }

    showCommonIcons?.addEventListener("click", () => {
      this._setDialogIconPickerMode("common");
      this._render();
    });
    showAllIcons?.addEventListener("click", () => {
      this._setDialogIconPickerMode("all");
      this._loadAllIconsAndRender();
    });
    this.shadowRoot.querySelectorAll("[data-icon-choice]").forEach((button) => {
      button.addEventListener("click", () => {
        const icon = button.dataset.iconChoice;
        if (!iconInput || !this._dialog) return;
        this._dialog.tracker.icon = icon;
        this._dialog.iconQuery = this._iconLabel(icon);
        previewIcon?.setAttribute("icon", icon);
        iconBarPreview?.setAttribute("icon", icon);
        this._render();
      });
    });
  }

  _render() {
    const categories = this._categoryOptions();
    const filterableTrackers = this._categoryFilterTrackers();
    const categoryCounts = new Map();
    for (const tracker of filterableTrackers) {
      const key = `${tracker.category || ""}`.trim().toLocaleLowerCase();
      if (key) categoryCounts.set(key, (categoryCounts.get(key) || 0) + 1);
    }
    if (this._activeCategory && !categories.some((category) => category.toLocaleLowerCase() === this._activeCategory.toLocaleLowerCase())) {
      this._activeCategory = "";
    }
    const displayTrackers = this._displayTrackers();
    const trackersMarkup = displayTrackers.length
      ? displayTrackers.map((tracker) => this._renderTracker(tracker)).join("")
      : `<div class="empty-state">${this._t(this._activeCategory || this._config.manager_category ? "noCategoryTrackers" : "noTrackers")}</div>`;
    const isCompact = this._config.mode === "compact";
    const isBadge = this._config.mode === "badge";
    const isManager = !isCompact && !isBadge;
    const showCategoryFilters = isManager && !this._config.manager_category;
    const managerColors = MaintenanceTrackerManager.MANAGER_COLORS;
    const managerColorOption = managerColors.find((item) => item.value === this._config.manager_color);
    const managerColor = managerColorOption?.value || "";
    const managerHeaderColor = managerColorOption?.header || "";
    const managerTitle = `${this._config.manager_title || this._config.manager_category || "Maintenance Tracker"}`.trim();
    const managerIcon = /^mdi:[a-z0-9-]+$/.test(this._config.manager_icon || "") ? this._config.manager_icon : "mdi:format-list-bulleted";
    const hideForVisibility = (isCompact || isBadge) && !displayTrackers.length && this._preview !== true;
    this.style.display = hideForVisibility ? "none" : "block";

    if (hideForVisibility) {
      this.shadowRoot.innerHTML = `<style>:host{display:none;}</style>`;
      return;
    }

    const compactMarkup = displayTrackers.length
      ? displayTrackers.map((tracker) => this._renderCompactTracker(tracker)).join("")
      : this._renderVisibilityEmptyState("compact");
    const badgeMarkup = displayTrackers.length
      ? displayTrackers.map((tracker) => this._renderBadgeTracker(tracker)).join("")
      : this._renderVisibilityEmptyState("badge");

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          --mt-compact-track-strong: color-mix(in srgb, var(--primary-background-color, var(--card-background-color, #ffffff)) 82%, var(--primary-text-color, #111111) 18%);
          --mt-compact-center-strong: var(--ha-card-background, var(--card-background-color, #ffffff));
          --mt-compact-track-soft: color-mix(in srgb, var(--primary-text-color, #111111) 12%, transparent);
          --mt-compact-center-soft: color-mix(in srgb, var(--primary-text-color, #111111) 18%, transparent);
          --mt-compact-note-bg-surface: color-mix(in srgb, var(--primary-text-color, #111111) 8%, transparent);
          --mt-compact-note-border-surface: color-mix(in srgb, var(--primary-text-color, #111111) 10%, transparent);
          --mt-compact-note-bg-plain: color-mix(in srgb, var(--ha-card-background, var(--card-background-color, #ffffff)) 50%, transparent);
          --mt-compact-note-border-plain: color-mix(in srgb, var(--primary-text-color, #111111) 16%, transparent);
          --mt-surface-base: var(--ha-card-background, var(--card-background-color, #ffffff));
          --mt-surface-subtle: var(--secondary-background-color, var(--card-background-color, #f6f8fb));
          --mt-surface-raised: var(--primary-background-color, var(--ha-card-background, var(--card-background-color, #ffffff)));
          --mt-input-border: color-mix(in srgb, var(--divider-color, rgba(127,127,127,0.24)) 86%, transparent);
          --mt-overlay-scrim: rgba(0,0,0,0.45);
          --mt-preview-accent: rgba(42,157,143,0.12);
          --mt-preview-surface: color-mix(in srgb, var(--mt-surface-subtle) 88%, transparent);
          --mt-selected-surface: rgba(42,157,143,0.14);
        }
        ha-card {
          background: transparent;
          box-shadow: none;
          border: none;
        }
        .shell {
          position: relative;
          padding: 0;
          color: var(--primary-text-color);
        }
        .header {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: flex-end;
          gap: 12px;
          margin-bottom: 12px;
        }
        .manager-heading {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
          font-size: 1.18rem;
          font-weight: 700;
          line-height: 1.2;
        }
        .manager-heading span { overflow-wrap: anywhere; }
        .manager-heading ha-icon { flex: 0 0 auto; --mdc-icon-size: 25px; }
        .shell.manager-colored {
          border: 2px solid var(--mt-manager-accent);
          border-radius: 18px;
          padding: 12px;
        }
        .shell.manager-background {
          border-radius: 18px;
          padding: 14px;
          background: color-mix(in srgb, var(--mt-manager-accent) var(--mt-manager-tint-strength, 20%), var(--mt-manager-tint-base, var(--mt-surface-base)));
        }
        .manager-colored .header-with-title,
        .manager-background .header-with-title {
          background: var(--mt-manager-header);
          border-radius: 12px;
          padding: 10px;
          margin-bottom: 8px;
        }
        .manager-title-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          width: 100%;
          flex-wrap: wrap;
        }
        .subtitle {
          color: var(--secondary-text-color);
          font-size: 0.92rem;
        }
        .summary-inline,
        .manager-summary {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 6px;
          text-align: right;
        }
        .summary-item {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          border: 1px solid var(--divider-color, rgba(127,127,127,0.2));
          border-radius: 999px;
          padding: 4px 8px;
          background: var(--mt-surface-raised);
          color: var(--primary-text-color);
          font-size: 0.78rem;
          line-height: 1.2;
          white-space: nowrap;
        }
        .summary-item strong { font-variant-numeric: tabular-nums; }
        .summary-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--summary-color);
          flex: 0 0 auto;
        }
        .summary-critical { --summary-color: #ef4444; }
        .summary-high { --summary-color: #f97316; }
        .summary-medium { --summary-color: #eab308; }
        .summary-low { --summary-color: #22c55e; }
        .manager-summary {
          margin-bottom: 12px;
        }
        .category-filters {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-start;
          gap: 8px;
          margin: 0 0 14px;
        }
        .category-filter {
          border: 1px solid var(--divider-color, rgba(127,127,127,0.3));
          border-radius: 999px;
          min-height: 36px;
          max-width: 100%;
          padding: 7px 13px;
          background: var(--mt-surface-subtle);
          color: var(--primary-text-color);
          font: inherit;
          line-height: 1.3;
          overflow-wrap: anywhere;
          text-align: center;
          cursor: pointer;
        }
        .category-filter[aria-pressed="true"] {
          border-color: #0f766e;
          background: #0f766e;
          color: white;
        }
        .category-count {
          display: inline-block;
          margin-inline-start: 7px;
          font-size: 0.76rem;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          opacity: 0.75;
        }
        .category-filter:focus-visible,
        .add-button:focus-visible {
          outline: 3px solid var(--primary-color, #0f766e);
          outline-offset: 3px;
        }
        .grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 14px;
        }
        .compact-shell {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
        }
        .badge-shell {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .badge-tile {
          appearance: none;
          border: 1px solid var(--badge-border, var(--divider-color));
          border-radius: 999px;
          padding: 8px 14px 8px 9px;
          background: var(--badge-bg, var(--ha-card-background, var(--card-background-color)));
          color: var(--badge-text, var(--primary-text-color));
          display: inline-flex;
          align-items: center;
          gap: 9px;
          text-align: left;
          box-shadow: none;
          font: inherit;
          line-height: 1;
        }
        .badge-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          color: var(--badge-accent);
          flex: 0 0 auto;
        }
        .badge-icon ha-icon {
          --mdc-icon-size: 22px;
        }
        .badge-copy {
          display: grid;
          gap: 2px;
          line-height: 1.1;
        }
        .badge-title {
          font-size: 0.84rem;
          font-weight: 600;
        }
        .badge-summary {
          font-size: 0.76rem;
          font-weight: 500;
          color: var(--badge-summary, var(--secondary-text-color));
          opacity: 1;
        }
        .badge-tile-armed .badge-title,
        .badge-tile-armed .badge-summary {
          color: #ffffff;
        }
        .compact-tile {
          appearance: none;
          border-radius: 18px;
          padding: 10px 8px 8px;
          color: var(--primary-text-color);
          display: grid;
          justify-items: center;
          gap: 8px;
          text-align: center;
          cursor: default;
        }
        .compact-tile-surface {
          border: var(--ha-card-border-width, 1px) solid var(--divider-color);
          background: var(--ha-card-background, var(--card-background-color));
          box-shadow: var(--ha-card-box-shadow, none);
          --mt-compact-note-bg: var(--mt-compact-note-bg-surface);
          --mt-compact-note-border: var(--mt-compact-note-border-surface);
        }
        .compact-tile-plain {
          border: none;
          background: transparent;
          box-shadow: none;
          --mt-compact-note-bg: var(--mt-compact-note-bg-plain);
          --mt-compact-note-border: var(--mt-compact-note-border-plain);
        }
        .compact-dial-wrap {
          position: relative;
          width: 60px;
          height: 60px;
          border-radius: 999px;
        }
        .compact-dial-wrap-solid {
          --compact-dial-track-bg: var(--mt-compact-track-strong);
          --compact-dial-center-bg: var(--mt-compact-center-strong);
        }
        .compact-dial-wrap-transparent {
          --compact-dial-track-bg: var(--mt-compact-track-soft);
          --compact-dial-center-bg: var(--mt-compact-center-soft);
        }
        .compact-dial {
          width: 60px;
          height: 60px;
          transform: rotate(-90deg);
        }
        .compact-dial .dial-bg {
          stroke: var(--compact-dial-track-bg, var(--mt-compact-track-soft));
        }
        .compact-dial-center {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .compact-dial-center-fill {
          width: 36px;
          height: 36px;
          border-radius: 999px;
          background: var(--compact-dial-center-bg, var(--mt-compact-center-strong));
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--tracker-color);
        }
        .compact-dial-center-fill ha-icon {
          --mdc-icon-size: 22px;
          width: 22px;
          height: 22px;
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
        }
        .compact-dial-center-fill-reset ha-icon {
          transform: translateY(0.5px);
        }
        .compact-meta {
          min-width: 0;
          display: grid;
          gap: 2px;
        }
        .compact-title {
          font-size: 0.74rem;
          font-weight: 700;
          line-height: 1.15;
          word-break: break-word;
        }
        .compact-category {
          font-size: 0.66rem;
          color: var(--secondary-text-color);
          line-height: 1.15;
          overflow-wrap: anywhere;
        }
        .compact-subtitle {
          font-size: 0.68rem;
          color: var(--primary-text-color);
        }
        .compact-summary {
          font-size: 0.66rem;
          color: var(--primary-text-color);
          line-height: 1.15;
        }
        .compact-notes {
          font-size: 0.66rem;
          color: var(--primary-text-color);
          line-height: 1.28;
          padding: 3px 6px;
          border-radius: 8px;
          background: var(--mt-compact-note-bg, var(--mt-compact-note-bg-plain));
          border: 1px solid var(--mt-compact-note-border, var(--mt-compact-note-border-plain));
          white-space: normal;
          overflow-wrap: anywhere;
        }
        .compact-urgency {
          font-size: 0.62rem;
          font-weight: 700;
          line-height: 1.1;
        }
        .tracker-card {
          border: var(--ha-card-border-width, 1px) solid var(--divider-color);
          border-radius: 20px;
          padding: 16px;
          background: var(--ha-card-background, var(--card-background-color));
          box-shadow: var(--ha-card-box-shadow, none);
        }
        .tracker-top {
          display: flex;
          gap: 14px;
        }
        .dial-wrap {
          position: relative;
          width: 92px;
          height: 92px;
          flex: 0 0 92px;
        }
        .dial {
          width: 92px;
          height: 92px;
          transform: rotate(-90deg);
        }
        .dial-bg,
        .dial-progress {
          fill: none;
          stroke-width: 8;
          stroke-linecap: round;
        }
        .dial-bg {
          stroke: rgba(127,127,127,0.18);
        }
        .dial-progress {
          transition: stroke-dashoffset 180ms ease, stroke 180ms ease;
        }
        .dial-center {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 2px;
        }
        .dial-center ha-icon {
          --mdc-icon-size: 30px;
        }
        .dial-progress-copy {
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
        }
        .dial-progress-value {
          font-size: 0.68rem;
          font-weight: 700;
          opacity: 0.85;
          color: var(--primary-text-color);
        }
        .tracker-main {
          min-width: 0;
          flex: 1;
        }
        .tracker-title-row {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 8px;
        }
        .tracker-title {
          font-size: 1rem;
          font-weight: 700;
          min-width: 0;
          flex: 1;
          overflow-wrap: anywhere;
        }
        .tracker-labels {
          display: flex;
          flex: 0 0 auto;
          flex-direction: column;
          align-items: flex-end;
          gap: 5px;
        }
        .tracker-category {
          font-size: 0.75rem;
          color: var(--secondary-text-color);
          border: 1px solid rgba(127,127,127,0.2);
          border-radius: 999px;
          padding: 2px 8px;
        }
        .tracker-status {
          margin-top: 6px;
          font-size: 0.92rem;
          font-weight: 700;
        }
        .tracker-status-row {
          margin-top: 6px;
        }
        .tracker-state-chip {
          font-size: 0.72rem;
          font-weight: 700;
          border-radius: 999px;
          padding: 4px 8px;
          background: var(--tracker-accent);
          color: var(--tracker-color);
          border: 1px solid rgba(255,255,255,0.12);
          white-space: nowrap;
        }
        .tracker-meta {
          margin-top: 8px;
          display: flex;
          flex-direction: column;
          gap: 4px;
          color: var(--secondary-text-color);
          font-size: 0.84rem;
        }
        .tracker-next-line {
          margin-top: 10px;
          font-size: 0.82rem;
          color: var(--secondary-text-color);
          letter-spacing: 0.01em;
        }
        .tracker-notes {
          margin-top: 12px;
          color: var(--secondary-text-color);
          font-size: 0.88rem;
          line-height: 1.35;
        }
        .tracker-actions,
        .dialog-actions {
          display: flex;
          gap: 8px;
          margin-top: 14px;
          flex-wrap: wrap;
        }
        .tracker-actions {
          border-top: 1px solid var(--divider-color, rgba(127,127,127,0.2));
          padding-top: 12px;
        }
        .tracker-actions .action {
          border: 1px solid var(--divider-color, rgba(127,127,127,0.3));
          background: transparent;
          padding: 7px 12px;
        }
        .tracker-actions .action-primary {
          border-color: #0f766e;
          background: #0f766e;
          color: white;
        }
        .tracker-actions .action-danger {
          border-color: #d9485f;
          background: rgba(217,72,95,0.12);
          color: #d9485f;
        }
        .dialog-actions {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          align-items: stretch;
          flex-wrap: unset;
        }
        .dialog-bottom-spacer {
          height: 320px;
          pointer-events: none;
        }
        .action,
        .add-button,
        .icon-button {
          appearance: none;
          border: none;
          border-radius: 999px;
          padding: 9px 14px;
          background: rgba(127,127,127,0.16);
          color: var(--primary-text-color);
          cursor: pointer;
          font: inherit;
        }
        .action-primary,
        .add-button {
          background: linear-gradient(135deg, #2a9d8f, #0f766e);
          color: white;
        }
        .action-danger {
          background: rgba(217,72,95,0.18);
          color: #d9485f;
        }
        .empty-state,
        .error {
          border-radius: 16px;
          padding: 14px;
          background: rgba(127,127,127,0.10);
        }
        .empty-state-visibility {
          border: 1px dashed rgba(127,127,127,0.22);
          min-height: 74px;
          display: flex;
          align-items: center;
          gap: 12px;
          color: var(--primary-text-color);
          background: color-mix(in srgb, var(--card-background-color, #1c1f24) 72%, transparent);
        }
        .empty-state-compact,
        .empty-state-badge {
          grid-column: 1 / -1;
          width: 100%;
          box-sizing: border-box;
        }
        .empty-state-icon {
          width: 34px;
          height: 34px;
          flex: 0 0 auto;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 999px;
          background: rgba(42,157,143,0.14);
          color: #2a9d8f;
        }
        .empty-state-icon ha-icon {
          --mdc-icon-size: 18px;
        }
        .empty-state-copy {
          min-width: 0;
          display: grid;
          gap: 3px;
        }
        .empty-state-title {
          font-size: 0.9rem;
          font-weight: 600;
          line-height: 1.2;
        }
        .empty-state-detail {
          font-size: 0.78rem;
          line-height: 1.3;
          color: var(--secondary-text-color);
        }
        .error {
          margin-bottom: 12px;
          color: #d9485f;
          border: 1px solid rgba(217,72,95,0.25);
        }
        .dialog-backdrop {
          position: fixed;
          top: var(--mt-dialog-top, 0);
          left: var(--mt-dialog-left, 0);
          width: var(--mt-dialog-width, 100vw);
          height: var(--mt-dialog-height, 100dvh);
          background: var(--mt-overlay-scrim);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
          padding: 20px 16px;
          overflow-y: auto;
          overscroll-behavior: contain;
          -webkit-overflow-scrolling: touch;
        }
        .dialog-inline-shell {
          position: absolute;
          inset: 0;
          z-index: 20;
          display: flex;
          justify-content: center;
          align-items: flex-start;
          padding: 0;
          pointer-events: auto;
        }
        .dialog {
          width: min(460px, 100%);
          box-sizing: border-box;
          background: var(--mt-surface-base);
          color: var(--primary-text-color);
          border-radius: 22px;
          padding: 16px;
          box-shadow: 0 18px 42px rgba(0,0,0,0.35);
          margin: 0 auto;
          max-height: calc(100dvh - 56px);
          overflow-y: auto;
        }
        .dialog-contained {
          width: min(100%, 520px);
          max-height: none;
          overflow: visible;
          margin: 0 auto;
          box-shadow: 0 10px 28px rgba(0,0,0,0.22);
        }
        .dialog-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }
        .dialog-header-action {
          padding: 8px 12px;
        }
        .dialog-preview {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 12px 14px;
          border-radius: 18px;
          background:
            radial-gradient(circle at top left, var(--mt-preview-accent), transparent 40%),
            var(--mt-preview-surface);
          border: 1px solid var(--mt-input-border);
          margin-bottom: 14px;
        }
        .dialog-preview-dial {
          position: relative;
          width: 74px;
          height: 74px;
          flex: 0 0 74px;
        }
        .dialog-preview-dial svg {
          width: 74px;
          height: 74px;
          transform: rotate(-90deg);
        }
        .dialog-preview-center {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #2a9d8f;
        }
        .dialog-preview-center ha-icon {
          --mdc-icon-size: 28px;
        }
        .dialog-preview-copy {
          min-width: 0;
        }
        .dialog-preview-title {
          font-size: 1rem;
          font-weight: 700;
        }
        .dialog-preview-subtitle {
          margin-top: 4px;
          color: var(--secondary-text-color);
          font-size: 0.84rem;
        }
        .dialog-title {
          font-size: 1.08rem;
          font-weight: 700;
        }
        form {
          display: grid;
          gap: 12px;
        }
        label {
          display: grid;
          gap: 6px;
          font-size: 0.88rem;
          color: var(--secondary-text-color);
        }
        input,
        textarea {
          border: 1px solid var(--mt-input-border);
          border-radius: 12px;
          padding: 10px 12px;
          background: var(--mt-surface-raised);
          color: var(--primary-text-color);
          font: inherit;
        }
        input:disabled {
          opacity: 0.55;
        }
        .icon-picker-shell {
          display: grid;
          gap: 6px;
        }
        .icon-picker-bar {
          display: grid;
          grid-template-columns: auto 1fr;
          grid-template-areas:
            "preview input"
            "actions actions";
          gap: 8px;
          align-items: center;
        }
        .icon-picker-preview {
          grid-area: preview;
          width: 44px;
          height: 44px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--mt-surface-raised);
          border: 1px solid var(--mt-input-border);
          color: #2a9d8f;
        }
        .icon-picker-preview ha-icon {
          --mdc-icon-size: 24px;
        }
        #icon-search-input {
          grid-area: input;
          min-width: 0;
        }
        .icon-picker-actions {
          grid-area: actions;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
        }
        .icon-picker-panel {
          border: 1px solid var(--mt-input-border);
          border-radius: 16px;
          padding: 12px;
          background: var(--mt-surface-subtle);
        }
        .icon-picker-help {
          color: var(--secondary-text-color);
          font-size: 0.82rem;
          margin-bottom: 10px;
        }
        .icon-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(88px, 1fr));
          gap: 8px;
        }
        .icon-grid-all {
          max-height: min(44dvh, 420px);
          overflow-y: auto;
          padding-right: 4px;
        }
        .icon-group + .icon-group {
          margin-top: 12px;
        }
        .icon-group-label {
          font-size: 0.75rem;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--secondary-text-color);
          margin-bottom: 8px;
          padding-left: 2px;
        }
        .icon-tile {
          appearance: none;
          border: 1px solid var(--mt-input-border);
          background: var(--mt-surface-base);
          color: var(--primary-text-color);
          border-radius: 14px;
          padding: 10px 8px;
          display: grid;
          gap: 6px;
          justify-items: center;
          cursor: pointer;
          font: inherit;
          text-align: center;
        }
        .icon-tile ha-icon {
          --mdc-icon-size: 22px;
          color: #8ed8c9;
        }
        .icon-tile span {
          font-size: 0.72rem;
          color: var(--secondary-text-color);
          line-height: 1.1;
          word-break: break-word;
        }
        .icon-tile-active {
          border-color: rgba(42,157,143,0.5);
          background: var(--mt-selected-surface);
        }
        .icon-empty {
          color: var(--secondary-text-color);
          font-size: 0.84rem;
          padding: 8px 4px;
        }
        @media (max-width: 600px) {
          .badge-shell {
            gap: 8px;
          }
          .badge-tile {
            padding: 7px 12px 7px 8px;
            gap: 7px;
          }
          .badge-icon {
            width: 30px;
            height: 30px;
          }
          .badge-icon ha-icon {
            --mdc-icon-size: 21px;
          }
          .badge-title {
            font-size: 0.8rem;
          }
          .badge-summary {
            font-size: 0.72rem;
          }
          .compact-shell {
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 8px;
          }
          .compact-tile {
            padding: 8px 6px 6px;
            border-radius: 16px;
          }
          .compact-dial-wrap,
          .compact-dial {
            width: 54px;
            height: 54px;
          }
          .compact-dial-center-fill {
            width: 32px;
            height: 32px;
          }
          .compact-dial-center-fill ha-icon {
            --mdc-icon-size: 20px;
            width: 20px;
            height: 20px;
          }
          .compact-title {
            font-size: 0.68rem;
          }
          .compact-summary {
            font-size: 0.62rem;
          }
          .tracker-top {
            align-items: center;
          }
          .shell {
            padding: 0;
          }
          .dialog-backdrop {
            align-items: flex-start;
            padding: 24px 10px 14px;
          }
          .dialog-inline-shell {
            padding-top: 0;
          }
          .dialog {
            max-height: calc(100dvh - 36px);
            border-radius: 18px;
          }
          .dialog-contained {
            max-height: none;
          }
          .dialog-actions {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .dialog-bottom-spacer {
            height: 380px;
          }
        }
      </style>
      <ha-card>
        <div class="shell ${isManager && managerColor ? (this._config.manager_style === "background" ? "manager-background" : "manager-colored") : ""}" ${isManager && managerColor ? `style="--mt-manager-accent:${managerColor};--mt-manager-header:${managerHeaderColor}"` : ""}>
          <div class="header ${isManager && this._config.manager_show_title_icon === true ? "header-with-title" : ""}">
            ${isManager && this._config.manager_show_title_icon === true ? `<div class="manager-title-row"><div class="manager-heading" style="color:${managerColor ? "#ffffff" : "var(--primary-text-color)"}"><ha-icon icon="${managerIcon}"></ha-icon><span>${this._escapeHtml(managerTitle)}</span></div><button class="add-button" id="add-tracker">${this._t("addTracker")}</button></div>` : ""}
            ${isManager && this._config.manager_show_title_icon !== true ? `<div class="subtitle ${displayTrackers.length ? "summary-inline" : ""}">${displayTrackers.length ? this._headerSummary(displayTrackers) : this._t("subtitle")}</div>` : ""}
            ${isManager && this._config.manager_show_title_icon !== true ? `<button class="add-button" id="add-tracker">${this._t("addTracker")}</button>` : ""}
          </div>
          ${isManager && this._config.manager_show_title_icon === true ? `<div class="subtitle manager-summary">${displayTrackers.length ? this._headerSummary(displayTrackers) : this._t("subtitle")}</div>` : ""}
          ${(showCategoryFilters && categories.length) ? `<div class="category-filters" role="group" aria-label="${this._t("category")}">
            <button class="category-filter" type="button" data-category-index="-1" aria-pressed="${!this._activeCategory}">${this._t("allCategories")}<span class="category-count">${filterableTrackers.length}</span></button>
            ${categories.map((category, index) => `<button class="category-filter" type="button" data-category-index="${index}" aria-pressed="${category.toLocaleLowerCase() === this._activeCategory.toLocaleLowerCase()}">${this._escapeHtml(category)}<span class="category-count">${categoryCounts.get(category.toLocaleLowerCase()) || 0}</span></button>`).join("")}
          </div>` : ""}
          ${this._error ? `<div class="error">${this._error}</div>` : ""}
          ${this._loading ? `<div class="empty-state">${this._t("loadingTrackers")}</div>` : isCompact ? `<div class="compact-shell">${compactMarkup}</div>` : isBadge ? `<div class="badge-shell">${badgeMarkup}</div>` : `<div class="grid">${trackersMarkup}</div>`}
          ${this._renderDialog()}
        </div>
      </ha-card>
    `;

    this.shadowRoot.getElementById("add-tracker")?.addEventListener("click", () => {
      this._clearAllArms();
      this._openDialog("create");
    });
    this.shadowRoot.querySelectorAll("[data-category-index]").forEach((button) => {
      button.addEventListener("click", () => {
        const categoryIndex = Number(button.dataset.categoryIndex);
        this._activeCategory = categories[categoryIndex] || "";
        this._clearAllArms();
        this._render();
        this.shadowRoot.querySelector(`[data-category-index="${categoryIndex}"]`)?.focus({ preventScroll: true });
      });
    });
    this.shadowRoot.addEventListener("click", (event) => {
      let changed = false;
      if (this._compactResetArmedId) {
        const armedTile = event.target.closest?.(`[data-compact-id="${this._compactResetArmedId}"]`);
        if (!armedTile) {
          this._clearCompactResetArm();
          changed = true;
        }
      }
      if (this._managerResetArmedId) {
        const armedButton = event.target.closest?.(`[data-action="reset"][data-id="${this._managerResetArmedId}"]`);
        if (!armedButton) {
          this._clearManagerResetArm();
          changed = true;
        }
      }
      if (this._managerDeleteArmedId) {
        const armedButton = event.target.closest?.(`[data-action="delete"][data-id="${this._managerDeleteArmedId}"]`);
        if (!armedButton) {
          this._clearManagerDeleteArm();
          changed = true;
        }
      }
      if (this._badgeResetArmedId) {
        const armedBadge = event.target.closest?.(`[data-badge-id="${this._badgeResetArmedId}"]`);
        if (!armedBadge) {
          this._clearBadgeResetArm();
          changed = true;
        }
      }
      if (changed) {
        requestAnimationFrame(() => this._render());
      }
    }, { capture: true });
    this.shadowRoot.querySelectorAll("[data-action]").forEach((button) => {
      button.addEventListener("click", () => {
        this._clearCompactResetArm();
        this._clearBadgeResetArm();
        const tracker = this._trackers.find((item) => item.id === button.dataset.id);
        if (!tracker) return;
        const action = button.dataset.action;
        if (action === "edit") {
          this._clearManagerDeleteArm();
          this._openDialog("edit", tracker);
        }
        if (action === "delete") {
          this._clearManagerResetArm();
          if (this._managerDeleteArmedId === tracker.id) {
            this._managerDeleteArmedId = null;
            this._deleteTracker(tracker);
            return;
          }
          this._managerDeleteArmedId = tracker.id;
          this._render();
          return;
        }
        if (action === "reset") {
          this._clearManagerDeleteArm();
          if (this._managerResetArmedId === tracker.id) {
            this._managerResetArmedId = null;
            this._resetTracker(tracker);
            return;
          }
          this._managerResetArmedId = tracker.id;
          this._render();
        }
      });
    });
    this.shadowRoot.querySelectorAll("[data-compact-id]").forEach((button) => {
      button.addEventListener("click", () => {
        this._clearManagerResetArm();
        this._clearManagerDeleteArm();
        this._clearBadgeResetArm();
        const tracker = this._trackers.find((item) => item.id === button.dataset.compactId);
        if (!tracker) return;
        this._handleCompactTrackerTap(tracker);
      });
    });
    this.shadowRoot.querySelectorAll("[data-badge-id]").forEach((button) => {
      button.addEventListener("click", async () => {
        this._clearCompactResetArm();
        this._clearManagerResetArm();
        this._clearManagerDeleteArm();
        const tracker = this._trackers.find((item) => item.id === button.dataset.badgeId);
        if (!tracker) return;
        if (this._badgeResetArmedId === tracker.id) {
          this._badgeResetArmedId = null;
          await this._resetTracker(tracker);
          return;
        }
        this._badgeResetArmedId = tracker.id;
        this._render();
      });
    });
    this.shadowRoot.querySelectorAll("[data-close-dialog]").forEach((button) => {
      button.addEventListener("click", () => {
        this._clearAllArms();
        this._closeDialog();
      });
    });
    this.shadowRoot.getElementById("tracker-form")?.addEventListener("submit", (event) => {
      this._submitDialog(event);
    });
    this._bindDialogControls();
  }
}

class MaintenanceTrackerManagerEditor extends HTMLElement {
  static get DEFAULT_CONFIG() {
    return {
      mode: "manager",
      compact_count: 8,
      visibility_due_days: 3,
      visibility_overdue_days: 14,
      selected_trackers: [],
      manager_category: "",
      manager_title: "",
      manager_color: "",
      manager_style: "outline",
      manager_background_strength: null,
      manager_icon: "mdi:format-list-bulleted",
      manager_show_title_icon: false,
      compact_show_names: true,
      compact_show_age_lifespan: true,
      compact_show_summary: true,
      compact_show_notes: false,
      compact_show_urgency: false,
      compact_show_tile_background: true,
      compact_show_dial_background: false,
      compact_show_category: false,
    };
  }

  static get DEFAULT_SETTINGS() {
    return {
      notify_on_due: false,
      notify_hour: 7,
      notify_persistent: false,
    };
  }

  constructor() {
    super();
    this._config = {};
    this._trackers = [];
    this._settings = { ...MaintenanceTrackerManagerEditor.DEFAULT_SETTINGS };
    this._loading = false;
    this._settingsSaving = false;
    this._managerIconSearch = new MaintenanceTrackerManager();
  }

  _renderManagerIconResults(query = "") {
    const container = this.shadowRoot?.getElementById("manager-icon-results");
    if (!container) return;
    const search = this._managerIconSearch;
    const options = search._allIconOptions || MaintenanceTrackerManager.ICON_OPTIONS;
    const matches = options
      .map((icon) => ({ icon, score: search._iconQueryScore(icon, query) }))
      .filter((item) => item.score != null)
      .sort((a, b) => a.score - b.score || a.icon.localeCompare(b.icon))
      .slice(0, 30);
    container.replaceChildren();
    for (const { icon } of matches) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "icon-choice";
      button.setAttribute("aria-label", search._iconDisplayLabel(icon));
      button.setAttribute("aria-pressed", String(icon === (this._config?.manager_icon || "mdi:format-list-bulleted")));
      const preview = document.createElement("ha-icon");
      preview.setAttribute("icon", icon);
      button.append(preview);
      button.addEventListener("click", () => this._emitConfig({ manager_icon: icon }));
      container.append(button);
    }
  }

  set hass(hass) {
    const previousDarkMode = this._hass?.themes?.darkMode;
    this._hass = hass;
    if (previousDarkMode !== hass?.themes?.darkMode) {
      const strength = MaintenanceTrackerManager.normalizeBackgroundStrength(this._config?.manager_background_strength, hass?.themes?.darkMode === true);
      const slider = this.shadowRoot?.getElementById("manager-background-strength");
      const output = this.shadowRoot?.getElementById("manager-background-strength-value");
      if (slider) slider.value = String(strength);
      if (output) output.textContent = `${strength}%`;
    }
    if (!this._trackers.length && !this._loading) {
      this._loadTrackers();
    }
  }

  setConfig(config) {
    this._config = {
      ...MaintenanceTrackerManagerEditor.DEFAULT_CONFIG,
      ...config,
    };
    this._render();
  }

  _language() {
    const language = this._hass?.selectedLanguage || this._hass?.language || this._hass?.locale?.language || globalThis.navigator?.language || "en";
    return String(language || "en").toLowerCase().split("-")[0];
  }

  _t(key, replacements = {}) {
    const dictionaries = MaintenanceTrackerManager.TRANSLATIONS;
    const template = dictionaries[this._language()]?.[key] || dictionaries.en[key] || key;
    return template.replace(/\{(\w+)\}/g, (_match, name) => replacements[name] ?? "");
  }

  _normalizeSettings(settings) {
    return {
      notify_on_due: settings?.notify_on_due === true,
      notify_hour: Number(settings?.notify_hour ?? 7),
      notify_persistent: settings?.notify_persistent === true,
    };
  }

  _sortTrackersByTitle(trackers) {
    return [...trackers].sort((left, right) => (left.title || "").localeCompare(right.title || ""));
  }

  async _loadTrackers() {
    if (!this._hass) return;
    this._loading = true;
    this._render();
    try {
      const result = await this._hass.callWS({ type: "maintenance_tracker/list_trackers" });
      this._trackers = this._sortTrackersByTitle(result.trackers || []);
      this._settings = this._normalizeSettings(result.settings);
    } catch (_err) {
      this._trackers = [];
    } finally {
      this._loading = false;
      this._render();
    }
  }

  async _updateSettings(patch) {
    if (!this._hass) return;
    this._settings = { ...this._settings, ...patch };
    this._settingsSaving = true;
    this._render();
    try {
      const result = await this._hass.callWS({
        type: "maintenance_tracker/update_settings",
        ...patch,
      });
      this._settings = this._normalizeSettings(result.settings);
    } catch (_err) {
      // Keep local state optimistic; reload later will reconcile if needed.
    } finally {
      this._settingsSaving = false;
      this._render();
    }
  }

  _emitConfig(patch) {
    this._config = { ...this._config, ...patch };
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: this._config },
        bubbles: true,
        composed: true,
      })
    );
  }

  _notifyHourParts() {
    const rawHour = Number(this._settings?.notify_hour ?? 7);
    const hour24 = Number.isFinite(rawHour) ? Math.max(0, Math.min(23, rawHour)) : 7;
    const meridiem = hour24 >= 12 ? "PM" : "AM";
    const hour12 = hour24 % 12 || 12;
    return { hour12, meridiem };
  }

  _updateNotifyTime({ hour12, meridiem }) {
    const normalizedHour12 = Math.max(1, Math.min(12, Number(hour12) || 12));
    const normalizedMeridiem = meridiem === "PM" ? "PM" : "AM";
    const hour24 =
      normalizedMeridiem === "PM"
        ? (normalizedHour12 % 12) + 12
        : normalizedHour12 % 12;
    this._updateSettings({ notify_hour: hour24 });
  }

  _bindConfigChange(id, patchFactory) {
    this.shadowRoot.getElementById(id)?.addEventListener("change", (event) => {
      this._emitConfig(patchFactory(event));
    });
  }

  _bindSettingsChange(id, patchFactory) {
    this.shadowRoot.getElementById(id)?.addEventListener("change", (event) => {
      this._updateSettings(patchFactory(event));
    });
  }

  _bindEditorControls(notifyTime) {
    this._bindConfigChange("mode", (event) => ({ mode: event.target.value }));
    this._bindConfigChange("manager-category", (event) => ({ manager_category: event.target.value }));
    this._bindConfigChange("manager-title", (event) => ({ manager_title: event.target.value }));
    this.shadowRoot.getElementById("manager-style")?.addEventListener("change", (event) => {
      this._emitConfig({ manager_style: event.target.value });
      this._render();
      this.shadowRoot.getElementById("manager-style")?.focus({ preventScroll: true });
    });
    this.shadowRoot.getElementById("manager-background-strength")?.addEventListener("input", (event) => {
      const output = this.shadowRoot.getElementById("manager-background-strength-value");
      if (output) output.textContent = `${event.target.value}%`;
    });
    this._bindConfigChange("manager-background-strength", (event) => ({ manager_background_strength: Number(event.target.value) }));
    this.shadowRoot.getElementById("manager-background-strength-reset")?.addEventListener("click", () => {
      this._emitConfig({ manager_background_strength: null });
      this._render();
      this.shadowRoot.getElementById("manager-background-strength-reset")?.focus({ preventScroll: true });
    });
    this.shadowRoot.getElementById("manager-icon-search")?.addEventListener("input", async (event) => {
      const query = event.target.value;
      await this._managerIconSearch._ensureAllIconsLoaded();
      if (this.shadowRoot.getElementById("manager-icon-search")?.value === query) this._renderManagerIconResults(query);
    });
    this.shadowRoot.getElementById("manager-icon-search")?.addEventListener("focus", async (event) => {
      await this._managerIconSearch._ensureAllIconsLoaded();
      if (this.shadowRoot.getElementById("manager-icon-search") === event.target) this._renderManagerIconResults(event.target.value);
    });
    this.shadowRoot.getElementById("manager-show-title-icon")?.addEventListener("change", (event) => {
      this._emitConfig({ manager_show_title_icon: event.target.checked });
      this._render();
    });
    this.shadowRoot.querySelectorAll("[data-manager-color]").forEach((button) => {
      button.addEventListener("click", () => {
        const color = button.dataset.managerColor;
        this._emitConfig({ manager_color: color });
        this._render();
        this.shadowRoot.querySelectorAll("[data-manager-color]").forEach((choice) => {
          if (choice.dataset.managerColor === color) choice.focus({ preventScroll: true });
        });
      });
    });
    this._bindConfigChange("compact-count", (event) => ({ compact_count: Number(event.target.value || 4) }));
    this._bindConfigChange("visibility-due-days", (event) => ({ visibility_due_days: Number(event.target.value || 0) }));
    this._bindConfigChange("visibility-overdue-days", (event) => ({ visibility_overdue_days: Number(event.target.value || 0) }));
    this._bindSettingsChange("notify-on-due", (event) => ({ notify_on_due: event.target.checked }));
    this._bindSettingsChange("notify-persistent", (event) => ({ notify_persistent: event.target.checked }));

    this.shadowRoot.getElementById("notify-hour")?.addEventListener("change", (event) => {
      const meridiem = this.shadowRoot.getElementById("notify-meridiem")?.value || "AM";
      this._updateNotifyTime({ hour12: event.target.value, meridiem });
    });
    this.shadowRoot.getElementById("notify-meridiem")?.addEventListener("change", (event) => {
      const hour12 = this.shadowRoot.getElementById("notify-hour")?.value || notifyTime.hour12;
      this._updateNotifyTime({ hour12, meridiem: event.target.value });
    });

    this._bindConfigChange("compact-show-names", (event) => ({ compact_show_names: event.target.checked }));
    this._bindConfigChange("compact-show-age-lifespan", (event) => ({ compact_show_age_lifespan: event.target.checked }));
    this._bindConfigChange("compact-show-summary", (event) => ({ compact_show_summary: event.target.checked }));
    this._bindConfigChange("compact-show-notes", (event) => ({ compact_show_notes: event.target.checked }));
    this._bindConfigChange("compact-show-urgency", (event) => ({ compact_show_urgency: event.target.checked }));
    this._bindConfigChange("compact-show-tile-background", (event) => ({ compact_show_tile_background: event.target.checked }));
    this._bindConfigChange("compact-show-dial-background", (event) => ({ compact_show_dial_background: event.target.checked }));
    this._bindConfigChange("compact-show-category", (event) => ({ compact_show_category: event.target.checked }));

    this.shadowRoot.querySelectorAll("[data-slug]").forEach((checkbox) => {
      checkbox.addEventListener("change", () => {
        const selectedTrackers = Array.from(this.shadowRoot.querySelectorAll("[data-slug]:checked"))
          .map((item) => item.dataset.slug);
        this._emitConfig({ selected_trackers: selectedTrackers });
      });
    });
    this._renderManagerIconResults();
  }

  _render() {
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    const selected = new Set((this._config?.selected_trackers || []).map((item) => `${item}`));
    const mode = this._config?.mode || "manager";
    const notifyTime = this._notifyHourParts();
    const escapeHtml = (value) => `${value || ""}`.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
    const categoryMap = new Map();
    for (const tracker of this._trackers) {
      const category = `${tracker.category || ""}`.trim();
      if (category) categoryMap.set(category.toLocaleLowerCase(), category);
    }
    const configuredCategory = `${this._config?.manager_category || ""}`.trim();
    const backgroundStrength = MaintenanceTrackerManager.normalizeBackgroundStrength(this._config?.manager_background_strength, this._hass?.themes?.darkMode === true);
    if (configuredCategory) categoryMap.set(configuredCategory.toLocaleLowerCase(), configuredCategory);
    const categoryOptions = [...categoryMap.values()].sort((a, b) => a.localeCompare(b));
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; padding: 8px 0; }
        label { display: grid; gap: 6px; font-size: 0.9rem; }
        input, select {
          border: 1px solid rgba(127,127,127,0.22);
          border-radius: 10px;
          padding: 8px 10px;
          font: inherit;
        }
        input:focus-visible, select:focus-visible, button:focus-visible {
          outline: 3px solid var(--primary-color, #0f766e);
          outline-offset: 2px;
        }
        .stack { display: grid; gap: 12px; }
        .picker {
          border: 1px solid rgba(127,127,127,0.16);
          border-radius: 12px;
          padding: 10px;
          display: grid;
          gap: 8px;
        }
        .picker-title {
          font-size: 0.85rem;
          color: var(--secondary-text-color);
        }
        .picker-grid {
          display: grid;
          gap: 8px;
        }
        .picker-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.9rem;
        }
        .picker-item input {
          margin: 0;
        }
        .option-grid {
          display: grid;
          gap: 8px;
        }
        .inline-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 120px;
          gap: 8px;
          align-items: end;
        }
        .help {
          font-size: 0.82rem;
          color: var(--secondary-text-color);
        }
        .color-grid { display: flex; flex-wrap: wrap; gap: 8px; }
        .strength-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .strength-heading output { color: var(--secondary-text-color); font-size: 0.85rem; font-variant-numeric: tabular-nums; }
        .strength-footer { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
        .strength-reset { border: 1px solid var(--divider-color, #777); border-radius: 8px; background: transparent; color: var(--primary-text-color); padding: 5px 10px; font: inherit; cursor: pointer; }
        .strength-reset:disabled { opacity: 0.45; cursor: default; }
        input[type="range"] { width: 100%; padding: 0; border: 0; accent-color: var(--primary-color, #2a9d8f); }
        .color-choice { width: 36px; height: 36px; border-radius: 50%; border: 2px solid var(--divider-color, #777); background: var(--choice-color, var(--card-background-color, #fff)); cursor: pointer; }
        .color-choice[aria-pressed="true"] { outline: 2px solid var(--primary-text-color); outline-offset: 2px; }
        .icon-grid { display: flex; flex-wrap: wrap; gap: 6px; max-height: 220px; overflow-y: auto; }
        .icon-choice { border: 1px solid var(--divider-color, #777); border-radius: 10px; background: transparent; color: var(--primary-text-color); padding: 7px; cursor: pointer; }
        .icon-choice[aria-pressed="true"] { border-color: var(--primary-color, #2a9d8f); background: color-mix(in srgb, var(--primary-color, #2a9d8f) 18%, transparent); }
      </style>
      <div class="stack">
        <label>
          ${this._t("displayMode")}
          <select id="mode">
            <option value="manager" ${mode === "manager" ? "selected" : ""}>${this._t("manager")}</option>
            <option value="compact" ${mode === "compact" ? "selected" : ""}>${this._t("compact")}</option>
            <option value="badge" ${mode === "badge" ? "selected" : ""}>${this._t("badge")}</option>
          </select>
        </label>
        ${mode === "manager" ? `<div class="picker">
          <label>${this._t("managerCategory")}
            <select id="manager-category">
              <option value="">${this._t("allCategories")}</option>
              ${categoryOptions.map((category) => `<option value="${escapeHtml(category)}" ${category.toLocaleLowerCase() === configuredCategory.toLocaleLowerCase() ? "selected" : ""}>${escapeHtml(category)}</option>`).join("")}
            </select>
          </label>
          <label class="picker-item"><input id="manager-show-title-icon" type="checkbox" ${this._config?.manager_show_title_icon === true ? "checked" : ""} /><span>${this._t("showManagerTitleIcon")}</span></label>
          ${this._config?.manager_show_title_icon === true ? `
          <label>${this._t("managerTitle")}<input id="manager-title" value="${escapeHtml(this._config?.manager_title)}" /></label>
          ` : ""}
          <label>${this._t("managerStyle")}<select id="manager-style">
            <option value="outline" ${this._config?.manager_style !== "background" ? "selected" : ""}>${this._t("coloredOutline")}</option>
            <option value="background" ${this._config?.manager_style === "background" ? "selected" : ""}>${this._t("coloredBackground")}</option>
          </select></label>
          <div>${this._t("managerColor")}</div>
          <div class="color-grid">${MaintenanceTrackerManager.MANAGER_COLORS.map((color) => `<button type="button" class="color-choice" data-manager-color="${color.value}" style="--choice-color:${color.value || "var(--card-background-color, #fff)"}" aria-label="${color.name}" aria-pressed="${color.value === (this._config?.manager_color || "")}"></button>`).join("")}</div>
          ${this._config?.manager_style === "background" && this._config?.manager_color ? `<div class="strength-control">
            <div class="strength-heading"><label for="manager-background-strength">${this._t("backgroundColorStrength")}</label><output id="manager-background-strength-value" for="manager-background-strength">${backgroundStrength}%</output></div>
            <input id="manager-background-strength" type="range" min="10" max="70" step="5" value="${backgroundStrength}" />
            <div class="strength-footer"><span class="help">${this._t("backgroundColorStrengthDefault")}</span><button type="button" id="manager-background-strength-reset" class="strength-reset" ${this._config?.manager_background_strength == null ? "disabled" : ""}>${this._t("reset")}</button></div>
          </div>` : ""}
          ${this._config?.manager_show_title_icon === true ? `
          <label>${this._t("managerIcon")}
            <input id="manager-icon-search" type="search" placeholder="${this._t("searchIcons")}" />
          </label>
          <div class="help"><ha-icon icon="${escapeHtml(this._config?.manager_icon || "mdi:format-list-bulleted")}"></ha-icon> ${escapeHtml(this._config?.manager_icon || "mdi:format-list-bulleted")}</div>
          <div id="manager-icon-results" class="icon-grid"></div>
          ` : ""}
        </div>` : ""}
        ${mode !== "manager" ? `<label>
          ${this._t("displayItemCount")}
          <input id="compact-count" type="number" min="1" max="8" value="${Number(this._config?.compact_count || 8)}" />
        </label>
        <div class="picker">
          <div class="picker-title">${this._t("visibility")}</div>
          <label>
            ${this._t("showWhenDueWithin")}
            <input id="visibility-due-days" type="number" min="0" max="3650" value="${Number(this._config?.visibility_due_days ?? 3)}" />
          </label>
          <label>
            ${this._t("showWhileOverdue")}
            <input id="visibility-overdue-days" type="number" min="0" max="3650" value="${Number(this._config?.visibility_overdue_days ?? 14)}" />
          </label>
        </div>` : ""}
        <div class="picker">
          <div class="picker-title">${this._t("notifications")}</div>
          <div class="option-grid">
            <label class="picker-item">
              <input id="notify-on-due" type="checkbox" ${this._settings?.notify_on_due === true ? "checked" : ""} />
              <span>${this._t("sendDueNotifications")}</span>
            </label>
            <label class="picker-item">
              <input id="notify-persistent" type="checkbox" ${this._settings?.notify_persistent === true ? "checked" : ""} />
              <span>${this._t("createPersistentNotifications")}</span>
            </label>
          </div>
          <div class="inline-grid">
            <label>
              ${this._t("notifyHour")}
              <input id="notify-hour" type="number" min="1" max="12" value="${notifyTime.hour12}" />
            </label>
            <label>
              AM / PM
              <select id="notify-meridiem">
                <option value="AM" ${notifyTime.meridiem === "AM" ? "selected" : ""}>AM</option>
                <option value="PM" ${notifyTime.meridiem === "PM" ? "selected" : ""}>PM</option>
              </select>
            </label>
          </div>
          ${this._settingsSaving ? `<div class="help">${this._t("savingNotificationSettings")}</div>` : ""}
        </div>
        ${mode === "compact" ? `<div class="picker">
          <div class="picker-title">${this._t("compactDisplayOptions")}</div>
          <div class="option-grid">
            <label class="picker-item">
              <input id="compact-show-category" type="checkbox" ${this._config?.compact_show_category === true ? "checked" : ""} />
              <span>${this._t("showCategory")}</span>
            </label>
            <label class="picker-item">
              <input id="compact-show-names" type="checkbox" ${this._config?.compact_show_names !== false ? "checked" : ""} />
              <span>${this._t("showNames")}</span>
            </label>
            <label class="picker-item">
              <input id="compact-show-age-lifespan" type="checkbox" ${this._config?.compact_show_age_lifespan !== false ? "checked" : ""} />
              <span>${this._t("showAgeLifespan")}</span>
            </label>
            <label class="picker-item">
              <input id="compact-show-summary" type="checkbox" ${this._config?.compact_show_summary === true ? "checked" : ""} />
              <span>${this._t("showSummary")}</span>
            </label>
            <label class="picker-item">
              <input id="compact-show-notes" type="checkbox" ${this._config?.compact_show_notes === true ? "checked" : ""} />
              <span>${this._t("showNotes")}</span>
            </label>
            <label class="picker-item">
              <input id="compact-show-urgency" type="checkbox" ${this._config?.compact_show_urgency === true ? "checked" : ""} />
              <span>${this._t("showUrgency")}</span>
            </label>
            <label class="picker-item">
              <input id="compact-show-tile-background" type="checkbox" ${this._config?.compact_show_tile_background !== false ? "checked" : ""} />
              <span>${this._t("showTileBackground")}</span>
            </label>
            <label class="picker-item">
              <input id="compact-show-dial-background" type="checkbox" ${this._config?.compact_show_dial_background !== false ? "checked" : ""} />
              <span>${this._t("showDialSurfaces")}</span>
            </label>
          </div>
        </div>` : ""}
        ${mode === "manager" && configuredCategory ? `<div class="help">${this._t("categoryDisplayHelp")}</div>` : `<div class="picker">
          <div class="picker-title">${this._t("trackersToDisplay")}</div>
          <div class="help">${this._t("trackerDisplayHelp")}</div>
          ${this._loading ? `<div class="help">${this._t("loadingTrackers")}</div>` : this._trackers.length ? `
            <div class="picker-grid">
              ${this._trackers.map((tracker) => `
                <label class="picker-item">
                  <input type="checkbox" data-slug="${tracker.slug}" ${selected.has(tracker.slug) ? "checked" : ""} />
                  <span>${tracker.title}</span>
                </label>
              `).join("")}
            </div>
          ` : `<div class="help">${this._t("noTrackers")}</div>`}
        </div>`}
      </div>
    `;
    this._bindEditorControls(notifyTime);
  }
}

customElements.define("maintenance-tracker-manager", MaintenanceTrackerManager);
customElements.define("maintenance-tracker-manager-editor", MaintenanceTrackerManagerEditor);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "maintenance-tracker-manager",
  name: "Maintenance Tracker Manager",
  description: "Contained maintenance tracker manager with circular dial cards.",
});
