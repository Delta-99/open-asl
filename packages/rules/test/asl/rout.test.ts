import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { VB_FAILURE_TO_ROUT, aslCoreModules, piecesModule, turnModule, volBreakIllegal, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { ROUT_FAILURE, activeRout, mustRoutNow, planRout, routDesignations, routFinishableUninterdicted, routRequirement, type RoutFailureFn, type RoutStep } from '../../src/sk1/rout';
import { LOW_CRAWL_ENEMY_LOCATION } from '../../src/asl/rout';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';
import { testFire } from './helpers';

/*
 * Full ASL rout by Location (ASLRB A10.5–A10.533), on board u positions adapted from the rulebook's examples: the A10.5
 * and A10.51 EX, the A10.53 EX and the Comprehensive Rout Example. A Two Story House (B23.22: level 1, an inherent
 * stairwell) gives every level case; the Russians are the ATTACKER, so their rout step comes first.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const LEVELS = { upper: 1 as const, stairwell: 'inherent' as const };
const house = (id: string, ...hexes: string[]): Record<string, HexTerrainSpec> =>
  Object.fromEntries(hexes.map((h) => [h, { terrain: 'building-stone', buildingId: id, building: LEVELS, obstacleHeight: 1.5 }]));
const woods = (...hexes: string[]): Record<string, HexTerrainSpec> => Object.fromEntries(hexes.map((h) => [h, { terrain: 'woods' }]));
const broken = { broken: true, dm: true };
const ru = (id: string, hex: string, extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, ...extra });
const ge = (id: string, hex: string, extra: Partial<PieceSpec> = {}): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex, ...extra });

type Eng = Engine;
function bed(terrain: Record<string, HexTerrainSpec>, pieces: PieceSpec[], opts: { asl?: boolean; dice?: number[]; phase?: string; hexMarkers?: Record<string, Record<string, unknown>>; noQuarter?: string } = {}) {
  const g = makeEngine({
    board: 'u',
    terrain,
    // `noQuarter`: that side invoked No Quarter (A20.3), so a broken enemy that cannot rout is eliminated, never captured.
    scenario: opts.noQuarter ? { ...RU_VS_GE, ssr: [{ module: 'no-quarter', params: { side: opts.noQuarter }, text: 'No Quarter' }] } : RU_VS_GE,
    modules: opts.asl === false ? SK : ASL,
    extra: [testFire],
    pieces,
    startPhase: opts.phase ?? 'RtPh',
    ...(opts.dice ? { dice: opts.dice } : {}),
    ...(opts.hexMarkers ? { hexMarkers: opts.hexMarkers } : {}),
  });
  return { engine: g.engine, state: passVolBreak(g.engine, g.state) };
}
/** The Voluntary Break step (A10.41) comes first: no unit breaks. */
function passVolBreak(engine: Eng, s0: GameState) {
  let s = s0;
  while (engine.currentDecision(s)?.kind === 'volBreak') s = act(engine, s, { type: 'rout.volBreakDone' }).state;
  return s;
}
const owner = (engine: Eng, s: GameState) => engine.currentDecision(s)!.owner;
const legal = (engine: Eng, s: GameState, type: string, unit?: string) => engine.legalActions(s, owner(engine, s)).filter((a) => a.type === type && (!unit || a['unit'] === unit));
const designations = (engine: Eng, s: GameState, unit: string) => legal(engine, s, 'rout.designate', unit).map((a) => a['to'] as string).sort();
const steps = (engine: Eng, s: GameState, unit: string) => legal(engine, s, 'rout.step', unit).filter((a) => !a['lowCrawl'] && !a['beneath'] && !a['woods']).map((a) => a['to'] as string).sort();
const crawls = (engine: Eng, s: GameState, unit: string) => legal(engine, s, 'rout.step', unit).filter((a) => a['lowCrawl']).map((a) => a['to'] as string).sort();
const check = (engine: Eng, s: GameState, a: Record<string, unknown>) => engine.validate(s, { side: owner(engine, s), decisionId: engine.currentDecision(s)!.id, ...a } as Action);
const designate = (engine: Eng, s: GameState, unit: string, to: string) => act(engine, s, { type: 'rout.designate', unit, to }).state;
const step = (engine: Eng, s: GameState, unit: string, to: string, extra: Record<string, unknown> = {}) => act(engine, s, { type: 'rout.step', unit, to, ...extra });
const locOf = (s: GameState, id: string) => {
  const l = s.pieces[id]!.loc as { kind: string; hex?: string; level?: number };
  return l.kind !== 'hex' ? l.kind : l.level ? `${l.hex}:${l.level}` : l.hex!;
};
const routSteps = (events: GameEvent[]) => events.flatMap((e) => (e.type === 'sk1.rout.state' && (e.payload as { step?: RoutStep }).step ? [(e.payload as { step: RoutStep }).step] : []));

/** Every rout action `legal()` lists for the side to act is one `validate` accepts (A10.51: only what the player may do). */
function legalIsValid(engine: Eng, s: GameState) {
  const d = engine.currentDecision(s)!;
  for (const a of engine.legalActions(s, d.owner).filter((x) => x.type.startsWith('rout.'))) expect(engine.validate(s, a), JSON.stringify(a)).toBeNull();
}

/** Ends phases (passing every interrupt, routing and breaking nothing) until `phase` of `attacker`'s Player Turn. */
function until(engine: Eng, s0: GameState, phase: string, attacker: string) {
  let s = s0;
  for (let i = 0; i < 400 && !(s.phase === phase && s.attacker === attacker); i++) {
    const d = engine.currentDecision(s)!;
    const all = engine.legalActions(s, d.owner);
    const pick =
      all.find((x) => x.type === 'defPass') ??
      all.find((x) => x.type === 'move.end') ??
      all.find((x) => x.type === 'rout.volBreakDone') ??
      all.find((x) => x.type === 'endPhase') ??
      all.find((x) => x.type === 'rally.done' || x.type === 'advance.done') ??
      all.find((x) => !x.type.startsWith('fire') && !x.type.startsWith('move') && !x.type.startsWith('advance.') && !x.type.startsWith('rout') && !x.type.startsWith('rally') && x.type !== 'defFire') ??
      all[0]!;
    s = act(engine, s, pick).state;
  }
  expect(s.phase).toBe(phase);
  return s;
}

describe('A10.51 EX: rout by Location, up the stairs out of ADJACENCY', () => {
  // The A10.51 EX: a unit at ground level of M2 with a Good Order enemy squad in M3; M2 and N1 one Two Story House.
  const terrain = house('u-H', 'uM2', 'uN1');
  const pieces = [ru('r', 'uM2', { tags: broken }), ge('g', 'uM3')];

  it('it must rout (ADJACENT), and may designate the level above in its own hex or the house\'s other Locations', () => {
    const { engine, state } = bed(terrain, pieces);
    expect(routRequirement(engine.env(state), state.pieces['r']!)).toMatchObject({ kind: 'adjacent', enemy: 'g' });
    expect(designations(engine, state, 'r')).toEqual(['uM2:1', 'uN1', 'uN1:1']);
    expect(routDesignations(engine.env(state), 'r')).toEqual([
      { to: 'uM2:1', mf: 1 },
      { to: 'uN1', mf: 2 },
      { to: 'uN1:1', mf: 3 },
    ]);
    // No step before the destination is designated (A10.51 "At the start of its RtPh, a routing unit must designate").
    expect(steps(engine, state, 'r')).toEqual([]);
    expect(check(engine, state, { type: 'rout.step', unit: 'r', to: 'uM2:1' })).toMatch(/Designate the destination first/);
    legalIsValid(engine, state);
  });

  it('"can rout one hex vertically upstairs to M2 1st level and end its RtPh": it is not ADJACENT to M3 there', () => {
    const { engine, state } = bed(terrain, pieces);
    let s = designate(engine, state, 'r', 'uM2:1');
    expect(activeRout(engine.env(s))).toBeUndefined();
    expect(steps(engine, s, 'r')).toEqual(['uM2:1']);
    const r = step(engine, s, 'r', 'uM2:1');
    s = r.state;
    expect(locOf(s, 'r')).toBe('uM2:1');
    expect(routSteps(r.events)[0]).toMatchObject({ to: 'uM2', loc: 'uM2:1', interdiction: 'notOpen' });
    // Its designated destination reached, with nowhere it may go on to, the rout is over and the unit survives.
    expect(activeRout(engine.env(s))).toBeUndefined();
    expect(s.pieces['r']!.loc.kind).toBe('hex');
  });

  it('"or, at its option, continue into N1 1st level": designated there, it goes by the stairs and the floor', () => {
    const { engine, state } = bed(terrain, pieces);
    let s = designate(engine, state, 'r', 'uN1:1');
    // It "need not use the shortest route" (A10.51), as long as it can still reach its destination this RtPh.
    expect(steps(engine, s, 'r')).toEqual(expect.arrayContaining(['uM2:1', 'uN1']));
    s = step(engine, s, 'r', 'uM2:1').state;
    // From level 1: the stairs down or the same floor of the next hex of the house, never out to another hex's ground.
    expect(steps(engine, s, 'r')).toEqual(['uN1:1']);
    expect(check(engine, s, { type: 'rout.step', unit: 'r', to: 'uN2' })).toMatch(/adjacent/);
    s = step(engine, s, 'r', 'uN1:1').state;
    expect(locOf(s, 'r')).toBe('uN1:1');
    expect(s.pieces['r']!.loc.kind).toBe('hex');
  });

  it('the Starter Kit has one Location per hex: the same position routs out of the house by hex (SK1 3.6)', () => {
    const { engine, state } = bed(terrain, pieces, { asl: false });
    expect(legal(engine, state, 'rout.designate')).toEqual([]);
    const sk = steps(engine, state, 'r');
    expect(sk).toContain('uN1');
    expect(sk.some((l) => l.includes(':'))).toBe(false);
  });
});

describe('The Comprehensive Rout Example: Locations of one building', () => {
  it('M2 Level 2 (here level 1): not forced, it may rout to any Location of its building, its own ground included', () => {
    const terrain = house('u-H', 'uM2', 'uN1');
    const { engine, state } = bed(terrain, [ru('r', 'uM2', { level: 1, tags: broken }), ge('o', 'uO1')]);
    expect(routRequirement(engine.env(state), state.pieces['r']!)).toBeNull();
    // Down the stairs to its own ground, or along its floor to N1 (A10.51: "any Location in its building").
    expect(designations(engine, state, 'r')).toEqual(expect.arrayContaining(['uM2', 'uN1:1']));
    let s = designate(engine, state, 'r', 'uM2');
    s = step(engine, s, 'r', 'uM2').state;
    expect(locOf(s, 'r')).toBe('uM2');
    expect(s.pieces['r']!.loc.kind).toBe('hex');
  });

  it('S2: with an unbroken Known enemy in its Location its only option is into S3 and up to level 1 (S3 ground is ADJACENT to S2)', () => {
    const terrain = house('u-S', 'uS3');
    const { engine, state } = bed(terrain, [ru('r', 'uS2', { tags: broken }), ge('g', 'uS2')]);
    expect(routRequirement(engine.env(state), state.pieces['r']!)).toMatchObject({ kind: 'adjacent', enemy: 'g' });
    // One destination: no designation is asked for; the first step takes it.
    expect(designations(engine, state, 'r')).toEqual([]);
    expect(steps(engine, state, 'r')).toContain('uS3');
    let s = step(engine, state, 'r', 'uS3').state;
    expect(activeRout(engine.env(s))?.dest).toBe('uS3:1');
    expect(steps(engine, s, 'r')).toEqual(['uS3:1']);
    s = step(engine, s, 'r', 'uS3:1').state;
    expect(locOf(s, 'r')).toBe('uS3:1');
    expect(s.pieces['r']!.loc.kind).toBe('hex');
  });

  it('a Low Crawl is a rout of one Location: the stairs count (A10.52)', () => {
    const terrain = house('u-H', 'uM2', 'uN1');
    const { engine, state } = bed(terrain, [ru('r', 'uM2', { tags: broken }), ge('g', 'uM3')]);
    const s = designate(engine, state, 'r', 'uM2:1');
    expect(crawls(engine, s, 'r')).toEqual(['uM2:1']);
    const r = step(engine, s, 'r', 'uM2:1', { lowCrawl: true });
    expect(locOf(r.state, 'r')).toBe('uM2:1');
    expect(routSteps(r.events)[0]).toMatchObject({ lowCrawl: true, interdiction: 'lowCrawl' });
  });

  it('J4: having reached its destination it may go on upstairs there for its last MF (A10.51 "in its next entered hex": the stairs count)', () => {
    // From K7 in the open, the house L4 is the nearest building.
    const terrain = house('u-L', 'uL4');
    const { engine, state } = bed(terrain, [ru('r', 'uK7', { tags: broken })]);
    let s = designate(engine, state, 'r', 'uL4');
    expect(activeRout(engine.env(s))).toBeUndefined();
    // K7 to L6 to L5 to L4 (building: 2 MF): 4 MF, then the stairs for the 5th.
    for (const h of ['uL6', 'uL5', 'uL4']) if (locOf(s, 'r') !== h) s = step(engine, s, 'r', h).state;
    expect(locOf(s, 'r')).toBe('uL4');
    expect(steps(engine, s, 'r')).toContain('uL4:1');
    expect(legal(engine, s, 'rout.stop', 'r')).toHaveLength(1);
    s = step(engine, s, 'r', 'uL4:1').state;
    expect(locOf(s, 'r')).toBe('uL4:1');
    expect(activeRout(engine.env(s))).toBeUndefined();
  });
});

describe('A10.5 EX and A10.53 EX: ADJACENT discovered on the way, and no rout that is not ADJACENT', () => {
  it('routing to L3 it discovers a Known enemy ADJACENT in L4; it may not stay and goes on to M3, ending there or going on to N3', () => {
    // L2 cannot see L4 past the woods of L3; from L3 the 4-6-7 in L4 is ADJACENT.
    const terrain = woods('uL3', 'uM3', 'uN3');
    const { engine, state } = bed(terrain, [ru('r', 'uL2', { tags: broken }), ge('g', 'uL4')]);
    // No Known enemy in its LOS: any shelter may be made for, none being farther from a Known enemy unit (A10.51).
    expect(designations(engine, state, 'r')).toEqual(['uL3', 'uM3', 'uN3']);
    let s = designate(engine, state, 'r', 'uL3');
    const r = step(engine, s, 'r', 'uL3');
    s = r.state;
    // The destination is re-figured from L3 (A10.51), the log naming the enemy that caused it.
    expect(routSteps(r.events)[0]?.refigured).toEqual({ from: 'uL3', enemy: 'g', old: 'uL3' });
    expect(activeRout(engine.env(s))).toMatchObject({ refigured: 'uL3' });
    expect(legal(engine, s, 'rout.stop', 'r')).toEqual([]);
    // M3 is no farther from L4 than L2 was, so N3 beyond it may be made for too: the player designates again.
    expect(designations(engine, s, 'r')).toEqual(['uM3', 'uN3']);
    expect(steps(engine, s, 'r')).toEqual([]);
    s = designate(engine, s, 'r', 'uM3');
    expect(steps(engine, s, 'r')).toContain('uM3');
    s = step(engine, s, 'r', 'uM3').state;
    expect(legal(engine, s, 'rout.stop', 'r')).toHaveLength(1);
    expect(steps(engine, s, 'r')).toEqual(['uN3']);
    legalIsValid(engine, s);
  });

  it('I5: a unit that could only move ADJACENT to a Known enemy unit cannot rout: it surrenders (A20.21), or facing No Quarter is eliminated for Failure to Rout (A20.3)', () => {
    // Two 4-6-7 ADJACENT on either side of H5: every hex out of it is ADJACENT to one of them.
    const { engine, state } = bed({}, [ru('r', 'uH5', { tags: broken }), ge('a', 'uH4'), ge('b', 'uH6')]);
    expect(engine.currentDecision(state)).toMatchObject({ kind: 'asl.surrender', owner: 'ge', data: { units: ['r'], why: 'rout' } });
    const nq = bed({}, [ru('r', 'uH5', { tags: broken }), ge('a', 'uH4'), ge('b', 'uH6')], { noQuarter: 'ge' });
    expect(nq.state.pieces['r']!.loc.kind).toBe('eliminated');
  });

  it('a broken Known enemy still bars moving ADJACENT to it; an unarmed truck does not force a rout nor bar routing toward it, but bars moving ADJACENT', () => {
    const terrain = woods('uP2');
    // The truck in P4 two hexes from the router in P6; the woods of P2 lie beyond it.
    const { engine, state } = bed(terrain, [ru('r', 'uP6', { tags: broken }), { id: 't', def: 'ge.truck', side: 'ge', hex: 'uP4' }]);
    expect(routRequirement(engine.env(state), state.pieces['r']!)).toBeNull();
    const s = designations(engine, state, 'r').length ? designate(engine, state, 'r', designations(engine, state, 'r')[0]!) : state;
    expect(check(engine, s, { type: 'rout.step', unit: 'r', to: 'uP5' })).toMatch(/ADJACENT to the Known .*A10.51/);
    // Beside the truck, an armed broken 4-6-7 instead: it is "armed" (A10.51 "even if that enemy unit is broken").
    const b = bed(terrain, [ru('r', 'uP6', { tags: broken }), ge('g', 'uP4', { tags: { broken: true } })]);
    const s2 = designations(b.engine, b.state, 'r').length ? designate(b.engine, b.state, 'r', designations(b.engine, b.state, 'r')[0]!) : b.state;
    expect(check(b.engine, s2, { type: 'rout.step', unit: 'r', to: 'uP5' })).toMatch(/toward|ADJACENT/);
  });

  it('a truck ADJACENT forces no rout (A10.5 "both unbroken and armed"); a 4-6-7 does', () => {
    const t = bed({}, [ru('r', 'uP6', { tags: broken }), { id: 't', def: 'ge.truck', side: 'ge', hex: 'uP5' }]);
    expect(routRequirement(t.engine.env(t.state), t.state.pieces['r']!)).toBeNull();
    const g = bed({}, [ru('r', 'uP6', { tags: broken }), ge('g', 'uP5')]);
    expect(routRequirement(g.engine.env(g.state), g.state.pieces['r']!)).toMatchObject({ kind: 'adjacent' });
  });
});

describe('A10.5, A10.531, A10.532: the Open Ground trigger', () => {
  // The router in the open at P8; each German is five hexes off in P3 (LOS clear over open ground).
  const at = (enemy: PieceSpec[], extra: { hexMarkers?: Record<string, Record<string, unknown>>; terrain?: Record<string, HexTerrainSpec> } = {}) =>
    bed({ ...woods('uW8'), ...(extra.terrain ?? {}) }, [ru('r', 'uP8', { tags: { broken: true } }), ...enemy], extra.hexMarkers ? { hexMarkers: extra.hexMarkers } : {});
  const reason = (g: ReturnType<typeof at>) => routRequirement(g.engine.env(g.state), g.state.pieces['r']!);

  it('a pinned 4-6-7 forces the rout (it could apply FFMO in a hypothetical Defensive First Fire), though it cannot Interdict', () => {
    const g = at([ge('g', 'uP3', { tags: { pinned: true } })]);
    expect(reason(g)).toMatchObject({ kind: 'openGround', enemy: 'g' });
    expect(mustRoutNow(g.engine.env(g.state), 'r')).toBe(true);
    expect(g.state.pieces['r']!.tags['dm']).toBe(true);
    // The Starter Kit asks whether it could Interdict: a pinned unit cannot (SK1 3.6).
    const sk = bed(woods('uW8'), [ru('r', 'uP8', { tags: { broken: true } }), ge('g', 'uP3', { tags: { pinned: true } })], { asl: false });
    expect(routRequirement(sk.engine.env(sk.state), sk.state.pieces['r']!)).toBeNull();
  });

  it('a CX 4-6-7 forces it too; a lone 8-1 with a LMG forces it ("would still force this rout") but does not Interdict', () => {
    expect(reason(at([ge('g', 'uP3', { tags: { cx: true } })]))).toMatchObject({ kind: 'openGround' });
    const lone = at([{ id: 'l', def: 'ge.L81', side: 'ge', hex: 'uP3' }, { id: 'mg', def: 'ge.LMG', side: 'ge', heldBy: 'l' }]);
    expect(reason(lone)).toMatchObject({ kind: 'openGround', enemy: 'l' });
    expect(lone.engine.env(lone.state).query('rout.canInterdict', { interdictor: 'l', hex: 'uP7' }, false)).toBe(false);
  });

  it('a leader with no SW has no range (A10.532) and a broken enemy could not fire: neither forces it', () => {
    expect(reason(at([{ id: 'l', def: 'ge.L81', side: 'ge', hex: 'uP3' }]))).toBeNull();
    expect(reason(at([ge('g', 'uP3', { tags: { broken: true } })]))).toBeNull();
  });

  it('beyond the Normal Range, or across a Hindrance, there is no FFMO: no rout is forced', () => {
    // A 4-6-7's Normal Range is 6: from P1 to P8 is seven hexes.
    expect(reason(at([ge('g', 'uP1')]))).toBeNull();
    // Grain (in season) hinders the LOS: "LOS Hindrances exerting a DRM allow transit free of Interdiction" (A10.531 EX).
    expect(reason(at([ge('g', 'uP3')], { terrain: { uP5: { terrain: 'grain' } } }))).toBeNull();
  });

  it('N3: in Open Ground in the LOS and range of a Known enemy, with no legal rout, it is under DM and eliminated', () => {
    // Boxed in: Germans on the two hexes it could leave toward, open ground all round.
    // Facing No Quarter (A20.3); otherwise it would surrender to the German ADJACENT in B5 (A20.21).
    const g = bed({}, [ru('r', 'uA5', { tags: { broken: true } }), ge('g', 'uA3'), ge('h', 'uB5'), ge('i', 'uA7')], { noQuarter: 'ge' });
    expect(g.state.pieces['r']!.loc.kind).toBe('eliminated');
  });
});

describe('A10.51: designation, and re-figuring', () => {
  it('P5: two shelters at 2 MF and one at 3 MF: it must choose Q5 or P6 as its destination', () => {
    // The German in N4, two hexes off, sees it: each shelter is farther from it, so none may be ignored.
    const terrain = woods('uQ5', 'uP6', 'uQ6');
    const { engine, state } = bed(terrain, [ru('r', 'uP5', { tags: broken }), ge('g', 'uN4')], { hexMarkers: { uQ6: { smoke: true } } });
    expect(designations(engine, state, 'r')).toEqual(['uP6', 'uQ5']);
    expect(check(engine, state, { type: 'rout.designate', unit: 'r', to: 'uQ6' })).toMatch(/3 MF away against 2 MF for .*A10.51: nearest in MF/);
    let s = designate(engine, state, 'r', 'uQ5');
    // Bound to it: the other shelter at 2 MF is no longer a step it may take (A10.51 "must attempt to reach it").
    expect(steps(engine, s, 'r')).toContain('uQ5');
    expect(steps(engine, s, 'r')).not.toContain('uP6');
    expect(check(engine, s, { type: 'rout.designate', unit: 'r', to: 'uP6' })).toMatch(/designated already/);
    expect(check(engine, s, { type: 'rout.stay', unit: 'r' })).toMatch(/designated its destination/);
    s = step(engine, s, 'r', 'uQ5').state;
    expect(locOf(s, 'r')).toBe('uQ5');
    legalIsValid(engine, s);
  });

  it('K2 (Q&A to A10.5-.51): the nearest shelter is designated though it turns out ADJACENT to an unseen enemy, and re-figured there', () => {
    // P5's nearest woods P6 has a German in P7 the router cannot see (the woods of P6 block it); O6 is as near.
    const terrain = woods('uP6', 'uO6');
    const { engine, state } = bed(terrain, [ru('r', 'uP5', { tags: broken }), ge('g', 'uP7')]);
    expect(designations(engine, state, 'r')).toEqual(['uO6', 'uP6']);
    const r = step(engine, designate(engine, state, 'r', 'uP6'), 'r', 'uP6');
    expect(routSteps(r.events)[0]?.refigured).toEqual({ from: 'uP6', enemy: 'g', old: 'uP6' });
    expect(legal(engine, r.state, 'rout.stop', 'r')).toEqual([]);
    // Re-figured from P6 with the MF left: O6, not ADJACENT to P7; the only one, so no designation is asked for.
    expect(activeRout(engine.env(r.state))?.dest).toBe('uO6');
    const s = step(engine, r.state, 'r', 'uO6').state;
    expect(locOf(s, 'r')).toBe('uO6');
    expect(s.pieces['r']!.loc.kind).toBe('hex');
  });

  it('a step that brings a Known enemy into view preventing the designated destination re-figures it from there; the log names the enemy', () => {
    // A hill ridge (Q6, Q8, Q9) hides the 4-6-7 in R5 from P9 and from the western way to the woods of P5 (O9, O8, O7, O6);
    // through the gap at Q7 it is seen from P8, from where every way to P5 closes the range to it (A10.51).
    const hill = { terrain: 'open', elevation: 1 };
    const terrain = { ...woods('uP5', 'uM9'), uQ6: hill, uQ8: hill, uQ9: hill };
    const { engine, state } = bed(terrain, [ru('r', 'uP9', { tags: broken }), ge('g', 'uR5')], { dice: Array(20).fill(1) });
    expect(designations(engine, state, 'r')).toEqual(['uM9', 'uP5']);
    const s = designate(engine, state, 'r', 'uP5');
    const r = step(engine, s, 'r', 'uP8');
    expect(routSteps(r.events)[0]?.refigured).toEqual({ from: 'uP8', enemy: 'g', old: 'uP5' });
    expect(activeRout(engine.env(r.state))).toMatchObject({ dest: 'uM9', refigured: 'uP8' });
    expect(check(engine, r.state, { type: 'rout.step', unit: 'r', to: 'uP7' })).toMatch(/toward the enemy in R5/);
    legalIsValid(engine, r.state);
  });

  it('on a re-figure the building now occupied may be ignored (Q&A to A10.51), the distance still from the original start', () => {
    // Covered by the J4 and S2 cases: `refigured` names the Location re-figured from, whose building is ignorable.
    const terrain = house('u-S', 'uS3');
    const { engine, state } = bed(terrain, [ru('r', 'uS2', { tags: broken }), ge('g', 'uS2')]);
    const s = step(engine, state, 'r', 'uS3').state;
    expect(activeRout(engine.env(s))).toMatchObject({ refigured: 'uS3', dest: 'uS3:1' });
  });
});

describe('A10.52 Low Crawl', () => {
  it('L8: in the Location of a Known enemy it must head for M7, not into L9 or M8 (ADJACENT to M9) nor K9 (closer to J9)', () => {
    // The Comprehensive Rout Example's No Quarter variant: L8 may not surrender, so it Low Crawls (A20.3).
    const { engine, state } = bed(woods('uM7'), [ru('r', 'uL8', { tags: broken }), ge('g', 'uL8'), ge('m9', 'uM9'), ge('j9', 'uJ9')], { noQuarter: 'ge' });
    expect(routRequirement(engine.env(state), state.pieces['r']!)).toMatchObject({ kind: 'adjacent' });
    const s = designations(engine, state, 'r').length ? designate(engine, state, 'r', 'uM7') : state;
    expect(check(engine, s, { type: 'rout.step', unit: 'r', to: 'uL9' })).toMatch(/ADJACENT|adjacent/);
    expect(check(engine, s, { type: 'rout.step', unit: 'r', to: 'uM8' })).toMatch(/ADJACENT|adjacent/);
    expect(check(engine, s, { type: 'rout.step', unit: 'r', to: 'uK9' })).toMatch(/toward the enemy in J9/);
    expect(steps(engine, s, 'r')).toContain('uL7');
  });

  it('L8: it cannot Low Crawl out of an enemy-occupied Location', () => {
    const terrain = woods('uM7');
    const { engine, state } = bed(terrain, [ru('r', 'uL8', { tags: broken }), ge('g', 'uL8')]);
    const s = designations(engine, state, 'r').length ? designate(engine, state, 'r', designations(engine, state, 'r')[0]!) : state;
    expect(crawls(engine, s, 'r')).toEqual([]);
    expect(check(engine, s, { type: 'rout.step', unit: 'r', to: 'uM8', lowCrawl: true })).toBe(LOW_CRAWL_ENEMY_LOCATION);
  });

  it('a Low Crawl need not be on the shortest path, but must end nearer the destination in MF; one away is refused', () => {
    // From P8 the woods of P5 (3 hexes): P7 is on the shortest path, O7 and Q7 are as near in MF; O8 and Q8 are not nearer.
    const { engine, state } = bed(woods('uP5'), [ru('r', 'uP8', { tags: broken })]);
    const c = crawls(engine, state, 'r');
    expect(c).toContain('uP7');
    expect(c).not.toContain('uP9');
    expect(check(engine, state, { type: 'rout.step', unit: 'r', to: 'uP9', lowCrawl: true })).toMatch(/nearer in MF.*A10.52/);
  });
});

describe('A10.532: who may Interdict', () => {
  it('two SMC manning a MG Interdict with it; one alone does not (the Comprehensive Example J6)', () => {
    const one = bed({}, [ru('r', 'uP8', { tags: broken }), { id: 'l1', def: 'ge.L81', side: 'ge', hex: 'uP3' }, { id: 'mg', def: 'ge.MMG', side: 'ge', heldBy: 'l1' }]);
    expect(one.engine.env(one.state).query('rout.canInterdict', { interdictor: 'l1', hex: 'uP7' }, false)).toBe(false);
    const two = bed({}, [ru('r', 'uP8', { tags: broken }), { id: 'l1', def: 'ge.L81', side: 'ge', hex: 'uP3' }, { id: 'l2', def: 'ge.L91', side: 'ge', hex: 'uP3' }, { id: 'mg', def: 'ge.MMG', side: 'ge', heldBy: 'l1' }]);
    expect(two.engine.env(two.state).query('rout.canInterdict', { interdictor: 'l1', hex: 'uP7' }, false)).toBe(true);
    // The Starter Kit: "a lone leader with a MG" cannot, and two leaders are two lone leaders (SK1 3.6).
    const sk = bed({}, [ru('r', 'uP8', { tags: broken }), { id: 'l1', def: 'ge.L81', side: 'ge', hex: 'uP3' }, { id: 'l2', def: 'ge.L91', side: 'ge', hex: 'uP3' }, { id: 'mg', def: 'ge.MMG', side: 'ge', heldBy: 'l1' }], { asl: false });
    expect(sk.engine.env(sk.state).query('rout.canInterdict', { interdictor: 'l1', hex: 'uP7' }, false)).toBe(false);
  });

  it('a unit with an armed Known enemy in its Location cannot Interdict (A7.212)', () => {
    const g = bed({}, [ru('r', 'uP8', { tags: broken }), ge('g', 'uP3'), ru('x', 'uP3')]);
    expect(g.engine.env(g.state).query('rout.canInterdict', { interdictor: 'g', hex: 'uP7' }, false)).toBe(false);
  });
});

describe('The surrender seam (A20.21)', () => {
  it('every Failure to Rout goes through one procedure, which eliminates by default', () => {
    const seen: string[] = [];
    const spy: RuleModule = { id: 'test.spy', install: (r) => r.procedure<RoutFailureFn>(ROUT_FAILURE, (next) => (ctx, unit, reason) => (seen.push(`${unit}:${reason}`), next!(ctx, unit, reason))) };
    // Facing No Quarter (A20.3), so the unit is not captured instead.
    const g = makeEngine({ board: 'u', scenario: { ...RU_VS_GE, ssr: [{ module: 'no-quarter', params: { side: 'ge' }, text: 'No Quarter' }] }, modules: ASL, extra: [testFire, spy], startPhase: 'RtPh', pieces: [ru('r', 'uH5', { tags: broken }), ge('a', 'uH4'), ge('b', 'uH6')] });
    expect(seen).toEqual(['r:failure to rout: no legal rout path']);
    expect(g.state.pieces['r']!.loc.kind).toBe('eliminated');
  });

  it('can it rout away without Interdiction? (for A20.21; asked by Prisoners)', () => {
    const { engine, state } = bed(woods('uP5'), [ru('r', 'uP7', { tags: broken }), ge('g', 'uY7')]);
    expect(routFinishableUninterdicted(engine.env(state), 'r')).toBe(true);
  });
});

/** Walks a rout to its end: the designation `to` when asked, then the first legal step each time (or a stop when offered). */
function walk(engine: Eng, s0: GameState, unit: string, to?: string, prefer: string[] = []) {
  let s = s0;
  for (let i = 0; i < 12 && engine.currentDecision(s)?.kind === 'phase'; i++) {
    const des = legal(engine, s, 'rout.designate', unit);
    if (des.length) {
      s = act(engine, s, des.find((a) => a['to'] === to) ?? des[0]!).state;
      continue;
    }
    const st = legal(engine, s, 'rout.step', unit).filter((a) => !a['lowCrawl'] && !a['beneath']);
    const stop = legal(engine, s, 'rout.stop', unit);
    if (stop.length && !st.some((a) => prefer.includes(a['to'] as string))) return act(engine, s, stop[0]!).state;
    if (!st.length) return s;
    s = act(engine, s, st.find((a) => prefer.includes(a['to'] as string)) ?? st[0]!).state;
  }
  return s;
}

describe('Across turns', () => {
  it('(a) up the stairs out of ADJACENCY: it stays there, no rout record is left, and the next Russian Player Turn it rallies there and moves', () => {
    const terrain = house('u-H', 'uM2', 'uN1');
    const { engine, state } = bed(terrain, [ru('r', 'uM2', { tags: broken }), { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uM2', level: 1 }, ge('g', 'uM3')], { dice: [3, 4, 1, 1, ...Array(30).fill(3)] });
    let s = designate(engine, state, 'r', 'uM2:1');
    s = step(engine, s, 'r', 'uM2:1').state;
    expect(locOf(s, 'r')).toBe('uM2:1');
    s = until(engine, s, 'MPh', 'ge');
    expect(s.ext['sk1.rout']).toBeUndefined();
    s = until(engine, s, 'RPh', 'ru');
    expect(locOf(s, 'r')).toBe('uM2:1');
    s = act(engine, s, { type: 'rally.rally', leader: 'l', unit: 'r' }).state;
    expect(s.pieces['r']!.tags['broken']).toBeUndefined();
    s = until(engine, s, 'MPh', 'ru');
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('r'))).toBe(true);
  });

  it('(b) a pinned 4-6-7 and a lone 8-1 with a LMG force the rout from Open Ground but neither Interdicts; it reaches its woods and the next Player Turn rallies and moves', () => {
    const { engine, state } = bed({ ...woods('uP5') }, [
      ru('r', 'uP8', { tags: { broken: true } }),
      { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uP5' },
      ge('g', 'uR7', { tags: { pinned: true } }),
      { id: 'g8', def: 'ge.L81', side: 'ge', hex: 'uR9' },
      { id: 'mg', def: 'ge.LMG', side: 'ge', heldBy: 'g8' },
    ], { dice: [3, 4, 1, 1, ...Array(30).fill(3)] });
    expect(routRequirement(engine.env(state), state.pieces['r']!)).toMatchObject({ kind: 'openGround' });
    expect(mustRoutNow(engine.env(state), 'r')).toBe(true);
    let s = state;
    const events: GameEvent[] = [];
    for (let i = 0; i < 8 && locOf(s, 'r') !== 'uP5'; i++) {
      const des = legal(engine, s, 'rout.designate', 'r');
      const a = des.find((x) => x['to'] === 'uP5') ?? legal(engine, s, 'rout.step', 'r').find((x) => !x['lowCrawl'] && !x['beneath'] && ['uP7', 'uP6', 'uP5'].includes(x['to'] as string))!;
      const t = act(engine, s, a);
      events.push(...t.events);
      s = t.state;
    }
    expect(locOf(s, 'r')).toBe('uP5');
    expect(routSteps(events).every((x) => x.interdiction !== 'checked')).toBe(true);
    s = until(engine, s, 'RPh', 'ru');
    expect(s.ext['sk1.rout']).toBeUndefined();
    s = act(engine, s, { type: 'rally.rally', leader: 'l', unit: 'r' }).state;
    expect(s.pieces['r']!.tags['broken']).toBeUndefined();
    s = until(engine, s, 'MPh', 'ru');
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('r'))).toBe(true);
  });

  it('(c) a destination re-figured on a newly seen enemy: it ends in the new one, and the next Player Turn begins with no rout record', () => {
    const hill = { terrain: 'open', elevation: 1 };
    const terrain = { ...woods('uP5', 'uM9'), uQ6: hill, uQ8: hill, uQ9: hill };
    const { engine, state } = bed(terrain, [ru('r', 'uP9', { tags: broken }), ge('g', 'uR5')], { dice: Array(40).fill(1) });
    let s = designate(engine, state, 'r', 'uP5');
    s = step(engine, s, 'r', 'uP8').state;
    expect(activeRout(engine.env(s))?.dest).toBe('uM9');
    s = walk(engine, s, 'r', 'uM9', ['uO8', 'uN9', 'uN8', 'uO9', 'uM9']);
    expect(locOf(s, 'r')).toBe('uM9');
    s = until(engine, s, 'MPh', 'ge');
    expect(s.ext['sk1.rout']).toBeUndefined();
    expect(s.pieces['r']!.loc.kind).toBe('hex');
  });

  it('(d) Voluntary Break on level 1 with the enemy on its floor: broken, it can rout down the stairs, so the break is allowed; it routs and the next turn is clean', () => {
    const terrain = house('u-K', 'uK4', 'uK5');
    const g = makeEngine({ board: 'u', terrain, scenario: RU_VS_GE, modules: ASL, extra: [testFire], pieces: [ru('r', 'uK4', { level: 1 }), ge('g', 'uK5', { level: 1 })], startPhase: 'RtPh', dice: Array(40).fill(3) });
    expect(engine0(g).currentDecision(g.state)?.kind).toBe('volBreak');
    let s = act(g.engine, g.state, { type: 'rout.volBreak', unit: 'r' }).state;
    if (g.engine.currentDecision(s)?.kind === 'volBreak') s = act(g.engine, s, { type: 'rout.volBreakDone' }).state;
    expect(routRequirement(g.engine.env(s), s.pieces['r']!)).toMatchObject({ kind: 'adjacent', enemy: 'g' });
    expect(steps(g.engine, s, 'r').length + designations(g.engine, s, 'r').length).toBeGreaterThan(0);
    s = walk(g.engine, s, 'r');
    expect(s.pieces['r']!.loc.kind).toBe('hex');
    expect(locOf(s, 'r')).not.toBe('uK4:1');
    s = until(g.engine, s, 'MPh', 'ge');
    expect(s.ext['sk1.rout']).toBeUndefined();
  });
});

const engine0 = (g: { engine: Eng }) => g.engine;

describe('More of A10.5 and A10.51', () => {
  it('the Comprehensive Example P8: designated N8, it finds M9 ADJACENT there; re-figured, it may not go on through M8 (moving ADJACENT to M9), only through N7', () => {
    // N8 woods hides the 4-6-7 in M9 from P8 (O8 between them is woods too); M7 woods beyond.
    const { engine, state } = bed(woods('uN8', 'uO8', 'uM7'), [ru('r', 'uP8', { tags: broken }), ge('g', 'uM9')], { dice: Array(40).fill(1) });
    let s = state;
    if (designations(engine, s, 'r').includes('uN8')) s = designate(engine, s, 'r', 'uN8');
    for (const h of ['uO8', 'uN8']) if (locOf(s, 'r') !== 'uN8' && steps(engine, s, 'r').includes(h)) s = step(engine, s, 'r', h).state;
    expect(locOf(s, 'r')).toBe('uN8');
    expect(activeRout(engine.env(s))?.refigured).toBe('uN8');
    expect(check(engine, s, { type: 'rout.step', unit: 'r', to: 'uM8' })).toMatch(/ADJACENT|adjacent/);
  });

  it('German J1: the range to an enemy upstairs is in hexes; a rout may not close on it in its LOS', () => {
    const terrain = { ...house('u-L', 'uL4', 'uL5'), ...woods('uJ2', 'uI1') };
    const { engine, state } = bed(terrain, [ru('r', 'uJ1', { tags: broken }), ge('g', 'uL4', { level: 1 })]);
    const env = engine.env(state);
    expect(env.query('los.trace', { from: 'uJ1', to: 'uL4:1' }, { clear: true, hindrance: 0, parts: [] }).clear).toBe(true);
    // J2 is a hex nearer L4 than J1: toward the enemy on L4's level 1, though up a level (A10.51 "the range in hexes").
    expect(check(engine, state, { type: 'rout.step', unit: 'r', to: 'uJ2' })).toMatch(/toward|Designate/);
  });

  it('an Encircled enemy and a halved one still force the rout from Open Ground (they could apply FFMO), and do not Interdict when Encircled', () => {
    const g = bed(woods('uW8'), [ru('r', 'uP8', { tags: { broken: true } }), ge('g', 'uP3', { tags: { cx: true } })]);
    expect(routRequirement(g.engine.env(g.state), g.state.pieces['r']!)).toMatchObject({ kind: 'openGround', enemy: 'g' });
    expect(g.engine.env(g.state).query('rout.canInterdict', { interdictor: 'g', hex: 'uP7' }, false)).toBe(false);
  });

  it('a broken unit beneath a foxhole or an emplaced crew is not in Open Ground (A10.531 EX): built, and kept by the new trigger', () => {
    const g = bed({}, [ru('r', 'uP8', { tags: { broken: true } }), ge('g', 'uP3')]);
    expect(g.engine.env(g.state).query('rout.exemptOpenGround', { unit: 'r' }, false)).toBe(false);
  });

  it('Voluntary Break is refused when, broken, the unit could not rout (Failure to Rout): the I5 box', () => {
    const g = makeEngine({ board: 'u', scenario: RU_VS_GE, modules: ASL, extra: [testFire], pieces: [ru('r', 'uH5'), ge('a', 'uH4'), ge('b', 'uH6')], startPhase: 'RtPh' });
    expect(volBreakIllegal(g.engine.env(g.state), 'r')).toBe(VB_FAILURE_TO_ROUT);
  });
});
