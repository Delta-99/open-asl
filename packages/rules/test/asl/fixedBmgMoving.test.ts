import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, FireAttackCtx, VehicleDef } from '../../src';
import { aslCoreModules, inCoveredArc, piecesModule, playerTurnLeftovers, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, playTo, testMap } from '../fixtures';

/*
 * ASLRB D1.81: a Fixed BMG (the white dot) "must add a +1 DRM to its TH/IFT DR when firing at any moving target, including
 * a moving vehicular target (C.8)". C.8: a vehicle in Motion, or one that has moved, is a Moving Target outside its own MPh
 * too. SK4 7.8's +1 "when the MG is firing at any moving target" reads only a target moving in the MPh, and stays so.
 *
 * Here, in the German DFPh: a Russian Fixed-BMG tank in yM5 fires at a German truck two hexes ahead in its VCA.
 */
const map = testMap();
const AHEAD = [...map.hexes()].map((h) => h.id).filter((h) => map.distance('yM5', h) === 2).sort().find((h) => inCoveredArc(map.hex('yM5')!.cube, 0, map.hex(h)!.cube))!;
const TANK: VehicleDef = { ...(COUNTERS['ru.T34M43'] as VehicleDef), id: 'ru.testFixed', name: 'Fixed BMG tank', mg: { bmg: 2, bmgFixed: true } };
const counters: Record<string, CounterDef> = Object.fromEntries([TANK, ...vehicleMgDefs(TANK)].map((d) => [d.id, d]));
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const SIDES = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };

function game(truckTags: Record<string, unknown>, asl = true) {
  return makeEngine({
    scenario: SIDES as never,
    modules: asl ? ASL : SK,
    counters,
    startPhase: 'DFPh',
    dice: Array(400).fill(4),
    pieces: [
      { id: 't', def: TANK.id, side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0 } },
      { id: 'tr', def: 'ge.truck', side: 'ge', hex: AHEAD, tags: { vca: 3, ca: 3, ...truckTags } },
    ],
  });
}
const bmgOf = (s: GameState) => Object.values(s.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === 't' && p.defId.endsWith('.bmg'))!.id;
function drmLabels(engine: Engine, s: GameState): string[] {
  const bmg = bmgOf(s);
  const attack: FireAttackCtx = { mode: 'final', side: 'ru', target: AHEAD, parts: [{ piece: bmg, firer: 't', kind: 'sw', hex: 'yM5', range: 8, dist: 2 }], targets: ['tr'], hindrance: 0 } as FireAttackCtx;
  return engine.env(s).explain('fire.drm', { attack }, 0).trace.filter((t) => !t.suppressedBy && t.before !== t.after).map((t) => t.label ?? t.id);
}

describe('ASLRB D1.81: a Fixed BMG +1 against a Moving Target vehicle (C.8)', () => {
  it('a truck in Motion in the DFPh: +1', () => {
    const { engine, state } = game({ motion: true });
    expect(drmLabels(engine, state)).toContain('+1 Fixed Mount BMG vs a Moving Target vehicle');
  });

  it('a truck marked a Moving Target (it moved this Player Turn): +1', () => {
    const { engine, state } = game({ movingTarget: true });
    expect(drmLabels(engine, state)).toContain('+1 Fixed Mount BMG vs a Moving Target vehicle');
  });

  it('a stopped truck that has not moved: none', () => {
    const { engine, state } = game({});
    expect(drmLabels(engine, state).some((l) => l.includes('Fixed Mount'))).toBe(false);
  });

  it('the Starter Kit keeps SK4 7.8 as it reads: no +1 outside the MPh', () => {
    const { engine, state } = game({ motion: true }, false);
    expect(drmLabels(engine, state).some((l) => l.includes('Fixed Mount'))).toBe(false);
  });

  it('the BMG fires with it, and the next Player Turn nothing is left over', () => {
    const { engine, state } = game({ motion: true });
    const r = act(engine, state, { type: 'fire', decl: { units: [], sw: [bmgOf(state)], target: AHEAD } });
    expect(JSON.stringify(r.events.find((e) => e.type === 'sk1.fire.attack')?.payload)).toContain('Fixed Mount BMG vs a Moving Target vehicle');
    const next = playTo(engine, r.state, 'ru', 'RPh');
    expect(playerTurnLeftovers(next)).toEqual([]);
  });
});
