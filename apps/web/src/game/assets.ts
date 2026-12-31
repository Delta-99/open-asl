import { ASSETS } from '@asl/content';
import { privateBoardArt } from './privateBoards';

const BASE = (import.meta.env.VITE_ASSET_BASE as string | undefined) ?? '';

export const assetUrl = (path: string) => `${BASE}/${path}`;

export function counterImage(defId: string, flipped: boolean): string | null {
  const a = ASSETS.counters[defId];
  if (!a) return null;
  return assetUrl(flipped && a.back ? a.back : a.front);
}

/**
 * The face a counter shows: its limbered side for a limbered Gun (full ASL, ASLRB C10.2; VASL's "-l" art) when it has one,
 * else its back when `flipped`, else its front.
 */
export function counterFace(defId: string, flipped: boolean, limbered: boolean): string | null {
  const a = ASSETS.counters[defId];
  if (limbered && !flipped && a?.limbered) return assetUrl(a.limbered);
  return counterImage(defId, flipped);
}

/** Whether the counter has back art to turn over to (a reduced, broken, malfunctioned or wrecked side, a LATW's To Hit Table). */
export const hasBack = (defId: string) => !!ASSETS.counters[defId]?.back;

export const markerImage = (name: string) => {
  const path = ASSETS.markers[name] ?? extraMarkers[name];
  return path ? assetUrl(path) : null;
};

/** Markers built by tools/counter-art beyond the VASL set (markers/extra.json): per-nationality CX. */
let extraMarkers: Record<string, string> = {};

/** The counter a unit charging under the Banzai rules wears: Banzai for the Japanese, Human Wave for any other army. */
export const banzaiMarker = (nationality: string | undefined): 'Banzai' | 'HumanWave' => (nationality && nationality !== 'ja' ? 'HumanWave' : 'Banzai');
/** The CX marker of a unit's own army when the HD set has one, else the plain one (after `loadTurrets`). */
export const cxMarker = (nationality: string | undefined) => (nationality && extraMarkers[`cx-${nationality}`] ? `cx-${nationality}` : 'cx');
export const boardImage = (board: string) => (ASSETS.boards[board] ? assetUrl(ASSETS.boards[board]!.image) : (privateBoardArt(board) ?? null));
/** The URLs of a placed board's art layers, bottom first: its scenario's choice (`art`), else the board's base art. */
export const boardLayers = (p: { board: string; art?: string[] }): string[] =>
  // A private board (a printed module's own map) has no layers in the app's assets: its one sheet is held in memory.
  p.art?.length ? p.art.map(assetUrl) : boardImage(p.board) ? [boardImage(p.board)!] : [];

/**
 * A vehicle whose HD art splits into hull and turret (tools/counter-art): the hull counter, the
 * turret image (upright, front up) and where its pivot sits on the counter, in counter px.
 */
export interface SplitTurret {
  hull: string;
  turret: string;
  x: number;
  y: number;
  size: number;
}

let turrets: Record<string, SplitTurret> = {};
let turretsLoad: Promise<void> | undefined;

const json = <T>(path: string, empty: T): Promise<T> =>
  fetch(assetUrl(path))
    .then((r) => (r.ok ? (r.json() as Promise<T>) : empty))
    .catch(() => empty);

/**
 * Load the HD art's manifests once: counters/turrets.json (split turrets) and markers/extra.json
 * (per-nationality markers). Without them (VASL art) every vehicle keeps its one-piece counter and
 * every unit the plain markers.
 */
export function loadTurrets(): Promise<void> {
  turretsLoad ??= Promise.all([json<Record<string, SplitTurret>>('counters/turrets.json', {}), json<Record<string, string>>('markers/extra.json', {})]).then(([t, m]) => {
    turrets = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, { ...v, hull: assetUrl(v.hull), turret: assetUrl(v.turret) }]));
    extraMarkers = m;
  });
  return turretsLoad;
}

/** The split art of a vehicle's front face, if it has one (after `loadTurrets`). */
export function splitTurret(defId: string): SplitTurret | null {
  const front = ASSETS.counters[defId]?.front;
  return (front && turrets[front]) || null;
}

/**
 * The Battery Access chits of Offboard Artillery (ASLRB C1.211), drawn by tools/counter-art/src/chits.ts:
 * the black (Access) and red (No Access) faces, the shared back and the face-down Draw Pile, at the
 * marker size (144 px) or the HD size (384 px a chit) for a chit shown big as it is drawn. The single
 * back lets a draw lift one chit off the pile.
 */
export type ObaChitArt = 'black' | 'red' | 'back' | 'pile';
export const obaChitImage = (art: ObaChitArt, hd = false) => assetUrl(`markers/oba-chit-${art}${hd ? '-hd' : ''}.webp`);

/**
 * The faces carry no word: the app writes "Access" / "No Access" (in the player's language) in the band
 * under the diamond, in the chit's 48-unit coordinates: centred on `x`, on `baseline`, `size` high and
 * squeezed to at most `maxWidth`. It matches WORD_BAND in tools/counter-art/src/chits.ts.
 */
export const OBA_CHIT_WORD_BAND = { x: 24, baseline: 40.6, maxWidth: 34, size: 6.4 } as const;
