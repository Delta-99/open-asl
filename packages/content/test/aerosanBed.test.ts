import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { moveState, terrainOf } from '@asl/rules';
import { newGame, scenarioById } from '../src';
import { withoutSnipers } from './snipers';

/*
 * Aerosans on the winter test beds (ASLRB D17.2): on TB33's Ground Snow the NKL-26 starts and enters Open Ground for 1 MP
 * (no snow surcharge); in TB33M's Mud it may not start, and is offered no start.
 */
const owner = (e: Engine, s: GameState) => e.currentDecision(s)!.owner;
const defPass = (e: Engine, s0: GameState) => {
  let s = s0;
  for (let i = 0; i < 20 && s.phase === 'MPh' && (owner(e, s) === 'ge' || e.currentDecision(s)!.kind === 'asl.cz.window'); i++) s = e.submit(s, pass(e.legalActions(s, owner(e, s)))!).state;
  return s;
};
const pass = (legal: Action[]) =>
  legal.find((x) => x.type === 'defPass') ??
  legal.find((x) => x.type === 'cz.window') ??
  legal.find((x) => x.type.endsWith('Done') || x.type === 'wa.done') ??
  legal.find((x) => x.type === 'endPhase') ??
  legal[0];
function toRussianMph(id: string) {
  const { engine, state } = newGame(withoutSnipers(scenarioById(id)!), 'aerosan-bed');
  let s = state;
  for (let i = 0; i < 200 && !(s.phase === 'MPh' && owner(engine, s) === 'ru'); i++) s = engine.submit(s, pass(engine.legalActions(s, owner(engine, s)))!).state;
  expect(s.phase).toBe('MPh');
  const nkl = Object.values(s.pieces).find((p) => p.defId === 'ru.NKL26')!.id;
  return { engine, s, nkl };
}

describe('Aerosans on the winter test beds (D17.2)', () => {
  it('TB33 Ground Snow: the NKL-26 starts and enters Open Ground for 1 MP', () => {
    const { engine, s: s0, nkl } = toRussianMph('asl-testbed-snow');
    let s = defPass(engine, engine.submit(s0, engine.legalActions(s0, 'ru').find((a) => a.type === 'vmove.start' && a['vehicle'] === nkl)!).state);
    expect(moveState(engine.env(s))!.spent[nkl]).toBe(1);
    const env = engine.env(s);
    const step = engine.legalActions(s, 'ru').find((a) => a.type === 'move.step' && terrainOf(env, a['to'] as string).id === 'open');
    expect(step).toBeDefined();
    s = defPass(engine, engine.submit(s, step!).state);
    expect(moveState(engine.env(s))!.spent[nkl]).toBe(2);
  });

  it('TB33M Mud: no start for the NKL-26', () => {
    const { engine, s, nkl } = toRussianMph('asl-testbed-mud');
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.start' && a['vehicle'] === nkl)).toBe(false);
    const d = engine.currentDecision(s)!;
    expect(engine.validate(s, { type: 'vmove.start', vehicle: nkl, side: 'ru', decisionId: d.id } as never)).toMatch(/D17\.2/);
  });
});
