/*
 * widgets.js — reusable interactive building blocks for lessons and quizzes.
 */
(function () {
  'use strict';
  var HT = window.HT;
  var util = HT.util;
  var h = util.h;
  var t = HT.t;

  function button(label, onClick, cls, icon) {
    var b = h('button', { type: 'button', class: 'btn ' + (cls || '') });
    if (icon) b.appendChild(h('span', { class: 'ico', 'aria-hidden': 'true' }, icon));
    b.appendChild(h('span', { class: 'lbl' }, label));
    b.addEventListener('click', onClick);
    return b;
  }

  /** Segmented button group. items: [{value, label}] */
  function segmented(items, value, onChange, o) {
    o = o || {};
    var el = h('div', { class: 'seg', role: 'group' });
    if (o.pc) el.style.setProperty('--pc', o.pc);
    var buttons = items.map(function (it) {
      var b = h('button', { type: 'button', 'aria-pressed': String(it.value === value) }, it.label);
      b.addEventListener('click', function () { set(it.value); onChange(it.value); });
      el.appendChild(b);
      return b;
    });
    function set(v) {
      value = v;
      items.forEach(function (it, i) { buttons[i].setAttribute('aria-pressed', String(it.value === v)); });
    }
    return { el: el, set: set, get value() { return value; } };
  }

  /**
   * Small inline multiple-choice check with instant feedback.
   * o: { question, options: [{label, correct}], right, wrong, onDone }
   */
  function miniChoice(o) {
    var el = h('div', { class: 'mini-q' });
    if (o.question) el.appendChild(h('div', { class: 'q', html: util.richInline(o.question) }));
    var opts = h('div', { class: 'opts' });
    var fb = h('div', { class: 'feedback-line', role: 'status', 'aria-live': 'polite' });
    var done = false;
    o.options.forEach(function (opt) {
      var b = h('button', { type: 'button', class: 'opt', html: util.richInline(opt.label) });
      b.addEventListener('click', function () {
        if (done) return;
        if (opt.correct) {
          done = true;
          b.classList.add('right');
          opts.querySelectorAll('.opt').forEach(function (x) { x.disabled = true; });
          fb.className = 'feedback-line ok';
          fb.innerHTML = '✓ ' + util.richInline(o.right || t('ui.correct'));
          HT.audio.sfx('correct');
          if (o.onDone) o.onDone(true);
        } else {
          b.classList.remove('wrong');
          void b.offsetWidth;
          b.classList.add('wrong');
          fb.className = 'feedback-line bad';
          fb.innerHTML = '✗ ' + util.richInline(o.wrong || t('ui.tryAgain'));
          HT.audio.sfx('wrong');
        }
      });
      opts.appendChild(b);
    });
    el.appendChild(opts);
    el.appendChild(fb);
    return { el: el };
  }

  /** Flip cards: items: [{front, gloss?, back, part?}] */
  function flipCards(items, o) {
    o = o || {};
    var grid = h('div', { class: 'cards' });
    items.forEach(function (it, idx) {
      var btn = h('button', {
        type: 'button', class: 'flip' + (o.flipped && o.flipped[idx] ? ' is-flipped' : ''),
        'aria-pressed': String(!!(o.flipped && o.flipped[idx]))
      });
      if (it.part) btn.setAttribute('data-part', it.part);
      var inner = h('div', { class: 'inner' },
        h('div', { class: 'face front' },
          h('div', { class: 'src' }, it.front),
          it.gloss ? h('div', { class: 'gloss' }, it.gloss) : null,
          h('div', { class: 'tap' }, t('ui.tapToFlip'))),
        h('div', { class: 'face back', html: util.richInline(it.back) }));
      btn.appendChild(inner);
      btn.addEventListener('click', function () {
        var on = btn.classList.toggle('is-flipped');
        btn.setAttribute('aria-pressed', String(on));
        HT.audio.sfx('tap');
        if (o.onFlip) o.onFlip(idx, on);
      });
      grid.appendChild(btn);
    });
    return { el: grid };
  }

  /** A paper panel holding a rendered HistViz stage; returns {panel, host, view, tools}. */
  function stagePanel(parent, renderFn, o) {
    o = o || {};
    var panel = h('div', { class: 'panel paper' + (o.className ? ' ' + o.className : '') });
    if (o.title) panel.appendChild(h('h4', null, o.title));
    var host = h('div', { class: 'stage-host' });
    panel.appendChild(host);
    parent.appendChild(panel);
    var view = renderFn(host);
    var tools = h('div', { class: 'panel-tools' });
    panel.appendChild(tools);
    return { panel: panel, host: host, view: view, tools: tools };
  }

  /** Tooltip anchored on an SVG-space rect of a stage. */
  function tip(host, view, rect, content, o) {
    o = o || {};
    clearTips(host);
    if (!rect) return null;
    var px = view.toPixels(rect, host);
    var hostW = host.clientWidth || 500;
    var hostH = host.clientHeight || 320;
    var tall = px.y < 84 && (px.y + px.h) > hostH - 48;
    var below = !tall && px.y < 84;
    var el = h('div', { class: 'tip' + (below ? ' below' : ''), role: 'status' });
    if (o.part) el.setAttribute('data-part', o.part);
    el.innerHTML = content;
    var margin = Math.min(148, hostW * 0.34);
    var x = Math.max(margin, Math.min(hostW - margin, px.x + px.w / 2));
    var y = tall ? (px.y + px.h * 0.56) : (below ? px.y + px.h : px.y);
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    host.appendChild(el);
    return el;
  }

  function clearTips(host) {
    host.querySelectorAll('.tip').forEach(function (el) { el.remove(); });
  }

  /** Coloured label pinned to an SVG-space rect. place: 'above' (default) | 'below' | 'right' */
  function pin(host, view, rect, text, part, place) {
    if (!rect) return null;
    if (place === true) place = 'below';
    place = place || 'above';
    var px = view.toPixels(rect, host);
    var el = h('div', { class: 'pin pin-' + place, 'data-part': part }, text);
    var hostW = host.clientWidth || 500;
    if (place === 'right') {
      el.style.left = Math.min(hostW - 80, px.x + px.w + 8) + 'px';
      el.style.top = (px.y + px.h / 2) + 'px';
    } else {
      var x = Math.max(58, Math.min(hostW - 58, px.x + px.w / 2));
      el.style.left = x + 'px';
      el.style.top = (place === 'below' ? px.y + px.h + 6 : Math.max(24, px.y - 6)) + 'px';
    }
    host.appendChild(el);
    return el;
  }

  /**
   * Guided-tour controls: [▶ Guided tour / ■ Stop] [‹ Prev step] [Next step ›] [n / N].
   * The step buttons are automatically disabled while the automatic tour is running.
   * o: { count, show(i, fromTour), duration(i) -> ms (default 2900), start: initial index (-1) }
   */
  function tour(o) {
    var idx = o.start !== undefined ? o.start : -1;
    var timer = null;
    var running = false;
    var tourBtn = button(t('ui.tour'), function () { if (running) stop(); else start(); }, 'btn-primary btn-sm', '▶');
    var prevBtn = button(t('ui.prevStep'), function () { go(idx - 1); }, 'btn-sm', '‹');
    var nextBtn = button(t('ui.nextStep'), function () { go(idx < 0 ? 0 : idx + 1); }, 'btn-sm', '›');
    nextBtn.appendChild(nextBtn.querySelector('.ico'));
    var counter = h('span', { class: 'muted small tour-count' });

    function sync() {
      prevBtn.disabled = running || idx <= 0;
      nextBtn.disabled = running || idx >= o.count - 1;
      tourBtn.querySelector('.ico').textContent = running ? '■' : '▶';
      tourBtn.querySelector('.lbl').textContent = running ? t('ui.stop') : t('ui.tour');
      counter.textContent = idx >= 0 ? (idx + 1) + ' / ' + o.count : '';
    }
    function show(i, fromTour) {
      idx = i;
      o.show(i, !!fromTour);
      sync();
    }
    function go(i) {
      if (running || i < 0 || i >= o.count) return;
      show(i, false);
    }
    function start() {
      if (running) return;
      running = true;
      var i = (idx >= 0 && idx < o.count - 1) ? idx + 1 : 0;
      (function tick() {
        show(i, true);
        var ms = o.duration ? o.duration(i) : 2900;
        i++;
        timer = setTimeout(i < o.count ? tick : stop, ms);
      })();
    }
    function stop() {
      clearTimeout(timer);
      timer = null;
      running = false;
      sync();
    }
    sync();
    return {
      el: h('div', { class: 'row tour-row' }, tourBtn, prevBtn, nextBtn, counter),
      start: start, stop: stop, go: go,
      get index() { return idx; },
      get running() { return running; }
    };
  }

  /** Confirmation dialog (focus starts on Cancel; Esc & backdrop cancel). */
  function confirmDialog(o) {
    return new Promise(function (resolve) {
      var opener = document.activeElement;
      var titleId = 'dlg-' + Date.now();
      var cancel = h('button', { type: 'button', class: 'btn' }, o.cancelLabel || t('ui.cancel'));
      var ok = h('button', { type: 'button', class: 'btn ' + (o.danger ? 'btn-danger' : 'btn-primary') }, o.confirmLabel || t('ui.confirm'));
      var box = h('div', { class: 'modal', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': titleId },
        h('h3', { id: titleId }, o.title),
        o.message ? h('div', { class: 'rich', html: util.rich(o.message) }) : null,
        h('div', { class: 'modal-actions' }, cancel, ok));
      var backdrop = h('div', { class: 'modal-backdrop' }, box);
      function close(result) {
        document.removeEventListener('keydown', onKey, true);
        backdrop.classList.add('closing');
        setTimeout(function () { backdrop.remove(); }, util.reducedMotion ? 0 : 160);
        if (opener && opener.focus && document.contains(opener)) opener.focus();
        resolve(result);
      }
      function onKey(ev) {
        if (ev.key === 'Escape') { ev.preventDefault(); close(false); }
        if (ev.key === 'Tab') {
          var f = [cancel, ok];
          var i = f.indexOf(document.activeElement);
          ev.preventDefault();
          f[(i + (ev.shiftKey ? f.length - 1 : 1)) % f.length].focus();
        }
      }
      cancel.addEventListener('click', function () { close(false); });
      ok.addEventListener('click', function () { close(true); });
      backdrop.addEventListener('click', function (ev) { if (ev.target === backdrop) close(false); });
      document.addEventListener('keydown', onKey, true);
      document.body.appendChild(backdrop);
      cancel.focus();
    });
  }

  function popMenu(trigger, items) {
    var menu = h('div', { class: 'pop-menu', role: 'menu' });
    var open = false;
    function build() {
      util.clear(menu);
      (typeof items === 'function' ? items() : items).forEach(function (it) {
        var b = h('button', {
          type: 'button', role: 'menuitem', class: 'pop-item' + (it.danger ? ' danger' : ''),
          disabled: !!it.disabled, 'aria-disabled': it.disabled ? 'true' : null
        },
        it.icon ? h('span', { class: 'ico', 'aria-hidden': 'true' }, it.icon) : null,
        h('span', { class: 'pop-text' }, it.label, it.note ? h('small', null, it.note) : null));
        b.addEventListener('click', function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          if (it.disabled) return;
          hide();
          it.onSelect();
        });
        menu.appendChild(b);
      });
    }
    function onDoc(ev) { if (!menu.contains(ev.target) && ev.target !== trigger) hide(); }
    function onKey(ev) { if (ev.key === 'Escape') { hide(); trigger.focus(); } }
    function show() {
      build();
      open = true;
      menu.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
      document.addEventListener('click', onDoc, true);
      document.addEventListener('keydown', onKey);
      var first = menu.querySelector('button:not([disabled])');
      if (first) first.focus();
    }
    function hide() {
      if (!open) return;
      open = false;
      menu.classList.remove('open');
      trigger.setAttribute('aria-expanded', 'false');
      document.removeEventListener('click', onDoc, true);
      document.removeEventListener('keydown', onKey);
    }
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); if (open) hide(); else show(); });
    return { el: menu, hide: hide };
  }

  /* ------------------------------------------------------------------ */
  /* Reset actions (lesson / quiz / chapter / course)                     */
  /* ------------------------------------------------------------------ */

  function lessonTitle(l) {
    var entry = (HT.findLesson && HT.findLesson(l.id)) || l;
    return t('catalog.' + entry.key + '.title');
  }

  /** Does the lesson have more than one kind of score (Extra practice or a class-notes quiz)? */
  function hasPractice(l) {
    var entry = HT.findLesson && HT.findLesson(l.id);
    return !!((entry && (entry.practice || entry.notes)) || (l.practice && l.practice.length));
  }

  function askReset(title, message, doClear, onDone) {
    return confirmDialog({ title: title, message: message, confirmLabel: t('reset.confirm'), danger: true })
      .then(function (yes) {
        if (!yes) return false;
        doClear();
        util.toast(t('reset.done'), 'ok');
        if (onDone) onDone();
        return true;
      });
  }

  var Reset = {
    lesson: function (l, onDone) {
      return askReset(t('reset.lessonTitle', { code: l.code }), t('reset.lessonMsg', { title: lessonTitle(l) }),
        function () { HT.progress.clear([l.id], 'all'); }, onDone);
    },
    quiz: function (l, onDone) {
      var both = hasPractice(l);
      return askReset(t(both ? 'reset.quizPracticeTitle' : 'reset.quizTitle', { code: l.code }),
        t(both ? 'reset.quizPracticeMsg' : 'reset.quizMsg', { title: lessonTitle(l) }),
        function () { HT.progress.clear([l.id], 'quiz'); }, onDone);
    },
    chapter: function (ch, onDone) {
      var ids = ch.lessons.filter(function (l) { return !l.soon; }).map(function (l) { return l.id; });
      return askReset(t('reset.chapterTitle', { n: ch.id }), t('reset.chapterMsg', { title: t('chapters.' + ch.key + '.title') }),
        function () { HT.progress.clear(ids, 'all'); }, onDone);
    },
    course: function (onDone) {
      return askReset(t('reset.courseTitle'), t('reset.courseMsg'), function () { HT.progress.clear(null, 'all'); }, onDone);
    },
    menu: function (l, o) {
      o = o || {};
      if (!HT.progress.has(l.id)) return null;
      var both = hasPractice(l);
      var trigger = h('button', { type: 'button', class: 'card-menu-btn', title: t('reset.menu'), 'aria-label': t('reset.menu') + ': ' + l.code }, '⋯');
      var menu = popMenu(trigger, function () {
        var hasQuiz = HT.progress.has(l.id, 'quiz');
        return [
          { label: t('reset.lesson'), icon: '↺', danger: true, onSelect: function () { Reset.lesson(l, o.onLesson); } },
          { label: t(both ? 'reset.quizPractice' : 'reset.quiz'), icon: '✎', disabled: !hasQuiz,
            note: hasQuiz ? null : t(both ? 'reset.noScores' : 'reset.noQuiz'),
            onSelect: function () { Reset.quiz(l, o.onQuiz); } }
        ];
      });
      return h('span', { class: 'menu-anchor' }, trigger, menu.el);
    }
  };

  HT.W = {
    confirm: confirmDialog,
    popMenu: popMenu,
    Reset: Reset,
    button: button,
    segmented: segmented,
    miniChoice: miniChoice,
    flipCards: flipCards,
    stagePanel: stagePanel,
    tip: tip,
    clearTips: clearTips,
    pin: pin,
    tour: tour
  };
})();
