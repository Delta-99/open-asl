import type { Location, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { locOf } from '../common/location';
import { personnelAt } from '../common/pieces';
import { stackCap } from '../sk1/movement';
import { mmc, pieceOf, smc, squadEquivalents } from '../sk1/status';
import { entrenchmentRoom } from './entrenchments';
import { createsNoLeader } from './fieldPromotion';

/**
 * ASLRB A18.2: when more than one type of MMC made the CC attack that created a leader, "the MMC with the highest
 * BPV involved is used to determine any Leader Creation drm". The SK text (SK1/SK4 5.3) says "use the best one", which
 * the SK rules read as the best Morale (`promotionBase` in `sk1/closeCombat.ts`), so this is ASL-only.
 *
 * A unit with no BPV on its counter def (none in the National Capabilities Chart) never outranks one with a BPV; when
 * no unit has one, or several share the highest, the SK choice stands among them (best Morale, then the first).
 *
 * A18.12: the created leader "must add his leadership to the Original 2 CC DR that created him (even if the modifier is
 * a +1)". The shared CC leadership takes only a negative DRM (the SK reading), so a positive one is added here.
 */
/**
 * Where a created leader goes (ASLRB A18.1: he is created with the unit): the creating unit's Location, its level or
 * pillbox included, and beneath its entrenchment while there is room. A pillbox "can never be overstacked" (A5.6,
 * B30.111): a leader who would overstack it is not created (Q&A to A5.5: "The SMC is not created"). Beneath a full
 * entrenchment he is created outside it, in the Location (B27.12: "Any overstacking in the hex occurs outside of the
 * foxhole counter").
 */
function createdLeaderAt(env: QueryEnv, unit: PieceId): { loc: Location } | { why: string } | null {
  const p = env.state.pieces[unit];
  if (!p || p.loc.kind !== 'hex') return null;
  const loc = locOf(env.state, p)!;
  const cap = stackCap(env, loc, p.side);
  if (cap) {
    const here = personnelAt(env, loc, p.side);
    const smcs = here.filter((x) => !!smc(env, x)).length + 1;
    if (smcs > cap.smc || squadEquivalents(env, here) + 0.5 * Math.floor(smcs / 5) > cap.se) return { why: `the new leader would overstack ${cap.note ?? 'the Location'} (ASLRB A5.6)` };
  }
  const { pos, ...at } = p.loc;
  const room = pos?.ent ? entrenchmentRoom(env, p.loc.hex, p.side) : null;
  return { loc: room && room.smc >= 1 ? { ...at, pos: { ent: pos!.ent! } } : at };
}

/**
 * A unit's current Morale Level as it was when it made a DR while `broken` (or not): the `unit.morale` query now, its
 * printed side swapped for the other where the unit has since rallied (the Original 2 of a Self-Rally) or broken.
 */
export function moraleAt(env: QueryEnv, unit: PieceId, broken: boolean): number | null {
  const p = env.state.pieces[unit];
  if (!p) return null;
  const d = mmc(env, p) ?? smc(env, p);
  if (!d) return null;
  const now = env.query('unit.morale', { unit }, 0);
  const isBrokenNow = p.tags['broken'] === true;
  if (isBrokenNow === broken) return now;
  return Math.min(10, now + (broken ? d.brokenMorale - d.morale : d.morale - d.brokenMorale));
}

export const aslLeaderCreationModule: RuleModule = {
  id: 'asl.leaderCreation',
  ref: 'ASLRB A18.1, A18.2, A18.12, A5.6',
  summary: 'Leader Creation in CC is based on the attacking MMC with the highest BPV; the created leader\'s +1 applies to the DR that created him.',
  requires: ['sk1.cc'],
  install(r) {
    r.contribute({
      id: 'asl.leaderCreation.location',
      query: 'rally.createdLeaderAt',
      ref: 'ASLRB A18.1, A5.6, B30.111, B27.12',
      apply: (v, { unit }, env) => createdLeaderAt(env, unit) ?? v,
    });
    // A18.2: the drm list reads "the Morale Level of the unit at the time of the Original 2 DR": its current Level (the
    // broken side when it was broken, Fanatic +1, Encircled -1), not the printed one; and "-1 Base unit had Morale Level
    // ≥ 8" (the EX: "+1 for having a Morale Level of 6").
    r.contribute({
      id: 'asl.leaderCreation.morale',
      query: 'leaderCreation.morale',
      ref: 'ASLRB A18.2',
      apply: (v, { unit, broken }, env) => moraleAt(env, unit, broken) ?? v,
    });
    r.contribute({
      id: 'asl.leaderCreation.morale8',
      query: 'leaderCreation.drm',
      ref: 'ASLRB A18.2',
      label: '-1 Morale Level ≥ 8',
      when: ({ morale }) => morale >= 8,
      apply: (v) => v - 1,
    });
    r.contribute({
      id: 'asl.leaderCreation.plusOne',
      query: 'cc.createdLeaderDrm',
      ref: 'ASLRB A18.12',
      apply(v, { leader, mmc: unit }, env) {
        const l = env.query('unit.leadership', { unit: leader, for: unit }, smc(env, pieceOf(env, leader))?.leadership ?? 0);
        return l > 0 ? v + l : v;
      },
    });
    r.contribute({
      id: 'asl.leaderCreation.highestBpv',
      query: 'cc.promotionBase',
      ref: 'ASLRB A18.2',
      apply: (v, { units: all }, env) => {
        // No leader is created from a Japanese or Finnish MMC (the table is NA to them): the others only.
        const units = all.filter((id) => !createsNoLeader(env, id));
        if (v && createsNoLeader(env, v)) v = null;
        if (units.length === 0) return null;
        const bpv = (id: string) => mmc(env, pieceOf(env, id))?.bpv ?? -1;
        const top = Math.max(...units.map(bpv));
        if (top < 0 || (v && bpv(v) === top)) return v ?? [...units].sort((a, b) => mmc(env, pieceOf(env, b))!.morale - mmc(env, pieceOf(env, a))!.morale)[0]!;
        const tied = units.filter((id) => bpv(id) === top);
        return [...tied].sort((a, b) => mmc(env, pieceOf(env, b))!.morale - mmc(env, pieceOf(env, a))!.morale)[0] ?? v;
      },
    });
  },
};
