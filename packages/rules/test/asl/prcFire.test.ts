import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule, Scalar } from '@asl/engine';
import { aslCoreModules, moveState, piecesModule, simpleDeclarations, turnModule, vehicleMgDefs, type CounterDef, type FireDeclaration, type FireMode, type VehicleDef } from '../../src';
import { attackFp, buildAttack } from '../../src/sk1/fire';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, COUNTERS, makeEngine, playTo, RU_VS_GE, type PieceSpec } from '../fixtures';

/*
 * Passengers and Riders as firers (ASLRB D6.1, D6.22, D6.63, D6.64, D6.65, D6.72, D.3, D2.4, D2.42, D3.3).
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU = { ...RU_VS_GE, firstSide: 'ge' };
/** The SPW 251/1's MG pieces (its MGs are weapons it holds). */
const MG_COUNTERS: Record<string, CounterDef> = Object.fromEntries(vehicleMgDefs(COUNTERS['ge.spw2511'] as VehicleDef).map((d) => [d.id, d as CounterDef]));

/** A German force in uQ5 and a Russian squad in uQ7; `riders`: pieces placed on the outside of their vehicle (D6.2). */
function setup(pieces: PieceSpec[], opts: { phase?: string; riders?: string[]; tags?: Record<string, Record<string, Scalar>> } = {}) {
  const g = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, counters: MG_COUNTERS, startPhase: opts.phase ?? 'PFPh', seed: 'prc', pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uQ7' }] });
  const all = { ...g.state.pieces };
  for (const id of opts.riders ?? []) {
    const p = all[id]!;
    if (p.loc.kind === 'aboard') all[id] = { ...p, loc: { kind: 'aboard', by: p.loc.by, as: 'rider' } };
  }
  for (const [id, tags] of Object.entries(opts.tags ?? {})) all[id] = { ...all[id]!, tags: { ...all[id]!.tags, ...tags } };
  return { engine: g.engine, state: { ...g.state, pieces: all } };
}

/** The DEFENDER passes his Defensive First Fire opportunities. */
const defPass = (engine: Engine, s: GameState) => {
  let t = s;
  for (let i = 0; i < 6 && engine.currentDecision(t)?.owner === 'ru'; i++) t = act(engine, t, { type: 'defPass' }).state;
  return t;
};
/** `s` with tags set on a piece. */
const tag = (s: GameState, id: string, tags: Record<string, Scalar>): GameState => ({ ...s, pieces: { ...s.pieces, [id]: { ...s.pieces[id]!, tags: { ...s.pieces[id]!.tags, ...tags } } } });
const illegal = (engine: Engine, s: GameState, decl: Partial<FireDeclaration>, mode: FireMode = 'prep', side = 'ge') =>
  engine.env(s).query('fire.illegal', { decl: { units: [], sw: [], target: 'uQ7', ...decl } as FireDeclaration, mode, side }, null);
const fp = (engine: Engine, s: GameState, decl: Partial<FireDeclaration>, mode: FireMode = 'prep', side = 'ge') => {
  const env = engine.env(s);
  return attackFp(env, buildAttack(env, { units: [], sw: [], target: 'uQ7', ...decl } as FireDeclaration, mode, side));
};
const TRUCK: PieceSpec[] = [
  { id: 'tr', def: 'ge.opel', side: 'ge', hex: 'uQ5', tags: { vca: 0 } },
  { id: 'p1', def: 'ge.467', side: 'ge', aboard: 'tr' },
  { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'p1' },
];
const HT: PieceSpec[] = [
  { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uQ5', tags: { vca: 0, ce: true } },
  { id: 'h1', def: 'ge.467', side: 'ge', aboard: 'ht' },
];

describe('D6.1, D6.72: Passengers fire Mounted Fire from their vehicle', () => {
  it('simpleDeclarations offers the truck Passengers\' attack as a stack of its own, apart from the squad on foot beside it', () => {
    const { engine, state } = setup([...TRUCK, { id: 'f', def: 'ge.467', side: 'ge', hex: 'uQ5' }]);
    const decls = simpleDeclarations(engine.env(state), 'ge', ['uQ7'], 'prep');
    expect(decls).toContainEqual(expect.objectContaining({ units: ['p1'], sw: ['lmg'] }));
    expect(decls).toContainEqual(expect.objectContaining({ units: ['f'], sw: [] }));
    expect(decls.some((d) => d.units.includes('p1') && d.units.includes('f'))).toBe(false);
  });

  it('a truck Passenger\'s 4 FP fires as 2 (its LMG 3 as 1½); an armored halftrack\'s Passengers take no Mounted Fire halving (D6.63)', () => {
    const t = setup(TRUCK);
    expect(illegal(t.engine, t.state, { units: ['p1'], sw: ['lmg'] })).toBeNull();
    expect(fp(t.engine, t.state, { units: ['p1'] })).toBe(2);
    expect(fp(t.engine, t.state, { sw: ['lmg'] })).toBe(1.5);
    const h = setup(HT);
    expect(fp(h.engine, h.state, { units: ['h1'] })).toBe(4);
  });

  it('in the AFPh after its vehicle moved: a truck Passenger at a quarter, an armored halftrack Passenger at half (D6.63: not halved twice)', () => {
    const t = setup(TRUCK, { phase: 'AFPh' });
    t.state = tag(t.state, 'tr', { moved: true });
    expect(fp(t.engine, t.state, { units: ['p1'] }, 'advancing')).toBe(1);
    const h = setup(HT, { phase: 'AFPh' });
    h.state = tag(h.state, 'ht', { moved: true });
    expect(fp(h.engine, h.state, { units: ['h1'] }, 'advancing')).toBe(2);
  });

  it('LMG, PIAT and Thrown DC are the only SW a Passenger fires: a MMG is refused with the reason', () => {
    const { engine, state } = setup([...TRUCK, { id: 'mmg', def: 'ge.MMG', side: 'ge', heldBy: 'p1' }]);
    expect(illegal(engine, state, { sw: ['mmg'] })).toMatch(/only SW Passengers may fire.*D6\.1/);
    expect(illegal(engine, state, { sw: ['lmg'] })).toBeNull();
  });

  it('D2.42: a Passenger of a vehicle in Motion is halved again as Motion Fire in Defensive Fire', () => {
    const { engine, state } = setup(TRUCK, { phase: 'MPh', tags: { tr: { motion: true } } });
    // 4 FP: ½ Mounted Fire, ½ Motion Fire.
    expect(fp(engine, state, { units: ['p1'] }, 'final')).toBe(1);
  });
});

describe('D6.22: Riders', () => {
  const RIDE: PieceSpec[] = [
    { id: 't34', def: 'ru.T34M43', side: 'ge', hex: 'uQ5', tags: { vca: 0, tca: 0 } },
    { id: 'rd', def: 'ge.467', side: 'ge', aboard: 't34' },
    { id: 'rlmg', def: 'ge.LMG', side: 'ge', heldBy: 'rd' },
  ];
  it('a Rider fires at half; a quarter from a vehicle in Motion; a quarter in all in the AFPh after the AFV moved (not an eighth)', () => {
    const a = setup(RIDE, { riders: ['rd'] });
    expect(fp(a.engine, a.state, { units: ['rd'] })).toBe(2);
    const b = setup(RIDE, { riders: ['rd'], phase: 'MPh' });
    b.state = tag(b.state, 't34', { motion: true });
    expect(fp(b.engine, b.state, { units: ['rd'] }, 'final')).toBe(1);
    const c = setup(RIDE, { riders: ['rd'], phase: 'AFPh' });
    c.state = tag(c.state, 't34', { moved: true });
    expect(fp(c.engine, c.state, { units: ['rd'] }, 'advancing')).toBe(1);
  });

  it('Riders may not use SW; they fire their own FP', () => {
    const { engine, state } = setup(RIDE, { riders: ['rd'] });
    expect(illegal(engine, state, { sw: ['rlmg'] })).toMatch(/Riders may not use SW/);
    expect(illegal(engine, state, { units: ['rd'] })).toBeNull();
    expect(simpleDeclarations(engine.env(state), 'ge', ['uQ7'], 'prep').some((d) => d.sw.includes('rlmg'))).toBe(false);
  });
});

describe('D2.4, D.3: Prep Fire by PRC', () => {
  it('the Passengers of a vehicle that started in Motion may not Prep Fire', () => {
    const { engine, state } = setup(TRUCK, { tags: { tr: { motion: true } } });
    expect(illegal(engine, state, { units: ['p1'] })).toMatch(/D2\.4/);
    expect(simpleDeclarations(engine.env(state), 'ge', ['uQ7'], 'prep').some((d) => d.units.includes('p1'))).toBe(false);
  });

  it('a Passenger that Prep Fires freezes its vehicle for the MPh; another Passenger unloads where it stands; next Player Turn both move and fire', () => {
    const { engine, state } = setup([...TRUCK, { id: 'p2', def: 'ge.467', side: 'ge', aboard: 'tr' }]);
    let s = act(engine, state, { type: 'fire', decl: { units: ['p1'], sw: [], target: 'uQ7' } }).state;
    s = playTo(engine, s, 'ge', 'MPh');
    expect(s.pieces['tr']!.tags['fire']).toBe('prep');
    expect(engine.env(s).query('vehicle.cannotStart', { vehicle: 'tr' }, null)).toMatch(/fired in the PFPh/);
    expect(engine.validate(s, { side: 'ge', decisionId: engine.currentDecision(s)!.id, type: 'pass.unload', vehicle: 'tr', units: ['p1'] } as never)).toMatch(/has fired/);
    s = act(engine, s, { type: 'pass.unload', vehicle: 'tr', units: ['p2'] }).state;
    expect(s.pieces['p2']!.loc.kind).toBe('hex');
    // The AFPh: the frozen truck's Passenger may not fire.
    s = playTo(engine, s, 'ge', 'AFPh');
    expect(illegal(engine, s, { units: ['p1'] }, 'advancing')).toBeTruthy();
    // The next German Player Turn: the markers are gone; the truck may start and its Passenger fires.
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s.pieces['tr']!.tags['fire']).toBeUndefined();
    expect(s.pieces['p1']!.tags['fire']).toBeUndefined();
    expect(illegal(engine, s, { units: ['p1'] })).toBeNull();
    s = playTo(engine, s, 'ge', 'MPh');
    expect(engine.env(s).query('vehicle.cannotStart', { vehicle: 'tr' }, null)).toBeNull();
  });
});

describe('D6.64: Fire Groups with PRC', () => {
  it('a truck Passenger forms no FG with a squad on foot; a CE armored halftrack Passenger does; a Rider only with Riders of its AFV', () => {
    const t = setup([...TRUCK, { id: 'f', def: 'ge.467', side: 'ge', hex: 'uQ5' }]);
    expect(illegal(t.engine, t.state, { units: ['p1', 'f'] })).toMatch(/D6\.64/);
    const h = setup([...HT, { id: 'f', def: 'ge.467', side: 'ge', hex: 'uQ5' }]);
    expect(illegal(h.engine, h.state, { units: ['h1', 'f'] })).toBeNull();
    const r = setup([{ id: 't34', def: 'ru.T34M43', side: 'ge', hex: 'uQ5', tags: { vca: 0, tca: 0 } }, { id: 'rd', def: 'ge.467', side: 'ge', aboard: 't34' }, { id: 'f', def: 'ge.467', side: 'ge', hex: 'uQ5' }], { riders: ['rd'] });
    expect(illegal(r.engine, r.state, { units: ['rd', 'f'] })).toMatch(/Riders form a Fire Group only/);
  });

  it('the squad on foot that fired at a target does not bind the truck Passengers to its Fire Group (A7.55)', () => {
    const { engine, state } = setup([...TRUCK, { id: 'f', def: 'ge.467', side: 'ge', hex: 'uQ5' }]);
    const s = act(engine, state, { type: 'fire', decl: { units: ['f'], sw: [], target: 'uQ7' } }).state;
    expect(illegal(engine, s, { units: ['p1'] })).toBeNull();
  });
});

describe('D6.65: a Passenger leader', () => {
  it('directs his vehicle\'s Passengers; not the units on foot once his vehicle is in Motion', () => {
    const { engine, state: s0 } = setup([...TRUCK, { id: 'ldr', def: 'ge.L91', side: 'ge', aboard: 'tr' }, { id: 'f', def: 'ge.467', side: 'ge', hex: 'uQ5' }], { phase: 'MPh' });
    expect(illegal(engine, s0, { units: ['p1'], directors: ['ldr'] }, 'final')).toBeNull();
    const state = tag(s0, 'tr', { motion: true });
    expect(illegal(engine, state, { units: ['f'], directors: ['ldr'] }, 'final')).toMatch(/D6\.65/);
    expect(illegal(engine, state, { units: ['p1'], directors: ['ldr'] }, 'final')).toBeNull();
  });
});

describe('D3.3: Bounding First Fire by the moving vehicle\'s PRC', () => {
  it('offered while the truck moves; halved as BFF and Mounted Fire; the Passenger then may not unload this MPh', () => {
    const { engine, state } = setup(TRUCK, { phase: 'MPh' });
    let s = defPass(engine, act(engine, state, { type: 'vmove.start', vehicle: 'tr' }).state);
    const bff = engine.legalActions(s, 'ge').filter((a) => a.type === 'prc.bff');
    expect(bff.length).toBeGreaterThan(0);
    expect(fp(engine, s, { units: ['p1'] }, 'bounding')).toBe(1);
    const decl = (bff.find((a) => (a['decl'] as FireDeclaration).units.includes('p1')) ?? bff[0]!)['decl'] as FireDeclaration;
    s = act(engine, s, { type: 'prc.bff', decl }).state;
    expect(s.pieces['p1']!.tags['fire']).toBeTruthy();
    expect(moveState(engine.env(s))?.units[0]).toBe('tr');
    expect(engine.validate(s, { side: 'ge', decisionId: engine.currentDecision(s)!.id, type: 'pass.unload', vehicle: 'tr', units: ['p1'] } as never)).toMatch(/has fired/);
    // A unit on foot never fires Bounding First Fire through this entry.
    expect(engine.validate(s, { side: 'ge', decisionId: engine.currentDecision(s)!.id, type: 'prc.bff', decl: { units: ['r'], sw: [], target: 'uQ5' } } as never)).toBeTruthy();
  });
});

describe('D3.3, D6.22, D6.63: Bounding First Fire at the outset of the MPh, before the vehicle expends any MP', () => {
  it('an armored halftrack\'s Passenger is not halved until the halftrack moves (D6.63)', () => {
    const { engine, state } = setup(HT, { phase: 'MPh' });
    let s = defPass(engine, act(engine, state, { type: 'vmove.begin', vehicle: 'ht' }).state);
    expect(fp(engine, s, { units: ['h1'] }, 'bounding')).toBe(4);
    s = defPass(engine, act(engine, s, { type: 'vmove.start', vehicle: 'ht' }).state);
    expect(fp(engine, s, { units: ['h1'] }, 'bounding')).toBe(2);
  });
  it('a Rider fires at half (Mounted Fire) before its AFV expends MP, a quarter once it has (D6.22)', () => {
    const RIDE: PieceSpec[] = [
      { id: 't34', def: 'ru.T34M43', side: 'ge', hex: 'uQ5', tags: { vca: 0, tca: 0 } },
      { id: 'rd', def: 'ge.467', side: 'ge', aboard: 't34' },
    ];
    const { engine, state } = setup(RIDE, { riders: ['rd'], phase: 'MPh' });
    let s = defPass(engine, act(engine, state, { type: 'vmove.begin', vehicle: 't34' }).state);
    expect(fp(engine, s, { units: ['rd'] }, 'bounding')).toBe(2);
    s = defPass(engine, act(engine, s, { type: 'vmove.start', vehicle: 't34' }).state);
    expect(fp(engine, s, { units: ['rd'] }, 'bounding')).toBe(1);
    // Next Player Turn the Rider fires at half again.
    s = defPass(engine, act(engine, s, { type: 'vmove.stop' }).state);
    s = playTo(engine, playTo(engine, defPass(engine, act(engine, s, { type: 'vmove.end' }).state), 'ru', 'RPh'), 'ge', 'PFPh');
    expect(fp(engine, s, { units: ['rd'] })).toBe(2);
  });
});

describe('A7.9: Passenger fire is not vehicular fire for Cowering', () => {
  it('a truck Passenger squad\'s attack may cower', () => {
    const { engine, state } = setup(TRUCK);
    const env = engine.env(state);
    const pax = buildAttack(env, { units: ['p1'], sw: [], target: 'uQ7' } as FireDeclaration, 'prep', 'ge');
    expect(env.query('fire.cowerShift', { attack: pax }, 0)).toBeGreaterThan(0);
  });
});

describe('D3.3: a vehicle (including its PRC) with a Bounding Fire counter cannot fire during its AFPh', () => {
  it('after its Passenger\'s Bounding First Fire neither the Passenger nor the halftrack\'s own MGs fire in the AFPh; next Player Turn both do', () => {
    const { engine, state } = setup(HT, { phase: 'MPh' });
    let s = defPass(engine, act(engine, state, { type: 'vmove.start', vehicle: 'ht' }).state);
    const bff = engine.legalActions(s, 'ge').find((a) => a.type === 'prc.bff' && (a['decl'] as FireDeclaration).units.includes('h1'))!;
    s = act(engine, s, { type: 'prc.bff', decl: bff['decl'] }).state;
    expect(s.pieces['h1']!.tags['fire']).toBe('bff');
    s = defPass(engine, act(engine, s, { type: 'vmove.stop', vehicle: 'ht' }).state);
    s = playTo(engine, s, 'ge', 'AFPh');
    const env = engine.env(s);
    const mgs = Object.values(s.pieces).filter((p) => p.loc.kind === 'held' && p.loc.by === 'ht').map((p) => p.id);
    expect(mgs.length).toBeGreaterThan(0);
    expect(env.query('prc.fireRefusal', { unit: 'h1', mode: 'advancing', anyTarget: true }, null)).toMatch(/Bounding Fire counter.*D3\.3/);
    expect(illegal(engine, s, { sw: mgs }, 'advancing')).toMatch(/D3\.3/);
    expect(simpleDeclarations(env, 'ge', ['uQ7'], 'advancing').some((d) => d.units.includes('h1'))).toBe(false);
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s.pieces['h1']!.tags['fire']).toBeUndefined();
    expect(illegal(engine, s, { units: ['h1'] })).toBeNull();
    expect(illegal(engine, s, { sw: mgs })).toBeNull();
  });

  it('the vehicle\'s own Bounding First Fire with its MGs bars its Passengers in the AFPh', () => {
    const { engine, state } = setup(HT, { phase: 'AFPh' });
    const mg = Object.values(state.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === 'ht')!.id;
    let s = tag(state, 'ht', { bff: true });
    s = tag(s, mg, { fire: 'bff' });
    expect(engine.env(s).query('prc.fireRefusal', { unit: 'h1', mode: 'advancing', anyTarget: true }, null)).toMatch(/D3\.3/);
  });
});

describe('D3.3: Bounding First Fire at the outset of the MPh is part of the vehicle\'s move', () => {
  it('once its Passengers fired, the vehicle taken up without starting may not be put back; it starts and moves on, and next Player Turn it moves normally', () => {
    const { engine, state } = setup(HT, { phase: 'MPh' });
    let s = defPass(engine, act(engine, state, { type: 'vmove.begin', vehicle: 'ht' }).state);
    const check = (x: GameState, a: Record<string, unknown>) => engine.validate(x, { side: 'ge', decisionId: engine.currentDecision(x)!.id, ...a } as never);
    expect(check(s, { type: 'move.cancel' })).toBeNull();
    const bff = engine.legalActions(s, 'ge').find((a) => a.type === 'prc.bff' && (a['decl'] as FireDeclaration).units.includes('h1'))!;
    s = act(engine, s, { type: 'prc.bff', decl: bff['decl'] }).state;
    if (engine.currentDecision(s)!.kind === 'gunDuel') s = act(engine, s, { type: 'gunDuel.decline' }).state;
    s = defPass(engine, s);
    expect(check(s, { type: 'move.cancel' })).toMatch(/part of its move.*D3\.3/);
    expect(check(s, { type: 'vmove.start', vehicle: 'ht' })).toBeNull();
    s = defPass(engine, act(engine, s, { type: 'vmove.start', vehicle: 'ht' }).state);
    s = defPass(engine, act(engine, s, { type: 'move.step', to: 'uQ4' }).state);
    expect(s.pieces['ht']!.loc).toMatchObject({ kind: 'hex', hex: 'uQ4' });
    s = defPass(engine, act(engine, s, { type: 'vmove.stop' }).state);
    s = defPass(engine, act(engine, s, { type: 'vmove.end' }).state);
    s = playTo(engine, playTo(engine, s, 'ru', 'RPh'), 'ge', 'MPh');
    expect(s.pieces['h1']!.tags['fire']).toBeUndefined();
    expect(check(s, { type: 'vmove.start', vehicle: 'ht' })).toBeNull();
  });
});
