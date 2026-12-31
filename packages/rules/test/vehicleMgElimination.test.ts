import { describe, expect, it } from 'vitest';
import type { Action, Ctx, RuleModule } from '@asl/engine';
import { swHeldBy } from '../src';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { RU_VS_GE, act, makeEngine } from './fixtures';

/*
 * A vehicular MG is part of its vehicle (SK4 7.8): when the vehicle is eliminated outright (a Campaign Game Escape), its MGs go with it. Left in the hex, Infantry could recover one as an ordinary SW.
 */
const kill: RuleModule = {
  id: 'test.kill',
  install(r) {
    r.action<Action & { id: string }>({
      type: 'test.kill',
      decisionKinds: ['phase'],
      resolve(ctx: Ctx, a) {
        ctx.emit('piece.eliminated', { id: a.id, reason: 'test' });
      },
    });
  },
};

describe('an eliminated vehicle takes its MGs with it (SK4 7.8)', () => {
  it('its BMG is eliminated with it, not left in the hex; a squad SW still drops as usual', () => {
    const { engine, state } = makeEngine({
      scenario: RU_VS_GE,
      extra: [...sk2CoreModules, ...sk3CoreModules, kill],
      startPhase: 'PFPh',
      pieces: [
        { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yK8', tags: { vca: 0, ca: 0 } },
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'yK8' },
        { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g' },
        { id: 'q', def: 'ru.447', side: 'ru', hex: 'yA1' },
      ],
    });
    const mgs = swHeldBy(state, 'pz');
    expect(mgs.length).toBeGreaterThan(0);
    let s = act(engine, state, { type: 'test.kill', id: 'pz', side: 'ru' } as never).state;
    for (const m of mgs) expect(s.pieces[m.id]!.loc.kind).toBe('eliminated');
    s = act(engine, s, { type: 'test.kill', id: 'g', side: 'ru' } as never).state;
    expect(s.pieces['lmg']!.loc).toMatchObject({ kind: 'hex', hex: 'yK8' });
  });
});
