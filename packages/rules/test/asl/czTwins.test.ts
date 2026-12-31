import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CAV_HORSE, CZ5_DEF, CZ5_DEF_ID, CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, piecesModule, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';
import type { CounterDef } from '../../src';
import { testFire } from './helpers';

/*
 * Non-interference twins (A12.1 footnote 18; A12.11 "not a Known enemy unit and cannot be inspected"): positions that
 * differ only in a secret the German may not know, played alike by the German. For the German seat the snapshots, the
 * events of each step, the legal list and every probe's refusal must be the same in both twins, until an event the rules
 * make public (a Detection, a "?" lost, a Dummy removed).
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testFire];
const cz = (id: string, hex: string): PieceSpec => ({ id, def: CZ_DEF_ID, side: 'ru', hex });
const woods = { terrain: 'woods' };
const GERMANS: PieceSpec[] = [
  { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK2' },
  { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zM2' },
];
/** Each twin: the Russian "?" stack in zK5 (woods), three counters high, real or Dummy, with ids the German never sees. */
const TWINS: Record<string, [PieceSpec[], PieceSpec[]]> = {
  'Dummy vs real': [
    [cz('a', 'zK5'), cz('b', 'zK5'), cz('c', 'zK5')],
    [cz('a', 'zK5'), cz('b', 'zK5'), { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true } }],
  ],
  'what is under a "?" of one height': [
    [cz('a', 'zK5'), { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true } }, { id: 'r2', def: 'ru.426', side: 'ru', hex: 'zK5', tags: { concealed: true } }],
    [cz('a', 'zK5'), { id: 'r1', def: 'ru.458', side: 'ru', hex: 'zK5', tags: { concealed: true } }, { id: 'l1', def: 'ru.L91', side: 'ru', hex: 'zK5', tags: { concealed: true } }],
  ],
  // A12.2: concealment applies to Cavalry and horses alike; a Horse seen under the "?" would tell it real.
  'a 5/8" Dummy vs concealed Cavalry and its Horse': [
    [{ id: 'a', def: CZ5_DEF_ID, side: 'ru', hex: 'zK5' }, { id: 'b', def: CZ5_DEF_ID, side: 'ru', hex: 'zK5' }],
    [{ id: 'a', def: CZ5_DEF_ID, side: 'ru', hex: 'zK5' }, { id: 'hz', def: 'x.horse3', side: 'ru', hex: 'zK5' }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true, [CAV_HORSE]: 'hz' } }],
  ],
  'a hidden unit there or not': [
    [cz('a', 'zK5'), cz('b', 'zK5')],
    [cz('a', 'zK5'), cz('b', 'zK5'), { id: 'h1', def: 'ru.447', side: 'ru', hex: 'zK9', tags: { hip: true } }],
  ],
};
const bed = (ru: PieceSpec[], phase: string) =>
  makeEngine({
    board: 'z',
    scenario: { firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] },
    modules: ASL,
    startPhase: phase,
    counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF, 'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef, 'x.horse2': { id: 'x.horse2', nationality: 'x', kind: 'horse', size: 2, mf: 12 } as CounterDef, 'x.horse1': { id: 'x.horse1', nationality: 'x', kind: 'horse', size: 1, mf: 12 } as CounterDef },
    terrain: { zK5: woods, zK9: woods },
    pieces: [...ru, ...GERMANS],
    seed: 'twins',
  });
/**
 * The German's snapshot as the server's views hold it: the event count and decision ids are the view layer's own (it
 * renumbers and hashes them, `functions/src/lib/views.ts`, as it hashes a moving stack's number), and pieces are in
 * canonical order.
 */
const view = (engine: Engine, s: GameState) => {
  const v = redactState(engine, s, 'ge');
  const pieces = Object.fromEntries(Object.keys(v.pieces).sort().map((k) => [k, v.pieces[k]]));
  // A moving stack's number is the event count too, hashed by the view layer.
  const move = v.ext['sk1.move'] as Record<string, unknown> | undefined;
  const ext = move ? { ...v.ext, 'sk1.move': { ...move, stack: 'm' } } : v.ext;
  return JSON.stringify({ ...v, seq: 0, pieces, ext }, (k, x) => (k === 'id' && typeof x === 'string' && /^d\d+$/.test(x) ? 'd' : x));
};
const legalOf = (engine: Engine, s: GameState) => JSON.stringify(engine.currentDecision(s)?.owner === 'ge' ? engine.legalActions(s, 'ge').map(({ decisionId: _d, ...a }) => a) : []);
const PUBLIC = new Set(['sk4.concealment.lost', 'asl.cz.dummyRemoved', 'asl.cz.shown', 'sk4.concealment.bounce', 'sk2.hip.unitRevealed']);

describe('concealment twins: the German seat cannot tell them apart', () => {
  for (const [name, [a, b]] of Object.entries(TWINS)) {
    for (const phase of ['PFPh', 'MPh']) {
      it(`${name}, ${phase}: same view, same steps, same legal list and refusals until a public event`, () => {
        const A = bed(a, phase);
        const B = bed(b, phase);
        expect(view(A.engine, A.state)).toBe(view(B.engine, B.state));
        let sa = A.state;
        let sb = B.state;
        // The probe set: fire at the "?", move into it (MPh), and the German's whole legal list.
        const probes: Omit<Action, 'side' | 'decisionId'>[] =
          phase === 'PFPh' ? [{ type: 'test.fire', decl: { units: ['g1'], sw: [], target: 'zK5' }, mode: 'prep' } as never, { type: 'fire', decl: { units: ['g2'], sw: [], target: 'zK5' } } as never] : [{ type: 'move.start', units: ['g1'] } as never];
        for (const p of probes) {
          const da = A.engine.currentDecision(sa)!;
          const db = B.engine.currentDecision(sb)!;
          expect(A.engine.validate(sa, { ...p, side: 'ge', decisionId: da.id } as Action)).toBe(B.engine.validate(sb, { ...p, side: 'ge', decisionId: db.id } as Action));
        }
        expect(legalOf(A.engine, sa)).toBe(legalOf(B.engine, sb));
        // Play the same German actions in both: a move up to the "?" and into it (MPh), or a shot at it (PFPh).
        const script: Omit<Action, 'side' | 'decisionId'>[] =
          phase === 'PFPh' ? [{ type: 'test.fire', decl: { units: ['g1'], sw: [], target: 'zK5' }, mode: 'prep' } as never] : [{ type: 'move.start', units: ['g1'] } as never, { type: 'move.step', to: 'zK3' } as never, { type: 'move.step', to: 'zK4' } as never, { type: 'move.step', to: 'zK5' } as never];
        let diverged = false;
        for (const p of script) {
          if (diverged) break;
          while (A.engine.currentDecision(sa)?.kind === 'firstFire' && B.engine.currentDecision(sb)?.kind === 'firstFire') {
            sa = A.engine.submit(sa, { type: 'defPass', side: 'ru', decisionId: A.engine.currentDecision(sa)!.id } as Action).state;
            sb = B.engine.submit(sb, { type: 'defPass', side: 'ru', decisionId: B.engine.currentDecision(sb)!.id } as Action).state;
          }
          const ta = A.engine.submit(sa, { ...p, side: 'ge', decisionId: A.engine.currentDecision(sa)!.id } as Action);
          const tb = B.engine.submit(sb, { ...p, side: 'ge', decisionId: B.engine.currentDecision(sb)!.id } as Action);
          const stream = (e: Engine, s: GameState, t: { events: LoggedEvent[] }) => e.redactTransition('ge', (x) => redactState(e, x, 'ge'), s, t.events).map((ev) => ({ type: ev.type, payload: ev.type === 'view.patch' ? '…' : ev.payload }));
          const ea = stream(A.engine, sa, ta as never);
          const eb = stream(B.engine, sb, tb as never);
          // Up to the first public event the two streams are the same.
          const pub = (es: { type: string }[]) => es.findIndex((e) => PUBLIC.has(e.type) || e.type === 'dice.rolled');
          const cut = Math.min(...[pub(ea), pub(eb)].map((k) => (k < 0 ? Infinity : k)));
          const head = (es: unknown[]) => JSON.stringify(Number.isFinite(cut) ? es.slice(0, cut) : es, (k, v) => ((k === 'id' && typeof v === 'string' && /^d\d+$/.test(v)) || k === 'stack' ? 'd' : v));
          expect(head(ea), `${name} ${phase} ${p.type}`).toBe(head(eb));
          sa = ta.state;
          sb = tb.state;
          if (Number.isFinite(cut)) diverged = true;
          else {
            const va = JSON.parse(view(A.engine, sa));
            const vb = JSON.parse(view(B.engine, sb));
            for (const k of Object.keys(va)) {
              if (k === 'ext') for (const e of Object.keys({ ...va.ext, ...vb.ext })) expect(JSON.stringify(va.ext[e]), `${name} ${phase} after ${p.type}: ext ${e}`).toBe(JSON.stringify(vb.ext[e]));
              expect(JSON.stringify(va[k]), `${name} ${phase} after ${p.type}: ${k}`).toBe(JSON.stringify(vb[k]));
            }
          }
        }
      });
    }
  }
});

describe('a concealed moving stack in the other side\'s view (A12.1, A13.31)', () => {
  it('lists the mover\'s legal actions on the enemy\'s redacted view when a Horse stands in the hex', () => {
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] },
      modules: ASL,
      startPhase: 'MPh',
      counters: { [CZ_DEF_ID]: CZ_DEF, 'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef, 'x.horse2': { id: 'x.horse2', nationality: 'x', kind: 'horse', size: 2, mf: 12 } as CounterDef, 'x.horse1': { id: 'x.horse1', nationality: 'x', kind: 'horse', size: 1, mf: 12 } as CounterDef },
      terrain: { zK5: woods },
      pieces: [cz('a', 'zK5'), { id: 'hz', def: 'x.horse3', side: 'ru', hex: 'zK5' }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK5', tags: { concealed: true } }, ...GERMANS],
      seed: 'twins',
    });
    const s = engine.submit(state, { type: 'move.start', units: ['a', 'r1'], side: 'ru', decisionId: engine.currentDecision(state)!.id } as Action).state;
    // The Russian may mount the Horse; the German's view of the moving stack names no unit.
    expect(engine.legalActions(s, 'ru').some((x) => x.type === 'cav.mount')).toBe(true);
    const v = redactState(engine, s, 'ge');
    expect((v.ext['sk1.move'] as { units: string[] }).units).toEqual([]);
    expect(() => engine.legalActions(v, 'ru')).not.toThrow();
    expect(engine.legalActions(v, 'ru').some((x) => x.type === 'cav.mount')).toBe(false);
  });
});
