import { describe, expect, it } from 'vitest';
import { aslCoreModules } from '../../../packages/rules/src/asl';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { COUNTERS, RU_VS_GE, makeEngine } from '../../../packages/rules/test/fixtures';
import { vehicleMgDefs, type CounterDef, type VehicleDef } from '@asl/rules';
import { statusOf } from '../src/board/StackPeek';
import { describeEvents } from '../src/game/describe';
import type { GameState, LoggedEvent } from '@asl/engine';
import { redactState } from '@asl/rules';
import { COUNTERS as CONTENT_COUNTERS, fixtureActions, newGame, scenarioById } from '@asl/content';

/*
 * The log and stack card of SW Removal (ASLRB D6.631): a weapon taken off a halftrack as a SW has its own line, and one put back on re-entry
 * reads as put back, not as eliminated.
 */
describe('SW Removal log (D6.631)', () => {
  const { engine, state } = makeEngine({
    scenario: RU_VS_GE,
    extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
    startPhase: 'MPh',
    pieces: [
      { id: 'v', def: 'ge.spw2511', side: 'ge', hex: 'yM5', tags: { vca: 0 } },
      { id: 'c', def: 'ge.467', side: 'ge', hex: 'yM5' },
      { id: 'w', def: 'ge.LMG', side: 'ge', heldBy: 'c' },
    ],
  });
  const env = engine.env(state);

  it('a Removal names the unit, the weapon, the vehicle and the SW it became', () => {
    const lines = describeEvents(env, [{ seq: 1, type: 'asl.removal', payload: { vehicle: 'v', weapon: 'AAMG', sw: 'w', defId: 'ge.LMG', by: 'c', as: 'crew' } }] as never).map((l) => l.text);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/6-7.*Removes the AAMG from .*SPW 251\/1 as the .*LMG \(D6\.631\)/);
  });

  it('an inherent SW the vehicle carries (U.S. Note Z\'s BAZ) is told as the carried SW, with no stray article', () => {
    const lines = describeEvents(env, [{ seq: 1, type: 'asl.removal', payload: { vehicle: 'v', weapon: 'carried', sw: 'w', defId: 'ge.LMG', by: 'c', as: 'passenger' } }] as never).map((l) => l.text);
    expect(lines[0]).toMatch(/6-7.*Removes the carried .*LMG from .*SPW 251\/1 \(D6\.631\)/);
    expect(lines[0]).not.toMatch(/ a [AEIOU]/);
  });

  it('a weapon put back is told once, as put back, with no "eliminated" line', () => {
    const lines = describeEvents(env, [
      { seq: 1, type: 'piece.eliminated', payload: { id: 'w', reason: 'returned to its vehicle (ASLRB D6.631)' } },
      { seq: 2, type: 'asl.removal.restored', payload: { vehicle: 'v', weapon: 'AAMG', sw: 'w', by: 'c' } },
    ] as never).map((l) => l.text);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/puts the .*LMG back in .*SPW 251\/1: its AAMG is no longer Disabled/);
    expect(lines.join()).not.toMatch(/eliminated/);
  });
});

describe('SW Removal put back, in each seat\'s log (D6.631)', () => {
  it('the owner and the side that cannot see the halftrack both read the weapon put back, never eliminated', () => {
    const g = newGame(scenarioById('asl-testbed-transports')!, 'reenter-log');
    let s = g.state;
    for (const a of fixtureActions(g.engine, s, 'transports-captured')) s = g.engine.submit(s, a).state;
    const crew = Object.values(s.pieces).find((p) => p.side === 'ge' && p.loc.kind === 'hex' && p.loc.hex === 'wC2' && CONTENT_COUNTERS[p.defId]?.kind === 'crew')!;
    const steps: { before: GameState; events: LoggedEvent[] }[] = [];
    let a = g.engine.legalActions(s, 'ge').find((x) => x.type === 'move.reenter' && x['crew'] === crew.id)!;
    for (let i = 0; i < 20 && !steps.some((st) => st.events.some((e) => e.type === 'asl.removal.restored')); i++) {
      const t = g.engine.submit(s, a);
      steps.push({ before: s, events: t.events });
      s = t.state;
      const d = g.engine.currentDecision(s)!;
      const legal = g.engine.legalActions(s, d.owner);
      a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end')!;
    }
    expect(steps.some((st) => st.events.some((e) => e.type === 'asl.removal.restored'))).toBe(true);
    for (const viewer of ['ge', 'br']) {
      const view = (x: GameState) => redactState(g.engine, x, viewer);
      const seen = steps.flatMap((st) => g.engine.redactTransition(viewer, view, st.before, st.events));
      const lines = describeEvents(g.engine.env(view(s)), seen, viewer).map((l) => l.text).filter((l) => /LMG|AAMG/.test(l));
      expect(lines.some((l) => /put.* back/.test(l)), viewer).toBe(true);
      expect(lines.join('\n'), viewer).not.toMatch(/eliminated/);
    }
  });
});

describe('the stack card of a vehicle with a Disabled weapon', () => {
  it('reads "Disabled" once per weapon, with no scrounging citation for a Removal', () => {
    const counters: Record<string, CounterDef> = Object.fromEntries(vehicleMgDefs(COUNTERS['ge.spw2511'] as VehicleDef).map((d) => [d.id, d as CounterDef]));
    const g = makeEngine({ scenario: RU_VS_GE, extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules], counters, startPhase: 'MPh', pieces: [{ id: 'v', def: 'ge.spw2511', side: 'ge', hex: 'yM5', tags: { vca: 0, wpnDisabled: 'AAMG' } }] });
    const mg = Object.values(g.state.pieces).find((p) => p.loc.kind === 'held' && p.loc.by === 'v')!;
    const s = { ...g.state, pieces: { ...g.state.pieces, [mg.id]: { ...mg, tags: { ...mg.tags, mgDisabled: true } } } };
    const labels = statusOf(g.engine.env(s), s.pieces['v']!).map((x) => x.label);
    expect(labels.filter((l) => /disabled/i.test(l))).toHaveLength(1);
    expect(labels.join(' | ')).not.toMatch(/D10\.5/);
    // Removed as a SW that still names the halftrack: the card cites D6.631.
    const lmg = { id: 'lmg', defId: 'ge.LMG', side: 'ge', loc: { kind: 'held' as const, by: 'v' }, tags: { removedFrom: JSON.stringify({ vehicle: 'v', weapon: 'AAMG' }) } };
    const r = { ...s, pieces: { ...s.pieces, lmg } };
    expect(statusOf(g.engine.env(r), r.pieces['v']!).map((x) => x.label).filter((l) => /disabled/i.test(l))).toEqual(['AAMG disabled (D6.631)']);
  });
});

describe('the Backblast line (SK4 4.4.3, ASLRB C13.81)', () => {
  it('says Backblast and gives the colored dr alone, not a DR with a white die of 0', () => {
    const { engine, state } = makeEngine({ scenario: RU_VS_GE, extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules], startPhase: 'PFPh', pieces: [{ id: 'g', def: 'ge.467', side: 'ge', hex: 'yM5' }, { id: 'pf', def: 'ge.LMG', side: 'ge', heldBy: 'g' }] });
    const [line] = describeEvents(engine.env(state), [
      { seq: 1, type: 'sk1.fire.attack', payload: { attack: { mode: 'prep', target: 'yM5', parts: ['pf'], backblast: true }, fp: 1, column: 1, dr: [2, 0], drm: 0, cowered: false, explain: [] } },
    ] as never);
    expect(line!.text).toMatch(/^Backblast of the .* on .*M5: 1 FP column on the colored dr 2/);
    expect(line!.text).not.toMatch(/0\+2|2\+0/);
  });
});

describe('the quick dismount line (ASLRB D6.83)', () => {
  it('names the quick dismount, not a D5.41 Abandonment', () => {
    const { engine, state } = makeEngine({ scenario: RU_VS_GE, extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules], startPhase: 'MPh', pieces: [{ id: 'v', def: 'ge.spw2511', side: 'ge', hex: 'yM5', tags: { vca: 0, abandoned: true } }, { id: 'c', def: 'ge.467', side: 'ge', hex: 'yM5' }] });
    const [line] = describeEvents(engine.env(state), [{ seq: 1, type: 'asl.vehicle.abandon', payload: { vehicle: 'v', crew: 'c', quick: true } }] as never);
    expect(line!.text).toMatch(/dismounts quickly.*\(D6\.83\)/);
    expect(line!.text).not.toMatch(/D5\.41/);
  });
});

describe('a captured vehicle\'s Temporary crew on the card (ASLRB A21.21, A21.22)', () => {
  const label = (tempCrew: string) => {
    const { engine, state } = makeEngine({ scenario: RU_VS_GE, extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules], startPhase: 'MPh', pieces: [{ id: 'v', def: 'ge.spw2511', side: 'ru', hex: 'yM5', tags: { vca: 0, tempCrew } }] });
    return statusOf(engine.env(state), state.pieces['v']!).map((s) => s.label).join(' | ');
  };
  it('an SMC Temporary Driver of an unarmed vehicle is a Driver (A21.21), with no halving', () => {
    expect(label('driver:smc')).toMatch(/Temporary Driver \(A21\.21\)/);
    expect(label('driver:smc')).not.toMatch(/halved/);
  });
  it('a HS crew halves the MP; one SMC and a vehicular crew do not', () => {
    expect(label('hs:ge.247')).toMatch(/MP halved/);
    expect(label('smc')).not.toMatch(/halved/);
    expect(label('vcrew:ge.crew')).not.toMatch(/halved/);
  });
});
