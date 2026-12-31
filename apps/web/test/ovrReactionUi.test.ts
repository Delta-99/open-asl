import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { OVR_PREVENTION, aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule } from '@asl/rules';
import { act, makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { isReactionWindow, laneCancelNote, preventionCall, preventionEntries, preventionPanelText, reactionCall } from '../src/game/ovrReactionUi';

/*
 * OVR Prevention (C5.64, C5.641) and the Reaction window after an Overrun (D7.2-D7.23) on screen. Board u, Open Ground: the
 * Russian T-34 in uE3 (VCA 0) overruns uE2.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const open = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const SCENARIO = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const T34: PieceSpec = { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uE3', tags: { vca: 0, ca: 0 } };

function overrun(pieces: PieceSpec[], dice: number[]): { engine: Engine; s: GameState } {
  const { engine, state } = makeEngine({ board: 'u', terrain: open as never, scenario: SCENARIO as never, modules: ASL, startPhase: 'MPh', pieces: [T34, { id: 'g9', def: 'ge.467', side: 'ge', hex: 'uA10' }, ...pieces], dice });
  let s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
  while (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' }).state;
  const step = engine.legalActions(s, 'ru').find((a) => a.type === 'move.step' && a['to'] === 'uE2' && !!a['vovr'])!;
  return { engine, s: act(engine, s, step as never).state };
}
const run = (engine: Engine, s: GameState, a: Omit<Action, 'side' | 'decisionId'>) => act(engine, s, a as never).state;

describe('OVR Prevention on the wheel (C5.64, C5.641)', () => {
  it('an entry per usable Gun shot that the engine accepts, a greyed one with the reason, and Pass', () => {
    const pieces: PieceSpec[] = [
      { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uE2' },
      { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 3 } },
      { id: 'c2', def: 'ge.228c', side: 'ge', hex: 'uE2', tags: { pinned: true } },
      { id: 'at2', def: 'ge.AT75L', side: 'ge', heldBy: 'c2', tags: { ca: 3, fire: 'first' } },
    ];
    const { engine, s } = overrun(pieces, Array(60).fill(3));
    const d = engine.currentDecision(s)!;
    expect(d.kind).toBe(OVR_PREVENTION);
    const env = engine.env(s);
    const entries = preventionEntries(env, d, 'uE2', engine.legalActions(s, 'ge'), (k) => k);
    const live = entries.filter((e) => e.action?.type === 'ovr.prevent');
    expect(live.length).toBeGreaterThan(0);
    for (const e of live) expect(engine.validate(s, { ...e.action, side: 'ge', decisionId: d.id } as Action)).toBeNull();
    const greyed = entries.find((e) => e.disabled)!;
    expect(greyed.hint).toMatch(/pinned: no Intensive Fire/);
    expect(entries[entries.length - 1]).toMatchObject({ label: 'Pass', action: { type: 'ovr.preventPass' } });
    // Not on another hex's wheel.
    expect(preventionEntries(env, d, 'uE3', engine.legalActions(s, 'ge'), (k) => k)).toEqual([]);
    expect(preventionCall(env, 'E2')?.title).toBe('Overrun into E2: OVR Prevention');
    // The shot taken: that Gun's entry is greyed as done (the other Gun has no shot, so the decision closes).
    const after = run(engine, s, live[0]!.action!);
    expect(engine.currentDecision(after)?.kind).not.toBe(OVR_PREVENTION);
  });
});

describe('the Reaction window (D7.2, D7.212)', () => {
  it('its call names the units that must react; Pass is refused with the reason while they have not', () => {
    // OVR 6+6 (malfunction drs 1, 2, 3): no effect.
    const { engine, s: s0 } = overrun([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uE2', tags: { fire: 'final' } }], [6, 6, 1, 2, 3, ...Array(40).fill(3)]);
    let s = s0;
    for (let i = 0; i < 3 && !isReactionWindow(engine.currentDecision(s)); i++) s = run(engine, s, { type: 'defPass' });
    const d = engine.currentDecision(s)!;
    expect(isReactionWindow(d)).toBe(true);
    const env = engine.env(s);
    const call = reactionCall(env, 'E2')!;
    expect(call.title).toBe('Overrun in E2: Reaction Fire');
    expect(call.text).toMatch(/must make Reaction Fire/);
    expect(engine.validate(s, { type: 'defPass', side: 'ge', decisionId: d.id } as Action)).toMatch(/must make Reaction Fire/);
    expect(laneCancelNote(env, 'g1')).toBeNull();
  });

  it('with no unit of the DEFENDER left in the Location, no Reaction call: the window is plain Defensive First Fire', () => {
    const { engine, s: s0 } = overrun([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uE2', tags: { fire: 'final' } }], [6, 6, 1, 2, 3, ...Array(40).fill(3)]);
    let s = s0;
    for (let i = 0; i < 3 && !isReactionWindow(engine.currentDecision(s)); i++) s = run(engine, s, { type: 'defPass' });
    expect(isReactionWindow(engine.currentDecision(s))).toBe(true);
    expect(reactionCall(engine.env(s), 'E2')).not.toBeNull();
    // The same window with the 4-6-7 gone from the Location (eliminated by the Overrun, say).
    const gone = { ...s, pieces: { ...s.pieces, g1: { ...s.pieces['g1']!, loc: { kind: 'eliminated' } } } } as GameState;
    expect(reactionCall(engine.env(gone), 'E2')).toBeNull();
    // Or left there broken: it "may neither attack in any way" (A10.4), so it has no Reaction Fire to make.
    const broken = { ...s, pieces: { ...s.pieces, g1: { ...s.pieces['g1']!, tags: { ...s.pieces['g1']!.tags, broken: true } } } } as GameState;
    expect(reactionCall(engine.env(broken), 'E2')).toBeNull();
  });
});

describe('OVR Prevention in the side panel (C5.64, A13.351)', () => {
  it('its owner reads what to do; the other player reads who is deciding, not just the phase', () => {
    const decision = { id: 'd', kind: OVR_PREVENTION, owner: 'ge', deadlineClass: 'interrupt', data: { hex: 'uE2' } } as never;
    const { engine, s } = overrun([{ id: 'c', def: 'ge.228c', side: 'ge', hex: 'uE2' }, { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 3 } }], Array(50).fill(3));
    const env = engine.env(s);
    expect(preventionPanelText(env, decision, 'ge', 'E2', 'German')).toBe(preventionCall(env, 'E2')!.text);
    expect(preventionPanelText(env, decision, 'ru', 'E2', 'German')).toMatch(/German decides on OVR Prevention shots at E2/);
    const cav = { id: 'd', kind: 'asl.cav.ovrPrevention', owner: 'ge', deadlineClass: 'interrupt', data: { hex: 'uE2' } } as never;
    expect(preventionPanelText(env, cav, 'ge', 'E2', 'German')).toMatch(/must use OVR Prevention against Cavalry.*A13\.351/);
    expect(preventionPanelText(env, { ...(decision as object), kind: 'firstFire' } as never, 'ge', 'E2', 'German')).toBeNull();
  });
});
