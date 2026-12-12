/* My Pet Dumpling — save data, time, growth, needs, stats */
(function (DG) {
  const KEY = 'myPetDumpling.save.v1';
  DG.SAVE_KEY = KEY;
  DG.devPreviewStage = null; // dev-only visual/unlock preview (never saved)
  DG.clock = { offset: 0 };   // dev-only time offset for testing
  DG.now = () => Date.now() + DG.clock.offset;

  const OFFLINE_THRESHOLD = 5 * 60e3;     // gaps longer than this are treated as "away"
  const OFFLINE_DECAY_CAP_H = 10;         // at most 10 hours of decline while away
  const OFFLINE_FLOOR = 25;               // needs never drop below this while away
  const RATES = { fullness: 5, happiness: 4, energy: 2.2, cleanliness: 3 }; // per hour
  const SLEEP_REFILL = 12;     // energy per hour while asleep (about 8 hours from empty to full)
  const NIGHT_AWAKE_DRAIN = 12; // energy per hour lost when kept awake at night
  DG.GROWTH_FREEZE = 20;       // growth pauses while any need is below this
  DG.SLEEP_REFILL = SLEEP_REFILL;

  /** Night is 11 PM to 6 AM local time. */
  DG.devNight = null; // dev-only override (never saved)
  DG.isNight = function (ms) {
    if (DG.devNight != null) return DG.devNight;
    const h = new Date(ms || DG.now()).getHours();
    return h >= 23 || h < 6;
  };
  /** A new dumpling is too excited to sleep until the first 6 AM after it's adopted: it isn't sent to bed or to its
      room, and staying up doesn't drain its energy fast. (Tapping the bed still tucks it in.) */
  DG.isExcited = (p) => !!p && p.excitedUntil > DG.now();
  function settleIn(p) {
    const d = new Date(DG.now()); if (d.getHours() >= 6) d.setDate(d.getDate() + 1);
    d.setHours(6, 0, 0, 0); p.excitedUntil = d.getTime(); p.newHome = true; // newHome: it hasn't said hello to the house yet
  }

  function today() {
    const d = new Date(DG.now());
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  DG.today = today;

  function defaults() {
    return {
      version: 2,
      pet: null,
      household: [], // your other dumplings (see DG.roster)
      coins: 25,
      inventory: {
        food: { veg: 2, tofu: 1, noodle: 1, peach: 1 },
        accessories: [],
        outfits: [],
        toys: ['ball', 'mushroom'],
        decor: [],
        arenas: ['classic'],
      },
      equipped: { decor: [], arena: 'classic' },
      home: { wall: 'sand', pattern: 'plain', floor: 'wood', curtain: 'mustard' },
      achievements: {},
      counters: { perfectJumps: 0, baths: 0, pets: 0, trainings: 0, wins: 0, losses: 0, draws: 0,
                  battles: 0, practice: 0, spent: 0, meals: 0, gamesTried: {} },
      beaten: {},
      daily: { date: '', care: 0 },
      gift: { date: '', n: 0 }, // the daily present: the day of the last one, and how many you've opened
      settings: { sound: true, music: true, touch: 'auto' },
      lastSeen: 0,
    };
  }
  DG.defaults = defaults;

  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function merge(base, src) {
    for (const k in src) {
      if (isObj(base[k]) && isObj(src[k])) merge(base[k], src[k]);
      else base[k] = src[k];
    }
    return base;
  }

  DG.load = function () {
    let s = null;
    try { const raw = localStorage.getItem(KEY); if (raw) s = JSON.parse(raw); } catch (e) { s = null; }
    DG.state = merge(defaults(), s || {});
    const p = DG.state.pet;
    if (p) { // upgrade older saves
      if (p.growMs == null) p.growMs = Math.max(0, (p.lastUpdate || DG.now()) - p.adoptedAt);
      if (!p.look) p.look = { color: 'classic', eyes: 'round', cheeks: 'blush' };
      if ((s && s.version || 1) < 2) { // a Small stage was added: keep each pet at the stage it already reached
        const OLD_AT = [0, 24, 72, 168].map((h) => h * DG.HOUR), MAP = [0, 2, 3, 4];
        let old = 0; OLD_AT.forEach((at, i) => { if ((p.growMs || 0) >= at) old = i; });
        p.growMs = Math.max(p.growMs || 0, DG.STAGES[MAP[old]].at);
        p.lastStageSeen = MAP[Math.min(3, p.lastStageSeen || 0)];
        DG.state.version = 2;
      }
      // Party Flags were removed: refund them
      const inv = DG.state.inventory;
      if (inv.decor.includes('bunting')) { inv.decor = inv.decor.filter((d) => d !== 'bunting'); DG.state.coins += 20; }
      DG.state.equipped.decor = DG.state.equipped.decor.filter((d) => d !== 'bunting');
      // already beat the Grand Bao Champion before the trophy existed: it's yours, and on show
      if (DG.state.beaten && DG.state.beaten.champion && !inv.decor.includes('trophy')) { inv.decor.push('trophy'); DG.state.equipped.decor.push('trophy'); }
      // the Feather Wand was removed: refund it
      if (inv.toys.includes('feather')) { inv.toys = inv.toys.filter((d) => d !== 'feather'); DG.state.coins += 20; }
      if (!DG.CHEEKS[p.look.cheeks]) p.look.cheeks = 'blush'; // e.g. removed War Paint
      // Berry Bites were removed: refund any left and pick a new favourite
      if (inv.food.berry) { DG.state.coins += inv.food.berry * 6; delete inv.food.berry; }
      if (!DG.FOODS[p.favoriteFood]) p.favoriteFood = 'peach';
      if (p.foodBonus && !DG.FOODS[p.foodBonus.food]) p.foodBonus = null;
      DG.seedMoves();
      // households: mark the main dumpling, and move a town companion (older saves) into the house
      if (!Array.isArray(DG.state.household)) DG.state.household = [];
      if (![p, ...DG.state.household].some((d) => d.main)) p.main = true;
      const c = DG.state.companion;
      if (c && c.type) {
        const np = makePet(c.type, c.name, c.accessory, c.look); np.adoptedAt = c.adoptedAt || np.adoptedAt; np.moves = {};
        DG.state.household.push(np);
      }
      delete DG.state.companion;
    }
    return DG.state;
  };
  DG.save = function () {
    try {
      if (DG.state.pet) DG.state.lastSeen = DG.now();
      localStorage.setItem(KEY, JSON.stringify(DG.state));
      return true;
    } catch (e) { return false; }
  };
  DG.resetSave = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    DG.state = defaults();
    DG.devPreviewStage = null;
    DG.clock.offset = 0;
  };

  DG.pet = () => DG.state && DG.state.pet;
  /** The look earned from training (headband, scarf or vest), unless you've taken it off in the Closet. */
  DG.traitShown = (p) => (p && !p.traitOff ? p.trait || null : null);
  /** How big a dumpling looks at its stage, compared with a Large one (Baby 0.62 … Giant 1.32). */
  DG.stageScale = (si) => DG.STAGES[si == null ? DG.stageIndex() : si].scale;

  /* ---------- Tap-combat specials: ownership and the two equipped moves ---------- */
  /** Fills in owned / equipped specials for saves that don't have them (or have invalid ones). Safe to call any time. */
  DG.seedMoves = function () {
    const p = DG.pet(); if (!p) return;
    const st = DG.state, starters = ['steampuff']; // every dumpling starts with Steam Puff; the rest are bought in Special Attacks
    if (!st.moves || typeof st.moves !== 'object') st.moves = {};
    const m = st.moves;
    m.owned = Array.isArray(m.owned) ? m.owned.filter((id) => DG.TAP_MOVES[id]) : [];
    starters.forEach((id) => { if (!m.owned.includes(id)) m.owned.push(id); });
    m.owned = [...new Set(m.owned)];
    if (!m.swapFD) { // Fiery Breath became a regular special and Crispy Dash the Gyoza ultimate: swap what you owned / equipped
      const sw = (id) => (id === 'goldenfry' ? 'crispydash' : id === 'crispydash' ? 'goldenfry' : id);
      m.owned = m.owned.map(sw); if (Array.isArray(m.equipped)) m.equipped = m.equipped.map(sw); m.swapFD = true;
    }
    const ok = (id) => id && m.owned.includes(id) && DG.canUseMove(id).ok;
    const eq = Array.isArray(m.equipped) ? m.equipped.slice(0, 2).map((id) => (ok(id) ? id : null)) : [];
    if (eq[0] && eq[0] === eq[1]) eq[1] = null;
    while (eq.length < 2) eq.push(null);
    if (!eq[0] && !eq[1]) eq[0] = 'steampuff'; // never go into battle empty-handed
    m.equipped = eq; // two slots; a slot can be empty until you buy more abilities
  };
  /** Can this dumpling use (or buy) a move right now? {ok, why} */
  DG.canUseMove = function (id) {
    const mv = DG.TAP_MOVES[id], p = DG.pet();
    if (!mv || !p) return { ok: false, why: 'Unknown move' };
    if (mv.species && mv.species !== p.type) return { ok: false, why: `${DG.STARTERS[mv.species].name} only` };
    if (DG.realStageIndex() < mv.minStage) return { ok: false, why: `Unlocks at ${DG.STAGES[mv.minStage].name} stage` };
    return { ok: true };
  };
  DG.buyMove = function (id) {
    const mv = DG.TAP_MOVES[id], m = DG.state.moves;
    if (!mv) return { ok: false, why: 'Unknown move' };
    if (m.owned.includes(id)) return { ok: false, why: 'Already yours' };
    const can = DG.canUseMove(id); if (!can.ok) return can;
    if (!DG.spend(mv.price)) return { ok: false, why: `Needs ${mv.price} coins` };
    m.owned.push(id); DG.save(); return { ok: true };
  };
  /** Put a move in slot 0 or 1. If it's already in the other slot, the two swap so they stay different. */
  DG.equipMove = function (slot, id) {
    const m = DG.state.moves;
    if (slot !== 0 && slot !== 1) return { ok: false, why: 'Bad slot' };
    if (!m.owned.includes(id)) return { ok: false, why: 'Not owned' };
    const can = DG.canUseMove(id); if (!can.ok) return can;
    const other = 1 - slot;
    if (m.equipped[other] === id) m.equipped[other] = m.equipped[slot];
    m.equipped[slot] = id;
    if (m.equipped[0] && m.equipped[0] === m.equipped[1]) return { ok: false, why: 'Pick two different moves' };
    if (!m.equipped[0] && !m.equipped[1]) m.equipped[slot] = id;
    DG.save(); return { ok: true };
  };

  /** A brand-new dumpling's save data. */
  function makePet(type, name, accessory, look) {
    const st = DG.STARTERS[type], now = DG.now();
    const favs = ['veg', 'broth', 'peach'];
    return {
      type, name: (name || st.name).trim().slice(0, 14) || st.name, accessory: accessory || null,
      adoptedAt: now, lastUpdate: now, growMs: 0,
      look: Object.assign({ color: 'classic', eyes: 'round', cheeks: 'blush' }, look || {}),
      nightAwake: false, autoSlept: false,
      stats: Object.assign({}, st.base),
      needs: { fullness: 80, happiness: 85, energy: 90, cleanliness: 85 },
      favoriteFood: favs[Math.floor(Math.random() * favs.length)], favoriteKnown: false,
      foodBonus: null, trait: null, lastStageSeen: 0, asleep: false,
      care: { pets: 0, plays: 0, meals: 0, baths: 0, trains: 0 },
    };
  }
  DG.adopt = function (type, name, accessory, look) {
    DG.state.pet = makePet(type, name, accessory, look);
    DG.state.pet.main = true; settleIn(DG.state.pet); delete DG.state.pet.newHome;
    DG.state.household = [];
    if (accessory && !DG.state.inventory.accessories.includes(accessory)) DG.state.inventory.accessories.push(accessory);
    DG.state.moves = {}; DG.seedMoves(); // a new dumpling starts with its own species' two specials
    DG.state.lastSeen = DG.now();
    DG.save();
  };

  /* ---------- Household: more than one dumpling ----------
     DG.state.pet is the dumpling you're looking after right now; the others wait in DG.state.household
     (each keeps its own needs, growth, stats and moves). The first dumpling you adopted is the main one. */
  DG.MAX_DUMPLINGS = 3;
  DG.household = () => (DG.state && DG.state.household) || [];
  /** Every dumpling you own, oldest first (the main dumpling leads). */
  DG.roster = () => [DG.pet(), ...DG.household()].filter(Boolean).sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0) || a.adoptedAt - b.adoptedAt);
  DG.mainPet = () => DG.roster().find((p) => p.main) || DG.roster()[0];
  /** A newly adopted dumpling moves in (it waits at home until you pick it with the arrows). */
  DG.adoptExtra = function (type, name, accessory, look) {
    const p = makePet(type, name, accessory, look);
    p.moves = {}; settleIn(p);
    DG.state.household = DG.household().concat(p);
    if (accessory && !DG.state.inventory.accessories.includes(accessory)) DG.state.inventory.accessories.push(accessory);
    DG.save();
    return p;
  };
  /** Make another dumpling the one you're looking after. */
  DG.switchPet = function (target, quiet) {
    const st = DG.state, cur = st.pet, i = DG.household().indexOf(target);
    if (!cur || i < 0) return false;
    DG.updateNeeds(); delete cur._justWoke;
    cur.moves = st.moves; // specials belong to each dumpling
    st.household.splice(i, 1, cur);
    st.pet = target;
    st.moves = target.moves || {}; delete target.moves;
    DG.seedMoves();
    if (!quiet) DG.updateNeeds(); // catch up on the time it spent waiting (gently, like time away)
    if (target._justWoke) { delete target._justWoke; target.asleep = false; target.autoSlept = false; }
    DG.save();
    return true;
  };
  /** At night only the main dumpling (and a new one on its first night) stays up: the others go to their rooms and sleep. Returns true if it swapped. */
  DG.sendToRooms = function (quiet) {
    if (!DG.pet() || !DG.isNight()) return false;
    let swapped = false;
    const main = DG.mainPet();
    if (main && main !== DG.pet() && !DG.isExcited(DG.pet())) swapped = DG.switchPet(main, quiet);
    DG.tuckInOthers();
    return swapped;
  };
  /** The other dumplings go to their rooms and sleep at night, and come back out at 6 AM. */
  DG.tuckInOthers = function () {
    const night = DG.isNight();
    DG.household().forEach((p) => {
      if (night && !p.asleep && !DG.isExcited(p)) { p.asleep = true; p.autoSlept = true; p.nightAwake = false; }
      else if (!night && p.asleep && p.autoSlept) { p.asleep = false; p.autoSlept = false; } // morning: back out into the house
    });
  };

  /* ---------- Growth ---------- */
  // ageMs = real time since adoption (shown as "X days old")
  // growMs = growth time, which pauses while any need is below DG.GROWTH_FREEZE
  DG.ageMs = () => Math.max(0, DG.now() - DG.pet().adoptedAt);
  DG.growMs = () => Math.max(0, DG.pet().growMs || 0);
  DG.stageForAge = function (ms) {
    let i = 0;
    DG.STAGES.forEach((s, j) => { if (ms >= s.at) i = j; });
    return i;
  };
  DG.realStageIndex = () => DG.stageForAge(DG.growMs());
  DG.stageIndex = () => (DG.devPreviewStage != null ? DG.devPreviewStage : DG.realStageIndex());
  DG.stage = () => DG.STAGES[DG.stageIndex()];
  DG.nextStage = function () {
    const i = DG.realStageIndex();
    if (i >= DG.STAGES.length - 1) return null;
    const nx = DG.STAGES[i + 1];
    return { stage: nx, index: i + 1, msLeft: nx.at - DG.growMs() };
  };
  /** Needs that are currently low enough to pause growth. */
  /** Milliseconds left on a butter freeze (0 when none). */
  DG.butterLeft = function () { const p = DG.pet(); return p && p.frozenUntil ? Math.max(0, p.frozenUntil - DG.now()) : 0; };
  DG.frozenNeeds = function () {
    const n = DG.pet().needs;
    return Object.keys(n).filter((k) => n[k] < DG.GROWTH_FREEZE);
  };
  DG.NEED_NAMES = { fullness: 'Fullness', happiness: 'Happiness', energy: 'Energy', cleanliness: 'Cleanliness' };
  DG.fmtDuration = function (ms) {
    ms = Math.max(0, ms);
    const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600),
      m = Math.floor((s % 3600) / 60), sec = s % 60;
    if (d > 0) return `${d}d ${h}h ${m}m`;
    if (h > 0) return `${h}h ${m}m ${sec}s`;
    return `${m}m ${sec}s`;
  };
  DG.fmtAge = function (ms) {
    const h = Math.floor(ms / 3600e3), d = Math.floor(h / 24);
    if (d >= 1) return `${d} day${d > 1 ? 's' : ''} ${h % 24}h old`;
    if (h >= 1) return `${h} hour${h > 1 ? 's' : ''} old`;
    return `${Math.max(1, Math.floor(ms / 60e3))} min old`;
  };

  /* ---------- Needs ---------- */
  DG.clampNeeds = function () {
    const n = DG.pet().needs;
    for (const k in n) n[k] = Math.max(0, Math.min(100, n[k]));
  };
  /** Every need under 20: your dumpling feels poorly. Training earns no skill points, it fights at 75% power,
      and it looks glum at home, until you care for it (any need back to 20 or more lifts it). */
  DG.neglected = function () { const p = DG.pet && DG.pet(); if (!p || !p.needs) return false; return ['fullness', 'happiness', 'energy', 'cleanliness'].every((k) => (p.needs[k] || 0) < DG.GROWTH_FREEZE); };
  DG.UNWELL_POWER = 0.75;
  DG.addNeeds = function (delta) {
    const n = DG.pet().needs;
    for (const k in delta) n[k] = (n[k] || 0) + delta[k];
    DG.clampNeeds();
  };
  /** Advance needs to `now`. Returns info about time away when the gap counts as offline. */
  DG.updateNeeds = function (now) {
    const p = DG.pet(); if (!p) return null;
    now = now || DG.now();
    const gap = now - p.lastUpdate;
    if (gap <= 0) { p.lastUpdate = now; return null; }
    const offline = gap > OFFLINE_THRESHOLD;
    const hours = (offline ? Math.min(gap, OFFLINE_DECAY_CAP_H * DG.HOUR) : gap) / DG.HOUR;
    const n = p.needs;
    const before = Object.assign({}, n);
    const nightNow = DG.isNight(now);
    // being away over night means the dumpling put itself to bed
    if (offline && nightNow && !p.asleep && !DG.isExcited(p)) { p.asleep = true; p.autoSlept = true; p.nightAwake = false; }
    const awakeAtNight = !p.asleep && nightNow && !offline && !DG.isExcited(p);
    // butter freezes every need: no loss for the part of this gap before p.frozenUntil
    const frozenK = p.frozenUntil > p.lastUpdate ? Math.min(1, (Math.min(now, p.frozenUntil) - p.lastUpdate) / gap) : 0, live = 1 - frozenK;
    const calm = 1 - Math.min(0.15, ((p.stats && p.stats.focus) || 0) * 0.0015); // Focus: needs drop a little slower (up to 15% at 100)
    const rates = {
      fullness: RATES.fullness * (p.asleep ? 0.5 : 1) * live * calm, happiness: RATES.happiness * live * calm, cleanliness: RATES.cleanliness * live * calm,
      energy: p.asleep ? -SLEEP_REFILL : (awakeAtNight ? NIGHT_AWAKE_DRAIN : RATES.energy) * live * calm,
    };

    // Growth: counts only while every need stays at or above the freeze line.
    // Work out how long until the first need would cross it during this gap.
    const F = DG.GROWTH_FREEZE;
    let growH = gap / DG.HOUR;
    for (const k in n) {
      if (before[k] < F) { growH = 0; break; }
      const r = rates[k];
      const floor = offline ? Math.min(OFFLINE_FLOOR, before[k]) : 0;
      if (r > 0 && floor < F) {
        const hoursToFreeze = (before[k] - F) / r;
        // offline decay stops after OFFLINE_DECAY_CAP_H, so needs can't cross after that
        if (!offline || hoursToFreeze < OFFLINE_DECAY_CAP_H) growH = Math.min(growH, hoursToFreeze);
      }
    }
    p.growMs = (p.growMs || 0) + Math.max(0, growH) * DG.HOUR;

    const dec = (k, amt) => {
      const floor = offline ? Math.min(OFFLINE_FLOOR, before[k]) : 0;
      n[k] = Math.max(floor, n[k] - amt);
    };
    dec('fullness', rates.fullness * hours);
    dec('happiness', rates.happiness * hours);
    dec('cleanliness', rates.cleanliness * hours);
    let wokeUp = null;
    if (p.asleep) {
      n.energy = Math.min(100, n.energy + SLEEP_REFILL * hours);
      if (!nightNow && (p.autoSlept || n.energy >= 100)) { p.asleep = false; p.autoSlept = false; wokeUp = 'morning'; }
    } else dec('energy', rates.energy * hours);
    if (!nightNow) p.nightAwake = false;
    DG.clampNeeds();
    p.lastUpdate = now;
    if (wokeUp) p._justWoke = wokeUp;
    return offline ? { gap, before, after: Object.assign({}, n) } : null;
  };

  /** Put the dumpling to bed automatically at night (unless the player woke it up). */
  DG.nightCheck = function () {
    const p = DG.pet(); if (!p) return false;
    if (DG.isNight() && !p.asleep && !p.nightAwake && !DG.isExcited(p)) { p.asleep = true; p.autoSlept = true; return true; }
    return false;
  };

  DG.mood = function () {
    const p = DG.pet(), n = p.needs;
    if (p.asleep) return 'sleeping';
    if (DG.neglected()) return 'sad'; // every need under 20: droopy
    if (n.energy < 22) return 'sleepy';
    if (n.fullness < 22) return 'grumpy';
    if (n.happiness < 25) return 'sad';
    const avg = (n.fullness + n.happiness + n.energy + n.cleanliness) / 4;
    if (avg > 78) return 'joy';
    return 'happy';
  };
  DG.cozy = function () {
    const n = DG.pet().needs;
    return (n.fullness + n.happiness + n.energy + n.cleanliness) / 4 >= 70;
  };
  DG.personality = function () {
    const c = DG.pet().care;
    const map = [['pets', 'Cuddly'], ['plays', 'Playful'], ['meals', 'Foodie'], ['baths', 'Tidy'], ['trains', 'Sporty']];
    let best = null, bv = 2;
    map.forEach(([k, label]) => { if ((c[k] || 0) > bv) { bv = c[k]; best = label; } });
    const base = { bao: 'Cheerful', gyoza: 'Mischievous', soup: 'Sleepy' }[DG.pet().type];
    return best ? `${base} & ${best}` : base;
  };

  /* ---------- Coins / achievements ---------- */
  /** A coffee from Café Dumpling: your dumpling carries the cup for 10 minutes. */
  DG.hasCoffee = () => !!(DG.state && (DG.state.coffeeUntil || 0) > Date.now());
  DG.addCoins = function (n) { DG.state.coins += Math.max(0, Math.round(n)); };
  DG.spend = function (n) {
    if (DG.state.coins < n) return false;
    DG.state.coins -= n; DG.state.counters.spent += n; return true;
  };
  /** Care-challenge coins are capped per day so the free care loop can't be farmed forever. */
  DG.careCoins = function (n) {
    const d = DG.state.daily;
    if (d.date !== today()) { d.date = today(); d.care = 0; }
    const give = Math.max(0, Math.min(n, 30 - d.care));
    d.care += give; DG.addCoins(give);
    return give;
  };
  DG.unlock = function (id) {
    if (DG.state.achievements[id]) return false;
    const a = DG.ACHIEVEMENTS[id]; if (!a) return false;
    DG.state.achievements[id] = DG.now();
    DG.addCoins(a.coins);
    if (DG.ui) DG.ui.toast(`${a.icon} Achievement: <b>${a.name}</b> · +${a.coins} <i class="dcoin"></i>`, 'gold');
    if (DG.audio) DG.audio.play('fanfare');
    DG.save();
    return true;
  };

  /* ---------- Stats & training ---------- */
  DG.statCap = (stageIdx) => DG.STAGES[stageIdx == null ? DG.stageIndex() : stageIdx].cap;
  DG.trained = (k) => DG.pet().stats[k] - DG.STARTERS[DG.pet().type].base[k];
  /** Each training game can raise its skill once a day (per dumpling): Easy +1, Medium +2, Hard +3. Training gives no coins. */
  DG.TRAIN_GAIN = [1, 2, 3];
  DG.trainedToday = function (gameId) {
    const p = DG.pet(), d = p && p.trainDay;
    return !!(d && d.date === today() && d.games.includes(gameId));
  };
  DG.applyTraining = function (stat, gameId, diff) {
    const p = DG.pet(), cap = DG.statCap(), before = p.stats[stat];
    if (!p.trainDay || p.trainDay.date !== today()) p.trainDay = { date: today(), games: [] };
    const already = p.trainDay.games.includes(gameId);
    let after = before;
    if (!already && before < cap) { after = Math.min(cap, Math.round((before + (DG.TRAIN_GAIN[diff] || 1)) * 10) / 10); p.trainDay.games.push(gameId); }
    p.stats[stat] = after;
    return { before, after, gain: Math.round((after - before) * 10) / 10, coins: 0, already, capped: after >= cap, cap };
  };

  /* ---------- Home-grown food: each kind raises one skill by 1, once a day (like training, up to the stage's cap) ---------- */
  DG.GROWN_STAT = { lettuce: 'agility', carrot: 'focus', potato: 'strength', strawberry: 'stamina', apple: 'defense', cherry: 'lowest' };
  /** Which skill a food would raise right now ('lowest' = the dumpling's weakest skill). */
  DG.grownStat = function (k) {
    const s = DG.GROWN_STAT[k]; if (!s) return null; if (s !== 'lowest') return s;
    const st = DG.pet().stats; return DG.STAT_KEYS.slice().sort((a, b) => st[a] - st[b])[0];
  };
  /** Short label for menus, e.g. "+1 💨 Agility once a day". */
  DG.grownLabel = function (k) {
    const s = DG.GROWN_STAT[k]; if (!s) return '';
    if (s === 'lowest') return '+1 to your weakest skill, once a day';
    const i = DG.STAT_INFO[s]; return `+1 ${i.icon} ${i.name}, once a day`;
  };
  /** Call when the dumpling eats home-grown food k. Returns { stat, gain, why } (why: 'already' | 'capped' | 'unwell'). */
  DG.eatGrown = function (k) {
    const p = DG.pet(), stat = DG.grownStat(k); if (!stat) return null;
    if (!p.grownDay || p.grownDay.date !== today()) p.grownDay = { date: today(), foods: [] };
    if (p.grownDay.foods.includes(k)) return { stat, gain: 0, why: 'already' };
    if (DG.neglected && DG.neglected()) return { stat, gain: 0, why: 'unwell' };
    const cap = DG.statCap(); if (p.stats[stat] >= cap) return { stat, gain: 0, why: 'capped' };
    p.stats[stat] = Math.min(cap, Math.round((p.stats[stat] + 1) * 10) / 10); p.grownDay.foods.push(k);
    return { stat, gain: 1 };
  };
  /** A line to show after eating, or '' when nothing to say. */
  DG.grownText = function (k, r) {
    if (!r) return ''; const i = DG.STAT_INFO[r.stat], d = DG.Yard && DG.Yard.PRODUCE[k], nm = d ? d.name : 'that';
    if (r.gain) return ` · +1 ${i.icon} ${i.name}!`;
    if (r.why === 'already') return ` · today's ${i.name} boost from ${nm} is used up (back tomorrow!)`;
    if (r.why === 'capped') return ` · ${i.name} is at its max for now`;
    if (r.why === 'unwell') return ' · too worn out to get stronger (bring every need back up)';
    return '';
  };

  /* ---------- Battle numbers (shared by player & opponents) ---------- */
  DG.battleStats = function (st, bonusType, cozy) {
    return {
      maxHp: Math.round(100 + st.stamina * 1.2), // health comes from Stamina
      dmgTaken: 1 - Math.min(0.15, st.defense * 0.0015), // Defense trims every hit you take (up to 15% at 100)
      maxSta: Math.round((80 + st.stamina * 0.9) * (bonusType === 'stamina' ? 1.2 : 1)),
      staRegen: 16 + st.stamina * 0.18,
      dmg: (7 + st.strength * 0.16) * (bonusType === 'strength' ? 1.1 : 1),
      speed: 3.4 + st.agility * 0.035,
      dodgeCost: Math.max(15, 26 - st.agility * 0.1),
      blockRed: Math.min(0.85, 0.55 + st.defense * 0.004),
      atkRate: 1 + st.agility * 0.006, // Agility: how quickly you can throw basic attacks (1.6x faster at 100)
      react: 1 + Math.min(0.06, st.agility * 0.0006), // Agility: a touch more time to answer a rival's attack (+6% at 100)
      cdMul: 1 / (1 + st.focus * 0.008), // Focus: shorter special-move cooldowns (about 44% shorter at 100)
      charge: (4 + st.focus * 0.09) * (cozy ? 1.1 : 1) * (bonusType === 'charge' ? 1.15 : 1),
    };
  };

  /* ---------- Timed effects (the Baker's Arms rest boost, Granny Dumpling's cookies) ----------
     DG.state.fx = { slot: { kind, label, icon, until (ms, real time), stats: { strength: +5 ... }, flags..., endMsg } }
     One effect per slot, so a new one replaces the old instead of stacking. The trained stats are never touched:
     the arena and the Stats card read DG.effStats(), which adds the active changes on top (and may go past 100). */
  DG.fx = {
    all() { const st = DG.state; if (!st) return {}; st.fx = st.fx || {}; return st.fx; },
    get(slot) { const e = DG.fx.all()[slot]; return e && (e.until == null || e.until > Date.now()) ? e : null; },
    set(slot, e) { DG.fx.all()[slot] = e; DG.save(); },
    end(slot, quiet) { const all = DG.fx.all(), e = all[slot]; if (!e) return; delete all[slot]; DG.save(); if (!quiet && e.endMsg && DG.ui && DG.ui.toast) DG.ui.toast(e.endMsg); },
    has(flag) { return Object.keys(DG.fx.all()).some((k) => { const e = DG.fx.get(k); return e && e[flag]; }); },
    statMods() { const m = {}; Object.keys(DG.fx.all()).forEach((k) => { const e = DG.fx.get(k); if (e && e.stats) for (const s2 in e.stats) m[s2] = (m[s2] || 0) + e.stats[s2]; }); return m; },
    left(slot) { const e = DG.fx.get(slot); return e && e.until ? Math.max(0, e.until - Date.now()) : 0; },
    tick() { // runs every second: lingering effects end on their own, with a note saying so
      const st = DG.state; if (!st || !st.fx) return; const now = Date.now();
      Object.keys(st.fx).forEach((k) => { const e = st.fx[k]; if (e && e.until != null && e.until <= now) DG.fx.end(k); });
    },
    bath() { Object.keys(DG.fx.all()).forEach((k) => { const e = DG.fx.get(k); if (e && e.jam) DG.fx.end(k, true); }); }, // jam washes off in the tub
    leaveTown() { Object.keys(DG.fx.all()).forEach((k) => { const e = DG.fx.all()[k]; if (e && e.townOnly) DG.fx.end(k); }); },
  };
  DG.effStats = function (p) {
    p = p || DG.pet(); const m = DG.fx.statMods(), o = {};
    DG.STAT_KEYS.forEach((k) => (o[k] = Math.max(1, (p.stats[k] || 0) + (m[k] || 0)))); return o;
  };
  if (typeof setInterval !== 'undefined') setInterval(() => { try { DG.fx.tick(); } catch (e) { /* not loaded yet */ } }, 1000);

  /* ---------- Large-stage trait ---------- */
  DG.traitCandidates = function () {
    const ks = ['strength', 'agility', 'defense'];
    const vals = ks.map((k) => Math.round(DG.trained(k) * 10) / 10);
    const mx = Math.max(...vals);
    return ks.filter((k, i) => vals[i] === mx);
  };
})(window.DG);
