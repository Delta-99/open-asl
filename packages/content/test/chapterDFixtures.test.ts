import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { CAV_PREVENTION, isUnarmedPiece, statics, vehicleHasCrew, vehicleMgs } from '@asl/rules';
import { FixtureBuilder, fixtureActions, newGame, scenarioById } from '../src';
import { withoutSnipers } from './snipers';

/*
 * The Chapter D and E fixtures that set up one rule each to try in the app: each reaches its position, and the action it is
 * there for is offered (or refused with its rule's reason) from that position.
 */

function load(scenario: string, fixture: string) {
  const g = newGame(withoutSnipers(scenarioById(scenario)!), 'fixture-test');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, fixture)) state = g.engine.submit(state, a).state;
  return new Play(g.engine, state);
}

/** One side's moves from a fixture, the other side passing every Defensive First Fire chance unless `answer` says otherwise. */
class Play {
  constructor(
    readonly engine: Engine,
    public s: GameState,
  ) {}
  side(): string {
    return this.engine.currentDecision(this.s)!.owner!;
  }
  id(def: string, n = 1): string {
    return Object.values(this.s.pieces)
      .filter((p) => p.defId === def)
      .map((p) => p.id)
      .sort()[n - 1]!;
  }
  hex(id: string): string {
    const l = this.s.pieces[id]!.loc;
    return l.kind === 'hex' ? l.hex : l.kind;
  }
  legal(side: string): Record<string, unknown>[] {
    return this.engine.legalActions(this.s, side) as unknown as Record<string, unknown>[];
  }
  why(side: string, a: Record<string, unknown>): string | null {
    return this.engine.validate(this.s, { ...a, side, decisionId: this.engine.currentDecision(this.s)!.id } as never);
  }
  /** `side` acts; then the other side answers each decision with `answer` (default: pass). */
  act(side: string, a: Record<string, unknown>, answer: (kind: string) => Record<string, unknown> = () => ({ type: 'defPass' })): string[] {
    expect(this.why(side, a), JSON.stringify(a)).toBeNull();
    this.s = this.engine.submit(this.s, { ...a, side, decisionId: this.engine.currentDecision(this.s)!.id } as never).state;
    const kinds: string[] = [];
    for (let d = this.engine.currentDecision(this.s); d && d.owner !== side; d = this.engine.currentDecision(this.s)) {
      kinds.push(d.kind);
      this.s = this.engine.submit(this.s, { ...answer(d.kind), side: d.owner, decisionId: d.id } as never).state;
    }
    return kinds;
  }
}

describe('Chapter D fixtures', () => {
  it('TB31G cavalry-german-deploy: a mounted German squad may Deploy in its RPh (A1.31, A13.32)', () => {
    const p = load('asl-testbed-cavalry-german', 'cavalry-german-deploy');
    expect(p.s).toMatchObject({ phase: 'RPh', turn: 1, attacker: 'ge' });
    const sq = p.id('ge.467', 4);
    expect(p.hex(sq)).toBe('xT5');
    const horse = p.s.pieces[sq]!.tags['cav.horse'] as string;
    expect([p.s.pieces[horse]?.defId, p.hex(horse)]).toEqual(['x.horse3', 'xT5']);
    expect(p.legal('ge').some((a) => a.type === 'rally.deploy' && a['unit'] === sq)).toBe(true);
  });

  it('TB31G cavalry-gun-prevention: Cavalry Charging the Gun\'s Location meets the crew\'s OVR Prevention first (A13.351, C5.64)', () => {
    const p = load('asl-testbed-cavalry-german', 'cavalry-gun-prevention');
    expect(p.s).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'ru' });
    expect(p.hex(p.id('ge.228c'))).toBe('xL8');
    const sq = Object.values(p.s.pieces).find((x) => x.defId === 'ru.447' && p.hex(x.id) === 'tN1')!.id;
    p.act('ru', { type: 'move.start', units: [sq, p.id('ru.L91')] });
    const charge = p.legal('ru').find((a) => a.type === 'cav.charge' && a['target'] === 'xL8')!;
    expect(charge).toBeDefined();
    const seen = p.act('ru', charge);
    const map = statics(p.engine.env(p.s)).map;
    const prevent = (kind: string) => (kind === CAV_PREVENTION ? (p.legal('ge').find((a) => a.type === 'cav.prevent') ?? { type: 'defPass' }) : kind === 'mandatoryTpbf' ? p.legal('ge').find((a) => a.type === 'tpbf.fire')! : { type: 'defPass' });
    for (let i = 0; i < 20 && p.hex(sq) !== 'xL8' && p.side() === 'ru'; i++) {
      const steps = p.legal('ru').filter((a) => a.type === 'move.step' && !a['bypass']);
      steps.sort((a, b) => map.distance(a['to'] as string, 'xL8') - map.distance(b['to'] as string, 'xL8'));
      seen.push(...p.act('ru', steps[0]!, prevent));
    }
    expect(p.hex(sq)).toBe('xL8');
    expect(seen).toContain(CAV_PREVENTION);
  });

  it('TB32L water-lvt-cargo: the CE LVT4 loads its Gun; the Jeep drives into its hex and aboard (U.S. Vehicle Note 51)', () => {
    const p = load('asl-testbed-water-cargo', 'water-lvt-cargo');
    expect(p.s).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'am' });
    const [lvt, jeep] = [p.id('am.LVT4'), p.id('am.Jeep')];
    expect([p.hex(lvt), p.hex(p.id('am.228c')), p.hex(jeep)]).toEqual(['yH5', 'yH5', 'yH4']);
    const s0 = p.s;
    p.act('am', { type: 'vmove.begin', vehicle: lvt });
    expect(p.legal('am').some((a) => a.type === 'lvt.loadGun' && a['gun'] === p.id('am.AT57L'))).toBe(true);
    p.s = s0;
    p.act('am', { type: 'vmove.start', vehicle: jeep });
    p.act('am', { type: 'move.step', to: 'yH5' });
    expect(p.legal('am').some((a) => a.type === 'lvt.driveOn' && a['lvt'] === lvt)).toBe(true);
  });

  it('TB32L water-dukw-passengers: a DUKW waits offboard with a squad aboard, to enter with it (D16.8, D6.1)', () => {
    const p = load('asl-testbed-water-cargo', 'water-dukw-passengers');
    expect(p.s).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'am' });
    const dukw = p.id('am.DUKW');
    expect(p.s.pieces[p.id('am.666', 5)]!.loc).toMatchObject({ kind: 'aboard', by: dukw });
    expect(p.legal('am').some((a) => a.type === 'vmove.start' && a['vehicle'] === dukw)).toBe(true);
    // It waits opposite yA5, the road's Open Ground hex, not the woods of yA4: it enters with no woods Bog Check.
    p.act('am', { type: 'vmove.start', vehicle: dukw });
    expect(p.legal('am').filter((a) => a.type === 'move.step' && !String(a['to']).includes('#')).map((a) => a['to'])).toEqual(['yA5']);
  });

  it('TB33 snow-truck-road: the truck on the road faces along it', () => {
    const p = load('asl-testbed-snow', 'snow-truck-road');
    p.act('ge', { type: 'vmove.start', vehicle: p.id('ge.opel') });
    expect(p.legal('ge').some((a) => a.type === 'move.step' && a['to'] === 'xL1')).toBe(true);
  });

  it('TB33D deep-snow-drift: a fresh squad crosses the Drift, one that has spent MF may not (E3.752); the tank faces its Drift', () => {
    const p = load('asl-testbed-deep-snow', 'deep-snow-drift');
    const s0 = p.s;
    p.act('ge', { type: 'move.start', units: [p.id('ge.467', 2)] });
    expect(p.why('ge', { type: 'move.step', to: 'xCC5' })).toBeNull();
    p.s = s0;
    p.act('ge', { type: 'move.start', units: [p.id('ge.467', 3)] });
    p.act('ge', { type: 'move.step', to: 'xCC4' });
    expect(p.why('ge', { type: 'move.step', to: 'xCC5' })).toMatch(/E3\.752/);
    p.s = s0;
    p.act('ge', { type: 'vmove.start', vehicle: p.id('ge.pziiin') });
    expect(p.why('ge', { type: 'move.step', to: 'xFF5' })).toBeNull();
  });

  it('TB33D deep-snow-aerosan: the Woods-Road hex along the road, no woods (D17.2), an overstacked hex ahead (A5.11)', () => {
    const p = load('asl-testbed-deep-snow', 'deep-snow-aerosan');
    expect(Object.values(p.s.pieces).filter((x) => x.side === 'ru' && p.hex(x.id) === 'tC3' && x.defId === 'ru.447')).toHaveLength(4);
    const s0 = p.s;
    p.act('ru', { type: 'vmove.start', vehicle: p.id('ru.NKL26', 1) });
    expect(p.why('ru', { type: 'move.step', to: 'tD4' })).toMatch(/D17\.2/);
    expect(p.why('ru', { type: 'move.step', to: 'tC5', mp: 4 })).toBeNull();
    p.s = s0;
    p.act('ru', { type: 'vmove.start', vehicle: p.id('ru.NKL26', 2) });
    expect(p.legal('ru').some((a) => a.type === 'move.step' && a['to'] === 'tC3')).toBe(true);
  });

  it('TB33M mud-smoke: no Smoke grenades in Mud outside a building, nor the tank\'s smoke dispenser (E3.734)', () => {
    const p = load('asl-testbed-mud', 'mud-smoke');
    const tank = p.id('ge.pziiin');
    expect(p.engine.env(p.s).query('vehicle.smokeIllegal', { vehicle: tank, defending: false }, null as string | null)).toMatch(/E3\.734/);
    const sq = p.id('ge.467', 1);
    p.act('ge', { type: 'move.start', units: [sq] });
    expect(p.why('ge', { type: 'move.smoke', unit: sq, target: 'xK2' })).toMatch(/E3\.734/);
  });

  it('TB30M cycles-recombine: two HS cycles Deployed in an earlier RPh may Recombine with their Riders (D15.44, A1.32)', () => {
    const p = load('asl-testbed-cycles', 'cycles-recombine');
    expect(p.s).toMatchObject({ phase: 'RPh', attacker: 'ge' });
    expect(p.legal('ge').some((a) => a.type === 'cycle.ridersRecombine')).toBe(true);
  });
});

/** The piece of `def` in hex `hex` (or aboard a vehicle there). */
const inHex = (p: Play, def: string, hex: string) =>
  Object.values(p.s.pieces).find((x) => {
    if (x.defId !== def) return false;
    const l = x.loc.kind === 'aboard' ? p.s.pieces[x.loc.by]!.loc : x.loc;
    return l.kind === 'hex' && l.hex === hex;
  })!.id;
const decls = (p: Play, side: string) => p.legal(side).flatMap((a) => (a.type === 'fire' ? [a['decl'] as Record<string, unknown>] : []));

describe('Chapter D fixtures: positions no other fixture reaches', () => {
  it('TB30DP dc-passenger: a Passenger of the CE SPW 251/1 may Throw its DC at the ADJACENT 4-4-7 (A23.6, D6.62)', () => {
    const p = load('asl-testbed-transports-1943-pax', 'dc-passenger');
    expect(p.s).toMatchObject({ phase: 'PFPh', turn: 1, attacker: 'ge' });
    const [spw, sq] = [inHex(p, 'ge.spw2511', 'wQ10'), inHex(p, 'ge.467', 'wQ10')];
    expect(p.s.pieces[sq]!.loc).toMatchObject({ kind: 'aboard', by: spw });
    expect(p.s.pieces[spw]!.tags['paxBu']).toBeUndefined();
    const ru = inHex(p, 'ru.447', 'xQ1');
    const dc = decls(p, 'ge').find((d) => d['dcThrow'] === sq && d['target'] === 'xQ1');
    expect(dc).toBeDefined();
    const charge = (dc!['sw'] as string[])[0]!;
    p.act('ge', { type: 'fire', decl: dc });
    // A Thrown DC is gone once used (A23.6); the halftrack and its Passengers play on into the next German Player Turn.
    expect(p.s.pieces[charge]?.loc).not.toMatchObject({ kind: 'held', by: sq });
    expect(p.s.pieces[ru]).toBeDefined();
    const f = new FixtureBuilder(p.engine, p.s);
    f.until('MPh', { turn: 2, attacker: 'ge' });
    p.s = f.state;
    expect(p.s.pieces[sq]!.loc).toMatchObject({ kind: 'aboard', by: spw });
    expect(p.legal('ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === spw)).toBe(true);
  });

  it('TB30DP obs-halftrack: the 9-1 Passenger with the radio calls his battery from the CE halftrack, not once it is Buttoned Up (C1.6, D6.62)', () => {
    const p = load('asl-testbed-transports-1943-pax', 'obs-halftrack');
    expect(p.s).toMatchObject({ phase: 'PFPh', turn: 1, attacker: 'ge' });
    const spw = inHex(p, 'ge.spw2511', 'wQ8');
    expect(p.s.pieces[inHex(p, 'ge.L91', 'wQ8')]!.loc).toMatchObject({ kind: 'aboard', by: spw });
    expect(p.legal('ge').some((a) => a.type === 'asl.oba.contact' && a['battery'] === 'ge-105')).toBe(true);
    // Buttoned Up in the German MPh, its Passengers may not spot in the next Prep Fire Phase (C1.6).
    const f = new FixtureBuilder(p.engine, p.s);
    f.until('MPh', { turn: 1, attacker: 'ge' });
    // The crew and its Passengers Button Up together (D5.33, D6.62).
    f.act({ type: 'vmove.begin', vehicle: spw });
    f.settle('ge');
    f.act({ type: 'vmove.ce', vehicle: spw, ce: false });
    f.settle('ge');
    for (const t of ['vmove.end', 'move.end']) if (f.engine.legalActions(f.state, 'ge').some((a) => a.type === t)) f.act({ type: t });
    f.until('PFPh', { turn: 2, attacker: 'ge' });
    p.s = f.state;
    expect(p.s.pieces[spw]!.tags['paxBu']).toBe(true);
    expect(p.legal('ge').some((a) => a.type === 'asl.oba.contact')).toBe(false);
    expect(p.why('ge', { type: 'asl.oba.contact', battery: 'ge-105' })).toMatch(/must be CE to spot \(ASLRB C1\.6\)/);
  });

  it('TB30DP bazooka-no-room: the M3A1 full with a 4-4-7 and a 2-3-7, its inherent BAZ may not take counter form (U.S. Vehicle Note Z)', () => {
    const p = load('asl-testbed-transports-1943-pax', 'bazooka-no-room');
    expect(p.s).toMatchObject({ phase: 'PFPh', turn: 1, attacker: 'ru' });
    const ht = inHex(p, 'am.M3A1ht', 'xQ2');
    for (const def of ['ru.447', 'ru.237h']) expect(p.s.pieces[inHex(p, def, 'xQ2')]!.loc).toMatchObject({ kind: 'aboard', by: ht });
    expect(p.legal('ru').some((a) => a.type === 'inherentSw.form')).toBe(false);
    expect(p.why('ru', { type: 'inherentSw.form', vehicle: ht })).toMatch(/No unused PP capacity.*U\.S\. Vehicle Note Z/);
  });

  it('TB33DC drift-gallop: Gallop is greyed in Deep Snow off a plowed road; the Drift crossing takes ALL its MF and ends its move (E3.733, D2.7, E3.752)', () => {
    const p = load('asl-testbed-deep-snow-cavalry', 'drift-gallop');
    expect(p.s).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'ru' });
    const [sq, horse] = [inHex(p, 'ru.447', 'xCC5'), inHex(p, 'x.horse3', 'xCC5')];
    expect(p.s.pieces[sq]!.tags['cav.horse']).toBe(horse);
    p.act('ru', { type: 'move.start', units: [sq] });
    expect(p.legal('ru').some((a) => a['type'] === 'cav.gallop')).toBe(false);
    expect(p.why('ru', { type: 'cav.gallop', horse })).toMatch(/In Deep Snow Cavalry Gallops only across plowed road hexsides \(ASLRB E3\.733\)/);
    p.act('ru', { type: 'move.step', to: 'xCC4' });
    expect(p.hex(sq)).toBe('xCC4');
    // D2.7: no further movement after the ALL-MF crossing; no step and no Gallop are offered.
    expect(p.legal('ru').some((a) => a['type'] === 'move.step' || a['type'] === 'cav.gallop')).toBe(false);
    expect(p.s.pieces[horse]!.tags['cavGallop']).toBeUndefined();
  });

  it('TB33DC wire-cavalry: the mounted squad may not enter the open Wire beside it (B26.42)', () => {
    const p = load('asl-testbed-deep-snow-cavalry', 'wire-cavalry');
    const sq = inHex(p, 'ru.447', 'xCC5');
    p.act('ru', { type: 'move.start', units: [sq] });
    expect(p.why('ru', { type: 'move.step', to: 'xCC6' })).toMatch(/Cavalry may not enter a Wire Location \(ASLRB B26\.42\)/);
    expect(p.why('ru', { type: 'move.step', to: 'xBB5' })).toBeNull();
  });

  it('TB33DC dc-cavalry: the mounted 4-4-7 may Throw its DC at the ADJACENT German 4-6-7 (A23.6)', () => {
    const p = load('asl-testbed-deep-snow-cavalry', 'dc-cavalry');
    expect(p.s).toMatchObject({ phase: 'PFPh', turn: 1, attacker: 'ru' });
    const sq = inHex(p, 'ru.447', 'xK8');
    expect(p.s.pieces[sq]!.tags['cav.horse']).toBeDefined();
    expect(decls(p, 'ru').some((d) => d['dcThrow'] === sq && d['target'] === 'xK7')).toBe(true);
  });

  it('TB19W wreck-flame: the FT, a MOL and a Thrown DC may each attack the wreck though German units share its Location (D10.1, A22, A22.6, A23.6)', () => {
    const p = load('asl-testbed-demolition-wreck', 'wreck-flame');
    expect(p.s).toMatchObject({ phase: 'PFPh', turn: 2, attacker: 'ru' });
    const wreck = inHex(p, 'ge.psw2341', 'uS5');
    expect(p.s.pieces[wreck]!.tags).toMatchObject({ wreck: true });
    expect(p.s.pieces[wreck]!.tags['burning']).toBeUndefined();
    expect(Object.values(p.s.pieces).some((x) => x.side === 'ge' && x.loc.kind === 'hex' && x.loc.hex === 'uS5' && x.id !== wreck)).toBe(true);
    const [dcSq, ftSq] = [inHex(p, 'ru.447', 'uR5'), inHex(p, 'ru.447', 'uR4')];
    const vsWreck = decls(p, 'ru').filter((d) => d['target'] === 'uS5' && d['vsVehicle'] === wreck);
    expect(vsWreck.some((d) => d['dcThrow'] === dcSq)).toBe(true);
    expect(vsWreck.some((d) => (d['sw'] as string[]).some((w) => p.s.pieces[w]!.defId === 'ru.FT') && (d['sw'] as string[]).length === 1)).toBe(true);
    expect(vsWreck.some((d) => d['mol'] === ftSq)).toBe(true);
    expect(vsWreck.some((d) => d['mol'] === dcSq)).toBe(true);
  });

  it('TB32LA lvt-afv-cargo: the 4-ton Carrier drives aboard the CE LVT4; the 8.5-ton M5(a) may not (U.S. Vehicle Note 51)', () => {
    const p = load('asl-testbed-water-cargo-afv', 'lvt-afv-cargo');
    expect(p.s).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'am' });
    const [lvt, carrier, m5a] = [inHex(p, 'am.LVT4', 'yH5'), inHex(p, 'br.carra', 'yH4'), inHex(p, 'br.m5a', 'yH6')];
    const s0 = p.s;
    p.act('am', { type: 'vmove.start', vehicle: carrier });
    p.act('am', { type: 'move.step', to: 'yH5' });
    expect(p.legal('am').some((a) => a.type === 'lvt.driveOn' && a['lvt'] === lvt)).toBe(true);
    // The M5(a)'s start takes a Mechanical Reliability DR (D2.51): other vehicles start and stop first until it stays Mobile.
    p.s = s0;
    const others = Object.values(s0.pieces).filter((x) => x.side === 'am' && x.loc.kind === 'hex' && ![lvt, carrier, m5a].includes(x.id) && !!p.legal('am').find((a) => a.type === 'vmove.start' && a['vehicle'] === x.id));
    for (const burn of [undefined, ...others]) {
      p.s = s0;
      if (burn) {
        p.act('am', { type: 'vmove.start', vehicle: burn.id });
        for (const t of ['vmove.stop', 'vmove.end']) if (p.legal('am').some((a) => a.type === t)) p.act('am', { type: t });
      }
      p.act('am', { type: 'vmove.start', vehicle: m5a });
      if (p.s.pieces[m5a]!.tags['immob'] !== true) break;
    }
    expect(p.s.pieces[m5a]!.tags['immob']).toBeUndefined();
    p.act('am', { type: 'move.step', to: 'yH5' });
    expect(p.legal('am').some((a) => a.type === 'lvt.driveOn')).toBe(false);
    expect(p.why('am', { type: 'lvt.driveOn', lvt })).toMatch(/≤ 4 tons \(U\.S\. Vehicle Note 51\)/);
  });

  it('TB32LA m5a: the armed M5(a) has a crew and fires its AAMG at the 4-6-7; the bare one is unarmed, with only a Driver (British Vehicle Note I)', () => {
    const p = load('asl-testbed-water-cargo-afv', 'm5a');
    expect(p.s).toMatchObject({ phase: 'PFPh', turn: 1, attacker: 'am' });
    const env = p.engine.env(p.s);
    const [armed, bare] = [inHex(p, 'br.m5a', 'yJ2'), inHex(p, 'br.m5a', 'yI3')];
    const aamg = vehicleMgs(env, armed).aamg!;
    expect(aamg).toBeDefined();
    expect([vehicleHasCrew(env, armed), isUnarmedPiece(env, p.s.pieces[armed]!)]).toEqual([true, false]);
    expect([vehicleHasCrew(env, bare), isUnarmedPiece(env, p.s.pieces[bare]!)]).toEqual([false, true]);
    expect(vehicleMgs(env, bare).aamg).toBeUndefined();
    expect(p.why('am', { type: 'fire', decl: { units: [], sw: [aamg.id], target: 'yQ3' } })).toBeNull();
    expect(decls(p, 'am').some((d) => (d['sw'] as string[]).includes(aamg.id) && d['target'] === 'yQ3')).toBe(true);
  });

  it('TB29 marder-ce: the CE Marder III(t)H\'s crew takes +3 through its front Target Facing in 1944, +2 through its side (D5.31, German Vehicle Note G)', () => {
    const p = load('asl-testbed-motion', 'marder-ce');
    expect(p.s).toMatchObject({ phase: 'PFPh', turn: 1, attacker: 'ru' });
    const marder = inHex(p, 'ge.mardiiih', 'vT4');
    expect(p.s.pieces[marder]!.tags['ce']).toBe(true);
    const env = p.engine.env(p.s);
    expect(env.query('vehicle.ceDrm', { vehicle: marder, from: 'uW1' }, 2)).toBe(3);
    expect(env.query('vehicle.ceDrm', { vehicle: marder, from: 'uY1' }, 2)).toBe(2);
    for (const [hex, mg] of [['uW1', 'ru.MMG'], ['uY1', 'ru.LMG']] as const) {
      const sq = inHex(p, 'ru.447', hex);
      const w = Object.values(p.s.pieces).find((x) => x.defId === mg && x.loc.kind === 'held' && x.loc.by === sq)!.id;
      expect(p.why('ru', { type: 'fire', decl: { units: [], sw: [w], target: 'vT4' } }), hex).toBeNull();
    }
  });

  it('TB26 hero-repair: the hero Rider may repair the malfunctioned AAMG in the RPh; the squad Rider and the BU crew may not (D3.7, A15.23)', () => {
    const p = load('asl-testbed-ordnance', 'hero-repair');
    expect(p.s).toMatchObject({ phase: 'RPh', turn: 2, attacker: 'ge' });
    const tank = inHex(p, 'ge.pzivj', 'uP1');
    const aamg = vehicleMgs(p.engine.env(p.s), tank).aamg!;
    expect(aamg.tags['malf']).toBe(true);
    const [hero, squad] = [inHex(p, 'ge.L91', 'uP1'), inHex(p, 'ge.467', 'uP1')];
    for (const u of [hero, squad]) expect(p.s.pieces[u]!.loc).toMatchObject({ kind: 'aboard', by: tank, as: 'rider' });
    expect(p.legal('ge').some((a) => a.type === 'vehicle.repair' && a['weapon'] === aamg.id && a['by'] === hero)).toBe(true);
    expect(p.why('ge', { type: 'vehicle.repair', vehicle: tank, weapon: aamg.id, by: squad })).toMatch(/hero Rider for its AAMG.*D3\.7/);
    if (p.s.pieces[tank]!.tags['ce'] !== true) expect(p.why('ge', { type: 'vehicle.repair', vehicle: tank, weapon: aamg.id })).not.toBeNull();
  });
});
