import { describe, expect, it } from 'vitest';
import type { GameEvent, RuleModule } from '@asl/engine';
import { aslCoreModules, entrenchHexIllegal, extremeWinterState, moveState, piecesModule, turnModule, weatherEc, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Extreme Winter (ASLRB E3.74) by SSR: EC "Snow"; E3.741 B#/X# -2 for non-Finnish Axis before 4/42, -1 for Russians before
 * 4/41 [EXC: DC]; E3.742 an Original Rally DR of 11 outside a building/pillbox Casualty Reduces those units; E3.743 no
 * foxholes dug; E3.744 a pre-4/42 non-Finnish Axis Scenario Defender's onboard, not-in-Motion motorized vehicles each make a
 * dr before their first Start MP: on a 6 Immobilized.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const OPEN: Record<string, HexTerrainSpec> = { yN3: { terrain: 'open' }, yN4: { terrain: 'open' }, yN5: { terrain: 'open' }, yN6: { terrain: 'building-stone' } };
const FORCES = [
  { id: 'ge-def', side: 'ge', units: [], setup: { kind: 'hexes', hexes: ['yN4'] } },
  { id: 'am-in', side: 'am', units: [], setup: { kind: 'enter', turn: 1, edge: 'N' } },
];

function game(pieces: PieceSpec[], o: { date?: string; extreme?: boolean; startPhase?: string; dice?: number[]; attacker?: string } = {}) {
  return makeEngine({
    pieces,
    terrain: OPEN,
    modules: ASL,
    startPhase: o.startPhase ?? 'MPh',
    ...(o.dice ? { dice: o.dice } : {}),
    scenario: {
      date: o.date ?? '15 January 1942',
      month: { January: 1, April: 4, May: 5 }[(o.date ?? 'January').split(' ')[1] ?? 'January'] ?? 1,
      firstSide: o.attacker ?? 'am',
      forces: FORCES as never,
      sides: [
        { side: 'am', name: 'Russian', nationality: 'ru', elr: 3 },
        { side: 'ge', name: 'German', nationality: 'ge', elr: 2 },
      ],
      ssr: o.extreme === false ? [] : [{ module: 'extreme-winter', text: 'Extreme Winter' }],
      weather: { ground: 'snow', wind: { from: 'W', force: 'calm' } } as never,
    } as never,
  });
}

describe('E3.741: B#/X#', () => {
  it('a German LMG in January 1942 breaks down two lower; not in May 1942, nor without the SSR; a DC is never lowered', () => {
    const b = (o: { date?: string; extreme?: boolean }, sw = 'lmg') => {
      const { engine, state } = game([{ id: 's', def: 'ge.467', side: 'ge', hex: 'yN4' }, { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 's' }, { id: 'dc', def: 'ge.DC', side: 'ge', heldBy: 's' }], o);
      return engine.env(state).query('sw.breakdown', { sw, user: 's' }, 12);
    };
    const printed = b({ extreme: false });
    expect(b({})).toBe(printed! - 2);
    expect(b({ date: '15 May 1942' })).toBe(printed);
    expect(b({}, 'dc')).toBe(b({ extreme: false }, 'dc'));
  });
  it('EC are Snow', () => {
    const { engine, state } = game([]);
    expect(weatherEc(engine.env(state))).toBe('snow');
  });
});

describe('E3.742, E3.743: Fate and Entrenching', () => {
  it('an Original Rally DR of 11 in the open Casualty Reduces a German squad; not in a building', () => {
    const rally = (hex: string) => {
      const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex, tags: { broken: true } }, { id: 'r', def: 'am.666', side: 'am', hex: 'yA10' }], { startPhase: 'RPh', attacker: 'ge' });
      engine.forceDice(5, 6);
      return act(engine, state, { type: 'rally.selfRally', unit: 'g' });
    };
    const open = rally('yN4');
    expect(open.events.some((e: GameEvent) => e.type === 'sk1.casualtyReduced')).toBe(true);
    expect(open.state.pieces['g']?.defId === 'ge.467' && open.state.pieces['g']?.loc.kind === 'hex').toBe(false);
    const inside = rally('yN6');
    expect(inside.events.some((e: GameEvent) => e.type === 'sk1.casualtyReduced')).toBe(false);
  });
  it('no foxholes may be dug', () => {
    const { engine, state } = game([]);
    expect(entrenchHexIllegal(engine.env(state), 'yN4')).toMatch(/E3\.743/);
    const clear = game([], { extreme: false });
    expect(entrenchHexIllegal(clear.engine.env(clear.state), 'yN4')).toBeNull();
  });
});

describe('E3.744: Axis vehicles', () => {
  it('the Defender halftrack makes its dr before its first Start: on a 6 Immobilized, its move over; the record goes', () => {
    const { engine, state } = game([{ id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'yN4', tags: { vca: 3, ca: 3 } }, { id: 'r', def: 'am.666', side: 'am', hex: 'yA10' }]);
    let s = playTo(engine, state, 'ge', 'MPh');
    expect(extremeWinterState(engine.env(s))?.vehicles).toEqual(['ht']);
    engine.forceDice(6);
    const t = act(engine, s, { type: 'vmove.start', vehicle: 'ht' });
    s = t.state;
    expect(t.events.find((e) => e.type === 'asl.extremeWinter.immob')?.payload).toMatchObject({ vehicle: 'ht', dr: 6, immobilized: true });
    expect(s.pieces['ht']!.tags['immob']).toBe(true);
    expect(s.pieces['ht']!.loc).toEqual({ kind: 'hex', hex: 'yN4' });
    expect(extremeWinterState(engine.env(s))).toBeNull();
  });
  it('on a 1-5 it moves on, and never rolls again', () => {
    const { engine, state } = game([{ id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'yN4', tags: { vca: 3, ca: 3 } }, { id: 'r', def: 'am.666', side: 'am', hex: 'yA10' }]);
    let s = playTo(engine, state, 'ge', 'MPh');
    engine.forceDice(1);
    s = act(engine, s, { type: 'vmove.start', vehicle: 'ht' }).state;
    expect(s.pieces['ht']!.tags['immob']).toBeUndefined();
    expect(moveState(engine.env(s))?.vehicle?.started).toBe(true);
    expect(extremeWinterState(engine.env(s))).toBeNull();
  });
  it('none for a vehicle after March 1942', () => {
    const { engine, state } = game([{ id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'yN4', tags: { vca: 3, ca: 3 } }, { id: 'r', def: 'am.666', side: 'am', hex: 'yA10' }], { date: '15 April 1942' });
    const s = playTo(engine, state, 'ge', 'MPh');
    expect(extremeWinterState(engine.env(s))).toBeNull();
  });
});
