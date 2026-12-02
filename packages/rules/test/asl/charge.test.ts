import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import {
  CHARGE_RECORD,
  FORTIFIED_MODULE,
  aslCoreModules,
  fortifiedModule,
  captureIllegal,
  chargeTargets,
  chargeTargetsAt,
  noChargeRoute,
  moveState,
  piecesModule,
  startTargets,
  turnModule,
  withdrawalIneligible,
  type CounterDef,
  type FortPlacement,
  type HexTerrainSpec,
  type ScenarioDef,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The berserk charge (ASLRB A15.43, A15.431, A15.432, A15.45, A15.46, A20.4) and berserk units in CC (A11.2, A11.4,
 * A11.41, A20.2, A20.22). Board u, Open Ground unless stated; the Russians move first. On board u a hex in an odd column
 * (J) has the neighbours J-1, K, K+1, J+1, I+1 and I (uJ8: uJ7, uK8, uK9, uJ9, uI9, uI8).
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const MORE: Record<string, CounterDef> = {
  'ru.628': { id: 'ru.628', nationality: 'ru', kind: 'squad', quality: 'E', fp: 6, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: false, reducesTo: 'ru.328' },
  'ru.328': { id: 'ru.328', nationality: 'ru', kind: 'hs', quality: 'E', fp: 3, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: false },
  'ru.L70': { id: 'ru.L70', nationality: 'ru', kind: 'leader', morale: 7, brokenMorale: 7, leadership: 0, selfRally: true },
  'ru.LMG': { id: 'ru.LMG', nationality: 'ru', kind: 'sw', type: 'LMG', fp: 2, range: 6, pp: 1, rof: 1, b: 11, repair: 1, removeOnRepair6: true },
};
const B = { berserk: true };
type Ev = GameEvent[];
const ev = <T>(events: Ev, type: string) => events.filter((e) => e.type === type).map((e) => e.payload as T);

function game(pieces: PieceSpec[], opts: { dice?: number[]; startPhase?: string; terrain?: Record<string, HexTerrainSpec>; scenario?: Partial<ScenarioDef>; modules?: RuleModule[]; extra?: RuleModule[] } = {}) {
  return makeEngine({
    board: 'u',
    scenario: opts.scenario ?? RU_VS_GE,
    modules: opts.modules ?? ASL,
    startPhase: opts.startPhase ?? 'MPh',
    pieces,
    counters: MORE,
    ...(opts.terrain ? { terrain: opts.terrain } : {}),
    ...(opts.dice ? { dice: opts.dice } : {}),
    ...(opts.extra ? { extra: opts.extra } : {}),
  });
}
const ru = (id: string, hex: string, def = 'ru.447', tags: Record<string, unknown> = B): PieceSpec => ({ id, def, side: 'ru', hex, tags: tags as PieceSpec['tags'] });
const ge = (id: string, hex: string, def = 'ge.467', tags: Record<string, unknown> = {}): PieceSpec => ({ id, def, side: 'ge', hex, tags: tags as PieceSpec['tags'] });
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const legal = (engine: Engine, s: GameState, type: string) => engine.legalActions(s, engine.currentDecision(s)!.owner).filter((a) => a.type === type);
/** The DEFENDER passes every First Fire chance until the mover is asked again. */
const pass = (engine: Engine, s: GameState) => {
  let x = s;
  for (let i = 0; i < 20 && engine.currentDecision(x)?.owner === 'ge' && x.attacker === 'ru'; i++) x = act(engine, x, { type: 'defPass' }).state;
  return x;
};
const step = (engine: Engine, s: GameState, to: string) => pass(engine, act(engine, s, { type: 'move.step', to }).state);
/** End phases (passing every interrupt) until `phase` of `attacker` (in `turn`, if given). */
function until(engine: Engine, s: GameState, phase: string, attacker: string, turn?: number): GameState {
  let x = s;
  for (let i = 0; i < 400 && !(x.phase === phase && x.attacker === attacker && (turn === undefined || x.turn === turn)); i++) {
    const d = engine.currentDecision(x);
    if (!d) throw new Error(`no decision in ${x.phase} turn ${x.turn} ${x.attacker}`);
    const all = engine.legalActions(x, d.owner);
    const pick = ['defPass', 'move.end', 'rout.done', 'endPhase', 'cc.announced', 'cc.stay'].map((t) => all.find((a) => a.type === t)).find(Boolean) ?? all.find((a) => a.type === 'cc.declare') ?? all.find((a) => a.type !== 'concede');
    if (!pick) throw new Error(`stuck in ${x.phase} on ${d.kind}`);
    x = engine.submit(x, pick as Action).state;
  }
  return x;
}

describe('A15.43: the charge comes first, at the nearest Known enemy in LOS', () => {
  it('every other unit waits, the phase may not end; the berserk unit starts with 8 MF, no Double Time or Assault Movement', () => {
    const { engine, state } = game([ru('r', 'uJ8'), ru('o', 'uJ8', 'ru.447', {}), ge('g', 'uJ4')]);
    expect(state.pieces['r']!.tags['charging']).toBe(true);
    expect(check(engine, state, { type: 'move.start', units: ['o'] })).toMatch(/Berserk units charge first \(ASLRB A15.43\)/);
    expect(check(engine, state, { type: 'endPhase' })).toMatch(/charge first/);
    expect(legal(engine, state, 'endPhase')).toEqual([]);
    expect(legal(engine, state, 'move.start').map((a) => a['units'])).toEqual([['r']]);
    expect(check(engine, state, { type: 'move.start', units: ['r'], doubleTime: true })).toMatch(/no Double Time \(ASLRB A15.431\)/);
    expect(check(engine, state, { type: 'move.start', units: ['r'], assault: true })).toMatch(/Assault Movement \(ASLRB A15.431\)/);
    expect(check(engine, state, { type: 'move.start', units: ['r', 'o'] })).toMatch(/A berserk stack charges alone/);
    const s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
    const ms = moveState(engine.env(s))!;
    expect(ms.allowance['r']).toBe(8);
    expect(ms.charge).toEqual({ targets: ['uJ4'] });
    expect(s.ext[CHARGE_RECORD]).toEqual({ r: 'uJ4' });
  });

  it('only steps on a shortest route in MF; the move may not end while a step is payable; it enters the enemy Location', () => {
    const { engine, state } = game([ru('r', 'uJ8'), ge('g', 'uJ4')]);
    let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
    expect(legal(engine, s, 'move.step').map((a) => a['to'])).toEqual(['uJ7']);
    expect(check(engine, s, { type: 'move.step', to: 'uK8' })).toMatch(/uK8 is not on a shortest route in MF to uJ4 \(ASLRB A15.431\)/);
    s = step(engine, s, 'uJ7');
    expect(check(engine, s, { type: 'move.end' })).toMatch(/Berserk: must charge on toward uJ4/);
    expect(legal(engine, s, 'move.end')).toEqual([]);
    expect(legal(engine, s, 'move.stopUnits')).toEqual([]);
    s = step(engine, step(engine, s, 'uJ6'), 'uJ5');
    // Into the Known enemy's Location (A4.14 EXC, A15.432): mandatory TPBF follows (A8.312).
    const t = act(engine, s, { type: 'move.step', to: 'uJ4' });
    expect(t.state.pieces['r']!.loc).toMatchObject({ hex: 'uJ4' });
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'mandatoryTpbf', owner: 'ge' });
  });

  it('equidistant Known enemies: the ATTACKER chooses, at the start or by the route he takes (A15.43)', () => {
    const { engine, state } = game([ru('r', 'uJ8'), ge('g', 'uJ4'), ge('h', 'uN8')]);
    const starts = legal(engine, state, 'move.start');
    expect(starts.map((a) => a['charge'] ?? null)).toEqual([null, 'uJ4', 'uN8']);
    expect(check(engine, state, { type: 'move.start', units: ['r'], charge: 'uJ5' })).toMatch(/not one of the nearest Known enemy Location/);
    const toN8 = act(engine, state, { type: 'move.start', units: ['r'], charge: 'uN8' }).state;
    expect(check(engine, toN8, { type: 'move.step', to: 'uJ7' })).toMatch(/not on a shortest route in MF to uN8/);
    // Left open: both routes' first steps; the step taken keeps the target it leads to.
    let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
    expect(legal(engine, s, 'move.step').map((a) => a['to']).sort()).toEqual(['uJ7', 'uK8', 'uK9']);
    s = step(engine, s, 'uK8');
    expect(moveState(engine.env(s))!.charge).toEqual({ targets: ['uN8'] });
    expect(s.ext[CHARGE_RECORD]).toEqual({ r: 'uN8' });
  });

  it('a closer Known enemy coming into LOS is charged from there (A15.431)', () => {
    // A woods hex in uI8 hides the 4-6-7 in uH6 from uJ8; from uJ7 it is two hexes off, nearer than uJ4.
    const terrain = { uI8: { terrain: 'woods' } } as Record<string, HexTerrainSpec>;
    const { engine, state } = game([ru('r', 'uJ8'), ge('g', 'uJ4'), ge('h', 'uH6')], { terrain });
    const env = engine.env(state);
    expect(startTargets(env, ['r'], 'uJ8')).toEqual(['uJ4']);
    let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
    const t = act(engine, s, { type: 'move.step', to: 'uJ7' });
    expect(ev(t.events, 'asl.charge')).toContainEqual(expect.objectContaining({ why: 'retarget', targets: ['uH6'] }));
    s = pass(engine, t.state);
    expect(moveState(engine.env(s))!.charge).toEqual({ targets: ['uH6'] });
  });

  it('the hex last charged: it charges on toward it when no Known enemy is in LOS, and turns for one coming into LOS (A15.431)', () => {
    const { engine, state } = game([ru('r', 'uJ8'), ge('g', 'uJ4')]);
    const s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
    // The German gone from sight: the charge keeps the hex.
    const gone = { ...s, pieces: { ...s.pieces, g: { ...s.pieces['g']!, loc: { kind: 'offboard' as const } } } };
    expect(chargeTargetsAt(engine.env(gone), ['r'], 'uJ8', ['uJ4'])).toEqual(['uJ4']);
    expect(startTargets(engine.env(gone), ['r'], 'uJ8')).toEqual(['uJ4']);
    // One coming into LOS while it charges an empty hex is charged, even if farther (Q&A to A15.431).
    const far = { ...gone, pieces: { ...gone.pieces, g: { ...gone.pieces['g']!, loc: { kind: 'hex' as const, hex: 'uJ1' } } } };
    expect(chargeTargetsAt(engine.env(far), ['r'], 'uJ8', ['uJ4'])).toEqual(['uJ1']);
  });

  it('a charge that ends with no Known enemy in LOS: berserk no more at the end of the MPh (A15.431, A15.46)', () => {
    const { engine, state } = game([ru('r', 'uJ8'), ru('o', 'uA1', 'ru.447', {})]);
    // A berserk unit that charged uJ6 before, with no enemy in sight now.
    const s0 = { ...state, ext: { ...state.ext, [CHARGE_RECORD]: { r: 'uJ6' } }, pieces: { ...state.pieces, r: { ...state.pieces['r']!, tags: { ...state.pieces['r']!.tags, charging: true } } } };
    let s = act(engine, s0, { type: 'move.start', units: ['r'] }).state;
    s = step(engine, step(engine, s, 'uJ7'), 'uJ6');
    expect(legal(engine, s, 'move.step')).toEqual([]);
    expect(check(engine, s, { type: 'move.step', to: 'uJ5' })).toMatch(/reached uJ6 and stays there/);
    s = act(engine, s, { type: 'move.end' }).state;
    // The others may move now.
    expect(check(engine, s, { type: 'move.start', units: ['o'] })).toBeNull();
    const t = act(engine, s, { type: 'endPhase' });
    expect(t.state.pieces['r']!.tags['berserk']).toBeUndefined();
    expect(t.state.pieces['r']!.tags['charging']).toBeUndefined();
    expect(t.state.ext[CHARGE_RECORD]).toBeUndefined();
  });
});

describe('A15.431: going berserk while moving; the SW abandoned', () => {
  it('a unit going berserk under Defensive First Fire charges at once with eight MF less those spent; the rest go on after the charge (Q&A to A15.431 & D9.31)', () => {
    const { engine, state } = game([ru('r1', 'uJ9', 'ru.447', {}), ru('r2', 'uJ9', 'ru.447', {}), ge('g', 'uJ4')]);
    let s = act(engine, state, { type: 'move.start', units: ['r1', 'r2'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uJ8' }).state;
    // 4 FP at four hexes, -1 FFNAM -1 FFMO: DR 7 is a NMC; r1 on 1+1, then its Heat of Battle DR 3+4 +2 Russian = 9:
    // berserk (a Known enemy in its LOS); r2 passes on 2+3.
    engine.forceDice(3, 4, 1, 1, 3, 4, 2, 3);
    const t = act(engine, s, { type: 'defFire', decl: { units: ['g'], sw: [], target: 'uJ8' } });
    expect(t.state.pieces['r1']!.tags).toMatchObject({ berserk: true, charging: true });
    const ms = moveState(engine.env(t.state))!;
    expect(ms.units).toEqual(['r1']);
    expect(ms.stopped).toContain('r2');
    expect(ms.allowance['r1']).toBe(8);
    expect(ms.spent['r1']).toBe(1);
    expect(ms.charge).toEqual({ targets: ['uJ4'] });
    expect(ev(t.events, 'asl.charge')).toContainEqual(expect.objectContaining({ units: ['r1'], why: 'moving' }));
    s = pass(engine, t.state);
    expect(legal(engine, s, 'move.step').map((a) => a['to'])).toEqual(['uJ7']);
    expect(legal(engine, s, 'move.end')).toEqual([]);
    // The charge: uJ7, uJ6, uJ5, then into the 4-6-7's Location, where it must fire (A8.312, no effect).
    s = step(engine, step(engine, step(engine, s, 'uJ7'), 'uJ6'), 'uJ5');
    let x = act(engine, s, { type: 'move.step', to: 'uJ4' });
    engine.forceDice(6, 5);
    x = act(engine, x.state, { type: 'tpbf.fire', decl: legal(engine, x.state, 'tpbf.fire')[0]!['decl'] });
    s = pass(engine, act(engine, pass(engine, x.state), { type: 'move.end' }).state);
    // The 4-4-7 left in uJ8 goes on with the MF it has left (one spent of four); not with fresh MF, nor Double Timing now.
    expect(s.pieces['r2']!.tags['moved']).toBeUndefined();
    expect(check(engine, s, { type: 'move.start', units: ['r2'], doubleTime: true })).toMatch(/as it was moving/);
    s = act(engine, s, { type: 'move.start', units: ['r2'] }).state;
    const rest = moveState(engine.env(s))!;
    expect(rest.spent['r2']).toBe(1);
    expect(rest.allowance['r2']).toBe(4);
    expect(rest.charge).toBeUndefined();
    expect(s.ext['asl.charge.resume']).toBeUndefined();
    expect(legal(engine, s, 'move.step').length).toBeGreaterThan(2);
  });

  it('SW of more than 1 PP are dropped as the charge starts; the owner is asked which 1-PP SW fit its IPC; the clock keeps the highest FP', () => {
    const pieces = [
      ru('r', 'uJ8'),
      ru('l', 'uJ8', 'ru.L70'),
      { id: 'mmg', def: 'ru.MMG', side: 'ru', heldBy: 'r' },
      { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'l' },
      { id: 'atr', def: 'ru.ATR', side: 'ru', heldBy: 'l' },
      ge('g', 'uJ4'),
    ];
    const { engine, state } = game(pieces);
    expect(legal(engine, state, 'move.start').map((a) => a['units'])).toEqual([['l', 'r']]);
    expect(check(engine, state, { type: 'move.start', units: ['l'] })).toMatch(/charge together as one stack/);
    const t = act(engine, state, { type: 'move.start', units: ['l', 'r'] });
    expect(ev<{ unit: string; sw: string }>(t.events, 'asl.charge.dropped').map((d) => [d.unit, d.sw])).toEqual([['r', 'mmg']]);
    expect(t.state.pieces['mmg']!.loc).toMatchObject({ kind: 'hex', hex: 'uJ8' });
    // The 7-0 (IPC 1) holds two 1-PP SW: its owner says which it keeps before it moves.
    const d = engine.currentDecision(t.state)!;
    expect(d).toMatchObject({ kind: 'asl.berserkKeep', owner: 'ru', data: { unit: 'l', ipc: 1 } });
    expect(legal(engine, t.state, 'berserk.keep').map((a) => a['keep'])).toEqual([['atr'], ['lmg']]);
    expect(legal(engine, t.state, 'move.step')).toEqual([]);
    expect(check(engine, t.state, { type: 'berserk.keep', keep: ['atr', 'lmg'] })).toMatch(/no more 1-PP SW than its IPC/);
    expect(check(engine, t.state, { type: 'berserk.keep', keep: [] })).toMatch(/must still carry those it can retain/);
    const k = act(engine, t.state, { type: 'berserk.keep', keep: ['atr'] });
    expect(k.state.pieces['atr']!.loc).toEqual({ kind: 'held', by: 'l' });
    expect(k.state.pieces['lmg']!.loc).toMatchObject({ kind: 'hex', hex: 'uJ8' });
    expect(k.state.ext['asl.charge.keep']).toBeUndefined();
    expect(engine.currentDecision(k.state)!.kind).toBe('phase');
    expect(legal(engine, k.state, 'move.step').map((a) => a['to'])).toEqual(['uJ7']);
    // The clock: the highest FP, the LMG.
    const timed = engine.timeout(t.state)!;
    expect(timed.state.pieces['lmg']!.loc).toEqual({ kind: 'held', by: 'l' });
    expect(timed.state.pieces['atr']!.loc).toMatchObject({ kind: 'hex', hex: 'uJ8' });
  });
});

describe('A15.432: into the enemy Location', () => {
  it('a lone SMC is overrun at once: no NTC, no doubled MF, no slipping away; eliminated in CC, the berserker returns to normal (A15.46)', () => {
    const { engine, state } = game([ru('r', 'uJ6'), ge('l', 'uJ4', 'ge.L81')]);
    let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
    s = step(engine, s, 'uJ5');
    // CC in the MPh: 4-4-7 vs the 8-1 at 4:1 (kill 9), on 2+3; the leader at 1:4 (kill 2) on 5+6.
    engine.forceDice(2, 3, 5, 6, 6, 6, 6, 6);
    const t = act(engine, s, { type: 'move.step', to: 'uJ4' });
    expect(ev(t.events, 'asl.ovr.ntc')).toEqual([]);
    expect(moveState(engine.env(t.state))?.spent['r'] ?? 2).toBe(2);
    expect(engine.currentDecision(t.state)!.kind).not.toBe('ovrEvade');
    let x = t.state;
    const events: Ev = [...t.events];
    for (let i = 0; i < 12 && x.pieces['l']?.loc.kind === 'hex'; i++) {
      const dd = engine.currentDecision(x)!;
      const all = engine.legalActions(x, dd.owner);
      const pick = all.find((a) => a.type === 'cc.announced' || a.type === 'cc.stay') ?? all.find((a) => a.type === 'cc.declare' && (a['attacks'] as unknown[]).length > 0) ?? all.find((a) => a.type === 'defPass') ?? all[0]!;
      const r = engine.submit(x, pick as Action);
      events.push(...r.events);
      x = r.state;
    }
    expect(x.pieces['l']!.loc.kind).toBe('eliminated');
    expect(x.pieces['r']!.tags['berserk']).toBeUndefined();
    expect(ev<{ unit: string; why: string }>(events, 'asl.berserk.ended')).toContainEqual(expect.objectContaining({ unit: 'r', why: expect.stringMatching(/A15.46/) }));
  });

  it('a Fortified Building Location held by a squad: the charge ends ADJACENT (A15.43, B23.922)', () => {
    const house = {
      uK4: { terrain: 'building-stone', buildingId: 'u-B16', building: { upper: 1 as const, stairwell: 'inherent' as const }, obstacleHeight: 1.5 },
      uK5: { terrain: 'building-stone', buildingId: 'u-B16', building: { upper: 1 as const, stairwell: 'inherent' as const }, obstacleHeight: 1.5 },
    } as Record<string, HexTerrainSpec>;
    const scenario: Partial<ScenarioDef> = {
      firstSide: 'ge',
      sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }],
      forces: [{ side: 'ru', units: [], setup: { kind: 'area' as const, description: 'the house', hexes: ['uK4', 'uK5'] } }],
      ssr: [{ module: FORTIFIED_MODULE, params: { side: 'ru', count: 1, unit: 'location', within: 'setup', open: true } }],
    };
    const { engine, state } = game([ge('b', 'uJ2', 'ge.467', B), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK4' }], { terrain: house, scenario, extra: [fortifiedModule] });
    let s = act(engine, state, { type: 'fortify.designate', locations: ['uK4'] }).state;
    expect(s.pieces['b']!.tags['charging']).toBe(true);
    s = act(engine, s, { type: 'move.start', units: ['b'] }).state;
    // uK4's neighbours uJ3 and uK3 are both one MF away: either ends the charge.
    expect(legal(engine, s, 'move.step').map((a) => a['to']).sort()).toEqual(['uJ3', 'uK3']);
    s = act(engine, s, { type: 'move.step', to: 'uJ3' }).state;
    for (let i = 0; i < 10 && engine.currentDecision(s)?.owner === 'ru'; i++) s = act(engine, s, { type: 'defPass' }).state;
    // Next to uK4: the charge is over, the Location held against entry.
    expect(check(engine, s, { type: 'move.step', to: 'uK4' })).not.toBeNull();
    expect(legal(engine, s, 'move.step')).toEqual([]);
    expect(check(engine, s, { type: 'move.end' })).toBeNull();
  });
});

describe('B30.44: a pillbox holding enemy Infantry', () => {
  const placing: RuleModule = {
    id: 'test.charge.pillbox',
    install(r) {
      r.action<Action & { counters: FortPlacement[] }>({
        type: 'test.fortPlace',
        decisionKinds: ['phase'],
        resolve(ctx, a) {
          ctx.emit('asl.fort.placed', { side: 'ru', counters: a.counters.map((c, i) => ({ ...c, id: `ru.fort${i + 1}`, side: 'ru' })) });
        },
      });
      r.action<Action & { id: string; hex: string }>({
        type: 'test.intoPillbox',
        decisionKinds: ['phase'],
        resolve(ctx, a) {
          ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex, sub: 'pb' } });
        },
      });
    },
  };
  it('the charge ends in the pillbox\'s hex, never inside it (A15.43, B30.44)', () => {
    const scenario: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
    const { engine, state } = game([ge('b', 'uO8', 'ge.467', B), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uO5' }], { scenario, startPhase: 'PFPh', extra: [placing] });
    let s = act(engine, state, { type: 'test.fortPlace', counters: [{ kind: 'pillbox', hex: 'uO5', hidden: false, ca: 0, pillbox: { capacity: 1, ca: 3, nca: 5 }, known: true } as FortPlacement] }).state;
    // (`known`: its contents Known, B30.7, so the squad inside is a Known enemy unit.)
    s = act(engine, s, { type: 'test.intoPillbox', id: 'r', hex: 'uO5' }).state;
    s = act(engine, s, { type: 'endPhase' }).state;
    expect(s.phase).toBe('MPh');
    expect(s.pieces['b']!.tags['charging']).toBe(true);
    s = act(engine, s, { type: 'move.start', units: ['b'] }).state;
    const go = (x: GameState, to: string) => {
      let y = act(engine, x, { type: 'move.step', to }).state;
      for (let i = 0; i < 10 && engine.currentDecision(y)?.owner === 'ru'; i++) y = act(engine, y, { type: 'defPass' }).state;
      return y;
    };
    s = go(go(go(s, 'uO7'), 'uO6'), 'uO5');
    expect(s.pieces['b']!.loc).toEqual({ kind: 'hex', hex: 'uO5' });
    expect(check(engine, s, { type: 'move.step', to: 'uO5:pb' })).not.toBeNull();
    expect(legal(engine, s, 'move.step')).toEqual([]);
    expect(check(engine, s, { type: 'move.end' })).toBeNull();
  });
});

describe('A15.431, A15.432: no PFPh fire, no Opportunity Fire, no APh move', () => {
  it('refused with the rule', () => {
    const p = game([ru('r', 'uJ8'), ge('g', 'uJ6')], { startPhase: 'PFPh' });
    expect(check(p.engine, p.state, { type: 'fire', decl: { units: ['r'], sw: [], target: 'uJ6' } })).toMatch(/never fires in its PFPh/);
    expect(check(p.engine, p.state, { type: 'fire.opportunity', units: ['r'] })).toMatch(/Opportunity Fire \(ASLRB A15.432\)/);
    const a = game([ru('r', 'uJ8'), ge('g', 'uJ6')], { startPhase: 'APh' });
    expect(check(a.engine, a.state, { type: 'advance', units: ['r'], to: 'uJ7' })).toMatch(/Good Order/);
    expect(legal(a.engine, a.state, 'advance').filter((x) => (x['units'] as string[]).includes('r'))).toEqual([]);
  });
});

describe('A11.4, A11.141, A11.2, A11.41, A20.2: berserk units in CC', () => {
  it('Lax and berserk: +2 on the Ambush dr and no leadership; never Withdraws; no capture by or of it; a created leader gives it no DRM', () => {
    const { engine, state } = game([ru('r', 'uJ4'), ru('l', 'uJ4', 'ru.L81', {}), ru('q', 'uJ5', 'ru.447', {}), ru('m', 'uJ5', 'ru.L81', {}), ru('six', 'uJ4', 'ru.L61', {}), ge('g', 'uJ4')], { startPhase: 'CCPh' });
    const env = engine.env(state);
    expect(env.query('cc.ambushDrm', { hex: 'uJ4', side: 'ru', units: ['r', 'l'] }, 0)).toBe(2);
    expect(env.query('cc.ambushDrm', { hex: 'uJ5', side: 'ru', units: ['q', 'm'] }, 0)).toBe(-1);
    // A11.141: no leadership DRM for a CC attack any of whose units is berserk.
    expect(env.query('cc.drm', { hex: 'uJ4', side: 'ru', attackers: ['r', 'l'], targets: ['g'] }, 0)).toBe(0);
    expect(env.query('cc.drm', { hex: 'uJ5', side: 'ru', attackers: ['q', 'm'], targets: ['g'] }, 0)).toBe(-1);
    expect(withdrawalIneligible(env, state.pieces['r']!)).toMatch(/Berserk: may never Withdraw/);
    expect(captureIllegal(env, ['r'], ['g'])).toMatch(/does not take prisoners/);
    expect(captureIllegal(env, ['g'], ['r'])).toMatch(/cannot be captured/);
    expect(env.query('cc.createdLeaderDrm', { leader: 'six', mmc: 'q' }, 0)).toBe(1);
    expect(env.query('cc.createdLeaderDrm', { leader: 'six', mmc: 'r' }, 0)).toBe(0);
  });
});

describe('A15.46, A20.4: back to normal', () => {
  it('its AFPh TPBF eliminates the last Known enemy in its Location', () => {
    // 4 FP × 3 TPBF ÷ 2 AFPh = 6: DR 2 is a KIA on the 6 column.
    const { engine, state } = game([ru('r', 'uJ4'), ge('h', 'uJ4', 'ge.247')], { startPhase: 'AFPh', dice: [1, 1] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['r'], sw: [], target: 'uJ4' } });
    expect(t.state.pieces['h']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['r']!.tags['berserk']).toBeUndefined();
    expect(ev<{ why: string }>(t.events, 'asl.berserk.ended')[0]!.why).toMatch(/AFPh attack eliminated every Known enemy unit in its Location \(ASLRB A15.46\)/);
  });

  it('prisoners in its Location are eliminated at the start of its fire phase, and it loses its berserk status (A20.4)', () => {
    const { state } = game([ru('r', 'uJ4'), { id: 'u', def: 'x.unarmed', side: 'ge', hex: 'uJ4' }, ge('g', 'uJ1')], { startPhase: 'AFPh' });
    expect(state.pieces['u']!.loc.kind).toBe('eliminated');
    expect(state.pieces['r']!.tags['berserk']).toBeUndefined();
  });
});

describe('the A8.41 EX: three berserk Russians charge X2', () => {
  it('Defensive First Fire, mandatory SFF and FPF, the 3-2-8 passing on Morale 10; AFPh TPBF halved, with no leader direction', () => {
    // X2 is uJ4, a stone building (+3 TEM): a German 4-6-7 with a LMG and an 8-1. The 6-2-8 charges from uJ6; the
    // 4-4-7 and the 7-0 from uI6.
    const terrain = { uJ4: { terrain: 'building-stone' } } as Record<string, HexTerrainSpec>;
    const { engine, state } = game(
      [ru('a', 'uJ6', 'ru.628'), ru('b', 'uI6'), ru('c', 'uI6', 'ru.L70'), ge('g', 'uJ4'), { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g' }, ge('l', 'uJ4', 'ge.L81')],
      { terrain },
    );
    const attacks = (evs: Ev) => ev<{ fp: number; drm: number; attack: { mode: string; target: string } }>(evs, 'sk1.fire.attack');
    expect(legal(engine, state, 'move.start').map((a) => a['units'])).toEqual([['a'], ['b', 'c']]);
    let s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uJ5' }).state;
    // First Fire in uJ5 by the 4-6-7 and its LMG directed by the 8-1: (4 + 3) × 2 PBF = 14 FP, -3 DRM (leader, FFNAM, FFMO).
    // Original DR 8: a K/2 on the fixture IFT (the EX's chart gives a K/3): Reduced to the 3-2-8 HS, which passes its 2MC
    // on 3+4 +2 = 9 with its berserk Morale of 10.
    engine.forceDice(3, 5, 3, 4);
    let t = act(engine, s, { type: 'defFire', decl: { units: ['g'], sw: ['lmg'], target: 'uJ5', directors: ['l'] } });
    expect(attacks(t.events)[0]).toMatchObject({ fp: 14, drm: -3 });
    expect(t.state.pieces['a']).toMatchObject({ defId: 'ru.328', tags: { berserk: true } });
    expect(t.state.pieces['a']!.tags['broken']).toBeUndefined();
    s = pass(engine, t.state);
    // It enters X2 (two MF), where it must be fired on again (A8.312): Subsequent First Fire, (4 + 3) × 3 TPBF ÷ 2 = 10½.
    t = act(engine, s, { type: 'move.step', to: 'uJ4' });
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'mandatoryTpbf', owner: 'ge' });
    const forced = legal(engine, t.state, 'tpbf.fire')[0]!;
    engine.forceDice(5, 6);
    t = act(engine, t.state, { type: 'tpbf.fire', decl: forced['decl'] });
    expect(attacks(t.events)[0]).toMatchObject({ fp: 10.5, drm: 2, attack: { mode: 'subsequentFirst', target: 'uJ4' } });
    s = pass(engine, t.state);
    // In the enemy Location: the charge is over.
    expect(legal(engine, s, 'move.step')).toEqual([]);
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    // The 4-4-7 and 7-0 charge together; entering X2 they are attacked by the Residual FP, then by FPF (A8.312).
    s = act(engine, s, { type: 'move.start', units: ['b', 'c'] }).state;
    // Two equally short routes, by uI5 or uJ5: the owner's pick.
    expect(legal(engine, s, 'move.step').map((a) => a['to'])).toEqual(['uI5', 'uJ5']);
    s = step(engine, s, 'uJ5');
    engine.forceDice(5, 6, 3, 4);
    t = act(engine, s, { type: 'move.step', to: 'uJ4' });
    for (let i = 0; i < 6 && engine.currentDecision(t.state)?.kind !== 'mandatoryTpbf' && engine.currentDecision(t.state)?.owner === 'ge'; i++) t = act(engine, t.state, { type: 'defPass' });
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'mandatoryTpbf', owner: 'ge' });
    const fpf = legal(engine, t.state, 'tpbf.fire')[0]!;
    t = act(engine, t.state, { type: 'tpbf.fire', decl: fpf['decl'] });
    expect(attacks(t.events)[0]).toMatchObject({ attack: { mode: 'fpf', target: 'uJ4' } });
    for (const u of ['a', 'b', 'c']) expect(t.state.pieces[u]!.tags['broken'], u).toBeUndefined();
    s = pass(engine, t.state);
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    // The AFPh: 7 × 3 TPBF ÷ 2 AFPh = 10½ FP, +3 TEM, no leader direction (A15.41-.42).
    s = until(engine, s, 'AFPh', 'ru');
    const fire = { type: 'fire', decl: { units: ['a', 'b'], sw: [], target: 'uJ4' } };
    expect(check(engine, s, { ...fire, decl: { ...fire.decl, units: ['a', 'b'], directors: ['c'] } })).toMatch(/Good Order|leadership benefit/);
    engine.forceDice(6, 5);
    t = act(engine, s, fire);
    expect(attacks(t.events)[0]).toMatchObject({ fp: 10.5, drm: 3 });
  });
});

describe('across turns: the charge, its Player Turn, the next ones', () => {
  it('charges, kills the enemy in its Location by AFPh TPBF and returns to normal; the next Player Turns it is fired on, fires and moves as any unit', () => {
    const { engine, state } = game([ru('r', 'uJ6'), ge('h', 'uJ4', 'ge.247'), ge('g2', 'uJ1')]);
    expect(startTargets(engine.env(state), ['r'], 'uJ6')).toEqual(['uJ4']);
    let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
    s = step(engine, s, 'uJ5');
    let t = act(engine, s, { type: 'move.step', to: 'uJ4' });
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'mandatoryTpbf' });
    engine.forceDice(6, 5);
    t = act(engine, t.state, { type: 'tpbf.fire', decl: legal(engine, t.state, 'tpbf.fire')[0]!['decl'] });
    s = pass(engine, t.state);
    expect(check(engine, s, { type: 'move.start', units: ['r'] })).not.toBeNull();
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    expect(s.pieces['r']!.tags['charging']).toBe('done');
    s = act(engine, s, { type: 'endPhase' }).state;
    // A Known enemy in its LOS at the end of its charge: still berserk; the MPh over, its charge tag gone.
    expect(s.pieces['r']!.tags).toMatchObject({ berserk: true });
    expect(s.pieces['r']!.tags['charging']).toBeUndefined();
    expect(s.hexMarkers['uJ4']?.['cc']).toBe(true);
    s = until(engine, s, 'AFPh', 'ru');
    // 4 × 3 TPBF ÷ 2 = 6 FP: DR 2 is a KIA (A15.432: "this TPBF is halved").
    engine.forceDice(1, 1);
    t = act(engine, s, { type: 'fire', decl: { units: ['r'], sw: [], target: 'uJ4' } });
    expect(t.state.pieces['h']!.loc.kind).toBe('eliminated');
    expect(t.state.pieces['r']!.tags['berserk']).toBeUndefined();
    expect(t.state.ext[CHARGE_RECORD]).toBeUndefined();
    // The German Player Turn: no tag of the charge left; the Russian squad is fired on as any unit.
    s = until(engine, t.state, 'PFPh', 'ge');
    for (const p of Object.values(s.pieces)) expect(p.tags['charging'], p.id).toBeUndefined();
    expect(check(engine, s, { type: 'fire', decl: { units: ['g2'], sw: [], target: 'uJ4' } })).toBeNull();
    // The next Russian Player Turn: it Prep Fires, or moves (with Double Time) as any unit.
    s = until(engine, s, 'PFPh', 'ru', 2);
    expect(s.pieces['r']!.loc).toMatchObject({ hex: 'uJ4' });
    expect(check(engine, s, { type: 'fire', decl: { units: ['r'], sw: [], target: 'uJ1' } })).toBeNull();
    s = until(engine, s, 'MPh', 'ru', 2);
    expect(s.pieces['r']!.tags['charging']).toBeUndefined();
    const m = act(engine, s, { type: 'move.start', units: ['r'], doubleTime: true }).state;
    expect(moveState(engine.env(m))!.allowance['r']).toBe(6);
    expect(moveState(engine.env(m))!.charge).toBeUndefined();
    expect(legal(engine, m, 'move.step').length).toBeGreaterThan(2);
  });
});

describe('A15.431: the route includes Bypass', () => {
  it('a charge whose only shortest route bypasses a woods hex: only the Bypass steps are offered, then the step out at the corner', () => {
    // Woods in uJ7, between uJ8 and the hex charged, uJ6: through the woods 2 + 1 MF, round by uI8-uI7 or uK8-uK7 3 MF,
    // in Bypass of uJ7 along two hexsides 1 MF and out into uJ6 1 MF.
    const { engine, state } = game([ru('r', 'uJ8'), ru('o', 'uA1', 'ru.447', {})], { terrain: { uJ7: { terrain: 'woods' } } as Record<string, HexTerrainSpec> });
    const s0 = { ...state, ext: { ...state.ext, [CHARGE_RECORD]: { r: 'uJ6' } }, pieces: { ...state.pieces, r: { ...state.pieces['r']!, tags: { ...state.pieces['r']!.tags, charging: true } } } };
    let s = act(engine, s0, { type: 'move.start', units: ['r'] }).state;
    expect(legal(engine, s, 'move.step').filter((a) => !a['bypass'])).toEqual([]);
    const byp = legal(engine, s, 'move.step').map((a) => (a['bypass'] as string[]).join('+')).sort();
    expect(byp).toEqual(['uI8', 'uI8+uI7', 'uK8', 'uK8+uK7']);
    expect(check(engine, s, { type: 'move.step', to: 'uJ7' })).toMatch(/not on a shortest route in MF to uJ6/);
    expect(check(engine, s, { type: 'move.step', to: 'uI8' })).toMatch(/not on a shortest route/);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'uJ7', bypass: ['uI8', 'uI7'] }).state);
    expect(moveState(engine.env(s))!.bypass).toBeTruthy();
    expect(legal(engine, s, 'move.step').map((a) => a['to'])).toEqual(['uJ6']);
    expect(check(engine, s, { type: 'move.step', to: 'uI7' })).toMatch(/not on a shortest route/);
    s = step(engine, s, 'uJ6');
    expect(s.pieces['r']!.loc).toMatchObject({ hex: 'uJ6' });
    expect(moveState(engine.env(s))!.spent['r']).toBe(2);
    expect(check(engine, s, { type: 'move.end' })).toBeNull();
  });
});

describe('A15.43: the equidistant target picked on the map', () => {
  it('a `charge.target` for each nearest Known enemy Location until one is picked; then only its route', () => {
    const { engine, state } = game([ru('r', 'uJ8'), ge('g', 'uJ4'), ge('h', 'uN8')]);
    expect(chargeTargets(engine.env(state))).toEqual({ units: ['r'], options: ['uJ4', 'uN8'], picked: null });
    let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
    expect(legal(engine, s, 'charge.target').map((a) => a['target'])).toEqual(['uJ4', 'uN8']);
    expect(check(engine, s, { type: 'charge.target', target: 'uJ5' })).toMatch(/not one of the nearest/);
    s = act(engine, s, { type: 'charge.target', target: 'uN8' }).state;
    expect(chargeTargets(engine.env(s))).toEqual({ units: ['r'], options: ['uN8'], picked: 'uN8' });
    expect(legal(engine, s, 'charge.target')).toEqual([]);
    expect(check(engine, s, { type: 'charge.target', target: 'uJ4' })).toMatch(/picked already/);
    expect(legal(engine, s, 'move.step').map((a) => a['to']).sort()).toEqual(['uK8', 'uK9']);
    expect(check(engine, s, { type: 'move.step', to: 'uJ7' })).toMatch(/not on a shortest route in MF to uN8/);
    // Picked at the start, the same.
    const t = act(engine, state, { type: 'move.start', units: ['r'], charge: 'uJ4' }).state;
    expect(chargeTargets(engine.env(t))!.picked).toBe('uJ4');
    expect(legal(engine, t, 'charge.target')).toEqual([]);
  });
});

describe('A15.45: no charge through a Blaze', () => {
  const blazing: RuleModule = {
    id: 'test.charge.blaze',
    install(r) {
      r.action<Action & { locs: string[] }>({
        type: 'test.blaze',
        decisionKinds: ['phase'],
        resolve(ctx, a) {
          for (const loc of a.locs) ctx.emit('asl.fire.blaze', { loc, blaze: { since: '1:ru:PFPh', kindledBy: null }, source: 'ssr' });
        },
      });
    },
  };
  const BH = { 'ru.447': { ...COUNTERS['ru.447']!, battleHardening: 'ru.458' } as CounterDef };
  const toMph = (pieces: PieceSpec[], locs: string[]) => {
    const g = makeEngine({ board: 'u', scenario: RU_VS_GE, modules: ASL, startPhase: 'PFPh', pieces, counters: { ...MORE, ...BH }, extra: [blazing] });
    let s = act(g.engine, g.state, { type: 'test.blaze', locs }).state;
    s = act(g.engine, s, { type: 'endPhase' }).state;
    expect(s.phase).toBe('MPh');
    return { engine: g.engine, s };
  };

  it('no route to the only Known enemy in its LOS: 15.44 applies, Battle Hardening instead (its owner may refuse)', () => {
    // Every hex round the 4-6-7 in uJ4 ablaze.
    const ring = ['uJ3', 'uK4', 'uK5', 'uJ5', 'uI5', 'uI4'];
    const { engine, s } = toMph([ru('r', 'uJ8'), ru('o', 'uA1', 'ru.447', {}), ge('g', 'uJ4')], ring);
    expect(s.pieces['r']!.tags['charging']).toBe(true);
    expect(noChargeRoute(engine.env(s), ['r'], 'uJ8')).toBe(true);
    expect(check(engine, s, { type: 'move.start', units: ['r'] })).toMatch(/Battle Hardens instead of charging \(ASLRB A15.45, A15.44\)/);
    expect(check(engine, s, { type: 'move.start', units: ['o'] })).toMatch(/charge first/);
    expect(legal(engine, s, 'charge.harden')).toEqual([expect.objectContaining({ units: ['r'] })]);
    let t = act(engine, s, { type: 'charge.harden', units: ['r'] });
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'asl.hobHarden', owner: 'ru' });
    t = act(engine, t.state, { type: 'hob.harden', accept: true });
    expect(t.state.pieces['r']).toMatchObject({ defId: 'ru.458' });
    expect(t.state.pieces['r']!.tags['berserk']).toBeUndefined();
    expect(t.state.pieces['r']!.tags['charging']).toBeUndefined();
    // Now a unit like any other: it and the others move.
    expect(check(engine, t.state, { type: 'move.start', units: ['o'] })).toBeNull();
    expect(check(engine, t.state, { type: 'move.start', units: ['r'], doubleTime: true })).toBeNull();
  });

  it('the nearest reached only round a Blaze: charged if that route is still shorter than the next nearest\'s, else the next nearest', () => {
    // A 4-6-7 three hexes off in uJ5, a Blaze in uJ6 on the way (round it: 4 MF); another 4-6-7 four hexes off.
    const near = toMph([ru('r', 'uJ8'), ge('a', 'uJ5'), ge('b', 'uN8')], ['uJ6']);
    expect(startTargets(near.engine.env(near.s), ['r'], 'uJ8')).toEqual(['uN8']);
    const far = toMph([ru('r', 'uJ8'), ge('a', 'uJ5'), ge('b', 'uP8')], ['uJ6']);
    expect(startTargets(far.engine.env(far.s), ['r'], 'uJ8')).toEqual(['uJ5']);
    // With no Blaze in the way, the nearest as ever.
    const open = toMph([ru('r', 'uJ8'), ge('a', 'uJ5'), ge('b', 'uN8')], []);
    expect(startTargets(open.engine.env(open.s), ['r'], 'uJ8')).toEqual(['uJ5']);
  });
});
