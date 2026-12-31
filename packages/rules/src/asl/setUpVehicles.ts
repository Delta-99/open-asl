import type { HexId, RuleModule, SideId } from '@asl/engine';
import { byId, statics } from '../common/pieces';
import { locOf } from '../common/location';
import { setTags, smc } from '../sk1/status';
import { T3, isWreck, vehicle } from '../sk3/status';
import { applyVehicleEffect, stopTags } from '../sk3/vehicleStatus';
import { WRECK_BURNING_EVENT, WRECK_BURNING_TAG } from './mgVehicles';
import { breakCrew } from './unprotectedCrew';
import { PAX_BU } from './halftracks';
import { freshId } from './freshId';
import { removablesOf, removalIllegal, removeOnAbandon } from './removal';
import { seatSmcCrew } from './smcCrew';
import { vehicleCrewDef } from './vehicleKills';

/*
 * SSR (a test bed's start): a side's vehicles set up in given hexes begin play in a state the dice would otherwise have to give,
 * applied as the first Player Turn begins, as `set-up-broken` and `set-up-prisoners` are:
 * - `bogged`: Bogged (D8.2), as a failed Bog Check leaves it;
 * - `recalled-bogged`: Bogged and under a STUN (Recall, D5.34): a bogged Recalled AFV is Abandoned at once, its crew may not
 *   re-crew it (D5.341);
 * - `crew-broken`: its Inherent crew broken inside it (D5.311): the vehicle stops, and the crew takes counter form beneath it at
 *   its side's next RtPh;
 * - `wreck` / `burning-wreck`: a wreck (D10.1), burning (C7.6, B25.14) for the second, with no Crew Survival DR (a burning wreck's
 *   crew has none, D5.6);
 * - `passengers-bu`: an armored halftrack's Passengers beneath a BU counter (D6.62), as its owner may put them;
 * - `crew-abandoned-removed`: Abandoned (D5.4), its crew beneath it holding what it Removed (D6.631: the MG armament the
 *   crew may Remove, as many as one Abandonment may take);
 * - `smc-crew`: manned by the SMC of the side set up in its Location, as its Temporary crew or Driver (A21.21, A21.22): its
 *   own crew is gone (no crew counter).
 */

export const SET_UP_VEHICLES_MODULE = 'set-up-vehicle-state';
const DONE = 'asl.setUpVehicles.done';

export type SetUpVehicleState = 'bogged' | 'recalled-bogged' | 'crew-broken' | 'wreck' | 'burning-wreck' | 'passengers-bu' | 'crew-abandoned-removed' | 'smc-crew';

export interface SetUpVehiclesParams {
  side: SideId;
  hexes: HexId[];
  state: SetUpVehicleState;
  rule?: string;
}

export const aslSetUpVehiclesModule: RuleModule = {
  id: 'asl.setUpVehicles',
  ref: 'ASLRB D5.311, D5.341, D6.62, D8.2, D10.1, C7.6, D5.4, D6.631, A21.21, A21.22',
  summary: 'SSR: a side’s vehicles set up in given hexes begin play bogged, Recalled and bogged, with their crew broken inside, a (burning) wreck, with their Passengers BU, Abandoned with what the crew Removed, or manned by a SMC crew.',
  requires: ['sk1.scenario', 'asl.vehicleKills', 'asl.unprotectedCrew'],
  install(r) {
    r.on<{ turn: number }>({
      id: 'asl.setUpVehicles.apply',
      event: 'turn.playerTurn',
      handler(ctx) {
        if (ctx.state.turn !== 1 || ctx.state.ext[DONE]) return;
        const ssr = statics(ctx).scenario.ssr.filter((s) => s.module === SET_UP_VEHICLES_MODULE);
        if (!ssr.length) return;
        ctx.emit(DONE, {});
        for (const s of ssr) {
          const q = s.params as unknown as SetUpVehiclesParams;
          const by = q.rule ?? 'SSR';
          const vehicles = Object.values(ctx.state.pieces)
            .filter((p) => p.side === q.side && p.loc.kind === 'hex' && q.hexes.includes(p.loc.hex) && !!vehicle(ctx, p) && !isWreck(p))
            .sort(byId);
          for (const v of vehicles) {
            switch (q.state) {
              case 'bogged':
                setTags(ctx, v.id, { [T3.bog]: 'bogged', ...stopTags(ctx, v) });
                break;
              case 'recalled-bogged':
                setTags(ctx, v.id, { [T3.bog]: 'bogged', ...stopTags(ctx, v) });
                applyVehicleEffect(ctx, v.id, 'STUN', by);
                break;
              case 'crew-broken':
                breakCrew(ctx, v.id, by);
                break;
              case 'burning-wreck':
                // Burning before it is a wreck, as a kill that burns marks it (C7.6): no Crew Survival DR (D5.6).
                setTags(ctx, v.id, { [WRECK_BURNING_TAG]: true });
                ctx.emit(WRECK_BURNING_EVENT, { vehicle: v.id, rule: 'ssr', ...(q.rule ? { by: q.rule } : {}) });
                applyVehicleEffect(ctx, v.id, 'wreck', by, { noSurvival: true });
                break;
              case 'wreck':
                applyVehicleEffect(ctx, v.id, 'wreck', by, { noSurvival: true });
                break;
              case 'passengers-bu':
                setTags(ctx, v.id, { [PAX_BU]: true });
                break;
              case 'crew-abandoned-removed': {
                const defId = vehicleCrewDef(ctx, v);
                if (!defId || v.loc.kind !== 'hex') break;
                const crew = freshId(ctx, `${v.side}.crew`);
                ctx.emit('piece.created', { piece: { id: crew, defId, side: v.side, loc: { ...v.loc }, tags: {} } });
                setTags(ctx, v.id, { [T3.abandoned]: true, [T3.ce]: null });
                const keys = removablesOf(ctx, v, 'crew').map((x) => x.weapon);
                const take = removalIllegal(ctx, v.id, keys) ? keys.filter((k) => !removalIllegal(ctx, v.id, [k])).slice(0, 1) : keys;
                if (take.length) removeOnAbandon(ctx, v.id, crew, take);
                break;
              }
              case 'smc-crew': {
                const loc = locOf(ctx.state, v);
                const smcs = Object.values(ctx.state.pieces)
                  .filter((p) => p.side === q.side && p.loc.kind === 'hex' && locOf(ctx.state, p) === loc && !!smc(ctx, p))
                  .sort(byId)
                  .map((p) => p.id);
                if (!smcs.length) break;
                setTags(ctx, v.id, { [T3.abandoned]: null, [T3.ce]: null });
                seatSmcCrew(ctx, v.id, smcs);
                break;
              }
            }
          }
        }
      },
    });
    r.event({ type: DONE, apply: (d) => void (d.ext[DONE] = true) });
  },
};
