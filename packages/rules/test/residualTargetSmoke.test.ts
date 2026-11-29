import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameState, RuleModule } from '@asl/engine';
import { FP, sk2CoreModules, statics, inCoveredArc, nearestSpine, type FireDeclaration, type FireMode, type ResolveFireFn } from '../src';
import { GE_VS_BR, RU_VS_GE, act, makeEngine } from './fixtures';

/*
 * Residual FP is half the IFT FP column used, "reduced by one IFT column for each positive IFT DRM caused solely by
 * conditions outside the target hex" (SK1 3.3.1; ASLRB A8.26). The Smoke in the target hex is a condition of the target
 * hex: it modifies the attack, and later "The TEM/Smoke of the target location ... apply as a DRM" to the Residual FP
 * attack itself, but it never lowers the amount left. Smoke in an intervening hex, or in the firer's own hex ("firing out
 * of Smoke"), is outside the target hex and does. The SK1 3.3.1 example settles the column: a shot that cowers leaves half
 * of the column it cowered to.
 *
 * Board z: the Germans in the stone building K5 fire two hexes north at Russians stepping from the stone building J3 into
 * K3 (Open Ground); K4 lies between.
 */

const terrain = { zJ3: { terrain: 'building-stone' }, zK5: { terrain: 'building-stone' } };
type Attack = { fp: number; column: number; drm: number; cowered: boolean; explain: { id?: string; label?: string }[] };

function game(opts: { germans: string[]; lmg?: boolean; smoke: string[]; dice: number[] }) {
  const pieces: { id: string; def: string; side: string; hex?: string; heldBy?: string }[] = [
    { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zJ3' },
    { id: 'r2', def: 'ru.447', side: 'ru', hex: 'zJ3' },
    ...opts.germans.map((id) => ({ id, def: 'ge.467', side: 'ge', hex: 'zK5' })),
    ...(opts.lmg ? [{ id: 'gLMG', def: 'ge.LMG', side: 'ge', heldBy: opts.germans[0]! }] : []),
  ];
  return makeEngine({
    board: 'z',
    terrain,
    scenario: RU_VS_GE,
    startPhase: 'MPh',
    dice: [...opts.dice, ...Array(80).fill(6)],
    pieces,
    hexMarkers: Object.fromEntries(opts.smoke.map((h) => [h, { smoke: true }])),
  }) as { engine: Engine; state: GameState };
}

/** r1 steps J3 → K3 and the Germans Defensive First Fire at it there. */
function fireAtK3(engine: Engine, state: GameState, decl: Omit<FireDeclaration, 'target'>) {
  let s = act(engine, state, { type: 'move.start', units: ['r1'] }).state;
  s = act(engine, s, { type: 'move.step', to: 'zK3' }).state;
  expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
  const t = act(engine, s, { type: 'defFire', decl: { ...decl, target: 'zK3' } });
  const attack = t.events.find((e) => e.type === 'sk1.fire.attack')!.payload as Attack;
  return { attack, state: t.state };
}
const labels = (a: Attack) => a.explain.map((n) => n.label);

describe('Smoke in the target hex does not lower Residual FP (SK1 3.3.1, ASLRB A8.26)', () => {
  it('a 4 FP shot into a Smoke hex that cowers to the 2 column leaves 1 Residual FP (half of 2)', () => {
    // Doubles: the undirected shot cowers one column, 4 → 2 (SK1 3.2). DRM +2 Smoke -1 FFNAM; no FFMO for a target
    // shrouded by Smoke (ASLRB A24.2).
    const { engine, state } = game({ germans: ['g1'], smoke: ['zK3'], dice: [6, 6] });
    const { attack, state: s } = fireAtK3(engine, state, { units: ['g1'], sw: [] });
    expect(attack).toMatchObject({ fp: 4, cowered: true, drm: 1 });
    expect(labels(attack)).toEqual(['+2 Smoke (target hex)', '-1 FFNAM']);
    expect(s.hexMarkers['zK3']).toMatchObject({ residualFp: 1 });
  });

  it('7 FP (the 6 column) into a Smoke hex leaves half of the 6 column: 3, kept as the 2 column it fires on', () => {
    const { engine, state } = game({ germans: ['g1'], lmg: true, smoke: ['zK3'], dice: [4, 5] });
    const { attack, state: s } = fireAtK3(engine, state, { units: ['g1'], sw: ['gLMG'] });
    expect(attack).toMatchObject({ fp: 7, column: 6, cowered: false, drm: 1 });
    expect(attack.explain.map((n) => n.id)).not.toContain('sk1.drm.hindrance');
    expect(s.hexMarkers['zK3']).toMatchObject({ residualFp: 2 });
  });

  it('Smoke in an intervening hex is outside the target hex: +2 costs two columns (8 FP leaves 1, not 4)', () => {
    const { engine, state } = game({ germans: ['g1', 'g2'], smoke: ['zK4'], dice: [4, 5] });
    const { attack, state: s } = fireAtK3(engine, state, { units: ['g1', 'g2'], sw: [] });
    expect(attack).toMatchObject({ fp: 8, column: 8, drm: 1 });
    expect(labels(attack)).toEqual(['+2 LOS Hindrance', '-1 FFNAM']);
    expect(s.hexMarkers['zK3']).toMatchObject({ residualFp: 1 });
  });

  it('firing out of Smoke is outside the target hex: +3 costs three columns (12 FP leaves 1, not 6)', () => {
    const { engine, state } = game({ germans: ['g1', 'g2', 'g3'], smoke: ['zK5'], dice: [4, 5] });
    const { attack, state: s } = fireAtK3(engine, state, { units: ['g1', 'g2', 'g3'], sw: [] });
    expect(attack).toMatchObject({ fp: 12, column: 12, drm: 2 });
    expect(labels(attack)).toEqual(['+3 LOS Hindrance', '-1 FFNAM']);
    expect(s.hexMarkers['zK3']).toMatchObject({ residualFp: 1 });
  });

  it('Smoke both between and in the target hex: only the intervening +2 costs columns (8 FP leaves 1 with +4 in all)', () => {
    const { engine, state } = game({ germans: ['g1', 'g2'], smoke: ['zK4', 'zK3'], dice: [1, 2] });
    const { attack, state: s } = fireAtK3(engine, state, { units: ['g1', 'g2'], sw: [] });
    expect(attack).toMatchObject({ fp: 8, column: 8, drm: 3 });
    expect(labels(attack)).toEqual(['+2 LOS Hindrance', '+2 Smoke (target hex)', '-1 FFNAM']);
    expect(s.hexMarkers['zK3']).toMatchObject({ residualFp: 1 });
  });

  it('through the MPh: the next unit into the hex takes the Residual FP with the Smoke DRM, and the next Player Turn starts clean', () => {
    // 7 FP leaves 2 in K3 (DR 9, no effect); r2 follows and is attacked by them (DR 11, no effect).
    const { engine, state } = game({ germans: ['g1'], lmg: true, smoke: ['zK3'], dice: [4, 5, 6, 5] });
    let { state: s } = fireAtK3(engine, state, { units: ['g1'], sw: ['gLMG'] });
    expect(s.hexMarkers['zK3']).toMatchObject({ residualFp: 2 });
    if (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.end' }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.start', units: ['r2'] }).state;
    const r = act(engine, s, { type: 'move.step', to: 'zK3' });
    const residual = r.events.find((e) => e.type === 'sk1.fire.attack')!.payload as Attack;
    expect(residual).toMatchObject({ fp: 2, drm: 1 });
    expect(labels(residual)).toEqual(['Residual FP 2 (Open Ground)', '+2 Smoke (target hex)', '-1 FFNAM']);
    s = r.state;
    for (let i = 0; i < 120 && !(s.attacker === 'ge' && s.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(s)!;
      const l = engine.legalActions(s, d.owner);
      s = engine.submit(s, l.find((a) => a.type === 'move.end') ?? l.find((a) => a.type === 'endPhase') ?? l.find((a) => a.type === 'defPass') ?? l[0]!).state;
    }
    expect(s).toMatchObject({ attacker: 'ge', phase: 'PFPh' });
    expect(s.hexMarkers['zK3']?.['residualFp']).toBeUndefined();
    for (const id of ['g1', 'gLMG']) expect(s.pieces[id]!.tags['fire']).toBeUndefined();
    // The Germans Prep Fire normally at the Russians still in K3.
    expect(['r1', 'r2'].map((id) => s.pieces[id]!.loc)).toEqual([{ kind: 'hex', hex: 'zK3' }, { kind: 'hex', hex: 'zK3' }]);
    const prep = act(engine, s, { type: 'fire', decl: { units: ['g1'], sw: ['gLMG'], target: 'zK3' } });
    expect(prep.events.find((e) => e.type === 'sk1.fire.attack')!.payload).toMatchObject({ fp: 7 });
    expect(prep.state.pieces['g1']!.tags['fire']).toBe('prep');
  });
});

// ---------------------------------------------------------------- ordnance (SK4 3.3.5)
const testFire: RuleModule = {
  id: 'test.fire',
  install(r) {
    r.action<Action & { decl: FireDeclaration; mode: FireMode }>({
      type: 'test.fire',
      decisionKinds: ['phase'],
      validate: (env, a) => env.query('fire.illegal', { decl: a.decl, mode: a.mode, side: a.side }, null),
      resolve(ctx: Ctx, a) {
        ctx.proc<ResolveFireFn>(FP.resolve)(ctx, a.decl, a.mode);
      },
    });
  },
};

describe('ordnance Residual FP: the target hex’s Smoke on the To Hit DR is no condition outside it (SK4 3.3.5, ASLRB A8.26)', () => {
  const BR_FIRST = { ...GE_VS_BR, firstSide: 'br' };
  const extra = [...sk2CoreModules, testFire];
  const run = (smoke: string[]) => {
    const pieces = (ca: number) => [
      { id: 'c1', def: 'ge.228c', side: 'ge', hex: 'yR5' },
      { id: 'g75', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca } },
      { id: 'b1', def: 'br.457', side: 'br', hex: 'yN5' },
    ];
    const probe = makeEngine({ scenario: BR_FIRST, extra, startPhase: 'MPh', pieces: pieces(0) });
    const map = statics(probe.engine.env(probe.state)).map;
    const [gun, to] = [map.hex('yR5')!.cube, map.hex('yO5')!.cube];
    const ca = inCoveredArc(gun, 0, to) ? 0 : nearestSpine(gun, 0, to)!;
    // To Hit 2+3 = 5 (+1 DRM) → 6 < 8 hits, no CH; colored 3 > ROF 2. IFT DR 5+6, no effect.
    const { engine, state } = makeEngine({ scenario: BR_FIRST, extra, startPhase: 'MPh', dice: [2, 3, 5, 6, ...Array(40).fill(6)], pieces: pieces(ca), hexMarkers: Object.fromEntries(smoke.map((h) => [h, { smoke: true }])) });
    let s = act(engine, state, { type: 'move.start', units: ['b1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'yO5' }).state;
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    const t = act(engine, s, { type: 'defFire.ordnance', shot: { weapon: 'g75', target: 'yO5', targetType: 'ITT', ammo: 'HE' } });
    const shot = t.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { outcome: string; explain: { label: string }[] };
    return { shot, state: t.state };
  };

  it('a 75mm HE hit (the 12 column) on a target in Smoke leaves 6 Residual FP', () => {
    const { shot, state } = run(['yO5']);
    expect(shot.outcome).toBe('hit');
    expect(shot.explain.map((n) => n.label)).toEqual(['+2 Smoke (target hex)', '-1 FFNAM']);
    expect(state.hexMarkers['yO5']).toMatchObject({ residualFp: 6 });
  });

  it('Smoke between the Gun and the target still costs two columns: 2 Residual FP', () => {
    const { shot, state } = run(['yP5']);
    expect(shot.outcome).toBe('hit');
    expect(shot.explain.map((n) => n.label)).toEqual(['+2 LOS Hindrance', '-1 FFNAM']);
    expect(state.hexMarkers['yO5']).toMatchObject({ residualFp: 2 });
  });
});
