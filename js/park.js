/* My Pet Dumpling — Dumpling Park: the meadow park, with Pickleball, Footy and Dumpling Climb.
   The pictures are looked up by name, so they're listed here (the one-file build swaps these paths for the pictures themselves). */
window.DG_ASSETS = window.DG_ASSETS || {};
Object.entries({
  'img/park/pb_bg.webp': 'img/park/pb_bg.webp?v=2',
  'img/park/pb_net.webp': 'img/park/pb_net.webp?v=1',
  'img/park/park_bg.webp': 'img/park/park_bg.webp?v=13',
  'img/park/flag.webp': 'img/park/flag.webp?v=1',
  'img/park/goal_far.webp': 'img/park/goal_far.webp?v=1',
  'img/park/goal_far_net.webp': 'img/park/goal_far_net.webp?v=1',
  'img/park/lamp_l.webp': 'img/park/lamp_l.webp?v=1',
  'img/park/lamp_r.webp': 'img/park/lamp_r.webp?v=1',
  'img/park/bench_l.webp': 'img/park/bench_l.webp?v=1',
  'img/park/bench_r.webp': 'img/park/bench_r.webp?v=1',
  'img/park/bridge_rail.webp': 'img/park/bridge_rail.webp?v=1',
  'img/park/playground.webp': 'img/park/playground.webp?v=5',
  'img/park/goal_near.webp': 'img/park/goal_near.webp?v=1',
  'img/park/flag_zip_l.webp': 'img/park/flag_zip_l.webp?v=1',
  'img/park/flag_zip_r.webp': 'img/park/flag_zip_r.webp?v=1',
  'img/park/swing_seat.webp': 'img/park/swing_seat.webp?v=2',
  'img/park/zip_seat.webp': 'img/park/zip_seat.webp?v=2',
  'img/park/park_walk.png': 'img/park/park_walk.png?v=2',
  'img/park/park_water.png': 'img/park/park_water.png?v=2',
  'img/park/ic_pickle.webp': 'img/park/ic_pickle.webp?v=1',
  'img/park/ic_footy.webp': 'img/park/ic_footy.webp?v=1',
  'img/park/ic_climb.webp': 'img/park/ic_climb.webp?v=1',
  'img/park/fb_pitch.webp': 'img/park/fb_pitch.webp?v=1',
  'img/park/fb_goal_top.png': 'img/park/fb_goal_top.png?v=1',
  'img/park/fb_goal_bottom.png': 'img/park/fb_goal_bottom.png?v=1',
  'img/climb/crumbly': 'img/climb/crumbly.png?v=1',
  'img/climb/hold_0': 'img/climb/hold_0.png?v=1',
  'img/climb/hold_1': 'img/climb/hold_1.png?v=1',
  'img/climb/hold_2': 'img/climb/hold_2.png?v=1',
  'img/climb/hold_3': 'img/climb/hold_3.png?v=1',
  'img/climb/hold_4': 'img/climb/hold_4.png?v=1',
  'img/climb/hold_5': 'img/climb/hold_5.png?v=1',
  'img/climb/rock': 'img/climb/rock.png?v=1',
  'img/climb/wall': 'img/climb/wall.webp?v=1',
  'img/climb/backdrop': 'img/climb/backdrop.webp?v=3',
  'img/climb/cloud_A': 'img/climb/cloud_A.png?v=2',
  'img/climb/cloud_C': 'img/climb/cloud_C.png?v=2',
  'img/climb/cloud_s1': 'img/climb/cloud_s1.png?v=3',
  'img/climb/cloud_s3': 'img/climb/cloud_s3.png?v=2',
  'img/climb/cloud_s5': 'img/climb/cloud_s5.png?v=2',
  'img/climb/top': 'img/climb/top.png?v=1',
  'img/climb/flag_pole': 'img/climb/flag_pole.png?v=2',
  'img/climb/flag_cloth': 'img/climb/flag_cloth.png?v=1',
}).forEach(([k, v]) => { if (!window.DG_ASSETS[k]) window.DG_ASSETS[k] = v; });
/* phones: the park and Footy draw at most 30 frames a second (a 120Hz iPhone would otherwise draw 4x as often), which keeps the phone cool. iPads, computers, Pickleball and Climb get up to 60 */
window.DG = window.DG || {};
// Phones (touch screens under 600px on their short side) run the busy scenes at ~30 fps to stay cool; iPads and computers get the full ~60.
DG.slowFrames = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) && Math.min(screen.width, screen.height) < 600;
DG.PARK_GAP = DG.slowFrames ? 31 : 15; // ms between frames
/* My Pet Dumpling: Pickleball with Pickles, on the park court. Everything here is drawn in code (art can replace it later).
   Court space: u runs across the court (-1 left sideline .. 1 right sideline), v runs away from you (0 your baseline,
   0.5 the net, 1 Pickles' baseline), h is height above the court. You serve with a tap (drop the ball) and a swipe;
   in a rally you swipe from the right for a ball on your right, from the left for a ball on your left. Timing matters. */
(function (DG) {
  const TAU = Math.PI * 2;
  const GRAV = 3.6, YOU_SPEED = 1.15, LUNGE = 0.1, OPP_SPEED = 2.05, WIN_AT = 11, KITCHEN = 0.159; let NET_H = 0.12; // the non-volley zone reaches 0.159 either side of the net
  const PICKLES = { name: 'Pickles', type: 'soup', look: { color: 'matcha', eyes: 'sparkle', cheeks: 'blush' } };
  const PADDLE_YOU = '#ff8a5c', PADDLE_PICKLES = '#9b6ce0';
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const sfx = (n) => { try { DG.audio.play(n); } catch (e) { /* no sound */ } };
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  /** A paddle held by its handle at (x, y), pointing up when ang is 0; s is its length. */
  function drawPaddle(c, x, y, s, ang, col) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.fillStyle = '#7a5230'; rr(c, -s * 0.07, -s * 0.36, s * 0.14, s * 0.38, s * 0.05); c.fill();
    c.fillStyle = '#5a3a1e'; for (let i = 0; i < 3; i++) c.fillRect(-s * 0.07, -s * 0.3 + i * s * 0.09, s * 0.14, s * 0.025);
    c.fillStyle = col; c.strokeStyle = 'rgba(40,20,10,0.45)'; c.lineWidth = Math.max(1, s * 0.045);
    rr(c, -s * 0.25, -s * 0.98, s * 0.5, s * 0.66, s * 0.2); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.35)'; rr(c, -s * 0.17, -s * 0.9, s * 0.11, s * 0.42, s * 0.055); c.fill();
    c.restore();
  }
  /* Pickles' prize: the spare paddle, an accessory your dumpling holds all the time (only from Pickles, never in the shop) */
  if (DG.ACCESSORIES && !DG.ACCESSORIES.paddle) DG.ACCESSORIES.paddle = { name: "Pickles' Spare Paddle", icon: '🏓', price: 0, award: 'Beat Pickles 11–0', secret: true, tint: '#9b6ce0' };
  DG.extraAcc = DG.extraAcc || {};
  DG.extraAcc.paddle = (ctx, u, g, t) => drawPaddle(ctx, u * 0.98, -u * 0.5, u * 1.15, 0.5 + Math.sin((t || 0) * 2) * 0.05, '#9b6ce0');
  const hasPaddle = () => !!(DG.state && DG.state.inventory && DG.state.inventory.accessories && DG.state.inventory.accessories.includes('paddle'));
  /* Give Pickles your coffee and he's got the jitters for 10 minutes: he shakes, and makes far more mistakes */
  const JITTERS = 10 * 60 * 1000;
  const jittery = () => !!(DG.state && (DG.state.picklesCoffeeUntil || 0) > Date.now());
  const shake = (t, amp) => (Math.sin(t * 61) + Math.sin(t * 97 + 1.3) * 0.7) * amp;
  function giveCoffee() { DG.state.coffeeUntil = 0; DG.state.picklesCoffeeUntil = Date.now() + JITTERS; if (DG.save) DG.save(); }
  /** Pickles' face for a chat box, as a previewLoop option set (paddle included). */
  const picklesFace = (t, extra) => Object.assign({ type: PICKLES.type, look: PICKLES.look, stage: 1, size: 100, shadow: false, mood: (t % 3) < 0.8 ? 'joy' : 'happy',
    hop: Math.max(0, Math.sin(t * 3)) * 4, blink: (t % 3.2) < 0.12, after: (c) => drawPaddle(c, 146, 118, 52, 0.35 + Math.sin(t * 2) * 0.08, PADDLE_PICKLES) }, jittery() ? { rot: shake(t, 0.04) } : null, extra || {});
  function chat(text, buttons, who) { // Pickles (or who: { name, face(t) }) says something, with buttons under it: [{ label, cls, on }]
    let stop = null; who = who || { name: PICKLES.name, face: picklesFace };
    DG.ui.modal({ cls: 'tn-adopt no-fit', dismissable: false,
      html: `<div class="tn-chat"><canvas class="tn-face" width="180" height="150" aria-hidden="true"></canvas><div class="tn-say"><b>${who.name}</b><p>${text}</p></div></div><div class="tn-body"><div class="tn-btns"></div></div>`,
      onOpen(el, close) {
        stop = DG.ui.previewLoop(el.querySelector('.tn-face'), (t) => who.face(t), 180, 150);
        const box = el.querySelector('.tn-btns');
        buttons.forEach((b) => { const be = document.createElement('button'); be.className = 'btn ' + (b.cls || 'primary'); be.innerHTML = b.label; be.onclick = () => { sfx('click'); close(); setTimeout(b.on, 230); }; box.appendChild(be); });
      }, onClose() { if (stop) stop(); } });
  }
  function fade(mid, done) { // to black, do mid(), back again
    const f = document.createElement('div'); f.className = 'tn-fade tn-fade-walk'; document.body.appendChild(f);
    requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add('on')));
    setTimeout(() => { mid(); setTimeout(() => { f.classList.remove('on'); setTimeout(() => { f.remove(); if (done) done(); }, 1150); }, 200); }, 1150);
  }

  /** Opens the court. opts.onExit(result) runs while the screen is black on the way back ('won', 'lost' or 'quit'). */
  function open(opts) {
    opts = opts || {};
    const p = DG.pet(), wired = jittery(); // wired: he's had your coffee, and it lasts this whole visit
    const wrap = document.createElement('div');
    wrap.className = 'pb-wrap';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:300;background:#7cc04f;touch-action:none;overflow:hidden;user-select:none;-webkit-user-select:none;';
    wrap.innerHTML = `<canvas style="position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none" aria-label="Pickleball court. Tap to drop the ball, swipe to hit it."></canvas>
      <button class="btn ghost pb-leave" style="position:absolute;left:10px;top:max(10px,env(safe-area-inset-top));z-index:2;padding:6px 12px;font-size:14px">✕ Leave</button>`;
    document.body.appendChild(wrap);
    const cv = wrap.querySelector('canvas'), ctx = cv.getContext('2d');

    /* ---------- layout: a court seen from behind your baseline ---------- */
    let W = 0, H = 0, cx = 0, nearY = 0, farY = 0, hz = 0, halfW = 0, hS = 0, bgR = null;
    const K = 1.6;
    const ASSET = (f) => (window.DG_ASSETS && window.DG_ASSETS[`img/park/${f}`]) || `img/park/${f}`;
    // the painted park behind the court: where its court sits in the picture (pixels), so the drawn court lands right on it
    const BG = { w: 924, h: 1563, cx: 461.5, near: 1249, far: 422, half: 373.5 };
    const NET = { w: 1946, h: 184, l: 32, r: 1914, ground: 176, top: 24 }; // the net picture: post centres, where it meets the court, the top of the tape
    const bgImg = new Image(), netImg = new Image();
    bgImg.onload = () => { scenery = null; }; bgImg.src = ASSET('pb_bg.webp'); netImg.src = ASSET('pb_net.webp');
    function resize() {
      const dpr = window.dgDpr ? window.dgDpr() : Math.min(2, window.devicePixelRatio || 1);
      W = wrap.clientWidth; H = wrap.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // fit the picture's width (taller screens get extra sky above and grass below); wider screens crop top and bottom
      const sc = H / W >= BG.h / BG.w ? W / BG.w : H / BG.h, ox = (W - BG.w * sc) / 2, oy = (H - BG.h * sc) * 0.55;
      bgR = { ox, oy, sc };
      cx = ox + BG.cx * sc; nearY = oy + BG.near * sc; farY = oy + BG.far * sc; halfW = BG.half * sc; hS = BG.h * sc * 0.32;
      hz = (farY * (1 + K) - nearY) / K;
      const netW = (2.2 * halfW) / (1 + K * 0.5); NET_H = (netW * ((NET.ground - NET.top) / (NET.r - NET.l)) * (1 + K * 0.5)) / hS;
      scenery = null;
    }
    let scenery = null;
    resize(); window.addEventListener('resize', resize);
    const P = (u, v, h) => { const d = 1 + K * v; return { x: cx + (u * halfW) / d, y: hz + (nearY - hz) / d - ((h || 0) * hS) / d, s: 1 / d }; };

    /* ---------- the match ---------- */
    const G = { score: [0, 0], server: 0, phase: 'intro', t: 0, phaseT: 0, rally: 0, shot: null, msg: '', msgT: 0, hint: '', streak: 0, best: 0 };
    const you = { u: 0.45, v: -0.06, tu: 0.45, tv: -0.06, swing: 0, side: 1, hop: 0, mood: 'happy', moodT: 0 };
    const opp = { u: -0.45, v: 1.06, tu: -0.45, tv: 1.06, swing: 0, side: 1, hop: 0, mood: 'happy', moodT: 0, say: '', sayT: 0 };
    const ball = { u: 0, v: 0, h: 0, show: false, spin: 0 };
    const pops = [], sparks = [], trail = [];
    let drop = null; // a serve drop in progress: { who, t0, u, v }

    const setPhase = (ph) => { G.phase = ph; G.phaseT = 0; };
    const say = (who, text, d) => { who.say = text; who.sayT = d || 1.6; };
    function popText(text, u, v, h, col, big) { const q = P(u, v, h); pops.push({ text, x: q.x, y: q.y, t: 0, col: col || '#fff', big: !!big }); }
    function burst(u, v, h, n, cols) { const q = P(u, v, h); for (let i = 0; i < n; i++) sparks.push({ x: q.x, y: q.y, vx: rand(-90, 90), vy: rand(-140, -30), t: 0, c: pick(cols) }); }

    /* ---------- shots: an arc to the bounce, then a lower hop on to where the other player hits it ---------- */
    function makeShot(by, from, B, pace, o) {
      o = o || {};
      const spin = o.spin || { side: 0, top: 0 }, top = spin.top;
      const D = { u: B.u - from.u, v: B.v - from.v }, dist = Math.hypot(D.u, D.v * 2.2), Dl = Math.hypot(D.u, D.v) || 0.01;
      // one gravity for every shot (topspin pulls it down harder, slice floats), so height and time always agree
      const g = GRAV * (1 + 0.35 * top);
      let T1, apex;
      if (o.apex != null) { apex = o.apex; T1 = clamp(Math.sqrt(8 * apex / g), 0.45, 1.5); } // a set height (dink, lob, smash, error) decides the time
      else {
        T1 = clamp(dist / pace, 0.5, 1.3); apex = g * T1 * T1 / 8;
        const kn = (0.5 - from.v) / (B.v - from.v); // make sure a good shot clears the net: if not, it has to go up (and so take longer)
        if (kn > 0 && kn < 1) { const need = (NET_H + 0.05 - from.h * (1 - kn)) / (4 * kn * (1 - kn)); if (apex < need) { apex = need; T1 = Math.sqrt(8 * apex / g); } }
      }
      // the bounce: about a third of the height it fell from, under the same gravity, carrying on a bit slower
      const apex2 = clamp(apex * 0.38, 0.09, 0.3) * (1 + 0.25 * top), T2 = Math.sqrt(8 * apex2 / g);
      const travel = o.L2 != null ? o.L2 / 0.65 : 0.7 * (Dl / T1) * T2 * (1 + 0.3 * top);
      const E = { u: B.u + (D.u / Dl) * travel + spin.side * 0.28, v: B.v + (D.v / Dl) * travel }; // sidespin kicks it sideways off the bounce
      const s = { by, from: { ...from }, B, E, T1, T2, apex, apex2, t0: G.t, serve: !!o.serve, pace, spin };
      s.tHit = s.t0 + T1 + 0.65 * T2;
      // into the net? (the height where the arc crosses v = 0.5)
      const k = (0.5 - from.v) / (B.v - from.v);
      s.net = k > 0 && k < 1 && lerp(from.h, 0, k) + 4 * apex * k * (1 - k) < NET_H;
      if (s.net) { s.netK = k; s.netAt = s.t0 + T1 * k; }
      s.H = ballAt(s, s.tHit);
      // out? (or, on a serve, outside the box across the diagonal)
      const half = by === 0 ? [0.5, 1] : [0, 0.5];
      s.out = !s.net && (Math.abs(B.u) > 1 || B.v < half[0] || B.v > half[1]);
      if (s.serve && !s.net) {
        const box = by === 0 ? [0.5 + KITCHEN, 1] : [0, 0.5 - KITCHEN], sideOk = Math.sign(B.u) === -Math.sign(from.u) || Math.abs(B.u) < 0.02;
        s.out = s.out || B.v < box[0] || B.v > box[1] || !sideOk;
      }
      s.resolved = false; s.swung = false;
      G.shot = s; ball.show = true; trail.length = 0;
      return s;
    }
    function ballAt(s, t) {
      const e = t - s.t0;
      if (s.net && e >= s.T1 * s.netK) { // it hits the net tape and drops back on the hitter's side
        const nu = lerp(s.from.u, s.B.u, s.netK), nh = Math.max(0, lerp(s.from.h, 0, s.netK) + 4 * s.apex * s.netK * (1 - s.netK));
        const f = Math.min(1, (e - s.T1 * s.netK) / 0.45), back = s.by === 0 ? -1 : 1;
        return { u: nu, v: 0.5 + back * (0.015 + f * 0.05), h: Math.max(0, nh * (1 - f * f) + (f > 0.7 ? 0.04 * Math.sin((f - 0.7) / 0.3 * Math.PI) : 0)) };
      }
      if (e < s.T1) { const k = e / s.T1; return { u: lerp(s.from.u, s.B.u, k) - s.spin.side * 0.2 * 4 * k * (1 - k), v: lerp(s.from.v, s.B.v, k), h: lerp(s.from.h, 0, k) + 4 * s.apex * k * (1 - k) }; }
      const k2 = (e - s.T1) / s.T2;
      if (k2 <= 1) return { u: lerp(s.B.u, s.E.u, k2), v: lerp(s.B.v, s.E.v, k2), h: 4 * s.apex2 * k2 * (1 - k2) };
      const x = k2 - 1, f = (x * 1.8) % 1; // rolling on, with little hops
      return { u: lerp(s.B.u, s.E.u, k2), v: lerp(s.B.v, s.E.v, k2), h: 4 * s.apex2 * 0.3 * Math.pow(0.5, Math.floor(x * 1.8)) * f * (1 - f) };
    }

    /* ---------- the players: where they head for an incoming ball ---------- */
    function sendYou(s) { // you shuffle so the ball arrives beside you, on the side it came in on
      if (s.net || s.out) { you.tu = clamp(you.u * 0.6, -0.6, 0.6); you.tv = -0.06; return; }
      const side = s.H.u < -0.75 ? -1 : 1; you.side = side; you.tu = clamp(s.H.u - side * 0.24, -1.2, 1.2); you.tv = clamp(s.H.v, -0.12, 0.4);
      // can you get there in time? (a little lunge at the end counts)
      const tLeft = s.tHit - G.t - 0.05, need = Math.max(Math.abs(you.tu - you.u), Math.abs(you.tv - you.v) / 0.8);
      s.reachGap = Math.max(0, need - YOU_SPEED * tLeft); // how far short you'll be
    }
    function sendOpp(s) {
      if (s.net || s.out) { opp.tu = clamp(opp.u * 0.6, -0.6, 0.6); opp.tv = 1.06; return; }
      const side = s.H.u >= opp.u ? 1 : -1; opp.side = side; opp.tu = clamp(s.H.u - side * 0.27, -1.15, 1.15); opp.tv = clamp(s.H.v, 0.62, 1.12);
    }

    /* ---------- serving ---------- */
    const serveSide = (who) => (G.score[who] % 2 === 0 ? 1 : -1) * (who === 0 ? 1 : -1); // even score: your right / Pickles' right (your left)
    function startServe() {
      G.shot = null; G.rally = 0; drop = null; trail.length = 0;
      you.swing = opp.swing = 0;
      if (G.server === 0) {
        you.u = you.tu = 0.45 * serveSide(0); you.v = you.tv = -0.06;
        opp.u = opp.tu = -0.45 * serveSide(0); opp.v = opp.tv = 1.06;
        ball.show = true; ball.u = you.u + 0.2; ball.v = you.v; ball.h = 0.42;
        G.hint = 'Tap to drop the ball'; setPhase('serve');
      } else {
        opp.u = opp.tu = 0.45 * serveSide(1); opp.v = opp.tv = 1.06;
        you.u = you.tu = -0.45 * serveSide(1); you.v = you.tv = -0.06;
        ball.show = true; ball.u = opp.u - 0.2; ball.v = opp.v; ball.h = 0.42;
        G.hint = 'Pickles is serving…'; setPhase('oppServe');
      }
    }
    // a dropped ball: falls, bounces once (best to hit near the top of that bounce), then bounces again
    const DROP_H = 0.42, GRAV = (2 * DROP_H) / (0.45 * 0.45), V_UP = GRAV * 0.45 * 0.55;
    function dropH(e) { if (e < 0.45) return DROP_H - 0.5 * GRAV * e * e; const s2 = e - 0.45, t2 = (2 * V_UP) / GRAV; if (s2 < t2) return V_UP * s2 - 0.5 * GRAV * s2 * s2; return 0; }
    const DROP_IDEAL = 0.45 + V_UP / GRAV, DROP_END = 0.45 + (2 * V_UP) / GRAV;

    /* ---------- hitting: how good was the timing? ---------- */
    function quality(off) { const a = Math.abs(off); return a < 0.075 ? 'perfect' : a < 0.15 ? 'great' : a < 0.24 ? 'ok' : a <= 0.34 ? 'poor' : null; }
    const QTXT = { perfect: ['PERFECT!', '#ffd84a'], great: ['Great!', '#9cf06a'], ok: ['Nice', '#ffffff'] };
    function feedback(q, off, u, v, h) {
      if (QTXT[q]) popText(QTXT[q][0], u, v, h + 0.25, QTXT[q][1], q === 'perfect');
      else popText(off < 0 ? 'Early!' : 'Late!', u, v, h + 0.25, '#ffb08a');
      if (q === 'perfect') { burst(u, v, h, 14, ['#ffd84a', '#fff', '#ffe98a']); you.mood = 'joy'; you.moodT = 1; }
    }
    /** Your shot: aim comes from the swipe's direction, depth from its speed, accuracy from the timing. */
    /** Your shot, straight from the swipe: speed is power, direction is aim, a steep flick puts topspin on it, a flat or
        downward swipe slices it, and a curved swipe bends it in the air (and off the bounce). Timing decides how clean it is. */
    function yourShot(q, off, sw, serve) {
      const from = { u: ball.u, v: ball.v, h: Math.max(0.12, ball.h) };
      const ang = clamp(Math.atan2(sw.dx, -sw.dy), -1.35, 1.35), vert = Math.cos(ang);
      let pw = clamp(sw.speed / (H * 0.0033), 0, 1.7);
      let top = clamp((vert - 0.8) / 0.2, 0, 1) * clamp(pw, 0, 1);
      if (vert < 0.6) top = -clamp((0.6 - vert) / 0.4, 0, 1);
      if (sw.dy > 0) { top = -1; pw *= 0.6; } // a downward chop
      const side = clamp(-sw.curve * 3.2 + Math.sin(ang) * 0.3, -1, 1);
      const err = { perfect: 0.04, great: 0.1, ok: 0.2, poor: 0.38 }[q];
      let tu, tv, pace, apex, dink = false;
      if (serve) {
        const box = -Math.sign(you.u || 1); // across the diagonal
        tu = box * 0.5 + Math.sin(ang) * 0.8; tv = 0.66 + pw * 0.26 - top * 0.08;
        pace = 0.95 + pw * 0.7 + Math.max(0, top) * 0.2;
      } else {
        tu = ball.u * 0.2 + Math.sin(ang) * 1.05; tv = 0.55 + pw * 0.33 - top * 0.12;
        pace = 1.0 + pw * 0.95 + Math.max(0, top) * 0.3 + Math.min(0, top) * 0.25;
        if (pw < 0.3) apex = 0.12 + pw * 0.4; // barely touched: probably the net
        else if (pw < 0.5) { dink = true; tv = rand(0.56, 0.63); pace = 1.2; apex = 0.28; popText('Dink!', from.u, from.v, from.h + 0.5, '#cfefff'); } // a soft drop over the net
      }
      pace += { perfect: 0.35, great: 0.18, ok: 0, poor: -0.1 }[q];
      tu += rand(-err, err); tv += rand(-err, err) * 0.35;
      if (q === 'poor') {
        if (off < 0) apex = (apex || 0.4) * 0.5; // early: flat, maybe into the net
        else { apex = 0.95; pace = 0.7; } // late: a pop-up
      }
      const s = makeShot(0, from, { u: tu, v: tv }, pace, { apex, serve, spin: { side, top } });
      s.q = q; s.popUp = q === 'poor' && off > 0; s.dink = dink; s.slice = top < -0.4; s.oppV = opp.v; // where Pickles was when you hit it
      // what you put on it
      const tags = [];
      if (pw > 1.3) tags.push(['POWER!', '#ff8a5c']);
      if (top > 0.5) tags.push(['Topspin', '#ffb347']); else if (top < -0.5) tags.push(['Slice', '#8fd0ff']);
      if (Math.abs(side) > 0.45) tags.push([side > 0 ? 'Curve ↷' : '↶ Curve', '#e2b8ff']);
      tags.forEach(([t, c], i) => setTimeout(() => popText(t, from.u + (i - (tags.length - 1) / 2) * 0.35, from.v, from.h + 0.05, c), 120 + i * 90));
      sendOpp(s); you.tu = clamp(you.u * 0.5, -0.5, 0.5); you.tv = -0.06;
      G.rally++;
    }
    function picklesShot(o) {
      o = o || {};
      const from = { u: ball.u, v: ball.v, h: Math.max(0.15, ball.h) };
      let tu = you.u > 0.1 ? rand(-0.85, -0.15) : you.u < -0.1 ? rand(0.15, 0.85) : rand(-0.85, 0.85);
      if (Math.random() < 0.3) tu = rand(-0.85, 0.85);
      let tv = rand(0.06, 0.32), pace = Math.min(2.7, 1.75 + G.rally * 0.06), apex, L2;
      const spin = Math.random() < 0.45 ? { side: rand(-0.7, 0.7), top: pick([-0.7, 0, 0.7]) } : { side: 0, top: 0 };
      if (o.serve) { tu = Math.sign(-opp.u) * rand(0.2, 0.8); tv = rand(0.06, 0.3); pace = 1.55; spin.side *= 0.5; }
      else if (o.smash && !wired) { pace = 3.1; apex = 0.22; tv = rand(0.1, 0.3); say(opp, 'Smash!', 1); }
      else if (!wired && Math.random() < 0.045 + (o.weak ? 0.045 : 0)) { // going for a winner, away from you (not with the coffee jitters)
        const away = you.u > 0 ? -1 : 1; tu = away * rand(0.82, 0.96);
        if (Math.random() < 0.6) { tv = rand(0.06, 0.18); pace = rand(2.8, 3.1); } else { tu = away * rand(0.9, 0.98); tv = rand(0.3, 0.38); pace = 2.6; apex = 0.2; L2 = 0.24; } // a deep drive or a sharp short angle
        spin.side = away * 0.5; say(opp, pick(['Hi-yah!', 'Try this!', 'Pickle power!']), 1);
      }
      else if (!o.serve && Math.random() < (o.hard ? 0.3 : 0.08)) { // a drive straight back at you: hard hitting gets a fast back-and-forth going
        tu = clamp(you.u + rand(-0.35, 0.35), -0.85, 0.85); tv = rand(0.1, 0.26); pace = rand(3.5, 4.1);
        if (!G.driveT || G.t - G.driveT > 4) say(opp, pick(['Ooh, fast one!', 'Bring it!', 'Zoom!']), 0.9); G.driveT = G.t;
      }
      else if (Math.random() < 0.18) { tv = rand(0.36, 0.44); pace = 1.05; apex = 0.3; L2 = 0.1; } // a sneaky dink
      if (o.error) { spin.top = 0; spin.side *= 0.5; } if (o.error === 'net') apex = 0.14;
      if (o.error === 'out') { if (Math.random() < 0.5) tu = Math.sign(tu || 1) * rand(1.08, 1.3); else tv = rand(-0.2, -0.06); }
      const s = makeShot(1, from, { u: tu, v: tv }, pace, { apex, L2, serve: o.serve, spin });
      opp.swing = 1; sfx('pop'); sendYou(s); opp.tu = clamp(-tu * 0.3, -0.4, 0.4); opp.tv = 1.06;
      G.rally++;
    }

    /* ---------- points ---------- */
    function point(winner, why) {
      if (G.phase === 'point' || G.phase === 'over') return;
      G.score[winner]++; G.server = winner; setPhase('point');
      G.msg = why; G.msgT = 1.6; G.hint = '';
      if (winner === 0) { sfx('coin'); you.hop = 1; you.mood = 'joy'; you.moodT = 1.4; opp.mood = 'sad'; opp.moodT = 1.2; say(opp, pick(['Aw, pickles!', 'Nice one!', 'Ooh, good shot!', 'Dill with it, Pickles…']), 1.6); }
      else { opp.hop = 1; opp.mood = 'joy'; opp.moodT = 1.4; say(opp, pick(['My point!', 'Hehe!', 'Gotcha!', 'Big dill!']), 1.4); }
    }

    /* ---------- input: tap to drop, swipe to hit ---------- */
    let pd = null; const finger = []; // the swipe so far, and a fading trail of it on screen
    cv.addEventListener('pointerdown', (e) => { if (DG.audio && DG.audio.unlock) DG.audio.unlock(); cv.setPointerCapture(e.pointerId); pd = { pts: [{ x: e.clientX, y: e.clientY, t: performance.now() }], done: false, len: 0 }; });
    cv.addEventListener('pointermove', (e) => {
      if (!pd || pd.done) return; const q = { x: e.clientX, y: e.clientY, t: performance.now() }, l = pd.pts[pd.pts.length - 1];
      pd.len += Math.hypot(q.x - l.x, q.y - l.y); pd.pts.push(q); finger.push({ x: q.x, y: q.y, t: 0 });
      if (pd.len > H * 0.3) { pd.done = true; swipe(readSwipe(pd.pts)); } // a long swipe hits as it goes
    });
    cv.addEventListener('pointerup', (e) => {
      if (!pd) return; const was = pd; pd = null; if (was.done) return;
      was.pts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      const a = was.pts[0], b = was.pts[was.pts.length - 1];
      if (Math.hypot(b.x - a.x, b.y - a.y) < 14) tap(); else swipe(readSwipe(was.pts));
    });
    cv.addEventListener('pointercancel', () => { pd = null; });
    /** speed (px/ms), direction, and how much it curved: the biggest sideways bulge from the straight line, + to the right */
    function readSwipe(pts) {
      const a = pts[0], b = pts[pts.length - 1], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      let bulge = 0; for (const q of pts) { const c = ((q.x - a.x) * dy - (q.y - a.y) * dx) / len; if (Math.abs(c) > Math.abs(bulge)) bulge = c; }
      const path = pts.reduce((acc, q, i) => acc + (i ? Math.hypot(q.x - pts[i - 1].x, q.y - pts[i - 1].y) : 0), 0);
      return { dx, dy, len, speed: path / Math.max(30, b.t - a.t), curve: clamp(-bulge / len, -0.5, 0.5) };
    }
    function tap() {
      if (G.phase === 'serve') { drop = { who: 0, t0: G.t }; setPhase('drop'); G.hint = 'Swipe up to serve!'; sfx('click'); }
      else if (G.phase === 'rally' && G.shot && G.shot.by === 1) { G.msg = 'Swipe to hit!'; G.msgT = 0.8; }
    }
    function swipe(sw) {
      if (G.phase === 'serve') { G.msg = 'Tap first to drop the ball'; G.msgT = 1; return; }
      if (G.phase === 'drop') {
        const e = G.t - drop.t0, off = e - DROP_IDEAL;
        if (off < -0.34) { G.msg = 'Let it fall a little…'; G.msgT = 0.8; return; }
        const q = quality(off) || 'poor';
        you.swing = 1; you.side = 1; sfx('pop'); feedback(q, off, ball.u, ball.v, ball.h);
        drop = null; setPhase('rally'); G.hint = ''; yourShot(q, off, sw, true);
        return;
      }
      if (G.phase !== 'rally' || !G.shot || G.shot.by !== 1 || G.shot.swung) return;
      const s = G.shot, off = G.t - s.tHit;
      if (s.net || s.out) { s.swung = true; you.swing = 1; return; } // his shot is going in the net or out: swinging at it can't keep the rally alive
      if (off < -0.34) { G.msg = 'Wait for it…'; G.msgT = 0.7; return; }
      if (off > 0.34) return;
      s.swung = true; you.swing = 1;
      if (s.reachGap > LUNGE) { sfx('squeak'); popText("Can't reach!", you.u, you.v, 0.5, '#ffd0c0'); return; } // a lunge that comes up short
      const q = quality(off); sfx('pop'); feedback(q, off, ball.u, ball.v, ball.h);
      if (q === 'perfect') { G.streak++; G.best = Math.max(G.best, G.streak); } else G.streak = 0;
      s.resolved = true; yourShot(q, off, sw, false);
    }

    /* ---------- each frame ---------- */
    function step(dt) {
      G.t += dt; G.phaseT += dt;
      for (const pl of [you, opp]) {
        const sp = pl === you ? YOU_SPEED : OPP_SPEED;
        const du = pl.tu - pl.u, dv = pl.tv - pl.v;
        pl.u += clamp(du, -sp * dt, sp * dt); pl.v += clamp(dv, -sp * 0.8 * dt, sp * 0.8 * dt);
        pl.moving = Math.abs(du) > 0.02 || Math.abs(dv) > 0.02;
        if (pl.swing > 0) pl.swing = Math.max(0, pl.swing - dt * 3.2);
        if (pl.hop > 0) pl.hop = Math.max(0, pl.hop - dt * 2.4);
        if (pl.moodT > 0) pl.moodT -= dt;
      }
      if (opp.sayT > 0) opp.sayT -= dt; if (G.msgT > 0) G.msgT -= dt;

      if (G.phase === 'serve') { ball.u = you.u + 0.2; ball.v = you.v; ball.h = DROP_H + Math.sin(G.t * 3) * 0.01; }
      else if (G.phase === 'drop') {
        const e = G.t - drop.t0; ball.u = you.u + 0.2; ball.v = you.v; ball.h = Math.max(0, dropH(e));
        if (e > DROP_END + 0.25) { G.msg = 'Missed it! Tap to drop it again'; G.msgT = 1.4; drop = null; setPhase('serve'); G.hint = 'Tap to drop the ball'; }
      } else if (G.phase === 'oppServe') {
        ball.u = opp.u - 0.2; ball.v = opp.v;
        if (G.phaseT < 1.1) ball.h = DROP_H; else ball.h = Math.max(0, dropH(G.phaseT - 1.1));
        if (G.phaseT >= 1.1 + DROP_IDEAL) { setPhase('rally'); G.hint = ''; picklesShot({ serve: true, error: Math.random() < (wired ? 0.28 : 0.05) ? 'net' : null }); }
      } else if (G.phase === 'rally' && G.shot) {
        const s = G.shot, b = ballAt(s, G.t); ball.u = b.u; ball.v = b.v; ball.h = b.h;
        trail.push({ u: b.u, v: b.v, h: b.h }); if (trail.length > 7) trail.shift();
        const bounced = G.t >= s.t0 + s.T1;
        if (!s.bounceFx && bounced && !s.net) { s.bounceFx = 1; const q = P(s.B.u, s.B.v); sparks.push({ x: q.x, y: q.y, ring: true, t: 0, c: '#fff' }); if (s.out) popText('Out!', s.B.u, s.B.v, 0.2, '#ffd0c0'); }
        if (s.net && !s.netFx && G.t >= s.netAt) { s.netFx = 1; popText('Net!', ball.u, 0.5, NET_H + 0.15, '#ffd0c0'); }
        const loser = s.by, winner = 1 - s.by;
        if (s.net && G.t >= s.netAt + 0.6) point(winner, s.serve ? 'Fault! Into the net' : 'Into the net!');
        else if (s.out && G.t >= s.t0 + s.T1 + 0.5) point(winner, s.serve ? 'Fault!' : 'Out!');
        else if (!s.net && !s.out) {
          if (s.by === 0 && !s.resolved && G.t >= s.tHit) {
            s.resolved = true;
            const reach = Math.abs(opp.u - opp.tu) < 0.2 && Math.abs(opp.v - opp.tv) < 0.26;
            let errChance = 0.05 + ({ perfect: 0.1, great: 0.05, ok: 0.015, poor: 0 }[s.q] || 0) + (Math.abs(s.B.u) > 0.78 ? 0.07 : 0) + (s.pace > 2.2 ? 0.05 : 0) + Math.abs(s.spin.side) * 0.06 + Math.max(0, s.spin.top) * 0.03 + Math.min(0.08, G.rally * 0.005);
            // a slice stays low and skids: awkward to dig out, and a wide one can beat him outright
            if (s.slice) { errChance += 0.1 * Math.min(1, -s.spin.top); if (Math.abs(s.B.u) > 0.65 && Math.random() < 0.18) s.beaten = 'slice'; }
            // a dink: from the back of the court he often can't get up in time, and even close in it's a low ball to lift
            if (s.dink) { errChance += 0.12; if (s.oppV > 0.85 && Math.random() < 0.42) s.beaten = 'dink'; else if (Math.random() < 0.1) s.beaten = 'dink'; }
            if (wired) errChance += 0.42; // shaky hands
            if (!reach || s.beaten || Math.random() < errChance * 0.4) { s.missed = true; s.why = reach ? 'err' : 'reach'; s.gap = [+(opp.u - opp.tu).toFixed(2), +(opp.v - opp.tv).toFixed(2)]; opp.swing = 1; opp.side = ball.u >= opp.u ? 1 : -1; say(opp, pick(s.beaten === 'dink' ? ['So short!', 'Sneaky!', 'Not the dink!'] : s.beaten === 'slice' ? ['It stayed so low!', 'Slippery!', 'Eek!'] : wired ? ['S-s-so shaky!', 'Too much c-coffee!', 'My paddle won\'t stay still!'] : ['Whoa!', 'Too fast!', 'Eek!']), 1); }
            else if (Math.random() < errChance * 0.6) picklesShot({ error: Math.random() < 0.5 ? 'net' : 'out' });
            else picklesShot({ smash: s.popUp, weak: s.q === 'poor' || s.q === 'ok' || s.pace < 1.35, hard: s.pace > 2.0 });
          }
          if (s.missed && G.t >= s.tHit + 0.45) point(0, s.beaten === 'dink' ? 'Drop shot winner! 🔥' : s.beaten === 'slice' ? 'Slice winner! 🔥' : G.rally > 1 && s.q === 'perfect' ? 'Winner! 🔥' : 'Your point!');
          if (s.by === 1 && G.t >= s.tHit + 0.36 && !s.resolved) { s.resolved = true; point(1, s.reachGap > LUNGE ? 'Winner from Pickles!' : s.swung ? 'Missed!' : 'Too slow!'); G.streak = 0; }
        }
      } else if (G.phase === 'point') {
        if (G.shot) { const b = ballAt(G.shot, G.t); ball.u = b.u; ball.v = b.v; ball.h = b.h; }
        if (G.phaseT > 1.7) {
          if (Math.max(G.score[0], G.score[1]) >= WIN_AT && Math.abs(G.score[0] - G.score[1]) >= 2) finish(); // win by 2
          else startServe();
        }
      }
      for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > 1.1) pops.splice(i, 1); }
      for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt; if (s.t > (s.ring ? 0.5 : 0.9)) { sparks.splice(i, 1); continue; } if (!s.ring) { s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; } }
    }

    /* ---------- drawing ---------- */
    function quad(pts, fill) { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    function line(u1, v1, u2, v2, w) { const a = P(u1, v1), b = P(u2, v2); ctx.lineWidth = w * (a.s + b.s) / 2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    function makeScenery() { // the park behind the court, drawn once per size
      const c = document.createElement('canvas'), dpr = window.dgDpr ? window.dgDpr() : 1; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      const x = c.getContext('2d'); x.scale(dpr, dpr);
      if (bgImg.complete && bgImg.naturalWidth) {
        const { ox, oy, sc } = bgR, bw = BG.w * sc, bh = BG.h * sc;
        if (oy > 0) { x.drawImage(bgImg, 300, 0, 40, 3, 0, 0, W, oy + 1); }       // more sky above: a clear patch of sky stretched across (the picture's top corners have bamboo in them)
        if (oy + bh < H) { x.drawImage(bgImg, 0, BG.h - 3, BG.w, 3, ox, oy + bh - 1, bw, H - oy - bh + 1); } // more grass below
        x.drawImage(bgImg, ox, oy, bw, bh);
      } else {
        const sky = x.createLinearGradient(0, 0, 0, farY); sky.addColorStop(0, '#8fd2ff'); sky.addColorStop(1, '#dff3ff'); x.fillStyle = sky; x.fillRect(0, 0, W, H); x.fillStyle = '#7cc04f'; x.fillRect(0, farY - 40, W, H);
      }
      const fillQ = (pts, f) => { x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y))); x.closePath(); x.fillStyle = f; x.fill(); };
      fillQ([P(-1.32, -0.6), P(1.32, -0.6), P(1.32, 1.18), P(-1.32, 1.18)], '#3f9d63');
      fillQ([P(-1, 0), P(1, 0), P(1, 1), P(-1, 1)], '#2f74d0');
      fillQ([P(-1, 0.5 - KITCHEN), P(1, 0.5 - KITCHEN), P(1, 0.5 + KITCHEN), P(-1, 0.5 + KITCHEN)], '#3b82dc');
      // lines
      x.strokeStyle = '#fff'; x.lineCap = 'round';
      const L = (u1, v1, u2, v2) => { const a = P(u1, v1), b = P(u2, v2); x.lineWidth = Math.max(1, 4.5 * (a.s + b.s) / 2); x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); };
      L(-1, 0, 1, 0); L(-1, 1, 1, 1); L(-1, 0, -1, 1); L(1, 0, 1, 1);
      L(-1, 0.5 - KITCHEN, 1, 0.5 - KITCHEN); L(-1, 0.5 + KITCHEN, 1, 0.5 + KITCHEN); L(0, 0, 0, 0.5 - KITCHEN); L(0, 0.5 + KITCHEN, 0, 1);
      return c;
    }
    function drawNet() {
      if (netImg.complete && netImg.naturalWidth) {
        const L = P(-1.1, 0.5), R = P(1.1, 0.5), k = (R.x - L.x) / (NET.r - NET.l);
        ctx.fillStyle = 'rgba(20,30,40,0.2)'; ctx.fillRect(L.x, L.y - 1, R.x - L.x, 4 * L.s);
        ctx.drawImage(netImg, L.x - NET.l * k, L.y - NET.ground * k, NET.w * k, NET.h * k);
        return;
      }
      const L = P(-1.1, 0.5), R = P(1.1, 0.5), Lt = P(-1.1, 0.5, NET_H), Rt = P(1.1, 0.5, NET_H);
      ctx.fillStyle = 'rgba(20,30,40,0.18)'; ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(R.x, R.y); ctx.lineTo(R.x, R.y + 4); ctx.lineTo(L.x, L.y + 4); ctx.fill();
      ctx.strokeStyle = 'rgba(25,30,40,0.55)'; ctx.lineWidth = 0.8;
      for (let i = 0; i <= 44; i++) { const u = -1.1 + (2.2 * i) / 44, a = P(u, 0.5), b = P(u, 0.5, NET_H); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      for (let j = 1; j < 5; j++) { const h = (NET_H * j) / 5, a = P(-1.1, 0.5, h), b = P(1.1, 0.5, h); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.2 * L.s; ctx.beginPath(); ctx.moveTo(Lt.x, Lt.y); ctx.lineTo(Rt.x, Rt.y); ctx.stroke();
      ctx.fillStyle = '#26323a'; for (const [b, t] of [[L, Lt], [R, Rt]]) ctx.fillRect(b.x - 3 * b.s, t.y - 4 * b.s, 6 * b.s, b.y - t.y + 4 * b.s);
    }
    function drawPlayer(pl, who) {
      const at = P(pl.u, pl.v), size = H * 0.11 * at.s, jit = who === 1 && wired;
      const base = jit ? { x: at.x + shake(G.t, size * 0.035), y: at.y, s: at.s } : at;
      ctx.fillStyle = 'rgba(20,40,60,0.25)'; ctx.beginPath(); ctx.ellipse(base.x, base.y + 1, size * 0.48, size * 0.12, 0, 0, TAU); ctx.fill();
      const hop = (pl.moving ? Math.abs(Math.sin(G.t * 12)) * 3 : 0) + (pl.hop > 0 ? Math.sin(pl.hop * Math.PI) * size * 0.3 : 0);
      const o = who === 0 ? { back: true, type: p.type, look: p.look, accessory: p.accessory === 'paddle' ? null : p.accessory, stage: DG.stageIndex ? DG.stageIndex() : 1, trait: DG.traitShown ? DG.traitShown(p) : null } : { type: PICKLES.type, look: PICKLES.look, stage: 1 };
      DG.draw.dumpling(ctx, Object.assign({ t: G.t, x: base.x, y: base.y, size, shadow: false, hop, flip: who === 0 ? pl.side < 0 : pl.side > 0, mood: pl.moodT > 0 ? pl.mood : 'happy', run: pl.moving ? G.t * 14 : null, blink: (G.t % 3.4) < 0.1 }, o));
      // the paddle: held out on the side of the swing, swept across on a hit
      const side = who === 0 ? pl.side : -pl.side, k = pl.swing > 0 ? Math.sin((1 - pl.swing) * Math.PI) : 0;
      const hx = base.x + side * size * 0.48, hy = base.y - size * 0.32 - hop;
      const ang = (jit ? shake(G.t + 0.4, 0.09) : 0) + side * (0.55 + Math.sin((1 - pl.swing) * Math.PI * 0.5) * (pl.swing > 0 ? 0 : 0) - k * 0.95); // sweeps forward beside the body, never across the face
      drawPaddle(ctx, hx + side * k * size * 0.12, hy - k * size * 0.12, size * 0.62, ang, who === 0 && p.accessory !== 'paddle' ? PADDLE_YOU : PADDLE_PICKLES);
    }
    function drawBall() {
      if (!ball.show) return;
      const g = P(ball.u, ball.v), q = P(ball.u, ball.v, ball.h), r = Math.max(2.5, H * 0.013 * q.s);
      for (let i = 0; i < trail.length - 1; i++) { const t = trail[i], tq = P(t.u, t.v, t.h); const sp = G.shot ? G.shot.spin : { top: 0 }, tc = sp.top > 0.4 ? '255,180,90' : sp.top < -0.4 ? '150,210,255' : '255,250,170'; ctx.fillStyle = `rgba(${tc},${(0.1 + i * 0.05).toFixed(2)})`; ctx.beginPath(); ctx.arc(tq.x, tq.y, r * (0.4 + i * 0.08), 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(10,30,60,0.3)'; ctx.beginPath(); ctx.ellipse(g.x, g.y, r * (1.1 - Math.min(0.5, ball.h)), r * 0.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f4e23c'; ctx.strokeStyle = '#b8a01a'; ctx.lineWidth = Math.max(0.6, r * 0.12); ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c9b020'; ball.spin += 0.2 + (G.shot ? Math.abs(G.shot.spin.top) + Math.abs(G.shot.spin.side) : 0) * 0.35;
      for (let i = 0; i < 5; i++) { const a = ball.spin + (i * TAU) / 5; ctx.beginPath(); ctx.arc(q.x + Math.cos(a) * r * 0.55, q.y + Math.sin(a) * r * 0.55, r * 0.17, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(q.x - r * 0.35, q.y - r * 0.4, r * 0.25, 0, TAU); ctx.fill();
    }
    /** the timing guide: a ring that closes in on the ball, glowing when it's time to swing, and an arrow showing which way */
    function drawGuide() {
      let off = null, side = 1;
      if (G.phase === 'rally' && G.shot && G.shot.by === 1 && !G.shot.swung && !G.shot.net && !G.shot.out) { off = G.t - G.shot.tHit; if (G.t < G.shot.t0 + G.shot.T1 * 0.6) off = null; }
      if (G.phase === 'drop' && drop) { off = G.t - drop.t0 - DROP_IDEAL; side = 1; }
      if (off == null || off > 0.34) return;
      const q = P(ball.u, ball.v, ball.h), r = Math.max(2.5, H * 0.013 * q.s), close = clamp(-off / 0.7, 0, 1), now = Math.abs(off) < 0.075;
      ctx.strokeStyle = now ? '#7dff6a' : `rgba(255,255,255,${(0.45 + (1 - close) * 0.4).toFixed(2)})`; ctx.lineWidth = now ? 3.5 : 2;
      ctx.beginPath(); ctx.arc(q.x, q.y, r * (1.6 + close * 7), 0, TAU); ctx.stroke();
      // the swipe arrow, on the side to swipe from
      const a = clamp(1 - Math.abs(off + 0.1) / 0.6, 0, 1); if (a <= 0) return;
      const bx = W * 0.82, by = H * 0.88;
      ctx.save(); ctx.globalAlpha = a * 0.85; ctx.translate(bx, by); ctx.rotate(-0.5);
      ctx.fillStyle = now ? '#7dff6a' : '#ffffff'; ctx.strokeStyle = 'rgba(30,60,30,0.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-34, 6); ctx.lineTo(14, -14); ctx.lineTo(10, -26); ctx.lineTo(40, -12); ctx.lineTo(18, 12); ctx.lineTo(16, 0); ctx.lineTo(-30, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.font = '700 15px Fredoka, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(now ? 'NOW!' : 'Swipe!', bx, by + 34); ctx.globalAlpha = 1;
    }
    function drawFinger(dt) {
      if (finger.length < 2) { finger.length = 0; return; }
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let i = 1; i < finger.length; i++) { const a = finger[i - 1], b = finger[i], k = 1 - b.t / 0.35; if (k <= 0) continue; ctx.strokeStyle = `rgba(255,255,255,${(0.7 * k).toFixed(2)})`; ctx.lineWidth = 2 + 8 * k; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      for (const f of finger) f.t += dt; while (finger.length && finger[0].t > 0.35) finger.shift();
    }
    function drawHud() {
      // the score, with a ball by whoever serves
      const w = Math.min(W - 120, 250), x0 = cx - w / 2 + 30, y0 = Math.max(10, H * 0.015) + 4;
      ctx.fillStyle = 'rgba(255,250,240,0.95)'; rr(ctx, x0, y0, w, 44, 22); ctx.fill(); ctx.strokeStyle = '#ecd2ae'; ctx.lineWidth = 2; ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillStyle = '#5a3a22';
      ctx.font = '600 11px Fredoka, sans-serif'; ctx.fillText('YOU', x0 + w * 0.22, y0 + 15); ctx.fillText('PICKLES', x0 + w * 0.78, y0 + 15);
      ctx.font = '700 22px Fredoka, sans-serif'; ctx.fillText(G.score[0], x0 + w * 0.22, y0 + 38); ctx.fillText(G.score[1], x0 + w * 0.78, y0 + 38);
      ctx.font = '600 10px Fredoka, sans-serif'; ctx.fillStyle = '#b08a64'; ctx.fillText(Math.max(G.score[0], G.score[1]) >= WIN_AT - 1 && Math.abs(G.score[0] - G.score[1]) < 2 ? 'win by 2!' : `first to ${WIN_AT}`, x0 + w / 2, y0 + 27);
      const sx = x0 + w * (G.server === 0 ? 0.36 : 0.64); ctx.fillStyle = '#f4e23c'; ctx.strokeStyle = '#b8a01a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(sx, y0 + 32, 4, 0, TAU); ctx.fill(); ctx.stroke();
      if (G.streak >= 2) { ctx.font = '700 12px Fredoka, sans-serif'; ctx.fillStyle = '#ffd84a'; ctx.fillText(`🔥 ${G.streak} perfect in a row`, cx, y0 + 62); }
      // big messages and the hint line
      if (G.msgT > 0 && G.msg) {
        const a = Math.min(1, G.msgT * 3), y = H * 0.47;
        ctx.globalAlpha = a; ctx.font = '700 26px Fredoka, sans-serif'; const tw = ctx.measureText(G.msg).width + 36;
        ctx.fillStyle = 'rgba(40,30,60,0.55)'; rr(ctx, cx - tw / 2, y - 26, tw, 40, 20); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillText(G.msg, cx, y + 3); ctx.globalAlpha = 1;
      }
      if (G.hint) {
        ctx.font = '700 16px Fredoka, sans-serif'; const tw = ctx.measureText(G.hint).width + 28, y = H - Math.max(26, H * 0.04);
        ctx.fillStyle = 'rgba(255,250,240,0.92)'; rr(ctx, cx - tw / 2, y - 20, tw, 30, 15); ctx.fill();
        ctx.fillStyle = '#5a3a22'; ctx.fillText(G.hint, cx, y + 1);
      }
      for (const pp of pops) {
        const k = pp.t / 1.1; ctx.globalAlpha = 1 - k * k; ctx.font = `800 ${pp.big ? 26 : 18}px Fredoka, sans-serif`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,30,60,0.6)';
        const y = pp.y - k * 40; ctx.strokeText(pp.text, pp.x, y); ctx.fillStyle = pp.col; ctx.fillText(pp.text, pp.x, y); ctx.globalAlpha = 1;
      }
      if (opp.sayT > 0) { const q = P(opp.u, opp.v), top = q.y - H * 0.11 * q.s - 16; ctx.font = '600 12px Fredoka, sans-serif'; const tw = ctx.measureText(opp.say).width + 16; ctx.globalAlpha = Math.min(1, opp.sayT * 3); ctx.fillStyle = 'rgba(255,255,255,0.96)'; rr(ctx, q.x - tw / 2, top - 20, tw, 22, 10); ctx.fill(); ctx.beginPath(); ctx.moveTo(q.x - 5, top + 1); ctx.lineTo(q.x + 5, top + 1); ctx.lineTo(q.x, top + 7); ctx.fill(); ctx.fillStyle = '#5a3a22'; ctx.fillText(opp.say, q.x, top - 5); ctx.globalAlpha = 1; }
    }
    function draw() {
      if (!scenery || scenery.w !== W || scenery.h !== H) { scenery = { c: makeScenery(), w: W, h: H }; }
      ctx.drawImage(scenery.c, 0, 0, W, H);
      for (const s of sparks) if (s.ring) { const k = s.t / 0.5; ctx.strokeStyle = `rgba(255,255,255,${(0.8 * (1 - k)).toFixed(2)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(s.x, s.y, 4 + k * 22, (4 + k * 22) * 0.35, 0, 0, TAU); ctx.stroke(); }
      // far to near: Pickles, the net, you; the ball slots in by how far away it is
      const items = [{ v: opp.v, d: () => drawPlayer(opp, 1) }, { v: 0.5, d: drawNet }, { v: you.v, d: () => drawPlayer(you, 0) }, { v: ball.v + (ball.v > 0.5 ? 0.001 : -0.001), d: drawBall }];
      items.sort((a, b) => b.v - a.v).forEach((it) => it.d());
      drawGuide(); drawFinger(1 / 60);
      for (const s of sparks) if (!s.ring) { ctx.globalAlpha = 1 - s.t / 0.9; ctx.fillStyle = s.c; ctx.fillRect(s.x - 2, s.y - 2, 4, 4); ctx.globalAlpha = 1; }
      drawHud();
    }
    let raf = 0, last = performance.now(), alive = true;
    function frame(now) { if (!alive) return; if (now - last < (G.phase === 'intro' || G.phase === 'over' ? 95 : 15)) { raf = requestAnimationFrame(frame); return; } const dt = Math.min(0.05, (now - last) / 1000); last = now; if (G.phase !== 'intro' && G.phase !== 'over') step(dt); else G.t += dt; draw(); raf = requestAnimationFrame(frame); }
    raf = requestAnimationFrame(frame);

    /* ---------- start, finish and leaving ---------- */
    function begin() { G.score = [0, 0]; G.server = 0; G.streak = 0; startServe(); }
    function finish() {
      setPhase('over'); G.hint = ''; ball.show = false;
      const won = G.score[0] > G.score[1];
      if (won) { DG.state.coins = (DG.state.coins || 0) + 3; if (DG.addNeeds) DG.addNeeds({ happiness: 8 }); you.mood = 'joy'; you.moodT = 99; opp.mood = 'sad'; opp.moodT = 99; sfx('coin'); }
      else if (DG.addNeeds) DG.addNeeds({ happiness: 3 });
      if (DG.save) DG.save();
      const best = G.best >= 3 ? ` You hit ${G.best} perfect shots in a row!` : '';
      const shutout = won && G.score[1] === 0;
      if (shutout && !hasPaddle()) { DG.state.inventory.accessories.push('paddle'); if (DG.save) DG.save(); }
      if (shutout) {
        setTimeout(() => chat(`“${G.score[0]}–0! Wow, you pickled me, you're amazing! Here's my spare paddle, it's an honour for you to use it.”<br><b>🏓 You won Pickles' Spare Paddle!</b> Hold it from the Closet. (And here's 3 coins too!)${best}`,
          [{ label: '🏓 Play again', on: () => begin() }, { label: 'Back to the park', cls: 'ghost', on: () => leave('won') }]), 900);
        return;
      }
      setTimeout(() => chat(won ? `“${G.score[0]}–${G.score[1]}! You beat me! That was a big dill. Here's 3 coins!”${best}` : `“${G.score[1]}–${G.score[0]}, good game! You're getting better every rally.”${best}`,
        [{ label: '🏓 Play again', on: () => begin() }, { label: 'Back to the park', cls: 'ghost', on: () => leave(won ? 'won' : 'lost') }]), 900);
    }
    let leaving = false;
    function leave(result) {
      if (leaving) return; leaving = true;
      fade(() => { alive = false; cancelAnimationFrame(raf); window.removeEventListener('resize', resize); wrap.remove(); if (opts.onExit) opts.onExit(result); });
    }
    wrap.querySelector('.pb-leave').addEventListener('click', () => { sfx('click'); leave(G.phase === 'over' ? (G.score[0] > G.score[1] ? 'won' : 'lost') : 'quit'); });
    // how to play, then the first serve
    setTimeout(() => { if (!alive) return; if (DG.howToSeen('pickleball')) begin(); else DG.howTo('pickleball', begin); }, 1300);
    DG.Pickleball._test = { G, you, opp, ball, swipe, tap, get shot() { return G.shot; }, leave };
  }

  DG.Pickleball = { open, chat, drawPaddle, PICKLES, picklesFace, fade, jittery, shake, giveCoffee };
})(window.DG);

/* My Pet Dumpling: Footy with Messy on the park pitch. 4-a-side (a goalie and three outfielders each, in a 2-1), 2 minutes.
   You play up front with Pip, Momo at the back, Moss in goal. Messy and Crumb up front, Sprout at the back, and Bun in goal.
   Pitch space: x runs across (-HW..HW), y runs down the pitch (0 = Messy's goal line at the top, L = your goal line
   at the bottom), z is height. You attack up the screen. Everything is drawn in code: any draw* function can be
   swapped for art later. */
(function (DG) {
  const TAU = Math.PI * 2;
  const HW = 15, L = 58, GOAL_W = 8, GOAL_H = 2.3, GOAL_D = 1.6, BOX_W = 17, BOX_D = 6.9, CIRCLE_R = 4.4, GAME_T = 120;
  const GRAV = 26, SIZE = 2.7, TILT = 0.8;
  const SPD = { you: 8.7, mate: 7.2, opp: 7.0, gk: 7.2 };
  const TEAM_COL = ['#3b82f6', '#ff7a3d'];
  const MESSY = { name: 'Messy', type: 'gyoza', look: { color: 'choco', eyes: 'wide', cheeks: 'freckles' } };
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const sfx = (n) => { try { DG.audio.play(n); } catch (e) { /* no sound */ } };
  const hyp = Math.hypot;
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  /* The ground picture: it covers this rectangle of pitch space (x across, y down the pitch), squashed to TILT
     vertically, at ART.px pixels per unit. A replacement picture must keep the same size and line up the same. */
  const ART = { x0: -20, x1: 20, y0: -8, y1: L + 8, px: 50 }; // 2000 x 2960 pixels
  /* Where the pitch sits in a ground picture. Rows: row = r0 + a*y + b*y*y (so the far end can be squashed, as in a
     painting with perspective); across a row, x runs evenly from the left touchline (l0, sloping ls per row) to the
     right one (x0r, sloping rs). painted: the picture has its own goals; overlays are the goal frames cut out of it,
     drawn over anyone standing behind them (sortY is where each one stands). */
  const PAINTED = { key: 'fb_pitch.webp', w: 1351, h: 2000, r0: 205, a: 23.966, b: 0.043401, l0: 196.4, ls: -0.0567, x0r: 1153.4, rs: 0.0586, painted: true,
    overlays: [{ key: 'fb_goal_top.png', x: 528, y: 84, w: 304, h: 132, sortY: 0 }, { key: 'fb_goal_bottom.png', x: 490, y: 1640, w: 376, h: 166, sortY: L }] };
  const DRAWN = { w: 2000, h: 2960, r0: -ART.y0 * ART.px * TILT, a: ART.px * TILT, b: 0, l0: (-HW - ART.x0) * ART.px, ls: 0, x0r: (HW - ART.x0) * ART.px, rs: 0, painted: false, overlays: [] };
  const asset = (k) => window.DG_ASSETS && window.DG_ASSETS['img/park/' + k];
  function paintPitch(c) { // in pitch units
    c.fillStyle = '#5aa047'; c.fillRect(ART.x0, ART.y0, ART.x1 - ART.x0, ART.y1 - ART.y0);
    // flowers and bushes outside the boards
    for (let i = 0; i < 70; i++) { const x = (((i * 7919) % 100) / 100) * 56 - 28, y = (((i * 104729) % 100) / 100) * (L + 30) - 15; if (Math.abs(x) < HW + 2 && y > -4 && y < L + 4) continue; c.fillStyle = i % 3 ? '#4c8f3c' : '#3f7f34'; c.beginPath(); c.ellipse(x, y, 2.2, 1.6, 0, 0, TAU); c.fill(); c.fillStyle = ['#ffd1e0', '#fff3a6', '#ffffff', '#c8b6ff'][i % 4]; c.beginPath(); c.arc(x + 0.6, y - 0.4, 0.28, 0, TAU); c.fill(); }
    // the grass, mown in stripes
    for (let y = -3; y < L + 3; y += 4) { c.fillStyle = ((y + 3) / 4) % 2 ? '#62b552' : '#6cc15b'; c.fillRect(-HW - 1.2, y, 2 * HW + 2.4, 4); }
    // lines
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 0.18;
    c.strokeRect(-HW, 0, 2 * HW, L);
    c.beginPath(); c.moveTo(-HW, L / 2); c.lineTo(HW, L / 2); c.stroke();
    c.beginPath(); c.arc(0, L / 2, CIRCLE_R, 0, TAU); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, L / 2, 0.3, 0, TAU); c.fill();
    c.strokeRect(-BOX_W / 2, 0, BOX_W, BOX_D); c.strokeRect(-BOX_W / 2, L - BOX_D, BOX_W, BOX_D);
    c.beginPath(); c.arc(0, BOX_D, 2.4, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); c.beginPath(); c.arc(0, L - BOX_D, 2.4, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke();
    c.beginPath(); c.arc(0, 4.3, 0.22, 0, TAU); c.arc(0, L - 4.3, 0.22, 0, TAU); c.fill();
  }
  /** The ground as a picture at ART size (a data URL); with guide, marked up to show where things line up. */
  function pitchTemplate(guide) {
    const k = ART.px, cw = Math.round((ART.x1 - ART.x0) * k), ch = Math.round((ART.y1 - ART.y0) * k * TILT);
    const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d');
    g.save(); g.scale(k, k * TILT); g.translate(-ART.x0, -ART.y0); paintPitch(g);
    if (guide) {
      g.fillStyle = 'rgba(255,40,40,0.45)'; for (const y of [-GOAL_D, L]) g.fillRect(-GOAL_W / 2, y, GOAL_W, GOAL_D); // the goals stand here (drawn by the game)
      g.strokeStyle = 'rgba(255,230,0,0.95)'; g.lineWidth = 0.12; g.setLineDash([0.6, 0.4]); g.strokeRect(-HW, 0, 2 * HW, L); // where the ball and players can go (the touchlines)
      g.strokeStyle = 'rgba(0,200,255,0.9)'; g.strokeRect(-HW - 1.5, -7.5, 2 * HW + 3, L + 14); g.setLineDash([]); // the most a phone screen ever shows
    }
    g.restore();
    if (guide) {
      g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.fillStyle = '#fff';
      const T = (t, x, y) => { g.strokeText(t, x, y); g.fillText(t, x, y); };
      const px = (x) => (x - ART.x0) * k, py = (y) => (y - ART.y0) * k * TILT;
      T('GOAL (drawn by the game: posts + net)', px(0), py(-GOAL_D) - 14); T('GOAL (drawn by the game: posts + net)', px(0), py(L + GOAL_D) + 40);
      T('yellow dashes = touchlines: the ball and players stay inside', px(0), py(L / 2) - 120); T('blue dashes = the furthest a phone screen ever shows', px(0), py(L / 2) + 160);
      T(`${cw} x ${ch} px  \u00b7  ${k} px per metre across, ${k * TILT} down`, px(0), ch - 30);
    }
    return c.toDataURL('image/png');
  }

  /** Messy's mud: splotches over a gyoza drawn at (x, y) with this size (call after drawing the dumpling). */
  function drawMud(c, x, y, size, flip, back) {
    const u = size / 2, s = flip ? -1 : 1;
    c.save(); c.translate(x, y); c.scale(s, 1);
    c.fillStyle = 'rgba(110,70,35,0.55)';
    const blob = (bx, by, r, k) => { c.beginPath(); c.ellipse(bx * u, by * u, r * u, r * u * (k || 0.75), 0.4, 0, TAU); c.fill(); };
    blob(-0.62, -0.22, 0.14); blob(-0.45, -0.12, 0.07); blob(0.58, -0.16, 0.1); blob(0.7, -0.3, 0.05);
    if (!back) { blob(0.32, -0.38, 0.06, 1); } else { blob(0.05, -0.5, 0.12); blob(-0.2, -0.65, 0.06); }
    c.fillStyle = 'rgba(90,150,60,0.5)'; blob(0.12, -0.1, 0.09, 0.5); // a grass stain
    c.fillStyle = '#6dbb45'; c.beginPath(); c.ellipse(-0.18 * u, -0.86 * u, 0.13 * u, 0.06 * u, -0.5, 0, TAU); c.fill(); // a leaf stuck on top
    c.strokeStyle = '#4e8f2e'; c.lineWidth = Math.max(0.6, u * 0.03); c.beginPath(); c.moveTo(-0.29 * u, -0.8 * u); c.lineTo(-0.08 * u, -0.92 * u); c.stroke();
    c.restore();
  }
  function drawBallAt(c, x, y, r, spin) {
    c.fillStyle = '#fff'; c.strokeStyle = '#333'; c.lineWidth = Math.max(0.7, r * 0.12); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#2b2b2b';
    for (let i = 0; i < 5; i++) { const a = (spin || 0) + (i * TAU) / 5; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, r * 0.32, 0, TAU); c.fill(); }
    c.beginPath(); c.arc(x, y, r * 0.34, 0, TAU); c.fill(); c.restore();
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.4, r * 0.25, 0, TAU); c.fill();
  }
  /** Messy's face for a chat box (a previewLoop option set): muddy, with a ball doing keepy-uppies. */
  const messyFace = (t, extra) => {
    const hop = Math.max(0, Math.sin(t * 3)) * 4, b = Math.abs(Math.sin(t * 4.2));
    return Object.assign({ type: MESSY.type, look: MESSY.look, stage: 1, size: 100, shadow: false, mood: (t % 3) < 0.8 ? 'joy' : 'happy', hop, blink: (t % 3.4) < 0.12,
      after: (c) => { drawMud(c, 90, 128 - hop, 100, false, false); drawBallAt(c, 152, 128 - 8 - b * 40, 11, t * 3); } }, extra || {});
  };
  const chat = (text, buttons) => DG.Pickleball.chat(text, buttons, { name: MESSY.name, face: messyFace });

  /** Opens the pitch. opts.onExit(result) runs while the screen is black on the way back ('won', 'lost', 'draw' or 'quit'). */
  function open(opts) {
    opts = opts || {};
    const pet = DG.pet();
    const wrap = document.createElement('div');
    wrap.className = 'fb-wrap';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:300;background:#4f9a3e;touch-action:none;overflow:hidden;user-select:none;-webkit-user-select:none;';
    wrap.innerHTML = `<canvas style="position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none" aria-label="Footy pitch. Hold to press, swipe to slide tackle; on the ball drag your dumpling to dribble and swipe to pass or shoot."></canvas>
      <button class="btn ghost fb-leave" style="position:absolute;left:10px;top:max(10px,env(safe-area-inset-top));z-index:2;padding:6px 12px;font-size:14px">✕ Leave</button>`;
    document.body.appendChild(wrap);
    const cv = wrap.querySelector('canvas'), ctx = cv.getContext('2d');

    /* ---------- layout: the ground picture, scrolled and zoomed to follow the play ---------- */
    let W = 0, H = 0, Z = 1, dpr = 1, groundCache = null; // groundCache: the picture already scaled to the screen
    const geo = asset(PAINTED.key) ? PAINTED : DRAWN;
    const ground = new Image(); ground.src = geo === PAINTED ? asset(PAINTED.key) : pitchTemplate(false);
    const overlays = geo.overlays.map((o) => Object.assign({ img: Object.assign(new Image(), { src: asset(o.key) || '' }) }, o));
    const rowOf = (y) => geo.r0 + geo.a * y + geo.b * y * y;
    function img(x, y) { const r = rowOf(y), l = geo.l0 + geo.ls * (r - geo.r0), rt = geo.x0r + geo.rs * (r - geo.r0), sx = (rt - l) / (2 * HW); return { c: l + (x + HW) * sx, r, sx }; }
    const cam = { x: 0, y: L / 2 }, camI = { x: 0, y: 0 };
    function resize() {
      dpr = window.dgDpr ? window.dgDpr() : Math.min(DG.PARK_GAP > 20 ? 1.5 : 2, window.devicePixelRatio || 1); groundCache = null;
      W = wrap.clientWidth; H = wrap.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // about 23 metres across on a phone (the pitch is wider, so it scrolls sideways a little too), never showing past the picture
      Z = Math.max(Math.min(W / 23, H / 24) / img(0, L / 2).sx, W / geo.w, H / geo.h);
      placeCam(); // straight away, so the intro (before play starts moving the camera) looks at the pitch, not the picture's corner
    }
    resize(); window.addEventListener('resize', resize);
    /** pitch (x, y, height z) to the screen; s is how many screen pixels a metre is just there */
    function P(x, y, z) { const q = img(x, y); return { x: (q.c - camI.x) * Z + W / 2, y: (q.r - (z || 0) * q.sx - camI.y) * Z + H / 2, s: q.sx * Z }; }
    /** a direction on the screen (pixels) at a spot on the pitch, as a direction on the pitch */
    function toPitchDir(sdx, sdy, at) { const q = img(at.x, at.y), sy = (geo.a + 2 * geo.b * at.y) * Z; return { x: sdx / (q.sx * Z), y: sdy / sy }; }

    /* ---------- the teams ---------- */
    const mk = (team, role, name, type, look, extra) => Object.assign({ team, role, name, type, look, x: 0, y: 0, vx: 0, vy: 0, wx: 0, wy: 0, fx: 0, fy: team ? 1 : -1,
      slideT: 0, sdx: 0, sdy: 0, downT: 0, noTouch: 0, kickT: 0, holdT: 0, think: 0, pressing: false, say: '', sayT: 0, mood: 'happy', moodT: 0, hop: 0, ph: rand(0, 6), dive: 0 }, extra || {});
    const you = mk(0, 'out', pet.name || 'You', pet.type, pet.look, { me: true, accessory: pet.accessory });
    const mate = mk(0, 'out', 'Pip', 'bao', { color: 'pink', eyes: 'sparkle', cheeks: 'hearts' });
    const gk0 = mk(0, 'gk', 'Moss', 'soup', { color: 'matcha', eyes: 'dot', cheeks: 'freckles' });
    const messy = mk(1, 'out', 'Messy', MESSY.type, MESSY.look, { messy: true });
    const crumb = mk(1, 'out', 'Crumb', 'gyoza', { color: 'mango', eyes: 'round', cheeks: 'blush' });
    const momo = mk(0, 'out', 'Momo', 'soup', { color: 'peach', eyes: 'round', cheeks: 'blush' });
    const sprout = mk(1, 'out', 'Sprout', 'gyoza', { color: 'forest', eyes: 'dot', cheeks: 'freckles' });
    // where each outfielder plays in a 2-1: x across the pitch, and F (up front) or B (the one at the back)
    you.slot = { x: -5.5, line: 'F' }; mate.slot = { x: 5.5, line: 'F' }; momo.slot = { x: 0, line: 'B' };
    messy.slot = { x: 5.5, line: 'F' }; crumb.slot = { x: -5.5, line: 'F' }; sprout.slot = { x: 0, line: 'B' };
    const gk1 = mk(1, 'gk', 'Bun', 'bao', { color: 'sesame', eyes: 'sleepy', cheeks: 'blush' });
    const players = [you, mate, momo, gk0, messy, crumb, sprout, gk1];
    const outs = (team) => (team ? [messy, crumb, sprout] : [you, mate, momo]);
    const keeper = (team) => (team ? gk1 : gk0);
    const goalY = (team) => (team ? L : 0); // where this team is shooting
    const ownGoalY = (team) => (team ? 0 : L);
    const ball = { x: 0, y: L / 2, z: 0, vx: 0, vy: 0, vz: 0, owner: null, last: null, spin: 0, shot: null, pass: null };

    const G = { phase: 'intro', t: 0, phaseT: 0, time: GAME_T, score: [0, 0], kickoff: 0, msg: '', msgT: 0, big: false, shots: [0, 0] };
    const pops = [], sparks = [];
    const setPhase = (ph) => { G.phase = ph; G.phaseT = 0; };
    const say = (p, text, d) => { p.say = text; p.sayT = d || 1.5; };
    const mood = (p, m, d) => { p.mood = m; p.moodT = d || 1.2; };
    const popText = (text, x, y, z, col, big) => pops.push({ text, x, y, z: z || 0, t: 0, col: col || '#fff', big: !!big });
    const message = (text, d, big) => { G.msg = text; G.msgT = d || 1.4; G.big = !!big; };

    function kickoff(team) {
      G.kickoff = team; ball.owner = null; ball.shot = ball.pass = null; ball.vx = ball.vy = ball.vz = 0; ball.z = 0; ball.x = 0; ball.y = L / 2;
      const m = L / 2, place = (p, x, y) => { p.x = x; p.y = y; p.vx = p.vy = 0; p.slideT = p.downT = p.noTouch = p.dive = 0; p.pressing = false; p.holdT = 0; p.fx = 0; p.fy = p.team ? 1 : -1; };
      place(gk0, 0, L - 1.6); place(gk1, 0, 1.6);
      for (const t of [0, 1]) for (const p of outs(t)) { const D = p.slot.line === 'B' ? 13 : 24.5; place(p, p.slot.x, t ? D : L - D); } // everyone in shape in their own half
      if (team === 0) { place(you, 0, m + 0.9); ball.owner = you; }
      else { place(messy, 0, m - 0.9); ball.owner = messy; messy.think = 0.8; }
      ball.last = ball.owner; setPhase('kickoff'); message('Kick off!', 1.1);
    }

    /** the ball went out: whoever takes it stands by it with it at their feet, and play waits a moment */
    function restart(kind, team, x, y) {
      ball.vx = ball.vy = ball.vz = 0; ball.z = 0; ball.shot = ball.pass = null;
      const taker = kind === 'goalkick' ? keeper(team) : outs(team).reduce((a, q) => (hyp(q.x - x, q.y - y) < hyp(a.x - x, a.y - y) ? a : q));
      const inX = -Math.sign(x) || 0, inY = y < L / 2 ? 1 : -1; // which way is back into the pitch
      if (kind === 'kickin') { taker.x = x - inX * 0.6; taker.y = y; taker.fx = inX; taker.fy = 0; }
      else if (kind === 'corner') { taker.x = x - inX * 0.5; taker.y = y - inY * 0.6; const d = hyp(inX, inY); taker.fx = inX / d; taker.fy = inY / d; }
      else { taker.x = x; taker.y = y; taker.fx = 0; taker.fy = inY; }
      for (const p of players) { p.vx = p.vy = 0; p.slideT = 0; if (p !== taker && hyp(p.x - x, p.y - y) < 3) { const d = hyp(p.x - x, p.y - y) || 1; p.x += ((p.x - x) / d) * (3 - d) + inX * 0.5; p.y += ((p.y - y) / d) * (3 - d); } }
      ball.owner = taker; ball.last = taker; taker.holdT = 0; taker.think = 0.3; taker.noTouch = 0; taker.lastFlip = taker.fx < 0;
      updateBall(0); setPhase('restart'); sfx('click');
      message({ kickin: 'Kick-in!', corner: 'Corner!', goalkick: 'Goal kick' }[kind] + (taker.me ? ' Your ball' : ''), 1.1);
    }

    /* ---------- the ball ---------- */
    function kickBall(by, dx, dy, speed, lift, kind, target) {
      const d = hyp(dx, dy) || 1; dx /= d; dy /= d;
      ball.owner = null; ball.vx = dx * speed; ball.vy = dy * speed; ball.vz = lift || 0; ball.z = Math.max(ball.z, 0.05);
      ball.last = by; by.noTouch = 0.35; by.kickT = 0.28; by.fx = dx; by.fy = dy; ball.pass = kind === 'pass' ? { to: target } : null; ball.shot = null;
      sfx('pop');
      if (kind === 'shot') { G.shots[by.team]++; planSave(by.team); }
    }
    /** Where a shot crosses the goal line, and whether the keeper gets to it (decided once, when it's struck). */
    function planSave(team) {
      const gy = goalY(team), gk = keeper(1 - team), vy = ball.vy;
      if ((gy - ball.y) * vy <= 0) return;
      const t = (gy - ball.y) / vy, cx = ball.x + ball.vx * t;
      let zl = ball.z + ball.vz * t - (GRAV * t * t) / 2; if (zl < 0) zl = Math.abs(zl) * 0.15;
      const onTarget = Math.abs(cx) < GOAL_W / 2 && zl < GOAL_H;
      const sp = hyp(ball.vx, ball.vy), reach = Math.abs(cx - gk.x) - (SPD.gk * 1.1 * Math.max(0, t - 0.12) + 2.2);
      let p = reach > 0 ? 0.05 : clamp(1.3 - sp / 38 - Math.max(0, Math.abs(cx - gk.x) - 1) * 0.1 - (Math.abs(cx) > GOAL_W / 2 - 0.8 ? 0.14 : 0) - (zl > 1.4 ? 0.08 : 0) - (t < 0.45 ? 0.15 : 0), 0.12, 0.92); // hard, low in the corner, or from close in: harder to save
      if (gk.downT > 0 || ball.owner) p = 0.02;
      if (gk.team === 1) p = Math.min(0.95, p + 0.2); // Bun is a bit sharper than he looks
      ball.shot = { team, cx, t0: G.t, t, onTarget, save: onTarget && Math.random() < p, catchIt: sp < 17 && zl < 1.6, gk };
    }
    function updateBall(dt) {
      if (ball.owner) {
        const o = ball.owner;
        if (o.role === 'gk') { ball.x = o.x + o.fx * 0.5; ball.y = o.y + 0.05; ball.z = 1.0; ball.vx = o.vx; ball.vy = o.vy; ball.vz = 0; return; }
        // at the front foot, nudged out to the side so it peeks out past the body, with little touches as they run
        const sp = hyp(o.vx, o.vy), touch = 0.75 + 0.22 * Math.sin(G.t * 11) * Math.min(1, sp / 5), side = (o.lastFlip ? -1 : 1) * 1.3 * Math.max(0, -o.fy);
        ball.x = o.x + o.fx * touch + side; ball.y = o.y + o.fy * touch * 0.8 + Math.max(0, -o.fy) * 0.35; ball.z = 0; ball.vx = o.vx; ball.vy = o.vy; ball.vz = 0; ball.spin += sp * dt * 0.8;
        return;
      }
      if (ball.vz || ball.z > 0) { ball.vz -= GRAV * dt; ball.z += ball.vz * dt; if (ball.z <= 0) { ball.z = 0; ball.vz = ball.vz < -3 ? -ball.vz * 0.45 : 0; } }
      const px = ball.x, py = ball.y;
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      const f = Math.exp(-dt * (ball.z > 0.05 ? 0.15 : 1.15)); ball.vx *= f; ball.vy *= f;
      const sp = hyp(ball.vx, ball.vy); if (sp < 0.25 && ball.z === 0) { ball.vx = ball.vy = 0; }
      ball.spin += sp * dt * 0.8;
      if (sp < 3) ball.pass = null;
      // over a touchline: a kick-in to the other side
      if (Math.abs(ball.x) > HW + 0.4 && G.phase === 'play') { const t = ball.last ? 1 - ball.last.team : 0; return restart('kickin', t, Math.sign(ball.x) * HW, clamp(ball.y, 1, L - 1)); }
      for (const team of [0, 1]) {
        const gy = goalY(team), crossed = team === 0 ? py >= 0 && ball.y < 0 : py <= L && ball.y > L;
        if (!crossed) continue;
        const inMouth = Math.abs(ball.x) < GOAL_W / 2 - 0.15 && ball.z < GOAL_H - 0.1;
        if (inMouth && G.phase === 'play') { goal(team); return; }
        if (Math.abs(Math.abs(ball.x) - GOAL_W / 2) < 0.35 && ball.z < GOAL_H) { ball.vy *= -0.7; ball.vx += Math.sign(ball.x) * 2.5; ball.y = gy; popText('Post!', ball.x, gy, 1.5, '#ffe9a8'); sfx('click'); ball.shot = null; }
        else if (Math.abs(ball.x) < GOAL_W / 2 && Math.abs(ball.z - GOAL_H) < 0.3) { ball.vy *= -0.6; ball.vz = -Math.abs(ball.vz) * 0.5; ball.y = gy; popText('Crossbar!', ball.x, gy, 2.4, '#ffe9a8'); sfx('click'); ball.shot = null; }
      }
      // a goal: the net stops it
      if (G.phase === 'goal') { if (ball.y < -GOAL_D + 0.3) { ball.y = -GOAL_D + 0.3; ball.vy *= -0.2; } if (ball.y > L + GOAL_D - 0.3) { ball.y = L + GOAL_D - 0.3; ball.vy *= -0.2; } ball.x = clamp(ball.x, -GOAL_W / 2 + 0.3, GOAL_W / 2 - 0.3); }
      // over a goal line but not in: a goal kick if the attackers put it out, a corner if the defenders did
      else if (G.phase === 'play' && (ball.y < -0.5 || ball.y > L + 0.5)) {
        const top = ball.y < 0, attackers = top ? 0 : 1, last = ball.last ? ball.last.team : attackers;
        if (last === attackers) return restart('goalkick', 1 - attackers, 0, top ? 2.5 : L - 2.5);
        return restart('corner', attackers, Math.sign(ball.x || 1) * (HW - 0.3), top ? 0.3 : L - 0.3);
      }
      if (ball.shot && (G.t - ball.shot.t0 > ball.shot.t + 0.6 || sp < 4)) ball.shot = null;
    }

    /* ---------- winning the ball ---------- */
    function takeBall(p, how) {
      const old = ball.owner;
      ball.owner = p; ball.last = p; ball.pass = null; ball.shot = null; p.holdT = 0; p.think = rand(0.15, 0.35);
      if (old && old !== p) { old.noTouch = 0.7; if (old.team !== p.team) { mood(old, 'sad', 0.8); if (p.me) { popText(how || 'Won it!', p.x, p.y, 3.2, '#bff0c0'); sfx('coin'); } else if (old.me) { popText('Tackled!', old.x, old.y, 3.2, '#ffd0c0'); if (p.messy) say(p, pick(['Mine now!', 'Hehe, muddy hands!', 'Gotcha!']), 1.2); } } }
    }
    function possession(dt) {
      for (const p of players) if (p.noTouch > 0) p.noTouch -= dt;
      // slide tackles reach the ball first
      for (const p of players) {
        if (p.slideT <= 0 || p.slideHit) continue;
        if (hyp(ball.x - p.x, ball.y - p.y) < 1.35 && ball.z < 1) {
          p.slideHit = true;
          const o = ball.owner;
          if (o && o.role === 'gk') continue;
          if (o) { o.downT = 0.45; mood(o, 'dizzy', 0.6); }
          ball.owner = null; ball.vx = p.sdx * 7 + rand(-1, 1); ball.vy = p.sdy * 7 + rand(-1, 1); ball.vz = 1.5; ball.last = p; ball.pass = ball.shot = null;
          sfx('pop'); popText(p.me ? 'Slide tackle!' : 'Slide!', p.x, p.y, 3, p.me ? '#bff0c0' : '#ffd0c0');
          if (o && o.me) say(p, pick(['Whoosh!', 'Muddy slide!', 'Splat!']), 1);
        }
      }
      if (ball.owner) {
        const o = ball.owner;
        if (o.role === 'gk') return;
        // someone pressing right on the ball can nick it; dribbling quickly makes that harder, and they can't reach round your back
        for (const q of players) {
          if (q.team === o.team || q.role === 'gk' || !q.pressing || q.downT > 0 || q.slideT > 0) continue;
          if (hyp(ball.x - q.x, ball.y - q.y) > 1.15) continue;
          const rate = (q.me ? 1.15 : q.team === 0 ? 0.75 : q.messy ? 1.2 : 1.0) * (hyp(o.vx, o.vy) > 4.5 ? 0.7 : 1);
          if (Math.random() < rate * dt) { takeBall(q, 'Won it!'); return; }
        }
        return;
      }
      // a loose ball goes to whoever gets to it first
      let best = null, bd = 9;
      for (const p of players) {
        if (p.downT > 0 || p.noTouch > 0 || p.slideT > 0) continue;
        const gk = p.role === 'gk', d = hyp(ball.x - p.x, ball.y - p.y);
        const saving = gk && ball.shot && ball.shot.gk === p && ball.shot.save;
        if (d > (saving ? 2.1 : gk ? 1.35 : 1.0) || ball.z > (gk ? 3.1 : 1.0)) continue; // keepers reach up high, and stretch for a save
        if (gk && ball.shot && ball.shot.gk === p && !ball.shot.save) continue; // beaten
        if (d < bd) { bd = d; best = p; }
      }
      if (!best) return;
      const sp = hyp(ball.vx, ball.vy);
      if (best.role === 'gk') {
        if (sp > 17 && !(ball.shot && ball.shot.catchIt)) { // a parry
          const s = Math.sign(ball.x - best.x) || 1; ball.vx = s * rand(5, 9); ball.vy = -ball.vy * 0.3; ball.vz = 3; ball.last = best; best.noTouch = 0.5; ball.shot = null;
          sfx('click'); popText('Saved!', best.x, best.y, 3, '#ffffff', true); saveTalk(best); return;
        }
        const wasShot = ball.shot; takeBall(best); best.holdT = 0; if (wasShot) { popText('Saved!', best.x, best.y, 3, '#ffffff', true); saveTalk(best); } return;
      }
      if (sp > 20 && Math.random() < 0.5) { ball.vx *= -0.3; ball.vy *= -0.3; ball.vz = 2; best.noTouch = 0.3; return; } // too hot to handle
      takeBall(best);
    }
    function saveTalk(gk) {
      mood(gk, 'joy', 1); gk.hop = 1;
      if (gk.team === 1) { say(messy, pick(['Great save, Bun!', 'Phew!', 'Nice one, Bun!']), 1.4); mood(you, 'sad', 0.8); }
      else say(mate, pick(['Go Moss!', 'Saved it!', 'Wow, Moss!']), 1.3);
    }

    /* ---------- goals ---------- */
    function goal(team) {
      G.score[team]++; G.lastGoal = team; setPhase('goal'); ball.shot = ball.pass = null; ball.vx *= 0.2; ball.vy *= 0.2;
      const scorer = ball.last && ball.last.team === team ? ball.last : null;
      message(scorer && scorer.me ? 'GOAL!!! ⚽' : team === 0 ? 'GOAL! ⚽' : `${scorer ? scorer.name : 'Messy'} scores!`, 2.2, true);
      for (const p of players) if (p.team === team) { mood(p, 'joy', 2); p.hop = 1; } else mood(p, 'sad', 1.6);
      if (team === 0) { sfx('coin'); say(messy, pick(['Aw, mud and bother!', 'Nice goal!', 'Ooh, you got me!', 'Lucky kick!']), 1.8); for (let i = 0; i < 40; i++) sparks.push({ x: ball.x, y: ball.y, z: 1, vx: rand(-6, 6), vy: rand(-3, 3), vz: rand(4, 11), t: 0, c: pick(['#ffd84a', '#ff7aa8', '#7fd8ff', '#9be58a', '#fff']) }); }
      else { sfx('squeak'); say(messy, pick(['GOOOAL! 🎉', 'Get in!', 'Muddy magic!', 'Yesss!']), 1.8); }
    }

    /* ---------- you: a joystick under the left thumb, swipes with the right ---------- */
    const input = { stick: null, press: false }; // stick: { ax, ay, dx, dy } in screen pixels
    let pd = null, stickId = null; const finger = [];
    const JR = 52; // the joystick's reach in pixels
    const stickHome = () => ({ x: 26 + JR + Math.max(0, (W - 700) * 0.1), y: H - 30 - JR - Math.max(0, H * 0.04) });
    const inStickZone = (q) => q.x < W * 0.5 && q.y > H * 0.42;
    cv.addEventListener('pointerdown', (e) => {
      if (DG.audio && DG.audio.unlock) DG.audio.unlock(); cv.setPointerCapture(e.pointerId);
      const q = { x: e.clientX, y: e.clientY, t: performance.now() };
      if (stickId === null && inStickZone(q)) { stickId = e.pointerId; input.stick = { ax: q.x, ay: q.y, dx: 0, dy: 0 }; return; } // the stick starts wherever the thumb lands
      if (pd) return;
      pd = { id: e.pointerId, pts: [q], len: 0, moved: false, t0: q.t, done: false };
    });
    cv.addEventListener('pointermove', (e) => {
      if (e.pointerId === stickId && input.stick) { input.stick.dx = e.clientX - input.stick.ax; input.stick.dy = e.clientY - input.stick.ay; return; }
      if (!pd || pd.id !== e.pointerId || pd.done) return; const q = { x: e.clientX, y: e.clientY, t: performance.now() }, l = pd.pts[pd.pts.length - 1];
      pd.len += hyp(q.x - l.x, q.y - l.y); pd.pts.push(q);
      if (hyp(q.x - pd.pts[0].x, q.y - pd.pts[0].y) > 14) pd.moved = true;
      finger.push({ x: q.x, y: q.y, t: 0 });
      if (pd.len > Math.min(W, H) * 0.7) { pd.done = true; swipe(pd.pts); } // a really long swipe goes as it is
    });
    const endPointer = (e, cancel) => {
      if (e && e.pointerId === stickId) { stickId = null; input.stick = null; return; }
      if (!pd || (e && pd.id !== e.pointerId)) return; const was = pd; pd = null;
      if (was.done || cancel) return;
      if (e) was.pts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      const a = was.pts[0], b = was.pts[was.pts.length - 1];
      if (hyp(b.x - a.x, b.y - a.y) >= 24) swipe(was.pts);
    };
    cv.addEventListener('pointerup', (e) => endPointer(e));
    cv.addEventListener('pointercancel', (e) => endPointer(e, true));
    const pressing = () => input.press || !!(pd && !pd.moved && performance.now() - pd.t0 > 110);

    /** what a swipe on the ball would do right now: a pass to a teammate, a shot, or a kick into space */
    function readKick(sdx, sdy, len) {
      const pd0 = toPitchDir(sdx, sdy, ball); let dx = pd0.x, dy = pd0.y; const d = hyp(dx, dy) || 1; dx /= d; dy /= d;
      const power = clamp(len / (Math.min(W, H) * 0.45), 0.1, 1.25);
      let best = null, ba = 0.4;
      for (const m of players) {
        if (m.team !== 0 || m === you) continue;
        if (m.role === 'gk' && ball.y < L - 22) continue;
        const lx = m.x + m.vx * 0.35, ly = m.y + m.vy * 0.35, a = Math.abs(Math.atan2(dx * (ly - ball.y) - dy * (lx - ball.x), dx * (lx - ball.x) + dy * (ly - ball.y)));
        if (a < ba && hyp(lx - ball.x, ly - ball.y) < 34) { ba = a; best = { m, lx, ly }; }
      }
      let shot = null;
      if (dy < -0.2 && ball.y < 34) { const t = ball.y / -dy, cx = ball.x + dx * t; if (Math.abs(cx) < GOAL_W / 2 + 3) shot = { cx }; }
      if (best && (!shot || ba < 0.2)) return { kind: 'pass', dx, dy, power, to: best };
      if (shot) return { kind: 'shot', dx, dy, power, cx: shot.cx };
      return { kind: 'space', dx, dy, power };
    }
    function swipe(pts) {
      if (G.phase !== 'play' && G.phase !== 'kickoff') return;
      const a = pts[0], b = pts[pts.length - 1], sdx = b.x - a.x, sdy = b.y - a.y;
      let len = 0; for (let i = 1; i < pts.length; i++) len += hyp(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      if (G.phase === 'kickoff' || G.phase === 'restart') return;
      if (ball.owner === you) youKick(readKick(sdx, sdy, len));
      else { const q = toPitchDir(sdx, sdy, you); slide(you, q.x, q.y); }
    }
    function youKick(k) {
      const p = k.power;
      if (k.kind === 'pass') {
        const m = k.to.m, D = hyp(k.to.lx - ball.x, k.to.ly - ball.y);
        const speed = clamp(6 + D * 0.95, 8, 23) * (0.8 + 0.3 * p), lift = D > 15 && p > 0.8 ? D * 0.32 : 0;
        kickBall(you, k.to.lx - ball.x, k.to.ly - ball.y, speed, lift, 'pass', m);
        popText(lift ? 'Long ball!' : 'Pass!', you.x, you.y, 3.2, '#d8ecff');
      } else if (k.kind === 'shot') {
        const over = Math.max(0, p - 1), err = rand(-1, 1) * (0.04 + over * 0.7), c = Math.cos(err), s = Math.sin(err);
        const dx = k.dx * c - k.dy * s, dy = k.dx * s + k.dy * c;
        const speed = 11 + Math.min(p, 1) * 17 + over * 6, lift = p > 0.75 ? 1.2 + (p - 0.75) * 10 : p * 1.6;
        kickBall(you, dx, dy, speed, lift, 'shot');
        popText(p > 0.85 ? 'POWER SHOT!' : 'Shot!', you.x, you.y, 3.2, p > 0.85 ? '#ff9a6a' : '#fff');
      } else {
        kickBall(you, k.dx, k.dy, 8 + Math.min(p, 1.1) * 13, p > 0.85 ? 5 : 0.6, 'space');
      }
    }
    function slide(p, dx, dy) {
      if (p.slideT > 0 || p.downT > 0 || ball.owner === p) return;
      const d = hyp(dx, dy) || 1; p.sdx = dx / d; p.sdy = dy / d; p.slideT = 0.5; p.slideHit = false; p.fx = p.sdx; p.fy = p.sdy; sfx('squeak');
      for (let i = 0; i < 8; i++) sparks.push({ x: p.x, y: p.y, z: 0.2, vx: -p.sdx * rand(1, 4) + rand(-1, 1), vy: -p.sdy * rand(1, 4) + rand(-1, 1), vz: rand(1, 3), t: 0, c: pick(['#8a6a3a', '#6d9a3c', '#a8854f']), dust: true });
    }

    /* ---------- everyone's thinking ---------- */
    function intercept(p, spd) { // where p can meet the ball
      let tx = ball.x, ty = ball.y;
      if (!ball.owner) for (let i = 0; i < 3; i++) { const t = hyp(tx - p.x, ty - p.y) / spd, k = 1.15, f = (1 - Math.exp(-k * t)) / k; tx = clamp(ball.x + ball.vx * f, -HW, HW); ty = clamp(ball.y + ball.vy * f, 0, L); }
      return { x: tx, y: ty };
    }
    function moveTo(p, x, y, spd) { const dx = x - p.x, dy = y - p.y, d = hyp(dx, dy); if (d < 0.25) { p.wx = p.wy = 0; return; } const s = Math.min(spd, d * 4); p.wx = (dx / d) * s; p.wy = (dy / d) * s; }
    const depth = (team, y) => (team ? y : L - y); // how far up from their own goal line
    const fromDepth = (team, D) => (team ? D : L - D);
    /** where p should stand in the team's shape: the whole 2-2 slides with the ball, spreads out with it and tucks in without it */
    function formSpot(p) {
      const owner = ball.owner, attacking = owner ? owner.team === p.team : ball.last ? ball.last.team === p.team : false, Db = depth(p.team, ball.y);
      const D = p.slot.line === 'B' ? (attacking ? clamp(Db - 10, 9, 30) : clamp(Db - 9, 4.5, 22)) : (attacking ? clamp(Db + 5, 17, L - 8) : clamp(Db - 1, 13, 36));
      const x = clamp(p.slot.x * (attacking ? 1.35 : 0.85) + ball.x * 0.35, -HW + 1.5, HW - 1.5);
      return { x, y: fromDepth(p.team, D) };
    }
    function goalSide(p, x, y, k) { const gy = ownGoalY(p.team), dx = 0 - x, dy = gy - y, d = hyp(dx, dy) || 1; return { x: x + (dx / d) * k, y: y + (dy / d) * k }; }
    /** each frame, who on each team goes for the ball (one), who covers behind them (one), and everyone else holds their shape */
    const plan = { 0: {}, 1: {} };
    function planTeams() {
      for (const team of [0, 1]) {
        const pl = plan[team] = { chase: null, cover: null, spots: new Map() };
        const outs_ = outs(team), ai = outs_.filter((p) => !p.me && p.downT <= 0 && p.slideT <= 0), dist = (p) => hyp(ball.x - p.x, ball.y - p.y);
        const owner = ball.owner, theirs = owner && owner.team !== team, loose = !owner;
        const youOnIt = team === 0 && (you.pressing || (input.stick && dist(you) < 6) || ball.owner === you);
        if (loose && ball.pass && ball.pass.to && ball.pass.to.team === team) pl.chase = ball.pass.to.me ? null : ball.pass.to;
        else if ((loose || theirs) && !(owner && owner.role === 'gk')) {
          const sorted = ai.slice().sort((a, b) => dist(a) - dist(b));
          if (!(youOnIt && dist(you) <= dist(sorted[0] || you) + 2)) pl.chase = sorted[0] || null;
          if (theirs) pl.cover = sorted.find((p) => p !== pl.chase && p.slot.line === 'B') || null;
        }
        // shape for the rest, marking whoever's nearest their spot when defending, and kept apart from each other
        for (const p of ai) {
          if (p === pl.chase || p === owner) continue;
          let t = formSpot(p);
          if (p === pl.cover) t = goalSide(p, ball.x, ball.y, 4.5);
          else if (theirs) { const f = nearestFoe(p, t.x, t.y); if (f.q && f.d < 7) { const g = goalSide(p, f.q.x, f.q.y, 2.2); t = { x: lerp(t.x, g.x, 0.6), y: lerp(t.y, g.y, 0.6) }; } }
          pl.spots.set(p, t);
        }
        const list = [...pl.spots.entries()];
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
          const a = list[i][1], b = list[j][1], dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy);
          if (d < 5.5) { const k = (5.5 - d) / 2 / (d || 1); a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; }
        }
      }
    }
    /** the best teammate for p to pass to right now (open, up the pitch, a clear lane), or null */
    function bestPass(p) {
      const att = p.team ? 1 : -1; let best = null, bs = -1e9;
      for (const m of outs(p.team)) {
        if (m === p) continue;
        const lx = m.x + m.vx * 0.4, ly = m.y + m.vy * 0.4, D = hyp(lx - ball.x, ly - ball.y);
        if (D < 4 || D > 24) continue;
        let blocked = false;
        for (const f of players) { if (f.team === p.team) continue; const ux = (lx - ball.x) / D, uy = (ly - ball.y) / D, t = (f.x - ball.x) * ux + (f.y - ball.y) * uy; if (t > 1 && t < D - 1 && Math.abs((f.x - ball.x) * uy - (f.y - ball.y) * ux) < 1.4) { blocked = true; break; } }
        if (blocked) continue;
        const open = Math.min(6, nearestFoe(m, m.x, m.y).d), gain = (ly - p.y) * att;
        const sc = open + gain * 0.3 + (m.me ? 2 : 0) - (D > 18 ? 1.5 : 0);
        if (sc > bs) { bs = sc; best = { m, lx, ly, D, gain, open }; }
      }
      return best;
    }
    function nearestFoe(p, x, y) { let b = null, bd = 99; for (const q of players) if (q.team !== p.team && q.role !== 'gk') { const d = hyp(q.x - (x ?? p.x), q.y - (y ?? p.y)); if (d < bd) { bd = d; b = q; } } return { q: b, d: bd }; }

    function thinkYou() {
      you.pressing = false;
      if (you.slideT > 0 || you.downT > 0) return;
      const st = input.stick, mag = st ? Math.min(1, hyp(st.dx, st.dy) / JR) : 0;
      if (mag > 0.15) { // you go where the stick points: full tilt is a sprint
        const q = toPitchDir(st.dx, st.dy, you), dx = q.x, dy = q.y, d = hyp(dx, dy), spd = SPD.you * (0.35 + 0.65 * mag) * (ball.owner === you ? 0.94 : 1);
        you.wx = (dx / d) * spd; you.wy = (dy / d) * spd;
        if (ball.owner && ball.owner.team === 1 && hyp(ball.x - you.x, ball.y - you.y) < 1.8) you.pressing = true; // running into them is a tackle
        return;
      }
      if (ball.owner === you) { you.wx = you.wy = 0; return; }
      if (pressing()) { you.pressing = true; const t = ball.owner ? { x: ball.x, y: ball.y } : intercept(you, SPD.you); moveTo(you, t.x, t.y, SPD.you); return; }
      if (!ball.owner && ball.pass && ball.pass.to === you) { const t = intercept(you, SPD.you * 0.9); moveTo(you, t.x, t.y, SPD.you); return; } // you step in to take a pass
      you.wx = you.wy = 0;
    }
    function thinkOut(p, dt) {
      p.pressing = false;
      if (p.slideT > 0 || p.downT > 0) return;
      const spd = p.team ? SPD.opp * (p.messy ? 1.0 : 0.97) : SPD.mate, att = p.team ? 1 : -1, gy = goalY(p.team);
      if (ball.owner === p) {
        p.think -= dt;
        const foe = nearestFoe(p), dGoal = hyp(p.x, p.y - gy);
        if (p.think <= 0) {
          p.think = rand(0.25, 0.45);
          const gk = keeper(1 - p.team);
          if (dGoal < (p.team ? 12 : 11.5) && (Math.random() < (p.team ? 0.42 : 0.35) || foe.d < 2.0)) { // shoot, away from the keeper
            const ax = (gk.x > 0 ? -1 : 1) * rand(0.6, GOAL_W / 2 - 0.3) + rand(-0.4, 0.4), dx = ax - ball.x, dy = gy - ball.y;
            kickBall(p, dx, dy, rand(17.5, 24.5), rand(0.6, 3), 'shot'); if (p.messy) say(p, pick(['Muddy rocket!', 'Take that!', 'Shooot!']), 1); return;
          }
          const bp = bestPass(p), back = p.slot.line === 'B';
          // under pressure, pass if there's anyone; otherwise pass now and then, more readily from the back and to someone further up
          const want = foe.d < 2.8 ? 0.8 : back ? 0.55 : bp && bp.m.me ? 0.4 : bp && bp.gain > 3 ? 0.3 : 0.12;
          if (bp && Math.random() < want) {
            kickBall(p, bp.lx - ball.x + rand(-0.4, 0.4), bp.ly - ball.y + rand(-0.4, 0.4), clamp(6 + bp.D * 0.95, 8, 21), bp.D > 16 ? bp.D * 0.3 : 0, 'pass', bp.m);
            if (bp.m.me) popText(`${p.name} passes to you!`, p.x, p.y, 3, '#d8ecff'); return;
          }
        }
        // dribble up the pitch, edging away from whoever is closest
        let dx = -p.x * 0.15, dy = att; if (foe.q && foe.d < 4) { const ax = p.x - foe.q.x, ay = p.y - foe.q.y, ad = hyp(ax, ay) || 1; dx += (ax / ad) * 0.9 * (1 - foe.d / 4) * 1.6; dy += (ay / ad) * 0.3; }
        const d = hyp(dx, dy) || 1, s = spd * (p.team ? 0.9 : 0.8); p.wx = (dx / d) * s; p.wy = (dy / d) * s; return;
      }
      const pl = plan[p.team];
      if (pl.chase === p) {
        const o = ball.owner;
        if (!o) { const t = intercept(p, spd); moveTo(p, t.x, t.y, spd); p.pressing = true; return; }
        p.pressing = true; moveTo(p, ball.x, ball.y, spd);
        const d = hyp(o.x - p.x, o.y - p.y), slideRate = p.messy ? 0.45 : p.team ? 0.22 : 0.12;
        if (d > 1.6 && d < 3.2 && Math.random() < slideRate * dt) slide(p, ball.x - p.x + o.vx * 0.2, ball.y - p.y + o.vy * 0.2);
        return;
      }
      const t = pl.spots.get(p) || formSpot(p), far = hyp(t.x - p.x, t.y - p.y);
      moveTo(p, t.x, t.y, spd * (far > 6 ? 0.9 : 0.7)); // jog back into shape, a bit quicker if well out of it
    }
    function thinkGk(g, dt) {
      g.pressing = false; const gy = ownGoalY(g.team), out = g.team ? 1 : -1;
      if (g.downT > 0) return;
      if (ball.owner === g) {
        g.holdT += dt; g.wx = g.wy = 0;
        if (g.holdT > 1.0 && G.phase === 'play') { // roll it out to whoever is most open
          const cands = outs(g.team).map((q) => ({ q, open: nearestFoe(q, q.x, q.y).d + (q.me ? 1.5 : 0) })).sort((a, b) => b.open - a.open), to = cands[0].q;
          const D = hyp(to.x - ball.x, to.y - ball.y); kickBall(g, to.x + to.vx * 0.4 - ball.x, to.y + to.vy * 0.4 - ball.y, clamp(7 + D * 0.9, 9, 20), D > 16 ? D * 0.3 : 0.5, 'pass', to);
        }
        return;
      }
      const s = ball.shot;
      if (s && s.gk === g) { // go for it: dive across if it's far
        const aim = s.save ? s.cx : s.cx + (s.cx >= g.x ? -1 : 1) * 1.7; // beaten: he dives, but comes up short of it rather than letting it through him
        const tx = clamp(aim, -GOAL_W / 2 - 0.5, GOAL_W / 2 + 0.5), dx = tx - g.x;
        moveTo(g, tx, gy + out * 0.8, SPD.gk * 1.25);
        if (Math.abs(dx) > 1.1 && !g.dive) g.dive = Math.sign(dx);
        return;
      }
      g.dive = 0;
      // claim a loose ball in the box
      if (!ball.owner && Math.abs(ball.x) < BOX_W / 2 && Math.abs(ball.y - gy) < BOX_D && hyp(ball.vx, ball.vy) < 9) {
        const foe = nearestFoe(g, ball.x, ball.y), mine = hyp(ball.x - g.x, ball.y - g.y);
        if (mine < foe.d + 1) { const t = intercept(g, SPD.gk); moveTo(g, t.x, t.y, SPD.gk); return; }
      }
      // stay between the ball and the middle of the goal, coming off the line as it gets close
      const dx = ball.x, dy = ball.y - gy, d = hyp(dx, dy) || 1, k = clamp(1 + (1 - d / 30) * 1.6, 0.9, 2.6);
      moveTo(g, clamp((dx / d) * k, -GOAL_W / 2 - 0.3, GOAL_W / 2 + 0.3), gy + clamp((dy / d) * k, -0.2, 3) * (out === -1 ? 1 : 1), SPD.gk * 0.8);
    }

    /* ---------- each frame ---------- */
    function step(dt) {
      G.t += dt; G.phaseT += dt; if (G.msgT > 0) G.msgT -= dt;
      for (const p of players) { if (p.sayT > 0) p.sayT -= dt; if (p.moodT > 0) p.moodT -= dt; if (p.hop > 0) p.hop = Math.max(0, p.hop - dt * 2.2); if (p.kickT > 0) p.kickT -= dt; }
      if ((G.phase === 'kickoff' || G.phase === 'restart') && G.phaseT > 0.9) setPhase('play');
      if (G.phase === 'goal' && G.phaseT > 2.4) { if (G.time <= 0) return fullTime(); kickoff(1 - G.lastGoal); } // the team that let one in kicks off
      if (G.phase === 'play') {
        G.time -= dt;
        if (G.time <= 0) { G.time = 0; return fullTime(); }
        thinkYou(); planTeams(); for (const p of players) if (p.role === 'out' && !p.me) thinkOut(p, dt); thinkGk(gk0, dt); thinkGk(gk1, dt);
      }
      if (G.phase === 'play' || G.phase === 'goal' || G.phase === 'kickoff' || G.phase === 'restart') {
        for (const p of players) {
          if (G.phase !== 'play') { p.wx = p.wy = 0; }
          if (p.slideT > 0) { p.slideT -= dt; const k = Math.max(0, p.slideT / 0.5); p.vx = p.sdx * 13 * (0.35 + 0.65 * k); p.vy = p.sdy * 13 * (0.35 + 0.65 * k); if (p.slideT <= 0) p.downT = p.slideHit ? 0.2 : 0.55; }
          else if (p.downT > 0) { p.downT -= dt; p.vx *= Math.exp(-dt * 8); p.vy *= Math.exp(-dt * 8); }
          else { const a = Math.min(1, dt * 9); p.vx += (p.wx - p.vx) * a; p.vy += (p.wy - p.vy) * a; }
          p.x += p.vx * dt; p.y += p.vy * dt;
          const sp = hyp(p.vx, p.vy); if (sp > 0.6 && p.slideT <= 0) { p.fx = p.vx / sp; p.fy = p.vy / sp; }
          p.x = clamp(p.x, -HW - 1, HW + 1); p.y = clamp(p.y, -1, L + 1); // a little room off the pitch, to take kick-ins and corners
          if (p.role === 'gk') { const gy = ownGoalY(p.team); p.x = clamp(p.x, -BOX_W / 2, BOX_W / 2); p.y = gy === 0 ? clamp(p.y, -0.3, BOX_D) : clamp(p.y, L - BOX_D, L + 0.3); }
        }
        // players don't walk through each other
        for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
          const a = players[i], b = players[j], dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy);
          if (d < 1.5 && d > 0.001 && a.slideT <= 0 && b.slideT <= 0) { const push = (1.5 - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push; }
        }
        if (G.phase === 'play') { possession(dt); updateBall(dt); } else if (G.phase === 'goal') updateBall(dt); else updateBall(0);
      }
      // the camera follows the play, looking ahead the way the ball's going
      const tx = ball.x + ball.vx * 0.15, ty = ball.y + ball.vy * 0.2 + (ball.owner ? (ball.owner.team ? 2 : -2) : 0) - 1.5;
      const k = 1 - Math.exp(-dt * 3.2); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; placeCam();
      for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > 1.2) pops.splice(i, 1); }
      for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt; if (s.t > (s.dust ? 0.6 : 1.3)) { sparks.splice(i, 1); continue; } s.vz -= 14 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z = Math.max(0, s.z + s.vz * dt); }
    }

    function placeCam() { // the camera looks at cam, but never past the edge of the picture
      const q = img(cam.x, clamp(cam.y, -6, L + 6)), hw = W / (2 * Z), hh = H / (2 * Z);
      camI.x = geo.w <= 2 * hw ? geo.w / 2 : clamp(q.c, hw, geo.w - hw); camI.y = geo.h <= 2 * hh ? geo.h / 2 : clamp(q.r - 20, hh, geo.h - hh);
    }

    /* ---------- drawing ---------- */
    function drawScenery() { // the ground picture (the painted one if there is one, otherwise drawn by paintPitch)
      ctx.fillStyle = '#5aa047'; ctx.fillRect(0, 0, W, H);
      if (!ground.complete || !ground.naturalWidth) return;
      if (!groundCache) { // scale the big picture once, not every frame
        const c = document.createElement('canvas'); c.width = Math.round(geo.w * Z * dpr); c.height = Math.round(geo.h * Z * dpr);
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(ground, 0, 0, c.width, c.height); groundCache = c;
      }
      const ox = Math.round(((0 - camI.x) * Z + W / 2) * dpr) / dpr, oy = Math.round(((0 - camI.y) * Z + H / 2) * dpr) / dpr; // on whole screen pixels, so it's a straight copy
      ctx.drawImage(groundCache, ox, oy, groundCache.width / dpr, groundCache.height / dpr);
    }
    function drawOverlay(o) { if (o.img.complete && o.img.naturalWidth) ctx.drawImage(o.img, (o.x - camI.x) * Z + W / 2, (o.y - camI.y) * Z + H / 2, o.w * Z, o.h * Z); }
    function drawGoal(top) { // posts, crossbar and net; the top goal is drawn behind everyone, the bottom one in front
      const gy = top ? 0 : L, back = top ? -GOAL_D : L + GOAL_D, lw = Math.max(2, P(0, gy).s * 0.18);
      ctx.save();
      // the net: a back panel and sides
      const quad = (pts) => { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); };
      const frontL = P(-GOAL_W / 2, gy, 0), frontLT = P(-GOAL_W / 2, gy, GOAL_H), frontR = P(GOAL_W / 2, gy, 0), frontRT = P(GOAL_W / 2, gy, GOAL_H);
      const backL = P(-GOAL_W / 2, back, 0), backLT = P(-GOAL_W / 2, back, GOAL_H * 0.75), backR = P(GOAL_W / 2, back, 0), backRT = P(GOAL_W / 2, back, GOAL_H * 0.75);
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
      quad([backL, backLT, backRT, backR]); ctx.fill();
      quad([frontLT, backLT, backRT, frontRT]); ctx.fill();
      for (let i = 0; i <= 8; i++) { const x = -GOAL_W / 2 + (GOAL_W * i) / 8, a = P(x, back, 0), b = P(x, back, GOAL_H * 0.75), c = P(x, gy, GOAL_H); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.stroke(); }
      for (let j = 1; j <= 4; j++) { const z = (GOAL_H * 0.75 * j) / 5, a = P(-GOAL_W / 2, back, z), b = P(GOAL_W / 2, back, z); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      for (const sx of [-1, 1]) for (let j = 1; j <= 4; j++) { const t = j / 5, a = P(sx * GOAL_W / 2, lerp(gy, back, t), 0), b = P(sx * GOAL_W / 2, lerp(gy, back, t), lerp(GOAL_H, GOAL_H * 0.75, t)); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      // the frame
      ctx.strokeStyle = '#fff'; ctx.lineWidth = lw; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(frontL.x, frontL.y); ctx.lineTo(frontLT.x, frontLT.y); ctx.lineTo(frontRT.x, frontRT.y); ctx.lineTo(frontR.x, frontR.y); ctx.stroke();
      ctx.lineWidth = lw * 0.5; ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.moveTo(frontLT.x, frontLT.y); ctx.lineTo(backLT.x, backLT.y); ctx.lineTo(backL.x, backL.y); ctx.moveTo(frontRT.x, frontRT.y); ctx.lineTo(backRT.x, backRT.y); ctx.lineTo(backR.x, backR.y); ctx.stroke();
      ctx.restore();
    }
    function drawPlayer(p) {
      const q = P(p.x, p.y), x = q.x, y = q.y, S = q.s, size = SIZE * S, moving = hyp(p.vx, p.vy) > 0.8;
      // team ring on the grass, and a marker over you
      ctx.strokeStyle = TEAM_COL[p.team]; ctx.lineWidth = Math.max(2, S * 0.16); ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.ellipse(x, y, size * 0.42, size * 0.13, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
      if (p.pressing && p.me) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, size * 0.56, size * 0.18, 0, 0, TAU); ctx.stroke(); }
      const back = p.fy < -0.55 && p.slideT <= 0, flip = p.fx < -0.15 ? true : p.fx > 0.15 ? false : !!p.lastFlip; p.lastFlip = flip;
      let rot = 0; if (p.slideT > 0) rot = (p.sdx < 0 ? -1 : 1) * 1.1; else if (p.downT > 0) rot = (flip ? -1 : 1) * 0.45; else if (p.dive && ball.shot) rot = p.dive * 0.9;
      const hop = (moving && p.slideT <= 0 ? Math.abs(Math.sin(G.t * 11 + p.ph)) * size * 0.06 : 0) + (p.hop > 0 ? Math.sin(p.hop * Math.PI) * size * 0.3 : 0);
      const opt = { type: p.type, look: p.look, t: G.t, x, y, size, shadow: true, flip, back, rot, hop, run: moving ? G.t * 14 + p.ph : null, stage: p.me && DG.stageIndex ? DG.stageIndex() : 1,
        mood: p.moodT > 0 ? p.mood : p.pressing ? 'grumpy' : 'happy', blink: ((G.t + p.ph) % 3.6) < 0.12, squash: p.kickT > 0 ? 0.08 : 0 };
      if (p.me) Object.assign(opt, { accessory: p.accessory, coffee: false });
      DG.draw.dumpling(ctx, opt);
      if (p.messy && !rot) drawMud(ctx, x, y - hop, size, flip, back);
      if (p.role === 'gk') { // gloves
        const gy = y - hop - size * 0.33, reach = p.dive && ball.shot ? size * 0.5 : size * 0.44;
        ctx.fillStyle = TEAM_COL[p.team]; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1;
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * reach, gy - (p.dive === s ? size * 0.15 : 0), size * 0.1, 0, TAU); ctx.fill(); ctx.stroke(); }
      }
      if (p.me) { const ty = y - hop - size * 1.0 - 8 - Math.sin(G.t * 4) * 2; ctx.fillStyle = TEAM_COL[0]; ctx.beginPath(); ctx.moveTo(x - 6, ty - 7); ctx.lineTo(x + 6, ty - 7); ctx.lineTo(x, ty); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
    function drawBall() {
      const q = P(ball.x, ball.y), x = q.x, y = q.y, r = Math.max(4, q.s * 0.42);
      ctx.fillStyle = 'rgba(30,50,20,0.3)'; ctx.beginPath(); ctx.ellipse(x, y, r * (1 - Math.min(0.5, ball.z / 6)), r * 0.38, 0, 0, TAU); ctx.fill();
      drawBallAt(ctx, x, P(ball.x, ball.y, ball.z).y - r, r, ball.spin);
    }
    function bubble(p) {
      const q = P(p.x, p.y), x = q.x, top = q.y - SIZE * q.s * 1.05 - 18;
      ctx.font = '600 12px Fredoka, sans-serif'; ctx.textAlign = 'center'; const tw = ctx.measureText(p.say).width + 16;
      ctx.globalAlpha = Math.min(1, p.sayT * 3); ctx.fillStyle = 'rgba(255,255,255,0.96)'; rr(ctx, x - tw / 2, top - 20, tw, 22, 10); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 5, top + 1); ctx.lineTo(x + 5, top + 1); ctx.lineTo(x, top + 7); ctx.fill(); ctx.fillStyle = '#5a3a22'; ctx.fillText(p.say, x, top - 5); ctx.globalAlpha = 1;
    }
    function drawAim() { // while you swipe on the ball: who it'll go to, and how hard
      if (!pd || ball.owner !== you || G.phase !== 'play' && G.phase !== 'kickoff') return;
      const a = pd.pts[0], b = pd.pts[pd.pts.length - 1]; if (hyp(b.x - a.x, b.y - a.y) < 24) return;
      const k = readKick(b.x - a.x, b.y - a.y, pd.len), p = Math.min(1.25, k.power);
      if (k.kind === 'pass') { const m = k.to.m, mq = P(m.x, m.y), bq = P(ball.x, ball.y), x = mq.x, y = mq.y, S = mq.s; ctx.strokeStyle = '#d8ecff'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(bq.x, bq.y); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.ellipse(x, y, SIZE * S * 0.6, SIZE * S * 0.2, 0, 0, TAU); ctx.stroke(); }
      else if (k.kind === 'shot') { const gq = P(k.cx, 0, GOAL_H * 0.4), x = gq.x, y = gq.y; ctx.strokeStyle = p > 1 ? '#ff8a5c' : '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y); ctx.moveTo(x, y - 14); ctx.lineTo(x, y + 14); ctx.stroke(); }
      // the power meter by your finger
      const bx = b.x + 22, by = b.y - 30, bh = 60; ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, bx, by, 10, bh, 5); ctx.fill();
      const f = Math.min(1, p / 1.25); ctx.fillStyle = p > 1 ? '#ff6a4a' : p > 0.75 ? '#ffc24a' : '#7fe07a'; rr(ctx, bx, by + bh * (1 - f), 10, bh * f, 5); ctx.fill();
      ctx.font = '700 11px Fredoka, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(k.kind === 'pass' ? 'Pass' : k.kind === 'shot' ? 'Shoot' : 'Kick', bx + 14, by + 10);
    }
    function drawStick() { // always there in the bottom left; it follows your thumb while you hold it
      if (G.phase === 'intro' || G.phase === 'over') return;
      const st = input.stick, h = stickHome(), ax = st ? st.ax : h.x, ay = st ? st.ay : h.y;
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(ax, ay, JR, 0, TAU); ctx.fill(); ctx.stroke();
      const d = st ? hyp(st.dx, st.dy) : 0, m = Math.min(JR, d), nx = d ? st.dx / d : 0, ny = d ? st.dy / d : 0;
      ctx.fillStyle = st ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(ax + nx * m, ay + ny * m, 22, 0, TAU); ctx.fill();
      ctx.strokeStyle = TEAM_COL[0]; ctx.lineWidth = 3; ctx.stroke();
    }
    function drawFinger(dt) {
      for (let i = finger.length - 1; i >= 0; i--) { finger[i].t += dt; if (finger[i].t > 0.3) finger.splice(i, 1); }
      if (finger.length < 2) return; ctx.lineCap = 'round';
      for (let i = 1; i < finger.length; i++) { const a = finger[i - 1], b = finger[i]; ctx.strokeStyle = `rgba(255,255,255,${(0.6 * (1 - b.t / 0.3)).toFixed(2)})`; ctx.lineWidth = 6 * (1 - b.t / 0.3) + 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    }
    function drawOffscreen(p) { // a little arrow at the edge when a teammate is off screen
      const q = P(p.x, p.y), x = q.x, y = q.y - SIZE * q.s * 0.4; if (x > 10 && x < W - 10 && y > 60 && y < H - 50) return;
      const cx = clamp(x, 22, W - 22), cy = clamp(y, 84, H - 70);
      ctx.fillStyle = TEAM_COL[p.team]; ctx.beginPath(); ctx.arc(cx, cy, 14, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '700 10px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(p.name.slice(0, 4), cx, cy + 3.5);
    }
    function drawHud() {
      const w = Math.min(320, W - 140), x0 = (W - w) / 2, y0 = Math.max(10, 10);
      ctx.fillStyle = 'rgba(255,250,240,0.94)'; rr(ctx, x0, y0, w, 46, 16); ctx.fill();
      ctx.textAlign = 'center'; ctx.fillStyle = '#7a5a3a'; ctx.font = '600 11px Fredoka, sans-serif';
      ctx.fillText('YOU', x0 + w * 0.17, y0 + 15); ctx.fillText('MESSY', x0 + w * 0.83, y0 + 15);
      ctx.font = '700 22px Fredoka, sans-serif'; ctx.fillStyle = TEAM_COL[0]; ctx.fillText(G.score[0], x0 + w * 0.17, y0 + 38); ctx.fillStyle = TEAM_COL[1]; ctx.fillText(G.score[1], x0 + w * 0.83, y0 + 38);
      const t = Math.min(GAME_T, Math.floor(GAME_T - G.time)), mm = Math.floor(t / 60), ss = String(t % 60).padStart(2, '0');
      ctx.fillStyle = G.time < 10 && G.phase === 'play' && (G.t % 1) < 0.5 ? '#e0533a' : '#5a3a22'; ctx.font = '700 20px Fredoka, sans-serif'; ctx.fillText(`${mm}:${ss}`, x0 + w / 2, y0 + 30);
      if (G.msgT > 0) {
        ctx.globalAlpha = Math.min(1, G.msgT * 3); ctx.font = `700 ${G.big ? 34 : 22}px Fredoka, sans-serif`; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(60,30,10,0.55)'; ctx.fillStyle = '#fff';
        ctx.strokeText(G.msg, W / 2, H * 0.3); ctx.fillText(G.msg, W / 2, H * 0.3); ctx.globalAlpha = 1;
      }
      let hint = '';
      if (G.phase === 'kickoff' && ball.owner === you) hint = 'Left thumb moves · right thumb swipes to pass or shoot';
      else if (G.phase === 'play') hint = ball.owner === you ? 'Swipe toward Pip to pass, toward goal to shoot' : ball.owner && ball.owner.team === 0 ? '' : 'Run into them to tackle · swipe to slide';
      if (hint && G.t < 40) { ctx.font = '700 14px Fredoka, sans-serif'; const tw = ctx.measureText(hint).width + 26, y = 88; ctx.fillStyle = 'rgba(255,250,240,0.9)'; rr(ctx, (W - tw) / 2, y - 18, tw, 30, 15); ctx.fill(); ctx.fillStyle = '#5a3a22'; ctx.fillText(hint, W / 2, y + 2); }
    }
    function draw(dt) {
      drawScenery(); if (!geo.painted) drawGoal(true);
      for (const s of sparks) if (s.dust) { ctx.globalAlpha = 1 - s.t / 0.6; ctx.fillStyle = s.c; ctx.beginPath(); const sq = P(s.x, s.y, s.z); ctx.arc(sq.x, sq.y, Math.max(1.5, sq.s * 0.15), 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      const list = players.map((p) => ({ y: p.y, d: () => drawPlayer(p) }));
      list.push({ y: ball.owner && ball.owner.role === 'gk' ? ball.owner.y + 0.01 : ball.y, d: drawBall }); // at your feet it's ordered by depth: facing up the pitch, you're in front of it
      for (const o of overlays) list.push({ y: o.sortY, d: () => drawOverlay(o) });
      list.sort((a, b) => a.y - b.y).forEach((it) => it.d());
      if (!geo.painted) drawGoal(false);
      for (const s of sparks) if (!s.dust) { ctx.globalAlpha = Math.max(0, 1 - s.t / 1.3); ctx.fillStyle = s.c; const sq = P(s.x, s.y, s.z); ctx.fillRect(sq.x - 2, sq.y - 2, 4, 4); ctx.globalAlpha = 1; }
      for (const p of players) if (p.sayT > 0) bubble(p);
      for (const q of pops) { const k = q.t / 1.2; ctx.globalAlpha = Math.min(1, (1 - k) * 2.5); ctx.font = `700 ${q.big ? 22 : 15}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,30,10,0.5)'; ctx.fillStyle = q.col; const pq = P(q.x, q.y, q.z), x = pq.x, y = pq.y - k * 26; ctx.strokeText(q.text, x, y); ctx.fillText(q.text, x, y); ctx.globalAlpha = 1; }
      for (const p of outs(0)) if (!p.me) drawOffscreen(p); drawAim(); drawStick(); drawFinger(dt); drawHud();
    }
    let raf = 0, last = performance.now(), alive = true;
    // at most 60 frames a second (120Hz phones would otherwise draw twice as often), and only ~10 while a chat box is up
    function frame(now) { if (!alive) return; if (now - last < (G.phase === 'intro' || G.phase === 'over' ? 95 : DG.PARK_GAP)) { raf = requestAnimationFrame(frame); return; } const dt = Math.min(0.05, (now - last) / 1000); last = now; if (G.phase !== 'intro' && G.phase !== 'over') step(dt); else G.t += dt; draw(dt); raf = requestAnimationFrame(frame); }

    /* ---------- start, finish and leaving ---------- */
    function begin() { G.score = [0, 0]; G.time = GAME_T; G.shots = [0, 0]; kickoff(0); }
    function fullTime() {
      setPhase('over'); sfx('squeak'); message('Full time!', 2.5, true); input.stick = null;
      const [a, b] = G.score, res = a > b ? 'won' : a < b ? 'lost' : 'draw';
      for (const p of players) mood(p, (res === 'won') === (p.team === 0) && res !== 'draw' ? 'joy' : res === 'draw' ? 'happy' : 'sad', 99);
      const coins = res === 'won' ? 3 : 0;
      if (coins) DG.state.coins = (DG.state.coins || 0) + coins;
      const toys = DG.state.inventory.toys, spare = a - b >= 4 && !toys.includes('soccer'); if (spare) toys.push('soccer'); // a thrashing wins Messy's spare ball
      if (DG.addNeeds) DG.addNeeds({ happiness: res === 'won' ? 8 : 4 });
      if (DG.save) DG.save();
      const text = spare ? `“${a}–${b}! Crikey, you ran rings round us! Here, have my spare soccer ball, you've earned it.”<br><b>⚽ You won Messy's Soccer Ball!</b> Play with it from your Toy Basket. (And here's 3 coins too!)` : res === 'won' ? `“${a}–${b}! You beat us fair and square. Here's 3 coins!”` : res === 'draw' ? `“${a}–${b}, a draw! Rematch?”` : `“${b}–${a} to us! Good game though, you'll get us next time.”`;
      setTimeout(() => chat(text, [{ label: '⚽ Play again', on: begin }, { label: 'Back to the park', cls: 'ghost', on: () => leave(res) }]), 1400);
    }
    let leaving = false;
    function leave(result) {
      if (leaving) return; leaving = true;
      DG.Pickleball.fade(() => { alive = false; cancelAnimationFrame(raf); window.removeEventListener('resize', resize); wrap.remove(); if (opts.onExit) opts.onExit(result); });
    }
    wrap.querySelector('.fb-leave').addEventListener('click', () => { sfx('click'); leave(G.phase === 'over' ? (G.score[0] > G.score[1] ? 'won' : G.score[0] < G.score[1] ? 'lost' : 'draw') : 'quit'); });
    kickoff(0); setPhase('intro'); G.msgT = 0;
    raf = requestAnimationFrame(frame);
    setTimeout(() => { if (!alive) return; if (DG.howToSeen('soccer')) begin(); else DG.howTo('soccer', begin); }, 1300);
    DG.Soccer._test = { G, you, mate, gk0, gk1, messy, crumb, players, ball, cam, swipe, readKick, youKick, slide, input, leave, get pd() { return pd; }, P, toPitchDir, Z: () => Z };
  }

  DG.Soccer = { open, chat, MESSY, messyFace, drawMud, drawBallAt, pitchTemplate, ART };
})(window.DG);

/* My Pet Dumpling: Dumpling Climb with Alpine Arnold, by the climbing tower in Dumpling Park.
   Climb a tall rock wall, Frogger-style: an invisible grid COLS wide and ROWS tall, one hold at a time, past birds,
   falling rocks and crumbling holds. A top rope catches every fall. Three stars; reach the summit as fast as you can.

   Three parts, kept apart so the art can be replaced and the rules tested on their own:
   1. makeCourse(seed): the course as plain data (holds, ledges, bird lanes, crumbly holds, butterflies, rock zones).
      Seeded, so a course can be replayed; checked so that it can always be climbed.
   2. makeSim(course): the rules. step(dt), move(dx, dy), and pure lookups (birdX, birdHits) for tests and bots.
   3. open(): the screen, input, HUD and drawing. Every picture comes from SPR (sprites drawn in code). Final art
      can be dropped into DG_ASSETS under img/climb/<name>.png (hold_0..5, crumbly, bird_0..2, rock, fly_0..1, flag)
      and is used instead, at the same size. */
(function (DG) {
  const TAU = Math.PI * 2;
  const COLS = 7, ROWS = 50, SUMMIT = ROWS - 1;
  const LEDGES = [0, 12, 25, 37, SUMMIT];            // safe resting ledges: whole-width shelves, nothing hits you there
  const MOVE_T = 0.13, CRUMBLE_T = 1.5, CRUMBLE_BACK = 4, INVULN_T = 1.7;
  const FALL_T = 0.38, DANGLE_T = 1.05, REGRIP_T = 0.3;
  const BIRD_SPAN = COLS + 6, BIRD_HIT = 0.55, ROCK_SPEED = 15;
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const sfx = (n) => { try { DG.audio.play(n); } catch (e) { /* no sound */ } };
  const ease = (t) => 1 - (1 - t) * (1 - t);
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const quarter = (r) => (r <= 12 ? 0 : r <= 25 ? 1 : r <= 37 ? 2 : 3);
  const isLedge = (r) => LEDGES.includes(r);

  /* ======================= 1. the course ======================= */
  /* Four walls. lanes: obstacle rows in each quarter (of which swing: young dumplings on ropes, the rest birds);
     holds: how full the wall is (lower = more of a maze, with dead ends); crumb: chance a row has crumbly holds;
     fragile: share of those that break twice as fast; rocks: quarters with falling rocks. */
  const DIFFS = {
    easy:   { id: 'easy',   name: 'Easy',   icon: '🌼', holds: 0.9,  lanes: [2, 3, 3, 3], swing: [0, 1, 1, 1], speed: 0.8,  rocks: [0, 0, 0, 1], rockGap: [3.6, 4.6], warn: 1.4,  crumb: [0, 0.2, 0.25, 0.3], fragile: 0,    flies: 8,  pay: 0.6 },
    medium: { id: 'medium', name: 'Medium', icon: '⛰️', holds: 0.78, lanes: [3, 4, 4, 4], swing: [0, 1, 1, 2], speed: 1.0,  rocks: [0, 0, 1, 1], rockGap: [2.8, 3.6], warn: 1.2,  crumb: [0.15, 0.4, 0.35, 0.5], fragile: 0.15, flies: 10, pay: 1 },
    hard:   { id: 'hard',   name: 'Hard',   icon: '🧗', holds: 0.7,  lanes: [4, 5, 4, 5], swing: [1, 1, 2, 2], speed: 1.15, rocks: [0, 0, 1, 1], rockGap: [3.4, 4.4], warn: 1.15, crumb: [0.3, 0.5, 0.45, 0.6], fragile: 0.35, flies: 11, pay: 1.4, adj: true },
    alpine: { id: 'alpine', name: 'Alpine', icon: '🏔️', holds: 0.64, lanes: [5, 5, 5, 6], swing: [1, 2, 2, 2], speed: 1.3,  rocks: [0, 0, 1, 1], rockGap: [3.6, 4.8], warn: 1.1, crumb: [0.4, 0.6, 0.55, 0.7], fragile: 0.5,  flies: 12, pay: 1.8, adj: true },
  };
  const QROWS = [[1, 11], [13, 24], [26, 36], [38, 48]]; // the rows between the ledges
  function makeCourse(seed, diff) {
    const D = DIFFS[diff] || DIFFS.medium;
    for (let attempt = 0; attempt < 60; attempt++) { const c = buildCourse((seed + attempt * 7919) >>> 0, D); if (c) return c; }
    return buildCourse(1, Object.assign({}, D, { holds: 0.95 })); // (a fallback that always works; never needed in practice)
  }
  function buildCourse(seed, D) {
    const R = rng(seed), rows = [];
    for (let r = 0; r < ROWS; r++) {
      const row = { r, ledge: isLedge(r), holds: Array(COLS).fill(true), crumbly: Array(COLS).fill(false), fragile: Array(COLS).fill(false), look: [], lane: null, bird: null, rocks: !isLedge(r) && !!D.rocks[quarter(r)] };
      for (let c = 0; c < COLS; c++) row.look.push({ dx: (R() - 0.5) * 0.5, dy: (R() - 0.5) * 0.62, kind: Math.floor(R() * 6), rot: (R() - 0.5) * 1.4, sz: 0.85 + R() * 0.35 });
      rows.push(row);
    }
    // obstacle lanes, Frogger-style: birds flying across, and young dumplings swinging on ropes
    for (let q = 0; q < 4; q++) {
      const [a, b] = QROWS[q], cand = []; for (let r = a + 1; r <= b - 1; r++) cand.push(r); // never right next to a ledge's edge row
      for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
      const got = [];
      for (const r of cand) {
        if (got.length >= D.lanes[q]) break;
        if (r === b - 1 || r === a + 1) { /* fine: the ledge next to it is a safe place to wait */ }
        const nb = got.filter((g) => Math.abs(g - r) === 1).length, nb2 = got.some((g) => Math.abs(g - r) === 1 && got.some((h) => Math.abs(h - g) === 1));
        if (got.includes(r) || (nb && !D.adj) || nb2 || got.some((g) => Math.abs(g - r) === 2 && got.some((h) => Math.abs(h - g) === 1 && Math.abs(h - r) === 1))) continue; // pairs at most, never three in a row
        got.push(r);
      }
      got.sort((x, y) => x - y);
      const nSwing = Math.min(D.swing[q], got.length), swingAt = new Set(); while (swingAt.size < nSwing) swingAt.add(got[Math.floor(R() * got.length)]);
      for (const r of got) {
        const row = rows[r];
        if (swingAt.has(r)) {
          const A = 1.4 + R() * 1.3, cx = clamp(1.5 + R() * 3, A - 0.6, COLS - 1 - A + 0.6), period = (2.4 + R() * 0.9) / D.speed;
          row.lane = { kind: 'swing', cx, A, w: TAU / period, ph: R() * TAU, kid: Math.floor(R() * 1e6) };
        } else {
          const sp = [[1.3, 1.85], [2.1, 2.7], [2.0, 2.5], [2.5, 3.1]][q], n = q === 0 ? 2 : 3;
          const speed = (sp[0] + R() * (sp[1] - sp[0])) * D.speed, dir = R() < 0.5 ? -1 : 1, gap = BIRD_SPAN / n, x0 = [];
          for (let i = 0; i < n; i++) x0.push(i * gap + (R() - 0.5) * Math.min(0.8, gap - 2.7));
          row.lane = { kind: 'bird', speed, dir, x0, phase: R() * TAU };
        }
        row.bird = row.lane; // (older name)
      }
    }
    // the holds: some missing, so there are dead ends and you have to find a way up (each section between ledges is checked)
    for (let q = 0; q < 4; q++) {
      const [a, b] = QROWS[q]; let ok = false;
      for (let tries = 0; tries < 400 && !ok; tries++) {
        const dens = D.holds + Math.min(0.2, tries * 0.002);
        for (let r = a; r <= b; r++) {
          const row = rows[r], lane = !!row.lane;
          for (let c = 0; c < COLS; c++) row.holds[c] = R() < (lane ? Math.max(dens, 0.72) : dens);
          if (row.holds.filter(Boolean).length < 2) row.holds[Math.floor(R() * COLS)] = true;
        }
        ok = crosses(rows, a, b);
      }
      if (!ok) return null;
      // crumbly holds (never in a row where you might have to wait for a lane above, or inside a lane)
      for (let r = a; r <= b; r++) {
        const row = rows[r]; if (row.lane || (rows[r + 1] && rows[r + 1].lane)) continue;
        if (R() < D.crumb[q]) { const n = 1 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const c = Math.floor(R() * COLS); if (row.holds[c]) { row.crumbly[c] = true; row.fragile[c] = R() < D.fragile; } } }
      }
    }
    // butterflies: in places you can reach, often out on a dead end or an edge (a little detour)
    const reach = reachable(rows), cells = [...reach].map((k) => k.split(',').map(Number)).filter(([c, r]) => !rows[r].ledge && !rows[r].lane && r > 1 && r < SUMMIT - 1);
    const deadEnd = ([c, r]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dc, dr]) => reach.has((c + dc) + ',' + (r + dr))).length <= 1;
    const flies = [], used = new Set();
    for (let i = 0; i < D.flies; i++) {
      const lo = 2 + Math.floor((i / D.flies) * (SUMMIT - 4)), hi = 2 + Math.floor(((i + 1) / D.flies) * (SUMMIT - 4));
      let pool = cells.filter(([c, r]) => r >= lo && r < hi && !used.has(r));
      if (!pool.length) continue;
      const fancy = pool.filter((x) => deadEnd(x) || x[0] === 0 || x[0] === COLS - 1);
      if (fancy.length && R() < 0.65) pool = fancy;
      const [c, r] = pool[Math.floor(R() * pool.length)]; used.add(r); rows[r].crumbly[c] = false; flies.push({ c, r, ph: R() * TAU });
    }
    return { seed, diff: D.id, D, rows, flies, laneRows: rows.filter((x) => x.lane).map((x) => x.r) };
  }
  /** can you climb from the ledge under a section to the ledge over it, using only holds? */
  function crosses(rows, a, b) {
    // (obstacle rows only count as crossed straight up: no route makes you creep sideways along a lane)
    const ok = (c, r) => c >= 0 && c < COLS && r >= a && r <= b && rows[r].holds[c];
    const seen = new Set(), todo = []; for (let c = 0; c < COLS; c++) if (ok(c, a) && !rows[a].lane) { seen.add(c + ',' + a); todo.push([c, a]); }
    if (rows[a].lane) for (let c = 0; c < COLS; c++) if (ok(c, a)) { seen.add(c + ',' + a); todo.push([c, a]); }
    while (todo.length) { const [c, r] = todo.pop(); if (r === b && !rows[b].lane) return true; if (r === b && rows[b].lane) return true;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (dc && rows[r].lane) continue; const k = (c + dc) + ',' + (r + dr); if (ok(c + dc, r + dr) && !seen.has(k)) { seen.add(k); todo.push([c + dc, r + dr]); } } }
    return false;
  }
  function reachable(rows) {
    const ok = (c, r) => r >= 0 && r < ROWS && c >= 0 && c < COLS && rows[r].holds[c];
    const seen = new Set(['3,0']), todo = [[3, 0]];
    while (todo.length) { const [c, r] = todo.pop(); for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (c + dc) + ',' + (r + dr); if (ok(c + dc, r + dr) && !seen.has(k)) { seen.add(k); todo.push([c + dc, r + dr]); } } }
    return seen;
  }
  const climbable = (course) => reachable(course.rows).has('3,' + SUMMIT);

  /* ======================= 2. the rules ======================= */
  function makeSim(course, hooks) {
    if (!course.D) course.D = DIFFS[course.diff] || DIFFS.medium;
    hooks = hooks || {};
    const S = { course, t: 0, clock: 0, started: false, stars: 3, flies: 0, got: new Set(), rocks: [], broken: new Map(), rockNext: 2.2, falls: 0,
      p: { c: 3, r: 0, fc: 3, fr: 0, mt: 1, state: 'climb', st: 0, inv: 0, onT: 0, cause: '', dropFrom: 0, queue: null, lastDx: 0 } };
    const row = (r) => course.rows[r];
    const stand = (c, r) => r >= 0 && r < ROWS && c >= 0 && c < COLS && row(r).holds[c] && !S.broken.has(c + ',' + r);
    /** where bird i of a lane is at time t, in columns (pure: the same every time) */
    function birdX(lane, i, t) { let x = lane.x0[i] + lane.dir * lane.speed * t; x = ((x % BIRD_SPAN) + BIRD_SPAN) % BIRD_SPAN; return x - 3; }
    /** where a swinging young dumpling is at time t, in columns (pure) */
    const swingX = (lane, t) => lane.cx + lane.A * Math.sin(lane.w * t + lane.ph);
    /** is anything in this row's lane at column cx at time t? (pure: tests and bots can look ahead) */
    function birdHits(r, cx, t) {
      const ln = row(r) && row(r).lane; if (!ln) return false;
      if (ln.kind === 'swing') return Math.abs(swingX(ln, t) - cx) < BIRD_HIT + 0.05;
      for (let i = 0; i < ln.x0.length; i++) if (Math.abs(birdX(ln, i, t) - cx) < BIRD_HIT) return true; return false;
    }
    const P = S.p;
    const pos = () => { const k = P.mt >= 1 ? 1 : ease(P.mt); return { x: lerp(P.fc, P.c, k), y: lerp(P.fr, P.r, k) }; };
    const cellNow = () => (P.mt < 0.5 ? { c: P.fc, r: P.fr } : { c: P.c, r: P.r });
    function move(dx, dy) {
      if (P.state !== 'climb' || S.over) return false;
      if (P.mt < 1) { P.queue = [dx, dy]; return true; } // buffered: happens the moment this move lands
      const c = P.c + dx, r = P.r + dy;
      if (!stand(c, r)) { if (hooks.bump) hooks.bump(dx, dy); return false; }
      if (!S.started) { S.started = true; if (hooks.start) hooks.start(); }
      P.fc = P.c; P.fr = P.r; P.c = c; P.r = r; P.mt = 0; P.onT = 0; P.lastDx = dx || P.lastDx;
      if (hooks.move) hooks.move(dx, dy);
      return true;
    }
    function knock(cause) {
      if (P.state !== 'climb') return;
      S.stars -= 1; S.falls++; P.cause = cause; (S.log = S.log || []).push(cause + '@' + P.r); P.state = 'fall'; P.st = 0; P.queue = null;
      const from = pos(); P.dropFrom = from.y; P.fallX = from.x;
      let land = Math.max(0, P.r - (P.r >= 3 ? 3 : 2)); if (P.r <= 2) land = 0;
      let c = P.c; if (!stand(c, land)) { for (let d = 1; d < COLS; d++) { if (stand(c - d, land)) { c -= d; break; } if (stand(c + d, land)) { c += d; break; } } }
      P.fc = P.c; P.fr = P.r; P.c = c; P.r = land; P.mt = 1;
      if (hooks.knock) hooks.knock(cause);
    }
    function step(dt) {
      if (S.over) return;
      S.t += dt; if (S.started && P.state !== 'win') S.clock += dt;
      // the climber
      if (P.state === 'climb') {
        if (P.mt < 1) { P.mt = Math.min(1, P.mt + dt / MOVE_T); if (P.mt >= 1) { arrive(); if (P.queue) { const q = P.queue; P.queue = null; move(q[0], q[1]); } } }
        if (P.inv > 0) P.inv -= dt;
        const here = cellNow();
        if (P.mt >= 1 && row(P.r).crumbly[P.c] && !S.broken.has(P.c + ',' + P.r)) {
          P.onT += dt;
          if (P.onT >= (row(P.r).fragile[P.c] ? CRUMBLE_T / 2 : CRUMBLE_T)) { S.broken.set(P.c + ',' + P.r, S.t); if (hooks.crumble) hooks.crumble(P.c, P.r); P.inv = 0; knock('crumble'); }
        }
        if (P.state === 'climb' && P.inv <= 0 && !isLedge(here.r)) {
          const x = pos().x;
          if (birdHits(here.r, x, S.t)) knock(row(here.r).lane.kind);
          else for (const k of S.rocks) if (k.falling && k.c === Math.round(x) && Math.abs(k.y - pos().y) < 0.6) { knock('rock'); k.hit = true; break; }
        }
      } else if (P.state === 'fall') { P.st += dt; if (P.st >= FALL_T) { P.state = 'dangle'; P.st = 0; if (hooks.catch) hooks.catch(); } }
      else if (P.state === 'dangle') { P.st += dt; if (P.st >= DANGLE_T) { if (S.stars <= 0) { P.state = 'out'; S.over = 'out'; if (hooks.end) hooks.end(false); } else { P.state = 'regrip'; P.st = 0; } } }
      else if (P.state === 'regrip') { P.st += dt; if (P.st >= REGRIP_T) { P.state = 'climb'; P.inv = INVULN_T; P.onT = 0; } }
      // crumbled holds grow back
      for (const [k, t0] of S.broken) if (S.t - t0 > CRUMBLE_BACK && k !== P.c + ',' + P.r) S.broken.delete(k);
      // falling rocks: in the top half of the wall, a warning of dust and pebbles, then the rock
      const q = quarter(P.r);
      if (S.started && P.state !== 'win' && row(P.r).rocks) {
        S.rockNext -= dt;
        if (S.rockNext <= 0) {
          const D = course.D; S.rockNext = rand(D.rockGap[0], D.rockGap[1]);
          const busy = new Set(S.rocks.map((k) => k.c)), here = cellNow(), inLane = !!row(here.r).lane;
          // aim at you only when you can step aside (a hold next to you, not in a lane); otherwise somewhere else
          const canDodge = !inLane && !isLedge(here.r) && (stand(here.c - 1, here.r) || stand(here.c + 1, here.r));
          let c = canDodge && Math.random() < 0.4 ? here.c : Math.floor(Math.random() * COLS);
          if (c === here.c && !canDodge) c = (c + 1 + Math.floor(Math.random() * (COLS - 1))) % COLS;
          if (!busy.has(c) && !busy.has(c - 1) && !busy.has(c + 1)) { S.rocks.push({ c, warn: D.warn, falling: false, y: 0, rot: rand(0, TAU) }); if (hooks.warn) hooks.warn(c); }
        }
      }
      const top = pos().y;
      for (let i = S.rocks.length - 1; i >= 0; i--) {
        const k = S.rocks[i];
        if (!k.falling) { k.warn -= dt; if (k.warn <= 0) { k.falling = true; k.y = top + 8; if (hooks.drop) hooks.drop(k); } }
        else { k.y -= ROCK_SPEED * dt; k.rot += dt * 5; if (k.y < top - 8 || k.hit) S.rocks.splice(i, 1); }
      }
      if (P.r === SUMMIT && P.state === 'climb' && P.mt >= 1) { P.state = 'win'; S.over = 'win'; if (hooks.end) hooks.end(true); }
    }
    function arrive() {
      const k = P.c + ',' + P.r;
      course.flies.forEach((f, i) => { if (f.c === P.c && f.r === P.r && !S.got.has(i)) { S.got.add(i); S.flies++; if (hooks.fly) hooks.fly(f); } });
      void k;
    }
    return Object.assign(S, { move, step, stand, birdX, swingX, birdHits, pos, cellNow, knock });
  }

  /* ======================= 3. sprites (placeholders, drawn in code) ======================= */
  const HOLD_COLS = [['#e8463c', '#a5221c'], ['#2f7de0', '#18509c'], ['#43b84a', '#24792b'], ['#f5c534', '#b88a12'], ['#8a5ad6', '#5a3299'], ['#f08a2c', '#b25a10']];
  const asset = (k) => window.DG_ASSETS && window.DG_ASSETS['img/climb/' + k];
  function sprite(w, h, fn) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); fn(c.getContext('2d'), w, h); return c; }
  function fromArt(key, fallback) { const src = asset(key); if (!src) return fallback; const im = new Image(); im.src = src; return { art: im, fb: fallback }; }
  function holdShape(g, w, h, seedK) {
    const R = rng(seedK * 977 + 3); g.beginPath();
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * TAU, rr = 0.78 + R() * 0.22; const x = w / 2 + Math.cos(a) * w * 0.42 * rr, y = h / 2 + Math.sin(a) * h * 0.34 * rr * (a > Math.PI ? 1.1 : 0.9); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath();
  }
  function makeSprites(px) { // px: the size of a hold in device pixels
    const S = {};
    S.hold = HOLD_COLS.map(([a, b], i) => fromArt('hold_' + i, sprite(px, px, (g, w, h) => {
      g.save(); g.translate(w * 0.06, h * 0.1); g.fillStyle = 'rgba(40,25,10,0.35)'; holdShape(g, w, h, i); g.fill(); g.restore(); // its shadow on the rock
      holdShape(g, w * 0.96, h * 0.96, i); const gr = g.createRadialGradient(w * 0.38, h * 0.32, w * 0.05, w * 0.5, h * 0.5, w * 0.5); gr.addColorStop(0, '#fff8'); gr.addColorStop(0.25, a); gr.addColorStop(1, b);
      g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(40,20,10,0.35)'; g.lineWidth = Math.max(1, w * 0.03); g.stroke();
      g.fillStyle = '#3a3a3a'; g.beginPath(); g.arc(w * 0.48, h * 0.48, w * 0.07, 0, TAU); g.fill(); g.fillStyle = '#9a9a9a'; g.beginPath(); g.arc(w * 0.47, h * 0.47, w * 0.035, 0, TAU); g.fill(); // the bolt
    })));
    S.crumbly = fromArt('crumbly', sprite(px, px, (g, w, h) => {
      g.save(); g.translate(w * 0.06, h * 0.1); g.fillStyle = 'rgba(40,25,10,0.35)'; holdShape(g, w, h, 9); g.fill(); g.restore();
      holdShape(g, w * 0.96, h * 0.96, 9); const gr = g.createRadialGradient(w * 0.4, h * 0.35, 2, w * 0.5, h * 0.5, w * 0.5); gr.addColorStop(0, '#e9d2a8'); gr.addColorStop(1, '#a07b4c');
      g.fillStyle = gr; g.fill(); g.strokeStyle = '#6b4a26'; g.lineWidth = Math.max(1, w * 0.03); g.stroke();
      g.strokeStyle = '#4a2f14'; g.lineWidth = Math.max(1, w * 0.035); g.lineCap = 'round'; // the cracks
      g.beginPath(); g.moveTo(w * 0.22, h * 0.3); g.lineTo(w * 0.42, h * 0.46); g.lineTo(w * 0.36, h * 0.62); g.moveTo(w * 0.42, h * 0.46); g.lineTo(w * 0.66, h * 0.4); g.lineTo(w * 0.78, h * 0.52); g.moveTo(w * 0.55, h * 0.43); g.lineTo(w * 0.6, h * 0.7); g.stroke();
    }));
    S.fragile = fromArt('fragile', sprite(px, px, (g, w, h) => {
      g.drawImage(img(S.crumbly), 0, 0, w, h); g.fillStyle = 'rgba(90,50,20,0.25)'; holdShape(g, w * 0.96, h * 0.96, 9); g.fill();
      g.strokeStyle = '#3a220c'; g.lineWidth = Math.max(1, w * 0.035); g.lineCap = 'round';
      g.beginPath(); g.moveTo(w * 0.3, h * 0.72); g.lineTo(w * 0.5, h * 0.56); g.lineTo(w * 0.72, h * 0.66); g.moveTo(w * 0.5, h * 0.25); g.lineTo(w * 0.47, h * 0.4); g.stroke();
      g.fillStyle = '#3a220c'; g.beginPath(); g.moveTo(w * 0.78, h * 0.3); g.lineTo(w * 0.9, h * 0.42); g.lineTo(w * 0.74, h * 0.45); g.fill(); // a chip already gone
    }));
    if ('art' in S.crumbly && !asset('fragile')) { // no fragile art yet: make it from the crumbly art (darker, more cracks, a chip gone)
      const fb = S.fragile; let built = null;
      S.fragile = { fb, get art() {
        if (built) return built; const a = S.crumbly.art; if (!(a.complete && a.naturalWidth)) return null;
        built = sprite(px, px, (g, w, h) => {
          g.drawImage(a, 0, 0, w, h);
          g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(70,30,8,0.55)'; g.fillRect(0, 0, w, h); // weathered darker
          const crack = (pts, wd) => { // a fine crack: a dark line with a thin light edge, like the painted ones
            g.lineCap = 'round'; g.lineJoin = 'round';
            g.strokeStyle = 'rgba(255,225,180,0.35)'; g.lineWidth = wd; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * w + 1.2, y * h + 1.2) : g.moveTo(x * w + 1.2, y * h + 1.2))); g.stroke();
            g.strokeStyle = 'rgba(40,20,6,0.85)'; g.lineWidth = wd; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.stroke();
          };
          const t = Math.max(1, w * 0.008);
          crack([[0.3, 0.7], [0.36, 0.62], [0.43, 0.6], [0.47, 0.52], [0.55, 0.5]], t); crack([[0.47, 0.52], [0.5, 0.42], [0.47, 0.33]], t); crack([[0.55, 0.5], [0.64, 0.56], [0.7, 0.66]], t); crack([[0.62, 0.36], [0.66, 0.44], [0.75, 0.46]], t * 0.8);
          g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0.8 * w, 0.26 * h); g.lineTo(0.93 * w, 0.38 * h); g.lineTo(0.9 * w, 0.5 * h); g.lineTo(0.77 * w, 0.4 * h); g.closePath(); g.fill(); // a chunk already broken off
          g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(60,30,10,0.7)'; g.lineWidth = t * 2; g.beginPath(); g.moveTo(0.8 * w, 0.26 * h); g.lineTo(0.77 * w, 0.4 * h); g.lineTo(0.9 * w, 0.5 * h); g.stroke(); // its broken edge
          g.globalCompositeOperation = 'source-over';
        });
        return built;
      } };
    }
    const bw = px * 1.3;
    S.bird = [0, 1, 2].map((f) => fromArt('bird_' + f, sprite(bw, bw * 0.8, (g, w, h) => { // wings up, level, down; facing right
      const cx = w * 0.48, cy = h * 0.55, wy = [-0.42, -0.05, 0.3][f];
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(cx + w * 0.04, cy + h * 0.32, w * 0.22, h * 0.05, 0, 0, TAU); g.fill();
      g.fillStyle = '#3d6fd0'; g.beginPath(); g.moveTo(cx - w * 0.3, cy); g.lineTo(cx - w * 0.46, cy - h * 0.12); g.lineTo(cx - w * 0.44, cy + h * 0.1); g.fill(); // tail
      g.fillStyle = '#4a86e8'; g.beginPath(); g.ellipse(cx, cy, w * 0.27, h * 0.2, -0.1, 0, TAU); g.fill();
      g.fillStyle = '#ffb27a'; g.beginPath(); g.ellipse(cx + w * 0.05, cy + h * 0.07, w * 0.16, h * 0.11, 0, 0, TAU); g.fill(); // breast
      g.fillStyle = '#4a86e8'; g.beginPath(); g.arc(cx + w * 0.24, cy - h * 0.1, h * 0.15, 0, TAU); g.fill(); // head
      g.fillStyle = '#f2a33a'; g.beginPath(); g.moveTo(cx + w * 0.36, cy - h * 0.12); g.lineTo(cx + w * 0.47, cy - h * 0.06); g.lineTo(cx + w * 0.36, cy - h * 0.03); g.fill();
      g.fillStyle = '#222'; g.beginPath(); g.arc(cx + w * 0.29, cy - h * 0.13, h * 0.035, 0, TAU); g.fill();
      g.fillStyle = '#2c5bb5'; g.beginPath(); g.moveTo(cx - w * 0.12, cy - h * 0.04); g.quadraticCurveTo(cx - w * 0.02, cy + wy * h * 1.1, cx + w * 0.12, cy - h * 0.02); g.quadraticCurveTo(cx, cy + h * 0.02, cx - w * 0.12, cy - h * 0.04); g.fill(); // wing
    })));
    S.rock = fromArt('rock', sprite(px * 1.1, px * 1.1, (g, w, h) => {
      const R = rng(31); g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, rr = w * (0.36 + R() * 0.1); const x = w / 2 + Math.cos(a) * rr, y = h / 2 + Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath();
      const gr = g.createRadialGradient(w * 0.38, h * 0.35, 2, w / 2, h / 2, w * 0.5); gr.addColorStop(0, '#c9bba6'); gr.addColorStop(0.6, '#8d7c66'); gr.addColorStop(1, '#5d4f3e'); g.fillStyle = gr; g.fill();
      g.strokeStyle = '#3e3326'; g.lineWidth = Math.max(1, w * 0.03); g.stroke(); g.strokeStyle = 'rgba(60,45,30,0.6)'; g.beginPath(); g.moveTo(w * 0.35, h * 0.55); g.lineTo(w * 0.55, h * 0.62); g.lineTo(w * 0.6, h * 0.75); g.stroke();
    }));
    S.fly = [0, 1].map((f) => fromArt('butterfly_' + f, sprite(px * 0.7, px * 0.6, (g, w, h) => {
      const cx = w / 2, cy = h / 2, k = f ? 0.35 : 1;
      for (const s of [-1, 1]) {
        g.fillStyle = '#ff9ec8'; g.beginPath(); g.ellipse(cx + s * w * 0.2 * k, cy - h * 0.12, w * 0.22 * k, h * 0.26, s * 0.4, 0, TAU); g.fill();
        g.fillStyle = '#ffd36e'; g.beginPath(); g.ellipse(cx + s * w * 0.16 * k, cy + h * 0.18, w * 0.14 * k, h * 0.16, -s * 0.3, 0, TAU); g.fill();
        g.fillStyle = '#fff6'; g.beginPath(); g.arc(cx + s * w * 0.22 * k, cy - h * 0.16, w * 0.06 * k, 0, TAU); g.fill();
      }
      g.fillStyle = '#5a3a22'; g.beginPath(); g.ellipse(cx, cy, w * 0.04, h * 0.3, 0, 0, TAU); g.fill();
      g.strokeStyle = '#5a3a22'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, cy - h * 0.28); g.lineTo(cx - w * 0.08, cy - h * 0.45); g.moveTo(cx, cy - h * 0.28); g.lineTo(cx + w * 0.08, cy - h * 0.45); g.stroke();
    })));
    return S;
  }
  const img = (s) => { if (!s || !('art' in s)) return s; const a = s.art; return a && (a.getContext || (a.complete && a.naturalWidth)) ? a : s.fb; };
  const artReady = (s) => !s || !('art' in s) || !!(s.art && (s.art.getContext || (s.art.complete && s.art.naturalWidth)));

  /* Alpine Arnold: a toasty soup dumpling in a green felt hat with a feather */
  const AL = { name: 'Alpine Arnold', type: 'soup', look: { color: 'toast', eyes: 'round', cheeks: 'blush' } };
  function drawAlHat(c, x, y, size) { hatAt(c, x, y - size * 0.6, size / 2); }
  function hatAt(c, x, top, u) { // the felt hat, brim centred at (x, top)
    c.save(); c.translate(x, top); if (c.getTransform().a < 0) c.scale(-1, 1); // facing the other way: the feather stays on the same side
    c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.ellipse(0, u * 0.12, u * 0.62, u * 0.13, 0, 0, TAU); c.fill();
    c.fillStyle = '#3f7a3a'; c.strokeStyle = '#24502a'; c.lineWidth = Math.max(1, u * 0.04);
    c.beginPath(); c.ellipse(0, u * 0.04, u * 0.64, u * 0.14, 0, 0, TAU); c.fill(); c.stroke(); // brim
    c.beginPath(); c.moveTo(-u * 0.36, u * 0.02); c.quadraticCurveTo(-u * 0.34, -u * 0.42, -u * 0.06, -u * 0.44); c.quadraticCurveTo(u * 0.06, -u * 0.36, u * 0.12, -u * 0.46); c.quadraticCurveTo(u * 0.36, -u * 0.4, u * 0.36, u * 0.02); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#c8402f'; c.fillRect(-u * 0.36, -u * 0.1, u * 0.72, u * 0.11); // band
    c.strokeStyle = '#e9e2cf'; c.lineWidth = Math.max(1, u * 0.05); c.lineCap = 'round'; c.beginPath(); c.moveTo(u * 0.26, -u * 0.06); c.quadraticCurveTo(u * 0.5, -u * 0.42, u * 0.62, -u * 0.72); c.stroke(); // feather
    c.strokeStyle = '#b9b19a'; c.lineWidth = Math.max(0.6, u * 0.02); c.beginPath(); c.moveTo(u * 0.3, -u * 0.12); c.quadraticCurveTo(u * 0.48, -u * 0.42, u * 0.6, -u * 0.68); c.stroke();
    c.restore();
  }
  function drawAlRope(c, x, y, size) { // a coil of rope over his shoulder
    const u = size / 2; c.save(); c.strokeStyle = '#2f6fd6'; c.lineWidth = Math.max(1.2, u * 0.07);
    c.beginPath(); c.ellipse(x - u * 0.92, y - u * 0.42, u * 0.2, u * 0.28, 0.25, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(x - u * 0.9, y - u * 0.4, u * 0.14, u * 0.21, 0.25, 0, TAU); c.stroke(); c.restore();
  }
  const alFace = (t) => {
    const hop = Math.max(0, Math.sin(t * 2.6)) * 3;
    return { type: AL.type, look: AL.look, stage: 1, size: 100, shadow: false, mood: (t % 3.5) < 0.9 ? 'joy' : 'happy', hop, blink: (t % 3.2) < 0.12,
      after: (c) => { drawAlRope(c, 90, 128 - hop, 100); drawAlHat(c, 90, 128 - hop, 100); } };
  };
  const chat = (text, buttons) => DG.Pickleball.chat(text, buttons, { name: AL.name, face: alFace });

  /* Al's prize: his own hat, as an accessory your dumpling can wear (only from him, never in the shop) */
  if (DG.ACCESSORIES && !DG.ACCESSORIES.alpine) DG.ACCESSORIES.alpine = { name: "Alpine Arnold's Hat", icon: '🏔️', price: 0, award: "Alpine Arnold's prize", tint: '#3f7a3a' };
  DG.extraAcc = DG.extraAcc || {};
  DG.extraAcc.alpine = (ctx, u, g) => hatAt(ctx, 0, g.top * u + u * 0.1, u * 0.95);
  const hasHat = () => !!(DG.state && DG.state.inventory && DG.state.inventory.accessories && DG.state.inventory.accessories.includes('alpine'));
  function bestOf(id) { const b = DG.state.climbBest; if (!b) return null; if (b.time) return id === 'medium' ? b : null; return b[id] || null; }

  /** Al asks which wall you'd like; onPick(diffId) */
  function invite(onPick, again) {
    addStyle();
    const best = Object.values(DIFFS).map((d) => { const b = bestOf(d.id); return b ? `${d.name} ${b.time.toFixed(1)}s` : null; }).filter(Boolean);
    const text = again ? "“Which mountain now, ja?”"
      : `“Guten Tag! I am Alpine Arnold. Vhich vall vill you climb today?”${best.length ? `<br><span style="font-size:.9em">Best: ${best.join(' · ')}</span>` : ''}`;
    const order = Object.keys(DIFFS), open = (id) => { const i = order.indexOf(id); return i === 0 || !!bestOf(id) || !!bestOf(order[i - 1]); };
    chat(text, Object.values(DIFFS).map((d, i) => ({ label: open(d.id) ? d.name : `🔒 ${d.name}`, cls: open(d.id) ? 'primary' : 'dc-locked', on: () => {
      if (!open(d.id)) return chat(`“Ah ah ah! First you climb ze <b>${DIFFS[order[i - 1]].name}</b> vall to ze top, ja? Zen ze ${d.name} vall is yours.”`, [{ label: 'Ok!', on: () => invite(onPick, true) }]);
      const go = () => (DG.howToSeen('climb') ? onPick(d.id) : DG.howTo('climb', () => onPick(d.id))); // the first climb ever: how it works
      if (d.id !== 'alpine') return go();
      chat(hasHat() ? "“Alpine, ja? Ze hardest vall I have! You already have my hat, so zis time it is just for ze glory. Viel Gl\u00fcck!”"
        : "“Alpine, ja? Wunderbar! If you collect <b>all</b> ze butterflies on zis one, I vill eat my hat!”",
        [{ label: "🏔️ Let's go!", on: go }, { label: 'Maybe not', cls: 'ghost', on: () => invite(onPick, true) }]);
    } })).concat(again ? [] : [{ label: '❓ How to play', cls: 'ghost', on: () => DG.howTo('climb', () => invite(onPick), true) }, { label: 'Maybe later', cls: 'ghost', on: () => onPick(null) }]));
  }

  /* ======================= the screen ======================= */
  let styled = false;
  function addStyle() {
    if (styled) return; styled = true;
    const st = document.createElement('style');
    st.textContent = `
.dc-wrap{position:fixed;inset:0;z-index:300;background:#8fd0f0;touch-action:none;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.dc-wrap canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.dc-hud{position:absolute;left:8px;right:8px;top:max(8px,env(safe-area-inset-top));display:flex;align-items:center;gap:8px;pointer-events:none;font-family:Fredoka,'Baloo 2',system-ui,sans-serif}
.dc-pill{pointer-events:auto;background:#fff7ea;border:2px solid #f0d2a8;border-radius:16px;box-shadow:0 3px 0 #e3bd8c;color:#5a3a22;font-weight:700;font-size:17px;padding:4px 11px;white-space:nowrap;line-height:1.3}
.dc-stars{letter-spacing:1px;font-size:19px;padding:3px 9px}.dc-stars i{font-style:normal;color:#f5b928;text-shadow:0 1px 0 #b77d0d}.dc-stars i.off{color:#d9c6ad;text-shadow:none}
.dc-time{min-width:74px;text-align:center;font-variant-numeric:tabular-nums}
.dc-sp{flex:1}.btn.dc-locked{background:#e6ddd0!important;color:#9a8b7a!important;border-color:#d6cab9!important;box-shadow:0 3px 0 #c9bba7!important;filter:grayscale(1)}.dc-lvl{font-size:14px;padding:5px 9px}@media (max-width:400px){.dc-lvl{display:none}}
.dc-btn{pointer-events:auto;width:44px;height:44px;border-radius:14px;border:2px solid #f0d2a8;background:#fff7ea;box-shadow:0 3px 0 #e3bd8c;color:#5a3a22;font:700 18px Fredoka,system-ui,sans-serif;display:grid;place-items:center;padding:0;cursor:pointer}
.dc-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #e3bd8c}
.dc-prog{position:absolute;right:max(10px,env(safe-area-inset-right));top:calc(max(8px,env(safe-area-inset-top)) + 62px);bottom:max(26px,env(safe-area-inset-bottom));width:12px;border-radius:8px;background:rgba(255,247,234,0.75);border:2px solid #f0d2a8;pointer-events:none}
.dc-prog b{position:absolute;left:0;right:0;bottom:0;border-radius:6px;background:linear-gradient(#7fd06a,#43a047)}
.dc-prog em{position:absolute;left:50%;width:22px;height:22px;margin:0 0 -11px -11px;border-radius:50%;background:#fff;border:2px solid #2f6fd6;box-shadow:0 2px 4px rgba(0,0,0,0.25)}
.dc-prog s{position:absolute;left:50%;top:-24px;transform:translateX(-30%);font-size:18px;text-decoration:none}
.dc-hint{position:absolute;left:50%;bottom:max(70px,calc(env(safe-area-inset-bottom) + 60px));transform:translateX(-50%);background:rgba(255,247,234,0.94);border:2px solid #f0d2a8;border-radius:18px;padding:8px 14px;color:#5a3a22;font:700 16px Fredoka,system-ui,sans-serif;white-space:nowrap;pointer-events:none;transition:opacity .4s}
.dc-pause{position:absolute;inset:0;background:rgba(40,30,20,0.45);display:none;align-items:center;justify-content:center;z-index:3}
.dc-pause.on{display:flex}
.dc-card{background:#fff7ea;border:3px solid #f0d2a8;border-radius:22px;padding:18px 20px;text-align:center;color:#5a3a22;font-family:Fredoka,system-ui,sans-serif;min-width:240px;box-shadow:0 6px 0 #e3bd8c}
.dc-card h3{margin:0 0 12px;font-size:24px}.dc-card .tn-btns{flex-direction:column}
@media (min-width:700px){.dc-pill{font-size:20px;padding:6px 14px}.dc-stars{font-size:23px}.dc-btn{width:52px;height:52px;font-size:21px}.dc-prog{width:16px}}`;
    document.head.appendChild(st);
  }

  /** Opens the wall. opts.onExit(result) runs while the screen is black on the way back ('won', 'lost' or 'quit'). */
  function open(opts) {
    opts = opts || {};
    addStyle();
    const pet = DG.pet();
    const wrap = document.createElement('div'); wrap.className = 'dc-wrap';
    wrap.innerHTML = `<canvas aria-label="The climbing wall. Swipe up, down, left or right to climb; arrow keys work too."></canvas>
      <div class="dc-hud"><button class="dc-btn dc-pz" aria-label="Pause">⏸︎</button><span class="dc-pill dc-stars" aria-label="Stars"></span><span class="dc-sp"></span><span class="dc-pill dc-lvl"></span><span class="dc-pill dc-time">0:00.0</span><span class="dc-pill dc-fly">🦋 0</span></div>
      <div class="dc-prog" aria-hidden="true"><b></b><em></em><s>🚩</s></div>
      <div class="dc-hint">Swipe up to climb!</div>
      <div class="dc-pause"><div class="dc-card"><h3>Paused</h3><div class="tn-btns"><button class="btn primary" data-p="go">▶︎ Keep climbing</button><button class="btn" data-p="again">↻ Start again</button><button class="btn ghost" data-p="quit">Back to the park</button></div></div></div>`;
    document.body.appendChild(wrap);
    const cv = wrap.querySelector('canvas'), ctx = cv.getContext('2d');
    const $ = (s) => wrap.querySelector(s);
    const lc = DG.lookColors ? DG.lookColors(pet.type, pet.look) : { base: '#fff3df', line: '#d9b38c' };

    /* ---------- the game ---------- */
    let S = null, seed = 0, fx = [], banner = null, shake = 0, diff = DIFFS[opts.diff] ? opts.diff : 'medium';
    const hooks = {
      start() { $('.dc-hint').style.opacity = 0; },
      move(dx, dy) { sfx('click'); rope.kick += dx * 0.9; rope.kickY += dy; },
      bump() { sfx('block'); },
      knock(cause) { sfx('hit'); shake = cause === 'rock' ? 0.12 : 0.2; popText(cause === 'bird' ? 'Ach! A bird!' : cause === 'swing' ? 'Wheee\u2026 oof!' : cause === 'rock' ? 'Achtung! Rock!' : 'Crumble!', '#ffe0d0'); },
      catch() { sfx('boing'); rope.snap = 1; },
      crumble(c, r) { sfx('block'); for (let i = 0; i < 14; i++) fx.push({ k: 'chip', x: c + rand(-0.3, 0.3), y: r + rand(-0.2, 0.2), vx: rand(-1.5, 1.5), vy: rand(0, 2), t: 0, L: rand(0.6, 1.1), s: rand(0.05, 0.12) }); },
      warn(c) { sfx('steam'); },
      drop() { sfx('whoosh'); },
      fly(f) { sfx('good'); popText('🦋 +1', '#ffd6ec'); for (let i = 0; i < 10; i++) fx.push({ k: 'spark', x: f.c + rand(-0.2, 0.2), y: f.r + rand(-0.2, 0.2), vx: rand(-2, 2), vy: rand(-1, 2.5), t: 0, L: 0.7, s: 0.07 }); },
      end(won) { setTimeout(() => finish(won), won ? 2600 : 900); if (won) { sfx('fanfare'); celebrate = 0; } },
    };
    function newGame() {
      seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
      S = makeSim(makeCourse(seed, diff), hooks); $('.dc-lvl').textContent = DIFFS[diff].name; fx = []; celebrate = -1; rope.x = 0; rope.kick = 0; rope.kickY = 0; rope.snap = 0;
      cam = 0; finished = false; $('.dc-hint').style.opacity = 1; hudKey = ''; chunkCache.clear(); buildChunks = true;
    }
    function popText(t, col) { banner = { t, col, life: 1.3 }; }

    /* ---------- layout ---------- */
    let W = 0, H = 0, dpr = 1, cw = 50, ch = 80, wallX = 0, wallW = 0, ds = 50, SPR = null, bgCv = null;
    const chunkCache = new Map(); let buildChunks = true;
    function resize() {
      dpr = window.dgDpr ? window.dgDpr() : Math.min(DG.PARK_GAP > 20 ? 1.5 : 2, window.devicePixelRatio || 1);
      W = wrap.clientWidth; H = wrap.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ch = clamp(H / 10.5, 56, 130);                     // about 10 rows on screen
      cw = Math.min((W - 44) / COLS, ch * 1.15);          // leave room for the progress bar
      wallW = cw * COLS; wallX = Math.round((W - wallW) / 2 - (W < 520 ? 6 : 0));
      ds = Math.min(cw * 1.1, ch * 0.8);
      SPR = makeSprites(Math.round(Math.min(cw, ch) * 0.62 * dpr));
      bgCv = null; chunkCache.clear();
    }
    const X = (c) => wallX + (c + 0.5) * cw;                // a column's middle on screen
    let cam = 0;                                             // the row at the camera's anchor
    const anchorY = () => H * 0.64;
    const Y = (r) => anchorY() - (r - cam) * ch;            // a row's middle on screen

    /* ---------- the backdrop: sky, mountains, lake and hills, rising into view as you climb ---------- */
    /* the backdrop's clouds, cut out of the painting: they drift slowly across the sky, behind the mountains */
    const CLOUDS = [['A', 80, 96, 6], ['C', 724, 18, 4.5], ['s1', 552, 54, 7.5], ['s3', 0, 146, 9], ['s5', 84, 100, 8]].map(([k, x, y, v]) => ({ k, x, y, v, im: null }));
    const SKYLINE = [[0, 215], [60, 230], [170, 240], [255, 240], [275, 225], [300, 207], [315, 205], [345, 230], [360, 225], [400, 205], [440, 165], [470, 120], [500, 95], [515, 85], [530, 95], [560, 120], [590, 150], [605, 168], [625, 165], [640, 180], [665, 185], [690, 155], [715, 132], [740, 150], [760, 170], [790, 185], [810, 170], [840, 150], [865, 125], [885, 115], [900, 110]]; // the mountain tops, traced from the painting
    function drawClouds(g, px, py, k) {
      const t = performance.now() / 1000;
      g.save(); g.beginPath(); g.moveTo(px - 10, py - 4000); SKYLINE.forEach(([x, y]) => g.lineTo(px + x * k, py + y * k)); g.lineTo(px + 910 * k, py - 4000); g.closePath(); g.clip();
      for (const c of CLOUDS) {
        if (!c.im) { const src = asset('cloud_' + c.k); if (!src) continue; c.im = Object.assign(new Image(), { src }); }
        if (!c.im.complete || !c.im.naturalWidth) continue;
        const w = c.im.naturalWidth, span = 900 + w + 60, x = ((c.x + c.v * t + w) % span + span) % span - w;
        g.drawImage(c.im, px + x * k, py + c.y * k, w * k, c.im.naturalHeight * k);
      }
      g.restore();
    }
    let picImg; const backdropPic = () => { if (picImg === undefined) { const src = asset('backdrop'); picImg = src ? Object.assign(new Image(), { src }) : null; } return picImg; };
    function makeBackdrop() {
      const BH = Math.round(H * 1.7), c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(BH * dpr);
      const g = c.getContext('2d'); g.scale(dpr, dpr); const hz = BH * 0.56, R = rng(77);
      const pic = backdropPic();
      if (pic && pic.complete && pic.naturalWidth) { // the painted valley: its far shore sits on the horizon, extra sky above and meadow below
        const iw = pic.naturalWidth, ih = pic.naturalHeight, k = Math.max(W / iw, (BH * 0.72) / ih), dw = iw * k, dh = ih * k, top = hz - ih * 0.4 * k;
        g.fillStyle = '#6aadf5'; g.fillRect(0, 0, W, top + 1); // its own sky blue above
        g.drawImage(pic, (W - dw) / 2, top, dw, dh);
        if (top + dh < BH) g.drawImage(pic, 0, ih - 2, iw, 2, (W - dw) / 2, top + dh - 1, dw, BH - top - dh + 1);
        return { c, BH, hz, ok: true, px: (W - dw) / 2, py: top, pk: dw / 900 }; // where the picture sits (it is 900 px wide), for the drifting clouds
      }
      const sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#6fb9ee'); sky.addColorStop(0.7, '#a9dcf5'); sky.addColorStop(1, '#e4f4f6'); g.fillStyle = sky; g.fillRect(0, 0, W, hz + 2);
      g.fillStyle = 'rgba(255,244,200,0.9)'; g.beginPath(); g.arc(W * 0.78, hz * 0.3, Math.min(W, H) * 0.07, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,244,200,0.25)'; g.beginPath(); g.arc(W * 0.78, hz * 0.3, Math.min(W, H) * 0.13, 0, TAU); g.fill();
      for (let i = 0; i < 6; i++) { const x = R() * W, y = hz * (0.12 + R() * 0.45), s = 30 + R() * 50; g.fillStyle = 'rgba(255,255,255,0.85)'; for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(x + j * s * 0.5, y - (j % 2) * s * 0.18, s * 0.45, s * 0.24, 0, 0, TAU); g.fill(); } }
      const ridge = (base, amp, col, snow, n) => { const pts = []; for (let i = 0; i <= n; i++) pts.push([(i / n) * W, base - (i % 2 ? amp * (0.6 + R() * 0.5) : amp * R() * 0.3)]);
        g.fillStyle = col; g.beginPath(); g.moveTo(0, hz + 10); pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(W, hz + 10); g.fill();
        if (snow) { g.fillStyle = 'rgba(255,255,255,0.92)'; pts.forEach(([x, y], i) => { if (i % 2 && i < pts.length - 1) { const a = pts[i - 1], b = pts[i + 1], k = 0.28; g.beginPath(); g.moveTo(x, y); g.lineTo(lerp(x, a[0], k), lerp(y, a[1], k)); g.lineTo(lerp(x, x, 0.5), y + (Math.max(a[1], b[1]) - y) * 0.22); g.lineTo(lerp(x, b[0], k), lerp(y, b[1], k)); g.fill(); } }); } };
      ridge(hz - 10, hz * 0.4, '#9db8d6', true, 9); ridge(hz, hz * 0.24, '#7fa6c4', true, 12); ridge(hz + 6, hz * 0.12, '#6f9a74', false, 16);
      const lk = g.createLinearGradient(0, hz, 0, BH); lk.addColorStop(0, '#5aa557'); lk.addColorStop(1, '#3f8b45'); g.fillStyle = lk; g.fillRect(0, hz + 4, W, BH - hz);
      g.fillStyle = '#7cc6e8'; g.beginPath(); g.ellipse(W * 0.3, hz + BH * 0.08, W * 0.32, BH * 0.035, 0, 0, TAU); g.fill(); // a lake
      g.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 6; i++) g.fillRect(W * (0.12 + R() * 0.35), hz + BH * (0.07 + R() * 0.03), 10 + R() * 30, 1.5);
      for (let i = 0; i < 70; i++) { const x = R() * W, y = hz + 14 + R() * (BH - hz) * 0.9, s = 6 + (y - hz) * 0.05; if (Math.abs(x - W * 0.3) < W * 0.3 && Math.abs(y - hz - BH * 0.08) < BH * 0.04) continue; g.fillStyle = R() < 0.5 ? '#2f7a3c' : '#3a8a44'; g.beginPath(); g.moveTo(x, y - s * 2.2); g.lineTo(x - s, y); g.lineTo(x + s, y); g.fill(); }
      return { c, BH, hz };
    }

    /* ---------- the wall, drawn in chunks of five rows and kept (rock, moss, flowers, ledges, trees and ordinary holds) ---------- */
    const CH_ROWS = 5;
    let faceImg; const wallFace = () => { if (faceImg === undefined) { const src = asset('wall'); faceImg = src ? Object.assign(new Image(), { src }) : null; } return faceImg; };
    function chunk(k) {
      if (chunkCache.has(k)) { const v = chunkCache.get(k); chunkCache.delete(k); chunkCache.set(k, v); return v; }
      const r0 = k * CH_ROWS, top = r0 + CH_ROWS - 0.5, hpx = CH_ROWS * ch, c = document.createElement('canvas');
      c.width = Math.round(W * dpr); c.height = Math.round(hpx * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr);
      const yOf = (r) => (top - r) * ch; // a row's middle in this chunk
      // the rock face, with an uneven edge
      const edge = (r, side) => { const R = rng(r * 131 + side * 7 + 5); return (side < 0 ? wallX - 10 : wallX + wallW + 10) + side * (R() * 12) + (r < 2 ? side * 26 : 0); };
      g.beginPath(); for (let r = r0 - 1; r <= r0 + CH_ROWS + 1; r += 0.5) { const y = yOf(r); g.lineTo(edge(Math.floor(r * 2), -1), y); }
      for (let r = r0 + CH_ROWS + 1; r >= r0 - 1; r -= 0.5) g.lineTo(edge(Math.floor(r * 2), 1), yOf(r)); g.closePath();
      const base = g.createLinearGradient(wallX, 0, wallX + wallW, 0); base.addColorStop(0, '#a88a68'); base.addColorStop(0.5, '#c4a681'); base.addColorStop(1, '#a08262');
      const REF = DG.Climb.ref || {};
      g.save(); if (REF.greenOnly) g.globalAlpha = 0; g.fillStyle = base; g.fill(); g.clip();
      const face = wallFace(); let faceDrawn = false;
      if (face && face.complete && face.naturalWidth) { // the painted rock face, repeating seamlessly up the wall
        const k = (wallW + 60) / face.naturalWidth, tileH = face.naturalHeight * k, x0 = wallX - 30;
        let y = ((top * ch) % tileH) - tileH; while (y > 0) y -= tileH;
        for (; y < hpx; y += tileH) g.drawImage(face, x0, y, wallW + 60, tileH);
        faceDrawn = true;
      }
      if (!faceDrawn) for (let r = r0 - 1; r <= r0 + CH_ROWS; r++) { // (stand-in while the picture loads) rock plates, cracks, strata, moss
        const R = rng(r * 9173 + 11), y = yOf(r);
        for (let i = 0; i < 9; i++) {
          const px = wallX - 10 + R() * (wallW + 20), py = y + (R() - 0.5) * ch, w = cw * (0.8 + R() * 1.6), h = ch * (0.4 + R() * 0.6);
          g.fillStyle = `rgba(${R() < 0.5 ? '255,240,215' : '90,65,40'},${0.06 + R() * 0.1})`; g.beginPath();
          for (let j = 0; j < 6; j++) { const a = (j / 6) * TAU + R() * 0.4; g.lineTo(px + Math.cos(a) * w * 0.5, py + Math.sin(a) * h * 0.5); } g.closePath(); g.fill();
          g.strokeStyle = 'rgba(80,55,35,0.25)'; g.lineWidth = 1.2; g.stroke();
        }
        g.strokeStyle = 'rgba(70,48,30,0.35)'; g.lineWidth = 1.4; g.beginPath(); let cx = wallX + R() * wallW, cy = y - ch * 0.5; g.moveTo(cx, cy);
        for (let j = 0; j < 4; j++) { cx += (R() - 0.5) * cw * 0.8; cy += ch * 0.28; g.lineTo(cx, cy); } g.stroke(); // a crack
        if (R() < 0.7) { // a patch of moss, sometimes with flowers
          const mx = R() < 0.6 ? (R() < 0.5 ? wallX + R() * cw : wallX + wallW - R() * cw) : wallX + R() * wallW, my = y + (R() - 0.5) * ch, ms = cw * (0.3 + R() * 0.4);
          for (let j = 0; j < 7; j++) { g.fillStyle = j % 2 ? '#6fae48' : '#5c9a3c'; g.beginPath(); g.ellipse(mx + (R() - 0.5) * ms * 1.6, my + (R() - 0.5) * ms * 0.7, ms * 0.45, ms * 0.3, 0, 0, TAU); g.fill(); }
          if (R() < 0.45) for (let j = 0; j < 3; j++) { g.fillStyle = pick(['#fff', '#ffd1e3', '#ffe680']); const fx0 = mx + (R() - 0.5) * ms * 1.4, fy0 = my + (R() - 0.5) * ms * 0.5; for (let p = 0; p < 5; p++) { const a = (p / 5) * TAU; g.beginPath(); g.arc(fx0 + Math.cos(a) * 2.4, fy0 + Math.sin(a) * 2.4, 1.8, 0, TAU); g.fill(); } g.fillStyle = '#f5b928'; g.beginPath(); g.arc(fx0, fy0, 1.5, 0, TAU); g.fill(); }
        }
      }
      // shade toward the edges, so it reads as a rounded tower
      const sh = g.createLinearGradient(wallX - 20, 0, wallX + wallW + 20, 0); sh.addColorStop(0, 'rgba(50,30,15,0.35)'); sh.addColorStop(0.12, 'rgba(50,30,15,0)'); sh.addColorStop(0.88, 'rgba(50,30,15,0)'); sh.addColorStop(1, 'rgba(50,30,15,0.4)');
      g.fillStyle = sh; if (!REF.rockOnly) g.fillRect(0, 0, W, hpx); g.restore(); g.globalAlpha = REF.greenOnly ? 0 : 1;
      g.strokeStyle = 'rgba(70,45,25,0.6)'; g.lineWidth = 2; g.beginPath(); for (let r = r0 - 1; r <= r0 + CH_ROWS + 1; r += 0.5) g.lineTo(edge(Math.floor(r * 2), -1), yOf(r)); g.stroke();
      g.beginPath(); for (let r = r0 - 1; r <= r0 + CH_ROWS + 1; r += 0.5) g.lineTo(edge(Math.floor(r * 2), 1), yOf(r)); g.stroke();
      // ledges and holds
      g.globalAlpha = 1; if (REF.rockOnly || REF.greenOnly) { chunkCache.set(k, c); return c; }
      for (let r = r0 - 1; r <= r0 + CH_ROWS; r++) {
        if (r < 0 || r >= ROWS) continue; const row = S.course.rows[r], y = yOf(r);
        if (row.ledge) drawLedge(g, y, r); else for (let c = 0; c < COLS; c++) if (row.holds[c] && !row.crumbly[c]) drawHold(g, c, y, row.look[c]);
      }
      if (!faceDrawn && wallFace()) return c; // the rock picture is still loading: draw this chunk again next frame
      if (!SPR.hold.every(artReady)) return c; // (drawn with stand-ins while the art loads: draw it again next frame)
      chunkCache.set(k, c); if (chunkCache.size > 5) chunkCache.delete(chunkCache.keys().next().value);
      return c;
    }
    function drawLedge(g, y, r) {
      const R = rng(r * 313 + 1), x0 = wallX - 14, x1 = wallX + wallW + 14, ty = y + ch * 0.28, th = ch * 0.22;
      g.fillStyle = 'rgba(40,25,10,0.28)'; g.beginPath(); g.ellipse((x0 + x1) / 2, ty + th + 4, (x1 - x0) * 0.5, th * 0.5, 0, 0, TAU); g.fill();
      g.fillStyle = '#9b7b58'; g.beginPath(); g.moveTo(x0, ty); for (let i = 0; i <= 10; i++) g.lineTo(lerp(x0, x1, i / 10), ty + th + (R() - 0.3) * 4); g.lineTo(x1, ty); g.closePath(); g.fill();
      g.fillStyle = '#c3a37c'; g.fillRect(x0, ty - 3, x1 - x0, 6);
    }
    function holdPos(c, y, lk) { return { x: X(c) + lk.dx * cw, y: y + lk.dy * ch * 0.6 }; }
    function drawHold(g, c, y, lk, spr, shakeX) {
      const p = holdPos(c, y, lk), s = Math.min(cw, ch) * 0.62 * lk.sz, im = img(spr || SPR.hold[lk.kind]);
      g.save(); g.translate(p.x + (shakeX || 0), p.y); g.rotate(lk.rot * 0.5); g.drawImage(im, -s / 2, -s / 2, s, s); g.restore();
    }

    /* ---------- the climber, harness and rope ---------- */
    const rope = { x: 0, v: 0, kick: 0, kickY: 0, snap: 0 };
    function climberPos() {
      const P = S.p, s = ds, t = S.t;
      let x = X(0), y = Y(0), rot = 0, hop = 0, reach = 0, mood = 'happy', back = true, swing = 0;
      if (P.state === 'climb' || P.state === 'win' || P.state === 'out') {
        const q = S.pos(); x = wallX + (q.x + 0.5) * cw; y = Y(q.y);
        if (P.mt < 1) { hop = Math.sin(P.mt * Math.PI) * 4; reach = Math.sin(P.mt * Math.PI); rot = (P.c - P.fc) * 0.18 * Math.sin(P.mt * Math.PI); }
        const lk = S.course.rows[P.r].look[P.c]; if (P.mt >= 1 && !S.course.rows[P.r].ledge) { x += lk.dx * cw * 0.5; }
      } else if (P.state === 'fall') { const k = P.st / FALL_T; x = wallX + (lerp(P.fallX, P.c, k) + 0.5) * cw; y = Y(lerp(P.dropFrom, P.r - 0.35, k * k)); rot = Math.sin(k * 9) * 0.25; mood = 'dizzy'; }
      else if (P.state === 'dangle') { const k = P.st; swing = Math.sin(k * 7) * Math.exp(-k * 2.2) * 0.55; x = X(P.c) + swing * cw; y = Y(P.r - 0.35 + 0.35 * (1 - Math.cos(Math.min(1, k / DANGLE_T) * Math.PI)) / 2 + Math.sin(k * 10) * 0.05 * Math.exp(-k * 3)); rot = -swing * 0.5; mood = 'dizzy'; }
      else if (P.state === 'regrip') { const k = ease(P.st / REGRIP_T); x = X(P.c); y = Y(P.r - 0.17 * (1 - k)); reach = 1 - k; }
      if (P.state === 'win' && celebrate >= 0) { back = celebrate > 0.6; mood = 'joy'; hop = Math.abs(Math.sin(celebrate * 6)) * 10; if (celebrate > 0.6) back = false; }
      return { x, y: y + s * 0.4, s, rot, hop, reach, mood, back, swing, t };
    }
    function drawRope(cp) {
      const ax = wallX + wallW / 2, ay = Y(SUMMIT + 0.75), hx = cp.x, hy = cp.y - cp.s * 0.32 - cp.hop;
      const taut = S.p.state === 'dangle' || S.p.state === 'fall' ? 1 : S.p.state === 'regrip' ? 0.5 : 0;
      const slack = (1 - taut) * (cw * 0.35 + Math.sin(S.t * 1.3) * cw * 0.05) + rope.x;
      g2.strokeStyle = '#1f4fa8'; g2.lineWidth = Math.max(2, cp.s * 0.055); g2.lineCap = 'round';
      g2.beginPath(); g2.moveTo(hx, hy); g2.bezierCurveTo(hx + slack, hy - ch * 1.2, ax + slack * 0.3, Math.max(ay, hy - ch * 6), ax, ay); g2.stroke();
      g2.strokeStyle = 'rgba(255,255,255,0.45)'; g2.lineWidth = Math.max(1, cp.s * 0.02); g2.setLineDash([4, 5]); g2.stroke(); g2.setLineDash([]);
    }
    function drawClimber(cp) {
      const P = S.p;
      if (P.state === 'climb' && P.inv > 0 && Math.sin(S.t * 30) > 0.3) g2.globalAlpha = 0.45;
      g2.fillStyle = 'rgba(40,25,10,0.28)'; g2.beginPath(); g2.ellipse(cp.x + 6, cp.y - cp.s * 0.35, cp.s * 0.42, cp.s * 0.38, 0, 0, TAU); g2.fill(); // its shadow on the rock
      // hands reaching for holds (behind the body when seen from the back)
      const hand = (side, up) => { const hx = cp.x + side * cp.s * 0.42, hy = cp.y - cp.s * (0.62 + up * 0.25) - cp.hop; g2.fillStyle = lc.base; g2.strokeStyle = lc.line; g2.lineWidth = Math.max(1, cp.s * 0.03); g2.beginPath(); g2.ellipse(hx, hy, cp.s * 0.1, cp.s * 0.12, 0, 0, TAU); g2.fill(); g2.stroke(); };
      if (cp.back && P.state !== 'fall' && P.state !== 'dangle') { const a = Math.sin(S.t * 1.5) * 0.15; hand(-1, (cp.reach * (P.lastDx < 0 ? 1 : 0.3)) + a); hand(1, (cp.reach * (P.lastDx > 0 ? 1 : 0.3)) - a); }
      g2.save(); g2.translate(cp.x, cp.y - cp.hop); g2.rotate(cp.rot); g2.translate(-cp.x, -(cp.y - cp.hop));
      DG.draw.dumpling(g2, Object.assign({ type: pet.type }, pet, { x: cp.x, y: cp.y - cp.hop, size: cp.s, t: S.t, back: cp.back, shadow: false, mood: cp.mood, blink: (S.t % 3.3) < 0.12, stage: DG.stageIndex ? DG.stageIndex() : 1 }));
      // the harness: a waist belt with a belay loop
      const u = cp.s / 2, by = cp.y - cp.hop - cp.s * 0.3;
      g2.strokeStyle = '#2f6fd6'; g2.lineWidth = Math.max(2, u * 0.12); g2.lineCap = 'round';
      g2.beginPath(); g2.ellipse(cp.x, by, u * 0.92, u * 0.2, 0, 0.05 * Math.PI, 0.95 * Math.PI); g2.stroke();
      g2.fillStyle = '#c9ced6'; g2.strokeStyle = '#6b7280'; g2.lineWidth = Math.max(1, u * 0.04); g2.beginPath(); g2.ellipse(cp.x, by + u * 0.15, u * 0.1, u * 0.14, 0, 0, TAU); g2.fill(); g2.stroke(); // carabiner
      g2.restore(); g2.globalAlpha = 1;
    }

    /* ---------- drawing ---------- */
    let g2 = ctx, celebrate = -1, finished = false;
    function draw(dt) {
      const g = ctx; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const P = S.p, pr = S.pos();
      // the camera rises with you (and past the top when you win, to see the view)
      const target = P.state === 'win' ? SUMMIT + 2.6 : P.state === 'fall' || P.state === 'dangle' ? lerp(P.dropFrom, P.r, 0.5) : pr.y;
      cam += (clamp(target, 1.4, SUMMIT + 2.6) - cam) * (1 - Math.exp(-dt * (P.state === 'win' ? 1.6 : 6)));
      const sx = shake > 0 ? Math.sin(S.t * 80) * shake * 10 : 0; shake = Math.max(0, shake - dt);
      g.save(); g.translate(sx, 0);
      // backdrop
      if (!bgCv || (!bgCv.ok && backdropPic() && backdropPic().complete)) bgCv = makeBackdrop(); // (drawn again once the picture has loaded)
      const prog = clamp((cam - 1.4) / (SUMMIT + 1.2), 0, 1), hzScreen = lerp(H * 0.12, H * 0.6, prog);
      g.drawImage(bgCv.c, 0, hzScreen - bgCv.hz, W, bgCv.BH); if (hzScreen - bgCv.hz > 0) { g.fillStyle = bgCv.ok ? '#6aadf5' : '#6fb9ee'; g.fillRect(0, 0, W, hzScreen - bgCv.hz + 1); }
      if (bgCv.ok) drawClouds(g, bgCv.px, hzScreen - bgCv.hz + bgCv.py, bgCv.pk);
      // the summit: a grassy top and a flag
      const topY = Y(SUMMIT) + ch * 0.28;
      // wall chunks on screen
      const rTop = cam + (anchorY() + ch) / ch, rBot = cam - (H - anchorY() + ch) / ch;
      for (let k = Math.max(0, Math.floor(rBot / CH_ROWS)); k <= Math.min(Math.floor((ROWS - 1) / CH_ROWS), Math.floor(rTop / CH_ROWS)); k++) {
        const cc = chunk(k), yTop = Y(k * CH_ROWS + CH_ROWS - 0.5); g.drawImage(cc, 0, yTop, W, CH_ROWS * ch);
      }
      if (Y(0) < H + ch) { g.fillStyle = '#000'; g.fillRect(0, Y(0) + ch * 0.45, W, H); } // below the ground: plain black
      if (topY > -ch * 3 && topY < H + ch * 2) drawSummit(g, topY);
      g2 = g;
      // crumbly holds (alive: they shake under you and shed grit)
      const r0 = Math.max(0, Math.floor(rBot)), r1 = Math.min(ROWS - 1, Math.ceil(rTop));
      for (let r = r0; r <= r1; r++) {
        const row = S.course.rows[r]; if (row.ledge) continue;
        for (let c = 0; c < COLS; c++) {
          if (!row.crumbly[c] || !row.holds[c]) continue;
          const bk = S.broken.get(c + ',' + r);
          if (bk !== undefined) { const k = (S.t - bk) / CRUMBLE_BACK; if (k > 0.75) { g.globalAlpha = (k - 0.75) * 4; drawHold(g, c, Y(r), row.look[c], SPR.crumbly); g.globalAlpha = 1; } continue; }
          const on = P.state === 'climb' && P.mt >= 1 && P.c === c && P.r === r, f = on ? P.onT / (row.fragile[c] ? CRUMBLE_T / 2 : CRUMBLE_T) : 0;
          drawHold(g, c, Y(r), row.look[c], row.fragile[c] ? SPR.fragile : SPR.crumbly, on ? Math.sin(S.t * (30 + f * 30)) * (1 + f * 3) : 0);
          if (on && Math.random() < dt * (6 + f * 20)) fx.push({ k: 'chip', x: c + rand(-0.25, 0.25), y: r - 0.1, vx: rand(-0.5, 0.5), vy: 0, t: 0, L: rand(0.4, 0.8), s: rand(0.03, 0.07) });
        }
      }
      // butterflies
      S.course.flies.forEach((f, i) => {
        if (S.got.has(i) || f.r < r0 - 1 || f.r > r1 + 1) return;
        const lk = S.course.rows[f.r].look[f.c], x = X(f.c) + Math.sin(S.t * 1.7 + f.ph) * cw * 0.22 + lk.dx * cw * 0.3, y = Y(f.r) - ch * 0.18 + Math.sin(S.t * 2.3 + f.ph) * ch * 0.1;
        const s = Math.min(cw, ch) * 0.6, im = img(SPR.fly[(Math.floor(S.t * 9 + f.ph * 3) % 2)]);
        g.globalAlpha = 0.25; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x + 4, y + s * 0.5, s * 0.25, s * 0.07, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
        g.drawImage(im, x - s / 2, y - s * 0.43, s, s * 0.86);
      });
      // Arnold, cheering you on from the bottom
      if (Y(0) < H + ch * 2) drawAlBelay(g);
      // rope, then you
      const cp = climberPos(); if (S.p.state !== 'win') drawRope(cp); drawClimber(cp);
      // birds
      for (let r = r0; r <= r1; r++) {
        const ln = S.course.rows[r].lane; if (!ln) continue;
        if (ln.kind === 'swing') { drawSwinger(g, ln, r); continue; }
        for (let i = 0; i < ln.x0.length; i++) {
          const bx = S.birdX(ln, i, S.t), x = wallX + (bx + 0.5) * cw, y = Y(r) - ch * 0.08 + Math.sin(S.t * 4 + i + ln.phase) * ch * 0.05;
          const fade = clamp(1 - (Math.abs(bx - 3) - 4.2) / 1.2, 0, 1); if (fade <= 0) continue;
          const w = Math.min(cw, ch) * 0.62 * 1.3 * 1.15, im = img(SPR.bird[[0, 1, 2, 1][Math.floor(S.t * 10 * (0.6 + ln.speed * 0.15) + i) % 4]]);
          g.globalAlpha = fade; g.save(); g.translate(x, y); if (ln.dir < 0) g.scale(-1, 1); g.drawImage(im, -w / 2, -w * 0.4, w, w * 0.8); g.restore(); g.globalAlpha = 1;
        }
      }
      // falling rocks: dust and pebbles first, then the rock
      for (const k of S.rocks) {
        const x = X(k.c);
        if (!k.falling) {
          const a = clamp(1.4 - k.warn, 0.3, 1); const dg = g.createLinearGradient(0, 0, 0, H * 0.7); dg.addColorStop(0, `rgba(215,195,165,${0.22 * a})`); dg.addColorStop(1, 'rgba(215,195,165,0)'); g.fillStyle = dg; g.fillRect(x - cw * 0.3, 0, cw * 0.6, H * 0.7); // a soft haze of dust down the column
          if (Math.random() < dt * 30) fx.push({ k: 'pebble', x: k.c + rand(-0.3, 0.3), y: cam + (anchorY() / ch) + 0.3, vx: rand(-0.3, 0.3), vy: -rand(3, 6), t: 0, L: 1.4, s: rand(0.04, 0.09) });
          g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = `700 ${Math.round(Math.min(cw, ch) * 0.5)}px Fredoka, sans-serif`; g.textAlign = 'center';
          g.globalAlpha = 0.6 + Math.sin(S.t * 18) * 0.4; g.fillText('⚠️', x, 92 + Math.min(cw, ch) * 0.2); g.globalAlpha = 1;
        } else {
          const y = Y(k.y), s = Math.min(cw, ch) * 0.62 * 1.1 * 1.2;
          g.fillStyle = 'rgba(40,25,10,0.25)'; g.beginPath(); g.ellipse(x + 8, y + 8, s * 0.42, s * 0.36, 0, 0, TAU); g.fill();
          g.save(); g.translate(x, y); g.rotate(k.rot); g.drawImage(img(SPR.rock), -s / 2, -s / 2, s, s); g.restore();
        }
      }
      // bits flying about
      for (let i = fx.length - 1; i >= 0; i--) {
        const f = fx[i]; f.t += dt; if (f.t > f.L) { fx.splice(i, 1); continue; }
        f.vy -= (f.k === 'spark' ? 2 : f.k === 'conf' ? 3 : 9) * dt; f.x += f.vx * dt; f.y += f.vy * dt;
        const x = wallX + (f.x + 0.5) * cw, y = Y(f.y), s = f.s * Math.min(cw, ch) * 1.6;
        g.globalAlpha = 1 - f.t / f.L;
        g.fillStyle = f.col || (f.k === 'spark' ? '#ffe680' : f.k === 'chip' ? '#a07b4c' : '#8d7c66'); g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
      if (celebrate >= 0) { celebrate += dt; if (celebrate < 2.6 && Math.random() < dt * 40) fx.push({ k: 'conf', col: pick(['#ffd84a', '#ff7aa8', '#7fd8ff', '#9be58a', '#fff', '#c9b6ff']), x: S.p.c + rand(-2.5, 2.5), y: SUMMIT + rand(1, 3), vx: rand(-1, 1), vy: rand(0, 2), t: 0, L: 1.6, s: 0.08 }); }
      if (banner) { banner.life -= dt; if (banner.life <= 0) banner = null; else { g.globalAlpha = Math.min(1, banner.life * 3); g.font = `700 ${Math.round(Math.min(26, W * 0.06))}px Fredoka, sans-serif`; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(60,35,15,0.7)'; g.strokeText(banner.t, W / 2, H * 0.3); g.fillStyle = banner.col; g.fillText(banner.t, W / 2, H * 0.3); g.globalAlpha = 1; } }
      g.restore();
    }
    // a young dumpling swinging side to side on a rope tied to a bolt higher up, whooping as it goes
    const KIDS = [['bao', 'pink'], ['gyoza', 'mint'], ['soup', 'sky'], ['bao', 'mango'], ['gyoza', 'taro'], ['soup', 'peach']];
    function drawSwinger(g, ln, r) {
      const k = KIDS[ln.kid % KIDS.length], sx = S.swingX(ln, S.t), v = Math.cos(ln.w * S.t + ln.ph);
      const px = wallX + (ln.cx + 0.5) * cw, py = Y(r + 2.7), x = wallX + (sx + 0.5) * cw, lift = (1 - Math.sqrt(Math.max(0, 1 - ((sx - ln.cx) / (ln.A + 1.8)) ** 2))) * ch * 0.6, y = Y(r) + ch * 0.12 - lift;
      g.fillStyle = '#7a5230'; g.beginPath(); g.ellipse(px, py, cw * 0.22, ch * 0.08, 0, 0, TAU); g.fill(); g.fillStyle = '#9aa3ad'; g.beginPath(); g.arc(px, py, 4, 0, TAU); g.fill(); // the bolt it hangs from
      const s = ds * 0.78, seatY = y - s * 0.05;
      const hy = seatY - s * 0.14; // where the rope clips onto its harness
      g.strokeStyle = '#1f4fa8'; g.lineWidth = Math.max(2, s * 0.055); g.lineCap = 'round'; g.beginPath(); g.moveTo(px, py); g.lineTo(x, hy); g.stroke(); // the same rope as yours
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = Math.max(1, s * 0.02); g.setLineDash([4, 5]); g.stroke(); g.setLineDash([]);
      g.fillStyle = 'rgba(40,25,10,0.22)'; g.beginPath(); g.ellipse(x + 8, y + 6, s * 0.4, s * 0.12, 0, 0, TAU); g.fill();
      DG.draw.dumpling(g, { type: k[0], look: { color: k[1], eyes: 'sparkle', cheeks: 'blush' }, x, y: seatY, size: s, t: S.t, stage: 0, mood: 'joy', flip: v < 0, rot: -v * 0.25, shadow: false, blink: (S.t % 2.9) < 0.1 });
      // its harness: a waist belt and a clip, tilting with the swing
      const u = s / 2; g.save(); g.translate(x, seatY); g.rotate(-v * 0.25); g.translate(-x, -seatY);
      g.strokeStyle = '#2f6fd6'; g.lineWidth = Math.max(2, u * 0.12); g.beginPath(); g.ellipse(x, seatY - s * 0.12, u * 0.92, u * 0.2, 0, 0.05 * Math.PI, 0.95 * Math.PI); g.stroke();
      g.fillStyle = '#c9ced6'; g.strokeStyle = '#6b7280'; g.lineWidth = Math.max(1, u * 0.04); g.beginPath(); g.ellipse(x, seatY - s * 0.12 + u * 0.15, u * 0.1, u * 0.14, 0, 0, TAU); g.fill(); g.stroke();
      g.restore();
      // says it once, the first time you see it swing high, and the word stays a few seconds before fading
      if (ln.weeT == null && Math.abs(v) > 0.92) ln.weeT = S.t;
      const wa = ln.weeT == null ? 0 : S.t - ln.weeT;
      if (ln.weeT != null && wa < 3) { g.save(); g.globalAlpha = Math.min(1, wa * 6, (3 - wa) / 0.5); g.font = `700 ${Math.round(s * 0.32)}px Fredoka, sans-serif`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(60,35,15,0.6)'; g.lineWidth = 3; const wy = seatY - s * 1.05 - wa * s * 0.06; g.strokeText('Wheee!', x, wy); g.fillText('Wheee!', x, wy); g.restore(); }
    }
    let topImg, poleImg, clothImg; const climbPic = (k) => { const src = asset(k); return src ? Object.assign(new Image(), { src }) : null; };
    function drawSummit(g, topY) { // the painted clifftop crowning the wall, and the flag in the middle of it
      if (topImg === undefined) { topImg = climbPic('top'); poleImg = climbPic('flag_pole'); clothImg = climbPic('flag_cloth'); }
      const P = S.p, rim = Y(SUMMIT + 0.5); // the wall's top edge
      const ok = (im) => im && im.complete && im.naturalWidth;
      if (ok(topImg)) { const w = wallW + 60, h = w * topImg.naturalHeight / topImg.naturalWidth; g.drawImage(topImg, wallX - 30, rim - h * 0.34, w, h); }
      if (ok(poleImg) && ok(clothImg)) {
        const k = (ch * 1.75) / 530, pw = poleImg.naturalWidth * k, ph = poleImg.naturalHeight * k; // pole and cloth share one scale (they're cut from one picture)
        const cx = wallX + wallW / 2, base = rim + ch * 0.04, poleX = cx - 62 * k; // the pole's middle sits at cx (62 px into its picture); its stone base stands on the clifftop
        g.drawImage(poleImg, poleX, base - ph, pw, ph);
        const up = P.state === 'win' ? clamp(celebrate / 1.2, 0, 1) : 0, e = 1 - (1 - up) * (1 - up); // the flag runs up the pole when you win
        const cwid = clothImg.naturalWidth * k, chei = clothImg.naturalHeight * k, lowY = base - ph * 0.5, highY = base - ph + 90 * k;
        const ty = lerp(lowY, highY, e), lx = cx - 22 * k; // its clamps wrap the pole
        const SL = 24, sw = clothImg.naturalWidth / SL; // a gentle ripple: strips that wave more the further they are from the pole
        for (let i = 0; i < SL; i++) {
          const f = i / SL, dy = Math.sin(S.t * 5 - f * 6) * f * chei * 0.09, sq = 1 - Math.cos(S.t * 5 - f * 6) * f * 0.03;
          g.drawImage(clothImg, i * sw, 0, sw + 0.6, clothImg.naturalHeight, lx + i * sw * k * sq, ty + dy, sw * k * sq + 0.6, chei);
        }
      }
      if (P.state !== 'win') { g.fillStyle = '#6b7280'; g.beginPath(); g.arc(wallX + wallW / 2, Y(SUMMIT + 0.75), 5, 0, TAU); g.fill(); } // the rope's anchor
    }


    function drawAlBelay(g) {
      const x = X(0) + cw * 0.15, y = Y(0) + ch * 0.36, s = ds * 1.05, t = S.t;
      const cheer = S.p.state === 'win' || (S.p.state === 'climb' && S.p.mt < 1 && S.p.r < 4);
      DG.draw.dumpling(g, { type: AL.type, look: AL.look, x, y, size: s, t, stage: 1, mood: S.p.state === 'dangle' ? 'sad' : cheer ? 'joy' : 'happy', hop: cheer ? Math.abs(Math.sin(t * 6)) * 3 : 0, blink: (t % 3.6) < 0.12, flip: false });
      drawAlHat(g, x, y, s);
    }

    /* ---------- HUD ---------- */
    let hudKey = '';
    function hud() {
      const key = S.stars + '|' + S.flies + '|' + Math.floor(S.clock * 10) + '|' + Math.round(S.pos().y * 4);
      if (key === hudKey) return; hudKey = key;
      $('.dc-stars').innerHTML = [0, 1, 2].map((i) => `<i class="${i < S.stars ? '' : 'off'}">★</i>`).join('');
      const t = S.clock; $('.dc-time').textContent = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor((t * 10) % 10)}`;
      $('.dc-fly').textContent = `🦋 ${S.flies}`;
      const k = clamp(S.pos().y / SUMMIT, 0, 1); $('.dc-prog b').style.height = (k * 100) + '%'; $('.dc-prog em').style.bottom = (k * 100) + '%';
    }

    /* ---------- input: swipes anywhere (no tapping holds), arrow keys ---------- */
    let sw = null;
    const SWIPE = () => Math.max(16, Math.min(W, H) * 0.035), CHAIN = () => Math.max(40, ch * 0.55);
    cv.addEventListener('pointerdown', (e) => { if (DG.audio && DG.audio.unlock) DG.audio.unlock(); if (paused) return; sw = { id: e.pointerId, x: e.clientX, y: e.clientY, done: 0, dir: null }; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* fine */ } });
    cv.addEventListener('pointermove', (e) => {
      if (!sw || e.pointerId !== sw.id || paused) return;
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y, need = sw.done ? CHAIN() : SWIPE();
      if (Math.hypot(dx, dy) < need) return;
      const d = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, -Math.sign(dy)];
      if (sw.dir && (sw.dir[0] !== d[0] || sw.dir[1] !== d[1]) && sw.done) { sw.x = e.clientX; sw.y = e.clientY; sw.dir = d; return; } // turning mid-swipe: start a fresh one from here
      S.move(d[0], d[1]); sw.done++; sw.dir = d; sw.x = e.clientX; sw.y = e.clientY; // keep dragging the same way to keep climbing
    });
    const endSw = (e) => { if (sw && e.pointerId === sw.id) sw = null; };
    cv.addEventListener('pointerup', endSw); cv.addEventListener('pointercancel', endSw);
    const KEYS = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, 1], s: [0, -1], a: [-1, 0], d: [1, 0], W: [0, 1], S: [0, -1], A: [-1, 0], D: [1, 0] };
    function onKey(e) {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { paused ? resume() : pause(); e.preventDefault(); return; }
      const k = KEYS[e.key]; if (!k || paused) return; e.preventDefault(); if (!e.repeat || S.p.mt >= 1) S.move(k[0], k[1]);
    }
    window.addEventListener('keydown', onKey);

    /* ---------- pause (also when the app is hidden) ---------- */
    let paused = false;
    function pause() { if (paused || !S || S.over || finished) return; paused = true; $('.dc-pause').classList.add('on'); cancelAnimationFrame(raf); raf = 0; }
    function resume() { if (!paused) return; paused = false; $('.dc-pause').classList.remove('on'); last = performance.now(); raf = requestAnimationFrame(frame); }
    const onVis = () => { if (document.hidden) pause(); };
    document.addEventListener('visibilitychange', onVis); window.addEventListener('pagehide', pause); window.addEventListener('blur', onBlur);
    function onBlur() { if (S && S.started) pause(); }
    $('.dc-pz').addEventListener('click', () => { sfx('click'); pause(); });
    $('.dc-pause').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; sfx('click'); const a = b.dataset.p;
      if (a === 'go') resume(); else if (a === 'again') { newGame(); resume(); } else leave('quit'); });

    /* ---------- the loop ---------- */
    let raf = 0, last = performance.now(), alive = true;
    function frame(now) {
      if (!alive || paused) return;
      if (now - last < 15) { raf = requestAnimationFrame(frame); return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      S.step(dt); rope.x += (rope.kick * cw * 0.5 - rope.x) * Math.min(1, dt * 8); rope.kick *= Math.exp(-dt * 5);
      draw(dt); hud();
      raf = requestAnimationFrame(frame);
    }

    /* ---------- finishing ---------- */
    function finish(won) {
      if (finished || !alive) return; finished = true;
      const t = S.clock, D = DIFFS[diff], best = bestOf(diff), all = S.flies === S.course.flies.length;
      let coins = 0, lines = [], prize = '';
      if (won) {
        coins = diff === 'hard' || diff === 'alpine' ? 3 : 0; // only the two hardest walls pay
        lines = [`${D.name} summit in <b>${t.toFixed(1)}s</b>`, `${'★'.repeat(S.stars)}${'☆'.repeat(3 - S.stars)} stars left`, `🦋 ${S.flies} of ${S.course.flies.length} butterflies`];
        const nb = !best || t < best.time;
        if (nb) { let b = DG.state.climbBest; if (!b || b.time) b = DG.state.climbBest = b && b.time ? { medium: b } : {}; b[diff] = { time: Math.round(t * 10) / 10, stars: S.stars, flies: S.flies }; lines.push('🏆 New best time!'); }
        else lines.push(`Best: ${best.time.toFixed(1)}s`);
        if (diff === 'alpine' && all && !hasHat()) { DG.state.inventory.accessories.push('alpine'); prize = "<br><b>🎩 You won Alpine Arnold's Hat!</b> Wear it from the Closet."; }
        if (DG.addNeeds) DG.addNeeds({ happiness: 8 });
      } else {
        coins = 0; lines = [`You made it ${Math.round((S.p.r / SUMMIT) * 100)}% of ze vay up`, `🦋 ${S.flies} of ${S.course.flies.length} butterflies`];
        if (DG.addNeeds) DG.addNeeds({ happiness: 3 });
      }
      DG.state.coins = (DG.state.coins || 0) + coins; if (DG.save) DG.save(); if (coins) sfx('coin');
      let say = won ? pick(['Yodel-ay-hee-hoo! Wunderbar! You made it to ze top!', 'Sehr gut! Ze view up zere is something, ja?', 'Top of ze vorld! You climb like a mountain goat!'])
        : pick(['Ach, out of stars! But vat a try. Ze vall is not going anyvere.', 'Oof, a tricky one, ja? Have anozzer go, you vere getting ze hang of it!']);
      if (won && diff === 'alpine' && !prize && !hasHat()) say = `Ze summit, ja! But only ${S.flies} of ${S.course.flies.length} butterflies\u2026 my hat stays on my head for now. Hah!`;
      const results = () => chat(`“${say}”<br><span style="display:block;margin-top:6px;font-size:.92em">${lines.join('<br>')}${coins ? `<br><b>+${coins} coins</b>` : ''}</span>`,
        [{ label: '🧗 Climb again', on: () => { newGame(); } }, { label: '⛰️ Different wall', on: () => invite((d) => { if (d) diff = d; newGame(); }, true) }, { label: 'Back to the park', cls: 'ghost', on: () => leave(won ? 'won' : 'lost') }]);
      if (!prize) return results();
      chat("“ALL ze butterflies?! Achhh\u2026 vell, I vill not eat my hat. But I vill <b>give</b> it to you!”", [{ label: '🎩 Take ze hat!', on: () => {
        sfx('fanfare'); const me = DG.pet();
        DG.Pickleball.chat("<b>🎩 You won Alpine Arnold's Hat!</b><br>Wear it from the Closet.", [{ label: 'Wunderbar!', on: results }], { name: me.name || 'You', face: (t) => {
          const hop = Math.abs(Math.sin(t * 5)) * 6, lift = Math.sin(t * 5) * 4;
          return Object.assign({ type: me.type }, me, { stage: DG.stageIndex ? DG.stageIndex() : 1, size: 82, shadow: false, mood: 'joy', hop, blink: false, accessory: null, accessories: [],
            after: (c) => { // the hat held up high, with sparkles all round
              hatAt(c, 90, 30 - hop - lift, 34);
              for (let i = 0; i < 7; i++) { const a = t * 1.6 + i * 0.9, r = 34 + 8 * Math.sin(t * 3 + i); c.fillStyle = ['#ffe680', '#fff', '#ffd1e3'][i % 3]; c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 6 + i); c.beginPath(); c.arc(90 + Math.cos(a) * r * 1.4, 30 - hop + Math.sin(a) * r * 0.6, 2.6, 0, TAU); c.fill(); }
              c.globalAlpha = 1;
            } });
        } });
      } }]);
    }
    let leaving = false;
    function leave(result) {
      if (leaving) return; leaving = true;
      DG.Pickleball.fade(() => {
        alive = false; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey);
        document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', pause); window.removeEventListener('blur', onBlur);
        wrap.remove(); if (opts.onExit) opts.onExit(result);
      });
    }
    const onResize = () => resize(); window.addEventListener('resize', onResize);
    resize(); newGame(); raf = requestAnimationFrame(frame);
    DG.Climb._test = { ref: { chunk, makeBackdrop, drawLedge, layout: () => ({ W, H, cw, ch, wallX, wallW, dpr }), clear: () => chunkCache.clear() }, get S() { return S; }, setDiff: (d) => { diff = d; newGame(); }, move: (dx, dy) => S.move(dx, dy), pause, resume, newGame, leave, finish, get paused() { return paused; } };
  }

  DG.Climb = { spriteImg: img, open, chat, invite, DIFFS, hatAt, makeSprites, AL, alFace, drawAlHat, drawAlRope, makeCourse, makeSim, COLS, ROWS, LEDGES };
})(window.DG = window.DG || {});

/* My Pet Dumpling: the Park. A walk around the meadow park: benches, swings, the slide, the zipline,
   the climbing wall and a ball to kick into the goals.
   World units: the park picture is 2000 x 667 (drawn from a 4000 x 1333 painting). */
(function (DG) {
  const TAU = Math.PI * 2;
  const AW = 2000, AH = 640; // (the picture stops just below the button bar; you can't walk under the buttons)
  const ASSET = (f) => (window.DG_ASSETS && window.DG_ASSETS[`img/park/${f}`]) || `img/park/${f}`;
  const PET_SIZE = 34, VIEW_H = 580; // a little closer in than the town, with a bit of the park around you
  const petSize = () => PET_SIZE * (DG.stageScale ? DG.stageScale() : 0.8) / 0.8;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const inBox = (q, b, m = 0) => q.x > b[0] - m && q.x < b[2] + m && q.y > b[1] - m && q.y < b[3] + m;

  /* things painted in the picture that you can walk behind: their outline (world units) and the line along the ground where they stand */
  // things you can walk behind: each has its own see-through picture cut from the painting (img, box), or an outline traced on it (poly)
  const OCC = [
    { base: 348, img: 'playground.webp', box: [689, 141, 342, 218], front: [[693, 349], [1005, 334], [1030, 331]] },
    // the swing frame, traced from the painting so no grass comes with it (the back legs stand behind the seats' ropes)
    { base: 395.9, poly: [[1130, 320.4], [1135.7, 320.4], [1135.7, 333.6], [1140.7, 348.6], [1146.4, 368.6], [1151.4, 390], [1152.1, 395.4], [1147.1, 396.9], [1138.9, 395.7], [1136.4, 383.6], [1135.4, 374.3], [1130, 352], [1126.8, 339.3], [1129.3, 328.6]] }, // back left leg
    { base: 395.9, poly: [[1112.5, 379.8], [1120, 378], [1135, 375], [1140, 374.3], [1140.7, 379.3], [1135.7, 382.1], [1126.8, 384.3], [1110.5, 387.9]] }, // left rail
    { base: 409, poly: [[1118.6, 326.4], [1129.3, 320.7], [1129.3, 328.6], [1126.8, 340], [1120, 360], [1114.3, 377.9], [1108.6, 397], [1105.4, 407.5], [1100, 409.4], [1089.3, 408.2], [1095.7, 390], [1102.1, 372.9], [1111.4, 345.7]] }, // front left leg
    { base: 408, poly: [[1243.2, 327.1], [1247.5, 327.9], [1253.6, 345], [1262.9, 368.6], [1272.9, 392.9], [1277.9, 407.9], [1272.1, 409.8], [1264.3, 407.5], [1259.3, 393.6], [1256.8, 385.7], [1250, 365.7], [1241.8, 345], [1242.5, 336.4]] }, // back right leg
    { base: 408, poly: [[1235.2, 392.9], [1250, 388.9], [1260.7, 385.7], [1263.6, 390.7], [1259.3, 393.6], [1250, 396.8], [1234.2, 400.9]] }, // right rail
    { base: 422, poly: [[1232.1, 332.1], [1238.9, 330.7], [1243.2, 327.1], [1242.9, 335.7], [1241.1, 347.1], [1237.9, 372.1], [1235.4, 390], [1232.1, 420], [1226.4, 423], [1218.2, 421], [1220.7, 407.9], [1225, 379.3], [1229.3, 350.7], [1231.1, 337.9]] }, // front right leg
    { base: 410, poly: [[1135.7, 319.6], [1129.3, 328.6], [1127.5, 333.6], [1127.5, 338.2], [1130, 338], [1135, 332.9], [1140.7, 325.7], [1146, 318]] }, // left brace
    { base: 410, poly: [[1216.8, 321], [1224.3, 331.4], [1230.9, 338.2], [1231.8, 332.9], [1230.7, 328.9], [1226.4, 323.2]] }, // right brace
    { base: 410, poly: [[1115, 317], [1116, 313.5], [1119, 311], [1121.5, 310], [1123, 308.5], [1121.6, 305], [1121.6, 301.5], [1124, 298.8], [1128, 297.5], [1132, 298.4], [1134.8, 301], [1135.2, 305], [1133.5, 308.8], [1140, 307.8], [1150, 306], [1160, 305], [1165, 305], [1166, 302], [1169, 298], [1174, 295.4], [1180, 294.7], [1187, 296.2], [1191, 299.2], [1194, 303], [1194.3, 305.8], [1205, 306.7], [1215, 309], [1225, 311.4], [1228, 311], [1226.8, 307], [1227.2, 303.5], [1230, 300.9], [1234, 300.2], [1238, 301.7], [1240.4, 305], [1240.4, 309], [1238.5, 312.8], [1242, 313.6], [1247, 316], [1249.8, 319], [1250.5, 323], [1248.5, 326.5], [1246, 327.7], [1240, 327], [1238.8, 326], [1238.8, 330], [1236.5, 332.3], [1233, 332], [1231, 329.5], [1230.5, 324.4], [1222, 322.4], [1215, 321.1], [1205, 319], [1190.5, 317], [1187, 320], [1181, 321.8], [1174, 321.3], [1169, 318.8], [1166, 316.3], [1155, 317], [1146, 318], [1136, 319.8], [1127, 321], [1126.5, 323.5], [1124.5, 326.9], [1121, 327.1], [1119.2, 325], [1119, 322], [1116.5, 320.6]] }, // top bar, badge and knobs
    { base: 530, img: 'bridge_rail.webp', box: [503, 448, 137, 94], poly: [[468, 470], [480, 458], [545, 445], [608, 440], [630, 452], [630, 500], [560, 512], [478, 532], [466, 528]] }, // bridge: front rail (poly: where nobody can walk)
    { base: 374, img: 'lamp_l.webp', box: [360, 235, 53, 140] },
    { base: 322, img: 'lamp_r.webp', box: [504, 229, 41, 95] },
    { base: 322, img: 'bench_l.webp', box: [397, 286, 67, 36], front: [[399, 318], [409, 321], [462, 316.5]] },
    { base: 548, img: 'bench_r.webp', box: [910, 484, 104, 69], front: [[913, 535], [981, 548], [1004, 540]] },
    // the near goal: its own see-through picture (posts and net only). `front` is the slanting foot of it, left corner - near corner - right corner: anyone below that line stands in front
    { base: 533, img: 'goal_near.webp', box: [1296, 438, 125, 98], front: [[1298, 501], [1384, 533], [1419, 523]] },
    // the far goal, in two: the frame at its mouth, and the net behind it (so someone in the goal stands between them)
    { base: 386.5, img: 'goal_far.webp', box: [1776, 320, 116, 69], front: [[1779, 369.5], [1876, 386], [1898, 379]] },
    { base: 378.5, img: 'goal_far_net.webp', box: [1778, 323, 121, 65], front: [[1779, 369], [1800, 363.5], [1897, 378.4]] },
  ];
  const BENCHES = [{ x: 430, y: 316, box: [394, 286, 466, 326] }, { x: 958, y: 526, box: [906, 480, 1014, 556] }];
  const SLIDE = { top: [823, 282], bottom: [903, 352], foot: [918, 366], box: [688, 150, 1034, 358] };
  const SWING = { pivot: [1159, 321], len: 72, seats: [1159, 1205.5], half: 11.5, hole: [[0.118, 0.324], [0.855, 0.642]], depth: [-0.975, 0.22], foot: [1160, 432], box: [1072, 284, 1272, 424] }; // two seats on ropes under the bar; you ride the left one
  const ZIP = { a: [1296, 209], b: [1146, 218], drop: 52, rest: 1270, start: [1345, 316], end: [1112, 318], box: [1048, 160, 1402, 306] }; // from the tall tower (a, the top) down to the post's arm (b)
  const WALL = { x: 1600, bottom: 334, top: 196, box: [1468, 78, 1732, 332] };
  const COURT = [[320, 333], [513, 312], [685, 372], [473, 408]];
  const PICKLES_AT = { x: 590, y: 398 }; // Pickles waits by the court with a paddle
  const AL_AT = { x: 1488, y: 344 }; // Alpine Arnold waits at the near (left) corner of the climbing tower with a coil of rope
  const MESSY_AT = { x: 1540, y: 438 }; // Messy hangs about on the football pitch with a ball
  const GAZEBO = [168, 196, 357, 340];
  const FALL = [196, 386, 300, 462];
  const FALLPOLY = [[203, 400], [212, 398], [225, 399], [240, 401], [246, 410], [252, 425], [256, 438], [258, 447], [240, 450], [222, 449], [212, 446], [209, 430], [206, 415]];
  const POOL = { x: 236, y: 461, rx: 40, ry: 10 }; // where the waterfall lands
  const GOALS = [{ mouth: [[1320, 456], [1398, 470], [1412, 527], [1312, 502]], name: 'near' }, { mouth: [[1790, 333], [1882, 338], [1890, 384], [1795, 378]], name: 'far' }];
  const BALL_HOME = { x: 1600, y: 470 };
  const FRIENDS = [
    { type: 'bao', look: { color: 'pink', eyes: 'sparkle', cheeks: 'hearts' }, name: 'Pip', at: [1500, 520] },
    { type: 'soup', look: { color: 'matcha', eyes: 'dot', cheeks: 'freckles' }, name: 'Moss', at: [800, 480] },
  ];
  const HI = ['Lovely day for a walk!', 'Have you tried the slide?', 'I love the swings!', 'Wanna play ball?', 'The zipline is SO fast!', 'Hi hi! 👋'];

  /* ---------- where you can walk, read from a mask picture the size of the world ---------- */
  let walk = null;
  function loadWalk(done) {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, im.width, im.height).data, w = new Uint8Array(im.width * im.height);
      for (let i = 0; i < w.length; i++) w[i] = d[i * 4] > 128 ? 1 : 0;
      walk = { w, W: im.width, H: im.height, kx: im.width / AW, ky: im.height / AH }; done();
    };
    im.src = ASSET('park_walk.png');
  }
  // the grass just above the bridge sits under the bridge rail's cut-out, so anyone standing there vanishes: keep off it
  const NOWALK = [OCC.find((o) => o.base === 530).poly,
    [[402, 305], [459, 305], [459, 318], [402, 318]], // under the court bench
    [[912, 520], [1006, 526], [1000, 552], [912, 541]]]; // under the stream bench
  function free(x, y) {
    if (!walk) return false;
    if (NOWALK.some((poly) => inPoly(x, y, poly))) return false;
    const ix = Math.round(x * walk.kx), iy = Math.round(y * walk.ky);
    if (ix < 0 || iy < 0 || ix >= walk.W || iy >= walk.H) return false;
    return !!walk.w[iy * walk.W + ix];
  }
  function nearestFree(x, y) {
    if (free(x, y)) return { x, y };
    for (let r = 4; r < 160; r += 4) for (let a = 0; a < 24; a++) {
      const tx = x + Math.cos((a / 24) * TAU) * r, ty = y + Math.sin((a / 24) * TAU) * r * 0.6;
      if (free(tx, ty)) return { x: tx, y: ty };
    }
    return null;
  }
  /* ---------- route finding: grid search, then straightened into as few runs as possible ---------- */
  const GS = 6;
  let grid = null, GW = 0, GH = 0;
  function buildGrid() {
    if (grid) return;
    GW = Math.ceil(AW / GS); GH = Math.ceil(AH / GS); grid = new Uint8Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) grid[y * GW + x] = free(x * GS + GS / 2, y * GS + GS / 2) ? 1 : 0;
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
    const cell = (p) => cl(Math.floor(p.y / GS), GH) * GW + cl(Math.floor(p.x / GS), GW);
    const S = cell(from), G = cell(to), tx = G % GW, ty = (G / GW) | 0, ok = (i) => grid[i] || i === S || i === G;
    const g = new Float32Array(GW * GH).fill(Infinity), came = new Int32Array(GW * GH).fill(-1), shut = new Uint8Array(GW * GH), heap = [];
    const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const h = (i) => { const dx = Math.abs((i % GW) - tx), dy = Math.abs(((i / GW) | 0) - ty); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    g[S] = 0; push(S, h(S)); let found = false, steps = 0;
    while (heap.length && steps++ < 80000) {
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
    const cells = []; for (let i = G; i !== -1; i = came[i]) cells.push({ x: (i % GW) * GS + GS / 2, y: ((i / GW) | 0) * GS + GS / 2 });
    cells.reverse(); cells[cells.length - 1] = to;
    const out = []; let at = from, k = 0;
    while (k < cells.length) { let best = k; for (let j = cells.length - 1; j > k; j--) if (lineFree(at, cells[j])) { best = j; break; } out.push(cells[best]); at = cells[best]; k = best + 1; }
    return out;
  }

  let open_ = false;
  function open() {
    if (open_) return;
    open_ = true;
    const bg = new Image(); bg.decoding = 'async'; bg.src = ASSET('park_bg.webp');
    const [flagImg, flagL, flagR] = ['flag.webp', 'flag_zip_l.webp', 'flag_zip_r.webp'].map((f) => Object.assign(new Image(), { src: ASSET(f) }));
    const seatImg = new Image(); seatImg.src = ASSET('swing_seat.webp');
    const zipImg = new Image(); zipImg.src = ASSET('zip_seat.webp');
    const bgOk = () => bg.complete && bg.naturalWidth;
    const p = DG.pet();
    const pet = { x: 700, y: 470, tx: 0, ty: 0, path: [], flip: false, walking: false, onArrive: null, hop: 0, mood: 'happy', moodT: 0, say: '', sayT: 0, sit: null, act: null };
    const hearts = [], sparks = [];
    const ball = { x: BALL_HOME.x, y: BALL_HOME.y, vx: 0, vy: 0, z: 0, vz: 0, spin: 0, goalT: 0 };
    const zipSeat = { x: ZIP.rest, swing: 0 };
    const friends = FRIENDS.map((f) => ({ ...f, x: f.at[0], y: f.at[1], path: [], tx: 0, ty: 0, wait: rand(1, 4), flip: false, say: '', sayT: 0, ph: rand(0, 6), size: PET_SIZE * 0.95 }));
    let camX = pet.x, camY = pet.y - 60, raf = 0, last = performance.now(), T = 0, lastPet = 0, pan = null;

    const wrap = document.createElement('div');
    wrap.className = 'yd-wrap tn-wrap pk-wrap';
    wrap.innerHTML = `<canvas class="yd-cv" aria-label="The park. Tap to walk; tap the swings, slide, zipline, climbing wall, benches or ball to play."></canvas>
      <div class="yd-top"><span class="yd-coins"><i class="dcoin"></i> <b>${DG.state.coins}</b></span></div>
      <div class="yd-dock"><button class="yd-ic" data-a="pickle" aria-label="Play pickleball with Pickles"><img src="${ASSET('ic_pickle.webp')}" alt=""><em class="yd-lbl">Pickleball</em></button><button class="yd-ic" data-a="climb" aria-label="Climb with Alpine Arnold"><img src="${ASSET('ic_climb.webp')}" alt=""><em class="yd-lbl">Climb</em></button><button class="yd-ic" data-a="footy" aria-label="Play soccer with Messy"><img src="${ASSET('ic_footy.webp')}" alt=""><em class="yd-lbl">Soccer</em></button><button class="yd-ic" data-a="home" aria-label="Go home"><img src="data:image/webp;base64,UklGRkYeAABXRUJQVlA4WAoAAAAQAAAAiQAAdgAAQUxQSHIFAAABoOT+n5zGwgaTqSDJEXoVC5ACynSBJ7MizqqHY71LzAPuXpEjpB2ZSCHPR3irTNATs+T617/+ZepvvWVEQJRkNWzzsBULy1KjqA+ErB8oMRBX+O1Op9P2a17ZKfEWEfTjJEniKDzxhcsant9/mkkZp7f9QPBGO56upawWs8e/jjzW6CSzNZTVy99+UWCWhvVSQWB6e1ItCrxGvscelLxTzkiNM4anVYxlj31R2fwF2p9e1qN5Iul4yrnf7d9EvWZ2YZH1aPs7OWIatz31HDxPx6NPvcaOFdrKQbcfJ59/a247OUBbUgSDl+V6NZ/c/97wbNA2w8HzbPZ99LYlXHMgJRG7swQM+/3+sr75c78bjSbya3x7iLoHFccUOharntxOreATbIDNV6A/58+DsClcQ2i+rXt4lc7W2JDd+CkHmCLLySgKhCE0eRFcT9Zr7N/YmhMqn6LWtmMEPO81o6elDUD/5XCZPbxt7hhBzQNdOMp0aGaDlOlst2Rn6uTbKOMBEyh5+DsCHVokH00NUGbNU6TsgFZbbx9maxQKD4SHFYcOxcQQfsfZ6LKej+YkjGLp9p52pCh9cdCNHr6tKTK5lu0YIel4SiH082PTM+ZtITW36Ri4vcNECuyL0yvZKgq0HUBoRCAjsX6pFEII1Zy3e0CzWEG3V4rSF8M041GC4IRGxfKp73vZ58dXrM+AkcmBtzONrseVvkD+HLpy3yV58rJ3AgFrxMdRY8eYHMAPbygmSvxArNsr6BqMSyHDXh16BkYbY7yNyfKFcojg7396TeFCi4vh7mJXoQIi1MG80UNfvSuOjjJXTJlxocmHM0gF6kMEvpSDebMHoXqnXHZUnx5nYUAGwLMi8XYF8GU+yL36UkmXYGTwffTuTBYntPpJw5ebq57GaBq1tpnPv/gewe1SarehVMWhscFsBihI28zXuO3R3C4bjgnw0kkMCQInw1T9vXGvRO9kWCKql04OJp19SGdaDE93taNng0L0Clyif+PtXtwB6KhEAvOv7ZLJNdnFd+phOqNUhjQo/WsC7GA0UrPRK8mWYtOmzIcjiB2MRuUziuDTJgJsZDSV40kJwezbWYqUUNT62m0upWGH+YrwmH7A8CglAukC4vI1Pt1VB4wBLLI5Wrc4TjAB9s4YFtkczYVTkSSPCfABcNhcClzUpPuDkbxGyg4KBhfhqdnqBQoGF+kQrl5UHJ7Q+j/j9DaSXr05mNwaA6eWjOrpkAK7iY1+uETzbzmxkWJfSCiFkyiTc3qMjA0MF1NEwOqkLzBh9p+LEKNpOreZIX7cHBMAvOqCSKBXXQzq45sfvICudZEStqCpmWZoto5tEZr9Z1oRDWwT6pS0KKxM9MoRd+dbtGjr/fcVw+TqkBQxaPx+n09QgEVMZ6cRkuMCHOajhLXvvGMldsciRTNPpX2xSJIyC0XzEPMFLle03rExfOaLfs42I8OnXwilmRumxoa3M0BdMMfjwIxg8hKBU4FxYJ6grCdlnFoEEAFcTyoAeM0IxGW5grIKWwSAS/ucQfvkOt8iu63MfUavg7vyHH3GfeSonibaPL9Qn0G4hGOoj/o0T+OrfboAKpZPFwXa8bQw0Elm7HFaHPi3VysKLP77+U25IDAZ/LSnSZhbPPJjLNcwMB5jb2QKwtxNrgOBR1+539fFPHn7iji4m5j/H0ka1ulgGUMig2UMiQyeMSQU7N1nzcoF80rRqSd74NNx7hnOURvNPp++7+kjWTyvwN4nfXRvDPY18HkjCO7qAC+1uZqIJ3zDbpiOOdxaLdTNLjG6JVL7ht1pGMXyltUC7ikbgNry7THytqma35a3EqsljsDbdLrtF7Si4FbHasnukesrAVZQOCCuGAAAsFQAnQEqigB3AD4lDoVCIYYe88MGAJEtgBh1Mt/buWwlx278TPy7+Syrv1X+q/nb92P9L8gOwPoTy9Odf9p/fPyd+EX67+6f87/8f3BP00/1v9S66/7i+ov9m/2s94X/TftV7s/7l/n/yO+RD+mf7D//9hx6Cf7n+m/+6Xws/t5+2///937/zXqN9w/GPzV/Hfn38B/c/2v/s/t3ZV+vTUy+W/eD89/c/ql+J/+D4Y/Fj/E9QX8b/mf+A/Mb/Aftr9EsGToF9l/qPUL9ofrH+t/wv7n/3f1AP8v0d+v/sB/qZ/t/7b+PXtX+GHQF/qH9//73+C/KP6Z/7b/2f6r0Sfnn+M/8H+b/Jb7C/5r/VP9n/fP3r/wX//+tv2l+kX+5LDb4mkvSY0G+MXXoTXLjv6aVgMMSmuH+9PKXof3UHqHLxR31nBhYW/tUUPhhrA23ChOVMvRf5CH+Wj+EivcD6srvAKsQDv0Ffe5phIA6mua4FJ1PR0aqD48iliEyiXhf7kAsA4x41z0uhSGdJ78KyuEL7sEGNupkJHMRWfJwY367OuG/H1ug4oQNUNEydRMWqrRrBtWL9gfW1R88VouuZWgBuBoemQhd4YIPTqhNeH5fuLi9M/Qm7Xkl7HFo/+vIfuny4xv1XBJlUDlPnj1YwQb83bCIFkSnaIgpaER3QuR50p/GP8le/5T6q4MUcmeLab2CnzLaMxyeNbUMwFxmKPo+pr7xNPg2ucXrmNn1aT/bbscHSyWtvf3GBSV1ydEYe0SpBSb0oCbRL01Qgp5ESyhp9k2m4FxyX9WKmbVO6EJoQ1Qj65wBlpuRdiQurpGYgYKImtoJdS6xV9/Y5XpJ2e9sbxz06qxI7w3dBbGwcVGXY6O129+CnRSEpcypOCUzZXLLdWoZ6bD3zJuoCoAA/v8I1sxy7c439tYJVqYYSAAAQ/0i26bCgxs9MCMbsfoFSaTDiC27xKK+2ALr/k2k3S/op1YKwqot1SIxybOcrBp9tD0yOQEF0+cDVa9eTmvXC59Q7+OVcDDGH0jvf8S+l3gLNFbb5y+vYb9IfKCHFpAMZGq4dH0q8wZDT6Y9c5ca1d0qAGhq8ZUCkSRW8M3FZyI9hNTXdl3Mgq8mPvEmzkEmikOeBmcGNQDYBdRjANAooFTJ0vvxqnBCVAU2w4ijEFV/MvugQlBag5LIQpmUqJ05WdKkm5ovHjPuvs65G9jx8O27he8XfkIvaAfw+zt2p3VZl953106NGTvIX8xRzv1Orp8v2KWXXilpKdIZcwfc4MjyrBUQbHB8/kKRQei9EY9Glulf/EkrmVSY9RhHc+peFApqxnfw+kRpz0jSJhz6K+Dw48Tw9/dr521GBikI5LUaWkDDAZw8kOu4XnNg0b9RN7BS2XWOOYYVbXyJDmZgboCgGXD1G+C42tkq05Qz8fd4dJVmflQKHIifWnGLeFbJdAs6dn1xN/PYJ77Zzt6Ei+tBvry1vVmrtitLH2/QE3kZrl02bX6Nu6MedkBVTHTDj+tQcfYCRgwhQrfII9mfBrko3IOyfmaoGQcqAF8+oK1AzF0a2wRDHW+2npKaAjS7TD0jVOT6z6gZMXPValQ2mbBZT8wHpQVZrnuA/IiGMeOERQ9UA8bSfLgXTaXJ7LDNFwmp7xyTN7Goba7T95OPcuzUV+grqcVDNH+rd+zzGjW95oW8vnp6F3XMLhp+3qNjsT9BbMsbizHvHIiJ79IMqtC15hLH9J7zvvK6Dk7IBqelSUU8dZfumP+WIaIcBP/9JSeLpxaRhWPf7X1Eb0hzzUN5BTgpF3zuzSttYuC7o1Rgql6He7X5Z6uVlTeaM/QmkdZTdYvTARIxUxj+Kw14zhu8CIah0BREwWqJ7jx+Ttu26O7Lk3cIJA/pCIdOjkacSKiYUXU8hBDkw5L/s3vhCGVuJh11h7+nN74IEhdHI63wx2hyTamtwRUPJH/gZYZjIya4SB47hGpFbhSIifC46zcP5Q7YSI6YWdAEiz4uVDNRo3ukvLI3u9Pb9r/D3NL5p+AOxzL1Gf7lA1i/tATOiPpUcyS+eI2AigdpR8Ng+R1HWOPz6vA08C5PydUser0v5kTEXN38k/SVf9Bij6WD+YcvqJmOLPB1Stue0GSHrXoFupu0T1tfgco2oqM9efOXDOGvJl+knEDPPGlG7utFHKjFtUnvn0OusDgyjyZ/iNxFuIXIzfj7B4Px+dcSFFBWKDwfoxiPuu9ckIDUnj0YRGeGtCozGL9Vg5a7VrDgfJmo6mgmekLT/aR9V0ZWHygEcK6qMwaGvsHzDvT5CHRHL7wKjZU3BI1808VpO5OU/hZRjj5EMw15cU8csMBDjlWTdN3VjGvIFNqm52ttRGI0Bj9DGTVLn5Di11+CbXHJNkDALPcpVjdSWamBJxi5eSTsLO13HL3+Xlidb2s/GybAJR5SSuzReD9M3+PKs3iv4bNMZwZC69T93dH2jyvmIEAmbAeAGd00v8F18cBhMDv+e/gYA5Pn8PMPWRwJtZf/EMVKKCyCXDhhzqQOMiQ6hD2elcHo4ZVXCWONWsSMxfGA7wzJo716oyjjxfa3wvQ+jNF8PeCqOmL00AxFF05AbjX0wAGq1ygBRocjlLA8D7zZY37DPk6LBkgIrVhrDShPw73cxPsQrB0YX8fAMcfkTR+sXvwyW/8S9XBLYWf+fx+/Op8w/42BXC592gV2TzSQ8cdPPXUHUcApZLNhDLjb3dsid2uETdgrvxWr+6zkSN51tv96VwRNljLBfdhGTHAJn7szR9sEjnI1MacZoogmT3W7rboAw97qg65exi1uO0Sg1N2p+QsbnTA0t3UlEeLvzyhAMpQX8lSpozXHfu+kj18hrk9fEL3DB1hNZh93+RGE9ZHEp7ofJ+YGmYJWqgEuyfjg0lRS7ZO4aK4MuFCAQ5wYM9BfEyPyT1aCGVh/fEi8/m76nN/xhD7V0sOJeJxuIaZsbdTVxGquGzNRO8zwn/UY1ALmKKAoEom8WiwSenLeVskVCbA1+D1qBW8d2Jc46hLkn9liFt9Al2YztJJKkJVgjZNx1Nvx+UfQJG+39r/pUcFEikniL/KbeIIs6AXGis25gnmbwvAzhUCwQXSVDNBSV0AI7x2Oa44rqoDFqZh6ok5CpEvC/5G7EFju98ZD+y14TM+kl6xNHl7lDmy1Bf6Tvv8hTAmyJKpWK+ulKmRYIN2AbB2JWL/Txq6COxRK6ybuqqVnI85MG1r8OWDeeBt4/3bxUWhvGSKwUKmdxlhmGxO12/bfVcs11xvTIWXJLrWnzt8S62njRJzzjgVtQTkizlftwfGXiC655SdwH2axfT5wt/03zdwYEDs9jMCbl5lWVjsQHrWZzRKAntpOhq9MOdggMU3HgPrZQuiatza+9ne93dvyxPWRppNWud3zPlyEYPfHGvGDEd3boJ2Z+fw/Sgq2z5xPwIHcWl4oSx8opTvafNrlxqjcMlv8CbZV8aP3p/SoLWcL8FefSmx2tqfMBdh/efW8utXE8bJu0F/4AvXEx8CU92kqlxqnjclViGJNcsmpXVKpDZgR9j+uuClrzn3uLdxEUvSxy4PxBh0aM04M2PXwPzeQ9evu+jxbRRkP+TYXlg/vb3SUoVnTzugfUTaBvHIl9JjvYqUi9IiOmH+0ZtiS7ThsXE6ZjhoAE52Xf1gaJmX9j5X9oVfCVjj1J7imdExm/0VhW+BrHblv2j+S420+MqblxAvo8dZorI00OhWt2GEtLMje4qt0oO/R/VW63brg9CfYi4zTAOV/NbnE2iLTCq90O4pGa6+GHtdCXCuYhBZZORGBHwljNZR+9JVdijGaoulpakb8K7jkKxIjwTxnXlJDJX70wyD7kFIVbnaQPK5lOJWcOsq8Nt+IDbDpu1AnuZJ1UyKHJOwjQTXpxDgoUNTx+Ev4uuM48fm4MFy8/KTHwUJyCoZE6S4ZffQHTA5IonddG5Q2Aox6I37eFu2WNNeHVUBYest8n2qYG+TSTB2BMtwLtzl39k6ZlYDXrprXW3GVbIBW0HcKG7RjcH/6EVbR+dg+Bi1YJdTo8De489vHOck69ek2iZDzgxFYejhYhFasXS3xQa6R5T/LY2LmDh6u9U6JuJ7ye6iUwtPDilATZgiVQzVKPKcH41Bmn9CoPklhbPvd5oUr+NJ9uNvF9s4IG9MAqJ8iPLLd7kTRy94ByJgG/7VP95M4TVS54Ew0XhD8tSMOOGEhguq/xB52FU1imMmx0lOf+6W3VAhzmKzapS7LhVMJ5qf5Fvk+cvTSBLbrCphOavWEg0PD9TGVgglFiD/dssLP68WeawikL4f6QmrtkWDGZZAPCl+rkPt8mrXYWNBnvgTNESvn031ttAzQHU8EZYIp5PHnHdwiCu9ZEo9NwQmC2zjc95Q9NYoUaoWJLMKGfK7arBnmzKLDfS0GIr/GKkIfsG/Rab5anPmlsadV8RiOsj2CWqoFkiPSpwG+X8Vzbopq7teUzmlEgOATQnviJby1PAS06pz1b0Tr5N9Fpb+Ok9TkoETDM1wqXEYnLJw9jsYOJ3eAdWOb9fXARwWUntxRgw4UoEHZNToqpOv3lAre5fS+6BdDR1Ms2RGPQNOYAyEll71rAnhTBh/JDx5pD82FsL4QikLaSSdxuPe39i5y64AAAsE/Kgg//wWiBWDvdQZGOktgf4ms5mWvtGQFrL6dAlDcshbfyR9cGeqMcOjcQ9+on4mdqVAewBgwCV9eL30SRnphP5IvxhMiIXyFsL/+FGabcWrBL7Yv3jKMdTuMXP2MX6zpDLbNuRJb+dPXUJ3NYkO8/nbMveazFc+BINRzoaPxc99Y4jOwekljIYrhV+A5JF2X1Dst67iVo2hIdtwf1SfNyJdBZxFKaqls1UYpLtQ7NeeY4rws1zhsy4SwYV5vRqoQhxwDpa9Zyrn0FoB8EGtrASynuzFf30vof8/cFGcPP1/+E6GSESGyL9CGaCyE9ziSmC+FaYKEcGhWIbnesdLMmagw+WiGzHDROtvF8AjcQUPVCqB4xDzeItMMB8dvsYC+JsyHHSgJI3urZyeiPKV7Vwl7incVXIeItBlbdgbF/BM6Bo0lAC05z8HdlUt/MG3XbljyJXZsbvkYyOQOUgwjxkk4T/Gfjw+3wlTPHJMQWXHmFMJvDzUO36teR2J18WtRTJZ8SQj+84neyDrjRn8QrZCgIJQkCFezJ4xphAbf1vYhva9ycEEKzRpJAoGp2Uvqy5wMf6awT7DxbvyZdYXnUssuPe/sO58fn7CLpUJ85MntbQoB+8n8bgA6S/Q74UEo39yEJRy/7nMNG5m99txBUH8mLlJvevEbdj8HRPLsD8xLoZrdhSYp5W47sGXmzX0ZjQL7HqxbeubFIIDZulSmfAAOIORptQHkrpFvl+whvgCV0EB3mQkPuClCyl/ur/dl5luMdh/KvnIRcnYyPIJd9/1JNe93diAxPmnd7E9jJ9shPOclSR1gtGQFoXDlPQt2D29GOy2V+ZlA9DlrBsEeihOXjIk5BJGViBz05zC5z5Ik/ywFGOW3SIqLazDEX2uVSarMvTOWzuQNgJ0ffscAklMMQ3BTQdHm+Azw1lK3aMKZ4b/cZIq/JDX0lnKUVSxh4XGhz4nRrpR0zpgw6TpLtt/Lhi5Ntw90kCc8LNZOITZX0g8J3qMlLKX3EC3puDOo9bAVKPN8DWOIoS9XsPxQLfpV1nO6ui964z4+6937wrwwqDtdFWG5XuaPI52Auf4pSbSpur1mXm9rTSv7/zC8TNxSM0Oel2VKuW4AFqK5rq695r2ZJ75xXhnXs9cRvwxrYv6VQlf8S2ktR8vxZBR/w5s9zG+41LBDdGI+NysxxCoiUwkFRVGWuNuhqt+REyK/bvokcQZ56pd7/liz4EvhhbZ88d8YZvtkPEnBmlcx705C+j3jIPqLMFvuMm4ioZ/8fndH7+y52XdXcCkU999j/mhxKO/TZA2zEj26iNZBGozroeJOOxJY7LxtKe6rcV+Z7xhwjYicjNYKeue7IXpd8NRR7YeqZ45qX8IcSRYp+8Iv4QhAlLYToZo8QB6QcFxyaRkdwCoEi6xLAp/PjQfA4i7XsMfR4l0p8mRMkZJ5Zc4g4eEWBBEJ516z9xDsk5HeyNJthqE7vTrZ8Dq0Nk+8dAujHAGVplrLKXvSHfvWLykMa9OtqM1GgWGJkyI0OPmwQb/ZkBlkHksPwnSbfdVIuxrhFXTkAFfJychAsmLYrHIom0f1XeCkjfi6ecOHeLdIN5Je74v8p+uH2vEnnMnj/hJU9llQK/O46nzsMgQCKGx6YM3Yg7dV4oV/bkp1MyQojvlToult5PAzJ6MBlKBm5nM3Ut9+aZnMV40dd7tCLV4OID83XFDQhbS9kFkjd61rOrkpH/YOILZzcp4dQkrfsjnz7ehfQ6j9LnTMErStmMcR83QB3rNFPOj2evBRDSK/Nz2a3eqnLVjz8v40FO2dCsHxVnDdvK4TYg0fc6VO0b87+RIVTQdWVhbyqdggv4DZZB+PY4XWh8mghTc/cc3eZgHHRXvSaWWf2qH/xw6sFKy5mbBUhhgPf/4Bf/8igtHup/vNO67RNVp47yPfybfJpq+1y2eX1AyWP4sJg5vaVizIkT3Lk6VvNT9QQ7NLd24yBe6BxVUzKCtpi1gWddSMYkLLljkHRbvX91s+U0XVT79c2IXP67e36UvJmRDwwjaT2s8QOG2aECgfzKuJjwRIq9Tk/85elglc5MqqmmTDXQ7iaT/bBKHX/vU++dmJ6t+vAxUapbZNe9W8teHHVkQh+PP7S9u8LO1GQ6JFKs5hcdTkvq5gfq/7Wxx61ZhZUga9yVV/80E2Pd+ev46Z3VWm+X8km3rE2+Aph1q2QBgKCWghP4WByQjDJsNjJO/k6/+9Puplv4YZTqQp/X+drqgKkakDMhgdUUFVz08wu8BhV3qDrqfETRoNJszzmWQF1AvE/hfTHqYDee3krKWp6hK7YD4CEe+WckxNmsEXqP4gpqevaym1esV8pYkJ3nBTPPji8ykMEut0pbgtO84FgdSTqXUAp08AATeS1h3vbW78Z3ZOuM994lVNlKWUXfRP6HMzg//9Rqhne8E2me9YrZ44uuZ0/2WmU0u17nA9pHqY3Tsj0G11YgdPmOGYbMD59c0nc2HgIW0dcVNl/uFWJX6PiLX+BL5L6nRWM+LBQwdBw0Z54xRIEtmTBbtMXxMzHI96M6GIJ7dLXUCODr+obEnQezB4oa7bCwGZ742tW/kg4ZTDvLU5+PO5cQic9pgIMTu3U6c+sNdMRFv552CgFpK481MF7wySZaW/MicclcnyC/gdGBkogmbZ0KYgz1bVBPcx/UNdBgzAZ7ZZaAXDcvCqyCo0qH8Z/UxP3QUDwA5F4EQnWVRYKGL+71NmlsQOAFfCk41I2u9/2KHqQETXspOIl/AQy3Jk/9aLyYxdNxQOylbc1pw9iik/N37OuKZ5WfDqS+nGHgNa+H+LMVkJl/MtMOL6hko5cfJchjVVeI/DSL1ZvhHFGTwK/XnFtGcwWmcZXnj+Avbks0EDSVr9E+w1lPHxtUmo/qrZHQIxNdmxDJ6gS69wBoO/dlRH8Nk5WoeFFKJUWeDD4xBY8+EmEHQtR0pfTk6aVT+GkiHqPiqHcJPqw8ITmoLs4mwnEfx09hvGKwdOCU2K4efmTxWQpy12/F0jaR7B7wlka2RxxmKYF1ufwsePtoe6o5fpYRRGb/posOWUrp74uPLUbiMvJT3W1qIgMgrTx8Kmt1bxJiCUVoZ7TJsoOiBNcM2q2ywPbq2qN7SyVUocusXnIKALmhqCd++DOoVmhsZ0ctx25ZCaX5NTxkWoexGRhipG/3hUi3a4nKE2y4feaMawth6S4HBLp0DEtNEVhtnuPd2XnFJlmD8UAf6eHFymV498De3jrjKvJXZxHWXRKhArsuJNY2AbJEKySQHaoLRT5qIPpfF+MkYAeZrAWMlKtEf6yUH++1bWzwleIIQ6pWqjd3qCsXFk7pu6lq36EIav6QPS1FI84gZm5AGuzy2ZKWjPII0wljD4DcUJsbGA5ATSna+w05GH/W+nJm6CzCD/tES4PgTMZ/PdPH98khDbjUzCldK+auimxiMRcWkhAV1Zx9lnYvkCI9i51Dlj66Df1AgGrrV9j+rCUJX1yHUDleYgjSK4KvMltW7rMlun8C0+J079+9iifixYLihK9Gz4FS0jfuBjvqmUf/an/1Q4CzjO0Cqh6xr1o2vlJAvb+cqLOL6RSt5jqSdHEYmpnzdBjuQB4H4RB5gnggFPaDGwEah0oqM8B4aozR6JPadZCuI+L895eXB/581ZnVSC5Hu1xCsRi6S9zfNy1iKlKzWhiQI2C7nJRJFuErkwGw+xkEwFcPl0RhoOk3QMeQozHgf/i075/MtH46Basqf9SK0QgAAA" alt=""><em class="yd-lbl">Home</em></button></div>`;
    document.body.appendChild(wrap);
    const cv = wrap.querySelector('.yd-cv'), ctx = cv.getContext('2d');
    if (DG.audio && DG.audio.setTrack) DG.audio.setTrack('walk');
    const sfx = (n) => { try { DG.audio.play(n); } catch (e) { /* no sound */ } };

    let W = 0, H = 0, S = 1;
    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1); // at most 2× (a 3× iPhone would paint over twice the pixels for no visible gain)
      W = wrap.clientWidth; H = wrap.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      S = Math.max(W / AW, H / VIEW_H); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize(); window.addEventListener('resize', resize);
    const view = () => ({ x: Math.max(0, Math.min(AW - W / S, camX - W / S / 2)), y: Math.max(0, Math.min(AH - H / S, camY - H / S / 2)) });
    const toWorld = (cx, cy) => { const v = view(); return { x: v.x + cx / S, y: v.y + cy / S }; };
    const clampCam = (x, y) => { const hw = W / S / 2, hh = H / S / 2; return { x: Math.max(hw, Math.min(AW - hw, x)), y: Math.max(hh, Math.min(AH - hh, y)) }; };

    const say = (t, d) => { pet.say = t; pet.sayT = d || 1.8; };
    function standUp() {
      if (!pet.sit) return; const st = nearestFree(pet.sit.x, pet.sit.box[3] + 4); // step off the front of the bench pet.sit = null; if (st) { pet.x = st.x; pet.y = st.y; }
    }
    function walkTo(x, y, cb) {
      pet.noKick = false; pet.rush = false;
      if (pet.act) { if (pet.act.kind !== 'swing') return; endSwing(); }
      standUp();
      const t = nearestFree(x, y); if (!t) return;
      let route = findPath({ x: pet.x, y: pet.y }, t);
      if (!route) { const f = nearestFree(pet.x, pet.y); if (f) { route = findPath(f, t); if (route) route.unshift(f); } }
      if (!route) return;
      pet.path = route; pet.tx = route[0].x; pet.ty = route[0].y; pet.walking = true; pet.onArrive = cb || null;
      if (!pet.path.length || Math.hypot(t.x - pet.x, t.y - pet.y) < 2) { pet.walking = false; if (cb) cb(); }
    }
    function petPet() {
      sfx(DG.stageIndex && DG.stageIndex() === 0 ? 'babysqueak' : 'squeak'); pet.hop = 1; pet.mood = 'joy'; pet.moodT = 1.3;
      for (let i = 0; i < 3; i++) hearts.push({ x: pet.x + rand(-8, 8), y: pet.y - petSize(), vx: rand(-12, 12), vy: rand(-40, -26), t: 0 });
      const now = performance.now();
      if (now - lastPet > 900) { lastPet = now; if (DG.addNeeds) DG.addNeeds({ happiness: 3 }); if (p.care) p.care.pets = (p.care.pets || 0) + 1; if (DG.save) DG.save(); }
      if (Math.random() < 0.35) say(pick(['Hehe!', '♥', 'Squee!', 'I love the park!']), 1.2);
    }
    const fun = (n) => { if (DG.addNeeds) DG.addNeeds({ happiness: n }); if (DG.save) DG.save(); };
    function sitOn(b) {
      walkTo(b.x, b.box[3] + 4, () => { pet.sit = b; pet.x = b.x; pet.y = b.y; pet.flip = false; sfx('pop'); fun(1); say(pick(['Ahh, a nice sit.', 'What a view!', 'Resting my little feet.']), 1.8); });
    }
    /* ---------- the playground ---------- */
    function startAct(kind, extra) { pet.act = Object.assign({ kind, t: 0 }, extra || {}); pet.walking = false; pet.path = []; }
    function goSlide() { walkTo(SLIDE.foot[0], SLIDE.foot[1], () => { startAct('slide'); say('Up I go!', 0.9); }); }
    function goSwing() { walkTo(SWING.foot[0], SWING.foot[1], () => { startAct('swing'); sfx('pop'); say('Push me!', 1.8); fun(2); }); }
    function endSwing() { if (!pet.act || pet.act.kind !== 'swing') return; pet.act = null; pet.x = SWING.foot[0]; pet.y = SWING.foot[1] - 6; pet.hop = 1; const f = nearestFree(pet.x, pet.y); if (f) { pet.x = f.x; pet.y = f.y; } }
    function goZip() { walkTo(ZIP.start[0], ZIP.start[1], () => { startAct('zip'); say('Hold on tight!', 1.2); }); }
    function goWall() { askAl(); } // the climbing wall is Alpine Arnold's: you climb it by talking to him
    function kick(dx, dy, power) {
      const d = Math.hypot(dx, dy) || 1; ball.vx = (dx / d) * power; ball.vy = (dy / d) * power * 0.8; ball.vz = 60 + power * 0.25; sfx('pop');
    }

    /* ---------- friends wandering about ---------- */
    function updateFriends(dt) {
      for (const f of friends) {
        if (f.sayT > 0) f.sayT -= dt;
        if (f.path.length) {
          let left = 38 * dt;
          while (left > 0 && f.path.length) {
            const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy);
            if (d > 1) f.flip = dx < 0;
            if (d <= left) { f.x = f.tx; f.y = f.ty; left -= d; f.path.shift(); if (f.path.length) { f.tx = f.path[0].x; f.ty = f.path[0].y; } else f.wait = rand(2, 6); }
            else { f.x += (dx / d) * left; f.y += (dy / d) * left; left = 0; }
          }
        } else if ((f.wait -= dt) <= 0) {
          for (let i = 0; i < 30; i++) {
            const tx = f.x + rand(-260, 260), ty = f.y + rand(-120, 120);
            if (ty > 330 && free(tx, ty)) { const r = findPath({ x: f.x, y: f.y }, { x: tx, y: ty }); if (r) { f.path = r; f.tx = r[0].x; f.ty = r[0].y; break; } }
          }
          f.wait = rand(2, 5);
        }
        // a friend wandering into the ball gives it a little tap
        if (!ball.goalT && Math.hypot(ball.x - f.x, ball.y - f.y) < 10 && f.path.length) kick(f.tx - f.x, f.ty - f.y, 90);
      }
    }

    /* ---------- the ball ---------- */
    function updateBall(dt) {
      if (ball.goalT > 0) { ball.goalT -= dt; if (ball.goalT <= 0) { ball.goalT = 0; ball.x = BALL_HOME.x; ball.y = BALL_HOME.y; ball.vx = ball.vy = 0; ball.z = 0; } }
      // walking into it is a kick
      if (pet.walking && !pet.noKick && !ball.goalT && ball.z < 6 && Math.hypot(ball.x - pet.x, (ball.y - pet.y) * 1.4) < petSize() * 0.45) {
        if (pet.aim) { kick(pet.aim[0] - ball.x, pet.aim[1] - ball.y, 340); pet.aim = null; say(pick(['Kick!', 'Here goes!', 'Hiyaa!']), 1); } else kick(pet.tx - pet.x, pet.ty - pet.y, 170);
      }
      if (ball.vz || ball.z > 0) { ball.vz -= 420 * dt; ball.z += ball.vz * dt; if (ball.z <= 0) { ball.z = 0; ball.vz = Math.abs(ball.vz) > 40 ? -ball.vz * 0.45 : 0; } }
      const sp = Math.hypot(ball.vx, ball.vy);
      if (sp > 1) {
        const nx = ball.x + ball.vx * dt, ny = ball.y + ball.vy * dt;
        if (free(nx, ny)) { ball.x = nx; ball.y = ny; } else if (free(ball.x, ny)) { ball.y = ny; ball.vx *= -0.6; } else if (free(nx, ball.y)) { ball.x = nx; ball.vy *= -0.6; } else { ball.vx *= -0.5; ball.vy *= -0.5; }
        const f = Math.exp(-dt * (ball.z > 0 ? 0.6 : 1.6)); ball.vx *= f; ball.vy *= f; ball.spin += sp * dt * 0.15;
      } else { ball.vx = ball.vy = 0; }
      if (!ball.goalT) for (const g of GOALS) if (inPoly(ball.x, ball.y, g.mouth)) {
        ball.goalT = 2.4; ball.vx *= 0.15; ball.vy *= 0.15; sfx('coin'); fun(3);
        say(pick(['GOAL!!! ⚽', 'GOOOAL! 🎉', 'I scored!']), 2); pet.mood = 'joy'; pet.moodT = 2; pet.hop = 1;
        for (let i = 0; i < 26; i++) sparks.push({ x: ball.x, y: ball.y - 10, vx: rand(-70, 70), vy: rand(-110, -30), t: 0, c: pick(['#ffd34d', '#ff7aa8', '#7fd8ff', '#9be58a', '#fff']) });
      }
    }
    function drawBall() {
      const r = 5, x = ball.x, y = ball.y - r - ball.z;
      ctx.fillStyle = 'rgba(40,60,20,0.28)'; ctx.beginPath(); ctx.ellipse(ball.x, ball.y, r * (1 - Math.min(0.4, ball.z / 80)), r * 0.35, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip(); ctx.fillStyle = '#2b2b2b';
      for (let i = 0; i < 5; i++) { const a = ball.spin + (i * TAU) / 5; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, r * 0.32, 0, TAU); ctx.fill(); }
      ctx.beginPath(); ctx.arc(x, y, r * 0.34, 0, TAU); ctx.fill(); ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.4, r * 0.25, 0, TAU); ctx.fill();
    }

    /* ---------- drawing ---------- */
    function drawDumpling(o, x, y, size, opts) {
      if (!opts.sit && !opts.noShadow) { ctx.fillStyle = 'rgba(60,40,20,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + 1, size * 0.46, size * 0.11, 0, 0, TAU); ctx.fill(); }
      DG.draw.dumpling(ctx, Object.assign({ type: o.type, look: o.look, t: T, x, y, size, shadow: false }, opts));
    }
    function petOpts(extra) {
      const step = pet.walking ? Math.abs(Math.sin(T * 10)) * 3 : 0, hop = pet.hop > 0 ? Math.sin(pet.hop * Math.PI) * 11 : 0;
      return Object.assign({ coffee: DG.hasCoffee && DG.hasCoffee(), stage: DG.stageIndex ? DG.stageIndex() : 1, accessory: p.accessory, trait: DG.traitShown ? DG.traitShown(p) : null,
        hop: step + hop, flip: pet.flip, sit: !!pet.sit, rot: 0, mood: pet.moodT > 0 ? pet.mood : pet.sit ? 'love' : 'happy', run: pet.walking ? T * 14 : null,
        squash: pet.sit ? 0.04 + Math.sin(T * 2) * 0.01 : 0 }, extra || {});
    }
    function drawPet() { drawDumpling(p, pet.x, pet.y, petSize(), petOpts()); }
    function drawRope(x1, y1, x2, y2) { ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    /** A swing seat hanging from the bar: it swings toward you and away (down-and-bigger, up-and-smaller in this view). */
    function swingAng(i) { const a = pet.act; return i === 0 && a && a.kind === 'swing' ? a.ang : Math.sin(T * 1.3 + i * 2.1) * 0.035; }
    function swingSeat(i) { // swings along the frame's own depth (the line of the A-frames' cross bars: nearer = left and a bit down)
      const ang = swingAng(i), cx = SWING.seats[i], py = SWING.pivot[1];
      const fwd = Math.sin(ang) * SWING.len * 0.6, sc = 1 + Math.sin(ang) * 0.12, D = SWING.depth;
      return { cx, py, sx: cx + D[0] * fwd, sy: py + Math.cos(ang) * SWING.len * (1 - 0.12 * Math.abs(Math.sin(ang))) + D[1] * fwd, sc, gx: D[0] * fwd, gy: D[1] * fwd };
    }
    function drawRopeLine(x1, y1, x2, y2) { // a twisted rope: pale with darker twists
      ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(70,50,30,0.55)'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = '#efe3c4'; ctx.lineWidth = 1.05; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = 'rgba(150,120,80,0.75)'; ctx.lineWidth = 0.8; ctx.setLineDash([0.9, 1.6]); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
    }
    function drawSwingSeat(i) { // the seat picture is drawn turned with the frame; its rope holes sit at HOLE (fractions of the picture)
      const { cx, py, sx, sy, sc, gx, gy } = swingSeat(i), h = SWING.half, H = SWING.hole;
      const sw = (2 * h / (H[1][0] - H[0][0])) * sc, sh = sw * (seatImg.naturalHeight / (seatImg.naturalWidth || 1) || 0.36);
      const mx = (H[0][0] + H[1][0]) / 2, my = (H[0][1] + H[1][1]) / 2, ly = (H[0][1] - my) * sh, ry = (H[1][1] - my) * sh;
      ctx.fillStyle = 'rgba(80,55,25,0.18)'; ctx.beginPath(); ctx.ellipse(cx + gx, SWING.pivot[1] + SWING.len + 6 + gy * 0.4, 13, 2.6, -0.1, 0, TAU); ctx.fill(); // its shadow on the sand
      drawRopeLine(cx - h, py, sx - h * sc, sy + ly); drawRopeLine(cx + h, py, sx + h * sc, sy + ry);
      if (seatImg.complete && seatImg.naturalWidth) ctx.drawImage(seatImg, sx - mx * sw, sy - my * sh, sw, sh);
      else { ctx.fillStyle = '#a8662c'; ctx.fillRect(sx - sw / 2, sy - 2, sw, 4); }
    }
    /** the dumpling flag on top of the play structure, flapping in the breeze (cut out of the painting, pinned at the pole) */
    const FLAG = { x: 790, y: 143, w: 48, h: 38 };
    const ZIP_FLAGS = [{ x: 1313, y: 164.5, w: 20, h: 17.5, left: true }, { x: 1335.5, y: 164.5, w: 24.5, h: 19 }]; // the two on the zipline tower, either side of their pole
    function waveFlag(im, F, amp, ph) {
      if (!im.complete || !im.naturalWidth) return;
      const n = 16, sw = im.naturalWidth / n, dw = F.w / n, t = T + ph, d = F.left ? -1 : 1;
      for (let i = 0; i < n; i++) {
        const u = F.left ? 1 - (i + 0.5) / n : (i + 0.5) / n, k = u * u * 0.8 + u * 0.2; // u: how far from the pole; the free end flaps most
        const dy = Math.sin(t * 4.2 - u * 5.5) * 2.2 * k * amp, dx = -d * Math.abs(Math.sin(t * 2.1 - u * 3)) * 1.2 * k * amp;
        ctx.drawImage(im, i * sw, 0, Math.min(sw + 0.6, im.naturalWidth - i * sw), im.naturalHeight, F.x + i * dw + dx, F.y + dy, dw + 0.35, F.h);
      }
    }
    const drawFlag = () => waveFlag(flagImg, FLAG, 1, 0);
    const drawZipFlags = () => { waveFlag(flagL, ZIP_FLAGS[0], 0.8, 0.9); waveFlag(flagR, ZIP_FLAGS[1], 0.9, 0); };
    /** the wire, dipping a little under the trolley (more with someone riding) */
    const zipSag = () => (pet.act && pet.act.kind === 'zip' ? 3.2 : 1.4);
    function zipWireY(x) { const t = (x - ZIP.a[0]) / (ZIP.b[0] - ZIP.a[0]), ts = (zipSeat.x - ZIP.a[0]) / (ZIP.b[0] - ZIP.a[0]);
      const sag = zipSag() * (t <= ts ? (ts > 0 ? t / ts : 0) : (ts < 1 ? (1 - t) / (1 - ts) : 0)) * Math.sin(Math.PI * Math.min(1, Math.max(0, ts)));
      return ZIP.a[1] + (ZIP.b[1] - ZIP.a[1]) * t + sag; }
    function drawZipWire() {
      const x = zipSeat.x, y = zipWireY(x); ctx.lineCap = 'round';
      const path = (dy) => { ctx.beginPath(); ctx.moveTo(ZIP.a[0], ZIP.a[1] + dy); ctx.lineTo(x, y + dy); ctx.lineTo(ZIP.b[0], ZIP.b[1] + dy); };
      ctx.lineJoin = 'round'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.7; path(0); ctx.stroke(); // a black rope
      ctx.strokeStyle = 'rgba(90,90,90,0.8)'; ctx.lineWidth = 0.6; ctx.setLineDash([1.1, 1.3]); path(-0.25); ctx.stroke(); ctx.setLineDash([]); // its twist
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.3; path(-0.6); ctx.stroke();
    }
    function drawZipSeat(x, hang) {
      const wy = zipWireY(x);
      const sx = x + Math.sin(hang) * ZIP.drop, sy = wy + Math.cos(hang) * ZIP.drop;
      // the seat first, placed so its centre hole is at (sx, sy); then the black rope over its back half, down into the hole
      if (zipImg.complete && zipImg.naturalWidth) { const h = 18 * zipImg.naturalHeight / zipImg.naturalWidth; ctx.drawImage(zipImg, sx - 0.49 * 18, sy - 0.39 * h, 18, h); }
      else { ctx.fillStyle = '#c8742a'; ctx.beginPath(); ctx.ellipse(sx, sy + 1.5, 9, 3, 0, 0, TAU); ctx.fill(); }
      ctx.lineCap = 'round'; ctx.strokeStyle = '#111'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x, wy); ctx.lineTo(sx, sy); ctx.stroke();
      return { sx, sy };
    }
    // the painted things you walk behind, cut out of the background once (at its full resolution) instead of re-clipping the whole picture every frame
    function occCut(o) {
      if (o.cv) return o.cv;
      if (o.img) { o.cv = new Image(); o.cv.src = ASSET(o.img); return o.cv; }
      const xs = o.poly.map((p) => p[0]), ys = o.poly.map((p) => p[1]);
      const x0 = Math.floor(Math.min(...xs)) - 1, y0 = Math.floor(Math.min(...ys)) - 1, x1 = Math.ceil(Math.max(...xs)) + 1, y1 = Math.ceil(Math.max(...ys)) + 1;
      const k = bg.naturalWidth / AW, c = document.createElement('canvas'); c.width = Math.round((x1 - x0) * k); c.height = Math.round((y1 - y0) * k);
      const x = c.getContext('2d'); x.scale(k, k); x.translate(-x0, -y0);
      x.beginPath(); o.poly.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.closePath(); x.clip(); x.drawImage(bg, 0, 0, AW, AH);
      o.box = [x0, y0, x1 - x0, y1 - y0]; return (o.cv = c);
    }
    /** someone standing in front of a slanting thing (nearer than its foot at that spot) is drawn after it, even where its far end reaches lower down the screen */
    function sortKey(it) {
      if (it.x == null) return it.y;
      for (const o of OCC) {
        if (!o.front || it.x < o.box[0] - 40 || it.x > o.box[0] + o.box[2] + 40 || it.y >= o.base) continue;
        const [a, b, c] = o.front, [p, q] = it.x < b[0] ? [a, b] : [b, c];
        if (it.y > p[1] + (q[1] - p[1]) * (it.x - p[0]) / (q[0] - p[0])) return o.base + 0.01 + it.y / 1e5;
      }
      return it.y;
    }
    function drawOcc(o) { const c = occCut(o), b = o.box; if (o.img && !c.naturalWidth) return; ctx.drawImage(c, b[0], b[1], b[2], b[3]); }

    /** the playground rides: where the dumpling is, and drawing it there (on top of everything) */
    function updateAct(dt) {
      const a = pet.act; if (!a) return; a.t += dt;
      if (a.kind === 'slide') {
        if (a.t < 0.5) { pet.x = SLIDE.foot[0]; pet.y = SLIDE.foot[1]; } // climbing the steps (hidden behind the tower)
        else if (a.t < 0.9) { pet.x = SLIDE.top[0]; pet.y = SLIDE.top[1]; if (!a.said) { a.said = 1; say('Wheeee!', 1.2); sfx('pop'); } }
        else if (a.t < 1.8) { const u = (a.t - 0.9) / 0.9, e = u * u; pet.x = SLIDE.top[0] + (SLIDE.bottom[0] - SLIDE.top[0]) * e; pet.y = SLIDE.top[1] + (SLIDE.bottom[1] - SLIDE.top[1]) * e; }
        else { pet.act = null; pet.x = SLIDE.foot[0]; pet.y = SLIDE.foot[1]; pet.hop = 1; pet.mood = 'joy'; pet.moodT = 1.2; fun(2); say(pick(['Again! Again!', 'So fast!', 'That was fun!']), 1.4); }
      } else if (a.kind === 'swing') {
        // tap your dumpling to push: each push swings a bit higher and a bit quicker, then it slowly dies down
        if (a.amp == null) Object.assign(a, { amp: 0.14, spd: 2.9, ph: 0, idle: 0, askT: 2.2 });
        a.amp = Math.max(0.1, a.amp * Math.exp(-dt * 0.1)); a.spd += (2.9 - a.spd) * Math.min(1, dt * 0.25);
        a.ph += dt * a.spd; a.ang = Math.sin(a.ph) * a.amp; a.idle += dt;
        if (a.amp < 0.3 && (a.askT -= dt) <= 0) { a.askT = 3.4; say(pick(['Push me!', 'Push me! 👐', 'Push me higher!']), 1.6); }
        if (a.idle > 14) { endSwing(); say('That was fun!', 1.2); }
      } else if (a.kind === 'zip') {
        const D = 2.2;
        if (a.t < 0.4) { zipSeat.x = ZIP.a[0]; zipSeat.swing = 0; }
        else if (a.t < 0.4 + D) { const u = (a.t - 0.4) / D, e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; zipSeat.x = ZIP.a[0] + (ZIP.b[0] - ZIP.a[0]) * e; zipSeat.swing = -0.25 * Math.sign(ZIP.b[0] - ZIP.a[0]) * Math.sin(u * Math.PI); if (!a.said && u > 0.2) { a.said = 1; say('Zoooom!', 1.4); } }
        else if (a.t < 0.6 + D) { zipSeat.x = ZIP.b[0]; zipSeat.swing = Math.sin((a.t - 0.4 - D) * 18) * 0.2; }
        else { pet.act = null; pet.x = ZIP.end[0]; pet.y = ZIP.end[1]; const f = nearestFree(pet.x, pet.y); if (f) { pet.x = f.x; pet.y = f.y; } pet.hop = 1; pet.mood = 'joy'; pet.moodT = 1.2; fun(3); say('What a ride!', 1.4); a.back = true; zipBack = 1; }
      } else if (a.kind === 'climb') {
        const up = 2.6, hold = 1, down = 0.9;
        pet.x = WALL.x + Math.sin(a.t * 5) * 3;
        if (a.t < up) pet.y = WALL.bottom - (WALL.bottom - WALL.top) * (a.t / up);
        else if (a.t < up + hold) { pet.y = WALL.top; if (!a.said) { a.said = 1; say('I made it to the top! 🏆', 1.6); sfx('coin'); } }
        else if (a.t < up + hold + down) { const u = (a.t - up - hold) / down; pet.y = WALL.top + (WALL.bottom - WALL.top) * u * u; }
        else { pet.act = null; pet.x = WALL.x; pet.y = WALL.bottom + 4; pet.hop = 1; fun(3); }
      }
    }
    let zipBack = 0;
    function updateZipBack(dt) { if (!zipBack) return; zipSeat.x += (ZIP.rest - zipSeat.x) * Math.min(1, dt * 1.5); zipSeat.swing *= Math.exp(-dt * 2); if (Math.abs(zipSeat.x - ZIP.rest) < 0.5) { zipSeat.x = ZIP.rest; zipBack = 0; } }
    function drawAct() {
      const a = pet.act, sz = petSize();
      if (a.kind === 'slide') { if (a.t >= 0.5) drawDumpling(p, pet.x, pet.y, sz, petOpts({ noShadow: true, mood: 'joy', sit: a.t >= 0.9 })); }
      else if (a.kind === 'swing') {
        const { sx, sy, sc } = swingSeat(0), h = SWING.half;
        drawDumpling(p, sx, sy - 1, sz * sc, petOpts({ sit: true, rot: a.ang * 0.15, mood: 'joy', hop: 0 }));
      } else if (a.kind === 'zip') {
        const s = drawZipSeat(zipSeat.x, zipSeat.swing);
        drawDumpling(p, s.sx, s.sy - 1, sz, petOpts({ sit: true, mood: 'joy', hop: 0, rot: zipSeat.swing * 0.5 }));
      } else if (a.kind === 'climb') drawDumpling(p, pet.x, pet.y, sz, petOpts({ noShadow: true, run: a.t < 2.6 ? T * 10 : null, mood: 'joy' }));
    }
    function bubble(text, x, by, life, who) {
      ctx.font = '600 9px Fredoka, sans-serif'; ctx.textAlign = 'center';
      const words = text.split(' '), lines = []; let cur = '';
      for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > 120 && cur) { lines.push(cur); cur = w; } else cur = t; }
      if (cur) lines.push(cur);
      const tw = Math.max(...lines.map((l) => ctx.measureText(l).width), who ? (ctx.font = '700 8px Fredoka, sans-serif', ctx.measureText(who).width) : 0) + 12;
      const lh = 11, h = lines.length * lh + 6 + (who ? 9 : 0), top = by - h + 4;
      const v = view(), bx = Math.max(v.x + tw / 2 + 4, Math.min(v.x + W / S - tw / 2 - 4, x));
      ctx.globalAlpha = Math.min(1, life * 3); ctx.fillStyle = 'rgba(255,255,255,0.96)';
      if (DG.roundRect) DG.roundRect(ctx, bx - tw / 2, top, tw, h, 7); else { ctx.beginPath(); ctx.rect(bx - tw / 2, top, tw, h); }
      ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 4, top + h - 0.5); ctx.lineTo(x + 4, top + h - 0.5); ctx.lineTo(x, top + h + 4); ctx.fill();
      let y = top + 10;
      if (who) { ctx.font = '700 8px Fredoka, sans-serif'; ctx.fillStyle = '#c0663a'; ctx.fillText(who, bx, y); y += 9; }
      ctx.font = '600 9px Fredoka, sans-serif'; ctx.fillStyle = '#5a3a22'; for (const l of lines) { ctx.fillText(l, bx, y); y += lh; }
      ctx.globalAlpha = 1;
    }
    /* ---------- the water: a falling sheet over the painted waterfall, foam and rings where it lands, glints drifting down the stream ---------- */
    const wmask = new Image(); wmask.src = ASSET('park_water.png');
    let wm = null; // { data, cv: mask canvas, pts: water spots }
    function waterReady() {
      if (wm) return true; if (!(wmask.complete && wmask.naturalWidth)) return false;
      const c = document.createElement('canvas'); c.width = AW; c.height = AH; const x = c.getContext('2d'); x.drawImage(wmask, 0, 0, AW, AH);
      const d = x.getImageData(0, 0, AW, AH).data, on = new Uint8Array(AW * AH), pts = [];
      for (let i = 0; i < on.length; i++) if (d[i * 4] > 128) { on[i] = 1; if (i % 7 === 0) pts.push(i); }
      wm = { on, pts, cv: c }; return true;
    }
    const wet = (x, y) => { const ix = x | 0, iy = y | 0; return ix >= 0 && iy >= 0 && ix < AW && iy < AH && wm.on[iy * AW + ix] === 1; };
    // which way the water runs: out of the pool to the right, then down the stream to the lower right
    const flow = (x) => (x < 330 ? [1, 0.25] : x < 620 ? [1, 0.3] : [1, 0.42]);
    function fallSheet() { // a vertically tiling strip of soft water streaks
      const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
      let seed = 7; const r = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      for (let i = 0; i < 26; i++) {
        const sx = r() * 64, len = 20 + r() * 50, sy = r() * 128, w = 0.8 + r() * 2.2, a = 0.25 + r() * 0.5;
        const g = x.createLinearGradient(0, sy, 0, sy + len); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; for (const oy of [-128, 0, 128]) x.fillRect(sx, sy + oy, w, len);
      }
      return c;
    }
    const sheet = fallSheet(), foam = [], rings = [], glints = [];
    let ringT = 0, foamT = 0;
    function drawFall(dt) {
      // the falling sheet: two layers of streaks sliding down at different speeds, squeezed into the painted fall's outline
      ctx.save(); ctx.beginPath(); FALLPOLY.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
      const x0 = 202, w = 58, y0 = 396, h = 56;
      for (const [sp, a, sc] of [[46, 0.55, 0.45], [72, 0.4, 0.3]]) {
        const th = 128 * sc, off = (T * sp) % th; ctx.globalAlpha = a;
        for (let y = y0 - th + off; y < y0 + h; y += th) ctx.drawImage(sheet, x0, y, w, th);
      }
      // a bright lip where the water tips over
      ctx.globalAlpha = 0.5 + Math.sin(T * 7) * 0.1; ctx.fillStyle = '#fff'; ctx.fillRect(203, 397, 40, 2.2);
      ctx.restore();
      // foam boiling where it lands
      foamT -= dt; while (foamT <= 0) { foamT += LOWFX ? 0.05 : 0.025; foam.push({ x: rand(212, 258), y: rand(446, 452), vx: rand(-14, 14), vy: rand(-16, -4), r: rand(0.8, 2.2), t: 0, L: rand(0.5, 1) }); }
      for (let i = foam.length - 1; i >= 0; i--) {
        const f = foam[i]; f.t += dt; if (f.t > f.L) { foam.splice(i, 1); continue; }
        f.vy += 40 * dt; f.x += f.vx * dt; f.y += f.vy * dt; const u = f.t / f.L;
        ctx.globalAlpha = 0.85 * (1 - u); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1 + u * 0.6), 0, TAU); ctx.fill();
      }
      // rings spreading across the pool
      ringT -= dt; if (ringT <= 0) { ringT = rand(0.35, 0.6); rings.push({ x: POOL.x + rand(-10, 10), y: POOL.y - 4 + rand(-2, 2), t: 0 }); }
      ctx.save(); ctx.beginPath(); ctx.ellipse(POOL.x + 8, POOL.y + 6, POOL.rx + 22, POOL.ry + 14, 0, 0, TAU); ctx.clip(); ctx.lineWidth = 0.9;
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i]; r.t += dt; const L = 2.2; if (r.t > L) { rings.splice(i, 1); continue; }
        const u = r.t / L, rr = 6 + u * 46;
        ctx.strokeStyle = `rgba(255,255,255,${(0.6 * (1 - u) * Math.min(1, u * 6)).toFixed(3)})`;
        ctx.beginPath(); ctx.ellipse(r.x + u * 10, r.y + u * 4, rr, rr * 0.3, 0.12, 0, TAU); ctx.stroke();
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function drawStream(dt) {
      if (!waterReady()) return;
      const v = view(), want = LOWFX ? 45 : 90;
      // only bother with the water you can see
      for (let k = 0; glints.length < want && k < 40; k++) {
        const i = wm.pts[(Math.random() * wm.pts.length) | 0], x = i % AW, y = (i / AW) | 0;
        if (x < v.x - 20 || x > v.x + W / S + 20 || y < v.y - 20 || y > v.y + H / S + 20) continue;
        if (Math.hypot(x - POOL.x, (y - POOL.y) * 2.5) < 30) continue; // the pool has its own rings
        glints.push({ x, y, t: 0, L: rand(1.4, 2.8), len: rand(3, 8), sp: rand(6, 13), wob: rand(0, TAU) });
      }
      ctx.lineCap = 'round';
      for (let i = glints.length - 1; i >= 0; i--) {
        const g = glints[i]; g.t += dt; const [fx, fy] = flow(g.x), n = Math.hypot(fx, fy);
        g.x += (fx / n) * g.sp * dt; g.y += (fy / n) * g.sp * dt;
        if (g.t > g.L || !wet(g.x, g.y) || !wet(g.x + (fx / n) * g.len, g.y + (fy / n) * g.len)) { glints.splice(i, 1); continue; }
        const a = Math.sin((g.t / g.L) * Math.PI), wob = Math.sin(T * 3 + g.wob) * 0.6;
        ctx.strokeStyle = `rgba(255,255,255,${(0.75 * a).toFixed(3)})`; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.quadraticCurveTo(g.x + (fx / n) * g.len * 0.5, g.y + (fy / n) * g.len * 0.5 - 1 + wob, g.x + (fx / n) * g.len, g.y + (fy / n) * g.len); ctx.stroke();
        if (a > 0.85 && g.wob < 0.7) { ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; ctx.fillRect(g.x + (fx / n) * g.len * 0.5 - 0.6, g.y - 1.6, 1.2, 1.2); } // a little sparkle now and then
      }
    }

    /* ---------- tapping: the dumpling, a ride, a bench, the ball, or anywhere to walk; drag to look around ---------- */
    let down = null, drag = null, glide = null;
    cv.addEventListener('pointerdown', (e) => { if (DG.audio && DG.audio.unlock) DG.audio.unlock(); const c0 = clampCam(camX, camY); camX = c0.x; camY = c0.y; glide = null; down = { x: e.clientX, y: e.clientY, cx: camX, cy: camY, moved: false, hist: [] }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => {
      if (!down) return; let dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.moved && Math.hypot(dx, dy) > 8) { down.moved = true; down.x = e.clientX; down.y = e.clientY; dx = 0; dy = 0; }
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
      const r = cv.getBoundingClientRect(); tap(toWorld(e.clientX - r.left, e.clientY - r.top));
    });
    function tap(q) {
      const sz = petSize();
      if (pet.act) {
        if (pet.act.kind === 'swing') {
          const a = pet.act, q2 = swingSeat(0), ssz = sz * q2.sc;
          if (Math.abs(q.x - q2.sx) < ssz * 0.95 && q.y < q2.sy + 14 && q.y > q2.sy - ssz * 1.7) { // a push! (a generous target: it's moving)
            a.amp = Math.min(0.6, (a.amp || 0.14) + 0.09); a.spd = Math.min(4.0, (a.spd || 2.9) + 0.18); a.idle = 0; a.askT = 3.4;
            sfx('pop'); if (Math.random() < 0.6) say(a.amp > 0.5 ? pick(['Wheee!', 'So high!', 'Whoooa!']) : pick(['Wheee!', 'Higher!', 'Again!']), 1.1);
            return;
          }
          endSwing(); say('That was fun!', 1.2); // tapping anywhere else: off you hop
        }
        return;
      }
      if (Math.abs(q.x - pet.x) < sz * 0.6 && q.y < pet.y + 5 && q.y > pet.y - sz * 1.3) return petPet();
      for (const f of friends) if (Math.abs(q.x - f.x) < f.size * 0.6 && q.y < f.y + 5 && q.y > f.y - f.size * 1.3) {
        return walkTo(f.x + (pet.x < f.x ? -24 : 24), f.y, () => { pet.flip = f.x < pet.x; f.flip = pet.x < f.x; f.path = []; f.wait = 3; f.say = pick(HI); f.sayT = 2.4; sfx('squeak'); });
      }
      if (Math.hypot(q.x - ball.x, (q.y - ball.y + 5) * 1.3) < 14 && !ball.goalT) {
        // run up to the ball from the side away from the nearest goal, then through it
        const mouths = [[1362, 490], [1840, 358]], g = mouths.reduce((a, m) => (Math.hypot(m[0] - ball.x, m[1] - ball.y) < Math.hypot(a[0] - ball.x, a[1] - ball.y) ? m : a));
        const dx = g[0] - ball.x, dy = g[1] - ball.y, d = Math.hypot(dx, dy) || 1;
        pet.aim = null;
        walkTo(ball.x - (dx / d) * 24, ball.y - (dy / d) * 14, () => { pet.noKick = false; walkTo(ball.x + (dx / d) * 12, ball.y + (dy / d) * 7, () => { pet.aim = null; }); pet.aim = g; });
        if (pet.walking && !pet.aim) pet.noKick = true; return;
      }
      for (const b of BENCHES) if (inBox(q, b.box)) return sitOn(b);
      if (inBox(q, SWING.box)) return goSwing();
      if (hitAl(q)) return walkTo(al.x - 28, al.y + 2, () => { pet.flip = false; al.flip = true; askAl(); });
      if (inBox(q, WALL.box)) return goWall();
      if (inBox(q, ZIP.box)) return goZip();
      if (inBox(q, SLIDE.box)) return goSlide();
      if (inBox(q, GAZEBO)) return walkTo(262, 352, () => { pet.flip = false; say('A shady spot for a picnic! 🧺', 2); });
      if (inBox(q, FALL)) return walkTo(330, 420, () => { pet.flip = true; say('What a pretty little waterfall!', 1.8); });
      if (hitMessy(q)) return walkTo(mz.x - 28, mz.y + 2, () => { pet.flip = false; mz.flip = true; askMessy(); });
      if (hitPickles(q) || inPoly(q.x, q.y, COURT)) return walkTo(PICKLES_AT.x - 30, PICKLES_AT.y + 2, () => { pet.flip = false; pk.flip = true; askPickles(); });
      if (!free(q.x, q.y) && q.y > 420 && q.x < 1040) return walkTo(q.x, q.y, () => say(pick(['Splish splash!', 'Look at the lily pads!', 'Hello, fishies!']), 1.6));
      walkTo(q.x, q.y);
    }

    /* ---------- Pickles and the pickleball court ---------- */
    const PB = DG.Pickleball, pk = { x: PICKLES_AT.x, y: PICKLES_AT.y, flip: true, say: '', sayT: 0, ph: rand(0, 6), nextT: 6, size: PET_SIZE * 1.0 };
    const hitPickles = (q) => Math.abs(q.x - pk.x) < pk.size * 0.7 && q.y < pk.y + 6 && q.y > pk.y - pk.size * 1.4;
    function drawPickles() {
      const bob = Math.max(0, Math.sin(T * 2.2 + pk.ph)) * 1.4;
      const jx = PB.jittery() ? PB.shake(T, pk.size * 0.03) : 0;
      drawDumpling(PB.PICKLES, pk.x + jx, pk.y, pk.size, { stage: 1, hop: bob, flip: pk.flip, mood: pk.sayT > 0 ? 'joy' : 'happy', blink: ((T + pk.ph) % 3.6) < 0.12 });
      PB.drawPaddle(ctx, pk.x + jx + (pk.flip ? -1 : 1) * pk.size * 0.5, pk.y - pk.size * 0.3 - bob, pk.size * 0.6, (pk.flip ? -1 : 1) * (0.4 + Math.sin(T * 1.5) * 0.12), '#9b6ce0');
    }
    function updatePickles(dt) {
      if (pk.sayT > 0) pk.sayT -= dt;
      if ((pk.nextT -= dt) <= 0) { pk.nextT = rand(9, 16); if (Math.hypot(pet.x - pk.x, pet.y - pk.y) < 260) { pk.say = pick(PB.jittery() ? ['S-s-so much energy!', 'P-p-pickleball?', 'I can hear c-colours!'] : ['Pickleball, anyone? 🏓', 'Wanna rally?', "I'm Pickles! Let's play!"]); pk.sayT = 2.4; } }
    }
    let paused = false;
    function askPickles() {
      sfx('squeak'); pk.say = 'Hi!'; pk.sayT = 1;
      if (DG.hasCoffee && DG.hasCoffee() && !PB.jittery()) { // he's spotted your cup
        PB.chat("“Ooh, I'd love a coffee right now, can I have that one? Though I do get a bit shaky when I drink it.”<br><b>Give Pickles the coffee?</b>", [
          { label: '☕ Yes', on: () => { if (DG.hasCoffee()) PB.giveCoffee(); invite(); } },
          { label: 'No', cls: 'ghost', on: invite },
        ]);
        return;
      }
      invite();
    }
    function invite() {
      PB.chat(PB.jittery() ? '“Th-th-thanks for the coffee! I feel AMAZING! Want to p-p-play pickleball with me?”' : "“Hi, I'm Pickles! Want to play pickleball with me?”", [
        { label: '🏓 Yes!', on: playPickleball },
        { label: '❓ How to play', cls: 'ghost', on: () => DG.howTo('pickleball', invite, true) },
        { label: 'Maybe later', cls: 'ghost', on: () => { pk.say = 'The court will be here!'; pk.sayT = 2.2; } },
      ]);
    }
    function playPickleball() {
      PB.fade(() => {
        paused = true;
        PB.open({ onExit(result) {
          paused = false; last = performance.now();
          pet.x = PICKLES_AT.x - 30; pet.y = PICKLES_AT.y + 2; pet.flip = false; pk.flip = true; pet.path = []; pet.walking = false;
          const b = wrap.querySelector('.yd-coins b'); if (b) b.textContent = DG.state.coins;
          pk.say = result === 'won' ? 'You won! Rematch soon? 🏆' : result === 'lost' ? 'Good game! Come back anytime!' : 'See you on the court!'; pk.sayT = 3; pk.nextT = 10;
          if (result === 'won') { pet.mood = 'joy'; pet.moodT = 2; pet.hop = 1; say('I beat Pickles! 🎉', 2.4); }
        } });
      });
    }

    /* ---------- Messy and the football pitch ---------- */
    const SC = DG.Soccer, mz = { x: MESSY_AT.x, y: MESSY_AT.y, flip: true, say: '', sayT: 0, ph: rand(0, 6), nextT: 4, size: PET_SIZE * 1.0 };
    const hitMessy = (q) => Math.abs(q.x - mz.x) < mz.size * 0.75 && q.y < mz.y + 6 && q.y > mz.y - mz.size * 1.7;
    function drawMessy() { // keepy-uppies while he waits
      const bob = Math.max(0, Math.sin(T * 2.4 + mz.ph)) * 1.2, k = Math.abs(Math.sin(T * 3.6 + mz.ph));
      drawDumpling(SC.MESSY, mz.x, mz.y, mz.size, { stage: 1, hop: bob, flip: mz.flip, mood: mz.sayT > 0 ? 'joy' : 'happy', blink: ((T + mz.ph) % 3.4) < 0.12 });
      SC.drawMud(ctx, mz.x, mz.y - bob, mz.size, mz.flip, false);
      const bx = mz.x + (mz.flip ? -1 : 1) * mz.size * 0.55, r = 5, by = mz.y - r - 2 - k * mz.size * 0.9; // the same ball as the one on the pitch
      ctx.fillStyle = 'rgba(40,60,20,0.28)'; ctx.beginPath(); ctx.ellipse(bx, mz.y, r * (1 - k * 0.4), r * 0.35, 0, 0, TAU); ctx.fill();
      SC.drawBallAt(ctx, bx, by, r, T * 2.5 + mz.ph);
    }
    function updateMessy(dt) {
      if (mz.sayT > 0) mz.sayT -= dt;
      if ((mz.nextT -= dt) <= 0) { mz.nextT = rand(9, 15); if (Math.hypot(pet.x - mz.x, pet.y - mz.y) < 280) { mz.say = pick(['Footy, anyone? ⚽', "I'm Messy! Wanna kick about?", 'Four-a-side, who\'s in?', 'Mud is part of the game!']); mz.sayT = 2.4; } }
    }
    function askMessy() {
      sfx('squeak'); mz.say = 'Oi oi!'; mz.sayT = 1;
      SC.chat("“Hiya, I'm Messy! Fancy a game of footy?”", [
        { label: '⚽ Yes!', on: playFooty },
        { label: '❓ How to play', cls: 'ghost', on: () => DG.howTo('soccer', askMessy, true) },
        { label: 'Maybe later', cls: 'ghost', on: () => { mz.say = "I'll be here, getting muddy!"; mz.sayT = 2.2; } },
      ]);
    }
    function playFooty() {
      PB.fade(() => {
        paused = true;
        SC.open({ onExit(result) {
          paused = false; last = performance.now();
          pet.x = mz.x - 28; pet.y = mz.y + 2; pet.flip = false; mz.flip = true; pet.path = []; pet.walking = false;
          const b = wrap.querySelector('.yd-coins b'); if (b) b.textContent = DG.state.coins;
          mz.say = result === 'won' ? 'You beat us! Rematch? 🏆' : result === 'lost' ? 'Good game! Come back for more!' : result === 'draw' ? 'A draw! So close!' : 'See you on the pitch!'; mz.sayT = 3; mz.nextT = 10;
          if (result === 'won') { pet.mood = 'joy'; pet.moodT = 2; pet.hop = 1; say('We beat Messy! 🎉', 2.4); }
        } });
      });
    }

    /* ---------- Alpine Arnold and Dumpling Climb ---------- */
    const CL = DG.Climb, al = { x: AL_AT.x, y: AL_AT.y, flip: true, say: '', sayT: 0, ph: rand(0, 6), nextT: 7, size: PET_SIZE * 1.0 };
    const hitAl = (q) => Math.abs(q.x - al.x) < al.size * 0.75 && q.y < al.y + 6 && q.y > al.y - al.size * 1.9;
    function drawAl() {
      const bob = Math.max(0, Math.sin(T * 1.8 + al.ph)) * 1.2;
      drawDumpling(CL.AL, al.x, al.y, al.size, { stage: 1, hop: bob, flip: al.flip, mood: al.sayT > 0 ? 'joy' : 'happy', blink: ((T + al.ph) % 3.6) < 0.12 });
      ctx.save(); if (al.flip) { ctx.translate(al.x * 2, 0); ctx.scale(-1, 1); } CL.drawAlRope(ctx, al.x, al.y - bob, al.size); ctx.restore();
      CL.drawAlHat(ctx, al.x, al.y - bob, al.size);
    }
    function updateAl(dt) {
      if (al.sayT > 0) al.sayT -= dt;
      if ((al.nextT -= dt) <= 0) { al.nextT = rand(10, 16); if (Math.hypot(pet.x - al.x, pet.y - al.y) < 280) { al.say = pick(['Guten Tag!', 'Yodel-ay-hee-hoo!', 'A little climb, ja? 🧗', 'Achtung! Ze birds up top!', 'Ze mountain is calling!']); al.sayT = 2.4; } }
    }
    function askAl() {
      sfx('squeak'); al.say = 'Guten Tag!'; al.sayT = 1;
      CL.invite((d) => { if (d) playClimb(d); else { al.say = 'Ze mountain vill vait!'; al.sayT = 2.2; } });
    }
    function playClimb(diff) {
      PB.fade(() => {
        paused = true;
        CL.open({ diff, onExit(result) {
          paused = false; last = performance.now();
          pet.x = al.x - 28; pet.y = al.y + 2; pet.flip = false; al.flip = true; pet.path = []; pet.walking = false;
          const b = wrap.querySelector('.yd-coins b'); if (b) b.textContent = DG.state.coins;
          al.say = result === 'won' ? 'Wunderbar! 🏔️' : result === 'lost' ? 'Gut effort! Again soon, ja?' : 'Auf Wiedersehen!'; al.sayT = 3; al.nextT = 10;
          if (result === 'won') { pet.mood = 'joy'; pet.moodT = 2; pet.hop = 1; say('I climbed the wall! 🎉', 2.4); }
        } });
      });
    }

    /* ---------- home ---------- */
    let leaving = false;
    function goHome() {
      if (leaving) return; leaving = true; sfx('click');
      const btn = wrap.querySelector('[data-a=home]'); if (btn) btn.classList.add('leaving');
      const f = document.createElement('div'); f.className = 'tn-fade tn-fade-walk'; document.body.appendChild(f);
      requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add('on')));
      [0, 300, 600, 900, 1200].forEach((ms) => setTimeout(() => sfx('plod'), ms));
      setTimeout(() => { close(); setTimeout(() => { f.classList.remove('on'); setTimeout(() => f.remove(), 1000); }, 150); }, 1400);
    }
    wrap.querySelector('[data-a=home]').addEventListener('click', goHome);
    // the dock's shortcuts walk you over, the same as tapping them in the park (the camera follows you there)
    const dockGo = (fn) => () => { if (leaving || paused || (pet.act && pet.act.kind !== 'swing')) return; sfx('click'); pan = 0; drag = null; glide = null; fn(); pet.rush = pet.walking; };
    wrap.querySelector('[data-a=pickle]').addEventListener('click', dockGo(() => walkTo(PICKLES_AT.x - 30, PICKLES_AT.y + 2, () => { pet.flip = false; pk.flip = true; askPickles(); })));
    wrap.querySelector('[data-a=footy]').addEventListener('click', dockGo(() => walkTo(mz.x - 28, mz.y + 2, () => { pet.flip = false; mz.flip = true; askMessy(); })));
    wrap.querySelector('[data-a=climb]').addEventListener('click', dockGo(() => walkTo(al.x - 28, al.y + 2, () => { pet.flip = false; al.flip = true; askAl(); })));

    /* ---------- each frame ---------- */
    const LOWFX = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    let lastDraw = 0, camMove = 0, camPX = 0;
    function frame(now) {
      if (!open_) return;
      if (paused) { raf = 0; setTimeout(() => { if (open_) raf = requestAnimationFrame(frame); }, 250); return; } // a game covers the park: just check back now and then
      const still = !drag && !glide && !pet.walking && !pet.act && camMove < 2; // nothing of yours moving: the scenery can tick over slower
      if (DG.slowFrames && now - lastDraw < (still ? 45 : 30) && !drag) { raf = requestAnimationFrame(frame); return; }
      lastDraw = now;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
      if (pet.walking) {
        let left = (pet.rush ? 200 : 85) * dt;
        while (left > 0 && pet.walking) {
          const dx = pet.tx - pet.x, dy = pet.ty - pet.y, d = Math.hypot(dx, dy);
          if (d > 2) pet.flip = dx < -0.5 * Math.abs(dy) ? true : dx > 0.5 * Math.abs(dy) ? false : pet.flip;
          if (d <= left) {
            pet.x = pet.tx; pet.y = pet.ty; left -= d; pet.path.shift();
            if (pet.path.length) { pet.tx = pet.path[0].x; pet.ty = pet.path[0].y; } else { pet.walking = false; const cb = pet.onArrive; pet.onArrive = null; if (cb) cb(); }
          } else { pet.x += (dx / d) * left; pet.y += (dy / d) * left; left = 0; }
        }
      }
      updatePickles(dt); updateMessy(dt); updateAl(dt); updateAct(dt); updateZipBack(dt); updateFriends(dt); updateBall(dt);
      if (pet.moodT > 0) pet.moodT -= dt; if (pet.sayT > 0) pet.sayT -= dt; if (pet.hop > 0) pet.hop = Math.max(0, pet.hop - dt * 2.5);
      const focus = pet.act && pet.act.kind === 'zip' ? { x: zipSeat.x, y: 300 } : { x: pet.x, y: pet.y };
      if (drag) { const k = 1 - Math.exp(-dt * 22); camX += (drag.x - camX) * k; camY += (drag.y - camY) * k; }
      else if (glide) {
        camX += glide.vx * dt; camY += glide.vy * dt; const c0 = clampCam(camX, camY); if (c0.x !== camX) glide.vx = 0; if (c0.y !== camY) glide.vy = 0; camX = c0.x; camY = c0.y;
        const f = Math.exp(-dt * 4.5); glide.vx *= f; glide.vy *= f; pan = performance.now(); if (Math.hypot(glide.vx, glide.vy) < 8) glide = null;
      } else if (!pan || now - pan > 2500 || pet.walking || pet.act) {
        const c0 = clampCam(focus.x, focus.y - 60), k = 1 - Math.exp(-dt * 2.6); camX += (c0.x - camX) * k; camY += (c0.y - camY) * k;
      }
      camMove = Math.abs(camX - camPX) / Math.max(dt, 0.001); camPX = camX;

      ctx.fillStyle = '#7cc04f'; ctx.fillRect(0, 0, W, H);
      const v = view();
      ctx.save(); ctx.scale(S, S); ctx.translate(-v.x, -v.y); ctx.imageSmoothingQuality = 'medium';
      if (bgOk()) {
        { const kx = bg.naturalWidth / AW, ky = bg.naturalHeight / AH, vx0 = Math.max(0, Math.floor(v.x)), vy0 = Math.max(0, Math.floor(v.y)), vw = Math.min(AW - vx0, Math.ceil(W / S) + 2), vh = Math.min(AH - vy0, Math.ceil(H / S) + 2);
          ctx.drawImage(bg, vx0 * kx, vy0 * ky, vw * kx, vh * ky, vx0, vy0, vw, vh); } // only the part on screen
        const vR = v.x + W / S, vB = v.y + H / S, seen = (x, y, m) => x > v.x - m && x < vR + m && y > v.y - m && y < vB + m + 60; // only draw what's on screen (or nearly)
        drawStream(dt); if (seen(230, 420, 80)) drawFall(dt);
        if (seen(1220, 214, 100)) drawZipWire();
        // everyone, nearest the bottom drawn last; the painted things you can walk behind stand among them
        const list = [];
        if (!pet.act) list.push({ x: pet.x, y: pet.sit ? pet.sit.box[3] + 1 : pet.y, draw: drawPet });
        for (const f of friends) list.push({ x: f.x, y: f.y, draw: () => { const walking = f.path.length; drawDumpling(f, f.x, f.y, f.size, { stage: 1, hop: walking ? Math.abs(Math.sin(T * 9 + f.ph)) * 2.6 : Math.max(0, Math.sin(T * 1.6 + f.ph)) * 1.2, flip: f.flip, mood: f.sayT > 0 ? 'joy' : 'happy', run: walking ? T * 12 + f.ph : null, blink: ((T + f.ph) % 4) < 0.12 }); } });
        list.push({ x: ball.x, y: ball.y, draw: drawBall }, { x: pk.x, y: pk.y, draw: drawPickles }, { x: mz.x, y: mz.y, draw: drawMessy }, { x: al.x, y: al.y, draw: drawAl });
        if (!(pet.act && pet.act.kind === 'zip')) list.push({ y: 300, draw: () => drawZipSeat(zipSeat.x, zipSeat.swing) });
        OCC.forEach((o) => { occCut(o); const b = o.box; if (b[0] + b[2] > v.x - 10 && b[0] < vR + 10 && b[1] + b[3] > v.y - 10 && b[1] < vB + 10) list.push({ y: o.base, draw: () => drawOcc(o) }); });
        if (seen(1180, 360, 80)) { list.push({ y: 396, draw: () => drawSwingSeat(0) }); list.push({ y: 396.1, draw: () => drawSwingSeat(1) }); }
        if (seen(810, 160, 60)) list.push({ y: 348.01, draw: drawFlag }); // just in front of the play structure it flies over
        if (seen(1335, 175, 40)) list.push({ y: 1, draw: drawZipFlags }); // high up: behind anyone walking past
        list.filter((it) => it.x == null || seen(it.x, it.y, 90)).sort((a, b) => sortKey(a) - sortKey(b)).forEach((it) => it.draw());
        if (pet.act) drawAct();
      }
      for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt; if (s.t > 1.4) { sparks.splice(i, 1); continue; } s.vy += 160 * dt; s.x += s.vx * dt; s.y += s.vy * dt; ctx.globalAlpha = Math.min(1, (1.4 - s.t) * 2); ctx.fillStyle = s.c; ctx.fillRect(s.x - 1.2, s.y - 1.2, 2.4, 2.4); }
      ctx.globalAlpha = 1;
      for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i]; h.t += dt; if (h.t > 1.2) { hearts.splice(i, 1); continue; } h.x += h.vx * dt; h.y += h.vy * dt; ctx.globalAlpha = Math.min(1, (1.2 - h.t) * 2); ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💗', h.x, h.y); ctx.globalAlpha = 1; }
      if (pet.sayT > 0) {
        let bx = pet.x, by = pet.y;
        if (pet.act && pet.act.kind === 'swing') { const q = swingSeat(0); bx = q.sx; by = q.sy; }
        if (pet.act && pet.act.kind === 'zip') { bx = zipSeat.x; by = 214 + ZIP.drop; }
        bubble(pet.say, bx, by - petSize() * 1.45, pet.sayT);
      }
      for (const f of friends) if (f.sayT > 0) bubble(f.say, f.x, f.y - f.size * 1.4, f.sayT, f.name);
      if (pk.sayT > 0) bubble(pk.say, pk.x, pk.y - pk.size * 1.4, pk.sayT, "Pickles");
      if (mz.sayT > 0) bubble(mz.say, mz.x, mz.y - mz.size * 1.4, mz.sayT, 'Messy');
      if (al.sayT > 0) bubble(al.say, al.x, al.y - al.size * 1.7, al.sayT, 'Alpine Arnold');
      ctx.restore();
      raf = requestAnimationFrame(frame);
    }
    loadWalk(() => { const s = nearestFree(pet.x, pet.y); if (s) { pet.x = s.x; pet.y = s.y; } friends.forEach((f) => { const q = nearestFree(f.x, f.y); if (q) { f.x = q.x; f.y = q.y; } }); { const q = nearestFree(mz.x, mz.y); if (q) { mz.x = q.x; mz.y = q.y; } } { const q = nearestFree(al.x, al.y); if (q) { al.x = q.x; al.y = q.y; } } say('The park! ✨', 2); });
    DG.Park._test = { pet, walkTo, tap, ball, mz, playFooty, al, playClimb, askAl, toWorld, OCC, free, friends };
    raf = requestAnimationFrame(frame);

    function close() {
      open_ = false; cancelAnimationFrame(raf); window.removeEventListener('resize', resize);
      wrap.classList.add('out'); setTimeout(() => wrap.remove(), 220);
      if (DG.audio && DG.audio.homeTrack) DG.audio.homeTrack(); if (DG.Home && DG.Home.renderHud) DG.Home.renderHud();
    }
  }
  DG.Park = { open };
})(window.DG);

