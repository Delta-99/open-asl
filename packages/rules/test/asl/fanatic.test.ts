import { describe, expect, it } from 'vitest';
import type { RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/* Fanaticism (ASLRB A10.8, A.18, A1.32, A7.9, A11.6, A19.12) by the scenario's `fanatic` SSR. */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const SSR = [{ module: 'fanatic', params: { side: 'ru', defs: ['ru.458'] }, text: 'The Russian 4-5-8s are Fanatic (A10.8).' }];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 1 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 1 }], ssr: SSR as ScenarioDef['ssr'] };
const RU_GE: Partial<ScenarioDef> = { ...GE_RU, firstSide: 'ru' };

const game = (pieces: PieceSpec[], opts: { dice?: number[]; startPhase?: string; scenario?: Partial<ScenarioDef>; leaderCreation?: string } = {}) =>
  makeEngine({ board: 'u', scenario: opts.scenario ?? GE_RU, modules: ASL, startPhase: opts.startPhase ?? 'PFPh', pieces, ...(opts.dice ? { dice: opts.dice } : {}), ...(opts.leaderCreation ? { tables: { leaderCreation: () => opts.leaderCreation! } } : {}) });
const morale = (engine: ReturnType<typeof game>['engine'], s: ReturnType<typeof game>['state'], unit: string) => engine.env(s).query('unit.morale', { unit }, 0);

describe('A10.8: Fanatic units', () => {
  it('the SSR makes the 4-5-8 Fanatic as it is set up, not the 4-4-7; Morale +1 on both sides, never above 10 (A.18)', () => {
    const { engine, state } = game([
      { id: 'f', def: 'ru.458', side: 'ru', hex: 'uB2' },
      { id: 'fb', def: 'ru.458', side: 'ru', hex: 'uB3', tags: { broken: true } },
      { id: 'n', def: 'ru.447', side: 'ru', hex: 'uB4' },
      { id: 'l', def: 'ru.L92', side: 'ru', hex: 'uB5', tags: { fanatic: true } },
    ]);
    expect(state.pieces['f']!.tags['fanatic']).toBe(true);
    expect(state.pieces['n']!.tags['fanatic']).toBeUndefined();
    expect(morale(engine, state, 'f')).toBe(9);
    expect(morale(engine, state, 'fb')).toBe(9);
    expect(morale(engine, state, 'n')).toBe(7);
    expect(morale(engine, state, 'l')).toBe(10);
  });

  it('is not subject to Cowering (A7.9) or PAATC (A11.6)', () => {
    const { engine, state } = game([{ id: 'f', def: 'ru.458', side: 'ru', hex: 'uJ4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }], { scenario: RU_GE, dice: [3, 3] });
    const t = act(engine, state, { type: 'fire', decl: { units: ['f'], sw: [], target: 'uJ6' } });
    expect((t.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { cowered: boolean }).cowered).toBe(false);
    expect(engine.env(state).query('paatc.exempt', { unit: 'f' }, false)).toBe(true);
    expect(engine.env(state).query('paatc.exempt', { unit: 'g' }, false)).toBe(false);
  });

  it('Replaced, it stays Fanatic (A19.13, A15.3), with its broken Morale +1; it is not Disrupted', () => {
    // A German 4-6-7 in uJ6 fires at the 4-5-8 in uJ4: 1+2 is a 2MC; 6+5 +2 = 13 fails by 4 > ELR 1.
    const { engine, state } = game([{ id: 'f', def: 'ru.458', side: 'ru', hex: 'uJ4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }], { dice: [1, 2, 6, 5] });
    const s = act(engine, state, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uJ4' } }).state;
    expect(s.pieces['f']).toMatchObject({ defId: 'ru.447', tags: { broken: true, fanatic: true } });
    expect(s.pieces['f']!.tags['disrupted']).toBeUndefined();
    expect(morale(engine, s, 'f')).toBe(8);
  });

  it('a leader created by a Fanatic MMC is Fanatic (A10.8, A18.2)', () => {
    // RPh: the Wind Change DR (3+4); the broken 4-5-8 self-rallies on an Original 2 (the ATTACKER's one MMC), then the
    // Leader Creation dr.
    const { engine, state } = game([{ id: 'f', def: 'ru.458', side: 'ru', hex: 'uJ4', tags: { broken: true } }], { scenario: RU_GE, startPhase: 'RPh', dice: [3, 4, 1, 1, 1], leaderCreation: 'ru.L81' });
    const t = act(engine, state, { type: 'rally.selfRally', unit: 'f' });
    const created = (t.events.find((e) => e.type === 'sk1.leaderCreation')!.payload as { leader: string }).leader;
    expect(t.state.pieces[created]).toMatchObject({ defId: 'ru.L81', tags: { fanatic: true } });
  });

  it('a Fanatic HS and one that is not Recombine into a squad that is not Fanatic (A1.32)', () => {
    const recombine = (secondFanatic: boolean) => {
      const { engine, state } = game([{ id: 'h1', def: 'ru.226', side: 'ru', hex: 'uN6', tags: { fanatic: true } }, { id: 'h2', def: 'ru.226', side: 'ru', hex: 'uN6', ...(secondFanatic ? { tags: { fanatic: true } } : {}) }, { id: 'k', def: 'ru.L92', side: 'ru', hex: 'uN6' }], { scenario: RU_GE, startPhase: 'RPh', dice: [3, 4] });
      return act(engine, state, { type: 'rally.recombine', units: ['h1', 'h2'], leader: 'k' });
    };
    const mixed = recombine(false);
    expect(mixed.state.pieces['h1']!.defId).toBe('ru.426');
    expect(mixed.state.pieces['h1']!.tags['fanatic']).toBeUndefined();
    const both = recombine(true);
    expect(both.state.pieces['h1']!.tags['fanatic']).toBe(true);
  });

  it('across turns: Replaced and broken in the German PFPh, it self-rallies on its Fanatic Morale, fires without Cowering and moves', () => {
    // 2MC on 1+2; 6+5 +2 = 13 fails by 4. The Russian RPh: the Wind Change DR (3+4); the self-rally (the ATTACKER's one MMC)
    // on 2+2 +4 DM = 8 ≤ 8 (the 4-4-7's broken 7, +1 Fanatic). The Russian PFPh: it fires on 3+3, doubles: no Cowering.
    // In the stone building uJ4 (so it need not rout), two German 4-6-7 (8 FP) fire: 1+2 +3 TEM on the 8 column is a 2MC.
    const { engine, state } = makeEngine({ board: 'u', terrain: { uJ4: { terrain: 'building-stone' } }, scenario: GE_RU, modules: ASL, startPhase: 'PFPh', dice: [1, 2, 6, 5, 3, 4, 2, 2, 3, 3], pieces: [{ id: 'f', def: 'ru.458', side: 'ru', hex: 'uJ4' }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uJ6' }, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uJ6' }] });
    let s = act(engine, state, { type: 'fire', decl: { units: ['g', 'g2'], sw: [], target: 'uJ4' } }).state;
    expect(s.pieces['f']!.tags).toMatchObject({ broken: true, fanatic: true });
    s = until(engine, s, 'RPh', 'ru');
    s = act(engine, s, { type: 'rally.selfRally', unit: 'f' }).state;
    expect(s.pieces['f']!.tags['broken']).toBeUndefined();
    s = until(engine, s, 'PFPh', 'ru');
    const t = act(engine, s, { type: 'fire', decl: { units: ['f'], sw: [], target: 'uJ6' } });
    expect((t.events.find((e) => e.type === 'sk1.fire.attack')!.payload as { cowered: boolean }).cowered).toBe(false);
    expect(t.state.pieces['f']!.tags['fanatic']).toBe(true);
    s = until(engine, t.state, 'PFPh', 'ge');
    expect(s.pieces['f']!.tags['fire']).toBeUndefined();
  });
});

/** Ends phases (passing every interrupt) until `phase` of `attacker`'s Player Turn. */
function until(engine: ReturnType<typeof game>['engine'], s0: ReturnType<typeof game>['state'], phase: string, attacker: string) {
  let s = s0;
  for (let i = 0; i < 300 && !(s.phase === phase && s.attacker === attacker); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick =
      legal.find((x) => x.type === 'defPass') ??
      legal.find((x) => x.type === 'move.end') ??
      legal.find((x) => x.type === 'endPhase') ??
      legal.find((x) => x.type === 'rally.done' || x.type === 'rout.volBreakDone' || x.type === 'advance.done') ??
      legal.find((x) => !x.type.startsWith('fire') && !x.type.startsWith('move') && !x.type.startsWith('advance.') && !x.type.startsWith('rout') && !x.type.startsWith('rally') && x.type !== 'defFire') ??
      legal[0]!;
    s = act(engine, s, pick).state;
  }
  expect(s.phase).toBe(phase);
  return s;
}
