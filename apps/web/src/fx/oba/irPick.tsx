import type { ReactNode } from 'react';
import type { Action, HexId, QueryEnv, SideId } from '@asl/engine';
import { IR_MORTAR_ACTION, OBA_IR_ACTION, STARSHELL_ACTION, starshellHexes, starshellIllegal, starshellUnitIllegal, PLANE_EDGE_ACTION, PLANE_SIGHT_ACTION, SIGHTING_ML, batteryState, hexNamer, irHexes, locOf, mistakeCorrectionHexes, mortarIrActionIllegal, obaBattery, obaDirector, obaIrIllegal, observerLoc, pieceLabel, planeEdgeHexes, planeEdgeIllegal, planeHex, planeKnownEnemyHexes, planeSeesFrom, planeSightIllegal, shotWeaponOf, sightingTarget, statics, type IrMethod, type LocId } from '@asl/rules';
import { t } from '../../i18n';
import { HexMark, HexNote, Shade } from './ObaBoardFx';
import type { Geom } from './obaGeom';

/*
 * The picks on the map for an IR (ASLRB E1.932) and for the Observation Plane's Sighting TC (E7.61). An IR's hex is
 * clicked first, then its method: only the methods the rules allow for that hex are offered, method 2 first. The plane's
 * Friendly Board Edge hex is clicked first, then the hex of its planned Blast Area. Its owner, at will (E7.61), or a
 * Mistaken Attack's controller (E7.62) clicks the edge hex he moves the plane to: the hexes of the Known enemy units, or
 * those the Correction may go to, that it would see are ringed. Every hex is checked by the
 * rules' own reasons, shown on the hovered hex.
 */

type Submit = Omit<Action, 'side' | 'decisionId'>;

/** The pick: `battery` is the battery's id, or a mortar's piece id for its own IR. */
export interface ExtraPick {
  battery: string;
  mode: 'ir' | 'mortarIr' | 'starshell' | 'planeEdge' | 'planeTarget' | 'planeMove';
  /** The plane's edge hex, once chosen. */
  edge?: HexId;
  /** An IR's hex chosen where both methods may place it: the method is asked next. */
  hex?: HexId;
}

export const EXTRA_MODES = new Set(['ir', 'mortarIr', 'starshell', 'planeEdge', 'planeTarget', 'planeMove']);

/** An IR's placement methods (E1.932), or a Starshell's (E1.922: method 1 too). */
export type PickMethod = IrMethod | 1;

/** The side making the pick. */
export function pickSide(env: QueryEnv, p: ExtraPick): SideId | null {
  if (p.mode === 'mortarIr' || p.mode === 'starshell') return env.state.pieces[p.battery]?.side ?? null;
  const def = obaBattery(env, p.battery);
  // E7.62: the plane is moved by the side directing its Mistaken Attack.
  if (p.mode === 'planeMove') return def ? obaDirector(env, def) : null;
  return def?.side ?? null;
}

/** Where the IR is fired from: the battery's Observer (E1.931), or the mortar's manning unit. */
function irFrom(env: QueryEnv, p: ExtraPick): LocId | null {
  if (p.mode === 'ir') {
    const def = obaBattery(env, p.battery);
    return def ? observerLoc(env, def) : null;
  }
  if (p.mode === 'starshell') {
    const u = env.state.pieces[p.battery];
    return u && u.loc.kind === 'hex' ? locOf(env.state, u) : null;
  }
  const w = env.state.pieces[p.battery];
  if (!w || w.loc.kind !== 'held') return null;
  const by = env.state.pieces[w.loc.by];
  return by ? locOf(env.state, by) : null;
}

/** Why the IR may not be placed in `hex` by `method` (the rules' reason), or null. */
export function irWhy(env: QueryEnv, p: ExtraPick, hex: HexId, method: PickMethod): string | null {
  const side = pickSide(env, p);
  if (!side) return t('fx.night.ir.gone');
  if (p.mode === 'starshell') return starshellIllegal(env, { side, unit: p.battery, hex, method });
  if (method === 1) return null;
  return p.mode === 'ir' ? obaIrIllegal(env, side, p.battery, hex, method) : mortarIrActionIllegal(env, side, p.battery, hex, method);
}

/** The methods that may place the IR in `hex`, method 2 first (E1.932). */
export const irMethodsAt = (env: QueryEnv, p: ExtraPick, hex: HexId): PickMethod[] => (p.mode === 'starshell' ? ([2, 3, 1] as const) : ([2, 3] as const)).filter((m) => irWhy(env, p, hex, m) === null);

export const irAction = (p: ExtraPick, hex: HexId, method: PickMethod): Submit =>
  p.mode === 'starshell' ? { type: STARSHELL_ACTION, unit: p.battery, hex, method } : p.mode === 'ir' ? { type: OBA_IR_ACTION, battery: p.battery, hex, method } : { type: IR_MORTAR_ACTION, weapon: p.battery, hex, method };

const irCache = new WeakMap<object, Map<string, Set<HexId>>>();
/** The hexes the IR may be placed in by either method (cached per position). */
export function irLegalHexes(env: QueryEnv, p: ExtraPick): Set<HexId> {
  const per = irCache.get(env.state) ?? new Map<string, Set<HexId>>();
  irCache.set(env.state, per);
  const key = `${p.mode}:${p.battery}`;
  const hit = per.get(key);
  if (hit) return hit;
  const side = pickSide(env, p);
  const from = irFrom(env, p);
  const out = new Set<HexId>();
  if (side && from && p.mode === 'starshell') {
    // E1.922: method 1 the firer's own hex, method 2 the targets in LOS and along it, method 3 the ring three hexes away.
    if (!starshellUnitIllegal(env, side, p.battery)) for (const m of [1, 2, 3] as const) for (const h of starshellHexes(env, side, from, m)) out.add(h);
  } else if (side && from) {
    const w = p.mode === 'mortarIr' ? env.state.pieces[p.battery] : undefined;
    const g = w ? shotWeaponOf(env, w) : null;
    // C2.25: a mortar's IR is placed within its normal range.
    const range = w ? { min: g?.minRange ?? 0, max: g?.maxRange ?? 99 } : undefined;
    for (const m of [2, 3] as const) for (const h of irHexes(env, side, from, m, range)) out.add(h);
  }
  per.set(key, out);
  return out;
}

const planeCache = new WeakMap<object, Map<string, Set<HexId>>>();
/** The hexes from which the plane at `edge` has a target to sight (E7.61): the seven about each enemy unit it may see. */
export function planeTargetHexes(env: QueryEnv, battery: string, edge: HexId): Set<HexId> {
  const per = planeCache.get(env.state) ?? new Map<string, Set<HexId>>();
  planeCache.set(env.state, per);
  const key = `${battery}:${edge}`;
  const hit = per.get(key);
  if (hit) return hit;
  const def = obaBattery(env, battery);
  const out = new Set<HexId>();
  if (def) {
    const map = statics(env).map;
    const near = new Set<HexId>();
    for (const u of Object.values(env.state.pieces)) {
      if (u.side === def.side || u.loc.kind !== 'hex') continue;
      near.add(u.loc.hex);
      for (const n of map.neighbors(u.loc.hex)) if (map.hex(n)) near.add(n);
    }
    for (const h of near) if (sightingTarget(env, def, edge, h)) out.add(h);
  }
  per.set(key, out);
  return out;
}

/** What a click on `hex` does: submit an action, go on to the next step of the pick, or nothing (with the reason). */
export function extraPickStep(env: QueryEnv, p: ExtraPick, hex: HexId): { submit?: Submit; next?: ExtraPick; why?: string } {
  const side = pickSide(env, p);
  if (!side) return { why: t('fx.night.ir.gone') };
  if (p.mode === 'planeEdge') {
    const why = planeSightIllegal(env, side, p.battery, hex, null);
    return why ? { why } : { next: { battery: p.battery, mode: 'planeTarget', edge: hex } };
  }
  if (p.mode === 'planeMove') {
    const why = planeEdgeIllegal(env, side, p.battery, hex);
    return why ? { why } : { submit: { type: PLANE_EDGE_ACTION, battery: p.battery, edge: hex } };
  }
  if (p.mode === 'planeTarget') {
    const why = planeSightIllegal(env, side, p.battery, p.edge ?? null, hex);
    return why ? { why } : { submit: { type: PLANE_SIGHT_ACTION, battery: p.battery, edge: p.edge, hex } };
  }
  const ok = irMethodsAt(env, p, hex);
  if (!ok.length) return { why: irWhy(env, p, hex, 3) ?? '' };
  if (ok.length === 1) return { submit: irAction(p, hex, ok[0]!) };
  return { next: { ...p, hex } };
}

/** A method's line: an IR's (E1.932) or a Starshell's (E1.922). */
export const methodText = (p: ExtraPick, m: PickMethod): string =>
  p.mode === 'starshell' ? t(m === 1 ? 'fx.night.starshell.method1' : m === 2 ? 'fx.night.starshell.method2' : 'fx.night.starshell.method3') : m === 2 ? t('fx.night.ir.method2') : t('fx.night.ir.method3');
/** A method's button. */
export const methodButton = (m: PickMethod): string => t(m === 1 ? 'fx.night.starshell.method1Button' : m === 2 ? 'fx.night.ir.method2Button' : 'fx.night.ir.method3Button');

/** Whether the pick may still be made (another action taken, or the phase over, ends it). */
export function extraPickOpen(env: QueryEnv, p: ExtraPick): boolean {
  const side = pickSide(env, p);
  if (!side) return false;
  if (p.mode === 'planeEdge' || p.mode === 'planeTarget') return planeSightIllegal(env, side, p.battery, null, null) === null;
  if (p.mode === 'planeMove') return planeEdgeIllegal(env, side, p.battery, null) === null;
  if (p.mode === 'ir') return obaIrIllegal(env, side, p.battery, null) === null;
  if (p.mode === 'starshell') return starshellUnitIllegal(env, side, p.battery) === null;
  return irFrom(env, p) !== null && irLegalHexes(env, p).size > 0;
}

/** The prompt's title and text for the pick. */
export function extraPickPrompt(env: QueryEnv, p: ExtraPick): { title: string; text: string } {
  const label = hexNamer(env);
  if (p.mode === 'planeEdge') return { title: t('fx.night.plane.pickEdgeTitle'), text: t('fx.night.plane.pickEdgeText') };
  if (p.mode === 'planeMove') return planeMoveOwn(env, p) ? { title: t('fx.night.plane.moveOwnTitle'), text: t('fx.night.plane.moveOwnText') } : { title: t('fx.night.plane.moveTitle'), text: t('fx.night.plane.moveText') };
  if (p.mode === 'planeTarget') return { title: t('fx.night.plane.pickTargetTitle', { hex: label(p.edge ?? '') }), text: t('fx.night.plane.pickTargetText') };
  const who = p.mode === 'mortarIr' || p.mode === 'starshell' ? pieceLabel(env, env.state.pieces[p.battery]!) : t('fx.night.ir.observer');
  if (p.mode === 'starshell') return p.hex ? { title: t('fx.night.starshell.methodTitle', { hex: label(p.hex) }), text: t('fx.night.starshell.methodText') } : { title: t('fx.night.starshell.pickTitle', { who }), text: t('fx.night.starshell.pickText') };
  if (p.hex) return { title: t('fx.night.ir.methodTitle', { hex: label(p.hex) }), text: t('fx.night.ir.methodText') };
  return { title: t('fx.night.ir.pickTitle', { who }), text: t('fx.night.ir.pickText') };
}

/** The pick on the map: the hexes that may be chosen lit, the rest shaded, the hovered hex's verdict. */
export function drawExtraPick(g: Geom, env: QueryEnv, p: ExtraPick, hover: HexId | null, board: ReactNode[], html: ReactNode[]) {
  const label = hexNamer(env);
  const all = [...statics(env).map.hexes()].map((h) => h.id);
  const side = pickSide(env, p);
  const def = obaBattery(env, p.battery);
  let ok: Set<HexId>;
  if (p.mode === 'planeEdge' || p.mode === 'planeMove') ok = new Set(def ? planeEdgeHexes(env, def) : []);
  else if (p.mode === 'planeTarget') ok = planeTargetHexes(env, p.battery, p.edge ?? '');
  else ok = p.hex ? new Set([p.hex]) : irLegalHexes(env, p);
  // E7.62: the hexes the Correction may go to stay lit while the plane is moved.
  const lit = p.mode === 'planeMove' && def ? new Set(planeMoveGoals(env, p)) : null;
  board.push(<Shade key="xshade" g={g} hexes={all.filter((h) => !ok.has(h) && !lit?.has(h))} opacity={0.4} />);
  for (const h of ok) board.push(<HexMark key={`xok${h}`} g={g} hex={h} stroke={p.mode.startsWith('plane') ? '#9fd8ff' : '#ffd36a'} width={1.5} dash="5 4" opacity={0.75} />);
  if (p.edge) board.push(<HexMark key="xedge" g={g} hex={p.edge} stroke="#9fd8ff" width={3} fill="rgba(159,216,255,0.18)" glow="#9fd8ff" />);
  if (p.mode === 'planeMove') return drawPlaneMove(g, env, p, hover, board, html);
  if (p.hex) board.push(<HexMark key="xhex" g={g} hex={p.hex} stroke="#ffd36a" width={3} fill="rgba(255,211,106,0.2)" glow="#ffd36a" />);
  if (!hover || !side || p.hex) return;
  const bad = (lines: (string | null)[]) => {
    board.push(<HexMark key="xhv" g={g} hex={hover} stroke="#ff5f55" width={3} fill="rgba(255,95,85,0.12)" glow="#ff5f55" />);
    html.push(
      <HexNote key="xnote" g={g} hex={hover} tone="bad">
        <b>{t('fx.oba.live.pickNo', { hex: label(hover) })}</b>
        {[...new Set(lines.filter((x): x is string => !!x))].map((x) => (
          <span key={x}>{x}</span>
        ))}
      </HexNote>,
    );
  };
  if (p.mode === 'planeEdge') {
    const why = planeSightIllegal(env, side, p.battery, hover, null);
    if (why) return bad([why]);
    board.push(<HexMark key="xhv" g={g} hex={hover} stroke="#9fd8ff" width={3} fill="rgba(159,216,255,0.2)" glow="#9fd8ff" />);
    html.push(
      <HexNote key="xnote" g={g} hex={hover} tone="good">
        <b>{t('fx.night.plane.edgeNote', { hex: label(hover) })}</b>
      </HexNote>,
    );
    return;
  }
  if (p.mode === 'planeTarget') {
    const why = planeSightIllegal(env, side, p.battery, p.edge ?? null, hover);
    const target = !why && def && p.edge ? sightingTarget(env, def, p.edge, hover) : null;
    if (why || !target) return bad([why]);
    board.push(<HexMark key="xhv" g={g} hex={hover} stroke="#9fd8ff" width={3} fill="rgba(159,216,255,0.2)" glow="#9fd8ff" />);
    html.push(
      <HexNote key="xnote" g={g} hex={hover} tone="good">
        <b>{t('fx.night.plane.targetNote', { hex: label(hover) })}</b>
        <span>{t('fx.night.plane.tcNeed', { need: SIGHTING_ML, drm: target.drm > 0 ? `+${target.drm}` : String(target.drm) })}</span>
        {target.labels.map((l) => (
          <small key={l}>{l}</small>
        ))}
        {target.hidden && <small>{t('fx.night.plane.hiddenNote')}</small>}
      </HexNote>,
    );
    return;
  }
  const methods = irMethodsAt(env, p, hover);
  if (!methods.length) return bad([irWhy(env, p, hover, 2), irWhy(env, p, hover, 3)]);
  board.push(<HexMark key="xhv" g={g} hex={hover} stroke="#ffd36a" width={3} fill="rgba(255,211,106,0.18)" glow="#ffd36a" />);
  html.push(
    <HexNote key="xnote" g={g} hex={hover} tone="good">
      <b>{t(p.mode === 'starshell' ? 'fx.night.starshell.hexNote' : 'fx.night.ir.hexNote', { hex: label(hover) })}</b>
      {methods.map((m) => (
        <span key={m}>{methodText(p, m)}</span>
      ))}
    </HexNote>,
  );
}

/** The plane is moved by its owner (E7.61), not by the opponent for his Mistaken Attack (E7.62). */
const planeMoveOwn = (env: QueryEnv, p: ExtraPick): boolean => !batteryState(env, p.battery).ffe?.mistaken;

/**
 * The hexes ringed when the plane is moved: for the Mistaken Attack's controller, those his Correction may go to (E7.62);
 * for its owner, those of the Known enemy units (C1.6), the targets he may want it to see.
 */
export function planeMoveGoals(env: QueryEnv, p: ExtraPick): HexId[] {
  const def = obaBattery(env, p.battery);
  if (!def) return [];
  return planeMoveOwn(env, p) ? planeKnownEnemyHexes(env, def) : mistakeCorrectionHexes(env, def);
}

/**
 * E7.61, E7.62: the plane's owner, or the Mistaken Attack's controller, moves the plane: its present edge hex marked; on
 * the hovered edge hex, the `planeMoveGoals` the plane would see from there ringed, and how many.
 */
function drawPlaneMove(g: Geom, env: QueryEnv, p: ExtraPick, hover: HexId | null, board: ReactNode[], html: ReactNode[]) {
  const label = hexNamer(env);
  const def = obaBattery(env, p.battery);
  const side = pickSide(env, p);
  if (!def || !side) return;
  const now = planeHex(env, def);
  if (now) board.push(<HexMark key="xnow" g={g} hex={now} stroke="#9fd8ff" width={3} fill="rgba(159,216,255,0.18)" glow="#9fd8ff" />);
  if (!hover) return;
  const why = planeEdgeIllegal(env, side, p.battery, hover);
  if (why && hover !== now) {
    board.push(<HexMark key="xhv" g={g} hex={hover} stroke="#ff5f55" width={3} fill="rgba(255,95,85,0.12)" glow="#ff5f55" />);
    html.push(
      <HexNote key="xnote" g={g} hex={hover} tone="bad">
        <b>{t('fx.oba.live.pickNo', { hex: label(hover) })}</b>
        <span>{why}</span>
      </HexNote>,
    );
    return;
  }
  const goals = planeMoveGoals(env, p);
  const seen = goals.filter((h) => planeSeesFrom(env, hover, h));
  for (const h of seen) board.push(<HexMark key={`xsee${h}`} g={g} hex={h} stroke="#ffd36a" width={2} dash="3 3" opacity={0.9} />);
  if (hover !== now) board.push(<HexMark key="xhv" g={g} hex={hover} stroke="#9fd8ff" width={3} fill="rgba(159,216,255,0.2)" glow="#9fd8ff" />);
  html.push(
    <HexNote key="xnote" g={g} hex={hover} tone="good">
      <b>{hover === now ? t('fx.night.plane.moveNow') : t('fx.night.plane.edgeNote', { hex: label(hover) })}</b>
      {goals.length > 0 && <span>{t(planeMoveOwn(env, p) ? 'fx.night.plane.moveOwnSees' : 'fx.night.plane.moveSees', { n: seen.length, of: goals.length })}</span>}
    </HexNote>,
  );
}
