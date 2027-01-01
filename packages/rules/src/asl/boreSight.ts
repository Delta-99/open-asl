import type { Action, Ctx, Decision, GameEvent, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { defOf, statics } from '../common/pieces';
import { hexOfLoc, isGroundLoc, locOf, type LocId } from '../common/location';
import type { FireAttackCtx } from '../sk1/fire';
import { T, gun } from '../sk1/status';
import type { ShotCtx } from '../sk2/ordnance';
import { vcaOf } from '../sk3/status';
import { isEntrenched } from './entrenchments';
import { isLimbered } from './limber';

/*
 * Case M, Bore Sighting (ASLRB C6.4-C6.44).
 *
 * - Only a Scenario Defender may Bore Sight (C6.41; Index: the side setting up wholly or partly on-board, not having to
 *   capture terrain off its setup boards, facing a side that enters wholly from offboard). Its Guns, the Main Armament of
 *   its vehicles, its MMG, HMG and light mortars may each Bore Sight one Location during setup (C6.41, C6.42): outside the
 *   weapon's own hex, in its LOS and within its Normal Range (16 hexes at most); in a building hex only the ground level.
 *   The record (weapon, possessor, Location and setup Location) is secret until the -2 is claimed.
 * - A To Hit DR at a target in that Location by the weapon's original crew/possessor takes -2 (C6.4). Where Case N also
 *   applies the firer chooses one: Case M is never the worse (N is -1 or -2), so it is taken and N set aside.
 * - Lost for good when the weapon leaves its setup Location, changes its Entrenched position (it or its possessor in or out of
 *   an entrenchment), is hooked up or loaded en portee, (un)limbered or dismantled, or (a vehicle) changes its VCA (C6.43).
 *   Crest status (B20.9) and Packing are not in the engine.
 * - A MG/IFE attack on the IFT at a unit in the Location takes -2 when every part of it has Bore Sighted that Location,
 *   unless it is Spraying Fire, a Snap Shot or Residual FP; against Infantry only as Defensive First Fire (C6.44).
 *
 * An SSR may make Bore Sighting NA (`BORE_SIGHTING_NA_MODULE`): the decision is then never asked.
 *
 * The setup decision comes after every side's setup, before play: the Scenario Attacker enters wholly from offboard, so it
 * has set up nothing on the map the Defender could learn from.
 */

export const BORE_SIGHT_EXT = 'asl.boreSight';
export const BORE_SIGHT_DECISION = 'asl.boreSight';
export const BORE_SIGHT_SET_EVENT = 'asl.boreSight.set';
export const BORE_SIGHT_CLEARED_EVENT = 'asl.boreSight.cleared';
export const BORE_SIGHT_DONE_EVENT = 'asl.boreSight.done';
export const BORE_SIGHT_LOST_EVENT = 'asl.boreSight.lost';
export const BORE_SIGHT_REVEALED_EVENT = 'asl.boreSight.revealed';
/** The Case M To Hit DRM contribution, and the C6.44 IFT DRM. */
export const CASE_M_TH = 'asl.th.caseM';
export const CASE_M_IFT = 'asl.boreSight.ift';

/** The SSR "Bore Sighting is NA" (C6.4): no weapon Bore Sights; the setup decision is never asked. */
export const BORE_SIGHTING_NA_MODULE = 'bore-sighting-na';
export const boreSightingNa = (env: QueryEnv): boolean => statics(env).scenario.ssr.some((s) => s.module === BORE_SIGHTING_NA_MODULE);

export interface BoreSightRecord {
  weapon: PieceId;
  side: SideId;
  /** The Bore Sighted Location. */
  loc: LocId;
  /** The weapon's crew/possessor at setup (the vehicle itself for its Main Armament). */
  possessor: PieceId;
  /** Where the weapon was set up. */
  setupLoc: LocId;
  /** A vehicle's VCA at setup. */
  vca?: number;
  /** In an entrenchment at setup (it or its possessor; C6.43 "changes ... Entrenched position"). */
  ent?: true;
  /** Limbered at setup (C6.43 "(un)Limbers"). */
  limbered?: true;
  /** Claimed in a shot: both sides know it. */
  revealed?: true;
}

export interface BoreSightState {
  records: BoreSightRecord[];
  /** The sides whose Bore Sighting is done. */
  done?: SideId[];
}

export type BoreSightSetAction = Action & { type: 'boreSight.set'; weapon: PieceId; loc: LocId };
export type BoreSightClearAction = Action & { type: 'boreSight.clear'; weapon: PieceId };
export type BoreSightDoneAction = Action & { type: 'boreSight.done' };
export type BoreSightAction = BoreSightSetAction | BoreSightClearAction | BoreSightDoneAction;

export const boreSightState = (env: QueryEnv): BoreSightState => (env.state.ext[BORE_SIGHT_EXT] as BoreSightState | undefined) ?? { records: [] };

/** The record of `weapon`'s Bore Sighted Location, if it has one (as the viewer's state holds it). */
export const boreSightOf = (env: QueryEnv, weapon: PieceId): BoreSightRecord | undefined => boreSightState(env).records.find((r) => r.weapon === weapon);

/**
 * The Scenario Defender (ASLRB Index): the side that sets up on the map facing a side that enters wholly from offboard,
 * and need not Control hexes off its setup boards to win; null when the scenario has none.
 */
export function scenarioDefender(env: QueryEnv): SideId | null {
  const sc = statics(env).scenario;
  const sides = [...new Set(sc.forces.map((f) => f.side))];
  if (sides.length !== 2) return null;
  for (const side of sides) {
    const own = sc.forces.filter((f) => f.side === side);
    const enemy = sc.forces.filter((f) => f.side !== side);
    const map = statics(env).map;
    const onBoard = own.filter((f) => f.setup.kind === 'hexes' || f.setup.kind === 'area');
    if (!onBoard.length || !enemy.length || !enemy.every((f) => f.setup.kind === 'enter' && !f.setup.appear)) continue;
    const boardOf = (h: HexId): string => map.hex(h)?.board ?? '';
    const boards = new Set(onBoard.flatMap((f) => ((f.setup as { hexes?: HexId[] }).hexes ?? []).map(boardOf)));
    const offBoards = sc.victory.some((v) => v.side === side && v.kind === 'controlHexes' && v.hexes.some((h) => !boards.has(boardOf(h))));
    if (!offBoards) return side;
  }
  return null;
}

/** The weapon's crew/possessor (the vehicle itself for its Main Armament), or null when nobody possesses it. */
function possessorOf(env: QueryEnv, weapon: PieceId): PieceId | null {
  const p = env.state.pieces[weapon];
  if (!p) return null;
  if (p.loc.kind === 'held') return p.loc.by;
  return defOf(env, p).kind === 'vehicle' ? p.id : null;
}

/** The longest range `weapon` may Bore Sight at: its Normal Range, at most 16 hexes (C6.42); null when it may not Bore Sight. */
export function boreSightRange(env: QueryEnv, weapon: PieceId): number | null {
  const p = env.state.pieces[weapon];
  if (!p) return null;
  const d = defOf(env, p);
  if (d.kind === 'vehicle') return d.ma ? 16 : null;
  // A vehicle's ordnance Secondary Armament (C6.41 "MA, and SA"; ASLRB D1.34).
  if (d.kind === 'sw' && d.vehicleSa) return 16;
  const g = gun(env, p);
  if (g) return Math.min(16, g.maxRange ?? 16);
  if (d.kind !== 'sw' || ('fixed' in d && d.fixed)) return null;
  if (d.type === 'MMG' || d.type === 'HMG' || d.type === 'MTR') return Math.min(16, d.range);
  return null;
}

/** The weapons of `side` that may Bore Sight (C6.41): on the map, possessed, and of an allowed kind. */
export function boreSightWeapons(env: QueryEnv, side: SideId): PieceId[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && boreSightRange(env, p.id) !== null && possessorOf(env, p.id) !== null && locOf(env.state, p) !== null && statics(env).map.hex(hexOfLoc(locOf(env.state, p)!)))
    .map((p) => p.id)
    .sort();
}

/** Why `weapon` may not Bore Sight `loc` (C6.41, C6.42), or null. */
export function boreSightIllegal(env: QueryEnv, side: SideId, weapon: PieceId, loc: LocId): string | null {
  if (boreSightingNa(env)) return 'Bore Sighting is NA in this scenario (SSR; ASLRB C6.4)';
  if (!boreSightWeapons(env, side).includes(weapon)) return 'Only a Gun, a vehicle\'s Main Armament, a MMG, HMG or light mortar may Bore Sight (ASLRB C6.41)';
  const map = statics(env).map;
  const hex = hexOfLoc(loc);
  const h = map.hex(hex);
  if (!h) return `${hex} is not a hex of the map`;
  const from = locOf(env.state, env.state.pieces[weapon]!)!;
  if (hexOfLoc(from) === hex) return 'The Bore Sighted Location must be outside the weapon\'s own hex (ASLRB C6.42)';
  if (h.buildingId && !isGroundLoc(loc)) return 'In a building hex only the ground level may be Bore Sighted (ASLRB C6.42)';
  const range = boreSightRange(env, weapon)!;
  const dist = map.distance(hexOfLoc(from), hex);
  if (dist > range) return `Beyond the weapon's Normal Range for Bore Sighting (${dist} hexes; at most ${range}, ASLRB C6.42)`;
  const los = env.query('los.trace', { from, to: loc }, { clear: true, hindrance: 0, parts: [] });
  if (!los.clear) return 'The Bore Sighted Location must be in the weapon\'s LOS (ASLRB C6.42)';
  return null;
}

/** The first Location `weapon` may Bore Sight, nearest first (for the computer's and the timeout's choices). */
function firstBoreSightLoc(env: QueryEnv, side: SideId, weapon: PieceId): LocId | null {
  const map = statics(env).map;
  const from = hexOfLoc(locOf(env.state, env.state.pieces[weapon]!)!);
  const range = boreSightRange(env, weapon) ?? 0;
  const enemyEdgeward = [...map.hexes()].filter((h) => h.id !== from && map.distance(from, h.id) <= range).sort((a, b) => map.distance(from, b.id) - map.distance(from, a.id) || (a.id < b.id ? -1 : 1));
  for (const h of enemyEdgeward) if (!boreSightIllegal(env, side, weapon, h.id)) return h.id;
  return null;
}

/** Why the Bore Sighting record no longer holds (C6.43: the weapon left its setup Location, is dm, a vehicle changed VCA), or null. */
function recordBroken(env: QueryEnv, r: BoreSightRecord): string | null {
  const p = env.state.pieces[r.weapon];
  if (!p || p.loc.kind === 'eliminated' || p.loc.kind === 'offboard') return 'the weapon is gone';
  if (locOf(env.state, p) !== r.setupLoc) return 'the weapon left its setup Location';
  if (p.tags[T.dismantled] === true) return 'the weapon was dismantled';
  if (r.vca !== undefined && vcaOf(vehicleOfWeapon(env, p)) !== r.vca) return 'the vehicle changed its VCA';
  if (p.loc.kind === 'aboard') return 'the Gun was hooked up or loaded en portee';
  if (isLimbered(p) !== !!r.limbered) return r.limbered ? 'the Gun was unlimbered' : 'the Gun was limbered';
  if (entrenchedHere(env, p) !== !!r.ent) return 'the weapon changed its Entrenched position';
  return null;
}

/** The vehicle whose VCA a Bore Sighting weapon keeps: the vehicle itself (its MA) or the one holding its SA (D1.34). */
function vehicleOfWeapon(env: QueryEnv, p: Piece): Piece {
  const d = defOf(env, p);
  return d.kind === 'sw' && d.vehicleSa && p.loc.kind === 'held' ? (env.state.pieces[p.loc.by] ?? p) : p;
}

/** Whether a weapon is in an entrenchment: it, or the unit possessing it (C6.43 "Entrenched position"). */
function entrenchedHere(env: QueryEnv, p: Piece): boolean {
  if (isEntrenched(p)) return true;
  const by = p.loc.kind === 'held' ? env.state.pieces[p.loc.by] : undefined;
  return !!by && isEntrenched(by);
}

/** The Bore Sighting record that gives `sc` Case M (C6.4, C6.43), if any. */
export function caseMRecord(env: QueryEnv, sc: ShotCtx): BoreSightRecord | undefined {
  const r = boreSightOf(env, sc.weapon);
  if (!r || r.side !== sc.side || r.loc !== sc.target || sc.range === 0) return undefined;
  if (sc.firer !== r.possessor) return undefined;
  return recordBroken(env, r) ? undefined : r;
}

/** Whether a MG/IFE attack takes the C6.44 -2: every part Bore Sighted at the target by its original possessor. */
function caseMIft(env: QueryEnv, attack: FireAttackCtx): boolean {
  if (attack.ordnance || attack.snap || attack.spray || attack.residual || !attack.parts.length) return false;
  const dff = attack.mode === 'first' || attack.mode === 'subsequentFirst' || attack.mode === 'fpf';
  const vsInfantry = attack.targets.some((u) => env.state.pieces[u] && defOf(env, env.state.pieces[u]!).kind !== 'vehicle');
  if (vsInfantry && !dff) return false;
  return attack.parts.every((part) => {
    if (part.kind !== 'sw') return false;
    const r = boreSightOf(env, part.piece);
    return !!r && r.side === attack.side && r.loc === attack.target && part.firer === r.possessor && !recordBroken(env, r);
  });
}

function askBoreSight(ctx: Ctx): boolean {
  const side = scenarioDefender(ctx);
  if (!side || boreSightingNa(ctx) || (boreSightState(ctx).done ?? []).includes(side) || !boreSightWeapons(ctx, side).length) return false;
  ctx.pushDecision({ kind: BORE_SIGHT_DECISION, owner: side, deadlineClass: 'turn', data: {} });
  return true;
}

const hiddenFrom = (r: { side: SideId; revealed?: true }, viewer: SideId | null) => !r.revealed && r.side !== viewer;

export const boreSightModule: RuleModule = {
  id: 'asl.boreSight',
  ref: 'ASLRB C6.4-C6.44, Index (Scenario Defender)',
  summary: 'Case M: the Scenario Defender Bore Sights a Location per Gun, MA, MMG/HMG and light mortar at setup; -2 To Hit there by the original crew, -2 on the IFT for MG/IFE.',
  requires: ['sk1.scenario', 'sk1.fire'],
  install(r) {
    const write = (d: { ext: Record<string, unknown> }, f: (st: BoreSightState) => BoreSightState) => {
      d.ext[BORE_SIGHT_EXT] = f((d.ext[BORE_SIGHT_EXT] as BoreSightState | undefined) ?? { records: [] });
    };
    r.event<{ record: BoreSightRecord }>({ type: BORE_SIGHT_SET_EVENT, apply: (d, p) => write(d, (st) => ({ ...st, records: [...st.records.filter((x) => x.weapon !== p.record.weapon), p.record].sort((a, b) => (a.weapon < b.weapon ? -1 : 1)) })) });
    r.event<{ weapon: PieceId; side: SideId }>({ type: BORE_SIGHT_CLEARED_EVENT, apply: (d, p) => write(d, (st) => ({ ...st, records: st.records.filter((x) => x.weapon !== p.weapon) })) });
    r.event<{ weapon: PieceId; side: SideId; reason: string; revealed?: true }>({ type: BORE_SIGHT_LOST_EVENT, apply: (d, p) => write(d, (st) => ({ ...st, records: st.records.filter((x) => x.weapon !== p.weapon) })) });
    r.event<{ side: SideId }>({ type: BORE_SIGHT_DONE_EVENT, apply: (d, p) => write(d, (st) => ({ ...st, done: [...new Set([...(st.done ?? []), p.side])].sort() })) });
    r.event<{ record: BoreSightRecord }>({
      type: BORE_SIGHT_REVEALED_EVENT,
      apply: (d, p) => write(d, (st) => ({ ...st, records: [...st.records.filter((x) => x.weapon !== p.record.weapon), { ...p.record, revealed: true as const }].sort((a, b) => (a.weapon < b.weapon ? -1 : 1)) })),
    });

    // After the setup and before play (beside the Sniper placement): the Scenario Defender records its Bore Sighting.
    r.procedure<(c: Ctx) => void>('sk1.scenario.begin', (next) => (ctx) => {
      if (askBoreSight(ctx)) return;
      next?.(ctx);
    });

    r.action<BoreSightSetAction>({
      type: 'boreSight.set',
      decisionKinds: [BORE_SIGHT_DECISION],
      // One choice per weapon not yet Bore Sighted (its farthest Location in reach), and Done: the map offers every other.
      legal: (env, d) =>
        boreSightWeapons(env, d.owner)
          .filter((w) => !boreSightOf(env, w))
          .flatMap((weapon) => {
            const loc = firstBoreSightLoc(env, d.owner, weapon);
            return loc ? [{ type: 'boreSight.set' as const, weapon, loc }] : [];
          }),
      validate: (env, a, d) => boreSightIllegal(env, d.owner, a.weapon, a.loc),
      resolve(ctx, a, d: Decision) {
        const p = ctx.state.pieces[a.weapon]!;
        const vehicleWeapon = defOf(ctx, p).kind === 'vehicle' || vehicleOfWeapon(ctx, p) !== p;
        const record: BoreSightRecord = {
          weapon: a.weapon,
          side: d.owner,
          loc: a.loc,
          possessor: possessorOf(ctx, a.weapon)!,
          setupLoc: locOf(ctx.state, p)!,
          ...(vehicleWeapon ? { vca: vcaOf(vehicleOfWeapon(ctx, p)) } : {}),
          ...(entrenchedHere(ctx, p) ? { ent: true as const } : {}),
          ...(isLimbered(p) ? { limbered: true as const } : {}),
        };
        ctx.emit(BORE_SIGHT_SET_EVENT, { record });
      },
    });
    r.action<BoreSightClearAction>({
      type: 'boreSight.clear',
      decisionKinds: [BORE_SIGHT_DECISION],
      legal: (env, d) => boreSightState(env).records.filter((x) => x.side === d.owner).map((x) => ({ type: 'boreSight.clear' as const, weapon: x.weapon })),
      validate: (env, a, d) => (boreSightOf(env, a.weapon)?.side === d.owner ? null : 'That weapon has no Bore Sighted Location'),
      resolve(ctx, a, d: Decision) {
        ctx.emit(BORE_SIGHT_CLEARED_EVENT, { weapon: a.weapon, side: d.owner });
      },
    });
    r.action<BoreSightDoneAction>({
      type: 'boreSight.done',
      decisionKinds: [BORE_SIGHT_DECISION],
      legal: () => [{ type: 'boreSight.done' }],
      validate: () => null,
      resolve(ctx, _a, d: Decision) {
        ctx.emit(BORE_SIGHT_DONE_EVENT, { side: d.owner });
        ctx.popDecision(d.id);
        if (ctx.state.decisions.length) return;
        if (askBoreSight(ctx)) return;
        ctx.proc<(c: Ctx) => void>('sk1.scenario.begin')(ctx);
      },
    });
    // A player whose time runs out has Bore Sighted what he has recorded.
    r.autoResolver({ id: 'asl.boreSight.timeout', decisionKind: BORE_SIGHT_DECISION, resolve: (_env, _d, reason) => (reason === 'timeout' ? { type: 'boreSight.done' } : null) });

    // C6.4: -2 by the original crew at the Bore Sighted Location; Case N then set aside (C6.4: one or the other).
    r.contribute({
      id: CASE_M_TH,
      query: 'ordnance.thDrm',
      ref: 'ASLRB C6.4',
      label: '-2 Bore Sighted Location',
      when: (sc, env) => !!caseMRecord(env, sc),
      apply: (v) => v - 2,
    });
    r.suppress<'ordnance.thDrm'>({ id: 'asl.boreSight.noCaseN', query: 'ordnance.thDrm', target: 'sk2.th.acquired', ref: 'ASLRB C6.4', label: 'Case M taken rather than Case N', when: (sc, env) => !!caseMRecord(env, sc) });
    // C6.44: the IFT DRM of a MG/IFE attack every part of which Bore Sighted the target Location.
    r.contribute({
      id: CASE_M_IFT,
      query: 'fire.drm',
      ref: 'ASLRB C6.44',
      label: '-2 Bore Sighted Location (MG/IFE)',
      when: ({ attack }, env) => caseMIft(env, attack),
      apply: (v) => v - 2,
    });

    // Claimed: both sides know the record from now on.
    const reveal = (ctx: Ctx, weapons: PieceId[], target: LocId) => {
      for (const w of weapons) {
        const rec = boreSightOf(ctx, w);
        if (rec && !rec.revealed && rec.loc === target) ctx.emit(BORE_SIGHT_REVEALED_EVENT, { record: rec });
      }
    };
    r.on<{ weapon: PieceId; target: LocId; explain?: { id: string }[] }>({
      id: 'asl.boreSight.claimedTh',
      event: 'sk2.ordnance.shot',
      handler: (ctx, ev) => {
        if (ev.payload.explain?.some((n) => n.id === CASE_M_TH)) reveal(ctx, [ev.payload.weapon], ev.payload.target);
      },
    });
    r.on<{ attack: { target: LocId; parts: PieceId[] }; explain?: { id: string }[] }>({
      id: 'asl.boreSight.claimedIft',
      event: 'sk1.fire.attack',
      handler: (ctx, ev) => {
        if (ev.payload.explain?.some((n) => n.id === CASE_M_IFT)) reveal(ctx, ev.payload.attack.parts, ev.payload.attack.target);
      },
    });

    // C6.43: lost for good once the weapon leaves its setup Location, changes Entrenched position, (un)Hooks, (un)Limbers, is
    // dismantled, or its vehicle changes VCA.
    r.afterAction({
      id: 'asl.boreSight.lose',
      run(ctx) {
        const st = ctx.state.ext[BORE_SIGHT_EXT] as BoreSightState | undefined;
        if (!st?.records.length) return;
        for (const rec of st.records) {
          const why = recordBroken(ctx, rec);
          if (why) ctx.emit(BORE_SIGHT_LOST_EVENT, { weapon: rec.weapon, side: rec.side, reason: why, ...(rec.revealed ? { revealed: true as const } : {}) });
        }
      },
    });

    // The records are the owner's secret until claimed (C6.42: "must be recorded").
    r.redact({
      id: 'asl.boreSight.redact',
      ext: BORE_SIGHT_EXT,
      redactExt(slice, viewer) {
        const st = slice as BoreSightState;
        const records = st.records.filter((x) => !hiddenFrom(x, viewer));
        return records.length || st.done?.length ? { records, ...(st.done?.length ? { done: st.done } : {}) } : undefined;
      },
      events: [BORE_SIGHT_SET_EVENT, BORE_SIGHT_CLEARED_EVENT, BORE_SIGHT_LOST_EVENT],
      redactEvent(ev: GameEvent, viewer) {
        if (ev.type === BORE_SIGHT_SET_EVENT) return hiddenFrom((ev.payload as { record: BoreSightRecord }).record, viewer) ? null : ev;
        return hiddenFrom(ev.payload as { side: SideId; revealed?: true }, viewer) ? null : ev;
      },
      quietWhenUnchanged: () => true,
    });
  },
};
