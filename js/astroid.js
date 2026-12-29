/* ==========================================================================
   ClearSpring Research Lab V3 — 110,000-Particle WebGL Hyperbolic Astroid
   --------------------------------------------------------------------------
   Exact 3D Hyperbolic Astroid: |x|^(2/3) + |y|^(2/3) + |z|^(2/3) = 1
     x = cos^3(u) cos^3(v),  y = sin^3(u) cos^3(v),  z = sin^3(v)
   Morphs seamlessly on scroll & hover/click across 4 mathematical objects:
     01 astroid  : 3D Hyperbolic Astroid + Tilted Astrolabe Horizon Ring
     02 tensor   : 3D Bilinear Tensor-Rank Crystal (Structured FMM)
     03 register : 256-Bit SIMD Vector Lanes & 0x70 Saturating Waveguide
     04 subspace : Orthogonal Rank-16 Hyperplanes + Fork-on-Fail Core
   ========================================================================== */
(() => {
  'use strict';

  /* ---------------- Minimal Chrome ---------------- */
  const root = document.documentElement;
  const header = document.querySelector('header');
  const menuBtn = document.getElementById('menu-btn');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 860px)');

  menuBtn?.addEventListener('click', () => {
    const open = header.classList.toggle('open');
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  });

  let lastY = scrollY, tick = 0;
  function onScrollChrome() {
    tick = 0;
    const y = Math.max(0, scrollY), dy = y - lastY;
    root.classList.toggle('head-solid', y > 10);
    if (header?.classList.contains('open') || y < 68) {
      root.classList.remove('head-hidden'); lastY = y;
    } else if (dy > 10) {
      root.classList.add('head-hidden'); lastY = y;
    } else if (dy < -4) {
      root.classList.remove('head-hidden'); lastY = y;
    }
  }
  addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(onScrollChrome); }, { passive: true });
  onScrollChrome();

  // Copy buttons
  document.addEventListener('click', async e => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    const orig = btn.dataset.orig || btn.textContent;
    btn.dataset.orig = orig;
    try { await navigator.clipboard.writeText(btn.dataset.copy); btn.textContent = 'Copied'; }
    catch { btn.textContent = 'Copy'; }
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.textContent = orig; }, 1500);
  });

  // Tab groups & filter tables
  for (const g of document.querySelectorAll('[data-tabs]')) {
    const tabs = [...g.querySelectorAll('[role="tab"]')];
    const panels = [...g.querySelectorAll('[role="tabpanel"]')];
    tabs.forEach(t => t.addEventListener('click', () => {
      const id = t.dataset.tab;
      tabs.forEach(x => x.setAttribute('aria-selected', String(x.dataset.tab === id)));
      panels.forEach(p => { p.hidden = p.dataset.panel !== id; });
    }));
  }
  for (const g of document.querySelectorAll('[data-filter-group]')) {
    const btns = [...g.querySelectorAll('[data-filter]')];
    const rows = [...g.querySelectorAll('[data-cat]')];
    btns.forEach(b => b.addEventListener('click', () => {
      const f = b.dataset.filter;
      btns.forEach(x => x.setAttribute('aria-selected', String(x === b)));
      rows.forEach(r => {
        const cats = (r.dataset.cat || '').split(/\s+/);
        r.hidden = f !== 'all' && !cats.includes(f);
      });
    }));
  }

  /* ---------------- Deterministic PRNG ---------------- */
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  }

  /* ---------------- 4 Pure Mathematical Point-Cloud Shapes ---------------- */
  const cache = new Map();
  function sampleShape(name, count) {
    const key = name + ':' + count;
    if (cache.has(key)) return cache.get(key);
    const pts = new Float32Array(count * 4);
    const rand = makeRng(name.split('').reduce((h, c) => (h * 37 + c.charCodeAt(0)) | 0, 5381));
    const tau = Math.PI * 2;

    for (let i = 0; i < pts.length; i += 4) {
      const u = rand(), v = rand(), w = rand();
      let x = 0, y = 0, z = 0, warm = 0.08;

      if (name === 'astroid') {
        // Exact 3D Hyperbolic Astroid: |x|^(2/3) + |y|^(2/3) + |z|^(2/3) = 1
        if (u < 0.87) {
          // Structured meridian + latitude filaments on the 8 concave hyperbolic sails
          const isMeridian = v < 0.72;
          let lon, lat;
          if (isMeridian) {
            const m = Math.floor(rand() * 48);
            lon = (m / 48) * tau + (rand() - 0.5) * 0.012;
            lat = (rand() - 0.5) * Math.PI;
            warm = (m % 12 === 0) ? 0.96 : 0.14;
          } else {
            const ring = Math.floor(rand() * 14) + 1;
            lat = -Math.PI * 0.44 + (ring / 15) * Math.PI * 0.88 + (rand() - 0.5) * 0.01;
            lon = rand() * tau;
            warm = (ring === 7) ? 0.92 : 0.08;
          }
          const cu = Math.cos(lon), su = Math.sin(lon);
          const cv = Math.cos(lat), sv = Math.sin(lat);
          const cv3 = cv * cv * cv;
          x = (cu * cu * cu) * cv3;
          y = (su * su * su) * cv3;
          z = sv * sv * sv;
        } else {
          // Delicate tilted astrolabe equatorial ring
          const a = rand() * tau;
          const r = 0.96 + (w - 0.5) * 0.018;
          const rx = r * Math.cos(a), ry = r * Math.sin(a), rz = (v - 0.5) * 0.012;
          // Tilt around X & Y
          const cx = Math.cos(1.18), sx = Math.sin(1.18);
          const y1 = ry * cx - rz * sx, z1 = ry * sx + rz * cx;
          const cy = Math.cos(-0.42), sy = Math.sin(-0.42);
          x = rx * cy + z1 * sy; y = y1; z = -rx * sy + z1 * cy;
          warm = 0.85;
        }
      } else if (name === 'tensor') {
        // 3D Bilinear Tensor-Rank Crystal (6x6x6 structured FMM rank-71 decomposition lattice)
        if (u < 0.52) {
          // Structured symmetric/skew triangular slices inside a crystal cube
          const gx = Math.floor(rand() * 6);
          const gy = Math.floor(rand() * 6);
          const gz = Math.floor(rand() * 6);
          const active = (gx >= gy) || (gy === gz);
          const s = 0.25;
          x = (gx - 2.5) * s + (v - 0.5) * 0.045;
          y = (gy - 2.5) * s + (w - 0.5) * 0.045;
          z = (gz - 2.5) * s + (rand() - 0.5) * 0.045;
          warm = active ? 0.92 : 0.12;
        } else if (u < 0.88) {
          // Crisp cube wireframe axes & diagonal rank-1 contraction filaments
          const axis = Math.floor(rand() * 3);
          const c1 = (Math.floor(rand() * 6) - 2.5) * 0.25;
          const c2 = (Math.floor(rand() * 6) - 2.5) * 0.25;
          const span = (v - 0.5) * 1.25;
          if (axis === 0) { x = span; y = c1; z = c2; }
          else if (axis === 1) { x = c1; y = span; z = c2; }
          else { x = c1; y = c2; z = span; }
          warm = (Math.abs(c1) > 0.5 && Math.abs(c2) > 0.5) ? 0.88 : 0.10;
        } else {
          // Outer bounding symmetry ring
          const a = rand() * tau;
          x = 0.94 * Math.cos(a); y = 0.94 * Math.sin(a); z = 0;
          warm = 0.65;
        }
      } else if (name === 'register') {
        // 256-Bit SIMD Vector Register Lanes & 0x70 Saturating-Window Waveguide
        const lane = Math.floor(rand() * 8); // 8 x 32-bit AVX2 lanes
        const ly = (lane - 3.5) * 0.19;
        if (u < 0.66) {
          // 8 parallel horizontal silicon waveguide rails with 16-entry LUT windows
          const xSpan = (v - 0.5) * 1.55;
          const depth = (Math.floor(rand() * 4) - 1.5) * 0.22;
          const ripple = 0.03 * Math.sin(xSpan * 7.5 + lane * 0.9);
          x = xSpan;
          y = ly + ripple + (w - 0.5) * 0.02;
          z = depth + (rand() - 0.5) * 0.025;
          warm = (Math.abs(xSpan) < 0.28) ? 0.96 : 0.12;
        } else {
          // Vertical zero-shuffle transpose buses (vpshufb / AX8 8x4 alignment)
          const col = (Math.floor(rand() * 5) - 2) * 0.34;
          x = col + (v - 0.5) * 0.018;
          y = (w - 0.5) * 1.38;
          z = (Math.floor(rand() * 4) - 1.5) * 0.22;
          warm = (Math.abs(col) < 0.05) ? 0.92 : 0.22;
        }
      } else {
        // 'subspace': Orthogonal Rank-16 Weight Hyperplanes (B_k perp B_<k) + Fork-on-Fail Core
        if (u < 0.72) {
          const plane = Math.floor(rand() * 3); // 3 mutually perpendicular orthogonal planes
          const a1 = (v - 0.5) * 1.32;
          const a2 = (w - 0.5) * 1.32;
          // Crisp grid lines inside each orthogonal subspace plane
          const snap = rand() < 0.55;
          const q1 = snap ? (Math.round(a1 * 6) / 6) : a1;
          const q2 = snap ? a2 : (Math.round(a2 * 6) / 6);
          if (plane === 0) { x = q1; y = q2; z = 0; warm = 0.14; }
          else if (plane === 1) { x = q1; y = 0; z = q2; warm = 0.88; }
          else { x = 0; y = q1; z = q2; warm = 0.28; }
        } else {
          // Central convergent Gram-Schmidt inner sphere
          const th = rand() * tau, ph = Math.acos(2 * v - 1);
          const r = 0.32 + (w - 0.5) * 0.02;
          x = r * Math.sin(ph) * Math.cos(th);
          y = r * Math.cos(ph);
          z = r * Math.sin(ph) * Math.sin(th);
          warm = 0.96;
        }
      }

      pts[i] = x; pts[i + 1] = y; pts[i + 2] = z; pts[i + 3] = warm;
    }
    cache.set(key, pts);
    return pts;
  }

  /* ---------------- WebGL Shaders ---------------- */
  const VERT_SRC = `
precision highp float;
attribute vec4 seed, noise, shapeA, shapeB;
attribute float index;
uniform vec2 size, center, mouse, tail, ripA, ripB;
uniform float radius, stageY, stageRadius, scrollBlend, morph, time, ageA, ageB, hover, dpr, power, budget, waveSpeed;
varying vec4 vTint;
const float TAU = 6.28318530718;

float pulse(inout vec2 p, vec2 orig, float t, float k) {
  if (t > 1.9) return 0.0;
  vec2 d = p - orig;
  float len = length(d);
  float phase = (len - t * waveSpeed) / (86.0 * k);
  float crest = 1.0 - smoothstep(0.05, 1.0, abs(phase));
  float wake  = 1.0 - smoothstep(0.0, 1.4, abs(phase + 1.2));
  float env   = (1.0 - smoothstep(0.65, 1.75, t)) * smoothstep(0.0, 0.09, t);
  p += (d / max(18.0, len)) * env * (crest * 44.0 - wake * 13.0) * k;
  return env * (crest + 0.25 * wake);
}

void main() {
  float a = seed.x * TAU;
  float s = seed.z, shine = seed.w;
  float scatter = step(0.84, noise.z);

  // Morph smoothly between shapeA and shapeB with organic staggered dispersion
  float m = smoothstep(0.20 * noise.w, 0.80 + 0.20 * noise.w, morph);
  vec4 sh = mix(shapeA, shapeB, m);

  // Subtle breathing shimmer
  float sway = time * (0.7 + shine * 0.4) + a;
  sh.xyz += (0.003 + 0.012 * scatter) * vec3(sin(sway), cos(sway), sin(sway * 0.8));

  // Graceful 3D rotation
  float ry = 0.62 + time * 0.14;
  float rx = 0.44 + 0.08 * sin(time * 0.19);
  float cy = cos(ry), sy = sin(ry);
  float cx = cos(rx), sx = sin(rx);
  vec3 p3 = vec3(sh.x * cy + sh.z * sy, sh.y, -sh.x * sy + sh.z * cy);
  p3 = vec3(p3.x, p3.y * cx - p3.z * sx, p3.y * sx + p3.z * cx);

  float persp = 1.0 / (1.0 - p3.z * 0.24);
  vec2 xy = p3.xy * persp + m * (1.0 - m) * vec2(0.55 * sin(a), 0.42 * cos(a));

  // Interpolate anchor smoothly from Hero to Frontiers on scroll
  float sc = smoothstep(0.0, 1.0, scrollBlend);
  float curY = mix(center.y, stageY, sc);
  float curR = mix(radius, stageRadius, sc);
  vec2 at = vec2(center.x, curY) + xy * curR + noise.xy * 0.45;
  at.x += sc * (1.0 - sc) * radius * 0.35 * sin(a);

  // Tactile cursor swirl & click phase waves
  float k = clamp(curR / 345.0, 0.68, 1.38);
  float boost = 0.0;
  if (hover > 0.001) {
    vec2 diff = at - mouse;
    vec2 back = at - tail;
    float g1 = max(0.0, 1.0 - dot(diff, diff) / (42000.0 * k * k));
    float g2 = max(0.0, 1.0 - dot(back, back) / (56000.0 * k * k));
    boost = g1 * g1 * hover;
    at += boost * (diff * 0.78 + vec2(-diff.y, diff.x) * 0.28);
    at += g2 * g2 * hover * (vec2(-back.y, back.x) * 0.28 + back * 0.14);
  }
  boost += pulse(at, ripA, ageA, k);
  boost += pulse(at, ripB, ageB, k) * 0.65;

  float pix = (0.76 + 1.04 * s * s + boost * 0.80 + 0.82 * step(0.986, shine)) * dpr * k;
  vec2 ndc = 2.0 * at / size - 1.0;
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
  float diam = sqrt(4.1 + pix * pix);
  gl_PointSize = diam;

  // Monolithic alabaster-white & subtle warm palladium optical shading
  float depth = smoothstep(-0.85, 0.65, p3.z);
  float cusp = smoothstep(0.25, 0.95, length(sh.xyz));
  vec3 col = mix(vec3(0.96, 0.955, 0.94), vec3(0.90, 0.82, 0.68), clamp(sh.w, 0.0, 1.0));
  float light = (0.34 + 0.76 * depth) * (0.62 + 0.52 * cusp) * (0.48 + 0.56 * shine + boost * 0.6) * power;
  light *= 1.0 - smoothstep(0.93, 1.0, index / budget);
  vec2 edgeFade = smoothstep(vec2(0.0), vec2(36.0, 14.0), at) * smoothstep(vec2(0.0), vec2(36.0, 14.0), size - at);
  light *= edgeFade.x * edgeFade.y;
  vTint = vec4(col, 1.0) * (light * pix * pix / (diam * diam));
}
`;

  const FRAG_SRC = `
precision mediump float;
varying vec4 vTint;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float w = max(0.0, 1.0 - dot(p, p));
  gl_FragColor = vTint * (1.58 * w * w);
}
`;

  function createWebGL(canvas, gl) {
    const comp = (type, src) => {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, comp(gl.VERTEX_SHADER, VERT_SRC));
    gl.attachShader(pr, comp(gl.FRAGMENT_SHADER, FRAG_SRC));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);

    const cap = 105000;
    const seeds = new Float32Array(cap * 9);
    const rand = makeRng(314159);
    for (let i = 0; i < seeds.length; i += 9) {
      seeds[i] = rand(); seeds[i + 1] = rand(); seeds[i + 2] = rand(); seeds[i + 3] = rand();
      seeds[i + 4] = 1.6 * (rand() + rand() + rand() - 1.5);
      seeds[i + 5] = 1.6 * (rand() + rand() + rand() - 1.5);
      seeds[i + 6] = rand(); seeds[i + 7] = rand(); seeds[i + 8] = i / 9;
    }
    const sb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, sb);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    for (const [k, sz, off] of [['seed', 4, 0], ['noise', 4, 16], ['index', 1, 32]]) {
      const loc = gl.getAttribLocation(pr, k);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, sz, gl.FLOAT, false, 36, off);
    }

    const slots = ['shapeA', 'shapeB'].map(name => {
      const buf = gl.createBuffer(), loc = gl.getAttribLocation(pr, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
      return { buf, name: null };
    });

    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
    const u = {};
    ['size','center','mouse','tail','ripA','ripB','radius','stageY','stageRadius','scrollBlend','morph','time','ageA','ageB','hover','dpr','power','budget','waveSpeed']
      .forEach(k => { u[k] = gl.getUniformLocation(pr, k); });

    return {
      fast: true,
      resize(w, h, dpr, g) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(u.size, w, h); gl.uniform1f(u.dpr, dpr);
        gl.uniform2f(u.center, g.cx, g.cy); gl.uniform1f(u.radius, g.radius);
      },
      draw(q) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        for (let i = 0; i < 2; i++) {
          const target = i ? q.to : q.from;
          if (slots[i].name !== target) {
            gl.bindBuffer(gl.ARRAY_BUFFER, slots[i].buf);
            gl.bufferData(gl.ARRAY_BUFFER, sampleShape(target, cap), gl.STATIC_DRAW);
            slots[i].name = target;
          }
        }
        const count = Math.min(cap, Math.floor(q.count));
        gl.uniform1f(u.budget, count);
        gl.uniform1f(u.time, q.t);
        gl.uniform1f(u.scrollBlend, q.scrollBlend);
        gl.uniform1f(u.stageY, q.grid.stageY);
        gl.uniform1f(u.stageRadius, q.grid.stageRadius);
        gl.uniform1f(u.morph, q.morph);
        gl.uniform2f(u.mouse, q.x, q.y); gl.uniform2f(u.tail, q.tx, q.ty);
        gl.uniform2f(u.ripA, q.ox, q.oy); gl.uniform2f(u.ripB, q.ex, q.ey);
        gl.uniform1f(u.ageA, q.age); gl.uniform1f(u.ageB, q.echoAge);
        gl.uniform1f(u.hover, q.hover);
        gl.uniform1f(u.waveSpeed, q.waveSpeed);
        gl.uniform1f(u.power, 1.38);
        gl.drawArrays(gl.POINTS, 0, count);
      }
    };
  }

  function create2DFallback(canvas) {
    const ctx = canvas.getContext('2d');
    const N = 4200;
    let W = 0, H = 0, dpr = 1, g = null;
    return {
      fast: false,
      resize(w, h, d, grid) { W = w; H = h; dpr = d; g = grid; },
      draw(q) {
        if (!ctx || !g) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        const pts = sampleShape(q.to, N);
        const cy = g.cy + q.scrollBlend * (g.stageY - g.cy);
        const R = g.radius + q.scrollBlend * (g.stageRadius - g.radius);
        const ry = 0.62 + q.t * 0.14, rx = 0.44;
        const cY = Math.cos(ry), sY = Math.sin(ry), cX = Math.cos(rx), sX = Math.sin(rx);
        for (let i = 0; i < pts.length; i += 4) {
          const x1 = pts[i] * cY + pts[i + 2] * sY;
          const z1 = -pts[i] * sY + pts[i + 2] * cY;
          const y2 = pts[i + 1] * cX - z1 * sX;
          const z2 = pts[i + 1] * sX + z1 * cX;
          const p = 1 / (1 - z2 * 0.24);
          const al = Math.max(0.12, Math.min(0.92, 0.48 + 0.45 * z2));
          ctx.fillStyle = pts[i + 3] > 0.6 ? `rgba(214,199,174,${al.toFixed(2)})` : `rgba(245,244,240,${al.toFixed(2)})`;
          ctx.fillRect(g.cx + x1 * R * p, cy + y2 * R * p, 1.5, 1.5);
        }
      }
    };
  }

  /* ---------------- Mount Homepage 2-Stage Particle Field ---------------- */
  function mountField() {
    const surface = document.querySelector('canvas.field-canvas');
    const cover = document.querySelector('.cover');
    const frontiers = document.querySelector('.frontiers');
    const anchor = document.querySelector('.frontier-anchor');
    if (!surface || !cover || !frontiers) return;

    let engine = null;
    try {
      const gl = surface.getContext('webgl', { alpha: true, antialias: false, depth: false });
      engine = gl ? createWebGL(surface, gl) : create2DFallback(surface);
    } catch { engine = create2DFallback(surface); }

    const q = {
      scrollBlend: 0, morph: 1, from: 'astroid', to: 'astroid',
      x: -500, y: -500, tx: -500, ty: -500, ox: 0, oy: 0, ex: 0, ey: 0,
      t: 0.8, age: 9, echoAge: 9, hover: 0, count: 72000, waveSpeed: 900, grid: null
    };
    let raf = 0, last = 0, hidden = false, targetScroll = 0, mx = 0, my = 0, hoverUntil = 0;
    let activeFrontier = 'astroid';

    function wake() { if (!raf && !hidden && !document.hidden) raf = requestAnimationFrame(loop); }

    function setTargetShape(name) {
      if (name === q.to && q.morph >= 1) return;
      q.from = q.to;
      q.to = name;
      q.morph = reduced.matches ? 1 : 0;
      wake();
    }

    // Wire 4-Frontier interactive editorial index (hover & click both morph!)
    const fBtns = [...document.querySelectorAll('.frontier-btn[data-shape]')];
    function selectFrontier(btn) {
      fBtns.forEach(b => b.setAttribute('aria-selected', String(b === btn)));
      activeFrontier = btn.dataset.shape;
      if (targetScroll > 0.35 || compact.matches) setTargetShape(activeFrontier);
    }
    fBtns.forEach(btn => {
      btn.addEventListener('click', () => selectFrontier(btn));
      btn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') selectFrontier(btn); });
    });

    function updateScroll() {
      const box = surface.getBoundingClientRect();
      hidden = box.bottom <= 0 || box.top >= innerHeight;
      const fBox = frontiers.getBoundingClientRect();
      const start = Math.min(innerHeight, fBox.top + scrollY);
      const finish = Math.max(0, (innerHeight - fBox.height) / 2);
      targetScroll = Math.max(0, Math.min(1, (start - fBox.top) / Math.max(1, start - finish)));
      if (targetScroll < 0.25) setTargetShape('astroid');
      else setTargetShape(activeFrontier);
      if (!last || reduced.matches) q.scrollBlend = targetScroll;
      wake();
    }

    function resize() {
      const w = surface.clientWidth, h = surface.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio || 1, engine.fast ? 2 : 1.25);
      surface.width = Math.round(w * dpr);
      surface.height = Math.round(h * dpr);
      const pinned = compact.matches;
      const bleed = pinned ? 0 : (parseFloat(getComputedStyle(surface).getPropertyValue('--bleed')) || 0);
      const art = w / (1 + 2 * bleed);
      const coverH = pinned ? h : cover.offsetHeight;
      const radius = pinned ? Math.min(w / 2.4, h / 2.2) : Math.min(art * 0.43, coverH * 0.42);
      const sfTop = surface.getBoundingClientRect().top;
      const aBox = anchor ? anchor.getBoundingClientRect() : frontiers.getBoundingClientRect();
      q.waveSpeed = Math.hypot(innerWidth, innerHeight) * 0.82;
      q.grid = pinned
        ? { cx: w / 2, cy: h * 0.5, radius, stageY: h * 0.5, stageRadius: radius }
        : { cx: bleed * art + art * 0.52, cy: coverH * 0.46, radius, stageY: aBox.top - sfTop + aBox.height / 2, stageRadius: radius * 0.92 };
      q.count = Math.min(78000, Math.max(28000, Math.round(radius * 215)));
      engine.resize(w, h, dpr, q.grid);
      updateScroll();
    }

    function loop(now) {
      raf = 0;
      if (hidden || document.hidden || !q.grid) return;
      const dt = Math.min(0.055, (last ? now - last : 16) / 1000);
      last = now;
      if (!reduced.matches) {
        const active = now < hoverUntil;
        q.x += (mx - q.x) * (1 - Math.exp(-dt * 36));
        q.y += (my - q.y) * (1 - Math.exp(-dt * 36));
        q.tx += (q.x - q.tx) * (1 - Math.exp(-dt * 12));
        q.ty += (q.y - q.ty) * (1 - Math.exp(-dt * 12));
        q.hover += ((active ? 1 : 0) - q.hover) * (1 - Math.exp(-dt * 10));
        q.age += dt * 0.44; q.echoAge += dt * 0.44; q.t += dt;
        q.scrollBlend += (targetScroll - q.scrollBlend) * (1 - Math.exp(-dt * 14));
        if (q.morph < 1) q.morph = Math.min(1, q.morph + dt / 1.15);
        wake();
      }
      engine.draw(q);
    }

    function pointer(e, rip) {
      const b = surface.getBoundingClientRect();
      if (hidden) return false;
      const inside = e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom;
      if (!inside && !rip) return false;
      mx = e.clientX - b.left; my = e.clientY - b.top;
      if (q.hover < 0.02) { q.x = q.tx = mx; q.y = q.ty = my; }
      hoverUntil = performance.now() + 260;
      wake(); return true;
    }

    addEventListener('pointermove', e => { if (!reduced.matches && e.pointerType !== 'touch') pointer(e, false); });
    addEventListener('pointerdown', e => {
      if (reduced.matches || e.button !== 0) return;
      if (!pointer(e, true)) return;
      q.ex = q.ox; q.ey = q.oy; q.echoAge = q.age;
      q.ox = mx; q.oy = my; q.age = 0;
    });
    addEventListener('scroll', updateScroll, { passive: true });
    addEventListener('resize', resize);
    new ResizeObserver(resize).observe(surface);
    resize();
  }

  /* ---------------- Interior Page Mini Point-Cloud Sculptures ---------------- */
  function mountMini() {
    for (const c of document.querySelectorAll('canvas[data-art]')) {
      const ctx = c.getContext('2d');
      if (!ctx) continue;
      const pts = sampleShape(c.dataset.art || 'astroid', 3600);
      let t = 0, raf = 0;
      const resize = () => {
        const dpr = Math.min(devicePixelRatio || 1, 2);
        c.width = Math.max(1, Math.round(c.clientWidth * dpr));
        c.height = Math.max(1, Math.round(c.clientHeight * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      const draw = () => {
        raf = 0;
        const w = c.clientWidth, h = c.clientHeight;
        if (!w || !h) return;
        ctx.clearRect(0, 0, w, h);
        const cx = w * 0.5, cy = h * 0.5, R = Math.min(w, h) * 0.43;
        const cY = Math.cos(0.62 + t * 0.22), sY = Math.sin(0.62 + t * 0.22);
        const cX = Math.cos(0.42), sX = Math.sin(0.42);
        for (let i = 0; i < pts.length; i += 4) {
          const x1 = pts[i] * cY + pts[i + 2] * sY;
          const z1 = -pts[i] * sY + pts[i + 2] * cY;
          const y2 = pts[i + 1] * cX - z1 * sX;
          const z2 = pts[i + 1] * sX + z1 * cX;
          const p = 1 / (1 - z2 * 0.24);
          const al = Math.max(0.16, Math.min(0.95, 0.52 + 0.46 * z2));
          ctx.fillStyle = pts[i + 3] > 0.6 ? `rgba(214,199,174,${al.toFixed(2)})` : `rgba(245,244,240,${al.toFixed(2)})`;
          ctx.fillRect(cx + x1 * R * p, cy + y2 * R * p, 1.55, 1.55);
        }
        if (!reduced.matches) { t += 0.015; raf = requestAnimationFrame(draw); }
      };
      new ResizeObserver(() => { resize(); if (!raf) draw(); }).observe(c);
      resize(); draw();
    }
  }

  const boot = () => { mountField(); mountMini(); };
  if ('requestIdleCallback' in window) requestIdleCallback(boot, { timeout: 350 });
  else setTimeout(boot, 50);
})();
