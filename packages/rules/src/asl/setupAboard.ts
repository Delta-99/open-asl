import type { HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { defOf, isGunDef, isPersonnelDef, isWeaponDef, statics, swHeldBy } from '../common/pieces';
import type { SwDef } from '../common/statics';
import { SETUP_PLACED, type SetupAction, type SetupPlacedFn } from '../sk1/scenario';
import { mmc, pieceOf, smc } from '../sk1/status';
import { isWreck, vehicle } from '../sk3/status';
import { isWoodsRoad, terrainOf } from '../sk1/terrain';
import { isCarrier } from './carriers';
import { isArmoredCupola } from './dugIn';
import { ppCapacity } from './passengers';
import { riderCapacity, riderDateIllegal } from './riders';

/*
 * Setting up (and entering) aboard a vehicle (ASLRB D6.1, D6.2, D6.3, A2.9). Full ASL only: no Starter Kit unit is ever
 * aboard. A setup or entry action names the units that start as Passengers or Riders of a vehicle of the same setup in their
 * Location (`aboard`): "Units being transported are placed on top of the vehicle" (D6.3), within its Passenger capacity
 * ("#PP", D6.1, D1.5) or its Rider capacity and the Rider dates (D6.2: "AFV Riders cannot be used until 1942—and even then
 * only by the Russians. In 1943 and thereafter, all nationalities may use Riders"). A SW goes aboard with the unit that
 * possesses it, or (D6.4 "any halftrack or Carrier may retain any SW placed in it if those SW apply to that vehicle's
 * Passenger PP capacity") a SW of the setup named in `aboard` lies loose in a halftrack, Carrier or unarmored vehicle of its
 * holder's Location, within its Passenger PP with the Passengers, for a Passenger to Recover there (D6.31).
 * - German Vehicle Note 58: the SPW 251/sMG "Starts each scenario with an inherent crew plus a 2-4-7 HS Passenger (or per
 *   SSR)": the default setup puts a German 2-4-7 HS of the same setup aboard each such halftrack (or the SS 3-4-8 HS an
 *   SSR names instead).
 */

export type AboardSetupAction = SetupAction & {
  /**
   * Units that start aboard a vehicle of the same setup in their Location: its Passengers, or its Riders (`rider`). A SW of
   * the setup named here lies loose in the vehicle, in the Location of the unit that holds it (D6.4).
   */
  aboard?: Record<PieceId, { vehicle: PieceId; rider?: true }>;
};

/**
 * Vehicles whose Vehicle Note gives them a HS Passenger at the start of play (German Vehicle Note 58), by def: that HS's def
 * first, then the HS an SSR may name instead ("or per SSR": a SS 3-4-8 for a SS formation's halftrack).
 */
const START_PASSENGER: Record<string, string[]> = { 'ge.spw251mg': ['ge.247h', 'ge.348h.s'] };

/** The holder of `sw` once the setup action is applied (its `sw` assignments, or as it is now). */
const holderAfter = (env: QueryEnv, action: SetupAction, sw: Piece): PieceId | undefined => action.sw?.[sw.id] ?? (sw.loc.kind === 'held' ? sw.loc.by : undefined);

/** The SW the setup action leaves with `unit` (not one it sets loose in a vehicle). */
function swOf(env: QueryEnv, action: SetupAction, unit: PieceId): Piece[] {
  const loose = (action as AboardSetupAction).aboard ?? {};
  const assigned = Object.entries(action.sw ?? {}).filter(([, h]) => h === unit).map(([w]) => pieceOf(env, w));
  const kept = swHeldBy(env.state, unit).filter((w) => holderAfter(env, action, w) === unit);
  return [...new Map([...kept, ...assigned].map((w) => [w.id, w])).values()].filter((w) => !loose[w.id]);
}

/** Whether a vehicle may hold SW with no Passenger/Rider beside them: a halftrack, a Carrier or a non-AFV (D6.4). */
const keepsLooseSw = (d: NonNullable<ReturnType<typeof vehicle>>): boolean => !!d.unarmored || d.movementType === 'halftrack' || isCarrier(d);

/** PP of `units` as Passengers/Riders with their SW (D6.1: a squad ten, a HS/crew five, ≤ four SMC none; A5.5: five SMC a HS). */
function ppOfGroup(env: QueryEnv, action: SetupAction, units: Piece[]): number {
  let pp = 0;
  let smcs = 0;
  for (const u of units) {
    const m = mmc(env, u);
    if (m) pp += m.kind === 'squad' ? 10 : 5;
    else if (smc(env, u)) smcs++;
    for (const w of swOf(env, action, u.id)) pp += (defOf(env, w) as SwDef).pp ?? 0;
  }
  return pp + 5 * Math.floor(smcs / 5);
}

/** Why `action`'s `aboard` entries are illegal for `side`, or null. */
export function setupAboardIllegal(env: QueryEnv, side: SideId, action: AboardSetupAction): string | null {
  const aboard = action.aboard ?? {};
  // Where a unit is once the action is applied: its placement, or where it already is (a hex).
  const where = (id: PieceId): HexId | undefined => {
    const p = env.state.pieces[id];
    return action.placements[id] ?? (p?.loc.kind === 'hex' ? p.loc.hex : undefined);
  };
  const byVehicle = new Map<string, Piece[]>();
  const loose = new Map<PieceId, number>();
  for (const [uid, spec] of Object.entries(aboard).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const u = env.state.pieces[uid];
    if (u && u.side === side && isWeaponDef(defOf(env, u))) {
      const v = env.state.pieces[spec.vehicle];
      const d = v && vehicle(env, v);
      if (isGunDef(defOf(env, u)) || u.loc.kind !== 'held') return `${uid}: only a SW being set up lies loose in a vehicle`;
      if (!v || !d || v.side !== side || isWreck(v) || spec.rider) return `${uid}: ${spec.vehicle} is not your vehicle`;
      if (!d.pp || !keepsLooseSw(d)) return `${uid}: only a halftrack or Carrier keeps a SW with no Passenger beside it (ASLRB D6.4)`;
      const holder = holderAfter(env, action, u);
      if (!holder || where(holder) !== where(v.id)) return `${uid}: its holder sets up in another hex than ${spec.vehicle} (ASLRB D6.3)`;
      loose.set(v.id, (loose.get(v.id) ?? 0) + ((defOf(env, u) as SwDef).pp ?? 0));
      if (!byVehicle.has(`${v.id}|p`)) byVehicle.set(`${v.id}|p`, []);
      continue;
    }
    if (!u || u.side !== side || !isPersonnelDef(defOf(env, u))) return `${uid}: only your Personnel set up aboard a vehicle`;
    const v = env.state.pieces[spec.vehicle];
    const d = v && vehicle(env, v);
    if (!v || !d || v.side !== side) return `${uid}: ${spec.vehicle} is not your vehicle`;
    if (isWreck(v)) return `${uid}: a wreck carries no one`;
    if (isArmoredCupola(env, v)) return `${uid}: an Armored Cupola can hold no other unit than its inherent Infantry crew (ASLRB D9.51)`;
    const at = where(uid);
    if (!at || at !== where(v.id)) return `${uid}: set it up in the hex of the vehicle that carries it (ASLRB D6.3)`;
    if (spec.rider) {
      if (d.unarmored) return `${uid}: Riders ride only on the outside of an AFV (ASLRB D6.2)`;
      if (!d.riders || d.riders === 'motorcycle' || riderCapacity(env, v.id) === 0) return `${uid}: this vehicle carries no Riders (ASLRB D6.2)`;
      if (statics(env).map.hex(at) && ['woods', 'jungle', 'jungle-light', 'bamboo'].includes(terrainOf(env, at).id) && !isWoodsRoad(env, at)) return `${uid}: AFV Riders are not allowed in a woods hex unless on a road (ASLRB B13.43)`;
    } else if (!d.pp) return `${uid}: this vehicle carries no Passengers: it has no #PP (ASLRB D1.5, D6.1)`;
    const key = `${v.id}|${spec.rider ? 'r' : 'p'}`;
    byVehicle.set(key, [...(byVehicle.get(key) ?? []), u]);
  }
  for (const [key, units] of [...byVehicle].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const [vid, kind] = key.split('|') as [PieceId, string];
    const v = pieceOf(env, vid);
    let need = ppOfGroup(env, action, units);
    if (kind === 'r') {
      const dated = riderDateIllegal(env, v, units);
      if (dated) return dated;
      const d = vehicle(env, v)!;
      if (d.riders === 'smcOnly' && (units.length !== 1 || !smc(env, units[0]!) || need > 2)) return 'This AFV may carry only one SMC as a Rider, with the two PP he possesses (ASLRB D6.2)';
      const room = riderCapacity(env, vid);
      if (d.riders !== 'smcOnly' && need > room) return `Not enough Rider room on ${vid}: ${need} PP of ${room} (ASLRB D6.2)`;
    } else {
      const room = ppCapacity(env, vid);
      need += loose.get(vid) ?? 0;
      if (need > room) return `Not enough room in ${vid}: ${need} PP of its ${room} (ASLRB D6.1)`;
      // British Vehicle Note BB: "This vehicle may carry as a Passenger one (only) SMC and/or 1PP SW."
      const d = vehicle(env, v)!;
      if (d.nationality === 'br' && d.noteLetters?.includes('BB') && units.length && (units.length !== 1 || !smc(env, units[0]!))) return 'This vehicle carries as a Passenger one SMC only (British Vehicle Note BB)';
    }
  }
  return null;
}

export const aslSetupAboardModule: RuleModule = {
  id: 'asl.setupAboard',
  ref: 'ASLRB D6.1, D6.2, D6.3; German Vehicle Note 58',
  summary: 'Setting up (or entering) as Passengers or Riders of a vehicle of the same setup.',
  requires: ['sk1.scenario', 'asl.passengers', 'asl.riders'],
  install(r) {
    r.contribute({ id: 'asl.setupAboard.illegal', query: 'setup.illegal', ref: 'ASLRB D6.1, D6.2, D6.3', apply: (v, { side, action }, env) => v ?? setupAboardIllegal(env, side, action as AboardSetupAction) });
    // D2.4: "A vehicle may not start a scenario set up onboard in Motion." Only the card's own fixed setup (an SSR) does.
    r.contribute({
      id: 'asl.setup.noMotion',
      query: 'setup.illegal',
      ref: 'ASLRB D2.4',
      apply: (v, { action }) => v ?? (Object.entries(action.vehicles ?? {}).find(([id, spec]) => (spec as { motion?: boolean }).motion && action.placements[id]) ? 'A vehicle may not start a scenario set up onboard in Motion (ASLRB D2.4)' : null),
    });
    // German Vehicle Note 58: a 2-4-7 HS of the same setup starts aboard each SPW 251/sMG.
    r.contribute({
      id: 'asl.setupAboard.note58',
      query: 'setup.defaults',
      ref: 'German Vehicle Note 58',
      apply(v, { todo, placements }, env) {
        const pieces = todo.map((id) => pieceOf(env, id));
        const free = new Set(pieces.filter((p) => mmc(env, p)?.kind === 'hs').map((p) => p.id));
        const aboard: Record<PieceId, { vehicle: PieceId }> = {};
        const moved: Record<PieceId, HexId> = {};
        // The HS goes aboard with the SW it holds in this setup (D6.1): the one that fits the vehicle's #PP, the lightest first
        // (a HS deployed from a squad may hold the squad's SW and no longer fit).
        const asSet = { type: 'setup.place', placements, ...(v as object) } as SetupAction;
        for (const p of pieces) {
          const want = START_PASSENGER[p.defId];
          const at = placements[p.id];
          if (!want || !at) continue;
          const room = ppCapacity(env, p.id);
          const hs = pieces
            .filter((x) => want.includes(x.defId) && free.has(x.id))
            .map((x) => ({ x, pp: ppOfGroup(env, asSet, [x]) }))
            .filter(({ pp }) => pp <= room)
            .sort((a, b) => want.indexOf(a.x.defId) - want.indexOf(b.x.defId) || a.pp - b.pp || (a.x.id < b.x.id ? -1 : 1))[0]?.x;
          if (!hs) continue;
          free.delete(hs.id);
          aboard[hs.id] = { vehicle: p.id };
          moved[hs.id] = at;
        }
        if (!Object.keys(aboard).length) return v;
        const prior = (v as { placements?: Record<PieceId, HexId> }).placements ?? placements;
        return { ...v, placements: { ...prior, ...moved }, aboard };
      },
    });
    // A card's fixed setup that puts a weapon aboard ("The dm .50-cal HMG must set up as a Passenger in the Jeep"): the
    // force's unpossessed weapons of those defs go into its vehicle of that def in their hex, loose in it (D6.4). After the
    // fixed vehicles are placed (`sk3.vehicles.fixed`, priority 10).
    r.setup({
      id: 'asl.setupAboard.fixed',
      priority: 11,
      run(ctx) {
        const forces = statics(ctx).scenario.forces;
        const pieces = Object.values(ctx.state.pieces).sort((a, b) => (a.id < b.id ? -1 : 1));
        for (const w of pieces) {
          const spec = forces[w.tags['force'] as number]?.aboard;
          if (!spec || w.loc.kind !== 'hex' || !spec.defs.includes(w.defId) || !isWeaponDef(defOf(ctx, w))) continue;
          const at = w.loc.hex;
          const v = pieces.find((p) => p.side === w.side && p.defId === spec.vehicle && p.tags['force'] === w.tags['force'] && p.loc.kind === 'hex' && p.loc.hex === at);
          if (v) ctx.emit('piece.moved', { id: w.id, loc: { kind: 'aboard', by: v.id } });
        }
      },
    });
    r.procedure<SetupPlacedFn>(SETUP_PLACED, (next) => (ctx, action, decision) => {
      next?.(ctx, action, decision);
      for (const [uid, spec] of Object.entries((action as AboardSetupAction).aboard ?? {}).sort(([a], [b]) => (a < b ? -1 : 1))) {
        if (!ctx.state.pieces[uid] || !ctx.state.pieces[spec.vehicle]) continue;
        ctx.emit('piece.moved', { id: uid, loc: { kind: 'aboard', by: spec.vehicle, ...(spec.rider ? { as: 'rider' as const } : {}) } });
      }
    });
  },
};
