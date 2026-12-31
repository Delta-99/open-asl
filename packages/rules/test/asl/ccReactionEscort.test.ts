import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * ASLRB D7.213: "ATTACKER Personnel Escort [EXC: PRC] in the vehicle's Location are not affected by CC Reaction Fire, nor
 * can they (even if PRC) engage the attacking DEFENDER in CC or with Bounding First Fire before the end of that DEFENDER CC
 * action (and even then they can conduct no CC prior to the CCPh except possibly Infantry OVR; A4.15)." A11.8 lets Street
 * Fighters attack "even if the vehicle is accompanied by escorting Personnel".
 *
 * A road runs north-south through uO4-uO5-uO6, stone buildings uN5 and uP5 either side of uO5. A Russian 4-4-7 (the
 * T-34's Personnel Escort) stands in uO5; the T-34 drives from uO4 into uO5; the German 4-6-7 in uN5 makes Street Fighting
 * CC Reaction Fire (D7.211). The Reaction Fire is one action: the PAATC, the CC DR vs the vehicle alone and the return to
 * uN5 come in one step, the ATTACKER getting no decision in between; the 4-4-7 is attacked by nothing and its state is
 * unchanged whatever happens to the T-34.
 */
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const road = (): HexTerrainSpec => ({ terrain: 'open', features: ['road:paved'] });
const TERRAIN: Record<string, HexTerrainSpec> = { uO4: road(), uO5: road(), uO6: road(), uN5: { terrain: 'building-stone' }, uP5: { terrain: 'building-stone' } };
const ROADS: [string, string][] = [['uO4', 'uO5'], ['uO5', 'uO6']];
const SIDES: Partial<ScenarioDef> = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const PIECES: PieceSpec[] = [
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uN5' },
  { id: 'esc', def: 'ru.447', side: 'ru', hex: 'uO5' },
  { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uO4', tags: { vca: 3, ca: 3 } },
  { id: 't34c', def: 'ru.T34M43.cmg', side: 'ru', heldBy: 't34' },
];
const game = (dice: number[]) => makeEngine({ board: 'u', scenario: SIDES, modules: ASL, terrain: TERRAIN, roadHexsides: ROADS, startPhase: 'MPh', pieces: PIECES, dice: [...dice, ...Array(400).fill(4)] });
const passDff = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
/** The T-34 drives into uO5 beside its escort; the German's Defensive First Fire decision is open. */
const intoTheStreet = (engine: Engine, state: GameState) => {
  let s = passDff(engine, act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state);
  s = act(engine, s, { type: 'move.step', to: 'uO5' }).state;
  expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
  return s;
};
const mentions = (payload: unknown, id: string) => JSON.stringify(payload).includes(`"${id}"`);

describe('D7.213: the ATTACKER\'s Personnel Escort and CC Reaction Fire', () => {
  it('the escort is not affected: the CC DR is vs the T-34 alone; the escort is named by no event and keeps its state', () => {
    // PAATC 3+3 passes; CC 6+6 fails: the T-34 survives.
    const { engine, state } = game([3, 3, 6, 6]);
    const s = intoTheStreet(engine, state);
    const before = s.pieces['esc']!;
    const r = act(engine, s, { type: 'reactionFire.street', unit: 'g' });
    const cc = r.events.filter((e) => e.type === 'sk3.cc.vsVehicle');
    expect(cc).toHaveLength(1);
    expect(cc[0]!.payload).toMatchObject({ attackers: ['g'], vehicle: 't34', reaction: true });
    expect(r.events.filter((e) => mentions(e.payload, 'esc'))).toEqual([]);
    expect(r.state.pieces['esc']).toEqual(before);
  });

  it('the escort may not engage the DEFENDER during its CC action: the whole action is one step, the ATTACKER deciding nothing in it, and the DEFENDER is back in its building at its end', () => {
    const { engine, state } = game([3, 3, 6, 6]);
    const s = intoTheStreet(engine, state);
    const r = act(engine, s, { type: 'reactionFire.street', unit: 'g' });
    // No decision of the ATTACKER's opens inside the action: the first comes after the DEFENDER's return (the move goes on).
    const end = r.events.findIndex((e) => e.type === 'asl.street.reaction');
    expect(end).toBeGreaterThan(0);
    expect(r.events.slice(0, end).filter((e) => e.type === 'decision.pushed')).toEqual([]);
    expect(r.state.pieces['g']!.loc).toEqual({ kind: 'hex', hex: 'uN5' });
    // Even then no CC before the CCPh: the moving side has no CC action in its MPh.
    const after = passDff(engine, r.state);
    expect(engine.legalActions(after, 'ru').filter((a) => /^cc\b|^cc\./.test(a.type))).toEqual([]);
  });

  it('it still escorts: the Reaction Fire is CC vs a vehicle (D7.21: "using the CC-vs-vehicle rules (A11.5, etc.)"), its escort DRM applying', () => {
    const { engine, state } = game([3, 3, 6, 6]);
    const r = act(engine, intoTheStreet(engine, state), { type: 'reactionFire.street', unit: 'g' });
    const cc = r.events.find((e) => e.type === 'sk3.cc.vsVehicle')!.payload as { drmExplain: { id: string }[] };
    expect(cc.drmExplain.map((d) => d.id)).toContain('asl.cc.escort');
  });

  it('the escort is unaffected when the T-34 is eliminated: it is not aboard, so no PRC survival', () => {
    // PAATC 3+3; CC Original DR 1+1: the third die 1 eliminates it (A11.501); then the Field Promotion dr.
    const { engine, state } = game([3, 3, 1, 1, 1]);
    const s = intoTheStreet(engine, state);
    const before = s.pieces['esc']!;
    const r = act(engine, s, { type: 'reactionFire.street', unit: 'g' });
    expect(r.events.find((e) => e.type === 'sk3.cc.vsVehicle')?.payload).toMatchObject({ result: 'eliminated' });
    expect(r.state.pieces['esc']).toEqual(before);
  });

  it('into the next Player Turn: the DEFENDER\'s fire marker is off and it fires at the escort; the escort fires back', () => {
    const { engine, state } = game([3, 3, 6, 6]);
    let s = act(engine, intoTheStreet(engine, state), { type: 'reactionFire.street', unit: 'g' }).state;
    expect(s.pieces['g']!.tags['fire']).toBe('first');
    s = playTo(engine, s, 'ge', 'PFPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(s.pieces['g']!.tags['fire']).toBeUndefined();
    expect(s.pieces['g']!.tags['ccRf']).toBeUndefined();
    expect(engine.env(s).query('fire.illegal', { decl: { units: ['g'], sw: [], target: 'uO5' }, mode: 'prep', side: 'ge' }, null)).toBeNull();
    s = playTo(engine, s, 'ge', 'DFPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(engine.env(s).query('fire.illegal', { decl: { units: ['esc'], sw: [], target: 'uN5' }, mode: 'final', side: 'ru' }, null)).toBeNull();
  });
});

describe('D7.213 in an Overrun: "[EXC: PRC]"', () => {
  // Board u in the open: the T-34 in uE3 with a Russian 4-4-7 Rider overruns the German 4-6-7 in uE2. The OVR DR 6+5 (its
  // NMC 3+3 passed); the Reaction window opens; PAATC 3+3; CC Original DR 1+1 with the third die 1: the T-34 is eliminated
  // and burns (A11.501), and its Rider, PRC, is affected through it.
  const open: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
  const overrun = () => {
    const g = makeEngine({
      board: 'u',
      terrain: open,
      scenario: SIDES,
      modules: ASL,
      startPhase: 'MPh',
      seed: 'ovrEscort',
      pieces: [
        { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uE3', tags: { vca: 0, ca: 0 } },
        { id: 'rd', def: 'ru.447', side: 'ru', aboard: 't34' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uE2' },
        { id: 'g9', def: 'ge.467', side: 'ge', hex: 'uA10' },
      ],
      dice: [6, 5, 3, 3, 3, 3, 1, 1, 1, ...Array(200).fill(4)],
    });
    const { engine } = g;
    let s: GameState = { ...g.state, pieces: { ...g.state.pieces, rd: { ...g.state.pieces['rd']!, loc: { kind: 'aboard', by: 't34', as: 'rider' } } } };
    s = passDff(engine, act(engine, s, { type: 'vmove.start', vehicle: 't34' }).state);
    const step = engine.legalActions(s, 'ru').find((a) => a.type === 'move.step' && a['to'] === 'uE2' && !!a['vovr'])!;
    s = act(engine, s, step as never).state;
    // The OVR is resolved on the German's pass; then the Reaction window.
    s = act(engine, s, { type: 'defPass' }).state;
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'reactionFire' && a['unit'] === 'g1')).toBe(true);
    return { engine, s };
  };

  it('the CC Reaction Fire is one action: the ATTACKER decides nothing in it; its Rider (PRC) shares the vehicle\'s fate', () => {
    const { engine, s } = overrun();
    const r = act(engine, s, { type: 'reactionFire', unit: 'g1' });
    const end = r.events.findIndex((e) => e.type === 'asl.rfDone');
    expect(end).toBeGreaterThan(0);
    expect(r.events.slice(0, end).filter((e) => e.type === 'decision.pushed')).toEqual([]);
    expect(r.events.find((e) => e.type === 'sk3.cc.vsVehicle')?.payload).toMatchObject({ attackers: ['g1'], vehicle: 't34', result: 'eliminated' });
    expect(r.events.find((e) => e.type === 'asl.passengers.survival')?.payload).toMatchObject({ unit: 'rd' });
    // The DEFENDER's attack ends with its First Fire counter before the move goes on.
    expect(r.state.pieces['g1']!.tags['fire']).toBe('first');
  });

  // D10.1: "A wreck ... is not considered a unit" for CC; the burning T-34 makes no CC Location with the German in uE2.
  it('D10.1: the burning wreck leaves no CC counter in uE2 once the MPh ends', () => {
    const { engine, s } = overrun();
    let t = act(engine, s, { type: 'reactionFire', unit: 'g1' }).state;
    expect(t.pieces['t34']!.tags['wreck']).toBe(true);
    for (let i = 0; i < 40 && t.phase === 'MPh'; i++) {
      const d = engine.currentDecision(t)!;
      const legal = engine.legalActions(t, d.owner);
      const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'vmove.end' || x.type === 'move.end') ?? legal.find((x) => x.type === 'endPhase')!;
      const r = act(engine, t, a);
      expect(r.events.filter((e) => e.type === 'hex.marker' && (e.payload as { key: string; value: unknown }).key === 'cc' && (e.payload as { value: unknown }).value === true)).toEqual([]);
      t = r.state;
    }
    expect(t.hexMarkers['uE2']?.['cc']).toBeUndefined();
  });

  it('into the next Player Turn: no Melee or CC in uE2; the German squad moves out of the wreck\'s hex', () => {
    const { engine, s } = overrun();
    let t = act(engine, s, { type: 'reactionFire', unit: 'g1' }).state;
    t = playTo(engine, t, 'ge', 'MPh');
    expect(t.hexMarkers['uE2']?.['melee']).toBeUndefined();
    expect(t.hexMarkers['uE2']?.['cc']).toBeUndefined();
    expect(t.pieces['g1']!.tags['fire']).toBeUndefined();
    const start = engine.legalActions(t, 'ge').find((a) => a.type === 'move.start' && JSON.stringify(a).includes('"g1"'));
    expect(start).toBeDefined();
    t = act(engine, t, start as never).state;
    const step = engine.legalActions(t, 'ge').find((a) => a.type === 'move.step' && a['to'] === 'uE1');
    expect(step).toBeDefined();
    t = act(engine, t, step as never).state;
    expect(t.pieces['g1']!.loc).toMatchObject({ kind: 'hex', hex: 'uE1' });
  });
});
