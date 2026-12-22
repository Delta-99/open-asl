import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { inCoveredArc, playerTurnLeftovers, statics, turretTurnFor } from '../src';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { RU_VS_GE, act, makeEngine } from './fixtures';

/*
 * Residual FP is "reduced by one IFT column for each positive IFT DRM caused solely by conditions outside the target hex"
 * (SK1 3.3.1; ASLRB A8.26). A Covered Arc change is the firer's own: a German PzKpfw IVF2 whose turret must turn to bring
 * its CMG to bear on a Russian squad entering Open Ground adds the case 8 DRM (SK4 3.2.4, 7.8), and the Residual FP it
 * leaves drops one column per point of it. The same shot with the turret already bearing leaves the full half column.
 */
function dff(turn: boolean) {
  const probe = makeEngine({ scenario: RU_VS_GE, extra: [...sk2CoreModules, ...sk3CoreModules], startPhase: 'MPh', pieces: [{ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yK8', tags: { vca: 0, ca: 0 } }] });
  const map = statics(probe.engine.env(probe.state)).map;
  const bears = (ca: number) => inCoveredArc(map.hex('yK8')!.cube, ca, map.hex('yK5')!.cube);
  const ca = [0, 1, 2, 3, 4, 5].find((c) => bears(c) !== turn)!;
  const { engine, state } = makeEngine({
    scenario: RU_VS_GE,
    extra: [...sk2CoreModules, ...sk3CoreModules],
    startPhase: 'MPh',
    // Every DR an 11 (a 12 would malfunction the CMG, which leaves no Residual FP): the squad survives and play goes on.
    dice: Array(40).fill([5, 6]).flat(),
    pieces: [
      { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'yK8', tags: { vca: ca, ca } },
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'yK4' },
    ],
  });
  let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
  s = act(engine, s, { type: 'move.step', to: 'yK5' }).state;
  const tca = turn ? turretTurnFor(engine.env(s), { sw: ['pz.cmg'], target: 'yK5' }) : undefined;
  if (turn) expect(tca).toBeDefined();
  const r = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['pz.cmg'], target: 'yK5', ...(tca !== undefined ? { tca } : {}) } });
  const attack = r.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { column: number; explain: { id: string; label: string }[] };
  const marker = r.events.find((e) => e.type === 'hex.marker' && (e.payload as { key: string }).key === 'residualFp')?.payload as { value: number; residual: { outside: number } } | undefined;
  return { engine, s: r.state, attack, marker };
}

describe('Residual FP after a Covered Arc change (SK1 3.3.1; ASLRB A8.26)', () => {
  it('a turret turned for the CMG shot lowers the Residual FP one column per point of its DRM', () => {
    const still = dff(false);
    const turned = dff(true);
    expect(still.attack.column).toBe(turned.attack.column);
    const caDrm = turned.attack.explain.find((x) => /ca-change|turret-turn/.test(x.id));
    expect(caDrm).toBeDefined();
    const points = Number(caDrm!.label.match(/\+(\d)/)![1]);
    expect(still.marker!.residual.outside).toBe(0);
    expect(turned.marker?.residual.outside ?? points).toBe(points);
    expect(turned.marker?.value ?? 0).toBeLessThan(still.marker!.value);
  });

  it('the game plays on into the next Player Turn with the marker gone', () => {
    const { engine, s: s0 } = dff(true);
    let s: GameState = s0;
    for (let i = 0; i < 60 && s.attacker === 'ru'; i++) {
      const d = engine.currentDecision(s)!;
      s = act(engine, s, d.kind === 'firstFire' ? { type: 'defPass' } : d.kind === 'ccDeclare' ? { type: 'cc.declare', attacks: [] } : { type: 'endPhase' }).state;
    }
    expect(s.attacker).toBe('ge');
    expect(Object.values(s.hexMarkers).some((m) => m['residualFp'] !== undefined)).toBe(false);
    expect(playerTurnLeftovers(s)).toEqual([]);
  });
});
