import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { makeEngine } from '../../../packages/rules/test/fixtures';
import { groupRallyRefusals, rallyRefusals, selfRallyRefusals } from '../src/game/rallyRefusal';

/*
 * A leader in Melee is not in Good Order (SK1 glossary: "neither broken nor marked with a Melee counter"), and only a
 * Good Order leader rallies other units (SK1 3.1 f). The wheel keeps his rally entry, greyed with that reason, rather
 * than dropping it so that the unbroken leader looks broken.
 */
describe('the greyed rally entry of a leader who may not rally', () => {
  const game = (melee: boolean) =>
    makeEngine({
      startPhase: 'RPh',
      ...(melee ? { hexMarkers: { yO5: { melee: true } } } : {}),
      pieces: [
        { id: 'aL', def: 'am.L91', side: 'am', hex: 'yO5' },
        { id: 'a1', def: 'am.747', side: 'am', hex: 'yO5', tags: { broken: true } },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yO5' },
      ],
    });
  const refusals = (engine: Engine, s: GameState) => {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, 'am');
    const here = ['aL', 'a1', 'g1'].map((id) => s.pieces[id]!);
    return {
      legal: legal.filter((a) => a.type === 'rally.rally'),
      refusals: rallyRefusals(
        engine.env(s),
        'am',
        here,
        (leader, unit) => legal.some((a) => a.type === 'rally.rally' && a['leader'] === leader && a['unit'] === unit),
        (leader, unit) => engine.validate(s, { type: 'rally.rally', leader, unit, side: 'am', decisionId: d.id } as never),
      ),
    };
  };

  it('in Melee: no rally is offered, and the entry says the leader is not in Good Order', () => {
    const { engine, state } = game(true);
    const r = refusals(engine, state);
    expect(r.legal).toEqual([]);
    expect(r.refusals).toEqual([{ leader: 'aL', unit: 'a1', reason: 'A leader in Melee is not in Good Order, so he cannot rally others (SK1 3.1, glossary)' }]);
  });

  it('out of Melee the rally is offered and nothing is greyed', () => {
    const { engine, state } = makeEngine({
      startPhase: 'RPh',
      pieces: [
        { id: 'aL', def: 'am.L91', side: 'am', hex: 'yO5' },
        { id: 'a1', def: 'am.747', side: 'am', hex: 'yO5', tags: { broken: true } },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yP9' },
      ],
    });
    const r = refusals(engine, state);
    expect(r.legal).toContainEqual(expect.objectContaining({ leader: 'aL', unit: 'a1' }));
    expect(r.refusals).toEqual([]);
  });

  it('one greyed entry per leader and reason, naming the units it covers', () => {
    const reason = 'A leader in Melee is not in Good Order, so he cannot rally others (SK1 3.1, glossary)';
    expect(
      groupRallyRefusals([
        { leader: 'aL', unit: 'a1', reason },
        { leader: 'aL', unit: 'a2', reason },
        { leader: 'aL', unit: 'a3', reason: 'other' },
      ]),
    ).toEqual([
      { leader: 'aL', units: ['a1', 'a2'], reason },
      { leader: 'aL', units: ['a3'], reason: 'other' },
    ]);
  });
});

/*
 * SK1 3.1 e: "The ATTACKER (only) may attempt to self-rally one MMC" (a leader always may); the DEFENDER's broken squads
 * need a Good Order leader (SK1 3.1 f). The Rally Phase is shared, so the DEFENDER also gets a turn at it: his broken
 * squad has no rally on offer, and the wheel shows a greyed "Self-rally" with that reason rather than nothing at all.
 */
describe('the greyed self-rally entry of a broken unit with no rally on offer', () => {
  const offers = (engine: Engine, s: GameState, side: string, ids: string[]) => {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, side);
    return {
      offered: legal.filter((a) => a.type === 'rally.selfRally' || a.type === 'rally.rally').map((a) => a['unit']),
      refusals: selfRallyRefusals(
        engine.env(s),
        side,
        ids.map((id) => s.pieces[id]!),
        (unit) => legal.some((a) => (a.type === 'rally.selfRally' || a.type === 'rally.rally') && a['unit'] === unit),
        (unit) => engine.validate(s, { type: 'rally.selfRally', unit, side, decisionId: d.id } as never),
      ),
    };
  };
  const endPhase = (engine: Engine, s: GameState) => {
    const d = engine.currentDecision(s)!;
    return engine.submit(s, { type: 'endPhase', side: d.owner, decisionId: d.id } as never).state;
  };

  it("the DEFENDER's broken squads in his share of the Rally Phase: greyed, only the ATTACKER self-rallies a MMC", () => {
    const { engine, state } = makeEngine({
      startPhase: 'RPh',
      pieces: [
        { id: 'a1', def: 'am.747', side: 'am', hex: 'yO5' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yP9', tags: { broken: true } },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yP9', tags: { broken: true } },
        { id: 'gm', def: 'ge.MMG', side: 'ge', held: 'g1' },
      ],
    });
    // The ATTACKER is done: the Rally Phase passes to the DEFENDER.
    const s = endPhase(engine, state);
    expect(engine.currentDecision(s)).toMatchObject({ owner: 'ge', data: { phase: 'RPh' } });
    const r = offers(engine, s, 'ge', ['g1', 'g2', 'gm']);
    expect(r.offered).toEqual([]);
    const reason = 'Only the ATTACKER may self-rally a MMC without self-rally capability';
    expect(r.refusals).toEqual([{ unit: 'g1', reason }, { unit: 'g2', reason }]);
  });

  it("the ATTACKER's broken squads are offered self-rally; once one has tried, the other is greyed (one MMC per RPh)", () => {
    const { engine, state } = makeEngine({
      startPhase: 'RPh',
      pieces: [
        { id: 'a1', def: 'am.666', side: 'am', hex: 'yO5', tags: { broken: true } },
        { id: 'a2', def: 'am.666', side: 'am', hex: 'yO5', tags: { broken: true } },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yP9' },
      ],
    });
    const before = offers(engine, state, 'am', ['a1', 'a2']);
    expect(before.offered).toEqual(['a1', 'a2']);
    expect(before.refusals).toEqual([]);
    const s = engine.submit(state, { type: 'rally.selfRally', unit: 'a1', side: 'am', decisionId: engine.currentDecision(state)!.id } as never).state;
    const after = offers(engine, s, 'am', ['a1', 'a2']);
    expect(after.offered).toEqual([]);
    // a1 has tried (still broken if it failed, and then says so); a2 may not try at all.
    const tried = s.pieces['a1']!.tags['broken'] ? [{ unit: 'a1', reason: 'Unit already attempted to rally this Player Turn' }] : [];
    expect(after.refusals).toEqual([...tried, { unit: 'a2', reason: 'The ATTACKER may self-rally only one such MMC per RPh' }]);
  });

  it('a broken unit a leader may rally is not greyed: its rally is on offer', () => {
    const { engine, state } = makeEngine({
      startPhase: 'RPh',
      pieces: [
        { id: 'aL', def: 'am.L91', side: 'am', hex: 'yO5' },
        { id: 'a1', def: 'am.747', side: 'am', hex: 'yO5', tags: { broken: true } },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yP9' },
      ],
    });
    const r = offers(engine, state, 'am', ['aL', 'a1']);
    expect(r.offered).toEqual(['a1']);
    expect(r.refusals).toEqual([]);
  });

  it('play on: in the next Player Turn the former DEFENDER, now ATTACKER, may self-rally his squad', () => {
    const { engine, state } = makeEngine({
      startPhase: 'RPh',
      pieces: [
        { id: 'a1', def: 'am.747', side: 'am', hex: 'yO5' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yP9', tags: { broken: true } },
      ],
    });
    let s = state;
    for (let i = 0; i < 40 && !(s.attacker === 'ge' && s.phase === 'RPh'); i++) s = endPhase(engine, s);
    expect(s).toMatchObject({ attacker: 'ge', phase: 'RPh' });
    expect(engine.currentDecision(s)?.owner).toBe('ge');
    const r = offers(engine, s, 'ge', ['g1']);
    expect(r.offered).toEqual(['g1']);
    expect(r.refusals).toEqual([]);
  });
});
