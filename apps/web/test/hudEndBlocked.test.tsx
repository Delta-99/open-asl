import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEMO_VEHICLES_SCENARIO } from '@asl/content';
import { Hud } from '../src/hud/Hud';

const noop = () => {};
const hud = (blocked: string | null) =>
  renderToStaticMarkup(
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
    />,
  );

describe('the End button in the top bar', () => {
  it('says under the greyed button why the phase cannot end, not only in its tooltip (a touch screen shows no tooltip)', () => {
    const why = 'PzKw VIE (L) is in Motion: it must expend MP, if only to stop (SK4 3.3.2)';
    const html = hud(why);
    expect(html).toMatch(/<button[^>]*class="end-btn[^"]*"[^>]*disabled=""/);
    expect(html).toContain(`<span class="end-blocked" role="status">${why}</span>`);
    expect(hud(null)).not.toContain('end-blocked');
  });
});
