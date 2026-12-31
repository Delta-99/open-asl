import type { RuleModule } from '@asl/engine';
import type { CounterDef, HexGridMap, HexGridMapOptions, ScenarioDef, Tables } from '@asl/rules';
import type { ProductDef } from './products';
import type { SpecialRuleFact, VcType } from './scenarioFacts';
import type { ToHitRow } from './tables';
import { COMMERCIAL_EXTENSIONS, COMMERCIAL_SSR_MODULES } from './commercial';

/** A staging edge inside the map: where units of a playing area enter from. */
export type StagingEdgeDef = NonNullable<HexGridMapOptions['stagingEdges']>[number];

/**
 * What a historical module adds to a game of one of its scenarios: its rules, its counters and charts, and how its
 * scenarios read on the atlas. A module that ships apart from Open ASL plugs in here.
 */
export interface ContentExtension {
  /** The module's products, as the catalogue lists them. */
  products?: ProductDef[];
  /** Where its scenarios' places are on the atlas. */
  places?: { match: string; region: string; area: string; latitude: number; longitude: number; theater?: 'eto' | 'pto' }[];
  /** Rows of its To Hit Chart, by `toHitKey`, for the counter import. */
  toHitRows?: Record<string, ToHitRow>;
  /** Whether a scenario is played under the module's rules. */
  applies(s: ScenarioDef): boolean;
  /** The module plays on the SK4 rules ("Rule references above 4 refer to the SK4 rulebook"). */
  sk4?: boolean;
  /** Its rule modules, after the core and the card's SSR modules. */
  modules?(s: ScenarioDef): RuleModule[];
  /** On-map terrain out of play stays in effect for movement and entry. */
  offboardTerrain?: boolean;
  /** Staging edges a scenario's areas need, once the map is built. */
  stagingEdges?(s: ScenarioDef, map: HexGridMap): StagingEdgeDef[];
  /** Its counter set, in place of the Starter Kit's. */
  counters?(): Record<string, CounterDef>;
  /** Its charts, in place of the Starter Kit's. */
  tables?: Tables;
  /** A counter of the module outside the shared tables. */
  counter?(id: string): CounterDef | undefined;
  /** Hexes with an upper Location under the module's rules, in a game otherwise without them. */
  upperLocationHexes?(s: ScenarioDef): string[];
  /** Its SSR modules that make a game Night, or that carry OBA. */
  nightModules?: string[];
  oba?(entry: ScenarioDef['ssr'][number]): boolean;
  /** Its custom victory modules, by VC type. */
  vcTypes?: Record<string, VcType>;
  /** Its special rules on the abridged card: by SSR module, and those the module itself brings. */
  ssrRules?: Record<string, { key: string; rule?: string; sided?: boolean }>;
  rules?(s: ScenarioDef, sides: { side: string; role: 'attacker' | 'defender'; afvs: number }[]): SpecialRuleFact[];
}

/** The historical modules installed: none in the public build. */
export const EXTENSIONS: readonly ContentExtension[] = COMMERCIAL_EXTENSIONS;

/** Their SSR modules, by id. */
export { COMMERCIAL_SSR_MODULES as EXTENSION_SSR_MODULES };

/** The module whose rules a scenario is played under, if any. */
export const extensionOf = (s: ScenarioDef): ContentExtension | undefined => EXTENSIONS.find((e) => e.applies(s));

/** A counter only a module knows. */
export const extensionCounter = (id: string): CounterDef | undefined => {
  for (const e of EXTENSIONS) {
    const c = e.counter?.(id);
    if (c) return c;
  }
  return undefined;
};
