import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';

/*
 * A12.2: "a concealed vehicle's or Gun's Target Size DRM is revealed only after the To Hit DR and only if it turns a miss
 * into a hit or a hit into a miss"; a Small Target turning a hit into a miss keeps the "?". A12.11: a 5/8" Dummy stack may
 * claim an Emplaced Gun "without Emplacement TEM", so the Emplacement TEM is as secret as the size. Board z, open ground: a
 * German 75mm AT Gun in zK9 fires on the Infantry Target Type at a British 57mm AT Gun (Small Target, +1) Emplaced (+2)
 * beneath a "?" in zK5, or at a Dummy stack there.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const scenario = {
  firstSide: 'ge',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
    { side: 'br', name: 'British', nationality: 'br', elr: 3 },
  ],
};
const firer: PieceSpec[] = [
  { id: 'gc', def: 'ge.228c', side: 'ge', hex: 'zK9' },
  { id: 'g75', def: 'ge.AT75L', side: 'ge', heldBy: 'gc', tags: { ca: 0 } },
];
const realGun: PieceSpec[] = [
  { id: 'bc', def: 'br.228c', side: 'br', hex: 'zK5', tags: { concealed: true } },
  { id: 'b57', def: 'br.AT57L', side: 'br', heldBy: 'bc', tags: { ca: 3, concealed: true, emplaced: true } },
  { id: 'q1', def: CZ_DEF_ID, side: 'br', hex: 'zK5' },
];
const dummies: PieceSpec[] = [
  { id: 'q1', def: CZ_DEF_ID, side: 'br', hex: 'zK5' },
  { id: 'q2', def: CZ_DEF_ID, side: 'br', hex: 'zK5' },
];
const knownSquad: PieceSpec = { id: 'bs', def: 'br.458', side: 'br', hex: 'zK5' };
const bed = (target: PieceSpec[], dice: number[]) => makeEngine({ board: 'z', scenario: scenario as never, modules: ASL, startPhase: 'PFPh', pieces: [...firer, ...target], counters: { [CZ_DEF_ID]: CZ_DEF }, dice });
const shotAction = (engine: Engine, s: GameState, targetType: string) => {
  const a = engine.legalActions(s, 'ge').find((x) => x.type === 'fire.ordnance' && (x['shot'] as { target: string }).target === 'zK5' && (x['shot'] as { targetType: string }).targetType === targetType);
  if (!a) throw new Error(`no ${targetType} shot at zK5`);
  return a as Action;
};
interface Shot {
  th: number;
  dr: [number, number];
  drm: number;
  outcome: string;
  explain: { id: string; label: string }[];
  caseK?: { th: number; hit: boolean };
}
const shoot = (target: PieceSpec[], dice: number[], targetType: string) => {
  const { engine, state } = bed(target, [...dice, ...Array(30).fill(6)]);
  const t = engine.submit(state, shotAction(engine, state, targetType));
  const ev = t.events as LoggedEvent[];
  return { shot: ev.find((e) => e.type === 'sk2.ordnance.shot')!.payload as Shot, state: t.state, lost: ev.filter((e) => e.type === 'sk4.concealment.lost') };
};
const SIZE = 'sk2.th.targetSize';
const EMPL = 'sk2.th.emplacement';
const shown = (s: Shot) => s.explain.map((x) => x.id).filter((id) => id === SIZE || id === EMPL).sort();
/** Two dice adding up to `n` (2-12). */
const pair = (n: number): [number, number] => [Math.min(6, n - 1), n - Math.min(6, n - 1)];
const hit = (s: Shot) => s.outcome === 'hit' || s.outcome === 'ch';

describe('A12.2: the Target Size of a Gun beneath a "?" (an Area Target Type shot at the "?" Location)', () => {
  // The visible DRM is read off a shot that misses whatever the secret (12).
  const base = shoot(realGun, [6, 6], 'ATT').shot;
  const needed = base.th - base.drm; // the highest Original DR that hits without the secret +1

  it('a miss either way: the size is not shown, and the shot reads as one at a Dummy stack', () => {
    expect(shown(base)).toEqual([]);
    const dummy = shoot(dummies, [6, 6], 'ATT').shot;
    expect(dummy.drm).toBe(base.drm);
    expect(dummy.explain).toEqual(base.explain);
  });

  it('a hit either way: not shown', () => {
    const r = shoot(realGun, pair(needed - 2), 'ATT');
    expect(hit(r.shot)).toBe(true);
    expect(shown(r.shot)).toEqual([]);
  });

  it('a hit that the Small Target turns into a miss: shown, the shot misses, and the Gun keeps its "?" (no hit, no Case A)', () => {
    const r = shoot(realGun, pair(needed), 'ATT');
    expect(r.shot.outcome).toBe('miss');
    expect(shown(r.shot)).toEqual([SIZE]);
    expect(r.state.pieces['bc']!.tags['concealed']).toBe(true);
    expect(r.lost).toEqual([]);
  });

  it('the same DR at a Dummy stack hits: a Dummy has no size', () => {
    const r = shoot(dummies, pair(needed), 'ATT');
    expect(hit(r.shot)).toBe(true);
    expect(shown(r.shot)).toEqual([]);
  });
});

describe('A12.2, A12.11: Target Size and Emplacement TEM on the Infantry Target Type at Known and concealed units (A12.13)', () => {
  // A Known British squad in the Location beside the "?": one To Hit DR, the concealed units' number two lower (Case K).
  const target = [knownSquad, ...realGun];
  const base = shoot(target, [6, 6], 'ITT').shot;
  const needed = base.th - base.drm; // without the secret +3 (Small Target +1, Emplacement +2)

  it('a miss either way: neither is shown', () => {
    expect(shown(base)).toEqual([]);
    expect(base.caseK).toBeDefined();
  });

  it('a DR that hits the Known unit either way but the concealed number only without them: both are shown, and the concealed units are missed (the Case K number decides too)', () => {
    // Original 4: without the secret 4 hits (TH 8) and 6 meets Case K's; with it 7 hits the Known squad only.
    const r = shoot(target, pair(needed - 4), 'ITT');
    expect(hit(r.shot)).toBe(true);
    expect(r.shot.caseK?.hit).toBe(false);
    expect(shown(r.shot)).toEqual([EMPL, SIZE]);
    expect(r.state.pieces['bc']!.tags['concealed']).toBe(true);
  });
});
