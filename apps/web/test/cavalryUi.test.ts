import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { CAV_HORSE, aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, type CounterDef, type ScenarioDef } from '@asl/rules';
import { COUNTERS, newGame, scenarioById } from '@asl/content';
import { act, makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { lateDoubleTimeEntries, moveAsRefusals } from '../src/game/movementEntries';
import { fireSelectable, stackFireBar } from '../src/game/fireSelection';
import { CAV_PREVENTION, cavalryMoveEntries, cavalryWaveEntries, horseHexEntries, cavalryPreventionEntries, setupMountEntries, wagonEntries } from '../src/game/cavalryUi';

/*
 * Cavalry and wagons as the player is offered them (ASLRB A13.31, A13.36, A13.6, D12.1, D12.4): board u, a Russian squad
 * on its Horse in uQ8, a squad on foot with a second Horse in uQ8, a German squad in uQ4; two wagons in uK5.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { date: 'August 1941', firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [] };
const counters: Record<string, CounterDef> = { 'x.horse3': COUNTERS['x.horse3']!, 'x.wagon': COUNTERS['x.wagon']! };
const PIECES: PieceSpec[] = [
  { id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ8' },
  { id: 's', def: 'ru.447', side: 'ru', hex: 'uQ8', tags: { [CAV_HORSE]: 'h' } },
  { id: 'h2', def: 'x.horse3', side: 'ru', hex: 'uQ7' },
  { id: 'f', def: 'ru.447', side: 'ru', hex: 'uQ7' },
  { id: 'w1', def: 'x.wagon', side: 'ru', hex: 'uK5', tags: { vca: 0 } },
  { id: 'w2', def: 'x.wagon', side: 'ru', hex: 'uK5', tags: { vca: 0 } },
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ4' },
];
const bed = () => makeEngine({ board: 'u', scenario: SCENARIO as unknown as Partial<ScenarioDef>, modules: ASL, counters, startPhase: 'MPh', pieces: PIECES });
const checker = (engine: Engine, s: GameState) => (a: unknown) => engine.validate(s, { ...(a as object), side: 'ru', decisionId: engine.currentDecision(s)!.id } as never);

describe('Cavalry on the wheel', () => {
  it('a mounted squad is offered Dismount, Gallop and a Charge at the German four hexes off', () => {
    const { engine, state } = bed();
    const s = act(engine, state, { type: 'move.start', units: ['s'] }).state;
    const { entries, charge } = cavalryMoveEntries(engine.env(s), checker(engine, s));
    expect(entries.map((e) => e.action.type)).toEqual(['cav.dismount', 'cav.gallop']);
    expect(entries.every((e) => e.disabled === null)).toBe(true);
    expect(charge!.entries).toHaveLength(1);
    expect(charge!.entries[0]!.action).toMatchObject({ type: 'cav.charge', target: 'uQ4', gallop: true });
    expect(charge!.entries[0]!.disabled).toBeNull();
  });
  it('in Deep Snow with no plowed road out of its hex, Gallop is greyed with the E3.733 reason', () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: { ...SCENARIO, weather: { ground: 'deepSnow', wind: { from: 'W', force: 'calm' } } } as unknown as Partial<ScenarioDef>, modules: ASL, counters, startPhase: 'MPh', pieces: PIECES });
    const s = act(engine, state, { type: 'move.start', units: ['s'] }).state;
    const gallop = cavalryMoveEntries(engine.env(s), checker(engine, s)).entries.find((e) => e.action.type === 'cav.gallop');
    expect(gallop?.disabled).toMatch(/In Deep Snow Cavalry Gallops only across plowed road hexsides \(ASLRB E3\.733\)/);
  });
  it('no Charge entry at a Known enemy in a building: Cavalry cannot Gallop into it (A13.6, A13.3)', () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO as unknown as Partial<ScenarioDef>, modules: ASL, counters, startPhase: 'MPh', terrain: { uR4: { terrain: 'building-stone', buildingId: 'b1' } }, pieces: [...PIECES, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uR4' }] });
    const s = act(engine, state, { type: 'move.start', units: ['s'] }).state;
    const { charge } = cavalryMoveEntries(engine.env(s), checker(engine, s));
    expect(charge!.entries.map((e) => e.action['target'])).toEqual(['uQ4']);
  });
  it('a squad on foot is offered Mount; mounted, it is offered the Charge at three hexes', () => {
    const { engine, state } = bed();
    let s = act(engine, state, { type: 'move.start', units: ['f'] }).state;
    const { entries, charge } = cavalryMoveEntries(engine.env(s), checker(engine, s));
    // Mount the Horse, or lead it (A13.7).
    expect(entries.map((e) => e.action)).toEqual([{ type: 'cav.mount', units: ['f'], horse: 'h2' }, { type: 'cav.lead', horses: ['h2'] }]);
    expect(entries.every((e) => e.disabled === null)).toBe(true);
    expect(charge).toBeNull();
    s = act(engine, s, entries[0]!.action as never).state;
    while (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' }).state;
    const at3 = cavalryMoveEntries(engine.env(s), checker(engine, s));
    expect(at3.entries.map((e) => e.action.type)).toEqual(['cav.dismount', 'cav.gallop']);
    expect(at3.charge!.entries[0]!.disabled).toBeNull();
  });
});

describe('Horse counters on the wheel (ASLRB A13.7, A13.32)', () => {
  const horses = () =>
    makeEngine({
      board: 'u',
      scenario: SCENARIO as unknown as Partial<ScenarioDef>,
      modules: ASL,
      counters: { 'x.horse2': COUNTERS['x.horse2']!, 'x.horse1': COUNTERS['x.horse1']! },
      startPhase: 'MPh',
      pieces: [
        { id: 'f', def: 'ru.447', side: 'ru', hex: 'uQ7' },
        { id: 'gh', def: 'x.horse1', side: 'ge', hex: 'uQ7' },
        { id: 'p', def: 'x.horse2', side: 'ru', hex: 'uK5' },
        { id: 'q', def: 'x.horse2', side: 'ru', hex: 'uK5' },
        { id: 'k', def: 'ru.L81', side: 'ru', hex: 'uK5' },
        { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ1' },
      ],
    });
  it('a moving squad is offered the capture of the enemy Horse in its Location; then the lead of it, then its elimination', () => {
    const { engine, state } = horses();
    let s = act(engine, state, { type: 'move.start', units: ['f'] }).state;
    const es = cavalryMoveEntries(engine.env(s), checker(engine, s)).entries;
    expect(es.map((e) => e.action)).toEqual([{ type: 'cav.capture', unit: 'f', horse: 'gh' }]);
    expect(es[0]!.disabled).toBeNull();
    s = { ...s, pieces: { ...s.pieces, gh: { ...s.pieces['gh']!, side: 'ru' } } };
    expect(cavalryMoveEntries(engine.env(s), checker(engine, s)).entries.map((e) => e.action.type)).toEqual(['cav.mount', 'cav.lead']);
    s = act(engine, s, { type: 'cav.lead', horses: ['gh'] }).state;
    const after = cavalryMoveEntries(engine.env(s), checker(engine, s)).entries;
    expect(after.map((e) => e.action)).toContainEqual({ type: 'cav.killHorse', horse: 'gh' });
  });
  it('two unmounted HS Horses with a leader are offered Recombine between moves; not while a stack moves', () => {
    const { engine, state } = horses();
    const es = horseHexEntries(engine.env(state), 'ru', 'uK5', ['k'], checker(engine, state));
    expect(es.map((e) => e.action)).toEqual([{ type: 'cav.recombineHorses', horses: ['p', 'q'] }]);
    expect(es[0]!.disabled).toBeNull();
    const s = act(engine, state, { type: 'move.start', units: ['f'] }).state;
    expect(horseHexEntries(engine.env(s), 'ru', 'uK5', ['k'], checker(engine, s))).toEqual([]);
  });
});

describe('Wagons on the wheel', () => {
  it('a Stopped wagon is offered Gallop and Combine with the other; combined, Split', () => {
    const { engine, state } = bed();
    const es = wagonEntries(engine.env(state), 'w1', checker(engine, state));
    expect(es.map((e) => e.action.type)).toEqual(['wagon.gallop', 'wagon.combine']);
    expect(es[1]!.disabled).toBeNull();
    const s = act(engine, state, es[1]!.action as never).state;
    const after = wagonEntries(engine.env(s), 'w1', checker(engine, s));
    expect(after.map((e) => e.action.type)).toEqual(['wagon.gallop', 'wagon.split']);
    expect(wagonEntries(engine.env(s), 'w2', checker(engine, s)).map((e) => e.action.type)).toEqual(['wagon.gallop']);
  });
});

describe('A13.351 OVR Prevention vs Cavalry on the wheel', () => {
  it('the Gun crew is offered its shot on its own hex, no Pass, and nothing elsewhere', () => {
    const pieces: PieceSpec[] = [
      { id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ8' },
      { id: 's', def: 'ru.447', side: 'ru', hex: 'uQ8', tags: { [CAV_HORSE]: 'h' } },
      { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uQ5' },
      { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0 } },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uA10' },
    ];
    const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO as unknown as Partial<ScenarioDef>, modules: ASL, counters: { ...counters, 'ge.AT75L': COUNTERS['ge.AT75L']!, 'ge.228c': COUNTERS['ge.228c']! }, startPhase: 'MPh', pieces });
    // A Charge (A13.6) is how the Cavalry enters the Gun's Location (A13.35).
    let s = state;
    for (const a of [{ type: 'move.start', units: ['s'] }, { type: 'cav.charge', target: 'uQ5', gallop: true }, { type: 'move.step', to: 'uQ7' }, { type: 'move.step', to: 'uQ6' }, { type: 'move.step', to: 'uQ5' }]) {
      s = act(engine, s, a as never).state;
      while (engine.currentDecision(s)?.owner === 'ge' && engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    }
    const d = engine.currentDecision(s)!;
    expect(d.kind).toBe(CAV_PREVENTION);
    const legal = engine.legalActions(s, 'ge');
    const here = cavalryPreventionEntries(engine.env(s), d, 'uQ5', legal, (k) => k);
    expect(here.length).toBeGreaterThan(0);
    expect(here.every((e) => e.action.type === 'cav.prevent' && e.action['gun'] === 'at' && e.disabled === null)).toBe(true);
    expect(cavalryPreventionEntries(engine.env(s), d, 'uQ6', legal, (k) => k)).toEqual([]);
  });
});

describe('A13.1 setting up mounted on the setup wheel', () => {
  it('each unit placed with a Horse is offered to set up on it; over capacity is greyed with the reason', () => {
    const { engine, state } = newGame(scenarioById('asl-testbed-cavalry-charge')!, 'mount-ui');
    let s = state;
    while (engine.currentDecision(s)?.owner !== 'ru' || engine.currentDecision(s)?.kind !== 'setup') {
      const d = engine.currentDecision(s)!;
      s = engine.submit(s, { ...engine.legalActions(s, d.owner).find((a) => a.type === 'setup.place')!, side: d.owner, decisionId: d.id } as never).state;
    }
    const todo = Object.values(s.pieces).filter((p) => p.side === 'ru').sort((a, b) => (a.id < b.id ? -1 : 1));
    const pick = (def: string, n = 0) => todo.filter((p) => p.defId === def)[n]!.id;
    const [sq1, sq2, h3] = [pick('ru.447'), pick('ru.447', 1), pick('x.horse3')];
    const pending = { [sq1]: 'tN1', [sq2]: 'tN1', [h3]: 'tN1' };
    const env = engine.env(s);
    const first = setupMountEntries(env, 'ru', 'tN1', todo, pending, {});
    expect(first.map((e) => e.next)).toEqual([{ [sq1]: h3 }, { [sq2]: h3 }]);
    expect(first.every((e) => e.disabled === null && !e.active)).toBe(true);
    const second = setupMountEntries(env, 'ru', 'tN1', todo, pending, { [sq1]: h3 });
    expect(second[0]).toMatchObject({ active: true, disabled: null, next: {} });
    expect(second[1]!.disabled).toMatch(/A13\.32/);
  });
});

describe('The Cavalry Wave on the wheel (ASLRB A13.62, A13.32)', () => {
  // Board u columns O-S all Open Ground; a mounted chain uP8-uQ8-uR8 (a 9-1 riding with the squad in uQ8); a German in uQ3.
  const terrain = Object.fromEntries(['O', 'P', 'Q', 'R', 'S'].flatMap((c) => Array.from({ length: 10 }, (_, i) => [`u${c}${i + 1}`, { terrain: 'open' }])));
  const mounted = (n: number, hex: string): PieceSpec[] => [
    { id: `h${n}`, def: 'x.horse3', side: 'ru', hex },
    { id: `s${n}`, def: 'ru.447', side: 'ru', hex, tags: { [CAV_HORSE]: `h${n}` } },
  ];
  const chain = () =>
    makeEngine({
      board: 'u',
      terrain,
      scenario: SCENARIO as unknown as Partial<ScenarioDef>,
      modules: ASL,
      counters,
      startPhase: 'MPh',
      dice: Array(600).fill(4),
      pieces: [...mounted(1, 'uP8'), ...mounted(2, 'uQ8'), { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uQ8', tags: { [CAV_HORSE]: 'h2' } }, ...mounted(3, 'uR8'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ3' }],
    });
  it('the mounted leader\'s hex offers the Wave declarations; once declared, each Wave unit\'s steps there', () => {
    const { engine, state } = chain();
    const legal = engine.legalActions(state, 'ru');
    // The leader and squad on one Horse start only together, and the hex's wheel has them.
    expect(legal.some((a) => a.type === 'move.start' && (a['units'] as string[]).join('+') === 'l+s2')).toBe(true);
    const before = cavalryWaveEntries(engine.env(state), 'ru', 'uQ8', legal);
    expect(before.length).toBeGreaterThan(0);
    expect(before.every((e) => e.action.type === 'cw.declare' && e.disabled === null)).toBe(true);
    const s = act(engine, state, before.find((e) => e.action['grain'] === 'g0')!.action as never).state;
    const during = cavalryWaveEntries(engine.env(s), 'ru', 'uQ8', engine.legalActions(s, 'ru'));
    expect(during.length).toBeGreaterThan(0);
    expect(during.every((e) => e.action.type === 'cw.step' || e.action.type === 'cw.charge')).toBe(true);
    expect(during.some((e) => e.action.type === 'cw.step' && e.disabled === null)).toBe(true);
    // A13.32: the 9-1 and the 4-4-7 on one Horse have one entry per step, naming both; none for the 4-4-7 alone.
    const steps = during.filter((e) => e.action.type === 'cw.step');
    expect(steps.some((e) => e.action['unit'] === 's2')).toBe(false);
    expect(steps.filter((e) => e.action['unit'] === 'l').every((e) => / \+ /.test(e.label))).toBe(true);
  });
});

describe('Movement modes Cavalry may not use, greyed (ASLRB A4.5, A4.61, A4.63, A13.5)', () => {
  it('Assault Movement and Dash greyed with the reason before the move; Double Time during it', () => {
    const { engine, state } = bed();
    const env = engine.env(state);
    const r = moveAsRefusals(env, ['s'], checker(engine, state), { halted: null, moveErr: null, road: true });
    expect(r.assault).toMatch(/A13\.5/);
    expect(r.dash).toMatch(/A4\.63/);
    // On foot the squad may.
    expect(moveAsRefusals(env, ['f'], checker(engine, state), { halted: null, moveErr: null, road: true })).toEqual({ assault: null, dash: null });
    const s = act(engine, state, { type: 'move.start', units: ['s'] }).state;
    const late = lateDoubleTimeEntries(engine.env(s));
    expect(late).toHaveLength(1);
    expect(late[0]!.disabled).toMatch(/A13\.36/);
  });
});

describe('A13.61 on the AFPh wheel: a Charged stack fires nothing, and its Horse is never a firer', () => {
  it('the stack picks no firer and the Fire entry is greyed with the reason', () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO as unknown as Partial<ScenarioDef>, modules: ASL, counters, startPhase: 'AFPh', pieces: [
      { id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ5' },
      { id: 's', def: 'ru.447', side: 'ru', hex: 'uQ5', tags: { [CAV_HORSE]: 'h', charged: true, fire: 'prep' } },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ4' },
    ] });
    const env = engine.env(state);
    const here = Object.values(state.pieces).filter((p) => p.side === 'ru');
    expect(fireSelectable(env, here, { firstFire: false, phase: 'AFPh' })).toEqual([]);
    expect(stackFireBar(env, here, 'AFPh')).toMatch(/A13\.61/);
    expect(stackFireBar(env, here, 'PFPh')).toBeNull();
  });
});
