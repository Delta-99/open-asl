import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, hexOf, statics } from '../common/pieces';
import { locOf } from '../common/location';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import { T, inMelee, isBroken, mmc, pieceOf, setTags, sideNationalities } from '../sk1/status';
import { T3, isAbandoned, isWreck, vehicle } from '../sk3/status';
import { isBerserk } from './heatOfBattle';
import { WRECK_BURNING_TAG } from './mgVehicles';
import { isPrisoner, isUnarmedDef, rearm } from './prisoners';
import { CARRIED_MALF } from './inherentSw';
import { CARRIED_REMOVED, type RemovableKey, carriedAt, carriedGone, swDefFor } from './removal';
import { type VehicleWeaponKey, isWeaponDisabled, markDisabled, vehicleMgPiece } from './vehicleDisabled';

/*
 * Scrounging (ASLRB D10.5-D10.52; closes A20.552's wrecks).
 *
 * - D10.5: "Any non-berserk, unbroken Infantry MMC not in Melee may attempt to salvage a functioning SW from a non-burning
 *   wreck or abandoned vehicle, provided that wreck/vehicle has not already been scrounged or marked with a Disabled
 *   counter" (Q&A D10.5: a Disabled counter blocks only its own weapon). "A unit in the same hex ... during its own RPh":
 *   `rally.scrounge` {unit, vehicle, rearm?}, its one RPh action (Q&A A9.72 & D10.5: no Repair and Scrounge in one RPh).
 *   "Regardless of the outcome, it and any SW it salvages are TI for the balance of that Player Turn."
 * - "a 1-3 dr (∆)": no leadership modifier; "the dr also doubles as the number of SW that may be scrounged (selected
 *   randomly) if more than one exists": a Random Selection dr for each, the lowest taken.
 * - "An AFV carried inherent small arms capable of rearming any unarmed unit of up to HS size": on a success against an
 *   AFV, one Unarmed unit in the hex (the scrounger, or the one the player names) is rearmed (A20.551); an Unarmed squad
 *   becomes an armed HS and a still Unarmed HS.
 * - "Regardless of the outcome, place a 'Scrounged' counter ... cannot be scrounged again and all its scroungeable weapons
 *   are Disabled": the lasting tag `scrounged`, and `markDisabled` on each.
 * - D10.51: "Only BMG/AAMG/SW carried by the vehicle as per Vehicle Listing Notes may be recovered by scrounging": a BMG
 *   (not Fixed Mount) and an AAMG; an ATR MA, which British Vehicle Note Q says "may be Scrounged/Removed" (the Carrier B's
 *   BATR): it becomes an ATR counter of the vehicle's nationality; and the inherent SW its Vehicle Note has it carry
 *   (`carried`: U.S. Note Z's BAZ and German Note 65's ATR/PSK, "or Scrounged (D10.5)"; the Carrier C's PIAT, British Note
 *   64; the 3-in. mortar Carrier's mortar, British Note 67, "always scrounged in its dm form", D10.52), the counter a
 *   Removal would make of it, while it is aboard (not Removed) and functioning (not `CARRIED_MALF`). Scrounged, it is gone
 *   from the vehicle as a Removed one is (`CARRIED_REMOVED`). The EXC "CMG that may be repositioned as AAMG may be
 *   Scrounged" has no vehicle in the counter set (German Note b, Italian I, French A, Allied Minor E, Axis Minor A, Finnish
 *   16), nor has a mortar MA.
 * - D10.52: "A scrounged MG is represented by a LMG counter of that wreck/vehicle's nationality ... (U.S. LMG are
 *   represented by British LMG counters without captured weapon use penalties)": `noCapturedPenalty` names the
 *   nationality that uses it as its own.
 * - Q&A D5.41: the crew abandoning its vehicle may scrounge it "Immediately", with the dr but no TI (`scroungeNow`).
 */

export const SCROUNGED = 'scrounged';
export const NO_CAPTURED_PENALTY = 'noCapturedPenalty';
export const SCROUNGE_VEHICLE_EVENT = 'asl.scrounge.vehicle';
export interface ScroungeVehicleEvent {
  unit: PieceId;
  vehicle: PieceId;
  dr: number;
  /** The new SW pieces. */
  taken: PieceId[];
  rearmed?: PieceId;
}
export type ScroungeAction = Action & { type: 'rally.scrounge'; unit: PieceId; vehicle: PieceId; rearm?: PieceId };

// A secondary AAMG (U.S. Multi-Applicable Vehicle Note I) is an AAMG of its own (D10.51).
const SCROUNGEABLE: VehicleWeaponKey[] = ['BMG', 'AAMG', 'AAMG2', 'MA'];

/** The inherent SW vehicle `v` carries per its Vehicle Note that may be scrounged (D10.51): aboard and functioning. */
function carriedScroungeable(env: QueryEnv, v: Piece): string | null {
  const d = vehicle(env, v);
  const kind = d ? carriedAt(env, d) : null;
  if (!kind || carriedGone(v).includes(kind)) return null;
  return v.tags[CARRIED_MALF] !== undefined ? null : kind;
}

/** The weapons of vehicle `v` that may still be scrounged (D10.5, D10.51): functioning, no Disabled counter. */
export function scroungeableWeapons(env: QueryEnv, v: Piece): RemovableKey[] {
  const d = vehicle(env, v);
  if (!d) return [];
  const carried = carriedScroungeable(env, v);
  const mounted = SCROUNGEABLE.filter((k) => {
    if (k === 'BMG' && (!d.mg.bmg || d.mg.bmgFixed)) return false;
    if (k === 'AAMG' && !d.mg.aamg) return false;
    if (k === 'AAMG2' && !d.mg.aamgSecondary?.length) return false;
    if (isWeaponDisabled(v, k)) return false;
    // An ATR MA (British Vehicle Note Q), functioning.
    if (k === 'MA') return d.ma?.type === 'ATR' && v.tags[T.malf] === undefined && v.tags[T3.maDisabled] === undefined;
    const mg = vehicleMgPiece(env, v, k);
    return !!mg && mg.tags[T.malf] === undefined && mg.tags[T3.mgDisabled] === undefined;
  });
  return carried && swDefFor(env, d.nationality, carried) ? [...mounted, 'carried'] : mounted;
}

/** The LMG a scrounged MG of `nationality` becomes (D10.52), and the nationality that uses it without penalty. */
function lmgFor(env: QueryEnv, nationality: string): { defId: string; own?: string } | null {
  const counters = statics(env).counters;
  if (nationality === 'am' && counters['br.LMG']) return { defId: 'br.LMG', own: 'am' };
  return counters[`${nationality}.LMG`] ? { defId: `${nationality}.LMG` } : null;
}

/** Unarmed units of `side` in hex of `v` the AFV's small arms could rearm (D10.5). */
export function rearmable(env: QueryEnv, v: Piece, side: SideId): Piece[] {
  const d = vehicle(env, v);
  if (!d || d.unarmored) return [];
  const hex = hexOf(env.state, v);
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && hexOf(env.state, p) === hex && isUnarmedDef(env, p) && !isPrisoner(p))
    .sort(byId);
}

/** Why vehicle `v` is no source to scrounge (D10.5), or null. */
export function sourceIllegal(env: QueryEnv, v: Piece | undefined): string | null {
  if (!v || !vehicle(env, v)) return 'Not a vehicle';
  if (!isWreck(v) && !isAbandoned(v)) return 'Only a wreck or an Abandoned vehicle is scrounged (ASLRB D10.5)';
  if (v.tags[WRECK_BURNING_TAG] === true) return 'A burning wreck is not scrounged (ASLRB D10.5)';
  if (v.tags[SCROUNGED] === true) return 'Already Scrounged: it may not be scrounged again (ASLRB D10.5)';
  return null;
}

/** Why `unit` may not scrounge `vid` in this RPh (D10.5), or null. */
export function scroungeIllegal(env: QueryEnv, unit: PieceId, vid: PieceId, side: SideId, rearmId?: PieceId): string | null {
  if (env.state.phase !== 'RPh') return 'Scrounging is done in the Rally Phase (ASLRB D10.5)';
  const u = env.state.pieces[unit];
  const v = env.state.pieces[vid];
  if (!u || u.side !== side || side !== env.state.attacker) return 'Only your own units scrounge, in your own RPh (ASLRB D10.5)';
  if (!mmc(env, u) || u.loc.kind !== 'hex') return 'Only an Infantry MMC scrounges (ASLRB D10.5)';
  if (isBroken(u)) return 'A broken unit may not scrounge (ASLRB D10.5)';
  if (isBerserk(u)) return 'A berserk unit may not scrounge (ASLRB D10.5)';
  if (inMelee(env, locOf(env.state, u))) return 'A unit in Melee may not scrounge (ASLRB D10.5)';
  const why = sourceIllegal(env, v);
  if (why) return why;
  if (hexOf(env.state, u) !== hexOf(env.state, v!)) return 'The vehicle must be in the unit\'s hex (ASLRB D10.5)';
  if (u.tags[T.rphAction] !== undefined) return 'Unit already acted this RPh';
  const acted = env.query('rally.actionIllegal', { unit, action: 'scrounge' }, null);
  if (acted) return acted;
  const weapons = scroungeableWeapons(env, v!);
  const unarmed = rearmable(env, v!, side);
  if (!weapons.length && !unarmed.length) return 'Nothing left to scrounge: no functioning BMG, AAMG, ATR or carried SW without a Disabled counter (ASLRB D10.5, D10.51)';
  if (rearmId !== undefined && !unarmed.some((p) => p.id === rearmId)) return 'Only an Unarmed unit in the hex is rearmed from an AFV (ASLRB D10.5)';
  return null;
}

/** Rearm `unit` from an AFV's small arms (D10.5): an Unarmed squad becomes an armed HS and a still Unarmed HS. */
function rearmFromAfv(ctx: Ctx, unit: PieceId, why: string): boolean {
  const p = pieceOf(ctx, unit);
  if (mmc(ctx, p)?.kind !== 'squad') return rearm(ctx, unit, why);
  const nat = p.defId.split('.')[0];
  const hs = Object.values(statics(ctx).counters).filter((d) => d.kind === 'hs' && d.nationality === nat && (d as { unarmed?: true }).unarmed).map((d) => d.id).sort()[0];
  if (!hs) return false;
  ctx.emit('piece.replaced', { id: unit, defId: hs, from: p.defId, reason: 'unarmed' });
  const twin = `${unit}.u`;
  if (!ctx.state.pieces[twin]) ctx.emit('piece.created', { piece: { id: twin, defId: hs, side: p.side, loc: { ...p.loc }, tags: { ...p.tags } } });
  return rearm(ctx, unit, why);
}

/**
 * Scrounge vehicle `vid` with `unit` (D10.5): the dr, the SW taken, the rearmed unit, the Scrounged counter and the
 * Disabled counters. `ti` false for the abandoning crew (Q&A D5.41).
 */
export function scroungeNow(ctx: Ctx, unit: PieceId, vid: PieceId, opts: { ti: boolean; rearm?: PieceId }) {
  const v = pieceOf(ctx, vid);
  const d = vehicle(ctx, v)!;
  const weapons = scroungeableWeapons(ctx, v);
  const dr = ctx.roll(`Scrounging dr: ${unit} scrounges ${vid} (1-3)`, 1).total;
  const taken: PieceId[] = [];
  let rearmed: PieceId | undefined;
  if (dr <= 3) {
    // Random Selection among them when the dr allows fewer than there are: a dr each, the lowest taken.
    let picks = weapons;
    if (weapons.length > dr) {
      const rolls = weapons.map((k) => ({ k, dr: ctx.roll(`Random Selection: ${k}`, 1).total }));
      picks = rolls.sort((a, b) => a.dr - b.dr).slice(0, dr).map((x) => x.k);
    }
    const lmg = lmgFor(ctx, d.nationality);
    const carried = carriedScroungeable(ctx, v);
    for (const k of picks) {
      // An ATR MA becomes an ATR counter of the vehicle's nationality (British Vehicle Note Q); a MG a LMG (D10.52); a carried
      // SW the counter it is Removed as (a mortar dm, D10.52).
      const carriedDef = k === 'carried' && carried ? swDefFor(ctx, d.nationality, carried) : null;
      const as: { defId: string; own?: string } | null = k === 'carried' ? (carriedDef ? { defId: carriedDef } : null) : k === 'MA' ? (statics(ctx).counters[`${d.nationality}.ATR`] ? { defId: `${d.nationality}.ATR` } : null) : lmg;
      if (!as) continue;
      const id = `${vid}.${k.toLowerCase()}.s`;
      const dm = k === 'carried' && statics(ctx).counters[as.defId]?.kind === 'gun';
      const tags: Record<string, unknown> = { ...(opts.ti ? { ti: true } : {}), ...(as.own ? { [NO_CAPTURED_PENALTY]: as.own } : {}), ...(dm ? { [T.dismantled]: true } : {}) };
      ctx.emit('piece.created', { piece: { id, defId: as.defId, side: pieceOf(ctx, unit).side, loc: { kind: 'held', by: unit }, tags } });
      taken.push(id);
    }
    const unarmed = rearmable(ctx, v, pieceOf(ctx, unit).side);
    const who = opts.rearm ?? (unarmed.some((p) => p.id === unit) ? unit : unarmed[0]?.id);
    if (who && unarmed.some((p) => p.id === who) && rearmFromAfv(ctx, who, 'Scrounged from an AFV (ASLRB D10.5)')) rearmed = who;
  }
  setTags(ctx, vid, { [SCROUNGED]: true });
  for (const k of SCROUNGEABLE) if ((k === 'MA' ? d.ma?.type === 'ATR' : k === 'BMG' ? d.mg.bmg : d.mg.aamg) && !isWeaponDisabled(pieceOf(ctx, vid), k)) markDisabled(ctx, vid, k);
  // Its carried SW, scroungeable or not, is gone from it ("all its scroungeable weapons are Disabled").
  const kind = carriedAt(ctx, d);
  const gone = carriedGone(pieceOf(ctx, vid));
  if (kind && !gone.includes(kind)) setTags(ctx, vid, { [CARRIED_REMOVED]: [...gone, kind].sort().join(',') });
  if (opts.ti) setTags(ctx, unit, { ti: true, [T.rphAction]: true });
  ctx.emit(SCROUNGE_VEHICLE_EVENT, { unit, vehicle: vid, dr, taken, ...(rearmed ? { rearmed } : {}) } satisfies ScroungeVehicleEvent);
}

/** Whether `sw` is used by its holder's side as its own, a scrounged U.S. MG on a British LMG counter (D10.52). */
const ownScrounged = (env: QueryEnv, sw: PieceId): boolean => {
  const p = env.state.pieces[sw];
  const nat = p?.tags[NO_CAPTURED_PENALTY];
  if (typeof nat !== 'string') return false;
  const holder = p!.loc.kind === 'held' ? env.state.pieces[p!.loc.by] : undefined;
  return !!holder && sideNationalities(env, holder.side).includes(nat);
};

export const aslScroungeModule: RuleModule = {
  id: 'asl.scrounge',
  ref: 'ASLRB D10.5-D10.52',
  summary: 'An Infantry MMC scrounges a wreck or Abandoned vehicle in its RPh: a dr of 1-3 salvages that many MGs as LMGs and rearms an Unarmed unit from an AFV; the vehicle is Scrounged and its weapons Disabled.',
  requires: ['sk1.rally', 'asl.prisoners'],
  install(r) {
    r.event<ScroungeVehicleEvent>({ type: SCROUNGE_VEHICLE_EVENT, apply() {} });
    r.action<ScroungeAction>({
      type: 'rally.scrounge',
      decisionKinds: [PHASE_DECISION],
      legal(env, d) {
        if (env.state.phase !== 'RPh' || d.owner !== env.state.attacker) return [];
        const vs = Object.values(env.state.pieces).filter((v) => v.loc.kind === 'hex' && !sourceIllegal(env, v)).sort(byId);
        if (!vs.length) return [];
        const out: ScroungeAction[] = [];
        for (const u of Object.values(env.state.pieces).filter((p) => p.side === d.owner && p.loc.kind === 'hex' && !!mmc(env, p)).sort(byId))
          for (const v of vs) if (!scroungeIllegal(env, u.id, v.id, d.owner)) out.push({ type: 'rally.scrounge', unit: u.id, vehicle: v.id } as ScroungeAction);
        return out;
      },
      validate: (env, a) => scroungeIllegal(env, a.unit, a.vehicle, a.side, a.rearm),
      resolve(ctx, a) {
        scroungeNow(ctx, a.unit, a.vehicle, { ti: true, ...(a.rearm ? { rearm: a.rearm } : {}) });
        ctx.popDecision();
        askPhaseOwner(ctx, a.side, { side: a.side });
      },
    });
    // A scrounged U.S. MG (D10.52) or a MG Removed from its side's own Lend-Lease vehicle (D6.631, as A25.35 has it for a
    // British unit's U.S.-built MG): no Captured penalties of any kind (A21.11), B#, ROF, To Hit and repair alike.
    r.contribute({ id: 'asl.scrounge.usedAsOwn', query: 'sw.usedAsOwn', ref: 'ASLRB A25.35, D6.631, D10.52', apply: (v, { sw }, env) => v || ownScrounged(env, sw) });
    for (const target of ['sk1.sw.breakdown.captured', 'sk1.sw.rof.captured'])
      r.suppress({
        id: `asl.scrounge.own.${target.split('.')[2]}`,
        target,
        label: 'no Captured Use penalty (scrounged U.S. MG, ASLRB D10.52)',
        when: ({ sw }: { sw: PieceId }, env: QueryEnv) => ownScrounged(env, sw),
      });
  },
};

