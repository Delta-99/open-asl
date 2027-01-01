import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { FieldValue } from 'firebase-admin/firestore';
import { RUNTIME_MANIFEST as manifest, decodeRecordedAction, recordingLoader, reconstructRecording, registerBoardSource, runtimeFile, storedRecording, type RecordingRuntime } from '../../packages/content/src/index';
import { COL, type MatchDoc, type MatchActionDoc } from '../../packages/platform/src/index';
import { prepareMatchScenario } from '../../functions/src/lib/scenarios';

const loader = recordingLoader(manifest, async (id) => {
  const bytes = await readFile(new URL(`../../runtime-archive/${runtimeFile(id)}`, import.meta.url));
  if (createHash('sha256').update(bytes).digest('hex') !== id) throw new Error(`Corrupt runtime ${id}`);
  return await import(`data:text/javascript;base64,${bytes.toString('base64')}`) as Omit<RecordingRuntime, 'id'>;
});

class GameChangedDuringBootstrap extends Error {}

/** Deployment preflight is read-only unless bootstrap/activate is explicitly requested with --write. */
/**
 * The maps delivered at run time (a printed module's own sheet, kept beside the functions as `functions/commercial/<id>/
 * board.json`): the functions register each as they load, so a game on one is checked with the same map here.
 */
function registerRuntimeBoards() {
  const root = new URL('../../functions/commercial/', import.meta.url);
  if (!existsSync(root)) return;
  for (const id of readdirSync(root)) {
    const file = new URL(`${id}/board.json`, root);
    if (!existsSync(file)) continue;
    const sheet = JSON.parse(readFileSync(file, 'utf8')) as { source: Parameters<typeof registerBoardSource>[1]; shape?: Parameters<typeof registerBoardSource>[2] };
    registerBoardSource(id, sheet.source, sheet.shape);
  }
}

export async function manageRuntime(db: Firestore, mode: string, write: boolean, allowBrokenLegacy = false, hostingOrigin?: string) {
  registerRuntimeBoards();
  if (!['audit', 'check', 'bootstrap', 'activate'].includes(mode)) throw new Error('Use runtime audit|check|bootstrap|activate [--write]');
  if (mode === 'audit' && write) throw new Error('Runtime audit is read-only');
  if (allowBrokenLegacy && mode !== 'bootstrap') throw new Error('Legacy exceptions may only be established during bootstrap');
  const releaseRef = db.collection('releases').doc('rules');
  const previous = (await releaseRef.get()).data();
  for (const id of previous?.runtimeIds ?? []) if (!manifest.runtimeIds.includes(id)) throw new Error(`Release would remove retained runtime ${id}`);
  for (const migration of previous?.migrations ?? []) {
    if (JSON.stringify(manifest.migrations.find((m: { id: string }) => m.id === migration.id)) !== JSON.stringify(migration)) throw new Error(`Release would change or remove migration ${migration.id}`);
  }
  if (previous?.baselineId && previous.baselineId !== manifest.baselineId) throw new Error('The initial runtime cannot change');
  if (mode === 'bootstrap' && manifest.currentId !== manifest.baselineId) throw new Error('Bootstrap must use the unchanged baseline runtime');
  if (!previous && manifest.currentId !== manifest.baselineId) throw new Error('Bootstrap must precede rules changes');
  // Also verify the deployed static artifacts before activating rules. No source or report data is published here.
  if (mode === 'activate' && write && !process.env.FIRESTORE_EMULATOR_HOST) {
    if (!hostingOrigin) throw new Error('Activation needs the hosting origin that serves /runtimes/');
    for (const id of manifest.runtimeIds) {
      const response = await fetch(`${hostingOrigin}/runtimes/${runtimeFile(id)}`, { cache: 'no-store' });
      if (!response.ok || createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex') !== id) throw new Error(`Hosting has not published runtime ${id}`);
    }
  }
  await loader.ensure(manifest.currentId);
  const matches = await db.collection(COL.matches).where('status', 'in', ['active', 'open']).get();
  const legacyExceptions: Record<string, { fingerprint: string; reason: string }> = { ...previous?.legacyExceptions };
  let failed = 0;
  let skipped = 0;
  const pending = [...matches.docs];
  const retries = new Map<string, number>();
  for (const snapshot of pending) {
    const ref = snapshot.ref;
    // The inventory can take minutes to verify. Read each table again when its turn arrives.
    const match = (await ref.get()).data() as MatchDoc | undefined;
    if (!match || !['active', 'open'].includes(match.status)) continue;
    const query = ref.collection(COL.actions).orderBy('seq');
    const recorded = await query.get();
    const docs = recorded.docs.map((d) => d.data() as MatchActionDoc);
    if (docs.some((d, i) => d.seq !== i + 1)) throw new Error(`${ref.id}: recording sequence gap`);
    const seed = match.seed ?? (await ref.collection(COL.private).doc('game').get()).data()?.seed;
    if (!seed) throw new Error(`${ref.id}: missing private seed`);
    const header = match.recording ?? { format: 1 as const, initialRuntimeId: manifest.baselineId, scenarioJson: JSON.stringify(prepareMatchScenario(match).scenario) };
    const recording = storedRecording(header, seed, docs.map(decodeRecordedAction));
    const fingerprint = createHash('sha256').update(JSON.stringify(recording)).digest('hex');
    if (!match.recording && !match.campaign && legacyExceptions[fingerprint]?.fingerprint === fingerprint) {
      console.log(`${ref.id}: unchanged pre-existing broken legacy recording (excluded)`);
      skipped++;
      continue;
    }
    const registry = await loader.prepare(recording);
    let replayed = 0;
    let result: ReturnType<typeof reconstructRecording>;
    try {
      result = reconstructRecording(recording, registry, () => { replayed++; });
    } catch (error) {
      const message = `${ref.id}: reconstruction failed at action ${replayed + 1} of ${docs.length}: ${error instanceof Error ? error.message : String(error)}`;
      if (allowBrokenLegacy && !match.recording && !match.campaign) {
        legacyExceptions[fingerprint] = { fingerprint, reason: `Pre-existing reconstruction failure at action ${replayed + 1}` };
        console.log(`${message}; preserving as pre-existing broken legacy recording`);
        skipped++;
        continue;
      }
      if (mode !== 'audit') throw new Error(message);
      console.error(message);
      failed++;
      continue;
    }
    if (result.runtimeId !== manifest.currentId) {
      const id = loader.migration(result.runtimeId, manifest.currentId);
      const state = loader.registry.migrate(id, result.runtimeId, manifest.currentId, result.state);
      loader.registry.runtime(manifest.currentId).create(recording.scenario, seed).engine.currentDecision(state);
    }
    // Outgoing clients may have appended under the old rules without updating actionCount.
    // The post-deploy bootstrap reconciles those verified recordings too.
    if (!match.recording || (mode === 'bootstrap' && match.actionCount !== docs.length)) {
      if (mode !== 'bootstrap' && mode !== 'audit') throw new Error(`${ref.id}: unversioned active game; run runtime bootstrap --write first`);
      if (write) try { await db.runTransaction(async (tx) => {
        const fresh = (await tx.get(ref)).data() as MatchDoc | undefined;
        const freshActions = (await tx.get(query)).docs.map((d) => d.data() as MatchActionDoc);
        if (!fresh || !['active', 'open'].includes(fresh.status)) return;
        if (JSON.stringify(freshActions) !== JSON.stringify(docs) || JSON.stringify(fresh) !== JSON.stringify(match)) throw new GameChangedDuringBootstrap(`${ref.id}: game moved during bootstrap`);
        tx.update(ref, { recording: header, actionCount: docs.length, summary: { turn: result.state.turn, phase: result.state.phase, attacker: result.state.attacker, seq: match.model === 'views' ? docs.length : result.state.seq, toMove: result.state.result ? null : result.engine.currentDecision(result.state)?.owner ?? null } });
      }); } catch (error) {
        const attempt = retries.get(ref.id) ?? 0;
        if (!(error instanceof GameChangedDuringBootstrap) || attempt >= 5) throw error;
        retries.set(ref.id, attempt + 1);
        pending.push(snapshot);
        console.log(`${ref.id}: game advanced; retrying its current recording (${attempt + 1}/5)`);
        continue;
      }
    }
    console.log(`${ref.id}: verified ${docs.length} actions${match.campaign ? ' (campaign)' : ''}`);
  }
  if (write && mode === 'bootstrap') {
    await db.runTransaction(async (tx) => {
      const fresh = (await tx.get(releaseRef)).data();
      if (fresh?.runtimeId !== previous?.runtimeId) throw new Error('Another deployment activated rules; rerun bootstrap');
      tx.set(releaseRef, { runtimeId: manifest.baselineId, runtimeIds: manifest.runtimeIds, baselineId: manifest.baselineId, migrations: manifest.migrations, legacyExceptions, activatedAt: fresh?.activatedAt ?? FieldValue.serverTimestamp() });
    });
  }
  if (write && mode === 'activate') {
    await db.runTransaction(async (tx) => {
      const fresh = (await tx.get(releaseRef)).data();
      if (fresh?.runtimeId !== previous?.runtimeId) throw new Error('Another deployment activated rules; rerun preflight');
      tx.set(releaseRef, { runtimeId: manifest.currentId, runtimeIds: manifest.runtimeIds, baselineId: manifest.baselineId, migrations: manifest.migrations, legacyExceptions, activatedAt: FieldValue.serverTimestamp() });
    });
  }
  console.log(`${mode}: ${matches.size} open/active games checked; ${failed} failed; ${skipped} unchanged legacy exceptions${write ? '' : ' (read-only)'}`);
}
