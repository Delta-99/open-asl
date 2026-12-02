import { describe, expect, it } from 'vitest';
import type { RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/* Carrying a wounded man (ASLRB A17.2). */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const game = (pieces: PieceSpec[]) => makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'MPh', pieces: [...pieces, { id: 'x', def: 'ru.447', side: 'ru', hex: 'uB10' }] });
const W: PieceSpec = { id: 'l', def: 'ge.L81', side: 'ge', hex: 'uG5', tags: { wounds: 1 } };

describe('A17.2: a Good Order MMC may carry a Good Order wounded man for five PP', () => {
  it('is offered for each Good Order MMC of his Location; not by a broken one, not while he portages a SW', () => {
    const { engine, state } = game([W, { id: 'a', def: 'ge.467', side: 'ge', hex: 'uG5' }, { id: 'b', def: 'ge.447', side: 'ge', hex: 'uG5', tags: { broken: true } }]);
    const opts = engine.legalActions(state, 'ge').filter((a) => a.type === 'wound.carry').map((a) => [a['unit'], a['by']]);
    expect(opts).toEqual([['l', 'a']]);
    const v = (by: string) => engine.validate(state, { type: 'wound.carry', unit: 'l', by, side: 'ge', decisionId: engine.currentDecision(state)!.id } as never);
    expect(v('b')).toMatch(/broken/);
    const sw = game([W, { id: 'a', def: 'ge.467', side: 'ge', hex: 'uG5' }, { id: 'm', def: 'ge.LMG', side: 'ge', heldBy: 'l' }]);
    expect(sw.engine.legalActions(sw.state, 'ge').some((a) => a.type === 'wound.carry')).toBe(false);
  });

  it('the pair moves together, the carrier\'s portage five PP more, the carried man on the carrier\'s MF; gone as the MPh ends', () => {
    const { engine, state } = game([W, { id: 'a', def: 'ge.467', side: 'ge', hex: 'uG5' }]);
    let s = act(engine, state, { type: 'wound.carry', unit: 'l', by: 'a' }).state;
    expect(s.pieces['l']!.tags['carriedBy']).toBe('a');
    expect(engine.validate(s, { type: 'move.start', units: ['a'], side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/move together/);
    const env = engine.env(s);
    const stack = ['a', 'l'];
    // 4 MF, +2 with the (wounded) leader (A17.2: his bonus still applies), less two for 5 PP over an IPC of 3.
    expect(env.query('unit.mf', { unit: 'a', stack, doubleTime: false }, 4)).toBe(4);
    expect(env.query('unit.mf', { unit: 'l', stack, doubleTime: false }, 3)).toBe(4);
    s = act(engine, s, { type: 'move.start', units: ['a', 'l'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uG4' }).state;
    expect(s.pieces['l']!.tags['carriedBy']).toBe('a');
    for (let i = 0; i < 20 && s.phase === 'MPh'; i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const pick = legal.find((x) => x.type === 'move.end') ?? legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'endPhase')!;
      s = act(engine, s, pick).state;
    }
    expect(s.pieces['l']!.tags['carriedBy']).toBeUndefined();
    expect(s.pieces['l']!.loc).toEqual(s.pieces['a']!.loc);
  });
});
