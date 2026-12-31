import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { CAV_BYPASS, CAV_HORSE, CAV_LEAD, HORSE_MOVED, aslCoreModules, moveState, piecesModule, turnModule, type CounterDef, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { bypassCorners, bypassTargets } from '../../src/asl/bypass';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Horses apart from their Riders (ASLRB A13.32, A13.7, D.2). Board u: Open Ground in column A and B5, a stone building at
 * B4; the real board's wooden building R3 for Bypass. A German squad far off.
 */
const MAP: Record<string, HexTerrainSpec> = {
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`uA${i + 1}`, { terrain: 'open' }])),
  uB4: { terrain: 'building-stone', buildingId: 'b1' },
  uB5: { terrain: 'open' },
  uR3: { terrain: 'building-wood' },
};
const COUNTERS: Record<string, CounterDef> = {
  'x.horse1': { id: 'x.horse1', nationality: 'x', kind: 'horse', size: 1, mf: 12 } as CounterDef,
  'x.horse2': { id: 'x.horse2', nationality: 'x', kind: 'horse', size: 2, mf: 12 } as CounterDef,
  'x.horse3': { id: 'x.horse3', nationality: 'x', kind: 'horse', size: 3, mf: 12 } as CounterDef,
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_FIRST: Partial<ScenarioDef> = { firstSide: 'ru', date: 'August 1941', month: 8, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const far: PieceSpec = { id: 'g', def: 'ge.467', side: 'ge', hex: 'uZ10' };
const horse = (id: string, size: 1 | 2 | 3, hex = 'uB5', side = 'ru'): PieceSpec => ({ id, def: `x.horse${size}`, side, hex });
const unit = (id: string, def: string, h: string | null, hex = 'uB5'): PieceSpec => ({ id, def, side: 'ru', hex, tags: h ? { [CAV_HORSE]: h } : {} });
const game = (pieces: PieceSpec[], opts: { dice?: number[]; phase?: string } = {}) =>
  makeEngine({ board: 'u', terrain: MAP, scenario: RU_FIRST, modules: ASL, counters: COUNTERS, startPhase: opts.phase ?? 'MPh', pieces: [...pieces, far], ...(opts.dice ? { dice: opts.dice } : {}) }) as { engine: Engine; state: GameState };
type A = Omit<Action, 'decisionId' | 'side'> & Record<string, unknown>;
const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.owner === 'ge' && engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
function run(engine: Engine, s: GameState, ...as: A[]): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const a of as) {
    const t = act(engine, s, a);
    events.push(...t.events);
    s = pass(engine, t.state);
  }
  return { state: s, events };
}
const why = (engine: Engine, s: GameState, a: A) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as Action);
const legal = (engine: Engine, s: GameState, type: string) => engine.legalActions(s, engine.currentDecision(s)!.owner).filter((a) => a.type === type);
const hexOf = (s: GameState, id: string) => (s.pieces[id]!.loc.kind === 'hex' ? (s.pieces[id]!.loc as { hex: string }).hex : s.pieces[id]!.loc.kind);

describe('A13.7 leading horses', () => {
  it('a HS leads Horse counters up to triple its size; they go with it at no MF cost, never into a building; the lead ends with the move', () => {
    const { engine, state } = game([unit('hs', 'ru.247', null), horse('h3', 3), horse('h2', 2), horse('h1', 1)]);
    let s = run(engine, state, { type: 'move.start', units: ['hs'] }).state;
    expect(legal(engine, s, 'cav.lead').map((a) => (a['horses'] as string[]).join(','))).toEqual(expect.arrayContaining(['h3', 'h2', 'h1']));
    // A HS (2) leads 6 SMC-horses: a squad Horse (4) and a HS Horse (2), then no SMC Horse more.
    s = run(engine, s, { type: 'cav.lead', horses: ['h3', 'h2'] }).state;
    expect(why(engine, s, { type: 'cav.lead', horses: ['h1'] })).toMatch(/triple their size: 6 SMC-horses, not 7/);
    expect(s.ext[CAV_LEAD]).toEqual({ horses: ['h2', 'h3'] });
    // No building (A13.7: terrain prohibited to Cavalry); Open Ground at the Infantry rate, no extra MF.
    expect(why(engine, s, { type: 'move.step', to: 'uB4' })).toMatch(/prohibited to Cavalry, except by Bypass \(ASLRB A13\.7\)/);
    expect(legal(engine, s, 'move.step').some((a) => a['to'] === 'uB4' && !a['bypass'])).toBe(false);
    s = run(engine, s, { type: 'move.step', to: 'uA5' }).state;
    expect(moveState(engine.env(s))!.spent['hs']).toBe(1);
    expect([hexOf(s, 'h3'), hexOf(s, 'h2'), hexOf(s, 'h1')]).toEqual(['uA5', 'uA5', 'uB5']);
    // A led horse moved this MPh: no mounting it in this MPh (A13.31).
    expect(why(engine, s, { type: 'cav.mount', units: ['hs'], horse: 'h2' })).toMatch(/moved this MPh/);
    s = run(engine, s, { type: 'move.end' }).state;
    expect(s.ext[CAV_LEAD]).toBeUndefined();
    // Next Russian MPh: no lead, no "moved" record; the HS mounts its HS Horse and rides off.
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.pieces['h2']!.tags[HORSE_MOVED]).toBeUndefined();
    s = run(engine, s, { type: 'move.start', units: ['hs'] }, { type: 'cav.mount', units: ['hs'], horse: 'h2' }, { type: 'move.step', to: 'uA6' }).state;
    expect(hexOf(s, 'h2')).toBe('uA6');
    expect(hexOf(s, 'h3')).toBe('uA5');
  });

  it('a led Horse may be eliminated like a SW; a broken stack leads none', () => {
    const { engine, state } = game([unit('s', 'ru.447', null), horse('h1', 1)]);
    let s = run(engine, state, { type: 'move.start', units: ['s'] }, { type: 'cav.lead', horses: ['h1'] }).state;
    expect(legal(engine, s, 'cav.killHorse').map((a) => a['horse'])).toEqual(['h1']);
    s = run(engine, s, { type: 'cav.killHorse', horse: 'h1' }).state;
    expect(s.pieces['h1']!.loc.kind).toBe('eliminated');
    expect(s.ext[CAV_LEAD]).toBeUndefined();
    expect(why(engine, s, { type: 'cav.killHorse', horse: 'h1' })).toMatch(/leads is eliminated/);
  });
});

describe('A13.32 splitting and Recombining Horse counters', () => {
  it('a HS mounting a squad Horse splits it into two HS Horses; a SMC on an empty larger Horse creates a SMC Horse', () => {
    const { engine, state } = game([unit('hs', 'ru.247', null), horse('h3', 3), unit('l', 'ru.L81', null, 'uA1'), horse('h2', 2, 'uA1')]);
    let s = run(engine, state, { type: 'move.start', units: ['hs'] }, { type: 'cav.mount', units: ['hs'], horse: 'h3' }).state;
    expect(s.pieces['h3']!.defId).toBe('x.horse2');
    expect(s.pieces['h3.h']).toMatchObject({ defId: 'x.horse2', side: 'ru', loc: { kind: 'hex', hex: 'uB5' } });
    expect(s.pieces['hs']!.tags[CAV_HORSE]).toBe('h3');
    s = run(engine, s, { type: 'move.end' }, { type: 'move.start', units: ['l'] }, { type: 'cav.mount', units: ['l'], horse: 'h2' }).state;
    expect(s.pieces['h2']!.defId).toBe('x.horse2');
    expect(s.pieces['h2.s']!.defId).toBe('x.horse1');
    expect(s.pieces['l']!.tags[CAV_HORSE]).toBe('h2.s');
  });

  it('a Cavalry SMC creates a SMC Horse from its squad Horse and moves apart; a SMC joining a full squad Horse creates none', () => {
    const { engine, state } = game([horse('h3', 3), unit('s', 'ru.447', 'h3'), unit('l', 'ru.L91', 'h3'), unit('l2', 'ru.L81', null)]);
    expect(why(engine, state, { type: 'move.start', units: ['s'] })).toMatch(/Riders of one Horse counter move together/);
    let s = run(engine, state, { type: 'cav.smcHorse', unit: 'l' }).state;
    expect(s.pieces['h3.s']!.defId).toBe('x.horse1');
    expect(s.pieces['l']!.tags[CAV_HORSE]).toBe('h3.s');
    expect(why(engine, s, { type: 'move.start', units: ['s'] })).toBeNull();
    s = run(engine, s, { type: 'move.start', units: ['l'] }, { type: 'move.step', to: 'uA5' }, { type: 'move.end' }).state;
    expect(hexOf(s, 'h3.s')).toBe('uA5');
    expect(hexOf(s, 'h3')).toBe('uB5');
    // The squad Horse carries its squad: a SMC mounting it rides it.
    s = run(engine, s, { type: 'move.start', units: ['l2'] }, { type: 'cav.mount', units: ['l2'], horse: 'h3' }).state;
    expect(s.pieces['l2']!.tags[CAV_HORSE]).toBe('h3');
    expect(Object.keys(s.pieces).filter((id) => id.startsWith('h3.')).sort()).toEqual(['h3.s']);
  });

  it('a squad Horse carrying two HS splits; a HS Horse carrying a squad takes back the spare HS Horse; two unmounted HS Horses Recombine', () => {
    const { engine, state } = game([horse('h3', 3), unit('a', 'ru.247', 'h3'), unit('b', 'ru.247', 'h3'), horse('x2', 2, 'uA1'), unit('sq', 'ru.447', 'x2', 'uA1'), horse('y2', 2, 'uA1'), horse('p', 2, 'uA3'), horse('q', 2, 'uA3'), unit('w', 'ru.L81', null, 'uA3')]);
    // Any action settles the Horse counters (here the start of a move elsewhere).
    let s = run(engine, state, { type: 'move.start', units: ['w'] }, { type: 'move.end' }).state;
    expect(s.pieces['h3']!.defId).toBe('x.horse2');
    expect(s.pieces['h3.h']!.defId).toBe('x.horse2');
    expect([s.pieces['a']!.tags[CAV_HORSE], s.pieces['b']!.tags[CAV_HORSE]]).toEqual(['h3', 'h3.h']);
    expect(s.pieces['x2']!.defId).toBe('x.horse3');
    expect(s.pieces['y2']!.loc.kind).toBe('eliminated');
    // Unmounted, accompanied: in the MPh between moves.
    expect(legal(engine, s, 'cav.recombineHorses').map((a) => (a['horses'] as string[]).join('+'))).toContain('p+q');
    s = run(engine, s, { type: 'cav.recombineHorses', horses: ['p', 'q'] }).state;
    expect(s.pieces['p']!.defId).toBe('x.horse3');
    expect(s.pieces['q']!.loc.kind).toBe('eliminated');
  });
});

describe('A13.7 capturing a Horse by Recovery (A4.44)', () => {
  it('in the MPh for one MF on a dr < 6; never its own side\'s Horse, never by Cavalry', () => {
    const { engine, state } = game([unit('s', 'ru.447', null), horse('gh', 1, 'uB5', 'ge'), horse('own', 1), horse('c3', 3, 'uA1'), unit('c', 'ru.447', 'c3', 'uA1'), horse('gh2', 1, 'uA1', 'ge')], { dice: [3] });
    let s = run(engine, state, { type: 'move.start', units: ['c'] }).state;
    expect(why(engine, s, { type: 'cav.capture', unit: 'c', horse: 'gh2' })).toMatch(/Cavalry does not Recover/);
    s = run(engine, s, { type: 'move.end' }, { type: 'move.start', units: ['s'] }).state;
    expect(why(engine, s, { type: 'cav.capture', unit: 's', horse: 'own' })).toMatch(/needs no Recovery/);
    expect(legal(engine, s, 'cav.capture').map((a) => a['horse'])).toEqual(['gh']);
    s = run(engine, s, { type: 'cav.capture', unit: 's', horse: 'gh' }).state;
    expect(s.pieces['gh']!.side).toBe('ru');
    expect(moveState(engine.env(s))!.spent['s']).toBe(1);
    // Now the Russians' Horse: it is led like any other.
    expect(why(engine, s, { type: 'cav.lead', horses: ['gh'] })).toBeNull();
  });

  it('in the RPh as the unit\'s sole action; a failed attempt is not repeated', () => {
    const { engine, state } = game([unit('s', 'ru.447', null), horse('gh', 1, 'uB5', 'ge')], { phase: 'RPh', dice: Array(10).fill(6) });
    const t = act(engine, state, { type: 'cav.capture', unit: 's', horse: 'gh' });
    expect(t.events.find((e) => e.type === 'asl.cav.capture')?.payload).toMatchObject({ dr: 6, captured: false, phase: 'RPh' });
    let s = t.state;
    expect(s.pieces['gh']!.side).toBe('ge');
    expect(why(engine, s, { type: 'cav.capture', unit: 's', horse: 'gh' })).toMatch(/One attempt|already acted/);
  });
});

describe('D.2 Cavalry ends its move in Bypass, straddling the hexside', () => {
  it('stays in Bypass of a building, is a Bypass target there, may not enter the building, and starts its next move there', () => {
    const { engine, state } = game([horse('h', 3, 'uQ4'), unit('s', 'ru.447', 'h', 'uQ4')]);
    let s = run(engine, state, { type: 'move.start', units: ['s'] }, { type: 'move.step', to: 'uR3', bypass: ['uR4'] }).state;
    expect(why(engine, s, { type: 'move.step', to: 'uR3' })).toMatch(/only by Bypass/);
    expect(why(engine, s, { type: 'move.end' })).toBeNull();
    s = run(engine, s, { type: 'move.end' }).state;
    expect(JSON.parse(String(s.pieces['s']!.tags[CAV_BYPASS]))).toMatchObject({ hex: 'uR3' });
    expect(s.pieces['h']!.tags[CAV_BYPASS]).toBe(s.pieces['s']!.tags[CAV_BYPASS]);
    expect([...bypassTargets(engine.env(s), 'uR3').keys()].sort()).toEqual(['h', 's']);
    // Fire at it traces to the corners of the hexside it went along (A4.34).
    expect(bypassCorners(engine.env(s), 'uR3').length).toBe(2);
    // The next Russian MPh: the move starts in that Bypass, and leaving the hex ends it.
    s = playTo(engine, s, 'ru', 'MPh');
    expect(s.pieces['s']!.tags[CAV_BYPASS]).toBeDefined();
    s = run(engine, s, { type: 'move.start', units: ['s'] }).state;
    expect(moveState(engine.env(s))!.bypass?.hex).toBe('uR3');
    const out = legal(engine, s, 'move.step').find((a) => !a['bypass'] && a['to'] !== 'uR3')!;
    expect(out).toBeDefined();
    s = run(engine, s, out as A, { type: 'move.end' }).state;
    expect(s.pieces['s']!.tags[CAV_BYPASS]).toBeUndefined();
    expect(s.pieces['h']!.tags[CAV_BYPASS]).toBeUndefined();
  });
});

describe('A13.32, A1.31: a mounted squad Deploys', () => {
  const GE_FIRST: Partial<ScenarioDef> = { firstSide: 'ge', date: 'August 1941', month: 8, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
  const ge = (id: string, def: string, h: string | null): PieceSpec => ({ id, def, side: 'ge', hex: 'uA5', tags: h ? { [CAV_HORSE]: h } : {} });
  it('is offered under its mounted leader; the squad Horse splits into two HS Horses, one under each HS; next MPh both ride', () => {
    const { engine, state } = makeEngine({
      board: 'u', terrain: MAP, scenario: GE_FIRST, modules: ASL, counters: COUNTERS, startPhase: 'RPh', dice: [1, 1],
      pieces: [{ id: 'h', def: 'x.horse3', side: 'ge', hex: 'uA5' }, ge('sq', 'ge.467', 'h'), ge('l', 'ge.L91', 'h'), { id: 'r', def: 'ru.447', side: 'ru', hex: 'uZ10' }],
    }) as { engine: Engine; state: GameState };
    expect(legal(engine, state, 'rally.deploy').map((a) => [a['unit'], a['leader']])).toEqual([['sq', 'l']]);
    let s = run(engine, state, { type: 'rally.deploy', unit: 'sq', leader: 'l', second: [] }).state;
    const second = Object.values(s.pieces).find((p) => p.id !== 'sq' && p.defId === 'ge.247')!;
    expect(s.pieces['sq']!.defId).toBe('ge.247');
    expect(s.pieces['h']!.defId).toBe('x.horse2');
    const other = second.tags[CAV_HORSE] as string;
    expect(other).not.toBe('h');
    expect(s.pieces[other]!.defId).toBe('x.horse2');
    expect(s.pieces['sq']!.tags[CAV_HORSE]).toBe('h');
    s = playTo(engine, s, 'ge', 'MPh');
    s = run(engine, s, { type: 'move.start', units: [second.id] }, { type: 'move.step', to: 'uA6' }, { type: 'move.end' }).state;
    expect(hexOf(s, second.id)).toBe('uA6');
    expect(hexOf(s, other)).toBe('uA6');
    expect(hexOf(s, 'h')).toBe('uA5');
  });
});

describe('A11.71: Cavalry is not required to remain in Melee', () => {
  it('in its next MPh it rides out mounted; a dismounted squad there stays locked; next Player Turn it moves normally', () => {
    const mk = (pieces: PieceSpec[]) =>
      makeEngine({ board: 'u', terrain: MAP, scenario: RU_FIRST, modules: ASL, counters: COUNTERS, startPhase: 'MPh', hexMarkers: { uB5: { melee: true } } as never, pieces: [...pieces, { id: 'gm', def: 'ge.467', side: 'ge', hex: 'uB5' }, far] }) as { engine: Engine; state: GameState };
    const both = mk([horse('h', 3), unit('s', 'ru.447', 'h'), unit('f', 'ru.447', null)]);
    expect(why(both.engine, both.state, { type: 'move.start', units: ['f'] })).toMatch(/in Melee/);
    expect(why(both.engine, both.state, { type: 'move.start', units: ['s'] })).toBeNull();
    const { engine, state } = mk([horse('h', 3), unit('s', 'ru.447', 'h')]);
    let s = run(engine, state, { type: 'move.start', units: ['s'] }, { type: 'move.step', to: 'uA5' }).state;
    expect(hexOf(s, 's')).toBe('uA5');
    expect(hexOf(s, 'h')).toBe('uA5');
    expect(s.hexMarkers['uB5']?.['melee']).toBeUndefined();
    if (moveState(engine.env(s))) s = run(engine, s, { type: 'move.end' }).state;
    s = playTo(engine, s, 'ru', 'MPh');
    s = run(engine, s, { type: 'move.start', units: ['s'] }, { type: 'move.step', to: 'uA6' }).state;
    expect(hexOf(s, 's')).toBe('uA6');
  });
});
