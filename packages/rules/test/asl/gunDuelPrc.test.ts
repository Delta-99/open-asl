import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { GUN_DUEL_DECISION, GUN_DUEL_EVENT, aslConcealmentModules, aslCoreModules, piecesModule, turnModule, vehicleMgDefs, type GunDuelQuestion } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A moving vehicle's Passengers in a Gun Duel (ASLRB C2.2401: "its MA (/other-FP, including Passenger FP/SW)"): a CE SPW
 * 251/1 moves one hex in the view of a Russian squad, which declares Defensive First Fire at it. Its Passenger squad may
 * answer alone or in a Fire Group with the AAMG (D6.64); the order of fire counts their fire as NT fire from the vehicle
 * for Case C ("all such non-turret-mounted fire is considered NT for purposes of TH Case C").
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SCENARIO = { firstSide: 'ge', date: '10 October 1944', month: 10, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
const counters: Record<string, CounterDef> = Object.fromEntries(vehicleMgDefs(COUNTERS['ge.spw2511'] as VehicleDef).map((d) => [d.id, d as CounterDef]));
const PIECES: PieceSpec[] = [
  { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uN3', tags: { vca: 3, ce: true } },
  { id: 'p', def: 'ge.467', side: 'ge', aboard: 'ht' },
  { id: 'sq', def: 'ru.447', side: 'ru', hex: 'uN9' },
  { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uA10' },
  { id: 'rfar', def: 'ru.447', side: 'ru', hex: 'uY10' },
];
const passFirstFire = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const attacks = (r: { events: { type: string; payload: unknown }[] }) =>
  r.events.filter((e) => e.type === 'sk1.fire.attack').map((e) => (e.payload as { attack: { parts: string[] } }).attack.parts);

/** The SPW moves N3 → N4; the Russian squad declares Defensive First Fire at it. */
function duel() {
  const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO as never, modules: ASL, counters, startPhase: 'MPh', dice: Array(200).fill(5), pieces: PIECES });
  let s = passFirstFire(engine, act(engine, state, { type: 'vmove.start', vehicle: 'ht' }).state);
  s = act(engine, s, { type: 'move.step', to: 'uN4' }).state;
  expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
  s = act(engine, s, { type: 'defFire', decl: { units: ['sq'], sw: [], target: 'uN4' } } as never).state;
  return { engine, s };
}

describe('C2.2401: Passenger FP in a Gun Duel', () => {
  it('the Passenger squad answers alone or with the AAMG; Case C as NT fire from the vehicle', () => {
    const { engine, s } = duel();
    expect(engine.currentDecision(s)).toMatchObject({ kind: GUN_DUEL_DECISION, owner: 'ge' });
    const q = engine.currentDecision(s)!.data as unknown as GunDuelQuestion;
    const decls = q.options.filter((o) => o.decl).map((o) => [o.decl!.units, o.decl!.sw.map((id) => id.replace(/^.*\./, '')), o.drm]);
    // The AAMG (turret-mounted on a NT vehicle: NT, +5) and the squad (NT) after one MP in the target's view (C2, +2).
    expect(decls).toContainEqual([[], ['aamg'], 7]);
    expect(decls).toContainEqual([['p'], [], 7]);
    expect(decls).toContainEqual([['p'], ['aamg'], 7]);
    // What the owner is offered is what the engine takes.
    expect(engine.legalActions(s, 'ge').filter((a) => a.type === 'gunDuel.declare')).toHaveLength(q.options.length);
  });

  it('the Passengers fire their Bounding First Fire after the squad; the next Player Turn they fire and the SPW moves normally', () => {
    const { engine, s } = duel();
    const q = engine.currentDecision(s)!.data as unknown as GunDuelQuestion;
    const opt = q.options.find((o) => o.decl && o.decl.units.includes('p') && o.decl.sw.length === 0)!;
    const r = act(engine, s, { type: 'gunDuel.declare', decl: opt.decl } as never);
    expect(r.events.filter((e) => e.type === GUN_DUEL_EVENT).map((e) => (e.payload as { order: string }).order)).toEqual(['defender']);
    expect(attacks(r)).toEqual([['sq'], ['p']]);
    expect(r.events.find((e) => e.type === 'sk1.fire.attack' && (e.payload as { attack: { parts: string[] } }).attack.parts[0] === 'p')!.payload).toMatchObject({ attack: { mode: 'bounding' } });
    expect(r.state.pieces['p']!.tags['fire']).toBeTruthy();
    // To the Germans' next Player Turn.
    let st = r.state;
    for (let i = 0; i < 600 && !(st.attacker === 'ge' && st.turn === 2 && st.phase === 'PFPh' && engine.currentDecision(st)?.kind === 'phase'); i++) {
      const d = engine.currentDecision(st)!;
      const legal = engine.legalActions(st, d.owner);
      const x = legal.find((y) => y.type === 'defPass') ?? legal.find((y) => y.type === 'gunDuel.decline') ?? legal.find((y) => y.type === 'vmove.end' || y.type === 'move.end') ?? legal.find((y) => y.type === 'endPhase') ?? legal[0]!;
      st = act(engine, st, x).state;
    }
    expect(st).toMatchObject({ attacker: 'ge', turn: 2, phase: 'PFPh' });
    expect(st.ext['asl.gunDuel.pending']).toBeUndefined();
    expect(st.ext['asl.gunDuel.pairs']).toBeUndefined();
    if (st.pieces['p']?.loc.kind === 'aboard' && !st.pieces['p'].tags['broken']) {
      expect(st.pieces['p']!.tags['fire']).toBeUndefined();
      expect(st.pieces['ht']!.tags['bff']).toBeUndefined();
    }
  });
});

describe('C5.33: the DEFENDER\'s Gun Duel against the Passengers\' Bounding First Fire before any MP', () => {
  const begun = () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO as never, modules: ASL, counters, startPhase: 'MPh', dice: Array(200).fill(5), pieces: PIECES });
    return { engine, s: act(engine, state, { type: 'vmove.begin', vehicle: 'ht' }).state };
  };
  const prcBff = (engine: Engine, s: GameState) => {
    const a = engine.legalActions(s, 'ge').find((x) => x.type === 'prc.bff' && (x['decl'] as { target: string; units: string[]; sw: string[] }).target === 'uN9' && (x['decl'] as { sw: string[] }).sw.length === 0);
    if (!a) throw new Error('no prc.bff at uN9');
    return a;
  };

  it('the squad the Passengers aim at may answer and fire first; the Passengers then fire, and the SPW may still move', () => {
    const { engine, s } = begun();
    const r = act(engine, s, prcBff(engine, s) as never);
    expect(attacks(r)).toEqual([]);
    expect(engine.currentDecision(r.state)).toMatchObject({ kind: GUN_DUEL_DECISION, owner: 'ru' });
    const q = engine.currentDecision(r.state)!.data as unknown as GunDuelQuestion;
    expect(q).toMatchObject({ vehicle: 'ht', vsBff: true });
    // The question names who fires and at which Location, for the DEFENDER's prompt.
    expect(q.bff).toEqual({ firers: ['p'], target: 'uN9' });
    const own = q.options.find((o) => o.decl && o.decl.units.join() === 'sq')!;
    expect(own).toBeDefined();
    const r2 = act(engine, r.state, { type: 'gunDuel.declare', decl: own.decl! } as never);
    expect(attacks(r2)).toEqual([['sq'], ['p']]);
    expect(engine.currentDecision(r2.state)).toMatchObject({ kind: 'phase', owner: 'ge' });
  });

  it('declined: the Passengers\' Bounding First Fire is resolved; play goes on into the next German Player Turn, where they fire normally', () => {
    const { engine, s } = begun();
    const r = act(engine, act(engine, s, prcBff(engine, s) as never).state, { type: 'gunDuel.decline' } as never);
    expect(attacks(r)).toEqual([['p']]);
    expect(r.state.pieces['p']!.tags['fire']).toBe('bff');
    let st = r.state;
    for (let i = 0; i < 600 && !(st.attacker === 'ge' && st.turn === 2 && st.phase === 'PFPh' && engine.currentDecision(st)?.kind === 'phase'); i++) {
      const d = engine.currentDecision(st)!;
      const legal = engine.legalActions(st, d.owner);
      const x = legal.find((y) => y.type === 'defPass') ?? legal.find((y) => y.type === 'gunDuel.decline') ?? legal.find((y) => y.type === 'vmove.end' || y.type === 'move.end') ?? legal.find((y) => y.type === 'endPhase') ?? legal[0]!;
      st = act(engine, st, x).state;
    }
    expect(st).toMatchObject({ attacker: 'ge', turn: 2, phase: 'PFPh' });
    expect(st.ext['asl.gunDuel.pending']).toBeUndefined();
    if (st.pieces['p']?.loc.kind === 'aboard' && !st.pieces['p'].tags['broken']) expect(st.pieces['p']!.tags['fire']).toBeUndefined();
  });
});
