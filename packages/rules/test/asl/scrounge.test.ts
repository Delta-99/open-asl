import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, isWeaponDisabled, moveState, piecesModule, playerTurnLeftovers, turnModule, vehicleMgDefs, type CounterDef, type VehicleDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Abandonment options and scrounging (ASLRB D5.41, D5.411, D10.5-D10.52; Q&A D5.41, D10.5): a PzKw IV-like tank with a BMG,
 * a CMG and an AAMG, a StuG with a Fixed Mount BMG, and an American M3-like halftrack (BMG, AAMG) on board y.
 */
const PZ: VehicleDef = { ...(COUNTERS['ge.pzivf2'] as VehicleDef), id: 'ge.testPz', name: 'PzKw IV test', mg: { bmg: 3, cmg: 5, aamg: 4 }, cs: 7 };
const STUG: VehicleDef = { ...(COUNTERS['ge.pzivf2'] as VehicleDef), id: 'ge.testStug', name: 'StuG test', turret: 'NT', mg: { bmg: 3, bmgFixed: true, aamg: 4 }, cs: 7 };
const M3: VehicleDef = { ...(COUNTERS['ge.pzivf2'] as VehicleDef), id: 'am.testHt', name: 'M3 test', nationality: 'am', mg: { bmg: 4, aamg: 4 }, cs: 7 };
const crew = (nat: string): CounterDef => ({ id: `${nat}.128c`, nationality: nat, kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true }) as CounterDef;
const counters: Record<string, CounterDef> = Object.fromEntries(
  [PZ, STUG, M3, ...vehicleMgDefs(PZ), ...vehicleMgDefs(STUG), ...vehicleMgDefs(M3), crew('ge'), crew('ru'), crew('am')].map((d) => [d.id, d]),
);
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
type Step = Omit<Action, 'decisionId' | 'side'>;
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const why = (engine: Engine, s: GameState, a: Step) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as Action);
const tank = (id: string, def: string, side: string, tags: Record<string, unknown> = {}, hex = 'yM5'): PieceSpec => ({ id, def, side, hex, tags: { vca: 0, ca: 0, ...tags } });
const game = (pieces: PieceSpec[], opts: { phase?: string; first?: string; dice?: number[] } = {}) =>
  makeEngine({ pieces, scenario: { ...RU_VS_GE, firstSide: opts.first ?? 'ru' } as never, modules: ASL, counters, startPhase: opts.phase ?? 'RPh', dice: [...((opts.phase ?? 'RPh') === 'RPh' ? [3, 4] : []), ...(opts.dice ?? []), ...Array(400).fill(4)] });
const held = (s: GameState, by: string) => Object.values(s.pieces).filter((p) => p.loc.kind === 'held' && p.loc.by === by);
function advanceTo(engine: Engine, s0: GameState, phase: string, attacker: string, turn = s0.turn + 1): GameState {
  let s = s0;
  for (let i = 0; i < 800 && !(s.turn === turn && s.phase === phase && s.attacker === attacker && engine.currentDecision(s)?.kind === 'phase'); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!;
    s = act(engine, s, a).state;
  }
  return s;
}

describe('ASLRB D10.5: scrounging a wreck or Abandoned vehicle in the RPh', () => {
  it('a 4-4-7 in a wrecked PzKw IV\'s hex scrounges in its RPh: dr 2 salvages two of its BMG and AAMG as German LMGs; TI', () => {
    const { engine, state } = game([tank('pz', 'ge.testPz', 'ge', { wreck: true }), { id: 'sq', def: 'ru.447', side: 'ru', hex: 'yM5' }], { dice: [2] });
    expect(engine.legalActions(state, 'ru').some((a) => a.type === 'rally.scrounge' && a['unit'] === 'sq' && a['vehicle'] === 'pz')).toBe(true);
    const r = act(engine, state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'pz' });
    const got = held(r.state, 'sq');
    expect(got.map((p) => p.defId)).toEqual(['ge.LMG', 'ge.LMG']);
    expect(got.every((p) => p.tags['ti'] === true)).toBe(true);
    expect(r.state.pieces['sq']!.tags['ti']).toBe(true);
    expect(r.state.pieces['pz']!.tags['scrounged']).toBe(true);
    expect(isWeaponDisabled(r.state.pieces['pz']!, 'BMG') && isWeaponDisabled(r.state.pieces['pz']!, 'AAMG')).toBe(true);
    expect(isWeaponDisabled(r.state.pieces['pz']!, 'CMG')).toBe(false);
  });

  it('dr 1 vs two: one picked at random; dr 4+ salvages nothing, but the vehicle is Scrounged all the same and its weapons Disabled', () => {
    const one = game([tank('pz', 'ge.testPz', 'ge', { wreck: true }), { id: 'sq', def: 'ru.447', side: 'ru', hex: 'yM5' }], { dice: [1, 3, 5] });
    const r = act(one.engine, one.state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'pz' });
    expect(held(r.state, 'sq')).toHaveLength(1);
    const none = game([tank('pz', 'ge.testPz', 'ge', { wreck: true }), { id: 'sq', def: 'ru.447', side: 'ru', hex: 'yM5' }], { dice: [4] });
    const t = act(none.engine, none.state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'pz' });
    expect(held(t.state, 'sq')).toHaveLength(0);
    expect(t.state.pieces['pz']!.tags['scrounged']).toBe(true);
    expect(t.state.pieces['sq']!.tags['ti']).toBe(true);
    expect(why(none.engine, t.state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'pz' })).toMatch(/Already Scrounged|already acted/);
  });

  it('refusals: a second scrounge (D10.5), a burning wreck, a broken unit, another hex; a StuG gives only its AAMG (D10.51)', () => {
    const { engine, state } = game([
      tank('pz', 'ge.testPz', 'ge', { wreck: true, scrounged: true }),
      tank('bw', 'ge.testPz', 'ge', { wreck: true, burning: true }, 'yN5'),
      tank('sg', 'ge.testStug', 'ge', { wreck: true }, 'yO5'),
      { id: 'sq', def: 'ru.447', side: 'ru', hex: 'yM5' },
      { id: 'b', def: 'ru.447', side: 'ru', hex: 'yN5', tags: { broken: true } },
      { id: 'c', def: 'ru.447', side: 'ru', hex: 'yN5' },
      { id: 'd', def: 'ru.447', side: 'ru', hex: 'yO5' },
    ], { dice: [3] });
    expect(why(engine, state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'pz' })).toMatch(/Already Scrounged.*D10\.5/);
    expect(why(engine, state, { type: 'rally.scrounge', unit: 'c', vehicle: 'bw' })).toMatch(/burning wreck.*D10\.5/);
    expect(why(engine, state, { type: 'rally.scrounge', unit: 'b', vehicle: 'sg' })).toMatch(/broken|hex/);
    expect(why(engine, state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'sg' })).toMatch(/unit's hex/);
    const r = act(engine, state, { type: 'rally.scrounge', unit: 'd', vehicle: 'sg' });
    expect(held(r.state, 'd').map((p) => p.defId)).toEqual(['ge.LMG']);
  });

  it('an AFV\'s small arms rearm one Unarmed unit of the player\'s choice: an Unarmed squad becomes an armed HS and an Unarmed HS', () => {
    const { engine, state } = game([
      tank('pz', 'ge.testPz', 'ge', { wreck: true }),
      { id: 'sq', def: 'ru.447', side: 'ru', hex: 'yM5' },
      { id: 'u', def: 'x.unarmed', side: 'ru', hex: 'yM5', tags: { wasDef: 'ru.447' } },
    ], { dice: [3] });
    expect(why(engine, state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'pz', rearm: 'sq' } as Step)).toMatch(/Unarmed unit in the hex/);
    const r = act(engine, state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'pz', rearm: 'u' } as Step);
    expect(r.state.pieces['u']!.defId).toBe('ru.226');
    expect(r.state.pieces['u.u']!.defId).toBe('x.unarmedh');
    expect(r.events.find((e) => e.type === 'asl.scrounge.vehicle')!.payload).toMatchObject({ rearmed: 'u' });
  });

  it('D10.52: an American halftrack scrounged by Americans gives British LMGs used without Captured Use penalties', () => {
    const { engine, state } = makeEngine({
      pieces: [tank('ht', 'am.testHt', 'am', { abandoned: true }), { id: 'sq', def: 'am.666', side: 'am', hex: 'yM5' }],
      scenario: { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] } as never,
      modules: ASL,
      counters,
      startPhase: 'RPh',
      dice: [3, 4, 1, 2, 5, ...Array(100).fill(4)],
    });
    const r = act(engine, state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'ht' });
    const lmg = held(r.state, 'sq')[0]!;
    expect(lmg.defId).toBe('br.LMG');
    const env = engine.env(r.state);
    expect(env.query('sw.rof', { sw: lmg.id, user: 'sq' }, 0)).toBe(1);
    expect(env.query('sw.breakdown', { sw: lmg.id, user: 'sq' }, null)).toBe(12);
  });

  it('into the next Player Turn: the scrounger\'s TI ends, the scrounged LMG fires, nothing is left over', () => {
    const { engine, state } = game([tank('pz', 'ge.testPz', 'ge', { wreck: true }), { id: 'sq', def: 'ru.447', side: 'ru', hex: 'yM5' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM8' }], { dice: [1, 2, 5] });
    let s = play(engine, state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'pz' });
    const lmg = held(s, 'sq')[0]!;
    s = advanceTo(engine, s, 'RPh', 'ge', 1);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(s.pieces['sq']!.tags['ti']).toBeUndefined();
    expect(s.pieces[lmg.id]!.tags['ti']).toBeUndefined();
    s = advanceTo(engine, s, 'PFPh', 'ru', 2);
    expect(why(engine, s, { type: 'fire', decl: { units: [], sw: [lmg.id], target: 'yM8' } } as Step)).toBeNull();
  });
});

describe('ASLRB D5.411 and Q&A D5.41: what the abandoning crew may do as it leaves', () => {
  const mph = (tags: Record<string, unknown> = {}, dice: number[] = []) => game([tank('pz', 'ge.testPz', 'ge', tags), { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }], { phase: 'MPh', first: 'ge', dice });
  const crewOf = (s: GameState) => Object.values(s.pieces).find((p) => p.defId === 'ge.128c' && p.loc.kind === 'hex')!;
  const settle = (engine: Engine, s0: GameState) => {
    let s = s0;
    for (let i = 0; i < 8 && engine.currentDecision(s)?.owner === 'ru'; i++) s = play(engine, s, { type: 'defPass' });
    if (moveState(engine.env(s))) s = settle(engine, play(engine, s, { type: 'move.end' }));
    return s;
  };

  it('a crew abandons and wrecks its tank: a non-burning wreck, its CVP to the enemy (no crew value), no Crew Survival DR', () => {
    const { engine, state } = mph();
    const r = act(engine, state, { type: 'vehicle.abandon', vehicle: 'pz', destroy: 'wreck' } as Step);
    expect(r.state.pieces['pz']!.tags['wreck']).toBe(true);
    expect(r.state.pieces['pz']!.tags['burning']).toBeUndefined();
    expect(r.events.some((e) => e.type === 'asl.vehicle.crewSurvival')).toBe(false);
    const cvp = r.events.find((e) => e.type === 'sk1.casualty')!.payload as { side: string; vp: number };
    expect(cvp.side).toBe('ge');
    // 1 + 1 MA + 2 AF (6) and no crew: the crew is out (A26.222 EX).
    expect(cvp.vp).toBe(4);
    expect(crewOf(r.state)).toBeDefined();
  });

  it('malfunctioning the MA only leaves the MGs working for a captor; a weapon not there is refused', () => {
    const { engine, state } = mph();
    const s = act(engine, state, { type: 'vehicle.abandon', vehicle: 'pz', destroy: ['MA'] } as Step).state;
    expect(s.pieces['pz']!.tags['malf']).toBe(true);
    expect(held(s, 'pz').every((w) => w.tags['malf'] === undefined)).toBe(true);
    const b = mph({ malf: true });
    expect(why(b.engine, b.state, { type: 'vehicle.abandon', vehicle: 'pz', destroy: ['MA'] } as Step)).toMatch(/D5\.411/);
  });

  it('it scrounges at once with the dr and no TI: dr 2 gives two of its MGs as LMGs, the vehicle Scrounged', () => {
    const { engine, state } = mph({}, [2]);
    const s = settle(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 'pz', scrounge: true } as Step));
    const c = crewOf(s);
    expect(held(s, c.id).map((p) => p.defId)).toEqual(['ge.LMG', 'ge.LMG']);
    expect(c.tags['ti']).toBeUndefined();
    expect(s.pieces['pz']!.tags['scrounged']).toBe(true);
  });
});
