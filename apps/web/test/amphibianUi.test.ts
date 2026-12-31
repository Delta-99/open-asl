import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, type CounterDef, type ScenarioDef } from '@asl/rules';
import { COUNTERS, newGame, scenarioById } from '@asl/content';
import { act, makeEngine, playTo } from '../../../packages/rules/test/fixtures';
import { amphibianBadge, driftEntries, holdOffboardEntry, screensEntry, screensNote } from '../src/game/amphibianUi';
import { vehicleOwnFireBar, vehicleWeaponFireBar } from '../src/game/vehicleFireBar';

/*
 * DD tanks and amphibians as the player is offered them (ASLRB D16.1-D16.2): board y, a pond in yM4, an M4 DD and a DUKW in
 * yL4 facing it.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { date: 'March 1945', firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [] };
const counters: Record<string, CounterDef> = { 'am.M4dd': COUNTERS['am.M4dd']!, 'am.DUKW': COUNTERS['am.DUKW']! };
const bed = (hex = 'yL4') =>
  makeEngine({
    board: 'y',
    scenario: SCENARIO as unknown as Partial<ScenarioDef>,
    modules: ASL,
    counters,
    startPhase: 'MPh',
    terrain: { yM4: { terrain: 'pond', elevation: -1 }, yL4: { terrain: 'open' } },
    pieces: [
      { id: 'dd', def: 'am.M4dd', side: 'am', hex, tags: { vca: 1, ca: 1, ce: true } },
      { id: 'dk', def: 'am.DUKW', side: 'am', hex: 'yL4', tags: { vca: 1 } },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'yA10' },
    ],
  });
const checker = (engine: Engine, s: GameState) => (a: unknown) => engine.validate(s, { ...(a as object), side: 'am', decisionId: engine.currentDecision(s)!.id } as never);

describe('DD screens on the wheel (D16.11)', () => {
  it('a DD tank on land is offered "drop screens"; in the pond the entry is greyed with the reason; the DUKW has none', () => {
    const { engine, state } = bed();
    const e = screensEntry(engine.env(state), 'dd', checker(engine, state));
    expect(e).toMatchObject({ disabled: null });
    expect(e!.label).toMatch(/drop screens/);
    expect(screensEntry(engine.env(state), 'dk', checker(engine, state))).toBeNull();
    expect(screensNote(engine.env(state), 'dd')).toMatch(/erect/);
    const wet = bed('yM4');
    expect(screensEntry(wet.engine.env(wet.state), 'dd', checker(wet.engine, wet.state))!.disabled).toMatch(/land hex/);
    const s = act(engine, state, e!.action as never).state;
    expect(screensEntry(engine.env(s), 'dd', checker(engine, s))).toBeNull();
    expect(screensNote(engine.env(s), 'dd')).toMatch(/dropped/);
  });

  it('the moving DUKW\'s badge says how many amphibious MP it has left', () => {
    const { engine, state } = bed();
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'dk' }).state;
    while (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.step', to: 'yM4' }).state;
    expect(amphibianBadge(engine.env(s), 'dk', '17 MP')).toBe('17 MP · 1 amphibious MP');
    expect(amphibianBadge(engine.env(s), 'dd', '17 MP')).toBe('17 MP');
  });
});

describe('a DD tank with screens erect fires nothing (D16.12)', () => {
  it('its MA and its own fire entries are greyed with the reason; screens dropped, they are not', () => {
    const { engine, state } = bed();
    const env = engine.env(state);
    expect(vehicleOwnFireBar(env, state.pieces['dd']!, 'bounding')).toMatch(/D16\.12/);
    expect(vehicleWeaponFireBar(env, state.pieces['dd']!, 'prep')).toMatch(/D16\.12/);
    let s = act(engine, state, { type: 'vmove.start', vehicle: 'dd' }).state;
    while (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'vmove.dropScreens', vehicle: 'dd' }).state;
    expect(vehicleOwnFireBar(engine.env(s), s.pieces['dd']!, 'bounding') ?? '').not.toMatch(/D16\.12/);
  });
});

describe('keep offboard on the setup wheel (D16.8)', () => {
  it('at setup a DUKW and a DD tank of the setup OB are offered "keep offboard"; the LVT4 is not', () => {
    const base = scenarioById('asl-testbed-water')!;
    const sc = { ...base, sides: base.sides, forces: base.forces.map((f) => (f.id === 'am-swim' ? { ...f, setup: base.forces.find((x) => x.id === 'am')!.setup } : f)) } as ScenarioDef;
    const g = newGame(sc, 'hold-ui');
    const s = g.engine.submit(g.state, g.engine.legalActions(g.state, 'ge').find((a) => a.type === 'setup.place')!).state;
    const env = g.engine.env(s);
    const id = (def: string) => Object.values(s.pieces).find((p) => p.defId === def)!.id;
    const dukw = holdOffboardEntry(env, id('am.DUKW'), checker(g.engine, s));
    expect(dukw).toMatchObject({ disabled: null, action: { type: 'setup.holdOffboard', pieces: [id('am.DUKW')] } });
    expect(dukw!.label).toMatch(/keep offboard/);
    expect(holdOffboardEntry(env, id('am.M4dd'), checker(g.engine, s))!.disabled).toBeNull();
    expect(holdOffboardEntry(env, id('am.LVT4'), checker(g.engine, s))).toBeNull();
  });
});

describe('keep offboard in the RPh offboard setup (D16.8)', () => {
  it('the DD tanks and DUKWs due on Turn 1 may each be kept back; all kept, the setup closes; the next American RPh asks again', () => {
    const g = newGame(scenarioById('asl-testbed-water')!, 'hold-rph');
    let s = g.state;
    for (let i = 0; i < 12 && g.engine.currentDecision(s) && g.engine.currentDecision(s)!.kind !== 'offboardSetup'; i++) {
      const d = g.engine.currentDecision(s)!;
      const legal = g.engine.legalActions(s, d.owner);
      s = g.engine.submit(s, legal.find((a) => a.type === 'setup.place') ?? legal[0]!).state;
    }
    expect(g.engine.currentDecision(s)?.kind).toBe('offboardSetup');
    const due = Object.values(s.pieces).filter((p) => p.side === 'am' && p.loc.kind === 'offboard' && p.tags['entryTurn'] === 1).map((p) => p.id).sort();
    expect(due).toHaveLength(4);
    const e = holdOffboardEntry(g.engine.env(s), due[0]!, checker(g.engine, s))!;
    expect(e.disabled).toBeNull();
    expect(e.hint).toMatch(/next Rally Phase/);
    s = act(g.engine, s, e.action).state;
    expect(s.pieces[due[0]!]!.tags['entryTurn']).toBe(2);
    expect(s.pieces[due[0]!]!.tags['heldOffboard']).toBe(true);
    expect(g.engine.currentDecision(s)?.kind).toBe('offboardSetup');
    s = act(g.engine, s, { type: 'setup.holdOffboard', pieces: due.slice(1) }).state;
    expect(g.engine.currentDecision(s)?.kind).not.toBe('offboardSetup');
    s = playTo(g.engine, s, 'am', 'RPh');
    expect(s.turn).toBe(2);
    expect(g.engine.currentDecision(s)?.kind).toBe('offboardSetup');
    expect(holdOffboardEntry(g.engine.env(s), due[0]!, checker(g.engine, s))!.disabled).toBeNull();
  });
});

describe('the drift hex on the map (B21.121)', () => {
  it('each downstream hex offers "drift here", the amphibian\'s own hex names them; the enemy sees neither; the engine takes the choice', () => {
    const { engine, state } = bed();
    const s = { ...state, phase: 'APh', ext: { ...state.ext, 'asl.drift': { dk: ['yM5', 'yN5'] } } } as GameState;
    const env = engine.env(s);
    expect(driftEntries(env, 'am', 'yM5')).toMatchObject([{ action: { type: 'asl.drift.choose', vehicle: 'dk', hex: 'yM5' } }]);
    expect(driftEntries(env, 'am', 'yN5')[0]!.action).toMatchObject({ hex: 'yN5' });
    const own = driftEntries(env, 'am', 'yL4');
    expect(own).toHaveLength(1);
    expect(own[0]!.action).toBeNull();
    expect(own[0]!.hint).toMatch(/M5.*N5/);
    expect(driftEntries(env, 'ge', 'yM5')).toEqual([]);
    expect(driftEntries(env, 'am', 'yA1')).toEqual([]);
    expect(engine.validate(s, { type: 'asl.drift.choose', vehicle: 'dk', hex: 'yM5', side: 'am', decisionId: engine.currentDecision(s)!.id } as never)).toBeNull();
  });
});
