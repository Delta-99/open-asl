import type { Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import { hexName, mmc, pieceLabel, smc, weaponDropIllegal } from '@asl/rules';
import { humanize } from '../game/describe';

interface Props {
  env: QueryEnv;
  side: SideId;
  units: Piece[];
  weapons: Piece[];
  placements: Record<PieceId, string>;
  assignments: Record<PieceId, PieceId>;
  onAssign(weapon: PieceId, holder: PieceId | null): void;
}

/** Explicit carrier choices also distinguish identical squads sharing a setup hex (#376). */
export function SetupWeaponAssignments({ env, side, units, weapons, placements, assignments, onAssign }: Props) {
  if (!weapons.length) return null;
  const name = (p: Piece, peers: Piece[]) => {
    const same = peers.filter((x) => x.defId === p.defId && x.tags['force'] === p.tags['force']);
    return `${pieceLabel(env, p)}${same.length > 1 ? ` #${same.findIndex((x) => x.id === p.id) + 1}` : ''}`;
  };
  return (
    <div className="setup-weapon-assignments">
      <h4>Weapon assignments</h4>
      <p className="hint">Choose a carrier for each weapon, or return it to the tray. Place the carrier first; the weapon moves with it.</p>
      {weapons.map((w) => {
        const original = w.loc.kind === 'held' ? env.state.pieces[w.loc.by] : undefined;
        const carriers = units.filter((p) => p.side === side && p.tags['force'] === original?.tags['force'] && (mmc(env, p) || smc(env, p)));
        return (
          <label className="row" key={w.id}>
            <span>{name(w, weapons)}</span>
            <select aria-label={`Carrier for ${name(w, weapons)}`} value={assignments[w.id] ?? ''} onChange={(e) => onAssign(w.id, e.target.value || null)}>
              <option value="">In tray</option>
              {carriers.map((p) => {
                const at = placements[p.id];
                const why = !at ? 'Place this unit first' : weaponDropIllegal(env, side, units, placements, assignments, w.id, p.id);
                return <option key={p.id} value={p.id} disabled={!!why}>{name(p, carriers)}{at ? ` — ${hexName(env, at)}` : ''}{why ? ` (${humanize(env, why)})` : ''}</option>;
              })}
            </select>
          </label>
        );
      })}
    </div>
  );
}
