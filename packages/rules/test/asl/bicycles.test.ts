import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, czHoldsBig, czRow, isBicyclist, moveState, piecesModule, turnModule, type CounterDef, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Bicycles (ASLRB D15.8-D15.85): mounting, the road-only half MF, no Assault Movement, no portage, the -1 to be hit, and
 * the APh. Board u row 5 is a road from C5 to N5.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const sides = (first = 'ge'): Partial<ScenarioDef> => ({ date: 'June 1941', firstSide: first, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] });
const bike = (size: 1 | 2 | 3): CounterDef => ({ id: `x.bicycle${size}`, nationality: 'x', kind: 'sw', type: 'Bicycle', fp: 0, range: 0, pp: 1, bicycle: { size } }) as unknown as CounterDef;
const COUNTERS: Record<string, CounterDef> = { 'x.bicycle1': bike(1), 'x.bicycle2': bike(2), 'x.bicycle3': bike(3) };
const ROW = ['uC5', 'uD5', 'uE5', 'uF5', 'uG5', 'uH5', 'uI5', 'uJ5', 'uK5', 'uL5', 'uM5', 'uN5'];
const ROADS: [string, string][] = ROW.slice(0, -1).map((h, i) => [h, ROW[i + 1]!]);

type A = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: A[]) => {
  let s = state;
  for (const a of actions) s = act(engine, s, a).state;
  return s;
};
const why = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const pass = (engine: Engine, s: GameState, other = 'ru') => {
  let t = s;
  for (let i = 0; i < 8 && engine.currentDecision(t)?.owner === other; i++) t = play(engine, t, { type: 'defPass' });
  return t;
};
const step = (engine: Engine, s: GameState, a: A) => pass(engine, play(engine, s, a));

const setup = (pieces: PieceSpec[], opts: { phase?: string; first?: string; terrain?: Record<string, HexTerrainSpec>; hexMarkers?: Record<string, Record<string, unknown>>; dice?: number[] } = {}) =>
  makeEngine({
    board: 'u',
    scenario: sides(opts.first),
    modules: ASL,
    counters: COUNTERS,
    startPhase: opts.phase ?? 'MPh',
    seed: 'bicycles',
    terrain: { ...Object.fromEntries(ROW.map((h) => [h, { terrain: 'open', features: ['road'] }])), uD4: { terrain: 'open' }, ...opts.terrain },
    roadHexsides: ROADS,
    ...(opts.hexMarkers ? { hexMarkers: opts.hexMarkers as never } : {}),
    ...(opts.dice ? { dice: opts.dice } : {}),
    pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uY10' }],
  });
const SQUAD: PieceSpec[] = [
  { id: 'sq', def: 'ge.467', side: 'ge', hex: 'uC5' },
  { id: 'b3', def: 'x.bicycle3', side: 'ge', hex: 'uC5' },
];

describe('D15.8-D15.82: mounting a bicycle', () => {
  it('a squad mounts its squad bicycle for no MF; a leader may not (smaller), nor a squad holding a LMG (no portage)', () => {
    const { engine, state } = setup([...SQUAD, { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uC5' }, { id: 'sq2', def: 'ge.467', side: 'ge', hex: 'uC5' }, { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'sq2' }]);
    expect(why(engine, state, { type: 'move.mountBicycle', unit: 'l', bicycle: 'b3' })).toMatch(/smaller/);
    expect(why(engine, state, { type: 'move.mountBicycle', unit: 'sq2', bicycle: 'b3' })).toMatch(/no portage capacity/);
    const s = play(engine, state, { type: 'move.mountBicycle', unit: 'sq', bicycle: 'b3' });
    expect(isBicyclist(engine.env(s), 'sq')).toBe(true);
    expect(s.pieces['b3']!.loc).toEqual({ kind: 'held', by: 'sq' });
  });

  it('a mounted squad rides eight road hexes on its four MF, never off the road, and may not Assault Move (D15.81)', () => {
    const { engine, state } = setup(SQUAD);
    let s = play(engine, state, { type: 'move.mountBicycle', unit: 'sq', bicycle: 'b3' });
    expect(why(engine, s, { type: 'move.start', units: ['sq'], assault: true })).toMatch(/Assault Movement/);
    s = play(engine, s, { type: 'move.start', units: ['sq'] });
    expect(why(engine, s, { type: 'move.step', to: 'uD4' })).toMatch(/only across road hexsides/);
    for (const h of ROW.slice(1, 9)) s = step(engine, s, { type: 'move.step', to: h });
    const ms = moveState(engine.env(s))!;
    expect(ms.spent['sq']).toBe(4);
    expect(s.pieces['sq']!.loc).toMatchObject({ hex: 'uK5' });
  });

  it('dismounted, the squad keeps the bicycle as one PP and walks at the Infantry rate; it takes up no SW while mounted', () => {
    const { engine, state } = setup([...SQUAD, { id: 'lmg', def: 'ge.LMG', side: 'ge', hex: 'uC5' }]);
    let s = play(engine, state, { type: 'move.mountBicycle', unit: 'sq', bicycle: 'b3' });
    s = play(engine, s, { type: 'move.start', units: ['sq'] });
    expect(why(engine, s, { type: 'move.recover', unit: 'sq', sw: 'lmg' })).toMatch(/no portage capacity/);
    s = step(engine, s, { type: 'move.step', to: 'uD5' });
    s = play(engine, s, { type: 'move.dismountBicycle', unit: 'sq' });
    expect(isBicyclist(engine.env(s), 'sq')).toBe(false);
    expect(s.pieces['b3']!.loc).toEqual({ kind: 'held', by: 'sq' });
    s = step(engine, s, { type: 'move.step', to: 'uD4' });
    expect(moveState(engine.env(s))!.spent['sq']).toBe(1.5);
  });
});

describe('D15.81: the road and descent bonuses', () => {
  it('on the road all MPh the bicyclists earn the B3.4 bonus MF: two more road hexes after the eighth', () => {
    const { engine, state } = setup(SQUAD);
    let s = play(engine, state, { type: 'move.mountBicycle', unit: 'sq', bicycle: 'b3' }, { type: 'move.start', units: ['sq'] });
    for (const h of ROW.slice(1, 11)) s = step(engine, s, { type: 'move.step', to: h });
    expect(s.pieces['sq']!.loc).toMatchObject({ hex: 'uM5' });
    expect(why(engine, s, { type: 'move.step', to: 'uN5' })).toMatch(/lacks the MF/);
  });

  it('one MF more per level descended on the road: from level 2 down to 0, six MF in all; the next MPh is back to four', () => {
    const { engine, state } = setup(SQUAD, { terrain: { uC5: { terrain: 'open', features: ['road'], elevation: 2 }, uD5: { terrain: 'open', features: ['road'], elevation: 1 } } });
    let s = play(engine, state, { type: 'move.mountBicycle', unit: 'sq', bicycle: 'b3' }, { type: 'move.start', units: ['sq'] });
    s = step(engine, s, { type: 'move.step', to: 'uD5' });
    expect(moveState(engine.env(s))!.allowance['sq']).toBe(5);
    s = step(engine, s, { type: 'move.step', to: 'uE5' });
    expect(moveState(engine.env(s))!.allowance['sq']).toBe(6);
    s = step(engine, s, { type: 'move.end' });
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    s = play(engine, s, { type: 'move.start', units: ['sq'] });
    expect(moveState(engine.env(s))!.allowance['sq']).toBe(4);
    // Back uphill: no bonus, and no halving while gaining elevation.
    s = step(engine, s, { type: 'move.step', to: 'uD5' });
    expect(moveState(engine.env(s))!.allowance['sq']).toBe(4);
  });
});

describe('A12.2: a mounted bicyclist\'s concealment', () => {
  it('is judged on the vehicle row and its "?" is 5/8"; dismounted, the Infantry row again', () => {
    const { engine, state } = setup([{ ...SQUAD[0]!, tags: { concealed: true } }, SQUAD[1]!]);
    const s = play(engine, state, { type: 'move.mountBicycle', unit: 'sq', bicycle: 'b3' });
    const env = engine.env(s);
    expect(czRow(env, s.pieces['sq']!)).toBe('vehicle');
    expect(czHoldsBig(env, 'uC5', 'ge')).toBe(true);
    expect(czRow(env, state.pieces['sq']!)).toBe('infantry');
    expect(czHoldsBig(engine.env(state), 'uC5', 'ge')).toBe(false);
  });

  it('mounting in Open Ground in a Good Order enemy LOS loses the "?" at once (Case H, 22 hexes), which the concealed squad kept while dismounted', () => {
    const pieces: PieceSpec[] = [{ ...SQUAD[0]!, tags: { concealed: true } }, SQUAD[1]!, { id: 'q', def: CZ_DEF_ID, side: 'ge', hex: 'uC5' }, { id: 'w', def: 'ru.447', side: 'ru', hex: 'uY5' }];
    const { engine, state } = makeEngine({ board: 'u', scenario: sides(), modules: [...ASL, ...aslConcealmentModules], counters: { ...COUNTERS, [CZ_DEF_ID]: CZ_DEF }, startPhase: 'MPh', seed: 'bicycles', terrain: Object.fromEntries(ROW.map((h) => [h, { terrain: 'open', features: ['road'] }])), roadHexsides: ROADS, pieces });
    expect(state.pieces['sq']!.tags['concealed']).toBe(true);
    const s = play(engine, state, { type: 'move.mountBicycle', unit: 'sq', bicycle: 'b3' });
    expect(s.pieces['sq']!.tags['concealed']).toBeUndefined();
  });
});

describe('D15.85: fire at a bicyclist', () => {
  it('-1 vs a mounted bicyclist, with FFNAM/FFMO as any Infantry target', () => {
    const { engine, state } = setup([...SQUAD, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uC7' }]);
    const s = play(engine, state, { type: 'move.mountBicycle', unit: 'sq', bicycle: 'b3' });
    const env = engine.env(s);
    const drm = env.explain('fire.unitDrm', { attack: { mode: 'prep', side: 'ru', target: 'uC5', parts: [], targets: ['sq'], hindrance: 0 }, unit: 'sq' } as never, 0);
    expect(drm.value).toBe(-1);
  });
});

describe('across Player Turns', () => {
  it('the squad is still mounted next Player Turn and rides on; in the APh it may not advance with the bicycle', () => {
    const { engine, state } = setup(SQUAD);
    let s = play(engine, state, { type: 'move.mountBicycle', unit: 'sq', bicycle: 'b3' });
    s = play(engine, s, { type: 'move.start', units: ['sq'] });
    s = step(engine, s, { type: 'move.step', to: 'uD5' });
    s = play(engine, s, { type: 'move.end' });
    s = playTo(engine, s, 'ge', 'APh');
    const d = engine.currentDecision(s)!;
    const adv = engine.legalActions(s, d.owner).filter((a) => a.type === 'advance' && (a['units'] as string[]).includes('sq'));
    expect(adv).toEqual([]);
    expect(why(engine, s, { type: 'advance', units: ['sq'], to: 'uE5' })).toMatch(/APh/);
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.turn).toBe(2);
    expect(isBicyclist(engine.env(s), 'sq')).toBe(true);
    s = play(engine, s, { type: 'move.start', units: ['sq'] });
    s = step(engine, s, { type: 'move.step', to: 'uE5' });
    expect(moveState(engine.env(s))!.spent['sq']).toBe(0.5);
  });
});

/** The German squad already mounted on its squad bicycle in uC5. */
const MOUNTED: PieceSpec[] = [
  { id: 'sq', def: 'ge.467', side: 'ge', hex: 'uC5', tags: { bicycle: 'b3' } },
  { id: 'b3', def: 'x.bicycle3', side: 'ge', heldBy: 'sq' },
];

describe('D15.6, D15.8: a mounted bicyclist attacks neither on the IFT nor the CCT', () => {
  it('its Prep Fire is refused until it dismounts; it may not attack in CC', () => {
    const { engine, state } = setup([...MOUNTED, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uC7' }], { phase: 'PFPh' });
    expect(why(engine, state, { type: 'fire', decl: { units: ['sq'], sw: [], target: 'uC7' } })).toMatch(/may not attack.*D15\.6/);
    expect(engine.env(state).query('cc.mayAttack', { unit: 'sq' }, true)).toBe(false);
    const foot = setup([...SQUAD, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uC7' }], { phase: 'PFPh' });
    expect(why(foot.engine, foot.state, { type: 'fire', decl: { units: ['sq'], sw: [], target: 'uC7' } })).toBeNull();
  });
});

describe('A11.15, A11.71: a bicyclist is not locked in Melee', () => {
  it('in its next MPh it rides out of the Melee Location; a squad on foot there may not move; next Player Turn the Melee is over and it rides on', () => {
    const foot = setup([...MOUNTED, { id: 'sq2', def: 'ge.467', side: 'ge', hex: 'uC5' }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uC5' }], { hexMarkers: { uC5: { melee: true } } });
    expect(why(foot.engine, foot.state, { type: 'move.start', units: ['sq2'] })).toMatch(/in Melee/);
    expect(why(foot.engine, foot.state, { type: 'move.start', units: ['sq'] })).toBeNull();
    const { engine, state } = setup([...MOUNTED, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uC5' }], { hexMarkers: { uC5: { melee: true } } });
    let s = play(engine, state, { type: 'move.start', units: ['sq'] });
    s = step(engine, s, { type: 'move.step', to: 'uD5' });
    expect(s.pieces['sq']!.loc).toMatchObject({ hex: 'uD5' });
    // No German unit stays behind to hold the Russians: the Melee is over (A11.71).
    expect(s.hexMarkers['uC5']?.['melee']).toBeUndefined();
    if (moveState(engine.env(s))) s = play(engine, s, { type: 'move.end' });
    s = playTo(engine, s, 'ge', 'MPh');
    expect(isBicyclist(engine.env(s), 'sq')).toBe(true);
    s = play(engine, s, { type: 'move.start', units: ['sq'] });
    s = step(engine, s, { type: 'move.step', to: 'uE5' });
    expect(moveState(engine.env(s))!.spent['sq']).toBe(0.5);
  });
});

describe('A11.15, D15.1, D15.8: a squad and its leader on one bicycle, in Melee, are offered their start together', () => {
  const melee = () => setup([...MOUNTED, { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uC5', tags: { bicycle: 'b3' } }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uC5' }], { hexMarkers: { uC5: { melee: true } } });
  const starts = (engine: Engine, s: GameState) => engine.legalActions(s, 'ge').filter((a) => a.type === 'move.start').map((a) => (a['units'] as string[]).join('+'));
  it('neither starts alone; the pair is listed, rides out of the Melee, and each may dismount in place instead', () => {
    const { engine, state } = melee();
    expect(starts(engine, state)).toContain('l+sq');
    expect(starts(engine, state)).not.toContain('sq');
    expect(starts(engine, state)).not.toContain('l');
    const dismount = engine.legalActions(state, 'ge').filter((a) => a.type === 'move.dismountBicycle').map((a) => a['unit']);
    expect(dismount).toEqual(['l', 'sq']);
    let s = play(engine, state, { type: 'move.start', units: ['l', 'sq'] });
    s = step(engine, s, { type: 'move.step', to: 'uD5' });
    expect(s.pieces['sq']!.loc).toMatchObject({ hex: 'uD5' });
    expect(s.pieces['l']!.loc).toMatchObject({ hex: 'uD5' });
    if (moveState(engine.env(s))) s = play(engine, s, { type: 'move.end' });
    s = playTo(engine, s, 'ge', 'MPh');
    expect(starts(engine, s)).toContain('l+sq');
  });
});

describe('D15.1, D15.8: extra SMC Riders on another unit\'s bicycle', () => {
  it('a leader rides the squad\'s bicycle; they ride together at half MF; neither leaves the other; dismounted, he walks', () => {
    const { engine, state } = setup([...MOUNTED, { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uC5' }]);
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'move.mountBicycle' && a['unit'] === 'l' && a['bicycle'] === 'b3')).toBe(true);
    let s = play(engine, state, { type: 'move.mountBicycle', unit: 'l', bicycle: 'b3' });
    expect(isBicyclist(engine.env(s), 'l')).toBe(true);
    expect(s.pieces['b3']!.loc).toEqual({ kind: 'held', by: 'sq' });
    expect(why(engine, s, { type: 'move.start', units: ['l'] })).toMatch(/move together/);
    expect(why(engine, s, { type: 'move.start', units: ['sq'] })).toMatch(/move together/);
    s = play(engine, s, { type: 'move.start', units: ['sq', 'l'] });
    s = step(engine, s, { type: 'move.step', to: 'uD5' });
    expect(moveState(engine.env(s))!.spent).toMatchObject({ sq: 0.5, l: 0.5 });
    s = play(engine, s, { type: 'move.end' });
    s = playTo(engine, s, 'ge', 'MPh');
    expect(isBicyclist(engine.env(s), 'l')).toBe(true);
    // The squad dismounts: the leader is no longer carried, and walks at the Infantry rate.
    s = play(engine, s, { type: 'move.dismountBicycle', unit: 'sq' });
    expect(isBicyclist(engine.env(s), 'l')).toBe(false);
    expect(s.pieces['l']!.tags['bicycle']).toBeUndefined();
    s = play(engine, s, { type: 'move.start', units: ['l'] });
    s = step(engine, s, { type: 'move.step', to: 'uE5' });
    expect(moveState(engine.env(s))!.spent['l']).toBe(1);
  });

  it('a single bicycle carries two SMC; a squad bicycle up to four extra; a MMC never rides another\'s', () => {
    const { engine, state } = setup([
      { id: 'a', def: 'ge.L91', side: 'ge', hex: 'uC5', tags: { bicycle: 'b1' } },
      { id: 'b1', def: 'x.bicycle1', side: 'ge', heldBy: 'a' },
      { id: 'b', def: 'ge.L80', side: 'ge', hex: 'uC5' },
      { id: 'c', def: 'ge.L81', side: 'ge', hex: 'uC5' },
      { id: 'h', def: 'ge.247', side: 'ge', hex: 'uC5' },
    ]);
    expect(why(engine, state, { type: 'move.mountBicycle', unit: 'h', bicycle: 'b1' })).toMatch(/Only a SMC/);
    const s = play(engine, state, { type: 'move.mountBicycle', unit: 'b', bicycle: 'b1' });
    expect(why(engine, s, { type: 'move.mountBicycle', unit: 'c', bicycle: 'b1' })).toMatch(/no more SMC/);
  });
});

describe('D15.44, D15.8: a mounted squad Deploys', () => {
  it('its squad bicycle becomes a HS bicycle and the other HS gets one of its own, both mounted; next MPh both ride the road', () => {
    const { engine, state } = setup([...MOUNTED, { id: 'l', def: 'ge.L91', side: 'ge', hex: 'uC5' }], { phase: 'RPh', dice: [1, 1] });
    let s = play(engine, state, { type: 'rally.deploy', unit: 'sq', leader: 'l', second: [] });
    const other = Object.values(s.pieces).find((p) => p.id !== 'sq' && p.defId === 'ge.247')!;
    expect(s.pieces['b3']!.defId).toBe('x.bicycle2');
    const nb = other.tags['bicycle'] as string;
    expect(s.pieces[nb]).toMatchObject({ defId: 'x.bicycle2', loc: { kind: 'held', by: other.id } });
    expect(isBicyclist(engine.env(s), 'sq')).toBe(true);
    expect(isBicyclist(engine.env(s), other.id)).toBe(true);
    s = playTo(engine, s, 'ge', 'MPh');
    s = play(engine, s, { type: 'move.start', units: [other.id] });
    s = step(engine, s, { type: 'move.step', to: 'uD5' });
    expect(moveState(engine.env(s))!.spent[other.id]).toBe(0.5);
  });
});
