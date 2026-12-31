import { expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { GUN_DUEL_DECISION, aslConcealmentModules, aslCoreModules, panzerfaustModule, piecesModule, turnModule, type GunDuelQuestion } from '@asl/rules';
import { sk1CoreModules } from '../../../packages/rules/src/sk1';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { COUNTERS, act, makeEngine } from '../../../packages/rules/test/fixtures';
import { gunDuelAmmo } from '../src/game/ordnance';

/*
 * A Gun Duel answer names the ammunition its shot fires (ASLRB C2.2401). An unannounced shot fires the Gun's default
 * ammunition, which is AP when its HE is Special Ammo (e.g. "HE7" on the Marder III(t)H, C8.1-C8.2): the default ITT shot
 * and the announced HE one are different answers and read differently.
 */
const MODULES: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const SCENARIO = { firstSide: 'ru', date: '10 October 1944', month: 10, sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], forces: [] };
const t34 = COUNTERS['ru.T34M43'] as unknown as { ma: Record<string, unknown> };
/** The fixture T-34 with its HE as Special Ammo (HE7), as the Marder III(t)H's counter has it. */
const limitedHe = { ...t34, ma: { ...t34.ma, specialAmmo: [{ kind: 'HE', steps: [{ n: 7 }] }] } };

it('the default ITT answer of a Gun whose HE is Special Ammo reads AP, not a second HE', () => {
  const { engine, state } = makeEngine({
    board: 'u',
    scenario: SCENARIO,
    modules: MODULES,
    extra: [panzerfaustModule],
    startPhase: 'MPh',
    dice: Array(80).fill(5),
    counters: { 'ru.T34M43': limitedHe as never },
    pieces: [
      { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uN3', tags: { vca: 3, ca: 3 } },
      { id: 'sq', def: 'ge.467', side: 'ge', hex: 'uN9' },
      { id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uY10' },
      { id: 'rfar', def: 'ru.447', side: 'ru', hex: 'uA10' },
    ],
  });
  const pass = (e: Engine, s: GameState) => {
    while (e.currentDecision(s)?.kind === 'firstFire') s = act(e, s, { type: 'defPass' }).state;
    return s;
  };
  let s = pass(engine, act(engine, state, { type: 'vmove.start', vehicle: 't' }).state);
  s = act(engine, s, { type: 'move.step', to: 'uN4' }).state;
  s = act(engine, s, { type: 'defFire', decl: { units: ['sq'], sw: [], target: 'uN4' } }).state;
  expect(engine.currentDecision(s)?.kind).toBe(GUN_DUEL_DECISION);
  const q = engine.currentDecision(s)!.data as unknown as GunDuelQuestion;
  const shots = q.options.filter((o) => o.shot).map((o) => o.shot!);
  const env = engine.env(s);
  const unannounced = shots.find((o) => o.targetType === 'ITT' && o.ammo === undefined);
  const he = shots.find((o) => o.targetType === 'ITT' && o.ammo === 'HE');
  expect(unannounced).toBeTruthy();
  expect(he).toBeTruthy();
  expect(gunDuelAmmo(env, unannounced)).toBe('AP');
  expect(gunDuelAmmo(env, he)).toBe('HE');
  // Every answer the owner is offered reads differently.
  const labels = shots.map((o) => `${o.targetType} ${gunDuelAmmo(env, o)}`);
  expect(new Set(labels).size).toBe(labels.length);
});
