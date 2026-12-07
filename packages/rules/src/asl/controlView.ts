import type { Ctx, HexId, Piece, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { otherSide, statics } from '../common/pieces';
import { hexOfLoc, isGroundLoc, locKey, locationsOf, parseLoc, type LocId } from '../common/location';
import { CONTROL_UPDATED, nextControl, storedControl, type ControlState, type ControlUpdatedFn } from '../sk1/scenario';
import { isVisibleTo } from '../sk1/known';
import { T2 } from '../sk2/status';
import { T4 } from '../sk4/status';

/*
 * A26.15: "Control of a Location/hex/building by a concealed or HIP armed unit need not be declared until game end";
 * "Dummies can neither gain nor deny Control". Control as declared is Control as the units both sides may see give
 * it: a hidden unit, a unit beneath a "?" and a "?" itself neither gain nor deny it there. It is kept with its own
 * history (`asl.control.declared`), built only from what both seats see, so when it changes tells neither seat
 * anything new.
 *
 * Each seat is shown the true Control of what it holds, and the declared Control of the rest: a side always knows
 * what its own units hold (its hidden and concealed units included), and of the enemy's only what was declared. So a
 * German entering a building with a hidden Russian elsewhere in it reads the building as his (the Russian denial is
 * not declared), and a building a concealed Russian stack takes still reads as it did before. Victory Conditions are
 * judged on the truth (A26.15 "until game end"). A spectator sees the declared Control.
 *
 * Residual (recorded in the concealment brief): a side that took Control with a concealed unit (not declared) and then
 * lost it to a concealed enemy (not declared either) is shown the declared Control, not its own former Control.
 */

const DECLARED = 'asl.control.declared';
const NONE: ControlState = { hexes: {}, buildings: {} };

/** Whether a unit takes part in declared Control: one both sides see, not hidden, not beneath a "?" (A26.15). */
function declaredUnit(env: QueryEnv, p: Piece): boolean {
  if (p.tags[T2.hip] === true || p.tags[T4.concealed] === true) return false;
  const enemy = otherSide(env.state, p.side);
  return !enemy || isVisibleTo(env, p, enemy);
}

/** The building a hex is part of (its `buildingId`), or null. */
function buildingOf(env: QueryEnv, h: HexId): string | null {
  return statics(env).map.hex(h)?.buildingId ?? null;
}

const declaredOf = (env: QueryEnv): ControlState => (env.state.ext[DECLARED] as ControlState | undefined) ?? NONE;

function updateDeclared(ctx: Ctx) {
  const { next, changed } = nextControl(ctx, declaredOf(ctx), (p) => declaredUnit(ctx, p));
  if (changed || ctx.state.ext[DECLARED] === undefined) ctx.emit('asl.control.declared', { state: next });
}

/** The declared Control of a unit's hex, building and Location set to the truth: it has been verified (A26.15). */
function verify(ctx: Ctx, unit: string) {
  const p = ctx.state.pieces[unit];
  if (!p || p.loc.kind !== 'hex') return;
  const truth = storedControl(ctx);
  const declared = declaredOf(ctx);
  const h = p.loc.hex;
  const building = buildingOf(ctx, h);
  const loc = locKey(p.loc);
  const set = <T extends string>(rec: Record<T, SideId> | undefined, k: T | null, v: SideId | undefined): Record<T, SideId> | undefined => {
    if (k === null || rec?.[k] === v) return rec;
    const out = { ...(rec ?? ({} as Record<T, SideId>)) };
    if (v === undefined) delete out[k];
    else out[k] = v;
    return out;
  };
  const next: ControlState = { ...declared, hexes: set(declared.hexes, h, truth.hexes[h])!, buildings: set(declared.buildings, building, building ? truth.buildings[building] : undefined)! };
  const locations = isGroundLoc(loc) ? declared.locations : set(declared.locations, loc, truth.locations?.[loc]);
  if (locations && Object.keys(locations).length) next.locations = locations;
  if (JSON.stringify(next) !== JSON.stringify(declared)) ctx.emit('asl.control.declared', { state: next });
}

/**
 * The declared Control of `locs` set to the truth: they have been verified by a Search (A26.15 "may be verified by
 * Searching, Mopping Up, or physically occupying"). A ground Location verifies its hex; an upper one its own record; a
 * building is verified when every Location of it is among them.
 */
export function verifyLocations(ctx: Ctx, locs: LocId[]) {
  const truth = storedControl(ctx);
  const declared = declaredOf(ctx);
  const map = statics(ctx).map;
  const hexes = { ...declared.hexes };
  const locations = { ...(declared.locations ?? {}) };
  const buildings = { ...declared.buildings };
  const put = <T extends string>(rec: Record<T, SideId>, k: T, v: SideId | undefined) => {
    if (v === undefined) delete rec[k];
    else rec[k] = v;
  };
  const set = new Set(locs);
  for (const loc of locs) {
    if (isGroundLoc(loc)) put(hexes, hexOfLoc(loc), truth.hexes[hexOfLoc(loc)]);
    else if (!parseLoc(loc).sub) put(locations, loc, truth.locations?.[loc]);
  }
  for (const b of new Set(locs.map((l) => map.hex(hexOfLoc(l))?.buildingId).filter((x): x is string => !!x))) {
    const all = [...map.hexes()].filter((h) => h.buildingId === b).flatMap((h) => locationsOf(ctx, h.id).filter((l) => !parseLoc(l).sub));
    if (all.every((l) => set.has(l))) put(buildings, b, truth.buildings[b]);
  }
  const next: ControlState = { ...declared, hexes, buildings, ...(Object.keys(locations).length ? { locations } : {}) };
  if (!Object.keys(locations).length) delete next.locations;
  if (JSON.stringify(next) !== JSON.stringify(declared)) ctx.emit('asl.control.declared', { state: next });
}

/**
 * A building secured by Mopping Up (A12.153 "all its Locations Controlled"; A26.14): `side` Controls the building, the
 * hexes and the upper Locations given, in the truth and as declared (the securing is public). `hexes` leaves out what the
 * rules except (A26.13 EXC Mopping Up: a hex is Controlled without a ground-level MMC in it; A26.11 EXC an armed enemy
 * vehicle in Bypass).
 */
export function secureControl(ctx: Ctx, side: SideId, building: string, hexes: HexId[], upper: LocId[]) {
  const apply = (st: ControlState): ControlState => {
    const next: ControlState = { ...st, hexes: { ...st.hexes }, buildings: { ...st.buildings, [building]: side } };
    for (const h of hexes) next.hexes[h] = side;
    if (upper.length) next.locations = { ...(st.locations ?? {}), ...Object.fromEntries(upper.map((l) => [l, side])) };
    return next;
  };
  const truth = apply(storedControl(ctx));
  if (JSON.stringify(truth) !== JSON.stringify(storedControl(ctx))) ctx.emit('sk1.control', { state: truth });
  const declared = apply(declaredOf(ctx));
  if (JSON.stringify(declared) !== JSON.stringify(declaredOf(ctx))) ctx.emit('asl.control.declared', { state: declared });
}

/** `stored` (the truth) as `viewer` may see it: the truth where it is the viewer's, the declared Control elsewhere. */
export function controlViewOf(env: QueryEnv, stored: ControlState, viewer: SideId | null): ControlState {
  const declared = declaredOf(env);
  if (viewer === null) return declared;
  const pick = <T extends string>(truth: Record<T, SideId> | undefined, decl: Record<T, SideId> | undefined): Record<T, SideId> => {
    const out = {} as Record<T, SideId>;
    for (const k of new Set([...Object.keys(truth ?? {}), ...Object.keys(decl ?? {})]) as Set<T>) {
      const v = truth?.[k] === viewer ? viewer : decl?.[k];
      if (v !== undefined) out[k] = v;
    }
    return out;
  };
  const out: ControlState = { hexes: pick<HexId>(stored.hexes, declared.hexes), buildings: pick(stored.buildings, declared.buildings) };
  const afv = { ...(declared.afv ?? {}) };
  for (const [h, former] of Object.entries(stored.afv ?? {})) if (stored.hexes[h] === viewer) afv[h] = former;
  if (Object.keys(afv).length) out.afv = afv;
  // Upper Locations as recorded (a pillbox's Location is added at reading, `control.adjust`): the declared Control of
  // those the truth records.
  const locations = pick(stored.locations, Object.fromEntries(Object.entries(declared.locations ?? {}).filter(([l]) => l in (stored.locations ?? {}))));
  if (Object.keys(locations).length) out.locations = locations;
  return out;
}

export const aslControlViewModule: RuleModule = {
  id: 'asl.controlView',
  ref: 'ASLRB A26.15',
  summary: 'Control by hidden or concealed units is not declared to the other side until game end; Dummies neither gain nor deny it.',
  requires: ['sk1.scenario'],
  install(r) {
    r.event<{ state: ControlState }>({
      type: 'asl.control.declared',
      apply(d, p) {
        d.ext[DECLARED] = p.state;
      },
    });
    r.procedure<ControlUpdatedFn>(CONTROL_UPDATED, (next) => (ctx) => {
      next?.(ctx);
      updateDeclared(ctx);
    });
    // A unit revealed, or a "?" lost or gained, changes what Control is declared without moving anyone.
    r.on({
      id: 'asl.controlView.tags',
      event: 'piece.tagged',
      handler: (ctx, e) => {
        const { id: piece, tags } = e.payload as { id: string; tags: Record<string, unknown> };
        if (!(T2.hip in tags || T4.concealed in tags)) return;
        updateDeclared(ctx);
        // A unit revealed, or out from beneath its "?", verifies the Control of where it stands (A26.15).
        if (!tags[T2.hip] && !tags[T4.concealed]) verify(ctx, piece);
      },
    });
    r.contribute({ id: 'asl.controlView.view', query: 'control.view', ref: 'ASLRB A26.15', apply: (_v, c, env) => controlViewOf(env, c.stored ?? storedControl(env), c.viewer) });
  },
};
