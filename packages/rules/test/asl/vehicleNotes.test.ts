import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { SD_SPENT, aslCoreModules, piecesModule, turnModule, vehicleMgDefs, vehicleMgUnavailable, type CounterDef, type FireDeclaration, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { crewMoraleOf } from '../../src/sk3/vehicleStatus';
import { COUNTERS, RU_VS_GE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Chapter H Vehicle Notes (full ASL):
 * - German Note K: the Tiger's inherent crew has Morale 9 ("ML:9" on the counter), an Armor Leader's still replacing it (D3.42).
 * - German Note O: the StuG IIIG(L)'s remote-controlled AAMG fires only while BU, never by a Rider, never at a target whose
 *   elevation advantage is greater than its range.
 * - German Note Q: its CMG is available only after 9/44.
 * - Russian Note J: the T-34/85's smoke dischargers are usable only once per scenario.
 * The Starter Kit reads none of them.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const TIGER: VehicleDef = { ...(COUNTERS['ge.pzvie'] as VehicleDef), crewMoralePrinted: 9, noteLetters: ['K'] };
const STUGL: VehicleDef = { ...(COUNTERS['ge.stgiiigl'] as VehicleDef), noteLetters: ['O', 'Q'] };
const T3485: VehicleDef = { ...(COUNTERS['ru.T34M43'] as VehicleDef), id: 'ru.T3485', name: 'T-34/85', smoke: [{ kind: 'sD', n: 6 }], noteLetters: ['J'] };
const counters: Record<string, CounterDef> = Object.fromEntries([TIGER, STUGL, T3485, ...vehicleMgDefs(STUGL)].map((d) => [d.id, d as CounterDef]));
const GE_RU = { ...RU_VS_GE, firstSide: 'ge' };

function game(pieces: PieceSpec[], opts: { asl?: boolean; date?: string; month?: number; phase?: string; first?: string; terrain?: Record<string, { terrain: string; elevation?: number }> } = {}) {
  return makeEngine({
    board: 'u',
    scenario: { ...GE_RU, firstSide: opts.first ?? 'ge', date: opts.date ?? 'November 1944', month: opts.month ?? 11 },
    modules: opts.asl === false ? SK : ASL,
    counters,
    startPhase: opts.phase ?? 'PFPh',
    pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uA1' }],
    dice: Array(400).fill(4),
    ...(opts.terrain ? { terrain: opts.terrain } : {}),
  }) as { engine: Engine; state: GameState };
}
const illegal = (engine: Engine, s: GameState, decl: Partial<FireDeclaration>) =>
  engine.env(s).query('fire.illegal', { decl: { units: [], sw: [], target: 'uQ7', ...decl } as FireDeclaration, mode: 'prep', side: 'ge' }, null);
/** Passes any Defensive First Fire chance the move gives the Germans. */
function pass(engine: Engine, s0: GameState): GameState {
  let s = s0;
  for (let i = 0; i < 10 && engine.currentDecision(s)?.owner === 'ge'; i++) s = act(engine, s, { type: 'defPass' }).state;
  return s;
}
const stug = (tags: Record<string, unknown> = {}): PieceSpec => ({ id: 's', def: 'ge.stgiiigl', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0, ...tags } });

describe('German Vehicle Note K: the Tiger crew\'s Morale 9', () => {
  it('full ASL checks on 9; the Starter Kit keeps the printed 8', () => {
    const tiger: PieceSpec = { id: 't', def: 'ge.pzvie', side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } };
    const asl = game([tiger]);
    expect(crewMoraleOf(asl.engine.env(asl.state), 't')).toBe(9);
    const sk = game([tiger], { asl: false });
    expect(crewMoraleOf(sk.engine.env(sk.state), 't')).toBe(8);
  });
});

describe('German Vehicle Note O: the remote-controlled AAMG', () => {
  it('fires only while BU: refused CE, allowed BU; the Starter Kit keeps D1.83\'s CE', () => {
    const ce = game([stug({ ce: true })]);
    expect(vehicleMgUnavailable(ce.engine.env(ce.state), 's.aamg')).toMatch(/only while Buttoned Up.*Note O/);
    expect(illegal(ce.engine, ce.state, { sw: ['s.aamg'] })).toMatch(/Note O/);
    const bu = game([stug()]);
    expect(vehicleMgUnavailable(bu.engine.env(bu.state), 's.aamg')).toBeNull();
    expect(illegal(bu.engine, bu.state, { sw: ['s.aamg'] })).toBeNull();
    const sk = game([stug()], { asl: false });
    expect(vehicleMgUnavailable(sk.engine.env(sk.state), 's.aamg')).toMatch(/Crew Exposed/);
  });

  it('is never fired by a Rider, a hero included', () => {
    const { engine, state } = game([stug(), { id: 'l', def: 'ge.L91', side: 'ge', aboard: 's', tags: { heroic: true } }]);
    const pieces = { ...state.pieces, l: { ...state.pieces['l']!, loc: { kind: 'aboard' as const, by: 's', as: 'rider' as const } } };
    const s = { ...state, pieces };
    expect(illegal(engine, s, { sw: ['s.aamg'], vehicleMgBy: { 's.aamg': 'l' } })).toMatch(/never by a Rider.*Note O/);
  });

  it('not at a target whose elevation advantage is greater than its range: 2 levels up 1 hex away is refused, 2 hexes away is not', () => {
    const near = game([stug()], { terrain: { uQ6: { terrain: 'open', elevation: 2 } } });
    expect(illegal(near.engine, near.state, { sw: ['s.aamg'], target: 'uQ6' })).toMatch(/elevation advantage \(2\) is greater than its range \(1\).*Note O/);
    const far = game([stug()], { terrain: { uQ7: { terrain: 'open', elevation: 2 } } });
    expect(illegal(far.engine, far.state, { sw: ['s.aamg'] }) ?? '').not.toMatch(/Note O/);
  });

  it('fires BU in the PFPh, and fires again in its next Player Turn', () => {
    const { engine, state } = game([stug()]);
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'fire' && (a as unknown as { decl: FireDeclaration }).decl.sw.includes('s.aamg'))).toBe(true);
    let s = act(engine, state, { type: 'fire', decl: { units: [], sw: ['s.aamg'], target: 'uQ7' } }).state;
    expect(illegal(engine, s, { sw: ['s.aamg'] })).not.toBeNull();
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s.pieces['s']!.tags['ce']).toBeUndefined();
    expect(illegal(engine, s, { sw: ['s.aamg'] })).toBeNull();
  });
});

describe('German Vehicle Note Q: the CMG only after 9/44', () => {
  it('refused in September 1944, allowed in October; the Starter Kit has no date for it', () => {
    const sep = game([stug()], { date: '20 September 1944', month: 9 });
    expect(vehicleMgUnavailable(sep.engine.env(sep.state), 's.cmg')).toMatch(/only after 9\/44.*Note Q/);
    const oct = game([stug()], { date: '2 October 1944', month: 10 });
    expect(vehicleMgUnavailable(oct.engine.env(oct.state), 's.cmg')).toBeNull();
    const y45 = game([stug()], { date: '14 January 1945', month: 1 });
    expect(vehicleMgUnavailable(y45.engine.env(y45.state), 's.cmg')).toBeNull();
    const sk = game([stug()], { asl: false, date: '20 September 1944', month: 9 });
    expect(vehicleMgUnavailable(sk.engine.env(sk.state), 's.cmg')).toBeNull();
  });
});

describe('Russian Vehicle Note J: smoke dischargers once per scenario', () => {
  it('used in one MPh, refused in the next Russian MPh; the tag lasts', () => {
    const { engine, state } = game([{ id: 't', def: 'ru.T3485', side: 'ru', hex: 'uK5', tags: { vca: 0, ca: 0 } }], { first: 'ru', phase: 'MPh' });
    let s = pass(engine, act(engine, state, { type: 'vmove.start', vehicle: 't' }).state);
    expect(engine.validate(s, { type: 'vmove.smoke', side: 'ru', decisionId: engine.currentDecision(s)!.id } as never)).toBeNull();
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.smoke')).toBe(true);
    const r = act(engine, s, { type: 'vmove.smoke' });
    r.state = pass(engine, r.state);
    expect(r.events.find((e) => e.type === 'sk3.vehicle.smoke')?.payload).toMatchObject({ vehicle: 't', kind: 'sD' });
    expect(r.state.pieces['t']!.tags[SD_SPENT]).toBe(true);
    s = playTo(engine, r.state, 'ru', 'MPh');
    expect(s.pieces['t']!.tags[SD_SPENT]).toBe(true);
    s = pass(engine, act(engine, s, { type: 'vmove.start', vehicle: 't' }).state);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.smoke')).toBe(false);
    expect(engine.validate(s, { type: 'vmove.smoke', side: 'ru', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/once per scenario.*Note J/);
    // The T-34 still moves.
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.step' || a.type === 'vmove.turn')).toBe(true);
  });
});
