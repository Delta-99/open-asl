import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { RU_VS_GE, act, makeEngine } from './fixtures';

/*
 * A unit may set up only where it could be during play (ASLRB A2.9). A Crew Exposed AFV may not enter a building, but
 * once a Buttoned Up AFV is inside one it may become CE (SK4 7.7). So a fully tracked AFV may set up in a building
 * either way; an Armored Car may not set up in one at all (SK4 1.1.1).
 */

const extra = [...sk2CoreModules, ...sk3CoreModules];
const BUILDING = { yM5: { terrain: 'building-stone', buildingId: 'b' } };

function setupWhy(def: string, ce: boolean): string | null {
  const { engine, state } = makeEngine({ pieces: [{ id: 'v', def, side: 'ru', hex: 'yA1', tags: { vca: 0, ca: 0 } }], scenario: RU_VS_GE, extra, startPhase: 'MPh', terrain: BUILDING as never });
  const action = { type: 'setup.place', side: 'ru', decisionId: 'd', placements: { v: 'yM5' }, vehicles: { v: { vca: 0, ...(ce ? { ce: true } : {}) } } };
  return engine.env(state).query('setup.illegal', { side: 'ru', todo: ['v'], action: action as never }, null);
}

describe('an AFV set up in a building (ASLRB A2.9; SK4 7.7)', () => {
  it('a fully tracked AFV may set up there Crew Exposed as well as Buttoned Up', () => {
    expect(setupWhy('ru.T34M43', true)).toBeNull();
    expect(setupWhy('ru.T34M43', false)).toBeNull();
  });

  it('an Armored Car may not set up in a building, CE or BU', () => {
    expect(setupWhy('ge.psw2341', false)).toMatch(/Armored Car may not set up in a building/);
    expect(setupWhy('ge.psw2341', true)).toMatch(/Armored Car may not set up in a building/);
  });

  it('a CE AFV set up in a building may not enter another building until it Buttons Up', () => {
    const terrain = { ...BUILDING, yM4: { terrain: 'building-stone', buildingId: 'c' } };
    const { engine, state } = makeEngine({ pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, ce: true } }], scenario: RU_VS_GE, extra, startPhase: 'MPh', terrain: terrain as never });
    const started = act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state;
    const step = (s: GameState, e: Engine) => e.validate(s, { type: 'move.step', to: 'yM4', side: 'ru', decisionId: e.currentDecision(s)!.id } as never);
    expect(step(started, engine)).toMatch(/Crew Exposed AFV may not enter a building/);
    const bu = act(engine, started, { type: 'vmove.ce', vehicle: 'v', ce: false }).state;
    expect(step(bu, engine)).toBeNull();
  });
});
