import type { HexId, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import { gun, gunBuildingIllegal, hexOfLoc, mmc, placementIllegal, weaponDropIllegal } from '@asl/rules';

type Assignments = Record<PieceId, PieceId>;

/** A Gun needs an MMC at setup (SK4 1.2.6). Check before offering a carrier, not just at confirmation. */
export function setupWeaponIllegal(env: QueryEnv, side: SideId, units: Piece[], placed: Record<PieceId, HexId>, assigned: Assignments, sw: PieceId, holder: PieceId) {
  const weapon = env.state.pieces[sw]!;
  if (gun(env, weapon)) {
    if (!mmc(env, env.state.pieces[holder]!)) return 'Only a MMC may possess a Gun';
    const location = placed[holder];
    const why = location && gunBuildingIllegal(env, weapon, location);
    if (why) return why;
  }
  return weaponDropIllegal(env, side, units, placed, assigned, sw, holder);
}

/** Prefer crews for Guns and MMCs for SW, even over a selected lower-priority unit. */
function carrierOrder(env: QueryEnv, sw: PieceId, assigned: Assignments, selected?: ReadonlySet<PieceId>) {
  const isGun = !!gun(env, env.state.pieces[sw]!);
  const rank = (p: Piece) => {
    const unit = mmc(env, p);
    const priority = !unit ? 2 : isGun && unit.kind !== 'crew' ? 1 : 0;
    return 2 * priority + (selected?.has(p.id) ? 0 : 1);
  };
  const load = (p: Piece) => Object.values(assigned).filter((id) => id === p.id).length;
  return (a: Piece, b: Piece) => rank(a) - rank(b) || load(a) - load(b);
}

/** A card's original crew is a convenience for two unplaced counters only. */
export function setupGunPairs(env: QueryEnv, weapons: Piece[], placed: Record<PieceId, HexId>, assigned: Assignments) {
  const pairs: Assignments = {};
  for (const w of weapons) {
    if (!gun(env, w)) continue;
    const original = w.loc.kind === 'held' ? w.loc.by : undefined;
    const holder = assigned[w.id] ?? (original && !placed[original] ? original : undefined);
    if (holder && mmc(env, env.state.pieces[holder]!)?.kind === 'crew') pairs[w.id] = holder;
  }
  return pairs;
}

/** Use draft Locations, including building levels, and the same validation as the carrier dropdown. */
export function setupRecipients(env: QueryEnv, side: SideId, units: Piece[], placed: Record<PieceId, HexId>, assigned: Assignments, sw: PieceId) {
  const from = assigned[sw];
  if (!from || !placed[from]) return [];
  return units.filter((p) => p.id !== from && placed[p.id] === placed[from] &&
    !setupWeaponIllegal(env, side, units, placed, assigned, sw, p.id))
    .sort(carrierOrder(env, sw, assigned));
}

/** Adding a unit includes its weapons. Removing it leaves each weapon independently checked. */
export function toggleSetupPiece(current: ReadonlySet<PieceId>, id: PieceId, assigned: Assignments, pairs: Assignments = {}) {
  const next = new Set(current);
  if (!next.delete(id)) {
    next.add(id);
    const unit = pairs[id] ?? id;
    next.add(unit);
    for (const [sw, holder] of Object.entries(assigned)) if (holder === unit) next.add(sw);
    for (const [sw, crew] of Object.entries(pairs)) if (crew === unit) next.add(sw);
  }
  return next;
}

interface Draft {
  env: QueryEnv;
  side: SideId;
  units: Piece[];
  weapons: Piece[];
  placed: Record<PieceId, HexId>;
  assigned: Assignments;
}

/** Preview and commit use the same complete draft. Never publish a partial group move. */
export function planSetupMove({ env, side, units, weapons, placed, assigned }: Draft, selection: ReadonlySet<PieceId>, destination: HexId) {
  const next = { ...placed };
  const carriers = { ...assigned };
  for (const unit of units) if (selection.has(unit.id)) next[unit.id] = destination;

  // Remove pending handoffs before testing any recipient. Their old carriers may have moved.
  const pairs = setupGunPairs(env, weapons, placed, assigned);
  const moving = new Map<PieceId, HexId>();
  for (const { id } of weapons) {
    const holder = assigned[id] ?? pairs[id];
    if (selection.has(id)) {
      if (holder && selection.has(holder)) {
        carriers[id] = holder;
        continue;
      }
      moving.set(id, destination);
    } else if (assigned[id] && holder && selection.has(holder) && placed[holder] !== destination) {
      moving.set(id, placed[holder]!);
    } else continue;
    delete carriers[id];
  }
  for (const w of weapons) {
    const holder = carriers[w.id];
    if (!holder || !selection.has(holder) || !gun(env, w)) continue;
    if (!mmc(env, env.state.pieces[holder]!)) return { missing: w.id, at: destination };
    const why = gunBuildingIllegal(env, w, destination);
    if (why) return { error: why };
  }
  const where = Object.fromEntries(weapons.map((w) => [w.id, '-']));
  const error = placementIllegal(env, side, units, next, true, { ...where, ...carriers });
  if (error) return { error };

  for (const [sw, at] of moving) {
    // Clicking a map hex can give a weapon to a unit upstairs. A weapon left behind
    // must stay at its original Location, including its level.
    const candidates = units.filter((p) => next[p.id] && (selection.has(sw) && at === hexOfLoc(at)
      ? hexOfLoc(next[p.id]!) === at : next[p.id] === at));
    candidates.sort(carrierOrder(env, sw, carriers, selection));
    const recipient = candidates.find((p) => !setupWeaponIllegal(env, side, units, next, carriers, sw, p.id));
    if (!recipient) return { missing: sw, at };
    carriers[sw] = recipient.id;
  }
  return { placements: next, assignments: carriers };
}
