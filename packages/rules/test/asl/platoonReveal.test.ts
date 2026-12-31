import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, PLATOONS_EXT, aslConcealmentModules, aslCoreModules, moveState, piecesModule, platoonMoveState, playerTurnLeftovers, turnModule } from '../../src';
import { fortCounters, type FortPlacement } from '../../src/asl/fortifications';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Q&A [K33] to A12.33, D14.3 & E1.16: what a unit using Impulse Movement would reveal by entering a hex or gaining a LOS is
 * revealed "at the end of the impulse", and its minefield entry attack is made then too. A platoon member's entry of a
 * concealed enemy's Location (A12.41: reveal or a combined PAATC) is resolved likewise, as its Impulse-end window opens.
 *
 * Board z is Open Ground; zK5 is brush. Two T-34 M41 of platoon p1 stand in zK6 and zJ5, facing north; a concealed German
 * 4-6-7 is beneath a "?" in zK5; a broken German in zA1 keeps the game going.
 */
const fortModule: RuleModule = {
  id: 'test.platoonReveal',
  install(r) {
    r.action<Action & { counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        ctx.emit('asl.fort.placed', { side: 'ge', counters: a.counters.map((c, i) => ({ ...c, id: `ge.fort${i + 1}`, side: 'ge' })) });
      },
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, fortModule];
const scenario = {
  firstSide: 'ru',
  date: '20 August 1942',
  month: 8,
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
  forces: [],
};
const pieces: PieceSpec[] = [
  { id: 'a', def: 'ru.T34M41', side: 'ru', hex: 'zK6', tags: { vca: 0, ca: 0 } },
  { id: 'b', def: 'ru.T34M41', side: 'ru', hex: 'zJ5', tags: { vca: 0, ca: 0 } },
  { id: 'g9', def: 'ge.467', side: 'ge', hex: 'zA1', tags: { broken: true } },
  { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { concealed: true } },
  { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zK5' },
];
function bed() {
  const { engine, state } = makeEngine({ board: 'z', scenario: scenario as never, modules: ASL, startPhase: 'MPh', counters: { [CZ_DEF_ID]: CZ_DEF }, terrain: { zK5: { terrain: 'brush' } }, pieces, seed: 'platoonReveal' });
  const s: GameState = { ...state, ext: { ...state.ext, [PLATOONS_EXT]: { next: 2, list: { p1: { id: 'p1', side: 'ru', members: ['a', 'b'] } } } } };
  return { engine, s };
}
const passWindows = (engine: Engine, s: GameState): GameState => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const ofType = (evs: readonly GameEvent[], type: string) => evs.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

describe('Q&A [K33] to A12.33, D14.3 & E1.16: reveals at the end of the Impulse', () => {
  it('a hidden Wire in the members\' LOS is revealed at the Impulse\'s end, not on the first member\'s expenditure', () => {
    const { engine, s: s0 } = bed();
    let s = passWindows(engine, act(engine, s0, { type: 'platoon.move', platoon: 'p1' }).state);
    s = act(engine, s, { type: 'test.fortPlace', counters: [{ kind: 'wire', hex: 'zH3', hidden: true }] } as never).state;
    s = passWindows(engine, act(engine, s, { type: 'platoon.act', vehicle: 'a' }).state);
    s = passWindows(engine, act(engine, s, { type: 'vmove.start', vehicle: 'a' }).state);
    // The first member's expenditure is made: the Wire is still hidden.
    expect(fortCounters(engine.env(s)).find((c) => c.kind === 'wire')!.revealed).toBeUndefined();
    s = passWindows(engine, act(engine, s, { type: 'platoon.act', vehicle: 'b' }).state);
    engine.forceDice(2, 3);
    const r = act(engine, s, { type: 'vmove.start', vehicle: 'b' });
    expect(ofType(r.events, 'asl.fort.revealed')).toEqual([expect.objectContaining({ reason: 'los' })]);
    // Revealed before the Impulse's First Fire windows.
    const revealedAt = r.events.findIndex((e) => e.type === 'asl.fort.revealed');
    const impulseAt = r.events.findIndex((e) => e.type === 'asl.platoon.impulse');
    expect(revealedAt).toBeGreaterThanOrEqual(0);
    expect(impulseAt).toBeGreaterThan(revealedAt);
  });

  it('a member entering the "?" Location: A12.41 is put to the DEFENDER at the Impulse\'s end, after the other member\'s expenditure; into the next Player Turn', () => {
    const { engine, s: s0 } = bed();
    let s = passWindows(engine, act(engine, s0, { type: 'platoon.move', platoon: 'p1' }).state);
    for (const v of ['a', 'b']) {
      s = passWindows(engine, act(engine, s, { type: 'platoon.act', vehicle: v }).state);
      if (v === 'b') engine.forceDice(2, 3);
      s = passWindows(engine, act(engine, s, { type: 'vmove.start', vehicle: v }).state);
    }
    s = passWindows(engine, act(engine, s, { type: 'platoon.act', vehicle: 'a' }).state);
    s = act(engine, s, { type: 'move.step', to: 'zK5' }).state;
    // Not yet: b has its expenditure to make.
    expect(engine.currentDecision(s)?.kind).not.toBe('asl.cz.window');
    expect(s.pieces['a']!.loc).toMatchObject({ kind: 'hex', hex: 'zK5' });
    s = passWindows(engine, act(engine, s, { type: 'platoon.act', vehicle: 'b' }).state);
    s = act(engine, s, { type: 'vmove.delay', mp: 1 } as never).state;
    expect(engine.currentDecision(s)?.kind).toBe('asl.cz.window');
    // The combined PAATC: 4+3 = 7 passes at Morale Level 7.
    engine.forceDice(4, 3);
    const r = act(engine, s, { type: 'cz.window', choice: { yes: false } } as never);
    expect(ofType(r.events, 'asl.cz.paatc')).toEqual([expect.objectContaining({ vehicle: 'a', passed: true })]);
    s = passWindows(engine, r.state);
    expect(platoonMoveState(engine.env(s))!.czHeld ?? {}).toEqual({});
    s = passWindows(engine, act(engine, s, { type: 'platoon.end' }).state);
    expect(moveState(engine.env(s))).toBeFalsy();
    s = playTo(engine, s, 'ru', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
  });
});
