/* My Pet Dumpling: growing up. A full-screen show when your dumpling reaches a new stage.
   It glows and wobbles while sparkles rush in, then bursts into its new size with rainbow rays, rings, confetti and
   fireworks; its name bounces in, a ladder shows how far it has come, and everything it unlocked pops up.
   DG.growUp({ pet, from, to, unlocks: [{ icon, text }], onDone }). Tap to hurry it along, or to set off more fireworks. */
(function (DG) {
  const TAU = Math.PI * 2, CHARGE = 2.5;
  const rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const RAINBOW = ['#ff5d6c', '#ff9d3c', '#ffd93b', '#5fd86a', '#3fc4ff', '#7d7bff', '#e26bff'];
  // each stage has its own sky: [top, middle, bottom], and the words under its name
  const LOOK = {
    1: { sky: ['#1fb6d9', '#5fe0b0', '#d8f77a'], line: 'Bigger, bouncier and ready to explore!' },
    2: { sky: ['#ff5f9e', '#ff9a5a', '#ffe06a'], line: 'Look at those moves! What a star!' },
    3: { sky: ['#5a4bea', '#a45cf0', '#ff8fd0'], line: 'So strong! So grown up!' },
    4: { sky: ['#ff4f7b', '#ffae2e', '#fff07a'], line: 'The biggest, most lovable dumpling of all!' },
  };
  const sfx = (n) => { try { DG.audio.play(n); } catch (e) { /* no sound */ } };

  /** Confetti, fireworks, rays and glows for the full-screen shows (growing up, the daily present). size() gives [W, H]. */
  DG.partyKit = function (c, size, shapes) {
    /* ---------- particles: {k, x, y, vx, vy, g, t, L, s, c, r, vr} ---------- */
    let bits = [];
    const add = (b) => { if (bits.length < 420) bits.push(Object.assign({ t: 0, vx: 0, vy: 0, g: 0, r: rand(0, TAU), vr: 0, drag: 0 }, b)); };
    const confetti = (n, x, y, spread, up) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + rand(-spread, spread), v = rand(up * 0.4, up); add({ k: 'conf', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, drag: 1.1, L: rand(2.4, 4), s: rand(6, 11), c: pick(RAINBOW), vr: rand(-9, 9) }); } };
    function firework(x, y, big) {
      const c1 = pick(RAINBOW), c2 = pick(RAINBOW.concat('#ffffff')), n = big ? 40 : 28, v = big ? 260 : 190, shape = pick(shapes || ['star', 'dot', 'heart']);
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = v * (i % 2 ? 1 : 0.6); add({ k: shape, x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, g: 90, drag: 1.6, L: rand(0.9, 1.4), s: shape === 'dot' ? 4 : 8, c: i % 2 ? c1 : c2, vr: rand(-4, 4) }); }
      add({ k: 'ring', x, y, L: 0.6, s: big ? 130 : 90, c: c1 });
    }
    function star(x, y, r, rot) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
    function heart(x, y, r, rot) { c.save(); c.translate(x, y); c.rotate(Math.sin(rot) * 0.5); c.beginPath(); c.moveTo(0, r * 0.9); c.bezierCurveTo(-r * 1.5, -r * 0.2, -r * 0.7, -r * 1.2, 0, -r * 0.4); c.bezierCurveTo(r * 0.7, -r * 1.2, r * 1.5, -r * 0.2, 0, r * 0.9); c.fill(); c.restore(); }
    function drawBits(dt) {
      for (const b of bits) {
        b.t += dt; if (b.t < 0 || b.t >= b.L) continue; // (not started yet, or finished)
        const d = Math.exp(-b.drag * dt); b.vx *= d; b.vy = b.vy * d + b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
        const k = b.t / b.L; c.globalAlpha = clamp((1 - k) * 2.2, 0, 1); c.fillStyle = c.strokeStyle = b.c;
        if (b.k === 'conf') { c.save(); c.translate(b.x + Math.sin(b.t * 5 + b.s) * 8, b.y); c.rotate(b.r); c.scale(1, Math.cos(b.t * 7 + b.s)); c.fillRect(-b.s / 2, -b.s * 0.3, b.s, b.s * 0.6); c.restore(); }
        else if (b.k === 'star') star(b.x, b.y, b.s * (1 - k * 0.4), b.r);
        else if (b.k === 'heart') heart(b.x, b.y, b.s * (1 - k * 0.3), b.r);
        else if (b.k === 'ring') { c.lineWidth = 9 * (1 - k) + 1; c.beginPath(); c.arc(b.x, b.y, b.s * (1 - Math.pow(1 - k, 3)), 0, TAU); c.stroke(); }
        else { c.beginPath(); c.arc(b.x, b.y, b.s * (1 - k * 0.5), 0, TAU); c.fill(); }
      }
      c.globalAlpha = 1; bits = bits.filter((b) => b.t < b.L);
    }
    function glow(x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
    function sky(cols, a) { const g = c.createLinearGradient(0, 0, 0, size()[1]); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, ...size()); c.globalAlpha = 1; }
    function rays(x, y, rot, a, reach) {
      const n = 14; c.globalAlpha = a;
      for (let i = 0; i < n; i++) { const b = rot + (i / n) * TAU; c.fillStyle = RAINBOW[i % RAINBOW.length]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(b) * reach, y + Math.sin(b) * reach); c.lineTo(x + Math.cos(b + TAU / n / 2) * reach, y + Math.sin(b + TAU / n / 2) * reach); c.fill(); }
      c.globalAlpha = 1;
    }
    return { add, confetti, firework, drawBits, glow, sky, rays, star, heart };
  };

  DG.growUp = function (o) {
    const p = o.pet, to = o.to, from = o.from, st = DG.STAGES[to], L = LOOK[to] || LOOK[1], esc = DG.ui.esc, next = DG.STAGES[to + 1];
    const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const word = (w, d0) => `<span class="gu-w">${[...w].map((ch, i) => `<span style="animation-delay:${(d0 + i * 0.05).toFixed(2)}s;--c:${RAINBOW[i % RAINBOW.length]}">${esc(ch)}</span>`).join('')}</span>`;
    const ov = document.createElement('div');
    ov.className = 'gu'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', `${p.name} grew into a ${st.name} dumpling!`);
    ov.innerHTML = `<canvas class="gu-cv" aria-hidden="true"></canvas>
      <p class="gu-wait">Something's happening to <b>${esc(p.name)}</b>…</p>
      <div class="gu-in">
        <h2 class="gu-title"><span class="gu-name">${esc(p.name)} is now</span><span class="gu-big">${word(st.name.toUpperCase() + '!', 0.15)}</span></h2>
        <div class="gu-spot"></div>
        <p class="gu-line">${L.line}</p>
        <div class="gu-ladder">${DG.STAGES.map((s, i) => `<div class="${i < to ? 'was' : i === to ? 'now' : 'soon'}"><canvas width="112" height="112"></canvas><b>${s.name}</b></div>`).join('')}</div>
        <div class="gu-new"><h3>You unlocked</h3><ul class="${o.unlocks.length > 5 ? 'many' : ''}">${o.unlocks.map((u, i) => `<li style="animation-delay:${(0.9 + i * 0.16).toFixed(2)}s;--c:${RAINBOW[(i * 2 + 4) % RAINBOW.length]}"><i>${u.icon}</i><span>${u.text}</span></li>`).join('')}</ul></div>
        <button class="btn primary gu-ok" style="animation-delay:${(1.1 + o.unlocks.length * 0.16).toFixed(2)}s">🎉 Hooray!</button>
      </div>`;
    document.getElementById('modal-root').appendChild(ov);
    const $ = (q) => ov.querySelector(q), cv = $('.gu-cv'), c = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, spot = null;
    const size = () => {
      dpr = Math.min(2, window.dgDpr ? window.dgDpr() : window.devicePixelRatio || 1); W = ov.clientWidth; H = ov.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const r = $('.gu-spot').getBoundingClientRect(); spot = { x: r.left + r.width / 2, y: r.bottom - 8, h: r.height, w: r.width };
    };
    size(); window.addEventListener('resize', size);

    // the ladder: what it looked like, what it is now, and a shadow of what's still to come
    ov.querySelectorAll('.gu-ladder canvas').forEach((k, i) => {
      const g = k.getContext('2d'); g.scale(2, 2);
      const S = 22 + i * 4.5;
      DG.draw.dumpling(g, { type: p.type, look: p.look, x: 28, y: 46, size: S, t: 1, stage: i, mood: i === to ? 'joy' : 'happy', accessory: i <= to ? p.accessory : null, shadow: false, blink: false });
      if (i > to) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(70,45,90,0.62)'; g.fillRect(0, 0, 56, 56); }
    });

    const { add, confetti, firework, drawBits, glow, sky, rays } = DG.partyKit(c, () => [W, H]);

    /* ---------- the dumpling ---------- */
    const off = document.createElement('canvas'), oc = off.getContext('2d');
    function dumpling(x, y, S, opt, white) { // white: 0 its own colors .. 1 a shape made of light
      const o2 = Object.assign({ type: p.type, look: p.look, accessory: p.accessory, trait: DG.traitShown ? DG.traitShown(p) : null, size: S, shadow: false, mood: 'happy' }, opt);
      if (!white) { DG.draw.dumpling(c, Object.assign(o2, { x, y })); return; }
      const q = Math.ceil(S * 2.6), px = Math.ceil(q * dpr); if (off.width !== px) { off.width = off.height = px; }
      oc.setTransform(dpr, 0, 0, dpr, 0, 0); oc.globalCompositeOperation = 'source-over'; oc.globalAlpha = 1; oc.clearRect(0, 0, q, q);
      DG.draw.dumpling(oc, Object.assign(o2, { x: q / 2, y: q * 0.8 }));
      oc.setTransform(dpr, 0, 0, dpr, 0, 0); oc.globalCompositeOperation = 'source-atop'; oc.globalAlpha = white; oc.fillStyle = '#fffdf0'; oc.fillRect(0, 0, q, q);
      c.drawImage(off, 0, 0, px, px, x - q / 2, y - q * 0.8, q, q);
    }

    /* ---------- the show ---------- */
    let t = 0, last = performance.now(), raf = 0, burst = -1, beads = 0, boom = 0, over = false;
    const R = () => Math.hypot(W, H);
    function goBurst() {
      if (burst >= 0) return; burst = t; sfx('growup'); ov.classList.add('on');
      const y = spot.y - spot.h * 0.4;
      if (!calm) { confetti(90, spot.x, y, 1.5, 760); confetti(35, 0, H * 0.75, 0.5, 900); confetti(35, W, H * 0.75, 0.5, 900); firework(spot.x, y, true); for (let i = 0; i < 3; i++) add({ k: 'ring', x: spot.x, y, t: -i * 0.14, L: 1, s: R() * 0.55, c: RAINBOW[i * 2] }); }
      boom = 0.9;
    }
    function frame(now) {
      if (over) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const full = Math.min(spot.h * 0.78, spot.w * 0.5, 120 + to * 34), small = full * 0.6; // how big it ends up, and where it starts
      if (burst < 0) { // glowing and wobbling in the dark, faster and faster
        const k = clamp(t / CHARGE, 0, 1), x = spot.x, y = H * 0.56, mid = y - small * 0.45;
        sky(['#1b1650', '#4a2a8c', '#a0469c'], 1); rays(x, mid, t * 0.5, 0.06 + k * 0.16, R());
        glow(x, mid, small * (1.2 + k * 1.6), '#fff3b0', 0.35 + k * 0.6);
        if (!calm && (beads -= dt) <= 0) { beads = 0.05 - k * 0.025; const a = rand(0, TAU), d = rand(0.35, 0.6) * Math.max(W, H * 0.7), L2 = rand(0.5, 0.8); add({ k: pick(['star', 'dot']), x: x + Math.cos(a) * d, y: mid + Math.sin(a) * d, vx: (-Math.cos(a) * d) / L2, vy: (-Math.sin(a) * d) / L2, L: L2, s: rand(4, 8), c: pick(RAINBOW), vr: 4 }); }
        drawBits(dt);
        const sh = calm ? 0 : Math.sin(t * (14 + k * 26)) * (1 + k * 6), swell = 1 + k * 0.14 + (calm ? 0 : Math.sin(t * 6) * 0.04 * k);
        dumpling(x + sh, y, small * swell, { stage: from, t, mood: k < 0.35 ? 'happy' : 'joy', squash: calm ? 0 : Math.sin(t * 12) * 0.05 * k }, Math.pow(k, 1.6) * 0.96 || 0);
        if (k >= 1 || calm) goBurst();
        return;
      }
      const b = t - burst, x = spot.x, y = spot.y, e = clamp(b / 0.75, 0, 1), grow = 1 + Math.sin(e * Math.PI * 2.2) * 0.22 * (1 - e), S = (small + (full - small) * (1 - Math.pow(1 - e, 3))) * grow, mid = y - full * 0.45;
      sky(L.sky, 1); rays(x, mid, calm ? 0.2 : t * 0.22, 0.78, R()); glow(x, mid, full * 2.1, '#fffbe0', 1);
      const hop = b > 0.9 && !calm ? Math.abs(Math.sin((b - 0.9) * 4.4)) * full * 0.16 : 0;
      c.fillStyle = 'rgba(90,40,60,0.25)'; c.beginPath(); c.ellipse(x, y + 1, full * 0.48 * (1 - hop / full), full * 0.09, 0, 0, TAU); c.fill();
      dumpling(x, y - hop, S, { stage: to, t, mood: 'joy', blink: false, squash: b > 0.9 && hop < full * 0.02 ? 0.07 : 0, rot: calm ? 0 : Math.sin(b * 2.2) * 0.06 }, clamp(1 - b / 0.45, 0, 1));
      if (!calm) {
        if ((boom -= dt) <= 0) { boom = b < 6 ? rand(0.45, 0.8) : rand(1.1, 1.9); firework(rand(W * 0.1, W * 0.9), rand(H * 0.06, H * 0.42), false); if (b < 6) sfx('pop'); }
        if (Math.random() < dt * 14) add({ k: 'conf', x: rand(0, W), y: -12, vx: rand(-20, 20), vy: rand(70, 130), L: 6, s: rand(6, 10), c: pick(RAINBOW), vr: rand(-6, 6) });
      }
      drawBits(dt);
      if (b < 0.5) { c.globalAlpha = (1 - b / 0.5) * 0.85; c.fillStyle = '#fffdf0'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } // one soft flash
    }
    sfx('growcharge'); raf = requestAnimationFrame(frame);

    const opened = performance.now();
    ov.addEventListener('pointerdown', (ev) => { if (ev.target.closest('.gu-ok')) return; if (burst < 0) { if (performance.now() - opened > 500) goBurst(); } else if (!calm) { firework(ev.clientX, ev.clientY, false); sfx('pop'); } });
    const done = () => { if (over) return; over = true; cancelAnimationFrame(raf); window.removeEventListener('resize', size); sfx('click'); ov.classList.add('out'); setTimeout(() => { ov.remove(); if (o.onDone) o.onDone(); }, 300); };
    $('.gu-ok').onclick = done;
    return { burst: goBurst, done };
  };
})(window.DG);
