import { describe, expect, it } from 'vitest';
import { Engine, applyPatch, buildRuleset, deepEqual, diffStates, emptyPatch, idPattern, mentionsAny, sameView, seedRng, type Action, type GameEvent, type GameState, type RuleModule, type ViewPatch } from '../src';
import { produce } from 'immer';

/**
 * A toy game with hidden information: each side may hold pieces tagged `hidden` (the other side must not see
 * them) and a secret number in `ext['toy.secret']`. One action, `act`, rolls once and then emits whatever
 * events the test asks for, so transitions of every shape are easy to build.
 */
const toy: RuleModule = {
  id: 'toy.hidden',
  install(r) {
    r.event<{ id: string; side: string; hex: string; hidden?: boolean }>({
      type: 'toy.place',
      apply(d, p) {
        d.pieces[p.id] = { id: p.id, defId: 'sq', side: p.side, loc: { kind: 'hex', hex: p.hex }, tags: p.hidden ? { hidden: true } : {} };
      },
    });
    r.event<{ id: string; key: string; value: string | number | boolean }>({
      type: 'toy.tag',
      apply(d, p) {
        d.pieces[p.id]!.tags[p.key] = p.value;
      },
    });
    r.event<{ id: string; hex: string }>({
      type: 'toy.move',
      apply(d, p) {
        d.pieces[p.id]!.loc = { kind: 'hex', hex: p.hex };
      },
    });
    r.event<{ side: string; value: number }>({
      type: 'toy.secret',
      apply(d, p) {
        d.ext['toy.secret'] = { side: p.side, value: p.value };
      },
    });
    r.event<{ hex: string; smoke: number }>({
      type: 'toy.marker',
      apply(d, p) {
        d.hexMarkers[p.hex] = { smoke: p.smoke };
      },
    });
    r.redact({
      id: 'toy.secret',
      ext: 'toy.secret',
      redactExt: (slice, viewer) => {
        const s = slice as { side: string; value: number };
        return s.side === viewer ? s : { side: s.side };
      },
      events: ['toy.secret'],
      redactEvent: (ev, viewer) => ((ev.payload as { side: string }).side === viewer ? ev : null),
    });
    r.action<Action & { events: GameEvent[]; roll?: boolean; secretRoll?: string; rollLabel?: string }>({
      type: 'act',
      decisionKinds: ['main'],
      resolve(ctx, a) {
        if (a.roll) ctx.roll('toy');
        if (a.secretRoll) ctx.roll('toy secret', 1, { secret: a.secretRoll });
        if (a.rollLabel) ctx.roll(a.rollLabel);
        for (const ev of a.events) ctx.emit(ev.type, ev.payload);
        ctx.popDecision();
        const other = ctx.state.sides.find((s) => s !== a.side)!;
        ctx.pushDecision({ kind: 'main', owner: other, deadlineClass: 'turn', data: { last: a.events.map((e) => e.type) } });
      },
    });
    r.setup({
      id: 'toy.start',
      run(ctx) {
        ctx.emit('toy.place', { id: 'a1', side: 'A', hex: 'h1' });
        ctx.emit('toy.place', { id: 'a2', side: 'A', hex: 'h2', hidden: true });
        ctx.emit('toy.place', { id: 'b1', side: 'B', hex: 'h5' });
        ctx.emit('toy.secret', { side: 'A', value: 7 });
        ctx.pushDecision({ kind: 'main', owner: 'A', deadlineClass: 'turn' });
      },
    });
  },
};

const engine = new Engine(buildRuleset('toy', [toy]), {});
const DUMMY_RNG = seedRng('view');

/** What `viewer` may see: no enemy hidden pieces, the secret only when it is theirs, and never the dice generator. */
function redactFor(viewer: string | null) {
  return (state: GameState): GameState => {
    const pieces = Object.fromEntries(Object.entries(state.pieces).filter(([, p]) => !(p.tags['hidden'] && p.side !== viewer)));
    const ext = { ...state.ext };
    for (const r of engine.ruleset.redactors) {
      if (r.ext && r.redactExt && ext[r.ext] !== undefined) ext[r.ext] = r.redactExt(ext[r.ext], viewer, engine.env(state));
    }
    return { ...state, pieces, ext, rng: DUMMY_RNG };
  };
}

const start = () => engine.createGame({ scenarioId: 'toy', sides: ['A', 'B'], attacker: 'A', seed: 'seed-1' }).state;
const act = (state: GameState, events: GameEvent[], roll = false) => {
  const d = engine.currentDecision(state)!;
  return engine.submit(state, { type: 'act', side: d.owner, decisionId: d.id, events, roll } as Action);
};

/** The invariant every viewer's stream must satisfy. */
function checkViewer(viewer: string | null, before: GameState, t: { state: GameState; events: GameEvent[] }) {
  const redact = redactFor(viewer);
  const redacted = engine.redactTransition(viewer, redact, before, t.events as never);
  // Each redacted event stands for a real one, in order; an event that changes nothing the viewer sees is not sent.
  const seqs = (t.events as unknown as { seq: number }[]).map((e) => e.seq);
  const at = redacted.map((ev) => seqs.indexOf(ev.seq));
  expect(at.every((k, i) => k >= 0 && (i === 0 || k > at[i - 1]!))).toBe(true);
  expect(redacted.some((ev) => ev.type === 'view.patch' && emptyPatch(ev.payload as ViewPatch))).toBe(false);
  // Folding the redacted events over the redacted start gives the redacted end, at every prefix (but for `seq`).
  for (let i = 0; i <= t.events.length; i++) {
    const sent = redacted.filter((ev) => seqs.indexOf(ev.seq) < i);
    expect(sameView(engine.applyEvents(redact(before), sent), redact(engine.applyEvents(before, t.events.slice(0, i))))).toBe(true);
  }
  return redacted;
}

describe('view patches', () => {
  it('diffStates/applyPatch round-trips pieces, markers, ext, decisions and the result', () => {
    const a = start();
    const b = produce(a, (d) => {
      d.pieces['a1']!.tags['pinned'] = true;
      delete d.pieces['a2'];
      d.pieces['c9'] = { id: 'c9', defId: 'sq', side: 'B', loc: { kind: 'hex', hex: 'h9' }, tags: {} };
      d.hexMarkers['h3'] = { smoke: 1 };
      d.ext['toy.secret'] = { side: 'A' };
      d.ext['other'] = [1, 2];
      d.decisions = [{ id: 'd99', kind: 'main', owner: 'B', deadlineClass: 'turn' }];
      d.turn = 3;
      d.phase = 'late';
      d.attacker = 'B';
      d.result = { winner: 'B', reason: 'test' };
      d.seq++;
    });
    const patch = diffStates(a, b);
    expect(patch.pieces?.del).toEqual(['a2']);
    expect(Object.keys(patch.pieces?.set ?? {}).sort()).toEqual(['a1', 'c9']);
    expect(patch.hexMarkers?.set?.['h3']).toEqual({ smoke: 1 });
    expect(Object.keys(patch.ext?.set ?? {}).sort()).toEqual(['other', 'toy.secret']);
    expect(patch.decisions?.[0]?.id).toBe('d99');
    const folded = produce(a, (d) => {
      applyPatch(d, patch);
      d.seq++;
    });
    expect(deepEqual(folded, b)).toBe(true);
    expect(diffStates(b, b)).toEqual({});
  });

  it('deepEqual ignores key order and undefined properties', () => {
    expect(deepEqual({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1 })).toBe(true);
    expect(deepEqual({ a: 1, b: undefined }, { a: 1 })).toBe(true);
    expect(deepEqual([1, 2], [2, 1])).toBe(false);
    expect(deepEqual({ a: 1 }, { a: 2 })).toBe(false);
  });
});

describe('redactTransition', () => {
  it('passes safe events through, dice without the generator state, and the rest as view.patch', () => {
    const s0 = start();
    const t = act(
      s0,
      [
        { type: 'toy.tag', payload: { id: 'a1', key: 'moved', value: true } },
        { type: 'toy.tag', payload: { id: 'a2', key: 'moved', value: true } },
        { type: 'toy.move', payload: { id: 'a2', hex: 'h3' } },
        { type: 'toy.secret', payload: { side: 'A', value: 9 } },
        { type: 'toy.marker', payload: { hex: 'h4', smoke: 2 } },
      ],
      true,
    );
    const forB = checkViewer('B', s0, t);
    const types = forB.map((e) => e.type);
    expect(types).toEqual(['dice.rolled', 'toy.tag', 'toy.marker', 'decision.popped', 'decision.pushed']);
    expect((forB[0]!.payload as { rng?: unknown }).rng).toBeUndefined();
    expect((forB[0]!.payload as { dice: number[] }).dice).toHaveLength(2);
    // The hidden piece's events and A's new secret value change nothing B may see: B is sent nothing for them, so the
    // number of B's events does not count them.
    expect(JSON.stringify(forB)).not.toContain('"a2"');
    expect(JSON.stringify(forB)).not.toContain('"value":9');

    const forA = checkViewer('A', s0, t);
    expect(forA.map((e) => e.type)).toEqual(['dice.rolled', 'toy.tag', 'toy.tag', 'toy.move', 'toy.secret', 'toy.marker', 'decision.popped', 'decision.pushed']);

    const forSpectator = checkViewer(null, s0, t);
    expect(forSpectator.filter((e) => e.type === 'view.patch')).toHaveLength(0);
    expect(forSpectator.map((e) => e.type)).toEqual(types);
  });

  it('shows a secret roll to its side only: everyone else is sent nothing for it, no dice', () => {
    const s0 = start();
    const d = engine.currentDecision(s0)!;
    const t = engine.submit(s0, { type: 'act', side: d.owner, decisionId: d.id, events: [], secretRoll: 'A' } as Action);
    expect(t.events[0]).toMatchObject({ type: 'dice.rolled', payload: { label: 'toy secret', secret: 'A' } });
    const forA = checkViewer('A', s0, t);
    expect(forA[0]).toMatchObject({ type: 'dice.rolled', payload: { label: 'toy secret', secret: 'A', dice: (t.events[0]!.payload as { dice: number[] }).dice } });
    expect((forA[0]!.payload as { rng?: unknown }).rng).toBeUndefined();
    for (const viewer of ['B', null]) {
      const forOther = checkViewer(viewer, s0, t);
      expect(forOther.length).toBe(forA.length - 1);
      expect(forOther.some((e) => e.type === 'view.patch')).toBe(false);
      expect(JSON.stringify(forOther)).not.toContain('toy secret');
      expect(forOther.some((e) => e.type === 'dice.rolled')).toBe(false);
    }
  });

  it('replaces an event with a patch when the viewer cannot see a piece it names, even if it would apply', () => {
    const s0 = start();
    // An event on a visible piece whose payload quotes the hidden piece's id: it would fold cleanly into B's view,
    // but the raw event is still withheld (the patch carries only what B's snapshot shows anyway).
    const t = act(s0, [{ type: 'toy.tag', payload: { id: 'b1', key: 'seen', value: 'a2' } }]);
    const forB = checkViewer('B', s0, t);
    expect(forB[0]!.type).toBe('view.patch');
    expect(checkViewer('A', s0, t)[0]!.type).toBe('toy.tag');
  });

  it('treats an id inside a string built from ids, or named in a text, as a mention; a longer id is not one', () => {
    expect(mentionsAny({ pairs: { 'h1>h2@a2+b1#3': ['b1'] } }, ['a2'])).toBe(true);
    expect(mentionsAny({ label: 'Rally a2' }, ['a2'])).toBe(true);
    expect(mentionsAny({ ids: ['a2.d', 'a20', 'xa2', 'a2:1'] }, ['a2'])).toBe(false);
    expect(idPattern([])).toBeNull();
    expect('a2 and a2.1'.replace(idPattern(['a2', 'a2.1'], 'g')!, '$1?')).toBe('? and ?');
    expect('a2+a2.1>a2'.replace(idPattern(['a2', 'a2.1'], 'g')!, '$1?')).toBe('?+?>?');
  });

  it('withholds an event that names a hidden piece inside a composite key, and shows a roll by one with the counter as "?"', () => {
    const s0 = start();
    const t = act(s0, [{ type: 'toy.tag', payload: { id: 'b1', key: 'firedAt', value: 'a1+a2#1' } }]);
    expect(checkViewer('B', s0, t)[0]!.type).toBe('view.patch');
    expect(checkViewer('A', s0, t)[0]!.type).toBe('toy.tag');
    const d = engine.currentDecision(s0)!;
    const r = engine.submit(s0, { type: 'act', side: d.owner, decisionId: d.id, events: [], rollLabel: 'Rally a2 with a1' } as Action);
    const dice = (r.events[0]!.payload as { dice: number[] }).dice;
    expect(checkViewer('B', s0, r)[0]).toMatchObject({ type: 'dice.rolled', payload: { label: 'Rally ? with a1', dice } });
    expect(checkViewer('A', s0, r)[0]).toMatchObject({ type: 'dice.rolled', payload: { label: 'Rally a2 with a1', dice } });
  });

  it('keeps the fold property over a sequence of transitions for every viewer', () => {
    let state = start();
    const script: GameEvent[][] = [
      [{ type: 'toy.move', payload: { id: 'a1', hex: 'h2' } }],
      [{ type: 'toy.place', payload: { id: 'b2', side: 'B', hex: 'h6', hidden: true } }],
      [{ type: 'toy.tag', payload: { id: 'b2', key: 'cx', value: true } }, { type: 'toy.secret', payload: { side: 'B', value: 3 } }],
      [{ type: 'toy.tag', payload: { id: 'a2', key: 'hidden', value: false } }],
      [{ type: 'toy.marker', payload: { hex: 'h2', smoke: 1 } }],
    ];
    for (const events of script) {
      const t = act(state, events, true);
      for (const viewer of ['A', 'B', null]) checkViewer(viewer, state, t);
      state = t.state;
    }
    // a2 dropped its hidden tag in the fourth step: from then on B sees it (the patch created it in B's view).
    const redactedB = redactFor('B')(state);
    expect(redactedB.pieces['a2']).toBeDefined();
    expect(redactedB.pieces['b2']).toBeDefined();
    expect(redactFor('A')(state).pieces['b2']).toBeUndefined();
  });

  it('a piece placed and then hidden by one action is never glimpsed: the other side gets the dice and one patch to the outcome', () => {
    const s0 = start();
    const t = act(s0, [{ type: 'toy.place', payload: { id: 'a3', side: 'A', hex: 'h9' } }, { type: 'toy.marker', payload: { hex: 'h1', smoke: 1 } }, { type: 'toy.tag', payload: { id: 'a3', key: 'hidden', value: true } }], true);
    const redact = redactFor('B');
    const seen = engine.redactTransition('B', redact, s0, t.events as never);
    const seqs = (t.events as unknown as { seq: number }[]).map((e) => e.seq);
    expect(seen.every((ev, i) => seqs.includes(ev.seq) && (i === 0 || ev.seq > seen[i - 1]!.seq))).toBe(true);
    expect(JSON.stringify(seen)).not.toMatch(/a3|h9/);
    expect(seen[0]).toMatchObject({ type: 'dice.rolled' });
    expect((seen[0]!.payload as { rng?: unknown }).rng).toBeUndefined();
    // The dice, then the outcome as one patch: nothing for the steps in between (the marker placed between the placement and
    // the hiding is in the patch); the action's decision events after it, one by one.
    expect(seen.filter((e) => e.type === 'view.patch')).toHaveLength(1);
    const k = seen.findIndex((e) => e.type === 'view.patch');
    expect(seen.slice(1, k).every((e) => e.type === 'dice.rolled')).toBe(true);
    expect(seen.slice(k + 1).every((e) => e.type.startsWith('decision.'))).toBe(true);
    expect(sameView(engine.applyEvents(redact(s0), seen), redact(t.state))).toBe(true);
    // Its own side sees it all, event by event.
    expect(checkViewer('A', s0, t).map((e) => e.type)).toContain('toy.place');
    // A piece seen where it stood, then hidden, shows nothing new: the stream stays event by event.
    const u = act(s0, [{ type: 'toy.marker', payload: { hex: 'h1', smoke: 1 } }, { type: 'toy.tag', payload: { id: 'a1', key: 'hidden', value: true } }]);
    expect(checkViewer('B', s0, u).map((e) => e.type)).toContain('toy.marker');
  });

  it('a glimpse in one part of a transition hides only that part: the events before and after it reach the viewer one by one', () => {
    const s0 = start();
    const t = act(s0, [
      { type: 'toy.marker', payload: { hex: 'h1', smoke: 1 } },
      { type: 'toy.place', payload: { id: 'a3', side: 'A', hex: 'h9' } },
      { type: 'toy.tag', payload: { id: 'a3', key: 'hidden', value: true } },
      { type: 'toy.marker', payload: { hex: 'h3', smoke: 2 } },
    ], true);
    const redact = redactFor('B');
    const seen = engine.redactTransition('B', redact, s0, t.events as never);
    const seqs = (t.events as unknown as { seq: number }[]).map((e) => e.seq);
    expect(seen.every((ev, i) => seqs.includes(ev.seq) && (i === 0 || ev.seq > seen[i - 1]!.seq))).toBe(true);
    expect(JSON.stringify(seen)).not.toMatch(/a3|h9/);
    // The public event after the glimpse (a weather change after a unit's concealment, say) is its own event, as is the one
    // before it.
    expect(seen.filter((e) => e.type === 'toy.marker').map((e) => (e.payload as { hex: string }).hex)).toEqual(['h1', 'h3']);
    expect(sameView(engine.applyEvents(redact(s0), seen), redact(t.state))).toBe(true);
    // Its own side sees it all, event by event.
    expect(checkViewer('A', s0, t).map((e) => e.type)).toContain('toy.place');
  });

  it('a step beside the glimpse that would reach the viewer only as a patch goes in the outcome too: its order tells nothing (A12.1, A26.15)', () => {
    // Dummies set up one at a time would grow a "?" stack 1, 2, 3 beside a real concealed stack that appears whole; so the
    // folded run takes in every neighbouring step the viewer gets as a patch, and only events he sees as they are stay out.
    const s0 = start();
    const t = act(s0, [
      { type: 'toy.marker', payload: { hex: 'h1', smoke: 1 } },
      { type: 'toy.tag', payload: { id: 'a1', key: 'hidden', value: true } },
      { type: 'toy.place', payload: { id: 'a3', side: 'A', hex: 'h9' } },
      { type: 'toy.tag', payload: { id: 'a3', key: 'hidden', value: true } },
      { type: 'toy.place', payload: { id: 'a4', side: 'A', hex: 'h4', hidden: true } },
      { type: 'toy.tag', payload: { id: 'a4', key: 'hidden', value: false } },
      { type: 'toy.marker', payload: { hex: 'h3', smoke: 2 } },
    ], true);
    const redact = redactFor('B');
    const seen = engine.redactTransition('B', redact, s0, t.events as never);
    expect(JSON.stringify(seen)).not.toMatch(/a3|h9/);
    expect(seen.filter((e) => e.type === 'view.patch')).toHaveLength(1);
    expect(seen.filter((e) => e.type === 'toy.marker').map((e) => (e.payload as { hex: string }).hex)).toEqual(['h1', 'h3']);
    expect(sameView(engine.applyEvents(redact(s0), seen), redact(t.state))).toBe(true);
  });

  it('a stand-in the view builds in passing for a stack already seen there is no glimpse: the other events still reach the viewer one by one', () => {
    // The viewer's redaction draws an enemy piece tagged `veil` as a stand-in only the view has (as a "?" or an uninspected
    // stack is drawn), whose id changes with the tag's value: the stand-in shown between the first and the last view is
    // gone from the last, but stands where the first view already showed that side's piece, so it reveals nothing.
    const veiled = (viewer: string | null) => (state: GameState): GameState => {
      const base = redactFor(viewer)(state);
      const pieces = { ...base.pieces };
      for (const p of Object.values(state.pieces)) {
        const v = p.tags['veil'];
        if (!v || p.side === viewer || !pieces[p.id]) continue;
        delete pieces[p.id];
        const id = `?${String(v)}:${p.side}:${(p.loc as { hex: string }).hex}`;
        pieces[id] = { id, defId: '?', side: p.side, loc: p.loc, tags: {} };
      }
      return { ...base, pieces };
    };
    const s0 = start();
    const t = act(s0, [{ type: 'toy.tag', payload: { id: 'a1', key: 'veil', value: 'x' } }, { type: 'toy.marker', payload: { hex: 'h3', smoke: 1 } }, { type: 'toy.tag', payload: { id: 'a1', key: 'veil', value: 'y' } }]);
    const redact = veiled('B');
    const seen = engine.redactTransition('B', redact, s0, t.events as never);
    expect(seen.map((e) => e.type)).toContain('toy.marker');
    expect(sameView(engine.applyEvents(redact(s0), seen), redact(t.state))).toBe(true);
    // A stand-in somewhere the viewer saw nothing of that side is still a glimpse: only the outcome reaches him.
    const u = act(s0, [{ type: 'toy.place', payload: { id: 'a4', side: 'A', hex: 'h8' } }, { type: 'toy.tag', payload: { id: 'a4', key: 'veil', value: 'x' } }, { type: 'toy.marker', payload: { hex: 'h3', smoke: 1 } }, { type: 'toy.tag', payload: { id: 'a4', key: 'hidden', value: true } }]);
    const seenU = engine.redactTransition('B', redact, s0, u.events as never);
    expect(JSON.stringify(seenU)).not.toMatch(/a4|h8/);
    expect(seenU.map((e) => e.type)).not.toContain('toy.marker');
  });
});
