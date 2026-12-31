import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import { pieceLabel } from '@asl/rules';
import { describeEvents } from '../src/game/describe';
import { dcThrowEntries } from '../src/game/demolition';
import { molEntries } from '../src/game/molotov';
import { ftWreckHint } from '../src/game/ftTarget';
import { ruleCite } from '../src/game/ruleCites';
import { t } from '../src/i18n';

/*
 * Wording that names the right thing:
 * - a SW shot found to have no LOS (A6.11) "has fired for nothing", with no talk of a Gun;
 * - Cowering (A7.9) marks a unit as having fired, its SW with it;
 * - a MOL, a Thrown DC or a FT at a wreck (D10.1, A22.612, A23.5, A22.34) has no crew to promise an attack on, and a wreck
 *   never moves;
 * - a DC Thrown by Cavalry (A23.6): +4 on its own Location "Thrown by Cavalry", which rides no AFV;
 * - Double Time for part of a stack cites A4.5/A4.51 in full ASL, SK1 3.3 in the Starter Kit;
 * - a move taken back after a Gallop or a Double Time was logged says so, the Gallop's/Double Time's CX with it (A13.36, A4.5);
 * - a SW lost Bailing Out with its broken or eliminated Rider (D6.24) is told once, by its elimination line;
 * - the wheel hints shared by both rulesets cite the ASLRB in full ASL, their Starter Kit rule unchanged in the Starter Kit.
 */
function load(scenario: string, fixture: string): { g: ReturnType<typeof newGame>; s: GameState } {
  const g = newGame(scenarioById(scenario)!, `wording-${fixture}`);
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, fixture)) s = g.engine.submit(s, a).state;
  return { g, s };
}

describe('log and hint wording', () => {
  it('a BAZ shot with no LOS has fired for nothing, no Gun named', () => {
    const { g, s } = load('asl-testbed-transports-1943-pax', 'bazooka-no-room');
    const sq = Object.values(s.pieces).find((p) => p.defId === 'ru.447' && p.side === 'ru')!;
    const baz = { id: 'baz', defId: 'am.BAZ43', side: 'ru', loc: { kind: 'held' as const, by: sq.id }, tags: {} };
    const env2 = g.engine.env({ ...s, pieces: { ...s.pieces, baz } });
    const [line] = describeEvents(env2, [{ seq: 1, type: 'sk2.ordnance.noLos', payload: { weapon: 'baz', firer: sq.id, target: 'xQ5', blockedBy: 'a building', dr: [3, 4] } }] as never, 'ru');
    expect(line!.text).toMatch(/BAZ.*no LOS \(a building\) — it has fired for nothing/);
    expect(line!.text).not.toMatch(/Gun/);
  });

  it('Cowering marks the unit as having fired, its SW with it', () => {
    const { g, s } = load('asl-testbed-transports-1943-pax', 'bazooka-no-room');
    const sq = Object.values(s.pieces).find((p) => p.defId === 'ru.447' && p.side === 'ru')!;
    const env = g.engine.env({ ...s, pieces: { ...s.pieces, ft: { id: 'ft', defId: 'ru.FT', side: 'ru', loc: { kind: 'held', by: sq.id }, tags: {} } } });
    const [line] = describeEvents(env, [{ seq: 1, type: 'asl.cower.marked', payload: { units: [sq.id], sw: ['ft'], among: [sq.id] } }] as never, 'ru');
    expect(line!.text).toMatch(/Cowers \(A7\.9\): Russian 4-4-7 marked as having fired, and its Russian FT with it/);
  });

  it('a DC Thrown by mounted Cavalry: +4 on its own Location "Thrown by Cavalry", with no AFV to spare', () => {
    const { g, s } = load('asl-testbed-deep-snow-cavalry', 'dc-cavalry');
    const env = g.engine.env(s);
    const name = (id: string) => pieceLabel(env, s.pieces[id]);
    const [e] = dcThrowEntries(env, 'xK7', 'prep', 'ru', () => null, name);
    expect(e!.hint).toMatch(/\+4 \(Thrown by Cavalry\), every unit there \(ASLRB A23\.6\)/);
    expect(e!.hint).not.toMatch(/AFV he is aboard/);
  });

  it('a MOL at a wreck: a kill sets it burning; no crew is named', () => {
    const { g, s } = load('asl-testbed-demolition-wreck', 'wreck-flame');
    const env = g.engine.env(s);
    const name = (id: string) => pieceLabel(env, s.pieces[id]);
    const sq = Object.values(s.pieces).find((p) => p.side === 'ru' && p.defId === 'ru.447' && p.loc.kind === 'hex' && p.loc.hex === 'uR4')!;
    const es = molEntries(env, { units: [sq.id], sw: [], target: 'uS5' }, 'prep', 'ru', () => null, name);
    const wreck = es.find((e) => /at the wreck of/.test(e.label));
    expect(wreck, es.map((e) => e.label).join(' | ')).toBeTruthy();
    expect(wreck!.live.length, wreck!.hint).toBeGreaterThan(0);
    expect(wreck!.hint).toMatch(/sets the wreck burning/);
    expect(wreck!.hint).not.toMatch(/crew/);
  });

  it('a Thrown DC at a wreck: a kill at half the Final TK# sets it burning; no crew is named', () => {
    const { g, s } = load('asl-testbed-demolition-wreck', 'wreck-flame');
    const env = g.engine.env(s);
    const name = (id: string) => pieceLabel(env, s.pieces[id]);
    const es = dcThrowEntries(env, 'uS5', 'prep', 'ru', () => null, name);
    const wreck = es.find((e) => /at the wreck of/.test(e.label));
    expect(wreck, es.map((e) => e.label).join(' | ')).toBeTruthy();
    expect(wreck!.hint).toMatch(/sets the wreck burning/);
    expect(wreck!.hint).not.toMatch(/crew/);
  });

  it('a FT at a wreck: a kill sets it burning; no crew, no moving DRM', () => {
    const { g, s } = load('asl-testbed-demolition-wreck', 'wreck-flame');
    const env = g.engine.env(s);
    const ft = Object.values(s.pieces).find((p) => p.side === 'ru' && /\.FT$/.test(p.defId))!;
    const wreck = Object.values(s.pieces).find((p) => p.loc.kind === 'hex' && p.loc.hex === 'uS5' && p.tags['wreck'])!;
    const hint = ftWreckHint(env, ft.id, wreck.id);
    expect(hint).toMatch(/sets the wreck burning/);
    expect(hint).not.toMatch(/crew|moving/);
  });

  it('a move cancelled after a Gallop or a Double Time says they and their CX are taken back; a plain cancel has no line', () => {
    const { g, s } = load('asl-testbed-deep-snow-cavalry', 'dc-cavalry');
    const env = g.engine.env(s);
    const ids = Object.values(s.pieces).filter((p) => p.side === 'ru' && p.loc.kind === 'hex').map((p) => p.id);
    const [unit, horse] = [ids[0]!, ids[1]!];
    const text = (payload: Record<string, unknown>) => describeEvents(env, [{ seq: 1, type: 'sk1.move.cancelled', payload }] as never, 'ru').map((l) => l.text);
    const [gallop] = text({ units: [unit], tags: { [horse]: ['cavGallop', 'cx'] } });
    expect(gallop).toMatch(/move cancelled: the Gallop of .* and its CX are taken back \(ASLRB A13\.36\)/);
    const [dt] = text({ units: [unit], tags: { [unit]: ['cx'] }, doubleTime: [unit] });
    expect(dt).toMatch(/move cancelled: the Double Time of .* and its CX are taken back \(ASLRB A4\.5\)/);
    expect(text({ units: [unit], tags: {} })).toEqual([]);
  });

  it('a DC lost Bailing Out with its broken holder is logged once', () => {
    const { g, s } = load('asl-testbed-deep-snow-cavalry', 'dc-cavalry');
    const env = g.engine.env(s);
    const hs = Object.values(s.pieces).find((p) => p.side === 'ru' && p.loc.kind === 'hex' && Object.values(s.pieces).some((w) => w.loc.kind === 'held' && w.loc.by === p.id && /\.DC$/.test(w.defId)))!;
    const dc = Object.values(s.pieces).find((w) => w.loc.kind === 'held' && w.loc.by === hs.id && /\.DC$/.test(w.defId))!;
    const lines = describeEvents(
      env,
      [
        { seq: 1, type: 'piece.eliminated', payload: { id: dc.id, reason: 'SW of a Rider broken or eliminated Bailing Out (ASLRB D6.24)' } },
        { seq: 2, type: 'asl.riders.bailOutSw', payload: { unit: hs.id, sw: dc.id, result: 'eliminated' } },
      ] as never,
      'ru',
    );
    const dcLines = lines.filter((l) => /DC/.test(l.text));
    expect(dcLines.map((l) => l.text)).toHaveLength(1);
    expect(dcLines[0]!.text).toMatch(/DC eliminated.*D6\.24/);
  });

  it('the FT and other shared wheel hints cite the ASLRB in full ASL, the Starter Kit rule in the Starter Kit', () => {
    expect(t('screen.fireWheel.ftHint', { rule: ruleCite('ft', true) })).toMatch(/no leader \(ASLRB A22\.2, A22\.31, A22\.32\)/);
    expect(t('screen.fireWheel.ftHint', { rule: ruleCite('ft', false) })).toMatch(/no leader \(SK1 4\.2\)/);
    expect(t('screen.fireWheel.ftPinned', { rule: ruleCite('ftPinned', true) })).toBe('A pinned unit cannot fire a FT (ASLRB A22.33)');
    expect(t('screen.fireWheel.ftPinned', { rule: ruleCite('ftPinned', false) })).toBe('A pinned unit cannot fire a FT (SK1 4.2)');
    const shared = [
      ['screen.fireWheel.blindHint', 'blindFire', {}],
      ['screen.vehicle.ceHint', 'vehicleCe', {}],
      ['screen.vehicle.repairHint', 'vehicleRepair', {}],
      ['screen.vehicleMove.enterAllHint', 'enterAll', {}],
      ['screen.woodsEntry.halfHint', 'woodsEntry', { bog: 'b', left: '1' }],
      ['screen.woodsEntry.allHint', 'woodsEntry', { bog: 'b' }],
      ['screen.roadOrWoods.roadHint', 'woodsRoad', {}],
      ['screen.roadOrWoods.woodsHint', 'woodsRoadWoods', {}],
      ['screen.roadOrWoods.roadRoutHint', 'woodsRoadRout', {}],
      ['screen.roadOrWoods.woodsRoutHint', 'woodsRoadRoutWoods', {}],
      ['screen.roadOrWoods.orchardRoadHint', 'orchardRoad', {}],
    ] as const;
    for (const [key, cite, vars] of shared) {
      expect(t(key, { ...vars, rule: ruleCite(cite, true) }), key).toMatch(/\(ASLRB [^)]*\)/);
      expect(t(key, { ...vars, rule: ruleCite(cite, true) }), key).not.toMatch(/SK[14] /);
      expect(t(key, { ...vars, rule: ruleCite(cite, false) }), key).toMatch(/\(SK[14] [^)]*\)/);
    }
  });

  it('Double Time for part of a stack cites A4.5/A4.51 in full ASL', () => {
    expect(t('screen.infantryMove.dtSomeHint', { rule: ruleCite('doubleTime', true) })).toMatch(/\(ASLRB A4\.5, A4\.51\)$/);
    expect(t('screen.infantryMove.dtSomeHint', { rule: ruleCite('doubleTime', false) })).toMatch(/\(SK1 3\.3\)$/);
  });
});
