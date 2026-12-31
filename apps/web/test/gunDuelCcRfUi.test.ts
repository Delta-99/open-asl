import { describe, expect, it } from 'vitest';
import { aslConcealmentModules, aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, type GunDuelQuestion } from '@asl/rules';
import { act, makeEngine } from '../../../packages/rules/test/fixtures';
import { ccRfDuelHint, ccRfDuelLabel, gunDuelDeclared } from '../src/game/gunDuelCcRfUi';

/*
 * C5.33 with D7.21: the Gun Duel panel's CC Reaction Fire buttons. A T-34 in Motion in Bypass of the uO4 woods declares its
 * MA's Bounding First Fire at the German 4-6-7 and 9-1 inside before any MP; each CC Reaction Fire option is a button that
 * declares exactly the attack the engine offered.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SCENARIO = { firstSide: 'ru', date: '10 October 1944', month: 10, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [] };

describe('C5.33, D7.21: CC Reaction Fire as the DEFENDER\'s Gun Duel attack in the panel', () => {
  it('each CC Reaction Fire option has its label and hint, and its button declares what the engine accepts', () => {
    const { engine, state } = makeEngine({
      board: 'u',
      terrain: { uO4: { terrain: 'woods' } } as never,
      scenario: SCENARIO as never,
      modules: ASL,
      startPhase: 'MPh',
      dice: Array(80).fill(6),
      pieces: [
        { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uO4', tags: { vca: 3, ca: 3, motion: true, vbm: 'uO4:0:1' } },
        { id: 'sq', def: 'ge.467', side: 'ge', hex: 'uO4' },
        { id: 'ldr', def: 'ge.L91', side: 'ge', hex: 'uO4' },
        { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uY10' },
      ],
    });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    const bff = engine.legalActions(s, 'ru').find((x) => x.type === 'vmove.bff' && (x['shot'] as { target: string; ammo?: string }).target === 'uO4' && !(x['shot'] as { ammo?: string }).ammo)!;
    s = act(engine, s, bff as never).state;
    const q = engine.currentDecision(s)!.data as unknown as GunDuelQuestion;
    const names = (ids: string[]) => ids.join(' + ');
    const cc = q.options.filter((o) => o.ccrf);
    expect(cc.map((o) => ccRfDuelLabel(o, names, '+4'))).toEqual([
      'Gun Duel, CC Reaction Fire by ldr (+4): attack first',
      'Gun Duel, CC Reaction Fire by sq (+4): attack first',
      'Gun Duel, CC Reaction Fire by sq + ldr (+4): attack first',
    ]);
    expect(ccRfDuelHint(cc[0]!)).toContain('PAATC');
    // Other options keep their own label and hint.
    const other = q.options.find((o) => !o.ccrf)!;
    expect(ccRfDuelLabel(other, names, '+4')).toBeNull();
    expect(ccRfDuelHint(other)).toBeNull();
    for (const o of q.options) {
      const a = { type: 'gunDuel.declare', ...gunDuelDeclared(o), side: 'ge', decisionId: engine.currentDecision(s)!.id };
      expect(engine.validate(s, a as never)).toBeNull();
    }
  });
});
