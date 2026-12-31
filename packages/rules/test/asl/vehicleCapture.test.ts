import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { aslCoreModules, applyVehicleEffect, inspectsLocation, isArmed, moveState, ovrIllegal, tempCrewKindFor, vehicleCrewDef, piecesModule, redactState, turnModule, type CounterDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { routRequirement } from '../../src/sk1/rout';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Vehicle capture and Temporary crews (ASLRB A21.2-A21.22, A11.52, D5.42, A26.222) on board y: a Russian T-34 left
 * Abandoned beside German Infantry, an unarmed German truck, and the German HS that mans the captured tank.
 */
const testModule: RuleModule = {
  id: 'test.vehicleCapture',
  install(r) {
    r.action<Action & { vehicle: string }>({ type: 'test.wreck', decisionKinds: ['phase'], resolve: (ctx, a) => applyVehicleEffect(ctx, a.vehicle, 'wreck', 'test', { noSurvival: true }) });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testModule];
const crew = (nat: string, morale: number) => ({ id: `${nat}.128c`, nationality: nat, kind: 'crew', quality: 'E', fp: 1, range: 2, morale, brokenMorale: morale, selfRally: true, assaultFire: false, elrExempt: true }) as CounterDef;
const counters = { 'ge.128c': crew('ge', 8), 'ru.128c': crew('ru', 7) };
type Step = Omit<Action, 'decisionId' | 'side'>;
const t34 = (side: string, tags: Record<string, unknown> = {}, hex = 'yM5'): PieceSpec => ({ id: 't', def: 'ru.T34M43', side, hex, tags: { vca: 0, ca: 0, ...tags } });
const game = (pieces: PieceSpec[], phase = 'CCPh', dice: number[] = []) =>
  makeEngine({ pieces, scenario: { ...RU_VS_GE, firstSide: 'ge' } as never, modules: ASL, counters, startPhase: phase, dice: [...dice, ...Array(600).fill(5)] });
/** Play on with passes and phase ends until `done`, collecting the events. */
function playUntil(engine: Engine, s0: GameState, done: (s: GameState) => boolean, events: LoggedEvent[] = []): GameState {
  let s = s0;
  for (let i = 0; i < 800 && !done(s); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end' || x.type === 'vmove.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!;
    const r = act(engine, s, a);
    events.push(...(r.events as LoggedEvent[]));
    s = r.state;
  }
  return s;
}
const afterCcph = (s: GameState) => s.phase !== 'CCPh';
const at = (phase: string, attacker: string, turn: number) => (s: GameState) => s.turn === turn && s.phase === phase && s.attacker === attacker;
const play = (engine: Engine, state: GameState, ...actions: Step[]) => actions.reduce((s, a) => act(engine, s, a).state, state);
const pass = (engine: Engine, s0: GameState): GameState => {
  let s = s0;
  for (let i = 0; i < 8 && engine.currentDecision(s)?.owner === 'ru'; i++) s = play(engine, s, { type: 'defPass' });
  if (moveState(engine.env(s))) s = pass(engine, play(engine, s, { type: 'move.end' }));
  return s;
};

describe('ASLRB A21.2, A26.222: an Abandoned AFV alone with enemy Infantry at the end of a CCPh is captured', () => {
  it('a German squad alone with an Abandoned T-34 captures it: its side and weapons change, the Germans gain its CVP (no crew value)', () => {
    const { engine, state } = game([t34('ru', { abandoned: true }), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM5' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }]);
    const events: LoggedEvent[] = [];
    const s = playUntil(engine, state, afterCcph, events);
    expect(s.pieces['t']!.side).toBe('ge');
    expect(s.pieces['t.bmg']!.side).toBe('ge');
    expect(s.pieces['t']!.tags['capturedFrom']).toBe('ru');
    const cvp = events.find((e) => e.type === 'sk1.casualty' && (e.payload as { kind: string }).kind === 'captured')!.payload as { side: string; vp: number };
    // 1 + 1 MA + 3 AF (11), and no crew: it is Abandoned (A26.222 EX).
    expect(cvp).toMatchObject({ side: 'ru', vp: 5 });
    expect(events.some((e) => e.type === 'asl.vehicle.captured')).toBe(true);
  });

  it('a hidden Russian unit in the Location prevents the capture, and nothing tells of it (A21.2 "no enemy Personnel")', () => {
    const { engine, state } = game([t34('ru', { abandoned: true }), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM5' }, { id: 'h', def: 'ru.447', side: 'ru', hex: 'yM5', tags: { hip: true } }]);
    const events: LoggedEvent[] = [];
    const s = playUntil(engine, state, afterCcph, events);
    expect(s.pieces['t']!.side).toBe('ru');
    expect(events.some((e) => e.type.startsWith('asl.vehicle.capture'))).toBe(false);
  });

  it('a manned AFV is never captured so; a German squad beside its own Abandoned tank does nothing', () => {
    const { engine, state } = game([t34('ru'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM5' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }]);
    expect(playUntil(engine, state, afterCcph).pieces['t']!.side).toBe('ru');
  });

  it('A11.52, A21.21: an unarmed stopped truck alone with Russian Infantry is captured with a Temporary Driver', () => {
    const { engine, state } = game([{ id: 'tr', def: 'ge.truck', side: 'ge', hex: 'yM5', tags: { vca: 0 } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM5' }]);
    const s = playUntil(engine, state, afterCcph);
    expect(s.pieces['tr']!.side).toBe('ru');
    expect(s.pieces['tr']!.tags['tempCrew']).toBe('driver');
  });

  it('recaptured by its owner: the capture CVP go back; a captured tank wrecked gives its captor the normal CVP instead', () => {
    const { engine, state } = game([t34('ge', { abandoned: true, capturedFrom: 'ru' }), { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM5' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yA1' }]);
    const s = playUntil(engine, state, afterCcph);
    expect(s.pieces['t']!.side).toBe('ru');
    expect(s.pieces['t']!.tags['capturedFrom']).toBeUndefined();
    const w = game([t34('ge', { capturedFrom: 'ru' }), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yA1' }], 'PFPh');
    const r = act(w.engine, w.state, { type: 'test.wreck', vehicle: 't' });
    const loss = r.events.find((e) => e.type === 'sk1.casualty' && (e.payload as { kind: string }).kind === 'eliminated')!.payload as { side: string };
    expect(loss.side).toBe('ru');
    expect(r.state.pieces['t']!.tags['capturedFrom']).toBeUndefined();
  });

  it('the redacted views after the capture: each side sees the tank as German (the side change is public)', () => {
    const { engine, state } = game([t34('ru', { abandoned: true }), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM5' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }]);
    const s = playUntil(engine, state, afterCcph);
    for (const viewer of ['ru', 'ge']) {
      const v = redactState(engine, s, viewer);
      expect(v.pieces['t']?.side).toBe('ge');
      expect(v.pieces['t']?.tags['abandoned']).toBe(true);
    }
  });
});

describe('ASLRB D5.42, A21.22: a Temporary crew', () => {
  it('a German squad mans the captured T-34 as a HS (its other HS stays out); next turn its MP are halved and it rolls to start', () => {
    const { engine, state } = game([t34('ru', { abandoned: true }), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM5' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }]);
    let s = playUntil(engine, state, at('MPh', 'ge', 2));
    // An Abandoned vehicle holds no one in Melee (A11.7 "non-Abandoned ... vehicles").
    expect(s.hexMarkers['yM5']?.['melee']).toBeUndefined();
    expect(s.pieces['t']!.side).toBe('ge');
    s = pass(engine, play(engine, s, { type: 'move.reenter', crew: 'g', vehicle: 't' }));
    s = playUntil(engine, s, (x) => x.phase !== 'MPh');
    expect(s.pieces['t']!.tags['tempCrew']).toBe('hs:ge.247');
    expect(s.pieces['t']!.tags['abandoned']).toBeUndefined();
    expect(Object.values(s.pieces).filter((p) => p.defId === 'ge.247' && p.loc.kind === 'hex')).toHaveLength(1);
    const env = engine.env(s);
    expect(env.query('unit.mf', { unit: 't', stack: ['t'], doubleTime: false }, 0)).toBe(8);
    // Doubled captured weapon penalties for a HS: B# 12 - 2 - 2 (A21.13).
    expect(env.query('sw.breakdown', { sw: 't.bmg', user: 't' }, null)).toBe(8);
    s = playUntil(engine, s, at('MPh', 'ge', 3));
    const events: LoggedEvent[] = [];
    const r = act(engine, s, { type: 'vmove.start', vehicle: 't' });
    events.push(...(r.events as LoggedEvent[]));
    const dr = events.find((e) => e.type === 'asl.vehicle.tempStart')!.payload as { dr: number; result: string };
    expect(dr.result).toBe(dr.dr <= 4 ? 'ok' : dr.dr === 5 ? 'noMove' : 'bog');
    expect(r.state.pieces['t']!.side).toBe('ge');
  });

  it('the start dr: 5 lets it not move this phase, 6 bogs it; a German crew of its own tank rolls nothing', () => {
    const five = game([t34('ge', { tempCrew: 'hs:ge.247', capturedFrom: 'ru' }), { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }], 'MPh', [5]);
    const a = act(five.engine, five.state, { type: 'vmove.start', vehicle: 't' });
    expect(a.events.find((e) => e.type === 'asl.vehicle.tempStart')!.payload).toMatchObject({ dr: 5, result: 'noMove' });
    // Its move ends there: it has moved, and does not start again this phase.
    expect(moveState(five.engine.env(a.state))).toBeUndefined();
    expect(a.state.pieces['t']!.tags['moved']).toBe(true);
    expect(five.engine.legalActions(a.state, 'ge').some((x) => x.type === 'vmove.start' && x['vehicle'] === 't')).toBe(false);
    const six = game([t34('ge', { tempCrew: 'hs:ge.247', capturedFrom: 'ru' }), { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }], 'MPh', [6]);
    const b = act(six.engine, six.state, { type: 'vmove.start', vehicle: 't' });
    expect(b.state.pieces['t']!.tags['bog']).toBe(true);
    const own = game([t34('ge', { tempCrew: 'vcrew:ge.128c' }), { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }], 'MPh', [6]);
    expect(act(own.engine, own.state, { type: 'vmove.start', vehicle: 't' }).events.some((e) => e.type === 'asl.vehicle.tempStart')).toBe(false);
  });

  it('it leaves as it entered: the HS crew abandons the tank as a HS, and the tank has no Temporary crew left', () => {
    const { engine, state } = game([t34('ge', { tempCrew: 'hs:ge.247', capturedFrom: 'ru' }), { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }], 'MPh');
    const s = pass(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 't' }));
    expect(Object.values(s.pieces).some((p) => p.defId === 'ge.247' && p.loc.kind === 'hex')).toBe(true);
    expect(s.pieces['t']!.tags['tempCrew']).toBeUndefined();
    expect(s.pieces['t']!.tags['abandoned']).toBe(true);
  });
});

describe('A25.2 [EXC: A21.22]: a Russian squad that may not Deploy is exchanged for a HS to crew the AFV it captured', () => {
  const pz = (tags: Record<string, unknown> = {}): PieceSpec => ({ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0, ...tags } });
  const ruGame = (pieces: PieceSpec[], phase = 'CCPh', dice: number[] = []) =>
    makeEngine({ pieces, scenario: { ...RU_VS_GE, firstSide: 'ru' } as never, modules: ASL, counters, startPhase: phase, dice: [...dice, ...Array(600).fill(5)] });
  const passGe = (engine: Engine, s0: GameState): GameState => {
    let s = s0;
    for (let i = 0; i < 8 && engine.currentDecision(s)?.owner === 'ge'; i++) s = play(engine, s, { type: 'defPass' });
    if (moveState(engine.env(s))) s = passGe(engine, play(engine, s, { type: 'move.end' }));
    return s;
  };

  it('Russian squads still never Deploy in the RPh, yet the capturing 4-4-7 mans the PzIVF2 as a 2-4-7 HS, its other HS outside; next turn it rolls to start at +1', () => {
    const { engine, state } = ruGame([pz({ abandoned: true }), { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM5' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yA1' }]);
    let s = playUntil(engine, state, at('MPh', 'ru', 2));
    expect(s.pieces['pz']!.side).toBe('ru');
    expect(s.pieces['pz']!.tags['capturedFrom']).toBe('ge');
    // The wheel's "man it" entry asks the engine (`move.reenter`): no Deploy refusal for the Russian squad.
    expect(engine.validate(s, { type: 'move.reenter', crew: 'r', vehicle: 'pz', side: 'ru', decisionId: engine.currentDecision(s)!.id } as never)).toBeNull();
    // And the engine's own list offers it, as the wheel does.
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.reenter' && a['crew'] === 'r' && a['vehicle'] === 'pz')).toBe(true);
    s = passGe(engine, play(engine, s, { type: 'move.reenter', crew: 'r', vehicle: 'pz' }));
    s = playUntil(engine, s, (x) => x.phase !== 'MPh');
    expect(s.pieces['pz']!.tags['tempCrew']).toBe('hs:ru.247');
    expect(s.pieces['pz']!.tags['abandoned']).toBeUndefined();
    // The squad was exchanged for two HS: one is the crew, the other stays outside.
    expect(Object.values(s.pieces).filter((p) => p.defId === 'ru.247' && p.loc.kind === 'hex').map((p) => p.loc)).toEqual([{ kind: 'hex', hex: 'yM5' }]);
    expect(Object.values(s.pieces).some((p) => p.defId === 'ru.447' && p.loc.kind === 'hex')).toBe(false);
    // The crew's MP are halved (A21.22), and its start dr has the Russian +1.
    s = playUntil(engine, s, at('MPh', 'ru', 3));
    expect(engine.env(s).query('unit.mf', { unit: 'pz', stack: ['pz'], doubleTime: false }, 0)).toBe(7);
    const r = act(engine, s, { type: 'vmove.start', vehicle: 'pz' });
    const start = r.events.find((e) => e.type === 'asl.vehicle.tempStart')!.payload as { dr: number; drm: number; result: string };
    expect(start.drm).toBe(1);
    expect(start.result).toBe(start.dr + 1 <= 4 ? 'ok' : start.dr + 1 === 5 ? 'noMove' : 'bog');
    expect(r.state.pieces['pz']!.side).toBe('ru');
  });

  it('the RPh Deploy stays refused for a Russian squad with a leader (A25.2)', () => {
    const { engine, state } = ruGame([{ id: 'r', def: 'ru.447', side: 'ru', hex: 'yM5' }, { id: 'l', def: 'ru.L91', side: 'ru', hex: 'yM5' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yA1' }], 'RPh');
    const d = engine.currentDecision(state)!;
    expect(engine.validate(state, { type: 'rally.deploy', unit: 'r', leader: 'l', side: 'ru', decisionId: d.id } as never)).toMatch(/Russian squads may not Deploy/);
  });
});

describe('Q&A A7.4 & D5.4: an Abandoned vehicle is a unit "neither friendly nor enemy" (E1.91: "not an enemy unit")', () => {
  const crewless = () => t34('ru', { abandoned: true });
  it('A4.14: Infantry may enter its Location in the MPh; a manned enemy AFV there still bars it', () => {
    for (const [tank, barred] of [[crewless(), false], [t34('ru'), true]] as const) {
      const { engine, state } = game([tank, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM4' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }], 'MPh');
      const s = act(engine, state, { type: 'move.start', units: ['g'] }).state;
      const d = engine.currentDecision(s)!;
      const why = engine.validate(s, { side: d.owner, decisionId: d.id, type: 'move.step', to: 'yM5' } as never);
      if (barred) expect(why).toMatch(/enemy-occupied/);
      else expect(why).toBeNull();
    }
  });

  it('A4.15: a click into its Location is no Infantry OVR; beside a lone enemy SMC it does not stop one', () => {
    const { engine, state } = game([crewless(), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM4' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }], 'MPh');
    const s = act(engine, state, { type: 'move.start', units: ['g'] }).state;
    const env = engine.env(s);
    expect(ovrIllegal(env, moveState(env)!, 'yM5')).toBe('No enemy unit there');
    const withLeader = game([crewless(), { id: 'l', def: 'ru.L61', side: 'ru', hex: 'yM5' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM4' }], 'MPh');
    const s2 = act(withLeader.engine, withLeader.state, { type: 'move.start', units: ['g'] }).state;
    const env2 = withLeader.engine.env(s2);
    expect(ovrIllegal(env2, moveState(env2)!, 'yM5')).toBeNull();
  });

  it('A10.5: it is not an armed enemy, so a broken unit beside it need not rout', () => {
    const broken = { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM4', tags: { broken: true } };
    const { engine, state } = game([crewless(), broken], 'RtPh');
    expect(isArmed(engine.env(state), state.pieces['t']!)).toBe(false);
    expect(routRequirement(engine.env(state), state.pieces['g']!)?.enemy).not.toBe('t');
    const manned = game([t34('ru'), broken], 'RtPh');
    expect(isArmed(manned.engine.env(manned.state), manned.state.pieces['t']!)).toBe(true);
    expect(routRequirement(manned.engine.env(manned.state), manned.state.pieces['g']!)).toMatchObject({ kind: 'adjacent', enemy: 't' });
  });

  it('A11.6: an MMC advances into its Location with no PAATC (only a *manned* enemy AFV calls for one)', () => {
    const { engine, state } = game([crewless(), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM4' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }], 'APh', [6, 6]);
    const r = act(engine, state, { type: 'advance', units: ['g'], to: 'yM5' });
    expect(r.events.some((e) => e.type === 'dice.rolled' && /PAATC/.test((e.payload as { label: string }).label))).toBe(false);
    expect(r.state.pieces['g']!.loc).toMatchObject({ hex: 'yM5' });
    const manned = game([t34('ru'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM4' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }], 'APh', [6, 6]);
    const m = act(manned.engine, manned.state, { type: 'advance', units: ['g'], to: 'yM5' });
    expect(m.events.some((e) => e.type === 'dice.rolled' && /PAATC/.test((e.payload as { label: string }).label))).toBe(true);
  });

  it('A12.16: it has no crew to inspect with, so its side may not inspect a stack only it sees', () => {
    const stack: PieceSpec[] = [{ id: 'g', def: 'ge.467', side: 'ge', hex: 'yM4' }, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yM4' }];
    const manned = game([t34('ru'), ...stack], 'MPh');
    expect(inspectsLocation(manned.engine.env(manned.state), 'ru', 'yM4')).toBe(true);
    const left = game([crewless(), ...stack], 'MPh');
    expect(inspectsLocation(left.engine.env(left.state), 'ru', 'yM4')).toBe(false);
  });

  it('its capture reaches the losing side as an event, not as a bare change of view (the log shows the capture)', () => {
    const { engine, state } = game([crewless(), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM5' }, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yM5' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yA1' }]);
    let s = state;
    for (let i = 0; i < 40 && s.phase === 'CCPh'; i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'endPhase') ?? legal[0]!;
      const t = act(engine, s, a);
      if (t.events.some((e) => e.type === 'asl.vehicle.captured')) {
        const seen = engine.redactTransition('ru', (x) => redactState(engine, x, 'ru'), s, t.events as LoggedEvent[]);
        expect(seen.map((e) => e.type)).toContain('asl.vehicle.captured');
      }
      s = t.state;
    }
    expect(s.pieces['t']!.side).toBe('ge');
  });
});

describe('D5.1: the crew of a vehicle a side fields from another nationality\'s stock (Lend-Lease) is the side\'s', () => {
  it('a German-counter tank in the Russian OB bails out a Russian crew and takes a Russian crew back without Temporary penalties; one captured in play keeps its own', () => {
    const tank = (tags: Record<string, unknown> = {}): PieceSpec => ({ id: 'pz', def: 'ge.pzivf2', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, ...tags } });
    const crewR: PieceSpec = { id: 'cr', def: 'ru.128c', side: 'ru', hex: 'yM5' };
    const ob = game([tank(), crewR], 'MPh');
    const env = ob.engine.env(ob.state);
    expect(vehicleCrewDef(env, ob.state.pieces['pz']!)).toBe('ru.128c');
    expect(tempCrewKindFor(env, ob.state.pieces['cr']!, ob.state.pieces['pz']!)).toBeNull();
    // So too when the side lists that nationality (its weapons are not captured) but fields no Infantry of it.
    const listed = makeEngine({ pieces: [tank(), crewR], scenario: { ...RU_VS_GE, firstSide: 'ge', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', nationalities: ['ru', 'ge'], elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] } as never, modules: ASL, counters, startPhase: 'MPh' });
    expect(vehicleCrewDef(listed.engine.env(listed.state), listed.state.pieces['pz']!)).toBe('ru.128c');
    // A side that fields Infantry of the tank's nationality (a mixed force) crews it with them.
    const mixed = game([tank(), crewR, { id: 'gi', def: 'ge.467', side: 'ru', hex: 'yA1' }], 'MPh');
    expect(vehicleCrewDef(mixed.engine.env(mixed.state), mixed.state.pieces['pz']!)).toBe('ge.128c');
    const taken = game([tank({ capturedFrom: 'ge', abandoned: true }), crewR], 'MPh');
    const env2 = taken.engine.env(taken.state);
    expect(vehicleCrewDef(env2, taken.state.pieces['pz']!)).toBe('ge.128c');
    expect(tempCrewKindFor(env2, taken.state.pieces['cr']!, taken.state.pieces['pz']!)).toBe('vcrew');
  });
});
