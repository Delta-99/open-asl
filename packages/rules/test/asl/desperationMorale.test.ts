import { describe, expect, it } from 'vitest';
import type { Action, Ctx, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { revealUnit } from '../../src/sk2/hip';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/* Desperation Morale (ASLRB A10.62): the CC clause and a hidden unit revealed ADJACENT. */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const AM_GE: Partial<ScenarioDef> = { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };

/** Test-only: reveal a hidden unit (as a fire from it would, A12.3); and stand in for a CC attack's event. */
const testReveal: RuleModule = {
  id: 'test.reveal',
  install(r) {
    r.action<Action & { unit: string }>({ type: 'test.reveal', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => revealUnit(ctx, a.unit, 'test') });
    r.action<Action & { targets: string[] }>({ type: 'test.ccAttack', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => ctx.emit('sk1.cc.attack', { hex: 'uJ3', side: 'am', attack: { attackers: [], targets: a.targets }, odds: '1:1', drm: 0, dr: 12, kill: 0, result: [] }) });
  },
};
const game = (pieces: PieceSpec[], asl = true) => makeEngine({ board: 'u', scenario: AM_GE, modules: asl ? ASL : SK, extra: [testReveal], startPhase: 'PFPh', pieces });

describe('A10.62: DM', () => {
  const pieces: PieceSpec[] = [
    { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ3', tags: { broken: true } },
    { id: 'a', def: 'am.666', side: 'am', hex: 'uJ4', tags: { hip: true } },
  ];

  it('a hidden enemy revealed ADJACENT puts a broken unit under DM ("whenever a Known armed enemy unit is ADJACENT")', () => {
    const { engine, state } = game(pieces);
    expect(state.pieces['g']!.tags['dm']).toBeUndefined();
    expect(act(engine, state, { type: 'test.reveal', unit: 'a' }).state.pieces['g']!.tags['dm']).toBe(true);
  });

  it('a broken unit attacked in CC is DM', () => {
    const { engine, state } = game(pieces);
    expect(act(engine, state, { type: 'test.ccAttack', targets: ['g'] }).state.pieces['g']!.tags['dm']).toBe(true);
  });
});
