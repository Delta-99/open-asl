import { describe, expect, it } from 'vitest';
import type { Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, MISTAKEN_FIRE_EVENT, SNIPER_PLACED_EVENT, aslConcealmentModules, aslCoreModules, aslNightModule, pendingSnipers, piecesModule, sniperHex, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { declineSniperChecks, testFire } from './helpers';

/*
 * ASLRB E1.76 Mistaken Fire: "anytime a captured MG is fired at night, its Location is subjected to an automatic sniper
 * attack dr" (by the enemy's Sniper: A14.22 makes every Sniper target an enemy unit). Board y, open ground; the Russians
 * move first (they fire in their PFPh), one holding a captured German LMG; the German Sniper is in yP9.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const snipers: RuleModule = {
  id: 'test.snipers',
  install(r) {
    r.setup({
      id: 'test.snipers.place',
      run(ctx) {
        ctx.emit(SNIPER_PLACED_EVENT, { side: 'ge', hex: 'yP9', san: 5 });
        ctx.emit(SNIPER_PLACED_EVENT, { side: 'ru', hex: 'yA1', san: 6 });
      },
    });
  },
};
const PIECES = (mg = 'ge.LMG'): PieceSpec[] => [
  { id: 'r1', def: 'ru.447', side: 'ru', hex: 'yD5' },
  { id: 'mg', def: mg, side: 'ru', heldBy: 'r1' },
  { id: 'r2', def: 'ru.447', side: 'ru', hex: 'yE5' },
  { id: 'g1', def: 'ge.467', side: 'ge', hex: 'yF5' },
];
function bed(dice: number[], opts: { night?: boolean; mg?: string } = {}) {
  const scenario: Partial<ScenarioDef> = {
    date: '12 January 1943',
    month: 1,
    firstSide: 'ru',
    sides: [
      { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3, san: 4 },
      { side: 'ge', name: 'German', nationality: 'ge', elr: 4, san: 3 },
    ] as never,
    ssr: opts.night === false ? [] : [{ module: 'night', params: { baseNvr: 6, attacker: 'ge' }, text: '' }],
  };
  return makeEngine({ pieces: PIECES(opts.mg), scenario, modules: ASL, extra: [aslNightModule, testFire, snipers], startPhase: 'PFPh', counters: { [CZ_DEF_ID]: CZ_DEF }, terrain: {}, seed: 'mistakenFire', dice: [...dice, ...Array(60).fill(6)] }) as { engine: Engine; state: GameState };
}
const fire = (engine: Engine, s: GameState) => declineSniperChecks(engine, act(engine, s, { type: 'test.fire', decl: { units: ['r1'], sw: ['mg'], target: 'yF5' }, mode: 'prep' } as never));
const of = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

describe('ASLRB E1.76 a captured MG fired at night', () => {
  it('draws an automatic Sniper attack dr on its own Location: the counter stays, no Random Location DR', () => {
    // IFT DR 5+6 (no effect; not the German SAN 5), then the Sniper dr 1, then the Random Selection among r1 alone (none needed).
    const { engine, state } = bed([5, 6, 1]);
    const r = fire(engine, state);
    expect(of(r.events, MISTAKEN_FIRE_EVENT)).toEqual([{ side: 'ge', by: 'ru', loc: 'yD5' }]);
    expect(of(r.events, 'asl.sniper.dr')).toEqual([{ side: 'ge', dr: 1, effective: true }]);
    expect(of(r.events, 'asl.sniper.located')).toEqual([]);
    expect(of(r.events, 'asl.sniper.result')[0]).toMatchObject({ side: 'ge', loc: 'yD5', unit: 'r1', effect: 'broken' });
    expect(sniperHex(engine.env(r.state), 'ge')).toBe('yP9');
    expect(r.state.pieces['r2']!.tags['broken']).toBeUndefined();
    expect(pendingSnipers(engine.env(r.state))).toEqual([]);
  });
  it('a dr of 3-6 does nothing', () => {
    const { engine, state } = bed([5, 6, 4]);
    const r = fire(engine, state);
    expect(of(r.events, 'asl.sniper.dr')).toEqual([{ side: 'ge', dr: 4, effective: false }]);
    expect(of(r.events, 'asl.sniper.result')).toEqual([]);
  });
  it('none by day, and none for the side\'s own MG at night', () => {
    const day = bed([5, 6, 1], { night: false });
    expect(of(fire(day.engine, day.state).events, MISTAKEN_FIRE_EVENT)).toEqual([]);
    const own = bed([5, 6, 1], { mg: 'ru.LMG' });
    expect(of(fire(own.engine, own.state).events, MISTAKEN_FIRE_EVENT)).toEqual([]);
  });
  it('a dr 2 pins the firer; as the next Player Turn begins the pin is gone and it may fire again', () => {
    const { engine, state } = bed([5, 6, 2]);
    const r = fire(engine, state);
    expect(of(r.events, 'asl.sniper.result')[0]).toMatchObject({ unit: 'r1', effect: 'pinned' });
    expect(r.state.pieces['r1']!.tags['pinned']).toBe(true);
    let s = r.state;
    for (let guard = 0; guard < 300 && !(s.phase === 'PFPh' && s.attacker === 'ge'); guard++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const pick = ['rout.volBreakDone', 'defPass', 'move.end', 'endPhase'].map((t) => legal.find((a) => a.type === t)).find(Boolean) ?? legal.find((a) => !a.type.startsWith('asl.') && a.type !== 'fire' && a.type !== 'test.fire')!;
      s = engine.submit(s, pick).state;
    }
    expect(s.attacker).toBe('ge');
    expect(s.pieces['r1']!.tags['pinned']).toBeUndefined();
    expect(pendingSnipers(engine.env(s))).toEqual([]);
  });
});
