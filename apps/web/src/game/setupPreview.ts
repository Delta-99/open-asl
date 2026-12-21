import type { HexId, Piece, PieceId, QueryEnv } from '@asl/engine';
import { mmc, placementHexes } from '@asl/rules';

/**
 * Draft privacy must survive temporary assignments. If a Gun can set up HIP with a crew
 * of its group anywhere in the setup area, withhold both until confirmation (SK4 6.3–6.4).
 */
export function privateGunCounters(env: QueryEnv, units: Piece[], guns: Piece[]) {
  const hidden = new Set<PieceId>();
  if (!guns.length) return hidden;
  const crews = units.filter((p) => mmc(env, p)?.kind === 'crew');
  for (const gun of guns) {
    if (gun.loc.kind !== 'held') continue;
    const force = env.state.pieces[gun.loc.by]!.tags['force'];
    for (const crew of crews) {
      if (crew.tags['force'] !== force) continue;
      if (!placementHexes(env, crew).some((hex) => env.query('hip.allowed', { gun: gun.id, hex, holder: crew.id }, false))) continue;
      hidden.add(gun.id);
      hidden.add(crew.id);
    }
  }
  return hidden;
}

/** A visible weapon's hex would also disclose the position of its hidden carrier. */
export function visibleSetupPlacements(placed: Record<PieceId, HexId>, assigned: Record<PieceId, PieceId>, hidden: ReadonlySet<PieceId>) {
  return Object.fromEntries(Object.entries(placed).filter(([id]) => !hidden.has(id) && !hidden.has(assigned[id] ?? id)));
}

/** Update only the redacted board copy. The scenario's initial carriers are placeholders until setup is confirmed. */
export function previewTheirWeapons(
  pieces: Record<PieceId, Piece>,
  weapons: Piece[],
  units: Record<PieceId, HexId>,
  placements: Record<PieceId, HexId>,
) {
  for (const { id } of weapons) {
    const weapon = pieces[id];
    if (!weapon) continue;
    const hex = placements[id];
    const carriers = hex ? Object.keys(units).filter((unit) => units[unit] === hex && pieces[unit]) : [];
    // Drafts share only hexes. In a stack, show the weapon at the location without guessing who holds it.
    const loc: Piece['loc'] = !carriers.length
      ? { kind: 'offboard', edge: 'setup' }
      : carriers.length === 1
        ? { kind: 'held', by: carriers[0]! }
        : pieces[carriers[0]!]!.loc;
    pieces[id] = { ...weapon, loc };
  }
}
