import { describe, expect, it } from 'vitest';
import { act, makeEngine } from './fixtures';

// A unit can possess any number of SW; a SMC may only never carry (portage) more than two PP (SK1 4.0; ASLRB A4.42,
// A4.43; Q&A to A10.711: a Good Order leader may possess a 3PP SW). A transfer is possession, not portage.
describe('a SW handed to a leader (SK1 3.1d, 3.7, 4.0)', () => {
  const setup = (phase: 'RPh' | 'APh') =>
    makeEngine({
      startPhase: phase,
      pieces: [
        { id: 'a1', def: 'am.666', side: 'am', hex: 'yN5' },
        { id: 'aL', def: 'am.L91', side: 'am', hex: 'yN5' },
        { id: 'aMMG', def: 'am.MMG', side: 'am', heldBy: 'a1' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yP9' },
      ],
    });

  for (const phase of ['RPh', 'APh'] as const) {
    it(`a squad may pass its 3PP MMG to a leader in its hex in the ${phase}`, () => {
      const { engine, state } = setup(phase);
      // The wheel's transfer entries ask the engine whether each recipient may take the SW.
      const d = state.decisions.at(-1)!;
      expect(engine.validate(state, { type: 'rally.transfer', sw: 'aMMG', to: 'aL', side: 'am', decisionId: d.id } as never)).toBeNull();
      const t = act(engine, state, { type: 'rally.transfer', sw: 'aMMG', to: 'aL' });
      expect(t.state.pieces['aMMG']!.loc).toEqual({ kind: 'held', by: 'aL' });
    });
  }

  it('the leader holding the MMG may not advance with it: over 2 PP is portage', () => {
    const { engine, state } = setup('APh');
    const t = act(engine, state, { type: 'rally.transfer', sw: 'aMMG', to: 'aL' });
    const d = t.state.decisions.at(-1)!;
    expect(engine.validate(t.state, { type: 'advance', units: ['aL'], to: 'yO5', side: 'am', decisionId: d.id } as never)).toMatch(/SMC may never carry more than 2 PP/);
  });

  it('a leader handed the MMG in the RPh fires it in the PFPh (SK1 4.0: a SMC may use one SW)', () => {
    const { engine, state } = makeEngine({
      startPhase: 'RPh',
      dice: [3, 4],
      pieces: [
        { id: 'a1', def: 'am.666', side: 'am', hex: 'yN5' },
        { id: 'aL', def: 'am.L91', side: 'am', hex: 'yN5' },
        { id: 'aMMG', def: 'am.MMG', side: 'am', heldBy: 'a1' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yP5' },
      ],
    });
    let s = act(engine, state, { type: 'rally.transfer', sw: 'aMMG', to: 'aL' }).state;
    for (let i = 0; i < 4 && s.phase === 'RPh'; i++) s = act(engine, s, { type: 'endPhase' }).state;
    expect(s.phase).toBe('PFPh');
    s = act(engine, s, { type: 'fire', decl: { units: [], sw: ['aMMG'], target: 'yP5' } }).state;
    expect(s.pieces['aMMG']!.loc).toEqual({ kind: 'held', by: 'aL' });
    expect(s.pieces['aL']!.tags).toMatchObject({ firedSw: true, swUsed: 'aMMG' });
    expect(s.pieces['aMMG']!.tags['fire']).toBe('prep');
  });
});
