import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, SmcDef, VehicleDef } from '../../src';
import { COUNTERS } from '../fixtures';
import {
  AL_DECISION,
  AL_EXT,
  AL_REVEALED_EVENT,
  INEXP_CREW,
  TAG_LIFECYCLE,
  alVehicleIllegal,
  aslCoreModules,
  vehicleMayInterdict,
  armorLeaderOf,
  bestGoodOrderLeadership,
  casualties,
  gunDuelDrm,
  piecesModule,
  redactState,
  turnModule,
  type AlRecord,
} from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { shotContext } from '../../src/sk2/ordnance';
import { RU_VS_GE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Armor Leaders and Inexperienced Crews (ASLRB D3.4-D3.45, D5.341, A10.72, A16.2): a German PzKpfw IVF2 in yM9 facing north
 * and a Russian T-34 M43 in yM6, three hexes away, in the open.
 */

const al = (id: string, nat: string, morale: number, leadership: number): SmcDef => ({
  id,
  nationality: nat,
  kind: 'leader',
  morale,
  brokenMorale: morale,
  leadership,
  selfRally: true,
  noBrokenSide: true,
  armorLeader: true,
});
const counters: Record<string, CounterDef> = {
  'ge.al91': al('ge.al91', 'ge', 9, -1),
  'ru.al91': al('ru.al91', 'ru', 9, -1),
  'ru.al92': al('ru.al92', 'ru', 9, -2),
  // A PzKpfw IVF2 whose 75L MA may fire IFE (FP 8), and a Jeep.
  'ge.testIfe': {
    ...(COUNTERS['ge.pzivf2'] as VehicleDef),
    id: 'ge.testIfe',
    ma: { ...(COUNTERS['ge.pzivf2'] as VehicleDef).ma!, ife: 8 },
  } as VehicleDef,
  'am.testJeep': {
    ...(COUNTERS['ge.pzivf2'] as VehicleDef),
    id: 'am.testJeep',
    nationality: 'am',
    name: 'Jeep',
    af: undefined,
    ma: undefined,
    mg: {},
  } as unknown as VehicleDef,
  // The vehicular crew counter (A1.123: 1 FP).
  'ge.128c': {
    id: 'ge.128c',
    nationality: 'ge',
    kind: 'crew',
    quality: 'E',
    fp: 1,
    range: 2,
    morale: 8,
    brokenMorale: 8,
    selfRally: true,
    assaultFire: false,
    elrExempt: true,
  },
};
const ASL: RuleModule[] = [
  piecesModule,
  turnModule,
  ...sk1CoreModules,
  ...sk2CoreModules,
  ...sk3CoreModules,
  ...aslCoreModules,
];

const pz = (tags: Record<string, unknown> = {}): PieceSpec => ({
  id: 'pz',
  def: 'ge.pzivf2',
  side: 'ge',
  hex: 'yM9',
  tags: { vca: 0, ca: 0, ...tags },
});
const t34 = (tags: Record<string, unknown> = {}): PieceSpec => ({
  id: 't',
  def: 'ru.T34M43',
  side: 'ru',
  hex: 'yM6',
  tags: { vca: 3, ca: 3, ...tags },
});
const game = (pieces: PieceSpec[], dice: number[] = Array(400).fill(4), startPhase = 'PFPh') =>
  makeEngine({
    pieces,
    scenario: { ...RU_VS_GE, firstSide: 'ge' },
    modules: ASL,
    counters,
    startPhase,
    dice,
  });

/** The state with these Armor Leader records on the side records. */
const withAl = (state: GameState, records: AlRecord[]): GameState => ({
  ...state,
  ext: { ...state.ext, [AL_EXT]: { records } },
});
const geAl = (vehicle = 'pz'): AlRecord => ({
  id: '0:1',
  side: 'ge',
  def: 'ge.al91',
  force: 0,
  vehicle,
});
const ruAl = (vehicle = 't', def = 'ru.al91'): AlRecord => ({
  id: '1:1',
  side: 'ru',
  def,
  force: 1,
  vehicle,
});

const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) =>
  r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const shot = (weapon: string, target: string, extra: Record<string, unknown> = {}) => ({
  type: 'fire.ordnance',
  shot: { weapon, target, targetType: 'VTT', ammo: 'AP', ...extra },
});
const refusal = (engine: Engine, s: GameState, a: object) =>
  engine.validate(s, {
    ...a,
    side: engine.currentDecision(s)!.owner,
    decisionId: engine.currentDecision(s)!.id,
  } as never);
const explainIds = (r: { events: { type: string; payload: unknown }[] }) =>
  (ev(r, 'sk2.ordnance.shot')[0]?.['explain'] as { id: string; label: string }[] | undefined) ?? [];

describe('ASLRB D3.4-D3.44 Armor Leaders', () => {
  it('a 9-1 Armor Leader named on the shot gives -1 to the MA To Hit DR and is revealed; unnamed, nothing and he stays secret (A10.72)', () => {
    const { engine, state } = game([pz(), t34()]);
    const s = withAl(state, [geAl()]);
    expect(armorLeaderOf(engine.env(s), 'pz')).toMatchObject({ drm: -1, morale: 9, quasi: false });
    const r = act(engine, s, shot('pz', 'yM6', { armorLeader: true }));
    const other = game([pz(), t34()]);
    expect(explainIds(r).map((n) => n.label)).toContain('-1 Armor Leader');
    expect(ev(r, AL_REVEALED_EVENT)).toHaveLength(1);
    expect((r.state.ext[AL_EXT] as { records: AlRecord[] }).records[0]!.revealed).toBe(true);
    const plain = act(other.engine, withAl(other.state, [geAl()]), shot('pz', 'yM6'));
    expect(explainIds(plain).some((n) => n.id === 'asl.al.th')).toBe(false);
    expect(ev(plain, AL_REVEALED_EVENT)).toHaveLength(0);
  });

  it('BU does not void him: the shot shows the +1 BU and the -1 Armor Leader together (D3.44)', () => {
    const { engine, state } = game([pz(), t34()]);
    const r = act(engine, withAl(state, [geAl()]), shot('pz', 'yM6', { armorLeader: true }));
    const labels = explainIds(r).map((n) => n.label);
    expect(labels).toContain('-1 Armor Leader');
    expect(labels.some((l) => /BU|Buttoned/i.test(l))).toBe(true);
  });

  it('never directs a non-MA MG: the CMG may not name him, and an IFT attack by it takes no Armor Leader DRM (D3.44)', () => {
    const { engine, state } = game([
      pz(),
      t34(),
      { id: 'q', def: 'ru.447', side: 'ru', hex: 'yM6' },
    ]);
    const s = withAl(state, [geAl()]);
    const cmg = Object.values(s.pieces).find((p) => p.defId === 'ge.pzivf2.cmg')!.id;
    expect(
      refusal(engine, s, {
        type: 'fire',
        decl: { units: [], sw: [cmg], target: 'yM6', armorLeader: true },
      }),
    ).toMatch(/Main Armament/);
    const r = act(engine, s, { type: 'fire', decl: { units: [], sw: [cmg], target: 'yM6' } });
    const atk = ev(r, 'sk1.fire.attack')[0] as { explain?: { id: string }[] } | undefined;
    expect(atk?.explain?.some((n) => n.id === 'asl.al.ift') ?? false).toBe(false);
  });

  it('a shot may not name an Armor Leader the vehicle does not have', () => {
    const { engine, state } = game([pz(), t34()]);
    expect(refusal(engine, state, shot('pz', 'yM6', { armorLeader: true }))).toMatch(
      /No Armor Leader/,
    );
  });

  it('the crew checks on his Morale: a 9-1 passes a PTC on 9 where the printed 8 fails; only that decisive roll reveals him (D3.41, D3.42)', () => {
    // An ITT hit on the T-34's hex: IFT 4+4 = 8, +2 CE = 10: a PTC for the CE crew, rolled 4+5 = 9.
    const { engine, state } = game(
      [pz(), t34({ ce: true }), { id: 'q', def: 'ru.447', side: 'ru', hex: 'yM6' }],
      [3, 3, 4, 4, 4, 5, ...Array(300).fill(1)],
    );
    const s = withAl(state, [ruAl()]);
    const r = act(engine, s, {
      type: 'fire.ordnance',
      shot: { weapon: 'pz', target: 'yM6', targetType: 'ITT', ammo: 'HE' },
    });
    const check = ev(r, 'sk3.vehicle.check')[0]!;
    expect(check).toMatchObject({ vehicle: 't', morale: 9, passed: true });
    expect(ev(r, AL_REVEALED_EVENT)).toEqual([
      expect.objectContaining({ vehicle: 't', why: 'TC' }),
    ]);
    expect(r.state.pieces['t']!.tags['ce']).toBe(true);
  });

  it('redaction twin: the opponent sees no Armor Leader record or DRM, and a TC he did not decide shows the printed Morale', () => {
    // As above, the PTC rolled 3+4 = 7: passed on 8 and on 9 alike.
    const { engine, state } = game(
      [pz(), t34({ ce: true }), { id: 'q', def: 'ru.447', side: 'ru', hex: 'yM6' }],
      [3, 3, 4, 4, 3, 4, ...Array(300).fill(1)],
    );
    const s = withAl(state, [ruAl()]);
    const geView = redactState(engine, s, 'ge');
    expect((geView.ext[AL_EXT] as { records: AlRecord[] }).records[0]).not.toHaveProperty(
      'vehicle',
    );
    expect(armorLeaderOf(engine.env(geView), 't')).toBeNull();
    expect(armorLeaderOf(engine.env(redactState(engine, s, 'ru')), 't')).toMatchObject({ drm: -1 });
    const r = act(engine, s, {
      type: 'fire.ordnance',
      shot: { weapon: 'pz', target: 'yM6', targetType: 'ITT', ammo: 'HE' },
    });
    expect(ev(r, AL_REVEALED_EVENT)).toHaveLength(0);
    const seen = (viewer: string) =>
      engine
        .redactTransition(viewer, (x) => redactState(engine, x, viewer), s, r.events)
        .filter((e) => e.type === 'sk3.vehicle.check')
        .map((e) => (e.payload as { morale: number }).morale);
    expect(seen('ge')).toEqual([8]);
    expect(seen('ru')).toEqual([9]);
  });

  it('Bog Removal: a 9-1 frees his bogged tank on a colored 5 that would leave it mired (D3.44; Q&A to D8.3), and is revealed', () => {
    // Start MP: Bog removal DR white 2, colored 5: 5 - 1 = 4, freed.
    const { engine, state } = game(
      [pz({ bog: true }), t34()],
      [2, 5, ...Array(300).fill(1)],
      'MPh',
    );
    const s = withAl(state, [geAl()]);
    const r = act(engine, s, { type: 'vmove.start', vehicle: 'pz' });
    expect(ev(r, 'sk3.vehicle.unbog')[0]).toMatchObject({ result: 'freed', colored: 4, drm: -1 });
    expect(ev(r, AL_REVEALED_EVENT)).toEqual([
      expect.objectContaining({ vehicle: 'pz', why: 'Bog Removal' }),
    ]);
    // Without him: mired.
    const bare = game([pz({ bog: true }), t34()], [2, 5, ...Array(300).fill(1)], 'MPh');
    const no = act(bare.engine, bare.state, { type: 'vmove.start', vehicle: 'pz' });
    expect(ev(no, 'sk3.vehicle.unbog')[0]).toMatchObject({ result: 'mired', colored: 5 });
    expect(ev(no, 'sk3.vehicle.unbog')[0]).not.toHaveProperty('drm');
  });

  it('A16.2 Case C counts him: a side whose only leader is a 9-2 Armor Leader has -2', () => {
    const { engine, state } = game([pz(), t34()]);
    expect(bestGoodOrderLeadership(engine.env(state), 'ru')).toBeNull();
    expect(bestGoodOrderLeadership(engine.env(withAl(state, [ruAl('t', 'ru.al92')])), 'ru')).toBe(
      -2,
    );
    // A Stunned crew is not in Good Order for it.
    const stunned = withAl(
      {
        ...state,
        pieces: {
          ...state.pieces,
          t: { ...state.pieces['t']!, tags: { ...state.pieces['t']!.tags, stun: 'fresh' } },
        },
      },
      [ruAl('t', 'ru.al92')],
    );
    expect(bestGoodOrderLeadership(engine.env(stunned), 'ru')).toBeNull();
  });

  it('a Recall from a STUN eliminates him and counts his CVP (D5.341; A26.211: a 9-1 is 2 CVP)', () => {
    // Kill the CE crew: IFT 1+1 = 2, +2 CE = 4: a KIA, STUN and Recall.
    const { engine, state } = game(
      [pz(), t34({ ce: true }), { id: 'q', def: 'ru.447', side: 'ru', hex: 'yM6' }],
      [3, 3, 1, 1, ...Array(300).fill(6)],
    );
    const s = withAl(state, [ruAl()]);
    const r = act(engine, s, {
      type: 'fire.ordnance',
      shot: { weapon: 'pz', target: 'yM6', targetType: 'ITT', ammo: 'HE' },
    });
    expect(r.state.pieces['t']!.tags['recall']).toBe(true);
    expect(ev(r, 'asl.armorLeader.eliminated')).toEqual([
      expect.objectContaining({ vehicle: 't', cause: 'recall' }),
    ]);
    expect(casualties(engine.env(r.state), 'ru').filter((c) => c.defId === 'ru.al91')).toEqual([
      expect.objectContaining({ vp: 2 }),
    ]);
    expect(armorLeaderOf(engine.env(r.state), 't')).toBeNull();
  });

  it('a Disabled MA Recall does not eliminate him (Q&A to D3.7 & D5.341)', () => {
    const { engine, state } = game([pz(), t34({ maDisabled: true, recall: true })]);
    const s = withAl(state, [ruAl()]);
    const r = act(engine, s, { type: 'endPhase' });
    expect(ev(r, 'asl.armorLeader.eliminated')).toHaveLength(0);
    expect(armorLeaderOf(engine.env(r.state), 't')).toMatchObject({ drm: -1 });
  });

  it('directs the MA firing IFE on the IFT: -1 when named, none unnamed (D3.44)', () => {
    const pieces = [
      { ...pz(), def: 'ge.testIfe' },
      { id: 'q', def: 'ru.447', side: 'ru', hex: 'yM6' },
    ];
    const fire = (named: boolean) => {
      const { engine, state } = game(pieces);
      const r = act(engine, withAl(state, [geAl()]), {
        type: 'fire.ordnance',
        shot: {
          weapon: 'pz',
          target: 'yM6',
          targetType: 'IFE',
          ...(named ? { armorLeader: true } : {}),
        },
      });
      return (ev(r, 'sk1.fire.attack')[0]?.['explain'] as { id: string }[] | undefined) ?? [];
    };
    expect(fire(true).some((n) => n.id === 'asl.al.ift')).toBe(true);
    expect(fire(false).some((n) => n.id === 'asl.al.ift')).toBe(false);
  });

  it("modifies his AFV's own CC attack by -1, and nobody else's (D3.44)", () => {
    const { engine, state } = game([
      pz(),
      { id: 'q', def: 'ge.467', side: 'ge', hex: 'yM9' },
      t34(),
    ]);
    const env = engine.env(withAl(state, [geAl()]));
    expect(
      env.query('cc.drm', { hex: 'yM9', attackers: ['pz'], targets: ['t'], side: 'ge' }, 0),
    ).toBe(-1);
    expect(
      env.query('cc.drm', { hex: 'yM9', attackers: ['q'], targets: ['t'], side: 'ge' }, 0),
    ).toBe(0);
  });

  it('may not go into a Jeep, an enemy AFV, or an AFV that already has one (D3.4, D3.41)', () => {
    const { engine, state } = game([
      pz(),
      t34(),
      { id: 'j', def: 'am.testJeep', side: 'ge', hex: 'yM8', tags: { vca: 0, ca: 0 } },
    ]);
    const env = engine.env(withAl(state, [geAl()]));
    expect(alVehicleIllegal(env, 'ge', 'j')).toMatch(/Jeep/);
    expect(alVehicleIllegal(env, 'ge', 't')).not.toBeNull();
    expect(alVehicleIllegal(env, 'ge', 'pz', '0:2')).not.toBeNull();
    expect(alVehicleIllegal(env, 'ge', 'pz', '0:1')).toBeNull();
  });

  it('leaves Interdiction alone: only a weapon that would fire with no positive DRM interdicts, as before (A10.531)', () => {
    const { engine, state } = game([pz(), t34()]);
    const before = vehicleMayInterdict(engine.env(state), 'pz', 'yM6');
    expect(vehicleMayInterdict(engine.env(withAl(state, [geAl()])), 'pz', 'yM6')).toBe(before);
  });

  it('the Inexperienced Crew tag is listed as lasting', () => {
    expect(TAG_LIFECYCLE[INEXP_CREW]).toBe('lasting');
  });
});

describe('ASLRB D3.45 Inexperienced Crews', () => {
  it('a quasi 6+1: +1 on every MA To Hit DR, named or not; naming it is refused; its crew checks on 6', () => {
    const { engine, state } = game([pz({ [INEXP_CREW]: true }), t34()]);
    expect(armorLeaderOf(engine.env(state), 'pz')).toEqual({ drm: 1, morale: 6, quasi: true });
    const r = act(engine, state, shot('pz', 'yM6'));
    expect(explainIds(r).map((n) => n.label)).toContain('+1 Inexperienced Crew');
    expect(refusal(engine, state, shot('pz', 'yM6', { armorLeader: true }))).toMatch(
      /Inexperienced/,
    );
    expect(engine.env(state).query('vehicle.crewMorale', { vehicle: 'pz' }, 0)).toBe(6);
  });

  it('is never eliminated by Recall', () => {
    const { engine, state } = game(
      [
        pz(),
        t34({ ce: true, [INEXP_CREW]: true }),
        { id: 'q', def: 'ru.447', side: 'ru', hex: 'yM6' },
      ],
      [3, 3, 1, 1, ...Array(300).fill(6)],
    );
    const r = act(engine, state, {
      type: 'fire.ordnance',
      shot: { weapon: 'pz', target: 'yM6', targetType: 'ITT', ammo: 'HE' },
    });
    expect(r.state.pieces['t']!.tags['recall']).toBe(true);
    expect(armorLeaderOf(engine.env(r.state), 't')).toMatchObject({ quasi: true, drm: 1 });
    expect(ev(r, 'asl.armorLeader.eliminated')).toHaveLength(0);
  });
});

describe("ASLRB D3.41 a reinforcement group's Armor Leader", () => {
  it('is assigned by its owner as the group is due to enter, in its MPh, to one of its own AFV; Done waits for him', () => {
    const { engine, state } = makeEngine({
      pieces: [
        { id: 'pz', def: 'ge.pzivf2', side: 'ge', tags: { force: 0, entryTurn: 1, vca: 0, ca: 0 } },
        { id: 'pz2', def: 'ge.pzivf2', side: 'ge', hex: 'yM9', tags: { force: 2, vca: 0, ca: 0 } },
        t34(),
      ],
      scenario: {
        ...RU_VS_GE,
        firstSide: 'ge',
        forces: [
          {
            id: 'ge-r',
            side: 'ge',
            units: [{ def: 'ge.pzivf2', count: 1 }],
            armorLeaders: ['ge.al91'],
            setup: { kind: 'enter', turn: 1, edge: 'N', description: 'enter on Turn 1' },
          },
          { id: 'ru', side: 'ru', units: [], setup: { kind: 'area', description: '', hexes: [] } },
          { id: 'ge', side: 'ge', units: [], setup: { kind: 'area', description: '', hexes: [] } },
        ] as never,
      },
      modules: ASL,
      counters,
      startPhase: 'MPh',
      dice: Array(400).fill(4),
    });
    const d = engine.currentDecision(state)!;
    expect(d).toMatchObject({ kind: AL_DECISION, owner: 'ge', data: { force: 0 } });
    expect(refusal(engine, state, { type: 'armorLeader.done' })).toMatch(
      /Assign every Armor Leader/,
    );
    expect(
      refusal(engine, state, { type: 'armorLeader.assign', al: '0:1', vehicle: 'pz2' }),
    ).not.toBeNull();
    let s = act(engine, state, { type: 'armorLeader.assign', al: '0:1', vehicle: 'pz' }).state;
    s = act(engine, s, { type: 'armorLeader.done' }).state;
    expect(engine.currentDecision(s)!.kind).not.toBe(AL_DECISION);
    expect(armorLeaderOf(engine.env(s), 'pz')).toMatchObject({ drm: -1 });
    // The Russian view does not hold where he is.
    expect(armorLeaderOf(engine.env(redactState(engine, s, 'ru')), 'pz')).toBeNull();
  });
});

describe('Armor Leaders across turns (D3.41, D3.43)', () => {
  it('the Armor Leader still directs the MA in the next Player Turn', () => {
    const { engine, state } = game([pz(), t34()]);
    let s = act(engine, withAl(state, [geAl()]), shot('pz', 'yM6', { armorLeader: true })).state;
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(s.turn).toBe(2);
    const r = act(engine, s, shot('pz', 'yM6', { armorLeader: true }));
    expect(explainIds(r).map((n) => n.label)).toContain('-1 Armor Leader');
  });

  it('a crew that abandons takes him along (no CVP); re-entering its vehicle next Player Turn, he directs its MA again', () => {
    const { engine, state } = game(
      [pz(), { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yM2', tags: { vca: 3, ca: 3 } }],
      Array(400).fill(3),
      'MPh',
    );
    let s = withAl(state, [geAl()]);
    const r = act(engine, s, { type: 'vehicle.abandon', vehicle: 'pz' });
    const crew = (ev(r, 'asl.vehicle.abandon')[0] as { crew: string }).crew;
    expect(ev(r, 'asl.armorLeader.dormant')).toEqual([expect.objectContaining({ crew })]);
    expect(armorLeaderOf(engine.env(r.state), 'pz')).toBeNull();
    expect(casualties(engine.env(r.state), 'ge')).toHaveLength(0);
    s = playTo(engine, r.state, 'ge', 'MPh');
    const enter = engine
      .legalActions(s, 'ge')
      .find(
        (a) =>
          (a as Action & { crew?: string; vehicle?: string }).vehicle === 'pz' &&
          /reenter|crew/i.test(a.type) &&
          !(a as { hook?: string }).hook,
      );
    expect(enter).toBeDefined();
    s = engine.submit(s, {
      ...enter!,
      side: 'ge',
      decisionId: engine.currentDecision(s)!.id,
    } as Action).state;
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(armorLeaderOf(engine.env(s), 'pz')).toMatchObject({ drm: -1, quasi: false });
  });

  it('an Inexperienced crew bails out, re-crews and keeps its +1 (D3.45); its crew counter checks on 6', () => {
    const { engine, state } = game(
      [
        pz({ [INEXP_CREW]: true }),
        { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yM2', tags: { vca: 3, ca: 3 } },
      ],
      Array(400).fill(3),
      'MPh',
    );
    const r = act(engine, state, { type: 'vehicle.abandon', vehicle: 'pz' });
    const crew = (ev(r, 'asl.vehicle.abandon')[0] as { crew: string }).crew;
    expect(r.state.pieces[crew]!.tags[INEXP_CREW]).toBe(true);
    expect(r.state.pieces['pz']!.tags[INEXP_CREW]).toBeUndefined();
    expect(engine.env(r.state).query('unit.morale', { unit: crew }, 0)).toBe(6);
    let s = playTo(engine, r.state, 'ge', 'MPh');
    const enter = engine
      .legalActions(s, 'ge')
      .find(
        (a) =>
          (a as Action & { vehicle?: string }).vehicle === 'pz' &&
          /reenter|crew/i.test(a.type) &&
          !(a as { hook?: string }).hook,
      );
    s = engine.submit(s, {
      ...enter!,
      side: 'ge',
      decisionId: engine.currentDecision(s)!.id,
    } as Action).state;
    s = playTo(engine, s, 'ge', 'PFPh');
    expect(armorLeaderOf(engine.env(s), 'pz')).toEqual({ drm: 1, morale: 6, quasi: true });
  });
});

describe('C2.2401 Gun Duel DRM: an Armor Leader and an Inexperienced Crew are Firer-Based (D3.44, D3.45; Q&A to C5)', () => {
  const duel = (engine: Engine, s: GameState, extra: Record<string, unknown> = {}) =>
    gunDuelDrm(engine.env(s), shotContext(engine.env(s), shot('pz', 'yM6', extra).shot as never, 'bounding', 'ge'));

  it('a 9-1 named on the shot lowers its Gun Duel DRM by 1; unnamed, he is not counted', () => {
    const { engine, state } = game([pz(), t34()]);
    const s = withAl(state, [geAl()]);
    const base = duel(engine, state);
    expect(duel(engine, s, { armorLeader: true })).toBe(base - 1);
    expect(duel(engine, s)).toBe(base);
  });

  it("an Inexperienced Crew's +1 raises its Gun Duel DRM by 1", () => {
    const plain = game([pz(), t34()]);
    const inexp = game([pz({ [INEXP_CREW]: true }), t34()]);
    expect(duel(inexp.engine, inexp.state)).toBe(duel(plain.engine, plain.state) + 1);
  });
});
