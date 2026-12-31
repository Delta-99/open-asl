import { describe, expect, it } from 'vitest';
import { t } from '../src/i18n';
import { ruleCite } from '../src/game/ruleCites';
import { SMOKE_DISPENSER_MPH_ONLY } from '../src/game/vehicleEntries';

/*
 * Wheel and HUD hints cite the Starter Kit rule in a Starter Kit game and the ASLRB rule in a full ASL game; the Starter
 * Kit wording is unchanged.
 */
const both = (f: (full: boolean) => string) => ({ sk: f(false), full: f(true) });
const fullOnly = (s: string) => {
  expect(s).toMatch(/ASLRB [A-Z]\d/);
  expect(s).not.toMatch(/SK\d/);
};

describe('rule numbers by ruleset', () => {
  it('smoke dispensers and Smoke Mortars (SK4 7.5; ASLRB D13.2, D13.3, D13.32)', () => {
    const mph = both((f) => t(SMOKE_DISPENSER_MPH_ONLY, { rule: ruleCite('smokeUse', f) }));
    expect(mph.sk).toBe("Only in the Movement Phase (SK4 7.5): in your own as the AFV moves (1 MP), or in the enemy's after a move in its LOS, as Defensive First Fire; never once the AFV has fired that Player Turn");
    expect(mph.full).toContain('(ASLRB D13.2)');
    const disp = both((f) => t('screen.vehicleMove.smokeDispenserHint', { n: 7, rule: ruleCite('smokeFire', f) }));
    expect(disp.sk).toBe('DR ≤ 7 (+1 BU) places Dispersed Smoke (+2) in this hex for 1 MP; a miss costs nothing (SK4 7.5)');
    expect(disp.full).toContain('(ASLRB D13.2, D13.3)');
    const mortar = both((f) => t('screen.vehicleMove.smokeMortarHint', { rule: ruleCite('smokeMortar', f) }));
    expect(mortar.sk).toBe('Right-click a hex 1 to 3 hexes away in the AFV\'s LOS and choose "Smoke Mortar here"; outside the Turret Covered Arc the turret turns to it, paying Case A (SK4 7.5)');
    expect(mortar.full).toContain('(ASLRB D13.32)');
    const here = both((f) => t('screen.vehicleMove.smokeMortarHereHint', { n: 8, rule: ruleCite('smokeMortarFire', f) }));
    expect(here.sk).toBe('DR ≤ 8 (+1 BU, +2 if it has moved this turn, any Hindrance on the way, and Case A if the turret must turn to this hex) places Dispersed Smoke (+2) here; the turret turns only if it fires; in its own MPh it costs 1 MP, a miss costs nothing (SK4 7.5)');
    expect(here.full).toContain('(ASLRB D13.3, D13.32)');
    for (const x of [mph, disp, mortar, here]) fullOnly(x.full);
  });

  it('a vehicle\'s "fire MGs" (SK4 7.8; ASLRB D1.81-.83, D3.51)', () => {
    const mgs = both((f) => t('screen.vehicleFire.mgsHint', { rule: ruleCite('vehicleMgs', f) }));
    expect(mgs.sk).toBe('BMG through the hull arc, CMG through the turret arc, AAMG only CE; then pick the target. A target outside an arc turns the hull for the BMG (the turret riding round with it) and the turret for the CMG first; firing together, the attack pays the worst Covered Arc DRM (SK4 7.8)');
    expect(mgs.full).toContain('(ASLRB D1.81-.83, D3.51)');
    fullOnly(mgs.full);
  });

  it('the Panzerfaust check and shots left (SK4 4.4.2; ASLRB C13.31)', () => {
    const one = both((f) => t('screen.pfWay.left', { count: 1, rule: ruleCite('pfCheck', f) }));
    const many = both((f) => t('screen.pfWay.left', { count: 4, rule: ruleCite('pfCheck', f) }));
    const hud = both((f) => t('hud.hud.pfTitle', { side: 'German', left: 2, cap: 6, rule: ruleCite('pfCheck', f) }));
    expect(one.sk).toBe('1 PF shot left this scenario; a PF check dr ≤ 3 first (SK4 4.4.2), then pick the target hex');
    expect(many.sk).toBe('4 PF shots left this scenario; a PF check dr ≤ 3 first (SK4 4.4.2), then pick the target hex');
    expect(hud.sk).toBe('Panzerfaust shots the German side has left: 2 of 6 this scenario (SK4 4.4.2; a shot is used when a PF check finds one)');
    for (const x of [one, many, hud]) {
      expect(x.full).toContain('ASLRB C13.31');
      fullOnly(x.full);
    }
  });

  it('a SW under its holder\'s First Fire marker (SK4 3.3.3; ASLRB A8.1, A8.4)', () => {
    const held = both((f) => t('screen.gunFire.swHolderFirstFire', { sw: 'PSK', rule: ruleCite('swHolderFirstFire', f) }));
    expect(held.sk).toBe('The unit holding the PSK is marked First Fire, and the PSK with it (SK4 3.3.3); a SW cannot use Intensive Fire');
    expect(held.full).toContain('(ASLRB A8.1, A8.4)');
    fullOnly(held.full);
  });

  it('a Gun firing again: Intensive Fire and its IFE (SK4 3.3.1, 3.3.3, 6.8; ASLRB A8.3-.41, C2.29, C5.6)', () => {
    const again = both((f) => t('screen.gunFire.againIntensiveHint', { rule: ruleCite('gunAgainIntensive', f) }));
    expect(again.sk).toBe('A Gun marked First Fire fires again only as Intensive Fire (SK4 3.3.3)');
    expect(again.full).toContain('(ASLRB A8.41, C5.6)');
    const adj = both((f) => t('screen.gunFire.ifeAdjacentHint', { rule: ruleCite('ifeFinal', f) }));
    expect(adj.sk).toBe('Marked First Fire: its IFE fires at an adjacent unit at half FP (doubled for PBF), B# -2 (SK4 3.3.3, 6.8)');
    expect(adj.full).toContain('(ASLRB A8.4, C2.29)');
    const fpf = both((f) => t('screen.gunFire.ifeFpfHint', { rule: ruleCite('ifeFpf', f) }));
    expect(fpf.sk).toBe('Final Protective Fire like a MG: half FP (doubled for PBF), B# -2; then its crew takes a NMC on the original DR (SK4 3.3.1, 6.8)');
    expect(fpf.full).toContain('(ASLRB A8.31, C2.29)');
    const sff = both((f) => t('screen.gunFire.ifeSffHint', { rule: ruleCite('ifeSff', f) }));
    expect(sff.sk).toBe('Subsequent First Fire like a MG: half FP, B# -2; not Intensive Fire (SK4 6.8)');
    expect(sff.full).toContain('(ASLRB A8.3, C2.29)');
    for (const x of [again, adj, fpf, sff]) fullOnly(x.full);
  });
});
