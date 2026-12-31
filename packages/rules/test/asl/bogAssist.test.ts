import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState } from '@asl/engine';
import { AL_EXT, AL_REVEALED_EVENT, aslCoreModules, redactState, type CounterDef } from '../../src';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { moveState } from '../../src/sk1/movement';
import { vehicleMgs } from '../../src/sk3/status';
import { COUNTERS, RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Assisting a Bog Removal (ASLRB D8.3): a Mobile, CE, Stopped AFV of at least 90% the bogged vehicle's weight in its
 * Location, that has not Prep Fired, spends all its MP in Delay: -1 to the colored dr. Both are then TI for the rest of the
 * Player Turn, remain Stopped and may not change CA in their MPh; neither rolls Mechanical Reliability (Q&A [K33] to D8.3).
 */

const FULL = [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK = [...sk2CoreModules, ...sk3CoreModules];
const COUNTERS_X: Record<string, CounterDef> = {
  'ru.T34M43': { ...COUNTERS['ru.T34M43']!, weight: 30.5 } as CounterDef,
  'ru.KV1': { ...COUNTERS['ru.T34M43']!, id: 'ru.KV1', name: 'KV-1', weight: 47.5, redMp: true, turret: 'T' } as CounterDef,
  'ru.T60': { ...COUNTERS['ru.T34M43']!, id: 'ru.T60', name: 'T-60', weight: 6 } as CounterDef,
  'ru.al91': { id: 'ru.al91', nationality: 'ru', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -1, selfRally: true, noBrokenSide: true, armorLeader: true } as unknown as CounterDef,
};
type Step = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const ev = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const BOGGED: PieceSpec = { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM4', tags: { vca: 0, ca: 0, bog: 'bogged' } };
const KV = (tags: PieceSpec['tags'] = {}): PieceSpec => ({ id: 'kv', def: 'ru.KV1', side: 'ru', hex: 'yM4', tags: { vca: 0, ca: 0, ce: true, ...tags } });

function game(pieces: PieceSpec[], dice: number[] = [], modules = FULL) {
  return makeEngine({ pieces, scenario: RU_VS_GE, extra: modules, counters: COUNTERS_X, startPhase: 'MPh', terrain: { yM4: { terrain: 'woods' } }, dice });
}
const reason = (engine: Engine, s: GameState, target = 't34') => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { type: 'vmove.assistUnbog', target, side: d.owner, decisionId: d.id } as never);
};
function toNextRussianMph(engine: Engine, s0: GameState): GameState {
  let s = s0;
  const turn = s.turn;
  for (let i = 0; i < 600 && !(s.turn > turn && s.attacker === 'ru' && s.phase === 'MPh'); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'cc.declare' && (x['attacks'] as unknown[]).length === 0) ?? legal[0]!;
    s = act(engine, s, a).state;
  }
  return s;
}

describe('D8.3 an AFV assists a Bog Removal', () => {
  it('a KV-1 helps a bogged T-34: all its MP in Delay, no Mechanical Reliability; -1 to the colored dr; both TI, Stopped and no CA change; next Player Turn both move', () => {
    // White 3, colored 5: Bogged's 5 would Mire it; the -1 frees it (4) at 15 MP.
    const { engine, state } = game([BOGGED, KV()], [3, 5]);
    let s = play(engine, state, { type: 'vmove.begin', vehicle: 'kv' });
    expect(engine.legalActions(s, 'ru').filter((a) => a.type === 'vmove.assistUnbog')).toEqual([expect.objectContaining({ target: 't34' })]);
    const r = act(engine, s, { type: 'vmove.assistUnbog', target: 't34' });
    expect(ev(r.events, 'asl.bog.assist')[0]).toMatchObject({ assistant: 'kv', target: 't34', mp: 16 });
    expect(ev(r.events, 'sk3.vehicle.reliability')).toHaveLength(0);
    s = r.state;
    expect(s.pieces['kv']!.tags['ti']).toBe(true);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.turret' || a.type === 'vmove.turn')).toBe(false);
    s = play(engine, s, { type: 'vmove.end' });
    const att = act(engine, s, { type: 'vmove.start', vehicle: 't34' });
    expect(ev(att.events, 'sk3.vehicle.unbog')[0]).toMatchObject({ white: 3, colored: 4, result: 'freed', drm: -1, die: 5, explain: [{ id: 'asl.bogAssist.drm', label: '-1 assisting AFV (D8.3)' }] });
    expect(engine.env(s).explain('vehicle.bogRemovalDrm', { vehicle: 't34' }, 0).trace.some((t) => t.label === 'assisting AFV (D8.3)' && t.before !== t.after)).toBe(true);
    s = att.state;
    // Freed, it remains Stopped: no step, no hull or turret turn; its move ends where it is.
    expect(s.pieces['t34']!.tags['bog']).toBeUndefined();
    expect(s.pieces['t34']!.tags['ti']).toBe(true);
    const legal = engine.legalActions(s, 'ru').map((a) => a.type);
    expect(legal).not.toContain('move.step');
    expect(legal).not.toContain('vmove.turret');
    expect(legal).not.toContain('vmove.turn');
    expect(moveState(engine.env(s))!.halted).toBe(true);
    s = play(engine, s, { type: 'vmove.end' });
    expect(s.pieces['t34']!.tags['motion']).toBeUndefined();
    s = act(engine, s, { type: 'endPhase' }).state;
    expect(s.ext['asl.bogAssist']).toBeUndefined();
    const next = toNextRussianMph(engine, s);
    expect(next.turn).toBe(state.turn + 1);
    expect(next.pieces['kv']!.tags['ti']).toBeUndefined();
    expect(next.pieces['t34']!.tags['ti']).toBeUndefined();
    const moved = play(engine, next, { type: 'vmove.start', vehicle: 't34' }, { type: 'move.step', to: 'yM3' });
    expect(moved.pieces['t34']!.loc).toMatchObject({ hex: 'yM3' });
  });

  it('both are TI in the AFPh: neither may fire', () => {
    const { engine, state } = game([BOGGED, KV(), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM2' }], [3, 6]);
    const settle = (x: GameState) => {
      let y = x;
      for (let i = 0; i < 20 && engine.currentDecision(y)!.kind !== 'phase'; i++) y = act(engine, y, engine.legalActions(y, engine.currentDecision(y)!.owner).find((a) => a.type === 'defPass')!).state;
      return y;
    };
    let s = settle(play(engine, state, { type: 'vmove.begin', vehicle: 'kv' }, { type: 'vmove.assistUnbog', target: 't34' }));
    s = settle(play(engine, s, { type: 'vmove.end' }));
    s = settle(play(engine, s, { type: 'vmove.start', vehicle: 't34' }));
    // 6 - 1 = 5: Mired; the attempt still makes it TI.
    expect(s.pieces['t34']!.tags['bog']).toBe('mired');
    expect(s.pieces['t34']!.tags['ti']).toBe(true);
    for (let i = 0; i < 50 && s.phase !== 'AFPh'; i++) {
      const legal = engine.legalActions(s, engine.currentDecision(s)!.owner);
      s = act(engine, s, legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'vmove.end') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!).state;
    }
    expect(s.phase).toBe('AFPh');
    const env = engine.env(s);
    for (const v of ['kv', 't34']) {
      expect(env.query('ordnance.maIllegal', { shot: { weapon: v, target: 'yM2', targetType: 'ITT', ammo: 'HE' } as never, mode: 'adv' as never, side: 'ru' }, null)).toMatch(/TI this Player Turn/);
    }
    // The bogged T-34's MGs too (the vehicle holding them is TI, A4.8).
    expect(env.query('fire.illegal', { decl: { units: [], sw: [vehicleMgs(env, 't34').bmg!.id], target: 'yM2' }, mode: 'adv', side: 'ru' } as never, null)).toMatch(/TI this Player Turn/);
  });

  it('a secret 9-1 in the assisting AFV modifies the colored dr too (D3.44); the opponent sees him only when he decides the outcome (D3.41)', () => {
    // A secret Armor Leader in the KV-1 (the T-34 has none of its own).
    const withAl = (x: GameState): GameState => ({ ...x, ext: { ...x.ext, [AL_EXT]: { records: [{ id: '0:1', side: 'ru', def: 'ru.al91', force: 0, vehicle: 'kv' }] } } });
    const attempt = (dice: number[]) => {
      const { engine, state } = game([BOGGED, KV()], dice);
      const s0 = withAl(state);
      expect(engine.env(s0).query('vehicle.bogRemovalDrm', { vehicle: 't34' }, 0)).toBe(0);
      const s = play(engine, s0, { type: 'vmove.begin', vehicle: 'kv' }, { type: 'vmove.assistUnbog', target: 't34' }, { type: 'vmove.end' });
      expect(engine.env(s).query('vehicle.bogRemovalDrm', { vehicle: 't34' }, 0)).toBe(-2);
      expect(engine.env(s).explain('vehicle.bogRemovalDrm', { vehicle: 't34' }, 0).trace.some((t) => t.label === 'Armor Leader in the assisting AFV (D8.3)' && t.before !== t.after)).toBe(true);
      // The German view of the state knows of no Armor Leader: -1 for the assist alone.
      expect(engine.env(redactState(engine, s, 'ge')).query('vehicle.bogRemovalDrm', { vehicle: 't34' }, 0)).toBe(-1);
      const r = act(engine, s, { type: 'vmove.start', vehicle: 't34' });
      const seen = (viewer: string | null) =>
        engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), s, r.events).find((e) => e.type === 'sk3.vehicle.unbog')!.payload as Record<string, unknown>;
      return { engine, r, seen };
    };
    // White 3, colored 5: 5 - 2 = 3 freed; 4 without him, freed too: not decisive, not revealed.
    const quiet = attempt([3, 5]);
    expect(ev(quiet.r.events, 'sk3.vehicle.unbog')[0]).toMatchObject({ result: 'freed', colored: 3, drm: -2 });
    expect(ev(quiet.r.events, AL_REVEALED_EVENT)).toHaveLength(0);
    expect(quiet.seen('ru')).toMatchObject({ colored: 3, drm: -2 });
    for (const viewer of ['ge', null]) expect(quiet.seen(viewer)).toMatchObject({ result: 'freed', colored: 4, drm: -1 });
    // The colored die as rolled and each modifier, for the log; his line only to whom he is known.
    expect(quiet.seen('ru')).toMatchObject({ die: 5, explain: [{ label: '-1 assisting AFV (D8.3)' }, { label: '-1 Armor Leader in the assisting AFV (D8.3)' }] });
    for (const viewer of ['ge', null]) expect(quiet.seen(viewer)).toMatchObject({ die: 5, explain: [{ label: '-1 assisting AFV (D8.3)' }] });
    for (const viewer of ['ge', null]) expect(quiet.seen(viewer)['explain']).toHaveLength(1);
    expect((quiet.r.state.ext[AL_EXT] as { records: { revealed?: true }[] }).records[0]).not.toHaveProperty('revealed');
    // White 3, colored 6: 6 - 2 = 4 freed, where 5 would Mire it: decisive, revealed, and everyone sees him.
    const loud = attempt([3, 6]);
    expect(ev(loud.r.events, 'sk3.vehicle.unbog')[0]).toMatchObject({ result: 'freed', colored: 4, drm: -2 });
    expect(ev(loud.r.events, AL_REVEALED_EVENT)).toEqual([expect.objectContaining({ vehicle: 'kv', why: 'Bog Removal' })]);
    for (const viewer of ['ru', 'ge', null]) expect(loud.seen(viewer)).toMatchObject({ colored: 4, drm: -2, die: 6 });
    for (const viewer of ['ru', 'ge', null]) expect(loud.seen(viewer)['explain']).toHaveLength(2);
  });

  it('refusals: not CE, too light, MP already spent, a vehicle that is not bogged', () => {
    const bu = game([BOGGED, { ...KV(), tags: { vca: 0, ca: 0 } }]);
    expect(reason(bu.engine, play(bu.engine, bu.state, { type: 'vmove.begin', vehicle: 'kv' }))).toMatch(/CE/);
    const light = game([BOGGED, { id: 'kv', def: 'ru.T60', side: 'ru', hex: 'yM4', tags: { vca: 0, ca: 0, ce: true } }]);
    expect(reason(light.engine, play(light.engine, light.state, { type: 'vmove.begin', vehicle: 'kv' }))).toMatch(/under 90%/);
    const spent = game([BOGGED, KV()]);
    expect(reason(spent.engine, play(spent.engine, spent.state, { type: 'vmove.begin', vehicle: 'kv' }, { type: 'vmove.delay', mp: 1 }))).toMatch(/spent no MP/);
    const free = game([{ ...BOGGED, tags: { vca: 0, ca: 0 } }, KV()]);
    expect(reason(free.engine, play(free.engine, free.state, { type: 'vmove.begin', vehicle: 'kv' }))).toMatch(/not bogged/);
  });

  it('SK4 7.6: a Mired vehicle\'s attempt shows the colored die as rolled and its +1 Mired', () => {
    const { engine, state } = game([{ ...BOGGED, tags: { vca: 0, ca: 0, bog: 'mired' } }], [3, 2], SK);
    const r = act(engine, state, { type: 'vmove.start', vehicle: 't34' });
    expect(ev(r.events, 'sk3.vehicle.unbog')[0]).toMatchObject({ result: 'freed', colored: 3, white: 3, die: 2, explain: [{ id: 'sk3.bog.mired', label: '+1 Mired' }] });
  });

  it('without an assistant the drm is the Starter Kit’s 0; the Starter Kit has no assist', () => {
    const { engine, state } = game([BOGGED, KV()], [3, 5], SK);
    const s = play(engine, state, { type: 'vmove.begin', vehicle: 'kv' });
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.assistUnbog')).toBe(false);
    expect(engine.env(state).query('vehicle.bogRemovalDrm', { vehicle: 't34' }, 0)).toBe(0);
  });
});
