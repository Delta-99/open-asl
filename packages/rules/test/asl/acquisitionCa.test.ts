import { describe, expect, it } from 'vitest';
import type { GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, playerTurnLeftovers, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * ASLRB C6.5: Acquisition is lost when "the Gun changes its CA". A turreted MA's CA is its TCA (D3.12), so a hull turn
 * that keeps the turret pointed where it was is no change of the MA's CA and keeps the Acquisition; a NT MA's CA is the
 * VCA (D3.12 "the VCA ... of a NT vehicle"), and any hull turn loses it.
 */
const MODULES: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const ACQ = { acq: 'ITT', acqHex: 'yM6', acqUnits: 'r', acqLevel: 1 };
const game = (tank: PieceSpec) =>
  makeEngine({ scenario: { ...RU_VS_GE, firstSide: 'ge' }, modules: MODULES, startPhase: 'PFPh', dice: Array(200).fill(4), pieces: [tank, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM6' }] });
const acqOf = (s: GameState, id: string) => s.pieces[id]!.tags['acqHex'] ?? null;

describe('ASLRB C6.5, D3.12: a hull turn and the MA\'s Acquisition', () => {
  it('turreted: the hull turns and the turret is held on the target: the Acquisition is kept', () => {
    const { engine, state } = game({ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yM8', tags: { vca: 0, ca: 0, ...ACQ } });
    const s = act(engine, state, { type: 'vehicle.face', vehicle: 'pz', vca: 1, tca: 0 }).state;
    expect(s.pieces['pz']!.tags['vca']).toBe(1);
    expect(acqOf(s, 'pz')).toBe('yM6');
  });

  it('turreted: the turret rides round with the hull: the Acquisition is lost', () => {
    const { engine, state } = game({ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yM8', tags: { vca: 0, ca: 0, ...ACQ } });
    const s = act(engine, state, { type: 'vehicle.face', vehicle: 'pz', vca: 1 }).state;
    expect(acqOf(s, 'pz')).toBeNull();
  });

  it('NT: any hull turn loses it; the next Player Turn the StuG moves normally and nothing is left over', () => {
    const { engine, state } = game({ id: 'st', def: 'ge.stug3g', side: 'ge', hex: 'yM8', tags: { vca: 0, ca: 0, ...ACQ } });
    let s = act(engine, state, { type: 'vehicle.face', vehicle: 'st', vca: 1 }).state;
    expect(acqOf(s, 'st')).toBeNull();
    s = playTo(engine, s, 'ru', 'RPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ge', 'MPh');
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start')).toBe(true);
  });
});
