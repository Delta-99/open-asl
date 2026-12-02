import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState } from '@asl/engine';
import { ASL_TESTBED_PILLBOX_SCENARIO, ASL_TESTBED_SCENARIO, ASL_TESTBED_VEHICLES_SCENARIO, fixtureActions, newGame } from '../src';

/** A fresh game with a fixture's actions applied, as the dev UI does. */
function load(id: string, sc = ASL_TESTBED_SCENARIO) {
  const g = newGame(sc, 'fixture-test-2');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, id)) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}
const unit = (state: GameState, side: string, def: string, n = 1) =>
  Object.values(state.pieces)
    .filter((p) => p.side === side && p.defId === def)
    .sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!.id;
const held = (state: GameState, by: string) => Object.values(state.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === by)!.id;
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
const submit = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
type Attack = { attack: { target: string; spray?: string[] }; fp: number; column: number | null; dr: [number, number]; drm: number; fpExplain: { label?: string }[] };
const attacks = (events: GameEvent[]) => events.filter((e) => e.type === 'sk1.fire.attack').map((e) => e.payload as Attack);
const listed = (engine: Engine, s: GameState, side: string) => engine.legalActions(s, side).filter((a) => (a['decl'] as { spray?: string } | undefined)?.spray !== undefined).map((a) => a['decl'] as { units: string[]; sw: string[]; target: string; spray: string });

describe('Spraying Fire fixtures (ASLRB A9.5, A9.51, A9.52, A7.34, A8.24, B30.34)', () => {
  it('spray-prep: the 4-6-7 and LMG in S5 spray P5 (building) and P6 with one DR, the real IFT', () => {
    const { engine, state } = load('spray-prep');
    expect([state.phase, state.attacker]).toEqual(['PFPh', 'ge']);
    const g = unit(state, 'ge', 'ge.467', 3);
    const lmg = held(state, g);
    expect(listed(engine, state, 'ge').some((d) => d.target === 'uP5' && d.spray === 'uP6' && d.units.includes(g) && d.sw.includes(lmg))).toBe(true);
    engine.forceDice(3, 4);
    const r = submit(engine, state, { type: 'fire', decl: { units: [g], sw: [lmg], target: 'uP5', spray: 'uP6' } });
    const [a, b] = attacks(r.events);
    // (4 + 3) × ½ = 3½ at each, three hexes off; the wooden building's +2 at P5 only.
    expect([a!.attack.target, b!.attack.target]).toEqual(['uP5', 'uP6']);
    expect([a!.fp, b!.fp]).toEqual([3.5, 3.5]);
    expect(a!.drm).toBeGreaterThan(b!.drm);
    expect(a!.dr).toEqual(b!.dr);
  });

  it('spray-long: the 5-2-7 at two and three hexes, the far one also at Long Range (the A7.34 EX)', () => {
    const { engine, state } = load('spray-long');
    expect([state.phase, state.attacker]).toEqual(['PFPh', 'ru']);
    const r527 = unit(state, 'ru', 'ru.527');
    engine.forceDice(1, 2);
    const r = submit(engine, state, { type: 'fire', decl: { units: [r527], sw: [], target: 'uR3', spray: 'uS3' } });
    const [a, b] = attacks(r.events);
    expect([a!.fp, b!.fp]).toEqual([2.5, 1.25]);
    expect(b!.fpExplain.map((n) => n.label)).toContain('½ long range (Area Fire)');
  });

  it('spray-afph: the 5-4-8 sprays 3 FP at each Location (×½ ×½ +1 FRU, A7.36)', () => {
    const { engine, state } = load('spray-afph');
    expect(state.phase).toBe('AFPh');
    const g = unit(state, 'ge', 'ge.548');
    engine.forceDice(3, 4);
    const r = submit(engine, state, { type: 'fire', decl: { units: [g], sw: [], target: 'uP3', spray: 'uP4' } });
    expect(attacks(r.events).map((x) => x.fp)).toEqual([3, 3]);
  });

  it('spray-dff: the mover attacked, Residual FP in both Locations; two Locations without the mover refused', () => {
    const { engine, state } = load('spray-dff');
    expect([state.phase, state.attacker]).toEqual(['MPh', 'ru']);
    const m = unit(state, 'ru', 'ru.447', 3);
    let s = submit(engine, state, { type: 'move.start', units: [m] }).state;
    s = submit(engine, s, { type: 'move.step', to: 'uP6' }).state;
    expect(engine.currentDecision(s)!.owner).toBe('ge');
    const g = unit(s, 'ge', 'ge.467', 3);
    const g2 = unit(s, 'ge', 'ge.447', 1);
    const lmg = held(s, g);
    const l80 = unit(s, 'ge', 'ge.L80');
    const decl = { units: [g, g2], sw: [lmg], target: 'uP6', spray: 'uP5', directors: [l80] };
    expect(check(engine, s, { type: 'defFire', decl: { ...decl, target: 'uP5', spray: 'uP4' } })).not.toBeNull();
    engine.forceDice(4, 5);
    const r = submit(engine, s, { type: 'defFire', decl });
    const [a, b] = attacks(r.events);
    expect([a!.attack.target, b!.attack.target]).toEqual(['uP6', 'uP5']);
    // (4 + 4 + 3) × ½ = 5½ at P6; × ½ again = 2¾ at P5, which attacks no unit there.
    expect([a!.fp, b!.fp]).toEqual([5.5, 2.75]);
    expect(r.events.filter((e) => e.type === 'sk1.fire.result').map((e) => (e.payload as { unit: string }).unit)).toEqual([m]);
    expect(r.state.hexMarkers['uP6']?.['residualFp']).toBeGreaterThan(0);
    expect(r.state.hexMarkers['uP5']?.['residualFp']).toBeGreaterThan(0);
  });

  it('spray-mixed: the LMG sprays alone; the 4-4-7 may then fire at neither Location (Q&A to A7.55 & A9.52)', () => {
    const { engine, state } = load('spray-mixed');
    const r447 = unit(state, 'ru', 'ru.447', 2);
    const lmg = held(state, r447);
    expect(check(engine, state, { type: 'fire', decl: { units: [r447], sw: [lmg], target: 'uS5', spray: 'uS6' } })).toMatch(/no underlined Range/);
    engine.forceDice(3, 4);
    const s = submit(engine, state, { type: 'fire', decl: { units: [], sw: [lmg], target: 'uS5', spray: 'uS6' } }).state;
    expect(check(engine, s, { type: 'fire', decl: { units: [r447], sw: [], target: 'uS6' } })).toMatch(/already attacked uS6/);
  });

  it('spray-final: marked First Fire, R5 and R4 (both adjacent) yes, R5 and Q5 no (A9.52)', () => {
    const { engine, state } = load('spray-final');
    expect([state.phase, state.attacker]).toEqual(['DFPh', 'ru']);
    const g = unit(state, 'ge', 'ge.467', 3);
    expect(state.pieces[g]!.tags['fire']).toBe('first');
    expect(check(engine, state, { type: 'fire', decl: { units: [g], sw: [], target: 'uR5', spray: 'uQ5' } })).toMatch(/both hexes are adjacent.*A9\.52/);
    expect(check(engine, state, { type: 'fire', decl: { units: [g], sw: [], target: 'uR5', spray: 'uR4' } })).toBeNull();
  });

  it('spray-levels: the MMG sprays the ground and level 1 of N7 (A9.5)', () => {
    const { engine, state } = load('spray-levels');
    const mmg = held(state, unit(state, 'ge', 'ge.467', 2));
    expect(check(engine, state, { type: 'fire', decl: { units: [], sw: [mmg], target: 'uN7', spray: 'uN7:1' } })).toBeNull();
    engine.forceDice(3, 4);
    const r = submit(engine, state, { type: 'fire', decl: { units: [], sw: [mmg], target: 'uN7', spray: 'uN7:1' } });
    expect(attacks(r.events).map((x) => x.attack.target)).toEqual(['uN7', 'uN7:1']);
  });

  it('spray-pillbox: the pillbox and the rest of its hex (B30.34 EXC), each with its own TEM', () => {
    const { engine, state } = load('spray-pillbox', ASL_TESTBED_PILLBOX_SCENARIO);
    const mmg = held(state, unit(state, 'ge', 'ge.467', 2));
    expect(check(engine, state, { type: 'fire', decl: { units: [], sw: [mmg], target: 'uP6:pb', spray: 'uP6' } })).toBeNull();
    engine.forceDice(3, 4);
    const r = submit(engine, state, { type: 'fire', decl: { units: [], sw: [mmg], target: 'uP6:pb', spray: 'uP6' } });
    const [a, b] = attacks(r.events);
    expect([a!.attack.target, b!.attack.target]).toEqual(['uP6:pb', 'uP6']);
    expect(a!.drm).toBeGreaterThan(b!.drm);
  });

  it('spray-ife: the PSW 234/1\'s IFE sprays the CE T-34 and the 4-4-7: the crew attacked, the AFV not (A9.51, C2.29)', () => {
    const { engine, state } = load('spray-ife', ASL_TESTBED_VEHICLES_SCENARIO);
    expect([state.phase, state.turn, state.attacker]).toEqual(['PFPh', 2, 'ge']);
    const psw = unit(state, 'ge', 'ge.psw2341');
    const t34 = unit(state, 'ru', 'ru.T34M41');
    expect(state.pieces[t34]!.tags['ce']).toBe(true);
    const spray = { units: [], sw: [psw], target: 'uO6', spray: 'uO7' };
    expect(check(engine, state, { type: 'fire', decl: spray })).toBeNull();
    engine.forceDice(1, 2);
    const r = submit(engine, state, { type: 'fire', decl: spray });
    expect(attacks(r.events)).toHaveLength(2);
    expect(r.events.some((e) => e.type === 'sk3.vehicle.check' && (e.payload as { vehicle: string }).vehicle === t34) || r.events.some((e) => e.type === 'sk1.fire.result' && (e.payload as { unit: string; result: { kind: string } }).unit === t34 && (e.payload as { result: { kind: string } }).result.kind !== 'none')).toBe(true);
    expect(r.state.pieces[t34]!.tags['wreck']).toBeUndefined();
  });
});
