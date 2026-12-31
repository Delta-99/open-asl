// @vitest-environment jsdom
import { act as reactAct, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Action, GameState } from '@asl/engine';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import type { Session } from '../src/game/session';
import { describeEvents } from '../src/game/describe';

/*
 * The moving vehicle's panel: a vehicle in Reverse (ASLRB D2.2-D2.23) says so on its Status line and points behind, and the
 * log says it moves in Reverse; an unarmored vehicle has no CE/BU status (D5.3), so its Status line shows neither.
 */
vi.mock('../src/board/BoardView', () => ({ BoardView: () => <div /> }));
const { GameScreen } = await import('../src/GameScreen');
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => { await cleanup?.(); cleanup = undefined; });

const submit = (engine: ReturnType<typeof newGame>['engine'], s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  const r = engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
  let t = r.state;
  for (let x = engine.currentDecision(t); x?.kind === 'firstFire'; x = engine.currentDecision(t)) t = engine.submit(t, { type: 'defPass', side: x.owner, decisionId: x.id } as Action).state;
  return { state: t, events: r.events };
};

async function panel(scenarioId: string, fixture: string, start: (engine: ReturnType<typeof newGame>['engine'], s: GameState) => { state: GameState; events: unknown[] }) {
  const scenario = scenarioById(scenarioId)!;
  const { engine, state: s0 } = newGame(scenario, 'composer-status', { los: 'grid' });
  let s = s0;
  for (const a of fixtureActions(engine, s, fixture)) s = engine.submit(s, a).state;
  const r = start(engine, s);
  const state = r.state;
  function Game() {
    const [st] = useState(state);
    const session: Session = {
      engine, state: st, log: [], undo: () => {}, canUndo: false, actionCount: 1, replayError: null,
      check: (a) => { const d = engine.currentDecision(st)!; return engine.validate(st, { ...a, side: d.owner, decisionId: d.id } as Action); },
      act: () => null,
    };
    return <GameScreen scenario={scenario} session={session} viewKey="composer-status" onQuit={() => {}} />;
  }
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  cleanup = async () => { await reactAct(() => root.unmount()); host.remove(); };
  await reactAct(() => root.render(<Game />));
  const status = [...host.querySelectorAll('.row')].find((row) => row.querySelector('span')?.textContent === 'Status')?.querySelector('b')?.textContent ?? '';
  return { engine, state, events: r.events, text: host.textContent ?? '', status };
}

describe('the moving vehicle panel', () => {
  it('in Reverse: the Status line, the hint and the log say so (ASLRB D2.23)', async () => {
    let id = '';
    const { engine, state, events, text, status } = await panel('asl-testbed-motion', 'motion-russian', (engine, s) => {
      const a = engine.legalActions(s, 'ru').find((x) => x.type === 'vmove.reverse')!;
      id = a['vehicle'] as string;
      return submit(engine, s, { type: 'vmove.reverse', vehicle: id });
    });
    expect(state.pieces[id]).toBeTruthy();
    expect(status).toMatch(/in Reverse/);
    expect(text).toMatch(/Click a green hex behind/);
    expect(text).not.toMatch(/Click a green hex ahead/);
    const lines = describeEvents(engine.env(state), events as never).map((l) => l.text);
    expect(lines.some((l) => /moves in Reverse/.test(l))).toBe(true);
  });

  it('an unarmored truck shows neither CE nor BU (ASLRB D5.3)', async () => {
    const { status } = await panel('asl-testbed-transports', 'transports-british', (engine, s) => {
      const truck = Object.values(s.pieces).find((p) => p.defId === 'br.cwt15' && p.side === 'br')!;
      return submit(engine, s, { type: 'vmove.start', vehicle: truck.id });
    });
    expect(status).toMatch(/started|Started|moving/i);
    expect(status).not.toMatch(/\bBU\b|\bCE\b/);
  });
});
