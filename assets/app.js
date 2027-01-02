(() => {
  const D = window.LT_DATA || { dungeons: [], titles: [] };
  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

  const normalize = (value) => String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  const THEME_KEY = "lt-theme";
  const MONSTER_COMPLETION_KEY = "lt-monster-illustration-completion-v1";
  const TITLE_PROGRESS_KEY = "lt-title-progress-v1";
  const ACHIEVEMENT_COMPLETION_KEY = "lt-dungeon-achievement-completion-v1";
  const CONQUEST_COMPLETION_KEY = "lt-dungeon-conquest-completion-v1";
  const MI = window.LT_MONSTER_ILLUSTRATIONS || { dungeons: {} };

  // Dungeon-card title names can differ from Title Tracker titlebook recipes.
  const DUNGEON_TITLE_OVERRIDES = {
    "champion's memorial": ["Randine"]
  };
  const UL = window.LT_DUNGEON_UNIQUE_LOOT || { dungeons: {} };
  const ACH = window.LT_DUNGEON_ACHIEVEMENTS || { dungeons: {} };
  const SCENARIO = window.LT_SCENARIO_DATA || { dungeons: {} };
  const UPCOMING_ITEMS_BY_NAME = new Map((window.LT_UPCOMING_ITEMS || []).filter((item) => item?.itemName).map((item) => [normalize(item.itemName), item]));

  const VIEW_MODE_KEY = "lt-illustration-view-mode-v1";
  const viewModeButtons = [...document.querySelectorAll("[data-view-mode]")];
  function applyViewMode(mode) {
    const selected = mode === "detailed" ? "detailed" : "simplified";
    document.body.classList.toggle("simplified-view", selected === "simplified");
    viewModeButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.viewMode === selected)));
  }
  applyViewMode(localStorage.getItem(VIEW_MODE_KEY));
  viewModeButtons.forEach((button) => button.addEventListener("click", () => {
    const selected = button.dataset.viewMode === "detailed" ? "detailed" : "simplified";
    localStorage.setItem(VIEW_MODE_KEY, selected);
    applyViewMode(selected);
  }));


  function loadAchievementCompletion() {
    try {
      const raw = JSON.parse(localStorage.getItem(ACHIEVEMENT_COMPLETION_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch {
      return {};
    }
  }

  const achievementCompletionState = loadAchievementCompletion();

  function achievementCompletionKey(dungeonName, achievement) {
    return `${normalize(dungeonName)}::${normalize(achievement?.name)}::${normalize(achievement?.objective)}`;
  }

  function saveAchievementCompletion() {
    localStorage.setItem(ACHIEVEMENT_COMPLETION_KEY, JSON.stringify(achievementCompletionState));
  }

  const FIELD_ACHIEVEMENT_COMPLETION_KEY = "lt-field-achievement-completion-v1";
  function loadFieldAchievementCompletion() {
    try {
      const raw = JSON.parse(localStorage.getItem(FIELD_ACHIEVEMENT_COMPLETION_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch {
      return {};
    }
  }
  const fieldAchievementCompletionState = loadFieldAchievementCompletion();

  function achievementIsComplete(dungeonName, achievement) {
    const key = achievementCompletionKey(dungeonName, achievement);
    if (achievementCompletionState[key] === true) return true;
    const legacyField = String(achievement?.legacyFieldName || "").trim();
    if (!legacyField) return false;
    const legacyKey = `${legacyField}::${achievement?.name || ""}::${achievement?.objective || ""}`;
    if (fieldAchievementCompletionState[legacyKey] !== true) return false;
    achievementCompletionState[key] = true;
    saveAchievementCompletion();
    return true;
  }

  function loadTitleProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(TITLE_PROGRESS_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch {
      return {};
    }
  }

  function titleRecordsForDungeon(dungeonName) {
    const wanted = normalize(dungeonName);
    return (D.titles || []).filter((title) => normalize(title.dungeon) === wanted);
  }

  function loadMonsterCompletion() {
    try {
      const raw = JSON.parse(localStorage.getItem(MONSTER_COMPLETION_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch {
      return {};
    }
  }

  const monsterCompletionState = loadMonsterCompletion();

  // Move completion for the three illustrations formerly assigned to Flower Valley
  // without affecting the remaining field illustrations or reviving unchecked rows.
  try {
    const fieldKey="lt-field-monster-illustration-completion-v1";
    const fieldState=JSON.parse(localStorage.getItem(fieldKey)||"{}");
    let moved=false;
    for(const name of ["Fairy Coa","Fairy Oberon and Titania","Fairy Mountain Kong"]){
      const oldKey="Flower Valley::"+name;
      if(!Object.prototype.hasOwnProperty.call(fieldState,oldKey))continue;
      if(fieldState[oldKey])monsterCompletionState[monsterCompletionKey("TAID Flower Valley",name)]=true;
      delete fieldState[oldKey];
      moved=true;
    }
    if(moved){
      saveMonsterCompletion();
      localStorage.setItem(fieldKey,JSON.stringify(fieldState));
    }
  } catch {}


  function monsterEntryName(monster) {
    return typeof monster === "string" ? monster : String(monster?.name || "");
  }

  function monsterEntryLevel(monster) {
    if (!monster || typeof monster === "string") return "";
    return String(monster.level || "").trim();
  }

  function monsterEntryGroup(monster) {
    if (!monster || typeof monster === "string") return "";
    return String(monster.group || "").trim();
  }

  function monsterEntryLabel(monster) {
    const name = monsterEntryName(monster);
    const level = monsterEntryLevel(monster);
    const group = monsterEntryGroup(monster);
    const tag = level || ((group === "Boss Monster" || group === "Mutant Monster" || group === "SLv Boss Monster") ? group : "");
    return tag ? `${name} (${tag})` : name;
  }

  function normalizeMonsterIllustrationStats(values) {
    const result = values.map((value) => String(value || "").trim()).filter(Boolean);
    const pairs = [
      { left: /^Minimum Attack\s+(.+)$/i, right: /^Maximum Attack\s+(.+)$/i, label: "Dual Damage" },
      { left: /^Weapon Minimum Attack\s+(.+)$/i, right: /^Weapon Maximum Attack\s+(.+)$/i, label: "Dual Damage" },
      { left: /^Magic(?:al)? Back Attack Damage\s+(.+)$/i, right: /^Physical Back Attack Damage\s+(.+)$/i, label: "Dual Back Attack Damage" },
    ];
    for (const pair of pairs) {
      let index = 0;
      while (index < result.length) {
        const left = pair.left.exec(result[index]);
        if (!left) {
          index += 1;
          continue;
        }
        const rightIndex = result.findIndex((stat, statIndex) => {
          if (statIndex === index) return false;
          const match = pair.right.exec(stat);
          return match && match[1] === left[1];
        });
        if (rightIndex < 0) {
          index += 1;
          continue;
        }
        const keepIndex = Math.min(index, rightIndex);
        const removeIndex = Math.max(index, rightIndex);
        result[keepIndex] = `${pair.label} ${left[1]}`;
        result.splice(removeIndex, 1);
        index = keepIndex + 1;
      }
    }
    return result;
  }

  function monsterEntryStats(monster) {
    if (!monster || typeof monster === "string") return [];
    const stats = Array.isArray(monster.stats)
      ? monster.stats
      : ["stat_1", "stat_2", "stat_3", "stat_4", "stat_5"].map((key) => monster[key]);
    return normalizeMonsterIllustrationStats(stats);
  }

  function monsterCompletionKey(dungeonName, monsterName) {
    return `${normalize(dungeonName)}::${normalize(monsterEntryName(monsterName))}`;
  }

  function saveMonsterCompletion() {
    localStorage.setItem(MONSTER_COMPLETION_KEY, JSON.stringify(monsterCompletionState));
  }

  function monsterIllustrationsFor(dungeonName) {
    const direct = MI.dungeons?.[dungeonName];
    if (Array.isArray(direct)) return direct;
    const wanted = normalize(dungeonName);
    const match = Object.entries(MI.dungeons || {}).find(([name]) => normalize(name) === wanted);
    return match ? match[1] : [];
  }

  function uniqueLootFor(dungeonName) {
    const cleanLoot = (items) => (Array.isArray(items) ? items : []).filter((item) => {
      const value = normalize(item);
      return value && !["none", "n a", "na", "no unique loot", "not applicable"].includes(value);
    });
    const direct = UL.dungeons?.[dungeonName];
    if (Array.isArray(direct)) return cleanLoot(direct);
    const wanted = normalize(dungeonName);
    const match = Object.entries(UL.dungeons || {}).find(([name]) => normalize(name) === wanted);
    return match ? cleanLoot(match[1]) : [];
  }

  function achievementsFor(dungeonName) {
    const direct = ACH.dungeons?.[dungeonName];
    if (Array.isArray(direct)) return direct;
    const wanted = normalize(dungeonName);
    const match = Object.entries(ACH.dungeons || {}).find(([name]) => normalize(name) === wanted);
    return match ? match[1] : [];
  }

  function scenarioFor(dungeonName) {
    const direct = SCENARIO.dungeons?.[dungeonName];
    if (direct && typeof direct === "object") {
      return {
        main: Array.isArray(direct.main) ? direct.main : [],
        sub: Array.isArray(direct.sub) ? direct.sub : []
      };
    }
    const wanted = normalize(dungeonName);
    const match = Object.entries(SCENARIO.dungeons || {}).find(([name]) => normalize(name) === wanted);
    const value = match?.[1] || {};
    return {
      main: Array.isArray(value.main) ? value.main : [],
      sub: Array.isArray(value.sub) ? value.sub : []
    };
  }

  const UNIQUE_LOOT_CATEGORY_LABELS = {
    weapon: "Weapon",
    armor: "Armor",
    accessories: "Accessories",
    badge: "Badge",
    textbook: "Textbook",
    necklace: "Necklace",
    belt: "Belt",
    sticker: "Sticker",
    brooch: "Brooch",
    charm: "Charm",
    totem: "Totem",
    gem: "Gem",
    watch: "Watch",
    relic: "Relic",
    "zodiac-materials": "Zodiac Materials"
  };

  function uniqueLootCategory(itemName) {
    const text = String(itemName || "").toLowerCase();
    if (/bottle of (?:blue|shining|orange) stars|zodiac/.test(text)) return "zodiac-materials";
    if (/badge/.test(text)) return "badge";
    if (/textbook|manual|tome/.test(text)) return "textbook";
    if (/necklace/.test(text)) return "necklace";
    if (/belt/.test(text)) return "belt";
    if (/sticker/.test(text)) return "sticker";
    if (/brooch/.test(text)) return "brooch";
    if (/charm/.test(text)) return "charm";
    if (/totem/.test(text)) return "totem";
    if (/watch/.test(text)) return "watch";
    if (/relic/.test(text)) return "relic";
    if (/gem/.test(text)) return "gem";
    if (/elemental stone|sword|blade|dagger|bow|gun|staff|rod|spear|lance|mace|hammer|axe|orb|wand|weapon|knuckle|guitar|shield/.test(text)) return "weapon";
    if (/helmet|helm|armor|armour|glove|gauntlet|boot|shoe|pants|stockings|coat|robe|jacket|top|bottom|set\b/.test(text)) return "armor";
    if (/ring|earring|glasses|goggles|earmuff|bracelet|accessor|tattoo/.test(text)) return "accessories";
    return "accessories";
  }

  function loadConquestCompletion() {
    try {
      const raw = JSON.parse(localStorage.getItem(CONQUEST_COMPLETION_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch {
      return {};
    }
  }

  const conquestCompletionState = loadConquestCompletion();

  function conquestCompletionKey(dungeonName) {
    return normalize(dungeonName);
  }

  function saveConquestCompletion() {
    localStorage.setItem(CONQUEST_COMPLETION_KEY, JSON.stringify(conquestCompletionState));
  }

  function renderLastSync() {
    const el = $("last-sync");
    if (!el) return;
    const raw = D.lastSyncedAt;
    if (!raw) {
      el.textContent = "Not available";
      el.removeAttribute("datetime");
      return;
    }
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) {
      el.textContent = String(raw);
      return;
    }
    el.dateTime = date.toISOString();
    el.textContent = date.toLocaleString(undefined, {
      year: "numeric", month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit", timeZoneName: "short"
    });
    el.title = `Google Sheet sync completed at ${date.toISOString()}`;
  }
  const expandedState = new Map();

  function preferredTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }

  function savedThemeMode() {
    const saved = localStorage.getItem(THEME_KEY);
    return ["system", "light", "dark"].includes(saved) ? saved : "system";
  }

  function applyTheme(mode) {
    const resolved = mode === "system" ? preferredTheme() : mode;
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
    const button = $("theme-toggle");
    if (button) {
      const icon = mode === "light" ? "☀" : mode === "dark" ? "☾" : "◐";
      const label = mode.charAt(0).toUpperCase() + mode.slice(1);
      button.textContent = icon;
      button.title = `Theme: ${label}`;
      button.setAttribute("aria-label", `Theme: ${label}. Click to switch theme.`);
      button.dataset.mode = mode;
    }
  }

  function cycleTheme() {
    const current = savedThemeMode();
    const next = current === "system" ? "light" : current === "light" ? "dark" : "system";
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  }

  function parseLevel(raw) {
    const text = String(raw || "").trim().toUpperCase().replace(/\s+/g, "");
    let match;
    if ((match = text.match(/^SL(?:V)?\.?([0-9]+)/))) return { type: "slv", value: Number(match[1]) };
    if ((match = text.match(/^UL(?:V)?\.?([0-9]+)/))) return { type: "ulv", value: Number(match[1]) };
    if ((match = text.match(/^LV\.?([0-9]+)/))) return { type: "lv", value: Number(match[1]) };
    if ((match = text.match(/^([0-9]+)/))) return { type: "lv", value: Number(match[1]) };
    return { type: "other", value: 0 };
  }

  function categoryFor(raw) {
    const { type, value } = parseLevel(raw);
    if (type === "lv" && value >= 1 && value <= 235) return "lv-1-235";
    if (type === "ulv" && value >= 1 && value <= 9999) return "ulv-1-9999";
    if (type === "slv") return "slv-1-plus";
    return "other";
  }

  function displayLevel(raw) {
    const { type, value } = parseLevel(raw);
    if (type === "ulv") return `ULv. ${value}`;
    if (type === "slv") return `SLv. ${value}`;
    if (type === "lv") return `Lv. ${value}`;
    return String(raw || "—");
  }

  function addOrMergeItem(items, name, flags = {}) {
    if (!name) return;
    const key = normalize(name.replace(/\s*\(event\)\s*$/i, ""));
    let item = items.find((entry) => normalize(entry.name.replace(/\s*\(event\)\s*$/i, "")) === key);
    if (!item) {
      item = { name, titleMaterial: false, badge5Material: false, awakeningQuesting: false, legendQuesting: false, upcomingChange: null };
      items.push(item);
    }
    item.titleMaterial = item.titleMaterial || Boolean(flags.titleMaterial);
    item.badge5Material = item.badge5Material || Boolean(flags.badge5Material);
    item.awakeningQuesting = item.awakeningQuesting || Boolean(flags.awakeningQuesting);
    item.legendQuesting = item.legendQuesting || Boolean(flags.legendQuesting);
    item.upcomingChange = item.upcomingChange || UPCOMING_ITEMS_BY_NAME.get(normalize(cleanItemName(name))) || null;
  }

  function buildDungeonList() {
    const map = new Map();

    for (const dungeon of D.dungeons || []) {
      const key = normalize(dungeon.name);
      const entry = {
        ...dungeon,
        name: dungeon.name,
        level: dungeon.level,
        items: [],
        titleNames: []
      };
      for (const item of dungeon.loot || []) {
        addOrMergeItem(entry.items, item.name, item);
      }
      for (const item of dungeon.badgeMaterials || []) addOrMergeItem(entry.items, item, { badge5Material: true });
      map.set(key, entry);
    }

    for (const title of D.titles || []) {
      if (!title.dungeon) continue;
      const key = normalize(title.dungeon);
      let entry = map.get(key);
      if (!entry) {
        entry = {
          name: title.dungeon,
          level: title.dungeonLevel || title.level || "",
          entriesPerDay: null,
          badgeMaterials: [],
          items: [],
          titleNames: []
        };
        map.set(key, entry);
      }
      if (!entry.level && title.dungeonLevel) entry.level = title.dungeonLevel;
      if (title.title && !entry.titleNames.includes(title.title)) entry.titleNames.push(title.title);
      for (const material of title.materials || []) {
        if (/^\s*[\d,.]+\s+ely\s*$/i.test(material)) continue;
        addOrMergeItem(entry.items, material, { titleMaterial: true });
      }
    }

    return [...map.values()].sort((a, b) => {
      const pa = parseLevel(a.level), pb = parseLevel(b.level);
      const order = { lv: 0, ulv: 1, slv: 2, other: 3 };
      return (order[pa.type] - order[pb.type]) || (pa.value - pb.value) || a.name.localeCompare(b.name);
    });
  }

  const dungeons = buildDungeonList();
  const checkboxes = [...document.querySelectorAll('#range-filters input[type="checkbox"]')];
  const allBox = checkboxes.find((box) => box.value === "all");
  const rangeBoxes = checkboxes.filter((box) => box.value !== "all");
  const lootFilterToggle = $("loot-filter-toggle");
  const lootFilterPopover = $("loot-filter-popover");
  const lootFilterLabel = $("loot-filter-label");
  const lootFilterClear = $("loot-filter-clear");
  const lootCategoryBoxes = [...document.querySelectorAll('#loot-filter-popover input[type="checkbox"]')];

  function selectedLootCategories() {
    return new Set(lootCategoryBoxes.filter((box) => box.checked).map((box) => box.value));
  }

  function updateLootFilterLabel() {
    if (!lootFilterLabel) return;
    const selected = [...selectedLootCategories()];
    if (!selected.length) lootFilterLabel.textContent = "Unique Loot";
    else if (selected.length === 1) lootFilterLabel.textContent = `Unique Loot: ${UNIQUE_LOOT_CATEGORY_LABELS[selected[0]] || selected[0]}`;
    else lootFilterLabel.textContent = `Unique Loot: ${UNIQUE_LOOT_CATEGORY_LABELS[selected[0]] || selected[0]} + ${selected.length - 1}`;
    lootFilterToggle?.classList.toggle("active", selected.length > 0);
  }

  function setLootPopoverOpen(open) {
    if (!lootFilterPopover || !lootFilterToggle) return;
    lootFilterPopover.classList.toggle("hidden", !open);
    lootFilterToggle.setAttribute("aria-expanded", String(open));
  }

  const conquestFilterToggle = $("conquest-filter-toggle");
  const conquestFilterPopover = $("conquest-filter-popover");
  const conquestFilterLabel = $("conquest-filter-label");
  const conquestFilterClear = $("conquest-filter-clear");
  const conquestFilterGroups = $("conquest-filter-groups");
  const monsterStatFilterToggle = $("monster-stat-filter-toggle");
  const monsterStatFilterPopover = $("monster-stat-filter-popover");
  const monsterStatFilterLabel = $("monster-stat-filter-label");
  const monsterStatFilterClear = $("monster-stat-filter-clear");
  const monsterStatFilterGroups = $("monster-stat-filter-groups");

  function conquestStatDescriptor(reward) {
    const text = String(reward || "").trim();
    if (!text) return null;
    const parts = text.match(/^(.+?)\s*\+\s*[\d,.]+\s*%?\s*$/);
    const name = (parts ? parts[1] : text).trim();
    return { name, key: normalize(name) };
  }

  function buildConquestStatOptions(records) {
    const choices = new Map();
    for (const dungeon of records) {
      for (const reward of dungeon.conquestRewards || []) {
        const stat = conquestStatDescriptor(reward);
        if (stat && !choices.has(stat.key)) choices.set(stat.key, stat);
      }
    }
    return [...choices.values()].sort((a,b) => a.name.localeCompare(b.name));
  }

  const conquestStatOptions = buildConquestStatOptions(dungeons);
  if (conquestFilterGroups) {
    conquestFilterGroups.innerHTML = conquestStatOptions.map((stat) =>
      `<label><input type="checkbox" value="${esc(stat.key)}"><span class="conquest-stat-label">${esc(stat.name)}</span></label>`
    ).join("") || '<p class="loot-filter-help">No conquest stats are available yet.</p>';
  }
  const conquestStatBoxes = [...document.querySelectorAll('#conquest-filter-groups input[type="checkbox"]')];

  function selectedConquestStats() {
    return new Set(conquestStatBoxes.filter((box) => box.checked).map((box) => box.value));
  }

  function dungeonMatchesConquestStats(dungeon, selected) {
    return selected.size === 0 || (dungeon.conquestRewards || []).some((reward) => {
      const stat = conquestStatDescriptor(reward);
      return stat && selected.has(stat.key);
    });
  }

  function updateConquestFilterLabel() {
    if (!conquestFilterLabel) return;
    const count = selectedConquestStats().size;
    conquestFilterLabel.textContent = count ? `Dungeon Conquest Stats (${count})` : "Dungeon Conquest Stats";
    conquestFilterToggle?.classList.toggle("active", count > 0);
  }

  function setConquestPopoverOpen(open) {
    if (!conquestFilterPopover || !conquestFilterToggle) return;
    conquestFilterPopover.classList.toggle("hidden", !open);
    conquestFilterToggle.setAttribute("aria-expanded", String(open));
  }

  function monsterIllustrationStatDescriptor(value) {
    const text = String(value || "").trim();
    if (!text) return null;
    const parts = text.match(/^(.+?)\s*\+\s*[\d,.]+\s*%?\s*$/);
    const name = (parts ? parts[1] : text).trim();
    return name ? { name, key: normalize(name) } : null;
  }

  function monsterIllustrationStatDescriptors(value) {
    const text = String(value || "").trim();
    const parts = (text.match(/\+/g) || []).length > 1 ? text.split(/,\s*(?=[^,]*\+\s*[\d,.]+)/) : [text];
    return parts.map(monsterIllustrationStatDescriptor).filter(Boolean);
  }

  function buildMonsterIllustrationStatOptions(records) {
    const choices = new Map();
    for (const dungeon of records) {
      for (const monster of monsterIllustrationsFor(dungeon.name)) {
        for (const rawStat of monsterEntryStats(monster)) {
          for (const stat of monsterIllustrationStatDescriptors(rawStat)) {
            if (!choices.has(stat.key)) choices.set(stat.key, stat);
          }
        }
      }
    }
    return [...choices.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  const monsterIllustrationStatOptions = buildMonsterIllustrationStatOptions(dungeons);
  if (monsterStatFilterGroups) {
    monsterStatFilterGroups.innerHTML = monsterIllustrationStatOptions.map((stat) =>
      '<label><input type="checkbox" value="' + esc(stat.key) + '"><span class="monster-stat-label">' + esc(stat.name) + '</span></label>'
    ).join("") || '<p class="loot-filter-help">No Monster Illustration stats are available yet.</p>';
  }
  const monsterStatBoxes = [...document.querySelectorAll('#monster-stat-filter-groups input[type="checkbox"]')];

  function selectedMonsterIllustrationStats() {
    return new Set(monsterStatBoxes.filter((box) => box.checked).map((box) => box.value));
  }

  function dungeonMatchesMonsterIllustrationStats(dungeon, selected) {
    return selected.size === 0 || monsterIllustrationsFor(dungeon.name).some((monster) =>
      monsterEntryStats(monster).flatMap(monsterIllustrationStatDescriptors).some((stat) => selected.has(stat.key))
    );
  }

  function updateMonsterStatFilterLabel() {
    if (!monsterStatFilterLabel) return;
    const count = selectedMonsterIllustrationStats().size;
    monsterStatFilterLabel.textContent = count ? 'Monster Illustration Stats (' + count + ')' : 'Monster Illustration Stats';
    monsterStatFilterToggle?.classList.toggle("active", count > 0);
  }

  function setMonsterStatPopoverOpen(open) {
    if (!monsterStatFilterPopover || !monsterStatFilterToggle) return;
    monsterStatFilterPopover.classList.toggle("hidden", !open);
    monsterStatFilterToggle.setAttribute("aria-expanded", String(open));
  }

  function selectedRanges() {
    if (allBox.checked) return new Set(["all"]);
    return new Set(rangeBoxes.filter((box) => box.checked).map((box) => box.value));
  }

  function hasDungeonConquest(dungeon) {
    return Array.isArray(dungeon?.conquestRewards) && dungeon.conquestRewards.length > 0;
  }

  function dungeonOverallState(dungeon) {
    const illustrations = monsterIllustrationsFor(dungeon.name);
    const titles = titleRecordsForDungeon(dungeon.name);
    const titleProgressState = loadTitleProgress();
    const achievements = achievementsFor(dungeon.name);
    const monsterDone = illustrations.filter((monster) => monsterCompletionState[monsterCompletionKey(dungeon.name, monster)] === true).length;
    const titleDone = titles.filter((title) => titleProgressState?.[title.id]?.complete === true).length;
    const achievementDone = achievements.filter((achievement) => achievementIsComplete(dungeon.name, achievement)).length;
    const conquestTotal = hasDungeonConquest(dungeon) ? 1 : 0;
    const conquestDone = conquestTotal && conquestCompletionState[conquestCompletionKey(dungeon.name)] === true ? 1 : 0;
    const total = illustrations.length + titles.length + achievements.length + conquestTotal;
    const done = monsterDone + titleDone + achievementDone + conquestDone;
    return { total, done, complete: total === 0 || done === total };
  }

  function itemType(item) {
    const name = String(item?.name || "");
    if (/\(Equipment\)\s*$/i.test(name)) return "equipment";
    if (/\(Event\)\s*$/i.test(name)) return "event";
    if (/\(ETC\)\s*$/i.test(name)) return "etc";
    return "other";
  }

  function cleanItemName(name) {
    return String(name || "").replace(/\s*\((?:Equipment|Event|ETC)\)\s*$/i, "").trim();
  }

  function collectDungeonMaterials(items) {
    // The same material can arrive from the drop table and the title/badge paths
    // with different category suffixes. Merge only for display, keeping all flags.
    const materials = new Map();
    for (const item of items || []) {
      if (itemType(item) === "equipment") continue;
      const name = cleanItemName(item.name).replace(/\s*\((?:Consume|Other)\)\s*$/i, "").trim();
      const key = normalize(name);
      if (!key) continue;
      let merged = materials.get(key);
      if (!merged) {
        merged = { ...item, name };
        materials.set(key, merged);
      } else {
        for (const flag of ["titleMaterial", "badge5Material", "awakeningQuesting", "legendQuesting"]) {
          merged[flag] = Boolean(merged[flag] || item[flag]);
        }
        merged.upcomingChange = merged.upcomingChange || item.upcomingChange || null;
      }
    }
    return [...materials.values()];
  }

  function updateProgressSummary() {
    let monsterTotal = 0;
    let monsterDone = 0;
    for (const dungeon of dungeons) {
      const monsters = monsterIllustrationsFor(dungeon.name);
      monsterTotal += monsters.length;
      monsterDone += monsters.filter((monster) => monsterCompletionState[monsterCompletionKey(dungeon.name, monster)] === true).length;
    }
    const monsterLeft = Math.max(0, monsterTotal - monsterDone);
    const monsterTotalEl = $("monster-progress-total");
    if (monsterTotalEl) monsterTotalEl.textContent = monsterTotal ? `${monsterDone}/${monsterTotal} complete · ${monsterLeft} left` : "No illustrations listed";
  }

  function updateExpandAllButton() {
    const button = $("expand-all");
    const cards = [...document.querySelectorAll("#dungeon-grid .dungeon-card.expandable")];
    const allExpanded = cards.length > 0 && cards.every((card) => card.classList.contains("expanded"));
    button.textContent = allExpanded ? "Close All" : "Expand All";
    button.setAttribute("aria-label", allExpanded ? "Close all dungeon details" : "Expand all dungeon details");
    button.title = allExpanded ? "Return all dungeons to summary view" : "Show full lists for all visible dungeons";
  }

  function render() {
    const query = normalize($("search").value);
    const ranges = selectedRanges();
    const selectedLoot = selectedLootCategories();
    const selectedConquest = selectedConquestStats();
    const selectedMonsterStats = selectedMonsterIllustrationStats();
    const completionStatus = $("completion-status")?.value || "all";
    const visible = dungeons.filter((dungeon) => {
      const category = categoryFor(dungeon.level);
      if (!ranges.has("all") && !ranges.has(category)) return false;
      if (!dungeonMatchesConquestStats(dungeon, selectedConquest)) return false;
      if (!dungeonMatchesMonsterIllustrationStats(dungeon, selectedMonsterStats)) return false;

      if (completionStatus !== "all") {
        const overall = dungeonOverallState(dungeon);
        if (completionStatus === "complete" && !overall.complete) return false;
        if (completionStatus === "incomplete" && overall.complete) return false;
      }

      const dungeonUniqueLoot = uniqueLootFor(dungeon.name);
      // Include newly released equipment before the wiki lists its unique loot.
      if (["dng_139", "dng_140"].includes(dungeon.id)) {
        dungeonUniqueLoot.push(...dungeon.items.filter(item => itemType(item)==="equipment").map(item => cleanItemName(item.name)));
      }
      if (selectedLoot.size > 0) {
        if (!dungeonUniqueLoot.length) return false;
        const categories = new Set(dungeonUniqueLoot.map(uniqueLootCategory));
        if (![...selectedLoot].some((lootCategory) => categories.has(lootCategory))) return false;
      }

      if (!query) return true;
      const haystack = normalize([
        dungeon.name,
        displayLevel(dungeon.level),
        ...(dungeon.items || []).map((item) => item.name),
        ...monsterIllustrationsFor(dungeon.name).map(monsterEntryLabel),
        ...dungeonUniqueLoot,
        ...(dungeon.titleNames || [])
      ].join(" "));
      return haystack.includes(query);
    });

    $("dungeon-grid").innerHTML = visible.map((dungeon) => {
      const itemPriority = (item) => {
        if (item.titleMaterial) return 2;
        if (item.badge5Material) return 3;
        return 4;
      };

      const materials = collectDungeonMaterials(dungeon.items);
      materials.sort((a, b) => itemPriority(a) - itemPriority(b) || a.name.localeCompare(b.name));

      const renderFlags = (item) => [
        item.titleMaterial ? '<span class="flag title" title="Used for a title">Title</span>' : "",
        item.badge5Material ? '<span class="flag badge5" title="Material used for Badge 5">Badge 5</span>' : "",
        item.awakeningQuesting ? '<span class="flag questing-tag awakening-questing" title="Awakening Questing">AQ</span>' : "",
        item.legendQuesting ? '<span class="flag questing-tag legend-questing" title="Legend Questing">LQ</span>' : "",
        item.upcomingChange ? '<span class="flag upcoming-change" title="Expected to be replaced in an upcoming update">Upcoming</span>' : ""
      ].join("");

      const illustrations = monsterIllustrationsFor(dungeon.name);
      const monsterDone = illustrations.filter((monster) => monsterCompletionState[monsterCompletionKey(dungeon.name, monster)] === true).length;
      const monsterRows = illustrations.map((monster) => {
        const name = monsterEntryName(monster);
        const label = monsterEntryLabel(monster);
        const key = monsterCompletionKey(dungeon.name, monster);
        const checked = monsterCompletionState[key] === true;
        const stats = monsterEntryStats(monster);
        const notes = typeof monster === "string" ? "" : String(monster?.notes || "").trim();
        return `<label class="monster-illustration-row${checked ? " completed" : ""}" data-monster-key="${esc(key)}">
          <input class="monster-check" type="checkbox" ${checked ? "checked" : ""} aria-label="Mark ${esc(name)} illustration as completed">
          <span class="monster-entry-copy">
            <span class="monster-entry-label">${esc(label)}</span>
            ${stats.length ? `<span class="monster-entry-stats"${notes ? ` title="${esc(notes)}"` : ""}>${stats.map(esc).join(" · ")}</span>` : ""}
          </span>
        </label>`;
      }).join("");
      const monsterSectionHtml = illustrations.length ? `<section class="monster-illustration-section">
        <div class="monster-illustration-head">
          <strong>Monster Illustration</strong>
          <span class="monster-head-actions">
            <label class="monster-select-all" title="Select or clear all Monster Illustrations for ${esc(dungeon.name)}">
              <input class="monster-select-all-check" type="checkbox" ${monsterDone === illustrations.length ? "checked" : ""} aria-label="Select all Monster Illustrations for ${esc(dungeon.name)}">
              <span>All</span>
            </label>
            <span class="monster-progress">Done ${monsterDone}/${illustrations.length}</span>
          </span>
        </div>
        <div class="monster-illustration-list">${monsterRows}</div>
      </section>` : "";

      const uniqueLoot = uniqueLootFor(dungeon.name);
      const uniqueLootSectionHtml = uniqueLoot.length ? `<section class="unique-loot-section">
        <div class="unique-loot-head"><strong>Unique Loot</strong><span class="unique-loot-items">${uniqueLoot.map(esc).join(" · ")}</span></div>
      </section>` : "";

      const achievements = achievementsFor(dungeon.name);
      const achievementDone = achievements.filter((achievement) => achievementIsComplete(dungeon.name, achievement)).length;
      const achievementSectionHtml = achievements.length ? `<section class="dungeon-achievement-section">
        <div class="dungeon-achievement-head">
          <div class="dungeon-achievement-title"><span class="dungeon-achievement-heading">Achievement</span><span class="achievement-count">${achievements.length}</span></div>
          <span class="dungeon-achievement-progress">Done ${achievementDone}/${achievements.length}</span>
        </div>
        <div class="dungeon-achievement-list">${achievements.map((achievement) => {
          const key = achievementCompletionKey(dungeon.name, achievement);
          const checked = achievementIsComplete(dungeon.name, achievement);
          return `<label class="dungeon-achievement-row${checked ? " completed" : ""}" data-achievement-key="${esc(key)}">
            <input class="achievement-check" type="checkbox" ${checked ? "checked" : ""} aria-label="Mark ${esc(achievement.name)} achievement as completed">
            <span class="dungeon-achievement-copy">
              <span class="dungeon-achievement-name">${esc(achievement.name)}${achievement.category ? ` <span class="dungeon-achievement-via">(via ${esc(achievement.category)})</span>` : ""}</span>
              <span class="dungeon-achievement-objective">${esc(achievement.objective)}</span>
            </span>
            ${achievement.points ? `<span class="dungeon-achievement-points">${esc(achievement.points)} pts</span>` : ""}
          </label>`;
        }).join("")}</div>
      </section>` : "";

      const hasAnyItems = (dungeon.items || []).length > 0;
      const materialSectionHtml = materials.length ? `<section class="unique-loot-section dungeon-material-section">
        <div class="unique-loot-head"><strong>Material</strong><span class="unique-loot-items">${materials.map((item) => `<span class="material-loot-item">${esc(item.name)}${renderFlags(item)}</span>`).join(" · ")}</span></div>
      </section>` : "";

      const meta = dungeon.entriesPerDay ? `${esc(dungeon.entriesPerDay)} ${Number(dungeon.entriesPerDay) === 1 ? "entry" : "entries"}/day${dungeon.entryScope === "account" ? "/account" : ""}` : "";
      const titleOverride = DUNGEON_TITLE_OVERRIDES[normalize(dungeon.name)];
      const displayedTitles = titleOverride || dungeon.titleNames || [];
      const titleText = displayedTitles.length ? displayedTitles.map(esc).join(" · ") : "";
      const titleCount = displayedTitles.length;
      const dungeonTitleRecords = titleRecordsForDungeon(dungeon.name);
      const titleBadgeProgressState = loadTitleProgress();
      const titleDoneCount = dungeonTitleRecords.filter((title) => titleBadgeProgressState?.[title.id]?.complete === true).length;
      const titleProgressBadge = dungeonTitleRecords.length
        ? `<span class="dungeon-title-status ${titleDoneCount === dungeonTitleRecords.length ? "complete" : "incomplete"}" title="Title Tracker completion">${titleDoneCount === dungeonTitleRecords.length ? "✓ " : ""}${titleDoneCount}/${dungeonTitleRecords.length} complete</span>`
        : "";
      const titleNote = `<div class="title-summary-row"><span><strong class="title-summary-label" title="Track title completion in the Title Tracker">Title</strong> ${titleCount}</span><span class="title-summary-names">${titleText}</span>${titleProgressBadge}</div>`;

      const scenario = scenarioFor(dungeon.name);
      const scenarioList = (items) => items.length
        ? items.map((chapter) => `<span class="scenario-chip">${esc(chapter)}</span>`).join("")
        : `<span class="scenario-empty">—</span>`;
      const scenarioHtml = scenario.main.length || scenario.sub.length ? `<section class="dungeon-scenario-section">
        <div class="dungeon-scenario-column">
          <strong class="dungeon-scenario-heading">Main Scenario</strong>
          <div class="dungeon-scenario-values">${scenarioList(scenario.main)}</div>
        </div>
        <div class="dungeon-scenario-column">
          <strong class="dungeon-scenario-heading">Sub Scenario</strong>
          <div class="dungeon-scenario-values">${scenarioList(scenario.sub)}</div>
        </div>
      </section>` : "";

      const dungeonKey = normalize(dungeon.name);
      const hasDrops = hasAnyItems;
      const isExpanded = expandedState.get(dungeonKey) === true;
      const titleRecords = titleRecordsForDungeon(dungeon.name);
      const titleProgressState = loadTitleProgress();
      const completedTitles = titleRecords.filter((title) => titleProgressState?.[title.id]?.complete === true).length;
      const hasConquest = hasDungeonConquest(dungeon);
      const conquestComplete = hasConquest && conquestCompletionState[conquestCompletionKey(dungeon.name)] === true;
      const conquestTotal = hasConquest ? 1 : 0;
      const overallTotal = illustrations.length + titleRecords.length + achievements.length + conquestTotal;
      const overallDone = monsterDone + completedTitles + achievementDone + (conquestComplete ? 1 : 0);
      const overallPct = overallTotal ? Math.round((overallDone / overallTotal) * 100) : 100;
      const overallHtml = `<div class="dungeon-overall-progress" data-overall-progress>
        <span><strong>Overall Progress</strong></span>
        <span class="overall-progress-track" aria-hidden="true"><i style="width:${overallPct}%"></i></span>
        <span class="overall-progress-count"><strong>Done</strong> ${overallDone}/${overallTotal}</span>
      </div>`;
      const monsterSummaryHtml = `<div class="monster-summary" aria-hidden="${isExpanded ? "true" : "false"}">
        <span><strong>Monster Illustration</strong> ${illustrations.length}</span>
        <span class="summary-progress"><strong>Done</strong> ${monsterDone}/${illustrations.length}</span>
      </div>`;
      const summaryHtml = `<div class="dungeon-summary" aria-hidden="${isExpanded ? "true" : "false"}">
        <span><strong>Material</strong> ${materials.length}</span>
      </div>`;


      const headerHtml = `<button class="dungeon-toggle" type="button" aria-expanded="${isExpanded ? "true" : "false"}" title="${isExpanded ? "Return to summary" : "Show full list"} ${esc(dungeon.name)}">
        <div class="dungeon-title-wrap">
          <div class="dungeon-name-row">
            <div class="dungeon-name">${esc(dungeon.name)}</div>
            ${meta ? `<span class="dungeon-meta-inline">${meta}</span>` : ""}
          </div>
          <div class="dungeon-card-submeta">${hasConquest ? `<span class="dungeon-conquest-card-status">Dungeon Conquest ${conquestComplete ? "✅" : "❌"}</span> · ` : ""}${illustrations.length} ${illustrations.length > 1 ? "illustrations" : "illustration"} · ${achievements.length} ${achievements.length > 1 ? "achievements" : "achievement"} · ${titleCount} ${titleCount > 1 ? "titles" : "title"}</div>
        </div>
        <span class="dungeon-head-right">
          <span class="level-badge">${esc(displayLevel(dungeon.level))}</span>
          <span class="collapse-chevron" aria-hidden="true">▼</span>
        </span>
      </button>`;

      const rewards = Array.isArray(dungeon.conquestRewards) ? dungeon.conquestRewards : [];
      const rewardHtml = rewards.length
        ? rewards.map(esc).join(" · ")
        : '<span class="dungeon-conquest-reward-note">No conquest reward recorded.</span>';
      const conquestSectionHtml = hasConquest ? `<section class="unique-loot-section dungeon-conquest-inline">
        <div class="unique-loot-head dungeon-conquest-inline-head">
          <label class="dungeon-conquest-check-row" data-conquest-key="${esc(conquestCompletionKey(dungeon.name))}">
            <input class="dungeon-conquest-check" type="checkbox" ${conquestComplete ? "checked" : ""} aria-label="Mark ${esc(dungeon.name)} Dungeon Conquest as completed">
            <span>Conquest complete</span>
          </label>
          <span class="unique-loot-items dungeon-conquest-rewards" aria-label="Dungeon Conquest stat rewards">${rewardHtml}</span>
        </div>
      </section>` : "";

      const cardContentHtml = `
        ${overallHtml}
        ${monsterSummaryHtml}
        ${summaryHtml}
        <div class="dungeon-body">${conquestSectionHtml}${monsterSectionHtml}${uniqueLootSectionHtml}${materialSectionHtml}${achievementSectionHtml}${titleNote}${scenarioHtml}</div>
      `;

      return `<article class="dungeon-card${isExpanded ? " expanded" : ""} expandable${hasDrops ? " has-drops" : " no-drops"}" data-category="${categoryFor(dungeon.level)}" data-dungeon-key="${esc(dungeonKey)}">
        <header class="dungeon-head">${headerHtml}</header>
        ${cardContentHtml}
      </article>`;
    }).join("");
    $("result-count").textContent = `${visible.length} dungeon${visible.length === 1 ? "" : "s"}`;
    $("empty-state").classList.toggle("hidden", visible.length > 0);
    updateExpandAllButton();
    updateProgressSummary();
  }

  function chooseAll() {
    allBox.checked = true;
    rangeBoxes.forEach((box) => { box.checked = false; });
  }

  allBox.addEventListener("change", () => {
    if (allBox.checked) rangeBoxes.forEach((box) => { box.checked = false; });
    else if (!rangeBoxes.some((box) => box.checked)) allBox.checked = true;
    render();
  });

  rangeBoxes.forEach((box) => box.addEventListener("change", () => {
    if (box.checked) allBox.checked = false;
    if (!rangeBoxes.some((item) => item.checked)) allBox.checked = true;
    render();
  }));

  lootFilterToggle?.addEventListener("click", () => {
    setConquestPopoverOpen(false);
    setLootPopoverOpen(lootFilterToggle.getAttribute("aria-expanded") !== "true");
  });
  conquestFilterToggle?.addEventListener("click", () => {
    setLootPopoverOpen(false);
    setConquestPopoverOpen(conquestFilterToggle.getAttribute("aria-expanded") !== "true");
  });
  conquestStatBoxes.forEach((box) => box.addEventListener("change", () => {
    updateConquestFilterLabel();
    render();
  }));
  conquestFilterClear?.addEventListener("click", () => {
    conquestStatBoxes.forEach((box) => { box.checked = false; });
    updateConquestFilterLabel();
    render();
  });

  monsterStatFilterToggle?.addEventListener("click", () => {
    setLootPopoverOpen(false);
    setConquestPopoverOpen(false);
    setMonsterStatPopoverOpen(monsterStatFilterToggle.getAttribute("aria-expanded") !== "true");
  });
  monsterStatBoxes.forEach((box) => box.addEventListener("change", () => {
    updateMonsterStatFilterLabel();
    render();
  }));
  monsterStatFilterClear?.addEventListener("click", () => {
    monsterStatBoxes.forEach((box) => { box.checked = false; });
    updateMonsterStatFilterLabel();
    render();
  });

  lootCategoryBoxes.forEach((box) => box.addEventListener("change", () => {
    updateLootFilterLabel();
    render();
  }));

  lootFilterClear?.addEventListener("click", () => {
    lootCategoryBoxes.forEach((box) => { box.checked = false; });
    updateLootFilterLabel();
    render();
  });

  document.addEventListener("click", (event) => {
    if (lootFilterPopover && !lootFilterPopover.classList.contains("hidden") &&
        !event.target.closest("#loot-filter-toggle, #loot-filter-popover")) setLootPopoverOpen(false);
    if (conquestFilterPopover && !conquestFilterPopover.classList.contains("hidden") &&
        !event.target.closest("#conquest-filter-wrap")) setConquestPopoverOpen(false);
    if (monsterStatFilterPopover && !monsterStatFilterPopover.classList.contains("hidden") &&
        !event.target.closest("#monster-stat-filter-wrap")) setMonsterStatPopoverOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (lootFilterToggle?.getAttribute("aria-expanded") === "true") {
      setLootPopoverOpen(false);
      lootFilterToggle.focus();
    }
    if (conquestFilterToggle?.getAttribute("aria-expanded") === "true") {
      setConquestPopoverOpen(false);
      conquestFilterToggle.focus();
    }
    if (monsterStatFilterToggle?.getAttribute("aria-expanded") === "true") {
      setMonsterStatPopoverOpen(false);
      monsterStatFilterToggle.focus();
    }
  });

  $("search").addEventListener("input", render);
  $("completion-status")?.addEventListener("change", render);
  $("clear-filters").addEventListener("click", () => {
    $("search").value = "";
    if ($("completion-status")) $("completion-status").value = "all";
    chooseAll();
    lootCategoryBoxes.forEach((box) => { box.checked = false; });
    updateLootFilterLabel();
    setLootPopoverOpen(false);
    conquestStatBoxes.forEach((box) => { box.checked = false; });
    updateConquestFilterLabel();
    setConquestPopoverOpen(false);
    monsterStatBoxes.forEach((box) => { box.checked = false; });
    updateMonsterStatFilterLabel();
    setMonsterStatPopoverOpen(false);
    expandedState.clear();
    render();
  });

  $("expand-all").addEventListener("click", () => {
    const cards = [...document.querySelectorAll("#dungeon-grid .dungeon-card.expandable")];
    const allExpanded = cards.length > 0 && cards.every((card) => card.classList.contains("expanded"));

    if (allExpanded) {
      expandedState.clear();
    } else {
      cards.forEach((card) => expandedState.set(card.dataset.dungeonKey, true));
    }
    render();
  });

  $("dungeon-grid").addEventListener("click", (event) => {
    const toggle = event.target.closest(".dungeon-toggle");
    if (!toggle) return;
    const card = toggle.closest(".dungeon-card");
    const key = card.dataset.dungeonKey;
    const nextExpanded = !card.classList.contains("expanded");
    expandedState.set(key, nextExpanded);
    card.classList.toggle("expanded", nextExpanded);
    toggle.setAttribute("aria-expanded", String(nextExpanded));
    toggle.title = `${nextExpanded ? "Return to summary" : "Show full list"} ${card.querySelector(".dungeon-name")?.textContent || "dungeon"}`;
    updateExpandAllButton();
  });


  function updateDungeonOverall(card, dungeon) {
    if (!card || !dungeon) return;
    const illustrations = monsterIllustrationsFor(dungeon.name);
    const monsterDone = illustrations.filter((monster) => monsterCompletionState[monsterCompletionKey(dungeon.name, monster)] === true).length;
    const titleProgressState = loadTitleProgress();
    const titles = titleRecordsForDungeon(dungeon.name);
    const titleDone = titles.filter((title) => titleProgressState?.[title.id]?.complete === true).length;
    const achievements = achievementsFor(dungeon.name);
    const achievementDone = achievements.filter((achievement) => achievementIsComplete(dungeon.name, achievement)).length;
    const hasConquest = hasDungeonConquest(dungeon);
    const conquestDone = hasConquest && conquestCompletionState[conquestCompletionKey(dungeon.name)] === true ? 1 : 0;
    const conquestStatus = card.querySelector(".dungeon-conquest-card-status");
    if (conquestStatus) conquestStatus.textContent = `Dungeon Conquest ${conquestDone ? "✅" : "❌"}`;
    const total = illustrations.length + titles.length + achievements.length + (hasConquest ? 1 : 0);
    const done = monsterDone + titleDone + achievementDone + conquestDone;
    const pct = total ? Math.round((done / total) * 100) : 100;
    const row = card.querySelector("[data-overall-progress]");
    if (!row) return;
    const count = row.querySelector(".overall-progress-count");
    const bar = row.querySelector(".overall-progress-track i");
    if (count) count.innerHTML = `<strong>Done</strong> ${done}/${total}`;
    if (bar) bar.style.width = `${pct}%`;
  }

  $("dungeon-grid").addEventListener("change", (event) => {
    const monsterSelectAll = event.target.closest(".monster-select-all-check");
    if (monsterSelectAll) {
      const card = monsterSelectAll.closest(".dungeon-card");
      const dungeonKey = card?.dataset.dungeonKey;
      const dungeon = dungeons.find((entry) => normalize(entry.name) === dungeonKey);
      if (!dungeon) return;
      const illustrations = monsterIllustrationsFor(dungeon.name);
      illustrations.forEach((monster) => {
        const key = monsterCompletionKey(dungeon.name, monster);
        if (monsterSelectAll.checked) monsterCompletionState[key] = true;
        else delete monsterCompletionState[key];
      });
      saveMonsterCompletion();
      render();
      return;
    }

    const monsterCheckbox = event.target.closest(".monster-check");
    if (monsterCheckbox) {
      const row = monsterCheckbox.closest(".monster-illustration-row");
      const key = row?.dataset.monsterKey;
      if (!key) return;
      if (monsterCheckbox.checked) monsterCompletionState[key] = true;
      else delete monsterCompletionState[key];
      saveMonsterCompletion();
      row.classList.toggle("completed", monsterCheckbox.checked);

      const card = monsterCheckbox.closest(".dungeon-card");
      const dungeonKey = card?.dataset.dungeonKey;
      const dungeon = dungeons.find((entry) => normalize(entry.name) === dungeonKey);
      if (dungeon) {
        const monsters = monsterIllustrationsFor(dungeon.name);
        const done = monsters.filter((monster) => monsterCompletionState[monsterCompletionKey(dungeon.name, monster)] === true).length;
        const summary = card.querySelector(".monster-summary-progress");
        const detail = card.querySelector(".monster-progress");
        if (summary) summary.textContent = `Done ${done}/${monsters.length}`;
        if (detail) detail.textContent = `Done ${done}/${monsters.length}`;
        updateDungeonOverall(card, dungeon);
      }
      // Keep illustration progress live while the popup is open.
      updateProgressSummary();
      if (($("completion-status")?.value || "all") !== "all") render();
      return;
    }

    const achievementCheckbox = event.target.closest(".achievement-check");
    if (achievementCheckbox) {
      const row = achievementCheckbox.closest(".dungeon-achievement-row");
      const key = row?.dataset.achievementKey;
      if (!key) return;
      if (achievementCheckbox.checked) achievementCompletionState[key] = true;
      else delete achievementCompletionState[key];
      saveAchievementCompletion();
      row.classList.toggle("completed", achievementCheckbox.checked);

      const card = achievementCheckbox.closest(".dungeon-card");
      const dungeonKey = card?.dataset.dungeonKey;
      const dungeon = dungeons.find((entry) => normalize(entry.name) === dungeonKey);
      if (dungeon) {
        const achievements = achievementsFor(dungeon.name);
        const done = achievements.filter((achievement) => achievementIsComplete(dungeon.name, achievement)).length;
        const progress = card.querySelector(".dungeon-achievement-progress");
        if (progress) progress.textContent = `Done ${done}/${achievements.length}`;
        updateDungeonOverall(card, dungeon);
      }
      if (($("completion-status")?.value || "all") !== "all") render();
      return;
    }

    const conquestCheckbox = event.target.closest(".dungeon-conquest-check");
    if (conquestCheckbox) {
      const row = conquestCheckbox.closest("[data-conquest-key]");
      const key = row?.dataset.conquestKey;
      if (!key) return;
      if (conquestCheckbox.checked) conquestCompletionState[key] = true;
      else delete conquestCompletionState[key];
      saveConquestCompletion();
      const card = conquestCheckbox.closest(".dungeon-card");
      const dungeonKey = card?.dataset.dungeonKey;
      const dungeon = dungeons.find((entry) => normalize(entry.name) === dungeonKey);
      if (dungeon) updateDungeonOverall(card, dungeon);
      if (($("completion-status")?.value || "all") !== "all") render();
      return;
    }

  });

  const progressToggle = $("progress-toggle");
  const progressToggleImage = $("progress-toggle-image");
  const progressPanel = $("progress-panel");
  const clearMonsterProgress = $("clear-monster-progress");

  function syncProgressToggleVisual() {
    if (!progressToggle || !progressPanel) return;
    const isOpen = !progressPanel.classList.contains("hidden");
    progressToggle.hidden = false;
    progressToggle.style.removeProperty("display");
    progressToggle.setAttribute("aria-expanded", String(isOpen));
    progressToggle.setAttribute("aria-label", isOpen ? "Close Dungeon Illustration Progress" : "Open Dungeon Illustration Progress");
    if (progressToggleImage) progressToggleImage.src = isOpen ? progressToggleImage.dataset.openSrc : progressToggleImage.dataset.closedSrc;
  }

  progressToggle?.addEventListener("click", () => {
    const willOpen = progressPanel.classList.contains("hidden");
    progressPanel.classList.toggle("hidden", !willOpen);
    syncProgressToggleVisual();
    if (willOpen) updateProgressSummary();
  });

  if (clearMonsterProgress) clearMonsterProgress.addEventListener("click", () => {
    if (!confirm("Clear all saved Monster Illustration progress for the Dungeons tab?")) return;
    for (const key of Object.keys(monsterCompletionState)) delete monsterCompletionState[key];
    saveMonsterCompletion();
    render();
    updateProgressSummary();
  });


  window.addEventListener("pageshow", () => {
    syncProgressToggleVisual();
    render();
    updateProgressSummary();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === CONQUEST_COMPLETION_KEY || event.key === null) {
      for (const key of Object.keys(conquestCompletionState)) delete conquestCompletionState[key];
      Object.assign(conquestCompletionState, loadConquestCompletion());
    }
    if ([TITLE_PROGRESS_KEY, CONQUEST_COMPLETION_KEY, null].includes(event.key)) {
      render();
    }
  });
  syncProgressToggleVisual();


  // Welcome / help popup. Show once per browser session, and reopen from the ? button.
  const WELCOME_SESSION_KEY = "lt-welcome-seen-v1";
  const welcomeOverlay = $("welcome-overlay");
  const helpToggle = $("help-toggle");
  const welcomeClose = $("welcome-close");

  function openWelcomePopup() {
    if (!welcomeOverlay) return;
    welcomeOverlay.classList.remove("hidden");
    welcomeOverlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("welcome-open");
    requestAnimationFrame(() => welcomeClose?.focus());
  }

  function closeWelcomePopup() {
    if (!welcomeOverlay) return;
    welcomeOverlay.classList.add("hidden");
    welcomeOverlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("welcome-open");
    try { sessionStorage.setItem(WELCOME_SESSION_KEY, "1"); } catch {}
    helpToggle?.focus();
  }

  helpToggle?.addEventListener("click", openWelcomePopup);
  welcomeClose?.addEventListener("click", closeWelcomePopup);
  welcomeOverlay?.addEventListener("click", (event) => {
    if (event.target === welcomeOverlay) closeWelcomePopup();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && welcomeOverlay && !welcomeOverlay.classList.contains("hidden")) closeWelcomePopup();
  });

  let welcomeSeen = false;
  try { welcomeSeen = sessionStorage.getItem(WELCOME_SESSION_KEY) === "1"; } catch {}
  if (!welcomeSeen) openWelcomePopup();

  $("theme-toggle").addEventListener("click", cycleTheme);
  const media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;
  if (media) media.addEventListener("change", () => {
    if (savedThemeMode() === "system") applyTheme("system");
  });
  applyTheme(savedThemeMode());
  renderLastSync();
  updateLootFilterLabel();
  render();
})();
