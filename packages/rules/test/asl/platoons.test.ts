import { describe, expect, it } from 'vitest';
import type { GameState, RuleModule } from '@asl/engine';
import {
  PLATOONS_EXT,
  RADIOLESS_NTC,
  aslCoreModules,
  moveState,
  piecesModule,
  platoonExitRefusal,
  platoonOf,
  platoonReqs,
  platoonsOf,
  playerTurnLeftovers,
  radiolessAfv,
  radiolessNtcDue,
  turnModule,
  type CounterDef,
  type HexTerrainSpec,
  type PlatoonsExt,
  type ScenarioDef,
  type VehicleDef,
} from '../../src';
import { observerIllegal, type ObaBatteryDef } from '../../src/asl/oba';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Radioless AFV and platoons (ASLRB D14.1, D14.2, D14.22-D14.24) on the open ground of board u: the radio by counter and date,
 * forming a platoon at the start of the MPh, a member's own move refused, leaving (radio-equipped: no NTC), the lone radioless
 * AFV's NTC on its first MP (passed, failed, in Motion), its +1 Motion drm, gaps and dissolution, the exit hex.
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHIJK'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const MODULES: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const T34 = COUNTERS['ru.T34M41'] as VehicleDef;
// The counters as the content package reads them: the T-34 M41's ® with Russian Note C (radio from 1943), the BT-7 M37's ®.
const T34R: VehicleDef = { ...T34, id: 'ru.T34R', name: 'T-34 M41', radioless: true, radiolessNote: true, radioFrom: { year: 1943 } };
const BT7: VehicleDef = { ...T34, id: 'ru.BT7R', name: 'BT-7 M37', mp: 21, radioless: true, redMp: false, stallOn11: false };
const KV: VehicleDef = { ...T34, id: 'ru.KV', name: 'KV-1 M41', redMp: false, stallOn11: false };
const counters: Record<string, CounterDef> = { [T34R.id]: T34R, [BT7.id]: BT7, [KV.id]: KV };
const RU_FIRST = (date?: string, month = 9): Partial<ScenarioDef> => ({
  firstSide: 'ru',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
  ...(date ? { date } : {}),
  month,
});
const tank = (id: string, hex: string, def = 'ru.T34R', tags: Record<string, unknown> = {}): PieceSpec => ({ id, def, side: 'ru', hex, tags: { vca: 0, ca: 0, ...tags } as PieceSpec['tags'] });
const GE = { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK10' };
const game = (pieces: PieceSpec[], opts: { date?: string | null; month?: number; dice?: number[]; startPhase?: string; terrain?: Record<string, HexTerrainSpec>; ge?: PieceSpec } = {}) =>
  makeEngine({ board: 'u', terrain: { ...MAP, ...opts.terrain }, scenario: RU_FIRST(opts.date === null ? undefined : (opts.date ?? '20 September 1942'), opts.month ?? 9), modules: MODULES, counters, startPhase: opts.startPhase ?? 'MPh', ...(opts.dice ? { dice: opts.dice } : {}), pieces: [...pieces, opts.ge ?? GE] });
const legal = (g: { engine: ReturnType<typeof makeEngine>['engine'] }, s: GameState, side = 'ru') => g.engine.legalActions(s, side);
const ext = (s: GameState) => s.ext[PLATOONS_EXT] as PlatoonsExt | undefined;
const ruEvents = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** Pass the DEFENDER's First Fire chances. */
const passDef = (g: { engine: ReturnType<typeof makeEngine>['engine'] }, s: GameState): GameState => {
  let out = s;
  for (let i = 0; i < 20 && g.engine.currentDecision(out)?.owner === 'ge'; i++) {
    const pass = g.engine.legalActions(out, 'ge').find((a) => a.type === 'defPass');
    if (!pass) break;
    out = act(g.engine, out, pass).state;
  }
  return out;
};
const withTags = (s: GameState, id: string, tags: Record<string, unknown>): GameState => ({ ...s, pieces: { ...s.pieces, [id]: { ...s.pieces[id]!, tags: { ...s.pieces[id]!.tags, ...(tags as GameState['pieces'][string]['tags']) } } } });

describe('ASLRB D14.1 the radio', () => {
  it('the T-34 M41 is radioless on 20 September 1942 and radio-equipped in June 1944 and in an undated scenario; the BT-7 M37 always; the KV never', () => {
    const at = (date: string | null, month = 9, def = 'ru.T34R') => {
      const { engine, state } = game([tank('a', 'uB2', def)], { date, month });
      return radiolessAfv(engine.env(state), 'a');
    };
    expect(at('20 September 1942')).toBe(true);
    expect(at('15 June 1944', 6)).toBe(false);
    expect(at('January 1943', 1)).toBe(false);
    expect(at(null)).toBe(false);
    expect(at('15 June 1944', 6, 'ru.BT7R')).toBe(true);
    expect(at(null, 9, 'ru.BT7R')).toBe(true);
    expect(at('20 September 1942', 9, 'ru.KV')).toBe(false);
  });

  it('a Recalled radioless AFV is treated as radio-equipped (D14.22); a Passenger with a radio changes nothing (D14.1)', () => {
    const { engine, state } = game([tank('a', 'uB2'), tank('b', 'uB3', 'ru.T34R', { recall: true }), { id: 'p', def: 'ru.447', side: 'ru', aboard: 'a' }]);
    expect(radiolessAfv(engine.env(state), 'a')).toBe(true);
    expect(radiolessAfv(engine.env(state), 'b')).toBe(false);
    // Nor can an AFV radio call in OBA (D14.1): no vehicle may be an Observer (C1.2).
    expect(observerIllegal(engine.env(state), { side: 'ru' } as ObaBatteryDef, state.pieces['a']!)).toMatch(/Only a leader/);
  });
});

describe('ASLRB D14.2 forming a platoon', () => {
  it('three AFV in a chain of adjacent hexes form one at the start of the MPh; a fourth makes it too big; a member already moved may not', () => {
    const g = game([tank('a', 'uB2'), tank('b', 'uB3'), tank('c', 'uB4'), tank('d', 'uB5')]);
    const forms = legal(g, g.state).filter((a) => a.type === 'platoon.form').map((a) => (a['members'] as string[]).join(','));
    expect(forms).toContain('a,b,c');
    expect(forms).toContain('b,c,d');
    expect(forms).not.toContain('a,c');
    expect(g.engine.validate(g.state, { type: 'platoon.form', members: ['a', 'b', 'c', 'd'], side: 'ru', decisionId: g.engine.currentDecision(g.state)!.id } as never)).toMatch(/two or three/);
    // Each AFV named by its piece (a player's interface gives its ID letter: one of several of a type).
    expect(g.engine.validate(g.state, { type: 'platoon.form', members: ['a', 'c'], side: 'ru', decisionId: g.engine.currentDecision(g.state)!.id } as never)).toBe('a is not adjacent to another AFV of the platoon (ASLRB D14.21)');
    const r = act(g.engine, g.state, { type: 'platoon.form', members: ['a', 'b', 'c'] });
    expect(ruEvents(r, 'asl.platoon.formed')).toEqual([{ platoon: 'P1', side: 'ru', members: ['a', 'b', 'c'] }]);
    expect(platoonOf(g.engine.env(r.state), 'b')?.members).toEqual(['a', 'b', 'c']);
    expect(g.engine.validate(r.state, { type: 'platoon.form', members: ['c', 'd'], side: 'ru', decisionId: g.engine.currentDecision(r.state)!.id } as never)).toBe('c is already in platoon P1');
    // d moves alone (passing its NTC), then may form no platoon this MPh.
    const g2 = game([tank('a', 'uB2'), tank('d', 'uB3')], { dice: [1, 1, 3, 3] });
    let s = passDef(g2, act(g2.engine, g2.state, { type: 'vmove.start', vehicle: 'd' }).state);
    s = passDef(g2, act(g2.engine, s, { type: 'vmove.stop' }).state);
    s = passDef(g2, act(g2.engine, s, { type: 'vmove.end' }).state);
    expect(g2.engine.validate(s, { type: 'platoon.form', members: ['a', 'd'], side: 'ru', decisionId: g2.engine.currentDecision(s)!.id } as never)).toMatch(/already begun/);
  });

  it('D14.21: members share one status: a stopped AFV and one in Motion form none', () => {
    const g = game([tank('a', 'uB2'), tank('b', 'uB3', 'ru.T34R', { motion: true })]);
    expect(platoonReqs(g.engine.env(g.state), ['a', 'b'])).toMatch(/Stopped\/Non-Stopped\/Motion/);
    expect(legal(g, g.state).some((a) => a.type === 'platoon.form')).toBe(false);
  });

  it('D14.2: a member\'s own move is refused with the reason; the platoon still stands next turn, and a radio-equipped member leaves with no NTC (D14.24)', () => {
    const g = game([tank('a', 'uB2', 'ru.KV'), tank('b', 'uB3', 'ru.KV')], { dice: Array(60).fill(3) });
    let s = act(g.engine, g.state, { type: 'platoon.form', members: ['a', 'b'] }).state;
    const id = g.engine.currentDecision(s)!.id;
    expect(g.engine.validate(s, { type: 'vmove.start', vehicle: 'a', side: 'ru', decisionId: id } as never)).toMatch(/moves with its platoon/);
    expect(g.engine.validate(s, { type: 'vmove.begin', vehicle: 'a', side: 'ru', decisionId: id } as never)).toMatch(/moves with its platoon/);
    expect(legal(g, s).some((a) => a.type === 'vmove.start' && a['vehicle'] === 'a')).toBe(false);
    s = playTo(g.engine, s, 'ru', 'MPh');
    expect(s.turn).toBe(2);
    expect(platoonOf(g.engine.env(s), 'a')?.members).toEqual(['a', 'b']);
    expect(playerTurnLeftovers(s)).toEqual([]);
    const r = act(g.engine, s, { type: 'platoon.leave', vehicle: 'a' });
    expect(ruEvents(r, 'asl.platoon.left')).toEqual([{ platoon: 'P1', vehicle: 'a', reason: 'leave' }]);
    expect(ruEvents(r, 'asl.platoon.dissolved')).toEqual([{ platoon: 'P1', members: ['b'], reason: 'alone' }]);
    expect(ext(r.state)).toBeUndefined();
    const m = act(g.engine, r.state, { type: 'vmove.start', vehicle: 'a' });
    expect(ruEvents(m, 'asl.platoon.ntc')).toEqual([]);
    expect(moveState(g.engine.env(m.state))?.vehicle?.started).toBe(true);
  });

  it('platoons form at the start of the MPh, not in another phase (D14.2)', () => {
    const g = game([tank('a', 'uB2', 'ru.KV'), tank('b', 'uB3', 'ru.KV')], { startPhase: 'PFPh' });
    expect(legal(g, g.state).some((a) => a.type === 'platoon.form')).toBe(false);
    expect(g.engine.validate(g.state, { type: 'platoon.form', members: ['a', 'b'], side: 'ru', decisionId: g.engine.currentDecision(g.state)!.id } as never)).toMatch(/start of their MPh/);
  });
});

describe('ASLRB D14.23 the lone radioless AFV', () => {
  it('passes its NTC as it starts and moves on; the NTC is rolled once', () => {
    // NTC 3+3 ≤ 8; Mechanical Reliability 3+3.
    const g = game([tank('a', 'uB2')], { dice: Array(40).fill(3) });
    const r = act(g.engine, g.state, { type: 'vmove.start', vehicle: 'a' });
    expect(ruEvents(r, 'asl.platoon.ntc')).toEqual([{ vehicle: 'a', dr: [3, 3], morale: 8, passed: true }]);
    expect(r.state.pieces['a']!.tags[RADIOLESS_NTC]).toBe('passed');
    const s = passDef(g, r.state);
    const step = legal(g, s).find((a) => a.type === 'move.step')!;
    const r2 = act(g.engine, s, { type: 'move.step', to: step['to'] as string });
    expect(ruEvents(r2, 'asl.platoon.ntc')).toEqual([]);
    expect(r2.state.pieces['a']!.loc).toMatchObject({ hex: step['to'] });
  });

  it('fails it: stays, all its MP spent as Delay; no restart, no BFF, no smoke, no CE; next Player Turn it rolls again and moves', () => {
    const g = game([tank('a', 'uB2')], { dice: [6, 5, ...Array(80).fill(3)] });
    const r = act(g.engine, g.state, { type: 'vmove.start', vehicle: 'a' });
    expect(ruEvents(r, 'asl.platoon.ntc')).toEqual([{ vehicle: 'a', dr: [6, 5], morale: 8, passed: false }]);
    const ms = moveState(g.engine.env(r.state))!;
    expect(ms.halted).toBe(true);
    expect(ms.spent['a']).toBe(ms.allowance['a']);
    expect(ruEvents(r, 'sk3.vehicle.move').map((e) => [e['kind'], e['mp']])).toEqual([['delay', 17]]);
    let s = passDef(g, r.state);
    expect(s.pieces['a']!.loc).toMatchObject({ hex: 'uB2' });
    if (moveState(g.engine.env(s))) s = passDef(g, act(g.engine, s, { type: 'vmove.end' }).state);
    const types = legal(g, s).filter((a) => a['vehicle'] === 'a' || !a['vehicle']).map((a) => a.type);
    for (const t of ['vmove.start', 'vmove.begin', 'vmove.turn', 'vmove.bff', 'vmove.smoke', 'vmove.delay', 'move.step']) expect(types).not.toContain(t);
    expect(g.engine.validate(s, { type: 'vmove.ce', vehicle: 'a', ce: true, side: 'ru', decisionId: g.engine.currentDecision(s)!.id } as never)).toMatch(/radioless NTC|moved/);
    s = playTo(g.engine, s, 'ru', 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(s.pieces['a']!.tags[RADIOLESS_NTC]).toBeUndefined();
    const again = act(g.engine, s, { type: 'vmove.start', vehicle: 'a' });
    expect(ruEvents(again, 'asl.platoon.ntc')).toHaveLength(1);
  });

  it('in Motion, a failure Stops it at once and spends the rest as Delay', () => {
    const g = game([tank('a', 'uB2', 'ru.T34R', { motion: true })], { dice: [6, 6, ...Array(40).fill(3)] });
    const r = act(g.engine, g.state, { type: 'vmove.start', vehicle: 'a' });
    expect(ruEvents(r, 'asl.platoon.ntc')[0]).toMatchObject({ passed: false });
    expect(ruEvents(r, 'sk3.vehicle.move').map((e) => e['kind'])).toEqual(['stop', 'delay']);
    expect(r.state.pieces['a']!.tags['motion']).toBeUndefined();
    expect(moveState(g.engine.env(r.state))?.vehicle?.stopped).toBe(true);
  });

  it('an AFV that spends no MP takes no NTC (it may still fire in the AFPh); a platoon member takes none', () => {
    const g = game([tank('a', 'uB2'), tank('b', 'uC2', 'ru.T34R'), tank('c', 'uC3', 'ru.T34R')], { dice: Array(40).fill(3) });
    let s = act(g.engine, g.state, { type: 'platoon.form', members: ['b', 'c'] }).state;
    s = playTo(g.engine, s, 'ru', 'AFPh');
    expect(Object.values(s.pieces).some((p) => p.tags[RADIOLESS_NTC] !== undefined)).toBe(false);
    expect(platoonOf(g.engine.env(s), 'b')).not.toBeNull();
  });

  it('its Motion attempt in the enemy MPh takes no NTC and adds +1 (a radio-equipped AFV none)', () => {
    // A wall of woods along row 5: the German squad behind it at the start of the Player Turn steps into the woods, seen.
    const woods = Object.fromEntries('ABCDEFGHIJK'.split('').map((c) => [`u${c}5`, { terrain: 'woods' }]));
    const g = game([tank('a', 'uB2'), tank('k', 'uC2', 'ru.KV')], { startPhase: 'RPh', dice: Array(200).fill(2), terrain: woods, ge: { id: 'g', def: 'ge.467', side: 'ge', hex: 'uB7' } });
    let s = playTo(g.engine, g.state, 'ge', 'MPh');
    s = act(g.engine, s, { type: 'move.start', units: ['g'] } as never).state;
    s = act(g.engine, s, { type: 'move.step', to: 'uB6' }).state;
    s = act(g.engine, s, { type: 'move.step', to: 'uB5' }).state;
    const offered = legal(g, s, 'ru').filter((a) => a.type === 'defMotion').map((a) => a['vehicle']);
    expect(offered).toEqual(['a', 'k']);
    const r = act(g.engine, s, { type: 'defMotion', vehicle: 'a' });
    expect(ruEvents(r, 'sk3.vehicle.motionAttempt')[0]).toMatchObject({ vehicle: 'a', drm: 1 });
    expect(ruEvents(r, 'asl.platoon.ntc')).toEqual([]);
  });
});

describe('ASLRB D14.23 after a failed NTC; entering; Armored Assault', () => {
  it('its Passengers still unload once its move is over (D14.23), with no further move', () => {
    const g = game([tank('a', 'uB2'), { id: 'p', def: 'ru.447', side: 'ru', aboard: 'a' }], { dice: [6, 6, ...Array(80).fill(3)] });
    let s = passDef(g, act(g.engine, g.state, { type: 'vmove.start', vehicle: 'a' }).state);
    if (moveState(g.engine.env(s))) {
      expect(g.engine.validate(s, { type: 'pass.unload', vehicle: 'a', units: ['p'], side: 'ru', decisionId: g.engine.currentDecision(s)!.id } as never)).toMatch(/End the vehicle's move first/);
      s = passDef(g, act(g.engine, s, { type: 'vmove.end' }).state);
    }
    expect(legal(g, s).some((a) => a.type === 'pass.unload' && a['vehicle'] === 'a')).toBe(true);
    s = passDef(g, act(g.engine, s, { type: 'pass.unload', vehicle: 'a', units: ['p'] }).state);
    expect(s.pieces['p']!.loc).toMatchObject({ kind: 'hex', hex: 'uB2' });
    s = playTo(g.engine, s, 'ru', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
  });

  it('a radioless AFV coming on from offboard takes no NTC (Q&A to D14.23: "once it is onboard")', () => {
    const g = game([tank('a', 'uB2')]);
    const s = withTags(g.state, 'a', {});
    const off: GameState = { ...s, pieces: { ...s.pieces, a: { ...s.pieces['a']!, loc: { kind: 'offboard', edge: 'W', hex: 'uB0' } } } };
    expect(radiolessNtcDue(g.engine.env(off), 'a')).toBe(false);
    expect(radiolessNtcDue(g.engine.env(s), 'a')).toBe(true);
  });

  it('Armored Assault declared first (Q&A to D9.31 & D14.23): the NTC fails, and the squad moves on its own', () => {
    const g = game([tank('a', 'uB2'), { id: 'i', def: 'ru.447', side: 'ru', hex: 'uB2' }], { dice: [6, 6, ...Array(80).fill(3)] });
    const aa = legal(g, g.state).find((a) => a.type === 'move.armoredAssault' && a['vehicle'] === 'a');
    expect(aa).toBeDefined();
    let s = passDef(g, act(g.engine, g.state, aa!).state);
    if (s.pieces['a']!.tags[RADIOLESS_NTC] === undefined) s = passDef(g, act(g.engine, s, { type: 'vmove.start', vehicle: 'a' }).state);
    expect(s.pieces['a']!.tags[RADIOLESS_NTC]).toBe('failed');
    // The AFV could not get going: no combined stack was made, and the squad, unmoved, moves on its own.
    expect(moveState(g.engine.env(s))?.armoredAssault).toBeUndefined();
    if (moveState(g.engine.env(s))) s = passDef(g, act(g.engine, s, { type: 'vmove.end' }).state);
    expect(legal(g, s).some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('i'))).toBe(true);
  });
});

describe('ASLRB D14.22 gaps', () => {
  const three = () => game([tank('a', 'uB2'), tank('b', 'uB3'), tank('c', 'uB4')], { dice: Array(200).fill(3) });

  it('the middle AFV of three Immobilized outside their MPh: the other two, apart, cease Platoon Movement at once', () => {
    const g = three();
    let s = act(g.engine, g.state, { type: 'platoon.form', members: ['a', 'b', 'c'] }).state;
    s = playTo(g.engine, s, 'ge', 'MPh');
    s = withTags(s, 'b', { immob: true });
    const r = act(g.engine, s, legal(g, s, 'ge').find((a) => a.type === 'endPhase')!);
    expect(ruEvents(r, 'asl.platoon.left')).toEqual([{ platoon: 'P1', vehicle: 'b', reason: 'immobile' }]);
    expect(ruEvents(r, 'asl.platoon.dissolved')).toEqual([{ platoon: 'P1', members: ['a', 'c'], reason: 'apart' }]);
    expect(platoonsOf(g.engine.env(r.state))).toEqual([]);
  });

  it('an end AFV destroyed: the two left still meet D14.21 and go on as a platoon into the next turn', () => {
    const g = three();
    let s = act(g.engine, g.state, { type: 'platoon.form', members: ['a', 'b', 'c'] }).state;
    s = playTo(g.engine, s, 'ge', 'MPh');
    s = withTags(s, 'c', { wreck: true });
    s = act(g.engine, s, legal(g, s, 'ge').find((a) => a.type === 'endPhase')!).state;
    expect(platoonOf(g.engine.env(s), 'a')?.members).toEqual(['a', 'b']);
    s = playTo(g.engine, s, 'ru', 'MPh');
    expect(platoonOf(g.engine.env(s), 'b')?.members).toEqual(['a', 'b']);
  });

  it('in their own MPh the two apart must close up: a gap is marked, and at the MPh end, still apart, the platoon is dissolved', () => {
    const g = game([tank('a', 'uB2'), tank('b', 'uB3'), tank('c', 'uB4'), { id: 'i', def: 'ru.447', side: 'ru', hex: 'uH5' }], { dice: Array(200).fill(3) });
    let s = act(g.engine, g.state, { type: 'platoon.form', members: ['a', 'b', 'c'] }).state;
    s = withTags(s, 'b', { immob: true });
    s = act(g.engine, s, { type: 'move.start', units: ['i'] }).state;
    expect(ext(s)?.list['P1']).toMatchObject({ members: ['a', 'c'], gap: true });
    s = act(g.engine, s, { type: 'move.end' }).state;
    const r = act(g.engine, s, legal(g, s).find((a) => a.type === 'endPhase')!);
    expect(ruEvents(r, 'asl.platoon.dissolved')).toEqual([{ platoon: 'P1', members: ['a', 'c'], reason: 'apart' }]);
    expect(ext(r.state)).toBeUndefined();
  });

  it('a two-AFV platoon down to one: the last is alone and next MPh rolls the NTC to move', () => {
    const g = game([tank('a', 'uB2'), tank('b', 'uB3')], { dice: Array(200).fill(3) });
    let s = act(g.engine, g.state, { type: 'platoon.form', members: ['a', 'b'] }).state;
    s = playTo(g.engine, s, 'ge', 'MPh');
    s = withTags(s, 'b', { wreck: true });
    const r = act(g.engine, s, legal(g, s, 'ge').find((a) => a.type === 'endPhase')!);
    expect(ruEvents(r, 'asl.platoon.dissolved')).toEqual([{ platoon: 'P1', members: ['a'], reason: 'alone' }]);
    s = playTo(g.engine, r.state, 'ru', 'MPh');
    const m = act(g.engine, s, { type: 'vmove.start', vehicle: 'a' });
    expect(ruEvents(m, 'asl.platoon.ntc')).toHaveLength(1);
  });

  it('a member that exits: the rest exit via that hex or one beside it (D14.22 EX)', () => {
    const g = game([tank('a', 'uB2'), tank('b', 'uB3')], { dice: Array(200).fill(3) });
    const s = act(g.engine, g.state, { type: 'platoon.form', members: ['a', 'b'] }).state;
    const withExit: GameState = { ...s, ext: { ...s.ext, [PLATOONS_EXT]: { next: 2, list: { P1: { id: 'P1', side: 'ru', members: ['b'], exitedVia: 'uA1' } } } } };
    const env = g.engine.env(withExit);
    expect(platoonExitRefusal(env, 'b', 'uA1')).toBeNull();
    expect(platoonExitRefusal(env, 'b', 'uA2')).toBeNull();
    expect(platoonExitRefusal(env, 'b', 'uA5')).toMatch(/exited via uA1/);
  });
});
