import { PTO_TERRAIN_MODULE, scenarioGrainInSeason, scenarioOrchardsInSeason, type ScenarioDef } from '@asl/rules';
import { ASSETS } from './counters';
import layers from './generated/boardArt.json';

/**
 * The art layers each board has besides its base drawing (generated from the art on disk): whole other drawings
 * of the board (`pto`: PTO Terrain, Dense jungle and no roads; `winter`: snow on the ground) and transparent overlays
 * laid on a drawing (`grain-oos`, `orchard-oos`: grain and orchards out of season; scenario overlays such as rubble).
 */
export const BOARD_ART_LAYERS: Record<string, string[]> = layers;

/** SSRs that turn a printed terrain into another one, `params.terrain` mapping one to the other. */
const REDRAW = new Set(['terrain-override', 'redraw-terrain']);
/** Grain that an SSR turns into one of these looks like grain out of season: bare, open ground. */
const BARE = new Set(['open', 'plowed']);

type ArtScenario = Pick<ScenarioDef, 'ssr' | 'month' | 'weather'>;
type BoardEntry = ScenarioDef['boards'][number];

/** What an SSR makes a printed terrain, if one does. */
function redrawnTo(sc: ArtScenario, terrain: string): string | undefined {
  let out: string | undefined;
  for (const s of sc.ssr) if (REDRAW.has(s.module)) out = ((s.params as { terrain?: Record<string, string> } | undefined)?.terrain ?? {})[terrain] ?? out;
  return out;
}

/**
 * Whether an SSR makes a printed terrain's depiction a hill (LMA7 SSR 1: "the fields are in fact hills"). The pixel LOS
 * reads that art as the hill's ground and its edge as the Crest Line (SK4 1.1.1, 3.2.1), so it must stay drawn.
 */
function raisedArt(sc: ArtScenario, terrain: string): boolean {
  return sc.ssr.some((s) => {
    const p = s.params as { terrain?: Record<string, string>; elevation?: number } | undefined;
    return s.module === 'redraw-terrain' && !!p?.elevation && !!p.terrain?.[terrain];
  });
}

/**
 * The board art a scenario's board is drawn with, bottom layer first, as asset paths. The rules in play pick it, so the
 * map shows the terrain the game plays:
 * - PTO Terrain (SK4 8.2) draws the board's PTO art: woods as jungle, brush as bamboo, orchards as palm trees, grain as
 *   kunai, no roads. Where roads exist by SSR ("Roads exist normally") the ETO art is kept, as the PTO art has none.
 *   Where any jungle is Light the ETO art is kept too, unless the board entry names its own art: the PTO art fills
 *   every jungle hex, as Dense jungle (Inherent Terrain) is, but Light jungle "is treated as woods" (SK4 8.2.1), so
 *   only its printed woods outline blocks LOS, and a LOS through a gap in that outline must be seen to be clear. A
 *   scenario overlay laid on the PTO art draws its Light jungle by that outline.
 * - Snow on the ground (the scenario's starting weather) draws the winter art: grain gone, orchards bare.
 * - Otherwise grain out of season (SK1: Open Ground outside June–September, or by SSR), or grain an SSR makes open
 *   ground, is covered by the grain overlay; orchards out of season (April–October, or by SSR) by the orchard overlay.
 *   Terrain an SSR redraws as something else keeps its art and gets the scenario's own overlay, if any. Grain an SSR
 *   makes a hill keeps its art in any month: the field drawing is the hill the LOS is traced over.
 * - The board entry's `art` adds what no rule picks: a scenario map drawn as its own base, and scenario overlays.
 * A layer the board does not have is left out.
 */
export function boardArtLayers(sc: ArtScenario, entry: Pick<BoardEntry, 'board' | 'art'>): string[] {
  const base = ASSETS.boards[entry.board]?.image;
  if (!base) return [];
  const have = new Set(BOARD_ART_LAYERS[entry.board] ?? []);
  const at = (layer: string) => base.replace(/\.webp$/, `/${layer}.webp`);
  const pto = sc.ssr.find((s) => s.module === PTO_TERRAIN_MODULE);
  const ptoParams = pto?.params as { roads?: boolean; light?: boolean; interiorDense?: boolean } | undefined;
  // `interiorDense`: "Interior jungle hexes are Dense jungle; all other jungle hexes are Light jungle".
  const ptoArt = !!pto && !ptoParams?.roads && !ptoParams?.light && !ptoParams?.interiorDense;
  const ruled = ptoArt ? 'pto' : !pto && (sc.weather?.ground === 'snow' || sc.weather?.ground === 'deepSnow') ? 'winter' : undefined;
  const variant = [entry.art?.base, ruled].find((v) => v && have.has(v));
  const out = [variant ? at(variant) : base];
  if (!variant && !pto) {
    const grain = redrawnTo(sc, 'grain');
    if (!raisedArt(sc, 'grain') && (grain ? BARE.has(grain) : !scenarioGrainInSeason(sc))) out.push('grain-oos');
    if (!redrawnTo(sc, 'orchard') && !scenarioOrchardsInSeason(sc)) out.push('orchard-oos');
  }
  for (const o of entry.art?.overlays ?? []) out.push(o);
  return out.filter((l, i) => i === 0 || have.has(l)).map((l, i) => (i === 0 ? l : at(l)));
}
