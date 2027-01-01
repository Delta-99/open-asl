import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { RADIOLESS_NTC, platoonOf, platoonsOf, playerTurnLeftovers, radiolessAfv, type PlatoonSetupAction } from '@asl/rules';
import { newGame, scenarioById, staticsFor } from '../src';
import { withoutSnipers } from './snipers';

/*
 * Radioless AFV and platoons on the real counters and test beds (ASLRB D14.1, D14.2, D14.23, D14.24): T21 (20 September
 * 1942) with its lone T-34 M41, radioless by Russian Vehicle Note C, and TB29 (June 1944) whose T-34s have their radio and whose
 * three PzKpfw IVH form a radio-equipped platoon at setup.
 */

const submit = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
/** Each side's default setup, until the first Player Turn begins; `edit` may change one setup action first. */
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
/** Pass every decision of `side`'s opponent until `side` is asked, or the phase is `phase`. */
function until(engine: Engine, s0: GameState, pred: (s: GameState) => boolean): GameState {
  let s = s0;
  for (let i = 0; i < 300 && !pred(s); i++) {
    const d = engine.currentDecision(s);
    if (!d) break;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0];
    if (!pick) break;
    s = engine.submit(s, { ...pick, side: d.owner, decisionId: d.id } as Action).state;
  }
  return s;
}

describe('ASLRB D14.23 the lone radioless T-34 M41 of T21', () => {
  it('is radioless in September 1942 and rolls a NTC as it starts in its MPh; next Player Turn the NTC is off', () => {
    const g = newGame(withoutSnipers(scenarioById('asl-testbed-russians')!), 'radioless-t21');
    let s = setUp(g.engine, g.state);
    const t34 = Object.values(s.pieces).find((p) => p.defId === 'ru.T34M41')!;
    expect(radiolessAfv(g.engine.env(s), t34.id)).toBe(true);
    s = until(g.engine, s, (x) => x.phase === 'MPh' && x.attacker === 'ru');
    expect(g.engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.start' && a['vehicle'] === t34.id)).toBe(true);
    const r = submit(g.engine, s, { type: 'vmove.start', vehicle: t34.id });
    const ntc = r.events.filter((e) => e.type === 'asl.platoon.ntc');
    expect(ntc).toHaveLength(1);
    expect(ntc[0]!.payload).toMatchObject({ vehicle: t34.id, morale: expect.any(Number) });
    expect(['passed', 'failed']).toContain(r.state.pieces[t34.id]!.tags[RADIOLESS_NTC]);
    s = until(g.engine, r.state, (x) => x.turn === 2 && x.phase === 'RPh' && x.attacker === 'ru');
    expect(s.turn).toBe(2);
    expect(s.pieces[t34.id]!.tags[RADIOLESS_NTC]).toBeUndefined();
    expect(playerTurnLeftovers(s)).toEqual([]);
  });
});

describe('ASLRB D14.2, D14.24 a radio-equipped platoon formed at setup (T29)', () => {
  it('the T-34s are radio-equipped in June 1944; three PzKpfw IVH set up adjacent form a platoon that is there in Turn 2', () => {
    const sc = withoutSnipers(scenarioById('asl-testbed-motion')!);
    const g = newGame(sc, 'platoon-setup');
    const map = staticsFor(sc).map;
    let formed: string[] = [];
    const s0 = setUp(g.engine, g.state, (a, side) => {
      if (side !== 'ge') return a;
      const tanks = Object.keys(a.placements).filter((id) => g.state.pieces[id]?.defId === 'ge.pzivh').sort();
      // Three hexes in a line along hexrow numbers 2: each adjacent to the next.
      const start = 'vB2';
      const line = [start, ...map.neighbors(start).filter((h) => /^v[A-Z]+2$/.test(h)).slice(0, 1)];
      line.push(map.neighbors(line[1]!).filter((h) => /^v[A-Z]+2$/.test(h) && !line.includes(h))[0]!);
      const taken = new Set(line);
      const placements = Object.fromEntries(Object.entries(a.placements).map(([id, h]) => [id, taken.has(String(h)) && !tanks.includes(id) ? 'vH4' : h]));
      tanks.forEach((id, i) => (placements[id] = line[i]!));
      formed = tanks;
      const out = { ...a, placements, platoons: [tanks] };
      expect(g.engine.validate(g.state, { ...out, side, decisionId: g.engine.currentDecision(g.state)?.id ?? '' } as never) ?? null).not.toMatch(/platoon/i);
      return out;
    });
    const env = g.engine.env(s0);
    for (const t of Object.values(s0.pieces).filter((p) => p.defId.startsWith('ru.T34'))) expect(radiolessAfv(env, t.id)).toBe(false);
    expect(platoonOf(env, formed[0]!)?.members).toEqual([...formed].sort());
    const s = until(g.engine, s0, (x) => x.turn === 2 && x.phase === 'RPh');
    expect(platoonsOf(g.engine.env(s))).toHaveLength(1);
  });
});
