/*
 * The full ASL chart binder's data model. In a full ASL game the binder shows the ASLRB chapter-divider charts (Chapters
 * A-E and the Advanced Sequence of Play) instead of the Starter Kit's. Each chapter's charts are data in this folder,
 * one file per chapter (a.ts, b.ts ...), drawn by one renderer (AslCharts.tsx). Their words are keys of the catalogs
 * src/i18n/en/asl*.ts, our own wording kept short for the screen, with the rule number beside each line; the numbers
 * are the chart's.
 *
 * A table the engine also rolls against is held equal to the engine's numbers by a test (test/aslCharts.test.ts), so the
 * reference can never disagree with a roll. The IFT and the CCT are drawn from the engine itself (`engine` cards).
 */
import type { aslA } from '../../i18n/en/aslA';
import type { aslB } from '../../i18n/en/aslB';
import type { aslC } from '../../i18n/en/aslC';
import type { aslCharts } from '../../i18n/en/aslCharts';
import type { aslD } from '../../i18n/en/aslD';
import type { aslE } from '../../i18n/en/aslE';
import type { aslK } from '../../i18n/en/aslK';
import type { aslN } from '../../i18n/en/aslN';
import type { aslS } from '../../i18n/en/aslS';

type AslCatalog = typeof aslA & typeof aslB & typeof aslC & typeof aslCharts & typeof aslD & typeof aslE & typeof aslK & typeof aslN & typeof aslS;
/** A text of the full ASL charts: the key of a message that takes no value. */
export type AslText = { [K in keyof AslCatalog]: AslCatalog[K] extends `${string}{${string}` ? never : K }[keyof AslCatalog];

/** A DRM row (value, what it is for, rule number), or a sub-heading row. */
export type AslDrm =
  | { group: AslText }
  | {
      /** The DRM or value as printed: "+1", "−2", "×½", "FRU & +1". */
      v?: string;
      /** The left column when it holds words: shown instead of `v`. */
      vText?: AslText;
      label: AslText;
      ref?: string;
      /** A second, smaller line under the label. */
      note?: AslText;
    };

/**
 * A table cell: a string is printed as it is (numbers, codes such as "1KIA", "NA", rule numbers); `k` is a message.
 * `red`: the chart prints it in red. `head`: a heading cell. `span`/`rows`: column and row span.
 * `tone`: an IFT-style result colour (kia, k, mc, nmc, ptc, none).
 */
export type AslCell =
  | string
  | { v?: string; k?: AslText; red?: boolean; head?: boolean; span?: number; rows?: number; tone?: 'KIA' | 'K' | 'MC' | 'NMC' | 'PTC' | 'none' };

export interface AslTable {
  /** Heading rows. */
  head?: AslCell[][];
  rows: AslCell[][];
  /** The first cell of every body row is a row heading. */
  rowHead?: boolean;
  /** Light the hovered cell's row and column, as a finger on the paper chart (for lookup grids). */
  crosshair?: boolean;
}

/** A bulleted line, opening on a bold lead when given: printed text (`lead`, e.g. "dr 1–4") or a message (`leadText`). */
export interface AslBullet {
  text: AslText;
  lead?: string;
  leadText?: AslText;
  ref?: string;
}

export type AslBlock =
  | { drm: AslDrm[] }
  | { table: AslTable }
  | { bullets: AslBullet[] }
  | { note: AslText }
  /** A small heading inside a card. */
  | { sub: AslText };

export interface AslCard {
  title: AslText;
  /** The rule numbers, as the chart heads it: "A7", "C7.31", "B25.6". */
  ref?: string;
  /** Spans the page's full width (big tables). */
  wide?: boolean;
  blocks: AslBlock[];
}

/**
 * A card the binder draws itself: from the engine's own tables (the IFT, the CCT), or a summary of a rule the dividers do
 * not chart (the Commissar, the Human Wave: ASLRB A25.22, A25.23).
 */
export type AslEngineCard = { engine: 'ift' | 'cct' | 'commissar' | 'humanWave' };

export type AslItem = AslCard | AslEngineCard;

export interface AslTab {
  id: string;
  name: AslText;
  blurb: AslText;
  cards: AslItem[];
}
