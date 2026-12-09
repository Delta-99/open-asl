import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent } from '@asl/engine';
import { CZ5_DEF_ID, CZ_CA, CZ_CLAIM, TAG_LIFECYCLE, czAt, isOrchardRoad, isWoodsRoad, obCz, redactState } from '@asl/rules';
import { ASL_TESTBED_CONCEALMENT_SCENARIO, newSk1Game } from '../src';

/*
 * A12.2 and A12.11 at a real setup (the concealment test bed, board u): the Russians, setting up first, take some OB "?" as
 * 5/8" "?" counters: two 5/8" Dummy stacks (one claiming a vehicle on an orchard-road hex, which A12.2 makes Concealment
 * Terrain for a vehicle's OB "?", one claiming an Emplaced Gun), a 5/8" "?" over a squad, and the Gun's own stack, which is
 * 5/8" by itself. The German sees 5/8" "?" with their Covered Arcs and nothing of the claims; the claims last into play.
 */
const pass = (legal: Action[]) =>
  legal.find((x) => x.type === 'defPass') ??
  legal.find((x) => x.type === 'cz.window') ??
  legal.find((x) => x.type === 'move.end') ??
  legal.find((x) => x.type.endsWith('Done') || x.type === 'wa.done') ??
  legal.find((x) => x.type === 'endPhase') ??
  legal[0]!;

const GUN_CREW = 'ru.0.8.ru.228c.1';
const GUN = `${GUN_CREW}.sw1`;
const SQUAD = 'ru.0.3.ru.458.1';

function russianSetup(): { engine: Engine; s: GameState; a: Action & Record<string, unknown> } {
  const g = newSk1Game(ASL_TESTBED_CONCEALMENT_SCENARIO, 'cz58', { los: 'grid' });
  const d = g.engine.currentDecision(g.state)!;
  expect([d.kind, d.owner]).toEqual(['setup', 'ru']);
  const base = g.engine.legalActions(g.state, 'ru').find((x) => x.type === 'setup.place') as Action & { placements: Record<string, string> };
  const a = {
    ...base,
    guns: { [GUN]: { ca: 0 } },
    // The Gun's stack (its crew and the 8-0 in uP2) and the 4-5-8 in uK5 under OB "?"; the 4-5-8's taken 5/8".
    concealed: Object.keys(base.placements).filter((id) => ['uP2', 'uK5'].includes(base.placements[id]!)).sort(),
    big: ['uK5'],
    bigCa: { uK5: 5 },
    dummies58: { uJ5: { n: 2, claim: 'vehicle', ca: 2 }, uN5: { n: 4, claim: 'gun', ca: 0 } },
    decisionId: d.id,
  };
  return { engine: g.engine, s: g.state, a };
}

const standIn = (engine: Engine, s: GameState, hex: string) => Object.values(redactState(engine, s, 'ge').pieces).find((p) => p.side === 'ru' && p.loc.kind === 'hex' && p.loc.hex === hex);

describe('A12.2, A12.11: 5/8" OB "?" at the setup of the concealment test bed', () => {
  it('the hexes: uJ5 and uN5 are orchard-road, uCC4 woods-road, all Concealment Terrain for a vehicle\'s OB "?" (A12.2)', () => {
    const { engine, s } = russianSetup();
    const env = engine.env(s);
    expect([isOrchardRoad(env, 'uJ5'), isOrchardRoad(env, 'uN5'), isWoodsRoad(env, 'uCC4')]).toEqual([true, true, true]);
    for (const hex of ['uJ5', 'uN5', 'uCC4']) expect(env.query('hex.concealmentTerrain', { hex }, false), hex).toBe(true);
  });

  it('placed: 5/8" "?" pieces with their claims for the owner; one 5/8" stand-in each with its CA for the German, no claim anywhere', () => {
    const { engine, s, a } = russianSetup();
    expect(engine.validate(s, a)).toBeNull();
    const t = engine.submit(s, a);
    const env = engine.env(t.state);
    expect(czAt(env, 'uJ5', 'ru').map((p) => [p.defId, p.tags[CZ_CLAIM], p.tags[CZ_CA]])).toEqual([[CZ5_DEF_ID, 'vehicle', 2], [CZ5_DEF_ID, 'vehicle', 2]]);
    expect(czAt(env, 'uN5', 'ru')).toHaveLength(4);
    expect(czAt(env, 'uK5', 'ru').map((p) => p.defId)).toEqual([CZ5_DEF_ID]);
    // The Gun's stack: one "?", 5/8" by itself, no claim.
    expect(czAt(env, 'uP2', 'ru').map((p) => [p.defId, p.tags[CZ_CLAIM]])).toEqual([[CZ5_DEF_ID, undefined]]);
    // 2 stacks + 2 + 4 Dummy "?" of the 8 the OB gives.
    expect(obCz(env, 'ru').used).toBe(8);
    expect(standIn(engine, t.state, 'uJ5')!.tags).toEqual({ concealed: true, counters: 2, big: true, [CZ_CA]: 2 });
    // The 5/8" "?" over the 4-5-8 shows the CA it was placed with, as a vehicle's or a Gun's would (A12.2).
    expect(standIn(engine, t.state, 'uK5')!.tags).toEqual({ concealed: true, counters: 2, big: true, [CZ_CA]: 5 });
    const ge = JSON.stringify(redactState(engine, t.state, 'ge'));
    expect(ge).not.toMatch(/czClaim/);
    const stream = JSON.stringify(engine.redactTransition('ge', (x) => redactState(engine, x, 'ge'), s, t.events as LoggedEvent[]));
    expect(stream).not.toMatch(/czClaim/);
  });

  it('twins at setup: the real Gun stack (crew, Gun, 8-0) and a 5/8" Dummy stack of four claiming a Gun with the same CA read alike', () => {
    const { engine, s, a } = russianSetup();
    const t = engine.submit(s, a);
    const real = standIn(engine, t.state, 'uP2')!;
    const dummy = standIn(engine, t.state, 'uN5')!;
    expect(real.tags).toEqual({ concealed: true, counters: 4, big: true, [CZ_CA]: 0 });
    expect(dummy.tags).toEqual(real.tags);
    expect(dummy.defId).toBe(real.defId);
  });

  it('the claims last into play: after the German setup and his first Player Turn the "?" still carry them (lasting tags)', () => {
    const { engine, s: s0, a } = russianSetup();
    let s = engine.submit(s0, a).state;
    for (let i = 0; i < 3000 && !(s.turn === 1 && s.attacker === 'ru' && s.phase === 'RPh'); i++) {
      const d = engine.currentDecision(s);
      if (!d) break;
      s = engine.submit(s, { ...pass(engine.legalActions(s, d.owner)), decisionId: d.id } as Action).state;
    }
    expect([s.attacker, s.phase]).toEqual(['ru', 'RPh']);
    const env = engine.env(s);
    expect(czAt(env, 'uJ5', 'ru').map((p) => p.tags[CZ_CLAIM])).toEqual(['vehicle', 'vehicle']);
    expect(TAG_LIFECYCLE[CZ_CLAIM]).toBe('lasting');
    expect(standIn(engine, s, 'uJ5')!.tags[CZ_CA]).toBe(2);
  });
});
