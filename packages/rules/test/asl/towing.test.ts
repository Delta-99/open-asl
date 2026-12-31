import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import {
  CZ_DEF,
  CZ_DEF_ID,
  czAt,
  aslConcealmentModules,
  aslCoreModules,
  applyVehicleEffect,
  GUN_DIRECT_HIT_EVENT,
  GUN_RANDOM_DESTRUCTION_EVENT,
  gunIdents,
  hookIllegal,
  isOrdnance,
  limberFireBar,
  moveState,
  ordnanceOf,
  piecesModule,
  ppCapacity,
  redactState,
  turnModule,
  type CounterDef,
  type ScenarioDef,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Limbering, towing, En Portee and voluntary Abandonment (ASLRB C10.1-C10.13, C10.2-C10.26, C10.31, C10.5-C10.54, D5.41,
 * D5.42): a German crew with a 7.5cm INF Gun (non-QSU, M10), the 10.5cm ART (circled M6) and a 3.7cm PaK (QSU, portee by
 * the Opel truck 1941-8/43) beside an Opel truck (T7, 28 MP, 21 PP) and an SdKfz 7 (T-4, 17 MP, 19 PP) on board u's Open
 * Ground, a Russian squad far off.
 */

const testModule: RuleModule = {
  id: 'test.towing',
  install(r) {
    r.action<Action & { id: string; tags: Record<string, unknown> }>({
      type: 'test.tag',
      decisionKinds: ['phase', 'firstFire'],
      resolve(ctx, a) {
        ctx.emit('piece.tagged', { id: a.id, tags: a.tags as Record<string, never> });
      },
    });
    r.action<Action & { id: string }>({
      type: 'test.wreck',
      decisionKinds: ['phase', 'firstFire'],
      resolve(ctx, a) {
        applyVehicleEffect(ctx, a.id, 'wreck', 'test');
      },
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', date: 'June 1942', month: 6, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const truck = (id: string, name: string, mp: number, pp: number, tow: number, movementType: 'truck' | 'halftrack') =>
  ({ id, nationality: 'ge', name, kind: 'vehicle', tracked: false, movementType, mp, groundPressure: 'normal', unarmored: true, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: {}, cs: 6, csPassengersOnly: true, ceDrm: 2, crewMorale: 8, cvp: 0, pp, tow }) as CounterDef;
const COUNTERS: Record<string, CounterDef> = {
  'ge.opel': truck('ge.opel', 'Opel 6700', 28, 21, 7, 'truck'),
  'ge.sdkfz7': truck('ge.sdkfz7', 'SdKfz 7', 17, 19, -4, 'halftrack'),
  // An armed halftrack (an Inherent crew, ASLRB D5.1): the unarmed Opel above has only a Driver, who never leaves it.
  'ge.spw251': { ...truck('ge.spw251', 'SPW 251/1', 12, 13, 3, 'halftrack'), mg: { bmg: 3, aamg: 3 } } as CounterDef,
  'ge.INF75': { id: 'ge.INF75', nationality: 'ge', kind: 'gun', type: 'INF', caliber: 75, barrel: '*', rof: 2, m: 10, targetSize: 'small', mount: 'NT', qsu: false, gunshield: true, ammo: { he: true, ap: false }, repair: 1, removeOnRepair6: true } as CounterDef,
  'ge.AR105': { id: 'ge.AR105', nationality: 'ge', kind: 'gun', type: 'ART', caliber: 105, rof: 1, m: 6, targetSize: 'normal', mount: 'NT', qsu: false, gunshield: false, ammo: { he: true, ap: true }, repair: 1, removeOnRepair6: true, mCircled: true } as CounterDef,
  'ge.AT37L': { id: 'ge.AT37L', nationality: 'ge', kind: 'gun', type: 'AT', caliber: 37, barrel: 'L', rof: 3, m: 12, targetSize: 'small', mount: 'NT', qsu: true, gunshield: true, ammo: { he: true, ap: true }, repair: 1, removeOnRepair6: true, portee: { vehicles: ['ge.opel'], from: { year: 1941 }, to: { year: 1943, month: 8 }, fire: true } } as CounterDef,
  'ge.AA20L4': { id: 'ge.AA20L4', nationality: 'ge', kind: 'gun', type: 'AA', caliber: 20, barrel: 'L', rof: 3, ife: 4, m: 10, targetSize: 'small', mount: '360', qsu: false, gunshield: false, ammo: { he: true, ap: true }, b: 11, repair: 1, removeOnRepair6: true, lf: { rof: 2, b: 10, mount: 'NT' } } as CounterDef,
  'am.AA76L': { id: 'am.AA76L', nationality: 'am', kind: 'gun', type: 'AA', caliber: 76, barrel: 'L', rof: 1, m: 4, targetSize: 'normal', mount: '360', qsu: true, gunshield: false, ammo: { he: true, ap: true }, repair: 1, removeOnRepair6: true, nm: true } as CounterDef,
  'ge.ATrf': { id: 'ge.ATrf', nationality: 'ge', kind: 'gun', type: 'AT', caliber: 75, barrel: 'L', rof: 2, m: 6, targetSize: 'normal', mount: 'NT', qsu: false, gunshield: true, ammo: { he: true, ap: true }, repair: 1, removeOnRepair6: true, rfnm: true } as CounterDef,
  'ge.128c': { id: 'ge.128c', nationality: 'ge', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef,
};

type Step = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: Step[]) => {
  let s = state;
  for (const a of actions) s = act(engine, s, a).state;
  return s;
};
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const pass = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 8 && engine.currentDecision(t)?.owner === 'ru'; i++) t = play(engine, t, { type: 'defPass' });
  return t;
};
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
const legalTypes = (engine: Engine, s: GameState, side = 'ge') => engine.legalActions(s, side).map((a) => a.type);

const bed = (pieces: PieceSpec[], startPhase = 'MPh') =>
  makeEngine({
    board: 'u',
    scenario: GE_RU,
    modules: ASL,
    counters: COUNTERS,
    startPhase,
    seed: 'pass',
    pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' }],
  });
const gunBed = (gun: string, tags: Record<string, unknown> = {}, more: PieceSpec[] = []): PieceSpec[] => [
  { id: 'crew', def: 'ge.228c', side: 'ge', hex: 'uQ5' },
  { id: 'gun', def: gun, side: 'ge', heldBy: 'crew', tags: { ca: 0, ...tags } },
  ...more,
];
const opel: PieceSpec = { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } };

describe('C10.2-C10.23: limbering', () => {
  it('the crew limbers its non-QSU Gun in the PFPh; neither fires that Player Turn; the next Player Turn the limbered Gun is pushed', () => {
    const { engine, state } = bed(gunBed('ge.INF75'), 'PFPh');
    expect(legalTypes(engine, state)).toContain('gun.limber');
    // Not limbered, it cannot be pushed (C10.2).
    let s = play(engine, state, { type: 'gun.limber', gun: 'gun', ca: 2 });
    expect(s.pieces['gun']!.tags['limbered']).toBe(true);
    expect(s.pieces['gun']!.tags['ca']).toBe(2);
    expect(s.pieces['crew']!.tags['ti']).toBeUndefined();
    // Neither may fire in the Player Turn of limbering (C10.21), nor unlimber again in it.
    expect(check(engine, s, { type: 'fire', decl: { units: ['crew'], sw: [], target: 'uQ9' } })).toMatch(/C10\.21/);
    expect(check(engine, s, { type: 'gun.unlimber', gun: 'gun' })).toMatch(/C10\.21/);
    // The plain Fire entry asks the same: greyed for that crew, with the reason.
    expect(limberFireBar(engine.env(s), 'crew')).toMatch(/C10\.21/);
    // Nor is it designated to fire in the AFPh instead (A7.25 with C10.21): not offered, refused with the reason.
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'fire.opportunity' && (a['units'] as string[]).includes('crew'))).toBe(false);
    expect(check(engine, s, { type: 'fire.opportunity', units: ['crew'] })).toMatch(/C10\.21/);
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    expect(limberFireBar(engine.env(s), 'crew')).toBeNull();
    expect(s.pieces['gun']!.tags['limberTurn']).toBeUndefined();
    expect(s.pieces['crew']!.tags['limberTurn']).toBeUndefined();
    s = play(engine, s, { type: 'move.start', units: ['crew'], manhandle: 'gun' });
    expect(moveState(engine.env(s))?.manhandle?.gun).toBe('gun');
  });

  it('a limbered Gun keeps its letter when asked with only the state and statics, as the board asks (C10.24 view not needed)', () => {
    const { engine, state } = bed(gunBed('ge.INF75', { limbered: true }, [{ id: 'gun2', def: 'ge.AR105', side: 'ge', heldBy: 'crew', tags: { ca: 0 } }]));
    const bare = { state, statics: engine.env(state).statics };
    expect(isOrdnance(bare as never, state.pieces['gun']!)).toBe(true);
    expect([...gunIdents(state, bare).entries()].sort()).toEqual([['gun', 'A'], ['gun2', 'B']]);
  });

  it('an unlimbered non-QSU Gun is not pushed; a limbered Gun does not fire (no LF)', () => {
    const { engine, state } = bed(gunBed('ge.INF75'));
    expect(check(engine, state, { type: 'move.start', units: ['crew'], manhandle: 'gun' })).toMatch(/limbered/);
    const lim = bed(gunBed('ge.INF75', { limbered: true, ca: 3 }), 'PFPh');
    expect(check(lim.engine, lim.state, { type: 'fire.ordnance', shot: { weapon: 'gun', target: 'uQ9', targetType: 'ITT' } })).toMatch(/limbered Gun cannot fire/);
    expect(lim.engine.legalActions(lim.state, 'ge').some((a) => a.type === 'fire.ordnance')).toBe(false);
    const free = bed(gunBed('ge.INF75', { ca: 3 }), 'PFPh');
    expect(free.engine.legalActions(free.state, 'ge').some((a) => a.type === 'fire.ordnance')).toBe(true);
  });

  it('C3.22: a Gun its crew cannot fire (limbered without LF, or (un)limbered this Player Turn) does not turn without firing', () => {
    const { engine, state } = bed(gunBed('ge.INF75'), 'PFPh');
    const turns = (s: GameState) => engine.legalActions(s, 'ge').filter((a) => a.type === 'gun.changeCa').length;
    expect(turns(state)).toBeGreaterThan(0);
    const s = play(engine, state, { type: 'gun.limber', gun: 'gun' });
    expect(check(engine, s, { type: 'gun.changeCa', gun: 'gun', ca: 3 })).toMatch(/C3\.22/);
    expect(turns(s)).toBe(0);
    // The next Player Turn it is still limbered: no fire, so no turn either.
    const later = bed(gunBed('ge.INF75', { limbered: true }), 'PFPh');
    expect(check(later.engine, later.state, { type: 'gun.changeCa', gun: 'gun', ca: 3 })).toMatch(/C3\.22/);
    // A limbered LF Gun fires limbered (C10.24), so it may.
    const lf = bed(gunBed('ge.AA20L4', { limbered: true }), 'PFPh');
    expect(check(lf.engine, lf.state, { type: 'gun.changeCa', gun: 'gun', ca: 3 })).toBeNull();
  });

  it('unlimbering makes the crew and Gun TI (C10.22); a QSU or NM Gun is never (un)limbered (C10.23, C10.26)', () => {
    const { engine, state } = bed(gunBed('ge.INF75', { limbered: true }), 'PFPh');
    const s = play(engine, state, { type: 'gun.unlimber', gun: 'gun' });
    expect(s.pieces['gun']!.tags['limbered']).toBeUndefined();
    expect(s.pieces['gun']!.tags['ti']).toBe(true);
    expect(s.pieces['crew']!.tags['ti']).toBe(true);
    const q = bed(gunBed('ge.AT37L'), 'PFPh');
    expect(check(q.engine, q.state, { type: 'gun.limber', gun: 'gun' })).toMatch(/QSU/);
    const nm = bed([{ id: 'crew', def: 'ge.228c', side: 'ge', hex: 'uQ5' }, { id: 'gun', def: 'am.AA76L', side: 'ge', heldBy: 'crew', tags: { ca: 0 } }], 'PFPh');
    expect(check(nm.engine, nm.state, { type: 'gun.limber', gun: 'gun' })).toMatch(/NM/);
  });

  it('a limbered LF Gun fires with its limbered side (C10.24): ROF 2, B10, NT, no L', () => {
    const { engine, state } = bed(gunBed('ge.AA20L4', { limbered: true }), 'PFPh');
    const v = ordnanceOf(engine.env(state), state.pieces['gun']!)!;
    expect(v).toMatchObject({ rof: 2, b: 10, mount: 'NT' });
    expect(v.barrel).toBeUndefined();
    const un = bed(gunBed('ge.AA20L4'), 'PFPh');
    expect(ordnanceOf(un.engine.env(un.state), un.state.pieces['gun']!)).toMatchObject({ rof: 3, b: 11, mount: '360', barrel: 'L' });
  });

  it('RFNM: no CA change (Case A) and never pushed (C10.25)', () => {
    const { engine, state } = bed(gunBed('ge.ATrf'), 'PFPh');
    expect(check(engine, state, { type: 'gun.changeCa', gun: 'gun', ca: 2 })).toMatch(/RFNM/);
    expect(check(engine, state, { type: 'gun.limber', gun: 'gun' })).toMatch(/RFNM/);
  });
});

describe('C10.1, C10.11, C10.12, C10.13: towing', () => {
  const hook = (engine: Engine, s: GameState, extra: Record<string, unknown> = {}) => pass(engine, play(engine, pass(engine, play(engine, s, { type: 'vmove.begin', vehicle: 'tr' })), { type: 'tow.hook', vehicle: 'tr', gun: 'gun', ...extra }));

  it('a Stopped truck hooks up a limbered Gun for half its MP; all are TI; the next Player Turn it tows it and pays +1 MP a hex', () => {
    const { engine, state } = bed([...gunBed('ge.INF75', { limbered: true }), opel]);
    let s = pass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'tr' }));
    // Offered both ways: the crew stays on foot, or loads into the truck as it hooks up (C10.11).
    expect(engine.legalActions(s, 'ge').filter((a) => a.type === 'tow.hook')).toEqual([
      expect.objectContaining({ vehicle: 'tr', gun: 'gun' }),
      expect.objectContaining({ vehicle: 'tr', gun: 'gun', load: true }),
    ]);
    expect(engine.legalActions(s, 'ge').filter((a) => a.type === 'tow.hook')[0]).not.toHaveProperty('load');
    s = hook(engine, state, { load: true });
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    expect(s.pieces['gun']!.tags['inTow']).toBe(true);
    expect(s.pieces['crew']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    for (const id of ['gun', 'crew', 'tr']) expect(s.pieces[id]!.tags['ti'], id).toBe(true);
    // C10.13: 21 PP less four for a < 100mm Gun.
    expect(ppCapacity(engine.env(s), 'tr')).toBe(17);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && (a as { vehicle?: string }).vehicle === 'tr')).toBe(false);
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    for (const id of ['gun', 'crew', 'tr']) expect(s.pieces[id]!.tags['ti'], id).toBeUndefined();
    expect(engine.env(s).query('vehicle.extraMp', { vehicle: 'tr', hex: 'uQ6' }, 0)).toBe(1);
    // The same step costs one MP more than without the Gun.
    const stepCost = (eng: Engine, st: GameState) => {
      let t = pass(eng, play(eng, st, { type: 'vmove.start', vehicle: 'tr' }));
      const before = moveState(eng.env(t))!.spent['tr']!;
      t = pass(eng, play(eng, t, { type: 'move.step', to: 'uQ4' }));
      return { t, cost: moveState(eng.env(t))!.spent['tr']! - before };
    };
    const towing = stepCost(engine, s);
    const free = bed([opel]);
    expect(towing.cost - stepCost(free.engine, free.state).cost).toBe(1);
    expect(towing.t.pieces['gun']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
  });

  it('unhooking: the crew disembarks with the Gun; both are TI; the truck drives on; the Gun is not pushed that Player Turn (C10.12, C10.3)', () => {
    const { engine, state } = bed([
      { id: 'crew', def: 'ge.228c', side: 'ge', aboard: 'tr' },
      { id: 'gun', def: 'ge.INF75', side: 'ge', aboard: 'tr', tags: { ca: 0, limbered: true, inTow: true } },
      opel,
    ]);
    let s = pass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'tr' }));
    expect(legalTypes(engine, s)).toContain('tow.unhook');
    s = pass(engine, play(engine, s, { type: 'tow.unhook', vehicle: 'tr', ca: 3 }));
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'held', by: 'crew' });
    expect(s.pieces['gun']!.tags['ca']).toBe(3);
    expect(s.pieces['gun']!.tags['inTow']).toBeUndefined();
    expect(s.pieces['crew']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(s.pieces['crew']!.tags['ti']).toBe(true);
    expect(moveState(engine.env(s))?.units).toEqual(['tr']);
    expect(legalTypes(engine, s)).toContain('vmove.start');
    s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    expect(engine.env(s).query('gun.cannotPush', { gun: 'gun' }, null)).toMatch(/unhooked this Player Turn/);
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    for (const k of ['unhooked', 'ti']) expect(s.pieces['gun']!.tags[k], k).toBeUndefined();
    expect(s.pieces['gun']!.tags['limbered']).toBe(true);
  });

  it('refusals: T# above M# (C10.1), a non-limbered Gun, a crew that spent over half its MF (C10.11)', () => {
    const ar = bed([...gunBed('ge.AR105', { limbered: true }), opel]);
    let s = pass(ar.engine, play(ar.engine, ar.state, { type: 'vmove.begin', vehicle: 'tr' }));
    expect(hookIllegal(ar.engine.env(s), 'tr', 'gun')).toMatch(/T7.*M6/);
    const inf = bed([...gunBed('ge.INF75'), opel]);
    s = pass(inf.engine, play(inf.engine, inf.state, { type: 'vmove.begin', vehicle: 'tr' }));
    expect(hookIllegal(inf.engine.env(s), 'tr', 'gun')).toMatch(/limbered/);
    const tired = bed([...gunBed('ge.INF75', { limbered: true }), opel]);
    s = play(tired.engine, tired.state, { type: 'test.tag', id: 'crew', tags: { mphMf: 3 } });
    s = pass(tired.engine, play(tired.engine, s, { type: 'vmove.begin', vehicle: 'tr' }));
    expect(hookIllegal(tired.engine.env(s), 'tr', 'gun')).toMatch(/half its MF/);
  });

  it('a circled M# costs two-thirds: the SdKfz 7 (17 MP) hooks up the 10.5cm ART for 12 MP; ≥ 100mm takes 8 PP (C10.11, C10.13)', () => {
    const { engine, state } = bed([...gunBed('ge.AR105', { limbered: true }), { id: 'tr', def: 'ge.sdkfz7', side: 'ge', hex: 'uQ5', tags: { vca: 0 } }]);
    let s = pass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'tr' }));
    s = pass(engine, play(engine, s, { type: 'tow.hook', vehicle: 'tr', gun: 'gun' }));
    expect(s.pieces['gun']!.tags['inTow']).toBe(true);
    expect(moveState(engine.env(s))?.spent['tr'] ?? 12).toBe(12);
    expect(ppCapacity(engine.env(s), 'tr')).toBe(11);
  });

  it('D5.43: a crew pinned by the DEFENDER\'s fire at the hook-up fails it; the MP stay spent and the truck may go on', () => {
    const { engine, state } = bed([...gunBed('ge.INF75', { limbered: true }), opel]);
    let s = pass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'tr' }));
    s = play(engine, s, { type: 'tow.hook', vehicle: 'tr', gun: 'gun' });
    expect(engine.currentDecision(s)?.owner).toBe('ru');
    s = pass(engine, play(engine, s, { type: 'test.tag', id: 'crew', tags: { pinned: true }, side: 'ru' }));
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'held', by: 'crew' });
    expect(moveState(engine.env(s))?.spent['tr']).toBe(14);
    expect(s.pieces['tr']!.tags['ti']).toBeUndefined();
    expect(s.pieces['tr']!.tags['towHook']).toBeUndefined();
    expect(legalTypes(engine, s)).toContain('vmove.start');
  });

  it('the Gun in tow is destroyed with its truck (C10.1)', () => {
    const { engine, state } = bed([{ id: 'gun', def: 'ge.INF75', side: 'ge', aboard: 'tr', tags: { ca: 0, limbered: true, inTow: true } }, opel]);
    const s = play(engine, state, { type: 'test.wreck', id: 'tr' });
    expect(s.pieces['gun']!.loc.kind).toBe('eliminated');
  });

  it('hooking up takes the Gun out of its Emplacement (C11.3)', () => {
    const { engine, state } = bed([...gunBed('ge.INF75', { limbered: true, emplaced: true }), opel]);
    expect(state.pieces['gun']!.tags['emplaced']).toBe(true);
    let s = hook(engine, state);
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    expect(s.pieces['gun']!.tags['inTow']).toBe(true);
    expect(s.pieces['gun']!.tags['emplaced']).toBeUndefined();
  });

  it('an attack on the towing truck\'s hex never rolls the Gun Destruction Table for the Gun in tow: it shares its vehicle\'s fate (C11.6 note 1, C10.1)', () => {
    const counters = { ...COUNTERS, 'ru.MTR': { id: 'ru.MTR', nationality: 'ru', kind: 'sw', type: 'MTR', ordnance: { caliber: 50, barrel: '*', minRange: 2, maxRange: 13 }, fp: 0, range: 13, pp: 5, rof: 3, repair: 1, removeOnRepair6: true } as CounterDef };
    // A Russian 50mm Mortar hits the Opel towing the INF Gun with the Area Target Type: To Hit 1+2, then each IFT DR.
    const shoot = (ift: [number, number]) => {
      const { engine, state } = makeEngine({
        board: 'u',
        scenario: { ...GE_RU, firstSide: 'ru' },
        modules: ASL,
        counters,
        startPhase: 'PFPh',
        dice: [1, 2, ...ift, 6, 6, 6, 6],
        pieces: [{ id: 'gun', def: 'ge.INF75', side: 'ge', aboard: 'tr', tags: { ca: 0, limbered: true, inTow: true } }, opel, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' }, { id: 'rm', def: 'ru.MTR', side: 'ru', heldBy: 'r' }],
      });
      return act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'rm', target: 'uQ5', targetType: 'ATT' } });
    };
    const gunTable = (r: { events: { type: string }[] }) => r.events.filter((e) => e.type === GUN_DIRECT_HIT_EVENT || e.type === GUN_RANDOM_DESTRUCTION_EVENT);
    // A burning wreck: the Gun goes with it, by C10.1, not by the table.
    const kill = shoot([1, 1]);
    expect(kill.state.pieces['tr']!.tags['wreck']).toBe(true);
    expect(kill.state.pieces['gun']!.loc.kind).toBe('eliminated');
    expect(gunTable(kill)).toEqual([]);
    // No effect on the truck: the Gun is still in tow, unharmed.
    const miss = shoot([5, 6]);
    expect(miss.state.pieces['tr']!.tags['wreck']).toBeUndefined();
    expect(miss.state.pieces['gun']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    expect(miss.state.pieces['gun']!.tags['malf']).toBeUndefined();
    expect(gunTable(miss)).toEqual([]);
  });

  it('A12.11: a hidden truck hides the Gun it tows: the Russian view is the same with or without it', () => {
    const view = (towed: boolean) => {
      const { engine, state } = bed([{ ...opel, tags: { vca: 0, hip: true } }, ...(towed ? [{ id: 'gun', def: 'ge.INF75', side: 'ge', aboard: 'tr', tags: { ca: 0, limbered: true, inTow: true } }] : [])]);
      return { ru: redactState(engine, state, 'ru').pieces, ge: redactState(engine, state, 'ge').pieces };
    };
    const a = view(true);
    const b = view(false);
    expect(a.ru['gun']).toBeUndefined();
    expect(Object.keys(a.ru).sort()).toEqual(Object.keys(b.ru).sort());
    expect(a.ge['gun']?.loc).toEqual({ kind: 'aboard', by: 'tr' });
  });
});

describe('C10.5-C10.54: En Portee', () => {
  it('the crew spends its MPh loading the PaK onto the Opel; both TI; next turn the crew boards and takes the Gun, whose CA follows the VCA', () => {
    const { engine, state } = bed([...gunBed('ge.AT37L'), opel]);
    expect(legalTypes(engine, state)).toContain('move.portee');
    let s = pass(engine, play(engine, state, { type: 'move.portee', crew: 'crew', vehicle: 'tr' }));
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'move.end' }));
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    expect(s.pieces['gun']!.tags['portee']).toBe('tr');
    expect(s.pieces['crew']!.tags['ti']).toBe(true);
    expect(s.pieces['tr']!.tags['ti']).toBe(true);
    expect(ppCapacity(engine.env(s), 'tr')).toBe(5);
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    s = play(engine, s, { type: 'move.start', units: ['crew'] });
    s = pass(engine, play(engine, s, { type: 'move.board', vehicle: 'tr' }));
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'move.end' }));
    s = pass(engine, s);
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'held', by: 'crew' });
    s = pass(engine, play(engine, s, { type: 'vmove.start', vehicle: 'tr' }));
    s = pass(engine, play(engine, s, { type: 'vmove.turn', vca: 1 }));
    expect(s.pieces['gun']!.tags['ca']).toBe(1);
    expect(check(engine, s, { type: 'gun.changeCa', gun: 'gun', ca: 3 })).not.toBeNull();
  });

  it('a Gun is not loaded onto a vehicle that has spent MP this MPh, nor outside the Note\'s period (C10.51, C10.5)', () => {
    const { engine, state } = bed([...gunBed('ge.AT37L'), opel]);
    let s = pass(engine, play(engine, state, { type: 'vmove.begin', vehicle: 'tr' }));
    s = pass(engine, play(engine, s, { type: 'vmove.delay' }));
    s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    expect(check(engine, s, { type: 'move.portee', crew: 'crew', vehicle: 'tr' })).toMatch(/MP this MPh/);
    const late = makeEngine({ board: 'u', scenario: { ...GE_RU, date: 'June 1944' }, modules: ASL, counters: COUNTERS, startPhase: 'MPh', seed: 'pass', pieces: [...gunBed('ge.AT37L'), opel, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9' }] });
    expect(check(late.engine, late.state, { type: 'move.portee', crew: 'crew', vehicle: 'tr' })).toMatch(/period/);
  });
});

describe('C10.52-C10.54: Portee Fire and unloading', () => {
  const aboard = (extraTruck: Record<string, unknown> = {}) =>
    bed([
      { id: 'crew', def: 'ge.228c', side: 'ge', aboard: 'tr' },
      { id: 'gun', def: 'ge.AT37L', side: 'ge', heldBy: 'crew', tags: { ca: 3, portee: 'tr' } },
      { ...opel, tags: { vca: 3, ...extraTruck } },
    ], 'PFPh');
  it('the Passenger crew fires its porteed PaK from the stopped truck in the PFPh; not while the truck is in Motion', () => {
    const { engine, state } = aboard();
    expect(check(engine, state, { type: 'fire.ordnance', shot: { weapon: 'gun', target: 'uQ9', targetType: 'ITT' } })).toBeNull();
    const m = aboard({ motion: true });
    expect(check(m.engine, m.state, { type: 'fire.ordnance', shot: { weapon: 'gun', target: 'uQ9', targetType: 'ITT' } })).toMatch(/Motion Fire/);
  });
  it('getting out, the crew leaves the Gun in the truck; it then unloads the Gun with its whole MPh (C10.51)', () => {
    const { engine, state } = aboard();
    let s = advanceTo(engine, state, 'MPh', 'ge', 1);
    s = pass(engine, play(engine, s, { type: 'vmove.begin', vehicle: 'tr' }));
    s = pass(engine, play(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['crew'] }));
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    s = pass(engine, play(engine, s, { type: 'vmove.end' }));
    // The truck spent MP this MPh: no unloading now (C10.51).
    expect(check(engine, s, { type: 'move.portee', crew: 'crew', vehicle: 'tr' })).not.toBeNull();
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    s = pass(engine, play(engine, s, { type: 'move.portee', crew: 'crew', vehicle: 'tr' }));
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'move.end' }));
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'held', by: 'crew' });
    expect(s.pieces['gun']!.tags['portee']).toBeUndefined();
    expect(s.pieces['crew']!.tags['ti']).toBe(true);
  });
  it('the porteed Gun is eliminated with its truck (C10.52)', () => {
    const { engine, state } = aboard();
    const s = play(engine, state, { type: 'test.wreck', id: 'tr' });
    expect(s.pieces['gun']!.loc.kind).toBe('eliminated');
  });
});

describe('D5.41, D5.42: voluntary Abandonment and a new crew', () => {
  const spw: PieceSpec = { id: 'tr', def: 'ge.spw251', side: 'ge', hex: 'uQ5', tags: { vca: 0 } };
  it('D5.1: an unarmed truck\'s Inherent Driver never leaves it: no Abandonment is offered, and one asked for is refused', () => {
    const { engine, state } = bed([opel]);
    expect(legalTypes(engine, state)).not.toContain('vehicle.abandon');
    expect(check(engine, state, { type: 'vehicle.abandon', vehicle: 'tr' })).toMatch(/Inherent Driver never leaves it \(ASLRB D5\.1\)/);
  });

  it('the crew abandons the halftrack (a crew counter beneath it); it may not get back in that Player Turn; next MPh it does, and the halftrack drives', () => {
    const { engine, state } = bed([spw]);
    expect(legalTypes(engine, state)).toContain('vehicle.abandon');
    let s = pass(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 'tr' }));
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'move.end' }));
    expect(s.pieces['tr']!.tags['abandoned']).toBe(true);
    const crew = Object.values(s.pieces).find((p) => p.defId === 'ge.128c')!;
    expect(crew.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(s.pieces['tr']!.tags['abandonedTurn']).toBe(true);
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    expect(s.pieces['tr']!.tags['abandonedTurn']).toBeUndefined();
    expect(legalTypes(engine, s)).toContain('move.reenter');
    s = pass(engine, play(engine, s, { type: 'move.reenter', crew: crew.id, vehicle: 'tr' }));
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'move.end' }));
    expect(s.pieces['tr']!.tags['abandoned']).toBeUndefined();
    expect(s.pieces[crew.id]!.loc.kind).toBe('eliminated');
    expect(s.pieces[crew.id]!.tags['crewedVehicle']).toBe('tr');
    s = advanceTo(engine, s, 'MPh', 'ge', 3);
    expect(legalTypes(engine, s)).toContain('vmove.start');
  });

  it('abandoning, the crew may unhook the Gun it towed, which it then possesses beneath the halftrack (D5.41)', () => {
    const { engine, state } = bed([{ id: 'gun', def: 'ge.INF75', side: 'ge', aboard: 'tr', tags: { ca: 0, limbered: true, inTow: true } }, spw]);
    let s = pass(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 'tr', unhook: true }));
    if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'move.end' }));
    const crew = Object.values(s.pieces).find((p) => p.defId === 'ge.128c')!;
    expect(s.pieces['gun']!.loc).toEqual({ kind: 'held', by: crew.id });
    expect(s.pieces['tr']!.tags['abandoned']).toBe(true);
    s = advanceTo(engine, s, 'MPh', 'ge', 2);
    expect(s.pieces['gun']!.tags['unhooked']).toBeUndefined();
  });
});

describe('C10.1, D2.2: no Reverse Movement while towing', () => {
  it('a truck towing a Gun may not start in Reverse; one towing a 5/8" 81mm MTR may (C10.1 EXC); one towing nothing may', () => {
    const towing = bed([{ id: 'gun', def: 'ge.INF75', side: 'ge', aboard: 'tr', tags: { ca: 0, limbered: true, inTow: true } }, opel]);
    expect(legalTypes(towing.engine, towing.state)).not.toContain('vmove.reverse');
    expect(towing.engine.validate(towing.state, { type: 'vmove.reverse', vehicle: 'tr', side: 'ge', decisionId: towing.engine.currentDecision(towing.state)!.id } as never)).toMatch(/towing a Gun may not use Reverse/);
    const mtr = bed([{ id: 'gun', def: 'am.MTR81s', side: 'ge', aboard: 'tr', tags: { ca: 0, limbered: true, inTow: true } }, opel]);
    expect(legalTypes(mtr.engine, mtr.state)).toContain('vmove.reverse');
    const free = bed([opel]);
    expect(legalTypes(free.engine, free.state)).toContain('vmove.reverse');
  });
});

describe('A12.2: a crew loading as its Gun is hooked up shares the truck\'s concealment', () => {
  // A broken enemy strips no "?" (A12.14).
  const czBed = (pieces: PieceSpec[]) => makeEngine({ board: 'u', scenario: GE_RU, modules: [...ASL, ...aslConcealmentModules], counters: { ...COUNTERS, [CZ_DEF_ID]: CZ_DEF }, startPhase: 'MPh', seed: 'pass', pieces: [...pieces, { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'uQ5' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ9', tags: { broken: true } }] });
  const hookLoad = (engine: Engine, s: GameState) => pass(engine, play(engine, pass(engine, play(engine, s, { type: 'vmove.begin', vehicle: 'tr' })), { type: 'tow.hook', vehicle: 'tr', gun: 'gun', load: true }));
  it('a concealed crew loading into an unconcealed truck loses its "?" (Q&A [K33] to A12., A12.2 & D6.)', () => {
    const { engine, state } = czBed([{ id: 'crew', def: 'ge.228c', side: 'ge', hex: 'uQ5', tags: { concealed: true } }, { id: 'gun', def: 'ge.INF75', side: 'ge', heldBy: 'crew', tags: { ca: 0, limbered: true } }, opel]);
    expect(state.pieces['crew']!.tags['concealed']).toBe(true);
    const s = hookLoad(engine, state);
    expect(s.pieces['crew']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    expect(s.pieces['crew']!.tags['concealed']).toBeUndefined();
    expect(czAt(engine.env(s), 'uQ5', 'ge')).toEqual([]);
  });
  it('both concealed, both keep it', () => {
    const { engine, state } = czBed([{ id: 'crew', def: 'ge.228c', side: 'ge', hex: 'uQ5', tags: { concealed: true } }, { id: 'gun', def: 'ge.INF75', side: 'ge', heldBy: 'crew', tags: { ca: 0, limbered: true } }, { ...opel, tags: { vca: 0, concealed: true } }]);
    expect([state.pieces['crew']!.tags['concealed'], state.pieces['tr']!.tags['concealed']]).toEqual([true, true]);
    const s = hookLoad(engine, state);
    expect(s.pieces['crew']!.loc).toEqual({ kind: 'aboard', by: 'tr' });
    expect(czAt(engine.env(s), 'uQ5', 'ge')).toHaveLength(1);
    expect([s.pieces['crew']!.tags['concealed'], s.pieces['tr']!.tags['concealed']]).toEqual([true, true]);
  });
});
