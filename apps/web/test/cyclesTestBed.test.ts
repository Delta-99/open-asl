import { describe, expect, it } from 'vitest';
import type { Engine, GameState, PieceId } from '@asl/engine';
import { cycleRiders, isBicyclist, moveState } from '@asl/rules';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import { bicycleEntries, cycleHexEntries, mountCycleEntries } from '../src/game/ridersUi';
import { vehicleOvrEntries } from '../src/game/ovrUi';
import { deployEntries } from '../src/game/deployEntries';

/*
 * The motorcycle and bicycle test bed (TB30M, ASLRB D15) as the player meets it: each dev fixture loaded on the real
 * scenario and counters, and the wheel entries of its position offered (or greyed) as the rules say.
 */
function load(fixture: string) {
  const g = newGame(scenarioById('asl-testbed-cycles')!, 'cycles-ui');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, fixture)) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}
const side = (engine: Engine, s: GameState) => engine.currentDecision(s)!.owner;
const checker = (engine: Engine, s: GameState) => (a: unknown) => engine.validate(s, { ...(a as object), side: side(engine, s), decisionId: engine.currentDecision(s)!.id } as never);
const act = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const why = checker(engine, s)(a);
  if (why) throw new Error(`${String(a['type'])}: ${why}`);
  const mover = side(engine, s);
  let next = engine.submit(s, { ...a, side: mover, decisionId: engine.currentDecision(s)!.id } as never).state;
  // The other side declines its Defensive First Fire at each MP spent.
  while (engine.currentDecision(next) && side(engine, next) !== mover) next = engine.submit(next, { type: 'defPass', side: side(engine, next), decisionId: engine.currentDecision(next)!.id } as never).state;
  return next;
};
const piece = (s: GameState, def: string, side: string, n = 1): PieceId =>
  Object.values(s.pieces)
    .filter((p) => p.defId === def && p.side === side)
    .sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!.id;
const hexOf = (s: GameState, id: PieceId) => {
  const p = s.pieces[id]!;
  return p.loc.kind === 'hex' ? p.loc.hex : p.loc.kind;
};

describe('TB30M Motorcycles and Bicycles test bed fixtures', () => {
  it('cycles-mounted: the German motorcycle troops start Turn 2 mounted on board t\'s road; a cycle starts, rides the road, and its leader may take a single machine of his own (D15.41, D15.44)', () => {
    const { engine, state } = load('cycles-mounted');
    expect(state).toMatchObject({ phase: 'MPh', turn: 2, attacker: 'ge' });
    const env = engine.env(state);
    const [c1, sc, c2] = [piece(state, 'x.cycle3', 'ge', 1), piece(state, 'x.sidecar3', 'ge'), piece(state, 'x.cycle3', 'ge', 2)];
    expect([hexOf(state, c1), hexOf(state, sc), hexOf(state, c2)]).toEqual(['tS3', 'tR3', 'tU3']);
    expect(cycleRiders(env, c1).map((p) => p.defId).sort()).toEqual(['ge.467', 'ge.L91']);
    expect(cycleRiders(env, sc).map((p) => p.defId)).toEqual(['ge.467']);
    expect(cycleRiders(env, c2).map((p) => p.defId).sort()).toEqual(['ge.467', 'ge.L81']);
    // The hex wheel: "Ride alone" for the 9-1 (D15.44), offered.
    const split = cycleHexEntries(env, 'ge', 'tS3', checker(engine, state));
    expect(split.map((e) => [e.action.type, e.disabled])).toEqual([['move.splitCycle', null]]);
    // The cycle starts and rides the road toward T2 at ½ MP a hex.
    expect(checker(engine, state)({ type: 'vmove.start', vehicle: c1 })).toBeNull();
    let s = act(engine, state, { type: 'vmove.start', vehicle: c1 });
    const steps = engine.legalActions(s, 'ge').filter((a) => a.type === 'move.step').map((a) => a['to']);
    expect(steps).toContain('tT2');
    s = act(engine, s, { type: 'move.step', to: 'tT2' });
    expect(hexOf(s, c1)).toBe('tT2');
    expect(cycleRiders(engine.env(s), c1)).toHaveLength(2);
  });

  it('cycles-sidecar-ovr: the sidecar is offered the Overrun of the Russian squad in the open ground of R2; the cycle in S3 is refused it with D15.43\'s reason', () => {
    const { engine, state } = load('cycles-sidecar-ovr');
    expect(state).toMatchObject({ phase: 'MPh', turn: 2, attacker: 'ge' });
    expect(hexOf(state, piece(state, 'ru.447', 'ru', 2))).toBe('tR2');
    const sc = piece(state, 'x.sidecar3', 'ge');
    let s = act(engine, state, { type: 'vmove.start', vehicle: sc });
    const ovr = vehicleOvrEntries(engine.env(s), moveState(engine.env(s))!, 'tR2', engine.legalActions(s, 'ge'), checker(engine, s));
    expect(ovr.length).toBeGreaterThan(0);
    expect(ovr.every((e) => !e.disabled)).toBe(true);
    expect(checker(engine, s)(ovr[0]!.action)).toBeNull();
    s = act(engine, s, { type: 'vmove.stop' });
    if (engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.end')) s = act(engine, s, { type: 'vmove.end' });
    const c1 = piece(s, 'x.cycle3', 'ge', 1);
    s = act(engine, s, { type: 'vmove.start', vehicle: c1 });
    // Its VCA turned to take in R2 (D2.11).
    s = act(engine, s, { type: 'vmove.turn', vca: 5 });
    const refused = vehicleOvrEntries(engine.env(s), moveState(engine.env(s))!, 'tR2', engine.legalActions(s, 'ge'), checker(engine, s));
    expect(refused).toHaveLength(1);
    expect(refused[0]).toMatchObject({ disabled: true });
    expect(refused[0]!.hint).toMatch(/D15\.43/);
    // It may ride through.
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step' && a['to'] === 'tR2' && !a['vovr'])).toBe(true);
  });

  it('cycles-bicycle-melee: the Russian bicyclists in Melee in N2 may ride out along the road to O2 or N3 (A11.15, A11.71); dismounting there is offered', () => {
    const { engine, state } = load('cycles-bicycle-melee');
    expect(state).toMatchObject({ phase: 'MPh', turn: 2, attacker: 'ru' });
    expect(state.hexMarkers['tN2']?.['melee']).toBe(true);
    const [sq, l81] = [piece(state, 'ru.447', 'ru', 1), piece(state, 'ru.L81', 'ru')];
    const env = engine.env(state);
    expect(isBicyclist(env, sq) && isBicyclist(env, l81)).toBe(true);
    // Dismount: in Melee, the D15.43 bar does not apply.
    const es = bicycleEntries(env, [sq], checker(engine, state));
    expect(es.map((e) => [e.action.type, e.disabled])).toEqual([['move.dismountBicycle', null]]);
    expect(checker(engine, state)({ type: 'move.start', units: [sq, l81] })).toBeNull();
    let s = act(engine, state, { type: 'move.start', units: [sq, l81] });
    const to = engine.legalActions(s, 'ru').filter((a) => a.type === 'move.step').map((a) => a['to']);
    expect(to).toEqual(expect.arrayContaining(['tO2', 'tN3']));
    s = act(engine, s, { type: 'move.step', to: 'tO2' });
    expect(hexOf(s, sq)).toBe('tO2');
  });

  it('cycles-deploy: the mounted 4-6-7 in S3 is offered Deploy with the Riding 9-1 directing (D15.44, A1.31)', () => {
    const { engine, state } = load('cycles-deploy');
    expect(state).toMatchObject({ phase: 'RPh', turn: 2, attacker: 'ge' });
    const env = engine.env(state);
    const c1 = piece(state, 'x.cycle3', 'ge', 1);
    const riders = cycleRiders(env, c1);
    const sq = riders.find((p) => p.defId === 'ge.467')!;
    const l91 = riders.find((p) => p.defId === 'ge.L91')!;
    const legal = engine.legalActions(state, 'ge');
    expect(legal.some((a) => a.type === 'rally.deploy' && a['unit'] === sq.id && a['leader'] === l91.id)).toBe(true);
    const es = deployEntries(env, state, legal, checker(engine, state), riders, 'ge');
    const deploy = es.find((e) => e.kind === 'deploy')!;
    expect(deploy.disabled).toBe(false);
    expect(deploy.options.length).toBeGreaterThan(0);
  });
});
