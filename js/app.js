/*
 * app.js — boots the app: top bar (language switch, sound), hash router,
 * lazy loading of lessons.
 *
 * Routes:  #/                       home (chapters & lessons)
 *          #/lesson/1-3             chapter 1, lesson 3 (resumes where you left off)
 *          #/lesson/1-3/4           chapter 1, lesson 3, page 4
 *          #/lesson/1-3/quiz        chapter 1, lesson 3 quiz
 *          #/lesson/1-3/practice    extra practice (generated questions)
 *          #/lesson/1-3/notes       class-notes worksheet quiz (fill in the blanks)
 */
(function () {
  'use strict';
  var HT = window.HT;
  var util = HT.util;
  var h = util.h;
  var t = HT.t;

  var main = document.getElementById('main');
  var crumbs = document.getElementById('crumbs');
  var langBox = document.getElementById('langSwitch');
  var muteBtn = document.getElementById('muteBtn');

  var current = null;
  var lastRoute = null;
  var token = 0;

  function parseHash() {
    var parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    if (!parts.length) return { name: 'home' };
    if (parts[0] === 'lesson' && parts[1]) {
      var id = HT.normalizeLessonId(parts[1]);
      if (parts[2] === 'quiz') return { name: 'quiz', id: id };
      if (parts[2] === 'practice') return { name: 'practice', id: id };
      if (parts[2] === 'notes') return { name: 'notes', id: id };
      return { name: 'lesson', id: id, slide: parts[2] ? Math.max(0, parseInt(parts[2], 10) - 1 || 0) : null };
    }
    return { name: 'notfound' };
  }

  function catalogEntry(id) {
    return HT.findLesson(id);
  }

  /** Load a lesson's translation files (one per language) and its lesson.js. */
  function loadLesson(id) {
    if (HT.lessons[id]) return Promise.resolve(HT.lessons[id]);
    var entry = catalogEntry(id);
    if (!entry) return Promise.reject(new Error('Unknown lesson ' + id));
    var i18nFiles = HT.i18n.languages.map(function (l) { return entry.dir + 'i18n.' + l.code + '.js'; });
    return Promise.all(i18nFiles.map(function (f) {
      return util.loadScripts([f]).catch(function (e) { console.warn(e.message); });
    })).then(function () {
      return util.loadScripts([entry.dir + 'lesson.js']);
    }).then(function () {
      // The class-notes worksheet (optional) is loaded with the lesson.
      return entry.notes ? util.loadScripts([entry.dir + 'notes.js']) : null;
    }).then(function () {
      if (!HT.lessons[id]) throw new Error('Lesson ' + id + ' did not register');
      return HT.lessons[id];
    });
  }

  function teardown() {
    if (current && current.view && current.view.destroy) current.view.destroy();
    current = null;
    util.clear(main);
  }

  function message(text) {
    return h('div', { class: 'boot-msg' }, text, h('p', null, h('a', { class: 'btn', href: '#/' }, t('ui.home'))));
  }

  function route() {
    var r = parseHash();
    var my = ++token;
    HT.audio.stop();
    lastRoute = r;

    if (r.name === 'lesson' && current && current.type === 'lesson' && current.id === r.id) {
      current.view.show(r.slide !== null ? r.slide : 0);
      renderCrumbs();
      return;
    }

    teardown();
    renderCrumbs();
    window.scrollTo(0, 0);

    if (r.name === 'home') {
      current = { type: 'home', view: HT.HomeView.mount(main) };
      return;
    }
    if (r.name === 'lesson' || r.name === 'quiz' || r.name === 'practice' || r.name === 'notes') {
      main.appendChild(h('div', { class: 'boot-msg' }, t('ui.loading')));
      loadLesson(r.id).then(function (lesson) {
        if (my !== token) return;
        util.clear(main);
        if (r.name === 'lesson') {
          var start = r.slide;
          if (start === null) start = HT.progress.get(r.id).slide || 0;
          current = { type: 'lesson', id: r.id, view: HT.LessonView.mount(main, lesson, start) };
        } else if (r.name === 'notes') {
          current = { type: 'notes', id: r.id, view: HT.NotesView.mount(main, lesson) };
        } else {
          current = { type: r.name, id: r.id, view: HT.QuizView.mount(main, lesson, { mode: r.name }) };
        }
        main.focus({ preventScroll: true });
      }).catch(function (e) {
        console.error(e);
        if (my !== token) return;
        util.clear(main);
        main.appendChild(message(t('ui.loadError')));
      });
      return;
    }
    main.appendChild(message(t('ui.notFound')));
  }

  function renderCrumbs() {
    var r = lastRoute;
    util.clear(crumbs);
    if (!r || r.name === 'home' || r.name === 'notfound') return;
    crumbs.appendChild(h('a', { href: '#/' }, t('ui.home')));
    var entry = catalogEntry(r.id);
    if (entry) {
      if (entry.chapter) {
        crumbs.appendChild(h('span', { class: 'sep', 'aria-hidden': 'true' }, '›'));
        crumbs.appendChild(h('a', { href: '#/' },
          t('ui.chapter', { n: entry.chapter.id }) + ' · ' + t('chapters.' + entry.chapter.key + '.title')));
      }
      crumbs.appendChild(h('span', { class: 'sep', 'aria-hidden': 'true' }, '›'));
      crumbs.appendChild(h('a', { href: '#/lesson/' + r.id + '/1' },
        entry.code + ' ' + t('catalog.' + entry.key + '.title')));
    }
    if (r.name === 'quiz' || r.name === 'practice' || r.name === 'notes') {
      crumbs.appendChild(h('span', { class: 'sep', 'aria-hidden': 'true' }, '›'));
      crumbs.appendChild(h('span', null,
        r.name === 'practice' ? t('quiz.practiceLink') : r.name === 'notes' ? t('notes.link') : t('ui.quiz')));
    }
  }

  function renderLangSwitch() {
    util.clear(langBox);
    HT.i18n.languages.forEach(function (l) {
      var b = h('button', {
        type: 'button', lang: l.htmlLang, title: l.name,
        'aria-pressed': String(l.code === HT.i18n.lang)
      }, l.label);
      b.addEventListener('click', function () { HT.i18n.setLang(l.code); });
      langBox.appendChild(b);
    });
  }

  function paintTitle() {
    document.title = t('ui.appName');
  }

  function paintMute() { muteBtn.setAttribute('aria-pressed', String(HT.audio.muted)); }

  HT.i18n.onChange(function () {
    renderLangSwitch();
    renderCrumbs();
    paintTitle();
    HT.audio.stop();
    if (current && current.view && current.view.relang) current.view.relang();
  });

  muteBtn.addEventListener('click', function () {
    HT.audio.setMuted(!HT.audio.muted);
    paintMute();
    if (!HT.audio.muted) HT.audio.sfx('tap');
  });

  // Diagrams adapt to narrow screens; re-render cleanly when crossing the breakpoint.
  var wasNarrow = window.innerWidth < 640;
  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var narrow = window.innerWidth < 640;
      if (narrow === wasNarrow) return;
      wasNarrow = narrow;
      if (current && current.view && current.view.relang) current.view.relang();
    }, 200);
  });

  // Boot.
  HT.i18n.applyStatic(document);
  renderLangSwitch();
  paintMute();
  paintTitle();
  window.addEventListener('hashchange', route);
  route();
})();
