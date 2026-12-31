import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { gunFirstFireMode, inCoveredArc, nearestSpine, statics } from '@asl/rules';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { RU_VS_GE, act, makeEngine } from '../../../packages/rules/test/fixtures';
import { caseJShotLimits, shotOptions, splitShotOptions } from '../src/game/ordnance';

/*
 * Defensive First Fire at a moving vehicle outside a Gun's Covered Arc: the Gun may change its CA to fire, at the Case A
 * To Hit DRM (SK4 3.2.4, 3.3.3; ASLRB C3.22, C5.1). The wheel's Vehicle shots are offered so, as the Infantry and Area ones
 * are, not greyed "outside the Covered Arc".
 */
function game(): { engine: Engine; state: GameState } {
  const probe = makeEngine({ scenario: RU_VS_GE, extra: [...sk2CoreModules, ...sk3CoreModules], startPhase: 'MPh', pieces: [] });
  const map = statics(probe.engine.env(probe.state)).map;
  const [from, to] = [map.hex('yK5')!.cube, map.hex('yK7')!.cube];
  const toward = inCoveredArc(from, 0, to) ? 0 : nearestSpine(from, 0, to)!;
  const away = (toward + 3) % 6;
  expect(inCoveredArc(from, away, to)).toBe(false);
  return makeEngine({
    scenario: RU_VS_GE,
    extra: [...sk2CoreModules, ...sk3CoreModules],
    startPhase: 'MPh',
    dice: Array(60).fill(4),
    pieces: [
      { id: 'c', def: 'ge.228c', side: 'ge', hex: 'yK5' },
      { id: 'gun', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: away } },
      { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yK7', tags: { vca: 0, ca: 0 } },
    ],
  });
}

describe('Defensive First Fire at a moving vehicle outside the Covered Arc (SK4 3.2.4)', () => {
  it('the Vehicle shots are offered, turning the Gun; the shot the entry declares turns it and is accepted', () => {
    const { engine, state } = game();
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    const env = engine.env(s);
    const mode = gunFirstFireMode(env, { weapon: 'gun', target: 'yK7', targetType: 'VTT' });
    const vtt = caseJShotLimits(env, 'gun', mode, splitShotOptions(env, 'gun', mode, shotOptions(env, 'gun', mode)), false).filter((o) => o.type === 'VTT' && !o.deliberateImmobilization);
    expect(vtt.length).toBeGreaterThan(0);
    for (const o of vtt) expect([o.label, o.available, o.hint]).toEqual([o.label, true, o.hint]);
    s = act(engine, s, { type: 'defFire.ordnance', side: 'ge', shot: { weapon: 'gun', target: 'yK7', targetType: 'VTT', ca: nearestSpine(statics(env).map.hex('yK5')!.cube, s.pieces['gun']!.tags['ca'] as number, statics(env).map.hex('yK7')!.cube)! } } as never).state;
    expect(s.pieces['gun']!.tags['fire']).toBeTruthy();
  });
});
