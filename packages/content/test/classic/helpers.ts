import type { Action, Engine, GameState, Piece, QueryEnv } from '@asl/engine';
import type { ScenarioDef } from '@asl/rules';
import { newGame } from '../../src';

/** Counter totals of a side's order of battle, units and the SW they carry. */
export function obTotals(sc: ScenarioDef, side: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const f of sc.forces.filter((x) => x.side === side))
    for (const u of f.units) {
      out[u.def] = (out[u.def] ?? 0) + u.count;
      for (const sw of u.withSw ?? []) out[sw] = (out[sw] ?? 0) + u.count;
    }
  return out;
}

export const submit = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { side: d.owner, decisionId: d.id, ...a } as Action).state;
};

/** Plays every setup decision with its first legal placement; `seen` records each decision's owner and its units' forces. */
export function setUp(engine: Engine, state: GameState, seen: { owner: string; forces: number[] }[] = []): GameState {
  let s = state;
  for (let i = 0; i < 40; i++) {
    const d = engine.currentDecision(s);
    if (!d || (d.kind !== 'setup' && d.kind !== 'offboardSetup')) break;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'setup.place' || x.type === 'setup.offboard') ?? legal[0]!;
    const placed = Object.keys((a['placements'] as Record<string, string> | undefined) ?? {});
    seen.push({ owner: d.owner, forces: [...new Set(placed.map((id) => s.pieces[id]?.tags['force'] as number))].filter((x) => x !== undefined).sort((x, y) => x - y) });
    s = submit(engine, s, a);
  }
  return s;
}

/** Plays on, passing every chance and ending every phase, until `pred`. */
export function until(engine: Engine, s0: GameState, pred: (s: GameState) => boolean, max = 1500): GameState {
  let s = s0;
  for (let i = 0; i < max && !pred(s) && !s.result; i++) {
    const d = engine.currentDecision(s);
    if (!d) break;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => /pass|window|skip|decline|none/i.test(a.type)) ?? legal[0];
    if (!pick) break;
    s = submit(engine, s, pick);
  }
  return s;
}

export type P = { id: string; def: string; side: string; hex: string; tags?: Record<string, unknown> };
/** A position on the scenario's own map: these pieces only (the OB taken off), Control and Melee as given. */
export function at(sc: ScenarioDef, pieces: P[], ctl: { hexes?: Record<string, string>; buildings?: Record<string, string> } = {}, melee: string[] = [], ext: Record<string, unknown> = {}): { env: QueryEnv; state: GameState } {
  const g = newGame(sc, 'classic-position');
  const map: Record<string, Piece> = {};
  for (const p of pieces) map[p.id] = { id: p.id, defId: p.def, side: p.side, loc: p.hex === 'exited' ? { kind: 'offboard', edge: 'exited' } : { kind: 'hex', hex: p.hex }, tags: p.tags ?? {} } as Piece;
  const state: GameState = {
    ...g.state,
    pieces: map,
    hexMarkers: { ...g.state.hexMarkers, ...Object.fromEntries(melee.map((h) => [h, { melee: true }])) },
    ext: { ...g.state.ext, 'sk1.control': { hexes: ctl.hexes ?? {}, buildings: ctl.buildings ?? {} }, ...ext },
  };
  return { env: g.engine.env(state), state };
}

/** The hexes where a side's units stand on the map. */
export const hexesOfSide = (s: GameState, side: string) => Object.values(s.pieces).filter((p) => p.side === side && p.loc.kind === 'hex').map((p) => (p.loc as { hex: string }).hex);
