import { describe, expect, it } from 'vitest';
import { c3BasicTh, c4Mods, heavyPayloadDrm, ordnanceOf, statics, type FireAttackCtx, type GunDef } from '@asl/rules';
import { ASL_TESTBED_ORDNANCE_SCENARIO, newGame } from '../src';

/*
 * The C3 To Hit Table and the C4 modifications (ASLRB C3.3, C4.1-C4.5) against the Starter Kit's To Hit Chart, which
 * prints one row per Gun class with C4 already applied: for every Gun and vehicle MA in the counters, at every range the
 * chart covers, C3's Basic TH# plus C4 gives the chart's number, black and red. The chart's Infantry 1-2 hex cells fold
 * in Case L (C6.3) and are left out; a single printed number on a nationality that always uses red TH# (A25.11: the
 * Russian, Italian and Minor charts print their red cells alone) is read as red.
 */
const RED_ONLY = new Set(['ru', 'it', 'al', 'ax']);

describe('the C3 To Hit Table plus C4 against the Starter Kit chart (ASLRB C3.3, C4.5)', () => {
  it('agrees for every Gun and vehicle MA at 3-24 hexes (Infantry) and 1-24 hexes (Vehicle, Area)', () => {
    const g = newGame(ASL_TESTBED_ORDNANCE_SCENARIO, 'c3');
    const env = g.engine.env(g.state);
    const st = statics(env);
    const defs = new Map<string, GunDef>();
    for (const d of Object.values(st.counters)) {
      if (d.kind === 'gun') defs.set(d.id, d as GunDef);
      if (d.kind === 'vehicle') {
        const gun = ordnanceOf(env, { id: 'x', defId: d.id, side: 'x', loc: { kind: 'offboard' }, tags: {} } as never);
        if (gun && gun.type !== 'MG') defs.set(d.id, gun);
      }
    }
    expect(defs.size).toBeGreaterThan(40);
    const mismatches: string[] = [];
    for (const def of defs.values()) {
      for (const tt of ['ITT', 'VTT', 'ATT'] as const) {
        for (let range = tt === 'ITT' ? 3 : 1; range <= 24; range++) {
          let entry;
          try {
            entry = st.tables.toHit(def, tt, range);
          } catch {
            break;
          }
          if (!entry) continue;
          const mod = c4Mods({ def, ammo: 'HE', range }).reduce((a, m) => a + m.value, 0);
          const cells: [boolean, number][] = tt === 'ATT' ? [[true, entry.black]] : entry.red !== undefined ? [[false, entry.black], [true, entry.red]] : [[RED_ONLY.has(def.nationality) && range > 6, entry.black]];
          for (const [red, sk] of cells) {
            const asl = c3BasicTh(tt, range, red) + mod;
            if (asl !== sk) mismatches.push(`${def.id} ${tt} ${range}${red ? ' red' : ''}: chart ${sk}, C3+C4 ${asl}`);
          }
        }
      }
    }
    // The one difference: the chart's Russian 122L row takes no L modification beyond 12 hexes, which C4.12 gives every
    // L barrel; full ASL follows C4.12 (one more on the Modified TH# at 13-24 hexes).
    // An ATR Main Armament (the Carrier B's BATR, British Vehicle Note Q) is on C3's table (C13.2), whose black Vehicle number
    // at 7-12 hexes is 9 where the chart's ATR row prints 8 (below).
    // A Gun whose own row the chart lacks borrows its caliber's row for Target Types and FP (`toHitRow`): the T-34 M40's 76
    // the 76L row, the SU-152's 152 the 152* row. Full ASL applies only its own barrel's C4.1 modification, so beyond 12 hexes
    // it is one off the borrowed row, and never at 12 hexes or less.
    const borrowed = new Set(['ru.T34M40', 'ru.SU152']);
    const off = mismatches.filter((m) => borrowed.has(m.split(' ')[0]!));
    expect(off.filter((m) => { const [, , r] = m.split(' '); const d = Math.abs(Number(/C3\+C4 (-?\d+)/.exec(m)![1]) - Number(/chart (-?\d+)/.exec(m)![1])); return Number(r!.replace(/:$/, '')) <= 12 || d !== 1; })).toEqual([]);
    mismatches.splice(0, mismatches.length, ...mismatches.filter((m) => !borrowed.has(m.split(' ')[0]!)));
    const atrMa = new Set([...defs.values()].filter((d) => d.type === 'ATR').map((d) => d.id));
    expect(mismatches.filter((m) => atrMa.has(m.split(' ')[0]!))).toEqual([7, 8, 9, 10, 11, 12].map((r) => `br.carrb VTT ${r}: chart 8, C3+C4 9`));
    mismatches.splice(0, mismatches.length, ...mismatches.filter((m) => !atrMa.has(m.split(' ')[0]!)));
    const other = mismatches.filter((m) => !/^ru\.(AR122L|IS2) \w+ (1[3-9]|2[0-4]) red: chart (\d+), C3\+C4 (\d+)$/.test(m) || Number(/C3\+C4 (\d+)/.exec(m)![1]) - Number(/chart (\d+)/.exec(m)![1]) !== 1);
    expect(other).toEqual([]);
    expect(mismatches.length).toBe(72);
  });
});

describe('the ATR on the C3 table (ASLRB C13.2)', () => {
  it('the black C3 Vehicle number at 7-12 hexes is 9, where the Starter Kit\'s ATR row prints 8', () => {
    const g = newGame(ASL_TESTBED_ORDNANCE_SCENARIO, 'atr');
    const st = statics(g.engine.env(g.state));
    const atr = st.counters['ru.ATR'] as unknown as GunDef;
    expect(st.tables.toHit(atr, 'VTT', 9)?.black).toBe(8);
    expect(c3BasicTh('VTT', 9, false)).toBe(9);
  });
});

describe('Heavy Payload (ASLRB C.7)', () => {
  it('a CH of more than 36 FP is resolved on the 36 column at -1 per whole 8 FP beyond: 122mm -1, 152/155mm -3, 105mm none', () => {
    const g = newGame(ASL_TESTBED_ORDNANCE_SCENARIO, 'payload');
    const env = g.engine.env(g.state);
    // A weapon piece of each Gun, as the attack names it.
    const state = { ...g.state, pieces: { ...g.state.pieces } };
    for (const def of ['ru.AR122L', 'ru.AR152s', 'am.AR155_', 'ge.AR105']) state.pieces[def] = { id: def, defId: def, side: 'ru', loc: { kind: 'offboard' }, tags: {} } as never;
    const e = g.engine.env(state);
    const atk = (piece: string, ch = true) => ({ parts: [{ piece }], ordnance: { ch, ammo: 'HE' } }) as unknown as FireAttackCtx;
    expect(heavyPayloadDrm(e, atk('ru.AR122L'))?.drm).toBe(-1);
    expect(heavyPayloadDrm(e, atk('ru.AR152s'))?.drm).toBe(-3);
    expect(heavyPayloadDrm(e, atk('am.AR155_'))?.drm).toBe(-3);
    expect(heavyPayloadDrm(e, atk('ge.AR105'))).toBeNull();
    expect(heavyPayloadDrm(e, atk('ru.AR152s', false))).toBeNull();
    expect(env).toBeTruthy();
  });
});
