import { expect, it } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import { describeEvents } from '../src/game/describe';

/*
 * Each hex a vehicle backs into in Reverse is logged with the hex and the multiplied MP it cost (ASLRB D2.21-D2.22); a
 * forward step that follows a stop and a forward start is not called Reverse (D2.23).
 */
it('the log names each hex entered in Reverse and its MP', () => {
  const scenario = scenarioById('asl-testbed-motion')!;
  const { engine, state: s0 } = newGame(scenario, 'reverse-log', { los: 'grid' });
  let s: GameState = s0;
  for (const a of fixtureActions(engine, s, 'motion-russian')) s = engine.submit(s, a).state;
  const sub = (a: Record<string, unknown>) => {
    const d = engine.currentDecision(s)!;
    const r = engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
    s = r.state;
    for (let x = engine.currentDecision(s); x?.kind === 'firstFire'; x = engine.currentDecision(s)) s = engine.submit(s, { type: 'defPass', side: x.owner, decisionId: x.id } as Action).state;
    return r.events;
  };
  const rev = engine.legalActions(s, 'ru').find((x) => x.type === 'vmove.reverse')!;
  const id = rev['vehicle'] as string;
  sub({ type: 'vmove.reverse', vehicle: id });
  const step = engine.legalActions(s, 'ru').find((x) => x.type === 'move.step')!;
  const to = step['to'] as string;
  const events = sub({ type: 'move.step', to });
  const lines = describeEvents(engine.env(s), events as never).map((l) => l.text);
  expect(lines.some((l) => new RegExp(`backs into ${to} in Reverse \\(\\d+ MP\\)`).test(l))).toBe(true);
  // Stopped and started forward again, the next hex is not logged as a Reverse one.
  sub({ type: 'vmove.stop' });
  sub({ type: 'vmove.start', vehicle: id });
  const fwd = engine.legalActions(s, 'ru').find((x) => x.type === 'move.step')!;
  expect(fwd).toBeTruthy();
  const after = describeEvents(engine.env(s), sub({ type: 'move.step', to: fwd['to'] }) as never).map((l) => l.text);
  expect(after.some((l) => /backs into/.test(l))).toBe(false);
});
