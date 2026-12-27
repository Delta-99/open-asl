import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  LANGUAGES,
  followProfileLanguage,
  language,
  languageOf,
  t,
  tx,
  type Catalog,
  type Message,
} from '../src/i18n';
import { areas, en } from '../src/i18n/en';
import { fr } from '../src/i18n/fr';
import { frIntegral } from '../src/i18n/fr-integral';
import { it as italian } from '../src/i18n/it';
import { es } from '../src/i18n/es';
import { de } from '../src/i18n/de';
import { ja } from '../src/i18n/ja';
import { readFileSync } from 'node:fs';

const forms = (m: Message): string[] => (typeof m === 'string' ? [m] : Object.values(m));

describe('the English catalog', () => {
  it("gives every key once, under its area's name", () => {
    for (const [area, catalog] of Object.entries(areas)) {
      for (const key of Object.keys(catalog)) expect(key.startsWith(`${area}.`), key).toBe(true);
    }
    // Spreading the areas into one catalog would let a key given twice hide the first.
    const total = Object.values(areas).reduce((n, catalog) => n + Object.keys(catalog).length, 0);
    expect(Object.keys(en)).toHaveLength(total);
  });

  it('writes its placeholders {name}, with no other brace', () => {
    for (const [key, message] of Object.entries(en)) {
      for (const text of forms(message))
        expect(text.replace(/\{\w+\}/g, ''), key).not.toMatch(/[{}]/);
    }
  });
});

const names = (text: string) => new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]));

describe.each([
  ['fr', fr],
  ['fr-integral', frIntegral],
  ['it', italian],
  ['es', es],
  ['de', de],
  ['ja', ja],
] as const)('the %s catalog', (lang, french) => {
  it('fills the same placeholders as the English, form by form', () => {
    for (const [key, message] of Object.entries(french as Catalog)) {
      const english = (en as Catalog)[key]!;
      if (typeof message === 'string') {
        expect(names(message), key).toEqual(names(english as string));
        continue;
      }
      for (const [form, text] of Object.entries(message)) {
        const source =
          typeof english === 'string'
            ? english
            : (english[form as keyof typeof english] ?? english.other);
        expect(names(text), `${key}.${form}`).toEqual(names(source));
      }
    }
  });

  it('writes no brace but its placeholders, and no empty message', () => {
    for (const [key, message] of Object.entries(french as Catalog)) {
      for (const text of forms(message)) {
        expect(text.replace(/\{\w+\}/g, ''), key).not.toMatch(/[{}]/);
        expect(text.trim(), key).not.toBe('');
      }
    }
  });

  it('is the catalog its language loads', async () => {
    expect(await LANGUAGES[lang].load?.()).toBe(french);
  });

  it("gives only the plural forms its language's rules pick", () => {
    const rules = new Intl.PluralRules(LANGUAGES[lang].locale);
    const used = new Set<string>(['other']);
    for (let n = 0; n <= 1_000_001; n += n < 200 ? 1 : 99_999) used.add(rules.select(n));
    for (const [key, message] of Object.entries(french as Catalog)) {
      if (typeof message === 'string') continue;
      for (const form of Object.keys(message)) expect(used.has(form), `${key}.${form}`).toBe(true);
    }
  });
});

describe('the languages', () => {
  it('are the ones the database lets a player keep in their profile', () => {
    const rules = readFileSync(new URL('../../../firestore.rules', import.meta.url), 'utf8');
    const allowed = /interfaceLanguage in \[([^\]]*)\]/.exec(rules)?.[1];
    expect(allowed?.split(',').map((s) => s.trim().replace(/'/g, ''))).toEqual(Object.keys(LANGUAGES));
  });
});

describe('the fully French catalog', () => {
  it('gives every message, in French where the traditional French keeps a term in English', () => {
    expect(Object.keys(frIntegral)).toEqual(Object.keys(fr));
    for (const [key, message] of Object.entries(frIntegral as Catalog)) {
      for (const text of forms(message)) {
        // The rulebook's title and the phases' English abbreviations are the plainest marks of the traditional text.
        expect(text, key).not.toMatch(/\bASLRB\b|\b(?:PFPh|MPh|DFPh|AFPh|RPh|RtPh|APh|CCPh)\b/);
      }
    }
  });
});

describe('t', () => {
  it("gives a message's text", () => {
    expect(t('settings.title')).toBe('Settings');
  });

  it('fills the placeholders', () => {
    expect(t('settings.sound.volume', { label: 'Master' })).toBe('Master volume');
  });

  it('picks the plural form for count, by the language’s plural rules', () => {
    const upTo = (count: number) =>
      t('screen.fortifyPanel.upTo', { count, chosen: `0 of ${count}` });
    expect(upTo(1)).toBe('Up to 1 Location: 0 of 1 chosen.');
    expect(upTo(2)).toBe('Up to 2 Locations: 0 of 2 chosen.');
    expect(upTo(0)).toBe('Up to 0 Locations: 0 of 0 chosen.');
  });

  it('leaves a placeholder with no value as written', () => {
    expect(t('settings.sound.volume', {} as { label: string })).toBe('{label} volume');
  });
});

describe('tx', () => {
  it('puts elements where the placeholders are', () => {
    expect(
      renderToStaticMarkup(<p>{tx('settings.sound.volume', { label: <b>Master</b> })}</p>),
    ).toBe('<p><b>Master</b> volume</p>');
  });

  it('gives the plain text of a message with no placeholders', () => {
    expect(renderToStaticMarkup(<p>{tx('settings.title')}</p>)).toBe('<p>Settings</p>');
  });
});

describe('the language of the profile', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** This browser's storage, and a reload that only counts; `broken` storage keeps nothing. */
  function browser(broken = false) {
    const kept = new Map<string, string>();
    const reload = vi.fn();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (broken) throw new Error('QuotaExceededError');
        kept.set(key, value);
      },
    });
    vi.stubGlobal('location', { reload });
    return { kept, reload };
  }

  it('knows only the languages it offers', () => {
    expect(languageOf('fr-integral')).toBe('fr-integral');
    expect(languageOf('pt')).toBeUndefined();
    expect(languageOf(undefined)).toBeUndefined();
    expect(languageOf(42)).toBeUndefined();
  });

  it("keeps the profile's language in this browser and reloads the page in it", () => {
    expect(language).toBe('en');
    const { kept, reload } = browser();
    followProfileLanguage('fr');
    expect(kept.get('asl.language')).toBe('fr');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("leaves the page alone when the profile has the page's language, none, or one it does not offer", () => {
    const { kept, reload } = browser();
    for (const value of ['en', undefined, 'pt']) followProfileLanguage(value);
    expect(kept.size).toBe(0);
    expect(reload).not.toHaveBeenCalled();
  });

  it('does not reload when this browser cannot keep the language, which would reload it again and again', () => {
    const { reload } = browser(true);
    followProfileLanguage('fr');
    expect(reload).not.toHaveBeenCalled();
  });
});
