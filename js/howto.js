/* My Pet Dumpling: "How to play" slides. One idea a slide, each with a little moving picture.
   DG.ui.slides(list, { last, onDone }) shows any set of slides (the arena's battle tutorial uses it too).
   DG.howTo(game, onDone) shows the slides for 'pickleball', 'climb' or 'soccer'; DG.howToSeen(game) says whether they have been. */
(function (DG) {
  const TAU = Math.PI * 2, AW = 250, AH = 170;
  const click = () => { try { DG.audio.play('click'); } catch (e) { /* no sound */ } };

  /** list: [{ art: html } or { draw(c, t), bg }, t: title, p: text }]. last: the words on the final button. */
  DG.ui.slides = function (list, o) {
    o = o || {}; let i = 0, raf = 0;
    const run = (cv, draw) => {
      const c = cv.getContext('2d'), t0 = performance.now(), still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const frame = (now) => { if (!cv.isConnected) return; const k = cv.width / AW; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, AW, AH); c.lineCap = c.lineJoin = 'round'; draw(c, still ? 0.8 : Math.max(0, now - t0) / 1000); raf = requestAnimationFrame(frame); };
      raf = requestAnimationFrame(frame);
    };
    DG.ui.modal({
      cls: 'tu-modal', dismissable: false,
      html: `<div class="tu"><div class="tu-slide"></div><div class="tu-dots"></div>
        <div class="tu-btns"><button class="btn ghost tu-back">← Back</button><button class="btn primary tu-next">Next →</button></div>
        <button class="tu-skip">Skip</button></div>`,
      onOpen(el, close) {
        const $ = (q) => el.querySelector(q);
        const done = () => { cancelAnimationFrame(raf); close(); if (o.onDone) setTimeout(o.onDone, 230); };
        const show = () => {
          const s = list[i]; cancelAnimationFrame(raf);
          $('.tu-slide').innerHTML = `${s.draw ? `<canvas class="tu-cv" width="${AW * 2}" height="${AH * 2}" style="background:${s.bg}" aria-hidden="true"></canvas>` : s.art}<h3>${s.t}</h3><p>${s.p}</p>`;
          if (s.draw) run($('.tu-cv'), s.draw);
          $('.tu-dots').innerHTML = list.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
          $('.tu-back').style.visibility = i ? 'visible' : 'hidden';
          $('.tu-next').textContent = i === list.length - 1 ? (o.last || 'Got it!') : 'Next →';
        };
        $('.tu-next').onclick = () => { click(); if (i < list.length - 1) { i++; show(); } else done(); };
        $('.tu-back').onclick = () => { click(); if (i) { i--; show(); } };
        $('.tu-skip').onclick = () => { click(); done(); };
        show();
      },
      onClose() { cancelAnimationFrame(raf); },
    });
  };

  /* ---------- drawing helpers ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  const part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const pics = {}; function pic(src) { return (pics[src] = pics[src] || Object.assign(new Image(), { src: (window.DG_ASSETS && window.DG_ASSETS[src]) || src })); }
  function put(c, im, x, y, w, h, rot) { if (!im || (im.naturalWidth === 0)) return; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); }
  function dump(c, who, x, y, size, o) { c.fillStyle = 'rgba(40,50,20,0.2)'; if (!(o && o.air)) { c.beginPath(); c.ellipse(x, y + 1, size * 0.46, size * 0.1, 0, 0, TAU); c.fill(); } DG.draw.dumpling(c, Object.assign({ type: who.type, look: who.look, x, y, size, shadow: false, stage: 1, mood: 'happy' }, o || {})); }
  function me(c, x, y, size, o) { const p = DG.pet(); dump(c, p, x, y, size, Object.assign({ stage: DG.stageIndex ? DG.stageIndex() : 1, accessory: p.accessory, trait: DG.traitShown ? DG.traitShown(p) : null }, o || {})); }
  function text(c, s, x, y, px, col) { c.font = `700 ${px}px Fredoka, sans-serif`; c.textAlign = 'center'; c.lineWidth = px * 0.22; c.strokeStyle = 'rgba(60,35,15,0.55)'; c.strokeText(s, x, y); c.fillStyle = col || '#fff'; c.fillText(s, x, y); }
  /** a swipe along pts, k of the way there, with a fingertip at its end */
  function swipe(c, pts, k, col, finger) {
    if (k <= 0) return; const n = pts.length - 1, at = (u) => { const i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; };
    const N = 24, path = () => { c.beginPath(); for (let i = 0; i <= N; i++) { const q = at((i / N) * k); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.stroke(); };
    const e = at(k), b = at(Math.max(0, k - 0.12)), a = Math.atan2(e[1] - b[1], e[0] - b[0]);
    c.strokeStyle = 'rgba(60,35,15,0.35)'; c.lineWidth = 11; path(); c.strokeStyle = col || '#fff'; c.lineWidth = 7; path();
    c.save(); c.translate(e[0], e[1]); c.rotate(a); c.fillStyle = col || '#fff'; c.strokeStyle = 'rgba(60,35,15,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(17, 0); c.lineTo(-3, -11); c.lineTo(-3, 11); c.closePath(); c.fill(); c.stroke(); c.restore();
    if (finger !== false) hand(c, e[0], e[1] + 6, true);
  }
  function hand(c, x, y, down) { // a fingertip coming up from below
    if (down) { c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 12, 0, TAU); c.stroke(); }
    c.save(); c.translate(x, y); c.rotate(-0.3); c.fillStyle = '#ffd9b3'; c.strokeStyle = '#a8683a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-7, 34); c.lineTo(-7, 2); c.arc(0, 2, 7, Math.PI, 0); c.lineTo(7, 34); c.fill(); c.stroke();
    c.fillStyle = '#fff1e2'; c.beginPath(); c.ellipse(0, 1, 4, 5, 0, 0, TAU); c.fill(); c.restore();
  }

  /* ---------- pickleball ---------- */
  const pball = (c, x, y, r) => { c.fillStyle = '#ffe14a'; c.strokeStyle = '#b58a10'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(150,110,10,0.55)'; for (const [a, b] of [[-0.35, -0.3], [0.35, -0.2], [0, 0.35]]) { c.beginPath(); c.arc(x + a * r, y + b * r, r * 0.15, 0, TAU); c.fill(); } };
  function court(c) { c.fillStyle = '#4f9d57'; c.fillRect(0, 0, AW, AH); c.fillStyle = '#3f78c9'; c.beginPath(); c.moveTo(78, 26); c.lineTo(172, 26); c.lineTo(226, 170); c.lineTo(24, 170); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.moveTo(125, 26); c.lineTo(125, 54); c.moveTo(125, 104); c.lineTo(125, 170); c.moveTo(49, 104); c.lineTo(201, 104); c.stroke(); c.fillStyle = 'rgba(30,40,60,0.45)'; c.fillRect(54, 56, 142, 15); c.fillStyle = '#fff'; c.fillRect(54, 54, 142, 3.5); }
  const PB = () => DG.Pickleball;
  const pickles = (c, x, y, s, o) => { dump(c, PB().PICKLES, x, y, s, o); PB().drawPaddle(c, x + s * 0.5, y - s * 0.28, s * 0.6, 0.4, '#9b6ce0'); };
  const pbYou = (c, x, y, s, o, a) => { me(c, x, y, s, o); PB().drawPaddle(c, x + s * 0.5, y - s * 0.25, s * 0.6, a == null ? 0.4 : a, '#ff8a5c'); };
  const HOW = {};
  HOW.pickleball = { last: "Let's play! 🏓", list: () => [
    { bg: '#4f9d57', t: 'First to 11', p: 'Score <b>11 points</b> before Pickles does. You have to win by <b>2</b>!',
      draw(c, t) { court(c); pickles(c, 108, 44, 34, { hop: Math.abs(Math.sin(t * 3)) * 2 }); pbYou(c, 112, 158, 56, { mood: 'joy', hop: Math.abs(Math.sin(t * 5)) * 7 }); text(c, '11', 210, 140, 30, '#ffe27a'); text(c, '9', 206, 40, 22); } },
    { bg: '#4f9d57', t: 'Serve', p: '<b>Tap</b> to drop the ball, then <b>swipe up</b> as it bounces.',
      draw(c, t) { const u = t % 2.8; court(c); pbYou(c, 76, 156, 54, {}, 0.4 - part(u, 1.35, 1.5) * 1.1);
        const x = 128; let y = 88, bx = x, r = 9; if (u > 0.5) { const f = part(u, 0.5, 0.95); y = 88 + f * f * 64; } if (u > 0.95) y = 152 - Math.sin(part(u, 0.95, 1.75) * Math.PI) * 34; if (u > 1.4) { const f = part(u, 1.4, 2.1); bx = x + 10 * f; y = 120 - f * 92; r = 9 - f * 4.5; }
        pball(c, bx, y, r); if (u < 0.75) hand(c, 190, 120, u > 0.35); else if (u > 1.05 && u < 2.2) swipe(c, [[190, 138], [196, 62]], ease(part(u, 1.05, 1.45))); } },
    { bg: '#4f9d57', t: 'Hit on green', p: 'A ring closes in on the ball. <b>Swipe</b> when it turns <b style="color:#3ea52e">green</b>!',
      draw(c, t) { const u = t % 2.6, f = part(u, 0.2, 1.4), now = u > 1.28 && u < 1.75, g = part(u, 1.5, 2.2); court(c); pbYou(c, 82, 158, 56, {}, 0.4 - part(u, 1.45, 1.6) * 1.1);
        const x = 100 + f * 34 + g * 10, y = 34 + f * 84 - g * 88, r = 4 + f * 7 - g * 6; pball(c, x, y, r);
        if (u < 1.75 && u > 0.35) { c.strokeStyle = now ? '#7dff6a' : 'rgba(255,255,255,0.85)'; c.lineWidth = now ? 5 : 2.5; c.beginPath(); c.arc(x, y, r * 1.6 + (1 - f) * 48, 0, TAU); c.stroke(); }
        if (now) text(c, 'NOW!', 200, 36, 20, '#7dff6a'); if (u > 1.3 && u < 2.3) swipe(c, [[196, 140], [204, 66]], ease(part(u, 1.3, 1.6)), '#7dff6a'); } },
    { bg: '#4f9d57', t: 'Aim and power', p: 'The ball goes the way you swipe. A <b>faster</b> swipe hits <b>harder</b>.',
      draw(c, t) { const u = t % 4.2, right = u > 2.1, v = u % 2.1, d = right ? 1 : -1, sp = right ? 0.22 : 0.5, g = part(v, 0.5 + sp, 0.5 + sp + (right ? 0.45 : 0.95)); court(c); pickles(c, 125 - d * 22, 44, 30); pbYou(c, 78, 158, 50, {}, 0.4 - part(v, 0.5, 0.6) * 1.1);
        pball(c, 125 + d * 40 * g, 122 - 88 * g, 10 - g * 5); swipe(c, [[196 - d * 8, 140], [196 + d * 24, 72]], ease(part(v, 0.5, 0.5 + sp)), right ? '#ffb13a' : '#fff'); text(c, right ? 'Fast!' : 'Gentle', 46, 60, 17, right ? '#ffd27a' : '#fff'); } },
    { bg: 'linear-gradient(#6aa8ea,#3f78c9)', t: 'Trick shots', p: 'Swipe <b>straight up</b> for topspin, <b>flat</b> to slice, or in a <b>curve</b> to bend the ball.',
      draw(c, t) { const u = t % 3.6, k = (i) => (u > i * 1.0 ? ease(part(u, i * 1.0, i * 1.0 + 0.6)) : 0), cur = []; for (let i = 0; i <= 12; i++) { const a = i / 12; cur.push([194 + Math.sin(a * Math.PI) * 26, 118 - a * 76]); }
        swipe(c, [[42, 118], [42, 48]], k(0), '#ffd84a', u < 1); swipe(c, [[90, 92], [148, 78]], k(1), '#8ef0c0', u >= 1 && u < 2); swipe(c, cur, k(2), '#ffb0d8', u >= 2);
        text(c, 'Topspin', 42, 156, 15); text(c, 'Slice', 120, 156, 15); text(c, 'Bend', 206, 156, 15); } },
  ] };

  /* ---------- climbing ---------- */
  let spr = null; const sprites = () => (spr = spr || DG.Climb.makeSprites(80)), im = (s) => DG.Climb.spriteImg(s);
  const wall = (c) => { const w = pic('img/climb/wall.webp'); c.fillStyle = '#b99a75'; c.fillRect(0, 0, AW, AH); if (w.naturalWidth) c.drawImage(w, 100, 100, 500, 340, 0, 0, AW, AH); };
  const hold = (c, x, y, n, s) => put(c, pic(n === 'x' ? 'img/climb/crumbly.png' : `img/climb/hold_${n}.png`), x, y, s || 40, s || 40);
  const climber = (c, x, y, o) => me(c, x, y + 20, 44, Object.assign({ air: true }, o || {}));
  /** a hop from a to b */
  const hop = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * 8];
  HOW.climb = { last: "Let's climb! 🧗", list: () => [
    { bg: '#b99a75', t: 'Swipe to climb', p: 'Swipe <b>up, down, left or right</b> to hop to the next hold.',
      draw(c, t) { const u = t % 3, H = [[60, 136], [60, 84], [112, 84], [112, 32]]; wall(c); H.forEach((h, i) => hold(c, h[0], h[1], i)); const i = Math.min(2, Math.floor(u / 0.9)), v = u - i * 0.9, q = hop(H[i], H[i + 1], ease(part(v, 0.35, 0.55)));
        climber(c, q[0], q[1], { mood: u > 2.5 ? 'joy' : 'happy' }); if (u < 2.7) swipe(c, i === 1 ? [[168, 104], [216, 104]] : [[192, 128], [192, 72]], ease(part(v, 0.08, 0.4))); } },
    { bg: '#b99a75', t: 'Find the way up', p: 'Some paths are <b>dead ends</b>. If there\'s no hold above you, go back and try another way.',
      draw(c, t) { const u = t % 5, P = [[70, 140], [70, 92], [70, 44], [70, 92], [125, 92], [180, 92], [180, 44]]; wall(c); [[70, 140, 0], [70, 92, 1], [70, 44, 2], [125, 92, 3], [180, 92, 4], [180, 44, 5]].forEach((h) => hold(c, ...h)); const i = Math.min(5, Math.floor(u / 0.7)), q = hop(P[i], P[i + 1], ease(part(u - i * 0.7, 0.3, 0.6)));
        climber(c, q[0], q[1], { mood: i === 2 && u < 1.75 ? 'sad' : u > 4.1 ? 'joy' : 'happy' }); if (u > 1.2 && u < 1.95) text(c, '?', 108, 42, 30, '#ffd84a'); if (u > 4.1) text(c, '✓', 216, 46, 28, '#8dff7a'); } },
    { bg: '#b99a75', t: 'Cracked holds', p: 'Cracked holds <b>crumble</b> soon after you grab them. Don\'t hang about!',
      draw(c, t) { const u = t % 3.2, gone = part(u, 1.75, 2.2), sh = u > 0.5 && u < 1.75 ? Math.sin(t * 60) * 1.8 : 0; wall(c); hold(c, 70, 110, 0, 46); hold(c, 190, 66, 3, 46); if (gone < 1) { c.globalAlpha = 1 - gone; put(c, pic('img/climb/crumbly.png'), 130 + sh, 88 + gone * 60, 50, 50, gone * 0.6); c.globalAlpha = 1; }
        const q = u < 1.3 ? hop([70, 110], [130, 88], ease(part(u, 0.3, 0.55))) : hop([130, 88], [190, 66], ease(part(u, 1.3, 1.6))); climber(c, q[0] + (u < 1.3 ? sh : 0), q[1], { mood: u > 1.6 ? 'joy' : 'happy' }); if (gone > 0 && gone < 1) text(c, 'Crack!', 130, 150, 17, '#ffd84a'); } },
    { bg: '#b99a75', t: 'Watch out!', p: 'Dodge the <b>birds</b>, <b>falling rocks</b> and <b>swinging dumplings</b>. Each hit costs a ★, and you have three.',
      draw(c, t) { const u = t % 3, S = sprites(); wall(c); [[70, 132, 0], [125, 132, 1], [125, 84, 4]].forEach((h) => hold(c, ...h)); const q = hop([125, 132], [70, 132], ease(part(u, 1.0, 1.25)));
        put(c, im(S.rock), 125, -30 + part(u, 0.7, 1.9) * 240, 42, 42, t * 3); put(c, im(S.bird[[0, 1, 2, 1][Math.floor(t * 8) % 4]]), -30 + part(u, 0, 3) * 310, 60 + Math.sin(t * 5) * 4, 58, 46); climber(c, q[0], q[1], { mood: u > 1.2 ? 'joy' : 'happy' });
        if (u < 1) text(c, '!', 158, 128, 30, '#ff6a4a'); text(c, '★★★', 208, 154, 22, '#ffcf3a'); } },
    { bg: '#b99a75', t: 'Reach the flag', p: 'Rest on the <b>wide ledges</b>, where nothing can hit you. Grab <b>butterflies</b> on the way, and get to the top as fast as you can!',
      draw(c, t) { const S = sprites(); wall(c); c.fillStyle = 'rgba(40,25,10,0.3)'; c.fillRect(10, 142, 230, 8); c.fillStyle = '#9b7b58'; c.fillRect(8, 126, 234, 17); c.fillStyle = '#c3a37c'; c.fillRect(8, 122, 234, 6); c.fillStyle = '#6fae48'; for (let i = 0; i < 12; i++) { c.beginPath(); c.ellipse(16 + i * 20, 122, 11, 4, 0, 0, TAU); c.fill(); }
        put(c, pic('img/climb/flag_pole.png'), 186, 66, 24, 112); put(c, pic('img/climb/flag_cloth.png'), 212, 34 + Math.sin(t * 4) * 1.5, 52, 33, Math.sin(t * 4) * 0.05); me(c, 100, 122, 56, { mood: 'joy', hop: Math.abs(Math.sin(t * 5)) * 8 });
        const f = im(S.fly[Math.floor(t * 7) % 2]); put(c, f, 38 + Math.sin(t * 1.6) * 8, 50 + Math.sin(t * 2.7) * 7, 36, 31); put(c, f, 138 + Math.sin(t * 1.3 + 2) * 7, 32 + Math.sin(t * 2.3 + 1) * 6, 30, 26); } },
  ] };

  /* ---------- soccer ---------- */
  const pitch = (c, goal) => { for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#5fb04a' : '#6dbd55'; c.fillRect(0, i * 34, AW, 34); } if (!goal) return; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 34); c.lineTo(AW, 34); c.moveTo(60, 34); c.lineTo(60, 70); c.lineTo(190, 70); c.lineTo(190, 34); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1; c.beginPath(); for (let x = 90; x <= 160; x += 7) { c.moveTo(x, 6); c.lineTo(x, 34); } for (let y = 6; y <= 34; y += 7) { c.moveTo(88, y); c.lineTo(162, y); } c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(87, 35); c.lineTo(87, 6); c.lineTo(163, 6); c.lineTo(163, 35); c.stroke(); };
  const SC = () => DG.Soccer, sball = (c, x, y, r, s) => SC().drawBallAt(c, x, y, r, s);
  const PIP = { type: 'bao', look: { color: 'pink', eyes: 'sparkle', cheeks: 'hearts' } };
  const messy = (c, x, y, s, o) => { dump(c, SC().MESSY, x, y, s, o); SC().drawMud(c, x, y - ((o && o.hop) || 0), s, !!(o && o.flip), false); };
  HOW.soccer = { last: "Let's play! ⚽", list: () => [
    { bg: '#6dbd55', t: 'Beat Messy\'s team', p: 'It\'s 4-a-side for <b>90 seconds</b>. You play up front with <b>Pip</b>. The most goals wins!',
      draw(c, t) { pitch(c); me(c, 62, 130, 60, { mood: 'joy', hop: Math.abs(Math.sin(t * 5)) * 6 }); dump(c, PIP, 124, 112, 44, { hop: Math.abs(Math.sin(t * 5 + 1)) * 5 }); messy(c, 202, 130, 54, { flip: true, hop: Math.abs(Math.sin(t * 4 + 2)) * 4 }); sball(c, 130, 142 - Math.abs(Math.sin(t * 4)) * 16, 10, t * 2); text(c, 'You', 62, 154, 15); text(c, 'Pip', 124, 72, 14); text(c, 'Messy', 202, 154, 15); } },
    { bg: '#6dbd55', t: 'Left thumb moves', p: 'Put your left thumb down and <b>push the joystick</b> the way you want to run.',
      draw(c, t) { const a = t * 1.3, dx = Math.cos(a), dy = Math.sin(a); pitch(c); c.fillStyle = 'rgba(255,255,255,0.28)'; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3; c.beginPath(); c.arc(60, 104, 38, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(60 + dx * 24, 104 + dy * 24, 17, 0, TAU); c.fill(); hand(c, 60 + dx * 24, 106 + dy * 24);
        const x = 176 + Math.sin(a) * 34, y = 112 - Math.cos(a) * 30; me(c, x, y, 50, { flip: dx < 0, run: t * 12, hop: Math.abs(Math.sin(t * 10)) * 3 }); sball(c, x + (dx < 0 ? -28 : 28), y - 4, 8, t * 8); } },
    { bg: '#6dbd55', t: 'Right thumb kicks', p: '<b>Swipe</b> to kick the ball that way. A <b>longer</b> swipe kicks harder.',
      draw(c, t) { const u = t % 4, long = u > 2, v = u % 2, L = long ? 92 : 40, g = part(v, 0.75, long ? 1.15 : 1.5); pitch(c); me(c, 66, 154, 52, { flip: false }); sball(c, 100, 146 - g * (long ? 170 : 62), 10, g * 14); swipe(c, [[190, 142], [190, 142 - L]], ease(part(v, 0.3, 0.7)), long ? '#ffb13a' : '#fff'); text(c, long ? 'Power!' : 'Soft', 190, 34, 18, long ? '#ffd27a' : '#fff'); } },
    { bg: '#6dbd55', t: 'Pass or shoot', p: 'Swipe toward <b>Pip</b> to pass. Swipe toward the <b>goal</b> to shoot!',
      draw(c, t) { const u = t % 4.4, shoot = u > 2.2, v = u % 2.2, g = ease(part(v, 0.75, 1.3)); pitch(c, true); dump(c, PIP, 34, 104, 42, { hop: !shoot && v > 1.2 ? Math.abs(Math.sin(t * 8)) * 6 : 0, mood: 'joy' }); me(c, 112, 158, 50); const to = shoot ? [128, 22] : [62, 98]; sball(c, 142 + (to[0] - 142) * g, 148 + (to[1] - 148) * g, 10 - g * 2, g * 10);
        swipe(c, shoot ? [[214, 146], [208, 82]] : [[222, 138], [166, 102]], ease(part(v, 0.3, 0.7)), shoot ? '#ffb13a' : '#8fd4ff'); if (v > 1.3) text(c, shoot ? 'GOAL!' : 'Pass!', shoot ? 210 : 66, shoot ? 34 : 54, 20, '#ffe27a'); } },
    { bg: '#6dbd55', t: 'Win it back', p: '<b>Run into</b> whoever has the ball to tackle them, or <b>swipe</b> to slide in from further away.',
      draw(c, t) { const u = t % 2.8, k = ease(part(u, 0.75, 1.2)), hit = u > 1.1; pitch(c); messy(c, 172 + part(u, 1.1, 1.4) * 14, 112, 50, { flip: true, mood: hit ? 'sad' : 'happy', hop: hit ? Math.sin(part(u, 1.1, 1.5) * Math.PI) * 12 : 0 }); const x = 46 + k * 78; me(c, x, 120, 50, { rot: k > 0 && u < 1.6 ? -0.45 : 0, mood: u > 1.5 ? 'joy' : 'happy' }); const b = part(u, 1.1, 1.6); sball(c, 140 - Math.sin(b * Math.PI / 2) * -4, 116 - Math.sin(b * Math.PI) * 26, 9, b * 8);
        if (u < 1.7) swipe(c, [[84, 152], [160, 152]], ease(part(u, 0.3, 0.7)), '#fff', false); if (u > 1.5) text(c, 'Got it!', 124, 48, 20, '#ffe27a'); } },
  ] };

  const seen = () => { const s = DG.state.settings; return (s.howTo = s.howTo || {}); };
  DG.howToSeen = (game) => !!seen()[game];
  /** The slides for a game. onDone runs after the last one (or Skip); again: just a reminder, so the last button says "Got it!" */
  DG.howTo = (game, onDone, again) => DG.ui.slides(HOW[game].list(), { last: again ? 'Got it!' : HOW[game].last, onDone() { seen()[game] = true; if (DG.save) DG.save(); if (onDone) onDone(); } });
  DG.howTo._list = (g) => HOW[g].list();
})(window.DG);
