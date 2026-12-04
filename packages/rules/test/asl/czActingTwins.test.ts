import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, piecesModule, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';

/*
 * The units taking an action are shown to the other side only as the rules show them (ASLRB A12.16 "verification of
 * action(s) taken", with A12.14 and A12.141): a concealed stack moving in Concealment Terrain with Assault Movement, or out
 * of the LOS of every Good Order enemy within 16 hexes, keeps its "?" and is not shown, Dummy or real; a router is broken,
 * so never concealed (A12.14), and the "?" stack it leaves stays as it was. Twins that differ only in what is under the
 * "?" give the German seat the same snapshots and the same event streams (as the view layer serves them: consecutive
 * patches as one) until an event the rules make public.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const cz = (id: string, hex: string): PieceSpec => ({ id, def: CZ_DEF_ID, side: 'ru', hex });
const woods = { terrain: 'woods' };
const PUBLIC = new Set(['sk4.concealment.lost', 'asl.cz.dummyRemoved', 'asl.cz.shown', 'sk4.concealment.bounce', 'sk2.hip.unitRevealed']);

const bed = (pieces: PieceSpec[], phase: string, terrain: Record<string, { terrain: string }>) =>
  makeEngine({
    board: 'z',
    scenario: { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] },
    modules: ASL,
    startPhase: phase,
    counters: { [CZ_DEF_ID]: CZ_DEF },
    terrain,
    pieces,
    seed: 'acting',
  });
/** The German's snapshot as the views hold it: the event count, decision ids and the moving stack's number are the view layer's own. */
const view = (engine: Engine, s: GameState) => {
  const v = redactState(engine, s, 'ge');
  const pieces = Object.fromEntries(Object.keys(v.pieces).sort().map((k) => [k, v.pieces[k]]));
  const move = v.ext['sk1.move'] as Record<string, unknown> | undefined;
  const ext = move ? { ...v.ext, 'sk1.move': { ...move, stack: 'm' } } : v.ext;
  return JSON.stringify({ ...v, seq: 0, pieces, ext }, (k, x) => (k === 'id' && typeof x === 'string' && /^d\d+$/.test(x) ? 'd' : x));
};
/** The German's event stream as served: one patch for consecutive patches, decision ids and stack numbers opaque. */
function stream(e: Engine, s: GameState, events: LoggedEvent[]) {
  const out: { type: string; payload: unknown }[] = [];
  for (const ev of e.redactTransition('ge', (x) => redactState(e, x, 'ge'), s, events)) {
    if (ev.type === 'view.patch' && out[out.length - 1]?.type === 'view.patch') continue;
    out.push({ type: ev.type, payload: ev.type === 'view.patch' ? '…' : ev.payload });
  }
  return out;
}
const opaque = (x: unknown) => JSON.stringify(x, (k, v) => ((k === 'id' && typeof v === 'string' && /^d\d+$/.test(v)) || k === 'stack' ? 'd' : v));

type Twin = { pieces: PieceSpec[]; script: Record<string, unknown>[] };
/**
 * Plays both twins (the Russian's own script each; the German passes every question) and compares the German's view and
 * stream after each Russian action, up to the first public event. Returns the public event types met, if any.
 */
function playTwins(phase: string, terrain: Record<string, { terrain: string }>, a: Twin, b: Twin): string[] {
  const A = bed(a.pieces, phase, terrain);
  const B = bed(b.pieces, phase, terrain);
  expect(view(A.engine, A.state)).toBe(view(B.engine, B.state));
  let sa = A.state;
  let sb = B.state;
  const passGerman = (e: Engine, s0: GameState, log: LoggedEvent[]) => {
    let s = s0;
    for (let i = 0; i < 20 && e.currentDecision(s)?.owner === 'ge'; i++) {
      const d = e.currentDecision(s)!;
      const legal = e.legalActions(s, 'ge');
      const pick = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!;
      const t = e.submit(s, { ...pick, decisionId: d.id } as Action);
      log.push(...t.events);
      s = t.state;
    }
    return s;
  };
  for (let k = 0; k < a.script.length; k++) {
    const ta = A.engine.submit(sa, { ...a.script[k], side: 'ru', decisionId: A.engine.currentDecision(sa)!.id } as Action);
    const tb = B.engine.submit(sb, { ...b.script[k], side: 'ru', decisionId: B.engine.currentDecision(sb)!.id } as Action);
    const ea = stream(A.engine, sa, ta.events);
    const eb = stream(B.engine, sb, tb.events);
    const pub = (es: { type: string }[]) => es.findIndex((x) => PUBLIC.has(x.type));
    const cut = Math.min(...[pub(ea), pub(eb)].map((i) => (i < 0 ? Infinity : i)));
    expect(opaque(Number.isFinite(cut) ? ea.slice(0, cut) : ea), `step ${k} ${String(a.script[k]!['type'])}`).toBe(opaque(Number.isFinite(cut) ? eb.slice(0, cut) : eb));
    // A public event shown to the German as a patch (it names a unit he could not see until then) ends the comparison too.
    const raw = [...ta.events, ...tb.events].filter((x) => PUBLIC.has(x.type)).map((x) => x.type);
    if (Number.isFinite(cut) || raw.length) return [...new Set(raw)].sort();
    expect(view(A.engine, ta.state), `after step ${k}`).toBe(view(B.engine, tb.state));
    // The German's questions (Defensive First Fire chances) are the same, and passing them shows the same.
    const la: LoggedEvent[] = [];
    const lb: LoggedEvent[] = [];
    const na = passGerman(A.engine, ta.state, la);
    const nb = passGerman(B.engine, tb.state, lb);
    expect(opaque(stream(A.engine, ta.state, la)), `German after step ${k}`).toBe(opaque(stream(B.engine, tb.state, lb)));
    expect(view(A.engine, na)).toBe(view(B.engine, nb));
    sa = na;
    sb = nb;
  }
  return [];
}

const dummies = (hex: string) => [cz('a', hex), cz('b', hex), cz('c', hex)];
const real = (hex: string) => [cz('a', hex), cz('b', hex), { id: 'r1', def: 'ru.447', side: 'ru', hex, tags: { concealed: true } }];

describe('a concealed stack acting is not shown to the other side (ASLRB A12.14, A12.16)', () => {
  it('Assault Movement into woods in the LOS of a Good Order German within 16 hexes: same views and streams, Dummy or real', () => {
    const g = { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK2' };
    const met = playTwins('MPh', { zK5: woods, zK6: woods }, { pieces: [...dummies('zK5'), g], script: [{ type: 'move.start', units: ['a', 'b', 'c'], assault: true }, { type: 'move.step', to: 'zK6' }] }, {
      pieces: [...real('zK5'), g],
      script: [{ type: 'move.start', units: ['a', 'b', 'r1'], assault: true }, { type: 'move.step', to: 'zK6' }],
    });
    expect(met).toEqual([]);
  });

  it('Non-Assault Movement across Open Ground with every Good Order German beyond 16 hexes: same views and streams, Dummy or real', () => {
    const g = { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zGG5' };
    const steps = [{ type: 'move.step', to: 'zK6' }, { type: 'move.step', to: 'zK7' }, { type: 'move.end' }];
    const met = playTwins('MPh', { zK5: woods }, { pieces: [...dummies('zK5'), g], script: [{ type: 'move.start', units: ['a', 'b', 'c'] }, ...steps] }, { pieces: [...real('zK5'), g], script: [{ type: 'move.start', units: ['a', 'b', 'r1'] }, ...steps] });
    expect(met).toEqual([]);
  });

  it('Non-Assault Movement in the LOS of a Good Order German within 16 hexes: the same until the loss, which both make public', () => {
    const g = { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK9' };
    const met = playTwins('MPh', { zK5: woods, zK6: woods }, { pieces: [...dummies('zK5'), g], script: [{ type: 'move.start', units: ['a', 'b', 'c'] }, { type: 'move.step', to: 'zK6' }] }, {
      pieces: [...real('zK5'), g],
      script: [{ type: 'move.start', units: ['a', 'b', 'r1'] }, { type: 'move.step', to: 'zK6' }],
    });
    // A12.11: the Dummy stack is removed; A12.14: the real unit loses its "?" (and the "?" left alone goes).
    expect(met.length).toBeGreaterThan(0);
  });

  it('a broken unit routs out of a Location it shares with a "?" stack: the "?" stack stays as it was, Dummy or real', () => {
    const g = { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK4' };
    const router = { id: 'rb', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { broken: true } };
    const t = { zK5: woods, zK6: woods, zK7: woods };
    // The Voluntary Break step opens in both (a "?" stack ADJACENT to a German, A10.41), and nothing breaks.
    const script = [{ type: 'rout.volBreakDone' }, { type: 'rout.step', unit: 'rb', to: 'zK6' }];
    const met = playTwins('RtPh', t, { pieces: [...dummies('zK5'), router, g], script }, { pieces: [...real('zK5'), router, g], script });
    expect(met).toEqual([]);
  });
});
