import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, weaponsAboard, type CounterDef } from '../../src';
import { eliminate } from '../../src/sk1/morale';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS as BASE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * ASLRB D6.4: "A SW may not be loaded onto or remain aboard an AFV without Passenger/Rider accompaniment [EXC: any halftrack
 * or Carrier may retain any SW placed in it if those SW apply to that vehicle's Passenger PP capacity]". A SW left lying in a
 * Pz IV once no Rider remains is placed beneath it, unpossessed; a SPW 251/1 keeps its dead Passenger's LMG aboard.
 */
const killer: RuleModule = {
  id: 'test.kill',
  install(r) {
    r.action<Action & { id: string }>({ type: 'test.kill', decisionKinds: ['phase'], resolve: (ctx, a) => eliminate(ctx, a.id, 'test') });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, killer];
const COUNTERS: Record<string, CounterDef> = { 'ge.pzivf2': { ...BASE['ge.pzivf2']!, riders: 'class' } as CounterDef };
const SIDES = { date: 'June 1944', firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
function game(vehicleDef: string, as?: 'rider') {
  const pieces: PieceSpec[] = [
    { id: 'v', def: vehicleDef, side: 'ge', hex: 'uQ5', tags: { vca: 0, ca: 0 } },
    { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ5' },
    { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uQ5' },
    { id: 'g3', def: 'ge.467', side: 'ge', hex: 'uQ6' },
    { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g1' },
    { id: 'r', def: 'ru.447', side: 'ru', hex: 'uA1' },
  ];
  const { engine, state } = makeEngine({ board: 'u', scenario: SIDES as never, modules: ASL, counters: COUNTERS, startPhase: 'MPh', terrain: { uQ5: { terrain: 'open' }, uQ4: { terrain: 'open' }, uQ6: { terrain: 'open' } }, pieces });
  const loc = { kind: 'aboard' as const, by: 'v', ...(as ? { as } : {}) };
  const s: GameState = { ...state, pieces: { ...state.pieces, g1: { ...state.pieces['g1']!, loc }, g2: { ...state.pieces['g2']!, loc } } };
  return { engine, s };
}
const kill = (engine: Engine, s: GameState, id: string) => act(engine, s, { type: 'test.kill', id } as never);
const swEvents = (events: GameEvent[]) => events.filter((e) => e.type === 'asl.passengers.swBeneath').map((e) => e.payload);

describe('ASLRB D6.4: a SW with no Passenger/Rider beside it', () => {
  it('a Pz IV: the LMG of a Rider killed aboard stays while another Rider rides; with the last gone it lies beneath, unpossessed; recovered the next Player Turn', () => {
    const { engine, s: s0 } = game('ge.pzivf2', 'rider');
    let r = kill(engine, s0, 'g1');
    expect(r.state.pieces['lmg']!.loc).toEqual({ kind: 'aboard', by: 'v' });
    expect(swEvents(r.events)).toEqual([]);
    r = kill(engine, r.state, 'g2');
    expect(r.state.pieces['lmg']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ5' });
    expect(swEvents(r.events)).toEqual([{ vehicle: 'v', sw: 'lmg' }]);
    // The next German RPh a squad that came into uQ5 may Recover it.
    let s = act(engine, r.state, { type: 'move.start', units: ['g3'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ5' }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass', side: 'ru' } as never).state;
    s = playTo(engine, s, 'ge', 'RPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(s.turn).toBe(2);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'rally.recover' && a['unit'] === 'g3' && a['sw'] === 'lmg')).toBe(true);
  });

  it('a SPW 251/1 (EXC): its dead Passenger\'s LMG stays aboard with no Passenger left', () => {
    const { engine, s: s0 } = game('ge.spw2511');
    let r = kill(engine, s0, 'g1');
    r = kill(engine, r.state, 'g2');
    expect(r.state.pieces['lmg']!.loc).toEqual({ kind: 'aboard', by: 'v' });
    expect(weaponsAboard(engine.env(r.state), 'v').map((w) => w.id)).toEqual(['lmg']);
    expect(swEvents(r.events)).toEqual([]);
  });
});
