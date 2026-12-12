/* My Pet Dumpling — training grounds: five 40-second exercise minigames.
   The play area fills the screen (tall on phones, wide on computers) and every game is played with
   swipes / taps on the play area or the keyboard. No on-screen buttons. */
(function (DG) {
  let W = 800, H = 450, PT = false; // logical play-area size; PT = tall phone (portrait) layout
  const TAU = Math.PI * 2;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sfx = (n) => DG.audio.play(n);
  const DIFFS = [
    { name: 'Easy', cost: 5, stage: 0 },
    { name: 'Medium', cost: 6, stage: 2 },
    { name: 'Hard', cost: 8, stage: 3, tag: 'Advanced' },
  ];

  let root, canvas, ctx, raf = 0, last = 0, T = 0;
  let g = null, def = null, gameId = null, diff = 0, phase = 'menu', countT = 0, timeLeft = 0, held = {}, parts = [], hudAcc = 0;

  function pop(text, color, x, y) {
    parts.push({ kind: 'text', text, x: x == null ? W / 2 : x, y: y == null ? H * 0.25 : y, vy: -45, size: window.DG_TABLET ? 19 : 28, life: 1.1, max: 1.1, color: color || '#e8a33a', bold: true });
  }
  function petOpts(extra) {
    const p = DG.pet();
    return Object.assign({ type: p.type, look: p.look, stage: DG.stageIndex(), accessory: p.accessory, trait: DG.traitShown(p), t: T }, extra);
  }
  function sky(top, bottom, h) {
    const gr = ctx.createLinearGradient(0, 0, 0, h || H);
    gr.addColorStop(0, top); gr.addColorStop(1, bottom);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, h || H);
  }
  function cloud(x, y, s) {
    ctx.beginPath(); ctx.arc(x, y, 16 * s, 0, TAU); ctx.arc(x + 18 * s, y - 8 * s, 19 * s, 0, TAU); ctx.arc(x + 38 * s, y, 15 * s, 0, TAU); ctx.fill();
  }
  function hills(y, c1, c2) {
    ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(0, y);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y - 34 - Math.sin(x / 90) * 22);
    ctx.lineTo(W, y + 4); ctx.lineTo(0, y + 4); ctx.fill();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(0, y);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y - 14 - Math.sin(x / 60 + 2) * 12);
    ctx.lineTo(W, y + 4); ctx.lineTo(0, y + 4); ctx.fill();
  }
  function bush(x, y, s, c) {
    ctx.fillStyle = c || '#7cc56f';
    ctx.beginPath(); ctx.arc(x - 18 * s, y, 16 * s, Math.PI, TAU); ctx.arc(x, y - 6 * s, 20 * s, Math.PI, TAU); ctx.arc(x + 19 * s, y, 15 * s, Math.PI, TAU); ctx.fill();
  }

  /* ======================= GAMES ======================= */
  /* ---------- Steamer Balance on phones: your kitchen picture, with steam, the waterfall, and the plank drawn on top ---------- */
  const SB = {};
  if (typeof Image !== 'undefined') { SB.bg = new Image(); SB.bg.src = (window.DG_ASSETS && window.DG_ASSETS['img/sb_bg.webp']) || 'img/sb_bg.webp?v=5'; }
  const sbReady = () => SB.bg && SB.bg.complete && SB.bg.naturalWidth;
  /** Picture pixels (857 x 1750) to play-area units: fills the width, centred up and down. */
  function sbMap() {
    const s = Math.max(W / 857, H / 1750), ox = (W - 857 * s) / 2, oy = (H - 1750 * s) / 2;
    return { s, ox, oy, x: (ax) => ox + ax * s, y: (ay) => oy + ay * s };
  }
  function sbPuff() {
    if (SB.puff) return SB.puff;
    const c = document.createElement('canvas'); c.width = c.height = 64; const p = c.getContext('2d');
    const gr = p.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.4, 'rgba(255,250,245,0.45)'); gr.addColorStop(1, 'rgba(255,250,245,0)');
    p.fillStyle = gr; p.fillRect(0, 0, 64, 64); return (SB.puff = c);
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  /** Steam rising off the two side steamers and the waterfall in the round window (from your animation), in picture pixels. */
  function sbAmbient(fx, dt, t) {
    const puff = sbPuff();
    if (!fx.init) {
      fx.init = true; fx.steam = []; fx.mist = [];
      fx.src = [{ x: 72, y: 772, spread: 50, rate: 0.9, acc: 0 }, { x: 812, y: 788, spread: 40, rate: 0.8, acc: 0 }];
      fx.streaks = Array.from({ length: 46 }, () => ({ u: Math.random(), y: rnd(424, 564), len: rnd(14, 38), speed: rnd(70, 120), w: rnd(0.8, 2.2), a: rnd(0.25, 0.6) }));
      for (let i = 0; i < 120; i++) sbAmbient(fx, 1 / 30, t - (120 - i) / 30); // warm up so steam is already rising
    }
    // waterfall (the window lattice stays in front of it)
    const LE = [[465, 507], [467, 502], [472, 498.5], [479, 496], [492, 493], [514, 489.5], [534, 487], [564, 484]];
    const RE = [[464, 544], [468, 545], [489, 539], [514, 535], [539, 535], [564, 537]];
    const xAt = (y, left) => { const e = left ? LE : RE; if (y <= e[0][0]) return e[0][1];
      for (let i = 1; i < e.length; i++) if (y <= e[i][0]) { const k = (y - e[i - 1][0]) / (e[i][0] - e[i - 1][0]); return e[i - 1][1] + (e[i][1] - e[i - 1][1]) * k; }
      return e[e.length - 1][1]; };
    ctx.save(); ctx.beginPath(); ctx.moveTo(LE[0][1], LE[0][0]); RE.forEach(([y, x]) => ctx.lineTo(x, y)); for (let i = LE.length - 1; i >= 0; i--) ctx.lineTo(LE[i][1], LE[i][0]); ctx.closePath(); ctx.clip();
    const off = (((t * 0.6) % 1) + 1) % 1, sh = ctx.createLinearGradient(0, 464, 0, 564); // (t can be negative while warming up)
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(Math.max(0, off - 0.15), 'rgba(255,255,255,0)'); sh.addColorStop(off, 'rgba(235,248,255,0.18)');
    sh.addColorStop(Math.min(1, off + 0.15), 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh; ctx.fillRect(470, 464, 90, 100); ctx.lineCap = 'round';
    for (const st of fx.streaks) {
      st.y += st.speed * dt;
      if (st.y - st.len > 564) { st.y = 464 - rnd(0, 30); st.u = Math.random(); st.len = rnd(14, 38); }
      const yc = Math.min(Math.max(st.y, 464), 564), x = xAt(yc, true) + (xAt(yc, false) - xAt(yc, true)) * st.u;
      const gr = ctx.createLinearGradient(0, st.y - st.len, 0, st.y); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,255,255,${st.a})`);
      ctx.strokeStyle = gr; ctx.lineWidth = st.w; ctx.beginPath(); ctx.moveTo(x, st.y - st.len); ctx.lineTo(x - 0.6, st.y); ctx.stroke();
    }
    ctx.restore();
    // a little splash mist at the foot of the fall, kept behind the lattice
    for (let n = 0; n < 2; n++) if (Math.random() < dt * 30) fx.mist.push({ x: rnd(488, 534), y: rnd(556, 566), vx: rnd(-6, 6), vy: rnd(-9, -3), size: rnd(5, 10), grow: rnd(4, 8), life: 0, max: rnd(1.2, 2.2) });
    ctx.save(); ctx.beginPath(); ctx.ellipse(510, 562, 34, 15, 0, 0, TAU); ctx.rect(440, 569, 0, 0);
    [[541, 538, 14, 80], [500, 569, 44, 14], [500, 569, 14, 50], [440, 594, 106, 14]].forEach(([x, y, w, h]) => { ctx.moveTo(x, y); ctx.rect(x, y, w, h); });
    ctx.clip('evenodd'); ctx.globalCompositeOperation = 'screen';
    for (let i = fx.mist.length - 1; i >= 0; i--) {
      const m = fx.mist[i]; m.life += dt; if (m.life > m.max) { fx.mist.splice(i, 1); continue; }
      const k = m.life / m.max, sz = m.size + m.grow * m.life; m.x += m.vx * dt; m.y += m.vy * dt;
      ctx.globalAlpha = Math.sin(Math.PI * k) * 0.35; ctx.drawImage(puff, m.x - sz / 2, m.y - sz / 2, sz, sz);
    }
    ctx.restore();
    // steam
    for (const sc of fx.src) { sc.acc += dt * sc.rate * 6; while (sc.acc > 1) { sc.acc--;
      fx.steam.push({ x: sc.x + rnd(-sc.spread, sc.spread), y: sc.y + rnd(-6, 6), vy: rnd(24, 40), drift: rnd(-6, 6), ph: rnd(0, TAU), wob: rnd(8, 18), size: rnd(22, 34), grow: rnd(18, 30), life: 0, max: rnd(3.5, 5.5) }); } }
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = fx.steam.length - 1; i >= 0; i--) {
      const p = fx.steam[i]; p.life += dt; if (p.life > p.max) { fx.steam.splice(i, 1); continue; }
      const k = p.life / p.max; p.y -= p.vy * dt;
      const x = p.x + p.drift * p.life + Math.sin(t * 1.4 + p.ph + k * 3) * p.wob * k, sz = p.size + p.grow * p.life;
      ctx.globalAlpha = Math.min(1, k * 5) * Math.pow(1 - k, 1.6) * 0.5; ctx.drawImage(puff, x - sz / 2, p.y - sz / 2, sz, sz * 1.15);
    }
    ctx.restore();
  }
  /** A plump five-point star, like the one in the picture. */
  function sbStar(x, y, r, gold) {
    ctx.save(); ctx.translate(x, y); ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.5 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.lineJoin = 'round';
    const gr = ctx.createLinearGradient(0, -r, 0, r); gr.addColorStop(0, gold ? '#ffe45c' : '#fff07a'); gr.addColorStop(1, gold ? '#f5a20f' : '#f7c22a');
    ctx.fillStyle = gr; ctx.strokeStyle = gold ? '#d98a00' : '#e0a516'; ctx.lineWidth = r * 0.12; ctx.stroke(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(-r * 0.2, -r * 0.3, r * 0.18, r * 0.1, -0.6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  /** The steam gust's arrow: soft, drifting strands of steam that gather into an arrowhead (drawn pointing right). */
  function wispArrow(k) {
    ctx.save(); ctx.scale(k, k); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const strand = (y0, w, a, ph, x0) => { // one strand: faint and thin at the tail, bright at the head
      const gr = ctx.createLinearGradient(x0, 0, 66, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, `rgba(255,255,255,${a * 0.7})`); gr.addColorStop(1, `rgba(255,255,255,${a})`);
      ctx.strokeStyle = gr; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(x0 + 40, y0 - 9 + Math.sin(T * 4 + ph) * 5, 20, y0 * 0.3 + 7 + Math.sin(T * 5 + ph) * 4, 66, 0); ctx.stroke();
    };
    strand(0, 9, 0.95, 0, -60); strand(-10, 4, 0.6, 1.7, -44); strand(9, 4, 0.55, 3.1, -50); strand(-3, 2.5, 0.45, 4.4, -70);
    const head = (o, w, a) => { // the arrowhead, in a few soft overlapping strokes
      ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = w; ctx.beginPath();
      ctx.moveTo(40 + o, -27 + Math.sin(T * 6) * 2); ctx.quadraticCurveTo(58 + o, -10, 70 + o, 0); ctx.quadraticCurveTo(58 + o, 10, 40 + o, 27 - Math.sin(T * 6) * 2); ctx.stroke();
    };
    head(0, 9, 0.95); head(-7, 4, 0.45); head(5, 3, 0.35);
    ctx.restore();
  }
  /** A little butterfly, for the bubbles in Steamer Balance. */
  function sbFly(x, y, r, gold) {
    const fl = 0.6 + 0.4 * Math.abs(Math.sin(T * 9 + x));
    ctx.save(); ctx.translate(x, y); ctx.lineWidth = r * 0.08;
    [-1, 1].forEach((sd) => { ctx.save(); ctx.scale(sd * fl, 1);
      ctx.fillStyle = gold ? '#ffb21a' : '#ffd84a'; ctx.strokeStyle = gold ? '#b86a00' : '#b8860b';
      ctx.beginPath(); ctx.ellipse(r * 0.45, -r * 0.3, r * 0.5, r * 0.4, -0.5, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = gold ? '#ffd35c' : '#ffe98a'; ctx.beginPath(); ctx.ellipse(r * 0.38, r * 0.35, r * 0.3, r * 0.3, 0.5, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); });
    ctx.fillStyle = '#4a2a3a'; DG.roundRect(ctx, -r * 0.09, -r * 0.5, r * 0.18, r, r * 0.09); ctx.fill();
    ctx.restore();
  }
  /** The Rolling Pea in Steamer Balance (Pea Dodge's rolling sprite), drawn in the lid's tipped frame: x along the
      lid, y its top surface, D its size. Before it rolls on, a flashing warning at the side it comes from. */
  function sbPea(g, L, y, D) { (g.pl || []).forEach((q) => sbPea1(q, L, y, D)); }
  function sbPea1(q, L, y, D) {
    if (q.t < q.warn) {
      const a = 0.5 + 0.5 * Math.abs(Math.sin(T * 10)), x = -q.dir * (L * 1.12);
      ctx.save(); ctx.globalAlpha = a; ctx.font = `800 ${Math.round(D * 0.42)}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = D * 0.12; ctx.strokeStyle = '#fff';
      const w = q.two ? '🟢 Peas!' : '🟢 Rolling pea!'; ctx.strokeText(w, x * 0.55, y - D * 2.6); ctx.fillStyle = '#3f8a2a'; ctx.fillText(w, x * 0.55, y - D * 2.6); ctx.restore();
      return;
    }
    const im = PD.pea_roll, cx = q.x * L, cy = y - D * 0.42, rot = (q.x * L) / (D / 2);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    if (im && im.complete && im.naturalWidth) { const h = D * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, -D / 2, -h / 2, D, h); }
    else { ctx.fillStyle = '#6cc04a'; ctx.beginPath(); ctx.arc(0, 0, D * 0.45, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  /** One frame of Steamer Balance in the kitchen. */
  function drawKitchen(g, G0) {
    const { px, py, L, art: m } = G0, R = L * 1.077, s = m.s;
    const now = performance.now() / 1000, dt = Math.min(0.05, g.fxLast ? now - g.fxLast : 0); g.fxLast = now;
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(SB.bg, m.ox, m.oy, 857 * s, 1750 * s);
    ctx.save(); ctx.translate(m.ox, m.oy); ctx.scale(s, s); sbAmbient(g.fx || (g.fx = {}), dt, now); ctx.restore();
    // the plank on top of the steamer stack, tipping with the wobble
    const top = -30 * s, face = 38 * s, edge = 15 * s;
    ctx.save(); ctx.translate(px, py); ctx.rotate(g.ang);
    ctx.fillStyle = 'rgba(60,30,10,0.25)'; DG.roundRect(ctx, -R + 4, top + 8 * s, R * 2, face + edge, 6 * s); ctx.fill(); // soft shadow
    let gr = ctx.createLinearGradient(0, top, 0, top + face); gr.addColorStop(0, '#f6d88e'); gr.addColorStop(1, '#e3b562');
    ctx.fillStyle = gr; DG.roundRect(ctx, -R, top, R * 2, face, 5 * s); ctx.fill();
    gr = ctx.createLinearGradient(0, top + face, 0, top + face + edge); gr.addColorStop(0, '#c98d3c'); gr.addColorStop(1, '#a86f2b');
    ctx.fillStyle = gr; DG.roundRect(ctx, -R, top + face - 2 * s, R * 2, edge + 2 * s, 4 * s); ctx.fill();
    ctx.strokeStyle = 'rgba(120,70,20,0.55)'; ctx.lineWidth = Math.max(1, 2 * s); DG.roundRect(ctx, -R, top, R * 2, face + edge, 5 * s); ctx.stroke();
    ctx.strokeStyle = 'rgba(160,105,40,0.22)'; ctx.lineWidth = Math.max(1, 1.4 * s); // wood grain
    for (let i = 0; i < 3; i++) { const yy = top + face * (0.3 + i * 0.22); ctx.beginPath(); ctx.moveTo(-R + 12 * s, yy); ctx.bezierCurveTo(-R * 0.3, yy - 3 * s, R * 0.3, yy + 3 * s, R - 12 * s, yy); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-R + 6 * s, top + 3 * s, R * 2 - 12 * s, 3 * s);
    ctx.fillStyle = 'rgba(126,200,60,0.85)'; ctx.fillRect(-g.zone * L, top + 1.5 * s, g.zone * 2 * L, face - 3 * s); // the safe middle
    ctx.fillStyle = 'rgba(90,160,40,0.9)'; ctx.fillRect(-g.zone * L, top + face - 3 * s, g.zone * 2 * L, edge);
    ctx.fillStyle = '#d8231f'; ctx.beginPath(); ctx.arc(0, top + face * 0.55, 11 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(-3.5 * s, top + face * 0.55 - 3.5 * s, 3.5 * s, 0, TAU); ctx.fill();
    g.stars.forEach((st) => { // stars in little glass bubbles, floating above the plank
      const sy = top - (st.high ? 200 : 62) * s + Math.sin(T * 3 + st.bob) * 6 * s, sx = st.x * L, r = (st.gold ? 34 : 30) * s;
      ctx.globalAlpha = Math.min(1, st.life * 1.5) * (st.life < 0.8 ? 0.5 + 0.5 * Math.abs(Math.sin(T * 12)) : 1);
      const bg2 = ctx.createRadialGradient(sx, sy, r * 0.2, sx, sy, r); bg2.addColorStop(0, st.gold ? 'rgba(255,230,140,0.55)' : 'rgba(255,245,210,0.35)'); bg2.addColorStop(1, 'rgba(255,255,255,0.12)');
      ctx.fillStyle = bg2; ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5 * s; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(sx, sy, r * 0.72, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
      sbFly(sx, sy, r * 0.6, st.gold);
      ctx.globalAlpha = 1;
    });
    sbPea(g, L, top + 2 * s, 58 * s);
    if (g.fallT <= 0) DG.draw.dumpling(ctx, petOpts({ x: g.x * L, y: top + 6 * s, hop: (g.airH || 0) * 240 * s, size: 150 * s, mood: Math.abs(g.x) > 0.75 ? 'surprised' : 'happy', rot: -g.ang * 0.5 + g.vx * 0.15, shadow: false }));
    ctx.restore();
    if (g.fallT > 0) { const k = 1.2 - g.fallT; DG.draw.dumpling(ctx, petOpts({ x: px + g.fallDir * (R + k * 120), y: py - 16 + k * k * 400, size: 150 * s, mood: 'dizzy', rot: k * 6 * g.fallDir, shadow: false })); }
    if (g.gust) {
      const k = Math.min(1, g.gust.t / 0.9), dir = g.gust.dir, ax = px - dir * (L + 40), ay = py - 70;
      ctx.save(); ctx.globalAlpha = g.gust.hit ? Math.max(0, 1 - (g.gust.t - 0.9) * 2) : 0.5 + 0.5 * Math.abs(Math.sin(T * 10));
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(ax - dir * i * 16 + dir * k * 30, ay + Math.sin(T * 6 + i) * 6, 16 - i * 2, 0, TAU); ctx.fill(); }
      ctx.translate(px, py - 170); ctx.scale(dir, 1); // a white arrow showing which way the steam will push
      ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(120,180,255,0.7)'; ctx.shadowBlur = 14;
      wispArrow(1);
      ctx.shadowBlur = 0;
      ctx.restore();
      if (!g.gust.hit) { ctx.font = '800 20px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.strokeText('💨 Steam gust!', px, py - 210); ctx.fillStyle = '#3a78d0'; ctx.fillText('💨 Steam gust!', px, py - 210); }
    }
    // the knob on the painted "hold & slide" track shows how far your finger has slid
    const v = clamp(g.steer + g.tilt, -1, 1), kx = m.x(428 + v * 241), ky = m.y(1582), kr = 26 * s;
    const kg = ctx.createRadialGradient(kx - kr * 0.3, ky - kr * 0.35, kr * 0.1, kx, ky, kr); kg.addColorStop(0, '#c9a2ff'); kg.addColorStop(1, '#8a4ff0');
    ctx.fillStyle = 'rgba(60,30,90,0.25)'; ctx.beginPath(); ctx.arc(kx, ky + 3 * s, kr, 0, TAU); ctx.fill();
    ctx.fillStyle = kg; ctx.beginPath(); ctx.arc(kx, ky, kr, 0, TAU); ctx.fill();
    if (tiltOn()) { ctx.font = '600 13px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9c9'; ctx.fillText('(or tilt your phone)', W / 2, m.y(1625)); }
  }

  /* ---------- Chopstick Hurdles: the valley pictures and ground (loaded once, the first time the game opens) ---------- */
  const HURD = { assets: null, loading: false, failed: false };
  function hurdlesLoad() {
    if (HURD.assets || HURD.loading || typeof Image === 'undefined') return;
    HURD.loading = true; HURD.failed = false;
    HurdleScene.load().then((a) => { HURD.assets = a; }).catch((e) => { console.error(e); HURD.failed = true; }).finally(() => { HURD.loading = false; });
  }

  /* ---------- Tug o' Dumpling: your arena, the fence strip that stands in front of the crowd, and the momentum meter (loaded when the game opens) ---------- */
  const TUG = {};
  function tugLoad() {
    if (TUG.arena || typeof Image === 'undefined') return;
    [['arena', 'tug_arena.webp?v=4'], ['fence', 'tug_fence.webp?v=3'], ['clouds', 'tug_clouds.webp?v=1'], ['meter', 'tug_meter.webp'], ['needle', 'tug_needle.webp']].forEach(([k, f]) => {
      const im = new Image(); const [fn, q] = f.split('?'); im.src = (window.DG_ASSETS && window.DG_ASSETS[`img/${fn}`]) || `img/${fn}?${q || 'v=1'}`; TUG[k] = im;
    });
  }

  /* ---------- Jump Rope on phones: your cherry-blossom garden, with shimmering water, the waterfall, mist and falling petals ---------- */
  const JR = {};
  if (typeof Image !== 'undefined') { JR.bg = new Image(); JR.bg.src = (window.DG_ASSETS && window.DG_ASSETS['img/jr_bg.webp']) || 'img/jr_bg.webp?v=1'; }
  const jrReady = () => JR.bg && JR.bg.complete && JR.bg.naturalWidth;
  /** Picture pixels (843 x 1770, the top bar cut off) to play-area units: fills the area, centred. */
  function jrMap() {
    const s = Math.max(W / 843, H / 1770), ox = (W - 843 * s) / 2;
    // centred, but when the top would be cut off, slide the picture down (cropping the floor instead) so the painted
    // timing bar stays whole on screen; otherwise the drawn bar has to drop below it and you see two bars
    const oy = Math.max(H - 1770 * s, Math.min(0, Math.max((H - 1770 * s) / 2, 12 - 64 * s)));
    return { s, ox, oy, x: (ax) => ox + ax * s, y: (ay) => oy + ay * s };
  }
  // shapes from your animation, in the original picture's pixels (before the top bar was cut off)
  const JW = [[205, 1068], [235, 1056], [300, 1058], [360, 1056], [420, 1046], [455, 1030], [470, 1012], [490, 1003], [530, 1002], [560, 1008], [576, 1020], [590, 1030], [612, 1042],
    [618, 1074], [665, 1076], [705, 1080], [712, 1090], [690, 1098], [672, 1112], [668, 1140], [650, 1158], [560, 1166], [470, 1170], [400, 1172], [330, 1168], [260, 1160], [215, 1140], [200, 1100]];
  const JF = [
    { poly: [[684, 790], [700, 785], [722, 782], [717, 795], [713, 810], [709, 830], [705, 850], [701, 863], [670, 863], [669, 850], [671, 835], [673, 818], [677, 802]], n: 60 },
    { poly: [[654, 862], [672, 858], [690, 857], [700, 860], [694, 874], [684, 888], [674, 904], [669, 924], [664, 944], [652, 948], [642, 942], [643, 918], [646, 890]], n: 60 },
    { poly: [[476, 1005], [500, 1002], [530, 1003], [546, 1012], [548, 1030], [540, 1044], [512, 1048], [484, 1045], [474, 1030], [472, 1014]], n: 24, flow: true },
  ];
  const JMIST = [{ x: 656, y: 940, spread: 26, rate: 9, size: 16 }, { x: 684, y: 862, spread: 18, rate: 5, size: 10 }, { x: 510, y: 1032, spread: 20, rate: 1.5, size: 6 }];
  const PETC = [['#ffd6e4', '#f59bbb'], ['#ffe3ec', '#f7a8c4'], ['#ffcadb', '#ec86aa'], ['#fff0f5', '#f6b3cb']];
  const jbox = (p) => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }; };
  const jpath = (c, p) => { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath(); };
  function jrNewPetal(scatter) {
    const r = Math.random(), e = r < 0.75 ? [0, 480, 90, 420] : r < 0.9 ? [690, 843, 620, 700] : [0, 843, -30, -10], size = rnd(7, 14);
    return { x: scatter ? rnd(0, 843) : rnd(e[0], e[1]), y: scatter ? rnd(0, 1866 * 0.9) : rnd(e[2], e[3]), size, vy: rnd(28, 55) * (size / 8), vx: rnd(10, 30),
      swA: rnd(15, 40), swF: rnd(0.6, 1.4), ph: rnd(0, TAU), rot: rnd(0, TAU), spin: rnd(-2, 2), flip: rnd(0, TAU), flipS: rnd(1.5, 4), col: pick1(PETC), t: 0, fade: scatter ? 1 : 0 };
  }
  /** The garden's moving parts, drawn in original-picture pixels. */
  function jrAmbient(fx, dt, t) {
    const wb = jbox(JW);
    if (!fx.init) {
      fx.init = true; fx.mist = []; fx.macc = JMIST.map(() => 0); fx.petals = Array.from({ length: 16 }, () => jrNewPetal(true));
      const spark = (rp) => ({ x: rnd(wb.x0 + 10, wb.x1 - 10), y: rnd(wb.y0 + 10, wb.y1 - 8), len: rnd(4, 14), life: rp ? Math.random() : 0, speed: rnd(0.25, 0.6), drift: rnd(2, 6) });
      fx.spark = spark; fx.sparks = Array.from({ length: 38 }, () => spark(true));
      fx.falls = JF.map((f) => { const r = jbox(f.poly); return { f, r, list: Array.from({ length: f.n }, () => (f.flow ? jrRip(r, true) : jrStreak(r, true))) }; });
    }
    // water: the picture's own pond, redrawn in thin strips that sway sideways, plus glints
    ctx.save(); jpath(ctx, JW); ctx.clip();
    for (let y = wb.y0; y < wb.y1; y += 2) {
      const dep = (y - wb.y0) / (wb.y1 - wb.y0), amp = 0.8 + dep * 1.6, dx = Math.sin(y * 0.22 + t * 2.2) * amp + Math.sin(y * 0.07 - t * 1.3) * amp * 0.6;
      ctx.drawImage(JR.bg, wb.x0, y - 96, wb.x1 - wb.x0, 2, wb.x0 + dx, y, wb.x1 - wb.x0, 2);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { const by = wb.y0 + ((t * 6 + i * 40) % (wb.y1 - wb.y0)), gr = ctx.createLinearGradient(0, by - 6, 0, by + 6);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gr; ctx.fillRect(wb.x0, by - 6, wb.x1 - wb.x0, 12); }
    ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round';
    fx.sparks.forEach((sp2, i) => { sp2.life += dt * sp2.speed; if (sp2.life >= 1) { fx.sparks[i] = fx.spark(false); return; }
      const a = Math.sin(sp2.life * Math.PI), x = sp2.x + sp2.life * sp2.drift; ctx.strokeStyle = `rgba(255,255,245,${0.45 * a})`; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x - sp2.len / 2, sp2.y); ctx.lineTo(x + sp2.len / 2, sp2.y); ctx.stroke(); });
    ctx.restore();
    // the waterfall's two drops and the stream under the bridge
    fx.falls.forEach((F) => {
      const r = F.r; ctx.save(); jpath(ctx, F.f.poly); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      if (F.f.flow) F.list.forEach((q, i) => { q.y += q.speed * dt; q.x += q.drift * dt; if (q.y > r.y1 + 4) { F.list[i] = jrRip(r, false); return; }
        const k = (q.y - r.y0) / (r.y1 - r.y0), a = q.a * Math.sin(Math.max(0, Math.min(1, k)) * Math.PI) * (0.6 + 0.4 * Math.sin(t * 3 + q.ph)), wob = Math.sin(t * 2 + q.ph) * 1.2;
        ctx.strokeStyle = `rgba(250,253,255,${a})`; ctx.lineWidth = q.w; ctx.beginPath(); ctx.moveTo(q.x - q.len / 2 + wob, q.y); ctx.quadraticCurveTo(q.x + wob, q.y - 1.2, q.x + q.len / 2 + wob, q.y); ctx.stroke(); });
      else {
        for (let i = 0; i < 3; i++) { const span = r.y1 - r.y0 + 40, py = r.y0 - 20 + ((t * 45 + i * span / 3) % span), gr = ctx.createLinearGradient(0, py - 14, 0, py + 14);
          gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gr; ctx.fillRect(r.x0 - 10, py - 14, r.x1 - r.x0 + 20, 28); }
        F.list.forEach((q, i) => { q.y += q.speed * dt; if (q.y - q.len > r.y1 + 10) { F.list[i] = jrStreak(r, false); return; }
          const gr = ctx.createLinearGradient(0, q.y - q.len, 0, q.y); gr.addColorStop(0, 'rgba(225,242,255,0)'); gr.addColorStop(1, `rgba(245,252,255,${q.a})`);
          ctx.strokeStyle = gr; ctx.lineWidth = q.w; ctx.beginPath(); ctx.moveTo(q.x, q.y - q.len); ctx.quadraticCurveTo(q.x + q.bend, q.y - q.len / 2, q.x, q.y); ctx.stroke(); });
      }
      ctx.restore();
    });
    // mist where the water lands
    JMIST.forEach((m2, i) => { fx.macc[i] += dt * m2.rate; while (fx.macc[i] >= 1) { fx.macc[i]--;
      fx.mist.push({ x: m2.x + rnd(-m2.spread, m2.spread) * 0.6, y: m2.y + rnd(-4, 4), vx: rnd(-8, 8), vy: rnd(-14, -5), r: m2.size * rnd(0.6, 1.1), grow: m2.size * rnd(0.8, 1.5), life: 0, max: rnd(1.6, 2.8) }); } });
    for (let i = fx.mist.length - 1; i >= 0; i--) { const q = fx.mist[i]; q.life += dt; if (q.life > q.max) { fx.mist.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; const k = q.life / q.max, r = q.r + q.grow * k, gr = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
      gr.addColorStop(0, `rgba(255,255,255,${Math.sin(k * Math.PI) * 0.28})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.fill(); }
  }
  /** Cherry petals drifting down over everything (drawn last). */
  function jrPetals(fx, dt) {
    fx.petals.forEach((p2, i) => {
      p2.t += dt; p2.fade = Math.min(1, p2.fade + dt * 1.5); p2.y += p2.vy * dt; p2.x += (p2.vx + Math.cos(p2.t * p2.swF + p2.ph) * p2.swA) * dt; p2.rot += p2.spin * dt; p2.flip += p2.flipS * dt;
      if (p2.y > 1886 || p2.x > 873) { fx.petals[i] = jrNewPetal(false); return; }
      const z = p2.size; ctx.save(); ctx.translate(p2.x, p2.y); ctx.rotate(p2.rot); ctx.scale(1, Math.max(0.15, Math.abs(Math.cos(p2.flip)))); ctx.globalAlpha = p2.fade;
      const gr = ctx.createLinearGradient(0, -z, 0, z); gr.addColorStop(0, p2.col[0]); gr.addColorStop(1, p2.col[1]); ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(0, z); ctx.bezierCurveTo(-z * 0.95, z * 0.35, -z * 0.75, -z * 0.85, -z * 0.18, -z * 0.95); ctx.lineTo(0, -z * 0.7); ctx.lineTo(z * 0.18, -z * 0.95);
      ctx.bezierCurveTo(z * 0.75, -z * 0.85, z * 0.95, z * 0.35, 0, z); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(0, z * 0.8); ctx.lineTo(0, -z * 0.5); ctx.stroke(); ctx.restore();
    });
  }
  const jrStreak = (r, any) => ({ x: rnd(r.x0, r.x1), y: any ? rnd(r.y0 - 30, r.y1) : r.y0 - rnd(0, 40), len: rnd(14, 42), speed: rnd(80, 140), w: rnd(0.6, 1.8), a: rnd(0.12, 0.38), bend: rnd(-0.6, 0.6) });
  const jrRip = (r, any) => ({ x: rnd(r.x0 + 4, r.x1 - 4), y: any ? rnd(r.y0, r.y1) : r.y0 + rnd(0, 6), len: rnd(5, 14), speed: rnd(9, 18), drift: rnd(-4, 4), w: rnd(0.8, 1.4), a: rnd(0.18, 0.4), ph: rnd(0, TAU) });

  /* ---------- Pea Dodge on phones: your pond garden, with swimming koi, lily-pad ripples and your pea sprites ---------- */
  const PD = {};
  if (typeof Image !== 'undefined') ['bg', 'water_tr', 'water_bl', 'pea', 'pea_roll', 'pea_fall', 'pea_squish', 'pea_flat', 'pea_gold'].forEach((n) => {
    const f = ['bg', 'water_tr', 'water_bl'].includes(n) ? `pd2_${n}` : `pd_${n}`; // pd2_: the taller garden picture
    const im = new Image(); im.src = (window.DG_ASSETS && window.DG_ASSETS[`img/${f}.webp`]) || `img/${f}.webp?v=1`; PD[n] = im;
  });
  const pdReady = () => ['bg', 'pea', 'pea_roll', 'pea_fall', 'pea_squish', 'pea_gold'].every((n) => PD[n] && PD[n].complete && PD[n].naturalWidth);
  /** Picture pixels (852 x 1678, the top bar cut off) to play-area units: fills the area, but never so far that the board's lanterns are cut off. */
  function pdMap() {
    const s = Math.min(Math.max(W / 852, H / 1678), W / 810), ox = W / 2 - 426 * s, oy = (H - 1678 * s) / 2;
    return { s, ox, oy, x: (ax) => ox + ax * s, y: (ay) => oy + ay * s };
  }
  const PDW = [{ n: 'water_tr', x: 476, y: 0, w: 376, h: 261, pond: 'tr' }, { n: 'water_bl', x: 0, y: 1317, w: 155, h: 314, pond: 'bl' }];
  const PADS = [{ x: 806, y: 96, r: 26 }, { x: 824, y: 176, r: 26 }, { x: 24, y: 1360, r: 22 }, { x: 36, y: 1430, r: 26 }, { x: 76, y: 1520, r: 28 }];
  const ROUTES = {
    tr: [[[640, -50], [760, 110], [920, 150]], [[920, 60], [740, 70], [620, -50]], [[920, 250], [780, 150], [900, -40]], [[700, -50], [800, 140], [920, 220]]],
    bl: [[[-60, 1330], [90, 1470], [60, 1720]], [[60, 1720], [100, 1480], [-60, 1380]], [[-60, 1550], [110, 1560], [-60, 1660]], [[-60, 1420], [120, 1520], [90, 1720]]],
  };
  const KOI = [{ body: '#ff8a3a', belly: '#ffc07a', line: '#b34a1c', patch: '#fffaf0' }, { body: '#fff6ea', belly: '#ffffff', line: '#c06a3a', patch: '#ff7a33' },
    { body: '#ffb02e', belly: '#ffd77a', line: '#b86d12', patch: null }, { body: '#ff6a3d', belly: '#ff9d6b', line: '#a63a1c', patch: '#2b2b33' }];
  const pick1 = (a) => a[Math.floor(Math.random() * a.length)];
  function newKoi(pond, delay) {
    return { pond, delay, t: 0, dur: rnd(9, 14), len: rnd(50, 62), c: pick1(KOI), ph: rnd(0, TAU), seed: Math.random(),
      route: pick1(ROUTES[pond]).map(([x, y]) => [x + rnd(-12, 12), y + rnd(-12, 12)]) };
  }
  const bez = (r, t) => { const u = 1 - t; return [u * u * r[0][0] + 2 * u * t * r[1][0] + t * t * r[2][0], u * u * r[0][1] + 2 * u * t * r[1][1] + t * t * r[2][1]]; };
  const bezA = (r, t) => Math.atan2(2 * (1 - t) * (r[1][1] - r[0][1]) + 2 * t * (r[2][1] - r[1][1]), 2 * (1 - t) * (r[1][0] - r[0][0]) + 2 * t * (r[2][0] - r[1][0]));
  /** One koi seen from above, wiggling as it swims (your animation). */
  function drawKoi(c2, f, time) {
    const t = f.t / f.dur, [x, y] = bez(f.route, t), ang = bezA(f.route, t), N = 14, pts = [];
    for (let i = 0; i <= N; i++) { const q = i / N; pts.push([-q * f.len, Math.sin(f.ph + time * 7 - q * 3.2) * f.len * 0.09 * Math.pow(q, 1.4)]); }
    const wAt = (q) => Math.sin(Math.min(1, q * 1.25) * Math.PI) ** 0.75 * 0.21 + (q < 0.12 ? 0.03 : 0);
    const L = [], Rr = [];
    pts.forEach((pt, i) => { const a2 = pts[Math.min(i + 1, N)], b2 = pts[Math.max(i - 1, 0)]; let nx = -(b2[1] - a2[1]), ny = b2[0] - a2[0]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      const w = wAt(i / N) * f.len; L.push([pt[0] + nx * w, pt[1] + ny * w]); Rr.push([pt[0] - nx * w, pt[1] - ny * w]); });
    const body = new Path2D(); body.moveTo(pts[0][0] + f.len * 0.02, pts[0][1]); L.forEach((q) => body.lineTo(q[0], q[1])); Rr.reverse().forEach((q) => body.lineTo(q[0], q[1])); body.closePath();
    const tA = pts[N], tB = pts[N - 2], ta = Math.atan2(tA[1] - tB[1], tA[0] - tB[0]), TL = f.len * 0.38, flap = Math.sin(f.ph + time * 5);
    c2.save(); c2.translate(x, y); c2.rotate(ang);
    const tail = () => { c2.save(); c2.translate(pts[N - 1][0], pts[N - 1][1]); c2.rotate(ta); c2.beginPath(); c2.moveTo(0, 0);
      c2.bezierCurveTo(TL * 0.5, -TL * 0.15, TL * 0.9, -TL * 0.6, TL * 1.05, -TL * 0.55); c2.quadraticCurveTo(TL * 0.7, 0, TL * 1.05, TL * 0.55); c2.bezierCurveTo(TL * 0.9, TL * 0.6, TL * 0.5, TL * 0.15, 0, 0); c2.restore(); };
    const fin = (side) => { const z = f.len * 0.17; c2.save(); c2.translate(pts[3][0], pts[3][1]); c2.rotate(side * 0.5); c2.beginPath(); c2.moveTo(0, 0);
      c2.quadraticCurveTo(z * 0.2, side * z * 0.9, -z * 0.7, side * z * (1 + side * flap * 0.25)); c2.quadraticCurveTo(-z * 0.5, side * z * 0.3, 0, 0); c2.restore(); };
    c2.save(); c2.translate(5, 7); c2.fillStyle = 'rgba(0,45,60,0.22)'; c2.fill(body); tail(); c2.fill(); c2.restore(); // shadow on the pond floor
    c2.lineJoin = 'round'; c2.lineWidth = 1.6; c2.strokeStyle = f.c.line; c2.fillStyle = f.c.belly; c2.globalAlpha = 0.75;
    [1, -1].forEach((sd) => { fin(sd); c2.fill(); c2.stroke(); }); tail(); c2.fill(); c2.stroke();
    c2.globalAlpha = 0.9;
    const gr = c2.createLinearGradient(0, -f.len * 0.16, 0, f.len * 0.16); gr.addColorStop(0, f.c.body); gr.addColorStop(0.5, f.c.belly); gr.addColorStop(1, f.c.body);
    c2.fillStyle = gr; c2.fill(body);
    if (f.c.patch) { c2.save(); c2.clip(body); c2.fillStyle = f.c.patch; c2.beginPath();
      c2.ellipse(-f.len * (0.25 + f.seed * 0.15), pts[4][1] + f.len * 0.05, f.len * 0.16, f.len * 0.1, 0.4, 0, TAU);
      c2.ellipse(-f.len * (0.6 + f.seed * 0.1), pts[9][1] - f.len * 0.04, f.len * 0.12, f.len * 0.08, -0.3, 0, TAU); c2.fill(); c2.restore(); }
    c2.stroke(body);
    c2.strokeStyle = 'rgba(255,255,255,0.55)'; c2.lineWidth = 2; c2.lineCap = 'round'; c2.beginPath(); c2.moveTo(pts[1][0], pts[1][1] - f.len * 0.04);
    for (let i = 2; i <= 6; i++) c2.lineTo(pts[i][0], pts[i][1] - f.len * 0.04); c2.stroke();
    c2.fillStyle = '#2a1a14'; [-1, 1].forEach((sd) => { c2.beginPath(); c2.arc(-f.len * 0.08, sd * f.len * 0.075, f.len * 0.028, 0, TAU); c2.fill(); });
    c2.restore();
  }
  /** The two ponds: clean water, koi and ripples drawn only on the open water, under the lily pads. Picture-pixel coordinates. */
  function pdPonds(fx, dt, time) {
    if (!fx.init) { fx.init = true; fx.koi = ['tr', 'tr', 'bl', 'bl'].map((p, i) => newKoi(p, i * 2.5 + rnd(0, 2))); fx.rings = []; fx.pads = PADS.map((p) => Object.assign({ next: rnd(0, 4) }, p)); fx.cv = {}; }
    fx.koi.forEach((f, i) => { if (f.delay > 0) { f.delay -= dt; return; } f.t += dt; if (f.t >= f.dur) fx.koi[i] = newKoi(f.pond, rnd(1.5, 6)); });
    fx.pads.forEach((p) => { if ((p.next -= dt) <= 0) { fx.rings.push({ x: p.x, y: p.y, r: p.r, age: 0, k: rnd(0.7, 1) }); p.next = rnd(4, 7); } });
    fx.rings.forEach((r) => (r.age += dt)); fx.rings = fx.rings.filter((r) => r.age < 3.6);
    PDW.forEach((w) => {
      const im = PD[w.n]; if (!im || !im.complete || !im.naturalWidth) return;
      const cv = fx.cv[w.n] || (fx.cv[w.n] = document.createElement('canvas')); if (cv.width !== w.w) { cv.width = w.w; cv.height = w.h; }
      const c2 = cv.getContext('2d'); c2.globalCompositeOperation = 'source-over'; c2.clearRect(0, 0, w.w, w.h); c2.drawImage(im, 0, 0);
      c2.globalCompositeOperation = 'source-atop'; c2.save(); c2.translate(-w.x, -w.y);
      fx.koi.forEach((f) => { if (f.pond === w.pond && f.delay <= 0) drawKoi(c2, f, time); });
      fx.rings.forEach((r) => { const q = r.age / 3.6, rad = r.r + 2 + (1 - (1 - q) ** 2) * 55, fade = Math.sin(Math.PI * Math.min(1, q * 1.3)) * (1 - q) * r.k;
        if (fade > 0) { c2.beginPath(); c2.arc(r.x, r.y, rad, 0, TAU); c2.strokeStyle = `rgba(220,255,250,${0.32 * fade})`; c2.lineWidth = 1.6; c2.stroke(); } });
      c2.restore();
      ctx.drawImage(cv, w.x, w.y);
    });
  }

  const GAMES = {
    /* ---------- 1. Jump rope: stamina ---------- */
    jumprope: {
      name: 'Dumpling Jump Rope', stat: 'stamina', icon: '🪢', duration: 35, lives: true,
      crash: { title: '💫 Out of stars!', text: (n) => `${n} tripped on the rope 3 times, so this run earns no rewards. Try again — no extra energy needed.` },
      desc: 'Jump as the rope swings under your feet. Chain jumps to build a score multiplier!',
      how: '<b>Tap</b> or <b>swipe up</b> just before the rope reaches your feet. When the marker on the timing bar is in the <b style="color:#2a9d6f">green zone</b>, jump! The dark center is a <b>perfect</b> jump. 🦋 <b>Butterflies</b> sometimes flutter in over your head: land a <b>perfect</b> jump on that swing to catch one! You have <b>3 stars</b>: trip 3 times and the round earns no rewards.',
      keys: { Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyJ: 'jump' },
      gestures: { tap: 'jump', up: 'jump' },
      create(d) {
        const g = { period: [1.7, 1.45, 1.25][d], minP: [1.05, 0.88, 0.72][d], ph: 0.4, air: 0.5, jumpT: -1, t: 0, seed: Math.random() * 6,
          passes: 0, ok: 0, perfect: 0, streak: 0, mult: 1, score: 0, stumble: 0, land: 0, fly: null, flies: 0, fliesSeen: 0, flyIn: 2, trips: 0, dead: false, safeK: -1 };
        // Hard: the rope surges faster and slower as it turns
        const surge = () => d === 2 ? 1 + 0.2 * Math.sin(g.t * 0.85 + g.seed) + 0.08 * Math.sin(g.t * 2.3 + g.seed * 3) : 1;
        if (d === 2) { g.period = 1.15; g.minP = 0.66; }
        /* The rope doesn't keep a perfectly even beat: it drifts a little faster and slower, so the moment it reaches
           your feet (and the green zone on the timing bar) slides around. The drift grows as the round goes on. */
        const feetAt = () => {
          const amp = [0.035, 0.055, 0.075][d] * Math.min(2, 1 + g.t / 25);
          return 0.88 + amp * Math.sin(g.t * 0.6 + g.seed) + amp * 0.5 * Math.sin(g.t * 1.45 + g.seed * 2);
        };
        g.k = Math.floor(g.ph - feetAt());
        const airFor = () => Math.min(0.5, g.period * 0.6);
        g.feetAt = feetAt;
        g.press = (id) => {
          if (id !== 'jump' || g.jumpT >= 0 || g.stumble > 0) return;
          g.air = airFor(); g.jumpT = 0; sfx('jump');
        };
        g.update = (dt) => {
          g.period = Math.max(g.minP, g.period - dt * 0.014 * (1 + d * 0.3));
          if (g.jumpT >= 0) { g.jumpT += dt; if (g.jumpT >= g.air) { g.jumpT = -1; g.land = 0.15; } }
          if (g.land > 0) g.land -= dt;
          if (g.stumble > 0) g.stumble -= dt;
          g.t += dt;
          g.ph += dt / (g.period / surge());
          // a butterfly flutters in, hovers overhead halfway between two swings, then flies off
          if (g.fly && g.t > g.fly.tc + 0.9) g.fly = null;
          const k = Math.floor(g.ph - feetAt());
          if (k > g.k) { // the rope just swept under the dumpling's feet
            g.k = k;
            const P = g.period / surge();
            const fly = g.fly && g.fly.k === k ? g.fly : null; // the butterfly waiting on this swing
            if (!g.fly && --g.flyIn <= 0 && k + 1 > g.safeK) { g.fly = { k: k + 1, t0: g.t, tc: g.t + P, side: Math.random() < 0.5 ? -1 : 1, got: false }; g.fliesSeen++; g.flyIn = 2 + Math.floor(Math.random() * 3); }
            if (g.stumble > 0 || k <= g.safeK) return; // just tripped: this swing goes by harmlessly
            g.passes++;
            const gy = ground();
            if (g.jumpT >= 0) {
              g.ok++; g.streak++;
              g.mult = 1 + Math.min(3, Math.floor(g.streak / 4) * 0.5);
              const perfect = Math.abs(g.jumpT - g.air / 2) < g.air * 0.2;
              if (perfect) { g.perfect++; DG.state.counters.perfectJumps++; sfx('perfect'); pop('Perfect!', '#2a9d6f', W / 2, gy - 250);
                if (fly) { fly.got = true; g.flies++; g.score += Math.round(15 * g.mult); sfx('coin'); pop('🦋 Butterfly!', '#e0a800', W / 2, gy - 330); } }
              else { sfx('good'); pop('Nice!', '#e8a33a', W / 2, gy - 250); }
              g.score += Math.round(10 * g.mult * (perfect ? 1.5 : 1));
            } else {
              g.streak = 0; g.mult = 1; g.stumble = Math.min(0.8, P * 0.85); g.safeK = k + 1; sfx('bad'); g.trips++; // the next swing can't trip you again
              pop(g.trips >= 3 ? 'Out of stars!' : 'Tripped! −⭐', '#e8607a', W / 2, gy - 250);
              if (g.trips >= 3) g.dead = true;
            }
          }
        };
        const ground = () => (PT && jrReady() ? jrMap().y(1424) : PT ? H - Math.max(70, H * 0.17) : H - 45);
        g.perf = () => g.ok / Math.max(8, g.passes);
        g.hud = () => `Butterflies <b>${g.flies}</b> · ⭐<b>${g.perfect}</b>`;
        g.summary = () => `${g.ok}/${g.passes} jumps cleared · ${g.perfect} perfect · ${g.flies}/${g.fliesSeen} 🦋 · ${3 - g.trips} ⭐ left`;
        const drawStars = () => { // 3 stars, bottom left on the floor: one goes dark each time you trip
          const y = H - 44; ctx.fillStyle = 'rgba(255,255,255,0.88)'; DG.roundRect(ctx, 10, y - 20, 128, 40, 20); ctx.fill();
          for (let i = 0; i < 3; i++) DG.draw.sparkle(ctx, 34 + i * 38, y, 14, i < 3 - g.trips ? '#ffc93c' : 'rgba(150,130,110,0.35)');
        };
        /** the butterfly, in picture coordinates (cx, gy: where you stand) */
        const drawFly = (cx, gy, sc) => {
          const f = g.fly; if (!f) return;
          const top = gy - 320 * sc, k = Math.min(1, (g.t - f.t0) / Math.max(0.01, f.tc - f.t0));
          let x, y, a = 1;
          if (g.t <= f.tc) { const e = 1 - (1 - k) * (1 - k); x = cx + f.side * 460 * sc * (1 - e); y = top - 60 * sc * (1 - e) + Math.sin(g.t * 9) * 8 * sc; }
          else { const o = (g.t - f.tc) / 0.9; x = cx - f.side * 380 * sc * o; y = top - 300 * sc * o; a = 1 - o; if (f.got) { x = cx; y = top - 120 * sc * o; } }
          const fl = 0.55 + 0.45 * Math.abs(Math.sin(g.t * 14)), z = 2.2 * sc;
          ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(x, y); ctx.scale(z, z);
          if (f.got) { DG.draw.sparkle(ctx, 0, -14, 10, '#ffd84a'); }
          [-1, 1].forEach((sd) => { ctx.save(); ctx.scale(sd * fl, 1);
            ctx.fillStyle = '#ffd84a'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.ellipse(8, -6, 10, 8, -0.5, 0, TAU); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.ellipse(7, 7, 6, 6, 0.5, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); });
          ctx.fillStyle = '#4a2a3a'; DG.roundRect(ctx, -2, -10, 4, 20, 2); ctx.fill();
          ctx.restore();
        };
        /** Jump Rope in the cherry-blossom garden: picture coordinates throughout. */
        const drawGarden = () => {
          const m = jrMap(), now = performance.now() / 1000, dt = Math.min(0.05, g.fxLast ? now - g.fxLast : 0); g.fxLast = now;
          ctx.fillStyle = '#f6dce6'; ctx.fillRect(0, 0, W, H);
          ctx.save(); ctx.translate(m.ox, m.oy); ctx.scale(m.s, m.s);
          ctx.drawImage(JR.bg, 0, 0);
          ctx.save(); ctx.translate(0, -96); jrAmbient(g.garden || (g.garden = {}), dt, now); ctx.restore();
          const cx = 421, gy = 1424, Tc = feetAt(), a = (g.ph - Tc) * TAU, front = Math.sin(a) < 0, ropeY = gy - 205 + Math.cos(a) * 205;
          const FR = [
            { x: 97, s: 1, type: 'soup', col: { base: '#d9ecc6', light: '#f6fff0', line: '#a9c493' } },
            { x: 742, s: -1, type: 'bao', col: { base: '#ffd3df', light: '#fff4f7', line: '#e3a3b5' } },
          ];
          const ts = 150;
          FR.forEach((f) => { f.hx = f.x + f.s * (ts * 0.55 + Math.cos(a) * 6); f.hy = gy - ts * 0.45 - Math.sin(a) * 8; });
          const L = FR[0], R2 = FR[1];
          const rope = () => {
            const cy = 2 * ropeY - (L.hy + R2.hy) / 2;
            ctx.lineCap = 'round'; ctx.strokeStyle = '#c23a55'; ctx.lineWidth = front ? 14 : 10;
            ctx.beginPath(); ctx.moveTo(L.hx + 10, L.hy); ctx.quadraticCurveTo(cx, cy, R2.hx - 10, R2.hy); ctx.stroke();
            ctx.strokeStyle = '#ef5b7a'; ctx.lineWidth = front ? 10 : 7; ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.5; ctx.setLineDash([10, 9]); ctx.stroke(); ctx.setLineDash([]);
          };
          const hands = () => FR.forEach((f) => {
            ctx.save(); ctx.translate(f.hx, f.hy); ctx.rotate(f.s > 0 ? -0.35 + Math.cos(a) * 0.25 : Math.PI + 0.35 - Math.cos(a) * 0.25);
            const gr = ctx.createLinearGradient(0, -9, 0, 9); gr.addColorStop(0, '#4f9cff'); gr.addColorStop(1, '#2a62c9');
            ctx.fillStyle = gr; ctx.strokeStyle = '#1f3f80'; ctx.lineWidth = 3; DG.roundRect(ctx, -6, -9, 30, 18, 9); ctx.fill(); ctx.stroke(); ctx.restore();
          });
          const shadow = (x, w, k) => { ctx.fillStyle = `rgba(110,70,40,${0.22 * k})`; ctx.beginPath(); ctx.ellipse(x, gy + 4, w, w * 0.18, 0, 0, TAU); ctx.fill(); };
          FR.forEach((f) => shadow(f.x, ts * 0.5, 1));
          const jh = g.jumpT >= 0 ? Math.sin(Math.PI * g.jumpT / g.air) * 205 : 0;
          shadow(cx, 80 * (1 - jh / 400), 1 - jh / 300);
          if (!front) rope();
          FR.forEach((f) => DG.draw.dumpling(ctx, { type: f.type, x: f.x, y: gy, size: ts, t: T, mood: 'joy', colors: f.col, rot: f.s * Math.sin(a) * 0.06, flip: f.s < 0, shadow: false }));
          hands();
          DG.draw.dumpling(ctx, petOpts({ x: cx, y: gy, size: 175, hop: jh, mood: g.stumble > 0 ? 'dizzy' : jh > 0 ? 'joy' : 'happy', shadow: false,
            squash: g.land > 0 ? 0.15 : g.stumble > 0 ? 0.12 : 0, rot: g.stumble > 0 ? Math.sin(T * 20) * 0.1 : 0 }));
          if (front) { rope(); hands(); }
          drawFly(cx, gy, 1);
          ctx.save(); ctx.translate(0, -96); jrPetals(g.garden, dt); ctx.restore();
          // the timing bar, where the picture has it; if the top of the picture is cropped off (wider screens: iPads, some phones),
          // it drops down so it always sits just inside the top of the screen
          const lift = Math.max(0, (12 - m.y(64)) / m.s); ctx.translate(0, lift);
          const bx = 92, bw = 672, by = 78, bh = 34, air = airFor(), okStart = Tc - air / g.period, ideal = Tc - air / 2 / g.period, pw = (air * 0.2) / g.period;
          ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.strokeStyle = 'rgba(210,180,160,0.9)'; ctx.lineWidth = 4; DG.roundRect(ctx, 76, 64, 704, 60, 22); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fffaf3'; ctx.fillRect(bx, by, bw, bh);
          ctx.fillStyle = '#bdf0d4'; ctx.fillRect(bx + okStart * bw, by, (Tc - okStart) * bw, bh);
          ctx.fillStyle = '#3fbf7f'; ctx.fillRect(bx + (ideal - pw) * bw, by, pw * 2 * bw, bh);
          ctx.strokeStyle = '#c9ab92'; ctx.lineWidth = 3; ctx.strokeRect(bx, by, bw, bh);
          const fxl = bx + Tc * bw; ctx.fillStyle = '#e8607a'; ctx.fillRect(fxl - 2.5, by - 6, 5, bh + 12);
          const mph = ((g.ph % 1) + 1) % 1, mx = bx + mph * bw;
          ctx.fillStyle = '#4a2f22'; ctx.fillRect(mx - 3.5, by - 6, 7, bh + 12); ctx.beginPath(); ctx.moveTo(mx, by + bh + 4); ctx.lineTo(mx - 15, by + bh + 28); ctx.lineTo(mx + 15, by + bh + 28); ctx.fill();
          ctx.font = '700 26px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.fillStyle = '#d0455d';
          const fxT = Math.min(bx + bw - 30, Math.max(bx + 30, fxl)); ctx.strokeText('feet ↑', fxT, by + bh + 58); ctx.fillText('feet ↑', fxT, by + bh + 58);
          if (g.mult > 1) { ctx.font = '700 52px Fredoka, sans-serif'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.strokeText(`x${g.mult} combo`, cx, 260); ctx.fillStyle = '#ff8f3f'; ctx.fillText(`x${g.mult} combo`, cx, 260); }
          ctx.restore();
        };
        g.draw = () => {
          if (PT && jrReady()) { drawGarden(); drawStars(); return; }
          const cx = W / 2, gy = ground();
          sky('#ffe3c8', '#fff6ea', gy);
          ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(W - 90, PT ? 170 : 100, 34, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.85)'; cloud(((T * 8) % (W + 120)) - 60, PT ? 230 : 120, 1); cloud(W - ((T * 5 + 200) % (W + 120)), PT ? 330 : 170, 0.8);
          if (PT) { // tall phone: a couple of big round trees fill the sky
            [[40, 1.25], [W - 30, 1.05]].forEach(([tx2, sc]) => {
              ctx.fillStyle = '#a8764a'; ctx.fillRect(tx2 - 9 * sc, gy - 250 * sc, 18 * sc, 200 * sc);
              [['#8fcf7a', 0, -270, 70], ['#a5da8e', -34, -230, 52], ['#a5da8e', 36, -236, 50], ['#b8e4a0', -6, -300, 40]].forEach(([c, dx, dy, r]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(tx2 + dx * sc, gy + dy * sc, r * sc, 0, TAU); ctx.fill(); });
            });
          }
          hills(gy - 60, '#cfe9b8', '#b5dd9c');
          ctx.fillStyle = '#b5dd9c'; ctx.fillRect(0, gy - 58, W, 60);
          bush(40, gy - 2, 1, '#93cf80'); bush(W - 40, gy - 2, 1.1, '#93cf80');
          ctx.fillStyle = '#f6cfa3'; ctx.fillRect(0, gy, W, H - gy);
          ctx.fillStyle = 'rgba(255,255,255,0.4)'; for (let x = 0; x < W; x += 80) ctx.fillRect(x, gy, 40, H - gy);
          const Tc = feetAt(), a = (g.ph - Tc) * TAU, ropeY = gy - 118 + Math.cos(a) * 118;
          const front = Math.sin(a) < 0;
          const ts = PT ? 76 : 90, tx = PT ? W / 2 - 52 : 270;
          // the two friends turn the rope: each holds a handle and cranks it round in a little circle
          const FR = [
            { x: cx - tx, s: 1, type: 'soup', col: { base: '#d9ecc6', light: '#f6fff0', line: '#a9c493' } },
            { x: cx + tx, s: -1, type: 'bao', col: { base: '#ffd3df', light: '#fff4f7', line: '#e3a3b5' } },
          ];
          FR.forEach((f) => {
            f.sx = f.x + f.s * ts * 0.3; f.sy = gy - ts * 0.48; // shoulder
            f.hx = f.x + f.s * (ts * 0.5 + Math.cos(a) * 4); f.hy = gy - ts * 0.42 - Math.sin(a) * 5; // rope end, right at their side
          });
          const L = FR[0], R2 = FR[1];
          const rope = () => {
            ctx.strokeStyle = '#e8607a'; ctx.lineWidth = front ? 7 : 5; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(L.hx + 6, L.hy); ctx.quadraticCurveTo(cx, 2 * ropeY - (L.hy + R2.hy) / 2, R2.hx - 6, R2.hy); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([5, 7]);
            ctx.beginPath(); ctx.moveTo(L.hx + 6, L.hy); ctx.quadraticCurveTo(cx, 2 * ropeY - (L.hy + R2.hy) / 2, R2.hx - 6, R2.hy); ctx.stroke(); ctx.setLineDash([]);
          };
          const hands = () => FR.forEach((f) => {
            // handle gripped in the hand (points along the rope)
            ctx.save(); ctx.translate(f.hx, f.hy); ctx.rotate(f.s > 0 ? -0.35 + Math.cos(a) * 0.25 : Math.PI + 0.35 - Math.cos(a) * 0.25);
            ctx.fillStyle = '#4f8ee8'; ctx.strokeStyle = '#2c5fa8'; ctx.lineWidth = 2; DG.roundRect(ctx, -4, -5, 16, 10, 5); ctx.fill(); ctx.stroke();
            ctx.restore();
          });
          if (!front) rope();
          FR.forEach((f) => DG.draw.dumpling(ctx, { type: f.type, x: f.x, y: gy, size: ts, t: T, mood: 'joy', colors: f.col, rot: f.s * Math.sin(a) * 0.06, flip: f.s < 0 }));
          hands();
          const jh = g.jumpT >= 0 ? Math.sin(Math.PI * g.jumpT / g.air) * 115 : 0;
          DG.draw.dumpling(ctx, petOpts({ x: cx, y: gy, size: 100, hop: jh, mood: g.stumble > 0 ? 'dizzy' : jh > 0 ? 'joy' : 'happy',
            squash: g.land > 0 ? 0.15 : g.stumble > 0 ? 0.12 : 0, rot: g.stumble > 0 ? Math.sin(T * 20) * 0.1 : 0 }));
          if (front) { rope(); hands(); }
          drawFly(cx, gy, 0.55);
          // timing bar: the green zone sits just before the moment the rope reaches your feet, and drifts with the rope
          const bw = Math.min(400, W - 70), bx = cx - bw / 2, by = PT ? 40 : 28;
          const air = airFor(), okStart = Tc - air / g.period, ideal = Tc - air / 2 / g.period, pw = (air * 0.2) / g.period;
          ctx.fillStyle = 'rgba(255,255,255,0.88)'; DG.roundRect(ctx, bx - 6, by - 6, bw + 12, 34, 12); ctx.fill();
          ctx.fillStyle = '#bdf0d4'; ctx.fillRect(bx + okStart * bw, by, (Tc - okStart) * bw, 22);
          ctx.fillStyle = '#4cc58a'; ctx.fillRect(bx + (ideal - pw) * bw, by, pw * 2 * bw, 22);
          ctx.strokeStyle = '#d6b89a'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, 22);
          const fx = bx + Tc * bw; // the "feet" line
          ctx.fillStyle = '#e8607a'; ctx.fillRect(fx - 1.5, by - 4, 3, 30);
          const mph = ((g.ph % 1) + 1) % 1, mx = bx + mph * bw;
          ctx.fillStyle = '#5a4636'; ctx.beginPath(); ctx.moveTo(mx, by + 26); ctx.lineTo(mx - 9, by + 40); ctx.lineTo(mx + 9, by + 40); ctx.fill();
          ctx.fillRect(mx - 2, by - 2, 4, 26);
          ctx.font = '600 13px Fredoka, sans-serif'; ctx.fillStyle = '#c4505f'; ctx.textAlign = 'center';
          ctx.fillText('feet ↑', Math.min(bx + bw - 18, fx), by + 55);
          if (g.mult > 1) { ctx.font = '700 30px Fredoka, sans-serif'; ctx.fillStyle = '#ff8f3f'; ctx.fillText(`x${g.mult} combo`, cx, by + 95); }
          drawStars();
        };
        return g;
      },
    },

    /* ---------- 2. Chopstick hurdles: agility (3-lane runner down the lantern valley; rules and scenery in hurdles.js) ---------- */
    hurdles: {
      name: 'Chopstick Hurdles', stat: 'agility', icon: '🥢', duration: HurdleCourse.duration, lives: true,
      desc: 'Dash down the lantern valley! Jump, slide and switch lanes past all kinds of obstacles, and catch butterflies.',
      how: `<b>Swipe left / right</b> to switch lanes · <b>swipe up</b> to jump · <b>swipe down</b> to slide. Catch all <b>${HurdleCourse.butterflies}</b> 🦋 butterflies for points. You have <b>3 stars</b>: bump into 3 obstacles and you have to restart!`,
      keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down' },
      gestures: { left: 'left', right: 'right', up: 'up', down: 'down' },
      create(d) {
        hurdlesLoad();
        const at = () => { const cam = HurdleScene.camera(W, H), p = cam.project(g.lx - 1, 0); return { x: p.x, y: p.y - cam.laneWidth * 1.6 }; };
        const say = (text, color) => { const p = at(); pop(text, color, p.x, p.y); };
        const notify = (ev) => {
          if (ev === 'jump') sfx('jump');
          else if (ev === 'slide') sfx('whoosh');
          else if (ev === 'hop' || ev === 'duck') sfx('good');
          else if (ev === 'butterfly') { sfx('coin'); pop('Butterfly!', '#e0559a', W - 67, 80); const q = parts[parts.length - 1]; q.vy = 8; q.size *= 0.8; } // just under the butterfly counter, off the track
          else if (ev === 'bonk') { sfx('bad'); g.shake = 0.3; say(g.stars > 0 ? 'Bonk! −⭐' : 'Out of stars!', '#e3261f'); }
          else if (ev === 'approach') { sfx('special'); pop('Almost there!', '#d68a00', W / 2, H * 0.3); }
          else if (ev === 'finish') { sfx('fanfare'); pop('FINISH! 🏁', '#d68a00', W / 2, H * 0.4); const p = at(); DG.draw.confetti(parts, p.x, p.y, 50); }
        };
        const g = HurdleCourse.create(d, { notify });
        g.shake = 0;
        const update = g.update;
        g.update = (dt) => { if (g.shake > 0) g.shake -= dt; update(dt); };
        g.hud = () => `Score <b>${Math.round(g.score)}</b>`;
        g.summary = () => `${g.cleared} obstacles passed · ${g.flies}/${HurdleCourse.butterflies} butterflies · ${g.stars} ⭐ left`;
        function drawFlyIcon(x, y) {
          ctx.save(); ctx.translate(x, y); const fl = 0.6 + 0.4 * Math.abs(Math.sin(T * 6));
          ctx.fillStyle = '#ff9fc4'; ctx.strokeStyle = '#b45a84'; ctx.lineWidth = 1.2;
          [-1, 1].forEach((sd) => { ctx.save(); ctx.scale(sd * fl, 1); ctx.beginPath(); ctx.ellipse(7, -5, 8, 7, -0.5, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(6, 6, 5, 5, 0.5, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); });
          ctx.fillStyle = '#4a2a3a'; DG.roundRect(ctx, -2, -8, 4, 16, 2); ctx.fill();
          ctx.restore();
        }
        g.draw = () => {
          ctx.save();
          if (g.shake > 0) ctx.translate((Math.random() - 0.5) * 10 * g.shake / 0.3, (Math.random() - 0.5) * 8 * g.shake / 0.3);
          if (HURD.assets) {
            HurdleScene.draw(ctx, W, H, g, HURD.assets, { idle: phase !== 'play', type: DG.pet().type, pet: petOpts({ accessory: null, outfit: null }), time: g.t });
          } else {
            sky('#8fd3ff', '#d9f2c4');
            ctx.font = '700 22px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#5a7a3a';
            ctx.fillText(HURD.failed ? 'The track could not load. Try again in a moment.' : 'Loading the track…', W / 2, H / 2);
          }
          ctx.restore();
          // stars + butterflies, drawn on the play area
          ctx.fillStyle = 'rgba(255,255,255,0.88)'; DG.roundRect(ctx, 10, 10, 128, 40, 20); ctx.fill();
          for (let i = 0; i < 3; i++) DG.draw.sparkle(ctx, 34 + i * 38, 30, 14, i < g.stars ? '#ffc93c' : 'rgba(150,130,110,0.35)');
          ctx.fillStyle = 'rgba(255,255,255,0.88)'; DG.roundRect(ctx, W - 124, 10, 114, 40, 20); ctx.fill();
          drawFlyIcon(W - 100, 30);
          ctx.font = '700 22px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#7a4a6a';
          ctx.fillText(`${g.flies}/${HurdleCourse.butterflies}`, W - 54, 38);
        };
        return g;
      },
    },
    /* ---------- 3. Tug o' Dumpling: strength (tug of war in the arena) ---------- */
    ricesack: { // (the id stays 'ricesack' so saved progress, the strength stat and the music carry over)
      name: "Tug o' Dumpling", stat: 'strength', icon: '🪢', duration: 35, noTimer: true, strokes: true, ownCount: true,
      desc: 'A best-of-3 tug of war in the arena (win the match to earn Strength)! Pull with long, steady swipes, yank when you have the momentum, and dig your heels in when they do.',
      how: '<b>Swipe left with long, slow strokes</b> to pull the rope hand over hand. Watch the <b>Momentum</b> meter at the top: when it swings <b style="color:#e0453a">your way</b>, <b>flick left quickly</b> to give a big yank. When it swings <b style="color:#2f7be0">their way</b>, <b>swipe down</b> to dig your heels in. Keep pulling until <b>you</b> are back over the red <b>finish line</b>, dragging your rival with you, to win. If they drag you all the way back over their blue finish line, they win. No time limit!',
      keys: { ArrowLeft: 'pull', KeyA: 'pull', Space: 'yank', ArrowUp: 'yank', KeyW: 'yank', ArrowDown: 'dig', KeyS: 'dig' },
      gestures: {},
      create(d) {
        tugLoad();
        const AW = 2000, AH = 667, PX0 = 832, OX0 = 1168, RX0 = 1000, FEET = 528, SIZE = 98, WIN = 777; // win: you back over the red finish line (x≈55); lose: they back over the blue one (x≈1945)
        const K = [0.13, 0.115, 0.1][d], OPP = [24, 31, 44][d], YANK = [42, 38, 32][d]; // Hard: a stronger rival, smaller yanks
        const kinds = ['bao', 'gyoza', 'soup'], mine = DG.pet().type, rival = pick(kinds.filter((k) => k !== mine)) || 'gyoza';
        const g = { t: 0, off: 0, offS: 0, mom: 0, kind: 'neutral', phaseT: 2.4, next: Math.random() < 0.6 ? 'yours' : 'theirs', warn: null,
          wins: 0, losses: 0, yanks: 0, digs: 0, slips: 0, score: 0, digT: 0, slipT: 0, yankT: 0, cheerT: 0, effort: 0, oppEffort: 0,
          step: 0, strokeLen: 0, roundT: 0, roundWon: null, camX: null, rivalType: rival };
        // the crowd behind the fence, in the gaps between the lamp posts, banners and pavilion
        g.crowd = [];
        [[250, 3], [500, 3], [700, 2], [1265, 3], [1515, 3], [1735, 2]].forEach(([x, n], gi) => {
          for (let i = 0; i < n; i++) g.crowd.push({ x: x - ((n - 1) * 54) / 2 + i * 54 + (Math.random() - 0.5) * 6, y: 306 + (Math.random() - 0.5) * 4,
            size: 56 * (0.92 + Math.random() * 0.12), type: pick(kinds), ph: Math.random() * 6, dur: 0.7 + Math.random() * 0.35, hop: 3 + Math.random() * 3, gi, hype: 0 });
        });
        const hype = (secs, gi) => g.crowd.forEach((c) => { if (gi == null || c.gi === gi) c.hype = Math.max(c.hype, secs); });
        const sp = (x, y) => { const c = cam(); return { x: (x - c.cx) * c.s + W / 2, y: (y - c.cy) * c.s + H / 2 }; };
        const pullBy = (n) => { g.off -= n; g.effort = 1; };
        /** Pulling while they have the momentum: your feet slide and you lose ground (with a reminder, now and then). */
        function slipPull(px) {
          if (g.roundT > 0) return;
          g.off += px * K * 0.55; g.slipT = Math.max(g.slipT, 0.25);
          if (!g.hintT || g.t - g.hintT > 1.6) { g.hintT = g.t; const at = sp(PX0 + g.offS, FEET - SIZE * 1.3); pop('Losing ground! Dig in ⬇', '#2f7be0', at.x, at.y); sfx('bad'); }
        }
        function yank() {
          if (g.roundT > 0) return;
          const m = g.mom, at = sp(PX0 + g.offS, FEET - SIZE * 1.3);
          if (g.yankT > 0) return; g.yankT = 0.28;
          if (m > 0.3) {
            pullBy(YANK * (0.6 + 0.4 * m)); g.yanks++; g.score += 10; g.cheerT = 0.5; sfx('pop');
            pop(pick(['YANK! 💪', 'Heave!', 'Big pull!']), '#e0453a', at.x, at.y); hype(1, pick([0, 1, 2]));
          } else if (m < -0.3) {
            g.off += 20; g.slipT = 0.55; g.slips++; sfx('bad'); pop('Slipped! Dig in instead ⬇', '#2f7be0', at.x, at.y);
          } else { pullBy(YANK * 0.3); sfx('click'); }
        }
        function dig() {
          if (g.roundT > 0) return;
          const at = sp(PX0 + g.offS, FEET - SIZE * 1.3);
          g.digT = 1.1; sfx('whoosh');
          if (g.mom < -0.3) { g.digs++; g.score += 10; g.phaseT = Math.max(0.3, g.phaseT - 0.45); pop('Dug in! 🦶', '#2a9d6f', at.x, at.y); }
          for (let i = 0; i < 6; i++) { const f = sp(PX0 + g.offS + (Math.random() - 0.3) * 40, FEET); parts.push({ kind: 'dot', color: '#c99a63', x: f.x, y: f.y, vx: -40 - Math.random() * 80, vy: -60 - Math.random() * 60, g: 260, size: 3 + Math.random() * 3, life: 0.6, max: 0.6 }); }
        }
        g.press = (id) => {
          if (phase !== 'play') return;
          if (id === 'pull') { if (g.mom < -0.3) slipPull(150); else { pullBy(150 * K * (g.mom > 0.3 ? 1.2 : 1)); g.step += 4; } }
          if (id === 'yank') yank();
          if (id === 'dig') dig();
        };
        /** Finger moving: slow leftward movement pulls the rope hand over hand; the first bit of each stroke counts less, so long strokes win. */
        g.drag = (sdx, sdy, v, dx) => {
          if (g.roundT > 0 || sdx >= 0 || v > 1100) return;
          g.strokeLen = Math.max(0, -dx);
          if (g.mom < -0.3) { slipPull(-sdx); return; } // pulling against their momentum only drags you forward
          const ramp = Math.min(1, 0.3 + g.strokeLen / 110), mm = g.mom > 0.3 ? 1.2 : 1;
          pullBy(-sdx * K * ramp * mm); g.step += -sdx * 0.03;
        };
        /** Finger lifted: a quick flick left is a yank, a swipe down digs in. */
        g.stroke = (dx, dy, ms, vmax) => {
          g.strokeLen = 0;
          if (dy > 45 && dy > Math.abs(dx) * 1.1) dig();
          else if (dx < -50 && (ms < 230 || (-dx / Math.max(1, ms)) * 1000 > 1000 || vmax > 1500)) yank();
        };
        g.update = (dt) => {
          g.t += dt;
          ['digT', 'slipT', 'yankT', 'cheerT'].forEach((k) => { if (g[k] > 0) g[k] -= dt; });
          g.crowd.forEach((c) => { if (c.hype > 0) c.hype -= dt; });
          g.effort *= Math.max(0, 1 - dt * 3);
          if (g.roundWon != null) { // someone crossed their finish line: everyone celebrates, then the results (nothing else moves)
            g.roundT -= dt;
            if (g.roundT <= 0) { // best of 3: first to win 2 rounds takes the match; otherwise everyone resets for the next round
              if (g.wins >= 2 || g.losses >= 2) { g.matchLost = g.losses >= 2; g.crossed = true; }
              else {
                g.roundWon = null; g.off = 0; g.mom = 0; g.kind = 'neutral'; g.warn = null; g.phaseT = 2.2; g.next = Math.random() < 0.6 ? 'yours' : 'theirs';
                g.digT = g.slipT = g.yankT = 0; g.best = 0;
                pop(`Round ${g.wins + g.losses + 1}! (${g.wins}–${g.losses})`, '#7a4a2a', W / 2, H * 0.3); sfx('special');
              }
            }
          } else {
            // momentum swings back and forth, with a moment's warning before each swing
            g.phaseT -= dt;
            if (g.phaseT <= 0) {
              if (g.kind === 'neutral') {
                g.kind = g.next; g.warn = null;
                g.phaseT = g.kind === 'yours' ? 3 + Math.random() * 1.5 : (2.6 + Math.random() * 1.2) * [0.9, 1, 1.25][d];
                const at = sp(PX0 + g.offS, FEET - SIZE * 1.9);
                pop(g.kind === 'yours' ? 'Your momentum! Flick ⬅' : 'Their momentum! Swipe ⬇', g.kind === 'yours' ? '#e0453a' : '#2f7be0', W / 2, Math.max(at.y, H * 0.3));
                sfx(g.kind === 'yours' ? 'special' : 'click');
              } else {
                g.next = g.kind === 'yours' ? (Math.random() < 0.75 ? 'theirs' : 'yours') : (Math.random() < 0.8 ? 'yours' : 'theirs');
                g.kind = 'neutral'; g.phaseT = 0.9 + Math.random() * 0.5;
              }
            }
            g.warn = g.kind === 'neutral' && g.phaseT < 0.8 ? g.next : null;
            // the rival pulls all the time: hard on their momentum, hardly at all on yours, barely when you dig in
            let f = OPP * Math.max(0.35, 1 - g.mom * 1.3);
            if (g.digT > 0 && g.mom < -0.3) f *= 0.2;
            g.off += f * dt; g.oppEffort = Math.max(0, -g.mom); g.best = Math.max(g.best || 0, -g.off);
            if (g.off <= -WIN || g.off >= WIN) {
              const won = g.off <= -WIN; g.roundWon = won; g.roundT = 1.8;
              g.off = Math.max(-WIN, Math.min(WIN, g.off));
              if (won) { g.wins++; g.score += 100; sfx('fanfare'); pop(g.wins >= 2 ? 'You win the match! 🎉' : 'You win the round! 🎉', '#e0453a', W / 2, H * 0.32); hype(3); for (let i = 0; i < 4; i++) DG.draw.confetti(parts, W * (0.2 + i * 0.2), H * 0.35, 18); }
              else { g.losses++; sfx('bad'); pop(g.losses >= 2 ? 'They won the match!' : 'They won that round!', '#2f7be0', W / 2, H * 0.32); }
            }
          }
          const target = g.kind === 'yours' ? 1 : g.kind === 'theirs' ? -1 : 0;
          g.mom += (target - g.mom) * Math.min(1, dt * 3.5);
          g.offS += (g.off - g.offS) * Math.min(1, dt * (g.roundT > 0 && g.roundT < 0.6 ? 4 : 10));
        };
        // a win scores well, a quick win scores best; a loss still counts how far you got
        g.perf = () => (g.matchLost ? 0 : g.wins ? clamp(0.75 + 0.25 * clamp(([50, 60, 70][d] - g.t) / 30, 0, 1), 0, 1) : clamp((0.6 * (g.best || 0)) / WIN, 0, 0.6));
        g.hud = () => `Rounds <b>${g.wins}–${g.losses}</b> · Score <b>${g.score}</b>`;
        g.summary = () => (g.matchLost ? `They won the match ${g.losses}–${g.wins}` : `You won the match ${g.wins}–${g.losses} in ${Math.round(g.t)} seconds`) + ` · ${g.yanks} big yanks · ${g.digs} times you dug in`;

        /* ---- the camera: a wide shot of the whole arena, then during 3-2-1 it zooms in on your dumpling and follows it ---- */
        function cam() {
          const sW = W / AW, sZ = Math.max(H / AH, (W / AW) * 1.6);
          const z = phase === 'intro' ? 0 : phase === 'count' ? clamp((3 - countT - 0.7) / 2.1, 0, 1) : 1, e = z * z * (3 - 2 * z);
          const s = sW + (sZ - sW) * e;
          const px = PX0 + g.offS, want = px + (0.5 - (PT ? 0.27 : 0.32)) * (W / s);
          if (g.camX == null || phase !== 'play') g.camX = want; else g.camX += (want - g.camX) * Math.min(1, 0.06);
          let cx = 1000 + (g.camX - 1000) * e;
          const half = W / (2 * s); cx = Math.max(half, Math.min(AW - half, cx));
          return { s, cx, cy: AH / 2 };
        }
        /* The waterfall: its edges traced from your painting (left edge flaring out as it drops, right edge down the cliff,
           the lip arching under the pagoda). Every streak follows the water's own curve and speeds up as it falls. */
        const WF_L = [[1513, 157], [1508, 177], [1503, 198], [1501, 218], [1501, 229]];
        const WF_R = [[1575, 151], [1570, 162], [1563, 178], [1558, 198], [1556, 218], [1555, 229]];
        const edgeAt = (E, t) => { const f = t * (E.length - 1), i = Math.min(E.length - 2, Math.floor(f)), k = f - i; return [E[i][0] + (E[i + 1][0] - E[i][0]) * k, E[i][1] + (E[i + 1][1] - E[i][1]) * k]; };
        const fallAt = (u, t) => { t = Math.max(0, Math.min(1, t || 0)); const l = edgeAt(WF_L, t), r = edgeAt(WF_R, t), bulge = 3.5 * 4 * u * (1 - u) * Math.max(0, 1 - t * 4); return [l[0] + (r[0] - l[0]) * u, l[1] + (r[1] - l[1]) * u - bulge]; };
        function drawWaterfall() {
          ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          const N = 26;
          for (let i = 0; i < N; i++) {
            const u = (i + 0.5) / N + Math.sin(i * 12.9) * 0.012, sp = 0.95 + ((i * 7) % 5) * 0.08;
            ctx.lineWidth = 0.55 + ((i * 5) % 3) * 0.4;
            const col = i % 4 === 1 ? '200,236,255' : '255,255,255';
            for (let k = 0; k < 2; k++) {
              const ph = (((T * sp + i * 0.37 + k * 0.5) % 1) + 1) % 1, t0 = Math.pow(ph, 1.35), t1 = Math.min(1, t0 + 0.1 + 0.12 * t0);
              const a = 0.75 * Math.min(1, t0 / 0.06) * Math.min(1, (1 - t0) / 0.1);
              if (a <= 0) continue;
              ctx.strokeStyle = `rgba(${col},${a.toFixed(3)})`; ctx.beginPath();
              for (let j = 0; j <= 5; j++) { const p = fallAt(u, t0 + ((t1 - t0) * j) / 5); if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
              ctx.stroke();
            }
          }
          // bright foam rolling over the lip
          ctx.lineWidth = 1.2;
          for (let j = 0; j < 7; j++) {
            const u0 = j / 7 + 0.02, u1 = Math.min(0.98, u0 + 0.11), a = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(T * 3.3 + j * 1.9));
            ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`; ctx.beginPath();
            for (let m = 0; m <= 4; m++) { const p = fallAt(u0 + ((u1 - u0) * m) / 4, 0.015 + 0.01 * Math.sin(T * 2 + j + m)); if (m) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
            ctx.stroke();
          }
          ctx.restore();
          // mist puffing up where the water lands
          for (let i = 0; i < 7; i++) {
            const k = (T * 0.45 + i / 7) % 1, x = 1504 + i * 8 + Math.sin(T * 0.8 + i) * 3, y = 232 - k * 9, r = 5 + k * 7;
            const mg = ctx.createRadialGradient(x, y, 0, x, y, r); mg.addColorStop(0, `rgba(255,255,255,${(0.55 * (1 - k)).toFixed(3)})`); mg.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = mg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
          }
        }
        /** The clouds drift very slowly, each group on its own (they were lifted off the painting onto their own layer). */
        function drawClouds() {
          if (!(TUG.clouds && TUG.clouds.complete && TUG.clouds.naturalWidth)) return;
          [[350, 581], [581, 963], [963, 1258], [1258, 1497]].forEach(([a, b], i) => {
            const dx = Math.sin(T * 0.1 + i * 1.7) * 4 + Math.sin(T * 0.043 + i) * 2.5;
            ctx.drawImage(TUG.clouds, a * 2, 0, (b - a) * 2, 246, a + dx, 0, b - a, 123);
          });
        }
        function drawCrowd() {
          g.crowd.forEach((c) => {
            const hy = c.hype > 0, dur = hy ? 0.45 : c.dur, k = ((T + c.ph) % dur) / dur, h = Math.max(0, Math.sin(k * Math.PI)) * (hy ? 11 : c.hop);
            DG.draw.dumpling(ctx, { type: c.type, x: c.x, y: c.y, size: c.size, hop: h, shadow: false, t: T + c.ph, mood: hy ? 'cheer' : 'joy', squash: k > 0.85 ? 0.06 : 0 });
          });
        }
        /** Where a dumpling's hand is, given its lean (rotation about the middle of its body). */
        function hand(x, side, rot) {
          const u = SIZE / 2, mid = -0.64 * u, hx = side * 0.95 * u, hy = -0.45 * u - mid, c = Math.cos(rot), s = Math.sin(rot);
          return { x: x + hx * c - hy * s, y: FEET + mid + hx * s + hy * c };
        }
        function rope(a, b, sag) {
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + sag;
          const at = (t) => ({ x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * mx + t * t * b.x, y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * my + t * t * b.y });
          ctx.lineCap = 'round';
          [['#7a5130', 11], ['#c99b5e', 8]].forEach(([c, w]) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke(); });
          ctx.strokeStyle = 'rgba(255,236,190,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.x, a.y - 2); ctx.quadraticCurveTo(mx, my - 2, b.x, b.y - 2); ctx.stroke();
          // the braid: little diagonal twists all along it
          const len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.floor(len / 9);
          ctx.strokeStyle = 'rgba(110,70,35,0.6)'; ctx.lineWidth = 1.6;
          for (let i = 1; i < n; i++) { const p = at(i / n); ctx.beginPath(); ctx.moveTo(p.x - 2.5, p.y + 3.5); ctx.lineTo(p.x + 2.5, p.y - 3.5); ctx.stroke(); }
          return at(0.5);
        }
        function drawTug() {
          const px = PX0 + g.offS, ox = OX0 + g.offS, dg = g.digT > 0;
          const lean = -(0.3 + 0.16 * g.effort + (dg ? 0.14 : 0) - (g.slipT > 0 ? 0.35 : 0)), oLean = 0.3 + 0.2 * g.oppEffort - (g.roundWon === true ? 0.4 : 0);
          const h1 = hand(px, 1, lean), h2 = hand(ox, -1, oLean);
          // the loose end of the rope trailing behind you on the ground
          ctx.strokeStyle = '#7a5130'; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(h1.x, h1.y); ctx.quadraticCurveTo(h1.x - 40, FEET - 4, h1.x - 95, FEET + 4); ctx.stroke();
          ctx.strokeStyle = '#c99b5e'; ctx.lineWidth = 8; ctx.stroke();
          const won = g.roundWon === true, lost = g.roundWon === false;
          DG.draw.dumpling(ctx, petOpts({ x: px, y: FEET, size: SIZE, rot: lean, squash: dg ? 0.1 : 0, run: dg ? null : g.step,
            mood: won ? 'joy' : lost ? 'sad' : g.slipT > 0 ? 'surprised' : g.cheerT > 0 ? 'cheer' : 'grumpy' }));
          DG.draw.dumpling(ctx, { type: g.rivalType, x: ox, y: FEET, size: SIZE, rot: oLean, t: T, flip: true,
            mood: lost ? 'joy' : won ? 'surprised' : g.mom < -0.3 ? 'cheer' : 'grumpy' });
          rope(h1, h2, 14 - 8 * Math.max(g.effort, g.oppEffort));
          if (dg) for (let i = 0; i < 2; i++) { ctx.fillStyle = 'rgba(201,154,99,0.5)'; ctx.beginPath(); ctx.ellipse(px - 30 + i * 50, FEET + 2, 14, 5, 0, 0, TAU); ctx.fill(); }
        }
        g.draw = () => {
          const c = cam();
          // around the wide shot: the sky carries on above the arena and the grass below it
          const top = H / 2 - (AH / 2) * c.s, bot = H / 2 + (AH / 2) * c.s;
          if (top > 0) { const sg = ctx.createLinearGradient(0, 0, 0, top + 2); sg.addColorStop(0, '#2a5fd0'); sg.addColorStop(1, '#4776e1'); ctx.fillStyle = sg; ctx.fillRect(0, 0, W, top + 2); }
          if (bot < H) { const gg = ctx.createLinearGradient(0, bot - 2, 0, H); gg.addColorStop(0, '#25690a'); gg.addColorStop(1, '#173f06'); ctx.fillStyle = gg; ctx.fillRect(0, bot - 2, W, H - bot + 2); }
          ctx.save();
          ctx.translate(W / 2, H / 2); ctx.scale(c.s, c.s); ctx.translate(-c.cx, -c.cy);
          // 'medium' scaling: 'high' halved the frame rate, and the arena picture is detailed enough not to need it
          ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium';
          if (TUG.arena.complete && TUG.arena.naturalWidth) { // only the part of the picture that's on screen
            const k = TUG.arena.naturalWidth / AW, vx0 = Math.max(0, c.cx - W / 2 / c.s - 2), vx1 = Math.min(AW, c.cx + W / 2 / c.s + 2), vy0 = Math.max(0, c.cy - H / 2 / c.s - 2), vy1 = Math.min(AH, c.cy + H / 2 / c.s + 2);
            ctx.drawImage(TUG.arena, vx0 * k, vy0 * k, (vx1 - vx0) * k, (vy1 - vy0) * k, vx0, vy0, vx1 - vx0, vy1 - vy0);
          }
          drawClouds();
          drawWaterfall();
          drawCrowd();
          if (TUG.fence.complete && TUG.fence.naturalWidth) ctx.drawImage(TUG.fence, 0, 262, AW, 94);
          drawTug();
          ctx.restore();
          drawMeter();
          if (phase === 'count') { // the countdown, without hiding the zoom
            ctx.font = '800 96px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 10; ctx.strokeStyle = '#fff';
            const y = H * 0.5; ctx.strokeText(Math.ceil(countT), W / 2, y); ctx.fillStyle = '#ff8f3f'; ctx.fillText(Math.ceil(countT), W / 2, y);
          }
        };
        /** The momentum meter at the top, its needle sliding to whoever has the momentum, and how close the ribbon is to each line. */
        function drawMeter() {
          if (!(TUG.meter.complete && TUG.meter.naturalWidth)) return;
          const SX = 45, SY = 59, SWd = 1910, SH = 478, w = Math.min(W - 16, 560), k = w / SWd, h = SH * k, x = W / 2 - w / 2, y = 8;
          // a pulsing glow round whichever end has the momentum: yours (left, red) or theirs (right, blue)
          if (Math.abs(g.mom) > 0.3) {
            const yours = g.mom > 0, ex = x + ((yours ? 235 : 1765) - SX) * k, ey = y + (375 - SY) * k, r = 150 * k * (1 + 0.08 * Math.sin(T * 8));
            const gl = ctx.createRadialGradient(ex, ey, r * 0.2, ex, ey, r);
            gl.addColorStop(0, yours ? 'rgba(255,120,80,0.85)' : 'rgba(90,170,255,0.85)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.globalAlpha = Math.min(1, (Math.abs(g.mom) - 0.3) / 0.4); ctx.fillStyle = gl; ctx.fillRect(ex - r, ey - r, r * 2, r * 2); ctx.globalAlpha = 1;
          }
          ctx.drawImage(TUG.meter, SX, SY, SWd, SH, x, y, w, h);
          if (Math.abs(g.mom) > 0.3) { // and a bright ring on that end's dumpling
            const yours = g.mom > 0, ex = x + ((yours ? 235 : 1765) - SX) * k, ey = y + (375 - SY) * k;
            ctx.strokeStyle = yours ? `rgba(255,236,120,${0.6 + 0.4 * Math.sin(T * 8)})` : `rgba(200,235,255,${0.6 + 0.4 * Math.sin(T * 8)})`;
            ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(ex, ey, 95 * k, 70 * k, 0, 0, TAU); ctx.stroke();
          }
          if (TUG.needle.complete && TUG.needle.naturalWidth) { // your momentum swings it to your red end (left)
            const nx = x + (1000 - g.mom * 640 - SX) * k, nw = 157 * k, nh = 231 * k;
            ctx.drawImage(TUG.needle, nx - nw / 2, y + (229 - SY) * k, nw, nh);
          }
          // a short line under the meter: what to do now
          let msg = 'Long slow swipes ⬅ to pull', col = '#5a3a22';
          if (g.roundT > 0) msg = '';
          else if (g.warn) { msg = g.warn === 'yours' ? '⚡ Momentum coming your way…' : '⚠️ Their momentum is coming!'; col = g.warn === 'yours' ? '#e0453a' : '#2f7be0'; }
          else if (g.kind === 'yours') { msg = '💪 Your momentum! Flick ⬅ fast to YANK'; col = '#e0453a'; }
          else if (g.kind === 'theirs') { msg = '🦶 Their momentum! Swipe ⬇ to dig in'; col = '#2f7be0'; }
          const ty = y + h + 18;
          if (msg && phase === 'play') {
            ctx.font = '800 17px Fredoka, sans-serif'; ctx.textAlign = 'center';
            const tw = ctx.measureText(msg).width + 26; ctx.fillStyle = 'rgba(255,250,240,0.92)'; DG.roundRect(ctx, W / 2 - tw / 2, ty - 17, tw, 26, 13); ctx.fill();
            ctx.fillStyle = col; ctx.fillText(msg, W / 2, ty + 1);
          }
          // the ribbon between the two lines: your line on the left, theirs on the right
          const bw = Math.min(W - 60, 360), bx = W / 2 - bw / 2, by = ty + 18;
          if (phase === 'play') {
            ctx.fillStyle = 'rgba(255,250,240,0.9)'; DG.roundRect(ctx, bx - 6, by - 5, bw + 12, 18, 9); ctx.fill();
            ctx.fillStyle = '#e0453a'; ctx.fillRect(bx, by, 4, 8); ctx.fillStyle = '#2f7be0'; ctx.fillRect(bx + bw - 4, by, 4, 8);
            ctx.fillStyle = 'rgba(120,90,60,0.35)'; ctx.fillRect(bx + bw / 2 - 1, by, 2, 8);
            [340, 641].forEach((dl) => [-1, 1].forEach((sd) => ctx.fillRect(bx + bw / 2 + sd * (dl / WIN) * (bw / 2) - 1, by + 2, 2, 4))); // the dashed lines
            const rx = bx + bw / 2 + (g.offS / WIN) * (bw / 2);
            ctx.fillStyle = '#e0453a'; ctx.beginPath(); ctx.arc(rx, by + 4, 6, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8f1d17'; ctx.lineWidth = 1.5; ctx.stroke(); // where the match stands
          }
        }
        return g;
      },
    },

    /* ---------- 4. Pea dodge: defense ---------- */
    peadodge: {
      name: 'Pea Dodge', stat: 'defense', icon: '🟢', duration: 35, repeatKeys: true, lives: true,
      crash: { title: '💫 Bonked three times!', text: (n) => `${n} got bonked by 3 peas, so this round doesn't count and earns no rewards. Try again — no extra energy needed.` },
      desc: 'Peas roll across the tray and drop from above. Every wave aims at you, so keep hopping to a safe square!',
      how: '<b>Swipe</b> up, down, left or right to hop one square. <b style="color:#e8607a">Red arrows</b> show rows and columns where peas will roll, and <b>growing shadows</b> show where big peas will land. Every wave aims at your square, so you have to move! Grab ✨ <b>golden peas</b> for bonus points. You have <b>3 stars</b>: get bonked 3 times and the round earns no rewards.',
      keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' },
      gestures: { left: 'left', right: 'right', up: 'up', down: 'down' },
      create(d) {
        const N = 5;
        const geo = () => {
          if (PT && pdReady()) { const m = pdMap(), C = 126.9 * m.s; return { C, B: N * C, ox: m.x(108), oy: m.y(352), art: m }; }
          const C = PT ? Math.min(84, (W - 90) / N) : 66, B = N * C;
          return { C, B, ox: W / 2 - B / 2, oy: PT ? Math.max(90, (H - B) / 2 - 10) : 52 };
        };
        const g = { r: 2, c: 2, fx: 2, fy: 2, hopT: 0, waves: 0, dodged: 0, hits: 0, inv: 0, wave: null, waveT: 0.9, t: 0, score: 0,
          gold: null, goldT: 2.5, golds: 0, n: 0,
          warn: [1.25, 1.05, 0.88][d], roll: [1.1, 0.95, 0.8][d], gap: [0.45, 0.32, 0.22][d] };
        const rnd = (n) => Math.floor(Math.random() * n);
        const inLine = (l, r, c) => (l.axis === 'row' && l.idx === r) || (l.axis === 'col' && l.idx === c);
        const danger = (w, r, c) => w.lines.some((l) => inLine(l, r, c)) || w.cells.some((q) => q.r === r && q.c === c);
        function safeNear(w) { // is there a safe square the dumpling can reach (within 2 hops)?
          for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!danger(w, r, c) && Math.abs(r - g.r) + Math.abs(c - g.c) <= 2) return true;
          return false;
        }
        function makeWave() {
          const level = g.t / 9 + d * 0.9; g.n++;
          for (let tries = 0; tries < 40; tries++) {
            const w = { lines: [], cells: [], t: 0, hit: false, landed: false };
            const kind = level < 1 ? (g.n % 2 ? 'roll' : 'drop') : pick(level > 2.5 ? ['roll', 'drop', 'mix', 'mix'] : ['roll', 'drop', 'mix']);
            if (kind !== 'drop') { // rolling peas: one line always runs through the dumpling's square
              const nl = Math.min(4, 1 + Math.floor(level * 0.7)) - (kind === 'mix' ? 1 : 0);
              const first = Math.random() < 0.5 ? { axis: 'row', idx: g.r } : { axis: 'col', idx: g.c };
              w.lines.push(Object.assign(first, { dir: Math.random() < 0.5 ? 1 : -1 }));
              while (w.lines.length < Math.max(1, nl)) {
                const axis = Math.random() < 0.5 ? 'row' : 'col', idx = rnd(N);
                if (w.lines.some((l) => l.axis === axis && l.idx === idx)) continue;
                w.lines.push({ axis, idx, dir: Math.random() < 0.5 ? 1 : -1 });
              }
            }
            if (kind !== 'roll') { // big peas dropping from above: one lands right where the dumpling is
              const nc = Math.min(11, 3 + Math.floor(level * 2)) - (kind === 'mix' ? 2 : 0);
              w.cells.push({ r: g.r, c: g.c });
              while (w.cells.length < nc) {
                const q = { r: rnd(N), c: rnd(N) };
                if (!w.cells.some((o) => o.r === q.r && o.c === q.c)) w.cells.push(q);
              }
            }
            let safe = 0;
            for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!danger(w, r, c)) safe++;
            if (safe >= 3 && safeNear(w)) return w;
          }
          return { lines: [{ axis: 'row', idx: g.r, dir: 1 }], cells: [], t: 0, hit: false };
        }
        g.press = (id) => {
          const dr = id === 'up' ? -1 : id === 'down' ? 1 : 0, dc = id === 'left' ? -1 : id === 'right' ? 1 : 0;
          const r = clamp(g.r + dr, 0, N - 1), c = clamp(g.c + dc, 0, N - 1);
          if (r === g.r && c === g.c) return;
          g.r = r; g.c = c; g.hopT = 0.16; sfx('pop');
          if (g.gold && g.gold.r === r && g.gold.c === c) {
            const { C, ox, oy } = geo();
            g.golds++; g.score += 1; sfx('coin'); pop('✨ +1 golden pea', '#d6a100', ox + c * C + C / 2, oy + r * C - 10); g.gold = null; g.goldT = 1.6 + Math.random() * 1.6;
          }
        };
        const hurt = (px, py) => {
          const { ox, oy } = geo();
          g.hits++; g.wave.hit = true; g.inv = 1.0; sfx('bad');
          pop(g.hits >= 3 ? 'Out of stars!' : 'Bonk! −⭐', '#e8607a', ox + px, oy + py - 50);
          if (g.hits >= 3) g.dead = true;
        };
        g.update = (dt) => {
          g.t += dt;
          g.fx += (g.c - g.fx) * Math.min(1, dt * 18); g.fy += (g.r - g.fy) * Math.min(1, dt * 18);
          if (g.hopT > 0) g.hopT -= dt;
          if (g.inv > 0) g.inv -= dt;
          // golden pea to chase
          if (g.gold) { g.gold.life -= dt; if (g.gold.life <= 0) { g.gold = null; g.goldT = 1.5 + Math.random() * 2; } }
          else if ((g.goldT -= dt) <= 0) {
            let r, c; do { r = rnd(N); c = rnd(N); } while (Math.abs(r - g.r) + Math.abs(c - g.c) < 2);
            g.gold = { r, c, life: 3.2 }; g.goldsSeen = (g.goldsSeen || 0) + 1;
          }
          if (!g.wave) { g.waveT -= dt; if (g.waveT <= 0) g.wave = makeWave(); return; }
          const { C } = geo();
          const w = g.wave, sp = 1 - Math.min(0.3, g.t / 140), warn = g.warn * sp, roll = g.roll * sp;
          w.t += dt;
          if (w.t <= warn) return;
          const px = g.fx * C + C / 2, py = g.fy * C + C / 2;
          if (w.lines.length) {
            const k = (w.t - warn) / roll; w.k = k;
            for (const l of w.lines) {
              const pos = (-40 / 66) * C + Math.min(1, k) * (N * C + (80 / 66) * C), along = l.dir > 0 ? pos : N * C - pos;
              const peaX = l.axis === 'row' ? along : l.idx * C + C / 2, peaY = l.axis === 'row' ? l.idx * C + C / 2 : along;
              if (k < 1 && g.inv <= 0 && Math.hypot(peaX - px, peaY - py) < C * 0.55) hurt(px, py);
            }
          }
          if (w.cells.length && !w.landed) {
            w.landed = true; sfx('thud');
            if (g.inv <= 0 && w.cells.some((q) => q.r === g.r && q.c === g.c)) hurt(px, py);
          }
          const end = warn + Math.max(w.lines.length ? roll : 0, w.cells.length ? 0.5 : 0);
          if (w.t >= end) {
            g.waves++;
            if (!w.hit) { g.dodged++; g.score += 10 + 3 * (w.lines.length + w.cells.length); pop('Dodged!', '#2a9d6f', geo().ox + px, geo().oy + py - 50); sfx('good'); }
            g.wave = null; g.waveT = g.gap;
          }
        };
        g.perf = () => clamp((g.waves ? (0.8 * g.dodged) / g.waves : 0) + 0.2 * Math.min(1, g.golds / 6), 0, 1);
        g.hud = () => `Dodged <b>${g.dodged}/${g.waves}</b> · Golden peas <b>${g.golds}</b>`;
        g.summary = () => `${g.dodged} of ${g.waves} waves dodged · ${g.golds} golden peas`;
        const pea = (x, y, r, gold) => {
          ctx.fillStyle = gold ? '#f2c230' : '#7ccf5a'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
          ctx.fillStyle = gold ? '#fff0a0' : '#a6e584'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.35, 0, TAU); ctx.fill();
          if (!gold) { ctx.fillStyle = '#2f5a24'; ctx.beginPath(); ctx.arc(x - r * 0.3, y + r * 0.1, r * 0.11, 0, TAU); ctx.arc(x + r * 0.3, y + r * 0.1, r * 0.11, 0, TAU); ctx.fill(); }
        };
        /** Pea Dodge in the pond garden, with your pea sprites. */
        const drawPond = ({ C, B, ox, oy, art: m }) => {
          const s = m.s, now = performance.now() / 1000, dt = Math.min(0.05, g.fxLast ? now - g.fxLast : 0); g.fxLast = now;
          // on tall screens the picture's own top and bottom edges carry on, softly, into the space above and below it
          ctx.fillStyle = '#4f7f2a'; ctx.fillRect(0, 0, W, H); // only shows if the screen is taller than the picture
          ctx.drawImage(PD.bg, m.ox, m.oy, 852 * s, 1678 * s);
          ctx.save(); ctx.translate(m.ox, m.oy); ctx.scale(s, s); pdPonds(g.pond || (g.pond = {}), dt, now); ctx.restore();
          const spr = (n, x, y, d, rot, alpha) => { const im = PD[n], h = d * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (alpha != null) ctx.globalAlpha = alpha; ctx.drawImage(im, -d / 2, -h / 2, d, h); ctx.restore(); };
          const w = g.wave, sp = 1 - Math.min(0.3, g.t / 140), warn = g.warn * sp, flash = 0.5 + 0.5 * Math.sin(T * 18), D = C * 0.62;
          if (g.gold) { const x = ox + g.gold.c * C + C / 2, y = oy + g.gold.r * C + C / 2;
            ctx.fillStyle = 'rgba(255,215,80,0.35)'; ctx.beginPath(); ctx.arc(x, y, C * 0.42, 0, TAU); ctx.fill();
            spr('pea_gold', x, y - C * 0.08 + Math.sin(T * 4) * 3 * s, C * 0.66, 0, g.gold.life < 1 ? 0.4 + 0.6 * Math.abs(Math.sin(T * 10)) : 1); }
          if (w) {
            w.lines.forEach((l) => {
              ctx.fillStyle = `rgba(240,80,70,${w.t < warn ? 0.22 + 0.16 * flash : 0.14})`;
              if (l.axis === 'row') ctx.fillRect(ox, oy + l.idx * C, B, C); else ctx.fillRect(ox + l.idx * C, oy, C, B);
              const off = C * 0.3, cx = l.axis === 'row' ? (l.dir > 0 ? ox - off : ox + B + off) : ox + l.idx * C + C / 2, cy = l.axis === 'row' ? oy + l.idx * C + C / 2 : (l.dir > 0 ? oy - off : oy + B + off);
              ctx.save(); ctx.translate(cx, cy); ctx.rotate(l.axis === 'row' ? (l.dir > 0 ? 0 : Math.PI) : (l.dir > 0 ? Math.PI / 2 : -Math.PI / 2));
              ctx.globalAlpha = w.t < warn ? 0.6 + 0.4 * flash : 0.6; const a = C * 0.2;
              ctx.beginPath(); ctx.moveTo(a, 0); ctx.lineTo(-a * 0.7, -a); ctx.lineTo(-a * 0.7, a); ctx.closePath(); ctx.lineJoin = 'round';
              ctx.lineWidth = 6 * s; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.fillStyle = '#f0605a'; ctx.fill(); ctx.restore();
              if (w.t > warn && (w.k || 0) < 1) { // a pea rolls down the lane, spinning
                const pos = -40 * C / 66 + (w.k || 0) * (B + 80 * C / 66), along = l.dir > 0 ? pos : B - pos;
                const x = ox + (l.axis === 'row' ? along : l.idx * C + C / 2), y = oy + (l.axis === 'row' ? l.idx * C + C / 2 : along);
                ctx.save(); ctx.beginPath(); ctx.rect(ox - C * 0.2, oy - C * 0.2, B + C * 0.4, B + C * 0.4); ctx.clip();
                spr('pea_roll', x, y, D, (pos / (D / 2)) * l.dir, null); ctx.restore();
              }
            });
            w.cells.forEach((q) => { // shadow grows, a startled pea drops in, squishes, then bounces and fades
              const x = ox + q.c * C + C / 2, y = oy + q.r * C + C / 2;
              if (w.t < warn) { const k = w.t / warn;
                ctx.fillStyle = `rgba(60,40,20,${0.12 + 0.28 * k})`; ctx.beginPath(); ctx.ellipse(x, y + C * 0.1, C * 0.38 * k, C * 0.17 * k + 2, 0, 0, TAU); ctx.fill();
                ctx.strokeStyle = `rgba(240,80,70,${0.45 + 0.4 * flash})`; ctx.lineWidth = 3 * s; ctx.strokeRect(ox + q.c * C + 4 * s, oy + q.r * C + 4 * s, C - 8 * s, C - 8 * s);
                if (k > 0.5) spr('pea_fall', x, y - (1 - k) * H * 0.55 - C * 0.12, D * 1.05, 0, null);
              } else { const k = (w.t - warn) / 0.5;
                if (k < 0.3) spr('pea_squish', x, y, D * 1.1, 0, null);
                else { const b = Math.sin(Math.min(1, (k - 0.3) / 0.7) * Math.PI) * C * 0.2; spr('pea', x, y - b, D, 0, 1 - Math.min(1, k) * 0.7); }
              }
            });
          }
          if (!(g.inv > 0 && Math.sin(T * 30) > 0)) {
            const hop = g.hopT > 0 ? Math.sin((1 - g.hopT / 0.16) * Math.PI) * 14 : 0;
            DG.draw.dumpling(ctx, petOpts({ x: ox + g.fx * C + C / 2, y: oy + g.fy * C + C * 0.95, size: C * 1.35, hop, mood: g.inv > 0 ? 'dizzy' : w && w.t < warn ? 'surprised' : 'happy' }));
          }
          // stars left: a white pill in the corner, like the picture
          // right over the stars pill painted in the picture
          const px0 = m.x(24), py0 = m.y(11), pw2 = 218 * s, ph2 = 68 * s, sr = 23 * s;
          ctx.fillStyle = 'rgba(255,251,240,1)'; DG.roundRect(ctx, px0, py0, pw2, ph2, ph2 / 2); ctx.fill(); ctx.strokeStyle = 'rgba(220,190,150,0.7)'; ctx.lineWidth = 2; ctx.stroke();
          for (let i = 0; i < 3; i++) { const sx = px0 + pw2 * (0.22 + i * 0.28), sy = py0 + ph2 / 2;
            if (i < 3 - g.hits) sbStar(sx, sy, sr, true); else { ctx.globalAlpha = 0.3; sbStar(sx, sy, sr, false); ctx.globalAlpha = 1; } }
        };
        g.draw = () => {
          const G0 = geo();
          if (G0.art) return drawPond(G0);
          const { C, B, ox, oy } = G0, u = C / 66;
          sky('#dff6ea', '#c8eedc');
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc((i * 151 + T * 6) % (W + 60) - 30, 30 + (i * 97) % (H - 60), 10 + (i % 3) * 6, 0, TAU); ctx.fill(); }
          ctx.fillStyle = 'rgba(120,80,40,0.15)'; DG.roundRect(ctx, ox - 16, oy - 10, B + 32, B + 32, 22); ctx.fill();
          ctx.fillStyle = '#c99b6b'; DG.roundRect(ctx, ox - 16, oy - 16, B + 32, B + 32, 22); ctx.fill();
          for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
            ctx.fillStyle = (r + c) % 2 ? '#fbeedd' : '#f4e0c6'; ctx.fillRect(ox + c * C, oy + r * C, C, C);
          }
          const w = g.wave, sp = 1 - Math.min(0.3, g.t / 140), warn = g.warn * sp;
          if (g.gold) { // golden pea sparkles on its square
            const x = ox + g.gold.c * C + C / 2, y = oy + g.gold.r * C + C / 2;
            ctx.globalAlpha = g.gold.life < 1 ? 0.4 + 0.6 * Math.abs(Math.sin(T * 10)) : 1;
            ctx.fillStyle = 'rgba(255,215,80,0.35)'; ctx.beginPath(); ctx.arc(x, y, 26 * u, 0, TAU); ctx.fill();
            pea(x, y + Math.sin(T * 4) * 3, 15 * u, true); DG.draw.sparkle(ctx, x + 14 * u, y - 14 * u, 6 * u, '#fff');
            ctx.globalAlpha = 1;
          }
          if (w) {
            const flash = 0.5 + 0.5 * Math.sin(T * 18);
            w.lines.forEach((l) => {
              ctx.fillStyle = `rgba(255,110,110,${w.t < warn ? 0.18 + 0.15 * flash : 0.12})`;
              if (l.axis === 'row') ctx.fillRect(ox, oy + l.idx * C, B, C); else ctx.fillRect(ox + l.idx * C, oy, C, B);
              ctx.fillStyle = '#ff5a5a';
              ctx.save();
              const cx = l.axis === 'row' ? (l.dir > 0 ? ox - 34 : ox + B + 34) : ox + l.idx * C + C / 2;
              const cy = l.axis === 'row' ? oy + l.idx * C + C / 2 : (l.dir > 0 ? oy - 34 : oy + B + 34);
              ctx.translate(cx, cy);
              ctx.rotate(l.axis === 'row' ? (l.dir > 0 ? 0 : Math.PI) : (l.dir > 0 ? Math.PI / 2 : -Math.PI / 2));
              ctx.globalAlpha = w.t < warn ? 0.5 + 0.5 * flash : 0.6;
              ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-10, -14); ctx.lineTo(-10, 14); ctx.fill();
              ctx.restore();
              if (w.t > warn && (w.k || 0) < 1) {
                const pos = -40 * u + (w.k || 0) * (B + 80 * u), along = l.dir > 0 ? pos : B - pos;
                const x = ox + (l.axis === 'row' ? along : l.idx * C + C / 2), y = oy + (l.axis === 'row' ? l.idx * C + C / 2 : along);
                ctx.save(); ctx.beginPath(); ctx.rect(ox - 16, oy - 16, B + 32, B + 32); ctx.clip();
                pea(x, y, 20 * u, false);
                ctx.restore();
              }
            });
            w.cells.forEach((q) => { // shadows grow, then a big pea lands and bounces off
              const x = ox + q.c * C + C / 2, y = oy + q.r * C + C / 2;
              if (w.t < warn) {
                const k = w.t / warn;
                ctx.fillStyle = `rgba(60,110,50,${0.15 + 0.3 * k})`; ctx.beginPath(); ctx.ellipse(x, y + 6 * u, C * 0.42 * k, C * 0.2 * k + 2, 0, 0, TAU); ctx.fill();
                ctx.strokeStyle = `rgba(255,90,90,${0.4 + 0.4 * flash})`; ctx.lineWidth = 2; ctx.strokeRect(ox + q.c * C + 3, oy + q.r * C + 3, C - 6, C - 6);
                const fy = y - (1 - k) * (H * 0.5);
                if (k > 0.55) pea(x, fy, 22 * u, false);
              } else {
                const k = (w.t - warn) / 0.5, b = Math.sin(Math.min(1, k) * Math.PI) * 14 * u;
                ctx.globalAlpha = 1 - Math.min(1, k) * 0.6;
                pea(x, y - b, 22 * u * (1 + 0.15 * (1 - Math.min(1, k * 3))), false);
                ctx.globalAlpha = 1;
              }
            });
          }
          if (!(g.inv > 0 && Math.sin(T * 30) > 0)) {
            const hop = g.hopT > 0 ? Math.sin((1 - g.hopT / 0.16) * Math.PI) * 14 : 0;
            DG.draw.dumpling(ctx, petOpts({ x: ox + g.fx * C + C / 2, y: oy + g.fy * C + C / 2 + 22 * u, size: 54 * u, hop,
              mood: g.inv > 0 ? 'dizzy' : w && w.t < warn ? 'surprised' : 'happy' }));
          }
          if (PT) { ctx.font = '600 15px Fredoka, sans-serif'; ctx.fillStyle = '#4f8a6a'; ctx.textAlign = 'center'; ctx.fillText('swipe to hop one square', W / 2, oy + B + 78); }
          // stars left (3 bonks and the round is over)
          ctx.fillStyle = 'rgba(255,255,255,0.85)'; DG.roundRect(ctx, 10, 10, 128, 40, 20); ctx.fill();
          for (let i = 0; i < 3; i++) DG.draw.sparkle(ctx, 34 + i * 38, 30, 14, i < 3 - g.hits ? '#ffc93c' : 'rgba(150,130,110,0.35)');
        };
        return g;
      },
    },

    /* ---------- 5. Steamer balance: focus ---------- */
    balance: {
      name: 'Steamer Balance', stat: 'focus', icon: '⭐', duration: 35, drag: true, tilt: true, lives: true,
      crash: { title: '💫 Fell off three times!', text: (n) => `${n} fell off the steamer 3 times, so this round doesn't count and earns no rewards. Try again — no extra energy needed.` },
      desc: 'Balance on a wobbly steamer lid, stay near the middle, catch the butterflies in bubbles and jump the rolling peas.',
      how: '<b>Hold your finger down and slide it</b> left or right to shuffle. <b>Tap</b> or <b>swipe up</b> to jump. Catch the 🦋 butterflies in bubbles beside you on the lid . A 💨 steam gust launches you into the air, so you can catch the butterfly up high!, stay in the green middle zone for bonus points, and brace for 💨 <b>steam gusts</b> — the arrow shows which way they\'ll push you. You have <b>3 stars</b>: each fall costs one, and 3 falls ends the round. Focus charges your special moves faster and shortens their cooldowns in battle, and keeps your needs from dropping as fast! A 🟢 <b>rolling pea</b> trundles across the lid, tipping it with its weight: <b>jump over it</b> or it bonks you toward the edge!',
      keys: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump' },
      gestures: { tap: 'jump', up: 'jump' },
      create(d) {
        const g = { t: 0, x: 0, vx: 0, ang: 0, amp: [0.16, 0.22, 0.28][d], falls: 0, fallT: 0, stars: [], starT: 0.8, spawned: 0,
          got: 0, center: 0, score: 0, ph: Math.random() * 6, steer: 0, tilt: 0, zone: [0.26, 0.2, 0.15][d],
          gust: null, gustT: [6, 4.5, 3.5][d], gusts: 0, pl: [], peaT: [8, 6.5, 3.5][d], peas: 0, bonks: 0 };
        const geo = () => { // on phones the plank sits where it is in the kitchen picture
          if (PT && sbReady()) { const m = sbMap(); return { px: m.x(428), py: m.y(899), L: (375 * m.s) / 1.077, art: m }; }
          return { px: W / 2, py: PT ? H * 0.56 : 300, L: PT ? W * 0.39 : 260 };
        };
        g.press = (id) => { // a little hop of your own: the lid can't tip you while you're up
          if (id !== 'jump' || g.airT != null || g.fallT > 0) return;
          g.airT = 0; g.airDur = 0.6; g.airScale = 0.42; sfx('jump');
        };
        g.update = (dt, hd) => {
          g.t += dt;
          const w = 1 + g.t / 60, f = 1 + g.t / 120; // the wobble grows and quickens as the round goes on
          g.ang = g.amp * w * (Math.sin(g.t * 1.25 * f + g.ph) * 0.55 + Math.sin(g.t * 2.6 * f + 1.3) * 0.3 + Math.sin(g.t * 4.1 + 0.4) * 0.15);
          // the Rolling Pea: rolls across the lid, its weight tipping the lid toward wherever it is; jump over it or get bonked
          if (g.pl.length) g.pl.forEach((q) => {
            q.t += dt;
            if (q.t >= q.warn) {
              q.x += (q.dir * q.v + Math.sin(g.ang) * 0.5) * dt;
              g.ang += clamp(q.x, -1, 1) * [0.07, 0.09, 0.11][d];
              const near = Math.abs(q.x - g.x) < 0.11, air = g.airH || 0;
              if (near && !q.hit && !q.over && g.fallT <= 0) {
                if (air > 0.22) { q.over = true; pop('Jumped it!', '#3f8a2a', geo().px + g.x * geo().L, geo().py - 140); sfx('perfect'); }
                else { q.hit = true; g.bonks++; g.vx += q.dir * [1.9, 2.3, 2.7][d]; pop('Bonk! 🟢', '#e8607a', geo().px + g.x * geo().L, geo().py - 120); sfx('hit'); }
              }
              if (Math.abs(q.x) > 1.3) q.done = true;
            }
          });
          if (g.pl.length && g.pl.every((q) => q.done)) { g.pl = []; g.peaT = [7.5, 6, 2.6][d] * (0.8 + Math.random() * 0.4); }
          else if (!g.pl.length && g.t > 4 && !g.gust && (g.peaT -= dt) <= 0) {
            const dir = g.peaDir = g.peaDir ? -g.peaDir : (Math.random() < 0.5 ? -1 : 1), v = [0.55, 0.7, 0.85][d];
            if (d === 2 && g.t > 15 && Math.random() < 0.45) { // later on Hard: sometimes two at once, one from each side
              g.pl = [{ x: -1.25, dir: 1, v, t: 0, warn: 1.1, two: true }, { x: 1.25, dir: -1, v, t: 0, warn: 1.1, two: true }]; g.peas += 2;
            } else { g.pl = [{ x: -dir * 1.25, dir, v, t: 0, warn: 0.9 }]; g.peas++; }
          }
          g.starT -= dt;
          if (g.starT <= 0) {
            g.starT = [1.5, 1.3, 1.1][d];
            // every butterfly must be catchable: a new one never appears too far from the one before it that's still waiting
            const prev = g.stars.filter((q) => !q.high).slice(-1)[0];
            let edge, x;
            for (let k = 0; k < 20; k++) { edge = Math.random() < 0.35; x = (Math.random() < 0.5 ? -1 : 1) * (edge ? 0.62 + Math.random() * 0.25 : 0.15 + Math.random() * 0.4); if (!prev || Math.abs(x - prev.x) <= 0.7) break; }
            if (prev && Math.abs(x - prev.x) > 0.7) x = prev.x + Math.sign(x - prev.x) * 0.7;
            g.stars.push({ x, gold: edge, life: [3.2, 2.7, 2.2][d], max: [3.2, 2.7, 2.2][d], bob: Math.random() * 6 });
            g.spawned++;
          }
          // steam gusts: a warning arrow, then a shove
          if (g.gust) {
            g.gust.t += dt;
            if (g.gust.t > 0.9 && !g.gust.hit) {
              g.gust.hit = true; sfx('whoosh'); g.gusts++;
              if (g.fallT > 0) { g.vx += g.gust.dir * [3.0, 3.8, 4.6][d]; }
              else { // up into the air, still blown the one way; a butterfly waits at the top of the jump
                g.vx = g.vx * 0.5 + g.gust.dir * [1.55, 1.95, 2.35][d]; g.airT = 0; g.airDur = 0.85; g.airScale = 0.65;
                const peak = clamp(g.x + g.vx * 0.3, -0.85, 0.85);
                g.stars.push({ x: peak, high: true, gold: true, life: 1.6, max: 1.6, bob: Math.random() * 6 }); g.spawned++;
              }
            }
            if (g.gust.t > 1.4) { g.gust = null; g.gustT = [5.5, 4.2, 3.2][d] * (0.75 + Math.random() * 0.5); }
          } else if (g.t > 3 && !g.pl.length && (g.gustT -= dt) <= 0) g.gust = { dir: Math.random() < 0.5 ? -1 : 1, t: 0 };
          g.stars.forEach((s) => (s.life -= dt));
          g.stars = g.stars.filter((s) => s.life > 0);
          if (g.fallT > 0) { g.fallT -= dt; if (g.fallT <= 0) { g.x = 0; g.vx = 0; } return; }
          const inp = clamp((hd.right ? 1 : 0) - (hd.left ? 1 : 0) + g.steer + g.tilt, -1, 1);
          if (g.airT != null) { // flying: the lid's tilt can't move you, and you can only steer a little
            g.airT += dt; g.airH = Math.sin(Math.PI * Math.min(1, g.airT / g.airDur)) * (g.airScale || 1);
            g.vx += inp * 3 * dt; g.vx *= Math.max(0, 1 - 1.8 * dt); g.x += g.vx * dt;
            if (g.airT >= g.airDur) { g.airT = null; g.airH = 0; g.land = 0.15; sfx('pop'); }
          } else {
          g.vx += (Math.sin(g.ang) * 9 + inp * 4.8) * dt;
          g.vx *= Math.max(0, 1 - 1.8 * dt);
          g.x += g.vx * dt;
          if (Math.abs(g.x) < g.zone) { g.center += dt; g.score += dt * 2; }
          }
          const { px, py, L } = geo();
          for (let i = g.stars.length - 1; i >= 0; i--) {
            const st = g.stars[i];
            const air = g.airH || 0, reach = st.high ? (air > 0.5 && Math.abs(st.x - g.x) < 0.17) : (air < 0.3 && Math.abs(st.x - g.x) < 0.1);
            if (reach) { g.stars.splice(i, 1); g.got++; g.score += 1; pop('+1 🦋', st.gold ? '#d68a00' : '#e0a800', px + g.x * L, py - 120 - air * 200); sfx('coin'); }
          }
          if (g.airT == null && Math.abs(g.x) > 1.06) { g.falls++; g.fallT = 1.2; g.fallDir = Math.sign(g.x); pop(g.falls >= 3 ? 'Out of stars!' : 'Whoops! Fell off! −⭐', '#e8607a'); sfx('bad'); if (g.falls >= 3) g.dead = true; }
        };
        g.perf = () => clamp((0.6 * g.got) / Math.max(1, g.spawned) + (0.4 * g.center) / Math.max(1, g.t) + 0.1 - g.falls * 0.1, 0, 1);
        g.hud = () => `🦋<b>${g.got}</b> · ${'⭐'.repeat(Math.max(0, 3 - g.falls))}<span style="opacity:.25;filter:grayscale(1)">${'⭐'.repeat(Math.min(3, g.falls))}</span>`;
        g.summary = () => `${g.got} butterflies · ${Math.round(g.center)}s centered · ${Math.max(0, 3 - g.falls)} ⭐ left`;
        g.draw = () => {
          const G0 = geo();
          if (G0.art) return drawKitchen(g, G0);
          const { px, py, L } = G0, R = L * 1.077;
          sky('#ece3ff', '#fbefff');
          // kitchen wall tiles + a counter top under the steamer stack
          const ct = py + 20 + 2 * 58; // counter top
          ctx.strokeStyle = 'rgba(160,130,210,0.18)'; ctx.lineWidth = 2;
          for (let y = 40; y < ct; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
          for (let y = 40, r = 0; y < ct; y += 48, r++) for (let x = (r % 2) * 24; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 48); ctx.stroke(); }
          for (let i = 0; i < 4; i++) {
            const k = (T * 0.4 + i / 4) % 1;
            ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - k)})`; ctx.beginPath(); ctx.arc(px - L * 0.8 + i * L * 0.55, py + 80 - k * 240, 20 + k * 30, 0, TAU); ctx.fill();
          }
          ctx.fillStyle = '#c99566'; ctx.fillRect(0, ct, W, H - ct);
          ctx.fillStyle = '#e0b07e'; ctx.fillRect(0, ct, W, 16);
          ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(0, ct, W, 4);
          ctx.strokeStyle = 'rgba(120,70,30,0.25)'; ctx.lineWidth = 2;
          for (let x = 40; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, ct + 30); ctx.lineTo(x, H); ctx.stroke(); }
          // the steamer stack (two bamboo baskets) underneath the lid
          for (let i = 0; i < 2; i++) {
            const y = py + 20 + i * 58;
            ctx.fillStyle = i ? '#d2a463' : '#dcb174'; DG.roundRect(ctx, px - L * 0.73, y, L * 1.46, 54, 12); ctx.fill();
            ctx.strokeStyle = '#a97a3e'; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.strokeStyle = 'rgba(150,105,50,0.45)'; ctx.lineWidth = 1.6;
            for (let x = px - L * 0.68; x < px + L * 0.72; x += 14) { ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x + 6, y + 48); ctx.stroke(); }
            ctx.fillStyle = '#c4945a'; ctx.fillRect(px - L * 0.73, y + 22, L * 1.46, 8);
          }
          ctx.save(); ctx.translate(px, py); ctx.rotate(g.ang);
          ctx.fillStyle = '#e8c48c'; ctx.beginPath(); ctx.ellipse(0, 6, R, 12, 0, Math.PI, TAU); ctx.fill();
          ctx.fillStyle = '#d4a86a'; ctx.fillRect(-R, 4, R * 2, 12);
          ctx.fillStyle = 'rgba(80,200,140,0.45)'; ctx.fillRect(-g.zone * L, -6, g.zone * 2 * L, 10);
          g.stars.forEach((s) => { // stars float just above the lid, right where the dumpling walks
            const sy = 6 - 12 * Math.sqrt(Math.max(0, 1 - ((s.x * L) / R) ** 2)) - (s.high ? 130 : 42) + Math.sin(T * 3 + s.bob) * 5;
            ctx.globalAlpha = Math.min(1, s.life * 1.5) * (s.life < 0.8 ? 0.5 + 0.5 * Math.abs(Math.sin(T * 12)) : 1);
            if (s.gold) { ctx.fillStyle = 'rgba(255,200,60,0.3)'; ctx.beginPath(); ctx.arc(s.x * L, sy, 22, 0, TAU); ctx.fill(); }
            ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(s.x * L, sy, 20, 0, TAU); ctx.fill(); sbFly(s.x * L, sy, s.gold ? 14 : 12, s.gold);
            ctx.globalAlpha = 1;
          });
          ctx.fillStyle = '#c4553e'; ctx.beginPath(); ctx.arc(0, -8, 6, 0, TAU); ctx.fill();
          const lidY = 6 - 12 * Math.sqrt(Math.max(0, 1 - ((g.x * L) / R) ** 2));
          sbPea(g, L, -6, 32);
          if (g.fallT <= 0) DG.draw.dumpling(ctx, petOpts({ x: g.x * L, y: lidY, hop: (g.airH || 0) * 140, size: 84, mood: Math.abs(g.x) > 0.75 ? 'surprised' : 'happy', rot: -g.ang * 0.5 + g.vx * 0.15, shadow: false }));
          ctx.restore();
          if (g.fallT > 0) {
            const k = 1.2 - g.fallT;
            DG.draw.dumpling(ctx, petOpts({ x: px + g.fallDir * (R + k * 120), y: py - 16 + k * k * 400, size: 84, mood: 'dizzy', rot: k * 6 * g.fallDir, shadow: false }));
          }
          if (g.gust) { // steam gust warning: puffs and a big arrow showing the push direction
            const k = Math.min(1, g.gust.t / 0.9), dir = g.gust.dir, ax = px - dir * (L + 40), ay = py - 70;
            ctx.save(); ctx.globalAlpha = g.gust.hit ? Math.max(0, 1 - (g.gust.t - 0.9) * 2) : 0.5 + 0.5 * Math.abs(Math.sin(T * 10));
            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(ax - dir * i * 16 + dir * k * 30, ay + Math.sin(T * 6 + i) * 6, 16 - i * 2, 0, TAU); ctx.fill(); }
            ctx.translate(px, py - 150); ctx.scale(dir, 1); // wisps of steam (same look as the kitchen)
            ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(120,180,255,0.7)'; ctx.shadowBlur = 12;
            wispArrow(0.88); ctx.shadowBlur = 0;
            ctx.restore();
            if (!g.gust.hit) { ctx.font = '800 20px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#3a78d0'; ctx.fillText('💨 Steam gust!', px, py - 190); }
          }
          // steering hint: shows how far the finger has slid
          if (PT || g.steer || tiltOn()) {
            const hy = PT ? H - 46 : H - 26, hw = Math.min(150, W * 0.3), v = clamp(g.steer + g.tilt, -1, 1);
            ctx.fillStyle = 'rgba(255,255,255,0.8)'; DG.roundRect(ctx, W / 2 - hw, hy - 9, hw * 2, 18, 9); ctx.fill();
            ctx.fillStyle = '#c49bff'; ctx.beginPath(); ctx.arc(W / 2 + v * (hw - 10), hy, 12, 0, TAU); ctx.fill();
            if (PT) { ctx.font = '600 14px Fredoka, sans-serif'; ctx.fillStyle = '#7a62a0'; ctx.textAlign = 'center'; ctx.fillText(tiltOn() ? 'tilt your phone (or hold & slide)' : 'hold & slide to shuffle', W / 2, hy - 18); }
          }
        };
        return g;
      },
    },
  };
  DG.TRAINING_GAMES = GAMES;

  /* ======================= Phone tilt (Steamer Balance option) ======================= */
  let tiltRaw = null, tiltZero = 0, tiltListening = false;
  const tiltSupported = () => typeof window.DeviceOrientationEvent !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const tiltOn = () => !!(DG.state && DG.state.settings && DG.state.settings.tiltBalance) && tiltSupported();
  function listenTilt() {
    if (tiltListening) return; tiltListening = true;
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma == null) return;
      const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      tiltRaw = ang === 90 ? e.beta : (ang === -90 || ang === 270) ? -e.beta : e.gamma; // left/right tilt, whichever way the phone is held
    });
  }
  async function setTilt(on) {
    if (on && typeof DeviceOrientationEvent.requestPermission === 'function') { // iPhone asks first
      try { if ((await DeviceOrientationEvent.requestPermission()) !== 'granted') { DG.ui.toast('📱 Tilt needs motion access. You can allow it in your browser settings.'); return false; } }
      catch (e) { DG.ui.toast('📱 Couldn\'t turn on tilt here.'); return false; }
    }
    DG.state.settings.tiltBalance = on; DG.save();
    if (on) listenTilt();
    return true;
  }

  /* ======================= Menu (Training Grounds) ======================= */
  /* art cut from the Training Grounds design picture (img/tg_*.webp) */
  const TG_IMG = {
    jumprope: '<img src="img/tg_jumprope.webp?v=1" alt="">',
    hurdles: '<img src="img/tg_hurdles.webp?v=1" alt="">',
    ricesack: '<img src="img/tg_ricesack.webp?v=1" alt="">',
    peadodge: '<img src="img/tg_peadodge.webp?v=1" alt="">',
    balance: '<img src="img/tg_balance.webp?v=1" alt="">',
  };
  // stat badges, drawn in code so they stay sharp at any size
  const chip = (k, icon, name) => `<span class="tg-chip tg-chip-${k}"><i>${icon}</i><b>${name}</b></span>`;
  const TG_CHIP = {
    stamina: chip('stamina', '⚡', 'Stamina'), agility: chip('agility', '⭐', 'Agility'), strength: chip('strength', '🏋️', 'Strength'),
    defense: chip('defense', '🛡️', 'Defense'), focus: chip('focus', '🎯', 'Focus'),
  };
  const HOUSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 L12 3 L21 11" fill="none" stroke="#e0603a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 10 V20 H18.5 V10" fill="#ffd9a8" stroke="#a8582e" stroke-width="2" stroke-linejoin="round"/><rect x="10" y="13.5" width="4" height="6.5" fill="#c4553e"/></svg>';
  const BOLT = '<svg class="bolt" viewBox="0 0 16 22" aria-hidden="true"><path d="M10 1 L2 13 H8 L6 21 L14 8 H8 Z" fill="#ffd23a" stroke="#e8a21a" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  const LOCK = '<svg class="lock" viewBox="0 0 16 18" aria-hidden="true"><rect x="2" y="8" width="12" height="9" rx="2" fill="#b49a82"/><path d="M5 8 V5.5 a3 3 0 0 1 6 0 V8" fill="none" stroke="#b49a82" stroke-width="2.2"/></svg>';

  let menuPick = 0; // which game card the menu shows (kept while you play)
  const ASSET_V = { 'tg2_bg.webp': 3, 'tg2_card.webp': 3, 'tg2_tile_ricesack.webp': 2, 'tg2_pic_ricesack.webp': 2, 'tg2_tile_jumprope.webp': 2, 'tg2_pic_jumprope.webp': 2, 'tg2_tile_hurdles.webp': 2, 'tg2_pic_hurdles.webp': 2, 'tg2_tile_balance.webp': 2, 'tg2_pic_balance.webp': 2 }; // bump when a picture is replaced, so phones don't show the old one
  const ASSET = (f) => (window.DG_ASSETS && window.DG_ASSETS[`img/${f}`]) || `img/${f}?v=${ASSET_V[f] || 1}`;
  const CHEV = (d) => `<svg viewBox="0 0 24 32" aria-hidden="true"><path d="${d < 0 ? 'M17 4 L6 16 L17 28' : 'M7 4 L18 16 L7 28'}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="${d < 0 ? 'M17 4 L6 16 L17 28' : 'M7 4 L18 16 L7 28'}" fill="none" stroke="#f08a2c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const SPARK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0 Z" fill="#ffc93a" stroke="#f2a51a" stroke-width="0.8"/></svg>';

  /* The waterfall in the Training Grounds painting (859 × 1832), animated on a small see-through canvas laid exactly over it.
     Its edges are traced from the painting; the streaks follow the water and fade at the top and bottom, and the mist fades
     well inside the canvas, so nothing ever shows a square edge. */
  const TGWF = { x: 708, y: 270, w: 114, h: 214,
    // the water's left and right edges, row by row (picture y, x), traced from the painting: a narrow upper fall, then a wider lower tier
    L: [[280, 776], [292, 766], [310, 761], [330, 758], [352, 755], [370, 744], [395, 744], [415, 738], [435, 731], [455, 724], [470, 720]],
    R: [[280, 812], [290, 807], [302, 804], [320, 802], [350, 802], [362, 804], [380, 797], [400, 795], [415, 790], [435, 790], [450, 778], [470, 775]] };
  let tgWfRaf = 0, tgWfMask = null;
  function tgWaterfall(cv) {
    cancelAnimationFrame(tgWfRaf);
    if (!cv) return;
    if (!tgWfMask) { tgWfMask = new Image(); tgWfMask.src = ASSET('tg2_wf_mask.png'); }
    const c = cv.getContext('2d'), Q = 4, F = TGWF, Y0 = 280, Y1 = 470;
    const xAt = (E, y) => { let i = 0; while (i < E.length - 2 && E[i + 1][0] < y) i++; const k = Math.max(0, Math.min(1, (y - E[i][0]) / (E[i + 1][0] - E[i][0]))); return E[i][1] + (E[i + 1][1] - E[i][1]) * k; };
    const at = (u, t) => { const y = Y0 + (Y1 - Y0) * t, l = xAt(F.L, y), r = xAt(F.R, y); return [l + (r - l) * u - F.x, y - F.y]; };
    const frame = (now) => {
      if (!cv.isConnected || phase !== 'menu') return;
      const t = now / 1000;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height);
      c.setTransform(Q, 0, 0, Q, 0, 0); c.lineCap = 'round';
      const N = 16;
      for (let i = 0; i < N; i++) {
        const u = (i + 0.5) / N + Math.sin(i * 9.7) * 0.012, sp = 0.5 + ((i * 7) % 5) * 0.05;
        c.lineWidth = 0.7 + ((i * 5) % 3) * 0.35;
        const col = i % 3 === 1 ? '205,238,255' : '255,255,255';
        for (let k = 0; k < 3; k++) {
          const ph = (t * sp + i * 0.31 + k / 3) % 1, t0 = Math.pow(ph, 1.25), t1 = Math.min(1, t0 + 0.06 + 0.07 * t0);
          const a = 0.7 * Math.min(1, t0 / 0.06) * Math.min(1, (1 - t0) / 0.12);
          if (a <= 0) continue;
          c.strokeStyle = `rgba(${col},${a.toFixed(3)})`; c.beginPath();
          for (let j = 0; j <= 5; j++) { const p = at(u, t0 + ((t1 - t0) * j) / 5); if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }
          c.stroke();
        }
      }
      // keep every streak inside the painted water
      if (tgWfMask.complete && tgWfMask.naturalWidth) { c.globalCompositeOperation = 'destination-in'; c.drawImage(tgWfMask, 0, 0, F.w, F.h); c.globalCompositeOperation = 'source-over'; }
      for (let i = 0; i < 5; i++) { // soft mist where it disappears behind the board
        const k = (t * 0.4 + i / 5) % 1, x = 730 + i * 9 + Math.sin(t * 0.7 + i) * 2 - F.x, y = 468 - k * 8 - F.y, r = 4 + k * 5;
        const mg = c.createRadialGradient(x, y, 0, x, y, r); mg.addColorStop(0, `rgba(255,255,255,${(0.4 * (1 - k)).toFixed(3)})`); mg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = mg; c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      tgWfRaf = requestAnimationFrame(frame);
    };
    tgWfRaf = requestAnimationFrame(frame);
  }

  /* The menu's own pictures (about half a megabyte) are fetched quietly once home has finished loading, so the Training
     Grounds are ready when you open them. The hurdles scenery is ten times bigger, so it always waits until these are in. */
  let tgPics = null;
  function tgPreload() {
    if (tgPics || typeof Image === 'undefined') return tgPics || Promise.resolve();
    const keep = tgPreload.keep = [];
    return (tgPics = Promise.all(['tg2_bg.webp', 'tg2_card.webp', 'tg2_wf_mask.png', ...['hurdles', 'jumprope', 'peadodge', 'ricesack', 'balance'].flatMap((id) => [`tg2_tile_${id}.webp`, `tg2_pic_${id}.webp`])].map((f) => new Promise((ok) => {
      const im = new Image(); keep.push(im); im.onload = ok; im.onerror = ok; im.src = ASSET(f);
    }))));
  }
  if (typeof window !== 'undefined') window.addEventListener('load', () => setTimeout(tgPreload, 800));

  /** Training Grounds: the painted scene, a row of game tiles, and one big signboard per game that you swipe between. */
  function menu() {
    phase = 'menu'; cancelAnimationFrame(raf); g = null; DG.audio.homeTrack();
    const p = DG.pet(), si = DG.stageIndex(), cap = DG.statCap(), ids = ['hurdles', 'jumprope', 'peadodge', 'ricesack', 'balance'].filter((k) => GAMES[k]); // the order on the Training Grounds
    menuPick = Math.max(0, Math.min(ids.length - 1, menuPick));
    root.classList.remove('playing');
    root.innerHTML = `
      <div class="tg2-full" style="--tgbg:url(${new URL(ASSET('tg2_bg.webp'), location.href).href})"><div class="tg2" style="background-image:url(${ASSET('tg2_bg.webp')})">
        <canvas class="tg2-wf" width="${TGWF.w * 4}" height="${TGWF.h * 4}" aria-hidden="true"></canvas>
        <button class="tg2-home" id="t-home" aria-label="Home"></button>
        <div class="tg2-energy">Energy <b>${Math.round(p.needs.energy)}</b></div>
        <p class="tg2-info"><span>Each game gives skill points once a day!<br><b>Easy +1 · Medium +2 · Hard +3</b><br>${DG.STAGES[si].name} dumplings can go up to <b>${cap}</b>.</span></p>
        <button class="tg2-arrow l" data-step="-1" aria-label="Previous game">${CHEV(-1)}</button>
        <div class="tg2-tiles">${ids.map((id, k) => `<button class="tg2-tile" data-k="${k}" aria-label="${GAMES[id].name}"><img src="${ASSET(`tg2_tile_${id}.webp`)}" alt=""></button>`).join('')}</div>
        <button class="tg2-arrow r" data-step="1" aria-label="Next game">${CHEV(1)}</button>
        <div class="tg2-cards">${ids.map((id) => {
          const gm = GAMES[id], v = Math.floor(p.stats[gm.stat]);
          return `<section class="tg2-card" style="background-image:url(${ASSET('tg2_card.webp')})">
            <h3 class="tg2-title"><span>${gm.name}</span></h3>
            <div class="tg2-count">${v}/${cap}</div>${DG.trainedToday(id) ? '<div class="tg2-today">✓ Done today</div>' : ''}
            <div class="tg2-pic"><img src="${ASSET(`tg2_pic_${id}.webp`)}" alt=""><i class="sp a">${SPARK}</i><i class="sp b">${SPARK}</i><i class="sp c">${SPARK}</i></div>
            <div class="tg2-chip">${TG_CHIP[gm.stat]}</div>
            <div class="tg2-bar"><i style="width:${Math.min(100, (v / cap) * 100)}%"></i></div>
            <div class="tg2-diffs">${DIFFS.map((df, d) => {
              const locked = si < df.stage;
              return `<button class="tg2-d ${locked ? 'locked' : 'go'} ${d === 0 ? 'first' : ''}" data-g="${id}" data-d="${d}" ${locked ? `title="Unlocks at ${DG.STAGES[df.stage].name} stage"` : ''}>${locked ? LOCK : ''}<span>${df.name}</span>${BOLT}<b>${df.cost}</b></button>`;
            }).join('')}</div>
          </section>`;
        }).join('')}</div>
      </div></div>`;
    tgWaterfall(root.querySelector('.tg2-wf'));
    const tg = root.querySelector('.tg2'), track = tg.querySelector('.tg2-cards'), cards = [...track.children], tiles = [...tg.querySelectorAll('.tg2-tile')];
    const mark = (k) => { menuPick = k; tiles.forEach((t, i) => t.classList.toggle('on', i === k)); };
    const goTo = (k, smooth) => { k = Math.max(0, Math.min(cards.length - 1, k)); track.scrollTo({ left: cards[k].offsetLeft - cards[0].offsetLeft, behavior: smooth ? 'smooth' : 'auto' }); mark(k); };
    let st = 0;
    track.addEventListener('scroll', () => { // swiping: light up the tile of the card that's in view
      const k = Math.round(track.scrollLeft / Math.max(1, cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : 1));
      if (k !== menuPick && k >= 0 && k < cards.length) { mark(k); clearTimeout(st); st = setTimeout(() => DG.audio.play('click'), 60); }
    }, { passive: true });
    tiles.forEach((t) => (t.onclick = () => { DG.audio.play('click'); goTo(+t.dataset.k, true); }));
    tg.querySelectorAll('.tg2-arrow').forEach((b) => (b.onclick = () => { DG.audio.play('click'); goTo(menuPick + +b.dataset.step, true); }));
    root.querySelector('#t-home').onclick = () => { DG.audio.play('click'); DG.ui.show('home'); };
    root.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => {
      const d = +b.dataset.d, df = DIFFS[d];
      if (DG.stageIndex() < df.stage) { DG.ui.toast(`🔒 ${df.name} training unlocks when your dumpling reaches the ${DG.STAGES[df.stage].name} stage.`); DG.audio.play('bad'); return; }
      if (DG.pet().needs.energy < df.cost) { DG.ui.toast(`😴 ${DG.ui.esc(DG.pet().name)} is too tired (needs ⚡${df.cost}). Try a nap or Warm Broth!`); DG.audio.play('bad'); return; }
      DG.audio.play('click'); start(b.dataset.g, d);
    }));
    // the whole scene keeps the picture's shape and fits the part of the screen you can actually see
    // (on iPhones: below Safari's toolbars and above the home bar), so the bottom of the signboard is never cut off
    const vv = window.visualViewport;
    const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-bottom,0px);width:env(safe-area-inset-top,0px)';
    document.body.appendChild(probe); const safeBottom = probe.getBoundingClientRect().height || 0, safeTop = probe.getBoundingClientRect().width || 0; probe.remove();
    const full = tg.parentElement;
    const fit = () => {
      if (!tg.isConnected) { window.removeEventListener('resize', fit); if (vv) vv.removeEventListener('resize', fit); return; }
      const vh = vv ? vv.height : window.innerHeight;
      if (getComputedStyle(full).position === 'fixed') { // phones: edge to edge, and the plain boards at the very bottom may run off the screen
        const availH = vh - safeTop - safeBottom - 4;
        tg.style.width = Math.max(160, Math.min(full.clientWidth, (availH * 859) / 1832 / 0.9)) + 'px';
        goTo(menuPick, false); return;
      }
      const top = tg.getBoundingClientRect().top + window.scrollY, availH = vh - top - 6 - safeBottom, availW = tg.parentElement.clientWidth;
      tg.style.width = Math.max(160, Math.min(availW, availH * 859 / 1832)) + 'px';
      goTo(menuPick, false);
    };
    window.addEventListener('resize', fit); if (vv) vv.addEventListener('resize', fit); fit(); requestAnimationFrame(fit);
  }

  /* ======================= Playing ======================= */
  function layout() {
    const st = root.querySelector('.t-stage');
    if (!st || !canvas) return 1;
    const cssW = st.clientWidth || 800, cssH = st.clientHeight || 450;
    PT = cssW < 640 && cssH > cssW * 1.05;
    W = PT ? 480 : 800;
    H = Math.max(300, Math.round((W * cssH) / cssW));
    const dpr = window.dgDpr(), bw = Math.round(cssW * dpr), bh = Math.round(cssH * dpr);
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    return bw / W;
  }

  function start(id, d) {
    gameId = id; def = GAMES[id]; diff = d; held = {}; parts = []; T = 0; timeLeft = def.noTimer ? 0 : def.duration;
    DG.audio.setTrack(id);
    root.classList.add('playing');
    root.innerHTML = `
      <div class="t-game">
        <div class="t-top">
          <button class="btn small ghost" id="t-quit">✕ Quit</button>
          <b class="t-name">${def.icon} ${def.name}</b><span class="diff-tag">${DIFFS[d].name}</span>
          <span class="t-time">⏱ <b id="t-time">${def.noTimer ? 0 : def.duration}</b>s</span>
          <span class="t-score" id="t-score"></span>
        </div>
        <div class="t-stage"><canvas id="t-cv"></canvas><div class="t-overlay" id="t-ov"></div></div>
      </div>`;
    canvas = root.querySelector('#t-cv'); ctx = canvas.getContext('2d');
    layout();
    g = def.create(d);
    root.querySelector('#t-quit').onclick = quit;
    bindGestures(root.querySelector('.t-stage'));
    showIntro();
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }

  /** Swipes, taps and (for balance) hold-and-slide on the play area. */
  function bindGestures(el) {
    let down = null;
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.t-overlay:not([hidden])')) return;
      DG.audio.unlock();
      if (phase === 'intro') { begin(); return; }
      if (def && def.mash) { e.preventDefault(); gesture('tap'); return; } // rapid tapping: every finger-down counts right away
      down = { x: e.clientX, y: e.clientY, t: performance.now(), fired: false, id: e.pointerId, lx: e.clientX, ly: e.clientY, lt: performance.now(), vmax: 0 };
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (def && def.drag && g) {
        if (!down.fired && dy < -40 && -dy > Math.abs(dx) * 1.2) { down.fired = true; gesture('up'); } // a quick swipe up: jump
        if (!down.fired || Math.abs(dx) > 30) g.steer = clamp(dx / 50, -1, 1); return;
      }
      if (def && def.strokes && g) { // long swipes: the game hears every bit of movement, and how fast it is
        const now = performance.now(), sdx = e.clientX - down.lx, sdy = e.clientY - down.ly, sdt = Math.max(4, now - down.lt);
        down.lx = e.clientX; down.ly = e.clientY; down.lt = now;
        const v = (Math.hypot(sdx, sdy) / sdt) * 1000; down.vmax = Math.max(down.vmax, v);
        if (phase === 'play' && g.drag) g.drag(sdx, sdy, v, dx, dy);
        return;
      }
      if (down.fired || Math.hypot(dx, dy) < 22) return;
      down.fired = true;
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      gesture(dir);
    });
    const end = (e) => {
      if (!down || e.pointerId !== down.id) return;
      if (def && def.strokes && g) { // a finished swipe: was it a quick flick, a downward dig, or a slow pull?
        if (phase === 'play' && g.stroke) g.stroke(e.clientX - down.x, e.clientY - down.y, performance.now() - down.t, down.vmax);
        down = null; return;
      }
      const quick = performance.now() - down.t < 350, far = Math.hypot(e.clientX - down.x, e.clientY - down.y) >= 22;
      if (!down.fired && quick && !far) gesture('tap');
      if (def && def.drag && g) g.steer = 0;
      down = null;
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  function gesture(kind) {
    if (!def) return;
    const act = (def.gestures || {})[kind];
    if (act) press(act);
  }

  function showIntro() {
    phase = 'intro';
    const ov = root.querySelector('#t-ov'); ov.hidden = false;
    const st = DG.STAT_INFO[def.stat];
    ov.innerHTML = `<div class="ov-card"><h2>${def.icon} ${def.name}</h2><p class="stat-chip" style="background:${st.color}">${st.icon} Trains ${st.name}</p>
      ${DG.howTo && DG.howTo.has(gameId) ? `<p>${def.desc}</p><button class="btn small ghost" id="t-how">❓ How to play</button>` : `<p>${def.how}</p>`}
      ${def.tilt && tiltSupported() ? `<button class="btn small tilt-btn ${tiltOn() ? 'on' : ''}" id="t-tilt">📱 Phone tilt: <b>${tiltOn() ? 'On' : 'Off'}</b></button>` : ''}
      ${DG.neglected() ? `<p class="t-unwell">😴 ${DG.ui.esc(DG.pet().name)} isn't feeling great: every need is under 20, so this round won't earn any ${st.name}. Look after them first!</p>` : ''}
      <p class="fine">Uses ⚡${DIFFS[diff].cost} energy · ${def.noTimer ? 'no time limit' : `${def.duration} seconds`}</p>
      <button class="btn primary big" id="t-go">Start!</button></div>`;
    ov.querySelector('#t-go').onclick = begin;
    const hb = ov.querySelector('#t-how'); // the slides: shown by themselves the first time, then whenever you ask
    if (hb) { hb.onclick = () => { DG.audio.play('click'); DG.howTo(gameId, null, true); }; if (!DG.howToSeen(gameId)) DG.howTo(gameId, begin); }
    const tb = ov.querySelector('#t-tilt');
    if (tb) tb.onclick = async () => {
      DG.audio.play('click');
      const want = !tiltOn();
      if (await setTilt(want)) { tb.classList.toggle('on', want); tb.querySelector('b').textContent = want ? 'On' : 'Off'; if (want) DG.ui.toast('📱 Hold your phone the way you like, then tilt left and right to shuffle.'); }
    };
  }
  function begin() {
    if (phase !== 'intro') return;
    const p = DG.pet();
    if (p.needs.energy < DIFFS[diff].cost) { DG.ui.toast('Too tired to train right now!'); return menu(); }
    DG.addNeeds({ energy: -DIFFS[diff].cost });
    DG.save();
    phase = 'count'; countT = 3; timeLeft = def.noTimer ? 0 : def.duration;
    root.querySelector('#t-ov').hidden = true;
    tiltZero = tiltRaw || 0; // however the phone is held right now counts as level
    DG.audio.play('click');
  }
  /** Hurdles: out of stars. Start the run again (no extra energy). */
  function crashed() {
    phase = 'crashed';
    const ov = root.querySelector('#t-ov'); ov.hidden = false;
    const cr = def.crash || { title: '💫 Out of stars!', text: (n) => `${n} bumped into 3 obstacles, so this run earns no rewards. Try again — no extra energy needed.` };
    ov.innerHTML = `<div class="ov-card"><h2>${cr.title}</h2>
      <p>${cr.text(DG.ui.esc(DG.pet().name))}</p>
      <p class="fine">${g.summary()}</p>
      <div class="btn-row"><button class="btn primary big" id="t-retry">↻ Retry</button><button class="btn ghost" id="t-giveup">Leave</button></div></div>`;
    ov.querySelector('#t-retry').onclick = () => {
      DG.audio.play('click');
      g = def.create(diff); parts = []; held = {};
      ov.hidden = true; phase = 'count'; countT = 3; timeLeft = def.noTimer ? 0 : def.duration;
    };
    ov.querySelector('#t-giveup').onclick = () => { DG.audio.play('click'); menu(); };
  }
  function press(id) {
    DG.audio.unlock();
    if (phase === 'intro') { begin(); return; }
    if (phase !== 'play') return;
    g.press(id);
  }
  function quit() {
    DG.audio.play('click');
    if (phase === 'play' || phase === 'count') {
      const was = phase; phase = 'paused';
      DG.ui.modal({
        title: 'Quit training?', html: '<p>You won\'t get rewards for this session, and the energy is already spent.</p>',
        buttons: [{ label: 'Keep going', cls: 'primary', onClick: () => (phase = was) }, { label: 'Quit', cls: 'ghost', onClick: menu }],
        dismissable: false,
      });
    } else menu();
  }

  function finish() {
    phase = 'done';
    const p = DG.pet(), st = DG.STAT_INFO[def.stat];
    const perf = clamp(g.perf(), 0, 1);
    const tier = perf >= 0.75 ? 2 : perf >= 0.45 ? 1 : 0;
    const lostMatch = !!g.matchLost, unwell = DG.neglected(), cap0 = DG.statCap(), s0 = p.stats[def.stat];
    const res = lostMatch || unwell ? { before: s0, after: s0, gain: 0, already: false, capped: s0 >= cap0, cap: cap0, lost: lostMatch, unwell: !lostMatch && unwell } : DG.applyTraining(def.stat, gameId, diff);
    DG.addNeeds({ happiness: 3, fullness: -3 });
    p.care.trains++; DG.state.counters.trainings++;
    DG.state.counters.gamesTried[gameId] = true;
    DG.save();
    DG.unlock('firstTrain');
    if (DG.state.counters.perfectJumps >= 10) DG.unlock('tenPerfect');
    if (Object.keys(GAMES).every((k) => DG.state.counters.gamesTried[k])) DG.unlock('allTraining');
    if (gameId === 'hurdles' && diff === 2 && !g.dead && g.flies >= HurdleCourse.butterflies) DG.unlock('allButterflies'); // every butterfly on Hard: +25 coins
    if (gameId === 'jumprope' && diff === 2 && !g.dead && g.fliesSeen > 0 && g.flies >= g.fliesSeen) DG.unlock('ropeButterflies'); // every butterfly on Hard: +25 coins
    if (gameId === 'balance' && diff === 2 && g.spawned > 0 && g.got >= g.spawned - g.stars.length) DG.unlock('balanceButterflies'); // every butterfly on Hard (the ones still floating at the end don't count): +25 coins
    // caught every butterfly (or golden pea) this round, on any difficulty: +2 coins (on top of any trophy)
    const allCaught = gameId === 'hurdles' ? !g.dead && g.flies >= HurdleCourse.butterflies
      : gameId === 'jumprope' ? !g.dead && g.fliesSeen > 0 && g.flies >= g.fliesSeen
      : gameId === 'balance' ? g.spawned > 0 && g.got >= g.spawned - g.stars.length
      : gameId === 'peadodge' ? !g.dead && g.goldsSeen > 0 && g.golds >= g.goldsSeen : false;
    if (allCaught) { DG.addCoins(2); DG.save(); }
    DG.audio.play(tier === 2 ? 'levelup' : 'fanfare');
    DG.draw.confetti(parts, W / 2, H / 2, tier === 2 ? 60 : 25);
    const titles = ['Nice effort! 💪', 'Good work! 🌟', 'GREAT job! 🏅'];
    const ov = root.querySelector('#t-ov'); ov.hidden = false;
    ov.innerHTML = `<div class="ov-card result">
      <h2>${titles[tier]}</h2>
      <p>${g.summary()} · Score <b>${Math.round(g.score)}</b></p>
      <div class="perf-meter">${['Joined in', 'Good', 'Great'].map((l, i) => `<span class="${i === tier ? 'on' : ''}">${l}</span>`).join('')}</div>
      <div class="stat-row result-row"><span class="stat-name">${st.icon} ${st.name}</span>
        <div class="bar"><div class="bar-fill" id="t-resbar" style="width:${(res.before / res.cap) * 100}%;background:${st.color}"></div></div>
        <b>${Math.floor(res.after)}<small>/${res.cap}</small></b></div>
      <p class="gain">${res.unwell ? `😴 ${DG.ui.esc(p.name)} is too worn out to learn anything. Bring every need back up (feed, play, rest and bathe), then train again for ${st.name}!` : res.lost ? `You lost the match, so no ${st.name} this time. Win 2 rounds to earn it!` : res.gain > 0 ? `+${res.gain} ${st.name}! 🎉 Come back tomorrow to train again.`
        : res.already ? `You've already trained ${st.name} with this game today. Come back tomorrow! 🌙` : ''}</p>
      ${allCaught ? `<p class="gain">${gameId === 'peadodge' ? '✨ Every golden pea' : '🦋 Every butterfly'} caught! <b>+2 🪙</b></p>` : ''}
      ${res.capped ? `<p class="note">🌱 ${st.name} has reached the cap for the ${DG.STAGES[DG.stageIndex()].name} stage. Growing bigger raises the cap!</p>` : ''}
      <div class="btn-row">
        <button class="btn primary" id="t-again">Play again <small>⚡${DIFFS[diff].cost}</small></button>
        <button class="btn" id="t-menu">Other games</button>
        <button class="btn ghost" id="t-homeb">🏠 Home</button>
      </div></div>`;
    if (res.gain > 0) { // today's skill points, stamped across the screen in bright colours
      const COLS = ['#ff4d6d', '#ff9f1c', '#ffd23f', '#3bceac', '#4ea8de', '#9b5de5'];
      const word = `+${res.gain} ${st.name}`;
      const stamp = document.createElement('div'); stamp.className = 't-stamp';
      stamp.innerHTML = `<span>${[...word].map((ch, i) => ch === ' ' ? ' ' : `<i style="color:${COLS[i % COLS.length]}">${DG.ui.esc(ch)}</i>`).join('')}</span>`;
      ov.appendChild(stamp); setTimeout(() => sfx('pop'), 350); setTimeout(() => stamp.remove(), 2600);
    }
    requestAnimationFrame(() => setTimeout(() => { const b = ov.querySelector('#t-resbar'); if (b) b.style.width = (res.after / res.cap) * 100 + '%'; }, 60));
    ov.querySelector('#t-again').onclick = () => {
      if (DG.pet().needs.energy < DIFFS[diff].cost) { DG.ui.toast('😴 Too tired for another round. Time for a nap!'); return; }
      start(gameId, diff);
    };
    ov.querySelector('#t-menu').onclick = menu;
    ov.querySelector('#t-homeb').onclick = () => DG.ui.show('home');
  }

  function loop(now) {
    if (!canvas || !canvas.isConnected || !g || DG.ui.current() !== 'train') return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    T += dt;
    try {
      if (phase === 'count') {
        countT -= dt;
        if (countT <= 0) { phase = 'play'; sfx('good'); pop('GO!', '#2a9d6f', W / 2, H / 2); }
      } else if (phase === 'play') {
        if (def.tilt && tiltOn() && tiltRaw != null) g.tilt = clamp((tiltRaw - tiltZero) / 18, -1, 1);
        g.update(dt, held);
        if (g.dead) crashed();
        else {
          timeLeft += def.noTimer ? dt : -dt;
          if (g.crossed && !g.crossedT) g.crossedT = 0.9; // a moment to enjoy crossing the line, then the results
          if (g.crossedT) { g.crossedT -= dt; if (g.crossedT <= 0) { if (!def.noTimer) timeLeft = 0; finish(); } }
          else if (!def.noTimer && timeLeft <= 0 && !g.finishZ) { timeLeft = 0; finish(); }
          if (timeLeft < 0) timeLeft = 0;
        }
      }
      const k = layout();
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); // a fresh frame each time, so nothing from an earlier size lingers
      ctx.setTransform(k, 0, 0, k, 0, 0);
      g.draw();
      DG.draw.updateParticles(parts, dt);
      parts.forEach((pp) => DG.draw.particle(ctx, pp));
      if (phase === 'count' && !def.ownCount) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(0, 0, W, H);
        ctx.font = '700 90px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff8f3f';
        ctx.fillText(Math.ceil(countT), W / 2, H / 2 + 30);
      }
      hudAcc += dt;
      if (hudAcc > 0.1) {
        hudAcc = 0;
        const te = root.querySelector('#t-time'), se = root.querySelector('#t-score');
        if (te) te.textContent = def.noTimer ? Math.floor(timeLeft) : Math.ceil(timeLeft);
        if (se) se.innerHTML = g.hud();
      }
    } catch (e) { console.error(e); }
    raf = requestAnimationFrame(loop);
  }

  function onKey(e, isDown) {
    if (DG.ui.current() !== 'train' || !def || phase === 'menu') return;
    if (DG.ui.anyModal()) return;
    if (isDown && e.code === 'Escape') { quit(); return; }
    if (isDown && phase === 'intro' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); begin(); return; }
    if (isDown && phase === 'crashed' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); const r = root.querySelector('#t-retry'); if (r) r.click(); return; }
    const act = (def.keys || {})[e.code];
    if (!act) return;
    e.preventDefault();
    if (isDown) { if (!e.repeat || def.repeatKeys) press(act); held[act] = true; }
    else held[act] = false;
  }
  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));

  DG.Training = {
    enter() { root = document.getElementById('screen-train'); if (tiltOn()) listenTilt(); menu(); tgPreload().then(() => { if (DG.ui.current() === 'train') hurdlesLoad(); }); },
    exit() { cancelAnimationFrame(raf); phase = 'menu'; g = null; def = null; if (root) root.classList.remove('playing'); },
    GAMES,
    // test hooks (used by the verification script; not part of normal play)
    _start: (id, d) => start(id, d),
    _begin: () => begin(),
    _skip: () => { if (phase === 'count') phase = 'play'; timeLeft = 0.01; },
    _state: () => ({ phase, gameId, diff, g, W, H, PT }),
    _press: (id) => press(id),
  };
  DG.ui.register('train', DG.Training);
})(window.DG);
