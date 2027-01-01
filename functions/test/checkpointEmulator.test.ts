/**
 * Position checkpoints (`lib/checkpoint.ts`, `lib/checkpointStore.ts`) against the local emulators: two seated players
 * play an online match through the deployed callables (functions emulator), and the Firestore side is read back.
 *
 * Opt-in only, on disposable loopback emulators started from this checkout (`pnpm emulators`), with a runtime that holds
 * the scenarios played:
 *   CHECKPOINT_EMULATOR=1 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 \
 *   FUNCTIONS_EMULATOR_ORIGIN=http://127.0.0.1:5001 pnpm --filter @asl/functions exec vitest run test/checkpointEmulator.test.ts
 *
 * A match is cloned (every document under it, under a new id) to stand for a cold instance: no instance has a position
 * cached for the new id, so its first call replays it from its stored documents, exactly as a fresh process would. The
 * original match is also played on after the functions bundle is touched, which makes the emulator start new workers.
 */
import { randomUUID } from 'node:crypto';
import { utimesSync } from 'node:fs';
import { initializeApp, deleteApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp, type DocumentReference, type Firestore } from 'firebase-admin/firestore';
import { gzipSync, gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { decodeRecordedAction, mulberry, newGame, pickMostlyDoing, storedRecording } from '@asl/content';
import type { Action, Engine, GameState } from '@asl/engine';
import { CZ_WINDOW } from '@asl/rules';
import { COL, RANDOM_SIDE, type MatchActionDoc, type MatchDoc } from '@asl/platform';
import { CHECKPOINT_EVERY, actionChain, checkpointRefusal, checkpointSlot, encodeCheckpoint, type CheckpointDoc } from '../src/lib/checkpoint';
import { slow } from '../../testing/slow';

const FS = process.env.FIRESTORE_EMULATOR_HOST ?? '';
const AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? '';
const ORIGIN = process.env.FUNCTIONS_EMULATOR_ORIGIN ?? '';
const PROJECT = process.env.GCLOUD_PROJECT ?? 'demo-asl-web';
const loopback = (h: string) => /^127\.0\.0\.1:\d+$/.test(h);
const enabled = process.env.CHECKPOINT_EMULATOR === '1' && loopback(FS) && loopback(AUTH) && /^http:\/\/127\.0\.0\.1:\d+$/.test(ORIGIN) && PROJECT.startsWith('demo-');

interface Player { uid: string; token: string }
type Called = { result?: Record<string, unknown>; error?: { message: string; status: string; details?: { code?: string } } };

describe.runIf(enabled)('position checkpoints of online matches, on the emulators', () => {
  let app: App;
  let db: Firestore;
  beforeAll(() => {
    app = initializeApp({ projectId: PROJECT }, `checkpoints-${randomUUID()}`);
    db = getFirestore(app);
  });
  afterAll(async () => {
    await deleteApp(app);
  });

  const signIn = async (email: string) => {
    const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password: 'password', returnSecureToken: true }),
    }).then((x) => x.json() as Promise<{ idToken: string; localId: string }>);
    return { uid: r.localId, token: r.idToken };
  };
  const call = async (fn: string, who: Player, data: Record<string, unknown>): Promise<Called> =>
    (await fetch(`${ORIGIN}/${PROJECT}/us-central1/${fn}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${who.token}` },
      body: JSON.stringify({ data }),
    })).json() as Promise<Called>;
  const ok = async (fn: string, who: Player, data: Record<string, unknown>) => {
    const r = await call(fn, who, data);
    if (r.error) throw new Error(`${fn}: ${r.error.status} ${r.error.message} ${JSON.stringify(r.error.details ?? {})}`);
    return r.result!;
  };
  /** A fresh invited player: an account, then the profile and `member` claim (`claimProfile`), then a token carrying it. */
  async function player(name: string): Promise<Player> {
    const email = `${name}-${randomUUID().slice(0, 8)}@example.com`;
    await getAuth(app).createUser({ email, password: 'password', emailVerified: true, displayName: name });
    await ok('claimProfile', await signIn(email), {});
    return signIn(email);
  }

  const matchRef = (id: string) => db.collection(COL.matches).doc(id) as DocumentReference<MatchDoc>;
  const checkpoints = async (id: string) =>
    Promise.all([0, 1].map(async (slot) => (await matchRef(id).collection(COL.private).doc(`checkpoint${slot}`).get()).data() as CheckpointDoc | undefined));
  const seedOf = async (id: string) => ((await matchRef(id).collection(COL.private).doc('game').get()).data() as { seed: string }).seed;
  const recorded = async (id: string) => (await matchRef(id).collection(COL.actions).orderBy('seq').get()).docs.map((d) => decodeRecordedAction(d.data() as MatchActionDoc));

  /** Every document under a match (the match itself first), by path relative to it. */
  async function dump(ref: DocumentReference): Promise<Map<string, Record<string, unknown>>> {
    const out = new Map<string, Record<string, unknown>>();
    const walk = async (doc: DocumentReference, path: string) => {
      const snap = await doc.get();
      if (snap.exists) out.set(path, snap.data()!);
      for (const col of await doc.listCollections()) for (const d of await col.listDocuments()) await walk(d, `${path}/${col.id}/${d.id}`);
    };
    await walk(ref, '');
    return out;
  }
  /** A copy of a match under a new id; `skip` leaves out documents by their relative path. */
  async function clone(id: string, skip: (path: string) => boolean = () => false): Promise<string> {
    const copy = db.collection(COL.matches).doc();
    for (const [path, data] of await dump(matchRef(id))) if (!skip(path)) await db.doc(copy.path + path).set(data);
    return copy.id;
  }
  /**
   * A document's data as compared: server times and clock instants, which differ from one commit to the next, left out;
   * a JSON field (a view's state or events) read as the value it holds. A state that came through a checkpoint's JSON has
   * no key whose value was `undefined`, so a key set again later can come in another order: the same value, other text.
   */
  const plain = (v: unknown, key = ''): unknown => {
    if (typeof v === 'string' && /json$/i.test(key)) return plain(JSON.parse(v));
    if (v instanceof Timestamp) return 'time';
    if (v instanceof Uint8Array) return Buffer.from(v).toString('base64');
    if (Array.isArray(v)) return v.map((x) => plain(x));
    if (v && typeof v === 'object') {
      const keys = Object.keys(v).filter((k) => !['updatedAt', 'playbackEnd', 'deadline'].includes(k) && (v as Record<string, unknown>)[k] !== undefined).sort();
      return Object.fromEntries(keys.map((k) => [k, plain((v as Record<string, unknown>)[k], k)]));
    }
    return v;
  };
  const comparable = async (id: string) => {
    const all = await dump(matchRef(id));
    return Object.fromEntries([...all].filter(([p]) => !p.startsWith('/private/checkpoint')).map(([p, d]) => [p, plain(d)]));
  };

  /**
   * One online match: the two players and a mirror of the position (the same engine the runtime was built from, given
   * the match's seed), from which each order is drawn at random.
   */
  async function table(scenarioId: string, rngSeed: number) {
    const [host, guest] = [await player('host'), await player('guest')];
    const { matchId } = (await ok('createMatch', host, { mode: 'online', scenarioId, openSeat: true, visibility: 'public', competition: 'friendly', side: RANDOM_SIDE })) as { matchId: string };
    await ok('joinOpenMatch', guest, { matchId });
    const match = (await matchRef(matchId).get()).data()!;
    expect(match.recording).toBeTruthy();
    const seed = await seedOf(matchId);
    const scenario = storedRecording(match.recording!, seed, []).scenario;
    const rand = mulberry(rngSeed);
    const t = {
      id: matchId,
      seed,
      header: match.recording!,
      runtimeId: match.recording!.initialRuntimeId,
      bySide: Object.fromEntries(Object.entries(match.seats).map(([side, s]) => [side, s!.uid === host.uid ? host : guest])) as Record<string, Player>,
      engine: undefined as unknown as Engine,
      state: undefined as unknown as GameState,
      count: 0,
      /** Replays the mirror from the recorded actions (after an undo), or plays on those it has not seen. */
      async sync(id = matchId, rebuild = false) {
        const actions = await recorded(id);
        if (rebuild || !t.engine) {
          const g = newGame(scenario, seed);
          t.engine = g.engine;
          t.state = g.state;
          t.count = 0;
        }
        for (const a of actions.slice(t.count)) t.state = t.engine.submit(t.state, a).state;
        t.count = actions.length;
        return actions;
      },
      /** A random order for the current decision, as a client sends it (the server adds side and decision id). */
      draw(avoid?: Action): Record<string, unknown> {
        const d = t.engine.currentDecision(t.state)!;
        let legal = t.engine.legalActions(t.state, d.owner);
        if (avoid && legal.length > 1) legal = legal.filter((a) => JSON.stringify(a) !== JSON.stringify(avoid));
        const { side: _s, decisionId: _d, ...order } = pickMostlyDoing(legal, t.state, t.engine, rand);
        return order;
      },
      decision: () => t.engine.currentDecision(t.state),
      /** Plays one decision through the callables: an order by its owner, or a window closed on time. */
      async step(id = matchId, order?: Record<string, unknown>) {
        const d = t.decision();
        if (!d) throw new Error('the game is over');
        if (d.kind === CZ_WINDOW) {
          // The window's fixed wait is moved into the past: either seat may then close it, with its standing order.
          const m = (await matchRef(id).get()).data()!;
          if (m.deadline?.class === 'window' && m.deadline.seq === m.actionCount) await matchRef(id).update({ 'deadline.at': Timestamp.fromMillis(Date.now() - 3_600_000) });
          await ok('closeWindow', t.bySide[d.owner]!, { matchId: id });
          return null;
        }
        return ok('submitAction', t.bySide[d.owner]!, { matchId: id, seq: t.count + 1, action: order ?? t.draw(), runtimeId: t.runtimeId });
      },
      async playTo(n: number, id = matchId) {
        while (t.count < n) {
          await t.step(id);
          await t.sync(id);
          if (t.state.result) throw new Error(`the game ended at action ${t.count}`);
        }
      },
      /** The stored checkpoints are the server's own of this very recording (`checkpointRefusal`). */
      async trusted(id = matchId) {
        const actions = await recorded(id);
        const recording = storedRecording(t.header, seed, actions);
        const chain = actionChain(recording.actions);
        return (await checkpoints(id)).map((doc) => (doc ? { at: doc.actionIndex, why: checkpointRefusal(doc, seed, recording, chain, actions.length) } : null));
      },
    };
    await t.sync();
    return t;
  }

  async function checkpointsAcrossPlay(scenarioId: string, rngSeed: number) {
    const t = await table(scenarioId, rngSeed);
    const id = t.id;

    // Checkpoints appear with the 25th and the 50th action, in alternating slots, each one trusted.
    await t.playTo(CHECKPOINT_EVERY - 1);
    expect(await checkpoints(id)).toEqual([undefined, undefined]);
    await t.playTo(CHECKPOINT_EVERY);
    expect(await t.trusted()).toEqual([null, { at: CHECKPOINT_EVERY, why: null }]);
    await t.playTo(2 * CHECKPOINT_EVERY);
    expect(await t.trusted()).toEqual([{ at: 2 * CHECKPOINT_EVERY, why: null }, { at: CHECKPOINT_EVERY, why: null }]);
    expect(checkpointSlot(2 * CHECKPOINT_EVERY)).toBe(0);

    // No player reads them: the security rules close private/ to the seats (a seat still reads the match itself).
    for (const who of Object.values(t.bySide)) {
      const get = (path: string) => fetch(`http://${FS}/v1/projects/${PROJECT}/databases/(default)/documents/${COL.matches}/${id}${path}`, { headers: { authorization: `Bearer ${who.token}` } });
      expect((await get('')).status).toBe(200);
      for (const slot of [0, 1]) expect((await get(`/${COL.private}/checkpoint${slot}`)).status).toBe(403);
    }

    // Undo the action a checkpoint was taken with: the replay falls back to the checkpoint before it, and a different
    // action in its place stores a checkpoint of the new recording. Full ASL refuses to take back an action that rolled
    // dice or showed something hidden; the next checkpointed action is then tried.
    let undone = 0;
    for (let k = 2 * CHECKPOINT_EVERY; !undone && k <= 8 * CHECKPOINT_EVERY; k += CHECKPOINT_EVERY) {
      await t.playTo(k);
      // A window played at once with the action before it can carry the count past k.
      if (t.count !== k) continue;
      const actions = await recorded(id);
      const last = actions[k - 1]!;
      const asker = t.bySide[last.side!]!;
      const asked = await call('requestUndo', asker, { matchId: id, seq: k });
      if (asked.error?.details?.code === 'revealed') continue;
      expect(asked.error).toBeUndefined();
      const other = Object.values(t.bySide).find((p) => p !== asker) ?? asker;
      expect(await ok('answerUndo', other, { matchId: id, id: asked.result!['id'], allow: true })).toEqual({ undone: true });
      expect((await matchRef(id).get()).data()!.actionCount).toBe(k - 1);
      await t.sync(id, true);
      // The checkpoint of the undone action stays until replaced, and is passed over ("ahead") meanwhile.
      const stale = (await t.trusted())[checkpointSlot(k)];
      expect(stale).toEqual({ at: k, why: 'ahead' });
      // The same seat plays something else (if it can) in its place.
      const d = t.decision()!;
      await t.step(id, d.kind === CZ_WINDOW ? undefined : t.draw(last));
      await t.sync(id);
      const now = await t.trusted();
      expect(now[checkpointSlot(k)]).toEqual({ at: k, why: null });
      expect(now[checkpointSlot(k - CHECKPOINT_EVERY)]).toEqual({ at: k - CHECKPOINT_EVERY, why: null });
      undone = k;
    }
    expect(undone).toBeGreaterThan(0);

    // A cold instance: the same next order on the match after the bundle is reloaded (new workers), on a copy holding
    // the checkpoints and on a copy without them (a whole replay). Every document each then holds is the same: views,
    // snapshots, the recording, the summary; and the copy that replayed stores the checkpoint the others hold.
    await t.playTo(undone + 2);
    while (t.decision()?.kind === CZ_WINDOW) {
      await t.step(id);
      await t.sync(id);
    }
    const withCheckpoints = await clone(id);
    const whole = await clone(id, (p) => p.startsWith('/private/checkpoint'));
    const due = t.count - (t.count % CHECKPOINT_EVERY);
    // A checkpoint whose state was changed: once with its MAC left as it was (refused), once re-signed with the seed
    // (trusted: only the server holds the seed). Its position is then visibly not the game's.
    const latest = (await checkpoints(id)).find((d) => d?.actionIndex === due)!;
    const state = JSON.parse(gunzipSync(latest.state).toString('utf8')) as GameState;
    const changed = { ...state, turn: state.turn + 7 };
    const tampered = await clone(id);
    await matchRef(tampered).collection(COL.private).doc(`checkpoint${checkpointSlot(due)}`).set({ ...latest, state: gzipSync(JSON.stringify(changed)) });
    const forged = await clone(id);
    await matchRef(forged).collection(COL.private).doc(`checkpoint${checkpointSlot(due)}`).set(encodeCheckpoint(t.seed, { actionIndex: due, runtimeId: latest.runtimeId, prefix: latest.prefix, state: changed }));

    utimesSync(new URL('../lib/index.js', import.meta.url), new Date(), new Date());
    await new Promise((r) => setTimeout(r, 8_000));
    const order = t.draw();
    const played: Record<string, Record<string, unknown> | null> = {};
    for (const m of [id, withCheckpoints, whole, tampered]) {
      played[m] = await t.step(m, order);
    }
    const reference = await comparable(id);
    expect(Object.keys(reference).some((p) => p.startsWith(`/${COL.views}/`))).toBe(true);
    for (const m of [withCheckpoints, whole, tampered]) {
      expect(JSON.stringify(plain(played[m]))).toBe(JSON.stringify(plain(played[id])));
      expect(await comparable(m)).toEqual(reference);
    }
    const replayed = (await checkpoints(whole)).find((d) => d?.actionIndex === due);
    expect(replayed).toEqual((await checkpoints(id)).find((d) => d?.actionIndex === due));
    // The re-signed one was used: the order played on from turn + 7 (or the engine refused it there).
    const onForged = await call('submitAction', t.bySide[t.decision()!.owner]!, { matchId: forged, seq: t.count + 1, action: order, runtimeId: t.runtimeId });
    if (onForged.error) expect(onForged.error.details?.code).toBe('illegal');
    else expect((await matchRef(forged).get()).data()!.summary.turn).toBe((await matchRef(id).get()).data()!.summary.turn + 7);

    // The tampered copy plays on.
    await t.sync(tampered);
    await t.playTo(t.count + 3, tampered);
    return t;
  }

  it('Full ASL (ASL Classic C, with "?" and Dummies)', async () => {
    await checkpointsAcrossPlay('asl-classic-c', 7);
  }, slow(900_000));

  it('the Starter Kit (LMA9: plain undo)', async () => {
    await checkpointsAcrossPlay('lma-9', 3);
  }, slow(600_000));
});
