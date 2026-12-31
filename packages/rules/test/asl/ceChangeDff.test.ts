import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo } from '../fixtures';

/*
 * ASLRB D5.33: a CE counter placed or removed "is a separate action ... that allows attacks vs the vehicle on the preceding
 * MP expenditure (including possible attacks by Residual-FP/OBA if a CE counter is placed)", and it may not happen "between
 * the time it is named as a target and the time all fire against it allowed by its last MP expenditure is resolved". The
 * Starter Kit (SK4 3.3.2) is silent: no fire follows the change there. Board u, Open Ground: a German BU T-34 drives from
 * uE8 to uE7, two hexes from a Russian 4-4-7 in uE5.
 */
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const GE_FIRST = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const game = (modules: RuleModule[]) =>
  makeEngine({ board: 'u', terrain: MAP, scenario: GE_FIRST, modules, startPhase: 'MPh', dice: Array(400).fill(4), pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ge', hex: 'uE8', tags: { vca: 0, ca: 0 } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE5' }] }) as { engine: Engine; state: GameState };
type Step = Omit<Action, 'decisionId' | 'side'>;
const go = (engine: Engine, s: GameState, a: Step) => act(engine, s, a).state;
const passAll = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass', side: 'ru' } as Step).state;
  return s;
};

describe('ASLRB D5.33: a CE change reopens First Fire on the preceding MP', () => {
  it('full ASL: the BU T-34 enters uE7 (no fire can touch it), goes CE, and the 4-4-7 is offered First Fire at it; none while that is open', () => {
    const { engine, state } = game(ASL);
    let s = passAll(engine, go(engine, state, { type: 'vmove.start', vehicle: 'v' }));
    s = passAll(engine, go(engine, s, { type: 'move.step', to: 'uE7' }));
    expect(engine.currentDecision(s)?.owner).toBe('ge');
    s = go(engine, s, { type: 'vmove.ce', vehicle: 'v', ce: true } as Step);
    expect(s.pieces['v']!.tags['ce']).toBe(true);
    const d = engine.currentDecision(s)!;
    expect(d.kind).toBe('firstFire');
    expect(d.owner).toBe('ru');
    // Named as a target and the fire not yet resolved: the mover may not change CE/BU (it is not its decision).
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.ce')).toBe(false);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'defFire')).toBe(true);
    // Passing gives the move back; the next German MPh the T-34 moves again.
    s = passAll(engine, s);
    expect(engine.currentDecision(s)?.owner).toBe('ge');
    s = passAll(engine, go(engine, s, { type: 'vmove.stop' }));
    s = passAll(engine, go(engine, s, { type: 'vmove.end' }));
    s = playTo(engine, s, 'ge', 'MPh', (_st, dd) => (dd.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(s.turn).toBe(2);
    s = passAll(engine, go(engine, s, { type: 'vmove.start', vehicle: 'v' }));
    s = passAll(engine, go(engine, s, { type: 'move.step', to: 'uE6' }));
    expect(s.pieces['v']!.loc).toMatchObject({ kind: 'hex', hex: 'uE6' });
  });

  it('the Starter Kit: the CE change gives the move straight back', () => {
    const { engine, state } = game(SK);
    let s = passAll(engine, go(engine, state, { type: 'vmove.start', vehicle: 'v' }));
    s = passAll(engine, go(engine, s, { type: 'move.step', to: 'uE7' }));
    s = go(engine, s, { type: 'vmove.ce', vehicle: 'v', ce: true } as Step);
    expect(s.pieces['v']!.tags['ce']).toBe(true);
    expect(engine.currentDecision(s)?.owner).toBe('ge');
    expect(engine.currentDecision(s)?.kind).not.toBe('firstFire');
  });
});
