import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * D8.1: "After all Passengers/Riders/SW/Guns have been unloaded/unhooked, an unarmed and unarmored immobilized vehicle is
 * flipped over to its Wreck side". It counts for Casualty VP once flipped (Q&A [K33] to A26.221 & D8.1). A bogged truck
 * (not immobilized) and an armed vehicle stay; the Starter Kit has no such flip.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', date: 'June 1942', month: 6, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const COUNTERS_X: Record<string, CounterDef> = {
  'ge.opel': { ...COUNTERS['ge.opel']!, cvp: 1 } as CounterDef,
  'ge.armedHt': { ...COUNTERS['ge.opel']!, id: 'ge.armedHt', mg: { bmg: 3 } } as CounterDef,
};
type Step = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const ev = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const pass = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 8 && engine.currentDecision(t)?.owner === 'ru'; i++) t = play(engine, t, { type: 'defPass' });
  return t;
};
const bed = (pieces: PieceSpec[], modules = ASL) => makeEngine({ board: 'u', scenario: GE_RU, modules, counters: COUNTERS_X, startPhase: 'MPh', pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' }] });
const TRUCK = (tags: PieceSpec['tags'] = { immob: true }): PieceSpec => ({ id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0, ...tags } });
const TOWED: PieceSpec[] = [
  { id: 'crew', def: 'ge.228c', side: 'ge', aboard: 'tr' },
  { id: 'gun', def: 'ge.AT75L', side: 'ge', aboard: 'tr', tags: { ca: 0, limbered: true, inTow: true } },
];

describe('D8.1 an immobilized unarmed truck becomes a wreck', () => {
  it('an immobilized Opel towing a PaK with its crew stays a vehicle until the Gun is unhooked, then flips to a wreck and scores CVP', () => {
    const { engine, state } = bed([...TOWED, TRUCK()]);
    let s = pass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'tr' }));
    expect(s.pieces['tr']!.tags['wreck']).toBeUndefined();
    // The unhook completes once the Defensive First Fire chance on it is passed (C10.12): every event up to then.
    const events: GameEvent[] = [];
    let r = act(engine, s, { type: 'tow.unhook', vehicle: 'tr', ca: 3 });
    events.push(...r.events);
    for (let i = 0; i < 8 && engine.currentDecision(r.state)?.owner === 'ru'; i++) {
      r = act(engine, r.state, { type: 'defPass' });
      events.push(...r.events);
    }
    s = r.state;
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'held', by: 'crew' });
    expect(s.pieces['tr']!.tags['wreck']).toBe(true);
    expect(ev(events, 'sk3.vehicle.wrecked')[0]).toMatchObject({ vehicle: 'tr' });
    expect(ev(events, 'sk1.casualty').find((c) => c['unit'] === 'tr')).toMatchObject({ side: 'ge', vp: 1 });
    // No Crew Survival: an unarmed vehicle has only an Inherent Driver (D5.1).
    expect(Object.values(s.pieces).filter((p) => p.side === 'ge' && p.defId.endsWith('c') && p.id !== 'crew')).toHaveLength(0);
  });

  it('a bogged truck (not immobilized) and an armed one stay vehicles; the Starter Kit has no flip', () => {
    const bogged = bed([TRUCK({ bog: 'bogged' })]);
    expect(play(bogged.engine, bogged.state, { type: 'vmove.begin', vehicle: 'tr' }).pieces['tr']!.tags['wreck']).toBeUndefined();
    const armed = bed([{ ...TRUCK(), def: 'ge.armedHt' }]);
    expect(play(armed.engine, armed.state, { type: 'vmove.begin', vehicle: 'tr' }).pieces['tr']!.tags['wreck']).toBeUndefined();
    const sk = bed([TRUCK()], SK);
    expect(play(sk.engine, sk.state, { type: 'vmove.begin', vehicle: 'tr' }).pieces['tr']!.tags['wreck']).toBeUndefined();
  });

  it('into the next Player Turn the wreck stays and the crew moves its Gun-free self as usual', () => {
    const { engine, state } = bed([{ id: 'sq', def: 'ge.467', side: 'ge', aboard: 'tr' }, TRUCK()]);
    let s = pass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'tr' }));
    s = pass(engine, play(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['sq'] }));
    expect(s.pieces['tr']!.tags['wreck']).toBe(true);
    for (let i = 0; i < 800 && !(s.turn === state.turn + 1 && s.attacker === 'ge' && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = act(engine, s, legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!).state;
    }
    expect(s.pieces['tr']!.tags['wreck']).toBe(true);
    const moved = pass(engine, play(engine, s, { type: 'move.start', units: ['sq'] }, { type: 'move.step', to: 'uQ4' }));
    expect(moved.pieces['sq']!.loc).toMatchObject({ hex: 'uQ4' });
  });
});
