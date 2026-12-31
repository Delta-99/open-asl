import { describe, expect, it } from 'vitest';
import { newGame, scenarioById } from '@asl/content';
import type { GameState, Piece } from '@asl/engine';
import type { ScenarioDef } from '@asl/rules';
import { gameDecision } from '../src';

/** LMA6: the Free French win at game end if no Good Order German is left in the buildings of hexrows I to P. */
const LMA6 = scenarioById('lma-6')!;
/** LMA5: the Americans win at the end of their MPh with a unit of each company in one building and fewer MMC lost. */
const LMA5 = scenarioById('lma-5')!;

/** The scenario's opening position with `side`'s pieces all eliminated (or none when null), at Turn 5 of the RPh. */
function envOf(scenario: ScenarioDef, gone: string | null) {
  const { engine, state } = newGame(scenario, 'decision', { los: 'grid' });
  const pieces: Record<string, Piece> = {};
  for (const p of Object.values(state.pieces)) pieces[p.id] = p.side === gone ? { ...p, loc: { kind: 'eliminated' } } : p;
  const s: GameState = { ...state, pieces, turn: 5, phase: 'RPh' };
  return engine.env(s);
}

describe('what decided a game, for the report and the game-over screen', () => {
  it('scenario end won on a condition: the condition met is named', () => {
    const d = gameDecision(envOf(LMA6, 'ge'), LMA6, { winner: 'br', reason: 'scenario end', turn: 5, phase: 'RPh' });
    expect(d.decidedBy).toEqual(['No Good Order Germans in the 27 buildings of hexrows I to P of board U at game end']);
    expect(d.how).toBe('No Good Order Germans left in the objective at game end');
  });

  it('scenario end won by holding on: nothing the winner met, so the attacker\'s failed condition is the account', () => {
    const d = gameDecision(envOf(LMA6, null), LMA6, { winner: 'ge', reason: 'scenario end', turn: 5, phase: 'RPh' });
    expect(d.decidedBy).toEqual([]);
    expect(d.how).toBe('The Free French never cleared the objective');
  });

  it('held on against a condition with a CVP proviso: the part the loser failed is the account, never the CVP limit he kept', () => {
    // "Provided the Germans do not amass >= 9 CVP, the Free French win if they Control all the hexes": no French
    // losses (the limit kept), and no hex Controlled.
    const hexes = (LMA6.victory[0] as { hexes: string[] }).hexes;
    const scenario: ScenarioDef = {
      ...LMA6,
      victory: [{ kind: 'all', side: 'br', of: [{ kind: 'cvpBelow', side: 'br', cvp: 9 }, { kind: 'controlHexes', side: 'br', hexes, atLeast: hexes.length }] }],
    };
    const d = gameDecision(envOf(scenario, null), scenario, { winner: 'ge', reason: 'scenario end', turn: 5, phase: 'RPh' });
    expect(d.decidedBy).toEqual([]);
    expect(d.how).toBe(`The Free French did not control all of ${hexes.length} hexes at game end (0 of ${hexes.length} held)`);
  });

  it('control of every named hex reads "all of", one hex is named alone, and a part names how many (VC at game end)', () => {
    const hexes = (LMA6.victory[0] as { hexes: string[] }).hexes;
    const sc = (vc: Partial<{ hexes: string[]; atLeast: number; immediate: boolean; hexesLabel: string }>): ScenarioDef => ({
      ...LMA6,
      victory: [{ kind: 'controlHexes', side: 'br', hexes: vc.hexes ?? hexes.slice(0, 3), atLeast: vc.atLeast ?? (vc.hexes ?? hexes.slice(0, 3)).length, ...(vc.immediate ? { immediate: true } : {}), ...(vc.hexesLabel ? { hexesLabel: vc.hexesLabel } : {}) }],
    });
    const how = (s: ScenarioDef) => gameDecision(envOf(s, null), s, { winner: 'ge', reason: 'scenario end', turn: 5, phase: 'RPh' }).how;
    expect(how(sc({}))).toMatch(/^The Free French did not control all of \S+, \S+ and \S+ at game end \(0 of 3 held\)$/);
    expect(how(sc({ hexes: hexes.slice(0, 1) }))).toMatch(/^The Free French did not control \S+ at game end$/);
    expect(how(sc({ atLeast: 2 }))).toMatch(/^The Free French did not control 2 of \S+, \S+ and \S+ at game end \(0 of 3 held\)$/);
    expect(how(sc({ hexesLabel: 'bridge hexes' }))).toBe('The Free French did not control all of the 3 bridge hexes at game end (0 of 3 held)');
    expect(how(sc({ immediate: true }))).toMatch(/^The Free French never controlled all of \S+, \S+ and \S+ \(0 of 3 held\)$/);
  });

  it('result decided: the CVP proviso broken is the account, and when the game stopped', () => {
    const hexes = (LMA6.victory[0] as { hexes: string[] }).hexes;
    const scenario: ScenarioDef = {
      ...LMA6,
      victory: [{ kind: 'all', side: 'br', of: [{ kind: 'cvpBelow', side: 'br', cvp: 9 }, { kind: 'controlHexes', side: 'br', hexes, atLeast: hexes.length }] }],
    };
    const { engine, state } = newGame(scenario, 'decision', { los: 'grid' });
    const loss = (unit: string) => ({ unit, side: 'br', kind: 'eliminated', defId: 'x', vp: 2, turn: 3, phase: 'DFPh', reason: 'test' });
    const s: GameState = { ...state, turn: 3, phase: 'DFPh', ext: { ...state.ext, 'sk1.casualties': ['a', 'b', 'c', 'd', 'e'].map(loss) } };
    const d = gameDecision(engine.env(s), scenario, { winner: 'ge', reason: 'result decided', turn: 3, phase: 'DFPh' });
    expect(d).toEqual({ how: 'The Free French lost 10 CVP, not under 9; the result could no longer change, so the game ended in Turn 3 Defensive Fire Phase', decidedBy: [] });
  });

  it('a draw: neither side met its conditions', () => {
    const d = gameDecision(envOf(LMA6, null), LMA6, { winner: null, reason: 'scenario end', turn: 5, phase: 'RPh' });
    expect(d).toEqual({ how: 'Neither side met its victory conditions', decidedBy: [] });
  });

  it('a concession names who gave up and no condition', () => {
    const d = gameDecision(envOf(LMA6, 'ge'), LMA6, { winner: 'br', reason: 'concession', turn: 3, phase: 'MPh', loserName: 'Kurt' });
    expect(d).toEqual({ how: 'Kurt conceded in Turn 3 Movement Phase', decidedBy: [] });
    expect(gameDecision(envOf(LMA6, null), LMA6, { winner: 'ge', reason: 'concession', turn: 3, phase: 'MPh' }).how).toBe('Free French conceded in Turn 3 Movement Phase');
  });

  it('annihilation names the side wiped out, and the condition it settled', () => {
    const d = gameDecision(envOf(LMA6, 'ge'), LMA6, { winner: 'br', reason: 'annihilation', turn: 4, phase: 'PFPh' });
    expect(d.how).toBe('The last German unit died in Turn 4');
    expect(d.decidedBy).toEqual(['No Good Order Germans in the 27 buildings of hexrows I to P of board U at game end']);
  });

  it('nothing left to play: the condition that settled it, and why the game stopped', () => {
    const d = gameDecision(envOf(LMA6, 'ge'), LMA6, { winner: 'br', reason: 'nothing left to play', turn: 4, phase: 'PFPh' });
    expect(d.how).toBe('No Good Order Germans left in the objective at game end; with nothing left to play, the game ended in Turn 4');
    expect(d.decidedBy).toHaveLength(1);
  });

  it('an immediate win with nothing met says when, and lists nothing', () => {
    const d = gameDecision(envOf(LMA5, null), LMA5, { winner: 'am', reason: 'sudden death', turn: 2, phase: 'MPh' });
    expect(d).toEqual({ how: 'Won immediately in Turn 2 Movement Phase', decidedBy: [] });
  });

  it('a timeout names who ran out the clock', () => {
    expect(gameDecision(envOf(LMA6, null), LMA6, { winner: 'br', reason: 'timeout', turn: 2, phase: 'MPh', loserName: 'Kurt' })).toEqual({ how: 'Kurt ran out the clock in Turn 2', decidedBy: [] });
  });
});
