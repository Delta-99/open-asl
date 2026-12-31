import { describe, expect, it } from 'vitest';
import type { GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, hullFacingTo, inCoveredArc, moveState, nearestSpine, piecesModule, statics, trailerState, turnModule, vehicleMgDefs, type CounterDef, type ScenarioDef, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { shotContext, toHitNumber } from '../../src/sk2/ordnance';
import { COUNTERS, TABLES, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * A trailer as a To Hit target (ASLRB C10.41; British Vehicle Note 38): a German AT Gun in uK5 fires at a Churchill Crocodile
 * three hexes off in uK8. Its trailer is a separate target at +3 through a side Target Facing; a rear Target Facing hull hit
 * strikes it; a miss by one hits it on a dr 1; AF 6, no TK Case A, no Collateral Attack, no wreck; immobilized, it stops the
 * Crocodile until the Crocodile disconnects it.
 */
const VII: VehicleDef = {
  id: 'br.churvii', nationality: 'br', name: 'Churchill VII', kind: 'vehicle', tracked: true, mp: 8, groundPressure: 'normal',
  af: { hull: { front: 14, side: 11, rear: 11 }, turret: { front: 14, side: 11, rear: 11 } }, turret: 'T', targetSize: 'large',
  ma: { type: 'AT', caliber: 75, rof: 1, ammo: { he: true, ap: true } }, mg: { bmg: 2, cmg: 4 }, cs: 7, ceDrm: 2, crewMorale: 8, cvp: 0,
} as VehicleDef;
const CROC: VehicleDef = { ...VII, id: 'br.churcroc', name: 'Churchill Crocodile', mp: 7, mg: { cmg: 4 }, ft: { mount: 'B', fp: 36, range: 2, x: 12 }, trailerAf: 6, trailerOff: { defId: 'br.churvii', disabled: ['BMG'] } };
const counters: Record<string, CounterDef> = Object.fromEntries([VII, CROC, ...vehicleMgDefs(VII), ...vehicleMgDefs(CROC)].map((d) => [d.id, d]));
const FULL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const GE_BR: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'br', name: 'British', nationality: 'br', elr: 3 }] };
// The AT Gun's AP To Kill number is 14: against the trailer's AF 6 the Final TK# is 8 (no +1 for the rear: TK Case A never applies).
const tables = { toKill: ((def, ammo, range) => (def.type === 'AT' && ammo === 'AP' ? 14 : TABLES.toKill(def, ammo, range))) as typeof TABLES.toKill };
const ev = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const shot = { weapon: 'at', target: 'uK8', targetType: 'VTT', ammo: 'AP' };

/** The Crocodile's VCA that shows `facing` of its hull to the Gun in uK5. */
function vcaShowing(facing: 'front' | 'side' | 'rear'): number {
  const probe = makeEngine({ board: 'u', scenario: GE_BR, modules: FULL, counters, pieces: [{ id: 'k', def: 'br.churcroc', side: 'br', hex: 'uK8', tags: { vca: 0 } }] });
  for (let vca = 0; vca < 6; vca++) {
    const s = { ...probe.state, pieces: { ...probe.state.pieces, k: { ...probe.state.pieces['k']!, tags: { vca, ca: vca, tca: vca } } } };
    if (hullFacingTo(probe.engine.env(s), s.pieces['k']!, 'uK5') === facing) return vca;
  }
  throw new Error(`no VCA shows ${facing}`);
}

function bed(dice: number[], facing: 'front' | 'side' | 'rear', modules = FULL, startPhase = 'PFPh') {
  const vca = vcaShowing(facing);
  const pieces = (ca: number): PieceSpec[] => [
    { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uK5' },
    { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca } },
    { id: 'k', def: 'br.churcroc', side: 'br', hex: 'uK8', tags: { vca, ca: vca, tca: vca } },
  ];
  const opts = { board: 'u', scenario: GE_BR, modules, tables, startPhase, counters: { ...counters, 'ge.AT75L': COUNTERS['ge.AT75L']! } };
  const probe = makeEngine({ ...opts, pieces: pieces(0) });
  const map = statics(probe.engine.env(probe.state)).map;
  const spine = inCoveredArc(map.hex('uK5')!.cube, 0, map.hex('uK8')!.cube) ? 0 : nearestSpine(map.hex('uK5')!.cube, 0, map.hex('uK8')!.cube)!;
  return makeEngine({ ...opts, dice, pieces: pieces(spine) });
}

/** The two dice that miss `s`'s shot by exactly one (Final DR = To Hit number + 1), the colored die the larger. */
function missByOne(s: GameState, engine: ReturnType<typeof bed>['engine']): [number, number] {
  const env = engine.env(s);
  const sc = shotContext(env, shot as never, 'prep', 'ge');
  const th = toHitNumber(env, sc)!.th;
  const drm = env.query('ordnance.thDrm', sc, 0);
  const total = th + 1 - drm;
  const white = Math.floor(total / 2);
  return [white, total - white];
}

describe('C10.41: the trailer as a separate target', () => {
  it('through a side Target Facing at +3 (in place of the vehicle size): a hit destroys it on a TK DR < 8, no Collateral, no wreck, and stops the Crocodile', () => {
    const { engine, state } = bed([2, 3, 3, 3], 'side');
    const env = engine.env(state);
    const sc = shotContext(env, { ...shot, trailer: true } as never, 'prep', 'ge');
    const labels = env.explain('ordnance.thDrm', sc, 0).trace.filter((e) => !e.suppressedBy).map((e) => e.label ?? e.id).join(' · ');
    expect(labels).toMatch(/\+3 trailer target size/);
    expect(labels).not.toMatch(/vehicle target size/);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { ...shot, trailer: true } });
    expect(ev(r.events, 'sk2.ordnance.shot')[0]).toMatchObject({ trailer: true, outcome: 'hit' });
    expect(ev(r.events, 'asl.trailer.hit')[0]).toMatchObject({ vehicle: 'k', how: 'aimed', af: 6, finalTk: 8, dr: [3, 3], result: 'destroyed' });
    expect(ev(r.events, 'sk3.toKill')).toHaveLength(0);
    expect(ev(r.events, 'sk3.collateral')).toHaveLength(0);
    expect(r.state.pieces['k']!.tags['wreck']).toBeUndefined();
    expect(trailerState(r.state.pieces['k'])).toBe('destroyed');
    // A destroyed trailer is no target.
    const env2 = engine.env(r.state);
    expect(env2.query('ordnance.trailer', { sc: shotContext(env2, { ...shot, trailer: true } as never, 'prep', 'ge'), mode: 'prep', side: 'ge' }, null)).toMatch(/destroyed/);
  });

  it('not through the front or rear Target Facing; never in the Starter Kit', () => {
    for (const facing of ['front', 'rear'] as const) {
      const { engine, state } = bed([2, 3, 3, 3], facing);
      const d = engine.currentDecision(state)!;
      expect(engine.validate(state, { type: 'fire.ordnance', shot: { ...shot, trailer: true }, side: 'ge', decisionId: d.id } as never)).toMatch(new RegExp(`${facing} Target Facing`));
    }
    const sk = bed([2, 3, 3, 3], 'side', SK);
    const d = sk.engine.currentDecision(sk.state)!;
    expect(sk.engine.validate(sk.state, { type: 'fire.ordnance', shot: { ...shot, trailer: true }, side: 'ge', decisionId: d.id } as never)).toMatch(/full ASL rule \(ASLRB C10.41\)/);
  });

  it('a rear Target Facing hull hit at the Crocodile strikes the trailer: TK DR = 8 immobilizes it', () => {
    // To Hit 2+3: colored ≥ white, a hull hit.
    const { engine, state } = bed([2, 3, 4, 4], 'rear');
    const r = act(engine, state, { type: 'fire.ordnance', shot });
    expect(ev(r.events, 'asl.trailer.hit')[0]).toMatchObject({ how: 'rear', finalTk: 8, dr: [4, 4], result: 'immobilized' });
    expect(ev(r.events, 'sk3.toKill')).toHaveLength(0);
    expect(trailerState(r.state.pieces['k'])).toBe('immobilized');
  });

  it('a side hull hit is the Crocodile’s own: To Kill against its hull, the trailer untouched', () => {
    const { engine, state } = bed([2, 3, 6, 6], 'side');
    const r = act(engine, state, { type: 'fire.ordnance', shot });
    expect(ev(r.events, 'sk3.toKill')[0]).toMatchObject({ target: 'k', location: 'hull', facing: 'side' });
    expect(ev(r.events, 'asl.trailer.hit')).toHaveLength(0);
  });

  it('missed by one through a side Target Facing: a dr 1 hits the trailer, any other dr misses; never through the front', () => {
    const probe = bed([6, 6], 'side');
    const [w, c] = missByOne(probe.state, probe.engine);
    const hit = bed([w, c, 1, 3, 3], 'side');
    const r = act(hit.engine, hit.state, { type: 'fire.ordnance', shot });
    expect(ev(r.events, 'sk2.ordnance.shot')[0]).toMatchObject({ outcome: 'miss' });
    expect(ev(r.events, 'asl.trailer.hit')[0]).toMatchObject({ how: 'missByOne', dr1: 1, result: 'destroyed', ch: false });
    const miss = bed([w, c, 2], 'side');
    const r2 = act(miss.engine, miss.state, { type: 'fire.ordnance', shot });
    expect(ev(r2.events, 'asl.trailer.hit')[0]).toMatchObject({ how: 'missByOne', dr1: 2, result: 'missed' });
    expect(trailerState(r2.state.pieces['k'])).toBeUndefined();
    const fp = bed([6, 6], 'front');
    const [fw, fc] = missByOne(fp.state, fp.engine);
    const front = bed([fw, fc, 1, 3, 3], 'front');
    const r3 = act(front.engine, front.state, { type: 'fire.ordnance', shot });
    expect(ev(r3.events, 'asl.trailer.hit')).toHaveLength(0);
  });

  it('immobilized, the trailer stops the Crocodile until it disconnects; the next Player Turn the Churchill VII starts and moves', () => {
    const { engine, state } = bed([2, 3, 4, 4, ...Array(400).fill(3)], 'rear');
    let s = act(engine, state, { type: 'fire.ordnance', shot }).state;
    expect(trailerState(s.pieces['k'])).toBe('immobilized');
    s = playTo(engine, s, 'br', 'MPh');
    const env = engine.env(s);
    expect(env.query('vehicle.cannotStart', { vehicle: 'k' }, null)).toMatch(/trailer is immobilized: disconnect it/);
    const legal = (st: GameState, type: string) => engine.legalActions(st, engine.currentDecision(st)!.owner).filter((a) => a.type === type) as unknown as Record<string, unknown>[];
    expect(legal(s, 'vmove.start').map((a) => a['vehicle'])).not.toContain('k');
    s = act(engine, s, { type: 'trailer.disconnect', vehicle: 'k' }).state;
    expect(s.pieces['k']!.defId).toBe('br.churvii');
    expect(trailerState(s.pieces['k'])).toBeUndefined();
    expect(engine.env(s).query('vehicle.cannotStart', { vehicle: 'k' }, null)).toBeNull();
    s = act(engine, s, { type: 'vmove.start', vehicle: 'k' }).state;
    expect(moveState(engine.env(s))?.units).toEqual(['k']);
    expect(moveState(engine.env(s))?.vehicle?.started).toBe(true);
  });
});
