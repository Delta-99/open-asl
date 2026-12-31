import type { Decision, HexId, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import { AL_HDM, HD_SETUP_DECISION, HD_SIDES_DECISION, acrossSide, armorLeaderOf, hdCrestOf, hdSetupCandidates, hexOf, humanize, isArmoredCupola, isDugInAfv, statics } from '@asl/rules';
import { t } from '../i18n';
import { hexsideScreenAngle } from './weatherView';

/*
 * Full ASL Hull Down on a Crest Line and the Dug-In AFV in the client (ASLRB D4.22-D4.221, D9.54): the MPh wheel entry for
 * the HD Maneuver Attempt, the map handles for the HD hexsides the owner picks, the setup attempts, and the counters drawn
 * with the AFV (VASL's HD counter turned to its hexsides, the Vehicle Crest on a Dug-In AFV).
 */

/** The hexsides of a mask, in order (bit k for hexside k). */
const sidesOf = (mask: number): number[] => [0, 1, 2, 3, 4, 5].filter((k) => mask & (1 << k));

/**
 * The first hexside of a contiguous run clockwise (D4.22 "contiguous"): the side whose anticlockwise neighbour is not in
 * the run. A full ring has none; side 0 then.
 */
function runStart(mask: number): number {
  return sidesOf(mask).find((k) => !(mask & (1 << ((k + 5) % 6)))) ?? 0;
}

/**
 * The VASL HD counter for an AFV's HD hexsides (D4.221) and its turn, in screen degrees clockwise: HD1 shows its one hexside
 * at the top, HD2 the top and the next clockwise, HD3 the top and both beside it. Hexside 4 is the top of an unturned hex
 * (`hexCorners.ts`); each hexside further on is 60 degrees more.
 */
export function hdCounter(sides: number, boardRotation = 0): { marker: string; angle: number } | null {
  const n = sidesOf(sides).length;
  if (!n || n > 3) return null;
  const top = n === 3 ? (runStart(sides) + 1) % 6 : runStart(sides);
  return { marker: `HD${n}`, angle: (((top - 4) * 60 + boardRotation) % 360 + 360) % 360 };
}

/**
 * How far the HD counter beneath an AFV is drawn toward its HD hexsides, as a fraction of a counter: its marked edge shows
 * past the AFV on top of it, as a player sets it at the table so the hexsides it marks can be read (D4.221).
 */
export const HD_SHIFT = 0.3;

/**
 * The counters drawn with a vehicle for these states: the HD counter beneath it, shifted toward its hexsides (`shift`, a
 * fraction of a counter along its turned top); the Vehicle Crest on a Dug-In AFV, on it ("Place a Vehicle Crest counter
 * ... on the AFV", D9.54).
 */
export function hdChits(env: QueryEnv, p: Piece, boardRotation = 0): { marker: string; angle: number; over: boolean; shift?: number }[] {
  const out: { marker: string; angle: number; over: boolean; shift?: number }[] = [];
  const hd = hdCounter(hdCrestOf(p), boardRotation);
  if (hd) out.push({ ...hd, over: false, shift: HD_SHIFT });
  // An Armored Cupola is Immobile but no Dug-In AFV: no Vehicle Crest (ASLRB D9.5, D9.53).
  if (isDugInAfv(env, p) && !isArmoredCupola(env, p)) out.push({ marker: 'Vcrest', angle: 0, over: true });
  return out;
}

/**
 * The setup wheel's hint for digging in an AFV by the scenario's rule: in full ASL the Dug-In AFV of D9.54 (HD to all Direct
 * Fire, +1 Target Size, no Hindrance, a Vehicle Crest counter); in the Starter Kit the rule's own +1 To Hit and hull-hit miss.
 */
export function digInHint(fullAsl: boolean, rule: { thDrm: number; rule?: string }): string {
  const cite = rule.rule ?? t('screen.setupHide.ssr');
  return fullAsl ? t('screen.vehicleSetup.digInHintFull', { rule: cite }) : t('screen.vehicleSetup.digInHint', { drm: rule.thDrm, rule: cite });
}

/** The stack card's line for an AFV's HD counter: the hexes beyond its hexsides (D4.221). */
export function hdCardLine(env: QueryEnv, p: Piece, hexName: (h: HexId) => string): { label: string; marker: string } | null {
  const sides = hdCrestOf(p);
  const hd = hdCounter(sides);
  const at = p.loc.kind === 'hex' ? p.loc.hex : null;
  if (!hd || !at) return null;
  const map = statics(env).map;
  const toward = sidesOf(sides).map((k) => acrossSide(map, at, k)).filter((h): h is HexId => !!h).map(hexName);
  return { label: t('game.hd.cardLine', { hexes: toward.join(', ') }), marker: hd.marker };
}

/**
 * The modifiers of `vehicle`'s HD Maneuver Attempt dr as things stand (D4.22: +2 CT Russian AFV, +1 BU, its Armor Leader's
 * or Inexperienced Crew's modifier, -1 during setup), read from the engine's own drm ("+1 BU, -1 Armor Leader"); empty when
 * none applies. A normal Armor Leader is secret (D3.41): listed only for `viewer` his owner. An Inexperienced Crew is not.
 */
export function hdDrmNotes(env: QueryEnv, vehicle: PieceId, viewer: SideId | null | undefined, setup = false): string {
  const v = env.state.pieces[vehicle];
  const secretAl = !!v && v.side !== viewer && !armorLeaderOf(env, vehicle)?.quasi;
  return env
    .explain('vehicle.hdManeuverDrm', { vehicle, setup }, 0)
    .trace.filter((n) => !n.suppressedBy && n.label && n.before !== n.after && !(secretAl && n.id === AL_HDM))
    .map((n) => n.label!)
    .join(', ');
}

/** The HD Maneuver wheel entry's hint (D4.22), naming the dr modifiers that apply to this vehicle now (`hdDrmNotes`). */
export function hdManeuverHint(env: QueryEnv, vehicle: PieceId, viewer: SideId | null | undefined, setup = false): string {
  const drm = hdDrmNotes(env, vehicle, viewer, setup);
  return drm ? t('game.hd.maneuverHint', { drm }) : t('game.hd.maneuverHintNoDrm');
}

/** The wheel entry for the HD Maneuver Attempt (D4.22): the engine's refusal greys it with its reason; else `hint`. */
export function hdManeuverEntry(check: (a: { type: 'vmove.hdManeuver' }) => string | null, hint: string): { label: string; disabled: boolean; hint: string; action: { type: 'vmove.hdManeuver' } } {
  const action = { type: 'vmove.hdManeuver' } as const;
  const why = check(action);
  return { label: t('game.hd.maneuver'), disabled: !!why, hint: why ?? hint, action };
}

/** Whether to show the entry at all: a vehicle in a hill hex that might be on a Crest Line, full ASL. */
export function hdManeuverShown(env: QueryEnv, hex: HexId | null): boolean {
  if (!hex || statics(env).scenario.ruleset !== 'full-asl') return false;
  return (statics(env).map.hex(hex)?.elevation ?? 0) >= 1;
}

export interface HdSideHandle {
  id: string;
  hex: HexId;
  angle: number;
  sides: number;
  tag: string;
  hint: string;
}

/**
 * The owner's pick of the HD hexsides after a successful attempt (D4.22 "the owner ... places a HD counter ... on up to N
 * contiguous ... hexsides"): one map handle per choice the dr allows, at the middle of its hexsides.
 */
export function hdSidesUi(env: QueryEnv, decision: Decision | null | undefined, owner: SideId | undefined, boardRotation: number, hexName: (h: HexId) => string): { hex: HexId; vehicle: PieceId; handles: HdSideHandle[] } | null {
  if (decision?.kind !== HD_SIDES_DECISION || !owner || decision.owner !== owner) return null;
  const d = decision.data as { vehicle: PieceId; hex: HexId; allowed: number; windows: number[] };
  const map = statics(env).map;
  const handles = d.windows.map((w) => {
    const sides = sidesOf(w);
    const start = runStart(w);
    const mid = sides.length === 2 ? start + 0.5 : sides.length === 3 ? start + 1 : start;
    const toward = sides.map((k) => acrossSide(map, d.hex, k)).filter((h): h is HexId => !!h).map(hexName);
    return {
      id: `hd-${w}`,
      hex: d.hex,
      angle: ((hexsideScreenAngle(Math.floor(mid), boardRotation) + (mid % 1 ? 30 : 0)) % 360 + 360) % 360,
      sides: w,
      tag: t('game.hd.sidesTag', { n: sides.length }),
      hint: t('game.hd.sidesHint', { hexes: toward.join(', ') }),
    };
  });
  return { hex: d.hex, vehicle: d.vehicle, handles };
}

/** The setup attempts (D4.221): the owner's AFV that may still make one, by hex. */
export function hdSetupUi(env: QueryEnv, decision: Decision | null | undefined, owner: SideId | undefined): { vehicles: { id: PieceId; hex: HexId }[] } | null {
  if (decision?.kind !== HD_SETUP_DECISION || !owner || decision.owner !== owner) return null;
  const vehicles = hdSetupCandidates(env, owner).map((p) => ({ id: p.id, hex: hexOf(env.state, p)! })).filter((v) => !!v.hex);
  return { vehicles };
}


/**
 * Why the setup wheel greys a vehicle's hull facing and its dig-in by the scenario's rule: an Armored Cupola has no hull to
 * face, only its turret turns (ASLRB D9.52), and is never dug in (D9.5, D9.53). Null when the entry is open.
 */
export function vehicleSetupRefusals(env: QueryEnv, v: Piece, hex: HexId): { face: string | null; digIn: string | null } {
  const why = env.query('vehicle.digIn', { vehicle: v.id, hex }, null);
  return { face: isArmoredCupola(env, v) ? t('screen.vehicleSetup.cupolaNoHull') : null, digIn: why ? humanize(env, why) : null };
}
