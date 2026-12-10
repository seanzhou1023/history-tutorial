/*
 * lesson-view.js — slide player: renders one slide at a time (text on
 * the left, interactive stage on the right), handles keyboard navigation,
 * progress saving, and term <-> diagram highlighting.
 */
(function () {
  'use strict';
  var HT = window.HT;
  var util = HT.util;
  var h = util.h;
  var t = HT.t;

  /* ---------- progress (localStorage) ---------- */
  function readAllProgress() {
    return util.store.get('progress', {});
  }
  function getProgress(id) {
    var key = HT.normalizeLessonId ? HT.normalizeLessonId(id) : String(id);
    return readAllProgress()[key] || {};
  }
  function saveProgress(id, patch) {
    var key = HT.normalizeLessonId ? HT.normalizeLessonId(id) : String(id);
    var all = readAllProgress();
    all[key] = Object.assign({}, all[key] || {}, patch);
    util.store.set('progress', all);
    return all[key];
  }
  function clearProgress(ids, what) {
    var all = readAllProgress();
    var keys = ids ? ids.map(function (id) { return HT.normalizeLessonId ? HT.normalizeLessonId(id) : String(id); }) : Object.keys(all);
    if (ids && HT.QuizView && HT.QuizView.resetSession) keys.forEach(function (k) { HT.QuizView.resetSession(k); });
    // Saved class-notes worksheet attempts count as quiz progress too.
    var notesKeys = ids ? keys : (HT.catalog || []).filter(function (l) { return l.notes; }).map(function (l) { return l.id; });
    if (HT.NotesView) notesKeys.forEach(function (k) { HT.NotesView.clear(k); });
    keys.forEach(function (k) {
      if (!all[k]) return;
      if (what === 'quiz') {
        delete all[k].quizBest;
        delete all[k].quizLast;
        delete all[k].completed;
        delete all[k].practiceBest;
        delete all[k].practiceLast;
        delete all[k].notesBest;
        delete all[k].notesLast;
        if (!Object.keys(all[k]).length) delete all[k];
      } else {
        delete all[k];
      }
    });
    if (!ids && HT.QuizView && HT.QuizView.resetSession) HT.QuizView.resetSession(null);
    util.store.set('progress', all);
  }
  function hasProgress(id, what) {
    var p = getProgress(id);
    var attempt = !!(HT.QuizView && HT.QuizView.hasSession && HT.QuizView.hasSession(id)) ||
      !!(HT.NotesView && HT.NotesView.hasSession(id));
    var scores = p.quizBest !== undefined || p.practiceBest !== undefined || p.notesBest !== undefined;
    if (what === 'quiz') return scores || attempt;
    return p.max !== undefined || scores || attempt;
  }
  HT.progress = { get: getProgress, save: saveProgress, clear: clearProgress, has: hasProgress };

  /* ---------- plain-text helper ---------- */
  function plain(str) {
    return String(str || '')
      .replace(/^\s*>\s?/gm, '')
      .replace(/\[\[[a-z0-9_-]+\|([^\]]+)\]\]/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*\s][^*]*)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\s+/g, ' ').trim();
  }
  HT.plain = plain;

  function mount(main, lesson, startIndex) {
    var slides = lesson.slides;
    var total = slides.length;
    var index = clamp(startIndex || 0);
    var states = {};
    var dispose = null;
    var inst = null;
    var termTimer = null;

    var root = h('div', { class: 'lesson' });
    var bar = h('i');
    var count = h('div', { class: 'count' });
    var menuHolder = h('span', { class: 'lesson-menu' });
    var head = h('div', { class: 'lesson-head' }, h('div', { class: 'progress' }, bar), count, menuHolder);
    var slideEl = h('div', { class: 'slide' });

    var prevBtn = h('button', { type: 'button', class: 'btn' });
    var nextBtn = h('button', { type: 'button', class: 'btn btn-primary' });
    var dots = h('div', { class: 'dots', role: 'tablist' });
    var nav = h('nav', { class: 'slide-nav', 'aria-label': 'slides' }, prevBtn, dots, nextBtn);
    root.appendChild(head);
    root.appendChild(slideEl);
    root.appendChild(nav);
    main.appendChild(root);

    prevBtn.addEventListener('click', function () { go(index - 1); });
    nextBtn.addEventListener('click', function () {
      if (index >= total - 1) location.hash = '#/lesson/' + lesson.id + '/quiz';
      else go(index + 1);
    });

    function onKey(ev) {
      if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      var tag = (ev.target && ev.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      if (ev.key === 'ArrowRight') { ev.preventDefault(); nextBtn.click(); }
      if (ev.key === 'ArrowLeft' && index > 0) { ev.preventDefault(); go(index - 1); }
    }
    document.addEventListener('keydown', onKey);

    function clamp(i) { return Math.max(0, Math.min(total - 1, i | 0)); }

    function go(i) {
      i = clamp(i);
      location.hash = '#/lesson/' + lesson.id + '/' + (i + 1);
    }

    function teardown() {
      HT.audio.stop();
      clearTimeout(termTimer);
      if (inst && inst.destroy) { try { inst.destroy(); } catch (e) { console.error(e); } }
      if (dispose) dispose.run();
      inst = null;
      dispose = null;
    }

    function renderSlide(animate) {
      teardown();
      var sd = slides[index];
      var base = lesson.key + '.slides.' + sd.id;
      util.clear(slideEl);
      slideEl.className = 'slide' + (sd.wide ? ' full' : '');
      if (animate && !util.reducedMotion) {
        void slideEl.offsetWidth;
        slideEl.classList.add('enter');
      }

      var text = h('section', { class: 'slide-text' });
      if (HT.i18n.has(base + '.kicker')) {
        var kicker = h('p', { class: 'slide-kicker' }, t(base + '.kicker'));
        if (sd.part) kicker.style.color = 'var(--c-' + sd.part + ')';
        text.appendChild(kicker);
      }
      var title = h('h2', null, t(base + '.title'));
      if (HT.i18n.has(base + '.sub')) title.appendChild(h('span', { class: 'sub-term' }, t(base + '.sub')));
      text.appendChild(title);
      text.appendChild(h('div', { class: 'rich', html: util.rich(t(base + '.body')) }));
      if (HT.i18n.has(base + '.try')) text.appendChild(h('div', { class: 'try-tag' }, '👆 ' + t(base + '.try')));

      var stage = h('section', { class: 'slide-stage', 'aria-label': t(base + '.title') });
      slideEl.appendChild(text);
      slideEl.appendChild(stage);

      dispose = util.disposer();
      var api = {
        lesson: lesson,
        index: index,
        state: states[sd.id] || (states[sd.id] = {}),
        dispose: dispose,
        next: function () { nextBtn.click(); },
        go: go,
        t: t
      };
      try {
        inst = (sd.mount && sd.mount(stage, api)) || {};
      } catch (e) {
        console.error('[lesson] slide failed:', sd.id, e);
        inst = {};
      }
      bindTerms(text);
      var prev = getProgress(lesson.id);
      saveProgress(lesson.id, { slide: index, max: Math.max(prev.max || 0, index) });
      paintChrome();
    }

    /* Hovering / tapping a coloured term highlights that part of the diagram. */
    function bindTerms(text) {
      function part(ev) { var el = ev.target.closest && ev.target.closest('.term'); return el ? el.getAttribute('data-part') : null; }
      function on(p) { if (inst && inst.onTerm) inst.onTerm(p, true); }
      function off(p) { if (inst && inst.onTerm) inst.onTerm(p, false); }
      text.addEventListener('mouseover', function (ev) { var p = part(ev); if (p) on(p); });
      text.addEventListener('mouseout', function (ev) { var p = part(ev); if (p) off(p); });
      text.addEventListener('focusin', function (ev) { var p = part(ev); if (p) on(p); });
      text.addEventListener('focusout', function (ev) { var p = part(ev); if (p) off(p); });
      text.addEventListener('click', function (ev) {
        var p = part(ev);
        if (!p) return;
        on(p);
        clearTimeout(termTimer);
        termTimer = setTimeout(function () { off(p); }, 2500);
      });
    }

    function paintMenu() {
      util.clear(menuHolder);
      var menu = HT.W.Reset.menu(lesson, {
        onLesson: function () {
          states = {};
          if (index === 0) renderSlide(true); else go(0);
          window.scrollTo({ top: 0 });
        },
        onQuiz: paintMenu
      });
      if (menu) menuHolder.appendChild(menu);
    }

    function paintChrome() {
      paintMenu();
      var prog = getProgress(lesson.id);
      var max = Math.max(prog.max || 0, index);
      bar.style.width = ((index + 1) / (total + 1) * 100) + '%';
      count.textContent = (index + 1) + ' / ' + total;
      util.clear(prevBtn);
      prevBtn.appendChild(h('span', { class: 'ico', 'aria-hidden': 'true' }, '←'));
      prevBtn.appendChild(h('span', { class: 'lbl' }, t('ui.prev')));
      prevBtn.disabled = index === 0;
      util.clear(nextBtn);
      var last = index === total - 1;
      nextBtn.appendChild(h('span', { class: 'lbl' }, last ? t('ui.startQuiz') : t('ui.next')));
      nextBtn.appendChild(h('span', { class: 'ico', 'aria-hidden': 'true' }, last ? '✎' : '→'));
      util.clear(dots);
      slides.forEach(function (sd, i) {
        var d = h('button', {
          type: 'button', role: 'tab',
          'aria-label': (i + 1) + '. ' + t(lesson.key + '.slides.' + sd.id + '.title'),
          title: t(lesson.key + '.slides.' + sd.id + '.title'),
          class: i <= max ? 'seen' : ''
        });
        if (i === index) d.setAttribute('aria-current', 'step');
        d.addEventListener('click', function () { go(i); });
        dots.appendChild(d);
      });
      var qd = h('button', { type: 'button', class: 'quiz-dot', 'aria-label': t('ui.quiz'), title: t('ui.quiz') });
      qd.addEventListener('click', function () { location.hash = '#/lesson/' + lesson.id + '/quiz'; });
      dots.appendChild(qd);
    }

    renderSlide(true);

    return {
      show: function (i) {
        i = clamp(i);
        if (i === index) return;
        index = i;
        renderSlide(true);
        window.scrollTo({ top: 0, behavior: util.reducedMotion ? 'auto' : 'smooth' });
      },
      relang: function () { renderSlide(false); },
      destroy: function () {
        teardown();
        document.removeEventListener('keydown', onKey);
        root.remove();
      }
    };
  }

  HT.LessonView = { mount: mount };
})();
