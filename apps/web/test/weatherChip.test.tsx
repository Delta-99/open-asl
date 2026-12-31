import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Weather } from '@asl/rules';
import { WeatherChip } from '../src/hud/WeatherChip';

/** The weather chip at Night (ASLRB E1): a clear night sky is the moon, not the sun, and the label says Night. */
describe('the weather chip at Night', () => {
  const clear: Weather = { sky: 'clear', ground: 'normal', wind: { from: 'W', force: 'calm' } as Weather['wind'] };
  const html = (night?: boolean, w: Weather = clear) => renderToStaticMarkup(createElement(WeatherChip, { weather: w, windAngle: 0, night }));
  it('a clear sky by day is the sun', () => {
    expect(html()).not.toContain('data-icon="moon"');
    expect(html()).not.toContain('Night');
  });
  it('a clear sky at Night is the moon, and the label leads with Night', () => {
    expect(html(true)).toContain('data-icon="moon"');
    expect(html(true)).toMatch(/title="Weather: Night · /);
  });
  it('an overcast night keeps its cloud', () => {
    expect(html(true, { ...clear, sky: 'overcast' })).not.toContain('data-icon="moon"');
  });
});
