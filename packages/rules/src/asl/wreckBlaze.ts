import type { Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { hexOfLoc, levelOfLoc, locId, locOf, type LocId } from '../common/location';
import { byId, defOf, isVehicleDef, statics } from '../common/pieces';
import { noteOriginalDr } from '../common/dice';
import { setTags } from '../sk1/status';
import type { LosTrace } from '../sk1/terrain';
import { isWreck } from '../sk3/status';
import { blazeAt, blazeSmokeLevels, burnable, columnOnLos, fireNumbers, placeFlame } from './fire';
import { WRECK_BURNING_TAG } from './mgVehicles';
import { downwind, ecDrm, gustDir, noWindHex, windAt, windOf } from './wind';

/*
 * A Wreck Blaze (ASLRB B25.14, B25.141, B25.6, B25.63, B25.651, A24.61; D9.3, D9.4): the burning wreck `asl/vehicleKills.ts`
 * makes (the `burning` tag, lasting, and `burningSince`, the Player Turn it began).
 *
 * - Smoke: "A burning wreck ... creates a +2 SMOKE Hindrance" at once (Q&A [K33] to B25.14 & D9.3; B25.2), rising four levels
 *   above it, two in a Mild Breeze, none in Heavy Winds (as a terrain Blaze's, B25.2: `blazeSmokeLevels`); it replaces that
 *   wreck's own +1 Hindrance, and a hex holding another vehicle or wreck as well is +3 (Q&A [K33] to B25.14 & D9.4). Firing
 *   out of its smoke adds one more (A24.2, as from a terrain Blaze's). Smoke "has no effect ... while Heavy Winds are in
 *   effect" (B25.63).
 * - Movement: "does not prohibit movement into the Location, but does require the expenditure of an extra MF/MP to enter the
 *   Location due to the resulting smoke [EXC: Heavy Winds]" (B25.141), in addition to the wreck's own cost; a Location above
 *   it within its smoke costs +1 MF to enter (A24.7).
 * - Drift: it is an original SMOKE source (A24.61's "Wreck/Terrain Blaze needs no original Smoke counter") of DRM +2
 *   (`asl/smokeDrift.ts`).
 * - Spreading (B25.6): "Every Player Turn after the first Player Turn in which it appears" at the end of the AFPh, a Spreading
 *   Fire DR for the Burnable Location it occupies ("to Burnable Terrain in the same Location in the case of a Burning Wreck";
 *   "the Fire must first spread from the Wreck to the terrain it occupies before it can spread to another Location"); success
 *   places a Flame (B25.62). EC DRM only: the Location is its own. Heavy Winds: "Fire from a Wreck Blaze spreads automatically
 *   to Burnable terrain in its Location" (B25.63). Gusts: it spreads automatically to its own Location and one hex downwind
 *   (B25.651, Q&A [K33] to B25.14 & B25.651: not the two-hex spread). Not the burner's Fire for Control (accidental, A26.161).
 * - "Should a Location containing a Burning Wreck become a Blaze terrain Fire, the Burning Wreck is removed" (B25.14).
 * Not here: a Burning Wreck in Bypass "may spread to Burnable Terrain in either/both of the two hexes it straddles" (B25.6):
 * a vehicle's Bypass position is not kept once its move ends, so no wreck is in Bypass.
 */

export const BURNING_SINCE = 'burningSince';
export const WRECK_BLAZE_GONE = 'asl.wreck.blazeGone';
export const WRECK_SPREAD = 'asl.wreck.spread';
const WRECK_SMOKE = 2;

/** The Player Turn key a burning wreck began burning in. */
export const turnKeyOf = (env: QueryEnv) => `${env.state.turn}:${env.state.attacker}`;

export interface BurningWreck {
  id: PieceId;
  hex: HexId;
  loc: LocId;
  since?: string;
}
/** Every burning wreck on the map, by id. */
export function burningWrecks(env: QueryEnv): BurningWreck[] {
  const out: BurningWreck[] = [];
  for (const p of Object.values(env.state.pieces).sort(byId)) {
    if (p.tags[WRECK_BURNING_TAG] !== true || !isWreck(p) || p.loc.kind !== 'hex') continue;
    const loc = locOf(env.state, p);
    if (!loc) continue;
    out.push({ id: p.id, hex: p.loc.hex, loc, ...(typeof p.tags[BURNING_SINCE] === 'string' ? { since: p.tags[BURNING_SINCE] as string } : {}) });
  }
  return out;
}
/** The Locations a burning wreck occupies (A24.61: each a SMOKE source of +2). */
export const burningWreckLocations = (env: QueryEnv): LocId[] => [...new Set(burningWrecks(env).map((w) => w.loc))].sort();

/** Whether `loc` lies in a burning wreck's smoke above it (A24.7): not its own Location. */
export function inWreckSmoke(env: QueryEnv, loc: LocId): boolean {
  const hex = hexOfLoc(loc);
  const lvl = levelOfLoc(loc);
  const up = blazeSmokeLevels(env, hex);
  return burningWrecks(env).some((w) => w.hex === hex && w.loc !== loc && levelOfLoc(w.loc) < lvl && lvl < levelOfLoc(w.loc) + up);
}

/** Whether a vehicle or wreck other than the burning ones is in the hex (Q&A to B25.14 & D9.4: +3 then). */
function otherVehicleIn(env: QueryEnv, hex: HexId): boolean {
  return Object.values(env.state.pieces).some((p: Piece) => p.loc.kind === 'hex' && p.loc.hex === hex && isVehicleDef(defOf(env, p)) && p.tags[WRECK_BURNING_TAG] !== true);
}

/** The Spreading Fire step of the burning wrecks at the end of an AFPh (B25.6, B25.63, B25.651). */
function wreckSpread(ctx: Ctx) {
  const key = turnKeyOf(ctx);
  const wind = windOf(ctx);
  const gust = wind.gusts ? gustDir(wind) : undefined;
  const done = new Set<LocId>();
  for (const w of burningWrecks(ctx)) {
    const own = burnable(ctx, w.loc) && !blazeAt(ctx, w.loc) ? w.loc : undefined;
    const old = w.since !== key;
    if (gust !== undefined && !noWindHex(ctx, w.hex)) {
      if (own && !done.has(own)) {
        done.add(own);
        ctx.emit(WRECK_SPREAD, { wreck: w.id, to: own, auto: 'gust', flame: true });
        placeFlame(ctx, own, { kindledBy: null, source: 'wreck', from: w.loc });
      }
      const next = downwind(ctx, w.hex, gust);
      if (next && statics(ctx).map.hex(next) && burnable(ctx, next) && !blazeAt(ctx, next) && !done.has(next)) {
        done.add(next);
        ctx.emit(WRECK_SPREAD, { wreck: w.id, to: next, auto: 'gust', flame: true });
        placeFlame(ctx, next, { kindledBy: null, source: 'wreck', from: w.loc });
      }
      continue;
    }
    if (!own || !old || done.has(own)) continue;
    done.add(own);
    if (windAt(ctx, w.hex).force === 'heavy') {
      ctx.emit(WRECK_SPREAD, { wreck: w.id, to: own, auto: 'heavy', flame: true });
      placeFlame(ctx, own, { kindledBy: null, source: 'wreck', from: w.loc });
      continue;
    }
    const needed = fireNumbers(ctx, own)!.spread;
    const ec = ecDrm(ctx, own);
    const roll = ctx.roll(`Spreading Fire DR from the burning wreck ${w.id} into ${own}`);
    noteOriginalDr(ctx, roll, 'other', ctx.state.attacker);
    const flame = roll.total + ec >= needed;
    ctx.emit(WRECK_SPREAD, { wreck: w.id, to: own, dr: roll.dice as [number, number], drm: ec, needed, flame, explain: ec ? [`EC ${ec > 0 ? '+' : ''}${ec}`] : [] });
    if (flame) placeFlame(ctx, own, { kindledBy: null, source: 'wreck', from: w.loc });
  }
}

export const aslWreckBlazeModule: RuleModule = {
  id: 'asl.wreckBlaze',
  ref: 'ASLRB B25.14, B25.141, B25.6, B25.63, B25.651',
  summary: 'A burning wreck: its +2 smoke, +1 MF/MP to enter, drift source, Spreading Fire into its own Location; removed when the Location becomes a Blaze.',
  requires: ['asl.fire', 'asl.vehicleKills'],
  install(r) {
    r.event<{ wreck: PieceId; to: LocId; auto?: 'gust' | 'heavy'; dr?: [number, number]; drm?: number; needed?: number; flame: boolean; explain?: string[] }>({ type: WRECK_SPREAD, apply() {} });
    r.event<{ wreck: PieceId; loc: LocId }>({ type: WRECK_BLAZE_GONE, apply() {} });

    // The Player Turn it began burning, for B25.6's "after the first Player Turn in which it appears".
    r.on<{ vehicle: PieceId }>({
      id: 'asl.wreckBlaze.since',
      event: 'asl.wreck.burning',
      handler(ctx, ev) {
        setTags(ctx, ev.payload.vehicle, { [BURNING_SINCE]: turnKeyOf(ctx) });
      },
    });

    // "A burning wreck does not provide the +1 TEM of 9.3 to Infantry in the same hex" (D10.3; D9.3 "the wreck is burning").
    r.contribute({
      id: 'asl.wreckBlaze.noCover',
      query: 'vehicle.givesCover',
      ref: 'ASLRB D9.3, D10.3',
      apply: (v, { vehicle: id }, env) => v && env.state.pieces[id]?.tags[WRECK_BURNING_TAG] !== true,
    });

    // ---------------------------------------------------------------- smoke on the LOS (B25.14, B25.2, A24.2, A24.4)
    r.contribute({
      id: 'asl.los.wreckBlaze',
      query: 'los.trace',
      layer: 201,
      ref: 'ASLRB B25.14, B25.2, A24.2, A24.4, D9.4',
      apply(v, c, env): LosTrace {
        if (!v.clear || c.noSmoke) return v;
        const burning = new Map<HexId, number>();
        for (const w of burningWrecks(env)) {
          if (blazeSmokeLevels(env, w.hex) === 0) continue;
          burning.set(w.hex, Math.min(burning.get(w.hex) ?? Infinity, levelOfLoc(w.loc)));
        }
        if (burning.size === 0) return v;
        let parts = [...v.parts];
        const already = (h: HexId) => parts.filter((p) => p.hex === h && !p.terrain && /Smoke|Blaze|WP|smoke/.test(p.label)).reduce((a, p) => a + p.drm, 0);
        const [from, to] = [hexOfLoc(c.from), hexOfLoc(c.to)];
        const map = statics(env).map;
        const on = (h: HexId) => columnOnLos(env, h, c.from, c.to, burning.get(h)!, blazeSmokeLevels(env, h));
        const push = (h: HexId, out: boolean) => {
          // Its smoke stands for the wreck's own +1 (Q&A to B25.14 & D9.4), unless another vehicle or wreck is there too.
          if (!otherVehicleIn(env, h)) parts = parts.filter((p) => !(p.hex === h && /^\+1 (wreck|vehicle) hindrance$/.test(p.label)));
          const cap = WRECK_SMOKE + (out ? 1 : 0);
          const add = Math.max(0, cap - already(h));
          if (add > 0) parts.push({ label: out ? `+${add} firing out of a burning wreck's smoke` : `+${add} burning wreck (smoke)`, hex: h, drm: add });
        };
        if (burning.has(from)) {
          const o = on(from);
          if (o.on) push(from, o.within);
        }
        const steps = map.lineSteps ? map.lineSteps(from, to) : map.los(from, to).crossed.filter((x) => x.hex !== from && x.hex !== to).map((x) => [x.hex]);
        for (const step of c.noTargetSmoke ? steps : [...steps, [to]]) {
          const h = step.find((x) => x !== from && burning.has(x) && on(x).on);
          if (h) push(h, false);
        }
        const same = parts.length === v.parts.length && parts.every((p, i) => p === v.parts[i]);
        return same ? v : { ...v, parts, hindrance: parts.reduce((a, p) => a + p.drm, 0) };
      },
    });

    // ---------------------------------------------------------------- movement (B25.141, A24.7)
    r.contribute({
      id: 'asl.move.wreckBlaze',
      query: 'move.stepCost',
      layer: 450,
      ref: 'ASLRB B25.141, A24.7',
      label: '+1 entering a burning wreck\'s smoke',
      when: ({ ms, to, bypass }, env) => {
        if (bypass || to === (ms.hex ? locId(ms.hex, ms.level ?? 0) : null)) return false;
        if (windAt(env, hexOfLoc(to)).force === 'heavy') return false;
        if (burningWrecks(env).some((w) => w.loc === to)) return true;
        return !ms.vehicle && inWreckSmoke(env, to);
      },
      apply: (v) => v + 1,
    });

    // ---------------------------------------------------------------- Spreading Fire (B25.6), after the terrain Fires' step
    r.on<{ phase: string }>({
      id: 'asl.wreckBlaze.spread',
      event: 'turn.phaseEnded',
      priority: 1,
      handler(ctx, ev) {
        if (ev.payload.phase === 'AFPh') wreckSpread(ctx);
      },
    });

    // ---------------------------------------------------------------- a terrain Blaze removes it (B25.14)
    r.on<{ loc: LocId }>({
      id: 'asl.wreckBlaze.gone',
      event: 'asl.fire.blaze',
      handler(ctx, ev) {
        for (const w of burningWrecks(ctx).filter((x) => x.loc === ev.payload.loc || (x.hex === hexOfLoc(ev.payload.loc) && levelOfLoc(ev.payload.loc) === levelOfLoc(x.loc)))) {
          ctx.emit(WRECK_BLAZE_GONE, { wreck: w.id, loc: w.loc });
          const side = ctx.state.pieces[w.id]!.side;
          ctx.emit('piece.eliminated', { id: w.id, reason: 'Burning Wreck removed: its Location is a Blaze (ASLRB B25.14)', cvp: { side, vp: 0 } });
        }
      },
    });
  },
};

