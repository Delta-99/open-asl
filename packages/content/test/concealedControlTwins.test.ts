import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, LoggedEvent, SideId } from '@asl/engine';
import { redactState } from '@asl/rules';
import { ASL_TESTBED_SMOKE_SCENARIO, FixtureBuilder, newGame } from '../src';

/*
 * Non-interference twins for Control under "?" (ASLRB A26.15: "Control of a Location/hex/building by a concealed or HIP
 * armed unit need not be declared until game end"; "Dummies can neither gain nor deny Control"). The Germans set up a real
 * 4-6-7 (with its MMG) under one "?" in one hex and three Dummies in the other; the twins swap the two hexes, and both
 * stacks show three counters. For the U.S. seat and the public view the snapshots and the event streams of the setup and
 * of play up to the U.S. Movement Phase are the same in both twins: nothing in Control (the record, its declared and known
 * forms, their events) or in the order of the view's pieces tells which "?" stack is real.
 */
const SC = ASL_TESTBED_SMOKE_SCENARIO;
const VIEWERS: (SideId | null)[] = ['am', null];
const AM_T20: [string, number][] = [['am.L92', 1], ['am.L81', 1], ['am.747', 1], ['am.747', 2], ['am.666', 1], ['am.546', 1], ['am.536', 1], ['am.227c', 1]];
const GE_T20: [string, number][] = [['ge.L92', 1], ['ge.L80', 1], ['ge.838', 1], ['ge.548', 1], ['ge.467', 1], ['ge.467', 2], ['ge.467', 3], ['ge.447', 1], ['ge.447', 2], ['ge.pzivf2', 1], ['ge.psw2341', 1], ['ge.468', 1], ['ge.228c', 1]];

class Recorder extends FixtureBuilder {
  readonly steps: { before: GameState; events: GameEvent[] }[] = [];
  override act(a: Omit<Action, 'side' | 'decisionId'> & Record<string, unknown>): void {
    const before = this.state;
    const n = this.events.length;
    super.act(a);
    this.steps.push({ before, events: this.events.slice(n) });
  }
}

function twin(real: string, dummies: string): Recorder {
  const g = newGame(SC, 'cz-control-twins');
  const f = new Recorder(g.engine, g.state);
  const ge467 = f.unit('ge', 'ge.467', 2);
  // Every other German far away on hexrows GG and FF, in the open.
  const rest = GE_T20.map(([def, n]) => f.unit('ge', def, n)).filter((id) => id !== ge467);
  const at = Object.fromEntries(rest.map((id, i) => [id, i < 10 ? `uGG${i + 1}` : `uFF${i - 9}`]));
  f.setup('ge', { ...at, [ge467]: real }, {}, { concealed: [ge467], dummies: { [dummies]: 3 }, noCz: [...rest].sort() });
  // The Americans on hexrow C, out of the LOS of both "?" hexes.
  const am = Object.fromEntries(AM_T20.map(([def, n], i) => [f.unit('am', def, n), `uC${i + 3}`]));
  f.setup('am', am, {}, { noCz: 'all' });
  f.until('MPh', { turn: 1, attacker: 'am' });
  return f;
}

const view = (engine: Engine, s: GameState, viewer: SideId | null) => {
  const v = redactState(engine, s, viewer);
  const pieces = Object.fromEntries(Object.keys(v.pieces).sort().map((k) => [k, v.pieces[k]]));
  return JSON.stringify({ ...v, seq: 0, pieces, rng: null });
};
function stream(f: Recorder, viewer: SideId | null) {
  const out: unknown[] = [];
  for (const { before, events } of f.steps) {
    for (const ev of f.engine.redactTransition(viewer, (x) => redactState(f.engine, x, viewer), before, events as LoggedEvent[])) out.push({ type: ev.type, payload: ev.payload });
  }
  return out;
}
/** The Control slices and events of a stream, with what they say about the two "?" hexes. */
const controlOf = (x: unknown) => JSON.stringify(x).match(/"u[ST]3":"\w+"/g) ?? [];

describe('Control beneath "?" (A26.15): a real concealed stack and a Dummy stack are alike to the enemy and to a spectator', () => {
  const a = twin('uT3', 'uS3');
  const b = twin('uS3', 'uT3');

  it('the German still knows his own Control of the real stack\'s hex', () => {
    const known = redactState(a.engine, a.state, 'ge').ext['asl.control.known'] as Record<string, { hexes: Record<string, string> }>;
    expect(known['ge']!.hexes['uT3']).toBe('ge');
    expect(known['ge']!.hexes['uS3']).toBeUndefined();
  });

  for (const viewer of VIEWERS) {
    it(`${viewer ?? 'the spectator'}: no Control is shown in either "?" hex, and the views and streams are the same in both twins`, () => {
      const sa = stream(a, viewer);
      const sb = stream(b, viewer);
      expect(controlOf(sa)).toEqual([]);
      expect(controlOf(view(a.engine, a.state, viewer))).toEqual([]);
      expect(sa.length).toBe(sb.length);
      for (let i = 0; i < sa.length; i++) {
        expect(JSON.stringify(sa[i]), `event ${i}`).toBe(JSON.stringify(sb[i]));
      }
      expect(view(a.engine, a.state, viewer)).toBe(view(b.engine, b.state, viewer));
    });
  }
});
