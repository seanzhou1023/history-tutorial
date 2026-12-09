// End-to-end lesson & quiz verification via Chrome DevTools Protocol (no dependencies).
// Usage: node tests/lesson-test.mjs <lessonId> [langs=en,zh] [mobile=0|1]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const LESSON = process.argv[2] || '1-3';
const LANGS = (process.argv[3] || 'en,zh').split(',');
const MOBILE = process.argv[4] === '1';
const BASE = process.env.HT_BASE || 'http://127.0.0.1:8799/';
const OUT = new URL('./shots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 300);
const profile = join(tmpdir(), 'ht-lt-' + Date.now());
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(); const problems = [];
const send = (method, params = {}) => new Promise((resolve, reject) => { const m = ++id; pending.set(m, { resolve, reject }); ws.send(JSON.stringify({ id: m, method, params })); });
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text) + '\n in: ' + expr.slice(0, 200));
  return r.result.value;
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  writeFileSync(join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
}
const check = (c, msg) => { if (!c) problems.push('FAIL: ' + msg); else console.log('  ok -', msg); };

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
  await send('Emulation.setDeviceMetricsOverride', MOBILE
    ? { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }
    : { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
  const tag = MOBILE ? 'm' : 'd';

  for (const lang of LANGS) {
    console.log(`== ${LESSON} ${lang} ${MOBILE ? 'mobile' : 'desktop'}`);
    await send('Page.navigate', { url: `${BASE}?lang=${lang}#/` });
    await sleep(1100);
    await ev(`localStorage.clear(); HT.i18n.setLang('${lang}'); true`);
    await sleep(300);
    await shot(`${tag}-${lang}-home-initial`);

    await ev(`location.hash = '#/lesson/${LESSON}/1'`);
    await sleep(1500);
    const total = await ev(`HT.lessons['${LESSON}'].slides.length`);
    for (let i = 1; i <= total; i++) {
      if (i > 1) { await ev(`location.hash = '#/lesson/${LESSON}/${i}'`); await sleep(1100); }
      const info = await ev(`({
        title: document.querySelector('.slide-text h2')?.textContent,
        id: HT.lessons['${LESSON}'].slides[${i - 1}].id,
        raw: (document.body.innerText.match(/\\b(l1_?\\d?|ui|quiz|home|reset)\\.[a-zA-Z_.]+|\\{\\{\\w+\\}\\}/g) || []),
        svgCount: document.querySelectorAll('.slide-stage svg').length
      })`);
      check(!!info.title && info.svgCount >= 1, `slide ${i} (${info.id}) renders: ${info.title}`);
      if (info.raw.length) problems.push(`slide ${i} (${lang}) raw keys: ${info.raw.join(', ')}`);

      // Exercise rich interactive widgets on key slides
      if (info.id === 'prep') {
        await ev(`document.querySelectorAll('.seg button')[2].click()`);
        await ev(`document.querySelectorAll('.mini-q .opt')[0].click()`);
        await sleep(200);
        check(await ev(`!!document.querySelector('.mini-q .feedback-line.ok')`), 'prep: BCE countdown mini-choice passes');
      }
      if (info.id === 'city_tour') {
        // Auto-tour kicks off ~800ms after slide mount; check step buttons disabled while running
        await sleep(200);
        const running = await ev(`(() => { const b = document.querySelectorAll('.tour-row .btn'); return { prev: b[1].disabled, next: b[2].disabled }; })()`);
        check(running.prev && running.next, 'city_tour: prev/next disabled while auto tour runs');
        await shot(`${tag}-${lang}-${LESSON}-tour-active`);
        await ev(`document.querySelectorAll('.tour-row .btn')[0].click()`); // stop tour
        await sleep(150);
        check(await ev(`!document.querySelectorAll('.tour-row .btn')[2].disabled`), 'city_tour: next step enabled after stopping');
        await ev(`document.querySelectorAll('.tour-row .btn')[2].click()`);
        await sleep(150);
        check(await ev(`document.querySelectorAll('.legend .chip.is-done').length >= 2`), 'city_tour: manual step marks landmark explored');
      }
      if (info.id === 'code') {
        await ev(`document.querySelectorAll('.law-btn')[4].click()`);
        await ev(`document.querySelectorAll('.seg')[1].querySelectorAll('button')[1].click()`);
        await sleep(200);
        check(await ev(`!!document.querySelector('.verdict-card')`), 'code: judge simulator updates verdict');
      }
      if (info.id === 'walls_gate') {
        // Click all 5 dragon parts!
        const seen = await ev(`(() => {
          const parts = ['head', 'body', 'forelegs', 'hindlegs', 'tail'];
          const svgs = document.querySelectorAll('.slide-stage svg');
          const dSvg = svgs[svgs.length - 1];
          parts.forEach(p => dSvg.querySelector('.hv-part[data-part="' + p + '"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
          return !!document.querySelector('.slide-stage .feedback-line.ok');
        })()`);
        check(seen, 'walls_gate: clicking all 5 Mušḫuššu parts completes inspection');
      }
      if (info.id === 'akitu_gardens') {
        await ev(`document.querySelectorAll('.clue-btn').forEach(b => b.click())`);
        await sleep(150);
        check(await ev(`document.querySelectorAll('.clue-btn.open').length === 3`), 'akitu_gardens: all 3 evidence clues expand');
      }
      if (info.id === 'label_game') {
        const done = await ev(`(() => {
          const parts = ['river', 'walls', 'gate', 'way', 'ziggurat', 'gardens', 'stele'];
          const svg = document.querySelector('.slide-stage svg');
          for (const p of parts) {
            document.querySelector('.label-bank .chip[data-part="' + p + '"]')?.click();
            svg.querySelector('.hv-part[data-part="' + p + '"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          }
          return { banner: !!document.querySelector('.done-banner'), pins: document.querySelectorAll('.stage-host .pin').length };
        })()`);
        check(done.banner && done.pins === 7, 'label_game: all 7 pins placed & celebration banner shown');
      }

      await shot(`${tag}-${lang}-${LESSON}-${String(i).padStart(2, '0')}`);
    }

    // Verify live mid-slide language switch keeps state & throws zero errors
    const other = lang === 'en' ? 'zh' : 'en';
    await ev(`location.hash = '#/lesson/${LESSON}/5'`);
    await sleep(400);
    await ev(`HT.i18n.setLang('${other}')`);
    await sleep(300);
    check(await ev(`document.documentElement.lang.startsWith('${other}')`), `live lang switch slide 5 -> ${other}`);
    await ev(`HT.i18n.setLang('${lang}')`);
    await sleep(300);

    // Quiz: answer everything correctly except the first truefalse (answered wrong on purpose)
    await ev(`location.hash = '#/lesson/${LESSON}/quiz'`);
    await sleep(900);
    const types = await ev(`HT.lessons['${LESSON}'].quiz.map(q => q.type)`);
    const wrongIdx = types.indexOf('truefalse');
    for (let n = 0; n < types.length; n++) {
      // Mid-quiz language switch test on question 3 (select answer, switch lang, verify preserved, switch back)
      if (n === 2) {
        await ev(`document.querySelectorAll('.q-body .opt')[0].click()`);
        await ev(`HT.i18n.setLang('${other}')`);
        await sleep(200);
        const kept = await ev(`document.querySelectorAll('.q-body .opt[aria-pressed="true"]').length === 1`);
        check(kept, 'quiz: live language switch preserves mid-question selection');
        await ev(`HT.i18n.setLang('${lang}')`);
        await sleep(200);
        // Unclick to let clean answer runner select exact answers
        await ev(`document.querySelectorAll('.q-body .opt[aria-pressed="true"]').forEach(b => b.click())`);
      }

      await ev(`(() => {
        const L = HT.lessons['${LESSON}'], q = L.quiz[${n}], base = L.key + '.quiz.' + q.id;
        const body = document.querySelector('.q-body');
        const click = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const opts = () => [...body.querySelectorAll('.opts .opt')];
        const label = i => HT.plain(HT.t(base + '.options')[i]);
        if (q.type === 'choice' || q.type === 'watch') click(opts().find(b => b.textContent.trim() === label(q.answer)));
        else if (q.type === 'truefalse') click(opts()[${n} === ${wrongIdx} ? (q.answer ? 1 : 0) : (q.answer ? 0 : 1)]);
        else if (q.type === 'multi') q.answers.forEach(i => click(opts().find(b => b.textContent.trim() === label(i))));
        else if (q.type === 'hotspot') click(body.querySelector('.hv-part[data-part="' + q.answer + '"]'));
        else if (q.type === 'match') {
          const rights = HT.t(base + '.right');
          const cols = body.querySelectorAll('.match .col');
          const R = [...cols[1].querySelectorAll('.opt')];
          cols[0].querySelectorAll('.opt').forEach((b, i) => { click(b); click(R.find(r => r.textContent.trim() === HT.plain(rights[i]))); });
        }
      })()`);
      await sleep(150);
      check(await ev(`!document.querySelector('.q-actions .btn').disabled`), `quiz q${n + 1} (${types[n]}) submittable`);
      await ev(`document.querySelector('.q-actions .btn').click()`);
      await sleep(200);
      const ok = await ev(`!!document.querySelector('.q-feedback.ok')`);
      check(n === wrongIdx ? !ok : ok, `quiz q${n + 1} graded ${n === wrongIdx ? 'wrong (intended)' : 'correct'}`);
      if (['hotspot', 'watch', 'match'].includes(types[n])) await shot(`${tag}-${lang}-${LESSON}-quiz-${n + 1}`);
      await ev(`document.querySelector('.q-actions .btn').click()`);
      await sleep(250);
    }
    await sleep(1300);
    const expect = Math.round((types.length - 1) / types.length * 100) + '%';
    const pct = await ev(`document.querySelector('.ring b')?.textContent`);
    check(pct === expect, `results show ${expect} (got ${pct})`);
    await shot(`${tag}-${lang}-${LESSON}-results`);

    await ev(`location.hash = '#/'`);
    await sleep(800);
    check(await ev(`[...document.querySelectorAll('a.lesson-card')].some(a => a.getAttribute('href').includes('${LESSON}') && a.querySelector('.badge.ok'))`), 'home shows lesson completed');
    await shot(`${tag}-${lang}-home-done`);
  }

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
