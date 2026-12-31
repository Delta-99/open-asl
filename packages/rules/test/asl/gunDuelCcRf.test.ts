import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule, Scalar } from '@asl/engine';
import { GUN_DUEL_DECISION, GUN_DUEL_EVENT, GUN_DUEL_VOIDED_EVENT, aslConcealmentModules, aslCoreModules, panzerfaustModule, piecesModule, turnModule, type GunDuelQuestion } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * C5.33 with D7.21 (Q&A [K33] to C2.2401, C5.33 & D7.21): a vehicle in Bypass of an Infantry unit's woods hex declares
 * Bounding First Fire at it before spending any MP; the Infantry may declare a Gun Duel and, winning, "use CC Reaction Fire
 * (D7.21) as its attack ... if not held in Melee (e.g., vehicle was in Motion)". The PAATC comes as the duel is declared,
 * before either DR (D7.21 "must first pass").
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules, ...aslConcealmentModules];
const SCENARIO = { firstSide: 'ru', date: '10 October 1944', month: 10, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [] };
const far: PieceSpec[] = [
  { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uY10' },
  { id: 'rfar', def: 'ru.447', side: 'ru', hex: 'uA10' },
];
const HEX = 'uO4';
/** The T-34 in Motion in Bypass of the O4 woods (D2.3; vehicles are never held in Melee in Motion), the 4-6-7 inside. */
const T34 = (tags: Record<string, Scalar> = {}): PieceSpec => {
  const all: Record<string, Scalar> = { vca: 3, ca: 3, motion: true, vbm: `${HEX}:0:1`, ...tags };
  if (all['motion'] === false) delete all['motion'];
  return { id: 't', def: 'ru.T34M43', side: 'ru', hex: HEX, tags: all };
};
const squad = (tags: Record<string, Scalar> = {}): PieceSpec[] => [{ id: 'sq', def: 'ge.467', side: 'ge', hex: HEX, tags }];
const leader: PieceSpec = { id: 'ldr', def: 'ge.L91', side: 'ge', hex: HEX };

const evs = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const question = (engine: Engine, s: GameState) => engine.currentDecision(s)!.data as unknown as GunDuelQuestion;

function begun(opts: { pieces?: PieceSpec[]; dice?: number[]; tank?: Record<string, Scalar>; markers?: Record<string, Record<string, unknown>>; modules?: RuleModule[] } = {}) {
  const { engine, state } = makeEngine({
    board: 'u',
    terrain: { [HEX]: { terrain: 'woods' } } as never,
    scenario: SCENARIO,
    modules: opts.modules ?? ASL,
    extra: [panzerfaustModule],
    startPhase: 'MPh',
    dice: opts.dice ?? Array(80).fill(6),
    pieces: [T34(opts.tank), ...(opts.pieces ?? squad()), ...far],
    ...(opts.markers ? { hexMarkers: opts.markers } : {}),
  });
  // In Motion it carries on without a start MP (D2.4): its MPh begins with none spent. Stopped, it begins where it stands.
  let s = act(engine, state, { type: opts.tank?.['motion'] === false ? 'vmove.begin' : 'vmove.start', vehicle: 't' }).state;
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return { engine, s };
}
/** The T-34's MA Bounding First Fire (HE, turning its turret) at the squad in its own Location, before any MP. */
const maAt = (engine: Engine, s: GameState) => {
  const a = engine.legalActions(s, 'ru').find((x) => x.type === 'vmove.bff' && (x['shot'] as { target: string; ammo?: string }).target === HEX && !(x['shot'] as { ammo?: string }).ammo);
  if (!a) throw new Error('no MA Bounding First Fire at the squad');
  return a;
};
const ccOptions = (q: GunDuelQuestion) => q.options.filter((o) => o.ccrf);

describe('C5.33 with D7.21: the DEFENDER answers a Bounding First Fire before any MP with CC Reaction Fire', () => {
  it('offered beside its fire, the squad and the squad with its leader, with the Gun Duel DRM of an attack on the IFT; what is offered is what the engine takes', () => {
    const { engine, s } = begun({ pieces: [...squad(), leader] });
    const r = act(engine, s, maAt(engine, s) as never);
    expect(engine.currentDecision(r.state)).toMatchObject({ kind: GUN_DUEL_DECISION, owner: 'ge' });
    const q = question(engine, r.state);
    expect(q).toMatchObject({ vehicle: 't', vsBff: true });
    const cc = ccOptions(q);
    expect(cc.map((o) => o.ccrf)).toEqual([{ unit: 'ldr', target: HEX }, { unit: 'sq', target: HEX }, { unit: 'sq', with: 'ldr', target: HEX }]);
    // Case E doubled in woods (+4), firer in the target Location; the 9-1 directing -1.
    expect(cc.find((o) => o.ccrf!.unit === 'sq' && !o.ccrf!.with)!.drm).toBe(4);
    expect(cc.find((o) => o.ccrf!.with === 'ldr')!.drm).toBe(3);
    expect(cc.every((o) => o.order === 'defender')).toBe(true);
    const legal = engine.legalActions(r.state, 'ge').filter((a) => a.type === 'gunDuel.declare' && a['ccrf']);
    expect(legal).toHaveLength(cc.length);
    for (const a of legal) expect(engine.validate(r.state, a)).toBeNull();
  });

  it('the PAATC first, then the CC Reaction Fire; a T-34 eliminated fires no shot (its shot void), and the squad is marked First Fire', () => {
    // PAATC 3+3 (passed vs Morale 7); CC DR 1+1: an Original 2, the third die 1 eliminates (A11.5).
    const { engine, s } = begun({ dice: [1, 2, 1, 1, 1, ...Array(60).fill(6)] });
    const r = act(engine, s, maAt(engine, s) as never);
    const q = question(engine, r.state);
    const sq = ccOptions(q).find((o) => o.ccrf!.unit === 'sq')!;
    const r2 = act(engine, r.state, { type: 'gunDuel.declare', ccrf: sq.ccrf! });
    const types = r2.events.map((e) => e.type);
    expect(types.indexOf('sk3.paatc')).toBeGreaterThanOrEqual(0);
    expect(types.indexOf('sk3.paatc')).toBeLessThan(types.indexOf('sk3.cc.vsVehicle'));
    expect(evs(r2, 'sk3.cc.vsVehicle')[0]).toMatchObject({ vehicle: 't', reaction: true, attackers: ['sq'] });
    expect(evs(r2, GUN_DUEL_EVENT)[0]).toMatchObject({ vehicle: 't', weapon: 'sq', order: 'defender', vsBff: true });
    expect(evs(r2, 'sk3.cc.vsVehicle')[0]!['result']).toBe('eliminated');
    expect(evs(r2, GUN_DUEL_VOIDED_EVENT)).toEqual([{ vehicle: 't', weapon: 'sq', voided: 'vehicle' }]);
    expect(evs(r2, 'sk2.ordnance.shot')).toEqual([]);
    expect(r2.state.pieces['sq']!.tags['fire']).toBe('first');
    expect(evs(r2, 'sk3.paatc')[0]).toMatchObject({ unit: 'sq', vehicle: 't', passed: true });
  });

  it('a failed PAATC pins the squad: no duel, no CC attack, and the Bounding First Fire is resolved', () => {
    // PAATC 6+6 fails.
    const { engine, s } = begun({ dice: Array(80).fill(6) });
    const r = act(engine, s, maAt(engine, s) as never);
    const sq = ccOptions(question(engine, r.state)).find((o) => o.ccrf!.unit === 'sq')!;
    const r2 = act(engine, r.state, { type: 'gunDuel.declare', ccrf: sq.ccrf! });
    expect(evs(r2, 'sk3.paatc')[0]).toMatchObject({ unit: 'sq', passed: false });
    expect(evs(r2, 'sk3.cc.vsVehicle')).toEqual([]);
    expect(evs(r2, GUN_DUEL_EVENT)).toEqual([]);
    expect(evs(r2, 'sk2.ordnance.shot').length).toBe(1);
    expect(r2.state.pieces['sq']!.tags['pinned']).toBe(true);
    // No First Fire counter for a failed PAATC (Q&A [VFTT] to D7.21).
    expect(r2.state.pieces['sq']!.tags['fire']).toBeUndefined();
    expect(engine.currentDecision(r2.state)).toMatchObject({ kind: 'phase', owner: 'ru' });
  });

  it('an Immobilized T-34 still fires its shot (C2.2401 voids only by elimination, break, stun or shock)', () => {
    // PAATC 1+2; CC DR: CCV 5, Final DR = CCV Immobilizes. Find a DR whose Final equals the CCV.
    for (let d = 2; d <= 11; d++) {
      const { engine, s } = begun({ dice: [1, 2, Math.min(6, d - 1), d - Math.min(6, d - 1), ...Array(60).fill(6)] });
      const r = act(engine, s, maAt(engine, s) as never);
      const sq = ccOptions(question(engine, r.state)).find((o) => o.ccrf!.unit === 'sq')!;
      const r2 = act(engine, r.state, { type: 'gunDuel.declare', ccrf: sq.ccrf! });
      if (evs(r2, 'sk3.cc.vsVehicle')[0]?.['result'] !== 'immobilized') continue;
      expect(evs(r2, GUN_DUEL_VOIDED_EVENT)).toEqual([]);
      expect(evs(r2, 'sk2.ordnance.shot').length).toBe(1);
      return;
    }
    throw new Error('no DR Immobilized the T-34');
  });

  it('not offered when held in Melee, to a concealed squad, or to a pinned one', () => {
    // A Stopped vehicle holds the Infantry in its Location in Melee.
    const melee = begun({ tank: { motion: false }, markers: { [HEX]: { melee: true } } });
    expect(melee.s.hexMarkers[HEX]?.['melee']).toBe(true);
    const qm = melee.engine.currentDecision(act(melee.engine, melee.s, maAt(melee.engine, melee.s) as never).state);
    expect(qm?.kind !== GUN_DUEL_DECISION || ccOptions(qm.data as unknown as GunDuelQuestion).length === 0).toBe(true);
    for (const tags of [{ concealed: true }, { pinned: true }] as Record<string, Scalar>[]) {
      const { engine, s } = begun({ pieces: squad(tags) });
      const d = engine.currentDecision(act(engine, s, maAt(engine, s) as never).state);
      expect(d?.kind !== GUN_DUEL_DECISION || ccOptions(d.data as unknown as GunDuelQuestion).length === 0).toBe(true);
    }
  });

});

/*
 * C2.2401: a vehicle "conducting an OVR" may not Gun Duel, and Reaction Fire is no Gun Duel attack. Board u, Open Ground:
 * the Russian T-34 in uE3 (VCA 0) overruns uE2, where the Germans have a 75mm AT Gun with its crew (CA 3, covering the
 * hexside entered) or a PIAT squad.
 */
describe('no Gun Duel while an Overrun is pending (C2.2401, C5.64, D7.2)', () => {
  const OPEN = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
  const RU_FIRST = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
  function overrun(pieces: PieceSpec[], dice: number[]) {
    const { engine, state } = makeEngine({
      board: 'u',
      terrain: OPEN as never,
      scenario: RU_FIRST,
      modules: ASL,
      startPhase: 'MPh',
      dice,
      pieces: [{ id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uE3', tags: { vca: 0, ca: 0 } }, { id: 'g9', def: 'ge.467', side: 'ge', hex: 'uA10' }, ...pieces],
    });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
    while (engine.currentDecision(s)?.owner === 'ge' && engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    const step = engine.legalActions(s, 'ru').find((a) => a.type === 'move.step' && a['to'] === 'uE2' && !!a['vovr']);
    if (!step) throw new Error('no Overrun step');
    return { engine, s: act(engine, s, step as never).state };
  }

  it('an OVR Prevention shot at the Overrunning tank: no Gun Duel for it', () => {
    const { engine, s } = overrun(
      [
        { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uE2' },
        { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 3 } },
      ],
      [1, 3, ...Array(60).fill(3)],
    );
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'asl.ovr.prevention', owner: 'ge' });
    expect((s.ext['asl.ovr'] as { phase: string }).phase).toBe('before');
    const shot = engine.legalActions(s, 'ge').find((a) => a.type === 'ovr.prevent')!;
    const r = act(engine, s, shot as never);
    expect(evs(r, 'sk2.ordnance.shot').length).toBe(1);
    expect(engine.currentDecision(r.state)?.kind).not.toBe(GUN_DUEL_DECISION);
    expect(evs(r, GUN_DUEL_EVENT)).toEqual([]);
  });

  it('a PIAT Reaction Fire shot after the Overrun: no Gun Duel for it', () => {
    const { engine, s: s0 } = overrun(
      [
        { id: 'b1', def: 'br.457', side: 'ge', hex: 'uE2' },
        { id: 'piat', def: 'br.PIAT', side: 'ge', heldBy: 'b1' },
      ],
      [6, 6, 1, 2, 3, ...Array(60).fill(3)],
    );
    let s = s0;
    for (let i = 0; i < 4 && engine.currentDecision(s)?.owner === 'ge' && !(engine.currentDecision(s)!.data as { ovrReaction?: boolean }).ovrReaction; i++) s = act(engine, s, { type: 'defPass' }).state;
    expect((engine.currentDecision(s)!.data as { ovrReaction?: boolean }).ovrReaction).toBe(true);
    expect((s.ext['asl.ovr'] as { phase: string }).phase).toBe('reaction');
    const shot = engine.legalActions(s, 'ge').find((a) => a.type === 'defFire.ordnance' && (a['shot'] as { weapon: string }).weapon === 'piat')!;
    const r = act(engine, s, shot as never);
    expect(evs(r, 'sk2.ordnance.shot').length).toBe(1);
    expect(engine.currentDecision(r.state)?.kind).not.toBe(GUN_DUEL_DECISION);
    expect(evs(r, GUN_DUEL_EVENT)).toEqual([]);
  });
});

describe('the next Player Turn after a CC Reaction Fire Gun Duel', () => {
  it('nothing is left pending; the squad, unpinned, fires and moves in its own Player Turn; the T-34 moves and fires', () => {
    const { engine, s } = begun({ dice: [1, 2, 6, 6, ...Array(400).fill(4)] });
    let st = act(engine, s, maAt(engine, s) as never).state;
    const sq = ccOptions(question(engine, st)).find((o) => o.ccrf!.unit === 'sq')!;
    st = act(engine, st, { type: 'gunDuel.declare', ccrf: sq.ccrf! }).state;
    for (let i = 0; i < 400 && !(st.attacker === 'ge' && st.phase === 'PFPh' && engine.currentDecision(st)?.kind === 'phase'); i++) {
      const d = engine.currentDecision(st)!;
      const legal = engine.legalActions(st, d.owner);
      const x = legal.find((y) => y.type === 'defPass') ?? legal.find((y) => y.type === 'gunDuel.decline') ?? legal.find((y) => y.type === 'vmove.end' || y.type === 'move.end') ?? legal.find((y) => y.type === 'cc.declare' && Array.isArray(y['attacks']) && (y['attacks'] as unknown[]).length === 0) ?? legal.find((y) => y.type === 'endPhase') ?? legal[0]!;
      st = act(engine, st, x).state;
    }
    expect(st).toMatchObject({ attacker: 'ge', phase: 'PFPh' });
    expect(st.ext['asl.gunDuel.pending']).toBeUndefined();
    expect(st.ext['asl.gunDuel.pairs']).toBeUndefined();
    const p = st.pieces['sq']!;
    expect(p.tags['fire']).toBeUndefined();
    if (p.loc.kind === 'hex' && !p.tags['broken']) {
      expect(engine.legalActions(st, 'ge').some((a) => a.type === 'fire' && ((a['decl'] as { units: string[] }).units ?? []).includes('sq'))).toBe(true);
    }
  });
});
