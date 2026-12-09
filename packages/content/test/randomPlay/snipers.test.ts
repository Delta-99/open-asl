import { describe, expect, it } from 'vitest';
import { SUSPENDED, seedRng, type Action, type Decision, type Engine, type GameEvent, type GameState } from '@asl/engine';
import { czSecretFree, sniperPlaceIllegal, statics } from '@asl/rules';
import { FixtureBuilder, fixtureActions, mulberry, newGame, scenarioById, weightedPicker } from '../../src';
import { turnBoundaryCheck, isCz58Option, isMgOption, isSearchOption, isSpray } from '../randomPlayChecks';
import { slow } from '../../../../testing/slow';

/*
 * Weighted random play of Snipers (ASLRB A14.01-A14.4) on the full ASL test beds, every side with SAN 7: the placement
 * before play, activation, the Sniper dr and its forfeit and repositioning, the Random Location DR (offboard too), the
 * Alternate Target (A14.21) with its comparison and the window to reveal a hidden Fortification, the Location, pick and tie
 * choices, concealed and Dummy targets (A14.23), every result (A14.3), a pinned Sniper and an eliminated one (A14.31, its
 * SAN lowered), and the Sniper Check (A14.4) with both its results.
 *
 * The test beds are T1 (from the start, and from fixtures with Russians on both levels of a house and in hidden
 * Fortifications), T5 (CE crews) and T15 (from fixtures with "?" stacks and Dummy stacks near the Germans). The picks are
 * weighted toward fire and toward answering every Sniper window both ways. The dice are weighted too: an action that rolls
 * is played on a few dice streams and the one that reaches the Sniper paths seen least so far is kept (looking one answer
 * past a Sniper window or choice it leaves, which the next pick then mostly takes). Every stream is one the dice could
 * give, so every game played is a legal one; only how often each path comes up changes.
 *
 * After every action: each legal() choice of a Sniper decision or window validates and is offered to its owner alone; a
 * window closes at once online only when no secret can shape it (the forfeit window alone, A12.1 footnote 18); no Sniper
 * attack is queued but while its Sniper player chooses its target; a Sniper counter is on a hex of the map or removed; and
 * every turn boundary checks out.
 */

const SNIPER_KINDS = new Set(['asl.sniperPlace', 'asl.sniperReposition', 'asl.sniperChoice']);
const SNIPER_WINDOWS = new Set(['sniperForfeit', 'sniperReveal', 'sniperCheck']);
const windowOf = (d: Decision | null | undefined): string | undefined => (d?.kind === 'asl.cz.window' ? (d.data as { window?: string } | undefined)?.window : undefined);

/** The Sniper decision on top, by name (`kind`, `kind:step` or `window:kind`), or null. */
function sniperDecision(d: Decision | null): string | null {
  if (!d) return null;
  if (SNIPER_KINDS.has(d.kind)) return d.kind === 'asl.sniperChoice' ? `step:${(d.data as { step: string }).step}` : d.kind;
  const w = windowOf(d);
  return w && SNIPER_WINDOWS.has(w) ? `window:${w}` : null;
}

/** The Sniper paths an action's events (and the decision it leaves) reach. */
function pathsOf(events: readonly GameEvent[], after: Decision | null): string[] {
  const out: string[] = [];
  for (const e of events) {
    const p = e.payload as Record<string, unknown>;
    switch (e.type) {
      case 'asl.sniper.placed':
        out.push('placed');
        break;
      case 'asl.sniper.activated':
        out.push('activated');
        break;
      case 'asl.sniper.dr':
        out.push(p['effective'] ? 'effective' : 'ineffective');
        break;
      case 'asl.sniper.forfeit':
        out.push('forfeit');
        break;
      case 'asl.sniper.moved':
        if (p['reposition']) out.push('reposition');
        if (p['alternate']) out.push('alternate');
        break;
      case 'asl.sniper.located':
        out.push(p['to'] === null ? 'offboard' : 'located');
        break;
      case 'asl.sniper.compared':
        out.push('compared');
        break;
      case 'asl.sniper.noEligible':
        out.push('noEligible');
        break;
      case 'asl.sniper.declared':
        out.push(p['n'] === 0 ? 'declared:dummy' : 'declared:real');
        break;
      case 'asl.sniper.selection':
        out.push('selection');
        break;
      case 'asl.sniper.tieDr':
        out.push('tieDr');
        break;
      case 'asl.sniper.noTarget':
        out.push('noTarget');
        break;
      case 'asl.sniper.result':
        out.push(`effect:${p['effect']}`);
        break;
      case 'asl.sniper.pinned':
        out.push(`sniperPinned:${p['how']}`);
        break;
      case 'asl.sniper.eliminated':
        out.push(`sniperEliminated:${p['how']}`);
        if ((p['san'] as number) < 2) out.push('sniperRemoved');
        break;
      case 'asl.sniper.pinnedForfeit':
        out.push('pinnedForfeit');
        break;
      case 'asl.sniper.dropped':
        out.push('dropped');
        break;
      case 'asl.sniper.check':
        out.push(`check:${p['result']}`);
        break;
      case 'asl.fort.revealed':
      case 'sk1.fortified.revealed':
        if (p['reason'] === 'sniper') out.push('revealed');
        break;
    }
  }
  const d = sniperDecision(after);
  if (d) out.push(d);
  return out;
}

/**
 * T15 with the Russian OB "?" near the German setup area (A12.11, A12.12): a 4-4-7 beneath a "?" with two Dummies over it in
 * the P4 orchard and another in the P5 building, and a Dummy stack of two in the P2 building, so Sniper attacks find
 * concealed units, a stack's combined Dummies (Q&A [K33] to A.9, A14.23 & E1.4) and a Dummy stack (A14.23).
 */
function dummyStacks(f: FixtureBuilder) {
  const [a, b] = [f.unit('ru', 'ru.447', 3), f.unit('ru', 'ru.447', 4)];
  f.setup('ru', { [a]: 'uP4', [b]: 'uP5' }, {}, { concealed: [a, b], dummies: { uP2: 2, uP4: 2, uP5: 2 } });
  f.setup('ge', {});
}

/** Plays one game, counting the Sniper paths reached in `seen`. */
function playSnipers(id: string, seed: number, maxSteps: number, seen: Record<string, number>, start?: string | ((f: FixtureBuilder) => void), streams = 8) {
  const scenario = scenarioById(id)!;
  const { engine, state: fresh } = newGame(scenario, typeof start === 'string' ? 'fixture-test' : `snipers-${id}-${seed}`, { los: 'grid' });
  let s0 = fresh;
  if (typeof start === 'string') {
    for (const a of fixtureActions(engine, fresh, start)) s0 = engine.submit(s0, a).state;
    s0 = { ...s0, rng: seedRng(`snipers-${id}-${start}-${seed}`) };
  } else if (start) {
    const f = new FixtureBuilder(engine, fresh);
    start(f);
    s0 = f.state;
  }
  const rand = mulberry(seed);
  const check = turnBoundaryCheck(`${id} seed ${seed}`);
  const bump = (k: string) => (seen[k] = (seen[k] ?? 0) + 1);
  const pick = weightedPicker((a, legal, state) => {
    if (isSearchOption(a) || isSpray(a) || isMgOption(a) || isCz58Option(a) || a.type === 'fire.opportunity' || a.type === 'rout.volBreak') return 0;
    if (a.type === 'cz.window') {
      const d = engine.currentDecision(state);
      const w = windowOf(d);
      const c = a['choice'] as { yes?: boolean; units?: string[]; forts?: string[] };
      // A Sniper Check is made more often than not, by every unit or a few (A14.4); the other windows both ways alike.
      if (w === 'sniperCheck') return c.units?.length ? 4 : 1;
      return 1;
    }
    if (a.type === 'sniper.choose') return 1;
    if (/^(fire|defFire|ordnance|vmove\.bff)$/.test(a.type)) return 10;
    if (a.type === 'vmove.ce') return 6;
    if (a.type === 'endPhase') return 1;
    if (a.type === 'move.step') return 3;
    return 2;
  });
  const score = (events: readonly GameEvent[], after: Decision | null) => pathsOf(events, after).reduce((s, k) => s + 1 / (1 + (seen[k] ?? 0)), 0);
  type Tr = { state: GameState; events: GameEvent[] };
  /**
   * How far a transition reaches: its own paths, and when it leaves a Sniper window or choice, the best of its answers,
   * which it remembers so the next pick can take it.
   */
  const reach = (t: Tr): { s: number; answer?: Action } => {
    const s = score(t.events, engine.currentDecision(t.state) ?? null);
    const w = engine.currentDecision(t.state);
    if (!w || !(SNIPER_WINDOWS.has(windowOf(w) ?? '') || w.kind === 'asl.sniperChoice')) return { s };
    let best = -1;
    let answer: Action | undefined;
    for (const a of engine.legalActions(t.state, w.owner).slice(0, 6)) {
      const n = engine.submit(t.state, a);
      const v = score(n.events, engine.currentDecision(n.state) ?? null);
      if (v > best) [best, answer] = [v, a];
    }
    return { s: s + Math.max(0, best), answer };
  };
  let planned: Action | undefined;
  let state = s0;
  let steps = 0;
  while (!state.result && steps++ < maxSteps) {
    const d = engine.currentDecision(state);
    if (!d) throw new Error(`${id} ${seed}: no decision at seq ${state.seq}`);
    const legal = engine.legalActions(state, d.owner);
    if (legal.length === 0) throw new Error(`${id} ${seed}: no legal actions for ${d.kind} (${d.owner}) in ${state.phase}`);
    // A12.1 footnote 18 and the online wait: only the forfeit window may close at once, since no secret shapes it.
    expect(czSecretFree(d), `${id} ${seed} ${d.kind} ${windowOf(d) ?? ''}`).toBe(windowOf(d) === 'sniperForfeit');
    if (windowOf(d) === 'sniperForfeit') bump('secretFree');
    const name = sniperDecision(d);
    if (name) {
      for (const a of legal) expect(engine.validate(state, a), `${id} ${seed} ${name} ${JSON.stringify(a)}`).toBeNull();
      expect(engine.legalActions(state, d.owner === 'ge' ? 'ru' : 'ge').filter((a: Action) => a.decisionId === d.id)).toEqual([]);
    }
    const action = planned && planned.decisionId === d.id && rand() < 0.8 ? planned : pick(legal, state, engine, rand);
    planned = undefined;
    let t: Tr = engine.submit(state, action);
    // The dice weighted: a new resolution (not the answer to a suspended one, whose dice are fixed) that rolled is tried on
    // other dice streams too, and the one reaching the least-seen Sniper paths is kept.
    if (!d.data?.[SUSPENDED] && t.events.some((e) => e.type === 'dice.rolled')) {
      let best = reach(t);
      for (let k = 1; k < streams; k++) {
        const alt = engine.submit({ ...state, rng: seedRng(`snipers-${id}-${seed}-${steps}-${k}`) }, action);
        const r = reach(alt);
        if (r.s > best.s) [best, t] = [r, alt];
      }
      planned = best.answer;
    } else planned = reach(t).answer;
    state = t.state;
    for (const k of pathsOf(t.events, engine.currentDecision(state) ?? null)) bump(k);
    check(state, t.events);
    for (const e of t.events) {
      if (e.type === 'asl.sniper.moved' && (e.payload as { reposition?: boolean }).reposition)
        // A14.2 "within the same placement requirements": the new hex is one placement allows.
        expect(sniperPlaceIllegal(engine.env(state), (e.payload as { side: string }).side, (e.payload as { to: string }).to)).toBeNull();
    }
    // Every Sniper attack called for is made by the end of the action that called it (A14.1), but while its Sniper player
    // chooses its target, or a window or the repositioning of the attack being made is open (the record's `awaiting`): the
    // queue waits for them.
    const rec = state.ext['asl.sniper'] as { pending?: unknown[]; current?: unknown; awaiting?: unknown; sides?: Record<string, { hex: string | null }> } | undefined;
    const top = engine.currentDecision(state);
    if (rec?.awaiting) expect(top?.kind === 'asl.sniperReposition' || SNIPER_WINDOWS.has(windowOf(top) ?? ''), `${id} ${seed}: awaiting with ${top?.kind}`).toBe(true);
    else if (!rec?.current) expect(rec?.pending).toBeUndefined();
    else if (top?.kind === 'asl.cz.window') expect(state.decisions.some((x) => x.kind === 'asl.sniperChoice')).toBe(true);
    else expect(top?.kind).toBe('asl.sniperChoice');
    // A Sniper counter is on a hex of the map, or removed (A14.1, A14.2).
    const map = statics(engine.env(state)).map;
    for (const [side, r] of Object.entries(rec?.sides ?? {})) if (r.hex !== null) expect(map.hex(r.hex), `${id} ${seed}: the ${side} Sniper counter off the map at ${r.hex}`).toBeTruthy();
  }
  bump('games');
  return { state, steps };
}

describe('Snipers in weighted random play (ASLRB A14)', () => {
  it('the test beds reach every Sniper path, and every choice offered is one the rules accept', () => {
    const seen: Record<string, number> = {};
    const runs: [string, number, number, (string | ((f: FixtureBuilder) => void))?][] = [
      ['asl-testbed-concealment', 5, 800, dummyStacks],
      ['asl-testbed', 1, 1500],
      ['asl-testbed', 2, 1000, 'two-story-house'],
      ['asl-testbed', 3, 1000, 'fort-placed'],
      ['asl-testbed-concealment', 4, 800, dummyStacks],
      ['asl-testbed-vehicles', 6, 800],
      ['asl-testbed', 7, 1000, 'two-story-house'],
      ['asl-testbed-concealment', 8, 800, 'cz-checks'],
      ['asl-testbed-concealment', 9, 800, dummyStacks],
    ];
    for (const [id, seed, steps, start] of runs) {
      const r = playSnipers(id, seed, steps, seen, start);
      expect(r.state.result, `${id} seed ${seed} reached no result in ${r.steps} steps`).not.toBeNull();
    }
    const n = (k: string) => seen[k] ?? 0;
    for (const k of [
      // Placement, activation, the dr, the forfeit and the repositioning (A14.1, A14.2).
      'placed', 'asl.sniperPlace', 'activated', 'effective', 'ineffective', 'window:sniperForfeit', 'forfeit', 'asl.sniperReposition', 'reposition',
      // The Random Location DR, off the map too, and the Alternate Target with its comparison and reveal (A14.2, A14.21).
      'located', 'offboard', 'alternate', 'compared', 'window:sniperReveal', 'revealed', 'step:hex',
      // The Location, the pick, Random Selection and its ties (A14.2).
      'step:location', 'step:pick', 'selection', 'step:tie', 'tieDr',
      // Concealed and Dummy targets (A14.23).
      'declared:real', 'declared:dummy',
      // Every result (A14.3). A stack's combined Dummies chosen (Q&A [K33] to A.9, A14.23 & E1.4) is too rare here to
      // count on; sniperTarget.test.ts and its twin cover it.
      'effect:eliminated', 'effect:wounded', 'effect:broken', 'effect:reduced', 'effect:pinned', 'effect:none', 'effect:stun', 'effect:STUN', 'effect:dummy', 'effect:unseen',
      // The enemy Sniper pinned and eliminated, its SAN lowered, by an attack and by a Check; a pinned Sniper's later 7 (A14.31, A14.4).
      'sniperPinned:attack', 'sniperEliminated:attack', 'pinnedForfeit',
      'window:sniperCheck', 'check:eliminated', 'check:pinned', 'sniperEliminated:check', 'sniperPinned:check',
    ])
      expect(n(k), k).toBeGreaterThan(0);
    // Every Sniper dr is made for an attack called for, but one dropped with its removed Sniper (A14.1), or left by a game's end.
    expect(n('effective') + n('ineffective') + n('dropped')).toBeLessThanOrEqual(n('activated'));
    // Each forfeit repositions the counter (A14.2); each forfeit window was one that may close at once online, and no other.
    expect(n('reposition')).toBe(n('forfeit'));
    expect(n('secretFree')).toBe(n('window:sniperForfeit'));
  }, slow(300_000));
});
