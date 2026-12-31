import type { QueryEnv, RuleModule, SideId } from '@asl/engine';
import { statics } from '../common/pieces';
import { locOf } from '../common/location';
import { isKnownTo } from '../sk1/known';
import { gunHeldBy, inMelee, isBroken, isPinned, pieceOf } from '../sk1/status';
import { swHeldBy } from '../common/pieces';
import { backblastFrom } from '../sk2/ordnance';
import { PANZERFAUST_MODULE, PFK_DEF, type PanzerfaustParams } from '../sk3/panzerfaust';
import { isBerserk, isHeroLike } from './heatOfBattle';
import { isPrisoner, isUnarmedDef } from './prisoners';

/*
 * The Panzerfaust in full ASL where it differs from the Starter Kit's (ASLRB C13.3, C13.31, C13.32, C13.34, C13.8, C13.81):
 *
 * - C13.3: "a potentially inherent SW of every German Infantry unit after September 1943": no enemy AFV needs to be in the
 *   scenario (`pf.needsEnemyAfv`). "Possible encounters with PFk can occur anytime after July 1943, but only as per SSR": the
 *   `panzerfaust` SSR with `pfk: true` makes the side's shots PFk (counter ge.PFk: TH 10/8, one hex, TK 22, C13.32, C13.34),
 *   available from August 1943; the "+1 drm ... Aug-Sept 1943" of C13.31 is in the shared PF check drm.
 * - C13.31: "All Good Order (or Berserk) German Infantry": a berserk unit may make the check (`pf.goodOrder`); an already pinned
 *   one that rolls an Original 6 "is broken instead (or suffers Casualty Reduction if berserk or heroic)" (`pf.sixCasualty`). An
 *   unarmed unit or an escaped prisoner "has no inherent SW" (Q&A [K33] to A20.5, A20.551, A22.6, C13.3 & C13.7).
 * - C13.31: "a PF may not directly affect more than one unit when fired at an Infantry/Cavalry target unless the Random
 *   Selection DR indicates several units are affected": A.9 with ties (`pf.randomTies`). The firer's choice of the unit hit is
 *   "provided that unit is Known and manning a Gun/SW" (`pf.namedTarget`).
 * - C13.31 (errata J4): the shots are counted from the German squad-equivalents in the OB (A5.5: two HS or crews a squad, five
 *   SMC a HS, four or fewer none), reinforcements included, fixed by the OB (Q&A [Probst] to C13.31 & C13.311), "1½ times (FRD)"
 *   in 1944 and twice in 1945.
 * - C13.8, C13.81: Desperation only where the Location allows nothing else, and a pinned firer may not take Case C3's +2 in its
 *   place, as for the other Backblast weapons (`sk2/ordnance.ts`); the PF shot path checks it here (`pf.illegal`).
 */

/** The German squad-equivalents of a side's OB (ASLRB A5.5): squads 1, HS and crews ½, every five SMC ½. */
export function germanSquadEquivalents(env: QueryEnv, side: SideId): number {
  let squads = 0;
  let halves = 0;
  let smcs = 0;
  for (const u of statics(env).scenario.forces.filter((f) => f.side === side).flatMap((f) => f.units)) {
    const d = statics(env).counters[u.def];
    if (!d || d.nationality !== 'ge') continue;
    if (d.kind === 'squad') squads += u.count;
    else if (d.kind === 'hs' || d.kind === 'crew') halves += u.count;
    else if (d.kind === 'leader') smcs += u.count;
  }
  return squads + halves / 2 + Math.floor(smcs / 5) / 2;
}

export const PF_DESPERATION_ONLY = 'Fired from here only with the Desperation penalty: the Backblast attack on everyone in the firing Location (ASLRB C13.8, C13.81)';
export const PF_PINNED_BACKBLAST = 'A pinned firer cannot take the +2 to avoid Backblast (ASLRB C13.8)';

export const aslPanzerfaustModule: RuleModule = {
  id: 'asl.panzerfaust',
  ref: 'ASLRB C13.3, C13.31, C13.8',
  summary: 'Panzerfausts in full ASL: no enemy AFV needed, PFk by SSR, berserk firers, squad-equivalents, A.9 Random Selection, Known named targets, Desperation from restrictive Locations.',
  install(r) {
    r.contribute({ id: 'asl.pf.anyScenario', query: 'pf.needsEnemyAfv', ref: 'ASLRB C13.3', apply: () => false });
    r.contribute({ id: 'asl.pf.se', query: 'pf.capUnits', ref: 'ASLRB C13.31, A5.5', apply: (_v, { side }, env) => germanSquadEquivalents(env, side) });
    r.contribute({
      id: 'asl.pf.pfk',
      query: 'pf.def',
      ref: 'ASLRB C13.3',
      apply(v, { side }, env) {
        const pfk = statics(env).scenario.ssr.some((s) => s.module === PANZERFAUST_MODULE && (s.params as PanzerfaustParams | undefined)?.pfk && (!(s.params as PanzerfaustParams).side || (s.params as PanzerfaustParams).side === side));
        return pfk ? PFK_DEF : v;
      },
    });
    r.contribute({
      id: 'asl.pf.berserk',
      query: 'pf.goodOrder',
      ref: 'ASLRB C13.31',
      apply(v, { unit }, env) {
        const p = env.state.pieces[unit];
        if (!p) return v;
        if (isPrisoner(p) || isUnarmedDef(env, p)) return false;
        return v || (isBerserk(p) && !isBroken(p) && !inMelee(env, locOf(env.state, p)));
      },
    });
    r.contribute({ id: 'asl.pf.sixCasualty', query: 'pf.sixCasualty', ref: 'ASLRB C13.31', apply: (v, { unit }, env) => v || (!!env.state.pieces[unit] && (isBerserk(env.state.pieces[unit]!) || isHeroLike(env, env.state.pieces[unit]!))) });
    r.contribute({ id: 'asl.pf.randomTies', query: 'pf.randomTies', ref: 'ASLRB C13.31, A.9', apply: () => true });
    r.contribute({
      id: 'asl.pf.namedTarget',
      query: 'pf.namedTarget',
      ref: 'ASLRB C13.31',
      apply(_v, { side, unit }, env) {
        const p = env.state.pieces[unit];
        return !!p && isKnownTo(env, p, side) && (swHeldBy(env.state, unit).length > 0 || !!gunHeldBy(env, unit));
      },
    });
    r.contribute({
      id: 'asl.pf.backblast',
      query: 'pf.illegal',
      ref: 'ASLRB C13.8, C13.81',
      apply(v, { pf }, env) {
        if (v) return v;
        const p = pieceOf(env, pf.unit);
        const at = locOf(env.state, p);
        const bb = at ? backblastFrom(env, at, pf.unit) : null;
        if (bb === 'desperation' && pf.backblast !== true) return PF_DESPERATION_ONLY;
        if (bb === 'choice' && isPinned(p) && pf.backblast !== true) return PF_PINNED_BACKBLAST;
        if (bb === null && pf.backblast !== undefined) return 'Backblast only arises firing from inside a building, rubble, pillbox or cave (ASLRB C13.8)';
        return null;
      },
    });
  },
};
