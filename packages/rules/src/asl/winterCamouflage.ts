import type { PieceId, QueryEnv, RuleModule } from '@asl/engine';
import type { Weather } from '../common/statics';
import { defOf, isPersonnelDef, statics } from '../common/pieces';
import { isGroundLoc } from '../common/location';
import { WEATHER_DR_MODULE, startWeather, weatherOf } from '../sk1/weather';
import type {} from '../sk4/concealment';

/*
 * Falling Snow in full ASL (ASLRB E3.71, E3.711) and Winter Camouflage (E3.712).
 * - E3.711: "Falling Snow automatically causes Mist (3.32)": "a LV Hindrance DRM applies at a range of ≥ seven hexes to all
 *   fire [EXC: Specific Collateral Attack; Fire Lane; OBA; Residual FP] and LOS. This Mist DRM is +1 for each multiple of six
 *   hexes (or fraction thereof) beyond the initial six-hex range" (EX: +1 at 7-12 hexes, +2 at 13-18). E3.1: a LV
 *   Hindrance "does not by itself negate the FFMO DRM or Interdiction". It replaces the Starter Kit's +1 from six hexes
 *   with no FFMO, which full ASL suppresses; a DC (A23.1, A23.71) takes no Hindrance.
 * - E3.712: "In any type of snow, any unit/vehicle (not PRC) specified as having Winter Camouflage receives a +1 LV
 *   Hindrance DRM when fired upon beyond eight hexes if Infantry, or beyond 16 hexes otherwise [EXC: OBA, Residual FP, Fire
 *   Lane] unless it already qualifies for a positive TEM other than SMOKE. Such a unit also receives a -1 drm to its
 *   Concealment dr (A12.122)." By the `winter-camouflage` SSR (`{ side?, defs? }`), or `unit.winterCamo` (Aerosans, D17.4).
 * Not built: Falling Snow starting, stopping and intensifying on the Wind Change DR (E3.71: no scenario in the game has a
 * snowfall that changes), and the Winter Camouflage Assault Movement/advance into Open Ground without loss of "?" (the
 * concealment-loss rules have no range-based Open Ground case to exempt: A12.14 loses "?" by LOS alone).
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Whether `unit` has Winter Camouflage (ASLRB E3.712: by SSR; Aerosans always, D17.4). */
    'unit.winterCamo': { ctx: { unit: PieceId }; value: boolean };
  }
}

export const WINTER_CAMO_MODULE = 'winter-camouflage';

/**
 * The Mist LV Hindrance DRM of Falling Snow at `range` hexes (ASLRB E3.711, E3.32); `intense` (E3.71: a Wind Change DR ≥ 10
 * while it is already snowing): "+1 at ≤ six hexes, and is increased by +1 at all ranges > six hexes".
 */
export const mistDrm = (range: number, intense = false): number => (range >= 7 ? Math.ceil((range - 6) / 6) : 0) + (intense ? 1 : 0);
const intenseNow = (env: QueryEnv) => weatherOf(env).intense === true;

/**
 * Falling Snow on the Wind Change DR (ASLRB E3.71): where the scenario starts with it (it is "always accompanied by Overcast
 * conditions, even if the snowfall ends"), a Wind Change DR ≤ 3 stops it, one ≥ 10 starts it again, and one ≥ 10 while it
 * falls makes it heavier, once. Not where an SSR drives the snowfall with a DR of its own (`weather-dr`).
 */
export function snowfallChange(env: QueryEnv, total: number): Weather | null {
  if (startWeather(env).sky !== 'fallingSnow' || statics(env).scenario.ssr.some((s) => s.module === WEATHER_DR_MODULE)) return null;
  const w = weatherOf(env);
  const { intense: _i, ...rest } = w;
  void _i;
  if (w.sky === 'fallingSnow' && total <= 3) return { ...rest, sky: 'overcast' };
  if (w.sky !== 'fallingSnow' && total >= 10) return { ...rest, sky: 'fallingSnow' };
  if (w.sky === 'fallingSnow' && total >= 10 && !w.intense) return { ...w, intense: true };
  return null;
}

const snowing = (env: QueryEnv) => weatherOf(env).sky === 'fallingSnow';
const anySnow = (env: QueryEnv) => {
  const w = weatherOf(env);
  return w.sky === 'fallingSnow' || w.ground === 'snow' || w.ground === 'deepSnow';
};

/** Whether `unit` has Winter Camouflage by the scenario (E3.712 "specified as having"). */
function camoBySsr(env: QueryEnv, unit: PieceId): boolean {
  const p = env.state.pieces[unit];
  if (!p) return false;
  return statics(env).scenario.ssr.some((s) => {
    if (s.module !== WINTER_CAMO_MODULE) return false;
    const q = (s.params ?? {}) as { side?: string; defs?: string[] };
    return (!q.side || q.side === p.side) && (!q.defs || q.defs.includes(p.defId));
  });
}

/** Whether `unit` benefits from Winter Camouflage now: it has it and the ground or sky is snowy (E3.712, E3.72, E3.73). */
export function winterCamoActive(env: QueryEnv, unit: PieceId): boolean {
  return anySnow(env) && env.query('unit.winterCamo', { unit }, false);
}

export const aslWinterCamouflageModule: RuleModule = {
  id: 'asl.winterCamouflage',
  ref: 'ASLRB E3.711, E3.712',
  summary: 'Falling Snow is Mist (+1 per six hexes beyond six, FFMO kept); Winter Camouflage: +1 beyond 8/16 hexes, -1 Concealment dr.',
  requires: ['sk1.fire', 'sk1.weather'],
  install(r) {
    // E3.71: the snowfall on each Wind Change DR (`asl/wind.ts`, at the start of the RPh).
    r.on<{ dr: [number, number] }>({
      id: 'asl.snow.windChange',
      event: 'asl.wind.changeDr',
      handler(ctx, ev) {
        const next = snowfallChange(ctx, ev.payload.dr[0] + ev.payload.dr[1]);
        if (next) ctx.emit('weather.changed', { weather: next, reason: 'windChange' });
      },
    });
    // E3.712: "Winter Camouflaged units may Assault-Move/advance into Open Ground regardless of range from enemy units without
    // loss of '?'".
    r.contribute({ id: 'asl.winterCamo.openKeepsCz', query: 'concealment.openExempt', ref: 'ASLRB E3.712', apply: (v, { unit }, env) => v || winterCamoActive(env, unit) });
    r.contribute({ id: 'asl.winterCamo.ssr', query: 'unit.winterCamo', ref: 'ASLRB E3.712', apply: (v, { unit }, env) => v || camoBySsr(env, unit) });
    // E3.711: full ASL's Falling Snow replaces the Starter Kit's.
    r.suppress({ id: 'asl.snow.notSk', query: 'fire.drm', target: 'sk1.weather.fallingSnow', ref: 'ASLRB E3.711' });
    r.suppress({ id: 'asl.snow.ffmo', query: 'fire.drm', target: 'sk1.weather.noFfmo', ref: 'ASLRB E3.1' });
    r.contribute({
      id: 'asl.snow.mist',
      query: 'fire.drm',
      ref: 'ASLRB E3.711, E3.32',
      label: ({ attack }, env) => `+${mistDrm(Math.max(0, ...attack.parts.map((p) => p.dist)), intenseNow(env))} Falling Snow (Mist LV, E3.711)`,
      when: ({ attack }, env) => snowing(env) && !attack.residual && !attack.ordnance?.oba && !attack.mine && !attack.dcThrown && !attack.dcSet && !attack.dc && mistDrm(Math.max(0, ...attack.parts.map((p) => p.dist)), intenseNow(env)) > 0,
      apply: (v, { attack }, env) => v + mistDrm(Math.max(0, ...attack.parts.map((p) => p.dist)), intenseNow(env)),
    });
    r.contribute({
      id: 'asl.snow.mistTh',
      query: 'ordnance.thDrm',
      ref: 'ASLRB E3.711, E3.32',
      label: (sc, env) => `+${mistDrm(sc.range, intenseNow(env))} Falling Snow (Mist LV, E3.711)`,
      when: (sc, env) => snowing(env) && mistDrm(sc.range, intenseNow(env)) > 0,
      apply: (v, sc, env) => v + mistDrm(sc.range, intenseNow(env)),
    });
    // E3.712: the camouflaged target.
    r.contribute({
      id: 'asl.winterCamo.drm',
      query: 'fire.unitDrm',
      ref: 'ASLRB E3.712',
      label: '+1 Winter Camouflage (E3.712)',
      when: ({ attack, unit }, env) => {
        if (attack.residual || attack.ordnance?.oba || attack.mine || !winterCamoActive(env, unit)) return false;
        const p = env.state.pieces[unit];
        if (!p || p.loc.kind !== 'hex') return false;
        const range = Math.max(0, ...attack.parts.map((x) => x.dist));
        const infantry = isPersonnelDef(defOf(env, p));
        if (range <= (infantry ? 8 : 16)) return false;
        // Not where it already has a positive TEM other than SMOKE.
        return !(isGroundLoc(attack.target) && env.query('hex.tem', { hex: p.loc.hex }, 0) > 0);
      },
      apply: (v) => v + 1,
    });
  },
};
