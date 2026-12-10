/* My Pet Dumpling — Dumpling Town map: opens from the door icon as a pop-up over the game.
   The animation (water, ducks, river, waterfall, fountain, cable cars, chimney smoke, butterflies) runs only while the
   map is open. All coordinates are in the map picture's own pixels (941 × 1672). Destinations aren't tappable yet. */
(function (DG) {
  const ASSET = (f) => (window.DG_ASSETS && window.DG_ASSETS[`img/${f}`]) || `img/${f}?v=1`;
  const DUCKS = [
    { x: 726, y: 1240, w: 43, h: 34, src: ASSET('town_duck1.png') },
    { x: 769, y: 1258, w: 38, h: 33, src: ASSET('town_duck2.png') },
  ];
  /** Starts the map's animation inside `stage`; returns a function that stops it. */
  function start(stage) {
  const W = 941, H = 1672;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (id) => stage.querySelector('#tm-' + id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const loadImage = (src) => new Promise((res, rej) => {
    const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src;
  });

  /* ================================================================== */
  /* WATER (canvas) – every effect is clipped to the real water pixels   */
  /* ================================================================== */
  const canvas = $('water');
  const ctx = canvas.getContext('2d');
  let K = 1;                                   // canvas pixels per image pixel

  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    K = Math.max(1, Math.min(2.5, (r.width * dpr) / W));
    canvas.width = Math.round(W * K);
    canvas.height = Math.round(H * K);
    for (const reg of Object.values(regions)) buildRegion(reg);
  }

  // Regions: bounding box + which mask channel marks their water
  const regions = {
    lake:  { x: 400, y: 1062, w: 512, h: 282, ch: 0 },
    basin: { x: 482, y: 940,  w: 100, h: 26,  ch: 0 },
    river: { x: 530, y: 736,  w: 272, h: 110, ch: 1 },
    fall:  { x: 730, y: 664,  w: 66,  h: 94,  ch: 2 },
  };
  let maskData = null;   // ImageData of the full mask (image resolution)
  let mapImg = null;

  function buildRegion(reg) {
    // alpha mask at image resolution
    const small = document.createElement('canvas');
    small.width = reg.w; small.height = reg.h;
    const sctx = small.getContext('2d');
    const id = sctx.createImageData(reg.w, reg.h);
    for (let y = 0; y < reg.h; y++) {
      for (let x = 0; x < reg.w; x++) {
        const si = ((reg.y + y) * W + (reg.x + x)) * 4;
        const di = (y * reg.w + x) * 4;
        id.data[di] = id.data[di + 1] = id.data[di + 2] = 255;
        id.data[di + 3] = maskData.data[si + reg.ch];
      }
    }
    sctx.putImageData(id, 0, 0);
    // scaled mask + working layer at canvas resolution
    reg.mask = document.createElement('canvas');
    reg.mask.width = Math.ceil(reg.w * K); reg.mask.height = Math.ceil(reg.h * K);
    const mctx = reg.mask.getContext('2d');
    mctx.imageSmoothingQuality = 'high';
    mctx.drawImage(small, 0, 0, reg.mask.width, reg.mask.height);
    reg.layer = document.createElement('canvas');
    reg.layer.width = reg.mask.width; reg.layer.height = reg.mask.height;
    reg.lctx = reg.layer.getContext('2d');
  }
  function isWater(ch, x, y, thr = 200) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    return maskData.data[(y * W + x) * 4 + ch] > thr;
  }
  // draw into a region's layer using image coordinates, then clip to its mask
  function paintRegion(reg, draw) {
    const c = reg.lctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, reg.layer.width, reg.layer.height);
    c.setTransform(K, 0, 0, K, -reg.x * K, -reg.y * K);
    draw(c);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(reg.mask, 0, 0);
    c.globalCompositeOperation = 'source-over';
    ctx.drawImage(reg.layer, reg.x * K, reg.y * K);
  }
  // gentle horizontal wobble of the painted water itself
  function wobble(c, reg, t, amp, freq, speed) {
    for (let y = reg.y; y < reg.y + reg.h; y += 2) {
      const off = Math.sin(y * freq - t * speed) * amp + Math.sin(y * freq * 2.7 + t * speed * 1.4) * amp * 0.35;
      c.drawImage(mapImg, reg.x, y, reg.w, 2, reg.x + off, y, reg.w, 2);
    }
  }

  /* ---------- Lake ---------- */
  let lakePoints = [];          // open-water points away from shores/objects
  const ripples = [];
  const lakeFixed = [
    { x: 606, y: 1271, every: 1.6, t: 0,   size: 16 },  // fishing bobber
    { duck: 0, x: 0, y: 0, every: 1.8, t: .6,  size: 22 },  // duck 1
    { duck: 1, x: 0, y: 0, every: 2.0, t: 1.3, size: 20 },  // duck 2
    { x: 612, y: 1314, every: 3.0, t: .4,  size: 30 },  // boat
    { x: 512, y: 1187, every: 3.4, t: 2.0, size: 16 },  // lily pads (left)
    { x: 830, y: 1243, every: 3.6, t: 1.0, size: 18 },  // lily pads (right)
  ];
  const glints = [];
  let lakeTimer = 0;

  // current flowing out from under the bridge arch (arch mouth ≈ x 684–744, y 1090)
  // soft broken arcs that spread out and fade, like water pushing into the lake
  const ARCH = { x: 714, y: 1086 };
  const currents = [];
  let currentTimer = 0;
  function spawnCurrent(age = 0) {
    const mid = rand(0.3, 0.7) * Math.PI;          // which part of the fan
    const span = rand(0.35, 0.7);                   // arc length (radians)
    currents.push({ a0: mid - span / 2, a1: mid + span / 2, r0: rand(6, 12),
                    sp: rand(9, 13), age, life: rand(3.2, 4.2), w: rand(.9, 1.3) });
  }
  for (let i = 0; i < 14; i++) spawnCurrent(rand(0, 3.5));
  function drawCurrents(c, dt) {
    currentTimer -= dt;
    while (currentTimer <= 0) { spawnCurrent(); currentTimer += 0.26; }
    c.lineCap = 'round';
    for (let i = currents.length - 1; i >= 0; i--) {
      const p = currents[i];
      p.age += dt; const k = p.age / p.life;
      if (k >= 1) { currents.splice(i, 1); continue; }
      const r = p.r0 + p.sp * p.age * (1 - k * 0.3);   // slows as it spreads
      const a = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.5 * (1 - k * 0.5);
      if (a <= 0) continue;
      c.beginPath();
      c.ellipse(ARCH.x, ARCH.y, r * 1.25, r * 0.5, 0, p.a0, p.a1);
      c.lineWidth = p.w * 2.6; c.strokeStyle = `rgba(255,255,255,${(a * 0.18).toFixed(3)})`; c.stroke();
      c.lineWidth = p.w;       c.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;        c.stroke();
    }
    // a gentle brighter sheen right at the mouth of the arch
    const g = c.createRadialGradient(ARCH.x, ARCH.y + 4, 0, ARCH.x, ARCH.y + 4, 26);
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(ARCH.x, ARCH.y + 4, 32, 12, 0, 0, Math.PI * 2); c.fill();
  }

  // ducks: sprites cut from the picture. They always face the way they were drawn
  // (left): they paddle forward, then let the water carry them gently back.
  const ducks = DUCKS.map((d, i) => ({
    ...d, img: null, ph: i * 0.08, amp: i ? 9 : 11, bias: i ? -2 : 0,
  }));
  const smooth = (u) => u * u * (3 - 2 * u);
  function duckState(d, t) {
    const p = ((t * 0.07 + d.ph) % 1 + 1) % 1;
    let off, speed;                               // speed > 0 = paddling forward
    if (p < 0.42) { const u = p / 0.42; off = d.amp - 2 * d.amp * smooth(u); speed = 6 * u * (1 - u); }
    else { const u = (p - 0.42) / 0.58; off = -d.amp + 2 * d.amp * smooth(u); speed = 0; }
    const x = d.x + d.bias + off;
    const y = d.y + Math.sin(t * 0.17 + d.ph * 9) * 2;
    return { x, y, speed: Math.min(1, speed / 1.5) };
  }
  function duckPos(d, t) { const s = duckState(d, t); return [s.x, s.y]; }
  function drawDucks(t, dt) {
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    for (const d of ducks) {
      if (!d.img) continue;
      const { x, y, speed } = duckState(d, t);
      const cx = x + d.w / 2, wl = y + d.h - 3;           // centre + waterline
      const bob = Math.sin(t * 2.3 + d.ph * 20) * 0.6;
      // soft reflection / shadow on the water
      ctx.beginPath(); ctx.ellipse(cx, wl + 2.5, d.w * 0.42, 3.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(30,120,170,0.22)'; ctx.fill();
      // V-shaped wake behind (to the right) while paddling
      if (speed > 0.05) {
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.9; ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
          const o = ((t * 7 + k * 5) % 15);
          const sp = 1.2 + o * 0.28;
          ctx.globalAlpha = speed * Math.max(0, 1 - o / 15);
          ctx.beginPath();
          ctx.moveTo(cx + d.w * 0.32 + o + 3, wl - sp); ctx.lineTo(cx + d.w * 0.32 + o, wl);
          ctx.lineTo(cx + d.w * 0.32 + o + 3, wl + sp);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      // the duck – leans forward slightly while paddling
      ctx.save();
      ctx.translate(cx, wl + bob);
      ctx.rotate(Math.sin(t * 2.3 + d.ph * 20 + 0.8) * 0.03 - speed * 0.04);
      ctx.drawImage(d.img, -d.w / 2, -(d.h - 3), d.w, d.h);
      ctx.restore();
    }
    ctx.restore();
  }

  function spawnRipple(x, y, max, life, rings) {
    for (let r = 0; r < rings; r++) ripples.push({ x, y, max, life, age: -r * 0.5 });
  }
  function drawRipples(c, list, dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const r = list[i];
      r.age += dt;
      if (r.age < 0) continue;
      const k = r.age / r.life;
      if (k >= 1) { list.splice(i, 1); continue; }
      const e = 1 - Math.pow(1 - k, 2.2);
      const rx = Math.max(0.5, r.max * e), ry = rx * 0.34;
      const a = (1 - k) * (k < 0.1 ? k / 0.1 : 1);
      c.beginPath();
      c.ellipse(r.x, r.y, rx, ry, 0, 0, Math.PI * 2);
      c.lineWidth = 3.2; c.strokeStyle = `rgba(255,255,255,${(a * 0.18).toFixed(3)})`; c.stroke();
      c.lineWidth = 1.1; c.strokeStyle = `rgba(255,255,255,${(a * 0.75).toFixed(3)})`; c.stroke();
      // darker trough just inside the bright crest
      c.beginPath();
      c.ellipse(r.x, r.y + 0.6, rx * 0.86, ry * 0.86, 0, 0, Math.PI);
      c.lineWidth = 1; c.strokeStyle = `rgba(20,110,170,${(a * 0.22).toFixed(3)})`; c.stroke();
    }
  }
  function drawLake(t, dt) {
    lakeTimer -= dt;
    if (lakeTimer <= 0 && lakePoints.length) {
      const [x, y] = pick(lakePoints);
      spawnRipple(x, y, rand(12, 24), rand(2.4, 3.2), Math.random() < .5 ? 2 : 1);
      lakeTimer = rand(.35, .65);
    }
    for (const f of lakeFixed) {
      if (f.duck !== undefined) {
        const d = ducks[f.duck]; if (!d) continue;
        const [x, y] = duckPos(d, t); f.x = x + d.w / 2; f.y = y + d.h - 2;
      }
      f.t -= dt;
      if (f.t <= 0) { spawnRipple(f.x, f.y, f.size, 2.8, 2); f.t = f.every; }
    }
    paintRegion(regions.lake, (c) => {
      wobble(c, regions.lake, t, 0.8, 0.11, 1.5);
      // drifting light bands
      for (const g of glints) {
        const a = Math.max(0, Math.sin(t * g.sp + g.ph));
        if (g.kind === 'star') {
          const s = g.s * (0.5 + 0.5 * a);
          c.fillStyle = `rgba(255,255,255,${(a * 0.9).toFixed(3)})`;
          c.beginPath();
          c.moveTo(g.x, g.y - s * 2); c.quadraticCurveTo(g.x, g.y, g.x + s * 2, g.y);
          c.quadraticCurveTo(g.x, g.y, g.x, g.y + s * 2); c.quadraticCurveTo(g.x, g.y, g.x - s * 2, g.y);
          c.quadraticCurveTo(g.x, g.y, g.x, g.y - s * 2); c.fill();
        } else {
          const x = g.x + Math.sin(t * 0.4 + g.ph) * 10;
          c.strokeStyle = `rgba(255,255,255,${(a * 0.45).toFixed(3)})`;
          c.lineWidth = 1.2; c.lineCap = 'round';
          c.beginPath(); c.moveTo(x - g.s, g.y); c.quadraticCurveTo(x, g.y - 1.2, x + g.s, g.y); c.stroke();
        }
      }
      drawCurrents(c, dt);
      drawRipples(c, ripples, dt);
    });
    drawDucks(t, dt);
  }

  /* ---------- River ---------- */
  // centre line measured from the water mask, upstream (waterfall) → downstream
  const riverLine = [
    [762, 757], [745, 758], [730, 759], [716, 769], [702, 777], [688, 789],
    [672, 796], [656, 796], [640, 800], [624, 806], [608, 815], [592, 821],
    [576, 825], [560, 829], [536, 836],
  ];
  const riverSegs = []; let riverLen = 0;
  for (let i = 0; i < riverLine.length - 1; i++) {
    const [x1, y1] = riverLine[i], [x2, y2] = riverLine[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    riverSegs.push({ x1, y1, dx: (x2 - x1) / len, dy: (y2 - y1) / len, len, start: riverLen });
    riverLen += len;
  }
  function riverAt(d) {
    let s = riverSegs[riverSegs.length - 1];
    for (const g of riverSegs) if (d <= g.start + g.len) { s = g; break; }
    const k = Math.min(d - s.start, s.len);
    return { x: s.x1 + s.dx * k, y: s.y1 + s.dy * k, nx: -s.dy, ny: s.dx };
  }
  const streaks = [];
  function newStreak(anywhere) {
    return {
      d: anywhere ? rand(0, riverLen) : rand(-10, 10),
      u: rand(-11, 11), len: rand(7, 16), sp: rand(26, 40),
      w: rand(1, 1.8), a: rand(.35, .7), wob: rand(0, 6),
    };
  }
  for (let i = 0; i < 46; i++) streaks.push(newStreak(true));

  function drawRiver(t, dt) {
    paintRegion(regions.river, (c) => {
      wobble(c, regions.river, t, 0.6, 0.2, 2.6);
      c.lineCap = 'round';
      for (const s of streaks) {
        s.d += s.sp * dt;
        if (s.d > riverLen) Object.assign(s, newStreak(false));
        const fade = Math.min(1, s.d / 14, (riverLen - s.d) / 14);
        if (fade <= 0) continue;
        c.beginPath();
        for (let j = 0; j <= 4; j++) {
          const p = riverAt(Math.max(0, s.d - s.len * j / 4));
          const u = s.u + Math.sin(t * 2 + s.wob + j * .4) * 0.8;
          const x = p.x + p.nx * u, y = p.y + p.ny * u * 0.8;
          j ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.lineWidth = s.w * 2.4; c.strokeStyle = `rgba(255,255,255,${(s.a * fade * 0.18).toFixed(3)})`; c.stroke();
        c.lineWidth = s.w;       c.strokeStyle = `rgba(255,255,255,${(s.a * fade).toFixed(3)})`;        c.stroke();
      }
    });
  }

  /* ---------- Waterfall ---------- */
  const fallStreaks = [];
  // the falling sheet, measured from the picture: lip runs (749,693)→(777,689),
  // left edge leans to x≈738 at the bottom, right edge to x≈769
  const fallLeft  = (y) => 749 - 0.2 * (y - 693);
  const fallRight = (y) => 777 - 0.16 * (y - 690);
  const fallLip   = (u) => 699 - 4 * u;
  const FALL_BOTTOM = 750;
  const newFall = (anywhere) => {
    const u = rand(0.03, 0.97);
    const top = fallLip(u);
    return { u, top, y: anywhere ? rand(top, FALL_BOTTOM + 20) : top, len: rand(12, 24), sp: rand(80, 120), w: rand(.9, 1.6), a: rand(.35, .7) };
  };
  const fallX = (u, y) => fallLeft(y) + (fallRight(y) - fallLeft(y)) * u;
  for (let i = 0; i < 52; i++) fallStreaks.push(newFall(true));
  const foam = [];
  let foamTimer = 0;

  function drawFall(t, dt) {
    paintRegion(regions.fall, (c) => {
      c.drawImage(mapImg, regions.fall.x, regions.fall.y, regions.fall.w, regions.fall.h,
                  regions.fall.x, regions.fall.y, regions.fall.w, regions.fall.h);
      c.lineCap = 'round';
      for (const s of fallStreaks) {
        s.y += s.sp * dt;
        if (s.y - s.len > FALL_BOTTOM) Object.assign(s, newFall(false));
        const y0 = Math.max(s.top, s.y - s.len), y1 = Math.min(s.y, FALL_BOTTOM);
        if (y1 <= y0) continue;
        // fade in just under the lip so streaks never start above the water
        const a = s.a * Math.min(1, (y1 - s.top) / 12);
        c.beginPath();
        c.moveTo(fallX(s.u, y0), y0);
        c.lineTo(fallX(s.u, y1), y1);
        c.lineWidth = s.w * 2.2; c.strokeStyle = `rgba(255,255,255,${(a * .2).toFixed(3)})`; c.stroke();
        c.lineWidth = s.w;       c.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;        c.stroke();
      }
    });
    // foam & mist at the base (drawn unclipped, soft)
    foamTimer -= dt;
    while (foamTimer <= 0) {
      foam.push({ x: rand(737, 754), y: rand(748, 754), r: rand(1.8, 3.4), age: 0, life: rand(.7, 1.2), vx: rand(-7, 1), vy: rand(-7, -3) });
      foamTimer += 0.06;
    }
    for (let i = foam.length - 1; i >= 0; i--) {
      const f = foam[i];
      f.age += dt; const k = f.age / f.life;
      if (k >= 1) { foam.splice(i, 1); continue; }
      const x = f.x + f.vx * f.age, y = f.y + f.vy * f.age, r = f.r * (1 + k * 1.4);
      const a = (k < .2 ? k / .2 : 1 - (k - .2) / .8) * 0.55;
      const g = ctx.createRadialGradient(x * K, y * K, 0, x * K, y * K, r * K);
      g.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x * K, y * K, r * K, 0, Math.PI * 2); ctx.fill();
    }
  }

  /* ---------- Fountain ---------- */
  // water spilling over the bowl rim into the basin
  const streams = [
    { x0: 510, y0: 935, cx: 500, cy: 936, x1: 502, y1: 956, ph: 0 },   // left
    { x0: 558, y0: 935, cx: 568, cy: 936, x1: 566, y1: 956, ph: 1.7 }, // right
    { x0: 535, y0: 937, cx: 535, cy: 946, x1: 535, y1: 957, ph: 3.1 }, // front, over the column
  ];
  const basinRipples = [];
  const splashes = [];
  let basinTimer = 0, splashTimer = 0;

  function drawFountain(t, dt) {
    // ripples where the streams land (clipped to basin water)
    basinTimer -= dt;
    if (basinTimer <= 0) {
      const s = pick(streams);
      basinRipples.push({ x: s.x1 + rand(-1, 1), y: s.y1 - 1, max: rand(7, 11), life: 1.1, age: 0 });
      basinTimer = 0.18;
    }
    paintRegion(regions.basin, (c) => {
      wobble(c, regions.basin, t, 0.5, 0.5, 3);
      drawRipples(c, basinRipples, dt);
    });

    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.lineCap = 'round';
    for (const s of streams) {
      const path = () => { ctx.beginPath(); ctx.moveTo(s.x0, s.y0); ctx.quadraticCurveTo(s.cx, s.cy, s.x1, s.y1); };
      const sway = Math.sin(t * 6 + s.ph) * 0.25;
      ctx.save(); ctx.translate(sway, 0);
      // a soft sheet of water made of a few thin strands
      path(); ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(160,225,250,0.45)'; ctx.stroke();
      for (let k = -1; k <= 1; k++) {
        ctx.save(); ctx.translate(k * 0.7, 0);
        path(); ctx.lineWidth = 0.8;
        ctx.strokeStyle = `rgba(255,255,255,${k ? 0.55 : 0.85})`;
        ctx.setLineDash([2.5 + k, 2.5]); ctx.lineDashOffset = -t * (30 + k * 6) - s.ph * 5 - k * 2;
        ctx.stroke(); ctx.restore();
      }
      ctx.setLineDash([]);
      // lip highlight on the rim where water spills over
      ctx.beginPath(); ctx.ellipse(s.x0, s.y0, 2, .8, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(235,250,255,0.6)'; ctx.fill();
      ctx.restore();
    }
    // splash droplets
    splashTimer -= dt;
    while (splashTimer <= 0) {
      const s = pick(streams);
      splashes.push({ x: s.x1, y: s.y1 - 0.5, vx: rand(-14, 14), vy: rand(-26, -12), age: 0 });
      splashTimer += 0.03;
    }
    for (let i = splashes.length - 1; i >= 0; i--) {
      const p = splashes[i];
      p.age += dt; p.vy += 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.age > 0.6) { splashes.splice(i, 1); continue; }
      ctx.beginPath(); ctx.arc(p.x, p.y, 0.75, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(245,253,255,${(0.95 * (1 - p.age / 0.6)).toFixed(3)})`; ctx.fill();
    }
    ctx.restore();
  }

  /* ================================================================== */
  /* SKI LIFT – cables + moving gondolas (SVG)                           */
  /* ================================================================== */
  const cablesG = $('cables');
  const carsG = $('cars');
  const cableUp   = [[523, 616], [578, 560], [604, 523], [651, 509]];
  const cableDown = [[666, 513], [619, 525], [598, 563], [531, 624]];
  [cableUp, cableDown].forEach(pts =>
    el('polyline', { points: pts.map(p => p.join(',')).join(' ') }, cablesG));

  function measure(pts) {
    const segs = []; let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, y2 - y1);
      segs.push({ x1, y1, x2, y2, len, start: total }); total += len;
    }
    return { segs, total };
  }
  function pointAt(m, d) {
    for (const s of m.segs) {
      if (d <= s.start + s.len) {
        const t = (d - s.start) / s.len;
        return [s.x1 + (s.x2 - s.x1) * t, s.y1 + (s.y2 - s.y1) * t];
      }
    }
    const s = m.segs[m.segs.length - 1]; return [s.x2, s.y2];
  }
  function makeCar(color) {
    const g = el('g', {}, carsG);
    el('line', { x1: 0, y1: 0, x2: 0, y2: 12, stroke: '#4b5563', 'stroke-width': 1.4 }, g);
    el('rect', { x: -3, y: -1.5, width: 6, height: 3, rx: 1, fill: '#374151' }, g);
    el('rect', { x: -10, y: 11, width: 20, height: 15, rx: 4, fill: color, stroke: '#7a2318', 'stroke-width': 1 }, g);
    el('rect', { x: -8, y: 14, width: 16, height: 5.5, rx: 1.5, fill: '#fff4dd' }, g);
    el('line', { x1: 0, y1: 14, x2: 0, y2: 19.5, stroke: color, 'stroke-width': 1.2 }, g);
    el('rect', { x: -10, y: 23, width: 20, height: 3, rx: 1.5, fill: '#9b2d20' }, g);
    return g;
  }
  const lines = [measure(cableUp), measure(cableDown)];
  const cars = [];
  const CAR_SPEED = 13;
  const PER_CABLE = 3;
  lines.forEach((m, li) => {
    for (let i = 0; i < PER_CABLE; i++) {
      cars.push({ g: makeCar(li ? '#e35d4a' : '#e14b3b'), m, d: (m.total / PER_CABLE) * i + li * 20, ph: rand(0, 6) });
    }
  });

  /* ================================================================== */
  /* CHIMNEY SMOKE (SVG)                                                 */
  /* ================================================================== */
  const smokeG = $('smoke');
  const chimneys = [
    { x: 127, y: 1090, every: .5,  t: 0,  scale: 1.1 },  // My Yard cottage
    { x: 830, y: 571,  every: .65, t: .3, scale: .8 },   // ski lodge
  ];
  const puffs = [];
  function spawnPuff(ch) {
    const c = el('circle', { r: 1, fill: 'url(#tm-puffgrad)' }, smokeG);
    puffs.push({ c, x0: ch.x + rand(-1.5, 1.5), y0: ch.y, age: 0, life: rand(3.2, 4.2), s: ch.scale, drift: rand(10, 22), ph: rand(0, 6) });
  }

  /* ================================================================== */
  /* BUTTERFLIES (SVG)                                                   */
  /* ================================================================== */
  const bfG = $('butterflies');
  const bfDefs = [
    { color: '#ffd23f', edge: '#e0a400', cx: 312, cy: 664, ax: 70, ay: 30 },
    { color: '#7ec8ff', edge: '#3a8fd6', cx: 342, cy: 650, ax: 60, ay: 35 },
    { color: '#ff9ed1', edge: '#e05a9c', cx: 190, cy: 720, ax: 80, ay: 25 },
    { color: '#ffb35c', edge: '#e07a1f', cx: 420, cy: 700, ax: 45, ay: 40 },
    { color: '#c9a7ff', edge: '#8c62e0', cx: 170, cy: 1215, ax: 90, ay: 30 },
    { color: '#fff3a3', edge: '#d8b52a', cx: 360, cy: 1265, ax: 60, ay: 28 },
  ];
  const butterflies = bfDefs.map(d => {
    const g = el('g', {}, bfG);
    const wings = [];
    for (const side of [-1, 1]) {
      const w = el('g', {}, g);
      el('ellipse', { cx: side * 4.2, cy: -2.5, rx: 4.6, ry: 3.6, fill: d.color, stroke: d.edge, 'stroke-width': .7,
        transform: `rotate(${side * 25} ${side * 4.2} -2.5)` }, w);
      el('ellipse', { cx: side * 3.2, cy: 2.8, rx: 3, ry: 2.4, fill: d.color, stroke: d.edge, 'stroke-width': .7 }, w);
      el('circle', { cx: side * 4.5, cy: -3, r: 1, fill: '#fff', opacity: .8 }, w);
      wings.push(w);
    }
    el('ellipse', { cx: 0, cy: 0, rx: 1, ry: 4.4, fill: '#4a3426' }, g);
    el('path', { d: 'M0,-4 Q-2,-8 -3,-8.5 M0,-4 Q2,-8 3,-8.5', stroke: '#4a3426', 'stroke-width': .6, fill: 'none' }, g);
    return { ...d, g, wings, fx: rand(.18, .3), fy: rand(.3, .5), ph: rand(0, 6), flapSp: rand(16, 22), px: d.cx };
  });

  /* A little bao on the adoption house's gable, just above its sign (picture px), with a gentle bob */
  function drawAdoptionBao(t) {
    if (!DG.draw || !DG.draw.dumpling) return;
    ctx.save(); ctx.setTransform(K, 0, 0, K, 0, 0);
    const hop = Math.max(0, Math.sin(t * 2.2)) * 1.6;
    DG.draw.dumpling(ctx, { type: 'bao', x: 788, y: 899, size: 30, hop, shadow: false, t, mood: 'happy', blink: false, squash: hop < 0.2 ? 0.03 : 0 });
    ctx.restore();
  }

  /* ================================================================== */
  /* MAIN LOOP                                                           */
  /* ================================================================== */
  let last = performance.now();
  let time = 0;
  let waterReady = false;
  let raf = 0, stopped = false;

  function frame(now) {
    if (stopped || !stage.isConnected) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now; time += dt;

    if (waterReady) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawRiver(time, dt);
      drawFall(time, dt);
      drawLake(time, dt);
      drawFountain(time, dt);
      drawAdoptionBao(time);
    }

    // cable cars
    for (const c of cars) {
      c.d += CAR_SPEED * dt;
      if (c.d > c.m.total) c.d -= c.m.total;
      const [x, y] = pointAt(c.m, c.d);
      const edge = Math.min(c.d, c.m.total - c.d);
      const sway = Math.sin(time * 1.6 + c.ph) * 3;
      c.g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${sway.toFixed(2)})`);
      c.g.setAttribute('opacity', Math.min(1, edge / 12).toFixed(3));
    }

    // smoke
    for (const ch of chimneys) {
      ch.t -= dt;
      if (ch.t <= 0) { spawnPuff(ch); ch.t = ch.every; }
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.age += dt; const k = p.age / p.life;
      if (k >= 1) { p.c.remove(); puffs.splice(i, 1); continue; }
      const y = p.y0 - 62 * p.s * k;
      const x = p.x0 + p.drift * p.s * k + Math.sin(p.age * 1.8 + p.ph) * 3 * k;
      const r = (2.5 + 11 * Math.sqrt(k)) * p.s;
      const op = k < .1 ? k / .1 * .92 : .92 * (1 - (k - .1) / .9);
      p.c.setAttribute('cx', x.toFixed(2));
      p.c.setAttribute('cy', y.toFixed(2));
      p.c.setAttribute('r', r.toFixed(2));
      p.c.setAttribute('opacity', op.toFixed(3));
    }

    // butterflies
    for (const b of butterflies) {
      const t = time + b.ph;
      const x = b.cx + Math.sin(t * b.fx * 2) * b.ax + Math.sin(t * 1.3) * 6;
      const y = b.cy + Math.sin(t * b.fy * 2 + 1) * b.ay + Math.sin(t * 3.1) * 3;
      const vx = x - b.px; b.px = x;
      const dir = vx >= 0 ? 1 : -1;
      const tilt = Math.max(-25, Math.min(25, vx * 40));
      b.g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(dir * 15 + tilt * .3).toFixed(1)}) scale(1.1)`);
      const flap = .25 + .75 * Math.abs(Math.cos(t * b.flapSp));
      for (const w of b.wings) w.setAttribute('transform', `scale(${flap.toFixed(3)} 1)`);
    }

    raf = requestAnimationFrame(frame);
  }

  // load the map + water mask, then start the water
  ducks.forEach(d => loadImage(d.src).then(img => { d.img = img; }).catch(() => {}));
  Promise.all([loadImage(stage.querySelector('.tm-map').src), loadImage(ASSET('town_water.png'))])
    .then(([map, mask]) => {
      if (stopped) return;
      mapImg = map;
      const mc = document.createElement('canvas');
      mc.width = W; mc.height = H;
      const mctx = mc.getContext('2d');
      mctx.drawImage(mask, 0, 0);
      maskData = mctx.getImageData(0, 0, W, H);
      // open-water spawn points for random lake ripples
      for (let y = 1075; y < 1335; y += 4) {
        for (let x = 410; x < 905; x += 4) {
          if (isWater(0, x, y) && isWater(0, x - 16, y) && isWater(0, x + 16, y) &&
              isWater(0, x, y - 5) && isWater(0, x, y + 5)) lakePoints.push([x, y]);
        }
      }
      for (let i = 0; i < 22; i++) {
        const [x, y] = pick(lakePoints);
        glints.push({ x, y, s: rand(1.6, 3), sp: rand(.9, 1.8), ph: rand(0, 6), kind: i < 9 ? 'star' : 'band' });
        if (glints[i].kind === 'band') glints[i].s = rand(6, 12);
      }
      resize();
      window.addEventListener('resize', resize);
      waterReady = true;
    })
    .catch(() => { /* water stays static if the images fail to load */ });

  raf = requestAnimationFrame(frame);

    return () => { stopped = true; cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }

  /* ---------- Footprints: plodding from your front door to where you're going, along the paths ---------- */
  const DOOR = [197, 1232];
  const ROUTES = {
    // down the stepping stones, along the winding path, round the bottom of the square and up to the fountain
    town: [DOOR, [204, 1256], [222, 1276], [255, 1283], [290, 1282], [318, 1268], [345, 1244], [362, 1205], [353, 1165], [351, 1130], [365, 1106], [398, 1086], [425, 1070], [395, 1058], [350, 1054], [318, 1036], [308, 1004], [340, 976], [420, 966], [470, 972]],
    // out of the door and round into the garden
    yard: [DOOR, [204, 1256], [196, 1276], [168, 1284], [134, 1276]],
    // the town route as far as the café, then up the lane past the swings into the meadow park
    park: [DOOR, [204, 1256], [222, 1276], [255, 1283], [290, 1282], [318, 1268], [345, 1244], [362, 1205], [353, 1165], [351, 1130], [365, 1106], [398, 1086], [425, 1070], [395, 1058], [350, 1054], [318, 1036], [308, 1004], [340, 976], [400, 952], [440, 915], [452, 872], [440, 830], [410, 795], [365, 770], [310, 752], [255, 740]],
  };
  /** From where you are to where you're going: back along your own route as far as the paths split, then out along the new one. */
  function routeBetween(from, to) {
    const a = ROUTES[from] || [DOOR], b = ROUTES[to];
    let n = 0; while (n < a.length && n < b.length && a[n][0] === b[n][0] && a[n][1] === b[n][1]) n++; // the same spot on both routes
    if (a === b || n === 0) return b;
    return a.slice(n - 1).reverse().concat(b.slice(n));
  }
  /** A smooth curve through the route's points, sampled every few pixels. */
  function smoothPath(pts) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let k = 0; k < 10; k++) {
        const t = k / 10, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  /** Lays footprints along the route one by one, then calls done. */
  function footprints(svg, route, done) {
    const NS = 'http://www.w3.org/2000/svg', path = smoothPath(route), GAP = 28, SIDE = 8;
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'tm-steps'); svg.appendChild(g);
    const prints = [];
    let acc = GAP * 0.5, n = 0;
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1], [bx, by] = path[i], seg = Math.hypot(bx - ax, by - ay);
      while (acc <= seg) {
        const t = acc / seg, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, ang = Math.atan2(by - ay, bx - ax);
        const side = n % 2 ? 1 : -1, px = x - Math.sin(ang) * SIDE * side, py = y + Math.cos(ang) * SIDE * side;
        prints.push({ x: px, y: py, deg: ang * 180 / Math.PI + 90 });
        n++; acc += GAP;
      }
      acc -= seg;
    }
    const make = (p) => {
      const f = document.createElementNS(NS, 'g');
      f.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.deg.toFixed(1)})`);
      f.innerHTML = '<ellipse cx="0" cy="2.5" rx="6.5" ry="8.5"/><circle cx="-5.4" cy="-8.6" r="2.7"/><circle cx="0" cy="-10.8" r="2.9"/><circle cx="5.4" cy="-8.6" r="2.7"/>';
      g.appendChild(f); requestAnimationFrame(() => f.classList.add('on'));
    };
    const STEP = Math.max(45, Math.min(85, 1700 / prints.length)); // a short trip plods slower
    let i = 0, timer = 0;
    const next = () => {
      if (!g.isConnected) return;
      if (i >= prints.length) { timer = setTimeout(done, 350); return; }
      make(prints[i]); if (i % 2 === 0 && DG.audio) DG.audio.play('plod');
      i++; timer = setTimeout(next, STEP);
    };
    next();
    return () => clearTimeout(timer);
  }

  /** Changing places: the screen fades to black, `mid` swaps the scene while it's dark, then it fades back in. */
  DG.fadeThrough = function (mid) {
    const f = document.createElement('div'); f.className = 'tn-fade tn-fade-walk'; document.body.appendChild(f);
    requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add('on')));
    setTimeout(() => {
      try { mid(); } catch (e) { console.error(e); }
      setTimeout(() => { f.classList.remove('on'); setTimeout(() => f.remove(), 1200); }, 250);
    }, 1150);
  };

  let close = null;
  /** Shows the map. Tap the red ✕, tap outside the map, or press Escape to close it. */
  function open(opts) {
    if (close) return;
    const from = (opts && opts.from) || 'home', leave = (opts && opts.leave) || null;
    const away = from === 'town' || from === 'park';
    const HERE = { town: [503, 978], park: [255, 732] };
    const young = DG.stageIndex() < 1; // a Baby may play in its own yard; the town and the park open at Small
    const wrap = document.createElement('div');
    wrap.className = 'tm-wrap';
    // the card is cut out of the picture (x 10–931, y 297–1420), so only it shows, floating over your house;
    // the inner box keeps the picture's full 941 × 1672 coordinates for all the animations
    wrap.innerHTML = `<div class="tm-stage" role="dialog" aria-label="Dumpling Town map"><div class="tm-inner">
        <img class="tm-map" src="${ASSET('town_map.webp').replace('v=1', 'v=3')}" alt="Dumpling Town: choose a destination" draggable="false">
        <canvas class="tm-fx" id="tm-water" aria-hidden="true"></canvas>
        <svg class="tm-fx" viewBox="0 0 941 1672" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <defs><radialGradient id="tm-puffgrad" cx="40%" cy="35%" r="65%"><stop offset="0%" stop-color="#ffffff"/><stop offset="70%" stop-color="#f1f1f4"/><stop offset="100%" stop-color="#dcdde4"/></radialGradient></defs>
          <g id="tm-cables" fill="none" stroke="#4b5563" stroke-width="1.6" stroke-linecap="round"></g>
          <g id="tm-cars"></g><g id="tm-smoke"></g><g id="tm-butterflies"></g>
        </svg>
        <button class="tm-spot" data-go="town" aria-label="Go to Dumpling Town" style="left:calc(270 / 941 * 100%);top:calc(770 / 1672 * 100%);width:calc(500 / 941 * 100%);height:calc(300 / 1672 * 100%)"><i class="tm-pill" style="left:14.40%;top:71.67%;width:64.60%;height:22.67%"></i>${young ? '<b class="tm-lock">🔒</b>' : ''}</button>
        <button class="tm-spot" data-go="yard" aria-label="Go to My Yard" style="left:calc(60 / 941 * 100%);top:calc(1080 / 1672 * 100%);width:calc(330 / 941 * 100%);height:calc(300 / 1672 * 100%)"><i class="tm-pill" style="left:15.15%;top:70.00%;width:77.88%;height:26.67%"></i></button>
        <button class="tm-spot" data-go="park" aria-label="Go to Dumpling Park" style="left:calc(40 / 941 * 100%);top:calc(600 / 1672 * 100%);width:calc(400 / 941 * 100%);height:calc(205 / 1672 * 100%)"><i class="tm-pill" style="left:20.50%;top:67.32%;width:66.50%;height:31.71%"></i>${young ? '<b class="tm-lock">🔒</b>' : ''}</button>
        <button class="tm-spot" data-soon="lake" aria-label="Dumpling Lake, coming soon" style="left:calc(480 / 941 * 100%);top:calc(1100 / 1672 * 100%);width:calc(440 / 941 * 100%);height:calc(170 / 1672 * 100%)"><i class="tm-pill" style="left:19.77%;top:24.71%;width:62.73%;height:41.18%"></i></button>
        <button class="tm-spot" data-soon="snowy" aria-label="Mt. Snowy, coming soon" style="left:calc(290 / 941 * 100%);top:calc(490 / 1672 * 100%);width:calc(290 / 941 * 100%);height:calc(130 / 1672 * 100%)"><i class="tm-pill" style="left:5.86%;top:20.77%;width:84.48%;height:56.15%"></i></button>
        <div class="tm-sub" style="left:calc(150 / 941 * 100%);top:calc(777 / 1672 * 100%);width:calc(220 / 941 * 100%);height:calc(20 / 1672 * 100%)">Soccer • Pickleball • Climbing</div>
        <div class="tm-sub" style="left:calc(360 / 941 * 100%);top:calc(1024 / 1672 * 100%);width:calc(290 / 941 * 100%);height:calc(23 / 1672 * 100%)">Shops • Café • Dumpling Adoption</div>
        <div class="tm-sub" style="left:calc(114 / 941 * 100%);top:calc(1331 / 1672 * 100%);width:calc(234 / 941 * 100%);height:calc(22 / 1672 * 100%)">Home • Garden • Daily Life</div>
        ${away ? `<div class="tm-home" style="left:calc(190 / 941 * 100%);top:calc(1092 / 1672 * 100%);width:calc(128 / 941 * 100%);height:calc(30 / 1672 * 100%)">My Home</div>
        <div class="tm-here" style="left:calc(${HERE[from][0]} / 941 * 100%);top:calc(${HERE[from][1]} / 1672 * 100%)"><span>📍 You are here!</span></div>` : ''}
        <button class="tm-x" aria-label="Close the map"></button>
      </div></div>`;
    document.body.appendChild(wrap);
    const stage = wrap.querySelector('.tm-stage');
    let stop = null;
    const img = stage.querySelector('.tm-map');
    const go = () => { if (close && !stop) stop = start(stage); };
    if (img.complete && img.naturalWidth) requestAnimationFrame(go); else img.addEventListener('load', go, { once: true });
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    close = () => {
      if (stop) stop(); stop = null; if (walking) walking();
      document.removeEventListener('keydown', onKey);
      wrap.classList.add('out'); setTimeout(() => wrap.remove(), 220);
      close = null;
    };
    stage.querySelector('.tm-x').onclick = () => { if (DG.audio) DG.audio.play('click'); close(); };
    // choosing a place: footprints plod there from your front door, then off you go
    let walking = null;
    const tipOn = (b, text) => { const old = b.querySelector('.tm-soon'); if (old) old.remove(); const tip = document.createElement('span'); tip.className = 'tm-soon'; tip.textContent = text; b.appendChild(tip); setTimeout(() => tip.remove(), 1600); };
    const goTo = (where, then) => {
      if (walking) return;
      if (young && where !== 'yard' && where !== from) {
        const nx = DG.nextStage(); if (DG.audio) DG.audio.play('bad'); tipOn(stage.querySelector(`[data-go=${where}]`), '🔒 Opens at Small');
        DG.ui.toast(`🔒 ${DG.ui.esc(DG.pet().name)} can visit ${where === 'town' ? 'Dumpling Town' : 'the park'} as a <b>Small</b> dumpling${nx && nx.index === 1 ? ` — in <b>${DG.fmtDuration(nx.msLeft)}</b>` : ''}.`);
        return;
      }
      if (where === from) { if (DG.audio) DG.audio.play('click'); close(); return; } // you're already here
      if (DG.audio) DG.audio.play('click');
      stage.classList.add('tm-walking');
      walking = footprints(stage.querySelector('svg.tm-fx'), routeBetween(from, where), () => { if (!close) return; DG.fadeThrough(() => { if (close) close(); if (leave) leave(); then(); }); });
    };
    stage.querySelector('[data-go=town]').onclick = () => goTo('town', () => { if (DG.Town) DG.Town.open(); });
    stage.querySelector('[data-go=yard]').onclick = () => goTo('yard', () => { if (DG.Yard) DG.Yard.open(); });
    stage.querySelector('[data-go=park]').onclick = () => goTo('park', () => { if (DG.Park) DG.Park.open(); });
    stage.querySelectorAll('[data-soon]').forEach((b) => b.onclick = () => {
      if (DG.audio) DG.audio.play('click');
      tipOn(b, 'Coming soon!');
    });
    wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) close(); });
    document.addEventListener('keydown', onKey);
    if (DG.audio) DG.audio.play('whoosh');
  }
  DG.TownMap = { open, close: () => close && close() };
})(window.DG);
