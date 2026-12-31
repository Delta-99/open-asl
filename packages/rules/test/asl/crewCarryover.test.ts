import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, applyVehicleEffect, moveState, piecesModule, turnModule, type CounterDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The Stun "+1" carried by a crew counter (ASLRB D5.34): "The '+1' counter remains on the AFV until the AFV is Abandoned,
 * at which point it remains on the crew counter ... in case it should re-crew another vehicle." Two German PzKw IVF2 on
 * board y; the first carries a +1 Stun counter, the second stands Abandoned.
 */
const testModule: RuleModule = {
  id: 'test.crewCarryover',
  install(r) {
    r.action<Action & { vehicle: string; effect: 'wreck' | 'immobilized' }>({
      type: 'test.effect',
      decisionKinds: ['phase'],
      resolve: (ctx, a) => applyVehicleEffect(ctx, a.vehicle, a.effect, 'test'),
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const GE_CREW = { id: 'ge.128c', nationality: 'ge', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef;
// The PzKw IVF2 with its Crew Survival number (CS 7).
const PZ = { ...COUNTERS['ge.pzivf2']!, id: 'ge.pzivf2cs', cs: 7 } as CounterDef;
const GE_FIRST = { ...RU_VS_GE, firstSide: 'ge' };
const tank = (id: string, hex: string, tags: Record<string, unknown> = {}): PieceSpec => ({ id, def: 'ge.pzivf2cs', side: 'ge', hex, tags: { vca: 0, ca: 0, ...tags } });
const game = (pieces: PieceSpec[], dice: number[] = []) =>
  makeEngine({ pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }], scenario: GE_FIRST as never, modules: ASL, counters: { [GE_CREW.id]: GE_CREW, [PZ.id]: PZ }, startPhase: 'MPh', dice: [...dice, ...Array(400).fill(3)] });
type Step = Omit<Action, 'decisionId' | 'side'>;
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const pass = (engine: Engine, s0: GameState) => {
  let s = s0;
  for (let i = 0; i < 8 && engine.currentDecision(s)?.owner === 'ru'; i++) s = play(engine, s, { type: 'defPass' });
  if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'move.end' }));
  return s;
};
function advanceTo(engine: Engine, s0: GameState, phase: string, attacker: string, turn = s0.turn + 1): GameState {
  let s = s0;
  for (let i = 0; i < 800 && !(s.turn === turn && s.phase === phase && s.attacker === attacker && engine.currentDecision(s)?.kind === 'phase'); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!;
    s = act(engine, s, a).state;
  }
  return s;
}
const crewOf = (s: GameState) => Object.values(s.pieces).find((p) => p.defId === 'ge.128c' && p.loc.kind === 'hex');

describe('ASLRB D5.34: the Stun "+1" stays on the crew counter of an Abandoned AFV', () => {
  it('a +1 crew abandons its tank, re-crews another next turn, and that tank carries the +1', () => {
    const { engine, state } = game([tank('a', 'yM5', { stun: 'plus1' }), tank('b', 'yM5', { abandoned: true })]);
    let s = pass(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 'a' }));
    const crew = crewOf(s)!;
    expect(crew.tags['stunPlus1']).toBe(true);
    expect(s.pieces['a']!.tags['stun']).toBeUndefined();
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    expect(s.pieces[crew.id]!.tags['stunPlus1']).toBe(true);
    s = pass(engine, play(engine, s, { type: 'move.reenter', crew: crew.id, vehicle: 'b' } as Step));
    expect(s.pieces['b']!.tags['abandoned']).toBeUndefined();
    expect(s.pieces['b']!.tags['stun']).toBe('plus1');
    expect(s.pieces['a']!.tags['stun']).toBeUndefined();
    expect(s.pieces[crew.id]!.tags['stunPlus1']).toBeUndefined();
  });

  it('a crew without the counter re-crews with none; "no other effect on the unit while outside": its own Morale is unchanged', () => {
    const { engine, state } = game([tank('a', 'yM5')]);
    const s = pass(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 'a' }));
    expect(crewOf(s)!.tags['stunPlus1']).toBeUndefined();
    const plus = game([tank('a', 'yM5', { stun: 'plus1' })]);
    const t = pass(plus.engine, play(plus.engine, plus.state, { type: 'vehicle.abandon', vehicle: 'a' }));
    expect(plus.engine.env(t).query('unit.morale', { unit: crewOf(t)!.id }, 0)).toBe(8);
  });

  it('a failed Immobilization TC (D5.5) is an Abandonment too: the crew carries the +1', () => {
    // TC DR 6 + 5 = 11 > Morale 8 (with the +1): failed.
    const { engine, state } = game([tank('a', 'yM5', { stun: 'plus1' })], [6, 5]);
    const s = play(engine, state, { type: 'test.effect', vehicle: 'a', effect: 'immobilized' });
    expect(s.pieces['a']!.tags['abandoned']).toBe(true);
    expect(crewOf(s)!.tags['stunPlus1']).toBe(true);
  });

  it('survival from a wreck is no Abandonment: the counter stays with the wreck', () => {
    const { engine, state } = game([tank('a', 'yM5', { stun: 'plus1' })], [1, 1]);
    const s = play(engine, state, { type: 'test.effect', vehicle: 'a', effect: 'wreck' });
    const crew = crewOf(s);
    expect(crew).toBeDefined();
    expect(crew!.tags['stunPlus1']).toBeUndefined();
  });
});
