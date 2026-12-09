import { describe, expect, it } from 'vitest';
import type { Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, CZ_WINDOW, aslConcealmentModules, aslCoreModules, czAt, piecesModule, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { testFire } from './helpers';

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testFire];
const sides = (first: string) => ({
  firstSide: first,
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
});
const cz = (id: string, side: string, hex: string): PieceSpec => ({ id, def: CZ_DEF_ID, side, hex });
const bed = (pieces: PieceSpec[], opts: { first?: string; phase?: string; dice?: number[] } = {}) =>
  makeEngine({ board: 'z', scenario: sides(opts.first ?? 'ru'), modules: ASL, startPhase: opts.phase ?? 'PFPh', pieces, counters: { [CZ_DEF_ID]: CZ_DEF }, ...(opts.dice ? { dice: opts.dice } : {}) });
const events = (t: { events: unknown[] }, type: string) => (t.events as LoggedEvent[]).filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const fire = (engine: Engine, s: GameState, units: string[], target: string) => act(engine, s, { type: 'test.fire', decl: { units, sw: [], target }, mode: 'prep' } as never);
const answer = (engine: Engine, s: GameState, choice: Record<string, unknown>) => act(engine, s, { type: 'cz.window', choice } as never);

/** A concealed German squad (so no Good Order German sees the target) fires at a Russian "?" stack two hexes off. */
const shoot = (russians: PieceSpec[], dice: number[]) =>
  bed([...russians, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK3', tags: { concealed: true } }, cz('gq', 'ge', 'zK3')], { first: 'ge', dice });

describe('A12.14 the Checks window: "the owner declares how many DRs"', () => {
  const dummies = [cz('d1', 'ru', 'zK5'), cz('d2', 'ru', 'zK5'), cz('d3', 'ru', 'zK5')];
  const real = [{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true } }, cz('q1', 'ru', 'zK5'), cz('q2', 'ru', 'zK5')] as PieceSpec[];

  /** Plays the shot, answering the windows: strip "no", then the Checks window's choice. */
  function play(russians: PieceSpec[], n: number) {
    const { engine, state } = shoot(russians, [1, 2, 1, 1, 1, 1, 1, 1, 1, 1]);
    let t = fire(engine, state, ['g1'], 'zK5');
    const asked: { window: unknown; owner: string; german: unknown }[] = [];
    for (let k = 0; k < 4 && engine.currentDecision(t.state)?.kind === CZ_WINDOW; k++) {
      const d = engine.currentDecision(t.state)!;
      const w = (d.data as { window: string }).window;
      const { id: _id, ...german } = redactState(engine, t.state, 'ge').decisions.at(-1)!;
      void _id;
      asked.push({ window: w, owner: d.owner, german });
      t = answer(engine, t.state, w === 'checks' ? { n } : { yes: false });
    }
    return { engine, t, asked };
  }

  it('opens alike on a Dummy stack and a real one out of every Good Order LOS, and the German sees the same window', () => {
    const a = play(dummies, 1);
    const b = play(real, 1);
    expect(a.asked.map((x) => x.window)).toContain('checks');
    // Up to the checks, which the rules make public (a real unit's MC can break it), the windows read alike.
    // Decision ids count the setup's events, which differ between the twins; online a view carries keyed hashes of them.
    const noIds = (v: unknown) => JSON.parse(JSON.stringify(v, (k, x) => (k === 'decisionId' || k === 'id' ? undefined : x)));
    const upTo = (l: typeof a.asked) => noIds(l.slice(0, l.findIndex((x) => x.window === 'checks') + 1).map((x) => [x.window, x.owner, x.german]));
    expect(upTo(a.asked)).toEqual(upTo(b.asked));
    // No German view holds the Russian's answers (a suspended resolution's record stays on the server).
    expect(JSON.stringify(a.asked.map((x) => x.german))).not.toMatch(/answers|choice/);
    // The German's copy of the window names only its kind and the Location.
    const ge = a.asked.find((x) => x.window === 'checks')!.german as { data: Record<string, unknown> };
    expect(Object.keys(ge.data).sort()).toEqual(['loc', 'window']);
  });

  it('the Dummy stack rolls the number of checks declared, one die pair each, and goes on the first failure', () => {
    for (const n of [1, 2]) {
      const { t } = play(dummies, n);
      const checks = events(t, 'dice.rolled').filter((e) => /MC for d\d/.test(String(e['label'])));
      expect(checks).toHaveLength(n);
    }
  });

  it('a K/KIA or a result in a Good Order LOS opens no window (the outcome needs no declaration)', () => {
    const { engine, state } = bed([...dummies, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK4' }], { first: 'ge', dice: [1, 1] });
    const t = fire(engine, state, ['g1'], 'zK5');
    expect(engine.currentDecision(t.state)?.kind).not.toBe(CZ_WINDOW);
    expect(czAt(engine.env(t.state), 'zK5', 'ru')).toHaveLength(0);
  });
});

describe('A12.14 the Strip window: a concealed watcher may forfeit its "?" momentarily', () => {
  it('a concealed German firing with only a concealed Russian in LOS keeps its "?" unless the Russian strips it; the strip shows the Russian unit and keeps its "?"', () => {
    for (const yes of [false, true]) {
      const { engine, state } = bed(
        [
          { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK7', tags: { concealed: true } },
          cz('q1', 'ru', 'zK7'),
          { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK3', tags: { concealed: true } },
          cz('gq', 'ge', 'zK3'),
          { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zA10', tags: { broken: true } },
        ],
        { first: 'ge', dice: [6, 6, 6, 6] },
      );
      let t = fire(engine, state, ['g1'], 'zK7');
      const d = engine.currentDecision(t.state)!;
      expect([d.kind, d.owner, (d.data as { window: string }).window]).toEqual([CZ_WINDOW, 'ru', 'strip']);
      t = answer(engine, t.state, { yes });
      expect(t.state.pieces['g1']!.tags['concealed'] === true).toBe(!yes);
      expect(t.state.pieces['r1']!.tags['concealed']).toBe(true);
      expect(events(t, 'asl.cz.shown').map((e) => e['def'])).toEqual(yes ? ['ru.447'] : []);
    }
  });

  it('a Dummy watcher answering yes strips nothing: the window looks the same as a real one\'s to the German', () => {
    const run = (russians: PieceSpec[]) => {
      const { engine, state } = bed([...russians, { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK3', tags: { concealed: true } }, cz('gq', 'ge', 'zK3')], { first: 'ge', dice: [6, 6, 6, 6] });
      let t = fire(engine, state, ['g1'], 'zK7');
      const { id: _id, ...seen } = redactState(engine, t.state, 'ge').decisions.at(-1)!;
      void _id;
      t = answer(engine, t.state, { yes: true });
      return { seen, concealed: t.state.pieces['g1']!.tags['concealed'] };
    };
    const real = run([{ id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK7', tags: { concealed: true } }, cz('q1', 'ru', 'zK7')]);
    const dummy = run([cz('d1', 'ru', 'zK7'), cz('d2', 'ru', 'zK7')]);
    expect(dummy.seen).toEqual(real.seen);
    expect(real.concealed).toBeUndefined();
    expect(dummy.concealed).toBe(true);
  });
});

describe('A12.14 the Strip window\'s public condition with a card that lets the Russian hide units (A12.3)', () => {
  /**
   * A concealed German fires at a broken Russian (so no Good Order Russian sees it); the card hides Russians set up in `area`,
   * which is woods: the card names no terrain, so HIP is limited to Concealment Terrain (A12.3).
   */
  const run = (area: string[], hidden: boolean) => {
    const g = makeEngine({
      board: 'z',
      scenario: { ...sides('ge'), forces: [{ id: 'ru', side: 'ru', units: [], setup: { kind: 'area', description: 'test', hexes: area } }], ssr: [{ module: 'hidden-units', params: { side: 'ru', quota: 1 }, text: 'HIP' }] },
      modules: ASL,
      terrain: Object.fromEntries(area.map((h) => [h, { terrain: 'woods' }])),
      startPhase: 'PFPh',
      counters: { [CZ_DEF_ID]: CZ_DEF },
      dice: [6, 6, 6, 6],
      pieces: [
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zK7', tags: { broken: true } },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK3', tags: { concealed: true } },
        cz('gq', 'ge', 'zK3'),
        ...(hidden ? [{ id: 'h1', def: 'ru.447', side: 'ru', hex: area[0]!, tags: { hip: true } }] : []),
      ],
    });
    const t = fire(g.engine, g.state, ['g1'], 'zK7');
    const d = g.engine.currentDecision(t.state);
    const { id: _id, ...seen } = redactState(g.engine, t.state, 'ge').decisions.at(-1) ?? { id: '' };
    void _id;
    return { window: d?.kind === CZ_WINDOW ? (d.data as { window: string }).window : null, seen };
  };

  it('no window when no Location the card lets the Russian hide in sees the German within 16 hexes; one, alike, when one does', () => {
    // Twenty-odd hexes off: no hidden unit could see the shot, so no wait (with or without one there).
    expect(run(['zGG2'], false).window).toBeNull();
    expect(run(['zGG2'], true).window).toBeNull();
    // Beside the shot: the window opens whether or not a hidden unit is there, and the German sees the same.
    const empty = run(['zK1'], false);
    const held = run(['zK1'], true);
    expect(empty.window).toBe('strip');
    expect(held.window).toBe('strip');
    expect(held.seen).toEqual(empty.seen);
  });
});
