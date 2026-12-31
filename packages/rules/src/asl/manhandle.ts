import type { HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, statics } from '../common/pieces';
import { hexOfLoc, locOf } from '../common/location';
import { MOVE_FINISH, moveInternals, moveState, type MoveFinishFn } from '../sk1/movement';
import { gun, isCx, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { hasFeature, isRoadHex, isWoodsRoad, terrainOf } from '../sk1/terrain';
import { weatherOf } from '../sk1/weather';
import { MANHANDLE_LOW_AMMO } from '../sk2/manhandle';
import { T3 } from '../sk3/status';
import { SMC_CREW, pushCrewIllegal } from './gunCrew';
import { isRubbled } from './rubble';
import { shownCounter } from './fortifications';
import { laborLoc, laborTag, parseLabor } from './labor';
import { roadblockBetween } from './roadblocks';
import { plowedHexside } from './winterGround';

/*
 * Full ASL Manhandling beyond the Starter Kit's (ASLRB C10.3, B24.8, A4.51; SK4 6.5 has no Labor, TI or CX penalty):
 * - Labor (B24.8, C10.3): "If the Final Manhandling DR is > the M# ... the pushing unit(s) receives a -1 Labor counter for
 *   use in its next attempt"; a second failure of the same DR flips it to -2. The Task is pushing that Gun out of its
 *   Location: the counter goes on every unit of the failed attempt and on the Gun (Q&A [Hadady to Cocke, ASLML 2000] to
 *   C6.43, C6.5, C10.3 & C11.3), key `manhandle:<Location>`; the next attempt from that Location takes the best Labor
 *   among its pushers "even if joined by new units" (B24.8), provided the Gun is the one that earned it; it stays until
 *   the Task is achieved (the push leaves the Location) or the units leave the Location (`asl.labor.left`). A Labor of
 *   another Task (Entrenching, Clearance) gives nothing to a push.
 * - TI (C10.3, A4.8): "In all three cases, the Gun and its pushing Infantry become TI for the rest of that Player Turn when
 *   their pushing/hooking up has ended": every unit of a stack that made a Manhandling DR, and the Gun, when its move ends;
 *   the helpers too (the DRM row: "such units also become TI").
 * - The DRM (C10.3 MANHANDLING DRM): "+X is positive TEM of hexside crossed plus that of hex entered" (a known roadblock
 *   hexside: +2, its wall TEM, B29.3; Q&A [Gen24.2; An95w; An96] to C10.3: none through a road gap, and a roadblock fills
 *   its road), "-1 or -2 Per Labor Status (B24.8)", and +1 for a CX pusher (A4.51 "any labor task"; Q&A [K33] to A4.51 &
 *   C10.3).
 * - The crew (C10.111): a MMC, or five SMC, among the pushers ("it takes five SMC to equal a crew").
 * - "+Y is pushing unit's MF expenditure for hex entered", at "double its normal MF cost": the normal cost includes the road
 *   movement rate across a road hexside (B3.4 "Infantry may cross any road hexside at a cost of one MF"; only the road
 *   bonus is NA), so a push along a road into a road or Woods-Road hex pays it, the mover taking the woods of a Woods-Road
 *   hex if he likes (as any Infantry move, B13.31). Such an entry takes no TEM of the hex (B3.3: "subject to Interdiction/
 *   FFMO instead of the TEM of the other terrain"; Q&A [K33] to B13.31 & C10.3, and [Gen24.2] to C10.3 for a bridge).
 * - The helpers row: "Per additional pushing crew/HS up to a maximum of -4 (-2 per additional squad, -1 if only pushing MMC
 *   is squad)". The possessor is the crew that pushes the Gun ("a Gun it possesses", C10.111); every other crew/HS is -1,
 *   every other squad -2, the possessing squad -1 when it is the only pushing MMC, every further five SMC -1; at most -4.
 * - "+3 Pushing into/from a mud or deep snow hex", and the road row's "unless into/from mud/deep snow unless paved/plowed":
 *   under Mud (E3.6) every hex is mud but a paved road is "not affected by Mud", so a push along a paved road hexside takes
 *   neither the +3 nor loses the -2. Deep Snow is not in the engine.
 * - "-2 Low Ammo counter (D3.71) is placed on Gun prior to DR": the pushers may place one before any push
 *   (`move.manhandle.lowAmmo`), and a Gun bearing one takes the -2 on each Manhandling DR (the counter was placed before it).
 * - B23.423: "A nonvehicular weapon on a 5/8" counter may be set up or pushed into a building/rubble only if it is either a
 *   small target (C2.271) or an AT/INF Gun that is not a large target"; C2.7: no Gun occupies a Water Obstacle, crag, marsh
 *   or Irrigated paddy (Q&A [An96] to C10.3 & E5.2: none is pushed into one).
 */

/** Whether Mud or Deep Snow is in effect (E3.61, E3.7332). */
const mud = (env: QueryEnv) => weatherOf(env).ground === 'mud' || weatherOf(env).ground === 'deepSnow';
/** A push along a paved road hexside (B3.1: entry is per the hexside's road; both hexes are paved road hexes here). */
const pavedPush = (env: QueryEnv, from: HexId, to: HexId) => !!statics(env).map.roadHexside?.(from, to) && hasFeature(env, from, 'road:paved') && hasFeature(env, to, 'road:paved');
/** The Mud row: +3 under Mud unless along a paved road, under Deep Snow unless along a plowed road (E3.61, E3.7332, C10.3). */
const mudDrm = (env: QueryEnv, from: HexId, to: HexId) => mud(env) && !(weatherOf(env).ground === 'mud' ? pavedPush(env, from, to) : plowedHexside(env, from, to));

/** The helpers row (C10.3): the DRM the pushers other than the possessing crew bring, at most -4. */
export function helpersDrm(env: QueryEnv, gunId: PieceId, units: PieceId[]): number {
  const g = pieceOf(env, gunId);
  const holder = g.loc.kind === 'held' ? g.loc.by : null;
  const holderMmc = holder ? mmc(env, pieceOf(env, holder)) : null;
  let d = 0;
  let smcs = 0;
  let mmcs = 0;
  for (const u of units) {
    const p = env.state.pieces[u];
    if (!p) continue;
    const m = mmc(env, p);
    if (m) mmcs++;
    else if (smc(env, p)) smcs++;
    if (u === holder || !m) continue;
    d -= m.kind === 'squad' ? 2 : 1;
  }
  if (holderMmc?.kind === 'squad' && mmcs === 1) d -= 1;
  // The possessing SMC and four more are the crew; every further five is an additional crew (C10.111).
  d -= Math.floor((holderMmc ? smcs : Math.max(0, smcs - SMC_CREW)) / SMC_CREW);
  return Math.max(-4, d);
}

/** Why the pushers may not place a Low Ammo counter on `gunId` now (C10.3, D3.71), or null. */
export function lowAmmoPlaceIllegal(env: QueryEnv, gunId: PieceId): string | null {
  const g = env.state.pieces[gunId];
  if (!g || !gun(env, g)) return 'Not a Gun';
  if (g.tags[T3.lowAmmo] === true) return 'The Gun already has a Low Ammo counter';
  return null;
}

/** C2.7 terrain no Gun occupies. */
const NO_GUN = /marsh|pond|river|canal|lake|ocean|water|crag|paddy/;
/** Why a Gun may not be pushed into `to` for what is there (B23.423, C2.7), or null. */
export function pushPlaceIllegal(env: QueryEnv, gunId: PieceId, to: HexId): string | null {
  const d = gun(env, pieceOf(env, gunId));
  if (!d) return null;
  const id = terrainOf(env, to).id;
  if (NO_GUN.test(id) && !id.includes('bridge')) return 'A Gun cannot occupy a Water Obstacle, crag, marsh or paddy (ASLRB C2.7)';
  const building = !!statics(env).map.hex(to)?.buildingId || id.startsWith('rubble') || isRubbled(env, to);
  if (building && d.targetSize !== 'small' && !((d.type === 'AT' || d.type === 'INF') && d.targetSize !== 'large'))
    return 'Only a small target Gun, or an AT/INF Gun that is not a large target, is pushed into a building or rubble (ASLRB B23.423)';
  return null;
}

const TASK = 'manhandle';
const taskOf = (loc: string) => `${TASK}:${loc}`;
/** The Labor DRM `p` holds for pushing out of Location `loc` (0 when none). */
const laborFor = (p: Piece | undefined, loc: string): number => {
  const l = p ? parseLabor(p.tags['labor']) : null;
  return l && l.task === taskOf(loc) ? l.drm : 0;
};

/** The Manhandling Labor DRM of a push by `units` of `gun` out of `from` (B24.8): the best among the pushers, when the Gun earned it there. */
export function manhandleLabor(env: QueryEnv, gun: PieceId, units: PieceId[], from: HexId): number {
  const loc = locOf(env.state, pieceOf(env, units[0]!)) ?? from;
  if (laborFor(env.state.pieces[gun], loc) === 0) return 0;
  return Math.min(0, ...units.map((u) => laborFor(env.state.pieces[u], loc)));
}

export const aslManhandleModule: RuleModule = {
  id: 'asl.manhandle',
  ref: 'ASLRB C10.3, B24.8, A4.51, A4.8',
  summary: 'Manhandling in full ASL: the C10.3 DRM chart (helpers, Low Ammo, Mud, Labor, CX, roadblock), the road rate, five SMC as a crew, building limits, Labor and TI.',
  requires: ['asl.labor', 'asl.roadblocks', 'sk1.movement'],
  install(r) {
    r.contribute({ id: 'asl.manhandle.crew', query: 'manhandle.crewIllegal', ref: 'ASLRB C10.111', apply: (_v, { units }, env) => pushCrewIllegal(env, units) });
    // The road movement rate across a road hexside into a road (or Woods-Road) hex, as `move.step` takes it (B3.4).
    r.contribute({
      id: 'asl.manhandle.roadRate',
      query: 'manhandle.roadRate',
      ref: 'ASLRB B3.4, C10.3',
      apply: (_v, { ms, to }, env) => moveInternals.roadSideTo(env, ms, to) && (isRoadHex(env, to) || isWoodsRoad(env, to)),
    });
    r.suppress({ id: 'asl.manhandle.roadNoTem', query: 'manhandle.drm', target: 'sk2.manhandle.tem', ref: 'ASLRB B3.3, C10.3', when: ({ viaRoad }) => !!viaRoad });
    r.suppress({ id: 'asl.manhandle.helpersAsl', query: 'manhandle.drm', target: 'sk2.manhandle.helpers', ref: 'ASLRB C10.3' });
    r.contribute({
      id: 'asl.manhandle.helpers',
      query: 'manhandle.drm',
      ref: 'ASLRB C10.3, C10.111',
      label: ({ gun: g, units }, env) => `${helpersDrm(env, g, units)} additional pushing units (ASLRB C10.3)`,
      when: ({ gun: g, units }, env) => helpersDrm(env, g, units) < 0,
      apply: (v, { gun: g, units }, env) => v + helpersDrm(env, g, units),
    });
    r.contribute({
      id: 'asl.manhandle.mud',
      query: 'manhandle.drm',
      ref: 'ASLRB C10.3, E3.61, E3.7332',
      label: (_c, env) => (weatherOf(env).ground === 'mud' ? '+3 pushing into/from Mud (ASLRB C10.3)' : '+3 pushing in Deep Snow (ASLRB C10.3, E3.7332)'),
      when: ({ from, to }, env) => mudDrm(env, from, to),
      apply: (v) => v + 3,
    });
    r.suppress({ id: 'asl.manhandle.mudRoad', query: 'manhandle.drm', target: 'sk2.manhandle.road', ref: 'ASLRB C10.3, E3.6', when: ({ from, to }, env) => mudDrm(env, from, to) });
    r.contribute({
      id: 'asl.manhandle.lowAmmo',
      query: 'manhandle.drm',
      ref: 'ASLRB C10.3, D3.71',
      label: '-2 Low Ammo counter on the Gun (ASLRB C10.3)',
      when: ({ gun: g }, env) => env.state.pieces[g]?.tags[T3.lowAmmo] === true,
      apply: (v) => v - 2,
    });
    r.contribute({ id: 'asl.manhandle.lowAmmoAllowed', query: 'manhandle.lowAmmoIllegal', ref: 'ASLRB C10.3', apply: (_v, { gun: g }, env) => lowAmmoPlaceIllegal(env, g) });
    r.on<{ gun: PieceId }>({
      id: 'asl.manhandle.lowAmmoPlaced',
      event: MANHANDLE_LOW_AMMO,
      handler(ctx, ev) {
        if (ctx.state.pieces[ev.payload.gun]) setTags(ctx, ev.payload.gun, { [T3.lowAmmo]: true });
      },
    });
    r.contribute({
      id: 'asl.manhandle.place',
      query: 'move.stepIllegal',
      ref: 'ASLRB B23.423, C2.7',
      apply: (v, { ms, to }, env) => v ?? (ms.manhandle ? pushPlaceIllegal(env, ms.manhandle.gun, hexOfLoc(to)) : null),
    });
    r.contribute({
      id: 'asl.manhandle.labor',
      query: 'manhandle.drm',
      ref: 'ASLRB B24.8, C10.3',
      label: ({ gun, units, from }, env) => `${manhandleLabor(env, gun, units, from)} Labor (ASLRB B24.8)`,
      when: ({ gun, units, from }, env) => manhandleLabor(env, gun, units, from) < 0,
      apply: (v, { gun, units, from }, env) => v + manhandleLabor(env, gun, units, from),
    });
    r.contribute({
      id: 'asl.manhandle.cx',
      query: 'manhandle.drm',
      ref: 'ASLRB A4.51',
      label: '+1 CX (ASLRB A4.51)',
      when: ({ units }, env) => units.some((u) => isCx(pieceOf(env, u))),
      apply: (v) => v + 1,
    });
    r.contribute({
      id: 'asl.manhandle.hexside',
      query: 'manhandle.drm',
      ref: 'ASLRB C10.3, B29.3',
      label: '+2 roadblock hexside crossed (ASLRB C10.3)',
      when: ({ from, to }, env) => {
        const c = roadblockBetween(env, from, to);
        return !!c && !!shownCounter(c, env.state.attacker);
      },
      apply: (v) => v + 2,
    });

    // A failed push: Labor on every unit of the attempt and on the Gun, -1, or -2 when it had failed there before.
    r.on<{ gun: PieceId; units: PieceId[]; from: HexId; outcome: 'moved' | 'stopped' | 'failed' }>({
      id: 'asl.manhandle.failed',
      event: 'sk2.gun.manhandle',
      handler(ctx, ev) {
        const { gun, units, outcome } = ev.payload;
        const g = ctx.state.pieces[gun];
        if (!g) return;
        if (outcome !== 'failed') {
          // The Task is achieved: the Gun leaves the Location (its pushers' Labor goes as they leave it, `asl.labor.left`).
          if (parseLabor(g.tags['labor'])?.task.startsWith(`${TASK}:`)) setTags(ctx, gun, { labor: null });
          return;
        }
        const loc = locOf(ctx.state, pieceOf(ctx, units[0]!));
        if (!loc) return;
        const before = Math.min(laborFor(g, loc), ...units.map((u) => laborFor(ctx.state.pieces[u], loc)));
        const drm = before < 0 ? -2 : -1;
        for (const id of [...units, gun].sort()) if (ctx.state.pieces[id]) setTags(ctx, id, { labor: laborTag(taskOf(loc), drm) });
      },
    });
    // A Gun's Labor goes when no unit holding it is in the Location of its Task any more (B24.8).
    r.on<{ id: PieceId }>({
      id: 'asl.manhandle.gunLeft',
      event: 'piece.moved',
      handler(ctx) {
        for (const g of Object.values(ctx.state.pieces).sort(byId)) {
          const l = parseLabor(g.tags['labor']);
          if (!l || !l.task.startsWith(`${TASK}:`) || g.loc.kind !== 'held') continue;
          if (locOf(ctx.state, g) !== laborLoc(l.task)) setTags(ctx, g.id, { labor: null });
        }
      },
    });

    // TI once the pushing has ended: the stack's move is over and it made at least one Manhandling DR.
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      const ms = moveState(ctx);
      const pushed = !!ms?.manhandle && (ms.hexesEntered > 0 || ms.manhandle.mustStop);
      const ids = pushed ? [...ms!.units, ms!.manhandle!.gun] : [];
      next?.(ctx);
      for (const id of ids.sort()) {
        const p = ctx.state.pieces[id];
        if (p && p.loc.kind !== 'eliminated' && p.tags['ti'] !== true) setTags(ctx, id, { ti: true });
      }
      if (ids.length) ctx.emit('asl.manhandle.ti', { units: ids.filter((id) => ctx.state.pieces[id]?.tags['ti'] === true) });
    });
    r.event<{ units: PieceId[] }>({ type: 'asl.manhandle.ti', apply() {} });
  },
};
