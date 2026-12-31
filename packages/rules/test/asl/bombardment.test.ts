import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import {
  OBA_BEAT_MS,
  presentationMs,
  BOMBARD_ACTION,
  BOMBARD_DECISION,
  CZ_DEF,
  CZ_DEF_ID,
  aslConcealmentModules,
  aslCoreModules,
  bombardAreas,
  bombardState,
  hasShellhole,
  obaBeatKinds,
  piecesModule,
  rubbleAt,
  sparedCoords,
  terrainOf,
  turnModule,
  type CounterDef,
  type HexTerrainSpec,
  type ScenarioDef,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, type PieceSpec } from '../fixtures';
import { seatStream, seatView, testBegin } from './helpers';

/*
 * Bombardment (ASLRB C1.8-C1.823): the pre-game softening-up. Board y, open ground but a stone building in H5 and woods in
 * N5. The Germans fire it. Six forced dr 1, 2, 3, 1(+6), 2(+6), 3(+6) spare the hexes numbered 1, 2, 3, 7, 8 and 9, so
 * rows 0, 4, 5, 6 and 10 are attacked, hex by hex in id order.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const TERRAIN: Record<string, HexTerrainSpec> = {
  yH5: { terrain: 'building-stone' },
  yN5: { terrain: 'woods' },
};
const SPARE_123789 = [1, 2, 3, 1, 2, 3];
/** The German vehicular crew counter (A1.123), for a survivor of a wreck (D5.6). */
const GE_VEHICLE_CREW = { id: 'ge.128c', nationality: 'ge', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as const;

function bed(pieces: PieceSpec[], opts: { ssr?: ScenarioDef['ssr']; seed?: string } = {}) {
  const scenario: Partial<ScenarioDef> = {
    date: '20 September 1942',
    month: 9,
    firstSide: 'ge',
    sides: [
      { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
      { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    ],
    ssr: opts.ssr ?? [{ module: 'bombardment', params: { firer: 'ge' }, text: '' }],
  };
  return makeEngine({ pieces, scenario, modules: ASL, extra: [testBegin], startPhase: 'setup', counters: { [CZ_DEF_ID]: CZ_DEF, 'ge.128c': GE_VEHICLE_CREW, 'ge.pzivf2cs': { ...COUNTERS['ge.pzivf2']!, id: 'ge.pzivf2cs', cs: 7 } as CounterDef }, terrain: TERRAIN, seed: opts.seed ?? 'bombardment' });
}
/** Play begins: the Bombardment decision is asked (after the Sniper and Bore Sighting steps, none here). */
function begin(engine: Engine, state: GameState) {
  return act(engine, state, { type: 'test.begin' } as Action);
}
function bombard(engine: Engine, state: GameState, dice: number[], area = 'y') {
  const s = begin(engine, state).state;
  expect(engine.currentDecision(s)?.kind).toBe(BOMBARD_DECISION);
  engine.forceDice(...SPARE_123789, ...dice);
  return act(engine, s, { type: BOMBARD_ACTION, area } as unknown as Action);
}
const ofType = (events: LoggedEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const checks = (events: LoggedEvent[]) => Object.fromEntries(ofType(events, 'sk1.check').map((p) => [p['unit'] as string, p]));

describe('the area and the spared hexes (C1.81)', () => {
  it('the EX: dr 3, 1, 3, 4 (+6), 5 (+6), 2 (+6) spare coordinates 0, 1, 3, 8 and 10', () => {
    expect(sparedCoords([3, 1, 3, 10, 11, 8])).toEqual([0, 1, 3, 8, 10]);
    // Final dr over 10 spare nothing; the same number twice spares less.
    expect(sparedCoords([1, 1, 1, 11, 12, 12])).toEqual([1]);
  });

  it('a whole board, or two adjacent halfboards of butting boards: side by side the facing halves, one above the other the same halves', () => {
    const { engine, state } = bed([]);
    const env = engine.env(state);
    const withBoards = (boards: ScenarioDef['boards']) => bombardAreas({ ...env, statics: { ...(env.statics as object), scenario: { ...(env.statics as { scenario: ScenarioDef }).scenario, boards } } } as never).map((a) => a.id);
    expect(withBoards([{ board: 'y', position: '0,0' }])).toEqual(['y']);
    expect(withBoards([{ board: 'a', position: '0,0' }, { board: 'b', position: '1,0' }])).toEqual(['a', 'b', 'a.east+b.west']);
    expect(withBoards([{ board: 'a', position: '0,0' }, { board: 'b', position: '0,1' }])).toEqual(['a', 'b', 'a.west+b.west', 'a.east+b.east']);
    // A board turned 180° has its printed A-Q half on its east.
    expect(withBoards([{ board: 'a', position: '0,0' }, { board: 'b', position: '1,0', rotation: 180 }])).toEqual(['a', 'b', 'a.east+b.east']);
    // Boards that only touch at a corner, or lie apart, give no halfboard pair.
    expect(withBoards([{ board: 'a', position: '0,0' }, { board: 'b', position: '1,1' }])).toEqual(['a', 'b']);
  });

  it('play begins with the firer\'s area choice; the six dr are public and the attacked set never depends on units', () => {
    const { engine, state } = bed([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'yM8' }]);
    const s = begin(engine, state).state;
    const d = engine.currentDecision(s)!;
    expect(d).toMatchObject({ kind: BOMBARD_DECISION, owner: 'ge' });
    expect(engine.legalActions(s, 'ge').map((a) => a['area'])).toEqual(['y']);
    expect(engine.legalActions(s, 'ru')).toHaveLength(0);
    engine.forceDice(...SPARE_123789);
    const t = act(engine, s, { type: BOMBARD_ACTION, area: 'y' } as unknown as Action);
    const sp = ofType(t.events, 'asl.bombard.spared')[0]!;
    expect(sp['coords']).toEqual([1, 2, 3, 7, 8, 9]);
    const attacked = sp['attacked'] as string[];
    expect(attacked).toContain('yM5');
    expect(attacked).not.toContain('yM8');
    expect(attacked.every((h) => [0, 4, 5, 6, 10].includes(Number(/\d+$/.exec(h)![0])))).toBe(true);
    // r1 sits in a spared hex: no check.
    expect(checks(t.events)['r1']).toBeUndefined();
    // Done once; play goes on to the first RPh.
    expect(bombardState(engine.env(t.state))).toMatchObject({ done: true });
    expect(bombardState(engine.env(t.state)).active).toBeUndefined();
    expect(engine.currentDecision(t.state)?.kind).not.toBe(BOMBARD_DECISION);
    // The beats: the area, the spared rows, the barrage, the results.
    const kinds = t.events.flatMap((e) => obaBeatKinds(e));
    expect(kinds).toEqual(['bombardArea', 'bombardSpared', 'bombardIncoming', 'bombardImpact', 'bombardResult']);
  });
});

describe('the effects (C1.82, C1.821, C1.822)', () => {
  it('a 2MC with the Location TEM negative: -3 stone building, +1 woods (Air Bursts), 0 Open Ground; doubles < 12 failed: Casualty Reduction as well; the firer\'s own units at Morale -1 (C1.54)', () => {
    const { engine, state } = bed([
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yH5' },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yK5' },
      { id: 'r2', def: 'ru.447', side: 'ru', hex: 'yM5' },
      { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'r2' },
      { id: 'r3', def: 'ru.447', side: 'ru', hex: 'yN5' },
    ]);
    // H5: the building's NMC 8 (passes), r1 5+5 = 10 +2 -3 = 9 > 7: broken and Casualty Reduced. K5: g1 3+2 = 5 +2 = 7 > 6.
    // M5: r2 1+2 +2 = 5, passes; its LMG is left alone. N5: r3 3+1 +2 +1 = 7: pinned.
    const t = bombard(engine, state, [4, 4, 5, 5, 3, 2, 1, 2, 3, 1]);
    const c = checks(t.events);
    expect(c['r1']).toMatchObject({ dr: 10, final: 9, target: 7, outcome: 'broken' });
    expect((c['r1']!['explain'] as { label: string }[]).map((x) => x.label).join(' ')).toMatch(/-3 TEM/);
    // Casualty Reduction as well as the break: a broken half-squad.
    expect(t.state.pieces['r1']!.defId).not.toBe('ru.447');
    expect(t.state.pieces['r1']!.tags['broken']).toBe(true);
    expect(c['g1']).toMatchObject({ dr: 5, final: 7, target: 6, outcome: 'broken' });
    expect(c['r2']).toMatchObject({ outcome: 'passed' });
    expect(ofType(t.events, 'asl.bombard.check').filter((p) => p['what'] === 'weapon')).toHaveLength(0);
    expect(c['r3']).toMatchObject({ dr: 4, final: 7, target: 7, outcome: 'pinned' });
    expect((c['r3']!['explain'] as { label: string }[]).map((x) => x.label).join(' ')).toMatch(/\+1 woods: Air Bursts/);
    // The building held: one NMC at 9 for stone.
    expect(ofType(t.events, 'asl.bombard.check').find((p) => p['what'] === 'building')).toMatchObject({ hex: 'yH5', ml: 9, failedBy: 0 });
    // A broken unit is DM (Q&A to C1.82).
    expect(t.state.pieces['g1']!.tags['dm']).toBeTruthy();
  });

  it('an Original 12 places a shellhole in Open Ground (C1.823): the hex plays as shellholes; the 12 is a Casualty MC, and the possessor\'s failure sends its LMG to a NMC 7', () => {
    const { engine, state } = bed([
      { id: 'r2', def: 'ru.447', side: 'ru', hex: 'yM5' },
      { id: 'lmg', def: 'ru.LMG', side: 'ru', heldBy: 'r2' },
    ]);
    // The H5 building's NMC first (8, holds), then r2's 12 and the LMG's 8.
    const t = bombard(engine, state, [4, 4, 6, 6, 6, 2]);
    expect(checks(t.events)['r2']!['dr']).toBe(12);
    const w = ofType(t.events, 'asl.bombard.check').find((p) => p['what'] === 'weapon');
    expect(w).toMatchObject({ piece: 'lmg', ml: 7, failedBy: 1, outcome: 'malfunctioned' });
    expect(t.state.pieces['lmg']!.tags['malf']).toBe(true);
    const env = engine.env(t.state);
    expect(hasShellhole(env, 'yM5')).toBe(true);
    expect(terrainOf(env, 'yM5').id).toBe('shellholes');
  });

  it('a building failing by two loses two levels from the top: a single-story hex is rubble and its occupants are eliminated', () => {
    const { engine, state } = bed([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'yH5' }]);
    const t = bombard(engine, state, [6, 5]);
    expect(ofType(t.events, 'asl.bombard.check').find((p) => p['what'] === 'building')).toMatchObject({ ml: 9, failedBy: 2 });
    expect(rubbleAt(engine.env(t.state), 'yH5')).toMatchObject({ from: 0, kind: 'stone' });
    expect(t.state.pieces['r1']!.loc.kind).toBe('eliminated');
    expect(checks(t.events)['r1']).toBeUndefined();
  });
});

describe('vehicles, Fortifications and entrenched units (C1.821, C1.822, B27.3)', () => {
  it('vehicles: CT AF > 4 at 9 (the firer\'s own at -1, C1.54), failed by one Immobilized, by three a wreck; hidden Wire at 9 eliminated in its owner\'s record only; -4 for a foxhole in woods with the +1 Air Burst', () => {
    const { engine, state } = bed([
      { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yK5' },
      { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'yN5', pos: { ent: 'foxhole' } },
    ]);
    const begun = begin(engine, state).state;
    const s: GameState = { ...begun, ext: { ...begun.ext, 'asl.fortifications': { counters: [{ id: 'ru.fort1', side: 'ru', kind: 'wire', hex: 'yL5', hidden: true }, { id: 'ru.fort2', side: 'ru', kind: 'foxhole', hex: 'yN5', capacity: 1 }] } } };
    engine.forceDice(...SPARE_123789, 4, 4, 6, 5, 6, 4, 5, 5, 5, 4);
    const t = act(engine, s, { type: BOMBARD_ACTION, area: 'y' } as unknown as Action);
    const bc = ofType(t.events, 'asl.bombard.check');
    expect(bc.find((p) => p['piece'] === 'pz')).toMatchObject({ ml: 9, drm: 1, failedBy: 3, outcome: 'eliminated' });
    expect(t.state.pieces['pz']!.tags['wreck']).toBe(true);
    // "A vehicle failing a MC by ≥ three results in a burning wreck": its crew has no Survival DR (C7.6).
    expect(t.state.pieces['pz']!.tags['burning']).toBe(true);
    expect(ofType(t.events, 'asl.wreck.burning')).toContainEqual(expect.objectContaining({ vehicle: 'pz', rule: 'bombardment' }));
    expect(ofType(t.events, 'asl.vehicle.crewSurvival').filter((p) => p['vehicle'] === 'pz')).toEqual([]);
    expect(bc.find((p) => p['piece'] === 't34')).toMatchObject({ ml: 9, drm: 0, failedBy: 1, outcome: 'immobilized' });
    expect(t.state.pieces['t34']!.tags['immob']).toBe(true);
    expect(bc.find((p) => p['what'] === 'wire')).toMatchObject({ hex: 'yL5', ml: 9, failedBy: 1, outcome: 'eliminated', secret: 'ru' });
    expect(JSON.stringify(t.state.ext['asl.fortifications'])).not.toMatch(/ru\.fort1/);
    const c = checks(t.events)['r']!;
    expect(c).toMatchObject({ dr: 9, final: 8, outcome: 'broken' });
    expect((c['explain'] as { label: string }[]).map((x) => x.label).join(' ')).toMatch(/\+1 woods: Air Bursts.*-4 entrenchment/);
    // The German screen never sees the hidden Wire's check or its removal.
    const ge = JSON.stringify(seatStream(engine, s, t.events, 'ge'));
    expect(ge).not.toMatch(/"what":"wire"|ru\.fort1/);
    expect(JSON.stringify(seatStream(engine, s, t.events, "ru"))).toMatch(/NMC for the wire in yL5/);
    expect(ge).not.toMatch(/NMC for the wire/);
  });

  it('failed by exactly two: a wreck that does not burn, and "a destroyed vehicle\'s PRC must roll for Survival" (D5.6)', () => {
    const { engine, state } = bed([{ id: 'pz', def: 'ge.pzivf2cs', side: 'ge', hex: 'yK5' }]);
    // The H5 building passes on 4+4; the PzIV fails on 5+5 +1 (the firer's own, C1.54) = 11 vs 9; Crew Survival DR 2+2.
    const t = bombard(engine, state, [4, 4, 5, 5, 2, 2]);
    expect(ofType(t.events, 'asl.bombard.check').find((p) => p['piece'] === 'pz')).toMatchObject({ failedBy: 2, outcome: 'eliminated' });
    expect(t.state.pieces['pz']!.tags['wreck']).toBe(true);
    expect(t.state.pieces['pz']!.tags['burning']).toBeUndefined();
    expect(ofType(t.events, 'asl.vehicle.crewSurvival')).toEqual([expect.objectContaining({ vehicle: 'pz', survived: true })]);
    expect(Object.values(t.state.pieces).some((p) => p.defId === 'ge.128c' && p.loc.kind === 'hex' && p.loc.hex === 'yK5')).toBe(true);
  });

  it('a Dummy stack at Morale 7: a Pin or failure eliminates it, out of the other side\'s sight', () => {
    const { engine, state } = bed([{ id: 'cz', def: CZ_DEF_ID, side: 'ru', hex: 'yM5' }]);
    const t = bombard(engine, state, [4, 4, 3, 2]);
    expect(t.state.pieces['cz']?.loc.kind ?? 'eliminated').not.toBe('hex');
    expect(ofType(t.events, 'asl.bombard.check').find((p) => p['what'] === 'dummy')).toMatchObject({ ml: 7, failedBy: 0, outcome: 'eliminated', secret: 'ru' });
  });
});

describe('into the next Player Turn', () => {
  it('the Bombardment over: Morale back to normal, the pin gone at the next Player Turn, the survivors move and fire', () => {
    const { engine, state } = bed([
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yK8' },
      { id: 'r2', def: 'ru.447', side: 'ru', hex: 'yM5' },
      { id: 'r3', def: 'ru.447', side: 'ru', hex: 'yN5' },
    ]);
    const t = bombard(engine, state, [4, 4, 1, 2, 3, 1]);
    let s = t.state;
    expect(s.pieces['r3']!.tags['pinned']).toBe(true);
    const env = engine.env(s);
    expect(bombardState(env).active).toBeUndefined();
    expect(env.query('unit.morale', { unit: 'g1' }, 7)).toBe(7);
    for (let guard = 0; guard < 200 && !(s.phase === 'MPh' && s.attacker === 'ru'); guard++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const pick = ['rout.volBreakDone', 'defPass', 'move.end', 'endPhase'].map((x) => legal.find((a) => a.type === x)).find(Boolean) ?? legal[0]!;
      s = engine.submit(s, pick).state;
    }
    expect(s.phase).toBe('MPh');
    expect(s.pieces['r3']!.tags['pinned']).toBeFalsy();
    expect(engine.legalActions(s, 'ru').some((a) => a.type.startsWith('move') && JSON.stringify(a).includes('r2'))).toBe(true);
    expect(bombardState(engine.env(s))).toMatchObject({ done: true });
  });
});

describe('hidden information (C1.82; Q&A to C1.82: HIP units recorded secretly)', () => {
  const pieces: PieceSpec[] = [{ id: 'r2', def: 'ru.447', side: 'ru', hex: 'yM5', tags: { hip: true } }];
  it('a hidden squad that passes keeps HIP; its DR is its owner\'s alone: the German stream is the same as with the squad in a spared hex', () => {
    const a = bed(pieces);
    const ta = bombard(a.engine, a.state, [4, 4, 1, 2]);
    expect(ta.state.pieces['r2']!.tags['hip']).toBe(true);
    const sa = begin(a.engine, a.state).state;
    const b = bed([{ ...pieces[0]!, hex: 'yM8' }]);
    const sb = begin(b.engine, b.state).state;
    const tb = (() => {
      b.engine.forceDice(...SPARE_123789);
      b.engine.forceDice(4, 4);
      return act(b.engine, sb, { type: BOMBARD_ACTION, area: 'y' } as unknown as Action);
    })();
    const strip = (xs: unknown) => JSON.stringify(xs).replace(/"rng":"[^"]*"/g, '');
    expect(strip(seatStream(a.engine, sa, ta.events, 'ge'))).toEqual(strip(seatStream(b.engine, sb, tb.events, 'ge')));
    expect(seatView(a.engine, ta.state, 'ge')).toEqual(seatView(b.engine, tb.state, 'ge'));
    // The owner sees his roll.
    expect(JSON.stringify(seatStream(a.engine, sa, ta.events, 'ru'))).toMatch(/Bombardment \(ASLRB C1\.82\): MC for r2/);
    // Both screens play the same beats for as long (the server's clock counts the public ones): the area, the dr, the
    // whistle, the barrage and its end.
    const ms = (viewer: 'ge' | 'ru', level: 'full' | 'fast') => presentationMs(JSON.parse(seatStream(a.engine, sa, ta.events, viewer)) as LoggedEvent[], level);
    for (const level of ['full', 'fast'] as const) expect(ms('ge', level)).toEqual(ms('ru', level));
    const beats = (['bombardArea', 'bombardSpared', 'bombardIncoming', 'bombardImpact', 'bombardResult'] as const).reduce((n, k) => n + OBA_BEAT_MS[k].full, 0);
    expect(ms('ge', 'full').queueMs).toBeGreaterThanOrEqual(beats);
  });

  it('a hidden squad that breaks is revealed regardless of LOS', () => {
    const a = bed(pieces);
    const t = bombard(a.engine, a.state, [4, 4, 6, 4]);
    expect(t.state.pieces['r2']!.tags['hip']).toBeFalsy();
  });
});
