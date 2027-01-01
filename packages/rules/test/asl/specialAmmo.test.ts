import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslConcealmentModules, aslCoreModules, ammoColumn, ammoStatus, defaultAmmo, fortCounters, piecesModule, shotContext, simpleShots, statics, toHitNumber, turnModule, sideToward, type CounterDef, type FortPlacement, type GunDef, type OrdnanceShot } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Special Ammunition as full ASL reads it (ASLRB C8.3, C8.31, C8.6, A7.4, C4.3; German Ordnance Notes A and B): the HEAT dates,
 * HEAT at Infantry behind a wall or in rubble, the German 37mm H#[9], the 28LL/40LL round, WP in any friendly fire phase
 * before other fire, and SMOKE at a Location holding only friendly units. The Starter Kit answers stay as they were.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
/** Places fortification counters as the setup would (a roadblock on a hexside). */
const testModule: RuleModule = {
  id: 'test.specialAmmo',
  install(r) {
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        const n = fortCounters(ctx).length;
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${n + i + 1}`, side: a.fortSide })) });
      },
    });
  },
};
const ASL: RuleModule[] = [...SK, ...aslCoreModules, ...aslConcealmentModules, testModule];
const GUN = { kind: 'gun', m: 12, targetSize: 'small', mount: 'NT', qsu: true, gunshield: true, repair: 1, removeOnRepair6: true } as const;
/** The German 37L AT Gun as the counter gives it: H6 (the H6[9] of the full counter), APCR by year. */
const AT37L = { ...GUN, id: 'ge.AT37L', nationality: 'ge', type: 'AT', caliber: 37, barrel: 'L', rof: 3, ammo: { he: true, ap: true }, specialAmmo: [{ kind: 'HEAT', steps: [{ n: 6 }] }, { kind: 'APCR', steps: [{ n: 4, from: { year: 1941 } }, { n: 5, from: { year: 1942 } }] }] } as CounterDef;
/** The Russian 76* INF Gun: Smoke 8, HEAT 6. */
const INF76 = { ...GUN, id: 'ru.INF76s', nationality: 'ru', type: 'INF', caliber: 76, barrel: '*', rof: 2, ammo: { he: true, ap: true }, specialAmmo: [{ kind: 'SMOKE', steps: [{ n: 8 }] }, { kind: 'HEAT', steps: [{ n: 6 }] }] } as CounterDef;
/** A German 4.2cm lePaK 41 (40LL), as German Ordnance Note A describes it, with an APCR entry to test C4.3's exemption. */
const AT40LL = { ...GUN, id: 'ge.AT40LL', nationality: 'ge', type: 'AT', caliber: 40, barrel: 'LL', rof: 2, ammo: { he: true, ap: true }, specialAmmo: [{ kind: 'APCR', steps: [{ n: 4 }] }] } as CounterDef;
/** The American 75 ART with WP 8 and Smoke 7. */
const AR75 = { ...GUN, id: 'am.AR75', nationality: 'am', type: 'ART', caliber: 75, rof: 2, ammo: { he: true, ap: true }, specialAmmo: [{ kind: 'SMOKE', steps: [{ n: 7 }] }, { kind: 'WP', steps: [{ n: 8 }] }] } as CounterDef;
/** A Gun with limited HE (C8.8: "HE#"), as an Assault Gun's counter shows it. */
const HE7 = { ...GUN, id: 'ge.HE7', nationality: 'ge', type: 'AT', caliber: 75, barrel: 'L', rof: 1, ammo: { he: true, ap: true }, specialAmmo: [{ kind: 'HE', steps: [{ n: 7 }] }] } as CounterDef;
/** The German 75L PaK 40: APCR A5²/4³/3⁴, the C8.1 chart's 75L with "—" in 1945. */
const AT75L = { ...GUN, id: 'ge.AT75L', nationality: 'ge', type: 'AT', caliber: 75, barrel: 'L', rof: 1, ammo: { he: true, ap: true }, specialAmmo: [{ kind: 'APCR', steps: [{ n: 5, from: { year: 1942 } }, { n: 4, from: { year: 1943 } }, { n: 3, from: { year: 1944 } }] }] } as CounterDef;
const COUNTERS = { 'ge.AT75L': AT75L, 'ge.HE7': HE7, 'ge.AT37L': AT37L, 'ru.INF76s': INF76, 'ge.AT40LL': AT40LL, 'am.AR75': AR75 };
const SIDES = [
  { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
];
const far: PieceSpec[] = [
  { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uY10' },
  { id: 'rfar', def: 'ru.447', side: 'ru', hex: 'uA10' },
];
type Terrain = { terrain: string; elevation?: number };
function bed(pieces: PieceSpec[], opts: { asl?: boolean; date?: string; month?: number; dice?: number[]; startPhase?: string; terrain?: Record<string, Terrain>; firstSide?: string; sides?: typeof SIDES } = {}) {
  const scenario = { firstSide: opts.firstSide ?? 'ge', sides: opts.sides ?? SIDES, forces: [], date: opts.date ?? 'July 1944', month: opts.month ?? 7 };
  return makeEngine({ board: 'u', scenario, modules: opts.asl === false ? SK : ASL, pieces: [...pieces, ...far], counters: COUNTERS, startPhase: opts.startPhase ?? 'PFPh', dice: opts.dice ?? [], ...(opts.terrain ? { terrain: opts.terrain } : {}) });
}
const illegal = (engine: Engine, s: GameState, shot: OrdnanceShot, mode = 'prep', side = 'ge') => engine.env(s).query('ordnance.illegal', { shot, mode, side } as never, null);
const evs = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** Plays on, passing every fire and ending every phase, until `attacker`'s `phase` of the next Game Turn is open. */
function advanceTo(engine: Engine, s0: GameState, phase: string, attacker: string, turn = s0.turn + 1): GameState {
  let s = s0;
  for (let i = 0; i < 800 && !(s.turn === turn && s.phase === phase && s.attacker === attacker && engine.currentDecision(s)?.kind === 'phase'); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const x = legal.find((y) => y.type === 'defPass') ?? legal.find((y) => y.type === 'move.end' || y.type === 'vmove.end') ?? legal.find((y) => y.type === 'endPhase') ?? legal.find((y) => y.type === 'wa.done') ?? legal[0]!;
    s = act(engine, s, x).state;
  }
  return s;
}

const geGun = (def: string, hex = 'uN9'): PieceSpec[] => [
  { id: 'c', def: 'ge.228c', side: 'ge', hex },
  { id: 'g', def, side: 'ge', heldBy: 'c', tags: { ca: 0 } },
];

describe('C8.3 HEAT availability by date', () => {
  const pieces = [...geGun('ge.AT37L'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uN6' }];
  const heat: OrdnanceShot = { weapon: 'g', target: 'uN6', targetType: 'ITT', ammo: 'HEAT' };
  const terrain = { uN6: { terrain: 'building-stone' } };
  it('German ordnance HEAT from May 1942: refused in April 1942 with the rule, allowed in May; the Starter Kit refuses it by its own dates (SK4 6.2)', () => {
    const april = bed(pieces, { date: 'April 1942', month: 4, terrain });
    expect(illegal(april.engine, april.state, heat)).toBe('No HEAT before May 1942 (ASLRB C8.3)');
    // Not offered either: no HEAT shot among the Gun's candidates.
    expect(simpleShots(april.engine.env(april.state), 'ge', ['uN6'], 'prep').some((s) => s.ammo === 'HEAT')).toBe(false);
    const may = bed(pieces, { date: 'May 1942', month: 5, terrain });
    expect(illegal(may.engine, may.state, heat)).toBeNull();
    expect(simpleShots(may.engine.env(may.state), 'ge', ['uN6'], 'prep').some((s) => s.ammo === 'HEAT')).toBe(true);
    const sk = bed(pieces, { asl: false, date: 'April 1942', month: 4, terrain });
    expect(illegal(sk.engine, sk.state, heat)).toBe('No HEAT before 5/42 for this nationality (SK4 6.2)');
  });
  it('Russian (and U.S., British) ordnance HEAT from 1943', () => {
    const ru: PieceSpec[] = [
      { id: 'rc', def: 'ru.447', side: 'ru', hex: 'uN9' },
      { id: 'rg', def: 'ru.INF76s', side: 'ru', heldBy: 'rc', tags: { ca: 0 } },
      { id: 'gt', def: 'ge.467', side: 'ge', hex: 'uN6' },
    ];
    const shot: OrdnanceShot = { weapon: 'rg', target: 'uN6', targetType: 'ITT', ammo: 'HEAT' };
    const y42 = bed(ru, { date: 'December 1942', month: 12, terrain, firstSide: 'ru' });
    expect(illegal(y42.engine, y42.state, shot, 'prep', 'ru')).toBe('No HEAT before 1943 (ASLRB C8.3)');
    const y43 = bed(ru, { date: 'January 1943', month: 1, terrain, firstSide: 'ru' });
    expect(illegal(y43.engine, y43.state, shot, 'prep', 'ru')).toBeNull();
  });
});

describe('C8.31 HEAT targets: Infantry behind a wall or in rubble', () => {
  const pieces = [...geGun('ge.AT37L'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uN6' }];
  const heat: OrdnanceShot = { weapon: 'g', target: 'uN6', targetType: 'ITT', ammo: 'HEAT' };
  it('in the open: refused; behind a known roadblock (a wall for HEAT, B29.3) or in rubble: allowed', () => {
    const open = bed(pieces);
    expect(illegal(open.engine, open.state, heat)).toMatch(/HEAT may only be fired/);
    const { engine, state } = bed(pieces, { terrain: { uN7: { terrain: 'open' }, uN6: { terrain: 'open' } } });
    const map = statics(engine.env(state)).map;
    const s = act(engine, state, { type: 'test.fortPlace', fortSide: 'ru', counters: [{ kind: 'roadblock', hex: 'uN6', hidden: false, hexside: sideToward(map, 'uN6', 'uN7')! }] as FortPlacement[] }).state;
    expect(illegal(engine, s, heat)).toBeNull();
    const rubble = bed(pieces, { terrain: { uN6: { terrain: 'rubble-stone' } } });
    expect(illegal(rubble.engine, rubble.state, heat)).toBeNull();
    // A Panzerfaust's HEAT likewise (C8.31): rubble counts as Infantry cover.
    expect(rubble.engine.env(rubble.state).query('pf.infantryCover', { firer: 'c', target: 'uN6', units: ['r'] }, false)).toBe(true);
    const skRubble = bed(pieces, { asl: false, terrain: { uN6: { terrain: 'rubble-stone' } } });
    expect(illegal(skRubble.engine, skRubble.state, heat)).toMatch(/HEAT may only be fired/);
  });
});

describe('C8.31 H#[9]: the German 37mm AT and AA Guns\' HEAT (German Ordnance Note B)', () => {
  const pieces = [...geGun('ge.AT37L'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uN5' }];
  const terrain = { uN5: { terrain: 'building-stone' }, uN0: { terrain: 'building-stone' } };
  const shot: OrdnanceShot = { weapon: 'g', target: 'uN5', targetType: 'ITT', ammo: 'HEAT' };
  it('Basic TH# 11 less one per hex, ROF one less, 12 FP (24 on a CH), no Residual FP; the Starter Kit reads its chart', () => {
    const { engine, state } = bed(pieces, { terrain });
    const env = engine.env(state);
    const sc = shotContext(env, shot, 'prep', 'ge');
    expect(toHitNumber(env, sc)).toMatchObject({ th: 7, basic: 11 });
    expect(env.query('ordnance.rof', sc, 0)).toBe(2);
    expect(ammoColumn(env, AT37L as GunDef, 'HEAT', 'ITT', false)).toBe(12);
    expect(ammoColumn(env, AT37L as GunDef, 'HEAT', 'ITT', true)).toBe(24);
    expect(env.query('ordnance.leavesResidual', sc, true)).toBe(false);
    const sk = bed(pieces, { asl: false, terrain });
    const skEnv = sk.engine.env(sk.state);
    const skSc = shotContext(skEnv, shot, 'prep', 'ge');
    expect(skEnv.query('ordnance.rof', skSc, 0)).toBe(3);
    expect(ammoColumn(skEnv, AT37L as GunDef, 'HEAT', 'ITT', false)).toBe(1);
    expect(skEnv.query('ordnance.leavesResidual', skSc, true)).toBe(true);
  });
  it('reaches nine hexes at most', () => {
    const at10 = bed([...geGun('ge.AT37L', 'uN10'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uN0' }], { terrain });
    expect(illegal(at10.engine, at10.state, { weapon: 'g', target: 'uN0', targetType: 'ITT', ammo: 'HEAT' })).toBe('The H#[9] HEAT reaches 9 hexes at most (German Ordnance Note B)');
  });
  it('fired in the PFPh: the hit leaves no Residual FP; next Player Turn the Gun fires HE as usual and nothing is left over', () => {
    // TH DR 2+1 (colored 1 kept ROF ≤ 2), Effects 6+6.
    const { engine, state } = bed(pieces, { terrain, dice: [2, 1, 6, 6, 4, 4] });
    const r = act(engine, state, { type: 'fire.ordnance', shot });
    expect(evs(r, 'sk2.ordnance.shot')[0]).toMatchObject({ ammo: 'HEAT', th: 7, outcome: 'hit' });
    expect(evs(r, 'sk1.fire.attack')[0]).toMatchObject({ fp: 12 });
    expect(Object.values(r.state.hexMarkers).flat().some((m) => String((m as { kind?: string }).kind ?? '').startsWith('residual'))).toBe(false);
    const next = advanceTo(engine, r.state, 'PFPh', 'ge');
    expect(next.pieces.g!.tags['fire']).toBeUndefined();
    expect(illegal(engine, next, { weapon: 'g', target: 'uN5', targetType: 'ITT' })).toBeNull();
  });
});

describe('C8.11, C8.91: no APCR past the last year its counter lists', () => {
  it('the PaK 40 has APCR 3 in 1944 and none in 1945; the Starter Kit carries the last number on', () => {
    const y44 = bed(geGun('ge.AT75L'), { date: 'December 1944', month: 12 });
    expect(ammoStatus(y44.engine.env(y44.state), y44.state.pieces.g!, AT75L as GunDef, 'APCR')).toMatchObject({ available: true, depletion: 3 });
    const y45 = bed(geGun('ge.AT75L'), { date: '14 January 1945', month: 1 });
    expect(ammoStatus(y45.engine.env(y45.state), y45.state.pieces.g!, AT75L as GunDef, 'APCR')).toMatchObject({ available: false, why: expect.stringMatching(/No APCR in 1945.*through 1944.*C8\.91/) });
    expect(ammoStatus(y45.engine.env(y45.state), y45.state.pieces.g!, AT75L as GunDef, 'AP')).toMatchObject({ available: true });
    const sk = bed(geGun('ge.AT75L'), { asl: false, date: '14 January 1945', month: 1 });
    expect(ammoStatus(sk.engine.env(sk.state), sk.state.pieces.g!, AT75L as GunDef, 'APCR')).toMatchObject({ available: true, depletion: 3 });
  });

  it('another nationality\'s last number carries on (the Index: a superscript "4" means "starting in 1944")', () => {
    const RU75 = { ...AT75L, id: 'ru.AT75L', nationality: 'ru' } as CounterDef;
    const { engine, state } = makeEngine({ board: 'u', scenario: { firstSide: 'ge', sides: SIDES, forces: [], date: 'March 1945', month: 3 }, modules: ASL, counters: { ...COUNTERS, 'ru.AT75L': RU75 }, pieces: [{ id: 'c', def: 'ge.228c', side: 'ru', hex: 'uN9' }, { id: 'g', def: 'ru.AT75L', side: 'ru', heldBy: 'c', tags: { ca: 0 } }, ...far], startPhase: 'PFPh' });
    expect(ammoStatus(engine.env(state), state.pieces.g!, RU75 as GunDef, 'APCR')).toMatchObject({ available: true, depletion: 3 });
  });

  it('an undated entry is never past its year', () => {
    const { engine, state } = bed(geGun('ge.AT40LL'), { date: 'March 1945', month: 3 });
    expect(ammoStatus(engine.env(state), state.pieces.g!, AT40LL as GunDef, 'APCR')).toMatchObject({ available: true });
  });
});

describe('C4.3, C8.11: the German 28LL and 40LL round', () => {
  it('APCR without a Depletion Number, its AP and APCR on the 1 FP column (Q&A to C8.31 & German Ordnance Note 7)', () => {
    const { engine, state } = bed(geGun('ge.AT40LL'));
    const env = engine.env(state);
    const st = ammoStatus(env, state.pieces.g!, AT40LL as GunDef, 'APCR');
    expect(st).toMatchObject({ available: true });
    expect(st.depletion).toBeUndefined();
    expect(ammoColumn(env, AT40LL as GunDef, 'AP', 'ITT', false)).toBe(1);
    const sk = bed(geGun('ge.AT40LL'), { asl: false });
    expect(ammoStatus(sk.engine.env(sk.state), sk.state.pieces.g!, AT40LL as GunDef, 'APCR').depletion).toBe(4);
    expect(ammoColumn(sk.engine.env(sk.state), AT40LL as GunDef, 'AP', 'ITT', false)).toBe(2);
  });
});

describe('C8.6 WP in any friendly fire phase, before other fire; A7.4 SMOKE at friendly units', () => {
  const AM_SIDES = [
    { side: 'am', name: 'American', nationality: 'am', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ];
  const pieces: PieceSpec[] = [
    { id: 'ac', def: 'am.228c', side: 'am', hex: 'uN9' },
    { id: 'ag', def: 'am.AR75', side: 'am', heldBy: 'ac', tags: { ca: 0 } },
    { id: 'sq', def: 'am.666', side: 'am', hex: 'uN8' },
    { id: 'gt', def: 'ge.467', side: 'ge', hex: 'uN5' },
    { id: 'own', def: 'am.536', side: 'am', hex: 'uN4' },
    { id: 'gf', def: 'ge.467', side: 'ge', hex: 'uA1' },
    { id: 'af', def: 'am.536', side: 'am', hex: 'uY1' },
  ];
  const wp = (target = 'uN5'): OrdnanceShot => ({ weapon: 'ag', target, targetType: 'ATT', ammo: 'WP' });
  it('the AFPh: WP may be fired until a friendly unit fires anything else; the Starter Kit refuses it there', () => {
    const { engine, state } = bed(pieces, { startPhase: 'AFPh', firstSide: 'am', sides: AM_SIDES });
    expect(illegal(engine, state, wp(), 'advancing', 'am')).toBeNull();
    const fired = act(engine, state, { type: 'fire', decl: { units: ['sq'], sw: [], target: 'uN5' } }).state;
    expect(illegal(engine, fired, wp(), 'advancing', 'am')).toBe('WP is fired before any other fire than SMOKE this phase (ASLRB C8.6)');
    const sk = bed(pieces, { asl: false, startPhase: 'AFPh', firstSide: 'am', sides: AM_SIDES });
    expect(illegal(sk.engine, sk.state, wp(), 'advancing', 'am')).toMatch(/WP is fired at the start/);
  });
  it('a hex holding only friendly units: SMOKE yes, WP no (Q&A to A7.4, C3.33, C8.5 & C8.6); the Starter Kit refuses both', () => {
    const { engine, state } = bed(pieces, { firstSide: 'am', sides: AM_SIDES });
    expect(illegal(engine, state, { weapon: 'ag', target: 'uN4', targetType: 'ATT', ammo: 'SMOKE' }, 'prep', 'am')).toBeNull();
    expect(illegal(engine, state, wp('uN4'), 'prep', 'am')).toMatch(/friendly/i);
    const sk = bed(pieces, { asl: false, firstSide: 'am', sides: AM_SIDES });
    expect(illegal(sk.engine, sk.state, { weapon: 'ag', target: 'uN4', targetType: 'ATT', ammo: 'SMOKE' }, 'prep', 'am')).toMatch(/friendly/i);
  });
});

describe('C8.8 AP/HE Limited Stowage: HE# is a Depletion Number on HE', () => {
  const pieces = [...geGun('ge.HE7'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uN6' }] as PieceSpec[];
  const he: OrdnanceShot = { weapon: 'g', target: 'uN6', targetType: 'ITT', ammo: 'HE' };
  it('AP is the round fired unless HE is announced; an Original DR above HE7: no HE, the Gun has not fired (C8.9)', () => {
    const { engine, state } = bed(pieces, { dice: [5, 3] });
    expect(defaultAmmo(engine.env(state), state.pieces.g!, HE7 as GunDef)).toBe('AP');
    const r = act(engine, state, { type: 'fire.ordnance', shot: he });
    expect(evs(r, 'sk2.ordnance.ammo')[0]).toMatchObject({ ammo: 'HE', depletion: 7, dr: 8, result: 'never' });
    expect(r.state.pieces.g!.tags['fire']).toBeUndefined();
    expect(illegal(engine, r.state, he)).toBe('Out of HE');
    // The Gun may still fire, with AP.
    expect(illegal(engine, r.state, { weapon: 'g', target: 'uN6', targetType: 'ITT' })).toBeNull();
  });
  it('an Original DR equal to HE7 fires the last HE (C8.9); the next Player Turn the Gun fires AP and its markers are gone', () => {
    const { engine, state } = bed(pieces, { dice: [4, 3, 6, 6, 6, 6] });
    const r = act(engine, state, { type: 'fire.ordnance', shot: he });
    expect(evs(r, 'sk2.ordnance.ammo')[0]).toMatchObject({ ammo: 'HE', result: 'last' });
    expect(r.state.pieces.g!.tags['fire']).toBe('prep');
    const next = advanceTo(engine, r.state, 'PFPh', 'ge');
    expect(next.pieces.g!.tags['fire']).toBeUndefined();
    expect(illegal(engine, next, he)).toBe('Out of HE');
  });
});

