import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule, SideId } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, hiddenUnitsModule, piecesModule, redactState, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';

/*
 * The offers a hidden unit could take from where it hides, beside the Defensive First Fire offer (ASLRB A12.3, A12.1
 * footnote 18): Street Fighting CC Reaction Fire from a building beside the vehicle's road hex (A11.8, D7.211) and Reaction
 * Fire in the moving vehicle's own Location (D7.21). Each is a pause the moving side sees, so in full ASL it counts no hidden
 * unit and opens where the card lets the DEFENDER hide one, whether one is there or not. Twins with a hidden German squad
 * able to take the offer and with none give the Russian seat and the public view the same offers, steps and pauses.
 *
 * Board u: a road through uO4-uO5-uO6 with the stone buildings uN5 and uP5 beside uO5 (a Street Fighting hex); a broken
 * German squad far off in uA1 in both twins, which can fire at nothing.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, hiddenUnitsModule];
const road = (): HexTerrainSpec => ({ terrain: 'open', features: ['road:paved'] });
const TERRAIN: Record<string, HexTerrainSpec> = { uO4: road(), uO5: road(), uO6: road(), uN5: { terrain: 'building-stone' }, uP5: { terrain: 'building-stone' } };
const ROADS: [string, string][] = [['uO4', 'uO5'], ['uO5', 'uO6']];
const scenario = (area: string[]) => ({
  firstSide: 'ru',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
  forces: [{ id: 'ge', side: 'ge', units: [], setup: { kind: 'hexes', hexes: area } }],
  ssr: [{ module: 'hidden-units', params: { side: 'ge', rule: 'SSR 1' }, text: 'SSR 1' }],
});
const t34 = (hex: string): PieceSpec[] => [
  { id: 't34', def: 'ru.T34M43', side: 'ru', hex, tags: { vca: 3, ca: 3 } },
  { id: 't34c', def: 'ru.T34M43.cmg', side: 'ru', heldBy: 't34' },
];
const far: PieceSpec = { id: 'gb', def: 'ge.467', side: 'ge', hex: 'uA1', tags: { broken: true } };
const bed = (area: string[], pieces: PieceSpec[], terrain: Record<string, HexTerrainSpec> = TERRAIN) =>
  makeEngine({ board: 'u', scenario: scenario(area) as never, modules: ASL, startPhase: 'MPh', counters: { [CZ_DEF_ID]: CZ_DEF }, terrain, roadHexsides: ROADS, pieces, seed: 'hidden-offers' });
/** uO5 woods for the own-Location case: a hidden unit in Open Ground that a Good Order enemy sees is revealed (A12.34 as built). */
const WOODS: Record<string, HexTerrainSpec> = { ...TERRAIN, uO5: { terrain: 'woods' } };
const view = (engine: Engine, s: GameState, viewer: SideId | null) => {
  const v = redactState(engine, s, viewer);
  const pieces = Object.fromEntries(Object.keys(v.pieces).sort().map((k) => [k, v.pieces[k]]));
  const move = v.ext['sk1.move'] as Record<string, unknown> | undefined;
  return JSON.stringify({ ...v, seq: 0, pieces, ext: move ? { ...v.ext, 'sk1.move': { ...move, stack: 'm' } } : v.ext }, (k, x) => (k === 'id' && typeof x === 'string' && /^d\d+$/.test(x) ? 'd' : x));
};
const stream = (e: Engine, s: GameState, events: LoggedEvent[], viewer: SideId | null) =>
  JSON.stringify(e.redactTransition(viewer, (x) => redactState(e, x, viewer), s, events).map((ev) => ({ type: ev.type, payload: ev.type === 'view.patch' ? '…' : ev.payload })), (k, v) => ((k === 'id' && typeof v === 'string' && /^d\d+$/.test(v)) || k === 'stack' ? 'd' : v));

/** Plays `steps` for the Russian in both twins, passing every German offer, comparing what the Russian and the public see. */
function twins(a: ReturnType<typeof bed>, b: ReturnType<typeof bed>, steps: Record<string, unknown>[]): number[] {
  let sa = a.state;
  let sb = b.state;
  const offers: number[] = [];
  for (const v of ['ru', null] as const) expect(view(a.engine, sa, v)).toBe(view(b.engine, sb, v));
  for (const step of steps) {
    const da = a.engine.currentDecision(sa)!;
    const db = b.engine.currentDecision(sb)!;
    expect(`${da.kind}:${da.owner}`).toBe(`${db.kind}:${db.owner}`);
    const ta = a.engine.submit(sa, { ...step, side: 'ru', decisionId: da.id } as Action);
    const tb = b.engine.submit(sb, { ...step, side: 'ru', decisionId: db.id } as Action);
    for (const v of ['ru', null] as const) expect(stream(a.engine, sa, ta.events as LoggedEvent[], v), `${JSON.stringify(step)} (${v})`).toBe(stream(b.engine, sb, tb.events as LoggedEvent[], v));
    sa = ta.state;
    sb = tb.state;
    let n = 0;
    for (let i = 0; i < 5; i++) {
      const xa = a.engine.currentDecision(sa)!;
      const xb = b.engine.currentDecision(sb)!;
      expect(`${xa.kind}:${xa.owner}`).toBe(`${xb.kind}:${xb.owner}`);
      if (xa.owner === 'ru') break;
      n++;
      const pa = a.engine.submit(sa, { type: 'defPass', side: 'ge', decisionId: xa.id } as Action);
      const pb = b.engine.submit(sb, { type: 'defPass', side: 'ge', decisionId: xb.id } as Action);
      for (const v of ['ru', null] as const) expect(stream(a.engine, sa, pa.events as LoggedEvent[], v)).toBe(stream(b.engine, sb, pb.events as LoggedEvent[], v));
      sa = pa.state;
      sb = pb.state;
    }
    offers.push(n);
    for (const v of ['ru', null] as const) expect(view(a.engine, sa, v)).toBe(view(b.engine, sb, v));
  }
  return offers;
}

describe('Street Fighting Reaction Fire and hidden units (A11.8, D7.211; A12.3, A12.1 footnote 18)', () => {
  // The card lets the Germans hide in uN5. A: a hidden 4-6-7 there; B: none. The T-34 drives uO4 -> uO5.
  const A = bed(['uN5'], [...t34('uO4'), far, { id: 'h1', def: 'ge.467', side: 'ge', hex: 'uN5', tags: { hip: true } }]);
  const B = bed(['uN5'], [...t34('uO4'), far]);

  it('a hidden squad able to Street Fight, or none there: the Russian seat and the public view read the same offers and pauses', () => {
    const offers = twins(A, B, [{ type: 'vmove.start', vehicle: 't34' }, { type: 'move.step', to: 'uO5' }]);
    expect(offers[1]).toBeGreaterThan(0);
  });

  it('the offer lets the hidden squad Street Fight when it can', () => {
    const { engine } = A;
    let s = engine.submit(A.state, { type: 'vmove.start', vehicle: 't34', side: 'ru', decisionId: engine.currentDecision(A.state)!.id } as Action).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = engine.submit(s, { type: 'defPass', side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action).state;
    s = engine.submit(s, { type: 'move.step', to: 'uO5', side: 'ru', decisionId: engine.currentDecision(s)!.id } as Action).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(engine.legalActions(s, 'ge')).toContainEqual(expect.objectContaining({ type: 'reactionFire.street', unit: 'h1' }));
  });

  it('Street Fighting takes the hidden squad out of hiding (A12.31, A12.32): its attack is an activity in the vehicle\'s LOS, so the Table takes its "?" (A12.141), and the Russian seat sees it', () => {
    const { engine } = A;
    let s = engine.submit(A.state, { type: 'vmove.start', vehicle: 't34', side: 'ru', decisionId: engine.currentDecision(A.state)!.id } as Action).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = engine.submit(s, { type: 'defPass', side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action).state;
    s = engine.submit(s, { type: 'move.step', to: 'uO5', side: 'ru', decisionId: engine.currentDecision(s)!.id } as Action).state;
    const t = engine.submit(s, { type: 'reactionFire.street', unit: 'h1', side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action);
    const h1 = t.state.pieces['h1'];
    // This seed's PAATC fails (A12.141 EXC: taking a PAATC is no activity): out of hiding beneath a "?", pinned, no attack.
    expect(t.events.some((e) => e.type === 'sk3.cc.vsVehicle')).toBe(false);
    expect(h1?.tags['hip']).toBeUndefined();
    expect(h1?.tags['concealed']).toBe(true);
    // A passed PAATC: the attack is made, and the Table takes the "?" in the T-34's LOS.
    const passed = engine.submit({ ...s, pieces: { ...s.pieces, h1: { ...s.pieces['h1']!, defId: 'ge.L81' } } }, { type: 'reactionFire.street', unit: 'h1', side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action);
    expect(passed.events.some((e) => e.type === 'sk3.cc.vsVehicle')).toBe(true);
    expect(passed.state.pieces['h1']?.tags['hip']).toBeUndefined();
    expect(passed.state.pieces['h1']?.tags['concealed']).toBeUndefined();
    expect(Object.keys(redactState(engine, passed.state, 'ru').pieces)).toContain('h1');
    expect((passed.events as LoggedEvent[]).filter((e) => e.type === 'sk4.concealment.lost').map((e) => (e.payload as { reason: string }).reason)).toContain('ccReaction');
  });
});

describe('Reaction Fire in the moving vehicle\'s own Location and hidden units (D7.21; A12.3, A12.1 footnote 18)', () => {
  // The card lets the Germans hide in uO5 only, where the T-34 starts. A: a hidden 8-1 leader there (a SMC gains no
  // Control, A26.13, so the twins' Control reads alike); B: none. No other hideable
  // Location sees the T-34, so only the own-Location condition opens the offer. (A vehicle entering a hidden unit's Location
  // takes it out of hiding today; the two set up together here, as A12.41 will leave them once a hidden unit may pass its
  // PAATC and stay hidden.)
  const B = bed(['uO5'], [...t34('uO5'), far], WOODS);
  const A = bed(['uO5'], [...t34('uO5'), far, { id: 'h1', def: 'ge.L81', side: 'ge', hex: 'uO5', tags: { hip: true } }], WOODS);

  it('a hidden unit able to react, or none there: the same offers and pauses as the T-34 starts in the Location and leaves it', () => {
    const offers = twins(A, B, [{ type: 'vmove.start', vehicle: 't34' }, { type: 'move.step', to: 'uO6' }]);
    expect(offers[0]).toBeGreaterThan(0);
  });

  it('the offer lets the hidden leader react when it can', () => {
    const { engine } = A;
    const s = engine.submit(A.state, { type: 'vmove.start', vehicle: 't34', side: 'ru', decisionId: engine.currentDecision(A.state)!.id } as Action).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(engine.legalActions(s, 'ge')).toContainEqual(expect.objectContaining({ type: 'reactionFire', unit: 'h1' }));
  });

  it('the hidden leader\'s CC Reaction Fire takes it out of hiding, and the Table takes its "?" in the vehicle\'s LOS (A12.31, A12.141)', () => {
    const { engine } = A;
    const s = engine.submit(A.state, { type: 'vmove.start', vehicle: 't34', side: 'ru', decisionId: engine.currentDecision(A.state)!.id } as Action).state;
    const t = engine.submit(s, { type: 'reactionFire', unit: 'h1', side: 'ge', decisionId: engine.currentDecision(s)!.id } as Action);
    expect(t.state.pieces['h1']?.tags['hip']).toBeUndefined();
    expect(t.state.pieces['h1']?.tags['concealed']).toBeUndefined();
    expect(Object.keys(redactState(engine, t.state, 'ru').pieces)).toContain('h1');
  });
});

describe('the Starter Kit keeps its Reaction Fire offer (SK4 3.3.4): a hidden squad there is counted as before', () => {
  it('the offer opens for the hidden squad sharing the vehicle\'s hex', () => {
    const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, hiddenUnitsModule];
    const { engine, state } = makeEngine({ board: 'u', scenario: scenario(['uO5']) as never, modules: SK, startPhase: 'MPh', terrain: TERRAIN, roadHexsides: ROADS, pieces: [...t34('uO5'), far, { id: 'h1', def: 'ge.467', side: 'ge', hex: 'uO5', tags: { hip: true } }] });
    const s = engine.submit(state, { type: 'vmove.start', vehicle: 't34', side: 'ru', decisionId: engine.currentDecision(state)!.id } as Action).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
  });
});
