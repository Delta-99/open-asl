import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslConcealmentModules, aslCoreModules, piecesModule, turnModule, type ScenarioDef, type SpottersState } from '../../src';
import { hexOfLoc } from '../../src/common/location';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { seatStream, seatView } from './helpers';

/*
 * Mortar Spotters and Spotted Fire (ASLRB C9.3, C9.31; A7.212, A7.25, C6.5; ASOP 2.22A, 3.11A, 4.21D). A 50mm mortar in
 * uK5 whose own LOS is blocked (a test LOS rule: nothing is seen from uK5), its Spotter beside it in uK6 seeing the target.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };

/** Nothing is seen from `blind`; a LOS from a hex in `hinder` crosses that many Hindrances. */
const losModule = (blind: string[], hinder: Record<string, number> = {}): RuleModule => ({
  id: 'test.los',
  install(r) {
    r.contribute({
      id: 'test.los.trace',
      query: 'los.trace',
      layer: 999,
      apply(v, c) {
        const from = hexOfLoc(c.from);
        if (blind.includes(from)) return { ...v, clear: false, blockedBy: 'uK5 wall' };
        return hinder[from] ? { ...v, hindrance: v.hindrance + hinder[from]! } : v;
      },
    });
  },
});
const testModule: RuleModule = {
  id: 'test.spotters',
  install(r) {
    r.action<Action & { id: string; tags: Record<string, string | number | boolean | null> }>({
      type: 'test.tag',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        ctx.emit('piece.tagged', { id: a.id, tags: a.tags });
      },
    });
    r.action<Action & { id: string }>({
      type: 'test.elim',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        ctx.emit('piece.eliminated', { id: a.id, reason: 'test' });
      },
    });
    r.action<Action & { id: string; hex: string }>({
      type: 'test.teleport',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex } });
      },
    });
  },
};

const PIECES: PieceSpec[] = [
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' },
  { id: 'mtr', def: 'ge.MTR', side: 'ge', heldBy: 'g' },
  { id: 'L', def: 'ge.L81', side: 'ge', hex: 'uK5' },
  { id: 's', def: 'ge.247', side: 'ge', hex: 'uK6' },
  { id: 'far', def: 'ge.467', side: 'ge', hex: 'uK8' },
  { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK10' },
  { id: 'r2', def: 'ru.447', side: 'ru', hex: 'uM10' },
];

function game(opts: { pieces?: PieceSpec[]; modules?: RuleModule[]; startPhase?: string; dice?: number[]; hinder?: Record<string, number>; seed?: string } = {}) {
  return makeEngine({ board: 'u', scenario: GE_RU, modules: opts.modules ?? ASL, extra: [testModule, losModule(['uK5'], opts.hinder)], startPhase: opts.startPhase ?? 'PFPh', pieces: opts.pieces ?? PIECES, seed: opts.seed ?? 'spot', ...(opts.dice ? { dice: opts.dice } : {}) });
}
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const spotters = (s: GameState) => (s.ext['asl.spotters'] as SpottersState | undefined) ?? { records: [] };
const shot = (target = 'uK10', extra: Record<string, unknown> = {}) => ({ type: 'fire.ordnance', shot: { weapon: 'mtr', target, targetType: 'ATT', spotter: 's', ...extra } });
const designate = (engine: Engine, s: GameState, spotter = 's', mortar = 'mtr') => act(engine, s, { type: 'spotter.designate', mortar, spotter }).state;
/** Ends phases (passing interrupts) until `phase` of `attacker`'s Player Turn, collecting the events. */
function until(engine: Engine, s0: GameState, phase: string, attacker: string, events: GameEvent[] = []) {
  let s = s0;
  for (let i = 0; i < 200 && !(s.phase === phase && s.attacker === attacker && s !== s0); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'rally.done' || x.type === 'rout.pass' || x.type === 'advance.done') ?? legal[0]!;
    const r = act(engine, s, pick);
    events.push(...r.events);
    s = r.state;
  }
  expect(s.phase).toBe(phase);
  return s;
}

describe('C9.3 Spotters: designation', () => {
  it('the Starter Kit has no Spotters (SK4 6.9): no designation, and a Spotted shot is refused', () => {
    const { engine, state } = game({ modules: SK });
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'spotter.designate')).toBe(false);
    expect(check(engine, state, shot())).toBe('Spotted Fire is a full ASL rule (ASLRB C9.3)');
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'fire.ordnance' && (a['shot'] as { spotter?: string }).spotter)).toBe(false);
  });

  it('offers each Good Order Personnel unit in the mortar\'s hex or an adjacent one, never its possessor or one two hexes off', () => {
    const { engine, state } = game();
    const offered = engine
      .legalActions(state, 'ge')
      .filter((a) => a.type === 'spotter.designate')
      .map((a) => a['spotter']);
    expect(offered).toEqual(['L', 's']);
    expect(check(engine, state, { type: 'spotter.designate', mortar: 'mtr', spotter: 'g' })).toMatch(/possesses the mortar/);
    expect(check(engine, state, { type: 'spotter.designate', mortar: 'mtr', spotter: 'far' })).toMatch(/adjacent/);
  });

  it('a broken unit is no Spotter; a pinned one may be (C9.3 "Good Order")', () => {
    const { engine, state } = game({ pieces: PIECES.map((p) => (p.id === 's' ? { ...p, tags: { broken: true } } : p.id === 'L' ? { ...p, tags: { pinned: true } } : p)) });
    expect(check(engine, state, { type: 'spotter.designate', mortar: 'mtr', spotter: 's' })).toMatch(/Good Order/);
    expect(check(engine, state, { type: 'spotter.designate', mortar: 'mtr', spotter: 'L' })).toBeNull();
  });

  it('is made in the owner\'s PFPh, not in his AFPh (ASOP 2.22A), and one Spotter stays until it is lost', () => {
    const { engine, state } = game();
    const s1 = designate(engine, state);
    expect(spotters(s1).records).toEqual([{ mortar: 'mtr', spotter: 's', side: 'ge' }]);
    expect(check(engine, s1, { type: 'spotter.designate', mortar: 'mtr', spotter: 'L' })).toMatch(/already has a Spotter/);
    const afph = until(engine, s1, 'AFPh', 'ge');
    expect(check(engine, afph, { type: 'spotter.designate', mortar: 'mtr', spotter: 'L' })).toMatch(/PFPh, your DFPh/);
  });

  it('the DEFENDER designates in his DFPh (ASOP 4.21D)', () => {
    const { engine, state } = game();
    const dfph = until(engine, state, 'DFPh', 'ru');
    expect(engine.currentDecision(dfph)!.owner).toBe('ge');
    expect(check(engine, dfph, { type: 'spotter.designate', mortar: 'mtr', spotter: 's' })).toBeNull();
  });
});

describe('C9.31 Spotted Fire', () => {
  it('the mortar sees nothing; Spotted, the shot is traced from the Spotter at +2 and one less Multiple ROF', () => {
    const { engine, state } = game();
    const own = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'mtr', target: 'uK10', targetType: 'ATT' } });
    expect(own.events.some((e) => e.type === 'sk2.ordnance.noLos')).toBe(true);
    const s1 = designate(engine, state);
    const offered = engine.legalActions(s1, 'ge').filter((a) => a.type === 'fire.ordnance' && (a['shot'] as { spotter?: string }).spotter === 's');
    expect(offered.length).toBeGreaterThan(0);
    const r = act(engine, s1, shot());
    expect(r.events.some((e) => e.type === 'sk2.ordnance.noLos')).toBe(false);
    const ev = r.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { spotter: string; explain: { id: string }[] };
    expect(ev.spotter).toBe('s');
    expect(ev.explain.map((x) => x.id)).toContain('asl.th.spotted');
    const rof = r.events.find((e) => e.type === 'sk2.ordnance.rof')?.payload as { rof: number } | undefined;
    expect(rof?.rof).toBe(2);
  });

  it('a LOS Hindrance of the Spotter\'s LOS applies (C9.3)', () => {
    const { engine, state } = game({ hinder: { uK6: 1 } });
    const r = act(engine, designate(engine, state), shot());
    const ev = r.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { explain: { id: string }[] };
    expect(ev.explain.map((x) => x.id)).toContain('sk2.th.hindrance');
  });

  it('a pinned Spotter adds +2 (Case D), leaves no Multiple ROF and no Intensive Fire', () => {
    const { engine, state } = game({ pieces: PIECES.map((p) => (p.id === 's' ? { ...p, tags: { pinned: true } } : p)) });
    const s1 = designate(engine, state);
    expect(check(engine, s1, shot('uK10', { intensive: true }))).toMatch(/no Intensive Fire/);
    const r = act(engine, s1, shot());
    const ev = r.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { explain: { id: string }[] };
    expect(ev.explain.map((x) => x.id)).toEqual(expect.arrayContaining(['asl.th.spotted', 'asl.th.spotterPinned']));
    expect((r.events.find((e) => e.type === 'sk2.ordnance.rof')?.payload as { rof: number } | undefined)?.rof ?? 0).toBe(0);
  });

  it('the Spotter is not the mortar\'s director, nor a leader in its Location (Q&A to C9.3)', () => {
    const { engine, state } = game({ pieces: [...PIECES.filter((p) => p.id !== 's'), { id: 's', def: 'ge.L81', side: 'ge', hex: 'uK6' }, { id: 'L2', def: 'ge.L91', side: 'ge', hex: 'uK6' }] });
    const s1 = designate(engine, state);
    expect(check(engine, s1, shot('uK10', { director: 's' }))).toBeTruthy();
    expect(check(engine, s1, shot('uK10', { director: 'L2' }))).toBeTruthy();
    expect(check(engine, s1, shot('uK10', { director: 'L' }))).toBeNull();
  });

  it('Spotting is the use of a SW: a HS loses its own FP, and its PFPh Spotting marks it Prep Fire, so it does not move (C9.3)', () => {
    const { engine, state } = game();
    const r = act(engine, designate(engine, state), shot());
    const s = r.state.pieces['s']!;
    expect(s.tags['firedSw']).toBe(true);
    expect(s.tags['ownFpForfeit']).toBe(true);
    const mph = until(engine, r.state, 'MPh', 'ge');
    expect(mph.pieces['s']!.tags['fire']).toBe('prep');
  });

  it('a squad may fire its own FP and spot; a HS that fired its own FP may not spot (C9.3; Q&A to C9.3)', () => {
    for (const def of ['ge.467', 'ge.247']) {
      const { engine, state } = game({ pieces: PIECES.map((p) => (p.id === 's' ? { ...p, def } : p)) });
      const s1 = act(engine, designate(engine, state), { type: 'fire', decl: { units: ['s'], sw: [], target: 'uK10' } }).state;
      const why = check(engine, s1, shot());
      if (def === 'ge.467') expect(why).toBeNull();
      else expect(why).toMatch(/fired its own FP/);
    }
  });

  it('one Spotter for both mortars of a hex, at one target a Player Turn (C9.3, C9.31 EX)', () => {
    const pieces: PieceSpec[] = [...PIECES.map((p) => (p.id === 's' ? { ...p, def: 'ge.467' } : p)), { id: 'g3', def: 'ge.467', side: 'ge', hex: 'uK5' }, { id: 'mtr2', def: 'ge.MTR', side: 'ge', heldBy: 'g3' }, { id: 'g4', def: 'ge.467', side: 'ge', hex: 'uK7' }, { id: 'mtr3', def: 'ge.MTR', side: 'ge', heldBy: 'g4' }];
    const { engine, state } = game({ pieces });
    const s1 = designate(engine, designate(engine, state), 's', 'mtr2');
    expect(spotters(s1).records.map((x) => x.mortar)).toEqual(['mtr', 'mtr2']);
    // Not for a mortar of another hex as well.
    expect(check(engine, s1, { type: 'spotter.designate', mortar: 'mtr3', spotter: 's' })).toMatch(/mortars of one hex/);
    const r = act(engine, s1, shot());
    expect(check(engine, r.state, { type: 'fire.ordnance', shot: { weapon: 'mtr2', target: 'uM10', targetType: 'ATT', spotter: 's' } })).toMatch(/one target only/);
    expect(check(engine, r.state, { type: 'fire.ordnance', shot: { weapon: 'mtr2', target: 'uK10', targetType: 'ATT', spotter: 's' } })).toBeNull();
  });

  it('into the next Player Turn: the Spotter moves and fires again, its markers gone, the designation kept (C9.3)', () => {
    const { engine, state } = game();
    const r = act(engine, designate(engine, state), shot());
    const next = until(engine, r.state, 'PFPh', 'ge');
    expect(next.turn).toBe(2);
    const s = next.pieces['s']!;
    for (const k of ['fire', 'firedSw', 'firedSwAs', 'swDestroyed', 'ownFpForfeit']) expect(s.tags[k]).toBeUndefined();
    expect(spotters(next).records.map((x) => x.spotter)).toEqual(['s']);
    expect(spotters(next).uses).toBeUndefined();
    const m = next.pieces['mtr']!;
    if (!m.tags['malf']) expect(check(engine, next, shot('uM10'))).toBeNull();
    const mph = until(engine, next, 'MPh', 'ge');
    expect(engine.legalActions(mph, 'ge').some((a) => a.type.startsWith('move') && (a['units'] as string[] | undefined)?.includes('s'))).toBe(true);
  });
});

describe('C9.3 a lost Spotter', () => {
  it('broken: the record goes; a new Spotter only from the start of the owner\'s next MPh (ASOP 3.11A)', () => {
    const { engine, state } = game();
    const s1 = act(engine, designate(engine, state), { type: 'test.tag', id: 's', tags: { broken: true } }).state;
    expect(spotters(s1).records).toEqual([]);
    expect(spotters(s1).lost).toEqual([{ mortar: 'mtr', side: 'ge' }]);
    expect(check(engine, s1, { type: 'spotter.designate', mortar: 'mtr', spotter: 'L' })).toMatch(/next MPh/);
    // Lost in the PFPh: the owner's MPh of this Player Turn follows the loss.
    const mph = until(engine, s1, 'MPh', 'ge');
    expect(spotters(mph).lost).toEqual([{ mortar: 'mtr', side: 'ge', due: true }]);
    expect(check(engine, mph, { type: 'spotter.designate', mortar: 'mtr', spotter: 'L' })).toBeNull();
    const s2 = designate(engine, mph, 'L');
    expect(spotters(s2).records).toEqual([{ mortar: 'mtr', spotter: 'L', side: 'ge' }]);
    expect(spotters(s2).lost).toBeUndefined();
  });

  it('lost in the enemy Player Turn: not in the owner\'s DFPh, only from his next MPh, before any stack moves', () => {
    const { engine, state } = game();
    const ruPfph = until(engine, designate(engine, state), 'PFPh', 'ru');
    const s1 = act(engine, ruPfph, { type: 'test.tag', id: 's', tags: { broken: true } }).state;
    const dfph = until(engine, s1, 'DFPh', 'ru');
    expect(engine.currentDecision(dfph)!.owner).toBe('ge');
    expect(check(engine, dfph, { type: 'spotter.designate', mortar: 'mtr', spotter: 'L' })).toMatch(/next MPh/);
    const mph = until(engine, dfph, 'MPh', 'ge');
    expect(mph.turn).toBe(2);
    expect(check(engine, mph, { type: 'spotter.designate', mortar: 'mtr', spotter: 'L' })).toBeNull();
  });

  it('eliminated: lost the same way; the mortar eliminated: the record is cleared, its Spotter free again', () => {
    const { engine, state } = game();
    const s1 = designate(engine, state);
    const dead = act(engine, s1, { type: 'test.elim', id: 's' });
    expect(spotters(dead.state).lost).toEqual([{ mortar: 'mtr', side: 'ge' }]);
    expect(dead.events.some((e) => e.type === 'asl.spotter.lost')).toBe(true);
    const gone = act(engine, s1, { type: 'test.elim', id: 'mtr' }).state;
    expect(gone.ext['asl.spotters']).toBeUndefined();
  });

  it('a Spotter that leaves its post keeps the designation but cannot spot from two hexes away', () => {
    const { engine, state } = game();
    const s1 = act(engine, designate(engine, state), { type: 'test.teleport', id: 's', hex: 'uK7' }).state;
    expect(spotters(s1).records.length).toBe(1);
    expect(check(engine, s1, shot())).toMatch(/adjacent/);
  });

  it('a Deploying Spotter names the HS that keeps the designation (Q&A to A1.31 & C9.3)', () => {
    const pieces: PieceSpec[] = [
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' },
      { id: 'mtr', def: 'ge.MTR', side: 'ge', heldBy: 'g' },
      { id: 'sq', def: 'ge.467', side: 'ge', hex: 'uK6' },
      { id: 'L', def: 'ge.L91', side: 'ge', hex: 'uK6' },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK10' },
    ];
    const { engine, state } = game({ pieces, dice: [1, 1, 1, 1, 1, 1, 1, 1] });
    const s1 = designate(engine, state, 'sq');
    const rph = until(engine, s1, 'RPh', 'ge');
    const legal = engine.legalActions(rph, 'ge').filter((a) => a.type === 'rally.deploy' && a['unit'] === 'sq');
    expect(legal.some((a) => a['spotterKeep'] === 'second')).toBe(true);
    const r = act(engine, rph, legal.find((a) => a['spotterKeep'] === 'second')!);
    const halves = (r.events.find((e) => e.type === 'asl.deploy')!.payload as { halves: string[] }).halves;
    expect(spotters(r.state).records).toEqual([{ mortar: 'mtr', spotter: halves[1], side: 'ge' }]);
    expect(check(engine, rph, { type: 'rally.deploy', unit: 'g', leader: 'L', spotterKeep: 'second' })).toBeTruthy();
  });
});

describe('C9.31 EX acquisition and C9.3 Opportunity Fire', () => {
  it('acquisition gained by a Spotted shot is lost when the Spotter leaves its Location (C6.5)', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
      const { engine, state } = game({ seed });
      const r = act(engine, designate(engine, state), shot());
      if (r.state.pieces['mtr']?.tags['acq'] === undefined) continue;
      expect(spotters(r.state).records[0]!.acq).toBe(true);
      const moved = act(engine, r.state, { type: 'test.teleport', id: 's', hex: 'uK7' });
      expect(moved.state.pieces['mtr']!.tags['acq']).toBeUndefined();
      expect(moved.events.some((e) => e.type === 'asl.spotter.acqLost')).toBe(true);
      return;
    }
    throw new Error('no seed gave an acquisition');
  });

  it('an Opportunity mortar\'s Spotter takes the Bounding Fire counter; unable to fire in the AFPh, the mortar rolls for breakdown', () => {
    const { engine, state } = game();
    const s1 = act(engine, designate(engine, state), { type: 'fire.opportunity', units: ['g'] }).state;
    expect(s1.pieces['s']!.tags['fire']).toBe('opp');
    // A Spotter able to spot: no breakdown DR.
    const ev1: GameEvent[] = [];
    until(engine, s1, 'RPh', 'ru', ev1);
    expect(ev1.some((e) => e.type === 'asl.spotter.breakdown')).toBe(false);
    // Its Spotter broken and no target in the mortar's own LOS: the breakdown DR.
    const broken = act(engine, s1, { type: 'test.tag', id: 's', tags: { broken: true } }).state;
    const ev2: GameEvent[] = [];
    until(engine, broken, 'RPh', 'ru', ev2);
    expect(ev2.some((e) => e.type === 'asl.spotter.breakdown')).toBe(true);
  });
});

describe('C9.3 hidden information (Q&A [K33] to C9.3)', () => {
  const CONCEALED = PIECES.map((p) => (p.id === 's' ? { ...p, tags: { concealed: true } } : p));
  const HID = [...ASL, ...aslConcealmentModules];

  it('a concealed Spotter\'s designation is not shown to the opponent: his view and stream are as if none were made', () => {
    const { engine, state } = game({ pieces: CONCEALED, modules: HID });
    const r = act(engine, state, { type: 'spotter.designate', mortar: 'mtr', spotter: 's' });
    expect(seatView(engine, r.state, 'ru')).toBe(seatView(engine, state, 'ru'));
    expect(seatStream(engine, state, r.events, 'ru')).toBe('[]');
    expect(r.state.pieces['s']!.tags['concealed']).toBe(true);
  });

  it('a Spotted shot keeps the Spotter\'s "?" and leaves its id out of the opponent\'s shot event', () => {
    const { engine, state } = game({ pieces: CONCEALED, modules: HID });
    const s1 = designate(engine, state);
    const r = act(engine, s1, shot());
    expect(r.state.pieces['s']!.tags['concealed']).toBe(true);
    const stream = seatStream(engine, s1, r.events, 'ru');
    expect(stream).toContain('sk2.ordnance.shot');
    expect(stream).not.toContain('"spotter"');
  });
});

describe('C9.3 Spotters aboard a vehicle (D6.61, D6.62)', () => {
  const aboard = (ce: boolean): PieceSpec[] => [
    ...PIECES.filter((p) => p.id !== 's'),
    { id: 'ht', def: 'ge.spw2511', side: 'ge', hex: 'uK6', tags: ce ? { ce: true } : {} },
    { id: 's', def: 'ge.247', side: 'ge', aboard: 'ht' },
  ];
  it('a CE armored halftrack\'s Passenger may Spot from its vehicle; a BU one\'s may not', () => {
    const ce = game({ pieces: aboard(true) });
    expect(ce.engine.legalActions(ce.state, 'ge').some((a) => a.type === 'spotter.designate' && a['spotter'] === 's')).toBe(true);
    const s = designate(ce.engine, ce.state);
    expect(spotters(s).records.some((r) => r.spotter === 's')).toBe(true);
    const bu = game({ pieces: aboard(false) });
    expect(bu.engine.legalActions(bu.state, 'ge').some((a) => a.type === 'spotter.designate' && a['spotter'] === 's')).toBe(false);
    expect(check(bu.engine, bu.state, { type: 'spotter.designate', mortar: 'mtr', spotter: 's' })).toMatch(/CE/);
  });
});
