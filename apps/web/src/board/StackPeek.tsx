import { GAME_EXTENSION as ext } from '../commercial';
import { CounterPortrait } from '../game/CounterPortrait';
import { guardLine, prisonerLines } from '../game/prisoners';
import { controlLine, victoryLines } from '../game/victory';
import { hobLines, woundMarker, woundedHeroFace } from '../game/heatOfBattle';
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import type { HexId, Piece, PieceId, QueryEnv } from '@asl/engine';
import { CAV_GALLOP, CAV_HORSE, CHARGED, bypassTargets, isWagon, pairOf, isArmoredCupola, tempCrewOf, isLax, isCz, czAt, locKey, realConcealedAt, bunkerTrenches, controlState, hexName, laborLoc, pillboxLoc, entrenchmentAt, entrenchmentName, haltedUnits, isEntrenched, lastMineAttacks, roadblockObstacles, stunLabel } from '@asl/rules';
import { smc, statics, AMMO_NAME, smokeDispenserLabel, acquisitionsAt, ammoOut, defOf, fireAt, fireMarker, fireNumbers, fortCounters, fortKindName, gunIdent, isWeaponDef, locationsOf, moveState, parseLabor, rubbleAt, shownFireMarker, smokeDrm, smokeGrenades, stackOrder, swHeldBy, terrainOf, windOf, type Statics, type VehicleDef } from '@asl/rules';
import { banzaiMarker, counterFace, counterImage, cxMarker, markerImage } from '../game/assets';
import { ownCzNote, qmarkArt, standInNote } from '../game/cz58Entries';
import { fortMarker } from '../panels/FortTray';
import { identCss } from './ident';
import { pieceLabel } from '../game/describe';
import { vcGroupOf } from '../game/vcGroup';
import { StunCase } from '../game/StunCase';
import { grenadeChits, smoke58Chits } from '../game/smoke';
import { HexArt, type ArtPlacement } from './HexArt';
import { lanePeekLines } from '../game/mgRules';
import { molCardLine } from '../game/molotov';
import { setDcCardLine } from '../game/demolition';
import { blanksBeneath, isUninspectedStandIn, type LastSeenBook } from '../game/lastSeen';
import { UninspectedRow } from '../panels/UninspectedCard';
import { hwCardLines } from '../game/humanWave';
import { commissarCardLines } from '../game/commissar';
import { elrCardLines, nationalityCardLines } from '../game/nationality';
import { alliedCardLines, gurkhaHthMarkers } from '../game/gurkha';
import { t, type MessageKey } from '../i18n';
import { spineCompass } from '../game/weatherView';
import { hdCardLine } from '../game/hdUi';
import { hasSchuerzen } from '@asl/rules';
import { passengersNote, ridersNote } from '../game/ridersUi';
import { cargoNote } from '../game/lvtCargo';
import { screensNote } from '../game/amphibianUi';
import { platoonNotes } from '../game/platoonUi';
import { disabledCite } from '../game/disabledCite';

/** A counter that is not Infantry (a weapon, a vehicle): no Lax status. */
const mmcLess = (env: QueryEnv, p: Piece) => { const k = defOf(env, p).kind; return k !== 'squad' && k !== 'hs' && k !== 'crew' && k !== 'leader'; };

interface Props {
  env: QueryEnv;
  hex: HexId;
  /** Anchor in board-pane pixels (the pointer when the card opened). */
  at: { x: number; y: number };
  /** Board pane size, to keep the card on screen. */
  bounds: { w: number; h: number };
  /** The boards as placed and the view rotation, to draw the hex's own artwork (none: no picture). */
  placements?: ArtPlacement[];
  rotation?: number;
  /**
   * Interactive card: the pointer may move onto it, chits can be clicked to select them and
   * right-clicked for their own actions. Without it the card is a passive peek.
   */
  interactive?: {
    selected: Set<PieceId>;
    /** Which chits may be selected (the acting side's). */
    selectable(p: Piece): boolean;
    onToggle(id: PieceId): void;
    onChitContextMenu(p: Piece, at: { x: number; y: number }): void;
    onEnter(): void;
    onLeave(): void;
    /** Close the card (its ✕, or Esc): it stays away until the pointer moves to another hex. */
    onClose?(): void;
  };
  /** What this seat was last shown of the enemy stacks it may not inspect (full ASL A12.16). */
  lastSeen?: LastSeenBook;
}

/** A vehicle's facing, by spine direction (0 to 5): its compass point as the compass rose shows it, "?" when unknown. */
const spineName = (env: QueryEnv, dir: number): string => (Number.isInteger(dir) && dir >= 0 && dir < 6 ? spineCompass((env.statics as Statics).scenario, dir) : '?');

/** A vehicle's vehicular MGs (SK4 7.8) and their state: pieces held by the vehicle, never drawn themselves. */
function vehicleMgStates(env: QueryEnv, p: Piece): { type: string; name: string; state: 'malfunctioned' | 'disabled' | null; fire: ReturnType<typeof fireMarker> }[] {
  if (p.tags['vca'] === undefined) return [];
  return swHeldBy(env.state, p.id).flatMap((w) => {
    const d = defOf(env, w);
    if (d.kind !== 'sw' || !d.fixed) return [];
    // Full ASL: a secondary AAMG is a MG of its own beside the MA AAMG (ASLRB U.S. Multi-Applicable Vehicle Notes E, H, I).
    const name = d.secondaryAamg ? t('board.stackPeek.secondaryAamgName') : d.type;
    return [{ type: d.secondaryAamg ? 'AAMG2' : d.type, name, state: w.tags['mgDisabled'] ? ('disabled' as const) : w.tags['malf'] ? ('malfunctioned' as const) : null, fire: fireMarker(w) }];
  });
}

/** A weapon's fire counter as the peek names it, with its marker art. */
const WEAPON_FIRE = {
  prep: { label: 'board.stackPeek.prepFire', marker: 'FirePrep' },
  adv: { label: 'board.stackPeek.advancingFire', marker: 'FireAdv' },
  first: { label: 'board.stackPeek.firstFire', marker: 'First' },
  final: { label: 'board.stackPeek.finalFire', marker: 'Final' },
  bff: { label: 'board.stackPeek.boundingFirstFire', marker: 'FireBnd' },
} as const satisfies Record<string, { label: MessageKey; marker: string }>;
type WeaponFire = (typeof WEAPON_FIRE)[keyof typeof WEAPON_FIRE];

/**
 * Status of a counter: the marker chit that sits on it on the board (if any) and a label.
 */
export type Status = { label: string; marker?: string };
/** A Labor task's kind as the peek words it, with its Location (`flame:uK4` → "the Flame in K4"). */
const LABOR_TASK = { flame: 'board.stackPeek.laborFlame', entrench: 'board.stackPeek.laborEntrench', manhandle: 'board.stackPeek.laborManhandle' } as const satisfies Record<string, MessageKey>;
type LaborTask = (typeof LABOR_TASK)[keyof typeof LABOR_TASK];

export function statusOf(env: QueryEnv, p: Piece): Status[] {
  const tags = p.tags;
  // A wreck is an eliminated vehicle (SK4 7.4): what it had as a vehicle (Motion, a malfunctioned MA or MG...) went
  // with it.
  // Full ASL: a burning one under its Blaze counter (ASLRB B25.14).
  // Full ASL: a scrounged wreck may not be scrounged again (ASLRB D10.5).
  if (tags['vca'] !== undefined && tags['wreck']) return [tags['burning'] ? { label: t('board.stackPeek.burningWreck'), marker: 'Blaze' } : { label: t('board.stackPeek.wreck') }, ...(tags['scrounged'] === true ? [{ label: t('board.stackPeek.scrounged') }] : [])];
  const out: Status[] = [];
  if (tags['broken']) out.push({ label: t('board.stackPeek.broken') });
  // Removed at its owner's choice at the end of the Rally Phase (SK1 3.1 g).
  if (tags['dm']) out.push({ label: tags['dmRemove'] ? t('board.stackPeek.dmRemove') : t('board.stackPeek.dm'), marker: 'dm' });
  if (tags['pinned']) out.push({ label: t('board.stackPeek.pinned'), marker: 'pin' });
  // Full ASL Disruption and Fanaticism (ASLRB A19.12, A10.8).
  if (tags['disrupted']) out.push({ label: t('board.stackPeek.disrupted'), marker: 'Disrupted' });
  // Full ASL Prisoners (ASLRB A20.5, A20.51, A20.54): what a prisoner or Unarmed unit is, and a Guard's charge.
  for (const label of prisonerLines(env, p)) out.push({ label });
  const guard = guardLine(env, p);
  if (guard) out.push({ label: guard });
  // Full ASL VP values and captures (ASLRB A26.212, A26.222, A20.1).
  for (const label of victoryLines(env, p)) out.push({ label });
  if (tags['fanatic']) out.push({ label: t('board.stackPeek.fanatic', { morale: String(env.query('unit.morale', { unit: p.id }, 0)) }), marker: 'Fanatic' });
  if (tags['cx']) out.push({ label: t('board.stackPeek.cx'), marker: cxMarker(defOf(env, p).nationality) });
  if (tags['malf']) out.push({ label: t('board.stackPeek.malfunctioned') });
  // A vehicle's own fire counter is its Main Armament's; its MGs' are listed with the vehicle's state below (SK4 7.8).
  const veh = tags['vca'] !== undefined;
  const fire = veh ? fireMarker(p) : shownFireMarker(p);
  /** A fire counter's name: a vehicle's is its Main Armament's ("MA First Fire"). */
  const fired = (label: string) => (veh ? t('board.stackPeek.weaponFire', { weapon: t('board.stackPeek.ma'), fire: label }) : label);
  // Only its SW has fired: its own FP is free until the phase ends (SK4 4.0).
  if ((fire === 'prep' || fire === 'adv') && !veh && !fireMarker(p) && !tags['ownFpForfeit'] && defOf(env, p).kind !== 'sw') out.push({ label: t('board.stackPeek.swFired'), marker: fire === 'adv' ? 'FireAdv' : 'FirePrep' });
  else if (fire === 'prep') out.push({ label: fired(t('board.stackPeek.prepFire')), marker: 'FirePrep' });
  else if (fire === 'adv') out.push({ label: fired(t('board.stackPeek.advancingFire')), marker: 'FireAdv' });
  if (fire === 'opp') out.push({ label: t('board.stackPeek.opportunityFire'), marker: 'FireBnd' });
  if (fire === 'first') out.push({ label: fired(t('board.stackPeek.firstFire')), marker: 'First' });
  if (fire === 'final') out.push({ label: fired(t('board.stackPeek.finalFire')), marker: 'Final' });
  // Full ASL: a wounded hero shows his back (no Wound counter, ASLRB A17.1); a heroic leader's is the "Wnd Heroic" (A15.21).
  if (tags['wounds']) {
    const marker = woundMarker(p);
    out.push({ label: t('board.stackPeek.wounded'), ...(marker ? { marker } : {}) });
  }
  // Full ASL Heat of Battle: heroes, heroic leaders, berserk units, a carried wounded man (ASLRB A15.2, A15.21, A15.4, A17.2).
  out.push(...hobLines(env, p));
  if (tags['ti']) out.push({ label: t('board.stackPeek.ti'), marker: 'TI' });
  // A FT or DC used this Player Turn: no other this Player Turn (ASLRB A22.3).
  if (tags['ftDcUsed'] !== undefined) out.push({ label: t('board.stackPeek.ftDcUsed') });
  // Full ASL Molotov Cocktails by special rule: its MOL Check need, and the check made this phase (ASLRB A22.6, A22.611).
  const mol = molCardLine(env, p.id);
  if (mol) out.push({ label: mol });
  // Full ASL: a Set DC, its detonator and NTC for its owner, what it is for the enemy (ASLRB A23.7, A23.72).
  const setDc = setDcCardLine(env, p);
  if (setDc) out.push({ label: setDc });
  // Full ASL: Wall Advantage over the wall hexsides (a roadblock) of its hex (ASLRB B9.32, B9.31).
  if (typeof tags['wa'] === 'string') out.push({ label: t('board.stackPeek.wallAdvantage') });
  const labor = parseLabor(tags['labor']);
  if (labor) {
    const task = (LABOR_TASK as Partial<Record<string, LaborTask>>)[labor.task.split(':')[0]!];
    const at = { drm: labor.drm, hex: hexName(env, laborLoc(labor.task)) };
    out.push({ label: task ? t(task, at) : t('board.stackPeek.laborAt', at), marker: labor.drm <= -2 ? 'Labor2' : 'Labor1' });
  }
  // Full ASL: a vehicle beneath a trench (ASLRB B27.52), or Hull Down behind a roadblock (B9.36, worked out per firer).
  if (p.loc.kind === 'hex' && defOf(env, p).kind === 'vehicle' && isEntrenched(p)) {
    const ent = entrenchmentAt(env, p.loc.hex);
    out.push({ label: t('board.stackPeek.vehicleBeneath', { entrenchment: ent ? entrenchmentName(ent) : t('board.stackPeek.trench') }), marker: 'Trench' });
  }
  // Full ASL: beneath the foxhole or trench of the hex, or on top of it (ASLRB B27.1, B27.13).
  if (p.loc.kind === 'hex' && defOf(env, p).kind !== 'vehicle') {
    const ent = entrenchmentAt(env, p.loc.hex);
    if (ent) out.push({ label: isEntrenched(p) ? t('board.stackPeek.beneath', { entrenchment: entrenchmentName(ent) }) : t('board.stackPeek.onTop', { entrenchment: entrenchmentName(ent) }) });
  }
  // A leader relieved of command by SSR (LMA5 SSR 4): why he stays pinned.
  if (typeof tags['relieved'] === 'string') out.push({ label: tags['relieved'] });
  // Halted by a card's once-per-game dr for this Game Turn: no action but routing or Close Combat.
  const halt = haltedUnits(env).get(p.id);
  if (halt) out.push({ label: t('board.stackPeek.halted', { why: String(halt) }) });
  if (tags['moved']) out.push({ label: t('board.stackPeek.moved') });
  if (tags['advanced']) out.push({ label: t('board.stackPeek.advanced') });
  // Full ASL Cavalry: its Horse (or this Horse) Galloping this MPh (ASLRB A13.36), a Charge declared (A13.6, A13.61).
  const horse = defOf(env, p).kind === 'horse' ? p : typeof tags[CAV_HORSE] === 'string' ? env.state.pieces[tags[CAV_HORSE] as string] : undefined;
  if (horse && typeof horse.tags[CAV_GALLOP] === 'number') out.push({ label: t('board.stackPeek.galloping') });
  if (tags[CHARGED]) out.push({ label: t('board.stackPeek.charged') });
  // SK2 Guns.
  if (tags['intensive']) out.push({ label: t('board.stackPeek.intensiveFire') });
  // Full ASL: a vehicle that has overrun this MPh (ASLRB D7.13, D7.14).
  if (tags['ovrUsed']) out.push({ label: t('board.stackPeek.ovrUsed') });
  // Full ASL: the No Fire counter after OVR Prevention (ASLRB C5.64); the CC counter after a CC Reaction Fire (D7.21).
  if (tags['noFire']) out.push({ label: t('board.stackPeek.noFire') });
  if (tags['ccRf']) out.push({ label: t('board.stackPeek.ccRf') });
  if (tags['acqHex']) out.push({ label: t('board.stackPeek.acquired', { hex: hexName(env, String(tags['acqHex'])), level: String(tags['acqLevel']) }) });
  if (tags['emplaced']) out.push({ label: t('board.stackPeek.emplaced') });
  // Limited ammo the Gun has run out of (SK4 6.2 depletion).
  if (ammoOut(p).length) out.push({ label: t('board.stackPeek.outOf', { ammo: ammoOut(p).map((k) => AMMO_NAME[k]).join(', ') }) });
  // A Gun under a Low Ammo counter (ASLRB D3.71), one its pushers placed included (C10.3); a vehicle's is with its states below.
  if (tags['lowAmmo'] && tags['vca'] === undefined) out.push({ label: t('board.stackPeek.lowAmmo'), marker: 'LowAmmo' });
  if (tags['hip']) out.push({ label: t('board.stackPeek.hip') });
  if (tags['concealed']) out.push({ label: t('board.stackPeek.concealed') });
  if (tags['banzai'] !== undefined) {
    // Another army than the Japanese charging under the Banzai rules makes a Human Wave.
    const marker = banzaiMarker(defOf(env, p).nationality);
    const wave = marker === 'HumanWave';
    out.push({ label: tags['banzai'] === 'charging' ? t(wave ? 'board.stackPeek.humanWaveCharge' : 'board.stackPeek.banzaiCharge') : t(wave ? 'board.stackPeek.humanWaveCharged' : 'board.stackPeek.banzaiCharged'), marker });
  }
  // Full ASL: the Human Wave and its Range counter (ASLRB A25.23, A25.2321), Lax (A11.18), a Commissar and his +1 (A25.221).
  out.push(...hwCardLines(p));
  // The lines a module's own rules add for the unit.
  out.push(...ext.cardLines(env, p));
  if (statics(env).scenario.ruleset === 'full-asl' && isLax(env, p) && !mmcLess(env, p)) out.push({ label: t('board.stackPeek.lax'), marker: 'Lax' });
  out.push(...commissarCardLines(env, p));
  // Full ASL: German and Russian distinctions the counter does not print (ASLRB A25.01, A25.11, A25.111, A25.13, A25.2).
  out.push(...nationalityCardLines(env, p), ...alliedCardLines(env, p), ...elrCardLines(env, p));
  if (tags['caLocked']) out.push({ label: t('board.stackPeek.caLocked') });
  if (tags['hazardous']) out.push({ label: t('board.stackPeek.hazardous') });
  // Full ASL: a crew out of its vehicle this phase (ASLRB D5.5, D5.6).
  if (tags['bailedOut']) out.push({ label: t('board.stackPeek.bailedOut') });
  if (tags['manhandled']) out.push({ label: t('board.stackPeek.manhandled') });
  // Full ASL Gun movement (ASLRB C10.2, C10.1, C10.5).
  if (tags['limbered']) out.push({ label: t('board.stackPeek.limbered') });
  if (tags['inTow']) out.push({ label: t('board.stackPeek.inTow') });
  if (tags['portee'] !== undefined) out.push({ label: t('board.stackPeek.enPortee'), marker: 'Portee' });
  if (tags['stunPlus1'] === true) out.push({ label: t('board.stackPeek.stunPlus1') });
  if (typeof tags['noRecrew'] === 'string') out.push({ label: t('board.stackPeek.noRecrew') });
  // Full ASL: scrounged, and its Disabled counters (ASLRB D10.5, D5.41).
  if (tags['scrounged'] === true) out.push({ label: t('board.stackPeek.scrounged') });
  // Its Temporary crew by kind (ASLRB A21.21, A21.22): an unarmed vehicle's Driver (an SMC's too, "driver:smc") has no
  // penalty; a vehicular crew takes the captured weapon and red MP penalties; a HS or Infantry crew halves the MP; one SMC
  // alone has his own limits.
  const temp = tempCrewOf(p);
  if (temp) out.push({ label: t(temp.kind === 'driver' ? 'board.stackPeek.tempDriver' : temp.kind === 'vcrew' ? 'board.stackPeek.tempCrewVehicular' : temp.kind === 'smc' ? 'board.stackPeek.tempCrewSmc' : 'board.stackPeek.tempCrew') });
  if (typeof tags['capturedFrom'] === 'string' && p.loc.kind === 'hex' && tags['vca'] !== undefined) out.push({ label: t('board.stackPeek.capturedVehicle') });
  // The Disabled counters whose weapon has no line of its own below (the MA and each MG piece say "Disabled" themselves): a
  // Disabled counter comes from a crew leaving (D5.41), scrounging (D10.5), a Removal (D6.631) or a trailer, so no one rule
  // is cited.
  if (typeof tags['wpnDisabled'] === 'string' && tags['wpnDisabled']) {
    const shown = new Set<string>([...(tags['maDisabled'] ? ['MA'] : []), ...vehicleMgStates(env, p).filter((m) => m.state === 'disabled').map((m) => m.type)]);
    const rest = String(tags['wpnDisabled']).split(',').filter((k) => !shown.has(k));
    if (rest.length) out.push({ label: t('board.stackPeek.wpnDisabled', { weapons: rest.join(', ') }) });
  }
  // A unit still in its prepared position (SSR).
  if (p.loc.kind === 'hex' && tags['prepared'] === p.loc.hex) out.push({ label: t('board.stackPeek.preparedPosition') });
  // SK3 vehicles.
  if (tags['vca'] !== undefined) {
    if (tags['motion']) out.push({ label: t('board.stackPeek.inMotion'), marker: 'Motion' });
    if (tags['movingTarget'] && !tags['motion']) out.push({ label: t('board.stackPeek.movingTarget') });
    if (tags['bog'] === 'bogged') out.push({ label: t('board.stackPeek.bogged'), marker: 'Bog' });
    if (tags['bog'] === 'mired') out.push({ label: t('board.stackPeek.mired'), marker: 'Mired' });
    if (tags['immob']) out.push({ label: t('board.stackPeek.immobilized'), marker: 'Immob' });
    if (tags['abandoned']) out.push({ label: t('board.stackPeek.abandoned') });
    // Full ASL: its crew broken inside it (ASLRB D5.311); a crew counter carrying the Stun "+1" (D5.34).
    if (tags['crewBroken']) out.push({ label: t('board.stackPeek.crewBroken') });
    // An Armored Cupola is no Dug-In AFV (ASLRB D9.5, D9.53): it never moves, but is not HD.
    if (tags['dugIn'] && !isArmoredCupola(env, p)) out.push({ label: t('board.stackPeek.dugIn') });
    // Full ASL: the HD counter on its Crest Line hexsides (ASLRB D4.221); Schuerzen, and lost ones (D11.2, D11.22).
    if (statics(env).scenario.ruleset === 'full-asl') {
      const hd = hdCardLine(env, p, (h) => hexName(env, h));
      if (hd) out.push(hd);
      if (hasSchuerzen(env, p)) out.push({ label: t('game.hd.szCardLine') });
      else if (tags['szLost'] === true) out.push({ label: t('game.hd.szLostCardLine') });
    }
    if (tags['shock'] === 'shock') out.push({ label: t('board.stackPeek.shocked'), marker: 'Shock' });
    if (tags['shock'] === 'uk') out.push({ label: t('board.stackPeek.unconfirmedKill'), marker: 'UK' });
    if (tags['stun'] !== undefined) out.push({ label: stunLabel(p), marker: tags['stun'] === 'plus1' ? 'StunPlus1' : 'Stun' });
    if (tags['recall']) out.push({ label: t('board.stackPeek.recalled'), marker: 'Recall' });
    if (tags['bff']) out.push({ label: t('board.stackPeek.boundingFirstFire'), marker: 'FireBnd' });
    if (tags['lowAmmo']) out.push({ label: t('board.stackPeek.lowAmmo'), marker: 'LowAmmo' });
    // Full ASL: a Carrier A's AA counter, its BMG MA now an AAMG (British Vehicle Note 64).
    if (tags['aamgRemounted'] === true) out.push({ label: t('board.stackPeek.aamgRemounted') });
    // Full ASL: the rule its Disabled counter comes from, where the card can tell (ASLRB D6.631; British Vehicle Note 38).
    const disabled = (weapon: string, key: string) => {
      const rule = disabledCite(env, p, key);
      return rule ? t('board.stackPeek.weaponDisabledCite', { weapon, rule }) : t('board.stackPeek.weaponDisabled', { weapon });
    };
    if (tags['maDisabled']) out.push({ label: disabled(t('board.stackPeek.ma'), 'MA'), marker: 'DisMA' });
    // Its MGs' malfunctions wear MG Malfunction / Disabled markers on the vehicle (SK4 7.8).
    for (const mg of vehicleMgStates(env, p)) {
      // Which MGs have fired, and in what: SFF and Final Fire after First Fire are barred to them (ASLRB A9.3).
      const mgFire = mg.fire ? (WEAPON_FIRE as Partial<Record<string, WeaponFire>>)[mg.fire] : undefined;
      const art = mg.type === 'AAMG2' ? 'AAMG' : mg.type;
      if (mgFire) out.push({ label: t('board.stackPeek.weaponFire', { weapon: mg.name, fire: t(mgFire.label) }), marker: mgFire.marker });
      if (mg.state === 'malfunctioned') out.push({ label: t('board.stackPeek.weaponMalfunctioned', { weapon: mg.name }), marker: `Malf${art}` });
      if (mg.state === 'disabled') out.push({ label: disabled(mg.name, mg.type), marker: `Dis${art}` });
    }
    if (tags['stalled']) out.push({ label: t('board.stackPeek.stalled') });
  }
  return out;
}

/**
 * The marker counters a piece's statuses show, each once: a vehicle that fired Bounding First Fire with its MA and its MGs
 * wears one Bounding Fire counter (SK4 7.8), however many of its weapons the card names as having fired.
 */
export function markerChits(st: Status[]): Status[] {
  const seen = new Set<string>();
  return st.filter((x) => !!x.marker && !!markerImage(x.marker) && !seen.has(x.marker) && !!seen.add(x.marker));
}

/** The status labels in one line; a lowercase stun stays out of the line's capitals (StunCase). */
function StatusLine({ st }: { st: Status[] }) {
  return (
    <span className="peek-status">
      {st.map((x, i) => (
        <Fragment key={i}>
          {i > 0 && ' · '}
          <StunCase text={x.label} />
        </Fragment>
      ))}
    </span>
  );
}

/** A vehicle's crew posture (SK4 3.3.2), shown as its own pill rather than lost among the status words. */
export function crewOf(p: Piece): 'ce' | 'bu' | null {
  // An Abandoned vehicle has no crew to be CE or BU (ASLRB D5.41).
  if (p.tags['vca'] === undefined || p.tags['wreck'] || p.tags['abandoned'] === true) return null;
  return p.tags['ce'] ? 'ce' : 'bu';
}

function CrewPill({ crew, big }: { crew: 'ce' | 'bu'; big?: boolean }) {
  const title = crew === 'ce' ? t('board.stackPeek.ceTitle') : t('board.stackPeek.buTitle');
  return (
    <span className={`crew-pill ${crew} ${big ? 'big' : ''}`} title={title}>
      <b>{crew === 'ce' ? t('board.stackPeek.ce') : t('board.stackPeek.bu')}</b>
      {big && <span>{crew === 'ce' ? t('board.stackPeek.crewExposed') : t('board.stackPeek.buttonedUp')}</span>}
    </span>
  );
}

const TURRET_NAME = { T: 'board.stackPeek.turretFast', ST: 'board.stackPeek.turretSlow', RST: 'board.stackPeek.turretRestricted', '1MT': 'board.stackPeek.turretOneMan', NT: 'board.stackPeek.turretNone' } as const satisfies Record<VehicleDef['turret'], MessageKey>;
const SIZE_NAME = { veryLarge: 'board.stackPeek.sizeVeryLarge', large: 'board.stackPeek.sizeLarge', normal: 'board.stackPeek.sizeAverage', small: 'board.stackPeek.sizeSmall', verySmall: 'board.stackPeek.sizeVerySmall' } as const satisfies Record<VehicleDef['targetSize'], MessageKey>;

/** The movement type a vehicle's counter shows (its column of the Terrain Chart's entrance costs). */
function movementTypeName(d: VehicleDef): 'board.stackPeek.truck' | 'board.stackPeek.halftrack' | 'board.stackPeek.fullyTracked' | 'board.stackPeek.armoredCar' | 'board.stackPeek.horseDrawn' | 'board.stackPeek.sledge' | 'board.stackPeek.motorcycle' | 'board.stackPeek.aerosan' {
  if (isWagon(d)) return d.sledge ? 'board.stackPeek.sledge' : 'board.stackPeek.horseDrawn';
  if (d.movementType === 'motorcycle') return 'board.stackPeek.motorcycle';
  if (d.movementType === 'aerosan') return 'board.stackPeek.aerosan';
  return d.movementType === 'truck' ? 'board.stackPeek.truck' : d.movementType === 'halftrack' ? 'board.stackPeek.halftrack' : d.tracked ? 'board.stackPeek.fullyTracked' : 'board.stackPeek.armoredCar';
}

/**
 * A vehicle's counter read out line by line, so the hover card says what the counter under its
 * Motion/CE markers says (vehicles do not stack on the map, so there is room for it).
 */
export function vehicleSheet(env: QueryEnv, p: Piece, d: VehicleDef): [string, string][] {
  const rows: [string, string][] = [];
  const ms = moveState(env);
  const moving = ms?.units[0] === p.id ? t('board.stackPeek.mpLeft', { left: (ms.allowance[p.id] ?? 0) - (ms.spent[p.id] ?? 0), allowance: String(ms.allowance[p.id]) }) : null;
  // Full ASL: an Armored Cupola never moves and has no CE status (ASLRB D9.51, D9.52); an Abandoned vehicle has no crew
  // (D5.41); a Temporary HS or Infantry crew halves the MP allotment (A21.22).
  const cupola = isArmoredCupola(env, p);
  const abandoned = p.tags['abandoned'] === true;
  const temp = tempCrewOf(p);
  const halved = temp && (temp.kind === 'hs' || temp.kind === 'crew');
  const horseDrawn = isWagon(d);
  const pair = horseDrawn ? pairOf(env, p.id) : null;
  rows.push([
    t('board.stackPeek.rowMove'),
    cupola ? t('board.stackPeek.cupolaNoMove') : [
      // A wagon or sledge expends MF, not MP (ASLRB D12.1).
      horseDrawn ? t('board.stackPeek.mf', { mf: d.mp }) : halved ? t('board.stackPeek.mpTempCrew', { mp: Math.floor(d.mp / 2), printed: d.mp }) : d.redMp ? t('board.stackPeek.mpRed', { mp: d.mp }) : t('board.stackPeek.mp', { mp: d.mp }),
      t(movementTypeName(d)),
      ...(pair ? [t('board.stackPeek.wagonsCombined', { other: pieceLabel(env, env.state.pieces[pair.lead === p.id ? pair.second : pair.lead]!) })] : []),
      ...(d.pp ? [t('board.stackPeek.pp', { pp: d.pp })] : []),
      ...(d.tow ? [t('board.stackPeek.tow', { tow: d.tow })] : []),
      ...(d.groundPressure !== 'normal' ? [t('board.stackPeek.groundPressure', { gp: d.groundPressure })] : []),
      ...(moving ? [moving] : []),
    ].join(' · '),
  ]);
  const { hull, turret } = d.af;
  const tdiff = d.turret !== 'NT' && (turret.front !== hull.front || turret.side !== hull.side);
  rows.push([
    t('board.stackPeek.rowArmor'),
    d.unarmored ? t('board.stackPeek.unarmored') : [
      t('board.stackPeek.armorHull', { front: hull.front, side: hull.side }),
      ...(tdiff ? [t('board.stackPeek.armorTurret', { front: turret.front, side: turret.side })] : []),
      ...(d.openTopped ? [t('board.stackPeek.openTopped')] : []),
    ].join(' · '),
  ]);
  const ma = d.ma;
  // A MA that is one of its MGs or its FT (ASLRB D1.3) has no Gun of its own.
  // Full ASL: a Carrier A under its AA counter: its BMG MA is a 2 FP AAMG with no ROF (British Vehicle Note 64).
  const aa = p.tags['aamgRemounted'] === true && d.maMg?.mg === 'bmg';
  if (d.maMg) rows.push([t('board.stackPeek.rowMa'), aa ? t('board.stackPeek.maIsMg', { mg: 'AAMG' }) : [t('board.stackPeek.maIsMg', { mg: d.maMg.mg.toUpperCase() }), ...(d.maMg.rof ? [t('board.stackPeek.rof', { rof: d.maMg.rof })] : [])].join(' · ')]);
  else if (!ma && d.ft?.ma)
    rows.push([t('board.stackPeek.rowMa'), t('board.stackPeek.maIsFt', { mount: t(d.ft.mount === 'T' ? 'board.stackPeek.ftTurret' : d.ft.mount === 'B' ? 'board.stackPeek.ftBow' : 'board.stackPeek.ftSide'), fp: d.ft.fp, range: d.ft.range, x: d.ft.x })]);
  else if (!ma) rows.push([t('board.stackPeek.rowMa'), t('board.stackPeek.none')]);
  else {
    // Ammo with a Depletion Number is listed as Special Ammo, not as always on hand (SK4 6.2).
    const limited = new Set((ma.specialAmmo ?? []).map((a) => a.kind));
    const basic = [ma.ammo.he && !limited.has('HE') ? 'HE' : null, ma.ammo.ap && !limited.has('AP') ? 'AP' : null].filter(Boolean);
    const ammo = basic.length ? basic.join(', ') : null;
    const special = (ma.specialAmmo ?? []).map((a) => t('board.stackPeek.depletion', { ammo: AMMO_NAME[a.kind] ?? a.kind, numbers: a.steps.map((x) => x.n).join('/') }));
    const out = ammoOut(p).map((k) => AMMO_NAME[k]);
    rows.push([
      t('board.stackPeek.rowMa'),
      [`${ma.caliber}${ma.barrel ?? ''} ${ma.type}`, ma.rof ? t('board.stackPeek.rof', { rof: ma.rof }) : null, ma.lowAmmo ? t('board.stackPeek.breakdownLowAmmo', { b: ma.b ?? 12 }) : t('board.stackPeek.breakdown', { b: ma.b ?? 12 }), ammo, ...special, ma.ife ? t('board.stackPeek.ife', { ife: ma.ife }) : null, out.length ? t('board.stackPeek.outOf', { ammo: out.join(', ') }) : null]
        .filter(Boolean)
        .join(' · '),
    ]);
  }
  rows.push([t('board.stackPeek.rowTurret'), t(TURRET_NAME[d.turret])]);
  const mg = d.mg;
  /** A vehicular MG's line, with its state when it is malfunctioned or disabled. */
  const mgState = (type: string, line: string) => {
    const s = vehicleMgStates(env, p).find((x) => x.type === type)?.state;
    return s ? t('board.stackPeek.mgState', { mg: line, state: s === 'disabled' ? t('board.stackPeek.disabled') : t('board.stackPeek.malfunctioned') }) : line;
  };
  const mgs = [
    mg.bmg !== undefined ? mgState('BMG', aa ? t('board.stackPeek.aamg', { fp: mg.bmg }) : mg.bmgFixed ? t('board.stackPeek.bmgFixed', { fp: mg.bmg }) : t('board.stackPeek.bmg', { fp: mg.bmg })) : null,
    mg.cmg !== undefined ? mgState('CMG', t('board.stackPeek.cmg', { fp: mg.cmg })) : null,
    mg.aamg !== undefined ? mgState('AAMG', t('board.stackPeek.aamg', { fp: mg.aamg })) : null,
    ...(mg.aamgSecondary ?? []).map((fp) => mgState('AAMG2', t('board.stackPeek.aamgSecondary', { fp }))),
    mg.rmg !== undefined ? mgState('RMG', mg.rmgClock !== undefined ? t('board.stackPeek.rmgClock', { fp: mg.rmg, clock: mg.rmgClock }) : t('board.stackPeek.rmg', { fp: mg.rmg })) : null,
  ].filter(Boolean);
  rows.push([t('board.stackPeek.rowMgs'), mgs.length ? mgs.join(' · ') : t('board.stackPeek.none')]);
  rows.push([t('board.stackPeek.rowTarget'), t(SIZE_NAME[d.targetSize])]);
  // The crew's Morale as this viewer's state holds it: an Armor Leader's in his vehicle (full ASL D3.42), the printed one to
  // an opponent who does not know of him.
  const morale = env.query('vehicle.crewMorale', { vehicle: p.id }, d.crewMorale);
  // No crew: a wagon or sledge (ASLRB A26.222 EX: "one point (no crew)"), a motorcycle ("no Inherent Driver", D15.4).
  if (horseDrawn) rows.push([t('board.stackPeek.rowCrew'), t('board.stackPeek.crewNoneWagon')]);
  else if (d.movementType === 'motorcycle') rows.push([t('board.stackPeek.rowCrew'), t('board.stackPeek.crewNoneCycle')]);
  else if (abandoned) rows.push([t('board.stackPeek.rowCrew'), t('board.stackPeek.crewNone')]);
  else rows.push([t('board.stackPeek.rowCrew'), [t('board.stackPeek.crewMorale', { morale }), ...(d.unarmored || cupola ? [] : [t('board.stackPeek.ceDrm', { drm: d.ceDrm })]), ...(d.smoke?.length ? [t('board.stackPeek.smokeDispensers', { dispensers: d.smoke.map(smokeDispenserLabel).join(', ') })] : [])].join(' · ')]);
  return rows;
}

/** A vehicular MG piece: part of its vehicle, not a counter of its own. */
const isFixedMg = (d: { kind: string; fixed?: boolean }) => d.kind === 'sw' && !!d.fixed;

/** A road or similar feature of a hex, in words: `road:dirt` is a dirt road. */
const FEATURE_NAME = { 'road:dirt': 'board.stackPeek.dirtRoad', 'road:paved': 'board.stackPeek.pavedRoad', 'road:offboard': 'board.stackPeek.road', 'woods-road': 'board.stackPeek.woodsRoad', 'orchard-road': 'board.stackPeek.orchardRoad', path: 'board.stackPeek.path', factory: 'board.stackPeek.factory', 'factory-stairwell': 'board.stackPeek.factoryEntrance' } as const satisfies Record<string, MessageKey>;
type FeatureName = (typeof FEATURE_NAME)[keyof typeof FEATURE_NAME];

/**
 * The ground under the stack: the terrain as the rules see it (grain out of season is Open
 * Ground), its TEM, the level on a hill, and any road through it.
 */
function groundOf(env: QueryEnv, hex: HexId): string {
  const map = (env.statics as { map: { hex(id: HexId): { elevation?: number; features: string[] } | undefined } }).map;
  const ter = terrainOf(env, hex);
  const h = map.hex(hex);
  // Units in Bypass are outside the obstacle: its TEM is not theirs (ASLRB A4.3).
  const inBypass = bypassTargets(env, hex).size > 0;
  const parts = [ter.name, inBypass ? t('board.stackPeek.temBypass', { tem: `${ter.tem > 0 ? '+' : ''}${ter.tem}` }) : t('board.stackPeek.tem', { tem: `${ter.tem > 0 ? '+' : ''}${ter.tem}` })];
  if (h?.elevation) parts.push(t('board.stackPeek.level', { level: h.elevation }));
  for (const f of h?.features ?? []) {
    const name = (FEATURE_NAME as Partial<Record<string, FeatureName>>)[f];
    parts.push(name ? t(name) : f.replace(':', ' '));
  }
  // Full ASL rubble (ASLRB B24): what it was, and the three MF.
  const rb = rubbleAt(env, hex);
  if (rb) parts.push(rb.from === 0 ? t('board.stackPeek.rubbleGround') : t('board.stackPeek.rubbleLevel', { level: rb.from }));
  return parts.join(' · ');
}

/** Fire in the hex's Locations (full ASL B25): the Blaze and what it means, or the Flames and their numbers. */
function fireLines(env: QueryEnv, hex: HexId): string[] {
  const out: string[] = [];
  const wind = windOf(env);
  for (const loc of locationsOf(env, hex)) {
    const f = fireAt(env, loc);
    if (!f) continue;
    const where = (what: string) => (loc === hex ? what : t('board.stackPeek.atLevel', { what, level: loc.split(':')[1]! }));
    const n = fireNumbers(env, loc);
    if (f.blaze) out.push(t('board.stackPeek.blazeLine', { blaze: where(t('board.stackPeek.blaze')), height: wind.force === 'heavy' ? t('board.stackPeek.smokeNoLevel') : t('board.stackPeek.smokeLevels', { n: wind.force === 'breeze' ? 2 : 4 }) }));
    else if (f.flames.length) {
      const flames = [where(t('board.stackPeek.flames', { count: f.flames.length })), ...(f.flames.some((x) => x.hampered) ? [t('board.stackPeek.hampered')] : [])].join(' · ');
      out.push(t('board.stackPeek.flameLine', { flames, spread: String(n?.spread ?? '?') }));
    }
  }
  return out;
}

/** The fortification counters in a hex this viewer may see (full ASL A12.33, B26–B30), as the peek lists them. */
function fortLines(env: QueryEnv, hex: HexId): { marker: string; label: string; hidden: boolean }[] {
  // A roadblock is a stone wall on its hexside (ASLRB B29.2–B29.4): the card of either hex, and of a hex its extension
  // runs into, says so.
  const obstacles = roadblockObstacles(env);
  const wallOf = (id: string) => obstacles.find((o) => o.id === id);
  const wallText = (id: string) => {
    const o = wallOf(id);
    if (!o) return '';
    const wall = { a: hexName(env, o.a), b: hexName(env, o.b), hexes: o.extension.map((e) => hexName(env, e.hex)).join(', ') };
    return ` · ${o.extension.length ? t('board.stackPeek.stoneWallExtends', wall) : t('board.stackPeek.stoneWall', wall)}`;
  };
  const across = fortCounters(env)
    .filter((c) => c.kind === 'roadblock' && c.hex !== hex && (wallOf(c.id)?.b === hex || wallOf(c.id)?.extension.some((e) => e.hex === hex)))
    .map((c) => ({ marker: fortMarker(c), label: `${fortKindName(c)}${wallText(c.id)}`, hidden: !!c.hidden && !c.revealed }));
  return fortCounters(env)
    .filter((c) => c.hex === hex)
    .map((c) => {
      const what = fortKindName(c);
      const extra =
        c.kind === 'foxhole' ? ` · ${t('board.stackPeek.foxholeRoom', { count: c.capacity ?? 1 })}`
        : c.kind === 'trench' || c.kind === 'ditch' ? ` · ${t('board.stackPeek.trenchRoom')}`
        : c.kind === 'pillbox' ? ` · ${t('board.stackPeek.pillboxRoom', { count: c.pillbox?.capacity ?? 1, ca: String(c.pillbox?.ca), nca: String(c.pillbox?.nca) })}${pillboxNotes(env, c)}`
        : c.kind === 'roadblock' ? wallText(c.id)
        : c.kind === 'mines' && !c.mines?.ap && !c.mines?.at && !c.mines?.dummy ? ` · ${t('board.stackPeek.strengthUnknown')}` : '';
      const status = c.hidden && !c.revealed ? ` · ${c.kind === 'mines' ? t('board.stackPeek.recorded') : t('board.stackPeek.hidden')}` : c.revealed ? ` · ${t('board.stackPeek.revealed')}` : '';
      return { marker: fortMarker(c), label: `${what}${extra}${status}`, hidden: !!c.hidden && !c.revealed };
    })
    .concat(across);
}

/** Full ASL Fire Lanes in this hex, which attack after its normal Residual FP, in the order their owner picks where two or more cross (ASLRB A9.22, A9.222). */
const laneLines = (env: QueryEnv, hex: HexId) =>
  lanePeekLines(env, hex, (id) => (env.state.pieces[id] ? pieceLabel(env, env.state.pieces[id]!).replace(/^\S+ /, '') : id), (h) => hexName(env, h));

/**
 * What else the card says of a pillbox (full ASL): a bunker (B30.8); occupied, its contents not inspectable (B30.7) or Known
 * once an attack came from within; who Controls it (B30.91), and that the hex's Control needs it (A26.132).
 */
function pillboxNotes(env: QueryEnv, c: { hex: HexId; side: string; occupied?: true; known?: true }): string {
  const out: string[] = [];
  if (bunkerTrenches(env, c.hex).length) out.push(t('board.stackPeek.bunker'));
  if (c.occupied) out.push(t('board.stackPeek.occupied'));
  else if (c.known) out.push(t('board.stackPeek.contentsKnown'));
  const ctl = controlState(env).locations?.[pillboxLoc(c.hex)];
  const name = (side: string) => (env.statics as Statics).scenario.sides.find((x) => x.side === side)?.name ?? side;
  if (ctl) out.push(t('board.stackPeek.pillboxControl', { side: name(ctl) }));
  return out.length ? ` · ${out.join(' · ')}` : '';
}

/** Markers on the hex itself (Smoke, CC, Melee, Residual FP, Acquired Target counters). */
function locationMarkers(env: QueryEnv, hex: HexId): { marker: string; label: string; tint?: string }[] {
  const m = env.state.hexMarkers[hex] ?? {};
  const out: { marker: string; label: string; tint?: string }[] = [];
  // One Acquired Target counter per Gun, in that Gun's colour (as the board draws them).
  for (const a of acquisitionsAt(env, hex)) {
    const letter = gunIdent(env, a.gun);
    const acq = { level: a.level, gun: String(letter), unit: pieceLabel(env, a.gun) };
    out.push({ marker: a.level === 2 ? 'acq2wh' : 'acq1wh', label: a.type === 'ATT' ? t('board.stackPeek.acquiredByArea', acq) : t('board.stackPeek.acquiredBy', acq), ...(letter ? { tint: identCss(letter) } : {}) });
  }
  const grenades = smokeGrenades(m);
  for (const g of grenadeChits(m)) out.push({ marker: g.marker, label: grenades > 1 ? t('board.stackPeek.smokeInAll', { smoke: g.label, drm: smokeDrm(env, hex) }) : g.label });
  const s58 = smoke58Chits(m);
  const several = grenades + s58.length > 1;
  for (const c of s58) out.push(several ? { ...c, label: t('board.stackPeek.smokeInAll', { smoke: c.label, drm: smokeDrm(env, hex) }) } : c);
  // Full ASL: a Gurkha Hand-to-Hand CC shows the H-t-H CC and H-t-H Melee counters (ASLRB A25.43, J2.31).
  const hth = gurkhaHthMarkers(m);
  if (m['cc']) out.push(hth ? { marker: 'H2HCC', label: t('board.stackPeek.hthCc') } : { marker: 'CC', label: t('board.stackPeek.closeCombat') });
  if (m['melee']) out.push(hth ? { marker: 'H2H', label: t('board.stackPeek.hthMelee') } : { marker: 'Melee', label: t('board.stackPeek.melee') });
  const rfp = m['residualFp'] as number | undefined;
  if (rfp) out.push({ marker: `RFP${String(Math.min(12, rfp)).padStart(2, '0')}`, label: t('board.stackPeek.residualFp', { fp: rfp }) });
  return out.filter((x) => markerImage(x.marker));
}

/** Everything in a hex, each side read from the top of its stack down (as the board stacks it), each with its SW (held: bottom up), loose SW last. */
/** The owner's own "?" counter (full ASL A12.11): how many "?" its stack has, and how many are Dummies. */
function czLabel(env: QueryEnv, p: Piece): string {
  if (p.loc.kind !== 'hex') return '"?"';
  const loc = locKey(p.loc);
  const n = czAt(env, loc, p.side).length;
  const real = realConcealedAt(env, loc, p.side).length;
  const dummies = real ? n - 1 : n;
  const cz = dummies ? t('board.stackPeek.czDummies', { n, count: dummies }) : t('board.stackPeek.cz', { n });
  return `${real ? t('board.stackPeek.czOver', { cz, count: real }) : t('board.stackPeek.czDummyStack', { cz })}${ownCzNote(env, loc, p.side)}`;
}

export function stackIn(env: QueryEnv, hex: HexId): { piece: Piece; held: Piece[] }[] {
  const s = env.state;
  const here = Object.values(s.pieces).filter((p) => (p.loc.kind === 'hex' || p.loc.kind === 'offboard') && p.loc.hex === hex);
  const people = here.filter((p) => !isWeaponDef(defOf(env, p)));
  return [...new Set(people.map((p) => p.side))]
    .sort()
    // A stack this seat may not inspect (full ASL A12.16): what lies beneath the top counter reads last.
    .flatMap((side) => {
      const top = stackOrder(env, people.filter((p) => p.side === side)).reverse();
      return [...top.filter((p) => !isUninspectedStandIn(p)), ...top.filter(isUninspectedStandIn)];
    })
    // Full ASL: a Guard's prisoners directly above it (ASLRB A20.5).
    .flatMap((p) => [...Object.values(s.pieces).filter((x) => x.loc.kind === 'guarded' && x.loc.by === p.id).sort((a, b) => (a.id < b.id ? -1 : 1)), p])
    // Full ASL: a vehicle's Passengers, and the weapons lying in it, directly above it (ASLRB D6.3, D6.31).
    .flatMap((p) => [...Object.values(s.pieces).filter((x) => x.loc.kind === 'aboard' && x.loc.by === p.id).sort((a, b) => (a.id < b.id ? 1 : -1)), p])
    .map((piece) => ({ piece, held: swHeldBy(s, piece.id).filter((w) => !isFixedMg(defOf(env, w))).sort((a, b) => Number(defOf(env, b).kind === 'gun') - Number(defOf(env, a).kind === 'gun')) }))
    .concat(here.filter((p) => isWeaponDef(defOf(env, p))).map((piece) => ({ piece, held: [] })));
}

/** Whether the card has anything to list in a hex (a counter, or a fortification this viewer may see): without, it is not drawn. */
export function hasPeek(env: QueryEnv, hex: HexId): boolean {
  return stackIn(env, hex).length > 0 || fortLines(env, hex).length > 0 || laneLines(env, hex).length > 0;
}

/** The building level a counter stands on (full ASL; 0 at ground level and off the map). */
const levelOfPiece = (p: Piece): number => (p.loc.kind === 'hex' ? (p.loc.level ?? 0) : 0);

/** Visible playing-area bounds in board-pane pixels. */
export interface PeekArea {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface PeekPlacement {
  left: number;
  top: number;
  maxHeight: number;
  maxWidth: number;
}

const PEEK_GAP = 10;
const PEEK_EDGE = 4;

/**
 * Place a StackPeek card beside `at` while keeping the entire card inside the visible
 * playing area `area` (pane ∩ viewport, clear of `--strip-clear` along the bottom).
 * Flips horizontally when the right side runs out of room, clamps to all four edges,
 * and caps `maxHeight`/`maxWidth` to the available area so tall stacks scroll instead
 * of overflowing outside the playing area.
 */
export function placeStackPeek(
  at: { x: number; y: number },
  size: { w: number; h: number },
  area: PeekArea,
): PeekPlacement {
  const minLeft = area.left + PEEK_EDGE;
  const maxRight = area.right - PEEK_EDGE;
  const minTop = area.top + PEEK_EDGE;
  const maxBottom = area.bottom - PEEK_EDGE;
  const availW = Math.max(0, maxRight - minLeft);
  const availH = Math.max(0, maxBottom - minTop);
  const clampedW = Math.min(size.w, availW);
  const clampedH = Math.min(size.h, availH);

  // Just beside the pointer (close enough to slide onto), flipped to stay inside the visible area.
  const preferRight = at.x + PEEK_GAP;
  const flippedLeft = at.x - PEEK_GAP - clampedW;
  const rawLeft = preferRight + clampedW > maxRight ? flippedLeft : preferRight;
  const maxLeft = Math.max(minLeft, maxRight - clampedW);
  const left = Math.min(Math.max(rawLeft, minLeft), maxLeft);

  const maxTop = Math.max(minTop, maxBottom - clampedH);
  const top = Math.min(Math.max(at.y - 12, minTop), maxTop);

  return { left, top, maxHeight: availH, maxWidth: availW };
}

/** Card listing every counter in a hex; interactive, chits can be picked from it. */
export function StackPeek({ env, hex, at, bounds, placements, rotation, interactive, lastSeen }: Props) {
  // The card's drawn size and visible playing area (pane ∩ viewport, clear of `--strip-clear`),
  // measured so tall or edge-adjacent cards never clip off-screen or behind the match strip.
  const card = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<{ w: number; h: number; area: PeekArea } | null>(null);
  useLayoutEffect(() => {
    const el = card.current;
    if (!el) return;
    const pane = el.offsetParent instanceof HTMLElement ? el.offsetParent : el.parentElement;
    const r = pane?.getBoundingClientRect();
    const strip = parseFloat(getComputedStyle(el).getPropertyValue('--strip-clear')) || 0;
    const area: PeekArea =
      r && (r.width > 0 || r.height > 0)
        ? {
            left: Math.max(r.left, 0) - r.left,
            top: Math.max(r.top, 0) - r.top,
            right: Math.min(r.right, window.innerWidth) - r.left,
            bottom: Math.min(r.bottom, window.innerHeight) - r.top - strip,
          }
        : { left: 0, top: 0, right: bounds.w, bottom: Math.max(0, bounds.h - strip) };
    const w = el.offsetWidth;
    const borderH = Math.max(0, el.offsetHeight - el.clientHeight);
    const h = Math.max(el.offsetHeight, el.scrollHeight + borderH);
    setMeasured((old) =>
      old &&
      old.w === w &&
      old.h === h &&
      old.area.left === area.left &&
      old.area.top === area.top &&
      old.area.right === area.right &&
      old.area.bottom === area.bottom
        ? old
        : { w, h, area },
    );
  });
  const stack = stackIn(env, hex);
  const forts = fortLines(env, hex);
  const lanes = laneLines(env, hex);
  // As `hasPeek`: nothing to list, no card.
  if (stack.length === 0 && forts.length === 0 && lanes.length === 0) return null;
  const levels = [...new Set(stack.map((e) => levelOfPiece(e.piece)))].sort((a, b) => b - a);
  // A pillbox is a Location of its own (B30.1): its units are listed under their own heading, above the ground's.
  const inPillbox = (p: Piece) => p.loc.kind === 'hex' && p.loc.sub === 'pb';
  const pillboxUnits = stack.filter((e) => inPillbox(e.piece));
  // A concealed enemy stack is its "?" and the counters beneath it (SK4 8.3: the height of a stack is plain to see). In full
  // ASL the stand-in's count is the stack's whole height, "?" included (ASLRB A12.11), and the "?" row already counts once.
  const czFull = (env.statics as Statics).scenario.ruleset === 'full-asl';
  const beneath = (p: Piece) => blanksBeneath(p, czFull);
  const rows = stack.reduce((n, e) => n + 1 + e.held.length, 0);
  // A stack this seat may not inspect (ASLRB A12.16) has a stand-in row that is no counter of its own: only the counters
  // beneath the top one, which `beneath` already counts (as the map's pile draws them). When every unit is in the stack's
  // entrenchment, that counter is the top one (ASLRB A2.9, B27.1): counted here as the map's chip counts it.
  const entTop = (p: Piece) => isUninspectedStandIn(p) && p.loc.kind === 'hex' && !!p.loc.pos?.ent;
  const total = rows + stack.reduce((n, e) => n + beneath(e.piece) - (isUninspectedStandIn(e.piece) ? 1 : 0) + (entTop(e.piece) ? 1 : 0), 0);
  // A lone vehicle on the map gets the big card: its counter unmarked, and its values read out.
  const vehicles = stack.filter((e) => defOf(env, e.piece).kind === 'vehicle');
  const big = vehicles.length === 1 && vehicles[0]!.piece.loc.kind === 'hex' && !vehicles[0]!.piece.tags['wreck'] ? vehicles[0]!.piece.id : null;
  const W = big ? 340 : 240;
  const estH = 44 + rows * 46 + (big ? 300 : 0) + (interactive ? 22 : 0);
  const area = measured?.area ?? { left: 0, top: 0, right: bounds.w, bottom: bounds.h };
  const cardH = measured && measured.h > 0 ? measured.h : estH;
  const { left, top, maxHeight, maxWidth } = placeStackPeek(at, { w: measured && measured.w > 0 ? measured.w : W, h: cardH }, area);
  // A hover card takes no pointer events, so a card cut to the playing area cannot be scrolled: it says what lies below
  // and how to get a card that scrolls (one that stays while pointed at).
  const cutShort = !interactive && Number.isFinite(maxHeight) && maxHeight > 0 && cardH > maxHeight;
  const row = (p: Piece, nested: boolean) => {
    const d = defOf(env, p);
    // A prisoner shows its prisoner face (the back of the white Unarmed counter; ASLRB A20.5).
    const prisoner = p.loc.kind === 'guarded' || p.tags['prisoner'] === true;
    const flipped = p.tags['broken'] === true || (p.tags['malf'] === true && d.kind !== 'vehicle') || p.tags['wreck'] === true || prisoner || woundedHeroFace(p) || p.tags['dcSet'] === true;
    // An enemy's concealed stack (SK4 8.3.2) is one "?" counter, nothing beneath it to list.
    const nat = d.kind === 'unknown' ? ((env.statics as Statics).scenario.sides.find((x) => x.side === p.side)?.nationality ?? d.nationality) : d.nationality;
    const img = d.kind === 'unknown' ? markerImage(`${qmarkArt(p, (env.statics as Statics).scenario.ruleset === 'full-asl')}-${nat}`) : prisoner && d.kind === 'leader' ? markerImage('PrisL') : counterFace(p.defId, flipped, p.tags['limbered'] === true);
    const under = p.tags['counters'];
    const fullAsl = (env.statics as Statics).scenario.ruleset === 'full-asl';
    const st =
      isCz(p)
        ? [{ label: czLabel(env, p) }]
        : d.kind === 'unknown'
          ? [{ label: fullAsl ? `${typeof under === 'number' ? t('board.stackPeek.concealedHigh', { count: under }) : t('board.stackPeek.concealedQ')}${standInNote(p)}` : typeof under === 'number' ? t('board.stackPeek.concealedOver', { count: under }) : t('board.stackPeek.concealedOne') }]
          : statusOf(env, p);
    // An unarmored vehicle has no CE/BU status (ASLRB D5.3): no pill.
    const crew = d.kind === 'vehicle' && !d.unarmored ? crewOf(p) : null;
    if (d.kind === 'vehicle' && p.tags['vca'] !== undefined && !p.tags['wreck']) {
      const vca = spineName(env, Number(p.tags['vca']));
      const turned = d.turret !== 'NT' && p.tags['ca'] !== undefined && p.tags['ca'] !== p.tags['vca'];
      st.unshift({ label: turned ? t('board.stackPeek.facesTurret', { hull: vca, turret: spineName(env, Number(p.tags['ca'])) }) : t('board.stackPeek.faces', { hull: vca }) });
    }
    // Full ASL: an AFV's Riders by name, on its own line (ASLRB D6.2); they are listed above it as well.
    const riders = d.kind === 'vehicle' ? ridersNote(env, p) : null;
    if (riders) st.push({ label: riders });
    // Full ASL: its Passengers, and an armored halftrack's whether CE or BU (ASLRB D6.1, D6.62).
    const pax = d.kind === 'vehicle' ? passengersNote(env, p) : null;
    if (pax) st.push({ label: pax });
    // Full ASL: an LVT4's Gun and vehicle Passengers (U.S. Vehicle Note 51).
    const cargo = d.kind === 'vehicle' && fullAsl ? cargoNote(env, p) : null;
    if (cargo) st.push({ label: cargo });
    // Full ASL: a DD tank's screens, erect, dropped or worthless (ASLRB D16.1).
    const screens = d.kind === 'vehicle' && fullAsl ? screensNote(env, p.id) : null;
    if (screens) st.push({ label: screens });
    // Full ASL: radioless, its platoon, a failed radioless NTC (ASLRB D14.1, D14.2, D14.23).
    if (d.kind === 'vehicle' && fullAsl) for (const label of platoonNotes(env, p)) st.push({ label });
    // A Gun a SMC holds (A21.13) lies above him (A4.43), where another unit's Gun would be: the card names its holder.
    const gunHolder = d.kind === 'gun' && p.loc.kind === 'held' ? env.state.pieces[p.loc.by] : undefined;
    if (gunHolder && smc(env, gunHolder)) st.unshift({ label: `held by ${pieceLabel(env, gunHolder)} (A21.13)` });
    if (p.loc.kind === 'hex' && p.loc.pos?.ent) st.unshift({ label: p.loc.pos.ent === 'ditch' ? t('board.stackPeek.inAtDitch') : t('board.stackPeek.inThe', { entrenchment: p.loc.pos.ent }) });
    if (p.loc.kind === 'hex' && p.loc.pos?.wire) st.unshift({ label: p.loc.pos.wire === 'on' ? t('board.stackPeek.onWire') : t('board.stackPeek.beneathWire') });
    // Full ASL: the minefield attacks this unit of the moving stack has just come through (ASLRB B28.41).
    for (const m of lastMineAttacks(env).filter((x) => x.units.includes(p.id))) st.unshift({ label: m.way === 'exit' ? t('board.stackPeek.minefieldLeaving', { hex: hexName(env, m.hex) }) : t('board.stackPeek.minefieldEntering', { hex: hexName(env, m.hex) }) });
    const can = !!interactive && interactive.selectable(p);
    const sel = !!interactive && interactive.selected.has(p.id);
    const sheet = p.id === big && d.kind === 'vehicle' ? vehicleSheet(env, p, d) : null;
    const body = isUninspectedStandIn(p) ? (
      <UninspectedRow env={env} standIn={p} book={lastSeen} />
    ) : sheet ? (
      <>
        <span className="peek-veh">
          {img ? <img className="peek-veh-img" src={img} alt="" width={112} height={112} draggable={false} /> : <span className="noimg" />}
          <span className="peek-name">
            <span className="peek-veh-name">{pieceLabel(env, p)}</span>
            {crew && <CrewPill crew={crew} big />}
            {st.length > 0 && <StatusLine st={st} />}
            {st.some((x) => x.marker && markerImage(x.marker)) && (
              <span className="peek-markers">
                {markerChits(st).map((x) => (
                  <img key={x.marker} src={markerImage(x.marker!)!} alt={x.label} title={x.label} width={26} height={26} draggable={false} />
                ))}
              </span>
            )}
          </span>
          {sel && <span className="peek-check">✓</span>}
        </span>
        <span className="peek-sheet">
          {sheet.map(([k, v]) => (
            <span key={k} className="peek-sheet-row">
              <span className="k">{k}</span>
              <span className="v">{v}</span>
            </span>
          ))}
        </span>
      </>
    ) : (
      <>
        {img ? <CounterPortrait env={env} piece={p} src={img} /> : <span className="noimg" />}
        <span className="peek-name">
          <span>
            {crew && <CrewPill crew={crew} />}
            {pieceLabel(env, p)}{defOf(env, p).kind === 'gun' ? ` · ${t('board.stackPeek.gun', { ident: String(gunIdent(env, p)) })}` : ''}
            {(() => {
              // The victory conditions' group of forces it counts for ("a unit of each company in the same building").
              const g = vcGroupOf(env, p);
              return g ? <span className="peek-vc-group" title={t('panels.stackInspector.vcGroupTitle', { group: g })}> · {g}</span> : null;
            })()}
          </span>
          {st.length > 0 && <StatusLine st={st} />}
        </span>
        {st.some((x) => x.marker) && (
          <span className="peek-markers">
            {markerChits(st).map((x) => (
              <img key={x.marker} src={markerImage(x.marker!)!} alt={x.label} title={x.label} width={26} height={26} draggable={false} />
            ))}
          </span>
        )}
        {sel && <span className="peek-check">✓</span>}
      </>
    );
    const cls = `peek-row ${nested ? 'nested' : ''} ${sheet ? 'big' : ''} side-${p.side}`;
    if (!interactive) return <li key={p.id} className={cls}>{body}</li>;
    return (
      <li key={p.id} className={`${cls} ${can ? 'can' : 'foreign'} ${sel ? 'sel' : ''}`}>
        <button
          type="button"
          onClick={() => can && interactive.onToggle(p.id)}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const pane = (e.currentTarget.closest('.board-pane') as HTMLElement | null)?.getBoundingClientRect();
            interactive.onChitContextMenu(p, { x: e.clientX - (pane?.left ?? 0), y: e.clientY - (pane?.top ?? 0) });
          }}
          title={can ? (sel ? t('board.stackPeek.deselectTitle') : t('board.stackPeek.selectTitle')) : t('board.stackPeek.detailsTitle')}
        >
          {body}
        </button>
      </li>
    );
  };
  return (
    <div
      ref={card}
      className={`stack-peek ${interactive ? 'interactive' : ''}`}
      style={{
        left,
        top,
        width: W,
        ...(Number.isFinite(maxHeight) && maxHeight > 0 ? { maxHeight } : {}),
        ...(Number.isFinite(maxWidth) && maxWidth > 0 ? { maxWidth } : {}),
      }}
      onClick={(e) => e.stopPropagation()}
      onPointerEnter={interactive?.onEnter}
      onPointerLeave={interactive?.onLeave}
    >
      {interactive?.onClose && (
        <button className="peek-close ghost" onClick={interactive.onClose} aria-label={t('board.stackPeek.close')} title={t('board.stackPeek.closeTitle')}>
          ✕
        </button>
      )}
      <div className="peek-top">
        {placements && <HexArt env={env} hex={hex} placements={placements} rotation={rotation ?? 0} />}
        <div className="peek-top-text">
          <div className="peek-head">
            <b>{hexName(env, hex)}</b>
            <span className="peek-markers">
              {locationMarkers(env, hex).map((m, i) => (
                <span key={`${m.marker}-${i}`} className="peek-marker" title={m.label} style={m.tint ? { backgroundColor: m.tint, WebkitMaskImage: `url(${markerImage(m.marker)!})`, maskImage: `url(${markerImage(m.marker)!})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' } : undefined}>
                  <img src={markerImage(m.marker)!} alt={m.label} width={26} height={26} draggable={false} style={m.tint ? { mixBlendMode: 'multiply' } : undefined} />
                </span>
              ))}
            </span>
            <span className="muted">{t('board.stackPeek.counters', { count: total })}</span>
          </div>
          <div className="peek-ground">{groundOf(env, hex)}</div>
          {controlLine(env, hex) && <div className="peek-ground peek-control">{controlLine(env, hex)}</div>}
          {fireLines(env, hex).map((l) => (
            <div key={l} className="peek-fire">{l}</div>
          ))}
          {forts.map((f, i) => (
            <div key={`f${i}`} className={`peek-fort ${f.hidden ? 'hidden' : ''}`}>
              <img src={markerImage(f.marker) ?? ''} alt="" width={22} height={22} draggable={false} /> {f.label}
            </div>
          ))}
        </div>
      </div>
      {lanes.map((l, i) => (
        // The card's full width: a lane's line names its FP, source and order of attack.
        <div key={`l${i}`} className="peek-fort peek-lane">
          <span className="peek-fl" aria-hidden="true">{t('board.stackPeek.fireLane', { id: l.id })}</span> {l.text}
        </div>
      ))}
      {/* Top down, as on the board: a unit's weapons lie on top of it (SW over Gun), so they read first. */}
      {/* Full ASL: a building hex holding more than one Location is listed by Location, the highest first (ASLRB A2.8). */}
      <ul>
        {pillboxUnits.length > 0 && [
          <li key="pb" className="peek-loc loc-head upper">
            {t('board.stackPeek.pillbox')}
          </li>,
          ...pillboxUnits.map((e) => [...[...e.held].reverse().map((h) => row(h, true)), row(e.piece, false)]),
          <li key="pb-ground" className="peek-loc loc-head ground">
            {t('board.stackPeek.outsidePillbox')}
          </li>,
        ]}
        {levels.length < 2
          ? stack.filter((e) => !inPillbox(e.piece)).map((e) => [...[...e.held].reverse().map((h) => row(h, true)), row(e.piece, false)])
          : levels.map((lv) => [
              <li key={`lv${lv}`} className={`peek-loc loc-head ${lv ? 'upper' : 'ground'}`}>
                {lv ? <img src={markerImage(`Lev${lv}`) ?? ''} alt="" width={18} height={18} draggable={false} /> : null}
                {lv ? t('board.stackPeek.levelHead', { level: lv }) : t('board.stackPeek.groundLevel')}
              </li>,
              ...stack.filter((e) => levelOfPiece(e.piece) === lv && !inPillbox(e.piece)).map((e) => [...[...e.held].reverse().map((h) => row(h, true)), row(e.piece, false)]),
            ])}
      </ul>
      {interactive && (stack.some((e) => interactive.selectable(e.piece)) || interactive.onClose) && (
        <div className="peek-hint">{[stack.some((e) => interactive.selectable(e.piece)) && t('board.stackPeek.hintSelect'), interactive.onClose && t('board.stackPeek.hintEsc')].filter(Boolean).join(' · ')}</div>
      )}
      {cutShort && <div className="peek-more">{t('board.stackPeek.moreBelow', { setting: t('settings.board.stackCardHold') })}</div>}
    </div>
  );
}
