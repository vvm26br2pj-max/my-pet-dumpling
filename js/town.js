/* My Pet Dumpling — Dumpling Town: the village square, set inside the wider valley (the valley around it is scenery only).
   World units: the valley picture is 2000 × 667; the square (the part you can walk around) sits at x 400–1620, y 131–538.
   The town is seen from further back than the yard, so the dumpling is drawn smaller. */
(function (DG) {
  const TAU = Math.PI * 2;
  const AW = 2000, AH = 667, SQ = { x: 400, y: 131, w: 1220, h: 407 };
  const ASSET = (f) => (window.DG_ASSETS && window.DG_ASSETS[`img/town/${f}`]) || `img/town/${f}?v=11`;
  const PET_SIZE = 26, VIEW_H = 667; // the whole valley's height fills the screen
  /** Your dumpling's size in town: a Large one is PET_SIZE, a Baby smaller, a Giant bigger. */
  const petSize = () => PET_SIZE * DG.stageScale() / 0.8;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const sq = (x, y) => ({ x: SQ.x + x, y: SQ.y + y }); // square-picture units → world

  /* the buildings: where you tap them (square units) and where the dumpling stands at the door */
  const PLACES = [
    { id: 'cafe',     name: 'Café Dumpling',      box: [20, 130, 250, 345],  door: sq(205, 350), soon: 'Café Dumpling opens soon! ☕' },
    { id: 'bakers',   name: "The Baker's Arms",   box: [110, 15, 400, 185],  door: sq(318, 190), soon: "The Baker's Arms opens soon! 🛏️" },
    { id: 'hall',     name: 'Town Hall',          box: [455, 0, 765, 160],   door: sq(610, 170), soon: 'Town Hall opens soon! 🏛️' },
    { id: 'supplies', name: 'Building Supplies',  box: [815, 10, 1090, 200], door: sq(915, 205), soon: 'Building Supplies opens soon! 🔨' },
    { id: 'adoption', name: 'Dumpling Adoption',  box: [965, 135, 1210, 335], door: sq(1085, 335), soon: 'Dumpling Adoption opens soon! 🥟' },
  ];
  const BENCHES = [{ x: 796, y: 305 }, // world units: where you sit
    // the two by the fountain face it, so you sit behind the backrest and peek over it (back: its outline, drawn over you)
    { x: 885, y: 426, stand: [885, 412], back: { y: 455, poly: [[852, 413], [858, 413], [913, 431], [917, 431], [917, 470], [910, 470], [910, 456], [862, 446], [860, 457], [851, 457]] } },
    { x: 1112, y: 429, stand: [1112, 414], back: { y: 458, poly: [[1083, 433], [1138, 419], [1141, 419], [1141, 458], [1134, 458], [1134, 447], [1089, 460], [1089, 472], [1082, 472]] } }];
  // the lampposts (with their stone bases) cut out of the painting, so you can walk behind them: [x, y, w, h, base]
  const LAMPS = [[99.0, 189.75, 20.25, 67.5, 257], [306.0, 257.25, 26.5, 74.0, 331], [861.0, 293.0, 28.25, 69.25, 362], [1117.0, 293.0, 30.25, 67.25, 360], [825.0, 359.5, 33.75, 88.75, 448], [1135.0, 362.25, 31.25, 86.0, 448], [901.0, 498.25, 40.25, 82.0, 580], [1070.0, 498.5, 43.25, 75.75, 574], [1514.0, 440.0, 48.25, 32.25, 472]];
  const CHIMNEYS = [[575, 145, 1], [899, 146, 1], [1111, 146, 1], [1443, 145, 1], [462, 265, 1], [198, 79, 0.5], [176, 77, 0.42], [445, 64, 0.45], [575, 53, 0.45]]; // chimney mouths
  // each waterfall traced from the painting: its lip (top left/right) and where it lands (bottom left/right)
  // poly: the painted water's own outline (the animation never spills onto the rocks or above the lip)
  const FALLS = [{ tl: [1546, 164], tr: [1572, 160], bl: [1536, 203], br: [1566, 204], sp: 62,
      poly: [[1546, 165], [1552, 162], [1560, 160.5], [1567, 160], [1572, 161], [1572, 170], [1570, 182], [1568, 193], [1566, 203], [1551, 205], [1535, 203], [1536, 190], [1539, 178], [1543, 170]] },
    { tl: [1678, 314], tr: [1697, 311.5], bl: [1681, 331], br: [1705, 333], sp: 40,
      poly: [[1678, 315], [1688, 312.5], [1697, 312.5], [1702, 321], [1705, 333], [1693, 334], [1682, 331.5], [1680, 322]] }];
  const WATER_BOX = [1300, 130, 1870, 667];
  const NPC_LOOKS = [
    { type: 'bao', look: { color: 'pink', eyes: 'sparkle', cheeks: 'hearts' } }, { type: 'soup', look: { color: 'matcha', eyes: 'dot', cheeks: 'freckles' } },
    { type: 'gyoza', look: { color: 'sky', eyes: 'lash', cheeks: 'stars' } }, { type: 'bao', look: { color: 'taro', eyes: 'wide', cheeks: 'blush' } },
    { type: 'gyoza', look: { color: 'peach', eyes: 'dot', cheeks: 'blush' } }, { type: 'soup', look: { color: 'mango', eyes: 'sparkle', cheeks: 'freckles' } },
  ];
  /* shopkeepers standing outside their shops (square units) */
  const KEEPERS = [
    { shop: 'supplies', name: 'Hammond', type: 'bao', look: { color: 'toast', eyes: 'round', cheeks: 'freckles' }, accessory: 'cap', at: [868, 214], size: 1.15 },
    { shop: 'cafe', name: 'Monsieur Dumpling', type: 'bao', look: { color: 'classic', eyes: 'dot', cheeks: 'none' }, accessory: 'mustache', at: [250, 352], size: 1.05 },
    { shop: 'bakers', name: 'Innkeeper Rosie', type: 'soup', look: { color: 'pink', eyes: 'sparkle', cheeks: 'blush' }, accessory: 'bow', at: [358, 196], size: 1 },
  ];
  const FOUNTAIN = { box: [505, 160, 705, 300], base: 292, water: { x: 605, y: 254, rx: 74, ry: 27 } };
  const FLAG = { x: 1260, y: 128, w: 40, h: 34, pole: 1266.6 }; // the pennant on Building Supplies' roof (world units)

  /* ---------- where you can walk: the paving, read from a small mask picture ---------- */
  const WK = { x: -2, y: 88, w: 1882, h: 450 }; // the walkable map covers the square and the path up to the pagoda (world units)
  let walk = null;
  function loadWalk(done) {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, im.width, im.height).data, w = new Uint8Array(im.width * im.height);
      for (let i = 0; i < w.length; i++) w[i] = d[i * 4] > 128 ? 1 : 0;
      walk = { w, W: im.width, H: im.height }; done();
    };
    im.src = ASSET('town_walk.png');
  }
  function free(x, y) {
    if (!walk) return false;
    const ix = Math.round(x - WK.x), iy = Math.round(y - WK.y);
    if (ix < 0 || iy < 0 || ix >= walk.W || iy >= walk.H) return false;
    return !!walk.w[iy * walk.W + ix];
  }
  function nearestFree(x, y) {
    if (free(x, y)) return { x, y };
    for (let r = 4; r < 140; r += 4) for (let a = 0; a < 24; a++) {
      const tx = x + Math.cos((a / 24) * TAU) * r, ty = y + Math.sin((a / 24) * TAU) * r * 0.6;
      if (free(tx, ty)) return { x: tx, y: ty };
    }
    return null;
  }
  /* ---------- route finding (as in the yard): grid search, then straightened into as few runs as possible ---------- */
  const GS = 6;
  let grid = null, GW = 0, GH = 0;
  function buildGrid() {
    if (grid) return;
    GW = Math.ceil(WK.w / GS); GH = Math.ceil(WK.h / GS); grid = new Uint8Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) grid[y * GW + x] = free(WK.x + x * GS + GS / 2, WK.y + y * GS + GS / 2) ? 1 : 0;
    // keep only the main stretch of paving: little cut-off pockets (behind a lamp post, between a bench and a planter) would trap you
    const lab = new Int32Array(GW * GH), sizes = [0]; let best = 0;
    for (let i = 0; i < grid.length; i++) {
      if (!grid[i] || lab[i]) continue;
      const id = sizes.length, st = [i]; lab[i] = id; let n = 0;
      while (st.length) { const k = st.pop(); n++; const x = k % GW, y = (k / GW) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
          const j = ny * GW + nx; if (grid[j] && !lab[j] && !(dx && dy && (!grid[y * GW + nx] || !grid[ny * GW + x]))) { lab[j] = id; st.push(j); } } }
      sizes.push(n); if (n > sizes[best] || !best) best = id;
    }
    for (let i = 0; i < grid.length; i++) if (lab[i] !== best) grid[i] = 0;
  }
  /** The closest spot on the main paving you can walk anywhere from. */
  function nearestReach(x, y) {
    buildGrid();
    const cx = Math.floor((x - WK.x) / GS), cy = Math.floor((y - WK.y) / GS);
    for (let r = 0; r < 60; r++) { let bestD = Infinity, out = null;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || !grid[ny * GW + nx]) continue;
        const d = dx * dx + dy * dy; if (d < bestD) { bestD = d; out = { x: WK.x + nx * GS + GS / 2, y: WK.y + ny * GS + GS / 2 }; } }
      if (out) return out; }
    return null;
  }
  function lineFree(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3);
    for (let i = 1; i <= n; i++) { const t = i / n; if (!free(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false; }
    return true;
  }
  function findPath(from, to) {
    if (lineFree(from, to)) return [to];
    buildGrid();
    const cl = (v, m) => Math.max(0, Math.min(m - 1, v));
    const cell = (p) => cl(Math.floor((p.y - WK.y) / GS), GH) * GW + cl(Math.floor((p.x - WK.x) / GS), GW);
    const S = cell(from), G = cell(to), tx = G % GW, ty = (G / GW) | 0, ok = (i) => grid[i] || i === S || i === G;
    const g = new Float32Array(GW * GH).fill(Infinity), came = new Int32Array(GW * GH).fill(-1), shut = new Uint8Array(GW * GH), heap = [];
    const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const h = (i) => { const dx = Math.abs((i % GW) - tx), dy = Math.abs(((i / GW) | 0) - ty); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    g[S] = 0; push(S, h(S)); let found = false, steps = 0;
    while (heap.length && steps++ < 60000) {
      const [, i] = pop(); if (shut[i]) continue; shut[i] = 1; if (i === G) { found = true; break; }
      const x = i % GW, y = (i / GW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const j = ny * GW + nx; if (!ok(j) || shut[j]) continue;
        if (dx && dy && (!ok(y * GW + nx) || !ok(ny * GW + x))) continue;
        const ng = g[i] + (dx && dy ? 1.414 : 1); if (ng < g[j]) { g[j] = ng; came[j] = i; push(j, ng + h(j)); }
      }
    }
    if (!found) return null;
    const cells = []; for (let i = G; i !== -1; i = came[i]) cells.push({ x: WK.x + (i % GW) * GS + GS / 2, y: WK.y + ((i / GW) | 0) * GS + GS / 2 });
    cells.reverse(); cells[cells.length - 1] = to;
    const out = []; let at = from, k = 0;
    while (k < cells.length) { let best = k; for (let j = cells.length - 1; j > k; j--) if (lineFree(at, cells[j])) { best = j; break; } out.push(cells[best]); at = cells[best]; k = best + 1; }
    return out;
  }

  /* ---------- pictures ---------- */
  const IMG = {};
  const img = (n) => { let im = IMG[n]; if (!im) { im = IMG[n] = new Image(); im.decoding = 'async'; im.src = ASSET(n); } return im.complete && im.naturalWidth ? im : null; };

  let open_ = false;
  function open() {
    if (open_) return;
    open_ = true; ['town_wide.webp', 'town_square.webp', 'town_fountain.webp'].forEach(img);
    const waterMask = new Image(); waterMask.src = ASSET('town_water.png');
    const p = DG.pet();
    const start = sq(610, 395);
    const pet = { x: start.x, y: start.y, tx: 0, ty: 0, path: [], flip: false, walking: false, onArrive: null, hop: 0, mood: 'happy', moodT: 0, say: '', sayT: 0, sit: null };
    const hearts = [], ripples = [], smoke = [], birds = [], streaks = [], glints = [];
    let npcs = [], birdT = 2;
    let camX = pet.x, camY = pet.y - 60, raf = 0, last = performance.now(), T = 0, lastPet = 0, rippleT = 0, ringT = 0, pan = null;

    const wrap = document.createElement('div');
    wrap.className = 'yd-wrap tn-wrap';
    wrap.innerHTML = `<canvas class="yd-cv" aria-label="Dumpling Town. Tap to walk; tap a building to visit it."></canvas>
      <div class="yd-top"><span class="yd-coins"><i class="dcoin"></i> <b>${DG.state.coins}</b></span></div>
      <div class="yd-dock"><button class="yd-ic" data-a="home" aria-label="Go home"><img src="${(window.DG_ASSETS && window.DG_ASSETS['img/ic_house.webp']) || 'img/ic_house.webp?v=2'}" alt=""><em class="yd-lbl">Home</em></button><button class="yd-ic" data-a="notice" aria-label="Open the Town Noticeboard"><img src="${(window.DG_ASSETS && window.DG_ASSETS['img/ic_notice.webp']) || 'img/ic_notice.webp?v=1'}" alt=""><em class="yd-lbl">Noticeboard</em></button><button class="yd-ic" data-a="adopt" aria-label="Go to Dumpling Adoption"><img src="${(window.DG_ASSETS && window.DG_ASSETS['img/ic_adopt.webp']) || 'img/ic_adopt.webp?v=1'}" alt=""><em class="yd-lbl">Adopt</em></button><button class="yd-ic yd-ic-map" data-a="map" aria-label="Open the map"><img src="${(window.DG_ASSETS && window.DG_ASSETS['img/icon_map.webp']) || 'img/icon_map.webp?v=1'}" alt=""><em class="yd-lbl">Map</em></button></div>`;
    document.body.appendChild(wrap);
    const cv = wrap.querySelector('.yd-cv'), ctx = cv.getContext('2d');
    DG.audio.setTrack('walk');

    let W = 0, H = 0, S = 1;
    function resize() {
      const dpr = window.dgSceneDpr();
      W = wrap.clientWidth; H = wrap.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      S = Math.max(W / AW, H / VIEW_H); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize(); window.addEventListener('resize', resize);
    const view = () => ({ x: Math.max(0, Math.min(AW - W / S, camX - W / S / 2)), y: Math.max(0, Math.min(AH - H / S, camY - H / S / 2)) });
    const toWorld = (cx, cy) => { const v = view(); return { x: v.x + cx / S, y: v.y + cy / S }; };

    const say = (t, d) => { pet.say = t; pet.sayT = d || 1.8; };
    function walkTo(x, y, cb) {
      if (pet.sit) { const st = nearestFree(pet.sit.x, pet.sit.y + 16); pet.sit = null; if (st) { pet.x = st.x; pet.y = st.y; } }
      const t = nearestFree(x, y); if (!t) return;
      let route = findPath({ x: pet.x, y: pet.y }, t);
      if (!route) { const f = nearestFree(pet.x, pet.y); if (f) { route = findPath(f, t); if (route) route.unshift(f); } } // stuck on a blocked spot: step off it first
      if (!route) { // still nowhere to go: you (or where you tapped) are in a cut-off pocket. Hop out onto the main paving and go from there
        const f = nearestReach(pet.x, pet.y), g2 = nearestReach(t.x, t.y);
        if (f && g2) { route = findPath(f, g2); if (route) route.unshift(f); }
      }
      if (!route) return;
      pet.path = route; pet.tx = route[0].x; pet.ty = route[0].y; pet.walking = true; pet.onArrive = cb || null;
    }
    function petPet() {
      DG.audio.play(DG.stageIndex() === 0 ? 'babysqueak' : 'squeak'); pet.hop = 1; pet.mood = 'joy'; pet.moodT = 1.3;
      for (let i = 0; i < 3; i++) hearts.push({ x: pet.x + rand(-8, 8), y: pet.y - petSize(), vx: rand(-12, 12), vy: rand(-40, -26), t: 0 });
      const now = performance.now();
      if (now - lastPet > 900) { lastPet = now; DG.addNeeds({ happiness: 3 }); p.care.pets = (p.care.pets || 0) + 1; DG.state.counters.pets = (DG.state.counters.pets || 0) + 1; DG.save(); }
      if (DG.hasCoffee()) say('Mm. Yummy coffee ☕', 1.6);
      else if (Math.random() < 0.3) say(pick(['Hehe!', '♥', 'Squee!']), 1.2);
    }
    function visit(pl) { walkTo(pl.door.x, pl.door.y, () => { if (pl.id === 'adoption') return offerAdoption(); if (pl.id === 'hall') return mayorWelcome(); if (SHOPS[pl.id]) return SHOPS[pl.id](); pet.flip = false; DG.audio.play('click'); say(pl.soon, 2.4); }); }
    /** Walking home: the button dims, the screen fades to dark to the sound of footsteps, then you're back in your room. */
    let leaving = false;
    function goHome() {
      if (leaving || cantLeave()) return; leaving = true;
      DG.audio.play('click');
      const btn = wrap.querySelector('[data-a=home]'); if (btn) btn.classList.add('leaving');
      const f = document.createElement('div'); f.className = 'tn-fade tn-fade-walk'; document.body.appendChild(f);
      requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add('on')));
      [0, 300, 600, 900, 1200].forEach((ms) => setTimeout(() => DG.audio.play('plod'), ms));
      setTimeout(() => {
        close();
        setTimeout(() => { f.classList.remove('on'); setTimeout(() => f.remove(), 1000); }, 150);
      }, 1400);
    }
    function sitOn(b) {
      if (npcs.some((n) => n.bench === b)) return walkTo(b.x, b.y + 18, () => say('Hi there! Room for two? 😊', 2));
      walkTo(b.stand ? b.stand[0] : b.x, b.stand ? b.stand[1] : b.y + 16, () => { pet.sit = b; pet.x = b.x; pet.y = b.y; pet.flip = false; DG.audio.play('pop'); DG.addNeeds({ happiness: 1 }); });
    }
    /* ---------- the townsfolk: a few dumplings standing about, a few strolling, one resting on a bench ---------- */
    function randomSpot() { for (let i = 0; i < 200; i++) { const x = SQ.x + rand(60, SQ.w - 60), y = SQ.y + rand(150, SQ.h - 20); if (free(x, y)) return { x, y }; } return null; }
    function placeOf(x, y) { // where a townsfolk is standing, for their chatter
      const u = { x: x - SQ.x, y: y - SQ.y };
      if (Math.hypot(u.x - 605, (u.y - 255) * 1.6) < 190) return 'square';
      let best = null, bd = 1e9; for (const P of PLACES) { const d = Math.hypot(P.door.x - x, P.door.y - y); if (d < bd) { bd = d; best = P.id; } }
      return bd < 170 ? best : 'square';
    }
    /* your second dumpling (bought at Dumpling Adoption) follows along a step behind you */
    let comp = null; const trail = [];
    function makeComp() {
      // a dumpling you've just adopted walks round town with you; once you've taken it home it stays there
      const c = DG._townFriend ? DG.household().find((d) => d.adoptedAt === DG._townFriend) : null; if (!c || (DG.isNight() && !DG.isExcited(c))) { comp = null; return; }
      const cst = DG.stageForAge(c.growMs || 0);
      comp = { type: c.type, look: c.look, accessory: c.accessory, stage: cst, name: c.name, x: pet.x - 20, y: pet.y + 4, flip: false, size: PET_SIZE * DG.stageScale(cst) / 0.8, walking: false, hop: 0, sayT: 0, say: '' };
      trail.length = 0;
    }
    function updateComp(dt) {
      if (!comp) return;
      const lt = trail[trail.length - 1]; if (!lt || Math.hypot(lt.x - pet.x, lt.y - pet.y) > 3) trail.push({ x: pet.x, y: pet.y });
      if (trail.length > 400) trail.splice(0, trail.length - 400);
      comp.walking = false; if (comp.sayT > 0) comp.sayT -= dt; if (comp.hop > 0) comp.hop = Math.max(0, comp.hop - dt * 2.5);
      let left = 95 * dt;
      while (left > 0 && trail.length && Math.hypot(pet.x - comp.x, pet.y - comp.y) > 24) {
        const tg = trail[0], dx = tg.x - comp.x, dy = tg.y - comp.y, d = Math.hypot(dx, dy); comp.walking = true;
        if (d > 1) comp.flip = dx < -0.5 * Math.abs(dy) ? true : dx > 0.5 * Math.abs(dy) ? false : comp.flip;
        if (d <= left) { comp.x = tg.x; comp.y = tg.y; left -= d; trail.shift(); } else { comp.x += (dx / d) * left; comp.y += (dy / d) * left; left = 0; }
      }
      if (!pet.walking && !comp.walking && Math.hypot(pet.x - comp.x, pet.y - comp.y) < 30) comp.flip = pet.x < comp.x;
    }
    function drawComp() {
      const step = comp.walking ? Math.abs(Math.sin(T * 10 + 1)) * 3 : 0, hop = comp.hop > 0 ? Math.sin(comp.hop * Math.PI) * 11 : 0;
      drawDumpling(comp, comp.x, comp.y, comp.size, { stage: comp.stage, accessory: comp.accessory, hop: step + hop, flip: comp.flip, mood: comp.hop > 0 ? 'joy' : 'happy', run: comp.walking ? T * 14 : null, blink: ((T + 1.3) % 3.6) < 0.12 });
    }
    function petComp() {
      DG.audio.play('babysqueak'); comp.hop = 1;
      for (let i = 0; i < 3; i++) hearts.push({ x: comp.x + rand(-8, 8), y: comp.y - comp.size, vx: rand(-12, 12), vy: rand(-40, -26), t: 0 });
      if (Math.random() < 0.5) { comp.say = pick(['Hehe!', 'I love it here!', 'Wait for me!', `${p.name} is the best!`, '♥']); comp.sayT = 1.6; }
    }
    /* Dumpling Adoption: a second dumpling to keep you company, for 99¢ */
    /* ---------- the shops ---------- */
    const keeper = (shop) => npcs.find((n) => n.shop === shop);
    function keeperSays(shop, text, t) { const k = keeper(shop); if (k) { k.say = text; k.sayT = t || 3; k.flip = pet.x < k.x; } pet.flip = k ? k.x < pet.x : false; }
    function coinsChanged() { const b = wrap.querySelector('.yd-coins b'); if (b) b.textContent = DG.state.coins; }
    function shopModal(shop, html, onOpen) {
      const k = keeper(shop) || KEEPERS.find((K) => K.shop === shop); let stop = null;
      DG.ui.modal({
        cls: 'tn-adopt',
        html: `<div class="tn-chat"><canvas class="tn-face" width="180" height="150" aria-hidden="true"></canvas><div class="tn-say">${html}</div></div><div class="tn-body"></div>`,
        onOpen(el, closeM) {
          stop = DG.ui.previewLoop(el.querySelector('.tn-face'), (t) => ({ type: k.type, look: k.look, accessory: k.accessory, stage: 2, size: 100, shadow: false, mood: (t % 3) < 0.8 ? 'joy' : 'happy', hop: Math.max(0, Math.sin(t * 3)) * 5, blink: (t % 3.2) < 0.12 }), 180, 150);
          onOpen(el, closeM);
        },
        onClose() { if (stop) stop(); },
      });
    }
    const SHOPS = {
      supplies() {
        const line = 'Come get your building supplies here! Don\'t you worry about taking them home. We\'ll deliver to you!';
        keeperSays('supplies', 'Come get your building supplies here!', 2.5); DG.audio.play('pop');
        const Y = DG.Yard, M = Y.MATERIALS;
        shopModal('supplies', `<b>Hammond · Building Supplies</b><p>${line}</p>`, (el) => {
          const body = el.querySelector('.tn-body');
          const draw = () => {
            const m = Y.materials();
            body.innerHTML = `<div class="tn-shop">${Object.entries(M).map(([k, x]) => `
              <div class="tn-item"><span class="tn-ico">${x.icon}</span><span class="tn-it"><b>${x.pack > 1 ? x.pack + ' ' : ''}${x.name}${x.pack > 1 ? '' : ''}</b><small>You have ${m[k]}</small></span>
              <button class="btn primary small" data-buy="${k}" ${DG.state.coins >= x.price ? '' : 'disabled'}><i class="dcoin"></i>${x.price}</button></div>`).join('')}</div>
              <div class="tn-recipes"><b>What they build</b>${Object.values(Y.BUILDS).map((d) => `<span>${d.name}: ${Y.needText(d.need)}</span>`).join('')}</div>
              <p class="fine" style="text-align:center">You have <i class="dcoin"></i>${DG.state.coins}</p>`;
            body.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => {
              const x = M[b.dataset.buy]; if (!DG.spend(x.price)) { DG.ui.toast('Not enough Dumpling Coins!'); DG.audio.play('bad'); return; }
              Y.materials()[b.dataset.buy] += x.pack; DG.save(); DG.audio.play('coin'); coinsChanged();
              DG.ui.toast(`${x.icon} ${x.pack > 1 ? x.pack + ' ' : ''}${x.name}${x.pack > 1 ? '' : ''} on its way to your yard!`); draw();
            }));
          };
          draw();
        });
      },
      cafe() {
        keeperSays('cafe', 'Bonjour! A coffee, perhaps?', 2.5); DG.audio.play('pop');
        shopModal('cafe', '<b>Monsieur Dumpling · Café Dumpling</b><p>Would you like a coffee for <b>3 Dumpling Coins</b>? It\'ll give you a little energy boost, no?</p>', (el, closeM) => {
          el.querySelector('.tn-body').innerHTML = '<div class="tn-btns"><button class="btn ghost" data-a="no">Non, merci</button><button class="btn primary" data-a="yes">Oui! ☕ <i class="dcoin"></i>3</button></div>';
          el.querySelector('[data-a=no]').onclick = () => { DG.audio.play('click'); closeM(); keeperSays('cafe', 'Another time, mon ami!', 2); };
          el.querySelector('[data-a=yes]').onclick = () => {
            if (!DG.spend(3)) { DG.ui.toast('Not enough Dumpling Coins!'); DG.audio.play('bad'); return; }
            DG.addNeeds({ energy: 15 }); DG.state.coffeeUntil = Date.now() + 10 * 60 * 1000; DG.save(); coinsChanged(); closeM();
            DG.audio.play('steam'); setTimeout(() => DG.audio.play('good'), 350);
            pet.hop = 1; pet.mood = 'joy'; pet.moodT = 1.5; say('Ooh, zippy! ☕⚡', 2); keeperSays('cafe', 'Magnifique!', 2);
          };
        });
      },
      bakers() {
        keeperSays('bakers', 'Welcome to The Baker\'s Arms!', 2.5); DG.audio.play('pop');
        shopModal('bakers', '<b>Innkeeper Rosie · The Baker\'s Arms</b><p>Would you like to stay for <b>20 Dumpling Coins</b>? You\'ll wake up with every need filled, and feeling strong: <b>+5 to all battle stats</b> for 20 minutes!</p>', (el, closeM) => {
          el.querySelector('.tn-body').innerHTML = '<div class="tn-btns"><button class="btn ghost" data-a="no">No, thanks</button><button class="btn primary" data-a="yes">Yes, stay 🛏️ <i class="dcoin"></i>20</button></div>';
          el.querySelector('[data-a=no]').onclick = () => { DG.audio.play('click'); closeM(); };
          el.querySelector('[data-a=yes]').onclick = () => {
            if (!DG.spend(20)) { DG.ui.toast('Not enough Dumpling Coins!'); DG.audio.play('bad'); return; }
            DG.save(); coinsChanged(); closeM(); restAtInn();
          };
        });
      },
    };
    /* a night at the inn: fade to black, then back, fully rested */
    function restAtInn() {
      const f = document.createElement('div'); f.className = 'tn-fade'; wrap.appendChild(f);
      requestAnimationFrame(() => f.classList.add('on'));
      setTimeout(() => {
        const n = DG.pet().needs; for (const k in n) n[k] = 100; DG.clampNeeds();
        const boost = {}; DG.STAT_KEYS.forEach((k) => (boost[k] = 5)); // a fresh night's sleep: +5 to every battle stat for a while (staying again just restarts the clock)
        DG.fx.set('inn', { kind: 'inn', label: 'Well rested: +5 to all battle stats', icon: '🛏️', until: Date.now() + 20 * 60000, stats: boost, endMsg: '🛏️ Your Baker\'s Arms rest boost has worn off.' });
        f.classList.remove('on');
        setTimeout(() => {
          f.remove(); DG.audio.play('xylo'); pet.mood = 'joy'; pet.moodT = 2; pet.hop = 1;
          DG.ui.toast('😊 Fully rested! All needs filled, and +5 to all battle stats for 20 minutes.', 'gold');
          keeperSays('bakers', 'Sleep well? Come back soon!', 2.5);
        }, 1100);
      }, 2100);
    }
    let faceStop = null;
    function offerAdoption() {
      pet.flip = false; DG.audio.play('click');
      const have = DG.roster().length;
      if (have >= DG.MAX_DUMPLINGS) { say('Our house is full of dumplings! 🥟', 2); return; }
      const prod = have < 2 ? 'second_dumpling' : 'third_dumpling';
      const paid = !!(DG.state.purchases && DG.state.purchases[have < 2 ? 'secondDumpling' : 'thirdDumpling']);
      DG.ui.modal({
        cls: 'tn-adopt',
        html: `<div class="tn-chat"><canvas class="tn-face" width="180" height="150" aria-hidden="true"></canvas>
          <div class="tn-say"><b>Dumpling Adoption</b><p>${paid ? 'Welcome back! Your new friend is waiting. Ready to choose?' : 'Hello! A little dumpling here would love a family. Would you like to adopt a ' + (have < 2 ? 'second' : 'third') + ' dumpling for <b>' + DG.PRODUCTS[prod].price + '</b>?'}</p></div></div>
          <div class="tn-btns"><button class="btn ghost" data-a="no">Maybe later</button><button class="btn primary" data-a="yes">${paid ? 'Choose a dumpling' : 'Yes please! · ' + DG.PRODUCTS[prod].price}</button></div>`,
        onOpen(el, closeM) {
          faceStop = DG.ui.previewLoop(el.querySelector('.tn-face'), (t) => ({ type: 'bao', stage: 0, size: 110, shadow: false, mood: (t % 3) < 0.8 ? 'joy' : 'happy', hop: Math.max(0, Math.sin(t * 4)) * 8, blink: (t % 3.2) < 0.12 }), 180, 150);
          el.querySelector('[data-a=no]').onclick = () => { DG.audio.play('click'); closeM(); };
          el.querySelector('[data-a=yes]').onclick = async () => {
            if (cantLeave()) return; DG.audio.play('click');
            if (!paid) { const ok = await DG.purchase(prod); if (!ok) return; }
            closeM(); DG.adoptCompanion(() => { makeComp(); if (comp) { comp.hop = 1; comp.say = 'Hi! ♥'; comp.sayT = 2.2; } pet.mood = 'joy'; pet.moodT = 2; pet.hop = 1; }); // the town stays open behind the window
          };
        },
        onClose() { if (faceStop) faceStop(); faceStop = null; },
      });
    }
    function makeNpcs() {
      const TK = DG.TOWN_TALK, ids = Object.keys(TK.FOLK).sort(() => Math.random() - 0.5).slice(0, 6);
      const L = NPC_LOOKS.slice().sort(() => Math.random() - 0.5);
      // small, medium, large and giant townsfolk
      const SIZES = [0.68, 0.84, 1, 1.25, 1.55, 1.95].sort(() => Math.random() - 0.5);
      const stand = [sq(640, 330), sq(310, 300), sq(1050, 345), sq(470, 160)].map((q) => nearestFree(q.x, q.y)).filter(Boolean);
      // sleepy folk take the bench; the mayor stands by the Town Hall
      ids.sort((a, b) => (TK.FOLK[b].sleepy ? 1 : 0) - (TK.FOLK[a].sleepy ? 1 : 0));
      const hall = nearestFree(sq(560, 205).x, sq(560, 205).y);
      npcs = ids.map((id, i) => {
        const base = { ...L[i], ...(id === 'mayorbao' ? { type: 'bao' } : {}), folk: id, name: TK.FOLK[id].name, accessory: TK.FOLK[id].acc };
        if (id === 'mayorbao' && hall) return { ...base, x: hall.x, y: hall.y, mode: 'stand', flip: false };
        if (i === 0) return { ...base, x: BENCHES[0].x, y: BENCHES[0].y, mode: 'sit', bench: BENCHES[0] };
        if (i <= 2 && stand[i - 1]) return { ...base, x: stand[i - 1].x, y: stand[i - 1].y, mode: 'stand', flip: i === 1 };
        const s0 = randomSpot() || stand[0]; return { ...base, x: s0.x, y: s0.y, mode: 'walk', path: [], wait: rand(0.5, 3) };
      });
      npcs.forEach((n, i) => { n.ph = rand(0, 6); n.size = PET_SIZE * SIZES[i]; n.say = ''; n.sayT = 0; });
      for (const K of KEEPERS) { const q = nearestFree(SQ.x + K.at[0], SQ.y + K.at[1]); if (q) npcs.push({ ...K, keeper: true, folk: null, x: q.x, y: q.y, mode: 'stand', flip: false, ph: rand(0, 6), size: PET_SIZE * K.size, say: '', sayT: 0 }); }
      const big = npcs.reduce((a, b) => (b.size > a.size ? b : a)); if (big.mode === 'sit') { const o = npcs.find((n) => n.mode !== 'sit'); [big.size, o.size] = [o.size, big.size]; } // a giant would squash the bench
    }
    function updateNpcs(dt) {
      for (const n of npcs) {
        if (n.sayT > 0) n.sayT -= dt;
        if (n.mode !== 'walk') continue;
        if (!n.path.length) {
          n.wait -= dt;
          if (n.wait <= 0) { const t = randomSpot(); const r = t && findPath({ x: n.x, y: n.y }, t); if (r) n.path = r; n.wait = rand(2, 6); }
          continue;
        }
        let left = 45 * Math.sqrt(n.size / PET_SIZE) * dt;
        while (left > 0 && n.path.length) {
          const tg = n.path[0], dx = tg.x - n.x, dy = tg.y - n.y, d = Math.hypot(dx, dy);
          if (d > 2) n.flip = dx < -0.5 * Math.abs(dy) ? true : dx > 0.5 * Math.abs(dy) ? false : n.flip;
          if (d <= left) { n.x = tg.x; n.y = tg.y; left -= d; n.path.shift(); } else { n.x += (dx / d) * left; n.y += (dy / d) * left; left = 0; }
        }
      }
    }
    function greet(n) { if (n.keeper) { const pl = PLACES.find((P) => P.id === n.shop); return visit(pl); }
      greet2(n); }
    function greet2(n) { // they wait for you while you walk over, then say hello
      if (n.mode === 'walk') { n.path = []; n.wait = 12; }
      goThen(n.x + (pet.x < n.x ? -24 : 24), n.y + 4, () => {
        pet.flip = pet.x > n.x; n.flip = pet.x < n.x;
        n.place = placeOf(n.x, n.y); n.say = DG.TOWN_TALK.line(n); n.sayT = 2.2 + n.say.length / 16; if (n.mode === 'walk') n.wait = n.sayT + 1; DG.audio.play('pop');
      }); }

    /* ---------- Hide and seek: three brothers in shades (Sneaky, Stealthy, then Shifty) each hide round town with your coins ---------- */
    const HB = { // the things they hide in (world units); amp = how hard it shakes
      bridge: { src: 'town_bush.png', x: 1195.7, y: 455.6, w: 35, h: 27.7, amp: 1 },
      fall: { src: 'town_hide_fall.png', x: 1716, y: 288, w: 46, h: 38, amp: 0.8 },
      lbush: { src: 'town_hide_lbush.png', x: 731, y: 510, w: 58, h: 40, amp: 0.6 },
      cott: { src: 'town_hide_cott.png', x: 134, y: 125, w: 54, h: 30, amp: 0.7 },
    };
    for (const k in HB) Object.assign(HB[k], { wig: 0, next: 1 });
    const BARREL = { x: 1203, y: 263, w: 26, h: 35 }, UNDER = { x: 1296, y: 458, w: 66, h: 42 };
    const FOUNTAIN_SPOT = () => nearestFree(SQ.x + 492, SQ.y + 268);
    const LINES = ['Ahhh.. run away!', 'You won\'t find my next spot!'];
    const SORRY = 'Aaaah, I\'m sorry I took your coins. But you\'ll have to solve this to get them back, hehe!';
    const BROS = [
      { name: 'Sneaky', type: 'bao', look: { color: 'classic', eyes: 'dot', cheeks: 'blush' },
        invite: 'Psst, would you like to play hide and seek? I\'ll hide, you seek!',
        spots: [{ at: [1838, 133] }, { at: [SQ.x + 241, SQ.y + 199] }, { at: [1213, 447], hide: 'bridge', out: [1238, 452] }],
        riddle: ['My big sister falls from a wall of stone.', 'I make a splash at the bend below.', 'Past the lily pads, I take one tiny leap.', 'Where am I?'],
        pouch: { x: 1700, y: 344, go: [1714, 346], where: 'tucked in the rocks' } },
      { name: 'Stealthy', type: 'gyoza', look: { color: 'sky', eyes: 'dot', cheeks: 'blush' },
        invite: 'Psst! I\'m Sneaky\'s brother, Stealthy. Want to play hide and seek? I\'ll hide, you seek!',
        spots: [{ at: [184, 259] }, { at: [1712, 344], hide: 'fall', out: [1730, 342] }, { at: [1214, 306], hide: 'barrel', out: [1238, 304] }],
        riddle: ['I hold the sky beneath your feet,', 'Then break it into rings.', 'I fall back into my own arms', 'And rise without wings.', 'What am I?'],
        pouch: { x: SQ.x + 548, y: SQ.y + 258, float: true, go: [SQ.x + 520, SQ.y + 292], where: 'bobbing in the fountain' } },
      { name: 'Shifty', type: 'soup', look: { color: 'mango', eyes: 'dot', cheeks: 'blush' },
        invite: 'Psst! I\'m Sneaky and Stealthy\'s brother, Shifty. Want to play hide and seek? I\'ll hide, you seek!',
        spots: [{ at: [745, 505], hide: 'lbush', out: [722, 515] }, { at: [1300, 452], hide: 'bridge2', out: [1318, 452] }, { at: [232, 140], hide: 'cott', out: [196, 152] }],
        riddle: ['I wear a roof of autumn red,', 'Yet let the breeze pass through.', 'Where the winding path climbs stone,', 'I keep a seat for you.', 'What am I?'],
        pouch: { x: 1842, y: 131, go: [1815, 134], where: 'tucked under the pagoda seat' } },
    ];
    // hs (saved while a game is on): { who: which brother, step: 1-3 or 'scroll', taken: the coins he took }
    let hs = DG.state.hideSeek || null;
    if (hs && hs.stage) hs = { who: 0, step: { pagoda: 1, bakers: 2, bush: 3, scroll: 'scroll' }[hs.stage] || 1, taken: hs.taken }; // games saved by the earlier version
    const round = () => (hs ? hs.who : DG.state.hsRound || 0); // brothers caught so far
    const bro = () => BROS[round()] || null;
    const leaves = [], puffs = [];
    const sneak = { x: 0, y: 0, flip: false, path: [], run: false, hidden: false, gone: false, say: '', sayT: 0, psst: 3, onArrive: null, hop: 0 };
    const hideAt = (st) => nearestFree(st.at[0], st.at[1]) || { x: st.at[0], y: st.at[1] };
    let sneeze = { t: 20, win: 0 }, helpT = 8, cottT = 6;
    function hsSave() { DG.state.hideSeek = hs; DG.save(); }
    function sneakSay(t, d) { sneak.say = t; sneak.sayT = d || 2.4; }
    function placeSneak() {
      const B = bro(); sneak.path = []; sneak.run = false; sneak.hidden = false; sneak.gone = !B || (hs && hs.step === 'scroll') || (!hs && DG.state.hsWait === DG.today()); // the next brother waits until a later day's visit
      if (!B) return;
      const p = hs && hs.step !== 'scroll' ? hideAt(B.spots[hs.step - 1]) : FOUNTAIN_SPOT(); if (p) { sneak.x = p.x; sneak.y = p.y; }
      sneak.hidden = !!(hs && hs.step !== 'scroll' && B.spots[hs.step - 1].hide);
    }
    function runSneak(to, cb) {
      const r = to && findPath({ x: sneak.x, y: sneak.y }, to);
      if (!r) { if (to) { sneak.x = to.x; sneak.y = to.y; } if (cb) cb(); return; }
      sneak.path = r; sneak.run = true; sneak.onArrive = cb || null;
    }
    const rustle = (h, life) => { h.wig = life || 0.9; };
    function hideIn(name) { // ducking into a hiding place: a rustle and a puff
      sneak.hidden = true; if (HB[name]) rustle(HB[name]);
      for (let i = 0; i < 6; i++) puffs.push({ x: sneak.x + rand(-6, 6), y: sneak.y - rand(2, 10), t: 0, life: rand(0.4, 0.7), r: rand(3, 6) });
    }
    function updateSneak(dt) {
      const B = bro();
      if (sneak.sayT > 0) sneak.sayT -= dt; if (sneak.hop > 0) sneak.hop = Math.max(0, sneak.hop - dt * 2.5);
      if (B && !hs && !sneak.run && !sneak.gone) { sneak.psst -= dt; if (sneak.psst <= 0) { sneak.psst = rand(6, 9); if (Math.hypot(pet.x - sneak.x, pet.y - sneak.y) < 420) sneakSay('Psst!', 1.6); } }
      if (sneak.path.length) {
        let left = 210 * dt; // much faster than you
        while (left > 0 && sneak.path.length) {
          const tg = sneak.path[0], dx = tg.x - sneak.x, dy = tg.y - sneak.y, d = Math.hypot(dx, dy);
          if (d > 2) sneak.flip = dx < -0.5 * Math.abs(dy) ? true : dx > 0.5 * Math.abs(dy) ? false : sneak.flip;
          if (d <= left) { sneak.x = tg.x; sneak.y = tg.y; left -= d; sneak.path.shift(); } else { sneak.x += (dx / d) * left; sneak.y += (dy / d) * left; left = 0; }
        }
        if (!sneak.path.length) { sneak.run = false; const cb = sneak.onArrive; sneak.onArrive = null; if (cb) cb(); }
      } else if (!sneak.hidden && Math.hypot(pet.x - sneak.x, pet.y - sneak.y) < 120) sneak.flip = pet.x < sneak.x;
      // clues from wherever he's hiding
      const hid = hs && hs.step !== 'scroll' && sneak.hidden ? B.spots[hs.step - 1].hide : null;
      for (const k in HB) { const h = HB[k];
        if (hid === k && k !== 'cott') { h.next -= dt; if (h.next <= 0) { h.next = rand(1.3, 2.4); rustle(h); } } }
      if (hid === 'cott') { cottT -= dt; if (cottT <= 0) { cottT = 12; rustle(HB.cott, 3); } } // a few seconds of wobbling, every 12 seconds
      if (hid === 'barrel') { helpT -= dt; if (helpT <= 0) { helpT = 25; sneak.say = 'Help!'; sneak.sayT = 2; } } // every 25 seconds, for 2 seconds
      if (hid === 'bridge2') { sneeze.t -= dt; if (sneeze.win > 0) sneeze.win -= dt; if (sneeze.t <= 0) { sneeze.t = 35; sneeze.win = 15; sneak.say = 'Achoo!'; sneak.sayT = 2; } } // every 35 seconds
      for (const k in HB) { const h = HB[k]; if (h.wig > 0) { h.wig = Math.max(0, h.wig - dt);
        if (Math.random() < dt * 16 * h.amp) leaves.push({ x: h.x + rand(0.15, 0.85) * h.w, y: h.y + rand(0.1, 0.4) * h.h, vx: rand(-12, 12), vy: rand(-16, -5), t: 0, life: rand(0.7, 1.2), r: rand(0, TAU), c: pick(['#5f9e2f', '#7cbc3a', '#a5d34e']) }); } }
      for (let i = leaves.length - 1; i >= 0; i--) { const L = leaves[i]; L.t += dt; L.vy += 32 * dt; L.x += L.vx * dt; L.y += L.vy * dt; L.r += dt * 5; if (L.t >= L.life) leaves.splice(i, 1); }
      for (let i = puffs.length - 1; i >= 0; i--) { puffs[i].t += dt; if (puffs[i].t >= puffs[i].life) puffs.splice(i, 1); }
    }
    function drawHide(h) {
      const im = img(h.src); if (!im) return;
      const u = Math.min(1, h.wig / 0.9) * h.amp, a = Math.sin(T * 24) * 0.15 * u, sk = Math.sin(T * 17 + 1) * 0.2 * u, sq = 1 + Math.sin(T * 30) * 0.06 * u, bx = h.x + h.w / 2, by = h.y + h.h;
      if (u > 0) { ctx.save(); ctx.translate(bx, by); ctx.rotate(a); ctx.transform(1, 0, sk, 1, 0, 0); ctx.scale(2 - sq, sq); ctx.drawImage(im, -h.w / 2, -h.h, h.w, h.h); ctx.restore(); }
    }
    function drawLeaves() {
      for (const L of leaves) { ctx.globalAlpha = 1 - L.t / L.life; ctx.fillStyle = L.c; ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(L.r); ctx.beginPath(); ctx.ellipse(0, 0, 1.7, 0.85, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      if (!PUFF) PUFF = puffSprite();
      for (const p of puffs) { const u = p.t / p.life, r = p.r * (0.6 + u); ctx.globalAlpha = (1 - u) * 0.8; ctx.drawImage(PUFF, p.x - r, p.y - r - u * 6, r * 2, r * 2); }
      ctx.globalAlpha = 1;
    }
    function drawSneak() {
      const B = bro(); if (!B) return;
      const step = sneak.run ? Math.abs(Math.sin(T * 16)) * 3 : Math.max(0, Math.sin(T * 2.2)) * 1.2, hop = sneak.hop > 0 ? Math.sin(sneak.hop * Math.PI) * 10 : 0;
      drawDumpling(B, sneak.x, sneak.y, PET_SIZE * 0.72, { accessory: 'shades', stage: 0, hop: step + hop, flip: sneak.flip, mood: sneak.run || sneak.sayT > 0 ? 'joy' : 'happy', run: sneak.run ? T * 22 : null, blink: ((T + 0.7) % 3.4) < 0.12 });
    }
    // the little pouch of coins, waiting where the riddle points
    function drawPouch() {
      const P = BROS[hs.who].pouch, bob = P.float ? Math.sin(T * 2.2) * 0.8 : 0, x = P.x, y = P.y + bob, s = 1;
      if (P.float) { ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.6; const rr = 6 + (T * 4 % 4); ctx.globalAlpha = 1 - (T * 4 % 4) / 4; ctx.beginPath(); ctx.ellipse(x, P.y + 1.5, rr, rr * 0.35, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      else { ctx.fillStyle = 'rgba(60,40,20,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 5, 1.4, 0, 0, TAU); ctx.fill(); }
      ctx.save(); ctx.translate(x, y); ctx.lineWidth = 0.6; ctx.strokeStyle = '#6b4320';
      const g = ctx.createRadialGradient(-1.5, -4, 0.5, 0, -3, 6); g.addColorStop(0, '#d49a5c'); g.addColorStop(1, '#9a6230'); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-2, -6.5); ctx.quadraticCurveTo(-6.5, -4.5, -5.2, -1); ctx.quadraticCurveTo(-4.5, 1, 0, 1); ctx.quadraticCurveTo(4.5, 1, 5.2, -1); ctx.quadraticCurveTo(6.5, -4.5, 2, -6.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2, -6.5); ctx.lineTo(-3, -8.6); ctx.lineTo(0, -7.6); ctx.lineTo(3, -8.6); ctx.lineTo(2, -6.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#e8b64a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-2.2, -6.4); ctx.lineTo(2.2, -6.4); ctx.stroke();
      ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(2.6, -1.2, 1.5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#c9952a'; ctx.lineWidth = 0.4; ctx.stroke();
      const tw = Math.max(0, Math.sin(T * 3)); ctx.globalAlpha = tw; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-3.6, -8); ctx.lineTo(-3.1, -6.6); ctx.lineTo(-1.7, -6.1); ctx.lineTo(-3.1, -5.6); ctx.lineTo(-3.6, -4.2); ctx.lineTo(-4.1, -5.6); ctx.lineTo(-5.5, -6.1); ctx.lineTo(-4.1, -6.6); ctx.closePath(); ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
    }
    // the riddle scroll in your dumpling's hand until it's solved
    function drawScrollIcon() {
      const s = petSize(), dir = pet.flip ? -1 : 1, lift = (pet.walking ? Math.abs(Math.sin(T * 10)) * 3 : 0) + (pet.hop > 0 ? Math.sin(pet.hop * Math.PI) * 11 : 0);
      const x = pet.x + dir * s * 0.46, y = pet.y - s * 0.3 - lift, w = s * 0.46, h = s * 0.17;
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.55 * dir); ctx.lineWidth = 0.7; ctx.strokeStyle = '#a77b43';
      ctx.fillStyle = '#f3e2b8'; DG.roundRect(ctx, -w / 2, -h / 2, w, h, h * 0.3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e2c88f'; for (const ex of [-w / 2, w / 2]) { ctx.beginPath(); ctx.ellipse(ex, 0, h * 0.32, h * 0.62, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#d6453b'; ctx.fillRect(-h * 0.18, -h / 2 - 0.3, h * 0.36, h + 0.6);
      ctx.restore();
    }
    function sneakModal(text, btns, stay) {
      const B = bro(); let stop = null;
      DG.ui.modal({
        cls: 'tn-adopt', dismissable: !stay,
        html: `<div class="tn-chat"><canvas class="tn-face" width="180" height="150" aria-hidden="true"></canvas><div class="tn-say"><b>${B.name}</b><p>${text}</p></div></div>
          <div class="tn-btns">${btns.map((b, i) => `<button class="btn ${b[1]}" data-i="${i}">${b[0]}</button>`).join('')}</div>`,
        onOpen(el, closeM) {
          stop = DG.ui.previewLoop(el.querySelector('.tn-face'), (t) => ({ type: B.type, look: B.look, accessory: 'shades', stage: 0, size: 100, shadow: false, mood: (t % 3) < 0.8 ? 'joy' : 'happy', hop: Math.max(0, Math.sin(t * 4)) * 6, blink: (t % 3.2) < 0.12 }), 180, 150);
          el.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { DG.audio.play('click'); closeM(); const f = btns[+b.dataset.i][2]; if (f) f(); }));
        },
        onClose() { if (stop) stop(); },
      });
    }
    function note(html, buttons) { DG.ui.modal({ cls: 'tn-adopt', html: `<p class="hs-msg">${html}</p>`, buttons }); }
    function showScroll() {
      const B = BROS[hs.who], L = B.riddle; DG.audio.play('pop');
      DG.ui.modal({ cls: 'hs-scroll', html: `<div class="hs-paper"><h3>📜 ${B.name}'s Riddle</h3>
        <p>${L.slice(0, -1).join('<br>')}</p><p><b>${L[L.length - 1]}</b></p>
        <p class="hs-tip">Tap your dumpling to read this again.</p></div>` });
    }
    function goThen(x, y, cb) { walkTo(x, y, cb); if (!pet.walking) cb(); } // if there's no walking to do, carry straight on
    function tapSneak() {
      if (sneak.run) { say('Too fast!', 1.4); return; }
      goThen(sneak.x + (pet.x < sneak.x ? -22 : 22), sneak.y + 3, () => { pet.flip = pet.x > sneak.x; meetSneak(); });
    }
    function meetSneak() {
      if (sneak.run || sneak.hidden || sneak.gone) return;
      const B = bro(); if (!B) return;
      if (!hs) return sneakModal(B.invite, [['No thanks', 'ghost', () => sneakSay('Aww, okay. Maybe later!', 2.2)], ['Yes, sounds fun!', 'primary', startGame]]);
      found();
    }
    /** Caught at a hiding place: the first two times he runs off to the next one, the third he hands over the riddle and vanishes. */
    function found() {
      const B = BROS[hs.who]; DG.audio.play('pop'); sneak.hop = 1;
      if (hs.step < 3) {
        const line = LINES[hs.step - 1], next = B.spots[hs.step]; hs.step++; hsSave();
        sneakSay(line, 2.6);
        setTimeout(() => runSneak(hideAt(next), () => { if (next.hide) hideIn(next.hide); else sneak.flip = false; sneeze = { t: 20, win: 0 }; helpT = 8; cottT = 6; }), hs.step === 2 ? 350 : 900);
        return;
      }
      hs.step = 'scroll'; hsSave();
      setTimeout(() => sneakModal(SORRY, [['Take the scroll 📜', 'primary', () => {
        showScroll(); setTimeout(() => { for (let i = 0; i < 10; i++) puffs.push({ x: sneak.x + rand(-7, 7), y: sneak.y - rand(0, 16), t: 0, life: rand(0.5, 0.9), r: rand(4, 8) }); sneak.gone = true; DG.audio.play('pop'); }, 500); // poof! he vanishes
      }]], true), 600);
    }
    /** Tapping somewhere he might be hiding. */
    function reveal(name) {
      const B = bro(), st = hs && hs.step !== 'scroll' ? B.spots[hs.step - 1] : null;
      if (!(st && st.hide === name && sneak.hidden && !sneak.run)) return false;
      const o = nearestFree(st.out[0], st.out[1]) || { x: st.out[0], y: st.out[1] };
      sneak.hidden = false; sneak.x = o.x; sneak.y = o.y; sneak.flip = pet.x < o.x; if (HB[name]) rustle(HB[name]);
      for (let i = 0; i < 6; i++) puffs.push({ x: o.x + rand(-6, 6), y: o.y - rand(2, 10), t: 0, life: rand(0.4, 0.7), r: rand(3, 6) });
      found(); return true;
    }
    function tapHide(name, gx, gy, idle) {
      goThen(gx, gy, () => {
        if (name === 'bridge2') {
          const st = hs && hs.step !== 'scroll' ? BROS[hs.who].spots[hs.step - 1] : null;
          if (st && st.hide === 'bridge2' && sneak.hidden && sneeze.win > 0) return note('You see something under the bridge. Do you want to investigate?', [{ label: 'No', cls: 'ghost' }, { label: 'Yes 🔍', cls: 'primary', onClick: () => reveal('bridge2') }]);
          return say('Just water under the bridge.', 1.6);
        }
        if (!reveal(name)) { if (HB[name]) rustle(HB[name], 0.4); say(idle, 1.4); }
      });
    }
    function startGame() {
      const B = bro(); sneak.hop = 1; sneakSay('Close your eyes and count to 5!', 2.4); DG.audio.play('pop');
      setTimeout(() => {
        const f = document.createElement('div'); f.className = 'tn-fade hs-fade'; wrap.appendChild(f);
        requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add('on')));
        let n = 0; const tick = setInterval(() => { n++; if (n <= 5) { f.innerHTML = `<span>${n}...</span>`; DG.audio.play('click'); } }, 1000);
        setTimeout(() => {
          clearInterval(tick);
          hs = { who: round(), step: 1, taken: DG.state.coins }; DG.state.coins = 0; coinsChanged(); hsSave();
          sneak.sayT = 0; sneak.path = []; sneak.run = false; const s = hideAt(B.spots[0]); sneak.x = s.x; sneak.y = s.y; sneak.hidden = false;
          if (B.spots[0].hide) hideIn(B.spots[0].hide);
          f.innerHTML = ''; f.classList.remove('on');
          setTimeout(() => {
            f.remove(); DG.audio.play('bad'); say('Hey! My coins! 😮', 2.4);
            note('You reach for your pocket and find all your Dumpling Coins are gone.<br><b>Find that dumpling!</b>', [{ label: 'Let\'s go! 🔍', cls: 'primary' }]);
          }, 1100);
        }, 6300);
      }, 1800);
    }
    /** Going to where the riddle points. Returns false if this isn't the answer right now. */
    function tryPouch(who) {
      if (!(hs && hs.step === 'scroll' && hs.who === who)) return false;
      const P = BROS[who].pouch;
      goThen(P.go[0], P.go[1], () => { pet.flip = P.x < pet.x; note(`You find a little pouch ${P.where}. Open it?`, [{ label: 'No', cls: 'ghost' }, { label: 'Yes! 👝', cls: 'primary', onClick: claimPouch }]); });
      return true;
    }
    function tapFall() { if (!tryPouch(0)) goThen(1714, 346, () => { pet.flip = true; say('What a pretty little waterfall!', 1.8); }); }
    function claimPouch() {
      if (!hs) return;
      const back = hs.taken || 0, B = BROS[hs.who]; DG.addCoins(back + 10);
      DG.state.hsRound = hs.who + 1; DG.state.hsWait = DG.today(); hs = null; DG.state.hideSeek = null; DG.save(); coinsChanged();
      DG.audio.play('coin'); setTimeout(() => DG.audio.play('good'), 300); pet.hop = 1; pet.mood = 'joy'; pet.moodT = 2;
      DG.ui.toast(`<i class="dcoin"></i> You got your ${back} Dumpling Coins back, plus 10 more!`, 'gold');
      say('Found them! 🎉', 2.2);
      // the next brother doesn't turn up until you come back to town on another day (DG.state.hsWait)
    }
    /** No leaving town while one of them still has your coins. */
    function cantLeave() {
      return false; // you can leave now: the Dumpling Police bring your coins back (see DG.policeReturn)
      DG.audio.play('bad'); DG.ui.toast('You can\'t leave Dumpling Town until you get your coins back!');
      say(hs.step === 'scroll' ? 'I need to solve the riddle first!' : `I have to find ${BROS[hs.who].name} first!`, 2); return true;
    }

    /* ---------- Lulu the photographer (by the pagoda) and Pierre the painter (at the foot of the hill steps) ---------- */
    const LULU = { name: 'Lulu', type: 'soup', look: { color: 'pink', eyes: 'lash', cheeks: 'blush' }, accessory: 'bow', x: 1745, y: 124, size: PET_SIZE * 0.92, flip: true, say: '', sayT: 0, talk: 5, flash: 0, flashT: 4 };
    const PIERRE = { name: 'Pierre', type: 'bao', look: { color: 'classic', eyes: 'dot', cheeks: 'blush' }, accessory: 'mustache', x: 168, y: 370, size: PET_SIZE * 0.95, flip: false, say: '', sayT: 0, talk: 7 };
    const EASEL = { x: 192, y: 362 };
    /** A camera held in front (x, y = the dumpling's feet, s = its size, dir = 1 facing right). */
    function drawCamera(c, x, y, s, dir, flash) {
      const cx = x + dir * s * 0.4, cy = y - s * 0.2, w = s * 0.36, h = s * 0.22;
      c.save(); c.translate(cx, cy); c.lineWidth = Math.max(0.5, s * 0.02); c.strokeStyle = '#1f2230';
      c.fillStyle = '#3a3f52'; DG.roundRect(c, -w / 2, -h / 2, w, h, h * 0.2); c.fill(); c.stroke();
      c.fillStyle = '#c9cfe0'; DG.roundRect(c, -w / 2 + w * 0.06, -h / 2 - h * 0.22, w * 0.28, h * 0.26, h * 0.06); c.fill(); c.stroke(); // the flash
      c.fillStyle = '#e46a8e'; c.fillRect(-w / 2, -h * 0.08, w, h * 0.16); // a pink strap band
      c.fillStyle = '#1b1d28'; c.beginPath(); c.arc(dir * w * 0.06, 0, h * 0.36, 0, TAU); c.fill();
      c.fillStyle = '#5b7fb8'; c.beginPath(); c.arc(dir * w * 0.06, 0, h * 0.22, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(dir * w * 0.06 - h * 0.08, -h * 0.08, h * 0.07, 0, TAU); c.fill();
      if (flash > 0) { const r = s * 0.9 * flash; const g = c.createRadialGradient(-w / 2 + w * 0.2, -h * 0.6, 0, -w / 2 + w * 0.2, -h * 0.6, r); g.addColorStop(0, `rgba(255,255,240,${flash})`); g.addColorStop(1, 'rgba(255,255,240,0)'); c.fillStyle = g; c.beginPath(); c.arc(-w / 2 + w * 0.2, -h * 0.6, r, 0, TAU); c.fill(); }
      c.restore();
    }
    /** A painter's beret, perched on a bao's head, and a little palette in the other hand. */
    function drawBeret(c, x, y, s, dir) {
      c.save(); c.translate(x - dir * s * 0.05, y - s * 0.79); c.rotate(-0.18 * dir); c.lineWidth = Math.max(0.5, s * 0.02); c.strokeStyle = '#4e1420';
      c.fillStyle = '#7c2233'; c.beginPath(); c.ellipse(0, -s * 0.05, s * 0.3, s * 0.13, 0, Math.PI, TAU); c.ellipse(0, -s * 0.03, s * 0.36, s * 0.08, 0, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#9b3346'; c.beginPath(); c.ellipse(-s * 0.08, -s * 0.11, s * 0.12, s * 0.04, -0.2, 0, TAU); c.fill();
      c.strokeStyle = '#4e1420'; c.lineWidth = Math.max(0.6, s * 0.035); c.beginPath(); c.moveTo(0, -s * 0.17); c.lineTo(dir * s * 0.03, -s * 0.23); c.stroke();
      c.restore();
    }
    function drawPalette(c, x, y, s, dir) {
      const px = x - dir * s * 0.5, py = y - s * 0.28; c.save(); c.translate(px, py); c.rotate(0.3 * dir);
      c.fillStyle = '#e2b77a'; c.strokeStyle = '#9a6b34'; c.lineWidth = Math.max(0.4, s * 0.015); c.beginPath(); c.ellipse(0, 0, s * 0.2, s * 0.13, 0, 0, TAU); c.fill(); c.stroke();
      ['#ff8fb4', '#7cbc3a', '#5aa9e6', '#ffd34d', '#8a5a3a'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(Math.cos(i * 1.2 - 2) * s * 0.12, Math.sin(i * 1.2 - 2) * s * 0.07, s * 0.035, 0, TAU); c.fill(); });
      c.restore();
    }
    function drawEasel() {
      const x = EASEL.x, y = EASEL.y, H = 30;
      ctx.save(); ctx.lineCap = 'round';
      ctx.fillStyle = 'rgba(60,40,20,0.2)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 10, 2.4, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#7a4e26'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x + 1, y - H + 2); ctx.lineTo(x + 4, y - 1); ctx.stroke(); // back leg
      ctx.strokeStyle = '#a06a35'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(x - 1, y - H); ctx.lineTo(x - 8, y + 1); ctx.moveTo(x + 1, y - H); ctx.lineTo(x + 7, y + 1); ctx.stroke();
      ctx.fillStyle = '#8a5a2c'; ctx.fillRect(x - 10, y - 13, 20, 2); // the tray
      // the canvas, with Pierre's (unhappy) cherry tree on it
      ctx.translate(x, y - 22); ctx.rotate(-0.04);
      ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#c9b08a'; ctx.lineWidth = 0.6; ctx.fillRect(-11, -9, 22, 17); ctx.strokeRect(-11, -9, 22, 17);
      ctx.fillStyle = '#cfe8f6'; ctx.fillRect(-10, -8, 20, 9); ctx.fillStyle = '#a6d46a'; ctx.fillRect(-10, 1, 20, 6);
      ctx.strokeStyle = '#7a4e26'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(1, 6); ctx.lineTo(0.5, -1); ctx.stroke();
      ctx.fillStyle = '#ff9cc2'; for (const [bx, by, r] of [[-2, -3, 3], [2, -4, 3], [0, -6, 2.6], [4, -1, 2], [-4, -1, 2]]) { ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = 'rgba(60,40,30,0.55)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-8, -7); ctx.lineTo(8, 5); ctx.stroke(); // a cross-out: he is not happy with it
      ctx.restore();
    }
    function drawLulu() {
      const L = LULU, dir = L.flip ? -1 : 1, hop = Math.max(0, Math.sin(T * 1.7)) * 1.2;
      drawDumpling(L, L.x, L.y, L.size, { accessory: L.accessory, stage: 1, hop, flip: L.flip, mood: L.sayT > 0 ? 'joy' : 'happy', blink: ((T + 2.1) % 3.7) < 0.12 });
      drawCamera(ctx, L.x, L.y - hop, L.size, dir, L.flash);
    }
    function drawPierre() {
      const P = PIERRE, dir = P.flip ? -1 : 1, hop = Math.max(0, Math.sin(T * 1.4 + 1)) * 1;
      drawDumpling(P, P.x, P.y, P.size, { accessory: P.accessory, stage: 1, hop, flip: P.flip, mood: P.sayT > 0 ? 'joy' : P.sulk ? 'sleepy' : 'happy', blink: ((T + 0.4) % 4.1) < 0.12 });
      drawBeret(ctx, P.x, P.y - hop, P.size, dir); drawPalette(ctx, P.x, P.y - hop, P.size, dir);
    }
    function updateFolk2(dt) {
      if (DRAFTY.sayT > 0) DRAFTY.sayT -= dt; DRAFTY.talk -= dt;
      if (DRAFTY.talk <= 0) { DRAFTY.talk = rand(9, 15); if (Math.hypot(pet.x - DRAFTY.x, pet.y - DRAFTY.y) < 300) { DRAFTY.say = pick(['Anyone for checkers?', 'King me! ...Oh, nobody\'s playing.', 'I\'ve been practising my double jumps.', 'Red to move. Hmm...']); DRAFTY.sayT = 2.6; } }
      for (const N of [LULU, PIERRE]) { if (N.sayT > 0) N.sayT -= dt; N.talk -= dt;
        if (N.talk <= 0) { N.talk = rand(8, 13); if (Math.hypot(pet.x - N.x, pet.y - N.y) < 380) { N.say = N === LULU ? pick(['Say dumpling! 📸', 'Ooh, the light is perfect!', 'Photos, Dumpling?']) : pick(['Hmm... non, non, non.', 'Ce n\'est pas bon...', 'Zis tree, she is so beautiful!']); N.sayT = 2.4; } } }
      LULU.flashT -= dt; if (LULU.flashT <= 0) { LULU.flashT = rand(5, 9); LULU.flash = 1; } if (LULU.flash > 0) LULU.flash = Math.max(0, LULU.flash - dt * 3);
    }
    const hitFolk = (N, q) => Math.abs(q.x - N.x) < N.size * 0.6 && q.y < N.y + 5 && q.y > N.y - N.size * 1.3;
    function faceModal(N, extraAfter, html, onOpen, cls) {
      let stop = null;
      DG.ui.modal({ cls: 'tn-adopt no-fit ' + (cls || ''), html: `<div class="tn-chat"><canvas class="tn-face" width="180" height="150" aria-hidden="true"></canvas><div class="tn-say"><b>${N.name}</b><p>${html}</p></div></div><div class="tn-body"></div>`,
        onOpen(el, closeM) {
          stop = DG.ui.previewLoop(el.querySelector('.tn-face'), (t) => ({ type: N.type, look: N.look, accessory: N.accessory, stage: 1, size: 100, shadow: false, mood: (t % 3) < 0.8 ? 'joy' : 'happy', hop: Math.max(0, Math.sin(t * 3)) * 4, blink: (t % 3.2) < 0.12,
            after: (c) => extraAfter(c, 90, 128, 100) }), 180, 150);
          onOpen(el, closeM);
        }, onClose() { if (stop) stop(); } });
    }

    /* ----- the Town Hall noticeboard, Mayor Bao's welcome, and Drafty with his checkers table ----- */
    const MAYOR = { name: 'Mayor Bao', type: 'bao', look: { color: 'classic', eyes: 'dot', cheeks: 'blush' }, accessory: 'tinyhat' };
    const NB = { x: 952, y: 306 }, NB_BOX = { x: 935, y: 262, w: 34, h: 46 }; // the noticeboard's feet, just left of the Town Hall door (world units)
    function drawNoticeboard() {
      const c = ctx, x = NB.x, y = NB.y; c.save();
      c.fillStyle = 'rgba(90,55,30,0.2)'; c.beginPath(); c.ellipse(x, y, 16, 2.8, 0, 0, TAU); c.fill();
      c.fillStyle = '#7a4a26'; c.fillRect(x - 12.5, y - 25, 2.8, 25); c.fillRect(x + 9.7, y - 25, 2.8, 25); // the legs
      c.fillStyle = '#6a3e1f'; c.fillRect(x - 12.5, y - 3, 2.8, 3); c.fillRect(x + 9.7, y - 3, 2.8, 3);
      c.fillStyle = '#9a6234'; DG.roundRect(c, x - 16, y - 39, 32, 23, 2); c.fill(); // the frame
      c.fillStyle = '#d8a468'; c.fillRect(x - 14, y - 37, 28, 19); // cork
      c.fillStyle = 'rgba(150,95,45,0.35)'; for (let i = 0; i < 18; i++) { const px = x - 13 + ((i * 37) % 26), py = y - 36 + ((i * 53) % 17); c.fillRect(px, py, 0.8, 0.8); }
      c.fillStyle = '#c0503f'; c.strokeStyle = '#7d2d25'; c.lineWidth = 0.6; // a little roof
      c.beginPath(); c.moveTo(x - 19, y - 38); c.lineTo(x, y - 46); c.lineTo(x + 19, y - 38); c.closePath(); c.fill(); c.stroke();
      [[-12, -35.5, 8.5, 7.5, '#fffaf0', -0.08], [-2, -36, 7.5, 6.5, '#fff3a6', 0.06], [6.5, -35, 6, 8, '#d8f0ff', -0.05], [-11, -26.5, 9, 7, '#ffe0ea', 0.05], [0.5, -27, 11.5, 7.5, '#fff', -0.03]].forEach(([dx, dy, w, h, col, r], k) => {
        c.save(); c.translate(x + dx + w / 2, y + dy + h / 2); c.rotate(r); c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h);
        if (k === 4) { c.strokeStyle = '#d23c3c'; c.lineWidth = 0.6; c.strokeRect(-w / 2 + 0.4, -h / 2 + 0.4, w - 0.8, h - 0.8); c.fillStyle = '#d23c3c'; c.font = '700 4px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText('!', -w / 2 + 2, 1.6); }
        c.fillStyle = 'rgba(110,90,80,0.55)'; for (let i = 0; i < 3; i++) c.fillRect(-w / 2 + (k === 4 ? 3.4 : 1.2), -h / 2 + 1.8 + i * 1.7, w - (k === 4 ? 4.6 : 2.4) - (i === 2 ? 2 : 0), 0.5);
        c.fillStyle = k === 4 ? '#3a7bd5' : '#e04848'; c.beginPath(); c.arc(0, -h / 2 + 0.7, 0.75, 0, TAU); c.fill(); c.restore();
      });
      c.restore();
    }
    const NB_ITEMS = [
      ['☕', 'Grab a treat at <b>Café Dumpling</b>.'],
      ['🛏️', 'Stay the night at <b>The Baker\'s Arms</b>: wake up with every need refreshed and a battle boost.'],
      ['🔨', 'Buy materials at <b>Building Supplies</b> to build things in your yard. They deliver!'],
      ['🥟', 'Find a new friend at <b>Dumpling Adoption</b>.'],
      ['📸', 'Have your photo taken by <b>Lulu</b>, then hang it on your wall.'],
      ['🎨', 'Sit for a portrait with <b>Pierre</b> the painter.'],
      ['🍪', 'Try one of <b>Ol\' Granny Dumpling\'s</b> mystery cookies, up at her cottage (one a day).'],
      ['🏁', 'Beat <b>Drafty</b> at checkers by the fountain for Dumpling Coins: Easy 1, Medium 2, Hard 3 (one prize a day).'],
      ['⛲', 'Make a wish at the fountain.'],
      ['🪑', 'Rest on a bench and say hello to the townsfolk.'],
    ];
    function noticeModal() {
      DG.audio.play('click');
      DG.ui.modal({ cls: 'tn-notice no-fit', title: '📌 Town Noticeboard',
        html: `<p class="nb-head">Things to do in Dumpling Town</p><ul class="nb-list">${NB_ITEMS.map(([i, t]) => `<li><span class="nb-i">${i}</span><span>${t}</span></li>`).join('')}</ul>
          <div class="nb-warn"><b>⚠️ WARNING</b>Avoid individuals wanting to play hide and seek. These are known troublemakers!</div>
          <div class="tn-btns"><button class="btn primary" data-a="ok">Got it!</button></div>`,
        onOpen(el, closeM) { el.querySelector('[data-a=ok]').onclick = () => { DG.audio.play('click'); closeM(); }; } });
    }
    const goNotice = () => goThen(NB.x + 20, NB.y + 6, () => { pet.flip = true; noticeModal(); });
    function mayorWelcome() {
      pet.flip = false; DG.audio.play('pop');
      const m = npcs.find((n) => n.folk === 'mayorbao'); if (m) { m.say = 'Welcome to Dumpling Town!'; m.sayT = 2.5; }
      faceModal(MAYOR, () => {}, '“Welcome to Dumpling Town! Check the noticeboard to find things to do.”', (el, closeM) => {
        const body = el.querySelector('.tn-body');
        body.innerHTML = '<div class="tn-btns"><button class="btn ghost" data-a="ok">Thanks, Mayor!</button><button class="btn primary" data-a="nb">📌 Read the noticeboard</button></div>';
        body.querySelector('[data-a=ok]').onclick = () => { DG.audio.play('click'); closeM(); };
        body.querySelector('[data-a=nb]').onclick = () => { DG.audio.play('click'); closeM(); goNotice(); };
      });
    }

    const DRAFTY = { name: 'Drafty', type: 'gyoza', look: { color: 'sky', eyes: 'round', cheeks: 'freckles' }, accessory: 'glasses', x: 784, y: 371, size: PET_SIZE * 1.08, flip: false, say: '', sayT: 0, talk: 9 };
    const CK_TABLE = { x: 808, y: 374 };
    function drawDrafty() {
      const D = DRAFTY, hop = Math.max(0, Math.sin(T * 1.3 + 2)) * 0.8;
      drawDumpling(D, D.x, D.y, D.size, { accessory: D.accessory, stage: 1, hop, flip: D.flip, mood: D.sayT > 0 ? 'joy' : 'happy', blink: ((T + 0.9) % 3.9) < 0.12 });
    }
    function drawCkTable() { // a little round table with a checkers game laid out on it
      const c = ctx, x = CK_TABLE.x, y = CK_TABLE.y; c.save();
      c.fillStyle = 'rgba(90,55,30,0.2)'; c.beginPath(); c.ellipse(x, y, 11, 2.6, 0, 0, TAU); c.fill();
      c.fillStyle = '#6a3e1f'; c.beginPath(); c.ellipse(x, y - 0.6, 5, 1.6, 0, 0, TAU); c.fill(); c.fillStyle = '#7a4a26'; c.fillRect(x - 1.6, y - 11, 3.2, 10.5);
      c.fillStyle = '#7a4a26'; c.beginPath(); c.ellipse(x, y - 10.4, 13, 4.8, 0, 0, TAU); c.fill(); c.fillStyle = '#a8703c'; c.beginPath(); c.ellipse(x, y - 11.4, 13, 4.6, 0, 0, TAU); c.fill();
      c.translate(x, y - 11.5); c.scale(1, 0.34); c.rotate(Math.PI / 4); const q = 1.55;
      for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { c.fillStyle = (r + k) % 2 ? '#6e3b22' : '#f4dfbd'; c.fillRect((k - 4) * q, (r - 4) * q, q, q); }
      [[0, 1], [0, 3], [1, 2], [1, 6], [2, 1], [2, 5]].forEach(([r, k]) => { c.fillStyle = '#e0544c'; c.beginPath(); c.arc((k - 3.5) * q, (r - 3.5) * q, 0.62, 0, TAU); c.fill(); });
      [[7, 0], [7, 4], [6, 3], [6, 7], [5, 2], [4, 3]].forEach(([r, k]) => { c.fillStyle = '#fbf3e4'; c.beginPath(); c.arc((k - 3.5) * q, (r - 3.5) * q, 0.62, 0, TAU); c.fill(); });
      c.restore();
    }
    const hitTable = (q) => Math.abs(q.x - CK_TABLE.x) < 15 && q.y > CK_TABLE.y - 18 && q.y < CK_TABLE.y + 4;
    function draftyVisit() {
      DG.audio.play('pop'); DRAFTY.say = 'Fancy a game?'; DRAFTY.sayT = 2;
      const beaten = DG.state.checkersDay === todayKey();
      faceModal(DRAFTY, () => {}, beaten ? '“You already beat me today! Fancy a friendly rematch? No coins this time, I just want my revenge!”' : '“Would you like to play checkers?”', (el, closeM) => {
        const body = el.querySelector('.tn-body');
        body.innerHTML = '<div class="tn-btns ck-lv"><button class="btn primary" data-lv="easy">Easy</button><button class="btn primary" data-lv="medium">Medium</button><button class="btn primary" data-lv="hard">Hard</button></div><div class="tn-btns"><button class="btn ghost" data-a="no">Maybe later</button></div>';
        body.querySelector('[data-a=no]').onclick = () => { DG.audio.play('click'); closeM(); DRAFTY.say = 'The board will be here!'; DRAFTY.sayT = 2.2; };
        body.querySelectorAll('[data-lv]').forEach((b) => (b.onclick = () => { DG.audio.play('click'); closeM(); const lv = b.dataset.lv; setTimeout(() => checkersGame(lv), 230); }));
      });
    }

    /* checkers: you play the cream dumplings at the bottom and move first; Drafty plays red. Pieces move diagonally forward,
       jump to capture (a capture must be taken when there is one, and a jump keeps going while it can), and a piece that
       reaches the far side is crowned and can move both ways. Drafty looks one move ahead, with a little luck mixed in. */
    const CK_RED = { base: '#f07a70', light: '#ffd9d2', line: '#b8463f', hex: 0xf07a70 };
    let CK_SPR = null;
    function ckSprites() { // the four pieces, drawn once
      if (CK_SPR) return CK_SPR; CK_SPR = {};
      [['me', false], ['red', true]].forEach(([k, red]) => [false, true].forEach((king) => {
        const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
        x.fillStyle = 'rgba(60,30,15,0.28)'; x.beginPath(); x.ellipse(48, 80, 30, 9, 0, 0, TAU); x.fill();
        x.fillStyle = red ? '#9c3a33' : '#c9ab84'; x.beginPath(); x.ellipse(48, 74, 33, 12, 0, 0, TAU); x.fill(); // a little plate under each dumpling
        x.fillStyle = red ? '#d8564d' : '#efe0c8'; x.beginPath(); x.ellipse(48, 71, 33, 12, 0, 0, TAU); x.fill();
        DG.draw.dumpling(x, { type: 'bao', x: 48, y: 76, size: 58, colors: red ? CK_RED : DG.STARTERS.bao.colors, stage: 1, shadow: false, mood: 'happy', accessory: king ? 'crown' : null, flip: red });
        CK_SPR[k + (king ? 'K' : '')] = c;
      }));
      return CK_SPR;
    }
    function checkersGame(level) {
      level = level || 'hard';
      const N = 8, clone = (b) => b.map((row) => row.map((p) => p && { ...p })), inB = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
      let B = []; for (let r = 0; r < N; r++) { B.push([]); for (let c = 0; c < N; c++) B[r].push((r + c) % 2 && r < 3 ? { red: true, king: false } : (r + c) % 2 && r > 4 ? { red: false, king: false } : null); }
      const dirs = (p) => (p.king ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : p.red ? [[1, -1], [1, 1]] : [[-1, -1], [-1, 1]]);
      const crowns = (p, r) => !p.king && (p.red ? r === N - 1 : r === 0);
      function chains(b, r0, c0) { // every complete run of jumps for one piece
        const res = [];
        (function rec(bb, r, c, path, caps) {
          const p = bb[r][c]; let any = false;
          for (const [dr, dc] of dirs(p)) {
            const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
            if (!inB(r2, c2) || !bb[r1][c1] || bb[r1][c1].red === p.red || bb[r2][c2]) continue;
            any = true; const nb = clone(bb); nb[r][c] = null; nb[r1][c1] = null; const cr = crowns(p, r2); nb[r2][c2] = cr ? { ...p, king: true } : { ...p };
            const P2 = [...path, [r2, c2]], C2 = [...caps, [r1, c1]];
            if (cr) res.push({ from: [r0, c0], path: P2, caps: C2 }); else rec(nb, r2, c2, P2, C2); // being crowned ends the turn
          }
          if (!any && path.length) res.push({ from: [r0, c0], path, caps });
        })(b, r0, c0, [], []);
        return res;
      }
      function movesFor(b, red) {
        const caps = [], steps = [];
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const p = b[r][c]; if (!p || p.red !== red) continue;
          caps.push(...chains(b, r, c));
          for (const [dr, dc] of dirs(p)) if (inB(r + dr, c + dc) && !b[r + dr][c + dc]) steps.push({ from: [r, c], path: [[r + dr, c + dc]], caps: [] }); }
        return caps.length ? caps : steps;
      }
      function apply(b, m) {
        const nb = clone(b), [r, c] = m.from, p = nb[r][c]; nb[r][c] = null; m.caps.forEach(([a, d]) => (nb[a][d] = null));
        const [tr, tc] = m.path[m.path.length - 1]; if (crowns(p, tr)) p.king = true; nb[tr][tc] = p; return nb;
      }
      function worth(b) { // from Drafty's side: pieces, kings, a nudge for moving forward
        let s = 0; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const p = b[r][c]; if (!p) continue; const v = p.king ? 2.6 : 1 + 0.04 * (p.red ? r : N - 1 - r); s += p.red ? v : -v; }
        return s;
      }
      /* how Drafty plays: Hard looks at your best reply to every move he could make; Medium looks too but often slips up
         or misjudges; Easy often just pushes a dumpling anywhere and doesn't see what you're planning */
      const LV = { easy: { look: false, slip: 0.45, luck: 2.5 }, medium: { look: true, slip: 0.22, luck: 1.6 }, hard: { look: true, slip: 0, luck: 0.9 } }[level];
      function aiMove() {
        const ms = movesFor(B, true); if (!ms.length) return null;
        if (Math.random() < LV.slip) return ms[Math.floor(Math.random() * ms.length)]; // a careless move
        let best = -Infinity, pickM = null;
        for (const m of ms) {
          const nb = apply(B, m), rep = LV.look ? movesFor(nb, false) : [];
          let v = LV.look ? (rep.length ? Math.min(...rep.map((m2) => worth(apply(nb, m2)))) : 99) : worth(nb) + (movesFor(nb, false).length ? 0 : 99);
          v += Math.random() * LV.luck; // a little luck, so Drafty can be beaten
          if (v > best) { best = v; pickM = m; }
        }
        return pickM;
      }

      const spr = ckSprites(); let sel = null, prefix = [], busy = false, over = false, last = null, quiet = 0, stop = false;
      DG.ui.modal({ cls: 'tn-adopt no-fit ck-modal', title: `🏁 Checkers with Drafty <span class="ck-lvtag">${{ easy: 'Easy', medium: 'Medium', hard: 'Hard' }[level]}</span>`,
        html: `<p class="ck-help">You're the <b>cream</b> dumplings and you go first. Tap one of yours, then tap where it should go. If you can jump a red dumpling, you must!</p>
          <canvas class="ck-board" width="640" height="640" aria-label="Checkers board"></canvas><p class="ck-status"></p><div class="tn-btns ck-btns"></div>`,
        onOpen(el, closeM) {
          const cv = el.querySelector('.ck-board'), x = cv.getContext('2d'), st = el.querySelector('.ck-status'), btns = el.querySelector('.ck-btns');
          const myMoves = () => movesFor(B, false);
          const cands = () => (sel ? myMoves().filter((m) => m.from[0] === sel[0] && m.from[1] === sel[1] && prefix.every((q, i) => m.path[i] && m.path[i][0] === q[0] && m.path[i][1] === q[1])) : []);
          const shown = () => { if (!sel || !prefix.length) return B; const m = cands()[0]; return apply(B, { from: m.from, path: prefix, caps: m.caps.slice(0, prefix.length) }); };
          function draw() {
            const Q = 80, b = shown(); x.clearRect(0, 0, 640, 640);
            for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { x.fillStyle = (r + c) % 2 ? '#9b6440' : '#f5e3c3'; x.fillRect(c * Q, r * Q, Q, Q); }
            const mark = (r, c, col) => { x.fillStyle = col; x.fillRect(c * Q, r * Q, Q, Q); };
            if (last) { mark(last.from[0], last.from[1], 'rgba(255,214,90,0.35)'); const t = last.path[last.path.length - 1]; mark(t[0], t[1], 'rgba(255,214,90,0.45)'); }
            if (!busy && !over) { const forced = myMoves(); if (forced.length && forced[0].caps.length && !sel) forced.forEach((m) => mark(m.from[0], m.from[1], 'rgba(120,220,120,0.45)')); }
            const cur = sel ? (prefix.length ? prefix[prefix.length - 1] : sel) : null;
            if (cur) { x.strokeStyle = '#ffd34d'; x.lineWidth = 6; x.strokeRect(cur[1] * Q + 3, cur[0] * Q + 3, Q - 6, Q - 6); }
            for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const p = b[r][c]; if (p) x.drawImage(spr[(p.red ? 'red' : 'me') + (p.king ? 'K' : '')], c * Q - 8, r * Q - 14, 96, 96); }
            if (cur) { const seen = new Set(); cands().forEach((m) => { const d = m.path[prefix.length]; if (!d || seen.has(d + '')) return; seen.add(d + ''); x.fillStyle = 'rgba(70,180,90,0.85)'; x.beginPath(); x.arc(d[1] * Q + Q / 2, d[0] * Q + Q / 2, 13, 0, TAU); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke(); }); }
          }
          const count = (red) => B.flat().filter((p) => p && p.red === red).length;
          const status = (t) => { st.innerHTML = t; };
          function finish(win, draw2) {
            over = true; sel = null; draw();
            if (draw2) { status('<b>It\'s a draw!</b> Neither of you could get ahead.'); DRAFTY.say = 'A draw! Rematch tomorrow?'; DRAFTY.sayT = 3; }
            else if (win) {
              const first = DG.state.checkersDay !== todayKey(), prize = { easy: 1, medium: 2, hard: 3 }[level] || 1; // one prize a day, bigger for a harder game
              if (first) { DG.state.checkersDay = todayKey(); DG.addCoins(prize); DG.save(); coinsChanged(); DG.audio.play('coin'); }
              DG.audio.play('fanfare');
              status(first ? `<b>You win!</b> 🎉 Drafty hands over <b>${prize} Dumpling Coin${prize > 1 ? 's' : ''}</b> <i class="dcoin"></i>` : '<b>You win again!</b> 🎉 (You\'ve had today\'s coins. Come back tomorrow for more!)');
              DRAFTY.say = 'Well played! Same time tomorrow?'; DRAFTY.sayT = 3;
            } else { DG.audio.play('sad'); status('<b>Drafty wins!</b> “King me! Good game!” Have another go any time.'); DRAFTY.say = 'Good game! Want a rematch?'; DRAFTY.sayT = 3; }
            btns.innerHTML = '<button class="btn primary" data-a="done">' + (win ? 'Yay!' : 'Okay') + '</button>';
            btns.querySelector('[data-a=done]').onclick = () => { DG.audio.play('click'); closeM(); };
          }
          function myTurn() {
            busy = false; sel = null; prefix = [];
            const ms = myMoves(); if (!ms.length) return finish(false);
            status(ms[0].caps.length ? 'Your turn. <b>You must jump!</b>' : `Your turn. You: ${count(false)} · Drafty: ${count(true)}`); draw();
          }
          function played(m) {
            quiet = m.caps.length ? 0 : quiet + 1; last = m; B = apply(B, m); sel = null; prefix = []; DG.audio.play(m.caps.length ? 'boing' : 'pop');
            if (quiet >= 60) return finish(false, true);
            return true;
          }
          function drafty() {
            busy = true; status('Drafty is thinking… 🤔'); draw();
            setTimeout(() => {
              if (stop || over) return; const m = aiMove(); if (!m) return finish(true);
              played(m); if (over) return; draw();
              if (!movesFor(B, false).length) return finish(false);
              myTurn();
            }, 650 + Math.random() * 400);
          }
          cv.addEventListener('pointerdown', (e) => {
            if (busy || over) return; e.preventDefault();
            const R = cv.getBoundingClientRect(), c = Math.floor((e.clientX - R.left) / (R.width / N)), r = Math.floor((e.clientY - R.top) / (R.height / N)); if (!inB(r, c)) return;
            if (sel) { // a destination?
              const next = cands().filter((m) => m.path[prefix.length] && m.path[prefix.length][0] === r && m.path[prefix.length][1] === c);
              if (next.length) {
                prefix.push([r, c]); const done = next.find((m) => m.path.length === prefix.length);
                if (done) { played(done); if (over) return; draw(); if (!movesFor(B, true).length) return finish(true); return drafty(); }
                DG.audio.play('boing'); status('Keep jumping!'); return draw(); // more jumps to make with the same dumpling
              }
              if (prefix.length) return; // in the middle of a run of jumps: finish it first
            }
            const p = B[r][c];
            if (p && !p.red) { if (myMoves().some((m) => m.from[0] === r && m.from[1] === c)) { sel = [r, c]; prefix = []; DG.audio.play('click'); } else { sel = null; status(myMoves()[0].caps.length ? '<b>You must jump!</b> Pick a dumpling that can jump.' : 'That dumpling can\'t move right now.'); } draw(); }
            else { sel = null; draw(); }
          });
          btns.innerHTML = '<button class="btn ghost" data-a="quit">Give up</button>';
          btns.querySelector('[data-a=quit]').onclick = () => { DG.audio.play('click'); closeM(); DRAFTY.say = 'Ha! I\'ll take that as a win!'; DRAFTY.sayT = 2.5; };
          myTurn();
          checkersGame._test = { get B() { return B; }, set B(v) { B = v; }, movesFor, apply, finish, myTurn, draw, aiMove };
        }, onClose() { stop = true; } });
    }

    /* ----- the photo studio ----- */
    const PH_BG = [['fountain', 'Fountain'], ['pagoda', 'Pagoda'], ['waterfall', 'Waterfall'], ['bridge', 'Bridge'], ['sunset', 'Sunset'], ['hearts', 'Hearts'], ['stars', 'Starry night'], ['rainbow', 'Rainbow'], ['clouds', 'Clouds'], ['party', 'Party'], ['bubbles', 'Bubbles']];
    const PH_PLAIN = ['sunset', 'hearts', 'stars', 'rainbow', 'clouds', 'party', 'bubbles'];
    /* photoshoot: the dumpling hops from spot to spot and strikes a pose at each one; Snap catches whatever moment it is */
    const PH_POSE = [ // dx, size, mood, tilt, look left?, jump (held in the air), name
      { dx: 0, size: 150, mood: 'happy', rot: 0, flip: false, n: 'Smile!' },
      { dx: -52, size: 140, mood: 'joy', rot: -0.14, flip: false, n: 'Big grin!' },
      { dx: 54, size: 140, mood: 'love', rot: 0.14, flip: true, n: 'Love it!' },
      { dx: 0, size: 178, mood: 'cheer', rot: 0, flip: false, n: 'Close-up!' },
      { dx: -30, size: 140, mood: 'squeak', rot: 0.24, flip: true, n: 'Silly!' },
      { dx: 44, size: 140, mood: 'joy', rot: -0.08, flip: false, jump: 1, n: 'Jump!' },
      { dx: 0, size: 150, mood: 'surprised', rot: 0, flip: false, n: 'Oh!' },
      { dx: 30, size: 145, mood: 'love', rot: -0.2, flip: true, n: 'Cute!' },
    ];
    const SHOOT_MOVE = 0.55, SHOOT_HOLD = 1.25, SHOOT_BEAT = SHOOT_MOVE + SHOOT_HOLD;
    function shootPose(t) {
      const i = Math.floor(t / SHOOT_BEAT), u = t - i * SHOOT_BEAT, A = PH_POSE[(i + PH_POSE.length - 1) % PH_POSE.length], B = PH_POSE[i % PH_POSE.length];
      if (u < SHOOT_MOVE) { // hopping over to the next spot
        const k = u / SHOOT_MOVE, e = k * k * (3 - 2 * k), L = (a, b) => a + (b - a) * e;
        return { dx: L(A.dx, B.dx), size: L(A.size, B.size), mood: 'happy', rot: L(A.rot, B.rot) * 0.4, flip: B.dx === A.dx ? B.flip : B.dx < A.dx, hop: Math.sin(Math.PI * k) * (A.jump ? 10 : 34) + (A.jump ? 30 * (1 - k) : 0), squash: 0, run: t * 14, n: '' };
      }
      const h = u - SHOOT_MOVE, land = Math.max(0, 1 - h / 0.18); // a squish on landing, then the pose with a little bounce
      const hop = B.jump ? 30 + Math.sin(h * 7) * 4 : Math.abs(Math.sin(h * 5)) * 3;
      return { dx: B.dx, size: B.size, mood: B.mood, rot: B.rot + Math.sin(h * 3) * 0.03, flip: B.flip, hop, squash: B.jump ? 0 : land * 0.12, n: B.n };
    }
    const PHW = 300, PHH = 372, PHOTO = { x: 12, y: 12, w: 276, h: 300 };
    function phBg(c, key) {
      const P = PHOTO;
      if (PH_PLAIN.includes(key)) {
        const g = c.createLinearGradient(0, P.y, 0, P.y + P.h), stops = { sunset: ['#ffb36b', '#ff8fa3', '#9b7fd1'], hearts: ['#ffe1ec', '#ffd3e3', '#ffc2d8'], stars: ['#141a46', '#2b2f72', '#5a3f8c'],
          rainbow: ['#bfe8ff', '#dff3ff', '#f3fbff'], clouds: ['#7fc6f2', '#a9daf7', '#d8f0ff'], party: ['#fff3c9', '#ffe2ef', '#e4dcff'], bubbles: ['#b8ecf2', '#9bd9f0', '#86c3ea'] }[key];
        stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col)); c.fillStyle = g; c.fillRect(P.x, P.y, P.w, P.h);
        const R = (i, m) => { const v = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return (v - Math.floor(v)) * m; }; // fixed "random" spots so the picture stays still
        const heart = (hx, hy, r) => { c.beginPath(); c.moveTo(hx, hy + r * 0.9); c.bezierCurveTo(hx - r * 1.6, hy - r * 0.2, hx - r * 0.6, hy - r * 1.4, hx, hy - r * 0.4); c.bezierCurveTo(hx + r * 0.6, hy - r * 1.4, hx + r * 1.6, hy - r * 0.2, hx, hy + r * 0.9); c.fill(); };
        const cloud = (cx, cy, r) => { c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.arc(cx + r * 0.9, cy + r * 0.15, r * 0.75, 0, TAU); c.arc(cx - r * 0.9, cy + r * 0.2, r * 0.7, 0, TAU); c.arc(cx + r * 0.2, cy - r * 0.45, r * 0.75, 0, TAU); c.fill(); };
        if (key === 'sunset') { c.fillStyle = 'rgba(255,236,170,0.9)'; c.beginPath(); c.arc(P.x + P.w / 2, P.y + P.h * 0.62, 60, Math.PI, TAU); c.fill(); c.fillStyle = 'rgba(120,80,140,0.35)'; c.fillRect(P.x, P.y + P.h * 0.62, P.w, P.h * 0.38); }
        else if (key === 'hearts') { c.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 26; i++) heart(P.x + ((i * 53) % P.w), P.y + ((i * 97) % P.h), 5 + (i % 4) * 2); }
        else if (key === 'stars') {
          for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,250,220,${0.4 + R(i + 7, 0.6)})`; c.beginPath(); c.arc(P.x + R(i * 3 + 1, P.w), P.y + R(i * 5 + 2, P.h * 0.8), 0.6 + R(i * 7 + 3, 1.6), 0, TAU); c.fill(); }
          c.fillStyle = '#fff4c2'; c.beginPath(); c.arc(P.x + P.w * 0.78, P.y + 52, 26, 0, TAU); c.fill(); c.fillStyle = stops[0]; c.beginPath(); c.arc(P.x + P.w * 0.78 + 12, P.y + 44, 23, 0, TAU); c.fill(); // crescent moon
          c.fillStyle = 'rgba(30,20,70,0.55)'; c.beginPath(); c.ellipse(P.x + P.w / 2, P.y + P.h + 10, P.w * 0.8, 52, 0, 0, TAU); c.fill(); }
        else if (key === 'rainbow') {
          ['#ff7b7b', '#ffb36b', '#ffe27a', '#8fd98a', '#79c3f2', '#a99af0'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 15; c.beginPath(); c.arc(P.x + P.w / 2, P.y + P.h * 0.78, 150 - i * 15, Math.PI, TAU); c.stroke(); });
          c.fillStyle = '#ffffff'; cloud(P.x + 34, P.y + P.h * 0.76, 24); cloud(P.x + P.w - 34, P.y + P.h * 0.76, 24); c.fillStyle = '#9fdc8a'; c.fillRect(P.x, P.y + P.h * 0.86, P.w, P.h * 0.14); }
        else if (key === 'clouds') { c.fillStyle = 'rgba(255,255,255,0.92)'; [[0.2, 0.16, 22], [0.75, 0.1, 26], [0.5, 0.36, 20], [0.12, 0.55, 24], [0.86, 0.5, 22], [0.5, 0.86, 44], [0.1, 0.92, 34], [0.9, 0.92, 34]].forEach(([fx, fy, r]) => cloud(P.x + fx * P.w, P.y + fy * P.h, r)); }
        else if (key === 'party') {
          const cols = ['#ff6fa8', '#ffd34d', '#5fc8f0', '#8fd14f', '#b28cf5', '#ff9f5a'];
          for (let i = 0; i < 70; i++) { c.save(); c.translate(P.x + R(i * 3 + 11, P.w), P.y + R(i * 7 + 5, P.h)); c.rotate(R(i * 13, 6.3)); c.fillStyle = cols[i % 6]; if (i % 3) c.fillRect(-4, -1.6, 8, 3.2); else { c.beginPath(); c.arc(0, 0, 2.6, 0, TAU); c.fill(); } c.restore(); }
          c.strokeStyle = '#c9a26a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(P.x, P.y + 14); c.quadraticCurveTo(P.x + P.w / 2, P.y + 46, P.x + P.w, P.y + 14); c.stroke(); // bunting
          for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, bx = P.x + u * P.w, by = P.y + 14 + 4 * 32 * u * (1 - u); c.fillStyle = cols[i % 6]; c.beginPath(); c.moveTo(bx - 10, by); c.lineTo(bx + 10, by); c.lineTo(bx, by + 18); c.fill(); } }
        else if (key === 'bubbles') { for (let i = 0; i < 22; i++) { const bx = P.x + R(i * 3 + 4, P.w), by = P.y + R(i * 11 + 9, P.h), r = 6 + R(i * 17 + 1, 20);
            c.fillStyle = 'rgba(255,255,255,0.18)'; c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.5; c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill(); c.stroke();
            c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(bx - r * 0.35, by - r * 0.4, r * 0.22, r * 0.13, -0.6, 0, TAU); c.fill(); } }
        return;
      }
      const im = img(`pb_${key}.jpg`); if (!im) { c.fillStyle = '#cfe6c6'; c.fillRect(P.x, P.y, P.w, P.h); return; }
      const k = Math.max(P.w / im.naturalWidth, P.h / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
      c.drawImage(im, P.x + (P.w - w) / 2, P.y + (P.h - h) * 0.7, w, h);
    }
    function phRender(c, k, t, bg, P0) {
      const p0 = DG.pet(); c.setTransform(k, 0, 0, k, 0, 0);
      c.fillStyle = '#fffdf7'; c.fillRect(0, 0, PHW, PHH);
      c.save(); c.beginPath(); c.rect(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h); c.clip(); phBg(c, bg);
      const g = c.createRadialGradient(PHW / 2, PHOTO.y + PHOTO.h / 2, PHOTO.h * 0.35, PHW / 2, PHOTO.y + PHOTO.h / 2, PHOTO.h * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,20,10,0.22)'); c.fillStyle = g; c.fillRect(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
      const P = P0 || shootPose(t), px = PHW / 2 + P.dx, sk = 1 - Math.min(0.5, P.hop / 90);
      c.fillStyle = 'rgba(40,25,10,0.28)'; c.beginPath(); c.ellipse(px, PHOTO.y + PHOTO.h - 20, 62 * P.size / 150 * sk, 13 * sk, 0, 0, TAU); c.fill();
      DG.draw.dumpling(c, { type: p0.type, look: p0.look, x: px, y: PHOTO.y + PHOTO.h - 22, size: P.size, stage: DG.stageIndex(), accessory: p0.accessory, trait: DG.traitShown(p0), t, mood: P.mood, shadow: false, hop: P.hop, rot: P.rot, flip: P.flip, squash: P.squash, run: P.run, blink: false });
      c.restore();
      c.strokeStyle = 'rgba(0,0,0,0.08)'; c.lineWidth = 1; c.strokeRect(PHOTO.x + 0.5, PHOTO.y + 0.5, PHOTO.w - 1, PHOTO.h - 1);
      c.textAlign = 'center'; c.fillStyle = '#5a3a22'; c.font = '600 17px Fredoka, sans-serif'; c.fillText('Dumpling Town', PHW / 2, PHOTO.y + PHOTO.h + 28);
      c.font = '500 11px Fredoka, sans-serif'; c.fillStyle = '#a0806a'; c.fillText(`📸 by Lulu · ${new Date().toLocaleDateString()}`, PHW / 2, PHOTO.y + PHOTO.h + 46);
    }
    /** Save a picture: on iPhone and iPad the share sheet opens, where "Save Image" puts it in Photos; elsewhere it downloads. */
    async function saveImage(canvas, name) {
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92)); const file = new File([blob], name, { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      DG.ui.toast('📸 Photo saved! You can also press and hold the photo to save it.'); return true;
    }
    /** Your photo on the wall at home: a small copy is kept, the frame goes in Decorate. */
    function hangPhoto(out) {
      const sm = document.createElement('canvas'); sm.width = 240; sm.height = 298; sm.getContext('2d').drawImage(out, 0, 0, sm.width, sm.height);
      const st = DG.state; st.wallPhoto = sm.toDataURL('image/jpeg', 0.82);
      st.inventory = st.inventory || {}; st.inventory.decor = st.inventory.decor || []; st.equipped = st.equipped || {}; st.equipped.decor = st.equipped.decor || [];
      if (!st.inventory.decor.includes('photo')) st.inventory.decor.push('photo');
      if (!st.equipped.decor.includes('photo')) st.equipped.decor.push('photo');
      DG.save();
    }
    function photoStudio() {
      LULU.flip = pet.x < LULU.x; LULU.say = 'Bonjour, Dumpling!'; LULU.sayT = 2; DG.audio.play('pop');
      faceModal(LULU, (c, x, y, s) => drawCamera(c, x, y, s, 1, 0), 'Dumpling, you are <i>so</i> photogenic! Pick a backdrop, then strike some poses. Tap <b>Snap!</b> when you love the moment. ✨', (el, closeM) => {
        const body = el.querySelector('.tn-body'); let bg = 'fountain', raf = 0, t0 = performance.now(), lastN = '';
        const btns = (list, cur, attr) => list.map(([k, l]) => `<button class="chip-btn${k === cur ? ' on' : ''}" data-${attr}="${k}">${l}</button>`).join('');
        function stage() {
          t0 = performance.now(); lastN = '';
          body.innerHTML = `<div class="ph-stage"><canvas class="ph-cv" width="600" height="744"></canvas><span class="ph-cue"></span></div><div class="ph-row">${btns(PH_BG, bg, 'bg')}</div>
            <div class="tn-btns"><button class="btn ghost" data-a="x">Not now</button><button class="btn primary" data-a="snap">📸 Snap!</button></div>`;
          const cv = body.querySelector('.ph-cv'), c = cv.getContext('2d'), cue = body.querySelector('.ph-cue');
          const loop = () => { if (!cv.isConnected) return; const t = (performance.now() - t0) / 1000, P = shootPose(t); phRender(c, cv.width / PHW, t, bg, P);
            if (P.n !== lastN) { lastN = P.n; cue.textContent = P.n; cue.classList.toggle('on', !!P.n); }
            raf = requestAnimationFrame(loop); }; loop();
          body.querySelectorAll('[data-bg]').forEach((b) => (b.onclick = () => { bg = b.dataset.bg; DG.audio.play('click'); body.querySelectorAll('[data-bg]').forEach((x) => x.classList.toggle('on', x === b)); }));
          body.querySelector('[data-a=x]').onclick = () => { DG.audio.play('click'); closeM(); };
          body.querySelector('[data-a=snap]').onclick = snap;
        }
        function snap() {
          cancelAnimationFrame(raf); DG.audio.play('click'); setTimeout(() => DG.audio.play('pop'), 90);
          const t = (performance.now() - t0) / 1000, P = shootPose(t); // exactly the moment on screen
          const out = document.createElement('canvas'); out.width = PHW * 3; out.height = PHH * 3; phRender(out.getContext('2d'), 3, t, bg, P);
          const fl = document.createElement('div'); fl.className = 'ph-flash'; document.body.appendChild(fl); setTimeout(() => fl.remove(), 700);
          const had = DG.hasWallPhoto();
          body.innerHTML = `<img class="ph-out" alt="Your photo" src="${out.toDataURL('image/jpeg', 0.92)}"><p class="ph-tip">Tap <b>Save to Photos</b>, then choose <b>Save Image</b>. Or press and hold the photo.</p>
            <div class="tn-btns ph-btns"><button class="btn ghost" data-a="again">🔄 Take another</button><button class="btn" data-a="hang">🖼️ ${had ? 'Swap my wall photo' : 'Hang on my wall'}</button><button class="btn primary" data-a="save">💾 Save to Photos</button></div>`;
          el.querySelector('.tn-say p').innerHTML = pick(['Magnifique! Look at that pose!', 'Gorgeous, Dumpling! A star is born!', 'Oh, I love it! Frame-worthy!']);
          body.querySelector('[data-a=again]').onclick = () => { DG.audio.play('click'); el.querySelector('.tn-say p').innerHTML = 'Again! Again! Strike a pose, Dumpling. ✨'; stage(); };
          body.querySelector('[data-a=save]').onclick = () => { DG.audio.play('click'); saveImage(out, `dumpling-photo-${Date.now()}.jpg`); };
          const hb = body.querySelector('[data-a=hang]');
          hb.onclick = () => { hangPhoto(out); DG.audio.play('coin'); hb.disabled = true; hb.textContent = '✅ On your wall!';
            el.querySelector('.tn-say p').innerHTML = 'Très chic! I framed it for you, Dumpling. It\'s on the left wall of your room. You can take it down in <b>Decorate</b>.';
            DG.ui.toast('🖼️ Your photo is hanging in your room!', 'gold'); };
        }
        stage();
      }, 'ph-modal');
    }

    /* ----- the painting game ----- */
    const PAINTS = [['#7cc4f0', 'Sky blue'], ['#3f8ed8', 'Blue'], ['#8fd14f', 'Green'], ['#3f8f3a', 'Dark green'], ['#ffb3d1', 'Light pink'], ['#ff6fa8', 'Pink'], ['#ffffff', 'White'], ['#ffd34d', 'Yellow'], ['#9a6232', 'Brown'], ['#5a3a1e', 'Dark brown'], ['#9a9aa6', 'Grey']];
    const PW = 320, PH = 240;
    function paintGame() {
      PIERRE.flip = pet.x < PIERRE.x; DG.audio.play('pop');
      faceModal(PIERRE, (c, x, y, s) => { drawBeret(c, x, y, s, 1); drawPalette(c, x, y, s, 1); }, 'I love zis tree. C\'est magnifique. But alas, I am not happy with my work today. I hear you are a good artist. Would you like to try?', (el, closeM) => {
        const body = el.querySelector('.tn-body');
        body.innerHTML = '<div class="tn-btns"><button class="btn ghost" data-a="no">No, thanks</button><button class="btn primary" data-a="yes">Yes! 🎨</button></div>';
        body.querySelector('[data-a=no]').onclick = () => { DG.audio.play('click'); closeM(); PIERRE.say = 'Ah, peut-être une autre fois!'; PIERRE.sayT = 2.4; };
        body.querySelector('[data-a=yes]').onclick = () => { DG.audio.play('click'); closeM(); setTimeout(easel, 250); };
      });
    }
    function easel() {
      let closeEasel = null;
      DG.ui.modal({ cls: 'pt-modal no-fit', dismissable: true,
        html: `<p class="pt-head">🎨 Copy Pierre's cherry tree!</p><img class="pt-ref" alt="The cherry tree" src="${ASSET('paint_ref.jpg')}">
          <canvas class="pt-cv" width="${PW * 2}" height="${PH * 2}"></canvas>
          <div class="pt-pal">${PAINTS.map(([c, n], i) => `<button class="pt-sw${i === 5 ? ' on' : ''}" data-c="${c}" style="background:${c}" aria-label="${n}"></button>`).join('')}</div>
          <div class="pt-tools"><span>Spray:</span><button class="chip-btn" data-r="7">Small</button><button class="chip-btn on" data-r="13">Medium</button><button class="chip-btn" data-r="22">Big</button><button class="chip-btn" data-a="clear">🗑️ Start over</button></div>
          <div class="tn-btns"><button class="btn ghost" data-a="x">Maybe later</button><button class="btn primary" data-a="done">✅ Submit painting</button></div>`,
        onOpen(el, closeM) {
          closeEasel = closeM;
          const cv = el.querySelector('.pt-cv'), c = cv.getContext('2d'); c.scale(2, 2);
          const paper = () => { c.fillStyle = '#fdf8ee'; c.fillRect(0, 0, PW, PH); }; paper();
          let col = PAINTS[5][0], R = 13, down = null, raf = 0;
          const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * PW, y: (e.clientY - r.top) / r.height * PH }; };
          const spray = () => { if (!down) return; c.fillStyle = col; const n = Math.round(R * 2.2);
            for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = R * Math.sqrt(-2 * Math.log(Math.random() + 1e-6)) * 0.42; if (d > R) continue;
              c.globalAlpha = 0.28 + Math.random() * 0.3; c.beginPath(); c.arc(down.x + Math.cos(a) * d, down.y + Math.sin(a) * d, 0.5 + Math.random() * (R / 9), 0, TAU); c.fill(); }
            c.globalAlpha = 1; raf = requestAnimationFrame(spray); };
          cv.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.setPointerCapture(e.pointerId); down = pos(e); el.dataset.painted = '1'; cancelAnimationFrame(raf); spray(); });
          cv.addEventListener('pointermove', (e) => { if (down) { const p2 = pos(e), steps = Math.ceil(Math.hypot(p2.x - down.x, p2.y - down.y) / (R * 0.5)); // fill in fast strokes
            for (let s2 = 1; s2 < steps; s2++) { const q = { x: down.x + (p2.x - down.x) * s2 / steps, y: down.y + (p2.y - down.y) * s2 / steps }; c.fillStyle = col; for (let i = 0; i < R; i++) { const a = Math.random() * TAU, d = R * Math.random() * 0.8; c.globalAlpha = 0.3; c.beginPath(); c.arc(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, 0.5 + Math.random() * (R / 9), 0, TAU); c.fill(); } }
            c.globalAlpha = 1; down = p2; } });
          const up = () => { down = null; cancelAnimationFrame(raf); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
          el.querySelectorAll('.pt-sw').forEach((b) => (b.onclick = () => { col = b.dataset.c; DG.audio.play('click'); el.querySelectorAll('.pt-sw').forEach((x) => x.classList.toggle('on', x === b)); }));
          el.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { R = +b.dataset.r; DG.audio.play('click'); el.querySelectorAll('[data-r]').forEach((x) => x.classList.toggle('on', x === b)); }));
          el.querySelector('[data-a=clear]').onclick = () => { DG.audio.play('click'); paper(); };
          el.querySelector('[data-a=x]').onclick = () => { DG.audio.play('click'); closeM(); };
          el.querySelector('[data-a=done]').onclick = () => { DG.audio.play('click'); judge(cv, closeM); };
        } });
    }
    /** Does it look (even a little) like a tree? Blossom or leaves up top, a brown trunk below. */
    function treeScore(cv) {
      const W2 = 80, H2 = 60, s = document.createElement('canvas'); s.width = W2; s.height = H2; const x = s.getContext('2d'); x.drawImage(cv, 0, 0, W2, H2);
      const d = x.getImageData(0, 0, W2, H2).data; let can = 0, cx = 0, cy = 0, tr = 0, tx = 0, ty = 0;
      for (let i = 0; i < W2 * H2; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], px = i % W2, py = (i / W2) | 0;
        if (Math.abs(r - 253) + Math.abs(g - 248) + Math.abs(b - 238) < 45) continue; // bare paper
        const brown = r > g && g > b && r - b > 35 && r < 200 && (r + g + b) / 3 < 150;
        const pinkish = r > 190 && r - g > 30 && b > 110; const greenish = g > r + 10 && g > b + 10; const yellow = r > 200 && g > 170 && b < 140;
        if (brown) { tr++; tx += px; ty += py; } else if (pinkish || greenish || yellow) { can++; cx += px; cy += py; } }
      const N = W2 * H2; if (can) { cx /= can; cy /= can; } if (tr) { tx /= tr; ty /= tr; }
      return { ok: can > N * 0.04 && tr > N * 0.004 && cy < ty && Math.abs(cx - tx) < W2 * 0.35, can: can / N, trunk: tr / N };
    }
    function judge(cv, closeEasel) {
      const sc = treeScore(cv);
      if (!sc.ok) {
        const hint = sc.can < 0.04 ? 'Where are ze pink blossoms?' : sc.trunk < 0.004 ? 'But where is ze trunk? A tree needs a brown trunk!' : 'Ze blossoms go <i>on top</i> of ze trunk, non?';
        faceModal(PIERRE, (c, x, y, s) => { drawBeret(c, x, y, s, 1); drawPalette(c, x, y, s, 1); }, `Hmm... it is very... how you say... <i>modern</i>. ${hint} Try again?`, (el, closeM) => {
          el.querySelector('.tn-body').innerHTML = '<div class="tn-btns"><button class="btn ghost" data-a="quit">I give up</button><button class="btn primary" data-a="more">Keep painting 🖌️</button></div>';
          el.querySelector('[data-a=more]').onclick = () => { DG.audio.play('click'); closeM(); };
          el.querySelector('[data-a=quit]').onclick = () => { DG.audio.play('click'); closeM(); closeEasel(); PIERRE.say = 'Ah well. Come back anytime!'; PIERRE.sayT = 2.4; };
        });
        return;
      }
      const art = document.createElement('canvas'); art.width = 240; art.height = 180; art.getContext('2d').drawImage(cv, 0, 0, 240, 180); const url = art.toDataURL('image/jpeg', 0.82);
      DG.audio.play('xylo'); closeEasel(); PIERRE.say = 'C\'est magnifique!'; PIERRE.sayT = 3; PIERRE.sulk = false;
      faceModal(PIERRE, (c, x, y, s) => { drawBeret(c, x, y, s, 1); drawPalette(c, x, y, s, 1); }, 'Wow, c\'est magnifique! You should frame zis.', (el, closeM) => {
        el.querySelector('.tn-body').innerHTML = `<img class="pt-done" alt="Your painting" src="${url}"><p class="hs-msg">Do you want to keep it and hang it up at home?</p>
          <div class="tn-btns"><button class="btn ghost" data-a="no">No</button><button class="btn primary" data-a="yes">Yes! 🖼️</button></div>`;
        el.querySelector('[data-a=no]').onclick = () => { DG.audio.play('click'); closeM(); PIERRE.say = 'Ah, a pity! Paint again anytime.'; PIERRE.sayT = 2.6; };
        el.querySelector('[data-a=yes]').onclick = () => { DG.audio.play('coin'); DG.state.wallArt = url; { const st = DG.state; st.inventory = st.inventory || {}; st.inventory.decor = st.inventory.decor || []; st.equipped = st.equipped || {}; st.equipped.decor = st.equipped.decor || []; if (!st.inventory.decor.includes('painting')) st.inventory.decor.push('painting'); if (!st.equipped.decor.includes('painting')) st.equipped.decor.push('painting'); } DG.save(); closeM(); DG.ui.toast('🖼️ Your painting is hanging up in your room!', 'gold'); pet.hop = 1; pet.mood = 'joy'; pet.moodT = 2; };
      });
    }

    /* ----- Ol' Granny Dumpling and her mystery cookies (the cottage, top left) ----- */
    const GRANNY = { name: 'Ol\' Granny Dumpling', type: 'bao', look: { color: 'peach', eyes: 'sleepy', cheeks: 'blush' }, accessory: null, x: 252, y: 141, size: PET_SIZE * 0.95, flip: true, say: '', sayT: 0, talk: 6 };
    const COTTAGE = { x: 146, y: 66, w: 106, h: 70 }, GRANNY_DOOR = [230, 146];
    /** Grey hair in a bun, little round glasses and a lilac shawl, on any dumpling drawn at (x, y) with size s. */
    function drawGrannyBits(c, x, y, s, dir) {
      c.save(); c.translate(x, y);
      const lw = Math.max(0.5, s * 0.02);
      c.fillStyle = '#c9c4cf'; c.strokeStyle = '#8f8a98'; c.lineWidth = lw; // hair
      c.beginPath(); c.ellipse(0, -s * 0.74, s * 0.36, s * 0.13, 0, Math.PI * 1.03, Math.PI * 1.97); c.ellipse(0, -s * 0.71, s * 0.3, s * 0.06, 0, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.arc(0, -s * 0.9, s * 0.12, 0, TAU); c.fill(); c.stroke(); // the bun
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(-s * 0.03, -s * 0.92, s * 0.06, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
      c.fillStyle = '#b9805a'; c.fillRect(-s * 0.02, -s * 1.03, s * 0.04, s * 0.06); // a hair pin
      c.strokeStyle = '#7a5530'; c.lineWidth = Math.max(0.6, s * 0.022); // glasses
      const ey = -s * 0.31, ex = s * 0.18, r = s * 0.1; // centred on her eyes
      c.fillStyle = 'rgba(220,240,255,0.25)';
      for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * ex, ey, r, 0, TAU); c.fill(); c.stroke(); }
      c.beginPath(); c.moveTo(-ex + r, ey); c.quadraticCurveTo(0, ey - r * 0.5, ex - r, ey); c.stroke();
      c.fillStyle = '#b69ad8'; c.strokeStyle = '#8a6db5'; c.lineWidth = lw; // shawl over the shoulders
      c.beginPath(); c.moveTo(-s * 0.55, -s * 0.2); c.quadraticCurveTo(0, -s * 0.04, s * 0.55, -s * 0.2); c.lineTo(s * 0.5, -s * 0.1); c.quadraticCurveTo(0, s * 0.06, -s * 0.5, -s * 0.1); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-s * 0.06, -s * 0.06); c.lineTo(-s * 0.1, s * 0.06); c.lineTo(0, s * 0.03); c.lineTo(s * 0.1, s * 0.06); c.lineTo(s * 0.06, -s * 0.06); c.fill(); c.stroke(); // the knot
      c.restore();
    }
    function drawGranny() {
      const G = GRANNY, sway = Math.sin(T * 1.1) * 0.03;
      drawDumpling(G, G.x, G.y, G.size, { stage: 2, hop: 0, flip: G.flip, rot: sway, mood: G.sayT > 0 ? 'joy' : 'happy', blink: ((T + 1.3) % 4.4) < 0.14 });
      ctx.save(); ctx.translate(G.x, G.y); ctx.rotate(sway); drawGrannyBits(ctx, 0, 0, G.size, G.flip ? -1 : 1); ctx.restore();
    }
    const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
    const MIN = 60000;
    /* w = how likely; Ginger Snap most often; only two go wrong, now and then */
    const COOKIES = [
      { id: 'honey', name: 'Honey Crumble', icon: '🍯', w: 18, good: true, mood: 'joy', act: 'crumbs', line: '{n} beams and brushes the crumbs off their cheeks.', did: 'Happiness +15', run: () => DG.addNeeds({ happiness: 15 }) },
      { id: 'ginger', name: 'Ginger Snap', icon: '💨', w: 34, good: true, mood: 'cheer', act: 'zoom', line: 'Zing! {n} feels zippy all over.', did: 'Faster walking for the rest of this visit to Dumpling Town',
        run: () => DG.fx.set('cookie', { kind: 'ginger', label: 'Ginger Snap: extra speedy in town', icon: '💨', until: null, ginger: true, townOnly: true, endMsg: '💨 The Ginger Snap zip wore off when you left town.' }) },
      { id: 'fortune', name: 'Fortune Swirl', icon: '📜', w: 16, good: true, mood: 'surprised', act: 'note', line: 'There\'s a little note baked inside!', did: '', run: () => {} },
      { id: 'lucky', name: 'Lucky Crunch', icon: '💰', w: 14, good: true, mood: 'surprised', act: 'tooth', line: '“Ow, my tooth!” {n} rubs their cheek... and finds a tiny coin pouch inside!', did: '+10 Dumpling Coins', run: () => { DG.addCoins(10); coinsChanged(); } },
      { id: 'burnt', name: 'Burnt Bottom', icon: '🔥', w: 5, mood: 'grumpy', act: 'soot', line: '{n} grimaces and coughs out a puff of soot.', did: 'Happiness −5', run: () => DG.addNeeds({ happiness: -5 }) },
      { id: 'jam', name: 'Jam Disaster', icon: '🍓', w: 5, mood: 'surprised', act: 'jam', line: 'Splat! Jam everywhere... even on {n}\'s feet.', did: 'Cleanliness −8, and jammy footprints until bath time (or 5 minutes)',
        run: () => { DG.addNeeds({ cleanliness: -8 }); DG.fx.set('cookie', { kind: 'jam', label: 'Jam Disaster: sticky feet', icon: '🍓', until: Date.now() + 5 * MIN, jam: true, endMsg: '🍓 No more jammy footprints!' }); } },
    ];
    let FORCE = null; // tests only
    function pickCookie() { if (FORCE) { const f = COOKIES.find((c2) => c2.id === FORCE); FORCE = null; if (f) return f; } const tot = COOKIES.reduce((a, c2) => a + c2.w, 0); let r = Math.random() * tot; for (const c2 of COOKIES) { r -= c2.w; if (r <= 0) return c2; } return COOKIES[0]; }
    /** The note in a Fortune Swirl: a hint for whichever town riddle is going on. */
    function fortuneHint() {
      if (hs && hs.step === 'scroll') return ['“Follow the river past the lily pads to the littlest waterfall. Look in the rocks.”',
        '“Something round and golden is bobbing in the town square fountain.”',
        '“Climb the winding stone path to the red pagoda, and peek under its seat.”'][hs.who];
      if (hs) return '“The brothers love hiding by water, in bushes, and inside barrels. Keep looking!”';
      if (bro()) return `“A ${bro().type === 'bao' ? 'bao in sunglasses' : bro().type === 'gyoza' ? 'gyoza in sunglasses' : 'shumai in sunglasses'} wants to play hide and seek. Look around town!”`;
      return pick(['“A friend you have not met yet is waiting by the pagoda. Smile for the camera!”', '“An artist by the steps needs your help.”', '“Great things come to those who nap.”']);
    }
    function grannyVisit() {
      GRANNY.flip = pet.x < GRANNY.x; DG.audio.play('pop');
      const st = DG.state, extra = (c, x, y, s2) => drawGrannyBits(c, x, y, s2, 1);
      if (st.cookieDay === todayKey()) {
        GRANNY.say = 'Tomorrow, dear!'; GRANNY.sayT = 2;
        return faceModal(GRANNY, extra, 'That\'s your cookie for today, dear. Come back tomorrow, and I\'ll have a fresh batch in the oven.', (el, closeM) => {
          el.querySelector('.tn-body').innerHTML = '<div class="tn-btns"><button class="btn primary" data-a="ok">Okay, Granny! 👋</button></div>';
          el.querySelector('[data-a=ok]').onclick = () => { DG.audio.play('click'); closeM(); };
        });
      }
      GRANNY.say = 'Hello, dear!'; GRANNY.sayT = 2;
      faceModal(GRANNY, extra, '“Cookie, dear? I tried something new with this batch. Can\'t quite remember what.”', (el, closeM) => {
        const body = el.querySelector('.tn-body');
        body.innerHTML = '<div class="tn-btns"><button class="btn ghost" data-a="no">Maybe later</button><button class="btn primary" data-a="yes">Yes, please! 🍪</button></div>';
        body.querySelector('[data-a=no]').onclick = () => { DG.audio.play('click'); closeM(); GRANNY.say = 'They\'ll keep, dear!'; GRANNY.sayT = 2.2; };
        body.querySelector('[data-a=yes]').onclick = () => {
          const ck = pickCookie(); st.cookieDay = todayKey(); ck.run(); DG.save(); // one a day, counted the moment you take it
          eatCookie(el, closeM, ck);
        };
      }, 'ck-modal');
    }
    /** First bite, then the surprise: your dumpling reacts, and a card says what changed. */
    function eatCookie(el, closeM, ck) {
      const body = el.querySelector('.tn-body'), p0 = DG.pet(), nm = DG.ui.esc(p0.name);
      body.innerHTML = `<canvas class="ck-cv" width="440" height="340" aria-hidden="true"></canvas><div class="ck-res"></div>`;
      el.querySelector('.tn-say p').innerHTML = 'Go on, take a bite!';
      const cv = body.querySelector('.ck-cv'), res = body.querySelector('.ck-res'), W2 = 220, H2 = 170, X = 110, Y = 150, SZ = 96;
      const bits = []; let shown = false, last = 0;
      DG.audio.play('munch');
      const stop = DG.ui.previewLoop(cv, (t) => {
        const R = t > 1.1, k = t - 1.1; // the bite lands at 1.1s
        let mood = R ? ck.mood : t > 0.7 ? 'munch' : 'happy', hop = 0, rot = 0, squash = 0, xo = 0;
        if (R) {
          if (ck.act === 'zoom') { hop = Math.abs(Math.sin(k * 9)) * 10; xo = Math.sin(k * 7) * 6; }
          else if (ck.act === 'heavy') { squash = Math.min(0.14, k * 0.3); rot = Math.sin(k * 2) * 0.04; }
          else if (ck.act === 'wrestle') { rot = k < 1.4 ? Math.sin(k * 22) * 0.12 : 0; mood = k < 1.4 ? 'grumpy' : 'joy'; }
          else if (ck.act === 'tummy') { rot = Math.sin(k * 5) * 0.06; }
          else if (ck.act === 'tooth') { mood = k < 1 ? 'surprised' : 'joy'; rot = k < 1 ? Math.sin(k * 25) * 0.05 : 0; }
          else if (ck.act === 'crumbs') hop = Math.max(0, Math.sin(k * 4)) * 4;
        }
        return { type: p0.type, look: p0.look, x: X + xo, y: Y, size: SZ, stage: DG.stageIndex(), accessory: p0.accessory, trait: DG.traitShown(p0), mood, hop, rot, squash, shadow: true, blink: false,
          after: (c, tt) => cookieFx(c, tt, ck, X + xo, Y - hop, SZ, bits, (dt) => dt) };
      }, W2, H2);
      const tick = setInterval(() => { if (!cv.isConnected) { clearInterval(tick); stop(); return; } }, 500);
      setTimeout(() => {
        if (!cv.isConnected) return; shown = true;
        DG.audio.play(ck.good ? 'good' : 'bad');
        const hint = ck.id === 'fortune' ? `<p class="ck-note">${fortuneHint()}</p>` : '';
        res.innerHTML = `<h3 class="ck-name ${ck.good ? 'yay' : 'oops'}">${ck.icon} ${ck.name}!</h3><p class="ck-line">${ck.line.replace(/\{n\}/g, nm)}</p>${hint}
          ${ck.did ? `<p class="ck-did ${ck.good ? 'yay' : 'oops'}">${ck.did}</p>` : ''}<div class="tn-btns"><button class="btn primary" data-a="ok">Thank you, Granny!</button></div>`;
        el.querySelector('.tn-say p').innerHTML = ck.good ? pick(['Oh good, that one turned out!', 'Ah, that\'s what I put in it!', 'My, my. A lucky batch!']) : pick(['Oh dear. Must be the new oven.', 'Hmm. I don\'t think that one was right, dear.', 'Oh my! Sorry, dear. Better luck tomorrow!']);
        res.querySelector('[data-a=ok]').onclick = () => { DG.audio.play('click'); closeM(); afterCookie(ck); };
      }, 2300);
    }
    /** The little extras around your dumpling while it eats: the cookie, crumbs, soot, a note, a pouch... */
    function cookieFx(c, t, ck, x, y, s2, bits) {
      const mouthY = y - s2 * 0.3, side = x + s2 * 0.52;
      if (t < 1.1 || ck.act === 'wrestle' && t < 2.5) { // the cookie in your dumpling's hand, a bite out of it after the first chomp
        const cx = ck.act === 'wrestle' ? x + Math.sin(t * 20) * 3 : side, cy = mouthY + (t < 0.7 ? 8 - t * 6 : 4);
        c.save(); c.translate(cx, cy);
        c.fillStyle = ck.id === 'burnt' ? '#7a5034' : ck.id === 'wafer' ? '#f3dca6' : '#d9a05b'; c.strokeStyle = '#a06a32'; c.lineWidth = 1.4;
        c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = '#6b3d1f'; for (const [a, b] of [[-5, -3], [4, -6], [2, 4], [-3, 6], [7, 2]]) { c.beginPath(); c.arc(a, b, 1.6, 0, TAU); c.fill(); }
        if (t > 0.95) { c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(-10, -6, 6, 0, TAU); c.arc(-12, 0, 5, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; }
        c.restore();
        if (ck.act === 'wrestle' && t > 2.4) { c.fillStyle = '#fff3a0'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.fillRect(x + Math.cos(a) * 18, mouthY + 4 + Math.sin(a) * 18, 2, 2); } }
      }
      if (t < 1.1) return;
      const k = t - 1.1;
      if (bits.t == null) bits.t = t; const dt = Math.min(0.05, t - bits.t); bits.t = t;
      const add = (o) => bits.length < 60 && bits.push(Object.assign({ t: 0 }, o));
      if (ck.act === 'crumbs' && Math.random() < 0.5) add({ x: x + (Math.random() < 0.5 ? -1 : 1) * s2 * 0.32, y: y - s2 * 0.32, vx: (Math.random() - 0.5) * 30, vy: -10, col: '#c98b47', r: 1.4, g: 160, life: 1 });
      if (ck.act === 'crumbs' && k < 2) { c.fillStyle = '#ffd34d'; for (let i = 0; i < 4; i++) { const a = k * 2 + i * 1.6; c.font = '12px sans-serif'; c.fillText('✨', x + Math.cos(a) * s2 * 0.75 - 6, y - s2 * 0.6 + Math.sin(a) * 12); } }
      if (ck.act === 'zoom') { c.strokeStyle = 'rgba(120,170,220,0.7)'; c.lineWidth = 2; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const yy = y - s2 * (0.15 + i * 0.18), w = 14 + ((k * 80 + i * 13) % 20); c.beginPath(); c.moveTo(x - s2 * 0.62, yy); c.lineTo(x - s2 * 0.62 - w, yy); c.stroke(); } }
      if (ck.act === 'soot' && k < 1.8 && Math.random() < 0.6) add({ x: x, y: mouthY + 4, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 20, col: 'rgba(80,74,70,0.4)', r: 4 + Math.random() * 4, g: -10, life: 1.4, grow: 1 });
      if (ck.act === 'tongue') { c.fillStyle = '#ff7f99'; c.strokeStyle = '#c4506a'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, mouthY + 9 + Math.sin(k * 8), 6, 8, 0, 0, Math.PI); c.fill(); c.stroke();
        c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) c.fillRect(x - 20 + i * 9 + Math.sin(k * 5 + i) * 2, y - s2 - 6 - (k * 18 + i * 9) % 26, 2.4, 2.4); }
      if (ck.act === 'heavy') { c.font = '700 13px Fredoka, sans-serif'; c.fillStyle = 'rgba(90,70,60,0.8)'; c.textAlign = 'center'; c.fillText('oof...', x + s2 * 0.6, y - s2 * 0.9 - Math.min(10, k * 8)); }
      if (ck.act === 'roll') { const u = Math.min(1, k / 1.6), rx = side + u * 60, ry = y - 4 - Math.abs(Math.sin(u * 9)) * 6 * (1 - u); c.fillStyle = '#c98b47'; c.beginPath(); c.arc(rx, ry, 3, 0, TAU); c.fill(); }
      if (ck.act === 'crumble' && k < 1.5 && Math.random() < 0.7) add({ x: side + (Math.random() - 0.5) * 16, y: mouthY + 4, vx: (Math.random() - 0.5) * 20, vy: 0, col: '#e9c98a', r: 1.5 + Math.random() * 1.5, g: 180, life: 1 });
      if (ck.act === 'jam') { c.fillStyle = '#d6264a'; for (const [a, b, r] of [[-0.3, -0.55, 6], [0.25, -0.3, 5], [-0.1, -0.15, 4], [0.38, -0.7, 3.5]]) { c.beginPath(); c.arc(x + a * s2, y + b * s2, r, 0, TAU); c.fill(); }
        c.beginPath(); c.ellipse(x + 0.25 * s2, y - 0.3 * s2 + 5 + Math.min(10, k * 6), 1.8, 3, 0, 0, TAU); c.fill(); // a drip
        c.fillStyle = 'rgba(214,38,74,0.85)'; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(x + sx * s2 * 0.25, y + 4, 7, 2.6, 0, 0, TAU); c.fill(); } }
      if (ck.act === 'tummy') { c.strokeStyle = 'rgba(140,110,200,0.8)'; c.lineWidth = 1.6; c.beginPath(); for (let a = 0; a < 10; a += 0.3) { const r = a * 1.1; c.lineTo(x + Math.cos(a + k * 6) * r, y - s2 * 0.18 + Math.sin(a + k * 6) * r * 0.5); } c.stroke();
        c.font = '700 12px Fredoka, sans-serif'; c.fillStyle = 'rgba(120,90,160,0.9)'; c.textAlign = 'center'; c.fillText('ooh...', x - s2 * 0.62, y - s2 * 0.85); }
      if (ck.act === 'note') { const u = Math.min(1, k / 0.8); c.save(); c.translate(x + s2 * 0.6, y - s2 * 0.75); c.rotate(-0.12); c.fillStyle = '#fffaf0'; c.strokeStyle = '#c9a26a'; c.lineWidth = 1;
        c.fillRect(-14, -10 * u, 30, 20 * u); c.strokeRect(-14, -10 * u, 30, 20 * u); if (u > 0.9) { c.strokeStyle = '#a0806a'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-9, -4 + i * 4); c.lineTo(10 - i * 3, -4 + i * 4); c.stroke(); } } c.restore(); }
      if (ck.act === 'tooth') { if (k < 1) { c.font = '700 14px Fredoka, sans-serif'; c.fillStyle = '#e05050'; c.textAlign = 'center'; c.fillText('Ow!', x - s2 * 0.6, y - s2 * 0.9); c.fillStyle = '#ffd34d'; c.fillText('✦', x + s2 * 0.4, mouthY - 6); }
        else { const u = Math.min(1, (k - 1) / 0.5); c.save(); c.translate(side + 4, y - s2 * 0.55 - u * 10); c.scale(u, u); c.fillStyle = '#b8803f'; c.strokeStyle = '#7a5022'; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(-10, -4); c.quadraticCurveTo(-13, 12, 0, 12); c.quadraticCurveTo(13, 12, 10, -4); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(0, 4, 3.5, 0, TAU); c.fill();
          c.strokeStyle = '#e0b040'; c.beginPath(); c.moveTo(-6, -5); c.lineTo(6, -5); c.stroke(); c.restore(); } }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > b.life) { bits.splice(i, 1); continue; } b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        c.globalAlpha = 1 - b.t / b.life; c.fillStyle = b.col; c.beginPath(); c.arc(b.x, b.y, b.r * (b.grow ? 1 + b.t * 1.5 : 1), 0, TAU); c.fill(); }
      c.globalAlpha = 1;
    }
    /** Back in town: a little reaction from your dumpling too. */
    function afterCookie(ck) {
      pet.mood = ck.mood; pet.moodT = 2.2; pet.hop = ck.good ? 1 : 0;
      say({ honey: 'Mmm, honey!', ginger: 'Zoom zoom!', fortune: 'A fortune!', lucky: 'Coins!', burnt: '*cough cough*', jam: 'Sticky!' }[ck.id] || 'Yum!', 2);
      GRANNY.say = ck.good ? 'Come back tomorrow, dear!' : 'Sorry, dear!'; GRANNY.sayT = 2.4;
      if (ck.id === 'jam') jamPrints.length = 0;
    }
    /* lingering cookie effects while you walk around: sticky jam footprints, and the odd tummy grumble */
    const jamPrints = []; let jamStep = 0, jamSide = 1, tummyT = 4, lastPX = null, lastPY = null;
    function updateCookieFx(dt) {
      if (GRANNY.sayT > 0) GRANNY.sayT -= dt;
      GRANNY.talk -= dt; if (GRANNY.talk <= 0) { GRANNY.talk = rand(10, 16); if (Math.hypot(pet.x - GRANNY.x, pet.y - GRANNY.y) < 200 && DG.state.cookieDay !== todayKey()) { GRANNY.say = pick(['Fresh cookies, dear!', 'Smells good, doesn\'t it?', 'Oven\'s still warm!']); GRANNY.sayT = 2.4; } }
      if (lastPX != null && DG.fx.has('jam') && !pet.sit) { jamStep += Math.hypot(pet.x - lastPX, pet.y - lastPY); if (jamStep > 7) { jamStep = 0; jamSide = -jamSide; jamPrints.push({ x: pet.x + jamSide * 2.6, y: pet.y + 1, t: 0 }); if (jamPrints.length > 80) jamPrints.shift(); } }
      lastPX = pet.x; lastPY = pet.y;
      for (let i = jamPrints.length - 1; i >= 0; i--) { jamPrints[i].t += dt; if (jamPrints[i].t > 9) jamPrints.splice(i, 1); }
      if (DG.fx.has('tummy')) { tummyT -= dt; if (tummyT <= 0) { tummyT = rand(7, 11); pet.mood = 'sad'; pet.moodT = 1.6; pet.wobble = true; say(pick(['Ooh, my tummy...', '*grumble*', 'Urp.']), 1.6); setTimeout(() => (pet.wobble = false), 1600); } }
    }
    function drawJam() {
      for (const j of jamPrints) { ctx.globalAlpha = Math.min(0.75, (9 - j.t) / 3) ; ctx.fillStyle = '#c8233f'; ctx.beginPath(); ctx.ellipse(j.x, j.y, 1.7, 0.9, 0, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    }

    /* ---------- tapping: the dumpling, a building, the fountain, or anywhere to walk; drag to look around ---------- */
    let down = null;
    // looking around: the view follows your finger smoothly and glides on a little when you let go
    let drag = null, glide = null; // drag: where the finger wants the camera; glide: the coast after letting go (world units / s)
    const clampCam = (x, y) => { const hw = W / S / 2, hh = H / S / 2; return { x: Math.max(hw, Math.min(AW - hw, x)), y: Math.max(hh, Math.min(AH - hh, y)) }; };
    cv.addEventListener('pointerdown', (e) => { DG.audio.unlock(); const c0 = clampCam(camX, camY); camX = c0.x; camY = c0.y; glide = null; down = { x: e.clientX, y: e.clientY, cx: camX, cy: camY, moved: false, hist: [] }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => {
      if (!down) return; let dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.moved && Math.hypot(dx, dy) > 8) { down.moved = true; down.x = e.clientX; down.y = e.clientY; dx = 0; dy = 0; } // start from here: no jump
      if (down.moved) {
        drag = clampCam(down.cx - dx / S, down.cy - dy / S); pan = performance.now();
        const t = performance.now(); down.hist.push({ t, x: drag.x, y: drag.y }); while (down.hist.length > 2 && t - down.hist[0].t > 90) down.hist.shift();
      }
    });
    const endDrag = () => {
      const h = down && down.hist; drag = null;
      if (h && h.length > 1) { const a = h[0], b = h[h.length - 1], ms = Math.max(16, b.t - a.t); glide = { vx: (b.x - a.x) / ms * 1000, vy: (b.y - a.y) / ms * 1000 }; if (Math.hypot(glide.vx, glide.vy) < 40) glide = null; }
    };
    cv.addEventListener('pointercancel', () => { endDrag(); down = null; });
    cv.addEventListener('pointerup', (e) => {
      if (!down) return; const was = down; if (was.moved) endDrag(); down = null; if (was.moved) return;
      const r = cv.getBoundingClientRect(), q = toWorld(e.clientX - r.left, e.clientY - r.top), u = { x: q.x - SQ.x, y: q.y - SQ.y };
      if (Math.abs(q.x - pet.x) < petSize() * 0.6 && q.y < pet.y + 5 && q.y > pet.y - petSize() * 1.3) return hs && hs.step === 'scroll' ? showScroll() : petPet();
      if (comp && Math.abs(q.x - comp.x) < comp.size * 0.6 && q.y < comp.y + 5 && q.y > comp.y - comp.size * 1.3) return petComp();
      const ss = PET_SIZE * 0.72; if (bro() && !sneak.hidden && !sneak.gone && Math.abs(q.x - sneak.x) < ss * 0.75 && q.y < sneak.y + 6 && q.y > sneak.y - ss * 1.4) return tapSneak();
      if (hitFolk(LULU, q)) return goThen(LULU.x - 26, LULU.y + 2, photoStudio);
      if (hitFolk(PIERRE, q) || (q.x > EASEL.x - 12 && q.x < EASEL.x + 12 && q.y > EASEL.y - 32 && q.y < EASEL.y + 3)) return goThen(PIERRE.x + 52, PIERRE.y + 2, paintGame);
      if (hs && hs.step === 'scroll') { const P = BROS[hs.who].pouch; if (Math.abs(q.x - P.x) < 9 && q.y > P.y - 12 && q.y < P.y + 5) return tryPouch(hs.who); }
      const inBox = (h, m) => q.x > h.x - m && q.x < h.x + h.w + m && q.y > h.y - m && q.y < h.y + h.h + m;
      if (inBox(BARREL, 2)) return tapHide('barrel', 1214, 306, 'Just an old barrel.');
      if (inBox(UNDER, 0)) return tapHide('bridge2', 1290, 445, '');
      if (inBox(HB.bridge, 3)) return tapHide('bridge', 1213, 447, 'Just a bush.');
      if (inBox(HB.fall, 0)) return tapHide('fall', 1730, 342, 'Just a bush.');
      if (inBox(HB.lbush, 0)) return tapHide('lbush', 745, 502, 'Just a bush.');
      if (inBox(HB.cott, 2)) return tapHide('cott', 196, 152, 'Pretty flowers!');
      if (hitFolk(DRAFTY, q) || hitTable(q)) return goThen(CK_TABLE.x + 22, CK_TABLE.y + 2, () => { pet.flip = true; DRAFTY.flip = false; draftyVisit(); });
      if (inBox(NB_BOX, 2)) return goNotice();
      if (hitFolk(GRANNY, q) || inBox(COTTAGE, 0)) return goThen(GRANNY_DOOR[0], GRANNY_DOOR[1], () => { pet.flip = false; grannyVisit(); });
      if (q.x > 1666 && q.x < 1712 && q.y > 298 && q.y < 342) return tapFall();
      if (q.x > 1775 && q.x < 1870 && q.y > 60 && q.y < 150 && tryPouch(2)) return;
      const nn = npcs.find((n) => Math.abs(q.x - n.x) < n.size * 0.6 && q.y < n.y + 5 && q.y > n.y - n.size * 1.3);
      if (nn) return greet(nn);
      const bn = BENCHES.find((b) => Math.abs(q.x - b.x) < 28 && q.y > b.y - 20 && q.y < b.y + (b.back ? 26 : 12));
      if (bn) return sitOn(bn);
      const F = FOUNTAIN.box; if (u.x > F[0] && u.x < F[2] && u.y > F[1] && u.y < F[3]) return tryPouch(1) || walkTo(SQ.x + 610, SQ.y + 312, () => { pet.flip = false; pet.mood = 'love'; pet.moodT = 1.5; say(pick(['What a fountain!', 'Splish splash~', 'Make a wish! ✨']), 1.8); });
      const pl = PLACES.find((P) => u.x > P.box[0] && u.x < P.box[2] && u.y > P.box[1] && u.y < P.box[3]);
      if (pl) return visit(pl);
      walkTo(q.x, q.y);
    });
    wrap.querySelector('[data-a=home]').onclick = goHome;
    wrap.querySelector('[data-a=notice]').onclick = () => noticeModal(); // straight to the noticeboard, no walking
    wrap.querySelector('[data-a=adopt]').onclick = () => { if (leaving) return; DG.audio.play('click'); visit(PLACES.find((P) => P.id === 'adoption')); }; // walk over, then the adoption chat
    wrap.querySelector('[data-a=map]').onclick = () => { if (cantLeave()) return; DG.audio.play('click'); if (DG.TownMap) DG.TownMap.open({ from: 'town', leave: close }); };

    /* ---------- drawing ---------- */
    function drawDumpling(o, x, y, size, opts) {
      if (!opts.sit) { ctx.fillStyle = 'rgba(60,40,20,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + 1, size * 0.46, size * 0.11, 0, 0, TAU); ctx.fill(); }
      DG.draw.dumpling(ctx, Object.assign({ type: o.type, look: o.look, t: T, x, y, size, shadow: false }, opts));
    }
    function drawPet() {
      const step = pet.walking ? Math.abs(Math.sin(T * 10)) * 3 : 0, hop = pet.hop > 0 ? Math.sin(pet.hop * Math.PI) * 11 : 0;
      const slow = DG.fx.has('slow'), zip = DG.fx.has('ginger');
      if (zip && pet.walking) { const dir = pet.flip ? 1 : -1, sz = petSize(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.9; ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) { const yy = pet.y - sz * (0.25 + i * 0.22), w = 5 + ((T * 30 + i * 7) % 6); ctx.beginPath(); ctx.moveTo(pet.x + dir * sz * 0.6, yy); ctx.lineTo(pet.x + dir * (sz * 0.6 + w), yy); ctx.stroke(); } }
      drawDumpling(p, pet.x, pet.y, petSize(), { coffee: DG.hasCoffee(), stage: DG.stageIndex(), accessory: p.accessory, trait: DG.traitShown(p), hop: (slow ? step * 0.4 : step) + hop, flip: pet.flip, sit: !!pet.sit,
        rot: slow && pet.walking ? Math.sin(T * 6) * 0.12 : pet.moodT > 0 && pet.wobble ? Math.sin(T * 30) * 0.06 : 0,
        mood: pet.moodT > 0 ? pet.mood : pet.sit ? 'love' : 'happy', run: pet.walking ? T * 14 : null, squash: pet.sit ? 0.04 + Math.sin(T * 2) * 0.01 : 0 });
      if (hs && hs.step === 'scroll' && !pet.sit) drawScrollIcon();
    }
    function drawNpc(n) {
      const walking = n.mode === 'walk' && n.path.length, step = walking ? Math.abs(Math.sin(T * 9 + n.ph)) * 2.6 : Math.max(0, Math.sin(T * 1.6 + n.ph)) * 1.2;
      drawDumpling(n, n.x, n.y, n.size, { accessory: n.accessory, stage: n.size > PET_SIZE * 1.2 ? 2 : n.size < PET_SIZE * 0.8 ? 0 : 1, hop: step * n.size / PET_SIZE, flip: n.flip, sit: n.mode === 'sit', mood: n.sayT > 0 ? 'joy' : n.folk && DG.TOWN_TALK.FOLK[n.folk].sleepy ? 'sleepy' : 'happy', run: walking ? T * 12 + n.ph : null, blink: ((T + n.ph) % 4) < 0.12 });
      
    }
    function bubble(text, x, by, life, who) {
      ctx.font = '600 9px Fredoka, sans-serif'; ctx.textAlign = 'center';
      const words = text.split(' '), lines = []; let cur = '';
      for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > 120 && cur) { lines.push(cur); cur = w; } else cur = t; }
      if (cur) lines.push(cur);
      const tw = Math.max(...lines.map((l) => ctx.measureText(l).width), who ? (ctx.font = '700 8px Fredoka, sans-serif', ctx.measureText(who).width) : 0) + 12;
      const lh = 11, h = lines.length * lh + 6 + (who ? 9 : 0), top = by - h + 4;
      const v = view(), bx = Math.max(v.x + tw / 2 + 4, Math.min(v.x + W / S - tw / 2 - 4, x)); // keep it on screen
      ctx.globalAlpha = Math.min(1, life * 3); ctx.fillStyle = 'rgba(255,255,255,0.96)'; DG.roundRect(ctx, bx - tw / 2, top, tw, h, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 4, top + h - 0.5); ctx.lineTo(x + 4, top + h - 0.5); ctx.lineTo(x, top + h + 4); ctx.fill();
      let y = top + 10;
      if (who) { ctx.font = '700 8px Fredoka, sans-serif'; ctx.fillStyle = '#c0663a'; ctx.fillText(who, bx, y); y += 9; }
      ctx.font = '600 9px Fredoka, sans-serif'; ctx.fillStyle = '#5a3a22'; for (const l of lines) { ctx.fillText(l, bx, y); y += lh; }
      ctx.globalAlpha = 1;
    }
    /* sunbeams slanting down across the valley, slowly breathing */
    const BEAMS = [[260, 0.9], [420, 1.3], [700, 0.7], [980, 1.1], [1250, 0.8], [1520, 1.2], [1780, 0.9]];
    function drawSunRays() {
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < BEAMS.length; i++) {
        const [bx, w] = BEAMS[i], a = 0.16 + 0.08 * Math.sin(T * 0.35 + i * 1.7), x0 = bx - 140, wid = 52 * w;
        const g = ctx.createLinearGradient(x0, -20, x0 + 260, 520); g.addColorStop(0, `rgba(255,244,200,${a.toFixed(3)})`); g.addColorStop(0.6, `rgba(255,240,190,${(a * 0.45).toFixed(3)})`); g.addColorStop(1, 'rgba(255,240,190,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, -20); ctx.lineTo(x0 + wid, -20); ctx.lineTo(x0 + wid * 2.4 + 300, 560); ctx.lineTo(x0 + 300, 560); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    // chimney smoke: soft puffs that swell, drift with the breeze and fade, from a pre-drawn soft sprite
    let PUFF = null;
    function puffSprite() {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(246,246,250,0.75)'); g.addColorStop(1, 'rgba(235,237,243,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
    }
    function drawSmoke(dt) {
      if (!PUFF) PUFF = puffSprite();
      for (const C of CHIMNEYS) { C.e = (C.e || rand(0, 1)) - dt; if (C.e <= 0) { const k = C[2], far = k < 1; C.e = far ? rand(0.42, 0.6) : rand(0.16, 0.26); // far-off chimneys puff less often, so the smoke never bunches up
        smoke.push({ x: C[0] + rand(-0.8, 0.8) * k, y: C[1], k, t: 0, life: far ? rand(3, 3.8) : rand(4, 5.5), ph: rand(0, 6), r0: rand(0.8, 1.2), wob: rand(1, 2.5) }); } }
      const wind = 1 + Math.sin(T * 0.25) * 0.35; // the breeze rises and falls
      for (let i = smoke.length - 1; i >= 0; i--) {
        const s0 = smoke[i]; s0.t += dt; const u = s0.t / s0.life; if (u >= 1) { smoke.splice(i, 1); continue; }
        const k = s0.k, far = k < 1, m = far ? 0.9 : k; // the far-off cottages' smoke still drifts plainly enough to see
        const x = s0.x + ((far ? 30 : 16) * Math.pow(u, 1.5) * wind + Math.sin(s0.t * (far ? 1.8 : 1.3) + s0.ph) * s0.wob * (far ? 2.2 : 1) * u) * m, y = s0.y - (6 * u + (far ? 64 : 52) * Math.pow(u, far ? 0.7 : 0.85)) * m;
        const r = (1.6 + 9.5 * Math.pow(u, 0.7)) * (far ? k * 1.35 : k) * s0.r0 * (1 + Math.sin(s0.t * 2 + s0.ph) * 0.08), a = far ? Math.pow(Math.min(1, u / 0.3), 2) * Math.pow(1 - u, 1.3) * 0.5 : (u < 0.1 ? u / 0.1 : Math.pow(1 - (u - 0.1) / 0.9, 1.4)) * 0.42;
        ctx.globalAlpha = a; ctx.drawImage(PUFF, x - r, y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
    }
    function drawBirds(dt) {
      birdT -= dt;
      if (birdT <= 0) { birdT = rand(6, 11); const dir = Math.random() < 0.5 ? 1 : -1, y = rand(14, 60), n = 2 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++) birds.push({ x: dir > 0 ? -20 - i * 12 : AW + 20 + i * 12, y: y + rand(-5, 5) + i * 2, dir, sp: rand(18, 26), ph: rand(0, 6), s: rand(0.45, 0.65) }); }
      ctx.strokeStyle = 'rgba(55,60,75,0.6)'; ctx.lineCap = 'round';
      for (let i = birds.length - 1; i >= 0; i--) {
        const bd = birds[i]; bd.x += bd.dir * bd.sp * dt; if (bd.x < -60 || bd.x > AW + 60) { birds.splice(i, 1); continue; }
        const f = Math.sin(T * 8 + bd.ph) * 2 * bd.s, w = 4 * bd.s; ctx.lineWidth = 0.9 * bd.s;
        ctx.beginPath(); ctx.moveTo(bd.x - w, bd.y - f); ctx.quadraticCurveTo(bd.x - w * 0.4, bd.y - 0.5, bd.x, bd.y); ctx.quadraticCurveTo(bd.x + w * 0.4, bd.y - 0.5, bd.x + w, bd.y - f); ctx.stroke();
      }
    }
    /* the river and waterfalls: light streaks drifting downstream and water tumbling down the falls, kept inside the traced water */
    let LAY = null, WET = null, MASKC = null;
    const LOWFX = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); // phones and tablets: lighter effects, 30 frames a second
    function drawWater(dt) {
      if (!(waterMask.complete && waterMask.naturalWidth)) return;
      const [x0, y0, x1, y1] = WATER_BOX, Q = LOWFX ? 1.5 : 2;
      if (!LAY) { LAY = document.createElement('canvas'); LAY.width = (x1 - x0) * Q; LAY.height = (y1 - y0) * Q;
        MASKC = document.createElement('canvas'); MASKC.width = LAY.width; MASKC.height = LAY.height; // the water's shape, scaled once (not every frame)
        MASKC.getContext('2d').drawImage(waterMask, x0, y0, x1 - x0, y1 - y0, 0, 0, LAY.width, LAY.height);
        const mc = document.createElement('canvas'); mc.width = x1 - x0; mc.height = y1 - y0; const mx = mc.getContext('2d'); mx.drawImage(waterMask, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0);
        const md = mx.getImageData(0, 0, x1 - x0, y1 - y0).data; WET = new Uint8Array((x1 - x0) * (y1 - y0)); for (let i = 0; i < WET.length; i++) WET[i] = md[i * 4 + 3] > 128 ? 1 : 0; }
      const wet = (x, y) => { const ix = Math.floor(x - x0), iy = Math.floor(y - y0); return ix >= 0 && iy >= 0 && ix < x1 - x0 && iy < y1 - y0 && WET[iy * (x1 - x0) + ix] === 1; };
      const spot = () => { for (let k = 0; k < 40; k++) { const x = rand(x0, x1), y = rand(y0, y1); if (wet(x, y) && !inFall(x, y)) return [x, y]; } return null; };
      for (let k = 0; streaks.length < 70 && k < 80; k++) { const p = spot(); if (!p) break; const [x, y] = p; streaks.push({ x, y, t: 0, life: rand(1.4, 2.8), len: rand(4, 11), sp: rand(14, 26), w: rand(0.6, 1.2), wv: rand(0, 6) }); }
      for (let k = 0; glints.length < 24 && k < 40; k++) { const p = spot(); if (!p) break; const [x, y] = p; glints.push({ x, y, t: 0, life: rand(0.6, 1.4), r: rand(0.8, 1.6) }); }
      // only the part of the river that's on screen gets drawn and trimmed
      const v = view(), vx0 = Math.max(x0, Math.floor(v.x) - 2), vy0 = Math.max(y0, Math.floor(v.y) - 2), vx1 = Math.min(x1, Math.ceil(v.x + W / S) + 2), vy1 = Math.min(y1, Math.ceil(v.y + H / S) + 2);
      const onScreen = vx1 > vx0 && vy1 > vy0;
      const sx = Math.floor((vx0 - x0) * Q), sy = Math.floor((vy0 - y0) * Q), sw = Math.min(LAY.width - sx, Math.ceil((vx1 - vx0) * Q) + 1), sh = Math.min(LAY.height - sy, Math.ceil((vy1 - vy0) * Q) + 1);
      const c = LAY.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; if (onScreen) c.clearRect(sx, sy, sw, sh);
      c.setTransform(Q, 0, 0, Q, -x0 * Q, -y0 * Q); c.lineCap = 'round';
      for (let i = streaks.length - 1; i >= 0; i--) {
        const st = streaks[i]; st.t += dt; const u = st.t / st.life; if (u >= 1 || inFall(st.x, st.y) || !wet(st.x, st.y)) { streaks.splice(i, 1); continue; }
        const dir = st.y < 400 ? [0.86, 0.5] : [0.94, 0.33]; st.x += dir[0] * st.sp * dt; st.y += dir[1] * st.sp * dt;
        c.strokeStyle = `rgba(255,255,255,${(0.75 * Math.sin(Math.PI * u)).toFixed(3)})`; c.lineWidth = st.w;
        const bow = Math.sin(st.t * 3 + st.wv) * 1.2; // ripples wriggle as they ride the current
        c.beginPath(); c.moveTo(st.x - dir[0] * st.len, st.y - dir[1] * st.len); c.quadraticCurveTo(st.x - dir[0] * st.len * 0.5 - dir[1] * bow, st.y - dir[1] * st.len * 0.5 + dir[0] * bow - 0.6, st.x, st.y); c.stroke();
      }
      for (let i = glints.length - 1; i >= 0; i--) { // sun twinkling on the water
        const gl = glints[i]; gl.t += dt; const u = gl.t / gl.life; if (u >= 1) { glints.splice(i, 1); continue; }
        gl.x += 10 * dt; gl.y += 5 * dt; const r = gl.r * Math.sin(Math.PI * u) * 2.2; c.fillStyle = `rgba(255,255,255,${(0.9 * Math.sin(Math.PI * u)).toFixed(3)})`;
        c.beginPath(); c.moveTo(gl.x - r, gl.y); c.lineTo(gl.x, gl.y - r * 0.35); c.lineTo(gl.x + r, gl.y); c.lineTo(gl.x, gl.y + r * 0.35); c.closePath(); c.fill();
      }
      if (onScreen && sw > 0 && sh > 0) {
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in';
        c.drawImage(MASKC, sx, sy, sw, sh, sx, sy, sw, sh); c.globalCompositeOperation = 'source-over';
        ctx.drawImage(LAY, sx, sy, sw, sh, x0 + sx / Q, y0 + sy / Q, sw / Q, sh / Q);
      }
      for (const F of FALLS) if (F.tr[0] + 30 > v.x && F.bl[0] - 30 < v.x + W / S && F.br[1] + 30 > v.y && F.tl[1] - 40 < v.y + H / S) drawFall(F, dt); // only when in view
    }
    const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const inFall = (x, y) => FALLS.some((F) => x > Math.min(F.tl[0], F.bl[0]) - 3 && x < Math.max(F.tr[0], F.br[0]) + 3 && y > Math.min(F.tl[1], F.tr[1]) - 4 && y < Math.max(F.bl[1], F.br[1]) + 2);
    /* a waterfall: a glassy lip, sheets of falling water (two layers sliding at different speeds), white water boiling
       where it lands, rising mist, ripples spreading across the pool, and the odd drop of spray */
    function fallSheet(seed, n, wMin, wMax, aMin, aMax) { // a vertically tiling strip of soft water streaks, 64 x 128
      const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); let s = seed;
      const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < n; i++) {
        const sx = R() * 64, len = 30 + R() * 90, y0 = R() * 128, w = wMin + R() * (wMax - wMin), a = aMin + R() * (aMax - aMin);
        for (const oy of [-128, 0, 128]) { // drawn three times so it wraps seamlessly
          const g = x.createLinearGradient(0, y0 + oy, 0, y0 + oy + len); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, `rgba(255,255,255,${a})`); g.addColorStop(0.75, `rgba(240,250,255,${a * 0.8})`); g.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = g; x.beginPath(); x.ellipse(sx, y0 + oy + len / 2, w / 2, len / 2, 0, 0, TAU); x.fill();
        }
      }
      return c;
    }
    let SHEET_A = null, SHEET_B = null;
    /* the painted waterfall itself is set flowing: two copies of it, nudged downward and cross-faded in turn (so it never
       jumps), cut to the water's own outline with soft edges; the lip and the very bottom stay put */
    const FALL_R = 4; // canvas pixels per world unit
    function fallMask(F) {
      const xs = F.poly.map((q) => q[0]), ys = F.poly.map((q) => q[1]);
      const x0 = Math.floor(Math.min(...xs)) - 1, y0 = Math.floor(Math.min(...ys)) - 1, x1 = Math.ceil(Math.max(...xs)) + 1, y1 = Math.ceil(Math.max(...ys)) + 1;
      const w = (x1 - x0) * FALL_R, h = (y1 - y0) * FALL_R, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.beginPath(); F.poly.forEach((q, i) => (i ? x.lineTo((q[0] - x0) * FALL_R, (q[1] - y0) * FALL_R) : x.moveTo((q[0] - x0) * FALL_R, (q[1] - y0) * FALL_R))); x.closePath(); x.fill();
      const d = x.getImageData(0, 0, w, h), a = new Float32Array(w * h); for (let k = 0; k < w * h; k++) a[k] = d.data[k * 4 + 3] / 255;
      const blur = (src, r) => { // a soft edge: box blur across, then down
        const t = new Float32Array(w * h), o = new Float32Array(w * h);
        for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { let sum = 0, n = 0; for (let k = -r; k <= r; k++) { const q = xx + k; if (q >= 0 && q < w) { sum += src[yy * w + q]; n++; } } t[yy * w + xx] = sum / n; }
        for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { let sum = 0, n = 0; for (let k = -r; k <= r; k++) { const q = yy + k; if (q >= 0 && q < h) { sum += t[q * w + xx]; n++; } } o[yy * w + xx] = sum / n; }
        return o;
      };
      const m = blur(blur(a, 3), 3);
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
        const k = yy * w + xx, wy = y0 + yy / FALL_R, wx = x0 + xx / FALL_R, u = (wx - F.tl[0]) / Math.max(1, F.tr[0] - F.tl[0]);
        const lipY = F.tl[1] + (F.tr[1] - F.tl[1]) * Math.max(0, Math.min(1, u)), botY = F.bl[1] + (F.br[1] - F.bl[1]) * Math.max(0, Math.min(1, u));
        const v = (wy - lipY) / Math.max(1, botY - lipY), fade = Math.max(0, Math.min(1, (v - 0.04) / 0.16)) * Math.max(0, Math.min(1, (1.02 - v) / 0.14));
        const al = Math.max(0, (m[k] - 0.15) / 0.85) * fade; d.data[k * 4] = d.data[k * 4 + 1] = d.data[k * 4 + 2] = 255; d.data[k * 4 + 3] = Math.round(al * 255);
      }
      x.clearRect(0, 0, w, h); x.putImageData(d, 0, 0);
      const work = document.createElement('canvas'); work.width = w; work.height = h;
      // the painting under the fall (the valley picture with the square's picture over it), with room above to slide down from
      const PADY = 8, src = document.createElement('canvas'); src.width = w; src.height = h + PADY * FALL_R; const sx = src.getContext('2d');
      const wide = img('town_wide.webp'), sqi = img('town_square.webp');
      sx.save(); sx.scale(FALL_R, FALL_R); sx.translate(-x0, -(y0 - PADY));
      sx.drawImage(wide, 0, 0, AW, AH); if (sqi) sx.drawImage(sqi, SQ.x, SQ.y, SQ.w, SQ.h); sx.restore();
      return { x0, y0, w, h, PADY, mask: c, work, wx: work.getContext('2d'), src };
    }
    function drawFall(F, dt) {
      if (!img('town_wide.webp') || !img('town_square.webp')) return;
      if (!SHEET_A) SHEET_A = fallSheet(7, 40, 1, 2.6, 0.2, 0.45);
      if (!F.foam) { F.foam = []; F.spray = []; F.mist = []; F.rings = []; }
      if (!F.M) F.M = fallMask(F);
      const M = F.M, x = M.wx, h = Math.max(F.bl[1], F.br[1]) - F.tl[1], big = Math.min(1.4, Math.hypot(F.tr[0] - F.tl[0], F.tr[1] - F.tl[1]) / 25);
      // The painted waterfall stays still; soft white streaks run down over it at two speeds.
      // (It used to slide two copies of the painting and cross-fade them about 5 times a second, which shimmered and pulsed.)
      if (!SHEET_B) SHEET_B = fallSheet(23, 22, 3, 6, 0.12, 0.28);
      x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, M.w, M.h);
      x.save(); x.scale(FALL_R, FALL_R); x.translate(F.tl[0] - M.x0, F.tl[1] - M.y0); x.transform((F.tr[0] - F.tl[0]) / 64, (F.tr[1] - F.tl[1]) / 64, 0, 1, 0, 0);
      const tileH = 128 * (h / 70);
      [[SHEET_B, 0.7, 0.75], [SHEET_A, 1.1, 0.7]].forEach(([sh, spd, al]) => {
        const off = (T * F.sp * spd) % tileH; x.globalAlpha = al;
        for (let yy = off - tileH; yy < h + 4; yy += tileH) for (let xx = -64; xx < 128; xx += 64) x.drawImage(sh, xx, yy, 64, tileH);
      });
      x.restore(); x.globalAlpha = 1;
      x.globalCompositeOperation = 'destination-in'; x.drawImage(M.mask, 0, 0); x.globalCompositeOperation = 'source-over';
      ctx.drawImage(M.work, M.x0, M.y0, M.w / FALL_R, M.h / FALL_R);
      // white water boiling where it lands
      const fw = Math.hypot(F.br[0] - F.bl[0], F.br[1] - F.bl[1]), P = PUFF || (PUFF = puffSprite());
      if (Math.random() < dt * fw * 1.6) { const k = Math.random(), q = lerp(F.bl, F.br, k); F.foam.push({ x: q[0] + rand(-2, 2), y: q[1] + rand(-1, 3), vx: rand(-5, 5), t: 0, life: rand(0.6, 1.3), r: rand(2, 4.2) * big + 1 }); }
      if (Math.random() < dt * fw * 0.3) { const q = lerp(F.bl, F.br, rand(0.1, 0.9)); F.mist.push({ x: q[0], y: q[1] + 1, vx: rand(-4, 6), t: 0, life: rand(1.6, 2.6), r: rand(4, 7) * big }); }
      if (Math.random() < dt * fw * 0.5) { const q = lerp(F.bl, F.br, rand(0.05, 0.95)); F.spray.push({ x: q[0], y: q[1] - 1, vx: rand(-16, 16), vy: rand(-30, -12), t: 0, life: rand(0.4, 0.8) }); }
      if (Math.random() < dt * 1.3 * big) { const q = lerp(F.bl, F.br, rand(0.2, 0.8)); F.rings.push({ x: q[0] + rand(-3, 3), y: q[1] + 3 + rand(0, 3), t: 0, life: rand(1.2, 1.8), r: rand(6, 11) * big }); }
      ctx.lineWidth = 0.7; // ripples spreading out over the pool
      for (let i = F.rings.length - 1; i >= 0; i--) { const g = F.rings[i]; g.t += dt; const u = g.t / g.life; if (u >= 1) { F.rings.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(255,255,255,${(0.5 * (1 - u)).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(g.x, g.y + u * 4, 2 + g.r * u, (2 + g.r * u) * 0.35, 0, 0, TAU); ctx.stroke(); }
      const blob = Math.sin(T * 5) * 0.5 + Math.sin(T * 8.3) * 0.3, mid = lerp(F.bl, F.br, 0.5); // a steady churning mound of white water
      ctx.globalAlpha = 0.35; ctx.drawImage(P, mid[0] - fw * 0.6, mid[1] - 3 * big - blob, fw * 1.2, (6 + blob) * big); ctx.globalAlpha = 1;
      for (let i = F.foam.length - 1; i >= 0; i--) {
        const f = F.foam[i]; f.t += dt; const u = f.t / f.life; if (u >= 1) { F.foam.splice(i, 1); continue; }
        const r = f.r * (0.55 + u * 0.8); ctx.globalAlpha = Math.sin(Math.PI * u) * 0.6; ctx.drawImage(P, f.x + f.vx * f.t - r, f.y - r * 0.8 - u * 2, r * 2, r * 1.6);
      }
      for (let i = F.mist.length - 1; i >= 0; i--) { // soft mist drifting up the rocks
        const m = F.mist[i]; m.t += dt; const u = m.t / m.life; if (u >= 1) { F.mist.splice(i, 1); continue; }
        const r = m.r * (0.7 + u * 1.2); ctx.globalAlpha = Math.sin(Math.PI * u) * 0.24; ctx.drawImage(P, m.x + m.vx * m.t - r, m.y - u * 7 * big - r * 0.6, r * 2, r * 1.2);
      }
      ctx.fillStyle = '#fff';
      for (let i = F.spray.length - 1; i >= 0; i--) {
        const d = F.spray[i]; d.t += dt; if (d.t >= d.life) { F.spray.splice(i, 1); continue; }
        d.vy += 70 * dt; d.x += d.vx * dt; d.y += d.vy * dt; ctx.globalAlpha = 0.85 * (1 - d.t / d.life); ctx.beginPath(); ctx.arc(d.x, d.y, 0.6, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    /* the fountain is drawn in narrow upright strips, each as deep as the rim's front edge in that column,
       so a dumpling walking round the side is hidden only by the bit of the fountain truly in front of it */
    let STRIPS = null;
    // a fountain bench's backrest, cut from the square picture and laid over anyone sitting behind it
    function drawBenchBack(im, bk) {
      const k = im.naturalWidth / SQ.w; ctx.save(); ctx.beginPath();
      bk.poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
      const xs = bk.poly.map((p) => p[0]), ys = bk.poly.map((p) => p[1]), x0 = Math.min(...xs) - 1, y0 = Math.min(...ys) - 1, w = Math.max(...xs) - x0 + 2, h = Math.max(...ys) - y0 + 2;
      ctx.drawImage(im, (x0 - SQ.x) * k, (y0 - SQ.y) * k, w * k, h * k, x0, y0, w, h); ctx.restore();
    }
    function fountainStrips(im) {
      if (!STRIPS) {
        const B = FOUNTAIN.box, bw = B[2] - B[0], bh = B[3] - B[1], c = document.createElement('canvas'); c.width = bw; c.height = bh;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0, bw, bh); const d = x.getImageData(0, 0, bw, bh).data; STRIPS = [];
        for (let sx = 0; sx < bw; sx += 3) {
          let low = -1; for (let yy = bh - 1; yy >= 0 && low < 0; yy--) for (let k = sx; k < Math.min(bw, sx + 3); k++) if (d[(yy * bw + k) * 4 + 3] > 100) { low = yy; break; }
          let top = -1; for (let yy = 0; yy < bh && top < 0; yy++) for (let k = sx; k < Math.min(bw, sx + 3); k++) if (d[(yy * bw + k) * 4 + 3] > 100) { top = yy; break; }
          if (low >= 0) STRIPS.push({ sx, base: low, top });
        }
      }
      const B = FOUNTAIN.box, k = im.naturalWidth / (B[2] - B[0]), kh = im.naturalHeight / (B[3] - B[1]);
      return STRIPS.map((st) => ({ y: SQ.y + B[1] + st.base, draw: () => ctx.drawImage(im, st.sx * k, 0, 3 * k, im.naturalHeight, SQ.x + B[0] + st.sx, SQ.y + B[1], 3, B[3] - B[1]) }));
    }
    /* the pennant on Building Supplies: the painted one is covered over and a copy flutters in the breeze */
    // Built in a small hidden picture, one whole pixel column at a time, then drawn in one go.
    // (Drawing dozens of hair-thin slices straight onto the town looked fine in Chrome but shimmered wildly on iPad Safari.)
    let flagCv = null;
    function drawFlag() {
      const cl = img('town_flag.png'), bg = img('town_flag_bg.png'); if (!cl || !bg || !cl.naturalWidth) return;
      ctx.drawImage(bg, FLAG.x, FLAG.y, FLAG.w, FLAG.h);
      const W = cl.naturalWidth, H = cl.naturalHeight, PAD = Math.ceil(H * 0.12);
      if (!flagCv) { flagCv = document.createElement('canvas'); flagCv.width = W; flagCv.height = H + PAD * 2; }
      const f = flagCv.getContext('2d'), k = W / FLAG.w, x0 = Math.round((FLAG.pole - FLAG.x) * k);
      f.clearRect(0, 0, W, flagCv.height);
      f.drawImage(cl, 0, 0, x0, H, 0, PAD, x0, H); // the bit on the pole stays still
      for (let x = x0; x < W; x++) {
        const u = (x - x0) / (W - x0), wave = Math.sin(T * 6 - u * 7) * u, sc = 1 - u * 0.12 + wave * 0.06;
        const dy = (wave * 2.4) * k + (1 - sc) * H * 0.3;
        f.drawImage(cl, x, 0, 1, H, x, PAD + dy, 1, H * sc);
      }
      const ph = PAD / k;
      ctx.drawImage(flagCv, FLAG.x, FLAG.y - ph, FLAG.w, FLAG.h + ph * 2);
    }
    /* the fountain: arcs of water pouring from spouts round the statue's base into the basin, with foam, ripples and mist where they land */
    const BASE = { x: 607, y: 239, rx: 31, ry: 9 }, JETS = [], MIST = [], SPLASH = [], FOAM = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8, c = Math.cos(a), s = Math.sin(a);
      JETS.push({ a, front: s >= -0.05, sx: BASE.x + c * BASE.rx, sy: BASE.y + s * BASE.ry, ex: 605 + c * 60, ey: 257 + s * 20, h: 10, ph: Math.random() * 30, v: 0.95 + Math.random() * 0.15,
        strands: [0, -0.9, 0.9].map((o) => ({ o, w: o ? 0.55 : 0.9, a: o ? 0.5 : 0.75, dash: [2 + Math.random() * 2, 2 + Math.random() * 2.5] })) });
    }
    const jetPt = (J, u, wob) => { const x0 = SQ.x + J.sx, y0 = SQ.y + J.sy, x1 = SQ.x + J.ex, y1 = SQ.y + J.ey;
      return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u * u - J.h * u * (1 - u) * 2.2 + (wob || 0)]; }; // shoots out level, then falls away
    function updateSpout(dt) {
      if (!PUFF) PUFF = puffSprite();
      for (const J of JETS) {
        J.m = (J.m || Math.random() * 0.2) - dt;
        if (J.m <= 0) { J.m = rand(0.09, 0.16); MIST.push({ x: J.ex + rand(-3, 3), y: J.ey + rand(-1, 1), front: J.front, t: 0, life: rand(1.3, 2.2), r: rand(4, 7), vx: rand(-2.5, 2.5) }); }
        if (Math.random() < dt * 14) FOAM.push({ x: J.ex + rand(-2.5, 2.5), y: J.ey + rand(-1, 1), front: J.front, t: 0, life: rand(0.35, 0.7), r: rand(1.4, 2.6) });
        if (Math.random() < dt * 10) SPLASH.push({ x: J.ex, y: J.ey, front: J.front, vx: Math.cos(J.a) * rand(4, 12) + rand(-4, 4), vy: rand(-18, -8), t: 0, life: rand(0.25, 0.5), gy: J.ey });
        J.r = (J.r || Math.random()) - dt; if (J.r <= 0) { J.r = rand(0.5, 0.9); ripples.push({ x: SQ.x + J.ex, y: SQ.y + J.ey + 1, t: 0, s: rand(0.8, 1.2) }); }
      }
      for (const L of [MIST, FOAM]) for (let i = L.length - 1; i >= 0; i--) { L[i].t += dt; if (L[i].t >= L[i].life) L.splice(i, 1); }
      for (let i = SPLASH.length - 1; i >= 0; i--) { const d = SPLASH[i]; d.t += dt; d.vy += 80 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.t >= d.life || d.y > d.gy + 1.5) SPLASH.splice(i, 1); }
    }
    function drawSpout(front) {
      ctx.save(); ctx.lineCap = 'round';
      const N = 14;
      for (const J of JETS) {
        if (J.front !== !!front) continue;
        const wob = (u) => Math.sin(T * 7 + J.ph + u * 6) * 0.25 * u;
        // the body of the stream: a soft blue ribbon that thins and fades as it falls
        for (let k = 0; k < N; k++) {
          const u0 = k / N, u1 = (k + 1) / N, p0 = jetPt(J, u0, wob(u0)), p1 = jetPt(J, u1, wob(u1));
          ctx.strokeStyle = `rgba(190,232,252,${(0.62 - u0 * 0.22).toFixed(3)})`; ctx.lineWidth = 3.2 - u0 * 1.1;
          ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
        }
        // bright strands racing along it
        for (const S of J.strands) {
          ctx.setLineDash(S.dash); ctx.lineDashOffset = -(T * 34 * J.v + J.ph * (1 + S.o));
          ctx.strokeStyle = `rgba(255,255,255,${S.a})`; ctx.lineWidth = S.w; ctx.beginPath();
          for (let k = 0; k <= N; k++) { const u = k / N, p = jetPt(J, u, wob(u) + S.o * 0.45 * u); if (k) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
          ctx.stroke();
        }
        ctx.setLineDash([]);
        // the spout itself: a little stone mouth with the water welling out
        const sx = SQ.x + J.sx, sy = SQ.y + J.sy;
        ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(92,80,66,0.85)'; ctx.beginPath(); ctx.ellipse(sx, sy, 1.7, 1.2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(230,248,255,0.9)'; ctx.beginPath(); ctx.ellipse(sx, sy, 1, 0.75, 0, 0, TAU); ctx.fill();
      }
      for (const f of FOAM) { if (f.front !== !!front) continue; const u = f.t / f.life, r = f.r * (0.7 + u * 0.8);
        ctx.globalAlpha = Math.sin(Math.PI * u) * 0.9; ctx.drawImage(PUFF, SQ.x + f.x - r, SQ.y + f.y - r * 0.55, r * 2, r * 1.1); }
      ctx.fillStyle = '#fff';
      for (const d of SPLASH) { if (d.front !== !!front) continue; ctx.globalAlpha = 0.9 * (1 - d.t / d.life); ctx.beginPath(); ctx.arc(SQ.x + d.x, SQ.y + d.y, 0.55, 0, TAU); ctx.fill(); }
      for (const m of MIST) { if (m.front !== !!front) continue; const u = m.t / m.life, r = m.r * (0.6 + u * 1.4);
        ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, u * 1.25)) * 0.42; ctx.drawImage(PUFF, SQ.x + m.x + m.vx * m.t - r, SQ.y + m.y - u * 10 - r * 0.75, r * 2, r * 1.5); }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function behindFountain(x, y, size) {
      if (!STRIPS) return false; const B = FOUNTAIN.box, lx = x - SQ.x - B[0];
      return STRIPS.some((st) => st.sx + 3 > lx - size * 0.45 && st.sx < lx + size * 0.45 && SQ.y + B[1] + st.base > y && SQ.y + B[1] + st.top < y - 3);
    }
    let lastDraw = 0, camMove = 0, camPX = 0;
    function frame(now) {
      if (!open_) return;
      if (DG.slowFrames && now - lastDraw < 30 && !drag && !glide && camMove < 25) { raf = requestAnimationFrame(frame); return; } // 30 fps on phones: half the work, a much cooler phone
      lastDraw = now;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
      if (pet.walking) {
        let left = 85 * dt * (DG.fx.has('ginger') ? 1.6 : DG.fx.has('slow') ? 0.6 : 1);
        while (left > 0 && pet.walking) {
          const dx = pet.tx - pet.x, dy = pet.ty - pet.y, d = Math.hypot(dx, dy);
          if (d > 2) pet.flip = dx < -0.5 * Math.abs(dy) ? true : dx > 0.5 * Math.abs(dy) ? false : pet.flip;
          if (d <= left) {
            pet.x = pet.tx; pet.y = pet.ty; left -= d; pet.path.shift();
            if (pet.path.length) { pet.tx = pet.path[0].x; pet.ty = pet.path[0].y; } else { pet.walking = false; const cb = pet.onArrive; pet.onArrive = null; if (cb) cb(); }
          } else { pet.x += (dx / d) * left; pet.y += (dy / d) * left; left = 0; }
        }
      }
      updateNpcs(dt); updateComp(dt); updateSneak(dt); updateFolk2(dt); updateCookieFx(dt);
      if (pet.moodT > 0) pet.moodT -= dt; if (pet.sayT > 0) pet.sayT -= dt; if (pet.hop > 0) pet.hop = Math.max(0, pet.hop - dt * 2.5);
      if (drag) { const k = 1 - Math.exp(-dt * 22); camX += (drag.x - camX) * k; camY += (drag.y - camY) * k; } // follows the finger, minus the jitter
      else if (glide) {
        camX += glide.vx * dt; camY += glide.vy * dt; const c0 = clampCam(camX, camY); if (c0.x !== camX) glide.vx = 0; if (c0.y !== camY) glide.vy = 0; camX = c0.x; camY = c0.y;
        const f = Math.exp(-dt * 4.5); glide.vx *= f; glide.vy *= f; pan = performance.now(); if (Math.hypot(glide.vx, glide.vy) < 8) glide = null;
      } else if (!pan || now - pan > 2500 || pet.walking) {
        const c0 = clampCam(pet.x, pet.y - 60), k = 1 - Math.exp(-dt * 2.6); camX += (c0.x - camX) * k; camY += (c0.y - camY) * k;
      }
      camMove = Math.abs(camX - camPX) / Math.max(dt, 0.001); camPX = camX;

      ctx.fillStyle = '#6bb347'; ctx.fillRect(0, 0, W, H);
      const v = view();
      ctx.save(); ctx.scale(S, S); ctx.translate(-v.x, -v.y); ctx.imageSmoothingQuality = 'medium';
      const wide = img('town_wide.webp'), square = img('town_square.webp'), fnt = img('town_fountain.webp');
      if (wide) ctx.drawImage(wide, 0, 0, AW, AH);
      if (square) ctx.drawImage(square, SQ.x, SQ.y, SQ.w, SQ.h);
      // the fountain's water ripples and sparkles
      const Wt = FOUNTAIN.water, wx = SQ.x + Wt.x, wy = SQ.y + Wt.y;
      rippleT -= dt; if (rippleT <= 0) { rippleT = rand(0.1, 0.22); ripples.push({ x: wx + rand(-Wt.rx * 0.85, Wt.rx * 0.85), y: wy + rand(-Wt.ry * 0.6, Wt.ry * 0.75), t: 0, s: rand(0.6, 1.1) }); }
      ringT -= dt; if (ringT <= 0) { ringT = 0.85; ripples.push({ x: wx, y: wy + 9, t: 0, ring: true }); }
      ctx.save(); ctx.beginPath(); ctx.ellipse(wx, wy, Wt.rx, Wt.ry, 0, 0, TAU); ctx.clip(); ctx.lineWidth = 0.8;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i]; rp.t += dt; const L = rp.ring ? 3.2 : 1.5; if (rp.t > L) { ripples.splice(i, 1); continue; }
        const u = rp.t / L, rr = rp.ring ? 26 + u * 50 : (1.5 + u * 8) * rp.s;
        ctx.strokeStyle = `rgba(255,255,255,${((rp.ring ? 0.45 : 0.65) * (1 - u) * Math.min(1, u * 8)).toFixed(3)})`;
        ctx.beginPath(); ctx.ellipse(rp.x, rp.y, rr, rr * (rp.ring ? 0.36 : 0.38), 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
      drawWater(dt); drawFlag(); drawSmoke(dt); drawBirds(dt);
      // everyone, nearest the bottom drawn last; the fountain stands among them
      const list = npcs.map((n) => ({ y: n.y, x: n.x, draw: () => drawNpc(n) }));
      list.push({ y: pet.y + (pet.sit ? 0.5 : 0), draw: drawPet });
      if (comp) list.push({ y: comp.y, draw: drawComp });
      if (!sneak.hidden && !sneak.gone) list.push({ y: sneak.y, draw: drawSneak });
      for (const k in HB) list.push({ y: HB[k].y + HB[k].h - 2, x: HB[k].x + HB[k].w / 2, draw: () => drawHide(HB[k]) });
      if (hs && hs.step === 'scroll') list.push({ y: BROS[hs.who].pouch.float ? SQ.y + FOUNTAIN.box[3] + 1 : BROS[hs.who].pouch.y, draw: drawPouch });
      list.push({ y: LULU.y, x: LULU.x, draw: drawLulu }, { y: PIERRE.y, x: PIERRE.x, draw: drawPierre }, { y: EASEL.y, x: EASEL.x, draw: drawEasel }, { y: GRANNY.y, x: GRANNY.x, draw: drawGranny }, { y: DRAFTY.y, x: DRAFTY.x, draw: drawDrafty }, { y: CK_TABLE.y, x: CK_TABLE.x, draw: drawCkTable }, { y: NB.y, x: NB.x, draw: drawNoticeboard });
      if (jamPrints.length) list.push({ y: -1, draw: drawJam });
      list.push({ y: 9999, draw: drawLeaves });
      updateSpout(dt);
      const vw = view(), vR = vw.x + W / S, vB = vw.y + H / S, FB = FOUNTAIN.box;
      const fountainSeen = SQ.x + FB[2] > vw.x - 20 && SQ.x + FB[0] < vR + 20 && SQ.y + FB[3] > vw.y - 60 && SQ.y + FB[1] - 60 < vB;
      LAMPS.forEach((L, i) => list.push({ y: L[4], x: L[0] + L[2] / 2, draw: () => { const im = img(`lamp${i}.webp`); if (im) ctx.drawImage(im, L[0], L[1], L[2], L[3]); } }));
      if (square) BENCHES.forEach((b) => { if (b.back) list.push({ y: b.back.y, x: b.x, draw: () => drawBenchBack(square, b.back) }); });
      if (fountainSeen) { if (fnt) fountainStrips(fnt).forEach((st) => list.push(st)); list.push({ y: SQ.y + 200, draw: () => drawSpout(0) }, { y: SQ.y + FOUNTAIN.box[3], draw: () => drawSpout(1) }); }
      // anything well off screen is skipped (it would only be drawn where nobody can see it)
      list.sort((a1, b1) => a1.y - b1.y).forEach((it) => { if (it.x != null && (it.x < vw.x - 70 || it.x > vR + 70 || it.y < vw.y - 20 || it.y > vB + 110)) return; it.draw(); });
      // anyone tucked behind the fountain still shows faintly through it, so you never lose your dumpling
      ctx.globalAlpha = 0.45; if (behindFountain(pet.x, pet.y, petSize())) drawPet(); if (comp && behindFountain(comp.x, comp.y, comp.size)) drawComp(); ctx.globalAlpha = 1;
      // hearts and speech
      for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i]; h.t += dt; if (h.t > 1.2) { hearts.splice(i, 1); continue; } h.x += h.vx * dt; h.y += h.vy * dt; ctx.globalAlpha = Math.min(1, (1.2 - h.t) * 2); ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💗', h.x, h.y); ctx.globalAlpha = 1; }
      if (pet.sayT > 0) bubble(pet.say, pet.x, pet.y - petSize() * 1.45, pet.sayT);
      if (comp && comp.sayT > 0) bubble(comp.say, comp.x, comp.y - comp.size * 1.45, comp.sayT, comp.name);
      for (const n of npcs) if (n.sayT > 0) bubble(n.say, n.x, n.y - n.size * 1.4, n.sayT, n.name);
      for (const N of [LULU, PIERRE, GRANNY, DRAFTY]) if (N.sayT > 0) bubble(N.say, N.x, N.y - N.size * 1.45, N.sayT, N.name);
      if (sneak.sayT > 0 && bro() && !sneak.gone) { const hid = sneak.hidden && hs && hs.step !== 'scroll' ? BROS[hs.who].spots[hs.step - 1].hide : null;
        if (!sneak.hidden) bubble(sneak.say, sneak.x, sneak.y - PET_SIZE * 0.72 * 1.5, sneak.sayT, bro().name);
        else if (hid === 'barrel') bubble(sneak.say, BARREL.x + BARREL.w / 2, BARREL.y - 2, sneak.sayT);
        else if (hid === 'bridge2') bubble(sneak.say, UNDER.x + UNDER.w / 2, UNDER.y + 16, sneak.sayT); }
      drawSunRays();
      ctx.restore();
      raf = requestAnimationFrame(frame);
    }
    loadWalk(() => { const s = nearestFree(pet.x, pet.y); if (s) { pet.x = s.x; pet.y = s.y; } makeNpcs(); makeComp(); placeSneak(); say(hs ? (hs.step === 'scroll' ? `I still need to solve ${BROS[hs.who].name}'s riddle!` : `Where is that ${BROS[hs.who].name}?`) : 'Dumpling Town! ✨', 2); });
    DG.Town._test = { cookie: { force: (id) => (FORCE = id), grannyVisit, COOKIES, GRANNY, eatCookie, fortuneHint, jamPrints }, studio: { photoStudio, paintGame, easel, treeScore, LULU, PIERRE }, hsT: { sneak, meetSneak, tapSneak, tapHide, tapFall, tryPouch, showScroll, claimPouch, sneeze: () => sneeze, get: () => hs }, walkTo, pet, toWorld, sitOn, BENCHES, checkers: () => checkersGame._test, DRAFTY, npcs: () => npcs, comp: () => comp, offerAdoption, visit, PLACES };
    raf = requestAnimationFrame(frame);

    function close() {
      if (hs) { hs = null; DG.policeReturn(900); } // left town while a brother still had your coins
      DG._townFriend = null; // home now: your new friend lives in the house
      DG.fx.leaveTown(); // the Ginger Snap's zip only lasts for this visit
      open_ = false; cancelAnimationFrame(raf); window.removeEventListener('resize', resize);
      wrap.classList.add('out'); setTimeout(() => wrap.remove(), 220);
      DG.audio.homeTrack(); if (DG.Home && DG.Home.renderHud) DG.Home.renderHud();
    }
  }
  DG.Town = { open };

  /** You left town (or the game) while one of the hide-and-seek brothers still had your coins: the Dumpling Police
      find them and bring them back. The game is called off, so that brother starts again from his invite next time
      (brothers you've already caught stay caught). */
  DG.policeReturn = (delay) => {
    const h = DG.state && DG.state.hideSeek; if (!h) return false;
    const back = h.taken || 0, who = (['Sneaky', 'Stealthy', 'Shifty'])[h.who] || 'A hide-and-seeker';
    DG.state.hideSeek = null; if (back) DG.addCoins(back); DG.save();
    setTimeout(() => {
      DG.audio.play('coin');
      DG.ui.modal({ title: '🚓 Dumpling Police Department', html: `<p>Good news! Our officers found your lost coins.</p>
          <p style="font-size:1.15em;margin:10px 0"><b><i class="dcoin"></i> ${back} Dumpling Coins</b> have been returned to you.</p>
          <p style="opacity:.8">${who} has been given a stern talking-to… but you might spot him back in town.</p>
          <div style="display:flex;justify-content:center;margin-top:12px"><button class="btn primary pd-ok">Thank you, officers!</button></div>`,
        onOpen(el, close) { el.querySelector('.pd-ok').onclick = () => close(); } });
      if (DG.Home && DG.Home.renderHud) DG.Home.renderHud();
    }, delay || 0);
    return true;
  };
})(window.DG);
