import { BOARD_PREFIX_RE } from '@asl/rules';
import type { Action, Engine, GameState, PieceId, QueryEnv } from '@asl/engine';
import {
  dashIllegal,
  dashOptions,
  dashStartIllegal,
  defOf,
  hexNamer,
  hexOfLoc,
  isShellholeHex,
  isWagon,
  knownEnemyOccupantsAt,
  lateDoubleTimeIllegal,
  mandatoryTpbfOf,
  minimumMoveIllegal,
  minimumMovers,
  moveState,
  mpText,
  ovrIllegal,
  ovrNtcDrm,
  ovrTarget,
  pieceLabel,
  slipAwayIllegal,
  statics,
  vehicle as vehicleDef,
  type MoveState,
} from '@asl/rules';
import { listOr, t } from '../i18n';
import { ruleCiteIn } from './ruleCites';

/*
 * The wheel entries and labels of the full ASL movement options (ASLRB A4.134, A4.5, A4.63, A4.15, A4.151, A8.312): what
 * the mover is offered for a step, a late Double Time or a Dash, what the DEFENDER is asked when overrun, each with the
 * reason when it is refused. Pure functions of the engine's view, so the app and its tests read the same answers.
 */

/**
 * The step a moving stack is offered on the wheel of another hex it would step into (SK1 3.3): "Move into M10 · 2 MF",
 * greyed with the engine's reason where it may not go. `neighbour`: the hex is next to where the stack stands (or an
 * entry hex next to its offboard hex). Null for any other hex, and for the stack's own hex. A click on the hex makes
 * the same step; the wheel offers it too, so a right-click on the destination never leaves only End move and Cancel.
 */
export function moveIntoEntry(
  env: QueryEnv,
  ms: MoveState,
  hex: string,
  neighbour: boolean,
  legal: readonly Record<string, unknown>[],
  check: (a: Record<string, unknown>) => string | null,
): { label: string; disabled: string | null; hint: string } | null {
  if (ms.hex === hex || !(neighbour || legal.some((a) => a['type'] === 'move.step' && a['to'] === hex))) return null;
  const name = hexNamer(env)(hex);
  const why = check({ type: 'move.step', to: hex });
  if (why) return { label: t('game.movementEntries.moveInto', { hex: name }), disabled: why, hint: why };
  const cost = env.query('move.stepCost', { ms, to: hex }, 1);
  const movers = ms.units.map((u) => pieceLabel(env, env.state.pieces[u])).join(', ');
  return {
    label: t(ms.vehicle ? 'game.movementEntries.moveIntoMp' : 'game.movementEntries.moveIntoMf', { hex: name, cost: mpText(cost) }),
    disabled: null,
    hint: t('game.movementEntries.moveIntoHint', { movers, hex: name }),
  };
}

/**
 * Full ASL: the shellhole hex's one-MF entry as Open Ground (ASLRB B2.4, B1.13), offered beside the step on the wheel of a
 * shellhole hex the Infantry stack would step into: "Move into O5 (as Open Ground) · 1 MF", greyed with the engine's
 * reason where it may not. Null for any other hex, a vehicle, and where the step itself is not offered.
 */
export function shellholeOgEntry(
  env: QueryEnv,
  ms: MoveState,
  hex: string,
  neighbour: boolean,
  legal: readonly Record<string, unknown>[],
  check: (a: Record<string, unknown>) => string | null,
): { label: string; disabled: string | null; hint: string } | null {
  if (ms.vehicle || ms.hex === hex || !statics(env).map.hex(hex) || !isShellholeHex(env, hex)) return null;
  if (!(neighbour || legal.some((a) => a['type'] === 'move.step' && a['to'] === hex))) return null;
  const name = hexNamer(env)(hex);
  const why = check({ type: 'move.step', to: hex, openGround: true });
  if (why) return { label: t('game.movementEntries.shellholeOg', { hex: name }), disabled: why, hint: why };
  const cost = env.query('move.stepCost', { ms, to: hex, openGround: true }, 1);
  return { label: t('game.movementEntries.shellholeOgCost', { hex: name, cost: mpText(cost) }), disabled: null, hint: t('game.movementEntries.shellholeOgHint') };
}

/** A counter's short name: "4-6-7", "7-0". */
export function shortName(env: QueryEnv, id: PieceId): string {
  const p = env.state.pieces[id];
  if (!p) return id;
  const d = defOf(env, p) as { kind: string; fp?: number; range?: number; morale?: number };
  if ((d.kind === 'squad' || d.kind === 'hs' || d.kind === 'crew') && d.fp !== undefined) return `${d.fp}-${d.range}-${d.morale}`;
  return pieceLabel(env, p).replace(/^\S+ /, '').replace(/ leader$/, '');
}
const names = (env: QueryEnv, ids: PieceId[]) => ids.map((u) => shortName(env, u)).join(', ');
const hexName = (h: string) => hexOfLoc(h).replace(BOARD_PREFIX_RE, '');

/**
 * The label of a step that is a Minimum Move for some of the stack (A4.134), or null. `units` are the units that take the
 * step when only some of the stack go on (SK1 3.3): a unit left behind makes no move at all, so it never makes the step a
 * Minimum Move. None when a mover may not Minimum Move (e.g. MF already spent this MPh): then it is no Minimum Move either.
 */
export function minimumMoveNote(env: QueryEnv, ms: MoveState, to: string, units: PieceId[] = ms.units): string | null {
  if (ms.vehicle) return null;
  const stepMs = units === ms.units ? ms : { ...ms, units: ms.units.filter((u) => units.includes(u)) };
  const cost = env.query('move.stepCost', { ms: stepMs, to }, 1);
  const mins = minimumMovers(env, stepMs, to, cost);
  if (mins.length === 0 || mins.some((u) => minimumMoveIllegal(env, stepMs, to, u, cost))) return null;
  return t('game.movementEntries.minimumMove', { hex: hexName(to), cost: mpText(cost), units: names(env, mins), count: mins.length });
}

/**
 * The actions that keep a spent stack's move open in the MPh: while one is legal the move is not ended for the player.
 * Full ASL Double Time may be announced after MF are spent, for one more MF (A4.5), so a stack at 0 MF that may still
 * Double Time waits for the player. In the Starter Kit Double Time is declared only as the move starts (SK1 3.3) and
 * `move.doubleTime` is never legal, so a spent stack there ends as before.
 */
export const MOVE_GOES_ON: ReadonlySet<string> = new Set(['move.step', 'move.manhandle', 'move.smoke', 'move.recover', 'move.placeDc', 'move.breach', 'move.exit', 'move.doubleTime']);
/** A legal action lets the spent stack go on (see `MOVE_GOES_ON`). */
/** The wheel entry that takes a moving stack off the map from an exit hex (its label begins so: "Exit the map · 1 MP"). */
export const EXIT_ENTRY = 'Exit the map';
/** The moving stack's hint where the side may exit: the two ways off the map from a violet (exit) hex. */
export const EXIT_HINT = `; from a violet hex the stack can leave the map: click the green hex beyond the map edge, or right-click the stack and choose ${EXIT_ENTRY}`;

export const moveGoesOn = (legal: readonly { type: string }[]) => legal.some((a) => MOVE_GOES_ON.has(a.type));

/**
 * Whether an Infantry stack's move ends by itself: every unit has spent all its MF, nothing that costs none keeps it going
 * (`moveGoesOn`), and it has spent some. A move that has spent nothing is never ended: a unit whose portage leaves it no
 * MF (SK1 4.0: one MF less per PP over its IPC) may still drop a SW before spending any, which gives it back its MF (ASLRB
 * A4.43), or the move may be cancelled.
 */
export function moveEndsItself(ms: Pick<MoveState, 'units' | 'allowance' | 'spent'>, legal: readonly { type: string }[]): boolean {
  if (ms.units.some((u) => (ms.allowance[u] ?? 0) - (ms.spent[u] ?? 0) > 0)) return false;
  if (ms.units.every((u) => !(ms.spent[u] ?? 0))) return false;
  return !moveGoesOn(legal) && legal.some((a) => a.type === 'move.end');
}

/** One way to make an Infantry OVR step (A4.15). */
export interface OvrStepOption {
  action: { type: 'move.step'; to: string; ovr?: 'each' };
  label: string;
  hint: string;
}

/**
 * The Infantry OVR step into `to` (A4.15): the entries (the leader's NTC, each MMC's own) with the NTC DRM and the doubled
 * cost, or the reason there is none; null for an ordinary step, including entry allowed without an OVR.
 */
export function ovrStep(env: QueryEnv, ms: MoveState, to: string, check: (a: Record<string, unknown>) => string | null): { options: OvrStepOption[]; refusal: string | null } | null {
  // An Abandoned vehicle is no enemy occupant (Q&A A7.4 & D5.4): a step into its Location is an ordinary one.
  if (!knownEnemyOccupantsAt(env, to, env.state.attacker).length) return null;
  const why = ovrIllegal(env, ms, to);
  // Disrupted enemies (and other entry exceptions) do not require an Infantry OVR.
  if (why && env.query('move.enemyEntryAllowed', { ms, to }, false)) return null;
  if (why) return { options: [], refusal: `${why}` };
  const smcP = ovrTarget(env, to)!;
  const { drm, notes } = ovrNtcDrm(env, to);
  const cost = env.query('move.stepCost', { ms, to }, 1);
  const base = { type: 'move.step' as const, to };
  const refused = check(base);
  if (refused) return { options: [], refusal: /lacks the MF/.test(refused) ? t('game.movementEntries.notEnoughMf', { cost }) : refused };
  const signed = `${drm > 0 ? '+' : ''}${drm}`;
  const terms = notes.map((n) => n.replace(/^[+-]?\d+ /, '')).join(', ');
  const drmText = drm ? (notes.length ? t('game.movementEntries.ntcDrmTerms', { drm: signed, terms }) : t('game.movementEntries.ntcDrm', { drm: signed })) : t('game.movementEntries.ntc');
  const leaderHere = ms.units.some((u) => defOf(env, env.state.pieces[u]!).kind === 'leader');
  const options: OvrStepOption[] = [];
  const title = t('game.movementEntries.overrun', { smc: shortName(env, smcP.id), ntc: drmText, cost: mpText(cost) });
  if (leaderHere && !check({ ...base, ovr: 'each' })) {
    options.push({ action: base, label: t('game.movementEntries.overrunLeader', { title }), hint: t('game.movementEntries.overrunLeaderHint') });
    options.push({ action: { ...base, ovr: 'each' }, label: t('game.movementEntries.overrunEach', { title }), hint: t('game.movementEntries.overrunEachHint') });
  } else options.push({ action: base, label: title, hint: t('game.movementEntries.overrunHint') });
  return { options, refusal: null };
}

/** A "Double Time now" entry for the moving stack (A4.5 EXC). */
export interface LateDtEntry {
  units: PieceId[];
  label: string;
  disabled: string | null;
}

/** The late Double Time entries: the whole stack, and each unit when they differ (A4.5, A4.51, A4.61, B26.46). */
export function lateDoubleTimeEntries(env: QueryEnv): LateDtEntry[] {
  const ms = moveState(env);
  if (!ms || ms.vehicle || !ms.hex) return [];
  const why = ms.units.map((u) => ({ u, why: lateDoubleTimeIllegal(env, u) }));
  const ok = why.filter((x) => !x.why).map((x) => x.u);
  if (ok.length === ms.units.length) return [{ units: ok, label: t('game.movementEntries.doubleTime'), disabled: null }];
  if (ok.length === 0) return [{ units: ms.units, label: t('game.movementEntries.doubleTime'), disabled: why[0]!.why }];
  return why.map((x) => ({ units: [x.u], label: t('game.movementEntries.doubleTimeUnit', { unit: shortName(env, x.u) }), disabled: x.why }));
}

/**
 * Why the "Move as…" Assault Movement and Dash entries of a stack not yet moving are greyed, or null: what the engine refuses
 * for the start (Cavalry: no Assault Movement, A13.5; no Dash, it is not Infantry, A4.63, A13.1), a halted stack, or no road
 * beside it for a Dash.
 */
export function moveAsRefusals(env: QueryEnv, units: PieceId[], check: (a: Record<string, unknown>) => string | null, o: { halted: string | null; moveErr: string | null; road: boolean }): { assault: string | null; dash: string | null } {
  return {
    // As Double Time's entry: greyed for a refusal of its own; one the plain Move shares is that entry's to show.
    assault: o.halted ?? (o.moveErr ? null : check({ type: 'move.start', units, assault: true })),
    dash: o.halted ?? o.moveErr ?? dashStartIllegal(env, units) ?? (o.road ? null : t('screen.infantryMove.dashNoRoad')),
  };
}

/** A vehicle whose start costs no MP (a horse-drawn wagon or sledge, ASLRB D12.1): its wheel says so. */
export const freeStart = (env: QueryEnv, vehicle: string): boolean => env.query('vehicle.startStopMp', { vehicle, kind: 'start' }, 1) === 0;

/** A horse-drawn wagon or sledge expends MF, not MP (ASLRB D12.1): its panel says MF. */
export const movesByMf = (env: QueryEnv, vehicle: string): boolean => {
  const p = env.state.pieces[vehicle];
  return !!p && isWagon(vehicleDef(env, p));
};

/**
 * The start texts of a vehicle's wheel at the start of its MPh and while it is stopped: "(1 MP)", or "(free)" for a vehicle
 * whose start costs nothing (a wagon or sledge, ASLRB D12.1).
 */
export function vehicleStartTexts(env: QueryEnv, vehicle: string): { start: string; startAgain: string; startLower: string; reverse: string; stayPutHint: string; hullStartFirst: string; stopHint: string } {
  const free = freeStart(env, vehicle);
  return {
    start: t(free ? 'screen.vehicleMove.startFree' : 'screen.vehicleMove.start'),
    startAgain: t(free ? 'screen.vehicleMove.startAgainFree' : 'screen.vehicleMove.startAgain'),
    startLower: t(free ? 'screen.vehicleMove.startLowerFree' : 'screen.vehicleMove.startLower'),
    reverse: t(free ? 'screen.vehicleMove.reverseFree' : 'screen.vehicleMove.reverse'),
    stayPutHint: t(free ? 'screen.vehicleMove.stayPutHintFree' : statics(env).scenario.ruleset === 'full-asl' ? 'screen.vehicleMove.stayPutHintAsl' : 'screen.vehicleMove.stayPutHint'),
    hullStartFirst: free ? t('screen.vehicleMove.hullStartFirstFree') : t('screen.vehicleMove.hullStartFirst', { rule: ruleCiteIn(env, 'vehicleStart') }),
    stopHint: t(free ? 'screen.vehicleMove.stopHintFree' : 'screen.vehicleMove.stopHint'),
  };
}

/**
 * The move panel's "Must leave" line of a stack in Bypass (A4.32): which ways out it has, naming the obstacle only when it may
 * enter it; null when it may end its move there (Cavalry, A13.3 and D.2, as a vehicle may).
 */
export function bypassLeaveLine(env: QueryEnv, ms: MoveState, legal: readonly Action[] | readonly Record<string, unknown>[], hexName: (h: string) => string): string | null {
  const b = ms.bypass;
  if (!b || env.query('bypass.mayEndIn', { ms }, false)) return null;
  const steps = (legal as readonly Record<string, unknown>[]).filter((a) => a['type'] === 'move.step' && !a['bypass']);
  const exits = steps.filter((a) => a['to'] !== b.hex).map((a) => hexName(a['to'] as string));
  const canEnter = steps.some((a) => a['to'] === b.hex);
  const mf = env.query('move.stepCost', { ms, to: b.hex }, 0);
  if (!canEnter) return exits.length ? t('screen.moveComposer.mustLeaveExits', { exits: exits.join(t('screen.dcHover.or')) }) : null;
  return exits.length ? t('screen.moveComposer.mustLeaveOr', { hex: hexName(b.hex), mf: mpText(mf), exits: exits.join(t('screen.dcHover.or')) }) : t('screen.moveComposer.mustLeaveEnter', { hex: hexName(b.hex), mf: mpText(mf) });
}

/** The same-hex steps the wheel offers as stairs (B23.4): never a step that goes on round the hex in Bypass (A4.3). */
export const stairsSteps = <T extends Record<string, unknown>>(legal: readonly T[], hex: string, isPillbox: (loc: string) => boolean, sub?: string): T[] =>
  legal.filter((x) => x['type'] === 'move.step' && !x['bypass'] && hexOfLoc(x['to'] as string) === hex && !isPillbox(x['to'] as string) && !(sub === 'pb' && x['to'] === hex));

/** The "Dash…" entry of the moving stack (A4.63): enabled with its end hexes, or greyed with why. */
export function dashEntry(env: QueryEnv): { label: string; disabled: string | null; hint: string } | null {
  const ms = moveState(env);
  if (!ms?.hex || ms.vehicle) return null;
  if (ms.dash) return { label: t('game.movementEntries.dashing', { hex: hexName(ms.dash.to) }), disabled: t('game.movementEntries.dashingRule', { hex: hexName(ms.dash.to) }), hint: '' };
  const map = statics(env).map;
  const roads = map.neighbors(ms.hex).filter((h) => (map.hex(h)?.features ?? []).some((f) => f === 'road' || f.startsWith('road:')));
  if (roads.length === 0) return null;
  const opts = dashOptions(env);
  if (opts.length) return { label: t('game.movementEntries.dash'), disabled: null, hint: t('game.movementEntries.dashHint') };
  // The first refusal for a road hex beside it, to say why.
  const why = roads.flatMap((road) => map.neighbors(road).filter((h) => h !== ms.hex).map((to) => dashIllegal(env, road, to))).find((w) => !!w && !/same side|along it|not on the far side/.test(w));
  return { label: t('game.movementEntries.dash'), disabled: why ?? t('game.movementEntries.dashNone'), hint: '' };
}

/**
 * A Dash the moving stack may declare (A4.63): the road hex, the end hex, the two-hex cost and the Open Ground warning;
 * `bypass` the hexsides of the road hex gone along for a Dash in Bypass of its woods or building (Q&A to A4.63).
 */
export type DashTarget = { road: string; to: string; cost: number; badge: string; warning: string | null; bypass?: string[] };

/** The Dashes the moving stack may declare, each with its badge and the Open Ground warning (A4.63, A10.531). */
export function dashTargets(env: QueryEnv): DashTarget[] {
  return dashOptions(env).map((o) => ({
    road: o.road,
    to: o.to,
    cost: o.cost,
    badge: t('game.movementEntries.dashBadge', { cost: mpText(o.cost) }),
    warning: o.openGround ? t('game.movementEntries.openGround', { hex: hexName(o.to) }) : null,
    ...(o.bypass ? { bypass: o.bypass } : {}),
  }));
}

/**
 * The Dashes grouped by end hex, for the map (A4.63): a Dash names both the road hex crossed and the end hex, and two
 * road hexes beside the stack may lead to the same end hex, so each end hex carries every route to it. The end hex's
 * badge gives the cost, or the range when the routes differ; each route's badge names its road hex.
 */
export function dashEndHexes(targets: DashTarget[]): { to: string; badge: string; routes: (DashTarget & { via: string })[] }[] {
  const by = new Map<string, DashTarget[]>();
  for (const target of targets) by.set(target.to, [...(by.get(target.to) ?? []), target]);
  return [...by].map(([to, routes]) => {
    const lo = Math.min(...routes.map((r) => r.cost));
    const hi = Math.max(...routes.map((r) => r.cost));
    return {
      to,
      badge:
        routes.length > 1
          ? t(new Set(routes.map((r) => r.road)).size === routes.length ? 'game.movementEntries.dashBadgeRoads' : 'game.movementEntries.dashBadgeWays', { cost: lo === hi ? mpText(lo) : `${mpText(lo)}–${mpText(hi)}`, roads: routes.length })
          : t('game.movementEntries.dashBadge', { cost: lo === hi ? mpText(lo) : `${mpText(lo)}–${mpText(hi)}` }),
      routes: routes.map((r) => ({
        ...r,
        via: r.bypass ? t('game.movementEntries.viaBypass', { hex: hexName(r.road), along: r.bypass.map((h) => `${hexName(r.road)}-${hexName(h)}`).join(', '), cost: mpText(r.cost) }) : t('game.movementEntries.via', { hex: hexName(r.road), cost: mpText(r.cost) }),
      })),
    };
  });
}

/**
 * The right panel's line for a stack that is in Bypass of the road hex of its Dash (A4.63; Q&A to A4.63): the move is the
 * declared two-hex Dash, so its next step can only be into the end hex, never into the obstacle nor round another
 * hexside. Null when the stack is not Dashing there (the usual A4.32 "must leave" line applies).
 */
export function dashBypassLine(ms: MoveState): string | null {
  const d = ms.dash;
  if (!d || d.void || ms.hex !== d.road || !ms.bypass) return null;
  return t('game.movementEntries.dashBypassLine', { hex: hexName(d.to) });
}

/** The overrun SMC's choice (A4.151): its two answers, slipping away greyed with the reason. */
export function evadeEntries(env: QueryEnv, smc: PieceId): { stay: string; slip: string; slipDisabled: string | null } {
  return { stay: t('game.movementEntries.stays', { smc: shortName(env, smc) }), slip: t('game.movementEntries.slips', { smc: shortName(env, smc) }), slipDisabled: slipAwayIllegal(env, smc) };
}

/** The mandatory TPBF panel (A8.312): who must fire, which SW must and which may join. */
export function tpbfPanel(env: QueryEnv, loc: string): { required: string; optional: PieceId[]; text: string } | null {
  const m = mandatoryTpbfOf(env, loc);
  if (!m) return null;
  const required = [...m.units.map((u) => shortName(env, u)), ...m.sw.map((w) => shortName(env, w)), ...Object.entries(m.pickOne).map(([l, ws]) => t('game.movementEntries.with', { leader: shortName(env, l), sw: listOr(ws.map((w) => shortName(env, w))) }))].join(', ');
  return { required, optional: m.optional, text: t('game.movementEntries.tpbf', { required, hex: hexName(loc) }) };
}

/** Preview the next step's selected movers using the same split procedure as an actual move. */
export function previewMovingSelection(engine: Engine, state: GameState, owner: string | undefined, goingOn: PieceId[] | null): GameState {
  const ms = moveState(engine.env(state));
  const d = engine.currentDecision(state);
  if (!owner || !goingOn || !ms || !d) return state;
  try {
    return engine.submit(state, { type: 'move.split', units: ms.units.filter((u) => !goingOn.includes(u)), side: owner, decisionId: d.id } as Action).state;
  } catch {
    return state;
  }
}
