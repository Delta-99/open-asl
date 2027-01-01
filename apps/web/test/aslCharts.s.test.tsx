// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { ChartsDialog } from '../src/panels/Charts';
import { SEQUENCE_CARDS } from '../src/panels/aslCharts/s';
import type { AslCard } from '../src/panels/aslCharts/model';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const press = (key: string) =>
  act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key })));

const openSequence = () => {
  act(() => root.render(createElement(ChartsDialog, { onClose: () => {}, fullAsl: true })));
  press('0');
  return host.querySelector('.ch-page-body')?.textContent ?? '';
};

/** Every Step number of the Advanced Sequence of Play (rev.), in the order printed. */
const ASOP_STEPS = [
  '1.11A',
  '1.12A',
  '1.13B',
  '1.14B',
  '1.21A',
  '1.22B',
  '1.23B',
  '1.24A',
  '1.31B',
  '1.32B',
  '2.11A',
  '2.12A',
  '2.13A',
  '2.14A',
  '2.15A',
  '2.21A',
  '2.22A',
  '2.23A',
  '2.31A',
  '3.11A',
  '3.12D',
  '3.13A',
  '3.21A',
  '3.22A',
  '3.23A',
  '3.31A',
  '3.32A',
  '3.33A',
  '3.34A',
  '3.35D',
  '3.36D',
  '3.37D',
  '3.38D',
  '3.41A',
  '3.42A',
  '3.43A',
  '3.51A',
  '3.52A',
  '3.53B',
  '4.11D',
  '4.12D',
  '4.13D',
  '4.14D',
  '4.21D',
  '4.22D',
  '4.31D',
  '4.32D',
  '5.11B',
  '5.12A',
  '5.13A',
  '5.21A',
  '5.22A',
  '5.23A',
  '5.31B',
  '5.32B',
  '5.33B',
  '6.11B',
  '6.12B',
  '6.21B',
  '6.31B',
  '7.11A',
  '7.12A',
  '7.13A',
  '7.21A',
  '7.22A',
  '7.23D',
  '7.24A',
  '7.25B',
  '7.26A',
  '8.11B',
  '8.12B',
  '8.13D',
  '8.14B',
  '8.15B',
  '8.16B',
  '8.21B',
  '8.22B',
  '8.23B',
  '8.24B',
  '8.25B',
  '8.31B',
  '8.41B',
  '8.42B',
  '8.43B',
  '8.44A',
  '8.45B',
];

describe('full ASL binder: Sequence (ASOP)', () => {
  it('holds every numbered ASOP Step once, in order', () => {
    const leads = (SEQUENCE_CARDS as AslCard[]).flatMap((c) =>
      c.blocks.flatMap((b) => ('bullets' in b ? b.bullets.map((x) => x.lead) : [])),
    );
    expect(leads.filter((l) => l && /^\d\.\d\d[ABD]$/.test(l))).toEqual(ASOP_STEPS);
  });

  it('shows the Pre-Game Sequence and one card per phase', () => {
    openSequence();
    const titles = [...host.querySelectorAll('.ch-page-body .ch-card h3')].map(
      (e) => e.textContent,
    );
    expect(titles).toEqual([
      'Advanced Sequence of Play (rev.)',
      'Sequence of Play',
      'Pre-Game Sequence',
      '1. Rally Phase',
      '2. Prep Fire Phase †',
      '3. Movement Phase †',
      '4. Defensive Fire Phase †',
      '5. Advancing Fire Phase †',
      '6. Rout Phase',
      '7. Advance Phase',
      '8. Close Combat Phase',
    ]);
  });

  it('prints distinctive Steps with their rule numbers', () => {
    const page = openSequence();
    expect(page).toContain('Sniper attacks/checks are possible during this phase.');
    expect(page).toContain('Only one action (attempt) per unit per RPh');
    expect(page).toContain('3.5 End of THE MPh');
    expect(page).toContain('In a daytime scenario, remove all First and Final Fire counters.');
    expect(page).toContain('ATTACKER first, then DEFENDER.');
    expect(page).toContain('Begin the RPh of the first Player Turn.');
    const step = (lead: string) =>
      [...host.querySelectorAll('.ch-bullets li')].find(
        (li) => li.querySelector('b')?.textContent?.trim() === lead,
      );
    expect(step('4.32D')?.querySelector('.ch-ref')?.textContent).toBe('A3.4; E1.8');
    expect(step('8.43B')?.textContent).toContain('Flip each Stun counter to its +1 side');
    expect(step('3.21A')?.textContent).toContain('go to 3.22A');
  });

  it('marks the Dual Player Participation Phases of the A3 summary', () => {
    openSequence();
    const rows = [...host.querySelectorAll('.ch-asl tbody tr')].map((tr) =>
      [...tr.children].map((c) => c.textContent?.trim()),
    );
    expect(rows.filter((r) => r[3] === '✓').map((r) => r[1])).toEqual([
      'Rally Phase (RPh)',
      'Rout Phase (RtPh)',
      'Close Combat Phase (CCPh)',
    ]);
    expect(rows.filter((r) => r[2] === '*').map((r) => r[0])).toEqual(['2', '3', '4', '5']);
  });
});
