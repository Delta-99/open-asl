import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule, SideId } from '@asl/engine';
import { WRECK_CC_PRE_EXT, aslCoreModules, piecesModule, redactState, turnModule } from '@asl/rules';
import { sk1CoreModules } from '../../rules/src/sk1';
import { sk2CoreModules } from '../../rules/src/sk2';
import { sk3CoreModules } from '../../rules/src/sk3';
import { RU_VS_GE, makeEngine } from '../../rules/test/fixtures';

/*
 * Non-interference twin for a CC attack declared ahead on a wreck (ASLRB D10.1): the declaration is its side's secret until
 * it resolves as the CCPh ends. In the German DFPh the Russian side declares its 4-4-7 in yM8 against the wreck there in one twin,
 * and its 4-4-7 in yM4 against the wreck there in the other. Until the German CCPh ends, the German seat's and the public's
 * views and event streams are the same; the Russian side sees its own declaration.
 */
const MODULES: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const VIEWERS: (SideId | null)[] = ['ge', null];

function twin(attacker: string, wreck: string) {
  const { engine, state } = makeEngine({
    scenario: { ...RU_VS_GE, firstSide: 'ge' },
    modules: MODULES,
    startPhase: 'DFPh',
    dice: Array(200).fill(4),
    pieces: [
      { id: 'w8', def: 'ge.pzivf2', side: 'ge', hex: 'yM8', tags: { vca: 0, ca: 0, wreck: true } },
      { id: 'r8', def: 'ru.447', side: 'ru', hex: 'yM8' },
      { id: 'w4', def: 'ge.pzivf2', side: 'ge', hex: 'yM4', tags: { vca: 0, ca: 0, wreck: true } },
      { id: 'r4', def: 'ru.447', side: 'ru', hex: 'yM4' },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'yA1' },
    ],
  });
  const steps: { before: GameState; events: LoggedEvent[]; after: GameState }[] = [];
  let s = state;
  const submit = (a: Omit<Action, 'side' | 'decisionId'>) => {
    const d = engine.currentDecision(s)!;
    const t = engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
    steps.push({ before: s, events: t.events as LoggedEvent[], after: t.state });
    s = t.state;
  };
  submit({ type: 'cc.wreckPre', attackers: [attacker], wreck } as never);
  // On to the German APh, the last phase decision before the CCPh.
  while (!(s.phase === 'APh' && s.attacker === 'ge')) submit({ type: 'endPhase' } as never);
  const beforeCc = steps.length;
  submit({ type: 'endPhase' } as never);
  return { engine, steps, beforeCc, end: s };
}

const blank = (k: string, x: unknown) => ((k === 'id' || k === 'decisionId') && typeof x === 'string' && /^d\d+$/.test(x) ? 'd' : x);
const json = (x: unknown) => JSON.stringify(x, blank);
const view = (engine: Engine, s: GameState, viewer: SideId | null) => json({ ...redactState(engine, s, viewer), seq: 0, rng: null });
const stream = (engine: Engine, steps: { before: GameState; events: LoggedEvent[] }[], viewer: SideId | null) =>
  steps.flatMap(({ before, events }) => engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), before, events).map((e) => json({ type: e.type, payload: e.payload })));

describe('CC on a wreck declared ahead: twins (ASLRB D10.1)', () => {
  it('two different declarations: the same German and public views and streams until the CCPh ends; the Russian side sees its own', () => {
    const a = twin('r8', 'w8');
    const b = twin('r4', 'w4');
    expect(a.beforeCc).toBe(b.beforeCc);
    for (const viewer of VIEWERS) {
      for (let i = 0; i < a.beforeCc; i++) expect(view(a.engine, a.steps[i]!.after, viewer)).toBe(view(b.engine, b.steps[i]!.after, viewer));
      expect(stream(a.engine, a.steps.slice(0, a.beforeCc), viewer)).toEqual(stream(b.engine, b.steps.slice(0, b.beforeCc), viewer));
      expect(view(a.engine, a.steps[0]!.after, viewer)).not.toContain(WRECK_CC_PRE_EXT);
    }
    expect(redactState(a.engine, a.steps[0]!.after, 'ru').ext[WRECK_CC_PRE_EXT]).toEqual({ decls: [{ side: 'ru', attackers: ['r8'], wreck: 'w8' }] });
    expect(redactState(b.engine, b.steps[0]!.after, 'ru').ext[WRECK_CC_PRE_EXT]).toEqual({ decls: [{ side: 'ru', attackers: ['r4'], wreck: 'w4' }] });
    // As the CCPh ends each resolves, in public, and nothing pending is left.
    const hits = (t: ReturnType<typeof twin>) => t.steps.at(-1)!.events.filter((e) => e.type === 'sk3.cc.vsVehicle').map((e) => (e.payload as { vehicle: string }).vehicle);
    expect(hits(a)).toEqual(['w8']);
    expect(hits(b)).toEqual(['w4']);
    expect(a.end.ext[WRECK_CC_PRE_EXT]).toBeUndefined();
  });
});
