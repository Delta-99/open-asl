import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import {
  CZ_DEF,
  DASHED,
  WEATHER_EXT,
  weatherOf,
  CZ_DEF_ID,
  OBA_AR_ACTION,
  OBA_CONTACT_ACTION,
  PLANE_EDGE_ACTION,
  PLANE_MISTAKE_ACTION,
  PLANE_MISTAKE_DECISION,
  PLANE_SIGHT_ACTION,
  accuracyOf,
  mistakeTargets,
  aslConcealmentModules,
  aslCoreModules,
  aslObaModule,
  batteryState,
  obaBattery,
  obaContactIllegal,
  observerLoc,
  piecesModule,
  planeEdgeHexes,
  planeEdgeIllegal,
  planeHex,
  planeKnownEnemyHexes,
  planeSightIllegal,
  redactState,
  seesHex,
  sightingTarget,
  turnModule,
  type CounterDef,
  type HexTerrainSpec,
  type ObaBatteryDef,
  type ScenarioDef,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { seatView, testFire } from './helpers';

/*
 * The Observation Plane (ASLRB E7.6-E7.62): a German 105mm battery observed from the air, from any hex of the west edge
 * (board y column A). Russians in the open in K5 and in a building in K8; German squads in C5 and J8.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const COUNTERS: Record<string, CounterDef> = { [CZ_DEF_ID]: CZ_DEF };
const BATTERIES: ObaBatteryDef[] = [{ id: 'ge-plane', side: 'ge', caliber: 105, plane: { contact: 8, edges: ['W'] } }];
const TERRAIN: Record<string, HexTerrainSpec> = { yK8: { terrain: 'building-stone' } };
const PIECES: PieceSpec[] = [
  { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yC5' },
  { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yJ8' },
  { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yK5' },
  { id: 'r2', def: 'ru.447', side: 'ru', hex: 'yK8' },
];
function bed(opts: { pieces?: PieceSpec[]; dice?: number[]; phase?: string } = {}) {
  const scenario: Partial<ScenarioDef> = {
    date: '20 June 1944',
    month: 6,
    firstSide: 'ge',
    sides: [
      { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
      { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    ],
    ssr: [{ module: 'oba', params: { batteries: BATTERIES } as unknown as Record<string, unknown>, text: '' }],
  };
  return makeEngine({ pieces: opts.pieces ?? PIECES, scenario, modules: ASL, extra: [aslObaModule, testFire], startPhase: opts.phase ?? 'PFPh', counters: COUNTERS, terrain: TERRAIN, seed: 'plane', ...(opts.dice ? { dice: opts.dice } : {}) });
}
const env = (engine: Engine, s: GameState) => engine.env(s);
const plane = (engine: Engine, s: GameState) => obaBattery(env(engine, s), 'ge-plane')!;
const sight = (engine: Engine, s: GameState, hex: string, edge = 'yA5') => act(engine, s, { type: PLANE_SIGHT_ACTION, battery: 'ge-plane', edge, hex } as never);

describe('ASLRB E7.61 the Observation Plane observes from a Friendly Board Edge hex', () => {
  it('lists the edge hexes; is an Offboard Observer (Accuracy ≤ 1); has no Observer before a hex is named', () => {
    const { engine, state } = bed();
    const def = plane(engine, state);
    const edge = planeEdgeHexes(env(engine, state), def);
    expect(edge).toContain('yA5');
    expect(edge.every((h) => h.startsWith('yA'))).toBe(true);
    expect(accuracyOf(env(engine, state), def)).toBe(1);
    expect(observerLoc(env(engine, state), def)).toBeNull();
  });

  it('must pass a Sighting TC before requesting Battery Access; the Contact entry says why', () => {
    const { engine, state } = bed();
    expect(obaContactIllegal(env(engine, state), 'ge', 'ge-plane')).toMatch(/Sighting TC/);
    expect(engine.legalActions(state, 'ge').some((a) => a.type === OBA_CONTACT_ACTION)).toBe(false);
    const offered = engine.legalActions(state, 'ge').filter((a) => a.type === PLANE_SIGHT_ACTION);
    expect(offered.map((a) => a['hex'])).toEqual(['yK5', 'yK8']);
    expect(planeSightIllegal(env(engine, state), 'ge', 'ge-plane', 'yA5', 'yE2')).toMatch(/No enemy unit/);
    expect(planeSightIllegal(env(engine, state), 'ge', 'ge-plane', 'yF5', 'yK5')).toMatch(/Friendly Board Edge/);
  });
});

describe('ASLRB E7.3 the Sighting TC', () => {
  it('the easiest target: -2 unconcealed, +3 in a building, +1 within four hexes of a German MMC in the plane LOS', () => {
    const { engine, state } = bed();
    const def = plane(engine, state);
    expect(sightingTarget(env(engine, state), def, 'yA5', 'yK5')).toMatchObject({ unit: 'r1', drm: -1, hidden: false });
    expect(sightingTarget(env(engine, state), def, 'yA5', 'yK8')!.drm).toBe(2);
    const alone = bed({ pieces: PIECES.filter((p) => p.id !== 'g2') });
    expect(sightingTarget(env(alone.engine, alone.state), def, 'yA5', 'yK5')!.drm).toBe(-2);
  });

  it('Mist +1; moved this Player Turn -1, but not a unit that Dashed (E7.3 *)', () => {
    const { engine, state } = bed({ pieces: PIECES.filter((p) => p.id !== 'g2') });
    const def = plane(engine, state);
    const drm = (s: GameState) => sightingTarget(env(engine, s), def, 'yA5', 'yK5')!.drm;
    const withTags = (tags: Record<string, unknown>): GameState => ({ ...state, pieces: { ...state.pieces, r1: { ...state.pieces['r1']!, tags: { ...state.pieces['r1']!.tags, ...tags } } } }) as GameState;
    expect(drm(state)).toBe(-2);
    const misty = { ...state, ext: { ...state.ext, [WEATHER_EXT]: { ...weatherOf(env(engine, state)), sky: 'mist' } } } as GameState;
    expect(drm(misty)).toBe(-1);
    expect(sightingTarget(env(engine, misty), def, 'yA5', 'yK5')!.labels).toContain('+1 Mist');
    expect(drm(withTags({ moved: true }))).toBe(-3);
    expect(drm(withTags({ moved: true, [DASHED]: true }))).toBe(-2);
  });

  it('passed: Contact (no malfunction on 12), Access, and the AR seen from the air; the target serves one Access draw', () => {
    // Sighting TC 2+2; Contact DR 3+3; the Access draw from the seed.
    const { engine, state } = bed({ dice: [2, 2, 3, 3] });
    let s = sight(engine, state, 'yK5').state;
    const st = batteryState(env(engine, s), 'ge-plane');
    expect(st.plane).toMatchObject({ hex: 'yA5', sighted: { hex: 'yK5' } });
    expect(obaContactIllegal(env(engine, s), 'ge', 'ge-plane')).toBeNull();
    s = act(engine, s, { type: OBA_CONTACT_ACTION, battery: 'ge-plane' } as never).state;
    const after = batteryState(env(engine, s), 'ge-plane');
    expect(after.contact).toBe(true);
    expect(after.plane?.sighted?.drawn).toBe(true);
    if (after.access) {
      expect(seesHex(env(engine, s), plane(engine, s), 'yK5')).toBe(true);
      expect(engine.legalActions(s, 'ge').some((a) => a.type === OBA_AR_ACTION)).toBe(true);
    }
  });

  it('vs a concealed unit: its DRM, and an extra black chit drawn with the Access chit', () => {
    const { engine, state } = bed({ pieces: [...PIECES.filter((p) => p.id !== 'r1'), { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yK5', tags: { concealed: true } }], dice: [1, 1, 1, 1] });
    expect(sightingTarget(env(engine, state), plane(engine, state), 'yA5', 'yK5')).toMatchObject({ drm: 1, hidden: true });
    let s = sight(engine, state, 'yK5').state;
    expect(batteryState(env(engine, s), 'ge-plane').plane?.sighted?.extra).toBe(true);
    const t = act(engine, s, { type: OBA_CONTACT_ACTION, battery: 'ge-plane' } as never);
    s = t.state;
    const draws = t.events.filter((e) => e.type === 'asl.oba.drawn').map((e) => (e.payload as { extra: boolean }).extra);
    if (draws[0] !== undefined && batteryState(env(engine, s), 'ge-plane').drawn.at(-1) === 'black') expect(draws).toEqual([false, true]);
  });

  it('E7.31: an Original 12 Recalls the plane at the end of the phase, for the scenario', () => {
    const { engine, state } = bed({ dice: [6, 6] });
    let s = sight(engine, state, 'yK5').state;
    expect(batteryState(env(engine, s), 'ge-plane').plane?.recallAt).toBeDefined();
    expect(obaContactIllegal(env(engine, s), 'ge', 'ge-plane')).toMatch(/Recalled/);
    s = act(engine, s, { type: 'endPhase' } as never).state;
    expect(batteryState(env(engine, s), 'ge-plane').plane?.recalled).toBe(true);
    expect(planeSightIllegal(env(engine, s), 'ge', 'ge-plane', null, null)).toMatch(/Recalled/);
  });

  it('E7.62: a Final DR ≥ 12 is a Mistaken Attack: the opponent picks among the closest of the owner\'s units and the FFE falls', () => {
    // Sighting TC 6+5 +2 (building, Germans near, unconcealed) = 13; then the Access draw, the Accuracy dr and the FFE come from the seed.
    const pieces: PieceSpec[] = [...PIECES, { id: 'g3', def: 'ge.467', side: 'ge', hex: 'yJ8' }];
    const { engine, state } = bed({ pieces, dice: [6, 5] });
    const t = sight(engine, state, 'yK8');
    expect(mistakeTargets(env(engine, t.state), plane(engine, t.state), 'yK8')).toEqual(['g2', 'g3']);
    const d = engine.currentDecision(t.state)!;
    expect(d.kind).toBe(PLANE_MISTAKE_DECISION);
    expect(d.owner).toBe('ru');
    expect([...(d.data?.['options'] as string[])].sort()).toEqual(['g2', 'g3']);
    const u = act(engine, t.state, { type: PLANE_MISTAKE_ACTION, battery: 'ge-plane', unit: 'g3' } as never);
    expect(u.events.some((e) => e.type === 'asl.plane.mistake')).toBe(true);
    const st = batteryState(env(engine, u.state), 'ge-plane');
    // Its FFE:1 is told apart from a Pre-Registered one (no SR, E7.62); the Fire Mission is the Russians' from then on.
    const ffe = u.events.find((e) => e.type === 'asl.oba.ffe');
    if (ffe) {
      expect(ffe.payload).toMatchObject({ from: 'direct', mistaken: true });
      expect(st.ffe).toMatchObject({ stage: 2, mistaken: { by: 'ru', unit: 'g3', ar: 'yJ8' } });
    } else expect(st.ffe).toBeUndefined();
    if (u.events.some((e) => e.type === 'asl.oba.drawn' && (e.payload as { chit: string }).chit === 'black')) expect(u.events.some((e) => e.type === 'asl.oba.ffeFire')).toBe(true);
  });

  it('the Sighting TC and its result are public', () => {
    const { engine, state } = bed({ dice: [2, 2] });
    const s = sight(engine, state, 'yK5').state;
    expect(seatView(engine, s, 'ru')).toContain('"sighted":{"hex":"yK5"}');
  });
});

/** Pass everything until `phase` of the `attacker`'s Player Turn has begun. */
function until(engine: Engine, s0: GameState, phase: string, attacker: string): GameState {
  let s = s0;
  for (let i = 0; i < 200 && !(s.phase === phase && s.attacker === attacker); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'move.end') ?? legal.find((a) => /pass|decline|skip/i.test(a.type)) ?? legal[0];
    if (!pick) throw new Error(`stuck in ${s.phase} on ${d.kind}`);
    s = act(engine, s, pick).state;
  }
  expect(s.phase).toBe(phase);
  return s;
}

/*
 * E7.61: "The owner may change the Observation Plane's hex at will, in an effort to sight the best target." "Once an
 * Observation Plane has sighted a target, it need not continue making Sighting TC as long as it is attempting to direct OBA
 * vs that same target unit/hex until it needs to regain its Battery Access." The German sights K5 from A9, from which L7
 * (behind the K8 building) is a Blind Hex; from A5 it is seen.
 */
describe('ASLRB E7.61 the owner moves the Observation Plane at will', () => {
  const edge = (engine: Engine, s: GameState, hex: string) => act(engine, s, { type: PLANE_EDGE_ACTION, battery: 'ge-plane', edge: hex } as never);
  // Sighting TC 2+2; Contact DR 3+3; the Access draw 1,1 (the first chit, black); then the AR's dice from the seed.
  const sighted = () => {
    const { engine, state } = bed({ dice: [2, 2, 3, 3, 1, 1] });
    return { engine, s: sight(engine, state, 'yK5', 'yA9').state };
  };

  it('not before a Sighting TC has named its hex; not by the opponent; not to a hex off the edge or to its own hex', () => {
    const { engine, state } = bed();
    expect(planeEdgeIllegal(env(engine, state), 'ge', 'ge-plane', null)).toMatch(/Sighting TC/);
    const { s } = sighted();
    const e = env(engine, s);
    expect(planeEdgeIllegal(e, 'ge', 'ge-plane', null)).toBeNull();
    expect(planeEdgeIllegal(e, 'ge', 'ge-plane', 'yA5')).toBeNull();
    expect(planeEdgeIllegal(e, 'ge', 'ge-plane', 'yA9')).toMatch(/already observes/);
    expect(planeEdgeIllegal(e, 'ge', 'ge-plane', 'yB5')).toMatch(/Friendly Board Edge/);
    expect(planeEdgeIllegal(e, 'ru', 'ge-plane', 'yA5')).toBe('Not one of your Observation Planes');
    // The player's own choice: not listed for the computer opponent (nothing to loop on).
    expect(engine.legalActions(s, 'ge').some((a) => a.type === PLANE_EDGE_ACTION)).toBe(false);
  });

  it('after the TC, in the same phase: moved to A5, its target stays sighted, and its AR in L7 is seen from A5', () => {
    const { engine, s: s0 } = sighted();
    const t = edge(engine, s0, 'yA5');
    expect(t.events.find((x) => x.type === 'asl.plane.edge')?.payload).toMatchObject({ battery: 'ge-plane', side: 'ge', by: 'ge', edge: 'yA5', was: 'yA9' });
    let s = t.state;
    expect(batteryState(env(engine, s), 'ge-plane').plane).toMatchObject({ hex: 'yA5', sighted: { hex: 'yK5' } });
    expect(planeHex(env(engine, s), plane(engine, s))).toBe('yA5');
    expect(obaContactIllegal(env(engine, s), 'ge', 'ge-plane')).toBeNull();
    s = act(engine, s, { type: OBA_CONTACT_ACTION, battery: 'ge-plane' } as never).state;
    expect(batteryState(env(engine, s), 'ge-plane')).toMatchObject({ contact: true, access: true });
    const ar = act(engine, s, { type: OBA_AR_ACTION, battery: 'ge-plane', hex: 'yL7' } as never);
    expect(ar.events.find((x) => x.type === 'asl.oba.ar')?.payload).toMatchObject({ hex: 'yL7', los: true, obsHex: 'yA5' });
    expect(ar.events.some((x) => x.type === 'asl.oba.noLos')).toBe(false);
  });

  it('left at A9, the same AR in L7 has no LOS', () => {
    const { engine, s: s0 } = sighted();
    const s = act(engine, s0, { type: OBA_CONTACT_ACTION, battery: 'ge-plane' } as never).state;
    const ar = act(engine, s, { type: OBA_AR_ACTION, battery: 'ge-plane', hex: 'yL7' } as never);
    expect(ar.events.find((x) => x.type === 'asl.oba.ar')?.payload).toMatchObject({ hex: 'yL7', los: false, obsHex: 'yA9' });
  });

  it('into the next Player Turns: the hex holds; only while he holds the phase decision; moved again in his next turn', () => {
    const { engine, s: s0 } = sighted();
    let s = edge(engine, s0, 'yA5').state;
    // In his own MPh (any phase, at will).
    s = until(engine, s, 'MPh', 'ge');
    expect(planeEdgeIllegal(env(engine, s), 'ge', 'ge-plane', 'yA7')).toBeNull();
    s = edge(engine, s, 'yA7').state;
    s = until(engine, s, 'PFPh', 'ru');
    expect(planeHex(env(engine, s), plane(engine, s))).toBe('yA7');
    // The Russian holds the decision in his own PFPh.
    expect(planeEdgeIllegal(env(engine, s), 'ge', 'ge-plane', 'yA5')).toMatch(/phase's decision/);
    expect(engine.validate(s, { type: PLANE_EDGE_ACTION, battery: 'ge-plane', edge: 'yA5', side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action)).not.toBeNull();
    s = until(engine, s, 'PFPh', 'ge');
    const e = env(engine, s);
    expect(batteryState(e, 'ge-plane').plane?.hex).toBe('yA7');
    expect(planeEdgeIllegal(e, 'ge', 'ge-plane', 'yA5')).toBeNull();
    s = edge(engine, s, 'yA5').state;
    expect(planeHex(env(engine, s), plane(engine, s))).toBe('yA5');
    // The units about it fire and move as ever.
    expect(s.pieces['g1']!.loc).toMatchObject({ kind: 'hex' });
  });

  it('the move and the hex are public, as the Sighting TC is', () => {
    const { engine, s: s0 } = sighted();
    const s = edge(engine, s0, 'yA5').state;
    for (const seat of ['ge', 'ru', null]) expect(batteryState(engine.env(redactState(engine, s, seat)), 'ge-plane').plane?.hex).toBe('yA5');
    expect(seatView(engine, s, 'ru')).toContain('"sighted":{"hex":"yK5"}');
  });

  it('the hexes ringed for him: the Known enemy units\', concealed and hidden ones left out', () => {
    const pieces: PieceSpec[] = [...PIECES, { id: 'r3', def: 'ru.447', side: 'ru', hex: 'yM5', tags: { concealed: true } }];
    const { engine, state } = bed({ pieces });
    expect(planeKnownEnemyHexes(env(engine, state), plane(engine, state))).toEqual(['yK5', 'yK8']);
  });
});
