import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { GUN_DUEL_DECISION, aslConcealmentModules, aslCoreModules, piecesModule, turnModule, vehicleMgDefs, type GunDuelQuestion } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A Gun Duel the DEFENDER fires first (ASLRB C2.2401: it "voids the opponent's return shot by eliminating, breaking, stunning
 * or shocking it"): a CE SPW 251/1 carrying a German HS moves N3 → N4 in view of two Russian squads in N6, which declare
 * Defensive First Fire (8 FP); the German answers with the HS (Passenger FP) and the AAMG. The squads' DR 2+3 attacks the
 * CE vehicle's occupants: the HS is eliminated, the vehicle stays able to fire. The HS's share of the return shot is void;
 * the AAMG still fires.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SCENARIO = { firstSide: 'ge', date: '10 October 1944', month: 10, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
const counters: Record<string, CounterDef> = Object.fromEntries(vehicleMgDefs(COUNTERS['ge.spw2511'] as VehicleDef).map((d) => [d.id, d as CounterDef]));
const PIECES: PieceSpec[] = [
  { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uN3', tags: { vca: 3, ce: true } },
  { id: 'p', def: 'ge.237', side: 'ge', aboard: 'ht' },
  { id: 'sq', def: 'ru.447', side: 'ru', hex: 'uN6' },
  { id: 'sq2', def: 'ru.447', side: 'ru', hex: 'uN6' },
  { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uA10' },
];
const passFirstFire = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const attackParts = (r: { events: { type: string; payload: unknown }[] }) =>
  r.events.filter((e) => e.type === 'sk1.fire.attack').map((e) => (e.payload as { attack: { parts: string[] } }).attack.parts);

/** The duel declared with the HS (and, `withMg`, the AAMG). Dice: the squads' attack 2+3, then the occupants' results. */
function duel(withMg: boolean) {
  const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO as never, modules: ASL, counters, startPhase: 'MPh', dice: [2, 3, 6, 6, 1, 1, ...Array(300).fill(5)], pieces: PIECES });
  let s = passFirstFire(engine, act(engine, state, { type: 'vmove.start', vehicle: 'ht' }).state);
  s = act(engine, s, { type: 'move.step', to: 'uN4' }).state;
  s = act(engine, s, { type: 'defFire', decl: { units: ['sq', 'sq2'], sw: [], target: 'uN4' } } as never).state;
  expect(engine.currentDecision(s)).toMatchObject({ kind: GUN_DUEL_DECISION, owner: 'ge' });
  const q = engine.currentDecision(s)!.data as unknown as GunDuelQuestion;
  const opt = q.options.find((o) => o.decl && o.decl.units.includes('p') && o.decl.sw.length === (withMg ? 1 : 0))!;
  expect(opt.order).toBe('defender');
  return { engine, r: act(engine, s, { type: 'gunDuel.declare', decl: opt.decl } as never) };
}

describe('C2.2401: a Passenger eliminated by the DEFENDER\'s first shot', () => {
  it('its share of the return shot is void; the AAMG still fires', () => {
    const { r } = duel(true);
    expect(r.state.pieces['p']!.loc).toMatchObject({ kind: 'eliminated' });
    expect(attackParts(r)).toEqual([['sq', 'sq2'], ['ht.aamg']]);
  });

  it('alone, its return shot is void', () => {
    const { r } = duel(false);
    expect(attackParts(r)).toEqual([['sq', 'sq2']]);
    expect(r.events.find((e) => e.type === 'asl.gunDuel.voided')?.payload).toMatchObject({ vehicle: 'ht', voided: 'vehicle' });
  });

  it('across turns: the MPh goes on and the German\'s next Player Turn begins; the SPW moves normally', () => {
    const { engine, r } = duel(true);
    let st = r.state;
    for (let i = 0; i < 600 && !(st.attacker === 'ge' && st.turn === 2 && st.phase === 'MPh' && engine.currentDecision(st)?.kind === 'phase'); i++) {
      const d = engine.currentDecision(st)!;
      const legal = engine.legalActions(st, d.owner);
      expect(legal.length).toBeGreaterThan(0);
      const x = legal.find((y) => y.type === 'defPass') ?? legal.find((y) => y.type === 'gunDuel.decline') ?? legal.find((y) => y.type === 'vmove.end' || y.type === 'move.end') ?? legal.find((y) => y.type === 'endPhase') ?? legal[0]!;
      st = act(engine, st, x).state;
    }
    expect(st).toMatchObject({ attacker: 'ge', turn: 2, phase: 'MPh' });
    expect(st.ext['asl.gunDuel.pending']).toBeUndefined();
    expect(st.pieces['ht']!.tags['bff']).toBeUndefined();
    expect(engine.legalActions(st, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'ht')).toBe(true);
  });
});
