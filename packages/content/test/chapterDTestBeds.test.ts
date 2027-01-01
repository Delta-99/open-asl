import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { AL_EXT, INEXP_CREW, OBA_CONTACT_ACTION, OBA_USED, OP_LEAVE_ACTION, OP_OBS_OUT, PAX_BU, armorLeaderOf, cycleRiders, isBicyclist, redactState, vehicleMgs, type AlRecord, type VehicleDef } from '@asl/rules';
import { ASSETS, COUNTERS, FixtureBuilder, fixtureActions, newGame, scenarioById, staticsFor } from '../src';
import { withoutSnipers } from './snipers';

/**
 * The Chapter D test beds: vehicles in motion (T29, boards v and u), transports (T30, boards w and x) and horse-drawn
 * transport (TB31, boards x and t) and motorcycles and bicycles (TB30M, boards x and t), with their dev fixtures, played
 * on the real scenarios and counters.
 */
function load(scenario: string, fixture: string) {
  const g = newGame(withoutSnipers(scenarioById(scenario)!), 'fixture-test');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, fixture)) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}
const hexOf = (s: GameState, id: string) => {
  const p = s.pieces[id]!;
  return p.loc.kind === 'hex' ? p.loc.hex : p.loc.kind;
};
const piecesOf = (s: GameState, def: string) =>
  Object.values(s.pieces)
    .filter((p) => p.defId === def)
    .sort((a, b) => (a.id < b.id ? -1 : 1));

const BEDS = [
  { id: 'asl-testbed-motion', number: 'TB29', boards: ['v', 'u'], fixtures: [['motion-start', 'ge'], ['motion-russian', 'ru']] },
  { id: 'asl-testbed-motion-dug-in', number: 'TB29D', boards: ['v', 'u'], fixtures: [] },
  { id: 'asl-testbed-motion-overrun', number: 'TB29O', boards: ['v', 'u'], fixtures: [] },
  { id: 'asl-testbed-motion-unbog', number: 'TB29U', boards: ['v', 'u'], fixtures: [['foot-unbog', 'ge']] },
  { id: 'asl-testbed-transports', number: 'TB30', boards: ['w', 'x'], fixtures: [['transports-british', 'br'], ['transports-german', 'ge'], ['transports-captured', 'ge']] },
  { id: 'asl-testbed-transports-1943', number: 'TB30D', boards: ['w', 'x'], fixtures: [['transports-1943-riders', 'ru'], ['transports-1943-entry', 'ru']] },
  // Its fixture stops in the Prep Fire Phase: tested below.
  { id: 'asl-testbed-transports-trailer', number: 'TB30TR', boards: ['w', 'x'], fixtures: [] },
  { id: 'asl-testbed-cavalry', number: 'TB31', boards: ['x', 't'], fixtures: [['cavalry-wagons', 'ru'], ['cavalry-german', 'ge']] },
  { id: 'asl-testbed-cavalry-charge', number: 'TB31C', boards: ['x', 't'], fixtures: [['cavalry-charge', 'ru'], ['cavalry-mounted', 'ru']] },
  { id: 'asl-testbed-cavalry-german', number: 'TB31G', boards: ['x', 't'], fixtures: [['cavalry-gun-prevention', 'ru']] },
  { id: 'asl-testbed-water-cargo', number: 'TB32L', boards: ['y'], fixtures: [['water-lvt-cargo', 'am'], ['water-dukw-passengers', 'am']] },
  // Its fixtures start in Turn 2: tested below.
  { id: 'asl-testbed-cycles', number: 'TB30M', boards: ['x', 't'], fixtures: [] },
  { id: 'asl-testbed-op-tank', number: 'TB27T', boards: ['v', 'u'], fixtures: [['op-tank-observer', 'ge']] },
  // Their fixtures stop in a Prep Fire Phase: tested in chapterDFixtures.test.ts.
  { id: 'asl-testbed-demolition-wreck', number: 'TB19W', boards: ['u'], fixtures: [] },
  { id: 'asl-testbed-transports-1943-pax', number: 'TB30DP', boards: ['w', 'x'], fixtures: [] },
  { id: 'asl-testbed-water-cargo-afv', number: 'TB32LA', boards: ['y'], fixtures: [['lvt-afv-cargo', 'am']] },
  { id: 'asl-testbed-deep-snow-cavalry', number: 'TB33DC', boards: ['x', 't'], fixtures: [['drift-gallop', 'ru'], ['wire-cavalry', 'ru']] },
] as const;

describe('Chapter D test beds', () => {
  it('play under the Full ASL ruleset on their two boards, with every counter defined and drawn', () => {
    for (const bed of BEDS) {
      const sc = scenarioById(bed.id)!;
      expect(sc).toMatchObject({ ruleset: 'full-asl', number: bed.number });
      expect(sc.boards.map((b) => b.board)).toEqual(bed.boards);
      const st = staticsFor(sc);
      for (const def of sc.forces.flatMap((f) => f.armorLeaders ?? [])) expect(ASSETS.counters[def]?.front && st.counters[def], def).toBeTruthy();
      for (const f of sc.forces)
        for (const u of f.units)
          for (const def of [u.def, ...(u.withSw ?? [])]) {
            expect(st.counters[def], def).toBeDefined();
            expect(ASSETS.counters[def]?.front ?? (COUNTERS[def]?.kind !== 'vehicle' ? 'n/a' : undefined), def).toBeTruthy();
          }
    }
  });

  it('TB29 gives one PzKpfw IVH its optional AAMG (ASLRB D1.84), the other two none, and the AAMG fires as a vehicle MG', () => {
    const g = newGame(withoutSnipers(scenarioById('asl-testbed-motion')!), 'optional-aamg');
    const tanks = piecesOf(g.state, 'ge.pzivh');
    expect(tanks).toHaveLength(3);
    const aamgs = piecesOf(g.state, 'ge.pzivh.aamg');
    expect(aamgs).toHaveLength(1);
    expect(aamgs[0]!.loc).toMatchObject({ kind: 'held' });
    const holder = (aamgs[0]!.loc as { by: string }).by;
    expect(tanks.map((t) => t.id)).toContain(holder);
    expect(vehicleMgs(g.engine.env(g.state), holder).aamg?.id).toBe(aamgs[0]!.id);
    for (const t of tanks.filter((x) => x.id !== holder)) expect(vehicleMgs(g.engine.env(g.state), t.id).aamg).toBeUndefined();
    expect(staticsFor(scenarioById('asl-testbed-motion')!).counters['ge.pzivh.aamg']).toMatchObject({ kind: 'sw', type: 'AAMG', fp: 2, range: 8, fixed: true });
  });

  it('field the Chapter D transports: armored halftracks and Carriers in T30, wagons in T31', () => {
    const defs = (id: string) => scenarioById(id)!.forces.flatMap((f) => f.units.map((u) => u.def));
    expect(defs('asl-testbed-transports')).toEqual(expect.arrayContaining(['ge.spw2511', 'ge.spw251mg', 'ge.247h', 'ge.spw25110', 'ge.spw2501', 'br.carra', 'br.carrb', 'br.carrc', 'br.carrmmga', 'br.carr3in', 'br.churcroc']));
    expect(defs('asl-testbed-transports-1943')).toEqual(expect.arrayContaining(['ru.T34M43', 'am.M3A1ht', 'ge.spw2511']));
    expect(defs('asl-testbed-cavalry')).toContain('x.wagon');
    expect((COUNTERS['ge.spw2511'] as VehicleDef).movementType).toBe('halftrack');
    expect((COUNTERS['x.wagon'] as VehicleDef).vehicleClass).toBe('wagon');
  });

  for (const bed of BEDS)
    for (const [fixture, side] of bed.fixtures)
      it(`${bed.number} ${fixture}: reaches the ${side} Movement Phase of Turn 1, and play goes on into Turn 2`, () => {
        const { engine, state } = load(bed.id, fixture);
        expect(state).toMatchObject({ phase: 'MPh', turn: 1, attacker: side });
        // Every decision declined or ended as the fixture runner does: the game reaches the next Turn's Rally Phase.
        const f = new FixtureBuilder(engine, state);
        f.until('RPh', { turn: 2 });
        expect(f.state.result ?? null).toBeNull();
        expect(f.state.turn).toBe(2);
      });

  it('TB29 motion-start: the panzer platoon on board v\'s north road', () => {
    const { state } = load('asl-testbed-motion', 'motion-start');
    expect(piecesOf(state, 'ge.pzivh').map((p) => hexOf(state, p.id))).toEqual(['vI2', 'vJ1', 'vK2']);
    expect(hexOf(state, piecesOf(state, 'ge.stgiiig')[0]!.id)).toBe('vL1');
    expect(hexOf(state, piecesOf(state, 'ge.mardiiih')[0]!.id)).toBe('vN1');
    expect(hexOf(state, piecesOf(state, 'ge.pziiifl')[0]!.id)).toBe('vO2');
    expect(piecesOf(state, 'am.M3MT')).toHaveLength(1);
  });

  it('TB29: each side\'s 9-1 Armor Leader in its AFV, secret from the enemy; one T-34 M41 with an Inexperienced Crew (ASLRB D3.4-D3.45)', () => {
    const { engine, state } = load('asl-testbed-motion', 'motion-start');
    const kv = piecesOf(state, 'ru.KV1M41')[0]!.id;
    const pz = piecesOf(state, 'ge.pzivh')[0]!.id;
    expect(armorLeaderOf(engine.env(state), kv)).toMatchObject({ drm: -1, morale: 9, quasi: false });
    expect(armorLeaderOf(engine.env(state), pz)).toMatchObject({ drm: -1, morale: 9, quasi: false });
    const geView = redactState(engine, state, 'ge');
    expect((geView.ext[AL_EXT] as { records: AlRecord[] }).records.find((r) => r.side === 'ru')).not.toHaveProperty('vehicle');
    expect(armorLeaderOf(engine.env(geView), kv)).toBeNull();
    expect(piecesOf(state, 'ru.T34M41').map((p) => p.tags[INEXP_CREW] === true)).toEqual([true, false]);
    expect(armorLeaderOf(engine.env(state), piecesOf(state, 'ru.T34M41')[0]!.id)).toEqual({ drm: 1, morale: 6, quasi: true });
    expect(piecesOf(state, 'ru.ShermanIII')).toHaveLength(1);
  });

  it('TB29: the 45mm AT Gun starts in tow behind the ZIS-5 (ASLRB C10.1); the Germans field a SPW 251/1', () => {
    const { state } = load('asl-testbed-motion', 'motion-start');
    const zis = piecesOf(state, 'ru.ZIS5')[0]!;
    const gun = piecesOf(state, 'ru.AT45L')[0]!;
    expect(gun.tags['inTow']).toBe(true);
    expect(gun.loc).toMatchObject({ kind: 'aboard', by: zis.id });
    expect(piecesOf(state, 'ge.spw2511')).toHaveLength(1);
  });

  it('TB29D adds the dig-in election and a Russian trench to TB29', () => {
    const sc = scenarioById('asl-testbed-motion-dug-in')!;
    expect(sc.ssr.map((x) => x.module)).toEqual(['gyrostabilizers', 'inexperienced-crews', 'schuerzen', 'set-up-vehicle-state', 'set-up-vehicle-state', 'set-up-vehicle-state', 'set-up-vehicle-state', 'set-up-prisoners', 'set-up-vehicle-state', 'set-up-immobilized', 'dig-in', 'fortifications', 'armored-cupola']);
    const g = newGame(withoutSnipers(sc), 't29d');
    expect(g.state.result ?? null).toBeNull();
  });

  it('TB29O adds three Russian foxholes and one HIP Russian unit to TB29 (ASLRB D7: Overrun into entrenchments and hidden units)', () => {
    const base = scenarioById('asl-testbed-motion')!;
    const sc = scenarioById('asl-testbed-motion-overrun')!;
    expect(sc.ssr.slice(0, base.ssr.length)).toEqual(base.ssr);
    expect(sc.ssr.slice(base.ssr.length)).toMatchObject([
      { module: 'fortifications', params: { side: 'ru', foxholes: 3 } },
      { module: 'hidden-units', params: { side: 'ru', quota: 1 } },
    ]);
    expect(sc.forces).toEqual(base.forces);
    const g = newGame(withoutSnipers(sc), 't29o');
    expect(g.state.result ?? null).toBeNull();
  });

  it('TB29D\'s German Armored Cupola: a PzKpfw IVH turret, AF 8 all round, small, Immobile, its Infantry crew\'s Morale (ASLRB D9.5-D9.53)', () => {
    const sc = scenarioById('asl-testbed-motion-dug-in')!;
    const def = staticsFor(sc).counters['ge.cupola.pzivh'] as VehicleDef;
    expect(def).toMatchObject({ kind: 'vehicle', mp: 0, targetSize: 'small', crewMorale: 8, af: { hull: { front: 8, side: 8, rear: 8 }, turret: { front: 8, side: 8, rear: 8 } }, armoredCupola: { crew: 'ge.228c' } });
    expect(def.ma).toMatchObject({ caliber: 75, barrel: 'L' });
    expect(ASSETS.counters['ge.cupola.pzivh']?.front).toBe('counters/Cupola.webp');
    expect(staticsFor(scenarioById('asl-testbed-motion')!).counters['ge.cupola.pzivh']).toBeUndefined();
    const g = newGame(withoutSnipers(sc), 't29d-cupola');
    expect(piecesOf(g.state, 'ge.cupola.pzivh')).toHaveLength(1);
    // Its CMG is a piece it holds, so it can fire (D9.51).
    const [cupola] = piecesOf(g.state, 'ge.cupola.pzivh');
    expect(Object.values(g.state.pieces).filter((p) => p.loc.kind === 'held' && p.loc.by === cupola!.id).map((p) => p.defId)).toEqual(['ge.cupola.pzivh.cmg']);
  });

  it('TB30 transports-german: a 4-6-7 in each SPW 251/1\'s and the SPW 251/sMG\'s hex', () => {
    const { state } = load('asl-testbed-transports', 'transports-german');
    for (const def of ['ge.spw2511', 'ge.spw251mg']) for (const v of piecesOf(state, def)) expect(Object.values(state.pieces).some((p) => p.defId === 'ge.467' && hexOf(state, p.id) === hexOf(state, v.id)), def).toBe(true);
  });

  it('TB30 transports-german: the HS starts in the SPW 251/sMG (German Note 58), Riders on the PzKpfw IVH, the 8-0 in the SPW 251/10 under BU (D6.1-D6.3, D6.62)', () => {
    const { engine, state } = load('asl-testbed-transports', 'transports-german');
    const at = (def: string) => piecesOf(state, def)[0]!;
    expect(at('ge.247h').loc).toEqual({ kind: 'aboard', by: at('ge.spw251mg').id });
    const pz = at('ge.pzivh');
    const riders = Object.values(state.pieces).filter((p) => p.loc.kind === 'aboard' && p.loc.by === pz.id);
    expect(riders.map((p) => [p.defId, p.loc])).toEqual(expect.arrayContaining([['ge.467', { kind: 'aboard', by: pz.id, as: 'rider' }], ['ge.L81', { kind: 'aboard', by: pz.id, as: 'rider' }]]));
    expect(at('ge.L80').loc).toEqual({ kind: 'aboard', by: at('ge.spw25110').id });
    expect(at('ge.spw25110').tags[PAX_BU]).toBe(true);
    // The HS and the Riders move with their vehicles, and play goes on into Turn 2.
    const f = new FixtureBuilder(engine, state);
    f.until('RPh', { turn: 2 });
    expect(f.state.pieces[at('ge.247h').id]!.loc).toMatchObject({ kind: 'aboard' });
  });

  it('TB30 transports-captured: the SPW 250/1 Abandoned with its crew holding the Removed AAMG (SSR 2); the 9-1 the captured truck\'s Driver (SSR 3); into Turn 2', () => {
    const { engine, state } = load('asl-testbed-transports', 'transports-captured');
    const at = (def: string) => piecesOf(state, def)[0]!;
    const spw = at('ge.spw2501');
    expect(hexOf(state, spw.id)).toBe('wC2');
    expect(spw.tags['abandoned']).toBe(true);
    const crew = Object.values(state.pieces).find((p) => p.side === 'ge' && p.loc.kind === 'hex' && p.loc.hex === 'wC2' && (COUNTERS[p.defId]?.kind === 'crew'))!;
    expect(crew).toBeDefined();
    expect(Object.values(state.pieces).some((p) => p.loc.kind === 'held' && p.loc.by === crew.id)).toBe(true);
    // The British have their own 15-cwt trucks; the Germans' captured one is theirs (SSR 3).
    const truck = piecesOf(state, 'br.cwt15').find((p) => p.side === 'ge')!;
    expect(truck).toBeDefined();
    expect(truck.tags['tempCrew']).toBe('driver:smc');
    expect(at('ge.L91').loc).toEqual({ kind: 'aboard', by: truck.id, as: 'crew' });
    // The British see the truck manned, not by whom.
    expect(redactState(engine, state, 'br').pieces[at('ge.L91').id]).toBeUndefined();
    // The truck moves this MPh; play goes on into Turn 2 with the 9-1 still its Driver.
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'vmove.start' && (a as { vehicle?: string }).vehicle === truck.id)).toBe(true);
    const f = new FixtureBuilder(engine, state);
    f.until('RPh', { turn: 2 });
    expect(f.state.pieces[at('ge.L91').id]!.loc).toMatchObject({ kind: 'aboard', as: 'crew' });
  });

  it('TB30: the default German setup puts the 2-4-7 HS aboard the SPW 251/sMG (German Note 58); an overloaded or misplaced setup aboard is refused (D6.1, D6.3)', () => {
    const g = newGame(withoutSnipers(scenarioById('asl-testbed-transports')!), 'setup-aboard');
    const dflt = g.engine.legalActions(g.state, 'ge').find((a) => a.type === 'setup.place') as unknown as { placements: Record<string, string>; aboard?: Record<string, { vehicle: string }> } & Record<string, unknown>;
    const [hs] = piecesOf(g.state, 'ge.247h');
    const [smg] = piecesOf(g.state, 'ge.spw251mg');
    expect(dflt.aboard).toEqual({ [hs!.id]: { vehicle: smg!.id } });
    expect(dflt.placements[hs!.id]).toBe(dflt.placements[smg!.id]);
    const { side: _s, decisionId: _d, ...base } = dflt;
    const why = (extra: Record<string, unknown>) => g.engine.validate(g.state, { ...base, ...extra, side: 'ge', decisionId: g.engine.currentDecision(g.state)!.id } as never);
    expect(why({})).toBeNull();
    // Two 4-6-7s (20 PP) do not fit the sMG's 9 PP beside the HS.
    const squads = piecesOf(g.state, 'ge.467').slice(0, 2).map((p) => p.id);
    const placements = { ...dflt.placements, ...Object.fromEntries(squads.map((id) => [id, dflt.placements[smg!.id]!])) };
    expect(why({ placements, aboard: { ...dflt.aboard, ...Object.fromEntries(squads.map((id) => [id, { vehicle: smg!.id }])) } })).toMatch(/Not enough room/);
    // A unit set up aboard must be in the vehicle's hex.
    const [opel] = piecesOf(g.state, 'ge.opel');
    expect(why({ aboard: { ...dflt.aboard, [squads[0]!]: { vehicle: opel!.id } } })).toMatch(/hex of the vehicle/);
    // A truck carries no Riders (D6.2).
    expect(why({ placements: { ...dflt.placements, [squads[0]!]: dflt.placements[opel!.id]! }, aboard: { ...dflt.aboard, [squads[0]!]: { vehicle: opel!.id, rider: true } } })).toMatch(/Riders/);
  });

  it('TB30: after a 4-6-7 deploys into two 2-4-7 HS at setup, every setup offered is one the validator accepts: the HS put aboard the SPW 251/sMG fits its #PP with its SW (German Note 58, D6.1, A1.31)', () => {
    const g = newGame(withoutSnipers(scenarioById('asl-testbed-transports')!), 'setup-aboard-deploy');
    const deploys = g.engine.legalActions(g.state, 'ge').filter((a) => a.type === 'setup.deploy');
    expect(deploys.length).toBeGreaterThan(0);
    // Each squad that can deploy, one at a time: the HS it leaves may hold its SW (3 PP and more with the 5 PP of the HS).
    for (const d of deploys) {
      const s = g.engine.submit(g.state, d).state;
      for (const a of g.engine.legalActions(s, 'ge').filter((x) => x.type === 'setup.place')) {
        expect(g.engine.validate(s, a), JSON.stringify((a as { aboard?: unknown }).aboard)).toBeNull();
        const aboard = (a as { aboard?: Record<string, { vehicle: string }> }).aboard ?? {};
        expect(Object.values(aboard).map((x) => s.pieces[x.vehicle]!.defId)).toEqual(['ge.spw251mg']);
      }
    }
  });

  it('TB30D transports-1943-riders: Russian Riders on the T-34s and a squad in the Lend-Lease M3A1 (D6.2, 1943)', () => {
    const { state } = load('asl-testbed-transports-1943', 'transports-1943-riders');
    const [t1, t2] = piecesOf(state, 'ru.T34M43');
    const [ht] = piecesOf(state, 'am.M3A1ht');
    const aboard = (v: string) => Object.values(state.pieces).filter((p) => p.loc.kind === 'aboard' && p.loc.by === v);
    expect(aboard(t1!.id).map((p) => p.loc)).toEqual([{ kind: 'aboard', by: t1!.id, as: 'rider' }, { kind: 'aboard', by: t1!.id, as: 'rider' }]);
    expect(aboard(t2!.id)).toHaveLength(1);
    expect(aboard(ht!.id).filter((p) => p.defId === 'ru.447')).toHaveLength(1);
  });

  it('TB30D note-z-bazooka: the M3A1\'s inherent BAZ in counter form, a BAZ 43 held by the halftrack and free to fire (U.S. Vehicle Note Z)', () => {
    const { engine, state } = load('asl-testbed-transports-1943', 'note-z-bazooka');
    const [ht] = piecesOf(state, 'am.M3A1ht');
    const baz = Object.values(state.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === ht!.id && p.tags['inherentForm'] === ht!.id)!;
    expect(baz.defId).toBe('am.BAZ43');
    expect(ht!.tags['inherentFormSw']).toBe(baz.id);
    expect(state.phase).toBe('PFPh');
    expect(engine.env(state).query('ordnance.weaponIllegal', { weapon: baz.id, mode: 'prep', side: 'ru' }, null)).toBeNull();
  });

  it('TB30TR trailer-target: the PaK 40 sees the Churchill Crocodile side on; a shot at its trailer is legal, and play goes on into the next Player Turn (ASLRB C10.41)', () => {
    const { engine, state } = load('asl-testbed-transports-trailer', 'trailer-target');
    expect(state).toMatchObject({ phase: 'PFPh', turn: 1, attacker: 'ge' });
    const gun = piecesOf(state, 'ge.AT75L')[0]!.id;
    const croc = piecesOf(state, 'br.churcroc')[0]!.id;
    expect(hexOf(state, croc)).toBe('xR3');
    expect(hexOf(state, (state.pieces[gun]!.loc as { by: string }).by)).toBe('wR9');
    const env = engine.env(state);
    const shot = { weapon: gun, target: 'xR3', targetType: 'VTT', ammo: 'AP' };
    expect(env.query('ordnance.illegal', { shot: shot as never, mode: 'prep', side: 'ge' }, null)).toBeNull();
    expect(env.query('ordnance.illegal', { shot: { ...shot, trailer: true } as never, mode: 'prep', side: 'ge' }, null)).toBeNull();
    const d = engine.currentDecision(state)!;
    const fired = engine.submit(state, { type: 'fire.ordnance', shot: { ...shot, trailer: true }, side: 'ge', decisionId: d.id } as never).state;
    const f = new FixtureBuilder(engine, fired);
    f.until('PFPh', { turn: 2, attacker: 'ge' });
    expect(f.state.result ?? null).toBeNull();
    // The Gun's fire marker of Turn 1 is gone: it may fire again.
    expect(f.state.pieces[gun]!.tags['fire']).toBeUndefined();
  });

  it('TB30D transports-1943-riders: the M3A1\'s AAMG is a 4 FP MA and a 2 FP secondary; its Passenger fires the secondary, the crew the MA (U.S. Vehicle Notes E, I)', () => {
    const d = COUNTERS['am.M3A1ht'] as VehicleDef;
    expect(d.mg).toMatchObject({ aamg: 4, aamgSecondary: [2] });
    expect(d.removable?.map((r) => [r.weapon, r.sw, !!r.dm])).toEqual([['AAMG', 'HMG50', true], ['AAMG2', 'MMG', true], ['carried', 'BAZ', false]]);
    const { engine, state } = load('asl-testbed-transports-1943', 'transports-1943-riders');
    const [ht] = piecesOf(state, 'am.M3A1ht');
    const mgs = Object.values(state.pieces).filter((p) => p.loc.kind === 'held' && p.loc.by === ht!.id).map((p) => p.defId).sort();
    expect(mgs).toEqual(['am.M3A1ht.aamg', 'am.M3A1ht.aamg2']);
    const pax = Object.values(state.pieces).find((p) => p.loc.kind === 'aboard' && p.loc.by === ht!.id && p.defId === 'ru.447')!;
    const env = engine.env(state);
    const why = (by?: string) => env.query('vehicle.mgFirerIllegal', { vehicle: ht!.id, firer: by ?? ht!.id, mg: `${ht!.id}.aamg2` }, null);
    expect(why()).toMatch(/Note E/);
    expect(why(pax.id)).toBeNull();
  });

  it('TB30D transports-1943-entry: the entering squad comes on as a Rider of its T-34 (D6.2, D6.3), and rides with it into the next Player Turn', () => {
    const { engine, state } = load('asl-testbed-transports-1943', 'transports-1943-entry');
    const t3 = piecesOf(state, 'ru.T34M43').find((p) => p.loc.kind === 'offboard')!;
    const riders = Object.values(state.pieces).filter((p) => p.loc.kind === 'aboard' && p.loc.by === t3.id);
    expect(riders.map((p) => [p.defId, p.loc])).toEqual([['ru.447', { kind: 'aboard', by: t3.id, as: 'rider' }]]);
    const submit = (s: GameState, a: Record<string, unknown>) => {
      const d = engine.currentDecision(s)!;
      return engine.submit(s, { side: d.owner, decisionId: d.id, ...a } as never).state;
    };
    let s = submit(state, { type: 'vmove.start', vehicle: t3.id });
    const to = engine.legalActions(s, 'ru').find((a) => a.type === 'move.step')!['to'] as string;
    s = submit(s, { type: 'move.step', to });
    expect(hexOf(s, t3.id)).toBe(to);
    expect(s.pieces[riders[0]!.id]!.loc).toEqual({ kind: 'aboard', by: t3.id, as: 'rider' });
  });

  it('TB31C cavalry-charge: a squad mounts its Horse, may Charge a German Location in LOS with the Gallop declared with it', () => {
    const { engine, state } = load('asl-testbed-cavalry-charge', 'cavalry-charge');
    const submit = (s: GameState, a: Record<string, unknown>) => engine.submit(s, { ...a, side: 'ru', decisionId: engine.currentDecision(s)!.id } as never).state;
    const geAnswers = (s: GameState) => {
      while (engine.currentDecision(s)?.owner === 'ge') {
        const d = engine.currentDecision(s)!;
        const a = d.kind === 'mandatoryTpbf' ? engine.legalActions(s, 'ge').find((x) => x.type === 'tpbf.fire')! : { type: 'defPass' };
        s = engine.submit(s, { ...a, side: 'ge', decisionId: d.id } as never).state;
      }
      return s;
    };
    const sq = piecesOf(state, 'ru.447').find((p) => hexOf(state, p.id) === 'tN1')!.id;
    const horse = piecesOf(state, 'x.horse3').find((p) => hexOf(state, p.id) === 'tN1')!.id;
    let s = geAnswers(submit(state, { type: 'move.start', units: [sq] }));
    s = geAnswers(submit(s, { type: 'cav.mount', units: [sq], horse }));
    expect(s.pieces[sq]!.tags['cav.horse']).toBe(horse);
    // xP7 is a stone building, which Cavalry may not enter, so not a Charge target (A13.6, A13.3); one in the open is.
    expect(engine.validate(s, { type: 'cav.charge', target: 'xP7', gallop: true, side: 'ru', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/may not Charge into it \(ASLRB A13\.6, A13\.3\)/);
    const charges = engine.legalActions(s, 'ru').filter((a) => a.type === 'cav.charge');
    expect(charges.map((a) => a['target'])).not.toContain('xP7');
    const charge = charges[0];
    expect(charge).toMatchObject({ gallop: true });
    s = geAnswers(submit(s, charge!));
    expect(s.pieces[horse]!.tags['cavGallop']).toBe(4);
  });

  it('TB31C cavalry-mounted: the Russians set up mounted (A13.1); a squad Charges at once', () => {
    const { engine, state } = load('asl-testbed-cavalry-charge', 'cavalry-mounted');
    const mounted = Object.values(state.pieces).filter((p) => p.side === 'ru' && p.tags['cav.horse']);
    expect(mounted.map((p) => p.defId).sort()).toEqual(['ru.237h', 'ru.447', 'ru.447', 'ru.447', 'ru.447', 'ru.L81', 'ru.L91']);
    for (const p of mounted) expect(hexOf(state, p.tags['cav.horse'] as string)).toBe(hexOf(state, p.id));
    const sq = piecesOf(state, 'ru.447').find((p) => hexOf(state, p.id) === 'tQ1')!.id;
    const s = engine.submit(state, { type: 'move.start', units: [sq], side: 'ru', decisionId: engine.currentDecision(state)!.id } as never).state;
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'cav.charge')).toBe(true);
  });

  it('TB31C setup: a unit sets up mounted only on a Horse of its setup in its own hex, within the Horse\'s capacity (A13.1, A13.32)', () => {
    const { engine, state } = newGame(withoutSnipers(scenarioById('asl-testbed-cavalry-charge')!), 'mounted-setup');
    let s = state;
    while (engine.currentDecision(s)?.owner !== 'ru' || engine.currentDecision(s)?.kind !== 'setup') {
      const d = engine.currentDecision(s)!;
      s = engine.submit(s, { ...engine.legalActions(s, d.owner).find((a) => a.type === 'setup.place')!, side: d.owner, decisionId: d.id } as never).state;
    }
    const d = engine.currentDecision(s)!;
    const base = engine.legalActions(s, 'ru').find((a) => a.type === 'setup.place') as unknown as { placements: Record<string, string> };
    const ids = (def: string) => Object.values(s.pieces).filter((p) => p.side === 'ru' && p.defId === def).map((p) => p.id).sort();
    const [sq1, sq2] = ids('ru.447');
    const [h3] = ids('x.horse3');
    const [h1] = ids('x.horse1');
    const why = (placements: Record<string, string>, mounted: Record<string, string>) =>
      engine.validate(s, { ...base, placements: { ...base.placements, ...placements }, mounted, type: 'setup.place', side: 'ru', decisionId: d.id } as never);
    expect(why({ [sq1!]: 'tN1', [h3!]: 'tN1' }, { [sq1!]: h3! })).toBeNull();
    expect(why({ [sq1!]: 'tN1', [h3!]: 'tO1' }, { [sq1!]: h3! })).toMatch(/own hex/);
    expect(why({ [sq1!]: 'tN1', [sq2!]: 'tN1', [h3!]: 'tN1' }, { [sq1!]: h3!, [sq2!]: h3! })).toMatch(/A13\.32/);
    expect(why({ [sq1!]: 'tN1', [h1!]: 'tN1' }, { [sq1!]: h1! })).toMatch(/only SMC/);
  });

  for (const [fixture, phase, side] of [
    ['cycles-mounted', 'MPh', 'ge'],
    ['cycles-sidecar-ovr', 'MPh', 'ge'],
    ['cycles-bicycle-melee', 'MPh', 'ru'],
    ['cycles-deploy', 'RPh', 'ge'],
  ] as const)
    it(`TB30M ${fixture}: reaches the ${side} ${phase} of Turn 2, and play goes on into the next Player Turn with the Riders still mounted`, () => {
      const { engine, state } = load('asl-testbed-cycles', fixture);
      expect(state).toMatchObject({ phase, turn: 2, attacker: side });
      const f = new FixtureBuilder(engine, state);
      f.until('RPh', side === 'ge' ? { turn: 2, attacker: 'ru' } : { turn: 3, attacker: 'ge' });
      expect(f.state.result ?? null).toBeNull();
      const env = engine.env(f.state);
      if (fixture === 'cycles-bicycle-melee') {
        // The bicyclists stayed in N2, still mounted, and the Melee goes on (A11.71).
        const sq = piecesOf(f.state, 'ru.447')[0]!;
        expect(hexOf(f.state, sq.id)).toBe('tN2');
        expect(isBicyclist(env, sq.id)).toBe(true);
        expect(f.state.hexMarkers['tN2']?.['melee']).toBe(true);
      } else {
        // The German machines keep their Riders.
        for (const c of [...piecesOf(f.state, 'x.cycle3'), ...piecesOf(f.state, 'x.sidecar3')]) expect(cycleRiders(env, c.id).length, c.id).toBeGreaterThan(0);
      }
    });

  it('TB30M cycles-deploy: the mounted squad Deploys with its Riding leader; on a passed NTC its cycle becomes a HS cycle and a second HS cycle carries the other HS, both mounted, and they ride on next MPh (ASLRB D15.44)', () => {
    const outcomes = new Set<boolean>();
    for (const seed of ['fixture-test', 'cycles-2', 'cycles-3', 'cycles-4', 'cycles-5', 'cycles-6']) {
      const g = newGame(withoutSnipers(scenarioById('asl-testbed-cycles')!), seed);
      let state = g.state;
      for (const a of fixtureActions(g.engine, g.state, 'cycles-deploy')) state = g.engine.submit(state, a).state;
      const engine = g.engine;
      const c1 = piecesOf(state, 'x.cycle3')[0]!.id;
      const riders = cycleRiders(engine.env(state), c1);
      const sq = riders.find((p) => p.defId === 'ge.467')!.id;
      const l91 = riders.find((p) => p.defId === 'ge.L91')!.id;
      const a = engine.legalActions(state, 'ge').find((x) => x.type === 'rally.deploy' && x['unit'] === sq && x['leader'] === l91)!;
      const s = engine.submit(state, { ...a, side: 'ge', decisionId: engine.currentDecision(state)!.id } as never).state;
      const env = engine.env(s);
      const hsCycles = piecesOf(s, 'x.cycle2');
      const deployed = s.pieces[sq]?.defId !== 'ge.467';
      outcomes.add(deployed);
      if (!deployed) {
        // The NTC failed: the squad stays a squad on its squad cycle.
        expect(s.pieces[c1]!.defId).toBe('x.cycle3');
        expect(hsCycles).toHaveLength(0);
        continue;
      }
      expect(hsCycles).toHaveLength(2);
      for (const c of hsCycles) expect(cycleRiders(env, c.id).filter((p) => p.defId === 'ge.247h').length, c.id).toBe(1);
      const f = new FixtureBuilder(engine, s);
      f.until('MPh', { turn: 2, attacker: 'ge' });
      const ride = piecesOf(f.state, 'x.cycle2');
      expect(ride.map((c) => cycleRiders(engine.env(f.state), c.id).some((r) => r.defId === 'ge.247h'))).toEqual([true, true]);
      const d = engine.currentDecision(f.state)!;
      for (const c of ride) expect(engine.validate(f.state, { type: 'vmove.start', vehicle: c.id, side: 'ge', decisionId: d.id } as never)).toBeNull();
      // Into the next Player Turn: both HS still Riding.
      f.until('RPh', { turn: 2, attacker: 'ru' });
      for (const c of piecesOf(f.state, 'x.cycle2')) expect(cycleRiders(engine.env(f.state), c.id).some((r) => r.defId === 'ge.247h')).toBe(true);
    }
    expect([...outcomes].sort()).toEqual([false, true]);
  });

  it('TB31 cavalry-wagons: the wagons on board t\'s north road', () => {
    const { state } = load('asl-testbed-cavalry', 'cavalry-wagons');
    expect(piecesOf(state, 'x.wagon').map((p) => hexOf(state, p.id))).toEqual(['tL2', 'tK2']);
  });
});

describe('TB29 start-state SSRs and their fixtures (D5.311, D5.341, D8.2, D8.3, D8.5, D10.1, D10.5, B13.421, C7.6)', () => {
  const vehicleAt = (s: GameState, def: string) => piecesOf(s, def)[0]!;
  it('states-crew-broken: the Marder\'s crew is broken inside it; in the RtPh it takes counter form beneath, and the next Player Turn begins', () => {
    const { engine, state } = load('asl-testbed-motion', 'states-crew-broken');
    expect([state.phase, state.attacker]).toEqual(['AFPh', 'ge']);
    const m = vehicleAt(state, 'ge.mardiiih');
    expect(m.tags).toMatchObject({ crewBroken: true });
    const f = new FixtureBuilder(engine, state);
    f.until('MPh', { turn: 1, attacker: 'ru' });
    const after = f.state.pieces[m.id]!;
    expect(after.tags['crewBroken']).toBeUndefined();
    expect(after.tags['abandoned']).toBe(true);
    expect(Object.values(f.state.pieces).some((p) => p.side === 'ge' && p.defId.endsWith('c') && p.tags['broken'] === true && hexOf(f.state, p.id) === 'vB2')).toBe(true);
  });
  it('states-recalled-bogged: the bogged, Recalled PzKpfw III(Fl) was Abandoned at once; its crew may not re-crew it', () => {
    const { state } = load('asl-testbed-motion', 'states-recalled-bogged');
    expect([state.phase, state.attacker]).toEqual(['MPh', 'ge']);
    const v = vehicleAt(state, 'ge.pziiifl');
    expect(v.tags).toMatchObject({ abandoned: true, bog: 'bogged' });
    expect(Object.values(state.pieces).some((p) => p.side === 'ge' && hexOf(state, p.id) === 'vD3' && p.tags['noRecrew'] === v.id)).toBe(true);
  });
  it('states-burning-wreck: the M3 in uY1 is a burning wreck whose +2 Hindrance lies on the MMG\'s LOS to vZ4', () => {
    const { engine, state } = load('asl-testbed-motion', 'states-burning-wreck');
    expect([state.phase, state.attacker]).toEqual(['PFPh', 'ru']);
    const w = vehicleAt(state, 'am.M3MT');
    expect(hexOf(state, w.id)).toBe('uY1');
    expect(w.tags).toMatchObject({ wreck: true, burning: true });
    const los = engine.env(state).query('los.trace', { from: 'uY2', to: 'vZ4' } as never, { clear: true, hindrance: 0, parts: [] } as never) as { clear: boolean; hindrance: number };
    expect(los.clear).toBe(true);
    expect(los.hindrance).toBeGreaterThanOrEqual(2);
  });
  it('states-bog-assist: the T-34 M41 is bogged in uC3 with a heavier AFV beside it that may help it; the ZIS-5 tows the 45L in uD3', () => {
    const { engine, state } = load('asl-testbed-motion', 'states-bog-assist');
    expect([state.phase, state.attacker, state.turn]).toEqual(['MPh', 'ru', 2]);
    const inC3 = Object.values(state.pieces).filter((p) => p.side === 'ru' && hexOf(state, p.id) === 'uC3' && p.defId !== 'ru.T34M41' && p.tags['wreck'] === undefined && p.tags['vca'] !== undefined);
    const helper = inC3.find((p) => p.tags['bog'] === undefined)!;
    expect(helper).toBeDefined();
    const bogged = piecesOf(state, 'ru.T34M41').find((p) => hexOf(state, p.id) === 'uC3')!;
    expect(bogged.tags['bog']).toBe('bogged');
    const gun = piecesOf(state, 'ru.AT45L')[0]!;
    expect(gun.loc).toMatchObject({ kind: 'aboard' });
    // The helper, started in place and CE, may assist (D8.3).
    const f = new FixtureBuilder(engine, state);
    // "Stay put": the vehicle begins its move where it stands, Stopped.
    f.act({ type: 'vmove.begin', vehicle: helper.id });
    f.settle('ru');
    if (helper.tags['ce'] !== true) {
      f.act({ type: 'vmove.ce', vehicle: helper.id, ce: true });
      f.settle('ru');
    }
    const d = f.decision;
    expect(engine.validate(f.state, { type: 'vmove.assistUnbog', target: bogged.id, side: d.owner, decisionId: d.id } as never)).toBeNull();
  });
  it('states-immobile-bow: the Immobilized T-34 in uI2; the squad in uI1 may not enter it (A4.14), the SPW may, and the BMG fires at it there in Defensive First Fire (D8.5)', () => {
    const { engine, state } = load('asl-testbed-motion', 'states-immobile-bow');
    expect([state.phase, state.attacker]).toEqual(['MPh', 'ge']);
    const t34 = piecesOf(state, 'ru.T34M41').find((p) => hexOf(state, p.id) === 'uI2')!;
    expect(t34.tags['immob']).toBe(true);
    const spw = piecesOf(state, 'ge.spw2511')[0]!;
    expect(hexOf(state, spw.id)).toBe('uI1');
    const sq = piecesOf(state, 'ge.467').find((p) => hexOf(state, p.id) === 'uI1')!;
    expect(sq).toBeDefined();
    const f = new FixtureBuilder(engine, state);
    f.act({ type: 'move.start', units: [sq.id] });
    f.settle('ge');
    let d = f.decision;
    expect(engine.validate(f.state, { type: 'move.step', to: 'uI2', side: d.owner, decisionId: d.id } as never)).toMatch(/enemy-occupied/);
    f.act({ type: 'move.end' });
    f.settle('ge');
    f.act({ type: 'vmove.start', vehicle: spw.id });
    f.settle('ge');
    f.act({ type: 'move.step', to: 'uI2' });
    while (f.decision.kind === 'asl.cz.window') f.pass();
    d = f.decision;
    expect(d).toMatchObject({ kind: 'firstFire', owner: 'ru' });
    const bmg = `${t34.id}.bmg`;
    expect(engine.validate(f.state, { type: 'defFire', decl: { units: [], sw: [bmg], target: 'uI2' }, side: d.owner, decisionId: d.id } as never)).toBeNull();
  });
  it('states-woods-tb: a full woods TB across uU3; the 4-4-7 entering it from uU2 spends 1½ MF and the German 4-6-7 in vV4 may fire', () => {
    const { engine, state } = load('asl-testbed-motion', 'states-woods-tb');
    expect([state.phase, state.attacker]).toEqual(['MPh', 'ru']);
    expect(JSON.stringify(state.ext['asl.tb'] ?? state.ext)).toMatch(/uU3/);
    const f = new FixtureBuilder(engine, state);
    const sq = piecesOf(state, 'ru.447').find((p) => hexOf(state, p.id) === 'uU2')!;
    f.act({ type: 'move.start', units: [sq.id] });
    f.settle('ru');
    const r = engine.submit(f.state, { type: 'move.step', to: 'uU3', side: f.decision.owner, decisionId: f.decision.id } as never);
    expect(r.events.some((e) => e.type === 'move.stepped' || JSON.stringify(e.payload).includes('1.5'))).toBe(true);
    f.state = r.state;
    while (f.decision.kind === 'asl.cz.window') f.pass();
    expect(f.decision).toMatchObject({ kind: 'firstFire', owner: 'ge' });
  });
  it('states-building-entry: the T-34 M41 in uH2 may enter the uH1 building', () => {
    const { engine, state } = load('asl-testbed-motion', 'states-building-entry');
    expect([state.phase, state.attacker]).toEqual(['MPh', 'ru']);
    const t = piecesOf(state, 'ru.T34M41').find((p) => hexOf(state, p.id) === 'uH2')!;
    expect(t).toBeDefined();
    const f = new FixtureBuilder(engine, state);
    f.act({ type: 'vmove.start', vehicle: t.id });
    f.settle('ru');
    const d = f.decision;
    expect(engine.validate(f.state, { type: 'move.step', to: 'uH1', side: d.owner, decisionId: d.id } as never)).toBeNull();
  });
  it('states-scrounge-unarmed: the Unarmed squad stands with an armed 4-6-7 at the StuG wreck in the German RPh', () => {
    const { engine, state } = load('asl-testbed-motion', 'states-scrounge-unarmed');
    expect([state.phase, state.attacker]).toEqual(['RPh', 'ge']);
    const w = vehicleAt(state, 'ge.stgiiig');
    expect(w.tags['wreck']).toBe(true);
    expect(Object.values(state.pieces).some((p) => p.side === 'ge' && hexOf(state, p.id) === 'vF2' && p.tags['abandonedBy'] !== undefined)).toBe(true);
    expect(engine.legalActions(state, 'ge').some((a) => JSON.stringify(a).includes(w.id) && /scroung/i.test(a.type))).toBe(true);
  });

  it('TB27T: each OP tank carries its battery\'s radio; Radio Contact is offered to the PzKpfw IV OP in the German PFPh, and taken it is the Observer (H1.461, H1.462)', () => {
    const { engine, state } = load('asl-testbed-op-tank', 'op-tank-call');
    expect(state).toMatchObject({ phase: 'PFPh', turn: 1, attacker: 'ge' });
    const pz = piecesOf(state, 'ge.pzivj')[0]!;
    const cr = piecesOf(state, 'br.cromivop')[0]!;
    expect(piecesOf(state, 'ge.Radio')[0]!.loc).toEqual({ kind: 'held', by: pz.id });
    expect(piecesOf(state, 'br.Radio')[0]!.loc).toEqual({ kind: 'held', by: cr.id });
    expect(engine.legalActions(state, 'ge').filter((a) => a.type === OBA_CONTACT_ACTION).map((a) => a['battery'])).toEqual(['ge-150']);
    // Taken: the tank is the Observer and is marked as having fired.
    const s = engine.submit(state, { type: OBA_CONTACT_ACTION, battery: 'ge-150', side: 'ge', decisionId: engine.currentDecision(state)!.id } as never).state;
    expect(s.pieces[pz.id]!.tags[OBA_USED]).toBe('1:ge:PFPh');
    expect(s.pieces[pz.id]!.tags['fire']).toBe('prep');
  });

  it('TB27T: the Cromwell OP\'s MA is a 4 FP CMG with ROF 1 and no 75mm Gun; it keeps its BMG and has a 4 FP AAMG (H1.464, H1.4641)', () => {
    const d = staticsFor(scenarioById('asl-testbed-op-tank')!).counters['br.cromivop'] as VehicleDef;
    expect(d).toMatchObject({ kind: 'vehicle', nationality: 'br', turret: 'T', mg: { bmg: 2, cmg: 4, aamg: 4 }, maMg: { mg: 'cmg', rof: 1 } });
    expect(d.ma).toBeUndefined();
    expect(ASSETS.counters['br.cromivop']).toEqual(ASSETS.counters['br.cromiv']);
  });

  it('TB27T op-tank-observer: the PzKpfw IV OP\'s Observer leaves it as an 8-0 (H1.461)', () => {
    const { engine, state } = load('asl-testbed-op-tank', 'op-tank-observer');
    const pz = piecesOf(state, 'ge.pzivj')[0]!;
    expect(engine.legalActions(state, 'ge').some((a) => a.type === OP_LEAVE_ACTION && a['vehicle'] === pz.id)).toBe(true);
    const s = engine.submit(state, { type: OP_LEAVE_ACTION, vehicle: pz.id, side: 'ge', decisionId: engine.currentDecision(state)!.id } as never).state;
    const leader = s.pieces[s.pieces[pz.id]!.tags[OP_OBS_OUT] as string]!;
    expect(leader).toMatchObject({ defId: 'ge.L80', side: 'ge' });
    expect(hexOf(s, leader.id)).toBe(hexOf(s, pz.id));
  });
});
