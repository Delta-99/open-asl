import { Engine, buildRuleset, type RuleModule } from '@asl/engine';
import { firstSideRollModule, BATTLEFIELD_INTEGRITY_MODULE, DRAW_BREAK_MODULE, CAVES_MODULE, LATE_WAR_SS_MODULE, battlefieldIntegrityIllegal, type CavesParams, PANZERFAUST_MODULE, PTO_TERRAIN_MODULE, RIVER_MODULE, type RiverParams, SECRET_LENGTH_MODULE, PLAY_AREA_MODULE, type PlayAreaParams, SK4_TERRAIN, aslCoreModules, aslConcealmentModules, scenarioRuleset, type CounterDef, type SecretLengthParams, type SpecialAmmoDef, exitVpCondition, panzerfaustModule, pfDeniedBySsr, piecesModule, sk1CoreModules, sk2CoreModules, sk3CoreModules, sk4CoreModules, turnModule, type ScenarioDef, type Statics, optionalMgDefs, saDefs, vehicleFtDefs, ARMORED_CUPOLA_MODULE, armoredCupolaDef, type ArmoredCupolaParams, vehicleMgDefs } from '@asl/rules';
import { FACTORY_MODULE, FLAT_HILLS_MODULE, NO_BUILDING_MODULE, NO_MOVEMENT_GUNS_MODULE, type FlatHillsParams, type NoBuildingParams, SSR_MODULES, type NoMovementGunsParams, type FactoryParams, type RedrawTerrainParams } from './ssr';
import { ASSETS, COUNTERS, SK1_COUNTER_IDS, aslExtraCounters, lateWarSsCounters, sk1Counters, sk2Counters, sk3Counters, sk4Counters, withCanister } from './counters';

const SK1_IDS = new Set(SK1_COUNTER_IDS);
import { buildMap, type BoardSource, type PtoMapOptions } from './maps';
import { SK1_TABLES } from './tables';
import { extensionOf } from './extensions';

export { SSR_MODULES };

/**
 * Whether a scenario needs the Starter Kit #2 rules (Guns, crews, Light Mortars, hills): an SK2 card,
 * or any force with a Gun, crew or Light Mortar, or a board with hills, or with any counter the SK1 set
 * does not have (S31's Italians). SK1 scenarios keep the 'asl-sk1' ruleset (and so their
 * ruleset version hash, which live matches are tied to).
 */
export function needsSk2(scenario: ScenarioDef): boolean {
  if (scenario.product === 'sk2') return true;
  if (scenario.boards.some((b) => ASSETS.boards[b.board]?.hasHills)) return true;
  // A special rule that makes some terrain a hill (LMA7 SSR 1: "the fields are in fact hills").
  if (scenario.ssr.some((s) => s.module === 'redraw-terrain' && (s.params as RedrawTerrainParams | undefined)?.elevation)) return true;
  return scenario.forces.some((f) =>
    f.units.some((u) =>
      [u.def, ...(u.withSw ?? [])].some((id) => {
        const d = COUNTERS[id];
        return d?.kind === 'gun' || d?.kind === 'crew' || (d?.kind === 'sw' && (d.type === 'MTR' || !!d.latw)) || !SK1_IDS.has(id);
      }),
    ),
  );
}

/** Whether a scenario needs the Starter Kit #3 rules (vehicles): an SK3 card, or any force with a vehicle. */
export function needsSk3(scenario: ScenarioDef): boolean {
  if (scenario.product === 'sk3') return true;
  return scenario.forces.some((f) => f.units.some((u) => COUNTERS[u.def]?.kind === 'vehicle'));
}

/** The SSR modules that bring the Pacific chapter in (SK4 8.2 "PTO Terrain is in effect", 8.3 "or by SSR"). */
export const SK4_SSR_MODULES = new Set(['pto-terrain', 'concealment']);

/**
 * Whether a scenario needs the Starter Kit #4 rules (the Pacific chapter): an SK4 card, any Japanese counter in the
 * order of battle, or an SSR that puts PTO Terrain or Concealment in effect.
 */
export function needsSk4(scenario: ScenarioDef): boolean {
  if (scenario.product === 'sk4') return true;
  // A historical module played on the SK4 rules.
  if (extensionOf(scenario)?.sk4) return true;
  if (scenario.ssr.some((s) => SK4_SSR_MODULES.has(s.module))) return true;
  return scenario.forces.some((f) => f.units.some((u) => COUNTERS[u.def]?.nationality === 'ja'));
}

/** SSR modules that let units set up or go hidden or concealed (SK4 8.3 by SSR; hidden units by SSR, as A12.3 HIP). */
const HIDING_SSR_MODULES = new Set(['concealment', 'hidden-units']);

/**
 * Whether a "?" or a hidden unit can ever be in play in a scenario: full ASL (A12 concealment is a core rule), the
 * Pacific chapter (SK4 8.3 concealment, the Japanese hidden 10% of SK4 8.1.8.5), an SSR that hides or conceals units,
 * or a Gun, which may set up hidden (SK2 6.4). It may answer yes for a scenario where it never happens; it never
 * answers no where it can. An omniscient view of such a match is held back while one is in play (A12.1 footnote 18).
 */
export function hiddenPossible(scenario: ScenarioDef): boolean {
  if (scenarioRuleset(scenario) === 'full-asl' || needsSk4(scenario)) return true;
  if (scenario.ssr.some((s) => HIDING_SSR_MODULES.has(s.module))) return true;
  // A Gun of a side the card does not deny HIP ("Guns may not use HIP", SK2 6.4 by SSR).
  const noHip = (side: string) => scenario.ssr.some((s) => s.module === 'no-hip' && !(s.params as { units?: boolean } | undefined)?.units && (!(s.params as { side?: string } | undefined)?.side || (s.params as { side: string }).side === side));
  return scenario.forces.some((f) => !noHip(f.side) && f.units.some((u) => [u.def, ...(u.withSw ?? [])].some((id) => COUNTERS[id]?.kind === 'gun')));
}

/**
 * Whether German Infantry may fire Panzerfausts (SK4 4.4.2): a date from October 1943, German squads on
 * a side, and an enemy vehicle in the order of battle (or the `panzerfaust` SSR). Only then is the
 * module installed, so other scenarios keep their ruleset version hash. The `no-panzerfaust` SSR takes them away from a
 * side ("German units have no PF capability").
 */
export function needsPanzerfaust(scenario: ScenarioDef): boolean {
  const y = /\b(19\d\d)\b/.exec(scenario.date ?? '');
  if (!y || Number(y[1]) < 1943 || (Number(y[1]) === 1943 && scenario.month < 10)) return false;
  const hasVehicle = (side: string) => scenario.forces.some((f) => f.side === side && f.units.some((u) => COUNTERS[u.def]?.kind === 'vehicle'));
  return scenario.sides.some(
    (s) =>
      !pfDeniedBySsr(scenario.ssr, s.side) &&
      scenario.forces.some((f) => f.side === s.side && f.units.some((u) => COUNTERS[u.def]?.kind === 'squad' && COUNTERS[u.def]?.nationality === 'ge')) &&
      (scenario.ssr.some((r) => r.module === PANZERFAUST_MODULE) || scenario.sides.some((o) => o.side !== s.side && hasVehicle(o.side))),
  );
}

/**
 * The ruleset a scenario plays under: SK1, SK1 + SK2 modules when it needs them, or all three with
 * vehicles. A full ASL scenario ('asl-full') installs every SK module and then the ASL modules,
 * which extend, suppress or replace them; the SK rulesets are built exactly as before (their ids and
 * version hashes pin live matches).
 */
export function rulesetFor(scenario: ScenarioDef) {
  const ssr: RuleModule[] = [];
  // A Campaign Game installs every CG Date's special rules; each reads the date's own (`statics(env).scenario.ssr`).
  for (const s of [...scenario.ssr, ...(scenario.campaign?.dates.flatMap((d) => d.ssr ?? []) ?? [])]) {
    const m = SSR_MODULES[s.module];
    if (!m) throw new Error(`Unknown SSR module ${s.module}`);
    // A module is installed once however many rules use it; its parameters are read from the scenario.
    if (!ssr.includes(m)) ssr.push(m);
  }
  const panzerfaust = needsPanzerfaust(scenario) && !ssr.includes(panzerfaustModule) ? [panzerfaustModule] : [];
  const bi = battlefieldIntegrityIllegal(scenario, COUNTERS);
  if (bi) throw new Error(`${scenario.id}: ${bi}`);
  // A card's SSR module that full ASL installs as a core rule (the A2.9 setup Deployment) is installed once.
  if (scenarioRuleset(scenario) === 'full-asl') {
    const core = [...aslCoreModules, ...aslConcealmentModules];
    // "Roll Die to Determine Who Moves First" goes last: its wrapper of the start of play runs before every other one.
    const firstRoll = scenario.firstSideRoll ? [firstSideRollModule] : [];
    return buildRuleset('asl-full', [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...panzerfaust, ...core, ...ssr.filter((m) => !core.includes(m)), ...firstRoll]);
  }
  if (needsSk4(scenario)) {
    // SK4 installs some SSR modules as core rules (hidden units for the Japanese 10%, SK4 8.1.8.5): a card listing the same module adds nothing.
    const core = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...panzerfaust, ...sk4CoreModules];
    // A historical module's own rules follow the SK4 core and the card's SSRs.
    const module = extensionOf(scenario)?.modules?.(scenario) ?? [];
    return buildRuleset('asl-sk4', [...core, ...ssr.filter((m) => !core.includes(m)), ...module]);
  }
  if (needsSk3(scenario)) return buildRuleset('asl-sk3', [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...panzerfaust, ...ssr]);
  return needsSk2(scenario)
    ? buildRuleset('asl-sk2', [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...ssr])
    : buildRuleset('asl-sk1', [piecesModule, turnModule, ...sk1CoreModules, ...ssr]);
}

/** @deprecated Older name of `rulesetFor`. */
export const sk1Ruleset = rulesetFor;

/**
 * SSR Special Ammo (S36 SSR 3: "The Russian T-34/85s have an APCR Depletion Number of 6"): the `special-ammo` rule's
 * entries replace the counter's own of the same kind, for a Gun or a vehicle's MA.
 */
function withSpecialAmmo(counters: Record<string, CounterDef>, scenario: ScenarioDef): Record<string, CounterDef> {
  for (const s of scenario.ssr.filter((r) => r.module === 'special-ammo')) {
    for (const [id, ammo] of Object.entries((s.params as { defs: Record<string, SpecialAmmoDef[]> }).defs)) {
      const d = counters[id];
      const patch = (list: SpecialAmmoDef[] | undefined) => [...(list ?? []).filter((a) => !ammo.some((x) => x.kind === a.kind)), ...ammo];
      if (d?.kind === 'vehicle' && d.ma) counters[id] = { ...d, ma: { ...d.ma, specialAmmo: patch(d.ma.specialAmmo) } };
      else if (d?.kind === 'gun') counters[id] = { ...d, specialAmmo: patch(d.specialAmmo) };
    }
  }
  return counters;
}

interface GameMapOptions {
  los?: 'pixel' | 'grid';
  /** Extra board data held by the caller for this session. */
  sources?: Record<string, BoardSource>;
}

/** Board position strings are "x,y" in board units. */
export function staticsFor(scenario: ScenarioDef, opts: GameMapOptions = {}): Statics {
  const placements = scenario.boards.map((b) => {
    const [x, y] = b.position.split(',').map(Number) as [number, number];
    return { board: b.board, x, y, ...(b.shape ? { shape: b.shape } : {}), ...(b.columns ? { columns: b.columns } : {}), ...(b.rows ? { rows: b.rows } : {}), ...(b.rotation ? { rotation: b.rotation } : {}) };
  });
  const mapOpts = {
      ...opts,
      ...(scenario.compass ? { compass: scenario.compass } : {}),
      // SSR "Treat all off-board terrain as if it exists": the cut-away hexrows keep their printed terrain.
      // A historical module may keep on-map terrain out of play in effect for movement and entry.
      ...(scenario.ssr.some((s) => s.module === 'offboard-terrain') || extensionOf(scenario)?.offboardTerrain ? { offboardTerrain: true } : {}),
      // SSR terrain that is another terrain in every respect ("hexes that depict only Brush are Orchard").
      // SSR roads that are an Embankment Railroad instead.
      ...(scenario.ssr.some((s) => s.module === 'embankment-railroad')
        ? { railroad: scenario.ssr.filter((s) => s.module === 'embankment-railroad').map((s) => s.params as unknown as { hexes: string[]; roads?: string[] }) }
        : {}),
      // A playing area a secret game length may shrink: its entry edges inside the map (S36 SSR 1).
      ...(scenario.ssr.some((s) => s.module === SECRET_LENGTH_MODULE || s.module === PLAY_AREA_MODULE)
        ? {
            stagingEdges: [
              ...scenario.ssr
                .filter((s) => s.module === SECRET_LENGTH_MODULE)
                .flatMap((s) => (s.params as unknown as SecretLengthParams).options.flatMap((o) => (o.entry ? [{ name: o.entry.edge, hexes: o.entry.hexes, side: o.entry.beyond }] : []))),
              // A playing area bounded by a line inside the map: its entry edges (`PlayAreaParams.entry`).
              ...scenario.ssr.filter((s) => s.module === PLAY_AREA_MODULE).flatMap((s) => ((s.params as unknown as PlayAreaParams).entry ?? []).map((e) => ({ name: e.name, hexes: e.hexes, side: e.beyond }))),
            ],
          }
        : {}),
      ...(scenario.ssr.some((s) => s.module === 'redraw-terrain')
        ? { redraw: scenario.ssr.filter((s) => s.module === 'redraw-terrain').map((s) => s.params as unknown as RedrawTerrainParams) }
        : {}),
      // Caves (S70 SSR 2): the Connection Location is a hidden hex of the map.
      ...(scenario.ssr.some((s) => s.module === CAVES_MODULE && s.params)
        ? {
            hiddenHexes: scenario.ssr.filter((s) => s.module === CAVES_MODULE && s.params).map((s) => ({ id: (s.params as unknown as CavesParams).connection, terrain: 'cave-complex' })),
            noBuilding: scenario.ssr.filter((s) => s.module === CAVES_MODULE && s.params).flatMap((s) => (s.params as unknown as CavesParams).caves),
          }
        : {}),
      // "The building in hex 3I10 does not exist" (SSR): Open Ground there (with the caves' own, where both apply).
      ...(scenario.ssr.some((s) => s.module === NO_BUILDING_MODULE && s.params)
        ? { noBuilding: [...scenario.ssr.filter((s) => s.module === CAVES_MODULE && s.params).flatMap((s) => (s.params as unknown as CavesParams).caves), ...scenario.ssr.filter((s) => s.module === NO_BUILDING_MODULE && s.params).flatMap((s) => (s.params as unknown as NoBuildingParams).hexes)], noBuildingArt: scenario.ssr.filter((s) => s.module === NO_BUILDING_MODULE && s.params).flatMap((s) => (s.params as unknown as NoBuildingParams).hexes) }
        : {}),
      // "All hexes of hills 534 and 547 are ground-level Marsh" (SSR): those hills at ground level, of the terrain named.
      ...(scenario.ssr.some((s) => s.module === FLAT_HILLS_MODULE && s.params) ? { flatHills: scenario.ssr.filter((s) => s.module === FLAT_HILLS_MODULE && s.params).map((s) => s.params as unknown as FlatHillsParams) } : {}),
      // Factories (ASLRB B23.74): every hex of each building named.
      ...(scenario.ssr.some((s) => s.module === FACTORY_MODULE) ? { factories: scenario.ssr.filter((s) => s.module === FACTORY_MODULE).flatMap((s) => (s.params as unknown as FactoryParams).buildings) } : {}),
      // A river crossing at another level (S66 SSR 1).
      ...(scenario.ssr.some((s) => s.module === RIVER_MODULE && (s.params as unknown as RiverParams | undefined)?.level !== undefined)
        ? { levels: Object.fromEntries(scenario.ssr.filter((s) => s.module === RIVER_MODULE).map((s) => s.params as unknown as RiverParams).filter((q) => q.level !== undefined).map((q) => [q.crossing.hex, q.level!])) }
        : {}),
      // PTO Terrain is in effect (SK4 8.2): the map is transformed before any redraw.
      ...(scenario.ssr.some((s) => s.module === PTO_TERRAIN_MODULE) ? { pto: { ...(scenario.ssr.find((s) => s.module === PTO_TERRAIN_MODULE)!.params as PtoMapOptions | undefined) } } : {}),
    };
  let map = buildMap(placements, mapOpts);
  // A historical module's playing areas with entry edges inside the map, once the map is built.
  const extension = extensionOf(scenario);
  const moreEdges = extension?.stagingEdges?.(scenario, map) ?? [];
  if (moreEdges.length) map = buildMap(placements, { ...mapOpts, stagingEdges: [...(mapOpts.stagingEdges ?? []), ...moreEdges] });
  return {
    map,
    counters: withSpecialAmmo(extension?.counters ? extension.counters() : needsSk4(scenario) ? sk4Counters() : scenarioRuleset(scenario) === 'full-asl' ? fullAslCounters(scenario) : needsSk3(scenario) ? sk3Counters() : needsSk2(scenario) ? sk2Counters() : sk1Counters(), scenario),
    terrain: SK4_TERRAIN,
    // A historical module may play on its own charts.
    tables: extension?.tables ?? SK1_TABLES,
    scenario,
  };
}

/**
 * The SW counters a vehicle's weapons may become: each Removable weapon's and inherent SW's (a BAZ of every model, C13.1; the
 * 3-in. mortar of either range, British Ordnance Note 2), the ATR its ATR MA is Scrounged as (British Vehicle Note Q), and
 * the LMG a Scrounged MG becomes (D10.52; the U.S. take the British LMG).
 */
function vehicleSwIds(d: Extract<CounterDef, { kind: 'vehicle' }>): string[] {
  const nat = d.nationality;
  const kinds = [...(d.removable ?? []).map((r) => r.sw), ...(d.carriedSw ?? []).map((c) => c.kind), ...(d.ma?.type === 'ATR' ? ['ATR'] : []), 'LMG'];
  const ids = kinds.flatMap((k) => (k === 'BAZ' ? [43, 44, 45].map((y) => `${nat}.BAZ${y}`) : k === 'MTR76' ? [`${nat}.MTR76`, `${nat}.MTR76s`] : [k.includes('.') ? k : `${nat}.${k}`]));
  return nat === 'am' ? [...ids, 'br.LMG'] : ids;
}

/** The full ASL counter set: the SK1–SK3 counters with the full ASL additions (`aslExtraCounters`). */
function fullAslCounters(scenario: ScenarioDef): Record<string, CounterDef> {
  const base = sk3Counters();
  const all = withCanister({ ...base, ...aslExtraCounters(base) });
  // The full counter set: whatever its OB names beyond the Starter Kits' (a Russian Lend-Lease .50-cal HMG).
  for (const f of scenario.forces) for (const u of f.units) for (const id of [u.def, ...(u.withSw ?? [])]) if (!all[id] && COUNTERS[id]) all[id] = COUNTERS[id];
  // Optional armament (ASLRB D1.84): the MG pieces an OB may give a vehicle shown with them.
  for (const d of Object.values(all)) if (d.kind === 'vehicle') for (const mg of optionalMgDefs(d)) all[mg.id] ??= mg;
  // An ordnance Secondary Armament (ASLRB D1.34): the weapon piece the vehicle holds.
  for (const d of Object.values(all)) if (d.kind === 'vehicle') for (const sa of [...saDefs(d), ...vehicleFtDefs(d)]) all[sa.id] ??= sa;
  // The SW counter each vehicle's weapon becomes when Removed (D6.631) or Scrounged (D10.5, D10.51), or its inherent SW
  // in counter form (U.S. Vehicle Note Z): its nationality's, from the full set (the Carrier B's BATR as the British ATR,
  // British Vehicle Note Q), so the rules find it whichever SW the scenario's forces bring.
  for (const d of Object.values(all)) if (d.kind === 'vehicle') for (const id of vehicleSwIds(d)) if (!all[id] && COUNTERS[id]) all[id] = COUNTERS[id];
  // Armored Cupolas (ASLRB D9.5): the def each `armored-cupola` SSR describes, built from the turret it names.
  for (const s of scenario.ssr.filter((x) => x.module === ARMORED_CUPOLA_MODULE)) {
    const d = armoredCupolaDef(s.params as unknown as ArmoredCupolaParams, all);
    if (!d) continue;
    all[d.id] = d;
    // Its MG pieces (the turret's CMG), as every vehicle's (SK4 7.8): without them its MG could never fire (D9.51).
    for (const mg of vehicleMgDefs(d)) all[mg.id] ??= mg;
  }
  // "The German 37L AA guns may not be moved from their initial Locations, but they may change CA" (SSR): those Guns are
  // played as NM (ASLRB C10.26: "may change CA normally, but may not (un)limber ... cannot be limbered or pushed").
  for (const s of scenario.ssr.filter((x) => x.module === NO_MOVEMENT_GUNS_MODULE && x.params)) {
    for (const id of (s.params as unknown as NoMovementGunsParams).defs) {
      const d = all[id];
      if (d?.kind === 'gun') all[id] = { ...d, nm: true };
    }
  }
  // Late War SS (ASLRB A25.111): the SSR's progression on the scenario's SS counters.
  return scenario.ssr.some((s) => s.module === LATE_WAR_SS_MODULE) ? lateWarSsCounters(all) : all;
}

/** @deprecated Older name of `staticsFor`. */
export const sk1Statics = staticsFor;

/** An engine for a scenario without a game: a client that only reads server-built views needs no seed. */
export function engineFor(scenario: ScenarioDef, opts: GameMapOptions = {}) {
  return new Engine(rulesetFor(scenario), staticsFor(scenario, opts));
}

/** Create an engine and a fresh game for a scenario. */
export function newGame(scenario: ScenarioDef, seed: string, opts: GameMapOptions = {}) {
  const engine = engineFor(scenario, opts);
  const init = { scenarioId: scenario.id, sides: scenario.sides.map((s) => s.side), attacker: scenario.firstSide, seed };
  const t = engine.createGame(init);
  return { engine, init, ...t };
}

/** @deprecated Older name of `newGame`. */
export const newSk1Game = newGame;

/**
 * Optional rules a card puts in play that the players may still leave out before play (ASLRB A.4 "agree on their use
 * prior to play"): Battlefield Integrity (A16, "this rule is considered optional"). In play by default where the card
 * prints it; leaving one out travels in a match's balance list as `off:<rule>` (`optionOff`).
 */
export const OPTIONAL_RULES: { id: string; label: string; ref: string; defaultOff?: true }[] = [
  { id: BATTLEFIELD_INTEGRITY_MODULE, label: 'Battlefield Integrity', ref: 'A16, optional' },
  // C SSR 6: "Prior to play, both players may agree that ...": off unless the players turn it on (`optionOn`).
  { id: DRAW_BREAK_MODULE, label: 'Agreed draw rule', ref: 'SSR, by agreement', defaultOff: true },
];
const OFF = 'off:';
const ON = 'on:';
export const optionOff = (rule: string) => `${OFF}${rule}`;
/** An optional rule the card leaves to the players' agreement (`defaultOff`), turned on at game creation. */
export const optionOn = (rule: string) => `${ON}${rule}`;
export const isOptionToken = (entry: string) => entry.startsWith(OFF) || entry.startsWith(ON);
/** Whether an optional rule is in play for a match's balance list (on by default unless `defaultOff`). */
export const optionChosen = (rule: { id: string; defaultOff?: true }, list: string[]) => (rule.defaultOff ? list.includes(optionOn(rule.id)) : !list.includes(optionOff(rule.id)));
/** The sides of a balance list, without the optional rules turned off. */
export const balanceSidesOf = (list: string[]) => list.filter((s) => !isOptionToken(s));
/** The optional rules a scenario's card puts in play (each may be turned off at game creation). */
export const optionalRulesOf = (scenario: ScenarioDef) => OPTIONAL_RULES.filter((o) => scenario.ssr.some((r) => r.module === o.id));
/** Whether an optional rule is in play in a scenario as built (its balance list applied). */
export const optionalRuleOn = (scenario: ScenarioDef, rule: string) => scenario.ssr.some((r) => r.module === rule);

/** Apply the chosen sides' balance options (and the optional rules turned off), returning a new scenario. */
/**
 * The groups a unit added "to any group" may join, as its set-up line names them: by the card's group names when each has
 * its own, else (card A's five companies share one name) by where each sets up.
 */
function anyGroupList(groups: ScenarioDef['forces']): string {
  const names = groups.map((f) => f.group);
  if (names.every((n) => !!n) && new Set(names).size === names.length) return names.join('; ');
  return groups.map((f) => {
    const where = f.setup.description;
    return where ? where.charAt(0).toLowerCase() + where.slice(1) : (f.group ?? f.id ?? '');
  }).join('; ');
}

export function applyBalance(scenario: ScenarioDef, sides: string[]): ScenarioDef {
  const sc = JSON.parse(JSON.stringify(scenario)) as ScenarioDef;
  const off = [
    ...sides.filter((t) => t.startsWith(OFF)).map((t) => t.slice(OFF.length)),
    ...OPTIONAL_RULES.filter((o) => o.defaultOff && !sides.includes(optionOn(o.id))).map((o) => o.id),
  ];
  if (off.length) sc.ssr = sc.ssr.filter((r) => !off.includes(r.module));
  for (const b of scenario.balance ?? []) {
    if (!sides.includes(b.side)) continue;
    if (b.unavailable) throw new Error(`Balance: the ${b.side} provision is not available (${b.unavailable})`);
    for (const c of b.changes) {
      switch (c.op) {
        case 'removeVictoryHex':
          for (const vc of sc.victory) if ('hexes' in vc && vc.hexes) vc.hexes = vc.hexes.filter((h) => h !== c.hex);
          break;
        case 'setVictoryHexes': {
          const vc = sc.victory[c.index];
          if (!vc || !('hexes' in vc)) throw new Error(`Balance: victory condition ${c.index} has no hexes`);
          vc.hexes = [...c.hexes];
          if (c.hexesLabel !== undefined && 'hexesLabel' in vc) vc.hexesLabel = c.hexesLabel;
          break;
        }
        case 'setVictoryVp': {
          const vc = sc.victory[c.index];
          if (vc?.kind !== 'goodOrderVp' && vc?.kind !== 'vpTally') throw new Error(`Balance: victory condition ${c.index} has no VP requirement`);
          vc.vp = c.vp;
          break;
        }
        case 'setVictoryAtLeast': {
          const vc = sc.victory[c.index];
          if (!vc || !('atLeast' in vc)) throw new Error(`Balance: victory condition ${c.index} has no count`);
          vc.atLeast = c.atLeast;
          break;
        }
        case 'addUnits': {
          const force = sc.forces.find((f) => f.id === c.force);
          if (!force) throw new Error(`Balance: unknown force ${c.force}`);
          const u = force.units.find((x) => x.def === c.def && !x.withSw?.length);
          if (u) u.count += c.count;
          else force.units.push({ def: c.def, count: c.count });
          break;
        }
        case 'addUnitsToAnyForce': {
          const from = c.forces.map((id) => {
            const f = sc.forces.find((x) => x.id === id);
            if (!f) throw new Error(`Balance: unknown force ${id}`);
            if (f.setup.kind !== 'area' && f.setup.kind !== 'hexes') throw new Error(`Balance: force ${id} does not set up on the map`);
            return f;
          });
          const hexes = [...new Set(from.flatMap((f) => (f.setup.kind === 'area' || f.setup.kind === 'hexes' ? f.setup.hexes : [])))];
          const steps = from.map((f) => (f.setupStage === 'last' ? Infinity : (f.setupStage ?? 0)));
          const first = Math.min(...steps);
          sc.forces.push({
            id: `${c.forces.join('+')}:${c.def}`,
            side: from[0]!.side,
            ...(c.group ? { group: c.group } : {}),
            ...(first === Infinity ? { setupStage: 'last' as const } : first > 0 ? { setupStage: first } : {}),
            // Placed with one of the groups, in its step and area (`joinsAnyOf`); unplaced, it waits for the next group's step.
            joinsAnyOf: [...c.forces],
            units: [{ def: c.def, count: c.count }],
            setup: { kind: 'area', description: `set up with any one group: ${anyGroupList(from)} (in that group's set-up; leave it unplaced to wait for a later group)`, hexes },
          });
          break;
        }
        case 'removeUnits': {
          const force = sc.forces.find((f) => f.id === c.force);
          if (!force) throw new Error(`Balance: unknown force ${c.force}`);
          let left = c.count;
          // Units carrying nothing go first, so the force keeps its weapons.
          for (const u of [...force.units].sort((a, b) => (a.withSw?.length ?? 0) - (b.withSw?.length ?? 0))) {
            if (u.def !== c.def || left === 0) continue;
            const n = Math.min(u.count, left);
            u.count -= n;
            left -= n;
            if (u.count === 0) force.units.splice(force.units.indexOf(u), 1);
          }
          if (left > 0) throw new Error(`Balance: ${c.force} has no ${c.count} × ${c.def} to remove`);
          break;
        }
        case 'swapUnits': {
          const force = sc.forces.find((f) => f.id === c.force);
          if (!force) throw new Error(`Balance: unknown force ${c.force}`);
          const carried = force.units.find((x) => x.withSw?.includes(c.from) && x.count >= c.count);
          if (carried) {
            // Swap the SW those units carry.
            carried.count -= c.count;
            if (carried.count === 0) force.units.splice(force.units.indexOf(carried), 1);
            force.units.push({ def: carried.def, count: c.count, withSw: carried.withSw!.map((sw) => (sw === c.from ? c.to : sw)) });
            break;
          }
          const u = force.units.find((x) => x.def === c.from && x.count >= c.count && !x.withSw?.length);
          if (!u) {
            // No one entry holds them all: take them from several, those carrying SW last, and they keep their SW.
            const from = force.units.filter((x) => x.def === c.from).sort((a, b) => (a.withSw?.length ?? 0) - (b.withSw?.length ?? 0));
            if (from.reduce((n, x) => n + x.count, 0) < c.count) throw new Error(`Balance: ${c.force} has no ${c.count} × ${c.from} to swap`);
            let left = c.count;
            for (const x of from) {
              const n = Math.min(left, x.count);
              if (n === 0) break;
              x.count -= n;
              left -= n;
              force.units.push({ def: c.to, count: n, ...(x.withSw?.length ? { withSw: [...x.withSw] } : {}) });
            }
            force.units = force.units.filter((x) => x.count > 0);
            break;
          }
          u.count -= c.count;
          if (u.count === 0) force.units.splice(force.units.indexOf(u), 1);
          const t = force.units.find((x) => x.def === c.to && !x.withSw?.length);
          if (t) t.count += c.count;
          else force.units.push({ def: c.to, count: c.count });
          break;
        }
        case 'addSw': {
          const force = sc.forces.find((f) => f.id === c.force);
          if (!force) throw new Error(`Balance: unknown force ${c.force}`);
          const u = force.units.find((x) => x.def === c.to && !x.withSw?.length && x.count >= c.count);
          if (!u) throw new Error(`Balance: ${c.force} has no ${c.count} × ${c.to} free to carry ${c.sw}`);
          u.count -= c.count;
          if (u.count === 0) force.units.splice(force.units.indexOf(u), 1);
          force.units.push({ def: c.to, count: c.count, withSw: [c.sw] });
          break;
        }
        case 'addConcealment': {
          const force = sc.forces.find((f) => f.id === c.force);
          if (!force) throw new Error(`Balance: unknown force ${c.force}`);
          force.concealment = (force.concealment ?? 0) + c.count;
          break;
        }
        case 'setExitVp': {
          const vc = exitVpCondition(sc, c.side);
          if (!vc) throw new Error(`Balance: the ${c.side} side has no exit VP condition`);
          vc.vp = c.vp;
          break;
        }
        case 'removeSw': {
          const force = sc.forces.find((f) => f.id === c.force);
          if (!force) throw new Error(`Balance: unknown force ${c.force}`);
          let left = c.count;
          for (const u of [...force.units]) {
            while (left > 0 && u.withSw?.includes(c.sw)) {
              // One carrier gives up one weapon: it becomes a unit of the same def carrying the rest.
              const rest = [...u.withSw];
              rest.splice(rest.indexOf(c.sw), 1);
              u.count -= 1;
              if (u.count === 0) force.units.splice(force.units.indexOf(u), 1);
              const same = force.units.find((x) => x.def === u.def && (x.withSw ?? []).join() === rest.join());
              if (same) same.count += 1;
              else force.units.push({ def: u.def, count: 1, ...(rest.length ? { withSw: rest } : {}) });
              left -= 1;
              if (u.count === 0) break;
            }
          }
          if (left > 0) throw new Error(`Balance: ${c.force} has no ${c.count} × ${c.sw} to remove`);
          break;
        }
        case 'removeSsr':
          if (!sc.ssr[c.index]) throw new Error(`Balance: the scenario has no SSR ${c.index + 1}`);
          sc.ssr.splice(c.index, 1);
          break;
        case 'addSsr':
          sc.ssr.push({ module: c.module, ...(c.params ? { params: c.params } : {}), ...(c.text ? { text: c.text } : {}) });
          break;
        case 'setTurns':
          sc.turns = c.turns;
          sc.halfFinalTurn = c.halfFinalTurn;
          break;
        case 'setEntryTurn': {
          const force = sc.forces.find((f) => f.id === c.force);
          if (force?.setup.kind !== 'enter') throw new Error(`Balance: ${c.force} is not an entering force`);
          force.setup.turn = c.turn;
          if (c.noRoll) delete force.setup.provisional;
          if (c.orLater) force.setup.orLater = true;
          break;
        }
        case 'setEntryDr': {
          const force = sc.forces.find((f) => f.id === c.force);
          const prov = force?.setup.kind === 'enter' ? force.setup.provisional : undefined;
          if (!prov || typeof prov === 'string' || !('drAtMost' in prov)) throw new Error(`Balance: ${c.force} has no entry dr chart`);
          prov.drAtMost[c.turn] = c.dr;
          break;
        }
        case 'setMpSpent': {
          const force = sc.forces.find((f) => f.id === c.force);
          if (force?.setup.kind !== 'enter') throw new Error(`Balance: ${c.force} is not an entering force`);
          if (c.mp === 0) delete force.setup.mpSpent;
          else force.setup.mpSpent = c.mp;
          break;
        }
        case 'setElr': {
          const side = sc.sides.find((x) => x.side === c.side);
          if (!side) throw new Error(`Balance: unknown side ${c.side}`);
          side.elr = c.elr;
          break;
        }
        case 'addArmorLeader': {
          const force = sc.forces.find((f) => f.id === c.force);
          if (!force) throw new Error(`Balance: unknown force ${c.force}`);
          force.armorLeaders = [...(force.armorLeaders ?? []), c.def];
          break;
        }
        case 'swapArmorLeader': {
          const force = sc.forces.find((f) => f.id === c.force);
          const at = force?.armorLeaders?.indexOf(c.from) ?? -1;
          if (!force || at < 0) throw new Error(`Balance: ${c.force} has no ${c.from} armor leader`);
          force.armorLeaders = force.armorLeaders!.map((d, i) => (i === at ? c.to : d));
          break;
        }
        case 'patchSsr': {
          const r = sc.ssr[c.index];
          if (!r) throw new Error(`Balance: the scenario has no special rule ${c.index + 1}`);
          r.params = { ...r.params, ...c.params };
          break;
        }
        case 'patchVictory': {
          const vc = sc.victory[c.index];
          if (!vc) throw new Error(`Balance: the scenario has no victory condition ${c.index + 1}`);
          Object.assign(vc, c.params);
          break;
        }
        case 'setColumns': {
          const b = sc.boards.find((x) => x.board === c.board);
          if (!b) throw new Error(`Balance: the scenario has no board ${c.board}`);
          b.columns = c.columns;
          break;
        }
      }
    }
  }
  sc.appliedBalance = (scenario.balance ?? []).filter((b) => sides.includes(b.side));
  sc.balance = [];
  return sc;
}
