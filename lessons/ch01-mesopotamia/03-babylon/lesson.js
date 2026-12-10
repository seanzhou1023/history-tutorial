/*
 * Lesson 1.3 — Babylon: Law, Wonders & Empires (巴比伦：法典、奇迹与帝国)
 *
 * 13 interactive slides + 12-question multi-format quiz + 12 Extra practice generators.
 * All user-facing copy lives in i18n.{en,zh}.js under "l1_3.".
 */
(function () {
  'use strict';
  var HT = window.HT;
  var util = HT.util;
  var h = util.h;
  var W = HT.W;
  var V = HT.HistViz;
  var A = HT.audio;
  var P = HT.Practice;
  var t = HT.t;
  var K = 'l1_3';

  var CITY_PARTS = ['river', 'walls', 'gate', 'way', 'ziggurat', 'gardens', 'stele'];
  var DEFENSE_PARTS = ['river', 'walls', 'gate'];
  var WONDER_PARTS = ['stele', 'ziggurat', 'way', 'gardens'];

  /* ------------------------------------------------------------------ */
  /* helpers                                                              */
  /* ------------------------------------------------------------------ */

  function tk(key, params) { return t(K + '.' + key, params); }
  function partName(p) { return tk('parts.' + p + '.name'); }
  function cityLabels() {
    var out = {};
    CITY_PARTS.forEach(function (p) { out[p] = partName(p); });
    return out;
  }
  function partTip(p) {
    return '<b>' + util.escapeHtml(partName(p)) + '</b>' + util.richInline(tk('parts.' + p + '.desc'));
  }
  function feedback(el, ok, text) {
    el.className = 'feedback-line ' + (ok ? 'ok' : 'bad');
    el.innerHTML = util.richInline(text);
  }
  function debounce(fn, ms) {
    var id;
    var d = function () { clearTimeout(id); id = setTimeout(fn, ms); };
    d.cancel = function () { clearTimeout(id); };
    return d;
  }

  function termFocus(view, base) {
    return function (part, on) {
      if (on) view.focus([part], { pulse: false });
      else if (base) view.focus(base);
      else view.clearFocus();
    };
  }

  function zoomIntro(L, view, parts, o) {
    o = o || {};
    var t1 = null, t2 = null, cancelled = false;
    t1 = setTimeout(function () {
      if (cancelled) return;
      view.zoomTo(parts, { pad: o.pad || 38, maxScale: o.maxScale || 2.1 });
      t2 = setTimeout(function () { if (!cancelled) view.zoomReset(); }, o.hold || 2300);
    }, o.delay || 650);
    function cancel() { cancelled = true; clearTimeout(t1); clearTimeout(t2); }
    L.dispose.add(cancel);
    return cancel;
  }

  function zoomButton(view, parts, cancelIntro) {
    var zoomed = false;
    var b = W.button(t('ui.zoomIn'), function () {
      if (cancelIntro) cancelIntro();
      zoomed = !zoomed;
      b.querySelector('.lbl').textContent = t(zoomed ? 'ui.zoomOut' : 'ui.zoomIn');
      if (zoomed) view.zoomTo(parts, { pad: 36 }); else view.zoomReset();
    }, 'btn-ghost btn-sm', '🔍');
    return b;
  }

  function captionBox(badge, text, part) {
    var box = h('div', { class: 'caption-box' },
      h('span', { class: 'caption-badge', 'data-part': part || '' }, badge),
      h('div', { class: 'caption-body rich', html: util.rich(text) }));
    return box;
  }

  /* ------------------------------------------------------------------ */
  /* slides (13)                                                          */
  /* ------------------------------------------------------------------ */

  var slides = [];

  /* 1 — Welcome to Ancient Babylon ------------------------------------ */
  slides.push({
    id: 'intro',
    mount: function (stage, L) {
      var sp = W.stagePanel(stage, function (host) {
        return V.renderBabylonCity(host, { animate: true, animateProcession: true, labels: cityLabels() });
      });
      var capSlot = h('div');
      sp.panel.appendChild(capSlot);

      var steps = tk('slides.intro.steps');
      var running = false;
      var timer = null;

      var animBtn = W.button(tk('slides.intro.animateBtn'), function () {
        if (running) stopAnim(); else startAnim();
      }, 'btn-primary', '▶');

      function stopAnim() {
        running = false;
        clearTimeout(timer);
        timer = null;
        animBtn.classList.remove('is-playing');
        animBtn.querySelector('.ico').textContent = '▶';
        animBtn.querySelector('.lbl').textContent = tk('slides.intro.animateBtn');
        sp.view.clearFocus();
        sp.view.zoomReset();
      }
      function startAnim() {
        running = true;
        animBtn.classList.add('is-playing');
        animBtn.querySelector('.ico').textContent = '■';
        animBtn.querySelector('.lbl').textContent = t('ui.stop');
        var i = 0;
        (function tick() {
          if (!running) return;
          var step = steps[i];
          sp.view.focus(step.part);
          sp.view.zoomTo(step.part, { pad: 44, maxScale: 1.85 });
          util.clear(capSlot);
          capSlot.appendChild(captionBox(step.badge, step.text, step.part));
          A.sfx('step');
          i++;
          timer = setTimeout(i < steps.length ? tick : stopAnim, 2500);
        })();
      }

      L.dispose.add(stopAnim);
      sp.tools.appendChild(animBtn);
      sp.tools.appendChild(W.button(t('ui.replay'), function () { stopAnim(); util.clear(capSlot); sp.view.replay(); }, 'btn-ghost', '↻'));

      return { onTerm: termFocus(sp.view) };
    }
  });

  /* 2 — Quick Prep: BCE Time & City -> Kingdom -> Empire -------------- */
  slides.push({
    id: 'prep', part: 'river',
    mount: function (stage, L) {
      var st = L.state;
      var stages = tk('slides.prep.stages');
      if (!st.stage) st.stage = 'city';

      var sp = W.stagePanel(stage, function (host) {
        return V.renderGeoMap(host, { labels: tk('mapLabels'), territory: st.stage, animate: true });
      }, { title: tk('slides.prep.scaleTitle') });

      var capSlot = h('div');
      var seg = W.segmented(stages.map(function (x) { return { value: x.id, label: x.label }; }), st.stage, function (val) {
        st.stage = val;
        A.sfx('tap');
        paintStage();
      }, { pc: 'var(--c-walls)' });
      sp.tools.appendChild(seg.el);
      sp.panel.appendChild(capSlot);

      function paintStage() {
        sp.view.setTerritory(st.stage);
        sp.view.focus(st.stage === 'city' ? ['babylon', 'euphrates'] : st.stage === 'kingdom' ? ['babylon', 'larsa'] : ['babylon', 'larsa', 'elam', 'mari'], { pulse: false, box: false });
        var info = stages.filter(function (x) { return x.id === st.stage; })[0] || stages[0];
        util.clear(capSlot);
        capSlot.appendChild(captionBox(info.badge, info.text, 'walls'));
      }
      paintStage();

      // Bottom panel: BCE countdown visual + mini-check
      var bcePanel = h('div', { class: 'panel' }, h('h4', null, '⏳ ' + tk('slides.prep.bceTitle')));
      var bar = h('div', { class: 'bce-bar' });
      tk('slides.prep.bceNodes').forEach(function (n, idx) {
        bar.appendChild(h('div', { class: 'bce-node' + (idx === 3 ? ' is-zero' : '') },
          h('b', null, n.yr), h('span', null, n.lbl)));
      });
      bcePanel.appendChild(bar);
      var opts = tk('slides.prep.bceOpts');
      bcePanel.appendChild(W.miniChoice({
        question: tk('slides.prep.bceQ'),
        options: [{ label: opts[0], correct: true }, { label: opts[1], correct: false }],
        right: tk('slides.prep.bceRight'),
        wrong: tk('slides.prep.bceWrong')
      }).el);
      stage.appendChild(bcePanel);

      return { onTerm: termFocus(sp.view) };
    }
  });

  /* 3 — Guided Tour of Babylon (with W.tour) -------------------------- */
  slides.push({
    id: 'city_tour',
    mount: function (stage, L) {
      var st = L.state;
      st.explored = st.explored || {};
      var sp = W.stagePanel(stage, function (host) {
        return V.renderBabylonCity(host, { labels: cityLabels(), animateProcession: true });
      });
      var view = sp.view;
      view.svg.classList.add('hv-glow');

      var chips = {};
      var tipPart = null;
      var counter = h('span', { class: 'muted small' });

      function placeTip() {
        if (!tipPart || !sp.host.isConnected) return;
        var el = view.parts(tipPart)[0];
        W.tip(sp.host, view, el ? view.bbox(el) : null, partTip(tipPart), { part: tipPart });
      }

      function paint() {
        CITY_PARTS.forEach(function (p) {
          chips[p].classList.toggle('is-done', !!st.explored[p]);
          chips[p].classList.toggle('is-on', p === tipPart);
        });
        counter.textContent = tk('slides.city_tour.explored', { n: Object.keys(st.explored).length, total: CITY_PARTS.length });
      }

      var tourCtl = W.tour({
        count: CITY_PARTS.length,
        start: st.tourIdx !== undefined ? st.tourIdx : -1,
        duration: function () { return 2800; },
        show: function (i, fromTour) {
          var part = CITY_PARTS[i];
          st.tourIdx = i;
          tipPart = part;
          view.focus([part], { pad: 6 });
          placeTip();
          st.explored[part] = true;
          paint();
          if (!fromTour) A.sfx('tap');
          if (Object.keys(st.explored).length === CITY_PARTS.length && !st.celebrated) {
            st.celebrated = true;
            L.dispose.timeout(function () { util.toast(tk('slides.city_tour.allDone'), 'ok'); A.sfx('done'); }, 350);
          }
        }
      });

      function showPart(p) {
        tourCtl.stop();
        var idx = CITY_PARTS.indexOf(p);
        if (idx >= 0) tourCtl.go(idx);
      }

      function focusGroup(parts) {
        tourCtl.stop();
        tipPart = null;
        W.clearTips(sp.host);
        view.focus(parts, { pad: 6 });
        paint();
      }

      view.onPartClick(function (part) {
        if (CITY_PARTS.indexOf(part) >= 0) showPart(part);
      });

      sp.tools.appendChild(tourCtl.el);
      sp.tools.appendChild(W.button(tk('slides.city_tour.defenseBtn'), function () { focusGroup(DEFENSE_PARTS); }, 'btn-sm'));
      sp.tools.appendChild(W.button(tk('slides.city_tour.wonderBtn'), function () { focusGroup(WONDER_PARTS); }, 'btn-sm'));
      sp.tools.appendChild(h('span', { class: 'spacer' }));
      sp.tools.appendChild(counter);

      var legend = h('div', { class: 'legend' });
      CITY_PARTS.forEach(function (p) {
        var c = h('button', { type: 'button', class: 'chip', 'data-part': p }, h('span', { class: 'dot' }), partName(p));
        c.addEventListener('click', function () { showPart(p); });
        chips[p] = c;
        legend.appendChild(c);
      });
      sp.panel.appendChild(legend);
      paint();

      L.dispose.add(tourCtl.stop);
      var reTip = debounce(placeTip, 120);
      L.dispose.listen(window, 'resize', reTip);
      L.dispose.add(reTip.cancel);
      if (!st.toured) {
        st.toured = true;
        L.dispose.timeout(function () { if (sp.host.isConnected) tourCtl.start(); }, 800);
      } else if (st.tourIdx >= 0) {
        requestAnimationFrame(function () { if (sp.host.isConnected) tourCtl.go(st.tourIdx); });
      }

      return {
        onTerm: function (part, on) {
          if (on) { tourCtl.stop(); tipPart = null; W.clearTips(sp.host); view.focus([part], { pulse: false }); }
          else view.clearFocus();
        }
      };
    }
  });

  /* 4 — Hammurabi: Builder & Conqueror -------------------------------- */
  slides.push({
    id: 'hammurabi', part: 'walls',
    mount: function (stage, L) {
      var st = L.state;
      var chapters = tk('slides.hammurabi.chapters');
      if (!st.chapter) st.chapter = 'builder';

      var sp = W.stagePanel(stage, function (host) {
        return V.renderGeoMap(host, { labels: tk('mapLabels'), territory: 'kingdom' });
      }, { title: tk('slides.hammurabi.chapterTitle') });

      var capSlot = h('div');
      var seg = W.segmented(chapters.map(function (c) { return { value: c.id, label: c.label }; }), st.chapter, function (v) {
        st.chapter = v;
        A.sfx('tap');
        paint();
      }, { pc: 'var(--c-walls)' });
      sp.tools.appendChild(seg.el);
      sp.panel.appendChild(capSlot);

      function paint() {
        var ch = chapters.filter(function (c) { return c.id === st.chapter; })[0] || chapters[0];
        if (st.chapter === 'builder') {
          sp.view.setTerritory('kingdom');
          sp.view.setRoute(null);
          sp.view.focus(['babylon', 'euphrates']);
        } else if (st.chapter === 'elam') {
          sp.view.setTerritory('empire');
          sp.view.setRoute('hammurabi_elam');
          sp.view.focus(['babylon', 'elam', 'larsa']);
        } else if (st.chapter === 'mari') {
          sp.view.setTerritory('empire');
          sp.view.setRoute('hammurabi_mari');
          sp.view.focus(['babylon', 'mari']);
        } else {
          sp.view.setTerritory('city');
          sp.view.setRoute(null);
          sp.view.focus(['babylon']);
        }
        util.clear(capSlot);
        capSlot.appendChild(captionBox(ch.badge, ch.text, 'walls'));
      }
      paint();

      var qPanel = h('div', { class: 'panel' }, h('h4', null, '🏛 ' + tk('slides.hammurabi.qTitle')));
      var qOpts = tk('slides.hammurabi.qOpts');
      qPanel.appendChild(W.miniChoice({
        question: tk('slides.hammurabi.qPrompt'),
        options: [
          { label: qOpts[0], correct: false },
          { label: qOpts[1], correct: true },
          { label: qOpts[2], correct: false }
        ],
        right: tk('slides.hammurabi.qRight'),
        wrong: tk('slides.hammurabi.qWrong')
      }).el);
      stage.appendChild(qPanel);

      return { onTerm: termFocus(sp.view) };
    }
  });

  /* 5 — Hammurabi's Code: 282 Laws & Judge Simulator ------------------ */
  slides.push({
    id: 'code', part: 'stele',
    mount: function (stage, L) {
      var st = L.state;
      var takeaways = tk('slides.code.takeaways');
      if (st.takeaway === undefined) st.takeaway = 0;
      if (!st.caseId) st.caseId = 'injury';
      if (!st.classId) st.classId = 'noble';

      var sp = W.stagePanel(stage, function (host) {
        return V.renderSteleScale(host, {
          steleHeight: tk('slides.code.steleHeight'),
          personHeight: tk('slides.code.personHeight'),
          steleLabel: tk('slides.code.steleLabel'),
          personLabel: tk('slides.code.personLabel')
        });
      }, { title: tk('slides.code.takeawaysTitle') });

      var grid = h('div', { class: 'law-grid' });
      var capSlot = h('div');
      var btns = takeaways.map(function (it, idx) {
        var b = h('button', { type: 'button', class: 'law-btn', 'aria-pressed': String(idx === st.takeaway) },
          h('span', { class: 'n' }, String(idx + 1)),
          h('span', null, it.short.replace(/^\d+\s*·\s*/, '')));
        b.addEventListener('click', function () {
          st.takeaway = idx;
          A.sfx('tap');
          paintTakeaway();
        });
        grid.appendChild(b);
        return b;
      });
      sp.panel.appendChild(grid);
      sp.panel.appendChild(capSlot);

      function paintTakeaway() {
        btns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === st.takeaway)); });
        util.clear(capSlot);
        capSlot.appendChild(captionBox('#' + (st.takeaway + 1), takeaways[st.takeaway].text, 'stele'));
      }
      paintTakeaway();

      // Bottom panel: Babylonian Judge interactive simulator
      var judge = h('div', { class: 'panel' },
        h('h4', null, tk('slides.code.judgeTitle')),
        h('p', { class: 'muted small', style: { margin: '0 0 10px' } }, tk('slides.code.judgeHint')));

      var cases = tk('slides.code.cases');
      var classes = tk('slides.code.classes');
      var caseSeg = W.segmented(cases.map(function (c) { return { value: c.id, label: c.label }; }), st.caseId, function (v) {
        st.caseId = v; A.sfx('tap'); paintVerdict();
      }, { pc: 'var(--c-stele)' });
      var classSeg = W.segmented(classes.map(function (c) { return { value: c.id, label: c.label }; }), st.classId, function (v) {
        st.classId = v; A.sfx('tap'); paintVerdict();
      }, { pc: 'var(--c-walls)' });

      judge.appendChild(h('div', { class: 'row', style: { marginBottom: '8px' } }, h('b', { class: 'small' }, tk('slides.code.caseLabel')), caseSeg.el));
      judge.appendChild(h('div', { class: 'row' }, h('b', { class: 'small' }, tk('slides.code.classLabel')), classSeg.el));
      var verdictSlot = h('div');
      judge.appendChild(verdictSlot);
      stage.appendChild(judge);

      function paintVerdict() {
        var v = tk('slides.code.verdicts.' + st.caseId + '_' + st.classId);
        util.clear(verdictSlot);
        verdictSlot.appendChild(h('div', { class: 'verdict-card' },
          h('div', { class: 'v-head' }, tk('slides.code.judgeTitle')),
          h('div', { class: 'v-rule', html: util.richInline(v.rule) }),
          h('div', { class: 'v-note', html: util.richInline(v.note) })));
      }
      paintVerdict();

      return { onTerm: termFocus(sp.view) };
    }
  });

  /* 6 — Babylonian Astronomy & Sky Wheel ------------------------------ */
  slides.push({
    id: 'astronomy', part: 'ziggurat',
    mount: function (stage, L) {
      var st = L.state;
      if (st.month === undefined) st.month = 0;
      if (!st.model) st.model = 'babylon';

      var months = tk('slides.astronomy.months');
      var infos = tk('slides.astronomy.monthInfo');
      var capSlot = h('div');

      var sp = W.stagePanel(stage, function (host) {
        return V.renderSkyWheel(host, {
          months: months,
          centerLabel: tk('slides.astronomy.centerLabel'),
          initial: st.month,
          onSelect: function (idx) {
            st.month = idx;
            A.sfx('step');
            paintSky();
          }
        });
      }, { title: '✨ ' + tk('slides.astronomy.wheelTitle') });

      var prevM = W.button(t('ui.prevStep'), function () { st.month = (st.month + 11) % 12; A.sfx('tap'); paintSky(); }, 'btn-sm', '‹');
      var nextM = W.button(t('ui.nextStep'), function () { st.month = (st.month + 1) % 12; A.sfx('tap'); paintSky(); }, 'btn-sm', '›');
      nextM.appendChild(nextM.querySelector('.ico'));
      sp.tools.appendChild(prevM);
      sp.tools.appendChild(nextM);
      sp.panel.appendChild(capSlot);

      function paintSky() {
        sp.view.setSection(st.month);
        util.clear(capSlot);
        capSlot.appendChild(captionBox(months[st.month] + ' / 12', infos[st.month], 'ziggurat'));
      }
      paintSky();

      // Bottom panel: Tables vs Heliocentric toggle + mini check
      var p2 = h('div', { class: 'panel' }, h('h4', null, '🔭 ' + tk('slides.astronomy.compareTitle')));
      var models = tk('slides.astronomy.models');
      var mSlot = h('div', { style: { marginBottom: '12px' } });
      var mSeg = W.segmented(models.map(function (m) { return { value: m.id, label: m.label }; }), st.model, function (v) {
        st.model = v; A.sfx('tap'); paintModel();
      }, { pc: 'var(--c-ziggurat)' });
      p2.appendChild(mSeg.el);
      p2.appendChild(mSlot);
      function paintModel() {
        var m = models.filter(function (x) { return x.id === st.model; })[0] || models[0];
        util.clear(mSlot);
        mSlot.appendChild(captionBox(m.label, m.text, 'ziggurat'));
      }
      paintModel();

      var qOpts = tk('slides.astronomy.qOpts');
      p2.appendChild(W.miniChoice({
        question: tk('slides.astronomy.qPrompt'),
        options: [
          { label: qOpts[0], correct: false },
          { label: qOpts[1], correct: true },
          { label: qOpts[2], correct: false }
        ],
        right: tk('slides.astronomy.qRight'),
        wrong: tk('slides.astronomy.qWrong')
      }).el);
      stage.appendChild(p2);

      return {};
    }
  });

  /* 7 — Etemenanki & Tower of Babel ----------------------------------- */
  slides.push({
    id: 'etemenanki', part: 'ziggurat',
    mount: function (stage, L) {
      var st = L.state;
      st.flipped = st.flipped || {};

      // Top context panel: Babylon city zoomed onto Etemenanki
      var sp = W.stagePanel(stage, function (host) {
        return V.renderBabylonCity(host, { labels: cityLabels() });
      });
      sp.view.focus('ziggurat');
      var cancel = zoomIntro(L, sp.view, 'ziggurat', { pad: 34, maxScale: 2.15 });
      sp.tools.appendChild(zoomButton(sp.view, 'ziggurat', cancel));

      // Bottom panel: Height comparison + Etiology flip cards
      var p2 = h('div', { class: 'panel' }, h('h4', null, '📏 ' + tk('slides.etemenanki.heightTitle')));
      var hHost = h('div', { class: 'stage-host' });
      p2.appendChild(hHost);
      V.renderHeightCompare(hHost, {
        unit: tk('slides.etemenanki.unit'),
        houseVal: tk('slides.etemenanki.houseVal'),
        houseLabel: tk('slides.etemenanki.houseLabel'),
        zigVal: tk('slides.etemenanki.zigVal'),
        zigLabel: tk('slides.etemenanki.zigLabel'),
        libVal: tk('slides.etemenanki.libVal'),
        libLabel: tk('slides.etemenanki.libLabel'),
        animate: true
      });
      p2.appendChild(h('h4', { style: { marginTop: '14px' } }, '🃏 ' + tk('slides.etemenanki.cardsTitle')));
      var cards = tk('slides.etemenanki.cards').map(function (c) { return Object.assign({ part: 'ziggurat' }, c); });
      p2.appendChild(W.flipCards(cards, {
        flipped: st.flipped,
        onFlip: function (idx, on) { st.flipped[idx] = on; }
      }).el);
      stage.appendChild(p2);

      return { onTerm: termFocus(sp.view, 'ziggurat') };
    }
  });

  /* 8 — Triple Walls & Blue Ishtar Gate ------------------------------- */
  slides.push({
    id: 'walls_gate', part: 'gate',
    mount: function (stage, L) {
      var st = L.state;
      if (!st.mode) st.mode = 'dragon';
      st.dragonSeen = st.dragonSeen || {};

      // Context panel zoomed to walls + gate
      var sp = W.stagePanel(stage, function (host) {
        return V.renderBabylonCity(host, { labels: cityLabels() });
      });
      sp.view.focus(['walls', 'gate']);
      var cancel = zoomIntro(L, sp.view, ['walls', 'gate'], { pad: 30, maxScale: 1.75 });
      sp.tools.appendChild(zoomButton(sp.view, ['walls', 'gate'], cancel));

      // Interactive Relief & Wall Inspector panel
      var p2 = h('div', { class: 'panel' }, h('h4', null, '🎨 ' + tk('slides.walls_gate.inspectTitle')));
      var modes = tk('slides.walls_gate.modes');
      var seg = W.segmented(modes.map(function (m) { return { value: m.id, label: m.label }; }), st.mode, function (v) {
        st.mode = v; A.sfx('tap'); renderInspector();
      }, { pc: 'var(--c-gate)' });
      p2.appendChild(seg.el);
      var iHost = h('div', { class: 'stage-host', style: { marginTop: '10px' } });
      var noteSlot = h('div');
      var progLine = h('div', { class: 'feedback-line' });
      p2.appendChild(iHost);
      p2.appendChild(noteSlot);
      p2.appendChild(progLine);
      stage.appendChild(p2);

      var curView = null;
      function renderInspector() {
        if (curView && curView.destroy) curView.destroy();
        util.clear(iHost);
        util.clear(noteSlot);
        progLine.textContent = '';
        progLine.className = 'feedback-line';

        var modeInfo = modes.filter(function (m) { return m.id === st.mode; })[0] || modes[0];
        noteSlot.appendChild(captionBox(modeInfo.label, modeInfo.note, st.mode === 'walls' ? 'walls' : 'gate'));

        var dParts = tk('slides.walls_gate.dragonParts');
        var dLabels = {};
        Object.keys(dParts).forEach(function (k) { dLabels[k] = dParts[k].name; });

        curView = V.renderReliefInspector(iHost, {
          mode: st.mode,
          labels: st.mode === 'walls' ? tk('slides.walls_gate.wallLabels') : st.mode === 'bull' ? { bull: tk('slides.walls_gate.bullLabel') } : dLabels
        });

        if (st.mode === 'dragon') {
          curView.svg.classList.add('hv-glow');
          var paintDragonCount = function () {
            var n = Object.keys(st.dragonSeen).length;
            if (n >= 5) feedback(progLine, true, tk('slides.walls_gate.dragonDone'));
            else {
              progLine.className = 'feedback-line';
              progLine.textContent = tk('slides.walls_gate.dragonHint', { n: n });
            }
          };
          paintDragonCount();
          curView.onPartClick(function (part, el) {
            if (!dParts[part]) return;
            st.dragonSeen[part] = true;
            curView.focus(part, { pad: 6 });
            A.sfx('tap');
            W.tip(iHost, curView, curView.bbox(el), '<b>' + util.escapeHtml(dParts[part].name) + '</b>' + util.richInline(dParts[part].desc), { part: 'gate' });
            paintDragonCount();
            if (Object.keys(st.dragonSeen).length === 5 && !st.dragonCelebrated) {
              st.dragonCelebrated = true;
              A.sfx('done');
            }
          });
        }
      }
      renderInspector();
      L.dispose.add(function () { if (curView && curView.destroy) curView.destroy(); });

      return { onTerm: termFocus(sp.view, ['walls', 'gate']) };
    }
  });

  /* 9 — Akitu Parade & Hanging Gardens Mystery ------------------------ */
  slides.push({
    id: 'akitu_gardens', part: 'gardens',
    mount: function (stage, L) {
      var st = L.state;
      if (!st.tab) st.tab = 'gardens';
      if (st.pumping === undefined) st.pumping = true;
      if (!st.season) st.season = 'spring';
      st.clues = st.clues || {};

      var topPanel = h('div', { class: 'panel paper' });
      var tabs = tk('slides.akitu_gardens.tabs');
      var tabSeg = W.segmented(tabs.map(function (tb) { return { value: tb.id, label: tb.label }; }), st.tab, function (v) {
        st.tab = v; A.sfx('tap'); renderTop();
      }, { pc: 'var(--c-gardens)' });
      topPanel.appendChild(tabSeg.el);
      var topBody = h('div', { style: { marginTop: '12px' } });
      topPanel.appendChild(topBody);
      stage.appendChild(topPanel);

      var curTopView = null;
      function renderTop() {
        if (curTopView && curTopView.destroy) curTopView.destroy();
        util.clear(topBody);
        if (st.tab === 'gardens') {
          topBody.appendChild(h('h4', null, '💧 ' + tk('slides.akitu_gardens.pumpTitle')));
          var host = h('div', { class: 'stage-host' });
          topBody.appendChild(host);
          curTopView = V.renderChainPump(host, {
            waterLabel: tk('slides.akitu_gardens.waterLabel'),
            pumpLabel: tk('slides.akitu_gardens.pumpLabel'),
            terraceLabel: tk('slides.akitu_gardens.terraceLabel'),
            running: st.pumping
          });
          var pumpBtn = W.button(tk(st.pumping ? 'slides.akitu_gardens.pumpOn' : 'slides.akitu_gardens.pumpOff'), function () {
            st.pumping = !st.pumping;
            curTopView.setRunning(st.pumping);
            pumpBtn.querySelector('.ico').textContent = st.pumping ? '■' : '▶';
            pumpBtn.querySelector('.lbl').textContent = tk(st.pumping ? 'slides.akitu_gardens.pumpOn' : 'slides.akitu_gardens.pumpOff');
            A.sfx('tap');
          }, 'btn-primary btn-sm', st.pumping ? '■' : '▶');
          topBody.appendChild(h('div', { class: 'panel-tools' }, pumpBtn));
        } else {
          var host2 = h('div', { class: 'stage-host' });
          topBody.appendChild(host2);
          curTopView = V.renderBabylonCity(host2, { labels: cityLabels(), animateProcession: true });
          curTopView.focus(['way', 'gate']);
          var seasons = tk('slides.akitu_gardens.akituCycle');
          var sSlot = h('div');
          var sSeg = W.segmented(seasons.map(function (x) { return { value: x.id, label: x.label }; }), st.season, function (v) {
            st.season = v; A.sfx('tap'); paintSeason();
          }, { pc: 'var(--c-way)' });
          topBody.appendChild(h('p', { class: 'muted small', style: { margin: '10px 0 6px' }, html: util.richInline(tk('slides.akitu_gardens.akituNote')) }));
          topBody.appendChild(sSeg.el);
          topBody.appendChild(sSlot);
          function paintSeason() {
            var info = seasons.filter(function (x) { return x.id === st.season; })[0] || seasons[0];
            util.clear(sSlot);
            sSlot.appendChild(captionBox(info.label, info.text, 'way'));
          }
          paintSeason();
        }
      }
      renderTop();
      L.dispose.add(function () { if (curTopView && curTopView.destroy) curTopView.destroy(); });

      // Bottom panel: Evidence detective checklist
      var detPanel = h('div', { class: 'panel' }, h('h4', null, tk('slides.akitu_gardens.detectiveTitle')));
      var list = h('div', { class: 'clue-list' });
      tk('slides.akitu_gardens.clues').forEach(function (cl, idx) {
        var open = !!st.clues[idx];
        var detailEl = h('small', { class: open ? '' : 'hidden', html: util.richInline(cl.detail) });
        var b = h('button', { type: 'button', class: 'clue-btn' + (open ? ' open' : ''), 'aria-expanded': String(open) },
          h('span', { class: 'ico', 'aria-hidden': 'true' }, open ? '📂' : '🔎'),
          h('div', null, h('b', null, cl.title), detailEl));
        b.addEventListener('click', function () {
          st.clues[idx] = !st.clues[idx];
          var isOn = st.clues[idx];
          b.classList.toggle('open', isOn);
          b.setAttribute('aria-expanded', String(isOn));
          b.querySelector('.ico').textContent = isOn ? '📂' : '🔎';
          detailEl.classList.toggle('hidden', !isOn);
          A.sfx('tap');
        });
        list.appendChild(b);
      });
      detPanel.appendChild(list);
      stage.appendChild(detPanel);

      return {};
    }
  });

  /* 10 — 1,000 Years of Invaders -------------------------------------- */
  slides.push({
    id: 'invaders', part: 'invaders',
    mount: function (stage, L) {
      var st = L.state;
      var groups = tk('slides.invaders.groups');
      if (!st.group) st.group = 'hittites';
      st.flipped = st.flipped || {};

      var sp = W.stagePanel(stage, function (host) {
        return V.renderGeoMap(host, { labels: tk('mapLabels'), route: st.group });
      }, { title: '⚔️ ' + tk('slides.invaders.routeTitle') });

      var heistPill = h('span', { class: 'heist-pill' });
      var capSlot = h('div');
      var seg = W.segmented(groups.map(function (g) { return { value: g.id, label: g.label }; }), st.group, function (v) {
        st.group = v; A.sfx('tap'); paintGroup();
      }, { pc: 'var(--c-invaders)' });
      sp.tools.appendChild(seg.el);
      sp.tools.appendChild(h('span', { class: 'spacer' }));
      sp.tools.appendChild(heistPill);
      sp.panel.appendChild(capSlot);

      function paintGroup() {
        var g = groups.filter(function (x) { return x.id === st.group; })[0] || groups[0];
        sp.view.setRoute(st.group);
        var focusMap = { hittites: ['hittites', 'babylon'], kassites: ['zagros', 'babylon'], assyrians: ['nineveh', 'babylon'] };
        sp.view.focus(focusMap[st.group] || ['babylon']);
        heistPill.textContent = '🗿 ' + tk('slides.invaders.heistLabel', { n: g.heists });
        util.clear(capSlot);
        capSlot.appendChild(captionBox(g.badge, g.text, 'invaders'));
      }
      paintGroup();

      // Bottom panel: Assyrian Kings flip cards + mini check
      var p2 = h('div', { class: 'panel' }, h('h4', null, '👑 ' + tk('slides.invaders.rulersTitle')));
      var rulers = tk('slides.invaders.rulers').map(function (r) { return Object.assign({ part: 'invaders' }, r); });
      p2.appendChild(W.flipCards(rulers, {
        flipped: st.flipped,
        onFlip: function (idx, on) { st.flipped[idx] = on; }
      }).el);
      var qOpts = tk('slides.invaders.qOpts');
      p2.appendChild(h('div', { style: { marginTop: '14px' } }, W.miniChoice({
        question: tk('slides.invaders.qPrompt'),
        options: [
          { label: qOpts[0], correct: false },
          { label: qOpts[1], correct: true },
          { label: qOpts[2], correct: false }
        ],
        right: tk('slides.invaders.qRight'),
        wrong: tk('slides.invaders.qWrong')
      }).el));
      stage.appendChild(p2);

      return { onTerm: termFocus(sp.view) };
    }
  });

  /* 11 — Neo-Babylonian Golden Age & Final Fall ----------------------- */
  slides.push({
    id: 'neobabylon', part: 'way',
    mount: function (stage, L) {
      var st = L.state;
      var msList = tk('timeline.milestones');
      if (st.msIdx === undefined) st.msIdx = 5; // Nebuchadnezzar II
      if (!st.view) st.view = 'neobabylon';

      // Top panel: Full animated 1,600-year BCE Timeline
      var capSlot = h('div');
      var tlPanel = W.stagePanel(stage, function (host) {
        return V.renderTimeline(host, {
          axisNote: tk('timeline.axisNote'),
          eras: tk('timeline.eras'),
          milestones: msList,
          onMilestone: function (idx) {
            stopTl();
            st.msIdx = idx;
            A.sfx('tap');
            paintTl();
          }
        });
      }, { title: '🕰 ' + tk('slides.neobabylon.tlTitle') });

      var tlRunning = false;
      var tlTimer = null;
      var tlBtn = W.button(tk('slides.neobabylon.tlPlay'), function () {
        if (tlRunning) stopTl(); else startTl();
      }, 'btn-primary btn-sm', '▶');

      function stopTl() {
        tlRunning = false;
        clearTimeout(tlTimer);
        tlTimer = null;
        tlBtn.classList.remove('is-playing');
        tlBtn.querySelector('.ico').textContent = '▶';
        tlBtn.querySelector('.lbl').textContent = tk('slides.neobabylon.tlPlay');
      }
      function startTl() {
        tlRunning = true;
        tlBtn.classList.add('is-playing');
        tlBtn.querySelector('.ico').textContent = '■';
        tlBtn.querySelector('.lbl').textContent = tk('slides.neobabylon.tlStop');
        var i = 0;
        (function tick() {
          if (!tlRunning) return;
          st.msIdx = i;
          paintTl();
          A.sfx('step');
          i++;
          tlTimer = setTimeout(i < msList.length ? tick : stopTl, 2200);
        })();
      }
      function paintTl() {
        var m = msList[st.msIdx] || msList[0];
        tlPanel.view.setActiveMilestone(st.msIdx);
        tlPanel.view.focus(m.era, { box: false });
        util.clear(capSlot);
        capSlot.appendChild(captionBox(m.year + ' · ' + m.label, m.note, m.era));
      }
      tlPanel.tools.appendChild(tlBtn);
      tlPanel.panel.appendChild(capSlot);
      paintTl();
      L.dispose.add(stopTl);

      // Bottom panel: Map switcher for Nebuchadnezzar Levant -> Cyrus -> Alexander
      var views = tk('slides.neobabylon.views');
      var mp = W.stagePanel(stage, function (host) {
        return V.renderGeoMap(host, { labels: tk('mapLabels'), route: st.view });
      }, { title: '🗺 ' + tk('slides.neobabylon.mapTitle') });
      var mapCap = h('div');
      var seg = W.segmented(views.map(function (v) { return { value: v.id, label: v.label }; }), st.view, function (val) {
        st.view = val; A.sfx('tap'); paintMap();
      }, { pc: 'var(--c-way)' });
      mp.tools.appendChild(seg.el);
      mp.panel.appendChild(mapCap);

      function paintMap() {
        var v = views.filter(function (x) { return x.id === st.view; })[0] || views[0];
        mp.view.setRoute(st.view);
        var focusMap = { neobabylon: ['babylon', 'levant', 'egypt'], persia: ['persia', 'babylon'], alexander: ['babylon', 'egypt'] };
        mp.view.focus(focusMap[st.view] || ['babylon']);
        util.clear(mapCap);
        mapCap.appendChild(captionBox(v.badge, v.text, st.view === 'persia' ? 'persia' : st.view === 'alexander' ? 'river' : 'way'));
      }
      paintMap();

      return {};
    }
  });

  /* 12 — Capstone Label-the-City Game --------------------------------- */
  slides.push({
    id: 'label_game',
    mount: function (stage, L) {
      var st = L.state;
      st.placed = st.placed || {};
      if (!st.order) st.order = util.shuffle(CITY_PARTS);
      if (st.picked === undefined) st.picked = st.order.filter(function (p) { return !st.placed[p]; })[0] || null;

      // Curated pin anchor placements so zero pins overlap!
      var PIN_PLACE = {
        river: 'right',
        walls: 'above',
        ziggurat: 'above',
        stele: 'above',
        gate: 'below',
        way: 'below',
        gardens: 'above'
      };

      var sp = W.stagePanel(stage, function (host) {
        return V.renderBabylonCity(host, { showLabels: false });
      });
      var view = sp.view;
      view.svg.classList.add('hv-glow');

      var bankPanel = h('div', { class: 'panel' });
      var counter = h('span', { class: 'muted small' });
      bankPanel.appendChild(h('div', { class: 'row', style: { marginBottom: '10px' } },
        h('h4', { style: { margin: '0' } }, '🏷 ' + tk('slides.label_game.bankTitle')),
        h('span', { class: 'spacer' }),
        counter));
      var bank = h('div', { class: 'label-bank' });
      var fb = h('div', { class: 'feedback-line', role: 'status', 'aria-live': 'polite' });
      var doneSlot = h('div', { style: { marginTop: '10px' } });
      bankPanel.appendChild(bank);
      bankPanel.appendChild(fb);
      bankPanel.appendChild(doneSlot);
      stage.appendChild(bankPanel);

      var chips = {};
      st.order.forEach(function (p) {
        var c = h('button', { type: 'button', class: 'chip', 'data-part': p }, h('span', { class: 'dot' }), partName(p));
        c.addEventListener('click', function () {
          if (st.placed[p]) return;
          st.picked = p;
          A.sfx('tap');
          paint();
        });
        chips[p] = c;
        bank.appendChild(c);
      });

      function placePins() {
        sp.host.querySelectorAll('.pin').forEach(function (el) { el.remove(); });
        Object.keys(st.placed).forEach(function (p) {
          var el = view.parts(p)[0];
          if (!el) return;
          el.classList.add('is-right');
          W.pin(sp.host, view, view.bbox(el), partName(p), p, PIN_PLACE[p] || 'above');
        });
      }

      function paint() {
        var n = Object.keys(st.placed).length;
        counter.textContent = tk('slides.label_game.placed', { n: n, total: CITY_PARTS.length });
        CITY_PARTS.forEach(function (p) {
          chips[p].classList.toggle('is-placed', !!st.placed[p]);
          chips[p].classList.toggle('is-on', p === st.picked && !st.placed[p]);
        });
        if (n === CITY_PARTS.length) {
          util.clear(doneSlot);
          doneSlot.appendChild(h('div', { class: 'done-banner' }, tk('slides.label_game.allDone')));
        } else if (st.picked && !fb.textContent) {
          fb.className = 'feedback-line';
          fb.innerHTML = util.richInline(tk('slides.label_game.promptPick', { name: partName(st.picked) }));
        }
      }

      view.onPartClick(function (part, el) {
        if (!st.picked || st.placed[st.picked]) return;
        view.svg.querySelectorAll('.is-wrong').forEach(function (e) { e.classList.remove('is-wrong'); });
        if (part === st.picked) {
          st.placed[part] = true;
          A.sfx('correct');
          feedback(fb, true, tk('slides.label_game.right', { name: partName(part) }));
          placePins();
          st.picked = st.order.filter(function (p) { return !st.placed[p]; })[0] || null;
          paint();
          if (Object.keys(st.placed).length === CITY_PARTS.length && !st.celebrated) {
            st.celebrated = true;
            A.sfx('done');
            util.confetti();
          }
        } else {
          el.classList.add('is-wrong');
          chips[st.picked].classList.remove('shake');
          void chips[st.picked].offsetWidth;
          chips[st.picked].classList.add('shake');
          A.sfx('wrong');
          feedback(fb, false, tk('slides.label_game.wrong', { actual: partName(part), want: partName(st.picked) }));
        }
      });

      requestAnimationFrame(function () { if (sp.host.isConnected) placePins(); });
      var rePin = debounce(placePins, 120);
      L.dispose.listen(window, 'resize', rePin);
      L.dispose.add(rePin.cancel);
      paint();

      return {};
    }
  });

  /* 13 — Color-Coded Summary Recap ------------------------------------ */
  slides.push({
    id: 'summary',
    mount: function (stage) {
      var sp = W.stagePanel(stage, function (host) {
        return V.renderBabylonCity(host, { colorParts: true, labels: cityLabels(), animateProcession: true });
      });
      var p2 = h('div', { class: 'panel' });
      var heads = tk('slides.summary.heads');
      var items = tk('slides.summary.items');
      var ul = h('ul', { class: 'recap' });
      var groups = [[0, 3], [3, 6], [6, 8]];
      groups.forEach(function (rng, gi) {
        ul.appendChild(h('li', { class: 'recap-head' }, heads[gi]));
        items.slice(rng[0], rng[1]).forEach(function (it) {
          ul.appendChild(h('li', { 'data-part': it.part },
            h('span', { class: 'dot' }),
            h('span', null, h('b', null, it.name + ' — '), it.desc)));
        });
      });
      p2.appendChild(ul);
      p2.appendChild(h('div', { class: 'row center', style: { marginTop: '18px' } },
        h('a', { class: 'btn btn-primary btn-lg', href: '#/lesson/1-3/quiz' }, t('ui.startQuiz') + ' ✎'),
        h('a', { class: 'btn btn-lg', href: '#/lesson/1-3/notes' }, '📝 ' + t('notes.link')),
        h('a', { class: 'btn btn-lg', href: '#/lesson/1-3/practice' }, '🎯 ' + t('quiz.practiceLink'))));
      stage.appendChild(p2);
      return { onTerm: termFocus(sp.view) };
    }
  });

  /* ------------------------------------------------------------------ */
  /* End-of-lesson Quiz (12 questions across all 6 question types)       */
  /* ------------------------------------------------------------------ */

  var quiz = [
    {
      id: 'q1', type: 'hotspot', answer: 'ziggurat',
      diagram: function (host) { return V.renderBabylonCity(host, { showLabels: false }); }
    },
    { id: 'q2', type: 'choice', answer: 1 },
    { id: 'q3', type: 'multi', answers: [0, 1, 3] },
    { id: 'q4', type: 'truefalse', answer: false },
    { id: 'q5', type: 'choice', answer: 0 },
    {
      id: 'q6', type: 'hotspot', answer: 'gate',
      diagram: function (host) { return V.renderBabylonCity(host, { showLabels: false }); }
    },
    {
      id: 'q7', type: 'watch', answer: 0,
      diagram: function (host) {
        var lbls = Object.assign({}, tk('mapLabels'));
        delete lbls.hittites; // don't give away the answer on the map!
        return V.renderGeoMap(host, { labels: lbls });
      },
      play: function (view, onEnd) {
        var stopped = false;
        var timers = [];
        view.setRoute(null);
        view.clearFocus();
        timers.push(setTimeout(function () {
          if (stopped) return;
          view.focus(['hittites', 'babylon']);
          view.setRoute('hittites');
        }, 120));
        timers.push(setTimeout(function () {
          if (!stopped && onEnd) onEnd();
        }, 2800));
        return {
          get playing() { return !stopped; },
          stop: function () {
            stopped = true;
            timers.forEach(clearTimeout);
            if (onEnd) onEnd();
          }
        };
      }
    },
    { id: 'q8', type: 'choice', answer: 2 },
    { id: 'q9', type: 'truefalse', answer: true },
    { id: 'q10', type: 'choice', answer: 1 },
    {
      id: 'q11', type: 'hotspot', answer: 'fall',
      diagram: function (host) {
        return V.renderTimeline(host, {
          axisNote: tk('timeline.axisNote'),
          eras: tk('timeline.eras'),
          milestones: tk('timeline.milestones').map(function (m) {
            return { year: m.year, label: '', era: m.era }; // hide labels so era knowledge is tested
          })
        });
      }
    },
    { id: 'q12', type: 'match' }
  ];

  /* ------------------------------------------------------------------ */
  /* Extra Practice Generators (12 generators: 4 x Level 1, 2, 3)        */
  /* All texts evaluated lazily inside texts() for live language switch. */
  /* ------------------------------------------------------------------ */

  var BCE_IDX = [0, 1, 2, 3, 4, 5, 6, 7];
  var RULER_IDX = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  var CODE_IDX = [0, 1, 2, 3, 4];
  var MAP_IDX = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  var SYM_IDX = [0, 1, 2, 3, 4, 5, 6, 7];
  var CAUSE_IDX = [0, 1, 2, 3, 4, 5];
  var TF_IDX = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  var MATCH_IDX = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

  var practice = [
    /* ---- LEVEL 1: BASIC (4 generators) ---- */
    {
      id: 'landmarkSpot', level: 1,
      make: function () {
        var part = P.pick(CITY_PARTS);
        return {
          type: 'hotspot', answer: part, sig: part,
          diagram: function (host) { return V.renderBabylonCity(host, { showLabels: false }); },
          texts: function () {
            return {
              prompt: tk('practice.landmarkPrompt', { name: partName(part) }),
              explain: tk('practice.landmarkExplain', { name: partName(part), desc: tk('parts.' + part + '.desc') })
            };
          }
        };
      }
    },
    {
      id: 'landmarkPurpose', level: 1,
      make: function () {
        var part = P.pick(CITY_PARTS);
        return P.choice({
          correct: part, others: CITY_PARTS, n: 4, sig: part,
          label: function (p) { return partName(p); },
          prompt: function () { return tk('practice.purposePrompt', { desc: tk('parts.' + part + '.desc') }); },
          explain: function () { return tk('practice.purposeExplain', { name: partName(part) }); }
        });
      }
    },
    {
      id: 'rulerFact', level: 1,
      make: function () {
        var idx = P.pick(RULER_IDX);
        return P.choice({
          correct: idx, others: RULER_IDX, n: 4, sig: 'r' + idx,
          label: function (i) { return tk('practice.rulers')[i].name; },
          prompt: function () { return tk('practice.rulerPrompt', { fact: tk('practice.rulers')[idx].fact }); },
          explain: function () {
            var r = tk('practice.rulers')[idx];
            return tk('practice.rulerExplain', { who: r.name, fact: r.fact });
          }
        });
      }
    },
    {
      id: 'basicTF', level: 1,
      make: function () {
        var idx = P.pick(TF_IDX);
        var item = tk('practice.tfBank')[idx];
        return P.truefalse({
          answer: item.ans, sig: 'tf' + idx,
          prompt: function () { return tk('practice.tfBank')[idx].stmt; },
          explain: function () { return tk('practice.tfBank')[idx].exp; }
        });
      }
    },

    /* ---- LEVEL 2: HARDER (4 generators) ---- */
    {
      id: 'bceCompare', level: 2,
      make: function () {
        var pair = P.sample(BCE_IDX, 2);
        var askEarlier = Math.random() < 0.5;
        var evs = tk('practice.bceEvents');
        var a = pair[0], b = pair[1];
        var early = evs[a].yr > evs[b].yr ? a : b;
        var late = early === a ? b : a;
        var correct = askEarlier ? early : late;
        var diff = evs[early].yr - evs[late].yr;
        return {
          type: 'choice', answer: correct === a ? 0 : 1, shuffle: false,
          sig: (askEarlier ? 'E' : 'L') + Math.min(a, b) + '-' + Math.max(a, b),
          texts: function () {
            var list = tk('practice.bceEvents');
            return {
              prompt: tk(askEarlier ? 'practice.bceEarlierPrompt' : 'practice.bceLaterPrompt', {
                a: list[a].label, ya: list[a].yr, b: list[b].label, yb: list[b].yr
              }),
              options: [list[a].label, list[b].label],
              explain: tk('practice.bceExplain', {
                early: list[early].label, ye: list[early].yr,
                late: list[late].label, yl: list[late].yr, diff: diff
              })
            };
          }
        };
      }
    },
    {
      id: 'codeCase', level: 2,
      make: function () {
        var idx = P.pick(CODE_IDX);
        return P.choice({
          correct: idx, others: CODE_IDX, n: 4, sig: 'c' + idx,
          label: function (i) { return tk('practice.codeCases')[i].rule; },
          prompt: function () { return tk('practice.codePrompt', { scenario: tk('practice.codeCases')[idx].scenario }); },
          explain: function () {
            var c = tk('practice.codeCases')[idx];
            return tk('practice.codeExplain', { rule: c.rule, detail: c.detail });
          }
        });
      }
    },
    {
      id: 'mapRegion', level: 2,
      make: function () {
        var idx = P.pick(MAP_IDX);
        var reg = tk('practice.mapRegions')[idx];
        return {
          type: 'hotspot', answer: reg.id, sig: reg.id,
          diagram: function (host) {
            var lbls = Object.assign({}, tk('mapLabels'));
            delete lbls[reg.id]; // hide target label so learner finds it geographically
            return V.renderGeoMap(host, { labels: lbls });
          },
          texts: function () {
            var r = tk('practice.mapRegions')[idx];
            var name = tk('mapLabels.' + r.id);
            return {
              prompt: tk('practice.mapPrompt', { name: name }),
              explain: tk('practice.mapExplain', { name: name, clue: r.clue })
            };
          }
        };
      }
    },
    {
      id: 'symbolMyth', level: 2,
      make: function () {
        var idx = P.pick(SYM_IDX);
        return P.choice({
          correct: idx, others: SYM_IDX, n: 4, sig: 's' + idx,
          label: function (i) { return tk('practice.symbols')[i].def; },
          prompt: function () { return tk('practice.symbolPrompt', { term: tk('practice.symbols')[idx].term }); },
          explain: function () {
            var s = tk('practice.symbols')[idx];
            return tk('practice.symbolExplain', { term: s.term, def: s.def });
          }
        });
      }
    },

    /* ---- LEVEL 3: ADVANCED (4 generators) ---- */
    {
      id: 'chronOrder', level: 3,
      make: function () {
        var trio = P.sample(BCE_IDX, 3);
        var evs = tk('practice.bceEvents');
        // Sort earliest (largest BCE year) -> latest (smallest BCE year)
        var sorted = trio.slice().sort(function (a, b) { return evs[b].yr - evs[a].yr; });
        var perms = [
          [sorted[0], sorted[1], sorted[2]],
          [sorted[1], sorted[0], sorted[2]],
          [sorted[0], sorted[2], sorted[1]],
          [sorted[2], sorted[1], sorted[0]]
        ];
        return {
          type: 'choice', answer: 0, sig: sorted.join('-'),
          texts: function () {
            var list = tk('practice.bceEvents');
            return {
              prompt: tk('practice.chronPrompt'),
              options: perms.map(function (seq) {
                return seq.map(function (i) { return list[i].label; }).join(' → ');
              }),
              explain: tk('practice.chronExplain', {
                y1: list[sorted[0]].yr, y2: list[sorted[1]].yr, y3: list[sorted[2]].yr
              })
            };
          }
        };
      }
    },
    {
      id: 'causeEffect', level: 3,
      make: function () {
        var idx = P.pick(CAUSE_IDX);
        return {
          type: 'choice', answer: 0, sig: 'ce' + idx,
          texts: function () {
            var c = tk('practice.causes')[idx];
            return {
              prompt: tk('practice.causePrompt', { q: c.q }),
              options: [c.right].concat(c.distractors),
              explain: c.exp
            };
          }
        };
      }
    },
    {
      id: 'timelineEra', level: 3,
      make: function () {
        var msIdx = P.int(0, 7);
        var ms = tk('timeline.milestones')[msIdx];
        return {
          type: 'hotspot', answer: ms.era, sig: 'tl' + msIdx,
          diagram: function (host) {
            return V.renderTimeline(host, {
              axisNote: tk('timeline.axisNote'),
              eras: tk('timeline.eras'),
              milestones: tk('timeline.milestones').map(function (m) {
                return { year: m.year, label: '', era: m.era };
              })
            });
          },
          texts: function () {
            var m = tk('timeline.milestones')[msIdx];
            var eraObj = tk('timeline.eras').filter(function (e) { return e.id === m.era; })[0];
            return {
              prompt: tk('practice.eraPrompt', { event: m.note }),
              explain: tk('practice.eraExplain', { eraTitle: eraObj.title, years: eraObj.years })
            };
          }
        };
      }
    },
    {
      id: 'miniMatch', level: 3,
      make: function () {
        var picks = P.sample(MATCH_IDX, 4);
        var sig = picks.slice().sort(function (a, b) { return a - b; }).join('-');
        return {
          type: 'match', sig: sig,
          texts: function () {
            var pool = tk('practice.matchPool');
            return {
              prompt: tk('practice.matchPrompt'),
              left: picks.map(function (i) { return pool[i].l; }),
              right: picks.map(function (i) { return pool[i].r; }),
              explain: tk('practice.matchExplain')
            };
          }
        };
      }
    }
  ];

  HT.registerLesson({
    id: '1-3',
    code: '1.3',
    chapter: 1,
    key: K,
    slides: slides,
    quiz: quiz,
    practice: practice
  });
})();
