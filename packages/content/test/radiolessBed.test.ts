import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { RADIOLESS_NTC, platoonOf, playerTurnLeftovers, radiolessAfv, type PlatoonSetupAction } from '@asl/rules';
import { newGame, scenarioById, staticsFor } from '../src';
import { withoutSnipers } from './snipers';

/*
 * TB21R, the radioless-armor test bed (ASLRB D14.1, D14.2, D14.212, D14.23): 20 September 1942, five T-34 M41 radioless by
 * Russian Vehicle Note C ("no radio in scenarios set prior to 1943"), three onboard and two entering on Turn 2; no Early
 * War Doctrine (A25.212); a German 50L AT Gun and its crew.
 */

const SC = () => withoutSnipers(scenarioById('asl-testbed-radioless')!);
const submit = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
function setUp(engine: Engine, state: GameState, edit?: (a: PlatoonSetupAction, side: string) => PlatoonSetupAction): GameState {
  let s = state;
  for (let i = 0; i < 20; i++) {
    const d = engine.currentDecision(s);
    if (!d || (d.kind !== 'setup' && d.kind !== 'offboardSetup')) break;
    const a = engine.legalActions(s, d.owner).find((x) => x.type === 'setup.place' || x.type === 'setup.offboard') as unknown as PlatoonSetupAction | undefined;
    if (!a) {
      const any = engine.legalActions(s, d.owner)[0]!;
      s = engine.submit(s, { ...any, side: d.owner, decisionId: d.id } as Action).state;
      continue;
    }
    s = submit(engine, s, edit ? edit(a, d.owner) : a).state;
  }
  return s;
}
function until(engine: Engine, s0: GameState, pred: (s: GameState) => boolean): GameState {
  let s = s0;
  for (let i = 0; i < 400 && !pred(s); i++) {
    const d = engine.currentDecision(s);
    if (!d) break;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0];
    if (!pick) break;
    s = engine.submit(s, { ...pick, side: d.owner, decisionId: d.id } as Action).state;
  }
  return s;
}

describe('TB21R radioless armor test bed (D14)', () => {
  it('has three T-34 M41 onboard and two entering on Turn 2, no Early War Doctrine, and a German 50L AT Gun', () => {
    const sc = SC();
    expect(sc.date).toBe('20 September 1942');
    expect(sc.ssr?.some((r) => r.module === 'early-war-doctrine')).toBe(false);
    const ru = sc.forces.filter((f) => f.side === 'ru');
    expect(ru.find((f) => f.id === 'ru')!.units.filter((u) => u.def === 'ru.T34M41').map((u) => u.count)).toEqual([3]);
    const late = ru.find((f) => f.id === 'ru-tanks')!;
    expect(late.units).toEqual([{ def: 'ru.T34M41', count: 2 }]);
    expect(late.setup).toMatchObject({ kind: 'enter', turn: 2 });
    expect(sc.forces.find((f) => f.id === 'ge')!.units).toContainEqual({ def: 'ge.228c', count: 1, withSw: ['ge.AT50L'] });
    // T21 itself is unchanged.
    expect(scenarioById('asl-testbed-russians')!.ssr?.some((r) => r.module === 'early-war-doctrine')).toBe(true);
  });

  it('three onboard T-34s form a radioless platoon at setup; it is still formed next Player Turn and no lone NTC is rolled', () => {
    const sc = SC();
    const g = newGame(sc, 't21r-platoon');
    const map = staticsFor(sc).map;
    let formed: string[] = [];
    let s = setUp(g.engine, g.state, (a, side) => {
      if (side !== 'ru') return a;
      const tanks = Object.keys(a.placements).filter((id) => g.state.pieces[id]?.defId === 'ru.T34M41').sort();
      expect(tanks).toHaveLength(3);
      const line = ['uZ2'];
      line.push(map.neighbors(line[0]!).filter((h) => /^u[A-Z]+2$/.test(h))[0]!);
      line.push(map.neighbors(line[1]!).filter((h) => /^u[A-Z]+2$/.test(h) && !line.includes(h))[0]!);
      const taken = new Set(line);
      const spare = Object.values(a.placements).find((h) => !taken.has(String(h)))!;
      const placements = Object.fromEntries(Object.entries(a.placements).map(([id, h]) => [id, taken.has(String(h)) && !tanks.includes(id) ? spare : h]));
      tanks.forEach((id, i) => (placements[id] = line[i]!));
      formed = tanks;
      return { ...a, placements, platoons: [tanks] };
    });
    const env = g.engine.env(s);
    for (const id of formed) expect(radiolessAfv(env, id)).toBe(true);
    expect(platoonOf(env, formed[0]!)?.members).toEqual([...formed].sort());
    s = until(g.engine, s, (x) => x.turn === 2 && x.phase === 'RPh' && x.attacker === 'ru');
    expect(s.turn).toBe(2);
    for (const id of formed) expect(s.pieces[id]!.tags[RADIOLESS_NTC]).toBeUndefined();
    expect(playerTurnLeftovers(s)).toEqual([]);
  });

  it('the two Turn 2 T-34s are radioless too and enter in the Russian MPh of Turn 2', () => {
    const g = newGame(SC(), 't21r-entry');
    let s = setUp(g.engine, g.state);
    s = until(g.engine, s, (x) => x.turn === 2 && x.phase === 'MPh' && x.attacker === 'ru');
    const env = g.engine.env(s);
    const t34s = Object.values(s.pieces).filter((p) => p.defId === 'ru.T34M41');
    expect(t34s).toHaveLength(5);
    for (const t of t34s) expect(radiolessAfv(env, t.id)).toBe(true);
    expect(t34s.filter((t) => t.loc.kind === 'offboard')).toHaveLength(2);
  });
});
