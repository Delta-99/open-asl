#!/usr/bin/env node
// Browser check for setting up before a scheduled start: alice posts a game and sets up at once, before anyone has
// booked; carol books a time and lays out her setup, whose Confirm waits for the start; both review the setups (Both /
// Mine / Theirs) as long as they like; when the table opens the match goes live and carol's setup is accepted.
// One device runs at tablet size (768×1024, portrait).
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
  const profile = mkdtempSync(join(tmpdir(), `asl-prestart-${name}-`));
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
    if (f.mode?.stringValue !== 'online' || !['active', 'open', 'postponed', 'staged'].includes(f.status?.stringValue)) continue;
    const mid = docu.name.split('/').pop();
    const ids = (f.playerIds?.arrayValue?.values ?? []).map((v) => v.stringValue);
    for (const d of [alice, carol]) {
      if (ids.includes(d.token.localId)) { console.log(`leaving ${mid} as ${d.name}:`, JSON.stringify(await d.api('leaveMatch', { matchId: mid }))); break; }
    }
  }
}


const fields = async (id) => (await matchDoc(id)).fields;
const listingUrl = (id) => `http://${FS}/v1/projects/demo-asl-web/databases/(default)/documents/gameListings/${id}`;
const patch = async (url, field, value) => {
  const r = await fetch(`${url}?updateMask.fieldPaths=${field}`, { method: 'PATCH', headers: { authorization: 'Bearer owner', 'content-type': 'application/json' }, body: JSON.stringify({ fields: { [field]: value } }) });
  if (!r.ok) fail(`patch ${field}: ${await r.text()}`);
};
// Withdraw leftover listings of an earlier run.
for (const d of [alice, carol]) {
  const r = await fetch(`http://${FS}/v1/projects/demo-asl-web/databases/(default)/documents/gameListings?pageSize=300`, { headers: { authorization: 'Bearer owner' } }).then((x) => x.json());
  for (const docu of r.documents ?? []) {
    const f = docu.fields ?? {};
    const seated = f.hostUid?.stringValue === d.token.localId || (f.playerIds?.arrayValue?.values ?? []).some((v) => v.stringValue === d.token.localId);
    if (seated && ['open', 'scheduled'].includes(f.status?.stringValue)) await d.api('withdrawGameListing', { listingId: docu.name.split('/').pop() });
  }
}

// Posting and booking need a public profile: give the test accounts one in the emulator.
for (const d of [alice, carol]) {
  const url = `http://${FS}/v1/projects/demo-asl-web/databases/(default)/documents/publicProfiles/${d.token.localId}`;
  if ((await fetch(url, { headers: { authorization: 'Bearer owner' } })).ok) continue;
  const str = (v) => ({ stringValue: v });
  await fetch(url, { method: 'PATCH', headers: { authorization: 'Bearer owner', 'content-type': 'application/json' }, body: JSON.stringify({ fields: { uid: str(d.token.localId), nickname: str(d.name), nicknameNormalized: str(d.name), photoURL: { nullValue: null }, description: str(''), location: str(''), language: str('en'), xp: { integerValue: '0' }, elo: { integerValue: '1200' } } }) });
}
const SCENARIO = process.env.SCENARIO ?? 'lma-9';
const halfHour = (ms) => Math.ceil(ms / 1800_000) * 1800_000;
// A random later day, clear of the slots earlier runs booked (the table is opened early below).
const start = halfHour(Date.now() + (1 + Math.floor(Math.random() * 60)) * 86400_000);
const posted = await alice.api('createGameListing', { scenarioId: SCENARIO, balance: [], side: 'random', durationMinutes: 120, timezone: 'UTC', availability: [{ start: new Date(start).toISOString(), end: new Date(start + 4 * 3600_000).toISOString() }] });
const listingId = posted?.result?.listingId ?? fail(`createGameListing: ${JSON.stringify(posted)}`);
const listing = await (await fetch(listingUrl(listingId), { headers: { authorization: 'Bearer owner' } })).json();
const matchId = listing.fields.matchId?.stringValue ?? fail('the listing has no staged match');
let f = await fields(matchId);
expect(f.status.stringValue === 'staged', `staged match (${f.status.stringValue})`);
console.log(`listing ${listingId}, staged match ${matchId}`);

/** Places everything for the device's setup decision and presses Confirm on the wheel; returns the wheel's answer. */
async function setUp(d) {
  const h = await d.evaluate(`(() => { const G = window.aslGame; const busy = new Set(Object.values(G.state.pieces).map((p) => p.loc.hex).filter(Boolean)); for (const h of G.env.statics.map.hexes()) if (!busy.has(h.id)) return h.id; return null; })()`);
  await d.rightHex(h);
  if ((await d.wheel('Auto-place the rest')) === 'ok') await sleep(600);
  else await d.evaluate(`document.querySelector('.aw-backdrop')?.click()`);
  await d.rightHex(h);
  const r = await d.wheel('Confirm');
  if (r !== 'ok') await d.evaluate(`document.querySelector('.aw-backdrop')?.click()`);
  return r;
}

// 1. Alice, alone at the table: she sets up now if her side sets up first; the board shows the pre-start banner.
await alice.open(matchId);
await alice.waitFor(`!!document.querySelector('.prestart-banner')`, 'the pre-start banner');
await alice.shot('posted');
const aliceFirst = await alice.evaluate(`!!aslGame.owner`);
if (aliceFirst) {
  expect((await setUp(alice)) === 'ok', 'alice: Confirm should be open for the first setup before anyone books');
  for (let i = 0; i < 100 && Number((await fields(matchId)).actionCount.integerValue) === 0; i++) await sleep(150);
  await alice.shot('first-setup');
  expect(Number((await fields(matchId)).actionCount.integerValue) === 1, `alice's setup recorded while staged (errors: ${alice.errors.slice(0, 3).join(' | ')})`);
  console.log('first setup before booking ✓');
} else console.log('alice drew the second side: her setup waits for the booking');

// 2. Carol books; the opponent seat fills, still staged, no clock.
const booked = await carol.api('scheduleGameListing', { listingId, start: new Date(start).toISOString() });
expect(!booked.error, `scheduleGameListing: ${JSON.stringify(booked)}`);
f = await fields(matchId);
expect(f.status.stringValue === 'staged' && (!f.deadline || 'nullValue' in f.deadline), 'still staged, no clock, after booking');
await carol.send('Emulation.setDeviceMetricsOverride', { width: 768, height: 1024, deviceScaleFactor: 1, mobile: false });
await carol.open(matchId);
await carol.waitFor(`!!document.querySelector('.prestart-review')`, 'the review control after booking');
const second = aliceFirst ? carol : alice;
const firstDev = aliceFirst ? alice : carol;
if (!aliceFirst) {
  await carol.waitFor(`!!aslGame.owner`, 'carol: the first setup');
  expect((await setUp(carol)) === 'ok', 'carol: the first setup is open');
  for (let i = 0; i < 100 && Number((await fields(matchId)).actionCount.integerValue) === 0; i++) await sleep(150);
  await carol.shot('first-setup');
  expect(Number((await fields(matchId)).actionCount.integerValue) === 1, `carol's setup recorded while staged (last: ${await carol.evaluate(`aslGame.lastStagedSetup`)}, decisions: ${await carol.evaluate(`JSON.stringify(aslGame.state.decisions.map((d) => [d.kind, d.owner, d.deadlineClass]))`)})`);
  console.log('first setup after booking ✓');
}
// 3. The second setup is a draft: Confirm waits for the start, with the reason.
await second.waitFor(`!!aslGame.owner`, `${second.name}: the second setup`);
const before = Number((await fields(matchId)).actionCount.integerValue);
await setUp(second);
await second.waitFor(`/locked in when the game starts/.test(document.body.textContent)`, `${second.name}: the reason the Confirm waits`);
await sleep(1500);
expect(Number((await fields(matchId)).actionCount.integerValue) === before, `${second.name}: the last setup must wait for the start`);
await second.shot('held');
console.log('second setup held for the start ✓');
// 4. Review: Theirs / Mine / Both on both boards.
for (const d of [firstDev, second]) {
  for (const label of ['Theirs', 'Mine', 'Both']) {
    expect((await d.click(label)) === 'ok', `${d.name}: no ${label} toggle`);
    await sleep(500);
    await d.shot(`review-${label.toLowerCase()}`);
  }
}
console.log('review toggle ✓');
// 5. The table opens (the start brought forward in the emulator), the match goes live, the held setup is accepted.
const soon = new Date(Date.now() + 5 * 60_000).toISOString();
await patch(listingUrl(listingId), 'scheduledAt', { timestampValue: soon });
await patch(docUrl(matchId), 'clockFrom', { timestampValue: soon });
const opened = await alice.api('startScheduledGame', { listingId });
expect(!opened.error, `startScheduledGame: ${JSON.stringify(opened)}`);
f = await fields(matchId);
expect(f.status.stringValue === 'active', `live at the start (${f.status.stringValue})`);
await second.open(matchId);
const n = Number(f.actionCount.integerValue);
expect((await setUp(second)) === 'ok', `${second.name}: Confirm open once live`);
for (let i = 0; i < 100 && Number((await fields(matchId)).actionCount.integerValue) === n; i++) await sleep(150);
expect(Number((await fields(matchId)).actionCount.integerValue) === n + 1, 'the second setup recorded after the start');
await second.shot('live');
console.log('table opens → live, second setup accepted ✓');

console.log('leave:', JSON.stringify(await alice.api('leaveMatch', { matchId })));
for (const d of devices) if (d.errors.length) { console.log(`${d.name} page errors:`, d.errors.slice(0, 5)); process.exitCode = 1; }
console.log('done');
process.exit(process.exitCode ?? 0);
