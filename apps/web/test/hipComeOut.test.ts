import { describe, expect, it } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { ASL_TESTBED_SCENARIO, FixtureBuilder, TESTBED_FORTIFIED, newGame } from '@asl/content';
import { CZ5_DEF, CZ5_DEF_ID, CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, hiddenUnitsModule, piecesModule, redactState, sk1CoreModules, sk2CoreModules, sk3CoreModules, statics, turnModule } from '@asl/rules';
import { RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { comeOutEntries } from '../src/game/hipEntries';

/*
 * The wheel's "Come out beneath a '?'" entry (ASLRB A12.31 errata, Q&A [K33] to A12.14 & A12.3) on the full ASL test bed, a
 * Russian squad set up hidden by its SSR: offered in a decision its owner holds, greyed with the engine's reason otherwise,
 * and never shown to the other seat.
 */
function load() {
  const g = newGame(ASL_TESTBED_SCENARIO, 'hip-come-out');
  const f = new FixtureBuilder(g.engine, g.state);
  f.fortify(TESTBED_FORTIFIED);
  const squad = f.unit('ru', 'ru.458', 1);
  const map = statics(g.engine.env(f.state)).map;
  const area = ASL_TESTBED_SCENARIO.forces.find((x) => x.side === 'ru')!.setup as { hexes: string[] };
  const hex = area.hexes.find((h) => map.hex(h)?.terrain === 'woods')!;
  f.setup('ru', { [squad]: hex }, {}, { hidden: [squad] });
  f.setup('ge', {});
  return { g, f, squad, hex };
}
function entries(g: ReturnType<typeof newGame>, s: GameState, viewer: string, hex: string) {
  const view = redactState(g.engine, s, viewer);
  const env = g.engine.env(view);
  const d = g.engine.currentDecision(s)!;
  const check = (a: Record<string, unknown>) => g.engine.validate(s, { ...a, side: viewer, decisionId: d.id } as Action);
  const here = Object.values(view.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === hex);
  return comeOutEntries(env, viewer, here, check);
}

describe('Wheel: "Come out beneath a \'?\'"', () => {
  it('offered on the hidden squad in its own Player Turn; taking it puts a "?" there; the German is never offered it, nor sees the squad', () => {
    const { g, f, squad, hex } = load();
    f.until('PFPh', { turn: 1, attacker: 'ru' });
    const mine = entries(g, f.state, 'ru', hex);
    expect(mine).toEqual([expect.objectContaining({ label: 'Come out beneath a "?"', disabled: false, action: { type: 'hip.comeOut', units: [squad] } })]);
    expect(entries(g, f.state, 'ge', hex)).toEqual([]);
    const d = g.engine.currentDecision(f.state)!;
    const s = g.engine.submit(f.state, { ...mine[0]!.action, side: 'ru', decisionId: d.id } as Action).state;
    expect(s.pieces[squad]!.tags['hip']).toBeUndefined();
    expect(s.pieces[squad]!.tags['concealed']).toBe(true);
    const seen = redactState(g.engine, s, 'ge');
    expect(seen.pieces[squad]).toBeUndefined();
    expect(Object.values(seen.pieces).some((p) => p.side === 'ru' && p.loc.kind === 'hex' && p.loc.hex === hex)).toBe(true);
    expect(entries(g, s, 'ru', hex)).toEqual([]);
  });

  it('greyed with the engine\'s reason when the Russian holds no decision (the German\'s PFPh)', () => {
    const { g, f, hex } = load();
    f.until('PFPh', { turn: 1, attacker: 'ge' });
    const [e] = entries(g, f.state, 'ru', hex);
    expect(e).toMatchObject({ disabled: true });
    expect(e!.hint).not.toMatch(/Free, and no activity/);
  });
});

describe('Wheel: "Come out beneath a \'?\'" for a hidden vehicle (A12.32, A12.2)', () => {
  it('offered on a hidden PzKpfw IVF2 in its own Player Turn; taken, the Russian sees a 5/8" "?" there and not the tank', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: { ...RU_VS_GE, firstSide: 'ge', forces: [{ id: 'ge', side: 'ge', units: [], setup: { kind: 'area', description: 'test', hexes: ['zK5'] } }], ssr: [{ module: 'hidden-units', params: { side: 'ge', quota: 1 }, text: 'HIP' }] } as never,
      modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, hiddenUnitsModule],
      startPhase: 'PFPh',
      counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
      terrain: { zK5: { terrain: 'woods' } },
      pieces: [{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'zK5', tags: { vca: 0, ca: 0, hip: true } }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK9' }],
    });
    const env = engine.env(state);
    const d = engine.currentDecision(state)!;
    const here = Object.values(state.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === 'zK5');
    const [e] = comeOutEntries(env, 'ge', here, (a) => engine.validate(state, { ...a, side: 'ge', decisionId: d.id } as Action));
    expect(e).toMatchObject({ disabled: false, action: { type: 'hip.comeOut', units: ['pz'] } });
    const s = engine.submit(state, { ...e!.action, side: 'ge', decisionId: d.id } as Action).state;
    expect(s.pieces['pz']!.tags['concealed']).toBe(true);
    const seen = Object.values(redactState(engine, s, 'ru').pieces).filter((p) => p.side === 'ge' && p.loc.kind === 'hex' && p.loc.hex === 'zK5');
    expect(seen.map((p) => [p.defId, p.tags['big']])).toEqual([['?', true]]);
  });
});
