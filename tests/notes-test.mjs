// Class-notes worksheet quiz test via Chrome DevTools Protocol (no dependencies).
// Usage: node tests/notes-test.mjs
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.env.HT_BASE || 'http://127.0.0.1:8799/';
const OUT = new URL('./shots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 250);
const profile = join(tmpdir(), 'ht-notes-' + Date.now());
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(); const problems = [];
const send = (method, params = {}) => new Promise((resolve, reject) => { const m = ++id; pending.set(m, { resolve, reject }); ws.send(JSON.stringify({ id: m, method, params })); });
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text) + '\n in: ' + expr.slice(0, 220));
  return r.result.value;
}
async function shot(name, full = true) {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full });
  writeFileSync(join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
}
const check = (c, msg) => { if (!c) problems.push('FAIL: ' + msg); else console.log('  ok -', msg); };

// In-page helpers for driving the worksheet through its real UI.
const HELPERS = `(() => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  window.__np = {
    data: () => HT.NotesView.inspect('1-3').data,
    state: () => HT.NotesView.inspect('1-3').state,
    activeId: () => { const a = document.querySelector('.np-blank.active'); return a ? +a.dataset.b : null; },
    open: (id) => { document.querySelector('.np-blank[data-b="' + id + '"]').click(); },
    pick: (text) => {
      const b = [...document.querySelectorAll('.np-tray.open .np-opt')].find(x => x.dataset.opt === text);
      if (!b) throw new Error('option not in tray: ' + text);
      b.click();
    },
    fill: async (p, overrides = {}) => {
      const d = __np.data();
      for (const id of d.pages[p].blanks) {
        const st = __np.state() || { lock: {}, ans: {}, mode: 'page' };
        if (st.lock[id] || (st.mode === 'page' && st.ans[id] !== undefined)) continue;
        if (__np.activeId() !== id) __np.open(id);
        await sleep(25);
        __np.pick(overrides[id] !== undefined ? overrides[id] : d.blanks[id].answer);
        await sleep(25);
      }
    },
    check: () => document.querySelector('.np-check-btn').click(),
    score: () => document.querySelector('.np-foot .np-score')?.textContent || '',
    type: (id, text) => {
      const i = document.querySelector('input.np-input[data-b="' + id + '"]');
      if (!i) throw new Error('no input for blank ' + id);
      i.focus();
      i.value = text;
      i.dispatchEvent(new Event('input', { bubbles: true }));
    },
    enter: (id) => {
      const i = document.querySelector('input.np-input[data-b="' + id + '"]');
      if (!i) throw new Error('no input for blank ' + id);
      i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }
  };
  return true;
})()`;

try {
  let url;
  for (let i = 0; i < 50 && !url; i++) {
    try { url = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page')?.webSocketDebuggerUrl; } catch {}
    await sleep(200);
  }
  ws = new WebSocket(url);
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') problems.push('EXC: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) problems.push('CONSOLE: ' + m.params.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') problems.push('LOG: ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  });
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });

  /* ---------------- desktop, English ---------------- */
  console.log('== desktop en');
  await send('Page.navigate', { url: `${BASE}?lang=en#/` });
  await sleep(1100);
  await ev(`localStorage.clear(); HT.i18n.setLang('en'); true`);
  await sleep(300);
  check(await ev(`!!document.querySelector('.hero-ctas .hero-notes[href="#/lesson/1-3/notes"]')`), 'home hero links to the class-notes quiz');
  await shot('notes-d-en-home', false);

  await ev(`location.hash = '#/lesson/1-3/notes'`);
  await sleep(1400);
  await ev(HELPERS);

  // 1. Data audit: the worksheet structure and every blank's choices.
  const audit = await ev(`(() => {
    const d = __np.data();
    const out = { blanks: d.blanks.length, perPage: d.pages.map(p => p.blanks.length), problems: [] };
    d.blanks.forEach(bl => {
      const o = bl.options;
      if (new Set(o).size !== o.length) out.problems.push('dup options #' + bl.id);
      if (o.length < 4 || o.length > 5) out.problems.push('option count #' + bl.id + ' = ' + o.length);
      if (o[0] !== bl.answer) out.problems.push('answer not first #' + bl.id);
      if (!bl.correct.every(a => o.includes(a))) out.problems.push('group answer missing #' + bl.id);
      if (bl.group && bl.distractors.some(x => bl.correct.includes(x))) out.problems.push('distractor is a group answer #' + bl.id);
      if (bl.segs > 1 && o.some(x => x.split(' ').length !== bl.segs)) out.problems.push('word count vs lines #' + bl.id);
      if (/[{}|#]/.test(o.join(''))) out.problems.push('markup leak #' + bl.id);
    });
    const txt = document.querySelector('.np-sheet').innerText;
    if (/[{}|]|#s\\d|#g:|\\*\\w|\\^/.test(txt)) out.problems.push('markup visible on page 1');
    out.firstText = txt.slice(0, 160);
    return out;
  })()`);
  check(audit.blanks === 159, `worksheet has 159 blanks (got ${audit.blanks})`);
  check(JSON.stringify(audit.perPage) === JSON.stringify([22, 28, 32, 27, 24, 26]), `blanks per page 22/28/32/27/24/26 (got ${audit.perPage.join('/')})`);
  check(audit.problems.length === 0, `blank data audit clean (${audit.problems.slice(0, 5).join('; ')})`);
  check(await ev(`document.querySelector('.np-sheet').innerText.includes('Babylon starts as a') && document.querySelector('.np-sheet').innerText.includes('Part I: Old Babylonian Empire (1894-1595 BC)')`), 'page 1 shows the worksheet text word for word');
  check(await ev(`document.querySelectorAll('.np-blank[data-b="1"] .np-seg').length === 2 && document.querySelectorAll('.np-blank[data-b="2"] .np-seg').length === 4`), 'split blanks show one short line per word (Euphrates River = 2, city to a kingdom = 4)');

  // 2. First visit on desktop: the first blank opens by itself.
  check(await ev(`!!document.querySelector('.np-tray.open') && __np.activeId() === 0`), 'first blank opens automatically with the answer tray');
  check(await ev(`document.querySelectorAll('.np-tray.open .np-opt').length === 4 && document.querySelector('.np-snip').textContent.includes('Babylon starts as a')`), 'tray shows 4 choices and the sentence context');
  await shot('notes-d-en-p1-tray');

  // 3. Page 1 in page mode: one intended mistake, everything else right.
  await ev(`__np.fill(0, { 0: 'desert oasis' })`);
  await sleep(250);
  check(await ev(`!document.querySelector('.np-tray.open') && !document.querySelector('.np-check-btn').disabled`), 'tray closes and Check is enabled once every blank is filled');
  await ev(`__np.check()`);
  await sleep(500);
  check((await ev(`__np.score()`)).includes('21 / 22'), 'page 1 graded 21 / 22 (one intended mistake)');
  check(await ev(`document.querySelectorAll('.np-sheet .np-blank.bad').length === 1 && document.querySelector('.np-sheet .np-blank.bad .np-fix').textContent === 'port city'`), 'wrong blank shows the crossed-out pick and the right answer');
  check(await ev(`document.querySelectorAll('.np-sheet .np-review-link').length >= 4`), 'checked page links each section back to the lesson');
  await shot('notes-d-en-p1-checked');

  // 4. Live language switch keeps answers.
  await ev(`document.querySelector('.np-next-btn').click()`);
  await sleep(500);
  await ev(`(async () => { const d = __np.data(); const ids = d.pages[1].blanks.slice(0, 5); for (const id of ids) { __np.open(id); await new Promise(r => setTimeout(r, 25)); __np.pick(d.blanks[id].answer); await new Promise(r => setTimeout(r, 25)); } })()`);
  await sleep(150);
  await ev(`HT.i18n.setLang('zh')`);
  await sleep(400);
  check(await ev(`document.querySelectorAll('.np-sheet .np-blank.filled').length === 5 && document.querySelector('.np-tab[aria-current="page"] b').textContent === '第 2 页'`), 'switching to 中文 keeps the 5 answers (UI in Chinese, worksheet stays word for word)');
  check(await ev(`document.querySelector('.np-sheet').innerText.includes('The punishments are') || document.querySelector('.np-sheet').innerText.includes('The ')`), 'worksheet sentences stay in the original English');
  await shot('notes-d-zh-p2');
  await ev(`HT.i18n.setLang('en')`);
  await sleep(300);

  // 5. Pages 2–6. Page 3 tests any-order groups (thick/tall swapped = right) and a duplicate (Marduk twice = wrong).
  const ids3 = await ev(`(() => { const d = __np.data(); const g = (n) => d.groups[n].blanks; return { size: g('size'), gods: g('gods') }; })()`);
  for (let p = 1; p < 6; p++) {
    if (p > 1) { await ev(`document.querySelector('.np-next-btn').click()`); await sleep(450); }
    const ov = p === 2 ? `{ ${ids3.size[0]}: 'tall', ${ids3.size[1]}: 'thick', ${ids3.gods[1]}: 'Marduk' }` : '{}';
    await ev(`__np.fill(${p}, ${ov})`);
    await sleep(200);
    if (p === 2) await shot('notes-d-en-p3-filled');
    await ev(`__np.check()`);
    await sleep(450);
    const sc = await ev(`__np.score()`);
    const want = p === 2 ? '31 / 32' : null;
    if (want) check(sc.includes(want), `page 3 graded ${want}: swapped “thick/tall” accepted, repeated “Marduk” marked wrong (got “${sc}”)`);
    else check(/(\d+) \/ \1 correct/.test(sc), `page ${p + 1} all correct (${sc})`);
  }
  check(await ev(`!!document.querySelector('.np-results-btn') && !document.querySelector('.np-tab-results').disabled`), 'results unlock after every page is checked');
  await ev(`document.querySelector('.np-results-btn').click()`);
  await sleep(1500);
  const res = await ev(`({ pct: document.querySelector('.np-results .ring b')?.textContent, mistakes: document.querySelectorAll('.np-mistake').length, best: HT.progress.get('1-3').notesBest, fix: [...document.querySelectorAll('.np-mistake .np-fix')].map(x => x.textContent) })`);
  check(res.pct === '99%' && res.best === 99, `results 157/159 = 99% saved as best (got ${res.pct}, best ${res.best})`);
  check(res.mistakes === 2 && res.fix.includes('port city') && res.fix.includes('Ishtar'), `mistake review lists both sentences with the right answers (${res.fix.join(', ')})`);
  await shot('notes-d-en-results');

  // 6. Redo only the mistakes.
  await ev(`document.querySelector('.np-redo-btn').click()`);
  await sleep(600);
  check(await ev(`__np.activeId() === 0 && document.querySelectorAll('.np-sheet .np-blank.ok').length === 21`), 'redo keeps the 21 right answers on page 1 and reopens the wrong blank');
  await ev(`__np.fill(0)`);
  await sleep(200);
  await ev(`__np.check()`);
  await sleep(450);
  await ev(`document.querySelector('.np-next-btn').click()`);
  await sleep(450);
  check(await ev(`document.querySelectorAll('.np-tab')[2].getAttribute('aria-current') === 'page'`), '“Next page” jumps straight to the next page with a mistake (page 3)');
  await ev(`__np.fill(2)`);
  await sleep(200);
  await ev(`__np.check()`);
  await sleep(450);
  await ev(`document.querySelector('.np-results-btn').click()`);
  await sleep(1400);
  check(await ev(`document.querySelector('.np-results .ring b')?.textContent === '100%' && HT.progress.get('1-3').notesBest === 100`), 'after redoing the mistakes the worksheet scores 100%');
  await ev(`location.hash = '#/'`);
  await sleep(700);
  check(await ev(`[...document.querySelectorAll('a.lesson-card .meta span')].some(s => s.textContent.includes('Notes best 100%'))`), 'home lesson card shows “Notes best 100%”');

  // 7. Instant mode: wrong picks are crossed out; only first tries count.
  await ev(`location.hash = '#/lesson/1-3/notes'`);
  await sleep(1000);
  await ev(HELPERS);
  await ev(`document.querySelectorAll('.np-check-mode .seg button')[1].click()`);
  await sleep(300);
  check(await ev(`!!document.querySelector('.modal')`), 'changing the checking mode asks before clearing answers');
  await ev(`document.querySelector('.modal .btn-primary').click()`);
  await sleep(400);
  await ev(`__np.open(0)`);
  await sleep(120);
  await ev(`__np.pick('desert oasis')`);
  await sleep(200);
  const inst = await ev(`({ wrong: document.querySelectorAll('.np-tray.open .np-opt.wrong').length, active: __np.activeId(), lock: !!__np.state().lock[0] })`);
  check(inst.wrong === 1 && inst.active === 0 && !inst.lock, 'instant mode: a wrong pick is crossed out and the blank stays open');
  await shot('notes-d-en-instant-wrong', false);
  await ev(`__np.pick('port city')`);
  await sleep(200);
  check(await ev(`!!__np.state().lock[0] && __np.activeId() === 1`), 'instant mode: the right pick locks the blank and moves on');
  await ev(`__np.fill(0)`);
  await sleep(700);
  check((await ev(`__np.score()`)).includes('21 / 22'), 'instant mode page score counts first tries only (21 / 22)');
  await shot('notes-d-en-instant-done');

  // 8. Clearing quiz scores from the ⋯ menu also clears the notes quiz.
  await ev(`document.querySelector('.quiz-title-row .card-menu-btn').click()`);
  await sleep(150);
  await ev(`document.querySelectorAll('.pop-menu.open .pop-item')[1].click()`);
  await sleep(200);
  await ev(`document.querySelector('.modal .btn-danger').click()`);
  await sleep(400);
  check(await ev(`HT.progress.get('1-3').notesBest === undefined && !document.querySelector('.np-blank.ok')`), 'clearing quiz scores also clears the notes quiz score and answers');

  // 9. Typing mode: the matcher accepts every answer and its variants, and never a distractor.
  const match = await ev(`(() => {
    const d = __np.data(), m = (id, s) => HT.NotesView.matchTyped('1-3', id, s);
    const out = { problems: [], checked: 0 };
    d.blanks.forEach(bl => {
      const ex = m(bl.id, bl.answer);
      if (!ex || ex.close) out.problems.push('answer not exact #' + bl.id + ' ' + bl.answer);
      (d.rules[bl.answer].alts || []).forEach(a => { if (!m(bl.id, a)) out.problems.push('alt rejected #' + bl.id + ' ' + a); });
      bl.distractors.forEach(x => {
        out.checked++;
        if (!bl.correct.includes(x) && m(bl.id, x)) out.problems.push('distractor accepted #' + bl.id + ' ' + x);
      });
    });
    const yes = [[0, 'Port City'], [1, 'euphrates'], [3, 'Sumuabum'], [4, 'Hamurabi'], [6, 'walls around the city'], [7, 'Temples'],
      [13, 'an empire'], [17, '282'], [18, 'black stone pillar'], [19, 'big rock'], [21, 'know the laws.'], [30, 'twelve'], [39, 'three hundred'],
      [71, 'Mushkhushshu'], [97, 'archaeological'], [137, 'third layer'], [146, 'oppresser'], [155, 'cyrus'], [157, 'rebuilt'], [74, 'snake']];
    yes.forEach(([id, s]) => { if (!m(id, s)) out.problems.push('should accept #' + id + ' “' + s + '”'); });
    const no = [[9, 'Mari'], [19, 'small rock'], [50, '2 layers'], [17, '12 laws'], [2, 'kingdom to an empire'], [126, 'illiterate']];
    no.forEach(([id, s]) => { if (m(id, s)) out.problems.push('should reject #' + id + ' “' + s + '”'); });
    out.close = !!(m(4, 'Hamurabi') || {}).close;
    return out;
  })()`);
  check(match.problems.length === 0, `typed-answer matcher: every answer & variant accepted, ${match.checked} distractors rejected (${match.problems.slice(0, 6).join('; ')})`);
  check(match.close, 'a small spelling slip (“Hamurabi”) is accepted as a near miss');

  // 10. Typing + check after each page.
  await ev(`document.querySelectorAll('.np-check-mode .seg button')[0].click()`);
  await sleep(250);
  await ev(`document.querySelectorAll('.np-input-mode .seg button')[1].click()`);
  await sleep(450);
  check(await ev(`document.querySelectorAll('.np-sheet input.np-input').length === 22 && document.querySelector('input.np-input[data-b="1"]').placeholder === '2 words'`), 'typing mode: page 1 shows 22 text fields (split blanks hint “2 words”)');
  await ev(`(async () => {
    const typed = ['Port City', 'euphrates', 'city to a kingdom', 'Sumuabum', 'Hamurabi', 'builder of the land', 'irrigation', 'walls around the city',
      'built temples', 'Mari', 'Babylon', 'Larsa', 'conquering', 'an empire', 'completely destroyed', 'delegate', 'administrative', '282',
      'black stone pillar', 'big rock', 'public place', ''];
    for (let k = 0; k < typed.length; k++) { if (typed[k]) { __np.type(k, typed[k]); await new Promise(r => setTimeout(r, 10)); } }
  })()`);
  await sleep(200);
  check(await ev(`!document.querySelector('.np-check-btn').disabled && document.querySelector('.np-foot .np-status').textContent.includes('21')`), 'typing mode: Check is available with one blank left empty');
  check(await ev(`(() => { const i = document.querySelector('input.np-input[data-b="13"]'); return i.scrollWidth <= i.clientWidth + 1; })()`), 'typing mode: a field grows to fit a longer answer (“an empire”)');
  await shot('notes-d-en-typing-filled');
  await ev(`__np.check()`);
  await sleep(300);
  check(await ev(`!!document.querySelector('.modal')`), 'typing mode: checking with an empty blank asks first');
  await ev(`document.querySelector('.modal .btn-primary').click()`);
  await sleep(600);
  check((await ev(`__np.score()`)).includes('20 / 22'), 'typing mode: page 1 graded 20 / 22 (one wrong, one empty; case, articles, key words, “King” and the any-order list all accepted)');
  check(await ev(`!!document.querySelector('.np-blank[data-b="4"] .np-spell') && document.querySelector('.np-blank[data-b="9"] .np-fix').textContent === 'Elam'`), 'typing mode: near miss shows the correct spelling; wrong answer shows the right one');
  await shot('notes-d-en-typing-checked');

  // 11. Typing + check right away (Enter checks; “Show answer” after a wrong try).
  await ev(`document.querySelectorAll('.np-check-mode .seg button')[1].click()`);
  await sleep(250);
  await ev(`document.querySelector('.modal .btn-primary').click()`);
  await sleep(450);
  await ev(`__np.type(0, 'desert oasis'); __np.enter(0)`);
  await sleep(150);
  check(await ev(`!__np.state().lock[0] && !!document.querySelector('.np-blank[data-b="0"] .np-reveal') && document.activeElement.dataset.b === '0'`), 'instant typing: a wrong answer keeps the blank open and offers “Show answer”');
  await ev(`__np.type(0, 'port city'); __np.enter(0)`);
  await sleep(150);
  check(await ev(`!!__np.state().lock[0] && document.activeElement.dataset.b === '1'`), 'instant typing: Enter on a right answer locks it and jumps to the next blank');
  await ev(`__np.type(1, 'nile'); __np.enter(1)`);
  await sleep(120);
  await ev(`document.querySelector('.np-blank[data-b="1"] .np-reveal').click()`);
  await sleep(150);
  check(await ev(`!!__np.state().revealed[1] && document.querySelector('.np-blank[data-b="1"] .np-fix').textContent === 'Euphrates River'`), 'instant typing: “Show answer” fills in the answer (counted as a mistake)');
  await shot('notes-d-en-typing-instant', false);
  await ev(`(async () => {
    const d = __np.data();
    for (const id of d.pages[0].blanks.slice(2)) { __np.type(id, d.blanks[id].answer); __np.enter(id); await new Promise(r => setTimeout(r, 15)); }
  })()`);
  await sleep(800);
  check((await ev(`__np.score()`)).includes('20 / 22'), 'instant typing: page score counts first tries only (20 / 22)');

  /* ---------------- mobile, Chinese ---------------- */
  console.log('== mobile zh');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Page.navigate', { url: `${BASE}?lang=zh#/lesson/1-3/notes` });
  await sleep(1500);
  await ev(`localStorage.clear(); HT.i18n.setLang('zh'); true`);
  await ev(`location.reload()`);
  await sleep(1600);
  await ev(HELPERS);
  check(await ev(`!document.querySelector('.np-tray.open')`), 'mobile: the tray stays closed until a blank is tapped');
  check(await ev(`document.documentElement.scrollWidth <= 392`), 'mobile: no sideways scrolling');
  await shot('notes-m-zh-p1');
  await ev(`__np.open(3)`);
  await sleep(500);
  check(await ev(`!!document.querySelector('.np-tray.open') && document.querySelector('.np-tray-title').textContent === '选择要填入的内容'`), 'mobile: tapping a blank opens the Chinese answer tray');
  await shot('notes-m-zh-tray', false);
  await ev(`__np.fill(0)`);
  await sleep(250);
  await ev(`__np.check()`);
  await sleep(600);
  check((await ev(`__np.score()`)).includes('22 / 22'), 'mobile: page 1 all correct (22 / 22)');
  await shot('notes-m-zh-p1-checked');

  // Typing on a phone: big enough text (no zoom-in on iPhone) and no sideways scrolling.
  await ev(`document.querySelectorAll('.np-input-mode .seg button')[1].click()`);
  await sleep(300);
  await ev(`document.querySelector('.modal .btn-primary').click()`);
  await sleep(500);
  const mob = await ev(`({ n: document.querySelectorAll('.np-sheet input.np-input').length, fs: parseFloat(getComputedStyle(document.querySelector('input.np-input')).fontSize), w: document.documentElement.scrollWidth })`);
  check(mob.n === 22 && mob.fs >= 16 && mob.w <= 392, `mobile typing: 22 fields, ${mob.fs}px text (≥16px), no sideways scroll (${mob.w}px)`);
  await ev(`__np.type(0, 'port city'); __np.type(1, 'Euphrates River'); __np.type(2, 'city to a kingdom'); document.querySelector('input.np-input[data-b="3"]').focus()`);
  await sleep(300);
  check(await ev(`[0, 1, 2].every(id => { const i = document.querySelector('input.np-input[data-b="' + id + '"]'); return i.scrollWidth <= i.clientWidth + 1; }) && document.documentElement.scrollWidth <= 392`), 'mobile typing: fields grow to show the whole typed answer');
  await shot('notes-m-zh-typing', false);

  console.log(`\n== problems (${problems.length})`);
  problems.forEach(p => console.log(' - ' + p));
  process.exitCode = problems.length ? 1 : 0;
} catch (e) {
  console.error(e); process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch {}
  chrome.kill(); await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
