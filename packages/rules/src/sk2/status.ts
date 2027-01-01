import type { HexId, Piece, PieceId, QueryEnv } from '@asl/engine';
import { defOf, hexOf, ruleRef, swHeldBy } from '../common/pieces';
import type { GunDef, GunType } from '../common/statics';
import { gun, pieceOf } from '../sk1/status';

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Full ASL: a limbered Gun as it fires (ASLRB C10.24, Limbered Fire); asked only for a Gun carrying the `limbered` tag. */
    'gun.limberedView': { ctx: { gun: PieceId }; value: GunDef };
  }
}

/** Full ASL: the tag on a limbered Gun (ASLRB C10.2); the Starter Kit never sets it. */
export const LIMBERED_TAG = 'limbered';

/** Tag keys used by the SK2 rules (on Gun pieces unless noted). */
export const T2 = {
  /** Covered Arc: the hexspine the Gun points at, 0–5 (see `arc.ts`). */
  ca: 'ca',
  /** Emplaced (SK4 6.3): never moved, not set up on a paved road. */
  emplaced: 'emplaced',
  /** Hidden Initial Placement (SK4 6.4), on the Gun and its crew, until revealed. */
  hip: 'hip',
  /** Crew that dropped this still-hidden Gun; cleared when it is recovered or revealed (SK4 6.4). */
  hipCrew: 'hipCrew',
  /**
   * Acquired Target (SK4 6.10, 6.11), kept on the Gun but sitting on the target: `acq` is the counter
   * ('ITT' the ½" one on the target units, 'ATT' the ⅝" one on the hex), `acqHex` where it lies,
   * `acqUnits` the acquired units it follows (comma list, empty when it waits in the hex), `acqLevel` 1 or 2.
   */
  acq: 'acq',
  acqHex: 'acqHex',
  acqUnits: 'acqUnits',
  acqLevel: 'acqLevel',
  /** Fired Intensive Fire this Player Turn (SK4 3.2.4): no more shots. */
  intensive: 'intensive',
  /** Changed its CA without firing at the end of a fire phase: the Gun and its crew may not move this Player Turn. */
  caLocked: 'caLocked',
  /**
   * The fire phase (`turn`+`attacker`+`phase`) in which the Gun and its crew turned the CA without firing. SK4 3.2.4 allows
   * that only "at the end of a friendly fire phase", so neither may fire again in that phase (`caTurnedIllegal`).
   */
  caTurned: 'caTurned',
  /** Attempted to manhandle a Gun this Player Turn (unit and Gun): no AFPh fire, no APh advance. */
  manhandled: 'manhandled',
  /** Hazardous Movement (SK4 6.5), on units manhandling a Gun: -2 DRM to fire against them until pinned. */
  hazardous: 'hazardous',
  /** Fired something other than Smoke/WP this phase: its side fires no more Smoke or WP this phase (SK4 6.2, ASLRB C8.5). */
  firedNonSmoke: 'firedNonSmoke',
} as const;

export const coveredArc = (p: Piece): number => (p.tags[T2.ca] as number | undefined) ?? 0;
export const isEmplaced = (p: Piece) => p.tags[T2.emplaced] === true;
export const isHidden = (p: Piece) => p.tags[T2.hip] === true;

/** The key of the current fire phase, as `caTurned` stores it. */
export const firePhaseKey = (env: { state: { turn: number; attacker: string; phase: string } }) => `${env.state.turn}${env.state.attacker}${env.state.phase}`;

/**
 * Why a Gun, or the unit manning it, may not fire: it turned the CA without firing this phase (SK4 3.2.4, "at the end of
 * a friendly fire phase"; so a Gun turned mid-PFPh may not fire at the new facing without case 8; ASLRB C3.22).
 */
export const caTurnedIllegal = (env: { statics: unknown; state: { turn: number; attacker: string; phase: string } }, p: Piece): string | null =>
  p.tags[T2.caTurned] === firePhaseKey(env) ? `It turned its Covered Arc without firing, which ends its fire this phase (${ruleRef({ statics: env.statics }, 'SK4 3.2.4, 3.3.2', 'ASLRB C3.22')})` : null;

/** The hex a Gun is in (its possessor's when held). */
export const gunHex = (env: QueryEnv, g: Piece) => hexOf(env.state, g);

/** The unit possessing a Gun, if any. */
export const gunManner = (env: QueryEnv, g: Piece): Piece | null => (g.loc.kind === 'held' ? pieceOf(env, g.loc.by) : null);

/** Every Gun piece of a side (alive), in id order. */
export const gunsOf = (env: QueryEnv, side?: string): Piece[] =>
  Object.values(env.state.pieces)
    .filter((p) => (side === undefined || p.side === side) && p.loc.kind !== 'eliminated' && gun(env, p))
    .sort((a, b) => (a.id < b.id ? -1 : 1));

export const gunById = (env: QueryEnv, id: PieceId): Piece => {
  const p = pieceOf(env, id);
  if (!gun(env, p)) throw new Error(`${id} is not a Gun`);
  return p;
};

/**
 * A weapon that fires through the To Hit process, described as a Gun: a Gun's own def, or a Light
 * Mortar SW (SK4 4.5) as a 360° small-target Mortar Gun with its counter's caliber, range, ROF and
 * Special Ammo, marked `light`. Null for anything else.
 */
export function ordnanceOf(env: QueryEnv, p: Piece): GunDef | null {
  const g = gun(env, p);
  // Full ASL: a limbered Gun fires (if at all) as its limbered side prints it (ASLRB C10.24); no Starter Kit Gun is limbered.
  if (g) return p.tags[LIMBERED_TAG] !== undefined ? env.query('gun.limberedView', { gun: p.id }, g) : g;
  const d = defOf(env, p);
  if (d.kind === 'vehicle') {
    // A vehicle's Main Armament (SK4 7.2) seen as a Gun: the vehicle piece is the weapon, its turret type the mount.
    if (!d.ma) return null;
    // Full ASL: an Anti-Tank Rifle MA (the Carrier B's BATR, ASLRB British Vehicle Note Q): the ATR row of the To Hit Table
    // and the ATR To Kill numbers, Vehicle Target Type and AP only, 12 hexes ("[12]TH"), its "1" Multiple ROF; no Starter
    // Kit vehicle has one.
    if (d.ma.type === 'ATR')
      return {
        id: d.id,
        nationality: d.nationality,
        kind: 'gun',
        type: 'ATR',
        caliber: d.ma.caliber,
        ...(d.ma.rof ? { rof: d.ma.rof } : {}),
        m: 0,
        targetSize: 'normal',
        mount: d.turret,
        qsu: false,
        gunshield: false,
        ammo: { he: false, ap: true },
        ...(d.ma.maxRange !== undefined ? { maxRange: d.ma.maxRange } : {}),
        // "with one FP as Small Arms Fire" vs Personnel (ASLRB C13.24), fired as its IFE.
        ...(d.ma.ife ? { ife: d.ma.ife } : {}),
        noIntensive: true,
        b: d.ma.b ?? 12,
        repair: 1,
        vehicle: true,
      };
    return {
      id: d.id,
      nationality: d.nationality,
      kind: 'gun',
      type: d.ma.type === 'MG' ? 'MG' : 'AT',
      caliber: d.ma.caliber,
      ...(d.ma.barrel ? { barrel: d.ma.barrel } : {}),
      ...(d.ma.rof ? { rof: d.ma.rof } : {}),
      ...(d.ma.ife ? { ife: d.ma.ife } : {}),
      // Full ASL: a MG MA's maximum range for To Hit purposes (ASLRB A9.61; the M16 MGMC's "[16]TH"), none in the Starter Kit.
      ...(d.ma.maxRange !== undefined ? { maxRange: d.ma.maxRange } : {}),
      m: 0,
      targetSize: 'normal',
      mount: d.turret,
      qsu: false,
      gunshield: false,
      ammo: d.ma.ammo,
      ...(d.ma.specialAmmo?.length ? { specialAmmo: d.ma.specialAmmo } : {}),
      ...(d.ma.noIntensive ? { noIntensive: true } : {}),
      ...(d.ma.b !== undefined ? { b: d.ma.b } : {}),
      repair: 1,
      vehicle: true,
    };
  }
  if (d.kind === 'sw' && d.vehicleSa) {
    // Full ASL: a vehicle's ordnance Secondary Armament (ASLRB D1.34), a Gun of its own fired by the vehicle that holds it: a
    // bow SA is NT, a turret SA turns with the MA's turret (the Starter Kit has no SA).
    const h = p.loc.kind === 'held' ? env.state.pieces[p.loc.by] : undefined;
    const hd = h ? defOf(env, h) : undefined;
    return {
      id: d.id,
      nationality: d.nationality,
      kind: 'gun',
      type: d.vehicleSa.type,
      caliber: d.ordnance?.caliber ?? 0,
      ...(d.ordnance?.barrel ? { barrel: d.ordnance.barrel } : {}),
      m: 0,
      targetSize: 'normal',
      mount: d.vehicleSa.mount === 'B' || hd?.kind !== 'vehicle' ? 'NT' : hd.turret,
      qsu: false,
      gunshield: false,
      ammo: d.vehicleSa.ammo,
      ...(d.vehicleSa.rof ? { rof: d.vehicleSa.rof } : {}),
      ...(d.b !== undefined ? { b: d.b } : {}),
      repair: 1,
      vehicle: true,
      sa: true,
    };
  }
  if (d.kind === 'sw' && d.latw) {
    // A LATW (SK4 4.4): HEAT on its own To Hit Table; no Covered Arc, ROF or Intensive Fire.
    return {
      id: d.id,
      nationality: d.nationality,
      kind: 'gun',
      type: d.type as GunType,
      caliber: 0,
      m: 0,
      targetSize: 'small',
      mount: '360',
      qsu: true,
      gunshield: false,
      ammo: { he: false, ap: false },
      maxRange: d.range,
      noIntensive: true,
      light: true,
      latw: { th: d.latw.th, fp: d.fp, ...(d.x !== undefined ? { x: d.x } : {}), ...(d.latw.tk !== undefined ? { tk: d.latw.tk } : {}) },
      // Its Special Ammo (the BAZ 45's WP, ASLRB C13.46), with a Depletion Number as a Gun's (C8.9).
      ...(d.latw.specialAmmo ? { specialAmmo: d.latw.specialAmmo } : {}),
      // A PIAT has a B# instead of an X#: it malfunctions and is repaired like a MG (SK4 4.4.5).
      ...(d.b !== undefined ? { b: d.b } : {}),
      ...(d.repair !== undefined ? { repair: d.repair } : {}),
      ...(d.removeOnRepair6 ? { removeOnRepair6: true } : {}),
    };
  }
  if (d.kind === 'sw' && d.type === 'ATR') {
    // An Anti-Tank Rifle (SK4 4.4.4): a LATW on the chart's "All ATR" row, Vehicle Target Type and AP
    // only, 12 hexes and no long range; vs Infantry it is a 1 FP SW on the IFT instead.
    return {
      id: d.id,
      nationality: d.nationality,
      kind: 'gun',
      type: 'ATR',
      caliber: 0,
      m: 0,
      targetSize: 'small',
      mount: '360',
      qsu: true,
      gunshield: false,
      ammo: { he: false, ap: true },
      maxRange: d.range,
      noIntensive: true,
      light: true,
      // No B# printed: normal breakdown on a 12 (SK4 4.4.4).
      b: d.b ?? 12,
      ...(d.repair !== undefined ? { repair: d.repair } : {}),
      ...(d.removeOnRepair6 ? { removeOnRepair6: true } : {}),
    };
  }
  // A Light Mortar (SK4 4.5), or full ASL's U.S. recoilless rifle, a SW on the C3 To Hit Table (ASLRB C12.1).
  if (d.kind !== 'sw' || (d.type !== 'MTR' && d.type !== 'RCL') || !d.ordnance) return null;
  const o = d.ordnance;
  return {
    id: d.id,
    nationality: d.nationality,
    kind: 'gun',
    type: d.type,
    caliber: o.caliber,
    ...(o.barrel ? { barrel: o.barrel } : {}),
    ...(d.rof ? { rof: d.rof } : {}),
    m: 0,
    targetSize: 'small',
    mount: '360',
    qsu: true,
    gunshield: false,
    ammo: { he: true, ap: false },
    ...(o.specialAmmo?.length ? { specialAmmo: o.specialAmmo } : {}),
    ...(o.minRange !== undefined ? { minRange: o.minRange } : {}),
    ...(o.maxRange !== undefined ? { maxRange: o.maxRange } : {}),
    ...(d.b !== undefined ? { b: d.b } : {}),
    ...(d.repair !== undefined ? { repair: d.repair } : {}),
    ...(d.removeOnRepair6 ? { removeOnRepair6: true } : {}),
    noIntensive: true,
    light: true,
  };
}

/**
 * Whether a piece fires through the To Hit process at all (a Gun, a vehicle's Main Armament, a Light Mortar, a LATW), asked
 * without the views a query applies (a limbered Gun's limbered side, ASLRB C10.24): for callers that hold only the state
 * and the statics, as the board does when it letters a side's Guns.
 */
export const isOrdnance = (env: QueryEnv, p: Piece): boolean => !!gun(env, p) || !!ordnanceOf(env, p);

/**
 * An Infantry MG seen as ordnance for a shot at an AFV (SK4 4.1): "a non-vehicular MG ... can attack an AFV as
 * Ordnance (3.2.4) using the AP TK Table after securing a hit on the VTT", on the chart's "All MG" row, within
 * its normal range. Otherwise it is an ordinary SW on the IFT, so `ordnanceOf` leaves it out and only the shot
 * code asks for this. A .50-cal/12.7mm HMG kills on the chart's 12.7 row (ASLRB A9.61, C7.32).
 */
export function mgAsOrdnance(env: QueryEnv, p: Piece): GunDef | null {
  const d = defOf(env, p);
  if (d.kind !== 'sw') return null;
  // "A non-vehicular MG (or vehicular MA MG) can attack an AFV as Ordnance" (SK4 4.1); "A vehicular-mounted MG may not attempt a
  // To Kill attack unless it is the vehicle's MA" (ASLRB D3.54).
  if (d.fixed) {
    const h = p.loc.kind === 'held' ? env.state.pieces[p.loc.by] : undefined;
    const hd = h ? defOf(env, h) : undefined;
    if (!hd || hd.kind !== 'vehicle' || !hd.maMg || d.id !== `${hd.id}.${hd.maMg.mg}`) return null;
    return { id: d.id, nationality: d.nationality, kind: 'gun', type: 'MG', caliber: 0, ...(d.rof ? { rof: d.rof } : {}), m: 0, targetSize: 'small', mount: '360', qsu: true, gunshield: false, ammo: { he: false, ap: true }, maxRange: d.range, noIntensive: true, light: true, maMg: true, b: d.b ?? 12, ...(d.repair !== undefined ? { repair: d.repair } : {}) };
  }
  if (d.type !== 'LMG' && d.type !== 'MMG' && d.type !== 'HMG') return null;
  return {
    id: d.id,
    nationality: d.nationality,
    kind: 'gun',
    type: 'MG',
    caliber: d.id.endsWith('HMG50') ? 12.7 : 0,
    ...(d.rof ? { rof: d.rof } : {}),
    m: 0,
    targetSize: 'small',
    mount: '360',
    qsu: true,
    gunshield: false,
    ammo: { he: false, ap: true },
    maxRange: d.range,
    noIntensive: true,
    light: true,
    // No B# printed: normal breakdown on a 12 (SK4 4.1).
    b: d.b ?? 12,
    ...(d.repair !== undefined ? { repair: d.repair } : {}),
    ...(d.removeOnRepair6 ? { removeOnRepair6: true } : {}),
  };
}

/** The weapon a shot through the To Hit process fires: any ordnance, or an Infantry MG aimed at an AFV (SK4 4.1). */
export const shotWeaponOf = (env: QueryEnv, p: Piece): GunDef | null => ordnanceOf(env, p) ?? mgAsOrdnance(env, p);

/** Whether a shot's weapon is an Infantry MG firing as ordnance (SK4 4.1). */
export const isMgOrdnance = (def: GunDef): boolean => def.type === 'MG' && !def.vehicle;

/** The ordnance weapon (Gun or Light Mortar) a unit possesses, if any. */
export const ordnanceHeldBy = (env: QueryEnv, unit: PieceId): Piece | undefined => swHeldBy(env.state, unit).find((w) => ordnanceOf(env, w));
/** Every Ordnance weapon a unit holds: a squad may possess two SW (SK1 4.0), two light mortars among them. */
export const allOrdnanceHeldBy = (env: QueryEnv, unit: PieceId): Piece[] => swHeldBy(env.state, unit).filter((w) => ordnanceOf(env, w));

/** Tag changes that take a Gun's acquisition away. */
export const ACQ_CLEAR = { [T2.acq]: null, [T2.acqHex]: null, [T2.acqUnits]: null, [T2.acqLevel]: null } as const;

/**
 * The tag changes that take away the acquisition a weapon holds, or none when it holds none: a weapon without an Acquired
 * Target counter has nothing to lose (SK4 6.10; ASLRB C6.5), so no clearing is recorded for it.
 */
export const acqClearOf = (p: Piece): Partial<typeof ACQ_CLEAR> =>
  p.tags[T2.acq] !== undefined || p.tags[T2.acqHex] !== undefined ? ACQ_CLEAR : {};

/** A Gun's Acquired Target counter, if it has one. */
export function acquisitionOf(g: Piece): { type: 'ITT' | 'ATT'; hex: HexId; units: PieceId[]; level: number } | null {
  const type = g.tags[T2.acq] as 'ITT' | 'ATT' | undefined;
  const hex = g.tags[T2.acqHex] as HexId | undefined;
  if (!type || !hex) return null;
  const units = String(g.tags[T2.acqUnits] ?? '').split(',').filter(Boolean);
  return { type, hex, units, level: (g.tags[T2.acqLevel] as number | undefined) ?? 1 };
}

/**
 * The hexes a scattered acquisition's units are in, the firer's choices of where the ½" counter stays (SK4 6.10:
 * "the firer may retain a ½" Acquired Target counter of his choice on one of the previously Acquired Targets"); empty
 * unless they are in more than one hex.
 */
export function acqCandidates(env: QueryEnv, g: Piece): HexId[] {
  const a = acquisitionOf(g);
  if (!a || a.type !== 'ITT') return [];
  const hexes = [...new Set(a.units.map((u) => env.state.pieces[u]).filter((p): p is Piece => !!p).map((p) => hexOf(env.state, p)).filter((h): h is HexId => !!h))].sort();
  return hexes.length > 1 ? hexes : [];
}

/** The Acquired Target counters lying in a hex, by the Guns that placed them. */
export function acquisitionsAt(env: QueryEnv, hex: HexId): { gun: Piece; type: 'ITT' | 'ATT'; units: PieceId[]; level: number }[] {
  const out: { gun: Piece; type: 'ITT' | 'ATT'; units: PieceId[]; level: number }[] = [];
  for (const p of Object.values(env.state.pieces)) {
    if (!ordnanceOf(env, p)) continue;
    const a = acquisitionOf(p);
    if (a && a.hex === hex) out.push({ gun: p, ...a });
  }
  return out.sort((a, b) => (a.gun.id < b.gun.id ? -1 : 1));
}

/**
 * A letter telling a side's Guns apart (A, B, C… by piece id, eliminated ones keeping theirs), so
 * each Gun's Acquired Target counters and fire can be traced to it on the board and in the log.
 * The letters are dealt over the side's ordnance of the scenario's OB (public: the card lists it) as well as the pieces
 * in play, so a hidden one, which the other side's view leaves out (SK4 6.4; ASLRB A12.3), shifts no letter there, and
 * both sides read the same letter for each piece before and after it is revealed.
 */
export function gunIdents(state: { pieces: Record<string, Piece> }, env: { statics: unknown }): Map<PieceId, string> {
  const out = new Map<PieceId, string>();
  const bySide = new Map<string, Set<PieceId>>();
  const add = (side: string, id: PieceId) => bySide.set(side, (bySide.get(side) ?? new Set()).add(id));
  for (const p of Object.values(state.pieces)) if (isOrdnance(env as QueryEnv, p)) add(p.side, p.id);
  const st = (env as { statics?: { scenario?: { forces?: OrderOfBattle[] }; counters?: Record<string, unknown> } }).statics;
  (st?.scenario?.forces ?? []).forEach((force, fi) =>
    force.units.forEach((u, ui) => {
      for (let n = 1; n <= u.count; n++) {
        const id = `${force.side}.${fi}.${ui}.${u.def}.${n}`;
        const probe = (def: string, pid: string): Piece => ({ id: pid as PieceId, defId: def, side: force.side, loc: { kind: 'eliminated' }, tags: {} }) as Piece;
        if (st?.counters?.[u.def] && isOrdnance(env as QueryEnv, probe(u.def, id))) add(force.side, id as PieceId);
        (u.withSw ?? []).forEach((sw, si) => {
          if (st?.counters?.[sw] && isOrdnance(env as QueryEnv, probe(sw, `${id}.sw${si + 1}`))) add(force.side, `${id}.sw${si + 1}` as PieceId);
        });
      }
    }),
  );
  for (const ids of bySide.values()) {
    [...ids].sort((a, b) => (a < b ? -1 : 1)).forEach((id, i) => out.set(id, String.fromCharCode(65 + (i % 26)) + (i >= 26 ? String(Math.floor(i / 26)) : '')));
  }
  return out;
}
/** A force of the scenario's OB, as `gunIdents` reads it (the ids `forcePieceIds` gives its pieces). */
type OrderOfBattle = { side: string; units: { def: string; count: number; withSw?: string[] }[] };
export const gunIdent = (env: QueryEnv, g: Piece): string => gunIdents(env.state, env).get(g.id) ?? '';
