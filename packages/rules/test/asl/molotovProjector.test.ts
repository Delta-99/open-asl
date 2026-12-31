import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { MOLP_ELEVATION, MOLP_FIRST, MOLP_NO_LEADERSHIP, MOLP_PAIR_NO_DIRECT, aslConcealmentModules, aslCoreModules, piecesModule, shotOutlook, turnModule, type CounterDef, type HexTerrainSpec, type OrdnanceShot, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The Russian Molotov Projector (ASLRB C13.5-C13.59): a crewed LATW SW, TH 10/9/8/6/4 at 0-4 hexes, B11, X12. Board u: K5 a
 * stone building with two upper levels; L5 woods (Burnable). Russian crew or two Russian SMC fire it without penalty, a squad
 * or a lone leader non-qualified (+2); no leader directs it; it fires first in the PFPh; never at more elevation difference
 * than range. An AFV hit: MOL To Kill 6 (+1 OT, +1 rear, x2 CH), with a 4 FP Collateral Attack on a CE crew. Infantry: 4 FP.
 * A hit places Dispersed Smoke and, on a colored dr 1, a Flame; an Original 12 removes it and Flames its own Location.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules, ...aslConcealmentModules];
const COUNTERS: Record<string, CounterDef> = {
  'ru.MOLP': { id: 'ru.MOLP', nationality: 'ru', kind: 'sw', type: 'MOLP', fp: 4, range: 4, pp: 2, x: 12, b: 11, repair: 1, removeOnRepair6: true, latw: { th: [10, 9, 8, 6, 4] } } as CounterDef,
  'ge.opel': { id: 'ge.opel', nationality: 'ge', name: 'Opel 6700', kind: 'vehicle', tracked: false, movementType: 'truck', mp: 28, groundPressure: 'normal', unarmored: true, af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'normal', mg: {}, cs: 8, csPassengersOnly: true, ceDrm: 0, crewMorale: 7, cvp: 0, pp: 21, tow: 7 } as CounterDef,
  'ru.228c': { id: 'ru.228c', nationality: 'ru', kind: 'crew', quality: 'E', fp: 2, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef,
};
const TERRAIN: Record<string, HexTerrainSpec> = {
  uK5: { terrain: 'building-stone', buildingId: 'u-T1', building: { upper: 2, stairwell: 'inherent' }, obstacleHeight: 2.5 },
  uL5: { terrain: 'woods' },
  uK3: { terrain: 'woods' },
};
const RU_GE: Partial<ScenarioDef> = { firstSide: 'ru', date: 'June 1942', month: 6, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const far: PieceSpec[] = [{ id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uA1' }];
const bed = (pieces: PieceSpec[], dice: number[] = [], phase = 'PFPh') => makeEngine({ board: 'u', terrain: TERRAIN, scenario: RU_GE, modules: ASL, startPhase: phase, pieces: [...pieces, ...far], counters: COUNTERS, dice });
const crew = (hex: string, level = 0, def = 'ru.228c'): PieceSpec[] => [
  { id: 'c', def, side: 'ru', hex, level },
  { id: 'm', def: 'ru.MOLP', side: 'ru', heldBy: 'c' },
];
const illegal = (engine: Engine, s: GameState, shot: OrdnanceShot) => engine.env(s).query('ordnance.illegal', { shot, mode: 'prep', side: 'ru' } as never, null);
const evs = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const pz = (hex: string, tags: Record<string, string | number | boolean> = {}): PieceSpec => ({ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex, tags: { vca: 3, ca: 3, ...tags } });

describe('C13.51 who fires the MOL-Projector, and when', () => {
  it('a Russian crew without penalty; a squad non-qualified (+2); no leader directs it', () => {
    const c = bed([...crew('uL6'), { id: 'e', def: 'ge.467', side: 'ge', hex: 'uL4' }, { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uL6' }]);
    const shot: OrdnanceShot = { weapon: 'm', target: 'uL4', targetType: 'ITT' };
    const o = shotOutlook(c.engine.env(c.state), shot, 'prep', 'ru');
    expect(o.illegal).toBeNull();
    expect(o.parts.join(' ')).not.toMatch(/Non-Qualified/);
    expect(illegal(c.engine, c.state, { ...shot, director: 'l' })).toBe(MOLP_NO_LEADERSHIP);
    const sq = bed([...crew('uL6', 0, 'ru.447'), { id: 'e', def: 'ge.467', side: 'ge', hex: 'uL4' }]);
    expect(shotOutlook(sq.engine.env(sq.state), shot, 'prep', 'ru').parts.join(' ')).toMatch(/Non-Qualified/);
  });

  it('a lone Russian leader may fire it, non-qualified', () => {
    const l = bed([...crew('uL6', 0, 'ru.L91'), { id: 'e', def: 'ge.467', side: 'ge', hex: 'uL4' }]);
    const o = shotOutlook(l.engine.env(l.state), { weapon: 'm', target: 'uL4', targetType: 'ITT' }, 'prep', 'ru');
    expect(o.illegal).toBeNull();
    expect(o.parts.join(' ')).toMatch(/Non-Qualified/);
  });

  it('never at a target whose elevation differs by more than the range; first in the PFPh before other non-SMOKE fire', () => {
    const up = bed([...crew('uK5', 2), { id: 'e', def: 'ge.467', side: 'ge', hex: 'uK6' }]);
    expect(illegal(up.engine, up.state, { weapon: 'm', target: 'uK6', targetType: 'ITT' })).toBe(MOLP_ELEVATION);
    const after = bed([...crew('uL6'), { id: 'e', def: 'ge.467', side: 'ge', hex: 'uL4' }, { id: 'o', def: 'ru.447', side: 'ru', hex: 'uM6', tags: { fire: 'prep', firedNonSmoke: true } }]);
    expect(illegal(after.engine, after.state, { weapon: 'm', target: 'uL4', targetType: 'ITT' })).toBe(MOLP_FIRST);
  });
});

describe('C13.51 "as per 12.21": two Russian SMC fire it without penalty and direct no other fire that Player Turn', () => {
  it('both are marked; neither directs fire after it; the mark is gone in the next Player Turn', () => {
    const pieces: PieceSpec[] = [
      { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uL6' },
      { id: 'l2', def: 'ru.L81', side: 'ru', hex: 'uL6' },
      { id: 'm', def: 'ru.MOLP', side: 'ru', heldBy: 'l' },
      { id: 'q', def: 'ru.447', side: 'ru', hex: 'uL6' },
      { id: 'e', def: 'ge.467', side: 'ge', hex: 'uL4' },
    ];
    const { engine, state } = bed(pieces, [6, 5, ...new Array(300).fill(4)]);
    const shot: OrdnanceShot = { weapon: 'm', target: 'uL4', targetType: 'ITT', helper: 'l2' };
    expect(shotOutlook(engine.env(state), shot, 'prep', 'ru').parts.join(' ')).not.toMatch(/Non-Qualified/);
    const r = act(engine, state, { type: 'fire.ordnance', shot });
    expect([r.state.pieces['l']!.tags['rclPair'], r.state.pieces['l2']!.tags['rclPair']]).toEqual(['m', 'm']);
    // Later that Player Turn (a fresh phase: the same SMC, marked as the shot left him) neither directs.
    const later = bed([{ id: 'l2', def: 'ru.L81', side: 'ru', hex: 'uL6', tags: { rclPair: 'm' } }, { id: 'm', def: 'ru.MOLP', side: 'ru', heldBy: 'l2' }, { id: 'q', def: 'ru.447', side: 'ru', hex: 'uL6' }, { id: 'e', def: 'ge.467', side: 'ge', hex: 'uL4' }], [], 'AFPh');
    expect(later.engine.env(later.state).query('fire.illegal', { decl: { units: ['q'], sw: [], target: 'uL4', directors: ['l2'] }, mode: 'advancing', side: 'ru' } as never, null)).toBe(MOLP_PAIR_NO_DIRECT);
    // A lone leader firing it (non-qualified) is no pair: nothing marked.
    const lone = bed([...crew('uL6', 0, 'ru.L91'), { id: 'e', def: 'ge.467', side: 'ge', hex: 'uL4' }], [6, 5]);
    expect(act(lone.engine, lone.state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'uL4', targetType: 'ITT' } }).state.pieces['c']!.tags['rclPair']).toBeUndefined();
    let s = r.state;
    for (let i = 0; i < 400 && !(s.attacker === 'ge' && s.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(s)!;
      const l = engine.legalActions(s, d.owner);
      const a = ['defPass', 'move.end', 'endPhase', 'rally.done', 'rout.volBreakDone', 'advance.done', 'cc.arranged', 'cc.announced'].map((t) => l.find((x) => x.type === t)).find(Boolean) ?? l[0]!;
      s = act(engine, s, a).state;
    }
    expect(s.attacker).toBe('ge');
    expect([s.pieces['l']!.tags['rclPair'], s.pieces['l2']!.tags['rclPair']]).toEqual([undefined, undefined]);
  });
});

describe('C13.54-C13.58 what a hit does', () => {
  it('an AFV: MOL To Kill 6 (+1 rear) on its own DR; a DR below it a burning wreck; Dispersed Smoke in its hex', () => {
    // TH DR 2+3 = 5 ≤ 9 at one hex: a hit, colored 3 (no Flame); To Kill DR 2+2 = 4 ≤ 6.
    const { engine, state } = bed([...crew('uL6'), pz('uL5')], [2, 3, 2, 2]);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'uL5', targetType: 'VTT' } });
    const tk = evs(r, 'sk3.toKill')[0]!;
    expect(tk).toMatchObject({ ammo: 'MOL', tk: 6, result: 'kill' });
    expect(r.state.hexMarkers['uL5']?.['smoke58']).toBe('smoke.d@ru');
    expect(evs(r, 'asl.fire.flame')).toHaveLength(0);
  });

  it('a CE crew of an AFV not destroyed takes the 4 FP Collateral Attack on the To Kill DR', () => {
    const { engine, state } = bed([...crew('uL6'), pz('uL5', { ce: true })], [2, 3, 6, 5]);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'uL5', targetType: 'VTT' } });
    expect(evs(r, 'sk3.toKill')[0]).toMatchObject({ result: 'none' });
    expect(evs(r, 'sk3.collateral')[0]).toMatchObject({ weapon: 'm', target: 'pz', column: 4, drm: 2 });
  });

  it('C13.55: an unarmored vehicle on the ★ Vehicle line with Kill 9: an IFT DR of 9 immobilizes it, 8 eliminates it, ≤ 4 burns it; a CH Kill 18', () => {
    const truck: PieceSpec = { id: 't', def: 'ge.opel', side: 'ge', hex: 'uL5', tags: { vca: 3 } };
    const fire = (dice: number[]) => {
      const { engine, state } = bed([...crew('uL6'), truck], dice);
      return act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'uL5', targetType: 'VTT' } });
    };
    // TH 2+3 hits (no CH); the IFT DR follows. No MOL To Kill DR as vs an AFV.
    const imm = fire([2, 3, 4, 5]);
    expect(evs(imm, 'asl.truck.vehicleLine')[0]).toMatchObject({ vehicle: 't', kill: 9, dr: 9, effect: 'immobilized', weapon: 'm' });
    expect(evs(imm, 'sk3.toKill')).toHaveLength(0);
    // Not eliminated: its crew takes the 4 FP Specific Collateral Attack on the same DR (D.8A). Then, Immobilized, unarmed
    // and unarmored with nothing aboard, it flips to its wreck (D8.1).
    expect(evs(imm, 'asl.truck.collateral')[0]).toMatchObject({ kind: 'specific', column: 4, dr: 9 });
    expect(imm.state.pieces['t']!.tags['immob']).toBeTruthy();
    expect(imm.state.pieces['t']!.tags['wreck']).toBe(true);
    expect(fire([2, 3, 4, 4]).state.pieces['t']!.tags['wreck']).toBe(true);
    expect(evs(fire([2, 3, 2, 2]), 'asl.truck.vehicleLine')[0]).toMatchObject({ effect: 'burning' });
    // An Original 2 To Hit DR is a CH: Kill 18, a DR of 11 eliminates it.
    expect(evs(fire([1, 1, 5, 6]), 'asl.truck.vehicleLine')[0]).toMatchObject({ kill: 18, dr: 11, effect: 'wreck' });
  });

  it('Infantry: a 4 FP attack; a colored dr 1 kindles a Flame in Burnable Terrain', () => {
    const { engine, state } = bed([...crew('uL6'), { id: 'e', def: 'ge.467', side: 'ge', hex: 'uL5' }], [3, 1, 5, 5]);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'uL5', targetType: 'ITT' } });
    expect(evs(r, 'sk2.ordnance.shot')[0]).toMatchObject({ outcome: 'hit' });
    expect(evs(r, 'asl.fire.flame')[0]).toMatchObject({ loc: 'uL5' });
    expect(r.state.hexMarkers['uL5']?.['smoke58']).toBe('smoke.d@ru');
  });

  it('an Original 11 malfunctions it; an Original 12 removes it and Flames its own Burnable Location', () => {
    const b = bed([...crew('uK3'), { id: 'e', def: 'ge.467', side: 'ge', hex: 'uK2' }], [5, 6]);
    const r = act(b.engine, b.state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'uK2', targetType: 'ITT' } });
    expect(r.state.pieces['m']?.loc.kind).not.toBe('eliminated');
    expect(r.state.pieces['m']?.tags['malf']).toBe(true);
    const x = bed([...crew('uK3'), { id: 'e', def: 'ge.467', side: 'ge', hex: 'uK2' }], [6, 6]);
    const r2 = act(x.engine, x.state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'uK2', targetType: 'ITT' } });
    expect(r2.state.pieces['m']?.loc.kind ?? 'eliminated').toBe('eliminated');
    expect(evs(r2, 'asl.fire.flame')[0]).toMatchObject({ loc: 'uK3' });
  });
});

describe('Across turns: a MOL-Projector hit played into the next Player Turn', () => {
  it('its Dispersed Smoke is gone when the Russians\' next PFPh begins, and the crew fires it again', () => {
    const { engine, state } = bed([...crew('uL6'), { id: 'e', def: 'ge.467', side: 'ge', hex: 'uL5' }], [2, 3, 6, 6, ...new Array(300).fill(4)]);
    let s = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'uL5', targetType: 'ITT' } }).state;
    expect(s.hexMarkers['uL5']?.['smoke58']).toBe('smoke.d@ru');
    for (let i = 0; i < 400 && !(s.attacker === 'ru' && s.phase === 'PFPh' && s.turn === 2); i++) {
      const d = engine.currentDecision(s)!;
      const l = engine.legalActions(s, d.owner);
      const a = ['defPass', 'move.end', 'endPhase', 'rally.done', 'rout.volBreakDone', 'advance.done', 'cc.arranged', 'cc.announced'].map((t) => l.find((x) => x.type === t)).find(Boolean) ?? l[0]!;
      s = act(engine, s, a).state;
    }
    expect(s.phase).toBe('PFPh');
    expect(s.hexMarkers['uL5']?.['smoke58'] ?? null).toBeNull();
    if (s.pieces['e']?.loc.kind === 'hex') expect(illegal(engine, s, { weapon: 'm', target: s.pieces['e'].loc.hex, targetType: 'ITT' })).toBeNull();
    expect(s.pieces['m']!.tags['fire']).toBeUndefined();
  });
});
