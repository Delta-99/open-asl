import type { Action, Decision, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import { CAV_PREVENTION, cavalryPreventionGuns, chargeTerrainIllegal, horseCaptureIllegal, ledHorses, recombineHorsesIllegal, smcHorseIllegal, cavalryWaveState, cwChoice, cwRiderGroup, cwStepIllegal, cwUnitIllegal, defOf, isHorse, isPersonnelDef, setupMountedIllegal, hexNamer, hexOfLoc, horseOf, horsesAt, isCavalry, isCavGalloping, isWagon, knownEnemyOccupantsAt, locOf, moveState, pairOf, pieceLabel, statics, vehicle, wagonPairs } from '@asl/rules';
import { t } from '../i18n';

/*
 * Cavalry (ASLRB A13) and horse-drawn wagons (D12) on the wheel: the moving stack's Mount, Dismount, Gallop and Charge
 * entries, and a wagon's Gallop, Combine and Split; every one greyed with the engine's reason when it may not.
 */

export { CAV_PREVENTION };

type Check = (a: Omit<Action, 'decisionId' | 'side'>) => string | null;

export interface CavEntry {
  label: string;
  action: Omit<Action, 'decisionId' | 'side'> & Record<string, unknown>;
  disabled: string | null;
  hint: string;
}
export interface CavGroup {
  label: string;
  hint: string;
  entries: CavEntry[];
}

const short = (env: QueryEnv, id: PieceId) => pieceLabel(env, env.state.pieces[id]!).replace(/^\S+ /, '');
const entry = (check: Check, label: string, action: CavEntry['action'], hint: string): CavEntry => ({ label, action, disabled: check(action), hint });

/** The moving Infantry/Cavalry stack's entries (A13.31, A13.36, A13.6); `[]` with no such stack. */
export function cavalryMoveEntries(env: QueryEnv, check: Check): { entries: CavEntry[]; charge: CavGroup | null } {
  const ms = moveState(env);
  if (!ms || ms.vehicle || !ms.hex) return { entries: [], charge: null };
  const loc = locOf(env.state, env.state.pieces[ms.units[0]!]!) ?? ms.hex;
  const out: CavEntry[] = [];
  const mounted = ms.units.filter((u) => isCavalry(env, u));
  const foot = ms.units.filter((u) => !isCavalry(env, u));
  if (foot.length) {
    for (const h of horsesAt(env, loc).filter((p) => p.side === env.state.attacker)) {
      out.push(entry(check, t('game.cavalry.mount', { horse: short(env, h.id) }), { type: 'cav.mount', units: foot, horse: h.id }, t('game.cavalry.mountHint')));
    }
  }
  if (mounted.length) out.push(entry(check, t('game.cavalry.dismount'), { type: 'cav.dismount', units: mounted }, t('game.cavalry.dismountHint')));
  // A13.7: lead the unmounted Horses of the Location; eliminate one led; A13.32: a SMC Horse for a Cavalry SMC; capture an
  // enemy Horse (A4.44).
  const led = ledHorses(env);
  for (const h of horsesAt(env, loc).filter((p) => p.side === env.state.attacker && !led.includes(p.id) && !Object.values(env.state.pieces).some((x) => x.tags['cav.horse'] === p.id && x.loc.kind !== 'eliminated')))
    out.push(entry(check, t('game.cavalry.lead', { horse: short(env, h.id) }), { type: 'cav.lead', horses: [h.id] }, t('game.cavalry.leadHint')));
  for (const h of led) out.push(entry(check, t('game.cavalry.killHorse', { horse: short(env, h) }), { type: 'cav.killHorse', horse: h }, t('game.cavalry.killHorseHint')));
  for (const u of mounted) if (smcHorseIllegal(env, u) === null) out.push(entry(check, t('game.cavalry.smcHorse', { unit: short(env, u) }), { type: 'cav.smcHorse', unit: u }, t('game.cavalry.smcHorseHint')));
  for (const h of horsesAt(env, loc).filter((p) => p.side !== env.state.attacker)) {
    const by = foot.find((u) => horseCaptureIllegal(env, u, h.id) === null) ?? foot[0] ?? ms.units[0]!;
    out.push(entry(check, t('game.cavalry.capture', { horse: short(env, h.id), unit: short(env, by) }), { type: 'cav.capture', unit: by, horse: h.id }, t('game.cavalry.captureHint')));
  }
  const horses = [...new Set(mounted.map((u) => horseOf(env, u)!))].sort();
  for (const h of horses) if (!isCavGalloping(env.state.pieces[h])) out.push(entry(check, t('game.cavalry.gallop', { horse: short(env, h) }), { type: 'cav.gallop', horse: h }, t('game.cavalry.gallopHint')));
  // The Charge: one entry per Known enemy Location three hexes or more away that Cavalry "can Gallop into" (A13.6; a
  // building, woods or Water Obstacle is never a Charge target, so it is not listed); the board does not pick it.
  let charge: CavGroup | null = null;
  if (mounted.length && mounted.length === ms.units.length) {
    const map = statics(env).map;
    const locs = new Set<string>();
    for (const p of Object.values(env.state.pieces)) {
      if (p.side === env.state.attacker || p.loc.kind !== 'hex') continue;
      const l = locOf(env.state, p)!;
      if (map.distance(ms.hex, p.loc.hex) >= 3 && !chargeTerrainIllegal(env, l) && knownEnemyOccupantsAt(env, l, env.state.attacker).length) locs.add(l);
    }
    const gallop = !horses.every((h) => isCavGalloping(env.state.pieces[h]));
    const entries = [...locs].sort().map((target) => entry(check, t('game.cavalry.chargeAt', { hex: hexNamer(env)(hexOfLoc(target)) }), { type: 'cav.charge', target, ...(gallop ? { gallop: true } : {}) }, t(gallop ? 'game.cavalry.chargeGallopHint' : 'game.cavalry.chargeHint')));
    if (entries.length) charge = { label: t('game.cavalry.charge'), hint: t('game.cavalry.chargeHint'), entries };
  }
  return { entries: out, charge };
}

/** A wagon's entries (D12.4, D12.1): Gallop; Combine with another wagon in its Location, or Split its pair. */
export function wagonEntries(env: QueryEnv, wagon: PieceId, check: Check): CavEntry[] {
  const w = env.state.pieces[wagon];
  if (!w || w.loc.kind !== 'hex' || !isWagon(vehicle(env, w))) return [];
  const out: CavEntry[] = [entry(check, t('game.wagon.gallop'), { type: 'wagon.gallop', vehicle: wagon }, t('game.wagon.gallopHint'))];
  const pairs = wagonPairs(env);
  if (pairs[wagon]) out.push(entry(check, t('game.wagon.split'), { type: 'wagon.split', lead: wagon }, t('game.wagon.splitHint')));
  else if (!pairOf(env, wagon)) {
    for (const o of Object.values(env.state.pieces).sort((a, b) => (a.id < b.id ? -1 : 1))) {
      if (o.id === wagon || o.side !== w.side || o.loc.kind !== 'hex' || o.loc.hex !== w.loc.hex || !isWagon(vehicle(env, o)) || pairs[o.id] || pairOf(env, o.id)) continue;
      out.push(entry(check, t('game.wagon.combine', { other: short(env, o.id) }), { type: 'wagon.combine', lead: wagon, second: o.id }, t('game.wagon.combineHint')));
    }
  }
  return out;
}

/**
 * A13.351: the Gun crews' OVR Prevention shots (C5.64) at Cavalry entering their Location, on the wheel of that hex: one per
 * Gun and ammunition. "Must": no Pass.
 */
export function cavalryPreventionEntries(env: QueryEnv, decision: Decision | null | undefined, hex: string, legal: readonly Action[], ammoName: (k: string) => string): CavEntry[] {
  if (decision?.kind !== CAV_PREVENTION) return [];
  const at = (decision.data as { hex: string }).hex;
  if (hexOfLoc(at) !== hex.split(':')[0]) return [];
  const out: CavEntry[] = [];
  for (const g of cavalryPreventionGuns(env)) {
    const shots = legal.filter((a) => a.type === 'cav.prevent' && a['gun'] === g.gun);
    for (const a of shots) {
      const ammo = a['ammo'] as string | undefined;
      out.push({
        label: ammo !== undefined && shots.length > 1 ? t('game.cavalry.preventAmmo', { gun: short(env, g.gun), ammo: ammoName(ammo) }) : t('game.cavalry.prevent', { gun: short(env, g.gun) }),
        action: { type: 'cav.prevent', gun: g.gun, ...(ammo !== undefined ? { ammo } : {}) },
        disabled: null,
        hint: t(g.intensive ? 'game.cavalry.preventIntensiveHint' : 'game.cavalry.preventHint'),
      });
    }
  }
  return out;
}

/** The "your call" text of A13.351's OVR Prevention. */
export function cavalryPreventionCall(at: string): { title: string; text: string } {
  return { title: t('game.cavalry.preventTitle', { at }), text: t('game.cavalry.preventText') };
}

/** Units set up mounted (A13.1): unit → Horse. */
export type MountedSpec = Record<PieceId, PieceId>;

/** The `mounted` entries still standing: each unit and its Horse placed in one hex. */
export const mountedField = (mounted: MountedSpec, pending: Record<PieceId, string>): MountedSpec =>
  Object.fromEntries(Object.entries(mounted).filter(([u, h]) => pending[u] && pending[u] === pending[h]));

/** The setup-wheel entries of `hex`: each Personnel unit of the setup there may start atop each Horse there (A13.1, A13.32). */
export function setupMountEntries(env: QueryEnv, side: SideId, hex: string, todo: Piece[], pending: Record<PieceId, string>, mounted: MountedSpec): { label: string; hint: string; active: boolean; disabled: string | null; next: MountedSpec }[] {
  const here = todo.filter((p) => pending[p.id] === hex);
  const horses = here.filter((p) => isHorse(env, p.id));
  const units = here.filter((p) => isPersonnelDef(defOf(env, p)));
  const live = mountedField(mounted, pending);
  const out = [];
  for (const h of horses)
    for (const u of units) {
      const active = live[u.id] === h.id;
      const { [u.id]: _, ...rest } = live;
      const next: MountedSpec = active ? rest : { ...rest, [u.id]: h.id };
      const why = active ? null : setupMountedIllegal(env, side, { type: 'setup.place', placements: pending, mounted: next } as never);
      out.push({
        label: t(active ? 'game.cavalry.setupMountOn' : 'game.cavalry.setupMount', { unit: short(env, u.id), horse: short(env, h.id) }),
        hint: why ?? t(active ? 'game.cavalry.setupMountOffHint' : 'game.cavalry.setupMountHint'),
        active,
        disabled: why,
        next,
      });
    }
  return out;
}

/** A Hex Grain's direction for the player: "N", or an alternate grain's two ("N/NE") (A25.231). */
const GRAIN_DIRS = ['N', 'NE', 'SE', 'S', 'SW', 'NW'];
export function grainWords(grain: string): string {
  const m = /^g([0-5])$|^a([0-5])([01])$/.exec(grain);
  if (!m) return grain;
  if (m[1]) return GRAIN_DIRS[Number(m[1])]!;
  const k = Number(m[2]);
  return `${GRAIN_DIRS[k]}/${GRAIN_DIRS[(k + 1) % 6]}${m[3] === '1' ? '′' : ''}`;
}

/**
 * The Cavalry Wave (A13.62) on a hex's wheel in the side's MPh: before one, a "Cavalry Wave" entry per declaration its
 * mounted leader here may make (greyed with the reason when none); during one, the Wave units' steps and Charges in this
 * hex, each greyed with the engine's reason.
 */
export function cavalryWaveEntries(env: QueryEnv, side: SideId, hex: string, legal: readonly Action[]): CavEntry[] {
  const name = hexNamer(env);
  const st = cavalryWaveState(env);
  const out: CavEntry[] = [];
  // The side's units in the hex: not the wheel's selectable movers, which a Wave under way (or Riders who start only
  // together) leave out.
  const own = Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && p.loc.hex === hex)
    .map((p) => p.id)
    .sort();
  if (st) {
    if (st.dff || st.stepping) return [];
    // The Riders of one Horse counter step and Charge as one (A13.32): one entry, by the first of them, naming them all.
    for (const u of st.units.filter((x) => own.includes(x) && !st.moved.includes(x) && cwRiderGroup(env, st, x)[0] === x)) {
      const who = cwRiderGroup(env, st, u).map((x) => short(env, x)).join(' + ');
      for (const o of cwChoice(env, u).options) {
        const action = { type: 'cw.step', unit: u, to: o.to, kind: o.kind };
        out.push({ label: t('game.cavalry.waveStep', { unit: who, hex: name(hexOfLoc(o.to)) }), action, disabled: cwStepIllegal(env, action), hint: t(o.enemy ? 'game.cavalry.waveStepEnemyHint' : 'game.cavalry.waveStepHint') });
      }
      for (const a of legal.filter((x) => x.type === 'cw.charge' && x['unit'] === u))
        out.push({ label: t('game.cavalry.waveCharge', { unit: who, hex: name(hexOfLoc(a['target'] as string)) }), action: { type: 'cw.charge', unit: u, target: a['target'] }, disabled: null, hint: t('game.cavalry.waveChargeHint') });
    }
    return out;
  }
  if (env.state.phase !== 'MPh' || env.state.attacker !== side || moveState(env)) return [];
  for (const l of own) {
    const p = env.state.pieces[l];
    if (!p || p.side !== side || !isCavalry(env, l) || defOf(env, p).kind !== 'leader') continue;
    const offers = legal.filter((a) => a.type === 'cw.declare' && a['leader'] === l);
    for (const a of offers) {
      const { side: _s, decisionId: _d, ...action } = a;
      out.push({
        label: t('game.cavalry.wave', { hex: name(hexOfLoc(a['target'] as string)), grain: grainWords(a['grain'] as string) }),
        action: action as CavEntry['action'],
        disabled: null,
        hint: t('game.cavalry.waveHint', { units: (a['units'] as PieceId[]).length, chargers: (a['chargers'] as PieceId[]).map((u) => short(env, u)).join(', ') }),
      });
    }
    if (!offers.length) out.push({ label: t('game.cavalry.waveNone'), action: { type: 'cw.declare' }, disabled: cwUnitIllegal(env, side, l) ?? t('game.cavalry.waveNoneHint'), hint: t('game.cavalry.waveNoneHint') });
  }
  return out;
}

/** The DEFENDER's turn to another Wave Location's Impulse-end window (D14.32), on that Location's hex. */
export function cavalryWaveWindowEntries(env: QueryEnv, hex: string, legal: readonly Action[]): CavEntry[] {
  return legal
    .filter((a) => a.type === 'cw.window' && hexOfLoc(a['loc'] as string) === hex)
    .map((a) => ({ label: t('game.cavalry.waveWindow', { hex: hexNamer(env)(hex) }), action: { type: 'cw.window', loc: a['loc'] }, disabled: null, hint: t('game.cavalry.waveWindowHint') }));
}

/**
 * Horse counters on a hex's wheel outside a move (A13.32, A13.7): Recombine two unmounted HS Horses (RPh, or the MPh
 * between moves); a Cavalry SMC's own SMC Horse before it moves; in the RPh, capture an enemy Horse as a unit's sole
 * action (A4.44). Each greyed with the engine's reason.
 */
export function horseHexEntries(env: QueryEnv, side: SideId, hex: string, own: PieceId[], check: Check): CavEntry[] {
  const phase = env.state.phase;
  if ((phase !== 'MPh' && phase !== 'RPh') || moveState(env)) return [];
  const out: CavEntry[] = [];
  const here = Object.values(env.state.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === hex).sort((a, b) => (a.id < b.id ? -1 : 1));
  const hs = here.filter((p) => p.side === side && isHorse(env, p.id) && defOf(env, p).kind === 'horse' && (defOf(env, p) as { size?: number }).size === 2);
  for (let i = 0; i < hs.length; i++)
    for (let j = i + 1; j < hs.length; j++) {
      const horses = [hs[i]!.id, hs[j]!.id];
      if (recombineHorsesIllegal(env, side, horses) === null) out.push(entry(check, t('game.cavalry.recombine', { a: short(env, horses[0]!), b: short(env, horses[1]!) }), { type: 'cav.recombineHorses', horses }, t('game.cavalry.recombineHint')));
    }
  if (phase === 'MPh' && env.state.attacker === side)
    for (const u of own.filter((x) => isCavalry(env, x) && smcHorseIllegal(env, x) === null)) out.push(entry(check, t('game.cavalry.smcHorse', { unit: short(env, u) }), { type: 'cav.smcHorse', unit: u }, t('game.cavalry.smcHorseHint')));
  if (phase === 'RPh') {
    const foot = own.filter((u) => !isCavalry(env, u) && isPersonnelDef(defOf(env, env.state.pieces[u]!)));
    for (const h of here.filter((p) => isHorse(env, p.id) && p.side !== side)) {
      const by = foot.find((u) => horseCaptureIllegal(env, u, h.id) === null) ?? foot[0];
      if (by) out.push(entry(check, t('game.cavalry.capture', { horse: short(env, h.id), unit: short(env, by) }), { type: 'cav.capture', unit: by, horse: h.id }, t('game.cavalry.captureRphHint')));
    }
  }
  return out;
}
