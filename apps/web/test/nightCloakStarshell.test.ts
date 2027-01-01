import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, HexId } from '@asl/engine';
import { ASL_TESTBED_NIGHT_SNOW_SCENARIO, mulberry, playRandom, weightedPicker } from '@asl/content';
import { CLOAKED, CLOAK_COMBINE_ACTION, CLOAK_SPLIT_ACTION, STARSHELL_ACTION, UNCLOAK_ACTION, cloakLocs, cloaksAt, hexOfLoc } from '@asl/rules';
import { starshellItems, uncloakItems } from '../src/fx/oba/obaWheel';
import { extraPickPrompt, extraPickStep, irMethodsAt } from '../src/fx/oba/irPick';
import type { WheelItem } from '../src/board/ActionWheel';

/*
 * Night on the wheel (ASLRB E1.422, E1.92-E1.922): "Remove Cloaking" on a hex holding the side's Cloaking counter, and "Fire a
 * Starshell…" on a hex holding a leader or MMC that may fire one, its hex then its method picked on the map; greyed with the
 * rules' reason once the hex has made its attempt this phase. Positions come from the night test bed in random play.
 */

const flat = (items: WheelItem[]): [string, boolean, string][] => items.flatMap((i) => (i.kind === 'group' ? flat(i.children) : [[i.label, i.kind === 'action' && !!i.disabled, i.hint ?? ''] as [string, boolean, string]]));

/** The first position of TB34 where `want` holds for the side to act. */
function find(want: (engine: Engine, s: GameState, legal: Action[]) => boolean): { engine: Engine; state: GameState } {
  let hit: { engine: Engine; state: GameState } | null = null;
  const pick = weightedPicker((a, legal, state, engine) => {
    if (!hit && want(engine, state, legal)) hit = { engine, state };
    if (a.type === STARSHELL_ACTION || a.type === UNCLOAK_ACTION) return 0;
    return a.type.startsWith('move.') ? 20 : 1;
  });
  for (const seed of [11, 12, 13, 14]) {
    playRandom(ASL_TESTBED_NIGHT_SNOW_SCENARIO, `wheel-${seed}`, { rand: mulberry(seed), maxSteps: 3000, pick });
    if (hit) return hit;
  }
  throw new Error('no such position');
}

describe('Night wheel entries (ASLRB E1.4, E1.92)', () => {
  it('Remove Cloaking on the Cloaking counter\'s hex, for its owner only', () => {
    const { engine, state } = find((_e, s, legal) => s.phase === 'PFPh' && legal.some((a) => a.type === UNCLOAK_ACTION));
    const env = engine.env(state);
    const loc = cloakLocs(env, 'ge')[0]!;
    const items = flat(uncloakItems(env, 'ge', hexOfLoc(loc), () => {})).filter((i) => i[0].startsWith('Remove'));
    expect(items).toHaveLength(1);
    expect(items[0]![0]).toBe('Remove Cloaking');
    expect(items[0]![1]).toBe(false);
    expect(items[0]![2]).toMatch(/E1\.422/);
    expect(uncloakItems(env, 'ru', hexOfLoc(loc), () => {})).toEqual([]);
  });
  it('Break … out for each unit of a Cloaking counter of two or more, and Combine where two share a Location (E1.422)', () => {
    const { engine, state } = find((_e, _s, legal) => legal.some((a) => a.type === CLOAK_SPLIT_ACTION));
    const env = engine.env(state);
    const loc = cloakLocs(env, 'ge').find((l) => cloaksAt(env, l, 'ge').some((c) => c.units.length > 1))!;
    const c = cloaksAt(env, loc, 'ge').find((x) => x.units.length > 1)!;
    const ran: Omit<Action, 'side' | 'decisionId'>[] = [];
    const items = flat(uncloakItems(env, 'ge', hexOfLoc(loc), (a) => ran.push(a)));
    expect(items.filter((i) => i[0].startsWith('Break ')).length).toBe(c.units.length);
    expect(items.some((i) => i[0] === 'Combine Cloaking counters')).toBe(false);
    // A second Cloaking counter in the Location: one unit re-keyed (as two counters meeting there).
    const u = c.units[0]!;
    const two = { ...state, pieces: { ...state.pieces, [u.id]: { ...u, tags: { ...u.tags, [CLOAKED]: 'other' } } } };
    const items2 = flat(uncloakItems(engine.env(two), 'ge', hexOfLoc(loc), (a) => ran.push(a)));
    expect(items2.filter((i) => i[0].startsWith('Remove Cloaking counter')).length).toBe(2);
    expect(items2.find((i) => i[0] === 'Combine Cloaking counters')?.[1]).toBe(false);
    const legal = engine.legalActions(two, 'ge');
    expect(legal.some((a) => a.type === CLOAK_COMBINE_ACTION && a['loc'] === loc)).toBe(true);
  });
  it('Fire a Starshell…: the pick offers the methods the rules allow, then greyed once the hex has tried', () => {
    const { engine, state } = find((_e, s, legal) => (s.phase === 'PFPh' || s.phase === 'DFPh') && legal.some((a) => a.type === STARSHELL_ACTION));
    const env = engine.env(state);
    const d = engine.currentDecision(state)!;
    const a = engine.legalActions(state, d.owner).find((x) => x.type === STARSHELL_ACTION)!;
    const unit = String(a['unit']);
    const hex = (state.pieces[unit]!.loc as { hex: HexId }).hex;
    const picks: unknown[] = [];
    const items = flat(starshellItems(env, d.owner, hex, d.kind, (p) => picks.push(p)));
    expect(items).toHaveLength(1);
    expect(items[0]![0]).toMatch(/^Fire a Starshell \(.*\)…$/);
    expect(items[0]![1]).toBe(false);
    const pick = { battery: unit, mode: 'starshell' as const };
    expect(extraPickPrompt(env, pick).title).toMatch(/Starshell/);
    // Method 1 always starts in the firer's own hex.
    expect(irMethodsAt(env, pick, hex)).toContain(1);
    const step = extraPickStep(env, pick, hex);
    expect(step.submit ?? step.next).toBeTruthy();
    const after = engine.submit(state, { ...a, side: d.owner, decisionId: d.id } as Action).state;
    const again = flat(starshellItems(engine.env(after), d.owner, hex, engine.currentDecision(after)?.kind ?? d.kind, () => {}));
    expect(again).toHaveLength(1);
    expect(again[0]![1]).toBe(true);
    expect(again[0]![2]).toMatch(/E1\.92/);
  });
});
