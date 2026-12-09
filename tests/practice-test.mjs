// Extra-practice audit & UI runner via Chrome DevTools Protocol (no dependencies).
// Usage: node tests/practice-test.mjs
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.env.HT_BASE || 'http://127.0.0.1:8799/';
const HERE = new URL('./', import.meta.url).pathname;
mkdirSync(join(HERE, 'shots'), { recursive: true });
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9800 + Math.floor(Math.random() * 150);
const profile = join(tmpdir(), 'ht-prac-' + Date.now());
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
  writeFileSync(join(HERE, 'shots', name + '.png'), Buffer.from(r.data, 'base64'));
}
const check = (c, msg) => { if (!c) problems.push('FAIL: ' + msg); else console.log('  ok -', msg); };

const AUDIT = (lid, sets) => `(async () => {
  const L = HT.lessons['${lid}'];
  const out = { count: 0, problems: [], gens: {}, levelStats: [] };
  const evs = HT.t('l1_3.practice.bceEvents');
  for (let s = 0; s < ${sets}; s++) {
    const qs = HT.QuizView.buildPractice(L, 50);
    out.levelStats.push(qs.map(q => q.level));
    for (const q of qs) {
      out.count++;
      out.gens[q.gen] = (out.gens[q.gen] || 0) + 1;
      for (const lang of ['en', 'zh']) {
        HT.i18n.setLang(lang);
        const tx = q.texts();
        const all = JSON.stringify(tx);
        if (/\\{\\{|practice\\.|undefined|null|NaN/.test(all)) out.problems.push(q.gen + ' ' + lang + ' bad text: ' + all.slice(0, 160));
        if (!tx.prompt || !tx.explain) out.problems.push(q.gen + ' ' + lang + ' missing prompt/explain');
        if (q.type === 'choice') {
          if (!Array.isArray(tx.options) || tx.options.length < 2) out.problems.push(q.gen + ' too few options');
          else {
            if (new Set(tx.options).size !== tx.options.length) out.problems.push(q.gen + ' ' + lang + ' duplicate options: ' + tx.options.join(' | '));
            if (!(q.answer >= 0 && q.answer < tx.options.length)) out.problems.push(q.gen + ' answer index out of range');
          }
        }
        if (q.type === 'match' && (!tx.left || !tx.right || tx.left.length !== tx.right.length || new Set(tx.right).size !== tx.right.length)) {
          out.problems.push(q.gen + ' bad match');
        }
        if (q.type === 'truefalse' && typeof q.answer !== 'boolean') out.problems.push(q.gen + ' bad truefalse');
        if (q.type === 'hotspot') {
          const tmp = document.createElement('div');
          const v = q.diagram(tmp);
          const found = v.parts(q.answer);
          if (!found.length) out.problems.push(q.gen + ' missing hotspot target: ' + q.answer);
          v.destroy();
        }
      }
      // Independently verify mathematical BCE facts
      HT.i18n.setLang('en');
      const tx = q.texts();
      if (q.gen === 'bceCompare') {
        const yrs = [...tx.prompt.matchAll(/(\\d+) BCE/g)].map(m => +m[1]);
        const askEarlier = tx.prompt.includes('earlier');
        const want = askEarlier ? (yrs[0] > yrs[1] ? 0 : 1) : (yrs[0] < yrs[1] ? 0 : 1);
        if (q.answer !== want) out.problems.push('bceCompare wrong: ' + yrs.join(' vs ') + ' want ' + want + ' got ' + q.answer);
      }
      if (q.gen === 'chronOrder') {
        const correctOpt = tx.options[q.answer].split(' → ');
        const yrs = correctOpt.map(lbl => evs.find(e => e.label === lbl)?.yr);
        if (!(yrs[0] > yrs[1] && yrs[1] > yrs[2])) out.problems.push('chronOrder not strictly chronological: ' + yrs.join(','));
      }
    }
  }
  return out;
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
  });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });

  await send('Page.navigate', { url: `${BASE}?lang=en#/lesson/1-3/practice` });
  await sleep(1600);
  await shot('prac-setup-en');

  // Audit 2,000 generated questions (40 sets x 50 questions) in both EN & ZH
  const audit = await ev(AUDIT('1-3', 40));
  console.log(`Audited ${audit.count} generated questions across ${Object.keys(audit.gens).length} generators:`, audit.gens);
  check(audit.count === 2000, `generated 2000 questions (${audit.count})`);
  check(Object.keys(audit.gens).length === 12, `all 12 generators active (${Object.keys(audit.gens).length})`);
  check(audit.problems.length === 0, `zero audit problems (${audit.problems.length})`);
  audit.problems.slice(0, 10).forEach(p => problems.push('AUDIT: ' + p));

  // Verify difficulty ramp: first 30% must be level 1 only; last 35% must have > 50% level 3
  const earlyAll1 = audit.levelStats.every(set => set.slice(0, 15).every(lv => lv === 1));
  const lateLv3 = audit.levelStats.flatMap(set => set.slice(33)).filter(lv => lv === 3).length / (audit.levelStats.length * 17);
  check(earlyAll1, 'first 30% of every set is Basic (level 1) only');
  check(lateLv3 > 0.55, `last 35% is mostly Advanced (${Math.round(lateLv3 * 100)}%)`);

  // Play a full 10-question practice set through the UI in Chinese!
  await ev(`localStorage.clear(); HT.i18n.setLang('zh'); true`);
  await sleep(300);
  await shot('prac-setup-zh');
  await ev(`document.querySelector('.size-btn[data-size="10"]').click()`);
  await sleep(400);

  for (let n = 0; n < 10; n++) {
    await ev(`(() => {
      const st = HT.QuizView.inspect('1-3', 'practice');
      const q = st.questions[st.idx];
      const tx = q.texts();
      const body = document.querySelector('.q-body');
      const click = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const opts = () => [...body.querySelectorAll('.opts .opt')];
      if (q.type === 'choice') click(opts().find(b => b.textContent.trim() === HT.plain(tx.options[q.answer])));
      else if (q.type === 'truefalse') click(opts()[q.answer ? 0 : 1]);
      else if (q.type === 'hotspot') click(body.querySelector('.hv-part[data-part="' + q.answer + '"]'));
      else if (q.type === 'match') {
        const cols = body.querySelectorAll('.match .col');
        const R = [...cols[1].querySelectorAll('.opt')];
        cols[0].querySelectorAll('.opt').forEach((b, i) => { click(b); click(R.find(r => r.textContent.trim() === HT.plain(tx.right[i]))); });
      }
    })()`);
    await sleep(100);
    await ev(`document.querySelector('.q-actions .btn').click()`);
    await sleep(120);
    if (n === 8) await shot('prac-1-3-advanced-zh');
    await ev(`document.querySelector('.q-actions .btn').click()`);
    await sleep(180);
  }
  await sleep(1200);
  const res = await ev(`({ pct: document.querySelector('.ring b')?.textContent, prog: HT.progress.get('1-3') })`);
  check(res.pct === '100%', `10-question practice set finished 100% (got ${res.pct})`);
  check(res.prog.practiceBest === 100 && !res.prog.completed, 'practice best saved without marking lesson completed');
  await shot('prac-results-zh');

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
