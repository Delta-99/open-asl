import { describe, expect, it } from 'vitest';
import type { Action } from '@asl/engine';
import { aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, vehicleMgDefs, type CounterDef, type VehicleDef } from '@asl/rules';
import { act, makeEngine } from '../../../packages/rules/test/fixtures';
import { carrierAaEntries } from '../src/game/carrierAaUi';

/*
 * The AA counter entry of a Carrier A on the fire wheel (British Vehicle Note 64): a British Carrier A in uQ5, a German squad
 * in uQ7.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const BR_GE = { firstSide: 'br', sides: [{ side: 'br', name: 'British', nationality: 'br', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [] };
const CARRIER_A = { id: 'br.carra', nationality: 'br', name: 'Carrier A', kind: 'vehicle', tracked: true, pp: 4, mp: 16, groundPressure: 'low', af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'verySmall', mg: { bmg: 2 }, maMg: { mg: 'bmg', rof: 1 }, cs: 3, note: 64, alwaysCe: true, vehicleClass: 'APC', openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0, bmgAsAamg: true } as unknown as VehicleDef;
const counters: Record<string, CounterDef> = Object.fromEntries([CARRIER_A, ...vehicleMgDefs(CARRIER_A)].map((d) => [d.id, d as CounterDef]));
const bed = (phase: string, tags = {}) =>
  makeEngine({ board: 'u', scenario: BR_GE as never, modules: ASL, counters, startPhase: phase, pieces: [{ id: 'c', def: 'br.carra', side: 'br', hex: 'uQ5', tags: { vca: 0, ce: true, ...tags } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ7' }] });

describe('the Carrier A\'s AA counter on the fire wheel (British Vehicle Note 64)', () => {
  it('offered in the PFPh; once declared it reads as a call-off; greyed with the reason in the MPh and for a stunned crew', () => {
    const { engine, state } = bed('PFPh');
    const [e] = carrierAaEntries(engine.env(state), 'br', 'uQ5');
    expect(e).toMatchObject({ label: 'Carrier A: AA counter on at the end of this phase', vehicle: 'c' });
    expect(e!.disabled).toBeUndefined();
    expect(e!.hint).toMatch(/Note 64/);
    // The entry's action is what the engine takes.
    const s = act(engine, state, { type: 'carrier.aa', vehicle: e!.vehicle } as Omit<Action, 'side' | 'decisionId'>).state;
    expect(carrierAaEntries(engine.env(s), 'br', 'uQ5')[0]!.label).toBe('Carrier A: leave the AA counter as it is');
    const mph = bed('MPh');
    expect(carrierAaEntries(mph.engine.env(mph.state), 'br', 'uQ5')[0]).toMatchObject({ disabled: true, hint: expect.stringMatching(/end of a friendly fire phase/) });
    const stunned = bed('PFPh', { stun: 'fresh' });
    expect(carrierAaEntries(stunned.engine.env(stunned.state), 'br', 'uQ5')[0]).toMatchObject({ disabled: true, hint: expect.stringMatching(/stunned/) });
    // With the AA counter on, it is taken off; the other side gets nothing.
    const on = bed('PFPh', { aamgRemounted: true });
    expect(carrierAaEntries(on.engine.env(on.state), 'br', 'uQ5')[0]!.label).toBe('Carrier A: AA counter off at the end of this phase');
    expect(carrierAaEntries(on.engine.env(on.state), 'ge', 'uQ5')).toEqual([]);
  });
});
