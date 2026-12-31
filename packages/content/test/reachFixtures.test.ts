import { describe, expect, it } from 'vitest';
import type { Action, GameState, PieceId } from '@asl/engine';
import { PAX_RECOVER_TRIED, hwAfvIllegal, moveState, passengerRecoverIllegal, platoonFormIllegal, platoonOf, vehicleMgFirerIllegal, vehicleMgs, weaponsAboard } from '@asl/rules';
import { FixtureBuilder, fixtureActions, newGame, scenarioById, DEV_FIXTURES } from '../src';
import { slow } from '../../../testing/slow';
import { withoutSnipers } from './snipers';

/*
 * Dev fixtures for platoon, Impulse, vehicle smoke and hero positions that random play rarely reaches (ASLRB A9.22, A15.23,
 * D13.3, D13.6, D14.2, D14.211, D14.332). Each test checks that the position is there and that the choice the fixture is
 * for is offered by the engine, then takes it where the next step needs no dice.
 */

function load(fixture: string) {
  const fx = DEV_FIXTURES.find((f) => f.id === fixture)!;
  const g = newGame(withoutSnipers(scenarioById(fx.scenarioId)!), 'fixture-test');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, fixture)) state = g.engine.submit(state, a).state;
  const engine = g.engine;
  const box = { state };
  const act = (a: Record<string, unknown>) => {
    const d = engine.currentDecision(box.state)!;
    const full = { ...a, side: d.owner, decisionId: d.id } as unknown as Action;
    expect(engine.validate(box.state, full)).toBeNull();
    box.state = engine.submit(box.state, full).state;
  };
  return { engine, box, act, env: () => engine.env(box.state) };
}
const ofDef = (s: GameState, def: string) => Object.values(s.pieces).filter((p) => p.defId === def).sort((a, b) => (a.id < b.id ? -1 : 1));
const hexOf = (s: GameState, id: PieceId) => (s.pieces[id]!.loc.kind === 'hex' ? (s.pieces[id]!.loc as { hex: string }).hex : null);
const strip = (a: Action) => {
  const { side: _s, decisionId: _d, ...rest } = a as unknown as Record<string, unknown>;
  return rest;
};

describe('platoon dev fixtures for rarely reached choices (ASLRB D14)', () => {
  it(
    'platoon-setup-full: three AFV form a platoon at setup, a fourth is refused, a second platoon is accepted (D14.2)',
    () => {
      const { engine, box, env } = load('platoon-setup-full');
      expect(engine.currentDecision(box.state)).toMatchObject({ kind: 'setup', owner: 'ge' });
      const iv = ofDef(box.state, 'ge.pzivh').map((p) => p.id);
      const [stug, p3] = [ofDef(box.state, 'ge.stgiiig')[0]!.id, ofDef(box.state, 'ge.pziiin')[0]!.id];
      expect(iv).toHaveLength(3);
      const where = { [iv[0]!]: 'vK2', [iv[1]!]: 'vK3', [iv[2]!]: 'vK4', [stug]: 'vL2', [p3]: 'vL3' };
      const base = strip(engine.legalActions(box.state, 'ge').find((a) => a.type === 'setup.place')!);
      const d = engine.currentDecision(box.state)!;
      const place = (platoons: PieceId[][]) => ({ ...base, placements: { ...(base['placements'] as object), ...where }, platoons, side: 'ge', decisionId: d.id }) as unknown as Action;
      expect(engine.validate(box.state, place([iv]))).toBeNull();
      expect(engine.validate(box.state, place([[...iv, stug]]))).toMatch(/two or three AFV/);
      expect(platoonFormIllegal(env(), 'ge', [...iv, stug], { setup: true, at: where })).toMatch(/two or three AFV/);
      expect(engine.validate(box.state, place([iv, [stug, p3]]))).toBeNull();
    },
    slow(60_000),
  );

  it(
    'platoon-fire-lane: the first Impulse window of a CE platoon offers the MMG a Fire Lane along its hex grain (A9.22, D14.32)',
    () => {
      const { engine, box, act, env } = load('platoon-fire-lane');
      expect(box.state).toMatchObject({ turn: 1, phase: 'MPh', attacker: 'ru' });
      const t34 = ofDef(box.state, 'ru.T34M41').filter((p) => p.loc.kind === 'hex').map((p) => p.id);
      expect(t34.map((id) => hexOf(box.state, id))).toEqual(['uS7', 'uT7', 'uU8']);
      for (const id of t34) expect(box.state.pieces[id]!.tags['ce']).toBe(true);
      const pl = platoonOf(env(), t34[0]!)!;
      expect(pl.members).toHaveLength(3);
      act({ type: 'platoon.move', platoon: pl.id });
      let lanes: Action[] = [];
      for (const v of [...pl.members].sort()) {
        act({ type: 'platoon.act', vehicle: v });
        act({ type: 'vmove.start', vehicle: v });
        if (engine.currentDecision(box.state)?.kind === 'firstFire') break;
      }
      expect(engine.currentDecision(box.state)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
      lanes = engine.legalActions(box.state, 'ge').filter((a) => a.type === 'defFire' && (a as unknown as { decl: { fireLane?: unknown } }).decl.fireLane);
      expect(lanes.length).toBeGreaterThan(0);
      expect(moveState(env())?.hex).toBe('uS7');
    },
    slow(60_000),
  );

  it(
    'platoon-hw-partial: a Human Wave takes the T-34 its leader begins beneath, refuses one beneath no HW unit, and the rest of the platoon is left behind (D14.332)',
    () => {
      const { engine, box, act, env } = load('platoon-hw-partial');
      expect(box.state).toMatchObject({ turn: 1, phase: 'MPh', attacker: 'ru' });
      const t34 = ofDef(box.state, 'ru.T34M41').filter((p) => p.loc.kind === 'hex').map((p) => p.id);
      expect(platoonOf(env(), t34[0]!)?.members).toHaveLength(3);
      const hw = engine.legalActions(box.state, 'ru').find((a) => a.type === 'hw.declare') as unknown as { units: PieceId[] } & Action;
      expect(hw).toBeTruthy();
      expect(hwAfvIllegal(env(), 'ru', hw.units, [t34[0]!])).toBeNull();
      expect(hwAfvIllegal(env(), 'ru', hw.units, [t34[2]!])).toMatch(/No HW Unit begins its MPh beneath/);
      act({ ...strip(hw), afv: [t34[0]!] });
      for (const id of t34) expect(platoonOf(env(), id) ?? null).toBeNull();
      expect(engine.currentDecision(box.state)).toMatchObject({ owner: 'ru' });
      expect(box.state.phase).toBe('MPh');
    },
    slow(60_000),
  );

  it(
    'platoon-motion-near: a German move into the open in LOS gives each T-34 of the platoon a Motion attempt at +3 (D14.211)',
    () => {
      const { engine, box, act, env } = load('platoon-motion-near');
      expect(box.state).toMatchObject({ turn: 1, phase: 'MPh', attacker: 'ge' });
      const sq = ofDef(box.state, 'ge.467')[1]!.id;
      expect(hexOf(box.state, sq)).toBe('uN8');
      act({ type: 'move.start', units: [sq] });
      act({ type: 'move.step', to: 'uO9' });
      expect(engine.currentDecision(box.state)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
      const motion = engine.legalActions(box.state, 'ru').filter((a) => a.type === 'defMotion') as unknown as { vehicle: PieceId }[];
      expect(motion.map((a) => a.vehicle).sort()).toEqual(ofDef(box.state, 'ru.T34M41').filter((p) => p.loc.kind === 'hex').map((p) => p.id));
      expect(env().query('vehicle.motionDrm', { vehicle: motion[0]!.vehicle }, 0)).toBe(3);
    },
    slow(60_000),
  );
});

describe('vehicle smoke dev fixtures (ASLRB D13.3, D13.6)', () => {
  it(
    'smoke-sm-moved: the M4A3 has moved and stopped, is a Moving Target, and its Smoke Mortar is still offered (D13.3)',
    () => {
      const { engine, box } = load('smoke-sm-moved');
      expect(box.state).toMatchObject({ turn: 2, phase: 'MPh', attacker: 'am' });
      const m4 = ofDef(box.state, 'am.M4A3')[0]!;
      expect(hexOf(box.state, m4.id)).not.toBe('uY9');
      expect(m4.tags['movingTarget']).toBe(true);
      expect(engine.legalActions(box.state, 'am').some((a) => a.type === 'vmove.smoke')).toBe(true);
    },
    slow(90_000),
  );

  it(
    'smoke-sm-dff: a German move in the stopped M4A3\'s LOS offers it a Smoke Mortar as Defensive First Fire (D13.32)',
    () => {
      const { engine, box, act } = load('smoke-sm-dff');
      expect(box.state).toMatchObject({ turn: 1, phase: 'MPh', attacker: 'ge' });
      const sq = ofDef(box.state, 'ge.447')[0]!.id;
      expect(hexOf(box.state, sq)).toBe('uP9');
      act({ type: 'move.start', units: [sq] });
      act({ type: 'move.step', to: 'uQ9' });
      expect(engine.currentDecision(box.state)).toMatchObject({ kind: 'firstFire', owner: 'am' });
      expect(engine.legalActions(box.state, 'am').filter((a) => a.type === 'defSmoke').length).toBeGreaterThan(0);
    },
    slow(90_000),
  );

  it(
    'smoke-sp: the CE M8 has entered and may use its Smoke Pots (D13.6)',
    () => {
      const { engine, box } = load('smoke-sp');
      expect(box.state).toMatchObject({ turn: 1, phase: 'MPh', attacker: 'am' });
      const m8 = ofDef(box.state, 'am.M8AC')[0]!;
      expect(hexOf(box.state, m8.id)).toBe('uGG1');
      expect(m8.tags['ce']).toBe(true);
      expect(engine.legalActions(box.state, 'am').some((a) => a.type === 'vmove.smoke')).toBe(true);
    },
    slow(60_000),
  );
});

describe('hero dev fixture (ASLRB A15.23)', () => {
  it(
    'hero-rider-aamg: the heroic Rider fires the PzKpfw IVJ AAMG, which no one else aboard may fire, and the next Player Turn plays on',
    () => {
      const { engine, box, act, env } = load('hero-rider-aamg');
      expect(box.state).toMatchObject({ turn: 2, phase: 'PFPh', attacker: 'ge' });
      const leader = ofDef(box.state, 'ge.L91')[0]!;
      const iv = ofDef(box.state, 'ge.pzivj')[0]!;
      expect(leader.tags['heroic']).toBe(true);
      expect(leader.loc).toMatchObject({ kind: 'aboard', by: iv.id, as: 'rider' });
      expect(hexOf(box.state, ofDef(box.state, 'am.M8AC')[0]!.id)).toBe('uR2');
      const aamg = vehicleMgs(env(), iv.id).aamg!.id;
      expect(vehicleMgFirerIllegal(env(), iv.id, leader.id, aamg, 'prep')).toBeNull();
      const d = engine.currentDecision(box.state)!;
      expect(engine.validate(box.state, { type: 'fire', decl: { units: [], sw: [aamg], target: 'uR2' }, side: 'ge', decisionId: d.id } as unknown as Action)).toMatch(/Crew Exposed/);
      act({ type: 'fire', decl: { units: [], sw: [aamg], target: 'uR2', vehicleMgBy: { [aamg]: leader.id } } });
      expect(box.state.phase).toBe('PFPh');
    },
    slow(90_000),
  );
});

describe('Recovery aboard dev fixture (ASLRB D6.4, D6.31)', () => {
  it(
    'transports-recover-aboard: the Passenger may Recover the LMG lying in its halftrack, once a MPh; the try is forgotten by the next MPh',
    () => {
      const { engine, box, act, env } = load('transports-recover-aboard');
      expect(box.state).toMatchObject({ turn: 1, phase: 'MPh', attacker: 'ge' });
      const ht = ofDef(box.state, 'ge.spw2511')[0]!;
      const sq = ofDef(box.state, 'ge.467')[0]!;
      expect(sq.loc).toMatchObject({ kind: 'aboard', by: ht.id });
      const lmg = weaponsAboard(env(), ht.id);
      expect(lmg.map((w) => w.defId)).toEqual(['ge.LMG']);
      // A Passenger's MF are spent during its vehicle's move (D6.5): the halftrack is taken up first.
      act({ type: 'vmove.begin', vehicle: ht.id });
      expect(engine.legalActions(box.state, 'ge').filter((a) => a.type === 'passenger.recover').map(strip)).toEqual([{ type: 'passenger.recover', unit: sq.id, sw: lmg[0]!.id }]);
      act({ type: 'passenger.recover', unit: sq.id, sw: lmg[0]!.id });
      const got = box.state.pieces[lmg[0]!.id]!.loc;
      if (got.kind === 'held') expect(got.by).toBe(sq.id);
      else expect(passengerRecoverIllegal(env(), sq.id, lmg[0]!.id)).toMatch(/Already attempted/);
      // The Recovery MF drew Defensive First Fire (A8.1): passed, and the move ended.
      while (engine.currentDecision(box.state)?.kind === 'firstFire') act({ type: 'defPass' });
      act({ type: 'vmove.end' });
      // On into the next German MPh: the try is gone and the halftrack and its squad still move.
      const f = new FixtureBuilder(engine, box.state);
      f.until('MPh', { turn: 2, attacker: 'ge' });
      expect(f.state.pieces[lmg[0]!.id]!.tags[PAX_RECOVER_TRIED]).toBeUndefined();
      expect(f.engine.legalActions(f.state, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === ht.id)).toBe(true);
    },
    slow(90_000),
  );

  it('only a halftrack, Carrier or unarmored vehicle keeps a SW set up loose in it (D6.4)', () => {
    const g = newGame(withoutSnipers(scenarioById('asl-testbed-transports')!), 'fixture-test');
    const f = new FixtureBuilder(g.engine, g.state);
    const [pz, sq] = [f.unit('ge', 'ge.pzivh'), f.unit('ge', 'ge.467', 1)];
    const lmg = Object.values(f.state.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === sq)!.id;
    expect(() => f.setup('ge', { [pz]: 'wW8', [sq]: 'wW8' }, {}, { noCz: 'all', aboard: { [lmg]: { vehicle: pz } } })).toThrow(/halftrack or Carrier/);
    expect(() => f.setup('ge', { [sq]: 'wR8', [f.unit('ge', 'ge.spw2511', 1)]: 'wQ8' }, {}, { noCz: 'all', aboard: { [lmg]: { vehicle: f.unit('ge', 'ge.spw2511', 1) } } })).toThrow(/another hex/);
  });
});

describe('a Fire Lane laid at a platoon Impulse end (ASLRB A9.222, A8.2, D14.32)', () => {
  it(
    'platoon-fire-lane: the lane laid at B attacks A, whose window was left, at once; after the Pass neither the lane nor B\'s own Residual FP attacks B again',
    () => {
      const { engine, box, act, env } = load('platoon-fire-lane');
      const t34 = ofDef(box.state, 'ru.T34M41').filter((p) => p.loc.kind === 'hex').map((p) => p.id);
      const [a, b, c] = t34 as [PieceId, PieceId, PieceId];
      const pl = platoonOf(env(), a)!;
      act({ type: 'platoon.move', platoon: pl.id });
      for (const v of [...pl.members].sort()) {
        if (engine.currentDecision(box.state)?.kind === 'firstFire') break;
        act({ type: 'platoon.act', vehicle: v });
        act({ type: 'vmove.start', vehicle: v });
      }
      expect(moveState(env())?.hex).toBe('uS7');
      const events: { type: string; payload: Record<string, unknown> }[] = [];
      const run = (x: Record<string, unknown>) => {
        const d = engine.currentDecision(box.state)!;
        const full = { ...x, side: d.owner, decisionId: d.id } as unknown as Action;
        expect(engine.validate(box.state, full)).toBeNull();
        const t = engine.submit(box.state, full);
        box.state = t.state;
        events.push(...(t.events as never[]));
      };
      run({ type: 'platoon.window', vehicle: b });
      expect(moveState(env())?.hex).toBe('uT7');
      const shot = engine.legalActions(box.state, 'ge').find((x) => x.type === 'defFire' && (x as unknown as { decl: { fireLane?: unknown; target: string } }).decl.fireLane && (x as unknown as { decl: { target: string } }).decl.target === 'uT7')!;
      run(strip(shot));
      // The Russian declines any Gun Duel the shot offers (C2.2401).
      while (engine.currentDecision(box.state)?.owner === 'ru') run(strip(engine.legalActions(box.state, 'ru').find((x) => x.type === 'gunDuel.decline') ?? engine.legalActions(box.state, 'ru')[0]!));
      const place = engine.legalActions(box.state, 'ge').filter((x) => x.type === 'fireLane.place' && x['to'] === 'uU8')[0];
      expect(place).toBeTruthy();
      const at = events.length;
      run(strip(place!));
      const laneAttacks = (from: number) => events.slice(from).filter((e) => e.type === 'sk1.fire.attack' && JSON.stringify(e.payload).includes('asl.fireLane')).map((e) => (e.payload['attack'] as { target: string }).target);
      // A9.222: at once on A in S7, whose window the DEFENDER left; not on B, the lane's own target.
      expect(laneAttacks(at)).toEqual(['uS7']);
      // Turn to C, then pass: the windows still to come (A's and B's again) make no Residual FP or lane attack on them.
      while (engine.currentDecision(box.state)?.owner === 'ge' && engine.legalActions(box.state, 'ge').some((x) => x.type === 'platoon.window' && x['vehicle'] === c)) run({ type: 'platoon.window', vehicle: c });
      while (engine.currentDecision(box.state)?.owner === 'ge' && !engine.legalActions(box.state, 'ge').some((x) => x.type === 'platoon.pass')) run(strip(engine.legalActions(box.state, 'ge').find((x) => x.type === 'defPass' || x.type === 'rofChoice') ?? engine.legalActions(box.state, 'ge')[0]!));
      const passed = events.length;
      run({ type: 'platoon.pass' });
      const after = events.slice(passed).filter((e) => e.type === 'sk1.fire.attack').map((e) => (e.payload['attack'] as { target: string }).target);
      expect(after.filter((h) => h === 'uT7' || h === 'uS7')).toEqual([]);
      // On into the next Impulse: the platoon still moves.
      expect(engine.currentDecision(box.state)).toMatchObject({ owner: 'ru' });
    },
    slow(90_000),
  );
});
