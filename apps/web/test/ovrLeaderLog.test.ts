import { describe, expect, it } from 'vitest';
import type { GameState, LoggedEvent } from '@asl/engine';
import { AL_EXT, aslCoreModules, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule, type CounterDef } from '@asl/rules';
import { COUNTERS, act, makeEngine } from '../../../packages/rules/test/fixtures';
import { describeEvents } from '../src/game/describe';
/*
 * The log of an Overrun led by the vehicle's Armor Leader (ASLRB D7.16) on board u, Open Ground: each target's result gives
 * every modifier of its final DR, the leader's -1 with its own FFMO (D7.15), not only the target's own.
 */
const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const open = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
describe('ASLRB D7.16 an Overrun led by an Armor Leader in the log', () => {
it('the result line names the Armor Leader\'s -1 beside the FFMO', () => {
  const { engine, state } = makeEngine({ board: 'u', terrain: open as never, scenario: { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] } as never, modules: ASL, counters: { ...COUNTERS, 'ge.al91': { id: 'ge.al91', nationality: 'ge', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -1, selfRally: true, noBrokenSide: true, armorLeader: true } as CounterDef }, startPhase: 'MPh', pieces: [{ id: 'v', def: 'ge.pzivf2', side: 'ge', hex: 'uE3', tags: { vca: 0, ca: 0 } }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uE2' }], dice: Array(200).fill(4) });
  let s = { ...state, ext: { ...state.ext, [AL_EXT]: { records: [{ id: '0:1', side: 'ge', def: 'ge.al91', force: 0, vehicle: 'v' }] } } } as GameState;
  s = act(engine, s, { type: 'vmove.start', vehicle: 'v' }).state;
  while (engine.currentDecision(s)?.owner === 'ru') s = act(engine, s, { type: 'defPass' }).state;
  const evs: LoggedEvent[] = [];
  let r = act(engine, s, { type: 'move.step', to: 'uE2', vovr: {} } as never);
  evs.push(...(r.events as LoggedEvent[])); s = r.state;
  while (engine.currentDecision(s)?.owner === 'ru') { r = act(engine, s, { type: engine.currentDecision(s)!.kind === 'asl.ovr.prevention' ? 'ovr.preventPass' : 'defPass' } as never); evs.push(...(r.events as LoggedEvent[])); s = r.state; }
  const lines = describeEvents(engine.env(s), evs, 'ge');
  const result = lines.find((l) => /Russian 4-4-7: /.test(l.text))!;
  expect(result.text).toMatch(/final DR 6: -1 Armor Leader \(ASLRB D7\.16\), -1 FFMO/);
  expect(result.rows?.[0]?.mods).toEqual(['-1 Armor Leader (ASLRB D7.16)', '-1 FFMO (OVR in Open Ground, ASLRB D7.15)']);
  // The headline's DRM is the one that makes the final DR (the FFMO is every target's, D7.15): DR 4+4, DRM -2, final 6;
  // its row still gives the DRM all targets share.
  const head = lines.find((l) => l.rows?.some((r) => r.k === 'DRM, all'))!;
  expect(head.text).toMatch(/DR 4\+4=8, DRM -2$|DR [^,]*, DRM -2$/);
  expect(head.rows!.find((r) => r.k === 'DRM, all')!.v).toBe('-1');
});
});
