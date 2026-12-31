import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { aslCoreModules } from '../../src';
import { moveState } from '../../src/sk1/movement';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { aspectHit } from '../../src/sk3/toKill';
import { repairIllegal } from '../../src/sk3/vehicleStatus';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Vehicular armament in full ASL beyond the Starter Kit: D3.12 the doubled MP of a TCA change in the MPh (rubble; not on
 * the road of a Woods-Road hex), D3.2 the Target Facing of a same-hex hit by the colored dr, D3.53 vehicle MG FP halved
 * in the AFPh instead of Case B, D3.7 a vehicle's MG/IFE malfunctioning on an Original CC DR of 12 and the AAMG repaired
 * only by a CE crew.
 */

const SK = [...sk2CoreModules, ...sk3CoreModules];
const ASL = [...SK, ...aslCoreModules];
type Terrain = Record<string, { terrain: string; features?: string[] }>;
const t34 = (hex: string, tags: Record<string, string | number | boolean> = {}): PieceSpec => ({ id: 't34', def: 'ru.T34M43', side: 'ru', hex, tags: { vca: 0, ca: 0, ...tags } });
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const validate = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const map = (engine: Engine, s: GameState) => (engine.env(s).statics as { map: { neighbors(h: string): string[]; roadHexside?(a: string, b: string): boolean } }).map;

describe('D3.12: the MP of a TCA change in the MPh', () => {
  const start = (full: boolean, terrain: Terrain, at = 'yM5', vca = 0, roadHexsides: [string, string][] = []) => {
    const { engine, state } = makeEngine({ pieces: [t34(at, { vca, ca: vca })], scenario: RU_VS_GE, extra: full ? ASL : SK, startPhase: 'MPh', terrain: terrain as never, roadHexsides });
    return { engine, s: act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state };
  };

  it('doubled in a rubble hex in full ASL ("or rubble hex", C5.11); the Starter Kit counts only woods and buildings', () => {
    const asl = start(true, { yM5: { terrain: 'rubble-stone' } });
    expect(validate(asl.engine, asl.s, { type: 'vmove.turret', tca: 2 })).toMatch(/rubble.*2 MP/);
    const sk = start(false, { yM5: { terrain: 'rubble-stone' } });
    expect(validate(sk.engine, sk.s, { type: 'vmove.turret', tca: 2 })).toBeNull();
    // Woods double it in both.
    for (const full of [true, false]) {
      const w = start(full, { yM5: { terrain: 'woods' } });
      expect(validate(w.engine, w.s, { type: 'vmove.turret', tca: 2 })).toMatch(/woods or a building/);
    }
  });

  it('not doubled on the road of a Woods-Road hex entered along the road; doubled when it began its move there', () => {
    // The tank in M5 (VCA 0, toward its first neighbour) drives across a road hexside into a Woods-Road hex.
    const probe = makeEngine({ pieces: [t34('yM5')], scenario: RU_VS_GE, extra: ASL, startPhase: 'MPh' });
    const from = 'yM5';
    const to = map(probe.engine, probe.state).neighbors(from)[0]!;
    const vca = 0;
    const terrain: Terrain = { [from]: { terrain: 'open', features: ['road:dirt'] }, [to]: { terrain: 'woods', features: ['road:dirt', 'woods-road'] } };
    const g = start(true, terrain, from, vca, [[from, to]]);
    let s = act(g.engine, g.s, { type: 'vmove.turret', tca: (vca + 1) % 6 }).state;
    s = act(g.engine, s, { type: 'move.step', to }).state;
    while (g.engine.currentDecision(s)?.kind === 'firstFire') s = act(g.engine, s, { type: 'defPass' }).state;
    expect(s.pieces['t34']!.loc).toMatchObject({ hex: to });
    expect(moveState(g.engine.env(s))!.vehicle!.sinceTurret).toBe(1);
    expect(validate(g.engine, s, { type: 'vmove.turret', tca: (vca + 2) % 6 })).toBeNull();
    // Beginning the move in the hex, it is in the woods: two MP first.
    const there = start(true, terrain, to, vca, [[from, to]]);
    expect(validate(there.engine, there.s, { type: 'vmove.turret', tca: (vca + 2) % 6 })).toMatch(/woods or a building/);
  });
});

describe('D3.2: a hit from within the target hex takes its Target Facing from the colored dr', () => {
  it('1-2 Rear, 3-4 Side, 5-6 Front, whatever the VCA', () => {
    for (const vca of [0, 3]) {
      const { engine, state } = makeEngine({ pieces: [t34('yM5', { vca, ca: vca })], scenario: RU_VS_GE, extra: ASL, startPhase: 'PFPh' });
      const env = engine.env(state);
      const facing = (colored: number) => aspectHit(env, 't34', 'yM5', [3, colored], false, undefined, { location: 'hull' }).facing;
      expect([1, 2, 3, 4, 5, 6].map(facing)).toEqual(['rear', 'rear', 'side', 'side', 'front', 'front']);
    }
  });
});

describe('D3.53: a vehicle MG in the AFPh has its FP halved instead of Case B', () => {
  it('the CMG at a squad in the AFPh: ½ Advancing Fire, no To Hit Case B', () => {
    const pieces: PieceSpec[] = [t34('yM8'), { id: 'sq', def: 'ge.467', side: 'ge', hex: 'yM7' }, { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'yA1' }];
    const { engine, state } = makeEngine({ pieces, scenario: RU_VS_GE, extra: ASL, startPhase: 'AFPh', dice: Array(60).fill(4) });
    const fire = engine.legalActions(state, 'ru').find((a) => a.type === 'fire' && JSON.stringify(a['decl']).includes('t34.cmg') && (a['decl'] as { target: string }).target === 'yM7') as Action | undefined;
    expect(fire).toBeDefined();
    const r = act(engine, state, fire!);
    const attack = ev(r, 'sk1.fire.attack')[0]!;
    const fpLabels = ((attack['fpExplain'] as { label?: string }[] | undefined) ?? []).map((n) => n.label);
    expect(fpLabels).toContain('½ Advancing Fire');
    expect(((attack['explain'] as { label?: string }[]) ?? []).map((n) => n.label ?? '').some((l) => /Case B|Bounding/.test(l))).toBe(false);
  });
});

describe('D3.7: a vehicle\'s MG malfunctions on an Original CC DR of 12; an AAMG is repaired only by a CE crew', () => {
  const cc = (full: boolean, dice: number[]) => {
    const pieces: PieceSpec[] = [
      { id: 'b', def: 'ru.447', side: 'ru', hex: 'yM5', tags: { advancedInto: 'yM5' } },
      { id: 'pziv', def: 'ge.pzivf2', side: 'ge', hex: 'yM5', tags: { vca: 3, ca: 3 } },
    ];
    const { engine, state } = makeEngine({ pieces, scenario: RU_VS_GE, extra: full ? ASL : SK, startPhase: 'CCPh', dice });
    let s = state;
    for (let i = 0; i < 10; i++) {
      const d = engine.currentDecision(s);
      if (!d || (d.owner === 'ge' && engine.legalActions(s, 'ge').some((a) => a.type === 'cc.declare' && JSON.stringify(a['attacks']).includes('pziv')))) break;
      const legal = engine.legalActions(s, d.owner);
      const pass = legal.find((a) => a.type === 'cc.chooseHex') ?? legal.find((a) => a.type === 'cc.arranged') ?? legal.find((a) => a.type === 'cc.declare' && JSON.stringify(a['attacks']) === '[]') ?? legal[0];
      if (!pass) break;
      s = act(engine, s, pass).state;
    }
    return { engine, s };
  };

  it('an Original 12 on the panzer\'s CC attack malfunctions the CMG it used (not the BMG, which does not attack in CC)', () => {
    const { engine, s } = cc(true, Array(40).fill(6));
    const r = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['pziv'], targets: ['b'] }] });
    expect(ev(r, 'sk1.cc.attack').find((a) => (a['attack'] as { attackers: string[] }).attackers[0] === 'pziv')).toMatchObject({ dr: 12 });
    expect(r.state.pieces['pziv.cmg']!.tags['malf']).toBe(true);
    expect(r.state.pieces['pziv.bmg']!.tags['malf']).toBeUndefined();
    expect(r.state.pieces['pziv']!.tags['malf']).toBeUndefined();
  });

  it('any other DR leaves it working; the Starter Kit malfunctions it on a CC Original 12 too (SK4 7.8: MGs malfunction on a DR of 12)', () => {
    const other = cc(true, Array(40).fill(5));
    const r = act(other.engine, other.s, { type: 'cc.declare', attacks: [{ attackers: ['pziv'], targets: ['b'] }] });
    expect(r.state.pieces['pziv.cmg']!.tags['malf']).toBeUndefined();
    const sk = cc(false, Array(40).fill(6));
    const r2 = act(sk.engine, sk.s, { type: 'cc.declare', attacks: [{ attackers: ['pziv'], targets: ['b'] }] });
    expect(r2.state.pieces['pziv.cmg']!.tags['malf']).toBe(true);
  });

  it('a malfunctioned AAMG is repaired only while the crew is CE', () => {
    const pieces: PieceSpec[] = [{ id: 'is', def: 'ge.stgiiigl', side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0 } }];
    const { engine, state } = makeEngine({ pieces, scenario: RU_VS_GE, extra: ASL, startPhase: 'RPh' });
    const aamg = Object.values(state.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === 'is' && /aamg/.test(p.id))!;
    expect(aamg).toBeDefined();
    const s = { ...state, pieces: { ...state.pieces, [aamg.id]: { ...aamg, tags: { ...aamg.tags, malf: true } } } };
    expect(repairIllegal(engine.env(s), 'is', aamg.id, 'ge')).toMatch(/Crew Exposed/);
    const ce = { ...s, pieces: { ...s.pieces, is: { ...s.pieces['is']!, tags: { ...s.pieces['is']!.tags, ce: true } } } };
    expect(repairIllegal(engine.env(ce), 'is', aamg.id, 'ge')).toBeNull();
  });
});
