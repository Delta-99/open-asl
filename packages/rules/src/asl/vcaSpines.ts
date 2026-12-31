import type { HexId, QueryEnv, RuleModule } from '@asl/engine';
import { statics } from '../common/pieces';
import { MOVE_BEFORE_RESUME, type MoveHoldFn } from '../sk1/movement';
import { isWoodsRoad, terrainOf } from '../sk1/terrain';
import { continueTurn } from '../sk3/vehicleMove';
import { onWoodsRoad } from './woodsTb';

const isRubble = (env: QueryEnv, hex: HexId): boolean => !!statics(env).map.hex(hex) && terrainOf(env, hex).id.startsWith('rubble');

/*
 * VCA changes hexspine by hexspine (ASLRB D2.11), full ASL only: "The MP expenditure for a change of VCA within a vehicle's
 * currently-occupied hex must be announced separately for each hexspine change so that the DEFENDER may intervene to Defensive
 * First Fire at the target at that point, although this alone would not qualify the vehicle as a moving target (C.8)."
 * A turn of several hexspines (`vmove.turn`, one click on the facing ring) is spent one hexspine at a time
 * (`vehicle.turnPerSpine`, `sk3/vehicleMove.ts` `turnHull`), the short way round (clockwise when both ways are three): after
 * each the DEFENDER is offered First Fire as after any expenditure, and once it has passed the next hexspine follows
 * (`MOVE_BEFORE_RESUME`). A shot at the vehicle in between leaves the rest of the change to the mover, who decides again.
 * The Starter Kit (SK4 3.3.2) keeps the one expenditure.
 *
 * D5.33: a CE counter placed or removed "is a separate action (i.e., it may not be declared together with an MP expenditure
 * or BFF attack) that allows attacks vs the vehicle on the preceding MP expenditure (including possible attacks by
 * Residual-FP/OBA if a CE counter is placed)" (`vehicle.ceChangeFire`): the DEFENDER's First Fire and the Residual FP of
 * its Location are offered again, as after an expenditure, the vehicle now CE (or BU). Units that already fired on that
 * MP stay spent. Nor may it change "between the time it is named as a target and the time all fire against it allowed by
 * its last MP expenditure is resolved": the mover acts again only once that fire is settled. The rulebook text governs
 * over the older Q&A to D5.33 [ASLML 2001] that let it be declared with an MP expenditure.
 *
 * D3.12: "The MP expenditure required for a TCA change during its MPh is doubled if in a woods or building obstacle (not
 * Bypassing those obstacles or on a road) or rubble hex (C5.11)." Rubble doubles it too; a vehicle on the road of a
 * Woods-Road hex (it entered across a road hexside this move) does not pay double. One that began its move there, or came
 * in off the road, is in the woods.
 *
 * D2.11 VCA changes cost "two MP per hexspine change if actually in [not in bypass of] a building/woods/rubble": rubble
 * doubles it too (`vehicle.turnMp`; the Starter Kit's 3.3.2 names woods and buildings only). "VCA changes (if not on a
 * road) in difficult terrain (see Terrain Chart) require a Bog Check (8.2)": in rubble too (`vehicle.bogIn`), but not on
 * the road of a Woods-Road hex (`onWoodsRoad`: it came in along the road), where the change still costs two MP a hexspine
 * (Q&A [K33] to B13.41 & D2.11: "2 MP").
 */
export const aslVcaSpinesModule: RuleModule = {
  id: 'asl.vcaSpines',
  ref: 'ASLRB D2.11',
  summary: 'A VCA change is announced one hexspine at a time, the DEFENDER may fire after each; a CE change reopens First Fire on the last MP.',
  requires: ['sk1.status'],
  install(r) {
    r.contribute({ id: 'asl.vehicle.turnPerSpine', query: 'vehicle.turnPerSpine', ref: 'ASLRB D2.11', apply: () => true });
    r.contribute({ id: 'asl.vehicle.ceChangeFire', query: 'vehicle.ceChangeFire', ref: 'ASLRB D5.33', apply: () => true });
    r.contribute({
      id: 'asl.vehicle.turretTurnMp',
      query: 'vehicle.turretTurnMp',
      ref: 'ASLRB D3.12',
      apply: (v, { hex, trail }, env) => {
        if (terrainOf(env, hex).id.startsWith('rubble')) return 2;
        if (v === 2 && isWoodsRoad(env, hex)) {
          const first = trail.findIndex((e) => e.hex === hex);
          const prev = first > 0 ? trail[first - 1]!.hex : null;
          if (prev && prev !== hex && statics(env).map.roadHexside?.(prev, hex)) return 1;
        }
        return v;
      },
    });
    r.contribute({
      id: 'asl.vehicle.rubbleTurnMp',
      query: 'vehicle.turnMp',
      ref: 'ASLRB D2.11',
      when: ({ vehicle: id, hex }, env) => !!hex && isRubble(env, hex) && !env.query('vehicle.inBypass', { vehicle: id, hex }, false),
      apply: (v, { spines }) => Math.max(v, 2 * spines),
    });
    // Low layers: Bypass (D2.3), Wire (B26.43) and the vehicles that never bog decide after.
    r.contribute({
      id: 'asl.vehicle.rubbleTurnBog',
      query: 'vehicle.bogIn',
      layer: -20,
      ref: 'ASLRB D2.11, D8.2',
      apply: (v, { hex, turn }, env) => v || (turn && isRubble(env, hex)),
    });
    r.contribute({
      id: 'asl.vehicle.woodsRoadTurnBog',
      query: 'vehicle.bogIn',
      layer: -10,
      ref: 'ASLRB D2.11; Q&A to B13.41 & D2.11',
      apply: (v, { vehicle: id, hex, turn }, env) => v && !(turn && onWoodsRoad(env, id, hex)),
    });
    r.procedure<MoveHoldFn>(MOVE_BEFORE_RESUME, (next) => (ctx) => {
      if (next!(ctx)) return true;
      return continueTurn(ctx);
    });
  },
};
