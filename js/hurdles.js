/* Chopstick Hurdles: the course rules, the painted ground and the valley scenery (DG.Hurdles uses these). */
/* Adapted from the portrait Hurdles rules in My Pet Dumpling's js/training.js. */
(function (global) {
  'use strict';
  const duration = 50;
  const jumpDuration = 0.62;
  const slideDuration = 0.7;
  const lanes = [0, 1, 2];
  const BUTTERFLIES = 67; // every round has exactly this many
  const AHEAD = 1.5; // how far up the road obstacles first appear
  const pool = {
    jump: ['chop', 'puddle'],
    slide: ['spoon', 'flyer'],
    dodge: ['wall']
  };
  const action = { chop: 'jump', puddle: 'jump', bowl: 'jump', spoon: 'slide',
    lantern: 'slide', noodles: 'slide', flyer: 'slide', wall: 'dodge', rival: 'dodge', rope: 'jump', giant: 'dodge' };
  const colors = ['#ff94bd', '#98dcff', '#ffe084', '#d6b9ff', '#93ecc0'];
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const keys = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down'
  };

  function create(difficulty = 0, { random = Math.random, notify = () => {} } = {}) {
    const d = clamp(Math.round(difficulty), 0, 2);
    const pick = (list) => list[Math.floor(random() * list.length)];
    const g = {
      lane: 1, lx: 1, jumpT: -1, slideT: -1, obs: [], spawnT: 1.1,
      speed: [0.5, 0.6, 0.64][d], t: 0, run: 0, stars: 3, inv: 0, stumble: 0,
      flies: 0, fliesSeen: 0, cleared: 0, hits: 0, score: 0, dead: false,
      finishZ: null, crossed: false
    };

    function add(type, lane, extra) {
      g.obs.push({ type, lane, lf: lane, z: AHEAD, ph: random() * 6, ...extra });
    }
    function fly(lane, z = AHEAD, high = false) {
      add('fly', lane, { z, high, hue: pick(colors) });
      g.fliesSeen++;
    }
    // Every butterfly must be collectable. Upcoming lane constraints are kept
    // in world distance; a butterfly is only placed if all planned butterflies
    // can still be reached without running into a dodge-only obstacle.
    const plan = [];
    const laneStep = 0.09;
    const only = (lane) => lanes.map((l) => l === lane);
    const except = (...blocked) => lanes.map((l) => !blocked.includes(l));
    function feasible(extra) {
      const list = plan.concat(extra).filter((c) => c.at > g.run).sort((a, b) => a.at - b.at);
      let ok = [true, true, true], last = g.run;
      for (const c of list) {
        const steps = Math.floor((c.at - last) / laneStep);
        ok = lanes.map((l) => c.allow[l] && lanes.some((k) => ok[k] && Math.abs(k - l) <= steps));
        if (!ok.some(Boolean)) return false;
        last = c.at;
      }
      return true;
    }
    // Jumps and slides take time: a must-do move (rope, high butterfly) keeps a
    // full jump's length clear of any other jump or slide, in any lane.
    const moves = [];
    const clash = (m) => {
      const window = 0.78 * g.speed * (1 + g.t * 0.01);
      return moves.some((n) => Math.abs(n.at - m.at) < window && (n.must || m.must || n.lane === m.lane));
    };
    function place(obstacles, flies = []) {
      const constraints = obstacles.filter((o) => o.allow).map((o) => ({ at: g.run + AHEAD, allow: o.allow }));
      if (!feasible(constraints)) return false;
      const obstacleMoves = obstacles.filter((o) => o.move).map((o) => ({ at: g.run + AHEAD, ...o.move }));
      if (obstacleMoves.some(clash)) return false;
      moves.push(...obstacleMoves);
      plan.push(...constraints);
      obstacles.forEach((o) => add(o.type, o.lane, o.extra));
      for (const f of flies) {
        if (g.fliesSeen >= BUTTERFLIES) break;
        const z = f.z ?? AHEAD;
        const constraint = { at: g.run + z, allow: only(f.lane) };
        if (!feasible([constraint])) break;
        plan.push(constraint);
        let high = f.high;
        if (high) {
          const move = { at: g.run + z, lane: f.lane, must: true };
          if (clash(move)) high = false; else moves.push(move);
        }
        fly(f.lane, z, high);
      }
      for (const list of [plan, moves]) {
        for (let i = list.length - 1; i >= 0; i--) if (list[i].at < g.run - 1) list.splice(i, 1);
      }
      return true;
    }
    const kinds = ['bao', 'gyoza', 'soup'];
    function spawn() {
      const roll = random();
      const other = pick(lanes.filter((lane) => lane !== g.lane));
      const base = Math.max([0.62, 0.52, 0.34][d], [0.86, 0.74, 0.5][d] - g.t * 0.006);
      const pace = g.speed * (1 + g.t * 0.01);
      const remaining = pace * (duration - g.t);
      const retry = 0.1;
      g.spawnT = base;
      // Keep butterflies on schedule so the round lands on exactly BUTTERFLIES.
      const target = BUTTERFLIES * Math.min(1, g.t / (duration * 0.72));
      const behind = target - g.fliesSeen, left = BUTTERFLIES - g.fliesSeen;
      const chainChance = left <= 0 ? 0 : g.t > duration * 0.75 ? 1 : Math.min(0.75, Math.max(0.04, 0.1 + behind * 0.07));
      const flyChance = left <= 0 ? 0 : Math.min(0.9, Math.max(0.1, 0.3 + behind * 0.08));
      if (random() < chainChance) {
        const count = Math.min(left, 4 + Math.floor(random() * 3) + (behind > 6 ? 2 : 0));
        let lane = other;
        const chain = [];
        for (let i = 0; i < count; i++) {
          if (i > 0 && i % 2 === 0 && random() < 0.6) lane = lane === 1 ? pick([0, 2]) : 1;
          const z = AHEAD + i * 0.14;
          if (z > remaining - 1.1 - (AHEAD - 1)) break; // never past the finish line
          chain.push({ lane, z });
        }
        place([], chain);
        // Leave room after the chain before the next obstacle arrives.
        g.spawnT = (Math.max(0, chain.length - 1) * 0.14 + 0.3) / pace;
        return;
      }
      if (roll > 0.8 && roll <= 0.89) {
        // A giant dumpling fills two lanes, leaving one free lane.
        const lane = pick([0, 1]), free = lane === 0 ? 2 : 0;
        const ok = place([{ type: 'giant', lane, extra: { kind: pick(['bao', 'soup']) }, allow: except(lane, lane + 1) }],
          random() < 0.3 ? [{ lane: free }] : []);
        g.spawnT = ok ? base * 1.2 : retry;
        return;
      }
      if (roll > 0.89) {
        // Dumplings in the outer lanes hold a rope across the middle lane.
        const need = 'jump';
        const ok = place([{ type: 'rope', lane: 1, extra: { need, kinds: [pick(kinds), pick(kinds)] }, allow: only(1),
          move: { lane: 1, must: true } }]);
        g.spawnT = ok ? base * 1.3 : retry;
        return;
      }
      if (roll < (d === 2 ? 0.3 : 0.22) && d > 0) {
        const walls = lanes.filter((lane) => lane !== other)
          .map((lane) => ({ type: 'wall', lane, allow: only(other) }));
        const ok = place(walls, random() < 0.4 ? [{ lane: other }] : []);
        g.spawnT = ok ? base * 1.15 : retry;
        return;
      }
      const lane = random() < 0.65 ? g.lane : other;
      let obstacle, blocked = lane;
      if (random() < 0.34) {
        // Decide the rival's hops now, so a butterfly is never put where it lands.
        const hops = d === 0 ? [0.62] : [0.8, 0.52];
        const path = [];
        let at = lane;
        hops.forEach(() => { at = at === 1 ? pick([0, 2]) : 1; path.push(at); });
        blocked = at;
        obstacle = { type: 'rival', lane, extra: { hops, path, kind: pick(kinds), hopT: -9 }, allow: except(at) };
      } else {
        const type = pick(pool[pick(['dodge', 'dodge', 'jump', 'slide'])]);
        obstacle = { type, lane, allow: action[type] === 'dodge' ? except(lane) : null,
          move: action[type] === 'dodge' ? null : { lane, must: false } };
      }
      const flies = [];
      if (random() < flyChance) {
        const choices = lanes.filter((i) => i !== lane && i !== blocked);
        flies.push({ lane: pick(choices), high: d > 0 && random() < 0.25 });
      }
      // Hard often doubles up: a second obstacle in another lane, same moment.
      const extras = [];
      if (d === 2 && random() < 0.4) {
        const spare = lanes.filter((i) => i !== lane && i !== blocked && !flies.some((f) => f.lane === i));
        if (spare.length) {
          const type = pick(pool[pick(['dodge', 'jump', 'slide'])]), at = pick(spare);
          const dodge = action[type] === 'dodge';
          extras.push({ type, lane: at, allow: dodge ? except(at) : null, move: dodge ? null : { lane: at, must: false } });
        }
      }
      const placed = place([obstacle, ...extras], flies) || (extras.length > 0 && place([obstacle], flies));
      g.spawnT = placed ? base : retry;
    }

    g.press = (id) => {
      if (g.dead || g.crossed) return;
      if (id === 'left') g.lane = Math.max(0, g.lane - 1);
      if (id === 'right') g.lane = Math.min(2, g.lane + 1);
      if (id === 'up') {
        g.slideT = -1;
        if (g.jumpT < 0) { g.jumpT = 0; notify('jump'); }
      }
      if (id === 'down') {
        g.jumpT = -1;
        if (g.slideT < 0) { g.slideT = 0; notify('slide'); }
      }
    };

    g.update = (dt) => {
      if (g.dead || g.crossed) return;
      g.t += dt;
      g.lx += (g.lane - g.lx) * Math.min(1, dt * 16);
      if (g.jumpT >= 0) g.jumpT = g.jumpT + dt < jumpDuration ? g.jumpT + dt : -1;
      if (g.slideT >= 0) g.slideT = g.slideT + dt < slideDuration ? g.slideT + dt : -1;
      g.inv = Math.max(0, g.inv - dt);
      g.stumble = Math.max(0, g.stumble - dt);
      const travel = g.speed * (1 + g.t * 0.01) * (g.stumble > 0 ? 0.6 : 1) * dt;
      g.run += travel;
      g.spawnT -= dt;

      const remaining = travel / dt * (duration - g.t);
      if (g.finishZ === null && remaining <= AHEAD) {
        g.finishZ = AHEAD;
        // Clear any trailing spawns that would otherwise pass through the arch.
        g.fliesSeen -= g.obs.filter((o) => o.type === 'fly' && o.z >= g.finishZ).length;
        g.obs = g.obs.filter((o) => o.z < g.finishZ);
        notify('approach');
      } else if (g.finishZ === null && g.spawnT <= 0 && remaining > AHEAD + 0.35) {
        spawn();
      }
      if (g.finishZ !== null) g.finishZ -= travel;

      const air = g.jumpT >= 0.06 && g.jumpT < jumpDuration - 0.05;
      const low = g.slideT >= 0.02 && g.slideT < slideDuration - 0.04;
      const lane = Math.round(g.lx);
      for (const o of g.obs) {
        if (o.knock) { o.knock.t += dt; continue; }
        o.z -= travel;
        if (o.hops?.length && o.z < o.hops[0]) {
          o.hops.shift();
          o.lane = o.path ? o.path.shift() : o.lane === 1 ? pick([0, 2]) : 1;
          o.hopT = g.t;
        }
        o.lf += (o.lane - o.lf) * Math.min(1, dt * 5);
        // Small dumplings can't be jumped: one in your lane hops up to block you.
        if (!o.done && o.blockT == null && g.jumpT >= 0 && o.z / (travel / dt) < 0.24) {
          if (o.type === 'rival' && Math.round(o.lf) === lane) o.blockT = g.t;
          if (o.type === 'rope' && lane !== 1) { o.blockT = g.t; o.blockSide = lane === 0 ? -1 : 1; }
        }
        if (o.done || o.z > 0.02) continue;
        o.done = true;
        // Match the visible lane during the rival's lateral hop.
        let sameLane = Math.round(o.lf) === lane;
        if (o.type === 'rope') sameLane = true;
        if (o.type === 'giant') sameLane = lane === o.lane || lane === o.lane + 1;
        if (o.type === 'fly') {
          if (sameLane && (!o.high || air)) {
            o.got = true;
            g.flies++;
            g.score += 10;
            notify('butterfly');
          }
          continue;
        }
        // In an outer lane you run into a rope holder, whatever you do.
        const required = o.type === 'rope' && lane !== 1 ? 'dodge' : o.need || action[o.type];
        if (!sameLane) {
          g.cleared++;
          g.score += 5;
        } else if ((required === 'jump' && air) || (required === 'slide' && low)) {
          o.clearT = g.t;
          g.cleared++;
          g.score += 15;
          notify(required === 'jump' ? 'hop' : 'duck');
        } else if (g.inv === 0) {
          g.hits++;
          g.stars--;
          g.inv = 1.2;
          g.stumble = 0.45;
          o.thudT = g.t;
          notify('bonk');
          if (g.stars === 0) { g.dead = true; break; }
        }
      }
      g.obs = g.obs.filter((o) => o.z > -0.24 && !o.got);
      if (!g.dead && g.finishZ !== null && g.finishZ <= 0) {
        g.crossed = true;
        g.score += 25;
        notify('finish');
      }
    };
    g.perf = () => clamp(0.3 + g.stars * 0.15 + 0.25 * g.flies / Math.max(4, g.fliesSeen), 0, 1);
    return g;
  }
  global.HurdleCourse = { create, butterflies: BUTTERFLIES, ahead: AHEAD, duration, jumpDuration, slideDuration, keys, action };
})(globalThis);
/* Painterly ground, sampled in the same world coordinates as the course.
   No screen-space scrolling: every pixel is inverse-projected through camera(). */
(function (global) {
  'use strict';
  const span = 12;
  const period = 2.4;
  const cache = new WeakMap();

  function prepareCanvas(image) {
    if (cache.has(image)) return cache.get(image);
    const levels = [];
    let source = image;
    for (let level = 0; level < 10; level++) {
      const width = Math.max(1, image.naturalWidth >> level);
      const height = Math.max(1, image.naturalHeight >> level);
      const tile = document.createElement('canvas');
      tile.width = width; tile.height = height;
      const context = tile.getContext('2d');
      context.imageSmoothingQuality = 'high';
      context.drawImage(source, 0, 0, width, height);
      // A repeated guard row keeps bilinear filtering continuous at the wrap.
      const wrapped = document.createElement('canvas');
      wrapped.width = width; wrapped.height = height + 2;
      const paint = wrapped.getContext('2d');
      paint.drawImage(tile, 0, 1);
      paint.drawImage(tile, 0, height - 1, width, 1, 0, 0, width, 1);
      paint.drawImage(tile, 0, 0, width, 1, 0, height + 1, width, 1);
      levels.push({ image: wrapped, width, height });
      source = tile;
    }
    cache.set(image, levels);
    return levels;
  }

  function drawCanvas(ctx, width, height, game, image, camera) {
    const levels = prepareCanvas(image);
    const { horizon, laneWidth } = camera;
    const ground = camera.ground;
    const fieldY = camera.project(0, 8).y;
    const pixelRatio = Math.max(1, Math.min(2, ctx.getTransform().a));
    const rowHeight = 1 / pixelRatio;
    const top = Math.floor(fieldY * pixelRatio);
    ctx.imageSmoothingEnabled = true;
    // Pre-filter in depth before sampling. Trilinear level blending avoids both
    // subpixel grain shimmer and a visible transition between mip resolutions.
    for (let row = top; row < Math.ceil(height * pixelRatio); row++) {
      const y = row / pixelRatio;
      const scale = (y + rowHeight * .5 - horizon) / (ground - horizon);
      if (scale <= 0) continue;
      const z = (1 / scale - 1) / 2.65;
      const worldZ = game.run + z;
      const v = ((worldZ / period) % 1 + 1) % 1;
      const dz = (ground - horizon) / (2.65 * Math.pow(y + rowHeight * .5 - horizon, 2)) * rowHeight;
      const footprint = Math.max(image.naturalHeight * dz / period,
        image.naturalWidth / (span * laneWidth * scale * pixelRatio));
      const lod = Math.max(0, Math.min(levels.length - 1.001, Math.log2(Math.max(1, footprint))));
      const low = Math.floor(lod);
      const blend = lod - low;
      const worldUnit = laneWidth * scale;
      const left = width / 2 - span / 2 * worldUnit;
      const tileWidth = span * worldUnit;
      const paintRow = (level, opacity) => {
        if (opacity < .005) return;
        const mip = levels[level];
        const sourceY = 1 + v * mip.height;
        const margin = (side) => {
          const key = side < 0 ? 'leftMargin' : 'rightMargin';
          if (mip[key]) return mip[key];
          const strip = document.createElement('canvas');
          strip.width = Math.max(2, mip.width / 2); strip.height = mip.image.height;
          const paint = strip.getContext('2d'); const quarter = strip.width / 2;
          const sourceX = side < 0 ? 0 : mip.width * .75;
          if (side < 0) {
            paint.drawImage(mip.image, sourceX, 0, mip.width / 4, mip.image.height, 0, 0, quarter, strip.height);
            paint.translate(strip.width, 0); paint.scale(-1, 1);
            paint.drawImage(mip.image, sourceX, 0, mip.width / 4, mip.image.height, 0, 0, quarter, strip.height);
          } else {
            paint.translate(quarter, 0); paint.scale(-1, 1);
            paint.drawImage(mip.image, sourceX, 0, mip.width / 4, mip.image.height, 0, 0, quarter, strip.height);
            paint.setTransform(1, 0, 0, 1, 0, 0);
            paint.drawImage(mip.image, sourceX, 0, mip.width / 4, mip.image.height, quarter, 0, quarter, strip.height);
          }
          mip[key] = strip; return strip;
        };
        ctx.globalAlpha = opacity;
        // The central tile contains the road. Outside it, repeat only a meadow
        // margin, anchored at fixed world x; never repeat another road.
        ctx.drawImage(mip.image, 0, sourceY, mip.width, 1,
          left, y, tileWidth, rowHeight);
        const meadowWidth = tileWidth / 2;
        for (let x = left - meadowWidth; x + meadowWidth > 0; x -= meadowWidth) {
          const meadow = margin(-1);
          // The left strip ends at the central atlas's left-edge color.
          ctx.drawImage(meadow, 0, sourceY, meadow.width, 1, x, y, meadowWidth, rowHeight);
        }
        for (let x = left + tileWidth; x < width; x += meadowWidth) {
          const meadow = margin(1);
          ctx.drawImage(meadow, 0, sourceY, meadow.width, 1, x, y, meadowWidth, rowHeight);
        }
      };
      paintRow(low, 1);
      if (blend > .005) paintRow(low + 1, blend);
    }
    ctx.globalAlpha = 1;
  }

  const gpuCache = new WeakMap();
  function prepareGPU(image) {
    if (gpuCache.has(image)) return gpuCache.get(image);
    let state = null;
    try {
      const surface = document.createElement('canvas');
      const gl = surface.getContext('webgl', { alpha: true, antialias: false,
        depth: false, stencil: false, preserveDrawingBuffer: true,
        premultipliedAlpha: true, powerPreference: 'low-power' });
      if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2048) throw Error('Use Canvas ground');
      const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source); gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error('Ground shader unavailable');
        return shader;
      };
      const vertex = compile(gl.VERTEX_SHADER, `
        attribute vec2 position;
        varying vec2 screenUV;
        void main() { screenUV = position * .5 + .5; gl_Position = vec4(position, 0., 1.); }
      `);
      const fragment = compile(gl.FRAGMENT_SHADER, `
        precision highp float;
        varying vec2 screenUV;
        uniform sampler2D atlas;
        uniform sampler2D leftMeadow;
        uniform sampler2D rightMeadow;
        uniform vec4 view;
        uniform vec3 world;
        void main() {
          float y = (1. - screenUV.y) * view.y;
          if (y < world.z) discard;
          float scale = (y - view.z) / (view.w - view.z);
          float x = (screenUV.x * view.x - view.x * .5) / (world.x * scale);
          float z = (1. / scale - 1.) / 2.65 + world.y;
          // Unwrapped longitudinal UVs keep texture derivatives continuous.
          vec3 center = texture2D(atlas, vec2((x + 6.) / 12., z / 2.4)).rgb;
          vec2 meadowUV = vec2((abs(x) - 6.) / 6., z / 2.4);
          vec3 outside = x < 0. ? texture2D(leftMeadow, meadowUV).rgb : texture2D(rightMeadow, meadowUV).rgb;
          vec3 color = mix(center, outside, smoothstep(5.9, 6.1, abs(x)));
          float relativeZ = z - world.y;
          float background = smoothstep(2.0, 3.85, abs(x)) * smoothstep(1.05, 4.0, relativeZ);
          float alpha = 1. - background;
          gl_FragColor = vec4(color * alpha, alpha);
        }
      `);
      const program = gl.createProgram(); gl.attachShader(program, vertex);
      gl.attachShader(program, fragment); gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Ground shader unavailable');
      gl.useProgram(program);
      const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'position');
      gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      const anisotropic = gl.getExtension('EXT_texture_filter_anisotropic') ||
        gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
      const upload = (source, slot, repeatX) => {
        gl.activeTexture(gl.TEXTURE0 + slot);
        const texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeatX ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (anisotropic) gl.texParameterf(gl.TEXTURE_2D, anisotropic.TEXTURE_MAX_ANISOTROPY_EXT,
          Math.min(4, gl.getParameter(anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
        gl.generateMipmap(gl.TEXTURE_2D);
      };
      const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      let textureImage = image;
      if (maxSize < image.naturalHeight) {
        textureImage = document.createElement('canvas');
        textureImage.width = 1024; textureImage.height = 2048;
        textureImage.getContext('2d').drawImage(image, 0, 0, 1024, 2048);
      }
      upload(textureImage, 0, false);
      // Mirrored, prefiltered meadow guards meet both atlas edges exactly.
      // These only appear at distance, so they need much less texture memory.
      for (const side of [-1, 1]) {
        const margin = document.createElement('canvas'); margin.width = 512; margin.height = 1024;
        const paint = margin.getContext('2d'); paint.imageSmoothingQuality = 'high';
        const quarter = textureImage.width / 4;
        if (side < 0) {
          paint.drawImage(textureImage, 0, 0, quarter, textureImage.height, 0, 0, 256, 1024);
          paint.translate(512, 0); paint.scale(-1, 1);
          paint.drawImage(textureImage, 0, 0, quarter, textureImage.height, 0, 0, 256, 1024);
        } else {
          paint.translate(256, 0); paint.scale(-1, 1);
          paint.drawImage(textureImage, quarter * 3, 0, quarter, textureImage.height, 0, 0, 256, 1024);
          paint.setTransform(1, 0, 0, 1, 0, 0);
          paint.drawImage(textureImage, quarter * 3, 0, quarter, textureImage.height, 256, 0, 256, 1024);
        }
        upload(margin, side < 0 ? 1 : 2, true);
      }
      gl.uniform1i(gl.getUniformLocation(program, 'atlas'), 0);
      gl.uniform1i(gl.getUniformLocation(program, 'leftMeadow'), 1);
      gl.uniform1i(gl.getUniformLocation(program, 'rightMeadow'), 2);
      state = { surface, gl, view: gl.getUniformLocation(program, 'view'),
        world: gl.getUniformLocation(program, 'world'), failed: false };
      surface.addEventListener('webglcontextlost', (event) => { event.preventDefault(); state.failed = true; });
    } catch (_) { state = null; }
    gpuCache.set(image, state);
    return state;
  }

  function prepare(image) {
    const gpu = prepareGPU(image);
    if (!gpu) prepareCanvas(image);
  }

  let fallbackSurface;
  function draw(ctx, width, height, game, image, camera) {
    const state = prepareGPU(image);
    const fieldY = camera.project(0, 8).y;
    if (state && !state.failed) {
      const { gl, surface } = state;
      const ratio = Math.max(1, Math.min(2, ctx.getTransform().a));
      const pixelWidth = Math.round(width * ratio);
      const pixelHeight = Math.round(height * ratio);
      if (surface.width !== pixelWidth || surface.height !== pixelHeight) {
        surface.width = pixelWidth; surface.height = pixelHeight;
      }
      gl.viewport(0, 0, surface.width, surface.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(state.view, width, height, camera.horizon, camera.ground);
      gl.uniform3f(state.world, camera.laneWidth, game.run, fieldY);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      ctx.drawImage(surface, 0, 0, width, height);
    } else {
      if (!fallbackSurface) fallbackSurface=document.createElement('canvas');
      if(fallbackSurface.width!==Math.round(width)||fallbackSurface.height!==Math.round(height)) {
        fallbackSurface.width=Math.round(width);fallbackSurface.height=Math.round(height);
      }
      const paint=fallbackSurface.getContext('2d');paint.clearRect(0,0,width,height);
      drawCanvas(paint,width,height,game,image,camera);
      paint.save();paint.globalCompositeOperation='destination-out';
      const mask=paint.createLinearGradient(0,fieldY,0,camera.project(0,1.27).y);
      mask.addColorStop(0,'rgba(0,0,0,1)');mask.addColorStop(.55,'rgba(0,0,0,.85)');mask.addColorStop(1,'rgba(0,0,0,0)');
      paint.fillStyle=mask;
      for(const side of [-1,1]) {
        const a=camera.project(side*2.55,8),b=camera.project(side*2.55,1.27);
        paint.beginPath();paint.moveTo(side<0?0:width,fieldY);paint.lineTo(a.x,a.y);paint.lineTo(b.x,b.y);
        paint.lineTo(side<0?0:width,b.y);paint.closePath();paint.fill();
      }
      paint.restore();ctx.drawImage(fallbackSurface,0,0,width,height);
    }
    // Atmospheric blend meets the existing painted hills without a hard join.
    const air = ctx.createLinearGradient(0, fieldY, 0, fieldY + height * .08);
    air.addColorStop(0, 'rgba(166,197,66,.65)');
    air.addColorStop(.35, 'rgba(166,197,66,.18)');
    air.addColorStop(1, 'rgba(166,197,66,0)');
    ctx.save();ctx.beginPath();
    const farLeft=camera.project(-2.2,8),farRight=camera.project(2.2,8);
    const nearLeft=camera.project(-2.2,1),nearRight=camera.project(2.2,1);
    ctx.moveTo(farLeft.x,farLeft.y);ctx.lineTo(farRight.x,farRight.y);ctx.lineTo(nearRight.x,nearRight.y);ctx.lineTo(nearLeft.x,nearLeft.y);ctx.closePath();ctx.clip();
    ctx.fillStyle = air;ctx.fillRect(0, fieldY, width, height * .08);ctx.restore();
    const light = ctx.createLinearGradient(0, fieldY, width, height);
    light.addColorStop(0, 'rgba(255,236,171,.06)');
    light.addColorStop(.6, 'rgba(255,231,167,.01)');
    light.addColorStop(1, 'rgba(91,66,35,.10)');
    ctx.fillStyle = light;
    ctx.fillRect(0, fieldY, width, height - fieldY);
  }
  global.HurdleTerrain = { prepare, draw, span, period };
})(globalThis);
/* All ground geometry and world actors share one road-space projection. */
(function (global) {
  'use strict';
  const sprite = { chop: 'bar', puddle: 'xbamboo', spoon: 'grope', wall: 'wall' };
  const files = { horizon: 'valley-backdrop', treeA: 'valley-tree-a', treeB: 'valley-tree-b', treeSakura: 'valley-tree-sakura', treeMaple: 'valley-tree-maple',
    plantPoppy: 'valley-plant-poppy', plantMeadow: 'valley-plant-meadow', vergeA: 'valley-verge-a', vergeB: 'valley-verge-b', vergeC: 'valley-verge-c',
    post: 'valley-lantern-post', postShadow: 'valley-lantern-post-shadow', wood: 'valley-redwood', terrain: 'terrain-atlas',
    skyClean: 'valley-sky-clean', clouds: 'valley-clouds', skyWeight: 'valley-sky-weight',
    fallMask: 'valley-waterfall-fall', splashMask: 'valley-waterfall-splash' };
  Object.values(sprite).forEach((name) => { files[name] = 'hr_o_' + name; });
  const near = -0.245;
  const far = 8;
  const edge = 1.57;
  const TAU = Math.PI * 2;
  const hash = (seed) => {
    const n = Math.sin(seed * 127.1 + 31.7) * 43758.5453;
    return n - Math.floor(n);
  };

  function camera(width, height) {
    const horizon = height * 0.235;
    const ground = height * 0.82;
    const laneWidth = Math.min(width * 0.239, height * 0.157);
    return {
      horizon, ground, laneWidth,
      project(x, z, lift = 0) {
        const scale = 1 / (1 + z * 2.65);
        return { x: width / 2 + x * laneWidth * scale,
          y: horizon + (ground - horizon - lift * laneWidth) * scale, scale };
      }
    };
  }

  let contactShadow;
  function shadowImage() {
    if (contactShadow) return contactShadow;
    const image = document.createElement('canvas'); image.width = 128; image.height = 64;
    const paint = image.getContext('2d'); paint.scale(64, 32);
    const gradient = paint.createRadialGradient(1, 1, 0, 1, 1, 1);
    gradient.addColorStop(0, 'rgba(38,52,20,1)');
    gradient.addColorStop(.3, 'rgba(38,52,20,.72)');
    gradient.addColorStop(.65, 'rgba(38,52,20,.25)');
    gradient.addColorStop(1, 'rgba(38,52,20,0)');
    paint.fillStyle = gradient; paint.fillRect(0, 0, 2, 2);
    contactShadow = image; return image;
  }

  // Ambient life for the painted valley. The backdrop was split offline into a
  // clean sky, a cloud layer and masks, all in the backdrop's own pixel space.
  const BACKDROP = { width: 1536, height: 1024 };
  const FALLS = { x: 1180, y: 480, width: 230, height: 232 };
  const STREAK_PERIOD = 128;
  function streakTexture() {
    const tile = document.createElement('canvas');
    tile.width = FALLS.width; tile.height = STREAK_PERIOD;
    const paint = tile.getContext('2d');
    let seed = 7;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const streak = (width, length, color, alpha) => {
      const x = random() * tile.width, y = random() * STREAK_PERIOD;
      paint.lineWidth = width; paint.lineCap = 'round';
      for (const offset of [0, -STREAK_PERIOD]) {
        const gradient = paint.createLinearGradient(0, y + offset, 0, y + offset + length);
        gradient.addColorStop(0, `rgba(${color},0)`);
        gradient.addColorStop(.45, `rgba(${color},${alpha})`);
        gradient.addColorStop(1, `rgba(${color},0)`);
        paint.strokeStyle = gradient;
        paint.beginPath(); paint.moveTo(x, y + offset); paint.lineTo(x, y + offset + length); paint.stroke();
      }
    };
    // Broad sheets and shadows read even when the falls are small on screen.
    for (let i = 0; i < 60; i++) streak(5 + random() * 7, 40 + random() * 60, '70,150,215', .28 + random() * .2);
    for (let i = 0; i < 80; i++) streak(4 + random() * 7, 40 + random() * 70, '255,255,255', .3 + random() * .3);
    for (let i = 0; i < 300; i++) streak(1 + random() * 1.8, 14 + random() * 46, '255,255,255', .4 + random() * .55);
    return tile;
  }
  // A straight, vertical curtain of water laid over the painted (arced) falls.
  const SHEET = { left: 98, right: 198, top: 12, bottom: 214 };
  function straightSheet() {
    const W = FALLS.width, H = FALLS.height;
    const base = document.createElement('canvas'); base.width = W; base.height = H;
    const p = base.getContext('2d');
    const across = p.createLinearGradient(SHEET.left, 0, SHEET.right, 0);
    across.addColorStop(0, 'rgb(120,190,232)'); across.addColorStop(.22, 'rgb(196,232,250)');
    across.addColorStop(.55, 'rgb(236,248,255)'); across.addColorStop(.85, 'rgb(170,218,245)');
    across.addColorStop(1, 'rgb(110,180,226)');
    p.fillStyle = across; p.fillRect(0, 0, W, H);
    let seed = 19;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    // Fixed vertical bands give the curtain body; moving streaks run over them.
    for (let i = 0; i < 46; i++) {
      const x = SHEET.left + random() * (SHEET.right - SHEET.left), w = 1 + random() * 5;
      p.fillStyle = random() < .5 ? `rgba(255,255,255,${.25 + random() * .35})` : `rgba(80,150,210,${.12 + random() * .18})`;
      p.fillRect(x, 0, w, H);
    }
    // The lip where the water rolls over the edge.
    const lip = p.createLinearGradient(0, SHEET.top, 0, SHEET.top + 14);
    lip.addColorStop(0, 'rgba(255,255,255,.95)'); lip.addColorStop(1, 'rgba(255,255,255,0)');
    p.fillStyle = lip; p.fillRect(0, SHEET.top, W, 14);
    const mask = document.createElement('canvas'); mask.width = W; mask.height = H;
    const m = mask.getContext('2d');
    // Organic outline: a rounded lip at the top, edges that wander a little and
    // flare gently as the water spreads on the way down.
    const wander = (y, k) => Math.sin(y * .09 + k) * 1.6 + Math.sin(y * .23 + k * 2.1) * .9;
    const edge = (y, side) => {
      const t = Math.max(0, (y - SHEET.top) / (SHEET.bottom - SHEET.top));
      const flare = Math.pow(t, 1.4);
      return side < 0 ? 112 - flare * 13 + wander(y, 1) + (t < .08 ? (1 - t / .08) * 8 : 0)
                      : 190 + flare * 7 + wander(y, 4) - (t < .08 ? (1 - t / .08) * 6 : 0);
    };
    const outline = (inset) => {
      m.beginPath();
      m.moveTo(edge(SHEET.top + 6, -1) + inset, SHEET.top + 6);
      m.quadraticCurveTo(150, SHEET.top - 4 + inset, edge(SHEET.top + 6, 1) - inset, SHEET.top + 6);
      for (let y = SHEET.top + 6; y <= SHEET.bottom; y += 3) m.lineTo(edge(y, 1) - inset, y);
      for (let y = SHEET.bottom; y >= SHEET.top + 6; y -= 3) m.lineTo(edge(y, -1) + inset, y);
      m.closePath(); m.fill();
    };
    for (let k = 0; k < 5; k++) { m.fillStyle = `rgba(0,0,0,${k === 4 ? .9 : .2})`; outline(k); }
    m.globalCompositeOperation = 'destination-in';
    const ends = m.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
    ends.addColorStop(0, '#000'); ends.addColorStop(.84, '#000'); ends.addColorStop(1, 'rgba(0,0,0,0)');
    m.fillStyle = ends; m.fillRect(0, 0, W, H);
    return { base, mask };
  }
  function prepareAmbient(assets) {
    const layer = (width, height) => {
      const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      return canvas;
    };
    assets.ambient = {
      sky: layer(BACKDROP.width, assets.clouds.naturalHeight),
      falls: layer(FALLS.width, FALLS.height),
      splash: layer(FALLS.width, FALLS.height),
      streaks: streakTexture(),
      sheet: straightSheet()
    };
  }
  function drawAmbient(ctx, assets, sx, sy, seconds) {
    const { sky, falls, splash, streaks, sheet } = assets.ambient;
    // Clouds drift right and wrap; the weight mask keeps them above the hills.
    ctx.drawImage(assets.skyClean, 0, 0, BACKDROP.width * sx, assets.skyClean.naturalHeight * sy);
    const paint = sky.getContext('2d');
    paint.globalCompositeOperation = 'source-over';
    paint.clearRect(0, 0, sky.width, sky.height);
    const drift = (seconds * 7) % BACKDROP.width;
    paint.drawImage(assets.clouds, drift, 0);
    paint.drawImage(assets.clouds, drift - BACKDROP.width, 0);
    paint.globalCompositeOperation = 'destination-in';
    paint.drawImage(assets.skyWeight, 0, 0);
    ctx.drawImage(sky, 0, 0, sky.width * sx, sky.height * sy);

    // Falling water: two layers of streaks pour down inside the painted sheet only.
    const water = falls.getContext('2d');
    water.globalCompositeOperation = 'source-over';
    water.clearRect(0, 0, falls.width, falls.height);
    water.drawImage(sheet.base, 0, 0);
    for (const [speed, alpha, shift] of [[105, .65, 64], [160, 1, 0]]) {
      water.globalAlpha = alpha;
      const fall = (seconds * speed + shift) % STREAK_PERIOD;
      for (let y = fall - STREAK_PERIOD; y < falls.height; y += STREAK_PERIOD) water.drawImage(streaks, 0, y);
    }
    water.globalAlpha = 1;
    water.globalCompositeOperation = 'destination-in';
    water.drawImage(sheet.mask, 0, 0);
    ctx.save();
    ctx.drawImage(falls, FALLS.x * sx, FALLS.y * sy, falls.width * sx, falls.height * sy);

    // White water churns where it lands.
    const mist = splash.getContext('2d');
    mist.globalCompositeOperation = 'source-over';
    mist.clearRect(0, 0, splash.width, splash.height);
    for (let i = 0; i < 22; i++) {
      const life = (seconds * .9 + hash(i + 40)) % 1;
      const x = 60 + hash(i + 3) * 150, y = 212 - life * 40 - hash(i + 9) * 8;
      const radius = 8 + life * 18;
      const puff = mist.createRadialGradient(x, y, 0, x, y, radius);
      puff.addColorStop(0, `rgba(255,255,255,${.9 * Math.sin(Math.PI * life)})`);
      puff.addColorStop(1, 'rgba(255,255,255,0)');
      mist.fillStyle = puff; mist.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    mist.globalCompositeOperation = 'destination-in';
    mist.drawImage(assets.splashMask, 0, 0);
    ctx.drawImage(splash, FALLS.x * sx, FALLS.y * sy, splash.width * sx, splash.height * sy);

    // Soft mist rises from the pool and drifts beyond the painted spray.
    const base = { x: 1318, y: 690 };
    const veil = (x, y, rx, ry, alpha) => {
      ctx.save(); ctx.translate(x * sx, y * sy); ctx.scale(sx * rx, sy * ry);
      const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      cloud.addColorStop(0, `rgba(250,253,255,${alpha})`);
      cloud.addColorStop(1, 'rgba(250,253,255,0)');
      ctx.fillStyle = cloud; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    veil(base.x, base.y - 6, 120, 26, .32 + Math.sin(seconds * 1.3) * .06);
    for (let i = 0; i < 16; i++) {
      const life = (seconds * .28 + hash(i + 70)) % 1;
      const x = base.x - 85 + hash(i + 71) * 170 + (life * 26 + Math.sin(seconds * .8 + i) * 6) * (hash(i + 72) < .5 ? -1 : 1);
      const y = base.y + 6 - life * 70;
      const r = 14 + life * 34;
      veil(x, y, r, r * .72, .42 * Math.sin(Math.PI * life));
    }
    ctx.restore();
  }

  async function load() {
    const entries = await Promise.all(Object.entries(files).map(async ([key, name]) => {
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error('Could not load ' + name));
        image.src = (global.DG_ASSETS && global.DG_ASSETS['img/ch_' + name + '.webp']) || 'img/ch_' + name + '.webp?v=1';
      });
      return [key, image];
    }));
    const assets = Object.fromEntries(entries);
    HurdleTerrain.prepare(assets.terrain);
    prepareAmbient(assets);
    // Pre-shrink the lamppost in clean halving steps, so it is always drawn
    // from a size close to its size on screen (much crisper than one big jump).
    const levels = [assets.post];
    for (let source = assets.post, w = source.naturalWidth, h = source.naturalHeight; w > 40;) {
      w = Math.round(w / 2); h = Math.round(h / 2);
      const level = document.createElement('canvas'); level.width = w; level.height = h;
      const brush = level.getContext('2d'); brush.imageSmoothingQuality = 'high';
      brush.drawImage(source, 0, 0, w, h);
      levels.push(level); source = level;
    }
    assets.postLevels = levels;
    return assets;
  }

  function draw(ctx, w, h, g, assets, { idle = false, type = 'bao', time = g.t, pet = null } = {}) {
    const { horizon, laneWidth: unit, project } = camera(w, h);
    const polygon = (color, ...points) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
      ctx.closePath();
      ctx.fill();
    };
    const strip = (color, x1, x2, z1, z2) =>
      polygon(color, project(x1, z1), project(x2, z1), project(x2, z2), project(x1, z2));

    // The painted valley is composed for this vanishing point. Runtime road,
    // fencing and props remain independently projected and fully playable.
    const landscape = assets.horizon;
    const fieldY = project(0, far).y;
    const backgroundHeight = fieldY / .693;
    ctx.drawImage(landscape, 0, 0, w, backgroundHeight);
    drawAmbient(ctx, assets, w / BACKDROP.width, backgroundHeight / BACKDROP.height, performance.now() / 1000);

    HurdleTerrain.draw(ctx, w, h, g, assets.terrain, camera(w, h));
    const travel = g.run;

    const objects = [];
    // Distant props fade in out of the painting instead of popping into view.
    const at = (z, render, fade = [5.6, far]) => { if (z >= near && z <= far) objects.push({ z, render, fade }); };
    function paint(image, p, width, flip = false, stature = 1, anchorX = .5, anchorY = 1) {
      const height = width * (image.naturalHeight || image.height) / (image.naturalWidth || image.width) * stature;
      ctx.save(); ctx.translate(p.x, p.y);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(image, -width * anchorX, -height * anchorY, width, height);
      ctx.restore(); return height;
    }
    function shadeAt(p, rx, ry, opacity = .21) {
      // A soft penumbra with a small dark contact core, lit from upper left.
      const x = p.x + unit * rx * p.scale * .18;
      const y = p.y + unit * ry * p.scale * .12;
      const radiusX = unit * rx * p.scale;
      const radiusY = unit * ry * p.scale;
      ctx.save(); ctx.globalAlpha *= opacity;
      ctx.drawImage(shadowImage(), x - radiusX, y - radiusY, radiusX * 2, radiusY * 2);
      ctx.restore();
    }

    // Occasional wildflower clumps (poppies, meadow grass) and a few of the old flower mounds.
    const tallPlants = [assets.plantPoppy];
    const verges = [assets.vergeA, assets.vergeB, assets.vergeC];
    const plantStep = .115;
    for (let station = Math.floor((travel + near) / plantStep); station <= Math.ceil((travel + 4.6) / plantStep); station++) {
      const z = station * plantStep - travel;
      for (const side of [-1, 1]) {
        const seed = station * 29 + side * 311;
        const plantFade = [3.4, 4.6];
        if (hash(seed + 21) >= .07 && hash(seed + 31) < .06) at(z, () => {
          // An old flower mound, used sparingly.
          const p = project(side * (1.91 + hash(seed) * .12), z);
          shadeAt(p, .44, .07, .20);
          paint(verges[Math.floor(hash(seed + 33) * verges.length)], p, unit * p.scale * (.77 + hash(seed + 12) * .33), side < 0, 1, .5, .94);
        }, plantFade);
        if (hash(seed + 21) < .07) at(z, () => {
          const meadow = hash(seed + 1) < .45;
          const x = side * (meadow ? 2.25 + hash(seed) * .2 : 2.05 + hash(seed) * .12);
          const p = project(x, z);
          if (meadow) {
            shadeAt(p, .55, .06, .16);
            paint(assets.plantMeadow, p, unit * p.scale * (1.6 + hash(seed + 12) * .5), hash(seed + 5) < .5, 1, .5, .96);
          } else {
            shadeAt(p, .2, .05, .18);
            const image = tallPlants[Math.floor(hash(seed + 3) * tallPlants.length)];
            paint(image, p, unit * p.scale * (.56 + hash(seed + 12) * .14), hash(seed + 5) < .5, 1, .5, .98);
          }
        }, plantFade);
        if (hash(seed + 8) < .045) {
          const depth = z + .042;
          at(depth, () => {
            const p = project(side * (2.7 + hash(seed + 6) * 1.5), depth);
            const meadow = hash(seed + 4) < .5;
            shadeAt(p, meadow ? .7 : .3, .08, .14);
            paint(meadow ? assets.plantMeadow : tallPlants[Math.floor(hash(seed + 2) * tallPlants.length)], p,
              unit * p.scale * (meadow ? 2.2 + hash(seed + 2) * .7 : .7 + hash(seed + 7) * .2), hash(seed + 9) < .5, 1, .5, .97);
          }, plantFade);
        }
      }
    }

    // Large, sparse trees frame the course. They are purpose-painted for this
    // scene; the small repeating fruit-tree sprites are no longer loaded.
    const treeStep = 2.9;
    const treeKinds = [
      { image: 'treeA', width: 4.6, anchor: .49 }, { image: 'treeB', width: 4.6, anchor: .40 },
      { image: 'treeSakura', width: 3.9, anchor: .47 }, { image: 'treeMaple', width: 3.9, anchor: .475 }];
    for (let station = Math.floor((travel + near - .7) / treeStep); station <= Math.ceil((travel + far) / treeStep); station++) {
      for (const side of [-1, 1]) {
        const z = station * treeStep + (side > 0 ? 1.45 : .2) - travel;
        const seed = station * 23 + side * 517;
        const kind = treeKinds[Math.floor(hash(seed) * treeKinds.length)];
        const x = side * (4.1 + hash(seed + 10) * .9);
        at(z, () => {
          const p = project(x, z);
          shadeAt(p, 1.25, .24, .24);
          paint(assets[kind.image], p, unit * p.scale * (kind.width + hash(seed + 3) * .6),
            side > 0, 1, kind.anchor, .98);
        }, [4.8, far]);
      }
    }

    // Lantern posts stand along the verge, alternating sides.
    const lanternStep = 1.92; // half as many posts as before
    for (let station = Math.floor((travel + near) / lanternStep); station <= Math.floor((travel + far) / lanternStep) + 1; station++) {
      for (const side of [-1, 1]) {
        const z = station * lanternStep - (side > 0 ? lanternStep / 2 : 0) - travel;
        at(z, () => {
          const p = project(side * 2.05, z);
          const flip = side > 0;
          const width = unit * p.scale * .8;
          const height = width * assets.post.naturalHeight / assets.post.naturalWidth;
          // Cast shadow: the post's silhouette laid across the ground, away from the sun.
          ctx.save(); ctx.translate(p.x, p.y);
          ctx.transform(1, 0, -.8, .26, 0, 0);
          if (flip) ctx.scale(-1, 1);
          ctx.globalAlpha *= .62;
          const sw = width * 1.2133, sh = height * 1.0781;
          ctx.drawImage(assets.postShadow, -width * .436 - width * 0.1067, -height * .995 - height * 0.0391, sw, sh);
          ctx.restore();
          shadeAt(project(side * 2.05 + .1, z - .01), .34, .09, .42);
          // Sprite foot is off center; flip around that foot, never its box.
          const device = width * ctx.getTransform().a;
          const image = assets.postLevels.reduce((best, level) => (level.width || level.naturalWidth) >= device ? level : best);
          ctx.save(); ctx.imageSmoothingQuality = 'high';
          paint(image, p, width, flip, 1, .436, .995);
          ctx.restore();
        });
      }
    }

    function butterfly(o) {
      const ground = project(o.lf - 1, o.z);
      shadeAt(ground, .10, .035, .13);
      const anchor = project(o.lf - 1 + Math.sin(time * 5 + o.ph) * .06, o.z, o.high ? 1.23 : .62);
      const u = unit * anchor.scale;
      ctx.save();
      ctx.translate(anchor.x, anchor.y);
      ctx.scale(u / 45, u / 45);
      ctx.fillStyle = 'rgba(255,248,208,.48)';
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
      const flap = .45 + Math.abs(Math.sin(time * 18 + o.ph)) * .55;
      ctx.fillStyle = o.hue;
      ctx.strokeStyle = '#713c62';
      ctx.lineWidth = .9;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side * flap, 1);
        ctx.beginPath();
        ctx.ellipse(5, -3, 5, 4, -.52, 0, TAU);
        ctx.ellipse(4, 3, 4, 3, .34, 0, TAU);
        ctx.fill(); ctx.stroke(); ctx.restore();
      }
      ctx.fillStyle = '#713c62';
      ctx.beginPath(); ctx.ellipse(0, 0, 1.1, 4, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }

    // A blocking hop: rises to meet a jumping player, then lands again.
    function blockHop(o, u) {
      if (o.blockT == null) return 0;
      const k = (time - o.blockT) / .5;
      return k >= 0 && k < 1 ? Math.sin(Math.PI * k) * u * 1.15 : 0;
    }

    // Two regular-size dumplings stand in the outer lanes holding a rope
    // across the middle lane: get to the middle, then jump or slide.
    function ropeHolders(o, p, u) {
      const high = o.need === 'slide';
      const reach = .6;
      const height = high ? 1.0 : .4;
      const sway = Math.sin(time * 3 + o.ph) * .02;
      const since = o.clearT ?? o.thudT;
      const twang = since == null ? 0 : Math.sin((time - since) * 26) * Math.max(0, .5 - (time - since)) * .25;
      const sag = .07 + twang;
      const point = (x) => {
        const k = x / reach;
        return project(x, o.z, height + sway * k - sag * (1 - k * k));
      };
      const ends = [point(-reach), point(reach)];
      const size = unit * p.scale * .81;
      for (const side of [-1, 1]) {
        const foot = project(side, o.z);
        shadeAt(foot, .43, .09);
        const bob = o.blockSide === side ? Math.max(blockHop(o, unit * p.scale), 0)
          : Math.abs(Math.sin(time * 4 + side + o.ph)) * size * .05;
        DG.draw.dumpling(ctx, { type: o.kinds[side < 0 ? 0 : 1], x: foot.x, y: foot.y, t: time,
          size, shadow: false, mood: 'joy', flip: side > 0, hop: bob });
        if (high) {
          // Arm stretched up to hold the rope overhead.
          const shoulder = project(side * .72, o.z, .42);
          const paw = ends[side < 0 ? 0 : 1];
          ctx.save(); ctx.lineCap = 'round';
          ctx.strokeStyle = '#a0734a'; ctx.lineWidth = Math.max(2, u * .12);
          ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y - bob); ctx.lineTo(paw.x, paw.y); ctx.stroke();
          ctx.strokeStyle = '#fff4df'; ctx.lineWidth = Math.max(1, u * .085);
          ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y - bob); ctx.lineTo(paw.x, paw.y); ctx.stroke();
          ctx.restore();
        }
      }
      const points = [];
      for (let i = 0; i <= 12; i++) points.push(point(-reach + i * reach * 2 / 12));
      const width = Math.max(2.2, u * .1);
      const trace = () => { ctx.beginPath(); points.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); };
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#5e3412'; ctx.lineWidth = width * 1.5; trace(); ctx.stroke();
      ctx.strokeStyle = '#d9a25a'; ctx.lineWidth = width; trace(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,233,180,.85)'; ctx.lineWidth = width * .35;
      ctx.setLineDash([width * .9, width * 1.1]); trace(); ctx.stroke(); ctx.setLineDash([]);
      for (const end of ends) {
        ctx.fillStyle = '#fff4df'; ctx.strokeStyle = '#a0734a'; ctx.lineWidth = Math.max(1, u * .03);
        ctx.beginPath(); ctx.ellipse(end.x, end.y, u * .09, u * .075, 0, 0, TAU); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    // A giant dumpling fills two lanes; dodge into the free one.
    function giant(o, u) {
      const foot = project(o.lf - .5, o.z);
      const size = unit * foot.scale * 1.85;
      const jitter = o.thudT == null ? 0 : Math.sin((time - o.thudT) * 50) *
        Math.max(0, .3 - (time - o.thudT)) * size * .06;
      shadeAt(foot, 1.05, .17, .32);
      DG.draw.dumpling(ctx, { type: o.kind, x: foot.x + jitter, y: foot.y, t: time, size,
        shadow: false, mood: 'joy', squash: Math.sin(time * 3 + o.ph) * .025 });
    }

    // A dumpling floating on a column of steam at head height: slide under it.
    function flyer(o, p, u) {
      if (!o.kind) {
        o.kind = ['bao', 'soup', 'gyoza'][Math.floor(Math.random() * 3)]; o.ph = Math.random() * 6;
        g.flyCount = (g.flyCount || 0) + 1;
        o.say = g.flyCount % 2 ? 'Wee... I\'m flying!' : 'I\'m a flying talking dumpling.';
      }
      const bob = (Math.sin(time * 2.4 + o.ph) * .07 + Math.sin(time * 5.3 + o.ph * 2) * .015) * u;
      const lift = u * .8 + bob;
      shadeAt(p, .34 - bob / u * .8, .07, .16 - bob / u * .6);
      const size = u * .82;
      // Levitating wobble: a slow tilt and sway about its middle, on top of the bob.
      const tilt = Math.sin(time * 1.9 + o.ph) * .13 + Math.sin(time * 4.7 + o.ph * 3) * .03;
      const sway = Math.sin(time * 1.3 + o.ph * 1.7) * u * .05;
      const pivotY = p.y - lift - size * .45;
      ctx.save();
      ctx.translate(p.x + sway, pivotY); ctx.rotate(tilt); ctx.translate(-p.x, -pivotY);
      DG.draw.dumpling(ctx, { type: o.kind, x: p.x, y: p.y, t: time, size, shadow: false,
        mood: 'joy', hop: lift, squash: Math.sin(time * 2.4 + o.ph + 1.2) * .025 });
      ctx.restore();
      // Speech bubble, once it's close enough to read.
      const font = Math.min(u * .16, 17);
      const show = Math.min(1, (o.z - .02) / .12);
      if (font < 6 || show <= 0) return;
      const text = o.say;
      ctx.save(); ctx.globalAlpha *= show;
      ctx.font = `800 ${font}px system-ui, -apple-system, sans-serif`;
      const w = ctx.measureText(text).width + font * 1.2, h = font * 1.75;
      const bx = p.x - w * .22, by = p.y - lift - size * 1.02 - h;
      const r = h / 2;
      ctx.beginPath();
      ctx.moveTo(bx + r, by); ctx.lineTo(bx + w - r, by); ctx.arc(bx + w - r, by + r, r, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(bx + w * .32, by + h); ctx.lineTo(bx + w * .16, by + h + font * .6); ctx.lineTo(bx + w * .2, by + h);
      ctx.lineTo(bx + r, by + h); ctx.arc(bx + r, by + r, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
      ctx.fillStyle = 'rgba(255,250,240,.96)'; ctx.fill();
      ctx.lineWidth = Math.max(1, font * .12); ctx.strokeStyle = '#7a4a2c'; ctx.stroke();
      ctx.fillStyle = '#5b3420'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + w / 2, by + h / 2 + font * .04);
      ctx.restore();
    }

    for (const o of g.obs) {
      at(o.z, () => {
        if (o.type === 'fly') { butterfly(o); return; }
        const p = project(o.lf - 1, o.z);
        const u = unit * p.scale;
        if (o.type === 'rope') { ropeHolders(o, p, u); return; }
        if (o.type === 'giant') { giant(o, u); return; }
        if (o.type === 'flyer') { flyer(o, p, u); return; }
        shadeAt(p, .43, .09);
        if (o.type === 'rival') {
          const phase = (g.t - o.hopT) / .38;
          DG.draw.dumpling(ctx, { type: o.kind, x: p.x, y: p.y, t: time,
            size: u * .81, shadow: false, mood: 'joy',
            hop: Math.max(phase >= 0 && phase < 1 ? Math.sin(Math.PI * phase) * u * .54 : 0, blockHop(o, u)) });
          return;
        }
        const gate = HurdleCourse.action[o.type] === 'slide';
        const width = u * (gate ? 1.04 : ({ wall: .68, chop: .82, puddle: .92 })[o.type] || .88);
        const jitter = o.thudT == null ? 0 : Math.sin((time - o.thudT) * 65) *
          Math.max(0, .3 - (time - o.thudT)) * u * .19;
        const wobble = o.clearT == null ? 0 : Math.sin((time - o.clearT) * 30) *
          Math.max(0, .45 - (time - o.clearT)) * u * .07;
        paint(assets[sprite[o.type]], { x: p.x + jitter + wobble, y: p.y }, width);
      }, [HurdleCourse.ahead - .25, HurdleCourse.ahead + .01]);
    }

    if (g.finishZ !== null) {
      // The finish line is painted on the road: drawn with the ground, under everyone.
      const z = g.finishZ;
      if (z + .058 > near && z < far) {
        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 12; col++) {
            strip((row + col) % 2 ? '#75413d' : '#fff1d7',
              -edge + col * edge / 6, -edge + (col + 1) * edge / 6,
              Math.max(near, z + row * .029), Math.max(near, z + (row + 1) * .029));
          }
        }
      }
    }

    at(0, () => {
      const p = project(g.lx - 1, 0);
      const jumping = g.jumpT >= 0;
      const sliding = g.slideT >= 0;
      const lift = jumping ? Math.sin(Math.PI * g.jumpT / HurdleCourse.jumpDuration) * 1.17 : 0;
      const upper = project(g.lx - 1, 0, lift);
      shadeAt(p, .44 - lift * .10, .085 - lift * .025);
      // Duck: a quick squat with a little bounce, a low rounded crouch, then a
      // springy pop back up. Scaled about the feet so it stays on the ground.
      let squatX = 0, squatY = 0;
      if (sliding) {
        const k = g.slideT / HurdleCourse.slideDuration;
        const ease = (x) => x * x * (3 - 2 * x);
        const amount = ease(Math.min(1, k / .12)) * ease(Math.min(1, (1 - k) / .2));
        const bounce = k < .3 ? Math.sin(Math.PI * k / .3) * .07 : 0;
        const spring = k > .8 ? Math.sin(Math.PI * (k - .8) / .2) * .1 : 0;
        squatY = .36 * amount + bounce - spring;
        squatX = .12 * amount + bounce * .6 - spring * .5;
        // Dust kicked out from both sides of the feet.
        const fade = Math.min(1, (1 - k) / .3);
        for (let i = 0; i < 6; i++) {
          const life = (k * 2.2 + i / 6) % 1, side = i % 2 ? 1 : -1;
          const dx = side * unit * (.4 + life * .4), dy = -unit * (.03 + life * .14);
          const r = unit * (.07 + life * .12);
          ctx.fillStyle = `rgba(255,240,214,${.75 * (1 - life) * fade})`;
          ctx.beginPath(); ctx.arc(upper.x + dx, upper.y + dy, r, 0, TAU); ctx.fill();
        }
      }
      if (g.inv > 0 && Math.sin(time * 32) > .35) ctx.globalAlpha = .44;
      ctx.save();
      ctx.translate(upper.x, upper.y); ctx.scale(1 + squatX, 1 - squatY); ctx.translate(-upper.x, -upper.y);
      DG.draw.dumpling(ctx, Object.assign({ type }, pet, { x: upper.x, y: upper.y, size: unit * .92, t: time,
        back: true, run: idle || jumping || sliding ? null : time * 15,
        shadow: false, mood: g.stumble > 0 ? 'dizzy' : jumping || sliding ? 'joy' : 'happy',
        rot: (g.lx - g.lane) * .24 + (idle ? 0 : Math.sin(time * 14) * .04) }));
      ctx.restore();
      ctx.globalAlpha = 1;
    });

    objects.sort((a, b) => b.z - a.z).forEach((object) => {
      const [from, to] = object.fade;
      const k = Math.min(1, Math.max(0, (object.z - from) / (to - from)));
      const opacity = 1 - k * k * (3 - 2 * k);
      if (opacity <= .01) return;
      ctx.globalAlpha = opacity;
      object.render();
      ctx.globalAlpha = 1;
    });

  }
  global.HurdleScene = { camera, load, draw };
})(globalThis);
