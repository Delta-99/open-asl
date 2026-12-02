import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type CounterDef, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Heat of Battle results played into the next Player Turn (ASLRB A15.21, A15.3, A17.2): the units move, fire and are
 * attacked normally afterwards, and nothing set for one Player Turn is left.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const COUNTERS_HOB: Record<string, CounterDef> = {
  'ru.447': { ...COUNTERS['ru.447']!, battleHardening: 'ru.458' } as CounterDef,
  'ru.458': { ...COUNTERS['ru.458']!, battleHardening: 'fanatic' } as CounterDef,
  'ru.L81': { ...COUNTERS['ru.L81']!, battleHardening: 'ru.L91' } as CounterDef,
  'ru.hero': { id: 'ru.hero', nationality: 'ru', kind: 'leader', morale: 9, brokenMorale: 9, leadership: 0, selfRally: true, hero: { fp: 1, range: 4 } },
};

/** Ends phases (passing every interrupt, accepting Battle Hardening) until `phase` of `attacker`'s Player Turn. */
function until(engine: Engine, s0: GameState, phase: string, attacker: string) {
  let s = s0;
  for (let i = 0; i < 300 && !(s.phase === phase && s.attacker === attacker); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick =
      legal.find((x) => x.type === 'hob.harden') ??
      legal.find((x) => x.type === 'defPass') ??
      legal.find((x) => x.type === 'move.end') ??
      legal.find((x) => x.type === 'endPhase') ??
      legal.find((x) => x.type === 'rally.done' || x.type === 'rout.volBreakDone' || x.type === 'advance.done') ??
      legal.find((x) => !x.type.startsWith('fire') && !x.type.startsWith('move') && !x.type.startsWith('advance.') && !x.type.startsWith('rout') && !x.type.startsWith('rally') && x.type !== 'defFire' && x.type !== 'wound.carry') ??
      legal[0]!;
    s = act(engine, s, pick).state;
  }
  expect(s.phase).toBe(phase);
  return s;
}

const PLAYER_TURN_TAGS = ['carriedBy', 'fire', 'moved', 'pinnedThisTurn'];

describe('Heat of Battle across turns (A15.21, A15.3, A17.2)', () => {
  it('a Battle Hardened squad and the hero it created move and fire in their next Player Turn and are attacked normally', () => {
    // German PFPh: NMC at uJ4 (attack DR 5); the 4-4-7's MC on 1+1; HoB 1+2 +2 = 5: a hero, and Battle Hardening (accepted).
    const { engine, state } = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'PFPh', counters: COUNTERS_HOB, dice: [2, 3, 1, 1, 1, 2], pieces: [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uJ4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }] as PieceSpec[] });
    let t = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uJ4' } });
    t = act(engine, t.state, { type: 'hob.harden', accept: true, side: 'ru' });
    const hero = (t.events.find((e) => e.type === 'asl.hob.hero')!.payload as { hero: string }).hero;
    expect(t.state.pieces['r']!.defId).toBe('ru.458');
    let s = until(engine, t.state, 'PFPh', 'ru');
    for (const id of ['r', hero]) for (const k of PLAYER_TURN_TAGS) expect(s.pieces[id]!.tags[k], `${id} ${k}`).toBeUndefined();
    // The Russian MPh: the hero moves on his own.
    s = until(engine, s, 'MPh', 'ru');
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'move.start' && (a['units'] as string[]).join() === hero)).toBe(true);
    // The Russian DFPh... the German Player Turn 2's PFPh: the 4-6-7 fires at them again, an ordinary attack.
    s = until(engine, s, 'PFPh', 'ge');
    const f = act(engine, s, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uJ4' } });
    expect(f.events.some((e) => e.type === 'sk1.fire.attack')).toBe(true);
    // In the Russian Player Turn 2 the 4-5-8 and the hero fire together: the hero's -1 is in the DRM (A15.24).
    s = until(engine, f.state, 'PFPh', 'ru');
    const live = [hero, 'r'].filter((id) => s.pieces[id]!.loc.kind === 'hex' && !s.pieces[id]!.tags['broken']);
    if (live.includes(hero)) {
      const h = act(engine, s, { type: 'fire', decl: { units: live, sw: [], target: 'uJ6' } });
      expect((h.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { explain: { label?: string }[] }).explain.map((x) => x.label)).toContain('-1 heroic');
    }
  });

  it('a carried wounded leader: the tag is gone at the next Player Turn and both move on their own', () => {
    const { engine, state } = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'MPh', counters: COUNTERS_HOB, pieces: [{ id: 'l', def: 'ge.L81', side: 'ge', hex: 'uG5', tags: { wounds: 1 } }, { id: 'a', def: 'ge.467', side: 'ge', hex: 'uG5' }, { id: 'x', def: 'ru.447', side: 'ru', hex: 'uB10' }] as PieceSpec[] });
    let s = act(engine, state, { type: 'wound.carry', unit: 'l', by: 'a' }).state;
    s = act(engine, s, { type: 'move.start', units: ['a', 'l'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uG4' }).state;
    s = until(engine, until(engine, s, 'PFPh', 'ru'), 'MPh', 'ge');
    expect(s.pieces['l']!.tags['carriedBy']).toBeUndefined();
    const moves = engine.legalActions(s, 'ge').filter((a) => a.type === 'move.start').map((a) => (a['units'] as string[]).join(','));
    expect(moves).toContain('a');
    expect(moves).toContain('l');
  });
});
