import { describe, expect, it } from 'vitest';
import type { Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aerialAfOf, aslConcealmentModules, aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The full ASL DC Position DR (ASLRB A23.5, C7.346, C7.12, C7.22) for a Placed DC, against the Starter Kit's chart (ASLSK
 * Combat Charts p.3), and the DC X# of a SMC (A23.2; SW Chart note E).
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules, ...aslConcealmentModules];
type Rules = 'sk' | 'asl';
const RU_DC = { 'ru.DC': { id: 'ru.DC', nationality: 'ru', kind: 'sw', type: 'DC', fp: 30, range: 1, pp: 1, x: 12 } } as never;
const ev = (events: LoggedEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const labels = (p: Record<string, unknown>) => (p['explain'] as { label?: string }[]).map((n) => n.label);

function playUntil(engine: Engine, state: GameState, until: (s: GameState) => boolean, steps = 300): GameState {
  let s = state;
  for (let i = 0; i < steps && !until(s); i++) {
    const d = engine.currentDecision(s)!;
    const options = engine.legalActions(s, d.owner);
    s = engine.submit(s, options.find((x) => x.type === 'endPhase') ?? options.find((x) => x.type === 'defPass') ?? options.find((x) => x.type === 'move.end') ?? options[0]!).state;
  }
  return s;
}

/** Russians move first; a German AFV (`def`) in yM5 faces hexspine 0 (north, toward yM4); `more` beside it. */
function bed(rules: Rules, o: { pieces: PieceSpec[]; vehicle?: { def?: string; tags?: PieceSpec['tags'] }; terrain?: Record<string, Record<string, unknown>>; dice?: number[] }) {
  return makeEngine({
    scenario: { ...RU_VS_GE, firstSide: 'ru' },
    modules: rules === 'sk' ? SK : ASL,
    counters: { [CZ_DEF_ID]: CZ_DEF, ...(RU_DC as object) } as never,
    terrain: (o.terrain ?? {}) as never,
    startPhase: 'MPh',
    pieces: [
      { id: 'pz', def: o.vehicle?.def ?? 'ge.pzivf2', side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0, ...(o.vehicle?.tags ?? {}) } },
      // Full ASL: a concealed AFV is beneath its 5/8" "?" (A12.2).
      ...(rules === 'asl' && o.vehicle?.tags?.['concealed'] ? [{ id: 'q', def: CZ_DEF_ID, side: 'ge', hex: 'yM5' }] : []),
      ...o.pieces,
    ],
    dice: [...(o.dice ?? []), ...Array(60).fill(6)],
  });
}
const placer = (hex = 'yM4'): PieceSpec[] => [
  { id: 'r', def: 'ru.447', side: 'ru', hex },
  { id: 'dc', def: 'ru.DC', side: 'ru', heldBy: 'r' },
];
/** A placer out of the AFV's sight, and woods round the AFV, so that a "?" on it stays (A12.12). */
const FAR = 'yA1';
const WOODS = { yM5: { terrain: 'woods' } };
/** The Position DRM `dc.position.drm` adds to the Starter Kit chart's, with its labels. */
const positionDrm = (engine: Engine, s: GameState, o: { from?: string; facing?: 'front' | 'side' | 'rear'; moving?: boolean; sameHexBypass?: boolean } = {}) => {
  const res = engine.env(s).explain('dc.position.drm', { dc: 'dc', vehicle: 'pz', from: o.from ?? 'yM4', facing: o.facing ?? 'front', moving: o.moving ?? false, sameHexBypass: o.sameHexBypass ?? false }, 0);
  return { value: res.value, labels: res.trace.filter((t) => !t.suppressedBy && t.label).map((t) => t.label) };
};

/** r places its DC on the AFV in yM5 (PAATC first), the move ends and the game goes on to the AFPh; that transition. */
function placeAndDetonate(engine: Engine, state: GameState) {
  let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
  s = playUntil(engine, act(engine, s, { type: 'move.placeDc', dc: 'dc', target: 'yM5', vehicle: 'pz' }).state, (x) => engine.currentDecision(x)?.kind !== 'firstFire');
  expect(s.pieces['dc']!.tags).toMatchObject({ dcPlaced: true, dcVehicle: 'pz' });
  s = playUntil(engine, s, (x) => x.phase === 'DFPh');
  const t = act(engine, s, { type: 'endPhase' });
  expect(t.state.phase).toBe('AFPh');
  return t;
}

describe('the DC Position DRM of C7.346 beyond the Starter Kit chart (full ASL only)', () => {
  it('SK: none of them; the chart\'s own DRM as before', () => {
    const { engine, state } = bed('sk', { pieces: placer(), vehicle: { def: 'ge.otv', tags: { concealed: true } }, terrain: { yM4: { terrain: 'open', elevation: 1 } } });
    expect(positionDrm(engine, state, { moving: true, sameHexBypass: true })).toEqual({ value: 0, labels: [] });
    expect(engine.env(state).query('dc.position.aerialAf', { vehicle: 'pz', final: 2 }, null)).toBeNull();
  });

  it('+2 concealed AFV, +2 Non-Stopped AFV, once only beside Motion (one row: "Non-Stopped or Motion or concealed")', () => {
    const c = bed('asl', { pieces: placer(FAR), vehicle: { tags: { concealed: true } }, terrain: WOODS });
    expect(c.state.pieces['pz']!.tags['concealed']).toBe(true);
    expect(positionDrm(c.engine, c.state)).toEqual({ value: 2, labels: ['+2 concealed AFV (ASLRB C7.346)'] });
    expect(positionDrm(c.engine, c.state, { moving: true })).toEqual({ value: 2, labels: ['+2 Non-Stopped AFV (ASLRB C7.346)'] });
    const m = bed('asl', { pieces: placer(FAR), vehicle: { tags: { concealed: true, motion: true } }, terrain: WOODS });
    expect(positionDrm(m.engine, m.state, { moving: true })).toEqual({ value: 0, labels: [] });
    const plain = bed('asl', { pieces: placer() });
    expect(positionDrm(plain.engine, plain.state)).toEqual({ value: 0, labels: [] });
  });

  it('-2 Open-Topped AFV, as well as -2 Immobile (each); -2 AFV in Bypass in the same hex', () => {
    const { engine, state } = bed('asl', { pieces: placer(), vehicle: { def: 'ge.otv', tags: { immob: true } } });
    expect(positionDrm(engine, state)).toEqual({ value: -2, labels: ['-2 Open-Topped AFV (ASLRB C7.346)'] });
    const plain = bed('asl', { pieces: placer() });
    expect(positionDrm(plain.engine, plain.state, { sameHexBypass: true })).toEqual({ value: -2, labels: ['-2 AFV in Bypass in the same hex (ASLRB C7.346)'] });
  });

  it('Case B: -1 from at least a level higher, -2 against an Open-Topped AFV; none from level ground or below', () => {
    const hill = { yM4: { terrain: 'open', elevation: 1 } };
    const up = bed('asl', { pieces: placer(), terrain: hill });
    expect(positionDrm(up.engine, up.state)).toEqual({ value: -1, labels: ['-1 Case B: Placed from an elevation advantage (ASLRB C7.346, C7.22)'] });
    const ot = bed('asl', { pieces: placer(), vehicle: { def: 'ge.otv' }, terrain: hill });
    expect(positionDrm(ot.engine, ot.state)).toEqual({ value: -4, labels: ['-2 Open-Topped AFV (ASLRB C7.346)', '-2 Case B: Placed from an elevation advantage vs an Open-Topped AFV (ASLRB C7.346, C7.22)'] });
    const down = bed('asl', { pieces: placer(), terrain: { yM5: { terrain: 'open', elevation: 1 } } });
    expect(positionDrm(down.engine, down.state)).toEqual({ value: 0, labels: [] });
  });

  it('≤ 5 uses the Aerial AF of the AFV\'s worst AF, hull or turret (C7.12 EX: worst AF 3 gives 2); 6 or more none', () => {
    const { engine, state } = bed('asl', { pieces: placer() });
    expect(aerialAfOf(engine.env(state), 'pz')).toBe(2);
    expect(engine.env(state).query('dc.position.aerialAf', { vehicle: 'pz', final: 5 }, null)).toBe(2);
    expect(engine.env(state).query('dc.position.aerialAf', { vehicle: 'pz', final: 6 }, null)).toBeNull();
  });
});

describe('a Placed DC at an AFV with the full ASL Position DR', () => {
  // r on a hill in M4 places its DC on the Open-Topped AFV in M5 through its hull front: PAATC 3+3; Position DR 4+3 = 7.
  // SK: +1 front = 8, "≤ 8 Use Armor Factor": the front AF. ASL: +1 front -2 OT -2 Case B (OT) = 4: Optimally Positioned,
  // the Aerial AF 2 (worst AF 3). Colored 3 < white 4: a turret hit (C3.9), front AF 6.
  const hill = { yM4: { terrain: 'open', elevation: 1 } };
  const dice = [3, 3, 4, 3, 5, 5];

  it('SK: the chart\'s Position DR and the front AF; ASL: Case B and OT take it to 4, and the Aerial AF applies', () => {
    const sk = bed('sk', { pieces: placer(), vehicle: { def: 'ge.otv' }, terrain: hill, dice });
    const tSk = placeAndDetonate(sk.engine, sk.state);
    expect(ev(tSk.events, 'sk3.dcPlacement')[0]).toMatchObject({ final: 8, result: 'armor' });
    expect(ev(tSk.events, 'sk3.dcPlacement')[0]!['aerialAf']).toBeUndefined();
    expect(ev(tSk.events, 'sk3.toKill')[0]).toMatchObject({ ammo: 'DC', af: 6, facing: 'front', finalTk: 10 });

    const asl = bed('asl', { pieces: placer(), vehicle: { def: 'ge.otv' }, terrain: hill, dice });
    const t = placeAndDetonate(asl.engine, asl.state);
    const pos = ev(t.events, 'sk3.dcPlacement')[0]!;
    expect(pos).toMatchObject({ drm: -3, final: 4, result: 'armor', aerialAf: 2 });
    expect(labels(pos)).toEqual(['+1 placed through the hull front', '-2 Open-Topped AFV (ASLRB C7.346)', '-2 Case B: Placed from an elevation advantage vs an Open-Topped AFV (ASLRB C7.346, C7.22)']);
    // TK 16 - Aerial AF 2 = 14; DR 10 kills.
    expect(ev(t.events, 'sk3.toKill')[0]).toMatchObject({ ammo: 'DC', af: 2, facing: 'front', finalTk: 14, result: 'kill' });
  });

  it('a mixed case: a concealed, Immobile AFV Placed on from above: +2 concealed -1 Case B here, beside the chart\'s -2 Immobile and +1 front', () => {
    const { engine, state } = bed('asl', { pieces: placer(FAR), vehicle: { tags: { concealed: true, immob: true } }, terrain: { ...hill, ...WOODS } });
    expect(state.pieces['pz']!.tags['concealed']).toBe(true);
    expect(positionDrm(engine, state)).toEqual({ value: 1, labels: ['+2 concealed AFV (ASLRB C7.346)', '-1 Case B: Placed from an elevation advantage (ASLRB C7.346, C7.22)'] });
  });
});

describe('A23.2: the DC X# of a SMC (full ASL only)', () => {
  /** A Russian leader in yM4 Places a DC on the German squad in yM5. */
  const leader = (rules: Rules) => {
    const { engine, state } = makeEngine({
      scenario: { ...RU_VS_GE, firstSide: 'ru' },
      modules: rules === 'sk' ? SK : ASL,
      counters: RU_DC,
      startPhase: 'MPh',
      pieces: [{ id: 'l', def: 'ru.L61', side: 'ru', hex: 'yM4' }, { id: 'dc', def: 'ru.DC', side: 'ru', heldBy: 'l' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM5' }],
      dice: Array(200).fill(6),
    });
    let s = act(engine, state, { type: 'move.start', units: ['l'] }).state;
    s = playUntil(engine, act(engine, s, { type: 'move.placeDc', dc: 'dc', target: 'yM5' }).state, (x) => engine.currentDecision(x)?.kind !== 'firstFire');
    return { engine, s };
  };

  it('SK: a SMC keeps the counter\'s X# 12 (SK 4.3 names a non-elite MMC); ASL: X# 10, the captured SW penalty', () => {
    expect(leader('sk').s.pieces['dc']!.tags['dcX']).toBe(12);
    expect(leader('asl').s.pieces['dc']!.tags['dcX']).toBe(10);
  });

  it('across the turn: the DC goes in the AFPh (an Original 12 is a malfunction at X# 10), and the leader moves normally next Player Turn', () => {
    const { engine, s: placed } = leader('asl');
    let s = playUntil(engine, placed, (x) => x.phase === 'AFPh');
    expect(s.pieces['dc']!.loc).toEqual({ kind: 'eliminated' });
    s = playUntil(engine, s, (x) => x.attacker === 'ru' && x.phase === 'MPh' && x.turn > placed.turn);
    expect([s.attacker, s.phase]).toEqual(['ru', 'MPh']);
    expect(Object.values(s.pieces).some((p) => p.tags['dcPlaced'] !== undefined || p.tags['dcX'] !== undefined || p.tags['dcVsConcealed'] !== undefined)).toBe(false);
    expect(s.pieces['l']!.tags['ftDcUsed']).toBeUndefined();
    const t = act(engine, act(engine, s, { type: 'move.start', units: ['l'] }).state, { type: 'move.step', to: 'yL4' });
    expect(t.state.pieces['l']!.loc).toMatchObject({ kind: 'hex', hex: 'yL4' });
  });
});
