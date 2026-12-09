import { describe, expect, it } from 'vitest';
import type { Action, Ctx, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { CZ_CASE_G, type CaseGFn } from '../../src/sk4';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { testFire } from './helpers';

/*
 * A12.121 Case G, an Emplaced Gun beneath a "?": "If it: uses IFE; or fires its Gun at a range of zero, or at a range of
 * 1-16 hexes with a colored dr >= 5 in its Original TH DR, or at >= 17 hexes with such a colored dr of 6". The Table puts G
 * in the >= 17 columns too, so IFE and a shot at range zero cost the "?" at any range in a Good Order enemy's LOS. Board z,
 * open ground: zA5 to zS5 is 18 hexes.
 */
const caseG: RuleModule = {
  id: 'test.caseG',
  install(r) {
    r.action<Action & { range: number; dr: [number, number] }>({ type: 'test.caseG', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => ctx.proc<CaseGFn>(CZ_CASE_G)(ctx, ['c1'], a.dr, a.range) });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testFire, caseG];
const scenario = {
  firstSide: 'br',
  sides: [
    { side: 'br', name: 'British', nationality: 'br', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
};
const gun = (hex: string, ca = 1): PieceSpec[] => [
  { id: 'c1', def: 'br.228c', side: 'br', hex, tags: { concealed: true } },
  { id: 'g40', def: 'br.AA40L', side: 'br', heldBy: 'c1', tags: { ca, concealed: true, emplaced: true } },
  { id: 'q1', def: CZ_DEF_ID, side: 'br', hex },
];
const bed = (pieces: PieceSpec[], dice: number[]) =>
  makeEngine({ board: 'z', scenario: scenario as never, modules: ASL, startPhase: 'PFPh', pieces, counters: { [CZ_DEF_ID]: CZ_DEF }, dice });
const lost = (t: { events: unknown[] }) => (t.events as LoggedEvent[]).filter((e) => e.type === 'sk4.concealment.lost').map((e) => (e.payload as { reason: string }).reason);
const shotAt = (engine: Engine, s: GameState, target: string, targetType: string) => {
  const a = engine.legalActions(s, 'br').find((x) => x.type === 'fire.ordnance' && (x['shot'] as { target: string; targetType: string }).target === target && (x['shot'] as { targetType: string }).targetType === targetType);
  if (!a) throw new Error(`no ${targetType} shot at ${target}`);
  return a as Action;
};

describe('A12.121 Case G: an Emplaced Gun that uses IFE', () => {
  // The Gun in zA5 fires its IFE at a broken German squad in zC5; the only Good Order German is 18 hexes off in zS5.
  const pieces = [...gun('zA5'), { id: 'b1', def: 'ge.467', side: 'ge', hex: 'zC5', tags: { broken: true } }, { id: 'w1', def: 'ge.467', side: 'ge', hex: 'zS5' }];
  it('loses its "?" in a Good Order enemy\'s LOS at 17 or more hexes', () => {
    const { engine, state } = bed(pieces, Array(20).fill(6));
    const t = act(engine, state, shotAt(engine, state, 'zC5', 'IFE') as never);
    expect(t.state.pieces['c1']!.tags['concealed']).toBeUndefined();
    expect(lost(t)).toEqual(['ife']);
  });
  it('its crew firing its own FP there instead is Case D, which the >= 17 columns do not list: the "?" is kept', () => {
    const { engine, state } = bed(pieces, Array(20).fill(6));
    const t = act(engine, state, { type: 'test.fire', decl: { units: ['c1'], sw: [], target: 'zC5' }, mode: 'prep' } as never);
    expect(t.state.pieces['c1']!.tags['concealed']).toBe(true);
    expect(lost(t)).toEqual([]);
  });
  it('out of every Good Order enemy LOS it keeps it (Case F)', () => {
    const { engine, state } = bed([...gun('zA5'), { id: 'b1', def: 'ge.467', side: 'ge', hex: 'zC5', tags: { broken: true } }], Array(20).fill(6));
    const t = act(engine, state, shotAt(engine, state, 'zC5', 'IFE') as never);
    expect(t.state.pieces['c1']!.tags['concealed']).toBe(true);
  });
});

describe('A12.121 Case G: an Emplaced Gun firing at a range of zero', () => {
  // The To Hit numbers in play start at range 1, so no Gun shot reaches range zero yet: the Case G judgement is called as
  // the ordnance module calls it, with the shot's range. A PzKpfw IVF2 in the Gun's own hex; colored dr 1.
  const pieces = [...gun('zK5'), { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'zK5', tags: { vca: 0, ca: 0 } }];
  it('loses its "?" whatever its colored dr, the AFV in its Location being a Good Order enemy ground unit (A12.1)', () => {
    const { engine, state } = bed(pieces, []);
    const t = act(engine, state, { type: 'test.caseG', range: 0, dr: [6, 1] } as never);
    expect(t.state.pieces['c1']!.tags['concealed']).toBeUndefined();
    expect(lost(t)).toEqual(['range0']);
  });
  it('at range 1 the colored dr 1 keeps it (the 1-16 rule)', () => {
    const { engine, state } = bed(pieces, []);
    const t = act(engine, state, { type: 'test.caseG', range: 1, dr: [6, 1] } as never);
    expect(t.state.pieces['c1']!.tags['concealed']).toBe(true);
  });
});
