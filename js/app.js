const STORAGE_KEY = "munchkin-level-counter-v1";

const defaultState = () => ({
  players: [],
  combat: { playerId: null, helperId: null, monsters: [] },
  settings: { maxLevel: 10 },
});

const newId = () =>
  (crypto.randomUUID && crypto.randomUUID()) ||
  "id-" + Date.now() + "-" + Math.random().toString(36).slice(2);

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const state = defaultState();
    state.players = Array.isArray(parsed.players) ? parsed.players : [];
    state.combat = Object.assign(state.combat, parsed.combat || {});
    if (!Array.isArray(state.combat.monsters)) state.combat.monsters = [];
    state.settings = Object.assign(state.settings, parsed.settings || {});
    return state;
  } catch {
    return defaultState();
  }
}

let state = loadState();

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

const $ = (sel) => document.querySelector(sel);

const els = {
  diceBtn: $("#dice-btn"),
  diceResult: $("#dice-result"),
  toggleSettings: $("#toggle-settings"),
  settingsSection: $("#settings-section"),
  maxLevelSelect: $("#max-level-select"),
  toggleAddPlayer: $("#toggle-add-player"),
  addPlayerForm: $("#add-player-form"),
  newPlayerName: $("#new-player-name"),
  noPlayers: $("#no-players"),
  playersList: $("#players-list"),
  combatPlayer: $("#combat-player"),
  combatHelper: $("#combat-helper"),
  toggleAddMonster: $("#toggle-add-monster"),
  addMonsterForm: $("#add-monster-form"),
  newMonsterName: $("#new-monster-name"),
  newMonsterStrength: $("#new-monster-strength"),
  noMonsters: $("#no-monsters"),
  monstersList: $("#monsters-list"),
  combatResult: $("#combat-result"),
};

const playerById = (id) => state.players.find((p) => p.id === id);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const maxLevel = () => clamp(state.settings.maxLevel || 10, 2, 99);
const playerPower = (p) => (p ? p.level + p.strength : 0);

function renderPlayers() {
  els.noPlayers.classList.toggle("hidden", state.players.length > 0);
  els.playersList.innerHTML = "";

  for (const p of state.players) {
    const li = document.createElement("li");
    li.className = "player-row";
    li.dataset.id = p.id;

    const name = document.createElement("div");
    name.className = "player-name";
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.value = p.name;
    nameInput.maxLength = 30;
    nameInput.setAttribute("aria-label", "Player name");
    nameInput.addEventListener("change", () => {
      p.name = nameInput.value.trim() || p.name;
      nameInput.value = p.name;
      save();
      renderCombatSelectors();
    });
    name.appendChild(nameInput);
    if (p.level >= maxLevel()) {
      const badge = document.createElement("span");
      badge.className = "winner-badge";
      badge.textContent = "🏆 Winner";
      name.appendChild(badge);
    }

    const levelStat = statBlock("Level", p.level, (delta) => {
      p.level = clamp(p.level + delta, 1, maxLevel());
      save();
      render();
    });

    const gearStat = statBlock("Gear", p.strength, (delta) => {
      p.strength = clamp(p.strength + delta, -9, 99);
      save();
      render();
    });

    const gender = document.createElement("div");
    gender.className = "gender-toggle";
    gender.setAttribute("aria-label", "Gender");
    for (const [value, icon] of [["male", "♂️"], ["female", "♀️"]]) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = icon;
      b.title = value === "male" ? "Male" : "Female";
      if (p.gender === value) b.classList.add("active");
      b.addEventListener("click", () => {
        p.gender = p.gender === value ? "" : value;
        save();
        render();
      });
      gender.appendChild(b);
    }

    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn btn-small btn-danger";
    del.textContent = "✕";
    del.title = "Remove player";
    del.addEventListener("click", () => {
      state.players = state.players.filter((x) => x.id !== p.id);
      if (state.combat.playerId === p.id) state.combat.playerId = null;
      if (state.combat.helperId === p.id) state.combat.helperId = null;
      save();
      render();
    });

    li.append(name, levelStat, gearStat, gender, del);
    els.playersList.appendChild(li);
  }
}

function statBlock(label, value, onStep) {
  const wrap = document.createElement("div");
  wrap.className = "stat";
  const lab = document.createElement("span");
  lab.className = "stat-label";
  lab.textContent = label;
  const stepper = document.createElement("div");
  stepper.className = "stepper";
  const minus = document.createElement("button");
  minus.type = "button";
  minus.textContent = "−";
  minus.setAttribute("aria-label", label + " down");
  minus.addEventListener("click", () => onStep(-1));
  const val = document.createElement("span");
  val.className = "stat-value";
  val.textContent = value;
  const plus = document.createElement("button");
  plus.type = "button";
  plus.textContent = "+";
  plus.setAttribute("aria-label", label + " up");
  plus.addEventListener("click", () => onStep(1));
  stepper.append(minus, val, plus);
  wrap.append(lab, stepper);
  return wrap;
}

function renderCombatSelectors() {
  const prevPlayer = state.combat.playerId;
  const prevHelper = state.combat.helperId;

  els.combatPlayer.innerHTML = "";
  const noPlayerOpt = document.createElement("option");
  noPlayerOpt.value = "";
  noPlayerOpt.textContent = "— Choose player —";
  els.combatPlayer.appendChild(noPlayerOpt);
  for (const p of state.players) {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = `${p.name} (Lvl ${p.level}, total ${playerPower(p)})`;
    els.combatPlayer.appendChild(opt);
  }
  els.combatPlayer.value = playerById(prevPlayer) ? prevPlayer : "";

  els.combatHelper.innerHTML = "";
  const noHelperOpt = document.createElement("option");
  noHelperOpt.value = "";
  noHelperOpt.textContent = "— No helper —";
  els.combatHelper.appendChild(noHelperOpt);
  for (const p of state.players) {
    if (p.id === els.combatPlayer.value) continue;
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = `${p.name} (total ${playerPower(p)})`;
    els.combatHelper.appendChild(opt);
  }
  els.combatHelper.value = playerById(prevHelper) && prevHelper !== els.combatPlayer.value ? prevHelper : "";
}

function renderMonsters() {
  els.noMonsters.classList.toggle("hidden", state.combat.monsters.length > 0);
  els.monstersList.innerHTML = "";

  const fighter = playerById(state.combat.playerId);
  const fighterTotal = playerPower(fighter) + playerPower(playerById(state.combat.helperId));

  for (const m of state.combat.monsters) {
    const total = m.strength + m.modifier;
    const li = document.createElement("li");
    li.className = "monster-row";
    li.dataset.id = m.id;

    const name = document.createElement("div");
    name.className = "player-name";
    name.textContent = m.name || "Monster";

    const strengthStat = statBlock("Strength", m.strength, (delta) => {
      m.strength = clamp(m.strength + delta, 0, 99);
      save();
      render();
    });

    const modStat = statBlock("Modifier", m.modifier, (delta) => {
      m.modifier = clamp(m.modifier + delta, -9, 99);
      save();
      render();
    });

    const totalEl = document.createElement("div");
    totalEl.className = "monster-total";
    totalEl.textContent = "=" + total;
    if (fighter) {
      totalEl.style.color = total < fighterTotal ? "var(--win)" : "var(--danger)";
      totalEl.title = total < fighterTotal ? "Player wins" : "Player loses (monsters win ties)";
    }

    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn btn-small btn-danger";
    del.textContent = "✕";
    del.title = "Remove monster";
    del.addEventListener("click", () => {
      state.combat.monsters = state.combat.monsters.filter((x) => x.id !== m.id);
      save();
      render();
    });

    li.append(name, strengthStat, modStat, totalEl, del);
    els.monstersList.appendChild(li);
  }
}

function renderCombatResult() {
  const fighter = playerById(state.combat.playerId);
  const helper = playerById(state.combat.helperId);
  const monsters = state.combat.monsters;

  if (!fighter || monsters.length === 0) {
    els.combatResult.classList.add("hidden");
    return;
  }

  const helperTotal = playerPower(helper);
  const playerTotal = playerPower(fighter) + helperTotal;
  const strongest = Math.max(...monsters.map((m) => m.strength + m.modifier));

  let cls, text;
  if (playerTotal > strongest) {
    cls = "win";
    text = "🎉 Player wins!";
  } else {
    cls = "lose";
    text = "💀 Player loses… (monsters win ties)";
  }

  const detail = `${fighter.name} ${playerPower(fighter)}` +
    (helper ? ` + ${helper.name} ${helperTotal}` : "") +
    ` = ${playerTotal} vs strongest monster ${strongest}`;

  els.combatResult.className = "combat-result " + cls;
  els.combatResult.innerHTML = "";
  const main = document.createElement("span");
  main.textContent = text;
  const sub = document.createElement("span");
  sub.className = "detail";
  sub.textContent = detail;
  els.combatResult.append(main, sub);
}

function render() {
  els.maxLevelSelect.value = String(maxLevel());
  renderPlayers();
  renderCombatSelectors();
  renderMonsters();
  renderCombatResult();
}

els.toggleSettings.addEventListener("click", () => {
  els.settingsSection.classList.toggle("hidden");
});

els.maxLevelSelect.addEventListener("change", () => {
  state.settings.maxLevel = clamp(parseInt(els.maxLevelSelect.value, 10) || 10, 2, 99);
  save();
  render();
});

els.diceBtn.addEventListener("click", () => {
  const roll = 1 + Math.floor(Math.random() * 6);
  els.diceResult.textContent = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"][roll - 1] + " " + roll;
  els.diceResult.classList.remove("hidden");
});

els.toggleAddPlayer.addEventListener("click", () => {
  els.addPlayerForm.classList.toggle("hidden");
  if (!els.addPlayerForm.classList.contains("hidden")) els.newPlayerName.focus();
});

els.addPlayerForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = els.newPlayerName.value.trim();
  if (!name) return;
  state.players.push({ id: newId(), name, level: 1, strength: 0, gender: "" });
  els.newPlayerName.value = "";
  save();
  render();
});

els.combatPlayer.addEventListener("change", () => {
  state.combat.playerId = els.combatPlayer.value || null;
  if (state.combat.helperId === state.combat.playerId) state.combat.helperId = null;
  save();
  render();
});

els.combatHelper.addEventListener("change", () => {
  state.combat.helperId = els.combatHelper.value || null;
  save();
  render();
});

els.toggleAddMonster.addEventListener("click", () => {
  els.addMonsterForm.classList.toggle("hidden");
  if (!els.addMonsterForm.classList.contains("hidden")) els.newMonsterName.focus();
});

els.addMonsterForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = els.newMonsterName.value.trim();
  const strength = clamp(parseInt(els.newMonsterStrength.value, 10) || 0, 0, 99);
  state.combat.monsters.push({ id: newId(), name, strength, modifier: 0 });
  els.newMonsterName.value = "";
  els.newMonsterStrength.value = "1";
  save();
  render();
});

render();
