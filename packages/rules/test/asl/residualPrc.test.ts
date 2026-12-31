import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { HexTerrainSpec } from '../../src';
import { aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo } from '../fixtures';

/*
 * ASLRB A8.222: "Residual FP has no effect vs an AFV except Collaterally (D.8) vs any Vulnerable PRC." D.8B: a General
 * Collateral Attack on the Vulnerable PRC with the attack's own Final DR; D6.23: "Riders are always Vulnerable to fire";
 * "AFV Riders must Bail Out if pinned or broken".
 *
 * Board u in the open. A German attack left 4 Residual FP in uE2; the Russian T-34 drives from uE3 into it. The Residual FP DR
 * is 2+2 = 4 on the 4 FP column.
 * - CE, its crew is the Vulnerable PRC: 4 +2 CE = 6, a PTC on the crew; the AFV itself is unaffected.
 * - Buttoned Up with a 4-4-7 Rider: the AFV is unaffected, but the attack is made for the Rider, whose General Collateral
 *   Attack at DR 4 is a 1MC: broken, it Bails Out.
 * - Buttoned Up and alone, no DR is made at all.
 */
const open: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SIDES = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };

function game(opts: { ce?: boolean; rider?: boolean }) {
  const g = makeEngine({
    board: 'u',
    terrain: open,
    scenario: SIDES,
    modules: ASL,
    startPhase: 'MPh',
    seed: 'residualPrc',
    hexMarkers: { uE2: { residualFp: 4 } },
    pieces: [
      { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uE3', tags: { vca: 0, ca: 0, ...(opts.ce ? { ce: true } : {}) } },
      ...(opts.rider ? [{ id: 'rd', def: 'ru.447', side: 'ru', aboard: 't34' }] : []),
      { id: 'g9', def: 'ge.467', side: 'ge', hex: 'uA10' },
    ],
    dice: [2, 2, ...Array(400).fill(4)],
  });
  let s = g.state;
  if (opts.rider) s = { ...s, pieces: { ...s.pieces, rd: { ...s.pieces['rd']!, loc: { kind: 'aboard', by: 't34', as: 'rider' } } } };
  return { engine: g.engine, state: s };
}
const passDff = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const enter = (engine: Engine, state: GameState) => act(engine, passDff(engine, act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state), { type: 'move.step', to: 'uE2' });
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

describe('A8.222: Residual FP vs an AFV, only Collaterally vs its Vulnerable PRC', () => {
  it('a CE crew takes the Residual FP result with its CE DRM; the AFV is not harmed', () => {
    const { engine, state } = game({ ce: true });
    const r = enter(engine, state);
    expect(ev(r, 'sk1.fire.attack')[0]).toMatchObject({ fp: 4, column: 4, dr: [2, 2] });
    expect(ev(r, 'sk1.fire.result')[0]).toMatchObject({ unit: 't34', result: { kind: 'PTC' }, finalDr: 6 });
    expect(ev(r, 'sk3.vehicle.check')[0]).toMatchObject({ vehicle: 't34', kind: 'PTC', reason: 'fire on the CE crew' });
    expect(r.state.pieces['t34']!.loc).toEqual({ kind: 'hex', hex: 'uE2' });
    expect(r.state.pieces['t34']!.tags['wreck']).toBeUndefined();
  });

  it('a BU AFV\'s Rider is attacked Collaterally: the AFV unaffected, the Rider broken by the 1MC Bails Out', () => {
    const { engine, state } = game({ rider: true });
    const r = enter(engine, state);
    expect(ev(r, 'sk1.fire.attack')[0]).toMatchObject({ fp: 4, column: 4, dr: [2, 2] });
    expect(ev(r, 'sk1.fire.result').find((x) => x['unit'] === 't34')).toMatchObject({ result: { kind: 'none' } });
    expect(ev(r, 'asl.prc.collateral')[0]).toMatchObject({ vehicle: 't34', kind: 'general', column: 4, dr: 4, units: ['rd'] });
    expect(ev(r, 'sk1.fire.result').find((x) => x['unit'] === 'rd')).toMatchObject({ result: { kind: 'MC', n: 1 } });
    expect(ev(r, 'asl.riders.bailOut')[0]).toMatchObject({ vehicle: 't34', units: ['rd'] });
    expect(r.state.pieces['rd']!.loc).toEqual({ kind: 'hex', hex: 'uE2' });
  });

  it('a BU AFV with no PRC: no Residual FP DR at all', () => {
    const { engine, state } = game({});
    const r = enter(engine, state);
    expect(r.events.filter((e) => e.type === 'dice.rolled' && /Residual/.test(JSON.stringify(e.payload)))).toEqual([]);
    expect(ev(r, 'sk1.fire.attack')).toEqual([]);
  });

  it('into the next Player Turn: the Residual FP is gone, the Rider\'s Bail Out record is off, and the T-34 moves again', () => {
    const { engine, state } = game({ rider: true });
    let s = passDff(engine, enter(engine, state).state);
    s = passDff(engine, act(engine, s, { type: 'vmove.stop' }).state);
    s = act(engine, s, { type: 'vmove.end' }).state;
    s = playTo(engine, s, 'ru', 'MPh', (_st, d) => (d.kind === 'firstFire' ? { type: 'defPass' } : null));
    expect(s.turn).toBeGreaterThan(state.turn);
    expect(s.hexMarkers['uE2']?.['residualFp']).toBeUndefined();
    expect(s.pieces['rd']!.tags['riderBailOut']).toBeUndefined();
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.start' && a['vehicle'] === 't34')).toBe(true);
  });
});
