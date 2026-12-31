import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { ARMORED_ASSAULTED, CZ_DEF, CZ_DEF_ID, armoredAssaultCapRefusal, aslConcealmentModules, aslCoreModules, searchIllegal, moveState, piecesModule, playerTurnLeftovers, turnModule, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { buildAttack } from '../../src/sk1/fire';
import { movingInfo } from '../../src/sk1/movement';
import { firstFireShotTargets, firstFireTargets } from '../../src/sk1/moveState';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Armored Assault (ASLRB D9.31) on board u, all Open Ground but for the building in uK2 and the woods in uK1: a Russian 4-4-7
 * (4 MF) beneath a T-34 in uK5 moves with it up column K, a German 4-6-7 in uK9 watching.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
const TERRAIN: Record<string, HexTerrainSpec> = { uK2: { terrain: 'building-stone', buildingId: 'b1', building: { upper: 0 } }, uK1: { terrain: 'woods' } };
const T34: PieceSpec = { id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca: 0, ca: 0 } };
const SQUAD: PieceSpec = { id: 'q', def: 'ru.447', side: 'ru', hex: 'uK5' };
const GER: PieceSpec = { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK9' };
const bed = (pieces: PieceSpec[] = [T34, SQUAD, GER], ssr?: unknown[]) =>
  makeEngine({ board: 'u', terrain: TERRAIN, scenario: { ...SCENARIO, ...(ssr ? { ssr } : {}) } as unknown as Partial<ScenarioDef>, modules: ASL, startPhase: 'MPh', pieces });
const pass = (engine: Engine, s: GameState) => {
  for (let i = 0; i < 20 && engine.currentDecision(s)?.owner === 'ge'; i++) {
    const legal = engine.legalActions(s, 'ge');
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'endPhase');
    if (!a) break;
    s = act(engine, s, a).state;
  }
  return s;
};
const aa = (s: GameState) => moveState({ state: s } as never)?.armoredAssault;
const spentMp = (s: GameState) => (s.ext['sk1.move'] as { spent: Record<string, number> }).spent['v'] ?? 0;

function declared(pieces?: PieceSpec[], extra: Partial<Action> = {}) {
  const { engine, state } = bed(pieces);
  engine.forceDice(3, 3);
  const s = pass(engine, act(engine, state, { type: 'move.armoredAssault', vehicle: 'v', units: ['q'], ...extra } as never).state);
  return { engine, s };
}
const step = (engine: Engine, s: GameState, to: string) => pass(engine, act(engine, s, { type: 'move.step', to }).state);

describe('D9.31: declaring Armored Assault', () => {
  it('is offered for the Infantry beneath the AFV at the start of the MPh, and starts the AFV with them', () => {
    const { engine, state } = bed();
    const offer = engine.legalActions(state, 'ru').find((a) => a.type === 'move.armoredAssault');
    expect(offer).toMatchObject({ vehicle: 'v', units: ['q'] });
    const { s } = declared();
    expect(aa(s)).toMatchObject({ afv: 'v', units: ['q'], cap: 4, capSpent: 0 });
    expect(moveState({ state: s } as never)?.units).toEqual(['v']);
    // The start MP is no First Fire opportunity against the Infantry (Q&A to A8.1 & D9.31).
    expect(firstFireTargets(engine.env(s), moveState({ state: s } as never)!)).toEqual(['v']);
  });

  it('is refused for Infantry not beneath it, an unarmored vehicle, and Russians under Early War Doctrine (A25.212)', () => {
    const { engine, state } = bed([T34, { ...SQUAD, hex: 'uK6' }, GER]);
    expect(engine.legalActions(state, 'ru').some((a) => a.type === 'move.armoredAssault')).toBe(false);
    expect(engine.validate(state, { type: 'move.armoredAssault', vehicle: 'v', units: ['q'], side: 'ru', decisionId: engine.currentDecision(state)!.id } as never)).toMatch(/beneath/);
    const ewd = bed(undefined, [{ module: 'early-war-doctrine', params: { side: 'ru' } }]);
    const why = ewd.engine.validate(ewd.state, { type: 'move.armoredAssault', vehicle: 'v', units: ['q'], side: 'ru', decisionId: ewd.engine.currentDecision(ewd.state)!.id } as never);
    expect(why).toMatch(/A25\.212/);
    expect(ewd.engine.legalActions(ewd.state, 'ru').some((a) => a.type === 'move.armoredAssault')).toBe(false);
  });
});

describe('D9.31: moving together', () => {
  it('the squad enters each hex with the T-34 and is a First Fire target there: FFNAM, no FFMO, +1 for the AFV', () => {
    const { engine, s: s0 } = declared();
    const s = step(engine, s0, 'uK4');
    expect(s.pieces['q']!.loc).toMatchObject({ kind: 'hex', hex: 'uK4' });
    expect(aa(s)).toMatchObject({ units: ['q'], hex: 'uK4', capSpent: 1, exposed: true });
    expect(aa(s)!.spent['q']).toBe(1);
    const env = engine.env(s);
    const ms = moveState(env)!;
    expect(firstFireTargets(env, ms).sort()).toEqual(['q', 'v']);
    const info = movingInfo(env, ms);
    expect(info).toMatchObject({ armoredAssault: true });
    expect(info.vehicle).toBeUndefined();
    const attack = buildAttack(env, { units: ['g'], sw: [], target: 'uK4' } as never, 'first', 'ge', firstFireTargets(env, ms), info);
    const drm = env.explain('fire.drm', { attack }, 0).trace.filter((t) => !t.suppressedBy).map((t) => t.id);
    expect(drm).toContain('sk1.drm.ffnam');
    expect(drm).not.toContain('sk1.drm.ffmo');
    const unit = env.explain('fire.unitDrm', { attack, unit: 'q' }, 0).trace.filter((t) => !t.suppressedBy).map((t) => t.id);
    expect(unit).toContain('sk3.drm.afv-cover');
  });

  it('the AFV may go no farther than the squad could have: 4 MF of Open Ground, and still capped after the squad stops', () => {
    const { engine, s: s0 } = declared();
    let s = step(engine, s0, 'uK4');
    // The squad stops in uK4; the T-34 goes on alone.
    s = act(engine, s, { type: 'move.armoredAssault.leave', units: ['q'], wait: false }).state;
    expect(s.pieces['q']!.tags['moved']).toBe(true);
    expect(aa(s)!.units).toEqual([]);
    s = step(engine, s, 'uK3');
    // Into the stone building the squad would have paid 2 MF: 1 + 1 + 2 = 4, still within its 4.
    s = step(engine, s, 'uK2');
    expect(s.pieces['v']!.loc).toMatchObject({ hex: 'uK2' });
    expect(aa(s)!.capSpent).toBe(4);
    const legal = engine.legalActions(s, 'ru').filter((a) => a.type === 'move.step');
    // Neither into the woods (2 MF), nor round them in VBM (1 MF more for the squad, Q&A to D2.3 & D9.31).
    expect(legal.some((x) => (x as unknown as { to: string }).to === 'uK1')).toBe(false);
    const why = engine.validate(s, { type: 'move.step', to: 'uK1', bypass: ['uL1'], side: 'ru', decisionId: engine.currentDecision(s)!.id } as never);
    expect(why).toMatch(/D9\.31/);
    expect(spentMp(s)).toBeLessThan(16);
  });

  it('a squad that splits off waits and moves on alone with its MF left once the T-34 is done (A4.2)', () => {
    const { engine, s: s0 } = declared();
    let s = step(engine, s0, 'uK4');
    s = act(engine, s, { type: 'move.armoredAssault.leave', units: ['q'], wait: true }).state;
    expect(s.pieces['q']!.tags['moved']).toBeUndefined();
    s = pass(engine, act(engine, s, { type: 'vmove.stop' }).state);
    s = pass(engine, act(engine, s, { type: 'vmove.end' }).state);
    const ms = moveState({ state: s } as never);
    expect(ms?.units).toEqual(['q']);
    expect(ms!.spent['q']).toBe(1);
    s = step(engine, s, 'uL4');
    expect(s.pieces['q']!.loc).toMatchObject({ hex: 'uL4' });
  });

  it('"or vice versa" (D14.331): the squad breaks off and finishes its MPh first; the T-34 then goes on with its MP left', () => {
    const { engine, s: s0 } = declared();
    let s = step(engine, s0, 'uK4');
    s = act(engine, s, { type: 'move.armoredAssault.leave', units: ['q'], wait: true, postpone: 'vehicles' }).state;
    expect(moveState({ state: s } as never)?.units).toEqual(['q']);
    s = step(engine, s, 'uL4');
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    expect(s.pieces['q']!.tags['moved']).toBe(true);
    // The T-34 resumes in uK4.
    expect(moveState({ state: s } as never)?.units).toEqual(['v']);
    s = step(engine, s, 'uK3');
    expect(s.pieces['v']!.loc).toMatchObject({ hex: 'uK3' });
  });

  it('the T-34 stops beside the squad: in the DFPh the squad has its +1; next Player Turn the mark is gone and both move again', () => {
    const { engine, s: s0 } = declared();
    let s = step(engine, s0, 'uK4');
    s = pass(engine, act(engine, s, { type: 'vmove.stop' }).state);
    s = pass(engine, act(engine, s, { type: 'vmove.end' }).state);
    expect(s.pieces['q']!.tags[ARMORED_ASSAULTED]).toBe('v');
    expect(s.pieces['q']!.tags['moved']).toBe(true);
    expect(aa(s)).toBeUndefined();
    s = playTo(engine, s, 'ru', 'DFPh');
    const env = engine.env(s);
    expect(env.query('vehicle.coverDespiteMotion', { unit: 'q', vehicle: 'v' }, false)).toBe(true);
    const attack = buildAttack(env, { units: ['g'], sw: [], target: 'uK4' } as never, 'final', 'ge');
    expect(env.explain('fire.unitDrm', { attack, unit: 'q' }, 0).trace.filter((t) => !t.suppressedBy).map((t) => t.id)).toContain('sk3.drm.afv-cover');
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.pieces['q']!.tags[ARMORED_ASSAULTED]).toBeUndefined();
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ru', 'MPh');
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.armoredAssault')).toBe(true);
    s = pass(engine, act(engine, s, { type: 'move.start', units: ['q'] }).state);
    s = step(engine, s, 'uL4');
    expect(s.pieces['q']!.loc).toMatchObject({ hex: 'uL4' });
  });
});

describe('Q&A to A4.8, A12.152 & D9.31: Infantry Searching while in Armored Assault', () => {
  const ASL_SEARCH: RuleModule[] = [...ASL, ...aslConcealmentModules];
  const bedS = (pieces: PieceSpec[] = [T34, SQUAD, GER]) =>
    makeEngine({ board: 'u', terrain: TERRAIN, scenario: SCENARIO as unknown as Partial<ScenarioDef>, modules: ASL_SEARCH, startPhase: 'MPh', pieces });
  const declaredS = () => {
    const { engine, state } = bedS();
    engine.forceDice(3, 3);
    return { engine, s: pass(engine, act(engine, state, { type: 'move.armoredAssault', vehicle: 'v', units: ['q'] } as never).state) };
  };
  it('the squad with the T-34 Searches in a new hex: its MF on the Armored Assault record, the AFV\'s move ends there; the next Player Turn both move', () => {
    const { engine, s: s0 } = declaredS();
    let s = step(engine, s0, 'uK4');
    expect(searchIllegal(engine.env(s))).toBeNull();
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.search')).toBe(true);
    const spentBefore = spentMp(s);
    const before = aa(s)!.spent['q'] ?? 0;
    engine.forceDice(6);
    const r = act(engine, s, { type: 'move.search' });
    expect(r.events.some((e) => e.type === 'asl.search' && (e.payload as { units: string[] }).units.includes('q'))).toBe(true);
    const st = r.events.filter((e) => e.type === 'sk1.move.state').map((e) => (e.payload as { state: { armoredAssault?: { spent: Record<string, number> }; spent: Record<string, number> } | null }).state);
    const charged = st.find((x) => x?.armoredAssault && x.armoredAssault.spent['q'] === before + 1);
    expect(charged).toBeDefined();
    expect(charged!.spent['v'] ?? 0).toBe(spentBefore);
    s = pass(engine, r.state);
    for (let i = 0; i < 10 && engine.currentDecision(s)?.owner === 'ru' && engine.currentDecision(s)?.kind !== 'phase'; i++) {
      const legal = engine.legalActions(s, 'ru');
      s = act(engine, s, legal.find((a) => a.type === 'search.hexes') ?? legal[0]!).state;
      s = pass(engine, s);
    }
    expect(s.pieces['q']!.tags['ti']).toBe(true);
    // The AFV goes no farther: its move is over, the squad in its hex.
    expect(moveState({ state: s } as never)?.units[0] === 'v').toBe(false);
    expect(s.pieces['v']!.loc).toMatchObject({ hex: 'uK4' });
    expect(s.pieces['q']!.loc).toMatchObject({ hex: 'uK4' });
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.pieces['q']!.tags['ti']).toBeUndefined();
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('q'))).toBe(true);
  });

  it('an AFV moving without Infantry offers no Search', () => {
    const { engine, state } = bedS();
    const s = pass(engine, act(engine, state, { type: 'vmove.start', vehicle: 'v' } as never).state);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.search')).toBe(false);
  });
});

describe('D9.31 with A4.61: Armored Assault with Assault Movement', () => {
  const ffDrms = (engine: Engine, s: GameState) => {
    const env = engine.env(s);
    const ms = moveState(env)!;
    const attack = buildAttack(env, { units: ['g'], sw: [], target: 'uK4' } as never, 'first', 'ge', firstFireTargets(env, ms), movingInfo(env, ms));
    return env.explain('fire.drm', { attack }, 0).trace.filter((t) => !t.suppressedBy).map((t) => t.id);
  };

  it('"subject to FFNAM (unless Assault Movement is declared)": no FFNAM and no FFMO in uK4; the T-34 goes one hex only', () => {
    const { engine, s: s0 } = declared(undefined, { assault: true } as never);
    expect(aa(s0)).toMatchObject({ assault: true, cap: 4 });
    const s = step(engine, s0, 'uK4');
    expect(s.pieces['q']!.loc).toMatchObject({ hex: 'uK4' });
    const drm = ffDrms(engine, s);
    expect(drm).not.toContain('sk1.drm.ffnam');
    expect(drm).not.toContain('sk1.drm.ffmo');
    // A4.61: the Infantry move one Location at most, so the AFV goes no farther.
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.step')).toBe(false);
    expect(engine.validate(s, { type: 'move.step', to: 'uK3', side: 'ru', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/A4\.61/);
    // The plain declaration keeps FFNAM (the earlier test), and Double Time with Assault Movement is refused.
    const { engine: e2, state } = bed();
    // The engine's list offers all three declarations, as the wheel does.
    expect(e2.legalActions(state, 'ru').filter((a) => a.type === 'move.armoredAssault').map((a) => [a['doubleTime'], a['assault']])).toEqual([[undefined, undefined], [true, undefined], [undefined, true]]);
    expect(e2.validate(state, { type: 'move.armoredAssault', vehicle: 'v', units: ['q'], assault: true, doubleTime: true, side: 'ru', decisionId: e2.currentDecision(state)!.id } as never)).toMatch(/exclusive/);
  });

  it('never all their MF (A4.61): a squad with 1 MF left of a 2 MF building stays behind; the AFV may not enter a hex that takes all of the cap', () => {
    const { engine, s: s0 } = declared([{ ...T34, hex: 'uK3' }, { ...SQUAD, hex: 'uK3' }, GER], { assault: true } as never);
    // uK2 is a stone building: 2 MF of the squad's 4 is fine.
    expect(engine.validate(s0, { type: 'move.step', to: 'uK2', side: 'ru', decisionId: engine.currentDecision(s0)!.id } as never)).toBeNull();
    const ms = moveState(engine.env(s0))!;
    const capped = { ...ms, armoredAssault: { ...ms.armoredAssault!, cap: 2 } };
    expect(armoredAssaultCapRefusal(engine.env(s0), capped, 'uK2')).toMatch(/could not have used all their MF/);
  });

  it('a concealed squad keeps its "?" moving into Open Ground in the German\'s LOS with Assault Movement (Q&A to A12.14, A12.141 & D9.31), and loses it without', () => {
    const ASL_CZ: RuleModule[] = [...ASL, ...aslConcealmentModules];
    const run = (assault: boolean) => {
      const { engine, state } = makeEngine({ board: 'u', terrain: TERRAIN, scenario: SCENARIO as unknown as Partial<ScenarioDef>, modules: ASL_CZ, startPhase: 'MPh', counters: { [CZ_DEF_ID]: CZ_DEF }, pieces: [T34, { ...SQUAD, tags: { concealed: true } }, { id: 'c1', def: CZ_DEF_ID, side: 'ru', hex: 'uK5' }, GER] });
      let s = act(engine, state, { type: 'move.armoredAssault', vehicle: 'v', units: ['q'], ...(assault ? { assault: true } : {}) } as never).state;
      s = pass(engine, s);
      s = act(engine, s, { type: 'move.step', to: 'uK4' }).state;
      expect(s.pieces['q']!.loc).toMatchObject({ hex: 'uK4' });
      return s.pieces['q']!.tags['concealed'] === true;
    };
    expect(run(true)).toBe(true);
    expect(run(false)).toBe(false);
  });

  it('A12.11: a concealed squad\'s "?" goes with it and the T-34 hex by hex, splits off when part of the stack stays, and is there the next Player Turn', () => {
    const ASL_CZ: RuleModule[] = [...ASL, ...aslConcealmentModules];
    const cz = (s: GameState, hex: string) => Object.values(s.pieces).filter((p) => p.defId === CZ_DEF_ID && p.loc.kind === 'hex' && p.loc.hex === hex).map((p) => p.id);
    const game = (pieces: PieceSpec[]) => makeEngine({ board: 'u', terrain: TERRAIN, scenario: SCENARIO as unknown as Partial<ScenarioDef>, modules: ASL_CZ, startPhase: 'MPh', counters: { [CZ_DEF_ID]: CZ_DEF }, pieces: [T34, ...pieces, { id: 'c1', def: CZ_DEF_ID, side: 'ru', hex: 'uK5' }, { ...GER, hex: 'uY10' }] });
    const { engine, state } = game([{ ...SQUAD, tags: { concealed: true } }]);
    let s = pass(engine, act(engine, state, { type: 'move.armoredAssault', vehicle: 'v', units: ['q'], assault: true } as never).state);
    s = step(engine, s, 'uK4');
    expect(s.pieces['q']!.tags['concealed']).toBe(true);
    expect(cz(s, 'uK4')).toEqual(['c1']);
    expect(cz(s, 'uK5')).toEqual([]);
    s = pass(engine, act(engine, s, { type: 'vmove.stop' }).state);
    s = pass(engine, act(engine, s, { type: 'vmove.end' }).state);
    s = playTo(engine, s, 'ru', 'MPh');
    expect(cz(s, 'uK4')).toEqual(['c1']);
    // Two concealed squads beneath it, one going: the stack splits, the mover under a "?" of its own (A12.11).
    const two = game([{ ...SQUAD, tags: { concealed: true } }, { id: 'q2', def: 'ru.447', side: 'ru', hex: 'uK5', tags: { concealed: true } }]);
    let t = pass(two.engine, act(two.engine, two.state, { type: 'move.armoredAssault', vehicle: 'v', units: ['q'], assault: true } as never).state);
    t = step(two.engine, t, 'uK4');
    expect(cz(t, 'uK5')).toEqual(['c1']);
    expect(cz(t, 'uK4')).toHaveLength(1);
    expect(t.pieces['q']!.tags['concealed']).toBe(true);
  });

  it('into the next Player Turn: the squad\'s MPh ends with the T-34\'s; next MPh both move normally, with nothing left over', () => {
    const { engine, s: s0 } = declared(undefined, { assault: true } as never);
    let s = step(engine, s0, 'uK4');
    s = pass(engine, act(engine, s, { type: 'vmove.stop' }).state);
    s = pass(engine, act(engine, s, { type: 'vmove.end' }).state);
    expect(s.pieces['q']!.tags['moved']).toBe(true);
    expect(s.pieces['q']!.tags[ARMORED_ASSAULTED]).toBe('v');
    s = playTo(engine, s, 'ge', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ru', 'MPh');
    s = pass(engine, act(engine, s, { type: 'move.start', units: ['q'] }).state);
    s = step(engine, s, 'uK3');
    s = step(engine, s, 'uL3');
    expect(s.pieces['q']!.loc).toMatchObject({ hex: 'uL3' });
  });
});

describe('D9.31 EX with A4.5: Double Time declared on the way', () => {
  it('the squad Double Times in uK4: CX, one MF more, and the T-34 may go one MF farther with it', () => {
    const { engine, s: s0 } = declared();
    let s = step(engine, s0, 'uK4');
    const offer = engine.legalActions(s, 'ru').find((a) => a.type === 'move.doubleTime');
    expect(offer).toMatchObject({ units: ['q'] });
    s = pass(engine, act(engine, s, { type: 'move.doubleTime', units: ['q'] } as never).state);
    expect(s.pieces['q']!.tags['cx']).toBe(true);
    expect(aa(s)).toMatchObject({ cap: 5, capSpent: 1 });
    expect(aa(s)!.allowance['q']).toBe(5);
    // Once only (A4.5: not when CX).
    expect(engine.validate(s, { type: 'move.doubleTime', units: ['q'], side: 'ru', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/Double Timing|CX/);
    // uK3 (1), the building uK2 (2): 4 of 5; the woods uK1 (2) still too far, but one more Open Ground hex is not.
    s = step(engine, s, 'uK3');
    s = step(engine, s, 'uK2');
    expect(aa(s)).toMatchObject({ units: ['q'], capSpent: 4 });
    const steps = engine.legalActions(s, 'ru').filter((a) => a.type === 'move.step' && !a['bypass']).map((a) => a['to']);
    expect(steps).not.toContain('uK1');
    expect(steps.length).toBeGreaterThan(0);
  });

  it('D14.331 with the EX: the squad breaks off first and Double Times; the waiting T-34\'s cap rises with it', () => {
    const { engine, s: s0 } = declared();
    let s = step(engine, s0, 'uK4');
    s = act(engine, s, { type: 'move.armoredAssault.leave', units: ['q'], wait: true, postpone: 'vehicles' }).state;
    s = pass(engine, act(engine, s, { type: 'move.doubleTime', units: ['q'] } as never).state);
    const waiting = (s.ext['sk1.move.waiting'] as { armoredAssault?: { cap: number } }[]).find((x) => x.armoredAssault);
    expect(waiting!.armoredAssault!.cap).toBe(5);
    s = pass(engine, act(engine, s, { type: 'move.end' }).state);
    expect(moveState({ state: s } as never)?.units).toEqual(['v']);
    expect(aa(s)).toMatchObject({ cap: 5, capSpent: 1 });
  });

  it('into the next Player Turn: the CX counter comes off for the German turn\'s end, and next MPh the squad moves with its 4 MF', () => {
    const { engine, s: s0 } = declared();
    let s = step(engine, s0, 'uK4');
    s = pass(engine, act(engine, s, { type: 'move.doubleTime', units: ['q'] } as never).state);
    s = pass(engine, act(engine, s, { type: 'vmove.stop' }).state);
    s = pass(engine, act(engine, s, { type: 'vmove.end' }).state);
    expect(s.ext['sk1.move']).toBeUndefined();
    s = playTo(engine, s, 'ge', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.pieces['q']!.tags['cx']).toBeUndefined();
    s = pass(engine, act(engine, s, { type: 'move.start', units: ['q'] }).state);
    expect(moveState({ state: s } as never)!.allowance['q']).toBe(4);
  });
});

describe('Q&A to A8.3 & D9.31: a second First Fire on the AFV\'s further MP affects only the AFV', () => {
  it('the 4-6-7 fires at uK4 (the squad\'s 1 MF there); the T-34 turns there (1 MP more); its Subsequent First Fire attacks the T-34 alone', () => {
    const { engine, state } = bed();
    let s = pass(engine, act(engine, state, { type: 'move.armoredAssault', vehicle: 'v', units: ['q'] } as never).state);
    s = act(engine, s, { type: 'move.step', to: 'uK4' }).state;
    expect(firstFireShotTargets(engine.env(s), moveState(engine.env(s))!, ['g']).sort()).toEqual(['q', 'v']);
    engine.forceDice(6, 5);
    let r = act(engine, s, { type: 'defFire', decl: { units: ['g'], sw: [], target: 'uK4' } } as never);
    expect(r.events.filter((e) => e.type === 'sk1.fire.result').map((e) => (e.payload as { unit: string }).unit).sort()).toEqual(['q', 'v']);
    s = act(engine, r.state, { type: 'vmove.turn', vca: 1 } as never).state;
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'defFire')).toBe(true);
    expect(firstFireShotTargets(engine.env(s), moveState(engine.env(s))!, ['g'])).toEqual(['v']);
    engine.forceDice(6, 5);
    r = act(engine, s, { type: 'defFire', decl: { units: ['g'], sw: [], target: 'uK4' } } as never);
    expect(r.events.filter((e) => e.type === 'sk1.fire.result').map((e) => (e.payload as { unit: string }).unit)).toEqual(['v']);
    // A squad that spent 2 MF here (the building) could be fired on twice.
    const ms = moveState(engine.env(r.state))!;
    const two = { ...ms, armoredAssault: { ...ms.armoredAssault!, mfHere: { q: 2 } }, firedHere: { g: 1 } };
    expect(firstFireShotTargets(engine.env(r.state), two, ['g']).sort()).toEqual(['q', 'v']);
  });
});
