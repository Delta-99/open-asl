import { describe, expect, it, vi } from 'vitest';
import type { Firestore } from 'firebase-admin/firestore';
import { manageRuntime } from '../../scripts/runtime/manage';
import { prepareMatchScenario } from '../src/lib/scenarios';
import manifest from '../../runtime-archive/manifest.json';

// Exercise the first release even when the repository has advanced to later runtimes.
vi.mock('../../runtime-archive/manifest.json', async (importOriginal) => {
  const real = await importOriginal<{ default: typeof manifest }>();
  return { default: { ...real.default, currentId: real.default.baselineId } };
});
// ... with none of a deployment's private runtimes yet.
vi.mock('../../packages/content/src/commercial/runtimes', () => ({ PRIVATE_RUNTIMES: null }));

function database() {
  const match: Record<string, unknown> = { status: 'active', scenarioId: 'lma-9', balance: [], seed: 'bootstrap-test', mode: 'computer' };
  const actions = [{ seq: 1, json: JSON.stringify({ type: 'invalid', side: 'am', decisionId: 'd0' }) }];
  let beforeTransaction = () => {};
  let release: Record<string, unknown> | undefined;
  const query = { get: async () => ({ docs: actions.map((a) => ({ data: () => a })) }) };
  const ref = { id: 'old-game', collection: () => ({ orderBy: () => query }), get: async () => ({ data: () => ({ ...match }) }) };
  const releaseRef = { get: async () => ({ data: () => release }) };
  const update = vi.fn((_ref, data) => Object.assign(match, data));
  const db = {
    collection: (name: string) => name === 'releases' ? { doc: () => releaseRef } : { where: () => ({ get: async () => ({ size: 1, docs: [{ ref, data: () => ({ ...match }) }] }) }) },
    runTransaction: async (fn: (tx: unknown) => unknown) => { beforeTransaction(); return fn({ get: (r: { get(): unknown }) => r.get(), update, set: (_ref: unknown, data: Record<string, unknown>) => { release = data; } }); },
  } as unknown as Firestore;
  return { db, match, actions, update, onTransaction: (fn: () => void) => { beforeTransaction = fn; }, release: () => release };
}

describe('bootstrap exceptions for already-broken legacy games', () => {
  it('blocks by default without modifying the game or release', async () => {
    const d = database();
    await expect(manageRuntime(d.db, 'bootstrap', true)).rejects.toThrow('old-game: reconstruction failed at action 1');
    expect(d.update).not.toHaveBeenCalled();
    expect(d.release()).toBeUndefined();
  });
  it('explicit opt-in preserves the game and only accepts the identical recording afterward', async () => {
    const d = database();
    await manageRuntime(d.db, 'bootstrap', true, true);
    expect(d.update).not.toHaveBeenCalled();
    expect(d.match['recording']).toBeUndefined();
    expect(Object.keys(d.release()?.['legacyExceptions'] as object)).toHaveLength(1);
    expect(JSON.stringify(d.release())).not.toContain('old-game');
    await expect(manageRuntime(d.db, 'check', false)).resolves.toBeUndefined();
    d.actions[0]!.json = JSON.stringify({ type: 'different-invalid', side: 'am', decisionId: 'd0' });
    await expect(manageRuntime(d.db, 'check', false)).rejects.toThrow('reconstruction failed');
  });
  it('never exempts a versioned recording, even with opt-in', async () => {
    const d = database();
    const { scenario } = prepareMatchScenario(d.match as Parameters<typeof prepareMatchScenario>[0]);
    d.match['recording'] = { format: 1, initialRuntimeId: manifest.baselineId, scenarioJson: JSON.stringify(scenario) };
    await expect(manageRuntime(d.db, 'bootstrap', true, true)).rejects.toThrow('reconstruction failed');
    expect(d.release()).toBeUndefined();
  });
  it('never uses a legacy exception after a game becomes a campaign game', async () => {
    const d = database();
    await manageRuntime(d.db, 'bootstrap', true, true);
    d.match['campaign'] = { seasonId: 'winter-2026', step: 0 };
    await expect(manageRuntime(d.db, 'check', false)).rejects.toThrow();
  });
  it('retries a live table from fresh data without overwriting the concurrent update', async () => {
    const d = database();
    d.actions.length = 0;
    let moved = false;
    d.onTransaction(() => { if (!moved) { d.match['updatedAt'] = 'advanced'; moved = true; } });
    await manageRuntime(d.db, 'bootstrap', true, true);
    expect(d.update).toHaveBeenCalledTimes(1);
    expect(d.match['updatedAt']).toBe('advanced');
    expect(d.match['recording']).toMatchObject({ initialRuntimeId: manifest.baselineId });
  });
  it('reconciles a versioned table whose outgoing client left a stale action count', async () => {
    const d = database();
    d.actions.length = 0;
    await manageRuntime(d.db, 'bootstrap', true, true);
    d.match['actionCount'] = 9;
    await manageRuntime(d.db, 'bootstrap', true, true);
    expect(d.match['actionCount']).toBe(0);
    expect(d.match['recording']).toMatchObject({ initialRuntimeId: manifest.baselineId });
  });
  it('versions a reconstructable game rather than excluding it', async () => {
    const d = database();
    d.actions.length = 0;
    await manageRuntime(d.db, 'bootstrap', true, true);
    expect(d.match['recording']).toMatchObject({ initialRuntimeId: manifest.baselineId });
    expect(d.release()?.['legacyExceptions']).toEqual({});
  });
});
