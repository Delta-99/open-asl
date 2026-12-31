import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, redactState, turnModule, type HexTerrainSpec } from '@asl/rules';
import { sk1CoreModules } from '../../packages/rules/src/sk1';
import { sk2CoreModules } from '../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../packages/rules/src/sk3';
import { act, makeEngine } from '../../packages/rules/test/fixtures';
import { viewState } from '../src/lib/views';
import { KEY } from './viewShape';

/*
 * The Overrun record (ext `asl.ovr`, ASLRB D7.1) names the move it belongs to by its number (`moveStack`), an event count a
 * view keys (A12.1 footnote 18): it is keyed as the move state's own number is, so a seat's view still ties the Overrun to
 * the move, and offers what the full state does. Board u, Open Ground: the Russian T-34 in uE3 overruns a German 4-6-7 in
 * uE2.
 */
const MODULES: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const OPEN: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const SIDES = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };

const view = (engine: Engine, s: GameState, side: string) => viewState(KEY, redactState(engine, s, side));
const offered = (engine: Engine, s: GameState, side: string) =>
  engine
    .legalActions(s, side)
    .map(({ decisionId: _d, ...a }) => JSON.stringify(a))
    .sort();

describe('views key the Overrun record\'s move number (D7.1)', () => {
  it('as the move state\'s, for both seats, with the same actions offered while the Overrun is pending', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      terrain: OPEN,
      scenario: SIDES,
      modules: MODULES,
      startPhase: 'MPh',
      dice: Array(80).fill(6),
      pieces: [
        { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uE3', tags: { vca: 0, ca: 0 } },
        { id: 'sq', def: 'ge.467', side: 'ge', hex: 'uE2' },
        { id: 'g9', def: 'ge.467', side: 'ge', hex: 'uA10' },
      ],
    });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
    while (engine.currentDecision(s)?.owner === 'ge' && engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    const step = engine.legalActions(s, 'ru').find((a) => a.type === 'move.step' && a['to'] === 'uE2' && !!a['vovr']);
    expect(step, 'the Overrun step').toBeDefined();
    s = act(engine, s, step as never).state;
    let seen = 0;
    for (let i = 0; i < 12 && s.ext['asl.ovr']; i++) {
      expect(typeof (s.ext['asl.ovr'] as { moveStack: unknown }).moveStack).toBe('number');
      for (const side of ['ru', 'ge']) {
        const v = view(engine, s, side);
        const ovr = v.ext['asl.ovr'] as { moveStack: unknown };
        expect(typeof ovr.moveStack).toBe('string');
        expect(ovr.moveStack).toBe((v.ext['sk1.move'] as { stack: unknown }).stack);
        expect(JSON.stringify(v.ext)).not.toMatch(/"(?:stack|moveStack)":\d/);
      }
      const owner = engine.currentDecision(s)!.owner;
      expect(offered(engine, view(engine, s, owner), owner)).toEqual(offered(engine, s, owner));
      seen++;
      const pass = engine.legalActions(s, owner).find((a) => /^(defPass|ovr\.preventPass|reactionFire\.pass)$/.test(a.type)) ?? engine.legalActions(s, owner).find((a) => /pass|decline|done/i.test(a.type));
      if (!pass) break;
      s = act(engine, s, pass as never).state;
    }
    expect(seen).toBeGreaterThan(0);
  });
});
