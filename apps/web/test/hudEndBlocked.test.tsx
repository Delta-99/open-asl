// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEMO_VEHICLES_SCENARIO } from '@asl/content';
import { Hud } from '../src/hud/Hud';

const noop = () => {};
const hudEl = (blocked: string | null) => (
    <Hud
      scenario={DEMO_VEHICLES_SCENARIO}
      phases={['RPh', 'PFPh', 'MPh', 'DFPh', 'AFPh', 'RtPh', 'APh', 'CCPh']}
      phase="MPh"
      turn={3}
      attacker="ge"
      sideName={(s) => s}
      tally={{}}
      onTally={noop}
      weather={{ sky: 'clear', ground: 'normal', wind: { force: 'calm' } } as never}
      windAngle={0}
      fx="full"
      onFx={noop}
      onRotate={noop}
      onSettings={noop}
      onShortcuts={noop}
      onCharts={noop}
      onBriefing={noop}
      diceLog={false}
      onToggleDiceLog={noop}
      unitsHidden={false}
      onToggleUnits={noop}
      markersHidden={false}
      onToggleMarkers={noop}
      objectivesHidden={false}
      onToggleObjectives={noop}
      controlMarkersHidden={false}
      onToggleControlMarkers={noop}
      endPhase={{ label: 'End MPh', blocked, onClick: noop }}
    />
);
const hud = (blocked: string | null) => renderToStaticMarkup(hudEl(blocked));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });

describe('the End button in the top bar', () => {
  it('says under the greyed button why the phase cannot end, not only in its tooltip (a touch screen shows no tooltip)', () => {
    const why = 'PzKw VIE (L) is in Motion: it must expend MP, if only to stop (SK4 3.3.2)';
    const html = hud(why);
    expect(html).toMatch(/<button[^>]*class="end-btn[^"]*"[^>]*disabled=""/);
    expect(html).toContain(`<span class="end-blocked" role="status" aria-hidden="false">${why}</span>`);
    expect(hud(null)).not.toContain('end-blocked');
  });

  it('the reason fades after a few seconds, so it never covers the tool buttons below for a whole setup; a tap brings it back', async () => {
    vi.useFakeTimers();
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    const why = 'Place every unit before confirming';
    await act(async () => root.render(hudEl(why)));
    const caption = () => host.querySelector('.end-blocked')!;
    expect(caption().classList.contains('faded')).toBe(false);
    await act(async () => { vi.advanceTimersByTime(4100); });
    expect(caption().classList.contains('faded')).toBe(true);
    expect(caption().textContent).toBe(why);
    await act(async () => { host.querySelector('.end-wrap')!.dispatchEvent(new Event('pointerdown', { bubbles: true })); });
    expect(caption().classList.contains('faded')).toBe(false);
    await act(async () => { vi.advanceTimersByTime(4100); });
    expect(caption().classList.contains('faded')).toBe(true);
    // A new reason shows again.
    await act(async () => root.render(hudEl('Place 2 more units')));
    expect(caption().classList.contains('faded')).toBe(false);
    await act(async () => root.unmount());
  });
});
