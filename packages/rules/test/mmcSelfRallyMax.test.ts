import { describe, expect, it } from 'vitest';
import type { RuleModule } from '@asl/engine';
import { act, makeEngine } from './fixtures';

/*
 * How many MMC without self-rally capability the ATTACKER may self-rally in one RPh: one (SK1 3.1), unless a rule allows
 * more (up to two, both before its other MMC Rally attempts).
 */
const two: RuleModule = { id: 'test.twoSelfRallies', install: (r) => r.contribute({ id: 'test.two', query: 'rally.mmcSelfRallyMax', apply: () => 2 }) };
const pieces = [
  { id: 'a1', def: 'am.666', side: 'am', hex: 'yA1', tags: { broken: true } },
  { id: 'a2', def: 'am.666', side: 'am', hex: 'yC1', tags: { broken: true } },
  { id: 'a3', def: 'am.666', side: 'am', hex: 'yE1', tags: { broken: true } },
  { id: 'a4', def: 'am.666', side: 'am', hex: 'yG1', tags: { broken: true } },
  { id: 'aL', def: 'am.L80', side: 'am', hex: 'yG1' },
  { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yP9' },
];
// Every DR an 11: each attempt fails, and nothing ends the RPh early.
const dice = Array.from({ length: 40 }, (_, i) => (i % 2 ? 5 : 6));

describe('MMC self-rallies per RPh (SK1 3.1; a module limit)', () => {
  it('one by default: a second is refused', () => {
    const { engine, state } = makeEngine({ pieces, startPhase: 'RPh', dice });
    const s = act(engine, state, { type: 'rally.selfRally', unit: 'a1' }).state;
    expect(engine.validate(s, { type: 'rally.selfRally', unit: 'a2', side: 'am', decisionId: engine.currentDecision(s)!.id })).toMatch(/only one/);
  });

  it('two where a rule allows them; a third is refused', () => {
    const { engine, state } = makeEngine({ pieces, startPhase: 'RPh', dice, extra: [two] });
    let s = act(engine, state, { type: 'rally.selfRally', unit: 'a1' }).state;
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'rally.selfRally' && a['unit'] === 'a2')).toBe(true);
    s = act(engine, s, { type: 'rally.selfRally', unit: 'a2' }).state;
    expect(engine.validate(s, { type: 'rally.selfRally', unit: 'a3', side: 'am', decisionId: engine.currentDecision(s)!.id })).toMatch(/only 2/);
  });

  it('both before any other MMC Rally attempt: after a leader tries to rally a squad, no MMC may self-rally', () => {
    const { engine, state } = makeEngine({ pieces, startPhase: 'RPh', dice, extra: [two] });
    const s = act(engine, state, { type: 'rally.rally', leader: 'aL', unit: 'a4' }).state;
    expect(engine.validate(s, { type: 'rally.selfRally', unit: 'a1', side: 'am', decisionId: engine.currentDecision(s)!.id })).toMatch(/before any other MMC Rally/);
    expect(engine.legalActions(s, 'am').some((a) => a.type === 'rally.selfRally' && a['unit'] === 'a1')).toBe(false);
  });

  it('the count starts again in the next RPh', () => {
    const { engine, state } = makeEngine({ pieces, startPhase: 'RPh', dice, extra: [two] });
    let s = act(engine, state, { type: 'rally.selfRally', unit: 'a1' }).state;
    s = act(engine, s, { type: 'rally.selfRally', unit: 'a2' }).state;
    expect(s.ext['sk1.rph']).toBeDefined();
    // Through the rest of the Player Turn and the Germans' into the next American RPh.
    for (let i = 0; i < 400 && !(s.phase === 'RPh' && s.attacker === 'am' && s.turn === 2); i++) {
      const d = engine.currentDecision(s)!;
      const a = engine.legalActions(s, d.owner).find((x) => x.type === 'endPhase' || x.type === 'defPass' || x.type === 'move.end' || x.type === 'pass') ?? engine.legalActions(s, d.owner).find((x) => x.type !== 'concede')!;
      s = engine.submit(s, a).state;
    }
    expect([s.phase, s.attacker, s.turn]).toEqual(['RPh', 'am', 2]);
    const broken = ['a1', 'a2', 'a3'].filter((u) => s.pieces[u]?.tags['broken']);
    expect(broken.length).toBeGreaterThanOrEqual(2);
    expect(engine.validate(s, { type: 'rally.selfRally', unit: broken[0]!, side: 'am', decisionId: engine.currentDecision(s)!.id })).toBeNull();
  });
});
