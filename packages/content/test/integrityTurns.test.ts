import { describe, expect, it } from 'vitest';
import type { Action, GameEvent, GameState } from '@asl/engine';
import { INTEGRITY_REGAIN_DECISION, currentElr, integrityOf, type IntegrityCheckEvent } from '@asl/rules';
import { FixtureBuilder, fixtureActions, newGame, scenarioById } from '../src';
import { slow } from '../../../testing/slow';
import { withoutSnipers } from './snipers';

/*
 * Battlefield Integrity across Player Turns (ASLRB A16.2, A16.21, A16.3): an ELR lowered by an Integrity Check stays lowered
 * "until changed by another Integrity Check"; the units involved move, fire and are attacked normally in the next Player
 * Turn; a regain opportunity is answered at once and none is saved for later. Each is built from a seed whose dice bring
 * its fixture where it stops.
 */

const build = (fixture: string, seed: string) => {
  const g = newGame(withoutSnipers(scenarioById('asl-testbed-integrity')!), seed);
  let s = g.state;
  const events: GameEvent[] = [];
  for (const a of fixtureActions(g.engine, s, fixture)) {
    const t = g.engine.submit(s, a);
    s = t.state;
    events.push(...t.events);
  }
  return { engine: g.engine, s, events };
};
const german = (s: GameState, def = 'ge.467') => Object.values(s.pieces).filter((p) => p.side === 'ge' && p.defId === def && p.loc.kind === 'hex' && p.tags['broken'] !== true).sort((a, b) => (a.id < b.id ? -1 : 1));

describe('A16.21 across Player Turns', () => {
  it('the German ELR lowered in one Player Turn is still lowered in the next German Player Turn, where the units move and fire normally', () => {
    const b = build('bi-elr-drop', 'bi-1');
    const drop = b.events.filter((e) => e.type === 'asl.integrity.check').map((e) => e.payload as IntegrityCheckEvent).find((c) => c.side === 'ge' && c.lowered)!;
    expect(drop).toBeDefined();
    const side = drop.elr.find((x) => x.group === 'side')!;
    expect(side.to).toBe(side.from - 1);
    const f = new FixtureBuilder(b.engine, b.s);
    const turn = b.s.turn;
    // On through the rest of this Player Turn and the next, to the next German Prep Fire Phase.
    f.until('PFPh', { turn: turn + 1, attacker: 'ge' });
    const env = b.engine.env(f.state);
    const squads = german(f.state);
    expect(squads.length).toBeGreaterThan(0);
    // Lowered still, or lower again by a later check (no regain attempt in this game succeeds in between).
    const now = env.query('side.elr', { side: 'ge', nationality: 'ge' }, 3);
    expect(now).toBeLessThanOrEqual(side.to);
    for (const p of squads) expect(currentElr(env, p)).toBe(now);
    // Fire is offered and accepted for a German squad.
    const d = b.engine.currentDecision(f.state)!;
    expect(d.owner).toBe('ge');
    const fire = b.engine.legalActions(f.state, 'ge').find((a) => a.type === 'fire');
    expect(fire).toBeDefined();
    expect(integrityOf(env, 'ge')!.pending).toEqual([]);
    f.until('MPh', { turn: turn + 1, attacker: 'ge' });
    expect(b.engine.legalActions(f.state, 'ge').some((a) => a.type === 'move.start')).toBe(true);
    // The Russians still attack them normally in the Russian Player Turn.
    f.until('PFPh', { turn: turn + 1, attacker: 'ru' });
    const target = german(f.state)[0] ?? Object.values(f.state.pieces).find((p) => p.side === 'ge' && p.loc.kind === 'hex')!;
    const shot = b.engine.legalActions(f.state, 'ru').find((a) => a.type === 'fire' && (a['decl'] as { target: string }).target === (target.loc as { hex: string }).hex);
    if (shot) expect(b.engine.validate(f.state, shot as Action)).toBeNull();
  }, slow(240_000));
});

describe('A16.12, A16.3 across Player Turns', () => {
  it('the reinforcements raise the base to 13 and open one question; answered, no other is asked through the next German RPh', () => {
    const b = build('bi-regain-reinf', 'bi-2');
    const d = b.engine.currentDecision(b.s)!;
    expect(d).toMatchObject({ kind: INTEGRITY_REGAIN_DECISION, owner: 'ge', data: { trigger: 'reinforcements', added: 3, base: 13 } });
    expect((d.data as { cases: { id: string; drm: number }[] }).cases).toContainEqual(expect.objectContaining({ id: 'R', drm: -3 }));
    expect(integrityOf(b.engine.env(b.s), 'ge')!.base).toBe(13);
    const f = new FixtureBuilder(b.engine, b.s);
    f.act({ type: 'integrity.regain', attempt: true });
    let asked = 0;
    for (let guard = 0; guard < 3000 && !f.state.result && !(f.state.turn === 3 && f.state.attacker === 'ge' && f.state.phase === 'PFPh'); guard++) {
      if (b.engine.currentDecision(f.state)?.kind === INTEGRITY_REGAIN_DECISION && (b.engine.currentDecision(f.state)!.data as { trigger: string }).trigger === 'reinforcements') asked++;
      f.pass();
    }
    expect(asked).toBe(0);
    expect(integrityOf(b.engine.env(f.state), 'ge')!.base).toBe(13);
  }, slow(240_000));
});
