/*
 * notes-quiz.js — the "class-notes" quiz: the original worksheet, word for word,
 * where every blank is filled in.   Route: #/lesson/<id>/notes
 *
 * Data comes from HT.notes[lessonId] (see lessons/…/notes.js).
 * Two ways to answer:
 *   choice   — tap a blank and pick from 4 options in the tray at the bottom
 *   type     — type the missing words straight into the blank
 * Two ways to check:
 *   page     — fill a whole page, then press "Check this page" (like a test)
 *   instant  — every answer is checked right away; a blank only counts as correct
 *              when it was right on the first try (and without "Show answer")
 *
 * Typed answers ignore capital letters, punctuation, a leading "a/an/the/King" and
 * small spelling slips (shown with the correct spelling). Long answers can be
 * matched by key words (see `typing` in notes.js).
 *
 * The attempt is saved in localStorage (ht.notes.<lessonId>), so a learner can
 * leave and continue later, and switching language keeps everything.
 */
(function () {
  'use strict';
  var HT = window.HT;
  var util = HT.util;
  var h = util.h;
  var S = util.s;
  var t = HT.t;

  var VERSION = 1;
  var compiled = {};

  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  function storeKey(id) { return 'notes.' + id; }

  function fmt(text) {
    return util.escapeHtml(text)
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\^([^^]+)\^/g, '<sup>$1</sup>');
  }

  function strip(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    return d.textContent;
  }

  /* ------------------------------------------------------------------ */
  /* Typed-answer matching                                                */
  /* ------------------------------------------------------------------ */
  function norm(s) {
    return String(s || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')   // Mušḫuššu -> Mushussu
      .toLowerCase()
      .replace(/[\u2018\u2019'`\u00b4]/g, '')             // snake’s -> snakes
      .replace(/[\u2010-\u2015\-]/g, ' ')                  // Indo-European -> indo european
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function core(s) { return norm(s).replace(/^(?:(?:a|an|the|king)\s+)+/, '').replace(/\s+ii$/, ''); }
  function compact(s) { return core(s).replace(/\s+/g, ''); }

  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = range(b.length + 1), cur;
    for (var i = 1; i <= a.length; i++) {
      cur = [i];
      var best = i;
      for (var j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function tolerance(len) { return len >= 10 ? 2 : len >= 6 ? 1 : 0; }

  /** Does typed text match one answer? -> null | { close: true when only a small spelling slip } */
  function matchAnswer(data, raw, ans) {
    var c = compact(raw);
    if (!c) return null;
    var rule = data.rules[ans] || { alts: [], keys: null };
    var cands = [ans].concat(rule.alts);
    var i;
    for (i = 0; i < cands.length; i++) { if (compact(cands[i]) === c) return { close: false }; }
    if (rule.keys) {
      var words = ' ' + core(raw);
      var ok = rule.keys.every(function (grp) { return grp.some(function (k) { return words.indexOf(' ' + k) >= 0; }); });
      if (ok) return { close: false };
    }
    for (i = 0; i < cands.length; i++) {
      var cc = compact(cands[i]);
      var tol = tolerance(cc.length);
      // A spelling slip never changes a number ("2 layers" is not "3 layers").
      if (c.replace(/\D/g, '') !== cc.replace(/\D/g, '')) continue;
      if (tol && lev(c, cc, tol) <= tol) return { close: true };
    }
    return null;
  }

  /** Typed text for a blank -> { answer, close } | null. A grouped blank accepts any answer of its group. */
  function matchTyped(data, id, raw) {
    var bl = data.blanks[id];
    var answers = [bl.answer].concat(bl.correct.filter(function (a) { return a !== bl.answer; }));
    var best = null;
    answers.forEach(function (a) {
      var m = matchAnswer(data, raw, a);
      if (m && (!best || (best.close && !m.close))) best = { answer: a, close: m.close };
    });
    return best;
  }

  /* ------------------------------------------------------------------ */
  /* Compile the worksheet into pages → blocks → tokens, plus blanks.     */
  /* ------------------------------------------------------------------ */
  function compile(id) {
    if (compiled[id]) return compiled[id];
    var src = HT.notes && HT.notes[id];
    if (!src) return null;
    var blanks = [], groups = {}, pages = [];
    var section = '', slide = null;
    src.pages.forEach(function (blocks, pi) {
      var page = { index: pi, blocks: [], blanks: [] };
      blocks.forEach(function (b) {
        if (b.k === 'h') { section = b.text; slide = b.slide || null; }
        var blk = {
          k: b.k, n: b.n, ind: b.ind, render: b.render, page: pi, index: page.blocks.length,
          section: section, slide: slide, tokens: [], blanks: []
        };
        if (b.text) {
          var re = /\{([^}]+)\}/g, last = 0, m;
          while ((m = re.exec(b.text))) {
            if (m.index > last) blk.tokens.push({ html: fmt(b.text.slice(last, m.index)) });
            var bl = { id: blanks.length, page: pi, block: blk.index, segs: 1, group: null, answer: null, distractors: [] };
            m[1].split('|').forEach(function (part) {
              if (part.charAt(0) === '#') {
                if (/^#s\d+$/.test(part)) bl.segs = +part.slice(2);
                else if (part.indexOf('#g:') === 0) bl.group = part.slice(3);
              } else if (bl.answer === null) bl.answer = part;
              else bl.distractors.push(part);
            });
            if (bl.group) {
              var g = groups[bl.group] = groups[bl.group] || { answers: [], blanks: [] };
              g.answers.push(bl.answer);
              g.blanks.push(bl.id);
            }
            blanks.push(bl);
            blk.tokens.push({ blank: bl.id });
            blk.blanks.push(bl.id);
            page.blanks.push(bl.id);
            last = re.lastIndex;
          }
          if (last < b.text.length) blk.tokens.push({ html: fmt(b.text.slice(last)) });
        }
        page.blocks.push(blk);
      });
      pages.push(page);
    });
    // Options: the blank's own answer, the other answers of its group, then the distractors.
    blanks.forEach(function (bl) {
      var opts = [bl.answer];
      if (bl.group) groups[bl.group].answers.forEach(function (a) { if (opts.indexOf(a) < 0) opts.push(a); });
      bl.distractors.forEach(function (d) { if (opts.indexOf(d) < 0) opts.push(d); });
      bl.options = opts;
      bl.correct = bl.group ? groups[bl.group].answers.slice() : [bl.answer];
      // An empty blank is as wide as its longest option, so its length gives nothing away.
      var longest = opts.reduce(function (mx, o) { return Math.max(mx, o.length); }, 0);
      bl.width = Math.max(64, Math.min(300, Math.round(longest * 8.2 + 18)));
    });
    // Typing rules per answer.
    var typing = src.typing || {}, rules = {};
    blanks.forEach(function (bl) {
      if (rules[bl.answer]) return;
      var r = typing[bl.answer] || {};
      rules[bl.answer] = {
        alts: r.alts || [],
        keys: r.keys ? r.keys.split('+').map(function (grp) { return grp.split('/').map(norm); }) : null
      };
    });
    return (compiled[id] = { id: id, pages: pages, blanks: blanks, groups: groups, rules: rules });
  }

  /* ------------------------------------------------------------------ */
  /* State                                                                */
  /* ------------------------------------------------------------------ */
  var MAPS = ['orders', 'ans', 'lock', 'tries', 'checked', 'typed', 'matched', 'close', 'revealed'];

  function freshState(data, mode, input) {
    var st = {
      v: VERSION, n: data.blanks.length,
      mode: mode === 'instant' ? 'instant' : 'page',
      input: input === 'type' ? 'type' : 'choice',
      view: 'page', page: 0, done: null, celebrated: false
    };
    MAPS.forEach(function (k) { st[k] = {}; });
    data.blanks.forEach(function (bl) { st.orders[bl.id] = util.shuffle(range(bl.options.length)); });
    return st;
  }

  function readState(data) {
    var st = util.store.get(storeKey(data.id), null);
    if (!st || st.v !== VERSION || st.n !== data.blanks.length) return null;
    MAPS.forEach(function (k) { if (!st[k] || typeof st[k] !== 'object') st[k] = {}; });
    if (st.input !== 'type') st.input = 'choice';
    data.blanks.forEach(function (bl) {
      var o = st.orders[bl.id];
      if (!Array.isArray(o) || o.length !== bl.options.length) st.orders[bl.id] = util.shuffle(range(bl.options.length));
    });
    if (typeof st.page !== 'number' || !data.pages[st.page]) st.page = 0;
    return st;
  }

  function chosenText(data, st, id) {
    var oi = st.ans[id];
    return oi === undefined || oi === null ? null : data.blanks[id].options[oi];
  }
  /** The answer a locked blank stands for (the option picked, or the answer the typing matched). */
  function answerOf(data, st, id) { return st.input === 'type' ? (st.matched[id] || null) : chosenText(data, st, id); }
  function typedText(st, id) { return String(st.typed[id] || '').trim(); }
  /** Right on the first try, without "Show answer". */
  function isCorrect(st, id) {
    return !!st.lock[id] && !(st.tries[id] && st.tries[id].length) && !st.revealed[id];
  }
  function hasAnswers(st) {
    return Object.keys(st.ans).length > 0 || Object.keys(st.tries).length > 0 || Object.keys(st.revealed).length > 0 ||
      Object.keys(st.typed).some(function (k) { return String(st.typed[k] || '').trim() !== ''; });
  }
  function isFilled(st, id) {
    if (st.mode === 'instant') return !!st.lock[id];
    return st.input === 'type' ? typedText(st, id) !== '' : st.ans[id] !== undefined;
  }

  /** Is a group answer already used by another locked blank? */
  function groupTaken(data, st, id, answer) {
    var bl = data.blanks[id];
    if (!bl.group) return false;
    return data.groups[bl.group].blanks.some(function (o) {
      return o !== id && st.lock[o] && answerOf(data, st, o) === answer;
    });
  }

  /** Page mode: grade every unlocked blank on a page; correct blanks get locked. */
  function gradePage(data, st, p) {
    var ids = data.pages[p].blanks;
    var used = {};
    ids.forEach(function (id) {
      var bl = data.blanks[id];
      if (bl.group && st.lock[id]) (used[bl.group] = used[bl.group] || []).push(answerOf(data, st, id));
    });
    ids.forEach(function (id) {
      if (st.lock[id]) return;
      var bl = data.blanks[id];
      var answer = null, close = false;
      if (st.input === 'type') {
        var m = typedText(st, id) ? matchTyped(data, id, typedText(st, id)) : null;
        if (m) { answer = m.answer; close = m.close; }
      } else {
        var txt = chosenText(data, st, id);
        if (txt !== null && bl.correct.indexOf(txt) >= 0) answer = txt;
      }
      if (answer !== null && bl.group) {
        var u = used[bl.group] = used[bl.group] || [];
        if (u.indexOf(answer) >= 0) answer = null; else u.push(answer);
      }
      if (answer === null) return;
      st.lock[id] = true;
      if (st.input === 'type') {
        st.matched[id] = answer;
        if (close) st.close[id] = true;
      }
    });
    st.checked[p] = true;
  }

  /** The answer to show for every blank on a page. */
  function expectedAnswers(data, st, p) {
    var map = {}, taken = {};
    var ids = data.pages[p].blanks;
    ids.forEach(function (id) {
      var bl = data.blanks[id];
      if (!st.lock[id]) return;
      map[id] = answerOf(data, st, id) || bl.answer;
      if (bl.group) (taken[bl.group] = taken[bl.group] || []).push(map[id]);
    });
    ids.forEach(function (id) {
      var bl = data.blanks[id];
      if (st.lock[id]) return;
      if (!bl.group) { map[id] = bl.answer; return; }
      var tk = taken[bl.group] = taken[bl.group] || [];
      var pick = [bl.answer].concat(bl.correct).filter(function (a) { return tk.indexOf(a) < 0; })[0] || bl.answer;
      tk.push(pick);
      map[id] = pick;
    });
    return map;
  }

  function pageStats(data, st, p) {
    var ids = data.pages[p].blanks;
    var filled = 0, ok = 0;
    ids.forEach(function (id) {
      if (isFilled(st, id)) filled++;
      if (isCorrect(st, id)) ok++;
    });
    return { total: ids.length, filled: filled, ok: ok, checked: !!st.checked[p] };
  }

  function totals(data, st) {
    var ok = 0, filled = 0;
    data.blanks.forEach(function (bl) {
      if (isFilled(st, bl.id)) filled++;
      if (st.checked[bl.page] && isCorrect(st, bl.id)) ok++;
    });
    var total = data.blanks.length;
    return {
      ok: ok, total: total, filled: filled, pct: Math.round(ok / total * 100),
      allChecked: data.pages.every(function (pg, i) { return !!st.checked[i]; })
    };
  }

  /* ------------------------------------------------------------------ */
  /* View                                                                 */
  /* ------------------------------------------------------------------ */
  function mount(main, lesson) {
    var data = compile(lesson.id);
    var root = h('div', { class: 'notes-quiz' });
    main.appendChild(root);
    if (!data) {
      root.appendChild(h('div', { class: 'boot-msg' }, t('ui.loadError')));
      return { destroy: function () { root.remove(); } };
    }
    var st = readState(data) || freshState(data, 'page', 'choice');
    var active = null;
    var blankEls = {};
    var expectedNow = {};
    var footer = null;
    var tabsEl = null;
    var overallEl = null;
    var figViews = [];
    var flashTimer = null;
    var chromeRaf = 0;
    var tray = buildTray();
    document.body.appendChild(tray.el);

    function save() { util.store.set(storeKey(data.id), st); }
    function typing() { return st.input === 'type'; }
    function canEdit(id) { return !st.checked[data.blanks[id].page] && !st.lock[id]; }
    function isOpen(id) { return !isFilled(st, id); }

    function btnRight(label, fn, cls, icon) {
      var b = HT.W.button(label, fn, cls, icon);
      b.appendChild(b.querySelector('.ico'));
      return b;
    }

    function destroyFigs() {
      figViews.forEach(function (v) { try { if (v && v.destroy) v.destroy(); } catch (e) { /* ignore */ } });
      figViews = [];
    }

    function restart(mode, input) {
      st = freshState(data, mode, input);
      save();
      active = null;
      tray.hide();
      render();
    }

    /* ---------------- whole-page render ---------------- */
    function render() {
      destroyFigs();
      blankEls = {};
      footer = null;
      util.clear(root);
      root.appendChild(titleRow());
      var intro = typing() ? (st.mode === 'instant' ? 'notes.introTypeInstant' : 'notes.introType') : 'notes.intro';
      root.appendChild(h('p', { class: 'muted np-intro', html: util.richInline(t(intro)) }));
      root.appendChild(toolbar());
      tabsEl = h('div', { class: 'np-tabs', role: 'tablist', 'aria-label': t('notes.link') });
      root.appendChild(tabsEl);
      var tot = totals(data, st);
      if (st.view === 'results' && tot.allChecked) root.appendChild(resultsCard());
      else { st.view = 'page'; root.appendChild(sheet(st.page)); }
      paintTabs();
      if (typing()) { tray.hide(); return; }
      if (active !== null && (st.view !== 'page' || data.blanks[active].page !== st.page || !canEdit(active))) closeTray();
      else if (active !== null) { paintBlank(active); tray.show(active); }
    }

    function titleRow() {
      var row = h('div', { class: 'quiz-title-row' }, h('h2', { class: 'section-title' }, t('notes.title', { n: lesson.code })));
      row.appendChild(h('span', { class: 'spacer' }));
      row.appendChild(h('a', { class: 'btn btn-sm np-quiz-link', href: '#/lesson/' + lesson.id + '/quiz' }, '✎ ' + t('notes.lessonQuiz')));
      var menu = HT.W.Reset.menu(lesson, {
        onQuiz: function () { restart(st.mode, st.input); window.scrollTo({ top: 0 }); },
        onLesson: function () { location.hash = '#/lesson/' + lesson.id + '/1'; }
      });
      if (menu) row.appendChild(menu);
      return row;
    }

    /** A setting that restarts the worksheet (asks first when there are answers). */
    function settingSwitch(items, value, title, apply) {
      var seg = HT.W.segmented(items, value, function (v) {
        if (v === value) return;
        if (!hasAnswers(st)) { apply(v); return; }
        seg.set(value);
        HT.W.confirm({ title: title, message: t('notes.modeSwitchMsg'), confirmLabel: t('notes.modeSwitchConfirm') })
          .then(function (yes) { if (yes) apply(v); });
      }, { pc: 'var(--c-gate)' });
      return seg;
    }

    function toolbar() {
      var inputSeg = settingSwitch([
        { value: 'choice', label: t('notes.inputChoice') },
        { value: 'type', label: t('notes.inputType') }
      ], st.input, t('notes.inputSwitchTitle'), function (v) { restart(st.mode, v); });
      var checkSeg = settingSwitch([
        { value: 'page', label: t('notes.modePage') },
        { value: 'instant', label: t('notes.modeInstant') }
      ], st.mode, t('notes.modeSwitchTitle'), function (v) { restart(v, st.input); });
      overallEl = h('div', { class: 'np-overall' });
      paintOverall();
      return h('div', { class: 'np-toolbar' },
        h('div', { class: 'np-mode np-input-mode' }, h('span', { class: 'small muted' }, t('notes.inputLabel')), inputSeg.el),
        h('div', { class: 'np-mode np-check-mode' }, h('span', { class: 'small muted' }, t('notes.modeLabel')), checkSeg.el),
        overallEl);
    }

    function paintOverall() {
      if (!overallEl) return;
      var tot = totals(data, st);
      util.clear(overallEl);
      overallEl.appendChild(h('div', { class: 'progress' }, h('i', { style: { width: (tot.filled / tot.total * 100) + '%' } })));
      overallEl.appendChild(h('span', { class: 'small muted np-count' }, t('notes.filledAll', { n: tot.filled, total: tot.total })));
    }

    function paintTabs() {
      if (!tabsEl) return;
      util.clear(tabsEl);
      data.pages.forEach(function (pg, i) {
        var s = pageStats(data, st, i);
        var cur = st.view === 'page' && st.page === i;
        var b = h('button', {
          type: 'button', role: 'tab', class: 'np-tab' + (s.checked ? ' done' : ''), 'aria-selected': String(cur)
        },
        h('b', null, t('notes.page', { n: i + 1 })),
        h('small', null, s.checked ? '✓ ' + s.ok + '/' + s.total : s.filled + '/' + s.total));
        if (cur) b.setAttribute('aria-current', 'page');
        b.addEventListener('click', function () { goPage(i); });
        tabsEl.appendChild(b);
      });
      var tot = totals(data, st);
      var rb = h('button', {
        type: 'button', role: 'tab', class: 'np-tab np-tab-results' + (tot.allChecked ? ' done' : ''),
        disabled: !tot.allChecked, 'aria-selected': String(st.view === 'results')
      },
      h('b', null, '🏁 ' + t('notes.results')),
      h('small', null, tot.allChecked ? tot.pct + '%' : '—'));
      if (st.view === 'results') rb.setAttribute('aria-current', 'page');
      rb.addEventListener('click', showResults);
      tabsEl.appendChild(rb);
    }

    function refreshChrome() {
      paintOverall();
      paintTabs();
      if (footer) footer.paint();
    }

    /** Typing updates the counters at most once per frame. */
    function scheduleChrome() {
      cancelAnimationFrame(chromeRaf);
      chromeRaf = requestAnimationFrame(refreshChrome);
    }

    function scrollToTopOf(el) {
      if (!el) return;
      var top = el.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top: Math.max(0, top), behavior: util.reducedMotion ? 'auto' : 'smooth' });
    }

    function goPage(i) {
      closeTray();
      st.view = 'page';
      st.page = i;
      save();
      render();
      scrollToTopOf(root.querySelector('.np-tabs'));
    }

    function showResults() {
      if (!totals(data, st).allChecked) return;
      closeTray();
      var toastEl = document.getElementById('ht-toast');
      if (toastEl) toastEl.classList.remove('show');
      st.view = 'results';
      save();
      render();
      window.scrollTo({ top: 0 });
    }

    /* ---------------- the worksheet page ---------------- */
    function sheet(p) {
      var pg = data.pages[p];
      expectedNow = expectedAnswers(data, st, p);
      var el = h('article', { class: 'np-sheet' + (typing() ? ' typing' : ''), 'aria-label': t('notes.pageOf', { n: p + 1, total: data.pages.length }) });
      el.appendChild(h('div', { class: 'np-pageno' }, t('notes.pageOf', { n: p + 1, total: data.pages.length })));
      pg.blocks.forEach(function (blk) {
        var b = blockEl(blk, true);
        if (b) el.appendChild(b);
      });
      el.appendChild(h('div', { class: 'np-clear' }));
      footer = pageFooter(p);
      el.appendChild(footer.el);
      return el;
    }

    function blockEl(blk, live, exp) {
      if (blk.k === 'fig') {
        if (!live || !blk.render) return null;
        var fig = h('div', { class: 'np-fig', 'aria-hidden': 'true' });
        try { var v = blk.render(fig); if (v) figViews.push(v); } catch (e) { console.error(e); }
        return fig;
      }
      var tag = blk.k === 'part' ? 'h3' : blk.k === 'h' ? 'h4' : 'div';
      var el = h(tag, { class: 'np-' + blk.k + (blk.ind ? ' np-ind' : '') });
      if (blk.k === 'ol') el.appendChild(h('span', { class: 'np-n' }, blk.n + '.'));
      blk.tokens.forEach(function (tok) {
        if (tok.html !== undefined) el.appendChild(h('span', { html: tok.html }));
        else el.appendChild(live ? blankEl(tok.blank) : staticBlank(tok.blank, exp || {}));
      });
      if (live && blk.k === 'h' && blk.slide && st.checked[blk.page]) {
        el.appendChild(h('a', { class: 'np-review-link', href: '#/lesson/' + lesson.id + '/' + blk.slide }, '📖 ' + t('notes.reviewSection')));
      }
      return el;
    }

    function blankEl(id) {
      var b;
      if (typing()) {
        b = h('span', { class: 'np-blank', 'data-b': String(id) });
        b.addEventListener('click', function (ev) {
          var inp = b.querySelector('input.np-input');
          if (inp && ev.target === b) inp.focus();
        });
      } else {
        b = h('span', { class: 'np-blank', role: 'button', tabindex: '0', 'data-b': String(id) });
        b.addEventListener('click', function () { activate(id); });
        b.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); activate(id); }
        });
      }
      blankEls[id] = b;
      paintBlank(id);
      return b;
    }

    function blankWidth(bl) {
      return Math.round(bl.width * (window.innerWidth < 640 ? 0.72 : 1));
    }

    /** What a locked or checked blank shows: [content nodes, class, aria label]. */
    function resultView(id, pos, exp) {
      var bl = data.blanks[id];
      var tries = st.tries[id] || [];
      var answer = answerOf(data, st, id);
      var shown = typing() ? (typedText(st, id) || answer) : answer;
      if (isCorrect(st, id)) {
        var nodes = [h('span', { class: 'np-ans' }, shown), h('span', { class: 'np-mark', 'aria-hidden': 'true' }, '✓')];
        if (typing() && st.close[id]) nodes.push(h('span', { class: 'np-spell' }, t('notes.spelling', { word: answer })));
        return { nodes: nodes, cls: 'ok', label: t('notes.blankRight', { n: pos, answer: shown }) };
      }
      var wrong, right;
      if (st.lock[id]) {
        // Instant mode: right after a wrong try, or answer shown.
        wrong = tries.length ? (typing() ? tries[0] : bl.options[tries[0]]) : '—';
        right = answer || bl.answer;
      } else {
        wrong = typing() ? (typedText(st, id) || '—') : (chosenText(data, st, id) || '—');
        right = exp[id] || bl.answer;
      }
      return {
        nodes: [h('span', { class: 'np-ans' }, h('s', null, wrong), ' ', h('span', { class: 'np-fix' }, right))],
        cls: st.lock[id] ? 'retried' : 'bad',
        label: t('notes.blankWrong', { n: pos, answer: wrong, right: right })
      };
    }

    function paintBlank(id) {
      var b = blankEls[id];
      if (!b) return;
      var bl = data.blanks[id];
      var tries = st.tries[id] || [];
      var pos = data.pages[bl.page].blanks.indexOf(id) + 1;
      var editable = canEdit(id);

      if (typing() && editable) {
        var inp = b.querySelector('input.np-input');
        if (!inp) { util.clear(b); inp = makeInput(id, pos); b.appendChild(inp); }
        var rev = b.querySelector('.np-reveal');
        if (st.mode === 'instant' && tries.length && !rev) {
          rev = h('button', { type: 'button', class: 'np-reveal' }, '💡 ' + t('notes.showAnswer'));
          rev.addEventListener('click', function () { reveal(id); });
          b.appendChild(rev);
        }
        b.className = 'np-blank typing' + (tries.length ? ' tried' : '');
        return;
      }

      var ans = chosenText(data, st, id);
      var cls = 'np-blank';
      var label;
      util.clear(b);
      if (st.lock[id] || st.checked[bl.page]) {
        var view = resultView(id, pos, expectedNow);
        view.nodes.forEach(function (n) { b.appendChild(n); });
        cls += ' ' + view.cls;
        label = view.label;
      } else if (ans !== null) {
        cls += ' filled';
        b.appendChild(h('span', { class: 'np-ans' }, ans));
        label = t('notes.blankFilled', { n: pos, answer: ans });
      } else {
        cls += ' empty' + (tries.length ? ' tried' : '');
        var width = blankWidth(bl);
        var gap = 8;
        var segW = Math.max(26, Math.round((width - gap * (bl.segs - 1)) / bl.segs));
        for (var i = 0; i < bl.segs; i++) b.appendChild(h('span', { class: 'np-seg', style: { width: segW + 'px' } }));
        label = t('notes.blankEmpty', { n: pos });
      }
      if (id === active) cls += ' active';
      if (!editable) cls += ' locked';
      b.className = cls;
      if (!typing()) {
        b.setAttribute('aria-label', label);
        b.setAttribute('aria-disabled', String(!editable));
      } else {
        b.setAttribute('aria-label', label);
      }
    }

    function staticBlank(id, exp) {
      var pos = data.pages[data.blanks[id].page].blanks.indexOf(id) + 1;
      var view = resultView(id, pos, exp);
      var el = h('span', { class: 'np-blank static ' + view.cls });
      view.nodes.forEach(function (n) { el.appendChild(n); });
      return el;
    }

    function flash(id) {
      var b = blankEls[id];
      if (!b) return;
      b.classList.remove('flash-bad');
      void b.offsetWidth;
      b.classList.add('flash-bad');
      clearTimeout(flashTimer);
      flashTimer = setTimeout(function () { if (b) b.classList.remove('flash-bad'); }, 700);
    }

    /* ---------------- typing ---------------- */
    var measureCtx = null;
    /** Grow a text field to fit what was typed (CSS max-width keeps it inside the line). */
    function fitInput(inp, base) {
      if (!inp.isConnected) return;
      var cs = getComputedStyle(inp);
      measureCtx = measureCtx || document.createElement('canvas').getContext('2d');
      measureCtx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      var w = Math.ceil(measureCtx.measureText(inp.value || '').width + 18);
      inp.style.width = Math.max(base, w) + 'px';
    }

    function makeInput(id, pos) {
      var bl = data.blanks[id];
      var base = blankWidth(bl);
      var inp = h('input', {
        type: 'text', class: 'np-input', 'data-b': String(id),
        placeholder: bl.segs > 1 ? t('notes.wordsHint', { n: bl.segs }) : '',
        autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false',
        enterkeyhint: st.mode === 'instant' ? 'done' : 'next',
        'aria-label': t('notes.typeLabel', { n: pos }),
        style: { width: base + 'px' }
      });
      inp.value = st.typed[id] || '';
      inp.addEventListener('input', function () {
        st.typed[id] = inp.value;
        save();
        fitInput(inp, base);
        scheduleChrome();
      });
      inp.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); typedEnter(id); }
      });
      if (inp.value) requestAnimationFrame(function () { fitInput(inp, base); });
      return inp;
    }

    function inputOf(id) {
      var b = blankEls[id];
      return b ? b.querySelector('input.np-input') : null;
    }

    function focusInput(id, select) {
      var inp = inputOf(id);
      if (!inp) return false;
      inp.focus({ preventScroll: true });
      if (select) inp.select();
      var r = inp.getBoundingClientRect();
      if (r.top < 80 || r.bottom > window.innerHeight - 40) {
        window.scrollTo({ top: Math.max(0, window.scrollY + r.top - window.innerHeight / 3), behavior: util.reducedMotion ? 'auto' : 'smooth' });
      }
      return true;
    }

    /** Move to the next blank that still needs an answer (in page mode, simply the next blank). */
    function focusNextTyped(id) {
      var ids = data.pages[data.blanks[id].page].blanks;
      var at = ids.indexOf(id);
      var k, cand;
      if (st.mode === 'page') {
        for (k = at + 1; k < ids.length; k++) { if (canEdit(ids[k])) { focusInput(ids[k]); return; } }
      } else {
        for (k = 1; k < ids.length; k++) {
          cand = ids[(at + k) % ids.length];
          if (canEdit(cand)) { focusInput(cand); return; }
        }
      }
      var cur = inputOf(id);
      if (cur) cur.blur();
      if (footer && footer.checkBtn) {
        footer.el.scrollIntoView({ behavior: util.reducedMotion ? 'auto' : 'smooth', block: 'center' });
        footer.checkBtn.focus({ preventScroll: true });
      }
    }

    function typedEnter(id) {
      if (!canEdit(id)) return;
      if (st.mode !== 'instant') { focusNextTyped(id); return; }
      var raw = typedText(st, id);
      if (!raw) return;
      var p = data.blanks[id].page;
      var m = matchTyped(data, id, raw);
      if (m && groupTaken(data, st, id, m.answer)) m = null;
      if (m) {
        st.lock[id] = true;
        st.matched[id] = m.answer;
        if (m.close) st.close[id] = true;
        HT.audio.sfx('correct');
        save();
        paintBlank(id);
        if (pageComplete(p)) return;
        refreshChrome();
        focusNextTyped(id);
      } else {
        var tr = st.tries[id] = st.tries[id] || [];
        if (tr.indexOf(raw) < 0) tr.push(raw);
        HT.audio.sfx('wrong');
        save();
        paintBlank(id);
        flash(id);
        refreshChrome();
        focusInput(id, true);
      }
    }

    /** Instant typing: give up on a blank — show the answer (counts as a mistake). */
    function reveal(id) {
      if (!canEdit(id)) return;
      var bl = data.blanks[id];
      var answer = bl.answer;
      if (bl.group) {
        answer = [bl.answer].concat(bl.correct).filter(function (a) { return !groupTaken(data, st, id, a); })[0] || bl.answer;
      }
      st.revealed[id] = true;
      st.lock[id] = true;
      st.matched[id] = answer;
      st.typed[id] = answer;
      HT.audio.sfx('tap');
      save();
      paintBlank(id);
      if (pageComplete(bl.page)) return;
      refreshChrome();
      focusNextTyped(id);
    }

    /** Instant mode: is every blank on the page done? Then the page is checked. */
    function pageComplete(p) {
      if (!data.pages[p].blanks.every(function (x) { return st.lock[x]; })) return false;
      st.checked[p] = true;
      save();
      closeTray();
      pageDone(p);
      return true;
    }

    /* ---------------- picking answers (choice mode) ---------------- */
    function activate(id) {
      if (typing()) { focusInput(id); return; }
      if (!canEdit(id)) return;
      var prev = active;
      active = id;
      if (prev !== null && prev !== id) paintBlank(prev);
      paintBlank(id);
      tray.show(id);
      scrollToBlank(id);
    }

    function closeTray() {
      var prev = active;
      active = null;
      if (prev !== null) paintBlank(prev);
      tray.hide();
    }

    function step(delta) {
      if (active === null) return;
      var ids = data.pages[data.blanks[active].page].blanks.filter(canEdit);
      var nx = ids[ids.indexOf(active) + delta];
      if (nx !== undefined) activate(nx);
    }

    function advance(id) {
      var ids = data.pages[data.blanks[id].page].blanks;
      var at = ids.indexOf(id);
      for (var k = 1; k < ids.length; k++) {
        var cand = ids[(at + k) % ids.length];
        if (isOpen(cand) && canEdit(cand)) { activate(cand); return; }
      }
      closeTray();
      if (st.mode === 'page' && footer && footer.checkBtn) {
        util.toast(t('notes.allFilled'), 'ok');
        var fb = footer.el;
        setTimeout(function () {
          if (!fb.isConnected) return;
          fb.scrollIntoView({ behavior: util.reducedMotion ? 'auto' : 'smooth', block: 'center' });
          if (footer && footer.checkBtn) footer.checkBtn.focus({ preventScroll: true });
        }, 80);
      }
    }

    function choose(id, oi) {
      if (!canEdit(id)) return;
      var bl = data.blanks[id];
      if (st.mode === 'instant') {
        var txt = bl.options[oi];
        if (bl.correct.indexOf(txt) >= 0 && !groupTaken(data, st, id, txt)) {
          st.ans[id] = oi;
          st.lock[id] = true;
          HT.audio.sfx('correct');
          save();
          paintBlank(id);
          if (pageComplete(bl.page)) return;
          refreshChrome();
          advance(id);
        } else {
          var tr = st.tries[id] = st.tries[id] || [];
          if (tr.indexOf(oi) < 0) tr.push(oi);
          HT.audio.sfx('wrong');
          save();
          paintBlank(id);
          flash(id);
          tray.show(id);
          tray.note(t('notes.tryAgainShort'), 'bad');
          refreshChrome();
        }
        return;
      }
      st.ans[id] = oi;
      HT.audio.sfx('tap');
      save();
      paintBlank(id);
      refreshChrome();
      advance(id);
    }

    function clearBlank(id) {
      if (!canEdit(id)) return;
      delete st.ans[id];
      save();
      paintBlank(id);
      refreshChrome();
      tray.show(id);
    }

    /* ---------------- checking a page ---------------- */
    function checkPage(p) {
      var s = pageStats(data, st, p);
      if (st.checked[p] || s.filled === 0) return;
      if (s.filled < s.total) {
        if (!typing()) return;
        HT.W.confirm({
          title: t('notes.emptyTitle'), message: t('notes.emptyMsg', { n: s.total - s.filled }), confirmLabel: t('notes.emptyConfirm')
        }).then(function (yes) { if (yes) doCheck(p); });
        return;
      }
      doCheck(p);
    }

    function doCheck(p) {
      if (st.checked[p]) return;
      closeTray();
      gradePage(data, st, p);
      save();
      pageDone(p);
    }

    function pageDone(p) {
      var s = pageStats(data, st, p);
      maybeFinish();
      render();
      HT.audio.sfx(s.ok === s.total ? 'done' : 'correct');
      if (s.ok === s.total) util.confetti();
      util.toast(t('notes.pageScore', { n: p + 1, ok: s.ok, total: s.total }), s.ok === s.total ? 'ok' : '');
      scrollToTopOf(root.querySelector('.np-sheet'));
    }

    function maybeFinish() {
      var tot = totals(data, st);
      if (!tot.allChecked || st.done) return;
      var prev = HT.progress.get(lesson.id);
      st.done = {
        ok: tot.ok, total: tot.total, pct: tot.pct,
        newBest: prev.notesBest !== undefined && tot.pct > prev.notesBest,
        best: Math.max(prev.notesBest || 0, tot.pct)
      };
      st.celebrated = false;
      HT.progress.save(lesson.id, { notesBest: st.done.best, notesLast: tot.pct });
      save();
    }

    function firstUncheckedAfter(p) {
      for (var k = 1; k <= data.pages.length; k++) {
        var i = (p + k) % data.pages.length;
        if (!st.checked[i]) return i;
      }
      return null;
    }

    function pageFooter(p) {
      var el = h('div', { class: 'np-foot' });
      var api = { el: el, checkBtn: null, paint: paint };
      function paint() {
        util.clear(el);
        api.checkBtn = null;
        var s = pageStats(data, st, p);
        var last = p === data.pages.length - 1;
        if (p > 0) el.appendChild(HT.W.button(t('notes.prevPage'), function () { goPage(p - 1); }, 'btn-sm btn-ghost', '←'));
        var status = h('div', { class: 'np-status' });
        el.appendChild(status);
        if (s.checked) {
          status.appendChild(h('span', { class: 'np-score' + (s.ok === s.total ? ' perfect' : '') },
            (s.ok === s.total ? '🌟 ' : '') + t('notes.pageScore', { n: p + 1, ok: s.ok, total: s.total })));
          if (totals(data, st).allChecked) {
            el.appendChild(btnRight(t('notes.seeResults'), showResults, 'btn-primary np-results-btn', '🏁'));
          } else {
            var nx = firstUncheckedAfter(p);
            el.appendChild(btnRight(t('notes.nextPage'), function () { goPage(nx !== null ? nx : p); }, 'btn-primary np-next-btn', '→'));
          }
        } else if (st.mode === 'page') {
          status.appendChild(h('span', { class: 'muted small' }, t(typing() ? 'notes.typedStatus' : 'notes.filled', { n: s.filled, total: s.total })));
          var ready = typing() ? s.filled > 0 : s.filled === s.total;
          var cb = HT.W.button(s.filled < s.total ? t('notes.checkNeed', { n: s.filled, total: s.total }) : t('notes.check'),
            function () { checkPage(p); }, 'btn-primary np-check-btn', '✓');
          cb.disabled = !ready;
          api.checkBtn = cb;
          el.appendChild(cb);
          if (!last) el.appendChild(btnRight(t('notes.nextPage'), function () { goPage(p + 1); }, 'btn-sm btn-ghost', '→'));
        } else {
          status.appendChild(h('span', { class: 'muted small' }, t('notes.instantStatus', { n: s.filled, total: s.total })));
          if (!last) el.appendChild(btnRight(t('notes.nextPage'), function () { goPage(p + 1); }, 'btn-sm btn-ghost', '→'));
        }
      }
      paint();
      return api;
    }

    /* ---------------- results ---------------- */
    function resultsCard() {
      var tot = totals(data, st);
      var done = st.done || { ok: tot.ok, total: tot.total, pct: tot.pct, best: tot.pct, newBest: false };
      var card = h('div', { class: 'quiz-card results np-results enter' });

      var R = 70, C = 2 * Math.PI * R;
      var val = S('circle', { class: 'val', cx: 85, cy: 85, r: R, 'stroke-dasharray': C.toFixed(1), 'stroke-dashoffset': C.toFixed(1) });
      if (tot.pct < 60) val.style.stroke = 'var(--c-way)';
      var ring = h('div', { class: 'ring' },
        S('svg', { viewBox: '0 0 170 170' }, S('circle', { class: 'track', cx: 85, cy: 85, r: R }), val),
        h('div', { class: 'txt' }, h('b', null, tot.pct + '%'), h('span', null, t('notes.score', { n: tot.ok, total: tot.total }))));
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { val.setAttribute('stroke-dashoffset', (C * (1 - tot.pct / 100)).toFixed(1)); });
      });
      var stars = tot.pct >= 90 ? 3 : tot.pct >= 70 ? 2 : tot.pct >= 40 ? 1 : 0;
      var starEl = h('div', { class: 'stars', 'aria-label': stars + ' / 3' });
      for (var i = 0; i < 3; i++) starEl.appendChild(h('span', { class: i < stars ? '' : 'off' }, '⭐'));
      var tier = tot.pct === 100 ? 'perfect' : tot.pct >= 75 ? 'great' : tot.pct >= 50 ? 'ok' : 'low';

      card.appendChild(h('h3', { style: { margin: '0 0 4px', fontSize: '24px' } }, t('notes.resultsTitle')));
      card.appendChild(ring);
      card.appendChild(starEl);
      card.appendChild(h('p', { style: { fontSize: '17px', margin: '4px 0' } }, t('notes.msg.' + tier)));
      card.appendChild(h('p', { class: 'muted small' }, done.newBest ? '🏆 ' + t('notes.newBest') : t('notes.best', { n: Math.max(done.best || 0, tot.pct) })));

      card.appendChild(h('div', { class: 'level-legend' }, data.pages.map(function (pg, p) {
        var s = pageStats(data, st, p);
        return h('span', { class: 'q-level ' + (s.ok === s.total ? 'lv1' : s.ok / s.total >= 0.7 ? 'lv2' : 'lv3') },
          t('notes.page', { n: p + 1 }) + '  ' + s.ok + ' / ' + s.total);
      })));

      var wrongIds = data.blanks.filter(function (bl) { return !isCorrect(st, bl.id); }).map(function (bl) { return bl.id; });
      card.appendChild(h('div', { class: 'review-head' },
        h('h4', null, wrongIds.length ? t('notes.mistakesTitle', { n: wrongIds.length }) : t('notes.noMistakes'))));
      if (wrongIds.length) {
        var list = h('div', { class: 'np-mistakes' });
        data.pages.forEach(function (pg, p) {
          var exp = expectedAnswers(data, st, p);
          pg.blocks.forEach(function (blk) {
            if (!blk.blanks.some(function (id) { return wrongIds.indexOf(id) >= 0; })) return;
            list.appendChild(h('div', { class: 'np-mistake' },
              h('div', { class: 'np-mistake-head' },
                h('span', { class: 'badge' }, t('notes.page', { n: p + 1 })),
                h('span', { class: 'small muted' }, blk.section || ''),
                h('span', { class: 'spacer' }),
                blk.slide ? h('a', { class: 'np-review-link', href: '#/lesson/' + lesson.id + '/' + blk.slide }, '📖 ' + t('notes.reviewSection')) : null),
              h('div', { class: 'np-mini-sheet' }, blockEl(blk, false, exp))));
          });
        });
        card.appendChild(list);
      }

      var row = h('div', { class: 'row center np-actions' });
      if (wrongIds.length) row.appendChild(HT.W.button(t('notes.redo', { n: wrongIds.length }), redoMistakes, 'btn-primary np-redo-btn', '🔁'));
      row.appendChild(HT.W.button(t('notes.restart'), askRestart, (wrongIds.length ? 'btn' : 'btn btn-primary') + ' np-restart-btn', '↺'));
      row.appendChild(h('a', { class: 'btn', href: '#/lesson/' + lesson.id + '/1' }, '📖 ' + t('quiz.review')));
      row.appendChild(h('a', { class: 'btn', href: '#/lesson/' + lesson.id + '/quiz' }, '✎ ' + t('notes.lessonQuiz')));
      row.appendChild(h('a', { class: 'btn btn-ghost', href: '#/' }, t('quiz.home')));
      card.appendChild(row);

      if (!st.celebrated) {
        st.celebrated = true;
        save();
        HT.audio.sfx('done');
        if (tot.pct >= 70) util.confetti();
      }
      return card;
    }

    function redoMistakes() {
      data.blanks.forEach(function (bl) {
        if (isCorrect(st, bl.id)) return;
        ['ans', 'lock', 'tries', 'typed', 'matched', 'close', 'revealed'].forEach(function (k) { delete st[k][bl.id]; });
        st.orders[bl.id] = util.shuffle(range(bl.options.length));
        st.checked[bl.page] = false;
      });
      st.done = null;
      st.celebrated = false;
      var first = 0;
      for (var i = 0; i < data.pages.length; i++) { if (!st.checked[i]) { first = i; break; } }
      st.view = 'page';
      st.page = first;
      save();
      active = null;
      render();
      window.scrollTo({ top: 0 });
      var firstBlank = data.pages[first].blanks.filter(function (x) { return canEdit(x) && isOpen(x); })[0];
      if (firstBlank !== undefined) activate(firstBlank);
    }

    function askRestart() {
      HT.W.confirm({ title: t('notes.restartTitle'), message: t('notes.restartMsg'), confirmLabel: t('notes.restartConfirm') })
        .then(function (yes) {
          if (!yes) return;
          restart(st.mode, st.input);
          window.scrollTo({ top: 0 });
        });
    }

    /* ---------------- answer tray (choice mode, docked at the bottom) ---------------- */
    function snippet(id) {
      var bl = data.blanks[id];
      var blocks = data.pages[bl.page].blocks;
      var blk = blocks[bl.block];
      var before = '', after = '', seen = false;
      blk.tokens.forEach(function (tok) {
        if (tok.blank === id) { seen = true; return; }
        var s = tok.html !== undefined ? strip(tok.html) : (chosenText(data, st, tok.blank) || '____');
        if (seen) after += s; else before += s;
      });
      if (blk.k === 'ol') before = blk.n + '. ' + before;
      // Short items (like "1. ____") borrow the end of the sentence that introduces them.
      if ((before + after).replace(/\s+/g, '').length < 14) {
        for (var i = bl.block - 1; i >= 0; i--) {
          var prev = blocks[i];
          if (prev.k === 'fig' || !prev.tokens.length) continue;
          var txt = prev.tokens.map(function (tk) {
            return tk.html !== undefined ? strip(tk.html) : (chosenText(data, st, tk.blank) || '____');
          }).join('');
          if (txt.replace(/\s+/g, '').length >= 14) { before = '…' + txt.slice(-60) + '  ' + before; break; }
        }
      }
      var B = before.length > 74 ? '…' + before.slice(-72) : before;
      var A = after.length > 74 ? after.slice(0, 72) + '…' : after;
      return util.escapeHtml(B) + '<b class="np-snip-gap">?</b>' + util.escapeHtml(A);
    }

    function buildTray() {
      var el = h('div', { class: 'np-tray', role: 'dialog', 'aria-hidden': 'true' });
      var head = h('div', { class: 'np-tray-head' });
      var snip = h('div', { class: 'np-snip' });
      var opts = h('div', { class: 'np-opts' });
      var note = h('div', { class: 'np-tray-note', role: 'status', 'aria-live': 'polite' });
      var foot = h('div', { class: 'np-tray-foot' });
      el.appendChild(head);
      el.appendChild(snip);
      el.appendChild(opts);
      el.appendChild(note);
      el.appendChild(foot);
      var cur = null;

      function show(id) {
        cur = id;
        var bl = data.blanks[id];
        var ids = data.pages[bl.page].blanks;
        util.clear(head);
        util.clear(opts);
        util.clear(foot);
        note.textContent = '';
        note.className = 'np-tray-note';
        el.setAttribute('aria-label', t('notes.choose'));
        head.appendChild(h('span', { class: 'np-tray-title' }, t('notes.choose')));
        head.appendChild(h('span', { class: 'muted small' }, t('notes.blankOf', { n: ids.indexOf(id) + 1, total: ids.length })));
        head.appendChild(h('span', { class: 'spacer' }));
        var x = h('button', { type: 'button', class: 'icon-btn np-x', 'aria-label': t('notes.close'), title: t('notes.close') }, '✕');
        x.addEventListener('click', closeTray);
        head.appendChild(x);
        snip.innerHTML = snippet(id);
        var tries = st.tries[id] || [];
        st.orders[id].forEach(function (oi, k) {
          var wrong = tries.indexOf(oi) >= 0;
          var b = h('button', {
            type: 'button', class: 'np-opt' + (wrong ? ' wrong' : ''), 'aria-pressed': String(st.ans[id] === oi),
            disabled: wrong, 'data-opt': bl.options[oi]
          },
          h('span', { class: 'k', 'aria-hidden': 'true' }, String(k + 1)),
          h('span', { class: 'txt' }, bl.options[oi]));
          b.addEventListener('click', function () { choose(id, oi); });
          opts.appendChild(b);
        });
        var editable = data.pages[bl.page].blanks.filter(canEdit);
        var at = editable.indexOf(id);
        var prevB = HT.W.button(t('notes.prevBlank'), function () { step(-1); }, 'btn-sm btn-ghost', '‹');
        prevB.disabled = at <= 0;
        var nextB = btnRight(t('notes.nextBlank'), function () { step(1); }, 'btn-sm btn-ghost', '›');
        nextB.disabled = at < 0 || at >= editable.length - 1;
        foot.appendChild(prevB);
        if (st.mode === 'page' && st.ans[id] !== undefined) {
          foot.appendChild(HT.W.button(t('notes.clear'), function () { clearBlank(id); }, 'btn-sm btn-ghost np-clear-btn', '⌫'));
        }
        foot.appendChild(h('span', { class: 'muted small np-tray-hint' }, st.mode === 'instant' ? t('notes.instantHint') : t('notes.keysHint')));
        foot.appendChild(nextB);
        el.classList.add('open');
        el.setAttribute('aria-hidden', 'false');
        document.body.classList.add('np-tray-open');
      }

      function hide() {
        cur = null;
        el.classList.remove('open');
        el.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('np-tray-open');
      }

      return {
        el: el, show: show, hide: hide,
        note: function (msg, kind) { note.textContent = msg; note.className = 'np-tray-note ' + (kind || ''); },
        get current() { return cur; }
      };
    }

    function scrollToBlank(id) {
      var el = blankEls[id];
      if (!el) return;
      requestAnimationFrame(function () {
        if (!el.isConnected) return;
        var r = el.getBoundingClientRect();
        var trayH = tray.el.getBoundingClientRect().height || 240;
        var topLimit = 80, bottomLimit = window.innerHeight - trayH - 20;
        if (r.top >= topLimit && r.bottom <= bottomLimit) return;
        var mid = topLimit + Math.max(0, (bottomLimit - topLimit) / 2 - r.height / 2);
        window.scrollTo({ top: Math.max(0, window.scrollY + r.top - mid), behavior: util.reducedMotion ? 'auto' : 'smooth' });
      });
    }

    function onKey(ev) {
      if (typing() || active === null || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      if (document.querySelector('.modal-backdrop')) return;
      var tag = (ev.target && ev.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      if (ev.key === 'Escape') {
        ev.preventDefault();
        var a = active;
        closeTray();
        if (blankEls[a]) blankEls[a].focus();
        return;
      }
      if (ev.key === 'ArrowRight') { ev.preventDefault(); step(1); return; }
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); step(-1); return; }
      var n = parseInt(ev.key, 10);
      if (n >= 1 && n <= 9) {
        var order = st.orders[active];
        if (n > order.length) return;
        var oi = order[n - 1];
        if ((st.tries[active] || []).indexOf(oi) >= 0) return;
        ev.preventDefault();
        choose(active, oi);
      }
    }
    document.addEventListener('keydown', onKey);

    render();
    var startBlank = st.view === 'page' ? data.pages[st.page].blanks.filter(function (x) { return canEdit(x) && isOpen(x); })[0] : undefined;
    if (startBlank !== undefined && !hasAnswers(st) && window.innerWidth >= 640) {
      // First visit on a big screen: open the first blank so it's obvious what to do.
      setTimeout(function () {
        if (!root.isConnected || active !== null || hasAnswers(st)) return;
        if (typing()) focusInput(startBlank); else activate(startBlank);
      }, 450);
    }

    return {
      relang: function () { render(); },
      destroy: function () {
        document.removeEventListener('keydown', onKey);
        clearTimeout(flashTimer);
        cancelAnimationFrame(chromeRaf);
        destroyFigs();
        tray.el.remove();
        document.body.classList.remove('np-tray-open');
        root.remove();
      }
    };
  }

  HT.NotesView = {
    mount: mount,
    compile: compile,
    /** For automated tests: compiled worksheet + the saved attempt, and the typed-answer matcher. */
    inspect: function (id) { return { data: compile(id), state: util.store.get(storeKey(id), null) }; },
    matchTyped: function (id, blankId, raw) { return matchTyped(compile(id), blankId, raw); },
    /** Is there a saved attempt with at least one answer? */
    hasSession: function (id) {
      var st = util.store.get(storeKey(id), null);
      if (!st) return false;
      return (st.ans && Object.keys(st.ans).length > 0) || (st.tries && Object.keys(st.tries).length > 0) ||
        (st.revealed && Object.keys(st.revealed).length > 0) ||
        (st.typed && Object.keys(st.typed).some(function (k) { return String(st.typed[k] || '').trim() !== ''; }));
    },
    /** Forget the saved attempt for a lesson. */
    clear: function (id) { util.store.remove(storeKey(id)); }
  };
})();
