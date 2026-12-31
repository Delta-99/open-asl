import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule, Scalar } from '@asl/engine';
import { GUN_DUEL_DECISION, GUN_DUEL_EVENT, GUN_DUEL_PAIRS_EXT, GUN_DUEL_VOIDED_EVENT, aslConcealmentModules, aslCoreModules, piecesModule, redactState, turnModule, type GunDuelQuestion, type OrdnanceShot } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Gun Duels (ASLRB C2.2401): a moving vehicle answers a Defensive First Fire ordnance shot at it with its own Bounding First
 * Fire at the firer; the lower total Firer-Based and Acquisition To Hit DRM fires first, equal ones a DR-off; the second
 * shot is void if its firer can no longer fire; a later duel of the same two counts their printed ROF.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules, ...aslConcealmentModules];
const SCENARIO = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [] };
const far: PieceSpec[] = [
  { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uY10' },
  { id: 'rfar', def: 'ru.447', side: 'ru', hex: 'uA10' },
];
const T34: PieceSpec = { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uN3', tags: { vca: 3, ca: 3 } };
const gun = (tags: Record<string, Scalar> = {}, crewTags: Record<string, Scalar> = {}): PieceSpec[] => [
  { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uN9', tags: crewTags },
  { id: 'g', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0, ...tags } },
];
const DEF_SHOT: OrdnanceShot = { weapon: 'g', target: 'uN4', targetType: 'VTT' };

const evs = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const shots = (r: { events: { type: string; payload: unknown }[] }) => r.events.filter((e) => e.type === 'sk2.ordnance.shot' || e.type === 'sk2.ordnance.noLos').map((e) => (e.payload as { weapon: string }).weapon);

/** The T-34 starts in N3 and enters N4 in the German AT Gun's view (N9); the German declares its shot at it. */
function declared(opts: { asl?: boolean; dice?: number[]; pieces?: PieceSpec[]; terrain?: Record<string, { terrain: string }>; shot?: OrdnanceShot; tank?: PieceSpec } = {}) {
  const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO, modules: opts.asl === false ? SK : ASL, startPhase: 'MPh', dice: opts.dice ?? Array(80).fill(5), pieces: [opts.tank ?? T34, ...(opts.pieces ?? gun()), ...far], ...(opts.terrain ? { terrain: opts.terrain as never } : {}) });
  let s = act(engine, state, { type: 'vmove.start', vehicle: 't' }).state;
  s = passFirstFire(engine, s);
  s = act(engine, s, { type: 'move.step', to: 'uN4' }).state;
  expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
  const r = act(engine, s, { type: 'defFire.ordnance', shot: opts.shot ?? DEF_SHOT });
  return { engine, s: r.state, r };
}
const passFirstFire = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const question = (engine: Engine, s: GameState) => engine.currentDecision(s)!.data as unknown as GunDuelQuestion;

describe('the Gun Duel question (C2.2401)', () => {
  it('a Defensive First Fire shot at the moving tank waits while its owner may declare a Gun Duel at the firer, or decline', () => {
    const { engine, s, r } = declared();
    expect(engine.currentDecision(s)).toMatchObject({ kind: GUN_DUEL_DECISION, owner: 'ru' });
    expect(shots(r)).toEqual([]);
    const q = question(engine, s);
    expect(q).toMatchObject({ vehicle: 't', weapon: 'g', firer: 'c', defDrm: 0, again: false });
    // Case C (+2 Case B, +3 for its slow turret) and C2 (+2: only 1 MP in the Gun's LOS): the Gun fires first.
    expect(q.options.filter((o) => o.shot).map((o) => [o.shot!.target, o.order])).toContainEqual(['uN9', 'defender']);
    const legal = engine.legalActions(s, 'ru');
    expect(legal.map((a) => a.type).sort()).toEqual([...q.options.map(() => 'gunDuel.declare'), 'gunDuel.decline'].sort());
    expect(engine.legalActions(s, 'ge')).toEqual([]);
  });
  it('declined: the shot is resolved as any Defensive First Fire, and the move goes on', () => {
    const { engine, s } = declared();
    const r = act(engine, s, { type: 'gunDuel.decline' });
    expect(shots(r)).toEqual(['g']);
    expect(evs(r, GUN_DUEL_EVENT)).toEqual([]);
    expect(engine.currentDecision(r.state)?.kind).not.toBe(GUN_DUEL_DECISION);
  });
  it('never in the Starter Kit', () => {
    const { engine, s, r } = declared({ asl: false });
    expect(engine.currentDecision(s)?.kind).not.toBe(GUN_DUEL_DECISION);
    expect(shots(r)).toEqual(['g']);
  });
  it('not against a concealed firer', () => {
    const c = declared({ pieces: gun({ concealed: true }, { concealed: true }), terrain: { uN9: { terrain: 'woods' } } });
    expect(c.engine.currentDecision(c.s)?.kind).not.toBe(GUN_DUEL_DECISION);
  });
  it('nor against a hidden Gun, which keeps HIP as it fires (A12.34 EXC)', () => {
    const c = declared({ pieces: gun({ hip: true }, { hip: true }), terrain: { uN9: { terrain: 'woods' } } });
    expect(c.r.events.filter((e) => e.type === 'sk2.ordnance.shot')).toHaveLength(1);
    expect(c.engine.currentDecision(c.s)?.kind).not.toBe(GUN_DUEL_DECISION);
  });
  it('no answer that needs a CA change: the turret turned away, only the BMG (its hull still facing the Gun) may answer', () => {
    const c = declared({ tank: { ...T34, tags: { vca: 3, ca: 0 } } });
    expect(question(c.engine, c.s).options.map((o) => o.shot ?? o.decl)).toEqual([{ units: [], sw: ['t.bmg'], target: 'uN9' }]);
  });
});

describe('the order of fire (C2.2401)', () => {
  it('the DEFENDER\'s DRM lower: it fires first, then the tank, with no other Defensive First Fire between', () => {
    const { engine, s } = declared();
    const q = question(engine, s);
    const opt = q.options.find((o) => o.shot?.target === 'uN9' && !o.shot.ammo)!;
    const r = act(engine, s, { type: 'gunDuel.declare', shot: opt.shot! });
    expect(evs(r, GUN_DUEL_EVENT)).toEqual([{ vehicle: 't', weapon: 'g', drm: { vehicle: opt.drm, defender: 0 }, order: 'defender' }]);
    expect(shots(r)).toEqual(['g', 't']);
    expect(r.state.ext[GUN_DUEL_PAIRS_EXT]).toEqual(['t|g']);
  });
  it('the tank\'s DRM lower (the Gun in woods must turn three hexspines: +10): the tank fires first', () => {
    const { engine, s } = declared({ pieces: gun({ ca: 3 }), terrain: { uN9: { terrain: 'woods' } }, shot: { ...DEF_SHOT, ca: 0 } });
    const q = question(engine, s);
    expect(q.defDrm).toBe(10);
    const opt = q.options.find((o) => o.shot?.target === 'uN9' && !o.shot.ammo)!;
    expect(opt.order).toBe('vehicle');
    const r = act(engine, s, { type: 'gunDuel.declare', shot: opt.shot! });
    expect(shots(r)).toEqual(['t', 'g']);
  });
  it('the second shot is void when the first leaves its firer unable to fire: the tank wrecked by the Gun', () => {
    // The Gun's To Hit DR 1+2, then low dice: the T-34 is knocked out.
    const { engine, s } = declared({ dice: [1, 2, ...Array(40).fill(1)] });
    const opt = question(engine, s).options.find((o) => o.shot?.target === 'uN9' && !o.shot.ammo)!;
    const r = act(engine, s, { type: 'gunDuel.declare', shot: opt.shot! });
    expect(r.state.pieces['t']!.tags['wreck']).toBe(true);
    expect(evs(r, GUN_DUEL_VOIDED_EVENT)).toEqual([{ vehicle: 't', weapon: 'g', voided: 'vehicle' }]);
    expect(shots(r)).toEqual(['g']);
  });
  it('equal DRM: the DEFENDER turns first, both To Hit DR are made, the lower Final DR fires first', () => {
    // The CX crew's Gun in woods turns one hexspine: Case A +3 doubled, CX +1 = 7; the BU tank's Case C +6 and Case I +1 = 7.
    const { engine, s } = declared({ pieces: gun({ ca: 1 }, { cx: true }), terrain: { uN9: { terrain: 'woods' } }, shot: { ...DEF_SHOT, ca: 0 }, dice: [6, 5, 3, 3, ...Array(60).fill(6)] });
    const q = question(engine, s);
    const opt = q.options.find((o) => o.shot?.target === 'uN9' && !o.shot.ammo)!;
    expect([opt.drm, q.defDrm, opt.order]).toEqual([7, 7, 'drOff']);
    const r = act(engine, s, { type: 'gunDuel.declare', shot: opt.shot! });
    // The Gun turned before either DR; it rolled 6+5, the tank 3+3 (each plus all its To Hit DRM): the tank's Final DR is lower and it fires first.
    const turn = r.events.findIndex((e) => e.type === 'sk2.gun.ca');
    const rolls = r.events.findIndex((e) => e.type === GUN_DUEL_EVENT);
    expect(turn).toBeGreaterThanOrEqual(0);
    expect(turn).toBeLessThan(rolls);
    expect(evs(r, GUN_DUEL_EVENT)[0]).toMatchObject({ order: 'vehicle', finals: { defender: 20, vehicle: 17 } });
    expect(shots(r)[0]).toBe('t');
  });
  it('equal Final DR: both shots are resolved, the DEFENDER\'s first, whatever the first did', () => {
    const { engine, s } = declared({ pieces: gun({ ca: 1 }, { cx: true }), terrain: { uN9: { terrain: 'woods' } }, shot: { ...DEF_SHOT, ca: 0 }, dice: [1, 1, 1, 1, ...Array(60).fill(1)] });
    const opt = question(engine, s).options.find((o) => o.shot?.target === 'uN9' && !o.shot.ammo)!;
    const r = act(engine, s, { type: 'gunDuel.declare', shot: opt.shot! });
    expect(evs(r, GUN_DUEL_EVENT)[0]).toMatchObject({ order: 'simultaneous', finals: { defender: 11, vehicle: 11 } });
    expect(evs(r, GUN_DUEL_VOIDED_EVENT)).toEqual([]);
    expect(shots(r)).toEqual(['g', 't']);
  });
});

describe('a second Gun Duel of the same two, and the next Player Turn', () => {
  it('a later duel of the same two counts each side\'s printed ROF as a negative DRM', () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO, modules: ASL, startPhase: 'MPh', dice: Array(80).fill(5), pieces: [T34, ...gun(), ...far] });
    let s: GameState = { ...state, ext: { ...state.ext, [GUN_DUEL_PAIRS_EXT]: ['t|g'] } };
    s = passFirstFire(engine, act(engine, s, { type: 'vmove.start', vehicle: 't' }).state);
    s = act(engine, s, { type: 'move.step', to: 'uN4' }).state;
    s = act(engine, s, { type: 'defFire.ordnance', shot: DEF_SHOT }).state;
    const q = question(engine, s);
    // The AT Gun's ROF 2, the T-34's ROF 1.
    expect(q).toMatchObject({ again: true, defDrm: -2 });
    expect(q.options.find((o) => o.shot?.target === 'uN9' && !o.shot.ammo)!.drm).toBe(6);
  });
  it('the pairs are gone when the MPh ends, and both fire normally next Player Turn', () => {
    const { engine, s } = declared();
    const opt = question(engine, s).options.find((o) => o.shot?.target === 'uN9' && !o.shot.ammo)!;
    let st = act(engine, s, { type: 'gunDuel.declare', shot: opt.shot! }).state;
    expect(st.ext[GUN_DUEL_PAIRS_EXT]).toEqual(['t|g']);
    // Play on into the Germans' Player Turn: the MPh's pairs are cleared, the Gun fires in its PFPh.
    for (let i = 0; i < 400 && !(st.attacker === 'ge' && st.phase === 'PFPh' && engine.currentDecision(st)?.kind === 'phase'); i++) {
      const d = engine.currentDecision(st)!;
      const legal = engine.legalActions(st, d.owner);
      const x = legal.find((y) => y.type === 'defPass') ?? legal.find((y) => y.type === 'gunDuel.decline') ?? legal.find((y) => y.type === 'vmove.end' || y.type === 'move.end') ?? legal.find((y) => y.type === 'endPhase') ?? legal[0]!;
      st = act(engine, st, x).state;
    }
    expect(st.ext[GUN_DUEL_PAIRS_EXT]).toBeUndefined();
    expect(st.ext['asl.gunDuel.pending']).toBeUndefined();
    expect(st.ext['asl.gunDuel.resolving']).toBeUndefined();
    if (st.pieces['c']?.loc.kind === 'hex' && !st.pieces['g']!.tags['malf']) {
      expect(st.pieces['g']!.tags['fire']).toBeUndefined();
      expect(engine.legalActions(st, 'ge').some((a) => a.type === 'fire.ordnance' && (a['shot'] as OrdnanceShot).weapon === 'g')).toBe(true);
    }
  });
});

describe('the Gun Duel answers and a secret Armor Leader (C2.2401, D3.41, D3.44)', () => {
  const AL91 = { id: 'ge.al91', nationality: 'ge', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -1, selfRally: true, noBrokenSide: true, armorLeader: true } as unknown as never;
  const PZ: PieceSpec = { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uN9', tags: { vca: 0, ca: 0 } };
  /** The T-34 enters N4; the German PzKpfw IVF2 in N9, with a secret 9-1 Armor Leader, declares a shot naming him. */
  function alDuel() {
    const { engine, state } = makeEngine({ board: 'u', scenario: SCENARIO, modules: ASL, counters: { 'ge.al91': AL91 }, startPhase: 'MPh', dice: Array(80).fill(5), pieces: [T34, PZ, ...far] });
    let s: GameState = { ...state, ext: { ...state.ext, 'asl.armorLeaders': { records: [{ id: '0:1', side: 'ge', def: 'ge.al91', force: 0, vehicle: 'pz' }] } } };
    s = passFirstFire(engine, act(engine, s, { type: 'vmove.start', vehicle: 't' }).state);
    s = act(engine, s, { type: 'move.step', to: 'uN4' }).state;
    const before = s;
    const r = act(engine, s, { type: 'defFire.ordnance', shot: { weapon: 'pz', target: 'uN4', targetType: 'VTT', ammo: 'AP', armorLeader: true } });
    return { engine, before, r, s: r.state };
  }

  it('each answer fires a different ammunition: the unnamed Vehicle Target Type shot is AP, not a second AP; HE at the tank is offered', () => {
    const { engine, s } = alDuel();
    expect(engine.currentDecision(s)?.kind).toBe(GUN_DUEL_DECISION);
    const shotsOffered = question(engine, s).options.filter((o) => o.shot).map((o) => o.shot!);
    const fires = shotsOffered.map((o) => JSON.stringify({ ...o, ammo: o.ammo ?? (o.targetType === 'VTT' ? 'AP' : 'HE') }));
    expect(new Set(fires).size).toBe(fires.length);
    const he = shotsOffered.find((o) => o.targetType === 'VTT' && o.ammo === 'HE' && !o.deliberateImmobilization && !o.intensive);
    expect(he).toBeDefined();
    // The HE answer is accepted and fought.
    const r = act(engine, s, { type: 'gunDuel.declare', shot: he! });
    expect(evs(r, GUN_DUEL_EVENT)).toHaveLength(1);
  });

  it('redaction twin: the moving side sees the DEFENDER\'s DRM and the order without his secret Armor Leader; his owner sees all', () => {
    const { engine, before, r, s } = alDuel();
    const q = question(engine, s);
    const ruView = redactState(engine, s, 'ru');
    const ruQ = engine.currentDecision(ruView)!.data as unknown as GunDuelQuestion;
    expect(ruQ.defDrm).toBe(q.defDrm + 1);
    for (const o of ruQ.options) expect(o.order).toBe(o.drm < ruQ.defDrm ? 'vehicle' : o.drm > ruQ.defDrm ? 'defender' : 'drOff');
    expect(JSON.stringify(ruView.ext['asl.gunDuel.pending'])).not.toContain('armorLeader');
    expect(JSON.stringify(engine.redactTransition('ru', (x) => redactState(engine, x, 'ru'), before, r.events))).not.toContain('armorLeader');
    const geQ = engine.currentDecision(redactState(engine, s, 'ge'))!.data as unknown as GunDuelQuestion;
    expect(geQ.defDrm).toBe(q.defDrm);
    // The moving side's own legal answers from its view are the server's.
    expect(engine.legalActions(ruView, 'ru')).toEqual(engine.legalActions(s, 'ru'));
  });

  it('fought: he is revealed only if his -1 decided who fires first; otherwise the moving side sees the DRM without him', () => {
    const { engine, s } = alDuel();
    const q = question(engine, s);
    for (const o of q.options.filter((x) => x.shot)) {
      const r = act(engine, s, { type: 'gunDuel.declare', shot: o.shot! });
      const ev = evs(r, GUN_DUEL_EVENT)[0] as { drm: { vehicle: number; defender: number } };
      const decisive = Math.sign(ev.drm.vehicle - ev.drm.defender) !== Math.sign(ev.drm.vehicle - (ev.drm.defender + 1));
      const revealed = r.events.some((e) => e.type === 'asl.armorLeader.revealed' && (e.payload as { why: string }).why === 'Gun Duel');
      expect(revealed, JSON.stringify(ev.drm)).toBe(decisive);
      const ruEv = engine.redactTransition('ru', (x) => redactState(engine, x, 'ru'), s, r.events).find((e) => e.type === GUN_DUEL_EVENT)?.payload as { drm: { defender: number } } | undefined;
      if (ruEv) expect(ruEv.drm.defender).toBe(decisive ? ev.drm.defender : ev.drm.defender + 1);
    }
  });
});
