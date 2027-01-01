import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { entryStretchAll, evaluateVictory, integrityOf, isDismantled, obaBatteries, radioOf } from '@asl/rules';
import { applyBalance, newGame, scenarioById, staticsFor } from '../../src';
import { E_B2_ROAD_ENTRY, E_B2_WEST_EDGE, E_B2_WEST_ROAD, E_B4_ROAD_ENTRY, E_LEVEL3, E_RU_ENTRY } from '../../src/scenarios/classic/asl-classic-e';
import { at, obTotals, setUp, submit, until } from './helpers';

/*
 * ASL Scenario E, Hill 621: boards 2, 4 and 3 west to east (their numbers bottom right, so the card's north is their east);
 * the Russians set up on board 3, the Germans on board 4, and reinforcements of both sides enter on single road hexes; two
 * German OBA modules (ASLRB C1), a pre-game TC, the Fifth Guards Army's Elite AFV (C8.2); the Russians need five of the
 * Level 3 hexes of board 2 at game end.
 */
const E = scenarioById('asl-classic-e')!;

describe('asl-classic-e Hill 621', () => {
  it('lays boards 2, 4 and 3 west to east; 10 turns, the Russians set up first and the Germans move first', () => {
    expect(E.boards.map((b) => [b.board, b.position, b.rotation ?? 0])).toEqual([['2', '0,0', 0], ['4', '0,1', 0], ['3', '0,2', 0]]);
    const map = staticsFor(E).map;
    expect(map.edge('E')).toContain('3Q10');
    expect(map.edge('W')).toContain('2Q1');
    expect(map.edge('N')).toEqual(expect.arrayContaining(['2GG5', '4GG5', '3GG5']));
    expect([E.turns, E.firstSide, E.month, E.ec]).toEqual([10, 'ge', 7, 'moderate']);
    expect(E.sides.map((s) => [s.side, s.elr, s.san, !!s.setupFirst])).toEqual([['ru', 4, 3, true], ['ge', 3, 4, false]]);
  });

  it('fields the card’s order of battle', () => {
    expect(obTotals(E, 'ru')).toEqual({
      'ru.447': 24, 'ru.527': 24, 'ru.L91': 1, 'ru.L80': 2, 'ru.MMG': 2, 'ru.LMG': 4, 'ru.T34M43': 6,
      'ru.628': 8, 'ru.L92': 1, 'ru.HMG50': 1, 'ru.SU152': 2, 'ru.SU122': 3, 'ru.ZIS5': 2,
    });
    expect(obTotals(E, 'ge')).toEqual({
      'ge.467': 8, 'ge.L92': 1, 'ge.L81': 1, 'ge.HMG': 2, 'ge.MMG': 2, 'ge.LMG': 3, 'ge.Radio': 2,
      'ge.228c': 4, 'ge.AT75L': 1, 'ge.AT50L': 1, 'ge.spw2511': 5, 'ge.pzivh': 4,
      'ge.838': 4, 'ge.L103': 1, 'ge.L80': 1, 'ge.pziiin': 1, 'ge.stgiiigl': 2, 'ge.spw251mg': 1, 'ge.spw2501': 1, 'ge.stuh42': 1,
      // The SPW 251/sMG's 2-4-7 HS Passenger (German Vehicle Note 58).
      'ge.247h': 1,
    });
    const turns = Object.fromEntries(E.forces.map((f) => [f.id, f.setup.kind === 'enter' ? f.setup.turn : 0]));
    expect(turns).toEqual({ ru: 0, 'ru-t2': 2, 'ru-t5': 5, ge: 0, 'ge-t1': 1, 'ge-t2': 2, 'ge-t4': 4, 'ge-t5': 5, 'ge-t8': 8 });
  });

  it('entry hexes: road hexes of the edges the card names, and the whole west edge of board 2 for the StuH', () => {
    expect(E_RU_ENTRY).toEqual(['3Q10', '3Y10']);
    expect([...E_B2_WEST_ROAD].sort()).toEqual(['2I1', '2Q1', '2W1', '2Y1']);
    expect([...E_B2_ROAD_ENTRY].sort()).toEqual(['2A5', '2A6', '2GG5', '2GG6', '2I1', '2Q1', '2W1', '2Y1']);
    expect([...E_B4_ROAD_ENTRY].sort()).toEqual(['4A5', '4A6', '4GG5', '4GG6']);
    expect(E_B2_WEST_EDGE).toHaveLength(33);
    // One pick per group, made in its entry turn's RPh (the "any single road hex" of the OB).
    const picks = E.ssr.filter((r) => r.module === 'entry-stretch').map((r) => (r.params as { forces: string[]; when: string }));
    expect(picks.map((p) => [p.forces[0], p.when])).toEqual([['ru-t2', 'entry'], ['ru-t5', 'entry'], ['ge-t1', 'entry'], ['ge-t2', 'entry'], ['ge-t4', 'entry'], ['ge-t5', 'entry']]);
  });

  it('SSR 3 and 4: two German modules, each on its own radio (the initial one, then the Turn 4 one)', () => {
    const { engine, state } = newGame(E, 'e-oba');
    const env = engine.env(state);
    const [m80, m100] = obaBatteries(env, 'ge');
    expect([m80!.caliber, m80!.battalionMortar, m100!.caliber]).toEqual([80, true, 100]);
    const force = (id: string | undefined) => (id ? E.forces[state.pieces[state.pieces[id]!.loc.kind === 'held' ? (state.pieces[id]!.loc as { by: string }).by : id]!.tags['force'] as number]!.id : null);
    expect(force(radioOf(env, m80!)?.id)).toBe('ge');
    expect(force(radioOf(env, m100!)?.id)).toBe('ge-t4');
    expect(entryStretchAll(env)).toHaveLength(6);
  });

  it('the dm .50 HMG and the German dm HMG/MMG start dismantled; the other weapons do not', () => {
    const { state } = newGame(E, 'e-dm');
    const dm = (def: string, force: string) =>
      Object.values(state.pieces)
        .filter((p) => p.defId === def && E.forces[(p.loc.kind === 'held' ? state.pieces[p.loc.by]! : p).tags['force'] as number]!.id === force)
        .map((p) => isDismantled(p));
    expect(dm('ru.HMG50', 'ru-t5')).toEqual([true]);
    expect(dm('ge.HMG', 'ge-t4')).toEqual([true]);
    expect(dm('ge.MMG', 'ge-t4')).toEqual([true]);
    expect(dm('ge.HMG', 'ge')).toEqual([false]);
    expect(dm('ge.MMG', 'ge')).toEqual([false]);
  });

  it('the Fifth Guards Army’s AFV are Elite (ASLRB C8.2)', () => {
    const elite = E.ssr.find((r) => r.module === 'elite-formation')!;
    expect(elite.params).toMatchObject({ side: 'ru', defs: ['ru.T34M43', 'ru.SU152', 'ru.SU122'] });
  });

  it('VC: five of the seven Level 3 hexes of board 2 Russian-Controlled at game end; four is a German win', () => {
    expect([...E_LEVEL3].sort()).toEqual(['2J4', '2K5', '2M5', '2N5', '2O5', '2P5', '2Q6'].sort());
    const five = Object.fromEntries(E_LEVEL3.slice(0, 5).map((h) => [h, 'ru']));
    expect(evaluateVictory(at(E, [], { hexes: five }).env)).toBe('ru');
    const four = Object.fromEntries(E_LEVEL3.slice(0, 4).map((h) => [h, 'ru']));
    expect(evaluateVictory(at(E, [], { hexes: four }).env)).toBe('ge');
  });

  it('balance: a Russian 8-1; the German SSR 4 module becomes 150mm with Plentiful Ammunition', () => {
    expect(obTotals(applyBalance(E, ['ru']), 'ru')['ru.L81']).toBe(1);
    const ge = applyBalance(E, ['ge']);
    const oba = ge.ssr.filter((r) => r.module === 'oba').map((r) => (r.params as { batteries: { caliber: number; ammo?: string }[] }).batteries[0]);
    expect(oba).toEqual([expect.objectContaining({ caliber: 80 }), expect.objectContaining({ caliber: 150, ammo: 'plentiful' })]);
  });

  it('sets up, runs the pre-game TC, and plays into Turn 2 with the T-34s choosing their road hex', () => {
    const { engine, state } = newGame(E, 'e-play');
    let s: GameState = setUp(engine, state);
    expect(s.turn).toBe(1);
    expect(s.ext['asl.pregameTc']).toEqual(['ge']);
    s = until(engine, s, (x) => x.turn === 2 && x.attacker === 'ru' && engine.currentDecision(x)?.kind === 'entryStretch');
    const d = engine.currentDecision(s)!;
    expect([s.turn, s.attacker, d.kind]).toEqual([2, 'ru', 'entryStretch']);
    s = submit(engine, s, { type: 'entryStretch.choose', option: 1 });
    const tanks = Object.values(s.pieces).filter((p) => p.defId === 'ru.T34M43');
    expect(tanks.every((p) => p.loc.kind === 'offboard')).toBe(true);
    // A16.12 with the [432] and [176]: the T-34s and the Turn 2 Pz IVs are received (armor, no MMC BPV: the bases stay 44
    // and 18); the Turn 1 German group is inside the [176] and is never received.
    // A piece id carries its force's index: `<side>.<force>.<unit>.<def>.<n>`.
    const forceOf = (id: string) => E.forces[Number(id.split('.')[1])]!.id;
    const ru = integrityOf(engine.env(s), 'ru')!;
    const ge = integrityOf(engine.env(s), 'ge')!;
    expect([ru.base, ge.base]).toEqual([44, 18]);
    expect(ru.received.slice().sort()).toEqual(tanks.map((p) => p.id).sort());
    expect([...new Set(ge.received.map(forceOf))]).toEqual(['ge-t2']);
  });

  it('German Vehicle Note 58: the SPW 251/sMG of Turn 5 sets up offboard with its 2-4-7 HS Passenger aboard', () => {
    const { engine, state } = newGame(E, 'e-note58');
    const s: GameState = setUp(engine, state);
    const group = Object.values(s.pieces).filter((p) => p.side === 'ge' && E.forces[p.tags['force'] as number]?.id === 'ge-t5' && p.loc.kind === 'offboard');
    const smg = group.find((p) => p.defId === 'ge.spw251mg')!;
    const hs = group.find((p) => p.defId === 'ge.247h')!;
    // The Turn 5 RPh's offboard setup (A2.5) offers the HS aboard by default.
    const placements = Object.fromEntries(group.map((p) => [p.id, '2#335']));
    const d = engine.env(s).query('setup.defaults', { side: 'ge', todo: group.map((p) => p.id), placements }, {}) as { aboard?: Record<string, { vehicle: string }> };
    expect(d.aboard).toEqual({ [hs.id]: { vehicle: smg.id } });
  });

  it('the Turn 1 German AT Gun enters from offboard and may never be hidden: HIP is Initial Placement on the map (A12.3, A12.32)', () => {
    const { engine, state } = newGame(E, 'e-gun');
    const s: GameState = setUp(engine, state);
    const gun = Object.values(s.pieces).find((p) => p.defId === 'ge.AT75L')!;
    expect(gun.loc.kind === 'offboard' || gun.loc.kind === 'held').toBe(true);
    const env = engine.env(s);
    expect(env.query('hip.allowed', { gun: gun.id, hex: '2#335' }, false)).toBe(false);
    expect(gun.tags['hip']).toBeUndefined();
  });
});
