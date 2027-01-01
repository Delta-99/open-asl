import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, LoggedEvent, SideId } from '@asl/engine';
import { GUN_DUEL_DECISION, redactState } from '@asl/rules';
import { FixtureBuilder, driveOverTurns, newGame, overrunSetup, scenarioById } from '../src';
import { slow } from '../../../testing/slow';
import { withoutSnipers } from './snipers';

/*
 * Non-interference twins for vehicular Overrun on the Overrun test bed (TB29O; ASLRB D7.1, A12.41, C5.64, A12.3). A Known
 * enemy or a visible Gun makes a Location one to Overrun with the entry; a HIP unit does not (A12.41: the entry finds it by
 * the combined PAATC, and only then may "Overrun here" follow). For the German seat and the public:
 * - entering the u C1 woods, where a Russian 4-4-7 hides in one twin and sets up hidden far away in the other, offers the
 *   same moves, and the views and event streams are the same, up to the step whose PAATC dice find it;
 * - an Overrun of a Known 4-4-7 in u C1 (it fired at the tank as it started), with the hidden 45L AT Gun and its crew there
 *   in one twin and hidden far away in the other, plays the same up to the Combined PAATC its entry makes the hidden crew
 *   take (A12.41), which comes before any OVR Prevention shot (C5.64).
 */
const SC = withoutSnipers(scenarioById('asl-testbed-motion-overrun')!);
const VIEWERS: (SideId | null)[] = ['ge', null];
const FAR = 'uCC9';

class Recorder extends FixtureBuilder {
  readonly steps: { before: GameState; events: GameEvent[] }[] = [];
  override act(a: Omit<Action, 'side' | 'decisionId'> & Record<string, unknown>): void {
    const before = this.state;
    const n = this.events.length;
    super.act(a);
    this.steps.push({ before, events: this.events.slice(n) });
  }
}

/** The second PzKpfw IVH in v D10 at the start of a German MPh, then started; `ru` places the Russians it names. */
function twin(ru: Record<string, string>, hidden: string[], gunCa?: string, firer?: string): Recorder {
  const g = newGame(SC, 'ovr-twins');
  const f = new Recorder(g.engine, g.state);
  overrunSetup(f, ru, { 'ge.pzivh#2': 'vC4' }, { hidden, ...(gunCa ? { gunCa } : {}) });
  const tank = f.unit('ge', 'ge.pzivh', 2);
  driveOverTurns(f, tank, 'vD10');
  f.act({ type: 'vmove.start', vehicle: tank });
  // `firer` ("def#n") fires at the tank as it starts, and so loses its "?" (A12.15): a Known unit to Overrun.
  if (firer) {
    if (f.decision.owner !== 'ru' || f.decision.kind !== 'firstFire') throw new Error(`no Defensive First Fire chance: ${f.decision.kind}`);
    f.act({ type: 'defFire', decl: { units: [f.unit('ru', firer.split('#')[0]!, Number(firer.split('#')[1]))], sw: [], target: 'vD10' } });
    f.settle('ge');
    if ((f.decision.kind as string) === GUN_DUEL_DECISION) f.act({ type: 'gunDuel.decline' });
  }
  f.settle('ge');
  return f;
}

/**
 * Decision ids and move numbers are event counts, which a hidden unit's own setup events shift; a view shows them only as
 * keyed hashes (functions/src/lib/views.ts), so the twins compare them blanked.
 */
const blank = (k: string, x: unknown) => ((k === 'id' || k === 'decisionId') && typeof x === 'string' && /^d\d+$/.test(x) ? 'd' : k === 'stack' || k === 'moveStack' ? 'm' : x);
/** Expenditure keys (`m<move number>#<count>`), as values or as record keys. */
const json = (x: unknown) => JSON.stringify(x, blank).replace(/(?<![\w#])m\d+#/g, 'm#');
const view = (engine: Engine, s: GameState, viewer: SideId | null) => {
  const v = redactState(engine, s, viewer);
  const pieces = Object.fromEntries(Object.keys(v.pieces).sort().map((k) => [k, v.pieces[k]]));
  return json({ ...v, seq: 0, pieces, rng: null });
};
function stream(f: Recorder, viewer: SideId | null, upTo = f.steps.length) {
  const out: string[] = [];
  for (const { before, events } of f.steps.slice(0, upTo)) {
    for (const ev of f.engine.redactTransition(viewer, (x) => redactState(f.engine, x, viewer), before, events as LoggedEvent[])) out.push(json({ type: ev.type, payload: ev.payload }));
  }
  return out;
}
/** The German moves the redacted view offers, as the client lists them. */
const offered = (f: FixtureBuilder) => {
  const v = redactState(f.engine, f.state, 'ge');
  return f.engine
    .legalActions(v, 'ge')
    .map(({ decisionId: _d, ...a }) => json(a))
    .sort();
};
const sameStreams = (a: Recorder, b: Recorder, viewer: SideId | null) => {
  const sa = stream(a, viewer);
  const sb = stream(b, viewer);
  for (let i = 0; i < Math.min(sa.length, sb.length); i++) expect(sa[i], `event ${i}`).toBe(sb[i]);
  expect(sa.length).toBe(sb.length);
};

describe('Overrun twins: hidden units and hidden Guns (ASLRB A12.41, C5.64, D7.1)', () => {
  it(
    'a HIP squad in the woods the tank enters: the same moves (no Overrun into u C1), views and streams as with the squad hidden far away',
    () => {
      const a = twin({ 'ru.447#4': 'uC1' }, ['ru.447#4']);
      const b = twin({ 'ru.447#4': FAR }, ['ru.447#4']);
      expect(offered(a)).toEqual(offered(b));
      const into = offered(a).map((x) => JSON.parse(x) as Record<string, unknown>).filter((x) => x['type'] === 'move.step' && x['to'] === 'uC1');
      expect(into.length).toBeGreaterThan(0);
      expect(into.some((x) => x['vovr'])).toBe(false);
      for (const viewer of VIEWERS) {
        sameStreams(a, b, viewer);
        expect(view(a.engine, a.state, viewer)).toBe(view(b.engine, b.state, viewer));
      }
    },
    slow(240_000),
  );

  it(
    'a hidden 45L AT Gun in the Location overrun: the same moves, views and streams as with it hidden far away, up to the A12.41 PAATC dice that find its crew',
    () => {
      const a = twin({ 'ru.447#4': 'uC1', 'ru.228c': 'uC1' }, ['ru.228c'], 'vD10', 'ru.447#4');
      const b = twin({ 'ru.447#4': 'uC1', 'ru.228c': FAR }, ['ru.228c'], 'vD10', 'ru.447#4');
      expect(offered(a)).toEqual(offered(b));
      const ovr = offered(a).map((x) => JSON.parse(x) as Record<string, unknown>).find((x) => x['type'] === 'move.step' && x['to'] === 'uC1' && x['vovr'])!;
      expect(ovr, 'an Overrun of the Known 4-4-7 in u C1').toBeDefined();
      for (const viewer of VIEWERS) {
        sameStreams(a, b, viewer);
        expect(view(a.engine, a.state, viewer)).toBe(view(b.engine, b.state, viewer));
      }
      const { side: _s, ...step } = ovr;
      for (const f of [a, b]) {
        f.act(step as never);
        // A12.41: hidden units in the Location entered are asked about the PAATC; the secret window opens in both twins (in
        // one for the hidden crew, in the other for no one), and each takes its default.
        for (let i = 0; i < 4 && f.decision.kind === 'asl.cz.window'; i++) f.act({ type: 'cz.window', choice: (f.decision.data as { fallback: unknown }).fallback });
      }
      // The streams agree up to the crew's Combined PAATC dice (A12.41), the first thing that shows a unit there; the
      // Gun has not fired, and the OVR Prevention pause opens in both (C5.64).
      for (const viewer of VIEWERS) {
        const sa = stream(a, viewer);
        const sb = stream(b, viewer);
        const at = sa.findIndex((x, i) => x !== sb[i]);
        expect(sa[at]).toMatch(/"dice\.rolled".*Combined PAATC/);
        expect(sa.slice(0, at).some((x) => /sk2\.ordnance\.shot|ovr\.prevent/.test(x))).toBe(false);
      }
      // The crew passed its PAATC and stays hidden (Q&A to A12.41): the dice are all the entry shows.
      expect(Object.values(a.state.pieces).find((p) => p.defId === 'ru.228c')!.tags['hip']).toBe(true);
      expect(a.decision).toMatchObject({ kind: 'asl.ovr.prevention', owner: 'ru' });
      expect(b.decision).toMatchObject({ kind: 'asl.ovr.prevention', owner: 'ru' });
      // Only in the twin with the Gun there is there an OVR Prevention shot to take.
      const shots = (f: FixtureBuilder) => f.engine.legalActions(f.state, 'ru').filter((x) => x.type === 'ovr.prevent');
      expect(shots(a).length).toBeGreaterThan(0);
      expect(shots(b)).toEqual([]);
    },
    slow(240_000),
  );
});
