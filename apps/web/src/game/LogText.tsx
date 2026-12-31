import type { ReactNode } from 'react';
import { Die } from '../fx/DiceTray';
import { t } from '../i18n';

type WordsKey = 'game.logText.wordsColoredDr' | 'game.logText.wordsDr' | 'game.logText.wordsColored' | 'game.logText.wordsWhite' | 'game.logText.wordsKeepsRof';

/** A message's spellings, separated by "|", as a regular expression's alternatives: longest first. */
const spellings = (key: WordsKey) =>
  t(key)
    .split('|')
    .map((w) => w.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');

/**
 * The rolls a log line writes out, as the log draws them, in the words of the page's language (`game.logText.words*`):
 *  - "5+3=8": a DR, colored die first (as `describe` writes every two-dice roll);
 *  - "dr 4", "colored dr 4" (or "coloured dr 4", as the MOL lines say): a single die, the colored one when it says so
 *    (ROF, MOL), its words kept;
 *  - "colored 3", "white 4", "third die 2": a die named on its own (scatter, Bog removal, CC vs a vehicle).
 * A match counts only where no letter, digit or underscore comes before it (`LogText` checks: a lookbehind here is a syntax
 * error in WebKit before 16.4): a word boundary for Latin words, and one that also
 * lets a word in another script (Japanese 色付きdr) start right after a letter of its own script.
 * Built on first use, once the catalog is there.
 */
let roll: RegExp | undefined;
const rollPattern = () =>
  (roll ??= new RegExp(
    `(?:([1-6])\\+([1-6])=(\\d{1,2})|(${spellings('game.logText.wordsColoredDr')}) ([1-6])|(${spellings('game.logText.wordsDr')}) ([1-6])|(${spellings('game.logText.wordsColored')}) ([1-6])|(${spellings('game.logText.wordsWhite')}) ([1-6]))\\b`,
    'g',
  ));

/** A ROF line's coloured dr when it kept the ROF (ASLRB A9.2, C2.24): ringed in green, as on the dice toast. */
let keepsRof: RegExp | undefined;
const keepsRofPattern = () => (keepsRof ??= new RegExp(`(?:${spellings('game.logText.wordsKeepsRof')})$`));

function LogDie({ value, colored, rof }: { value: number; colored?: boolean; rof?: boolean }) {
  return (
    <span className="log-die" title={colored ? t(rof ? 'game.logText.coloredDieKeepsRof' : 'game.logText.coloredDie', { value }) : t(rof ? 'game.logText.whiteDieKeepsRof' : 'game.logText.whiteDie', { value })}>
      <Die value={value} colored={colored} {...(rof ? { ring: t('game.logText.keepsRof'), ringTone: 'rof' as const } : {})} />
    </span>
  );
}

/** A log line's text with every roll in it drawn as dice. */
export function LogText({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(rollPattern())) {
    if (/\w/.test(text.charAt(m.index - 1))) continue;
    out.push(text.slice(last, m.index));
    const k = m.index;
    if (m[1]) {
      out.push(
        <span key={k} className="log-roll">
          <LogDie value={+m[1]} colored />
          <LogDie value={+m[2]!} />
          <span className="log-total">={m[3]}</span>
        </span>,
      );
    } else if (m[4] || m[6]) {
      const colored = !!m[4];
      out.push(
        <span key={k} className="log-roll">
          {m[4] ?? m[6]} <LogDie value={+(m[5] ?? m[7])!} colored={colored} rof={colored && keepsRofPattern().test(text.slice(0, k))} />
        </span>,
      );
    } else {
      out.push(
        <span key={k} className="log-roll">
          <LogDie value={+(m[9] ?? m[11])!} colored={!!m[8]} />
        </span>,
      );
    }
    last = k + m[0].length;
  }
  out.push(text.slice(last));
  return <>{out}</>;
}
