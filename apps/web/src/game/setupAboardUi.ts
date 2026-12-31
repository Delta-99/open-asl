import type { HexId, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import { defOf, isPersonnelDef, pieceLabel, setupAboardIllegal } from '@asl/rules';
import { t } from '../i18n';
import { ruleCite } from './ruleCites';

/*
 * Full ASL setting up aboard a vehicle (ASLRB D6.1, D6.2, D6.3; German Vehicle Note 58) on the setup wheel: each Personnel
 * unit placed in a vehicle's hex gets "Set up in …" (a Passenger) and, for an AFV, "Ride on …" (a Rider), greyed with the
 * engine's reason; the default placement puts a vehicle's Note Passenger aboard.
 */

export type AboardSpec = Record<PieceId, { vehicle: PieceId; rider?: true }>;

/** A setup-wheel entry: its label, hint, whether it is on, and the `aboard` record choosing it gives. */
export interface SetupAboardEntry {
  label: string;
  hint: string;
  active: boolean;
  disabled?: true;
  next: AboardSpec;
}

const name = (env: QueryEnv, p: Piece) => pieceLabel(env, p).replace(/^\S+ /, '');

/** The `aboard` entries still standing: each unit and its vehicle placed in one hex. */
export function aboardField(aboard: AboardSpec, pending: Record<PieceId, string>): AboardSpec {
  return Object.fromEntries(Object.entries(aboard).filter(([u, s]) => pending[u] && pending[u] === pending[s.vehicle]));
}

/** The setup-wheel entries for `side`'s units placed in `hex` with a vehicle of the same setup there. */
export function setupAboardEntries(env: QueryEnv, side: SideId, hex: HexId, todo: Piece[], pending: Record<PieceId, string>, sw: Record<PieceId, PieceId>, aboard: AboardSpec): SetupAboardEntry[] {
  const here = todo.filter((p) => pending[p.id] === hex);
  const vehicles = here.filter((p) => defOf(env, p).kind === 'vehicle');
  const units = here.filter((p) => isPersonnelDef(defOf(env, p)));
  const live = aboardField(aboard, pending);
  const out: SetupAboardEntry[] = [];
  for (const v of vehicles)
    for (const u of units)
      for (const rider of [false, true]) {
        const cur = live[u.id];
        const active = !!cur && cur.vehicle === v.id && !!cur.rider === rider;
        const { [u.id]: _, ...rest } = live;
        const next: AboardSpec = active ? rest : { ...rest, [u.id]: { vehicle: v.id, ...(rider ? { rider: true as const } : {}) } };
        const why = active ? null : setupAboardIllegal(env, side, { type: 'setup.place', placements: pending, sw, aboard: next } as never);
        // A Rider entry on a vehicle that carries no Riders at all is left off rather than greyed.
        if (rider && why && /carries no Riders|outside of an AFV/.test(why)) continue;
        if (!rider && why && /no #PP/.test(why)) continue;
        out.push({
          label: t(rider ? (active ? 'screen.setup.rideOnOn' : 'screen.setup.rideOn') : active ? 'screen.setup.aboardOn' : 'screen.setup.aboard', { unit: name(env, u), vehicle: name(env, v) }),
          hint: why ?? t(active ? 'screen.setup.aboardOffHint' : 'screen.setup.aboardHint', { rule: ruleCite('setupAboard', true) }),
          active,
          ...(why ? { disabled: true as const } : {}),
          next,
        });
      }
  return out;
}

/**
 * The engine's default `aboard` record for a placement (a vehicle's Note Passenger, German Vehicle Note 58), with the
 * placements it moves, around the choices already made (`keep`): a unit the player already put aboard, or a vehicle he
 * already loaded, is left as he chose it; the defaults fill in only the rest.
 */
export function defaultAboard(env: QueryEnv, side: SideId, todo: PieceId[], placements: Record<PieceId, string>, keep: AboardSpec = {}): { placements: Record<PieceId, string>; aboard: AboardSpec } {
  const kept = aboardField(keep, placements);
  const loaded = new Set(Object.values(kept).map((s) => s.vehicle));
  const d = env.query('setup.defaults', { side, todo, placements }, {}) as { placements?: Record<PieceId, string>; aboard?: AboardSpec };
  const add = Object.fromEntries(Object.entries(d.aboard ?? {}).filter(([u, s]) => !kept[u] && !loaded.has(s.vehicle) && !kept[s.vehicle]));
  return { placements: { ...placements, ...Object.fromEntries(Object.keys(add).map((id) => [id, d.placements?.[id] ?? placements[id]!])) }, aboard: { ...kept, ...add } };
}
