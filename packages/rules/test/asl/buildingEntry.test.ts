import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { BUILDING_RUBBLE_EVENT, CELLAR_EVENT, aslCoreModules, moveState, piecesModule, playerTurnLeftovers, rubbleAt, sideToward, statics, turnModule, type HexTerrainSpec } from '../../src';
import { hexsideForDr } from '../../src/asl/wind';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * An AFV entering a building (ASLRB B23.41) and falling rubble on vehicles (B24.121). The ground: board u's names, all Open
 * Ground but for the building in uK4; the T-34 drives uK5 -> uK4. Its Bog Check entering is the forced [white, colored] dr.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
type Kind = 'ssh-wood' | 'ssh-stone' | 'two-wood';
const BUILDING: Record<Kind, HexTerrainSpec> = {
  'ssh-wood': { terrain: 'building-wood', buildingId: 'b1', building: { upper: 0 } },
  'ssh-stone': { terrain: 'building-stone', buildingId: 'b1', building: { upper: 0 } },
  'two-wood': { terrain: 'building-wood', buildingId: 'b1', building: { upper: 1, stairwell: 'inherent' }, obstacleHeight: 1.5 },
};

function bed(kind: Kind, pieces: PieceSpec[] = []) {
  return makeEngine({
    board: 'u',
    terrain: { uK4: BUILDING[kind] },
    scenario: SCENARIO as never,
    modules: ASL,
    startPhase: 'MPh',
    pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca: 0, ca: 0 } }, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10' }, ...pieces],
  });
}
const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.owner === 'ge' && engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
function enter(kind: Kind, dice: number[], pieces: PieceSpec[] = []) {
  const { engine, state } = bed(kind, pieces);
  const s = pass(engine, act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state);
  engine.forceDice(...dice);
  const r = act(engine, s, { type: 'move.step', to: 'uK4' });
  return { engine, r, s: pass(engine, r.state) };
}

describe('B23.41: an AFV entering a building', () => {
  it('a wooden Single Story House rubbles on a colored dr of 2 (2 -1 -1 = 0); its occupants are unaffected', () => {
    const { r, s } = enter('ssh-wood', [1, 2], [{ id: 'q', def: 'ru.447', side: 'ru', hex: 'uK4' }]);
    expect(r.events.find((e) => e.type === BUILDING_RUBBLE_EVENT)?.payload).toMatchObject({ vehicle: 'v', hex: 'uK4', colored: 2, drm: -2 });
    expect(r.events.find((e) => e.type === 'asl.rubble')?.payload).toMatchObject({ hex: 'uK4', from: 0, kind: 'wood', by: 'vehicle' });
    expect(rubbleAt({ state: s } as never, 'uK4')).toMatchObject({ from: 0 });
    expect(s.pieces['q']!.loc).toMatchObject({ kind: 'hex', hex: 'uK4' });
    expect(s.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uK4' });
  });

  it('colored 3 in the wooden SSH, and colored 1 in a stone one (1 -1 = 0 rubbles; nothing at 2): the -1 per case only', () => {
    expect(enter('ssh-wood', [1, 3]).r.events.some((e) => e.type === BUILDING_RUBBLE_EVENT)).toBe(false);
    expect(enter('ssh-stone', [1, 1]).r.events.find((e) => e.type === BUILDING_RUBBLE_EVENT)?.payload).toMatchObject({ drm: -1 });
    expect(enter('ssh-stone', [1, 2]).r.events.some((e) => e.type === BUILDING_RUBBLE_EVENT)).toBe(false);
  });

  it('an Original colored 6: the AFV falls into the cellar and is removed, eliminated for CVP; no rubble', () => {
    const { r, s } = enter('ssh-wood', [1, 6]);
    expect(r.events.find((e) => e.type === CELLAR_EVENT)?.payload).toMatchObject({ vehicle: 'v', hex: 'uK4' });
    expect(r.events.some((e) => e.type === 'sk1.casualty' && (e.payload as { unit: string }).unit === 'v')).toBe(true);
    expect(s.pieces['v']!.loc.kind).toBe('eliminated');
    expect(r.events.some((e) => e.type === 'asl.rubble')).toBe(false);
    expect(moveState({ state: s } as never)).toBeUndefined();
  });

  it('a Two Story House rubbled (colored 1 -1 = 0): its occupants are eliminated (B24.11) and the falling rubble DR is made', () => {
    const { r, s } = enter('two-wood', [1, 1, 1, 1], [{ id: 'q', def: 'ru.447', side: 'ru', hex: 'uK4', level: 1 }]);
    expect(r.events.find((e) => e.type === BUILDING_RUBBLE_EVENT)?.payload).toMatchObject({ drm: -1 });
    expect(s.pieces['q']!.loc.kind).toBe('eliminated');
    expect(r.events.find((e) => e.type === 'asl.rubble.falling')?.payload).toMatchObject({ hex: 'uK4', drm: 1, falls: false });
  });

  it('into the next Player Turn: the rubble stays and the T-34 drives out of it; nothing is left over', () => {
    const { engine, s: s0 } = enter('ssh-wood', [1, 2]);
    let s = playTo(engine, s0, 'ge', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ru', 'MPh');
    expect(rubbleAt(engine.env(s), 'uK4')).toMatchObject({ from: 0 });
    expect(s.ext['asl.buildingEntry.pending']).toBeUndefined();
    s = pass(engine, act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state);
    const step = engine.legalActions(s, 'ru').find((a) => a.type === 'move.step');
    expect(step).toBeDefined();
    s = pass(engine, act(engine, s, step as never).state);
    expect(s.pieces['v']!.loc).not.toMatchObject({ hex: 'uK4' });
  });
});

describe('B24.121: falling rubble on vehicles', () => {
  it('a truck is eliminated; a CE T-34 is Stunned and checks for Bog with its own DRM; the woods TB goes', () => {
    // The Two Story House rubbled by the entering T-34 drops its rubble across the hexside the white dr 1 names.
    const probe = bed('two-wood');
    const map = statics(probe.engine.env(probe.state)).map;
    const target = map.neighbors('uK4').find((n) => sideToward(map, 'uK4', n) === hexsideForDr(1))!;
    expect(target).toBeDefined();
    const { r, s } = enter('two-wood', [1, 1, 1, 6, 6, 6], [
      { id: 'x', def: 'ru.T34M43', side: 'ru', hex: target, tags: { vca: 0, ca: 0, ce: true } },
      { id: 't', def: 'ge.opel', side: 'ge', hex: target, tags: { vca: 0 } },
    ]);
    expect(r.events.find((e) => e.type === 'asl.rubble.falling')?.payload).toMatchObject({ falls: true, to: target });
    expect(s.pieces['t']!.loc.kind).toBe('eliminated');
    expect(s.pieces['x']!.tags['stun']).toBeDefined();
    expect(r.events.find((e) => e.type === 'sk3.vehicle.bog' && (e.payload as { vehicle: string }).vehicle === 'x')?.payload).toMatchObject({ why: 'rubble', hex: target, bogged: true });
    const bog = r.events.find((e) => e.type === 'sk3.vehicle.bog' && (e.payload as { vehicle: string }).vehicle === 'x')!.payload as { explain: { id: string }[] };
    expect(bog.explain.map((x) => x.id)).not.toContain('sk3.bog.rubble');
    expect(s.pieces['x']!.tags['bog']).toBeDefined();
    // The entering T-34 sits under no rubble of its own and goes on.
    expect(s.pieces['v']!.loc).toMatchObject({ hex: 'uK4' });
  });
});
