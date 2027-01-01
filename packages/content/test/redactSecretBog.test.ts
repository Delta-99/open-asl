import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, LoggedEvent, SideId } from '@asl/engine';
import { SECRET_BOG_EXT, moveState, redactState, secretBogs, statics } from '@asl/rules';
import { FixtureBuilder, newGame, scenarioById } from '../src';
import { slow } from '../../../testing/slow';
import { withoutSnipers } from './snipers';

/*
 * Non-interference twin for the secret Bog DR (ASLRB D8.23, D.5): "The opponent makes one Secret (D.5) Bog Check DR for the
 * vehicle's entire MPh ... plus a Secret dr". On the Mud test bed (TB33M) the German PzIIIN moves two Open Ground hexes in
 * its Turn 1 MPh. In one twin the secret DR is 12 and in the other 2, the dr 3 in both: no Bog either way. Until the move
 * ends, the German seat's and the public's views and event streams are the same; the Russian (who rolled) sees the record.
 * At the end of the move the roll is revealed to all.
 */
const SC = withoutSnipers(scenarioById('asl-testbed-mud')!);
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

/** A legal step of the moving vehicle into an Open Ground hex not on a road. */
function openStep(f: Recorder): string {
  const env = f.engine.env(f.state);
  const map = statics(env).map;
  const steps = f.engine
    .legalActions(f.state, 'ge')
    .filter((a) => a.type === 'move.step')
    .map((a) => a['to'] as string)
    .filter((h) => map.hex(h)?.terrain === 'open' && !(map.hex(h)?.features ?? []).some((x) => x.startsWith('road')))
    .sort();
  if (!steps.length) throw new Error('no Open Ground step');
  return steps[0]!;
}

function twin(dr: [number, number]): { f: Recorder; moved: number } {
  const g = newGame(SC, 'secret-bog-twins');
  const f = new Recorder(g.engine, g.state);
  const pz = f.unit('ge', 'ge.pziiin');
  // Facing down hexrow N, whose N6-N8 are Open Ground off the road.
  const dflt = f.engine.legalActions(f.state, 'ge').find((x) => x.type === 'setup.place') as Action & { vehicles?: Record<string, object> };
  f.setup('ge', { [pz]: 'xN6' }, {}, { noCz: 'all', vehicles: { ...(dflt.vehicles ?? {}), [pz]: { vca: 3 } } });
  f.setup('ru', {}, {}, { noCz: 'all' });
  f.until('MPh', { turn: 1, attacker: 'ge' });
  const moved = f.steps.length;
  f.act({ type: 'vmove.start', vehicle: pz });
  f.settle('ge');
  f.engine.forceDice(dr[0], dr[1], 3);
  for (let i = 0; i < 2; i++) {
    f.act({ type: 'move.step', to: openStep(f) });
    f.settle('ge');
  }
  return { f, moved };
}

/** Decision ids and move numbers are event counts; a view shows them only as keyed hashes (functions/src/lib/views.ts). */
const blank = (k: string, x: unknown) => ((k === 'id' || k === 'decisionId') && typeof x === 'string' && /^d\d+$/.test(x) ? 'd' : k === 'stack' || k === 'moveStack' ? 'm' : x);
const json = (x: unknown) => JSON.stringify(x, blank).replace(/(?<![\w#])m\d+#/g, 'm#');
const view = (engine: Engine, s: GameState, viewer: SideId | null) => {
  const v = redactState(engine, s, viewer);
  const pieces = Object.fromEntries(Object.keys(v.pieces).sort().map((k) => [k, v.pieces[k]]));
  return json({ ...v, seq: 0, pieces, rng: null });
};
function stream(f: Recorder, viewer: SideId | null, from: number) {
  const out: string[] = [];
  for (const { before, events } of f.steps.slice(from)) {
    for (const ev of f.engine.redactTransition(viewer, (x) => redactState(f.engine, x, viewer), before, events as LoggedEvent[])) out.push(json({ type: ev.type, payload: ev.payload }));
  }
  return out;
}

describe('secret Bog twins (ASLRB D8.23, D.5)', () => {
  it(
    'a secret DR of 12 or of 2: the same German and public views and streams until the move ends; the Russian sees the record',
    () => {
      const a = twin([6, 6]);
      const b = twin([1, 1]);
      const pz = a.f.unit('ge', 'ge.pziiin');
      expect(secretBogs(a.f.engine.env(a.f.state))[pz]).toMatchObject({ side: 'ru', dr: [6, 6], d: 3, count: 2 });
      expect(secretBogs(b.f.engine.env(b.f.state))[pz]).toMatchObject({ side: 'ru', dr: [1, 1], d: 3, count: 2 });
      expect(a.f.state.pieces[pz]!.tags['bog']).toBeUndefined();
      for (const viewer of VIEWERS) {
        const sa = stream(a.f, viewer, a.moved);
        const sb = stream(b.f, viewer, b.moved);
        expect(sa.length).toBe(sb.length);
        for (let i = 0; i < sa.length; i++) expect(sa[i], `event ${i}`).toBe(sb[i]);
        expect(sa.some((x) => x.includes('Secret Bog'))).toBe(false);
        expect(view(a.f.engine, a.f.state, viewer)).toBe(view(b.f.engine, b.f.state, viewer));
        expect(redactState(a.f.engine, a.f.state, viewer).ext[SECRET_BOG_EXT]).toBeUndefined();
      }
      // The Russian, who rolled, sees the record and the dice.
      expect((redactState(a.f.engine, a.f.state, 'ru').ext[SECRET_BOG_EXT] as Record<string, { dr: number[] }>)[pz]!.dr).toEqual([6, 6]);
      expect(stream(a.f, 'ru', a.moved).some((x) => x.includes('Secret Bog'))).toBe(true);

      // The end of the move reveals the roll to everyone, and the record goes.
      for (const t of [a, b]) {
        const n = t.f.steps.length;
        t.f.act({ type: 'vmove.stop' });
        t.f.settle('ge');
        if (moveState(t.f.engine.env(t.f.state))) {
          t.f.act({ type: 'vmove.end' });
          t.f.settle('ge');
        }
        expect(t.f.state.ext[SECRET_BOG_EXT]).toBeUndefined();
        for (const viewer of [...VIEWERS, 'ru']) expect(stream(t.f, viewer, n).some((x) => x.includes('"asl.secretBog.revealed"'))).toBe(true);
      }
    },
    slow(240_000),
  );
});
