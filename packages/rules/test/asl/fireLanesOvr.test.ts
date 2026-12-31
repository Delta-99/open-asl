import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, fireLanes, laneState, lanesCancelledByReaction, piecesModule, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A9.223: "A MG may cancel its Fire Lane in order to gain freedom to fire elsewhere (/its manning Infantry may use
 * Subsequent-First-Fire/FPF after establishing the Fire Lane) only if a TPBF/CC-Reaction-Fire situation occurs (8.312/D7.21)—
 * in which case the Fire Lane must be cancelled [EXC: an unarmored vehicle with no PRC (7.212) or an armored vehicle with no
 * Vulnerable PRC which does not end its MPh in the Location do not require cancellation]".
 *
 * Board u, Open Ground: the German 4-6-7 with a MMG in K5 lays a lane down column K at the Russian 4-4-7 moving K9 to K8.
 * Russian vehicles then come into K5.
 */
const testModule: RuleModule = {
  id: 'test.lanesOvr',
  install(r) {
    r.action<Action & { id: string; hex?: string; rider?: string }>({
      type: 'test.do',
      decisionKinds: ['phase', 'firstFire'],
      resolve(ctx, a) {
        if (a.hex) ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex } });
        if (a.rider) ctx.emit('piece.moved', { id: a.id, loc: { kind: 'aboard', by: a.rider, as: 'rider' } });
      },
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const RU_GE: Partial<ScenarioDef> = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const german = (extra: PieceSpec[]): PieceSpec[] => [
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' },
  { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
  { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uK9' },
  ...extra,
];
const passAll = (engine: Engine, s0: GameState) => {
  let s = s0;
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
/** r1 steps K9 to K8; the MMG fires at it laying a lane to K10; r1's move ends. */
function laid(extra: PieceSpec[], dice: number[] = []) {
  const { engine, state } = makeEngine({ board: 'u', scenario: RU_GE, modules: ASL, startPhase: 'MPh', pieces: german(extra), dice: [6, 5, ...dice] });
  let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
  s = act(engine, s, { type: 'move.step', to: 'uK8' }).state;
  s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['mmg'], target: 'uK8', fireLane: ['mmg'] } }).state;
  s = act(engine, s, { type: 'fireLane.place', mg: 'mmg', grain: 'hex', to: 'uK10' }).state;
  expect(fireLanes(engine.env(s))).toHaveLength(1);
  s = passAll(engine, s);
  s = act(engine, s, { type: 'move.end' }).state;
  s = passAll(engine, s);
  return { engine, s };
}
const TRUCK: PieceSpec = { id: 'zis', def: 'ge.opel', side: 'ru', hex: 'uA1', tags: { vca: 0 } };
const T34: PieceSpec = { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uA1', tags: { vca: 0, ca: 0 } };
const cancelled = (r: { events: { type: string; payload: unknown }[] }) => r.events.filter((e) => e.type === 'asl.fireLane.cancelled').map((e) => e.payload as { reason: string });

describe('A9.223 EXC: vehicles entering the lane MG\'s Location', () => {
  it('a truck with no Passengers drives into the MMG\'s Location: the lane stands', () => {
    const { engine, s } = laid([TRUCK]);
    const r = act(engine, s, { type: 'test.do', id: 'zis', hex: 'uK5' });
    expect(cancelled(r)).toEqual([]);
    expect(fireLanes(engine.env(r.state))).toHaveLength(1);
  });

  it('a truck with a Passenger: cancelled', () => {
    const { engine, s } = laid([TRUCK, { id: 'p1', def: 'ru.447', side: 'ru', aboard: 'zis' }]);
    const r = act(engine, s, { type: 'test.do', id: 'zis', hex: 'uK5' });
    expect(cancelled(r)[0]?.reason).toMatch(/zis entered its Location/);
    expect(fireLanes(engine.env(r.state))).toEqual([]);
  });

  it('a BU T-34 with no Rider leaves it standing; a T-34 carrying a Rider cancels it; a CE T-34 cancels it', () => {
    const bu = laid([T34]);
    expect(cancelled(act(bu.engine, bu.s, { type: 'test.do', id: 't34', hex: 'uK5' }))).toEqual([]);
    const rider = laid([T34, { id: 'p1', def: 'ru.447', side: 'ru', hex: 'uA2' }]);
    const s = act(rider.engine, rider.s, { type: 'test.do', id: 'p1', rider: 't34' }).state;
    expect(cancelled(act(rider.engine, s, { type: 'test.do', id: 't34', hex: 'uK5' }))[0]?.reason).toMatch(/t34 entered/);
    const ce = laid([{ ...T34, tags: { ...T34.tags, ce: true } }]);
    expect(cancelled(act(ce.engine, ce.s, { type: 'test.do', id: 't34', hex: 'uK5' }))[0]?.reason).toMatch(/t34 entered/);
  });
});

describe('A9.223: the lane crew\'s CC Reaction Fire cancels the lane', () => {
  it('the BU T-34 drives into the MMG\'s Location: the lane stands; the crew\'s CC Reaction Fire against it cancels the lane; next Player Turn the MMG fires', () => {
    // The PAATC 3+3 passes (Morale Level 7); the CC DR 6+5 does nothing.
    const { engine, s: s0 } = laid([{ ...T34, hex: 'uK4', tags: { vca: 3, ca: 3 } }], [3, 3, 6, 5]);
    let s = act(engine, s0, { type: 'vmove.start', vehicle: 't34' }).state;
    s = passAll(engine, s);
    s = act(engine, s, { type: 'move.step', to: 'uK5' }).state;
    expect(fireLanes(engine.env(s))).toHaveLength(1);
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    expect(lanesCancelledByReaction(engine.env(s), 'g')).toEqual(['A']);
    const r = act(engine, s, { type: 'reactionFire', unit: 'g' });
    expect(r.events.some((e) => e.type === 'sk3.cc.vsVehicle')).toBe(true);
    expect(cancelled(r)[0]?.reason).toMatch(/g made a CC Reaction Fire/);
    expect(laneState(engine.env(r.state)).lanes).toEqual([]);
    // Into the next Player Turn: the MMG Prep Fires.
    let t = r.state;
    for (let i = 0; i < 300 && !(t.attacker === 'ge' && t.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(t)!;
      const legal = engine.legalActions(t, d.owner);
      const pick = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'vmove.end' || x.type === 'move.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => /done|pass|skip|decline|none/.test(x.type)) ?? legal[0]!;
      t = act(engine, t, pick).state;
    }
    expect(t.phase).toBe('PFPh');
    expect(t.pieces['mmg']!.tags['fire']).toBeUndefined();
    expect(engine.legalActions(t, 'ge').some((a) => a.type === 'fire' && (a as unknown as { decl: { sw: string[] } }).decl.sw.includes('mmg'))).toBe(true);
  });
});
