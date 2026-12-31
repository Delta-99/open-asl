import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, inCoveredArc, nearestSpine, piecesModule, statics, turnModule, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';

/*
 * Vehicles, ordnance and weapons in a Fire Group (ASLRB A7.51, D3.5, D6.64, C2.29, A22.31, C13.21). Every vehicle in the
 * counter set is an AFV or armored car (no Carrier or armored halftrack, D6.64), so none joins a multi-unit FG; their MG and
 * IFE combine only with each other. Board u Open Ground, German PFPh: the firers in uG4, a Russian squad in uG6.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };

function check(pieces: PieceSpec[], decl: Record<string, unknown>) {
  const { engine, state } = makeEngine({ board: 'u', scenario: GE_RU, modules: ASL, startPhase: 'PFPh', pieces: [...pieces, { id: 'r', def: 'ru.447', side: 'ru', hex: 'uG6' }] });
  return valid(engine, state, decl);
}
const valid = (engine: Engine, s: GameState, decl: Record<string, unknown>) =>
  engine.validate(s, { type: 'fire', decl: { units: [], sw: [], target: 'uG6', ...decl }, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
/** The hexspine from uG4 whose Covered Arc holds uG6. */
function caToward(): number {
  const probe = makeEngine({ board: 'u', pieces: [] });
  const map = statics(probe.engine.env(probe.state)).map;
  const [a, b] = [map.hex('uG4')!.cube, map.hex('uG6')!.cube];
  return inCoveredArc(a, 0, b) ? 0 : nearestSpine(a, 0, b)!;
}

describe('A7.51: ordnance, IFE and vehicles in a Fire Group', () => {
  it('a tank\'s MG never joins Infantry (only a Carrier\'s or armored halftrack\'s may); its MGs may combine with each other (D3.5, D6.64)', () => {
    const ca = caToward();
    const pieces: PieceSpec[] = [
      { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'uG4', tags: { vca: ca, ca } },
      { id: 'pz.cmg', def: 'ge.pzivf2.cmg', side: 'ge', heldBy: 'pz' },
      { id: 'pz.bmg', def: 'ge.pzivf2.bmg', side: 'ge', heldBy: 'pz' },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uG4' },
    ];
    expect(check(pieces, { units: ['g'], sw: ['pz.cmg'] })).toMatch(/Only a Carrier or armored halftrack may join its MGs/);
    expect(check(pieces, { sw: ['pz.cmg', 'pz.bmg'] })).toBeNull();
  });

  it('a Gun firing IFE forms no Fire Group, with its own crew\'s FP included (C2.29)', () => {
    const ca = caToward();
    const pieces: PieceSpec[] = [
      { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uG4' },
      { id: 'gun', def: 'br.AA40L', side: 'ge', heldBy: 'c', tags: { ca } },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uG4' },
    ];
    expect(check(pieces, { units: ['g'], sw: ['gun'] })).toMatch(/Gun firing IFE may not form a Fire Group/);
    expect(check(pieces, { units: ['c'], sw: ['gun'] })).toMatch(/crew firing a weapon forfeits its own FP|may not form a Fire Group/);
    expect(check(pieces, { sw: ['gun'] })).toBeNull();
  });

  it('ordnance SW never fire on the IFT in a Fire Group: a Panzerfaust or a mortar has its own To Hit shot', () => {
    const pieces: PieceSpec[] = [
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uG4' },
      { id: 'pf', def: 'ge.PF', side: 'ge', heldBy: 'g' },
    ];
    expect(check(pieces, { units: ['g'], sw: ['pf'] })).toBeTruthy();
  });

  it('a FT combines with nothing (A22.31); an ATR joins an IFT Fire Group with 1 FP (C13.21)', () => {
    const ft: PieceSpec[] = [
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uG5' },
      { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'g' },
      { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uG5' },
    ];
    expect(check(ft, { units: ['g2'], sw: ['ft'] })).toMatch(/FT may not combine with any other attack/);
    const atr: PieceSpec[] = [
      { id: 'q', def: 'ru.447', side: 'ge', hex: 'uG4' },
      { id: 'atr', def: 'ru.ATR', side: 'ge', heldBy: 'q' },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'uG4' },
    ];
    expect(check(atr, { units: ['g', 'q'], sw: ['atr'] })).toBeNull();
  });
});
