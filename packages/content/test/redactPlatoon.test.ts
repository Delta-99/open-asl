import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, LoggedEvent, SideId } from '@asl/engine';
import { PLATOONS_EXT, redactState } from '@asl/rules';
import { FixtureBuilder, newGame, scenarioById } from '../src';
import { slow } from '../../../testing/slow';
import { withoutSnipers } from './snipers';

/*
 * Non-interference twin for platoons (ASLRB D14.2, A12.3). A platoon formed at setup may hold a hidden (HIP) AFV. On the
 * Overrun test bed (TB29O, one Russian squad or its equivalent may set up HIP), two T-34 M41 in the u X4 and X5 woods form a
 * platoon at setup; a third AFV, the KV-1, hides in the X6 woods beside them, in the platoon in one twin and outside it in
 * the other. For the German seat and the public, the views and event streams are the same from the setup to the German
 * Turn 1 MPh: the platoon record shows its visible members only.
 */
const SC = withoutSnipers(scenarioById('asl-testbed-motion-overrun')!);
const VIEWERS: (SideId | null)[] = ['ge', null];

class Recorder extends FixtureBuilder {
  readonly steps: { before: GameState; events: GameEvent[] }[] = [];
  override act(a: Omit<Action, 'side' | 'decisionId'> & Record<string, unknown>): void {
    const before = this.state;
    const n = this.events.length;
    super.act(a);
    this.steps.push({ before, events: this.events.slice(n) });
  }
}

function twin(withHidden: boolean): Recorder {
  const g = newGame(SC, 'platoon-twins');
  const f = new Recorder(g.engine, g.state);
  f.fortPlace(['uU2', 'uV2', 'uS1'].map((hex) => ({ kind: 'foxhole' as const, hex, hidden: false, capacity: 1 as const })));
  const a = f.unit('ru', 'ru.T34M41', 1);
  const b = f.unit('ru', 'ru.T34M41', 2);
  const kv = f.unit('ru', 'ru.KV1M41', 1);
  const placements = { [a]: 'uX4', [b]: 'uX5', [kv]: 'uX6' };
  const dflt = f.engine.legalActions(f.state, 'ru').find((x) => x.type === 'setup.place')!;
  const all = Object.keys({ ...(dflt['placements'] as Record<string, string>), ...placements });
  f.setup('ru', placements, {}, {
    noCz: all.filter((u) => u !== kv && !f.state.pieces[u]!.defId.startsWith('asl.')).sort(),
    hidden: [kv],
    platoons: [withHidden ? [a, b, kv].sort() : [a, b].sort()],
  });
  f.setup('ge', {}, {}, { noCz: 'all' });
  f.until('MPh', { turn: 1, attacker: 'ge' });
  return f;
}

/** Decision ids and move numbers are event counts; a view shows them only as keyed hashes (functions/src/lib/views.ts). */
const blank = (k: string, x: unknown) => ((k === 'id' || k === 'decisionId') && typeof x === 'string' && /^d\d+$/.test(x) ? 'd' : k === 'stack' || k === 'moveStack' ? 'm' : x);
const json = (x: unknown) => JSON.stringify(x, blank).replace(/(?<![\w#])m\d+#/g, 'm#');
const view = (engine: Engine, s: GameState, viewer: SideId | null) => {
  const v = redactState(engine, s, viewer);
  const pieces = Object.fromEntries(Object.keys(v.pieces).sort().map((k) => [k, v.pieces[k]]));
  return json({ ...v, seq: 0, pieces, rng: null });
};
function stream(f: Recorder, viewer: SideId | null) {
  const out: string[] = [];
  for (const { before, events } of f.steps) {
    for (const ev of f.engine.redactTransition(viewer, (x) => redactState(f.engine, x, viewer), before, events as LoggedEvent[])) out.push(json({ type: ev.type, payload: ev.payload }));
  }
  return out;
}

describe('platoon twins: a hidden member (ASLRB D14.2, A12.3)', () => {
  it(
    'a HIP KV-1 in the platoon or beside it: the same German and public views and streams; the record shows the two T-34s',
    () => {
      const a = twin(true);
      const b = twin(false);
      const kv = a.unit('ru', 'ru.KV1M41', 1);
      expect(a.state.pieces[kv]!.tags['hip']).toBe(true);
      expect(Object.values((a.state.ext[PLATOONS_EXT] as { list: Record<string, { members: string[] }> }).list)[0]!.members).toContain(kv);
      for (const viewer of VIEWERS) {
        const sa = stream(a, viewer);
        const sb = stream(b, viewer);
        for (let i = 0; i < Math.min(sa.length, sb.length); i++) expect(sa[i], `event ${i}`).toBe(sb[i]);
        expect(sa.length).toBe(sb.length);
        // The setup reaches the viewer as a patch that carries the platoon record.
        expect(sa.some((x) => x.includes('"asl.platoons"'))).toBe(true);
        expect(view(a.engine, a.state, viewer)).toBe(view(b.engine, b.state, viewer));
        const rec = Object.values((redactState(a.engine, a.state, viewer).ext[PLATOONS_EXT] as { list: Record<string, { members: string[] }> }).list)[0]!;
        expect(rec.members).toHaveLength(2);
      }
      // The Russian sees his own platoon whole.
      const own = Object.values((redactState(a.engine, a.state, 'ru').ext[PLATOONS_EXT] as { list: Record<string, { members: string[] }> }).list)[0]!;
      expect(own.members).toContain(kv);
    },
    slow(240_000),
  );
});
