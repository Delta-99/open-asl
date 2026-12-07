// Runs only against the isolated Firestore emulator started by test-rules.mjs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../apps/web/package.json', import.meta.url));
const { initializeApp, deleteApp } = require('firebase/app');
const { getFirestore, connectFirestoreEmulator, doc, setDoc, writeBatch, getDoc, terminate } = require('firebase/firestore');
const projectId = 'demo-asl-runtime-tests';
const address = process.env.FIRESTORE_EMULATOR_HOST;
if (!address || !/^127\.0\.0\.1:\d+$/.test(address)) throw new Error('An isolated local emulator is required');
const [host, port] = address.split(':');
const app = initializeApp({ projectId, apiKey: 'emulator-only' });
const db = getFirestore(app);
connectFirestoreEmulator(db, host, Number(port), { mockUserToken: { sub: 'runtime-test', user_id: 'runtime-test', member: true } });
const match = doc(db, 'matches', 'runtime-test');
const action = (seq) => doc(db, 'matches', 'runtime-test', 'actions', String(seq).padStart(6, '0'));
const A = 'a'.repeat(64), B = 'b'.repeat(64);
async function admin(path, fields) {
  const response = await fetch(`http://${address}/v1/projects/${projectId}/databases/(default)/documents/${path}`, {
    method: 'PATCH', headers: { authorization: 'Bearer owner', 'content-type': 'application/json' }, body: JSON.stringify({ fields }),
  });
  assert(response.ok, await response.text());
}
const text = (stringValue) => ({ stringValue });
await admin('matches/runtime-test', {
  mode: text('hotseat'), status: text('active'), createdBy: text('runtime-test'), visibility: text('private'),
  playerIds: { arrayValue: { values: [text('runtime-test')] } }, actionCount: { integerValue: '0' },
  recording: { mapValue: { fields: { format: { integerValue: '1' }, initialRuntimeId: text(A), scenarioJson: text('{}') } } },
});
await admin('releases/rules', { runtimeId: text(A) });
const recorded = (runtimeId, seq, migrationId) => ({ seq, json: JSON.stringify({ type: 'pass', side: 'a', decisionId: 'd' }), runtimeId, ...(migrationId ? { migrationId } : {}) });
async function append(runtimeId, seq, migrationId) {
  const batch = writeBatch(db);
  batch.set(action(seq), recorded(runtimeId, seq, migrationId));
  batch.update(match, { actionCount: seq });
  await batch.commit();
}
async function denied(work) { await assert.rejects(work, (error) => error.code === 'permission-denied'); }
try {
  await append(A, 1);
  await admin('releases/rules', { runtimeId: text(B) });
  await denied(() => append(A, 2));
  assert.equal((await getDoc(match)).data().actionCount, 1);
  await append(B, 2, 'A-B');
  await denied(() => setDoc(action(1), recorded(B, 1)));
  // A retry of an already accepted action remains idempotent even after activation.
  await setDoc(action(1), recorded(A, 1));
  await denied(() => setDoc(action(3), recorded(B, 3))); // missing atomic count update
  await denied(() => append(B, 4)); // sequence gap
  const undo = writeBatch(db);
  undo.delete(action(2));
  undo.update(match, { actionCount: 1 });
  await undo.commit();
  await append(B, 2, 'A-B');
  assert.equal((await getDoc(action(1))).data().runtimeId, A);
  assert.equal((await getDoc(action(2))).data().migrationId, 'A-B');
  console.log('Runtime rules PASS: stale moves refused, history immutable, append and undo atomic.');
} finally { await terminate(db); await deleteApp(app); }
