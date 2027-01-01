import type { HexId, PieceId, QueryEnv, SideId } from '@asl/engine';
import {
  underbellyCrossing,
  hasTrailer,
  trailerState,
  isVisibleTo,
  caAimHex,
  AMMO_NAME,
  canisterFp,
  hexName,
  ammoColumn,
  ammoKinds,
  ammoStatus,
  ammoUseIllegal,
  arcNeighbours,
  arcSpine,
  caOfSpine,
  defaultAmmo,
  isMgOrdnance,
  ordnanceOf,
  coveredArc,
  defOf,
  gun,
  hexOf,
  hexOfLoc,
  locOf,
  humanize,
  ordnanceDirectorIllegal,
  spottedDirectorIllegal,
  personnelAt,
  pieceLabel,
  latwBackblast,
  nearestSpine,
  pieceCovers,
  pieceNearestSpine,
  shotOutlook,
  shotWeaponOf,
  statics,
  smcGunHelpers,
  smcGunHolder,
  smcGunShotIllegal,
  heroChoice,
  heroWayIllegal,
  smallMortar,
  crewServedGun,
  rclPairFree,
  isHeroLike,
  vehicle,
  attackFp,
  buildAttack,
  firstFireView,
  ifeDeclaration,
  iftColumn,
  moveState,
  movingInfo,
  shotContext,
  withoutSecrets,
  type AmmoKind,
  type FireMode,
  type HexGridMap,
  type OrdnanceShot,
  type ShotOutlook,
  type TargetType,
} from '@asl/rules';
import { t, type MessageKey } from '../i18n';
import { ruleCiteIn } from './ruleCites';
import { spineCompass } from './weatherView';
import { latwToHit } from './counterNotes';
import { mayDirect } from './heatOfBattle';
import { targetDrmRange, targetOwnDrms } from './targetDrm';

/** What an original To Hit DR can cost a LATW: a BAZ/PSK is removed on its X# (SK4 4.4.1), a PIAT malfunctions on its B10 (4.4.5), a PF fires once (4.4.2). */
function latwRemoval(d: { type: string; b?: number; latw?: { x?: number } }): string {
  if (d.latw?.x !== undefined) return t('game.ordnance.removedOnX', { x: d.latw.x });
  if (d.type === 'PF') return t('game.ordnance.oneShot');
  return t('game.ordnance.malfunctionsOnB', { b: d.b ?? 12 });
}

/**
 * The ammunition an unannounced shot fires, as the engine reads it (`shotContext`): AP on the Vehicle Target Type where the
 * weapon has it, else its default (HE where it has unlimited HE).
 */
export function shotAmmo(env: QueryEnv, gunId: PieceId, targetType: TargetType, ammo?: AmmoKind): AmmoKind | null {
  const g = env.state.pieces[gunId];
  const d = g ? shotWeaponOf(env, g) : null;
  if (!g || !d) return null;
  return ammo ?? (targetType === 'VTT' && d.ammo.ap && !d.latw ? 'AP' : defaultAmmo(env, g, d));
}

/**
 * The ammunition named on a Gun Duel answer (ASLRB C2.2401): the shot's own, else what the unannounced shot fires as the
 * engine reads it (`shotAmmo`), IFE for Infantry Fire Equivalent; none for an attack on the IFT or a PF.
 */
export function gunDuelAmmo(env: QueryEnv, shot: { weapon: PieceId; targetType: TargetType; ammo?: AmmoKind } | undefined): string {
  if (!shot) return '';
  if (shot.targetType === 'IFE') return 'IFE';
  return shotAmmo(env, shot.weapon, shot.targetType, shot.ammo) ?? shot.ammo ?? '';
}

/** The hex a Gun stands in (its manning unit's when held). */
export function gunHexOf(env: QueryEnv, gunId: PieceId): HexId | null {
  const g = env.state.pieces[gunId];
  if (!g) return null;
  if (g.loc.kind === 'hex') return g.loc.hex;
  if (g.loc.kind === 'held') {
    const h = env.state.pieces[g.loc.by];
    if (h?.loc.kind === 'hex') return h.loc.hex;
    // Full ASL: a Gun en portee fired by its Passenger crew stands in its vehicle's hex (ASLRB C10.54).
    const v = h?.loc.kind === 'aboard' ? env.state.pieces[h.loc.by] : undefined;
    return v?.loc.kind === 'hex' ? v.loc.hex : null;
  }
  return null;
}

/** The hexspine a Gun in `gunHex` would point at to cover `target`, changing least from `current`; null when none does (the Gun's own hex). */
export function spineToward(env: QueryEnv, gunHex: HexId, target: HexId, current = 0): number | null {
  const map = statics(env).map;
  // A target named by its Location (a cave, an upper level) stands for its hex.
  const a = map.hex(hexOfLoc(gunHex));
  const b = map.hex(hexOfLoc(target));
  if (!a || !b || a.id === b.id) return null;
  return nearestSpine(a.cube, current, b.cube);
}

/** The Covered Arc change a shot at `target` needs: the new spine, or null when the target is already covered. */
export function caChangeFor(env: QueryEnv, gunId: PieceId, target: HexId, helper?: PieceId): number | null {
  const map = statics(env).map;
  const at = gunHexOf(env, gunId);
  const g = env.state.pieces[gunId];
  // A target named by its Location (a cave, ASLRB G11; an upper level) is turned to as its hex.
  const from = at ? map.hex(hexOfLoc(at)) : undefined;
  // Its own hex: where a rule aims it (`ordnance.ownHexAim`), else during the enemy MPh the hexside the mover came in
  // through (SK4 3.2.4, `caAimHex`); judged with the piece's own arcs (full ASL: a vehicle in Bypass, ASLRB D2.32), as the
  // engine judges the shot.
  const own = at && g && hexOfLoc(at) === hexOfLoc(target) ? env.query('ordnance.ownHexAim', { weapon: gunId, side: g.side }, null) : null;
  const aimHex = at && g ? (own && map.hex(own) ? own : caAimHex(env, hexOfLoc(at), target, g.side)) : undefined;
  const to = aimHex ? map.hex(aimHex) : undefined;
  if (!from || !g || !to || !aimHex) return null;
  // A Light Mortar or other SW has no Covered Arc to turn (SK4 4.5); nor a mortar a lone SMC fires as a light mortar (C9.2).
  if (shotWeaponOf(env, g)?.light || env.query('ordnance.asLightMortar', { weapon: gunId, ...(helper !== undefined ? { helper } : {}) }, false)) return null;
  if (pieceCovers(env, gunId, from.cube, coveredArc(g), to.cube, aimHex)) return null;
  return pieceNearestSpine(env, gunId, from.cube, coveredArc(g), to.cube, aimHex);
}

/** "N5 / O5": the two hexes a Gun's hexspine points between, for naming a Covered Arc. */
export function spineLabel(env: QueryEnv, gunHex: HexId, spine: number): string {
  const map = statics(env).map as HexGridMap;
  const h = map.hex(gunHex) ?? map.offboardHex(gunHex);
  if (!h) return t('game.ordnance.spine', { spine });
  const [a, b] = arcNeighbours(h.cube, spine).map((c) => map.atCube(c)?.id);
  // From an offboard hex only the map side has names: say which way it points instead.
  if (!a && !b) return t('game.ordnance.awayFromMap', { direction: spineCompass(statics(env).scenario, spine) });
  const name = (id: HexId | undefined) => (id ? hexName(env, id) : t('game.ordnance.off'));
  return `${name(a)} / ${name(b)}`;
}

/**
 * "N5 / O5": the two hexes a pillbox's Covered Arc hexspine points between (ASLRB B30.1). A fortification's `ca` is a
 * hex corner (0 east, clockwise), not a Gun's spine: `arcSpine` gives the spine of the same hexspine.
 */
export const pillboxArcLabel = (env: QueryEnv, hex: HexId, ca: number): string => spineLabel(env, hex, arcSpine(ca));

/**
 * The Covered Arc corner (`FortPlacement.ca`) a pillbox in `hex` starts with when placed: facing `target` (the map's
 * middle), so that hex is in its arc (B30.1, C3.2). Corner 0 when `target` is its own hex.
 */
export function pillboxCaToward(env: QueryEnv, hex: HexId, target: HexId): number {
  const spine = spineToward(env, hex, target);
  return spine === null ? 0 : caOfSpine(spine);
}

export interface ShotOption {
  type: TargetType;
  /** The ammunition announced; undefined fires the default (HE, or AP for a Gun without unlimited HE). */
  ammo?: AmmoKind;
  /** A LATW fired from inside a building: take the Backblast (true) or the +2 To Hit DRM (false), SK4 4.4.3. */
  backblast?: boolean;
  label: string;
  hint: string;
  available: boolean;
  /** The leader whose leadership DRM modifies this shot's To Hit DR (`directedShotOptions`). */
  director?: PieceId;
  /** Full ASL: a Deliberate Immobilization attempt (ASLRB C5.7, Case G). */
  deliberateImmobilization?: true;
  /** Full ASL Spotted Fire: the mortar's Spotter (ASLRB C9.3; `spottedShotOptions`). */
  spotter?: PieceId;
  /** Full ASL: the shot credited one MP of the moving vehicle's Location, for a series at a worse Case J (ASLRB C6.17). */
  mpSplit?: true;
  /** Full ASL: the firing vehicle's Armor Leader directs the shot (ASLRB D3.44; `armorLeaderShotOptions`). */
  armorLeader?: true;
  /** Full ASL: an Underbelly Hit attempt at an AFV crossing a wall or bocage hexside (ASLRB D4.3; `underbellyShotOptions`). */
  underbelly?: true;
  /** Full ASL: the shot aims at the trailer the target vehicle tows (ASLRB C10.41; `trailerShotOptions`). */
  trailer?: true;
}

/**
 * Defensive First Fire at an AFV crossing a wall or bocage hexside (full ASL, ASLRB D4.3): each Vehicle Target Type shot
 * (and its Deliberate Immobilization twin, D4.31) again as an Underbelly Hit attempt, greyed with the engine's reason when
 * the Gun may not make one (beyond six hexes of the hex entered, higher than it, outside the AFV's VCA). Listed only while
 * an AFV is crossing such a hexside.
 */
export function underbellyShotOptions(env: QueryEnv, gunId: PieceId, mode: FireMode, options: ShotOption[]): ShotOption[] {
  const g = env.state.pieces[gunId];
  const ms = moveState(env);
  if (!g || !ms?.hex || (mode !== 'first' && mode !== 'subsequentFirst') || !underbellyCrossing(env)) return options;
  const ca = caChangeFor(env, gunId, ms.hex);
  const out: ShotOption[] = [];
  for (const o of options) {
    out.push(o);
    if (o.type !== 'VTT' || o.mpSplit) continue;
    const shot = { weapon: gunId, target: ms.hex, targetType: 'VTT' as const, ...(o.ammo ? { ammo: o.ammo } : {}), ...(ca !== null ? { ca } : {}), ...(o.deliberateImmobilization ? { deliberateImmobilization: true as const } : {}), underbelly: true as const };
    const why = o.available ? env.query('ordnance.illegal', { shot, mode, side: g.side, moving: ms.units }, null) : null;
    out.push({
      ...o,
      underbelly: true,
      label: t('game.ordnance.underbelly', { shot: o.label }),
      hint: !o.available ? o.hint : why ? humanize(env, why) : t('game.ordnance.underbellyHint'),
      available: o.available && !why,
    });
  }
  return out;
}

/**
 * Full ASL (ASLRB C10.41): each Vehicle Target Type shot again aimed at the trailer an enemy vehicle tows (+3, through a side
 * Target Facing only), listed while the firer's side sees such a vehicle with a trailer that can still be hit, and only for
 * Direct Fire ordnance (no mortar, no MG). Whether the target allows it (its side Target Facing, Hull Down, a destroyed trailer)
 * is told when it is aimed at, or at once against a moving vehicle (`caseJShotLimits`).
 */
export function trailerShotOptions(env: QueryEnv, gunId: PieceId, options: ShotOption[]): ShotOption[] {
  const g = env.state.pieces[gunId];
  const d = g ? shotWeaponOf(env, g) : null;
  if (!g || !d || statics(env).scenario.ruleset !== 'full-asl' || d.type === 'MTR' || d.type === 'MG') return options;
  const towing = Object.values(env.state.pieces).some((p) => p.side !== g.side && p.loc.kind === 'hex' && hasTrailer(env, p) && p.tags['wreck'] !== true && trailerState(p) !== 'destroyed' && isVisibleTo(env, p, g.side));
  if (!towing) return options;
  const out: ShotOption[] = [];
  for (const o of options) {
    out.push(o);
    if (o.type !== 'VTT' || o.deliberateImmobilization || o.underbelly || o.mpSplit) continue;
    out.push({ ...o, trailer: true, label: t('game.ordnance.trailer', { shot: o.label }), hint: o.available ? t('game.ordnance.trailerHint') : o.hint });
  }
  return out;
}

/**
 * The Vehicle Target Type shots again, each credited a single MP of the moving vehicle's Location (ASLRB C6.17 "may be
 * applied in increments to a series of shots at it"): listed only in Defensive First Fire at a moving vehicle, and only
 * where that gives more shots than the fewest MP for the best Case J (never in a Gun Duel).
 */
export function splitShotOptions(env: QueryEnv, gunId: PieceId, mode: FireMode, options: ShotOption[]): ShotOption[] {
  const g = env.state.pieces[gunId];
  const ms = moveState(env);
  if (!g || !ms?.vehicle || !ms.hex || (mode !== 'first' && mode !== 'subsequentFirst' && mode !== 'fpf')) return options;
  const out: ShotOption[] = [];
  for (const o of options) {
    out.push(o);
    if (o.type !== 'VTT' || o.deliberateImmobilization || !o.available) continue;
    const ca = caChangeFor(env, gunId, ms.hex);
    const shot = { weapon: gunId, target: ms.hex, targetType: 'VTT' as const, ...(o.ammo ? { ammo: o.ammo } : {}), ...(ca !== null ? { ca } : {}), mpSplit: true as const };
    if (env.query('ordnance.mpSplitIllegal', { shot, mode, side: g.side, moving: ms.units }, 'no')) continue;
    out.push({ ...o, mpSplit: true, label: t('game.ordnance.mpSplit', { shot: o.label }), hint: t('game.ordnance.mpSplitHint') });
  }
  return out;
}

/**
 * Defensive First Fire at a moving vehicle: each Vehicle or Infantry Target Type shot (a Vehicle one's "· one MP" twin and its
 * Deliberate Immobilization one too) greyed with the engine's reason when it would be refused. The target is the moving
 * vehicle's Location, so the refusal is known before it is picked: the Infantry Target Type at a hex holding only vehicles
 * (SK4 3.2.4), a PIAT at an adjacent vehicle one level lower whichever way it is aimed (SK4 4.4.5), in full ASL C6.17 once the
 * weapon's earlier shots there have used the MP the vehicle spent in that Location ("all MF/MP thusly expended ... may be
 * applied in increments to a series of shots"), or a Deliberate Immobilization beyond six hexes (C5.71). A vehicle outside the
 * Covered Arc is asked about with the turn the click declares (`caChangeFor`): a Gun may change its CA as it fires (SK4 3.2.4;
 * ASLRB C5.1), so being outside the arc greys nothing by itself. `intensive`: the entries declare Intensive Fire.
 */
export function caseJShotLimits(env: QueryEnv, gunId: PieceId, mode: FireMode, options: ShotOption[], intensive: boolean): ShotOption[] {
  const g = env.state.pieces[gunId];
  const ms = moveState(env);
  if (!g || !ms?.vehicle || !ms.hex || (mode !== 'first' && mode !== 'subsequentFirst' && mode !== 'fpf')) return options;
  // A target outside the Covered Arc is fired at by turning the weapon first (SK4 3.2.4; ASLRB C3.22, C5.1), as the entry
  // declares it: the shot judged here turns it too.
  const ca = caChangeFor(env, gunId, ms.hex);
  return options.map((o) => {
    // The Area Target Type may yet be Spotted, Canister names its vertex and IFE is a MG's fire: judged where they are aimed.
    if ((o.type !== 'VTT' && o.type !== 'ITT') || !o.available) return o;
    const shot = {
      weapon: gunId,
      target: ms.hex!,
      targetType: o.type,
      ...(ca !== null ? { ca } : {}),
      ...(o.ammo ? { ammo: o.ammo } : {}),
      ...(o.backblast !== undefined ? { backblast: o.backblast } : {}),
      ...(intensive ? { intensive: true } : {}),
      ...(o.mpSplit ? { mpSplit: true as const } : {}),
      ...(o.deliberateImmobilization ? { deliberateImmobilization: true as const } : {}),
      ...(o.underbelly ? { underbelly: true as const } : {}),
      ...(o.trailer ? { trailer: true as const } : {}),
    };
    const why = env.query('ordnance.illegal', { shot, mode, side: g.side, moving: ms.units }, null);
    return why ? { ...o, available: false, hint: humanize(env, why) } : o;
  });
}

/**
 * The shots again, each directed by every leader in the weapon's hex: ordnance SW only (a Light Mortar, SK4 4.5 "with normal
 * leadership To Hit modification"; a LATW, SK4 4.4; ASLRB A7.531), or a Gun a special rule lets a leader direct. A leader who
 * may not direct now is listed greyed with the reason; a Gun's leaders, a hero (no leader, A15.2) and IFE (never
 * leader-modified) add nothing.
 */
export function directedShotOptions(env: QueryEnv, gunId: PieceId, options: ShotOption[]): ShotOption[] {
  const g = env.state.pieces[gunId];
  const at = gunHexOf(env, gunId);
  if (!g || !at) return options;
  // A hero counter is no leader and directs nothing (ASLRB A15.2; Q&A to A7.531 & A15.24): no entry of his.
  const leaders = personnelAt(env, at, g.side).filter((p) => defOf(env, p).kind === 'leader' && mayDirect(env, p));
  const out: ShotOption[] = [];
  for (const o of options) {
    out.push(o);
    if (o.type === 'IFE') continue;
    for (const l of leaders) {
      const why = ordnanceDirectorIllegal(env, gunId, l.id, g.side, o.type) ?? (o.spotter ? spottedDirectorIllegal(env, o.spotter, l.id) : null);
      if (why && /never a Gun/.test(why)) continue;
      const name = pieceLabel(env, l).replace(/^\S+ /, '');
      out.push({
        ...o,
        director: l.id,
        label: t('game.ordnance.directedBy', { shot: o.label, leader: name }),
        hint: !o.available ? o.hint : why ? humanize(env, why) : t('game.ordnance.directedHint', { hint: o.hint, leader: name }),
        available: o.available && !why,
      });
    }
  }
  return out;
}

/** The hint of a weapon's "Fire …" menu: a SW fired as ordnance (a LATW, a Light Mortar, a MG at a vehicle) by its name, else a Gun. */
export function fireMenuHint(env: QueryEnv, weapon: PieceId): string {
  const w = env.state.pieces[weapon];
  return w && defOf(env, w).kind === 'sw' ? t('screen.gunFire.fireHintSw', { sw: pieceLabel(env, w).replace(/^\S+ /, '') }) : t('screen.gunFire.fireHint');
}

const TYPE_NAME = { ITT: 'game.ordnance.infantry', ATT: 'game.ordnance.area', IFE: 'game.ordnance.ife', VTT: 'game.ordnance.vehicle', CAN: 'game.ordnance.canister' } as const satisfies Record<TargetType, MessageKey>;

/** A shot's label: its Target Type and ammunition, and the Depletion Number of Special Ammo. */
const shotLabel = (type: (typeof TYPE_NAME)[TargetType], ammo: string, depletion: number | undefined) =>
  depletion !== undefined ? t('game.ordnance.shotLabelDepletion', { type: t(type), ammo, depletion }) : t('game.ordnance.shotLabel', { type: t(type), ammo });

/**
 * The ways a Gun can fire (SK4 3.2.4, 6.2, 6.8): each Target Type with each ammunition its counter
 * allows, then IFE. Options the Gun cannot use now stay listed, disabled, with the reason as hint:
 * AP-only Guns on the ATT, Special Ammo out of date or depleted, Smoke outside the PFPh/DFPh.
 */
export function shotOptions(env: QueryEnv, gunId: PieceId, mode: FireMode): ShotOption[] {
  const g = env.state.pieces[gunId];
  const d = g ? shotWeaponOf(env, g) : null;
  if (!g || !d) return [];
  const tables = statics(env).tables;
  const dflt = defaultAmmo(env, g, d);
  const out: ShotOption[] = [];
  // A vehicle's Main Armament may be barred outright (CE with an RST/1MT turret, Shock, Stun, disabled ...): every option says why.
  const at = hexOf(env.state, g);
  const maWhy: string | null = d.vehicle && at ? env.query('ordnance.maIllegal', { shot: { weapon: gunId, target: at, targetType: 'ITT' }, mode, side: g.side }, null) : null;
  // The Vehicle Target Type needs an enemy vehicle the side can see, or (full ASL) an enemy 5/8" "?" stack, which may hold one
  // (C3.31 "even if HIP/concealed"; A12.2): the rules then say at which target it may be declared.
  const noVehicle = Object.values(env.state.pieces).some(
    (p) =>
      p.side !== g.side &&
      p.loc.kind === 'hex' &&
      ((vehicle(env, p) && p.tags['wreck'] !== true && env.query('piece.visibleTo', { piece: p.id, viewer: g.side }, true)) || (p.loc.kind === 'hex' && env.query('ordnance.vttStack', { target: locOf(env.state, p)!, side: g.side }, null) !== null)),
  )
    ? null
    : t('game.ordnance.noVehicle');
  if (d.latw) {
    // A Bazooka: HEAT on its own To Hit Table, only at Infantry in a building or a Gun (SK4 4.4). From inside a building it
    // takes the Backblast or the +2 To Hit DRM; a PIAT has no Backblast, nor does a PTO hut (SK4 4.4.3, 8.2.1).
    const inBuilding = latwBackblast(env, gunId);
    // The hint of a shot that takes the Backblast: from a building, or as Desperation (a vehicle, pillbox, cave; C13.81).
    const backblastKey = inBuilding === 'desperation' ? 'game.ordnance.desperationBackblast' : 'game.ordnance.buildingBackblast';
    const why = ammoUseIllegal(env, g, d, 'HEAT', 'ITT', mode);
    const effect = t('game.ordnance.latwEffect', { toHit: latwToHit(d.latw.th), fp: d.latw.fp, critical: d.latw.fp * 2, removal: latwRemoval(d) });
    if (!inBuilding) out.push({ type: 'ITT', label: t('game.ordnance.heatTable', { type: d.type }), hint: why ?? effect, available: !why });
    else {
      // Full ASL Desperation (a pillbox, cave or vehicle: ASLRB C13.8, C13.81): the Backblast attack is the only way.
      if (inBuilding === 'choice') out.push({ type: 'ITT', backblast: false, label: t('game.ordnance.heatNoBackblast'), hint: why ?? t('game.ordnance.buildingDrm', { effect }), available: !why });
      out.push({ type: 'ITT', backblast: true, label: t('game.ordnance.heatBackblast'), hint: why ?? t(backblastKey, { effect }), available: !why });
    }
    // At a vehicle: the same To Hit Table, then HEAT To Kill against the Armor Factor struck (SK4 4.4).
    const vWhy = ammoUseIllegal(env, g, d, 'HEAT', 'VTT', mode) ?? noVehicle;
    const vEffect = t('game.ordnance.latwVehicleEffect', { toHit: latwToHit(d.latw.th), tk: tables.toKill(d, 'HEAT', 1) ?? '—' });
    if (!inBuilding) out.push({ type: 'VTT', label: t('game.ordnance.vehicleHeat'), hint: vWhy ?? vEffect, available: !vWhy });
    else {
      if (inBuilding === 'choice') out.push({ type: 'VTT', backblast: false, label: t('game.ordnance.vehicleHeatNoBackblast'), hint: vWhy ?? t('game.ordnance.buildingDrm', { effect: vEffect }), available: !vWhy });
      out.push({ type: 'VTT', backblast: true, label: t('game.ordnance.vehicleHeatBackblast'), hint: vWhy ?? t(backblastKey, { effect: vEffect }), available: !vWhy });
    }
    // Full ASL: the BAZ 45's WP, an Area Target Type shot on the same To Hit Table (ASLRB C13.46).
    if (statics(env).scenario.ruleset === 'full-asl' && ammoKinds(d).includes('WP')) {
      const wWhy = ammoUseIllegal(env, g, d, 'WP', 'ATT', mode);
      const st = ammoStatus(env, g, d, 'WP');
      const wEffect = t('game.ordnance.latwWpEffect', { toHit: latwToHit(d.latw.th), depletion: st.depletion ?? '—' });
      const wp = (backblast?: boolean): ShotOption => ({
        type: 'ATT',
        ammo: 'WP',
        ...(backblast !== undefined ? { backblast } : {}),
        label: backblast === undefined ? shotLabel(TYPE_NAME.ATT, AMMO_NAME.WP, st.depletion) : t(backblast ? 'game.ordnance.wpBackblast' : 'game.ordnance.wpNoBackblast', { depletion: st.depletion ?? '—' }),
        hint: wWhy ?? (backblast === undefined ? wEffect : backblast ? t(backblastKey, { effect: wEffect }) : t('game.ordnance.buildingDrm', { effect: wEffect })),
        available: !wWhy,
      });
      if (!inBuilding) out.push(wp());
      else out.push(wp(false), wp(true));
    }
    return out;
  }
  // Who takes the WP NMC: the units hit (SK4); in full ASL every unit in the Location, friendly ones too, but a non-CE CT AFV
  // (ASLRB A24.31 "All units (including friendly ones) except a non-CE, CT AFV in a Location with a WP counter").
  const placesWp = statics(env).scenario.ruleset === 'full-asl' ? t('game.ordnance.placesWpAll') : t('game.ordnance.placesWpHit');
  for (const type of ['ITT', 'ATT'] as const) {
    // An ATR fires as ordnance at vehicles only; at Infantry it is a 1 FP SW on the IFT (SK4 4.4.4).
    if (d.type === 'ATR') continue;
    // So does an Infantry MG: at anything but an AFV it fires on the IFT with its unit (SK4 4.1).
    if (isMgOrdnance(d)) continue;
    // The chart has no row for this Target Type (a Mortar on the ITT, an AP-only Gun on the ATT).
    if (tables.gunColumn(d, type) === null && !(type === 'ATT' && d.ammo.ap && !d.ammo.he)) continue;
    if (d.type === 'MTR' && type === 'ITT') continue;
    for (const ammo of ammoKinds(d)) {
      // Canister has its own entry below: it is fired at a vertex (ASLRB C8.4).
      if (ammo === 'CANISTER') continue;
      const smoke = ammo === 'SMOKE' || ammo === 'WP';
      if (type === 'ITT' && smoke) continue;
      if (type === 'ATT' && !smoke && ammo !== 'HE' && !(ammo === 'AP' && dflt === 'AP')) continue;
      const why = maWhy ?? ammoUseIllegal(env, g, d, ammo, type, mode);
      const st = ammoStatus(env, g, d, ammo);
      const col = smoke ? null : ammoColumn(env, d, ammo, type, false);
      const effect = smoke
        ? ammo === 'WP'
          ? placesWp
          : t('game.ordnance.placesSmoke')
        : t(type === 'ATT' && d.type !== 'MTR' ? 'game.ordnance.hitColumnNoRof' : 'game.ordnance.hitColumn', { column: col ?? '—' });
      const targetType = t(type === 'ITT' ? 'game.ordnance.ittHint' : smoke ? 'game.ordnance.attSmokeHint' : 'game.ordnance.attHint');
      out.push({
        type,
        ...(ammo !== dflt ? { ammo } : {}),
        label: shotLabel(TYPE_NAME[type], AMMO_NAME[ammo], st.depletion),
        hint: why ?? (st.depletion !== undefined ? t('game.ordnance.gunHintDepletion', { type: targetType, effect, depletion: st.depletion }) : t('game.ordnance.gunHint', { type: targetType, effect })),
        available: !why,
      });
    }
  }
  // The Vehicle Target Type (SK4 3.2.4): AP first, then the other rounds the weapon has; never a Mortar.
  if (d.type !== 'MTR' && tables.toHit(d, 'VTT', 1)) {
    const vttDflt: AmmoKind = d.ammo.ap ? 'AP' : dflt;
    for (const ammo of [...new Set<AmmoKind>([vttDflt, ...ammoKinds(d)])]) {
      if (ammo === 'SMOKE' || ammo === 'WP' || ammo === 'CANISTER') continue;
      const why = maWhy ?? ammoUseIllegal(env, g, d, ammo, 'VTT', mode) ?? noVehicle;
      const st = ammoStatus(env, g, d, ammo);
      const tk = (r: number) => tables.toKill(d, ammo as 'AP' | 'APCR' | 'APDS' | 'HEAT' | 'HE', r);
      out.push({
        type: 'VTT',
        ...(ammo !== vttDflt ? { ammo } : {}),
        label: shotLabel(TYPE_NAME.VTT, AMMO_NAME[ammo], st.depletion),
        hint:
          why ??
          (isMgOrdnance(d)
            ? t('game.ordnance.mgVehicleHint', { range: d.maxRange!, tk1: tk(1) ?? '—', tk6: tk(6) ?? '—', rule: ruleCiteIn(env, 'mgVehicle') })
            : t('game.ordnance.vehicleHint', { ammo: AMMO_NAME[ammo], tk1: tk(1) ?? '—', tk6: tk(6) ?? '—', tk12: tk(12) ?? '—' })),
        available: !why,
      });
      // Full ASL: the same round as a Deliberate Immobilization attempt, at +5 To Hit (ASLRB C5.7). Whether the target allows
      // it (range, Hull Down, its lowest hull AF) is told when it is aimed at.
      const tk0 = isMgOrdnance(d) ? null : tables.toKill(d, ammo as 'AP' | 'APCR' | 'APDS' | 'HEAT' | 'HE', 3);
      if (statics(env).scenario.ruleset === 'full-asl' && !isMgOrdnance(d) && tk0 !== null) {
        out.push({
          type: 'VTT',
          ...(ammo !== vttDflt ? { ammo } : {}),
          deliberateImmobilization: true,
          label: t('game.ordnance.deliberateImmobilization', { ammo: AMMO_NAME[ammo] }),
          hint: why ?? t('game.ordnance.deliberateImmobilizationHint', { tk: tk0 }),
          available: !why,
        });
      }
    }
  }
  if (d.ife) out.push({ type: 'IFE', label: t('game.ordnance.ifeLabel', { fp: d.ife }), hint: maWhy ?? t('game.ordnance.ifeHint'), available: !maWhy });
  // Full ASL Canister (ASLRB C8.4): no Target Type; its vertex is picked on the map once it is lined up.
  if (ammoKinds(d).includes('CANISTER')) {
    const why = maWhy ?? ammoUseIllegal(env, g, d, 'CANISTER', 'CAN', mode);
    const st = ammoStatus(env, g, d, 'CANISTER');
    out.push({ type: 'CAN', ammo: 'CANISTER', label: t('game.ordnance.canisterLabel', { depletion: st.depletion ?? '—', fp: canisterFp(d.caliber) }), hint: why ? humanize(env, why) : t('game.ordnance.canisterHint'), available: !why });
  }
  return out;
}

/** The shot composer's reading of a shot: the rules' own `shotOutlook`. */
export type ThPreview = ShotOutlook;

/** What a shot would need: the To Hit number, the DRM the engine would apply (hindrance apart) and the DR to beat. */
export const thPreview = (env: QueryEnv, shot: OrdnanceShot, mode: FireMode, side: SideId, moving?: PieceId[]): ThPreview => shotOutlook(env, shot, mode, side, moving);

/**
 * The hints of a lined-up Gun's "Fire at this hex" and "Preview shot" entries. An IFE shot makes no To Hit DR: it attacks on
 * the IFT like a MG (C2.29), and a Covered Arc change is a DRM on that IFT DR.
 */
export function gunShotHints(targetType: TargetType, turns: boolean): { fire: string; preview: string } {
  if (targetType === 'IFE')
    return {
      fire: turns ? 'The target is outside the Covered Arc: the Gun turns first (a DRM on the IFT)' : "Attack this hex on the IFT with the Gun's IFE: no To Hit DR",
      preview: 'Show FP, column and DRM in the panel first',
    };
  return { fire: turns ? 'The target is outside the Covered Arc: the Gun turns first (To Hit DRM)' : 'Roll To Hit against this hex', preview: 'Show the To Hit number and DRM in the panel first' };
}

/** An IFE shot as the composer shows it: an attack on the IFT, so FP, column and DRM, as the fire preview shows them. */
export interface IfePreview {
  illegal: string | null;
  fp: number;
  column: number | null;
  /** The attack's DRM, and the range over the targets with each one's own (A5.131, A22.4). */
  drm: number;
  drmRange: { lo: number; hi: number };
  parts: string[];
}

/**
 * What an IFE shot would do (ASLRB C2.29; SK4 6.8): it is resolved on the IFT like a MG, through the ordinary fire
 * procedure, with the declaration the engine builds for it (`ifeDeclaration`: the Gun alone, its Covered Arc change, the
 * second SMC firing it with its holder). The same attack the resolution reads, before the LOS is checked (A6.11).
 */
export function ifePreview(env: QueryEnv, shot: OrdnanceShot, mode: FireMode, side: SideId, moving?: PieceId[]): IfePreview {
  const illegal = env.query('ordnance.illegal', { shot, mode, side, ...(moving ? { moving } : {}) }, null);
  const ms = moving ? moveState(env) : null;
  const view = ms ? firstFireView(env, ms, shot.target) : null;
  const sc = shotContext(env, shot, mode, side, moving ? { moving, ...(view ? { movingInfo: movingInfo(env, view) } : {}) } : {});
  const decl = ifeDeclaration(env, shot, sc);
  const attack = { ...buildAttack(env, decl, mode, side, moving, view ? movingInfo(env, view) : undefined), hindrance: 0, losBlind: true };
  const fp = attackFp(env, attack);
  // A secret DRM (an unrevealed fortified building) is never previewed, as for any fire.
  const drm = withoutSecrets(env.explain('fire.drm', { attack }, 0));
  return {
    illegal,
    fp,
    column: iftColumn(env, fp),
    drm: drm.value,
    drmRange: targetDrmRange(env, attack, drm.value),
    parts: [...drm.trace.filter((t) => !t.suppressedBy && t.label).map((t) => t.label!), ...targetOwnDrms(env, attack, drm.value)],
  };
}

/**
 * How a SMC possessing a crew-served weapon may fire it (ASLRB A21.13, C9.2), for the Gun's wheel entries:
 * - `pair`: with a second SMC of his Location as a non-qualified MMC, "Fire (9-1 + 8-1, Non-Qualified)". `helpers` are those
 *   who may; with several the second is picked on the map ("+ …" until then). Greyed with the engine's reason when none may.
 * - `light`: a mortar of 82mm or less fired alone as if a light mortar, "Fire (as a light mortar: no Multiple ROF)".
 * - `hero`: a hero's mortar of 82mm or less fired by him as a hero, beside the light-mortar way (ASLRB A15.23): "Fire (as a
 *   hero: Non-Qualified, ROF less one)".
 * Empty when no SMC possesses it, or a hero possesses any other Gun (he fires it alone as any manning unit, A15.23).
 */
export interface SmcGunWay {
  kind: 'pair' | 'light' | 'hero';
  label: string;
  helpers: PieceId[];
  disabled: boolean;
  hint: string;
}
export function smcGunWays(env: QueryEnv, gunId: PieceId, mode: FireMode, side: SideId, engineWhy: string | null): SmcGunWay[] {
  const holder = smcGunHolder(env, gunId);
  if (!holder) return [];
  const why = engineWhy ? humanize(env, engineWhy) : null;
  // "9-1": the SMC's ratings, as the entry names him.
  const short = (id: PieceId) => pieceLabel(env, env.state.pieces[id]!).replace(/^\S+ /, '').split(' ')[0]!;
  if (isHeroLike(env, holder)) {
    // A hero has two ways with a mortar ≤ 82mm (ASLRB A15.23, A21.13 EXC); any other Gun he fires as its crew would.
    if (!heroChoice(env, gunId)) return [];
    // Fired as a light mortar it is a SW until its fire counter comes off: no Gun shot as a hero (ASLRB C5.6, A21.13, C9.2).
    const heroWhy = heroWayIllegal(env, gunId);
    return [
      { kind: 'light', label: 'Fire (as a light mortar: no Multiple ROF)', helpers: [], disabled: !!why, hint: why ?? `${short(holder.id)} fires it as if a light mortar: no Non-Qualified Use penalty, no Covered Arc, a leader may direct it; no Multiple ROF (ASLRB A21.13, C9.2)` },
      { kind: 'hero', label: 'Fire (as a hero: Non-Qualified, ROF less one)', helpers: [], disabled: !!(why ?? heroWhy), hint: why ?? heroWhy ?? `${short(holder.id)} fires it as a hero, as if captured and fired by an enemy crew: red TH#, +2 To Hit, B# -2, Multiple ROF less one, its Covered Arc; no heroic DRM and no leader directs it (ASLRB A15.23, A21.11)` },
    ];
  }
  const helpers = smcGunHelpers(env, gunId, mode, side);
  const out: SmcGunWay[] = [];
  const d = crewServedGun(env, env.state.pieces[gunId]);
  // Full ASL: two SMC of a recoilless rifle's nationality fire it without penalty, but neither directs other fire this Player
  // Turn (ASLRB C12.21); one who has already fired or directed other fire makes it a non-qualified shot as for any Gun.
  if (d?.type === 'RCL' && helpers.length === 1 && rclPairFree(env, gunId, holder, helpers[0]))
    return [{ kind: 'pair', label: t('screen.gunFire.rclPair', { pair: `${short(holder.id)} + ${short(helpers[0]!)}` }), helpers, disabled: !!why, hint: why ?? t('screen.gunFire.rclPairHint') }];
  if (d && smallMortar(d))
    out.push({ kind: 'light', label: 'Fire (as a light mortar: no Multiple ROF)', helpers: [], disabled: !!why, hint: why ?? `${short(holder.id)} alone fires it as if a light mortar: no Covered Arc, normal leadership, no Multiple ROF (ASLRB C9.2, A21.13)` });
  const second = helpers.length === 1 ? short(helpers[0]!) : '…';
  const pairWhy = helpers.length ? why : (why ?? (out.length ? 'No other SMC here may fire it with him (ASLRB A21.13)' : null));
  if (helpers.length || !out.length)
    out.push({
      kind: 'pair',
      label: `Fire (${short(holder.id)} + ${second}, Non-Qualified)`,
      helpers,
      disabled: !!pairWhy || !helpers.length,
      hint:
        pairWhy ??
        (helpers.length > 1
          ? `Two SMC fire it as a non-qualified MMC (ASLRB A21.13): then pick the second on the map (right-click his counter in the stack: ${helpers.map(short).join(', ')})`
          : `${short(holder.id)} and ${second} fire it as a non-qualified MMC: non-qualified and captured penalties, no leadership DRM; both have used a SW this phase (ASLRB A21.13, A21.11, A21.12)${gun(env, env.state.pieces[gunId]!)?.ife ? `; its IFE on the IFT too, B# -2 and ROF one less (C2.29)` : ''}`),
    });
  return out;
}

/**
 * The shots of one way a SMC fires his crew-served Gun, for the entry's menu (ASLRB A21.13, A15.23, C9.2): a light mortar's
 * each directed by each leader beside it (C9.2); the pair's and the hero's as the Gun's own, the pair's IFE among them
 * (C2.29 sets no crew condition on IFE). IFE is never Intensive Fire, so `intensive` leaves it out.
 */
export function smcWayShots(env: QueryEnv, gunId: PieceId, w: SmcGunWay, mode: FireMode, intensive: boolean): ShotOption[] {
  if (w.kind === 'light') return directedShotOptions(env, gunId, shotOptions(env, gunId, mode));
  return shotOptions(env, gunId, mode).filter((t) => t.type !== 'IFE' || (w.kind === 'pair' && !intensive));
}

/**
 * The label of the wheel entry that fires a weapon now, for hints that point to it: a SMC's Gun is fired by its first
 * live way ("Fire (9-1 + 8-1, Non-Qualified)", "Fire (as a light mortar: no Multiple ROF)", ASLRB A21.13, C9.2), any other
 * weapon by "Fire <weapon>"; null when nothing fires it now. `engineWhy` is the engine's refusal of the weapon in this phase.
 */
export function fireEntryLabel(env: QueryEnv, weapon: PieceId, mode: FireMode, side: SideId, engineWhy: string | null): string | null {
  if (engineWhy) return null;
  if (smcGunHolder(env, weapon)) return smcGunWays(env, weapon, mode, side, null).find((w) => !w.disabled)?.label ?? null;
  return `Fire ${pieceLabel(env, env.state.pieces[weapon]!).replace(/^\S+ /, '')}`;
}

/**
 * The leaders of a lined-up Gun shot's Location for its "Directed by" picker, each with the engine's reason he may not
 * direct it (null if he may). A SMC's Gun fired by two SMC, or by a hero as a hero, takes no leadership DRM (ASLRB A7.531,
 * A21.13, A15.23), so every leader is greyed with that reason; a light mortar may be directed (C9.2).
 */
export function gunShotDirectors(env: QueryEnv, hex: HexId, shot: { gun: PieceId; targetType: TargetType; helpers?: PieceId[]; asHero?: true }, mode: FireMode, side: SideId): { id: PieceId; label: string; why: string | null }[] {
  const helper = shot.helpers?.length ? shot.helpers[0] : undefined;
  const noDirector = (l: PieceId) =>
    helper !== undefined || shot.asHero ? smcGunShotIllegal(env, { weapon: shot.gun, targetType: shot.targetType, director: l, ...(helper !== undefined ? { helper } : {}), ...(shot.asHero ? { asHero: true as const } : {}) }, mode, side) : null;
  // A hero counter is no leader (ASLRB A15.2): not listed.
  return personnelAt(env, hex, side)
    .filter((p) => defOf(env, p).kind === 'leader' && mayDirect(env, p))
    .map((l) => ({ id: l.id, label: pieceLabel(env, l).replace(/^\S+ /, ''), why: noDirector(l.id) ?? ordnanceDirectorIllegal(env, shot.gun, l.id, side, shot.targetType) }));
}
