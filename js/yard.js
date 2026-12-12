/* My Pet Dumpling — My Yard: walk around your garden, grow vegetables in the two plots and fruit trees in the grass,
   collect your produce, and build things (a slide first). Everything is placed in the yard picture's own pixels
   (2000 × 667; the picture itself is stored at double size for sharpness). Plants grow in real time, even while the game is closed. */
(function (DG) {
  const TAU = Math.PI * 2;
  const AW = 2000, AH = 667;
  const VER = { occ_mailbox: 2, leaf_bl: 2, leaf_br: 2, build_slide: 2, build_statue: 2, build_sundial: 2, swing_mask: 3, yard_bg: 5, occ_fountain: 2, yard_clouds: 1, apple1: 4, apple2: 4, apple3: 4, apple4: 4, apple5: 4, cherry1: 4, cherry2: 4, cherry3: 4, cherry4: 4, cherry5: 4 };
  const ASSET = (f) => (window.DG_ASSETS && window.DG_ASSETS[`img/yard/${f}`]) || `img/yard/${f}?v=${VER[f.replace(/\.\w+$/, '')] || 1}`;
  const MIN = 60 * 1000, HOUR = 60 * MIN;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  /* ---------- what you can grow: price per planting, growing time, and what each piece of produce is worth ---------- */
  const CROPS = {
    lettuce:    { name: 'Lettuce',      icon: '🥬', price: 10, grow: 2 * HOUR, value: 4,  food: { fullness: 6 } },
    carrot:     { name: 'Carrots',      icon: '🥕', price: 15, grow: 3 * HOUR, value: 6,  food: { fullness: 8 } },
    potato:     { name: 'Potatoes',     icon: '🥔', price: 20, grow: 4 * HOUR, value: 8,  food: { fullness: 10 } },
    strawberry: { name: 'Strawberries', icon: '🍓', price: 30, grow: 5 * HOUR, value: 12, food: { fullness: 5, happiness: 6 } },
  };
  const TREES = { // once picked, a tree stays full grown with no fruit, and new fruit is ready 3 days later
    apple:  { name: 'Apple Tree',  fruit: 'apple',  icon: '🍎', price: 30,  grow: 24 * HOUR, refruit: 72 * HOUR, yield: 6 },
    cherry: { name: 'Cherry Tree', fruit: 'cherry', icon: '🍒', price: 50,  grow: 48 * HOUR, refruit: 72 * HOUR, yield: 8 },
  };
  const PRODUCE = { // everything that ends up in your produce basket
    lettuce: CROPS.lettuce, carrot: CROPS.carrot, potato: CROPS.potato, strawberry: CROPS.strawberry,
    apple:  { name: 'Apples',   icon: '🍎', value: 1, sell: true, food: { fullness: 6, happiness: 4 } },
    cherry: { name: 'Cherries', icon: '🍒', value: 1, sell: true, food: { fullness: 4, happiness: 8 } },
  };
  /* ---------- building materials: bought at Building Supplies in Dumpling Town, delivered to the yard ---------- */
  const MATERIALS = {
    nails:   { name: 'Nails',          icon: '🔩', pack: 10, price: 10 },
    planks:  { name: 'Wood Plank',     icon: '🪵', pack: 1,  price: 10 },
    plastic: { name: 'Plastic Sheet',  icon: '<i class="mat-sheet" aria-hidden="true"></i>', pack: 1,  price: 10 },
    stone:   { name: 'Stone Block',    icon: '🪨', pack: 1,  price: 20 },
  };
  /** Your stock of materials (kept with the yard in the save). */
  function materials() { const st = DG.state; st.yard = st.yard || {}; const m = st.yard.materials = st.yard.materials || {}; for (const k in MATERIALS) m[k] = m[k] || 0; return m; }
  const needText = (need) => Object.entries(need).map(([k, n]) => `${MATERIALS[k].icon} ${n} ${MATERIALS[k].name}${n > 1 && !MATERIALS[k].name.endsWith('s') ? 's' : ''}`).join(' + ');
  const canBuild = (need) => { const m = materials(); return Object.entries(need).every(([k, n]) => m[k] >= n); };
  /* ---------- things you can build with the hammer ---------- */
  const BUILDS = {
    slide:   { name: 'Slide',            need: { planks: 3, plastic: 1, nails: 10 }, art: 'build_slide', ready: true,  note: 'Wheee! Tap it to have a go.' },
    statue:  { name: 'Dumpling Statue',  need: { stone: 2 }, art: 'build_statue',  ready: true,  note: 'A stone friend for the front lawn.' },
    sundial: { name: 'Sundial',          need: { stone: 1 }, art: 'build_sundial', ready: true,  note: 'Tap it to tell the time.' },
    bridge:  { name: 'Pond Bridge',      need: { planks: 5, nails: 10 }, art: 'build_bridge',  ready: true,  note: 'Stroll out over the pond.' },
    trellis: { name: 'Flowering Trellis', need: { planks: 2, nails: 5 }, art: 'build_trellis', ready: true, note: 'An archway of flowers over the path.' },
  };
  // where the slide stands, left of the cottage: its picture is 700 × 577, shown 220 wide with its bottom at y 507
  const SLIDE = { x: 6, y: 326, w: 220, k: 220 / 700 };
  const SLIDE_DRAW = [-1.0, 325.1, 233.4, 183.4]; // the slide picture (now with its own grass) drawn exactly where the old one was
  const slidePt = (sx, sy) => ({ x: SLIDE.x + sx * SLIDE.k, y: SLIDE.y + sy * SLIDE.k });
  // the other builds: where they stand (centre x, bottom y, width), what to sort them by, and the ground they take up
  const PLACED = {
    statue:  { x: 430, yb: 590, w: 86, draw: [377.4, 492.0, 104.5, 98.5], sortY: 585, block: { kind: 'rect', x0: 392, y0: 560, x1: 468, y1: 596 } },
    sundial: { x: 1000, yb: 612, w: 70, draw: [965.0, 522.1, 70.1, 90.8], sortY: 606, block: { kind: 'rect', x0: 978, y0: 588, x1: 1022, y1: 614 } },
    bridge:  { x: 1482, yb: 572, w: 410, sortY: 440, block: { kind: 'rect', x0: 1600, y0: 500, x1: 1690, y1: 566 } },
    trellis: { x: 1214, yb: 266, w: 128, ax: 0.53, ay: 0.945, sortY: 266, block: [{ kind: 'rect', x0: 1154, y0: 258, x1: 1190, y1: 276 }, { kind: 'rect', x0: 1238, y0: 244, x1: 1268, y1: 260 }] },
  };
  function drawGrass(ctx, img, k, T) {
    (GRASS[k] || []).forEach(([n, x, y, w, flip], i) => {
      const im = img('grass' + n); if (!im) return;
      const h = (im.naturalHeight * w) / im.naturalWidth, sway = Math.sin(T * 1.5 + x * 0.05 + i) * 0.06;
      ctx.save(); ctx.translate(x, y + 2); ctx.transform(flip ? -1 : 1, 0, sway, 1, 0, 0); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore();
    });
  }
  const placedBox = (k, im) => { const P = PLACED[k], h = im ? (im.naturalHeight * P.w) / im.naturalWidth : P.w; return { x: P.x - P.w * (P.ax == null ? 0.5 : P.ax), y: P.yb - h * (P.ay == null ? 1 : P.ay), w: P.w, h }; };
  // walking over the bridge: from its end on the lawn up the arch to the middle
  // walking right across the bridge: from the lawn on the right, up over the arch, down onto the bank on the left
  const BRIDGE_PATH = [{ x: 1700, y: 552 }, { x: 1645, y: 522 }, { x: 1585, y: 488 }, { x: 1525, y: 460 }, { x: 1468, y: 442 }, { x: 1412, y: 434 }, { x: 1358, y: 434 }, { x: 1305, y: 432 }, { x: 1232, y: 398 }];
  // your long grass, tucked round each build where it meets the lawn: [which tuft, centre x, ground y, width, mirrored]
  const GRASS = { // small tufts only where a mower couldn't reach: against posts, legs and the corners of bases
    bridge:  [[5, 1614, 566, 16, 0], [1, 1694, 552, 15, 1], [5, 1306, 432, 14, 1]],
    trellis: [[1, 1156, 277, 13, 0], [5, 1191, 276, 13, 1], [1, 1240, 260, 12, 0], [5, 1268, 258, 13, 1]],
  };

  /* ---------- the yard's layout ---------- */
  // the two dirt plots, as their four corners (left, top, right, bottom), and how many plants fit along and across
  const PLOTS = [
    { c: [[1057, 280], [1157, 257], [1222, 300], [1122, 324]], cols: 2, rows: 2 },
    { c: [[1017, 370], [1205, 317], [1282, 365], [1094, 419]], cols: 4, rows: 2 },
  ];
  const TREE_SPOTS = [{ x: 1452, y: 262 }, { x: 1858, y: 482 }]; // where each fruit tree stands (the base of its trunk)
  const VEG_SCALE = 0.19, TREE_SCALE = 0.5, PET_BASE = 56;
  /** Your dumpling's size in the yard grows with its stage (56 is a Medium one; a Giant is about 1.65× that). */
  let PET_SIZE = PET_BASE;
  // where the dumpling can walk: the lawn below the fence, minus the house, fountain, pond and the plots themselves
  const fenceY = (x) => (x < 180 ? 305 : x < 860 ? 262 : x < 1450 ? 222 : 222 + ((x - 1450) / 550) * 130);
  const BLOCK = [
    { kind: 'rect', x0: 170, y0: 0, x1: 640, y1: 470 },   // the cottage
    { kind: 'rect', x0: 380, y0: 440, x1: 448, y1: 496 }, // the lantern left of the steps
    { kind: 'rect', x0: 600, y0: 400, x1: 660, y1: 470 }, // the mailbox
    { kind: 'ell', x: 965, y: 282, rx: 92, ry: 52 },      // the fountain
    { kind: 'ell', x: 1430, y: 470, rx: 262, ry: 104 },   // the pond
    { kind: 'ell', x: 1640, y: 278, rx: 70, ry: 30 },     // the sunflowers
    { kind: 'rect', x0: 674, y0: 255, x1: 815, y1: 350 }, // the bench swing and its posts
  ];
  const SLIDE_BLOCK = { kind: 'rect', x0: 14, y0: 425, x1: 180, y1: 505 };
  let built = {};
  // the bench swing on the deck: the seat hangs from ropes at y≈226 and you sit on it at y≈312
  const SWING = { box: [674, 224, 812, 346], pivot: { x: 743, y: 226 }, seat: { x: 736, y: 314 }, stand: { x: 742, y: 372 } };
  const MAILBOX = { x0: 618, y0: 386, x1: 692, y1: 492, stand: { x: 700, y: 500 } };
  const FLOWERS = [ // flower beds you can sniff: centre and size
    [345, 412, 45], [598, 352, 40], [720, 455, 45], [178, 318, 40], [870, 236, 40], [1058, 196, 40], [1300, 188, 45],
    [1640, 270, 55], [1718, 316, 40], [1160, 505, 40], [1500, 495, 40], [1418, 392, 35], [810, 600, 30], [1630, 610, 30]];
  const POND_BOX = [1180, 380, 1670, 575];
  const inPoly = (pts, x, y) => { let k = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) k = !k; } return k; };
  function free(x, y) {
    if (x < 30 || x > AW - 30 || y > AH - 28 || y < fenceY(x)) return false;
    const extra = [].concat(...Object.keys(PLACED).filter((k) => built[k]).map((k) => PLACED[k].block));
    if (built.slide) extra.push(SLIDE_BLOCK);
    for (const b of BLOCK.concat(extra)) {
      if (b.kind === 'rect' && x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return false;
      if (b.kind === 'ell' && ((x - b.x) / b.rx) ** 2 + ((y - b.y) / b.ry) ** 2 < 1) return false;
    }
    for (const p of PLOTS) if (inPoly(p.c, x, y)) return false;
    return true;
  }

  /* ---------- route finding: a grid of where the dumpling can stand, a shortest-path search, then the route
     straightened into as few runs as possible (so it walks round things smoothly instead of bumping along them) ---------- */
  const GS = 8, GW = Math.ceil(AW / GS), GH = Math.ceil(AH / GS);
  let grid = null, gridKey = '';
  function buildGrid() {
    const key = JSON.stringify(built);
    if (grid && gridKey === key) return;
    grid = new Uint8Array(GW * GH); gridKey = key;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) grid[y * GW + x] = free(x * GS + GS / 2, y * GS + GS / 2) ? 1 : 0;
  }
  function lineFree(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
    for (let i = 1; i <= n; i++) { const t = i / n; if (!free(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false; }
    return true;
  }
  function findPath(from, to) {
    if (lineFree(from, to)) return [to];
    buildGrid();
    const cl = (v, m) => Math.max(0, Math.min(m - 1, v));
    const sx = cl(Math.floor(from.x / GS), GW), sy = cl(Math.floor(from.y / GS), GH), tx = cl(Math.floor(to.x / GS), GW), ty = cl(Math.floor(to.y / GS), GH);
    const S = sy * GW + sx, G = ty * GW + tx, ok = (i) => grid[i] || i === S || i === G;
    const g = new Float32Array(GW * GH).fill(Infinity), came = new Int32Array(GW * GH).fill(-1), shut = new Uint8Array(GW * GH);
    const heap = [], push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const popMin = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const h = (i) => { const x = i % GW, y = (i / GW) | 0, dx = Math.abs(x - tx), dy = Math.abs(y - ty); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    g[S] = 0; push(S, h(S));
    let found = false, steps = 0;
    while (heap.length && steps++ < 40000) {
      const [, i] = popMin(); if (shut[i]) continue; shut[i] = 1;
      if (i === G) { found = true; break; }
      const x = i % GW, y = (i / GW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const j = ny * GW + nx; if (!ok(j) || shut[j]) continue;
        if (dx && dy && (!ok(y * GW + nx) || !ok(ny * GW + x))) continue; // no cutting corners
        const ng = g[i] + (dx && dy ? 1.414 : 1);
        if (ng < g[j]) { g[j] = ng; came[j] = i; push(j, ng + h(j)); }
      }
    }
    if (!found) return null;
    const cells = []; for (let i = G; i !== -1; i = came[i]) cells.push({ x: (i % GW) * GS + GS / 2, y: ((i / GW) | 0) * GS + GS / 2 });
    cells.reverse(); cells[cells.length - 1] = to;
    const out = []; let at = from, k = 0; // straighten: from where we are, jump to the furthest point we can walk to in a straight line
    while (k < cells.length) { let best = k; for (let j = cells.length - 1; j > k; j--) if (lineFree(at, cells[j])) { best = j; break; } out.push(cells[best]); at = cells[best]; k = best + 1; }
    return out;
  }

  /* ---------- pictures ---------- */
  const IMG = {};
  const png = (n) => { let im = IMG[n]; if (!im) { im = IMG[n] = new Image(); im.src = ASSET(n + '.png'); } return im.complete && im.naturalWidth ? im : null; };
  const img = (n) => { let im = IMG[n]; if (!im) { im = IMG[n] = new Image(); im.decoding = 'async'; im.src = ASSET(n + '.webp'); } return im.complete && im.naturalWidth ? im : null; };
  function preload() {
    ['yard_bg', 'yard_clouds', 'leaf_l', 'leaf_c', 'leaf_bl', 'leaf_br', 'build_slide', 'build_statue', 'build_sundial', 'build_bridge', 'build_bridge_front', 'occ_fountain', 'occ_mailbox', 'build_trellis', 'tree_mound', 'grass1', 'grass2', 'grass3', 'grass4', 'grass5', 'grass6', 'icon_hammer', 'icon_produce'].forEach(img);
    ['pond_mask', 'swing_mask'].forEach(png);
    Object.keys(CROPS).forEach((k) => { for (let i = 1; i <= 5; i++) img(k + i); img(k + '_sign'); });
    Object.keys(TREES).forEach((k) => { for (let i = 1; i <= 5; i++) img(k + i); img(k + '5_bare'); });
  }

  /* ---------- saved garden ---------- */
  function garden() {
    const st = DG.state;
    if (!st.yard) st.yard = {};
    const y = st.yard;
    if (!Array.isArray(y.plots) || y.plots.length !== PLOTS.length) y.plots = PLOTS.map(() => null);
    if (!Array.isArray(y.trees) || y.trees.length !== TREE_SPOTS.length) y.trees = TREE_SPOTS.map(() => null);
    if (!y.produce || typeof y.produce !== 'object') y.produce = {};
    if (!y.built || typeof y.built !== 'object') y.built = {};
    built = y.built;
    return y;
  }
  /** 1–5: 1 just planted … 5 ready to pick. */
  function stageOf(item, isTree) {
    if (!item) return 0;
    const def = isTree ? TREES[item.kind] : CROPS[item.kind], now = Date.now();
    if (isTree && item.fruitAt) return 5; // picked before: still full grown (picked() says whether the fruit is back yet)
    const k = (now - item.at) / def.grow;
    return k >= 1 ? 5 : 1 + Math.min(3, Math.floor(k * 4));
  }
  /** A tree that has been picked and whose new fruit isn't ready yet. */
  const picked = (item, isTree) => !!(isTree && item && item.fruitAt && Date.now() < item.fruitAt);
  function msLeft(item, isTree) {
    const def = isTree ? TREES[item.kind] : CROPS[item.kind];
    return Math.max(0, (isTree && item.fruitAt ? item.fruitAt : item.at + def.grow) - Date.now());
  }
  const fmt = (ms) => {
    const m = Math.ceil(ms / MIN);
    if (m >= 48 * 60 && m % (24 * 60) === 0) return `${m / (24 * 60)} days`;
    if (m >= 24 * 60) { const d = Math.floor(m / (24 * 60)), h = Math.round((m % (24 * 60)) / 60); return `${d} day${d > 1 ? 's' : ''}${h ? ` ${h}h` : ''}`; }
    return m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m} min`;
  };

  /** Where the plants sit in a plot: a grid between its corners, a little in from the border. */
  function plotSpots(p) {
    const [P0, P1, , P3] = p.c, out = [];
    for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) {
      const u = 0.14 + (0.72 * (c + 0.5)) / p.cols, v = 0.2 + (0.62 * (r + 0.5)) / p.rows;
      out.push({ x: P0[0] + (P1[0] - P0[0]) * u + (P3[0] - P0[0]) * v, y: P0[1] + (P1[1] - P0[1]) * u + (P3[1] - P0[1]) * v + 6 });
    }
    return out;
  }
  const plotCentre = (p) => ({ x: p.c.reduce((s, q) => s + q[0], 0) / 4, y: p.c.reduce((s, q) => s + q[1], 0) / 4 });
  /** Where to stand to tend a plot or tree: the nearest free grass just in front of it. */
  function standFor(x, y, pet) {
    let best = null;
    for (let a = 0; a < 24; a++) for (const r of [55, 75, 100, 125]) {
      const tx = x + Math.cos((a / 24) * TAU) * r * 1.4, ty = y + Math.sin((a / 24) * TAU) * r * 0.7;
      if (!free(tx, ty)) continue;
      const d = Math.hypot(tx - pet.x, ty - pet.y) + r * 2;
      if (!best || d < best.d) best = { x: tx, y: ty, d };
    }
    return best || { x: pet.x, y: pet.y };
  }

  /* ---------- the fountain's water, traced from the picture ---------- */
  const F_SPILL1 = [[951, 247, 258], [968, 249, 261], [994, 245, 257]];                                        // top bowl into the middle bowl
  const F_SPILL2 = [[924, 277, 292], [940, 280, 296], [968, 281, 300], [981, 280, 298], [1000, 279, 296], [1014, 276, 294]]; // middle bowl into the basin
  const F_POOLS = [{ x: 970, y: 240, rx: 16, ry: 4.2 }, { x: 969, y: 262, rx: 33, ry: 8 }, { x: 969, y: 303, rx: 57, ry: 15.5 }];
  const F_PEDESTAL = { x0: 952, y0: 284, x1: 986, y1: 307 };
  const inPool = (P, x, y) => ((x - P.x) / P.rx) ** 2 + ((y - P.y) / P.ry) ** 2 < 1;

  let open_ = false;
  function open() {
    PET_SIZE = PET_BASE * DG.stageScale() / 0.8;
    if (open_) return;
    open_ = true; preload();
    const p = DG.pet(), yd = garden();
    const pet = { x: 520, y: 520, tx: 520, ty: 520, flip: false, walking: false, onArrive: null, hop: 0, mood: 'happy', moodT: 0, say: '', sayT: 0, ride: null, sit: false, sitT: 0 };
    let lastPet = 0, lastSniff = 0, hearts = [];
    const pops = [], ripples = [], petals = [], birds = [];
    let camX = pet.x, panX = 0, raf = 0, last = performance.now(), T = 0, birdT = 3, rippleT = 0;

    const wrap = document.createElement('div');
    wrap.className = 'yd-wrap';
    wrap.innerHTML = `<canvas class="yd-cv" aria-label="My Yard. Tap to walk; tap a plot or tree spot to grow something."></canvas>
      <div class="yd-top"><span class="yd-coins"><i class="dcoin"></i> <b>0</b></span></div>
      <div class="yd-dock">
        <button class="yd-ic" data-a="home" aria-label="Go home"><img src="${(window.DG_ASSETS && window.DG_ASSETS['img/ic_house.webp']) || 'img/ic_house.webp?v=2'}" alt=""><em class="yd-lbl">Home</em></button>
        <button class="yd-ic yd-ic-map" data-a="map" aria-label="Open the map"><img src="${(window.DG_ASSETS && window.DG_ASSETS['img/icon_map.webp']) || 'img/icon_map.webp?v=1'}" alt=""><em class="yd-lbl">Map</em></button>
        <button class="yd-ic" data-a="produce" aria-label="Produce basket"><img src="${ASSET('icon_produce.webp')}" alt=""><span class="yd-badge" hidden></span><em class="yd-lbl">Produce</em></button>
        <button class="yd-ic" data-a="build" aria-label="Build"><img src="${ASSET('icon_hammer.webp')}" alt=""><em class="yd-lbl">Build</em></button>
      </div>`;
    document.body.appendChild(wrap);
    const cv = wrap.querySelector('.yd-cv'), ctx = cv.getContext('2d');
    const coinsEl = wrap.querySelector('.yd-coins b'), badge = wrap.querySelector('.yd-badge');
    const refresh = () => {
      coinsEl.textContent = DG.state.coins;
      const n = Object.values(yd.produce).reduce((s, v) => s + (v || 0), 0);
      badge.hidden = !n; badge.textContent = n;
      if (DG.Home && DG.Home.renderHud) DG.Home.renderHud();
    };
    refresh();
    DG.audio.setTrack('walk');

    let W = 0, H = 0, S = 1;
    function resize() {
      const dpr = window.dgSceneDpr();
      W = wrap.clientWidth; H = wrap.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      S = Math.max(W / AW, H / AH); // fill the screen: on a phone this zooms right in on the lawn
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize(); window.addEventListener('resize', resize);
    const camLeft = () => Math.max(0, Math.min(AW - W / S, camX + panX - W / S / 2));
    const toYard = (cx, cy) => ({ x: camLeft() + cx / S, y: (cy - (H - AH * S) / 2) / S });

    function say(t, d) { pet.say = t; pet.sayT = d || 1.6; }
    function pop(text, x, y, color) { pops.push({ text, x, y, color: color || '#2a9d6f', t: 0 }); }
    function walkTo(x, y, cb) {
      if (pet.ride) return;
      if (pet.sit) { pet.sit = false; pet.x = SWING.stand.x; pet.y = SWING.stand.y; } // hop off the swing first
      if (!free(x, y)) { const s = standFor(x, y, pet); x = s.x; y = s.y; }
      const route = findPath({ x: pet.x, y: pet.y }, { x, y });
      if (!route) { pet.walking = false; pet.onArrive = null; return; } // nowhere to get through
      pet.path = route; pet.tx = route[0].x; pet.ty = route[0].y; pet.walking = true; pet.onArrive = cb || null; panX = 0;
    }

    /* ---------- planting and picking ---------- */
    function plantMenu(kind, idx) {
      const isTree = kind === 'tree', defs = isTree ? TREES : CROPS;
      const rows = Object.entries(defs).map(([k, d]) => {
        const can = DG.state.coins >= d.price;
        const art = isTree ? `<img src="${ASSET(k + '5.webp')}" alt="">` : `<img src="${ASSET(k + '_sign.webp')}" alt="${d.name}">`;
        const what = isTree ? `Grows in ${fmt(d.grow)}, then ${d.yield} ${PRODUCE[d.fruit].name.toLowerCase()} every ${fmt(d.refruit)}` : `Grows in ${fmt(d.grow)} · ${PLOTS[idx].cols * PLOTS[idx].rows} to pick`;
        return `<button class="yd-pick ${isTree ? 'tree' : ''}" data-k="${k}" ${can ? '' : 'disabled'}>${art}
          <span class="yd-pick-t">${isTree ? `<b>${d.name}</b>` : ''}<small>${what}</small></span>
          <span class="yd-price"><i class="dcoin"></i>${d.price}</span></button>`;
      }).join('');
      DG.ui.modal({
        title: isTree ? '🌳 Plant a fruit tree' : '🌱 What should we grow?',
        html: `<div class="yd-picks">${rows}</div><p class="fine">You have <i class="dcoin"></i>${DG.state.coins}. Plants keep growing while you're away.</p>`,
        onOpen(el, close) {
          el.querySelectorAll('.yd-pick').forEach((b) => (b.onclick = () => {
            const k = b.dataset.k, d = defs[k];
            if (!DG.spend(d.price)) { DG.ui.toast('Not enough coins!'); return; }
            (isTree ? yd.trees : yd.plots)[idx] = { kind: k, at: Date.now() };
            DG.save(); refresh(); DG.audio.play('pop'); close();
            pet.mood = 'joy'; pet.moodT = 1.2; pet.hop = 1; say(isTree ? 'Grow big!' : 'Grow, grow!');
            const at = isTree ? TREE_SPOTS[idx] : plotCentre(PLOTS[idx]);
            pop(`${d.icon} Planted!`, at.x, at.y - 40);
          }));
        },
      });
    }
    function harvest(kind, idx) {
      const isTree = kind === 'tree', list = isTree ? yd.trees : yd.plots, item = list[idx];
      let id, n;
      if (isTree) { const d = TREES[item.kind]; id = d.fruit; n = d.yield; item.fruitAt = Date.now() + d.refruit; }
      else { id = item.kind; n = PLOTS[idx].cols * PLOTS[idx].rows; list[idx] = null; }
      yd.produce[id] = (yd.produce[id] || 0) + n;
      DG.addNeeds({ happiness: 4 });
      DG.save(); refresh();
      DG.audio.play('coin'); pet.mood = 'joy'; pet.moodT = 1.5; pet.hop = 1; say(pick(['Yum!', 'So fresh!', 'Harvest time!']));
      const at = isTree ? TREE_SPOTS[idx] : plotCentre(PLOTS[idx]);
      pop(`${PRODUCE[id].icon} +${n} to your basket`, at.x, at.y - (isTree ? 120 : 40), '#d68a00');
    }
    function tend(kind, idx) {
      const isTree = kind === 'tree', item = (isTree ? yd.trees : yd.plots)[idx];
      if (!item) return plantMenu(kind, idx);
      if (stageOf(item, isTree) >= 5 && !picked(item, isTree)) return harvest(kind, idx);
      const icon = isTree ? TREES[item.kind].icon : CROPS[item.kind].icon;
      DG.audio.play('click'); say(picked(item, isTree) ? `${icon} More fruit in ${fmt(msLeft(item, isTree))}!` : `${icon} ${fmt(msLeft(item, isTree))} to go!`, 2);
    }

    /* ---------- the produce basket: eat it (or feed it at home); only apples and cherries can be sold ---------- */
    function produceMenu() {
      const ids = Object.keys(PRODUCE).filter((k) => yd.produce[k] > 0);
      const art = (k) => (img(k + '5') ? `<img src="${ASSET((CROPS[k] ? k : k) + '5.webp')}" alt="">` : `<span>${PRODUCE[k].icon}</span>`);
      const close = DG.ui.modal({
        title: '🧺 Your produce',
        html: ids.length ? `<div class="yd-picks">${ids.map((k) => { const d = PRODUCE[k]; return `<div class="yd-pick yd-prod">${art(k)}
            <span class="yd-pick-t"><b>${d.name} × ${yd.produce[k]}</b><small>Eat: ${Object.entries(d.food).map(([n, v]) => `+${v} ${n}`).join(', ')}${DG.grownLabel(k) ? `<br>🌱 ${DG.grownLabel(k)}` : ''}${d.sell ? ` · sells for <i class="dcoin"></i>${d.value} each` : ' · or feed it at home'}</small></span>
            <span class="yd-acts"><button class="btn small" data-eat="${k}">Eat</button>${d.sell ? `<button class="btn small primary" data-sell="${k}">Sell all</button>` : ''}</span></div>`; }).join('')}</div>`
          : '<p>Your basket is empty. Grow something in the plots, then pick it when it sparkles ✨</p>',
        onOpen(el, cl) {
          el.querySelectorAll('[data-eat]').forEach((b) => (b.onclick = () => {
            const k = b.dataset.eat; if (!(yd.produce[k] > 0)) return;
            yd.produce[k]--; DG.addNeeds(PRODUCE[k].food); const gr = DG.eatGrown(k); DG.save(); refresh(); cl();
            DG.audio.play('pop'); pet.mood = 'joy'; pet.moodT = 1.5; pet.hop = 1; say(`${PRODUCE[k].icon} Nom nom!`);
            if (gr) { DG.ui.toast(`${PRODUCE[k].icon} Fresh from the garden${DG.grownText(k, gr)}`); if (gr.gain) DG.audio.play('good'); }
          }));
          el.querySelectorAll('[data-sell]').forEach((b) => (b.onclick = () => {
            const k = b.dataset.sell, n = yd.produce[k] || 0; if (!n || !PRODUCE[k].sell) return;
            const coins = n * PRODUCE[k].value; yd.produce[k] = 0; DG.addCoins(coins); DG.save(); refresh(); cl();
            DG.audio.play('coin'); pop(`+🪙${coins}`, pet.x, pet.y - PET_SIZE * 1.4, '#d68a00');
          }));
        },
      });
      return close;
    }

    /* ---------- building ---------- */
    function buildMenu() {
      const m = materials();
      const rows = Object.entries(BUILDS).map(([k, d]) => {
        const have = !!built[k], can = d.ready && !have && canBuild(d.need);
        const art = d.art ? `<img src="${ASSET(d.art + '.webp')}" alt="">` : '<span class="yd-soon">🚧</span>';
        return `<button class="yd-pick tree${can ? '' : ' off'}" data-b="${k}">${art}
          <span class="yd-pick-t"><b>${d.name}</b><small>${have ? 'Built ✓' : needText(d.need)}</small></span>
          <span class="yd-price">${have ? '✓' : can ? 'Build' : ''}</span></button>`;
      }).join('');
      const stock = Object.entries(MATERIALS).map(([k, x]) => `<span>${x.icon} ${m[k]}</span>`).join('');
      DG.ui.modal({
        title: '🔨 Build something',
        html: `<div class="yd-stock">${stock}</div><div class="yd-picks">${rows}</div><p class="yd-buyhint">🔨 Buy materials at <b>Building Supplies</b> in Dumpling Town. They deliver! 🚚</p>`,
        onOpen(el, close) {
          el.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => {
            const k = b.dataset.b, d = BUILDS[k];
            if (built[k]) { DG.ui.toast(`You already built the ${d.name}!`); return; }
            if (!d.ready) { DG.ui.toast('Coming soon! 🚧'); return; }
            if (!canBuild(d.need)) {
              const miss = Object.entries(d.need).filter(([mk, n]) => m[mk] < n).map(([mk, n]) => { const x = n - m[mk]; return `${MATERIALS[mk].icon} ${x} more ${MATERIALS[mk].name}${x > 1 && !MATERIALS[mk].name.endsWith('s') ? 's' : ''}`; }).join(' + ');
              DG.audio.play('pop'); DG.ui.toast(`You need ${miss}. Get them at Building Supplies in Dumpling Town!`); return;
            }
            for (const [mk, n] of Object.entries(d.need)) m[mk] -= n;
            DG.save(); refresh(); close(); DG.audio.play('click');
            startBuild(k);
          }));
        },
      });
    }
    /** Building: the dumpling walks to the spot and hammers away for 3 seconds while the new thing fades in, then it's done. */
    const SITES = { trellis: { x: 1290, y: 312, flip: true }, slide: { x: 205, y: 515, flip: true }, statue: { x: 500, y: 600, flip: true }, sundial: { x: 1062, y: 622, flip: true }, bridge: { x: 1722, y: 586, flip: true } };
    function startBuild(k) {
      const site = SITES[k] || { x: pet.x, y: pet.y, flip: pet.flip };
      pet.sit = false; say('Let\'s build! 🔨', 1.4);
      walkTo(site.x, site.y, () => { pet.flip = site.flip; pet.building = { k, t: 0, hits: 0 }; });
    }
    function updateBuild(dt) {
      const B = pet.building; if (!B) return;
      B.t += dt;
      const hits = Math.floor(B.t / 0.4);
      if (hits > B.hits && B.t < 3) { // each hammer strike: a knock and a puff of dust
        B.hits = hits; DG.audio.play('click');
        const hx = pet.x + (pet.flip ? -1 : 1) * PET_SIZE * 0.75;
        for (let i = 0; i < 3; i++) pops.push({ dust: true, x: hx + rand(-10, 10), y: pet.y + rand(-4, 4), t: 0 });
      }
      if (B.t >= 3) {
        pet.building = null; built[B.k] = Date.now(); DG.save(); refresh();
        DG.audio.play('fanfare'); pet.mood = 'joy'; pet.moodT = 1.6; pet.hop = 1;
        if (PLACED[B.k]) { const P = PLACED[B.k]; for (let i = 0; i < 12; i++) pops.push({ dust: true, x: P.x + rand(-P.w / 2, P.w / 2), y: P.yb + rand(-6, 4), t: 0 }); pop(`✨ ${BUILDS[B.k].name}!`, P.x, P.yb - 90, '#d68a00'); say('Ta-da!', 1.6); }
        if (B.k === 'slide') { const c = slidePt(350, 300); for (let i = 0; i < 14; i++) pops.push({ dust: true, x: c.x + rand(-80, 80), y: SLIDE.y + 175 + rand(-6, 6), t: 0 }); pop('🛝 New slide!', c.x, SLIDE.y - 10, '#d68a00'); say('Ta-da! 🛝', 1.6); }
      }
    }
    /** The hammer in the dumpling's hand, swinging down on each strike. */
    function drawHammer() {
      const B = pet.building; if (!B) return;
      const dir = pet.flip ? -1 : 1, ph = (B.t % 0.4) / 0.4, ang = (ph < 0.35 ? -1.1 + (ph / 0.35) * 1.5 : 0.4 - ((ph - 0.35) / 0.65) * 1.5) * dir;
      const im = img('icon_hammer'); if (!im) return;
      const hx = pet.x + dir * PET_SIZE * 0.42, hy = pet.y - PET_SIZE * 0.55, sz = PET_SIZE * 0.62;
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang); if (dir < 0) ctx.scale(-1, 1);
      ctx.drawImage(im, -sz * 0.15, -sz * 0.85, sz, sz * im.naturalHeight / im.naturalWidth); ctx.restore();
    }
    function admireStatue() {
      const P = PLACED.statue; walkTo(P.x + 60, P.yb + 18, () => { pet.flip = true; pet.mood = 'love'; pet.moodT = 1.6; pet.hop = 1; heartBurst(P.x, P.yb - 80, 3); DG.audio.play('squeak'); say(pick(['Looks just like me!', 'So handsome~', 'My stone twin!']), 2); });
    }
    function readSundial() {
      const P = PLACED.sundial;
      walkTo(P.x + 50, P.yb + 14, () => {
        pet.flip = true; DG.audio.play('click');
        const d = new Date(), h = d.getHours(), m = d.getMinutes(), h12 = ((h + (m >= 45 ? 1 : 0)) % 12) || 12, part = m < 15 || m >= 45 ? "o'clock" : m < 30 ? 'quarter past' : 'half past';
        const txt = part === "o'clock" ? `${h12} o'clock` : `${part} ${((h % 12) || 12)}`;
        say(h >= 20 || h < 6 ? '🌙 No shadow… it must be night!' : `☀️ It's about ${txt}!`, 2.4);
      });
    }
    function underTrellis() {
      walkTo(1262, 300, () => walkTo(1180, 232, () => {
        pet.mood = 'love'; pet.moodT = 1.6; say(pick(['So pretty! 🌸', 'It smells like spring~', 'Flower tunnel!']), 2);
        for (let i = 0; i < 8; i++) hearts.push({ petal: true, x: 1214 + rand(-40, 35), y: 140 + rand(-10, 25), vx: rand(-15, 15), vy: rand(5, 25), t: 0 });
      }));
    }
    function crossBridge() {
      const fromRight = Math.hypot(pet.x - BRIDGE_PATH[0].x, pet.y - BRIDGE_PATH[0].y) < Math.hypot(pet.x - BRIDGE_PATH[8].x, pet.y - BRIDGE_PATH[8].y);
      const pts = fromRight ? BRIDGE_PATH.slice() : BRIDGE_PATH.slice().reverse();
      walkTo(pts[0].x, pts[0].y, () => {
        pet.ride = { pts, t: 0, durs: pts.slice(1).map(() => 0.42), bridge: true };
        DG.audio.play('pop');
      });
    }
    /** A go on the slide: up the ladder, onto the platform, and wheee down the chute. */
    function slideRide() {
      const foot = slidePt(640, 560);
      walkTo(foot.x + 14, foot.y + 8, () => {
        const pts = [slidePt(625, 520), slidePt(560, 260), slidePt(470, 200), slidePt(320, 185), slidePt(230, 300), slidePt(140, 440), slidePt(70, 520), slidePt(40, 560), { x: SLIDE.x + 34, y: SLIDE.y + 196 }];
        pet.ride = { pts, t: 0, durs: [0.5, 0.35, 0.35, 0.2, 0.25, 0.25, 0.2, 0.3] };
        DG.audio.play('jump');
      });
    }

    /** Off home: walk up to the cottage door, then go inside. */
    function goHome() { if (pet.ride || pet.building) return; walkTo(505, 482, () => { pet.flip = false; say('Home time!', 1); DG.fadeThrough(close); }); } // at the foot of the steps: fade to black, then home
    /* ---------- little things to do: pet, swing, mail, flowers ---------- */
    function heartBurst(x, y, n) { for (let i = 0; i < n; i++) hearts.push({ x: x + rand(-14, 14), y, vx: rand(-20, 20), vy: rand(-70, -45), t: 0 }); }
    function petPet() { // the same as tapping your dumpling at home
      DG.audio.play(DG.stageIndex() === 0 ? 'babysqueak' : 'squeak');
      pet.hop = 1; pet.mood = 'joy'; pet.moodT = 1.3; heartBurst(pet.x, pet.y - PET_SIZE, 3);
      const now = performance.now();
      if (now - lastPet > 900) {
        lastPet = now; DG.addNeeds({ happiness: 3 }); p.care.pets = (p.care.pets || 0) + 1; DG.state.counters.pets = (DG.state.counters.pets || 0) + 1;
        if (DG.state.counters.pets >= 25 && DG.unlock) DG.unlock('bestBuds'); DG.save(); refresh();
      }
      if (DG.hasCoffee() && !pet.building) say('Mm. Yummy coffee ☕', 1.6);
      else if (Math.random() < 0.3) say(pick(['Hehe!', '♥', 'Again!', 'Squee!', 'Purr~']), 1.2);
    }
    function sitOnSwing() {
      walkTo(SWING.stand.x, SWING.stand.y, () => {
        pet.sit = true; pet.sitT = 0; pet.x = SWING.seat.x; pet.y = SWING.seat.y; pet.flip = false;
        DG.audio.play('pop'); DG.addNeeds({ happiness: 2 }); DG.save(); refresh();
      });
    }
    function checkMail() {
      walkTo(MAILBOX.stand.x, MAILBOX.stand.y, () => {
        pet.flip = true; DG.audio.play('click');
        say('📭 No mail today!', 2.2); pop('📭 No mail today', (MAILBOX.x0 + MAILBOX.x1) / 2, MAILBOX.y0 - 10, '#8a5a3a');
      });
    }
    function sniff(f) {
      const [fx, fy] = f, s = standFor(fx, fy + 10, pet);
      walkTo(s.x, s.y, () => {
        pet.flip = fx < pet.x; pet.mood = 'love'; pet.moodT = 1.6; DG.audio.play('pop');
        say(pick(['*sniff sniff* 🌸', 'Mmm, smells lovely!', 'So sweet~', 'Achoo! Hehe']), 1.8); heartBurst(fx, fy - 20, 2);
        for (let i = 0; i < 6; i++) hearts.push({ petal: true, x: fx + rand(-15, 15), y: fy - 10, vx: rand(-25, 25), vy: rand(-50, -20), t: 0 });
        const now = performance.now(); if (now - lastSniff > 8000) { lastSniff = now; DG.addNeeds({ happiness: 2 }); DG.save(); refresh(); }
      });
    }

    /* ---------- tapping: plots, trees and the slide first, otherwise walk; a drag pans the view ---------- */
    let down = null;
    cv.addEventListener('pointerdown', (e) => { DG.audio.unlock(); down = { x: e.clientX, y: e.clientY, pan: panX, moved: false }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 8) down.moved = true; if (down.moved) panX = down.pan - dx / S; });
    cv.addEventListener('pointerup', (e) => {
      if (!down) return; const was = down; down = null;
      if (was.moved || pet.ride || pet.building) return;
      const r = cv.getBoundingClientRect(), q = toYard(e.clientX - r.left, e.clientY - r.top);
      if (Math.abs(q.x - pet.x) < PET_SIZE * 0.6 && q.y < pet.y + 8 && q.y > pet.y - PET_SIZE * 1.3) return petPet();
      if (q.x > SWING.box[0] + 8 && q.x < SWING.box[2] - 8 && q.y > 262 && q.y < SWING.box[3] + 30) return pet.sit ? petPet() : sitOnSwing();
      if (q.x > 390 && q.x < 484 && q.y > 255 && q.y < 390) return goHome(); // the cottage's front door
      if (q.x > MAILBOX.x0 && q.x < MAILBOX.x1 && q.y > MAILBOX.y0 && q.y < MAILBOX.y1) return checkMail();
      const pi = PLOTS.findIndex((pl) => inPoly(pl.c, q.x, q.y));
      if (pi >= 0) { const c = plotCentre(PLOTS[pi]), s = standFor(c.x, c.y, pet); return walkTo(s.x, s.y, () => { pet.flip = c.x < pet.x; tend('plot', pi); }); }
      const ti = TREE_SPOTS.findIndex((t, i) => { const it = yd.trees[i], big = it ? 26 + stageOf(it, true) * 26 : 40; return Math.abs(q.x - t.x) < big * 0.9 && q.y < t.y + 20 && q.y > t.y - big * 2.2; });
      if (ti >= 0) { const t = TREE_SPOTS[ti], s = standFor(t.x, t.y + 30, pet); return walkTo(s.x, s.y, () => { pet.flip = t.x < pet.x; tend('tree', ti); }); }
      for (const k of ['statue', 'sundial', 'bridge', 'trellis']) {
        if (!built[k]) continue; const b = placedBox(k, img('build_' + k));
        if (q.x > b.x && q.x < b.x + b.w && q.y > b.y && q.y < b.y + b.h) return k === 'statue' ? admireStatue() : k === 'sundial' ? readSundial() : k === 'trellis' ? underTrellis() : crossBridge();
      }
      if (built.slide && q.x > SLIDE.x && q.x < SLIDE.x + SLIDE.w && q.y > SLIDE.y && q.y < SLIDE.y + 185) return slideRide();
      const fl = FLOWERS.find(([fx, fy, r]) => Math.hypot((q.x - fx) / 1.4, q.y - fy) < r * 0.75);
      if (fl) return sniff(fl);
      walkTo(q.x, q.y);
    });
    wrap.querySelector('[data-a=home]').onclick = () => { DG.audio.play('click'); goHome(); };
    wrap.querySelector('[data-a=map]').onclick = () => { DG.audio.play('click'); if (DG.TownMap) DG.TownMap.open({ from: 'yard', leave: close }); };
    wrap.querySelector('[data-a=produce]').onclick = () => { DG.audio.play('click'); produceMenu(); };
    wrap.querySelector('[data-a=build]').onclick = () => { DG.audio.play('click'); buildMenu(); };

    /* ---------- drawing ---------- */
    function drawSprite(name, x, y, sc) {
      const im = img(name); if (!im) return;
      const w = im.naturalWidth * sc, h = im.naturalHeight * sc;
      ctx.drawImage(im, x - w / 2, y - h, w, h);
    }
    /** Draws into a small off-screen canvas in yard coordinates, then keeps only what falls inside a mask (traced water etc). */
    const LAY = {};
    function masked(name, box, draw) {
      const m = png(name); if (!m) return;
      const [x0, y0, x1, y1] = box, Q = 2;
      let L = LAY[name]; if (!L) { L = LAY[name] = document.createElement('canvas'); L.width = (x1 - x0) * Q; L.height = (y1 - y0) * Q; }
      const c = L.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, L.width, L.height);
      c.setTransform(Q, 0, 0, Q, -x0 * Q, -y0 * Q); draw(c);
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(m, 0, 0, L.width, L.height); c.globalCompositeOperation = 'source-over';
      ctx.drawImage(L, x0, y0, x1 - x0, y1 - y0);
    }
    /* the pond: the painted water ripples gently, rings spread from a few spots and around the lily pads, light glints drift */
    const pondRings = []; let pondT = 0;
    function drawPond(dt) {
      const bg = img('yard_bg'); if (!bg) return;
      const [x0, y0, x1, y1] = POND_BOX;
      pondT -= dt;
      if (pondT <= 0) { pondT = rand(0.35, 0.8); const spots = [[1340, 470], [1400, 450], [1480, 430], [1550, 455], [1590, 440], [1450, 495], [1520, 500], [1300, 515], [1365, 515]]; const [rx, ry] = pick(spots); pondRings.push({ x: rx + rand(-15, 15), y: ry + rand(-6, 6), t: 0, life: rand(2.2, 3), max: rand(12, 22) }); }
      masked('pond_mask', POND_BOX, (c) => {
        for (let y = y0; y < y1; y += 1.5) { // the water itself wobbles side to side, a different amount on each line
          const off = Math.sin(y * 0.28 - T * 1.8) * 0.7 + Math.sin(y * 0.71 + T * 2.6) * 0.3;
          c.drawImage(bg, x0 * 2, y * 2, (x1 - x0) * 2, 3, x0 + off, y, x1 - x0, 1.5);
        }
        c.lineCap = 'round';
        for (let i = pondRings.length - 1; i >= 0; i--) {
          const r = pondRings[i]; r.t += dt; const k = r.t / r.life; if (k >= 1) { pondRings.splice(i, 1); continue; }
          for (let ring = 0; ring < 2; ring++) {
            const kk = k - ring * 0.18; if (kk <= 0) continue;
            const e = 1 - Math.pow(1 - kk, 2.2), rx = 1 + r.max * e, ry = rx * 0.34, a = (1 - kk) * Math.min(1, kk / 0.1);
            c.beginPath(); c.ellipse(r.x, r.y, rx, ry, 0, 0, TAU); c.lineWidth = 2.4; c.strokeStyle = `rgba(255,255,255,${(a * 0.16).toFixed(3)})`; c.stroke();
            c.lineWidth = 0.9; c.strokeStyle = `rgba(255,255,255,${(a * 0.7).toFixed(3)})`; c.stroke();
            c.beginPath(); c.ellipse(r.x, r.y + 0.5, rx * 0.86, ry * 0.86, 0, 0, Math.PI); c.lineWidth = 0.8; c.strokeStyle = `rgba(10,90,150,${(a * 0.25).toFixed(3)})`; c.stroke();
          }
        }
        for (let i = 0; i < 9; i++) { // soft bands of light drifting across
          const x = 1260 + ((i * 47 + T * 8) % 360), y = 410 + ((i * 29) % 110), a = Math.max(0, Math.sin(T * 0.9 + i * 1.7));
          c.strokeStyle = `rgba(255,255,255,${(a * 0.4).toFixed(3)})`; c.lineWidth = 1;
          c.beginPath(); c.moveTo(x - 7, y); c.quadraticCurveTo(x, y - 1, x + 7, y); c.stroke();
        }
      });
    }
    /** Leaves and blossom swaying: each cut-out of foliage is redrawn in strips, the tops moving a little more than the bottoms. */
    function drawLeaves(front) {
      (front ? [['leaf_bl', 0, 470, 320, 197, 3.1, 1.1], ['leaf_br', 1750, 440, 250, 227, 4.4, 1.1]] : [['leaf_l', 0, 0, 560, 300, 0.0, 1.3], ['leaf_c', 500, 0, 860, 190, 1.7, 1.0]]).forEach(([n, x, y, w, h, ph, amp]) => {
        const im = img(n); if (!im) return;
        const iw = im.naturalWidth, ih = im.naturalHeight, N = 14;
        for (let i = 0; i < N; i++) {
          const k = i / N, sy = (ih * i) / N, sh = ih / N + 1;
          const dx = (Math.sin(T * 1.3 + ph + k * 0.8) * 1.2 + Math.sin(T * 2.9 + ph * 2) * 0.4) * amp * (1 - k * 0.7);
          ctx.drawImage(im, 0, sy, iw, sh, x + dx, y + (h * i) / N, w, (h / N) + 0.6);
        }
      });
    }
    function drawClouds() {
      const im = img('yard_clouds'); if (!im) return;
      // three bands of sky drift at slightly different speeds, back and forth
      [[0, 900, 0], [900, 1500, 1.9], [1500, 2000, 3.7]].forEach(([a, b, ph]) => {
        const dx = Math.sin(T * 0.07 + ph) * 9 + Math.sin(T * 0.031 + ph) * 5;
        ctx.drawImage(im, a * 2, 0, (b - a) * 2, im.naturalHeight, a + dx, 0, b - a, im.naturalHeight / 2);
      });
    }
    const drops = [];
    const newDrop = (age) => { const vy = -rand(100, 128), vx = rand(-1, 1) * rand(3, 19), d = { x: 968 + rand(-1, 1), y: 237, vx, vy, t: 0, w: rand(0.6, 1.2), c: Math.random() < 0.35 };
      if (age) { d.x += vx * age; d.y += vy * age + 117 * age * age; d.vy += 235 * age; } return d; };
    function drawFountain(dt) {
      // the jet: a stream of water shooting up from the top bowl, spraying out and falling back in (every drop moves)
      const NZ = { x: 968, y: 237 };
      if (!drops.warm) { drops.warm = true; for (let i = 0; i < 70; i++) drops.push(newDrop(rand(0, 0.55))); }
      for (let n = Math.round(dt * 130 + Math.random()); n > 0; n--) drops.push(newDrop(0));
      ctx.save(); ctx.lineCap = 'round';
      // the rising column: a soft, slightly wobbling tapered stream
      const wob = Math.sin(T * 9) * 0.6, top = NZ.y - 30 - Math.sin(T * 3.1) * 1.5;
      const cg = ctx.createLinearGradient(0, NZ.y, 0, top); cg.addColorStop(0, 'rgba(200,238,255,0.75)'); cg.addColorStop(1, 'rgba(255,255,255,0.15)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(NZ.x - 2.6, NZ.y); ctx.quadraticCurveTo(NZ.x - 1.6 + wob, (NZ.y + top) / 2, NZ.x - 0.6 + wob, top); ctx.lineTo(NZ.x + 0.6 + wob, top); ctx.quadraticCurveTo(NZ.x + 1.6 + wob, (NZ.y + top) / 2, NZ.x + 2.6, NZ.y); ctx.closePath(); ctx.fill();
      // every drop is a short streak along the way it's moving
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]; d.t += dt; d.vy += 235 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
        if ((d.vy > 0 && d.y > NZ.y + 1) || d.t > 1.6) { if (d.vy > 0 && Math.random() < 0.15) ripples.push({ x: d.x, y: NZ.y + 2, pool: 0, t: 0 }); drops.splice(i, 1); continue; }
        const sp = Math.hypot(d.vx, d.vy), L = Math.min(4, 0.6 + sp * 0.025), a = d.vy < 0 ? 0.75 : 0.9;
        ctx.strokeStyle = d.c ? `rgba(210,240,255,${a})` : `rgba(255,255,255,${a})`; ctx.lineWidth = d.w;
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - (d.vx / sp) * L, d.y - (d.vy / sp) * L); ctx.stroke();
      }
      const gl = ctx.createRadialGradient(NZ.x, top + 2, 0, NZ.x, top + 2, 7); gl.addColorStop(0, `rgba(255,255,255,${(0.55 + 0.2 * Math.sin(T * 7)).toFixed(3)})`); gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl; ctx.fillRect(NZ.x - 8, top - 6, 16, 16); // a little sparkle of spray at the top
      ctx.restore();
      ctx.save(); ctx.lineCap = 'round';
      // spilling over the bowls' rims
      [F_SPILL1, F_SPILL2].forEach((list, li) => list.forEach(([x, y0, y1], i) => {
        ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + (li ? (x - 969) * 0.04 : 0), y1);
        ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(190,235,255,0.35)'; ctx.stroke();
        ctx.lineWidth = 0.9; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.setLineDash([2.5, 3]); ctx.lineDashOffset = -T * 30 - i * 2; ctx.stroke(); ctx.setLineDash([]);
      }));
      // ripples where the water lands, kept inside each pool
      rippleT -= dt;
      if (rippleT <= 0) { rippleT = 0.18; const s = pick(F_SPILL1.concat(F_SPILL2)); ripples.push({ x: s[0] + rand(-1, 1), y: s[2] + 1, pool: s[2] > 270 ? 2 : 1, t: 0 }); }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]; r.t += dt; if (r.t > 1.1) { ripples.splice(i, 1); continue; }
        const P = F_POOLS[r.pool], rr = 2 + r.t * 9, a = 0.7 * (1 - r.t / 1.1);
        ctx.save(); ctx.beginPath(); ctx.ellipse(P.x, P.y, P.rx, P.ry, 0, 0, TAU); ctx.clip();
        ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(r.x, r.y, rr, rr * 0.32, 0, 0, TAU); ctx.stroke();
        ctx.restore();
      }
      // little glints on the water
      F_POOLS.forEach((P, pi) => { for (let i = 0; i < (pi === 2 ? 6 : 2); i++) {
        const ang = i * 2.39 + pi, rx = P.rx * (0.35 + 0.5 * ((i * 0.37) % 1)), x = P.x + Math.cos(ang) * rx, y = P.y + Math.sin(ang) * P.ry * 0.6;
        if (pi === 2 && x > F_PEDESTAL.x0 && x < F_PEDESTAL.x1 && y < F_PEDESTAL.y1) continue;
        const a = Math.max(0, Math.sin(T * 2.2 + i * 1.7 + pi)); if (a < 0.2) continue;
        ctx.fillStyle = `rgba(255,255,255,${(a * 0.85).toFixed(3)})`; const s = 1.2 * a;
        ctx.beginPath(); ctx.moveTo(x, y - s * 2); ctx.lineTo(x + s * 0.5, y); ctx.lineTo(x, y + s * 2); ctx.lineTo(x - s * 0.5, y); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - s * 2, y); ctx.lineTo(x, y + s * 0.5); ctx.lineTo(x + s * 2, y); ctx.lineTo(x, y - s * 0.5); ctx.closePath(); ctx.fill();
      } });
      ctx.restore();
    }
    function drawBirds(dt) {
      birdT -= dt;
      if (birdT <= 0) { // a little flock crosses the sky now and then
        birdT = rand(9, 16); const dir = Math.random() < 0.5 ? 1 : -1, y = rand(18, 70), n = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) birds.push({ x: dir > 0 ? -40 - i * 26 : AW + 40 + i * 26, y: y + i * rand(-6, 8), dir, sp: rand(55, 75), ph: rand(0, 6), s: rand(0.8, 1.1) });
      }
      ctx.strokeStyle = 'rgba(50,45,60,0.75)'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let i = birds.length - 1; i >= 0; i--) {
        const b = birds[i]; b.x += b.dir * b.sp * dt; b.y += Math.sin(T * 1.3 + b.ph) * 0.15;
        if (b.x < -80 || b.x > AW + 80) { birds.splice(i, 1); continue; }
        const f = Math.sin(T * 9 + b.ph) * 3 * b.s, w = 5 * b.s;
        ctx.lineWidth = 1.3 * b.s; ctx.beginPath(); ctx.moveTo(b.x - w, b.y - f); ctx.quadraticCurveTo(b.x - w * 0.4, b.y - f * 0.2 - 1, b.x, b.y); ctx.quadraticCurveTo(b.x + w * 0.4, b.y - f * 0.2 - 1, b.x + w, b.y - f); ctx.stroke();
      }
    }
    function drawPetals(dt) {
      if (petals.length < 14 && Math.random() < dt * 3) petals.push(Math.random() < 0.7 ? { x: rand(40, 560), y: rand(60, 220), vx: rand(6, 16), vy: rand(10, 18), r: rand(0, 6), t: 0 } : { x: rand(1760, 1990), y: rand(470, 560), vx: rand(-14, -4), vy: rand(8, 14), r: rand(0, 6), t: 0 });
      for (let i = petals.length - 1; i >= 0; i--) {
        const q = petals[i]; q.t += dt; q.x += (q.vx + Math.sin(T * 2 + q.r) * 8) * dt; q.y += q.vy * dt; q.r += dt * 2;
        if (q.t > 9) { petals.splice(i, 1); continue; }
        ctx.globalAlpha = Math.min(1, q.t * 2, (9 - q.t) / 2); ctx.fillStyle = '#ffb3cf';
        ctx.beginPath(); ctx.ellipse(q.x, q.y, 2.6, 1.5, q.r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    /** Warm sunlight: a glow from the top right, broad rays that slowly sweep and breathe, and specks of light drifting in them. */
    const motes = Array.from({ length: 34 }, () => ({ x: rand(0, AW), y: rand(60, AH), s: rand(0.8, 2), ph: rand(0, 6), sp: rand(4, 10) }));
    function drawLight() {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(1950, -60, 20, 1950, -60, 820);
      g.addColorStop(0, `rgba(255,236,180,${(0.26 + 0.04 * Math.sin(T * 0.5)).toFixed(3)})`); g.addColorStop(1, 'rgba(255,236,180,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, AW, AH);
      for (let i = 0; i < 7; i++) { // rays fanning down from the sun, each slowly swaying and brightening
        const sw = Math.sin(T * 0.12 + i * 1.1) * 0.04, ang = 2.18 + i * 0.105 + sw, len = 1500;
        const a = 0.05 + 0.045 * (0.5 + 0.5 * Math.sin(T * 0.45 + i * 1.9)), w = 0.035 + 0.012 * Math.sin(T * 0.3 + i);
        const ox = 1950, oy = -60, x1 = ox + Math.cos(ang - w) * len, y1 = oy + Math.sin(ang - w) * len, x2 = ox + Math.cos(ang + w) * len, y2 = oy + Math.sin(ang + w) * len;
        const rg = ctx.createLinearGradient(ox, oy, (x1 + x2) / 2, (y1 + y2) / 2);
        rg.addColorStop(0, `rgba(255,246,205,${a.toFixed(3)})`); rg.addColorStop(0.6, `rgba(255,246,205,${(a * 0.45).toFixed(3)})`); rg.addColorStop(1, 'rgba(255,246,205,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.closePath(); ctx.fill();
      }
      for (const m of motes) { // tiny specks of light floating lazily in the sunbeams
        m.x -= m.sp * 0.016; m.y += Math.sin(T * 0.7 + m.ph) * 0.08; if (m.x < -10) { m.x = AW + 10; m.y = rand(60, AH); }
        const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(T * 1.6 + m.ph));
        ctx.fillStyle = `rgba(255,250,215,${a.toFixed(3)})`; ctx.beginPath(); ctx.arc(m.x, m.y, m.s, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    /** The bench swing: your dumpling sits on it (the swing doesn't move). */
    function drawSwing() {
      const bg = img('yard_bg');
      if (!pet.sit || !bg) return;
      pet.sitT += 1 / 60;
      ctx.save(); // the swing itself stays still (it's part of the picture): your dumpling just sits on it
      DG.draw.dumpling(ctx, { type: p.type, look: p.look, stage: DG.stageIndex(), accessory: p.accessory, trait: DG.traitShown(p), t: T, x: SWING.seat.x, y: SWING.seat.y, size: PET_SIZE * 0.9,
        hop: 0, shadow: false, mood: pet.moodT > 0 ? pet.mood : 'happy' });
      ctx.restore();
      if (pet.sayT > 0) { pet.x = SWING.seat.x; pet.y = SWING.seat.y; }
    }
    function drawHearts(dt) {
      for (let i = hearts.length - 1; i >= 0; i--) {
        const h = hearts[i]; h.t += dt; if (h.t > 1.3) { hearts.splice(i, 1); continue; }
        h.x += h.vx * dt; h.y += h.vy * dt; h.vy += (h.petal ? 40 : 10) * dt;
        ctx.globalAlpha = Math.min(1, (1.3 - h.t) * 2);
        if (h.petal) { ctx.fillStyle = '#ffb3cf'; ctx.beginPath(); ctx.ellipse(h.x, h.y, 2.6, 1.5, h.t * 4, 0, TAU); ctx.fill(); }
        else { ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💗', h.x, h.y); }
        ctx.globalAlpha = 1;
      }
    }
    function frame(now) {
      if (!open_) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
      // walking, or riding the slide
      if (pet.ride) {
        const R = pet.ride; R.t += dt; let k = R.t, i = 0;
        while (i < R.durs.length && k > R.durs[i]) { k -= R.durs[i]; i++; }
        if (i >= R.durs.length) {
          const e = R.pts[R.pts.length - 1]; pet.x = e.x; pet.y = e.y; pet.ride = null; pet.mood = 'joy'; pet.moodT = 1.4;
          if (R.bridge) { DG.addNeeds({ happiness: 2 }); }
          else { pet.hop = 1; say('Wheee! Again!'); DG.addNeeds({ happiness: 5 }); }
          DG.save(); refresh();
        }
        else { const a = R.pts[i], b = R.pts[i + 1], u = k / R.durs[i]; pet.x = a.x + (b.x - a.x) * u; pet.y = a.y + (b.y - a.y) * u; pet.flip = b.x < a.x; if (R.bridge && i === 4 && !R.said) { R.said = true; say(pick(['Hello, fishies! 🐟', 'What a view!', 'Pretty lily pads~']), 1.8); }
          if (!R.bridge && i === 3 && !R.said) { R.said = true; say('Wheee!', 1.2); DG.audio.play('whoosh'); } }
      } else if (pet.walking) { // follow the route, one straight run at a time
        let left = 150 * dt;
        while (left > 0 && pet.walking) {
          const dx = pet.tx - pet.x, dy = pet.ty - pet.y, d = Math.hypot(dx, dy);
          if (d > 3) pet.flip = dx < -0.5 * Math.abs(dy) ? true : dx > 0.5 * Math.abs(dy) ? false : pet.flip; // only turn round for a clear sideways run
          if (d <= left) {
            pet.x = pet.tx; pet.y = pet.ty; left -= d; pet.path.shift();
            if (pet.path.length) { pet.tx = pet.path[0].x; pet.ty = pet.path[0].y; }
            else { pet.walking = false; const cb = pet.onArrive; pet.onArrive = null; if (cb) cb(); }
          } else { pet.x += (dx / d) * left; pet.y += (dy / d) * left; left = 0; }
        }
      }
      if (pet.moodT > 0) pet.moodT -= dt; if (pet.sayT > 0) pet.sayT -= dt; if (pet.hop > 0) pet.hop = Math.max(0, pet.hop - dt * 2.5);
      updateBuild(dt);
      camX += (pet.x - camX) * Math.min(1, dt * 4);

      ctx.fillStyle = '#5aa83c'; ctx.fillRect(0, 0, W, H);
      ctx.save();
      const oy = (H - AH * S) / 2;
      ctx.translate(-camLeft() * S, oy); ctx.scale(S, S);
      ctx.imageSmoothingQuality = 'medium';
      const bg = img('yard_bg'); if (bg) ctx.drawImage(bg, 0, 0, AW, AH);
      drawClouds(); drawBirds(dt); drawLeaves(false); drawLeaves(true); drawFountain(dt); drawPond(dt); drawSwing();
      // an empty mound of soil waiting for a fruit tree (the seedling mound, without the seedling)
      TREE_SPOTS.forEach((t, i) => { if (!yd.trees[i]) drawSprite('tree_mound', t.x, t.y + 14, TREE_SCALE * 0.75); });
      // everything that stands up, nearest the bottom drawn last
      const things = [];
      PLOTS.forEach((pl, i) => { const it = yd.plots[i]; if (!it) return; const s = stageOf(it, false), sp = plotSpots(pl); sp.forEach((q, n) => things.push({ y: q.y, draw: () => drawSprite(it.kind + s, q.x, q.y, VEG_SCALE), ready: s >= 5 && n === 0 ? { x: plotCentre(pl).x, y: plotCentre(pl).y - 34 } : null })); });
      TREE_SPOTS.forEach((t, i) => { const it = yd.trees[i]; if (!it) return; const s = stageOf(it, true); things.push({ y: t.y, draw: () => {
        const r = 18 + s * 16, sg = ctx.createRadialGradient(t.x + 6, t.y + 2, 2, t.x + 6, t.y + 2, r);
        sg.addColorStop(0, 'rgba(30,60,10,0.32)'); sg.addColorStop(1, 'rgba(30,60,10,0)'); ctx.fillStyle = sg;
        ctx.beginPath(); ctx.ellipse(t.x + 6, t.y + 2, r, r * 0.32, 0, 0, TAU); ctx.fill();
        const bare = picked(it, true); drawSprite(it.kind + s + (bare ? '_bare' : ''), t.x, t.y + 8, TREE_SCALE); }, ready: s >= 5 && !picked(it, true) ? { x: t.x, y: t.y - 250 } : null }); });
      if (pet.building && pet.building.k === 'slide') things.push({ y: SLIDE.y + 175, draw: () => { const im = img('build_slide'); if (!im) return; ctx.save(); ctx.globalAlpha = Math.min(0.85, pet.building.t / 3.2); ctx.drawImage(im, ...SLIDE_DRAW); ctx.restore(); } });
      Object.keys(PLACED).forEach((k) => {
        const ghost = pet.building && pet.building.k === k; if (!built[k] && !ghost) return;
        things.push({ y: PLACED[k].sortY, draw: () => { const im = img('build_' + k); if (!im) return; const b = placedBox(k, im); ctx.save(); if (ghost) ctx.globalAlpha = Math.min(0.85, pet.building.t / 3.2); const d = PLACED[k].draw; if (d) ctx.drawImage(im, d[0], d[1], d[2], d[3]); else ctx.drawImage(im, b.x, b.y, b.w, b.h); ctx.restore(); if (!ghost) drawGrass(ctx, img, k, T); } });
      });
      if (built.slide) things.push({ y: SLIDE.y + 175, draw: () => { const im = img('build_slide'); if (im) ctx.drawImage(im, ...SLIDE_DRAW); drawGrass(ctx, img, 'slide', T); } });
      // parts of the painting that stand up: when the dumpling is behind them they're drawn again, over it
      [['occ_fountain', 872, 188, 1062, 338, 330], ['occ_mailbox', 612, 380, 700, 496, 492]].forEach(([n, x0, y0, x1, y1, base]) => {
        things.push({ y: base, draw: () => { const im = img(n); if (im) ctx.drawImage(im, x0, y0, x1 - x0, y1 - y0); } });
      });
      const onBridge = pet.ride && pet.ride.bridge;
      if (built.bridge) things.push({ y: PLACED.bridge.sortY + 1, draw: () => { const im = img('build_bridge_front'), b = placedBox('bridge', img('build_bridge')); if (im) ctx.drawImage(im, b.x, b.y, b.w, b.h); } });
      if (!pet.sit) things.push({ y: onBridge ? PLACED.bridge.sortY + 0.5 : pet.ride ? 1e6 : pet.y, pet: true });
      things.sort((a, b) => a.y - b.y);
      for (const th of things) {
        if (!th.pet) { th.draw(); continue; }
        if (pet.building) drawHammer();
        const step = pet.walking ? Math.abs(Math.sin(T * 10)) * 5 : 0, hop = pet.hop > 0 ? Math.sin(pet.hop * Math.PI) * 18 : 0;
        if (!pet.ride) { ctx.fillStyle = 'rgba(40,70,20,0.22)'; ctx.beginPath(); ctx.ellipse(pet.x, pet.y + 2, PET_SIZE * 0.46, PET_SIZE * 0.1, 0, 0, TAU); ctx.fill(); }
        DG.draw.dumpling(ctx, { coffee: DG.hasCoffee() && !pet.building, type: p.type, look: p.look, stage: DG.stageIndex(), accessory: p.accessory, trait: DG.traitShown(p), t: T, x: pet.x, y: pet.y, size: PET_SIZE,
          hop: step + hop, flip: pet.flip, shadow: false, mood: pet.ride ? 'joy' : pet.moodT > 0 ? pet.mood : 'happy', run: pet.walking ? T * 14 : null });
      }
      drawPetals(dt); drawHearts(dt);
      // a bobbing sparkle over anything that's ready to pick
      for (const th of things) if (th.ready) {
        const b = Math.sin(T * 4) * 4;
        ctx.save(); ctx.translate(th.ready.x, th.ready.y + b);
        ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✨', 0, 1);
        ctx.restore();
      }
      drawLight();
      // speech, pop-up text and building dust
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      if (pet.sayT > 0) {
        ctx.font = '700 15px Fredoka, sans-serif'; const tw = ctx.measureText(pet.say).width + 18, by = pet.y - PET_SIZE * 1.5;
        ctx.fillStyle = 'rgba(255,255,255,0.95)'; DG.roundRect(ctx, pet.x - tw / 2, by - 18, tw, 26, 13); ctx.fill();
        ctx.fillStyle = '#5a3a22'; ctx.fillText(pet.say, pet.x, by);
      }
      for (let i = pops.length - 1; i >= 0; i--) {
        const q = pops[i]; q.t += dt;
        if (q.dust) { if (q.t > 0.9) { pops.splice(i, 1); continue; } ctx.fillStyle = `rgba(240,225,195,${(0.7 * (1 - q.t / 0.9)).toFixed(3)})`; ctx.beginPath(); ctx.arc(q.x, q.y - q.t * 20, 6 + q.t * 14, 0, TAU); ctx.fill(); continue; }
        if (q.t > 1.6) { pops.splice(i, 1); continue; }
        ctx.globalAlpha = Math.min(1, (1.6 - q.t) * 2); ctx.font = '800 18px Fredoka, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = '#fff';
        DG.coinText(ctx, q.text, q.x, q.y - q.t * 30, (t, x, y) => { ctx.strokeText(t, x, y); ctx.fillStyle = q.color; ctx.fillText(t, x, y); }); ctx.globalAlpha = 1;
      }
      ctx.restore();
      raf = requestAnimationFrame(frame);
    }
    DG.Yard._test = { walkTo, pet, crossBridge, toYard, tend, toScreen: null }; // for testing routes and the garden
    raf = requestAnimationFrame(frame);

    function close() {
      open_ = false; cancelAnimationFrame(raf); window.removeEventListener('resize', resize);
      wrap.classList.add('out'); setTimeout(() => wrap.remove(), 220);
      DG.audio.homeTrack(); if (DG.Home && DG.Home.renderHud) DG.Home.renderHud();
    }
  }

  /** your produce basket (for the home food menu), and a picture for each kind */
  const produce = () => garden().produce;
  const produceArt = (k) => (CROPS[k] ? ASSET(k + '5.webp') : null);
  DG.Yard = { open, CROPS, TREES, PRODUCE, BUILDS, MATERIALS, materials, needText, produce, produceArt };
})(window.DG);
