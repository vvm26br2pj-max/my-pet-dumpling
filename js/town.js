/* My Pet Dumpling — Dumpling Town: the village square, set inside the wider valley (the valley around it is scenery only).
   World units: the valley picture is 2000 × 667; the square (the part you can walk around) sits at x 400–1620, y 131–538.
   The town is seen from further back than the yard, so the dumpling is drawn smaller. */
(function (DG) {
  const TAU = Math.PI * 2;
  const AW = 2000, AH = 667, SQ = { x: 400, y: 131, w: 1220, h: 407 };
  const ASSET = (f) => (window.DG_ASSETS && window.DG_ASSETS[`img/town/${f}`]) || `img/town/${f}?v=5`;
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
  const BENCHES = [{ x: 795, y: 300 }, { x: 885, y: 441 }, { x: 1123, y: 446 }]; // world units: where you sit
  const CHIMNEYS = [[575, 145, 1], [899, 146, 1], [1111, 146, 1], [1443, 145, 1], [462, 265, 1], [198, 79, 0.5], [445, 64, 0.45], [575, 53, 0.45]]; // chimney mouths
  // each waterfall traced from the painting: its lip (top left/right) and where it lands (bottom left/right)
  const FALLS = [{ tl: [1546, 162], tr: [1573, 156], bl: [1533, 202], br: [1567, 206], sp: 62 }, { tl: [1676, 315], tr: [1699, 313], bl: [1680, 333], br: [1706, 336], sp: 40 }];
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
    const ix = Math.round(x - SQ.x), iy = Math.round(y - SQ.y);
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
    GW = Math.ceil(SQ.w / GS); GH = Math.ceil(SQ.h / GS); grid = new Uint8Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) grid[y * GW + x] = free(SQ.x + x * GS + GS / 2, SQ.y + y * GS + GS / 2) ? 1 : 0;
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
    const cell = (p) => cl(Math.floor((p.y - SQ.y) / GS), GH) * GW + cl(Math.floor((p.x - SQ.x) / GS), GW);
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
    const cells = []; for (let i = G; i !== -1; i = came[i]) cells.push({ x: SQ.x + (i % GW) * GS + GS / 2, y: SQ.y + ((i / GW) | 0) * GS + GS / 2 });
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
      <div class="yd-top"><span class="yd-coins">🪙 <b>${DG.state.coins}</b></span></div>
      <div class="yd-dock"><button class="yd-ic" data-a="home" aria-label="Go home"><img src="${(window.DG_ASSETS && window.DG_ASSETS['img/ic_house.webp']) || 'img/ic_house.webp?v=1'}" alt=""><em class="yd-lbl">Home</em></button><button class="yd-ic yd-ic-map" data-a="map" aria-label="Open the map"><img src="${(window.DG_ASSETS && window.DG_ASSETS['img/icon_map.webp']) || 'img/icon_map.webp?v=1'}" alt=""><em class="yd-lbl">Map</em></button></div>`;
    document.body.appendChild(wrap);
    const cv = wrap.querySelector('.yd-cv'), ctx = cv.getContext('2d');
    DG.audio.setTrack('walk');

    let W = 0, H = 0, S = 1;
    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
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
      const route = findPath({ x: pet.x, y: pet.y }, t); if (!route) return;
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
    function visit(pl) { walkTo(pl.door.x, pl.door.y, () => { if (pl.id === 'adoption') return offerAdoption(); if (SHOPS[pl.id]) return SHOPS[pl.id](); pet.flip = false; DG.audio.play('click'); say(pl.soon, 2.4); }); }
    /** Walking home: the button dims, the screen fades to dark to the sound of footsteps, then you're back in your room. */
    let leaving = false;
    function goHome() {
      if (leaving) return; leaving = true;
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
      walkTo(b.x, b.y + 16, () => { pet.sit = b; pet.x = b.x; pet.y = b.y; pet.flip = false; DG.audio.play('pop'); DG.addNeeds({ happiness: 1 }); });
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
      const c = DG.isNight() || !DG._townFriend ? null : DG.household().find((d) => d.adoptedAt === DG._townFriend) || null; if (!c) { comp = null; return; }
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
              <button class="btn primary small" data-buy="${k}" ${DG.state.coins >= x.price ? '' : 'disabled'}>🪙${x.price}</button></div>`).join('')}</div>
              <div class="tn-recipes"><b>What they build</b>${Object.values(Y.BUILDS).map((d) => `<span>${d.name}: ${Y.needText(d.need)}</span>`).join('')}</div>
              <p class="fine" style="text-align:center">You have 🪙${DG.state.coins}</p>`;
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
          el.querySelector('.tn-body').innerHTML = '<div class="tn-btns"><button class="btn ghost" data-a="no">Non, merci</button><button class="btn primary" data-a="yes">Oui! ☕ 🪙3</button></div>';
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
        shopModal('bakers', '<b>Innkeeper Rosie · The Baker\'s Arms</b><p>Would you like to stay for <b>20 Dumpling Coins</b>? Our rooms are very restful.</p>', (el, closeM) => {
          el.querySelector('.tn-body').innerHTML = '<div class="tn-btns"><button class="btn ghost" data-a="no">No, thanks</button><button class="btn primary" data-a="yes">Yes, stay 🛏️ 🪙20</button></div>';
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
        const n = DG.pet().needs; for (const k in n) n[k] = 100; DG.clampNeeds(); DG.save();
        f.classList.remove('on');
        setTimeout(() => {
          f.remove(); DG.audio.play('xylo'); pet.mood = 'joy'; pet.moodT = 2; pet.hop = 1;
          DG.ui.toast('😊 You feel very rested! All of your needs are filled.');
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
            DG.audio.play('click');
            if (!paid) { const ok = await DG.purchase(prod); if (!ok) return; }
            closeM(); close(); DG.adoptCompanion(() => DG.Town.open());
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
        const base = { ...L[i], folk: id, name: TK.FOLK[id].name, accessory: TK.FOLK[id].acc };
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
    function greet2(n) { n.place = placeOf(n.x, n.y); n.say = DG.TOWN_TALK.line(n); n.sayT = 2.2 + n.say.length / 16; if (n.mode === 'walk') { n.path = []; n.wait = n.sayT + 1; } DG.audio.play('pop'); walkTo(n.x + (pet.x < n.x ? -24 : 24), n.y + 4, () => { pet.flip = pet.x > n.x; }); }

    /* ---------- tapping: the dumpling, a building, the fountain, or anywhere to walk; drag to look around ---------- */
    let down = null;
    cv.addEventListener('pointerdown', (e) => { DG.audio.unlock(); down = { x: e.clientX, y: e.clientY, cx: camX, cy: camY, moved: false }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => {
      if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.hypot(dx, dy) > 8) down.moved = true;
      if (down.moved) { camX = down.cx - dx / S; camY = down.cy - dy / S; pan = performance.now(); }
    });
    cv.addEventListener('pointerup', (e) => {
      if (!down) return; const was = down; down = null; if (was.moved) return;
      const r = cv.getBoundingClientRect(), q = toWorld(e.clientX - r.left, e.clientY - r.top), u = { x: q.x - SQ.x, y: q.y - SQ.y };
      if (Math.abs(q.x - pet.x) < petSize() * 0.6 && q.y < pet.y + 5 && q.y > pet.y - petSize() * 1.3) return petPet();
      if (comp && Math.abs(q.x - comp.x) < comp.size * 0.6 && q.y < comp.y + 5 && q.y > comp.y - comp.size * 1.3) return petComp();
      const nn = npcs.find((n) => Math.abs(q.x - n.x) < n.size * 0.6 && q.y < n.y + 5 && q.y > n.y - n.size * 1.3);
      if (nn) return greet(nn);
      const bn = BENCHES.find((b) => Math.abs(q.x - b.x) < 26 && q.y > b.y - 20 && q.y < b.y + 12);
      if (bn) return sitOn(bn);
      const F = FOUNTAIN.box; if (u.x > F[0] && u.x < F[2] && u.y > F[1] && u.y < F[3]) return walkTo(SQ.x + 610, SQ.y + 312, () => { pet.flip = false; pet.mood = 'love'; pet.moodT = 1.5; say(pick(['What a fountain!', 'Splish splash~', 'Make a wish! ✨']), 1.8); });
      const pl = PLACES.find((P) => u.x > P.box[0] && u.x < P.box[2] && u.y > P.box[1] && u.y < P.box[3]);
      if (pl) return visit(pl);
      walkTo(q.x, q.y);
    });
    wrap.querySelector('[data-a=home]').onclick = goHome;
    wrap.querySelector('[data-a=map]').onclick = () => { DG.audio.play('click'); close(); if (DG.TownMap) DG.TownMap.open(); };

    /* ---------- drawing ---------- */
    function drawDumpling(o, x, y, size, opts) {
      if (!opts.sit) { ctx.fillStyle = 'rgba(60,40,20,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + 1, size * 0.46, size * 0.11, 0, 0, TAU); ctx.fill(); }
      DG.draw.dumpling(ctx, Object.assign({ type: o.type, look: o.look, t: T, x, y, size, shadow: false }, opts));
    }
    function drawPet() {
      const step = pet.walking ? Math.abs(Math.sin(T * 10)) * 3 : 0, hop = pet.hop > 0 ? Math.sin(pet.hop * Math.PI) * 11 : 0;
      drawDumpling(p, pet.x, pet.y, petSize(), { coffee: DG.hasCoffee(), stage: DG.stageIndex(), accessory: p.accessory, trait: DG.traitShown(p), hop: step + hop, flip: pet.flip, sit: !!pet.sit,
        mood: pet.moodT > 0 ? pet.mood : pet.sit ? 'love' : 'happy', run: pet.walking ? T * 14 : null, squash: pet.sit ? 0.04 + Math.sin(T * 2) * 0.01 : 0 });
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
      for (const C of CHIMNEYS) { C.e = (C.e || rand(0, 1)) - dt; if (C.e <= 0) { C.e = rand(0.16, 0.26); const k = C[2];
        smoke.push({ x: C[0] + rand(-0.8, 0.8) * k, y: C[1], k, t: 0, life: rand(4, 5.5), ph: rand(0, 6), r0: rand(0.8, 1.2), wob: rand(1, 2.5) }); } }
      const wind = 1 + Math.sin(T * 0.25) * 0.35; // the breeze rises and falls
      for (let i = smoke.length - 1; i >= 0; i--) {
        const s0 = smoke[i]; s0.t += dt; const u = s0.t / s0.life; if (u >= 1) { smoke.splice(i, 1); continue; }
        const k = s0.k, x = s0.x + (16 * Math.pow(u, 1.6) * wind + Math.sin(s0.t * 1.3 + s0.ph) * s0.wob * u) * k, y = s0.y - (6 * u + 52 * Math.pow(u, 0.85)) * k;
        const r = (1.6 + 9.5 * Math.pow(u, 0.7)) * k * s0.r0, a = (u < 0.1 ? u / 0.1 : Math.pow(1 - (u - 0.1) / 0.9, 1.4)) * 0.42;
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
    let LAY = null;
    function drawWater(dt) {
      if (!(waterMask.complete && waterMask.naturalWidth)) return;
      const [x0, y0, x1, y1] = WATER_BOX, Q = 2;
      if (!LAY) { LAY = document.createElement('canvas'); LAY.width = (x1 - x0) * Q; LAY.height = (y1 - y0) * Q; }
      while (streaks.length < 150) { const x = rand(x0, x1), y = rand(y0, y1); if (!inFall(x, y)) streaks.push({ x, y, t: 0, life: rand(1.4, 2.8), len: rand(4, 11), sp: rand(14, 26), w: rand(0.6, 1.2), wv: rand(0, 6) }); }
      while (glints.length < 45) { const x = rand(x0, x1), y = rand(y0, y1); if (!inFall(x, y)) glints.push({ x, y, t: 0, life: rand(0.6, 1.4), r: rand(0.8, 1.6) }); }
      const c = LAY.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, LAY.width, LAY.height);
      c.setTransform(Q, 0, 0, Q, -x0 * Q, -y0 * Q); c.lineCap = 'round';
      for (let i = streaks.length - 1; i >= 0; i--) {
        const st = streaks[i]; st.t += dt; const u = st.t / st.life; if (u >= 1 || inFall(st.x, st.y)) { streaks.splice(i, 1); continue; }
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
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in';
      c.drawImage(waterMask, x0, y0, x1 - x0, y1 - y0, 0, 0, LAY.width, LAY.height); c.globalCompositeOperation = 'source-over';
      ctx.drawImage(LAY, x0, y0, x1 - x0, y1 - y0);
      for (const F of FALLS) drawFall(F, dt);
    }
    const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const inFall = (x, y) => FALLS.some((F) => x > Math.min(F.tl[0], F.bl[0]) - 3 && x < Math.max(F.tr[0], F.br[0]) + 3 && y > Math.min(F.tl[1], F.tr[1]) - 4 && y < Math.max(F.bl[1], F.br[1]) + 2);
    /* a waterfall: ribbons of water sliding down the painted falls, a shimmer on the lip, and foam and spray where it lands */
    function drawFall(F, dt) {
      if (!F.lanes) { F.lanes = []; const w = Math.hypot(F.tr[0] - F.tl[0], F.tr[1] - F.tl[1]), n = Math.round(w / 1.6);
        for (let i = 0; i < n; i++) F.lanes.push({ s: (i + rand(0.2, 0.8)) / n, ph: rand(0, 40), dash: rand(4, 9), gap: rand(3, 8), w: rand(0.6, 1.4), a: rand(0.3, 0.7), v: rand(0.85, 1.2) });
        F.foam = []; F.spray = []; }
      ctx.save(); ctx.beginPath(); ctx.moveTo(...F.tl); ctx.lineTo(...F.tr); ctx.lineTo(...F.br); ctx.lineTo(...F.bl); ctx.closePath(); ctx.clip();
      ctx.lineCap = 'round';
      for (const L of F.lanes) {
        const t0 = lerp(F.tl, F.tr, L.s), b0 = lerp(F.bl, F.br, L.s), cx = t0[0] + (b0[0] - t0[0]) * 0.15, cy = t0[1] + (b0[1] - t0[1]) * 0.45; // the water bows out over the lip
        ctx.setLineDash([L.dash, L.gap]); ctx.lineDashOffset = -(T * F.sp * L.v + L.ph);
        ctx.strokeStyle = `rgba(255,255,255,${L.a.toFixed(2)})`; ctx.lineWidth = L.w;
        ctx.beginPath(); ctx.moveTo(t0[0], t0[1] - 1); ctx.quadraticCurveTo(cx, cy, b0[0], b0[1] + 1); ctx.stroke();
      }
      ctx.setLineDash([]);
      const lip = ctx.createLinearGradient(0, Math.min(F.tl[1], F.tr[1]) - 1, 0, Math.max(F.tl[1], F.tr[1]) + 5); // a glint where the water tips over
      lip.addColorStop(0, `rgba(255,255,255,${(0.35 + Math.sin(T * 3) * 0.1).toFixed(3)})`); lip.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lip; ctx.fillRect(Math.min(F.tl[0], F.bl[0]), Math.min(F.tl[1], F.tr[1]) - 2, Math.max(F.tr[0], F.br[0]) - Math.min(F.tl[0], F.bl[0]), 8);
      ctx.restore();
      // foam boiling where it lands, and little drops of spray
      const fw = F.br[0] - F.bl[0];
      if (Math.random() < dt * fw * 0.9) { const k = Math.random(), q = lerp(F.bl, F.br, k); F.foam.push({ x: q[0] + rand(-2, 2), y: q[1] + rand(-2, 1.5), t: 0, life: rand(0.5, 1.1), r: rand(1.5, 3.2) * Math.min(1, fw / 25) + 1 }); }
      if (Math.random() < dt * fw * 0.35) { const q = lerp(F.bl, F.br, rand(0.1, 0.9)); F.spray.push({ x: q[0], y: q[1] - 1, vx: rand(-14, 14), vy: rand(-26, -12), t: 0, life: rand(0.4, 0.7) }); }
      for (let i = F.foam.length - 1; i >= 0; i--) {
        const f = F.foam[i]; f.t += dt; const u = f.t / f.life; if (u >= 1) { F.foam.splice(i, 1); continue; }
        const r = f.r * (0.6 + u * 0.8); ctx.globalAlpha = Math.sin(Math.PI * u) * 0.85; ctx.drawImage(PUFF || (PUFF = puffSprite()), f.x - r, f.y - r * 0.8 - u * 1.5, r * 2, r * 1.6);
      }
      ctx.fillStyle = '#fff';
      for (let i = F.spray.length - 1; i >= 0; i--) {
        const d = F.spray[i]; d.t += dt; if (d.t >= d.life) { F.spray.splice(i, 1); continue; }
        d.vy += 70 * dt; d.x += d.vx * dt; d.y += d.vy * dt; ctx.globalAlpha = 0.8 * (1 - d.t / d.life); ctx.beginPath(); ctx.arc(d.x, d.y, 0.55, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    /* the fountain is drawn in narrow upright strips, each as deep as the rim's front edge in that column,
       so a dumpling walking round the side is hidden only by the bit of the fountain truly in front of it */
    let STRIPS = null;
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
    function drawFlag() {
      const cl = img('town_flag.png'), bg = img('town_flag_bg.png'); if (!cl || !bg) return;
      ctx.drawImage(bg, FLAG.x, FLAG.y, FLAG.w, FLAG.h);
      const k = cl.naturalWidth / FLAG.w, x0 = FLAG.pole - FLAG.x, N = Math.ceil((FLAG.w - x0) / 0.5);
      for (let i = 0; i < N; i++) {
        const lx = x0 + i * 0.5, u = (lx - x0) / (FLAG.w - x0), wave = Math.sin(T * 6 - u * 7) * u, dy = wave * 2.4, sc = 1 - u * 0.12 + wave * 0.06;
        ctx.drawImage(cl, lx * k, 0, 0.5 * k + 0.6, cl.naturalHeight, FLAG.x + lx - u * 0.8 * (1 + Math.sin(T * 6 - u * 7 + 1.2) * 0.5), FLAG.y + dy + (1 - sc) * FLAG.h * 0.3, 0.56, FLAG.h * sc);
      }
    }
    function behindFountain(x, y, size) {
      if (!STRIPS) return false; const B = FOUNTAIN.box, lx = x - SQ.x - B[0];
      return STRIPS.some((st) => st.sx + 3 > lx - size * 0.45 && st.sx < lx + size * 0.45 && SQ.y + B[1] + st.base > y && SQ.y + B[1] + st.top < y - 3);
    }
    function frame(now) {
      if (!open_) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
      if (pet.walking) {
        let left = 85 * dt;
        while (left > 0 && pet.walking) {
          const dx = pet.tx - pet.x, dy = pet.ty - pet.y, d = Math.hypot(dx, dy);
          if (d > 2) pet.flip = dx < -0.5 * Math.abs(dy) ? true : dx > 0.5 * Math.abs(dy) ? false : pet.flip;
          if (d <= left) {
            pet.x = pet.tx; pet.y = pet.ty; left -= d; pet.path.shift();
            if (pet.path.length) { pet.tx = pet.path[0].x; pet.ty = pet.path[0].y; } else { pet.walking = false; const cb = pet.onArrive; pet.onArrive = null; if (cb) cb(); }
          } else { pet.x += (dx / d) * left; pet.y += (dy / d) * left; left = 0; }
        }
      }
      updateNpcs(dt); updateComp(dt);
      if (pet.moodT > 0) pet.moodT -= dt; if (pet.sayT > 0) pet.sayT -= dt; if (pet.hop > 0) pet.hop = Math.max(0, pet.hop - dt * 2.5);
      if (!pan || now - pan > 2500 || pet.walking) { camX += (pet.x - camX) * Math.min(1, dt * 3); camY += (pet.y - 60 - camY) * Math.min(1, dt * 3); }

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
      const list = npcs.map((n) => ({ y: n.y, draw: () => drawNpc(n) }));
      list.push({ y: pet.y + (pet.sit ? 0.5 : 0), draw: drawPet });
      if (comp) list.push({ y: comp.y, draw: drawComp });
      if (fnt) fountainStrips(fnt).forEach((st) => list.push(st));
      list.sort((a1, b1) => a1.y - b1.y).forEach((it) => it.draw());
      // anyone tucked behind the fountain still shows faintly through it, so you never lose your dumpling
      ctx.globalAlpha = 0.45; if (behindFountain(pet.x, pet.y, petSize())) drawPet(); if (comp && behindFountain(comp.x, comp.y, comp.size)) drawComp(); ctx.globalAlpha = 1;
      // hearts and speech
      for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i]; h.t += dt; if (h.t > 1.2) { hearts.splice(i, 1); continue; } h.x += h.vx * dt; h.y += h.vy * dt; ctx.globalAlpha = Math.min(1, (1.2 - h.t) * 2); ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💗', h.x, h.y); ctx.globalAlpha = 1; }
      if (pet.sayT > 0) bubble(pet.say, pet.x, pet.y - petSize() * 1.45, pet.sayT);
      if (comp && comp.sayT > 0) bubble(comp.say, comp.x, comp.y - comp.size * 1.45, comp.sayT, comp.name);
      for (const n of npcs) if (n.sayT > 0) bubble(n.say, n.x, n.y - n.size * 1.4, n.sayT, n.name);
      drawSunRays();
      ctx.restore();
      raf = requestAnimationFrame(frame);
    }
    loadWalk(() => { const s = nearestFree(pet.x, pet.y); if (s) { pet.x = s.x; pet.y = s.y; } makeNpcs(); makeComp(); say('Dumpling Town! ✨', 2); });
    DG.Town._test = { walkTo, pet, toWorld, sitOn, BENCHES, npcs: () => npcs, comp: () => comp, offerAdoption, visit, PLACES };
    raf = requestAnimationFrame(frame);

    function close() {
      DG._townFriend = null; // home now: your new friend lives in the house
      open_ = false; cancelAnimationFrame(raf); window.removeEventListener('resize', resize);
      wrap.classList.add('out'); setTimeout(() => wrap.remove(), 220);
      DG.audio.homeTrack(); if (DG.Home && DG.Home.renderHud) DG.Home.renderHud();
    }
  }
  DG.Town = { open };
})(window.DG);
