import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { moveState } from '../../src/sk1/movement';
import { placeBlaze } from '../../src/asl/fire';
import { driftSources } from '../../src/asl/smokeDrift';
import { acrossSide } from '../../src/common/hexCorners';
import { statics } from '../../src/common/pieces';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A Wreck Blaze (ASLRB B25.14, B25.141, B25.6, B25.63, A24.61): its +2 smoke at once in place of the wreck's +1 Hindrance
 * (+3 with another vehicle or wreck in the hex; Q&A to B25.14 & D9.3, D9.4), none in Heavy Winds; one MF more to enter its
 * Location; a SMOKE source that drifts; a Spreading Fire DR into its own Burnable Location from the Player Turn after it
 * began; removed when its Location becomes a terrain Blaze. Board u.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const TERRAIN: Record<string, HexTerrainSpec> = { uM4: { terrain: 'brush' } };

const testBlaze: RuleModule = {
  id: 'test.wreckBlaze',
  install(r) {
    r.action<Action & { type: 'test.blaze'; loc: string }>({
      type: 'test.blaze',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        placeBlaze(ctx, a.loc, { kindledBy: null, source: 'ssr', since: { turn: 0, attacker: 'ru' } });
      },
    });
  },
};

const scenario = (wind: Record<string, unknown> = { from: 'W', force: 'calm' }) => ({
  firstSide: 'ge',
  sides: [
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
  ],
  month: 8,
  turns: 6,
  ec: 'moderate' as const,
  weather: { wind },
}) as unknown as Partial<ScenarioDef>;

const wreck = (id: string, hex: string, burning: boolean, since = '0:ru'): PieceSpec => ({ id, def: 'ge.pzivf2', side: 'ge', hex, tags: { vca: 0, ca: 0, wreck: true, ...(burning ? { burning: true, burningSince: since } : {}) } });

function game(pieces: PieceSpec[], opts: { dice?: number[]; startPhase?: string; wind?: Record<string, unknown> } = {}) {
  return makeEngine({ board: 'u', terrain: TERRAIN, scenario: scenario(opts.wind), modules: ASL, extra: [testBlaze], pieces, ...(opts.dice ? { dice: opts.dice } : {}), ...(opts.startPhase ? { startPhase: opts.startPhase } : {}) });
}
const SQUADS: PieceSpec[] = [
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' },
  { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK9' },
];
const trace = (engine: Engine, s: GameState, from: string, to: string) => engine.env(s).query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] });
const labels = (t: { parts: { label: string; hex?: string }[] }, hex: string) => t.parts.filter((p) => p.hex === hex).map((p) => p.label);

describe('A burning wreck\'s smoke on the LOS (B25.14, B25.2, A24.2)', () => {
  it('+2 in place of the wreck\'s +1; +3 out of it; +3 with another wreck in the hex; none but the wreck\'s +1 in Heavy Winds', () => {
    const plain = game([...SQUADS, wreck('w', 'uK7', false)]);
    expect(labels(trace(plain.engine, plain.state, 'uK5', 'uK9'), 'uK7')).toEqual(['+1 wreck hindrance']);
    const burning = game([...SQUADS, wreck('w', 'uK7', true)]);
    const t = trace(burning.engine, burning.state, 'uK5', 'uK9');
    expect(labels(t, 'uK7')).toEqual(['+2 burning wreck (smoke)']);
    expect(t.hindrance).toBe(2);
    expect(labels(trace(burning.engine, burning.state, 'uK7', 'uK9'), 'uK7')).toEqual(['+3 firing out of a burning wreck\'s smoke']);
    const two = game([...SQUADS, wreck('w', 'uK7', true), wreck('w2', 'uK7', false)]);
    expect(trace(two.engine, two.state, 'uK5', 'uK9').hindrance).toBe(3);
    const heavy = game([...SQUADS, wreck('w', 'uK7', true)], { wind: { from: 'W', force: 'heavy', dir: 0 } });
    expect(labels(trace(heavy.engine, heavy.state, 'uK5', 'uK9'), 'uK7')).toEqual(['+1 wreck hindrance']);
  });

  it('is an original SMOKE source of +2 for drift (A24.61)', () => {
    const g = game([...SQUADS, wreck('w', 'uK7', true)]);
    expect(driftSources(g.engine.env(g.state))).toContainEqual(expect.objectContaining({ loc: 'uK7', drm: 2 }));
  });
});

describe('Entering a burning wreck\'s Location (B25.141)', () => {
  it('costs one MF more than entering a plain wreck\'s; not in Heavy Winds', () => {
    const cost = (burning: boolean, wind?: Record<string, unknown>) => {
      const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uK6' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uY10' }, wreck('w', 'uK7', burning)], { startPhase: 'MPh', ...(wind ? { wind } : {}) });
      const s = act(engine, state, { type: 'move.start', units: ['g'] }).state;
      const env = engine.env(s);
      return env.query('move.stepCost', { ms: moveState(env)!, to: 'uK7' }, 1);
    };
    expect(cost(true) - cost(false)).toBe(1);
    expect(cost(true, { from: 'W', force: 'heavy', dir: 0 }) - cost(false, { from: 'W', force: 'heavy', dir: 0 })).toBe(0);
  });
});

/** Pass every decision until `phase` (of `attacker`'s Player Turn, if given) has begun. */
function until(engine: Engine, state: GameState, phase: string, attacker?: string): GameState {
  let s = state;
  for (let guard = 0; guard < 400; guard++) {
    if (s.phase === phase && (!attacker || s.attacker === attacker) && engine.currentDecision(s)?.kind === 'phase') return s;
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = ['defPass', 'defRofDecline', 'blaze.stay', 'rout.volBreakDone', 'rout.stay', 'cc.arranged', 'endPhase'].map((x) => legal.find((a) => a.type === x)).find(Boolean) ?? legal.find((a) => a.type === 'cc.declare' && (a['attacks'] as unknown[]).length === 0) ?? legal[0];
    if (!pick) throw new Error(`cannot pass ${d.kind} (${d.owner}) in ${s.phase}`);
    s = engine.submit(s, pick).state;
  }
  throw new Error(`never reached ${phase}`);
}
const endPhase = (engine: Engine, s: GameState) => engine.submit(s, engine.legalActions(s, engine.currentDecision(s)!.owner).find((a) => a.type === 'endPhase')!);
const evs = (res: { events: { type: string; payload: unknown }[] }, type: string) => res.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

describe('Spreading Fire from a burning wreck (B25.6, B25.63)', () => {
  it('at the end of the AFPh a Spreading Fire DR for its own Burnable Location: a Flame on success; none in the Player Turn it began', () => {
    const { engine, state } = game([...SQUADS, wreck('w', 'uM4', true)], { startPhase: 'AFPh', dice: [6, 5] });
    const r = endPhase(engine, state);
    expect(evs(r, 'asl.wreck.spread')[0]).toMatchObject({ wreck: 'w', to: 'uM4', dr: [6, 5], flame: true });
    expect(evs(r, 'asl.fire.flame')[0]).toMatchObject({ loc: 'uM4', source: 'wreck' });
    // A wreck burning since this Player Turn (Game Turn 1, German) makes no DR yet.
    const fresh = game([...SQUADS, wreck('w', 'uM4', true, '1:ge')], { startPhase: 'AFPh', dice: [6, 5] });
    expect(evs(endPhase(fresh.engine, fresh.state), 'asl.wreck.spread')).toHaveLength(0);
    // Nor a wreck on Open Ground (nothing Burnable).
    const open = game([...SQUADS, wreck('w', 'uK7', true)], { startPhase: 'AFPh', dice: [6, 5] });
    expect(evs(endPhase(open.engine, open.state), 'asl.wreck.spread')).toHaveLength(0);
  });

  it('in Bypass it may spread to Burnable Terrain in both hexes it straddles: a DR for each; the next Player Turn it still burns there', () => {
    // The wreck Bypasses uM4 (brush) along its hexside 1; the hex across it is made brush too.
    const probe = game([...SQUADS], { startPhase: 'AFPh' });
    const across = acrossSide(statics(probe.engine.env(probe.state)).map, 'uM4', 1)!;
    const bypass = { ...wreck('w', 'uM4', true), tags: { ...wreck('w', 'uM4', true).tags, vbm: { hex: 'uM4', side: 1, cafp: 1 } } } as unknown as PieceSpec;
    const { engine, state } = makeEngine({ board: 'u', terrain: { ...TERRAIN, [across]: { terrain: 'brush' } }, scenario: scenario(), modules: ASL, extra: [testBlaze], pieces: [...SQUADS, bypass], dice: [6, 5, 2, 2], startPhase: 'AFPh' });
    const r = endPhase(engine, state);
    const spread = evs(r, 'asl.wreck.spread');
    expect(spread.map((e) => e['to'])).toEqual(['uM4', across]);
    expect(spread[0]).toMatchObject({ dr: [6, 5], flame: true });
    expect(spread[1]).toMatchObject({ dr: [2, 2], flame: false });
    // Not in Bypass: its own Location only.
    const plain = makeEngine({ board: 'u', terrain: { ...TERRAIN, [across]: { terrain: 'brush' } }, scenario: scenario(), modules: ASL, extra: [testBlaze], pieces: [...SQUADS, wreck('w', 'uM4', true)], dice: [2, 2, 2, 2], startPhase: 'AFPh' });
    expect(evs(endPhase(plain.engine, plain.state), 'asl.wreck.spread').map((e) => e['to'])).toEqual(['uM4']);
    const s = until(engine, r.state, 'PFPh', 'ru');
    expect(s.pieces['w']!.tags).toMatchObject({ wreck: true, burning: true, vbm: { hex: 'uM4', side: 1 } });
  });

  it('Heavy Winds spread it to its Location automatically', () => {
    const { engine, state } = game([...SQUADS, wreck('w', 'uM4', true)], { startPhase: 'AFPh', wind: { from: 'W', force: 'heavy', dir: 0 } });
    expect(evs(endPhase(engine, state), 'asl.wreck.spread')[0]).toMatchObject({ to: 'uM4', auto: 'heavy', flame: true });
  });

  it('still burns into the next Player Turn; a terrain Blaze in its Location removes it (B25.14)', () => {
    const { engine, state } = game([...SQUADS, wreck('w', 'uM4', true)], { startPhase: 'AFPh', dice: [2, 2] });
    let s = endPhase(engine, state).state;
    s = until(engine, s, 'PFPh', 'ru');
    expect(s.pieces['w']!.tags).toMatchObject({ wreck: true, burning: true });
    const r = act(engine, s, { type: 'test.blaze', loc: 'uM4' });
    expect(evs(r, 'asl.wreck.blazeGone')[0]).toMatchObject({ wreck: 'w', loc: 'uM4' });
    expect(r.state.pieces['w']!.loc.kind).toBe('eliminated');
    // Its vehicular weapons go with it (D10.41): none is left in the Blaze as a SW.
    for (const p of Object.values(s.pieces).filter((q) => q.loc.kind === 'held' && q.loc.by === 'w')) expect(r.state.pieces[p.id]!.loc.kind).toBe('eliminated');
    // No casualty is booked for the wreck's removal.
    expect(evs(r, 'sk1.casualty')).toHaveLength(0);
  });
});
