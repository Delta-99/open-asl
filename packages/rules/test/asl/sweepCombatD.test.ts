import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { armoredCupolaDef, aslConcealmentModules, aslCoreModules, cdwsIllegal, piecesModule, shotOutlook, turnModule, vehicleMgDefs, vehicleMgUnavailable, type CounterDef, type ScenarioDef, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as FX, RU_VS_GE, TABLES, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Chapter D combat rules, one block each: D1.321 (RST), D1.7-D1.75 (Target Size), D2.41 (a Motion vehicle as a DC target and
 * as terrain), D3.51 with its Q&A (a target that moved is "another target"), D3.7 with its Q&A (repair in Melee), D5.8 (crew
 * FP after the crew fired from its vehicle), D5.41 (Abandonment and capture), D7.213 (no vehicle CC during CC Reaction
 * Fire) and D9.5 (CC vs an Armored Cupola).
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules, ...aslConcealmentModules];
const GE_FIRST: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
type R = { events: GameEvent[] | { type: string; payload: unknown }[] };
const evs = (r: R, type: string) => (r.events as { type: string; payload: unknown }[]).filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
/** Play on, every decision answered by a pass or a phase end first, until `done`. */
function playUntil(engine: Engine, s0: GameState, done: (s: GameState) => boolean, pick?: (legal: Action[], s: GameState) => Action | undefined): GameState {
  let s = s0;
  for (let i = 0; i < 400 && !done(s); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner) as Action[];
    const a = pick?.(legal, s) ?? legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'cc.stay' || x.type === 'cc.announced' || x.type === 'cc.arranged' || x.type === 'gunDuel.decline') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'cc.declare') ?? legal[0]!;
    s = act(engine, s, a).state;
  }
  return s;
}

describe('D1.321 RST: neither the MA nor the CMG fires while CE', () => {
  // The T-34 M43 (RST) in Q7, a German squad in Q5.
  const bed = (ce: boolean) =>
    makeEngine({
      board: 'u',
      scenario: RU_VS_GE,
      modules: ASL,
      startPhase: 'PFPh',
      pieces: [
        { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uQ7', tags: { vca: 0, ca: 0, ...(ce ? { ce: true } : {}) } },
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ5' },
      ],
    });
  const usesCmg = (a: Action) => a.type === 'fire' && ((a['decl'] as { sw: string[] }).sw ?? []).includes('t.cmg');

  it('CE: the CMG is refused at the squad with the reason, and never offered; the BMG is not barred; the MA is refused', () => {
    const { engine, state } = bed(true);
    const env = engine.env(state);
    expect(vehicleMgUnavailable(env, 't.cmg')).toMatch(/Restricted Slow Traverse/);
    expect(vehicleMgUnavailable(env, 't.bmg')).toBeNull();
    const why = env.query('fire.illegal', { decl: { units: [], sw: ['t.cmg'], target: 'uQ5' }, mode: 'prep', side: 'ru' }, null);
    expect(why).toMatch(/Restricted Slow Traverse/);
    expect((engine.legalActions(state, 'ru') as Action[]).some(usesCmg)).toBe(false);
    expect(env.query('ordnance.illegal', { shot: { weapon: 't', target: 'uQ5', targetType: 'ITT' }, mode: 'prep', side: 'ru' }, null)).toMatch(/cannot fire its MA while Crew Exposed/);
  });

  it('Buttoned Up: the CMG fires at the squad', () => {
    const { engine, state } = bed(false);
    expect(vehicleMgUnavailable(engine.env(state), 't.cmg')).toBeNull();
    expect((engine.legalActions(state, 'ru') as Action[]).some(usesCmg)).toBe(true);
  });
});

describe('D1.7-D1.75 Target Size: the Case P To Hit DRM at a Known vehicle', () => {
  // The German 37L in N9 at a Russian vehicle in N7 of each size.
  const AT37L = { id: 'ge.AT37L', nationality: 'ge', kind: 'gun', type: 'AT', caliber: 37, barrel: 'L', rof: 3, m: 12, targetSize: 'small', mount: 'NT', qsu: true, gunshield: true, ammo: { he: true, ap: true }, repair: 1, removeOnRepair6: true } as CounterDef;
  const sized = (size: string) => ({ ...(FX['ru.T34M43'] as VehicleDef), id: `ru.t34.${size}`, targetSize: size }) as CounterDef;
  const SIZES = ['veryLarge', 'large', 'normal', 'small', 'verySmall'];
  const counters: Record<string, CounterDef> = { 'ge.AT37L': AT37L, ...Object.fromEntries(SIZES.map((z) => [`ru.t34.${z}`, sized(z)])) };
  const bed = (size: string, dice: number[] = []) =>
    makeEngine({
      board: 'u',
      scenario: GE_FIRST,
      modules: ASL,
      counters,
      startPhase: 'PFPh',
      dice,
      pieces: [
        { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uN9' },
        { id: 'g', def: 'ge.AT37L', side: 'ge', heldBy: 'c', tags: { ca: 0 } },
        { id: 'v', def: `ru.t34.${size}`, side: 'ru', hex: 'uN7', tags: { vca: 0, ca: 0 } },
      ],
    });
  const sizePart = (size: string) => {
    const { engine, state } = bed(size);
    const o = shotOutlook(engine.env(state), { weapon: 'g', target: 'uN7', targetType: 'VTT' }, 'prep', 'ge');
    expect(o.illegal).toBeNull();
    return o.parts.filter((p) => /target size/.test(p));
  };

  it('Very Large -2 (D1.71), Large -1 (D1.72), Average none (D1.73), Small +1 (D1.74), Very Small +2 (D1.75)', () => {
    expect(sizePart('veryLarge')).toEqual([expect.stringMatching(/^Case P: -2 vehicle target size/)]);
    expect(sizePart('large')).toEqual([expect.stringMatching(/^Case P: -1 vehicle target size/)]);
    expect(sizePart('normal')).toEqual([]);
    expect(sizePart('small')).toEqual([expect.stringMatching(/^Case P: \+1 vehicle target size/)]);
    expect(sizePart('verySmall')).toEqual([expect.stringMatching(/^Case P: \+2 vehicle target size/)]);
  });

  it('the shot itself carries it: a Very Small target\'s +2 is in the To Hit DRM of the fired shot', () => {
    const { engine, state } = bed('verySmall', Array<number>(20).fill(6));
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'g', target: 'uN7', targetType: 'VTT' } });
    const shot = evs(r, 'sk2.ordnance.shot')[0]!;
    expect((shot['explain'] as { id: string; label?: string }[]).find((x) => x.id === 'sk3.th.vehicleSize')?.label).toMatch(/^Case P: \+2 vehicle target size/);
  });
});

describe('D2.41: a Motion vehicle as a DC target and as terrain', () => {
  const RU_DC = { 'ru.DC': { ...FX['ge.DC']!, id: 'ru.DC', nationality: 'ru' } as CounterDef };

  it('a DC Placed on a Motion AFV: +2 to the Position DR (C7.346); across the turn the placer moves again', () => {
    // r in yM4 places its DC on the Pz IV in Motion in yM5 through its hull front. PAATC 3+3; Position DR 4+3 +1 front +2 Motion = 10.
    const { engine, state } = makeEngine({
      scenario: { ...RU_VS_GE, firstSide: 'ru' },
      modules: ASL,
      counters: RU_DC,
      startPhase: 'MPh',
      dice: [3, 3, 4, 3, ...Array<number>(80).fill(5)],
      pieces: [
        { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0, motion: true } },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM4' },
        { id: 'dc', def: 'ru.DC', side: 'ru', heldBy: 'r' },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
    s = playUntil(engine, act(engine, s, { type: 'move.placeDc', dc: 'dc', target: 'yM5', vehicle: 'pz' }).state, (x) => engine.currentDecision(x)?.kind !== 'firstFire');
    s = playUntil(engine, s, (x) => x.phase === 'DFPh');
    const t = act(engine, s, { type: 'endPhase' });
    const pos = evs(t, 'sk3.dcPlacement')[0]!;
    expect((pos['explain'] as { label?: string }[]).map((x) => x.label)).toContain('+2 Motion AFV');
    expect(pos).toMatchObject({ drm: 3, final: 10 });
    const next = playTo(engine, t.state, 'ru', 'MPh');
    expect(next.turn).toBe(2);
    expect((engine.legalActions(next, 'ru') as Action[]).some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('r'))).toBe(true);
  });

  it('a Motion vehicle is never a LOS Hindrance: the Pz IV in yM6 hinders yM8-yM5 only once it has stopped', () => {
    const los = (tags: Record<string, boolean>) => {
      const { engine, state } = makeEngine({
        scenario: GE_FIRST,
        modules: ASL,
        startPhase: 'PFPh',
        pieces: [
          { id: 'sq', def: 'ge.467', side: 'ge', hex: 'yM8' },
          { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM5' },
          { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yM6', tags: { vca: 0, ca: 0, ...tags } },
        ],
      });
      return engine.env(state).query('los.trace', { from: 'yM8', to: 'yM5' }, { clear: true, hindrance: 0, parts: [] });
    };
    expect(los({})).toMatchObject({ clear: true, hindrance: 1 });
    expect(los({ motion: true, movingTarget: true })).toMatchObject({ clear: true, hindrance: 0 });
  });
});

describe('D3.51 and its Q&A: an enemy AFV that moved to a new hex is "another target"', () => {
  // The Pz IV in uN5 (TCA north) Defensive First Fires at a T-34 moving round it: its MA's ROF lets it fire again after the
  // T-34 moves on to a hex outside the TCA it turned to, and that second shot turns the turret again, paying Case A.
  type Shot = Action & { shot: { weapon: string; target: string; ca?: number } };
  const turningShot = (engine: Engine, s: GameState, hex: string) =>
    (engine.legalActions(s, 'ge') as Action[]).find((a): a is Shot => a.type === 'defFire.ordnance' && (a as Shot).shot.weapon === 'pz' && (a as Shot).shot.target === hex && (a as Shot).shot.ca !== undefined && (a as Shot).shot['targetType' as never] === 'VTT' && !(a as Shot).shot['intensive' as never] && !(a as Shot).shot['ammo' as never]);
  const passDefender = (engine: Engine, s: GameState) => {
    let t = s;
    while (engine.currentDecision(t)?.owner === 'ge') t = act(engine, t, { type: 'defPass' }).state;
    return t;
  };
  /** Drive the T-34 (steps and turns, up to three) into a hex other than `avoid` where the Pz IV's MA must turn its turret to fire. */
  const stepToTurn = (engine: Engine, s: GameState, avoid: string[], depth = 3): { s: GameState; hex: string } | null => {
    const moves = (engine.legalActions(s, 'ru') as Action[]).filter((a) => a.type === 'move.step' || a.type === 'vmove.turn');
    for (const m of moves.filter((a) => a.type === 'move.step' && !avoid.includes(a['to'] as string))) {
      const t = act(engine, s, m).state;
      if (engine.currentDecision(t)?.owner === 'ge' && turningShot(engine, t, m['to'] as string)) return { s: t, hex: m['to'] as string };
    }
    if (depth <= 1) return null;
    for (const m of moves) {
      const t = passDefender(engine, act(engine, s, m).state);
      if (engine.currentDecision(t)?.owner !== 'ru') continue;
      const found = stepToTurn(engine, t, avoid, depth - 1);
      if (found) return found;
    }
    return null;
  };

  it('the MA keeps its ROF, fires at the T-34 again in its new hex outside the TCA, turning the turret with Case A; no D3.51 bar', () => {
    // TH 2+1: the colored 1 keeps ROF 1; TK 6+6: a Dud. Then 2+1 and 6+6 again.
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: RU_VS_GE,
      modules: ASL,
      startPhase: 'MPh',
      dice: [2, 1, 6, 6, 2, 1, 6, 6, ...Array<number>(40).fill(4)],
      pieces: [
        { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uN5', tags: { vca: 0, ca: 0 } },
        { id: 'rt', def: 'ru.T34M43', side: 'ru', hex: 'uN8', tags: { vca: 0, ca: 0 } },
        { id: 'rfar', def: 'ru.447', side: 'ru', hex: 'uA1' },
      ],
    });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'rt' }).state;
    s = passDefender(engine, s);
    const a = stepToTurn(engine, s, [])!;
    const first = turningShot(engine, a.s, a.hex)!;
    // The T-34 declines the Gun Duel (C2.2401).
    const r0 = act(engine, a.s, first);
    const r1 = engine.currentDecision(r0.state)?.kind === 'gunDuel' ? act(engine, r0.state, { type: 'gunDuel.decline' }) : r0;
    expect(evs(r1, 'sk2.ordnance.rof')[0]).toMatchObject({ kept: true });
    s = r1.state;
    expect(s.ext['asl.caFixed']).toBeUndefined();
    s = passDefender(engine, s);
    const b = stepToTurn(engine, s, [a.hex])!;
    expect(b).not.toBeNull();
    const second = turningShot(engine, b.s, b.hex)!;
    expect(second).toBeDefined();
    expect(engine.env(b.s).query('ordnance.illegal', { shot: second.shot as never, mode: 'first', side: 'ge', moving: ['rt'] }, null)).toBeNull();
    const o = shotOutlook(engine.env(b.s), second.shot as never, 'first', 'ge', ['rt']);
    expect(o.parts.some((p) => /Case A/.test(p))).toBe(true);
    const r2a = act(engine, b.s, second);
    const r2 = engine.currentDecision(r2a.state)?.kind === 'gunDuel' ? act(engine, r2a.state, { type: 'gunDuel.decline' }) : r2a;
    expect(evs(r2, 'sk2.ordnance.shot')).toEqual([expect.objectContaining({ weapon: 'pz', target: b.hex, caChange: expect.any(Number) })]);
    expect(evs(r2, 'sk2.ordnance.shot')[0]!['caChange']).toBeGreaterThan(0);
  });
});

describe('D3.7 and its Q&A: repair while holding enemy units in Melee', () => {
  it('in the RPh the T-34 in Melee tries to repair its CMG; a dr of 4 leaves it Malfunctioned, and the next RPh it tries again', () => {
    const { engine, state } = makeEngine({
      scenario: RU_VS_GE,
      modules: ASL,
      startPhase: 'RPh',
      dice: Array<number>(400).fill(4),
      hexMarkers: { yM5: { melee: true } },
      pieces: [
        { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } },
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM5' },
      ],
    });
    const s0: GameState = { ...state, pieces: { ...state.pieces, 't.cmg': { ...state.pieces['t.cmg']!, tags: { ...state.pieces['t.cmg']!.tags, malf: true } } } };
    const repair = (s: GameState) => (engine.legalActions(s, 'ru') as Action[]).find((a) => a.type === 'vehicle.repair' && a['weapon'] === 't.cmg');
    expect(repair(s0)).toBeDefined();
    const r = act(engine, s0, repair(s0)!);
    expect(evs(r, 'sk3.vehicle.repair')[0]).toMatchObject({ vehicle: 't', weapon: 't.cmg', dr: 4, result: 'none' });
    expect(repair(r.state)).toBeUndefined();
    const next = playUntil(engine, r.state, (x) => x.turn === 2 && x.phase === 'RPh' && engine.currentDecision(x)?.owner === 'ru' && !!repair(x), (legal) => legal.find((a) => a.type === 'cc.declare' && ((a['attacks'] as unknown[]) ?? []).length === 0));
    expect([next.turn, next.phase]).toEqual([2, 'RPh']);
    const r2 = act(engine, next, repair(next)!);
    expect(evs(r2, 'sk3.vehicle.repair')[0]).toMatchObject({ vehicle: 't', weapon: 't.cmg', dr: 4, result: 'none' });
  });
});

describe('D5.8: a crew that fired from its vehicle takes counter form under a fire marker', () => {
  // The German Pz IV fired its MA in its PFPh; in the DFPh a Russian LMG kills it and its crew survives beneath the wreck.
  const crew = (id: string, morale: number): CounterDef => ({ id, nationality: id.slice(0, 2), kind: 'crew', quality: 'E', fp: 1, range: 2, morale, brokenMorale: morale, selfRally: true, assaultFire: false, elrExempt: true }) as CounterDef;
  const counters: Record<string, CounterDef> = { 'ge.127c': crew('ge.127c', 7), 'ge.128c': crew('ge.128c', 8), 'ge.pzivf2': { ...FX['ge.pzivf2']!, cs: 6 } as CounterDef };
  // The MG's AP To Kill number is 11: against the front hull (6) the Final TK# is 5.
  const tables = {
    toHit: ((def, tt, range) => (def.type === 'MG' ? (tt === 'VTT' && range >= 1 && range <= 12 ? { black: 10, ch: 0, red: 10, chRed: 0 } : null) : TABLES.toHit(def, tt, range))) as typeof TABLES.toHit,
    toKill: ((def, ammo, range) => (def.type === 'MG' ? (ammo === 'AP' ? 11 : null) : TABLES.toKill(def, ammo, range))) as typeof TABLES.toKill,
  };
  const killed = (pzTags: Record<string, string | boolean>) => {
    // TH 2+3; TK 1+2 = 3: a wreck, not burning; Crew Survival 3+3 = 6 ≤ CS 6.
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: GE_FIRST,
      modules: ASL,
      tables,
      counters,
      startPhase: 'DFPh',
      dice: [2, 3, 1, 2, 3, 3, ...Array<number>(200).fill(5)],
      pieces: [
        { id: 'q', def: 'ru.447', side: 'ru', hex: 'uK5' },
        { id: 'm', def: 'ru.LMG', side: 'ru', heldBy: 'q' },
        { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uK8', tags: { vca: 0, ca: 0, ...pzTags } },
      ],
    });
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'uK8', targetType: 'VTT' } });
    const c = evs(r, 'piece.created').map((p) => p['piece'] as { id: string; defId: string })[0];
    return { engine, r, crewId: c?.id };
  };

  it('it fired its MA this Player Turn: the crew comes out under a Prep Fire counter and has no FP in the AFPh; next Player Turn it fires', () => {
    const { engine, r, crewId } = killed({ fire: 'prep' });
    expect(r.state.pieces['pz']!.tags['wreck']).toBe(true);
    expect(crewId).toBeDefined();
    expect(r.state.pieces[crewId!]!.tags['fire']).toBe('prep');
    let s = playTo(engine, r.state, 'ge', 'AFPh');
    expect(engine.env(s).query('fire.illegal', { decl: { units: [crewId!], sw: [], target: 'uK5' }, mode: 'advancing', side: 'ge' }, null)).not.toBeNull();
    expect((engine.legalActions(s, 'ge') as Action[]).some((a) => a.type === 'fire' && ((a['decl'] as { units: string[] }).units ?? []).includes(crewId!))).toBe(false);
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s.turn).toBe(2);
    expect(s.pieces[crewId!]!.tags['fire']).toBeUndefined();
    expect(engine.env(s).query('fire.illegal', { decl: { units: [crewId!], sw: [], target: 'uK5' }, mode: 'prep', side: 'ge' }, null)).toBeNull();
  });

  it('it neither fired nor moved: no fire marker, and the crew fires in the AFPh', () => {
    const { engine, r, crewId } = killed({});
    expect(r.state.pieces[crewId!]!.tags['fire']).toBeUndefined();
    const s = playTo(engine, r.state, 'ge', 'AFPh');
    expect(engine.env(s).query('fire.illegal', { decl: { units: [crewId!], sw: [], target: 'uK5' }, mode: 'advancing', side: 'ge' }, null)).toBeNull();
  });
});

describe('D5.41: the crew abandons its armed AFV; the Russians capture it in CC the next Player Turn (A21.2, A11.52)', () => {
  const crew: CounterDef = { id: 'ge.128c', nationality: 'ge', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef;
  const bed = (pzTags: Record<string, string | boolean> = {}, dice: number[] = []) =>
    makeEngine({
      board: 'u',
      scenario: { ...GE_FIRST, date: 'June 1944' },
      modules: ASL,
      counters: { 'ge.128c': crew },
      startPhase: 'MPh',
      dice: [...dice, ...Array<number>(400).fill(5)],
      pieces: [
        { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uO5', tags: { vca: 0, ca: 0, ...pzTags } },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uO6' },
        { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uA1' },
      ],
    });

  it('not after it fired this Player Turn', () => {
    const { engine, state } = bed({ fire: 'prep' });
    expect(check(engine, state, { type: 'vehicle.abandon', vehicle: 'pz' })).toMatch(/fired this Player Turn \(ASLRB D5\.41\)/);
  });

  it('abandoned: the crew beneath it has spent its MF and the tank neither moves nor fires; next Player Turn a Russian squad advances in and captures it in CC', () => {
    // The capture CC: 1+2 = 3 against CCV 5 (with the capture, Immobile and no-manned-MG DRM): captured.
    const { engine, state } = bed({}, []);
    const r = act(engine, state, { type: 'vehicle.abandon', vehicle: 'pz' });
    const crewId = (evs(r, 'asl.vehicle.abandon')[0] as { crew: string }).crew;
    let s = r.state;
    expect(s.pieces['pz']!.tags['abandoned']).toBe(true);
    expect(s.pieces[crewId]!.loc).toMatchObject({ kind: 'hex', hex: 'uO5' });
    const legal = engine.legalActions(s, 'ge') as Action[];
    expect(legal.some((a) => a.type === 'move.start' && (a['units'] as string[]).includes(crewId))).toBe(false);
    expect(legal.some((a) => (a.type === 'vmove.start' || a.type === 'vmove.begin') && a['vehicle'] === 'pz')).toBe(false);
    expect(legal.some((a) => a.type === 'vehicle.abandon')).toBe(false);
    // The crew walks off in the German APh, leaving the tank alone.
    s = playTo(engine, s, 'ge', 'APh');
    s = act(engine, s, { type: 'advance', units: [crewId], to: 'uO4' }).state;
    // The Russian Player Turn: the squad advances in (no PAATC: the tank is not manned, A11.6).
    s = playTo(engine, s, 'ru', 'APh');
    expect(s.pieces['pz']!.tags['abandoned']).toBe(true);
    const adv = act(engine, s, { type: 'advance', units: ['r'], to: 'uO5' });
    expect((adv.events as { type: string; payload: unknown }[]).some((e) => e.type === 'dice.rolled' && /PAATC/.test((e.payload as { label: string }).label))).toBe(false);
    s = playUntil(engine, adv.state, (x) => x.phase !== 'APh' || x.attacker !== 'ru');
    s = playUntil(engine, s, (x) => x.phase !== 'CCPh' || x.attacker !== 'ru');
    expect(s.pieces['pz']!.side).toBe('ru');
    expect(s.pieces['pz']!.tags['wreck']).toBeUndefined();
  });
});

describe('D7.213: no vehicle CC attack of any kind, the sN included, during CC Reaction Fire', () => {
  // The German Pz IV, BU with an sN (A11.622), drives into the Russian squad's hex; the squad's CC Reaction Fire (PAATC 3+3,
  // CC 6+5 +2 Non-Stopped: no effect) is answered by nothing.
  const COUNTERS: Record<string, CounterDef> = { 'ge.pzivf2': { ...FX['ge.pzivf2']!, smoke: [{ kind: 'sN', n: 9 }] } as CounterDef };

  it('the squad attacks; the AFV makes no CC attack and may not fire its sN; it drives on; the sN marks are clear next Player Turn', () => {
    const { engine, state } = makeEngine({
      scenario: { ...GE_FIRST, date: 'August 1944' },
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'MPh',
      dice: [3, 3, 6, 5, ...Array<number>(200).fill(5)],
      pieces: [
        { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yM8', tags: { vca: 0, ca: 0 } },
        { id: 'sq', def: 'ru.447', side: 'ru', hex: 'yM7' },
      ],
    });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'pz' }).state;
    while (engine.currentDecision(s)?.owner === 'ru') s = act(engine, s, { type: 'defPass' }).state;
    for (let vca = 0; vca < 6 && !(engine.legalActions(s, 'ge') as Action[]).some((a) => a.type === 'move.step' && a['to'] === 'yM7'); vca++) {
      const turn = (engine.legalActions(s, 'ge') as Action[]).find((a) => a.type === 'vmove.turn' && a['vca'] === vca);
      if (turn) s = act(engine, s, turn).state;
      while (engine.currentDecision(s)?.owner === 'ru') s = act(engine, s, { type: 'defPass' }).state;
    }
    s = act(engine, s, { type: 'move.step', to: 'yM7' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    const r = act(engine, s, { type: 'reactionFire', unit: 'sq' });
    const cc = evs(r, 'sk3.cc.vsVehicle');
    expect(cc).toEqual([expect.objectContaining({ side: 'ru', vehicle: 'pz', reaction: true, result: 'none' })]);
    expect(evs(r, 'asl.cdws.fired')).toEqual([]);
    expect(evs(r, 'sk1.fire.result').filter((x) => x['unit'] === 'sq')).toEqual([]);
    s = r.state;
    expect(s.pieces['pz']!.tags['cdwsArmed']).toBeUndefined();
    expect(cdwsIllegal(engine.env(s), 'pz', 'ge')).toMatch(/only in the CCPh/);
    const after = engine.legalActions(s, engine.currentDecision(s)!.owner) as Action[];
    expect(after.some((a) => a.type === 'cc.sN' || a.type === 'cc.declare')).toBe(false);
    expect(s.pieces['sq']!.loc).toMatchObject({ hex: 'yM7' });
    const next = playTo(engine, s, 'ru', 'MPh');
    expect(next.pieces['pz']!.tags['cdwsArmed']).toBeUndefined();
    expect(next.pieces['pz']!.tags['cdwsFired']).toBeUndefined();
  });
});

describe('D9.5: CC against an Armored Cupola, the equivalent of an Immobile tank', () => {
  const PARAMS = { side: 'ge', count: 1, turretOf: 'ge.pzivf2', af: { front: 8, side: 8, rear: 8 }, crew: 'ge.228c' };
  const DEF = armoredCupolaDef(PARAMS, FX as Record<string, CounterDef>)!;
  const COUNTERS: Record<string, CounterDef> = { [DEF.id]: DEF, ...Object.fromEntries(vehicleMgDefs(DEF).map((m) => [m.id, m])) };

  it('a squad advancing into its Location takes a PAATC (A11.6); its CC is against an AFV with a manned MG, no Motion; killed, it leaves no wreck', () => {
    // PAATC 3+3; CC 1+2.
    const { engine, state } = makeEngine({
      board: 'u',
      scenario: { ...RU_VS_GE, firstSide: 'ru' },
      modules: ASL,
      counters: COUNTERS,
      startPhase: 'APh',
      dice: [3, 3, 1, 2, ...Array<number>(200).fill(5)],
      pieces: [
        { id: 'c', def: DEF.id, side: 'ge', hex: 'uK5', tags: { vca: 0, ca: 0, dugIn: true } },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK6' },
        { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uA1' },
      ],
    });
    const adv = act(engine, state, { type: 'advance', units: ['r'], to: 'uK5' });
    expect(evs(adv, 'sk3.paatc')[0]).toMatchObject({ unit: 'r', vehicle: 'c', passed: true });
    let s = act(engine, adv.state, { type: 'endPhase' }).state;
    for (let i = 0; i < 10 && ['ccAnnounce', 'ccArrange', 'ccHex'].includes(engine.currentDecision(s)?.kind ?? ''); i++) {
      const legal = engine.legalActions(s, engine.currentDecision(s)!.owner) as Action[];
      s = act(engine, s, legal.find((a) => a.type === 'cc.announced' || a.type === 'cc.arranged' || a.type === 'cc.chooseHex')!).state;
    }
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccDeclare', owner: 'ru' });
    const t = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['r'], targets: ['c'] }] });
    const vs = evs(t, 'sk3.cc.vsVehicle')[0]!;
    const labels = (vs['drmExplain'] as { label: string }[]).map((x) => x.label);
    expect(labels.some((l) => /without a usable MG/.test(l))).toBe(false);
    expect(labels.some((l) => /Motion/.test(l))).toBe(false);
    expect(vs['result']).toBe('eliminated');
    expect(t.state.pieces['c']!.loc.kind).not.toBe('hex');
  });
});
