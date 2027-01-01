import { describe, expect, it } from 'vitest';
import { t } from '../src/i18n';
import { ruleCite, type RuleCite } from '../src/game/ruleCites';

/*
 * Close Combat, Rally, DM, Advance, Rout and the moving vehicle's MG and Motion prompts cite the rule of the game being
 * played: the Starter Kit rule as before, the ASLRB in full ASL (A11.12 one attack each barring sequential CC, A10.6 Rally,
 * A10.62 DM, A4.7 Advance, A10.5 Rout, A10.52 Low Crawl, A10.53 Interdiction, D2.4 Motion, D3.3 Bounding First Fire).
 */
const texts = (full: boolean): [string, string][] => {
  const r = (c: RuleCite) => ruleCite(c, full);
  return [
    ['ASLRB A11.12', t('screen.ccComposer.declare', { rule: r('ccOnce') })],
    ['ASLRB A11.12', t('screen.ccComposer.declareOvr', { title: 'OVR', rule: r('ccOnce') })],
    ['ASLRB D3.3, D2.42, D1.81-.83', t('screen.bff.fireMgsHint', { rule: r('bffMgs') })],
    ['ASLRB A10.5, A10.53', t('screen.routWheel.withLeaderWoundedHint', { rule: r('routLeader') })],
    ['ASLRB A10.5', t('screen.routWheel.selectHint', { rule: r('rout') })],
    ['ASLRB A10.5', t('screen.routAsk.rule', { rule: r('rout') })],
    ['ASLRB A10.5', t('screen.routComposer.mayStop', { rule: r('rout') })],
    ['ASLRB A10.5', t('screen.routComposer.oneAtATime', { title: 'Rout', rule: r('rout') })],
    ['ASLRB A10.5, A10.53', t('screen.routComposer.escortHint', { rule: r('routLeader') })],
    ['ASLRB A10.52', t('screen.routComposer.lowCrawlHint', { rule: r('lowCrawl') })],
    ['ASLRB D2.4', t('game.endPhaseGuard.motion', { count: 1, rule: r('vehicleMotionMp') })],
    ['ASLRB A10.6', t('game.endPhaseGuard.notRallied', { count: 2, rule: r('rally') })],
    ['ASLRB A10.62', t('game.endPhaseGuard.keepDm', { count: 1, rule: r('dm') })],
    ['ASLRB A10.62', t('game.dmChoice.removeHint', { rule: r('dm') })],
    ['ASLRB A4.7', t('game.endPhaseGuard.couldAdvance', { count: 3, rule: r('advance') })],
  ];
};

describe('full ASL prompts cite the ASLRB, Starter Kit ones the Starter Kit', () => {
  it('full ASL: each names its ASLRB rule and no Starter Kit rule', () => {
    for (const [cite, text] of texts(true)) {
      expect([')', ':', ';'].some((end) => text.includes(`(${cite}${end}`))).toBe(true);
      expect(text).not.toMatch(/SK[1-4] \d/);
    }
  });
  it('Starter Kit: the wording is as it was', () => {
    const sk = texts(false).map(([, text]) => text);
    expect(sk[0]).toBe('Drag your units and their targets into attack groups in the panel, then lock them in. Each unit attacks once and is attacked once (SK1 3.8).');
    expect(sk[2]).toMatch(/\(SK4 3\.3\.2\.2, 7\.8\)$/);
    expect(sk[9]).toMatch(/\(SK1 3\.6\)/);
    expect(sk[10]).toBe('1 vehicle in Motion must spend MP this phase, if only to stop (SK4 3.3.2).');
    expect(sk[12]).toMatch(/\(SK1 3\.1 g\)/);
    for (const text of sk) expect(text).not.toMatch(/\{rule\}|ASLRB A1[01]\.|ASLRB A4\.7|ASLRB D/);
  });
});

/*
 * The rest of the prompts, hints and log lines a full ASL game reaches: concealment (A12.1, A12.15, A12.16), ROF and
 * Residual FP (A9.2, A8.23, A8.24), the last First Fire chance (A8.1), Fire Groups (A7.5), SW use (A7.351-.352, A9.12),
 * SMOKE grenades (A24.1), stacks splitting (A4.2), the road bonus (B3.4, B14.6), vehicle start and CE (D2.12, D5.2-.31),
 * Rally (A10.6, A4.44), CC (A11.14, D7.21, A11.5), acquisition (C6.5, C6.51), DC Placement (A23.3, A11.6), Motion attempts
 * (D2.401), Manhandling (C10.3), reinforcements (A2.5, A2.52), MG rules (A9.12, A9.4, A9.6, A9.61, D3.7), the FT (A22.34,
 * D.8) and Deployment at setup (A2.9).
 */
const moreTexts = (full: boolean): [string, string][] => {
  const r = (c: RuleCite) => ruleCite(c, full);
  return [
    ['ASLRB A12.1', t('panels.stackInspector.statusConcealed', { rule: r('concealed') })],
    ['ASLRB A12.16', t('panels.stackInspector.cannotInspect', { rule: r('concealedInspect') })],
    ['ASLRB A12.16', t('game.counterNotes.unknown', { rule: r('concealedInspect') })],
    ['ASLRB A12.15', t('game.describe.concealLostWhyEntering', { rule: r('concealEntering') })],
    ['ASLRB A9.2, A8.23', t('panels.rofChoice.declineTitle', { weapon: 'MMG', residual: 4, hex: 'K4', rule: r('rofResidual') })],
    ['ASLRB A9.2, A8.24', t('panels.rofChoice.declineTitleBoth', { weapon: 'MMG', residual: 4, hex: 'K4', alsoResidual: 2, alsoHex: 'K5', rule: r('rofResidualSpray') })],
    ['ASLRB A9.2, A8.24', t('panels.rofChoice.declineTitleIn', { weapon: 'MMG', residual: 2, hex: 'K5', rule: r('rofResidualSpray') })],
    ['ASLRB A9.2, A8.24', t('panels.rofChoice.declineTitleSpray', { weapon: 'MMG', residual: 4, rule: r('rofResidualSpray') })],
    ['ASLRB A9.2, A8.23', t('screen.firstFire.rofChoice', { weapons: 'MMG', hex: 'K4', rule: r('rofResidual') })],
    ['ASLRB A9.2, A8.23', t('screen.rofResidual.hint', { weapons: 'MMG', hex: 'K4', rule: r('rofResidual') })],
    ['ASLRB A9.2, A8.23', t('screen.rofResidual.hintYours', { hex: 'K4', rule: r('rofResidual') })],
    ['ASLRB A8.1', t('screen.firstFire.ending', { hex: 'K4', fire: 'Fire', rule: r('lastChance') })],
    ['ASLRB A9.2, A7.53', t('screen.fireWheel.rofHint', { rule: r('rofAgain') })],
    ['ASLRB A8.3, A8.31', t('game.describe.rofFinal', { rule: r('rofFinal') })],
    ['ASLRB A7.5', t('game.fireSelection.notAdjacent', { rule: r('fireGroup') })],
    ['ASLRB A7.351-.352', t('screen.firePreview.firesWeapon', { unit: '2-3-8', rule: r('swOwnFp') })],
    ['ASLRB A9.12', t('game.fireSelection.leaderFinal', { rule: r('leaderSw') })],
    ['ASLRB A24.1', t('screen.smoke.reach', { kind: 'Smoke', rule: r('smokeReach') })],
    ['ASLRB A4.2', t('screen.panel.goingOn', { units: '4-6-7', waiting: '8-1', hex: 'K4', rule: r('splitMove') })],
    ['ASLRB A4.2', t('screen.panel.nowMoving', { units: '8-1', hex: 'K4', rule: r('splitMove') })],
    ['ASLRB B3.4', t('screen.moveComposer.roadBonus', { rule: r('roadBonus') })],
    ['ASLRB B14.6, B3.43', t('screen.roadOrWoods.orchardHint', { rule: r('orchardRoadClaim') })],
    ['ASLRB D2.12', t('screen.vehicleMove.hullStartFirst', { rule: r('vehicleStart') })],
    ['ASLRB D5.2, D5.3, D5.31', t('screen.vehicleSetup.ceHint', { rule: r('vehicleCeSetup') })],
    ['ASLRB A10.6, A4.44', t('screen.yourCall.rallyNothing', { rule: r('rallyNothing') })],
    ['ASLRB A11.14', t('panels.closeCombat.arrangeHint', { rule: r('ccArrange') })],
    ['ASLRB C6.51', t('screen.acq.hint', { gun: '75L', rule: r('acqScatter') })],
    ['ASLRB C6.5', t('game.describe.acqLostOwnFp', { unit: '2-2-8', rule: r('acqLost') })],
    ['ASLRB A23.3', t('screen.dcPending.rule', { rule: r('dcPlaced') })],
    ['ASLRB A23.3', t('screen.placeDc.hint', { rule: r('dcPlace'), ruleAfv: r('dcAfv') })],
    ['ASLRB A23.3, A11.6', t('screen.placeDc.hint', { rule: r('dcPlace'), ruleAfv: r('dcAfv') })],
    ['ASLRB D2.401', t('screen.firstFire.motionHint', { rule: r('motionAttempt') })],
    ['ASLRB D2.401', t('screen.motionFacing.hint', { vehicle: 'PzIVH', rule: r('motionAttempt') })],
    ['ASLRB C10.3', t('screen.manhandle.pushHint', { rule: r('manhandle') })],
    ['ASLRB C10.3', t('screen.manhandle.pushTurnHint', { rule: r('manhandle') })],
    ['ASLRB D7.21, A11.5', t('screen.reaction.withHint', { kind: 'squad', ccv: '5', rule: r('ccReactionWith') })],
    ['ASLRB D7.21, A11.5', t('screen.reaction.withHintLead', { kind: 'squad', ccv: '5', lead: -1, rule: r('ccReactionWith') })],
    ['ASLRB A2.5', t('game.endPhaseGuard.offBoardMph', { count: 2, rule: r('offboardEntry') })],
    ['ASLRB A2.5', t('game.endPhaseGuard.offBoardAph', { count: 1, rule: r('offboardEntry') })],
    ['ASLRB A2.52', t('game.fireSelection.offboardNoFire', { rule: r('offboardFire') })],
    ['ASLRB A9.12', t('game.mgRules.helpsHint', { rule: r('mgTwoSmc') })],
    ['ASLRB A9.4', t('game.describe.rowAreaMgLong', { fp: 2, column: 2, rule: r('mgLong') })],
    ['ASLRB A9.4', t('game.describe.rowAreaMgLongNoColumn', { fp: 1, rule: r('mgLong') })],
    ['ASLRB D3.7', t('game.describe.ccMgMalfunction', { vehicle: 'T-34', weapons: 'BMG', rule: r('ccMgMalf') })],
    ['ASLRB A22.34, D.8', t('screen.fireWheel.ftHexHint', { rule: r('ftHex') })],
    ['ASLRB A2.9', t('screen.setup.deployHint', { rule: r('deploySetup') })],
    ['ASLRB A9.6, A9.61', t('game.ordnance.mgVehicleHint', { range: 8, tk1: 8, tk6: 7, rule: r('mgVehicle') })],
    ['ASLRB A9.73, A15.23', t('game.fireSelection.destroyHintAsl')],
  ];
};

describe('the remaining prompts reached in full ASL cite the ASLRB', () => {
  it('full ASL: each names its ASLRB rule and no Starter Kit rule', () => {
    for (const [cite, text] of moreTexts(true)) {
      expect(text, text).toContain(cite);
      expect(text, text).not.toMatch(/SK[1-4] \d/);
    }
  });
  it('Starter Kit: the cite is the Starter Kit one, as before', () => {
    const sk = moreTexts(false).map(([, text]) => text);
    expect(sk[0]).toBe('Concealed (SK4 8.3)');
    expect(sk[3]).toBe('tried to enter a hex holding a concealed or hidden enemy (SK4 8.3.2, ASLRB A12.15)');
    expect(sk[5]).toMatch(/\(SK1 3\.3\.1; ASLRB A8\.24\)$/);
    expect(sk[14]).toBe('Not next to the fire group: each firing hex must be adjacent to another with a squad, HS or crew in it (SK1 3.2). Add a stack in between first');
    expect(sk[29]).toMatch(/\(SK1 4\.3; an enemy AFV there is the target: a PAATC first, SK4 4\.3\)$/);
    expect(sk[22]).toMatch(/\(ASLRB D2\.12; SK4 3\.3\)$/);
    for (const text of sk.slice(0, -1)) expect(text, text).toMatch(/SK[1-4] \d/);
    for (const text of sk) expect(text, text).not.toMatch(/\{rule|\{ruleAfv/);
  });
});

/*
 * Every English text that still names a Starter Kit rule outright is one a full ASL game never shows: the Japanese and
 * U.S.M.C. rules (Chapter G, not in full ASL), or a text with its own full ASL twin (`…Full`/`…Asl` keys, the wreck
 * dialog of SK4 3.3.2's one vehicle a hex, the Starter Kit's own concealment setup and RtPh prompts). A new text with a
 * Starter Kit number must either take `{rule}` from `ruleCites` or be added here with the reason it is Starter Kit only.
 */
const SK_ONLY = new Set([
  // Starter Kit concealment, with full ASL texts of their own (A12).
  'board.stackPeek.concealedOne', 'board.stackPeek.concealedOver', 'game.cz58Entries.skNotTerrain', 'game.describe.bounceConcealed',
  'panels.stackInspector.standInTitle', 'screen.concealSetup.sk', 'screen.cz.dropHint', 'screen.czRtph.hint',
  // Japanese and U.S.M.C. (SK4 8.1, 8.4): Chapter G is not in full ASL.
  'game.describe.banzaiDeclared', 'game.describe.banzaiImpulse', 'game.describe.banzaiTpbf', 'game.describe.jaHandToHand',
  'game.describe.jaLeaderDies', 'game.describe.jaLeaderPtc', 'game.describe.jaLeaderWounded', 'game.describe.jaStepReduced',
  'game.describe.jaStepReducedBroken', 'game.describe.replacedRally', 'game.describe.usmcDeployFailed', 'game.describe.usmcRecombined',
  'panels.stackInspector.statusBanzai', 'screen.banzaiDraft.hint', 'screen.banzaiDraft.hintNoTarget', 'screen.banzaiImpulse.endHint',
  'screen.banzaiWheel.chargeHint', 'screen.fireWheel.banzaiHint', 'screen.fireWheel.banzaiNowHint', 'screen.firstFire.banzaiOver',
  'screen.firstFire.banzaiOverOthers', 'screen.setupDeploy.usmc', 'screen.usmc.deployHint', 'screen.usmc.recombineHint',
  // Each has a full ASL twin key chosen by ruleset.
  'game.vehicleEntries.turnAndFire', 'screen.chit.destroyHint', 'screen.sw.destroyHint', 'screen.fireWheel.ftAfvHint',
  'screen.gunFire.intensiveCrewHint', 'screen.gunFire.intensiveHint', 'screen.gunFire.noIntensive', 'screen.gunTurn.hint',
  'screen.setupHide.gunHip', 'screen.setup.hipHint', 'screen.vehicleMove.bogHint', 'screen.vehicleMove.stayPutHint',
  // One vehicle a hex at the end of the MPh (SK4 3.3.2); full ASL overstacks (A5.2), so these never come up there.
  'screen.moveHover.friendlyVehicle', 'screen.vehicleMove.wreckHint', 'screen.wreckAsk.text',
  // The Charts reproduce the Starter Kit chart pages, with their own references.
  'charts.tkKey.he',
]);

describe('no English text a full ASL game shows names a Starter Kit rule outright', () => {
  it('every text with a Starter Kit number is on the Starter Kit-only list', async () => {
    const { areas, commercialAreas } = await Promise.all([import('../src/i18n/en'), import('../src/i18n/en/commercial')]).then(([a, b]) => ({ areas: a.areas, commercialAreas: b.commercialAreas }));
    const found: string[] = [];
    for (const [name, area] of Object.entries(areas)) {
      if (name in commercialAreas) continue;
      for (const [key, value] of Object.entries(area as Record<string, unknown>)) {
        const text = typeof value === 'string' ? value : Object.values(value as Record<string, string>).join(' ');
        if (/SK[1-4] \d/.test(text)) found.push(key);
      }
    }
    expect(found.filter((k) => !SK_ONLY.has(k))).toEqual([]);
    expect([...SK_ONLY].filter((k) => !found.includes(k))).toEqual([]);
  });
});
