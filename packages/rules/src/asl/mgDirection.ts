import type { RuleModule } from '@asl/engine';
import { locOf } from '../common/location';
import { finalFireMarker, fireMarker, pieceOf, smc } from '../sk1/status';
import { isSwMg } from '../sk1/fire';
import { isPillboxLoc } from './fortifications';
import { overstackBy } from './overstacking';
import { isBerserk } from './heatOfBattle';

/*
 * Mandatory Fire Direction (ASLRB A9.4), on top of the Starter Kit's own 4.1 text, which the shared code follows
 * (`sk1/fire.ts`: a SW MG beyond 16 hexes fires only directed by a leader in its Location, and its attack treats unbroken
 * Infantry as Area Fire, `mgLongTargets`; a CMG and IFE excepted, "SW MG"). Full ASL adds the units still attacked at full FP:
 * - "unless they are broken/berserk/overstacked" (A9.4): a berserk unit (A15.4) and an overstacked one (A5.1, Known to the
 *   firer);
 * - the contents of a pillbox: "'?'/HIP in a pillbox neither halves the FP of, nor adds a TH DRM to, an attack on it/its
 *   contents" (B30.7; Q&A [K33] to A9.4 & B30.7: 12 FP of MG beyond 16 hexes at a pillbox is 6 FP, Long Range only).
 * "Treat those Infantry as concealed": a unit already attacked as concealed is not halved twice (`mgLongTargets`).
 * A MG under Mandatory Fire Direction/Long Range Fire has no effect vs armored targets (A9.4): the IFT gives it none, and a MG
 * fires To Kill only within its Normal Range (A9.61).
 *
 * Also here, A9.3: "Sustained Fire cannot be used ... by a MG fired by a lone SMC": a SMC's MG marked First Fire fires again
 * (Subsequent First Fire, FPF, or Final Fire under that marker) only with a second SMC firing it with him (A9.12,
 * `FireDeclaration.mgHelpers`). The Starter Kit has no such sentence (SK1 4.1 lowers the B# only).
 */
export const aslMgDirectionModule: RuleModule = {
  id: 'asl.mgDirection',
  ref: 'ASLRB A9.3, A9.4, B30.7',
  summary: 'Mandatory Fire Direction (berserk and overstacked units and pillbox contents not treated as concealed beyond 16 hexes); no Sustained Fire by a lone SMC.',
  requires: ['sk1.fire', 'asl.overstacking'],
  install(r) {
    r.contribute({
      id: 'asl.mg.loneSmcSustained',
      query: 'fire.illegal',
      layer: 50,
      ref: 'ASLRB A9.3',
      apply: (v, { decl, mode }, env) => {
        if (v) return v;
        if (mode !== 'subsequentFirst' && mode !== 'fpf' && mode !== 'final') return null;
        for (const id of decl.sw) {
          const w = env.state.pieces[id];
          if (!w || w.loc.kind !== 'held' || !isSwMg(env, id) || !smc(env, pieceOf(env, w.loc.by)) || decl.mgHelpers?.[id]) continue;
          const m = mode === 'final' ? finalFireMarker(env, w) : fireMarker(w);
          if (m === 'first' || m === 'final') return `${id}: a MG fired by a lone SMC cannot use Sustained Fire (ASLRB A9.3)`;
        }
        return null;
      },
    });
    r.contribute({
      id: 'asl.mgLong.overstacked',
      query: 'fire.mgLongFull',
      ref: 'ASLRB A9.4',
      apply: (v, { attack, unit }, env) => {
        if (v) return v;
        const loc = locOf(env.state, pieceOf(env, unit));
        return !!loc && overstackBy(env, loc, pieceOf(env, unit).side, attack.side).personnel > 0;
      },
    });
    r.contribute({ id: 'asl.mgLong.berserk', query: 'fire.mgLongFull', ref: 'ASLRB A9.4', apply: (v, { unit }, env) => v || isBerserk(pieceOf(env, unit)) });
    r.contribute({
      id: 'asl.mgLong.pillbox',
      query: 'fire.mgLongFull',
      ref: 'ASLRB B30.7',
      apply: (v, { unit }, env) => v || isPillboxLoc(locOf(env.state, pieceOf(env, unit)) ?? ''),
    });
  },
};
