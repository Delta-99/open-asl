/**
 * VASL import.
 *
 *   pnpm --filter @asl/vasl-import import -- --vmod <path|url> --board y=<path|url> --board z=<path|url>
 *
 * Writes art (counters, markers, boards as webp) to apps/web/art/ and derived data (counter
 * defs, asset manifest, board terrain + LOS rasters) to packages/content/src/generated/. Both
 * are committed and redistributed under the LGPL-2.1, like the VASL sources they come from
 * (see NOTICE.md).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { unzipSync } from 'fflate';
import { EXTENSIONS, TO_HIT, toHitKey } from '@asl/content';
import { buildCounters, gunSlots, pieceInfos, pieceSlots } from './counters';
import { dropPrivateCounters } from './privateCounters';
import { parseSharedVehicle, parseVehicleInfo, parseVehicleSvg, sharedSlotInfo, vehicleSlots, CHAPTER_D_FIELDS } from './vehicles';
import type { CounterDef, MmcDef, VehicleDef } from '@asl/rules';
import { decodeLosData, deriveBoard, vaslBoardName } from './boards';
import { layeredMarker, layeredSvgMarker, offsetLayeredMarker, rasterizeCounter, skCaveMarker, toWebp } from './raster';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const cacheDir = join(root, 'tools/vasl-import/cache');
const artDir = join(root, 'apps/web/art');
const genDir = join(root, 'packages/content/src/generated');

const DEFAULTS = {
  vmod: 'https://github.com/vasl-developers/vasl/releases/download/v6.7.3/vasl-6.7.3.vmod',
  // VASL names the numbered geomorphic boards with two digits (bd01, bd22).
  board: (b: string) => `https://raw.githubusercontent.com/vasl-developers/vasl/develop/boards/bdFiles/bd${vaslBoardName(b)}`,
};

/** SK1 + SK2 nationalities (British, Allied Minor, Italian), the Japanese, the Chinese of the historical module, the Guns and the markers the client needs. */
const NATIONALITIES = ['ge', 'ru', 'am', 'br', 'al', 'it', 'ja', 'ch'];
/**
 * Guns to import: every Gun of these nationalities with a row on the ASLSK To Hit Chart (`TO_HIT`),
 * where a mortar row (Area Target Type only) only fits a Mortar and a Gun row only a non-Mortar.
 */
const keepGun = (def: import('@asl/rules').GunDef) => {
  // A historical module's own To Hit Chart may add rows for its Guns (`ContentExtension.toHitRows`).
  const row = TO_HIT[toHitKey(def)] ?? EXTENSIONS.map((e) => e.toHitRows?.[toHitKey(def)]).find(Boolean);
  if (!row) return false;
  return (row.fp.itt === undefined) === (def.type === 'MTR');
};
/** Light Mortar SW (SK4 4.5) with a row on the ASLSK To Hit Chart: German and Russian 50*, American 60*, British 51, Italian 45*, Allied Minor 46*, the Chinese 50* (5cm leGrW 36). */
const MORTARS = ['geMTR', 'ruMTR', 'amMTR', 'brMTR', 'itMTR', 'alMTR46', 'jaMTR', 'chM50g'];
/** Light Anti-Tank Weapons (SK4 4.4) with their own To Hit Table on the counter back: the American Bazookas and the German Panzerschreck. */
const LATW = ['amBAZ43', 'amBAZ44', 'amBAZ45', 'gePSK', 'brPIAT', 'gePF', 'gePFk', 'ruMOL'];
/** Full ASL's U.S. recoilless rifle SW (ASLRB C12.1), VASL image → def id: the M18 57mm and the M20 75mm. */
const RCL = { amRCLa: 'am.RCL57', amRCL: 'am.RCL75' };
/** Radios and Field Phones (ASLRB C1.2, C1.23) of the ETO armies: German, Russian, American, British, Italian, French, Finnish, Axis and Allied Minor, Japanese. */
const RADIOS = ['ge', 'ru', 'am', 'br', 'it', 'fr', 'fi', 'ax', 'al', 'ja', 'ch'].flatMap((n) => [`${n}radio`, `${n}phone`]);
/** Vehicles to import (SK3), by VASL piece name; add a card's vehicles here as scenarios are encoded. */
/** Boards whose committed art and LOS raster are not VASL's (the asl-players.net high-resolution redraws, board 22 drawn by Open ASL from VASL's data): the import leaves them alone. */
const REDRAWN_BOARDS = new Set(['1', '2', '3', '4', '5', '22', 'm', 'n', 'o', 't', 'u', 'v', 'w', 'x', 'y', 'z']);
/** The numbered geomorphic boards of the full ASL scenarios (their VASL archives bd01 ... bd22). */
export const ASL_BOARDS = ['1', '2', '3', '4', '5', '22'];

/** Printed text an ASLSK counter carries where VASL's art has another: the Sherman IIA(a)'s MG are 2/4/4, with an AAMG. */
const SK_TEXT: Record<string, [string, string]> = { sheriiaa: ['>2/4<', '>2/4/4<'] };

const VEHICLES = ['T-34 M43', 'T-34 M41', 'PzKw VIE', 'PzKw IVF2', 'PzKw IVH', 'PSW 234/1', 'StuH 42', 'StuG IIIG (L)', 'PzKw IIIN', 'Sherman III(a)@ru', 'PzKw VIE (L)', 'PzKw IVD', 'PzKw 35t', 'PzKw IIF', 'KV-2', 'BT-7 M37', 'IS-2', 'T-34/85', 'PzKw VG', 'PzKw VIB', 'PzKw IVJ', 'Mark VIB', 'JgdPz 38(t)', 'M4A2(L)@am', 'M4A3@am', 'M4A3E2@am', 'PzKw IIA', 'M5A1@am', 'PzKw IIIG', 'KV-1 M41', 'StuG IIIG', 'PSW 234/2', 'Cromwell IV', 'Sherman IIA(a)@br', 'Sherman II(a)@br', 'Daimler AC', 'Type 97B CHI-HA', 'Type 89B CHI-RO', 'Type 95 HA-GO', 'Type 92A', 'Type 89A CHI-RO', 'M8 AC@am',
  // Full ASL towing and transport vehicles (ASLRB D1.5, D6.7, C10.1): trucks and unarmored halftrack tractors.
  'Opel 6700@ge', 'SdKfz 7@ge', 'SdKfz 11@ge', 'ZIS-5@ru', '2-1/2 ton truck@am', '15-cwt Truck@br',
  // Full ASL Chapter D: armored halftracks (ASLRB D6.6), Carriers (D6.8), the Kettenkrad and the Schwimmwagen, DD tanks and
  // amphibians (D16), Aerosans (D17).
  'SPW 251/1@ge', 'SPW 251/sMG@ge', 'SPW 250/1@ge', 'SPW 251/10@ge', 'SdKfz 2@ge', 'Kfz 1/20@ge', 'M3 ht@am', 'M3A1 ht@am', 'M5(a)@br',
  'Carrier A@br', 'Carrier B@br', 'Carrier C@br', 'Carrier MMG A@br', 'Carrier 3-in MTR@br',
  'M4 DD@am', 'Sherman III DD(a)@br', 'DUKW@am', 'LVT4@am', 'NKL-26@ru', 'RF-8-GAZ-98@ru',
  // Full ASL Chapter D counter characteristics: an ordnance SA (ASLRB D1.34, the M3 Medium's B75), a partially armored AFV (D1.22,
  // ★T) and an MA FT (D1.3, D1.8).
  'M3 MT@am', 'Marder III(t)H@ge', 'PzKw III(Fl)@ge',
  // Full ASL trailers (ASLRB C10.4, C10.41): the Churchill Crocodile and the Churchill VII it becomes without its trailer
  // (British Vehicle Note 38).
  'Churchill Crocodile@br', 'Churchill VII@br',
  // A vehicle of two tons or less an LVT4 may carry as a Passenger (U.S. Vehicle Note 51): the Jeep (1.5 tons, Note 54).
  'Jeep@am',
  // The free classic scenarios (A-J, T1-T6): the PzKpfw IVE, StuG IIIB, Buessing-NAG 4500 and the Kfz 1 with its AAMG; the T-34
  // M40, T-43, T-70, SU-122 and SU-152; the M7 HMC and the M16 MGMC.
  'PzKw IVE@ge', 'StuG IIIB@ge', 'NAG 4500@ge', 'Kfz 1 MG@ge', 'T-34 M40@ru', 'T-43@ru', 'T-70@ru', 'SU-122@ru', 'SU-152@ru', 'M7 HMC@am', 'M16@am'];
/**
 * Full ASL vehicles whose art VASL shares between the nationalities (`images/sh/`), from the Russian SW panel (the one whose
 * slots name the images): horse-drawn wagons and sledges (ASLRB D12) and motorcycles by capacity (D15.1). Def id → piece
 * name, image, kind and size.
 */
const SHARED_VEHICLES: { id: string; piece: string; image: string; kind: 'wagon' | 'sledge' | 'cycle' | 'sidecar'; size?: 1 | 2 | 3 }[] = [
  { id: 'x.wagon', piece: 'Wagon', image: 'Wagon', kind: 'wagon' },
  { id: 'x.sledge', piece: 'Sledge', image: 'Sledge', kind: 'sledge' },
  ...([1, 2, 3] as const).flatMap((n) => [
    { id: `x.cycle${n}`, piece: 'Cycle', image: `MotorO${n}`, kind: 'cycle' as const, size: n },
    { id: `x.sidecar${n}`, piece: 'Sidecar', image: `MotorS${n}`, kind: 'sidecar' as const, size: n },
  ]),
];
/**
 * Shared counters with no printed values (VASL draws the same piece for every nationality), by size 1-3 (a SMC, a HS or
 * crew, a squad): Horse counters (ASLRB A13.1, A13.32; 12 MF, A13.34) and bicycles, SW of one PP (D15.8, D15.82). Id →
 * image under `images/sh/`.
 */
const SHARED_ART: Record<string, string> = Object.fromEntries([1, 2, 3].flatMap((n) => [[`x.horse${n}`, `HorseO${n}`], [`x.bicycle${n}`, `MotorB${n}`]]));
const SHARED_DEFS: CounterDef[] = ([1, 2, 3] as const).flatMap((size): CounterDef[] => [
  { id: `x.horse${size}`, nationality: 'x', kind: 'horse', size, mf: 12 },
  { id: `x.bicycle${size}`, nationality: 'x', kind: 'sw', type: 'Bicycle', fp: 0, range: 0, pp: 1, bicycle: { size } },
]);
const MARKERS = [
  'MS/pin', 'MS/dm', 'MS/cx', 'MS/FirePrep', 'MS/FireAdv', 'MS/First', 'MS/Final', 'MS/Melee', 'MS/CC', 'MS/Wound',
  'MS/RFP01', 'MS/RFP02', 'MS/RFP04', 'MS/RFP06', 'MS/RFP08', 'MS/RFP12', 'ML/Smk2', 'ML/Smk3', 'ML/WP1', 'ML/WP2',
  // SK2 ordnance: Acquired Target -1/-2, malfunctioned and limbered Guns, the "?" of a hidden Gun.
  'MS/acq1wh', 'MS/acq2wh', 'MS/MalfGun', 'MS/Limbered', 'br/brqmark=qmark-br', 'al/alqmark=qmark-al', 'ge/geqmark=qmark-ge',
  'ru/ruqmark=qmark-ru', 'am/amqmark=qmark-am', 'it/itqmark=qmark-it',
  // SK4 Pacific: the Japanese "?" and the Banzai counter (front "Banzai", back "+1 Ambush").
  'ja/jaqmark=qmark-ja', 'MS/Banzai',
  // The Chinese "?".
  'ch/chqmark=qmark-ch',
  // Full ASL Human Wave (ASLRB A25.23-A25.2321): the Human Wave counter (its back once a unit is no longer a HW Unit), the
  // HW Direction arrow along the Hex Grain and the Range counter ("HW Range"); the Lax counter (A11.18).
  'MS/HumanWave', 'MS/HumanWaveB', 'MS/HumanDir', 'MS/Hexgrain', 'MS/Lax',
  // Full ASL Hand-to-Hand CC (ASLRB J2.31, A25.43): the H-t-H CC counter, and the H-t-H Melee counter once it continues.
  'MS/H2HCC', 'MS/H2H',
  // Full ASL concealment (ASLRB A12.1): the owner's own-view mark on his concealed units ("obscured to me").
  'ge/geqmarkme=qmarkme-ge', 'ru/ruqmarkme=qmarkme-ru', 'am/amqmarkme=qmarkme-am', 'br/brqmarkme=qmarkme-br', 'it/itqmarkme=qmarkme-it', 'al/alqmarkme=qmarkme-al', 'ja/jaqmarkme=qmarkme-ja',
  // Full ASL: the 5/8" "?" of a stack holding a vehicle or Gun, and of a 5/8" Dummy stack (ASLRB A12.2, A12.11).
  'ge/geqmark58=qmark58-ge', 'ru/ruqmark58=qmark58-ru', 'am/amqmark58=qmark58-am', 'br/brqmark58=qmark58-br', 'it/itqmark58=qmark58-it', 'al/alqmark58=qmark58-al', 'ja/jaqmark58=qmark58-ja',
  // Full ASL: the Level counters an upper building level's units sit on (ASLRB B23.421).
  'ML/Lev1', 'ML/Lev2',
  // Full ASL Fire and rubble (ASLRB B25, B24): Flame and Blaze, rubble, the Wind Direction counter in its six directions and
  // its force faces, the Gust/Change face, TI and Labor (B24.7, B24.8), grey drifting Smoke.
  'MS/Flame', 'MS/Blaze', 'ML/Rubble', 'ML/Wind1', 'ML/Wind2', 'ML/Wind3', 'ML/Wind4', 'ML/Wind5', 'ML/Wind6', 'ML/WindNo', 'ML/WindMB', 'ML/WindHW', 'ML/WindB',
  'MS/ti=TI', 'MS/Labor1', 'MS/Labor2', 'ML/Smk2gr',
  // Full ASL Drifts (ASLRB E3.75): the Drift counter, one per hexside facing (1 north, then clockwise), and its overlay of
  // the drift drawn along that hexside.
  'ML/Drift1', 'ML/Drift2', 'ML/Drift3', 'ML/Drift4', 'ML/Drift5', 'ML/Drift6',
  'DD/DriftO1', 'DD/DriftO2', 'DD/DriftO3', 'DD/DriftO4', 'DD/DriftO5', 'DD/DriftO6',
  // Full ASL shellholes (ASLRB B2.1, C1.823): left by a 150+mm HE FFE's Original KIA or a Bombardment's Original 12.
  'DO/Shellhole',
  // The ½" Smoke grenade counter (SK4 3.3.1; ASLRB A24.1): +2, gone at the end of the Player Turn.
  'MS/Smk12',
  // Full ASL WP: the ½" WP grenade counter (+1, ASLRB A24.3) and the gray drifting WP counter (+1, A24.61).
  'MS/WP12', 'ML/WP1gr',
  // Full ASL Encirclement (ASLRB A7.7, A7.72): the Encircled counter and the Upper Level Encirclement counter.
  'MS/Encirc=Encircled', 'MS/UpperEncircled',
  // Full ASL Morale (ASLRB A19.12, A10.8): the Disrupt counter and the Fanatic counter (its back, FanaticB, unused).
  'MS/Disrupt=Disrupted', 'MS/Fanatic',
  // Full ASL minefields (ASLRB B28): the blank Known/revealed-presence counter, the A-P strengths, the A-T factors, the
  // Dummy face and the arrowed Known Minefield counters (B28.46).
  'MS/Mine', 'MS/MineD', 'MS/MineAP06', 'MS/MineAP08', 'MS/MineAP12', 'MS/KnownMineleft', 'MS/KnownMineright',
  // SK3 vehicles: Motion, Bog/Mired/Immobilized, Shock/UK, Stun (+1 side), STUN/Recall, Low Ammo, vehicle
  // acquisition, Bounding Fire, malfunctioned/disabled MA and MGs, and the CE/BU turret counters (one
  // orientation each; the client turns them to the Turret Covered Arc) and the non-turreted CE/BU markers.
  'MS/Motion', 'MS/Bog', 'MS/Mired', 'MS/Immob', 'MS/Shock', 'MS/UK', 'MS/stun=Stun', 'MS/StunB=StunPlus1', 'MS/STUNR', 'MS/STUNRB=Recall',
  'MS/LowAmmo', 'MS/acq1tr', 'MS/acq2tr', 'MS/FireBnd', 'MS/MalfMA', 'MS/DisMA', 'MS/MalfBMG', 'MS/MalfCMG', 'MS/MalfAAMG', 'MS/MalfRMG',
  'MS/DisBMG', 'MS/DisCMG', 'MS/DisAAMG', 'MS/DisRMG',
  // Full ASL: an Abandoned vehicle (ASLRB D5.41, D5.5), its crew bailed out.
  'MS/Abandon',
  // Full ASL Snipers (ASLRB A14.2, A14.31): each army's Sniper counter (numbered 1-6 around its hexsides, its own Directional
  // Aid), the pinned red-on-white face, and the SAN counters (VASL has no SAN 1: a SAN below 2 removes the Sniper, A14.1).
  'ge/geSniper=sniper-ge', 'ru/ruSniper=sniper-ru', 'am/amSniper=sniper-am', 'br/brSniper=sniper-br', 'it/itSniper=sniper-it', 'al/alSniper=sniper-al', 'ja/jaSniper=sniper-ja', 'MS/SniperBS',
  'ML/SAN0', 'ML/SAN2', 'ML/SAN3', 'ML/SAN4', 'ML/SAN5', 'ML/SAN6', 'ML/SAN7',
  // Full ASL Offboard Artillery (ASLRB C1): the AR, SR and FFE:1/FFE:2/FFE:C counters (VASL's "OBA" piece in white, `ObaW*`,
  // and its nationality-coloured transparent face, `ObaT*`), the Radio Contact and Battery Access counters (C1.2, C1.21), the
  // Observer cards (Offboard, Pre-Registered, Barrage Aim Point, Aerial, Ship, Barrage Pre-Reg; C1.63, C1.73, E7.6, E12,
  // G14.6) and the Barrage counters (E12).
  'ML/ObaWar', 'ML/ObaWsr', 'ML/ObaWffe1', 'ML/ObaWffe2', 'ML/ObaWffeC', 'ML/ObaTar', 'ML/ObaTsr', 'ML/ObaTffe1', 'ML/ObaTffe2', 'ML/ObaTffeC',
  'MS/OBAcon', 'MS/OBAconN', 'MS/OBAacc', 'MS/OBAaccN', 'MS/ObsOff', 'MS/ObsOffTrain', 'MS/ObsReg', 'MS/ObsBar', 'MS/ObsAir', 'MS/ObsNav', 'MS/ObsAim',
  'MS/BarMrk', 'MS/BarMrkAlt',
  // VASL's draggable OBA overlays: the FFE Blast Area in red, green and blue (C1.31), the Harassing Fire Blast Area (C1.73), the
  // "+ FFE" labels and the red Barrage line segments (E12).
  'DO/FFER', 'DO/FFEG', 'DO/FFEB', 'DO/FFERhar', 'DO/FFEGhar', 'DO/FFEBhar', 'DO/FFEmark1', 'DO/FFEmark2', 'DO/FFEmarkC', 'DO/FFEmark-',
  'DO/BarR1', 'DO/BarR2', 'DO/BarR2a', 'DO/BarR3', 'DO/BarR4', 'DO/BarR4a', 'DO/BarR5', 'DO/BarR6', 'DO/BarR6a',
  // Towing and portage (ASLRB C10, D6.6): the Trailer Passenger counter and the En Portée counter (the Limbered counter is above).
  'MS/PassTrail', 'MS/Portee',
  // Full ASL Chapter D: the Scrounged counter (ASLRB D10.5), the SA malfunctioned and disabled counters and the SA First Fire
  // counter (D1.34, D3.7).
  'MS/Scrounge=Scrounged', 'MS/MalfSA', 'MS/DisSA', 'MS/FFminiSA',
  // Full ASL Dug-In AFV (ASLRB D9.54): the Vehicle Crest counter on the AFV.
  'MS/Vcrest',
  // Full ASL Crest status (ASLRB B20.9): the Crest counter beneath Infantry on the lip of a Depression.
  'ML/Crest',
  // Full ASL Night and Illuminating Rounds (ASLRB E1, C8.7): the IR counters in red, green and blue and their back, the
  // Gunflash counter (E1.8), the NVR counter and its back with the NVR digits, and the Starshell counters and their back (E1.92).
  'ML/IRred', 'ML/IRgrn', 'ML/IRblu', 'ML/IRback', 'MS/Gunflash', 'MS/NVR', 'MS/NVRb',
  // Full ASL Night: each army's Cloaking counter (ASLRB E1.4), the "?" of a Cloaked stack.
  'ge/geqcloak=cloak-ge', 'ru/ruqcloak=cloak-ru', 'am/amqcloak=cloak-am', 'br/brqcloak=cloak-br', 'it/itqcloak=cloak-it', 'al/alqcloak=cloak-al', 'ja/jaqcloak=cloak-ja',
  // Full ASL Sewer Movement (ASLRB B8.4): the "Sewer ?" counter placed over a stack using Sewer Movement.
  'ML/_sewer58=Sewer',
  'MS/NVR0', 'MS/NVR1', 'MS/NVR2', 'MS/NVR3', 'MS/NVR4', 'MS/NVR5', 'MS/NVR6', 'MS/NVR7', 'MS/NVR8', 'MS/NVR9',
  'MS/StarR', 'MS/StarG', 'MS/StarB', 'MS/StarBack',
  'ge/geCE3=turret-ce-ge', 'ge/geBU3=turret-bu-ge', 'ru/ruCE3=turret-ce-ru', 'ru/ruBU3=turret-bu-ru', 'ge/geCEnt=ce-ge', 'ge/geBUnt=bu-ge', 'ru/ruCEnt=ce-ru', 'ru/ruBUnt=bu-ru',
];

/**
 * Full ASL Prisoners (ASLRB A20.5, A20.51): VASL's "POW / Unarmed" PieceSlot (panel "Prisoners"), the white "(1)-0-6"
 * counters of both sizes. The Unarmed face (the figures running) is the front, the Prisoner face its back: a prisoner is
 * the same unit turned over. A crew becomes an Unarmed HS (A20.51), so there is no Unarmed crew.
 */
const PRISONER_COUNTERS: Record<string, { front: string; back: string }> = {
  'x.unarmed': { front: 'Pris106SE', back: 'Pris106S' },
  'x.unarmedh': { front: 'Pris106HE', back: 'Pris106H' },
};
/**
 * Full ASL heroes (ASLRB A15.2, A17.1): each nationality's "Hero" PieceSlot, the 1-4-9 front and the wounded 1-3-8 back.
 * The SS use the German hero (A25.11).
 */
const HERO_COUNTERS: Record<string, { front: string; back: string; dir: string }> = Object.fromEntries(
  ['ge', 'ru', 'am', 'br', 'it', 'al'].map((n) => [`${n}.hero`, { front: `${n}Hero`, back: `${n}Herob`, dir: n }]),
);
/**
 * Full ASL Armor Leaders (ASLRB D3.4): each nationality's "AL" PieceSlots, 10-2, 9-2, 9-1 and 8-1, front only (no broken
 * side). The defs are `ARMOR_LEADER_COUNTERS` in the content package; the import renders the art.
 */
const ARMOR_LEADER_ART: Record<string, { front: string; dir: string }> = Object.fromEntries(
  ['ge', 'ru', 'am', 'br', 'it', 'al'].flatMap((n) => ['102', '92', '91', '81'].map((g) => [`${n}.al${g}`, { front: `${n}al${g}`, dir: n }])),
);
/**
 * Full ASL Armored Cupolas (ASLRB D9.5): VASL's plain BU cupola counter (no printed values: the SSR gives armament and AF),
 * for the def a `armored-cupola` SSR builds at load (`armoredCupolaDefId`).
 */
const CUPOLA_ART: Record<string, { front: string; dir: string }> = {
  'ge.cupola.pzivh': { front: 'Cupola', dir: 'MS' },
};
/**
 * Heat of Battle markers (ASLRB A15.21, A15.4), the "HoB" panel: the generic Hero counter a heroic leader is marked with
 * ("HERO -1 DRM 1-4-9X") and its wounded face, and the Berserk counter (its orange face).
 */
const HOB_MARKERS = ['MS/Heroic', 'MS/HeroicB', 'MS/Berserk'];
/** The "POW Leader" piece (a captured SMC keeps his own Morale and leadership, A20.5) and the "No Quarter Declared" counter (A20.3). */
const PRISONER_MARKERS = ['sh/PrisL=PrisL'];
/**
 * VASL's "No Quarter Declared" PieceSlot draws the counter with an Allied emblem layer offset (-18, -18) and an Axis one
 * offset (18, -18): one marker per side's emblem, composited as the module places them.
 */
const NO_QUARTER: Record<string, { emblem: string; dx: number; dy: number }> = {
  'NoQuarter-ru': { emblem: 'RussianStar', dx: -18, dy: -18 },
  'NoQuarter-ge': { emblem: 'GermanCross', dx: 18, dy: -18 },
};

/**
 * Fortification counters VASL builds from layers (ASLRB B26, B27, B29, B30): a colour square under the drawing and,
 * for a foxhole or pillbox, the size or strength layer; composited as the module stacks them (`layeredMarker`).
 */
const LAYERED_MARKERS: Record<string, string[]> = {
  Foxhole1S: ['ML/_brownd58', 'ML/Foxhole', 'ML/Fox1'],
  Foxhole2S: ['ML/_brownd58', 'ML/Foxhole', 'ML/Fox2'],
  Foxhole3S: ['ML/_brownd58', 'ML/Foxhole', 'ML/Fox3'],
  Trench: ['ML/_brownd58', 'ML/Trench'],
  ATditch: ['ML/_brownd58', 'ML/ATditch'],
  Wire: ['ML/_white58', 'ML/Wire'],
  Roadblock: ['ML/_white58', 'ML/Rdblk'],
  // Hull Down on a Crest Line (ASLRB D4.221): the HD counter for one, two or three contiguous hexsides, the drawn hexsides
  // at its top; the client turns it to the hexsides chosen.
  ...Object.fromEntries([1, 2, 3].map((n) => [`HD${n}`, ['ML/_white58', `ML/HD${n}`]])),
  // Vehicular Bypass (ASLRB D2.3): the VBM counter pointing at the obstacle's hexside, one face per hexside.
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`VBM${n}`, ['MS/_white12', `MS/VBM${n}`]])),
  // The A-T mine SVGs embed a picture the module no longer ships, so their GIF faces are used, on the white square.
  ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`MineAT${n}`, ['MS/_white12', `MS/MineAT${n}`]])),
  ...Object.fromEntries(
    [1, 2, 3].flatMap((cap) => [
      [`Pillbox${cap}35`, ['ML/_brownd58', `ML/PillNCap${cap}`, 'ML/PillN35']],
      [`Pillbox${cap}46`, ['ML/_brownd58', `ML/PillNCap${cap}`, 'ML/PillN46']],
      [`Pillbox${cap}57`, ['ML/_gray58', `ML/PillNCap${cap}`, 'ML/PillN57']],
    ]),
  ),
};

/**
 * The Fire Lane Residual FP counter (ASLRB A9.22), as VASL's "Firelane" PieceSlot stacks it: the white square, the FP layer
 * (1, 2, 4 or 6 FP: the FP column left of a SW MG's, and no SW MG has more than 8 FP) and the arrow, along a Hex Grain
 * (`FL1`) or an Alternate Hex Grain (`FL1A`). The module turns it in 12 facings; the client turns it toward the MG.
 */
const SVG_LAYERED_MARKERS: Record<string, string[]> = Object.fromEntries(
  [1, 2, 4, 6].flatMap((fp) => [
    [`FireLane${fp}`, ['MS/_white12', `MS/FL-${fp}`, 'MS/FL1']],
    [`FireLane${fp}A`, ['MS/_white12', `MS/FL-${fp}`, 'MS/FL1A']],
  ]),
);

function args() {
  const out: { vmod?: string; boards: Record<string, string>; skipArt: boolean; onlyMarkers: boolean; onlyBoards: boolean; allowUnknown: boolean } = { boards: {}, skipArt: false, onlyMarkers: false, onlyBoards: false, allowUnknown: false };
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--vmod') out.vmod = a[++i];
    else if (a[i] === '--board') {
      const [b, p] = a[++i]!.split('=');
      out.boards[b!] = p ?? DEFAULTS.board(b!);
    } else if (a[i] === '--skip-art') out.skipArt = true;
    // Markers only: the counters and boards of the committed manifest are kept as they are (the HD counter art is not re-rendered).
    else if (a[i] === '--only-markers') out.onlyMarkers = true;
    // Boards only: the given boards (all numbered boards when none is given) join the committed boards.json and assets.json; no counter is touched.
    else if (a[i] === '--only-boards') out.onlyBoards = true;
    // Import even when a counter back carries a note `parseVehicleInfo` does not know (it is listed, not dropped silently).
    else if (a[i] === '--allow-unknown') out.allowUnknown = true;
  }
  if (Object.keys(out.boards).length === 0) for (const b of out.onlyBoards ? ASL_BOARDS : ['y', 'z', 'x']) out.boards[b] = DEFAULTS.board(b);
  return out;
}

async function load(pathOrUrl: string): Promise<Uint8Array> {
  if (!/^https?:/.test(pathOrUrl)) return readFileSync(pathOrUrl);
  mkdirSync(cacheDir, { recursive: true });
  const file = join(cacheDir, pathOrUrl.split('/').pop()!);
  if (existsSync(file)) return readFileSync(file);
  console.log(`downloading ${pathOrUrl}`);
  const res = await fetch(pathOrUrl);
  if (!res.ok) throw new Error(`${res.status} fetching ${pathOrUrl}`);
  const buf = new Uint8Array(await res.arrayBuffer());
  writeFileSync(file, buf);
  return buf;
}

const write = (file: string, data: string | Uint8Array) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
};

/** One board's terrain, LOS rasters and art; returns its boards.json entry and its asset manifest entry. */
async function importBoard(b: string, p: string, skipArt: boolean) {
  const zip = unzipSync(await load(p));
  const los = zip['LOSData'];
  const gif = zip[`bd${vaslBoardName(b)}.gif`];
  if (!los || !gif) throw new Error(`board ${b}: missing LOSData or image`);
  const grid = decodeLosData(los);
  const data = deriveBoard(b, grid);
  for (const w of data.warnings.slice(0, 10)) console.log(`  warn: ${w}`);
  if (data.review.length) console.log(`  ${data.review.length} close calls to check against the art: pnpm --filter @asl/vasl-import run audit`);
  // Terrain raster (row-major codes), deflated + base64, for pixel LOS; the elevation raster
  // (int8 + 128) only for boards with hills or depressions, so flat boards' files do not change.
  const elev = grid.hasHills
    ? `, elev: '${deflateSync(Uint8Array.from(grid.elevation, (e) => e + 128), { level: 9 }).toString('base64')}'`
    : '';
  const source =
    `export const LOS_${b.toUpperCase()} = { w: ${grid.w}, h: ${grid.h}, data: '${deflateSync(grid.terrain, { level: 9 }).toString('base64')}'${elev} };\n`;
  // VASL's own raster, half the size of the high-resolution art. The game's (packages/content/src/generated/los-<b>.ts)
  // is this one with its edges redrawn on that art: redraw it after a change here.
  write(join(fileURLToPath(new URL('../los', import.meta.url)), `los-${b}.ts`), `// Generated by tools/vasl-import from VASL board ${b} LOSData. Do not edit.\n` + source);
  // A board with no high-resolution art yet plays on VASL's raster as it is (the LOS tracer scales it to the map).
  if (!REDRAWN_BOARDS.has(b)) write(join(genDir, `los-${b}.ts`), `// Generated by tools/vasl-import from VASL board ${b} LOSData; no high-resolution redraw yet. Do not edit.\n` + source);
  const imgOut = `boards/${b}.webp`;
  // Boards whose art is a high-resolution redraw (NOTICE.md) keep it: only the VASL boards get VASL art.
  if (!skipArt && !REDRAWN_BOARDS.has(b)) write(join(artDir, imgOut), await toWebp(gif, { lossless: true }));
  console.log(`board ${b}: ${Object.keys(data.hexes).length} hexes, ${data.roadHexsides.length} road hexsides, ${data.hexsides.length} hexside features, ${new Set(Object.values(data.hexes).map((h) => h.buildingId).filter(Boolean)).size} buildings`);
  return {
    board: { hexes: data.hexes, roadHexsides: data.roadHexsides, ...(data.hexsides.length ? { hexsides: data.hexsides } : {}) },
    asset: { image: imgOut, width: grid.w, height: grid.h, ...(grid.hasHills ? { hasHills: true } : {}) },
  };
}

async function main() {
  const opts = args();
  if (opts.onlyBoards) {
    const boards = JSON.parse(readFileSync(join(genDir, 'boards.json'), 'utf8')) as Record<string, unknown>;
    const assets = JSON.parse(readFileSync(join(genDir, 'assets.json'), 'utf8')) as { boards: Record<string, unknown> };
    for (const [b, p] of Object.entries(opts.boards)) {
      const { board, asset } = await importBoard(b, p, opts.skipArt);
      boards[b] = board;
      assets.boards[b] = asset;
    }
    write(join(genDir, 'boards.json'), JSON.stringify(boards) + '\n');
    // The committed manifest is two-space indented.
    write(join(genDir, 'assets.json'), JSON.stringify(assets, null, 2) + '\n');
    console.log(`wrote the boards to ${genDir} and ${artDir}`);
    return;
  }
  const vmod = unzipSync(await load(opts.vmod ?? DEFAULTS.vmod));
  const text = (p: string) => (vmod[p] ? new TextDecoder().decode(vmod[p]) : undefined);
  const buildFile = text('buildFile') ?? text('buildFile.xml');
  if (!buildFile) throw new Error('vmod has no buildFile');
  const version = text('moduledata')?.match(/<version>([^<]+)</)?.[1] ?? 'unknown';

  // Fonts for rasterizing counters.
  const fontDir = join(cacheDir, 'fonts');
  const fontFiles: string[] = [];
  for (const [p, data] of Object.entries(vmod)) {
    if (p.startsWith('images/fonts/') && p.endsWith('.ttf')) {
      const f = join(fontDir, p.split('/').pop()!);
      write(f, data);
      fontFiles.push(f);
    }
  }

  // ------------------------------------------------------------ counters
  const svgOf = (img: string) => text(`images/${img.slice(0, 2)}/${img}.svg`);
  const gunSvgOf = (img: string) => text(`images/${img.slice(0, 2)}/gun/${img}.svg`);
  const result = buildCounters({ nationalities: NATIONALITIES, slots: pieceSlots(buildFile), readSvg: svgOf, guns: gunSlots(buildFile), readGunSvg: gunSvgOf, keepGun, mortars: MORTARS, latw: LATW, rcl: RCL, radios: RADIOS, infos: pieceInfos(buildFile) });
  // Vehicles (SK3): front art is an SVG under images/<nat>/veh/, the wreck side the wreck piece's GIF.
  const unknownNotes: string[] = [];
  for (const v of vehicleSlots(buildFile, VEHICLES)) {
    const nat = v.nat;
    const svg = text(`images/${nat}/veh/${v.image}.svg`);
    const parsed = svg ? parseVehicleSvg(svg, v.info) : null;
    if (!parsed) {
      result.warnings.push(`no vehicle values for ${v.name}`);
      continue;
    }
    // "ruShermanIII" → ru.ShermanIII: the art name's own nationality prefix is dropped.
    // "ruNKL-26" → ru.NKL26: no hyphen in a def id.
    const id = `${nat}.${(v.image.startsWith(nat) ? v.image.slice(nat.length) : v.image).replace(/-/g, '')}`;
    for (const tok of parseVehicleInfo(v.info).unknown) unknownNotes.push(`${v.name}: "${tok}"`);
    // The inherent crew's morale is the nationality's best elite Infantry MMC (SK4 7.9).
    const crewMorale = Math.max(...Object.values(result.counters).filter((d): d is MmcDef => d.kind === 'squad' && d.nationality === nat && d.quality === 'E').map((d) => d.morale), 7);
    const def: VehicleDef = { id, nationality: nat, name: v.name, ...parsed, ...(v.openTopped ? { openTopped: true } : {}), ceDrm: 2, crewMorale, cvp: 0 };
    // Russian Vehicle Note M (SK3): early-war Russian tracked AFV with a red MP stall on an 11.
    if (nat === 'ru' && def.redMp && def.tracked) def.stallOn11 = true;
    result.counters[id] = def;
    const wreckDir = `${v.wreckNat ?? nat}/veh`;
    const wreckOk = v.wreck && (vmod[`images/${wreckDir}/${v.wreck}.gif`] || vmod[`images/${wreckDir}/${v.wreck}.svg`]);
    result.images[id] = { front: v.image, ...(wreckOk ? { back: v.wreck! } : {}), dir: `${nat}/veh`, ...(wreckOk && v.wreckNat ? { backDir: wreckDir } : {}) };
    if (!wreckOk) result.warnings.push(`no wreck art for ${v.name}`);
  }
  for (const sv of SHARED_VEHICLES) {
    const svg = text(`images/sh/${sv.image}.svg`);
    const info = sharedSlotInfo(buildFile, sv.piece, sv.image);
    for (const tok of parseVehicleInfo(info).unknown) unknownNotes.push(`${sv.piece}: "${tok}"`);
    const parsed = svg ? parseSharedVehicle(svg, info, sv.kind, sv.size) : null;
    if (!parsed) {
      result.warnings.push(`no vehicle values for ${sv.id}`);
      continue;
    }
    // A wagon or motorcycle leaves no wreck (ASLRB D12.1, D15.51); a motorcycle has no Inherent Driver (D15.4).
    result.counters[sv.id] = { id: sv.id, nationality: 'x', name: sv.piece, ...parsed, ceDrm: 2, crewMorale: 7, cvp: 0 } as VehicleDef;
    result.images[sv.id] = { front: sv.image, dir: 'sh' };
  }
  for (const [id, image] of Object.entries(SHARED_ART)) result.images[id] = { front: image, dir: 'sh' };
  for (const d of SHARED_DEFS) result.counters[d.id] = d;
  // Never into the public files, so a markers-only rerun does not add them back as new (`privateCounters.ts`).
  dropPrivateCounters(result);
  // Every note on a counter back is read or deliberately recognised (`parseVehicleInfo`): an unknown one stops the import.
  if (unknownNotes.length && !opts.allowUnknown) throw new Error(`unrecognised counter-back notes (add them to parseVehicleInfo):\n  ${unknownNotes.join('\n  ')}`);
  console.log(`counters: ${Object.keys(result.counters).length} (${result.warnings.length} warnings)`);
  for (const w of result.warnings.filter((x, i) => i < 20 || /vehicle|wreck/.test(x))) console.log(`  warn: ${w}`);

  const manifest: {
    source: { vasl: string };
    counters: Record<string, { front: string; back?: string; limbered?: string }>;
    markers: Record<string, string>;
    boards: Record<string, { image: string; width: number; height: number; hasHills?: boolean }>;
  } = { source: { vasl: version }, counters: {}, markers: {}, boards: {} };

  const src = { read: (p: string) => vmod[`images/${p}`], fontFiles };
  // Markers only: those the committed manifest already has keep their art (the counter-art polish included).
  const prevMarkers: Record<string, string> = opts.onlyMarkers ? (JSON.parse(readFileSync(join(genDir, 'assets.json'), 'utf8')) as { markers: Record<string, string> }).markers : {};
  const rendered = new Set<string>();
  // Markers only: counters new to the committed manifest are added with their art; the others keep theirs.
  const prevCounters: Record<string, unknown> = opts.onlyMarkers ? (JSON.parse(readFileSync(join(genDir, 'assets.json'), 'utf8')) as { counters: Record<string, unknown> }).counters : {};
  const render = async (img: string, dir: string, isNew = false) => {
    const out = `counters/${img}.webp`;
    if (rendered.has(out) || opts.skipArt || (opts.onlyMarkers && !isNew)) return out;
    const svg = text(`images/${dir}/${img}.svg`);
    const fix = SK_TEXT[img];
    if (svg) write(join(artDir, out), await rasterizeCounter(fix ? svg.replace(fix[0], fix[1]) : svg, dir, src));
    else {
      const gif = vmod[`images/${dir}/${img}.gif`];
      if (!gif) throw new Error(`no art for ${img}`);
      write(join(artDir, out), await toWebp(gif, { lossless: true }));
    }
    rendered.add(out);
    return out;
  };
  for (const [id, imgs] of Object.entries(result.images).sort()) {
    const dir = imgs.dir ?? imgs.front.slice(0, 2);
    const isNew = opts.onlyMarkers && !(id in prevCounters);
    manifest.counters[id] = {
      front: await render(imgs.front, dir, isNew),
      ...(imgs.back ? { back: await render(imgs.back, imgs.backDir ?? dir, isNew) } : {}),
      ...(imgs.limbered ? { limbered: await render(imgs.limbered, dir, isNew) } : {}),
    };
  }
  for (const [id, faces] of Object.entries(HERO_COUNTERS)) {
    const face = async (img: string) => {
      const out = `counters/${img}.webp`;
      const svg = text(`images/${faces.dir}/${img}.svg`);
      if (!svg) throw new Error(`no art for ${img}`);
      if (!opts.skipArt) write(join(artDir, out), await rasterizeCounter(svg, faces.dir, src));
      return out;
    };
    manifest.counters[id] = { front: await face(faces.front), back: await face(faces.back) };
  }
  for (const [id, art] of Object.entries(ARMOR_LEADER_ART)) {
    const out = `counters/${art.front}.webp`;
    const svg = text(`images/${art.dir}/${art.front}.svg`);
    if (!svg) throw new Error(`no art for ${art.front}`);
    if (!opts.skipArt) write(join(artDir, out), await rasterizeCounter(svg, art.dir, src));
    manifest.counters[id] = { front: out };
  }
  for (const [id, art] of Object.entries(CUPOLA_ART)) manifest.counters[id] = { front: await render(art.front, art.dir, true) };
  for (const [id, faces] of Object.entries(PRISONER_COUNTERS)) {
    const face = async (img: string) => {
      const out = `counters/${img}.webp`;
      const svg = text(`images/sh/${img}.svg`);
      if (!svg) throw new Error(`no art for ${img}`);
      if (!opts.skipArt) write(join(artDir, out), await rasterizeCounter(svg, 'sh', src));
      return out;
    };
    manifest.counters[id] = { front: await face(faces.front), back: await face(faces.back) };
  }
  for (const m of [...MARKERS, ...PRISONER_MARKERS, ...HOB_MARKERS]) {
    // "dir/image" or "dir/image=key" when the client's name must differ from VASL's.
    const [path, key] = m.split('=') as [string, string | undefined];
    const [dir, name] = path.split('/') as [string, string];
    const svg = text(`images/${dir}/${name}.svg`);
    const gif = vmod[`images/${dir}/${name}.gif`] ?? vmod[`images/${dir}/${name}.png`];
    const out = `markers/${key ?? name}.webp`;
    if (prevMarkers[key ?? name]) {
      manifest.markers[key ?? name] = prevMarkers[key ?? name]!;
      continue;
    }
    if (!opts.skipArt) {
      if (svg) write(join(artDir, out), await rasterizeCounter(svg, dir, src));
      else if (gif) write(join(artDir, out), await toWebp(gif, { lossless: true }));
      else {
        console.log(`  warn: no marker art for ${m}`);
        continue;
      }
    }
    manifest.markers[key ?? name] = out;
  }
  for (const [key, layers] of Object.entries(LAYERED_MARKERS)) {
    const out = `markers/${key}.webp`;
    if (prevMarkers[key]) {
      manifest.markers[key] = prevMarkers[key]!;
      continue;
    }
    const data = layers.map((l) => vmod[`images/${l}.gif`]);
    if (data.some((d) => !d)) {
      console.log(`  warn: missing layer for ${key}`);
      continue;
    }
    if (!opts.skipArt) write(join(artDir, out), await layeredMarker(data as Uint8Array[]));
    manifest.markers[key] = out;
  }
  for (const [key, layers] of Object.entries(SVG_LAYERED_MARKERS)) {
    const out = `markers/${key}.webp`;
    if (prevMarkers[key]) {
      manifest.markers[key] = prevMarkers[key]!;
      continue;
    }
    const svgs = layers.map((l) => ({ svg: text(`images/${l}.svg`), dir: l.split('/')[0]! }));
    if (svgs.some((l) => !l.svg)) {
      console.log(`  warn: missing layer for ${key}`);
      continue;
    }
    if (!opts.skipArt) write(join(artDir, out), await layeredSvgMarker(svgs as { svg: string; dir: string }[], src));
    manifest.markers[key] = out;
  }
  for (const [key, l] of Object.entries(NO_QUARTER)) {
    const base = vmod['images/NoQuarterDeclared.png'];
    const emblem = vmod[`images/${l.emblem}.png`];
    if (!base || !emblem) {
      console.log(`  warn: missing layer for ${key}`);
      continue;
    }
    const out = `markers/${key}.webp`;
    if (!opts.skipArt) write(join(artDir, out), await offsetLayeredMarker(base, [{ data: emblem, dx: l.dx, dy: l.dy }]));
    manifest.markers[key] = out;
  }
  // The Starter Kit Cave counter and its Open Ground back (S70), composed from VASL's full ASL Cave drawing.
  {
    const gif = vmod['images/ML/Cave.gif'];
    if (gif) {
      for (const [key, side] of [['Cave', 'front'], ['CaveOG', 'back']] as const) {
        const out = `markers/${key}.webp`;
        if (!opts.skipArt) write(join(artDir, out), await skCaveMarker(gif, side));
        manifest.markers[key] = out;
      }
    } else console.log('  warn: no ML/Cave.gif for the Cave counter');
  }

  // ------------------------------------------------------------ boards
  const boardsOut: Record<string, unknown> = {};
  if (opts.onlyMarkers) {
    const prev = JSON.parse(readFileSync(join(genDir, 'assets.json'), 'utf8')) as typeof manifest;
    const added = Object.keys(result.counters).filter((id) => !(id in prev.counters));
    manifest.counters = { ...prev.counters, ...Object.fromEntries([...Object.keys(PRISONER_COUNTERS), ...Object.keys(HERO_COUNTERS), ...Object.keys(ARMOR_LEADER_ART), ...Object.keys(CUPOLA_ART), ...added, ...Object.keys(SHARED_ART).filter((id) => !(id in prev.counters))].map((id) => [id, manifest.counters[id]!])) };
    // The new counters' definitions join the committed ones; of the committed definitions only the IR availability (ASLRB
    // C8.7, E1.93) the counter back lists is refreshed, on a Gun or on a mortar SW's ordnance.
    const defs = JSON.parse(readFileSync(join(genDir, 'counters.json'), 'utf8')) as Record<string, Record<string, unknown>>;
    let irChanged = 0;
    for (const [id, def] of Object.entries(defs)) {
      const fresh = result.counters[id] as unknown as Record<string, unknown> | undefined;
      if (!fresh) continue;
      const target = def['ordnance'] && typeof def['ordnance'] === 'object' ? (def['ordnance'] as Record<string, unknown>) : def;
      const src = (def['ordnance'] ? (fresh['ordnance'] as Record<string, unknown> | undefined) : fresh)?.['ir'];
      if (JSON.stringify(target['ir']) === JSON.stringify(src)) continue;
      if (src === undefined) delete target['ir'];
      else target['ir'] = src;
      irChanged++;
    }
    // The committed vehicles take the counter-back fields the Chapter D rules read (`CHAPTER_D_FIELDS`) and their T#, whose
    // sign the importer now keeps (ASLRB C10.1); nothing else of theirs changes.
    let vehChanged = 0;
    for (const [id, def] of Object.entries(defs)) {
      const fresh = result.counters[id] as unknown as Record<string, unknown> | undefined;
      if (!fresh || def['kind'] !== 'vehicle') continue;
      const before = JSON.stringify(def);
      // The movement type is refreshed too: the Horse Drawn, Motorcycle and Aerosan columns (D12.1, D15.1, D17.1).
      for (const k of [...CHAPTER_D_FIELDS, 'tow', 'note', 'tracked', 'movementType', 'sledge']) {
        if (fresh[k] === undefined) delete def[k];
        else def[k] = fresh[k];
      }
      if (JSON.stringify(def) !== before) vehChanged++;
    }
    if (vehChanged) console.log(`Chapter D counter-back fields changed on ${vehChanged} vehicles`);
    irChanged += vehChanged;
    // New definitions: the new counters', and those of counters whose art was imported before their definition (Horses, bicycles).
    const addedDefs = Object.keys(result.counters).filter((id) => !(id in defs));
    for (const id of addedDefs) defs[id] = result.counters[id] as unknown as Record<string, unknown>;
    if (addedDefs.length || irChanged) {
      write(join(genDir, 'counters.json'), JSON.stringify(defs, null, 1) + '\n');
      if (addedDefs.length) console.log(`added counters: ${addedDefs.join(', ')}`);
      if (irChanged) console.log(`IR availability changed on ${irChanged} counters`);
    }
    manifest.boards = prev.boards;
    manifest.markers = { ...prev.markers, ...manifest.markers };
    // The committed manifest is two-space indented.
    write(join(genDir, 'assets.json'), JSON.stringify(manifest, null, 2) + '\n');
    console.log(`wrote the markers to ${artDir} and ${genDir}/assets.json`);
    return;
  }
  for (const [b, p] of Object.entries(opts.boards)) {
    const { board, asset } = await importBoard(b, p, opts.skipArt);
    boardsOut[b] = board;
    manifest.boards[b] = asset;
  }

  write(join(genDir, 'counters.json'), JSON.stringify(result.counters, null, 1) + '\n');
  write(join(genDir, 'assets.json'), JSON.stringify(manifest, null, 1) + '\n');
  write(join(genDir, 'boards.json'), JSON.stringify(boardsOut) + '\n');
  console.log(`wrote ${genDir} and ${artDir}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
