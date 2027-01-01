/**
 * Vehicle counters (SK4 1.2.7, 7.0) from the VASL module. A vehicle piece is a PieceSlot marked
 * `vehicleType` whose art is `images/<nat>/veh/<img>.svg`; VASL labels every block of the counter
 * SVG with a comment (`<!-- Front Armor -->`, `<!-- Movement -->`…), which is what is parsed here.
 * The piece's `info` trait carries the counter back: Crew Survival, smoke dispensers, Special Ammo.
 */
import type { GunType, SpecialAmmoDef, TurretType, VehicleDef } from '@asl/rules';
import { parseDate, parseGunInfo } from './counters';

export interface VehicleSlot {
  /** VASL piece name ("T-34 M43"). */
  name: string;
  /** Nationality directory ("ru"). */
  nat: string;
  /** Front image name under images/<nat>/veh/ ("T34M43"). */
  image: string;
  /** The wreck piece's image name ("T34M43b", "pzivf2b"), if the piece has a Wreck replacement. */
  wreck?: string;
  /** The wreck art's nationality directory when it is not `nat` (the Russian Sherman III(a) wrecks to British art). */
  wreckNat?: string;
  /**
   * Open-Topped (SK4 7.13, ASLRB D1.4): VASL gives such a piece an OT prototype (`amOTtur`, `geOTnt`, `brOTntCAR`); the
   * counter art carries no mark of it.
   */
  openTopped?: boolean;
  info: string;
}

const decodeXml = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/**
 * The vehicle pieces named in `names` (VASL palette names), with their art and notes. A name may end in
 * "@<nat>" to pick the piece whose art is under that nationality's directory, where one palette name is
 * used by several nationalities ("Sherman III(a)@ru": British and Russian Lend-Lease pieces share it).
 */
export function vehicleSlots(buildFile: string, names: string[]): VehicleSlot[] {
  const slots = new Map<string, string[]>();
  const re = /<VASSAL\.build\.widget\.PieceSlot\b[^>]*entryName="([^"]*)"[^>]*>([\s\S]*?)<\/VASSAL\.build\.widget\.PieceSlot>/g;
  for (const m of buildFile.matchAll(re)) {
    const name = decodeXml(m[1]!);
    slots.set(name, [...(slots.get(name) ?? []), decodeXml(m[2]!)]);
  }
  // "ruNKL-26": an Aerosan's image name has a hyphen.
  const imageOf = (body: string) => /piece;K;D;([a-z]{2})\\*\/veh\\*\/([A-Za-z0-9_-]+)\.svg/.exec(body);
  const out: VehicleSlot[] = [];
  for (const spec of names) {
    const [name, wantNat] = spec.split('@') as [string, string | undefined];
    const body = slots.get(name)?.find((b) => !wantNat || imageOf(b)?.[1] === wantNat);
    if (!body) continue;
    const img = imageOf(body);
    if (!img || !/mark;vehicleType/.test(body)) continue;
    const info = (/info;([^\t]*)/.exec(body)?.[1] ?? '').replace(/\\+$/, '').replace(/\\\//g, '/');
    // The wreck is its own piece (`replace;Wreck;…PieceSlot:<name> Wreck`), usually `<img>b.gif`.
    const wreckName = /PieceSlot:((?:\\.|[^;\\])+? Wreck\d?);/.exec(body)?.[1]?.replace(/\\+\//g, '/');
    const wreckBody = wreckName ? slots.get(wreckName)?.[0] : undefined;
    const wreck = wreckBody ? /piece;K;D;([a-z]{2})\\*\/veh\\*\/([A-Za-z0-9_]+)(?:\.gif)?;/.exec(wreckBody) : undefined;
    out.push({
      name,
      nat: img[1]!,
      image: img[2]!,
      ...(wreck ? { wreck: wreck[2]! } : {}),
      ...(wreck && wreck[1] !== img[1] ? { wreckNat: wreck[1]! } : {}),
      ...(/prototype;[a-z]{2}OT(?:tur|nt)/.test(body) ? { openTopped: true } : {}),
      info,
    });
  }
  return out;
}

/**
 * The `info` trait (the counter back) of a shared-art piece (`images/sh/<image>.svg`), from the first PieceSlot of that
 * name drawing that image or, as most nationalities' slots do, reaching it through a prototype (the first slot of the name).
 */
export function sharedSlotInfo(buildFile: string, name: string, image: string): string {
  const re = new RegExp(`<VASSAL\\.build\\.widget\\.PieceSlot\\b[^>]*entryName="${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>([\\s\\S]*?)<\\/VASSAL\\.build\\.widget\\.PieceSlot>`, 'g');
  const bodies = [...buildFile.matchAll(re)].map((m) => decodeXml(m[1]!));
  const body = bodies.find((b) => b.includes(`sh\\/${image}.svg`) || b.includes(`sh/${image}.svg`)) ?? bodies[0] ?? '';
  return (/info;([^\t]*)/.exec(body)?.[1] ?? '').replace(/\\+$/, '').replace(/\\\//g, '/');
}

/** The `VehicleDef` fields the counter back gives the Chapter D rules (`CounterBackNotes`, and the front's Chapter D values). */
export const CHAPTER_D_FIELDS = [
  'gyro', 'schuerzen', 'radioless', 'radiolessNote', 'mineDischargers', 'crewMoralePrinted', 'stallOn12', 'reverseCost', 'aamgNotVca', 'aamgVcaOnly', 'rmgMount',
  'paysNtTcaDrm', 'twoTkDr', 'tkDrCount', 'vcaLevelNa', 'ceTurretSideRearDrm', 'ceFrontDrm', 'alwaysCe', 'infantryCrew', 'maNotRemovable', 'maDismantled', 'carriedSw', 'loadCostX2',
  'wreckCheck', 'redThBefore', 'counterNotes', 'waterMp', 'partiallyArmored', 'saGun', 'ft', 'trailerAf',
] as const;

/** The inner SVG that follows a block comment (`<!-- Front Armor -->` up to its `</svg>`). */
const block = (svg: string, comment: string) => {
  const i = svg.indexOf(`<!-- ${comment}`);
  if (i < 0) return '';
  const j = svg.indexOf('</svg>', i);
  return j < 0 ? svg.slice(i) : svg.slice(i, j);
};
const visible = (tag: string) => !/display:\s*none/.test(tag) && !/stroke-opacity:\s*0[;"]/.test(tag);
const texts = (s: string) => [...s.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, '').replace(/&#x002A;|✽|&#x273D;/g, '*').trim()).filter(Boolean);
const isRed = (style: string) => /fill:\s*(#e10000|#ff0000|#f00|red)\b/i.test(style);

/**
 * The block without the "✽" note marks VASL prints in a superscript tspan of their own (the LVT4's "✽0" side AF and
 * "39PP✽": its Vehicle Note qualifies the value), and the tspans they leave empty.
 */
const withoutNoteMarks = (b: string) => {
  let out = b.replace(/<tspan[^>]*>\s*(?:&#x273D;|✽)\s*<\/tspan>/g, '');
  for (let prev = ''; prev !== out; ) {
    prev = out;
    out = out.replace(/<tspan[^>]*>\s*<\/tspan>/g, '');
  }
  return out;
};

/** SK4 7.1: the Armor Factor ladder a circled (inferior) or squared (superior) turret value steps along. */
export const AF_LADDER = [0, 1, 2, 3, 4, 6, 8, 11, 14, 18, 26];
const stepAf = (af: number, by: number) => {
  const i = AF_LADDER.indexOf(af);
  if (i < 0) return af;
  return AF_LADDER[Math.max(0, Math.min(AF_LADDER.length - 1, i + by))]!;
};

/** One armor block: the printed number, its colour (red = large target), a white dot (small), and the turret mark. */
function armorBlock(svg: string, comment: string): { af: number; red: boolean; dot: boolean; turret: 'inferior' | 'superior' | null } | null {
  const b = withoutNoteMarks(block(svg, comment));
  const t = /<text\b[^>]*>(?:<tspan([^>]*)>)?\s*(\d+)\s*(?:<\/tspan>)?<\/text>/.exec(b);
  if (!t) return null;
  const style = (t[1] ?? '') + (/<text\b([^>]*)>/.exec(b)?.[1] ?? '');
  const dot = /<circle[^>]*style="[^"]*fill:\s*white/i.test(b);
  const inferior = /<circle([^>]*)>\s*(?:<\/circle>)?\s*<!-- Inferior Turret Armor/.exec(b);
  const superior = /<rect([^>]*)\/?>\s*(?:<\/rect>)?\s*<!-- Superior Turret Armor/.exec(b);
  return {
    af: Number(t[2]),
    red: isRed(style),
    dot,
    turret: inferior && visible(inferior[1]!) ? 'inferior' : superior && visible(superior[1]!) ? 'superior' : null,
  };
}

type Dispenser = NonNullable<VehicleDef['smoke']>[number];

/**
 * The counter back's notes the Chapter D rules read (ASLRB Chapter H on the counter): each maps to a `VehicleDef` field of
 * the same meaning; `counterNotes` keeps those recognised that no field models yet.
 */
export type CounterBackNotes = Pick<
  VehicleDef,
  | 'gyro' | 'schuerzen' | 'radioless' | 'radiolessNote' | 'mineDischargers' | 'crewMoralePrinted' | 'stallOn12' | 'reverseCost'
  | 'aamgNotVca' | 'paysNtTcaDrm' | 'twoTkDr' | 'tkDrCount' | 'vcaLevelNa' | 'ceTurretSideRearDrm' | 'ceFrontDrm' | 'alwaysCe' | 'infantryCrew' | 'maNotRemovable' | 'maDismantled'
  | 'carriedSw' | 'loadCostX2' | 'wreckCheck' | 'redThBefore' | 'counterNotes' | 'trailerAf'
>;

/** The SW a counter back says the vehicle carries: "ATR; PSK 9/43+" (an ATR, a Panzerschreck from 9/43), "BAZ", "PIAT^J3+". */
function carriedSw(tok: string): NonNullable<VehicleDef['carriedSw']> | null {
  const out: NonNullable<VehicleDef['carriedSw']> = [];
  for (const part of tok.split(';')) {
    const m = /^(ATR|PSK|BAZ|PIAT)(?:\s+(\d{1,2})\/(\d{2})\+|\^([A-Z]?\d)\+\^?)?$/.exec(part.trim());
    if (!m) return null;
    const from = m[2] ? { year: 1900 + Number(m[3]), month: Number(m[2]) } : m[4] ? parseDate(m[4]).from : undefined;
    out.push({ kind: m[1]!, ...(from ? { from } : {}) });
  }
  return out;
}

/** A Gun-piece note `parseGunInfo` reads or deliberately leaves alone ("No IF 45L" limits a secondary armament or a period). */
const gunInfoToken = (tok: string) =>
  /^no IF\b/i.test(tok) || /^(NM|RFNM|LF|h-d|horse.drawn|Tow NA)$/i.test(tok) || /^IR(?:\^[^^]*\^?)?$/.test(tok) || /^(WP|HE|AP|s|H|A|D|C)(\d+)(?:\[\d+\])?((?:\^[^/^]*\^?)?(?:\/\d+\^[^/^]*\^?)*)\^?$/.test(tok);

/** An sN dated 1944 with no month is there from July 1944 (ASLRB D13.34 "7-12/44"). */
const sNJuly = (kind: Dispenser['kind'], d: ReturnType<typeof parseDate>): ReturnType<typeof parseDate> =>
  kind === 'sN' && d.from?.year === 1944 && d.from.month === undefined ? { ...d, from: { year: 1944, month: 7 } } : d;

/**
 * The counter back's notes: Crew Survival, smoke dispensers, Special Ammo, limited ammunition, and the Chapter D notes
 * (`CounterBackNotes`). A dispenser may carry a superscripted date, as Special Ammo does: "sD5^4+^" is sD5 from 1944 (SK4
 * Japanese Vehicle Notes: "sD becomes available in 1944—as signified by the superscript '4+'"), "sN7^4^/8^5^" sN7 from July
 * 1944 and sN8 from 1945: an sN's "#⁴" is for "a scenario set in 7-12/44 (inclusive)" (ASLRB D13.34; SK4's Close Combat
 * sidebar: "Beginning in July 1944, certain German AFV are equipped with [the Nahverteidigungswaffe]"); other dispensers'
 * year superscripts keep the whole year (Chapter H Listing key). A note no rule here recognises is returned in `unknown`: the importer fails on it, so nothing printed on
 * a counter is dropped unread.
 */
export function parseVehicleInfo(info: string): { cs?: number; csRed?: boolean; csPassengersOnly?: boolean; smoke: Dispenser[]; specialAmmo: SpecialAmmoDef[]; noIntensive: boolean; back: CounterBackNotes; unknown: string[] } {
  const smoke: Dispenser[] = [];
  let cs: number | undefined;
  let csRed = false;
  let csPassengersOnly = false;
  const rest: string[] = [];
  const back: CounterBackNotes = {};
  const unknown: string[] = [];
  const note = (tok: string) => (back.counterNotes = [...(back.counterNotes ?? []), tok]);
  const toks = info.split(',').map((t) => t.trim());
  for (const [i, tok] of toks.entries()) {
    if (!tok) continue;
    // "CS 5"; "rCS 5" a red CS# (ASLRB D5.7 Brew Ups); "cs 3" lower case, for Passengers/Riders only (D5.6).
    const c = /^(r?)(CS|cs)\s*(\d+)$/.exec(tok);
    if (c) {
      cs = Number(c[3]);
      csRed = c[1] === 'r';
      csPassengersOnly = c[2] === 'cs';
      continue;
    }
    const d = /^s([DMPN])(\d+)\*?((?:\^[^/^]*\^?)?(?:\/\d+\^[^/^]*\^?)*)$/.exec(tok);
    if (d) {
      const kind = `s${d[1]}` as Dispenser['kind'];
      const rest = d[3]!;
      if (!rest) {
        smoke.push({ kind, n: Number(d[2]) });
        continue;
      }
      // "^4^/8^5^": the first number's date, then further "/n^date^" steps (the closing "^" is sometimes missing).
      const first = /^\^([^/^]*)\^?/.exec(rest);
      const d0 = first ? sNJuly(kind, parseDate(first[1]!)) : {};
      const steps: NonNullable<Dispenser['steps']> = [{ n: Number(d[2]), ...(d0.from ? { from: d0.from } : {}) }];
      for (const s of rest.matchAll(/\/(\d+)\^([^/^]*)\^?/g)) {
        const ds = sNJuly(kind, parseDate(s[2]!));
        steps.push({ n: Number(s[1]), ...(ds.from ? { from: ds.from } : {}) });
      }
      smoke.push({ kind, n: Number(d[2]), ...(steps.some((s) => s.from) ? { steps } : {}) });
      continue;
    }
    // Chapter D notes. "R" leads the back of a Radioless AFV (D14.1), followed by "*" when its Vehicle Note qualifies it.
    if (tok === 'R' && i === 0) back.radioless = true;
    else if (tok === '*' && i === 1 && back.radioless) back.radiolessNote = true;
    else if (tok === 'G') back.gyro = true;
    // "G^37&75^": the M3 Medium's MA and SA may both have a Gyrostabilizer (U.S. Vehicle Note 7: "both ... or neither").
    else if (/^G\^[\d&]+\^$/.test(tok)) back.gyro = true;
    else if (tok === 'Sz') back.schuerzen = true;
    else if (/^M(\d+)\*?$/.test(tok)) back.mineDischargers = Number(/^M(\d+)/.exec(tok)![1]);
    else if (/^ML:\s*(\d+)$/.test(tok)) back.crewMoralePrinted = Number(/(\d+)$/.exec(tok)![1]);
    else if (/^12:\s*Stall$/i.test(tok)) back.stallOn12 = true;
    else if (/^REVx(\d)$/.test(tok)) back.reverseCost = Number(tok.slice(4));
    else if (/^Pays NT TCA DRM$/i.test(tok)) back.paysNtTcaDrm = true;
    else if (/^2 TK DR\b/.test(tok)) back.twoTkDr = true;
    else if (/^CE:\s*\+(\d)F$/.test(tok)) back.ceFrontDrm = Number(/\+(\d)/.exec(tok)![1]);
    // The M16 MGMC's (U.S. Vehicle Notes 38, V): "4 TK DR" four To Kill DR on the MA's 12.7 column, the firer using one;
    // "VCA <=level NA" no MA/CMG fire within the VCA at the same or a lower level [EXC: CC]; "CE:+1SRT" a +1 CE DRM through
    // the turret's side/rear Target Facing.
    else if (/^([3-9]) TK DR$/.test(tok)) back.tkDrCount = Number(tok[0]);
    else if (/^VCA <=\s*level NA$/i.test(tok)) back.vcaLevelNa = true;
    else if (/^CE:\s*\+(\d)SRT$/i.test(tok)) back.ceTurretSideRearDrm = Number(/\+(\d)/.exec(tok)![1]);
    else if (/^Always CE$/i.test(tok)) back.alwaysCe = true;
    else if (/^Inf Crew$/i.test(tok)) back.infantryCrew = true;
    // "Trailer AF:6": the AF of the trailer it tows (ASLRB C10.41; British Vehicle Note 38, the Churchill Crocodile).
    else if (/^Trailer AF:\s*(\d+)$/i.test(tok)) back.trailerAf = Number(/(\d+)$/.exec(tok)![1]);
    else if (/^MA:\s*Rmvl NA$/i.test(tok)) back.maNotRemovable = true;
    else if (/^dm\s/.test(tok)) {
      back.maDismantled = true;
      // "dm 76* MTR" / "dm 81* MTR": the British 3-in. mortar Carrier starts carrying a dm 3-in. mortar (British Vehicle
      // Note 67), the 76mm Gun counter (Note 67: "Counters with the 76mm Caliber Size").
      if (/^dm\s+(76|81)\*?\s*MTR$/i.test(tok)) back.carriedSw = [...(back.carriedSw ?? []), { kind: 'MTR76' }];
    }
    else if (/^\(un\)load x2$/i.test(tok)) back.loadCostX2 = true;
    else if (/^Wrk Chk dr(\d)=Elim$/i.test(tok)) back.wreckCheck = Number(/dr(\d)/.exec(tok)![1]);
    // "Red TH#s^<44^": the red To Hit numbers before 1944, the black ones from then on (SK3 Russian Vehicle Note 50).
    else if (/^Red TH#s\^<4(\d)\^?$/.test(tok)) back.redThBefore = 1940 + Number(/<4(\d)/.exec(tok)![1]);
    else if (/^(?:AA)?MG\s*:\s*NA VCA$/i.test(tok)) back.aamgNotVca = true;
    else if (/^AAMG\s*:.*NA VCA$/i.test(tok)) {
      back.aamgNotVca = true;
      note(tok);
    } else if (carriedSw(tok)) back.carriedSw = [...(back.carriedSw ?? []), ...carriedSw(tok)!];
    // Read from the counter front or by `parseVehicleSvg`: the MA's type ("MA:AA", "MA:MMG", "MA: 12.7"), "CMG: VCA only",
    // the turret RMG's clock position.
    else if (/^MA:\s*(AA|MMG|HMG|LMG|12\.7|\.50)$/i.test(tok)) continue;
    else if (/^(?:\(r\))?C?MG\s*:\s*(?:\(R\))?VCA only$/i.test(tok)) continue;
    else if (/^RMG:\s*\d{1,2}:00 from MA$/i.test(tok)) continue;
    // Recognised, modelled by no field yet: an AAMG's split FP ("4MA&2", "6MA&4&4"), a Carrier's "[12]TH+", "Blk TH#",
    // the Komsomolets' and the Aerosans' arcs and Stun notes, a pointer to the MA's Multi-Applicable Note ("*MAVN:CC", the
    // Churchill VII's).
    else if (/^(?:MG:\s*)?\d+MA(?:\[red\])?&\d+(?:\[\/red\])?(?:&\d+)?$/.test(tok) || /^\[\d+\]TH\+$/.test(tok) || /^Blk TH#/.test(tok) || /^Pas CE; \+1 VCA$/.test(tok) || /^(?:R\/S |R)VCA & Aerial NA$/.test(tok) || /^Stun=Recall CE\/FP NA$/.test(tok) || /^\*MAVN:\s*[A-Z]{1,2}$/.test(tok)) note(tok);
    else if (gunInfoToken(tok)) rest.push(tok);
    else unknown.push(tok);
  }
  // "No IF" on the counter back: the MA may not use Intensive Fire (ASLRB C5.6; SK4 3.2.4). A qualified note ("No IF 45L",
  // "No IF^75^") limits only a secondary armament or a period, and is not read.
  const { specialAmmo, noIntensive } = parseGunInfo(rest.join(','));
  return { ...(cs !== undefined ? { cs } : {}), ...(csRed ? { csRed: true } : {}), ...(csPassengersOnly ? { csPassengersOnly: true } : {}), smoke, specialAmmo, noIntensive, back, unknown };
}

export type ParsedVehicle = Omit<VehicleDef, 'id' | 'nationality' | 'name' | 'crewMorale' | 'cvp' | 'ceDrm'>;

/**
 * A vehicle's printed values from its VASL counter SVG. The turret type is the frame around the
 * depiction (circle T, square ST, thick square RST, thick cornerless square 1MT, none NT); armor,
 * MP, MA, ROF, B# and MGs come from their labelled blocks.
 */
export function parseVehicleSvg(front: string, info: string): ParsedVehicle | null {
  // An unarmored vehicle prints two ★ where an AFV prints its AF (ASLRB D1.21); their colours are its Target Size (D1.7:
  // red large, white small, as an AF's).
  const star = (comment: string) => {
    const b = block(front, comment);
    const t = /<text\b([^>]*)>(?:<tspan([^>]*)>)?\s*★\s*(?:<\/tspan>)?<\/text>/.exec(b);
    if (!t) return null;
    const style = (t[2] ?? '') + t[1]!;
    return { af: 0, red: isRed(style), dot: /fill:\s*white/i.test(style), turret: null };
  };
  const frontStar = star('Front Armor');
  const unarmored = !!frontStar;
  const frontArmor = frontStar ?? armorBlock(front, 'Front Armor');
  const sideArmor = star('Side/Rear Armor') ?? armorBlock(front, 'Side/Rear Armor');
  const rearArmor = unarmored ? null : armorBlock(front, 'Rear Armor');
  // Partially armored (ASLRB D1.22): ★ (the rear unarmored) or ★T (only the turret/upper superstructure rear) beneath the
  // Side/Rear AF, where an AFV prints its Rear AF.
  const partial = unarmored ? undefined : /^★(T?)$/.exec(texts(block(front, 'Rear Armor')).join(''));
  // "15", or "*15" with the asterisk in a tspan of its own (the PzKpfw VG; VASL's note "12:Stall") or inline (the Churchill
  // VII's "*8"); a superscript after the
  // MP is the amphibious MP allotment (ASLRB D1.1, D16.2: the LVT4's "12³").
  const mv = /<text\b([^>]*)>\s*(?:<tspan[^>]*>\s*(?:&#x002A;|\*)\s*<\/tspan>|&#x002A;|\*)?\s*(\d+)\s*(?:<tspan[^>]*baseline-shift="super"[^>]*>\s*(\d+)\s*<\/tspan>)?\s*<\/text>/.exec(block(front, 'Movement'));
  if (!frontArmor || !sideArmor || !mv) return null;
  const waterMp = mv[3];
  const movement = block(front, 'Movement');
  // The symbol behind the MP (ASLRB D1.12-D1.15, D17.1): an oval Fully Tracked, one circle an Armored Car, a circle and an
  // oval a Halftrack, two circles (a figure eight) a Truck, and a thin white bar (the skis) an Aerosan, "a sixth type of
  // vehicle for land movement purposes" (D17.1): not Fully Tracked.
  const shapes = [...movement.matchAll(/<(circle|rect|ellipse)\b/g)].map((m) => m[1]);
  const skiBar = !/<circle|<ellipse/.test(movement) && [...movement.matchAll(/<rect\b[^>]*\bheight="([\d.]+)"/g)].some((m) => Number(m[1]) <= 4);
  const tracked = !/<circle/.test(movement) && !skiBar;
  const movementType = skiBar ? 'aerosan' : shapes.filter((x) => x === 'circle').length >= 2 ? 'truck' : shapes.includes('circle') && shapes.some((x) => x !== 'circle') ? 'halftrack' : null;
  // "#PP" (Passenger capacity) and "T#" (Towing Number), ASLRB D1.5. The SdKfz 7 prints its T# as "T-4", a negative T#
  // (the Listing's "19 PP/T -4"): C10.1 compares it with the Gun's M#, so the sign is kept. A superscript after the T#
  // is its first year ("T10⁴⁺" on Carrier C), not part of the number.
  const pp = /(\d+)PP/.exec(texts(block(front, 'PP #')).join(''))?.[1];
  const towBlock = block(front, 'Towing #').replace(/<tspan[^>]*baseline-shift="super"[^>]*>[^<]*<\/tspan>/g, '');
  const tow = /^T(-?\d+)$/.exec(texts(towBlock).join(''))?.[1];
  const redMp = isRed(mv[1]!);
  const turret: TurretType = /One Man Turret/.test(front) ? '1MT' : block(front, 'Restricted Slow Turret') ? 'RST' : block(front, 'Slow Turret') ? 'ST' : block(front, 'Fast Turret') ? 'T' : 'NT';
  // MA: "76L", "88LL", "75*", "12.7" (a MG-only MA), with an IFE "(24)" in its own block or
  // printed after the MA in a smaller tspan ("20L(6)").
  const maBlock = block(front, 'MA');
  const maFull = texts(maBlock).join('');
  const maText = maFull.replace(/\(\d+\)$/, '');
  const ma = /^(\*?)(\d+(?:\.\d+)?)(L{1,2})?(\*?)$/.exec(maText);
  // "*CMG" (the Light Tank Mk VIB): the MA is the CMG itself.
  const maMg = /^\*?(BMG|CMG|AAMG)$/.exec(maText)?.[1]?.toLowerCase() as 'bmg' | 'cmg' | 'aamg' | undefined;
  // An MA FT (ASLRB D1.3, D1.8): its mount (B bow, T turret, S side-hull), "F" and its FP ("TF30", the PzKpfw III(Fl)); an
  // underscored FP is a Normal Range of two hexes (A22.1).
  const maFt = /^([BTS])F(\d+)$/.exec(maText);
  // A FT printed where the SA goes (the Churchill Crocodile's bow "BF36", underscored: British Vehicle Note 38): no MA.
  const saFt = maFt ? null : /^([BTS])F(\d+)$/.exec(texts(block(front, 'SA')).join(''));
  // The Secondary Armament above the MA (D1.34): "B75", "T37LL".
  const saText = texts(block(front, 'SA')).join('');
  const sa = /^([TB])(\d+(?:\.\d+)?)(L{1,2})?(\*?)$/.exec(saText);
  // A superscript "✽" after the ROF or B# points to the Vehicle Note (the M3 Medium's, U.S. Note 7): the number stands.
  const sup = '(?:<tspan[^>]*>[^<]*<\\/tspan>)?';
  const rof = new RegExp(`<tspan[^>]*>\\s*(\\d)\\s*${sup}\\s*<\\/tspan>`).exec(block(front, 'ROF'))?.[1];
  const bBlock = block(front, 'Malfunction B/X Number') || block(front, 'Malfunction B/X') || block(front, 'Malfunction');
  // "11", or "B11" printed in one tspan (PzKpfw IIF, BT-7 M37).
  const b = new RegExp(`<tspan[^>]*>\\s*B?(\\d+)\\s*${sup}\\s*<\\/tspan>`).exec(bBlock)?.[1];
  // "X11": the X# of a vehicular FT (ASLRB D1.8), printed in red where a Gun prints its B#.
  const x = /<tspan[^>]*>\s*X(\d+)\s*<\/tspan>/.exec(bBlock)?.[1];
  const bCircled = !!b && /<circle([^>]*)>/.test(bBlock) && visible(/<circle([^>]*)>/.exec(bBlock)![1]!);
  const ife = /\((\d+)\)/.exec(texts(block(front, 'IFE')).join('') || maFull)?.[1];
  // A white ⬤ drawn under the BMG factor (its own text) marks a fixed BMG (the IS-2's "1"); the factors are the other text.
  const mgText = texts(block(front, 'Machine guns'))
    .filter((t) => !/&#x2B24;|⬤/.test(t))
    .join('');
  const mgParts = mgText ? mgText.split('/') : [];
  const mgNum = (s: string | undefined) => {
    const m = /^(\d+)/.exec((s ?? '').trim());
    return m ? Number(m[1]) : undefined;
  };
  const rmg = /R(\d+)/.exec(mgText)?.[1];
  // ASLRB D1.81, D1.82: the "R#" after the BMG FP is a hull Rear MG, after the CMG FP a turret Rear MG.
  const rmgMount = rmg ? (/R\d/.test(mgParts[0] ?? '') ? ('hull' as const) : ('turret' as const)) : undefined;
  // "RMG: 4:00 from MA" on the counter back: the turret Rear MG's arc is centred there, not at the rear (SK4 Japanese
  // Vehicle Notes: the Type 95 HA-GO and the Type 89B CHI-RO).
  const rmgClock = /(?:^|,)\s*RMG:\s*(\d{1,2}):00 from MA/i.exec(info)?.[1];
  const bmgFixed = /<circle[^>]*fill:\s*white/i.test(block(front, 'Machine guns')) || /&#x2B24;|⬤/.test(block(front, 'Machine guns'));
  const gp = block(front, 'Ground Pressure');
  const groundPressure = /<circle/.test(gp) ? 'high' : /<rect/.test(gp) ? 'low' : 'normal';
  const notes = parseVehicleInfo(info);
  // "Note #: 30"; a decimal note ("47.2", the Aerosans) is kept as printed. VASL's own letter after a number ("35a", "58b")
  // tells its pieces apart and is no Vehicle Note: Chapter H numbers that vehicle's note 35, 58.
  const noteText = /Note #:\s*(\d+(?:\.\d+)?)/.exec(front)?.[1];
  const note = noteText && /^\d+$/.test(noteText) ? Number(noteText) : noteText;
  const openTopped = /<!-- Open[- ]Topped/i.test(front);

  const hull = { front: frontArmor.af, side: sideArmor.af, rear: rearArmor?.af ?? sideArmor.af };
  const turretAf = {
    front: stepAf(frontArmor.af, frontArmor.turret === 'inferior' ? -1 : frontArmor.turret === 'superior' ? 1 : 0),
    side: stepAf(sideArmor.af, sideArmor.turret === 'inferior' ? -1 : sideArmor.turret === 'superior' ? 1 : 0),
    rear: stepAf(rearArmor?.af ?? sideArmor.af, (rearArmor ?? sideArmor).turret === 'inferior' ? -1 : (rearArmor ?? sideArmor).turret === 'superior' ? 1 : 0),
  };
  const targetSize: VehicleDef['targetSize'] =
    frontArmor.red && sideArmor.red ? 'veryLarge' : frontArmor.red ? 'large' : frontArmor.dot && sideArmor.dot ? 'verySmall' : frontArmor.dot ? 'small' : 'normal';
  // The counter back's "MA:AA" names an Anti-Aircraft MA (the PSW 234/1's 20L).
  const maType: GunType | 'MG' | null = ma ? (ma[2]!.includes('.') || Number(ma[2]) <= 15 ? 'MG' : /\bMA:AA\b/.test(info) ? 'AA' : 'AT') : null;
  const bmg = mgNum(mgParts[0]);
  const cmg = mgNum(mgParts[1]);
  const aamg = mgNum(mgParts[2]);
  return {
    kind: 'vehicle',
    tracked,
    ...(movementType ? { movementType } : {}),
    ...(unarmored ? { unarmored: true as const } : {}),
    ...(pp ? { pp: Number(pp) } : {}),
    ...(tow ? { tow: Number(tow) } : {}),
    mp: Number(mv[2]),
    ...(redMp ? { redMp: true } : {}),
    groundPressure,
    // A NT AFV may still print turret armor marks (the KV-2's boxed front 8, its upper superstructure); with none, turretAf is hull.
    af: { hull, turret: turretAf },
    turret,
    targetSize,
    ...(ma && maType
      ? {
          ma: {
            type: maType,
            caliber: Number(ma[2]),
            ...(ma[4] ? { barrel: '*' as const } : ma[3] ? { barrel: ma[3] as 'L' | 'LL' } : {}),
            ...(rof ? { rof: Number(rof) } : {}),
            ...(b ? { b: Number(b) } : {}),
            ...(bCircled ? { lowAmmo: true } : {}),
            ...(ife ? { ife: Number(ife) } : {}),
            ammo: { he: !/<!-- underline -->/.test(maBlock), ap: !/<!-- overline -->/.test(maBlock) },
            ...(notes.specialAmmo.length ? { specialAmmo: notes.specialAmmo } : {}),
            ...(notes.noIntensive ? { noIntensive: true } : {}),
          },
        }
      : {}),
    mg: {
      ...(bmg !== undefined ? { bmg } : {}),
      ...(bmgFixed ? { bmgFixed: true } : {}),
      ...(cmg !== undefined ? { cmg } : {}),
      ...(aamg !== undefined ? { aamg } : {}),
      ...(rmg ? { rmg: Number(rmg) } : {}),
      ...(rmg && rmgClock ? { rmgClock: Number(rmgClock) } : {}),
    },
    // "CMG: VCA only" (or "MG:VCA only" on an AFV whose only CMG it can be) on the counter back (ASLRB D1.82).
    ...(cmg !== undefined && /(?:^|,)\s*(?:\(r\))?C?MG\s*:\s*(?:\(R\))?VCA only/i.test(info) ? { cmgVcaOnly: true as const } : {}),
    // "MG:VCA only" on an AFV whose only MG is its AAMG: an AAMG with a restricted CA (ASLRB D1.83; German Note P).
    ...(cmg === undefined && aamg !== undefined && /(?:^|,)\s*MG\s*:\s*VCA only/i.test(info) ? { aamgVcaOnly: true as const } : {}),
    ...(rmgMount ? { rmgMount } : {}),
    ...(maMg ? { maMg: { mg: maMg, ...(rof ? { rof: Number(rof) } : {}) } } : {}),
    ...(maFt && x ? { ft: { mount: maFt[1] as 'B' | 'T' | 'S', fp: Number(maFt[2]), range: /<!-- underline -->/.test(maBlock) ? (2 as const) : (1 as const), x: Number(x), ma: true as const } } : {}),
    ...(saFt && x ? { ft: { mount: saFt[1] as 'B' | 'T' | 'S', fp: Number(saFt[2]), range: /<!-- underline -->/.test(block(front, 'SA')) ? (2 as const) : (1 as const), x: Number(x) } } : {}),
    // The SA's B# is the MA's where its Vehicle Note says so (U.S. Note 7: "B11 applies individually to both"); D3.7 gives
    // a printed B# < 12 to the MA alone otherwise, and the Chapter H entry adds it.
    ...(sa
      ? {
          saGun: {
            mount: sa[1] as 'T' | 'B',
            type: 'AT' as const,
            caliber: Number(sa[2]),
            ...(sa[4] ? { barrel: '*' as const } : sa[3] ? { barrel: sa[3] as 'L' | 'LL' } : {}),
            ammo: { he: !/<!-- underline -->/.test(block(front, 'SA')), ap: !/<!-- overline -->/.test(block(front, 'SA')) },
          },
        }
      : {}),
    ...(openTopped ? { openTopped: true } : {}),
    ...(notes.smoke.length ? { smoke: notes.smoke } : {}),
    ...(notes.cs !== undefined ? { cs: notes.cs } : {}),
    ...(notes.csRed ? { csRed: true } : {}),
    ...(notes.csPassengersOnly ? { csPassengersOnly: true } : {}),
    ...(note !== undefined ? { note } : {}),
    ...(waterMp ? { waterMp: Number(waterMp) } : {}),
    ...(partial ? { partiallyArmored: partial[1] ? ('turretRear' as const) : ('rear' as const) } : !unarmored && star('Side/Rear Armor') ? { partiallyArmored: 'sideRear' as const } : {}),
    ...notes.back,
  };
}

/**
 * The shared (`images/sh/`) vehicle counters the nationalities' SW panels hold: horse-drawn wagons and sledges (ASLRB D12.1,
 * D12.5: MF, not MP, by the Horse Drawn column; two ★, an unarmored vehicle, D12.3) and motorcycles (D15.1: the number of machines, "-1" the DRM
 * against a mounted motorcyclist, D15.5, and the M# it is Pushed with, D15.4). Neither has a turret or armor, nor a Chapter
 * H Vehicle Note (the "Note #" VASL prints on them names none).
 */
export function parseSharedVehicle(svg: string, info: string, kind: 'wagon' | 'sledge' | 'cycle' | 'sidecar', size?: 1 | 2 | 3): ParsedVehicle | null {
  const mp = /(\d+)/.exec(texts(block(svg, 'Movement')).join(''))?.[1];
  if (!mp) return null;
  const pp = /(\d+)PP/.exec(texts(block(svg, 'PP #')).join(''))?.[1];
  const tow = /^T(-?\d+)$/.exec(texts(block(svg, 'Towing #')).join(''))?.[1];
  const notes = parseVehicleInfo(info);
  const motor = kind === 'cycle' || kind === 'sidecar';
  const m = /M\s*(\d+)/.exec(texts(block(svg, 'Motorcycle Manhandling')).join(''))?.[1];
  const drm = /(-?\d+)/.exec(texts(block(svg, 'Motorcycle size')).join(''))?.[1];
  const zero = { front: 0, side: 0, rear: 0 };
  return {
    kind: 'vehicle',
    vehicleClass: motor ? 'MC' : 'wagon',
    tracked: false,
    // Its own Terrain Chart MP column: Motorcycle (D15.1) or Horse Drawn (D12.1); a sledge is a wagon for Snow (D12.5).
    movementType: motor ? 'motorcycle' : 'horseDrawn',
    ...(kind === 'sledge' ? { sledge: true as const } : {}),
    unarmored: true,
    ...(pp && Number(pp) > 0 ? { pp: Number(pp) } : {}),
    ...(tow ? { tow: Number(tow) } : {}),
    mp: Number(mp),
    groundPressure: 'normal',
    af: { hull: zero, turret: zero },
    turret: 'NT',
    targetSize: 'normal',
    mg: {},
    ...(motor && size && m ? { motorcycle: { size, sidecar: kind === 'sidecar', m: Number(m), targetDrm: Number(drm ?? -1) } } : {}),
    ...(notes.cs !== undefined ? { cs: notes.cs } : {}),
    ...(notes.csPassengersOnly ? { csPassengersOnly: true } : {}),
    ...notes.back,
  };
}
