import type { ScenarioDef, ScenarioForce, VictoryCondition } from '@asl/rules';
import { COUNTERS } from './counters';
import { EXTENSIONS, extensionCounter, extensionOf } from './extensions';
import { turnsLabel } from './catalog';

/**
 * The facts of a scenario a player may see before owning the product it comes in: who attacks and who defends, how
 * long it runs, whether it has OBA or Night, its order of battle counted by type, the kind of Victory Conditions and the
 * special rules it brings, by name and rule number. No setup areas, no units by name, no card text: those come with the
 * product.
 */
export type VcType = 'exit' | 'building' | 'area' | 'unit' | 'los';
export const VC_TYPES: readonly VcType[] = ['exit', 'building', 'area', 'unit', 'los'];

export interface SideFacts {
  side: string;
  name: string;
  nationality: string;
  /** Squads, with each Half-Squad a half (squad equivalents, ASLRB A1.32). */
  squads: number;
  afvs: number;
  guns: number;
}

export interface SpecialRuleFact {
  /** Message key suffix under `lobby.facts.rule.*`. */
  key: string;
  /** The rule number as printed, e.g. "A12.3" or "B23.9". */
  rule?: string;
  /** Which side the rule is for, when it is one side's. */
  role?: 'attacker' | 'defender';
}

export interface ScenarioFacts {
  attacker: SideFacts;
  defender: SideFacts;
  /** As players say it: "6½". For a Campaign Game, the number of CG Dates. */
  turns: string;
  campaignDates?: { id: string; title: string; time?: string }[];
  oba: boolean;
  night: boolean;
  vcTypes: VcType[];
  rules: SpecialRuleFact[];
}

const isNightModule = (m: string) => m === 'night' || EXTENSIONS.some((e) => e.nightModules?.includes(m));

/** SSR modules that are OBA, and the module rule entries that grant it. */
function hasOba(entries: ScenarioDef['ssr']): boolean {
  return entries.some((e) => e.module === 'oba' || e.module === 'offboard-artillery' || EXTENSIONS.some((x) => x.oba?.(e)));
}

/**
 * The special rules worth naming on the card, by SSR module: the rule they follow and whether a side parameter makes
 * them one side's. Modules that only carry engine detail (play area, VC markers, card text) are not listed.
 */
const RULES: Record<string, { key: string; rule?: string; sided?: boolean }> = {
  ...Object.assign({}, ...EXTENSIONS.map((e) => e.ssrRules ?? {})),
  'no-afv-buildings': { key: 'noAfvBuildings' },
  'hidden-units': { key: 'hidden', rule: 'A12.3', sided: true },
  'hip-required': { key: 'hidden', rule: 'A12.3', sided: true },
  'repair-number': { key: 'repair' },
  fanatic: { key: 'fanatic', rule: 'A10.8', sided: true },
  'fortified-buildings': { key: 'fortified', rule: 'B23.9', sided: true },
  fortifications: { key: 'fortifications', rule: 'B24', sided: true },
  'prepared-positions': { key: 'fortifications', rule: 'B24', sided: true },
  fires: { key: 'blazes', rule: 'B25.1' },
  'booby-traps': { key: 'boobyTraps', rule: 'B28.9', sided: true },
  'set-up-broken': { key: 'setUpBroken', sided: true },
  'set-up-berserk': { key: 'berserk', rule: 'A15.4', sided: true },
  'self-rally': { key: 'selfRally', rule: 'A10.63' },
  'self-rally-only': { key: 'selfRally', rule: 'A10.63' },
  'assault-fire': { key: 'assaultFire', rule: 'A7.36', sided: true },
  'smoke-exponent': { key: 'smoke', rule: 'A24.1', sided: true },
  'no-hip': { key: 'noHip', sided: true },
  stealthy: { key: 'stealthy', rule: 'A11.17', sided: true },
  lax: { key: 'lax', rule: 'A11.18', sided: true },
  commissar: { key: 'commissar', rule: 'A25.22', sided: true },
  'dc-banzai': { key: 'banzai', rule: 'G1.5', sided: true },
  'raider-ambush': { key: 'ambush', rule: 'A11.4', sided: true },
  'ambush-drm': { key: 'ambush', rule: 'A11.4', sided: true },
  caves: { key: 'caves', rule: 'G11' },
  river: { key: 'river', rule: 'B21' },
  'embankment-railroad': { key: 'embankment', rule: 'B9.31' },
  'pto-terrain': { key: 'pto', rule: 'G.1' },
  rain: { key: 'rain', rule: 'E3.5' },
  'weather-dr': { key: 'weather', rule: 'E3' },
  'range-hindrance': { key: 'haze', rule: 'E3.1' },
  'season-override': { key: 'season' },
  'redraw-terrain': { key: 'terrain' },
  'terrain-override': { key: 'terrain' },
  'tactical-reserve': { key: 'reserve', sided: true },
  'variable-reinforcements': { key: 'variableReinforcements', sided: true },
  'reinforcement-table': { key: 'variableReinforcements', sided: true },
  'secret-length': { key: 'secretLength', sided: true },
  'secret-entry-turns': { key: 'secretEntry', sided: true },
  'secret-sw': { key: 'secretSw', sided: true },
  'scatter-setup': { key: 'airborne', rule: 'E9', sided: true },
  'entry-groups': { key: 'secretEntry', sided: true },
  'dig-in': { key: 'dugIn', rule: 'D9.54', sided: true },
  'sniper-attack': { key: 'sniper', rule: 'A14', sided: true },
  'stuka-attack': { key: 'airSupport', rule: 'E7', sided: true },
  bombardment: { key: 'bombardment', rule: 'C1.8', sided: true },
  molotov: { key: 'molotov', rule: 'A22.6', sided: true },
  panzerfaust: { key: 'panzerfaust', rule: 'C13.3', sided: true },
  radioless: { key: 'radioless', rule: 'D14.2', sided: true },
  'immobilization-dr': { key: 'bogging', rule: 'D8.2' },
  'mp-limit': { key: 'mpLimit', sided: true },
  'start-malfunctioned': { key: 'malfunctioned', sided: true },
  'special-ammo': { key: 'specialAmmo', rule: 'C8', sided: true },
  'considered-cx': { key: 'cx', rule: 'A4.51', sided: true },
  'no-double-time': { key: 'noDoubleTime', sided: true },
  'heroic': { key: 'heroes', rule: 'A15.2', sided: true },
};


function ssrSide(params: Record<string, unknown> | undefined): string | undefined {
  const side = params?.['side'] ?? params?.['defender'];
  return typeof side === 'string' ? side : undefined;
}

/** The Victory Condition kinds a condition belongs to. */
function vcTypesOf(v: VictoryCondition, into: Set<VcType>): void {
  const label = 'hexesLabel' in v && typeof v.hexesLabel === 'string' ? v.hexesLabel : '';
  switch (v.kind) {
    case 'exitVp':
    case 'exitForce':
      into.add('exit');
      break;
    case 'controlBuildings':
      into.add('building');
      break;
    case 'controlHexes':
    case 'noGoodOrderEnemyIn':
      into.add(/building/i.test(label) || ('buildings' in v && v.buildings === true) ? 'building' : 'area');
      break;
    case 'occupyGunHexes':
    case 'squadEquivalentsIn':
    case 'goodOrderVp':
      into.add('area');
      break;
    case 'eliminateCvp':
    case 'cvpBelow':
    case 'gunsEliminatedOrCaptured':
    case 'afvLead':
    case 'mobileAfv':
      into.add('unit');
      break;
    case 'losFirepower':
      into.add('los');
      break;
    case 'vpTally':
      for (const s of v.sources) {
        if (s.kind === 'controlledHexes') into.add(/building/i.test(s.label ?? '') ? 'building' : 'area');
        else into.add('unit');
      }
      break;
    case 'all':
    case 'any':
      for (const c of v.of) vcTypesOf(c, into);
      break;
    case 'custom':
      // A historical module's own victory reading (a Campaign Game's VP).
      for (const e of EXTENSIONS) if (e.vcTypes?.[v.module]) into.add(e.vcTypes[v.module]!);
      break;
    default:
      break;
  }
}

/** The side the Victory Conditions name (the attacker): the one every condition is for, else the side that moves first. */
function attackerOf(s: ScenarioDef): string {
  const named = new Set<string>();
  const walk = (v: VictoryCondition) => {
    if ('side' in v && typeof v.side === 'string') named.add(v.side);
  };
  s.victory.forEach(walk);
  return named.size === 1 ? [...named][0]! : s.firstSide;
}

/** The forces on the map at the start: a Campaign Game's first CG Date only, without Reinforcement Groups. */
const startingForces = (s: ScenarioDef): ScenarioForce[] => s.forces.filter((f) => !f.cg || (!f.cg.rg && f.cg.date <= 1));

function countSide(s: ScenarioDef, side: string): Omit<SideFacts, 'side' | 'name' | 'nationality'> {
  let squads = 0;
  let afvs = 0;
  let guns = 0;
  for (const f of startingForces(s)) {
    if (f.side !== side) continue;
    for (const u of f.units) {
      const n = u.count ?? 1;
      for (const def of [u.def, ...(u.withSw ?? [])]) {
        const c = COUNTERS[def] ?? extensionCounter(def);
        if (!c) continue;
        if (c.kind === 'squad') squads += n;
        else if (c.kind === 'hs') squads += n / 2;
        else if (c.kind === 'vehicle' && 'af' in c && c.af) afvs += n;
        else if (c.kind === 'gun') guns += n;
      }
    }
  }
  return { squads, afvs, guns };
}

export function scenarioFacts(s: ScenarioDef): ScenarioFacts {
  const attackerSide = attackerOf(s);
  const sideFacts = (side: ScenarioDef['sides'][number]): SideFacts => ({ side: side.side, name: side.name, nationality: side.nationality, ...countSide(s, side.side) });
  const attacker = sideFacts(s.sides.find((x) => x.side === attackerSide) ?? s.sides[0]!);
  const defender = sideFacts(s.sides.find((x) => x.side !== attacker.side) ?? s.sides[1] ?? s.sides[0]!);
  const dates = s.campaign?.dates ?? [];
  const allSsr = [...s.ssr, ...dates.flatMap((d) => d.ssr ?? [])];
  const vc = new Set<VcType>();
  s.victory.forEach((v) => vcTypesOf(v, vc));

  const rules: SpecialRuleFact[] = [];
  const seen = new Set<string>();
  const add = (r: SpecialRuleFact) => {
    const id = `${r.key}|${r.role ?? ''}`;
    if (seen.has(id)) return;
    seen.add(id);
    rules.push(r);
  };
  // The rules a historical module's whole kit brings: its own rules sections.
  const extension = extensionOf(s);
  for (const r of extension?.rules?.(s, [{ side: attacker.side, role: 'attacker', afvs: attacker.afvs }, { side: defender.side, role: 'defender', afvs: defender.afvs }]) ?? []) add(r);
  for (const e of allSsr) {
    const def = RULES[e.module];
    if (!def) continue;
    const side = def.sided ? ssrSide(e.params) : undefined;
    add({ key: def.key, ...(def.rule ? { rule: def.rule } : {}), ...(side ? { role: side === attacker.side ? 'attacker' : 'defender' } : {}) });
  }

  return {
    attacker,
    defender,
    turns: s.campaign ? String(dates.length) : turnsLabel(s),
    ...(s.campaign ? { campaignDates: dates.map((d) => ({ id: d.id, title: d.title, ...(d.time ? { time: d.time } : {}) })) } : {}),
    oba: hasOba(allSsr) || !!s.campaign?.rgs.some((rg) => rg.oba) || !!s.campaign?.dateForces?.some((f) => f.oba),
    night: allSsr.some((e) => isNightModule(e.module)),
    vcTypes: VC_TYPES.filter((t) => vc.has(t)),
    rules,
  };
}
