/*
 * notes-quiz.js — the "class-notes" quiz: the original worksheet, word for word,
 * where every blank becomes a multiple-choice pick.   Route: #/lesson/<id>/notes
 *
 * Data comes from HT.notes[lessonId] (see lessons/…/notes.js). Two ways to check:
 *   page     — fill a whole page, then press "Check this page" (like a test)
 *   instant  — every pick is checked right away; a blank only counts as correct
 *              when it was right on the first try
 *
 * Answers are stored as option indices in localStorage (ht.notes.<lessonId>), so a
 * learner can leave and continue later, and switching language keeps everything.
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
    return (compiled[id] = { id: id, pages: pages, blanks: blanks, groups: groups });
  }

  /* ------------------------------------------------------------------ */
  /* State                                                                */
  /* ------------------------------------------------------------------ */
  function freshState(data, mode) {
    var st = {
      v: VERSION, n: data.blanks.length, mode: mode === 'instant' ? 'instant' : 'page',
      view: 'page', page: 0, orders: {}, ans: {}, lock: {}, tries: {}, checked: {}, done: null, celebrated: false
    };
    data.blanks.forEach(function (bl) { st.orders[bl.id] = util.shuffle(range(bl.options.length)); });
    return st;
  }

  function readState(data) {
    var st = util.store.get(storeKey(data.id), null);
    if (!st || st.v !== VERSION || st.n !== data.blanks.length) return null;
    ['orders', 'ans', 'lock', 'tries', 'checked'].forEach(function (k) {
      if (!st[k] || typeof st[k] !== 'object') st[k] = {};
    });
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
  /** Right, and right on the first try (wrong tries only exist in instant mode). */
  function isCorrect(st, id) { return !!st.lock[id] && !(st.tries[id] && st.tries[id].length); }
  function hasAnswers(st) { return Object.keys(st.ans).length > 0 || Object.keys(st.tries).length > 0; }

  /** Instant mode: is option oi right for this blank? (A group answer can't be used twice.) */
  function isRight(data, st, id, oi) {
    var bl = data.blanks[id], txt = bl.options[oi];
    if (bl.correct.indexOf(txt) < 0) return false;
    if (!bl.group) return true;
    return !data.groups[bl.group].blanks.some(function (o) {
      return o !== id && st.lock[o] && chosenText(data, st, o) === txt;
    });
  }

  /** Page mode: grade every unlocked blank on a page; correct blanks get locked. */
  function gradePage(data, st, p) {
    var ids = data.pages[p].blanks;
    var used = {};
    ids.forEach(function (id) {
      var bl = data.blanks[id];
      if (bl.group && st.lock[id]) (used[bl.group] = used[bl.group] || []).push(chosenText(data, st, id));
    });
    ids.forEach(function (id) {
      if (st.lock[id]) return;
      var bl = data.blanks[id], txt = chosenText(data, st, id);
      var ok = txt !== null && bl.correct.indexOf(txt) >= 0;
      if (ok && bl.group) {
        var u = used[bl.group] = used[bl.group] || [];
        if (u.indexOf(txt) >= 0) ok = false; else u.push(txt);
      }
      if (ok) st.lock[id] = true;
    });
    st.checked[p] = true;
  }

  /** The answer to show for every blank on a page that isn't right yet. */
  function expectedAnswers(data, st, p) {
    var map = {}, taken = {};
    var ids = data.pages[p].blanks;
    ids.forEach(function (id) {
      var bl = data.blanks[id];
      if (!st.lock[id]) return;
      map[id] = chosenText(data, st, id);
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
      if (st.mode === 'instant' ? st.lock[id] : st.ans[id] !== undefined) filled++;
      if (isCorrect(st, id)) ok++;
    });
    return { total: ids.length, filled: filled, ok: ok, checked: !!st.checked[p] };
  }

  function totals(data, st) {
    var ok = 0, filled = 0;
    data.blanks.forEach(function (bl) {
      if (st.mode === 'instant' ? st.lock[bl.id] : st.ans[bl.id] !== undefined) filled++;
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
    var st = readState(data) || freshState(data, 'page');
    var active = null;
    var blankEls = {};
    var expectedNow = {};
    var footer = null;
    var tabsEl = null;
    var overallEl = null;
    var figViews = [];
    var flashTimer = null;
    var tray = buildTray();
    document.body.appendChild(tray.el);

    function save() { util.store.set(storeKey(data.id), st); }

    function canEdit(id) { return !st.checked[data.blanks[id].page] && !st.lock[id]; }
    function isOpen(id) { return st.mode === 'instant' ? !st.lock[id] : st.ans[id] === undefined; }

    function btnRight(label, fn, cls, icon) {
      var b = HT.W.button(label, fn, cls, icon);
      b.appendChild(b.querySelector('.ico'));
      return b;
    }

    function destroyFigs() {
      figViews.forEach(function (v) { try { if (v && v.destroy) v.destroy(); } catch (e) { /* ignore */ } });
      figViews = [];
    }

    /* ---------------- whole-page render ---------------- */
    function render() {
      destroyFigs();
      blankEls = {};
      footer = null;
      util.clear(root);
      root.appendChild(titleRow());
      root.appendChild(h('p', { class: 'muted np-intro', html: util.richInline(t('notes.intro')) }));
      root.appendChild(toolbar());
      tabsEl = h('div', { class: 'np-tabs', role: 'tablist', 'aria-label': t('notes.link') });
      root.appendChild(tabsEl);
      var tot = totals(data, st);
      if (st.view === 'results' && tot.allChecked) root.appendChild(resultsCard());
      else { st.view = 'page'; root.appendChild(sheet(st.page)); }
      paintTabs();
      if (active !== null && (st.view !== 'page' || data.blanks[active].page !== st.page || !canEdit(active))) closeTray();
      else if (active !== null) { paintBlank(active); tray.show(active); }
    }

    function titleRow() {
      var row = h('div', { class: 'quiz-title-row' }, h('h2', { class: 'section-title' }, t('notes.title', { n: lesson.code })));
      row.appendChild(h('span', { class: 'spacer' }));
      row.appendChild(h('a', { class: 'btn btn-sm np-quiz-link', href: '#/lesson/' + lesson.id + '/quiz' }, '✎ ' + t('notes.lessonQuiz')));
      var menu = HT.W.Reset.menu(lesson, {
        onQuiz: function () { st = freshState(data, st.mode); save(); active = null; render(); window.scrollTo({ top: 0 }); },
        onLesson: function () { location.hash = '#/lesson/' + lesson.id + '/1'; }
      });
      if (menu) row.appendChild(menu);
      return row;
    }

    function toolbar() {
      var seg = HT.W.segmented([
        { value: 'page', label: t('notes.modePage') },
        { value: 'instant', label: t('notes.modeInstant') }
      ], st.mode, function (v) {
        if (v === st.mode) return;
        if (!hasAnswers(st)) { st = freshState(data, v); save(); active = null; render(); return; }
        seg.set(st.mode);
        HT.W.confirm({ title: t('notes.modeSwitchTitle'), message: t('notes.modeSwitchMsg'), confirmLabel: t('notes.modeSwitchConfirm') })
          .then(function (yes) {
            if (!yes) return;
            st = freshState(data, v);
            save();
            active = null;
            render();
          });
      }, { pc: 'var(--c-gate)' });
      overallEl = h('div', { class: 'np-overall' });
      paintOverall();
      return h('div', { class: 'np-toolbar' },
        h('div', { class: 'np-mode' }, h('span', { class: 'small muted' }, t('notes.modeLabel')), seg.el),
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
      var el = h('article', { class: 'np-sheet', 'aria-label': t('notes.pageOf', { n: p + 1, total: data.pages.length }) });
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
      var b = h('span', { class: 'np-blank', role: 'button', tabindex: '0', 'data-b': String(id) });
      b.addEventListener('click', function () { activate(id); });
      b.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); activate(id); }
      });
      blankEls[id] = b;
      paintBlank(id);
      return b;
    }

    function paintBlank(id) {
      var b = blankEls[id];
      if (!b) return;
      var bl = data.blanks[id];
      var ans = chosenText(data, st, id);
      var tries = st.tries[id] || [];
      var pos = data.pages[bl.page].blanks.indexOf(id) + 1;
      var cls = 'np-blank';
      var label;
      util.clear(b);
      if (st.lock[id] && !tries.length) {
        cls += ' ok';
        b.appendChild(h('span', { class: 'np-ans' }, ans));
        b.appendChild(h('span', { class: 'np-mark', 'aria-hidden': 'true' }, '✓'));
        label = t('notes.blankRight', { n: pos, answer: ans });
      } else if (st.lock[id]) {
        // Instant mode: right, but only after a wrong try.
        cls += ' retried';
        b.appendChild(h('span', { class: 'np-ans' }, h('s', null, bl.options[tries[0]]), ' ', h('span', { class: 'np-fix' }, ans)));
        label = t('notes.blankWrong', { n: pos, answer: bl.options[tries[0]], right: ans });
      } else if (st.checked[bl.page]) {
        // Page mode: graded wrong.
        var right = expectedNow[id] || bl.answer;
        cls += ' bad';
        b.appendChild(h('span', { class: 'np-ans' }, h('s', null, ans || '—'), ' ', h('span', { class: 'np-fix' }, right)));
        label = t('notes.blankWrong', { n: pos, answer: ans || '—', right: right });
      } else if (ans !== null) {
        cls += ' filled';
        b.appendChild(h('span', { class: 'np-ans' }, ans));
        label = t('notes.blankFilled', { n: pos, answer: ans });
      } else {
        cls += ' empty' + (tries.length ? ' tried' : '');
        var narrow = window.innerWidth < 640;
        var width = Math.round(bl.width * (narrow ? 0.72 : 1));
        var gap = 8;
        var segW = Math.max(26, Math.round((width - gap * (bl.segs - 1)) / bl.segs));
        for (var i = 0; i < bl.segs; i++) b.appendChild(h('span', { class: 'np-seg', style: { width: segW + 'px' } }));
        label = t('notes.blankEmpty', { n: pos });
      }
      if (id === active) cls += ' active';
      if (!canEdit(id)) cls += ' locked';
      b.className = cls;
      b.setAttribute('aria-label', label);
      b.setAttribute('aria-disabled', String(!canEdit(id)));
    }

    function staticBlank(id, exp) {
      var bl = data.blanks[id];
      var ans = chosenText(data, st, id);
      var tries = st.tries[id] || [];
      if (isCorrect(st, id)) return h('span', { class: 'np-blank ok static' }, h('span', { class: 'np-ans' }, ans));
      var wrongTxt = st.lock[id] ? bl.options[tries[0]] : (ans || '—');
      var right = st.lock[id] ? ans : (exp[id] || bl.answer);
      return h('span', { class: 'np-blank bad static' },
        h('span', { class: 'np-ans' }, h('s', null, wrongTxt), ' ', h('span', { class: 'np-fix' }, right)));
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

    /* ---------------- picking answers ---------------- */
    function activate(id) {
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
      var p = data.blanks[id].page;
      if (st.mode === 'instant') {
        if (isRight(data, st, id, oi)) {
          st.ans[id] = oi;
          st.lock[id] = true;
          HT.audio.sfx('correct');
          save();
          paintBlank(id);
          if (data.pages[p].blanks.every(function (x) { return st.lock[x]; })) {
            st.checked[p] = true;
            save();
            closeTray();
            pageDone(p);
            return;
          }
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

    function checkPage(p) {
      var s = pageStats(data, st, p);
      if (s.filled < s.total || st.checked[p]) return;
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
          status.appendChild(h('span', { class: 'muted small' }, t('notes.filled', { n: s.filled, total: s.total })));
          var cb = HT.W.button(s.filled < s.total ? t('notes.checkNeed', { n: s.filled, total: s.total }) : t('notes.check'),
            function () { checkPage(p); }, 'btn-primary np-check-btn', '✓');
          cb.disabled = s.filled < s.total;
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
        delete st.ans[bl.id];
        delete st.lock[bl.id];
        delete st.tries[bl.id];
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
          st = freshState(data, st.mode);
          save();
          active = null;
          render();
          window.scrollTo({ top: 0 });
        });
    }

    /* ---------------- answer tray (docked at the bottom) ---------------- */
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
      if (active === null || ev.altKey || ev.ctrlKey || ev.metaKey) return;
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
      setTimeout(function () { if (root.isConnected && active === null) activate(startBlank); }, 450);
    }

    return {
      relang: function () { render(); },
      destroy: function () {
        document.removeEventListener('keydown', onKey);
        clearTimeout(flashTimer);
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
    /** For automated tests: compiled worksheet + the saved attempt. */
    inspect: function (id) { return { data: compile(id), state: util.store.get(storeKey(id), null) }; },
    /** Is there a saved attempt with at least one answer? */
    hasSession: function (id) {
      var st = util.store.get(storeKey(id), null);
      return !!st && ((st.ans && Object.keys(st.ans).length > 0) || (st.tries && Object.keys(st.tries).length > 0));
    },
    /** Forget the saved attempt for a lesson. */
    clear: function (id) { util.store.remove(storeKey(id)); }
  };
})();
