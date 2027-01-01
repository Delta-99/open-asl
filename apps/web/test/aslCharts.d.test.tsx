// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { RuleModule } from '@asl/engine';
import {
  aslAbruptElevationModule,
  aslBogDrmModule,
  esbDrm,
  esbMax,
  esbNationalityDrm,
} from '@asl/rules';
import { ChartsDialog } from '../src/panels/Charts';
import { VEHICLE_CARDS } from '../src/panels/aslCharts/d';
import type { AslCard, AslDrm, AslText } from '../src/panels/aslCharts/model';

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
const openVehicles = () => {
  act(() => root.render(createElement(ChartsDialog, { onClose: () => {}, fullAsl: true })));
  press('8');
};

const card = (title: AslText) =>
  VEHICLE_CARDS.find((c): c is AslCard => 'title' in c && c.title === title)!;
/** The `v` of the DRM row labelled `label` in `c`. */
const drmOf = (c: AslCard, label: AslText) =>
  c.blocks
    .flatMap((b) => ('drm' in b ? b.drm : []))
    .find((r): r is Exclude<AslDrm, { group: AslText }> => 'label' in r && r.label === label)?.v;
const num = (v: string | undefined) => Number((v ?? '').replace('−', '-'));

/** The `vehicle.bogDrm` contributions a module installs, as DRM added to 0 (the env is unused by the +1 lines). */
function bogLines(m: RuleModule): Record<string, number> {
  const out: Record<string, number> = {};
  const r = new Proxy({} as Record<string, unknown>, {
    get: (_t, name) =>
      name === 'contribute'
        ? (c: {
            id: string;
            query: string;
            apply: (v: number, ctx: unknown, env: unknown) => number;
          }) => {
            if (c.query === 'vehicle.bogDrm') out[c.id] = c.apply(0, {}, {});
          }
        : () => {},
  });
  m.install(r as never);
  return out;
}

describe('full ASL Vehicles charts (ASLRB Chapter D divider)', () => {
  it('draws the D2 MP costs, the D8.21 Bog Check DRM and the D3 phase/Motion modifiers', () => {
    openVehicles();
    const text = host.textContent ?? '';
    expect(text).toContain('Non-Terrain Vehicular MP Expenditures');
    expect(text).toContain('Per hexspine change in VCA in woods/building/rubble terrain');
    expect(text).toContain('Bog Check DRM');
    expect(text).toContain('Entry of stone building at half MP allotment');
    expect(text).toContain('Ordnance: NA if a 76-107mm Mortar');
    expect(text).toContain('AFV Phase/Motion Fire Modifiers');
    expect(text).toContain('Cannot fire any weapon');
    expect(text).toContain('Collateral Attack Table');
    expect(text).toContain('Vehicular MG');
    expect(text).toContain('Stun / Recall');
  });

  it('draws the Overrun Flowchart with its three Defensive Fire Options tables (ASLRB D7)', () => {
    openVehicles();
    const text = host.textContent ?? '';
    expect(text).toContain('Overrun Flowchart');
    expect(text).toContain('Defensive Fire Options');
    expect(text).toContain('After OVR (Reaction Fire)');
    expect(text).toContain('Vehicular Bounding First Fire Options');
    expect(text).toContain('3/8 FP');
    // Footnote o: the Original TH DR is an NMC vs the Gun's manning Infantry.
    expect(text).toContain('The Original TH DR acts as an NMC vs its manning Infantry');
  });

  it('the D3 MPh Non-Stopped row reads ¼ FP MG, ½ FP FT, Case C⁴, notes 1, 2, 3', () => {
    openVehicles();
    const row = [...host.querySelectorAll('tr')].find((tr) =>
      tr.textContent?.startsWith('MPh, Non-Stopped'),
    );
    expect([...row!.querySelectorAll('td')].map((c) => c.textContent)).toEqual([
      '¼ FP',
      '½ FP',
      'C⁴',
      '1, 2, 3',
    ]);
  });

  it('the D8.21 lines the engine adds (towing, Truck-type, ground, Deep Snow, Abrupt Elevation) equal the chart', () => {
    const bog = card('aslD.bog.title');
    const lines = { ...bogLines(aslBogDrmModule), ...bogLines(aslAbruptElevationModule) };
    expect(lines['asl.bog.towing']).toBe(num(drmOf(bog, 'aslD.bog.towing')));
    expect(lines['asl.bog.truck']).toBe(num(drmOf(bog, 'aslD.bog.truck')));
    expect(lines['asl.bog.ground']).toBe(num(drmOf(bog, 'aslD.bog.ground')));
    expect(lines['asl.bog.deepSnow']).toBe(num(drmOf(bog, 'aslD.bog.deepSnow')));
    expect(lines['asl.abrupt.bog']).toBe(num(drmOf(bog, 'aslD.bog.abrupt')));
  });

  it('the D2.5 ESB nationality DRM and MP limit equal the engine', () => {
    const esb = card('aslD.esb.title');
    const def = (nationality: string, name = '', extra: object = {}) =>
      ({ nationality, name, mp: 13, ...extra }) as never;
    expect(esbNationalityDrm(def('am'))).toBe(num(drmOf(esb, 'aslD.esb.us')));
    expect(esbNationalityDrm(def('xx', 'LT vz 38 (t)'))).toBe(num(drmOf(esb, 'aslD.esb.us')));
    expect(esbNationalityDrm(def('ru'))).toBe(num(drmOf(esb, 'aslD.esb.ru')));
    expect(esbNationalityDrm(def('ch'))).toBe(num(drmOf(esb, 'aslD.esb.ru')));
    expect(esbNationalityDrm(def('br'))).toBe(num(drmOf(esb, 'aslD.esb.br')));
    expect(esbNationalityDrm(def('ge'))).toBe(num(drmOf(esb, 'aslD.esb.br')));
    expect(esbNationalityDrm(def('fr'))).toBe(num(drmOf(esb, 'aslD.esb.fr')));
    expect(esbNationalityDrm(def('xx', 'M13/40 (i)'))).toBe(num(drmOf(esb, 'aslD.esb.fr')));
    // "MP gain must be ≤ ¼ MP allotment (FRD)"; a black allotment rounds the gain down, a red one up.
    expect(esbMax(def('ge'))).toBe(3);
    expect(esbDrm(def('am'), 1.5)).toBe(1);
    expect(esbDrm(def('am', '', { redMp: true }), 1.5)).toBe(2);
  });
});
