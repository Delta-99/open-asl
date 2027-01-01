import type { Action, HexId, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import { artilleryMissions, artilleryObservers, statics, irDeclareIllegal, isNight, starshellUnitIllegal, UNCLOAK_ACTION, CLOAK_COMBINE_ACTION, CLOAK_SPLIT_ACTION, cloakCombineIllegal, cloakSplitIllegal, cloaksAt, cloakLocs, uncloakIllegal, hexOfLoc, mortarIr, mortarIrIllegal, obaIrIllegal, pieceLabel, planeBatteries, planeEdgeHexes, planeEdgeIllegal, planeHex, planeOf, planeSightIllegal } from '@asl/rules';
import { MANDATORY_STEPS, MISSION_TYPES, OBA_CANCEL_ACTION, OBA_CONTACT_ACTION, OBA_CONVERT_ACTION, OBA_FFEC_REMOVE_ACTION, OBA_FFEC_SR_ACTION, OBA_FFE_NOW_ACTION, OBA_LEAVE_ACTION, accuracyOf, arIllegal, batteryState, correctIllegal, currentObserver, ffesAwaitingContact, isBarrageType, isPhoneDef, missionIllegal, obaContactOptions, obaMissionViews, onboardMission, preRegCount, preRegDirectIllegal, preRegHexes, type ObaMissionType } from '@asl/rules';
import { action, group, type WheelItem } from '../../board/ActionWheel';
import { t } from '../../i18n';
import { hexNamer, pieceLabel as unitLabel } from '../../game/describe';
import { batteryName } from './obaLabels';
import { allHexes } from './obaGeom';
import { missionName, type ObaPick } from './ObaMission';

/** Each Fire Mission's hint on the wheel (C1.7, C1.71, C1.72). */
const missionHint = (m: ObaMissionType) => (m === 'barrage' || m === 'smokeBarrage' || m === 'wpBarrage' ? t(`screen.obaMission.missionHint.${m}`) : m === 'harass' ? t('screen.obaMission.missionHint.harass') : m === 'smoke' ? t('screen.obaMission.missionHint.smoke') : m === 'wp' ? t('screen.obaMission.missionHint.wp') : t('screen.obaMission.missionHint.he'));

/**
 * The wheel entries that call a battery (ASLRB C1.2, C1.22, C1.63): at the start of his PFPh, or of the DFPh, the side
 * calls each battery whose Observer (or Offboard Observer) is in `hex`, Radio Contact or Maintenance as it stands; an entry
 * the rules refuse now (the start of the phase passed, the attempt made, the radio broken down) is greyed with the reason.
 * `check` is the session's validation (null: allowed), `run` submits the action.
 */
export function obaContactItems(env: QueryEnv, owner: SideId, hex: HexId, check: (a: Omit<Action, 'side' | 'decisionId'>) => string | null, run: (a: Omit<Action, 'side' | 'decisionId'>) => void): WheelItem[] {
  const phase = env.state.phase;
  if (phase !== 'PFPh' && phase !== 'DFPh') return [];
  return obaContactOptions(env, owner)
    // E7.61: an Observation Plane is called from the edge hex it observes from (once its target is sighted).
    .filter((o) => o.hex === hex && (o.observer || o.battery.offboard || o.battery.plane))
    .flatMap((o) => {
      const battery = batteryName(env, o.battery);
      const a = { type: OBA_CONTACT_ACTION, battery: o.battery.id };
      const err = check(a);
      const phone = isPhoneDef(env, o.battery);
      const label = o.battery.plane ? t('screen.obaContact.plane', { battery }) : o.battery.offboard ? t('screen.obaContact.offboard', { battery }) : o.maintain ? t('screen.obaContact.maintain', { battery }) : phone ? t('screen.obaContact.phone', { battery }) : t('screen.obaContact.contact', { battery });
      const params = { need: String(o.need ?? ''), drm: o.drm ? t('screen.obaContact.drm', { drm: o.drm }) : '', noMove: phase === 'PFPh' ? t('screen.obaContact.noMove') : '' };
      // C1.21: no Battery Access chit is drawn while a SR or FFE:1/2 is onboard (a FFE:C needs one).
      const mission = (o.observer || phone) && ['sr', 'ffe'].includes(onboardMission(env, o.battery.id));
      const hint = o.battery.plane ? t('screen.obaContact.hintPlane', params) : o.battery.offboard ? t('screen.obaContact.hintOffboard') : phone ? t(mission ? 'screen.obaContact.hintPhoneMission' : 'screen.obaContact.hintPhone', params) : t(mission ? 'screen.obaContact.hintMission' : 'screen.obaContact.hint', params);
      const out = [action(label, () => run(a), { icon: '📻', disabled: !!err, hint: err ?? hint })];
      // E1.931: an IR Fire Mission is declared with the Contact attempt before its first Battery Access draw.
      if (o.battery.ir && isNight(env)) {
        const ir = { type: OBA_CONTACT_ACTION, battery: o.battery.id, ir: true };
        const irErr = err ?? check(ir) ?? irDeclareIllegal(env, owner, o.battery);
        out.push(action(t('screen.obaContact.ir', { battery }), () => run(ir), { icon: '✷', disabled: !!irErr, hint: irErr ?? t('screen.obaContact.irHint', params) }));
      }
      return out;
    });
}

/**
 * The wheel entries for a mortar's IR (ASLRB E1.931): on the hex of each of the side's units manning an IR-capable mortar,
 * "Fire IR…" starts the pick of its hex on the map, then its method (E1.932). Greyed with the rules' reason when the mortar
 * may not fire one now (not its phase, already fired, no enemy unit seen).
 */
export function irMortarItems(env: QueryEnv, owner: SideId, hex: HexId, startPick: (p: ObaPick) => void): WheelItem[] {
  if (!isNight(env)) return [];
  const phase = env.state.phase;
  if (phase !== 'PFPh' && phase !== 'DFPh') return [];
  return Object.values(env.state.pieces)
    .filter((w) => w.side === owner && w.loc.kind === 'held' && mortarIr(env, w) && (() => {
      const by = env.state.pieces[(w.loc as { by: string }).by];
      return by?.loc.kind === 'hex' && by.loc.hex === hex;
    })())
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map((w) => {
      const err = mortarIrIllegal(env, owner, w.id);
      return action(t('screen.ir.mortar', { mortar: pieceLabel(env, w) }), () => startPick({ battery: w.id, mode: 'mortarIr' }), { icon: '✷', disabled: !!err, hint: err ?? t('screen.ir.mortarHint') });
    });
}

/**
 * The wheel entries for a Starshell (ASLRB E1.92-E1.922): on the hex of each of the side's leaders and MMC, "Fire a
 * Starshell…" starts the pick of its hex on the map, then its method. One per hex (one attempt per hex per phase); greyed
 * with the rules' reason (Usage dr failed, already tried in this hex, not Good Order, a non-leader after the first one).
 * `kind` is the decision: the PFPh/DFPh's phase decision, or Defensive First Fire's.
 */
export function starshellItems(env: QueryEnv, owner: SideId, hex: HexId, kind: string, startPick: (p: ObaPick) => void): WheelItem[] {
  if (!isNight(env)) return [];
  const units = Object.values(env.state.pieces)
    .filter((p) => p.side === owner && p.loc.kind === 'hex' && p.loc.hex === hex)
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const reasons = units.map((u) => ({ u, why: starshellUnitIllegal(env, owner, u.id, kind) }));
  // Not this phase, or no leader or MMC here: no entry at all.
  if (!reasons.length || reasons.every((r) => /Choose a unit|PFPh by the ATTACKER|Only a leader/.test(r.why ?? ''))) return [];
  const ok = reasons.find((r) => !r.why);
  const u = ok?.u ?? reasons.find((r) => !/Only a leader/.test(r.why ?? ''))!.u;
  const why = ok ? null : reasons.find((r) => !/Only a leader/.test(r.why ?? ''))!.why;
  return [action(t('screen.starshell.fire', { unit: unitLabel(env, u) }), () => startPick({ battery: u.id, mode: 'starshell' }), { icon: '✺', disabled: !!why, hint: why ?? t('screen.starshell.hint') })];
}

/**
 * Cloaking (ASLRB E1.4, E1.422): on a hex holding the side's Cloaking counters, at any time in its own phases, "Remove
 * Cloaking" (one entry per counter when several share the Location; the units stay beneath a "?", a Dummy is removed),
 * "Break … out" for each unit of a counter holding two or more (it leaves as a concealed unit of its own, an original unit
 * staying), and "Combine Cloaking counters" where two or more share the Location. Greyed with the reason while a stack moves.
 */
export function uncloakItems(env: QueryEnv, owner: SideId, hex: HexId, run: (a: Omit<Action, 'side' | 'decisionId'>) => void): WheelItem[] {
  if (!isNight(env)) return [];
  const out: WheelItem[] = [];
  for (const loc of cloakLocs(env, owner).filter((l) => hexOfLoc(l) === hex)) {
    const cs = cloaksAt(env, loc, owner);
    cs.forEach((c, k) => {
      const why = uncloakIllegal(env, owner, loc, cs.length > 1 ? c.key : undefined);
      const label = cs.length > 1 ? t('screen.cloak.removeN', { n: String(k + 1) }) : t('screen.cloak.remove');
      out.push(action(label, () => run({ type: UNCLOAK_ACTION, loc, ...(cs.length > 1 ? { cloak: c.key } : {}) }), { icon: '◌', disabled: !!why, hint: why ?? t('screen.cloak.removeHint') }));
    });
    const outs = cs.filter((c) => c.units.length > 1).flatMap((c) =>
      c.units.map((u) => {
        const why = cloakSplitIllegal(env, owner, [u.id]);
        return action(t('screen.cloak.breakOut', { unit: unitLabel(env, u) }), () => run({ type: CLOAK_SPLIT_ACTION, units: [u.id] }), { disabled: !!why, hint: why ?? t('screen.cloak.breakOutHint') });
      }),
    );
    if (outs.length) out.push(group(t('screen.cloak.breakOutGroup'), outs, { icon: '◌' }));
    if (cs.length > 1) {
      const why = cloakCombineIllegal(env, owner, loc);
      out.push(action(t('screen.cloak.combine'), () => run({ type: CLOAK_COMBINE_ACTION, loc }), { icon: '◌', disabled: !!why, hint: why ?? t('screen.cloak.combineHint') }));
    }
  }
  return out;
}

/**
 * The Observation Plane's Sighting TC (ASLRB E7.61): at the start of the side's PFPh or DFPh, "Observation Plane…" starts
 * the pick of its Friendly Board Edge hex, then of the planned Blast Area (from an edge hex, straight to the target).
 * Offered on every hex while it may be made; once it may not, greyed with the reason on the edge hexes only.
 */
export function planeSightItems(env: QueryEnv, owner: SideId, hex: HexId, startPick: (p: ObaPick) => void): WheelItem[] {
  const phase = env.state.phase;
  if (phase !== 'PFPh' && phase !== 'DFPh') return [];
  const out: WheelItem[] = [];
  for (const def of planeBatteries(env, owner)) {
    const err = planeSightIllegal(env, owner, def.id, null, null);
    const edges = planeEdgeHexes(env, def);
    const onEdge = edges.includes(hex);
    if (err && !onEdge && planeOf(env, def).hex !== hex) continue;
    const battery = batteryName(env, def);
    const pick: ObaPick = onEdge && !planeSightIllegal(env, owner, def.id, hex, null) ? { battery: def.id, mode: 'planeTarget', edge: hex } : { battery: def.id, mode: 'planeEdge' };
    out.push(action(t('screen.plane.sight', { battery }), () => startPick(pick), { icon: '✈', disabled: !!err, hint: err ?? (onEdge ? t('screen.plane.sightHereHint') : t('screen.plane.sightHint')) }));
  }
  return out;
}

/**
 * E7.61: "The owner may change the Observation Plane's hex at will": once its Sighting TC has named a hex, "Move the
 * Observation Plane…" starts the pick of another Friendly Board Edge hex. Offered on the plane's hex in any phase while he
 * holds the phase decision, and on every edge hex too in his PFPh/DFPh, where its OBA is directed; greyed with the reason
 * (a Recall, an opponent's Mistaken Attack) on the plane's hex only.
 */
export function planeMoveItems(env: QueryEnv, owner: SideId, hex: HexId, startPick: (p: ObaPick) => void): WheelItem[] {
  const fire = env.state.phase === 'PFPh' || env.state.phase === 'DFPh';
  const out: WheelItem[] = [];
  for (const def of planeBatteries(env, owner)) {
    const now = planeHex(env, def);
    if (!now) continue;
    const err = planeEdgeIllegal(env, owner, def.id, null);
    const here = now === hex;
    if (!here && (err || !fire || !planeEdgeHexes(env, def).includes(hex))) continue;
    out.push(action(t('screen.plane.move', { battery: batteryName(env, def) }), () => startPick({ battery: def.id, mode: 'planeMove' }), { icon: '✈', disabled: !!err, hint: err ?? t('screen.plane.moveHint') }));
  }
  return out;
}

type Submit = Omit<Action, 'side' | 'decisionId'>;

/**
 * The wheel entries of the request sequence (ASLRB C1.3-C1.4, C1.33-C1.343): on the Observer's hex (an Offboard Observer's
 * designated hex) and on the battery's SR or FFE, each step the battery may take now. An AR or a Correction starts a pick
 * on the map (`startPick`); the rest are submitted at once. An entry the rules refuse now is greyed with the reason, and a
 * battery done for the phase says so (C1.322).
 */
export function obaMissionItems(env: QueryEnv, owner: SideId, hex: HexId, check: (a: Submit) => string | null, run: (a: Submit) => void, startPick: (p: ObaPick) => void, picking: ObaPick | null, stopPick: () => void): WheelItem[] {
  const phase = env.state.phase;
  if (phase !== 'PFPh' && phase !== 'DFPh') return [];
  const out: WheelItem[] = [];
  if (picking) out.push(action(t('screen.obaMission.stopPick'), stopPick, { icon: '✕', hint: t('screen.obaMission.stopPickHint') }));
  // C1.5, C1.22: a FFE:1/2 waiting on the Contact attempt may be fired without it (on its hex or the Observer's).
  for (const def of ffesAwaitingContact(env, owner)) {
    const obs = def.offboard ? def.offboard.hex : def.plane ? (planeHex(env, def) ?? null) : (() => {
      const o = currentObserver(env, def);
      return o?.loc.kind === 'hex' ? o.loc.hex : null;
    })();
    if (hex !== obs && hex !== batteryState(env, def.id).ffe?.at.hex) continue;
    const a = { type: OBA_FFE_NOW_ACTION, battery: def.id };
    const err = check(a);
    out.push(group(t('screen.obaMission.ffeWaitGroup', { battery: batteryName(env, def) }), [action(t('screen.obaMission.ffeNow'), () => run(a), { icon: '💥', disabled: !!err, hint: err ?? t('screen.obaMission.ffeNowHint') })], { icon: '💥', hint: t('screen.obaMission.ffeWaitHint') }));
  }
  for (const v of obaMissionViews(env, owner)) {
    const def = v.battery;
    if (!v.step) continue;
    const obsHex = def.offboard ? def.offboard.hex : def.plane ? (planeHex(env, def) ?? null) : (() => {
      const o = currentObserver(env, def);
      return o?.loc.kind === 'hex' ? o.loc.hex : null;
    })();
    const at = v.sr ?? v.ffe?.at;
    if (hex !== obsHex && hex !== at?.hex) continue;
    const battery = batteryName(env, def);
    const id = def.id;
    const items: WheelItem[] = [];
    const act = (label: string, a: Submit, hint: string, icon?: string) => {
      const err = check(a);
      items.push(action(label, () => run(a), { disabled: !!err, hint: err ?? hint, ...(icon ? { icon } : {}) }));
    };
    const pickItem = (label: string, mode: ObaPick['mode'], err: string | null, hint: string, icon?: string, into: WheelItem[] = items, mission?: ObaMissionType) =>
      into.push(action(label, () => startPick({ battery: id, mode, ...(mission ? { mission } : {}) }), { disabled: !!err, hint: err ?? hint, ...(icon ? { icon } : {}) }));
    /** C1.7: the Fire Mission is announced as the FFE is called for: one entry per type, greyed with why it may not be. */
    // E12.3: a Barrage is only ever placed directly on a Barrage-capable Pre-Registered hex: its types are offered there
    // alone, never on a Conversion or a Correction.
    const missionGroup = (label: string, hint: string, entry: (m: ObaMissionType, into: WheelItem[]) => void, barrages = false) => {
      const sub: WheelItem[] = [];
      for (const m of MISSION_TYPES) if (barrages || !isBarrageType(m)) entry(m, sub);
      items.push(group(label, sub, { icon: '💥', hint }));
    };
    const convertEntry = (m: ObaMissionType, into: WheelItem[]) => {
      const a = { type: OBA_CONVERT_ACTION, battery: id, mission: m };
      const err = check(a);
      into.push(action(missionName(m), () => run(a), { disabled: !!err, hint: err ?? missionHint(m) }));
    };
    const srWord = !!v.sr;
    switch (v.step) {
      case 'ar': {
        const arErr = arIllegal(env, owner, id, allHexes(env)[0] ?? hex);
        if (def.rocket) {
          // C1.9: Rocket OBA's AR becomes its FFE:1 at once (no SR, no Accuracy dr); HE Concentration is its only Fire Mission.
          pickItem(t('screen.obaMission.rocketAr'), 'ar', arErr, t('screen.obaMission.rocketArHint'), '🚀');
          missionGroup(t('screen.obaMission.rocketMissions'), t('screen.obaMission.rocketMissionsHint'), (m, into) => {
            if (m !== 'he') into.push(action(missionName(m), () => {}, { disabled: true, hint: missionIllegal(env, def, m) ?? missionHint(m) }));
          });
          break;
        }
        // E1.931: an IR Fire Mission's Observer fires an IR (its AR greyed with the reason), its hex then its method chosen.
        if (batteryState(env, id).ir) pickItem(t('screen.ir.oba'), 'ir', obaIrIllegal(env, owner, id, null), t('screen.ir.obaHint', { n: String((batteryState(env, id).ir?.fired ?? 0) + 1) }), '✷');
        pickItem(t('screen.obaMission.ar'), 'ar', arErr, t('screen.obaMission.arHint', { need: accuracyOf(env, def) > 0 ? String(accuracyOf(env, def)) : '—' }), '🎯');
        // C1.731: a battery with Pre-Registered hexes may put a FFE:1 straight onto an AR in one.
        if (preRegCount(def) > 0) {
          const pre = preRegHexes(env, id);
          missionGroup(t('screen.obaMission.preRegDirect'), t('screen.obaMission.preRegDirectHint'), (m, into) => {
            const usable = pre.some((h) => preRegDirectIllegal(env, def, h, m) === null);
            const err = arErr ?? missionIllegal(env, def, m) ?? (usable ? null : pre.length ? preRegDirectIllegal(env, def, pre[0]!, m) : t('screen.obaMission.preRegNone'));
            pickItem(`${missionName(m)}…`, 'ar', err, missionHint(m), undefined, into, m);
          }, true);
        }
        break;
      }
      case 'options':
      case 'srAfterFfeC':
        // E7.62: a Mistaken Attack's FFE is only ever Corrected (toward the unit it fell on or the original AR); the other
        // choices stay on the wheel, greyed with that reason.
        if (v.ffe?.mistaken) {
          pickItem(t('screen.obaMission.correctMistaken'), 'correct', correctIllegal(env, owner, id, null, false), t('screen.obaMission.correctMistakenHint'), '🎯');
          // E7.61, E7.62: he controls the plane for this Fire Mission, so he chooses the owner's edge hex it observes from.
          if (def.plane) pickItem(t('screen.obaMission.movePlane'), 'planeMove', planeEdgeIllegal(env, owner, id, null), t('screen.obaMission.movePlaneHint'), '✈');
          act(t('screen.obaMission.leaveFfe'), { type: OBA_LEAVE_ACTION, battery: id }, t('screen.obaMission.leaveFfeHint'));
          act(t('screen.obaMission.cancelFfe'), { type: OBA_CANCEL_ACTION, battery: id }, t('screen.obaMission.cancelFfeHint'));
          break;
        }
        act(srWord ? t('screen.obaMission.leaveSr') : t('screen.obaMission.leaveFfe'), { type: OBA_LEAVE_ACTION, battery: id }, srWord ? t('screen.obaMission.leaveSrHint') : t('screen.obaMission.leaveFfeHint'));
        pickItem(srWord ? t('screen.obaMission.correctSr') : t('screen.obaMission.correctFfe'), 'correct', correctIllegal(env, owner, id, null, false), srWord ? t('screen.obaMission.correctSrHint') : t('screen.obaMission.correctFfeHint'), '🎯');
        if (srWord && v.step === 'options') {
          const ccErr = correctIllegal(env, owner, id, null, true);
          missionGroup(t('screen.obaMission.correctConvert'), t('screen.obaMission.correctConvertHint'), (m, into) => pickItem(`${missionName(m)}…`, 'correctConvert', ccErr ?? missionIllegal(env, def, m), missionHint(m), undefined, into, m));
          missionGroup(t('screen.obaMission.convert'), t('screen.obaMission.convertHint'), convertEntry);
        }
        if (v.step === 'options') act(srWord ? t('screen.obaMission.cancelSr') : t('screen.obaMission.cancelFfe'), { type: OBA_CANCEL_ACTION, battery: id }, srWord ? t('screen.obaMission.cancelSrHint') : t('screen.obaMission.cancelFfeHint'));
        break;
      case 'ffeC':
        act(t('screen.obaMission.ffeCSr'), { type: OBA_FFEC_SR_ACTION, battery: id }, t('screen.obaMission.ffeCSrHint'));
        missionGroup(t('screen.obaMission.ffeCConvert'), t('screen.obaMission.ffeCConvertHint'), convertEntry);
        act(t('screen.obaMission.ffeCRemove'), { type: OBA_FFEC_REMOVE_ACTION, battery: id }, t('screen.obaMission.ffeCRemoveHint'));
        break;
      case 'done':
        items.push(action(t('screen.obaMission.done'), () => {}, { disabled: true, hint: t('screen.obaMission.doneHint') }));
        break;
    }
    if (items.length) out.push(group(t('screen.obaMission.group', { battery }), items, { icon: '💥', hint: v.ffe?.mistaken && v.step === 'options' ? t('screen.obaMission.mistakenHint') : v.must ? t('screen.obaMission.mustHint') : MANDATORY_STEPS.includes(v.step) ? t('screen.obaMission.choiceHint') : t('screen.obaMission.groupHint') }));
  }
  return out;
}

/**
 * Off-board artillery a card gives the side (SSR): at the start of its PFPh a leader calls a fire mission on `hex`. His LOS to
 * it is checked once the call is made (ASLRB A6.11), so every leader who may observe is offered at every hex, each with the
 * hex he stands in: two leaders of one kind (two 9-2s) are told apart only by where they are.
 */
export function ssrObaCallItems(env: QueryEnv, owner: SideId, hex: HexId, call: (observer: PieceId) => void): WheelItem[] {
  const oba = artilleryMissions(env, owner);
  if (!oba) return [];
  const spotters = artilleryObservers(env, owner, hex);
  const hexLabel = hexNamer(env);
  const label = t('screen.obaCall.label', { mission: oba.label, left: oba.left });
  const ssr = statics(env).scenario.ssr.find((r) => r.module === 'offboard-artillery' && (r.params as { side?: string } | undefined)?.side === owner);
  const hint = t('screen.obaCall.hint', { contact: String(ssr?.params?.['contact'] ?? '?') });
  const where = (l: Piece) => (l.loc.kind === 'hex' ? hexLabel(l.loc.hex) : '?');
  if (spotters.length === 1) return [action(t('screen.obaCall.oneObserver', { label, observer: unitLabel(env, spotters[0]!), hex: where(spotters[0]!) }), () => call(spotters[0]!.id), { icon: '✸', hint })];
  if (spotters.length > 1) return [group(label, spotters.map((l) => action(t('screen.obaCall.observer', { observer: unitLabel(env, l), hex: where(l) }), () => call(l.id), { hint })), { icon: '✸', hint })];
  return [];
}
