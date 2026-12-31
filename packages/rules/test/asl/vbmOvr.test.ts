import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, moveState, piecesModule, turnModule, vehicleOvrIllegal, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Overrun with Vehicular Bypass Movement (ASLRB D7.13, D2.33, A12.42): a German tank in uE5 facing the woods hex uE4 goes
 * along its uD4 hexside in Bypass. Units in the woods obstacle are no OVR target; a vehicle in Bypass there is; a "?" there
 * allows no OVR on the Bypass entry; no `vmove.ovr` after it.
 */

const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
MAP['uE4'] = { terrain: 'woods' };
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const GE_FIRST = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const game = (pieces: PieceSpec[]) =>
  makeEngine({
    board: 'u',
    terrain: MAP,
    scenario: GE_FIRST,
    modules: ASL,
    counters: { [CZ_DEF_ID]: CZ_DEF },
    startPhase: 'MPh',
    dice: Array(400).fill(4),
    pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ge', hex: 'uE5', tags: { vca: 5, ca: 5 } } as PieceSpec, ...pieces],
  });
const pass = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === 'ru'; i++) t = act(engine, t, { type: 'defPass' }).state;
  return t;
};
const started = (pieces: PieceSpec[]) => {
  const g = game(pieces);
  return { engine: g.engine, s: pass(g.engine, act(g.engine, g.state, { type: 'vmove.start', vehicle: 'v' }).state) };
};
const vbmOvr = (engine: Engine, s: GameState) => engine.legalActions(s, 'ge').filter((a) => a.type === 'move.step' && a['bypass'] && a['vovr']);
const truck: PieceSpec = { id: 'tr', def: 'ge.opel', side: 'ru', hex: 'uE4', tags: { vca: 0, vbm: 'uE4:3:4' } };

describe('ASLRB D7.13 VBM and OVR', () => {
  it('a squad in the woods is no target: no OVR on the Bypass entry, with the reason', () => {
    const { engine, s } = started([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uE4' }]);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step' && a['bypass'])).toBe(true);
    expect(vbmOvr(engine, s)).toEqual([]);
    expect(vehicleOvrIllegal(engine.env(s), moveState(engine.env(s))!, 'uE4', {}, ['uD4'])).toMatch(/only enemy units in Bypass/);
  });

  it('a truck in Bypass there is: the Bypass entry carries the OVR (its MP added), the squad in the woods is untouched; into the next Player Turn', () => {
    const { engine, s } = started([truck, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE4' }]);
    const offers = vbmOvr(engine, s);
    expect(offers).toHaveLength(1);
    const before = moveState(engine.env(s))!.spent['v']!;
    const r = act(engine, s, offers[0] as never);
    let t = r.state;
    const events = [...r.events];
    for (let i = 0; i < 10 && engine.currentDecision(t)?.owner === 'ru'; i++) {
      const x = act(engine, t, { type: 'defPass' });
      events.push(...x.events);
      t = x.state;
    }
    // Twice the Open Ground MP in Bypass (D2.3), plus ¼ of 16.
    expect(moveState(engine.env(t))!.spent['v']! - before).toBe(2 + 4);
    expect(events.filter((e) => e.type === 'asl.ovr.resolved')).toHaveLength(1);
    expect(events.some((e) => e.type === 'sk1.fire.result' && (e.payload as { unit: string }).unit === 'r')).toBe(false);
    expect(events.some((e) => e.type === 'asl.truck.vehicleLine' && (e.payload as { vehicle: string }).vehicle === 'tr')).toBe(true);
    expect(engine.legalActions(t, 'ge').some((a) => a.type === 'vmove.ovr')).toBe(false);
    t = playTo(engine, act(engine, pass(engine, act(engine, t, { type: 'vmove.stop' }).state), { type: 'vmove.end' }).state, 'ge', 'PFPh');
    expect(t.pieces['v']!.tags['ovrUsed']).toBeUndefined();
  });

  it('A12.42: a "?" there: no OVR on the Bypass entry', () => {
    const { engine, s } = started([truck, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE4', tags: { concealed: true } }, { id: 'q', def: CZ_DEF_ID, side: 'ru', hex: 'uE4' }]);
    expect(vbmOvr(engine, s)).toEqual([]);
    expect(vehicleOvrIllegal(engine.env(s), moveState(engine.env(s))!, 'uE4', {}, ['uD4'])).toMatch(/A12.42/);
  });
});
