import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { LuckChart, RaceChart, StrengthChart, spreadLabels } from '../src/aar/charts';

const sideName = (s: string) => ({ am: 'Americans', ge: 'Germans' })[s] ?? s;

/** The y of every right-hand label (`lbl` side labels and `goal` lines) in a rendered chart. */
function rightLabels(html: string): number[] {
  return [...html.matchAll(/<text x="[^"]*" y="([^"]*)" class="(?:lbl|goal)">/g)].map((m) => Number(m[1]));
}

const apart = (ys: number[], gap: number) => {
  const s = [...ys].sort((a, b) => a - b);
  return s.every((v, i) => i === 0 || v - s[i - 1]! >= gap - 1e-9);
};

describe('spreadLabels', () => {
  it('leaves labels that are already far apart where they are', () => {
    expect(spreadLabels([20, 100, 60])).toEqual([20, 100, 60]);
  });

  it('splits two labels at the same height evenly about it, first one on top', () => {
    expect(spreadLabels([100, 100], 14)).toEqual([93, 107]);
  });

  it('keeps the order of the lines and leaves gap between every pair in a cluster', () => {
    const out = spreadLabels([50, 45, 55, 200], 14);
    expect(out[1]! < out[0]! && out[0]! < out[2]!).toBe(true);
    expect(apart(out, 14)).toBe(true);
    expect(out[3]).toBe(200);
  });

  it('pushes a cluster back inside the plot when it would spill past an edge', () => {
    const out = spreadLabels([215, 215], 14, 12, 216);
    expect(Math.max(...out)).toBeLessThanOrEqual(216);
    expect(apart(out, 14)).toBe(true);
  });
});

describe('AAR line charts, sides that finish level', () => {
  it('squad-equivalents: both end labels are readable', () => {
    const html = renderToStaticMarkup(
      <StrengthChart sideName={sideName} data={{ labels: ['1A', '1G', '2A'], sides: { am: [11, 10.5, 9.5], ge: [5.5, 12, 9.5] }, losses: { am: [], ge: [] } }} />,
    );
    const ys = rightLabels(html);
    expect(ys).toHaveLength(2);
    expect(apart(ys, 14)).toBe(true);
    expect(html).toContain('Americans 9.5');
    expect(html).toContain('Germans 9.5');
  });

  it('luck: both end labels are readable', () => {
    const html = renderToStaticMarkup(
      <LuckChart sideName={sideName} data={{ labels: ['1A', '1G'], sides: { am: [3, 0], ge: [-2, 0] }, marks: { am: [], ge: [] } }} />,
    );
    expect(apart(rightLabels(html), 14)).toBe(true);
  });

  it('race: level finishes on a shared goal line keep all four labels apart', () => {
    const html = renderToStaticMarkup(
      <RaceChart sideName={sideName} data={{ kind: 'cvp', label: 'Casualty VP inflicted', labels: ['1A', '1G'], sides: { am: [2, 6], ge: [1, 6] }, goal: { am: 6, ge: 6 } }} />,
    );
    const ys = rightLabels(html);
    expect(ys).toHaveLength(4);
    expect(apart(ys, 14)).toBe(true);
  });
});
