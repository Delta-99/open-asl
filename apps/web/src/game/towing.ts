import type { Action, HexId, Piece, PieceId, QueryEnv } from '@asl/engine';
import { afvRidersOf, coveredArc, gun, hookSmcGroups, isLimbered, locOf, mmc, neverMoves, passengersOf, pieceLabel, porteeGunOf, smc, smcCrewGroups, swHeldBy, towBarred, towedGunOf, unhookSmcGroups, vehicle } from '@asl/rules';
import { t } from '../i18n';

/**
 * Full ASL Gun movement on the wheel (ASLRB C10.1-C10.13, C10.2, C10.5, D5.41, D5.42): the entries each decision gets,
 * greyed with the engine's reason. An entry either runs its action or, with `ring`, asks for a Covered Arc on the map first
 * (the current spine keeps the Gun's CA).
 */
export interface TowEntry {
  label: string;
  hint: string;
  disabled?: boolean;
  action?: Omit<Action, 'side' | 'decisionId'>;
  ring?: { gun: PieceId; current: number; action(spine: number): Omit<Action, 'side' | 'decisionId'> };
}
type Check = (a: Omit<Action, 'side' | 'decisionId'>) => string | null;

const name = (env: QueryEnv, p: Piece | undefined) => pieceLabel(env, p).replace(/^\S+ /, '');
const entry = (label: string, hint: string, why: string | null, rest: Pick<TowEntry, 'action' | 'ring'>): TowEntry => (why ? { label, hint: why, disabled: true } : { label, hint, ...rest });

/**
 * The crews a Gun held by `holder` may be worked by (ASLRB C10.111): the holder alone when it is a MMC, else each choice of
 * four more SMC with the SMC holding it (`undefined` when none is open, so the entry greys with the engine's reason).
 */
const crewChoices = (env: QueryEnv, holder: Piece | undefined): (PieceId[] | undefined)[] => {
  if (!holder || !smc(env, holder)) return [undefined];
  const groups = smcCrewGroups(env, holder);
  return groups.length ? groups : [undefined];
};
/** " (with A, B, C, D)" naming a five-SMC crew's other four. */
const withSmc = (env: QueryEnv, ids: PieceId[] | undefined) => (ids?.length ? t('screen.towing.withSmc', { units: ids.map((id) => name(env, env.state.pieces[id])).join(', ') }) : '');

/**
 * While a stack pushes a Gun (ASLRB C10.3, SK4 6.5), why it may not push it into `hex`: the push's own refusal (a building
 * for a large Gun, B23.423; terrain, C2.7; MF), never the plain step's. Null when some push into `hex` is open; undefined
 * when the stack is not pushing.
 */
export function pushRefusal(ms: { manhandle?: unknown } | null | undefined, hex: HexId, check: Check): string | null | undefined {
  if (!ms?.manhandle) return undefined;
  const why = check({ type: 'move.manhandle', to: hex });
  return !why || !check({ type: 'move.manhandle', to: hex, woods: true }) ? null : why;
}

/** Limber or unlimber each Gun the side's units hold here (C10.2): never a QSU Gun, or one marked NM or RFNM. */
export function limberEntries(env: QueryEnv, units: Piece[], check: Check): TowEntry[] {
  const out: TowEntry[] = [];
  for (const u of units)
    for (const g of swHeldBy(env.state, u.id)) {
      const d = gun(env, g);
      if (!d || d.qsu || neverMoves(d)) continue;
      const limber = !isLimbered(g);
      const type = limber ? 'gun.limber' : 'gun.unlimber';
      const current = coveredArc(g);
      for (const sm of crewChoices(env, u)) {
        const extra = sm ? { smc: sm } : {};
        out.push(
          entry(t(limber ? 'screen.towing.limber' : 'screen.towing.unlimber', { gun: name(env, g) }) + withSmc(env, sm), t(limber ? 'screen.towing.limberHint' : 'screen.towing.unlimberHint'), check({ type, gun: g.id, ...extra }), {
            ring: { gun: g.id, current, action: (spine) => ({ type, gun: g.id, ...extra, ...(spine === current ? {} : { ca: spine }) }) },
          }),
        );
      }
    }
  return out;
}

/** The entries of a vehicle taken up for its MPh and Stopped (C10.11, C10.12): hook up each Gun here, or unhook its own. */
export function hookEntries(env: QueryEnv, v: Piece, check: Check): TowEntry[] {
  const out: TowEntry[] = [];
  const towed = towedGunOf(env, v.id);
  if (towed) {
    const current = coveredArc(towed);
    const plainWhy = check({ type: 'tow.unhook', vehicle: v.id });
    // Five SMC aboard or beside it may unhook it as its crew (C10.111): one entry per group, the first taking the Gun.
    const groups = unhookSmcGroups(env, v.id);
    if (!plainWhy || !groups.length)
      out.push(
        entry(t('screen.towing.unhook', { gun: name(env, towed) }), t('screen.towing.unhookHint'), plainWhy, {
          ring: { gun: towed.id, current, action: (spine) => ({ type: 'tow.unhook', vehicle: v.id, ...(spine === current ? {} : { ca: spine }) }) },
        }),
      );
    for (const [lead, ...rest] of groups) {
      const extra = { crew: lead!, smc: rest };
      out.push(
        entry(t('screen.towing.unhook', { gun: name(env, towed) }) + withSmc(env, [lead!, ...rest]), t('screen.towing.unhookHint'), check({ type: 'tow.unhook', vehicle: v.id, ...extra }), {
          ring: { gun: towed.id, current, action: (spine) => ({ type: 'tow.unhook', vehicle: v.id, ...extra, ...(spine === current ? {} : { ca: spine }) }) },
        }),
      );
    }
    return out;
  }
  const loc = locOf(env.state, v);
  const guns = Object.values(env.state.pieces)
    .filter((g) => g.side === v.side && g.loc.kind === 'held' && !!gun(env, g) && !neverMoves(gun(env, g)))
    .filter((g) => {
      const crew = env.state.pieces[(g.loc as { by: PieceId }).by];
      return !!crew && crew.loc.kind === 'hex' && locOf(env.state, crew) === loc;
    })
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  for (const g of guns) {
    // A Gun this vehicle may never tow (C10.1: T# above the M#, h-d, Tow NA) keeps one greyed entry with that reason.
    const current = coveredArc(g);
    // Five SMC who pushed the Gun into the vehicle's hex are TI, yet hook it up (C10.31): the engine's groups say who may.
    const groups = hookSmcGroups(env, g);
    for (const sm of groups.length ? groups : [undefined])
      for (const load of [false, true]) {
        const extra = sm ? { smc: sm } : {};
        const why = check({ type: 'tow.hook', vehicle: v.id, gun: g.id, ...extra, ...(load ? { load } : {}) });
        if (load && why && !check({ type: 'tow.hook', vehicle: v.id, gun: g.id, ...extra })) continue;
        out.push(
          entry(t(load ? 'screen.towing.hookLoad' : 'screen.towing.hook', { gun: name(env, g) }) + withSmc(env, sm), t('screen.towing.hookHint'), why, {
            ring: { gun: g.id, current, action: (spine) => ({ type: 'tow.hook', vehicle: v.id, gun: g.id, ...extra, ...(load ? { load } : {}), ...(spine === current ? {} : { ca: spine }) }) },
          }),
        );
        if (why) break;
      }
  }
  return out;
}

/** A vehicle not yet moved this MPh: its crew may abandon it (D5.41), unhooking a towed Gun as it does. */
export function abandonEntries(env: QueryEnv, v: Piece, check: Check): TowEntry[] {
  if (v.tags['abandoned']) return [];
  // Its Passengers/Riders are not crew: they stay aboard (D5.41; a broken Passenger routs out beneath it, D6.1).
  const hint = afvRidersOf(env, v.id).length ? 'screen.towing.abandonHintRiders' : passengersOf(env, v.id).length ? 'screen.towing.abandonHintPassengers' : 'screen.towing.abandonHint';
  const out = [entry(t('screen.towing.abandon', { vehicle: name(env, v) }), t(hint), check({ type: 'vehicle.abandon', vehicle: v.id }), { action: { type: 'vehicle.abandon', vehicle: v.id } })];
  const towed = towedGunOf(env, v.id);
  if (towed) {
    const current = coveredArc(towed);
    out.push(
      entry(t('screen.towing.abandonUnhook', { gun: name(env, towed) }), t('screen.towing.abandonUnhookHint'), check({ type: 'vehicle.abandon', vehicle: v.id, unhook: true }), {
        ring: { gun: towed.id, current, action: (spine) => ({ type: 'vehicle.abandon', vehicle: v.id, unhook: true, ...(spine === current ? {} : { ca: spine }) }) },
      }),
    );
  }
  return out;
}

/**
 * A crew counter on foot about to move (C10.51, D5.42): load the Gun it holds en portee onto a vehicle here (facing the
 * vehicle's front or its rear), unload the Gun a vehicle here carries, or enter an Abandoned vehicle as its crew.
 */
export function crewEntries(env: QueryEnv, crew: Piece, vehicles: Piece[], check: Check): TowEntry[] {
  if (mmc(env, crew)?.kind !== 'crew' || crew.loc.kind !== 'hex') return [];
  const out: TowEntry[] = [];
  const held = swHeldBy(env.state, crew.id).find((w) => gun(env, w));
  for (const v of vehicles) {
    if (v.side !== crew.side || !vehicle(env, v)) continue;
    if (held && gun(env, held)?.portee?.vehicles.includes(v.defId)) {
      const why = check({ type: 'move.portee', crew: crew.id, vehicle: v.id });
      out.push(entry(t('screen.towing.portee', { gun: name(env, held), vehicle: name(env, v) }), t('screen.towing.porteeHint'), why, { action: { type: 'move.portee', crew: crew.id, vehicle: v.id } }));
      if (!why) out.push(entry(t('screen.towing.porteeRear', { gun: name(env, held), vehicle: name(env, v) }), t('screen.towing.porteeRearHint'), null, { action: { type: 'move.portee', crew: crew.id, vehicle: v.id, rear: true } }));
    }
    const lying = porteeGunOf(env, v.id);
    if (!held && lying && lying.loc.kind === 'aboard')
      out.push(entry(t('screen.towing.unportee', { gun: name(env, lying), vehicle: name(env, v) }), t('screen.towing.unporteeHint'), check({ type: 'move.portee', crew: crew.id, vehicle: v.id }), { action: { type: 'move.portee', crew: crew.id, vehicle: v.id } }));
    if (v.tags['abandoned'] && !v.tags['wreck']) {
      out.push(entry(t('screen.towing.reenter', { vehicle: name(env, v) }), t('screen.towing.reenterHint'), check({ type: 'move.reenter', crew: crew.id, vehicle: v.id }), { action: { type: 'move.reenter', crew: crew.id, vehicle: v.id } }));
    }
  }
  return out;
}

/**
 * The Guns carried en portee in a side's vehicles in `hex` that their Passenger crew holds (ASLRB C10.54): they fire from
 * the vehicle, so the hex's wheel offers them as it does the Guns on the ground (the engine says when Portee Fire is NA).
 */
export function porteeGunsIn(env: QueryEnv, hex: string, side: string): Piece[] {
  return Object.values(env.state.pieces)
    .filter((v) => v.side === side && v.loc.kind === 'hex' && v.loc.hex === hex && !!vehicle(env, v) && !v.tags['wreck'])
    .flatMap((v) => {
      const g = porteeGunOf(env, v.id);
      const by = g?.loc.kind === 'held' ? env.state.pieces[g.loc.by] : undefined;
      return g && by?.loc.kind === 'aboard' && by.loc.by === v.id ? [g] : [];
    });
}

/** An Abandoned vehicle a crew re-enters may hook up a Gun here as it does (D5.42, C10.11): one entry per Gun. */
export function reenterHookEntries(env: QueryEnv, crew: Piece, v: Piece, check: Check): TowEntry[] {
  if (!v.tags['abandoned'] || mmc(env, crew)?.kind !== 'crew') return [];
  const loc = locOf(env.state, v);
  return Object.values(env.state.pieces)
    .filter((g) => g.side === v.side && g.loc.kind === 'held' && !!gun(env, g) && !towBarred(env, v, g))
    .filter((g) => {
      const c = env.state.pieces[(g.loc as { by: PieceId }).by];
      return !!c && c.loc.kind === 'hex' && locOf(env.state, c) === loc;
    })
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .flatMap((g) => {
      const current = coveredArc(g);
      return crewChoices(env, env.state.pieces[(g.loc as { by: PieceId }).by]).map((sm) => {
        const extra = sm ? { hookSmc: sm } : {};
        return entry(t('screen.towing.reenterHook', { vehicle: name(env, v), gun: name(env, g) }) + withSmc(env, sm), t('screen.towing.reenterHookHint'), check({ type: 'move.reenter', crew: crew.id, vehicle: v.id, hook: g.id, ...extra }), {
          ring: { gun: g.id, current, action: (spine) => ({ type: 'move.reenter', crew: crew.id, vehicle: v.id, hook: g.id, ...extra, ...(spine === current ? {} : { ca: spine }) }) },
        });
      });
    });
}
