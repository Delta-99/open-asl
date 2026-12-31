import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { aslCoreModules, disconnectIllegal, hasTrailer, isWeaponDisabled, moveState, piecesModule, reverseIllegal, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Trailers (ASLRB C10.4) and the Churchill Crocodile (British Vehicle Note 38): a Crocodile (MP 7, bow FT, CMG, trailer AF 6)
 * that becomes a Churchill VII (MP 8, BMG Disabled) when it disconnects its trailer.
 */
const VII: VehicleDef = {
  id: 'br.churvii', nationality: 'br', name: 'Churchill VII', kind: 'vehicle', tracked: true, mp: 8, groundPressure: 'normal',
  af: { hull: { front: 14, side: 11, rear: 11 }, turret: { front: 14, side: 11, rear: 11 } }, turret: 'T', targetSize: 'large',
  ma: { type: 'AT', caliber: 75, rof: 1, ammo: { he: true, ap: true } }, mg: { bmg: 2, cmg: 4 }, cs: 7, ceDrm: 2, crewMorale: 8, cvp: 0,
} as VehicleDef;
const CROC: VehicleDef = { ...VII, id: 'br.churcroc', name: 'Churchill Crocodile', mp: 7, mg: { cmg: 4 }, ft: { mount: 'B', fp: 36, range: 2, x: 12 }, trailerAf: 6, trailerOff: { defId: 'br.churvii', disabled: ['BMG'] } };
const counters: Record<string, CounterDef> = Object.fromEntries([VII, CROC, ...vehicleMgDefs(VII), ...vehicleMgDefs(CROC)].map((d) => [d.id, d]));
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SIDES = { firstSide: 'br', sides: [{ side: 'br', name: 'British', nationality: 'br', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const croc = (tags: Record<string, unknown> = {}): PieceSpec => ({ id: 'c', def: 'br.churcroc', side: 'br', hex: 'yM5', tags: { vca: 0, ca: 0, tca: 0, ...tags } });
const game = (pieces: PieceSpec[] = [croc(), { id: 'x', def: 'ge.467', side: 'ge', hex: 'yA1' }]) => makeEngine({ pieces, scenario: SIDES as never, modules: ASL, counters, startPhase: 'MPh', dice: Array(400).fill(3) });
const play = (engine: Engine, s: GameState, ...as: Record<string, unknown>[]) => as.reduce((t, a) => act(engine, t, a as never).state, s);
const legal = (engine: Engine, s: GameState, type: string) => engine.legalActions(s, engine.currentDecision(s)!.owner).filter((a) => a.type === type) as unknown as Record<string, unknown>[];
const held = (s: GameState, id: string) => Object.values(s.pieces).filter((p) => p.loc.kind === 'held' && p.loc.by === id).map((p) => p.defId).sort();
const endMove = (engine: Engine, s0: GameState) => {
  let s = s0;
  for (let i = 0; i < 12; i++) {
    const d = engine.currentDecision(s)!;
    if (d.owner !== s.attacker) s = play(engine, s, { type: 'defPass' });
    else if (moveState(engine.env(s))) s = play(engine, s, { type: legal(engine, s, 'vmove.end').length ? 'vmove.end' : 'move.end' });
    else break;
  }
  return s;
};

describe('C10.4: a vehicle towing a trailer', () => {
  it('may not use Reverse Movement and adds +1 to its Bog DR', () => {
    const { engine, state } = game();
    expect(hasTrailer(engine.env(state), state.pieces['c'])).toBe(true);
    expect(reverseIllegal(engine.env(state), 'c')).toMatch(/towing a trailer/);
    expect(engine.env(state).query('vehicle.bogDrm', { vehicle: 'c', hex: 'yM5', halfMp: false }, 0)).toBeGreaterThanOrEqual(1);
  });
});

describe('British Vehicle Note 38: the Crocodile disconnects its trailer', () => {
  it('before moving: becomes a Churchill VII, the FT gone, the CMG kept, the BMG Disabled; offered on the wheel list', () => {
    const { engine, state } = game();
    expect(held(state, 'c')).toContain('br.churcroc.cmg');
    expect(legal(engine, state, 'trailer.disconnect').map((a) => a['vehicle'])).toEqual(['c']);
    const s = play(engine, state, { type: 'trailer.disconnect', vehicle: 'c' });
    expect(s.pieces['c']!.defId).toBe('br.churvii');
    expect(held(s, 'c')).toEqual(['br.churvii.bmg', 'br.churvii.cmg']);
    expect(isWeaponDisabled(s.pieces['c']!, 'BMG')).toBe(true);
    expect(hasTrailer(engine.env(s), s.pieces['c'])).toBe(false);
    expect(legal(engine, s, 'trailer.disconnect')).toEqual([]);
  });

  it('during its move, at no MP and still moving: the allowance rises from 7 to 8 MP', () => {
    const { engine, state } = game();
    let s = play(engine, state, { type: 'vmove.begin', vehicle: 'c' });
    const spent = moveState(engine.env(s))!.spent['c'];
    expect(moveState(engine.env(s))!.allowance['c']).toBe(7);
    expect(legal(engine, s, 'trailer.disconnect').map((a) => a['vehicle'])).toEqual(['c']);
    s = play(engine, s, { type: 'trailer.disconnect', vehicle: 'c' });
    const ms = moveState(engine.env(s))!;
    expect(ms.units).toEqual(['c']);
    expect(ms.allowance['c']).toBe(8);
    expect(ms.spent['c']).toBe(spent);
  });

  it('a Stunned crew may not disconnect it; next Player Turn the Churchill VII moves and its BMG stays Disabled', () => {
    const stunned = game([croc({ stun: 'fresh' }), { id: 'x', def: 'ge.467', side: 'ge', hex: 'yA1' }]);
    expect(disconnectIllegal(stunned.engine.env(stunned.state), 'c')).toMatch(/non-shocked, non-stunned/);
    const { engine, state } = game();
    let s = endMove(engine, play(engine, state, { type: 'trailer.disconnect', vehicle: 'c' }));
    s = playTo(engine, playTo(engine, s, 'ge', 'RPh'), 'br', 'MPh');
    expect(legal(engine, s, 'vmove.begin').map((a) => a['vehicle'])).toContain('c');
    expect(reverseIllegal(engine.env(s), 'c') ?? '').not.toMatch(/trailer/);
    expect(isWeaponDisabled(s.pieces['c']!, 'BMG')).toBe(true);
  });
});
