import type { Ctx, GameState, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { defOf, statics, swHeldBy } from '../common/pieces';
import type { FireMode } from '../sk1/fire';
import type { SwDef, VehicleDef } from '../common/statics';
import { hexName } from '../labels';
import { moveState } from '../sk1/movement';
import { fireMarker, pieceOf, setTags } from '../sk1/status';
import { T2 } from '../sk2/status';
import { T3, tcaOf, vcaOf, vehicle } from '../sk3/status';

/*
 * Secondary Armament (ASLRB D1.34, D3.7, C6.41), full ASL only (no Starter Kit vehicle has one):
 * - D1.34 "Some vehicles have a SA weapon ... prefixed with a 'T' if turret-mounted or a 'B' if bow-mounted"; it is SA only
 *   if the Vehicle Listing's SA column also lists it (the content package keeps the counter's SA only then).
 * - The SA is a Gun of its own: a `fixed` weapon piece the vehicle holds (`${vehicle}.sa`), fired by the vehicle through the
 *   ordnance rules with its own To Hit DR, Acquisition (C6.5), B# and malfunction (D3.7: "a Gun, MA, SA, or MG Malfunction
 *   counter ... is placed on the vehicle until the weapon is repaired"), Bore Sighting (C6.41 "MA, and SA") and Case A by
 *   its mount: a bow SA (NT, D1.33 "All bow-mounted weapons") turns the hull, a turret SA the turret, as the MA does. Its
 *   Covered Arc is the VCA or the TCA, kept on the piece so the Gun rules read it.
 * - D3.7 "Any vehicle whose MA and all Secondary Armament (if any, as per Vehicle Listing) are all disabled is immediately
 *   Recalled (5.341) unless that vehicle has Passenger/Towing capability" (`vehicle.recallOnDisabled`).
 * - A printed B# < 12 "applies only to the MA unless Vehicle Notes specify otherwise" (D3.7): the SA's B# is its Chapter H
 *   entry's (U.S. Vehicle Note 7: the M3 Medium's B11 applies to both).
 * - D3.3 "to use Bounding First Fire, any vehicular ordnance must use one of the Case C To Hit DRM": the SA fires Bounding
 *   First Fire as the MA does (`vehicle.bffWeapon`), with Case C by its own mount (a bow SA is NT, C5.3). Its own checks:
 *   the vehicle is the one moving and has started or stopped; another MP since its last shot (C2.24); its first shot from
 *   the hex of the vehicle's first shot (SK4 3.3.2.2 "all other Weapons must be fired from the same hex as the first MA
 *   shot"). Firing it marks the vehicle as a Bounding First Firer; an SA that kept its ROF and is the only weapon fired may
 *   fire once more in the AFPh (D3.32), its own `bffRof`.
 * - U.S. Vehicle Note 7 (M3 Medium; British Vehicle Note 11, Grant(a)/Lee(a)): "Either the MA or SA can claim the
 *   possibility of Multiple-ROF/armor-leader-direction, but only the one that fires first in a phase (treating Defensive
 *   First and Final Fire as one Phase) can actually use it": the SA takes the MA's printed ROF (`vehicleSa.rof`), the first of
 *   the two to fire in a phase is recorded (`asl.firstFirer`, read through `vehicle.firstFirer`), and the other has no
 *   Multiple ROF in that phase.
 * - The SA answers a Gun Duel as the MA does (C2.2401 "its MA (/other-FP ...)"; `asl/gunDuel.ts`).
 */

/** U.S. Vehicle Note 7 and British Vehicle Note 11: the M3 Medium family, whose MA and SA share Multiple ROF and AL direction. */
export const sharesRof = (d: Pick<VehicleDef, 'id' | 'name' | 'ma' | 'saGun'>): boolean => !!d.saGun && !!d.ma && (/\.M3MT$/.test(d.id) || /\b(M3 M|Grant|Lee)/.test(d.name ?? ''));

export const FIRST_FIRER_EXT = 'asl.firstFirer';
export const FIRST_FIRER_EVENT = 'asl.firstFirer';
/** Vehicle → the weapon (MA: the vehicle; or its SA) that fired first in the fire phase `key` names (U.S. Note 7). */
export type FirstFirerRecord = Record<PieceId, { key: string; weapon: PieceId }>;
/** The fire phase a shot belongs to: Defensive First Fire and Final Fire are one (U.S. Note 7). */
const phaseClass = (mode: FireMode): string => (mode === 'prep' ? 'PFPh' : mode === 'bounding' ? 'MPh' : mode === 'advancing' ? 'AFPh' : 'DF');
const phaseKey = (state: GameState, mode: FireMode): string => `${state.turn}|${state.attacker}|${phaseClass(mode)}`;
/** The fire phase a shot by `weapon` now belongs to, by the phase and whose turn it is (a shot event that names no mode). */
const modeNow = (env: QueryEnv, weapon: PieceId): FireMode => {
  const ph = env.state.phase;
  if (ph === 'PFPh') return 'prep';
  if (ph === 'AFPh') return 'advancing';
  const w = env.state.pieces[weapon];
  return ph === 'MPh' && w?.side === env.state.attacker ? 'bounding' : 'first';
};
const firstFirerOf = (env: QueryEnv, vehicleId: PieceId, mode: FireMode): PieceId | null => {
  const r = (env.state.ext[FIRST_FIRER_EXT] as FirstFirerRecord | undefined)?.[vehicleId];
  return r && r.key === phaseKey(env.state, mode) ? r.weapon : null;
};

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * Full ASL: the weapon of `vehicle` (its MA: the vehicle itself; or its SA) that fired first in the fire phase of `mode`,
     * where only that one may use Multiple ROF or Armor Leader direction (U.S. Vehicle Note 7, British Vehicle Note 11); null
     * when neither has fired or the vehicle has no such rule.
     */
    'vehicle.firstFirer': { ctx: { vehicle: PieceId; mode: FireMode }; value: PieceId | null };
  }
}

export const SA_TYPE = 'SA';
/** The def id of a vehicle def's SA weapon piece. */
export const saDefId = (vehicleDefId: string): string => `${vehicleDefId}.sa`;

/** The SA weapon def of a vehicle def (none without an ordnance SA). The content package registers it as a counter. */
export function saDefs(d: Pick<VehicleDef, 'id' | 'name' | 'nationality' | 'saGun' | 'ma'>): SwDef[] {
  const g = d.saGun;
  if (!g) return [];
  return [
    {
      id: saDefId(d.id),
      nationality: d.nationality,
      kind: 'sw',
      type: SA_TYPE,
      fp: 0,
      range: 0,
      pp: 0,
      fixed: true,
      b: g.b ?? 12,
      repair: 1,
      ordnance: { caliber: g.caliber, ...(g.barrel ? { barrel: g.barrel } : {}) },
      vehicleSa: { mount: g.mount, type: g.type, ammo: g.ammo, ...(sharesRof(d) && d.ma?.rof ? { rof: d.ma.rof } : {}) },
    },
  ];
}

const saDefOf = (env: QueryEnv, w: Piece): SwDef | null => {
  const d = defOf(env, w) as SwDef;
  return d.kind === 'sw' && d.vehicleSa ? d : null;
};

/** The SA weapon piece of a vehicle, if it has one. */
export const saPieceOf = (env: QueryEnv, vehicleId: PieceId): Piece | undefined => swHeldBy(env.state, vehicleId).find((w) => !!saDefOf(env, w));

/** Whether `w` is a vehicle's SA weapon piece. */
export const isSaPiece = (env: QueryEnv, w: Piece): boolean => !!saDefOf(env, w);

/** The hexspine an SA's Covered Arc points along: its vehicle's VCA (bow) or TCA (turret). */
function saArc(env: QueryEnv, v: Piece, w: Piece): number {
  return saDefOf(env, w)!.vehicleSa!.mount === 'B' ? vcaOf(v) : tcaOf(env, v);
}

/** Whether a vehicle's MA and every SA are disabled (or it has neither), so D3.7 Recalls it. */
function allArmamentDisabled(env: QueryEnv, v: Piece): boolean {
  const d = vehicle(env, v);
  if (!d) return false;
  const maGone = !d.ma || v.tags[T3.maDisabled] === true;
  const sa = saPieceOf(env, v.id);
  return maGone && (!sa || sa.tags[T3.mgDisabled] === true);
}
const passengerOrTow = (d: VehicleDef) => (d.pp ?? 0) > 0 || d.tow !== undefined;

export const aslSecondaryArmamentModule: RuleModule = {
  id: 'asl.secondaryArmament',
  ref: 'ASLRB D1.34, D3.7',
  summary: 'An ordnance Secondary Armament fires as a Gun of its own through the VCA (bow) or TCA (turret); MA and SA disabled Recall.',
  requires: ['sk1.status'],
  install(r) {
    // The SA comes with its vehicle, as its MGs do (SK4 7.8).
    r.on<{ piece: Piece }>({
      id: 'asl.sa.create',
      event: 'piece.created',
      handler(ctx, ev) {
        const v = ev.payload.piece;
        const d = vehicle(ctx, v);
        if (!d?.saGun || saPieceOf(ctx, v.id)) return;
        for (const sa of saDefs(d)) {
          if (!statics(ctx).counters[sa.id]) continue;
          ctx.emit('piece.created', { piece: { id: `${v.id}.sa`, defId: sa.id, side: v.side, loc: { kind: 'held', by: v.id }, tags: { [T2.ca]: saArc(ctx, v, { defId: sa.id } as Piece) } } });
        }
      },
    });
    // Its Covered Arc follows the hull (bow) or the turret (turret) wherever they turn.
    r.on<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.sa.followArc',
      event: 'piece.tagged',
      handler(ctx, ev) {
        const { tags } = ev.payload;
        if (!(T3.vca in tags) && !(T2.ca in tags) && !(T3.mgDisabled in tags)) return;
        const p = ctx.state.pieces[ev.payload.id];
        if (!p) return;
        if (vehicle(ctx, p)) {
          const sa = saPieceOf(ctx, p.id);
          if (sa && sa.tags[T2.ca] !== saArc(ctx, p, sa)) setTags(ctx, sa.id, { [T2.ca]: saArc(ctx, p, sa) });
          return;
        }
        // An SA disabled for good: D3.7's Recall once the MA is too.
        if (tags[T3.mgDisabled] === true && isSaPiece(ctx, p) && p.loc.kind === 'held') {
          const v = pieceOf(ctx, p.loc.by);
          const d = vehicle(ctx, v);
          if (d && allArmamentDisabled(ctx, v) && !passengerOrTow(d) && v.tags[T3.recall] !== true) setTags(ctx, v.id, { [T3.recall]: true });
        }
      },
    });
    // An SA that turned to fire turned its vehicle's hull (bow) or turret: the vehicle takes the new arc.
    r.on<{ gun: PieceId; from: number; to: number }>({
      id: 'asl.sa.turn',
      event: 'sk2.gun.ca',
      handler(ctx, ev) {
        const w = ctx.state.pieces[ev.payload.gun];
        if (!w || !isSaPiece(ctx, w) || w.loc.kind !== 'held') return;
        const v = pieceOf(ctx, w.loc.by);
        const d = vehicle(ctx, v);
        if (!d) return;
        const to = ev.payload.to;
        if (saDefOf(ctx, w)!.vehicleSa!.mount === 'T') {
          if (tcaOf(ctx, v) !== to) setTags(ctx, v.id, d.turret === 'NT' ? { [T3.vca]: to, [T2.ca]: to } : { [T2.ca]: to });
          return;
        }
        const from = vcaOf(v);
        if (from === to) return;
        // The turret turns with the hull (SK4 3.3.2), as when the vehicle turns in its MPh.
        const delta = (((to - from) % 6) + 6) % 6;
        setTags(ctx, v.id, { [T3.vca]: to, [T2.ca]: d.turret === 'NT' ? to : (tcaOf(ctx, v) + delta) % 6 });
      },
    });
    // D3.7: Recalled only once the MA and every SA are disabled, and never with Passenger or Towing capability.
    r.contribute({
      id: 'asl.sa.recall',
      query: 'vehicle.recallOnDisabled',
      ref: 'ASLRB D3.7',
      apply: (v, { vehicle: id }, env) => {
        const p = env.state.pieces[id];
        const d = p && vehicle(env, p);
        if (!p || !d) return v;
        // Asked as the MA is disabled: the SA decides.
        const sa = saPieceOf(env, p.id);
        return v && (!sa || sa.tags[T3.mgDisabled] === true) && !passengerOrTow(d);
      },
    });
    // ---------------------------------------------------------------- D3.3: the SA's Bounding First Fire
    r.contribute({ id: 'asl.sa.bffWeapon', query: 'vehicle.bffWeapon', ref: 'ASLRB D1.34, D3.3', apply: (v, { vehicle: id, weapon }, env) => v || saPieceOf(env, id)?.id === weapon });
    r.contribute({
      id: 'asl.sa.bff',
      query: 'ordnance.maIllegal',
      ref: 'ASLRB D1.34, D3.3',
      apply: (v, { shot, mode }, env) => {
        if (v || mode !== 'bounding') return v;
        const w = env.state.pieces[shot.weapon];
        return w && isSaPiece(env, w) && w.loc.kind === 'held' ? saBffRefusal(env, w.loc.by, w) : v;
      },
    });
    const saFiredBff = (ctx: Ctx, weapon: PieceId) => {
      const w = ctx.state.pieces[weapon];
      const ms = moveState(ctx);
      if (!w || !isSaPiece(ctx, w) || w.loc.kind !== 'held' || !ms?.vehicle || ms.units[0] !== w.loc.by) return;
      const v = w.loc.by;
      // A Bounding First Firer; the MA's ROF kept earlier no longer lets it fire in the AFPh (D3.32 "did not fire any other weapons").
      setTags(ctx, v, { [T3.bff]: true, [T3.bffRof]: null });
      const cur = moveState(ctx)!;
      ctx.emit('sk1.move.state', { state: { ...cur, vehicle: { ...cur.vehicle!, bffFrom: cur.vehicle!.bffFrom ?? cur.hex ?? undefined, weaponBffAt: { ...(cur.vehicle!.weaponBffAt ?? {}), [weapon]: cur.trail?.length ?? 0 } } } });
    };
    r.on<{ weapon: PieceId; mode: string; outcome: string }>({
      id: 'asl.sa.bffFired',
      event: 'sk2.ordnance.shot',
      handler(ctx, ev) {
        if (ev.payload.mode === 'bounding' && ev.payload.outcome !== 'noAmmo') saFiredBff(ctx, ev.payload.weapon);
      },
    });
    r.on<{ weapon: PieceId; noAmmo?: boolean }>({
      id: 'asl.sa.bffFired-noLos',
      event: 'sk2.ordnance.noLos',
      handler(ctx, ev) {
        if (!ev.payload.noAmmo && ctx.state.phase === 'MPh') saFiredBff(ctx, ev.payload.weapon);
      },
    });
    // ROF kept in the MPh: the SA's own record (D3.32); the MA firing after the SA forfeits the AFPh shot for both.
    r.on<{ weapon: PieceId; kept: boolean }>({
      id: 'asl.sa.bffRof',
      event: 'sk2.ordnance.rof',
      handler(ctx, ev) {
        const ms = moveState(ctx);
        const w = ctx.state.pieces[ev.payload.weapon];
        if (!w || !ms?.vehicle || ctx.state.phase !== 'MPh') return;
        if (isSaPiece(ctx, w) && w.loc.kind === 'held' && ms.units[0] === w.loc.by) {
          setTags(ctx, w.id, { [T3.bffRof]: ev.payload.kept && !ms.vehicle.maBff ? true : null });
          return;
        }
        const sa = ms.units[0] === w.id ? saPieceOf(ctx, w.id) : undefined;
        if (sa && ms.vehicle.weaponBffAt?.[sa.id] !== undefined) {
          setTags(ctx, w.id, { [T3.bffRof]: null });
          if (sa.tags[T3.bffRof] !== undefined) setTags(ctx, sa.id, { [T3.bffRof]: null });
        }
      },
    });

    // ---------------------------------------------------------------- U.S. Note 7: the first to fire keeps Multiple ROF
    r.event<{ vehicle: PieceId; record: { key: string; weapon: PieceId } | null }>({
      type: FIRST_FIRER_EVENT,
      apply(d, p) {
        const cur = { ...((d.ext[FIRST_FIRER_EXT] as FirstFirerRecord | undefined) ?? {}) };
        if (p.record) cur[p.vehicle] = p.record;
        else delete cur[p.vehicle];
        if (Object.keys(cur).length) d.ext[FIRST_FIRER_EXT] = cur;
        else delete d.ext[FIRST_FIRER_EXT];
      },
    });
    const holderOf = (env: QueryEnv, weapon: PieceId): Piece | null => {
      const w = env.state.pieces[weapon];
      if (!w) return null;
      const v = w.loc.kind === 'held' && isSaPiece(env, w) ? env.state.pieces[w.loc.by] : w;
      const d = v && vehicle(env, v);
      return v && d && sharesRof(d) ? v : null;
    };
    const recordFirst = (ctx: Ctx, weapon: PieceId, mode: FireMode) => {
      const v = holderOf(ctx, weapon);
      if (v && !firstFirerOf(ctx, v.id, mode)) ctx.emit(FIRST_FIRER_EVENT, { vehicle: v.id, record: { key: phaseKey(ctx.state, mode), weapon } });
    };
    r.on<{ weapon: PieceId; mode: FireMode }>({ id: 'asl.sa.first-shot', event: 'sk2.ordnance.shot', handler: (ctx, ev) => recordFirst(ctx, ev.payload.weapon, ev.payload.mode) });
    // A shot found to have no LOS to its target still fired (its To Hit DR is made): it is the first if neither had fired.
    r.on<{ weapon: PieceId }>({ id: 'asl.sa.first-noLos', event: 'sk2.ordnance.noLos', handler: (ctx, ev) => recordFirst(ctx, ev.payload.weapon, modeNow(ctx, ev.payload.weapon)) });
    r.on<{ weapon: PieceId; mode: FireMode }>({ id: 'asl.sa.first-canister', event: 'sk2.ordnance.canister', handler: (ctx, ev) => recordFirst(ctx, ev.payload.weapon, ev.payload.mode) });
    r.contribute({ id: 'asl.sa.firstFirer', query: 'vehicle.firstFirer', ref: 'U.S. Vehicle Note 7', apply: (v, { vehicle: id, mode }, env) => v ?? firstFirerOf(env, id, mode) });
    r.contribute({
      id: 'asl.sa.sharedRof',
      query: 'ordnance.rof',
      ref: 'U.S. Vehicle Note 7, British Vehicle Note 11',
      label: 'no Multiple ROF: the other Gun fired first this phase (U.S. Vehicle Note 7)',
      when: (sc, env) => {
        const v = holderOf(env, sc.weapon);
        const first = v ? firstFirerOf(env, v.id, sc.mode) : null;
        return !!first && first !== sc.weapon;
      },
      apply: () => 0,
    });
    // Off when its fire phase ends; Defensive First Fire's record lasts through the DFPh's Final Fire.
    r.on<{ phase: string }>({
      id: 'asl.sa.first-clear',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        const rec = (ctx.state.ext[FIRST_FIRER_EXT] as FirstFirerRecord | undefined) ?? {};
        for (const [v, r] of Object.entries(rec).sort(([a], [b]) => (a < b ? -1 : 1)))
          if (!r.key.endsWith('|DF') || ev.payload.phase === 'DFPh') ctx.emit(FIRST_FIRER_EVENT, { vehicle: v, record: null });
      },
    });
  },
};

/** Why vehicle `vehicleId`'s SA `sa` may not fire Bounding First Fire now (ASLRB D3.3, C2.24; SK4 3.3.2.2), or null. */
export function saBffRefusal(env: QueryEnv, vehicleId: PieceId, sa: Piece): string | null {
  const ms = moveState(env);
  if (!ms?.vehicle || ms.units[0] !== vehicleId) return 'Bounding First Fire is for the vehicle that is moving';
  if (!ms.vehicle.started && !ms.vehicle.stopped) return 'Start the vehicle first';
  const at = ms.vehicle.weaponBffAt?.[sa.id];
  if (at !== undefined && fireMarker(sa)) return 'The Secondary Armament fired Bounding First Fire and lost ROF';
  if (at !== undefined && at === (ms.trail?.length ?? 0)) return 'Spend another MP before firing the Secondary Armament again (ASLRB C2.24)';
  if (at === undefined && ms.vehicle.bffFrom && ms.hex !== ms.vehicle.bffFrom) return `The vehicle fired from ${hexName(env, ms.vehicle.bffFrom)}: in its MPh a vehicle fires every weapon from the hex of its first shot`;
  return null;
}
