import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { GUN_DUEL_DECISION, type GunDuelQuestion } from '@asl/rules';
import { FixtureBuilder, fixtureActions, newGame, scenarioById } from '../src';
import { slow } from '../../../testing/slow';
import { withoutSnipers } from './snipers';

/*
 * The Overrun dev fixtures (ASLRB D7): each starts where its rule is one decision away. The positions are checked here; the
 * Overrun itself is checked in the rules package. The Gun Duel one is played on, from the CC Reaction Fire answer to a
 * Bounding First Fire before any MP (C5.33 with D7.21), into the next Player Turn.
 */

function load(fixture: string) {
  const scenarioId = ({
    'ovr-open': 'asl-testbed-motion-overrun',
    'ovr-woods-ex': 'asl-testbed-motion-overrun',
    'ovr-final-fire': 'asl-testbed-motion-overrun',
    'ovr-prevention': 'asl-testbed-motion-overrun',
    'ovr-concealed': 'asl-testbed-motion-overrun',
    'ovr-halftrack': 'asl-testbed-transports',
    'ovr-crocodile': 'asl-testbed-transports',
    'ovr-duel-ccrf': 'asl-testbed-motion',
  } as Record<string, string>)[fixture]!;
  const g = newGame(withoutSnipers(scenarioById(scenarioId)!), 'fixture-test');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, fixture)) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state };
}
const at = (s: GameState, hex: string) => Object.values(s.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === hex);
const one = (s: GameState, def: string, n = 1) =>
  Object.values(s.pieces)
    .filter((p) => p.defId === def)
    .sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!;
const act = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  const full = { ...a, side: d.owner, decisionId: d.id } as Action;
  const err = engine.validate(s, full);
  if (err) throw new Error(`${a['type']} refused: ${err}`);
  return engine.submit(s, full);
};

describe('Overrun dev fixtures (ASLRB D7)', () => {
  it(
    'TB29O: a foxhole squad, Open Ground, a woods hex, Final Fire, a Gun, a "?" stack and a HIP squad, each beside a German tank in its MPh',
    () => {
      const open = load('ovr-open');
      expect(open.state).toMatchObject({ phase: 'MPh', attacker: 'ge' });
      expect(at(open.state, 'vU10').map((p) => p.defId)).toEqual(['ge.pzivh']);
      expect(at(open.state, 'uU1').map((p) => p.defId)).toEqual(['ru.447']);
      expect(at(open.state, 'uU2').map((p) => p.defId).sort()).toEqual(['ru.447']);

      const woods = load('ovr-woods-ex');
      expect(at(woods.state, 'uC1').map((p) => [p.defId, p.tags['fire']])).toEqual([['ru.447', 'first']]);

      const final = load('ovr-final-fire');
      expect(at(final.state, 'uU1').map((p) => [p.defId, p.tags['fire']])).toEqual([['ru.447', 'final']]);

      const prevention = load('ovr-prevention');
      expect(at(prevention.state, 'uU1').map((p) => p.defId)).toEqual(['ru.228c']);
      expect(at(prevention.state, 'uU1')[0]!.tags['firedSw']).toBe(true);

      const concealed = load('ovr-concealed');
      const uD1 = at(concealed.state, 'uD1').filter((p) => p.defId === 'ru.447');
      const uC1 = at(concealed.state, 'uC1').filter((p) => p.defId === 'ru.447');
      expect(uD1[0]!.tags['concealed']).toBe(true);
      expect(uC1[0]!.tags['hip']).toBe(true);
      expect(at(concealed.state, 'vD10').map((p) => p.defId)).toEqual(['ge.pzivh']);
    },
    slow(240_000),
  );

  it(
    'TB30: a halftrack with a squad aboard beside a PIAT squad; a Crocodile facing a woods squad across the board edge',
    () => {
      const ht = load('ovr-halftrack');
      expect(ht.state).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'ge' });
      const spw = one(ht.state, 'ge.spw2511', 1);
      expect(spw.loc).toEqual({ kind: 'hex', hex: 'wP10' });
      expect(Object.values(ht.state.pieces).some((p) => p.defId === 'ge.467' && p.loc.kind === 'aboard' && p.loc.by === spw.id)).toBe(true);
      const piatSquad = at(ht.state, 'xP1').find((p) => p.defId === 'br.458')!;
      expect(Object.values(ht.state.pieces).some((p) => p.defId === 'br.PIAT' && p.loc.kind === 'held' && p.loc.by === piatSquad.id)).toBe(true);

      const croc = load('ovr-crocodile');
      expect(croc.state).toMatchObject({ phase: 'MPh', turn: 1, attacker: 'br' });
      expect(one(croc.state, 'br.churcroc').loc).toEqual({ kind: 'hex', hex: 'xM1' });
      expect(at(croc.state, 'wM10').map((p) => p.defId)).toEqual(['ge.467']);
    },
    slow(120_000),
  );

  it(
    'TB29 ovr-duel-ccrf: the tank in Motion in Bypass of the squad\'s woods fires first; the squad answers with a CC Reaction Fire Gun Duel; play goes on into the next Player Turn',
    () => {
      const { engine, state } = load('ovr-duel-ccrf');
      const tank = one(state, 'ge.pzivh', 2);
      const sq = at(state, 'uC1').find((p) => p.defId === 'ru.447')!;
      expect(tank.loc).toEqual({ kind: 'hex', hex: 'uC1' });
      expect(tank.tags['motion']).toBe(true);
      expect(String(tank.tags['vbm'])).toMatch(/^uC1:/);
      expect(state).toMatchObject({ phase: 'MPh', attacker: 'ge' });
      const bff = engine.legalActions(state, 'ge').find((a) => a.type === 'vmove.bff' && (a['shot'] as { target: string; ammo?: string }).target === 'uC1' && !(a['shot'] as { ammo?: string }).ammo);
      expect(bff, 'the MA Bounding First Fire at the squad in its own hex').toBeDefined();
      const { side: _s, decisionId: _d, ...shot } = bff!;
      const r = act(engine, state, shot);
      expect(engine.currentDecision(r.state)).toMatchObject({ kind: GUN_DUEL_DECISION, owner: 'ru' });
      const q = engine.currentDecision(r.state)!.data as unknown as GunDuelQuestion;
      const cc = q.options.filter((o) => o.ccrf);
      expect(cc.map((o) => o.ccrf)).toEqual([{ unit: sq.id, target: 'uC1' }]);
      const declare = engine.legalActions(r.state, 'ru').find((a) => a.type === 'gunDuel.declare' && a['ccrf'])!;
      const { side: _s2, decisionId: _d2, ...decl } = declare;
      const after = act(engine, r.state, decl);
      // Whatever the dice gave (PAATC, the duel, the CC), play carries on to the next Player Turn's Rally Phase.
      const f = new FixtureBuilder(engine, after.state);
      const turn = f.state.turn;
      f.until('RPh', { turn: turn + 1 });
      expect(f.state.result ?? null).toBeNull();
      const left = f.state.pieces[sq.id];
      if (left) expect(left.tags['fire']).toBeUndefined();
      const v = f.state.pieces[tank.id];
      if (v && v.loc.kind === 'hex') expect(v.tags['bff']).toBeUndefined();
    },
    slow(180_000),
  );
});
