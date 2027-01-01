import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { aslCoreModules, piecesModule, sk2CoreModules, sk3CoreModules, turnModule } from '@asl/rules';
import { sk1CoreModules } from '../../../packages/rules/src/sk1';
import { RU_VS_GE, act, makeEngine } from '../../../packages/rules/test/fixtures';
import { describeEvents } from '../src/game/describe';

/*
 * The game log of a rout step into a shellhole hex at the Open Ground cost (ASLRB B2.4): the hex is named as entered as
 * Open Ground, with the Interdiction it drew; the two-MF step into the same hex reads as an ordinary step, not Open Ground.
 */
describe('game log: a rout into a shellhole hex as Open Ground (ASLRB B2.4)', () => {
  const open = Object.fromEntries(['uO3', 'uO4', 'uO6', 'uO7', 'uO8', 'uN4', 'uN5', 'uN6', 'uP4', 'uP5', 'uP6'].map((h) => [h, { terrain: 'open' }]));
  function routInto(openGround: boolean, uphill = false) {
    const { engine, state } = makeEngine({
      board: 'u',
      terrain: { ...open, uO5: { terrain: 'shellholes', ...(uphill ? { elevation: 1 } : {}) }, uO7: { terrain: 'woods' } },
      scenario: RU_VS_GE,
      modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
      startPhase: 'RtPh',
      dice: [1, 1, 1, 1],
      pieces: [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uO4', tags: { broken: true, dm: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uO2' }],
    });
    let s: GameState = state;
    while (engine.currentDecision(s)?.kind === 'volBreak') s = act(engine, s, { type: 'rout.volBreakDone' }).state;
    const owner = engine.currentDecision(s)!.owner;
    const des = engine.legalActions(s, owner).find((a) => a.type === 'rout.designate');
    if (des) s = act(engine, s, des).state;
    const r = act(engine, s, { type: 'rout.step', unit: 'r', to: 'uO5', ...(openGround ? { openGround: true } : {}) });
    return describeEvents(engine.env(r.state), r.events.map((e, i) => ({ ...e, seq: i + 1 })) as never, 'ru')
      .map((l) => l.text)
      .filter((t) => t.startsWith('Rout:'));
  }

  it('names the Open Ground entry and the Interdiction it drew; the two-MF entry is not Open Ground', () => {
    expect(routInto(true).join(' ')).toMatch(/Rout: .* to .*O5 as Open Ground \(1 MF, ASLRB B2\.4\) · .*nterdict/);
    const two = routInto(false).join(' ');
    expect(two).toMatch(/Rout: .* to .*O5 · /);
    expect(two).not.toMatch(/as Open Ground/);
  });

  it('uphill the Open Ground cost doubles, and the log says the two MF paid (ASLRB B10.4)', () => {
    expect(routInto(true, true).join(' ')).toMatch(/O5 as Open Ground \(2 MF, ASLRB B2\.4\)/);
  });
});
