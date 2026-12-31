import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, OrdnanceShot, VehicleDef } from '../../src';
import { CARRIED_MALF, CARRIED_REMOVED, aslCoreModules, piecesModule, playerTurnLeftovers, scroungeableWeapons, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * ASLRB D10.51: "Only BMG/AAMG/SW carried by the vehicle as per Vehicle Listing Notes may be recovered by scrounging." The
 * inherent SW a Vehicle Note gives a vehicle is scrounged as the counter it would be Removed as: U.S. Multi-Applicable
 * Vehicle Note Z's BAZ ("the BAZ may only be removed (D6.631) ... or Scrounged (D10.5)"), German Vehicle Note 65's ATR (a PSK
 * from 9/43), and the 3-in. mortar Carrier's mortar (British Vehicle Note 67), "always scrounged in its dm form" (D10.52).
 * D10.5: only a "functioning SW", and once Scrounged "all its scroungeable weapons are Disabled".
 */
const M3A1: VehicleDef = {
  id: 'am.M3A1ht', nationality: 'am', name: 'M3A1 Halftrack', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 15, tow: 7, mp: 16, groundPressure: 'normal',
  af: { hull: { front: 1, side: 1, rear: 1 }, turret: { front: 1, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'small', mg: { aamg: 3 }, maMg: { mg: 'aamg', rof: 1 }, cs: 5, openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0,
  carriedSw: [{ kind: 'BAZ' }],
};
const SPW: VehicleDef = { ...M3A1, id: 'ge.spw25110', nationality: 'ge', name: 'SPW 251/10', mg: { aamg: 3 }, carriedSw: [{ kind: 'ATR' }, { kind: 'PSK', from: { year: 1943, month: 9 } }] };
const CARRIER_3IN: VehicleDef = {
  ...M3A1, id: 'br.carr3in', nationality: 'br', name: 'Carrier 3-in MTR', movementType: undefined, tracked: true, pp: 1, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, targetSize: 'verySmall', mg: { aamg: 2 }, maMg: { mg: 'aamg', rof: 1 }, alwaysCe: true, carriedSw: [{ kind: 'MTR76' }],
} as VehicleDef;
const counters: Record<string, CounterDef> = {
  ...Object.fromEntries([M3A1, SPW, CARRIER_3IN].map((d) => [d.id, d as CounterDef])),
  ...Object.fromEntries([M3A1, SPW, CARRIER_3IN].flatMap((d) => vehicleMgDefs(d)).map((d) => [d.id, d as CounterDef])),
  'am.BAZ44': { id: 'am.BAZ44', nationality: 'am', kind: 'sw', type: 'BAZ', fp: 8, range: 4, pp: 1, x: 11, latw: { th: [11, 9, 8, 7, 4], tk: 16 } } as CounterDef,
  'ge.ATR': { id: 'ge.ATR', nationality: 'ge', kind: 'sw', type: 'ATR', fp: 1, range: 12, pp: 1, repair: 1, removeOnRepair6: true } as CounterDef,
  'ge.PSK': { id: 'ge.PSK', nationality: 'ge', kind: 'sw', type: 'PSK', fp: 12, range: 4, pp: 1, x: 10, latw: { th: [11, 9, 8, 7, 4], tk: 26 } } as CounterDef,
  'br.MTR76': {
    id: 'br.MTR76', nationality: 'br', kind: 'gun', type: 'MTR', caliber: 76, barrel: '*', rof: 2, m: 11, targetSize: 'small', mount: 'NT', qsu: true, gunshield: false, ammo: { he: true, ap: false }, minRange: 3, maxRange: 63, repair: 1, removeOnRepair6: true,
  } as CounterDef,
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const scenario = (side: string, nat: string, year: number, month: number) =>
  ({ firstSide: side, date: `${month}/${year}`, year, month, sides: [{ side, name: side, nationality: nat, elr: 3 }, { side: side === 'ge' ? 'ru' : 'ge', name: 'Enemy', nationality: side === 'ge' ? 'ru' : 'ge', elr: 3 }] }) as never;
const game = (pieces: PieceSpec[], side: string, nat: string, dice: number[], date: [number, number] = [1944, 7]) =>
  makeEngine({ board: 'y', pieces, scenario: scenario(side, nat, date[0], date[1]), modules: ASL, counters, startPhase: 'RPh', dice: [3, 4, ...dice, ...Array(400).fill(4)] });
const ht = (id: string, def: string, side: string, tags: Record<string, unknown> = {}): PieceSpec => ({ id, def, side, hex: 'yM5', tags: { vca: 0, abandoned: true, ...tags } });
const held = (s: GameState, by: string) => Object.values(s.pieces).filter((p) => p.loc.kind === 'held' && p.loc.by === by);
type Step = Omit<Action, 'decisionId' | 'side'>;
const why = (engine: Engine, s: GameState, a: Step) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as Action);
function advanceTo(engine: Engine, s0: GameState, phase: string, attacker: string, turn: number): GameState {
  let s = s0;
  for (let i = 0; i < 800 && !(s.turn === turn && s.phase === phase && s.attacker === attacker && engine.currentDecision(s)?.kind === 'phase'); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!;
    s = act(engine, s, a).state;
  }
  return s;
}

describe('ASLRB D10.51: the SW a vehicle carries per its Vehicle Note is scrounged', () => {
  it('U.S. Note Z: dr 2 from an Abandoned M3A1 salvages its AAMG (a British LMG, D10.52) and its BAZ; both are gone from it', () => {
    const { engine, state } = game([ht('h', 'am.M3A1ht', 'am'), { id: 'sq', def: 'am.666', side: 'am', hex: 'yM5' }], 'am', 'am', [2]);
    expect(scroungeableWeapons(engine.env(state), state.pieces['h']!)).toEqual(['AAMG', 'carried']);
    const r = act(engine, state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'h' });
    expect(held(r.state, 'sq').map((p) => p.defId).sort()).toEqual(['am.BAZ44', 'br.LMG']);
    expect(held(r.state, 'sq').every((p) => p.tags['ti'] === true)).toBe(true);
    expect(r.state.pieces['h']!.tags[CARRIED_REMOVED]).toBe('BAZ');
    expect(scroungeableWeapons(engine.env(r.state), r.state.pieces['h']!)).toEqual([]);
  });

  it('dr 4 salvages nothing, and the BAZ is gone from the Scrounged vehicle all the same', () => {
    const { engine, state } = game([ht('h', 'am.M3A1ht', 'am'), { id: 'sq', def: 'am.666', side: 'am', hex: 'yM5' }], 'am', 'am', [4]);
    const r = act(engine, state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'h' });
    expect(held(r.state, 'sq')).toEqual([]);
    expect(r.state.pieces['h']!.tags[CARRIED_REMOVED]).toBe('BAZ');
  });

  it('only while aboard and functioning: a Removed BAZ or a malfunctioned one is not offered; with its AAMG Disabled too, nothing is left', () => {
    const removed = game([ht('h', 'am.M3A1ht', 'am', { [CARRIED_REMOVED]: 'BAZ' }), { id: 'sq', def: 'am.666', side: 'am', hex: 'yM5' }], 'am', 'am', []);
    expect(scroungeableWeapons(removed.engine.env(removed.state), removed.state.pieces['h']!)).toEqual(['AAMG']);
    const malf = game([ht('h', 'am.M3A1ht', 'am', { [CARRIED_MALF]: true }), { id: 'sq', def: 'am.666', side: 'am', hex: 'yM5' }], 'am', 'am', []);
    expect(scroungeableWeapons(malf.engine.env(malf.state), malf.state.pieces['h']!)).toEqual(['AAMG']);
    // A vehicle whose only scroungeable weapon left is the carried SW may still be scrounged for it.
    const onlyBaz = game([ht('h', 'am.M3A1ht', 'am', { wpnDisabled: 'AAMG' }), { id: 'sq', def: 'am.666', side: 'am', hex: 'yM5' }], 'am', 'am', [1]);
    expect(scroungeableWeapons(onlyBaz.engine.env(onlyBaz.state), onlyBaz.state.pieces['h']!)).toEqual(['carried']);
    const r = act(onlyBaz.engine, onlyBaz.state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'h' });
    expect(held(r.state, 'sq').map((p) => p.defId)).toEqual(['am.BAZ44']);
  });

  it('German Note 65: the SPW 251/10 gives its ATR before 9/43 and its PSK from then, to a captor as to its own side', () => {
    const early = game([ht('s', 'ge.spw25110', 'ge'), { id: 'ru', def: 'ru.447', side: 'ru', hex: 'yM5' }], 'ru', 'ru', [1], [1943, 7]);
    const a = act(early.engine, early.state, { type: 'rally.scrounge', unit: 'ru', vehicle: 's' });
    expect(held(a.state, 'ru').map((p) => p.defId)).toEqual(expect.arrayContaining([expect.stringMatching(/^ge\.(ATR|LMG)$/)]));
    const late = game([ht('s', 'ge.spw25110', 'ge', { wpnDisabled: 'AAMG' }), { id: 'ru', def: 'ru.447', side: 'ru', hex: 'yM5' }], 'ru', 'ru', [1], [1944, 7]);
    expect(held(act(late.engine, late.state, { type: 'rally.scrounge', unit: 'ru', vehicle: 's' }).state, 'ru').map((p) => p.defId)).toEqual(['ge.PSK']);
    const earlyOnly = game([ht('s', 'ge.spw25110', 'ge', { wpnDisabled: 'AAMG' }), { id: 'ru', def: 'ru.447', side: 'ru', hex: 'yM5' }], 'ru', 'ru', [1], [1943, 7]);
    expect(held(act(earlyOnly.engine, earlyOnly.state, { type: 'rally.scrounge', unit: 'ru', vehicle: 's' }).state, 'ru').map((p) => p.defId)).toEqual(['ge.ATR']);
  });

  it('British Note 67 with D10.52: the 3-in. mortar Carrier\'s mortar is scrounged dm', () => {
    const { engine, state } = game([ht('c', 'br.carr3in', 'br', { wpnDisabled: 'AAMG' }), { id: 'sq', def: 'br.457', side: 'br', hex: 'yM5' }], 'br', 'br', [1]);
    const r = act(engine, state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'c' });
    const mtr = held(r.state, 'sq');
    expect(mtr.map((p) => p.defId)).toEqual(['br.MTR76']);
    expect(mtr[0]!.tags['dismantled']).toBe(true);
  });

  it('into the next Player Turn: the scrounged BAZ loses its TI, nothing is left over, and the squad fires it', () => {
    const { engine, state } = game(
      [ht('h', 'am.M3A1ht', 'am', { wpnDisabled: 'AAMG' }), { id: 'sq', def: 'am.666', side: 'am', hex: 'yM5' }, { id: 'g', def: 'ge.spw25110', side: 'ge', hex: 'yM7', tags: { vca: 3 } }],
      'am', 'am', [1],
    );
    let s = act(engine, state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'h' }).state;
    const baz = held(s, 'sq')[0]!;
    s = advanceTo(engine, s, 'RPh', 'ge', 1);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(s.pieces[baz.id]!.tags['ti']).toBeUndefined();
    expect(s.pieces['h']!.tags[CARRIED_REMOVED]).toBe('BAZ');
    s = advanceTo(engine, s, 'PFPh', 'am', 2);
    // The German halftrack in M7 is two hexes off: the squad's BAZ shot at it is legal.
    const shot: OrdnanceShot = { weapon: baz.id, target: 'yM7', targetType: 'VTT' };
    expect(engine.env(s).query('ordnance.illegal', { shot, mode: 'prep', side: 'am' }, null)).toBeNull();
    expect(why(engine, s, { type: 'rally.scrounge', unit: 'sq', vehicle: 'h' } as Step)).not.toBeNull();
  });
});
