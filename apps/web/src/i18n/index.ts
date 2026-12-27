import { createElement, Fragment, type ReactNode } from 'react';
import { en } from './en';

/*
 * The interface's text, by key. Code never writes player-facing English itself: it asks `t('panels.rof.fireAgain')`,
 * and the English lives in the catalogs under `./en`, one file per area of the app (`panels.ts` for `src/panels`, …).
 * English is the source language and the fallback: a key that another language has not translated yet shows its
 * English, so a new feature never waits on a translator.
 *
 * A message names its values in braces, `'Fire at {hex}'`, and the call fills them: `t('…', { hex: 'K5' })`. The types
 * follow the English: a placeholder the call does not fill, or a key that does not exist, fails `pnpm typecheck`.
 * A message that depends on a number gives its plural forms, `{ one: '{count} hex', other: '{count} hexes' }`, and the
 * call passes `count`; the language's own plural rules (`Intl.PluralRules`) pick the form.
 *
 * `tx` is `t` for text that holds elements: `tx('…', { name: <b>{label}</b> })` gives a React node, so that a sentence
 * stays one message with its bold word inside, which a translator can move.
 *
 * Tables built when a module loads hold keys, not text: the text is looked up when it is shown.
 *
 * The player picks the language in the settings. It holds for the page's lifetime: picking another stores it and
 * reloads the page, so no text already on screen is left in the old language. The other languages' catalogs are loaded
 * only by the players who pick them: this module waits for the one it needs before any other module reads a message.
 */

/** A message's plural forms, by `Intl.PluralRules` category. `other` is required: it is the form of last resort. */
export interface PluralMessage {
  readonly zero?: string;
  readonly one?: string;
  readonly two?: string;
  readonly few?: string;
  readonly many?: string;
  readonly other: string;
}

export type Message = string | PluralMessage;

/** One area's messages: its keys all start with the area's name and a dot. */
export type Catalog = Readonly<Record<string, Message>>;

export type MessageKey = keyof typeof en;

/** The names in braces in a message: `'{n} FP at {hex}'` gives `'n' | 'hex'`. */
type Placeholders<S> = S extends `${string}{${infer P}}${infer Rest}`
  ? P | Placeholders<Rest>
  : never;

/** Every form of a message: the string itself, or each of its plural forms. */
type Forms<M> = M extends string ? M : M[keyof M & keyof PluralMessage];

/** The values a key's message needs: its placeholders, and `count` for plural forms. */
type ParamNames<K extends MessageKey> = (typeof en)[K] extends string
  ? Placeholders<(typeof en)[K]>
  : Placeholders<Forms<(typeof en)[K]>> | 'count';

/** No second argument for a message without placeholders; otherwise an object with each of them. */
type Args<K extends MessageKey, V> = [ParamNames<K>] extends [never]
  ? []
  : [params: { [P in ParamNames<K>]: P extends 'count' ? number : V }];

/**
 * Every message's translation in one language: a message left out shows in English. A key English does not have, or
 * plural forms where English has a plain text (or the other way round), fails `pnpm typecheck`.
 */
export type Translation = TranslationOf<typeof en>;

/** One area's translation, checked against its English catalog the same way. */
export type TranslationOf<C extends Catalog> = {
  readonly [K in keyof C]?: C[K] extends string ? string : PluralMessage;
};

/** A language a player can pick: its name in itself, its BCP 47 tag (plural rules, dates) and its catalog (English: none). */
export interface LanguageInfo {
  readonly name: string;
  readonly locale: string;
  readonly load: (() => Promise<Translation>) | undefined;
}

export type Language = 'en' | 'fr' | 'fr-integral' | 'it' | 'es' | 'de' | 'ja';

/** The languages a player can pick. */
export const LANGUAGES: Readonly<Record<Language, LanguageInfo>> = {
  en: { name: 'English', locale: 'en', load: undefined },
  /** The French of the rules' French translation (Cote 1664): ASL's terms of art and abbreviations stay in English. */
  fr: {
    name: 'Français ASL traditionnel',
    locale: 'fr',
    load: () => import('./fr').then((m) => m.fr),
  },
  /** The same French with every term in French as well, for newcomers. */
  'fr-integral': {
    name: 'Français intégral',
    locale: 'fr',
    load: () => import('./fr-integral').then((m) => m.frIntegral),
  },
  /*
   * The other languages follow the traditional French: ASL's terms of art and abbreviations stay in English, as the
   * English rulebook and counters print them, and everyday words are translated.
   */
  it: { name: 'Italiano', locale: 'it', load: () => import('./it').then((m) => m.it) },
  es: { name: 'Español', locale: 'es', load: () => import('./es').then((m) => m.es) },
  de: { name: 'Deutsch', locale: 'de', load: () => import('./de').then((m) => m.de) },
  ja: { name: '日本語', locale: 'ja', load: () => import('./ja').then((m) => m.ja) },
};

/**
 * This browser's copy of the player's language. The player's profile holds the choice, so that it follows them from one
 * device to another; the copy lets the page open in it before the profile arrives, the sign-in screen included.
 */
const STORED = 'asl.language';

/** One of the languages, or undefined for anything else (a value from a profile, or from storage). */
export function languageOf(value: unknown): Language | undefined {
  return typeof value === 'string' && Object.hasOwn(LANGUAGES, value)
    ? (value as Language)
    : undefined;
}

function storedLanguage(): Language {
  try {
    return languageOf(localStorage.getItem(STORED)) ?? 'en';
  } catch {
    // No storage (a private window, a test): English.
    return 'en';
  }
}

/** Keeps `next` as this browser's copy; false when it cannot be kept. */
function keep(next: Language): boolean {
  try {
    localStorage.setItem(STORED, next);
    return localStorage.getItem(STORED) === next;
  } catch {
    return false;
  }
}

async function load(language: Language): Promise<Catalog> {
  const loader = LANGUAGES[language].load;
  if (!loader) return en;
  try {
    return (await loader()) as Catalog;
  } catch {
    // The catalog did not load (offline, a stale build): the interface stays usable, in English.
    return en;
  }
}

/** The language of this page: the player's choice, English until they make one. */
export const language: Language = storedLanguage();
/** Its BCP 47 tag. */
export const locale: string = LANGUAGES[language].locale;
/** The locale for dates: the browser's own while the interface is in English, as before languages could be picked. */
export const dateLocale: string | undefined = language === 'en' ? undefined : locale;

/** Reloads the page in `next`, once this browser keeps it. The caller stores it in the player's profile first. */
export function setLanguage(next: Language) {
  if (next === language) return;
  // Nowhere to keep the choice: the reload would come back in the same language.
  if (keep(next)) location.reload();
}

/**
 * Follows the language in the player's profile (`UserDoc.interfaceLanguage`): when it is not the page's, this browser
 * keeps it and the page reloads in it. A profile with no language leaves the page as it is.
 */
export function followProfileLanguage(value: unknown) {
  const wanted = languageOf(value);
  if (!wanted || wanted === language) return;
  // As above; and without a copy the reload would come back here, and reload again.
  if (keep(wanted)) location.reload();
}

const catalog: Catalog = await load(language);
const pluralRules = new Intl.PluralRules(locale);
if (typeof document !== 'undefined') document.documentElement.lang = locale;

/** The message's text: for one with plural forms, the form `count` takes. */
function pick(key: string, params: Readonly<Record<string, unknown>> | undefined): string {
  const message = catalog[key] ?? (en as Catalog)[key] ?? key;
  if (typeof message === 'string') return message;
  const count = params?.['count'];
  const form = typeof count === 'number' ? pluralRules.select(count) : 'other';
  return message[form] ?? message.other;
}

// English lists keep the log's own style, with no comma before "and" or "or": the British form.
const listLocale = language === 'en' ? 'en-GB' : locale;
const andFormat = new Intl.ListFormat(listLocale, { type: 'conjunction' });
const orFormat = new Intl.ListFormat(listLocale, { type: 'disjunction' });

/** Names joined the way the language lists them: "A and B", "A, B and C"; in French "A, B et C". */
export const listAnd = (items: readonly string[]): string => andFormat.format(items);
/** Choices joined the way the language lists them: "A or B", "A, B or C"; in French "A, B ou C". */
export const listOr = (items: readonly string[]): string => orFormat.format(items);

/** A placeholder with no value stays as written, braces and all, so a missing value shows rather than vanishes. */
const PLACEHOLDER = /\{(\w+)\}/g;

/** The text of a message, its placeholders filled. */
export function t<K extends MessageKey>(key: K, ...[params]: Args<K, string | number>): string {
  const text = pick(key, params);
  if (!params) return text;
  const values: Readonly<Record<string, string | number>> = params;
  return text.replace(PLACEHOLDER, (all, name: string) =>
    name in values ? String(values[name]) : all,
  );
}

/** A message whose placeholders may be elements (a bold name, a key cap): a React node. */
export function tx<K extends MessageKey>(key: K, ...[params]: Args<K, ReactNode>): ReactNode {
  const text = pick(key, params);
  if (!params) return text;
  const values: Readonly<Record<string, ReactNode>> = params;
  // `split` with a capturing group alternates text and placeholder names: odd indexes are names.
  const parts = text
    .split(PLACEHOLDER)
    .map((part, i) => (i % 2 === 0 ? part : part in values ? values[part] : `{${part}}`));
  return createElement(Fragment, null, ...parts);
}
