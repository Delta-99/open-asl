import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { sk2CoreModules, type FireDeclaration } from '../src';
import { RU_VS_GE, act, makeEngine } from './fixtures';

/*
 * "Final Fire vs adjacent units retain halved inherent FP for those attacks (regardless of how they were used during First
 * Fire)—although use of full SW/Gun capability during such attacks can negate inherent FP in the normal manner" (ASLRB
 * A7.353; SK1 4.0). The exception forgives what a unit fired in the MPh. A weapon it fires as Final Fire is that DFPh's own
 * use: a HS or crew that fired its one SW then, or a squad that fired two, has no own FP left for another attack, adjacent
 * or not. The converse holds too: own FP fired as Final Fire leaves a HS or crew no weapon to fire.
 *
 * A German unit in zK5 with its weapons; Russian squads in zK6, zJ5 and zK4, all adjacent.
 */
function game(def: string, weapons: Record<string, string>, tags: Record<string, Record<string, string | boolean>> = {}, dice: number[] = []) {
  return makeEngine({
    board: 'z',
    scenario: RU_VS_GE,
    extra: sk2CoreModules,
    startPhase: 'DFPh',
    // 6+5: no effect, no cowering, ROF lost (colored 5).
    dice: [...dice, ...Array.from({ length: 80 }, (_, i) => (i % 2 ? 5 : 6))],
    pieces: [
      { id: 'g', def, side: 'ge', hex: 'zK5', ...(tags['g'] ? { tags: tags['g'] } : {}) },
      ...Object.entries(weapons).map(([id, d]) => ({ id, def: d, side: 'ge', heldBy: 'g', ...(tags[id] ? { tags: tags[id] } : {}) })),
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zK6' },
      { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zJ5' },
      { id: 'r3', def: 'ru.447', side: 'ru', hex: 'zK4' },
    ],
  }) as { engine: Engine; state: GameState };
}
const why = (engine: Engine, s: GameState, decl: FireDeclaration) =>
  engine.validate(s, { type: 'fire', decl, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
const ownFpOffered = (engine: Engine, s: GameState) =>
  (engine.legalActions(s, 'ge').filter((a) => a.type === 'fire') as unknown as { decl: FireDeclaration }[]).some((a) => a.decl.units.includes('g'));
const OWN: FireDeclaration = { units: ['g'], sw: [], target: 'zJ5' };
const sw = (id: string, target = 'zK6'): FireDeclaration => ({ units: [], sw: [id], target });

describe('a weapon fired as Final Fire spends the own FP of that DFPh, adjacent target or not (ASLRB A7.353; SK1 4.0)', () => {
  it.each([
    ['a half-squad', 'ge.237'],
    ['a crew', 'ge.228c'],
  ])('%s that fired its MG may not then fire its own FP at another adjacent hex, nor is it offered', (_who, def) => {
    const { engine, state } = game(def, { lmg: 'ge.LMG' });
    expect(why(engine, state, OWN)).toBeNull();
    const s = act(engine, state, { type: 'fire', decl: sw('lmg') }).state;
    expect(s.pieces['lmg']!.tags['fire']).toBe('final');
    expect(why(engine, s, OWN)).toMatch(/forfeited its own FP/);
    expect(ownFpOffered(engine, s)).toBe(false);
  });

  it('nor while its MG keeps ROF, though the MG fires again', () => {
    // White 6, colored 1: ROF kept.
    const { engine, state } = game('ge.237', { lmg: 'ge.LMG' }, {}, [6, 1]);
    const s = act(engine, state, { type: 'fire', decl: sw('lmg') }).state;
    expect(s.pieces['lmg']!.tags['fire']).toBeUndefined();
    expect(why(engine, s, OWN)).toMatch(/forfeited its own FP/);
    expect(why(engine, s, sw('lmg'))).toBeNull();
  });

  it('a half-squad that fired its own FP as Final Fire may not then fire its MG', () => {
    const { engine, state } = game('ge.237', { lmg: 'ge.LMG' });
    const s = act(engine, state, { type: 'fire', decl: OWN }).state;
    expect(why(engine, s, sw('lmg'))).not.toBeNull();
  });

  it('a squad fires one SW at no cost, but two spend its own FP', () => {
    const { engine, state } = game('ge.467', { lmg: 'ge.LMG', mmg: 'ge.MMG' });
    let s = act(engine, state, { type: 'fire', decl: sw('lmg') }).state;
    expect(why(engine, s, OWN)).toBeNull();
    s = act(engine, s, { type: 'fire', decl: sw('mmg', 'zK4') }).state;
    expect(why(engine, s, OWN)).toMatch(/forfeited its own FP/);
  });

  it('a half-squad whose MG fired only in First Fire keeps its halved own FP vs an adjacent hex', () => {
    const { engine, state } = game('ge.237', { lmg: 'ge.LMG' }, { g: { ownFpForfeit: true, firedSw: true, firedSwAs: 'first', swUsed: 'lmg' }, lmg: { fire: 'first' } });
    expect(why(engine, state, OWN)).toBeNull();
    const r = act(engine, state, { type: 'fire', decl: OWN });
    expect(r.events.find((e) => e.type === 'sk1.fire.attack')!.payload).toMatchObject({ fp: 2 });
  });

  it('the next Player Turn the half-squad fires its own FP again', () => {
    const { engine, state } = game('ge.237', { lmg: 'ge.LMG' });
    let s = act(engine, state, { type: 'fire', decl: sw('lmg') }).state;
    for (let i = 0; i < 80 && !(s.attacker === 'ge' && s.phase === 'PFPh'); i++) {
      const l = engine.legalActions(s, engine.currentDecision(s)!.owner);
      s = engine.submit(s, l.find((a) => a.type === 'endPhase') ?? l.find((a) => a.type === 'defPass') ?? l[0]!).state;
    }
    expect([s.attacker, s.phase]).toEqual(['ge', 'PFPh']);
    expect(s.pieces['g']!.tags['ownFpForfeit']).toBeUndefined();
    expect(why(engine, s, OWN)).toBeNull();
  });
});
