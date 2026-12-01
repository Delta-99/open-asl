import type { PieceId, RuleModule } from '@asl/engine';
import { setTags } from '../sk1/status';
import { mgAsOrdnance } from '../sk2/status';

/*
 * MG fire at vehicles in full ASL (ASLRB A9.6, A9.61, A9.611). What the Starter Kit's 4.1 already builds, shared: an Infantry
 * MG (or a vehicle's MA MG, D3.54) fires at an AFV alone, on the To Hit Table's Vehicle Target Type and the AP To Kill Table,
 * within its Normal Range, never with halved FP, black To Hit numbers unless captured; a To Kill DR below the Final Kill
 * Number eliminates, an equal one Stuns "(even if BU; D5.34)"; a normal IFT attack affects only a Vulnerable PRC, and a To
 * Kill attack attacks it Collaterally (A9.611).
 * Added here: "eliminates it (and burning if ≤ half of the Final Kill Number)" (A9.61): the wreck is recorded burning (the
 * `burning` tag, lasting). Its Blaze, SMOKE and +1 Hindrance wait for wreck Blazes (B25.14).
 * Not here: an unarmored Target Facing (A9.61's H Vehicle line) and A9.6's H Vehicle line, with A7.309 Unlikely Kill: the
 * counter set has no unarmored vehicle or facing (A7.308).
 */

export const WRECK_BURNING_TAG = 'burning';
export const WRECK_BURNING_EVENT = 'asl.wreck.burning';

export const aslMgVehiclesModule: RuleModule = {
  id: 'asl.mgVehicles',
  ref: 'ASLRB A9.61',
  summary: 'A MG To Kill DR at most half the Final Kill Number leaves a burning wreck.',
  requires: ['sk1.status'],
  install(r) {
    r.event<{ vehicle: PieceId; weapon: PieceId; dr: number; finalTk: number }>({ type: WRECK_BURNING_EVENT, apply() {} });
    r.on<{ weapon: PieceId; target: PieceId; result: string; dr: [number, number] | null; finalTk: number | null }>({
      id: 'asl.mgVehicles.burning',
      event: 'sk3.toKill',
      handler(ctx, ev) {
        const { weapon, target, result, dr, finalTk } = ev.payload;
        if (result !== 'kill' || !dr || finalTk === null) return;
        const w = ctx.state.pieces[weapon];
        if (!w || !mgAsOrdnance(ctx, w)) return;
        const total = dr[0] + dr[1];
        if (total * 2 > finalTk) return;
        setTags(ctx, target, { [WRECK_BURNING_TAG]: true });
        ctx.emit(WRECK_BURNING_EVENT, { vehicle: target, weapon, dr: total, finalTk });
      },
    });
  },
};
