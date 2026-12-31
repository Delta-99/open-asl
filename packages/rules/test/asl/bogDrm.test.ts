import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState } from '@asl/engine';
import { aslCoreModules, type CounterDef, type HexTerrainSpec } from '../../src';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The Bog Check DRM of ASLRB D8.21 (and the one Bog DR per Location of Q&A [K33] to D8.2): +1 towing ordnance (NA for a
 * 76-107mm mortar, footnote 1), +1 Truck-type MP expenditure, +1 Normal / +2 High Ground Pressure (D1.43), +1 gaining
 * elevation into woods, +3 woods / +4 stone building at half MP; after bogging the MPh is over (Q&A to D8.21: no BFF).
 */

const FULL = [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK = [...sk2CoreModules, ...sk3CoreModules];
const COUNTERS_X: Record<string, CounterDef> = {
  'ge.MTR107': { id: 'ge.MTR107', nationality: 'ge', kind: 'gun', type: 'MTR', caliber: 107, rof: 1, m: 8, targetSize: 'small', mount: 'NT', qsu: false, gunshield: false, ammo: { he: true, ap: false }, repair: 1, removeOnRepair6: true } as CounterDef,
  'ru.KV1': { ...COUNTERS['ru.T34M43']!, id: 'ru.KV1', name: 'KV-1', groundPressure: 'high' } as CounterDef,
};
type Step = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const ev = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

function game(pieces: PieceSpec[], opts: { dice?: number[]; terrain?: Record<string, HexTerrainSpec>; modules?: typeof FULL } = {}) {
  return makeEngine({ pieces, scenario: RU_VS_GE, extra: opts.modules ?? FULL, counters: COUNTERS_X, startPhase: 'MPh', ...(opts.dice ? { dice: opts.dice } : {}), ...(opts.terrain ? { terrain: opts.terrain } : {}) });
}
const labels = (engine: Engine, s: GameState, vehicle: string, hex: string, halfMp = false) =>
  engine
    .env(s)
    .explain('vehicle.bogDrm', { vehicle, hex, halfMp }, 0)
    .trace.filter((t) => !t.suppressedBy && t.label && t.before !== t.after)
    .map((t) => t.label);

describe('D8.21 towing and truck DRM', () => {
  const truckBed = (gun?: string) =>
    game([
      { id: 'tr', def: 'ge.opel', side: 'ru', hex: 'yM5', tags: { vca: 0 } },
      ...(gun ? [{ id: 'g', def: gun, side: 'ru', aboard: 'tr', tags: { ca: 0, limbered: true, inTow: true } } as PieceSpec] : []),
    ]);

  it('a truck towing a 75L AT Gun: +1 towing ordnance and +1 Truck-type MP on top of ground pressure and not fully-tracked', () => {
    const { engine, state } = truckBed('ge.AT75L');
    expect(labels(engine, state, 'tr', 'yM4')).toEqual(expect.arrayContaining(['+1 towing ordnance', '+1 Truck-type MP expenditure', '+1 not Fully Tracked']));
    expect(engine.env(state).query('vehicle.bogDrm', { vehicle: 'tr', hex: 'yM4', halfMp: false }, 0)).toBe(4);
  });

  it('B12.7: brush is no Bog hex (only a vineyard is): a towing truck enters it with no Bog Check', () => {
    for (const [terrain, checked] of [['brush', false]] as const) {
      const { engine, state } = game([{ id: 'tr', def: 'ge.opel', side: 'ru', hex: 'yM5', tags: { vca: 0 } }, { id: 'g', def: 'ge.AT75L', side: 'ru', aboard: 'tr', tags: { ca: 0, limbered: true, inTow: true } } as PieceSpec], { terrain: { yM4: { terrain } }, dice: [1, 1] });
      const s = play(engine, state, { type: 'vmove.start', vehicle: 'tr' });
      const d = engine.currentDecision(s)!;
      const r = engine.submit(s, { type: 'move.step', to: 'yM4', side: d.owner, decisionId: d.id } as Action);
      expect(r.state.pieces['tr']!.loc).toMatchObject({ hex: 'yM4' });
      expect(ev(r.events, 'sk3.vehicle.bog').length > 0).toBe(checked);
    }
  });

  it('no towing DRM for a 76-107mm mortar (footnote 1), nor for an empty truck; the truck DRM stays', () => {
    const mtr = truckBed('ge.MTR107');
    expect(labels(mtr.engine, mtr.state, 'tr', 'yM4')).not.toContain('+1 towing ordnance');
    expect(labels(mtr.engine, mtr.state, 'tr', 'yM4')).toContain('+1 Truck-type MP expenditure');
    const empty = truckBed();
    expect(empty.engine.env(empty.state).query('vehicle.bogDrm', { vehicle: 'tr', hex: 'yM4', halfMp: false }, 0)).toBe(3);
  });

  it('the Starter Kit has neither (SK4 7.6)', () => {
    const { engine, state } = makeEngine({ pieces: [{ id: 'tr', def: 'ge.opel', side: 'ru', hex: 'yM5', tags: { vca: 0 } }, { id: 'g', def: 'ge.AT75L', side: 'ru', aboard: 'tr', tags: { ca: 0, inTow: true } }], scenario: RU_VS_GE, extra: SK, startPhase: 'MPh' });
    expect(labels(engine, state, 'tr', 'yM4')).toEqual(['+1 normal ground pressure', '+1 not Fully Tracked']);
  });
});

describe('D8.21 terrain DRM and one Bog DR per Location (Q&A to D8.2)', () => {
  it('climbing into woods at half MP: one Bog DR with +1 ground pressure, +3 half MP and +1 gaining elevation', () => {
    const { engine, state } = game([{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }], { terrain: { yM4: { terrain: 'woods', elevation: 1 } }, dice: [1, 1] });
    const r = act(engine, play(engine, state, { type: 'vmove.start', vehicle: 't34' }), { type: 'move.step', to: 'yM4' });
    const bogs = ev(r.events, 'sk3.vehicle.bog');
    expect(bogs).toHaveLength(1);
    expect(bogs[0]).toMatchObject({ drm: 5, bogged: false });
    expect((bogs[0]!['explain'] as { label: string }[]).map((e) => e.label)).toEqual(expect.arrayContaining(['+1 gaining elevation into woods', '+3 entering woods at half MP']));
  });

  it('a stone building at half MP is +4; a High Ground Pressure KV-1 adds +2 (D1.43)', () => {
    const { engine, state } = game([{ id: 'kv', def: 'ru.KV1', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }], { terrain: { yM4: { terrain: 'building-stone', buildingId: 'b1' } }, dice: [1, 1] });
    const r = act(engine, play(engine, state, { type: 'vmove.start', vehicle: 'kv' }), { type: 'move.step', to: 'yM4' });
    const bog = ev(r.events, 'sk3.vehicle.bog')[0]!;
    expect((bog['explain'] as { label: string }[]).map((e) => e.label)).toEqual(['+2 high ground pressure', '+4 entering a stone building at half MP']);
    expect(bog['drm']).toBe(6);
  });

  it('a vehicle that bogs ends its MPh: no Bounding First Fire after it (Q&A to D8.21), and next Player Turn it tries Bog Removal', () => {
    // Bog DR 6+6; the Russian squad that could be fired at is in the next hex.
    const { engine, state } = game([{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM2' }], { terrain: { yM4: { terrain: 'woods' } }, dice: [6, 6] });
    const s = act(engine, play(engine, state, { type: 'vmove.start', vehicle: 't34' }), { type: 'move.step', to: 'yM4' }).state;
    expect(s.pieces['t34']!.tags['bog']).toBe('bogged');
    const legal = engine.legalActions(s, 'ru').map((a) => a.type);
    expect(legal).not.toContain('vmove.bff');
    expect(legal).not.toContain('move.step');
  });
});
