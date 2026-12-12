/* My Pet Dumpling: eating a Celebration Cake. Like opening the daily present: a full-screen moment where every tap
   takes a bite. Crumbs fly, the dumpling munches, and the last bite sets off the party (which then carries on in
   the room, see startParty in home.js).
   DG.Cake.open(done, friends): done() runs once the cake is eaten and the window has closed. friends: your other
   dumplings at home, who line up beside yours and take turns biting (they share it). */
(function (DG) {
  const TAU = Math.PI * 2, BITES = 4;
  const rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sfx = (n) => { try { DG.audio.play(n); } catch (e) { /* no sound */ } };
  const RAINBOW = ['#ff5d6c', '#ff9d3c', '#ffd93b', '#5fd86a', '#3fc4ff', '#7d7bff', '#e26bff'];
  const CRUMBS = ['#fff6e6', '#ffe9c4', '#f7d28f', '#ff8fb1', '#e8323f', '#fff', '#c9e88a'];
  // the cake is eaten from the right: after each bite, how much is left (0..1 across); the 4th bite finishes it
  const LEFT = [0.8, 0.61, 0.43];
  const CANDLES = [0.3, 0.5, 0.7]; // the candles' centres across the picture
  const HINTS = ['👆 Tap to take a bite!', 'Nom! Another bite!', 'Yum! Keep going!', 'Last bite!'];

  let up = false;
  function open(done, friends) {
    if (up) return; up = true;
    const p = DG.pet(), crew = [p].concat((friends || []).slice(0, 3)), calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const word = (w, d0) => `<span class="gu-w">${[...w].map((ch, i) => `<span style="animation-delay:${(d0 + i * 0.05).toFixed(2)}s;--c:${RAINBOW[i % RAINBOW.length]}">${ch}</span>`).join('')}</span>`;
    const ov = document.createElement('div');
    ov.className = 'gu pr ck'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Celebration Cake');
    ov.innerHTML = `<canvas class="gu-cv" aria-hidden="true"></canvas>
      <div class="pr-top"><span class="gu-name">${DG.ui.esc(p.name)}'s Celebration Cake</span><h2 class="gu-big">${word('CAKE', 0.1)} ${word('TIME!', 0.3)}</h2></div>
      <button class="pr-tap" aria-label="Take a bite"></button>
      <p class="pr-hint">${HINTS[0]}</p>`;
    document.getElementById('modal-root').appendChild(ov);
    const $ = (q) => ov.querySelector(q), cv = $('.gu-cv'), c = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    const size = () => { dpr = Math.min(2, window.dgDpr ? window.dgDpr() : window.devicePixelRatio || 1); W = ov.clientWidth; H = ov.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); };
    size(); window.addEventListener('resize', size);
    const { add, confetti, firework, drawBits, glow, sky, rays } = DG.partyKit(c, () => [W, H], ['star', 'heart']);

    // the cake lives on its own canvas, so bites can be cut out of it
    const img = new Image(), bc = document.createElement('canvas'), bx = bc.getContext('2d');
    img.src = (window.DG_ASSETS && window.DG_ASSETS['img/cake_big2.webp']) || 'img/cake_big2.webp?v=1';
    img.onload = () => { bc.width = img.naturalWidth; bc.height = img.naturalHeight; bx.drawImage(img, 0, 0); };
    // a bite from the side: everything right of a big rounded mouth-shaped curve goes (candles too), the curve has
    // little tooth scallops, and the cut shows the inside of the cake (cream on top, sponge below)
    function edgeX(e, y, w, h) { const v = y / h, dip = Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.62) / 0.5, 2))); return e * w - dip * 0.15 * w + Math.pow(Math.abs(Math.sin(v * Math.PI * 5)), 0.6) * 0.035 * w; }
    function eatTo(e) {
      if (!bc.width) return; const w = bc.width, h = bc.height, step = h / 120;
      bx.clearRect(0, 0, w, h); bx.drawImage(img, 0, 0);
      const curve = (dx) => { for (let y = 0; y <= h + 0.1; y += step) bx.lineTo(edgeX(e, y, w, h) - dx, y); };
      bx.save(); bx.globalCompositeOperation = 'destination-out'; bx.beginPath(); bx.moveTo(w, 0); curve(0); bx.lineTo(w, h); bx.closePath(); bx.fill();
      CANDLES.forEach((cx) => { if (cx + 0.06 > e - 0.08) bx.fillRect((cx - 0.068) * w, 0, 0.136 * w, 0.35 * h); }); // a candle the bite reaches is eaten whole, never sliced
      bx.restore();
      // the cut face, painted only where cake is left
      const band = 0.035 * w, g = bx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#fff8ea'); g.addColorStop(0.6, '#fff0d4'); g.addColorStop(0.64, '#f7d68c'); g.addColorStop(0.78, '#f2c870'); g.addColorStop(0.8, '#ff7a96'); g.addColorStop(0.82, '#f2c870'); g.addColorStop(1, '#e9b85e');
      bx.save(); bx.globalCompositeOperation = 'source-atop'; bx.fillStyle = g;
      bx.beginPath(); bx.moveTo(w, 0); curve(band); bx.lineTo(w, h); bx.closePath(); bx.fill();
      bx.strokeStyle = 'rgba(160,100,40,0.55)'; bx.lineWidth = w * 0.006; bx.beginPath(); curve(0); bx.stroke();
      for (let i = 0; i < 26; i++) { const y = h * (0.62 + Math.random() * 0.35); bx.fillStyle = 'rgba(200,140,60,0.35)'; bx.beginPath(); bx.arc(edgeX(e, y, w, h) - Math.random() * band, y, w * 0.004, 0, TAU); bx.fill(); } // sponge holes
      bx.restore();
    }
    function eatRest() { if (!bc.width) return; bx.save(); bx.globalCompositeOperation = 'destination-out'; bx.fillRect(0, 0, bc.width, bc.height); bx.restore(); }

    let t = 0, last = performance.now(), raf = 0, bites = 0, hit = -9, finished = -1, over = false, spark = 0;
    const hits = crew.map(() => -9); // when each dumpling last took a bite (they take turns)
    const cakeBox = () => { const s = Math.min(W * 0.78, H * 0.4, 440); return { x: W / 2 + Math.min(W, 520) * 0.1, y: H * 0.66, s }; };
    const petAt = (i) => { const n = crew.length, DS = Math.min(W * 0.3, H * 0.18, 170, (W * 0.92) / n);
      if (n === 1) return { x: W / 2 - Math.min(W, 560) * 0.3, y: H * 0.86, DS };
      const span = Math.min(W * 0.84, DS * n * 1.05); return { x: W / 2 - span / 2 + span * (i + 0.5) / n, y: H * 0.865, DS }; };
    function tap() {
      if (finished >= 0 || !bc.width) return;
      bites++; hit = t; hits[(bites - 1) % crew.length] = t; sfx('munch'); setTimeout(() => sfx(bites % 2 ? 'squeak' : 'babysqueak'), 120);
      const B = cakeBox(), h = B.s * bc.height / bc.width;
      let u = 0.5, v = 0.5;
      if (bites < BITES) { u = LEFT[bites - 1]; v = 0.55; eatTo(u); $('.pr-hint').textContent = HINTS[bites]; }
      else eatRest();
      const x = B.x + (u - 0.5) * B.s, y = B.y - h + v * h;
      if (!calm) {
        for (let i = 0; i < 22; i++) { const a = rand(-Math.PI * 0.95, -Math.PI * 0.05), sp = rand(140, 380); add({ k: 'dot', x: x + rand(-14, 14), y: y + rand(-10, 10), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 900, drag: 0.4, L: rand(0.7, 1.2), s: rand(3, 7), c: pick(CRUMBS) }); }
        add({ k: 'ring', x, y, L: 0.4, s: B.s * 0.35, c: '#ffffff' });
        for (let i = 0; i < 3; i++) add({ k: 'heart', x: x + rand(-30, 30), y: y - 10, vx: rand(-40, 40), vy: rand(-160, -90), L: 1, s: 9, c: pick(['#ff5d8f', '#ff8fb1']) });
      }
      if (bites >= BITES) finish();
    }
    function finish() {
      finished = t; sfx('fanfare'); $('.pr-hint').textContent = '🎉 All gone! PARTY TIME!';
      ov.classList.add('done');
      if (!calm) { const B = cakeBox(); confetti(140, W / 2, H * 0.55, 1.0, 1000); firework(W * 0.3, H * 0.3, true); firework(W * 0.7, H * 0.25, true); for (let i = 0; i < 3; i++) add({ k: 'ring', x: B.x, y: B.y - B.s * 0.3, t: -i * 0.13, L: 0.9, s: Math.hypot(W, H) * 0.5, c: RAINBOW[i * 2] }); }
      setTimeout(close, 1700);
    }
    function close() {
      if (over) return; over = true; up = false; cancelAnimationFrame(raf); window.removeEventListener('resize', size);
      ov.classList.add('out'); setTimeout(() => { ov.remove(); if (done) done(); }, 300);
    }
    function frame(now) {
      if (over) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const since = t - hit, end = finished < 0 ? 0 : t - finished, B = cakeBox();
      sky(['#ff6fa8', '#ffa34d', '#ffe27a'], 1);
      rays(B.x, B.y - B.s * 0.3, calm ? 0.2 : t * (0.15 + bites * 0.05), 0.18 + bites * 0.04 + (end ? 0.3 : 0), Math.hypot(W, H));
      glow(B.x, B.y - B.s * 0.3, Math.min(W, H) * 0.55, '#fffbe0', 0.85);
      // the cake: it drops in, jiggles with each bite
      const inn = clamp(t / 0.55, 0, 1), drop = calm ? 0 : (1 - inn) * (1 - inn) * -H * 0.8;
      const jig = since < 0.35 && !calm ? Math.sin(since * 40) * (1 - since / 0.35) * 0.05 : 0, sq = since < 0.18 ? Math.sin((since / 0.18) * Math.PI) * 0.08 : 0;
      c.fillStyle = 'rgba(90,30,40,0.22)'; c.beginPath(); c.ellipse(B.x, B.y, B.s * 0.5, B.s * 0.07, 0, 0, TAU); c.fill();
      if (bc.width) { const h = B.s * bc.height / bc.width; c.save(); c.translate(B.x, B.y + drop); c.rotate(jig); c.scale(1 + sq, 1 - sq); c.drawImage(bc, -B.s / 2, -h, B.s, h); c.restore(); }
      // the dumplings: whoever's turn it is leans toward the cake and chomps; they all dance once it's gone
      const mainScale = DG.STAGES[DG.stageIndex()].scale;
      crew.forEach((d, i) => {
        const A = petAt(i), si = i ? DG.stageForAge(d.growMs || 0) : DG.stageIndex(), DS = A.DS * (i ? clamp(DG.STAGES[si].scale / mainScale, 0.65, 1.15) : 1);
        const ago = t - hits[i], chomp = ago < 0.3 ? Math.sin((ago / 0.3) * Math.PI) : 0, lean = Math.sign(B.x - A.x) * chomp * 18, ph = i * 1.3;
        const hop = calm ? 0 : end ? Math.abs(Math.sin(t * 6 + ph)) * DS * 0.3 : Math.abs(Math.sin(t * 3.4 + ph)) * DS * 0.04 + chomp * DS * 0.12;
        c.fillStyle = 'rgba(90,30,40,0.2)'; c.beginPath(); c.ellipse(A.x + lean, A.y + 1, DS * 0.42, DS * 0.075, 0, 0, TAU); c.fill();
        DG.draw.dumpling(c, { type: d.type, look: d.look, accessory: end ? 'party' : d.accessory, trait: DG.traitShown(d), stage: si, x: A.x + lean, y: A.y - hop, size: DS, t: t + ph,
          mood: chomp > 0.05 ? 'munch' : end || bites ? 'joy' : 'happy', shadow: false, flip: B.x < A.x, rot: end && !calm ? Math.sin(t * 8 + ph) * 0.16 : Math.sign(B.x - A.x) * chomp * 0.12, squash: chomp * 0.08 });
      });
      if (!calm) {
        if (finished < 0) { if ((spark -= dt) <= 0) { spark = 0.18; add({ k: 'star', x: B.x + rand(-0.6, 0.6) * B.s, y: B.y - rand(0.2, 1.0) * B.s * 0.7, vy: -22, L: rand(0.6, 1), s: rand(4, 8), c: pick(['#ffffff', '#fff3a0', ...RAINBOW]), vr: 2 }); } }
        else {
          if (Math.random() < dt * 4) { firework(rand(W * 0.1, W * 0.9), rand(H * 0.1, H * 0.45), false); sfx('pop'); }
          if (Math.random() < dt * 30) add({ k: 'conf', x: rand(0, W), y: -12, vx: rand(-20, 20), vy: rand(90, 160), L: 6, s: rand(6, 10), c: pick(RAINBOW), vr: rand(-6, 6) });
        }
      }
      drawBits(dt);
      if (end && end < 0.35) { c.globalAlpha = (1 - end / 0.35) * 0.7; c.fillStyle = '#fffdf0'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    }
    raf = requestAnimationFrame(frame); sfx('giftin');
    $('.pr-tap').onclick = () => { if (t > 0.6) tap(); };
  }
  DG.Cake = { open, _isOpen: () => up };
})(window.DG);
