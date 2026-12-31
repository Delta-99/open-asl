import { describe, expect, it } from 'vitest';
import type { Engine, GameEvent, GameState } from '@asl/engine';
import { CAV_HORSE, CHARGED, CAV_GALLOP, aslCoreModules, moveState, mpText, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, type CounterDef, type ScenarioDef, type VehicleDef } from '@asl/rules';
import { COUNTERS } from '@asl/content';
import { act, makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { describeEvents } from '../src/game/describe';
import { statusOf, vehicleSheet } from '../src/board/StackPeek';
import { bypassLeaveLine, freeStart, movesByMf, stairsSteps, vehicleStartTexts } from '../src/game/movementEntries';
import { cycleBasicMfLine, mountCycleEntries, pushCycleEntries } from '../src/game/ridersUi';

/*
 * What the player reads about Cavalry, wagons, sledges and motorcycles (ASLRB A13, D12, D15): the log lines, the wheel
 * labels and the counter card. Board u, Open Ground unless set.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU = { date: 'January 1942', firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [] };
const counters: Record<string, CounterDef> = Object.fromEntries(['x.horse3', 'x.horse2', 'x.wagon', 'x.sledge', 'x.cycle1', 'x.cycle3'].map((k) => [k, COUNTERS[k]!]));
const bed = (pieces: PieceSpec[], opts: { phase?: string; dice?: number[]; terrain?: Record<string, unknown>; weather?: Record<string, unknown> } = {}) =>
  makeEngine({ board: 'u', scenario: { ...RU, ...(opts.weather ? { weather: opts.weather } : {}) } as unknown as Partial<ScenarioDef>, modules: ASL, counters, startPhase: opts.phase ?? 'MPh', pieces, ...(opts.dice ? { dice: opts.dice } : {}), ...(opts.terrain ? { terrain: opts.terrain as never } : {}) }) as { engine: Engine; state: GameState };
const checker = (engine: Engine, s: GameState) => (a: unknown) => engine.validate(s, { ...(a as object), side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const play = (engine: Engine, s: GameState, ...as: Record<string, unknown>[]) => {
  const events: GameEvent[] = [];
  for (const a of as) {
    const r = act(engine, s, a as never);
    events.push(...r.events);
    s = r.state;
    while (engine.currentDecision(s)?.owner === 'ge' && engine.currentDecision(s)?.kind === 'firstFire') {
      const p = act(engine, s, { type: 'defPass' });
      events.push(...p.events);
      s = p.state;
    }
  }
  return { state: s, events };
};
const logOf = (engine: Engine, s: GameState, events: GameEvent[]) => describeEvents(engine.env(s), events.map((e, i) => ({ ...e, seq: i + 1 })) as never).map((l) => l.text);
const far: PieceSpec = { id: 'g', def: 'ge.467', side: 'ge', hex: 'uZ10' };

describe('MP shown as a player reads them (fractions of an allotment)', () => {
  it('thirds, halves and quarters as fractions; never a float tail', () => {
    expect(mpText(7.666666666666664)).toBe('7⅔');
    expect(mpText(23.333333333333336)).toBe('23⅓');
    expect(mpText(10.333333333333334)).toBe('10⅓');
    expect(mpText(0.5)).toBe('½');
    expect(mpText(6)).toBe('6');
    expect(mpText(1.75)).toBe('1¾');
  });
});

describe('Wagons and sledges: free start and stop, combined wagons, the card (ASLRB D12.1, D12.2, D12.5)', () => {
  const w = (id: string, def = 'x.wagon'): PieceSpec => ({ id, def, side: 'ru', hex: 'uK5', tags: { vca: 0, ca: 0 } });
  it('the start costs nothing: the wheel says so, and the log does not say 1 MP', () => {
    const { engine, state } = bed([w('w1'), far]);
    expect(freeStart(engine.env(state), 'w1')).toBe(true);
    const { state: s, events } = play(engine, state, { type: 'vmove.start', vehicle: 'w1' });
    expect(moveState(engine.env(s))!.spent['w1'] ?? 0).toBe(0);
    const log = logOf(engine, s, events).join('\n');
    expect(log).toMatch(/starts \(no MP\)/);
    expect(log).not.toMatch(/1 MP/);
  });
  it('the wheel\'s start texts at the MPh start say "free" for a wagon and a sledge, never "1 MP"; their panel says MF', () => {
    const { engine, state } = bed([w('w1'), w('s1', 'x.sledge'), { id: 'm', def: 'x.cycle1', side: 'ru', hex: 'uK6', tags: { vca: 0, ca: 0 } }, far]);
    const env = engine.env(state);
    for (const id of ['w1', 's1']) {
      const texts = Object.values(vehicleStartTexts(env, id));
      expect(texts.every((x) => !/1 MP/.test(x)), `${id}: ${texts.join(' | ')}`).toBe(true);
      expect(vehicleStartTexts(env, id)).toMatchObject({ start: 'Start (free)', startLower: 'start (free)', reverse: 'start in Reverse (free)' });
      expect(vehicleStartTexts(env, id).stayPutHint).toMatch(/then start \(free\)/);
      expect(movesByMf(env, id)).toBe(true);
    }
    // A motorcycle pays its start MP and moves by MP (D15.4).
    expect(movesByMf(env, 'm')).toBe(false);
    expect(vehicleStartTexts(env, 'm').start).toBe(freeStart(env, 'm') ? 'Start (free)' : 'Start (1 MP)');
  });
  it('a wagon turns by MF: the log, the hull ring note and the entry chooser say MF (ASLRB D12.1)', async () => {
    const { engine, state } = bed([w('w1'), far]);
    const { state: s, events } = play(engine, state, { type: 'vmove.start', vehicle: 'w1' }, { type: 'vmove.turn', vca: 1 });
    const log = logOf(engine, s, events).join('\n');
    expect(log).toMatch(/turns 1 hexspine \(1 MF\)/);
    expect(log).not.toMatch(/\d MP\b/);
    const { t } = await import('../src/i18n');
    expect(t('screen.entryMp.optionMf', { hex: 'K6', cost: mpText(1.5) })).toBe('K6 (min. 1½ MF)');
    expect(t('screen.vehicleMove.hullNoteMf')).toMatch(/^1 MF per hexspine/);
  });
  it('combining and splitting each write a line citing D12.2; the card names the other wagon', () => {
    const { engine, state } = bed([w('w1'), w('w2'), far]);
    const c = play(engine, state, { type: 'wagon.combine', lead: 'w1', second: 'w2' });
    expect(logOf(engine, c.state, c.events).join('\n')).toMatch(/are combined: .*\(D12\.2\)/);
    const env = engine.env(c.state);
    const sheet = vehicleSheet(env, c.state.pieces['w1']!, COUNTERS['x.wagon'] as VehicleDef);
    const move = sheet.find(([k]) => /Move/i.test(k))![1];
    expect(move).toMatch(/Horse Drawn/);
    expect(move).toMatch(/MF/);
    expect(move).toMatch(/combined with .*D12\.2/);
    expect(move).not.toMatch(/Armored Car/);
    expect(sheet.find(([k]) => /Crew/i.test(k))![1]).toMatch(/no crew/);
    const sp = play(engine, c.state, { type: 'wagon.split', lead: 'w1' });
    expect(logOf(engine, sp.state, sp.events).join('\n')).toMatch(/no longer combined \(D12\.2\)/);
  });
  it('a sledge card says sledge, with no crew Morale', () => {
    const { engine, state } = bed([w('s1', 'x.sledge'), far]);
    const sheet = vehicleSheet(engine.env(state), state.pieces['s1']!, COUNTERS['x.sledge'] as VehicleDef);
    expect(sheet.find(([k]) => /Move/i.test(k))![1]).toMatch(/sledge/);
    expect(sheet.map(([, v]) => v).join(' ')).not.toMatch(/morale/i);
  });
});

describe('Motorcycles on the wheel and the card (ASLRB D15.1, D15.4, D15.41)', () => {
  const pieces: PieceSpec[] = [
    { id: 'c1', def: 'x.cycle1', side: 'ru', hex: 'uK5', tags: { vca: 0 } },
    { id: 'c3', def: 'x.cycle3', side: 'ru', hex: 'uK5', tags: { vca: 0 } },
    { id: 'sq', def: 'ru.447', side: 'ru', hex: 'uK5' },
    far,
  ];
  it('two counters in one hex read apart by their size', () => {
    const { engine, state } = bed(pieces);
    const s = play(engine, state, { type: 'move.start', units: ['sq'] }).state;
    const mounts = mountCycleEntries(engine.env(s), 'uK5', 'ru', checker(engine, s)).map((e) => e.label);
    expect(new Set(mounts).size).toBe(2);
    expect(mounts.join(' ')).toMatch(/single machine/);
    expect(mounts.join(' ')).toMatch(/squad/);
    const pushes = pushCycleEntries(engine.env(s), 'uK5', 'ru', checker(engine, s)).map((e) => e.label);
    expect(new Set(pushes).size).toBe(2);
  });
  it('a riderless motorcycle may not stay put as a moving vehicle; its card says Motorcycle, no crew', () => {
    const { engine, state } = bed(pieces);
    expect(checker(engine, state)({ type: 'vmove.begin', vehicle: 'c3' })).toMatch(/no Inherent Driver.*D15\.4/);
    const sheet = vehicleSheet(engine.env(state), state.pieces['c3']!, COUNTERS['x.cycle3'] as VehicleDef);
    expect(sheet.find(([k]) => /Move/i.test(k))![1]).toMatch(/Motorcycle/);
    expect(sheet.find(([k]) => /Crew/i.test(k))![1]).toMatch(/D15\.4/);
  });
  it('the moving motorcycle shows its Riders\' basic MF left; an Infantry move shows none', () => {
    const { engine, state } = bed(pieces);
    let s = play(engine, state, { type: 'move.start', units: ['sq'] }).state;
    expect(cycleBasicMfLine(engine.env(s), moveState(engine.env(s))!)).toBeNull();
    s = play(engine, s, { type: 'move.mountCycle', cycle: 'c3' }).state;
    if (!moveState(engine.env(s))?.vehicle) s = play(engine, s, { type: 'vmove.start', vehicle: 'c3' }).state;
    const ms = moveState(engine.env(s))!;
    expect(cycleBasicMfLine(engine.env(s), ms)).toMatch(/^[0-4] of 4: each 7 MP spent uses one \(D15\.41\)/);
  });
});

describe('Cavalry log and card (ASLRB A13.36, A13.511, A13.6, A13.7, A4.44)', () => {
  it('the Charge is declared in the log, and its attack is called the Charge', () => {
    const { engine, state } = bed([
      { id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ8' },
      { id: 's', def: 'ru.447', side: 'ru', hex: 'uQ8', tags: { [CAV_HORSE]: 'h' } },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uQ4' },
    ], { dice: Array(200).fill(6) });
    let r = play(engine, state, { type: 'move.start', units: ['s'] }, { type: 'cav.charge', target: 'uQ4', gallop: true });
    const events = [...r.events];
    for (const to of ['uQ7', 'uQ6', 'uQ5', 'uQ4']) {
      r = play(engine, r.state, { type: 'move.step', to });
      events.push(...r.events);
      // The German's mandatory TPBF on entry (A8.312).
      for (;;) {
        const d = engine.currentDecision(r.state);
        if (d?.owner !== 'ge') break;
        const a = engine.legalActions(r.state, 'ge').find((x) => x.type === 'tpbf.fire' || x.type === 'defPass');
        if (!a) break;
        r = play(engine, r.state, a as never);
        events.push(...r.events);
      }
    }
    const log = logOf(engine, r.state, events).join('\n');
    expect(log).toMatch(/4-4-7 declares a Charge against .*Q4 \(A13\.6\)/);
    expect(log).toMatch(/Charge attack \(A13\.6\)/);
    // The card: Charged, and Galloping by its Horse.
    const labels = statusOf(engine.env(r.state), r.state.pieces['s']!).map((x) => x.label).join(' | ');
    expect(labels).toMatch(/Charged: no attack in the AFPh \(A13\.61\)/);
    expect(labels).toMatch(/Galloping/);
  });
  it('a Horse Reduced keeps its name on the lines before it; a captured Horse is named as the side it was taken from', () => {
    const { engine, state } = bed([{ id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ8' }, far]);
    const env = engine.env(state);
    const ev = (type: string, payload: Record<string, unknown>, seq: number) => ({ seq, type, payload });
    const lines = describeEvents(env, [
      ev('asl.cav.horseSplit', { horse: 'h' }, 1),
      ev('piece.replaced', { id: 'h', defId: 'x.horse2', from: 'x.horse3', reason: 'cr' }, 2),
    ] as never).map((l) => l.text);
    expect(lines[0]).toMatch(/squad Horse/);
    expect(lines[1]).toMatch(/Casualty Reduction: .*squad Horse becomes .*HS Horse/);
    // Captured by the Germans (the state now has it German): the capture line names it Russian.
    const taken = { ...state, pieces: { ...state.pieces, h: { ...state.pieces['h']!, side: 'ge' } } };
    const cap = describeEvents(engine.env(taken), [ev('sk1.sw.owner', { id: 'h', side: 'ge', from: 'ru' }, 1), ev('asl.cav.capture', { unit: 'g', horse: 'h', dr: 3, captured: true, phase: 'MPh' }, 2)] as never).map((l) => l.text).join('\n');
    expect(cap).toMatch(/captures Russian/);
  });
  it('a PTC on Cavalry says Cavalry takes none, not "already pinned or broken" (A13.52)', () => {
    const { engine, state } = bed([
      { id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ8' },
      { id: 's', def: 'ru.447', side: 'ru', hex: 'uQ8', tags: { [CAV_HORSE]: 'h' } },
      far,
    ]);
    const events = [
      { type: 'sk1.fire.result', payload: { unit: 's', result: { kind: 'PTC' }, finalDr: 9 } },
      { type: 'test.settled', payload: {} },
    ] as unknown as GameEvent[];
    const log = logOf(engine, state, events).join('\n');
    expect(log).toMatch(/Cavalry takes no PTC \(ASLRB A13\.52\)/);
    expect(log).not.toMatch(/already pinned or broken/);
  });
  it('a led Horse eliminated by the stack leading it is a line of its own, not part of the last shot', () => {
    const { engine, state } = bed([{ id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ8' }, far]);
    const out = describeEvents(engine.env(state), [{ seq: 1, type: 'piece.eliminated', payload: { id: 'h', reason: 'eliminated by the unit leading it (ASLRB A13.7)' } }] as never);
    expect(out[0]!.text).toMatch(/^✖ .*eliminated by the unit leading it \(A13\.7\)/);
    expect(out[0]!.kind).toBe('move');
  });
  it('the card of a Galloping Horse says so', () => {
    const { engine, state } = bed([{ id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ8', tags: { [CAV_GALLOP]: 8 } }, { id: 's', def: 'ru.447', side: 'ru', hex: 'uQ8', tags: { [CAV_HORSE]: 'h', [CHARGED]: true } }, far]);
    expect(statusOf(engine.env(state), state.pieces['h']!).map((x) => x.label).join(' ')).toMatch(/Galloping/);
  });
});

describe('Cavalry in a building hex and in Bypass (ASLRB A4.3, A4.32, A13.3, D.2)', () => {
  const terrain = { uQ8: { terrain: 'open' }, uQ7: { terrain: 'building-wood', buildingId: 'b1' } };
  const pieces: PieceSpec[] = [
    { id: 'h', def: 'x.horse3', side: 'ru', hex: 'uQ8' },
    { id: 's', def: 'ru.447', side: 'ru', hex: 'uQ8', tags: { [CAV_HORSE]: 'h' } },
    far,
  ];
  it('the building entry is refused with the reason, not an MF count of Infinity', () => {
    const { engine, state } = bed(pieces, { terrain });
    const s = play(engine, state, { type: 'move.start', units: ['s'] }).state;
    const why = checker(engine, s)({ type: 'move.step', to: 'uQ7' });
    expect(why).toMatch(/Cavalry may not enter .*A13\.3, D\.2/);
    expect(why).not.toMatch(/Infinity/);
  });
  it('in Bypass: no "Must leave" (Cavalry may end there), no stairs entries for the Bypass steps', () => {
    const { engine, state } = bed(pieces, { terrain });
    let s = play(engine, state, { type: 'move.start', units: ['s'] }).state;
    const by = engine.legalActions(s, 'ru').find((a) => a.type === 'move.step' && (a as { bypass?: unknown }).bypass);
    expect(by).toBeDefined();
    s = play(engine, s, by as never).state;
    const ms = moveState(engine.env(s))!;
    expect(bypassLeaveLine(engine.env(s), ms, engine.legalActions(s, 'ru') as never, (h) => h)).toBeNull();
    expect(stairsSteps(engine.legalActions(s, 'ru') as never, ms.hex!, () => false, ms.sub)).toEqual([]);
  });
});

describe('Log wording: one unit takes the singular verb, the cause of a Horse change is named (ASLRB A13.32, A13.6, D16.8)', () => {
  const synth = (engine: Engine, s: GameState, ...events: { type: string; payload: Record<string, unknown> }[]) =>
    describeEvents(engine.env(s), events.map((e, i) => ({ ...e, seq: i + 1 })) as never).map((l) => l.text.trim());
  it('one unit staying offboard "stays"; one unit Charging "Charges"; a leader alone makes no Charge attack', () => {
    const { engine, state } = bed([{ id: 's', def: 'ru.447', side: 'ru', hex: 'uK5' }, { id: 't', def: 'ru.447', side: 'ru', hex: 'uK5' }, { id: 'l', def: 'ru.L91', side: 'ru', hex: 'uK5' }, far]);
    expect(synth(engine, state, { type: 'asl.amphibian.heldOffboard', payload: { pieces: ['s'] } })[0]).toMatch(/4-4-7 stays offboard/);
    expect(synth(engine, state, { type: 'asl.amphibian.heldOffboard', payload: { pieces: ['s', 't'] } })[0]).toMatch(/ stay offboard/);
    expect(synth(engine, state, { type: 'asl.cav.charge.attack', payload: { units: ['s'], target: 'uK4', attacked: true } })[0]).toMatch(/4-4-7 Charges K4 \(A13\.6\)/);
    expect(synth(engine, state, { type: 'asl.cav.charge.attack', payload: { units: ['l'], target: 'uK4', attacked: false, noFp: true } })[0]).toMatch(/no attack: a leader has no FP/);
  });
  it('a squad Horse split by its Deploying squad is named as the squad Horse it was, with the cause', () => {
    const { engine, state } = bed([{ id: 'h', def: 'x.horse2', side: 'ru', hex: 'uK5' }, far]);
    const [line] = synth(engine, state, { type: 'asl.cav.horseSplit', payload: { horse: 'h', from: 'x.horse3', into: ['h', 'h2'], kind: 'deploy' } });
    expect(line).toMatch(/becomes two HS Horses, one for each HS of the Deployed squad \(A13\.32\)/);
    expect(line).not.toMatch(/HS Horse becomes/);
  });
});
