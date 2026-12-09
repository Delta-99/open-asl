import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { DR_ORIGINAL, drNeeded, inCoveredArc, nearestSpine, sk2CoreModules, statics, type DrOriginalFn, type OriginalDr } from '../src';
import { GE_VS_BR, RU_VS_GE, act, makeEngine } from './fixtures';

/*
 * The shared `dr.original` procedure hears of every Original DR that ASLRB A14.1 could count ("a TH, MC, TC, non-OBA IFT,
 * or Entrenching, Original DR"), with its kind and the side that makes it, and changes nothing. A rule wraps it; here a
 * recorder does. Board z: the Germans in the stone building K5 Defensive First Fire at Russians stepping from J3 into K3.
 */

function recording() {
  const seen: OriginalDr[] = [];
  const recorder: RuleModule = {
    id: 'test.drOriginal',
    install(r) {
      r.procedure<DrOriginalFn>(DR_ORIGINAL, (next) => (ctx, dr) => {
        seen.push(dr);
        next!(ctx, dr);
      });
    },
  };
  return { seen, recorder };
}

function game(dice: number[]) {
  const { seen, recorder } = recording();
  const { engine, state } = makeEngine({
    board: 'z',
    terrain: { zJ3: { terrain: 'building-stone' }, zK5: { terrain: 'building-stone' } },
    scenario: RU_VS_GE,
    startPhase: 'MPh',
    extra: [recorder],
    dice: [...dice, ...Array(80).fill(6)],
    pieces: [
      { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zJ3' },
      { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zJ3' },
      { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK5' },
    ],
  }) as { engine: Engine; state: GameState };
  return { engine, state, seen };
}

function fireAtK3(engine: Engine, state: GameState, mover: string) {
  let s = act(engine, state, { type: 'move.start', units: [mover] }).state;
  s = act(engine, s, { type: 'move.step', to: 'zK3' }).state;
  expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
  return act(engine, s, { type: 'defFire', decl: { units: ['g1', 'g2'], sw: [], target: 'zK3' } });
}

const sum = (d: number[]) => d.reduce((a, b) => a + b, 0);

describe('dr.original: every Original DR A14.1 could count, with its kind and maker', () => {
  it('a fire attack is an IFT DR made by the firer; each check it causes is a MC (or a PTC, a TC) made by the owner of the unit that takes it', () => {
    // 8 FP, DR 8 (-1 FFNAM, -1 FFMO): a MC for the moving squad, which the Russians roll.
    const { engine, state, seen } = game([4, 4, 3, 3]);
    const t = fireAtK3(engine, state, 'r1');
    const attack = t.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { dr: number[] };
    const checks = t.events.filter((e) => e.type === 'sk1.check').map((e) => e.payload as { unit: string; kind: string; dr: number });
    expect(checks.length).toBeGreaterThan(0);
    expect(seen).toEqual([
      { kind: 'IFT', by: 'ge', total: sum(attack.dr), label: 'Fire attack on zK3' },
      ...checks.map((c) => ({ kind: c.kind === 'MC' ? 'MC' : 'TC', by: 'ru', total: c.dr, label: expect.stringContaining(`for ${c.unit}`), unit: c.unit })),
    ]);
    // One entry per DR the action rolled: nothing else it rolled was of a listed kind.
    expect(t.events.filter((e) => e.type === 'dice.rolled')).toHaveLength(seen.length);
  });

  it('Residual FP attacks for the side that left it, not the side moving into it (A8.2)', () => {
    // A 6 6 leaves the first attack with no result, and Residual FP in K3.
    const { engine, state, seen } = game([6, 6]);
    const t = fireAtK3(engine, state, 'r1');
    expect(t.state.hexMarkers['zK3']?.['residualFp']).toBeGreaterThan(0);
    seen.length = 0;
    let s = act(engine, t.state, { type: 'move.end' }).state;
    s = act(engine, s, { type: 'move.start', units: ['r2'] }).state;
    const r = act(engine, s, { type: 'move.step', to: 'zK3' });
    const residual = r.events.find((e) => e.type === 'dice.rolled' && (e.payload as { label: string }).label.startsWith('Residual FP'));
    expect(residual).toBeDefined();
    expect(seen[0]).toMatchObject({ kind: 'IFT', by: 'ge', total: sum((residual!.payload as { dice: number[] }).dice) });
  });

  it('the default rolls nothing and changes nothing: the same game with and without a rule wrapping it', () => {
    const plain = makeEngine({
      board: 'z',
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice: [4, 4, 3, 3, ...Array(80).fill(6)],
      pieces: [
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zJ3' },
        { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zJ3' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
        { id: 'g2', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
      terrain: { zJ3: { terrain: 'building-stone' }, zK5: { terrain: 'building-stone' } },
    }) as { engine: Engine; state: GameState };
    const wrapped = game([4, 4, 3, 3]);
    expect(fireAtK3(wrapped.engine, wrapped.state, 'r1').events).toEqual(fireAtK3(plain.engine, plain.state, 'r1').events);
    expect(wrapped.seen.length).toBeGreaterThan(1);
  });
});

describe('dr.original at an ordnance shot', () => {
  it('the To Hit DR and the IFT DR of the hit are made by the firer; a check it causes by the owner of the unit', () => {
    // An 88 in K5 at a British squad in the woods of O5 (SK4 3.2.4 Example #1): TH 2 1 (+2) hits, IFT 4 3.
    const terrain = { yM5: { terrain: 'grain' }, yO5: { terrain: 'woods' } };
    const pieces = (ca: number) => [
      { id: 'c1', def: 'ge.228c', side: 'ge', hex: 'yK5' },
      { id: 'g88', def: 'ge.AA88L', side: 'ge', heldBy: 'c1', tags: { ca } },
      { id: 'b1', def: 'br.457', side: 'br', hex: 'yO5' },
    ];
    const probe = makeEngine({ scenario: GE_VS_BR, extra: sk2CoreModules, terrain, pieces: pieces(0) });
    const map = statics(probe.engine.env(probe.state)).map;
    const ca = inCoveredArc(map.hex('yK5')!.cube, 0, map.hex('yO5')!.cube) ? 0 : nearestSpine(map.hex('yK5')!.cube, 0, map.hex('yO5')!.cube)!;
    const { seen, recorder } = recording();
    const { engine, state } = makeEngine({ scenario: GE_VS_BR, extra: [...sk2CoreModules, recorder], terrain, pieces: pieces(ca), dice: [2, 1, 4, 3, 3, 5, ...Array(40).fill(6)] });
    const t = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'g88', target: 'yO5', targetType: 'ITT' } });
    expect(t.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload).toMatchObject({ dr: [2, 1], outcome: 'hit' });
    expect(seen.slice(0, 2)).toEqual([
      { kind: 'TH', by: 'ge', total: 3, label: 'To Hit yO5' },
      { kind: 'IFT', by: 'ge', total: 7, label: 'Hit on yO5' },
    ]);
    const checks = t.events.filter((e) => e.type === 'sk1.check').map((e) => e.payload as { unit: string; kind: string; dr: number });
    expect(seen.slice(2)).toEqual(checks.map((c) => expect.objectContaining({ kind: c.kind === 'MC' ? 'MC' : 'TC', by: 'br', total: c.dr, unit: c.unit })));
  });
});

describe('dr.needed', () => {
  it('every DR is made unless a rule says otherwise (the Starter Kit has no Sniper, A14.1)', () => {
    const { engine, state } = game([]);
    expect(drNeeded(engine.env(state), { kind: 'IFT', by: 'ge', target: 'zK3' })).toBe(true);
    expect(drNeeded(engine.env(state), { kind: 'TH', by: 'ru' })).toBe(true);
  });
});
