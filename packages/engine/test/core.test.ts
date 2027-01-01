import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  Engine,
  Layer,
  RuleError,
  buildRuleset,
  hashValue,
  type Action,
  type RuleModule,
} from '../src';

declare module '../src' {
  interface QueryCatalog {
    'toy.drm': { ctx: { target: string; moving: boolean }; value: number };
    'toy.list': { ctx: { target: string; seen?: Set<string> }; value: string[] };
  }
}

/**
 * A tiny game: the active side may "shoot" (roll 2d6 + DRM) or "pass".
 * Turn passes to the other side; the game ends after 6 decisions.
 */
const toyCore: RuleModule = {
  id: 'toy.core',
  install(r) {
    r.event<{ by: string; total: number }>({
      type: 'toy.shot',
      apply(d, p) {
        const log = (d.ext['toy'] as { shots: number[] } | undefined) ?? { shots: [] };
        log.shots.push(p.total);
        d.ext['toy'] = log;
      },
    });
    r.event<{ attacker: string; turn: number }>({
      type: 'toy.turn',
      apply(d, p) {
        d.attacker = p.attacker;
        d.turn = p.turn;
        d.phase = 'main';
      },
    });
    const nextTurn = (ctx: Parameters<NonNullable<Parameters<typeof r.action>[0]['resolve']>>[0]) => {
      ctx.popDecision();
      if (ctx.state.turn >= 6) {
        ctx.endGame({ winner: null, reason: 'turn limit' });
        return;
      }
      const other = ctx.state.sides.find((s) => s !== ctx.state.attacker)!;
      ctx.emit('toy.turn', { attacker: other, turn: ctx.state.turn + 1 });
      ctx.pushDecision({ kind: 'main', owner: other, deadlineClass: 'turn' });
    };
    r.action<Action & { target: string; moving?: boolean }>({
      type: 'shoot',
      decisionKinds: ['main'],
      legal: () => [{ type: 'shoot', target: 'h1' }],
      validate: (_env, a) => (a.target ? null : 'target required'),
      resolve(ctx, a) {
        const drm = ctx.query('toy.drm', { target: a.target, moving: !!a.moving }, 0);
        const dr = ctx.roll('toy shot');
        ctx.emit('toy.shot', { by: a.side, total: dr.total + drm });
        nextTurn(ctx);
      },
    });
    r.action({
      type: 'pass',
      decisionKinds: ['main'],
      legal: () => [{ type: 'pass' }],
      resolve: (ctx) => nextTurn(ctx),
    });
    r.setup({
      id: 'toy.start',
      run(ctx) {
        ctx.emit('toy.turn', { attacker: ctx.state.attacker, turn: 1 });
        ctx.pushDecision({ kind: 'main', owner: ctx.state.attacker, deadlineClass: 'turn' });
      },
    });
  },
};

const toyTerrain: RuleModule = {
  id: 'toy.terrain',
  requires: ['toy.core'],
  install(r) {
    r.contribute({
      id: 'toy.tem.building',
      query: 'toy.drm',
      label: '+3 stone building',
      apply: (v) => v + 3,
    });
    r.contribute({
      id: 'toy.ffmo',
      query: 'toy.drm',
      label: '-1 FFMO',
      when: (c) => c.moving,
      apply: (v) => v - 1,
    });
    r.contribute({
      id: 'toy.halve',
      query: 'toy.drm',
      layer: Layer.Multiply,
      apply: (v) => v * 2,
      label: 'x2',
    });
  },
};

const engineFor = (mods: RuleModule[], forcedDice?: number[]) =>
  new Engine(buildRuleset('toy', mods), {}, forcedDice ? { forcedDice } : {});

const start = (e: Engine, seed = 'seed-1') =>
  e.createGame({ scenarioId: 'toy', sides: ['ger', 'rus'], attacker: 'ger', seed }).state;

describe('ruleset building', () => {
  it('rejects duplicate ids unless disabled first', () => {
    const dup: RuleModule = {
      id: 'dup',
      install: (r) => r.contribute({ id: 'toy.ffmo', query: 'toy.drm', apply: (v) => v }),
    };
    expect(() => buildRuleset('x', [toyCore, toyTerrain, dup])).toThrow(/already registered/);
    const override: RuleModule = {
      id: 'override',
      install(r) {
        r.disable('toy.ffmo');
        r.contribute({ id: 'toy.ffmo', query: 'toy.drm', apply: (v) => v - 5 });
      },
    };
    expect(() => buildRuleset('x', [toyCore, toyTerrain, override])).not.toThrow();
  });

  it('enforces module ordering via requires', () => {
    expect(() => buildRuleset('x', [toyTerrain, toyCore])).toThrow(/requires "toy.core"/);
  });

  it('pins a version hash that changes with the module list', () => {
    const a = buildRuleset('x', [toyCore]);
    const b = buildRuleset('x', [toyCore, toyTerrain]);
    expect(a.versionHash).not.toEqual(b.versionHash);
    expect(buildRuleset('x', [toyCore]).versionHash).toEqual(a.versionHash);
  });
});

describe('procedures', () => {
  it('lets later modules wrap an earlier procedure', () => {
    const base: RuleModule = {
      id: 'p.base',
      install: (r) => r.procedure<(n: number) => number>('calc', () => (n) => n + 1),
    };
    const wrap: RuleModule = {
      id: 'p.wrap',
      install: (r) => r.procedure<(n: number) => number>('calc', (next) => (n) => next!(n) * 10),
    };
    const rs = buildRuleset('p', [base, wrap]);
    expect((rs.procedures.get('calc') as (n: number) => number)(1)).toBe(20);
  });
});

describe('query pipeline', () => {
  it('applies contributions by layer and explains each step', () => {
    const e = engineFor([toyCore, toyTerrain]);
    const s = start(e);
    const res = e.query(s, 'toy.drm', { target: 'h', moving: true }, 0);
    expect(res.value).toBe(4); // (0 + 3 - 1) * 2
    expect(res.trace.map((t) => t.label)).toEqual(['+3 stone building', '-1 FFMO', 'x2']);
  });

  it('lets later modules suppress a contribution conditionally', () => {
    const hindrance: RuleModule = {
      id: 'toy.hindrance',
      install: (r) =>
        r.suppress({ id: 'toy.hindrance-negates-ffmo', target: 'toy.ffmo', when: (c: { target: string }) => c.target === 'grain' }),
    };
    const e = engineFor([toyCore, toyTerrain, hindrance]);
    const s = start(e);
    expect(e.query(s, 'toy.drm', { target: 'grain', moving: true }, 0).value).toBe(6);
    const traced = e.query(s, 'toy.drm', { target: 'grain', moving: true }, 0).trace;
    expect(traced.find((t) => t.id === 'toy.ffmo')?.suppressedBy).toBe('toy.hindrance-negates-ffmo');
    expect(e.query(s, 'toy.drm', { target: 'open', moving: true }, 0).value).toBe(4);
  });

  it('gives a query the same value as its explanation, suppressions included', () => {
    const hindrance: RuleModule = {
      id: 'toy.hindrance',
      install(r) {
        r.suppress({ id: 'toy.never', target: 'toy.ffmo', when: () => false });
        r.suppress({ id: 'toy.grain', target: 'toy.ffmo', when: (c: { target: string }) => c.target === 'grain' });
      },
    };
    const e = engineFor([toyCore, toyTerrain, hindrance]);
    const env = e.env(start(e));
    for (const target of ['grain', 'open']) {
      for (const moving of [true, false]) {
        expect(env.query('toy.drm', { target, moving }, 1)).toBe(env.explain('toy.drm', { target, moving }, 1).value);
      }
    }
    expect(env.explain('toy.drm', { target: 'grain', moving: true }, 0).trace.find((t) => t.id === 'toy.ffmo')?.suppressedBy).toBe('toy.grain');
  });

  it('keeps a pure query per state: asked again, its contributions are not run again', () => {
    let runs = 0;
    const pure: RuleModule = {
      id: 'toy.pure',
      install(r) {
        r.pure('toy.drm');
        r.pure('toy.list');
        r.contribute({ id: 'toy.count', query: 'toy.drm', apply: (v) => (runs++, v) });
        r.contribute({ id: 'toy.list', query: 'toy.list', apply: (v, c) => (runs++, c.target === 'none' ? v : [...v, c.target]) });
      },
    };
    const e = engineFor([toyCore, toyTerrain, pure]);
    const s = start(e);
    const env = e.env(s);
    expect(env.query('toy.drm', { target: 'h', moving: true }, 0)).toBe(4);
    expect(e.env(s).query('toy.drm', { target: 'h', moving: true }, 0)).toBe(4);
    expect(runs).toBe(1);
    // Another context, another base, another state: worked out anew.
    expect(env.query('toy.drm', { target: 'h', moving: false }, 0)).toBe(6);
    expect(env.query('toy.drm', { target: 'h', moving: true }, 1)).toBe(6);
    expect(e.env({ ...s }).query('toy.drm', { target: 'h', moving: true }, 0)).toBe(4);
    expect(runs).toBe(4);
    // A list answer: each caller gets its own copy.
    const a = env.query('toy.list', { target: 'x' }, ['b']);
    a.push('mutated');
    expect(env.query('toy.list', { target: 'x' }, ['b'])).toEqual(['b', 'x']);
    expect(runs).toBe(5);
    // The answer that is the base itself is the caller's own base.
    const base = ['b'];
    env.query('toy.list', { target: 'none' }, ['b']);
    expect(env.query('toy.list', { target: 'none' }, base)).toBe(base);
    expect(runs).toBe(6);
    // A context that is not plain data (a Set) is never kept.
    env.query('toy.list', { target: 'y', seen: new Set(['a']) }, []);
    env.query('toy.list', { target: 'y', seen: new Set(['b']) }, []);
    expect(runs).toBe(8);
    // explain() always works it out, for its trace.
    expect(env.explain('toy.drm', { target: 'h', moving: true }, 0).trace.length).toBeGreaterThan(0);
    expect(runs).toBe(9);
  });

  it('lets a scenario SSR module remove a rule outright', () => {
    const ssr: RuleModule = { id: 'ssr.no-ffmo', install: (r) => r.disable('toy.ffmo') };
    const e = engineFor([toyCore, toyTerrain, ssr]);
    expect(e.query(start(e), 'toy.drm', { target: 'h', moving: true }, 0).value).toBe(6);
  });
});

describe('decisions and actions', () => {
  it('only accepts actions from the decision owner', () => {
    const e = engineFor([toyCore]);
    const s = start(e);
    const d = e.currentDecision(s)!;
    expect(() => e.submit(s, { type: 'pass', side: 'rus', decisionId: d.id })).toThrow(RuleError);
    expect(() => e.submit(s, { type: 'pass', side: 'ger', decisionId: 'stale' })).toThrow(/stale/);
    const next = e.submit(s, { type: 'pass', side: 'ger', decisionId: d.id }).state;
    expect(e.currentDecision(next)?.owner).toBe('rus');
  });

  it('lists legal actions only for the side being asked', () => {
    const e = engineFor([toyCore]);
    const s = start(e);
    expect(e.legalActions(s, 'rus')).toEqual([]);
    expect(e.legalActions(s, 'ger').map((a) => a.type).sort()).toEqual(['pass', 'shoot']);
  });

  it('enumerates selected action types without invoking other generators', () => {
    let calls = 0;
    const extra: RuleModule = {
      id: 'toy.costly',
      install: (r) => r.action({
        type: 'costly',
        decisionKinds: ['main'],
        legal: () => { calls++; return [{ type: 'costly' }]; },
        resolve: () => {},
      }),
    };
    const e = engineFor([toyCore, extra]);
    const s = start(e);
    const all = e.legalActions(s, 'ger');
    calls = 0;
    expect(e.legalActions(s, 'ger', ['pass', 'shoot', 'shoot', 'missing'])).toEqual(
      all.filter((a) => a.type !== 'costly'),
    );
    expect(e.legalActions(s, 'ger', [])).toEqual([]);
    expect(e.legalActions(s, 'rus', ['costly'])).toEqual([]);
    expect(e.legalActions({ ...s, result: { winner: 'ger', reason: 'done' } }, 'ger', ['costly'])).toEqual([]);
    expect(calls).toBe(0);
    expect(e.legalActions(s, 'ger')).toEqual(all);
    expect(calls).toBe(1);
  });

  it('runs triggers and replacement effects', () => {
    const extras: RuleModule = {
      id: 'toy.extras',
      install(r) {
        r.event<{ n: number }>({
          type: 'toy.bonus',
          apply(d, p) {
            d.ext['bonus'] = ((d.ext['bonus'] as number) ?? 0) + p.n;
          },
        });
        r.on<{ total: number }>({
          id: 'toy.bonus-on-high',
          event: 'toy.shot',
          handler(ctx, ev) {
            if (ev.payload.total >= 10) ctx.emit('toy.bonus', { n: 1 });
          },
        });
        // Replacement: shots are capped at 12.
        r.replace<{ by: string; total: number }>({
          id: 'toy.cap',
          event: 'toy.shot',
          when: (_env, ev) => ev.payload.total > 12,
          replace: (_env, ev) => [{ ...ev, payload: { ...ev.payload, total: 12 } }],
        });
      },
    };
    const e = engineFor([toyCore, toyTerrain, extras], [6, 6]);
    const s = start(e);
    const t = e.submit(s, { type: 'shoot', side: 'ger', decisionId: e.currentDecision(s)!.id, target: 'x' });
    expect((t.state.ext['toy'] as { shots: number[] }).shots).toEqual([12]); // 12 + 6 capped
    expect(t.state.ext['bonus']).toBe(1);
    expect(t.events.map((ev) => ev.type)).toContain('dice.rolled');
  });

  it('auto-resolves decisions via standing orders / timeouts', () => {
    const autoPass: RuleModule = {
      id: 'toy.autopass',
      install: (r) =>
        r.autoResolver({
          id: 'toy.rus-autopass',
          decisionKind: 'main',
          resolve: (_env, d) => (d.owner === 'rus' ? { type: 'pass' } : null),
        }),
    };
    const e = engineFor([toyCore, autoPass]);
    const s = start(e);
    const t = e.submit(s, { type: 'pass', side: 'ger', decisionId: e.currentDecision(s)!.id });
    expect(e.currentDecision(t.state)?.owner).toBe('ger');
    expect(t.state.turn).toBe(3);
  });
});

describe('determinism and replay', () => {
  const playOut = (seed: string) => {
    const e = engineFor([toyCore, toyTerrain]);
    let { state, events } = e.createGame({ scenarioId: 'toy', sides: ['ger', 'rus'], attacker: 'ger', seed });
    const all = [...events];
    while (!state.result) {
      const d = e.currentDecision(state)!;
      const t = e.submit(state, { type: 'shoot', side: d.owner, decisionId: d.id, target: 'h', moving: true });
      state = t.state;
      all.push(...t.events);
    }
    return { e, state, all };
  };

  it('produces identical states for identical seeds', () => {
    expect(hashValue(playOut('alpha').state)).not.toEqual(hashValue(playOut('beta').state));
    fc.assert(
      fc.property(fc.string(), (seed) => {
        const first = playOut(seed);
        const replay = playOut(seed);
        expect(replay.state).toEqual(first.state);
        expect(replay.all).toEqual(first.all);
      }),
      { numRuns: 25 },
    );
  });

  it('re-folding the event log reproduces the final state', () => {
    const { e, state, all } = playOut('replay');
    const init = { scenarioId: 'toy', sides: ['ger', 'rus'], attacker: 'ger', seed: 'replay' };
    const refolded = e.applyEvents(e.initialState(init), all);
    expect(refolded).toEqual(state);
    expect(all.length).toBe(state.seq);
  });
});

describe('suspending a resolution for a choice (ctx.suspend, ctx.answer)', () => {
  /**
   * A "volley" rolls three dice in turn; on a 6 the target's owner chooses keep or drop, and that choice changes what the
   * later rolls add (a later roll is doubled after a kept 6). The rest of the volley waits for each answer.
   */
  const volley: RuleModule = {
    id: 'toy.volley',
    install(r) {
      r.event<{ total: number; asked: number }>({ type: 'toy.volley', apply(d, p) { d.ext['volley'] = p; } });
      r.action<Action>({
        type: 'volley',
        decisionKinds: ['main'],
        resolve(ctx) {
          let total = 0;
          let double = false;
          let asked = 0;
          for (let i = 0; i < 3; i++) {
            const v = ctx.roll(`volley ${i}`, 1).total * (double ? 2 : 1);
            total += v;
            if (v % 6 === 0) {
              asked++;
              const a = ctx.answer() ?? ctx.suspend({ kind: 'keep6', owner: 'b', deadlineClass: 'interrupt', data: { roll: i } });
              double = (a as Action & { keep: boolean }).keep;
              if (!double) total -= v;
            }
          }
          ctx.emit('toy.volley', { total, asked });
          ctx.popDecision();
          ctx.endGame({ winner: null, reason: 'done' });
        },
      });
      r.action<Action & { keep: boolean }>({
        type: 'keep6',
        decisionKinds: ['keep6'],
        legal: () => [{ type: 'keep6', keep: true }, { type: 'keep6', keep: false }],
        resolve: () => {
          throw new Error('answered through the suspended resolution');
        },
      });
      r.autoResolver({ id: 'toy.keep6', decisionKind: 'keep6', resolve: (_env, _d, reason) => (reason === 'timeout' ? { type: 'keep6', keep: true } : null) });
    },
  };
  const make = (dice: number[]) => {
    const engine = new Engine(buildRuleset('toy', [toyCore, volley]), {}, { forcedDice: dice });
    const { state } = engine.createGame({ scenarioId: 's', sides: ['a', 'b'], attacker: 'a', seed: 'x' });
    return { engine, state };
  };

  it('asks each choice in turn, then resolves the whole volley once with the same dice and the answers', () => {
    const { engine, state } = make([6, 3, 2]);
    let t = engine.submit(state, { type: 'volley', side: 'a', decisionId: state.decisions[0]!.id });
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'keep6', owner: 'b', data: { roll: 0 } });
    // Nothing of the volley is kept while it waits: no dice, no result.
    expect(t.events.some((e) => e.type === 'dice.rolled')).toBe(false);
    t = engine.submit(t.state, { type: 'keep6', keep: true, side: 'b', decisionId: engine.currentDecision(t.state)!.id });
    // Kept: the 3 that follows is doubled (6), so it asks again for the second roll.
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'keep6', data: { roll: 1 } });
    t = engine.submit(t.state, { type: 'keep6', keep: false, side: 'b', decisionId: engine.currentDecision(t.state)!.id });
    expect(t.state.ext['volley']).toEqual({ total: 6 + 2, asked: 2 });
    expect(t.events.filter((e) => e.type === 'dice.rolled').length).toBe(3);
    expect(t.state.result).not.toBeNull();
  });

  it('a timeout gives the default answer', () => {
    const { engine, state } = make([6, 1, 1]);
    let t = engine.submit(state, { type: 'volley', side: 'a', decisionId: state.decisions[0]!.id });
    t = engine.timeout(t.state)!;
    expect(t.state.ext['volley']).toEqual({ total: 6 + 2 + 2, asked: 1 });
  });
});

describe('after-action hooks (RuleBuilder.afterAction)', () => {
  type Seen = { hook: string; shots: number; decisions: number }[];
  const seen = (s: { ext: Record<string, unknown> }) => (s.ext['after'] as Seen | undefined) ?? [];
  /** Two hooks, registered late-first, each recording what it saw; a trigger on every shot, part of the action's effects. */
  const hooks: RuleModule = {
    id: 'toy.after',
    install(r) {
      r.event<{ hook: string; shots: number; decisions: number }>({
        type: 'toy.after',
        apply(d, p) {
          d.ext['after'] = [...((d.ext['after'] as Seen | undefined) ?? []), p];
        },
      });
      r.event<Record<string, never>>({ type: 'toy.echo', apply(d) { d.ext['echo'] = ((d.ext['echo'] as number | undefined) ?? 0) + 1; } });
      r.on({ id: 'toy.echoShot', event: 'toy.shot', handler: (ctx) => ctx.emit('toy.echo', {}) });
      const record = (hook: string) => (ctx: Parameters<NonNullable<Parameters<typeof r.afterAction>[0]['run']>>[0]) => {
        const shots = (ctx.state.ext['toy'] as { shots: number[] } | undefined)?.shots.length ?? 0;
        ctx.emit('toy.after', { hook, shots, decisions: ctx.state.decisions.length });
      };
      r.afterAction({ id: 'toy.late', priority: 10, run: record('late') });
      r.afterAction({ id: 'toy.early', priority: -10, run: record('early') });
    },
  };

  it('runs every hook once per resolved action, in priority order, after all of its effects', () => {
    const engine = engineFor([toyCore, hooks], [3, 4]);
    const state = start(engine);
    // createGame is no action: no hook ran.
    expect(seen(state)).toEqual([]);
    const t = engine.submit(state, { type: 'shoot', target: 'h1', side: 'ger', decisionId: state.decisions[0]!.id });
    // The shot, its trigger and the next decision all came first; then the hooks, lowest priority first.
    expect(t.events.map((e) => e.type)).toEqual(['dice.rolled', 'toy.shot', 'toy.echo', 'decision.popped', 'toy.turn', 'decision.pushed', 'toy.after', 'toy.after']);
    expect(seen(t.state)).toEqual([
      { hook: 'early', shots: 1, decisions: 1 },
      { hook: 'late', shots: 1, decisions: 1 },
    ]);
    const t2 = engine.submit(t.state, { type: 'pass', side: 'rus', decisionId: t.state.decisions[0]!.id });
    expect(seen(t2.state).map((x) => x.hook)).toEqual(['early', 'late', 'early', 'late']);
  });

  it('a disabled hook is gone', () => {
    const off: RuleModule = { id: 'toy.off', install: (r) => r.disable('toy.late') };
    const engine = engineFor([toyCore, hooks, off], [3, 4]);
    const state = start(engine);
    const t = engine.submit(state, { type: 'pass', side: 'ger', decisionId: state.decisions[0]!.id });
    expect(seen(t.state).map((x) => x.hook)).toEqual(['early']);
  });

  it('is not run once the game has ended', () => {
    const engine = engineFor([toyCore, hooks]);
    let state = start(engine);
    for (let i = 0; i < 6; i++) state = engine.submit(state, { type: 'pass', side: state.decisions[0]!.owner, decisionId: state.decisions[0]!.id }).state;
    expect(state.result).not.toBeNull();
    // Five actions left the game going (two hooks each); the sixth ended it.
    expect(seen(state)).toHaveLength(10);
  });

  /** A hook that, after a shot of 7 or more, asks the other side to "confirm" it, and records the answer. */
  const asking: RuleModule = {
    id: 'toy.ask',
    install(r) {
      r.event<{ shot: number; ok: boolean }>({ type: 'toy.confirmed', apply(d, p) { d.ext['confirmed'] = p; } });
      r.event<Record<string, never>>({ type: 'toy.hookRan', apply(d) { d.ext['hookRuns'] = ((d.ext['hookRuns'] as number | undefined) ?? 0) + 1; } });
      r.action<Action & { ok: boolean }>({
        type: 'confirm',
        decisionKinds: ['confirm'],
        legal: () => [{ type: 'confirm', ok: true }, { type: 'confirm', ok: false }],
        resolve: () => {
          throw new Error('answered through the suspended resolution');
        },
      });
      r.afterAction({
        id: 'toy.confirm',
        run(ctx) {
          ctx.emit('toy.hookRan', {});
          const shots = (ctx.state.ext['toy'] as { shots: number[] } | undefined)?.shots ?? [];
          const last = shots[shots.length - 1];
          if (last === undefined || last < 7 || ctx.state.ext['confirmed']) return;
          const a = (ctx.answer() ?? ctx.suspend({ kind: 'confirm', owner: 'rus', deadlineClass: 'interrupt' })) as Action & { ok: boolean };
          ctx.emit('toy.confirmed', { shot: last, ok: a.ok });
        },
      });
    },
  };

  it('a hook may suspend the action: once answered, the action resolves again with the same dice and the hook gets the answer', () => {
    const engine = engineFor([toyCore, asking], [5, 6]);
    const state = start(engine);
    let t = engine.submit(state, { type: 'shoot', target: 'h1', side: 'ger', decisionId: state.decisions[0]!.id });
    // Nothing of the action is kept while the question waits.
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'confirm', owner: 'rus' });
    expect(t.events.some((e) => e.type === 'dice.rolled' || e.type === 'toy.shot' || e.type === 'toy.hookRan')).toBe(false);
    t = engine.submit(t.state, { type: 'confirm', ok: false, side: 'rus', decisionId: engine.currentDecision(t.state)!.id });
    expect(t.events.filter((e) => e.type === 'dice.rolled').map((e) => (e.payload as { dice: number[] }).dice)).toEqual([[5, 6]]);
    expect(t.state.ext['toy']).toEqual({ shots: [11] });
    expect(t.state.ext['confirmed']).toEqual({ shot: 11, ok: false });
    expect(t.state.ext['hookRuns']).toBe(1);
    // The turn passed as the shot's own resolution says.
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'main', owner: 'rus' });
  });

  it('is not run for a resolution that suspends; it runs once the resumed resolution completes', () => {
    const volley: RuleModule = {
      id: 'toy.volley2',
      install(r) {
        r.action<Action>({
          type: 'volley',
          decisionKinds: ['main'],
          resolve(ctx) {
            const v = ctx.roll('volley', 1).total;
            if (v === 6) ctx.answer() ?? ctx.suspend({ kind: 'confirm', owner: 'rus', deadlineClass: 'interrupt' });
            ctx.emit('toy.shot', { by: 'ger', total: v });
            ctx.popDecision();
            ctx.pushDecision({ kind: 'main', owner: 'rus', deadlineClass: 'turn' });
          },
        });
      },
    };
    const engine = engineFor([toyCore, asking, volley], [6]);
    const state = start(engine);
    let t = engine.submit(state, { type: 'volley', side: 'ger', decisionId: state.decisions[0]!.id });
    expect(engine.currentDecision(t.state)).toMatchObject({ kind: 'confirm' });
    expect(t.state.ext['hookRuns']).toBeUndefined();
    t = engine.submit(t.state, { type: 'confirm', ok: true, side: 'rus', decisionId: engine.currentDecision(t.state)!.id });
    expect(t.state.ext['hookRuns']).toBe(1);
    // The shot was a 6: no question from the hook.
    expect(t.state.ext['confirmed']).toBeUndefined();
  });
});
