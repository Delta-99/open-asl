import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { ASL_TESTBED_SCENARIO, FixtureBuilder, TESTBED_FORTIFIED, newGame } from '@asl/content';
import { CZ_SIDE_KEY, CZ_WINDOW, SNIPER_CHOICE_DECISION, SNIPER_PLACE_DECISION, SNIPER_REPOSITION_DECISION, czStandingChoice, redactState, sniperPlacement, statics } from '@asl/rules';
import type { Decision } from '@asl/engine';
import { czAlwaysAsks, czPromptChoices, czWindowTitle } from '../src/game/czWindowsModel';
import { sanShown, sanTitle, sniperChoiceUi, sniperCounters, sniperPlaceUi } from '../src/game/sniper';
import { describeEvents } from '../src/game/describe';

/*
 * The Sniper counter's placement before play (ASLRB A14.2) as each seat sees it on the full ASL test bed, its counters on
 * the board, the HUD's SAN and the log line.
 */
function load() {
  const g = newGame(ASL_TESTBED_SCENARIO, 'sniper-place');
  const f = new FixtureBuilder(g.engine, g.state);
  f.holdSnipers = true;
  f.fortify(TESTBED_FORTIFIED);
  f.setup('ru', {});
  f.setup('ge', {});
  return { g, f };
}
const seat = (g: ReturnType<typeof newGame>, s: GameState, viewer: string | null) => g.engine.env(redactState(g.engine, s, viewer));

describe('Sniper placement (A14.2) in the client', () => {
  it('the DEFENDER places first: his lit hexes are the engine\'s, from his own view; the other seat is told who is placing', () => {
    const { g, f } = load();
    const d = g.engine.currentDecision(f.state)!;
    expect([d.kind, d.owner]).toEqual([SNIPER_PLACE_DECISION, 'ru']);
    const ru = sniperPlaceUi(seat(g, f.state, 'ru'), d, 'ru', null, null)!;
    expect(ru.mine).toBe(true);
    expect(ru.lit).toEqual(sniperPlacement(g.engine.env(f.state), 'ru').hexes);
    expect(ru.lit.length).toBeGreaterThan(0);
    expect(ru.confirm).toBeNull();
    expect(ru.note).toMatch(/^Place your Sniper counter in a green hex, (an unoccupied hex within six hexes of \d+ enemy-occupied hex(es)?(, the most any hex has)?|any unoccupied hex, as no enemy unit is on the map) \(ASLRB A14\.2\)\. Pick one, then press ✓ PLACE SNIPER\.$/);
    // One rule cite, after the rule, with no brackets run together.
    expect(ru.note).not.toMatch(/\)\(/);
    expect(ru.note.match(/ASLRB/g)).toHaveLength(1);
    const ge = sniperPlaceUi(seat(g, f.state, 'ge'), d, 'ge', null, null)!;
    expect(ge).toMatchObject({ mine: false, lit: [], confirm: null });
    expect(ge.note).toMatch(/^Russian is placing the Sniper counter/);
    // A spectator is told the same.
    expect(sniperPlaceUi(seat(g, f.state, null), d, null, null, null)!.note).toBe(ge.note);
  });

  it('pointing at a lit hex shows its reach (the enemy-occupied hexes within six, the edge six hexes out); a chosen hex gets the handle', () => {
    const { g, f } = load();
    const d = g.engine.currentDecision(f.state)!;
    const env = seat(g, f.state, 'ru');
    const map = statics(env).map;
    const ui0 = sniperPlaceUi(env, d, 'ru', null, null)!;
    const hex = ui0.lit[0]!;
    const hover = sniperPlaceUi(env, d, 'ru', null, hex)!;
    expect(hover.focus).toBe(hex);
    expect(hover.reach.length).toBeGreaterThanOrEqual(hover.need);
    for (const h of hover.reach) expect(map.distance(hex, h)).toBeLessThanOrEqual(6);
    for (const h of hover.edge) expect(map.distance(hex, h)).toBe(6);
    expect(hover.confirm).toBeNull();
    const chosen = sniperPlaceUi(env, d, 'ru', hex, null, (h) => h.slice(1))!;
    expect(chosen.confirm).toEqual({ hex, hint: expect.stringMatching(new RegExp(`^Place the Sniper counter in ${hex.slice(1)}: within six hexes of \\d+ enemy-occupied hex(es)? \\(ASLRB A14\\.2\\)$`)) });
    // A hex that is not lit is neither the focus nor chosen.
    const unlit = [...map.hexes()].map((h) => h.id).find((h) => !ui0.lit.includes(h))!;
    expect(sniperPlaceUi(env, d, 'ru', unlit, unlit)).toMatchObject({ focus: null, confirm: null });
  });

  it('placed: both counters on the board with their army\'s VASL art, a log line each; the HUD shows the SAN', () => {
    const { g, f } = load();
    const before = f.events.length;
    const ruHex = sniperPlaceUi(seat(g, f.state, 'ru'), g.engine.currentDecision(f.state), 'ru', null, null)!.lit[0]!;
    f.act({ type: 'sniper.place', hex: ruHex });
    // The German's own placement; then play begins.
    const geHex = sniperPlaceUi(seat(g, f.state, 'ge'), g.engine.currentDecision(f.state), 'ge', null, null)!.lit[0]!;
    f.act({ type: 'sniper.place', hex: geHex });
    expect(f.state.phase).toBe('RPh');
    const sides = ASL_TESTBED_SCENARIO.sides;
    for (const viewer of ['ru', 'ge', null]) {
      expect(sniperCounters(redactState(g.engine, f.state, viewer), sides)).toEqual([
        { side: 'ge', hex: geHex, art: 'sniper-ge', pinned: false },
        { side: 'ru', hex: ruHex, art: 'sniper-ru', pinned: false },
      ]);
    }
    const lines = describeEvents(g.engine.env(f.state), f.events.slice(before).map((e, k) => ({ ...e, seq: k })) as never).map((l) => l.text);
    expect(lines).toContain(`Russian Sniper counter placed in ${ruHex.slice(1)} (SAN 7, A14.2)`);
    expect(lines).toContain(`German Sniper counter placed in ${geHex.slice(1)} (SAN 7, A14.2)`);
    expect(sanShown(g.engine.env(f.state), 'ru')).toEqual({ printed: 7, now: 7, sniper: true });
  });

  it('the SAN tooltip: none in the Starter Kit, the current SAN in full ASL, a reduced one beside the card\'s', () => {
    expect(sanTitle(undefined, undefined, false)).toMatch(/Starter Kit has no snipers/);
    expect(sanTitle(7, 7, true)).toMatch(/^Sniper Activation Number 7: .*\(ASLRB A14\.1\)$/);
    expect(sanTitle(7, 7, true)).not.toMatch(/not in play/);
    expect(sanTitle(7, 6, true)).toMatch(/^Sniper Activation Number 6; 7 on the card, now 6 \(ASLRB A14\.4\)/);
    expect(sanTitle(1, 1, true)).toMatch(/below 2, so this side has no Sniper/);
  });
});

describe('the Sniper dr, the forfeit and the repositioning (A14.1, A14.2) in the client', () => {
  function placed() {
    const { g, f } = load();
    f.placeSnipers();
    return { g, f };
  }
  const forfeitWindow = (loc: string): Decision => ({ id: 'dw', kind: CZ_WINDOW, owner: 'ru', deadlineClass: 'window', data: { window: 'sniperForfeit', loc, fallback: { yes: false } } });

  it('the forfeit window: two handles on the Sniper counter, ATTACK and FORFEIT; its standing order attacks', () => {
    const { g, f } = placed();
    const hex = (f.state.ext['asl.sniper'] as { sides: Record<string, { hex: string }> }).sides['ru']!.hex;
    const d = forfeitWindow(hex);
    const c = czPromptChoices(g.engine.env(f.state), d, null);
    expect(c.map((x) => [x.hex, x.tag, x.choice])).toEqual([
      [hex, 'ATTACK', { yes: false }],
      [hex, 'FORFEIT · MOVE THE SNIPER', { yes: true }],
    ]);
    expect(c[1]!.hint).toMatch(/within the same placement requirements \(A14\.2\)/);
    expect(czWindowTitle(d)).toMatch(/^Your Sniper dr is effective/);
    expect(czWindowTitle(d, true)).toMatch(/^The enemy Sniper dr is effective/);
    expect(czStandingChoice(d, undefined, () => [])).toEqual({ yes: false });
    expect(czStandingChoice(d, { orders: { [CZ_SIDE_KEY]: { sniperForfeit: true } } }, () => [])).toEqual({ yes: true });
  });

  it('the repositioning: the Sniper player\'s lit hexes are the placement\'s now, his handle moves the counter; the other seat is told', () => {
    const { g, f } = placed();
    const d: Decision = { id: 'dr', kind: SNIPER_REPOSITION_DECISION, owner: 'ru', deadlineClass: 'turn', data: { dr: 1 } };
    const ru = sniperPlaceUi(seat(g, f.state, 'ru'), d, 'ru', null, null)!;
    expect(ru).toMatchObject({ mine: true, action: 'sniper.reposition' });
    expect(ru.lit).toEqual(sniperPlacement(g.engine.env(f.state), 'ru').hexes);
    expect(ru.note).toMatch(/^Your effective Sniper dr is forfeited: move your Sniper counter to a green hex/);
    const chosen = sniperPlaceUi(seat(g, f.state, 'ru'), d, 'ru', ru.lit[0]!, null, (h) => h.slice(1))!;
    expect(chosen.confirm!.hint).toMatch(new RegExp(`^Move the Sniper counter to ${ru.lit[0]!.slice(1)}: `));
    const ge = sniperPlaceUi(seat(g, f.state, 'ge'), d, 'ge', null, null)!;
    expect(ge).toMatchObject({ mine: false, action: 'sniper.reposition', lit: [] });
    expect(ge.note).toMatch(/^Russian forfeited an effective Sniper dr and is repositioning the Sniper counter/);
  });

  it('the log: the SAN, the dr, a forfeit and the move, the Random Location DR, the target and its result', () => {
    const { g } = placed();
    const env = g.engine.env(g.state);
    const ev = [
      { type: 'asl.sniper.activated', payload: { side: 'ru', by: 'ge', total: 7 } },
      { type: 'asl.sniper.dr', payload: { side: 'ru', dr: 4, effective: false } },
      { type: 'asl.sniper.dr', payload: { side: 'ru', dr: 1, effective: true } },
      { type: 'asl.sniper.forfeit', payload: { side: 'ru', dr: 1 } },
      { type: 'asl.sniper.moved', payload: { side: 'ru', from: 'uK8', to: 'uL8', reposition: true } },
      { type: 'asl.sniper.located', payload: { side: 'ge', from: 'uK8', dr: [3, 1], hexside: 1, hexes: 3, to: 'uK5' } },
      { type: 'asl.sniper.located', payload: { side: 'ge', from: 'uK8', dr: [6, 6], hexside: 6, hexes: 6, to: null } },
      { type: 'asl.sniper.moved', payload: { side: 'ge', from: 'uK5', to: 'uK4', alternate: true } },
      { type: 'asl.sniper.noEligible', payload: { side: 'ge', loc: 'uK3' } },
      { type: 'asl.sniper.compared', payload: { side: 'ge', hexes: ['uK4', 'uL4'], tem: { uK4: 0, uL4: 1 }, lowest: ['uK4'] } },
      { type: 'asl.sniper.declared', payload: { side: 'ge', loc: 'uK4', n: 2 } },
      { type: 'asl.sniper.declared', payload: { side: 'ge', loc: 'uK4', n: 0 } },
      { type: 'asl.sniper.selection', payload: { side: 'ge', loc: 'uK4', rolls: [{ target: 'cz:1', dr: 5 }, { target: 'cz:2', dr: 5 }], chosen: ['cz:1', 'cz:2'] } },
      { type: 'asl.sniper.target', payload: { side: 'ge', loc: 'uK4', targets: ['cz:2', 'cz:1'] } },
      { type: 'asl.sniper.tieDr', payload: { side: 'ge', target: 'cz:1', dr: 4, effective: false } },
      { type: 'asl.sniper.result', payload: { side: 'ge', dr: 2, loc: 'uK4', target: 'cz:2', effect: 'unseen' } },
      { type: 'asl.sniper.noTarget', payload: { side: 'ge', hex: 'uK5' } },
      // An attack on the counter records its elimination or pin before the attack's result (A14.31, A14.4).
      { type: 'asl.sniper.eliminated', payload: { side: 'ru', by: 'ge', how: 'attack', san: 6 } },
      { type: 'asl.sniper.result', payload: { side: 'ge', dr: 1, loc: 'uK4', target: 'sniper', effect: 'eliminated' } },
      { type: 'asl.sniper.eliminated', payload: { side: 'ru', by: 'ge', how: 'check', san: 1 } },
      { type: 'asl.sniper.pinned', payload: { side: 'ru', by: 'ge', how: 'attack' } },
      { type: 'asl.sniper.result', payload: { side: 'ge', dr: 2, loc: 'uK4', target: 'sniper', effect: 'pinned' } },
      { type: 'asl.sniper.pinnedForfeit', payload: { side: 'ru', by: 'ge', total: 7 } },
      { type: 'asl.sniper.unpinned', payload: { side: 'ru' } },
      { type: 'asl.sniper.result', payload: { side: 'ge', dr: 1, loc: 'uK4', target: 'cz', effect: 'dummy' } },
      { type: 'asl.sniper.dropped', payload: { side: 'ru', by: 'ge', total: 7 } },
    ].map((e, k) => ({ ...e, seq: k }));
    expect(describeEvents(env, ev as never).map((l) => l.text)).toEqual([
      'SAN 7: a Russian Sniper attack is called for (A14.1)',
      'Russian Sniper dr 4: no effect (A14.2)',
      'Russian Sniper dr 1: effective (A14.2)',
      'Russian Sniper forfeits the dr 1 attack to reposition (A14.2)',
      'Russian Sniper counter repositioned from K8 to L8 (A14.2)',
      'German Sniper Random Location DR 1 (coloured: hexside 1) + 3 (white: 3 hexes) from K8 → K5 (A14.2, C1.31)',
      'German Sniper Random Location DR 6 (coloured: hexside 6) + 6 (white: 6 hexes) from K8 → off the map: no target there (A14.2, C1.31)',
      'German Sniper counter moved on to the closest hex with a target from K5 to K4 (A14.21)',
      '  The "?" stack in K3 holds no eligible Sniper target (A14.22, A14.23)',
      '  Equidistant hexes, lowest in-hex TEM/SMOKE DRM: K4 +0, L4 +1 → K4 (A14.21)',
      '  The "?" stack in K4 holds 2 eligible targets (A14.23)',
      '  The "?" stack in K4 holds no unit: a Dummy stack, eliminated (A14.23)',
      '  Random Selection: concealed unit 1 5, concealed unit 2 5 → concealed unit 1 and concealed unit 2 (A.9, A14.2)',
      'German Sniper attacks concealed unit 2, then concealed unit 1 in K4 (the others each with a new Sniper dr) (A14.2)',
      '  New Sniper dr 4 vs concealed unit 1: no effect (A14.2)',
      'German Sniper attack (dr 2) on concealed unit 2 in K4: no visible effect: it keeps its "?" (A14.3, A12.121)',
      'German Sniper finds no eligible target on the map (A14.21)',
      'German Sniper attack (dr 1) on the Russian Sniper in K4: eliminated (A14.3)',
      '  Russian Sniper eliminated by the German Sniper: SAN now 6 (A14.4)',
      'Russian Sniper eliminated by the German Sniper Check: SAN now 1, the counter is removed: no further Sniper attacks (A14.4, A14.1)',
      'German Sniper attack (dr 2) on the Russian Sniper in K4: pinned (A14.3)',
      '  Russian Sniper pinned by the German Sniper (A14.31): no further attack or repositioning this Player Turn',
      'SAN 7: the Russian Sniper is pinned and forfeits the attack (A14.31)',
      'Russian Sniper is no longer pinned (A14.31)',
      'German Sniper attack (dr 1) on the "?" stack in K4: a Dummy stack, eliminated (A14.3)',
      'SAN 7: the Russian Sniper counter is removed, so the attack called for is not made (A14.1)',
    ]);
  });

  it('the target choices: the Sniper player\'s handles at the target hex, or the tied hexes lit; the other seat a note', () => {
    const { g, f } = placed();
    const ge = Object.values(f.state.pieces).filter((p) => p.side === 'ge' && p.loc.kind === 'hex').map((p) => p.id).slice(0, 1);
    const with_ = (current: Record<string, unknown>): GameState => {
      const rec = f.state.ext['asl.sniper'] as Record<string, unknown>;
      return { ...f.state, ext: { ...f.state.ext, 'asl.sniper': { ...rec, current } } };
    };
    const d = (data: Record<string, unknown>): Decision => ({ id: 'dc', kind: SNIPER_CHOICE_DECISION, owner: 'ru', deadlineClass: 'turn', data });
    // A tie: a handle per tied target, at the target hex.
    const tie = { side: 'ru', dr: 1, hex: 'uK4', step: 'tie', choices: [ge[0], 'cz:1'], loc: 'uK4' };
    const s1 = with_(tie);
    const mine = sniperChoiceUi(g.engine.env(s1), d(tie), 'ru', (h) => h.slice(1))!;
    expect(mine.handles.map((h) => [h.hex, h.choice])).toEqual([['uK4', ge[0]], ['uK4', 'cz:1']]);
    expect(mine.handles[1]!.tag).toBe('CONCEALED UNIT 1');
    expect(mine.note).toMatch(/takes the Sniper dr; each other gets a new Sniper dr \(ASLRB A14\.2\)/);
    const theirs = sniperChoiceUi(g.engine.env(s1), d(tie), 'ge')!;
    expect(theirs).toMatchObject({ mine: false, handles: [], lit: [] });
    expect(theirs.note).toMatch(/^The Russian Sniper chooses/);
    // The pick before Random Selection; the Location.
    const pick = { side: 'ru', dr: 1, hex: 'uK4', step: 'pick', choices: ['sniper', 'random'], loc: 'uK4' };
    expect(sniperChoiceUi(g.engine.env(with_(pick)), d(pick), 'ru')!.handles.map((h) => h.tag)).toEqual(['THE GERMAN SNIPER', 'RANDOM SELECTION']);
    const loc = { side: 'ru', dr: 1, hex: 'uK4', step: 'location', choices: ['uK4', 'uK4:1'] };
    expect(sniperChoiceUi(g.engine.env(with_(loc)), d(loc), 'ru')!.handles.map((h) => h.tag)).toEqual(['GROUND', 'LEVEL 1']);
    // Equidistant hexes.
    const hex = { side: 'ru', dr: 1, hex: 'uK5', step: 'hex', choices: ['uK4', 'uL4'], lowest: ['uK4', 'uL4'] };
    // Lit, and a handle in each, drawn over its counters (a busy hex is found).
    const hexUi = sniperChoiceUi(g.engine.env(with_(hex)), d(hex), 'ru', (h) => h.slice(1))!;
    expect(hexUi.lit).toEqual(['uK4', 'uL4']);
    expect(hexUi.handles.map((h) => [h.hex, h.choice, h.tag])).toEqual([['uK4', 'uK4', 'ATTACK'], ['uL4', 'uL4', 'ATTACK']]);
    expect(hexUi.handles[0]!.hint).toBe('The Sniper attacks K4: equidistant, with the lowest TEM (ASLRB A14.21)');
  });

  it('the reveal window: a toggle on each hidden Fortification of the owner, and "keep all hidden"; its standing order reveals nothing', () => {
    const { g, f } = placed();
    const w: Decision = { id: 'dv', kind: CZ_WINDOW, owner: 'ge', deadlineClass: 'window', data: { window: 'sniperReveal', loc: 'uK4', stacks: ['uK4', 'uL4'], forts: ['fortified:uK4'], fallback: { forts: [] } } };
    const c = czPromptChoices(g.engine.env(f.state), w, null);
    expect(c.map((x) => [x.hex, x.tag, x.choice])).toEqual([
      ['uK4', 'REVEAL', { forts: ['fortified:uK4'] }],
      ['uK4', 'KEEP ALL HIDDEN', { forts: [] }],
    ]);
    expect(czWindowTitle(w)).toMatch(/you may reveal hidden Fortifications there/);
    expect(czWindowTitle(w, true)).toMatch(/the enemy may reveal hidden Fortifications there/);
    expect(czStandingChoice(w, undefined, () => [])).toEqual({ forts: [] });
    expect(czStandingChoice(w, { orders: { [CZ_SIDE_KEY]: { sniperReveal: true } } }, () => [])).toEqual({ forts: ['fortified:uK4'] });
  });
});

describe('the Sniper Check (A14.4) in the client', () => {
  function placed() {
    const { g, f } = load();
    f.placeSnipers();
    return { g, f };
  }
  it('the window: a toggle on each eligible unit, then "✓ SNIPER CHECK" with its DRM, and "NO CHECK"; asked in either mode; its standing order makes none', () => {
    const { g, f } = placed();
    const env = g.engine.env(f.state);
    const units = Object.values(f.state.pieces).filter((p) => p.side === 'ge' && p.loc.kind === 'hex' && p.defId === 'ge.467').map((p) => p.id).slice(0, 2);
    const hex = (id: string) => (f.state.pieces[id]!.loc as { hex: string }).hex;
    const w: Decision = { id: 'dk', kind: CZ_WINDOW, owner: 'ge', deadlineClass: 'window', data: { window: 'sniperCheck', loc: hex(units[0]!), units, fallback: { units: [] } } };
    const none = czPromptChoices(env, w, null);
    expect(none.map((x) => [x.tag, x.choice, !!x.hold])).toEqual([
      ['JOIN CHECK', { units: [units[0]] }, true],
      ['JOIN CHECK', { units: [units[1]] }, true],
      ['NO CHECK', { units: [] }, false],
    ]);
    expect(none[0]!.hex).toBe(hex(units[0]!));
    // Two squads chosen: four HS equivalents.
    const two = czPromptChoices(env, w, { units });
    expect(two.map((x) => x.tag)).toEqual(['LEAVE OUT', 'LEAVE OUT', 'SNIPER CHECK · DRM -4', 'NO CHECK']);
    expect(two[2]!.choice).toEqual({ units });
    expect(two[2]!.hint).toMatch(/≤ 2 eliminates the enemy Sniper, a 3 pins it; every unit taking part becomes TI \(A14\.4\)/);
    expect(czWindowTitle(w)).toMatch(/may make a Sniper Check \(they become TI\)$/);
    expect(czWindowTitle(w, true)).toMatch(/the enemy may make a Sniper Check against your Sniper$/);
    expect(czAlwaysAsks(w)).toBe(true);
    expect(czAlwaysAsks({ ...w, data: { window: 'sniperForfeit', fallback: { yes: false } } })).toBe(false);
    expect(czStandingChoice(w, undefined, () => [])).toEqual({ units: [] });
    expect(czStandingChoice(w, { orders: { [CZ_SIDE_KEY]: { sniperCheck: true } } }, () => [])).toEqual({ units });
  });

  it('the log: the Check with its participants, DR and DRM; one by unseen units shows neither; the Sniper eliminated or pinned by it; the "?" lost', () => {
    const { g, f } = placed();
    const env = g.engine.env(f.state);
    const sq = Object.values(f.state.pieces).find((p) => p.side === 'ge' && p.loc.kind === 'hex' && p.defId === 'ge.467')!;
    const ev = [
      { type: 'asl.sniper.check', payload: { side: 'ru', by: 'ge', loc: 'uK4', dr: 4, drm: -2, final: 2, result: 'eliminated', units: [sq.id] } },
      { type: 'asl.sniper.eliminated', payload: { side: 'ru', by: 'ge', how: 'check', san: 6 } },
      { type: 'asl.sniper.check', payload: { side: 'ru', by: 'ge', loc: 'uK4', dr: 5, result: 'none', units: [] } },
      { type: 'asl.sniper.pinned', payload: { side: 'ru', by: 'ge', how: 'check' } },
      { type: 'sk4.concealment.lost', payload: { units: [sq.id], hex: 'uK4', side: 'ge', reason: 'sniperCheck' } },
    ].map((e, k) => ({ ...e, seq: k }));
    const lines = describeEvents(env, ev as never).map((l) => l.text);
    expect(lines[0]).toMatch(/^German Sniper Check in K4 by .+ \(now TI\): DR 4 - 2 = 2: the Sniper is eliminated \(A14\.4\)$/);
    expect(lines.slice(1, 4)).toEqual([
      'Russian Sniper eliminated by the German Sniper Check: SAN now 6 (A14.4)',
      'German Sniper Check in K4: DR 5: no effect (A14.4)',
      'Russian Sniper pinned by the German Sniper Check (A14.4): no further attack or repositioning this Player Turn',
    ]);
    expect(lines[4]).toMatch(/made a Sniper Check in a Good Order enemy's LOS \(ASLRB A12\.141, Case C; A14\.4\)/);
    // The side that made it, in its own view (`own`): its units unseen by the Sniper side named, with the DRM.
    const own = describeEvents(env, [{ seq: 0, type: 'asl.sniper.check', payload: { side: 'ru', by: 'ge', loc: 'uK4', dr: 6, result: 'none', units: [], own: { units: [sq.id], drm: -2, final: 4 } } }] as never).map((l) => l.text);
    expect(own[0]).toMatch(/^German Sniper Check in K4 by German .+ \(now TI\): DR 6 - 2 = 4: no effect \(A14\.4\)$/);
  });
});

describe('the pinned Sniper and the removed counter (A14.31, A14.1)', () => {
  it('a pinned Sniper is drawn with its red-on-white face (VASL SniperBS); unpinned, its army\'s counter; removed, none', () => {
    const sides = ASL_TESTBED_SCENARIO.sides;
    const state = { ext: { 'asl.sniper': { sides: { ru: { san: 7, hex: 'uK8', pinned: true }, ge: { san: 1, hex: null } } } } };
    expect(sniperCounters(state, sides)).toEqual([{ side: 'ru', hex: 'uK8', art: 'SniperBS', pinned: true }]);
  });

  it('the SAN tooltip once the SAN has fallen below 2: the counter is removed', () => {
    expect(sanTitle(7, 1, true)).toMatch(/^Sniper Activation Number 1 \(7 on the card\): .*counter is removed.*\(ASLRB A14\.1, A14\.4\)$/);
  });
});

describe('the DR not made (A14.1) in the client', () => {
  it('the log says why no dice were rolled: a fire attack, Residual FP, a roadblock and a minefield', () => {
    const { g } = load();
    const env = g.engine.env(g.state);
    const firer = Object.values(g.state.pieces).find((p) => p.side === 'ge')!.id;
    const fire = { mode: 'prep', target: 'uN5', parts: [firer] };
    const lines = describeEvents(env, [
      { seq: 1, type: 'sk1.fire.noDr', payload: { attack: fire, from: [], fp: 1, column: 1, drm: 3, explain: [{ id: 'sk1.drm.tem', label: '+3 TEM (Stone Building)' }] } },
      { seq: 2, type: 'sk1.fire.noDr', payload: { attack: { mode: 'first', target: 'uN5', parts: [] }, from: [], fp: 1, column: 1, drm: 3, explain: [{ id: 'sk1.residual', label: 'Residual FP 1 (Stone Building)' }] } },
      { seq: 3, type: 'asl.roadblock.he', payload: { roadblock: 'rb', a: 'uN5', b: 'uN6', indirect: false, th: 7, final: 5, hit: true, column: 4, kia: false, noDr: true } },
      { seq: 4, type: 'asl.mines.vehicle', payload: { counter: 'm', hex: 'uN5', way: 'enter', vehicle: 'v', kind: 'ap', dr: [], effect: 'none', noDr: true } },
    ] as never);
    const text = (seq: number) => lines.find((l) => l.seq === seq)!.text;
    expect(text(1)).toMatch(/^Prep Fire on N5: 1 FP → 1 column, DRM \+3: no DR made, as even its best roll could have no result there \(ASLRB A14\.1\)$/);
    expect(lines.find((l) => l.seq === 1)!.detail).toBe('DRM: +3 TEM (Stone Building)');
    expect(text(2)).toMatch(/^Residual FP on N5: 1 FP → 1 column, DRM \+3: no DR made/);
    expect(text(3)).toMatch(/no IFT DR: no KIA possible on the 4 column \(ASLRB A14\.1\) \(ASLRB B29\.5\)$/);
    expect(text(4)).toMatch(/no DR vs .*: its A-P factors can make no KIA, no effect on an AFV \(ASLRB B28\.42, A14\.1\)$/);
  });
});
