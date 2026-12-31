import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule, Scalar } from '@asl/engine';
import type { CounterDef, FireDeclaration, VehicleDef } from '../../src';
import { CARRIER_AA_EVENT, CARRIER_AA_PENDING_EXT, aslCoreModules, isCarrierA, piecesModule, turnModule, vehicleMgDefs, vehicleMgOf } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * The Carrier A's 2 FP BMG MA repositioned as a normal MA AAMG (British Vehicle Note 64): an AA counter placed at the end of a
 * friendly fire phase (not the MPh) in which the BMG did not fire, the crew not stunned, shocked, broken or in Melee; "-/-/2"
 * with a zero Multiple ROF while it stays; repositioned back the same way. A British Carrier A in uQ5 facing uQ4 (VCA 0), a
 * German squad behind it in uQ7.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const BR_GE = { firstSide: 'br', sides: [{ side: 'br', name: 'British', nationality: 'br', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [] };
const CARRIER_A = { id: 'br.carra', nationality: 'br', name: 'Carrier A', kind: 'vehicle', tracked: true, pp: 4, tow: 10, mp: 16, groundPressure: 'low', af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'verySmall', mg: { bmg: 2 }, maMg: { mg: 'bmg', rof: 1 }, cs: 3, note: 64, alwaysCe: true, vehicleClass: 'APC', openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0, bmgAsAamg: true } as unknown as VehicleDef;
// Its Vehicle Note gives the Carrier C no such repositioning (its Chapter H entry has no `bmgAsAamg`).
const { bmgAsAamg: _none, ...CARRIER_C_BASE } = CARRIER_A;
const CARRIER_C = { ...CARRIER_C_BASE, id: 'br.carrc', name: 'Carrier C', mg: { bmg: 4, aamg: 2 } } as VehicleDef;
const counters: Record<string, CounterDef> = Object.fromEntries([CARRIER_A, CARRIER_C, ...vehicleMgDefs(CARRIER_A), ...vehicleMgDefs(CARRIER_C)].map((d) => [d.id, d as CounterDef]));

function setup(tags: Record<string, Scalar> = {}, phase = 'PFPh', extra: PieceSpec[] = []) {
  return makeEngine({
    board: 'u',
    scenario: BR_GE as never,
    modules: ASL,
    counters,
    startPhase: phase,
    seed: 'aa',
    dice: Array(400).fill(4),
    pieces: [{ id: 'c', def: 'br.carra', side: 'br', hex: 'uQ5', tags: { vca: 0, ce: true, ...tags } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ7' }, ...extra],
  });
}
const MG = 'c.bmg';
const aaActions = (engine: Engine, s: GameState, side = 'br') => engine.legalActions(s, side).filter((a) => a.type === 'carrier.aa');
const illegal = (engine: Engine, s: GameState, decl: Partial<FireDeclaration>, mode: 'prep' | 'final' = 'prep', side = 'br') =>
  engine.env(s).query('fire.illegal', { decl: { units: [], sw: [], target: 'uQ7', ...decl } as FireDeclaration, mode, side }, null);
const mgId = (s: GameState) => Object.values(s.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === 'c')!.id;
const endPhase = (engine: Engine, s: GameState) => act(engine, s, { type: 'endPhase' });

describe('British Vehicle Note 64: the Carrier A\'s BMG MA repositioned as an AAMG', () => {
  it('declared in the PFPh, the AA counter goes on as the phase ends; the MG then fires all round as an AAMG with no ROF', () => {
    const { engine, state } = setup();
    const mg = mgId(state);
    expect(mg).toContain(MG.split('.')[1]!);
    // The German squad is behind it: the BMG does not bear.
    expect(illegal(engine, state, { sw: [mg] })).toMatch(/Vehicle Covered Arc/);
    expect(aaActions(engine, state)).toEqual([expect.objectContaining({ type: 'carrier.aa', vehicle: 'c' })]);
    let s = act(engine, state, { type: 'carrier.aa', vehicle: 'c' }).state;
    expect(s.ext[CARRIER_AA_PENDING_EXT]).toEqual(['c']);
    expect(s.pieces['c']!.tags['aamgRemounted']).toBeUndefined();
    const r = endPhase(engine, s);
    s = r.state;
    expect(r.events.filter((e) => e.type === CARRIER_AA_EVENT).map((e) => e.payload)).toEqual([{ vehicle: 'c', aa: true }]);
    expect(s.pieces['c']!.tags['aamgRemounted']).toBe(true);
    expect(s.ext[CARRIER_AA_PENDING_EXT]).toBeUndefined();
    const env = engine.env(s);
    expect(vehicleMgOf(env, mg)).toEqual({ vehicle: 'c', kind: 'aamg' });
    expect(env.query('sw.rof', { sw: mg, user: 'c' }, 0)).toBe(0);
    expect(engine.env(state).query('sw.rof', { sw: mg, user: 'c' }, 0)).toBe(1);
  });

  it('not when its BMG fired this phase, nor in the MPh, nor with a stunned crew; not on a Carrier C', () => {
    const { engine, state } = setup({}, 'PFPh', [{ id: 'g2', def: 'ge.467', side: 'ge', hex: 'uQ3' }]);
    const mg = mgId(state);
    const fired = act(engine, state, { type: 'fire', decl: { units: [], sw: [mg], target: 'uQ3' } } as never).state;
    expect(aaActions(engine, fired)).toEqual([]);
    expect(engine.validate(fired, { type: 'carrier.aa', vehicle: 'c', side: 'br', decisionId: engine.currentDecision(fired)!.id } as never)).toMatch(/fired this phase/);
    // Declared, then the BMG fires: nothing changes at the phase end.
    const declared = act(engine, state, { type: 'carrier.aa', vehicle: 'c' }).state;
    const then = act(engine, declared, { type: 'fire', decl: { units: [], sw: [mg], target: 'uQ3' } } as never).state;
    expect(endPhase(engine, then).state.pieces['c']!.tags['aamgRemounted']).toBeUndefined();
    const mph = setup({}, 'MPh');
    expect(aaActions(mph.engine, mph.state)).toEqual([]);
    const stunned = setup({ stun: 'fresh' });
    expect(aaActions(stunned.engine, stunned.state)).toEqual([]);
    const c = makeEngine({ board: 'u', scenario: BR_GE as never, modules: ASL, counters, startPhase: 'PFPh', pieces: [{ id: 'k', def: 'br.carrc', side: 'br', hex: 'uQ5', tags: { vca: 0, ce: true } }] });
    expect(isCarrierA(c.engine.env(c.state), c.state.pieces['k'])).toBe(false);
    expect(aaActions(c.engine, c.state)).toEqual([]);
  });

  it('the AA counter stays into the next Player Turn; the DEFENDER repositions it back at the end of his DFPh', () => {
    const { engine, state } = setup();
    let s = endPhase(engine, act(engine, state, { type: 'carrier.aa', vehicle: 'c' }).state).state;
    s = playTo(engine, s, 'ge', 'DFPh');
    expect(s.pieces['c']!.tags['aamgRemounted']).toBe(true);
    // The German squad's turn: the Carrier's AAMG fires at it in the DFPh as any MG would.
    expect(illegal(engine, s, { sw: [mgId(s)] }, 'final')).toBeNull();
    expect(aaActions(engine, s, 'br')).toEqual([expect.objectContaining({ vehicle: 'c' })]);
    s = act(engine, s, { type: 'carrier.aa', vehicle: 'c' }).state;
    s = playTo(engine, s, 'br', 'PFPh');
    expect(s.pieces['c']!.tags['aamgRemounted']).toBeUndefined();
    expect(s.ext[CARRIER_AA_PENDING_EXT]).toBeUndefined();
    expect(vehicleMgOf(engine.env(s), mgId(s))).toEqual({ vehicle: 'c', kind: 'bmg' });
    // It moves normally in the MPh.
    s = playTo(engine, s, 'br', 'MPh');
    expect(engine.legalActions(s, 'br').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'c')).toBe(true);
  });
});
