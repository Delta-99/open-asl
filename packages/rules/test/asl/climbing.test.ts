import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import {
  CLIFF_CROSS,
  CLIMB_DR_EVENT,
  aslCoreModules,
  climbIllegal,
  climbOf,
  climbOptions,
  fallingDrm,
  moveState,
  piecesModule,
  turnModule,
  type ClimbDr,
  type FireAttackCtx,
  type HexTerrainSpec,
} from '../../src';
import { PHASE_DECISION } from '../../src/common/turn';
import { setTags } from '../../src/sk1/status';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { heightOf } from '../../src/sk2/elevation';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Climbing (ASLRB B11.4-B11.434) on a synthetic board u: a level 2 hill uE2-uE4 whose hexside uE4-uE5 is a cliff above
 * uE5 (level 0). A Climb up starts on the Level 0 Climb counter in uE5, reaches Level 1, then Level 2, and the climbers
 * advance off the counter into uE4 in the APh.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const TERRAIN: Record<string, HexTerrainSpec> = {
  uE2: { terrain: 'open', elevation: 2 },
  uE3: { terrain: 'open', elevation: 2 },
  uE4: { terrain: 'open', elevation: 2 },
  uE5: { terrain: 'woods' },
  uE6: { terrain: 'open' },
};
const SIDES = [
  { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
];

/** A test-only act: the unit is broken (as an IFT result would leave it). */
const BREAKER: RuleModule = {
  id: 'test.break',
  install(r) {
    r.action<{ type: 'test.break'; unit: string; side: string; decisionId: string }>({
      type: 'test.break',
      decisionKinds: [PHASE_DECISION],
      legal: () => [],
      validate: () => null,
      resolve: (ctx, a) => setTags(ctx, a.unit, { broken: true }),
    });
  },
};

function bed(pieces: PieceSpec[], opts: { startPhase?: string; weather?: object } = {}) {
  return makeEngine({
    extra: [BREAKER],
    board: 'u',
    terrain: TERRAIN,
    hexsideTerrain: [{ a: 'uE4', b: 'uE5', kind: 'cliff' }],
    scenario: { firstSide: 'ru', sides: SIDES, forces: [], ...(opts.weather ? { weather: opts.weather } : {}) } as never,
    modules: ASL,
    startPhase: opts.startPhase ?? 'MPh',
    pieces: [...pieces, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10' }],
  });
}
const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass', side: engine.currentDecision(s)!.owner }).state;
  return s;
};
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const start = (engine: Engine, s: GameState, units: string[]) => act(engine, s, { type: 'move.start', units }).state;
const UP = { type: 'move.climb', lower: 'uE5', upper: 'uE4', v: 0, dir: 'up' } as const;
const DOWN = { type: 'move.climb', lower: 'uE5', upper: 'uE4', v: 0, dir: 'down' } as const;
const locOf = (s: GameState, id: string) => {
  const l = s.pieces[id]!.loc;
  return l.kind === 'hex' ? (l.sub ? `${l.hex}:${l.sub}` : l.level ? `${l.hex}:${l.level}` : l.hex) : l.kind;
};
/** Climb with the stack in `units` and the Falling DR forced to `dice`; the DEFENDER passes its First Fire. */
function climb(engine: Engine, s: GameState, units: string[], dice: number[], a: object = UP) {
  let x = start(engine, s, units);
  engine.forceDice(...dice);
  const r = act(engine, x, a as never);
  x = pass(engine, r.state);
  return x;
}
const drs = (events: { type: string; payload: unknown }[]) => events.filter((e) => e.type === CLIMB_DR_EVENT).map((e) => e.payload as ClimbDr);

describe('B11.4, B11.41, B11.43: starting a Climb', () => {
  it('a Good Order squad that has spent no MF beside the cliff may Climb up, at either vertex', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5' }]);
    const s = start(engine, state, ['a']);
    const env = engine.env(s);
    const opts = climbOptions(env);
    expect(opts.map((o) => `${o.dir}${o.v}`).sort()).toEqual(['up0', 'up1']);
    expect(climbIllegal(env, UP)).toBeNull();
    expect(engine.legalActions(s, 'ru').filter((a) => a.type === 'move.climb')).toHaveLength(2);
    // The step across is still refused: the crossing is the Climb (B11.4).
    expect(refusal(engine, s, { type: 'move.step', to: 'uE4' })).toBe(CLIFF_CROSS);
  });

  it('climbing requires ALL of a unit\'s MF (B11.43 EX): a stack that has moved may not Climb', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE6' }]);
    let s = start(engine, state, ['a']);
    s = pass(engine, act(engine, s, { type: 'move.step', to: 'uE5' }).state);
    expect(climbIllegal(engine.env(s), UP)).toMatch(/ALL of a unit's MF/);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.climb')).toBe(false);
  });

  it('a wounded leader may not Climb; a stack carrying more than its CX IPC may not (B11.41)', () => {
    const w = bed([{ id: 'l', def: 'ru.L81', side: 'ru', hex: 'uE5', tags: { wounds: 1 } }]);
    expect(refusal(w.engine, start(w.engine, w.state, ['l']), UP)).toMatch(/wounded/);
    const m = bed([
      { id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5' },
      { id: 'mmg', def: 'ru.MMG', side: 'ru', heldBy: 'a' },
    ]);
    expect(refusal(m.engine, start(m.engine, m.state, ['a']), UP)).toMatch(/CX IPC/);
    const l = bed([
      { id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5' },
      { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'a' },
    ]);
    expect(refusal(l.engine, start(l.engine, l.state, ['a']), UP)).toBeNull();
  });

  it('a Climb down starts from the hex above, onto the counter at its height', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE4' }]);
    const s = start(engine, state, ['a']);
    expect(climbOptions(engine.env(s)).map((o) => o.dir)).toEqual(['down', 'down']);
    expect(refusal(engine, s, UP)).toMatch(/starts in the hex below/);
    expect(refusal(engine, s, DOWN)).toBeNull();
  });
});

describe('B11.41: the Falling DR', () => {
  it('<= 9: one level up; the climber is CX and its move is over; First Fire came first (Hazardous Movement)', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uE4' }]);
    let s = start(engine, state, ['a']);
    engine.forceDice(3, 4);
    const r = act(engine, s, UP);
    // The DEFENDER may fire at the climbers on the Level 0 counter before the Falling DR.
    expect(engine.currentDecision(r.state)?.kind).toBe('firstFire');
    expect(locOf(r.state, 'a')).toMatch(/^uE5:climb\d0_0$/);
    const env = engine.env(r.state);
    expect(env.query('fire.unitDrm', { attack: { mode: 'firstFire', side: 'ge', target: locOf(r.state, 'a'), parts: [], targets: ['a'], hindrance: 0 } as unknown as FireAttackCtx, unit: 'a' }, 0)).toBe(-2);
    s = act(engine, r.state, { type: 'defPass', side: 'ge' }).state;
    expect(moveState(engine.env(s))).toBeFalsy();
    const pos = climbOf(engine.env(s), locOf(s, 'a'));
    expect(pos?.level).toBe(1);
    expect(heightOf(engine.env(s), locOf(s, 'a'))).toBe(1);
    expect(s.pieces['a']!.tags['cx']).toBe(true);
    expect(s.pieces['a']!.tags['moved']).toBe(true);
  });

  it('10 or 11: no progress; 12: the unit and its SW are eliminated', () => {
    const a = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5' }]);
    const s1 = climb(a.engine, a.state, ['a'], [5, 5]);
    expect(climbOf(a.engine.env(s1), locOf(s1, 'a'))?.level).toBe(0);
    const b = bed([
      { id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5' },
      { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'a' },
    ]);
    const s2 = climb(b.engine, b.state, ['a'], [6, 6]);
    expect(s2.pieces['a']!.loc.kind).toBe('eliminated');
    expect(s2.pieces['lmg']?.loc.kind ?? 'eliminated').not.toBe('held');
  });

  it('+1 each for rain, snow and heavy winds: a 9 in the rain makes no progress', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5' }], { weather: { sky: 'rain', wind: { force: 'heavy' } } });
    expect(fallingDrm(engine.env(state)).drm).toBe(2);
    let s = start(engine, state, ['a']);
    engine.forceDice(4, 4);
    const r = act(engine, s, UP);
    s = pass(engine, r.state);
    expect(climbOf(engine.env(s), locOf(s, 'a'))?.level).toBe(0);
  });

  it('each unit of a Climbing stack takes its own Falling DR', () => {
    const { engine, state } = bed([
      { id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5' },
      { id: 'b', def: 'ru.458', side: 'ru', hex: 'uE5' },
    ]);
    let s = start(engine, state, ['a', 'b']);
    engine.forceDice(2, 2, 5, 6);
    const r = act(engine, s, UP);
    let events = [...r.events];
    s = r.state;
    while (engine.currentDecision(s)?.kind === 'firstFire') {
      const x = act(engine, s, { type: 'defPass', side: engine.currentDecision(s)!.owner });
      events = [...events, ...x.events];
      s = x.state;
    }
    expect(drs(events as never).map((d) => `${d.unit}:${d.result}`)).toEqual(['a:moved', 'b:stuck']);
  });
});

/** A unit placed on the uE5 Climb counter (the lower hex's hexside 4, toward uE4) at `level`. */
const ON = (level: number) => `climb40_${level}` as never;
const AT = (level: number) => `uE5:climb40_${level}`;
const attackAt = (target: string, extra: object = {}) =>
  ({ mode: 'firstFire', side: 'ge', target, parts: [{ piece: 'g', firer: 'g', kind: 'inherent', hex: 'uE4', range: 6, dist: 1 }], targets: ['a'], hindrance: 0, ...extra }) as unknown as FireAttackCtx;

describe('B11.42: fire at a Climbing unit', () => {
  it('LOS is traced to its vertex: never through the cliff from beyond it unless the firer is in one of its two hexes', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5', sub: ON(1), tags: { cx: true } }]);
    const env = engine.env(state);
    expect(env.query('hex.locations', { hex: 'uE5' }, ['uE5'])).toContain(AT(1));
    const los = (from: string) => env.query('los.trace', { from, to: AT(1) }, { clear: true, hindrance: 0, parts: [] });
    expect(los('uE3').blockedBy).toMatch(/B11.42/);
    expect(los('uE4').clear).toBe(true);
    // The woods of uE5 lie between uE7 and the vertex the counter touches (B11.42: fire is traced to that vertex).
    expect(los('uE7').clear).toBe(false);
    expect(los('uD5').clear).toBe(true);
  });

  it('no favourable TEM and no Height Advantage; -2 Hazardous Movement; no FFMO or FFNAM', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5', sub: ON(1), tags: { cx: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uE4' }]);
    const env = engine.env(state);
    const tr = env.explain('fire.drm', { attack: attackAt(AT(1)) } as never, 0).trace;
    for (const id of ['sk1.drm.tem', 'sk2.drm.height-advantage', 'sk1.drm.ffmo', 'sk1.drm.ffnam']) {
      const x = tr.find((t) => t.id === id);
      if (x) expect(x.suppressedBy, id).toBeTruthy();
    }
    // The same squad in the woods of uE5 keeps its +1.
    const plain = env.explain('fire.drm', { attack: attackAt('uE5') } as never, 0).trace.find((t) => t.id === 'sk1.drm.tem');
    expect(plain && !plain.suppressedBy).toBe(true);
    expect(env.query('fire.unitDrm', { attack: attackAt(AT(1)), unit: 'a' }, 0)).toBe(-2);
  });

  it('immune to Indirect Fire above the base level unless it enters the hex across the hexside opposite the cliff', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5', sub: ON(1), tags: { cx: true } }]);
    const env = engine.env(state);
    const mtr = (hex: string, target = AT(1)) => attackAt(target, { parts: [{ piece: 'm', firer: 'g', kind: 'sw', hex, range: 10, dist: 3 }], ordnance: { indirect: true } });
    expect(env.query('fire.immune', { attack: mtr('uE1'), unit: 'a' }, false)).toBe(true);
    expect(env.query('fire.immune', { attack: mtr('uE8'), unit: 'a' }, false)).toBe(false);
    // Direct fire is never stopped so.
    expect(env.query('fire.immune', { attack: attackAt(AT(1)), unit: 'a' }, false)).toBe(false);
    // On the Level 0 counter (the hex's base level) it is not immune.
    const b = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5', sub: ON(0), tags: { cx: true } }]);
    expect(b.engine.env(b.state).query('fire.immune', { attack: mtr('uE1', AT(0)), unit: 'a' }, false)).toBe(false);
  });

  it('not subject to Pinning, LLMC or LLTC; broken while Climbing it is eliminated with its SW', () => {
    const { engine, state } = bed(
      [
        { id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5', sub: ON(1), tags: { cx: true } },
        { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'a' },
      ],
      { startPhase: 'PFPh' },
    );
    const env = engine.env(state);
    for (const kind of ['pin', 'llmc', 'lltc'] as const) expect(env.query('morale.exempt', { unit: 'a', kind }, false), kind).toBe(true);
    expect(env.query('morale.exempt', { unit: 'a', kind: 'ptc' }, false)).toBe(false);
    const s = act(engine, state, { type: 'test.break', unit: 'a' }).state;
    expect(s.pieces['a']!.loc.kind).toBe('eliminated');
    expect(s.pieces['lmg']!.loc.kind).toBe('eliminated');
  });
});

describe('B11.4, B11.431: what a Climbing unit may do', () => {
  const pieces: PieceSpec[] = [
    { id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5', sub: ON(1), tags: { cx: true } },
    { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'a' },
    { id: 'b', def: 'ru.458', side: 'ru', hex: 'uE6' },
    { id: 'g', def: 'ge.467', side: 'ge', hex: 'uE4' },
    { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uD5' },
    { id: 'g3', def: 'ge.467', side: 'ge', hex: 'uK5' },
  ];
  const fire = (engine: Engine, s: GameState, units: string[], sw: string[], target: string, mode: string) =>
    engine.env(s).query('fire.illegal', { decl: { units, sw, target }, mode, side: 'ru' } as never, null);

  it('no Prep Fire; in its AFPh inherent FP only, never beyond its Normal Range', () => {
    const p = bed(pieces, { startPhase: 'PFPh' });
    expect(fire(p.engine, p.state, ['a'], [], 'uE4', 'prep')).toMatch(/Climbing/);
    const f = bed(pieces, { startPhase: 'AFPh' });
    expect(fire(f.engine, f.state, ['a'], [], 'uE4', 'adv')).toBeNull();
    expect(fire(f.engine, f.state, ['a'], ['lmg'], 'uE4', 'adv')).toMatch(/SW/);
    expect(fire(f.engine, f.state, ['a'], [], 'uK5', 'adv')).toMatch(/Normal Range/);
  });

  it('no SW transfer or recovery; a Climbing stack moves only by Climbing', () => {
    const { engine, state } = bed(pieces);
    const env = engine.env(state);
    expect(env.query('transfer.illegal', { sw: 'lmg', from: 'a', to: 'b' }, null)).toMatch(/B11.4/);
    expect(env.query('recover.illegal', { unit: 'a', sw: 'lmg' }, null)).toMatch(/B11.4/);
    const s = start(engine, state, ['a']);
    expect(refusal(engine, s, { type: 'move.step', to: 'uE5' })).toMatch(/B11.4/);
    expect(climbOptions(engine.env(s)).map((o) => o.dir)).toEqual(['up', 'down']);
  });

  it('the Defensive Fire of a Climbing unit is barred', () => {
    const { engine, state } = bed([
      { id: 'a', def: 'ge.467', side: 'ge', hex: 'uE5', sub: ON(1), tags: { cx: true } },
      { id: 'r', def: 'ru.458', side: 'ru', hex: 'uE6' },
    ], { startPhase: 'DFPh' });
    expect(engine.env(state).query('unit.actionIllegal', { unit: 'a' } as never, null)).toMatch(/Climbing/);
  });
});

describe('B11.432, B11.434: the advance off the Climb counter', () => {
  it('at the top of the cliff it advances into the upper hex (CX); at the foot, off into the lower hex', () => {
    const top = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5', sub: ON(2), tags: { cx: true } }], { startPhase: 'APh' });
    expect(refusal(top.engine, top.state, { type: 'advance', units: ['a'], to: 'uE5' })).toMatch(/B11.432/);
    expect(refusal(top.engine, top.state, { type: 'advance', units: ['a'], to: 'uE4' })).toBeNull();
    const s = act(top.engine, top.state, { type: 'advance', units: ['a'], to: 'uE4' }).state;
    expect(s.pieces['a']!.loc).toEqual({ kind: 'hex', hex: 'uE4' });
    expect(s.pieces['a']!.tags['cx']).toBe(true);
    const foot = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5', sub: ON(0), tags: { cx: true } }], { startPhase: 'APh' });
    expect(refusal(foot.engine, foot.state, { type: 'advance', units: ['a'], to: 'uE4' })).toMatch(/B11.432/);
    expect(refusal(foot.engine, foot.state, { type: 'advance', units: ['a'], to: 'uE5' })).toBeNull();
    const mid = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5', sub: ON(1), tags: { cx: true } }], { startPhase: 'APh' });
    expect(refusal(mid.engine, mid.state, { type: 'advance', units: ['a'], to: 'uE4' })).toMatch(/B11.432/);
  });

  it('across turns: Level 1 → the top in the next MPh → the APh advance onto the cliff; the next turn it moves normally', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.458', side: 'ru', hex: 'uE5', sub: ON(1) }], { startPhase: 'RPh' });
    // B11.434: CX while on the counter, though the MPh begins by taking CX off.
    let s = playTo(engine, state, 'ru', 'MPh');
    expect(s.pieces['a']!.tags['cx']).toBe(true);
    s = climb(engine, s, ['a'], [1, 2]);
    expect(locOf(s, 'a')).toBe(AT(2));
    s = playTo(engine, s, 'ru', 'APh');
    s = act(engine, s, { type: 'advance', units: ['a'], to: 'uE4' }).state;
    expect(s.pieces['a']!.loc).toEqual({ kind: 'hex', hex: 'uE4' });
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.turn).toBe(2);
    expect(s.pieces['a']!.tags['cx'] ?? null).toBeNull();
    expect(engine.env(s).query('hex.locations', { hex: 'uE5' }, ['uE5'])).toEqual(['uE5']);
    s = pass(engine, act(engine, start(engine, s, ['a']), { type: 'move.step', to: 'uE3' }).state);
    expect(s.pieces['a']!.loc).toEqual({ kind: 'hex', hex: 'uE3' });
    expect(moveState(engine.env(s))!.spent['a']).toBe(1);
  });
});
