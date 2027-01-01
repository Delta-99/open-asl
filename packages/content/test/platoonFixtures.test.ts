import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { inCoveredArc, platoonOf, radiolessAfv, statics } from '@asl/rules';
import { fixtureActions, newGame, scenarioById, DEV_FIXTURES } from '../src';
import { slow } from '../../../testing/slow';
import { withoutSnipers } from './snipers';

/*
 * The radioless-armor, platoon and vehicle-smoke dev fixtures (ASLRB D13, D14): each starts where its rule is one decision
 * away. The positions are checked here; the rules themselves are checked in the rules package.
 */

function load(fixture: string) {
  const fx = DEV_FIXTURES.find((f) => f.id === fixture)!;
  const g = newGame(withoutSnipers(scenarioById(fx.scenarioId)!), 'fixture-test');
  let state = g.state;
  for (const a of fixtureActions(g.engine, g.state, fixture)) state = g.engine.submit(state, a).state;
  return { engine: g.engine, state, env: g.engine.env(state) };
}
const at = (s: GameState, hex: string) => Object.values(s.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === hex);
const ofDef = (s: GameState, def: string) => Object.values(s.pieces).filter((p) => p.defId === def).sort((a, b) => (a.id < b.id ? -1 : 1));

describe('radioless and platoon dev fixtures (ASLRB D14)', () => {
  it(
    'TB21R: the setup, a platoon of three under the 50L, a lone T-34, the Turn 2 pair offboard as a platoon, a HW chain with a T-34, the German MPh',
    () => {
      const form = load('platoon-form');
      expect(form.engine.currentDecision(form.state)).toMatchObject({ kind: 'setup', owner: 'ru' });

      const imp = load('platoon-impulses');
      expect(imp.state).toMatchObject({ turn: 1, phase: 'MPh', attacker: 'ru' });
      const t34 = ofDef(imp.state, 'ru.T34M41').filter((p) => p.loc.kind === 'hex');
      expect(t34.map((p) => (p.loc.kind === 'hex' ? p.loc.hex : '')).sort()).toEqual(['uW6', 'uW7', 'uW8']);
      for (const p of t34) expect(radiolessAfv(imp.env, p.id)).toBe(true);
      expect(platoonOf(imp.env, t34[0]!.id)?.members).toHaveLength(3);
      expect(at(imp.state, 'uQ6').map((p) => p.defId)).toContain('ge.228c');

      const lone = load('platoon-lone-ntc');
      const alone = at(lone.state, 'uAA6').find((p) => p.defId === 'ru.T34M41')!;
      expect(platoonOf(lone.env, alone.id) ?? null).toBeNull();
      expect(platoonOf(lone.env, at(lone.state, 'uW6')[0]!.id)?.members).toHaveLength(2);

      const off = load('platoon-offboard');
      expect(off.state).toMatchObject({ turn: 2, phase: 'MPh', attacker: 'ru' });
      const late = ofDef(off.state, 'ru.T34M41').filter((p) => p.loc.kind === 'offboard');
      expect(late).toHaveLength(2);
      expect([...(platoonOf(off.env, late[0]!.id)?.members ?? [])].sort()).toEqual(late.map((p) => p.id).sort());

      const hw = load('platoon-hw-aa');
      expect(at(hw.state, 'uU7').map((p) => p.defId).sort()).toEqual(['ru.447', 'ru.447', 'ru.L91', 'ru.T34M41']);
      expect(hw.state.ext['asl.earlyWarDoctrine']).toBeUndefined();

      const motion = load('platoon-motion');
      expect(motion.state).toMatchObject({ turn: 1, phase: 'MPh', attacker: 'ge' });
      expect(platoonOf(motion.env, at(motion.state, 'uW7')[0]!.id)?.members).toHaveLength(3);
    },
    slow(120_000),
  );

  it(
    'TB29: a radio-equipped PzKpfw IVH platoon with two 4-6-7 beneath one, in the German MPh',
    () => {
      const r = load('platoon-radio-aa');
      expect(r.state).toMatchObject({ turn: 1, phase: 'MPh', attacker: 'ge' });
      const ivs = ofDef(r.state, 'ge.pzivh');
      for (const p of ivs) expect(radiolessAfv(r.env, p.id)).toBe(false);
      expect(platoonOf(r.env, ivs[0]!.id)?.members).toHaveLength(3);
      expect(at(r.state, 'vK2').map((p) => p.defId).sort()).toEqual(['ge.467', 'ge.467', 'ge.pzivh']);
    },
    slow(60_000),
  );
});

describe('vehicle smoke dev fixtures (ASLRB D13.32, D13.35)', () => {
  it(
    'TB26: the M4A3 stopped in Y9 and just started; T29: a CE PzKpfw IVH and the Marder in the German MPh',
    () => {
      const sm = load('smoke-sm-ca');
      expect(sm.state).toMatchObject({ turn: 2, phase: 'MPh', attacker: 'am' });
      const m4 = at(sm.state, 'uY9').find((p) => p.defId === 'am.M4A3')!;
      expect(m4.tags['motion']).toBeUndefined();
      // A target off the turret's Covered Arc is offered, with the TCA it turns to (D13.32).
      const map = statics(sm.env).map;
      const cube = (h: string) => map.hex(h)!.cube;
      const targets = sm.engine.legalActions(sm.state, 'am').filter((a) => a.type === 'vmove.smoke').map((a) => String(a['target']));
      expect(targets.some((t) => !inCoveredArc(cube('uY9'), m4.tags['ca'] as number, cube(t)))).toBe(true);

      const g = load('smoke-grenades');
      expect(g.state).toMatchObject({ turn: 1, phase: 'MPh', attacker: 'ge' });
      const iv = at(g.state, 'vM2').find((p) => p.defId === 'ge.pzivh')!;
      expect(iv.tags['ce']).toBe(true);
      const marder = at(g.state, 'vO2').find((p) => p.defId === 'ge.mardiiih')!;
      expect(marder.tags['ce']).toBeFalsy();
    },
    slow(60_000),
  );
});
