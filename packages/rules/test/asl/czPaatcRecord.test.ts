import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';

/*
 * D7.21: "To attempt CC Reaction Fire vs an AFV, the DEFENDER must first pass a PAATC unless it is exempt ... or took one
 * when the AFV entered its Location earlier in the MPh (A12.41)". A12.41's combined PAATC counts as that unit's PAATC
 * against the vehicle: a concealed squad that passed it as the T-34 entered takes no second one for its CC Reaction Fire.
 *
 * Board z is Open Ground; zK5 is brush. The Russian T-34 starts in zK6 and enters zK5, where a concealed German 4-6-7
 * stands beneath a "?"; a broken German in zA1 keeps the game going.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const scenario = {
  firstSide: 'ru',
  date: '20 August 1942',
  month: 8,
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
  forces: [],
};
const pieces: PieceSpec[] = [
  { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'zK6', tags: { vca: 0, ca: 0 } },
  { id: 'g9', def: 'ge.467', side: 'ge', hex: 'zA1', tags: { broken: true } },
  { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5', tags: { concealed: true } },
  { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zK5' },
];
const bed = (dice: number[]) =>
  makeEngine({ board: 'z', scenario: scenario as never, modules: ASL, startPhase: 'MPh', counters: { [CZ_DEF_ID]: CZ_DEF }, terrain: { zK5: { terrain: 'brush' } }, pieces, seed: 'czPaatcRecord', dice });

class Run {
  events: LoggedEvent[] = [];
  constructor(
    readonly engine: Engine,
    public s: GameState,
  ) {}
  go(a: Record<string, unknown>) {
    const d = this.engine.currentDecision(this.s)!;
    const t = this.engine.submit(this.s, { side: d.owner, decisionId: d.id, ...a } as Action);
    this.events.push(...(t.events as LoggedEvent[]));
    this.s = t.state;
    return this;
  }
  get decision() {
    return this.engine.currentDecision(this.s);
  }
  paatcRolls() {
    return this.events.filter((e) => e.type === 'dice.rolled' && /PAATC/.test(String((e.payload as { label?: string }).label)));
  }
}

describe('D7.21 with A12.41: the combined PAATC is a PAATC against that vehicle', () => {
  it('the concealed 4-6-7 passes the A12.41 PAATC when the T-34 enters; its CC Reaction Fire takes no second PAATC', () => {
    // PAATC DR 4+3 = 7 passes at Morale Level 7. Then the CC Reaction Fire DR 5+5 = 10 vs CCV 5: no effect.
    const b = bed([4, 3, 5, 5]);
    const r = new Run(b.engine, b.state).go({ type: 'vmove.start', vehicle: 't34' });
    while (r.decision?.kind === 'firstFire') r.go({ type: 'defPass' });
    r.go({ type: 'move.step', to: 'zK5' });
    expect(r.decision?.kind).toBe('asl.cz.window');
    r.go({ type: 'cz.window', choice: { yes: false } });
    expect(r.events.filter((e) => e.type === 'asl.cz.paatc').map((e) => (e.payload as { passed: boolean }).passed)).toEqual([true]);
    expect(r.s.pieces['g1']!.tags['paatc_t34']).toBe(true);
    expect(r.decision?.kind).toBe('firstFire');
    expect(b.engine.legalActions(r.s, 'ge').some((a) => a.type === 'reactionFire' && (a as { unit?: string }).unit === 'g1')).toBe(true);
    r.go({ type: 'reactionFire', unit: 'g1' });
    expect(r.paatcRolls()).toHaveLength(1);
    expect(r.events.filter((e) => e.type === 'sk3.paatc')).toEqual([]);
    expect(r.events.some((e) => e.type === 'sk3.cc.vsVehicle')).toBe(true);
  });

  it('the record lasts the Player Turn only: gone when the next Player Turn begins', () => {
    const b = bed([4, 3]);
    const r = new Run(b.engine, b.state).go({ type: 'vmove.start', vehicle: 't34' });
    while (r.decision?.kind === 'firstFire') r.go({ type: 'defPass' });
    r.go({ type: 'move.step', to: 'zK5' });
    r.go({ type: 'cz.window', choice: { yes: false } });
    expect(r.s.pieces['g1']!.tags['paatc_t34']).toBe(true);
    // End the Player Turn: pass every decision, end every phase.
    for (let i = 0; i < 200 && r.s.attacker !== 'ge'; i++) {
      const d = r.decision!;
      const legal = b.engine.legalActions(r.s, d.owner);
      const pick = legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'vmove.end' || a.type === 'move.end') ?? legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => /pass|skip|none|decline/i.test(a.type)) ?? legal[0]!;
      r.go(pick as unknown as Record<string, unknown>);
    }
    expect(r.s.pieces['g1']?.tags['paatc_t34']).toBeUndefined();
  });
});
