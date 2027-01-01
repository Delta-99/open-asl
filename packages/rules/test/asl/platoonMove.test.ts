import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { PLATOONS_EXT, aslCoreModules, moveState, piecesModule, platoonMoveState, playerTurnLeftovers, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';
import { CELLAR_EVENT } from '../../src/asl/buildingEntry';
import { fortCounters, type FortPlacement } from '../../src/asl/fortifications';

/*
 * Platoon Movement by Impulses (ASLRB D14.21, D14.3, D14.31, D14.32) on Open Ground of board u: three T-34 M41 in a column
 * of adjacent hexes (uE4, uE5, uE6), facing north. Each Impulse every member makes at most one MP expenditure; the Impulse
 * costs the most any member spent, charged to all; a member that did not enter a new hex is no Moving Target; the platoon
 * stops at the end of the MPh where it stands.
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_FIRST = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const tank = (id: string, hex: string, tags: Record<string, unknown> = {}): PieceSpec => ({ id, def: 'ru.T34M41', side: 'ru', hex, tags: { vca: 0, ca: 0, ...tags } }) as PieceSpec;

export function platoonGame(opts: { terrain?: Record<string, HexTerrainSpec>; pieces?: PieceSpec[]; members?: string[] } = {}) {
  const pieces = opts.pieces ?? [tank('a', 'uE4'), tank('b', 'uE5'), tank('c', 'uE6')];
  const { engine, state } = makeEngine({ board: 'u', terrain: { ...MAP, ...opts.terrain }, scenario: RU_FIRST, modules: ASL, startPhase: 'MPh', pieces: [...pieces, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uA10' } as PieceSpec] });
  const members = opts.members ?? ['a', 'b', 'c'];
  const s: GameState = { ...state, ext: { ...state.ext, [PLATOONS_EXT]: { next: 2, list: { p1: { id: 'p1', side: 'ru', members } } } } };
  return { engine, state: s };
}

/** The DEFENDER passes every Impulse-end window. */
export const passWindows = (engine: Engine, s: GameState): GameState => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const go = (engine: Engine, s: GameState, a: object) => {
  const r = act(engine, s, a as never);
  return { ...r, state: passWindows(engine, r.state) };
};
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const spentOf = (s: GameState, id: string) => (platoonMoveState({ state: s } as never)!.vms[id]!.spent[id] ?? 0);
const ofType = (evs: readonly GameEvent[], type: string) => evs.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

describe('ASLRB D14.21, D14.31 Platoon Movement by Impulses', () => {
  it('three members start in one Impulse with one Mechanical Reliability DR, enter a hex each in the next, then turn, Delay and do nothing in a third, all charged its MP; the platoon ends in Motion; next Player Turn it moves again', () => {
    const { engine, state } = platoonGame();
    let s = go(engine, state, { type: 'platoon.move', platoon: 'p1' }).state;
    expect(platoonMoveState({ state: s } as never)?.units).toEqual(['a', 'b', 'c']);
    // Lone moves are refused while the platoon moves.
    expect(engine.legalActions(s, 'ru').filter((a) => a.type === 'vmove.start')).toEqual([]);
    expect(engine.legalActions(s, 'ru').filter((a) => a.type === 'platoon.act').map((a) => a['vehicle'])).toEqual(['a', 'b', 'c']);
    // Impulse 1: each starts (1 MP). The red MP numbers' Mechanical Reliability waits for the Impulse's end: one DR.
    for (const v of ['a', 'b']) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      const r = go(engine, s, { type: 'vmove.start', vehicle: v });
      expect(r.events.some((e) => e.type === 'sk3.vehicle.reliability')).toBe(false);
      s = r.state;
    }
    // One expenditure each: a is done this Impulse.
    expect(refusal(engine, s, { type: 'platoon.act', vehicle: 'a' })).toMatch(/expenditure this Impulse/);
    s = go(engine, s, { type: 'platoon.act', vehicle: 'c' }).state;
    engine.forceDice(2, 3);
    let r = go(engine, s, { type: 'vmove.start', vehicle: 'c' });
    expect(ofType(r.events, 'asl.platoon.check')).toEqual([expect.objectContaining({ kind: 'mr', hit: [] })]);
    expect(ofType(r.events, 'asl.platoon.impulse')).toEqual([expect.objectContaining({ impulse: 1, mp: 1 })]);
    s = r.state;
    expect(['a', 'b', 'c'].map((v) => spentOf(s, v))).toEqual([1, 1, 1]);
    // Impulse 2: all three go north, one hex each.
    for (const [v, to] of [['a', 'uE3'], ['b', 'uE4'], ['c', 'uE5']] as const) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      r = go(engine, s, { type: 'move.step', to });
      s = r.state;
    }
    expect(ofType(r.events, 'asl.platoon.impulse')).toEqual([expect.objectContaining({ impulse: 2, mp: 1, entered: ['a', 'b', 'c'] })]);
    expect(s.pieces['a']!.loc).toMatchObject({ hex: 'uE3' });
    // Impulse 3 (the D14.21 EX's VCA Impulse): a turns one hexspine, b Delays 1 MP though Non-Stopped (D2.17 "or using
    // platoon movement"), c "remains ... doing nothing" and the Impulse is declared over.
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    s = go(engine, s, { type: 'vmove.turn', vca: 1 }).state;
    s = go(engine, s, { type: 'platoon.act', vehicle: 'b' }).state;
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.delay')).toBe(true);
    s = go(engine, s, { type: 'vmove.delay', mp: 1 }).state;
    // The VCA change and the Delay were each that member's one expenditure; c is still to act.
    expect(refusal(engine, s, { type: 'platoon.act', vehicle: 'b' })).toMatch(/expenditure this Impulse/);
    r = go(engine, s, { type: 'platoon.impulseEnd' });
    expect(ofType(r.events, 'asl.platoon.impulse')).toEqual([expect.objectContaining({ impulse: 3, mp: 1, entered: [] })]);
    s = r.state;
    expect(['a', 'b', 'c'].map((v) => spentOf(s, v))).toEqual([3, 3, 3]);
    expect(s.pieces['a']!.tags['vca']).toBe(1);
    // The platoon's MPh ends: Non-Stopped, the members are in Motion; the record is gone.
    s = go(engine, s, { type: 'platoon.end' }).state;
    expect(platoonMoveState({ state: s } as never)).toBeUndefined();
    expect(moveState(engine.env(s))).toBeFalsy();
    for (const v of ['a', 'b', 'c']) expect(s.pieces[v]!.tags['motion']).toBe(true);
    expect(s.pieces['c']!.tags['movingTarget']).toBe(true);
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(s.ext['asl.platoonMove']).toBeUndefined();
    // Still a platoon: its members move with it.
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'platoon.move')).toBe(true);
  });
});

describe('ASLRB D14.21 requirements, D14.31 MP, ESB and Minimum Move', () => {
  const started = (engine: Engine, state: GameState, members = ['a', 'b', 'c']) => {
    let s = go(engine, state, { type: 'platoon.move', platoon: 'p1' }).state;
    for (const v of members) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      if (v === members[members.length - 1]) engine.forceDice(2, 3);
      s = go(engine, s, { type: 'vmove.start', vehicle: v }).state;
    }
    return s;
  };

  it('a step that leaves a member out of reach of the others by the Impulse\'s end is refused with the reason; a Stop the others could not match too; End Impulse while unmet', () => {
    const { engine, state } = platoonGame();
    let s = started(engine, state);
    // a goes north first: b and c can still follow, so it is allowed.
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    expect(refusal(engine, s, { type: 'move.step', to: 'uE3' })).toBeNull();
    // A second hex for a in this Impulse is no option at all: one expenditure.
    s = go(engine, s, { type: 'move.step', to: 'uE3' }).state;
    // b may not stop: a has entered a hex Non-Stopped and stays so this Impulse (D14.21 shared status).
    s = go(engine, s, { type: 'platoon.act', vehicle: 'b' }).state;
    expect(refusal(engine, s, { type: 'vmove.stop' })).toMatch(/Stopped\/Non-Stopped status.*D14\.21/);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.stop')).toBe(false);
    // b does nothing; with c's step only, b and c would end apart from a? No: c follows to uE5 next to b; but a in uE3 has
    // nobody adjacent. End Impulse is refused, naming the rule.
    expect(refusal(engine, s, { type: 'platoon.impulseEnd' })).toMatch(/not adjacent.*D14\.21/);
    s = go(engine, s, { type: 'move.step', to: 'uE4' }).state;
    s = go(engine, s, { type: 'platoon.act', vehicle: 'c' }).state;
    // c may not turn instead of following: b in uE4 and a in uE3 are fine, but c in uE6 would be alone.
    expect(refusal(engine, s, { type: 'vmove.turn', vca: 1 })).toMatch(/close up.*D14\.21/);
    const r = go(engine, s, { type: 'move.step', to: 'uE5' });
    expect(ofType(r.events, 'asl.platoon.impulse')).toEqual([expect.objectContaining({ impulse: 2 })]);
  });

  it('no expenditure any member lacks the MP for (D14.31); no ESB; no Minimum Move', () => {
    const { engine, state } = platoonGame({ pieces: [tank('a', 'uE4'), tank('b', 'uE5'), { ...tank('c', 'uE6'), def: 'ru.T34M43' }], terrain: { uE3: { terrain: 'brush' } } });
    let s = started(engine, state);
    // a Delays 14 MP: an Impulse of 14 that every member can pay (a and b have 16 left, c 15).
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'vmove.esb')).toBe(false);
    expect(refusal(engine, s, { type: 'vmove.esb', mp: 1 })).toMatch(/Platoon Movement.*D14\.21/);
    s = go(engine, s, { type: 'vmove.delay', mp: 14 }).state;
    s = go(engine, s, { type: 'platoon.impulseEnd' }).state;
    expect(['a', 'b', 'c'].map((v) => spentOf(s, v))).toEqual([15, 15, 15]);
    // a has 2 MP left, c only 1: a's step into the brush (2 MP) is refused for c.
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    expect(refusal(engine, s, { type: 'move.step', to: 'uE3' })).toMatch(/^c has only 1 MP left.*D14\.31/);
    // No Minimum Move for a member (D14.21), whatever the hex would cost.
    const ms = moveState(engine.env(s))!;
    expect(engine.env(s).query('vehicle.minimumMove', { ms, to: 'uE3', cost: 99 }, true)).toBe(false);
  });
});

describe('ASLRB D14.21, D2.3 a Bypass step is a member\'s expenditure like any other', () => {
  it('a member may not Bypass Non-Stopped after another has Stopped this Impulse; the platoon still Stops and moves again next Player Turn', () => {
    const { engine, state } = platoonGame({ terrain: { uE3: { terrain: 'woods' }, uD3: { terrain: 'woods' }, uF3: { terrain: 'woods' } } });
    let s = go(engine, state, { type: 'platoon.move', platoon: 'p1' }).state;
    for (const v of ['a', 'b', 'c']) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      if (v === 'c') engine.forceDice(2, 3);
      s = go(engine, s, { type: 'vmove.start', vehicle: v }).state;
    }
    // b Stops first: the others can still Stop this Impulse.
    s = go(engine, s, { type: 'platoon.act', vehicle: 'b' }).state;
    s = go(engine, s, { type: 'vmove.stop' }).state;
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    const ms = moveState(engine.env(s))!;
    const bypass = engine.env(s).query('move.bypassSteps', { ms }, []);
    expect(bypass.length).toBeGreaterThan(0);
    // Any step Non-Stopped would leave a with another status than b at the Impulse's end: refused, the Bypass as the plain step.
    for (const b of bypass) expect(refusal(engine, s, { type: 'move.step', to: b.to, bypass: b.bypass })).toMatch(/Stopped\/Non-Stopped status.*D14\.21/);
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'move.step')).toBe(false);
    s = go(engine, s, { type: 'vmove.stop' }).state;
    s = go(engine, s, { type: 'platoon.act', vehicle: 'c' }).state;
    s = go(engine, s, { type: 'vmove.stop' }).state;
    s = go(engine, s, { type: 'platoon.end' }).state;
    expect(platoonMoveState({ state: s } as never)).toBeUndefined();
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'platoon.move')).toBe(true);
  });
});

describe('ASLRB D14.21 one Bog DR for the platoon, D14.22 the last member alone', () => {
  it('two members enter woods in one Impulse: one Bog DR at its end, each with its own DRM; both would bog and Random Selection bogs one; the other goes on alone this MPh', () => {
    const { engine, state } = platoonGame({ pieces: [tank('a', 'uE5'), tank('b', 'uE6')], members: ['a', 'b'], terrain: { uE4: { terrain: 'woods' }, uE5: { terrain: 'woods' } } });
    let s = go(engine, state, { type: 'platoon.move', platoon: 'p1' }).state;
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    s = go(engine, s, { type: 'vmove.start', vehicle: 'a' }).state;
    s = go(engine, s, { type: 'platoon.act', vehicle: 'b' }).state;
    engine.forceDice(1, 1);
    s = go(engine, s, { type: 'vmove.start', vehicle: 'b' }).state;
    // Into the woods at half MP (+3 Bog DRM each, low ground pressure): the checks wait.
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    let r = go(engine, s, { type: 'move.step', to: 'uE4' });
    expect(r.events.some((e) => e.type === 'sk3.vehicle.bog')).toBe(false);
    s = go(engine, r.state, { type: 'platoon.act', vehicle: 'b' }).state;
    // Final DR 13 for both; Random Selection: a 6, b 2.
    engine.forceDice(5, 5, 6, 2);
    r = go(engine, s, { type: 'move.step', to: 'uE5' });
    const check = ofType(r.events, 'asl.platoon.check');
    expect(check).toEqual([expect.objectContaining({ kind: 'bog', hit: ['a'], members: [expect.objectContaining({ vehicle: 'a', drm: 3, final: 13 }), expect.objectContaining({ vehicle: 'b', drm: 3, final: 13 })] })]);
    s = r.state;
    expect(s.pieces['a']!.tags['bog']).toBe('bogged');
    expect(s.pieces['b']!.tags['bog']).toBeUndefined();
    // The Impulse cost the woods' half MP (8.5) for both; a, Immobile, is out; b goes on alone (no Impulses).
    expect(platoonMoveState(engine.env(s))).toBeUndefined();
    const ms = moveState(engine.env(s))!;
    expect(ms.units).toEqual(['b']);
    expect(ms.spent['b']).toBe(9.5);
    expect(s.pieces['a']!.tags['moved']).toBe(true);
    s = go(engine, s, { type: 'vmove.stop' }).state;
    s = go(engine, s, { type: 'vmove.end' }).state;
    expect(moveState(engine.env(s))).toBeFalsy();
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(s.pieces['a']!.tags['bog']).toBe('bogged');
  });
});

describe('ASLRB D14.32 First Fire at the end of each Impulse, A8.1 EXC', () => {
  it('no Defensive First Fire between the members\' expenditures; a window per member at the Impulse\'s end; a DEFENDER unit\'s attacks count against all members together (D14.22 EX 2)', () => {
    const pieces = [tank('a', 'uE4', { ce: true }), tank('b', 'uE5', { ce: true }), tank('c', 'uE6', { ce: true })];
    const { engine, state } = platoonGame({ pieces });
    // A German squad beside the column, on the east.
    const g = { ...state.pieces['g']!, loc: { kind: 'hex' as const, hex: 'uG5' } };
    let s: GameState = { ...state, pieces: { ...state.pieces, g } };
    s = go(engine, s, { type: 'platoon.move', platoon: 'p1' }).state;
    s = act(engine, s, { type: 'platoon.act', vehicle: 'a' } as never).state;
    s = act(engine, s, { type: 'vmove.start', vehicle: 'a' } as never).state;
    // a's start: no First Fire offered yet.
    expect(engine.currentDecision(s)?.kind).toBe('phase');
    s = act(engine, s, { type: 'platoon.act', vehicle: 'b' } as never).state;
    s = act(engine, s, { type: 'vmove.start', vehicle: 'b' } as never).state;
    s = act(engine, s, { type: 'platoon.act', vehicle: 'c' } as never).state;
    engine.forceDice(1, 1);
    s = act(engine, s, { type: 'vmove.start', vehicle: 'c' } as never).state;
    // The Impulse is over: the DEFENDER's window at a.
    const d = engine.currentDecision(s)!;
    expect(d.kind).toBe('firstFire');
    expect(d.data?.['units']).toEqual(['a']);
    // The squad fires at a (1 MP Impulse: its one attack).
    const shot = engine.legalActions(s, 'ge').find((x) => x.type === 'defFire' && (x['decl'] as { units: string[] }).units.includes('g'));
    expect(shot).toBeTruthy();
    engine.forceDice(6, 6);
    s = act(engine, s, shot as never).state;
    // b's and c's windows: the squad is never offered again, having fired on the Impulse's one MP.
    while (engine.currentDecision(s)?.kind === 'firstFire') {
      expect(engine.legalActions(s, 'ge').some((x) => x.type === 'defFire' && (x['decl'] as { units: string[] }).units.includes('g'))).toBe(false);
      s = act(engine, s, { type: 'defPass' } as never).state;
    }
    expect(engine.currentDecision(s)!.kind).toBe('phase');
    expect(platoonMoveState(engine.env(s))?.impulse).toBe(2);
  });
});

describe('ASLRB D14.32 the Impulse\'s movers are one stack: one opportunity at all of them', () => {
  it('the DEFENDER picks the member to fire at in any order, and one pass ends First Fire at the whole Impulse; the platoon moves on and next Player Turn all move and fire again', () => {
    const pieces = [tank('a', 'uE4', { ce: true }), tank('b', 'uE5', { ce: true }), tank('c', 'uE6', { ce: true })];
    const { engine, state } = platoonGame({ pieces });
    const g = { ...state.pieces['g']!, loc: { kind: 'hex' as const, hex: 'uG5' } };
    let s: GameState = { ...state, pieces: { ...state.pieces, g } };
    s = go(engine, s, { type: 'platoon.move', platoon: 'p1' }).state;
    for (const v of ['a', 'b', 'c']) {
      s = act(engine, s, { type: 'platoon.act', vehicle: v } as never).state;
      if (v === 'c') engine.forceDice(1, 1);
      s = act(engine, s, { type: 'vmove.start', vehicle: v } as never).state;
    }
    // The Impulse is over: the first window is a's, and the DEFENDER may turn to b's or c's instead.
    expect(engine.currentDecision(s)?.data?.['units']).toEqual(['a']);
    expect(engine.legalActions(s, 'ge').filter((x) => x.type === 'platoon.window').map((x) => x['vehicle'])).toEqual(['b', 'c']);
    expect(engine.legalActions(s, 'ge').some((x) => x.type === 'platoon.pass')).toBe(true);
    s = act(engine, s, { type: 'platoon.window', vehicle: 'c' } as never).state;
    expect(engine.currentDecision(s)?.data?.['units']).toEqual(['c']);
    // Not back to the window it left (a run of switches ends); b is still open.
    expect(engine.legalActions(s, 'ge').filter((x) => x.type === 'platoon.window').map((x) => x['vehicle'])).toEqual(['b']);
    expect(engine.legalActions(s, 'ge').some((x) => x.type === 'defFire' && (x['decl'] as { units: string[] }).units.includes('g'))).toBe(true);
    // One pass for the whole Impulse: c's, a's and b's windows offer nothing more; the ATTACKER has the next Impulse.
    const passed = act(engine, s, { type: 'platoon.pass' } as never);
    s = passed.state;
    expect(engine.currentDecision(s)?.kind).toBe('phase');
    expect(engine.currentDecision(s)?.owner).toBe('ru');
    const st = platoonMoveState(engine.env(s))!;
    expect(st.impulse).toBe(2);
    expect(st.dffPassed).toBeUndefined();
    expect(st.dff).toBeUndefined();
    // Impulse 2: the DEFENDER's windows open again (a new opportunity).
    for (const [v, to] of [['a', 'uE3'], ['b', 'uE4'], ['c', 'uE5']] as const) {
      s = act(engine, s, { type: 'platoon.act', vehicle: v } as never).state;
      s = act(engine, s, { type: 'move.step', to } as never).state;
    }
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    expect(engine.legalActions(s, 'ge').some((x) => x.type === 'platoon.pass')).toBe(true);
    s = act(engine, s, { type: 'platoon.pass' } as never).state;
    s = go(engine, s, { type: 'platoon.end' }).state;
    expect(platoonMoveState(engine.env(s))).toBeUndefined();
    // Into the next Player Turn: nothing left over, the members move again.
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'platoon.move')).toBe(true);
  });

  it('a minefield entered attacks a member once, though the DEFENDER leaves its window and comes back to it (B28.41)', () => {
    const fortModule: RuleModule = {
      id: 'test.platoonMines',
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
    const pieces = [tank('a', 'uE5', { ce: true }), tank('b', 'uD5', { ce: true }), { id: 'g', def: 'ge.467', side: 'ge', hex: 'uG4' } as PieceSpec];
    const { engine, state } = makeEngine({ board: 'u', terrain: MAP, scenario: RU_FIRST, modules: [...ASL, fortModule], startPhase: 'MPh', pieces });
    let s: GameState = { ...state, ext: { ...state.ext, [PLATOONS_EXT]: { next: 2, list: { p1: { id: 'p1', side: 'ru', members: ['a', 'b'] } } } } };
    s = act(engine, s, { type: 'test.fortPlace', counters: [{ kind: 'mines', hex: 'uE4', hidden: false, mines: { ap: 6, at: 2, known: true } }] } as never).state;
    s = go(engine, s, { type: 'platoon.move', platoon: 'p1' }).state;
    for (const v of ['a', 'b']) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      if (v === 'b') engine.forceDice(2, 3);
      s = go(engine, s, { type: 'vmove.start', vehicle: v }).state;
    }
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    // The entry attack waits for the Impulse's end (Q&A [K33] to A12.33, D14.3 & E1.16).
    const ra = act(engine, s, { type: 'move.step', to: 'uE4' } as never);
    expect(ofType(ra.events, 'asl.mines.vehicle')).toEqual([]);
    s = ra.state;
    s = act(engine, s, { type: 'platoon.act', vehicle: 'b' } as never).state;
    // No A-T mine on a (the dr 6 against an A-T factor of 2, B28.51), only the A-P attack's DR.
    engine.forceDice(6, 6, 6, 6, 6, 6);
    let r = act(engine, s, { type: 'move.step', to: 'uD4' } as never);
    const mineDrs = (evs: readonly GameEvent[]) => evs.filter((e) => e.type === 'dice.rolled' && /^Minefield attack on a /.test((e.payload as { label: string }).label));
    let attacks = mineDrs(r.events);
    expect(attacks).toHaveLength(1);
    s = r.state;
    // a's window (the minefield's) is open; the DEFENDER turns to b's, then comes back to a's after it.
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', data: { units: ['a'] } });
    r = act(engine, s, { type: 'platoon.window', vehicle: 'b' } as never);
    s = r.state;
    expect(engine.currentDecision(s)?.data?.['units']).toEqual(['b']);
    r = act(engine, s, { type: 'defPass' } as never);
    attacks = mineDrs(r.events);
    s = r.state;
    if (engine.currentDecision(s)?.kind === 'firstFire') expect(engine.currentDecision(s)?.data?.['units']).toEqual(['a']);
    expect(attacks).toEqual([]);
    s = passWindows(engine, s);
    expect(platoonMoveState(engine.env(s))?.impulse).toBe(3);
  });
});

describe('ASLRB D14.211 the platoon\'s one Motion attempt', () => {
  it('a panzer starts in the LOS of a T-34 platoon: one dr with a +2 drm for both, one Mechanical Reliability DR, each turns in its turn; next Player Turn they may move', () => {
    const t = (id: string, hex: string): PieceSpec => ({ id, def: 'ru.T34M41', side: 'ru', hex, tags: { vca: 3, ca: 3 } }) as PieceSpec;
    const { engine, state } = makeEngine({ pieces: [t('a', 'yM4'), t('b', 'yL4'), { id: 'pziv', def: 'ge.pzivf2', side: 'ge', hex: 'yM9', tags: { vca: 0, ca: 0 } } as PieceSpec], scenario: { ...RU_FIRST, firstSide: 'ge' }, modules: ASL, startPhase: 'MPh', terrain: { yM8: { terrain: 'open' }, yM7: { terrain: 'open' }, yM6: { terrain: 'open' }, yM5: { terrain: 'open' } } });
    let s: GameState = { ...state, ext: { ...state.ext, [PLATOONS_EXT]: { next: 2, list: { p1: { id: 'p1', side: 'ru', members: ['a', 'b'] } } } } };
    // The panzer's start MP and two hexes in their LOS: 3 MP, what a dr 1 + 2 (two AFV in the platoon) needs.
    s = act(engine, s, { type: 'vmove.start', vehicle: 'pziv' } as never).state;
    for (const to of ['yM8', 'yM7']) {
      s = act(engine, s, { type: 'defPass' } as never).state;
      s = act(engine, s, { type: 'move.step', to } as never).state;
    }
    expect(engine.currentDecision(s)!.kind).toBe('firstFire');
    engine.forceDice(1, 2, 3);
    const r = act(engine, s, { type: 'defMotion', vehicle: 'a' } as never);
    expect(ofType(r.events, 'sk3.vehicle.motionAttempt').map((e) => [e['vehicle'], e['drm']])).toEqual([['a', 2], ['b', 2]]);
    expect(r.events.filter((e) => e.type === 'dice.rolled')).toHaveLength(2);
    expect(ofType(r.events, 'sk3.vehicle.motionAttempt').map((e) => [e['mp'], e['success']])).toEqual([[3, true], [3, true]]);
    const ok = ['a', 'b'];
    for (const v of ok) expect(r.state.pieces[v]!.tags['motion']).toBe(true);
    s = r.state;
    for (const v of ok) {
      expect(engine.currentDecision(s)).toMatchObject({ kind: 'motionFacing', data: expect.objectContaining({ vehicle: v }) });
      s = act(engine, s, { type: 'defMotion.done', vehicle: v } as never).state;
    }
    expect(engine.currentDecision(s)!.kind).toBe('firstFire');
    // One attempt per MPh: neither member may try again.
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'defMotion')).toBe(false);
    s = playTo(engine, s, 'ru', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'platoon.move')).toBe(true);
  });
});

describe('ASLRB D14.22 two left of three close up in the first Impulse one of them enters a new hex', () => {
  const gapGame = () => {
    const { engine, state } = platoonGame({ pieces: [tank('a', 'uE4'), tank('c', 'uE6')], members: ['a', 'c'] });
    const ext = state.ext[PLATOONS_EXT] as { next: number; list: Record<string, object> };
    const s: GameState = { ...state, ext: { ...state.ext, [PLATOONS_EXT]: { ...ext, list: { p1: { ...ext.list['p1'], gap: true } } } } };
    let t = go(engine, s, { type: 'platoon.move', platoon: 'p1' }).state;
    // Impulse 1: both start, entering no hex: apart, yet the Impulse may end.
    for (const v of ['a', 'c']) {
      t = go(engine, t, { type: 'platoon.act', vehicle: v }).state;
      if (v === 'c') engine.forceDice(2, 3);
      t = go(engine, t, { type: 'vmove.start', vehicle: v }).state;
    }
    expect(platoonMoveState(engine.env(t))!.impulse).toBe(2);
    return { engine, s: t };
  };
  it('the front member may not step away: the other could no longer close up by the Impulse\'s end', () => {
    const { engine, s: s0 } = gapGame();
    const s = go(engine, s0, { type: 'platoon.act', vehicle: 'a' }).state;
    expect(refusal(engine, s, { type: 'move.step', to: 'uE3' })).toMatch(/could not close up \(ASLRB D14.21\)/);
  });
  it('the rear member closes up: the Impulse ends, and at the MPh end the platoon stands without its gap into the next Player Turn', () => {
    const { engine, s: s0 } = gapGame();
    let s = go(engine, s0, { type: 'platoon.act', vehicle: 'c' }).state;
    s = go(engine, s, { type: 'move.step', to: 'uE5' }).state;
    expect(refusal(engine, s, { type: 'platoon.impulseEnd' })).toBeNull();
    s = go(engine, s, { type: 'platoon.impulseEnd' }).state;
    s = go(engine, s, { type: 'platoon.end' }).state;
    expect(platoonMoveState(engine.env(s))).toBeFalsy();
    s = playTo(engine, s, 'ru', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect((s.ext[PLATOONS_EXT] as { list: Record<string, object> }).list['p1']).toEqual({ id: 'p1', side: 'ru', members: ['a', 'c'] });
  });
});

describe('ASLRB D14.211 the trigger counts only in the LOS of a member it may trigger (Q&A to D2.401 & D14.2)', () => {
  it('a member that saw the panzer when the Player Turn began adds nothing: the 1 MP in the other\'s LOS is the number, and dr 1 +2 fails', () => {
    const t = (id: string, hex: string): PieceSpec => ({ id, def: 'ru.T34M41', side: 'ru', hex, tags: { vca: 3, ca: 3 } }) as PieceSpec;
    const open = Object.fromEntries(['yM8', 'yM7', 'yM6', 'yM5'].map((h) => [h, { terrain: 'open' }]));
    // Woods in yL6/yL7 hide yM9 and yM8 from yL5; yM4 sees the whole column.
    const { engine, state } = makeEngine({ pieces: [t('a', 'yM4'), t('b', 'yL5'), { id: 'pziv', def: 'ge.pzivf2', side: 'ge', hex: 'yM9', tags: { vca: 0, ca: 0 } } as PieceSpec], scenario: { ...RU_FIRST, firstSide: 'ge' }, modules: ASL, startPhase: 'MPh', terrain: { ...open, yL6: { terrain: 'woods' }, yL7: { terrain: 'woods' } } });
    let s: GameState = { ...state, ext: { ...state.ext, [PLATOONS_EXT]: { next: 2, list: { p1: { id: 'p1', side: 'ru', members: ['a', 'b'] } } }, 'sk3.losStart': { a: ['pziv'] } } };
    s = act(engine, s, { type: 'vmove.start', vehicle: 'pziv' } as never).state;
    for (const to of ['yM8', 'yM7']) {
      while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' } as never).state;
      s = act(engine, s, { type: 'move.step', to } as never).state;
    }
    expect(engine.currentDecision(s)!.kind).toBe('firstFire');
    // a may still ask: b, which did not see the panzer, is the trigger (Q&A: "A").
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'defMotion' && x['vehicle'] === 'a')).toBe(true);
    engine.forceDice(1);
    const r = act(engine, s, { type: 'defMotion', vehicle: 'a' } as never);
    expect(ofType(r.events, 'sk3.vehicle.motionAttempt').map((e) => [e['vehicle'], e['mp'], e['drm'], e['success']])).toEqual([['a', 1, 2, false], ['b', 1, 2, false]]);
    for (const v of ['a', 'b']) expect(r.state.pieces[v]!.tags['motion']).toBeUndefined();
  });
});

describe('ASLRB D14.32 Bounding First Fire only at the end of an Impulse', () => {
  it('a member may fire before any member\'s expenditure of the next Impulse, not after one', () => {
    const { engine, state } = platoonGame({ pieces: [tank('a', 'uE4'), tank('b', 'uE5')], members: ['a', 'b'] });
    const g = { ...state.pieces['g']!, loc: { kind: 'hex' as const, hex: 'uE1' } };
    let s = go(engine, { ...state, pieces: { ...state.pieces, g } }, { type: 'platoon.move', platoon: 'p1' }).state;
    for (const v of ['a', 'b']) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      if (v === 'b') engine.forceDice(2, 3);
      s = go(engine, s, { type: 'vmove.start', vehicle: v }).state;
    }
    for (const v of ['a', 'b']) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      s = go(engine, s, { type: 'move.step', to: v === 'a' ? 'uE3' : 'uE4' }).state;
    }
    // Impulse 3 begins: a takes up its turn and may fire at the squad.
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'vmove.bff')).toBe(true);
    // b moves first: a's shot would come in the middle of the Impulse.
    s = go(engine, s, { type: 'platoon.act', vehicle: 'b' }).state;
    s = go(engine, s, { type: 'vmove.turn', vca: 1 }).state;
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'vmove.bff')).toBe(false);
  });
});

describe('ASLRB D14.33 Armored Assault with a platoon', () => {
  it('Infantry beneath a member Armored Assault only with the platoon; it follows the member into each hex, paying its own MF; next Player Turn all move again', () => {
    const { engine, state } = platoonGame({ pieces: [tank('a', 'uE4'), tank('b', 'uE5'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE4' } as PieceSpec], members: ['a', 'b'] });
    let s = state;
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'move.armoredAssault' && x['vehicle'] === 'a')).toBe(false);
    expect(refusal(engine, s, { type: 'platoon.move', platoon: 'p1', aa: { vehicle: 'b', units: ['r'] } })).toMatch(/beneath/);
    s = go(engine, s, { type: 'platoon.move', platoon: 'p1', aa: { vehicle: 'a', units: ['r'] } }).state;
    for (const v of ['a', 'b']) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      if (v === 'b') engine.forceDice(2, 3);
      s = go(engine, s, { type: 'vmove.start', vehicle: v }).state;
    }
    for (const [v, to] of [['a', 'uE3'], ['b', 'uE4']] as const) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      s = go(engine, s, { type: 'move.step', to }).state;
    }
    expect(s.pieces['r']!.loc).toMatchObject({ hex: 'uE3' });
    s = go(engine, s, { type: 'platoon.end' }).state;
    expect(moveState(engine.env(s))).toBeFalsy();
    expect(s.pieces['r']!.tags['moved']).toBe(true);
    s = playTo(engine, s, 'ru', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'platoon.move')).toBe(true);
  });
});

describe('ASLRB D14.333 with A4.5 and A4.61: the platoon\'s Armored Assault Infantry Double Time or Assault Move', () => {
  const bed = () => platoonGame({ pieces: [tank('a', 'uE4'), tank('b', 'uE5'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE4' } as PieceSpec], members: ['a', 'b'] });
  const aaOf = (s: GameState) => platoonMoveState({ state: s } as never)!.vms['a']!.armoredAssault!;
  const startBoth = (engine: Engine, s0: GameState) => {
    let s = s0;
    for (const v of ['a', 'b']) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      if (v === 'b') engine.forceDice(2, 3);
      s = go(engine, s, { type: 'vmove.start', vehicle: v }).state;
    }
    return s;
  };
  const stepBoth = (engine: Engine, s0: GameState, a: string, b: string) => {
    let s = s0;
    for (const [v, to] of [['a', a], ['b', b]] as const) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      s = go(engine, s, { type: 'move.step', to }).state;
    }
    return s;
  };

  it('legal() offers the plain declaration, with Double Time and with Assault Movement, never both', () => {
    const { engine, state } = bed();
    const offers = engine.legalActions(state, 'ru').filter((x) => x.type === 'platoon.move' && x['aa']).map((x) => x['aa']);
    expect(offers).toEqual([{ vehicle: 'a', units: ['r'] }, { vehicle: 'a', units: ['r'], doubleTime: true }, { vehicle: 'a', units: ['r'], assault: true }]);
    expect(refusal(engine, state, { type: 'platoon.move', platoon: 'p1', aa: { vehicle: 'a', units: ['r'], doubleTime: true, assault: true } })).toMatch(/exclusive/);
  });

  it('Double Time: CX at once, six MF for the AFV\'s cap; the platoon moves; next Player Turn the CX is gone and the squad moves with its four MF', () => {
    const { engine, state } = bed();
    let s = go(engine, state, { type: 'platoon.move', platoon: 'p1', aa: { vehicle: 'a', units: ['r'], doubleTime: true } }).state;
    expect(s.pieces['r']!.tags['cx']).toBe(true);
    expect(aaOf(s)).toMatchObject({ doubleTime: true, cap: 6 });
    s = startBoth(engine, s);
    s = stepBoth(engine, s, 'uE3', 'uE4');
    expect(s.pieces['r']!.loc).toMatchObject({ hex: 'uE3' });
    s = go(engine, s, { type: 'platoon.end' }).state;
    expect(s.pieces['r']!.tags['moved']).toBe(true);
    s = playTo(engine, s, 'ge', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.pieces['r']!.tags['cx']).toBeUndefined();
    s = go(engine, s, { type: 'move.start', units: ['r'] }).state;
    expect(moveState(engine.env(s))!.allowance['r']).toBe(4);
  });

  it('Assault Movement: one hex with the member, no farther; next Player Turn the platoon moves again', () => {
    const { engine, state } = bed();
    let s = go(engine, state, { type: 'platoon.move', platoon: 'p1', aa: { vehicle: 'a', units: ['r'], assault: true } }).state;
    expect(aaOf(s)).toMatchObject({ assault: true, cap: 4 });
    s = startBoth(engine, s);
    s = stepBoth(engine, s, 'uE3', 'uE4');
    expect(s.pieces['r']!.loc).toMatchObject({ hex: 'uE3' });
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    expect(refusal(engine, s, { type: 'move.step', to: 'uE2' })).toMatch(/A4\.61/);
    s = go(engine, s, { type: 'platoon.end' }).state;
    expect(moveState(engine.env(s))).toBeFalsy();
    s = playTo(engine, s, 'ru', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'platoon.move')).toBe(true);
  });
});

describe('ASLRB D14.21 a Stall stops the platoon', () => {
  it('the start\'s one Mechanical Reliability DR of 11 (Russian Note M): every member Stopped, one Delay DR, the Impulse costs start MP plus that DR; the platoon may start again next Impulse', () => {
    const { engine, state } = platoonGame({ pieces: [tank('a', 'uE4'), tank('b', 'uE5')], members: ['a', 'b'] });
    let s = go(engine, state, { type: 'platoon.move', platoon: 'p1' }).state;
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    s = go(engine, s, { type: 'vmove.start', vehicle: 'a' }).state;
    s = go(engine, s, { type: 'platoon.act', vehicle: 'b' }).state;
    engine.forceDice(5, 6, 1, 2);
    const r = go(engine, s, { type: 'vmove.start', vehicle: 'b' });
    expect(ofType(r.events, 'asl.platoon.check')).toEqual([expect.objectContaining({ kind: 'stall' })]);
    expect(ofType(r.events, 'asl.platoon.stall')).toEqual([expect.objectContaining({ wasted: 3, mp: 4 })]);
    s = r.state;
    expect(['a', 'b'].map((v) => spentOf(s, v))).toEqual([4, 4]);
    for (const v of ['a', 'b']) expect(platoonMoveState(engine.env(s))!.vms[v]!.vehicle).toMatchObject({ stopped: true });
    // Impulse 2: both may start again.
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    expect(refusal(engine, s, { type: 'vmove.start', vehicle: 'a' })).toBeNull();
  });
});

describe('ASLRB A9.222 a Fire Lane laid at a platoon\'s Impulse end', () => {
  it('attacks the members in its Locations whose window has passed, each with its own DR', () => {
    const pieces = [tank('a', 'uK10', { ce: true }), tank('b', 'uK9', { ce: true }), tank('c', 'uK8', { ce: true }), { id: 'mg', def: 'ge.MMG', side: 'ge', heldBy: 'g' } as PieceSpec];
    const { engine, state } = platoonGame({ pieces, terrain: Object.fromEntries([5, 6, 7, 8, 9, 10].map((n) => [`uK${n}`, { terrain: 'open' }])) });
    const g = { ...state.pieces['g']!, loc: { kind: 'hex' as const, hex: 'uK5' } };
    let s: GameState = { ...state, pieces: { ...state.pieces, g } };
    s = act(engine, s, { type: 'platoon.move', platoon: 'p1' } as never).state;
    for (const v of ['a', 'b', 'c']) {
      s = act(engine, s, { type: 'platoon.act', vehicle: v } as never).state;
      if (v === 'c') engine.forceDice(2, 3);
      s = act(engine, s, { type: 'vmove.start', vehicle: v } as never).state;
    }
    // Windows in turn: a (uK10), b (uK9), then c (uK8), where the MMG fires and lays a lane to uK10.
    for (let i = 0; i < 2; i++) s = act(engine, s, { type: 'defPass' } as never).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire' });
    expect(moveState(engine.env(s))!.units).toEqual(['c']);
    engine.forceDice(4, 5, 6);
    s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['mg'], target: 'uK8', fireLane: ['mg'] } } as never).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'fireLane' });
    engine.forceDice(4, 5, 4, 5);
    const r = act(engine, s, { type: 'fireLane.place', mg: 'mg', grain: 'hex', to: 'uK10' } as never);
    const lanes = r.events.filter((e) => e.type === 'sk1.fire.attack').map((e) => (e.payload as { attack: { target: string; targets?: string[] } }).attack);
    expect(lanes.map((x) => x.target).sort()).toEqual(['uK10', 'uK9']);
  });
});

describe('ASLRB D2.17 a Stopped platoon ends its MPh in Delay', () => {
  it('ending the move while Stopped spends the MP left as a last Impulse of Delay: the DEFENDER gets its windows; the members stay Stopped, no Motion', () => {
    const { engine, state } = platoonGame({ pieces: [tank('a', 'uE4'), tank('b', 'uE5')], members: ['a', 'b'] });
    const g = { ...state.pieces['g']!, loc: { kind: 'hex' as const, hex: 'uG4' } };
    let s = act(engine, { ...state, pieces: { ...state.pieces, g } }, { type: 'platoon.move', platoon: 'p1' } as never).state;
    const r = act(engine, s, { type: 'platoon.end' } as never);
    expect(ofType(r.events, 'asl.platoon.finalDelay')).toEqual([expect.objectContaining({ mp: 17 })]);
    s = r.state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    s = passWindows(engine, s);
    expect(platoonMoveState(engine.env(s))).toBeUndefined();
    for (const v of ['a', 'b']) {
      expect(s.pieces[v]!.tags['motion']).toBeUndefined();
      expect(s.pieces[v]!.tags['moved']).toBe(true);
    }
    s = playTo(engine, s, 'ru', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
  });
});

describe('ASLRB D14.33 the Armored Assault Infantry\'s own Impulse', () => {
  it('the k-th attack of an Impulse affects only Infantry that spent k MF in it (the D14.33 EX); none when their AFV only turned; a VCA change is one hexside an Impulse', () => {
    const pieces = [tank('a', 'uE5'), tank('b', 'uE4'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE5' } as PieceSpec, { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'g' } as PieceSpec, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uG5' } as PieceSpec];
    const { engine, state } = platoonGame({ pieces, members: ['a', 'b'] });
    const g = { ...state.pieces['g']!, loc: { kind: 'hex' as const, hex: 'uG4' } };
    let s = go(engine, { ...state, pieces: { ...state.pieces, g } }, { type: 'platoon.move', platoon: 'p1', aa: { vehicle: 'a', units: ['r'] } }).state;
    for (const v of ['a', 'b']) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      if (v === 'b') engine.forceDice(2, 3);
      s = go(engine, s, { type: 'vmove.start', vehicle: v }).state;
    }
    // Impulse 2: a enters uE4 with the squad (1 MF); b Delays 2 MP: the Impulse costs 2 MP, the squad's 1 MF.
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    s = go(engine, s, { type: 'move.step', to: 'uE4' }).state;
    s = go(engine, s, { type: 'platoon.act', vehicle: 'b' }).state;
    s = act(engine, s, { type: 'vmove.delay', mp: 2 } as never).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(moveState(engine.env(s))!.units).toEqual(['a']);
    const mmgShot = (st: GameState) => engine.legalActions(st, 'ge').find((x) => { const d = x['decl'] as { sw: string[]; target: string; snap?: unknown; fireLane?: unknown }; return x.type === 'defFire' && d.sw.includes('mmg') && d.target === 'uE4' && !d.snap && !d.fireLane; });
    // The units each attack's result is resolved against.
    const targetsOf = (r: { events: readonly GameEvent[] }) => ofType(r.events, 'sk1.fire.result').map((e) => e['unit'] as string);
    // The squad and its MMG: the first attack (on the first MP) may hit the Russian squad; the MMG keeps its ROF (colored 1).
    engine.forceDice(1, 6);
    let r = act(engine, s, mmgShot(s) as never);
    expect(targetsOf(r)).toContain('r');
    s = r.state;
    // The German squad's and MMG's second attack (Subsequent First Fire) is on the second MP: the Russian unit spent only 1 MF.
    engine.forceDice(3, 6);
    r = act(engine, s, mmgShot(s) as never);
    expect(targetsOf(r)).not.toContain('r');
    s = passWindows(engine, r.state);
    // Impulse 3: a turns one hexside (no more), the squad spends no MF; b Delays.
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    expect(refusal(engine, s, { type: 'vmove.turn', vca: 2 })).toMatch(/one hexside.*D14\.31/i);
    s = go(engine, s, { type: 'vmove.turn', vca: 1 }).state;
    s = go(engine, s, { type: 'platoon.act', vehicle: 'b' }).state;
    s = act(engine, s, { type: 'vmove.delay', mp: 1 } as never).state;
    expect(moveState(engine.env(s))!.units).toEqual(['a']);
    // A fresh German squad fires: the Russian unit spent no MF this Impulse.
    const shot = engine.legalActions(s, 'ge').find((x) => x.type === 'defFire' && (x['decl'] as { units: string[] }).units.includes('g2') && Object.keys(x['decl'] as object).length === 3)!;
    engine.forceDice(6, 6);
    r = act(engine, s, shot as never);
    expect(targetsOf(r)).not.toContain('r');
  });
});

describe('ASLRB D14.331 breaking off', () => {
  const aaGame = () => {
    const { engine, state } = platoonGame({ pieces: [tank('a', 'uE5'), tank('b', 'uE4'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE5' } as PieceSpec], members: ['a', 'b'] });
    let s = go(engine, state, { type: 'platoon.move', platoon: 'p1', aa: { vehicle: 'a', units: ['r'] } }).state;
    for (const v of ['a', 'b']) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      if (v === 'b') engine.forceDice(2, 3);
      s = go(engine, s, { type: 'vmove.start', vehicle: v }).state;
    }
    return { engine, s };
  };

  it('"or vice versa": the squad breaks off and finishes its MPh first while the platoon waits; then the platoon moves on', () => {
    const { engine, s: s0 } = aaGame();
    let s = go(engine, s0, { type: 'platoon.act', vehicle: 'a' }).state;
    const r = go(engine, s, { type: 'move.armoredAssault.leave', units: ['r'], wait: true, postpone: 'vehicles' });
    // One announcement: the Infantry move first and the AFV waits (not also "move on alone after it").
    expect(ofType(r.events, 'asl.armoredAssault')).toEqual([expect.objectContaining({ kind: 'postpone', units: ['r'] })]);
    s = r.state;
    expect(moveState(engine.env(s))!.units).toEqual(['r']);
    expect(refusal(engine, s, { type: 'platoon.act', vehicle: 'a' })).toMatch(/D14\.331/);
    expect(refusal(engine, s, { type: 'platoon.impulseEnd' })).toMatch(/D14\.331/);
    s = go(engine, s, { type: 'move.step', to: 'uD5' }).state;
    s = go(engine, s, { type: 'move.end' }).state;
    expect(s.pieces['r']!.tags['moved']).toBe(true);
    expect(moveState(engine.env(s))).toBeFalsy();
    // The platoon goes on: a was put back to make its expenditure.
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    s = go(engine, s, { type: 'move.step', to: 'uE4' }).state;
    s = go(engine, s, { type: 'platoon.act', vehicle: 'b' }).state;
    s = go(engine, s, { type: 'move.step', to: 'uE3' }).state;
    expect(s.pieces['a']!.loc).toMatchObject({ hex: 'uE4' });
    s = go(engine, s, { type: 'platoon.end' }).state;
    s = playTo(engine, s, 'ru', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
  });

  it('the squad breaks off to go on after the AFV: it waits until the platoon\'s MPh is over (D14.331 EXC), then moves', () => {
    const { engine, s: s0 } = aaGame();
    let s = go(engine, s0, { type: 'platoon.act', vehicle: 'a' }).state;
    s = go(engine, s, { type: 'move.armoredAssault.leave', units: ['r'], wait: true }).state;
    s = go(engine, s, { type: 'move.step', to: 'uE4' }).state;
    // The platoon keeps its Impulses: the squad does not move in between.
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'move.step')).toBe(false);
    s = go(engine, s, { type: 'platoon.act', vehicle: 'b' }).state;
    s = go(engine, s, { type: 'move.step', to: 'uE3' }).state;
    expect(moveState(engine.env(s))).toBeFalsy();
    s = go(engine, s, { type: 'platoon.end' }).state;
    // Now the squad goes on alone from uE5.
    expect(moveState(engine.env(s))!.units).toEqual(['r']);
    s = go(engine, s, { type: 'move.step', to: 'uD5' }).state;
    expect(s.pieces['r']!.loc).toMatchObject({ hex: 'uD5' });
  });
});

describe('Q&A to B23.41, B26.53 & D14.21: Random Selection for the cellar and Wire removal', () => {
  const fortModule: RuleModule = {
    id: 'test.platoonWire',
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
  /** a (uE5) and b (uD5) started; then each enters the hex ahead of it in Impulse 2, the second entry with `dice` forced. */
  function enterBoth(terrain: Record<string, HexTerrainSpec>, dice: number[], wire = false) {
    const pieces = [tank('a', 'uE5'), tank('b', 'uD5'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'uA10' } as PieceSpec];
    const { engine, state } = makeEngine({ board: 'u', terrain: { ...MAP, ...terrain }, scenario: RU_FIRST, modules: [...ASL, fortModule], startPhase: 'MPh', pieces });
    let s: GameState = { ...state, ext: { ...state.ext, [PLATOONS_EXT]: { next: 2, list: { p1: { id: 'p1', side: 'ru', members: ['a', 'b'] } } } } };
    if (wire) s = act(engine, s, { type: 'test.fortPlace', counters: [{ kind: 'wire', hex: 'uE4', hidden: false }, { kind: 'wire', hex: 'uD4', hidden: false }] } as never).state;
    s = go(engine, s, { type: 'platoon.move', platoon: 'p1' }).state;
    for (const v of ['a', 'b']) {
      s = go(engine, s, { type: 'platoon.act', vehicle: v }).state;
      if (v === 'b') engine.forceDice(2, 3);
      s = go(engine, s, { type: 'vmove.start', vehicle: v }).state;
    }
    s = go(engine, s, { type: 'platoon.act', vehicle: 'a' }).state;
    s = go(engine, s, { type: 'move.step', to: 'uE4' }).state;
    s = go(engine, s, { type: 'platoon.act', vehicle: 'b' }).state;
    engine.forceDice(...dice);
    const r = go(engine, s, { type: 'move.step', to: 'uD4' });
    return { engine, r, s: r.state };
  }

  it('two members enter a wooden building\'s two hexes; the one Bog DR\'s colored 6 drops only the member Random Selection picks into the cellar', () => {
    const ssh: HexTerrainSpec = { terrain: 'building-wood', buildingId: 'b1', building: { upper: 0 } } as HexTerrainSpec;
    // Bog DR 1+6 (no Bog); Random Selection: a 2, b 5.
    const { engine, r, s: s1 } = enterBoth({ uE4: ssh, uD4: ssh }, [1, 6, 2, 5]);
    expect(ofType(r.events, 'asl.platoon.check')).toEqual([expect.objectContaining({ kind: 'bog', hit: [] })]);
    expect(ofType(r.events, CELLAR_EVENT)).toEqual([expect.objectContaining({ vehicle: 'b', hex: 'uD4' })]);
    expect(s1.pieces['b']!.loc.kind).toBe('eliminated');
    expect(s1.pieces['a']!.loc).toMatchObject({ kind: 'hex', hex: 'uE4' });
    // No rubble on a colored 6 (B23.41); the platoon is down to a, which finishes alone.
    expect(r.events.some((e) => e.type === 'asl.rubble')).toBe(false);
    let s = s1;
    if (moveState(engine.env(s))) s = go(engine, go(engine, s, { type: 'vmove.stop' }).state, { type: 'vmove.end' }).state;
    s = playTo(engine, s, 'ru', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(s.ext['asl.buildingEntry.pending']).toBeUndefined();
  });

  it('two members enter Wire; the one Bog DR\'s colored 1 removes the Wire of the member Random Selection picks only', () => {
    // Bog DR 3+1 (+2 Wire: no Bog); Random Selection: a 5, b 2.
    const { r, s } = enterBoth({}, [3, 1, 5, 2], true);
    expect(ofType(r.events, 'asl.platoon.check')).toEqual([expect.objectContaining({ kind: 'bog', hit: [] })]);
    const left = fortCounters({ state: s } as never).filter((c) => c.kind === 'wire').map((c) => c.hex);
    expect(left).toEqual(['uD4']);
  });
});

describe('ASLRB D14.3, D5.41 nothing else moves while a platoon moves by Impulses', () => {
  it('a member and a vehicle outside it may not begin a lone move, and none is abandoned, until the platoon\'s move ends; then both are allowed', () => {
    const { engine, state } = platoonGame({ pieces: [tank('a', 'uE4'), tank('b', 'uE5'), tank('c', 'uE6'), tank('x', 'uG8')] });
    let s = go(engine, state, { type: 'platoon.move', platoon: 'p1' }).state;
    expect(refusal(engine, s, { type: 'vmove.begin', vehicle: 'a' })).toMatch(/take it up first \(ASLRB D14\.31\)/);
    expect(refusal(engine, s, { type: 'vmove.begin', vehicle: 'x' })).toMatch(/finish its move first \(ASLRB D14\.3\)/);
    expect(refusal(engine, s, { type: 'vehicle.abandon', vehicle: 'x', destroy: 'wreck' })).toMatch(/D14\.3, D5\.41/);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.begin' || a.type === 'vehicle.abandon')).toBe(false);
    s = go(engine, s, { type: 'platoon.end' }).state;
    expect(platoonMoveState({ state: s } as never)).toBeFalsy();
    expect(refusal(engine, s, { type: 'vmove.begin', vehicle: 'x' })).toBeNull();
  });

  it('"End Impulse" with no member\'s MP expenditure is refused with its reason: the move is ended instead (D14.31, A8.1)', () => {
    const { engine, state } = platoonGame();
    const s = go(engine, state, { type: 'platoon.move', platoon: 'p1' }).state;
    expect(refusal(engine, s, { type: 'platoon.impulseEnd' })).toMatch(/nothing to end; end the platoon's move instead \(ASLRB D14\.31, A8\.1\)/);
  });
});
