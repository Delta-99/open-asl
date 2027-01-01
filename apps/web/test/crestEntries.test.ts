import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { acrossSide, aslCoreModules, crestDirs, crestLoc, piecesModule, sk2CoreModules, sk3CoreModules, statics, turnModule } from '@asl/rules';
import { sk1CoreModules } from '../../../packages/rules/src/sk1';
import { RU_VS_GE, act, makeEngine } from '../../../packages/rules/test/fixtures';
import { crestAdvanceEntries, crestLocWords, crestMoveEntries } from '../src/game/crest';
import { locWords } from '../src/game/demolition';
import { describeEvents } from '../src/game/describe';

/*
 * The Crest status wheels (ASLRB B20.91, B20.93): a gully hex (uK3-uK5 at level -1) entered from the hex beside it offers
 * INTO the Depression and Crest status facing the hexside crossed, each with its MF; from IN the hex every Crest direction;
 * a refused entry is greyed with the engine's reason. The log names a broken unit's drop INTO the Depression (B20.96).
 */
const G = { terrain: 'open', features: ['gully'], elevation: -1 };
const MODULES = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
function bed(pieces: { id: string; def: string; side: string; hex: string; sub?: never; tags?: Record<string, boolean> }[], startPhase = 'MPh') {
  return makeEngine({ board: 'u', terrain: { uK3: G, uK4: G, uK5: G } as never, scenario: RU_VS_GE, modules: MODULES, startPhase, pieces });
}
const check = (engine: ReturnType<typeof bed>['engine'], s: GameState) => (a: Record<string, unknown>) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);

describe('Crest status wheel entries', () => {
  const geo = bed([]);
  const env0 = geo.engine.env(geo.state);
  const F = crestDirs(env0, 'uK4')[0]!;
  const front = acrossSide(statics(env0).map, 'uK4', F)!;

  it('from the hex beside: INTO the Depression (2 MF) or Crest status facing the hexside crossed (1 MF)', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.447', side: 'ru', hex: front }]);
    const s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    const entries = crestMoveEntries(engine.env(s), 'uK4', check(engine, s));
    expect(entries.map((e) => e.action.to)).toEqual(['uK4', crestLoc('uK4', F)]);
    expect(entries.every((e) => !e.disabled)).toBe(true);
    expect(entries[0]!.label).toMatch(/INTO the Depression of .*K4 \(2 MF\)/);
    expect(entries[1]!.label).toMatch(/Crest status facing .* \(1 MF\)/);
  });
  it('from IN the hex: Crest status facing each way it may, two MF each', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.447', side: 'ru', hex: 'uK4' }]);
    const s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    const entries = crestMoveEntries(engine.env(s), 'uK4', check(engine, s));
    expect(entries).toHaveLength(4);
    for (const e of entries) expect(e.label).toMatch(/\(2 MF\)/);
  });
  it('a Crest status the enemy bars is greyed with the reason', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.447', side: 'ru', hex: front }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK4' }]);
    const s = act(engine, state, { type: 'move.start', units: ['a'] }).state;
    const entries = crestMoveEntries(engine.env(s), 'uK4', check(engine, s));
    expect(entries.find((e) => e.action.to === crestLoc('uK4', F))?.disabled).toMatch(/enemy/);
  });
  it('in the APh, from IN the hex, Crest status in place costs nothing', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.447', side: 'ru', hex: 'uK4' }], 'APh');
    const entries = crestAdvanceEntries(engine.env(state), ['a'], 'uK4', check(engine, state));
    expect(entries.length).toBe(4);
    expect(entries.every((e) => !e.disabled && /\(0 MF\)/.test(e.label))).toBe(true);
  });
  it('names Crest Locations in words', () => {
    expect(crestLocWords(env0, crestLoc('uK4', F))).toMatch(/K4 in Crest status facing/);
    expect(locWords(env0, crestLoc('uK4', F))).toMatch(/Crest status/);
    expect(crestLocWords(env0, 'uK4')).toMatch(/IN the Depression of .*K4/);
    expect(crestLocWords(env0, 'uJ4')).toBeNull();
  });
  it('logs a broken Crest unit placed IN at its RtPh (B20.96)', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ru.447', side: 'ru', hex: 'uK4', sub: `crest${F}` as never, tags: { broken: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uY10' }], 'AFPh');
    const r = engine.submit(state, { type: 'endPhase', side: engine.currentDecision(state)!.owner, decisionId: engine.currentDecision(state)!.id } as never);
    const text = describeEvents(engine.env(r.state), r.events.map((e, i) => ({ ...e, seq: i + 1 })) as never, 'ru').map((l) => l.text).join('\n');
    expect(text).toMatch(/leaves Crest status INTO the Depression/);
  });
});
