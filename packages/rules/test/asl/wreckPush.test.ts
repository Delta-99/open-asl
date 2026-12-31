import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState } from '@asl/engine';
import { aslCoreModules, overstackBy, type CounterDef, type HexTerrainSpec } from '../../src';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Pushing a wreck aside (ASLRB D10.42): a tracked AFV of at least 90% the wreck's weight spends half its MP allotment in the
 * wreck's Location; the wreck is removed at the end of the MPh if the AFV is still Mobile. It may then use its MP left and
 * leave. An Abandoned vehicle is no wreck and cannot be pushed (Q&A [K33] to D5.4 & D10.42).
 */

const FULL = [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK = [...sk2CoreModules, ...sk3CoreModules];
const COUNTERS_X: Record<string, CounterDef> = {
  'ru.T34M43': { ...COUNTERS['ru.T34M43']!, weight: 30.5 } as CounterDef,
  'ge.pzivf2': { ...COUNTERS['ge.pzivf2']!, weight: 23.5 } as CounterDef,
  'ru.KV2': { ...COUNTERS['ru.T34M43']!, id: 'ru.KV2', name: 'KV-2', weight: 52, mp: 5 } as CounterDef,
  'ru.T60': { ...COUNTERS['ru.T34M43']!, id: 'ru.T60', name: 'T-60', weight: 6 } as CounterDef,
  'ru.noWgt': { ...COUNTERS['ru.T34M43']!, id: 'ru.noWgt', name: 'No WGT' } as CounterDef,
  'ru.truck': { ...COUNTERS['ge.opel']!, id: 'ru.truck', nationality: 'ru', weight: 40 } as CounterDef,
};
type Step = Omit<Action, 'decisionId' | 'side'> & { side?: string };
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const ev = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const WRECK: PieceSpec = { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0, wreck: true } };

function game(pieces: PieceSpec[], opts: { dice?: number[]; terrain?: Record<string, HexTerrainSpec>; modules?: typeof FULL } = {}) {
  return makeEngine({ pieces, scenario: RU_VS_GE, extra: opts.modules ?? FULL, counters: COUNTERS_X, startPhase: 'MPh', ...(opts.dice ? { dice: opts.dice } : {}), ...(opts.terrain ? { terrain: opts.terrain } : {}) });
}
const reason = (engine: Engine, s: GameState, wreck = 'w') => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { type: 'vmove.pushWreck', wreck, side: d.owner, decisionId: d.id } as never);
};
/** Play through to the next MPh of the Russians, passing every other choice. */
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

describe('D10.42 pushing a wreck', () => {
  it('a T-34 spends half its MP (8) in the PzKpfw IV wreck’s hex; at the MPh end the wreck is gone; next turn the T-34 moves as usual', () => {
    const { engine, state } = game([{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }, WRECK]);
    let s = play(engine, state, { type: 'vmove.begin', vehicle: 't34' });
    expect(engine.legalActions(s, 'ru').filter((a) => a.type === 'vmove.pushWreck')).toEqual([expect.objectContaining({ wreck: 'w' })]);
    const r = act(engine, s, { type: 'vmove.pushWreck', wreck: 'w' });
    s = r.state;
    expect(ev(r.events, 'asl.wreck.push')[0]).toMatchObject({ pusher: 't34', wreck: 'w', mp: 8 });
    // Still there until the end of the MPh, and pushed only once.
    expect(s.pieces['w']!.loc.kind).toBe('hex');
    expect(reason(engine, s)).toMatch(/already being pushed/);
    s = play(engine, s, { type: 'vmove.end' });
    const end = act(engine, s, { type: 'endPhase' });
    expect(ev(end.events, 'asl.wreck.pushed')[0]).toMatchObject({ pusher: 't34', wreck: 'w', removed: true });
    expect(end.state.pieces['w']!.loc.kind).toBe('eliminated');
    // Its vehicular MGs are part of the wreck, not SW: they go with it, none is left in the hex.
    const mgs = Object.values(state.pieces).filter((p) => p.loc.kind === 'held' && p.loc.by === 'w').map((p) => p.id);
    expect(mgs.length).toBeGreaterThan(0);
    for (const id of mgs) expect(end.state.pieces[id]!.loc.kind).toBe('eliminated');
    expect(ev(end.events, 'piece.moved').filter((m) => (m['loc'] as { kind: string }).kind === 'hex')).toEqual([]);
    expect(end.state.ext['asl.wreckPush']).toBeUndefined();
    const next = toNextRussianMph(engine, end.state);
    expect(next.attacker).toBe('ru');
    expect(next.turn).toBe(state.turn + 1);
    const moved = play(engine, next, { type: 'vmove.start', vehicle: 't34' }, { type: 'move.step', to: 'yM4' });
    expect(moved.pieces['t34']!.loc).toMatchObject({ kind: 'hex', hex: 'yM4' });
  });

  it('the pusher may then use its MP left and leave the hex; the wreck is still removed (it stayed Mobile)', () => {
    const { engine, state } = game([{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }, WRECK]);
    let s = play(engine, state, { type: 'vmove.begin', vehicle: 't34' }, { type: 'vmove.pushWreck', wreck: 'w' }, { type: 'vmove.start', vehicle: 't34' }, { type: 'move.step', to: 'yM4' });
    expect(s.pieces['t34']!.loc).toMatchObject({ hex: 'yM4' });
    s = play(engine, s, { type: 'vmove.stop' }, { type: 'vmove.end' });
    const end = act(engine, s, { type: 'endPhase' });
    expect(end.state.pieces['w']!.loc.kind).toBe('eliminated');
  });

  it('bogging later in that MPh, it does not stay Mobile: the wreck stays', () => {
    // Both in woods: after the push it starts and turns its hull there, which risks Bog (D8.2); 6+6 bogs it.
    const { engine, state } = game([{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }, WRECK], { terrain: { yM5: { terrain: 'woods' } }, dice: [6, 6] });
    let s = play(engine, state, { type: 'vmove.begin', vehicle: 't34' }, { type: 'vmove.pushWreck', wreck: 'w' }, { type: 'vmove.start', vehicle: 't34' });
    const step = act(engine, s, { type: 'vmove.turn', vca: 1 });
    expect(ev(step.events, 'sk3.vehicle.bog')[0]).toMatchObject({ bogged: true });
    s = step.state;
    for (let i = 0; i < 10 && s.phase === 'MPh'; i++) {
      const legal = engine.legalActions(s, engine.currentDecision(s)!.owner);
      s = act(engine, s, legal.find((a) => a.type === 'vmove.end') ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!).state;
    }
    expect(s.phase).not.toBe('MPh');
    expect(s.pieces['w']!.loc.kind).toBe('hex');
    expect(s.ext['asl.wreckPush']).toBeUndefined();
  });

  it('refusals: too light, no listed weight, not tracked, not enough MP, an Abandoned vehicle', () => {
    const light = game([{ id: 'v', def: 'ru.T60', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }, WRECK]);
    expect(reason(light.engine, play(light.engine, light.state, { type: 'vmove.begin', vehicle: 'v' }))).toMatch(/under 90%/);
    const noWgt = game([{ id: 'v', def: 'ru.noWgt', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }, WRECK]);
    expect(reason(noWgt.engine, play(noWgt.engine, noWgt.state, { type: 'vmove.begin', vehicle: 'v' }))).toMatch(/weight is not listed/);
    const truck = game([{ id: 'v', def: 'ru.truck', side: 'ru', hex: 'yM5', tags: { vca: 0 } }, WRECK]);
    expect(reason(truck.engine, play(truck.engine, truck.state, { type: 'vmove.begin', vehicle: 'v' }))).toMatch(/tracked AFV/);
    const kv = game([{ id: 'v', def: 'ru.KV2', side: 'ru', hex: 'yM6', tags: { vca: 0, ca: 0 } }, { ...WRECK, hex: 'yM4' }]);
    let s = play(kv.engine, kv.state, { type: 'vmove.start', vehicle: 'v' }, { type: 'move.step', to: 'yM5' });
    expect(reason(kv.engine, s)).toMatch(/Location/);
    s = play(kv.engine, s, { type: 'move.step', to: 'yM4' });
    // 5 MP: 1 to start and 2 to enter two hexes leave 2, short of half its 5 MP rounded up.
    expect(reason(kv.engine, s)).toMatch(/costs half its MP allotment: 3 MP/);
    const ab = game([{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }, { id: 'a', def: 'ge.pzivf2', side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0, abandoned: true } }]);
    expect(reason(ab.engine, play(ab.engine, ab.state, { type: 'vmove.begin', vehicle: 't34' }), 'a')).toMatch(/Abandoned vehicle is not a wreck/);
  });

  it('the Starter Kit has no pushing', () => {
    const { engine, state } = game([{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }, WRECK], { modules: SK });
    const s = play(engine, state, { type: 'vmove.begin', vehicle: 't34' });
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.pushWreck')).toBe(false);
  });
});

describe('D10.2 wrecks and overstacking', () => {
  it('a wreck never counts toward vehicle overstacking (D10.2, A5.2): a T-34 beside a Russian wreck is not overstacked; beside another T-34 it is', () => {
    const own = { ...WRECK, def: 'ru.T34M43', side: 'ru' };
    const one = game([{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }, own]);
    expect(overstackBy(one.engine.env(one.state), 'yM5', 'ru').vehicles).toBe(0);
    const two = game([{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } }, { ...own, tags: { vca: 0, ca: 0 } }]);
    expect(overstackBy(two.engine.env(two.state), 'yM5', 'ru').vehicles).toBe(1);
  });
});
