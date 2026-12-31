import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { IN_BLAZE_TAG, VEHICLE_BLAZE_EVENT, aslCoreModules, piecesModule, playerTurnLeftovers, turnModule, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { placeBlaze } from '../../src/asl/fire';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * B25.4: "Vehicular ... units in a terrain Blaze must leave in their next friendly MPh or be eliminated." The woods in uM4
 * catch fire in the Russian PFPh (a test action places the Blaze); the Russian T-34 there has the Russian MPh to get out.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const TERRAIN: Record<string, HexTerrainSpec> = { uM4: { terrain: 'woods' } };
const testBlaze: RuleModule = {
  id: 'test.vehicleBlaze',
  install(r) {
    r.action<Action & { type: 'test.blaze'; loc: string }>({
      type: 'test.blaze',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        placeBlaze(ctx, a.loc, { kindledBy: null, source: 'ssr' });
      },
    });
  },
};
const scenario = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], month: 8, ec: 'moderate', weather: { wind: { from: 'W', force: 'calm' } } } as unknown as Partial<ScenarioDef>;
const game = (pieces: PieceSpec[]) => makeEngine({ board: 'u', terrain: TERRAIN, scenario, modules: ASL, extra: [testBlaze], pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10' }], startPhase: 'PFPh' });
const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.owner === 'ge' && engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const T34: PieceSpec = { id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uM4', tags: { vca: 0, ca: 0 } };

function caught(pieces: PieceSpec[] = [T34]) {
  const { engine, state } = game(pieces);
  const s = act(engine, state, { type: 'test.blaze', loc: 'uM4' }).state;
  return { engine, s };
}
/** Drive the T-34 one hex out of the woods. */
function driveOut(engine: Engine, s0: GameState) {
  let s = pass(engine, act(engine, s0, { type: 'vmove.start', vehicle: 'v' }).state);
  const step = engine.legalActions(s, 'ru').find((a) => a.type === 'move.step' && !(a as { bypass?: unknown }).bypass)!;
  s = pass(engine, act(engine, s, step).state);
  return s;
}

describe('B25.4: a vehicle in a terrain Blaze', () => {
  it('is marked when its Location becomes a Blaze', () => {
    const { s } = caught();
    expect(s.pieces['v']!.tags[IN_BLAZE_TAG]).toBe('1.ru.PFPh');
  });

  it('drives out in its next MPh: the mark comes off and it survives the MPh end', () => {
    const { engine, s: s0 } = caught();
    let s = playTo(engine, s0, 'ru', 'MPh');
    s = driveOut(engine, s);
    expect(s.pieces['v']!.loc).not.toMatchObject({ hex: 'uM4' });
    expect(s.pieces['v']!.tags[IN_BLAZE_TAG]).toBeUndefined();
    s = playTo(engine, s, 'ru', 'DFPh');
    expect(s.pieces['v']!.loc.kind).toBe('hex');
  });

  it('one that stays is eliminated at that MPh end: a Burning Wreck removed at once, no Crew Survival, CVP to the enemy', () => {
    const { engine, s: s0 } = caught();
    const s1 = playTo(engine, s0, 'ru', 'MPh');
    let events: { type: string; payload: unknown }[] = [];
    let s = s1;
    for (let i = 0; i < 50 && s.phase === 'MPh'; i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const pick = legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!;
      const r = act(engine, s, pick);
      events = [...events, ...r.events];
      s = r.state;
    }
    expect(events.find((e) => e.type === VEHICLE_BLAZE_EVENT)?.payload).toMatchObject({ vehicle: 'v', hex: 'uM4' });
    expect(events.some((e) => e.type === 'sk1.casualty' && (e.payload as { unit: string }).unit === 'v')).toBe(true);
    expect(events.some((e) => e.type === 'asl.vehicle.crewSurvival' || (e.type.includes('Survival') && (e.payload as { vehicle?: string }).vehicle === 'v'))).toBe(false);
    expect(s.pieces['v']!.loc.kind).toBe('eliminated');
  });

  it("an enemy vehicle there outlasts the other side's MPh and goes at the end of its own", () => {
    const { engine, s: s0 } = caught([{ id: 'p', def: 'ge.pzivf2', side: 'ge', hex: 'uM4', tags: { vca: 0, ca: 0 } }]);
    let s = playTo(engine, s0, 'ru', 'DFPh');
    expect(s.pieces['p']!.loc.kind).toBe('hex');
    expect(s.pieces['p']!.tags[IN_BLAZE_TAG]).toBe('1.ru.PFPh');
    s = playTo(engine, s, 'ge', 'DFPh');
    expect(s.pieces['p']!.loc.kind).toBe('eliminated');
  });

  it('into the next Player Turn: the vehicle that drove out moves normally and nothing is left over', () => {
    const { engine, s: s0 } = caught();
    let s = driveOut(engine, playTo(engine, s0, 'ru', 'MPh'));
    s = playTo(engine, s, 'ge', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ru', 'MPh');
    const t = pass(engine, act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state);
    expect(engine.legalActions(t, 'ru').some((a) => a.type === 'move.step')).toBe(true);
  });
});

describe('B25.4: Cavalry in a terrain Blaze', () => {
  const HORSE = { 'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } } as never;
  const CAV: PieceSpec[] = [
    { id: 'h', def: 'x.horse3', side: 'ru', hex: 'uM4' },
    { id: 'c', def: 'ru.447', side: 'ru', hex: 'uM4', tags: { 'cav.horse': 'h' } },
  ];
  const cav = () => {
    const { engine, state } = makeEngine({ board: 'u', terrain: TERRAIN, scenario, modules: ASL, extra: [testBlaze], counters: HORSE, pieces: [...CAV, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10' }], startPhase: 'PFPh' });
    return { engine, s: act(engine, state, { type: 'test.blaze', loc: 'uM4' }).state };
  };
  const endMph = (engine: Engine, s0: GameState) => {
    let s = s0;
    for (let i = 0; i < 50 && s.phase === 'MPh'; i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = act(engine, s, legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!).state;
    }
    return s;
  };

  it('is marked like a vehicle; staying, Riders and Horse are eliminated at the end of its MPh', () => {
    const { engine, s: s0 } = cav();
    expect(s0.pieces['c']!.tags[IN_BLAZE_TAG]).toBe('1.ru.PFPh');
    expect(s0.pieces['h']!.tags[IN_BLAZE_TAG]).toBeUndefined();
    const s = endMph(engine, playTo(engine, s0, 'ru', 'MPh'));
    expect(s.pieces['c']!.loc.kind).toBe('eliminated');
    expect(s.pieces['h']!.loc.kind).toBe('eliminated');
  });

  it('rides out in its MPh and lives; next Player Turn it moves normally with nothing left over', () => {
    const { engine, s: s0 } = cav();
    let s = pass(engine, act(engine, playTo(engine, s0, 'ru', 'MPh'), { type: 'move.start', units: ['c'] }).state);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'uM5' }).state);
    expect(s.pieces['c']!.tags[IN_BLAZE_TAG]).toBeUndefined();
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.pieces['c']!.loc).toMatchObject({ hex: 'uM5' });
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ru', 'MPh');
    s = pass(engine, act(engine, s, { type: 'move.start', units: ['c'] }).state);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.step')).toBe(true);
  });

  it('dismounted, it is Infantry again: the mark comes off and it outlasts the MPh end (it must leave by the RtPh)', () => {
    const { engine, s: s0 } = cav();
    let s = act(engine, playTo(engine, s0, 'ru', 'MPh'), { type: 'move.start', units: ['c'] }).state;
    s = pass(engine, act(engine, s, { type: 'cav.dismount', units: ['c'] }).state);
    expect(s.pieces['c']!.tags[IN_BLAZE_TAG]).toBeUndefined();
    s = endMph(engine, s);
    expect(s.pieces['c']!.loc.kind).toBe('hex');
  });
});
