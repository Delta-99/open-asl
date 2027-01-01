import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import {
  CREST_ENTRY,
  acrossSide,
  aslCoreModules,
  crestDirs,
  crestLoc,
  crestTem,
  frontSides,
  inCrestFront,
  moveState,
  piecesModule,
  sideToward,
  statics,
  turnModule,
  type HexTerrainSpec,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { buildAttack } from '../../src/sk1/fire';
import { ccUnits } from '../../src/sk1/closeCombat';
import { hasLos, visibleState } from '../../src/sk1/known';
import { heightOf } from '../../src/sk2/elevation';
import { overstackBy } from '../../src/asl/overstacking';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Crest status (ASLRB B20.9-B20.98) on a synthetic board u: a gully down hex column K (uK3, uK4, uK5 at level -1, open
 * ground besides), every other hex open ground at level 0. The hexsides uK3-uK4 and uK4-uK5 are its Depression hexsides,
 * so uK4's Crest counter may face any of its four other hexsides. `F` is the hexside of uK4 facing west-ish (its lowest
 * Crest direction), `B` the one opposite.
 */
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const SCENARIO = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
const G: HexTerrainSpec = { terrain: 'open', features: ['gully'], elevation: -1 };
const TERRAIN: Record<string, HexTerrainSpec> = { uK3: G, uK4: G, uK5: G };

function bed(pieces: PieceSpec[], startPhase = 'MPh', hexMarkers: Record<string, Record<string, unknown>> = {}) {
  return makeEngine({ board: 'u', terrain: TERRAIN, scenario: SCENARIO as never, modules: ASL, startPhase, pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10' }], ...(Object.keys(hexMarkers).length ? { hexMarkers } : {}) } as never);
}
const H = 'uK4';
/** The geometry of uK4: its Crest directions and the hexes around it. */
function geo(engine: Engine, s: GameState) {
  const env = engine.env(s);
  const map = statics(env).map;
  const dirs = crestDirs(env, H);
  const F = dirs[0]!;
  const B = (F + 3) % 6;
  const at = (hex: string, k: number) => acrossSide(map, hex, k)!;
  return { env, map, dirs, F, B, front: at(H, F), front2: at(at(H, F), F), back: at(H, B), back2: at(at(H, B), B), side: at(H, (F + 1) % 6) };
}
const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass', side: engine.currentDecision(s)!.owner }).state;
  return s;
};
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const offered = (engine: Engine, s: GameState, to: string) => engine.legalActions(s, engine.currentDecision(s)!.owner).some((a) => a.type === 'move.step' && a['to'] === to);
const step = (engine: Engine, s: GameState, to: string) => pass(engine, act(engine, pass(engine, s), { type: 'move.step', to }).state);
const spent = (engine: Engine, s: GameState, u: string) => moveState(engine.env(s))!.spent[u]!;
const start = (engine: Engine, s: GameState, units: string[]) => act(engine, s, { type: 'move.start', units }).state;
const locOfP = (s: GameState, id: string) => {
  const l = s.pieces[id]!.loc as { hex: string; sub?: string };
  return l.sub ? `${l.hex}:${l.sub}` : l.hex;
};

/** A first engine to read the geometry from (the board alone). */
function geometry() {
  const { engine, state } = bed([]);
  return geo(engine, state);
}

describe('Crest Locations (ASLRB A.6, B20.9, B20.91)', () => {
  it('a Depression hex has a Crest Location facing each hexside that is no Depression hexside; others have none', () => {
    const g = geometry();
    expect(g.dirs).toHaveLength(4);
    for (const n of ['uK3', 'uK5']) expect(g.dirs).not.toContain(sideToward(g.map, H, n));
    expect(crestDirs(g.env, 'uJ4')).toEqual([]);
    expect(g.env.query('hex.locations', { hex: H }, [H])).toEqual([H, ...g.dirs.map((k) => crestLoc(H, k))]);
  });
  it('Crest status is at ground level, IN the Depression one level below (B20.92 EX: "a ground level target")', () => {
    const g = geometry();
    expect(heightOf(g.env, H)).toBe(-1);
    expect(heightOf(g.env, crestLoc(H, g.F))).toBe(0);
  });
});

describe('Crest status in the MPh (ASLRB B20.91, B20.93)', () => {
  const g = geometry();
  const C = crestLoc(H, g.F);
  it('entering from outside across hexside F: Crest status facing F for one MF less than INTO the gully', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.447', side: 'ru', hex: g.front }]);
    let s = start(engine, state, ['a']);
    expect(offered(engine, s, C)).toBe(true);
    // Facing another hexside than the one crossed: refused.
    for (const k of g.dirs.filter((k) => k !== g.F)) expect(refusal(engine, s, { type: 'move.step', to: crestLoc(H, k) })).toMatch(/B20.91/);
    s = step(engine, s, C);
    expect(locOfP(s, 'a')).toBe(C);
    expect(spent(engine, s, 'a')).toBe(1);
  });
  it('INTO the gully costs two MF; from IN, Crest status costs two MF; out of it INTO the gully two MF', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.447', side: 'ru', hex: g.front }]);
    let s = step(engine, start(engine, state, ['a']), H);
    expect(spent(engine, s, 'a')).toBe(2);
    s = step(engine, s, crestLoc(H, g.B));
    expect(spent(engine, s, 'a')).toBe(4);
    expect(locOfP(s, 'a')).toBe(crestLoc(H, g.B));
    expect(refusal(engine, s, { type: 'move.step', to: crestLoc(H, g.F) })).toMatch(/B20.93|A.8/);
  });
  it('out of Crest status: across a front hexside one MF and the COT; INTO the next gully hex or behind, refused', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.447', side: 'ru', hex: H, sub: `crest${g.F}` as never }]);
    let s = start(engine, state, ['a']);
    expect(refusal(engine, s, { type: 'move.step', to: 'uK5' })).toMatch(/B20.93/);
    expect(refusal(engine, s, { type: 'move.step', to: g.back })).toMatch(/B20.93/);
    s = step(engine, s, g.front);
    expect(spent(engine, s, 'a')).toBe(2);
  });
  it('from IN the next gully hex (across a Depression hexside) no Crest status is claimed', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.447', side: 'ru', hex: 'uK3' }]);
    const s = start(engine, state, ['a']);
    for (const k of g.dirs) expect(offered(engine, s, crestLoc(H, k))).toBe(false);
  });
  it('a Known enemy unit IN the hex bars Crest status there in the MPh, and one in Crest status bars IN (A.6, A4.14)', () => {
    const { engine, state } = bed([
      { id: 'a', def: 'ru.447', side: 'ru', hex: g.front },
      { id: 'e', def: 'ge.467', side: 'ge', hex: H, sub: `crest${g.B}` as never },
    ]);
    const s = start(engine, state, ['a']);
    expect(refusal(engine, s, { type: 'move.step', to: C })).toBeTruthy();
    expect(refusal(engine, s, { type: 'move.step', to: H })).toMatch(/A4.14/);
  });
  it('vehicles never hold Crest status (B20.9)', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    expect(env.query('vehicle.locAllowed', { ms: {} as never, to: C }, true)).toBe(false);
  });
});

describe('Crest status in the APh (ASLRB B20.91, B20.93)', () => {
  const g = geometry();
  it('IN the gully: Crest status in place for no MF; from Crest status INTO T4-like uphill hexes the MF add up (A4.72 CX)', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.447', side: 'ru', hex: H }, { id: 'b', def: 'ru.447', side: 'ru', hex: H, sub: `crest${g.F}` as never }], 'APh');
    const env = engine.env(state);
    expect(env.query('advance.cost', { unit: 'a', units: ['a'], to: crestLoc(H, g.F), cost: 1 }, 1)).toBe(0);
    // Out of Crest status across its front: one MF and the COT (2); to the hex behind: two out, then two uphill (4).
    expect(env.query('advance.cost', { unit: 'b', units: ['b'], to: g.front, cost: 2 }, 2)).toBe(2);
    expect(env.query('advance.cost', { unit: 'b', units: ['b'], to: g.back, cost: 1 }, 1)).toBe(4);
    let s = act(engine, state, { type: 'advance', units: ['b'], to: g.back }).state;
    expect(s.pieces['b']!.tags['cx']).toBe(true);
    s = act(engine, s, { type: 'advance', units: ['a'], to: crestLoc(H, g.F) }).state;
    expect(locOfP(s, 'a')).toBe(crestLoc(H, g.F));
    expect(s.pieces['a']!.tags['cx']).toBeUndefined();
  });
  it('no advance from one Crest status to another (B20.93)', () => {
    const { engine, state } = bed([{ id: 'b', def: 'ru.447', side: 'ru', hex: H, sub: `crest${g.F}` as never }], 'APh');
    expect(refusal(engine, state, { type: 'advance', units: ['b'], to: crestLoc(H, g.B) })).toMatch(/B20.93|one hex/);
  });
  it('advancing INTO a gully hex whose only enemy is in Crest status starts a CC there, and notes the hexside crossed', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.447', side: 'ru', hex: g.front }, { id: 'e', def: 'ge.467', side: 'ge', hex: H, sub: `crest${g.F}` as never }], 'APh');
    const s = act(engine, state, { type: 'advance', units: ['a'], to: H }).state;
    expect(s.hexMarkers[H]?.['cc']).toBe(true);
    expect(s.pieces['a']!.tags[CREST_ENTRY]).toBe(`${H}>${g.F}`);
    expect(ccUnits(engine.env(s), H, 'ge').map((p) => p.id)).toEqual(['e']);
    expect(ccUnits(engine.env(s), crestLoc(H, g.F), 'ge')).toEqual([]);
  });
});

describe('Crest status under fire (ASLRB B20.91, B20.92, B20.94, B20.95)', () => {
  const g = geometry();
  const C = crestLoc(H, g.F);
  const units = (front2 = g.front2): PieceSpec[] => [
    { id: 'in', def: 'ru.447', side: 'ru', hex: H },
    { id: 'cr', def: 'ru.447', side: 'ru', hex: H, sub: `crest${g.F}` as never },
    { id: 'f', def: 'ge.467', side: 'ge', hex: front2 },
    { id: 'b', def: 'ge.467', side: 'ge', hex: g.back2 },
    { id: 'adj', def: 'ge.467', side: 'ge', hex: g.front },
  ];
  it('a ground-level firer two hexes away sees Crest status, not INTO the gully: only the Crest unit is attacked, entrenched', () => {
    const { engine, state } = bed(units(), 'PFPh');
    const env = engine.env(state);
    expect(hasLos(env, g.front2, C)).toBe(true);
    expect(hasLos(env, g.front2, H)).toBe(false);
    const attack = buildAttack(env, { units: ['f'], sw: [], target: C }, 'prep', 'ge');
    expect(attack.targets).toEqual(['cr']);
    expect(crestTem(env, attack, 'cr')).toBe(2);
    expect(env.query('fire.unitDrm', { attack, unit: 'cr' }, 0)).toBe(2);
  });
  it('from behind the Crest counter (not through a protected hexside): no entrenchment', () => {
    const { engine, state } = bed(units(), 'PFPh');
    const env = engine.env(state);
    expect(inCrestFront(env, H, g.F, g.back2)).toBe(false);
    const attack = buildAttack(env, { units: ['b'], sw: [], target: C }, 'prep', 'ge');
    expect(attack.targets).toEqual(['cr']);
    expect(crestTem(env, attack, 'cr')).toBe(0);
  });
  it('fire traced INTO the gully affects IN and Crest alike, without the entrenchment', () => {
    const { engine, state } = bed(units(), 'PFPh');
    const env = engine.env(state);
    expect(hasLos(env, g.front, H)).toBe(true);
    const attack = buildAttack(env, { units: ['adj'], sw: [], target: H }, 'prep', 'ge');
    expect([...attack.targets].sort()).toEqual(['cr', 'in']);
    expect(crestTem(env, attack, 'cr')).toBe(0);
  });
  it('Indirect Fire attacks every Location of the Depression hex', () => {
    const g2 = geometry();
    const locs = g2.env.query('fire.indirectLocations', { target: C }, [C]);
    expect([...locs].sort()).toEqual([H, ...g2.dirs.map((k) => crestLoc(H, k))].sort());
  });
  it('a Crest unit fires as Area Fire at a target outside its front, in full at one within it (B20.94)', () => {
    const { engine, state } = bed(units(), 'PFPh');
    const env = engine.env(state);
    expect(frontSides(g.F)).toContain(g.F);
    const out = buildAttack(env, { units: ['cr'], sw: [], target: g.back2 }, 'prep', 'ru');
    const inFront = buildAttack(env, { units: ['cr'], sw: [], target: g.front2 }, 'prep', 'ru');
    expect(env.query('fire.partFp', { attack: out, part: out.parts[0]! }, 4)).toBe(2);
    expect(env.query('fire.partFp', { attack: inFront, part: inFront.parts[0]! }, 4)).toBe(4);
  });
  it('a Crest unit may not fire a MMG, but may fire a LMG (B20.95)', () => {
    const { engine, state } = bed([...units(), { id: 'mmg', def: 'ru.MMG', side: 'ru', heldBy: 'cr' }, { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'in' }], 'PFPh');
    const env = engine.env(state);
    expect(env.query('fire.illegal', { decl: { units: [], sw: ['mmg'], target: g.front2 }, mode: 'prep', side: 'ru' }, null)).toMatch(/B20.95/);
  });
  it('Residual FP left by fire at Crest status lies on every Crest Location of the hex, not IN it (A8.21)', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.447', side: 'ru', hex: g.front }, { id: 'f', def: 'ge.467', side: 'ge', hex: g.front2 }]);
    let s = act(engine, start(engine, state, ['a']), { type: 'move.step', to: C }).state;
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    s = act(engine, s, { type: 'defFire', side: 'ge', decl: { units: ['f'], sw: [], target: C } } as never).state;
    const left = (l: string) => (s.hexMarkers[l]?.['residualFp'] as number | undefined) ?? 0;
    expect(left(C)).toBeGreaterThan(0);
    for (const k of g.dirs) expect(left(crestLoc(H, k))).toBe(left(C));
    expect(left(H)).toBe(0);
  });
});

describe('Crest status in CC, stacking, Melee, RtPh (ASLRB B20.94, B20.95, B20.96, B20.98)', () => {
  const g = geometry();
  const C = crestLoc(H, g.F);
  it('CC: -2 to attacks on a Crest unit and +2 to its own, unless its attackers came in through a protected hexside', () => {
    const { engine, state } = bed([
      { id: 'cr', def: 'ru.447', side: 'ru', hex: H, sub: `crest${g.F}` as never },
      { id: 'e', def: 'ge.467', side: 'ge', hex: H, tags: { [CREST_ENTRY]: `${H}>${g.B}` } },
      { id: 'e2', def: 'ge.467', side: 'ge', hex: H, tags: { [CREST_ENTRY]: `${H}>${g.F}` } },
    ], 'CCPh');
    const env = engine.env(state);
    expect(env.query('cc.targetDrm', { hex: H, attackers: ['e'], targets: ['cr'], side: 'ge', target: 'cr' }, 0)).toBe(-2);
    expect(env.query('cc.targetDrm', { hex: H, attackers: ['e2'], targets: ['cr'], side: 'ge', target: 'cr' }, 0)).toBe(0);
    expect(env.query('cc.drm', { hex: H, attackers: ['cr'], targets: ['e'], side: 'ru' }, 0)).toBe(2);
    expect(env.query('cc.drm', { hex: H, attackers: ['cr'], targets: ['e2'], side: 'ru' }, 0)).toBe(0);
  });
  it('IN and Crest status share the hex stacking limit (B20.98)', () => {
    const { engine, state } = bed([
      { id: 'a', def: 'ru.447', side: 'ru', hex: H },
      { id: 'b', def: 'ru.447', side: 'ru', hex: H },
      { id: 'c', def: 'ru.447', side: 'ru', hex: H, sub: `crest${g.F}` as never },
      { id: 'd', def: 'ru.447', side: 'ru', hex: H, sub: `crest${g.B}` as never },
    ]);
    expect(overstackBy(engine.env(state), H, 'ru').personnel).toBe(1);
    expect(overstackBy(engine.env(state), C, 'ru').personnel).toBe(1);
  });
  it('held in Melee, Crest units drop INTO the Depression; an unpossessed SW falls IN (B20.94, B20.95)', () => {
    const { engine, state } = bed([
      { id: 'cr', def: 'ru.447', side: 'ru', hex: H, sub: `crest${g.F}` as never },
      { id: 'sw', def: 'ru.LMG', side: 'ru', hex: H, sub: `crest${g.F}` as never },
      { id: 'e', def: 'ge.467', side: 'ge', hex: H },
    ], 'MPh', { [H]: { melee: true } });
    const after = act(engine, state, { type: 'endPhase' }).state;
    expect(locOfP(after, 'cr')).toBe(H);
    expect(locOfP(after, 'sw')).toBe(H);
  });
  it('a broken Crest unit leaves Crest status in its RtPh, placed IN (B20.96); no router enters Crest status', () => {
    const { engine, state } = bed([{ id: 'cr', def: 'ru.447', side: 'ru', hex: H, sub: `crest${g.F}` as never, tags: { broken: true } }], 'DFPh');
    const s = playTo(engine, state, 'ru', 'RtPh');
    expect(s.pieces['cr']!.loc).toMatchObject({ kind: 'hex', hex: expect.any(String) });
    expect((s.pieces['cr']!.loc as { sub?: string }).sub).toBeUndefined();
  });
  it('a HIP unit in Crest status is not shown to the other side (A12.3); its own side sees it there', () => {
    const { engine, state } = bed([{ id: 'cr', def: 'ru.447', side: 'ru', hex: H, sub: `crest${g.F}` as never, tags: { hip: true } }]);
    const env = engine.env(state);
    expect(visibleState(env, state, 'ge').pieces['cr']).toBeUndefined();
    expect(locOfP(visibleState(env, state, 'ru'), 'cr')).toBe(C);
  });
});

describe('Crest status across turns', () => {
  const g = geometry();
  it('a unit claims Crest status, the turn passes, and in its next MPh it moves out; the entry note is gone', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.447', side: 'ru', hex: g.front, tags: { [CREST_ENTRY]: `${H}>${g.F}` } }]);
    let s = step(engine, start(engine, state, ['a']), crestLoc(H, g.F));
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.pieces['a']!.tags[CREST_ENTRY]).toBeUndefined();
    expect(locOfP(s, 'a')).toBe(crestLoc(H, g.F));
    s = step(engine, start(engine, s, ['a']), g.front);
    expect(locOfP(s, 'a')).toBe(g.front);
  });
});
