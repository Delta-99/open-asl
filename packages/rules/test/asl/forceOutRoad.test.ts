import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ5_DEF, CZ5_DEF_ID, CZ_DEF, CZ_DEF_ID, CZ_WINDOW, aslConcealmentModules, aslCoreModules, hiddenUnitsModule, moveState, piecesModule, redactState, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { GE_VS_BR, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A12.14's last case with A12.2 and A12.3: a vehicle set up in a woods-road (or orchard-road) hex is in Concealment Terrain
 * for HIP "and on the road afterwards", so its hidden status (the equal of concealment) is lost at once in a Good Order enemy
 * ground unit's LOS along the road (Case H). "If the only Good Order enemy unit in LOS is itself concealed, it must
 * completely forfeit its '?' momentarily ... if it opts to force the loss" (A12.14): the force-out window, opened on a public
 * condition (a "?" stack, or a Location the card lets the side hide in, with a LOS along the road to a woods-road Location
 * where the card could hold a hidden vehicle), at the start of each RPh and as soon as such a pair newly holds.
 *
 * Board z, Open Ground but zK5, a woods-road hex where the card lets the Germans hide a PzKpfw IVF2 (the test grid's LOS
 * never crosses the woods of the hex, so every LOS to it is along the road). The British concealed squad (or a Dummy stack)
 * waits in zCC5, 18 hexes off.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, hiddenUnitsModule];
const scenario = {
  ...GE_VS_BR,
  date: '20 August 1942',
  month: 8,
  forces: [
    { id: 'ge', side: 'ge', units: [{ def: 'ge.pzivf2', count: 0 }], setup: { kind: 'area', description: 'test', hexes: ['zK5'] } },
    { id: 'br', side: 'br', units: [], setup: { kind: 'area', description: 'test', hexes: ['zCC5'] } },
  ],
  ssr: [{ module: 'hidden-units', params: { side: 'ge', quota: 1 }, text: 'HIP' }],
};
const ROAD: Record<string, HexTerrainSpec> = { zK5: { terrain: 'woods', features: ['road:dirt', 'woods-road'] } };
const tank = (here = true): PieceSpec[] => (here ? [{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'zK5', tags: { vca: 0, ca: 0, hip: true } }] : []);
const realStack: PieceSpec[] = [
  { id: 'b1', def: 'br.457', side: 'br', hex: 'zCC5', tags: { concealed: true } },
  { id: 'bq', def: CZ_DEF_ID, side: 'br', hex: 'zCC5' },
];
const dummyStack: PieceSpec[] = [
  { id: 'bq', def: CZ_DEF_ID, side: 'br', hex: 'zCC5' },
  { id: 'bq2', def: CZ_DEF_ID, side: 'br', hex: 'zCC5' },
];
const BYSTANDERS: PieceSpec[] = [
  { id: 'gx', def: 'ge.467', side: 'ge', hex: 'zA10', tags: { broken: true } },
  { id: 'bx', def: 'br.457', side: 'br', hex: 'zGG1', tags: { broken: true } },
];
const bed = (pieces: PieceSpec[], opts: { phase?: string; first?: string; terrain?: Record<string, HexTerrainSpec> } = {}) =>
  makeEngine({ board: 'z', scenario: { ...scenario, firstSide: opts.first ?? 'ge' } as never, modules: ASL, startPhase: opts.phase ?? 'CCPh', terrain: { ...ROAD, ...opts.terrain }, pieces: [...pieces, ...BYSTANDERS], counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF }, seed: 'forceRoad' });
const go = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
};
const toRph = (engine: Engine, s: GameState) => go(engine, s, { type: 'endPhase' });
const answer = (engine: Engine, s: GameState, yes: boolean) => {
  expect(engine.currentDecision(s)?.kind).toBe(CZ_WINDOW);
  return go(engine, s, { type: 'cz.window', choice: { yes } });
};
const hid = (s: GameState, id: string) => s.pieces[id]?.tags['hip'] === true;
const of = (events: unknown[], type: string) => (events as LoggedEvent[]).filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** A seat's view and stream, decision ids opaque, keys sorted. */
const canon = (x: unknown) =>
  JSON.stringify(x, (k, v) => ((k === 'id' && typeof v === 'string' && /^d\d+$/.test(v)) || k === 'stack' ? 'd' : k === 'rng' ? undefined : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((key) => [key, (v as Record<string, unknown>)[key]])) : v));
const view = (engine: Engine, s: GameState, viewer: string | null) => canon({ ...redactState(engine, s, viewer), seq: 0 });
const stream = (engine: Engine, before: GameState, events: unknown[], viewer: string | null) =>
  canon(engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), before, events as LoggedEvent[]).map((e) => ({ type: e.type, payload: e.payload })));

describe('A12.14 with A12.2, A12.3: a concealed watcher may force out a hidden vehicle seen along a woods-road', () => {
  it('the British RPh opens the window; yes: the squad is shown (keeping its "?") and the tank revealed (Case H)', () => {
    const { engine, state } = bed([...tank(), ...realStack]);
    const t = toRph(engine, state);
    const d = engine.currentDecision(t.state)!;
    expect([d.kind, d.owner, (d.data as { window: string }).window, (d.data as { stacks: string[] }).stacks]).toEqual([CZ_WINDOW, 'br', 'forceOut', ['zCC5']]);
    const y = answer(engine, t.state, true);
    expect(of(y.events, 'asl.cz.shown')).toEqual([expect.objectContaining({ loc: 'zCC5', side: 'br', reason: 'forceOut' })]);
    expect(of(y.events, 'sk2.hip.unitRevealed')).toEqual([{ unit: 'pz', hex: 'zK5', reason: 'caseH' }]);
    expect([hid(y.state, 'pz'), y.state.pieces['pz']!.tags['concealed']]).toEqual([false, undefined]);
    expect(y.state.pieces['b1']!.tags['concealed']).toBe(true);
    expect(y.state.phase).toBe('RPh');
  });

  it('no: the tank stays hidden; a Dummy stack\'s yes does nothing; the tank in plain woods is never forced out', () => {
    const { engine, state } = bed([...tank(), ...realStack]);
    expect(hid(answer(engine, toRph(engine, state).state, false).state, 'pz')).toBe(true);
    const d = bed([...tank(), ...dummyStack]);
    const y = answer(d.engine, toRph(d.engine, d.state).state, true);
    expect(hid(y.state, 'pz')).toBe(true);
    expect(of(y.events, 'asl.cz.shown')).toEqual([]);
    const woods = bed([...tank(), ...realStack], { terrain: { zK5: { terrain: 'woods' } } });
    const w = toRph(woods.engine, woods.state);
    expect(woods.engine.currentDecision(w.state)?.kind).not.toBe(CZ_WINDOW);
    expect(hid(w.state, 'pz')).toBe(true);
  });

  it('a hidden unit seeing it is offered too, and comes out beneath a "?" to force it (Q&A [K33] to A12.31 & A12.32)', () => {
    const { engine, state } = bed([...tank(), { id: 'b2', def: 'br.457', side: 'br', hex: 'zCC4', tags: { hip: true } }, ...dummyStack]);
    const t = toRph(engine, state);
    expect((engine.currentDecision(t.state)!.data as { units: string[] }).units).toEqual(['b2']);
    const y = answer(engine, t.state, true);
    expect([hid(y.state, 'b2'), y.state.pieces['b2']!.tags['concealed']]).toEqual([false, true]);
    expect(hid(y.state, 'pz')).toBe(false);
  });
});

describe('Twins: the force-out window as each seat sees it, up to the public moment', () => {
  it('a real squad or a Dummy stack watching: the German seat and a spectator see the same window and stream, and the same after a "no"', () => {
    const run = (stack: PieceSpec[]) => {
      const { engine, state } = bed([...tank(), ...stack]);
      const t = toRph(engine, state);
      const n = answer(engine, t.state, false);
      return [null, 'ge'].map((v) => [stream(engine, state, t.events, v), view(engine, t.state, v), stream(engine, t.state, n.events, v), view(engine, n.state, v)].join('\n'));
    };
    expect(run(dummyStack)).toEqual(run(realStack));
  });

  it('a hidden tank on the woods-road or none at all: the British seat and a spectator see the same window and stream, and the same after a "no"', () => {
    const run = (here: boolean) => {
      const { engine, state } = bed([...tank(here), ...realStack]);
      const t = toRph(engine, state);
      expect(engine.currentDecision(t.state)?.kind).toBe(CZ_WINDOW);
      const n = answer(engine, t.state, false);
      return [null, 'br'].map((v) => [view(engine, state, v), stream(engine, state, t.events, v), view(engine, t.state, v), stream(engine, t.state, n.events, v), view(engine, n.state, v)].join('\n'));
    };
    expect(run(false)).toEqual(run(true));
  });
});

describe('"As soon as": a "?" stack moving into a LOS along the road during the MPh', () => {
  // The British stack waits in zQ5 behind the zP4-zP6 woods; zP5 sees zK5, zQ4 does not. British MPh.
  const terrain: Record<string, HexTerrainSpec> = { zP4: { terrain: 'woods' }, zP5: { terrain: 'woods' }, zP6: { terrain: 'woods' } };
  const at = (pieces: PieceSpec[]) => pieces.map((p) => (p.hex === 'zCC5' ? { ...p, hex: 'zQ5' } : p));
  const movers = (pieces: PieceSpec[]) => at(pieces).filter((p) => p.side === 'br').map((p) => p.id);
  const mph = (pieces: PieceSpec[]) => bed(at(pieces), { phase: 'MPh', first: 'br', terrain });

  it('a step into it opens the window at that MF; a step on within the same pair is not asked again', () => {
    const { engine, state } = mph([...tank(), ...realStack]);
    let s = go(engine, state, { type: 'move.start', units: movers(realStack) }).state;
    expect(engine.currentDecision(s)?.kind).not.toBe(CZ_WINDOW);
    s = go(engine, s, { type: 'move.step', to: 'zP4' }).state;
    expect((engine.currentDecision(s)!.data as { window: string }).window).toBe('forceOut');
    s = answer(engine, s, false).state;
    expect(hid(s, 'pz')).toBe(true);
    expect(moveState(engine.env(s))?.hex).toBe('zP4');
    while (engine.currentDecision(s)?.kind === 'firstFire') s = go(engine, s, { type: 'defPass' }).state;
    const on = go(engine, s, { type: 'move.step', to: 'zP5' });
    expect(engine.currentDecision(on.state)?.kind).not.toBe(CZ_WINDOW);
  });

  it('twins: a real squad or a Dummy stack stepping in, a tank there or not: the waiting seat sees the same step', () => {
    const run = (stack: PieceSpec[], here: boolean, viewer: string) => {
      const { engine, state } = mph([...tank(here), ...stack]);
      const s = go(engine, state, { type: 'move.start', units: movers(stack) }).state;
      const t = go(engine, s, { type: 'move.step', to: 'zP4' });
      return [stream(engine, s, t.events, viewer), view(engine, t.state, viewer)].join('\n');
    };
    expect(run(dummyStack, true, 'ge')).toBe(run(realStack, true, 'ge'));
    expect(run(realStack, false, 'br')).toBe(run(realStack, true, 'br'));
  });
});
