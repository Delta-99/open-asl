import { cubeNeighbors, type Ctx, type Piece, type PieceId, type QueryEnv, type RuleModule } from '@asl/engine';
import { byId, statics } from '../common/pieces';
import { hexOfLoc, levelOfLoc, locOf, type LocId } from '../common/location';
import { FP, isSwMg, type FireDeclaration, type ResolveFireFn } from '../sk1/fire';
import { isPinned, pieceOf, setTags, weapon } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { inCoveredArc, spineDirections } from '../sk2/arc';

/*
 * Field of Fire (ASLRB A9.21; A8.15, A7.81, A4.63, A9.5; the A9.2 EX): "if a SW MMG/HMG in a woods/rubble/building hex fires
 * and is entitled to another shot, it may continue to fire during that phase only inside the CA of the prior shot (which,
 * unlike the CA of a Gun [C3.2], includes the MG's own Location regardless of the hexside [if any] crossed by the target unit
 * entering that Location)". "The restricted-CA principles of 9.21 also apply to SW of the INF, RCL and 20L ATR types": in the
 * counter set the Japanese 20mm ATR (the one ATR with a ROF; INF and RCL are Guns with a CA of their own).
 * - The arc (the `mgCa` tag on the weapon: a hexspine 0-5, or 'up'/'down' after a shot up or down a stairwell of its own hex)
 *   is set by its shot whenever it may fire again that phase (its ROF kept, or Subsequent First Fire/FPF still open, the A9.2
 *   EX): it is simply set by every such shot, a weapon that cannot fire again having no use for it. The firer chooses an arc
 *   that contains the target (`FireDeclaration.mgCa`; Q&A [K33] to A9.21: firing into its own Location he picks it); by
 *   default the arc centred nearest the target.
 * - While it is set: no shot outside it but at the MG's own Location; after a stairwell shot only the same way up or down
 *   (other than its own Location). This bars a Snap Shot whose hex entered is outside it (A8.15; Q&A [K33-ARE]), a shot at a
 *   Dashing unit that needs a change (A4.63), a spray unless both Locations are in it (A9.5), and leaves the squad's own SFF
 *   free (official Q&A [An97] to A8.3 & A9.21).
 * - It lasts the phase: off as the phase ends, except that one whose operator is pinned at the end of the PFPh/MPh keeps it to
 *   the end of the DFPh ("a SW MMG/HMG with a fixed CA, and whose operator was pinned in the PFPh/MPh, retains that fixed CA
 *   until the end of the DFPh"); a pinned unit may not change it (A7.81). In the DFPh it is free again otherwise (Q&A [K33]).
 */

export const MG_CA_TAG = 'mgCa';
const DIRS = cubeNeighbors({ q: 0, r: 0, s: 0 });
export type MgCa = number | 'up' | 'down';

/** Whether weapon `id` is held to a Field of Fire where it stands (A9.21): a SW MMG/HMG or the 20L ATR in a woods/rubble/building hex. */
export function fieldOfFireWeapon(env: QueryEnv, id: PieceId): boolean {
  const p = env.state.pieces[id];
  if (!p || p.loc.kind !== 'held') return false;
  const d = weapon(env, p);
  if (!d || d.kind !== 'sw') return false;
  const kind = (isSwMg(env, id) && (d.type === 'MMG' || d.type === 'HMG')) || (d.type === 'ATR' && !!d.rof);
  if (!kind) return false;
  const loc = locOf(env.state, p);
  if (!loc) return false;
  const t = terrainOf(env, loc);
  return !!t.routShelter || t.id.startsWith('rubble') || t.id.startsWith('building');
}

/** The weapon's fixed arc this phase, or undefined. */
export const mgCaOf = (p: Piece | undefined): MgCa | undefined => p?.tags[MG_CA_TAG] as MgCa | undefined;

/** Whether Location `target` lies in arc `ca` of a weapon in Location `from` (A9.21: its own Location always). */
export function inMgCa(env: QueryEnv, from: LocId, ca: MgCa, target: LocId): boolean {
  if (target === from) return true;
  const fh = hexOfLoc(from);
  const th = hexOfLoc(target);
  if (ca === 'up' || ca === 'down') return th === fh && (ca === 'up' ? levelOfLoc(target) > levelOfLoc(from) : levelOfLoc(target) < levelOfLoc(from));
  const map = statics(env).map;
  return inCoveredArc(map.hex(fh)!.cube, ca, map.hex(th)!.cube);
}

/** The arcs that contain `target` from `from`, the one centred nearest it first (or both ways along a stairwell). */
export function arcsFor(env: QueryEnv, from: LocId, target: LocId): MgCa[] {
  const fh = hexOfLoc(from);
  const th = hexOfLoc(target);
  if (fh === th && target !== from) return [levelOfLoc(target) > levelOfLoc(from) ? 'up' : 'down'];
  const map = statics(env).map;
  const a = map.hex(fh)!.cube;
  const b = map.hex(th)!.cube;
  if (fh === th) return [0, 1, 2, 3, 4, 5];
  const centred = (s: number) => {
    // Offset of the target from the arc's centre line: the difference of its two hexrow components (`inCoveredArc`).
    const [i, j] = spineDirections(s);
    const da = DIRS[i]!;
    const db = DIRS[j]!;
    const dq = b.q - a.q;
    const dr = b.r - a.r;
    const det = da.q * db.r - db.q * da.r;
    const x = (dq * db.r - dr * db.q) / det;
    const y = (da.q * dr - da.r * dq) / det;
    return Math.abs(x - y);
  };
  return [0, 1, 2, 3, 4, 5].filter((s) => inCoveredArc(a, s, b)).sort((x, y) => centred(x) - centred(y) || x - y);
}

/** Why `decl` breaks a weapon's fixed arc or names an arc that misses its target, or null (A9.21). */
export function fieldOfFireIllegal(env: QueryEnv, decl: FireDeclaration): string | null {
  const targets = [decl.target, ...(decl.spray !== undefined ? [decl.spray] : [])];
  for (const id of decl.sw) {
    const p = env.state.pieces[id];
    if (!p) continue;
    const from = locOf(env.state, p);
    if (!from) continue;
    const ca = mgCaOf(p);
    if (ca !== undefined) {
      const out = targets.find((t) => !inMgCa(env, from, ca, t));
      if (out) return `${id} is held to the Covered Arc of its earlier shot this phase: ${out} lies outside it (ASLRB A9.21)`;
    }
    const chosen = decl.mgCa?.[id];
    if (chosen !== undefined) {
      if (!fieldOfFireWeapon(env, id)) return `${id} has no Field of Fire to choose (ASLRB A9.21)`;
      if (ca !== undefined && chosen !== ca) return `${id} keeps the Covered Arc it has (ASLRB A9.21${p.loc.kind === 'held' && isPinned(pieceOf(env, p.loc.by)) ? ', A7.81' : ''})`;
      const miss = targets.find((t) => !inMgCa(env, from, chosen, t));
      if (miss) return `That Covered Arc does not contain ${miss} (ASLRB A9.21)`;
    }
  }
  return null;
}

/** After a shot: fix the arc of each weapon held to a Field of Fire (A9.21). */
function fixArcs(ctx: Ctx, decl: FireDeclaration) {
  for (const id of [...decl.sw].sort()) {
    const p = ctx.state.pieces[id];
    if (!p || p.loc.kind !== 'held' || mgCaOf(p) !== undefined || !fieldOfFireWeapon(ctx, id)) continue;
    const from = locOf(ctx.state, p)!;
    const ca = decl.mgCa?.[id] ?? arcsFor(ctx, from, decl.target)[0];
    if (ca !== undefined) setTags(ctx, id, { [MG_CA_TAG]: ca });
  }
}

export const aslFieldOfFireModule: RuleModule = {
  id: 'asl.fieldOfFire',
  ref: 'ASLRB A9.21, A8.15, A7.81, A4.63, A9.5',
  summary: 'A MMG/HMG (or the 20L ATR) in woods, rubble or a building keeps to the Covered Arc of its shot for the rest of the phase.',
  requires: ['sk1.fire'],
  install(r) {
    r.contribute({ id: 'asl.fieldOfFire.illegal', query: 'fire.illegal', layer: 50, ref: 'ASLRB A9.21', apply: (v, { decl }, env) => v ?? fieldOfFireIllegal(env, decl) });
    r.procedure<ResolveFireFn>(FP.resolve, (next) => (ctx, decl, mode, opts) => {
      const out = next!(ctx, decl, mode, opts);
      fixArcs(ctx, decl);
      return out;
    });
    r.on<{ phase: string }>({
      id: 'asl.fieldOfFire.clear',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        const keep = ev.payload.phase === 'PFPh' || ev.payload.phase === 'MPh';
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[MG_CA_TAG] !== undefined).sort(byId)) {
          const holder = p.loc.kind === 'held' ? ctx.state.pieces[p.loc.by] : undefined;
          if (keep && holder && isPinned(holder)) continue;
          setTags(ctx, p.id, { [MG_CA_TAG]: null });
        }
      },
    });
  },
};
