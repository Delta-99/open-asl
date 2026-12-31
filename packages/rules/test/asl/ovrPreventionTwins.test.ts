import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule, SideId } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, OVR_PREVENTION, aslConcealmentModules, aslCoreModules, hiddenUnitsModule, piecesModule, redactState, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';

/*
 * OVR Prevention and hidden Guns (ASLRB C5.64; A12.3, A12.1 footnote 18). The DEFENDER's OVR Prevention decision is a pause
 * the moving side sees, so it opens wherever the card lets the DEFENDER hide a Gun, whether one is there or not.
 * Twins: the Russian T-34 overruns a Known German squad in uO5 (woods), where the card lets the Germans (whose OB holds an
 * AT Gun) hide; A: a hidden German AT Gun and crew there as well; B: none. The Russian seat and the public view read the same steps and pauses.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, hiddenUnitsModule];
const TERRAIN: Record<string, HexTerrainSpec> = { uO4: { terrain: 'open' }, uO5: { terrain: 'woods' }, uO6: { terrain: 'open' } };
const scenario = (area: string[]) => ({
  firstSide: 'ru',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
  forces: [{ id: 'ge', side: 'ge', units: [{ def: 'ge.228c', count: 1, withSw: ['ge.AT75L'] }], setup: { kind: 'hexes', hexes: area } }],
  ssr: [{ module: 'hidden-units', params: { side: 'ge', rule: 'SSR 1' }, text: 'SSR 1' }],
});
const common: PieceSpec[] = [
  { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uO6', tags: { vca: 0, ca: 0 } },
  { id: 'k1', def: 'ge.467', side: 'ge', hex: 'uO5' },
];
// The pieces are the test's own: the force's Gun the harness places from the card is taken off (the card is what is public).
const bed = (pieces: PieceSpec[]) => {
  const g = makeEngine({ board: 'u', scenario: scenario(['uO5']) as never, modules: ASL, startPhase: 'MPh', counters: { [CZ_DEF_ID]: CZ_DEF }, terrain: TERRAIN, pieces: [...common, ...pieces], seed: 'ovr-prevention-twins', dice: Array(60).fill(3) });
  const mine = new Set([...common, ...pieces].map((p) => p.id));
  const kept = Object.fromEntries(Object.entries(g.state.pieces).filter(([id, p]) => mine.has(id) || (p.loc.kind === 'held' && mine.has(p.loc.by))));
  return { ...g, state: { ...g.state, pieces: kept } as GameState };
};
const view = (engine: Engine, s: GameState, viewer: SideId | null) => {
  const v = redactState(engine, s, viewer);
  const pieces = Object.fromEntries(Object.keys(v.pieces).sort().map((k) => [k, v.pieces[k]]));
  const move = v.ext['sk1.move'] as Record<string, unknown> | undefined;
  return JSON.stringify({ ...v, seq: 0, pieces, ext: move ? { ...v.ext, 'sk1.move': { ...move, stack: 'm' } } : v.ext }, (k, x) => (k === 'id' && typeof x === 'string' && /^d\d+$/.test(x) ? 'd' : x));
};
const stream = (e: Engine, s: GameState, events: LoggedEvent[], viewer: SideId | null) =>
  JSON.stringify(e.redactTransition(viewer, (x) => redactState(e, x, viewer), s, events).map((ev) => ({ type: ev.type, payload: ev.type === 'view.patch' ? '…' : ev.payload })), (k, v) => ((k === 'id' && typeof v === 'string' && /^d\d+$/.test(v)) || k === 'stack' ? 'd' : v));

describe('OVR Prevention and hidden Guns (C5.64; A12.3)', () => {
  const A = bed([{ id: 'c', def: 'ge.228c', side: 'ge', hex: 'uO5', tags: { hip: true } }, { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 3, hip: true } }]);
  const B = bed([]);

  it('the decision opens in both twins, and the Russian seat and the public read the same steps until the German answers', () => {
    let sa = A.state;
    let sb = B.state;
    const pass = (s: GameState, e: Engine) => {
      while (e.currentDecision(s)?.owner === 'ge') s = e.submit(s, { type: 'defPass', side: 'ge', decisionId: e.currentDecision(s)!.id } as Action).state;
      return s;
    };
    sa = pass(A.engine.submit(sa, { type: 'vmove.start', vehicle: 't34', side: 'ru', decisionId: A.engine.currentDecision(sa)!.id } as Action).state, A.engine);
    sb = pass(B.engine.submit(sb, { type: 'vmove.start', vehicle: 't34', side: 'ru', decisionId: B.engine.currentDecision(sb)!.id } as Action).state, B.engine);
    for (const v of ['ru', null] as const) expect(view(A.engine, sa, v)).toBe(view(B.engine, sb, v));
    const stepA = A.engine.legalActions(sa, 'ru').find((x) => x.type === 'move.step' && x['to'] === 'uO5' && !!x['vovr'])!;
    const stepB = B.engine.legalActions(sb, 'ru').find((x) => x.type === 'move.step' && x['to'] === 'uO5' && !!x['vovr'])!;
    expect(stepA).toBeDefined();
    expect({ ...stepA, decisionId: 'd' }).toEqual({ ...stepB, decisionId: 'd' });
    // The entry itself (and the A12.41 window it raises for the hidden units entered) is the concealment rules' to keep alike;
    // from the Prevention decision on, the twins must read the same.
    let ta = A.engine.submit(sa, stepA);
    let tb = B.engine.submit(sb, stepB);
    for (let i = 0; i < 4 && A.engine.currentDecision(ta.state)?.kind !== OVR_PREVENTION; i++) ta = A.engine.timeout(ta.state)!;
    for (let i = 0; i < 4 && B.engine.currentDecision(tb.state)?.kind !== OVR_PREVENTION; i++) tb = B.engine.timeout(tb.state)!;
    expect(A.engine.currentDecision(ta.state)).toMatchObject({ kind: OVR_PREVENTION, owner: 'ge' });
    expect(B.engine.currentDecision(tb.state)).toMatchObject({ kind: OVR_PREVENTION, owner: 'ge' });
    // Only the twin with the Gun has a shot to take; the other may only pass.
    expect(A.engine.legalActions(ta.state, 'ge').some((x) => x.type === 'ovr.prevent')).toBe(true);
    expect(B.engine.legalActions(tb.state, 'ge').map((x) => x.type)).toEqual(['ovr.preventPass']);
    // Both pass: still the same for the Russian.
    const pa = A.engine.submit(ta.state, { type: 'ovr.preventPass', side: 'ge', decisionId: A.engine.currentDecision(ta.state)!.id } as Action);
    const pb = B.engine.submit(tb.state, { type: 'ovr.preventPass', side: 'ge', decisionId: B.engine.currentDecision(tb.state)!.id } as Action);
    for (const v of ['ru', null] as const) expect(stream(A.engine, ta.state, pa.events as LoggedEvent[], v)).toBe(stream(B.engine, tb.state, pb.events as LoggedEvent[], v));
  });
});
