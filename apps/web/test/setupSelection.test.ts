import { expect, it } from 'vitest';
import { ALL_SCENARIOS, newGame, SK_S7 } from '@asl/content';
import { piecesToPlace, statics, swHeldBy } from '@asl/rules';
import { RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { offboardClickHint, planSetupMove, setupGunPairs, setupRecipients, setupWeaponIllegal, toggleSetupPiece } from '../src/game/setupSelection';

function setup() {
  const { engine, state } = newGame(SK_S7, 'handoff');
  const env = engine.env(state);
  const units = piecesToPlace(env, engine.currentDecision(state)!);
  const weapons = units.flatMap((p) => swHeldBy(state, p.id));
  const squads = units.filter((p) => p.defId === 'ge.468' || p.defId === 'ge.548');
  const [a, b, c, d] = [squads[0]!.id, squads[1]!.id, squads[2]!.id, squads[3]!.id] as const;
  const sw = weapons[0]!.id;
  const placed = { [a]: 'zM7', [b]: 'zN7', [c]: 'zM6' };
  const assigned = { [sw]: a };
  const draft = { env, side: squads[0]!.side, units, weapons, placed, assigned };
  const move = (ids: string[], hex: string) => planSetupMove(draft, new Set(ids), hex);
  return { draft, move, a, b, c, d, sw };
}

it('removing a carrier keeps all its weapons checked alongside the next unit', () => {
  const assigned = { lmg: 'a', mmg: 'a', atr: 'b' };
  const first = toggleSetupPiece(new Set(), 'a', assigned);
  const loose = toggleSetupPiece(first, 'a', assigned);
  expect(loose).toEqual(new Set(['lmg', 'mmg']));
  expect(toggleSetupPiece(loose, 'b', assigned)).toEqual(new Set(['b', 'lmg', 'mmg', 'atr']));
  expect(toggleSetupPiece(first, 'lmg', assigned)).toEqual(new Set(['a', 'mmg']));
});

it('S7 keeps a selected carrier, then prefers selected units over occupants, then falls back to occupants', () => {
  const { move, a, b, c, sw } = setup();
  expect(move([b, a, sw], 'zM6').assignments?.[sw]).toBe(a);
  expect(move([sw, b], 'zM6').assignments?.[sw]).toBe(b);
  expect(move([sw], 'zM6').assignments?.[sw]).toBe(c);
});

it('S7 can transfer within a stack or leave the LMG with the other squad', () => {
  const { draft, move, a, b, sw } = setup();
  draft.placed[b] = 'zM7';
  expect(move([sw, b], 'zM7').assignments?.[sw]).toBe(b);
  expect(move([a], 'zN7').assignments?.[sw]).toBe(b);
  expect(draft.assigned[sw]).toBe(a);
});

it('rejects the whole move when a weapon lacks a carrier at either end', () => {
  const { draft, move, a, b, sw } = setup();
  expect(move([sw], 'zN6')).toEqual({ missing: sw, at: 'zN6' });
  expect(move([a, b], 'zN6')).toEqual({ missing: sw, at: 'zM7' });
  expect(draft.placed[a]).toBe('zM7');
  expect(draft.placed[b]).toBe('zN7');
  expect(draft.assigned[sw]).toBe(a);
});

it('checks stacking for the whole group and can place an unassigned weapon with a new unit', () => {
  const { draft, move, a, b, c, d, sw } = setup();
  expect(move([a, b, c, d, sw], 'zN6').error).toBeTruthy();
  delete draft.assigned[sw];
  expect(move([d, sw], 'zN6').assignments?.[sw]).toBe(d);
});

it('offers only other eligible carriers at the same Location in Pass to', () => {
  const { draft, a, b, sw } = setup();
  const { env, side, units, placed, assigned } = draft;
  const recipients = () => setupRecipients(env, side, units, placed, assigned, sw);
  expect(recipients()).toEqual([]);
  placed[b] = placed[a]!;
  expect(recipients().map((p) => p.id)).toEqual([b]);
});

it('S7 gives an LMG to a squad before a selected leader but preserves an intentional leader assignment', () => {
  const { draft, move, c, sw } = setup();
  const leader = draft.units.find((p) => p.defId === 'ge.L80')!.id;
  expect(move([leader, sw], 'zM6').assignments?.[sw]).toBe(c);
  expect(move([leader, sw], 'zN6').assignments?.[sw]).toBe(leader);
  draft.assigned[sw] = leader;
  draft.placed[leader] = 'zM7';
  expect(move([leader, sw], 'zM6').assignments?.[sw]).toBe(leader);
});

function gunLine() {
  // Add a squad and leader to the same setup group to test carrier priority independently of force restrictions.
  const scenario = ALL_SCENARIOS.find((s) => s.id === 'demo-gun-line')!;
  const forces = scenario.forces.map((f) => f.id === 'ge-guns'
    ? { ...f, units: [...f.units, { def: 'ge.467', count: 1 }, { def: 'ge.L80', count: 1 }] } : f);
  const { engine, state } = newGame({ ...scenario, forces }, 'gun-pairs');
  const env = engine.env(state);
  const units = piecesToPlace(env, engine.currentDecision(state)!);
  const weapons = units.flatMap((p) => swHeldBy(state, p.id));
  const crew = units.find((p) => swHeldBy(state, p.id).some((w) => w.defId === 'ge.AT75L'))!;
  const other = units.find((p) => p.defId === 'ge.228c' && p.id !== crew.id)!;
  const gun = swHeldBy(state, crew.id)[0]!.id;
  const squad = units.find((p) => p.defId === 'ge.467')!.id;
  const leader = units.find((p) => p.defId === 'ge.L80')!.id;
  const placed: Record<string, string> = {};
  const assigned: Record<string, string> = {};
  const draft = { env, side: crew.side, units, weapons, placed, assigned };
  const pick = (id: string, current = new Set<string>()) =>
    toggleSetupPiece(current, id, assigned, setupGunPairs(env, weapons, placed, assigned));
  const move = (ids: string[]) => planSetupMove(draft, new Set(ids), 'yR4');
  return { draft, placed, assigned, crew: crew.id, other: other.id, gun, squad, leader, pick, move };
}

it('Demo Gun Line places a Gun and crew together from the tray and allows separation in either direction', () => {
  const { crew, gun, pick, move } = gunLine();
  expect(pick(gun)).toEqual(new Set([crew, gun]));
  expect(pick(crew)).toEqual(pick(gun));
  expect(pick(crew, pick(gun))).toEqual(new Set([gun]));
  expect(pick(gun, pick(crew))).toEqual(new Set([crew]));
  const result = move([...pick(gun)]);
  expect(result.placements?.[crew]).toBe('yR4');
  expect(result.assignments?.[gun]).toBe(crew);
  expect(move([crew]).assignments?.[gun]).toBeUndefined();
});

it('follows the current Gun assignment and never summons a placed original crew for an unassigned Gun', () => {
  const { placed, assigned, crew, other, gun, pick, move } = gunLine();
  placed[crew] = 'yR3';
  placed[other] = 'yR5';
  expect(pick(gun)).toEqual(new Set([gun]));
  assigned[gun] = other;
  expect(pick(gun)).toEqual(new Set([other, gun]));
  expect(move([...pick(gun)]).assignments?.[gun]).toBe(other);
});

it('prefers a crew over a selected squad, falls back to the squad, and excludes leaders from Gun setup', () => {
  const { draft, placed, assigned, crew, other, gun, squad, leader, move } = gunLine();
  const { env, side, units } = draft;
  placed[crew] = 'yR3';
  assigned[gun] = crew;
  placed[other] = 'yR4';
  expect(move([squad, gun]).assignments?.[gun]).toBe(other);
  expect(move([crew, gun]).assignments?.[gun]).toBe(crew);
  delete placed[other];
  expect(move([squad, gun]).assignments?.[gun]).toBe(squad);
  expect(move([leader, gun]).missing).toBe(gun);
  placed[leader] = 'yR3';
  expect(setupRecipients(env, side, units, placed, assigned, gun)).toEqual([]);
  expect(setupWeaponIllegal(env, side, units, placed, assigned, gun, leader)).toContain('MMC');
});

it('a click that cannot place an entering unit says why: no counter picked, or a map hex instead of the offboard ones', () => {
  const { engine, state: start } = makeEngine({
    pieces: [
      { id: 'in', def: 'ge.467', side: 'ge', hex: 'yE5', tags: { entryEdge: 'W', entryTurn: 1 } },
      { id: 'up', def: 'ge.467', side: 'ge', hex: 'yE5', tags: { appearHexes: 'yB2', entryTurn: 1 } },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM5' },
    ],
    scenario: RU_VS_GE,
  });
  const off = (id: string) => ({ ...start.pieces[id]!, loc: { kind: 'offboard' as const, edge: 'W' } });
  const state = { ...start, pieces: { ...start.pieces, in: off('in'), up: off('up') } };
  const env = engine.env(state);
  const entering = [state.pieces['in']!];
  const waiting = statics(env).map.offboard('W')[3]!.id;
  const edgeHex = statics(env).map.offboardNeighbors(waiting).onboard[0]!;
  expect(offboardClickHint(env, entering, false, waiting)).toBe('pickFirst');
  expect(offboardClickHint(env, entering, false, edgeHex)).toBeNull();
  expect(offboardClickHint(env, entering, true, edgeHex)).toBe('waitOffboard');
  expect(offboardClickHint(env, entering, true, waiting)).toBeNull();
  // A unit that appears on map hexes is never told to wait off the map.
  expect(offboardClickHint(env, [state.pieces['up']!], true, edgeHex)).toBeNull();
});
