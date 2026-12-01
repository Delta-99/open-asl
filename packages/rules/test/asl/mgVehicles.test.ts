import { describe, expect, it } from 'vitest';
import type { GameEvent, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { TABLES, act, makeEngine } from '../fixtures';

/*
 * A MG's To Kill attack at an AFV in full ASL (ASLRB A9.61): "If the To Kill DR is < the Final Kill Number, the AFV is
 * eliminated (and burning if ≤ half of the Final Kill Number); if = the Final Kill Number, the AFV is Stunned (even if BU)".
 * Board u, open ground. The MG's AP To Kill number is set to 11 here, so against the PzKpfw IVF2's front hull (6) the Final
 * Kill Number is 5.
 */

const MODS: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const RU_GE: Partial<ScenarioDef> = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const tables = {
  toHit: ((def, tt, range) => (def.type === 'MG' ? (tt === 'VTT' && range >= 1 && range <= 12 ? { black: 10, ch: 0, red: 10, chRed: 0 } : null) : TABLES.toHit(def, tt, range))) as typeof TABLES.toHit,
  toKill: ((def, ammo, range) => (def.type === 'MG' ? (ammo === 'AP' ? 11 : null) : TABLES.toKill(def, ammo, range))) as typeof TABLES.toKill,
};
const shoot = (dice: number[], modules = MODS) => {
  const { engine, state } = makeEngine({ board: 'u', scenario: RU_GE, modules, tables, startPhase: 'PFPh', dice, pieces: [
    { id: 'q', def: 'ru.447', side: 'ru', hex: 'uK5' },
    { id: 'm', def: 'ru.LMG', side: 'ru', heldBy: 'q' },
    // Facing the squad: the shot strikes the front (hull on a colored dr other than 1).
    { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uK8', tags: { vca: 0, ca: 0 } },
  ] });
  return act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'm', target: 'uK8', targetType: 'VTT' } });
};
const tk = (events: GameEvent[]) => events.find((e) => e.type === 'sk3.toKill')?.payload as { finalTk: number; result: string; location: string; facing: string };

describe('A MG To Kill attack: the burning wreck (ASLRB A9.61)', () => {
  it('a kill DR at most half the Final Kill Number leaves a burning wreck; above it a plain wreck; equal Stuns', () => {
    // To Hit 2+3; To Kill 1+1 = 2 ≤ 5/2.
    const burn = shoot([2, 3, 1, 1]);
    expect(tk(burn.events)).toMatchObject({ finalTk: 5, result: 'kill' });
    expect(burn.state.pieces['pz']!.tags).toMatchObject({ wreck: true, burning: true });
    expect(burn.events.find((e) => e.type === 'asl.wreck.burning')?.payload).toMatchObject({ vehicle: 'pz', dr: 2, finalTk: 5 });
    // To Kill 1+2 = 3 > 2.5: a wreck, not burning.
    const plain = shoot([2, 3, 1, 2]);
    expect(plain.state.pieces['pz']!.tags['wreck']).toBe(true);
    expect(plain.state.pieces['pz']!.tags['burning']).toBeUndefined();
    // To Kill 2+3 = 5: Stunned, even Buttoned Up (D5.34).
    const stun = shoot([2, 3, 2, 3]);
    expect(tk(stun.events).result).toBe('stun');
  });

  it('the Starter Kit has no burning wreck', () => {
    const sk = shoot([2, 3, 1, 1], [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules]);
    expect(sk.state.pieces['pz']!.tags['wreck']).toBe(true);
    expect(sk.state.pieces['pz']!.tags['burning']).toBeUndefined();
  });
});
