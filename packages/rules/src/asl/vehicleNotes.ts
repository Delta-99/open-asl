import type { Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { hexOf, statics } from '../common/pieces';
import { hexOfLoc, locOf } from '../common/location';
import { setTags } from '../sk1/status';
import { scenarioDate } from '../sk2/ammo';
import { heightOf } from '../sk2/elevation';
import { vehicle } from '../sk3/status';
import { vehicleMgOf } from '../sk3/vehicleMg';

/*
 * Chapter H Vehicle Notes that no other module reads, each by the counter field or Listing letter that carries it, so any
 * vehicle printing the same note follows it. A Listing letter means what its own nationality's Multi-Applicable Vehicle
 * Notes say (German Note O is not Russian Note O), so each is read with the vehicle's nationality.
 *
 * - German Multi-Applicable Vehicle Note K (the PzKpfw VIE, "ML:9" on the counter back, `crewMoralePrinted`): "A Tiger crew was
 *   the creme de la creme of the Panzer force. Therefore, as an inherent crew its morale is 9". The base Morale of the
 *   inherent crew (`vehicle.crewMorale`), which an Armor Leader's Morale still replaces (D3.42). The note's other half, "the
 *   Tiger's printed APCR Depletion number ... is one higher than normal", is already in the printed number (A6²: the C8.1
 *   chart's 88L has A5 in 1942), so nothing is added to it.
 * - German Note O (the StuG IIIG(L) and StuH 42(L)): "The AAMG is remotely controlled; it can fire only while the AFV is BU,
 *   cannot be used by a Rider, and may never fire at an aerial target (or one whose elevation advantage is > the AAMG's range
 *   to it). Otherwise it is treated as a normal AAMG." `vehicle.aamgRemote` turns D1.83's CE requirement into a BU one
 *   wherever the crew mans its AAMG (fire, CC, the CC "no MG" DRM); a hero Rider (A15.23) may not fire it; a target whose
 *   Location is more levels above the firer's than it is hexes away is refused. No aerial target exists in the game.
 * - German Note Q (the same two): "The CMG may not fire outside of the VCA—as signified by "MG:VCA only" being printed on the
 *   counter [`cmgVcaOnly`, `asl/vehicleMgArcs.ts`]. Otherwise, it is treated as a normal CMG, but is available only after
 *   9/44 (RF 1.3)": in a scenario dated before October 1944 the CMG may not fire. A scenario without a dated year keeps it.
 * - Russian Multi-Applicable Vehicle Note J (the T-34/85's "sD6†"): "This AFV may possibly carry smoke dischargers (sD). Use
 *   rule D13 [EXC: they are usable only once per scenario]." The first usage attempt (D13.31: an attempt is the use, placed
 *   or not) spends them for the rest of the scenario (`SD_SPENT`, lasting).
 */

/** Tag on a vehicle whose once-per-scenario smoke dischargers have been used (Russian Vehicle Note J). Lasting. */
export const SD_SPENT = 'sdSpent';

/** Whether vehicle def `d` carries its nationality's Multi-Applicable Vehicle Note `letter`. */
const hasNote = (d: { nationality: string; noteLetters?: string[] } | null | undefined, nationality: string, letter: string): boolean => !!d && d.nationality === nationality && !!d.noteLetters?.includes(letter);

/** Whether vehicle `v`'s AAMG is the remote-controlled one of German Vehicle Note O. */
export const remoteAamg = (env: QueryEnv, v: Piece): boolean => hasNote(vehicle(env, v), 'ge', 'O');

/** Why the CMG of vehicle `v` is not yet fitted at the scenario date (German Vehicle Note Q: "available only after 9/44"), or null. */
export function noteQCmgRefusal(env: QueryEnv, v: Piece): string | null {
  if (!hasNote(vehicle(env, v), 'ge', 'Q')) return null;
  const { year, month } = scenarioDate(env);
  if (year === undefined || year > 1944 || (year === 1944 && month > 9)) return null;
  return 'The CMG is available only after 9/44 (ASLRB German Vehicle Note Q)';
}

/** Why remote AAMG `mg` of `v` may not fire at a target `levels` above it `range` hexes away (German Vehicle Note O), or null. */
function noteOHeightRefusal(env: QueryEnv, v: Piece, target: string): string | null {
  const from = locOf(env.state, v);
  const at = hexOf(env.state, v);
  if (!from || !at) return null;
  const advantage = heightOf(env, target) - heightOf(env, from);
  const range = statics(env).map.distance(at, hexOfLoc(target));
  return advantage > range ? `The remote-controlled AAMG may not fire at a target whose elevation advantage (${advantage}) is greater than its range (${range}) (ASLRB German Vehicle Note O)` : null;
}

export const aslVehicleNotesModule: RuleModule = {
  id: 'asl.vehicleNotes',
  ref: 'ASLRB Chapter H: German Multi-Applicable Vehicle Notes K, O, Q; Russian Note J',
  summary: 'Chapter H Vehicle Notes: the Tiger crew\'s Morale 9, a remote-controlled AAMG fired only BU, a CMG fitted only after 9/44, smoke dischargers used once per scenario.',
  // No `requires`: it is one of the full ASL core modules, which a ruleset without SK3 vehicles (an infantry-only test
  // bed) also installs; it only answers queries and events the vehicle modules ask and emit.
  install(r) {
    // Note K: the inherent crew's Morale as printed ("ML:9"); an Armor Leader's still replaces it (D3.42).
    r.contribute({
      id: 'asl.vehicleNotes.mlPrinted',
      query: 'vehicle.crewMorale',
      ref: 'German Vehicle Note K',
      layer: 0,
      apply(v, { vehicle: id }, env) {
        const p = env.state.pieces[id];
        return (p && vehicle(env, p)?.crewMoralePrinted) || v;
      },
    });

    // Note O: fired only while BU; not by a Rider; not at a target higher above it than it is far.
    r.contribute({ id: 'asl.vehicleNotes.aamgRemote', query: 'vehicle.aamgRemote', ref: 'German Vehicle Note O', apply: (v, { vehicle: id }, env) => v || (!!env.state.pieces[id] && remoteAamg(env, env.state.pieces[id]!)) });
    // Note Q: no CMG before 10/44; Note O: only the crew fires the remote AAMG.
    r.contribute({
      id: 'asl.vehicleNotes.firer',
      query: 'vehicle.mgFirerIllegal',
      ref: 'German Vehicle Notes O, Q',
      layer: 150,
      apply(v, { vehicle: id, firer, mg }, env) {
        if (v) return v;
        const p = env.state.pieces[id];
        const kind = vehicleMgOf(env, mg)?.kind;
        if (!p || !kind) return null;
        if (kind === 'cmg') return noteQCmgRefusal(env, p);
        if (kind === 'aamg' && firer !== id && remoteAamg(env, p)) return 'The remote-controlled AAMG is fired by its crew only, never by a Rider (ASLRB German Vehicle Note O)';
        return null;
      },
    });
    r.contribute({
      id: 'asl.vehicleNotes.aamgHeight',
      query: 'fire.illegal',
      ref: 'German Vehicle Note O',
      apply(v, { decl }, env) {
        if (v) return v;
        for (const id of decl.sw) {
          const mg = vehicleMgOf(env, id);
          const p = mg?.kind === 'aamg' ? env.state.pieces[mg.vehicle] : undefined;
          if (!p || !remoteAamg(env, p)) continue;
          const why = noteOHeightRefusal(env, p, decl.target);
          if (why) return why;
        }
        return null;
      },
    });

    // Russian Note J: the smoke dischargers once per scenario.
    r.contribute({
      id: 'asl.vehicleNotes.sdOnce',
      query: 'vehicle.smokeIllegal',
      ref: 'Russian Vehicle Note J',
      apply: (v, { vehicle: id }, env) => v ?? (env.state.pieces[id]?.tags[SD_SPENT] === true ? 'Its smoke dischargers are usable only once per scenario, and have been used (ASLRB Russian Vehicle Note J)' : null),
    });
    r.on<{ vehicle: PieceId; kind: string }>({
      id: 'asl.vehicleNotes.sdSpent',
      event: 'sk3.vehicle.smoke',
      handler(ctx, ev) {
        const p = ctx.state.pieces[ev.payload.vehicle];
        if (!p || ev.payload.kind !== 'sD' || p.tags[SD_SPENT] === true || !hasNote(vehicle(ctx, p), 'ru', 'J')) return;
        setTags(ctx, p.id, { [SD_SPENT]: true });
      },
    });
  },
};
