import { expect, it } from 'vitest';
import { newGame, RecordingRegistry, scenarioById, playRandom, mulberry } from '@asl/content';
import { buildAar, buildVersionedAar, type AarMeta } from '../src';

it('produces the same report from original runtime transitions across a release boundary', () => {
  const scenario = scenarioById('lma-6')!;
  const seed = 'versioned-aar';
  const actions = playRandom(scenario, seed, { rand: mulberry(42), maxSteps: 15 }).actions;
  expect(actions.length).toBeGreaterThan(1);
  const registry = new RecordingRegistry();
  const create = (sc: typeof scenario, s: string) => newGame(sc, s, { los: 'grid' });
  registry.addRuntime({ id: 'A', create }).addRuntime({ id: 'B', create });
  registry.addMigration({ id: 'A-B', from: 'A', to: 'B', migrate: (state) => state });
  const meta: AarMeta = { matchId: 'test', mode: 'online', competition: 'friendly', players: {}, result: { winner: null, reason: 'concession' }, playedAt: '2026-12-04', createdAt: '2026-12-04', durationMin: 1 };
  const report = buildVersionedAar({ format: 1, initialRuntimeId: 'A', scenario, seed, actions, segments: [{ start: 0, runtimeId: 'A' }, { start: 1, runtimeId: 'B', migrationId: 'A-B' }] }, registry, meta);
  expect(report).toEqual(buildAar(scenario, seed, actions, meta, { los: 'grid' }));
});
