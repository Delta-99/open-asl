import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { GUN_DUEL_DECISION, GUN_DUEL_EVENT, aslCoreModules, piecesModule, playerTurnLeftovers, saDefs, turnModule, vehicleMgDefs, type GunDuelQuestion } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * ASLRB C2.2401 lets a moving vehicle answer a Defensive First Fire attack on it with "its MA (/other-FP ...)"; D1.34's
 * ordnance SA is a Gun of its own the vehicle fires, so it answers too, on its own To Hit DRM (a bow SA is NT: Case C +5).
 * An M3 Medium-like tank (turret 37LL MA, bow 75 SA) enters uN4 facing a German AT Gun in uN9.
 */
const M3: VehicleDef = {
  id: 'am.testM3', name: 'M3 Medium', nationality: 'am', kind: 'vehicle', tracked: true, mp: 13, groundPressure: 'normal',
  af: { hull: { front: 8, side: 4, rear: 4 }, turret: { front: 8, side: 6, rear: 6 } }, turret: 'T', targetSize: 'large',
  ma: { type: 'AT', caliber: 37, barrel: 'LL', rof: 1, b: 11, ammo: { he: true, ap: true } },
  mg: { bmg: 2, cmg: 4 }, saGun: { mount: 'B', type: 'AT', caliber: 75, b: 11, ammo: { he: true, ap: true } }, sa: 'B75', ceDrm: 2, crewMorale: 7, cvp: 0,
};
const counters: Record<string, CounterDef> = Object.fromEntries([M3, ...vehicleMgDefs(M3), ...saDefs(M3)].map((d) => [d.id, d]));
const MODULES: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [] };
const pieces: PieceSpec[] = [
  { id: 'm', def: M3.id, side: 'am', hex: 'uN3', tags: { vca: 3, ca: 3 } },
  { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uN9' },
  { id: 'g', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0 } },
  { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uY10' },
];
const passFirstFire = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
function declared(dice: number[]) {
  const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO as never, modules: MODULES, counters, startPhase: 'MPh', dice, pieces });
  let s = passFirstFire(engine, act(engine, state, { type: 'vmove.start', vehicle: 'm' }).state);
  s = act(engine, s, { type: 'move.step', to: 'uN4' }).state;
  s = act(engine, s, { type: 'defFire.ordnance', shot: { weapon: 'g', target: 'uN4', targetType: 'VTT' } }).state;
  return { engine, s };
}

describe('ASLRB C2.2401, D1.34: the SA answers a Gun Duel', () => {
  it('the M3 is offered its 75 SA at the Gun beside its 37 MA, and fires it in the duel', () => {
    const { engine, s } = declared(Array(200).fill(6));
    expect(engine.currentDecision(s)?.kind).toBe(GUN_DUEL_DECISION);
    const q = engine.currentDecision(s)!.data as unknown as GunDuelQuestion;
    const weapons = q.options.filter((o) => o.shot && o.shot.target === 'uN9').map((o) => o.shot!.weapon);
    expect(weapons).toContain('m');
    expect(weapons).toContain('m.sa');
    const sa = q.options.find((o) => o.shot?.weapon === 'm.sa')!;
    const r = act(engine, s, { type: 'gunDuel.declare', shot: sa.shot! });
    expect(r.events.some((e) => e.type === GUN_DUEL_EVENT)).toBe(true);
    expect(r.events.filter((e) => e.type === 'sk2.ordnance.shot').map((e) => (e.payload as { weapon: string }).weapon).sort()).toEqual(['g', 'm.sa']);
  });

  it('the next Player Turn nothing of the duel is left over', () => {
    const { engine, s } = declared(Array(200).fill(6));
    const q = engine.currentDecision(s)!.data as unknown as GunDuelQuestion;
    let t = act(engine, s, { type: 'gunDuel.declare', shot: q.options.find((o) => o.shot?.weapon === 'm.sa')!.shot! }).state;
    t = playTo(engine, t, 'ge', 'RPh');
    expect(playerTurnLeftovers(t)).toEqual([]);
  });
});
