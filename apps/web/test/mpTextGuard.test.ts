import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { en } from '../src/i18n/en';
import { t } from '../src/i18n';

/*
 * MP and MF amounts are shown as a player reads them: whole numbers and fractions of an allotment ("10⅓ MP", "1½ MF"),
 * never a float's tail ("10.333333333333334 MP"; ASLRB D2.1, A13.3). Every message whose placeholder stands before "MP" or
 * "MF" gets its value through `mpText` (or a fixed whole number) at each call. Printed counter values (a card's MP, a Horse's
 * MF) are whole by nature and left out.
 */
const PRINTED = /^(board\.stackPeek\.|game\.counterNotes\.|charts\.|panels\.stackInspector\.|game\.cz58Move\.movesAsType|game\.describe\.esb|screen\.vehicleMove\.esb|game\.describe\.cavMount|game\.describe\.cavDismount|game\.describe\.cavGallop)/;

/** Each MP/MF message key with the names of its placeholders that stand before "MP"/"MF". */
function amountKeys(): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const [key, message] of Object.entries(en as Record<string, unknown>)) {
    if (PRINTED.test(key)) continue;
    const texts = typeof message === 'string' ? [message] : Object.values(message as Record<string, string>);
    const names = new Set<string>();
    for (const text of texts) {
      // "{n} MP", "{n} amphibious MP", "MP {n}/{m}", and "({n} left)" in a message about MP/MF.
      for (const m of text.matchAll(/\{(\w+)\}\s*(?:amphibious\s+)?(?:MP|MF)\b/g)) names.add(m[1]!);
      for (const m of text.matchAll(/\b(?:MP|MF)\s+(?:spent\s+)?\{(\w+)\}(?:\/\{(\w+)\})?/g)) for (const n of m.slice(1)) if (n) names.add(n);
      if (/\b(?:MP|MF)\b/.test(text)) for (const m of text.matchAll(/\{(\w+)\}\s+left\b/g)) names.add(m[1]!);
    }
    if (names.size) out.set(key, [...names]);
  }
  return out;
}

function sources(dir: URL): { file: string; text: string }[] {
  const out: { file: string; text: string }[] = [];
  for (const name of readdirSync(dir)) {
    const url = new URL(name, dir);
    if (statSync(url).isDirectory()) {
      if (name !== 'i18n') out.push(...sources(new URL(`${name}/`, dir)));
    } else if (/\.tsx?$/.test(name)) out.push({ file: url.pathname, text: readFileSync(url, 'utf8') });
  }
  return out;
}

/** The expression a call passes for `name` in the object literal that starts at `from` (shorthand gives the name). */
function argOf(text: string, from: number, name: string): string | null {
  let depth = 0;
  let end = from;
  for (; end < text.length; end++) {
    const c = text[end];
    if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') if (--depth === 0) break;
  }
  const obj = text.slice(from, end + 1);
  const m = new RegExp(`[{,]\\s*${name}\\s*(:\\s*([^,}]+(?:\\([^)]*\\))?[^,}]*)|[,}])`).exec(obj);
  if (!m) return null;
  return m[2] ? m[2].trim() : name;
}

describe('MP/MF amounts in player text go through mpText', () => {
  it('formats thirds and halves as fractions', () => {
    expect(t('screen.entryMp.option', { hex: 'V1', cost: '10⅓' })).toBe('V1 (min. 10⅓ MP)');
  });
  it('every call of a message with an MP/MF amount passes it through mpText (or a whole literal)', () => {
    const keys = amountKeys();
    const bad: string[] = [];
    for (const { file, text } of sources(new URL('../src/', import.meta.url))) {
      for (const [key, names] of keys) {
        const quoted = `'${key}'`;
        for (let i = text.indexOf(quoted); i >= 0; i = text.indexOf(quoted, i + 1)) {
          const rest = text.slice(i + quoted.length);
          const open = /^\s*,\s*\{/.exec(rest);
          if (!open) continue;
          for (const name of names) {
            const expr = argOf(text, i + quoted.length + open[0].length - 1, name);
            if (expr === null || /mpText|mpOrUnknown/.test(expr) || /^'?\d+'?$/.test(expr)) continue;
            // A value built beforehand: accepted when that variable was made with mpText.
            if (/^\w+$/.test(expr) && new RegExp(`\\b${expr}\\s*=\\s*[^;\\n]*mpText`).test(text)) continue;
            bad.push(`${file.replace(/.*apps\/web\//, '')}: ${key} {${name}} = ${expr}`);
          }
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
