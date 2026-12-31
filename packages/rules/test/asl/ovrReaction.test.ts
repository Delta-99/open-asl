import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { CC_RF, aslCoreModules, nonCcRfRefusal, pendingOvr, type PendingOvr, piecesModule, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Reaction Fire against a vehicle (ASLRB D7.2-D7.23). Board u, every hex Open Ground but those named. The Russian T-34 in uE3
 * (VCA 0, north) moves into uE2 and overruns the German units there, or merely drives in.
 */
const open: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_FIRST = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const T34: PieceSpec = { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uE3', tags: { vca: 0, ca: 0 } };
const KEEP: PieceSpec = { id: 'g9', def: 'ge.467', side: 'ge', hex: 'uA10' };

const game = (pieces: PieceSpec[], dice: number[], terrain = open, mover: PieceSpec = T34) =>
  makeEngine({ board: 'u', terrain, scenario: RU_FIRST, modules: ASL, startPhase: 'MPh', pieces: [mover, KEEP, ...pieces], dice, seed: 'ovrReaction' });

class Run {
  events: GameEvent[] = [];
  constructor(
    readonly engine: Engine,
    public s: GameState,
  ) {}
  go(a: Record<string, unknown>) {
    const t = act(this.engine, this.s, a);
    this.events.push(...t.events);
    this.s = t.state;
    return this;
  }
  check(a: Record<string, unknown>) {
    const d = this.engine.currentDecision(this.s)!;
    return this.engine.validate(this.s, { side: d.owner, decisionId: d.id, ...a } as Action);
  }
  get d() {
    return this.engine.currentDecision(this.s);
  }
  legal(side = this.d?.owner ?? 'ge') {
    return this.engine.legalActions(this.s, side);
  }
  of(type: string) {
    return this.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
  }
  /** The German passes every Defensive First Fire chance until the Russian has the decision again. */
  passGe() {
    while (this.d?.owner === 'ge' && this.d.kind === 'firstFire') this.go({ type: 'defPass' });
    return this;
  }
  get reactionWindow() {
    return this.d?.kind === 'firstFire' && (this.d.data as { ovrReaction?: boolean }).ovrReaction === true;
  }
  /** Play on to the start of the next Player Turn's MPh (German), taking the plain way through each decision. */
  toNextPlayerTurn(stop: (r: Run) => boolean = (r) => r.s.attacker === 'ge' && r.s.phase === 'MPh') {
    for (let i = 0; i < 400 && !stop(this); i++) {
      const d = this.d!;
      const legal = this.engine.legalActions(this.s, d.owner);
      const pick =
        legal.find((x) => x.type === 'defPass') ??
        legal.find((x) => x.type === 'vmove.end' || x.type === 'move.end') ??
        legal.find((x) => x.type === 'endPhase') ??
        legal.find((x) => /done|pass|skip|decline|none|stay/i.test(x.type)) ??
        legal[0]!;
      this.go(pick as unknown as Record<string, unknown>);
    }
    return this;
  }
}

/** The T-34 starts and steps into uE2, overrunning (`vovr`) or not. */
function enter(pieces: PieceSpec[], dice: number[], opts: { ovr?: boolean; terrain?: Record<string, HexTerrainSpec> } = {}) {
  const { engine, state } = game(pieces, dice, opts.terrain);
  const r = new Run(engine, state).go({ type: 'vmove.start', vehicle: 't34' }).passGe();
  const step = r.legal('ru').find((a) => a.type === 'move.step' && a['to'] === 'uE2' && (opts.ovr === false ? !a['vovr'] : !!a['vovr']));
  expect(step, 'the step').toBeDefined();
  return r.go(step as unknown as Record<string, unknown>);
}
const sq = (id: string, tags: PieceSpec['tags'] = {}, hex = 'uE2'): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex, tags });

describe('D7.2: the Reaction window comes after the Overrun', () => {
  it('with the OVR pending the squad has no CC Reaction Fire; once the OVR is resolved it has, in a window of its own', () => {
    // The OVR DR 6+6 -1 FFMO: no effect on the 4-6-7 (an Original 12: one of its three weapons malfunctions by Random Selection,
    // D7.17, dr 1, 2, 3). Then the PAATC 3+3 and the CC DR 6+5 (no effect vs CCV 5).
    const r = enter([sq('g1')], [6, 6, 1, 2, 3, 3, 3, 6, 5]);
    expect(pendingOvr(r.engine.env(r.s))?.phase).toBe('before');
    expect(r.d?.kind).toBe('firstFire');
    expect(r.legal().some((a) => a.type === 'reactionFire')).toBe(false);
    expect(r.check({ type: 'reactionFire', unit: 'g1' })).toMatch(/after the Overrun is resolved \(ASLRB D7\.2\)/);
    r.go({ type: 'defPass' });
    expect(r.of('asl.ovr.resolved')).toHaveLength(1);
    expect(r.reactionWindow).toBe(true);
    expect(r.legal().some((a) => a.type === 'reactionFire' && a['unit'] === 'g1')).toBe(true);
    r.go({ type: 'reactionFire', unit: 'g1' });
    expect(r.of('sk3.cc.vsVehicle')[0]).toMatchObject({ reaction: true, result: 'none' });
  });

  it('a plain entry (no OVR) offers CC Reaction Fire at once, as in the Starter Kit', () => {
    const r = enter([sq('g1')], [3, 3, 6, 5], { ovr: false });
    expect(r.d?.kind).toBe('firstFire');
    expect(r.legal().some((a) => a.type === 'reactionFire' && a['unit'] === 'g1')).toBe(true);
  });

  it('in the window only units in the OVR Location fire, and only at it (D7.22)', () => {
    const r = enter([sq('g1'), sq('g2', {}, 'uE1')], [6, 6, 1, 2, 3]);
    r.go({ type: 'defPass' });
    expect(r.reactionWindow).toBe(true);
    expect(r.check({ type: 'defFire', decl: { units: ['g2'], sw: [], target: 'uE2' } })).toMatch(/Only DEFENDER units in the Overrun Location/);
    expect(r.check({ type: 'defFire', decl: { units: ['g1'], sw: [], target: 'uE2' } })).toBeNull();
    expect(r.legal().some((a) => a.type === 'defFire' && (a['decl'] as { units: string[] }).units.includes('g1'))).toBe(true);
  });
});

describe('D7.21: CC Reaction Fire and its CC counter', () => {
  it('after a failed CC Reaction Fire the squad (and its SW) is marked CC: no TPBF Reaction Fire; next Player Turn it moves and fires', () => {
    const r = enter([sq('g1'), { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g1' }], [6, 6, 1, 2, 3, 3, 3, 6, 5]);
    r.go({ type: 'defPass' }).go({ type: 'reactionFire', unit: 'g1' });
    expect(r.s.pieces['g1']!.tags[CC_RF]).toBe(true);
    expect(r.s.pieces['lmg']!.tags[CC_RF]).toBe(true);
    expect(r.d?.kind).toBe('firstFire');
    expect(r.check({ type: 'defFire', decl: { units: ['g1'], sw: [], target: 'uE2' } })).toMatch(/marked with a CC counter after its CC Reaction Fire: no Non-CC Reaction Fire \(ASLRB D7\.21\)/);
    // The Russian ends the move; in the DFPh the squad may still fire (only Non-CC Reaction Fire is barred).
    r.toNextPlayerTurn((x) => x.s.phase === 'DFPh' && x.d?.owner === 'ge');
    expect(r.s.pieces['g1']!.tags[CC_RF]).toBe(true);
    r.toNextPlayerTurn();
    expect(r.s.pieces['g1']!.tags[CC_RF]).toBeUndefined();
    expect(r.s.pieces['lmg']!.tags[CC_RF]).toBeUndefined();
    expect(r.legal('ge').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('g1'))).toBe(true);
  });

  it('no CC counter when the CC Reaction Fire eliminates the vehicle', () => {
    // CC Original DR 1+1 with the Non-Stopped +2: the third die 1 eliminates it (SK4 3.8); then the Field Promotion dr.
    const r = enter([sq('g1')], [6, 6, 1, 2, 3, 3, 3, 1, 1, 1]);
    r.go({ type: 'defPass' }).go({ type: 'reactionFire', unit: 'g1' });
    expect(r.of('sk3.cc.vsVehicle')[0]).toMatchObject({ result: 'eliminated' });
    expect(r.s.pieces['g1']!.tags[CC_RF]).toBeUndefined();
  });

  it('a failed PAATC pins the squad: no CC attack, no fire counter, and no Non-CC Reaction Fire instead', () => {
    const r = enter([sq('g1')], [6, 6, 1, 2, 3, 5, 4]);
    r.go({ type: 'defPass' }).go({ type: 'reactionFire', unit: 'g1' });
    expect(r.of('sk3.paatc')[0]).toMatchObject({ passed: false });
    expect(r.s.pieces['g1']!.tags['pinned']).toBe(true);
    expect(r.s.pieces['g1']!.tags['fire']).toBeUndefined();
    expect(r.of('sk3.cc.vsVehicle')).toEqual([]);
    expect(r.of('asl.ovr').map((e) => (e['ovr'] as { paatcFailed?: string[] } | null)?.paatcFailed).find((x) => x)).toEqual(['g1']);
    // Its TPBF is refused (D7.21), so with no one else to react the window closes and the T-34 moves on.
    const last = r.of('asl.ovr').map((e) => e['ovr'] as PendingOvr | null).filter((x): x is PendingOvr => !!x).pop()!;
    expect(nonCcRfRefusal(r.engine.env(r.s), last, 'g1')).toMatch(/failed its Reaction Fire PAATC: no Non-CC Reaction Fire instead \(ASLRB D7\.21\)/);
    expect(r.d).toMatchObject({ kind: 'phase', owner: 'ru' });
  });

  it('an Unarmed unit and a unit in Melee may not CC Reaction Fire (A20.5, D7.21)', () => {
    const r = enter([{ id: 'u1', def: 'x.unarmed', side: 'ge', hex: 'uE2' }], [], { ovr: false });
    const d = r.d;
    if (d?.kind === 'firstFire') expect(r.check({ type: 'reactionFire', unit: 'u1' })).toMatch(/Unarmed/);
    else expect(r.legal('ge').some((a) => a.type === 'reactionFire')).toBe(false);
    const m = enter([sq('g1'), { id: 'r9', def: 'ru.447', side: 'ru', hex: 'uE2' }], [], { ovr: false });
    // A Melee marker on the hex.
    const s = { ...m.s, hexMarkers: { ...m.s.hexMarkers, uE2: { ...(m.s.hexMarkers['uE2'] ?? {}), melee: true } } };
    const env = m.engine.env(s);
    void env;
    const why = m.engine.query(s, 'vehicle.reactionFireRefusal', { unit: 'g1', side: 'ge', vehicle: 't34' }, null).value;
    expect(why).toMatch(/Melee/);
  });

  it('D7.2: after its CC Reaction Fire the squad awaits the vehicle\'s next expenditure before other fire at it', () => {
    const r = enter([sq('g1')], [3, 3, 6, 5], { ovr: false });
    r.go({ type: 'reactionFire', unit: 'g1' });
    // Still the same expenditure: no TPBF at the T-34's Location by g1.
    expect(r.d?.kind).toBe('firstFire');
    expect(r.check({ type: 'defFire', decl: { units: ['g1'], sw: [], target: 'uE2' } })).toMatch(/awaits the vehicle's next expenditure before other fire at it \(ASLRB D7\.2\)/);
  });
});

describe('D7.212: mandatory FPF CC Reaction Fire', () => {
  it('the squad marked Final Fire must react: no Pass; it fails the PAATC and attacks pinned at CCV 3 (the D7 EX), its DR a NMC', () => {
    // OVR 6+6 (malfunction drs 1, 2, 3); PAATC 5+4 = 9 > 7: pinned; CC DR 2+2 = 4 vs CCV 5 -1 pinned -1 Final = 3: no effect; its
    // NMC (FPF) on 4: passed.
    const r = enter([sq('g1', { fire: 'final' })], [6, 6, 1, 2, 3, 5, 4, 2, 2]);
    r.go({ type: 'defPass' });
    expect(r.reactionWindow).toBe(true);
    expect(pendingOvr(r.engine.env(r.s))?.must).toEqual(['g1']);
    expect(r.of('asl.ovr.mustReact')[0]).toMatchObject({ units: ['g1'] });
    expect(r.legal().some((a) => a.type === 'defPass')).toBe(false);
    expect(r.check({ type: 'defPass' })).toMatch(/g1 must make Reaction Fire.*\(ASLRB D7\.212\)/);
    r.go({ type: 'reactionFire', unit: 'g1' });
    expect(r.of('sk3.paatc')[0]).toMatchObject({ passed: false });
    const cc = r.of('sk3.cc.vsVehicle')[0]!;
    expect(cc['ccv']).toBe(3);
    expect(r.of('sk1.check').some((c) => c['unit'] === 'g1' && c['reason'] === 'FPF')).toBe(true);
    // Its obligation met (and nothing left it may do), the window closes.
    expect(r.d).toMatchObject({ kind: 'phase', owner: 'ru' });
  });

  it('vs an unarmored vehicle with no PRC it may pass', () => {
    const truck: PieceSpec = { id: 't34', def: 'ge.opel', side: 'ru', hex: 'uE3', tags: { vca: 0 } };
    const { engine, state } = game([sq('g1', { fire: 'final' })], [6, 6, 1, 2, 3], open, truck);
    const r = new Run(engine, state).go({ type: 'vmove.start', vehicle: 't34' }).passGe();
    const step = r.legal('ru').find((a) => a.type === 'move.step' && a['to'] === 'uE2' && !!a['vovr']);
    expect(step).toBeDefined();
    r.go(step as unknown as Record<string, unknown>).passGe();
    expect(pendingOvr(r.engine.env(r.s))?.must ?? []).toEqual([]);
  });

  it('a clock running out makes the CC Reaction Fire for it (D7.212)', () => {
    const r = enter([sq('g1', { fire: 'final' })], [6, 6, 1, 2, 3, 3, 3, 6, 5, 3, 3]);
    r.go({ type: 'defPass' });
    expect(r.reactionWindow).toBe(true);
    const t = r.engine.timeout(r.s)!;
    expect(t.events.some((e) => e.type === 'sk3.cc.vsVehicle')).toBe(true);
  });
});

describe('D7.22: Non-CC Reaction Fire', () => {
  it('a DC is Thrown at the tank that merely drives into the squad\'s Location only as Reaction Fire vs an OVR', () => {
    const dc = (holder: string): PieceSpec => ({ id: 'dc', def: 'ge.DC', side: 'ge', heldBy: holder });
    const plain = enter([sq('g1'), dc('g1')], [], { ovr: false });
    expect(plain.check({ type: 'defFire', decl: { units: [], sw: ['dc'], target: 'uE2', dcThrow: 'g1', vsVehicle: 't34' } })).toMatch(/may not be Thrown into the Location of the unit possessing it \(ASLRB A23\.61\)/);
    const ovr = enter([sq('g1'), dc('g1')], [6, 6, 1, 2, 3]);
    ovr.go({ type: 'defPass' });
    expect(ovr.reactionWindow).toBe(true);
    expect(ovr.check({ type: 'defFire', decl: { units: [], sw: ['dc'], target: 'uE2', dcThrow: 'g1', vsVehicle: 't34' } })).toBeNull();
  });

  it('a PIAT\'s Reaction hit on the Overrunning tank strikes its rear Target Facing', () => {
    const br: PieceSpec[] = [{ id: 'b1', def: 'br.457', side: 'ge', hex: 'uE2' }, { id: 'piat', def: 'br.PIAT', side: 'ge', heldBy: 'b1' }];
    const r = enter(br, [6, 6, 1, 2, 3]);
    r.go({ type: 'defPass' });
    expect(r.reactionWindow).toBe(true);
    const shots = r.legal().filter((a) => a.type === 'defFire.ordnance' && (a['shot'] as { weapon: string }).weapon === 'piat');
    expect(shots.length).toBeGreaterThan(0);
    const env = r.engine.env(r.s);
    expect(env.query('vehicle.hitFacing', { vehicle: 't34', from: 'uE2', location: 'hull' }, 'front')).toBe('rear');
  });
});

describe('D7.221 (Q&A [K33]): a Final-Fire-marked unit\'s ordnance SW, FT and DC in Non-CC Reaction Fire', () => {
  const br = (piatTags: PieceSpec['tags'] = {}): PieceSpec[] => [{ id: 'b1', def: 'br.457', side: 'ge', hex: 'uE2', tags: { fire: 'final' } }, { id: 'piat', def: 'br.PIAT', side: 'ge', heldBy: 'b1', tags: piatTags }];
  const piatShots = (r: Run) => r.legal().filter((a) => a.type === 'defFire.ordnance' && (a['shot'] as { weapon: string }).weapon === 'piat');

  it('its PIAT not yet fired this MPh may be its FPF Reaction Fire', () => {
    const r = enter(br(), [6, 6, 1, 2, 3]);
    r.go({ type: 'defPass' });
    expect(r.reactionWindow).toBe(true);
    expect(pendingOvr(r.engine.env(r.s))?.must).toEqual(['b1']);
    expect(piatShots(r).length).toBeGreaterThan(0);
  });

  it('its PIAT already fired earlier in the MPh may not', () => {
    const r = enter(br({ fire: 'first' }), [6, 6, 1, 2, 3]);
    r.go({ type: 'defPass' });
    expect(r.reactionWindow).toBe(true);
    expect(piatShots(r)).toEqual([]);
    expect(r.check({ type: 'defFire.ordnance', shot: { weapon: 'piat', target: 'uE2', targetType: 'VTT', targetUnit: 't34' } })).toMatch(/First Fire/);
  });

  it('a DC is not Thrown by a non-Japanese unit marked Final Fire (A23.63; only the Japanese may, in non-CC Reaction Fire)', () => {
    const r = enter([sq('g1', { fire: 'final' }), { id: 'dc', def: 'ge.DC', side: 'ge', heldBy: 'g1' }], [6, 6, 1, 2, 3]);
    r.go({ type: 'defPass' });
    expect(r.reactionWindow).toBe(true);
    expect(r.check({ type: 'defFire', decl: { units: [], sw: ['dc'], target: 'uE2', dcThrow: 'g1', vsVehicle: 't34' } })).toMatch(/Final Fire/);
    expect(r.legal().some((a) => a.type === 'defFire' && ((a['decl'] as { dcThrow?: string }).dcThrow === 'g1'))).toBe(false);
  });
});

describe('D7.23: Gun crews', () => {
  const crewGun = (gunTags: PieceSpec['tags']): PieceSpec[] => [
    { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uE2' },
    // CA 3 covers the hexside the T-34 enters by; its VCA is 0.
    { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 3, ...gunTags } },
  ];
  /** Pass OVR Prevention and the ordinary First Fire, so the OVR resolves and the Reaction window opens. */
  const toWindow = (r: Run) => {
    for (let i = 0; i < 4 && r.d?.owner === 'ge' && !r.reactionWindow; i++) r.go({ type: r.d.kind === 'asl.ovr.prevention' ? 'ovr.preventPass' : 'defPass' });
    return r;
  };

  it('a crew whose Gun is marked First Fire must Intensive Fire it, its CA turned to the VCA without Case A or E; its To Hit DR is its NMC', () => {
    // OVR 6+6 (malfunction drs 1, 2, 3); the Intensive To Hit 1+3 (NMC 4: passed), then the To Kill.
    const r = toWindow(enter(crewGun({ fire: 'first' }), [6, 6, 1, 2, 3, 1, 3, 3, 3, 3, 3, 3, 3]));
    expect(r.reactionWindow).toBe(true);
    expect(pendingOvr(r.engine.env(r.s))?.must).toEqual(['c']);
    expect(r.legal().some((a) => a.type === 'defPass')).toBe(false);
    expect(r.legal().some((a) => a.type === 'reactionFire')).toBe(false);
    const shots = r.legal().filter((a) => a.type === 'defFire.ordnance');
    expect(shots.length).toBeGreaterThan(0);
    // Without the turn to the VCA the shot is refused.
    expect(r.check({ type: 'defFire.ordnance', shot: { weapon: 'at', target: 'uE2', targetType: 'VTT', intensive: true } })).toMatch(/VCA|Covered Arc/);
    for (const a of shots) expect(a['shot']).toMatchObject({ weapon: 'at', intensive: true, ca: 0 });
    r.go(shots[0] as unknown as Record<string, unknown>);
    const shot = r.of('sk2.ordnance.shot')[0]!;
    const ids = (shot['explain'] as { id: string }[]).map((e) => e.id);
    expect(ids).not.toContain('sk2.th.caChange');
    expect(ids).not.toContain('sk3.th.maintain-ca');
    expect(ids).not.toContain('sk3.th.withinHex');
    expect(ids).toContain('sk2.th.intensive');
    expect(r.of('sk1.check').find((c) => c['unit'] === 'c')).toMatchObject({ reason: 'FPF', outcome: 'passed' });
    if (r.of('sk3.toKill').length) expect(r.of('sk3.toKill')[0]).toMatchObject({ facing: 'rear' });
  });

  it('or its TPBF, as FPF: halved and its DR a NMC (D7.23, D7.221)', () => {
    const r = toWindow(enter(crewGun({ fire: 'first', intensive: true }), [6, 6, 1, 2, 3, 3, 3, 3, 3]));
    expect(r.reactionWindow).toBe(true);
    const tpbf = r.legal().find((a) => a.type === 'defFire' && (a['decl'] as { units: string[] }).units.includes('c'));
    expect(tpbf).toBeDefined();
    r.go(tpbf as unknown as Record<string, unknown>);
    expect(r.of('sk1.fire.attack').pop()!['attack']).toMatchObject({ mode: 'fpf' });
    expect(r.of('sk1.check').some((c) => c['unit'] === 'c' && c['reason'] === 'FPF')).toBe(true);
    expect(r.s.pieces['c']!.tags['fire']).toBe('final');
  });

  it('a crew whose Gun is marked Intensive must make a CC attack as if marked Final Fire (CCV 2 -1)', () => {
    const r = toWindow(enter(crewGun({ fire: 'first', intensive: true }), [6, 6, 1, 2, 3, 3, 3, 6, 5, 3, 3]));
    expect(r.reactionWindow).toBe(true);
    expect(pendingOvr(r.engine.env(r.s))?.must).toEqual(['c']);
    expect(r.legal().some((a) => a.type === 'defFire.ordnance')).toBe(false);
    r.go({ type: 'reactionFire', unit: 'c' });
    const cc = r.of('sk3.cc.vsVehicle')[0]!;
    expect((cc['explain'] as { id: string }[]).length).toBeGreaterThan(0);
    expect(r.s.pieces['c']!.tags['fire']).toBe('final');
  });
});
