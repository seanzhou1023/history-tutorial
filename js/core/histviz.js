/*
 * histviz.js — reusable interactive SVG visualization engine for World History.
 *
 * Implements the unified stage contract:
 *   view.svg, view.el, view.parts(names), view.focus(names, o), view.clearFocus(),
 *   view.zoomTo(names, o), view.zoomReset(o), view.onPartClick(fn),
 *   view.bbox(el), view.bboxOf(names), view.toPixels(rect, host), view.replay(), view.destroy()
 */
(function () {
  'use strict';
  var HT = window.HT;
  var util = HT.util;
  var h = util.h;
  var s = util.s;

  /* ------------------------------------------------------------------ */
  /* Unified interactive SVG stage wrapper                               */
  /* ------------------------------------------------------------------ */

  function createStage(container, opts) {
    opts = opts || {};
    var width = opts.width || 760;
    var height = opts.height || 430;
    var narrow = opts.narrow !== undefined ? opts.narrow : (window.innerWidth < 640);
    var base = { x: 0, y: 0, w: width, h: height };
    var view = Object.assign({}, base);
    var zoomRaf = 0;
    var hitDone = false;
    var clickHandlers = [];

    var svg = s('svg', {
      class: 'hv' + (narrow ? ' hv-narrow' : '') + (opts.colorParts ? ' hv-colored' : '') + (opts.interactive ? ' hv-interactive' : ''),
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: '0 0 ' + width + ' ' + height,
      role: 'img',
      'aria-label': opts.ariaLabel || 'Historical diagram'
    });

    var bgLayer = s('g', { class: 'hv-bg-layer' });
    var hlLayer = s('g', { class: 'hv-hl-layer' });
    var content = s('g', { class: 'hv-content' });
    var fgLayer = s('g', { class: 'hv-fg-layer' });
    svg.appendChild(bgLayer);
    svg.appendChild(hlLayer);
    svg.appendChild(content);
    svg.appendChild(fgLayer);

    var wrap = h('div', { class: 'hv-wrap', style: { aspectRatio: width + ' / ' + height } }, svg);
    container.appendChild(wrap);

    function part(name, attrs, delaySec) {
      var g = s('g', Object.assign({ class: 'hv-part', 'data-part': name }, attrs || {}));
      if (delaySec !== undefined) g.style.setProperty('--d', delaySec.toFixed(2) + 's');
      content.appendChild(g);
      return g;
    }

    function sel(names) {
      if (!names) return [];
      if (typeof names === 'string') names = [names];
      var out = [];
      names.forEach(function (n) {
        svg.querySelectorAll('.hv-part[data-part="' + n + '"]').forEach(function (el) { out.push(el); });
      });
      return out;
    }

    function bbox(el) {
      try {
        var b = el.getBBox();
        if (!b.width && !b.height) return null;
        return { x: b.x, y: b.y, w: b.width, h: b.height };
      } catch (e) { return null; }
    }

    function union(els) {
      var r = null;
      els.forEach(function (el) {
        var b = bbox(el);
        if (!b) return;
        if (!r) { r = Object.assign({}, b); return; }
        var x2 = Math.max(r.x + r.w, b.x + b.w), y2 = Math.max(r.y + r.h, b.y + b.h);
        r.x = Math.min(r.x, b.x); r.y = Math.min(r.y, b.y);
        r.w = x2 - r.x; r.h = y2 - r.y;
      });
      return r;
    }

    function clearFocus() {
      svg.classList.remove('has-focus');
      svg.querySelectorAll('.is-focus').forEach(function (el) { el.classList.remove('is-focus'); });
      util.clear(hlLayer);
    }

    function focus(names, o) {
      o = o || {};
      clearFocus();
      var els = sel(names);
      if (!els.length) return;
      svg.classList.add('has-focus');
      els.forEach(function (el) {
        el.classList.add('is-focus');
        if (o.box === false) return;
        var b = bbox(el);
        if (!b) return;
        var pad = o.pad !== undefined ? o.pad : 8;
        hlLayer.appendChild(s('rect', {
          class: 'hv-hl' + (o.pulse === false ? '' : ' pulse'),
          'data-part': el.getAttribute('data-part'),
          x: b.x - pad, y: b.y - pad, width: b.w + pad * 2, height: b.h + pad * 2, rx: 12
        }));
      });
    }

    function setView(v) {
      view = v;
      svg.setAttribute('viewBox', [v.x, v.y, v.w, v.h].map(function (n) { return n.toFixed(2); }).join(' '));
    }

    function animateView(target, ms) {
      cancelAnimationFrame(zoomRaf);
      if (util.reducedMotion || !ms) { setView(target); return Promise.resolve(); }
      var from = Object.assign({}, view);
      var t0 = performance.now();
      return new Promise(function (resolve) {
        function step(now) {
          var p = Math.min(1, (now - t0) / ms);
          var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
          setView({
            x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e,
            w: from.w + (target.w - from.w) * e, h: from.h + (target.h - from.h) * e
          });
          if (p < 1) zoomRaf = requestAnimationFrame(step); else resolve();
        }
        zoomRaf = requestAnimationFrame(step);
      });
    }

    function zoomTo(names, o) {
      o = o || {};
      var r = Array.isArray(names) || typeof names === 'string' ? union(sel(names)) : names;
      if (!r) return Promise.resolve();
      var pad = o.pad !== undefined ? o.pad : 40;
      var maxScale = o.maxScale || 2.2;
      var w = Math.max(r.w + pad * 2, base.w / maxScale);
      var hh = Math.max(r.h + pad * 2, base.h / maxScale);
      var aspect = base.w / base.h;
      if (w / hh > aspect) hh = w / aspect; else w = hh * aspect;
      var cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      var x = Math.min(Math.max(cx - w / 2, base.x), base.x + base.w - w);
      var y = Math.min(Math.max(cy - hh / 2, base.y), base.y + base.h - hh);
      return animateView({ x: x, y: y, w: w, h: hh }, o.duration !== undefined ? o.duration : 850);
    }

    function zoomReset(o) {
      return animateView(base, (o && o.duration !== undefined) ? o.duration : 750);
    }

    function ensureHitAreas() {
      if (hitDone) return;
      hitDone = true;
      svg.querySelectorAll('.hv-part').forEach(function (el) {
        var b = bbox(el);
        if (!b) return;
        var minW = 36, minH = 36;
        var w = Math.max(b.w + 10, minW), hh = Math.max(b.h + 10, minH);
        var r = s('rect', {
          class: 'hv-hit',
          x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - hh / 2,
          width: w, height: hh, rx: 10
        });
        el.insertBefore(r, el.firstChild);
      });
    }

    function onPartClick(fn) {
      ensureHitAreas();
      svg.classList.add('hv-interactive');
      clickHandlers.push(fn);
      if (clickHandlers.length > 1) return;
      svg.querySelectorAll('.hv-part').forEach(function (el, i) {
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
        var lbl = el.getAttribute('data-label') || ((HT.t ? HT.t('ui.diagramElement') : 'Diagram element') + ' ' + (i + 1));
        el.setAttribute('aria-label', lbl);
      });
      function fire(target, ev) {
        var el = target && target.closest ? target.closest('.hv-part') : null;
        if (!el) return;
        clickHandlers.forEach(function (f) { f(el.getAttribute('data-part'), el, { event: ev }); });
      }
      svg.addEventListener('click', function (ev) { fire(ev.target, ev); });
      svg.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fire(ev.target, ev); }
      });
    }

    function replay() {
      svg.classList.remove('hv-anim');
      void svg.getBoundingClientRect();
      svg.classList.add('hv-anim');
    }

    function toPixels(r, host) {
      var box = svg.getBoundingClientRect();
      var hb = host.getBoundingClientRect();
      var sx = box.width / view.w, sy = box.height / view.h;
      var scale = Math.min(sx, sy);
      var offX = (box.width - view.w * scale) / 2, offY = (box.height - view.h * scale) / 2;
      return {
        x: box.left - hb.left + offX + (r.x - view.x) * scale,
        y: box.top - hb.top + offY + (r.y - view.y) * scale,
        w: r.w * scale, h: r.h * scale
      };
    }

    function finish() {
      if (opts.animate && !util.reducedMotion) svg.classList.add('hv-anim');
    }

    return {
      svg: svg, el: wrap, bgLayer: bgLayer, hlLayer: hlLayer, content: content, fgLayer: fgLayer,
      part: part, parts: sel, bbox: bbox, bboxOf: function (n) { return union(sel(n)); },
      focus: focus, clearFocus: clearFocus, zoomTo: zoomTo, zoomReset: zoomReset,
      onPartClick: onPartClick, ensureHitAreas: ensureHitAreas, replay: replay, toPixels: toPixels,
      finish: finish, narrow: narrow, width: width, height: height,
      destroy: function () { cancelAnimationFrame(zoomRaf); if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }
    };
  }

  /** Helper: localized SVG label badge inside a landmark. */
  function badgeLabel(x, y, text, color) {
    var g = s('g', { class: 'hv-badge-lbl' });
    var estW = Math.max(54, text.length * (/[a-zA-Z]/.test(text) ? 7.6 : 13.5) + 18);
    g.appendChild(s('rect', {
      x: x - estW / 2, y: y - 11, width: estW, height: 22, rx: 11,
      fill: '#fffdf8', stroke: color || '#d6cbb8', 'stroke-width': 1.5, opacity: 0.94
    }));
    g.appendChild(s('text', {
      x: x, y: y + 4, 'text-anchor': 'middle', class: 'hv-lbl-txt',
      fill: color || '#26283b'
    }, text));
    return g;
  }

  /* ------------------------------------------------------------------ */
  /* 1. Babylon City Panorama (flagship 7-landmark interactive diagram)  */
  /* ------------------------------------------------------------------ */

  function renderBabylonCity(container, opts) {
    opts = opts || {};
    var labels = opts.labels || {};
    var showLabels = opts.showLabels !== false;
    var st = createStage(container, Object.assign({ width: 760, height: 430, ariaLabel: opts.title || 'Ancient Babylon' }, opts));
    var bg = st.bgLayer;

    // Warm desert sky & sandy plain
    var defs = s('defs', null,
      s('linearGradient', { id: 'hv-sky-' + Date.now(), x1: '0', y1: '0', x2: '0', y2: '1' },
        s('stop', { offset: '0%', 'stop-color': '#f5e8cf' }),
        s('stop', { offset: '52%', 'stop-color': '#fbf4e4' }),
        s('stop', { offset: '100%', 'stop-color': '#f2e3c6' })
      )
    );
    var skyId = defs.firstChild.getAttribute('id');
    st.svg.insertBefore(defs, st.svg.firstChild);

    bg.appendChild(s('rect', { x: 0, y: 0, width: 760, height: 430, rx: 12, fill: 'url(#' + skyId + ')' }));
    // Soft sun & distant Mesopotamian dunes
    bg.appendChild(s('circle', { cx: 685, cy: 56, r: 28, fill: '#f9d58c', opacity: 0.65 }));
    bg.appendChild(s('path', { d: 'M0 105 Q180 78 360 100 T760 92 L760 430 L0 430 Z', fill: '#efe0c2', opacity: 0.6 }));
    bg.appendChild(s('path', { d: 'M0 148 Q240 128 480 146 T760 138 L760 430 L0 430 Z', fill: '#f4e7ce' }));
    // Subtle desert palms in background
    [[192, 232], [575, 290], [608, 368]].forEach(function (pt) {
      var pg = s('g', { opacity: 0.45 });
      pg.appendChild(s('line', { x1: pt[0], y1: pt[1], x2: pt[0], y2: pt[1] - 18, stroke: '#9c7853', 'stroke-width': 2.5 }));
      pg.appendChild(s('path', { d: 'M' + pt[0] + ' ' + (pt[1] - 18) + ' q-10 -5 -12 3 m12 -3 q10 -5 12 3 m-12 -3 q-5 -10 2 -11 m-2 11 q6 -10 10 -6', stroke: '#4d8b55', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }));
      bg.appendChild(pg);
    });

    // 1. RIVER — Euphrates River (left ribbon, x: 18..178)
    var gRiver = st.part('river', { 'data-label': labels.river || 'Euphrates River' }, 0.05);
    gRiver.appendChild(s('path', {
      d: 'M72 48 C132 108 42 182 102 258 C142 310 74 364 118 422 L42 422 C2 362 66 306 28 250 C-10 192 68 112 20 48 Z',
      fill: '#2ba59b', stroke: '#0e746d', 'stroke-width': 2
    }));
    // Animated wave ripples
    [95, 165, 235, 315, 375].forEach(function (wy, i) {
      var wx = i % 2 === 0 ? 52 : 76;
      gRiver.appendChild(s('path', {
        d: 'M' + wx + ' ' + wy + ' q12 -5 24 0 t24 0',
        class: 'hv-wave', stroke: '#c7f5f0', 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round'
      }));
    });
    // Small port-city reed boat
    gRiver.appendChild(s('path', { d: 'M62 284 Q80 296 98 284 L92 292 Q80 298 68 292 Z', fill: '#8b5a2b' }));
    gRiver.appendChild(s('path', { d: 'M80 286 L80 264 L93 277 Z', fill: '#fffdf8', stroke: '#8b5a2b', 'stroke-width': 1.2 }));
    if (showLabels && labels.river) gRiver.appendChild(badgeLabel(84, 344, labels.river, '#0e9488'));

    // 2. WALLS — Triple Layers of Mud-Brick Walls (top-left-center, x: 188..374, y: 92..196)
    var gWalls = st.part('walls', { 'data-label': labels.walls || 'Triple Walls' }, 0.18);
    // 3 concentric wall layers
    [
      { x: 196, y: 112, w: 168, h: 20, fill: '#c98856' },
      { x: 190, y: 136, w: 178, h: 22, fill: '#d69864' },
      { x: 184, y: 162, w: 188, h: 26, fill: '#e0a772' }
    ].forEach(function (wl, idx) {
      gWalls.appendChild(s('rect', { x: wl.x, y: wl.y, width: wl.w, height: wl.h, rx: 2, fill: wl.fill, stroke: '#8d562d', 'stroke-width': 1.6 }));
      // battlements
      for (var bx = wl.x + 6; bx < wl.x + wl.w - 10; bx += 18) {
        gWalls.appendChild(s('rect', { x: bx, y: wl.y - 6, width: 10, height: 6, fill: wl.fill, stroke: '#8d562d', 'stroke-width': 1.2 }));
      }
      // mud-brick courses
      if (idx === 2) {
        gWalls.appendChild(s('line', { x1: wl.x + 4, y1: wl.y + 13, x2: wl.x + wl.w - 4, y2: wl.y + 13, stroke: '#a96b3b', 'stroke-width': 1, 'stroke-dasharray': '12 6' }));
      }
    });
    // Guard towers + two chariots symbol on top
    [192, 348].forEach(function (tx) {
      gWalls.appendChild(s('rect', { x: tx, y: 98, width: 22, height: 90, rx: 2, fill: '#c67d46', stroke: '#824b24', 'stroke-width': 1.6 }));
      gWalls.appendChild(s('rect', { x: tx + 6, y: 114, width: 10, height: 14, rx: 4, fill: '#5d3417' }));
    });
    // Tiny twin chariots driving side by side on middle wall
    [245, 294].forEach(function (cx) {
      gWalls.appendChild(s('rect', { x: cx, y: 125, width: 18, height: 9, rx: 2, fill: '#7c2d12' }));
      gWalls.appendChild(s('circle', { cx: cx + 5, cy: 135, r: 4.5, fill: '#f5b301', stroke: '#7c2d12', 'stroke-width': 1.3 }));
      gWalls.appendChild(s('circle', { cx: cx + 15, cy: 135, r: 4.5, fill: '#f5b301', stroke: '#7c2d12', 'stroke-width': 1.3 }));
    });
    if (showLabels && labels.walls) gWalls.appendChild(badgeLabel(278, 86, labels.walls, '#d9532f'));

    // 3. ZIGGURAT — Etemenanki (top-center-right, x: 416..584, y: 38..216)
    var gZig = st.part('ziggurat', { 'data-label': labels.ziggurat || 'Etemenanki' }, 0.32);
    var tiers = [
      { x: 422, y: 174, w: 158, h: 28, fill: '#d4a36a' },
      { x: 436, y: 148, w: 130, h: 26, fill: '#deb27a' },
      { x: 450, y: 124, w: 102, h: 24, fill: '#e6be8a' },
      { x: 464, y: 102, w: 74, h: 22, fill: '#edd09e' },
      { x: 478, y: 80, w: 46, h: 22, fill: '#2563eb' } // blue glazed shrine of Marduk on summit
    ];
    tiers.forEach(function (tr) {
      gZig.appendChild(s('rect', { x: tr.x, y: tr.y, width: tr.w, height: tr.h, rx: 2, fill: tr.fill, stroke: '#785028', 'stroke-width': 1.6 }));
    });
    // Summit sanctuary door & golden roof trim
    gZig.appendChild(s('rect', { x: 475, y: 74, width: 52, height: 6, rx: 1, fill: '#f5b301', stroke: '#8c6100', 'stroke-width': 1 }));
    gZig.appendChild(s('rect', { x: 495, y: 88, width: 12, height: 14, rx: 5, fill: '#1e293b' }));
    // Grand central staircase
    gZig.appendChild(s('polygon', { points: '490,102 512,102 522,202 480,202', fill: '#f7e5c2', stroke: '#8b6233', 'stroke-width': 1.5 }));
    for (var sy = 112; sy < 200; sy += 10) {
      gZig.appendChild(s('line', { x1: 490 - (sy - 102) * 0.09, y1: sy, x2: 512 + (sy - 102) * 0.09, y2: sy, stroke: '#b88b55', 'stroke-width': 1 }));
    }
    // Twinkling star beside summit (astronomy link)
    gZig.appendChild(s('circle', { cx: 564, cy: 58, r: 4, fill: '#7c3aed', class: 'hv-star' }));
    if (showLabels && labels.ziggurat) gZig.appendChild(badgeLabel(501, 46, labels.ziggurat, '#7c3aed'));

    // 4. STELE — Hammurabi's 7-ft Black Monolith in public square (center, x: 380..462, y: 222..312)
    var gStele = st.part('stele', { 'data-label': labels.stele || "Hammurabi's Stele" }, 0.44);
    // Stone plaza base
    gStele.appendChild(s('ellipse', { cx: 422, cy: 300, rx: 38, ry: 10, fill: '#dfd1b6', stroke: '#b5a382', 'stroke-width': 1.2 }));
    // Black basalt stele with rounded top
    gStele.appendChild(s('path', {
      d: 'M408 298 L410 242 C410 228 434 228 434 242 L436 298 Z',
      fill: '#23263a', stroke: '#0f111c', 'stroke-width': 1.8
    }));
    // Golden carved relief at top + tiny law lines
    gStele.appendChild(s('circle', { cx: 422, cy: 245, r: 7, fill: '#f5b301', opacity: 0.85 }));
    for (var ly = 259; ly <= 289; ly += 6) {
      gStele.appendChild(s('line', { x1: 414, y1: ly, x2: 430, y2: ly, stroke: '#cbd5e1', 'stroke-width': 1.2, 'stroke-dasharray': '3 2' }));
    }
    // Citizen reading the public laws
    gStele.appendChild(s('circle', { cx: 447, cy: 277, r: 4, fill: '#4338ca' }));
    gStele.appendChild(s('path', { d: 'M442 298 L444 282 L450 282 L452 298 Z', fill: '#4338ca' }));
    if (showLabels && labels.stele) gStele.appendChild(badgeLabel(422, 220, labels.stele, '#4338ca'));

    // 5. GATE — Ishtar Gate (bottom-left-center, x: 205..345, y: 238..372)
    var gGate = st.part('gate', { 'data-label': labels.gate || 'Ishtar Gate' }, 0.56);
    // Twin lapis-blue towers + central arch bridge
    gGate.appendChild(s('rect', { x: 214, y: 254, width: 38, height: 106, rx: 2, fill: '#1d4ed8', stroke: '#1e3a8a', 'stroke-width': 2 }));
    gGate.appendChild(s('rect', { x: 298, y: 254, width: 38, height: 106, rx: 2, fill: '#1d4ed8', stroke: '#1e3a8a', 'stroke-width': 2 }));
    gGate.appendChild(s('rect', { x: 252, y: 270, width: 46, height: 90, fill: '#2563eb', stroke: '#1e3a8a', 'stroke-width': 1.8 }));
    // Golden battlements along top
    [216, 228, 240, 256, 270, 284, 300, 312, 324].forEach(function (gx) {
      var gy = (gx >= 252 && gx < 298) ? 263 : 247;
      gGate.appendChild(s('rect', { x: gx, y: gy, width: 8, height: 7, fill: '#f5b301', stroke: '#1e3a8a', 'stroke-width': 1 }));
    });
    // Grand dark archway
    gGate.appendChild(s('path', { d: 'M259 360 L259 314 C259 294 291 294 291 314 L291 360 Z', fill: '#1e293b', stroke: '#f5b301', 'stroke-width': 2 }));
    // Golden glazed trim bands & relief dots (bulls & dragons)
    gGate.appendChild(s('line', { x1: 214, y1: 278, x2: 336, y2: 278, stroke: '#f5b301', 'stroke-width': 2.5, 'stroke-dasharray': '5 3' }));
    [[233, 298], [233, 324], [317, 298], [317, 324]].forEach(function (rp) {
      gGate.appendChild(s('rect', { x: rp[0] - 8, y: rp[1] - 5, width: 16, height: 10, rx: 3, fill: '#facc15', opacity: 0.9 }));
    });
    if (showLabels && labels.gate) gGate.appendChild(badgeLabel(275, 378, labels.gate, '#2563eb'));

    // 6. WAY — Processional Way (bottom-center-right, x: 348..568, y: 326..398)
    var gWay = st.part('way', { 'data-label': labels.way || 'Processional Way' }, 0.68);
    gWay.appendChild(s('polygon', {
      points: '348,342 544,334 562,386 348,376',
      fill: '#f2d0a4', stroke: '#b86220', 'stroke-width': 2
    }));
    // Decorative blue-gold side curbs
    gWay.appendChild(s('line', { x1: 350, y1: 342, x2: 544, y2: 334, stroke: '#2563eb', 'stroke-width': 4 }));
    gWay.appendChild(s('line', { x1: 350, y1: 376, x2: 562, y2: 386, stroke: '#2563eb', 'stroke-width': 4 }));
    // Paving stones & golden procession palanquin
    [386, 424, 464, 504].forEach(function (px) {
      gWay.appendChild(s('line', { x1: px, y1: 345, x2: px + 4, y2: 374, stroke: '#d6a46d', 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }));
    });
    // Golden statue canopy being carried in Akitu parade
    var parade = s('g', { class: opts.animateProcession ? 'hv-parade' : '' });
    parade.appendChild(s('rect', { x: 432, y: 347, width: 34, height: 16, rx: 3, fill: '#f5b301', stroke: '#92400e', 'stroke-width': 1.5 }));
    parade.appendChild(s('line', { x1: 422, y1: 360, x2: 476, y2: 360, stroke: '#78350f', 'stroke-width': 2.2 }));
    [426, 472].forEach(function (cx) {
      parade.appendChild(s('circle', { cx: cx, cy: 353, r: 3.5, fill: '#c2410c' }));
    });
    gWay.appendChild(parade);
    if (showLabels && labels.way) gWay.appendChild(badgeLabel(456, 405, labels.way, '#e07a24'));

    // 7. GARDENS — Hanging Gardens (right terraced wonder, x: 590..738, y: 158..328)
    var gGardens = st.part('gardens', { 'data-label': labels.gardens || 'Hanging Gardens' }, 0.80);
    // 3 stepped limestone & arched terraces
    [
      { x: 594, y: 266, w: 140, h: 42 },
      { x: 608, y: 224, w: 112, h: 42 },
      { x: 626, y: 184, w: 76, h: 40 }
    ].forEach(function (ter) {
      gGardens.appendChild(s('rect', { x: ter.x, y: ter.y, width: ter.w, height: ter.h, rx: 3, fill: '#e5cfab', stroke: '#8c6d46', 'stroke-width': 1.6 }));
      // Arched openings
      for (var ax = ter.x + 12; ax < ter.x + ter.w - 14; ax += 24) {
        gGardens.appendChild(s('path', { d: 'M' + ax + ' ' + (ter.y + ter.h) + ' L' + ax + ' ' + (ter.y + 18) + ' C' + ax + ' ' + (ter.y + 8) + ' ' + (ax + 12) + ' ' + (ter.y + 8) + ' ' + (ax + 12) + ' ' + (ter.y + 18) + ' L' + (ax + 12) + ' ' + (ter.y + ter.h) + ' Z', fill: '#a68963' }));
      }
      // Lush green foliage draping over terrace edges
      gGardens.appendChild(s('path', {
        d: 'M' + (ter.x - 4) + ' ' + (ter.y + 4) + ' Q' + (ter.x + ter.w * 0.25) + ' ' + (ter.y - 14) + ' ' + (ter.x + ter.w * 0.5) + ' ' + (ter.y - 2) +
           ' Q' + (ter.x + ter.w * 0.75) + ' ' + (ter.y - 15) + ' ' + (ter.x + ter.w + 4) + ' ' + (ter.y + 4) +
           ' Q' + (ter.x + ter.w * 0.5) + ' ' + (ter.y + 13) + ' ' + (ter.x - 4) + ' ' + (ter.y + 4) + ' Z',
        fill: '#22a05b', stroke: '#146c3c', 'stroke-width': 1.3
      }));
    });
    // Blue water cascade down the terraces
    gGardens.appendChild(s('path', {
      d: 'M664 196 L664 232 L674 232 L674 274 L682 274 L682 308',
      stroke: '#38bdf8', 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round', class: 'hv-flow'
    }));
    if (showLabels && labels.gardens) gGardens.appendChild(badgeLabel(662, 152, labels.gardens, '#1e9e5a'));

    st.finish();
    return st;
  }

  /* ------------------------------------------------------------------ */
  /* 2. Ancient Near East / Mesopotamia Interactive Map                  */
  /* ------------------------------------------------------------------ */

  function renderGeoMap(container, opts) {
    opts = opts || {};
    var labels = opts.labels || {};
    var st = createStage(container, Object.assign({ width: 760, height: 400, ariaLabel: opts.title || 'Ancient Near East Map' }, opts));
    var bg = st.bgLayer;

    // Warm parchment ocean & land
    bg.appendChild(s('rect', { x: 0, y: 0, width: 760, height: 400, rx: 12, fill: '#dceef6' }));
    // Landmass (Anatolia, Levant, Egypt, Mesopotamia, Persia)
    bg.appendChild(s('path', {
      d: 'M0 0 L760 0 L760 400 L660 400 C622 364 590 328 548 314 C522 306 508 338 518 370 L535 400 L0 400 L0 265 C62 270 112 252 146 254 C166 255 182 230 186 196 C190 156 178 130 120 124 C74 120 26 108 0 92 Z',
      fill: '#f4e7cd', stroke: '#cbb895', 'stroke-width': 1.8
    }));
    // Sea labels (subtle)
    if (labels.mediterranean) {
      bg.appendChild(s('text', { x: 76, y: 190, 'text-anchor': 'middle', class: 'hv-sea-lbl' }, labels.mediterranean));
    }
    if (labels.gulf) {
      bg.appendChild(s('text', { x: 604, y: 374, 'text-anchor': 'middle', class: 'hv-sea-lbl' }, labels.gulf));
    }
    // Fertile Crescent soft green arc
    bg.appendChild(s('path', {
      d: 'M186 276 Q220 144 358 124 Q492 126 554 294',
      fill: 'none', stroke: '#9ad3a6', 'stroke-width': 36, 'stroke-linecap': 'round', opacity: 0.35
    }));

    // Dynamic territory overlay layer (city -> kingdom -> empire)
    var territoryLayer = s('g', { class: 'hv-territory-layer' });
    bg.appendChild(territoryLayer);

    // Euphrates & Tigris rivers
    var gRiv = st.part('euphrates', { 'data-label': labels.euphrates || 'Euphrates & Tigris' }, 0.05);
    gRiv.appendChild(s('path', {
      d: 'M278 72 C292 126 322 158 372 198 C414 232 456 268 536 314',
      fill: 'none', stroke: '#0e9488', 'stroke-width': 5, 'stroke-linecap': 'round'
    }));
    gRiv.appendChild(s('path', {
      d: 'M338 66 C382 104 422 142 464 198 C498 242 522 278 548 312',
      fill: 'none', stroke: '#2ba59b', 'stroke-width': 4, 'stroke-linecap': 'round'
    }));
    if (labels.euphrates) gRiv.appendChild(s('text', { x: 344, y: 214, class: 'hv-river-lbl', fill: '#0f766e' }, labels.euphrates));

    // Helper for clickable region / city nodes
    function cityNode(partName, x, y, color, radius, lblOffset, isRegion) {
      var g = st.part(partName, { 'data-label': labels[partName] || partName }, 0.15);
      if (isRegion) {
        g.appendChild(s('ellipse', { cx: x, cy: y, rx: radius * 1.5, ry: radius, fill: color, opacity: 0.22, stroke: color, 'stroke-width': 1.8, 'stroke-dasharray': '4 3' }));
      } else {
        g.appendChild(s('circle', { cx: x, cy: y, r: radius + 4, fill: color, opacity: 0.2 }));
        g.appendChild(s('circle', { cx: x, cy: y, r: radius, fill: color, stroke: '#fff', 'stroke-width': 2 }));
      }
      if (labels[partName]) {
        g.appendChild(badgeLabel(x + (lblOffset ? lblOffset[0] : 0), y + (lblOffset ? lblOffset[1] : -18), labels[partName], color));
      }
      return g;
    }

    // Regions & cities
    cityNode('hittites', 170, 68, '#b91c1c', 26, [0, -2], true);
    cityNode('zagros', 544, 134, '#92400e', 28, [20, -24], true);
    cityNode('persia', 666, 266, '#7c3aed', 30, [0, 0], true);
    cityNode('egypt', 92, 326, '#d97706', 28, [0, 0], true);

    cityNode('mari', 330, 152, '#64748b', 6, [-26, -14], false);
    cityNode('nineveh', 432, 118, '#b91c1c', 7, [0, -18], false);
    cityNode('babylon', 452, 232, '#d9532f', 9, [-14, -22], false);
    cityNode('larsa', 506, 286, '#e07a24', 6, [-24, 18], false);
    cityNode('elam', 598, 224, '#9333ea', 7, [16, -18], false);
    cityNode('levant', 208, 238, '#2563eb', 7, [-18, -18], false);

    // Mountain chevrons on Zagros
    [[518, 124], [540, 138], [562, 154]].forEach(function (mp) {
      bg.appendChild(s('path', { d: 'M' + (mp[0] - 9) + ' ' + (mp[1] + 6) + ' L' + mp[0] + ' ' + (mp[1] - 7) + ' L' + (mp[0] + 9) + ' ' + (mp[1] + 6), fill: 'none', stroke: '#a16207', 'stroke-width': 1.8, opacity: 0.65 }));
    });

    // Animated route overlay layer
    var routeLayer = s('g', { class: 'hv-route-layer' });
    st.fgLayer.appendChild(routeLayer);

    // Arrowhead marker
    var mId = 'hv-arr-' + Math.floor(Math.random() * 1e6);
    var mDef = s('defs', null,
      s('marker', { id: mId, viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' },
        s('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: 'context-stroke' })
      )
    );
    st.svg.insertBefore(mDef, st.svg.firstChild);

    function setTerritory(stageName) {
      util.clear(territoryLayer);
      if (stageName === 'city') {
        territoryLayer.appendChild(s('circle', { cx: 452, cy: 232, r: 22, fill: '#d9532f', opacity: 0.26, stroke: '#d9532f', 'stroke-width': 2 }));
      } else if (stageName === 'kingdom') {
        territoryLayer.appendChild(s('ellipse', { cx: 454, cy: 234, rx: 64, ry: 44, fill: '#e07a24', opacity: 0.24, stroke: '#e07a24', 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
      } else if (stageName === 'empire') {
        territoryLayer.appendChild(s('path', {
          d: 'M316 144 Q418 118 528 214 Q576 290 508 316 Q424 300 356 228 Q304 182 316 144 Z',
          fill: '#d9532f', opacity: 0.22, stroke: '#d9532f', 'stroke-width': 2.2
        }));
      }
    }

    function drawArrow(d, color, dashed) {
      routeLayer.appendChild(s('path', {
        d: d, fill: 'none', stroke: color, 'stroke-width': 4, 'stroke-linecap': 'round',
        'marker-end': 'url(#' + mId + ')',
        class: dashed ? 'hv-arrow hv-arrow-return' : 'hv-arrow'
      }));
    }

    function setRoute(routeId) {
      util.clear(routeLayer);
      if (routeId === 'hammurabi_elam') {
        drawArrow('M590 226 Q550 264 514 282', '#9333ea', true);
        drawArrow('M458 242 Q482 268 498 280', '#d9532f', false);
        drawArrow('M462 232 Q532 214 588 222', '#d9532f', false);
      } else if (routeId === 'hammurabi_mari') {
        drawArrow('M444 224 Q392 184 340 158', '#d9532f', false);
      } else if (routeId === 'hittites') {
        drawArrow('M192 80 Q320 116 442 222', '#b91c1c', false);
        drawArrow('M438 238 Q302 152 188 94', '#f59e0b', true);
      } else if (routeId === 'kassites') {
        drawArrow('M538 152 Q504 192 462 224', '#92400e', false);
      } else if (routeId === 'assyrians') {
        drawArrow('M436 130 Q448 176 452 218', '#b91c1c', false);
      } else if (routeId === 'neobabylon') {
        drawArrow('M442 232 Q328 228 220 238', '#e07a24', false);
        drawArrow('M198 248 Q154 288 112 316', '#2563eb', true);
      } else if (routeId === 'persia') {
        drawArrow('M642 258 Q554 242 466 234', '#7c3aed', false);
      } else if (routeId === 'alexander') {
        drawArrow('M136 86 Q288 136 442 226', '#0e9488', false);
        drawArrow('M442 244 Q282 296 116 324', '#0e9488', true);
      }
    }

    if (opts.territory) setTerritory(opts.territory);
    if (opts.route) setRoute(opts.route);
    st.setTerritory = setTerritory;
    st.setRoute = setRoute;
    st.finish();
    return st;
  }

  /* ------------------------------------------------------------------ */
  /* 3. Interactive BCE Timeline (1894 BCE -> 323 BCE)                   */
  /* ------------------------------------------------------------------ */

  function renderTimeline(container, opts) {
    opts = opts || {};
    var eras = opts.eras || [];
    var milestones = opts.milestones || [];
    var st = createStage(container, Object.assign({ width: 760, height: 270, ariaLabel: opts.title || 'Babylon Timeline' }, opts));
    var bg = st.bgLayer;

    bg.appendChild(s('rect', { x: 0, y: 0, width: 760, height: 270, rx: 12, fill: '#fffdf8' }));
    // BCE countdown direction header
    if (opts.axisNote) {
      bg.appendChild(s('text', { x: 380, y: 26, 'text-anchor': 'middle', class: 'hv-tl-note' }, opts.axisNote));
    }

    // 4 era bands (equal visual room so each era is readable & tappable)
    var eraSlots = [
      { id: 'old', x: 26, w: 172, color: '#d9532f' },
      { id: 'invaders', x: 204, w: 214, color: '#b91c1c' },
      { id: 'neo', x: 424, w: 158, color: '#e07a24' },
      { id: 'fall', x: 588, w: 146, color: '#7c3aed' }
    ];

    eraSlots.forEach(function (slot, i) {
      var info = eras[i] || { id: slot.id, title: slot.id, years: '' };
      var g = st.part(slot.id, { 'data-label': info.title }, i * 0.12);
      g.appendChild(s('rect', {
        x: slot.x, y: 42, width: slot.w, height: 184, rx: 12,
        fill: slot.color, opacity: 0.10, stroke: slot.color, 'stroke-width': 1.8
      }));
      g.appendChild(s('rect', {
        x: slot.x, y: 42, width: slot.w, height: 32, rx: 10,
        fill: slot.color, opacity: 0.88
      }));
      g.appendChild(s('text', { x: slot.x + slot.w / 2, y: 63, 'text-anchor': 'middle', class: 'hv-era-title', fill: '#fff' }, info.title));
      g.appendChild(s('text', { x: slot.x + slot.w / 2, y: 92, 'text-anchor': 'middle', class: 'hv-era-years', fill: slot.color }, info.years));
    });

    // Main timeline rail
    st.fgLayer.appendChild(s('line', { x1: 38, y1: 156, x2: 722, y2: 156, stroke: '#cbd5e1', 'stroke-width': 4, 'stroke-linecap': 'round' }));
    var progLine = s('line', { x1: 38, y1: 156, x2: 38, y2: 156, stroke: '#d9532f', 'stroke-width': 4, 'stroke-linecap': 'round', class: 'hv-tl-prog' });
    st.fgLayer.appendChild(progLine);

    var nodeXs = [64, 152, 246, 318, 396, 488, 568, 672];
    var nodeEls = [];
    milestones.forEach(function (ms, i) {
      var nx = nodeXs[i] || (64 + i * 86);
      var up = i % 2 === 0;
      var ng = s('g', { class: 'hv-ms-node', 'data-idx': i, tabindex: '0', role: 'button', 'aria-label': ms.year + ' ' + ms.label });
      ng.appendChild(s('circle', { cx: nx, cy: 156, r: 16, fill: 'transparent' })); // generous hit target
      ng.appendChild(s('circle', { cx: nx, cy: 156, r: 7.5, fill: '#fff', stroke: ms.color || '#d9532f', 'stroke-width': 3, class: 'hv-ms-dot' }));
      ng.appendChild(s('text', { x: nx, y: up ? 136 : 182, 'text-anchor': 'middle', class: 'hv-ms-yr' }, ms.year));
      ng.appendChild(s('text', { x: nx, y: up ? 120 : 200, 'text-anchor': 'middle', class: 'hv-ms-lbl' }, ms.label));
      if (opts.onMilestone) {
        ng.addEventListener('click', function () { opts.onMilestone(i); });
        ng.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); opts.onMilestone(i); }
        });
      }
      st.fgLayer.appendChild(ng);
      nodeEls.push({ g: ng, x: nx });
    });

    function setActiveMilestone(idx) {
      nodeEls.forEach(function (n, i) { n.g.classList.toggle('is-active', i === idx); });
      if (idx >= 0 && nodeEls[idx]) progLine.setAttribute('x2', nodeEls[idx].x);
      else progLine.setAttribute('x2', 38);
    }

    st.setActiveMilestone = setActiveMilestone;
    st.finish();
    return st;
  }

  /* ------------------------------------------------------------------ */
  /* 4. Hammurabi Stele Height Scale Comparator (225 cm vs 180 cm)       */
  /* ------------------------------------------------------------------ */

  function renderSteleScale(container, opts) {
    opts = opts || {};
    var st = createStage(container, { width: 520, height: 270, ariaLabel: opts.title || 'Stele scale' });
    var bg = st.bgLayer;
    bg.appendChild(s('rect', { x: 0, y: 0, width: 520, height: 270, rx: 12, fill: '#fffdf8' }));
    // Ground line & measurement rulers
    var baseY = 236;
    bg.appendChild(s('line', { x1: 36, y1: baseY, x2: 486, y2: baseY, stroke: '#94a3b8', 'stroke-width': 2 }));
    [[225, 42, opts.steleHeight || '225 cm (~7 ft)'], [180, 81, opts.personHeight || '180 cm (~5\'11")']].forEach(function (tick) {
      bg.appendChild(s('line', { x1: 42, y1: tick[1], x2: 472, y2: tick[1], stroke: '#cbd5e1', 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }));
      bg.appendChild(s('text', { x: 470, y: tick[1] - 5, 'text-anchor': 'end', class: 'hv-ruler-txt' }, tick[2]));
    });

    // Black basalt stele (x: 102..168, y: 42..236)
    var gStele = st.part('stele', { 'data-label': opts.steleLabel || 'Code of Hammurabi' }, 0.05);
    gStele.appendChild(s('path', {
      d: 'M106 236 L112 72 C112 40 162 40 162 72 L168 236 Z',
      fill: '#23263a', stroke: '#0f111c', 'stroke-width': 2
    }));
    // Relief scene at top (Hammurabi & god Shamash)
    gStele.appendChild(s('rect', { x: 120, y: 66, width: 34, height: 34, rx: 6, fill: '#353a54', stroke: '#f5b301', 'stroke-width': 1.4 }));
    gStele.appendChild(s('circle', { cx: 131, cy: 78, r: 4.5, fill: '#f5b301' }));
    gStele.appendChild(s('circle', { cx: 144, cy: 77, r: 5, fill: '#f5b301' }));
    gStele.appendChild(s('rect', { x: 128, y: 84, width: 6, height: 13, rx: 2, fill: '#f5b301' }));
    gStele.appendChild(s('rect', { x: 140, y: 84, width: 8, height: 13, rx: 2, fill: '#f5b301' }));
    // Rows of carved cuneiform laws (282 laws!)
    for (var y = 112; y <= 220; y += 10) {
      gStele.appendChild(s('line', { x1: 118, y1: y, x2: 156, y2: y, stroke: '#94a3b8', 'stroke-width': 1.6, 'stroke-dasharray': '6 3 3 3' }));
    }
    gStele.appendChild(s('text', { x: 137, y: 256, 'text-anchor': 'middle', class: 'hv-scale-lbl', fill: '#4338ca' }, opts.steleLabel || '282 Laws'));

    // Human silhouette (x: 288..338, y: 81..236)
    var gHum = st.part('person', { 'data-label': opts.personLabel || 'Citizen' }, 0.2);
    gHum.appendChild(s('circle', { cx: 312, cy: 96, r: 14, fill: '#64748b' }));
    gHum.appendChild(s('path', { d: 'M292 168 L296 118 C296 112 328 112 328 118 L332 168 L323 168 L322 236 L314 236 L312 178 L310 236 L302 236 L301 168 Z', fill: '#64748b' }));
    gHum.appendChild(s('text', { x: 312, y: 256, 'text-anchor': 'middle', class: 'hv-scale-lbl', fill: '#475569' }, opts.personLabel || 'Adult (180 cm)'));

    st.finish();
    return st;
  }

  /* ------------------------------------------------------------------ */
  /* 5. Babylonian 12-Section Astronomy Sky Wheel                        */
  /* ------------------------------------------------------------------ */

  function renderSkyWheel(container, opts) {
    opts = opts || {};
    var months = opts.months || [];
    var st = createStage(container, { width: 520, height: 310, ariaLabel: opts.title || 'Babylonian Sky Wheel' });
    var bg = st.bgLayer;
    bg.appendChild(s('rect', { x: 0, y: 0, width: 520, height: 310, rx: 12, fill: '#181e36' }));

    // Twinkling background stars
    [[48, 42], [92, 265], [462, 58], [482, 240], [34, 154], [492, 132]].forEach(function (pt, idx) {
      bg.appendChild(s('circle', { cx: pt[0], cy: pt[1], r: idx % 2 ? 2 : 1.5, fill: '#fde68a', opacity: 0.75 }));
    });

    var cx = 260, cy = 155, R = 122, rInner = 48;
    var wedges = [];
    for (var i = 0; i < 12; i++) {
      var a0 = (i * 30 - 90) * Math.PI / 180;
      var a1 = ((i + 1) * 30 - 90) * Math.PI / 180;
      var am = (a0 + a1) / 2;
      var d = [
        'M', cx + rInner * Math.cos(a0), cy + rInner * Math.sin(a0),
        'L', cx + R * Math.cos(a0), cy + R * Math.sin(a0),
        'A', R, R, 0, 0, 1, cx + R * Math.cos(a1), cy + R * Math.sin(a1),
        'L', cx + rInner * Math.cos(a1), cy + rInner * Math.sin(a1),
        'A', rInner, rInner, 0, 0, 0, cx + rInner * Math.cos(a0), cy + rInner * Math.sin(a0), 'Z'
      ].join(' ');
      var wg = s('g', { class: 'hv-sky-wedge', 'data-idx': i, tabindex: '0', role: 'button', 'aria-label': String(i + 1) });
      wg.appendChild(s('path', { d: d, fill: i % 2 === 0 ? '#232c52' : '#2a3460', stroke: '#4c5b94', 'stroke-width': 1.2, class: 'hv-wedge-bg' }));
      var tx = cx + 88 * Math.cos(am), ty = cy + 88 * Math.sin(am);
      wg.appendChild(s('text', { x: tx, y: ty + 4, 'text-anchor': 'middle', class: 'hv-sky-num', fill: '#e2e8f0' }, months[i] || String(i + 1)));
      (function (idx) {
        wg.addEventListener('click', function () { if (opts.onSelect) opts.onSelect(idx); });
        wg.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (opts.onSelect) opts.onSelect(idx); }
        });
      })(i);
      st.content.appendChild(wg);
      wedges.push({ g: wg, am: am });
    }

    // Center Earth / Babylon observer disc
    st.fgLayer.appendChild(s('circle', { cx: cx, cy: cy, r: rInner - 2, fill: '#0f172a', stroke: '#f5b301', 'stroke-width': 2 }));
    st.fgLayer.appendChild(s('text', { x: cx, y: cy + 5, 'text-anchor': 'middle', class: 'hv-sky-center', fill: '#fde68a' }, opts.centerLabel || '12'));

    // Orbiting Jupiter (Marduk) marker
    var jup = s('g', { class: 'hv-jupiter' });
    jup.appendChild(s('circle', { cx: 0, cy: 0, r: 12, fill: '#f59e0b', stroke: '#fef3c7', 'stroke-width': 2 }));
    jup.appendChild(s('line', { x1: -10, y1: -2, x2: 10, y2: -2, stroke: '#b45309', 'stroke-width': 2 }));
    jup.appendChild(s('line', { x1: -9, y1: 3, x2: 9, y2: 3, stroke: '#d97706', 'stroke-width': 1.8 }));
    st.fgLayer.appendChild(jup);

    function setSection(idx) {
      wedges.forEach(function (w, i) { w.g.classList.toggle('is-active', i === idx); });
      var a = wedges[idx] ? wedges[idx].am : -Math.PI / 2;
      var jx = cx + 114 * Math.cos(a), jy = cy + 114 * Math.sin(a);
      jup.setAttribute('transform', 'translate(' + jx.toFixed(1) + ',' + jy.toFixed(1) + ')');
    }

    setSection(opts.initial || 0);
    st.setSection = setSection;
    st.finish();
    return st;
  }

  /* ------------------------------------------------------------------ */
  /* 6. Etemenanki vs Statue of Liberty Height Comparator                */
  /* ------------------------------------------------------------------ */

  function renderHeightCompare(container, opts) {
    opts = opts || {};
    var st = createStage(container, { width: 540, height: 270, ariaLabel: opts.title || 'Height Comparison' });
    var bg = st.bgLayer;
    bg.appendChild(s('rect', { x: 0, y: 0, width: 540, height: 270, rx: 12, fill: '#fffdf8' }));
    var baseY = 232;
    [300, 200, 100, 0].forEach(function (ft) {
      var y = baseY - (ft / 320) * 192;
      bg.appendChild(s('line', { x1: 56, y1: y, x2: 510, y2: y, stroke: ft === 0 ? '#94a3b8' : '#e6dccb', 'stroke-width': ft === 0 ? 2 : 1.2, 'stroke-dasharray': ft === 0 ? '' : '4 4' }));
      bg.appendChild(s('text', { x: 48, y: y + 4, 'text-anchor': 'end', class: 'hv-ruler-txt' }, ft + ' ' + (opts.unit || 'ft')));
    });

    // 1. Mud-brick house (~20 ft -> 12px)
    var gHouse = st.part('house', null, 0.05);
    gHouse.appendChild(s('rect', { x: 86, y: baseY - 14, width: 46, height: 14, fill: '#c89b6e', stroke: '#7c5530', 'stroke-width': 1.4 }));
    gHouse.appendChild(s('text', { x: 109, y: baseY - 22, 'text-anchor': 'middle', class: 'hv-scale-val', fill: '#7c5530' }, opts.houseVal || '20 ft'));
    gHouse.appendChild(s('text', { x: 109, y: 254, 'text-anchor': 'middle', class: 'hv-scale-lbl', fill: '#475569' }, opts.houseLabel || 'House'));

    // 2. Etemenanki (~300 ft -> 180px tall, y: 52..232)
    var gZig = st.part('etemenanki', null, 0.18);
    var steps = [
      { w: 120, h: 36, y: baseY - 36, fill: '#d4a36a' },
      { w: 100, h: 34, y: baseY - 70, fill: '#deb27a' },
      { w: 80, h: 32, y: baseY - 102, fill: '#e6be8a' },
      { w: 62, h: 28, y: baseY - 130, fill: '#edd09e' },
      { w: 46, h: 26, y: baseY - 156, fill: '#f3dbad' },
      { w: 32, h: 24, y: baseY - 180, fill: '#2563eb' }
    ];
    steps.forEach(function (stStep) {
      gZig.appendChild(s('rect', { x: 245 - stStep.w / 2, y: stStep.y, width: stStep.w, height: stStep.h, fill: stStep.fill, stroke: '#785028', 'stroke-width': 1.4 }));
    });
    gZig.appendChild(s('text', { x: 245, y: 42, 'text-anchor': 'middle', class: 'hv-scale-val', fill: '#7c3aed' }, opts.zigVal || '~300 ft'));
    gZig.appendChild(s('text', { x: 245, y: 254, 'text-anchor': 'middle', class: 'hv-scale-lbl', fill: '#7c3aed' }, opts.zigLabel || 'Etemenanki'));

    // 3. Statue of Liberty (305 ft -> 183px tall, y: 49..232)
    var gLib = st.part('liberty', null, 0.30);
    // Pedestal
    gLib.appendChild(s('rect', { x: 392, y: baseY - 86, width: 58, height: 86, fill: '#cbd5e1', stroke: '#64748b', 'stroke-width': 1.5 }));
    // Statue silhouette
    gLib.appendChild(s('path', {
      d: 'M410 146 L414 82 L408 78 L416 74 L424 74 L430 60 L435 52 L438 62 L431 78 L434 146 Z',
      fill: '#5bb49f', stroke: '#2c7a6b', 'stroke-width': 1.4
    }));
    // Flame
    gLib.appendChild(s('circle', { cx: 436, cy: 49, r: 4.5, fill: '#f59e0b' }));
    gLib.appendChild(s('text', { x: 421, y: 40, 'text-anchor': 'middle', class: 'hv-scale-val', fill: '#0e9488' }, opts.libVal || '305 ft'));
    gLib.appendChild(s('text', { x: 421, y: 254, 'text-anchor': 'middle', class: 'hv-scale-lbl', fill: '#0e9488' }, opts.libLabel || 'Statue of Liberty'));

    st.finish();
    return st;
  }

  /* ------------------------------------------------------------------ */
  /* 7. Ishtar Gate Reliefs: Mušḫuššu Dragon / Adad Bull / Triple Walls  */
  /* ------------------------------------------------------------------ */

  function renderReliefInspector(container, opts) {
    opts = opts || {};
    var mode = opts.mode || 'dragon';
    var labels = opts.labels || {};
    var st = createStage(container, { width: 560, height: 290, ariaLabel: opts.title || 'Ishtar Gate Relief' });
    var bg = st.bgLayer;

    if (mode === 'walls') {
      // Triple mud-brick wall cross-section with 2 chariots & archers
      bg.appendChild(s('rect', { x: 0, y: 0, width: 560, height: 290, rx: 12, fill: '#fbf4e4' }));
      bg.appendChild(s('rect', { x: 0, y: 236, width: 560, height: 54, fill: '#e6d3b3' }));
      // Moat on left
      bg.appendChild(s('path', { d: 'M18 236 Q52 272 86 236 Z', fill: '#38bdf8' }));
      // 3 wall layers
      [
        { x: 110, y: 126, w: 66, h: 110, fill: '#d69864', lbl: '1' },
        { x: 214, y: 98, w: 132, h: 138, fill: '#c98856', lbl: '2' },
        { x: 386, y: 112, w: 78, h: 124, fill: '#d69864', lbl: '3' }
      ].forEach(function (wl, idx) {
        var g = st.part('layer' + (idx + 1), { 'data-label': labels['layer' + (idx + 1)] || ('Wall ' + (idx + 1)) }, idx * 0.12);
        g.appendChild(s('rect', { x: wl.x, y: wl.y, width: wl.w, height: wl.h, fill: wl.fill, stroke: '#7c441c', 'stroke-width': 2 }));
        // Battlements
        g.appendChild(s('rect', { x: wl.x, y: wl.y - 12, width: 14, height: 12, fill: wl.fill, stroke: '#7c441c', 'stroke-width': 1.5 }));
        g.appendChild(s('rect', { x: wl.x + wl.w - 14, y: wl.y - 12, width: 14, height: 12, fill: wl.fill, stroke: '#7c441c', 'stroke-width': 1.5 }));
        g.appendChild(s('text', { x: wl.x + wl.w / 2, y: wl.y + wl.h - 14, 'text-anchor': 'middle', class: 'hv-scale-val', fill: '#fff' }, '#' + wl.lbl));
      });
      // Two chariots side-by-side on middle wall top!
      var gChar = st.part('chariots', { 'data-label': labels.chariots || 'Two Chariots' }, 0.35);
      [234, 290].forEach(function (cx) {
        gChar.appendChild(s('rect', { x: cx, y: 74, width: 32, height: 18, rx: 3, fill: '#9a3412', stroke: '#431407', 'stroke-width': 1.5 }));
        gChar.appendChild(s('circle', { cx: cx + 8, cy: 93, r: 7, fill: '#f5b301', stroke: '#431407', 'stroke-width': 1.5 }));
        gChar.appendChild(s('circle', { cx: cx + 24, cy: 93, r: 7, fill: '#f5b301', stroke: '#431407', 'stroke-width': 1.5 }));
      });
      gChar.appendChild(badgeLabel(280, 44, labels.chariots || '2 Chariots Wide', '#d9532f'));
      // Archer on outer wall
      var gArch = st.part('archers', { 'data-label': labels.archers || 'Archers' }, 0.45);
      gArch.appendChild(s('circle', { cx: 143, cy: 102, r: 6, fill: '#26283b' }));
      gArch.appendChild(s('line', { x1: 143, y1: 108, x2: 143, y2: 125, stroke: '#26283b', 'stroke-width': 3 }));
      gArch.appendChild(s('path', { d: 'M132 104 Q122 114 132 124', fill: 'none', stroke: '#b45309', 'stroke-width': 2.2 }));
      gArch.appendChild(badgeLabel(143, 76, labels.archers || 'Archers', '#0e9488'));
      st.finish();
      return st;
    }

    // Lapis-blue glazed brick background (faience / Egyptian Blue)
    bg.appendChild(s('rect', { x: 0, y: 0, width: 560, height: 290, rx: 12, fill: '#1d4ed8' }));
    for (var row = 0; row < 10; row++) {
      var y = row * 29;
      bg.appendChild(s('line', { x1: 0, y1: y, x2: 560, y2: y, stroke: '#1e3a8a', 'stroke-width': 1.2, opacity: 0.55 }));
      for (var col = (row % 2 ? -24 : 0); col < 560; col += 56) {
        bg.appendChild(s('line', { x1: col, y1: y, x2: col, y2: y + 29, stroke: '#1e3a8a', 'stroke-width': 1.2, opacity: 0.45 }));
      }
    }
    // Decorative top/bottom golden rosette borders
    [16, 274].forEach(function (by) {
      for (var rx = 28; rx <= 532; rx += 42) {
        bg.appendChild(s('circle', { cx: rx, cy: by, r: 5, fill: '#facc15', opacity: 0.75 }));
        bg.appendChild(s('circle', { cx: rx, cy: by, r: 2.2, fill: '#fff' }));
      }
    });

    if (mode === 'bull') {
      // Bull of Adad (Babylonian rain & storm god)
      var gBull = st.part('bull', { 'data-label': labels.bull || 'Bull of Adad' }, 0.1);
      // Body
      gBull.appendChild(s('path', {
        d: 'M185 152 C190 112 248 104 332 114 C366 118 394 134 398 164 C394 188 358 192 222 192 C192 192 182 174 185 152 Z',
        fill: '#f5c542', stroke: '#92400e', 'stroke-width': 2.4
      }));
      // Head & curved horn
      gBull.appendChild(s('path', {
        d: 'M188 124 L142 132 L132 156 L160 172 L194 162 Z',
        fill: '#f5c542', stroke: '#92400e', 'stroke-width': 2.2
      }));
      gBull.appendChild(s('path', { d: 'M166 124 C154 96 132 92 126 106', fill: 'none', stroke: '#fef08a', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      gBull.appendChild(s('circle', { cx: 164, cy: 142, r: 3.5, fill: '#1e3a8a' }));
      // Legs & tufted tail
      [[206, 188, 198, 240], [238, 188, 244, 240], [344, 188, 336, 240], [374, 186, 384, 240]].forEach(function (lg) {
        gBull.appendChild(s('line', { x1: lg[0], y1: lg[1], x2: lg[2], y2: lg[3], stroke: '#f5c542', 'stroke-width': 13, 'stroke-linecap': 'round' }));
        gBull.appendChild(s('line', { x1: lg[0], y1: lg[1], x2: lg[2], y2: lg[3], stroke: '#92400e', 'stroke-width': 1.5, 'stroke-linecap': 'round' }));
      });
      gBull.appendChild(s('path', { d: 'M396 146 Q424 162 418 214', fill: 'none', stroke: '#f5c542', 'stroke-width': 6, 'stroke-linecap': 'round' }));
      gBull.appendChild(badgeLabel(280, 62, labels.bull || 'Bull of Adad (Rain & Storm)', '#2563eb'));
      st.finish();
      return st;
    }

    // Mušḫuššu Dragon of Marduk — 5 clickable anatomical parts!
    // 1. Body (scaly body)
    var gBody = st.part('body', { 'data-label': labels.body || 'Scaly body' }, 0.08);
    gBody.appendChild(s('path', {
      d: 'M198 152 C210 120 288 122 352 130 C376 134 386 154 376 172 C356 184 236 186 202 174 Z',
      fill: '#f5c542', stroke: '#92400e', 'stroke-width': 2.2
    }));
    // Scales pattern
    for (var sx = 224; sx <= 350; sx += 22) {
      gBody.appendChild(s('path', { d: 'M' + sx + ' 142 q8 8 0 16', fill: 'none', stroke: '#b45309', 'stroke-width': 1.8 }));
      gBody.appendChild(s('path', { d: 'M' + (sx + 10) + ' 150 q8 8 0 16', fill: 'none', stroke: '#b45309', 'stroke-width': 1.8 }));
    }

    // 2. Head (horned snake head + long neck)
    var gHead = st.part('head', { 'data-label': labels.head || "Horned snake's head" }, 0.16);
    gHead.appendChild(s('path', {
      d: 'M206 164 C182 146 174 106 166 84 C162 72 136 72 122 80 L114 92 L148 96 C154 114 164 152 194 176 Z',
      fill: '#f5c542', stroke: '#92400e', 'stroke-width': 2.2
    }));
    // Horn + forked tongue + eye
    gHead.appendChild(s('path', { d: 'M156 76 L168 54 L172 74', fill: '#fef08a', stroke: '#92400e', 'stroke-width': 1.6 }));
    gHead.appendChild(s('path', { d: 'M116 88 L98 86 M104 86 L96 80 M104 86 L96 92', stroke: '#ef4444', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
    gHead.appendChild(s('circle', { cx: 142, cy: 82, r: 3.2, fill: '#1e3a8a' }));

    // 3. Forelegs (lion's forelegs & paws)
    var gFore = st.part('forelegs', { 'data-label': labels.forelegs || "Lion's forelegs" }, 0.24);
    gFore.appendChild(s('path', { d: 'M216 172 L208 228 L192 232 L196 240 L224 238 L230 174 Z', fill: '#f5c542', stroke: '#92400e', 'stroke-width': 2 }));
    gFore.appendChild(s('path', { d: 'M242 174 L248 228 L234 234 L238 242 L264 238 L258 174 Z', fill: '#eab308', stroke: '#92400e', 'stroke-width': 2 }));

    // 4. Hindlegs (eagle's hind legs & talons)
    var gHind = st.part('hindlegs', { 'data-label': labels.hindlegs || "Eagle's hind legs" }, 0.32);
    gHind.appendChild(s('path', { d: 'M338 170 L328 224 L310 238 M328 224 L326 242 M328 224 L342 238', fill: 'none', stroke: '#fef08a', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    gHind.appendChild(s('path', { d: 'M366 168 L374 224 L356 238 M374 224 L374 242 M374 224 L390 236', fill: 'none', stroke: '#f5c542', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));

    // 5. Tail (scorpion stinger on tail)
    var gTail = st.part('tail', { 'data-label': labels.tail || 'Stinger on the tail' }, 0.40);
    gTail.appendChild(s('path', {
      d: 'M374 144 C414 140 436 106 426 78 C422 66 406 66 404 78',
      fill: 'none', stroke: '#f5c542', 'stroke-width': 10, 'stroke-linecap': 'round'
    }));
    gTail.appendChild(s('polygon', { points: '396,74 412,68 402,88', fill: '#ef4444', stroke: '#7f1d1d', 'stroke-width': 1.4 }));

    st.finish();
    return st;
  }

  /* ------------------------------------------------------------------ */
  /* 8. Hanging Gardens Chain Pump Irrigation Animator                   */
  /* ------------------------------------------------------------------ */

  function renderChainPump(container, opts) {
    opts = opts || {};
    var st = createStage(container, { width: 560, height: 290, ariaLabel: opts.title || 'Hanging Gardens Irrigation' });
    var bg = st.bgLayer;
    bg.appendChild(s('rect', { x: 0, y: 0, width: 560, height: 290, rx: 12, fill: '#fbf4e4' }));

    // River water source at bottom-left
    bg.appendChild(s('rect', { x: 0, y: 232, width: 220, height: 58, fill: '#2ba59b' }));
    bg.appendChild(s('text', { x: 64, y: 266, 'text-anchor': 'middle', class: 'hv-scale-lbl', fill: '#fff' }, opts.waterLabel || 'Water Source'));

    // Stepped garden terraces on right
    [
      { x: 205, y: 196, w: 325, h: 94 },
      { x: 255, y: 140, w: 255, h: 56 },
      { x: 308, y: 84, w: 180, h: 56 }
    ].forEach(function (ter) {
      bg.appendChild(s('rect', { x: ter.x, y: ter.y, width: ter.w, height: ter.h, fill: '#e5cfab', stroke: '#8c6d46', 'stroke-width': 1.6 }));
      bg.appendChild(s('path', {
        d: 'M' + (ter.x + 12) + ' ' + ter.y + ' Q' + (ter.x + ter.w * 0.4) + ' ' + (ter.y - 18) + ' ' + (ter.x + ter.w * 0.7) + ' ' + (ter.y - 6) + ' Q' + (ter.x + ter.w * 0.9) + ' ' + (ter.y - 20) + ' ' + (ter.x + ter.w - 8) + ' ' + ter.y + ' Z',
        fill: '#22a05b', stroke: '#146c3c', 'stroke-width': 1.3
      }));
    });

    // Chain pump wheels + animated belt + buckets
    var pump = s('g', { class: 'hv-pump' });
    // Belt loop (diagonal from bottom wheel (130, 232) to top wheel (292, 86))
    pump.appendChild(s('line', { x1: 118, y1: 220, x2: 280, y2: 74, stroke: '#475569', 'stroke-width': 3.5, 'stroke-dasharray': '8 6', class: 'hv-chain-up' }));
    pump.appendChild(s('line', { x1: 142, y1: 244, x2: 304, y2: 98, stroke: '#475569', 'stroke-width': 3.5, 'stroke-dasharray': '8 6', class: 'hv-chain-down' }));
    // Buckets along ascending belt
    [0.15, 0.42, 0.68, 0.92].forEach(function (f) {
      var bx = 118 + (280 - 118) * f;
      var by = 220 + (74 - 220) * f;
      pump.appendChild(s('rect', { x: bx - 8, y: by - 8, width: 14, height: 11, rx: 2, fill: '#0ea5e9', stroke: '#0369a1', 'stroke-width': 1.4, class: 'hv-bucket' }));
    });
    // Bottom & top wheels
    [[130, 232], [292, 86]].forEach(function (wh) {
      var wg = s('g', { transform: 'translate(' + wh[0] + ',' + wh[1] + ')' });
      var sp = s('g', { class: 'hv-wheel' });
      sp.appendChild(s('circle', { cx: 0, cy: 0, r: 17, fill: '#b45309', stroke: '#78350f', 'stroke-width': 2.5 }));
      sp.appendChild(s('line', { x1: -14, y1: 0, x2: 14, y2: 0, stroke: '#fef3c7', 'stroke-width': 2 }));
      sp.appendChild(s('line', { x1: 0, y1: -14, x2: 0, y2: 14, stroke: '#fef3c7', 'stroke-width': 2 }));
      wg.appendChild(sp);
      pump.appendChild(wg);
    });
    // Water flowing from top terrace down each step
    pump.appendChild(s('path', {
      d: 'M312 88 L478 88 L478 144 L498 144 L498 200 L520 200',
      fill: 'none', stroke: '#38bdf8', 'stroke-width': 4.5, 'stroke-linecap': 'round', class: 'hv-pump-water'
    }));
    st.fgLayer.appendChild(pump);

    if (opts.pumpLabel) st.fgLayer.appendChild(badgeLabel(172, 108, opts.pumpLabel, '#0369a1'));
    if (opts.terraceLabel) st.fgLayer.appendChild(badgeLabel(415, 52, opts.terraceLabel, '#1e9e5a'));

    function setRunning(on) {
      st.svg.classList.toggle('is-pumping', !!on);
    }
    setRunning(opts.running !== false);
    st.setRunning = setRunning;
    st.finish();
    return st;
  }

  HT.HistViz = {
    createStage: createStage,
    renderBabylonCity: renderBabylonCity,
    renderGeoMap: renderGeoMap,
    renderTimeline: renderTimeline,
    renderSteleScale: renderSteleScale,
    renderSkyWheel: renderSkyWheel,
    renderHeightCompare: renderHeightCompare,
    renderReliefInspector: renderReliefInspector,
    renderChainPump: renderChainPump
  };
})();
