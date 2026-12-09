import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
/** The declarations of the rule whose selector list starts with `selector`. */
const rule = (selector: string) => css.slice(css.indexOf(selector)).split('}')[0]!;

describe('the dropped banner (a decision within a phase, e.g. "may make a Sniper Check", A14.4) and the top bar', () => {
  it('stands under the bar however many rows it wraps to, as the "your call" strip does: never over its buttons', () => {
    expect(rule('.callout {')).toMatch(/top: calc\(var\(--hud-h, \d+px\) \+ 8px\)/);
    expect(rule('.your-call {')).toMatch(/top: calc\(var\(--hud-h, \d+px\) \+ 8px\)/);
  });
});
