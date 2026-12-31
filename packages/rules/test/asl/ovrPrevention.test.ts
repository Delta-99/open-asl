import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { NO_FIRE, OVR_PREVENTION, aslCoreModules, pendingOvr, preventionGuns, piecesModule, turnModule, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * OVR Prevention (ASLRB C5.64, C5.641). Board u, Open Ground. The Russian T-34 in uE3 (VCA 0) moves into uE2 and overruns the
 * German 75mm AT Gun there and its 2-2-8 crew. The T-34 enters uE2 through its hexside 3, which a Gun with CA 3 covers.
 */
const open: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_FIRST = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const T34: PieceSpec = { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uE3', tags: { vca: 0, ca: 0 } };
const KEEP: PieceSpec = { id: 'g9', def: 'ge.467', side: 'ge', hex: 'uA10' };
const gunAt = (tags: PieceSpec['tags'] = {}, crewTags: PieceSpec['tags'] = {}, hex = 'uE2'): PieceSpec[] => [
  { id: 'c', def: 'ge.228c', side: 'ge', hex, tags: crewTags },
  { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 3, ...tags } },
];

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
  passGe() {
    while (this.d?.owner === 'ge' && this.d.kind === 'firstFire') this.go({ type: 'defPass' });
    return this;
  }
  toNext(stop: (r: Run) => boolean) {
    for (let i = 0; i < 400 && !stop(this); i++) {
      const d = this.d!;
      const legal = this.engine.legalActions(this.s, d.owner);
      const pick =
        legal.find((x) => x.type === 'defPass' || x.type === 'ovr.preventPass') ??
        legal.find((x) => x.type === 'endPhase') ??
        legal.find((x) => /done|pass|skip|decline|none|stay/i.test(x.type)) ??
        legal[0]!;
      this.go(pick as unknown as Record<string, unknown>);
    }
    return this;
  }
}

function overrun(pieces: PieceSpec[], dice: number[], scenario: Partial<ScenarioDef> = {}) {
  const { engine, state } = makeEngine({ board: 'u', terrain: open, scenario: { ...RU_FIRST, ...scenario }, modules: ASL, startPhase: 'MPh', pieces: [T34, KEEP, ...pieces], dice, seed: 'ovrPrevention' });
  const r = new Run(engine, state).go({ type: 'vmove.start', vehicle: 't34' }).passGe();
  const step = r.legal('ru').find((a) => a.type === 'move.step' && a['to'] === 'uE2' && !!a['vovr']);
  expect(step, 'the OVR step').toBeDefined();
  return r.go(step as unknown as Record<string, unknown>);
}

describe('C5.641: a Gun not yet fire-marked', () => {
  it('is asked first, before any other Defensive First Fire; its plain shot is marked First Fire, no No Fire; the OVR then resolves', () => {
    // TH Original DR 1+3 (its NMC on 4 < 8: passed; colored 3 > ROF 2: marked First Fire), then the To Kill and any further dice.
    const r = overrun(gunAt(), [1, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]);
    expect(r.d).toMatchObject({ kind: OVR_PREVENTION, owner: 'ge' });
    expect(pendingOvr(r.engine.env(r.s))?.phase).toBe('before');
    const shots = r.legal().filter((a) => a.type === 'ovr.prevent');
    expect(shots.length).toBeGreaterThan(0);
    expect(shots.every((a) => a['gun'] === 'at')).toBe(true);
    expect(r.legal().some((a) => a.type === 'ovr.preventPass')).toBe(true);
    r.go({ type: 'ovr.prevent', gun: 'at' });
    expect(r.of('asl.ovr.preventionShot')[0]).toMatchObject({ gun: 'at', crew: 'c', vehicle: 't34', intensive: false });
    expect(r.of('sk1.check').find((c) => c['unit'] === 'c')).toMatchObject({ outcome: 'passed' });
    expect(r.of('asl.ovr.thVoided').every((e) => e['voided'] !== true)).toBe(true);
    expect(r.s.pieces['at']!.tags['fire']).toBe('first');
    expect(r.s.pieces['at']!.tags[NO_FIRE]).toBeUndefined();
    expect(r.s.pieces['at']!.tags['intensive']).toBeUndefined();
    // One shot per Gun: no second Prevention decision; the DEFENDER's ordinary First Fire comes next, then the OVR.
    expect(r.d?.kind).not.toBe(OVR_PREVENTION);
    if (r.s.pieces['t34']?.loc.kind === 'hex' && !r.s.pieces['t34']!.tags['wreck']) {
      r.passGe();
      expect(r.of('asl.ovr.resolved')).toHaveLength(1);
    }
  });

  it('a Gun whose CA must turn turns with the shot (Case A applies)', () => {
    const r = overrun(gunAt({ ca: 0 }), [2, 2, 3, 3, 3, 3, 3, 3, 3, 3]);
    expect(r.d?.kind).toBe(OVR_PREVENTION);
    r.go({ type: 'ovr.prevent', gun: 'at' });
    // CA 0 does not cover the hexside entered (through spines 2 and 3): the nearest covering spine is 2.
    expect(r.of('asl.ovr.preventionShot')[0]).toMatchObject({ ca: 2 });
    expect(r.s.pieces['at']!.tags['ca']).toBe(2);
    expect(r.of('sk2.ordnance.shot')[0]!['explain']).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'sk2.th.caChange' })]));
  });

  it('Pass resumes the move: the DEFENDER\'s First Fire and the OVR follow as without it', () => {
    const r = overrun(gunAt(), [3, 3, 3, 3, 3, 3]);
    r.go({ type: 'ovr.preventPass' });
    expect(r.of('asl.ovr.preventionShot')).toEqual([]);
    expect(r.d?.kind === 'firstFire' || r.of('asl.ovr.resolved').length === 1).toBe(true);
    r.passGe();
    expect(r.of('asl.ovr.resolved')).toHaveLength(1);
    expect(r.s.pieces['at']!.tags['fire']).toBeUndefined();
  });

  it('no decision when no Gun of the DEFENDER is in the Location', () => {
    const r = overrun([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uE2' }], [3, 3, 3, 3]);
    expect(r.d?.kind).not.toBe(OVR_PREVENTION);
  });

  it('no decision where the card lets the DEFENDER hide only Infantry: a hidden unit there could make no OVR Prevention shot', () => {
    const hip = { forces: [{ id: 'ge', side: 'ge', units: [{ def: 'ge.467', count: 1 }], setup: { kind: 'area', description: 'test', hexes: ['uE2', 'uA10'] } }], ssr: [{ module: 'hidden-units', params: { side: 'ge', quota: 1 }, text: 'HIP' }] } as Partial<ScenarioDef>;
    const r = overrun([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uE2' }], [3, 3, 3, 3], hip);
    expect(r.d?.kind).not.toBe(OVR_PREVENTION);
  });

  it('a decision where the card could let the DEFENDER hide a Gun, whether one is there or not (A12.34): it tells nothing', () => {
    const guns = { forces: [{ id: 'ge', side: 'ge', units: [{ def: 'ge.228c', count: 1, withSw: ['ge.AT75L'] }], setup: { kind: 'area', description: 'test', hexes: ['uE2', 'uA10'] } }] } as Partial<ScenarioDef>;
    const r = overrun([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'uE2' }], [3, 3, 3, 3], guns);
    expect(r.d?.kind).toBe(OVR_PREVENTION);
  });
});

describe('C5.64: a fire-marked Gun', () => {
  it('fires Intensive and is marked No Fire: no further shot this Player Turn, the marker gone at the next', () => {
    const r = overrun(gunAt({ fire: 'first' }), [1, 3, 6, 6, 3, 3, 3, 3, 3, 3, 3, 3]);
    expect(r.d?.kind).toBe(OVR_PREVENTION);
    r.go({ type: 'ovr.prevent', gun: 'at' });
    expect(r.of('asl.ovr.preventionShot')[0]).toMatchObject({ intensive: true });
    expect(r.s.pieces['at']!.tags[NO_FIRE]).toBe(true);
    expect(r.s.pieces['at']!.tags['intensive']).toBe(true);
    expect(r.legal('ge').some((a) => a.type === 'defFire.ordnance' && (a['shot'] as { weapon: string }).weapon === 'at')).toBe(false);
    r.toNext((x) => x.s.attacker === 'ge' && x.s.phase === 'PFPh');
    expect(r.s.pieces['at']?.tags[NO_FIRE]).toBeUndefined();
    expect(r.s.pieces['at']?.tags['intensive']).toBeUndefined();
  });

  it('a Gun already under an Intensive Fire counter (C2.5\'s, or its own Intensive shot) still has its one C5.64 shot (C2.241, C2.5 EXC)', () => {
    const r = overrun(gunAt({ fire: 'first', intensive: true }), [1, 3, 6, 6, 3, 3, 3, 3, 3, 3, 3, 3]);
    expect(r.d?.kind).toBe(OVR_PREVENTION);
    expect(r.legal().some((a) => a.type === 'ovr.prevent' && a['gun'] === 'at')).toBe(true);
    r.go({ type: 'ovr.prevent', gun: 'at' });
    expect(r.of('sk2.ordnance.shot')).toHaveLength(1);
    expect(r.s.pieces['at']!.tags[NO_FIRE]).toBe(true);
  });

  it('a pinned crew has no Intensive shot; its reason is given', () => {
    const r = overrun(gunAt({ fire: 'first' }, { pinned: true }), [3, 3, 3, 3]);
    expect(r.d?.kind).not.toBe(OVR_PREVENTION);
    const o = pendingOvr(r.engine.env(r.s))!;
    expect(preventionGuns(r.engine.env(r.s), o)[0]?.why).toMatch(/pinned: no Intensive Fire/);
  });

  it('the To Hit DR is the crew\'s NMC: a DR equal to its Morale pins it and voids the shot; the OVR resolves', () => {
    // TH 4+4 = 8 = the crew's Morale: pinned (A8.31), the shot void.
    const r = overrun(gunAt(), [4, 4, 3, 3, 3, 3, 3, 3]);
    r.go({ type: 'ovr.prevent', gun: 'at' });
    expect(r.of('sk1.check').find((c) => c['unit'] === 'c')?.['outcome']).not.toBe('passed');
    expect(r.of('asl.ovr.thVoided').some((e) => e['voided'] === true)).toBe(true);
    expect(r.of('sk2.ordnance.hit')).toEqual([]);
    expect(r.s.pieces['t34']!.loc.kind).toBe('hex');
    r.passGe();
    expect(r.of('asl.ovr.resolved')).toHaveLength(1);
  });
});

describe('the online clock', () => {
  it('running out passes OVR Prevention', () => {
    const r = overrun(gunAt(), [3, 3, 3, 3, 3, 3]);
    expect(r.d?.kind).toBe(OVR_PREVENTION);
    const t = r.engine.timeout(r.s)!;
    expect(t.events.some((e) => e.type === 'asl.ovr.preventionShot')).toBe(false);
    expect(r.engine.currentDecision(t.state)?.kind).not.toBe(OVR_PREVENTION);
  });
});
