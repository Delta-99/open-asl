#!/usr/bin/env node
// Browser check for postponing an online match by agreement: alice asks, carol agrees; both boards turn into the
// postponed card with the stopped clock; alice presses Rejoin and waits in the room; carol presses Rejoin and the game
// resumes on both boards with its clock running again. One device runs at tablet size (1024×768).
// Needs `pnpm dev` up and `pnpm seed alice@example.com carol@example.com`, like undo.mjs.
// Options: SHOTS=<dir> saves screenshots, WEB=<url> for another dev server, PORT_SHIFT=<n> for an emulator stack whose
// ports are n higher.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const WEB = process.env.WEB ?? 'http://localhost:5173';
const SHOTS = process.env.SHOTS ?? null;
const SHIFT = Number(process.env.PORT_SHIFT ?? 0);
const AUTH = `127.0.0.1:${9099 + SHIFT}`, FS = `127.0.0.1:${8080 + SHIFT}`, FN = `127.0.0.1:${5001 + SHIFT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (m) => { throw new Error(m); };
const expect = (c, m) => { if (!c) fail(m); };
const bin = ['chromium', 'chromium-browser', 'google-chrome'].find((c) => spawnSync('which', [c]).status === 0) ?? fail('no chromium');
const devices = [];
process.on('exit', () => { for (const d of devices) { try { d.proc.kill(); } catch {} try { rmSync(d.profile, { recursive: true, force: true }); } catch {} } });

async function launch(name, port, email) {
  const profile = mkdtempSync(join(tmpdir(), `asl-postpone-${name}-`));
  const proc = spawn(bin, ['--headless=new', '--mute-audio', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1600,1000', '--no-first-run', '--no-sandbox', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
  const d = { name, proc, profile, errors: [], email };
  devices.push(d);
  let targets = null;
  for (let i = 0; i < 60 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(250); } }
  if (!targets) fail(`${name}: no devtools`);
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map();
  ws.onmessage = (m) => {
    const x = JSON.parse(m.data);
    if (x.id && pending.has(x.id)) { pending.get(x.id)(x); pending.delete(x.id); return; }
    if (x.method === 'Runtime.exceptionThrown') d.errors.push(`exception: ${x.params.exceptionDetails.exception?.description ?? x.params.exceptionDetails.text}`);
    if (x.method === 'Runtime.consoleAPICalled' && x.params.type === 'error') d.errors.push(`console.error: ${x.params.args.map((a) => a.description ?? a.value).join(' ')}`);
  };
  d.send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  d.evaluate = async (js) => {
    const r = await d.send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(`${name}: eval failed: ${r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text}\n${js.slice(0, 200)}`);
    return r.result?.result?.value;
  };
  let n = 0;
  d.shot = async (label) => { if (!SHOTS) return; const r = await d.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(SHOTS, `${name}-${String(++n).padStart(2, '0')}-${label}.png`), Buffer.from(r.result.data, 'base64')); };
  d.waitFor = async (js, what, ms = 20000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (await d.evaluate(`!!(${js})`)) return; await sleep(120); }
    await d.shot('timeout');
    fail(`${name}: timed out waiting for ${what}`);
  };
  d.hexClient = async (hex) => JSON.parse(await d.evaluate(`JSON.stringify(window.aslBoard.hexToClient(${JSON.stringify(hex)}))`)) ?? fail(`no hex ${hex}`);
  d.ctrlClickHex = async (hex, dx = 0, dy = 0) => {
    const c = await d.hexClient(hex);
    c.x += dx; c.y += dy;
    await d.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: c.x, y: c.y, modifiers: 2 });
    await d.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: c.x, y: c.y, button: 'left', clickCount: 1, modifiers: 2 });
    await d.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: c.x, y: c.y, button: 'left', clickCount: 1, modifiers: 2 });
  };
  d.rightHex = async (hex) => {
    const c = await d.hexClient(hex);
    await d.evaluate(`document.querySelector('.board canvas, canvas').dispatchEvent(new MouseEvent('contextmenu', { clientX: ${c.x}, clientY: ${c.y}, bubbles: true, cancelable: true, button: 2 }))`);
    await sleep(350);
  };
  d.wheel = async (label) =>
    d.evaluate(`(() => {
      const items = [...document.querySelectorAll('.aw-item')].map((b) => ({ b, t: b.querySelector('.aw-label')?.textContent.trim() ?? '' }));
      const hit = items.find((i) => i.t === ${JSON.stringify(label)}) ?? items.find((i) => i.t.startsWith(${JSON.stringify(label)}));
      if (!hit) return 'missing (wheel shows: ' + items.map((i) => i.t).join(' | ') + ')';
      if (hit.b.disabled) return 'disabled';
      hit.b.click();
      return 'ok';
    })()`);
  /** Clicks the enabled button reading `text` (inside a dialog when `inModal`); 'ok' or 'missing'. */
  d.click = async (text, inModal = false) =>
    d.evaluate(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(inModal ? '.modal button' : 'button')})].find((b) => !b.disabled && b.textContent.trim() === ${JSON.stringify(text)}); if (!b) return 'missing'; b.click(); return 'ok'; })()`);
  d.modal = async () => d.evaluate(`document.querySelector('.modal')?.textContent ?? null`);
  d.undoEnabled = async () => d.evaluate(`(() => { const b = [...document.querySelectorAll('.side-head button')].find((b) => b.textContent.trim() === 'Undo'); return b ? !b.disabled : null; })()`);
  await d.send('Page.enable'); await d.send('Runtime.enable');
  await d.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });
  d.token = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'password', returnSecureToken: true }) }).then((r) => r.json());
  if (!d.token?.idToken) fail(`${name}: cannot sign in as ${email}`);
  await d.send('Page.navigate', { url: `${WEB}/login` });
  await d.waitFor(`document.querySelector('input[type=email]') || location.pathname.startsWith('/app')`, 'login page');
  if (await d.evaluate(`!!document.querySelector('input[type=email]')`)) {
    await d.evaluate(`document.querySelector('input[type=email]').focus()`);
    await d.send('Input.insertText', { text: email });
    await d.evaluate(`document.querySelector('input[type=password]').focus()`);
    await d.send('Input.insertText', { text: 'password' });
    for (let i = 0; i < 4; i++) {
      await d.evaluate(`document.querySelector('form button.primary')?.click()`);
      await sleep(2500);
      if (await d.evaluate(`location.pathname.startsWith('/app')`)) break;
    }
    await d.waitFor(`location.pathname.startsWith('/app')`, 'lobby');
  }
  // The member claim is granted on first sign-in through the app: take a token minted after it.
  await sleep(500);
  d.token = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'password', returnSecureToken: true }) }).then((r) => r.json());
  d.api = async (fn, data) => (await fetch(`http://${FN}/demo-asl-web/us-central1/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${d.token.idToken}` }, body: JSON.stringify({ data }) })).json();
  d.open = async (matchId) => {
    await d.send('Page.navigate', { url: `${WEB}/app/match/${matchId}` });
    await d.waitFor(`window.aslGame && window.aslBoard && document.querySelector('canvas') && window.aslBoard.stats().builds >= 1`, 'the match');
    await sleep(800);
    // Click the phase wheel away so it does not cover the hex.
    await d.evaluate(`document.querySelector('.pw-overlay')?.click()`);
    await sleep(400);
  };
  return d;
}


const docUrl = (id) => `http://${FS}/v1/projects/demo-asl-web/databases/(default)/documents/matches/${id}`;
const matchDoc = async (id) => (await fetch(docUrl(id), { headers: { authorization: 'Bearer owner' } })).json();
const actionCount = async (id) => Number((await matchDoc(id)).fields.actionCount.integerValue);

const alice = await launch('alice', 9333, 'alice@example.com');
const carol = await launch('carol', 9334, 'carol@example.com');

// Leftovers from an earlier run: concede any active online match alice or carol sits in.
{
  const r = await fetch(`http://${FS}/v1/projects/demo-asl-web/databases/(default)/documents/matches?pageSize=300`, { headers: { authorization: 'Bearer owner' } }).then((x) => x.json());
  for (const docu of r.documents ?? []) {
    const f = docu.fields ?? {};
    if (f.mode?.stringValue !== 'online' || !['active', 'open', 'postponed'].includes(f.status?.stringValue)) continue;
    const mid = docu.name.split('/').pop();
    const ids = (f.playerIds?.arrayValue?.values ?? []).map((v) => v.stringValue);
    for (const d of [alice, carol]) {
      if (ids.includes(d.token.localId)) { console.log(`leaving ${mid} as ${d.name}:`, JSON.stringify(await d.api('leaveMatch', { matchId: mid }))); break; }
    }
  }
}

const status = async (id) => (await matchDoc(id)).fields;
const created = await alice.api('createMatch', { mode: 'online', scenarioId: 'lma-9', balance: [], side: 'br', openSeat: true, pace: 'live' });
const matchId = created?.result?.matchId ?? fail(`createMatch: ${JSON.stringify(created)}`);
const joined = await carol.api('joinOpenMatch', { matchId });
expect(!joined.error, `joinOpenMatch: ${JSON.stringify(joined)}`);
console.log(`online match ${matchId}`);
await carol.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 768, deviceScaleFactor: 1, mobile: false });
await alice.open(matchId);
await carol.open(matchId);
const waitModal = async (d, re, what) => d.waitFor(`/${re.source}/.test(document.querySelector('.modal')?.textContent ?? '')`, what, 15000);
const clickStarts = async (d, prefix, inModal = false) =>
  d.evaluate(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(inModal ? '.modal button' : 'button')})].find((b) => !b.disabled && b.textContent.trim().startsWith(${JSON.stringify(prefix)})); if (!b) return 'missing'; b.click(); return 'ok'; })()`);

// 1. Ask, see the waiting banner, withdraw; ask again.
expect((await clickStarts(alice, 'Postpone')) === 'ok', 'alice: no Postpone… button');
await waitModal(alice, /Postpone this game\?/, 'the confirmation');
await alice.shot('ask');
expect((await clickStarts(alice, 'Ask', true)) === 'ok', 'alice: no Ask button');
await alice.waitFor(`/Waiting for .* to answer/.test(document.body.textContent)`, 'the waiting banner');
await waitModal(carol, /asks to postpone/, 'the question on carol\'s board');
await carol.shot('question');
expect((await alice.click('Withdraw')) === 'ok', 'alice: no Withdraw');
await carol.waitFor(`!/asks to postpone/.test(document.querySelector('.modal')?.textContent ?? '')`, 'the question to go once withdrawn');
console.log('withdraw ✓');

// 2. Refused.
expect((await clickStarts(alice, 'Postpone')) === 'ok', 'alice: no Postpone… button (2)');
await waitModal(alice, /Postpone this game\?/, 'the confirmation (2)');
expect((await clickStarts(alice, 'Ask', true)) === 'ok', 'alice: no Ask button (2)');
await waitModal(carol, /asks to postpone/, 'the question (2)');
expect((await carol.click('Play on', true)) === 'ok', 'carol: no Play on');
await waitModal(alice, /Not postponed/, 'the refusal');
expect((await alice.click('OK', true)) === 'ok', 'alice: no OK on the refusal');
expect((await status(matchId)).status.stringValue === 'active', 'a refusal leaves the match active');
console.log('refuse ✓');

// 3. Agreed: both boards turn into the postponed card.
expect((await clickStarts(alice, 'Postpone')) === 'ok', 'alice: no Postpone… button (3)');
await waitModal(alice, /Postpone this game\?/, 'the confirmation (3)');
expect((await clickStarts(alice, 'Ask', true)) === 'ok', 'alice: no Ask button (3)');
await waitModal(carol, /asks to postpone/, 'the question (3)');
expect((await carol.click('Agree', true)) === 'ok', 'carol: no Agree');
for (const d of [alice, carol]) await d.waitFor(`/clock stopped with/.test(document.body.textContent)`, `${d.name}: the postponed card`);
const f = await status(matchId);
expect(f.status.stringValue === 'postponed', `status postponed (${f.status.stringValue})`);
expect(!f.deadline || 'nullValue' in f.deadline, 'no deadline while postponed');
await alice.shot('postponed');
await carol.shot('postponed-tablet');
console.log('agree → postponed ✓');

// 4. Rejoin: alice waits in the room, carol arrives, the game resumes on both boards.
expect((await alice.click('Rejoin')) === 'ok', 'alice: no Rejoin');
await alice.waitFor(`/Stop waiting/.test(document.body.textContent)`, 'the waiting room');
await sleep(1200);
await alice.shot('room');
await carol.waitFor(`/is back and waiting for you/.test(document.body.textContent)`, 'carol sees alice waiting');
await carol.shot('they-wait');
expect((await carol.click('Rejoin')) === 'ok', 'carol: no Rejoin');
for (const d of [alice, carol]) await d.waitFor(`window.aslGame && document.querySelector('canvas')`, `${d.name}: the game back`, 25000);
const g = await status(matchId);
expect(g.status.stringValue === 'active', `status active after both rejoined (${g.status.stringValue})`);
expect(!!g.deadline?.mapValue?.fields?.at?.timestampValue, 'the clock runs again');
await sleep(800);
await alice.shot('resumed');
await carol.shot('resumed-tablet');
console.log('rejoin together → resumed ✓');

console.log('leave:', JSON.stringify(await alice.api('leaveMatch', { matchId })));
for (const d of devices) if (d.errors.length) { console.log(`${d.name} page errors:`, d.errors.slice(0, 5)); process.exitCode = 1; }
console.log('done');
process.exit(process.exitCode ?? 0);
