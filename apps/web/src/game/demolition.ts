import type { HexId, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import {
  DC_TK,
  dcSetChoices,
  dcThrowerChoices,
  dcThrownAfph,
  defOf,
  drmNotes,
  facingOf,
  hexName,
  hexOfLoc,
  humanize,
  inMotion,
  isCe,
  isCx,
  isImmobile,
  isMovingTarget,
  isSetDc,
  isVehicleDef,
  isVisibleTo,
  isWreck,
  levelOfLoc,
  locOf,
  pieceLabel as fullLabel,
  setDcDetonations,
  setDcNeed,
  setDcRecordOf,
  statics,
  throwerSpared,
  vcaOf,
  vehicle,
  type DcThrowerChoice,
  type FireDeclaration,
  type FireMode,
  type LocId,
  type SetDcDetonation,
} from '@asl/rules';

/*
 * The Thrown and Set Demolition Charge on the wheel and the map (full ASL, ASLRB A23.6, A23.7): "Throw DC" and "Throw DC at
 * <AFV>" on the target hex's wheel, the thrower used at once when only one unit can throw and otherwise chosen by handles on
 * the map, each with its X#; "Set DC" on the stack's wheel at the start of its move, the setter and an assisting leader by
 * handles; "Detonate Set DC" on the wheel of the Set DC's hex, in a friendly fire phase and in Defensive First Fire. Every
 * entry and handle is greyed with the engine's reason when it may not be made.
 */

/** One possible thrower as the player is offered it: the engine's choice, the screen's refusal, and its hex. */
export interface DcThrower extends DcThrowerChoice {
  hex: HexId;
  /** At a predesignated AFV: this thrower's own Position DRM, which hangs on his hexside (A23.5, C7.346). */
  position?: { drm: number; notes: string[] };
}

/** A Throw DC wheel entry: its target Location, the AFV it predesignates (if any), the throwers, and whether it throws, asks, or is greyed. */
export interface DcThrowEntry {
  label: string;
  target: LocId;
  vsVehicle?: PieceId;
  throwers: DcThrower[];
  /** The throwers that may throw: one throws at once, several put handles on the map. */
  live: DcThrower[];
  disabled: boolean;
  hint: string;
}

const sign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

/** The AFVs at `target` a DC may be Thrown at by predesignating them (A23.5): enemy, seen, armored, not a wreck. */
export function dcAfvTargets(env: QueryEnv, target: LocId, side: SideId): Piece[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.side !== side && p.loc.kind === 'hex' && locOf(env.state, p) === target && isVehicleDef(defOf(env, p)) && !isWreck(p) && !vehicle(env, p)?.unarmored && isVisibleTo(env, p, side))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
}

/**
 * The Position DRM a DC Thrown by `thrower` at the AFV `v` takes (A23.5, C7.346): +2 Thrown, +1 in the AFPh not as
 * Opportunity Fire, +2 Motion, +1 CX thrower, +1 CE, +1 through the hull front, -1 the hull rear (rear from its own hex),
 * -2 Immobile, and the full ASL terms the engine adds (Non-Stopped or concealed +2, OT -2, Case B). As the engine sums it.
 */
export function dcThrowPositionDrm(env: QueryEnv, dc: PieceId, thrower: PieceId, v: PieceId, mode: FireMode, moving = false): { drm: number; notes: string[] } {
  const t = env.state.pieces[thrower];
  const p = env.state.pieces[v];
  const d = p ? vehicle(env, p) : null;
  const from = t ? locOf(env.state, t) : null;
  const at = p ? locOf(env.state, p) : null;
  if (!t || !p || !d || !from || !at) return { drm: 0, notes: [] };
  const map = statics(env).map;
  const same = hexOfLoc(from) === hexOfLoc(at);
  const facing = same ? 'rear' : facingOf(map.hex(hexOfLoc(at))!.cube, vcaOf(p), map.hex(hexOfLoc(from))!.cube, d.af.hull);
  const notes: string[] = [];
  let drm = 0;
  const add = (n: number, label: string) => {
    drm += n;
    notes.push(label);
  };
  if (inMotion(p)) add(2, '+2 Motion');
  if (isCx(t)) add(1, '+1 CX thrower');
  if (isCe(p)) add(1, '+1 CE');
  if (facing === 'front') add(1, '+1 hull front');
  if (facing === 'rear') add(-1, same ? '-1 rear (from its own hex)' : '-1 hull rear');
  if (isImmobile(p)) add(-2, '-2 Immobile');
  const afph = dcThrownAfph(env, mode, thrower, dc);
  const more = env.explain('dc.position.drm', { dc, vehicle: v, from, facing, moving: moving || isMovingTarget(p), sameHexBypass: false, thrown: true, afph }, 0);
  drm += more.value;
  for (const x of drmNotes(more)) if (x.label) notes.push(x.label.replace(/ \(ASLRB [^)]*\)$/, ''));
  return { drm, notes };
}

/** "uL5" or "uK5 level 1" or "the pillbox in uK5": a Location as the wheel names it. */
export function locWords(env: QueryEnv, loc: LocId): string {
  const hex = hexName(env, hexOfLoc(loc));
  if (loc.endsWith(':pb')) return `the pillbox in ${hex}`;
  const lv = levelOfLoc(loc);
  return lv ? `${hex} level ${lv}` : hex;
}

/** What a Throw risks and does, said once in each enabled hint (A23.6, A23.62, A23.4). */
function throwWords(env: QueryEnv, t: DcThrower, mode: FireMode, name: string): string {
  const from = locOf(env.state, env.state.pieces[t.unit]!)!;
  const afph = dcThrownAfph(env, mode, t.unit, t.dc);
  const spared = throwerSpared(env, from, t.decl.target);
  const own = spared
    ? 'his own Location, two or more levels above, is not attacked (ASLRB A23.6 EXC)'
    : `then his own Location ${locWords(env, from)} is attacked too, ${afph ? '+3 +1' : '+3'}, every unit there (ASLRB A23.6)`;
  return `${name} throws it (X# ${t.x}: an Original DR ≥ ${t.x} on the first attack malfunctions, no attack; ASLRB A23.4): ${own}; 30 FP, no leadership or Hindrance (A23.1); a SW use, his one FT/DC of the Player Turn (A22.3)`;
}

/**
 * The Throw DC entries for `side` at the Location `target` (A23.6, A23.5): "Throw DC" and "Throw DC at <AFV>" for each AFV
 * there it sees. `refusal` is the screen's verdict on a declaration (the Defensive First Fire limits included); `name` a
 * unit's short name; `env` the side's view. None when no unit of the side holds a DC within a hex of the target.
 */
export function dcThrowEntries(
  env: QueryEnv,
  target: LocId,
  mode: FireMode,
  side: SideId,
  refusal: (d: FireDeclaration) => string | null,
  name: (id: PieceId) => string,
  opts: { moving?: PieceId[] } = {},
): DcThrowEntry[] {
  const throwersFor = (vehicleId?: PieceId): DcThrower[] =>
    dcThrowerChoices(env, target, mode, side, { ...(vehicleId ? { vehicle: vehicleId } : {}), ...(opts.moving ? { moving: opts.moving } : {}) }).map((c) => ({
      ...c,
      why: refusal(c.decl),
      hex: hexOfLoc(locOf(env.state, env.state.pieces[c.unit]!)!),
      ...(vehicleId ? { position: dcThrowPositionDrm(env, c.dc, c.unit, vehicleId, mode, !!opts.moving?.includes(vehicleId)) } : {}),
    }));
  const entry = (label: string, vehicleId: PieceId | undefined, lead: (t: DcThrower | null) => string): DcThrowEntry | null => {
    const throwers = throwersFor(vehicleId);
    if (!throwers.length) return null;
    const live = throwers.filter((t) => !t.why);
    let hint: string;
    if (!live.length) {
      const reasons = [...new Set(throwers.map((t) => t.why!))];
      hint = reasons.length === 1 ? reasons[0]! : throwers.map((t) => `${name(t.unit)}: ${t.why}`).join(' · ');
    } else if (live.length === 1) hint = `${lead(live[0]!)}${throwWords(env, live[0]!, mode, name(live[0]!.unit))}`;
    else
      hint = `${lead(null)}Choose the thrower on the map: ${live.map((t) => `${name(t.unit)} X# ${t.x}${t.position ? `, Position DR ${positionWords(t.position)}` : ''}`).join('; ')}. Then the thrower's own Location is attacked too, +3${live.some((t) => dcThrownAfph(env, mode, t.unit, t.dc)) ? ' +1' : ''}, every unit there, unless it is two or more levels above (ASLRB A23.6)`;
    return { label, target, ...(vehicleId ? { vsVehicle: vehicleId } : {}), throwers, live, disabled: live.length === 0, hint };
  };
  const out: DcThrowEntry[] = [];
  const plain = entry('Throw DC', undefined, (t) => {
    const afph = t ? dcThrownAfph(env, mode, t.unit, t.dc) : false;
    return `The 30 FP column at ${locWords(env, target)}, +2${afph ? ' +1 (AFPh, ASLRB A23.62)' : ''} and its TEM, every enemy unit there${mode === 'first' ? ' that is moving (A8.1)' : ''}; an AFV there is not harmed unless predesignated (Q&A to A23.6). `;
  });
  if (!plain) return [];
  out.push(plain);
  for (const v of dcAfvTargets(env, target, side)) {
    const e = entry(`Throw DC at ${name(v.id)}`, v.id, (t) => {
      // Each thrower's Position DRM is his own (his hexside decides hull front or rear): one thrower's in the hint, several on their handles.
      const pos = t?.position ? ` ${positionWords(t.position)}` : ' (each thrower\'s own, on his handle)';
      return `Predesignate the AFV: a Position DR${pos}: ≤ 5 its Aerial AF, 6–8 its AF, then a To Kill DR on TK ${DC_TK} (+1 rear); 9–11 a new DR vs its Vulnerable crew; ≥ 12 Area Fire vs the other unarmored units there (ASLRB A23.5, C7.346). `;
    });
    if (e) out.push(e);
  }
  return out;
}

/** "+1 (-1 hull rear, +2 Thrown DC)": a thrower's Position DRM and its terms. */
const positionWords = (p: { drm: number; notes: string[] }) => `${sign(p.drm)}${p.notes.length ? ` (${p.notes.join(', ')})` : ''}`;

/** A thrower's, setter's or leader's handle on the map: at its counter, its need on the tag, greyed with the reason. */
export interface DcHandle {
  id: string;
  unit: PieceId;
  hex: HexId;
  angle: number;
  tag: string;
  disabled: boolean;
  hint: string;
}

/** Fan several handles of one hex across its lower half (as the MOL thrower's) so they do not cover each other. */
function fan<T extends { hex: HexId }>(xs: T[]): number[] {
  const perHex = new Map<HexId, number>();
  const counts = new Map<HexId, number>();
  for (const x of xs) counts.set(x.hex, (counts.get(x.hex) ?? 0) + 1);
  return xs.map((x) => {
    const k = perHex.get(x.hex) ?? 0;
    perHex.set(x.hex, k + 1);
    const n = counts.get(x.hex)!;
    return n > 1 ? 120 + (120 * k) / (n - 1) : 180;
  });
}

/** The handles of a Throw entry's throwers, each with its X#, or greyed with the engine's reason. */
export function dcThrowHandles(env: QueryEnv, entry: DcThrowEntry, mode: FireMode, name: (id: PieceId) => string): (DcHandle & { decl: FireDeclaration })[] {
  const angles = fan(entry.throwers);
  return entry.throwers.map((t, i) => ({
    id: `dct-${t.unit}-${t.dc}`,
    unit: t.unit,
    hex: t.hex,
    angle: angles[i]!,
    tag: t.why ? `${name(t.unit)} · NO THROW` : `${name(t.unit)} · X# ${t.x}${t.position ? ` · Position ${sign(t.position.drm)}` : ''}`,
    disabled: !!t.why,
    hint: t.why ?? `${t.position ? `Position DR ${positionWords(t.position)} (ASLRB A23.5, C7.346). ` : ''}${throwWords(env, t, mode, name(t.unit))}`,
    decl: t.decl,
  }));
}

// ---------------------------------------------------------------- Setting a DC (A23.7)

export interface SetDcSetter {
  unit: PieceId;
  dc: PieceId;
  hex: HexId;
  need: number;
  why: string | null;
}
/** The "Set DC" entry of one Location: who may Set, who may assist, and whether it Sets at once, asks, or is greyed. */
export interface SetDcEntry {
  label: string;
  loc: LocId;
  setters: SetDcSetter[];
  live: SetDcSetter[];
  /** Leaders there who could assist the first live setter, each with his drm or the reason he may not. */
  leaders: { unit: PieceId; drm: number; why: string | null }[];
  disabled: boolean;
  hint: string;
}

const SET_WORDS =
  'It spends all of its MF in this Location, as Hazardous Movement (-2 to attacks on it, no FFMO/FFNAM), never Assault Movement; after the Defensive First Fire on it, a dr ≤ its US# (squad 3, HS or crew 2, SMC 1) Sets it, unless it is broken or pinned by then. It may be detonated from a subsequent Player Turn, by this unit alone, 2–6 hexes away in LOS (ASLRB A23.7, A4.62, A1.6)';

/** The Set DC entry for `side`'s units in `loc` (A23.7), or null when none of them holds a DC. `env` is the side's view. */
export function setDcEntry(env: QueryEnv, loc: LocId, side: SideId, name: (id: PieceId) => string): SetDcEntry | null {
  const c = dcSetChoices(env, loc, side);
  if (!c.setters.length) return null;
  const hex = hexOfLoc(loc);
  const setters = c.setters.map((s) => ({ unit: s.unit, dc: s.dc, hex, need: s.need, why: s.why ? humanize(env, s.why) : null }));
  const live = setters.filter((s) => !s.why);
  const leaders = c.leaders.filter((l) => !l.why || live.length);
  let hint: string;
  if (!live.length) {
    const reasons = [...new Set(setters.map((s) => s.why!))];
    hint = reasons.length === 1 ? reasons[0]! : setters.map((s) => `${name(s.unit)}: ${s.why}`).join(' · ');
  } else if (live.length === 1 && !leaders.some((l) => !l.why)) hint = `${name(live[0]!.unit)} Sets the DC (dr ≤ ${live[0]!.need}). ${SET_WORDS}`;
  else hint = `Choose on the map: ${live.length > 1 ? `the setter (${live.map((s) => `${name(s.unit)} dr ≤ ${s.need}`).join(', ')})` : `${name(live[0]!.unit)} (dr ≤ ${live[0]!.need})`}${leaders.some((l) => !l.why) ? ', then whether a leader assists (he spends all his MF with it; his modifier helps the dr)' : ''}. ${SET_WORDS}`;
  return { label: 'Set DC (all MF, Hazardous Movement)', loc, setters, live, leaders, disabled: !live.length, hint };
}

/** The setter handles of a Set DC entry, each with its dr need, greyed with the engine's reason. */
export function setDcSetterHandles(entry: SetDcEntry, name: (id: PieceId) => string): DcHandle[] {
  const angles = fan(entry.setters);
  return entry.setters.map((s, i) => ({
    id: `dcs-${s.unit}-${s.dc}`,
    unit: s.unit,
    hex: s.hex,
    angle: angles[i]!,
    tag: s.why ? `${name(s.unit)} · NO` : `${name(s.unit)} · dr ≤ ${s.need}`,
    disabled: !!s.why,
    hint: s.why ?? `${name(s.unit)} Sets the DC: dr ≤ ${s.need} (its US#). ${SET_WORDS}`,
  }));
}

/**
 * The leader handles once the setter is chosen (A23.7): each leader there with the need his drm gives, greyed with the engine's
 * reason (`check` validates the Setting with him), and a "no leader" handle.
 */
export function setDcLeaderHandles(env: QueryEnv, entry: SetDcEntry, setter: SetDcSetter, name: (id: PieceId) => string, check: (leader: PieceId) => string | null): DcHandle[] {
  const hs = entry.leaders.map((l) => {
    const why = check(l.unit);
    const n = setDcNeed(env, setter.unit, l.unit);
    return {
      id: `dcl-${l.unit}`,
      unit: l.unit,
      hex: setter.hex,
      angle: 0,
      tag: why ? `${name(l.unit)} · NO` : `${name(l.unit)} assists (${sign(n.drm)}): dr ≤ ${n.need}`,
      disabled: !!why,
      hint: why ?? `${name(l.unit)} assists: his ${sign(n.drm)} modifies the dr, so ${name(setter.unit)} Sets it on a dr ≤ ${n.need}; he spends all his MF there too, as Hazardous Movement, and is no detonator (ASLRB A23.7, A10.7; Q&A to A23.7)`,
    };
  });
  const angles = fan([...hs, { hex: setter.hex }]);
  const out = hs.map((h, i) => ({ ...h, angle: angles[i]! }));
  out.push({ id: 'dcl-none', unit: setter.unit, hex: setter.hex, angle: angles[hs.length]!, tag: `no leader: dr ≤ ${setter.need}`, disabled: false, hint: `${name(setter.unit)} Sets it alone: dr ≤ ${setter.need} (its US#)` });
  return out;
}

// ---------------------------------------------------------------- Detonation (A23.7, A23.71)

/** A "Detonate Set DC" entry on the wheel of the Set DC's hex: its detonator and NTC need, or greyed with the reason. */
export interface DetonateEntry {
  dc: PieceId;
  label: string;
  disabled: boolean;
  hint: string;
}

/** The detonation entries for the Set DC of `side` in `hex` (A23.7, A23.71). `env` is the owner's view. */
export function detonateEntries(env: QueryEnv, side: SideId, hex: HexId, name: (id: PieceId) => string): DetonateEntry[] {
  const here = setDcDetonations(env, side).filter((d) => hexOfLoc(d.loc) === hex);
  return here.map((d) => {
    const where = here.length > 1 || levelOfLoc(d.loc) || d.loc.endsWith(':pb') ? ` (${locWords(env, d.loc)})` : '';
    const who = d.detonator ? ` · ▸ ${name(d.detonator)}${d.need !== null ? `: NTC ${d.need}` : ''}` : '';
    return { dc: d.dc, label: `Detonate Set DC${where}${who}`, disabled: !!d.why, hint: d.why ? humanize(env, d.why) : detonateHint(env, d, name) };
  });
}

function detonateHint(env: QueryEnv, d: SetDcDetonation, name: (id: PieceId) => string): string {
  const x = setDcRecordOf(env, d.dc)?.x ?? 12;
  const ntc = d.morale !== null ? `a NTC, DR ≤ ${d.need} (Morale ${d.morale}${d.drm ? `, ${sign(d.drm)} leadership` : ''})` : 'a NTC';
  return `${d.detonator ? name(d.detonator) : 'Its detonator'} takes ${ntc}; pass or fail it is his SW use and his one FT/DC of the Player Turn. Passed, the Set DC attacks the enemy units in ${locWords(env, d.loc)} on the 36+ column (16 vs concealed) at -3, no TEM; DR + 1 per enemy unit there ≥ ${x} malfunctions; a Final KIA rubbles a building Location; it leaves 12 Residual FP in Defensive First Fire (ASLRB A23.7, A23.71; Q&A to A23.7)`;
}

// ---------------------------------------------------------------- the stack card

/**
 * The stack card's line for a Set DC (A23.7, A23.72): its detonator and need for its owner, what it is for the enemy. `env` is
 * the viewer's: only the owner's record carries its X# (and detonator), so a view without them is the enemy's.
 */
export function setDcCardLine(env: QueryEnv, p: Piece): string | null {
  if (!isSetDc(p)) return null;
  const r = setDcRecordOf(env, p.id);
  const base = '36 FP on the IFT at -3, no TEM (16 column vs concealed); never Recovered; removed by Set DC Clearance (ASLRB A23.71, A23.72, B24.75)';
  if (!r || (r.x === undefined && r.detonator === undefined && !r.choose)) return `Set DC of the enemy: detonated by a unit of theirs 2–6 hexes away in LOS on a NTC; ${base}`;
  const hidden = r.hidden && !r.revealed ? '; hidden from the enemy until Searched or detonated (ASLRB A23.72, A12.152)' : '';
  if (r.choose) return `Set DC: record which HS keeps its detonation (right-click its hex) (Q&A to ASLRB A23.7); ${base}${hidden}`;
  const det = r.detonator ? env.state.pieces[r.detonator] : undefined;
  if (!r.detonator || !det || det.loc.kind !== 'hex') return `Set DC: no unit may detonate it, its detonator is gone and the ability is never transferred (Q&A to ASLRB A23.7); ${base}${hidden}`;
  const d = setDcDetonations(env, r.side).find((x) => x.dc === p.id);
  const range = statics(env).map.distance(det.loc.hex, hexOfLoc(r.loc));
  const sub = r.setIn ? ` · Set on Turn ${r.setIn.turn}` : ' · Set before play';
  return `Set DC (ASLRB A23.7): detonator ${fullLabel(env, det).replace(/^\S+ /, '')} in ${hexName(env, det.loc.hex)}, ${range} hex${range === 1 ? '' : 'es'} away${d?.need !== null && d?.need !== undefined ? `, NTC ≤ ${d.need}` : ''}; malfunctions on DR + 1 per enemy unit here ≥ ${r.x ?? 12}${sub}; ${base}${hidden}`;
}

