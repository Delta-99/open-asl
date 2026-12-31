import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { aslCoreModules, inCoveredArc, piecesModule, playerTurnLeftovers, turnModule, vehicleFtDefs, vehicleMgDefs, vehicleVpParts } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, testMap, type PieceSpec } from '../fixtures';

/*
 * The vehicular FT (ASLRB D1.8, D3.6, D3.31, D2.42, A22), full ASL: a PzKpfw III(Fl)-like flame tank whose MA is a turret FT of
 * 30 FP, X11 (German Vehicle Note 17), and a bow-FT variant with an underscored (Normal Range 2) FP.
 */
const FL: VehicleDef = {
  id: 'ge.testFl', name: 'PzKpfw III(Fl)', nationality: 'ge', kind: 'vehicle', tracked: true, mp: 16, groundPressure: 'normal',
  af: { hull: { front: 6, side: 3, rear: 3 }, turret: { front: 6, side: 3, rear: 3 } }, turret: 'T', targetSize: 'normal',
  mg: { bmg: 2, cmg: 2 }, ft: { mount: 'T', fp: 30, range: 1, x: 11, ma: true }, ceDrm: 2, crewMorale: 8, cvp: 0,
};
const BOW: VehicleDef = { ...FL, id: 'ge.testBowFt', name: 'Bow FT', turret: 'NT', mg: { cmg: 2 }, ft: { mount: 'B', fp: 24, range: 2, x: 12 } };
const counters: Record<string, CounterDef> = Object.fromEntries(
  [FL, BOW, ...vehicleMgDefs(FL), ...vehicleMgDefs(BOW), ...vehicleFtDefs(FL), ...vehicleFtDefs(BOW)].map((d) => [d.id, d]),
);

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const SIDES = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const AT = 'yM5';
const map = testMap();
const at = (n: number) => [...map.hexes()].filter((h) => map.distance(AT, h.id) === n).map((h) => h.id).sort();
const inArc = (spine: number, h: string) => inCoveredArc(map.hex(AT)!.cube, spine, map.hex(h)!.cube);
const only0 = (h: string) => inArc(0, h) && !inArc(2, h) && !inArc(3, h) && !inArc(4, h);
const ADJ = at(1).find(only0)!;
const TWO = at(2).find(only0)!;
const THREE = at(3).find(only0)!;
const FOUR = at(4).find(only0)!;
const NEXT = at(2).find((h) => only0(h) && map.distance(ADJ, h) === 1)!;
const BEHIND = at(1).find((h) => inArc(3, h) && !inArc(0, h) && !inArc(1, h) && !inArc(5, h))!;

const tank = (def = 'ge.testFl', tags: Record<string, unknown> = {}): PieceSpec => ({ id: 'f', def, side: 'ge', hex: AT, tags: { vca: 0, ca: 0, ...tags } });
const squad = (id: string, hex: string): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex });
const game = (pieces: PieceSpec[], asl = true, dice: number[] = Array(400).fill(4), startPhase = 'PFPh') => makeEngine({ pieces, scenario: SIDES as never, modules: asl ? ASL : SK, counters, startPhase, dice });
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const passDff = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const fire = (sw: string[], target: string, more: object = {}) => ({ type: 'fire', decl: { units: [], sw, target, ...more } });
const attackOf = (events: { type: string; payload: unknown }[]) => events.find((e) => e.type === 'sk1.fire.attack')!.payload as { fp: number; drm: number; explain: { label?: string }[] };

describe('ASLRB D1.8, D3.6 vehicular FT (full ASL)', () => {
  it('the test geometry exists', () => expect([ADJ, TWO, THREE, FOUR, BEHIND].every(Boolean)).toBe(true));

  it('comes with its vehicle as a fixed FT of its own; the Starter Kit has none', () => {
    const { engine, state } = game([tank()]);
    expect(state.pieces['f.ft']).toMatchObject({ defId: 'ge.testFl.ft', loc: { kind: 'held', by: 'f' } });
    expect((engine.env(state).statics as { counters: Record<string, CounterDef> }).counters['ge.testFl.ft']).toMatchObject({ kind: 'sw', type: 'FT', fp: 30, x: 11, fixed: true });
    expect(game([tank()], false).state.pieces['f.ft']).toBeUndefined();
  });

  it('fires alone at an adjacent Infantry hex in its TCA with its printed FP, never doubled for PBF (A22.1)', () => {
    const { engine, state } = game([tank(), squad('r', ADJ)]);
    const legal = engine.legalActions(state, 'ge').filter((a) => a.type === 'fire').map((a) => (a as unknown as { decl: { sw: string[]; target: string } }).decl);
    expect(legal.some((d) => d.sw.length === 1 && d.sw[0] === 'f.ft' && d.target === ADJ)).toBe(true);
    const r = act(engine, state, fire(['f.ft'], ADJ));
    expect(attackOf(r.events).fp).toBe(30);
  });

  it('A22.31: combines with nothing, not even its own vehicle’s MGs', () => {
    const { engine, state } = game([tank(), squad('r', ADJ)]);
    expect(refusal(engine, state, fire(['f.ft', 'f.cmg'], ADJ))).toMatch(/A FT may not combine|A22\.31/);
  });

  it('a turret FT turns the turret to fire behind it, paying Case A on the IFT (D3.6)', () => {
    const { engine, state } = game([tank(), squad('r', BEHIND)]);
    expect(refusal(engine, state, fire(['f.ft'], BEHIND))).toMatch(/Covered Arc|TCA|turret/i);
    const r = act(engine, state, fire(['f.ft'], BEHIND, { tca: 3 }));
    expect(attackOf(r.events).drm).toBeGreaterThan(0);
    expect(r.state.pieces['f']!.tags['ca']).toBe(3);
    expect(r.state.pieces['f']!.tags['vca']).toBe(0);
  });

  it('A22.1/A22.32: a Normal Range 2 FT fires full FP at 2 hexes, half at 3, and never at 4', () => {
    const { engine, state } = game([tank('ge.testBowFt'), squad('a', TWO), squad('b', THREE), squad('c', FOUR)]);
    expect(attackOf(act(engine, state, fire(['f.ft'], TWO)).events).fp).toBe(24);
    expect(attackOf(act(engine, state, fire(['f.ft'], THREE)).events).fp).toBe(12);
    expect(refusal(engine, state, fire(['f.ft'], FOUR))).toMatch(/one hex beyond its Normal Range of 2/);
  });

  it('D2.42: halved from a vehicle in Motion, as the DEFENDER fires in the DFPh', () => {
    const { engine, state } = makeEngine({ pieces: [tank('ge.testFl', { motion: true }), squad('r', ADJ)], scenario: { ...SIDES, firstSide: 'ru' } as never, modules: ASL, counters, startPhase: 'DFPh', dice: Array(400).fill(4) });
    const r = act(engine, state, fire(['f.ft'], ADJ));
    expect(attackOf(r.events).fp).toBe(15);
  });

  it('D3.31: in its MPh it fires Bounding First Fire unhalved once stopped (EXC: FT), halved while Non-Stopped (D2.42)', () => {
    const run = (stop: boolean) => {
      const { engine, state } = game([tank(), squad('r', NEXT)], true, Array(400).fill(5), 'MPh');
      let s = passDff(engine, act(engine, state, { type: 'vmove.start', vehicle: 'f' }).state);
      s = passDff(engine, act(engine, s, { type: 'move.step', to: ADJ }).state);
      if (stop) s = passDff(engine, act(engine, s, { type: 'vmove.stop' }).state);
      expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.bffMg' && (a as unknown as { decl: { sw: string[] } }).decl.sw.join() === 'f.ft')).toBe(true);
      return attackOf(act(engine, s, { type: 'vmove.bffMg', decl: { units: [], sw: ['f.ft'], target: NEXT } }).events).fp;
    };
    expect(run(true)).toBe(30);
    expect(run(false)).toBe(15);
  });

  it('C7.344: predesignating an AFV, the FT makes a To Kill DR, +2 from a firer in Motion', () => {
    const tk = (motion: boolean) => {
      const { engine, state } = makeEngine({ pieces: [tank('ge.testFl', motion ? { motion: true } : {}), { id: 'e', def: 'ge.testBowFt', side: 'ru', hex: ADJ, tags: { vca: 3, ca: 3 } }], scenario: { ...SIDES, firstSide: 'ru' } as never, modules: ASL, counters, startPhase: 'DFPh', dice: Array(400).fill(4) });
      const r = act(engine, state, fire(['f.ft'], ADJ, { vsVehicle: 'e' }));
      return r.events.find((e) => e.type === 'sk3.toKill')?.payload as { weapon: string; drm?: number } | undefined;
    };
    expect(tk(false)).toMatchObject({ weapon: 'f.ft' });
    expect((tk(true)!.drm ?? 0) - (tk(false)!.drm ?? 0)).toBe(2);
  });

  it('C7.344: +2 To Kill from a Non-Stopped firer in its own MPh, before any Motion counter (ASLRB D2.4)', () => {
    const tk = (stop: boolean) => {
      const { engine, state } = makeEngine({ pieces: [tank(), { id: 'e', def: 'ge.testBowFt', side: 'ru', hex: NEXT, tags: { vca: 3, ca: 3 } }], scenario: SIDES as never, modules: ASL, counters, startPhase: 'MPh', dice: Array(400).fill(5) });
      let s = passDff(engine, act(engine, state, { type: 'vmove.start', vehicle: 'f' }).state);
      s = passDff(engine, act(engine, s, { type: 'move.step', to: ADJ }).state);
      if (stop) s = passDff(engine, act(engine, s, { type: 'vmove.stop' }).state);
      const r = act(engine, s, { type: 'vmove.bffMg', decl: { units: [], sw: ['f.ft'], target: NEXT, vsVehicle: 'e' } });
      return (r.events.find((e) => e.type === 'sk3.toKill')!.payload as { drm?: number }).drm ?? 0;
    };
    expect(tk(false) - tk(true)).toBe(2);
  });

  it('C7.344: turning to fire at an AFV behind it turns the turret and adds Case A to the To Kill DR', () => {
    const { engine, state } = makeEngine({ pieces: [tank(), { id: 'e', def: 'ge.testBowFt', side: 'ru', hex: BEHIND, tags: { vca: 0, ca: 0 } }], scenario: { ...SIDES, firstSide: 'ru' } as never, modules: ASL, counters, startPhase: 'DFPh', dice: Array(400).fill(4) });
    const straight = makeEngine({ pieces: [tank('ge.testFl', { ca: 3 }), { id: 'e', def: 'ge.testBowFt', side: 'ru', hex: BEHIND, tags: { vca: 0, ca: 0 } }], scenario: { ...SIDES, firstSide: 'ru' } as never, modules: ASL, counters, startPhase: 'DFPh', dice: Array(400).fill(4) });
    const r = act(engine, state, fire(['f.ft'], BEHIND, { vsVehicle: 'e', tca: 3 }));
    const r0 = act(straight.engine, straight.state, fire(['f.ft'], BEHIND, { vsVehicle: 'e' }));
    expect(r.state.pieces['f']!.tags['ca']).toBe(3);
    const drm = (x: typeof r) => (x.events.find((e) => e.type === 'sk3.toKill')!.payload as { drm?: number }).drm ?? 0;
    expect(drm(r) - drm(r0)).toBeGreaterThan(0);
    // The Case A record is gone once the attack is resolved.
    expect(r.state.pieces['f.ft']!.tags['ftCaseA']).toBeUndefined();
  });

  it('A22.4: the vehicle’s own FT gives no -1 DRM against it', () => {
    const { engine, state } = game([tank()]);
    expect(engine.env(state).query('fire.unitDrm', { unit: 'f', attack: { mode: 'prep', target: AT, parts: [] } } as never, 0)).toBe(0);
  });

  it('D3.7: reaching its X# disables it for good; an MA FT disabled Recalls the vehicle', () => {
    const { engine, state } = game([tank(), squad('r', ADJ)], true, [6, 5, ...Array(300).fill(4)]);
    const r = act(engine, state, fire(['f.ft'], ADJ));
    expect(r.state.pieces['f.ft']).toBeDefined();
    expect(r.state.pieces['f.ft']!.tags['mgDisabled']).toBe(true);
    expect(r.state.pieces['f']!.tags['recall']).toBe(true);
    expect(refusal(engine, r.state, fire(['f.ft'], ADJ))).not.toBeNull();
  });

  it('into the next Player Turn: its fire marker is gone and it fires again', () => {
    const { engine, state } = game([tank(), squad('r', TWO)], true, Array(600).fill(5));
    // Two hexes off: Long Range, 15 FP.
    const r = act(engine, state, fire(['f.ft'], TWO));
    expect(attackOf(r.events).fp).toBe(15);
    const theirs = playTo(engine, r.state, 'ru', 'RPh');
    expect(playerTurnLeftovers(theirs)).toEqual([]);
    expect(theirs.pieces['f.ft']!.tags['fire']).toBeUndefined();
    expect(theirs.pieces['f']!.tags['ftDcUsed']).toBeUndefined();
    const ours = playTo(engine, theirs, 'ge', 'PFPh');
    expect(ours.turn).toBe(2);
    if (ours.pieces['r'] && ours.pieces['r'].loc.kind === 'hex') expect(refusal(engine, ours, fire(['f.ft'], TWO))).toBeNull();
  });
});

describe('ASLRB D1.3, A26.212: a FT that is the MA counts as the MA for VP', () => {
  it('one VP for the working FT MA (1 + MA 1 + AF 2 + crew 2 = 6); none once its X# has disabled it', () => {
    const { engine, state } = game([tank()]);
    const env = engine.env(state);
    expect(vehicleVpParts(env, state.pieces['f']!, FL)).toEqual({ base: 1, ma: 1, af: 2, crew: 2 });
    expect(env.query('vp.casualty', { unit: 'f' }, 0)).toBe(6);
    const s: typeof state = { ...state, pieces: { ...state.pieces, 'f.ft': { ...state.pieces['f.ft']!, tags: { ...state.pieces['f.ft']!.tags, mgDisabled: true } } } };
    expect(vehicleVpParts(engine.env(s), s.pieces['f']!, FL).ma).toBe(0);
    // A bow FT that is not the MA adds nothing as one.
    const bow = game([tank('ge.testBowFt')]);
    expect(vehicleVpParts(bow.engine.env(bow.state), bow.state.pieces['f']!, BOW).ma).toBe(0);
  });
});
