import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, vehicleMgDefs, type CounterDef, type VehicleDef } from '@asl/rules';
import { RU_VS_GE, act, makeEngine } from '../../../packages/rules/test/fixtures';
import { crewRepairLabel, heroRepairEntries } from '../src/game/heroRepairUi';

/*
 * The hero Rider's AAMG repair on the vehicle's RPh wheel (ASLRB D3.7: "Repair of an AAMG requires a CE crew or Hero
 * Rider"): a German AFV with a malfunctioned AAMG in uQ5, a heroic 9-1 and a 4-6-7 riding it, BU.
 */
const AFV: VehicleDef = {
  id: 'ge.afvaa', nationality: 'ge', name: 'AFV with an AAMG', kind: 'vehicle', tracked: true, mp: 12, groundPressure: 'normal', af: { hull: { front: 4, side: 2, rear: 2 }, turret: { front: 4, side: 2, rear: 2 } },
  turret: 'ST', targetSize: 'small', mg: { aamg: 2 }, cs: 5, ceDrm: 2, crewMorale: 8, cvp: 0,
};
const counters: Record<string, CounterDef> = Object.fromEntries([AFV, ...vehicleMgDefs(AFV)].map((d) => [d.id, d as CounterDef]));
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];

function bed(opts: { heroTags?: Record<string, unknown>; modules?: RuleModule[] } = {}) {
  const g = makeEngine({
    board: 'u', scenario: { ...RU_VS_GE, firstSide: 'ge' } as never, modules: opts.modules ?? ASL, counters, startPhase: 'RPh', dice: Array(400).fill(1),
    pieces: [
      { id: 'a', def: 'ge.afvaa', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
      { id: 'l', def: 'ge.L91', side: 'ge', aboard: 'a', tags: { heroic: true, ...(opts.heroTags ?? {}) } },
      { id: 's', def: 'ge.467', side: 'ge', aboard: 'a' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' },
    ],
  });
  const p = { ...g.state.pieces };
  for (const id of ['l', 's']) p[id] = { ...p[id]!, loc: { kind: 'aboard', by: 'a', as: 'rider' } };
  p['a.aamg'] = { ...p['a.aamg']!, tags: { ...p['a.aamg']!.tags, malf: true } };
  return { engine: g.engine, state: { ...g.state, pieces: p } as GameState };
}
const check = (engine: Engine, s: GameState) => (a: object) => engine.validate(s, { ...a, side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action);

describe('D3.7: the hero Rider\'s AAMG repair on the wheel', () => {
  it('is offered for the hero; the squad Rider\'s is greyed with the D3.7 reason; taking the hero\'s is the engine\'s repair by the hero', () => {
    const { engine, state } = bed();
    const all = heroRepairEntries(engine.env(state), state.pieces['a']!, true, check(engine, state));
    expect(all).toHaveLength(2);
    const squad = all.find((e) => e.action.by === 's')!;
    expect(squad).toMatchObject({ disabled: true, hint: expect.stringMatching(/Only its crew, or a hero Rider for its AAMG, repairs a vehicle's weapon \(ASLRB D3\.7\)/) });
    expect(squad.label).toMatch(/^Repair .+ \(Rider .+\)$/);
    const entries = all.filter((e) => e.action.by === 'l');
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ action: { type: 'vehicle.repair', vehicle: 'a', weapon: 'a.aamg', by: 'l' } });
    expect(entries[0]!.label).toMatch(/^Repair .+ \(hero Rider .+\)$/);
    // The nationality is said once, not before each counter's name.
    expect(entries[0]!.label.match(/German/g) ?? []).toHaveLength(0);
    const crew = crewRepairLabel(engine.env(state), state.pieces['a']!, state.pieces['a.aamg']!);
    expect(crew.match(/German/g)).toHaveLength(1);
    expect(crew).toMatch(/AAMG/);
    expect(entries[0]!.disabled).toBeUndefined();
    const r = act(engine, state, entries[0]!.action);
    expect(r.state.pieces['a.aamg']!.tags['malf']).toBeUndefined();
  });

  it('greyed with the reason when the hero is broken', () => {
    const { engine, state } = bed({ heroTags: { broken: true } });
    const e = heroRepairEntries(engine.env(state), state.pieces['a']!, true, check(engine, state)).find((x) => x.action.by === 'l');
    expect(e).toMatchObject({ disabled: true, hint: expect.stringMatching(/Good Order/) });
  });

  it('absent in the Starter Kit', () => {
    const { engine, state } = bed({ modules: SK });
    expect(heroRepairEntries(engine.env(state), state.pieces['a']!, false, check(engine, state))).toEqual([]);
  });
});
