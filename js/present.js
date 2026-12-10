/* My Pet Dumpling: the daily present. One a day, waiting when you open the game (it appears at home, after any
   welcome-back or growing-up window). Tap it three times and it bursts open. Every 7th present you open is a BIG one
   with three prizes. Missing days never loses anything: the count just carries on.
   Saved in DG.state.gift: { date: the day of the last present, n: how many you've opened }.
   DG.Present.ready() / open() / test hooks: _pick(big). */
(function (DG) {
  const TAU = Math.PI * 2, BIG_EVERY = 7, TAPS = 3;
  const rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const int = (a, b) => Math.floor(rand(a, b + 1)), lerp = (a, b, k) => a + (b - a) * k;
  const sfx = (n) => { try { DG.audio.play(n); } catch (e) { /* no sound */ } };
  const RAINBOW = ['#ff5d6c', '#ff9d3c', '#ffd93b', '#5fd86a', '#3fc4ff', '#7d7bff', '#e26bff'];
  // a different wrapping each day: box, its darker side, pattern color and shape, ribbon, ribbon edge, then the sky behind
  const WRAPS = [
    { box: '#2f9df0', dark: '#1673c4', dot: '#8fd0ff', pat: 'star', rib: '#ffcf2e', edge: '#e09a10', sky: ['#1d2f8f', '#2f6fe0', '#58d0f0'] },
    { box: '#ff8a2b', dark: '#d96410', dot: '#ffc07a', pat: 'stripe', rib: '#1fb5c9', edge: '#0f8496', sky: ['#0b6f8f', '#19b3b0', '#b8f08a'] },
    { box: '#34b862', dark: '#1d8d45', dot: '#8be5a4', pat: 'dot', rib: '#ffcf2e', edge: '#e09a10', sky: ['#f0762a', '#ffab3d', '#ffe68a'] },
    { box: '#ee4b3e', dark: '#c02c25', dot: '#ff9a86', pat: 'zig', rib: '#fff3d0', edge: '#e0b870', sky: ['#1b4fb8', '#3a9bee', '#a8ecff'] },
    { box: '#ffc629', dark: '#e09a0c', dot: '#fff0a8', pat: 'star', rib: '#2f7de0', edge: '#1b56ab', sky: ['#0f8a6a', '#3fc46f', '#d6f57a'] },
    { box: '#18b3ac', dark: '#0d8580', dot: '#7fe6da', pat: 'stripe', rib: '#ff6a3a', edge: '#cf4316', sky: ['#3b34a8', '#4f7bf0', '#8fe0ff'] },
  ];
  const OUT = '#6b3a2e'; // the outline color

  /* ================= What's inside ================= */
  // FOOD: [id, how likely, fewest, most]
  const FOOD = [['veg', 5, 2, 3], ['broth', 5, 2, 2], ['peach', 5, 2, 3], ['butter', 1.5, 1, 1], ['cake', 1.5, 1, 1]];
  const CHANCE = { food: 42, coins: 24, accessories: 12, decor: 12, toys: 10 };
  const table = { accessories: () => DG.ACCESSORIES, decor: () => DG.DECOR, toys: () => DG.TOYS };
  function weighted(list, w) { let r = Math.random() * list.reduce((n, x) => n + w(x), 0); for (const x of list) { r -= w(x); if (r <= 0) return x; } return list[list.length - 1]; }
  /** Things sold in the shop that you don't have yet (never the ones you win, like the Champion Trophy). */
  const missing = (cat) => Object.entries(table[cat]()).filter(([id, x]) => x.price > 0 && !x.award && !DG.state.inventory[cat].includes(id)).map(([id]) => id);
  const keepsake = (cats) => { const cat = cats.filter((k) => missing(k).length); if (!cat.length) return null; const k = weighted(cat, (q) => CHANCE[q]); return { cat: k, id: weighted(missing(k), (id) => 1 / table[k]()[id].price) }; }; // dearer things are rarer
  const food = () => { const f = weighted(FOOD, (x) => x[1]); return { cat: 'food', id: f[0], n: int(f[2], f[3]) }; };
  const coins = (big) => ({ cat: 'coins', n: big ? int(15, 25) : int(5, 15) });
  function pickPrizes(big) {
    if (big) return [keepsake(['accessories', 'decor', 'toys']) || coins(true), food(), coins(true)];
    const k = weighted(Object.keys(CHANCE), (q) => CHANCE[q]);
    return [k === 'food' ? food() : k === 'coins' ? coins() : keepsake([k]) || keepsake(['accessories', 'decor', 'toys']) || food()];
  }
  function give(x) {
    const st = DG.state, inv = st.inventory;
    if (x.cat === 'coins') DG.addCoins(x.n);
    else if (x.cat === 'food') inv.food[x.id] = (inv.food[x.id] || 0) + x.n;
    else if (!inv[x.cat].includes(x.id)) { inv[x.cat].push(x.id); if (x.cat === 'decor' && !st.equipped.decor.includes(x.id)) st.equipped.decor.push(x.id); }
  }

  const A = (path, v) => (window.DG_ASSETS && window.DG_ASSETS[path]) || `${path}?v=${v || 1}`;
  function about(x) {
    if (x.cat === 'coins') return { tag: 'Coins', name: `${x.n} Dumpling Coins`, note: 'Spend them in the shop!', art: `<img src="${A('img/sh_coin.webp')}" alt="">` };
    if (x.cat === 'food') { const f = DG.FOODS[x.id]; return { tag: 'Yummy food', name: f.name + (x.n > 1 ? ` × ${x.n}` : ''), note: "It's in your kitchen, ready to eat!", art: x.id === 'broth' ? `<span class="pr-emoji">${f.icon}</span>` : `<img src="${A(`img/fd_${x.id}.webp`, 2)}" alt="">` }; }
    const d = table[x.cat]()[x.id];
    if (x.cat === 'accessories') return { tag: 'New accessory', name: d.name, note: 'Find it in the Closet any time.', art: `<img src="${A(`img/col/a-${x.id}.webp`)}" alt="">` };
    if (x.cat === 'decor') return { tag: 'New decoration', name: d.name, note: "It's already up in your room!", art: `<img src="${A(`img/r2_${x.id}.webp`)}" alt="">` };
    return { tag: 'New toy', name: d.name, note: "It's in the Toy Basket. Let's play!", art: `<canvas class="pr-toy" data-toy="${x.id}" width="240" height="240"></canvas>` };
  }

  /* ================= When ================= */
  const gift = () => { const g = DG.state.gift = DG.state.gift || {}; g.n = g.n || 0; return g; };
  function ready() {
    const p = DG.pet(); if (!p) return false;
    const g = gift(), today = DG.today();
    if (g.date === today) return false;
    if (!g.date && !DG.state.household.length) { // your very first day is exciting enough: the first present comes the next day
      const d = new Date(p.adoptedAt), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
      if (day === today) { g.date = today; return false; }
    }
    return true;
  }

  /* ================= The box ================= */
  /** Draws the present with its bottom middle at (0, 0), s wide. o: { w: the wrapping, t, lid: 0 shut .. 1 flown off, crack: light showing 0..1, face } */
  function drawBox(c, s, o) {
    const w = o.w, h = s * 0.72, lidH = s * 0.25, lw = Math.max(2, s * 0.022), rr = DG.roundRect;
    c.lineJoin = c.lineCap = 'round';
    /** The printed pattern, over a band from y0 to y1. */
    const print = (y0, y1) => {
      c.fillStyle = c.strokeStyle = w.dot;
      if (w.pat === 'stripe') { c.lineWidth = s * 0.055; for (let x = -s; x < s * 0.6; x += s * 0.16) { c.beginPath(); c.moveTo(x, y1); c.lineTo(x + (y1 - y0), y0); c.stroke(); } return; }
      if (w.pat === 'zig') { c.lineWidth = s * 0.03; c.lineJoin = 'miter'; for (let y = y0 + s * 0.06; y < y1 + s * 0.08; y += s * 0.13) { c.beginPath(); for (let i = -7; i <= 7; i++) c.lineTo(i * s * 0.08, y + (i % 2 ? -s * 0.028 : s * 0.028)); c.stroke(); } c.lineJoin = 'round'; return; }
      for (let j = 0, y = y0 + s * 0.06; y < y1 + s * 0.02; y += s * 0.14, j++) for (let x = -s * 0.42 + (j % 2 ? s * 0.09 : 0); x < s * 0.5; x += s * 0.18) {
        c.beginPath(); if (w.pat === 'dot') c.arc(x, y, s * 0.028, 0, TAU); else for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = s * (i % 2 ? 0.018 : 0.042); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
    };
    // the box
    c.save(); rr(c, -s * 0.45, -h, s * 0.9, h, s * 0.06); c.fillStyle = w.box; c.fill(); c.clip();
    print(-h + s * 0.08, 0);
    c.fillStyle = w.rib; c.fillRect(-s * 0.085, -h, s * 0.17, h);
    c.fillStyle = w.edge; c.globalAlpha = 0.55; c.fillRect(s * 0.06, -h, s * 0.025, h); c.globalAlpha = 1;
    c.fillStyle = w.dark; c.globalAlpha = 0.5; c.fillRect(s * 0.36, -h, s * 0.1, h); c.globalAlpha = 0.45; c.fillRect(-s * 0.5, -h, s, s * 0.09 * (1 - o.lid)); c.globalAlpha = 1;
    if (o.lid > 0) { const g = c.createLinearGradient(0, -h, 0, -h + s * 0.3); g.addColorStop(0, 'rgba(255,250,210,0.95)'); g.addColorStop(1, 'rgba(255,250,210,0)'); c.fillStyle = g; c.fillRect(-s * 0.5, -h, s, s * 0.3); }
    c.restore();
    c.strokeStyle = OUT; c.lineWidth = lw; rr(c, -s * 0.45, -h, s * 0.9, h, s * 0.06); c.stroke();
    // a happy little face
    const fy = -h * 0.44, joy = o.face === 'joy';
    c.fillStyle = '#fff'; rr(c, -s * 0.23, fy - s * 0.115, s * 0.46, s * 0.23, s * 0.115); c.fill(); c.lineWidth = lw * 0.7; c.stroke();
    c.fillStyle = OUT; c.lineWidth = lw * 1.1;
    for (const q of [-1, 1]) { c.beginPath(); if (joy) { c.arc(q * s * 0.115, fy + s * 0.015, s * 0.034, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } else { c.arc(q * s * 0.115, fy - s * 0.01, s * 0.026, 0, TAU); c.fill(); } }
    c.beginPath(); if (joy) { c.arc(0, fy + s * 0.012, s * 0.05, 0, Math.PI); c.closePath(); c.fillStyle = '#e2566a'; c.fill(); } else c.arc(0, fy + s * 0.008, s * 0.034, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    // the lid and bow, which shake loose and then fly away
    if (o.lid < 1) {
      const k = o.lid; c.save(); c.globalAlpha = 1 - Math.max(0, k - 0.6) / 0.4;
      c.translate(k * s * 1.1, -h + lidH * 0.35 - (o.lift || 0) * s - Math.sin(Math.min(1, k * 1.2) * Math.PI * 0.6) * s * 1.6); c.rotate(k * 3.4 + (o.tilt || 0));
      if (o.crack) { c.globalAlpha = o.crack; c.fillStyle = '#fffbd0'; rr(c, -s * 0.46, 0, s * 0.92, s * 0.06 + (o.lift || 0) * s, s * 0.03); c.fill(); c.globalAlpha = 1; }
      c.save(); rr(c, -s * 0.5, -lidH, s, lidH, s * 0.05); c.fillStyle = w.box; c.fill(); c.clip();
      print(-lidH, 0);
      c.fillStyle = w.rib; c.fillRect(-s * 0.085, -lidH, s * 0.17, lidH); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-s * 0.5, -lidH, s, s * 0.045); c.fillStyle = w.dark; c.globalAlpha = 0.5; c.fillRect(s * 0.4, -lidH, s * 0.1, lidH); c.restore();
      c.strokeStyle = OUT; c.lineWidth = lw; rr(c, -s * 0.5, -lidH, s, lidH, s * 0.05); c.stroke();
      const by = -lidH, sw = Math.sin(o.t * 5) * 0.05;
      for (const q of [-1, 1]) { // tails, then loops
        c.save(); c.translate(0, by); c.scale(q * 0.8, 0.8); // a small, square-ish bow
        c.beginPath(); c.moveTo(0, -s * 0.03); c.quadraticCurveTo(s * 0.16, -s * 0.02, s * 0.24, s * 0.13); c.lineTo(s * 0.16, s * 0.12); c.lineTo(s * 0.12, s * 0.17); c.quadraticCurveTo(s * 0.08, s * 0.05, 0, s * 0.02); c.closePath(); c.fillStyle = w.edge; c.fill(); c.stroke();
        c.rotate(sw * q);
        c.beginPath(); c.moveTo(0, -s * 0.03); c.bezierCurveTo(s * 0.08, -s * 0.3, s * 0.36, -s * 0.28, s * 0.32, -s * 0.1); c.bezierCurveTo(s * 0.3, s * 0.03, s * 0.1, s * 0.03, 0, -s * 0.03); c.closePath(); c.fillStyle = w.rib; c.fill(); c.stroke();
        c.beginPath(); c.moveTo(s * 0.05, -s * 0.06); c.quadraticCurveTo(s * 0.14, -s * 0.17, s * 0.24, -s * 0.13); c.strokeStyle = w.edge; c.stroke(); c.strokeStyle = OUT;
        c.restore();
      }
      c.beginPath(); c.ellipse(0, by - s * 0.035, s * 0.065, s * 0.055, 0, 0, TAU); c.fillStyle = w.rib; c.fill(); c.stroke();
      c.restore();
    }
  }

  /* ================= The show ================= */
  let up = false;
  function open(force) {
    if (up) return; up = true;
    const p = DG.pet(), g = gift(), esc = DG.ui.esc, nth = g.n + 1, big = nth % BIG_EVERY === 0, W0 = WRAPS[g.n % WRAPS.length];
    const prizes = force || pickPrizes(big), worn = prizes.find((x) => x.cat === 'accessories');
    const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const word = (w, d0) => `<span class="gu-w">${[...w].map((ch, i) => `<span style="animation-delay:${(d0 + i * 0.05).toFixed(2)}s;--c:${RAINBOW[i % RAINBOW.length]}">${ch}</span>`).join('')}</span>`;
    const at = (nth - 1) % BIG_EVERY, left = BIG_EVERY - 1 - at;
    const ov = document.createElement('div');
    ov.className = 'gu pr' + (big ? ' big' : ''); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Your daily present');
    ov.innerHTML = `<canvas class="gu-cv" aria-hidden="true"></canvas>
      <div class="pr-top"><span class="gu-name">${big ? 'Wow! Present number ' + nth : `A treat for you and ${esc(p.name)}`}</span><h2 class="gu-big">${big ? word('BIG', 0.1) + ' ' + word('PRESENT!', 0.25) : word('DAILY', 0.1) + ' ' + word('PRESENT!', 0.35)}</h2></div>
      <button class="pr-tap" aria-label="Open the present"></button>
      <p class="pr-hint">👆 Tap to open it!</p>
      <div class="pr-won" hidden><div class="pr-list n${prizes.length}">${prizes.map((x, i) => { const a = about(x); return `<div class="pr-card c-${x.cat}" style="--d:${(0.15 + i * 0.35).toFixed(2)}s;--c:${RAINBOW[(i * 3 + nth) % RAINBOW.length]}"><div class="pr-art">${a.art}</div><i class="pr-tag">${a.tag}</i><b class="pr-name">${esc(a.name)}</b><small>${a.note}</small></div>`; }).join('')}</div></div>
      <div class="pr-foot" hidden>
        <div class="pr-days"><div class="pr-dots">${Array.from({ length: BIG_EVERY }, (_, i) => `<i class="${i <= at ? 'on' : ''} ${i === at ? 'now' : ''}">${i === BIG_EVERY - 1 ? '🎁' : i <= at ? '★' : ''}</i>`).join('')}</div>
          <p>${big ? 'You opened a BIG present! Come back tomorrow for another surprise.' : left === 1 ? 'The next one is a <b>BIG present!</b>' : `<b>${left}</b> more until a <b>BIG present!</b>`}</p></div>
        <div class="pr-btns">${worn ? `<button class="btn ghost" data-k="wear">Wear it now</button>` : ''}<button class="btn primary" data-k="ok">🎉 Yay!</button></div>
      </div>`;
    document.getElementById('modal-root').appendChild(ov);
    const $ = (q) => ov.querySelector(q), cv = $('.gu-cv'), c = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    const size = () => { dpr = Math.min(2, window.dgDpr ? window.dgDpr() : window.devicePixelRatio || 1); W = ov.clientWidth; H = ov.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); };
    size(); window.addEventListener('resize', size);
    ov.querySelectorAll('.pr-toy').forEach((k) => { // draw the toy, then crop to it so every toy fills its card
      const b = document.createElement('canvas'); b.width = b.height = 480; const t = b.getContext('2d'); t.translate(240, 330); t.scale(2.4, 2.4); DG.draw.toy(t, k.dataset.toy, 0, 0, 1, { t: 0 });
      const d = t.getImageData(0, 0, 480, 480).data; let x0 = 480, y0 = 480, x1 = 0, y1 = 0; for (let y = 0; y < 480; y += 2) for (let x = 0; x < 480; x += 2) if (d[(y * 480 + x) * 4 + 3] > 30) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const w = x1 - x0 + 4, h = y1 - y0 + 4, q = Math.min(220 / w, 220 / h); k.getContext('2d').drawImage(b, x0 - 1, y0 - 1, w, h, 120 - (w * q) / 2, 120 - (h * q) / 2, w * q, h * q);
    });
    const { add, confetti, firework, drawBits, glow, sky, rays } = DG.partyKit(c, () => [W, H], ['star', 'dot']);

    let t = 0, last = performance.now(), raf = 0, taps = 0, hit = -9, burst = -1, boom = 0, over = false, spark = 0;
    const boxAt = (k) => ({ x: lerp(W * 0.5, W / 2 + Math.min(W, 520) * 0.17, k), y: lerp(H * 0.7, Math.min(H * 0.765, H - 178), k), s: Math.min(W * 0.58, H * 0.32, 330) * (big ? 1.12 : 1) * lerp(1, 0.6, k) });
    function tap() {
      if (burst >= 0) return; const b = boxAt(0), y = b.y - b.s * 0.75;
      taps++; hit = t;
      if (taps >= TAPS) { openUp(); return; }
      sfx('giftshake'); $('.pr-hint').textContent = taps === 1 ? 'Ooh, it wiggled! Tap again!' : 'One more tap!';
      if (!calm) { for (let i = 0; i < 14 * taps; i++) { const a = rand(-Math.PI, 0), v = rand(120, 300); add({ k: pick(['star', 'dot']), x: b.x + rand(-0.4, 0.4) * b.s, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 260, drag: 0.8, L: rand(0.6, 1.1), s: rand(5, 9), c: pick(RAINBOW), vr: 4 }); } add({ k: 'ring', x: b.x, y: b.y - b.s * 0.45, L: 0.5, s: b.s * 0.9, c: '#ffffff' }); }
    }
    /** The lid comes off. The prizes are yours from this moment, saved before anything else happens. */
    function openUp() {
      burst = t; g.date = DG.today(); g.n = nth; prizes.forEach(give); DG.save(); if (DG.Home) DG.Home.renderHud();
      const b = boxAt(0), y = b.y - b.s * 0.7;
      sfx(big ? 'growup' : 'giftopen'); if (!calm) { confetti(big ? 130 : 90, b.x, y, 0.9, 900); firework(b.x, y, true); for (let i = 0; i < 3; i++) add({ k: 'ring', x: b.x, y, t: -i * 0.13, L: 0.9, s: Math.hypot(W, H) * 0.5, c: RAINBOW[i * 2] }); }
      ov.classList.add('on'); $('.pr-hint').remove(); $('.pr-tap').remove(); $('.pr-won').hidden = false; $('.pr-foot').hidden = false; boom = 0.8;
      prizes.forEach((x, i) => setTimeout(() => { if (!over) sfx(x.cat === 'coins' ? 'coin' : 'perfect'); }, 450 + i * 350));
    }
    function frame(now) {
      if (over) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const b = burst < 0 ? 0 : t - burst, k = calm && burst >= 0 ? 1 : 1 - Math.pow(1 - clamp((b - 0.35) / 0.6, 0, 1), 3), B = boxAt(k), shut = burst < 0, since = t - hit;
      const cy = lerp(B.y - B.s * 0.4, H * 0.4, k);
      sky(W0.sky, 1); rays(W / 2, cy, calm ? 0.2 : t * (shut ? 0.12 + taps * 0.14 : 0.24), shut ? 0.22 + taps * 0.12 : 0.62, Math.hypot(W, H)); glow(W / 2, cy, Math.min(W, H) * (shut ? 0.55 : 0.6), '#fffbe0', 0.9);
      // the present: now and then it wiggles by itself, and each tap shakes it harder
      const idle = shut && !calm ? Math.max(0, Math.sin(t * 2.1) - 0.72) * 3.5 : 0, shake = since < 0.5 && !calm ? (1 - since / 0.5) * (0.6 + taps * 0.4) : 0;
      const wob = Math.sin(t * 34) * (idle * 0.035 + shake * 0.09), jump = Math.abs(Math.sin(Math.min(1, since / 0.35) * Math.PI)) * (since < 0.35 && shut ? B.s * 0.12 : 0), sq = since < 0.16 ? Math.sin((since / 0.16) * Math.PI) * 0.12 : 0;
      c.fillStyle = 'rgba(60,20,60,0.24)'; c.beginPath(); c.ellipse(B.x, B.y, B.s * 0.52, B.s * 0.075, 0, 0, TAU); c.fill();
      const inn = clamp(t / 0.55, 0, 1), drop = calm ? 0 : (1 - inn) * (1 - inn) * -H * 0.8; // it drops in from above, and lands with a squash
      const land = t > 0.5 && t < 0.75 && !calm ? Math.sin(((t - 0.5) / 0.25) * Math.PI) * 0.14 : 0;
      c.save(); c.translate(B.x, B.y - jump + drop); c.rotate(wob); c.scale(1 + sq + land, 1 - sq - land);
      drawBox(c, B.s, { w: W0, t, lid: shut ? 0 : calm ? 1 : clamp(b / 0.9, 0, 1), lift: shut ? taps * 0.035 : 0.07, tilt: shut ? wob * 0.8 + taps * 0.02 : 0, crack: taps ? 0.9 : 0, face: taps ? 'joy' : 'happy' });
      c.restore();
      // your dumpling, too excited to stand still
      const DS = Math.min(W * 0.27, H * 0.17, 170) * lerp(1, 1.24, k), dx = lerp(W / 2 - Math.min(W, 620) * 0.31, W / 2 - Math.min(W, 520) * 0.2, k), dy = lerp(H * 0.765, Math.min(H * 0.775, H - 172), k), hop = calm ? 0 : Math.abs(Math.sin(t * (shut ? 3.2 + taps : 5))) * DS * (shut ? 0.06 + taps * 0.05 : 0.24);
      c.fillStyle = 'rgba(60,20,60,0.22)'; c.beginPath(); c.ellipse(dx, dy + 1, DS * 0.42, DS * 0.075, 0, 0, TAU); c.fill();
      DG.draw.dumpling(c, { type: p.type, look: p.look, accessory: p.accessory, trait: DG.traitShown(p), stage: DG.stageIndex(), x: dx, y: dy - hop, size: DS, t, mood: shut && !taps ? 'happy' : 'joy', shadow: false, squash: hop < DS * 0.02 ? 0.05 : 0 });
      if (!calm) {
        if (shut) { if ((spark -= dt) <= 0) { spark = 0.16; add({ k: 'star', x: B.x + rand(-0.75, 0.75) * B.s, y: B.y - rand(0, 1.2) * B.s, vy: -22, L: rand(0.6, 1), s: rand(4, 8), c: pick(['#ffffff', '#fff3a0', ...RAINBOW]), vr: 2 }); } } else {
          if ((boom -= dt) <= 0) { boom = b < 5 ? rand(0.5, 0.9) : rand(1.2, 2); firework(rand(W * 0.08, W * 0.92), rand(H * 0.08, H * 0.5), false); if (b < 5) sfx('pop'); }
          if (Math.random() < dt * 12) add({ k: 'conf', x: rand(0, W), y: -12, vx: rand(-20, 20), vy: rand(70, 130), L: 6, s: rand(6, 10), c: pick(RAINBOW), vr: rand(-6, 6) });
          if (b < 1.6 && Math.random() < dt * 40) add({ k: pick(['star', 'dot']), x: B.x + rand(-0.3, 0.3) * B.s, y: B.y - B.s * 0.7, vx: rand(-90, 90), vy: rand(-420, -200), g: 300, L: rand(0.7, 1.2), s: rand(5, 9), c: pick(RAINBOW), vr: 5 });
        }
      }
      drawBits(dt);
      if (!shut && b < 0.4) { c.globalAlpha = (1 - b / 0.4) * 0.8; c.fillStyle = '#fffdf0'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    }
    raf = requestAnimationFrame(frame); sfx('giftin');
    $('.pr-tap').onclick = () => { if (t > 0.6) tap(); };
    ov.addEventListener('pointerdown', (ev) => { if (burst >= 0 && t - burst > 0.6 && !calm && !ev.target.closest('button')) { firework(ev.clientX, ev.clientY, false); sfx('pop'); } });
    const done = (wear) => {
      if (over) return; over = true; up = false; cancelAnimationFrame(raf); window.removeEventListener('resize', size); sfx('click');
      if (wear) { p.accessory = worn.id; if (p.outfit && (DG.OUTFITS[p.outfit].hat || DG.OUTFITS[p.outfit].acc)) p.outfit = null; DG.save(); }
      ov.classList.add('out'); setTimeout(() => { ov.remove(); if (DG.Home && DG.ui.current() === 'home') { DG.Home.renderHud(); if (!p.asleep) DG.Home.celebrate(wear ? 'How do I look?' : 'Thank you!'); } }, 300);
    };
    ov.querySelectorAll('.pr-btns button').forEach((b) => (b.onclick = () => { if (t - burst > 0.5) done(b.dataset.k === 'wear'); }));
  }
  DG.Present = { ready, open, _pick: pickPrizes, _give: give, _wraps: WRAPS.length };
})(window.DG);
