import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { T3 } from '../src/sk3/status';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * A wreck as cover and Hindrance (SK4 7.4, 7.4.1; ASLRB D9.3, D9.4): "All Infantry in the same location as a wreck/friendly
 * AFV are entitled to a +1 TEM ... unless the wreck/AFV is a Moving Target. If it is a Moving Target, then there is no TEM
 * until it stops and then only after the AFPh." The wreck of an AFV knocked out after it moved that Player Turn is such a
 * Moving Target: it gives neither cover nor Hindrance until the phases after the AFPh, and gives both from then on.
 */

const extra = [...sk2CoreModules, ...sk3CoreModules];
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** A German panzer's wreck in yM6 beside a German squad, a Russian squad in yM5 and another in yM8 (the LOS yM5-yM8 runs through yM6). */
const pieces = (wreckTags: Record<string, boolean>): PieceSpec[] => [
  { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'yM6', tags: { vca: 0, ca: 0, wreck: true, ...wreckTags } },
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM6' },
  { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM5' },
  { id: 'r2', def: 'ru.447', side: 'ru', hex: 'yM8' },
];
/** The German Player Turn: the Russians are the DEFENDER. */
const game = (startPhase: string, wreckTags: Record<string, boolean>, dice: number[] = [3, 3]) => makeEngine({ pieces: pieces(wreckTags), scenario: { ...RU_VS_GE, firstSide: 'ge' }, extra, startPhase, dice });
const hindrance = (engine: Engine, s: GameState) => engine.env(s).query('los.trace', { from: 'yM5', to: 'yM8' }, { clear: true, hindrance: 0, parts: [] }).hindrance;
const drmOnSquad = (r: { events: { type: string; payload: unknown }[] }) => ev(r, 'sk1.fire.result').find((x) => x['unit'] === 'g')!['drm'] ?? 0;

describe('the wreck of a Moving Target is no cover nor Hindrance until after the AFPh (SK4 7.4, 7.4.1; ASLRB D9.3, D9.4)', () => {
  it('in the DFPh of the Player Turn its AFV moved in: no +1 TEM for the squad beside it, no +1 Hindrance through it', () => {
    const { engine, state } = game('DFPh', { [T3.movingTarget]: true });
    expect(hindrance(engine, state)).toBe(0);
    const r = act(engine, state, { type: 'fire', decl: { units: ['r'], sw: [], target: 'yM6' } } as never);
    expect(drmOnSquad(r)).toBe(0);
  });

  it('after the AFPh of that Player Turn it is both', () => {
    const { engine, state } = game('RtPh', { [T3.movingTarget]: true });
    expect(hindrance(engine, state)).toBe(1);
    expect(engine.env(state).query('rout.openGroundCovered', { side: 'ge', hex: 'yM6' } as never, false)).toBe(true);
  });

  it('a wreck that did not move this Player Turn covers at once', () => {
    const { engine, state } = game('DFPh', {});
    expect(hindrance(engine, state)).toBe(1);
    const r = act(engine, state, { type: 'fire', decl: { units: ['r'], sw: [], target: 'yM6' } } as never);
    expect(drmOnSquad(r)).toBe(1);
  });

  it('its Moving Target status ends with the Player Turn: in the next one the squad beside it has the +1 TEM', () => {
    const { engine, state } = game('DFPh', { [T3.movingTarget]: true }, [3, 3, 3, 3, 3, 3, 3, 3]);
    let s = state;
    for (let i = 0; i < 60 && !(s.attacker === 'ru' && s.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(s)!;
      s = act(engine, s, { type: d.kind === 'firstFire' ? 'defPass' : 'endPhase', side: d.owner } as never).state;
    }
    expect([s.attacker, s.phase]).toEqual(['ru', 'PFPh']);
    expect(s.pieces['w']!.tags[T3.movingTarget]).toBeUndefined();
    expect(hindrance(engine, s)).toBe(1);
    const r = act(engine, s, { type: 'fire', decl: { units: ['r'], sw: [], target: 'yM6' } } as never);
    expect(drmOnSquad(r)).toBe(1);
  });
});
