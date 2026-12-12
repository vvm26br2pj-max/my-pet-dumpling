/* My Pet Dumpling — shared UI helpers: screens, modals, toasts */
(function (DG) {
  const $ = (sel, root) => (root || document).querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const screens = {};
  let current = null;

  DG.ui = {
    $, esc,
    register(id, handlers) { screens[id] = handlers; },
    current: () => current,
    show(id, arg) {
      if (current && screens[current] && screens[current].exit) screens[current].exit();
      document.querySelectorAll('.screen').forEach((s) => (s.hidden = s.id !== 'screen-' + id));
      current = id;
      const scr = document.getElementById('screen-' + id); // a soft fade-in instead of a hard cut
      if (scr) { scr.classList.remove('scr-in'); void scr.offsetWidth; scr.classList.add('scr-in'); }
      if (screens[id] && screens[id].enter) screens[id].enter(arg);
      window.scrollTo(0, 0);
    },

    toast(html, kind) {
      const el = document.createElement('div');
      el.className = 'toast ' + (kind || '');
      el.innerHTML = html;
      $('#toasts').appendChild(el);
      setTimeout(() => el.classList.add('out'), 2800);
      setTimeout(() => el.remove(), 3300);
    },

    /** opts: {title, html, buttons:[{label, cls, onClick, keep}], onOpen(el), dismissable, wide, cls} */
    modal(opts) {
      const root = $('#modal-root');
      const wrap = document.createElement('div');
      wrap.className = 'modal-wrap';
      wrap.innerHTML = `<div class="modal ${opts.wide ? 'wide' : ''} ${opts.cls || ''}" role="dialog" aria-modal="true">
        ${opts.title ? `<h2 class="modal-title">${opts.title}</h2>` : ''}
        ${opts.dismissable !== false ? '<button class="modal-x" aria-label="Close">✕</button>' : ''}
        <div class="modal-body">${opts.html || ''}</div>
        <div class="modal-btns"></div></div>`;
      const close = () => { wrap.classList.add('out'); setTimeout(() => wrap.remove(), 220); if (opts.onClose) opts.onClose(); };
      const btns = wrap.querySelector('.modal-btns');
      (opts.buttons || []).forEach((b) => {
        const be = document.createElement('button');
        be.className = 'btn ' + (b.cls || '');
        be.innerHTML = b.label;
        be.onclick = () => { DG.audio.play('click'); if (b.onClick) b.onClick(close); if (!b.keep) close(); };
        btns.appendChild(be);
      });
      if (!btns.children.length) btns.remove();
      const x = wrap.querySelector('.modal-x');
      if (x) x.onclick = () => { DG.audio.play('click'); close(); };
      if (opts.dismissable !== false) wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) close(); });
      root.appendChild(wrap);
      if (opts.onOpen) opts.onOpen(wrap.querySelector('.modal'), close);
      DG.ui.autoFit(wrap.querySelector('.modal'), { pad: 12 });
      return close;
    },
    /** Shrinks an element (with CSS zoom) just enough that it fits the visible screen height, so it never needs scrolling.
        Re-checks when its pictures load and when the screen size changes. Full-height layouts opt out with .no-fit. */
    autoFit(el, o) {
      if (!el || el.classList.contains('no-fit')) return;
      o = o || {};
      const fit = () => {
        if (!el.isConnected) { window.removeEventListener('resize', fit); return; }
        el.style.zoom = '';
        if (el.classList.contains('modal')) el.style.maxHeight = '';
        const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
        const top = o.top != null ? o.top : 0, room = vh - (o.pad || 0) * 2 - top;
        if (el.classList.contains('modal')) el.style.maxHeight = 'none'; // measure the full height, not a scrolled box
        const need = el.scrollHeight;
        if (need > room + 1) el.style.zoom = Math.max(o.min || 0.6, room / need).toFixed(3);
        else if (el.classList.contains('modal')) el.style.maxHeight = '';
        // double-check where it really ends on screen (Safari measures zoomed boxes differently): shrink a little more if it still spills over
        for (let i = 0; i < 3; i++) {
          const r = el.getBoundingClientRect(), over = r.bottom - (vh - (o.pad || 0));
          if (over <= 1) break;
          const z = parseFloat(el.style.zoom) || 1, nz = Math.max(o.min || 0.6, z * (1 - over / Math.max(1, r.height)) - 0.01);
          if (nz >= z) break; el.style.zoom = nz.toFixed(3);
        }
      };
      fit();
      requestAnimationFrame(fit);
      el.querySelectorAll('img').forEach((im) => { if (!im.complete) im.addEventListener('load', fit, { once: true }); });
      window.addEventListener('resize', fit);
      if (window.visualViewport) window.visualViewport.addEventListener('resize', () => el.isConnected && fit());
      setTimeout(() => el.isConnected && fit(), 400); // once fonts and pictures have settled
      el._refit = fit;
    },
    /** Draws a toy so it fills the canvas, centered, with nothing cut off (toys are all different shapes). */
    toyIcon(k, id) {
      const N = 480, b = document.createElement('canvas'); b.width = b.height = N;
      const t = b.getContext('2d'); t.translate(N / 2, 330); t.scale(2.4, 2.4); DG.draw.toy(t, id, 0, 0, 1, { t: 0 });
      const d = t.getImageData(0, 0, N, N).data; let x0 = N, y0 = N, x1 = 0, y1 = 0;
      for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) if (d[(y * N + x) * 4 + 3] > 30) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const w = x1 - x0 + 4, h = y1 - y0 + 4, q = Math.min((k.width * 0.92) / w, (k.height * 0.92) / h), c = k.getContext('2d');
      c.clearRect(0, 0, k.width, k.height); c.drawImage(b, x0 - 1, y0 - 1, w, h, (k.width - w * q) / 2, (k.height - h * q) / 2, w * q, h * q);
    },
    anyModal: () => !!$('#modal-root').children.length,

    bar(value, max, color, label) {
      const pct = Math.max(0, Math.min(100, (value / max) * 100));
      return `<div class="bar" ${label ? `aria-label="${esc(label)}"` : ''}><div class="bar-fill" style="width:${pct}%;background:${color}"></div></div>`;
    },
    needColor(v) { return v < 25 ? '#ff8a80' : v < 50 ? '#ffc75a' : '#7fd8a6'; },

    /** Keep a canvas crisp: sets backing size from CSS size; returns scale from logical to device px. */
    fitCanvas(canvas, logicalW, logicalH) {
      const dpr = window.dgDpr();
      const w = canvas.clientWidth || logicalW;
      const h = (w * logicalH) / logicalW;
      canvas.style.height = h + 'px';
      const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
      if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
      return bw / logicalW;
    },
    toLogical(canvas, e, logicalW) {
      const r = canvas.getBoundingClientRect();
      const k = logicalW / r.width;
      return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
    },
    /** Small animated dumpling preview loop on a canvas. Returns a stop() function. */
    previewLoop(canvas, getOpts, W, H) {
      W = W || 240; H = H || 200;
      const ctx = canvas.getContext('2d');
      let raf = 0, t0 = performance.now();
      const frame = (now) => {
        if (!canvas.isConnected) return;
        const t = (now - t0) / 1000;
        const k = DG.ui.fitCanvas(canvas, W, H);
        ctx.setTransform(k, 0, 0, k, 0, 0);
        ctx.clearRect(0, 0, W, H);
        const o = getOpts(t);
        DG.draw.dumpling(ctx, Object.assign({ x: W / 2, y: H - 22, size: Math.min(W, H) * 0.55, t }, o));
        if (o.after) o.after(ctx, t);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      return () => cancelAnimationFrame(raf);
    },
    isTouch() {
      const s = DG.state && DG.state.settings.touch;
      if (s === 'on') return true;
      if (s === 'off') return false;
      return window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    },
  };
})(window.DG);
