import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * D8.32: "A towed Gun may be unhooked from a bogged/immobilized/Abandoned vehicle with no special penalty for the vehicle's
 * status." An Abandoned SPW 251/1 towing a 7.5cm INF Gun: its crew counter, on foot beside it, unhooks the Gun in its MPh
 * for half its MF (C10.12 rate), the Defensive First Fire chance first (D5.43); crew and Gun are TI that Player Turn.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', date: 'June 1942', month: 6, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const COUNTERS: Record<string, CounterDef> = {
  'ge.spw251': { id: 'ge.spw251', nationality: 'ge', name: 'SPW 251/1', kind: 'vehicle', tracked: false, movementType: 'halftrack', mp: 12, groundPressure: 'normal', unarmored: true, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: { bmg: 3, aamg: 3 }, cs: 6, csPassengersOnly: true, ceDrm: 2, crewMorale: 8, cvp: 0, pp: 13, tow: 3 } as CounterDef,
  'ge.INF75': { id: 'ge.INF75', nationality: 'ge', kind: 'gun', type: 'INF', caliber: 75, barrel: '*', rof: 2, m: 10, targetSize: 'small', mount: 'NT', qsu: false, gunshield: true, ammo: { he: true, ap: false }, repair: 1, removeOnRepair6: true } as CounterDef,
};
type Step = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const ev = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const reason = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const bed = (pieces: PieceSpec[]) =>
  makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, counters: COUNTERS, startPhase: 'MPh', pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' }] });
const HT = (tags: PieceSpec['tags'] = { abandoned: true }): PieceSpec => ({ id: 'ht', def: 'ge.spw251', side: 'ge', hex: 'uQ5', tags: { vca: 0, ...tags } });
const GUN: PieceSpec = { id: 'gun', def: 'ge.INF75', side: 'ge', aboard: 'ht', tags: { ca: 0, limbered: true, inTow: true } };
const CREW = (hex = 'uQ5', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id: 'crew', def: 'ge.228c', side: 'ge', hex, tags });

/** Pass every DEFENDER choice, collecting the events. */
function settle(engine: Engine, r: { state: GameState; events: GameEvent[] }) {
  const events = [...r.events];
  let s = r.state;
  for (let i = 0; i < 8 && engine.currentDecision(s)?.owner === 'ru'; i++) {
    const n = act(engine, s, { type: 'defPass' });
    events.push(...n.events);
    s = n.state;
  }
  return { state: s, events };
}

describe('D8.32 unhooking from an Abandoned vehicle', () => {
  it('the abandoned SPW’s crew counter unhooks the INF Gun for half its MF; crew and Gun TI; next Player Turn the crew moves with the Gun as usual', () => {
    const { engine, state } = bed([HT(), GUN, CREW()]);
    expect(engine.legalActions(state, 'ge').filter((a) => a.type === 'tow.unhookAbandoned')).toEqual([expect.objectContaining({ vehicle: 'ht', crew: 'crew' })]);
    const r = settle(engine, act(engine, state, { type: 'tow.unhookAbandoned', vehicle: 'ht', crew: 'crew', ca: 3 }));
    expect(ev(r.events, 'asl.tow.unhookAbandoned')[0]).toMatchObject({ vehicle: 'ht', crew: 'crew', gun: 'gun', mf: 2 });
    expect(ev(r.events, 'asl.tow')[0]).toMatchObject({ vehicle: 'ht', gun: 'gun', crew: 'crew', hook: false, ok: true, ca: 3 });
    let s = r.state;
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'held', by: 'crew' });
    expect(s.pieces['gun']!.tags['inTow']).toBeUndefined();
    expect(s.pieces['crew']!.tags['ti']).toBe(true);
    expect(s.pieces['ht']!.tags['towUnhook']).toBeUndefined();
    for (let i = 0; i < 800 && !(s.turn === state.turn + 1 && s.attacker === 'ge' && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = act(engine, s, legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!).state;
    }
    expect(s.turn).toBe(state.turn + 1);
    expect(s.pieces['crew']!.tags['ti']).toBeUndefined();
    expect(s.pieces['gun']!.tags['ti']).toBeUndefined();
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'held', by: 'crew' });
  });

  it('refusals: a vehicle not Abandoned (its crew unhooks), a crew elsewhere, a crew that moved, a pinned crew', () => {
    const manned = bed([HT({}), GUN, CREW()]);
    expect(reason(manned.engine, manned.state, { type: 'tow.unhookAbandoned', vehicle: 'ht', crew: 'crew' })).toMatch(/not Abandoned/);
    const away = bed([HT(), GUN, CREW('uQ6')]);
    expect(reason(away.engine, away.state, { type: 'tow.unhookAbandoned', vehicle: 'ht', crew: 'crew' })).toMatch(/on foot in the vehicle's Location/);
    const moved = bed([HT(), GUN, CREW('uQ5', { moved: true })]);
    expect(reason(moved.engine, moved.state, { type: 'tow.unhookAbandoned', vehicle: 'ht', crew: 'crew' })).toMatch(/already moved/);
    const pinned = bed([HT(), GUN, CREW('uQ5', { pinned: true })]);
    expect(reason(pinned.engine, pinned.state, { type: 'tow.unhookAbandoned', vehicle: 'ht', crew: 'crew' })).toMatch(/unpinned and in Good Order/);
  });

  it('C10.111: five SMC on foot beside an Abandoned truck unhook its Gun for half a SMC\'s MF; four refused; the next Player Turn they push it', () => {
    const SMC: PieceSpec[] = ['l1', 'l2', 'l3', 'l4', 'l5'].map((id) => ({ id, def: 'ge.L80', side: 'ge', hex: 'uQ5' }));
    const TRUCK: PieceSpec = { id: 'ht', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0, abandoned: true } };
    const four = bed([TRUCK, GUN, ...SMC.slice(0, 4)]);
    expect(four.engine.legalActions(four.state, 'ge').filter((a) => a.type === 'tow.unhookAbandoned')).toEqual([]);
    expect(reason(four.engine, four.state, { type: 'tow.unhookAbandoned', vehicle: 'ht', crew: 'l1', smc: ['l2', 'l3', 'l4'] })).toMatch(/five SMC/);
    const { engine, state } = bed([TRUCK, GUN, ...SMC]);
    expect(engine.legalActions(state, 'ge').filter((a) => a.type === 'tow.unhookAbandoned')).toEqual([expect.objectContaining({ vehicle: 'ht', crew: 'l1', smc: ['l2', 'l3', 'l4', 'l5'] })]);
    const r = settle(engine, act(engine, state, { type: 'tow.unhookAbandoned', vehicle: 'ht', crew: 'l1', smc: ['l2', 'l3', 'l4', 'l5'] }));
    expect(ev(r.events, 'asl.tow.unhookAbandoned')[0]).toMatchObject({ crew: 'l1', gun: 'gun', mf: 3 });
    expect(ev(r.events, 'asl.tow')[0]).toMatchObject({ gun: 'gun', crew: 'l1', smc: ['l2', 'l3', 'l4', 'l5'], hook: false, ok: true });
    let s = r.state;
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'held', by: 'l1' });
    for (const id of ['l1', 'l2', 'l3', 'l4', 'l5']) expect(s.pieces[id]!.tags['ti']).toBe(true);
    for (let i = 0; i < 800 && !(s.turn === state.turn + 1 && s.attacker === 'ge' && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = act(engine, s, legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!).state;
    }
    expect(s.turn).toBe(state.turn + 1);
    for (const id of ['l1', 'l2', 'l3', 'l4', 'l5', 'gun']) expect(s.pieces[id]!.tags['ti']).toBeUndefined();
    expect(reason(engine, s, { type: 'move.start', units: ['l1', 'l2', 'l3', 'l4', 'l5'], manhandle: 'gun' })).toBeNull();
  });
});
