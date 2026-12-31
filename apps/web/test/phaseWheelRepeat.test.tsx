// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act as reactAct, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Decision, Engine, GameState, SideId } from '@asl/engine';
import { makeEngine } from '../../../packages/rules/test/fixtures';
import { usePresentation } from '../src/game/presentation';
import { useGameFx, type GameFx } from '../src/fx/useGameFx';

vi.mock('../src/audio/engine', () => ({ playSfx: () => {} }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let seen: GameFx | null = null;
function Screen({ engine, state, decision, viewer }: { engine: Engine; state: GameState; decision: Decision | undefined; viewer: SideId | null }) {
  const present = usePresentation(engine, state, []);
  seen = useGameFx(engine.env(state), [], decision, 'full', viewer, present);
  return null;
}
let root: Root | null = null;
beforeEach(() => {
  root = createRoot(document.createElement('div'));
});
afterEach(() => {
  reactAct(() => root?.unmount());
  root = null;
  seen = null;
});

it('a new snapshot of the same phase and turn (an Armor Leader assigned after the deployment) does not announce the turn again', () => {
  const { engine, state } = makeEngine({ pieces: [{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'yP5' }] });
  const setup: GameState = { ...state, phase: 'setup' };
  const deploy = { id: 'd1', kind: 'setup', owner: 'ge', deadlineClass: 'turn', data: {} } as Decision;
  const al = { id: 'd2', kind: 'asl.armorLeaders', owner: 'ge', deadlineClass: 'turn', data: {} } as Decision;
  reactAct(() => root!.render(createElement(Screen, { engine, state: setup, decision: deploy, viewer: 'ge' })));
  // The deployment done, the Armor Leader decision of the same setup phase: the player turn is announced once.
  reactAct(() => root!.render(createElement(Screen, { engine, state: { ...setup, sides: [...setup.sides] }, decision: al, viewer: 'ge' })));
  const first = seen!.wheel?.id;
  expect(first).toBeDefined();
  // Each later view of that phase (a new state object, its `sides` a new array) changes nothing on the wheel.
  for (let i = 0; i < 3; i++) reactAct(() => root!.render(createElement(Screen, { engine, state: { ...setup, sides: [...setup.sides], seq: setup.seq + i + 1 }, decision: { ...al, id: `d${3 + i}` }, viewer: 'ge' })));
  expect(seen!.wheel?.id).toBe(first);
});
