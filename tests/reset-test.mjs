// Progress reset checks (lesson, quiz, chapter, course) via CDP (no dependencies).
// Usage: node tests/reset-test.mjs
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.env.HT_BASE || 'http://127.0.0.1:8799/';
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9920 + Math.floor(Math.random() * 70);
const profile = join(tmpdir(), 'ht-rst-' + Date.now());
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--mute-audio', 'about:blank'], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(); const problems = [];
const send = (method, params = {}) => new Promise((resolve, reject) => { const m = ++id; pending.set(m, { resolve, reject }); ws.send(JSON.stringify({ id: m, method, params })); });
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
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
  });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: `${BASE}?lang=en#/` });
  await sleep(1000);

  // Seed progress for 1-3 (pages + quiz + practice)
  await ev(`localStorage.clear(); HT.progress.save('1-3', { slide: 6, max: 12, quizBest: 92, quizLast: 92, completed: true, practiceBest: 100 }); location.reload(); true`);
  await sleep(1100);

  // 1. Open card ⋯ menu -> click Clear quiz & practice scores -> cancel first, then confirm
  await ev(`document.querySelector('.lesson-card-wrap .card-menu-btn').click()`);
  await sleep(150);
  await ev(`document.querySelectorAll('.pop-menu.open .pop-item')[1].click()`);
  await sleep(150);
  check(await ev(`document.activeElement.classList.contains('btn') && !document.activeElement.classList.contains('btn-danger')`), 'modal focuses Cancel by default');
  await ev(`document.querySelector('.modal .modal-actions .btn').click()`); // Cancel
  await sleep(200);
  check(await ev(`HT.progress.get('1-3').quizBest === 92`), 'Cancel preserves quiz score');

  await ev(`document.querySelector('.lesson-card-wrap .card-menu-btn').click()`);
  await sleep(150);
  await ev(`document.querySelectorAll('.pop-menu.open .pop-item')[1].click()`);
  await sleep(150);
  await ev(`document.querySelector('.modal .btn-danger').click()`); // Confirm
  await sleep(250);
  const afterQuizReset = await ev(`HT.progress.get('1-3')`);
  check(afterQuizReset.quizBest === undefined && afterQuizReset.practiceBest === undefined && afterQuizReset.max === 12, 'Clear quiz & practice removes scores while keeping page progress');

  // 2. Whole-course reset from progress footer
  await ev(`document.querySelector('.reset-course').click()`);
  await sleep(150);
  await ev(`document.querySelector('.modal .btn-danger').click()`);
  await sleep(250);
  check(await ev(`!HT.progress.has('1-3')`), 'Reset all progress clears everything');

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
