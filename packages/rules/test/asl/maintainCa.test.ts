import { describe, expect, it } from 'vitest';
import type { Action, GameState, RuleModule } from '@asl/engine';
import { CA_FIXED_EXT, aslConcealmentModules, aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * ASLRB D3.51: "If, after firing, another turret-mounted weapon ... wishes to fire at another target outside the current
 * TCA, the Case A TH DRM would be applicable ... but only if the preceding shot(s) were taken at a Known enemy unit;
 * otherwise no further change in TCA is allowed during that phase." The Starter Kit has no such limit.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules, ...aslConcealmentModules];
const SCENARIO = { firstSide: 'ge', date: '10 October 1944', month: 10, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };

/** The Pz IV in N5, turret and hull facing north-east (spine 0 or as given); a concealed squad in N3 (north) and a Known squad in P5 (south-east). */
function bed(modules: RuleModule[], firstConcealed: boolean) {
  const pieces: PieceSpec[] = [
    { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uN5', tags: { vca: 3, ca: 3 } },
    { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uN2', tags: firstConcealed ? { concealed: true } : {} },
    { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uR5' },
    { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uY10' },
  ];
  return makeEngine({ board: 'u', scenario: SCENARIO as never, modules, startPhase: 'PFPh', dice: Array(80).fill(5), pieces });
}
type Fire = Action & { decl: { units: string[]; sw: string[]; target: string; tca?: number } };
const cmgAt = (engine: ReturnType<typeof bed>['engine'], s: GameState, target: string) =>
  engine.legalActions(s, 'ge').find((a): a is Fire => a.type === 'fire' && (a as Fire).decl.target === target && (a as Fire).decl.sw.length === 1 && (a as Fire).decl.sw[0] === 'pz.cmg' && (a as Fire).decl.tca !== undefined);
const illegal = (engine: ReturnType<typeof bed>['engine'], s: GameState, decl: Fire['decl']) => engine.env(s).query('fire.illegal', { decl: decl as never, mode: 'prep', side: 'ge' }, null);

describe('ASLRB D3.51: no further TCA change after a shot at no Known enemy unit', () => {
  it('after the CMG fires at a concealed squad, no turret weapon may turn its TCA again that phase; the refusal says why', () => {
    const { engine, state } = bed(ASL, true);
    const first = cmgAt(engine, state, 'uN2')!;
    expect(first).toBeDefined();
    const s1 = act(engine, state, first).state;
    expect((s1.ext[CA_FIXED_EXT] as Record<string, { turret?: true }>)['pz']?.turret).toBe(true);
    // The MA's turn to the Known squad needs a TCA change: refused, and not offered; the refusal names the rule.
    const known = bed(ASL, false);
    const shot = known.engine.legalActions(known.state, 'ge').find((a) => a.type === 'fire.ordnance' && (a as Action & { shot: { target: string; ca?: number } }).shot.target === 'uR5' && (a as Action & { shot: { ca?: number } }).shot.ca !== undefined) as Action & { shot: Record<string, unknown> };
    expect(shot).toBeDefined();
    expect(engine.env(s1).query('ordnance.illegal', { shot: shot.shot as never, mode: 'prep', side: 'ge' }, null)).toMatch(/D3\.51/);
    expect(engine.legalActions(s1, 'ge').some((a) => a.type === 'fire.ordnance' && (a as Action & { shot: { target: string } }).shot.target === 'uR5')).toBe(false);
    // A shot within the current TCA turns nothing: allowed.
    expect(engine.env(s1).query('ordnance.illegal', { shot: { ...shot.shot, target: 'uN2', ca: undefined } as never, mode: 'prep', side: 'ge' }, null) ?? '').not.toMatch(/D3\.51/);
  });

  it('after a shot at a Known squad, the turret may turn again (paying Case A for the new turn)', () => {
    const { engine, state } = bed(ASL, false);
    const s1 = act(engine, state, cmgAt(engine, state, 'uN2')!).state;
    expect(s1.ext[CA_FIXED_EXT]).toBeUndefined();
    expect(engine.legalActions(s1, 'ge').some((a) => a.type === 'fire.ordnance' && (a as Action & { shot: { target: string } }).shot.target === 'uR5')).toBe(true);
  });

  it('the Starter Kit has no such limit', () => {
    const { engine, state } = bed(SK, true);
    const first = cmgAt(engine, state, 'uN2');
    if (!first) return; // the Starter Kit's concealment differs; nothing to bar
    const s1 = act(engine, state, first).state;
    expect(s1.ext[CA_FIXED_EXT]).toBeUndefined();
  });

  it('the limit is for its phase only: the record is gone by the next Player Turn and the turret turns freely', () => {
    const { engine, state } = bed(ASL, true);
    let s = act(engine, state, cmgAt(engine, state, 'uN2')!).state;
    expect(s.ext[CA_FIXED_EXT]).toBeDefined();
    s = act(engine, s, { type: 'endPhase' } as never).state;
    expect(s.ext[CA_FIXED_EXT]).toBeUndefined();
    for (let i = 0; i < 200 && !(s.attacker === 'ge' && s.phase === 'PFPh' && s.turn > 1); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      s = act(engine, s, legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => /pass|end|decline|skip/i.test(a.type)) ?? legal[0]!).state;
    }
    expect([s.attacker, s.phase]).toEqual(['ge', 'PFPh']);
    expect(s.ext[CA_FIXED_EXT]).toBeUndefined();
    expect(cmgAt(engine, s, 'uR5')).toBeDefined();
    expect(illegal(engine, s, cmgAt(engine, s, 'uR5')!.decl)).toBeNull();
  });
});
