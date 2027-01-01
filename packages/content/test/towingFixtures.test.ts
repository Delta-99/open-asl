import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { fixtureActions, newGame, scenarioById } from '../src';
import { defOf, defaultSwAssignment, isConcealed, isGunDef, mmc, moveState, piecesToPlace, ppCapacity } from '@asl/rules';
import { withoutSnipers } from './snipers';

/**
 * The towing test bed (TB28) and its dev fixtures: limbering in the PFPh (ASLRB C10.2), hooking up and towing (C10.1, C10.11,
 * C10.13) and loading the 3.7cm PaK en portee (C10.5, C10.51), played on the real scenario and counters.
 */
function load(id: string, scenario = 'asl-testbed-towing') {
  const g = newGame(withoutSnipers(scenarioById(scenario)!), 'fixture-test');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, id)) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}
const play = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { side: d.owner, decisionId: d.id, ...a } as Action).state;
};
const settle = (engine: Engine, s0: GameState) => {
  let s = s0;
  for (let i = 0; i < 12 && engine.currentDecision(s)?.owner === 'ru'; i++) s = play(engine, s, { type: 'defPass' });
  return s;
};
const unit = (s: GameState, def: string) => Object.values(s.pieces).filter((p) => p.defId === def).sort((a, b) => (a.id < b.id ? -1 : 1));

describe('TB28 setup: weapon carriers', () => {
  it('a crew handed another Gun gives its own Gun to another MMC, never to a leader (the setup accepts only a MMC)', () => {
    const { engine, state } = load('tow-setup');
    const env = engine.env(state);
    const todo = piecesToPlace(env, engine.currentDecision(state)!);
    const guns = todo.flatMap((p) => Object.values(state.pieces).filter((w) => w.loc.kind === 'held' && w.loc.by === p.id && isGunDef(defOf(env, w))));
    expect(guns.length).toBeGreaterThanOrEqual(2);
    const [a, b] = guns as [(typeof guns)[0], (typeof guns)[0]];
    // The crew of Gun a takes Gun b: Gun a needs a new carrier.
    const crewA = (a.loc as { by: string }).by;
    const assigned = defaultSwAssignment(env, todo, { [b.id]: crewA });
    for (const g of guns) expect(mmc(env, state.pieces[assigned[g.id]!]!), `${g.id} → ${assigned[g.id]}`).toBeTruthy();
  });
});

describe('TB28 towing test bed fixtures (ASLRB C10)', () => {
  it('tow-limber: the INF Gun and the ART may be limbered, the QSU PaK may not', () => {
    const { engine, state } = load('tow-limber');
    const legal = engine.legalActions(state, 'ge').filter((a) => a.type === 'gun.limber').map((a) => state.pieces[a['gun'] as string]!.defId);
    expect(legal).toEqual(expect.arrayContaining(['ge.INF75', 'ge.AR105', 'ge.AA20L4']));
    expect(legal).not.toContain('ge.AT37L');
  });

  it('tow-hook: the Opel hooks up the limbered INF Gun and loads its crew; it cannot tow the ART; the SdKfz 7 can', () => {
    const { engine, state } = load('tow-hook');
    const [opel1, opel2] = unit(state, 'ge.opel');
    const inf = unit(state, 'ge.INF75')[0]!;
    const ar = unit(state, 'ge.AR105')[0]!;
    expect(inf.tags['limbered']).toBe(true);
    let s = settle(engine, play(engine, state, { type: 'vmove.begin', vehicle: opel2!.id }));
    expect(engine.legalActions(s, 'ge').filter((a) => a.type === 'tow.hook' && !a['load']).map((a) => a['gun'])).toEqual([inf.id]);
    s = settle(engine, play(engine, s, { type: 'tow.hook', vehicle: opel2!.id, gun: inf.id, load: true }));
    if (moveState(engine.env(s))) s = settle(engine, play(engine, s, { type: 'vmove.end' }));
    expect(s.pieces[inf.id]!.loc).toEqual({ kind: 'aboard', by: opel2!.id });
    expect(ppCapacity(engine.env(s), opel2!.id)).toBe(17);
    const sdk = unit(s, 'ge.sdkfz7')[0]!;
    s = settle(engine, play(engine, s, { type: 'vmove.begin', vehicle: sdk.id }));
    s = settle(engine, play(engine, s, { type: 'tow.hook', vehicle: sdk.id, gun: ar.id }));
    expect(s.pieces[ar.id]!.tags['inTow']).toBe(true);
    void opel1;
  });

  it('tow-smc: five SMC push the PaK one of them holds (C10.111); a Low Ammo counter placed first gives -2 (C10.3); four may not push', () => {
    const { engine, state } = load('tow-smc');
    const pak = unit(state, 'ge.AT37L')[0]!;
    const leaders = [...unit(state, 'ge.L91'), ...unit(state, 'ge.L80')].map((p) => p.id);
    expect(pak.loc).toEqual({ kind: 'held', by: unit(state, 'ge.L91')[0]!.id });
    const check = (s: GameState, a: Record<string, unknown>) => {
      const d = engine.currentDecision(s)!;
      return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
    };
    expect(check(state, { type: 'move.start', units: leaders.slice(0, 4), manhandle: pak.id })).toMatch(/five SMC/);
    let s = play(engine, state, { type: 'move.start', units: leaders, manhandle: pak.id });
    const pushes = engine.legalActions(s, 'ge').filter((a) => a.type === 'move.manhandle' && a['to'] === 'uB4');
    expect(pushes.map((a) => !!a['lowAmmo']).sort()).toEqual([false, true]);
    const tr = engine.submit(s, { side: 'ge', decisionId: engine.currentDecision(s)!.id, type: 'move.manhandle', to: 'uB4', lowAmmo: true } as Action);
    const ev = tr.events.find((e) => e.type === 'sk2.gun.manhandle')!.payload as { explain: { id: string }[] };
    expect(ev.explain.map((n) => n.id)).toContain('asl.manhandle.lowAmmo');
    s = tr.state;
    expect(s.pieces[pak.id]!.tags['lowAmmo']).toBe(true);
  });

  it('tow-portee: the PaK crew loads it onto the Opel with its whole MPh; the truck keeps 5 PP', () => {
    const { engine, state } = load('tow-portee');
    const opel = unit(state, 'ge.opel')[0]!;
    const pak = unit(state, 'ge.AT37L')[0]!;
    const crew = (pak.loc as { by: string }).by;
    expect(engine.legalActions(state, 'ge')).toContainEqual(expect.objectContaining({ type: 'move.portee', crew, vehicle: opel.id }));
    let s = settle(engine, play(engine, state, { type: 'move.portee', crew, vehicle: opel.id }));
    if (moveState(engine.env(s))) s = settle(engine, play(engine, s, { type: 'move.end' }));
    expect(s.pieces[pak.id]!.tags['portee']).toBe(opel.id);
    expect(ppCapacity(engine.env(s), opel.id)).toBe(5);
  });

  it('ord-tow-hook (T26): the limbered INF Gun and ART stand with the Opel and the SdKfz 7; each may hook up its own', () => {
    const { engine, state } = load('ord-tow-hook', 'asl-testbed-ordnance');
    const opel = unit(state, 'ge.opel')[0]!;
    const sdk = unit(state, 'ge.sdkfz7')[0]!;
    expect(unit(state, 'ge.INF75')[0]!.tags['limbered']).toBe(true);
    expect(unit(state, 'ge.AR105')[0]!.tags['limbered']).toBe(true);
    let s = settle(engine, play(engine, state, { type: 'vmove.begin', vehicle: opel.id }));
    expect(engine.legalActions(s, 'ge').filter((a) => a.type === 'tow.hook' && !a['load']).map((a) => s.pieces[a['gun'] as string]!.defId)).toEqual(['ge.INF75']);
    s = settle(engine, play(engine, s, { type: 'vmove.end' }));
    s = settle(engine, play(engine, s, { type: 'vmove.begin', vehicle: sdk.id }));
    expect(engine.legalActions(s, 'ge').filter((a) => a.type === 'tow.hook' && !a['load']).map((a) => s.pieces[a['gun'] as string]!.defId)).toEqual(['ge.AR105']);
  });
});

describe('tow-two-crews (D5.41, D5.42)', () => {
  it('the SPW abandoned in Turn 1: in Turn 2 its crew and the PaK crew stand in C5, each with its own crew actions', () => {
    const { engine, state } = load('tow-two-crews');
    expect([state.phase, state.turn, state.attacker]).toEqual(['MPh', 2, 'ge']);
    const env = engine.env(state);
    const spw = unit(state, 'ge.spw2511')[0]!;
    expect(spw.loc).toEqual({ kind: 'hex', hex: 'uC5' });
    expect(spw.tags['abandoned']).toBe(true);
    // The empty Abandoned SPW did not gain "?" at the end of Turn 1: it counts as broken for "?" gain (A12.1, A12.12).
    expect(isConcealed(spw)).toBe(false);
    const crews = Object.values(state.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === 'uC5' && mmc(env, p)?.kind === 'crew');
    expect(crews).toHaveLength(2);
    const pak = unit(state, 'ge.AT37L')[0]!;
    const pakCrew = crews.find((c) => c.id === (pak.loc as { by: string }).by)!;
    const spwCrew = crews.find((c) => c !== pakCrew)!;
    expect(pakCrew).toBeDefined();
    const check = (a: Record<string, unknown>) => {
      const d = engine.currentDecision(state)!;
      return engine.validate(state, { side: d.owner, decisionId: d.id, ...a } as Action);
    };
    // The SPW's crew may enter it again (D5.42: not in the Player Turn it left), hooking up the PaK as it does.
    expect(check({ type: 'move.reenter', crew: spwCrew.id, vehicle: spw.id })).toBeNull();
    expect(check({ type: 'move.reenter', crew: spwCrew.id, vehicle: spw.id, hook: pak.id })).toBeNull();
    // The PaK's crew has the same actions, refused with their reasons.
    expect(check({ type: 'move.reenter', crew: pakCrew.id, vehicle: spw.id })).toMatch(/drop/);
    expect(check({ type: 'move.reenter', crew: pakCrew.id, vehicle: spw.id, hook: pak.id })).toMatch(/drop/);
    // The Opels' Drivers never leave them (D5.1).
    const opel = unit(state, 'ge.opel')[0]!;
    expect(opel.tags['abandoned']).toBeUndefined();
  });
});
