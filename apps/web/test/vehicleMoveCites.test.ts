import { describe, expect, it } from 'vitest';
import { t } from '../src/i18n';
import { ruleCite } from '../src/game/ruleCites';

/*
 * The vehicle Movement Phase hints cite the rule of the game being played: SK4 3.3.2 in a Starter Kit game, the ASLRB in
 * full ASL (D2.17 Delay, D2.18 a higher-than-necessary entry MP, D2.4 Motion, D2.51 Mechanical Reliability, D12.1 wagons).
 */
const hints = (full: boolean) => [
  t('screen.moveComposer.enterHex', { enterHex: 'Enter hex', rule: ruleCite('vehicleEntryMp', full) }),
  t('screen.entryMp.help', { rule: ruleCite('vehicleEntryMp', full) }),
  t('screen.entryMp.helpMf', { rule: ruleCite('wagonEntryMp', full) }),
  t('screen.moveComposer.delayHow', { delay: 'Delay', s: 'S', rule: ruleCite('vehicleDelayMotion', full) }),
  t('screen.vehicleMove.delayHint', { rule: ruleCite('vehicleDelay', full) }),
  t('screen.vehicleMove.redMpHint', { rule: ruleCite('mechanicalReliability', full) }),
];

describe('vehicle movement hints cite the ruleset in play', () => {
  it('full ASL: the ASLRB D2 rule, never the Starter Kit', () => {
    const h = hints(true);
    for (const text of h) expect(text).not.toMatch(/SK4/);
    expect(h[0]).toMatch(/ASLRB D2\.18/);
    expect(h[2]).toMatch(/ASLRB D12\.1, D2\.18/);
    expect(h[3]).toMatch(/ASLRB D2\.17, D2\.4/);
    expect(h[4]).toMatch(/ASLRB D2\.17/);
    expect(h[5]).toMatch(/ASLRB D2\.51/);
  });
  it('Starter Kit: SK4 3.3.2, as before', () => {
    const h = hints(false);
    expect(h[0]).toMatch(/\(SK4 3\.3\.2\)/);
    expect(h[3]).toMatch(/\(SK4 3\.3\.2\)/);
    expect(h[4]).toMatch(/\(SK4 3\.3\.2\.2\)/);
  });
});

describe('Assault Movement and Double Time hints cite the ruleset in play', () => {
  it('ASLRB A4.61 and A4.5 in full ASL, SK1 3.3 in the Starter Kit', () => {
    expect(t('screen.moveComposer.assaultHint', { rule: ruleCite('assaultMove', true) })).toMatch(/^ASLRB A4\.61:/);
    expect(t('screen.moveComposer.doubleTimeHint', { rule: ruleCite('doubleTime', true) })).toMatch(/^ASLRB A4\.5, A4\.51:/);
    expect(t('screen.moveComposer.assaultHint', { rule: ruleCite('assaultMove', false) })).toMatch(/^SK1 3\.3:/);
  });
});
