/* My Pet Dumpling — the cozy home: care, play, personality moments */
(function (DG) {
  const R = DG.ROOM, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  let root, canvas, ctx, raf = 0, last = 0, T = 0, hudAcc = 0, lastPet = 0;
  const P = {
    x: R.spots.home.x, y: R.spots.home.y, tx: 0, ty: 0, walking: false, onArrive: null, flip: false,
    hop: 0, hopV: 0, squash: 0, rot: 0, mood: null, moodT: 0, speech: '', speechT: 0,
    blinkT: 2, blinkOn: 0, action: null, actionT: 0, momentT: 10, zzzT: 0,
  };
  let parts = [], bowlFood = null, busy = false, play = null, partyT = 0;

  const size = () => 150 * DG.stage().scale;
  const pname = () => DG.ui.esc(DG.pet().name);
  function say(text, dur) { P.speech = text; P.speechT = dur || 2.2; }
  function hearts(n, color) {
    for (let i = 0; i < n; i++) parts.push({ kind: 'heart', x: P.x + rand(-30, 30), y: P.y - size() * 0.9 - P.hop, vx: rand(-40, 40), vy: rand(-120, -60),
      size: rand(9, 15), life: 1.4, max: 1.4, color });
  }
  function floatText(text, color, x, y) {
    parts.push({ kind: 'text', text, x: x || P.x, y: y || P.y - size() * 1.1, vy: -40, size: 22, life: 1.6, max: 1.6, color: color || '#e8607a', bold: true });
  }
  function walkTo(spot, cb) { const w = route(P.x, P.y, spot.x, spot.y, size()); const n = w.shift(); P.path = w; P.tx = n.x; P.ty = n.y; P.walking = true; P.onArrive = cb || null; P.action = null; }
  /* The furniture is solid: each piece blocks the patch of floor it stands on, so dumplings walk round it.
     Footprints are the floor under each piece (where it's depth-sorted from), widened by half a dumpling. */
  const FOOT = { tub: [1, 0.5], bowl: [1, 0.5], basket: [1, 0.5], bed: [0.94, 0.45] }; // [bottom, depth] as parts of the piece's height
  function footprints(sz) {
    const rx = Math.min(64, sz * 0.3), py = 7;
    return Object.keys(FOOT).filter((k) => R[k] && R[k].w > 0 && R[k].x > -999).map((k) => {
      const b = R[k], bot = b.y + b.h * FOOT[k][0] - 4, top = bot - b.h * FOOT[k][1];
      return { x0: b.x - rx, x1: b.x + b.w + rx, y0: top - py, y1: bot + py, raw: { x0: b.x, x1: b.x + b.w, y0: top, y1: bot } };
    });
  }
  const inside = (o, x, y) => x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1;
  function crosses(o, ax, ay, bx, by) { // does the straight line a→b pass through o's inside?
    let t0 = 0, t1 = 1; const dx = bx - ax, dy = by - ay, e = 0.5;
    for (const [p, q] of [[-dx, ax - (o.x0 + e)], [dx, o.x1 - e - ax], [-dy, ay - (o.y0 + e)], [dy, o.y1 - e - ay]]) {
      if (p === 0) { if (q < 0) return false; continue; }
      const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return t0 < t1;
  }
  /** The way from (ax,ay) to (bx,by) round the furniture: a list of points ending at the goal. */
  function route(ax, ay, bx, by, sz) {
    for (const k of [1, 0.5, 0.15]) { const w = routeAt(ax, ay, bx, by, sz * k); if (w) return w; } // a big dumpling squeezes through tight gaps
    return [{ x: bx, y: by }];
  }
  function routeAt(ax, ay, bx, by, sz) {
    let obs = footprints(sz).filter((o) => !inside(o, ax, ay)); // already standing in one (dropped there): just walk out
    for (const o of obs) if (inside(o.raw, bx, by)) { // asked to stand in the furniture: stop just in front of it
      const opts = [[bx, o.y1 + 1], [o.x0 - 1, by], [o.x1 + 1, by], [bx, o.y0 - 1]].filter(([x, y]) => x > 40 && x < R.W - 40 && y >= (R.walkMin || 410) - 10);
      if (opts.length) [bx, by] = opts.sort((p, q) => Math.hypot(p[0] - bx, p[1] - by) - Math.hypot(q[0] - bx, q[1] - by))[0];
    }
    obs = obs.filter((o) => !inside(o, bx, by)); // a spot right beside a piece (the bowl, the bath) is fine
    if (!obs.some((o) => crosses(o, ax, ay, bx, by))) return [{ x: bx, y: by }];
    const yMin = (R.walkMin || 410) - 30, yMax = (CAM.on ? CAM.walkMax : 495) + 30;
    const nodes = [{ x: ax, y: ay }, { x: bx, y: by }];
    obs.forEach((o) => [[o.x0 - 2, o.y0 - 2], [o.x1 + 2, o.y0 - 2], [o.x0 - 2, o.y1 + 2], [o.x1 + 2, o.y1 + 2]].forEach(([x, y]) => {
      if (x > 20 && x < R.W - 20 && y > yMin && y < yMax && !obs.some((q) => inside(q, x, y))) nodes.push({ x, y });
    }));
    const n = nodes.length, dist = Array(n).fill(Infinity), prev = Array(n).fill(-1), done = Array(n).fill(false); dist[0] = 0;
    for (;;) {
      let u = -1; for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || u === 1) break; done[u] = true;
      for (let v = 0; v < n; v++) {
        if (done[v]) continue; const a = nodes[u], b = nodes[v];
        if (obs.some((o) => crosses(o, a.x, a.y, b.x, b.y))) continue;
        const d = dist[u] + Math.hypot(a.x - b.x, a.y - b.y); if (d < dist[v]) { dist[v] = d; prev[v] = u; }
      }
    }
    if (prev[1] < 0) return null; // no way round at this size
    const out = []; for (let i = 1; i > 0; i = prev[i]) out.unshift({ x: nodes[i].x, y: nodes[i].y });
    return out;
  }
  function wakeIfAsleep() { if (DG.pet().asleep) wake(false); }

  /* EXPERIMENT (easy to undo): trophies as a mini button beside Settings instead of in the bottom bar.
     Set to false to put the Trophies icon back in the bottom bar and remove the header button. */
  const TROPHY_IN_HEADER = true;
  let doorOpen = 0, doorTarget = 0; // the front door swings open when you head out for a walk
  let lateShown = ''; // the night message shows once, not as a permanent strip
  const NEED_TIPS = {
    fullness: (n) => `🍚 <b>Fullness:</b> tap the food bowl to feed ${n}. Rice is always free; other foods come from the Shop.`,
    happiness: (n) => `💖 <b>Happiness:</b> tap ${n} to give it a pet, or tap the toy basket to play together.`,
    energy: (n) => `⚡ <b>Energy:</b> tap the bed for a nap. ${n} also goes to bed by itself from 11 PM to 6 AM.`,
    cleanliness: (n) => `🫧 <b>Cleanliness:</b> tap the bathtub to give ${n} a bubbly scrub.`,
  };
  const NEED_ITEMS = [['fullness', 'Fullness', '🥟'], ['happiness', 'Happiness', '💖'], ['energy', 'Energy', '⚡'], ['cleanliness', 'Cleanliness', '🫧']];

  /** Little portrait of your dumpling sitting in a bamboo steamer, for the top bar. */
  function drawHudPic() {
    const cv = root && root.querySelector('#h-pic'); if (!cv) return;
    const p = DG.pet(), c = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W / 2;
    c.clearRect(0, 0, W, H);
    const by = H * 0.64, bw = W * 0.42, bh = H * 0.24, rim = bw * 0.26;
    // basket back rim
    c.fillStyle = '#b9783c'; c.beginPath(); c.ellipse(cx, by, bw, rim, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#8d5426'; c.beginPath(); c.ellipse(cx, by + 3, bw * 0.88, rim * 0.72, 0, 0, Math.PI * 2); c.fill();
    const mood = p.asleep ? 'sleeping' : DG.mood();
    DG.draw.dumpling(c, { type: p.type, look: p.look, x: cx, y: by + bh * 0.5, size: W * 0.56, t: T, stage: Math.min(3, DG.stageIndex()),
      mood: mood === 'happy' ? 'joy' : mood, accessory: p.accessory, trait: null, shadow: false, blink: !p.asleep && (T % 4) < 0.15 });
    // basket front band
    c.save();
    c.beginPath(); c.moveTo(cx - bw, by); c.lineTo(cx - bw * 0.96, by + bh); c.ellipse(cx, by + bh, bw * 0.96, rim, 0, Math.PI, 0, true); c.lineTo(cx + bw, by);
    c.ellipse(cx, by, bw, rim, 0, 0, Math.PI, false); c.closePath();
    const bg = c.createLinearGradient(0, by, 0, by + bh + rim);
    bg.addColorStop(0, '#f2c27c'); bg.addColorStop(0.5, '#e0a35a'); bg.addColorStop(1, '#c4813f');
    c.fillStyle = bg; c.fill(); c.lineWidth = 4; c.strokeStyle = '#8d5426'; c.stroke(); c.clip();
    c.strokeStyle = 'rgba(141,84,38,0.45)'; c.lineWidth = 3;
    [0.38, 0.72].forEach((k) => { c.beginPath(); c.ellipse(cx, by + bh * k, bw, rim, 0, 0, Math.PI); c.stroke(); });
    c.restore();
    c.lineWidth = 4; c.strokeStyle = '#8d5426'; c.beginPath(); c.ellipse(cx, by, bw, rim, 0, 0, Math.PI); c.stroke();
  }
  /** Header trim, bow and border take their color from the accessory your dumpling wears. */
  function tintHud(p) {
    const hud = root; if (!hud) return;
    // the panel's border matches your dumpling's own colour (from the Closet)
    const lc = DG.lookColors(p.type, p.look), c = DG.draw.mix(lc.base, lc.line, 0.6);
    if (hud._tint === c) return; hud._tint = c;
    const S = DG.draw.shade, M = DG.draw.mix;
    hud.style.setProperty('--trim', c);
    hud.style.setProperty('--trim-dark', S(c, 0.78));
    hud.style.setProperty('--trim-deep', S(c, 0.6));
    hud.style.setProperty('--trim-light', M(c, '#ffffff', 0.45));
    hud.style.setProperty('--hud-border', c);
    hud.style.setProperty('--hud-shadow', S(c, 0.85));
  }
  /** The button bar takes its colours from the house wallpaper. */
  function tintDock() {
    const dock = root.querySelector('.dock'); if (!dock) return;
    const w = DG.draw.wallColors(DG.state.home), key = w.a + w.b + w.trim;
    if (dock._k === key) return; dock._k = key;
    const M = DG.draw.mix;
    dock.style.setProperty('--dk-a', w.dark ? M(w.a, '#ffffff', 0.12) : M(w.a, '#ffffff', 0.35));
    dock.style.setProperty('--dk-b', w.dark ? w.b : w.b);
    dock.style.setProperty('--dk-edge', w.dark ? M(w.trim, '#ffffff', 0.25) : M(w.trim, '#ffffff', 0.15));
    dock.style.setProperty('--dk-line', w.dark ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.75)');
  }
  /** Fullness icon: a glossy rice bowl piled with fluffy rice and a pair of chopsticks. */
  function drawRiceBowl(c) {
    const ink = '#6b3a22';
    c.lineJoin = 'round'; c.lineCap = 'round';
    // chopsticks behind the rice
    [[[58, 8], [30, 54]], [[72, 12], [40, 56]]].forEach(([a, b]) => {
      c.strokeStyle = ink; c.lineWidth = 7; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
      c.strokeStyle = '#d9a45e'; c.lineWidth = 4; c.stroke();
      c.strokeStyle = '#c0392b'; c.lineWidth = 4; c.beginPath(); c.moveTo(...a); c.lineTo(a[0] + (b[0] - a[0]) * 0.18, a[1] + (b[1] - a[1]) * 0.18); c.stroke();
    });
    // inside of the bowl (back of the rim), behind the rice
    c.fillStyle = '#dbe8f6'; c.beginPath(); c.ellipse(48, 54, 39, 6, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = 3.5; c.strokeStyle = ink; c.stroke();
    // fluffy rice mound
    const bumps = [[22, 52, 12], [34, 44, 14], [49, 39, 15], [63, 44, 14], [74, 52, 11], [48, 53, 16]];
    c.fillStyle = ink; bumps.forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r + 2.4, 0, Math.PI * 2); c.fill(); });
    const rg = c.createRadialGradient(42, 36, 4, 48, 48, 32); rg.addColorStop(0, '#ffffff'); rg.addColorStop(1, '#efe8dc');
    c.fillStyle = rg; bumps.forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); });
    c.fillStyle = 'rgba(200,185,160,0.8)';
    [[30, 46], [42, 40], [55, 36], [66, 45], [38, 52], [58, 50], [48, 44], [26, 52]].forEach(([x, y], i) => {
      c.save(); c.translate(x, y); c.rotate(i * 0.7); c.beginPath(); c.ellipse(0, 0, 3, 1.4, 0, 0, Math.PI * 2); c.fill(); c.restore();
    });
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.ellipse(40, 34, 5, 2.5, -0.4, 0, Math.PI * 2); c.fill();
    // the bowl
    const bowl = () => { c.beginPath(); c.moveTo(10, 54); c.quadraticCurveTo(14, 86, 48, 88); c.quadraticCurveTo(82, 86, 86, 54); c.closePath(); };
    bowl(); const bg = c.createLinearGradient(10, 0, 86, 0);
    bg.addColorStop(0, '#7fb5ee'); bg.addColorStop(0.45, '#4f8fdc'); bg.addColorStop(1, '#2f6cc4');
    c.fillStyle = bg; c.fill(); c.lineWidth = 4; c.strokeStyle = ink; c.stroke();
    c.save(); bowl(); c.clip();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2.5; // little wave pattern
    for (let x = 14; x < 86; x += 12) { c.beginPath(); c.arc(x + 6, 72, 5, Math.PI, 0); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(24, 64, 4, 10, 0.4, 0, Math.PI * 2); c.fill();
    c.restore();
    // rim and foot
    c.lineWidth = 5; c.strokeStyle = ink; c.beginPath(); c.ellipse(48, 54, 39, 6, 0, 0.05, Math.PI - 0.05); c.stroke(); // front lip of the rim
    c.lineWidth = 2.5; c.strokeStyle = '#e9f2fc'; c.beginPath(); c.ellipse(48, 54.5, 37, 5, 0, 0.25, Math.PI - 0.25); c.stroke();
    c.fillStyle = '#2f6cc4'; c.beginPath(); c.moveTo(36, 87); c.lineTo(38, 93); c.lineTo(58, 93); c.lineTo(60, 87); c.closePath(); c.fill(); c.lineWidth = 3; c.stroke();
  }
  function drawNeedIcon() {
    const cv = root && root.querySelector('#h-ico-full');
    if (cv && !cv._done) { cv._done = true; drawRiceBowl(cv.getContext('2d')); }
    // happiness: a beaming pink bao with rosy cheeks and a couple of sparkles
    const hv = root && root.querySelector('#h-ico-happy');
    if (hv && !hv._done) {
      hv._done = true;
      const c = hv.getContext('2d');
      const glow = c.createRadialGradient(48, 56, 6, 48, 56, 46);
      glow.addColorStop(0, 'rgba(255,190,210,0.55)'); glow.addColorStop(1, 'rgba(255,190,210,0)');
      c.fillStyle = glow; c.fillRect(0, 0, 96, 96);
      DG.draw.dumpling(c, { type: 'bao', x: 48, y: 90, size: 74, mood: 'joy', shadow: false, t: 0, stage: 1,
        look: { color: 'pink', eyes: 'round', cheeks: 'big' }, colors: { base: '#ffa9c2', light: '#ffe4ee', line: '#d4577c' } });
      DG.draw.sparkle(c, 82, 20, 9, '#ffd36a', '#c78a14');
      DG.draw.sparkle(c, 14, 34, 6, '#ffd36a', '#c78a14');
    }
  }

  /* ---------- Phone camera: the room is zoomed in to fill a tall phone screen ---------- */
  const CAM = { on: false, x: 0, vw: R.W, s: 1, E: 0, F: 0, cssW: 0, cssH: 0, userT: -99, measured: false };
  const clampCam = (x) => (CAM.vw >= R.W ? (R.W - CAM.vw) / 2 : Math.max(0, Math.min(R.W - CAM.vw, x))); // zoomed out past the room's width (iPad): keep it centred
  function layoutRoom() {
    const phone = window.matchMedia('(max-width: 600px)').matches;
    const dockEl = root.querySelector('.dock');
    const wb = root.querySelector('#h-walk'); if (wb) wb.hidden = !(phone && DG.atticReady()); // the attic has no door: its walk button sits in the corner
    if (DG.setRoomLayout(phone ? (DG.atticReady() ? 'attic' : 'tall') : 'wide')) { // switched arrangement: put the dumpling back on its spot
      CAM.init = false;
      if (!busy && !play) { P.x = R.spots.home.x; P.y = R.spots.home.y; P.walking = false; }
    }
    if (!phone) { // whole room visible, with a strip of extra floor under it for the button bar
      const k = (canvas.clientWidth || R.W) / R.W;
      Object.assign(CAM, { on: false, E: 0, x: 0, vw: R.W, measured: true, F: ((dockEl ? dockEl.offsetHeight : 70) + 16) / k });
      return;
    }
    const r = canvas.getBoundingClientRect(), top = r.top + window.scrollY;
    const cssW = canvas.clientWidth, cssH = Math.max(300, Math.round(window.innerHeight - top - 12));
    if (R.attic) { // the painted attic: whole width; as much of the beams as fits above, the button bar over the floor below
      const dock = root.querySelector('.dock'), dockPx = (dock ? dock.offsetHeight : 50) + 14;
      // phones start zoomed in; upright iPads (wider for their height) zoom out until the ceiling beams show,
      // a little past the room's width if need be (the edges then fade into soft shadow)
      const tab = !!window.DG_TABLET;
      CAM.zoomMax = tab ? R.W * 1.3 : R.W; CAM.zoomMin = 300;
      const tabDefault = Math.max(R.W, Math.min(CAM.zoomMax, cssW / ((cssH - dockPx) / (35 + R.H + 24))));
      const zoom = Math.max(CAM.zoomMin, Math.min(CAM.zoomMax, (DG.state.settings && DG.state.settings[tab ? 'roomZoomAtticTab4' : 'roomZoomAttic']) || (tab ? tabDefault : 470)));
      const s = cssW / zoom, vw = tab ? cssW / s : Math.min(R.W, cssW / s), vh = cssH / s, dockL = dockPx / s;
      const E = Math.min(DG.ROOM.atticTop - 4, vh - R.H - (dockL + 24)), F = vh - R.H - E;
      Object.assign(CAM, { on: true, s, vw, cssW, cssH, E, F, measured: true, walkMax: Math.min(560, R.H + F - dockL - 30) });
      if (!CAM.init) { CAM.init = true; CAM.x = clampCam(P.x - vw / 2); }
      return;
    }
    // Fit the room so only a thin strip of wall shows above the window (window top is at y=40),
    // with just enough floor under the furniture for the button bar. Solved for the zoom s.
    const dock = root.querySelector('.dock'), dockPx = (dock ? dock.offsetHeight : 50) + 14;
    const TOP_WALL = 22; // room units of wall visible above the window
    // keep the zoom close to the old phone view; trim the wall to a thin strip above the window and
    // give the rest of the height to extra floor (the dumpling can walk there; the button bar sits on it)
    // zoom = how much of the room's width is shown; players change it by pinching (remembered in settings)
    const sMin = Math.max(cssW / R.W, (cssH - dockPx) / (R.H - 40 + TOP_WALL + 18 + 400)); // most zoomed out
    CAM.zoomMax = cssW / sMin; CAM.zoomMin = 260;
    const zoom = Math.max(CAM.zoomMin, Math.min(CAM.zoomMax, (DG.state.settings && DG.state.settings.roomZoomTall) || R.W)); // whole room by default
    let s = Math.max(cssW / zoom, sMin);
    const vw = Math.min(R.W, cssW / s), vh = cssH / s;
    const dockL = dockPx / s;
    // spare height goes to floor first; past ~120 units it is shared with the wall so the room stays centred
    const spare = Math.max(0, vh - (R.H - 40 + TOP_WALL) - (dockL + 18));
    const F = dockL + 18 + Math.min(spare, 120) + Math.max(0, spare - 120) / 2;
    const extra = vh - R.H;
    Object.assign(CAM, { on: true, s, vw, cssW, cssH, E: extra - F, F, measured: true, walkMax: 495 + Math.max(0, F - dockL - 18) });
    if (!CAM.init) { CAM.init = true; CAM.x = clampCam(P.x - vw / 2); }
  }
  function setRoomZoom(z) {
    const st = DG.state.settings || (DG.state.settings = {});
    st[R.attic ? (window.DG_TABLET ? 'roomZoomAtticTab4' : 'roomZoomAttic') : 'roomZoomTall'] = Math.max(CAM.zoomMin || 260, Math.min(CAM.zoomMax || 900, z));
    layoutRoom();
  }
  function toRoom(e) {
    if (!CAM.on) return DG.ui.toLogical(canvas, e, R.W);
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / CAM.s + CAM.x, y: (e.clientY - r.top) / CAM.s - CAM.E };
  }

  /* ---------- Build ---------- */
  function build() {
    root = document.getElementById('screen-home');
    root.innerHTML = `
      <header class="hud">
        <button class="hud-pic" id="h-pic-btn" aria-label="See your dumpling's stats and growth"><canvas id="h-pic" width="260" height="240"></canvas><i class="hud-pop"></i></button>
        <div class="hud-id">
          <div class="pet-name"><span id="h-name"></span><button class="name-arrow" id="h-next" hidden aria-label="Select your next dumpling" title="Next dumpling">›</button></div>
          <div class="pet-sub"><span class="badge" id="h-stage"></span> <span id="h-age"></span><span class="pers-sep"> · </span><span class="pers-line"><span id="h-pers"></span></span></div>
        </div>
        <div class="top-right">
          <div class="coins" title="Dumpling Coins"><span class="coin-ico"><i class="dcoin"></i></span><b id="h-coins">0</b></div>
          ${TROPHY_IN_HEADER ? '<button class="icon-btn trophy-btn" id="h-trophy" aria-label="Trophies" title="Trophies"><span></span></button>' : ''}
          <button class="icon-btn" id="h-settings" aria-label="Settings">⚙️</button>
        </div>
        <div class="hud-deco" aria-hidden="true"><span class="sp s1">✦</span><span class="sp s2">✦</span><span class="sp s3">✦</span></div>
        <div class="grow-box" id="h-grow"></div>
        <div class="needs" id="h-needs">${NEED_ITEMS.map(([k, label, icon]) => `
          <div class="need n-${k}" data-k="${k}" role="button" tabindex="0" title="How to keep ${label} up"><div class="need-top"><span class="need-name">${k === 'fullness' ? '<canvas class="need-ico" id="h-ico-full" width="96" height="96" aria-hidden="true"></canvas>' : k === 'happiness' ? '<canvas class="need-ico" id="h-ico-happy" width="96" height="96" aria-hidden="true"></canvas>' : `<span class="need-ico">${icon}</span>`}<span class="need-lbl">${label}</span></span><b class="need-val">0</b></div>${DG.ui.bar(0, 100, '#7fd8a6', label)}</div>`).join('')}
        </div>
        <div class="hud-lights" aria-hidden="true"></div><div class="hud-trim" aria-hidden="true"></div><svg aria-hidden="true" class="hud-bow" viewBox="0 0 64 44"><path d="M32 20 C22 6 6 2 4 12 C2 22 16 28 32 22 Z M32 20 C42 6 58 2 60 12 C62 22 48 28 32 22 Z" class="bw-a" stroke-linejoin="round"/><path d="M29 23 L20 40 L26 37 L28 42 L32 26 Z M35 23 L44 40 L38 37 L36 42 L32 26 Z" class="bw-b" stroke-linejoin="round"/><ellipse cx="32" cy="21" rx="6" ry="5.5" class="bw-c" /><path d="M12 10 C14 8 18 8 20 10" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/></svg>
      </header>
      <div class="room-wrap">
        <canvas id="room-canvas" aria-label="Your dumpling's home. Tap your dumpling to pet it."></canvas>
        <button class="walk-btn" id="h-walk" hidden aria-label="Open the map" title="Open the map"><img src="${(window.DG_ASSETS && window.DG_ASSETS['img/r2_walk_icon.webp']) || 'img/r2_walk_icon.webp?v=1'}" alt=""></button>
        <nav class="actions dock glass labelled" aria-label="Actions">
          <button class="act big train" data-a="train" title="Training" aria-label="Training"><span>🏋️</span><em class="act-lbl">Train</em></button>
          <button class="act big arena" data-a="arena" id="h-arena" title="Arena" aria-label="Arena"><span>🏟️</span><em class="act-lbl">Arena</em></button>
          <button class="act a-shop" data-a="shop" title="Shop" aria-label="Shop"><span>🛍️</span><em class="act-lbl">Shop</em></button>
          <button class="act a-closet" data-a="closet" title="Closet" aria-label="Closet"><span><svg class="ico-svg" viewBox="0 0 64 64" aria-hidden="true"><path d="M10 14 Q32 3 54 14 L54 18 L10 18 Z" fill="#c98a4f" stroke="#6b3f1e" stroke-width="3" stroke-linejoin="round"/><rect x="12" y="17" width="40" height="38" rx="4" fill="#e6b073" stroke="#6b3f1e" stroke-width="3"/><rect x="16" y="21" width="15" height="30" rx="2.5" fill="#f2c890" stroke="#6b3f1e" stroke-width="2.2"/><rect x="33" y="21" width="15" height="30" rx="2.5" fill="#f2c890" stroke="#6b3f1e" stroke-width="2.2"/><circle cx="28" cy="36" r="2.2" fill="#ffd36a" stroke="#6b3f1e" stroke-width="1.5"/><circle cx="36" cy="36" r="2.2" fill="#ffd36a" stroke="#6b3f1e" stroke-width="1.5"/><path d="M15 55 v5 M49 55 v5" stroke="#6b3f1e" stroke-width="4" stroke-linecap="round"/><path d="M18 24 v10" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/></svg></span><em class="act-lbl">Closet</em></button>
          <button class="act a-decorate" data-a="decorate" title="Decorate" aria-label="Decorate"><span>🏠</span><em class="act-lbl">House</em></button>
          ${TROPHY_IN_HEADER ? '' : '<button class="act a-trophies" data-a="trophies" title="Trophies" aria-label="Trophies"><span>🏆</span></button>'}
        </nav>
        <div class="bonus-chip" id="h-bonus" hidden></div>
        <div class="play-bar" id="h-play" hidden></div>
      </div>
      <p class="hint" id="h-hint" hidden></p>
`;
    canvas = root.querySelector('#room-canvas');
    ctx = canvas.getContext('2d');
    root.querySelector('#h-settings').onclick = () => DG.Menus.settings();
    const tb = root.querySelector('#h-trophy'); if (tb) tb.onclick = () => { DG.audio.play('click'); DG.Menus.trophies(); };
    root.querySelector('#h-pic-btn').onclick = () => { DG.audio.play('click'); DG.Menus.stats(); };
    root.querySelector('#h-walk').onclick = () => askWalk();
    root.querySelector('#h-next').onclick = (e) => { e.stopPropagation(); switchDumpling(1); };
    askWalk = () => { DG.audio.play('click'); DG.TownMap.open(); }; // the door (and the door icon) opens the Dumpling Town map
    root.querySelectorAll('#h-needs .need').forEach((el) => {
      const show = () => { DG.audio.play('pop'); DG.ui.toast(NEED_TIPS[el.dataset.k](pname())); };
      el.onclick = show; el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } };
    });
    root.querySelectorAll('.act').forEach((b) => (b.onclick = () => { DG.audio.play('click'); action(b.dataset.a); }));
    // On phones the room is shown zoomed in: a swipe pans the view, a tap acts, two fingers pinch to zoom.
    let down = null, pinch = null;
    const touches = new Map();
    const pinchInfo = () => {
      const [a, b] = [...touches.values()], r = canvas.getBoundingClientRect();
      return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2 - r.left };
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (!CAM.on) { onPointer(e); return; }
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 2) { // start pinching: remember the spot between the fingers
        const pi = pinchInfo();
        pinch = { d0: pi.d, zoom0: CAM.vw, anchor: CAM.x + pi.mx / CAM.s };
        down = null; return;
      }
      if (touches.size > 2) return;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      down = { x: e.clientX, y: e.clientY, cam: CAM.x, panned: false };
    });
    canvas.addEventListener('pointermove', (e) => {
      if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (CAM.on && pinch && touches.size >= 2) {
        const pi = pinchInfo();
        setRoomZoom(pinch.zoom0 * pinch.d0 / Math.max(10, pi.d));
        CAM.x = clampCam(pinch.anchor - pi.mx / CAM.s); CAM.userT = T;
        return;
      }
      if (CAM.on && down) {
        const dx = e.clientX - down.x;
        if (!down.panned && Math.abs(dx) > 10) down.panned = true;
        if (down.panned) { CAM.x = clampCam(down.cam - dx / CAM.s); CAM.userT = T; return; }
      }
      onHover(e);
    });
    const up = (e) => {
      touches.delete(e.pointerId);
      if (pinch) { if (touches.size < 2) { pinch = null; DG.save(); } down = null; return; }
      if (CAM.on && down && !down.panned) onPointer(e);
      down = null;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; down = null; });
    // trackpad pinch / Ctrl + scroll wheel also zooms the phone view
    canvas.addEventListener('wheel', (e) => {
      if (!CAM.on || !e.ctrlKey) return;
      e.preventDefault();
      const r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, anchor = CAM.x + mx / CAM.s;
      setRoomZoom(CAM.vw * Math.exp(e.deltaY * 0.01));
      CAM.x = clampCam(anchor - mx / CAM.s); CAM.userT = T;
      clearTimeout(canvas._zt); canvas._zt = setTimeout(() => DG.save(), 400);
    }, { passive: false });
    window.addEventListener('resize', () => { CAM.measured = false; });
  }

  function action(a) {
    if (a === 'feed') DG.Menus.feed();
    else if (a === 'play') DG.Menus.toys();
    else if (a === 'wash') openBath();
    else if (a === 'sleep') goSleep();
    else if (a === 'train') { wakeIfAsleep(); endPlay(); DG.ui.show('train'); }
    else if (a === 'arena') {
      if (DG.stageIndex() < 1) { // the arena stays shut until your dumpling reaches the Small stage
        const nx = DG.nextStage();
        DG.audio.play('bad'); say('Too little to battle!', 1.6);
        DG.ui.toast(`🔒 The Arena opens when ${pname()} is a <b>Small</b> dumpling${nx ? ` — in <b>${DG.fmtDuration(nx.msLeft)}</b>` : ''}.`);
        return;
      }
      wakeIfAsleep(); endPlay(); DG.ui.show('arena');
    }
    else if (a === 'shop') DG.Menus.shop();
    else if (a === 'closet') DG.Menus.closet();
    else if (a === 'decorate') DG.Menus.decorate();
    else if (a === 'walk') DG.TownMap.open();
    else if (a === 'stats') DG.Menus.stats();
    else if (a === 'trophies') DG.Menus.trophies();
  }

  /* ---------- More than one dumpling ----------
     By day all your dumplings are in the room. The one you've selected (DG.pet(), driven by P) is the one you
     care for and move around; the others potter about on their own. The › beside the name (or tapping another
     dumpling) selects the next one. At night the others are asleep in their rooms, off screen,
     except a new dumpling on its first night, which is too excited to sleep. */
  const listNames = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  const OTH = new Map(); // adoptedAt -> where each other dumpling is in the room
  const others = () => DG.household().filter((d) => !d.asleep && (!DG.isNight() || DG.isExcited(d)));
  const upTonight = () => DG.roster().filter((d) => d === DG.mainPet() || DG.isExcited(d)); // who you can look after at night
  function oState(d) {
    let o = OTH.get(d.adoptedAt);
    if (!o) {
      o = { x: 0, y: 0, flip: false, hop: 0, hopV: 0, tx: 0, ty: 0, walking: false, wait: rand(3, 8), blinkT: rand(1, 4), mood: null, moodT: 0 };
      OTH.set(d.adoptedAt, o);
      const sp = pickSpot(o); o.x = sp.x; o.y = sp.y; o.flip = P.x < o.x;
    }
    return o;
  }
  /** Somewhere on open floor, clear of the furniture and not on top of another dumpling. */
  function pickSpot(me) {
    const y0 = (R.walkMin || 410) + 10, y1 = CAM.on ? CAM.walkMax : 495, pad = 30;
    const blocked = (x, y) => ['bed', 'tub', 'bowl', 'basket'].some((k) => R[k] && x > R[k].x - pad && x < R[k].x + R[k].w + pad && y > R[k].y - pad && y < R[k].y + R[k].h + pad);
    const near = [{ x: P.x, y: P.y }, ...[...OTH.values()].filter((o) => o !== me)];
    let best = null, bs = -1;
    for (let i = 0; i < 24; i++) {
      const x = rand(70, R.W - 70), y = rand(y0, Math.max(y0, y1));
      if (blocked(x, y)) continue;
      const sc = Math.min(...near.map((n) => Math.hypot((n.x - x) * 0.8, (n.y - y) * 1.6)), 160);
      if (sc > bs) { bs = sc; best = { x, y }; }
    }
    return best || { x: R.spots.home.x, y: R.spots.home.y };
  }
  const otherSize = (d) => 150 * DG.STAGES[DG.stageForAge(d.growMs || 0)].scale;
  function otherMood(d) {
    const n = d.needs;
    if (n.energy < 22) return 'sleepy';
    if (n.fullness < 22) return 'grumpy';
    if (n.happiness < 25) return 'sad';
    return (n.fullness + n.happiness + n.energy + n.cleanliness) / 4 > 78 ? 'joy' : 'happy';
  }
  function updateOthers(dt) {
    others().forEach((d) => {
      const o = oState(d), thrilled = DG.isNight() && DG.isExcited(d);
      if (d.newHome && DG._townFriend !== d.adoptedAt && !document.querySelector('.yd-wrap')) { // first time through the front door
        delete d.newHome; const near = CAM.on ? CAM.x + CAM.vw / 2 : P.x, side = near + 90 < R.W - 70 ? 90 : -90;
        o.x = Math.max(70, Math.min(R.W - 70, near + side)); o.y = R.spots.home.y; o.walking = false; o.wait = 4; o.hopV = 340; o.mood = 'joy'; o.moodT = 4; o.say = 'Is this my new home?!'; o.sayT = 4;
        DG.audio.play('babysqueak'); DG.save();
        if (DG.isNight()) DG.ui.toast(`🌟 ${DG.ui.esc(d.name)} is too excited to sleep on its first night! Tap it to play together.`, 'night');
      }
      if (o.sayT > 0) o.sayT -= dt;
      if (o.walking) {
        const dx = o.tx - o.x, dy = o.ty - o.y, dd = Math.hypot(dx, dy), sp = 110 * dt;
        if (dd < 4 && o.path && o.path.length) { const nx = o.path.shift(); o.tx = nx.x; o.ty = nx.y; }
        else if (dd < 4) { o.walking = false; o.wait = rand(4, 10); o.flip = P.x < o.x; }
        else { o.x += (dx / dd) * Math.min(dd, sp); o.y += (dy / dd) * Math.min(dd, sp); if (Math.abs(dx) > 2) o.flip = dx < 0; if (o.hop <= 0 && o.hopV === 0) o.hopV = 150; }
      } else if ((o.wait -= dt) <= 0) {
        if (Math.random() < (thrilled ? 0.55 : 0.25)) { o.hopV = 300; o.mood = 'joy'; o.moodT = 1; o.wait = thrilled ? rand(1, 3) : rand(3, 7);
          if (thrilled && Math.random() < 0.4) { o.say = pick(['I love it here!', 'So cozy!', 'Can we play?', 'I\'m not sleepy at all!', 'Wheee!']); o.sayT = 2.2; } }
        else { const sp = pickSpot(o), w = route(o.x, o.y, sp.x, sp.y, otherSize(d)), nx = w.shift(); o.path = w; o.tx = nx.x; o.ty = nx.y; o.walking = true; }
      }
      if (o.hop > 0 || o.hopV !== 0) { o.hopV -= 1500 * dt; o.hop += o.hopV * dt; if (o.hop <= 0) { o.hop = 0; o.hopV = 0; } }
      if (o.moodT > 0 && (o.moodT -= dt) <= 0) o.mood = null;
      o.blinkT -= dt; if (o.blinkT < -0.13) o.blinkT = rand(2, 5);
    });
  }
  function drawOther(d) {
    const o = oState(d), si = DG.stageForAge(d.growMs || 0), sz = otherSize(d);
    DG.draw.dumpling(ctx, { type: d.type, look: d.look, x: o.x, y: o.y, size: sz, t: T + d.adoptedAt % 7, mood: o.mood || otherMood(d), stage: si, flip: o.flip, hop: o.hop,
      squash: Math.sin(T * 2.5 + 1) * 0.02, accessory: partyT > 0 ? 'party' : d.accessory, trait: DG.traitShown(d), blink: o.blinkT < 0, gaze: o.flip ? -1 : 1,
      rot: partyT > 0 ? Math.sin(T * 8 + d.adoptedAt % 7) * 0.16 : 0 }); // dancing in a party hat at a cake party
  }
  function hitOther(pt) {
    return others().find((d) => { const o = oState(d), sz = otherSize(d); return Math.hypot(pt.x - o.x, pt.y - (o.y - sz * 0.5 - o.hop)) < sz * 0.62; });
  }
  function updateArrows() {
    const b = root.querySelector('#h-next'), show = DG.roster().length > 1;
    b.hidden = !show; b.classList.toggle('locked', show && DG.isNight() && upTonight().length < 2);
  }
  function switchDumpling(dir, target) {
    let r = DG.roster(); if (r.length < 2) return;
    if (DG.isNight() && upTonight().length > 1) r = upTonight();
    else if (DG.isNight()) {
      DG.audio.play('bad');
      const sleepers = r.filter((d) => d !== DG.mainPet()).map((d) => DG.ui.esc(d.name));
      DG.ui.toast(`🌙 It's night. ${listNames(sleepers)} ${sleepers.length > 1 ? 'are' : 'is'} asleep in ${sleepers.length > 1 ? 'their rooms' : 'their room'}. Only ${DG.ui.esc(DG.mainPet().name)} stays up until 6 AM.`, 'night');
      return;
    }
    if (busy || play || P.action || P.inTub || (P.walking && P.onArrive)) { DG.audio.play('bad'); DG.ui.toast(`${pname()} is busy right now. Try again in a moment! 🥟`); return; }
    const old = DG.pet(), t = target || r[(r.indexOf(old) + dir + r.length) % r.length];
    const at = OTH.get(t.adoptedAt);
    if (!DG.switchPet(t)) return;
    DG.audio.play('pop');
    // the two swap roles where they stand: the old one starts pottering about from its spot
    OTH.delete(t.adoptedAt);
    if (!old.asleep) OTH.set(old.adoptedAt, { x: P.x, y: P.y, flip: P.flip, hop: 0, hopV: 0, tx: 0, ty: 0, walking: false, wait: rand(3, 7), blinkT: 2, mood: null, moodT: 0 });
    arrive(at);
  }
  /** A different dumpling is now DG.pet(): it takes over from where it was standing (or is tucked up in bed). */
  function arrive(at) {
    const p = DG.pet();
    P.mood = null; P.moodT = 0; P.rot = 0; P.squash = 0; P.action = null; P.onArrive = null; P.walking = false; partyT = 0; lateShown = '';
    if (p.asleep) { P.x = R.spots.home.x; P.y = R.spots.home.y; say('Zzz...', 1.5); }
    else {
      if (at) { P.x = at.x; P.y = at.y; P.flip = at.flip; } else { P.x = R.spots.home.x; P.y = R.spots.home.y; }
      P.hopV = 320; P.mood = 'joy'; P.moodT = 1.5; DG.audio.play('babysqueak');
      say(`It's me, ${p.name}!`, 1.8);
    }
    CAM.userT = -99;
    renderHud();
  }

  /* ---------- HUD ---------- */
  function renderHud() {
    const p = DG.pet(); if (!p || !root) return;
    const si = DG.stageIndex(), st = DG.STAGES[si];
    root.querySelector('#h-name').textContent = p.name;
    root.querySelector('#h-stage').textContent = st.name + (DG.devPreviewStage != null ? ' (preview)' : '');
    root.querySelector('#h-age').textContent = DG.fmtAge(DG.ageMs());
    root.querySelector('#h-pers').textContent = DG.personality();
    root.querySelector('#h-coins').textContent = DG.state.coins;
    const nx = DG.nextStage();
    const grow = root.querySelector('#h-grow');
    const frozen = DG.frozenNeeds();
    if (nx) {
      const prevAt = DG.STAGES[nx.index - 1].at, span = nx.stage.at - prevAt;
      const pct = ((DG.growMs() - prevAt) / span) * 100;
      const label = frozen.length
        ? `<div class="grow-label paused">⏸ Growing paused! Raise <b>${frozen.map((k) => DG.NEED_NAMES[k]).join(' & ')}</b> above ${DG.GROWTH_FREEZE}.</div>`
        : `<div class="grow-label">Grows into <b>${nx.stage.name}</b> in <b>${DG.fmtDuration(nx.msLeft)}</b></div>`;
      grow.innerHTML = label + DG.ui.bar(pct, 100, frozen.length ? '#c9bfd6' : 'linear-gradient(180deg,#c39bff,#9a62f0)', 'growth');
    } else grow.innerHTML = `<div class="grow-label">🌳 <b>Fully grown!</b> A magnificent Giant dumpling.</div>`;
    const n = p.needs;
    root.querySelectorAll('#h-needs .need').forEach((el) => {
      const v = n[el.dataset.k];
      el.classList.toggle('low', v < 30 || v < DG.GROWTH_FREEZE); el.classList.toggle('frozen', v < DG.GROWTH_FREEZE);
      el.querySelector('.need-val').textContent = Math.round(v);
      const f = el.querySelector('.bar-fill'); f.style.width = Math.max(0, Math.min(100, v)) + '%';
      f.style.background = v < 25 ? 'linear-gradient(180deg,#ff9f96,#f06a5e)' : v < 50 ? 'linear-gradient(180deg,#ffd77a,#f5b23c)' : 'linear-gradient(180deg,#7fe08f,#3fbf5a)';
    });
    drawNeedIcon(); drawHudPic(); tintHud(p); tintDock();
    updateArrows();
    const arBtn = root.querySelector('[data-a="arena"]'); if (arBtn) arBtn.classList.toggle('is-locked', DG.stageIndex() < 1);
    CAM.measured = false;
    const bonus = root.querySelector('#h-bonus');
    const parts = [];
    if (p.foodBonus && p.foodBonus.food !== 'butter') parts.push(`${DG.FOODS[p.foodBonus.food].icon} Next battle: <b>${p.foodBonus.label}</b>`); // no sign for butter
    bonus.hidden = !parts.length; bonus.innerHTML = parts.join(' · ');
    const sb = root.querySelector('#h-sleep');
    if (sb) {
    sb.innerHTML = p.asleep ? '<span>☀️</span>' : '<span>🛏️</span>';
    sb.title = p.asleep ? 'Wake up' : 'Sleep'; sb.setAttribute('aria-label', sb.title);
    }
    // night reminders pop up once as a message instead of a strip that stretches the page
    const late = p.asleep && DG.isNight() ? 'asleep' : !p.asleep && DG.isNight() ? 'late' : '';
    if (late && late !== lateShown && !(lateShown === 'asleep' && late === 'late') && DG.ui.current() === 'home') { // (waking up has its own message)
      DG.ui.toast(late === 'asleep' ? `🌙 It's night (11 PM to 6 AM). ${pname()} is sleeping and wakes up at 6 AM.${DG.isExcited(p) ? '' : ' Waking it now makes its energy drain fast.'}`
        : DG.isExcited(p) ? `🌟 ${pname()} is too excited to sleep on its first night! Tap the bed when you want to tuck it in.`
        : `🌙 It's late! ${pname()} is up past bedtime, so its energy drains fast. Tap the bed to tuck it in.`, 'night');
    }
    lateShown = late;
    const hint = root.querySelector('#h-hint'); hint.hidden = true;
    if (['home', 'night'].includes(DG.audio.track())) DG.audio.homeTrack();
    const ab = root.querySelector('#h-arena');
    ab.classList.toggle('soft-lock', si < 1);
    ab.innerHTML = '<span>🏟️</span><em class="act-lbl">Arena</em>';
    ab.title = si < 1 ? 'Arena (friend battles only until Small)' : 'Arena'; ab.setAttribute('aria-label', ab.title);
  }

  /* ---------- Interactions ---------- */
  function petBox() {
    const s = size();
    return { x: P.x, y: P.y - s * 0.5 - P.hop, r: s * 0.62 };
  }
  function inRect(pt, r) { return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h; }
  function hitPet(pt) {
    if (!DG.pet()) return false;
    if (DG.pet().asleep) return Math.hypot(pt.x - DG.bedPoint(860, 0).x, pt.y - (DG.bedPoint(0, 440).y - 30)) < 70;
    const b = petBox(); return Math.hypot(pt.x - b.x, pt.y - b.y) < b.r;
  }
  let askWalk = () => {};
  function onHover(e) {
    const pt = toRoom(e);
    const over = hitPet(pt) || !!hitOther(pt) || ['bowl', 'tub', 'bed', 'basket', 'door'].some((k) => inRect(pt, R[k])) || !!play;
    canvas.style.cursor = over ? 'pointer' : 'default';
  }
  /** Tapping a party balloon pops it (just that one): a bang, rubber scraps and a puff of confetti. */
  function popBalloon(pt) {
    if ((DG.state.partyUntil || 0) <= DG.now()) return false;
    const b = balloonHit.slice().reverse().find((q) => Math.hypot(pt.x - q.x, pt.y - q.y) < q.r);
    if (!b) return false;
    popped.add(b.i); balloonHit = balloonHit.filter((q) => q !== b);
    DG.audio.play('pop');
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; parts.push({ kind: 'dot', color: b.col, x: b.x, y: b.y, vx: Math.cos(a) * (90 + Math.random() * 90), vy: Math.sin(a) * (90 + Math.random() * 90) - 30, g: 420, size: 3 + Math.random() * 3, life: 0.7, max: 0.7 }); }
    DG.draw.confetti(parts, b.x, b.y, 14);
    if (popped.size >= 7) say('All popped! 🎈', 2); else if (Math.random() < 0.4) say(pick(['Pop!', 'Eek! 🎈', 'Hee hee!']), 1.4);
    return true;
  }
  function onPointer(e) {
    DG.audio.unlock();
    const pt = toRoom(e);
    if (play) { playClick(pt); return; }
    if (popBalloon(pt)) return;
    if (hitPet(pt)) return petPet();
    const od = hitOther(pt); if (od) return switchDumpling(0, od);
    if (inRect(pt, R.bowl)) return DG.Menus.feed();
    if (inRect(pt, R.tub)) return openBath();
    if (inRect(pt, R.bed)) return goSleep();
    if (inRect(pt, R.basket)) return DG.Menus.toys();
    if (inRect(pt, R.door)) return askWalk();
    tapToWalk(pt);
  }
  /** Tap anywhere else in the room and your dumpling waddles over there. */
  function tapToWalk(pt) {
    const p = DG.pet();
    if (p.asleep) { say('zzz...', 1.2); return; }
    if (busy || P.action === 'eat') return;
    const x = Math.max(70, Math.min(R.W - 70, pt.x)), y = Math.max(R.walkMin || 410, Math.min(CAM.on ? CAM.walkMax : 495, pt.y < R.floorY ? (R.walkMin || 410) + 40 : pt.y));
    P.action = null; P.flip = x < P.x;
    walkTo({ x, y }, () => { if (Math.random() < 0.35) { P.mood = 'joy'; P.moodT = 1; say(pick(['Here!', '♪', 'Ta-da!', 'Hi!']), 1.1); } });
    P.momentT = Math.max(P.momentT, 8);
    parts.push({ kind: 'star', x, y: y - 6, vy: -20, size: 12, life: 0.7, max: 0.7, color: '#ffd75a' });
    DG.audio.play('pop');
  }

  function petPet() {
    const p = DG.pet();
    if (p.asleep) { say('zzz... ♥', 1.5); hearts(2); DG.addNeeds({ happiness: 1 }); return; }
    DG.audio.play(DG.stageIndex() === 0 ? 'babysqueak' : 'squeak');
    if (P.hop < 5) P.hopV = 330;
    P.mood = 'joy'; P.moodT = 1.3; hearts(3);
    const now = performance.now();
    if (now - lastPet > 900) {
      lastPet = now;
      DG.addNeeds({ happiness: 3 }); p.care.pets++; DG.state.counters.pets++;
      if (DG.state.counters.pets >= 25) DG.unlock('bestBuds');
      renderHud();
    }
    if (DG.hasCoffee()) say('Mm. Yummy coffee ☕', 1.6);
    else if (Math.random() < 0.3) say(pick(['Hehe!', '♥', 'Again!', 'Squee!', 'Purr~']), 1.2);
  }

  function feed(id) {
    const p = DG.pet(), f = DG.FOODS[id];
    if (busy || play) { DG.ui.toast('One thing at a time! 🥟'); return false; }
    wakeIfAsleep();
    const snack = id === 'peach' || id === 'cake' || id === 'butter';
    if (p.needs.fullness >= 96 && !snack) {
      say("I'm stuffed!"); DG.ui.toast(`${pname()} is full! Try a light snack, or play instead.`); DG.audio.play('bad'); return false;
    }
    if (!f.free) {
      const inv = DG.state.inventory.food;
      if (!inv[id]) { DG.ui.toast(`No ${f.name} left. Buy more in the Shop.`); return false; }
      inv[id]--;
    }
    busy = true;
    if (id === 'cake' && DG.Cake) { // tap-to-bite cake time (like opening a present), then the party in the room
      const friends = others();
      setTimeout(() => DG.Cake.open(() => {
        P.flip = false; finishEat('cake');
        if (friends.length) { // everyone at home got a share
          friends.forEach((d) => { if (!d.needs) return; d.needs.fullness = Math.min(100, (d.needs.fullness || 0) + f.full); d.needs.happiness = Math.min(100, (d.needs.happiness || 0) + f.hap); });
          const names = friends.map((d) => `<b>${DG.ui.esc(d.name)}</b>`), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
          setTimeout(() => DG.ui.toast(`🎂 Shared with ${list}! Everyone's happy and full.`), 1800); DG.save();
        }
      }, friends), 250);
      return true;
    }
    walkTo(R.spots.bowl, () => {
      P.flip = true; bowlFood = f.icon; P.action = 'eat'; P.actionT = 2.4; P.eatId = id; P.munchT = 0;
    });
    return true;
  }
  /** Feeding something from your garden basket (k: lettuce, carrot, apple...) at the bowl. */
  function feedProduce(k) {
    const p = DG.pet(), d = DG.Yard && DG.Yard.PRODUCE[k], stock = DG.Yard && DG.Yard.produce();
    if (!d || !stock || !(stock[k] > 0)) return false;
    if (busy || play) { DG.ui.toast('One thing at a time! 🥟'); return false; }
    wakeIfAsleep();
    if (p.needs.fullness >= 96) { say("I'm stuffed!"); DG.ui.toast(`${pname()} is full! Try again later, or play instead.`); DG.audio.play('bad'); return false; }
    stock[k]--; busy = true;
    walkTo(R.spots.bowl, () => { P.flip = true; bowlFood = d.icon; P.action = 'eat'; P.actionT = 2.4; P.eatId = 'g:' + k; P.munchT = 0; });
    return true;
  }
  function finishEat(id) {
    if (String(id).startsWith('g:')) { // from the garden
      const p0 = DG.pet(), d = DG.Yard.PRODUCE[id.slice(2)];
      DG.addNeeds(d.food); const gr = DG.eatGrown(id.slice(2)); p0.care.meals++; DG.state.counters.meals++; DG.unlock('firstMeal');
      P.mood = 'joy'; P.moodT = 1.5; hearts(3); say(pick(['Yum!', 'So fresh!', 'From our garden!', 'Mmm~']), 1.6);
      DG.ui.toast(`${d.icon} ${pname()} ate ${d.name}! ${Object.entries(d.food).map(([n, v]) => `+${v} ${n}`).join(', ')}${DG.grownText(id.slice(2), gr)}`); if (gr && gr.gain) DG.audio.play('good');
      bowlFood = null; busy = false; P.flip = false; DG.save(); renderHud(); return;
    }
    const p = DG.pet(), f = DG.FOODS[id];
    DG.addNeeds({ fullness: f.full, happiness: f.hap, energy: f.en });
    p.care.meals++; DG.state.counters.meals++;
    DG.unlock('firstMeal');
    let msg = `${f.icon} ${pname()} ate ${f.name}! +${f.full} fullness`;
    if (f.en) msg += `, +${f.en} energy`;
    if (f.hap > 5) msg += `, +${f.hap} happiness`;
    if (f.bonus) {
      const prev = p.foodBonus;
      p.foodBonus = { food: id, type: f.bonus.type, label: f.bonus.label };
      msg += `<br>💪 Next-battle bonus: <b>${f.bonus.label}</b>`;
      if (prev && prev.food !== id) msg += ` <small>(replaces ${DG.FOODS[prev.food].name})</small>`;
    }
    if (f.freeze) {
      DG.updateNeeds(); p.frozenUntil = DG.now() + f.freeze * DG.HOUR;
      msg += `<br>❄️ Needs frozen for <b>${f.freeze} hours</b>!`;
    }
    if (id === p.favoriteFood) {
      DG.addNeeds({ happiness: 10 });
      hearts(12, '#ff4f7b'); P.mood = 'love'; P.moodT = 3; P.hopV = 420;
      say('My FAVORITE!!', 2.5); DG.audio.play('squeak'); setTimeout(() => DG.audio.play('boing'), 200);
      if (!p.favoriteKnown) {
        p.favoriteKnown = true;
        DG.ui.toast(`⭐ Favorite food discovered! ${pname()} <b>LOVES</b> ${f.name}!`, 'gold');
        DG.unlock('favorite');
      }
    } else {
      P.mood = 'joy'; P.moodT = 1.5; hearts(3); say(pick(['Yum!', 'Nom nom!', 'Delicious!', 'Mmm~']), 1.6);
    }
    if (id === 'cake') {
      startParty(); DG.unlock('party');
    }
    DG.ui.toast(msg);
    bowlFood = null; busy = false; P.flip = false;
    DG.save(); renderHud();
  }

  /* ---------- Celebration Cake party ----------
     A big burst (PARTY_BIG seconds): disco lights, a colour wash, fireworks, confetti cannons from both corners, a
     rainbow banner and a dancing dumpling. After it, the room stays decorated (bunting, curly streamers, bunches of
     balloons) for PARTY_STAY of real time, fading out over the last 20 seconds. */
  const PARTY_BIG = 9, PARTY_STAY = 2 * 60e3;
  const BALLOONS = typeof Image === 'undefined' ? [] : ['red', 'blue', 'yellow', 'green', 'pink', 'orange', 'purple'].map((c) => {
    const im = new Image(), f = `img/balloon_${c}.webp`; im.src = (window.DG_ASSETS && window.DG_ASSETS[f]) || `${f}?v=1`; return im; });
  const PCOLS = ['#ff5d8f', '#ffc93c', '#3ec7a2', '#4d9bff', '#a66cff', '#ff8a3d', '#ff6bd5'];
  let partyStart = -99, partyFw = 0, partyCan = 0;
  let popped = new Set(), balloonHit = []; // party balloons you've popped (tap one to pop it), and where each one is right now
  function startParty() {
    popped = new Set();
    partyT = PARTY_BIG; partyStart = T; partyFw = 0.3; partyCan = 0;
    DG.state.partyUntil = DG.now() + PARTY_STAY;
    P.mood = 'joy'; P.moodT = PARTY_BIG;
    DG.draw.confetti(parts, P.x, P.y - 100, 70);
    DG.audio.play('fanfare'); setTimeout(() => DG.audio.play('cheer'), 700); setTimeout(() => DG.audio.play('champion'), 1600);
    say('Woo-hoo!!', 3);
    setTimeout(() => { if (partyT > 0) say(pick(['Best day EVER!', 'Cake party!!', 'Let\'s dance!']), 2.5); }, 4200);
  }
  const partyTop = () => (CAM.on ? -CAM.E : 0);
  function firework() {
    const x = rand(R.W * 0.12, R.W * 0.88), y = partyTop() + rand(60, 220), c = pick(PCOLS), c2 = pick(PCOLS), n = 26;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, v = rand(170, 260);
      parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 140, size: rand(3, 5), color: i % 3 ? c : c2, life: rand(0.9, 1.3), max: 1.3 }); }
    for (let i = 0; i < 6; i++) parts.push({ kind: 'star', x: x + rand(-30, 30), y: y + rand(-30, 30), vx: rand(-40, 40), vy: rand(-40, 20), g: 60, size: rand(5, 8), color: '#fff6c2', life: 1, max: 1 });
    if (Math.random() < 0.6) DG.audio.play('pop');
  }
  function cannon(left) {
    const x = left ? 20 : R.W - 20, y = R.H - 40;
    for (let i = 0; i < 7; i++) parts.push({ kind: 'confetti', x, y, vx: (left ? 1 : -1) * rand(150, 420), vy: -rand(650, 950), g: 520,
      size: 8 + Math.random() * 6, color: pick(PCOLS), life: 2.6 + Math.random(), max: 3.5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14 });
  }
  function updateParty(dt) {
    partyT -= dt;
    partyFw -= dt; if (partyFw <= 0 && partyT > 0.8) { firework(); partyFw = rand(0.35, 0.7); }
    partyCan -= dt; if (partyCan <= 0 && partyT > 1.5) { cannon(true); cannon(false); partyCan = 0.22; }
    if (Math.random() < 0.4) DG.draw.confetti(parts, rand(40, R.W - 40), partyTop(), 1);
    if (P.hop <= 0) P.hopV = 330; P.rot = Math.sin(T * 8) * 0.16;
    others().forEach((d) => { const o = oState(d); o.walking = false; o.wait = 1.5; if (o.hop <= 0 && o.hopV === 0) o.hopV = rand(280, 360); o.mood = 'joy'; o.moodT = 0.5; });
    if (Math.random() < dt * 2.5) hearts(1);
    if (partyT <= 0) { P.rot = 0; partyT = 0; }
  }
  // the burst: sweeping disco spotlights, a shifting rainbow wash, and the banner
  function drawPartyBig() {
    const k = T - partyStart, fade = Math.min(1, k * 3, partyT / 1.2), top = partyTop(), H = R.H + CAM.F + 40 - top; // down past the room's bottom edge (the extra floor strip too)
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.45 * fade;
    ctx.fillStyle = `hsl(${(k * 90) % 360},90%,60%)`; ctx.fillRect(-R.W, top - 40, R.W * 3, H + 40);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const x = R.W / 2 + Math.sin(k * (1.1 + i * 0.35) + i * 2) * R.W * 0.42, y = top + H * (0.55 + 0.25 * Math.sin(k * 1.7 + i));
      const g = ctx.createRadialGradient(x, y, 0, x, y, 170); const c = PCOLS[(i * 2 + Math.floor(k * 1.5)) % PCOLS.length];
      g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.32 * fade; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 170, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // the banner: each letter its own colour, popping in one by one and bouncing
    const txt = 'PARTY TIME!', sz = 54, cx = (CAM.on ? CAM.x + CAM.vw / 2 : R.W / 2), by = top + 96;
    ctx.save(); ctx.font = `700 ${sz}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const ws = [...txt].map((ch) => ctx.measureText(ch).width), tw = ws.reduce((a, b) => a + b, 0), sc = Math.min(1, (CAM.on ? CAM.vw : R.W) * 0.9 / tw);
    let x = cx - tw * sc / 2;
    [...txt].forEach((ch, i) => {
      const w = ws[i] * sc, a = Math.max(0, Math.min(1, (k - i * 0.06) * 5)), pop = a < 1 ? 0.4 + a * 0.8 : 1 + Math.sin(k * 7 + i) * 0.06;
      ctx.save(); ctx.translate(x + w / 2, by + Math.sin(k * 6 + i * 0.7) * 6); ctx.rotate(Math.sin(k * 4 + i) * 0.08); ctx.scale(pop * sc, pop * sc); ctx.globalAlpha = a * fade;
      if (ch !== ' ') { ctx.lineWidth = 12; ctx.strokeStyle = '#fff'; ctx.strokeText(ch, 0, 0); ctx.lineWidth = 5; ctx.strokeStyle = '#5a3a28'; ctx.strokeText(ch, 0, 0);
        ctx.fillStyle = PCOLS[(i + Math.floor(k * 4)) % PCOLS.length]; ctx.fillText(ch, 0, 0); }
      ctx.restore(); x += w;
    });
    ctx.restore();
  }
  // what stays after: bunting and streamers along the top, balloon bunches in both corners
  function drawPartyDecor() {
    const until = DG.state.partyUntil || 0, left = until - DG.now();
    if (left <= 0) return;
    const k = T - partyStart, rise = partyT > 0 ? Math.min(1, Math.max(0, (k - 0.6) / 1.6)) : 1, ease = 1 - Math.pow(1 - rise, 3);
    const alpha = Math.min(1, left / 20e3), top = partyTop();
    ctx.save(); ctx.globalAlpha = alpha; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // two swags of pennant bunting
    for (let row = 0; row < 2; row++) {
      const y0 = top + 26 + row * 34, sag = 46, n = 3;
      for (let sw = 0; sw < n; sw++) {
        const xa = (sw / n) * R.W, xb = ((sw + 1) / n) * R.W, yAt = (u) => y0 + Math.sin(u * Math.PI) * sag + Math.sin(T * 1.6 + sw + row) * 2;
        ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 2; ctx.beginPath();
        for (let u = 0; u <= 1.001; u += 0.05) { const xx = xa + (xb - xa) * u; u === 0 ? ctx.moveTo(xx, yAt(u)) : ctx.lineTo(xx, yAt(u)); } ctx.stroke();
        const flags = 6;
        for (let f = 0; f < flags; f++) {
          const u = (f + 0.5) / flags, xx = xa + (xb - xa) * u, yy = yAt(u), sway = Math.sin(T * 2.2 + f + sw * 3) * 0.12;
          ctx.save(); ctx.translate(xx, yy); ctx.rotate(sway); ctx.fillStyle = PCOLS[(f + sw * 2 + row * 3) % PCOLS.length];
          ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.lineTo(0, 30); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-2, 0); ctx.lineTo(-1, 22); ctx.closePath(); ctx.fill(); ctx.restore();
        }
      }
    }
    // curly streamers hanging between the swags
    for (let i = 0; i < 9; i++) {
      const x = (i + 0.5) / 9 * R.W + Math.sin(i * 7) * 14, y = top + 30 + (i % 2) * 30, len = 90 + (i * 37) % 70;
      ctx.strokeStyle = PCOLS[(i * 3) % PCOLS.length]; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y);
      for (let d = 0; d <= len; d += 4) ctx.lineTo(x + Math.sin(d * 0.16 + T * 2.5 + i) * (5 + d * 0.06), y + d * ease);
      ctx.stroke();
    }
    // balloons bumping along under the ceiling: they float up from the floor when the party starts, then drift and
    // bob, each on its own rhythm, strings dangling (lower toward the sides, under the sloping roof)
    if (BALLOONS.every((im) => im.complete && im.naturalWidth)) {
      const n = 7, bw = Math.min(60, R.W * 0.1); balloonHit = [];
      for (let i = 0; i < n; i++) {
        if (popped.has(i)) continue;
        const im = BALLOONS[(i * 3) % BALLOONS.length], bh = bw * im.naturalHeight / im.naturalWidth;
        const u = (i + 0.5) / n, ph = i * 1.7, x = u * R.W + Math.sin(T * 0.35 + ph) * 14 + Math.sin(i * 5.3) * 10;
        const y = top + 128 + Math.abs(u - 0.5) * 2 * 38 + Math.sin(T * 1.3 + ph) * 4 + (i % 2) * 18;
        const k = partyT > 0 ? Math.max(0, Math.min(1, (T - partyStart - 0.4 - i * 0.12) / 2.2)) : 1, up = (1 - (1 - Math.pow(1 - k, 3))) * (R.H - y + bh);
        if (up < 1) balloonHit.push({ i, x, y: y - bw * 0.62 + bw * 0.5, r: bw * 0.6, col: ['#ff5a5a', '#4ea8de', '#ffd23f', '#5cbf6a', '#ff8fc8', '#ff9f1c', '#9b5de5'][(i * 3) % 7] });
        ctx.save(); ctx.translate(x, y + up); ctx.rotate(Math.sin(T * 0.9 + ph) * 0.06); ctx.drawImage(im, -bw / 2, -bw * 0.62, bw, bh); ctx.restore();
      }
    }
    ctx.restore();
  }

  function goSleep() {
    const p = DG.pet();
    if (p.asleep) return wake(false);
    if (busy || play) { DG.ui.toast('One thing at a time! 🥟'); return; }
    const night = DG.isNight();
    if (p.needs.energy >= 92 && !night) { say('Not sleepy!'); DG.ui.toast(`${pname()} is full of energy! Try again when Energy is lower.`); return; }
    busy = true; say('*yawn*', 1.4);
    walkTo(R.spots.bed, () => {
      p.asleep = true; p.nightAwake = false; p.autoSlept = night; busy = false; DG.audio.play('snore');
      DG.ui.toast(night ? `🌙 Night night! ${pname()} will sleep until 6 AM.` : `🛏️ ${pname()} is napping. Energy slowly refills while asleep (about ${DG.SLEEP_REFILL} per hour).`);
      DG.save(); renderHud();
    });
  }
  function bedtime() {
    const p = DG.pet();
    endPlay();
    // p.asleep was just set by DG.nightCheck(); walk over first, then lie down
    p.asleep = false; busy = true; say('*big yawn* Bedtime...', 2);
    walkTo(R.spots.bed, () => {
      p.asleep = true; p.autoSlept = true; busy = false; DG.audio.play('snore');
      DG.ui.toast(`🌙 It's 11 PM. ${pname()} climbed into bed and will wake up at 6 AM.`);
      DG.save(); renderHud();
    });
  }
  function wake(auto) {
    const p = DG.pet(); if (!p.asleep) return;
    p.asleep = false; p.autoSlept = false; P.x = R.spots.bed.x - 110; P.y = R.spots.bed.y; P.hopV = 300;
    if (!auto && DG.isNight() && DG.isExcited(p)) { P.mood = 'joy'; P.moodT = 2; say('I\'m too excited to sleep!', 2.5); }
    else if (!auto && DG.isNight()) {
      p.nightAwake = true; P.mood = 'sleepy'; P.moodT = 3;
      say('*yawn* ...but it\'s night...', 2.5);
      DG.ui.toast(`🌙 ${pname()} is awake past bedtime. Energy drains fast until you tuck it back in.`);
    } else say(auto ? 'Good morning! ☀️' : '*yawn* Morning!', 2);
    if (auto) DG.ui.toast(`☀️ Good morning! ${pname()} is up and ready for the day.`);
    DG.save(); renderHud();
  }

  /* ---------- Play ---------- */
  function startPlay(toy) {
    const p = DG.pet();
    if (busy) { DG.ui.toast('One thing at a time! 🥟'); return; }
    wakeIfAsleep();
    if (p.needs.energy < 10) { say('Too sleepy...'); DG.ui.toast(`${pname()} is too tired to play. Try a nap first!`); return; }
    endPlay();
    play = { toy, count: 0 };
    if (P.walking) { P.walking = false; P.onArrive = null; }
    if (toy === 'ball') play.ball = { state: 'held', x: P.x, y: P.y };
    if (toy === 'mushroom') play.mush = { x: Math.min(820, P.x + 170), y: 470, sq: 0, t0: -9 };
    if (toy === 'hoop') play.hoop = null;
    if (toy === 'bubbles') play.bubs = [];
    if (toy === 'drum') { play.drum = { x: P.x, y: P.y + 34, hit: 0, side: 1 }; play.beats = []; play.dance = 0; P.flip = false; }
    if (toy === 'soccer') { // put down on the floor in front of you, on the side with more room; tap to start keepie-ups
      const [x0, x1] = ballWalls(), side = P.x < (x0 + x1) / 2 ? 1 : -1;
      play.soc = { x: Math.max(x0, Math.min(x1, P.x + side * 90)), y: Math.min(CAM.on ? CAM.walkMax + 14 : 512, Math.max(P.y + 22, ...['bowl', 'basket'].map((k) => R[k].y + R[k].h + 8))), z: 60, vx: 0, vz: 0, rot: 0, spin: 1, state: 'drop', n: 0, lock: 0, going: 0, rec: false };
    }
    if (toy === 'blocks') {
      // stack on open floor next to the dumpling, away from the furniture
      const clear = (x) => !['tub', 'bowl', 'basket', 'bed'].some((k) => x > R[k].x - 30 && x < R[k].x + R[k].w + 30);
      const opts = [115, -115, 170, -170, 230, -230].map((dx) => P.x + dx).filter((x) => x > 90 && x < R.W - 90);
      const bx = opts.find(clear) || opts[0] || P.x + 115;
      play.blocks = { x: bx, y: Math.min(CAM.on ? CAM.walkMax : 492, P.y + 26), n: 0, fall: null };
    }
    if (toy === 'kite') play.kite = { x: 450, y: 120, tx: 450, ty: 120, swoop: 0, t: 0 };
    const bar = root.querySelector('#h-play');
    bar.hidden = false;
    bar.innerHTML = toy === 'soccer'
      ? `<span>⚽ Keepie-ups! Tap as it drops to your feet.</span> <b id="ku-n" title="In a row">0</b> <small class="ku-best">Best <b id="ku-best">${DG.state.keepieBest || 0}</b></small> <button class="btn small">Done</button>`
      : `<span>${DG.TOYS[toy].icon} ${DG.TOYS[toy].tip}</span> <b id="play-count">0</b> <button class="btn small">Done</button>`;
    bar.querySelector('button').onclick = () => endPlay();
  }
  /** Where the soccer ball bounces back: the room's walls, or the edges of what you can see when zoomed in. */
  const ballWalls = () => { const a = CAM.on ? CAM.x : 0, b = CAM.on ? CAM.x + CAM.vw : R.W; return [Math.max(45, a + 24), Math.min(R.W - 45, b - 24)]; };
  /* keepie-ups, kicked from your dumpling's feet: how high the ball is when a foot meets it, and how fast it falls (a bit quicker every touch) */
  const kuFoot = () => 16;
  const kuGrav = (n) => 1350 * (1 + Math.min(1.1, n * 0.035));
  const kuUp = (n) => Math.sqrt(2 * kuGrav(n) * (size() * 1.05 + 50)); // up to about head height and a bit over
  const KU_LO = -16, KU_HI = 78, KU_PERF = [-9, 24]; // the tap window: as the ball comes down to your feet (it misses once it hits the floor)
  const kuX = (b) => P.x + b.foot * size() * 0.24; // in front of the left or right foot
  function kuBar() {
    const b = play && play.soc; if (!b || !root) return;
    const n = root.querySelector('#ku-n'), best = root.querySelector('#ku-best');
    if (n) n.textContent = b.n; if (best) best.textContent = DG.state.keepieBest || 0;
  }
  function kuEnd(b) { // the ball got past you: the run ends
    const n = b.n, best = DG.state.keepieBest || 0;
    if (b.rec) { DG.ui.toast(`🏆 New keepie-up record: <b>${n}</b> in a row!`, 'gold'); DG.audio.play('cheer'); say('New record! 🏆', 1.8); P.mood = 'joy'; P.moodT = 1.5; }
    else if (n >= 3) say(pick([`${n} in a row!`, `${n}! Not bad!`, `Ooh, ${n}!`]), 1.4);
    else say(pick(['Oops!', 'Whoops!', 'Again!']), 1);
    if (n >= best && n) DG.save();
    b.rec = false;
  }
  function endPlay() {
    if (!play) return;
    play = null; P.rot = 0; const bar = root && root.querySelector('#h-play'); if (bar) bar.hidden = true;
    DG.save();
  }
  function playReward(text) {
    if (!play) return; // playtime already ended (e.g. the ball landed after closing the toy box)
    const p = DG.pet();
    DG.addNeeds({ happiness: 5, energy: -0.8 });
    p.care.plays++; play.count++;
    hearts(3); floatText(text || '+5 ♥');
    const pc = root.querySelector('#play-count'); if (pc) pc.textContent = play.count;
    if (play.count % 5 === 0) {
      const c = DG.careCoins(3);
      DG.ui.toast(c ? `🎉 Play challenge: ${play.count} plays! +${c} <i class="dcoin"></i>` : `🎉 ${play.count} plays! (Today's care coins are maxed — still fun!)`, c ? 'gold' : '');
      if (c) DG.audio.play('coin');
    }
    renderHud();
    if (p.needs.energy < 8) { say('So tired...'); DG.ui.toast(`${pname()} is worn out. Time for a nap!`); endPlay(); }
  }
  function playClick(pt) {
    if (!play) return;
    if (play.toy === 'ball') {
      const b = play.ball; if (b.state !== 'held') return;
      const ex = Math.max(80, Math.min(840, pt.x)), ey = Math.max(350, Math.min(490, pt.y));
      Object.assign(b, { state: 'fly', sx: P.x, sy: P.y - size() * 0.6, ex, ey, t: 0 });
      DG.audio.play('whoosh'); P.mood = 'surprised'; P.moodT = 0.6;
    } else if (play.toy === 'mushroom') {
      const m = play.mush;
      if (Math.hypot(pt.x - m.x, pt.y - (m.y - 30)) < 70) {
        m.sq = 1; m.t0 = T; DG.audio.play('squeak');
        P.hopV = 380; P.mood = 'joy'; P.moodT = 1;
        parts.push({ kind: 'text', text: 'SQUEAK!', x: m.x, y: m.y - 80, vy: -50, size: 18, life: 1, max: 1, color: '#d65c4a', bold: true });
        playReward('Hee hee!');
      } else {
        m.x = Math.max(80, Math.min(840, pt.x)); m.y = Math.max(360, Math.min(490, pt.y));
        walkTo({ x: m.x - 110, y: m.y }, null);
      }
    } else if (play.toy === 'hoop') {
      if (play.hoop) return;
      if (P.walking) return;
      play.hoop = { x: -60, y: P.y, jumped: false };
      DG.audio.play('whoosh');
    } else if (play.toy === 'bubbles') {
      if (play.bubs.length > 7) return;
      DG.audio.play('pop');
      for (let i = 0; i < 3; i++) play.bubs.push({ x: pt.x + rand(-30, 30), y: Math.min(440, pt.y) + rand(-20, 20), vx: rand(-25, 25), vy: rand(-30, -12), r: rand(14, 24), w: rand(0, 6), life: rand(5, 8) });
      chaseBubble();
    } else if (play.toy === 'drum') {
      const d = play.drum;
      if (Math.hypot(pt.x - d.x, pt.y - (d.y - 40)) < 95) { // tap the drum (or your dumpling) to play it
        d.hit = 1; d.side = -d.side; DG.audio.play('drum'); P.squash = 0.06;
        const now = T; play.beats.push(now); play.beats = play.beats.filter((b) => now - b < 2.5);
        parts.push({ kind: 'text', text: pick(['♪', '♫', 'BOM!', 'ba-dum!']), x: d.x + rand(-20, 20), y: d.y - 80, vy: -60, size: 22, life: 1, max: 1, color: '#c96f3a', bold: true });
        P.mood = 'joy'; P.moodT = 0.6;
        play.dance = Math.min(3, play.dance + 0.45);
        if (play.beats.length >= 6) { play.beats = []; say(pick(['Dance party!', 'Groovy!', '♪ La la la ♪']), 1.4); playReward('Groovy!'); }
      } else { // tap elsewhere: carry the drum over there
        walkTo({ x: Math.max(80, Math.min(R.W - 80, pt.x)), y: Math.max((R.walkMin || 410) + 10, Math.min(CAM.on ? CAM.walkMax : 480, pt.y)) }, () => { P.flip = false; });
      }
    } else if (play.toy === 'soccer') {
      const b = play.soc;
      if (b.state !== 'air') { // go over and flick it up (even if it's still rolling)
        if (b.going && T - b.going < 4) return;
        b.going = T;
        walkTo({ x: b.x + (P.x < b.x ? -6 : 6), y: Math.max(R.walkMin || 410, b.y - 8) }, () => {
          if (!play || play.soc !== b || b.state === 'air') return;
          b.going = 0; b.state = 'air'; b.n = 0; b.rec = false; b.foot = 1; b.x = kuX(b); b.y = P.y + 8; b.z = 6; b.vz = kuUp(0); b.spin = Math.random() < 0.5 ? -1 : 1;
          P.hopV = 260; DG.audio.play('whoosh'); say(pick(['Keepie-ups!', 'Here goes!', 'Watch this!']), 1.1); kuBar();
        });
      } else if (b.state === 'air') {
        if (T < b.lock) return;
        const d = b.z - kuFoot();
        if (b.vz < 0 && d > KU_LO && d < KU_HI) { // a kick!
          const perf = d > KU_PERF[0] && d < KU_PERF[1];
          b.n++; b.vz = kuUp(b.n) * (perf ? 1.04 : 1); b.spin = -b.spin; b.z = Math.max(b.z, 4); if (Math.random() < 0.45) b.foot = -b.foot;
          P.hopV = perf ? 200 : 150; P.flip = b.foot < 0; P.mood = 'joy'; P.moodT = 0.8;
          DG.audio.play(perf ? 'coin' : 'pop');
          for (let i = 0; i < (perf ? 7 : 3); i++) parts.push({ kind: 'star', x: b.x + rand(-16, 16), y: b.y - b.z + rand(0, 16), vy: rand(-70, -20), size: rand(8, 13), life: 0.5, max: 0.5, color: perf ? '#ffd75a' : '#ffffff' });
          parts.push({ kind: 'text', text: String(b.n), x: b.x + 46, y: b.y - b.z, vy: -70, size: b.n % 10 ? 22 : 30, life: 0.8, max: 0.8, color: perf ? '#e0a020' : '#5a3a22', bold: true });
          if (perf) floatText('Perfect!');
          if (b.n > (DG.state.keepieBest || 0)) { if (!b.rec && DG.state.keepieBest) parts.push({ kind: 'text', text: 'New record!', x: b.x, y: b.y - b.z - 40, vy: -40, size: 20, life: 1.2, max: 1.2, color: '#e0533a', bold: true }); b.rec = true; DG.state.keepieBest = b.n; }
          if (b.n % 5 === 0) playReward(`${b.n} in a row!`);
          kuBar();
        } else { // too soon: your dumpling bobs at nothing, and has to wait a moment
          b.lock = T + 0.45; P.hopV = 180;
          parts.push({ kind: 'text', text: 'Too early!', x: P.x, y: P.y - size() * 1.1, vy: -50, size: 16, life: 0.7, max: 0.7, color: '#a06a4a', bold: true });
        }
      }
    } else if (play.toy === 'blocks') {
      const b = play.blocks;
      if (b.fall) return;
      b.n++; DG.audio.play('stack');
      if (b.n >= 5 || (b.n >= 3 && Math.random() < 0.3)) {
        walkTo({ x: b.x + (P.x < b.x ? -70 : 70), y: b.y - 20 }, () => {
          if (!play || play.toy !== 'blocks') return;
          b.fall = { t: 0, n: b.n, pieces: Array.from({ length: b.n }, (_, i) => ({ x: b.x, y: b.y - i * 34 - 17, vx: rand(60, 240) * (P.x < b.x ? 1 : -1), vy: rand(-260, -80), r: 0, vr: rand(-6, 6) })) };
          DG.audio.play('thud'); P.hopV = 360; P.mood = 'joy'; P.moodT = 1.5; say('CRASH! Hee hee!', 1.6);
          playReward('Crash!');
        });
      } else say(pick(['Higher!', 'Ooh!', 'Careful...']), 0.9);
    } else if (play.toy === 'kite') {
      const k = play.kite;
      k.tx = Math.max(80, Math.min(820, pt.x)); k.ty = Math.max(60, Math.min(260, pt.y)); k.swoop = 1.3;
      DG.audio.play('whoosh');
      walkTo({ x: k.tx, y: 455 }, null);
    }
  }
  function chaseBubble() {
    if (!play || play.toy !== 'bubbles' || P.walking || !play.bubs.length) return;
    const b = play.bubs.reduce((best, x) => (Math.abs(x.x - P.x) < Math.abs(best.x - P.x) ? x : best), play.bubs[0]);
    walkTo({ x: Math.max(60, Math.min(860, b.x)), y: Math.max(420, Math.min(490, P.y)) }, () => {
      if (!play || play.toy !== 'bubbles') return;
      P.hopV = 480; DG.audio.play('jump');
      setTimeout(() => {
        if (!play || play.toy !== 'bubbles') return;
        const hit = play.bubs.filter((x) => Math.abs(x.x - P.x) < 70);
        if (hit.length) {
          hit.forEach((x) => { x.life = 0; for (let k = 0; k < 6; k++) parts.push({ kind: 'dot', color: '#bfe3ff', x: x.x, y: x.y, vx: rand(-90, 90), vy: rand(-90, 60), size: 3, life: 0.5, max: 0.5 }); });
          DG.audio.play('pop'); playReward(hit.length > 1 ? `Pop x${hit.length}!` : 'Pop!');
        }
        setTimeout(chaseBubble, 350);
      }, 220);
    });
  }
  function updatePlay(dt) {
    if (!play) return;
    if (play.toy === 'ball') {
      const b = play.ball;
      if (b.state === 'held') { b.x = P.x + (P.flip ? -30 : 30); b.y = P.y - 10 - P.hop; }
      else if (b.state === 'fly') {
        b.t += dt / 0.7; const k = Math.min(1, b.t);
        b.x = b.sx + (b.ex - b.sx) * k; b.y = b.sy + (b.ey - b.sy) * k - Math.sin(Math.PI * k) * 140;
        if (k >= 1) { // land, then keep bouncing and rolling in the direction it was thrown
          DG.audio.play('boing');
          Object.assign(b, { state: 'bounce', gx: b.ex, gy: b.ey, z: 0, vz: 330, vx: (b.ex - b.sx) * 0.75, vy: (b.ey - b.sy) * 0.25 });
          P.mood = 'joy'; P.moodT = 1;
        }
      } else if (b.state === 'bounce') {
        const maxY = CAM.on ? CAM.walkMax : 495;
        b.vz -= 1500 * dt; b.z += b.vz * dt;
        if (b.z <= 0) {
          b.z = 0;
          if (b.vz < -90) { b.vz = -b.vz * 0.55; DG.audio.play('boing'); } else b.vz = 0;
        }
        const fr = b.z > 0 ? 0.25 : 2.4; // rolls to a stop once it stops bouncing
        b.vx *= Math.max(0, 1 - fr * dt); b.vy *= Math.max(0, 1 - fr * dt);
        b.gx += b.vx * dt; b.gy += b.vy * dt;
        if (b.gx < 70) { b.gx = 70; b.vx = Math.abs(b.vx) * 0.7; DG.audio.play('boing'); }
        if (b.gx > R.W - 70) { b.gx = R.W - 70; b.vx = -Math.abs(b.vx) * 0.7; DG.audio.play('boing'); }
        if (b.gy < 415) { b.gy = 415; b.vy = Math.abs(b.vy) * 0.6; }
        if (b.gy > maxY) { b.gy = maxY; b.vy = -Math.abs(b.vy) * 0.6; }
        b.x = b.gx; b.y = b.gy - b.z;
        if (!P.walking || Math.hypot(P.tx - b.gx, P.ty - b.gy) > 40) walkTo({ x: b.gx, y: b.gy }); // chase it
        if (b.z === 0 && b.vz === 0 && Math.hypot(b.vx, b.vy) < 12) {
          b.state = 'ground';
          walkTo({ x: b.gx, y: b.gy }, () => { b.state = 'held'; DG.audio.play('squeak'); P.hopV = 300; say(pick(['Got it!', 'Again!', 'Wheee!']), 1.2); playReward(); });
        }
      }
    } else if (play.toy === 'mushroom') {
      play.mush.sq = Math.max(0, play.mush.sq - dt * 3);
    } else if (play.toy === 'hoop' && play.hoop) {
      const h = play.hoop; h.x += 340 * dt;
      if (!h.jumped && Math.abs(h.x - P.x) < 80) { h.jumped = true; P.hopV = 560; DG.audio.play('jump'); }
      if (h.x > 980) { play.hoop = null; if (h.jumped) { say('Through the hoop!', 1.3); playReward('Nice jump!'); } }
    } else if (play.toy === 'bubbles') {
      play.bubs.forEach((b) => { b.x += (b.vx + Math.sin(T * 2 + b.w) * 15) * dt; b.y += b.vy * dt; b.life -= dt; });
      play.bubs = play.bubs.filter((b) => b.life > 0 && b.y > 60);
      if (!P.walking && play.bubs.length && P.hop <= 0) chaseBubble();
    } else if (play.toy === 'drum') {
      const d = play.drum;
      d.hit = Math.max(0, d.hit - dt * 5);
      d.x += (P.x - d.x) * Math.min(1, dt * 12); d.y = P.y + 34; // the drum stays right in front
      P.squash *= Math.max(0, 1 - dt * 10);
      play.dance = Math.max(0, play.dance - dt);
      if (play.dance > 0.2 && !P.walking) P.rot = Math.sin(T * 8) * 0.08 * Math.min(1, play.dance); // sway to the beat
      else if (!P.action) P.rot *= 0.85;
    } else if (play.toy === 'soccer') {
      const b = play.soc, [x0, x1] = ballWalls();
      if (b.state === 'air') { // up and down over your dumpling's head
        b.vz -= kuGrav(b.n) * dt; b.z += b.vz * dt;
        b.x += (kuX(b) - b.x) * Math.min(1, dt * 6); b.y = P.y + 8; b.rot += b.spin * dt * 4;
        if (b.vz < 0 && b.z <= 0) { // it hit the floor: missed
          b.state = 'drop'; b.z = 0; b.vx = b.foot * rand(160, 280); b.vz = 260;
          DG.audio.play('boing'); kuEnd(b);
        }
        return;
      }
      b.vz -= 1500 * dt; b.z += b.vz * dt;
      if (b.z <= 0) { b.z = 0; if (b.vz < -110) { b.vz = -b.vz * 0.55; DG.audio.play('boing'); } else b.vz = 0; }
      b.vx *= Math.max(0, 1 - (b.z > 0 ? 0.3 : 1.6) * dt); if (Math.abs(b.vx) < 8) b.vx = 0;
      b.x += b.vx * dt; b.rot += (b.vx * dt) / 21;
      if ((b.x < x0 && b.vx <= 0) || (b.x > x1 && b.vx >= 0)) { b.x = b.x < x0 ? x0 : x1; b.vx *= -0.7; }
      if (b.state === 'drop' && b.z === 0 && b.vz === 0 && !b.vx) b.state = 'rest';
    } else if (play.toy === 'blocks' && play.blocks.fall) {
      const fl = play.blocks.fall; fl.t += dt;
      const fy = play.blocks.y + 6; fl.pieces.forEach((q) => { q.vy += 900 * dt; q.x += q.vx * dt; q.y = Math.min(fy, q.y + q.vy * dt); if (q.y >= fy) { q.vx *= 0.9; q.vy = 0; } q.r += q.vr * dt * (q.vy ? 1 : 0.2); });
      if (fl.t > 1.6) { play.blocks.fall = null; play.blocks.n = 0; }
    } else if (play.toy === 'kite') {
      const k = play.kite; k.t += dt;
      k.swoop = Math.max(0, k.swoop - dt);
      const wantY = k.swoop > 0 ? k.ty + 160 * Math.sin((1.3 - k.swoop) / 1.3 * Math.PI) : 110 + Math.sin(k.t * 1.3) * 25;
      k.x += (k.tx - k.x) * Math.min(1, dt * 2.5); k.y += (wantY - k.y) * Math.min(1, dt * 4);
      if (k.swoop > 0 && !k.jumped && k.y > 250 && Math.abs(k.x - P.x) < 110) {
        k.jumped = true; P.hopV = 600; DG.audio.play('jump'); say(pick(['Almost!', 'Wheee!', 'Up up up!']), 1.2); playReward('Wheee!');
      }
      if (k.swoop <= 0) k.jumped = false;
    }
  }
  function drawSoccer() {
    if (!play || play.toy !== 'soccer') return;
    const b = play.soc, k = Math.max(0.45, 1 - b.z / 160), v = Math.abs(b.vx);
    ctx.fillStyle = `rgba(90,55,30,${0.2 * k})`; ctx.beginPath(); ctx.ellipse(b.x, b.y + 1, 20 * k, 6 * k, 0, 0, TAU); ctx.fill();
    if (v > 260) { // speed lines behind it
      const d = -Math.sign(b.vx), len = Math.min(90, v * 0.08); ctx.lineCap = 'round'; ctx.lineWidth = 3;
      [-12, 0, 12].forEach((dy, i) => { const y = b.y - b.z - 21 + dy, x = b.x + d * (24 - Math.abs(dy) * 0.4), l = len * (i === 1 ? 1 : 0.65), g = ctx.createLinearGradient(x, 0, x + d * l, 0); g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d * l, y); ctx.stroke(); });
    }
    DG.draw.toy(ctx, 'soccer', b.x, b.y - b.z, 1.1, { rot: b.rot });
    if (b.state === 'air') { // a ring round the ball: it turns gold while a tap would kick it
      const d = b.z - kuFoot(), on = b.vz < 0 && d > KU_LO && d < KU_HI && T >= b.lock;
      ctx.save(); ctx.lineWidth = on ? 4 : 2; ctx.strokeStyle = on ? 'rgba(255,200,40,0.95)' : 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(b.x, b.y - b.z - 21, on ? 30 : 27, 0, TAU); ctx.stroke(); ctx.restore();
    }
  }
  function drawBall() {
    if (!play || play.toy !== 'ball') return;
      const b = play.ball;
    if (b.state !== 'held') {
      const fly = b.state === 'fly', sx = fly ? b.sx + (b.ex - b.sx) * Math.min(1, b.t) : b.state === 'bounce' ? b.gx : b.x;
      const sy = fly ? b.sy + (b.ey - b.sy) * Math.min(1, b.t) + 20 : b.state === 'bounce' ? b.gy + 2 : b.y + 2;
      const k = b.state === 'bounce' ? Math.max(0.45, 1 - b.z / 160) : 1;
      ctx.fillStyle = `rgba(90,55,30,${0.18 * k})`; ctx.beginPath(); ctx.ellipse(sx, sy, 16 * k, 5 * k, 0, 0, TAU); ctx.fill();
    }
    DG.draw.toy(ctx, 'ball', b.x, b.y + 6, 1.05, { rot: (b.state === 'bounce' ? b.gx : b.x) / 17 });
  }
  function drawPlay() {
    if (!play) return;
    if (play.toy === 'ball') {
      // drawn depth-sorted with the furniture (see drawBall)
    } else if (play.toy === 'mushroom') { // squashes flat, springs up with a little hop, wobbles, then settles; idle, it breathes
      const m = play.mush, d = T - m.t0;
      let sx, sy, hop = 0, rot = 0;
      if (d < 1) {
        const k = Math.exp(-d * 5.5), c = Math.cos(d * 20) * k;
        sy = 1 - 0.32 * c; sx = 1 + 0.24 * c; rot = 0.09 * Math.sin(d * 15) * k;
        if (d > 0.06 && d < 0.42) hop = 20 * Math.sin(Math.PI * (d - 0.06) / 0.36);
      } else { const b = Math.sin(T * 2.6); sy = 1 + 0.018 * b; sx = 1 - 0.01 * b; }
      const sh = 1 - Math.min(0.35, hop / 50);
      ctx.fillStyle = 'rgba(90,55,30,0.16)'; ctx.beginPath(); ctx.ellipse(m.x, m.y + 2, 32 * sh, 6.5 * sh, 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(m.x, m.y - hop); ctx.rotate(rot); ctx.scale(sx, sy);
      DG.draw.toy(ctx, 'mushroom', 0, 0, 1.05, { squeak: d < 0.55 });
      ctx.restore();
    } else if (play.toy === 'hoop' && play.hoop) {
      const h = play.hoop;
      DG.draw.toy(ctx, 'hoop', h.x, h.y - 2, 1, { r: 68, rot: h.x / 60 });
    } else if (play.toy === 'bubbles') {
      play.bubs.forEach((b) => {
        ctx.globalAlpha = Math.min(1, b.life);
        ctx.fillStyle = 'rgba(220,240,255,0.45)'; ctx.strokeStyle = 'rgba(140,190,240,0.9)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.22, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      });
    } else if (play.toy === 'drum') {
      const d = play.drum, k = 1 + d.hit * 0.08;
      ctx.save(); ctx.translate(d.x, d.y); ctx.scale(k, 2 - k);
      ctx.fillStyle = 'rgba(90,55,30,0.15)'; ctx.beginPath(); ctx.ellipse(0, 2, 40, 7, 0, 0, TAU); ctx.fill();
      DG.draw.toy(ctx, 'drum', 0, 0, 1.1, { hit: d.hit, noSticks: true });
      ctx.restore();
    } else if (play.toy === 'blocks') {
      const b = play.blocks, cols = ['#ff8f7d', '#7fb2ff', '#ffd36a', '#6fd3b5', '#c49bff'];
      const drawBlock = (x, y, i, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r || 0); DG.draw.toy(ctx, 'block', 0, 15, 1.1, { color: cols[i % 5], letter: 'ABCDE'[i % 5] }); ctx.restore(); };
      if (b.fall) b.fall.pieces.forEach((q, i) => drawBlock(q.x, q.y, i, q.r));
      else for (let i = 0; i < b.n; i++) drawBlock(b.x + Math.sin(T * 3 + i) * i * 0.8, b.y - i * 34 - 17, i);
      if (!b.fall && !b.n) { ctx.fillStyle = 'rgba(90,70,54,0.4)'; ctx.font = '600 14px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('tap to stack', b.x, b.y); }
    } else if (play.toy === 'kite') {
      const k = play.kite;
      ctx.strokeStyle = 'rgba(90,70,54,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(k.x, k.y + 30);
      ctx.quadraticCurveTo((k.x + P.x) / 2, Math.max(k.y, P.y - 200), P.x + 20, P.y - size() * 0.5 - P.hop); ctx.stroke();
      ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(Math.sin(k.t * 2) * 0.15);
      DG.draw.toy(ctx, 'kite', 0, 50, 1.15, { t: k.t });
      ctx.restore();
    }
  }

  /* ---------- Bath ---------- */
  function openBath() {
    const p = DG.pet();
    if (busy || play) { DG.ui.toast('One thing at a time! 🥟'); return; }
    wakeIfAsleep();
    if (p.needs.cleanliness >= 98) { say('Already sparkly!'); DG.ui.toast(`${pname()} is already squeaky clean!`); return; }
    busy = true; say(pick(['Bath time!', 'Splish splash!', 'Bubbles!']), 1.4);
    // too big for the tub (it would have to shrink to fit): just wander over beside it and start the bath
    if (DG.stage().scale > 0.75) { // Medium and up; Baby and Small still climb in
      walkTo(R.spots.tub, () => { P.flip = true; busy = false; bathModal(true); });
      return;
    }
    walkTo(R.spots.tub, () => {
      P.flip = true; P.hopV = 420; DG.audio.play('splash'); P.inTub = true;
      for (let i = 0; i < 10; i++) parts.push({ kind: 'bubble', x: R.spots.tub.x + rand(-60, 60), y: R.tub.y + 30, vx: rand(-30, 30), vy: rand(-90, -40), size: rand(5, 10), life: 1, max: 1 });
      setTimeout(() => { busy = false; bathModal(); }, 650);
    });
  }
  function bathModal(beside) {
    const p = DG.pet();
    const BW = 520, BH = 400;
    const n = Math.max(5, Math.min(12, Math.round((100 - p.needs.cleanliness) / 7)));
    const spots = [];
    for (let i = 0; i < n; i++) spots.push({ x: rand(-0.65, 0.65), y: rand(-0.95, -0.3) * (p.type === 'gyoza' ? 0.75 : 1), r: rand(0.09, 0.14), a: 1, done: false });
    const bubbles = [], fx = [];
    let phase = 'scrub', drag = false, lastPt = null, raf2 = 0, done = false, t = 0;
    const startClean = p.needs.cleanliness;
    const cx = BW / 2, cy = 330, U = 125;
    DG.ui.modal({
      title: '🛁 Bath Time', wide: true, cls: 'bath-modal',
      html: `<p class="bath-msg" id="bath-msg">Rub the dirty spots to scrub them! 🧽</p><canvas class="bath-canvas" id="bath-canvas"></canvas>`,
      buttons: [{ label: 'Done', cls: 'ghost' }],
      onClose() {
        cancelAnimationFrame(raf2);
        if (beside) P.flip = false; // it never got in: it just turns back round
        else { P.inTub = false; P.flip = false; P.x = R.spots.tub.x + 70; P.hopV = 380; }
        if (!done) {
          const frac = spots.filter((s) => s.done).length / spots.length * 0.6 + (phase === 'rinse' ? 0.3 : 0);
          p.needs.cleanliness = Math.min(100, startClean + (100 - startClean) * frac);
          DG.save(); renderHud();
        }
      },
      onOpen(el) {
        const cv = el.querySelector('#bath-canvas'), c2 = cv.getContext('2d'), msg = el.querySelector('#bath-msg');
        const check = (pt, moved) => {
          if (phase === 'scrub') {
            spots.forEach((s) => {
              if (s.done) return;
              const sx = cx + s.x * U, sy = cy + s.y * U;
              if (Math.hypot(pt.x - sx, pt.y - sy) < s.r * U + 28) {
                s.a -= moved * 0.0045;
                if (Math.random() < 0.3) fx.push({ kind: 'bubble', x: pt.x + rand(-10, 10), y: pt.y + rand(-10, 10), vy: -30, size: rand(4, 8), life: 0.6, max: 0.6 });
                if (s.a <= 0) {
                  s.done = true; s.a = 0; DG.audio.play('pop');
                  for (let k = 0; k < 4; k++) bubbles.push({ x: sx + rand(-25, 25), y: sy + rand(-20, 20), r: rand(10, 18), w: rand(0, 6) });
                }
              }
            });
            if (spots.every((s) => s.done)) { phase = 'rinse'; msg.innerHTML = 'Sparkly! Now <b>rinse off the bubbles</b> 🚿 — rub over them with the shower.'; DG.audio.play('good'); }
          } else if (phase === 'rinse') {
            for (let i = bubbles.length - 1; i >= 0; i--) {
              const b = bubbles[i];
              if (Math.hypot(pt.x - b.x, pt.y - b.y) < b.r + 30) {
                bubbles.splice(i, 1); DG.audio.play('pop');
                for (let k = 0; k < 4; k++) fx.push({ kind: 'dot', color: '#8fd0ff', x: b.x, y: b.y, vx: rand(-80, 80), vy: rand(-120, 0), g: 500, size: 3, life: 0.6, max: 0.6 });
              }
            }
            if (!bubbles.length) finish();
          }
        };
        const finish = () => {
          phase = 'done'; done = true;
          p.needs.cleanliness = 100; DG.addNeeds({ happiness: 8 }); DG.fx.bath();
          p.care.baths++; DG.state.counters.baths++;
          DG.unlock('firstBath');
          const c = DG.careCoins(3);
          msg.innerHTML = `✨ All clean! ${pname()} is squeaky clean and happy. ${c ? `<b>+${c} <i class="dcoin"></i></b>` : ''}`;
          DG.audio.play('fanfare');
          for (let k = 0; k < 14; k++) fx.push({ kind: 'star', x: cx + rand(-120, 120), y: cy - rand(20, 260), vy: -20, size: rand(6, 12), life: 1.5, max: 1.5 });
          DG.save(); renderHud();
        };
        cv.addEventListener('pointerdown', (e) => { drag = true; lastPt = DG.ui.toLogical(cv, e, BW); cv.setPointerCapture(e.pointerId); });
        cv.addEventListener('pointerup', () => { drag = false; lastPt = null; });
        cv.addEventListener('pointermove', (e) => {
          const pt = DG.ui.toLogical(cv, e, BW); cv._pt = pt;
          if (!drag) return;
          const moved = lastPt ? Math.hypot(pt.x - lastPt.x, pt.y - lastPt.y) : 0;
          lastPt = pt; check(pt, moved);
        });
        let lt = performance.now();
        const frame = (now) => {
          if (!cv.isConnected) return;
          const dt = Math.min(0.05, (now - lt) / 1000); lt = now; t += dt;
          const k = DG.ui.fitCanvas(cv, BW, BH); c2.setTransform(k, 0, 0, k, 0, 0);
          c2.fillStyle = '#dff1ff'; c2.fillRect(0, 0, BW, BH);
          c2.fillStyle = '#cfe8fb';
          for (let x = 0; x < BW; x += 40) for (let y = 0; y < 260; y += 40) if (((x + y) / 40) % 2 === 0) c2.fillRect(x, y, 40, 40);
          c2.fillStyle = '#9fd6ff'; c2.beginPath(); c2.ellipse(cx, cy - 10, 220, 30, 0, 0, TAU); c2.fill();
          DG.draw.dumpling(c2, { type: p.type, look: p.look, x: cx, y: cy, size: U * 2, t, stage: DG.stageIndex(), shadow: false,
            mood: phase === 'done' ? 'joy' : drag ? 'squeak' : 'happy', accessory: null, trait: DG.traitShown(p), dirt: spots, squash: Math.sin(t * 3) * 0.015 });
          bubbles.forEach((b) => {
            const by = b.y + Math.sin(t * 2 + b.w) * 3;
            c2.fillStyle = 'rgba(255,255,255,0.85)'; c2.strokeStyle = 'rgba(140,190,240,0.9)'; c2.lineWidth = 2;
            c2.beginPath(); c2.arc(b.x, by, b.r, 0, TAU); c2.fill(); c2.stroke();
            c2.fillStyle = 'rgba(255,255,255,1)'; c2.beginPath(); c2.arc(b.x - b.r * 0.3, by - b.r * 0.3, b.r * 0.25, 0, TAU); c2.fill();
          });
          // tub front
          c2.fillStyle = '#fff'; DG.roundRect(c2, 20, cy - 10, BW - 40, 120, 50); c2.fill();
          c2.strokeStyle = '#bcd6ea'; c2.lineWidth = 4; c2.stroke();
          c2.fillStyle = '#ffd36a'; c2.beginPath(); c2.ellipse(BW - 90, cy - 18, 18, 13, 0, 0, TAU); c2.fill(); c2.beginPath(); c2.arc(BW - 80, cy - 34, 10, 0, TAU); c2.fill();
          DG.draw.updateParticles(fx, dt); fx.forEach((pp) => DG.draw.particle(c2, pp));
          if (cv._pt && phase !== 'done') {
            c2.font = '40px serif'; c2.textAlign = 'center'; c2.fillText(phase === 'scrub' ? '🧽' : '🚿', cv._pt.x, cv._pt.y + 14);
            if (phase === 'rinse' && drag) for (let i = 0; i < 2; i++) fx.push({ kind: 'dot', color: '#7cc4ff', x: cv._pt.x + rand(-14, 14), y: cv._pt.y + 20, vy: 300, size: 3, life: 0.3, max: 0.3 });
          }
          // progress
          const prog = phase === 'scrub' ? spots.filter((s) => s.done).length / spots.length * 0.5 : phase === 'rinse' ? 0.5 + 0.5 * (1 - bubbles.length / Math.max(1, spots.length * 4)) : 1;
          c2.fillStyle = 'rgba(255,255,255,0.8)'; DG.roundRect(c2, 20, BH - 34, BW - 40, 18, 9); c2.fill();
          c2.fillStyle = '#7fd8a6'; DG.roundRect(c2, 20, BH - 34, (BW - 40) * prog, 18, 9); c2.fill();
          raf2 = requestAnimationFrame(frame);
        };
        raf2 = requestAnimationFrame(frame);
      },
    });
  }

  const HJAM = { list: [], step: 0, side: 1 }; // jammy footprints from Granny's Jam Disaster cookie
  /* ---------- Personality moments ---------- */
  function doMoment() {
    const p = DG.pet(), n = p.needs;
    const opts = ['wander', 'wander', 'chase', 'hiccup', 'look'];
    if (n.energy < 40) opts.push('nap', 'nap');
    if (n.fullness < 30 || n.energy < 25) opts.push('grumble');
    const m = pick(opts);
    if (m === 'wander') walkTo({ x: rand(330, 650), y: rand(440, 480) });
    else if (m === 'chase') { P.action = 'chase'; P.actionT = 2.2; say('*chases its own pleat!*', 2); DG.audio.play('boing'); }
    else if (m === 'hiccup') { P.action = 'hiccup'; P.actionT = 2.0; P.hicN = 0; }
    else if (m === 'look') { P.mood = 'joy'; P.moodT = 1.5; say(pick(['♪', 'Hi!', '♥', 'La la~']), 1.5); parts.push({ kind: 'star', x: P.x + 40, y: P.y - size(), vy: -30, size: 10, life: 1, max: 1 }); }
    else if (m === 'nap') {
      busy = true;
      walkTo({ x: R.spots.bowl.x + 10, y: R.spots.bowl.y }, () => { P.action = 'doze'; P.actionT = 6; say('*dozed off by the bowl*', 2.5); DG.audio.play('snore'); });
    } else if (m === 'grumble') { say(n.fullness < 30 ? 'Tummy rumbles...' : 'So sleepy...', 2); P.mood = n.fullness < 30 ? 'grumpy' : 'sleepy'; P.moodT = 2; }
    P.momentT = rand(10, 22);
  }

  /* ---------- Main loop ---------- */
  function update(dt) {
    const p = DG.pet(); if (!p) return;
    T += dt;
    if (p.asleep) {
      P.zzzT -= dt;
      if (P.zzzT <= 0) { P.zzzT = 1.2; parts.push({ kind: 'text', text: 'z', x: DG.bedPoint(860, 0).x + 30, y: DG.bedPoint(0, 440).y - 90, vx: 20, vy: -35, size: 18 + Math.random() * 10, life: 2, max: 2, color: '#8a7ab8', bold: true }); }
    }
    if (p._justWoke) { // the clock woke the dumpling up (morning, or a full nap)
      delete p._justWoke; p.asleep = true; wake(true);
    }
    // walking
    if (P.walking) {
      const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy);
      const sp = 190 * (0.8 + DG.stage().scale * 0.3) * (DG.neglected() ? 0.55 : 1); // feeling poorly: a slow, sad shuffle
      if (d < 4 && P.path && P.path.length) { const nx = P.path.shift(); P.x = P.tx; P.y = P.ty; P.tx = nx.x; P.ty = nx.y; } // round the corner
      else if (d < 4) {
        P.walking = false; P.x = P.tx; P.y = P.ty;
        const cb = P.onArrive; P.onArrive = null; if (cb) cb();
      } else {
        P.x += (dx / d) * Math.min(d, sp * dt); P.y += (dy / d) * Math.min(d, sp * dt);
        if (DG.fx.has('jam')) { HJAM.step += Math.min(d, sp * dt); if (HJAM.step > 16) { HJAM.step = 0; HJAM.side = -HJAM.side; HJAM.list.push({ x: P.x + HJAM.side * 6, y: P.y + 2, t: T }); if (HJAM.list.length > 60) HJAM.list.shift(); } }
        if (Math.abs(dx) > 2) P.flip = dx < 0;
        if (P.hop <= 0 && P.hopV === 0) P.hopV = 170;
      }
    }
    // hop physics
    if (P.hop > 0 || P.hopV !== 0) {
      P.hopV -= 1500 * dt; P.hop += P.hopV * dt;
      if (P.hop <= 0) { if (P.hopV < -250) P.squash = Math.min(0.22, -P.hopV / 2500); P.hop = 0; P.hopV = 0; }
    }
    P.squash *= Math.max(0, 1 - dt * 9);
    // actions
    if (P.action) {
      P.actionT -= dt;
      if (P.action === 'eat') {
        P.munchT -= dt;
        if (P.munchT <= 0) { P.munchT = 0.6; DG.audio.play('munch'); for (let i = 0; i < 3; i++) parts.push({ kind: 'dot', color: '#fff1d6', x: P.x - 40, y: P.y - 40, vx: rand(-60, 20), vy: rand(-120, -40), g: 500, size: 3, life: 0.6, max: 0.6 }); }
        if (P.actionT <= 0) { P.action = null; finishEat(P.eatId); }
      } else if (P.action === 'chase') {
        P.flip = Math.sin(T * 14) > 0; P.rot = Math.sin(T * 14) * 0.25;
        if (P.hop <= 0) P.hopV = 140;
        if (P.actionT <= 0) { P.action = null; P.rot = 0; P.mood = 'dizzy'; P.moodT = 1.2; }
      } else if (P.action === 'hiccup') {
        const k = Math.floor((2.0 - P.actionT) / 0.6);
        if (k > P.hicN && k <= 3) {
          P.hicN = k; P.hopV = 260; DG.audio.play('hiccup'); P.mood = 'surprised'; P.moodT = 0.4;
          parts.push({ kind: 'text', text: 'hic!', x: P.x + 50, y: P.y - size(), vy: -40, size: 18, life: 1, max: 1, color: '#8a6a50', bold: true });
          for (let i = 0; i < 4; i++) parts.push({ kind: 'steam', x: P.x + rand(-15, 15), y: P.y - size() * 1.1, vx: rand(-20, 20), vy: -60, size: rand(6, 11), life: 1, max: 1 });
        }
        if (P.actionT <= 0) P.action = null;
      } else if (P.action === 'doze') {
        P.zzzT -= dt;
        if (P.zzzT <= 0) { P.zzzT = 1.1; parts.push({ kind: 'text', text: 'z', x: P.x + 30, y: P.y - size(), vx: 15, vy: -30, size: 16, life: 1.6, max: 1.6, color: '#8a7ab8', bold: true }); }
        if (P.actionT <= 0) { P.action = null; busy = false; say('*snort* Huh?', 1.4); DG.addNeeds({ energy: 4 }); }
      }
    }
    // idle moments
    if (!P.action && !P.walking && !busy && !play && !p.asleep && !DG.ui.anyModal()) {
      P.momentT -= dt;
      if (P.momentT <= 0) doMoment();
    }
    if (P.moodT > 0) { P.moodT -= dt; if (P.moodT <= 0) P.mood = null; }
    if (P.speechT > 0) P.speechT -= dt;
    P.blinkT -= dt;
    if (P.blinkT <= 0) { P.blinkOn = 0.13; P.blinkT = rand(2, 5); }
    if (P.blinkOn > 0) P.blinkOn -= dt;
    if (partyT > 0) updateParty(dt);
    updatePlay(dt);
    updateOthers(dt);
    DG.draw.updateParticles(parts, dt);
  }

  function draw() {
    const p = DG.pet(); if (!p) return;
    if (!CAM.measured || (R.layout === 'tall' && DG.atticReady())) { CAM.measured = false; layoutRoom(); } // the attic art finished loading: switch to it
    if (CAM.on) {
      const dpr = window.dgDpr(), bw = Math.round(CAM.cssW * dpr), bh = Math.round(CAM.cssH * dpr);
      canvas.style.height = CAM.cssH + 'px';
      if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
      // follow the dumpling unless you've just swiped around
      if (T - CAM.userT > 4) CAM.x += (clampCam(P.x - CAM.vw / 2) - CAM.x) * 0.06;
      const sc = dpr * CAM.s;
      ctx.setTransform(sc, 0, 0, sc, -CAM.x * sc, CAM.E * sc);
    } else {
      const k = DG.ui.fitCanvas(canvas, R.W, R.H + CAM.F);
      ctx.setTransform(k, 0, 0, k, 0, 0);
    }
    // phones shrink the art a lot: high-quality scaling keeps rounded edges (the bowl) smooth. Upright iPads now draw
    // at about the art's own size, so the cheaper default is fine there and keeps the frame rate up.
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = window.DG_TABLET ? 'low' : 'high';
    const st = DG.state;
    const si = DG.stageIndex(), s = size();
    // your dumpling and the ball are depth-sorted with the furniture, so they can go behind the bath, bed and so on
    const sprites = [];
    if (!DG.fx.has('jam')) HJAM.list.length = 0; // a bath (or time) cleans the floor too
    else if (HJAM.list.length) sprites.push({ y: -1, draw: () => { HJAM.list = HJAM.list.filter((j) => T - j.t < 12); ctx.fillStyle = '#c8233f';
      for (const j of HJAM.list) { ctx.globalAlpha = Math.min(0.7, (12 - (T - j.t)) / 4); ctx.beginPath(); ctx.ellipse(j.x, j.y, 4.5, 2.2, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; } });
    if (!p.asleep && !P.inTub) sprites.push({ y: P.y, draw: () => drawPet(p, si, s) });
    others().forEach((d) => { const o = oState(d); sprites.push({ y: o.y, draw: () => drawOther(d) }); });
    if (play && play.toy === 'ball') { const b = play.ball; sprites.push({ y: b.state === 'held' ? P.y + 1 : b.state === 'bounce' ? b.gy : b.state === 'fly' ? b.sy + (b.ey - b.sy) * Math.min(1, b.t) + 20 : b.y, draw: drawBall }); }
    if (play && play.toy === 'soccer') sprites.push({ y: 9999, draw: drawSoccer }); // it zooms along the very front, so the furniture never hides it
    DG.draw.room(ctx, { t: T, doorOpen, decor: st.equipped.decor, bowlFood, toys: st.inventory.toys, labels: false, home: st.home, top: CAM.E, bottom: CAM.F, sprites });
    if (p.asleep) {
      const b = R.spots.bed;
      DG.draw.dumpling(ctx, { type: p.type, look: p.look, x: DG.bedPoint(860, 0).x, y: DG.bedPoint(0, 440).y, size: Math.min(s, 150 * DG.bedScale()), t: T, mood: 'sleeping', stage: si, accessory: p.accessory, trait: DG.traitShown(p),
        squash: Math.sin(T * 1.6) * 0.03, shadow: false });
      DG.draw.bedBlanket(ctx, true);
    } else if (P.inTub && R.attic) { // sitting in the bubbles: the bubbles, duck and towel are drawn back over the pet
      const tb = R.tub, ps = Math.min(s, tb.w * 0.52);
      DG.draw.dumpling(ctx, { type: p.type, look: p.look, x: tb.x + tb.w * 0.64, y: tb.y + tb.h * 0.27 - P.hop * 0.3, size: ps, t: T, mood: 'joy', stage: si, accessory: null, trait: DG.traitShown(p), shadow: false, squash: Math.sin(T * 3) * 0.03 });
      DG.atticBathOver(ctx, T);
    } else if (P.inTub) {
      const tb = R.tub;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, R.W, tb.y + 34); ctx.clip();
      DG.draw.dumpling(ctx, { type: p.type, look: p.look, x: tb.x + tb.w / 2, y: tb.y + 30 + s * 0.45 - P.hop * 0.3, size: s, t: T, mood: 'joy', stage: si, accessory: null, trait: DG.traitShown(p), shadow: false, squash: Math.sin(T * 3) * 0.03 });
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(tb.x + 30 + i * 26, tb.y + 30 + Math.sin(T * 3 + i) * 3, 10 + (i % 3) * 2, 0, TAU); ctx.fill(); }
    } else {
      const n = p.needs;
      if (n.cleanliness < 30 && Math.random() < 0.05) parts.push({ kind: 'dot', color: 'rgba(130,110,80,0.6)', x: P.x + rand(-40, 40), y: P.y - s * 0.9, vx: rand(-20, 20), vy: -20, size: 2, life: 1, max: 1 });
    }
    drawPlay();
    drawPartyDecor();
    parts.forEach((pp) => DG.draw.particle(ctx, pp));
    if (partyT > 0) drawPartyBig();
    if (CAM.on && CAM.vw > R.W + 1) { // zoomed out past the room's sides (iPad): plain black strips either side
      const dpr = window.dgDpr(), gw = Math.ceil(-CAM.x * dpr * CAM.s);
      if (gw > 0) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, gw, canvas.height); ctx.fillRect(canvas.width - gw, 0, gw, canvas.height); ctx.restore(); }
    }
    if (P.speechT > 0 && P.speech) {
      bubble(P.speech, P.speechT, p.asleep ? DG.bedPoint(860, 0).x - 40 : P.x, (p.asleep ? DG.bedPoint(0, 440).y - 110 : P.y - s * 1.3 - P.hop) - 10);
    }
    others().forEach((d) => { const o = oState(d); if (o.sayT > 0) bubble(o.say, o.sayT, o.x, o.y - otherSize(d) * 1.1 - o.hop - 10); });
  }
  function bubble(text, t, bx, by) {
    ctx.font = '600 17px Fredoka, sans-serif';
    const w = ctx.measureText(text).width + 24;
    const x0 = Math.max(10, Math.min(R.W - w - 10, bx - w / 2));
    ctx.globalAlpha = Math.min(1, t * 3);
    ctx.fillStyle = '#fff'; DG.roundRect(ctx, x0, by - 30, w, 34, 16); ctx.fill();
    ctx.strokeStyle = '#e9cdb6'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 8, by + 3); ctx.lineTo(bx, by + 14); ctx.lineTo(bx + 8, by + 3); ctx.fill();
    ctx.fillStyle = '#5a4636'; ctx.textAlign = 'center'; ctx.fillText(text, x0 + w / 2, by - 7);
    ctx.globalAlpha = 1;
  }
  function drawPet(p, si, s) {
    const n = p.needs;
    const mood = P.mood || (P.action === 'eat' ? 'munch' : P.action === 'doze' ? 'sleeping' : DG.mood());
    const breathe = Math.sin(T * (si === 0 ? 5 : 2.5)) * (si === 0 ? 0.035 : 0.02);
    const wobble = si === 0 ? Math.sin(T * 3.3) * 0.05 : 0;
    DG.draw.dumpling(ctx, {
      type: p.type, look: p.look, x: P.x, y: P.y, size: s, t: T, mood, stage: si, flip: P.flip, hop: P.hop,
      coffee: DG.hasCoffee() && !p.asleep, squash: P.squash + breathe, rot: P.rot + wobble, accessory: partyT > 0 ? 'party' : p.accessory, trait: DG.traitShown(p),
      blink: P.blinkOn > 0, gaze: P.flip ? -1 : 1,
      dirt: n.cleanliness < 45 ? dirtSpots(n.cleanliness) : null,
      drum: play && play.toy === 'drum' && !P.walking ? { hit: play.drum.hit, side: play.drum.side } : null,
    });
    if (n.cleanliness < 35) drawStink(P.x, P.y - P.hop, s, n.cleanliness);
    if (DG.neglected() && !play) drawRainCloud(P.x, P.y - P.hop - s * 1.25, s);
  }
  /** Every need under 20: a little grey cloud drizzles over your dumpling until you look after it. */
  function drawRainCloud(x, y, s) {
    const w = Math.max(46, s * 0.7), bob = Math.sin(T * 1.4) * 3;
    ctx.save(); ctx.translate(x, y + bob);
    ctx.strokeStyle = 'rgba(120,160,210,0.85)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const ph = (T * 1.6 + i * 0.37) % 1, dx = (i - 2) * w * 0.17, dy = w * 0.18 + ph * w * 0.55;
      ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx - 2, dy + 7); ctx.stroke(); }
    ctx.globalAlpha = 1;
    const puff = (px, py, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); };
    [['#8d96a3', 0], ['#a9b1bc', -2]].forEach(([c, o]) => { puff(-w * 0.28, o + 2, w * 0.2, c); puff(0, o - w * 0.08, w * 0.26, c); puff(w * 0.28, o + 2, w * 0.2, c); ctx.fillRect(-w * 0.28, o, w * 0.56, w * 0.2); });
    ctx.restore();
  }
  /** Little flies buzzing around a dirty dumpling (no stink lines). Painted sprite: 3 wing frames in one strip. */
  const FLY = (() => { if (typeof Image === 'undefined') return null; const im = new Image(); im.decoding = 'async';
    im.src = (window.DG_ASSETS && window.DG_ASSETS['img/fly.webp']) || 'img/fly.webp?v=1'; return im; })();
  const FLY_SEQ = [0, 1, 2, 1]; // wings up, level, down, level
  // each fly wanders on its own: it picks a new spot near the dumpling every so often, darts there with a little
  // jitter and overshoot, sometimes hovers, and changes speed — so no two flies move alike
  const flyState = [];
  let flyLastT = 0;
  function drawStink(x, y, s, clean) {
    if (!FLY || !FLY.complete || !FLY.naturalWidth) return;
    const fw = FLY.naturalWidth / 3, fh = FLY.naturalHeight, W = 26, H = W * fh / fw;
    const n = clean < 15 ? 3 : 2, dt = Math.min(0.05, Math.max(0, T - flyLastT)); flyLastT = T;
    const cx = x, cy = y - s * 0.6, rx = s * 0.75, ry = s * 0.45; // the cloud of air around the dumpling they buzz in
    const pickTarget = (f) => { f.tx = rand(-1, 1); f.ty = rand(-1, 0.7); f.next = rand(0.35, 1.6); f.speed = rand(2.5, 6); f.hover = Math.random() < 0.25 ? rand(0.3, 0.9) : 0; };
    while (flyState.length < n) { const f = { px: rand(-1, 1), py: rand(-1, 0.5), vx: 0, vy: 0, dir: 1, ph: Math.random() * 9, flap: rand(22, 30) }; pickTarget(f); flyState.push(f); }
    ctx.save();
    for (let i = 0; i < n; i++) {
      const f = flyState[i];
      f.next -= dt; if (f.next <= 0) pickTarget(f);
      if (f.hover > 0) { f.hover -= dt; f.vx *= 0.85; f.vy *= 0.85; } // hang in the air for a moment
      else { // steer toward the target (springy, so they overshoot a little), plus random jitter
        f.vx += ((f.tx - f.px) * f.speed * 3 - f.vx * 2.2) * dt + rand(-1, 1) * 6 * dt;
        f.vy += ((f.ty - f.py) * f.speed * 3 - f.vy * 2.2) * dt + rand(-1, 1) * 6 * dt;
      }
      f.px += f.vx * dt; f.py += f.vy * dt;
      f.px = Math.max(-1.3, Math.min(1.3, f.px)); f.py = Math.max(-1.3, Math.min(1, f.py));
      if (Math.abs(f.vx) > 0.15) f.dir = f.vx > 0 ? 1 : -1;
      f.ph += dt;
      const fx = cx + f.px * rx + Math.sin(f.ph * 13) * 1.2, fy = cy + f.py * ry + Math.cos(f.ph * 17) * 1.2; // tiny buzz wobble
      const fr = FLY_SEQ[Math.floor(f.ph * f.flap) % 4];
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(Math.max(-0.35, Math.min(0.35, f.vy * 0.12))); ctx.scale(f.dir, 1);
      ctx.drawImage(FLY, fr * fw, 0, fw, fh, -W / 2, -H / 2, W, H);
      ctx.restore();
      if (f.hover > 0.2 && Math.sin(f.ph * 5) > 0.6) { ctx.fillStyle = 'rgba(70,70,80,0.55)'; ctx.font = '600 9px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('bzz', fx, fy - H * 0.6); }
    }
    ctx.restore();
  }



  const dirtCache = {};
  function dirtSpots(clean) {
    const n = Math.round((45 - clean) / 7) + 1;
    if (!dirtCache[n]) { dirtCache[n] = []; for (let i = 0; i < n; i++) dirtCache[n].push({ x: Math.sin(i * 7.3) * 0.6, y: -0.35 - ((i * 0.37) % 0.6), r: 0.1, a: 0.8 }); }
    return dirtCache[n];
  }

  const coverEls = document.getElementsByClassName('yd-wrap');
  function frame(now) {
    if (coverEls.length > 0 && now - last < 100) { raf = requestAnimationFrame(frame); return; } // hidden under the park, town or yard: ~10 quiet ticks a second
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    doorOpen += (doorTarget - doorOpen) * Math.min(1, dt * 7);
    // while a full-screen scene (the park, the town, the yard) covers home, keep the home ticking but do not draw it
    const covered = coverEls.length > 0;
    try { update(dt); if (!covered) draw(); } catch (e) { console.error(e); }
    hudAcc += dt;
    if (hudAcc > 0.5 && !covered) { hudAcc = 0; renderHud(); }
    raf = requestAnimationFrame(frame);
  }

  DG.Home = {
    feedProduce,
    _test: { walkTo: (x, y) => walkTo({ x, y }), route, footprints, P, HJAM, R, CAM, play: () => play, playClick },
    enter() {
      DG.audio.homeTrack();
      if (!root || !root.children.length) build();
      P.x = R.spots.home.x; P.y = R.spots.home.y; P.walking = false; P.action = null; busy = false; bowlFood = null; P.rot = 0; P.inTub = false;
      renderHud();
      last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
      DG.Menus.checkMilestones();
    },
    exit() { cancelAnimationFrame(raf); endPlay(); busy = false; P.action = null; },
    feed, startPlay, openBath, renderHud, say, bedtime,
    /** The other dumplings were sent to their rooms for the night: the main one comes back in. */
    nightSwap(prev) { endPlay(); busy = false; const at = OTH.get(DG.pet().adoptedAt); OTH.delete(DG.pet().adoptedAt); arrive(at); DG.ui.toast(`🌙 Bedtime! Everyone else has gone to their rooms. ${pname()} is the only one still up.`, 'night'); },
    celebrate(text) { P.hopV = 450; P.mood = 'joy'; P.moodT = 2.5; say(text, 3); DG.draw.confetti(parts, P.x, P.y - 120, 40); hearts(6); DG.audio.play('fanfare'); },
    isBusy: () => busy || !!play,
    _probe: (cx, cy) => toRoom({ clientX: cx, clientY: cy }), // test hook: screen point -> room point
  };
  DG.ui.register('home', DG.Home);
})(window.DG);
