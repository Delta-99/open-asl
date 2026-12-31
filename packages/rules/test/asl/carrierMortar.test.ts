import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { aslCoreModules, moveState, piecesModule, playerTurnLeftovers, removablesOf, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * British Vehicle Note 67: "This Carrier starts each scenario Inherently carrying a dm 3-in. mortar of the latest model and
 * its ammo ... For Removing and restowing the MTR, see D6.82-.83. To indicate that the MTR has been Removed, place a 'SA
 * disabled' counter on the Carrier. The MTR must be dm to be restowed." D6.83: "A Carrier HS/crew may also abandon/re-occupy
 * a Carrier along with the Carrier's MG/ATR/mortar as per 6.631". British Ordnance Note 2: the 3-in. mortar's "range is
 * 6-36 initially, but changes to 3-63 in September 1942". A9.8: a dm 76-82mm mortar is portaged as a five-PP SW and
 * reassembled in its possessor's PFPh/DFPh.
 */
const CARRIER_3IN: VehicleDef = {
  id: 'br.carr3in', nationality: 'br', name: 'Carrier 3-in MTR', kind: 'vehicle', tracked: true, pp: 1, mp: 16, groundPressure: 'low',
  af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'verySmall', mg: { aamg: 2 }, maMg: { mg: 'aamg', rof: 1 },
  cs: 4, alwaysCe: true, infantryCrew: true, maDismantled: true, openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0, vehicleClass: 'APC',
  carriedSw: [{ kind: 'MTR76' }], removable: [{ weapon: 'AAMG', sw: 'LMG' }, { weapon: 'carried', sw: 'MTR76', dm: true }],
} as VehicleDef;
const MTR = (id: string, minRange: number, maxRange: number) =>
  ({ id, nationality: 'br', kind: 'gun', type: 'MTR', caliber: 76, barrel: '*', rof: 2, m: 11, targetSize: 'small', mount: 'NT', qsu: true, gunshield: false, ammo: { he: true, ap: false }, minRange, maxRange, repair: 1, removeOnRepair6: true }) as unknown as CounterDef;
const counters: Record<string, CounterDef> = Object.fromEntries(
  [
    CARRIER_3IN,
    ...vehicleMgDefs(CARRIER_3IN),
    MTR('br.MTR76', 3, 63),
    MTR('br.MTR76s', 6, 36),
    { id: 'br.228c', nationality: 'br', kind: 'crew', quality: 'E', fp: 2, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef,
    { id: 'br.LMG', nationality: 'br', kind: 'sw', type: 'LMG', fp: 2, range: 6, pp: 1, rof: 1, repair: 1, removeOnRepair6: true } as unknown as CounterDef,
  ].map((d) => [d.id, d]),
);
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const scen = (date: string, year: number, month: number) => ({ date, year, month, firstSide: 'br', sides: [{ side: 'br', name: 'British', nationality: 'br', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] });
const PIECES: PieceSpec[] = [
  { id: 'v', def: 'br.carr3in', side: 'br', hex: 'yM5', tags: { vca: 0, ca: 0, ce: true } },
  { id: 'x', def: 'ge.467', side: 'ge', hex: 'yA1' },
];
const game = (when = scen('June 1944', 1944, 6)) => makeEngine({ pieces: PIECES, scenario: when as never, modules: ASL, counters, startPhase: 'MPh', dice: Array(400).fill(3) });
const play = (engine: Engine, s: GameState, ...as: Record<string, unknown>[]) => as.reduce((t, a) => act(engine, t, a as never).state, s);
const legal = (engine: Engine, s: GameState, type: string) => engine.legalActions(s, engine.currentDecision(s)!.owner).filter((a) => a.type === type) as unknown as Record<string, unknown>[];
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const endMove = (engine: Engine, s0: GameState) => {
  let s = s0;
  for (let i = 0; i < 12; i++) {
    const d = engine.currentDecision(s)!;
    if (d.owner !== s.attacker) s = play(engine, s, { type: 'defPass' });
    else if (moveState(engine.env(s))) s = play(engine, s, { type: legal(engine, s, 'vmove.end').length ? 'vmove.end' : 'move.end' });
    else break;
  }
  return s;
};
const mortar = (s: GameState) => Object.values(s.pieces).find((p) => /^br\.MTR76s?$/.test(p.defId) && p.loc.kind !== 'eliminated');

describe('British Vehicle Note 67: the 3-in. mortar Carrier\'s dm mortar', () => {
  it('the abandoning crew Removes it dm (the [3-63] mortar in 1944); the Carrier no longer offers it; the crew reassembles it next PFPh and it is a Gun in the hex; next Player Turn nothing is left over', () => {
    const { engine, state } = game();
    expect(removablesOf(engine.env(state), state.pieces['v']!, 'crew').map((r) => [r.weapon, r.defId, r.dm])).toEqual([
      ['AAMG', 'br.LMG', false],
      ['carried', 'br.MTR76', true],
    ]);
    expect(check(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['carried'] })).toBeNull();
    let s = endMove(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['carried'] }));
    const m = mortar(s)!;
    expect(m.defId).toBe('br.MTR76');
    expect(m.tags['dismantled']).toBe(true);
    const crew = (m.loc as { by: string }).by;
    expect(s.pieces[crew]!.defId).toBe('br.228c');
    expect(s.pieces['v']!.tags['carriedRemoved']).toBe('MTR76');
    expect(removablesOf(engine.env(s), s.pieces['v']!, 'crew').map((r) => r.weapon)).toEqual(['AAMG']);
    s = playTo(engine, s, 'ge', 'RPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'br', 'PFPh');
    expect(s.turn).toBe(2);
    expect(check(engine, s, { type: 'dm.assemble', sw: m.id })).toBeNull();
    s = play(engine, s, { type: 'dm.assemble', sw: m.id });
    expect(s.pieces[m.id]!.tags['dismantled']).toBeUndefined();
  });

  it('before September 1942 it is the [6-36] mortar (British Ordnance Note 2)', () => {
    const { engine, state } = game(scen('May 1942', 1942, 5));
    expect(removablesOf(engine.env(state), state.pieces['v']!, 'crew').find((r) => r.weapon === 'carried')?.defId).toBe('br.MTR76s');
  });

  it('restowed by the crew re-entering with it dm ("The MTR must be dm to be restowed"): the Carrier carries it again', () => {
    const { engine, state } = game();
    let s = endMove(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['carried'] }));
    const m = mortar(s)!;
    const crew = (m.loc as { by: string }).by;
    s = playTo(engine, playTo(engine, s, 'ge', 'RPh'), 'br', 'MPh');
    expect(legal(engine, s, 'move.reenter').some((a) => a['crew'] === crew && a['vehicle'] === 'v')).toBe(true);
    s = endMove(engine, play(engine, s, { type: 'move.reenter', crew, vehicle: 'v' }));
    expect(mortar(s)).toBeUndefined();
    expect(s.pieces['v']!.tags['carriedRemoved']).toBeUndefined();
    expect(removablesOf(engine.env(s), s.pieces['v']!, 'crew').map((r) => r.weapon)).toEqual(['AAMG', 'carried']);
  });
});
