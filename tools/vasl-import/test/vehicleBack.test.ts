import { describe, expect, it } from 'vitest';
import { parseSharedVehicle, parseVehicleInfo, parseVehicleSvg } from '../src/vehicles';

/**
 * The counter backs (`info` traits) of every vehicle the importer reads from VASL 6.7.3, as the module prints them.
 * Each note must be read or deliberately recognised: an unknown one is returned in `unknown` and stops the import.
 */
const BACKS: Record<string, string> = {
  'T-34 M43': 'CS 5,A4^2^/5^3^/6^4^/7^5',
  'T-34 M41': 'R,*,CS 5,A4^2^/5^3^/6^4',
  'PzKw VIE': 'CS 6,sD7,M7*,A6^2^/5^3^/4^4^,ML:9',
  'PzKw IVF2': 'CS 6,sD6,s8,A5^2^/4^3^,Sz',
  'PzKw IVH': 'CS 6,sD5,s8,A5^2^/4^3^/3^4^,Sz',
  'PSW 234/1': 'CS 5,MA:AA',
  'StuH 42': 'CS 4,sD7,s9,H9,MG:VCA only,Sz',
  'StuG IIIG (L)': 'CS 4,sN9,s8,A4^4^,MG:VCA only,Sz',
  'PzKw IIIN': 'CS 5,sD7,s9,H9,Sz',
  'Sherman III(a)': 'G,rCS 5,sD6,s8,WP6^J4+^,Red TH#s^<44^',
  'PzKw VIE (L)': 'CS 6,sN7^4^/8^5^,A4^4^,ML:9',
  'PzKw IVD': 'CS 5,sD7,s9,H6,AP7',
  'PzKw 35t': 'CS 4,sD5',
  'PzKw IIF': 'CS 3,sD7',
  'KV-2': 'CS 7,AP9,No IF,Pays NT TCA DRM',
  'BT-7 M37': 'R,,CS 3',
  'IS-2': 'CS 6,No IF',
  'T-34/85': 'CS 6,sD6*,A5^4^/6^5',
  'PzKw VG': 'CS 6,sN7^4^/8^5^,12:Stall',
  'PzKw VIB': 'CS 6,sN9,ML:9',
  'PzKw IVJ': 'CS 6,sN9,s8,A3^4^,Sz',
  'Mark VIB': 'CS 3,sD6,2 TK DR (1 12.7; 1 MG)',
  'JgdPz 38(t)': 'CS 4,HE7,A4^4',
  'M4A2(L)': 'G,rCS 6,sM8,s5,WP7',
  'M4A3': 'G,rCS 5,sM4^4+^,s5^J4+^,WP7^J4+^^',
  'M4A3E2': 'G,CS 6,sM8,s5,WP7',
  'PzKw IIA': 'CS 3,sD6',
  'M5A1': 'G,CS 4,C7',
  'PzKw IIIG': 'CS 5,sD7,A4^1',
  'KV-1 M41': 'CS 6,A4^2^/5^3',
  'StuG IIIG': 'CS 4,sD7,s8,A6^2^/5^3^/4^4^,MG:VCA only,Sz',
  'PSW 234/2': 'CS 4,sD7,A5^3^/4^4',
  'Cromwell IV': 'CS 5,sM8,sD7,s8,WP6',
  'Sherman IIA(a)': 'G,CS 6,sM8,s5^5^,A4^4^/5^5',
  'Daimler AC': 'CS 3,sD6',
  'Type 97B CHI-HA': 'CS 4,sD5',
  'Type 89B CHI-RO': 'R,,CS 4,RMG: 8:00 from MA',
  'Type 95 HA-GO': 'R,*,CS 3,sD5^4+^,RMG: 4:00 from MA',
  'M8 AC': 'CS 4,sP5,C7,REVx4',
  'Opel 6700': 'cs 6',
  'SPW 251/1': 'CS 5',
  'SPW 251/sMG': 'CS 5,CMG:VCA only,AAMG:NA VCA',
  'SPW 250/1': 'CS 4',
  'SPW 251/10': 'CS 4,A4^1^/5^2^/4^3^/3^4^,MG:NA VCA,ATR; PSK 9/43+',
  'M3 ht': 'CS 5,MA:MMG',
  'M3A1 ht': 'CS 5,4MA[red]&2[/red],MA:12.7,BAZ',
  'Carrier A': 'CS 3,sD5^4+^,Always CE',
  'Carrier B': 'CS 3,sD5^4^,Always CE,[12]TH+',
  'Carrier C': 'CS 3,sD5^4+^,Always CE,MA:Rmvl NA,PIAT^J3+',
  'Carrier 3-in MTR': 'rCS 4,Always CE,Inf Crew,dm 76* MTR',
  'M4 DD': 'G,rCS 6,sM5,s5,WP7',
  'DUKW': 'cs 7,(un)load x2',
  'LVT4': 'CS 7,6MA&4&4,MA:12.7',
  'NKL-26': 'CS 2, Stun=Recall CE/FP NA, RVCA & Aerial NA',
  'RF-8-GAZ-98': 'CS 3, R/S VCA & Aerial NA',
  'Wagon': 'cs 3,Wrk Chk dr6=Elim',
  'Sledge': 'cs 4,Wrk Chk dr6=Elim',
  'Jeep': 'cs 2',
  // The free classic scenarios' vehicles.
  'PzKw IVE': 'CS 6,sD7,s9,H6,AP7',
  'StuG IIIB': 'CS 4,sD7,s9,H6,AP7',
  'NAG 4500': 'cs 7',
  'Kfz 1 MG': 'CS 2',
  'T-34 M40': 'R,,CS 5',
  'T-43': 'R,*,CS 5,A4^2^/5^3^/6^4',
  'T-70': 'R,*,CS 2,A4^2^/5^3^/6^4^/7^5',
  'SU-122': 'CS 5,s8,H9,No IF',
  'SU-152': 'CS 6,No IF',
  'M7 HMC': 'CS 7,s7,WP8,H7,C7^P^',
  'M16': 'CS 4,4 TK DR,MA:AA,VCA <=level NA,MA:Rmvl NA,CE:+1SRT',
};

describe('The counter back is read whole (ASLRB Chapter H on the counter)', () => {
  it('recognises every note on every imported vehicle\'s back', () => {
    for (const [name, info] of Object.entries(BACKS)) expect(parseVehicleInfo(info).unknown, name).toEqual([]);
  });

  it('returns a note it does not know, so the import stops on it', () => {
    expect(parseVehicleInfo('CS 5,Hover NA').unknown).toEqual(['Hover NA']);
  });

  it('reads Gyrostabilizer (D11.1), Schuerzen (D11.21) and Radioless (D14.1), and leaves them off a back without them', () => {
    expect(parseVehicleInfo(BACKS['M4A3']!).back).toMatchObject({ gyro: true });
    expect(parseVehicleInfo(BACKS['PzKw IVH']!).back).toMatchObject({ schuerzen: true });
    expect(parseVehicleInfo(BACKS['T-34 M41']!).back).toMatchObject({ radioless: true, radiolessNote: true });
    expect(parseVehicleInfo(BACKS['BT-7 M37']!).back).toEqual({ radioless: true });
    expect(parseVehicleInfo(BACKS['T-34 M43']!).back).toEqual({});
  });

  it('reads the Tiger\'s mine dischargers and crew Morale apart from its smoke dispenser (German Vehicle Notes 30, K)', () => {
    const t = parseVehicleInfo(BACKS['PzKw VIE']!);
    expect(t.smoke).toEqual([{ kind: 'sD', n: 7 }]);
    expect(t.back).toMatchObject({ mineDischargers: 7, crewMoralePrinted: 9 });
  });

  it('dates an sN "#⁴" from July 1944 (D13.34 "7-12/44"); other dispensers keep the whole year (Chapter H Listing key)', () => {
    for (const name of ['PzKw VIE (L)', 'PzKw VG']) {
      expect(parseVehicleInfo(BACKS[name]!).smoke, name).toEqual([{ kind: 'sN', n: 7, steps: [{ n: 7, from: { year: 1944, month: 7 } }, { n: 8, from: { year: 1945 } }] }]);
    }
    expect(parseVehicleInfo(BACKS['M4A3']!).smoke).toEqual([{ kind: 'sM', n: 4, steps: [{ n: 4, from: { year: 1944 } }] }]);
  });

  it('reads the Chapter D movement and crew notes', () => {
    expect(parseVehicleInfo(BACKS['PzKw VG']!).back).toEqual({ stallOn12: true });
    expect(parseVehicleInfo(BACKS['M8 AC']!).back).toEqual({ reverseCost: 4 });
    expect(parseVehicleInfo(BACKS['Carrier 3-in MTR']!).back).toEqual({ alwaysCe: true, infantryCrew: true, maDismantled: true, carriedSw: [{ kind: 'MTR76' }] });
    expect(parseVehicleInfo(BACKS['DUKW']!).back).toEqual({ loadCostX2: true });
    expect(parseVehicleInfo(BACKS['Wagon']!).back).toEqual({ wreckCheck: 6 });
    expect(parseVehicleInfo('CS 4,CE:+3F').back).toEqual({ ceFrontDrm: 3 });
    expect(parseVehicleInfo(BACKS['SPW 251/sMG']!).back).toEqual({ aamgNotVca: true });
    expect(parseVehicleInfo(BACKS['KV-2']!).back).toEqual({ paysNtTcaDrm: true });
    expect(parseVehicleInfo(BACKS['Sherman III(a)']!).back).toEqual({ gyro: true, redThBefore: 1944 });
  });

  it('reads the SW a vehicle carries, with its first date', () => {
    expect(parseVehicleInfo(BACKS['SPW 251/10']!).back.carriedSw).toEqual([{ kind: 'ATR' }, { kind: 'PSK', from: { year: 1943, month: 9 } }]);
    expect(parseVehicleInfo(BACKS['Carrier C']!).back.carriedSw).toEqual([{ kind: 'PIAT', from: { year: 1943, month: 6 } }]);
    expect(parseVehicleInfo(BACKS['M3A1 ht']!).back.carriedSw).toEqual([{ kind: 'BAZ' }]);
  });

  it('keeps the notes no field models yet as they are printed', () => {
    expect(parseVehicleInfo(BACKS['LVT4']!).back.counterNotes).toEqual(['6MA&4&4']);
    expect(parseVehicleInfo(BACKS['NKL-26']!).back.counterNotes).toEqual(['Stun=Recall CE/FP NA', 'RVCA & Aerial NA']);
  });

  it('reads the M16 MGMC\'s notes into fields (U.S. Vehicle Notes 38, V)', () => {
    // Four To Kill DR, no MA/CMG fire within the VCA at the same or a lower level, +1 CE DRM through the turret's side/rear
    // Target Facing.
    expect(parseVehicleInfo(BACKS['M16']!).back).toEqual({ maNotRemovable: true, tkDrCount: 4, vcaLevelNa: true, ceTurretSideRearDrm: 1 });
  });

  it('reads a radioless back with no qualifying Vehicle Note ("R,,": the T-34 M40, D14.1) apart from one with ("R,*")', () => {
    expect(parseVehicleInfo(BACKS['T-34 M40']!).back).toEqual({ radioless: true });
    expect(parseVehicleInfo(BACKS['T-43']!).back).toEqual({ radioless: true, radiolessNote: true });
  });

  it('keeps a PTO-only canister to the PTO ("C7^P^", U.S. Multi-Applicable Vehicle Note C)', () => {
    expect(parseVehicleInfo(BACKS['M7 HMC']!).specialAmmo.find((a) => a.kind === 'CANISTER')).toEqual({ kind: 'CANISTER', steps: [{ n: 7 }], theater: 'PTO' });
  });
});

/** A minimal counter front in VASL's block layout. */
const front = (blocks: Record<string, string>) =>
  `<svg>${Object.entries(blocks)
    .map(([c, inner]) => `<!-- ${c} --><svg>${inner}</svg>`)
    .join('')}</svg>`;
const txt = (t: string) => `<text><tspan style="fill:black">${t}</tspan></text>`;

describe('Counter-front values for Chapter D', () => {
  it('keeps the sign of a negative T# (the SdKfz 7\'s "T-4", C10.1) and drops a T#\'s date superscript', () => {
    const base = { 'Front Armor': '<text>★</text>', 'Side/Rear Armor': '<text>★</text>', Movement: '<circle/><rect/><text>17</text>' };
    expect(parseVehicleSvg(front({ ...base, 'Towing #': txt('T-4') }), 'cs 6')).toMatchObject({ tow: -4 });
    expect(parseVehicleSvg(front({ ...base, 'Towing #': '<text><tspan>T10<tspan baseline-shift="super">4+</tspan></tspan></text>' }), 'cs 6')).toMatchObject({ tow: 10 });
  });

  it('tells a hull Rear MG ("R#" after the BMG FP, D1.81) from a turret one (after the CMG FP, D1.82); reads an AAMG\'s "MG:VCA only" (D1.83)', () => {
    const base = { 'Front Armor': txt('6'), 'Side/Rear Armor': txt('3'), Movement: '<circle/><rect/><text>14</text>' };
    const mg = (t: string) => front({ ...base, 'Machine guns': `<text><tspan>${t}</tspan></text>` });
    expect(parseVehicleSvg(mg('2R1/4'), 'CS 6')).toMatchObject({ mg: { bmg: 2, cmg: 4, rmg: 1 }, rmgMount: 'hull' });
    expect(parseVehicleSvg(mg('2/4R2'), 'CS 6')).toMatchObject({ mg: { bmg: 2, cmg: 4, rmg: 2 }, rmgMount: 'turret' });
    expect(parseVehicleSvg(mg('2/-R2'), 'CS 4')).toMatchObject({ mg: { bmg: 2, rmg: 2 }, rmgMount: 'turret' });
    expect(parseVehicleSvg(mg('2/4'), 'CS 6').rmgMount).toBeUndefined();
    // The StuG IIIG's only MG is its AAMG ("-/-/2"): "MG:VCA only" restricts that AAMG; with a CMG it is the CMG's.
    expect(parseVehicleSvg(mg('-/-/2'), BACKS['StuG IIIG']!)).toMatchObject({ mg: { aamg: 2 }, aamgVcaOnly: true });
    expect(parseVehicleSvg(mg('-/-/2'), BACKS['StuG IIIG']!).cmgVcaOnly).toBeUndefined();
    expect(parseVehicleSvg(mg('2/4'), 'CS 6,MG:VCA only')).toMatchObject({ cmgVcaOnly: true });
    expect(parseVehicleSvg(mg('2/4'), 'CS 6,MG:VCA only').aamgVcaOnly).toBeUndefined();
  });

  it('reads the amphibious MP superscript (D1.1, D16.2), a note mark beside an AF, and the Vehicle Note number without VASL\'s letter', () => {
    const lvt = front({
      'Front Armor': txt('1'),
      'Side/Rear Armor': '<text><tspan style="fill:black"><tspan><tspan>&#x273D;</tspan></tspan>0</tspan></text>',
      Movement: '<rect/><text style="fill:#e10000">12<tspan baseline-shift="super">3</tspan></text>',
    });
    const d = parseVehicleSvg(lvt + 'Note #:\t\t51a', 'CS 7');
    expect(parseVehicleSvg(lvt + 'Note #:\t\t47.2', 'CS 7')).toMatchObject({ note: '47.2' });
    expect(d).toMatchObject({ mp: 12, waterMp: 3, redMp: true, note: 51, af: { hull: { front: 1, side: 0 } } });
  });

  it('reads an ordnance SA above the MA ("B75", D1.34), a ROF and B# with a note mark, the "G^37&75^" Gyrostabilizer, and an MA FT ("TF30", X11: D1.3, D1.8)', () => {
    const base = { 'Front Armor': txt('8'), 'Side/Rear Armor': txt('4'), Movement: '<rect/><text>13</text>' };
    const sup = '<tspan baseline-shift="super">&#x273D;</tspan>';
    const m3 = front({ ...base, 'MA, text position': '<text>37LL</text>', 'SA, text position': '<text>B75</text>', Malfunction: `<text><tspan>B11${sup}</tspan></text>`, ROF: `<text><tspan>1${sup}</tspan></text>` });
    expect(parseVehicleSvg(m3, 'G^37&75^,CS 7')).toMatchObject({ ma: { caliber: 37, barrel: 'LL', rof: 1, b: 11 }, saGun: { mount: 'B', type: 'AT', caliber: 75, ammo: { he: true, ap: true } }, gyro: true });
    expect(parseVehicleInfo('G^37&75^,CS 7').unknown).toEqual([]);
    const fl = front({ ...base, 'MA, text position': '<text style="fill:#e10000">TF30</text>', Malfunction: '<text><tspan>X11</tspan></text>' });
    const d = parseVehicleSvg(fl, 'CS 3,sD7');
    expect(d).toMatchObject({ ft: { mount: 'T', fp: 30, range: 1, x: 11, ma: true } });
    expect(d?.ma).toBeUndefined();
    expect(d?.saGun).toBeUndefined();
  });

  it('reads ★ and ★T beneath the Side/Rear AF as partially armored (D1.22); an AFV with a Rear AF is not', () => {
    const afv = (rear: string) => front({ 'Front Armor': txt('3'), 'Side/Rear Armor': txt('2'), 'Rear Armor': txt(rear), Movement: '<rect/><text>13</text>' });
    expect(parseVehicleSvg(afv('★T'), '')).toMatchObject({ partiallyArmored: 'turretRear' });
    expect(parseVehicleSvg(afv('★'), '')).toMatchObject({ partiallyArmored: 'rear' });
    expect(parseVehicleSvg(afv('1'), '')?.partiallyArmored).toBeUndefined();
  });

  it('reads a wagon (D12.1) and a motorcycle counter (D15.1, D15.4, D15.5)', () => {
    const wagon = front({ 'PP #': txt('15PP'), 'Towing #': txt('T6'), 'Front Armor': '<text>★</text>', 'Side/Rear Armor': '<text>★</text>', Movement: '<text>8</text>' });
    expect(parseSharedVehicle(wagon, 'cs 3,Wrk Chk dr6=Elim', 'wagon')).toMatchObject({ vehicleClass: 'wagon', unarmored: true, mp: 8, pp: 15, tow: 6, cs: 3, csPassengersOnly: true, wreckCheck: 6 });
    const cycle = front({ 'PP #': txt('0PP'), Movement: '<text>28</text>', 'Motorcycle size': '<text>-1</text>', 'Motorcycle Manhandling': '<text><tspan>M</tspan><tspan>10</tspan></text>' });
    const c = parseSharedVehicle(cycle, '', 'cycle', 3);
    expect(c).toMatchObject({ vehicleClass: 'MC', mp: 28, motorcycle: { size: 3, sidecar: false, m: 10, targetDrm: -1 } });
    expect(c?.pp).toBeUndefined();
    // Each moves by its own Terrain Chart column (D12.1 Horse Drawn, D15.1 Motorcycle); a sledge is a wagon for Snow (D12.5).
    expect(c).toMatchObject({ tracked: false, movementType: 'motorcycle' });
    expect(parseSharedVehicle(wagon, 'cs 3,Wrk Chk dr6=Elim', 'wagon')).toMatchObject({ tracked: false, movementType: 'horseDrawn' });
    expect(parseSharedVehicle(wagon, 'cs 3,Wrk Chk dr6=Elim', 'wagon')?.sledge).toBeUndefined();
    expect(parseSharedVehicle(wagon, 'cs 4,Wrk Chk dr6=Elim', 'sledge')).toMatchObject({ movementType: 'horseDrawn', sledge: true });
  });

  it('reads the white ski bar behind an Aerosan\'s MP as its own movement type, not Fully Tracked (D17.1); the oval stays tracked', () => {
    const base = { 'Front Armor': txt('0'), 'Side/Rear Armor': txt('0') };
    const nkl = front({ ...base, Movement: '<rect x="7.00" y="50%" width="19.00" height="3.00" ry="0.00"></rect><text>30</text>' });
    expect(parseVehicleSvg(nkl, BACKS['NKL-26']!)).toMatchObject({ mp: 30, tracked: false, movementType: 'aerosan' });
    const tank = front({ ...base, Movement: '<rect x="6.00" width="21.00" height="12.00" y="0.00" ry="6.00"></rect><text>13</text>' });
    expect(parseVehicleSvg(tank, '')).toMatchObject({ tracked: true });
    expect(parseVehicleSvg(tank, '')?.movementType).toBeUndefined();
    const truck = front({ ...base, Movement: '<circle cx="20.00" r="6.00"></circle><circle cx="8.00" r="6.00"></circle><text>37</text>' });
    expect(parseVehicleSvg(truck, BACKS['Jeep']!)).toMatchObject({ tracked: false, movementType: 'truck', mp: 37, cs: 2 });
  });
  it('reads a trailer\'s AF (C10.41), a FT printed in the SA position and an MP with its asterisk inline (British Notes 35, 38)', () => {
    expect(parseVehicleInfo('CS 7,sM8,sD7,s8,WP6,Trailer AF:6').back.trailerAf).toBe(6);
    expect(parseVehicleInfo('CS 7,sM8,sD7,s8,WP6,*MAVN:CC ')).toMatchObject({ unknown: [], back: { counterNotes: ['*MAVN:CC'] } });
    const croc = front({ 'Front Armor': txt('14'), 'Side/Rear Armor': txt('11'), Movement: '<rect/><text>7</text>', SA: '<text>BF36</text><line/> <!-- underline -->', 'Malfunction': '<text><tspan>X12</tspan></text>' });
    expect(parseVehicleSvg(croc, '')).toMatchObject({ ft: { mount: 'B', fp: 36, range: 2, x: 12 } });
    expect(parseVehicleSvg(croc, '')?.ft?.ma).toBeUndefined();
    const vii = front({ 'Front Armor': txt('14'), 'Side/Rear Armor': txt('11'), Movement: '<rect/><text style="fill:black">&#x002A;8</text>' });
    expect(parseVehicleSvg(vii, '')?.mp).toBe(8);
  });
});
