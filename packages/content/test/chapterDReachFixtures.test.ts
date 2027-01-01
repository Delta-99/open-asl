import { describe, expect, it } from 'vitest';
import type { Engine, GameEvent, GameState } from '@asl/engine';
import { AL_IFT, OVR_PREVENTION, buildAttack, moveState, rearmable, statics, vehicleMgFirerIllegal, vehicleMgs } from '@asl/rules';
import { fixtureActions, newGame, scenarioById } from '../src';
import { slow } from '../../../testing/slow';
import { withoutSnipers } from './snipers';

/*
 * Chapter D positions that play and the other fixtures rarely reach: an Immobile AFV's bow weapon at a unit entering from
 * outside its VCA (D8.5), scrounging for two Unarmed units (D10.5), Armored Assault cover in the DFPh (D9.31), an Armored
 * Cupola's Fire Lane (A9.22, D9.5), an Armor Leader's halftrack Fire Group (D6.65), a SMC manning an Abandoned halftrack
 * (A21.22, D5.343), a CC capture attempt on an Abandoned AFV (A21.2, A11.52), an Overrun after Bounding First Fire (D7.1) and
 * of a Location with no Personnel (A9.74), Smoke Pots when Buttoned Up (D13.33), a squad Rider beside a heroic one
 * (A15.23) and a first-hex woods entry (B13.41, D2.7). Each test reaches the position and checks the choice it is there for.
 */

function load(scenario: string, fixture: string) {
  const g = newGame(withoutSnipers(scenarioById(scenario)!), 'fixture-test');
  let s = g.state;
  for (const a of fixtureActions(g.engine, g.state, fixture)) s = g.engine.submit(s, a).state;
  return { engine: g.engine, s };
}
const idOf = (s: GameState, def: string, side: string, n = 1) =>
  Object.values(s.pieces)
    .filter((p) => p.defId === def && p.side === side)
    .map((p) => p.id)
    .sort()[n - 1]!;
const hexOf = (s: GameState, id: string) => {
  const l = s.pieces[id]!.loc;
  return l.kind === 'hex' ? l.hex : l.kind;
};
const at = (s: GameState, def: string, hex: string) => Object.values(s.pieces).find((p) => p.defId === def && p.loc.kind === 'hex' && p.loc.hex === hex)!.id;
const why = (engine: Engine, s: GameState, side: string, a: Record<string, unknown>) => engine.validate(s, { ...a, side, decisionId: engine.currentDecision(s)!.id } as never);
const submit = (engine: Engine, s: GameState, side: string, a: Record<string, unknown>) => {
  expect(why(engine, s, side, a), JSON.stringify(a)).toBeNull();
  return engine.submit(s, { ...a, side, decisionId: engine.currentDecision(s)!.id } as never);
};
/** Answer every decision not `side`'s own (and any "?" window) with its pass, collecting the events. */
function drain(engine: Engine, s: GameState, side: string, events: GameEvent[] = []): GameState {
  for (let guard = 0; guard < 50; guard++) {
    const d = engine.currentDecision(s);
    if (!d || (d.owner === side && d.kind !== 'asl.cz.window' && d.kind !== 'gunDuel')) return s;
    const legal = engine.legalActions(s, d.owner);
    const a =
      d.kind === 'asl.cz.window'
        ? { type: 'cz.window', choice: (d.data as { fallback: unknown }).fallback }
        : (legal.find((x) => ['defPass', 'gunDuel.decline', 'ovr.preventPass'].includes(x.type)) ?? legal.find((x) => /pass|decline|done/i.test(x.type)));
    if (!a) throw new Error(`no pass for ${d.kind}`);
    const r = engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as never);
    events.push(...r.events);
    s = r.state;
  }
  return s;
}
const liveDrm = (trace: { id: string; suppressedBy?: unknown }[]) => trace.filter((t) => !t.suppressedBy).map((t) => t.id);

describe('Chapter D reach fixtures', () => {
  it(
    'TB29 states-immobile-bow-flank: the Immobile T-34\'s BMG is refused at the SPW entering from outside its VCA, its CMG is not (D8.5)',
    () => {
      const { engine, s } = load('asl-testbed-motion', 'states-immobile-bow-flank');
      expect(s).toMatchObject({ phase: 'MPh', attacker: 'ge' });
      const spw = idOf(s, 'ge.spw2511', 'ge');
      const t34 = at(s, 'ru.T34M41', 'uI2');
      expect(hexOf(s, spw)).toBe('uI1');
      expect(s.pieces[t34]!.tags['immob']).toBe(true);
      let t = drain(engine, submit(engine, s, 'ge', { type: 'vmove.start', vehicle: spw }).state, 'ge');
      t = drain(engine, submit(engine, t, 'ge', { type: 'move.step', to: 'uI2' }).state, 'ru');
      expect(engine.currentDecision(t)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
      const mgs = vehicleMgs(engine.env(t), t34);
      expect(why(engine, t, 'ru', { type: 'defFire', decl: { units: [], sw: [mgs.bmg!.id], target: 'uI2' } })).toMatch(/from within its VCA \(ASLRB D8\.5\)/);
      expect(why(engine, t, 'ru', { type: 'defFire', decl: { units: [], sw: [mgs.cmg!.id], target: 'uI2' } })).toBeNull();
    },
    slow(90_000),
  );

  it(
    'TB29 states-scrounge-two-unarmed: either Unarmed squad may be named to be rearmed from the StuG wreck; the dr decides (D10.5, A20.551)',
    () => {
      const { engine, s } = load('asl-testbed-motion', 'states-scrounge-two-unarmed');
      expect(s).toMatchObject({ phase: 'RPh', turn: 2, attacker: 'ge' });
      const wreck = idOf(s, 'ge.stgiiig', 'ge');
      expect(s.pieces[wreck]!.tags['wreck']).toBe(true);
      const unarmed = rearmable(engine.env(s), s.pieces[wreck]!, 'ge').map((p) => p.id);
      expect(unarmed).toHaveLength(2);
      const armed = Object.values(s.pieces).find((p) => p.defId === 'ge.467' && hexOf(s, p.id) === 'vF2' && !unarmed.includes(p.id))!.id;
      for (const rearm of unarmed) expect(why(engine, s, 'ge', { type: 'rally.scrounge', unit: armed, vehicle: wreck, rearm })).toBeNull();
      expect(why(engine, s, 'ge', { type: 'rally.scrounge', unit: armed, vehicle: wreck, rearm: armed })).toMatch(/Unarmed unit/);
      const r = submit(engine, s, 'ge', { type: 'rally.scrounge', unit: armed, vehicle: wreck, rearm: unarmed[1] });
      const ev = r.events.find((e) => e.type === 'asl.scrounge.vehicle')!.payload as { dr: number; rearmed?: string };
      if (ev.dr <= 3) expect(ev.rearmed).toBe(unarmed[1]);
      else expect(ev.rearmed).toBeUndefined();
      expect(r.state.pieces[wreck]!.tags['scrounged']).toBe(true);
    },
    slow(90_000),
  );

  it(
    'TB29 states-aa-dfph: in the German DFPh the 4-6-7 that came in by Armored Assault keeps the Stopped PzKpfw IVH\'s +1 (D9.31)',
    () => {
      const { engine, s } = load('asl-testbed-motion', 'states-aa-dfph');
      expect(s).toMatchObject({ phase: 'DFPh', turn: 1, attacker: 'ge' });
      const [tank, sq] = [idOf(s, 'ge.pzivh', 'ge', 1), idOf(s, 'ge.467', 'ge', 1)];
      expect([hexOf(s, tank), hexOf(s, sq)]).toEqual(['vI7', 'vI7']);
      expect(s.pieces[sq]!.tags['armoredAssaulted']).toBe(tank);
      const mmg = Object.values(s.pieces).find((p) => p.defId === 'ru.MMG')!.id;
      const firer = (s.pieces[mmg]!.loc as { by: string }).by;
      const decl = { units: [firer], sw: [mmg], target: 'vI7' };
      expect(why(engine, s, 'ru', { type: 'fire', decl })).toBeNull();
      const env = engine.env(s);
      const attack = buildAttack(env, decl as never, 'final', 'ru');
      expect(liveDrm(env.explain('fire.unitDrm', { attack, unit: sq }, 0).trace)).toContain('sk3.drm.afv-cover');
    },
    slow(90_000),
  );

  it(
    'TB29D cupola-fire-lane: the Armored Cupola\'s CMG may lay a Fire Lane at a squad walking up its hex grain (A9.22, D9.5)',
    () => {
      const { engine, s } = load('asl-testbed-motion-dug-in', 'cupola-fire-lane');
      expect(s).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'ru' });
      const cupola = idOf(s, 'ge.cupola.pzivh', 'ge');
      expect(hexOf(s, cupola)).toBe('vI4');
      const cmg = vehicleMgs(engine.env(s), cupola).cmg!.id;
      const sq = at(s, 'ru.447', 'uI1');
      let t = drain(engine, submit(engine, s, 'ru', { type: 'move.start', units: [sq] }).state, 'ru');
      for (const to of ['vI10', 'vI9']) t = drain(engine, submit(engine, t, 'ru', { type: 'move.step', to }).state, 'ru');
      t = submit(engine, t, 'ru', { type: 'move.step', to: 'vI8' }).state;
      for (let d = engine.currentDecision(t); d?.kind === 'asl.cz.window'; d = engine.currentDecision(t))
        t = engine.submit(t, { type: 'cz.window', choice: (d.data as { fallback: unknown }).fallback, side: d.owner, decisionId: d.id } as never).state;
      expect(engine.currentDecision(t)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
      expect(why(engine, t, 'ge', { type: 'defFire', decl: { units: [], sw: [cmg], target: 'vI8', fireLane: [cmg] } })).toBeNull();
    },
    slow(90_000),
  );

  it(
    "TB29 states-al-halftrack-fg: the Armor Leader's -1 goes on his CE SPW's Fire Group with the 4-6-7, only when he directs it (D6.65, D3.44)",
    () => {
      const { engine, s } = load('asl-testbed-motion', 'states-al-halftrack-fg');
      expect(s).toMatchObject({ phase: 'PFPh', turn: 1, attacker: 'ge' });
      const spw = idOf(s, 'ge.spw2511', 'ge');
      expect(s.pieces[spw]!.tags['ce']).toBe(true);
      const sq = at(s, 'ge.467', 'vI4');
      const aamg = vehicleMgs(engine.env(s), spw).aamg!.id;
      const env = engine.env(s);
      const fg = { units: [sq], sw: [aamg], target: 'uI1', armorLeader: true };
      expect(why(engine, s, 'ge', { type: 'fire', decl: fg })).toBeNull();
      expect(liveDrm(env.explain('fire.drm', { attack: buildAttack(env, fg as never, 'prep', 'ge') }, 0).trace)).toContain(AL_IFT);
      // The squad alone is no halftrack Fire Group: he may not direct it (D6.65 "only if their FP is added").
      expect(why(engine, s, 'ge', { type: 'fire', decl: { units: [sq], sw: [], target: 'uI1', armorLeader: true } })).toMatch(/D6\.65/);
      // Not declared as directed: no leadership.
      const plain = { units: [sq], sw: [aamg], target: 'uI1' };
      expect(liveDrm(env.explain('fire.drm', { attack: buildAttack(env, plain as never, 'prep', 'ge') }, 0).trace)).not.toContain(AL_IFT);
    },
    slow(90_000),
  );

  it(
    'TB29 states-smc-crew: the 8-1 beside the Abandoned SPW mans it as a lone SMC crew (D5.42, A21.22, D5.343)',
    () => {
      const { engine, s } = load('asl-testbed-motion', 'states-smc-crew');
      expect(s).toMatchObject({ phase: 'MPh', turn: 2, attacker: 'ge' });
      const [spw, l81] = [idOf(s, 'ge.spw2511', 'ge'), idOf(s, 'ge.L81', 'ge')];
      expect(s.pieces[spw]!.tags['abandoned']).toBe(true);
      expect([hexOf(s, spw), hexOf(s, l81)]).toEqual(['vK4', 'vK4']);
      const t = drain(engine, submit(engine, s, 'ge', { type: 'move.reenter', crew: l81, vehicle: spw }).state, 'ge');
      expect(t.pieces[l81]!.loc).toMatchObject({ kind: 'aboard', by: spw, as: 'crew' });
      expect(t.pieces[spw]!.tags).toMatchObject({ tempCrew: 'smc' });
      expect(t.pieces[spw]!.tags['abandoned']).toBeUndefined();
    },
    slow(90_000),
  );

  it(
    'TB29 states-cc-capture: the 4-4-7 beside the Abandoned SPW and its crew may attack either, or attempt to capture either (A21.2, A11.52)',
    () => {
      const { engine, s } = load('asl-testbed-motion', 'states-cc-capture');
      expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccDeclare', owner: 'ru' });
      expect(s).toMatchObject({ phase: 'CCPh', turn: 2, attacker: 'ru' });
      const spw = idOf(s, 'ge.spw2511', 'ge');
      expect(s.pieces[spw]!.tags['abandoned']).toBe(true);
      expect(hexOf(s, spw)).toBe('vI10');
      const attacks = engine.legalActions(s, 'ru').filter((a) => a.type === 'cc.declare').map((a) => (a['attacks'] as { targets: string[]; capture?: true }[])[0]);
      expect(attacks).toContainEqual(expect.objectContaining({ targets: [spw], capture: true }));
      expect(attacks.some((x) => x && x.targets[0] !== spw && x.capture)).toBe(true);
    },
    slow(90_000),
  );

  it(
    'TB29O ovr-open: after the PzKpfw IVH fires Bounding First Fire, its Overrun of u U1 is refused (D7.1, D7.13)',
    () => {
      const { engine, s } = load('asl-testbed-motion-overrun', 'ovr-open');
      const tank = idOf(s, 'ge.pzivh', 'ge', 1);
      expect(hexOf(s, tank)).toBe('vU10');
      let t = drain(engine, submit(engine, s, 'ge', { type: 'vmove.start', vehicle: tank }).state, 'ge');
      expect(why(engine, t, 'ge', { type: 'move.step', to: 'uU1', vovr: {} })).toBeNull();
      const bff = engine.legalActions(t, 'ge').find((a) => a.type === 'vmove.bff' && (a['shot'] as { target: string }).target === 'uU2')!;
      t = drain(engine, submit(engine, t, 'ge', { type: 'vmove.bff', shot: bff['shot'] }).state, 'ge');
      expect(why(engine, t, 'ge', { type: 'move.step', to: 'uU1', vovr: {} })).toMatch(/Bounding First Fire this MPh: no OVR \(ASLRB D7\.1, D7\.13\)/);
      expect(engine.legalActions(t, 'ge').some((a) => a.type === 'move.step' && a['vovr'])).toBe(false);
    },
    slow(90_000),
  );

  it(
    'TB29O ovr-no-gun: the T-34 overruns the German 4-6-7 in v X4; the German card holds no Gun, so no OVR Prevention window opens (C5.64)',
    () => {
      const { engine, s } = load('asl-testbed-motion-overrun', 'ovr-no-gun');
      expect(s).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'ru' });
      const tank = idOf(s, 'ru.T34M41', 'ru', 1);
      at(s, 'ge.467', 'vX4');
      expect(moveState(engine.env(s))?.units).toEqual([tank]);
      expect(statics(engine.env(s)).scenario.forces.filter((f) => f.side === 'ge').flatMap((f) => f.units.flatMap((u) => [u.def, ...(u.withSw ?? [])])).some((d) => statics(engine.env(s)).counters[d]?.kind === 'gun')).toBe(false);
      let t = drain(engine, s, 'ru');
      expect(why(engine, t, 'ru', { type: 'move.step', to: 'vX4', vovr: {} })).toBeNull();
      const r = submit(engine, t, 'ru', { type: 'move.step', to: 'vX4', vovr: {} });
      const kinds: string[] = [];
      const after: string[] = [];
      t = r.state;
      for (let d = engine.currentDecision(t); d && d.owner === 'ge'; d = engine.currentDecision(t)) {
        kinds.push(d.kind);
        expect(d.kind).not.toBe(OVR_PREVENTION);
        const legal = engine.legalActions(t, 'ge');
        const a = legal.find((x) => ['defPass', 'gunDuel.decline', 'ovr.reactionPass', 'ovr.preventPass'].includes(x.type)) ?? legal.find((x) => /pass|decline|done/i.test(x.type));
        if (!a) break;
        const rr = engine.submit(t, { ...a, side: 'ge', decisionId: d.id } as never);
        after.push(...rr.events.map((e) => e.type));
        t = rr.state;
      }
      expect(kinds).not.toContain(OVR_PREVENTION);
      expect(hexOf(t, tank)).toBe('vX4');
      // The German is asked only its Defensive First Fire at the entry; the OVR attack then resolves with no Prevention question.
      expect(kinds).toEqual(['firstFire']);
      expect(r.events.map((e) => e.type)).toContain('asl.ovr.declared');
      expect(after).toEqual(expect.arrayContaining(['sk1.fire.attack', 'asl.ovr.resolved']));
    },
    slow(90_000),
  );

  it(
    'TB29O ovr-no-personnel: the PzKpfw IVH overruns the LMG left alone in u U1; it is destroyed and the OVR DR is for "no Personnel" (A9.74, D7.17)',
    () => {
      const { engine, s } = load('asl-testbed-motion-overrun', 'ovr-no-personnel');
      expect(s).toMatchObject({ phase: 'MPh', attacker: 'ge' });
      const tank = idOf(s, 'ge.pzivh', 'ge', 1);
      const lmg = idOf(s, 'ru.LMG', 'ru');
      expect(hexOf(s, tank)).toBe('vU10');
      expect(hexOf(s, lmg)).toBe('uU1');
      expect(Object.values(s.pieces).filter((p) => p.side === 'ru' && hexOf(s, p.id) === 'uU1').map((p) => p.id)).toEqual([lmg]);
      const events: GameEvent[] = [];
      let t = drain(engine, submit(engine, s, 'ge', { type: 'vmove.start', vehicle: tank }).state, 'ge');
      const r = submit(engine, t, 'ge', { type: 'move.step', to: 'uU1', vovr: {} });
      events.push(...r.events);
      t = drain(engine, r.state, 'ge', events);
      expect(events.some((e) => e.type === 'dice.rolled' && /\(no Personnel\)/.test((e.payload as { label: string }).label))).toBe(true);
      expect(events).toContainEqual(expect.objectContaining({ type: 'asl.ovr.resolved', payload: expect.objectContaining({ empty: true }) }));
      expect(t.pieces[lmg]!.loc.kind).toBe('eliminated');
    },
    slow(90_000),
  );

  it(
    'TB26 smoke-sp: the M8\'s Smoke Pots are offered CE and refused once it Buttons Up (D13.33)',
    () => {
      const { engine, s } = load('asl-testbed-ordnance', 'smoke-sp');
      const m8 = idOf(s, 'am.M8AC', 'am');
      expect(s.pieces[m8]!.tags['ce']).toBe(true);
      expect(why(engine, s, 'am', { type: 'vmove.smoke' })).toBeNull();
      const t = drain(engine, submit(engine, s, 'am', { type: 'vmove.ce', vehicle: m8, ce: false }).state, 'am');
      expect(why(engine, t, 'am', { type: 'vmove.smoke' })).toMatch(/Smoke Pots need a Crew Exposed crew/);
      expect(engine.legalActions(t, 'am').some((a) => a.type === 'vmove.smoke')).toBe(false);
    },
    slow(90_000),
  );

  it(
    'TB26 hero-rider-squad: of the two Riders on the PzKpfw IVJ only the hero may fire its AAMG (A15.23)',
    () => {
      const { engine, s } = load('asl-testbed-ordnance', 'hero-rider-squad');
      expect(s).toMatchObject({ phase: 'PFPh', turn: 2, attacker: 'ge' });
      const iv = idOf(s, 'ge.pzivj', 'ge');
      const [leader, sq] = [idOf(s, 'ge.L91', 'ge'), idOf(s, 'ge.467', 'ge', 1)];
      for (const u of [leader, sq]) expect(s.pieces[u]!.loc).toMatchObject({ kind: 'aboard', by: iv, as: 'rider' });
      const env = engine.env(s);
      const aamg = vehicleMgs(env, iv).aamg!.id;
      expect(vehicleMgFirerIllegal(env, iv, leader, aamg, 'prep')).toBeNull();
      expect(vehicleMgFirerIllegal(env, iv, sq, aamg, 'prep')).toMatch(/A15\.23/);
      expect(why(engine, s, 'ge', { type: 'fire', decl: { units: [], sw: [aamg], target: 'uR2', vehicleMgBy: { [aamg]: sq } } })).toMatch(/A15\.23/);
      expect(why(engine, s, 'ge', { type: 'fire', decl: { units: [], sw: [aamg], target: 'uR2', vehicleMgBy: { [aamg]: leader } } })).toBeNull();
    },
    slow(90_000),
  );

  it(
    'TB29 states-woods-first-entry: beside the T-34 already in the uU3 woods, the T-34/85 may enter at half its MP or at all of them, nothing between (B13.41, D2.7)',
    () => {
      const { engine, s } = load('asl-testbed-motion', 'states-woods-first-entry');
      expect(s).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'ru' });
      const t85 = idOf(s, 'ru.T3485', 'ru');
      expect(hexOf(s, idOf(s, 'ru.T34M41', 'ru', 1))).toBe('uU3');
      const ms = moveState(engine.env(s))!;
      expect(ms.units).toEqual([t85]);
      const left = ms.allowance[t85]! - ms.spent[t85]!;
      // The woods rate, and all the MP left, open as the first hex of its MPh; a figure between them is refused.
      expect(why(engine, s, 'ru', { type: 'move.step', to: 'uU3' })).toBeNull();
      expect(why(engine, s, 'ru', { type: 'move.step', to: 'uU3', declared: left })).toBeNull();
      expect(why(engine, s, 'ru', { type: 'move.step', to: 'uU3', declared: left - 1 })).toMatch(/nothing between/);
    },
    slow(90_000),
  );
});

describe('Removal by a Passenger (ASLRB D6.631, U.S. Vehicle Note Z)', () => {
  it(
    'TB30D transports-1943-riders: the 4-4-7 unloading from the M3A1 halftrack Removes its carried BAZ, and nothing else (D6.631)',
    () => {
      const { engine, s } = load('asl-testbed-transports-1943', 'transports-1943-riders');
      expect(s).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'ru' });
      const ht = idOf(s, 'am.M3A1ht', 'ru');
      const pax = Object.values(s.pieces).find((p) => p.loc.kind === 'aboard' && p.loc.by === ht)!.id;
      let t = drain(engine, submit(engine, s, 'ru', { type: 'vmove.begin', vehicle: ht }).state, 'ru');
      t = drain(engine, submit(engine, t, 'ru', { type: 'pass.unload', vehicle: ht, units: [pax] }).state, 'ru');
      expect(engine.legalActions(t, 'ru').filter((a) => a.type === 'removal.passenger').map((a) => a['weapon'])).toEqual(['carried']);
      expect(why(engine, t, 'ru', { type: 'removal.passenger', unit: pax, vehicle: ht, weapon: 'AAMG' })).toMatch(/D6\.631/);
      const before = new Set(Object.keys(t.pieces));
      t = submit(engine, t, 'ru', { type: 'removal.passenger', unit: pax, vehicle: ht, weapon: 'carried' }).state;
      const baz = Object.values(t.pieces).filter((p) => !before.has(p.id));
      expect(baz).toHaveLength(1);
      expect(baz[0]!.defId).toMatch(/BAZ/);
      expect(baz[0]!.loc).toMatchObject({ kind: 'held', by: pax });
      expect(engine.legalActions(t, 'ru').some((a) => a.type === 'removal.passenger')).toBe(false);
    },
    slow(90_000),
  );
});

describe('Chapter D reach fixtures the dice decide', () => {
  it(
    'TB29 states-wreck-to-kill: a German shot hit the StuG wreck and its To Kill DR is logged against the wreck (D10.1)',
    () => {
      const g = newGame(withoutSnipers(scenarioById('asl-testbed-motion')!), 'fixture-test');
      let s = g.state;
      const events: GameEvent[] = [];
      for (const a of fixtureActions(g.engine, g.state, 'states-wreck-to-kill')) {
        const r = g.engine.submit(s, a);
        events.push(...r.events);
        s = r.state;
      }
      expect(s).toMatchObject({ phase: 'PFPh', turn: 1, attacker: 'ge' });
      const wreck = idOf(s, 'ge.stgiiig', 'ge');
      expect(s.pieces[wreck]!.tags['wreck']).toBe(true);
      expect(events.some((e) => e.type === 'dice.rolled' && new RegExp(`To Kill ${wreck} \\(wreck`).test((e.payload as { label: string }).label))).toBe(true);
    },
    slow(90_000),
  );

  // D10.1: "A non-burning wreck may be attacked by either side": the PFPh list offers it, though no enemy unit is there.
  it(
    'TB29 states-wreck-to-kill: the legal fire.ordnance list offers the German AFVs their own side\'s wreck in vF2 as a VTT target (D10.1)',
    () => {
      const g = newGame(withoutSnipers(scenarioById('asl-testbed-motion')!), 'fixture-test');
      let s = g.state;
      for (const a of fixtureActions(g.engine, g.state, 'states-wreck-to-kill')) {
        if (a.type === 'fire.ordnance') break;
        s = g.engine.submit(s, a).state;
      }
      expect(s).toMatchObject({ phase: 'PFPh', attacker: 'ge' });
      const wreck = idOf(s, 'ge.stgiiig', 'ge');
      expect(s.pieces[wreck]!.tags['wreck']).toBe(true);
      const offered = g.engine.legalActions(s, 'ge').filter((a) => a.type === 'fire.ordnance').map((a) => a['shot'] as { target: string; targetType: string });
      expect(offered.some((x) => x.target === 'vF2' && x.targetType === 'VTT')).toBe(true);
      // Only the Vehicle Target Type: no unit there to take an Infantry or Area shot.
      expect(offered.filter((x) => x.target === 'vF2').every((x) => x.targetType === 'VTT')).toBe(true);
    },
    slow(90_000),
  );

  it(
    'TB29O ovr-woods-ex: the PzKpfw IVH bogs entering the woods and its Overrun is halved, "Bogged before it could resolve its OVR" (D7.11, D8.2)',
    () => {
      const { engine, s } = load('asl-testbed-motion-overrun', 'ovr-woods-ex');
      const tank = idOf(s, 'ge.pzivh', 'ge', 2);
      expect(hexOf(s, tank)).toBe('vD10');
      expect(why(engine, s, 'ge', { type: 'move.step', to: 'uC1', vovr: {} })).toBeNull();
      const events: GameEvent[] = [];
      const r = submit(engine, s, 'ge', { type: 'move.step', to: 'uC1', vovr: {} });
      events.push(...r.events);
      const t = drain(engine, r.state, 'ge', events);
      // With the test's seed the Bog Check bogs the tank (the dice decide; the fixture does not fix them).
      expect(t.pieces[tank]!.tags['bog']).toBe('bogged');
      expect(events).toContainEqual(expect.objectContaining({ type: 'asl.ovr.resolved', payload: expect.objectContaining({ halved: ['bogged'] }) }));
    },
    slow(90_000),
  );

  it(
    'TB21R platoon-lone-ntc: the lone radioless T-34 fails its NTC starting, Delays where it stands, and is still offered its fire in the AFPh (D14.23)',
    () => {
      const { engine, s } = load('asl-testbed-radioless', 'platoon-lone-ntc');
      const t34 = at(s, 'ru.T34M41', 'uAA6');
      const r = submit(engine, s, 'ru', { type: 'vmove.start', vehicle: t34 });
      // With the test's seed the NTC fails (the dice decide; the fixture does not fix them).
      expect(r.events.some((e) => e.type === 'dice.rolled' && /Radioless NTC/.test((e.payload as { label: string }).label))).toBe(true);
      expect(r.state.pieces[t34]!.tags['radiolessNtc']).toBe('failed');
      expect(hexOf(r.state, t34)).toBe('uAA6');
      let t = r.state;
      for (let guard = 0; guard < 40 && t.phase !== 'AFPh'; guard++) {
        const d = engine.currentDecision(t)!;
        const pass = engine.legalActions(t, d.owner).find((a) => ['endPhase', 'defPass', 'move.end'].includes(a.type))!;
        t = engine.submit(t, { ...pass, side: d.owner, decisionId: d.id } as never).state;
      }
      expect(t).toMatchObject({ phase: 'AFPh', attacker: 'ru' });
      const mine = engine.legalActions(t, 'ru').filter((a) => JSON.stringify(a).includes(t34));
      expect(mine.some((a) => a.type === 'fire.ordnance')).toBe(true);
      expect(mine.some((a) => a.type === 'fire')).toBe(true);
    },
    slow(90_000),
  );

  it(
    'TB29O ovr-final-fire-fpf: the 4-4-7 marked Final Fire came through the Overrun in Good Order and may not pass its Reaction Fire (D7.212, D7.221)',
    () => {
      const { engine, s } = load('asl-testbed-motion-overrun', 'ovr-final-fire-fpf');
      const tank = idOf(s, 'ge.pzivh', 'ge', 1);
      expect(hexOf(s, tank)).toBe('uU1');
      const sq = at(s, 'ru.447', 'uU1');
      expect(s.pieces[sq]!.tags['fire']).toBe('final');
      expect(s.pieces[sq]!.tags['broken']).toBeUndefined();
      expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ru' });
      expect(why(engine, s, 'ru', { type: 'defPass' })).toMatch(/must make Reaction Fire .*D7\.212/);
      expect(engine.legalActions(s, 'ru').some((a) => a.type === 'reactionFire' && a['unit'] === sq)).toBe(true);
    },
    slow(120_000),
  );

  it(
    'TB29O ovr-hidden-paatc: the hidden 4-4-7 took its PAATC as the tank entered uC1, the tank did not bog, and "Overrun here" is open (A12.41, D7.1)',
    () => {
      const { engine, s } = load('asl-testbed-motion-overrun', 'ovr-hidden-paatc');
      const tank = idOf(s, 'ge.pzivh', 'ge', 2);
      expect(hexOf(s, tank)).toBe('uC1');
      expect(s.pieces[tank]!.tags['bog']).toBeUndefined();
      expect(engine.currentDecision(s)).toMatchObject({ owner: 'ge' });
      expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.ovr')).toBe(true);
    },
    slow(120_000),
  );

  it(
    'foot-unbog (TB29U): the CX 4-6-7 assists the bogged Kfz 1 for four MF; its Bog Removal DR then takes -2 (German Vehicle Note L)',
    () => {
      let { engine, s } = load('asl-testbed-motion-unbog', 'foot-unbog');
      const car = at(s, 'ge.kfz12', 'vH3');
      const sq = at(s, 'ge.467', 'vH3');
      expect(s.pieces[car]!.tags['bog']).toBe('bogged');
      expect(engine.currentDecision(s)).toMatchObject({ owner: 'ge' });
      // Not CX: refused with the reason.
      s = submit(engine, s, 'ge', { type: 'move.start', units: [sq], doubleTime: false, assault: false }).state;
      expect(why(engine, s, 'ge', { type: 'move.assistUnbogFoot', vehicle: car })).toMatch(/CX/);
      ({ engine, s } = load('asl-testbed-motion-unbog', 'foot-unbog'));
      s = submit(engine, s, 'ge', { type: 'move.start', units: [sq], doubleTime: true, assault: false }).state;
      const r = submit(engine, s, 'ge', { type: 'move.assistUnbogFoot', vehicle: car });
      expect(r.events.find((e) => e.type === 'asl.footUnbog')?.payload).toMatchObject({ vehicle: car, drm: -2 });
      s = drain(engine, r.state, 'ge');
      expect(why(engine, s, 'ge', { type: 'move.assistUnbogFoot', vehicle: car })).not.toBeNull();
      // The drm rides on the car until its Bog Removal DR (Note L).
      expect(s.pieces[car]!.tags['footUnbog']).toBe(-2);
    },
    slow(120_000),
  );
  it(
    'shellhole-rout (TB7H): the broken 4-4-7 in D4 may rout into the E5 shellhole for one MF as Open Ground (B2.4, B1.13)',
    () => {
      const { engine, s } = load('asl-testbed-shellholes', 'shellhole-rout');
      expect(s.phase).toBe('RtPh');
      const r = at(s, 'ru.447', 'uD4');
      expect(s.pieces[r]!.tags['broken']).toBe(true);
      expect(engine.currentDecision(s)!.owner).toBe('ru');
      // Bound for the F4 building (A10.5), two hexes off: through E4, or through the E5 shellhole.
      const t = submit(engine, s, 'ru', { type: 'rout.designate', unit: r, to: 'uF4' }).state;
      const steps = engine.legalActions(t, 'ru').filter((a) => a.type === 'rout.step' && a['unit'] === r && a['to'] === 'uE5');
      expect(steps.some((a) => a['openGround'] === true)).toBe(true);
    },
    slow(120_000),
  );
});
