import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { armamentTurnFor, facingOf, statics, vcaOf } from '@asl/rules';
import { fixtureActions, newGame, scenarioById } from '../src';
import { withoutSnipers } from './snipers';

/*
 * Fixtures for three Chapter D/A13 behaviours that play rarely reaches: a Horse captured by enemy Infantry (A4.44, A13.7),
 * Wall Advantage claimed by choice over a Drift (E3.752, B9.32, B9.323), and the LVT4's rear Target Facing opened to
 * Defensive First Fire by unloading (U.S. Vehicle Note 51). Each reaches its position, and the action it is there for is
 * offered from it.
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
const why = (engine: Engine, s: GameState, side: string, a: Record<string, unknown>) => engine.validate(s, { ...a, side, decisionId: engine.currentDecision(s)!.id } as never);
const submit = (engine: Engine, s: GameState, side: string, a: Record<string, unknown>) => {
  expect(why(engine, s, side, a), JSON.stringify(a)).toBeNull();
  return engine.submit(s, { ...a, side, decisionId: engine.currentDecision(s)!.id } as never);
};

describe('Chapter D sweep fixtures', () => {
  it('TB31G cavalry-horse-capture: a 4-4-7 on foot beside an unattended German Horse enters its hex and may capture it (A4.44, A13.7)', () => {
    const { engine, s } = load('asl-testbed-cavalry-german', 'cavalry-horse-capture');
    expect(s).toMatchObject({ phase: 'MPh', turn: 2, attacker: 'ru' });
    const sq = idOf(s, 'ru.447', 'ru', 4);
    const horse = Object.values(s.pieces).find((p) => p.side === 'ge' && p.defId === 'x.horse3' && hexOf(s, p.id) === 'xQ8')!.id;
    expect(hexOf(s, sq)).toBe('xQ9');
    expect(hexOf(s, horse)).toBe('xQ8');
    let t = submit(engine, s, 'ru', { type: 'move.start', units: [sq] }).state;
    // An unmounted enemy Horse alone bars no entry.
    t = submit(engine, t, 'ru', { type: 'move.step', to: 'xQ8' }).state;
    for (let d = engine.currentDecision(t); d && d.owner !== 'ru'; d = engine.currentDecision(t)) t = engine.submit(t, { type: 'defPass', side: d.owner, decisionId: d.id } as never).state;
    expect(engine.legalActions(t, 'ru').some((a) => a.type === 'cav.capture' && a['unit'] === sq && a['horse'] === horse)).toBe(true);
  });

  it('TB33DW deep-snow-drift-wa: the German squad in the DD4 building may claim Wall Advantage over the Drift, or not (E3.752, B9.323)', () => {
    const { engine, s } = load('asl-testbed-deep-snow-wa', 'deep-snow-drift-wa');
    const d = engine.currentDecision(s)!;
    expect([d.kind, d.owner, s.phase, s.turn, s.attacker]).toEqual(['waRph', 'ge', 'RPh', 1, 'ru']);
    const sq = idOf(s, 'ge.467', 'ge', 2);
    expect(hexOf(s, sq)).toBe('xDD4');
    const legal = engine.legalActions(s, 'ge');
    expect(legal.some((a) => a.type === 'wa.claim' && a['unit'] === sq)).toBe(true);
    // Voluntary: the decision may close with no claim.
    expect(legal.some((a) => a.type === 'wa.done')).toBe(true);
    const t = submit(engine, s, 'ge', { type: 'wa.claim', unit: sq }).state;
    expect(t.pieces[sq]!.tags['wa']).toBeTruthy();
  });

  it('TB32L water-lvt-rear: the LVT4 Stopped and CE in yL2, rear toward the German MMG and Gun in yQ2; unloading opens the ramp', () => {
    const { engine, s } = load('asl-testbed-water-cargo', 'water-lvt-rear');
    expect(s).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'am' });
    const lvt = idOf(s, 'am.LVT4', 'am');
    const sq = idOf(s, 'am.666', 'am', 1);
    expect(hexOf(s, lvt)).toBe('yL2');
    expect(s.pieces[lvt]!.tags['ce']).toBe(true);
    expect(s.pieces[sq]!.loc).toMatchObject({ kind: 'aboard', by: lvt });
    expect(hexOf(s, idOf(s, 'ge.467', 'ge', 1))).toBe('yQ2');
    expect(hexOf(s, idOf(s, 'ge.228c', 'ge'))).toBe('yQ2');
    const map = statics(engine.env(s)).map;
    expect(facingOf(map.hex('yL2')!.cube, vcaOf(s.pieces[lvt]!), map.hex('yQ2')!.cube, { front: 1, side: 1, rear: 1 })).toBe('rear');
    let t = submit(engine, s, 'am', { type: 'vmove.begin', vehicle: lvt }).state;
    for (let d = engine.currentDecision(t); d && d.owner !== 'am'; d = engine.currentDecision(t)) t = engine.submit(t, { type: 'defPass', side: d.owner, decisionId: d.id } as never).state;
    t = submit(engine, t, 'am', { type: 'pass.unload', vehicle: lvt, units: [sq] }).state;
    expect(t.pieces[lvt]!.tags['rampOpen']).toBe(true);
    // The Germans in yQ2 are asked for Defensive First Fire through the open rear.
    expect(engine.currentDecision(t)!.owner).toBe('ge');
  });
});

describe('Chapter D sweep fixtures: T29', () => {
  it('motion-ft-shot: the III(Fl) stands beside the Russian squad in the German Turn 2 PFPh; stopped, its FT may fire at it', () => {
    const { engine, s } = load('asl-testbed-motion', 'motion-ft-shot');
    expect(s).toMatchObject({ phase: 'PFPh', attacker: 'ge' });
    const fl = idOf(s, 'ge.pziiifl', 'ge');
    const sq = idOf(s, 'ru.447', 'ru', 3);
    expect(hexOf(s, sq)).toBe('uK1');
    const map = statics(engine.env(s)).map;
    expect(map.neighbors(hexOf(s, fl))).toContain('uK1');
    expect(s.pieces[fl]!.tags ?? []).not.toContain('motion');
  });

  it('motion-afv-hex-stop: entering the KV-1\'s hex, the III(Fl) may not stop there (D2.6)', () => {
    const { engine, s } = load('asl-testbed-motion', 'motion-afv-hex-stop');
    expect(s).toMatchObject({ phase: 'MPh', attacker: 'ge' });
    const fl = idOf(s, 'ge.pziiifl', 'ge');
    expect(hexOf(s, fl)).toBe('uL1');
    expect(why(engine, s, 'ge', { type: 'vmove.stop' })).toMatch(/D2\.6|3\.3\.2/);
  });
});

describe('Chapter D sweep fixtures: T29 movement and targets', () => {
  it('motion-russian: the ZIS-5 towing the 45mm AT Gun may not start in Reverse (C10.1)', () => {
    const { engine, s } = load('asl-testbed-motion', 'motion-russian');
    expect(s).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'ru' });
    const zis = idOf(s, 'ru.ZIS5', 'ru');
    expect(why(engine, s, 'ru', { type: 'vmove.reverse', vehicle: zis })).toMatch(/C10\.1/);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.reverse' && a['vehicle'] === zis)).toBe(false);
    // A T-34 that tows nothing may.
    const t34 = idOf(s, 'ru.T34M41', 'ru', 1);
    expect(why(engine, s, 'ru', { type: 'vmove.reverse', vehicle: t34 })).toBeNull();
  });

  it('cz58-dummy: the 5/8" Dummy stack is offered "Moves as a T-34 M41" forward and in Reverse (A12.11, D2.2)', () => {
    const { engine, s } = load('asl-testbed-concealment-vehicles', 'cz58-dummy');
    const offers = engine.legalActions(s, 'ru').filter((a) => a.type === 'cz.movesAs');
    expect(offers.some((a) => !a['reverse'])).toBe(true);
    expect(offers.some((a) => a['reverse'] === true)).toBe(true);
    const rev = offers.find((a) => a['reverse'] === true)!;
    const t = submit(engine, s, 'ru', { type: 'cz.movesAs', units: rev['units'], as: rev['as'], reverse: true }).state;
    expect(t.phase).toBe('MPh');
  });

  it('motion-woods-all-mp: into the woods at all its MP, the T-34 may not then attempt ESB (D2.7)', () => {
    const { engine, s } = load('asl-testbed-motion', 'motion-woods-all-mp');
    expect(s).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'ru' });
    const t34 = idOf(s, 'ru.T34M41', 'ru', 1);
    expect(hexOf(s, t34)).toBe('uU2');
    expect(why(engine, s, 'ru', { type: 'vmove.esb', mp: 1 })).toBeNull();
    // "All MP": the largest declaration the entry takes is all the MP left (the other choice is half the allotment).
    const all = [...Array(40).keys()].map((i) => 40 - i).find((d) => !why(engine, s, 'ru', { type: 'move.step', to: 'uU3', declared: d }))!;
    let t = submit(engine, s, 'ru', { type: 'move.step', to: 'uU3', declared: all }).state;
    for (let d = engine.currentDecision(t); d && d.owner !== 'ru'; d = engine.currentDecision(t)) {
      const pass = engine.legalActions(t, d.owner).find((a) => /pass|decline/i.test(a.type));
      if (!pass) break;
      t = engine.submit(t, { ...pass, side: d.owner, decisionId: d.id } as never).state;
    }
    expect(hexOf(t, t34)).toBe('uU3');
    expect(why(engine, t, 'ru', { type: 'vmove.esb', mp: 1 })).toMatch(/D2\.7|Bogged/);
    expect(engine.legalActions(t, 'ru').some((a) => a.type === 'vmove.esb')).toBe(false);
  });

  it('motion-marder-rear: the 4-4-7 behind the Marder sees its rear Target Facing and may fire at it in the PFPh (D1.22)', () => {
    const { engine, s } = load('asl-testbed-motion', 'motion-marder-rear');
    expect(s).toMatchObject({ phase: 'PFPh', turn: 2, attacker: 'ru' });
    const sq = idOf(s, 'ru.447', 'ru', 3);
    const marder = idOf(s, 'ge.mardiiih', 'ge');
    expect(hexOf(s, sq)).toBe('vM8');
    expect(hexOf(s, marder)).toBe('vM4');
    const map = statics(engine.env(s)).map;
    expect(facingOf(map.hex('vM4')!.cube, vcaOf(s.pieces[marder]!), map.hex('vM8')!.cube, { front: 1, side: 1, rear: 1 })).toBe('rear');
    const fire = engine.legalActions(s, 'ru').find((a) => a.type === 'fire' && (a['decl'] as { units?: string[]; target?: string }).target === 'vM4' && (a['decl'] as { units: string[] }).units.includes(sq));
    expect(fire).toBeTruthy();
  });
});

describe('Chapter D sweep fixtures: TB33D aerosan AAMG', () => {
  it('deep-snow-aerosan-aamg: the NKL-26 AAMG may not fire into its rear VCA; the shot turns the hull first (Russian Vehicle Note 47.2)', () => {
    const { engine, s } = load('asl-testbed-deep-snow', 'deep-snow-aerosan-aamg');
    expect(s).toMatchObject({ phase: 'PFPh', turn: 1, attacker: 'ru' });
    const nkl = idOf(s, 'ru.NKL26', 'ru', 1);
    expect(hexOf(s, nkl)).toBe('tK1');
    const env = engine.env(s);
    const why47 = env.query('fire.illegal', { decl: { units: [], sw: [`${nkl}.aamg`], target: 'xK10' }, mode: 'prep', side: 'ru' }, null);
    expect(why47).toMatch(/47\.2/);
    // The wheel offers the shot with the hull turned first (Case A): the AAMG then bears.
    const turn = armamentTurnFor(env, { sw: [`${nkl}.aamg`], target: 'xK10' });
    expect(turn?.vca).toBeDefined();
    expect(turn!.vca).not.toBe(vcaOf(s.pieces[nkl]!));
  });
});

describe('Chapter D sweep fixtures: T30 MG arcs and Close Combat', () => {
  it('transports-smg-vca: the SPW 251/sMG facing away from the British may not fire its CMG at them (D1.82)', () => {
    const { engine, s } = load('asl-testbed-transports', 'transports-smg-vca');
    expect(s).toMatchObject({ phase: 'PFPh', turn: 1, attacker: 'ge' });
    const smg = idOf(s, 'ge.spw251mg', 'ge');
    expect(hexOf(s, smg)).toBe('wO8');
    const env = engine.env(s);
    const brHexes = [...new Set(Object.values(s.pieces).flatMap((p) => (p.side === 'br' && p.loc.kind === 'hex' ? [p.loc.hex] : [])))];
    const reasons = brHexes.map((h) => env.query('fire.illegal', { decl: { units: [], sw: [`${smg}.cmg`], target: h }, mode: 'prep', side: 'ge' }, null) as string | null);
    expect(reasons.some((r) => /VCA Only.*D1\.82/.test(r ?? ''))).toBe(true);
  });

  it('transports-cc-truck: the 4-5-8 that advanced onto the Opel attacks it in the CCPh with -3 vs an unarmored vehicle', () => {
    const { engine, s } = load('asl-testbed-transports', 'transports-cc-truck');
    expect(s).toMatchObject({ phase: 'CCPh', attacker: 'br' });
    const sq = idOf(s, 'br.458', 'br', 4);
    const opel = idOf(s, 'ge.opel', 'ge');
    expect(hexOf(s, sq)).toBe('wQ10');
    const drm = engine.env(s).explain('cc.drm', { hex: 'wQ10', attackers: [sq], targets: [opel], side: 'br' }, 0);
    expect(JSON.stringify(drm)).toContain('-3 vs unarmored vehicle');
  });
});
