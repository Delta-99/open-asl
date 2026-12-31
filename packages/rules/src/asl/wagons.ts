import { Layer, type Action, type Ctx, type Piece, type PieceId, type QueryEnv, type RuleModule } from '@asl/engine';
import { PHASE_DECISION } from '../common/turn';
import { byId, defOf, statics, swHeldBy } from '../common/pieces';
import type { SwDef, VehicleDef } from '../common/statics';
import { P as MP, type UnitFn } from '../sk1/morale';
import { MOVE_ENTERED, moveState, type MoveEnteredFn } from '../sk1/movement';
import { T, isBroken, isCx, pieceOf, setTags } from '../sk1/status';
import { weatherOf } from '../sk1/weather';
import { plowedHexside } from './winterGround';
import { levelOf } from '../sk2/elevation';
import { inMotion, isImmobile, isWreck, vehicle } from '../sk3/status';
import { VS, applyVehicleEffect, type EffectAppliedFn } from '../sk3/vehicleStatus';
import { abruptChange, abruptExtra } from './abruptElevation';
import { passengersOf, weaponsAboard } from './passengers';
import { towedGunOf } from './towing';
import { wireKnownTo } from './wire';
import { wreckCheck } from './wreckCheck';

/*
 * Horse-Drawn Transport (ASLRB D12; full ASL only, no Starter Kit counter is a wagon).
 * - D12.1: "Horse-Drawn transport (hereafter referred to as a Wagon) is considered vehicular in nature except that it expends
 *   MF rather than MP ... entry of a road hexside costs one MF—not 1/2 MP, there is no MF cost for starting or stopping, and
 *   entry of higher terrain costs double [EXC: Abrupt Elevation Change; B10.51] MF—not an additional four MP. However, a
 *   wagon must expend one MF for each hexspine change in its VCA." Its column is the Terrain Chart's Horse Drawn one
 *   (`asl/vehicleColumns.ts`); the road rate, start/stop and uphill costs are the Starter Kit's vehicle seams answered here.
 *   An Abrupt Elevation Change costs a wagon the MF of B10.51 (two MF per intermediate level up, one down), not the MP.
 *   "References to MP expenditures/requirements apply equally to the MF of horse-drawn transport": its allotment is its MP
 *   field, read as MF. "A wagon leaves no wreck (or burning wreck) when destroyed": it is removed.
 * - Q&A [K33] to D2.4, D2.401, D12.1 & E11.535: "The player simply states that the wagon will remain In Motion and places a
 *   Motion counter—otherwise it is assumed to Stop": a wagon may end its MPh In Motion whatever MF it has left
 *   (`vehicle.freeMotion`), and stopping costs nothing.
 * - D12.2: "A player can declare that two wagon counters will tow one Gun whose M# is ≥ 2. The combined wagons are treated as
 *   one wagon in all respects [EXC: its Towing Number is 2 (T2) and it is a Large Target (1.72)]." Combined (`wagon.combine`)
 *   and split (`wagon.split`) only while both are Stopped at the start of their MPh with no Gun in tow; the second counter
 *   goes wherever the first goes and does not move by itself, carries no Passengers of its own (the pair carries one
 *   wagon's), and an attack that eliminates or immobilizes one does the same to the other.
 * - D12.3: "A single wagon has an average Target Size (1.73); only combined wagons (12.2) have large Target Size": -1 To Hit.
 * - D12.4 Gallop: "Provided it is not already CX, a wagon may increase its MF allotment by half for its present MPh by
 *   declaring a Gallop at the start of that MPh and placing a CX counter on the unit. The CX counter affects both the wagon and
 *   any Passengers on it. Any wagon increasing its MF in this manner must undergo an immediate Wreck Check dr in every hex in
 *   which it changes its VCA or pays more than one MF for entry [EXC: entering a higher elevation via a road hexside]. If it
 *   rolls a 6, the wagon is eliminated. Any Passengers/SW are broken/malfunctioned (or eliminated in the case of X# SW)." Not
 *   when its CX came off at the start of this MPh either (the Q&A to A4.5, A4.51 & A13.36, as for Double Time). One Wreck
 *   Check per hex: the `wagonGallop` tag holds the hex of its latest check. The towed Gun goes with the wagon (C10.1).
 * - D12.5: "A sledge is the equivalent of a wagon in all respects except for its higher T# and cs#, and its smaller movement
 *   allotment which, unlike most vehicles, is never reduced by the effects of snow"; "for use in Snow scenarios": a sledge
 *   moves only where the ground is snow. Its counter prints T6, as the wagon's does.
 */

export const WAGON_GALLOP = 'wagonGallop';
/** ext: combined wagons (D12.2), the lead counter's id → the second's. */
export const WAGON_PAIRS = 'asl.wagonPairs';
export const WAGON_GALLOP_EVENT = 'asl.wagon.gallop';
export const WAGON_COMBINE_EVENT = 'asl.wagon.combine';
export const WAGON_WRECKED_EVENT = 'asl.wagon.wrecked';

export type WagonAction =
  | (Action & { type: 'wagon.gallop'; vehicle: PieceId })
  | (Action & { type: 'wagon.combine'; lead: PieceId; second: PieceId })
  | (Action & { type: 'wagon.split'; lead: PieceId });

/** A wagon or sledge (D12.1): Horse-Drawn transport. */
export const isWagon = (d: VehicleDef | null | undefined): boolean => !!d && (d.vehicleClass === 'wagon' || d.movementType === 'horseDrawn');
export const isWagonPiece = (env: QueryEnv, id: PieceId): boolean => {
  const p = env.state.pieces[id];
  return !!p && isWagon(vehicle(env, p));
};

export const wagonPairs = (env: QueryEnv): Record<PieceId, PieceId> => (env.state.ext[WAGON_PAIRS] as Record<PieceId, PieceId> | undefined) ?? {};
/** The lead counter of the combined wagons `id` belongs to, and the other one; null when it is not combined. */
export function pairOf(env: QueryEnv, id: PieceId): { lead: PieceId; second: PieceId } | null {
  for (const [lead, second] of Object.entries(wagonPairs(env))) if (lead === id || second === id) return { lead, second };
  return null;
}
const isSecond = (env: QueryEnv, id: PieceId) => pairOf(env, id)?.second === id;
export const isGalloping = (p: Piece | undefined): boolean => p?.tags[WAGON_GALLOP] !== undefined;

const onSnow = (env: QueryEnv) => {
  const g = weatherOf(env).ground;
  return g === 'snow' || g === 'deepSnow';
};

/** Why `vid` may not declare a Gallop now (D12.4), or null. */
export function wagonGallopIllegal(env: QueryEnv, vid: PieceId): string | null {
  const p = env.state.pieces[vid];
  if (!p || !isWagon(vehicle(env, p))) return 'Not a wagon';
  if (env.state.phase !== 'MPh') return 'A Gallop is declared at the start of the wagon\'s MPh (ASLRB D12.4)';
  if (p.side !== env.state.attacker) return 'Not your wagon';
  if (p.loc.kind !== 'hex' && p.loc.kind !== 'offboard') return 'The wagon is not in play';
  if (isWreck(p) || isImmobile(p)) return 'The wagon cannot move';
  if (isGalloping(p)) return 'The wagon is already Galloping';
  if (isCx(p)) return 'The wagon is already CX (ASLRB D12.4)';
  if (p.tags['cxPrev'] !== undefined) return 'The wagon was CX when this MPh began: no Gallop this MPh (ASLRB D12.4; Q&A to A4.5, A4.51 & A13.36)';
  if (p.tags[T.moved]) return 'The wagon has already moved this MPh';
  if (isSecond(env, vid)) return 'Combined wagons Gallop as one: declare it for the lead wagon (ASLRB D12.2)';
  // E3.7331 (as E3.733 for Cavalry): with no plowed road hexside out of its hex, a Gallop could never be used.
  if (p.loc.kind === 'hex' && weatherOf(env).ground === 'deepSnow') {
    const at = p.loc.hex;
    if (!statics(env).map.neighbors(at).some((n) => plowedHexside(env, at, n))) return 'In Deep Snow a wagon Gallops only across plowed road hexsides (ASLRB E3.7331)';
  }
  const ms = moveState(env);
  if (ms && ms.units[0] !== vid) return 'Finish moving the current stack first';
  if (ms && ((ms.spent[vid] ?? 0) > 0 || ms.hexesEntered > 0)) return 'A Gallop is declared at the start of the wagon\'s MPh, before it spends any MF (ASLRB D12.4)';
  return null;
}

const stoppedAtStart = (env: QueryEnv, p: Piece): string | null => {
  if (p.loc.kind !== 'hex') return 'Only on the map';
  if (inMotion(p)) return 'The wagons must be Stopped';
  if (p.tags[T.moved]) return 'Only at the start of their MPh, before either moves';
  if (isWreck(p) || isImmobile(p)) return 'An immobile wagon cannot be combined';
  if (isCx(p)) return 'A CX (Galloping) wagon cannot be combined';
  return null;
};

/** Why `lead` and `second` may not be combined now (D12.2), or null. */
export function wagonCombineIllegal(env: QueryEnv, lead: PieceId, second: PieceId): string | null {
  if (lead === second) return 'Two wagon counters are combined';
  const a = env.state.pieces[lead];
  const b = env.state.pieces[second];
  if (!a || !b || !isWagon(vehicle(env, a)) || !isWagon(vehicle(env, b))) return 'Only two wagons are combined (ASLRB D12.2)';
  if (env.state.phase !== 'MPh') return 'Wagons are combined at the start of their MPh';
  if (a.side !== env.state.attacker || b.side !== a.side) return 'Not your wagons';
  if (pairOf(env, lead) || pairOf(env, second)) return 'A wagon already combined';
  const why = stoppedAtStart(env, a) ?? stoppedAtStart(env, b);
  if (why) return why;
  if (a.loc.kind !== 'hex' || b.loc.kind !== 'hex' || a.loc.hex !== b.loc.hex || (a.loc.level ?? 0) !== (b.loc.level ?? 0)) return 'The wagons must share a Location';
  if (moveState(env)) return 'Finish moving the current stack first';
  if (towedGunOf(env, lead) || towedGunOf(env, second)) return 'Not while either wagon tows a Gun (hook the Gun up to the combined wagons)';
  if (passengersOf(env, second).length || weaponsAboard(env, second).length) return 'The second wagon must be empty: the combined wagons carry one wagon\'s Passengers (ASLRB D12.2)';
  return null;
}

/** Why the combined wagons led by `lead` may not split now, or null. */
export function wagonSplitIllegal(env: QueryEnv, lead: PieceId): string | null {
  const pair = pairOf(env, lead);
  if (!pair || pair.lead !== lead) return 'Not combined wagons';
  const a = pieceOf(env, lead);
  if (env.state.phase !== 'MPh' || a.side !== env.state.attacker) return 'Combined wagons split at the start of their MPh';
  if (moveState(env)) return 'Finish moving the current stack first';
  const why = stoppedAtStart(env, a);
  if (why) return why;
  if (towedGunOf(env, lead)) return 'Not with a Gun in tow: unhook it first';
  return null;
}

/** The pairs after a change; `combined` or `split` names the pair the player's declaration made or ended (for the log). */
function setPairs(ctx: Ctx, pairs: Record<PieceId, PieceId>, note: { combined?: [PieceId, PieceId]; split?: [PieceId, PieceId] } = {}) {
  ctx.emit(WAGON_COMBINE_EVENT, { pairs, ...note });
}

/**
 * D12.4: a failed Wreck Check. "the wagon is eliminated. Any Passengers/SW are broken/malfunctioned (or eliminated in the
 * case of X# SW)": the Passengers are put in its Location broken (no survival check: they are not in a wreck), their SW and
 * any lying aboard malfunctioned or (X#) eliminated, then the wagon goes (with its Gun in tow, C10.1).
 */
function wreckWagon(ctx: Ctx, vid: PieceId) {
  const v = pieceOf(ctx, vid);
  if (v.loc.kind !== 'hex') return;
  const { hex, level } = v.loc;
  const pass = passengersOf(ctx, vid);
  const loose = weaponsAboard(ctx, vid);
  const sws = [...pass.flatMap((u) => swHeldBy(ctx.state, u.id)), ...loose].sort(byId);
  for (const u of pass) ctx.emit('piece.moved', { id: u.id, loc: { kind: 'hex', hex, ...(level ? { level } : {}) } });
  for (const w of loose) ctx.emit('piece.moved', { id: w.id, loc: { kind: 'hex', hex, ...(level ? { level } : {}) } });
  ctx.emit(WAGON_WRECKED_EVENT, { vehicle: vid, units: pass.map((p) => p.id), sw: sws.map((w) => w.id) });
  for (const u of pass) if (!isBroken(pieceOf(ctx, u.id))) ctx.proc<UnitFn>(MP.breakUnit)(ctx, u.id, 'its wagon failed a Wreck Check (ASLRB D12.4)');
  for (const w of sws) {
    const sw = ctx.state.pieces[w.id];
    if (!sw || sw.loc.kind === 'eliminated') continue;
    if ((defOf(ctx, sw) as SwDef).x !== undefined) ctx.emit('piece.eliminated', { id: w.id, reason: 'X# SW of a wagon that failed a Wreck Check (ASLRB D12.4)' });
    else if (sw.tags[T.malf] !== true) setTags(ctx, w.id, { [T.malf]: true });
  }
  applyVehicleEffect(ctx, vid, 'wreck', 'failed Wreck Check (ASLRB D12.4)');
}

/** A Galloping wagon's Wreck Check in `hex`, once per hex (D12.4). */
function gallopCheck(ctx: Ctx, vid: PieceId, hex: string) {
  const p = ctx.state.pieces[vid];
  if (!p || !isGalloping(p) || p.tags[WAGON_GALLOP] === hex || isWreck(p)) return;
  setTags(ctx, vid, { [WAGON_GALLOP]: hex });
  const res = wreckCheck(ctx, vid, 'gallop');
  if (res?.wrecked) wreckWagon(ctx, vid);
}

export const aslWagonsModule: RuleModule = {
  id: 'asl.wagons',
  ref: 'ASLRB D12.1-D12.5, D.2',
  summary: 'Horse-Drawn transport: MF by the Horse Drawn column, free start and stop, Motion at will, Gallop with Wreck Checks, combined wagons, sledges.',
  requires: ['sk1.movement', 'asl.passengers', 'asl.towing', 'asl.wreckCheck'],
  install(r) {
    r.event({ type: WAGON_GALLOP_EVENT, apply() {} });
    r.event({ type: WAGON_WRECKED_EVENT, apply() {} });
    r.event<{ pairs: Record<PieceId, PieceId>; combined?: [PieceId, PieceId]; split?: [PieceId, PieceId] }>({
      type: WAGON_COMBINE_EVENT,
      apply(draft, { pairs }) {
        if (Object.keys(pairs).length) draft.ext[WAGON_PAIRS] = pairs;
        else delete draft.ext[WAGON_PAIRS];
      },
    });

    const wagon = (env: QueryEnv, id: PieceId) => isWagonPiece(env, id);
    // D12.1 MF semantics through the Starter Kit's vehicle seams.
    r.contribute({ id: 'asl.wagon.roadRate', query: 'vehicle.roadRate', ref: 'ASLRB D12.1', when: ({ vehicle: id }, env) => wagon(env, id), apply: () => 1 });
    // The Horse Drawn column's Open Ground rate (1 MF) offboard and in VBM is asl/vehicleColumns' (D12.1, D2.3), so the
    // weather's offboard extra (E3.9, A2.51) still adds to it.
    r.contribute({ id: 'asl.wagon.startStop', query: 'vehicle.startStopMp', ref: 'ASLRB D12.1', when: ({ vehicle: id }, env) => wagon(env, id), apply: () => 0 });
    r.contribute({
      id: 'asl.wagon.uphill',
      query: 'vehicle.uphillMp',
      ref: 'ASLRB D12.1, B10.4',
      label: 'x2 MF entering higher terrain (wagon)',
      when: ({ vehicle: id }, env) => wagon(env, id),
      apply: (_v, { cost }) => cost * 2,
    });
    r.contribute({ id: 'asl.wagon.freeMotion', query: 'vehicle.freeMotion', ref: 'ASLRB D12.1; Q&A to D2.4, D2.401, D12.1 & E11.535', when: ({ vehicle: id }, env) => wagon(env, id), apply: () => true });
    // D12.1 EXC: an Abrupt Elevation Change costs a wagon B10.51's MF, not the vehicles' MP.
    r.suppress<'vehicle.stepEntryCost'>({ id: 'asl.wagon.abrupt.notMp', query: 'vehicle.stepEntryCost', target: 'asl.abrupt.mp', ref: 'ASLRB D12.1', when: ({ ms }, env) => wagon(env, ms.units[0]!) });
    r.contribute({
      id: 'asl.wagon.abrupt',
      query: 'vehicle.stepEntryCost',
      ref: 'ASLRB D12.1, B10.51',
      when: ({ ms, to }, env) => wagon(env, ms.units[0]!) && abruptChange(env, ms.hex ?? null, to) !== 0,
      apply: (v, { ms, to }, env) => v + abruptExtra(abruptChange(env, ms.hex ?? null, to), false),
    });

    // D12.4: the Gallop's half again of the allotment (8 MF to 12, a sledge's 6 to 9).
    r.contribute({
      id: 'asl.wagon.gallopMf',
      query: 'unit.mf',
      ref: 'ASLRB D12.4',
      label: 'x1½ MF Gallop',
      when: ({ unit }, env) => isGalloping(env.state.pieces[unit]) && wagon(env, unit),
      apply: (v) => v * 1.5,
    });

    // D12.5: "for use in Snow scenarios".
    r.contribute({
      id: 'asl.wagon.sledgeSnow',
      query: 'vehicle.cannotStart',
      ref: 'ASLRB D12.5',
      apply: (v, { vehicle: id }, env) => v ?? (vehicle(env, pieceOf(env, id))?.sledge && !onSnow(env) ? 'A sledge moves only on snow (ASLRB D12.5)' : null),
    });
    // D12.2: the second counter of combined wagons goes only with the first.
    const secondStays = (env: QueryEnv, id: PieceId) => (isSecond(env, id) ? `Combined with ${pairOf(env, id)!.lead}: the combined wagons move as one (ASLRB D12.2)` : null);
    r.contribute({ id: 'asl.wagon.secondStays', query: 'vehicle.cannotStart', ref: 'ASLRB D12.2', apply: (v, { vehicle: id }, env) => v ?? secondStays(env, id) });
    r.contribute({ id: 'asl.wagon.secondBegins', query: 'vehicle.cannotBegin', ref: 'ASLRB D12.2', apply: (v, { vehicle: id }, env) => v ?? secondStays(env, id) });
    r.contribute({ id: 'asl.wagon.secondEmpty', query: 'vehicle.ppCapacity', ref: 'ASLRB D12.2', when: ({ vehicle: id }, env) => isSecond(env, id), apply: () => 0 });
    r.contribute({
      id: 'asl.wagon.pairTow',
      query: 'vehicle.towNumber',
      ref: 'ASLRB D12.2',
      when: ({ vehicle: id }, env) => pairOf(env, id)?.lead === id,
      apply: () => 2,
    });
    r.contribute({
      id: 'asl.wagon.pairLarge',
      query: 'ordnance.thDrm',
      ref: 'ASLRB D12.2, D12.3, C3 Case 22',
      label: '-1 Large Target (combined wagons)',
      when: (sc, env) => sc.shot.targetType === 'VTT' && !!sc.targetVehicle && !!pairOf(env, sc.targetVehicle),
      apply: (v) => v - 1,
    });
    // "Case J (but never J1, J2, J3, or J4) will apply" to a moving wagon (Q&A to D2.4, D2.401, D12.1 & E11.535).
    r.contribute({ id: 'asl.wagon.caseJ', query: 'ordnance.caseJMp', layer: Layer.Clamp, ref: 'Q&A to D2.4, D2.401, D12.1 & E11.535', when: ({ vehicle: id }, env) => wagon(env, id), apply: () => null });
    // "Cavalry, motorcycles, or horse-drawn vehicles may not enter a Wire Location" (B26.42); Wire it cannot know of is found by the attempt (`asl/wire.ts`).
    r.contribute({
      id: 'asl.wagon.wire',
      query: 'vehicle.stepIllegal',
      layer: Layer.Clamp,
      ref: 'ASLRB B26.42',
      apply: (v, { ms, to }, env) => v ?? (wagon(env, ms.units[0]!) && wireKnownTo(env, to, env.state.attacker) ? 'A wagon may not enter a Wire Location (ASLRB B26.42)' : null),
    });

    // E3.7331: in Deep Snow "Gallop is allowed only if entirely across plowed road hexsides".
    r.contribute({
      id: 'asl.wagon.deepSnowGallop',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB E3.7331',
      apply: (v, { ms, to }, env) =>
        v ?? (wagon(env, ms.units[0]!) && isGalloping(env.state.pieces[ms.units[0]!]) && weatherOf(env).ground === 'deepSnow' && !plowedHexside(env, ms.hex ?? null, to) ? 'In Deep Snow a wagon Gallops only across plowed road hexsides (ASLRB E3.7331)' : null),
    });
    // The second counter goes wherever the first goes.
    r.on<{ id: PieceId; loc: Piece['loc'] }>({
      id: 'asl.wagon.pairMoves',
      event: 'piece.moved',
      handler(ctx, ev) {
        const pair = pairOf(ctx, ev.payload.id);
        if (!pair || pair.lead !== ev.payload.id || ev.payload.loc.kind !== 'hex') return;
        const s = ctx.state.pieces[pair.second];
        if (!s || JSON.stringify(s.loc) === JSON.stringify(ev.payload.loc)) return;
        ctx.emit('piece.moved', { id: pair.second, loc: ev.payload.loc });
      },
    });
    r.on<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.wagon.pairTags',
      event: 'piece.tagged',
      handler(ctx, ev) {
        const pair = pairOf(ctx, ev.payload.id);
        if (!pair || pair.lead !== ev.payload.id) return;
        // Its facing, Motion and moved status are the pair's.
        const keep = Object.fromEntries(Object.entries(ev.payload.tags).filter(([k]) => k === 'vca' || k === 'ca' || k === 'motion' || k === 'movingTarget' || k === T.moved)) as Record<string, string | number | boolean | null>;
        if (Object.keys(keep).length) setTags(ctx, pair.second, keep);
      },
    });

    // D12.1: no wreck. D12.2: the combined wagons are one target.
    r.procedure<EffectAppliedFn>(VS.effectApplied, (next) => (ctx, vid, effect, before, opts) => {
      next?.(ctx, vid, effect, before, opts);
      const pair = pairOf(ctx, vid);
      if (pair) {
        const other = pair.lead === vid ? pair.second : pair.lead;
        const o = ctx.state.pieces[other];
        if (effect === 'wreck') {
          const pairs = { ...wagonPairs(ctx) };
          delete pairs[pair.lead];
          setPairs(ctx, pairs);
          if (o && o.loc.kind === 'hex' && !isWreck(o)) applyVehicleEffect(ctx, other, 'wreck', 'the wagon it was combined with was destroyed (ASLRB D12.2)');
        } else if (effect === 'immobilized' && o && !isImmobile(o)) applyVehicleEffect(ctx, other, 'immobilized', 'the wagon it is combined with (ASLRB D12.2)');
      }
      if (effect === 'wreck' && isWagonPiece(ctx, vid) && ctx.state.pieces[vid]?.loc.kind === 'hex') ctx.emit('piece.eliminated', { id: vid, reason: 'A wagon leaves no wreck (ASLRB D12.1)' });
    });

    // D12.4 Wreck Checks: entering a hex for more than one MF (not up via a road hexside), or a VCA change.
    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      next?.(ctx, ms);
      const vid = ms.vehicle ? ms.units[0] : undefined;
      if (!vid || !ms.hex || !isGalloping(ctx.state.pieces[vid])) return;
      const up = !!ms.from && levelOf(ctx, ms.hex) > levelOf(ctx, ms.from);
      if (ms.mfHere > 1 && !(up && ms.viaRoad)) gallopCheck(ctx, vid, ms.hex);
    });
    r.on<{ vehicle: PieceId; kind: string; hex: string | null }>({
      id: 'asl.wagon.gallopTurn',
      event: 'sk3.vehicle.move',
      handler(ctx, ev) {
        if (ev.payload.kind !== 'turn' || !ev.payload.hex) return;
        gallopCheck(ctx, ev.payload.vehicle, ev.payload.hex);
      },
    });

    r.action<WagonAction & { type: 'wagon.gallop' }>({
      type: 'wagon.gallop',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh') return [];
        return Object.values(env.state.pieces)
          .filter((p) => p.side === env.state.attacker && isWagon(vehicle(env, p)) && !wagonGallopIllegal(env, p.id))
          .sort(byId)
          .map((p) => ({ type: 'wagon.gallop' as const, vehicle: p.id }));
      },
      validate: (env, a) => wagonGallopIllegal(env, a.vehicle),
      resolve(ctx, a) {
        const pass = passengersOf(ctx, a.vehicle).map((p) => p.id);
        setTags(ctx, a.vehicle, { [T.cx]: true, [WAGON_GALLOP]: '' });
        // "The CX counter affects both the wagon and any Passengers on it."
        for (const u of pass) if (!isCx(pieceOf(ctx, u))) setTags(ctx, u, { [T.cx]: true });
        ctx.emit(WAGON_GALLOP_EVENT, { vehicle: a.vehicle, passengers: pass });
        const ms = moveState(ctx);
        if (ms && ms.units[0] === a.vehicle) {
          const mf = ctx.query('unit.mf', { unit: a.vehicle, stack: [a.vehicle], doubleTime: false }, ms.allowance[a.vehicle] ?? 0);
          ctx.emit('sk1.move.state', { state: { ...ms, allowance: { ...ms.allowance, [a.vehicle]: mf } } });
        }
      },
    });
    r.action<WagonAction & { type: 'wagon.combine' }>({
      type: 'wagon.combine',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' || moveState(env)) return [];
        const ws = Object.values(env.state.pieces).filter((p) => p.side === env.state.attacker && isWagon(vehicle(env, p)) && p.loc.kind === 'hex').sort(byId);
        const out: { type: 'wagon.combine'; lead: PieceId; second: PieceId }[] = [];
        for (const a of ws) for (const b of ws) if (a.id < b.id && !wagonCombineIllegal(env, a.id, b.id)) out.push({ type: 'wagon.combine', lead: a.id, second: b.id });
        return out;
      },
      validate: (env, a) => wagonCombineIllegal(env, a.lead, a.second),
      resolve(ctx, a) {
        setPairs(ctx, { ...wagonPairs(ctx), [a.lead]: a.second }, { combined: [a.lead, a.second] });
        const l = pieceOf(ctx, a.lead);
        setTags(ctx, a.second, { vca: (l.tags['vca'] as number | undefined) ?? null, ca: (l.tags['ca'] as number | undefined) ?? null });
      },
    });
    r.action<WagonAction & { type: 'wagon.split' }>({
      type: 'wagon.split',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh' || moveState(env)) return [];
        return Object.keys(wagonPairs(env))
          .filter((lead) => !wagonSplitIllegal(env, lead))
          .sort()
          .map((lead) => ({ type: 'wagon.split' as const, lead }));
      },
      validate: (env, a) => wagonSplitIllegal(env, a.lead),
      resolve(ctx, a) {
        const pairs = { ...wagonPairs(ctx) };
        const second = pairs[a.lead]!;
        delete pairs[a.lead];
        setPairs(ctx, pairs, { split: [a.lead, second] });
      },
    });

    // A pair whose counter left play (eliminated otherwise) is no pair.
    r.afterAction({
      id: 'asl.wagon.pairsClean',
      run(ctx) {
        const pairs = wagonPairs(ctx);
        const keep = Object.fromEntries(Object.entries(pairs).filter(([l, s]) => ctx.state.pieces[l]?.loc.kind === 'hex' && ctx.state.pieces[s]?.loc.kind === 'hex'));
        if (Object.keys(keep).length !== Object.keys(pairs).length) setPairs(ctx, keep);
      },
    });

    // The Gallop lasts its MPh; its CX counter comes off as CX does (next MPh).
    r.on<{ phase: string }>({
      id: 'asl.wagon.gallopEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[WAGON_GALLOP] !== undefined).sort(byId)) setTags(ctx, p.id, { [WAGON_GALLOP]: null });
      },
    });
  },
};
