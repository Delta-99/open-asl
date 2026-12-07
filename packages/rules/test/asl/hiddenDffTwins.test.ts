import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, SideId } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, hiddenUnitsModule, piecesModule, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { GE_VS_BR, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The Defensive First Fire offer and hidden units (ASLRB A12.3, A12.1 footnote 18, A8.1). The offer is a pause the moving
 * side sees, so in full ASL it opens on a public condition for hidden units: a Location where the card lets the DEFENDER
 * hold one, with a LOS to the mover. Twins with a hidden squad able to fire, and with none there, give the German seat
 * and the public view the same offers, steps and pauses, until the hidden unit fires (which reveals it).
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, hiddenUnitsModule];
const AREA = ['zK2', 'zK3', 'zL2', 'zL3', 'zJ3', 'zA1'];
const scenario = {
  firstSide: 'ge',
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
  forces: [{ id: 'ru', side: 'ru', units: [], setup: { kind: 'area', hexes: AREA } }],
  ssr: [{ module: 'hidden-units', params: { side: 'ru', notOpenGround: true, rule: 'SSR 1' }, text: 'SSR 1' }],
};
const WOODS = Object.fromEntries(AREA.map((h) => [h, { terrain: 'woods' }]));
const bed = (ru: PieceSpec[]) =>
  makeEngine({ board: 'z', scenario: scenario as never, modules: ASL, startPhase: 'MPh', counters: { [CZ_DEF_ID]: CZ_DEF }, terrain: WOODS, pieces: [{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK6' }, ...ru], seed: 'hip-dff' });
const view = (engine: Engine, s: GameState, viewer: SideId | null) => {
  const v = redactState(engine, s, viewer);
  const pieces = Object.fromEntries(Object.keys(v.pieces).sort().map((k) => [k, v.pieces[k]]));
  const move = v.ext['sk1.move'] as Record<string, unknown> | undefined;
  return JSON.stringify({ ...v, seq: 0, pieces, ext: move ? { ...v.ext, 'sk1.move': { ...move, stack: 'm' } } : v.ext }, (k, x) => (k === 'id' && typeof x === 'string' && /^d\d+$/.test(x) ? 'd' : x));
};
const stream = (e: Engine, s: GameState, events: LoggedEvent[], viewer: SideId | null) =>
  JSON.stringify(e.redactTransition(viewer, (x) => redactState(e, x, viewer), s, events).map((ev) => ({ type: ev.type, payload: ev.type === 'view.patch' ? '…' : ev.payload })), (k, v) => ((k === 'id' && typeof v === 'string' && /^d\d+$/.test(v)) || k === 'stack' ? 'd' : v));

describe('hidden units and the Defensive First Fire offer (A12.3, A12.1 footnote 18)', () => {
  // A: a hidden 4-4-7 in the K3 woods, in LOS of the German's path; B: the same squad hidden in A1, out of reach.
  const A = [{ id: 'h1', def: 'ru.447', side: 'ru', hex: 'zK3', tags: { hip: true } }];
  const B = [{ id: 'h1', def: 'ru.447', side: 'ru', hex: 'zA1', tags: { hip: true } }];

  it('a hidden unit able to fire, or none there: the German seat and the public view read the same offers and pauses at every MF', () => {
    const a = bed(A);
    const b = bed(B);
    let sa = a.state;
    let sb = b.state;
    for (const v of ['ge', null] as const) expect(view(a.engine, sa, v)).toBe(view(b.engine, sb, v));
    for (const step of [{ type: 'move.start', units: ['g1'] }, { type: 'move.step', to: 'zK5' }, { type: 'move.step', to: 'zK4' }, { type: 'move.end' }]) {
      const da = a.engine.currentDecision(sa)!;
      const db = b.engine.currentDecision(sb)!;
      expect(`${da.kind}:${da.owner}`).toBe('phase:ge');
      expect(`${db.kind}:${db.owner}`).toBe('phase:ge');
      const ta = a.engine.submit(sa, { ...step, side: 'ge', decisionId: da.id } as Action);
      const tb = b.engine.submit(sb, { ...step, side: 'ge', decisionId: db.id } as Action);
      for (const v of ['ge', null] as const) expect(stream(a.engine, sa, ta.events as LoggedEvent[], v), `${JSON.stringify(step)} (${v})`).toBe(stream(b.engine, sb, tb.events as LoggedEvent[], v));
      sa = ta.state;
      sb = tb.state;
      // Every First Fire offer is passed in both: the same questions, asked of the Russian at the same moments.
      let offers = 0;
      for (let i = 0; i < 5; i++) {
        const xa = a.engine.currentDecision(sa)!;
        const xb = b.engine.currentDecision(sb)!;
        expect(`${xa.kind}:${xa.owner}`).toBe(`${xb.kind}:${xb.owner}`);
        if (xa.owner === 'ge') break;
        offers++;
        const pa = a.engine.submit(sa, { type: 'defPass', side: 'ru', decisionId: xa.id } as Action);
        const pb = b.engine.submit(sb, { type: 'defPass', side: 'ru', decisionId: xb.id } as Action);
        for (const v of ['ge', null] as const) expect(stream(a.engine, sa, pa.events as LoggedEvent[], v)).toBe(stream(b.engine, sb, pb.events as LoggedEvent[], v));
        sa = pa.state;
        sb = pb.state;
      }
      if (step.type === 'move.step') expect(offers, `offers after ${JSON.stringify(step)}`).toBeGreaterThan(0);
      for (const v of ['ge', null] as const) expect(view(a.engine, sa, v)).toBe(view(b.engine, sb, v));
    }
  });

  it('the offer lets the hidden unit fire when it can: the Russian may declare it (and so reveal it)', () => {
    const { engine, state } = bed(A);
    let s = act(engine, state, { type: 'move.start', units: ['g1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zK5' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'defFire' && ((x['decl'] as { units: string[] }).units ?? []).includes('h1'))).toBe(true);
  });

  it('no hidden-unit rule for the side: no offer for a stack no unit of it can see', () => {
    const { engine, state } = makeEngine({ board: 'z', scenario: { ...scenario, ssr: [] } as never, modules: ASL, startPhase: 'MPh', counters: { [CZ_DEF_ID]: CZ_DEF }, terrain: WOODS, pieces: [{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK6' }, { id: 'r9', def: 'ru.447', side: 'ru', hex: 'zA1' }] });
    let s = act(engine, state, { type: 'move.start', units: ['g1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zK5' }).state;
    expect(engine.currentDecision(s)?.kind).toBe('phase');
  });
});

describe('the Starter Kit keeps its offer (SK4 6.4, S23 SSR 1): no change', () => {
  it('a hidden squad able to fire is offered First Fire, as before; with none in reach there is no offer', () => {
    const SSR = { module: 'hidden-units', params: { side: 'br', notOpenGround: true, rule: 'SSR 1' }, text: 'SSR 1' };
    const run = (hex: string) => {
      const { engine, state } = makeEngine({ scenario: { ...GE_VS_BR, ssr: [SSR] }, extra: [...sk2CoreModules, hiddenUnitsModule], terrain: { yM5: { terrain: 'woods' } }, startPhase: 'MPh', pieces: [{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'yM8' }, { id: 'b1', def: 'br.458', side: 'br', hex, tags: { hip: true } }] });
      let s = act(engine, state, { type: 'move.start', units: ['g1'] }).state;
      s = act(engine, s, { type: 'move.step', to: 'yM7' }).state;
      return engine.currentDecision(s)?.kind;
    };
    expect(run('yM5')).toBe('firstFire');
    expect(run('yA1')).toBe('phase');
  });
});
