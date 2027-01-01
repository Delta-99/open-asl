import type { ReactNode } from 'react';
import type { HexId, QueryEnv } from '@asl/engine';
import { FFE_REACH, OBA_BEAT_MS, SR_REACH, accuracyOf, aimOf, barrageEnds, barrageFp, batteryState, blastArea, ffeArea, harassFp, hexNamer, isBarrageType, isSmokeType, isWpType, mistakenGoals, obaBatteries, obaBattery, obaFp, type BarrageGrain, type ObaFfe, type ObaMissionType, type ObaPos } from '@asl/rules';
import { t } from '../../i18n';
import type { ObaPlay } from '../useGameFx';
import { StillDie } from './BatteryCard';
import { posKey, type Geom } from './obaGeom';
import { missionName } from './obaLabels';
export { missionName };
import { BarMarker, BoardClip, Compass, CreepArrow, Drift, HexBadge, HexMark, HexNote, HexResult, Incoming, LosLine, ObaCounter, BlastArt, Puff, Region, Shade, type ObaArt } from './ObaBoardFx';
import { clamp01, easeIn, easeInOut, easeOut, easeOutBack, seg } from './obaTiming';

/** One hex of a FFE's resolution as `asl.oba.ffeFire` tells it (no unit named: only the hex, the DR and the results). */
interface FfeHexRoll {
  hex: HexId;
  dice: [number, number];
  column: number;
  ch: boolean;
  locs: { loc: string; drm: number; final: number; result: string }[];
}
/** The IFT result as the board shows it: KIA, K/#, #MC, NMC, PTC, or no effect. */
export const ftResultWord = (r: string) => (r === '—' ? t('fx.oba.ffe.none') : r);
const resultTone = (r: string): 'bad' | 'neutral' => (r === '—' ? 'neutral' : 'bad');
/** The worst of a hex's Location results (KIA > K > MC > NMC > PTC > none), for its tone and headline. */
const RANK = (r: string) => (/KIA/.test(r) ? 5 : /^K\//.test(r) ? 4 : /MC$/.test(r) && r !== 'NMC' ? 3 : r === 'NMC' ? 2 : r === 'PTC' ? 1 : 0);
const stageLabel = (s: unknown) => (s === 'C' ? 'FFE:C' : `FFE:${String(s)}`);

/*
 * The request sequence on the map (ASLRB C1.3-C1.4): the battery's SR and FFE counters where they stand, each beat of the
 * sequence as it plays (the AR set down, its LOS thread, the Accuracy dr, the AR's compass and the drift of an inaccurate
 * round hex by hex, the SR landing, the FFE:1 face turned up, a counter taken off), and the hex being chosen for an AR or a
 * Correction. Nothing LOS-dependent is shown before the AR is down (A6.11): the thread appears once it is.
 */

/** The beats of a FFE's resolution (C1.5-C1.51): the counter they show is drawn by the beat, not the standing map. */
export const FFE_KINDS = ['ffeIncoming', 'ffeImpact', 'rocketImpact', 'barrageImpact', 'ffeSettle', 'smokeBloom', 'ffeResult', 'ffeFlip', 'ffeEnter'] as const;
const FFE_KIND_SET = new Set<string>(FFE_KINDS);
export const isFfeKind = (k: string) => FFE_KIND_SET.has(k);

/** The beats of the request sequence (the card and draw are ObaLayer's). */
export const MISSION_KINDS = new Set(['arPlace', 'counterOff', 'accuracy', 'errorDirection', 'errorStep', 'srLand', 'preRegReveal', 'ffeLand', 'creepAdvance', 'creepLift', 'timing', ...FFE_KINDS]);

/** The type a beat's payload names, else the battery's FFE as it stands, else HE. */
const typeOf = (env: QueryEnv, p: Record<string, unknown>): ObaMissionType => (p['type'] as ObaMissionType | undefined) ?? batteryState(env, String(p['battery'])).ffe?.type ?? 'he';
/** A Rocket OBA battery's FFE (C1.9): its Blast Area is Harassing Fire's, at full FP. */
const rocketOf = (env: QueryEnv, battery: unknown): { rocket?: true } => (obaBattery(env, String(battery))?.rocket ? { rocket: true } : {});
/** A Barrage's alignment as a payload carries it (E12.2), else the battery's FFE as it stands; a Creeping Barrage's mark. */
const grainOf = (env: QueryEnv, p: Record<string, unknown>): { grain?: BarrageGrain; creeping?: true } => {
  const grain = (p['grain'] as BarrageGrain | undefined) ?? batteryState(env, String(p['battery'])).ffe?.grain;
  return { ...(grain ? { grain } : {}), ...(p['creeping'] ? { creeping: true as const } : {}) };
};

export interface MissionShown {
  sr?: ObaPos;
  ffe?: ObaFfe;
}

/** The hex (or the edge of the map) a position is told as. */
export function posLabel(env: QueryEnv, pos: ObaPos | undefined): string {
  if (!pos) return '—';
  return pos.hex ? hexNamer(env)(pos.hex) : t('fx.oba.live.offMap');
}

const artOf = (stage: 1 | 2 | 'C'): ObaArt => (stage === 1 ? 'ffe1' : stage === 2 ? 'ffe2' : 'ffeC');
const BLAST = '#ff5040';
/** The Blast Area's colour: red HE, blue Harassing Fire (its blue FFE counter, C1.72), white SMOKE/WP. */
const blastColour = (type: ObaMissionType) => (type === 'harass' ? '#4f78d6' : isSmokeType(type) ? '#e6e6dc' : BLAST);

/**
 * Each battery's SR and FFE as the board shows them now: as they stand, with the moves of the beats not yet played (or
 * playing) undone, so a Corrected SR stays where it was until its new one lands.
 */
export function missionsShown(env: QueryEnv, plays: ObaPlay[], now: number): Record<string, MissionShown> {
  const out: Record<string, MissionShown> = {};
  const unplayed = new Map<Record<string, unknown>, ObaPlay>();
  for (const x of plays) if (!x.off && x.start + x.len > now && !unplayed.has(x.payload)) unplayed.set(x.payload, x);
  const undo = [...unplayed.values()].sort((a, b) => b.start - a.start);
  for (const def of obaBatteries(env)) {
    const st = batteryState(env, def.id);
    let sr = st.sr;
    let ffe = st.ffe;
    for (const x of undo) {
      const p = x.payload;
      if (p['battery'] !== def.id) continue;
      if (x.type === 'asl.oba.sr') {
        if (p['fromFfeC']) {
          sr = undefined;
          ffe = { at: p['at'] as ObaPos, stage: 'C', type: st.ffe?.type ?? 'he', ...(def.rocket ? { rocket: true } : {}), ...(st.ffe?.grain ? { grain: st.ffe.grain } : {}) };
        } else sr = p['was'] as ObaPos | undefined;
      } else if (x.type === 'asl.oba.ffe') {
        const from = p['from'];
        if (from === 'move' && ffe) ffe = { ...ffe, at: p['was'] as ObaPos };
        else if (from === 'sr') {
          ffe = undefined;
          sr = p['at'] as ObaPos;
        } else if (from === 'ffeC' && ffe) ffe = { ...ffe, stage: 'C' };
      } else if (x.type === 'asl.oba.ffeFlip') {
        // The face it had until its flip has played (C1.5).
        if (ffe) ffe = { ...ffe, stage: p['from'] as 1 | 2 | 'C' };
      } else if (x.type === 'asl.oba.removed') {
        for (const o of (p['off'] as { what: string; at: ObaPos; stage?: 1 | 2 | 'C' }[]) ?? []) {
          if (o.what === 'sr') sr = o.at;
          if (o.what === 'ffe') {
            const grain = (o as { grain?: BarrageGrain }).grain ?? (isBarrageType((o as { type?: ObaMissionType }).type) ? st.ffe?.grain : undefined);
            ffe = { at: o.at, stage: o.stage ?? 1, type: (o as { type?: ObaMissionType }).type ?? 'he', ...(def.rocket ? { rocket: true } : {}), ...(grain ? { grain } : {}) };
          }
        }
      }
    }
    if (sr || ffe) out[def.id] = { ...(sr ? { sr } : {}), ...(ffe ? { ffe } : {}) };
  }
  return out;
}

/**
 * A FFE with its Blast Area (C1.32): the hex and the six adjacent ones on the map (Harassing Fire: the 19 within two hexes,
 * C1.72; Rocket OBA's, the same 19 hexes in HE red, C1.9), lit in its mission's colour.
 */
function drawFfe(g: Geom, env: QueryEnv, f: ObaFfe, board: ReactNode[], html: ReactNode[], key: string, opacity = 1, flip?: { deg: number; lift: number }) {
  // E12.11: a Barrage's nine hexes along its (Alternate) Hex Grain.
  const area = ffeArea(env, f);
  const c = f.stage === 'C';
  const colour = blastColour(f.type);
  const harass = f.type === 'harass';
  const wide = harass || !!f.rocket;
  // Drawn within the playing area only: the half hexes along the map edge stop at it.
  board.push(
    <BoardClip key={`${key}-fill`} g={g} id={`${key}-fill`}>
      <g opacity={opacity * (c ? 0.55 : 1)}>
        {area.map((h) => (
          <HexMark key={h} g={g} hex={h} fill={colour} opacity={c ? 0.07 : 0.12} k={0.99} />
        ))}
        <Region g={g} env={env} hexes={area} stroke={colour} width={2.5} glow={colour} />
      </g>
    </BoardClip>,
  );
  if (!c && f.at.hex && (f.type === 'he' || harass)) html.push(<BlastArt key={`${key}-art`} g={g} hex={f.at.hex} art={harass ? 'FFEBhar' : f.rocket ? 'FFERhar' : 'FFER'} {...(wide ? { harass: true } : {})} opacity={0.7 * opacity} />);
  // E12.11: a Barrage counter at each end of the line, its arrow pointing to the FFE (the Alternate counter for an
  // Alternate Hex Grain, E12.2).
  if (f.grain && f.at.hex) {
    const alt = Math.abs(f.grain[0] - f.grain[1]) !== 3;
    barrageEnds(env, f).forEach((e, i) => html.push(<BarMarker key={`${key}-bar${i}`} g={g} hex={posKey(e)} toward={f.at.hex!} alt={alt} opacity={opacity * (c ? 0.7 : 1)} />));
  }
  html.push(<ObaCounter key={`${key}-ffe`} g={g} hex={posKey(f.at)} art={artOf(f.stage)} opacity={opacity} {...(harass ? { harass: true } : {})} {...(flip ? { from: 'sr' as const, flipY: flip.deg, lift: flip.lift } : {})} />);
}

/**
 * The full result label (dice, result and its line of rules, about 150 × 45 px) fits each hex of a Blast Area without
 * meeting its neighbours' only from this hex radius up (the hexes beside it are 1.73 radii apart across a turned board, and
 * half that up or down along it). Below it, and for any area larger than a 7-hex Blast Area (Harassing Fire's 19 hexes,
 * C1.72), the results are compact badges and one summary note.
 */
const LABEL_FIT_R = 90;
const COMPACT_AFTER = 7;
export const compactResults = (g: Geom, hexes: number) => hexes > COMPACT_AFTER || (hexes > 1 && g.R < LABEL_FIT_R);

/** C1.72: Harassing Fire's per-hex results, one badge per hex and the hexes with a result listed beside the FFE. */
function drawCompactResults(g: Geom, env: QueryEnv, rolls: FfeHexRoll[], type: ObaFfe['type'], T: number, k: HexId, f: ObaFfe, html: ReactNode[]) {
  const step = Math.min(60, (OBA_BEAT_MS.ffeResult.full * 0.4) / Math.max(1, rolls.length));
  const label = hexNamer(env);
  const hits: { hex: HexId; final: number; original: number; word: string; tone: 'bad' | 'good' | 'neutral' }[] = [];
  rolls.forEach((r, i) => {
    const locs = r.locs.length ? r.locs : [{ loc: r.hex, drm: 0, final: r.dice[0] + r.dice[1], result: '—' }];
    const worst = locs.reduce((a, b) => (RANK(b.result) > RANK(a.result) ? b : a), locs[0]!);
    const wp = type === 'wp';
    // WP: every hex gets WP, and a NMC for each vulnerable unit in it (C1.71, C3.76); HE: the IFT result.
    const hit = wp ? r.locs.length > 0 : RANK(worst.result) > 0;
    // The badge's word: the result, a dash for none (the hex was rolled all the same, C1.5).
    const word = wp ? t('fx.oba.ffe.wpNmc') : hit ? worst.result : '—';
    const tone = wp || hit ? 'bad' : 'neutral';
    const final = wp ? r.dice[0] + r.dice[1] : worst.final;
    html.push(<HexBadge key={`b${r.hex}`} g={g} hex={r.hex} p={clamp01(seg(T, i * step, OBA_BEAT_MS.ffeResult.full - i * step) * 0.95)} final={final} text={(wp ? t('fx.oba.ffe.wpBadge') : word) + (r.ch ? '!' : '')} tone={tone} />);
    if (hit) hits.push({ hex: r.hex, final, original: r.dice[0] + r.dice[1], word: word + (r.ch ? ` · ${t('fx.oba.live.ffeCh')}` : ''), tone });
  });
  html.push(
    <HexNote key="compact-note" g={g} hex={k} side={noteSide(g, k)} tone="neutral" reach={2}>
      <b>{t('fx.oba.live.ffeResolved', { stage: stageLabel(f.stage), hex: posLabel(env, f.at) })}</b>
      {hits.length ? (
        <span className="oba-note-rows">
          {hits.map((h) => (
            <span key={h.hex} style={{ display: 'contents' }}>
              <span>{label(h.hex)}</span>
              <span>{h.final === h.original ? String(h.final) : t('fx.oba.live.ffeRowDr', { final: h.final, original: h.original })}</span>
              <span className={h.tone}>{h.word}</span>
            </span>
          ))}
        </span>
      ) : (
        <span>{t('fx.oba.live.ffeNoResult')}</span>
      )}
      <small>{t('fx.oba.live.ffeBadgeNote', { n: rolls.length, hit: hits.length })}</small>
    </HexNote>,
  );
}

/** Every battery's SR and FFE where it stands. */
export function drawMissions(g: Geom, env: QueryEnv, shown: Record<string, MissionShown>, board: ReactNode[], html: ReactNode[]) {
  for (const [id, m] of Object.entries(shown)) {
    if (m.ffe) drawFfe(g, env, m.ffe, board, html, `st-${id}`);
    if (m.sr) html.push(<ObaCounter key={`st-${id}-sr`} g={g} hex={posKey(m.sr)} art="sr" />);
  }
}

/** Beside the hex, or below it near the map's top edge, where the "Your call" banner stands. */
const noteSide = (g: Geom, hex: HexId): 'right' | 'left' | 'below' => {
  const o = g.c(hex);
  if (o && o.y < 210) return 'below';
  return o && o.x > g.w * 0.62 ? 'left' : 'right';
};

function RollBox({ g, hex, tone, children }: { g: Geom; hex: HexId; tone: 'good' | 'bad'; children: ReactNode }) {
  const o = g.c(hex);
  if (!o) return null;
  const left = o.x > g.w * 0.62 ? o.x - g.R * 1.9 - 200 : o.x + g.R * 1.9;
  return (
    <div className={`oba-roll ${tone === 'bad' ? 'bad' : 'good'}`} style={{ left, top: o.y - g.R * 2.4 }}>
      {children}
    </div>
  );
}

/** Where the battery's LOS thread starts: the Observer's hex as the event names it, or the Offboard Observer's. */
function obsHexOf(env: QueryEnv, p: Record<string, unknown>): HexId | null {
  const def = obaBattery(env, String(p['battery']));
  if (def?.offboard) return def.offboard.hex;
  return typeof p['obsHex'] === 'string' ? (p['obsHex'] as HexId) : null;
}

/** The Observer's hex for a beat that does not carry it: the battery's last AR play. */
function lastObsHex(env: QueryEnv, plays: ObaPlay[], cur: ObaPlay): HexId | null {
  const def = obaBattery(env, String(cur.payload['battery']));
  if (def?.offboard) return def.offboard.hex;
  const ar = [...plays].reverse().find((x) => x.type === 'asl.oba.ar' && x.payload['battery'] === cur.payload['battery'] && x.start <= cur.start);
  return ar ? obsHexOf(env, ar.payload) : null;
}

/** One beat of the request sequence over the map. `ms` is the time into the beat on the Full timeline. */
export function drawMissionBeat(g: Geom, env: QueryEnv, plays: ObaPlay[], cur: ObaPlay, progress: number, board: ReactNode[], html: ReactNode[]) {
  const p = cur.payload;
  const label = hexNamer(env);
  const T = progress * OBA_BEAT_MS[cur.kind].full;
  const now = performance.now();
  switch (cur.kind) {
    case 'arPlace': {
      const hex = p['hex'] as HexId;
      const place = easeOutBack(seg(T, 0, 450));
      const obs = obsHexOf(env, p);
      // A6.11: the LOS is checked once the AR is down; the thread runs out as it lands, red where there is none.
      if (obs && T > 420) board.push(<LosLine key="los" g={g} from={obs} to={hex} ok={!!p['los']} t={now} />);
      html.push(<ObaCounter key="ar-drop" g={g} hex={hex} art="ar" opacity={clamp01(place * 1.5)} scale={0.7 + 0.3 * place} lift={(1 - place) * 22} />);
      if (T > 450)
        html.push(
          <HexNote key="ar-note" g={g} hex={hex} side={noteSide(g, hex)} tone={p['los'] ? 'good' : 'bad'}>
            <b>{p['los'] ? t('fx.oba.ar.noteTitle', { hex: label(hex) }) : t('fx.oba.ar.noLosTitle', { hex: label(hex) })}</b>
            <small>{t('fx.oba.live.arRule')}</small>
          </HexNote>,
        );
      break;
    }
    case 'counterOff': {
      const e = easeIn(progress);
      if (cur.type === 'asl.oba.noLos') {
        const hex = p['hex'] as HexId;
        html.push(<ObaCounter key="ar-off" g={g} hex={hex} art="ar" opacity={1 - e} lift={e * 36} scale={1 - 0.35 * e} style={{ rotate: `${-e * 25}deg` }} />);
        html.push(
          <HexNote key="off-note" g={g} hex={hex} side={noteSide(g, hex)} tone="bad">
            <b>{t('fx.oba.ar.noLosTitle', { hex: label(hex) })}</b>
            <span>{t('fx.oba.live.noLosLine')}</span>
            <small>{t('fx.oba.ar.noLosRule')}</small>
          </HexNote>,
        );
        break;
      }
      const off = (p['off'] as { what: 'ar' | 'sr' | 'ffe'; at: ObaPos; stage?: 1 | 2 | 'C' }[]) ?? [];
      off.forEach((o, i) => {
        const k = posKey(o.at);
        const type = (o as { type?: ObaMissionType }).type ?? 'he';
        if (o.what === 'ffe') board.push(<g key={`offa${i}`} opacity={1 - e}>{blastArea(env, o.at, (o as { rocket?: true }).rocket ? 'rocket' : type, (o as { grain?: BarrageGrain }).grain).map((h) => <HexMark key={h} g={g} hex={h} fill={blastColour(type)} opacity={0.12} k={0.99} />)}</g>);
        html.push(<ObaCounter key={`off${i}`} g={g} hex={k} art={o.what === 'ffe' ? artOf(o.stage ?? 1) : o.what} opacity={1 - e} lift={e * 36} scale={1 - 0.35 * e} style={{ rotate: `${-e * 25}deg` }} />);
      });
      const first = off[0];
      if (first) {
        const why = String(p['why']);
        const line = why === 'red' ? t('fx.oba.live.offRed') : why === 'voluntary' ? t('fx.oba.live.offVoluntary') : why === 'opponent' ? t('fx.oba.live.offOpponent') : why === 'ffeCToSr' ? t('fx.oba.live.offFfeCToSr') : why === 'ffeCRemoved' || why === 'ffeCLapsed' ? t('fx.oba.live.offFfeC') : why === 'lifted' ? t('fx.oba.live.offLifted') : t('fx.oba.live.offCancelled');
        html.push(
          <HexNote key="off-note" g={g} hex={posKey(first.at)} side={noteSide(g, posKey(first.at))} tone="bad">
            <b>{t('fx.oba.live.offTitle')}</b>
            <span>{line}</span>
          </HexNote>,
        );
      }
      break;
    }
    case 'accuracy': {
      const hex = p['hex'] as HexId;
      const ok = !!p['ok'];
      const obs = lastObsHex(env, plays, cur);
      html.push(<ObaCounter key="ar-b" g={g} hex={hex} art="ar" />);
      if (obs) board.push(<LosLine key="los" g={g} from={obs} to={hex} ok t={now} />);
      const need = Number(p['need']);
      const drm = Number(p['drm'] ?? 0);
      const why = p['impossible'] as string | undefined;
      html.push(
        <RollBox key="acc" g={g} hex={hex} tone={ok ? 'good' : 'bad'}>
          <span className="or-label">{t('fx.oba.error.accuracy')}</span>
          {why ? (
            <span className="or-result plain">{why === 'rocket' ? t('fx.oba.live.accRocket') : why === 'never' ? t('fx.oba.live.accNever') : why === 'must' ? t('fx.oba.live.accMust') : t('fx.oba.live.accDrm', { drm, need })}</span>
          ) : (
            <>
              <span className="or-row">
                <StillDie value={Number(p['dr'])} colored t={T} land={650} size={26} />
                <span className="or-need">{drm ? t('fx.oba.live.accNeedDrm', { need, drm: `${drm > 0 ? '+' : ''}${drm}` }) : t('fx.oba.live.accNeed', { need })}</span>
              </span>
              {p['preReg'] ? <small>{t('fx.oba.live.preRegAcc')}</small> : null}
              {T >= 700 && <span className={`or-result ${ok ? 'hit' : ''}`}>{ok ? t('fx.oba.live.accurate') : t('fx.oba.error.miss')}</span>}
            </>
          )}
        </RollBox>,
      );
      if (ok && T >= 700) board.push(<HexMark key="hit" g={g} hex={hex} stroke="#8dff86" width={3} glow="#8dff86" opacity={1 - seg(T, 700, 400) * 0.5} />);
      break;
    }
    case 'errorDirection': {
      const hex = p['hex'] as HexId;
      // E12.74: a Creeping Barrage's later error is one hex toward a single dr; C1.31 rolls white and coloured dice.
      const dice = p['dice'] as number[];
      const single = dice.length === 1;
      const white = single ? 1 : dice[0]!;
      const coloured = single ? dice[0]! : dice[1]!;
      const extent = Number(p['extent']);
      const cap = (p['cap'] as number | null | undefined) ?? null;
      html.push(<ObaCounter key="ar-b" g={g} hex={hex} art="ar" />);
      board.push(<Compass key="cmp" g={g} hex={hex} lit={T >= 750 ? coloured : undefined} p={seg(T, 0, 350)} />);
      html.push(
        <RollBox key="err" g={g} hex={hex} tone="bad">
          <span className="or-label">{t('fx.oba.error.errorDr')}</span>
          <span className="or-row">
            <StillDie value={coloured} colored t={T} land={650} size={26} />
            {!single && <StillDie value={white} t={T} land={740} size={26} />}
          </span>
          {T >= 760 && (
            <span className="or-result plain">
              {t('fx.oba.error.direction', { side: coloured })}
              <br />
              {single ? t('fx.oba.live.extentCreep') : p['halved'] ? t('fx.oba.live.extentHalved', { n: white, count: extent }) : t('fx.oba.live.extent', { n: white, count: extent })}
              {!single && cap !== null && Math.ceil(white / (p['halved'] ? 2 : 1)) > extent && (
                <>
                  <br />
                  <small>{t('fx.oba.live.capped', { n: cap })}</small>
                </>
              )}
            </span>
          )}
        </RollBox>,
      );
      break;
    }
    case 'errorStep': {
      const hex = p['hex'] as HexId;
      const dir = Number(p['dir']);
      const n = Number(p['extent']);
      const i = plays.filter((x) => x.payload === p && x.kind === 'errorStep' && x.start <= cur.start).length;
      html.push(<ObaCounter key="ar-b" g={g} hex={hex} art="ar" opacity={0.85} />);
      board.push(<Compass key="cmp" g={g} hex={hex} lit={dir} p={1} />);
      board.push(<Drift key="drift" g={g} env={env} from={hex} side={dir} n={n} p={i - 1 + easeInOut(progress)} />);
      break;
    }
    case 'srLand': {
      const at = p['at'] as ObaPos;
      const k = posKey(at);
      const LAND = cur.len >= OBA_BEAT_MS.srLand.full ? 1550 : 0;
      const o = g.c(k);
      if (T < LAND && o) {
        const fall = seg(T, LAND - 420, 420);
        board.push(<HexMark key="tgt" g={g} hex={k} stroke="#ff7a2f" width={2} dash="4 4" opacity={0.5 + 0.5 * Math.sin(T / 90)} />);
        if (fall > 0) board.push(<line key="streak" x1={o.x + g.R * 1.6 * (1 - fall) + g.R * 0.2} y1={o.y - g.R * 4 * (1 - fall) - g.R * 0.6} x2={o.x + g.R * 1.6 * (1 - fall)} y2={o.y - g.R * 4 * (1 - fall)} stroke="#fff4dc" strokeWidth={2.4} strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 5px #ffb070)' }} />);
      }
      if (T >= LAND) {
        const drop = easeOut(seg(T, LAND + 150, 380));
        html.push(<ObaCounter key="sr" g={g} hex={k} art="sr" opacity={drop} lift={(1 - drop) * 26} scale={1.25 - 0.25 * drop} />);
        html.push(
          <HexNote key="srnote" g={g} hex={k} side={noteSide(g, k)} tone="hot">
            <b>{at.hex ? t('fx.oba.error.srTitle', { hex: label(at.hex) }) : t('fx.oba.live.srOffTitle')}</b>
            <span>{p['fromFfeC'] ? t('fx.oba.live.srFromFfeC') : at.hex ? t('fx.oba.error.srNote') : t('fx.oba.live.srOffNote')}</span>
            <small>{at.hex ? t('fx.oba.error.srRule') : t('fx.oba.live.srOffRule')}</small>
          </HexNote>,
        );
      }
      break;
    }
    case 'preRegReveal': {
      // C1.73: the AR stands in one of the battery's Pre-Registered hexes; it is shown as it is used (C1.731, C1.732).
      const hex = p['hex'] as HexId;
      const a = easeOut(seg(T, 0, 500));
      html.push(<ObaCounter key="ar-b" g={g} hex={hex} art="ar" />);
      board.push(<HexMark key="prereg" g={g} hex={hex} stroke="#ffd34a" width={3.5} glow="#ffd34a" dash="6 4" opacity={a} />);
      html.push(
        <HexNote key="prereg-note" g={g} hex={hex} side={noteSide(g, hex)} tone="hot">
          <b>{t('fx.oba.live.preRegTitle', { hex: label(hex) })}</b>
          <span>{p['direct'] ? t('fx.oba.live.preRegDirect', { mission: missionName(String(p['direct'])) }) : t('fx.oba.live.preRegNote')}</span>
          <small>{t('fx.oba.live.preRegRule')}</small>
        </HexNote>,
      );
      break;
    }
    case 'ffeIncoming':
    case 'ffeImpact':
    case 'rocketImpact':
    case 'barrageImpact':
    case 'ffeSettle':
    case 'smokeBloom':
    case 'ffeResult': {
      // C1.5: the battery's FFE over its Blast Area: the whistle, the rounds one hex after another, then each hex's DR.
      const at = p['at'] as ObaPos;
      const area = (p['area'] as HexId[] | undefined) ?? [];
      const type = typeOf(env, p);
      const f: ObaFfe = { at, stage: (p['stage'] as 1 | 2 | 'C') ?? 1, type, ...(p['rocket'] ? { rocket: true as const } : rocketOf(env, p['battery'])), ...grainOf(env, p) };
      const k = posKey(at);
      drawFfe(g, env, f, board, html, 'fire');
      if (cur.kind === 'ffeIncoming') {
        const smoky = isSmokeType(type);
        board.push(
          <BoardClip key="inc" g={g} id="inc">
            <Incoming g={g} hexes={area} p={seg(T, 0, OBA_BEAT_MS.ffeIncoming.full)} {...(smoky ? { color: '#e6e6dc' } : type === 'harass' ? { color: '#5a8cff' } : {})} />
          </BoardClip>,
        );
        const bdef = obaBattery(env, String(p['battery']));
        const fp = isBarrageType(type) ? (bdef ? (barrageFp(bdef.caliber) ?? 0) : 0) : type === 'harass' ? (obaBattery(env, String(p['battery'])) ? (harassFp(obaBattery(env, String(p['battery']))!.caliber) ?? 0) : 0) : Number((p['hexes'] as FfeHexRoll[] | undefined)?.find((h) => !h.ch)?.column ?? firstColumn(env, p));
        html.push(
          <HexNote key="inc-note" g={g} hex={k} side={noteSide(g, k)} tone="hot">
            <b>{type === 'he' ? t('fx.oba.ffe.incoming') : missionName(type)}</b>
            <span>{type === 'barrage' ? t('fx.oba.live.barrageFireNote', { stage: stageLabel(f.stage), fp, n: area.length }) : type === 'smokeBarrage' || type === 'wpBarrage' ? t('fx.oba.live.smokeBarrageFireNote', { stage: stageLabel(f.stage), mission: missionName(type), n: area.length }) : f.rocket ? t('fx.oba.live.rocketFireNote', { stage: stageLabel(f.stage), fp }) : type === 'smoke' ? t('fx.oba.live.smokeFireNote', { stage: stageLabel(f.stage) }) : type === 'wp' ? t('fx.oba.live.wpFireNote', { stage: stageLabel(f.stage) }) : type === 'harass' ? t('fx.oba.live.harassFireNote', { stage: stageLabel(f.stage), fp }) : t('fx.oba.live.ffeFireNote', { stage: stageLabel(f.stage), fp })}</span>
            <small>{f.creeping ? t('fx.oba.live.creepingRule') : isBarrageType(type) ? t('fx.oba.live.barrageRule') : f.rocket ? t('fx.oba.live.rocketRule') : type === 'he' ? t('fx.oba.live.ffeFireRule') : type === 'harass' ? t('fx.oba.live.harassRule') : t('fx.oba.live.smokeRule')}</small>
          </HexNote>,
        );
      }
      if (cur.kind === 'smokeBloom') {
        // C1.71: SMOKE (or WP) blooms in each Blast Area hex it is placed in.
        const placed = (p['smoke'] as HexId[] | undefined) ?? area;
        placed.forEach((h, i) => board.push(<Puff key={`pf${h}`} g={g} hex={h} p={Math.min(0.62, seg(T, i * 90, OBA_BEAT_MS.smokeBloom.full * 0.8))} kind={isWpType(type) ? 'wp' : 'smoke'} seed={i * 2 + 1} />));
        const barred = (p['barred'] as HexId[] | undefined) ?? [];
        if (barred.length)
          html.push(
            <HexNote key="barred" g={g} hex={barred[0]!} side={noteSide(g, barred[0]!)} tone="neutral">
              <b>{t('fx.oba.live.smokeBarredTitle')}</b>
              <span>{t('fx.oba.live.smokeBarred', { n: barred.length })}</span>
            </HexNote>,
          );
      }
      if (cur.kind === 'ffeImpact' || cur.kind === 'rocketImpact' || cur.kind === 'barrageImpact') {
        // E12.11: a Barrage's rounds walk down its line from one Barrage counter to the other (its area is in line order).
        // The hex whose round lands in this beat flashes; the burst itself plays on the board (`obaRound`).
        const i = plays.filter((x) => x.payload === p && x.kind === cur.kind && x.start <= cur.start).length - 1;
        const hex = area[i];
        const prev = area[i - 1];
        board.push(
          <BoardClip key="hits" g={g} id="hits">
            {hex && <HexMark g={g} hex={hex} fill="#fff1c8" opacity={0.6 * (1 - easeOut(progress))} k={0.98} />}
            {prev && <HexMark g={g} hex={prev} fill="#ffd9a0" opacity={0.25 * (1 - progress)} k={0.98} />}
          </BoardClip>,
        );
      }
      if (cur.kind === 'ffeSettle')
        board.push(
          <BoardClip key="dust" g={g} id="dust">
            <g opacity={0.35 * (1 - easeOut(progress))}>{area.map((h) => <HexMark key={h} g={g} hex={h} fill="#c9b79a" opacity={0.5} k={0.96} />)}</g>
          </BoardClip>,
        );

      if (cur.kind === 'ffeResult') {
        const rolls = (p['hexes'] as FfeHexRoll[] | undefined) ?? [];
        // A large Blast Area (Harassing Fire's 19 hexes, C1.72), or any at a zoom where the labels would meet: a compact badge
        // on each hex, and one note listing the hexes where something was hit.
        if (compactResults(g, rolls.length)) {
          drawCompactResults(g, env, rolls, type, T, k, f, html);
          break;
        }
        rolls.forEach((r, i) => {
          const locs = r.locs.length ? r.locs : [{ loc: r.hex, drm: 0, final: r.dice[0] + r.dice[1], result: '—' }];
          const worst = locs.reduce((a, b) => (RANK(b.result) > RANK(a.result) ? b : a), locs[0]!);
          if (isWpType(type)) {
            // C1.71, C3.76: the hex's resolution DR, then the WP NMC of every vulnerable unit in it.
            html.push(<HexResult key={`r${r.hex}`} g={g} hex={r.hex} p={clamp01(seg(T, i * 120, OBA_BEAT_MS.ffeResult.full - i * 120) * 0.95)} dice={r.dice} final={r.dice[0] + r.dice[1]} text={t('fx.oba.ffe.wpNmc') + (r.ch ? ` · ${t('fx.oba.live.ffeCh')}` : '')} sub={t('fx.oba.ffe.wpSub')} tone="bad" />);
            return;
          }
          const text = ftResultWord(worst.result) + (r.ch ? ` · ${t('fx.oba.live.ffeCh')}` : '');
          const sub = locs.length > 1 ? locs.map((l) => `${t('fx.oba.live.ffeLevel', { level: levelOf(l.loc) })} ${ftResultWord(l.result)}`).join(' · ') : t('fx.oba.live.ffeSub', { column: r.column, drm: drmText(worst.drm) });
          html.push(<HexResult key={`r${r.hex}`} g={g} hex={r.hex} p={clamp01(seg(T, i * 120, OBA_BEAT_MS.ffeResult.full - i * 120) * 0.95)} dice={r.dice} final={worst.final} text={text} sub={sub} tone={resultTone(worst.result)} />);
        });
        if (!rolls.length)
          html.push(
            <HexNote key="empty" g={g} hex={k} side={noteSide(g, k)} tone="neutral">
              <b>{t('fx.oba.live.ffeResolved', { stage: stageLabel(f.stage), hex: posLabel(env, at) })}</b>
              <span>{t('fx.oba.live.ffeNobody')}</span>
            </HexNote>,
          );
      }
      break;
    }
    case 'ffeFlip': {
      const at = p['at'] as ObaPos;
      const k = posKey(at);
      const to = p['to'] as 1 | 2 | 'C';
      const a = seg(T, 100, 600);
      // The counter turns over to its next face (FFE:1 → FFE:2 → FFE:C).
      drawFfe(g, env, { at, stage: a < 0.5 ? (p['from'] as 1 | 2 | 'C') : to, type: typeOf(env, p), ...rocketOf(env, p['battery']), ...grainOf(env, p) }, board, html, 'flip', 1, { deg: 180 * easeInOut(a), lift: Math.sin(Math.PI * a) * 14 });
      html.push(
        <HexNote key="flipnote" g={g} hex={k} side={noteSide(g, k)} tone="neutral">
          <b>{to === 2 ? t('fx.oba.ffe.toFfe2') : t('fx.oba.ffe.toFfeC')}</b>
          <span>{to === 2 ? t('fx.oba.ffe.toFfe2Note') : t('fx.oba.ffe.toFfeCNote')}</span>
        </HexNote>,
      );
      break;
    }
    case 'ffeEnter': {
      // C1.51: a unit entering the Blast Area is attacked there, its own DR.
      const hex = p['hex'] as HexId;
      const hit = cur.len >= OBA_BEAT_MS.ffeEnter.full ? 700 : 250;
      const shown = missionsShown(env, plays, now)[String(p['battery'])]?.ffe ?? batteryState(env, String(p['battery'])).ffe;
      if (shown) drawFfe(g, env, shown, board, html, 'enter');
      board.push(<HexMark key="enter" g={g} hex={hex} stroke="#ff7a2f" width={3} glow="#ff7a2f" opacity={T < hit ? 0.5 + 0.5 * Math.sin(T / 80) : 1} />);
      const result = String(p['result']);
      const wp = p['type'] === 'wp';
      if (T > hit) html.push(<HexResult key="er" g={g} hex={hex} p={seg(T, hit + 200, OBA_BEAT_MS.ffeEnter.full - hit)} dice={p['dice'] as [number, number]} final={Number(p['final'])} text={(wp ? t('fx.oba.ffe.wpNmc') : ftResultWord(result)) + (p['ch'] ? ` · ${t('fx.oba.live.ffeCh')}` : '')} sub={wp ? t('fx.oba.ffe.wpSub') : t('fx.oba.live.ffeSub', { column: Number(p['column']), drm: drmText(Number(p['drm'])) })} tone={wp ? 'bad' : resultTone(result)} />);
      html.push(
        <HexNote key="ennote" g={g} hex={hex} side={noteSide(g, hex)} tone="hot">
          <b>{t('fx.oba.ffe.enterTitle')}</b>
          <span>{p['how'] === 'rout' ? t('fx.oba.live.ffeEnterRout', { hex: label(hex) }) : p['how'] === 'advance' ? t('fx.oba.live.ffeEnterAdvance', { hex: label(hex) }) : t('fx.oba.live.ffeEnterMove', { hex: label(hex) })}</span>
          <small>{t('fx.oba.live.ffeEnterRule')}</small>
        </HexNote>,
      );
      break;
    }
    case 'ffeLand': {
      const at = p['at'] as ObaPos;
      const k = posKey(at);
      const from = p['from'];
      const e = easeOut(seg(T, 0, 500));
      const f: ObaFfe = { at, stage: (p['stage'] as 1 | 2 | 'C') ?? 1, type: typeOf(env, p), ...rocketOf(env, p['battery']), ...grainOf(env, p) };
      const wasPos = p['was'] as ObaPos | undefined;
      // E12.74: a Creeping Barrage creeps forward along its Hex Grain: an arrow from the hex it stood in.
      if (p['creeping'] && from === 'move' && wasPos?.hex && at.hex) board.push(<CreepArrow key="creep" g={g} from={wasPos.hex} to={at.hex} p={easeOut(seg(T, 0, 700))} />);
      if (from === 'sr' || from === 'ffeC' || from === 'direct') drawFfe(g, env, f, board, html, 'land', e, { deg: 180 * easeInOut(seg(T, 0, 600)), lift: Math.sin(Math.PI * seg(T, 0, 600)) * 14 });
      else {
        // A FFE Corrected: it lifts from its hex and settles on the new one (C1.4).
        const was = p['was'] as ObaPos | undefined;
        if (was && T < 500) html.push(<ObaCounter key="was" g={g} hex={posKey(was)} art={artOf(f.stage)} opacity={1 - e} lift={e * 20} />);
        drawFfe(g, env, f, board, html, 'land', e);
      }
      html.push(
        <HexNote key="ffenote" g={g} hex={k} side={noteSide(g, k)} tone="hot">
          <b>{t('fx.oba.live.ffeTitle', { hex: posLabel(env, at) })}</b>
          <span>{p['creeping'] ? (from === 'move' ? t('fx.oba.live.creepMoved') : t('fx.oba.live.creepPlaced')) : from === 'move' ? t('fx.oba.live.ffeMoved') : from === 'direct' ? (p['mistaken'] ? t('fx.oba.live.ffeMistaken') : p['rocket'] ? t('fx.oba.live.ffeRocket') : t('fx.oba.live.ffeDirect', { mission: missionName(f.type) })) : f.type === 'he' ? t('fx.oba.live.ffeNote') : t('fx.oba.live.ffeNoteType', { mission: missionName(f.type) })}</span>
          <small>{p['creeping'] ? t('fx.oba.live.creepingRule') : t('fx.oba.live.ffeRule')}</small>
        </HexNote>,
      );
      break;
    }
    case 'creepAdvance': {
      // E12.72: a pre-Game Turn's phase of the Creeping Barrage, before the first Game Turn.
      const ffe = missionsShown(env, plays, now)[String(p['battery'])]?.ffe ?? batteryState(env, String(p['battery'])).ffe;
      const hex = ffe?.at.hex;
      if (!hex) break;
      const a = easeOut(seg(T, 0, 400));
      board.push(<HexMark key="creep-pulse" g={g} hex={hex} stroke="#ff9a4a" width={3} glow="#ff9a4a" opacity={a * (0.6 + 0.4 * Math.sin(T / 120))} />);
      html.push(
        <HexNote key="creep-note" g={g} hex={hex} side={noteSide(g, hex)} tone="hot">
          <b>{t('fx.oba.live.creepPreGameTitle', { n: Number(p['turn']) })}</b>
          <span>{p['phase'] === 'DFPh' ? t('fx.oba.live.creepPreGameDfph') : t('fx.oba.live.creepPreGamePfph')}</span>
          <small>{t('fx.oba.live.creepPreGameRule')}</small>
        </HexNote>,
      );
      break;
    }
    case 'creepLift': {
      // E12.76: the Creeping Barrage Lifts: its FFE and Barrage counters come off.
      // Its counters came off just before (the removal's own beat): the note stands where they were.
      const off = [...plays].reverse().find((x) => x.type === 'asl.oba.removed' && x.payload['battery'] === p['battery'] && x.start <= cur.start);
      const at = ((off?.payload['off'] as { at: ObaPos }[] | undefined) ?? [])[0]?.at;
      const hex = at?.hex;
      if (hex) board.push(<HexMark key="lift-ring" g={g} hex={hex} stroke="#e6e6dc" width={2.5} dash="4 5" opacity={1 - easeIn(seg(T, 400, 900))} />);
      if (hex)
        html.push(
          <HexNote key="lift-note" g={g} hex={hex} side={noteSide(g, hex)} tone="neutral">
            <b>{t('fx.oba.live.creepLiftTitle')}</b>
            <span>{p['why'] === 'turns' ? t('fx.oba.live.creepLiftTurns', { n: Number(p['used'] ?? 0) }) : t('fx.oba.live.creepLiftNoCorrection')}</span>
            <small>{t('fx.oba.live.creepLiftRule')}</small>
          </HexNote>,
        );
      break;
    }
    case 'timing': {
      // E12.72: the Creeping Barrage's Timing dr, halved (FRU) into its pre-Game Turns; shown at its Pre-Registered hex to
      // its owner only (the record is secret: the opponent's view holds no hex, and the card tells the dr).
      const c = batteryState(env, String(p['battery'])).creeping;
      const hex = c?.hex;
      if (!hex) break;
      html.push(
        <RollBox key="timing" g={g} hex={hex} tone="bad">
          <span className="or-label">{t('fx.oba.live.timingLabel')}</span>
          <span className="or-row">
            <StillDie value={Number(p['dr'])} colored t={T} land={650} size={26} />
          </span>
          {T >= 700 && <span className="or-result plain">{t('fx.oba.live.timingWord', { n: Number(p['pre']) })}</span>}
        </RollBox>,
      );
      break;
    }
  }
}

/**
 * A Creeping Barrage as its owner recorded it (E12.71): its Pre-Registered hex and Barrage line, the path along its Hex
 * Grain, and the Aiming Hex. Drawn only from a view that holds the record (the opponent's has no hex, `viewBattery`).
 */
export function drawCreepRecord(g: Geom, env: QueryEnv, rec: { hex: HexId; grain: BarrageGrain; aim?: HexId; path?: HexId[] }, board: ReactNode[], html: ReactNode[], key: string, opacity = 1) {
  const line = blastArea(env, { ...(env.statics as { map: { hex(id: HexId): { cube: { q: number; r: number; s: number } } | undefined } }).map.hex(rec.hex)!.cube, hex: rec.hex }, 'barrage', rec.grain);
  board.push(
    <g key={`${key}-line`} opacity={opacity}>
      {(rec.path ?? []).map((h) => (
        <HexMark key={`p${h}`} g={g} hex={h} stroke="#ff9a4a" width={1.5} dash="2 5" k={0.7} opacity={0.6} />
      ))}
      {line.map((h) => (
        <HexMark key={h} g={g} hex={h} fill="#ff9a4a" opacity={0.14} k={0.98} />
      ))}
      <HexMark g={g} hex={rec.hex} stroke="#ffd34a" width={3} glow="#ffd34a" />
      {rec.aim && <HexMark g={g} hex={rec.aim} stroke="#ff9a4a" width={2.5} dash="3 4" k={0.8} glow="#ff9a4a" />}
    </g>,
  );
  if (rec.aim)
    html.push(
      <div key={`${key}-aim`} className="oba-prereg-tag aim" style={tagAt(g, rec.aim)}>
        {t('fx.oba.live.aimTag')}
      </div>,
    );
}

const tagAt = (g: Geom, hex: HexId) => {
  const o = g.c(hex);
  return o ? { left: o.x, top: o.y - g.R * 1.05 } : { display: 'none' };
};

/** Every side's own Creeping Barrage record while it creeps: its Aiming Hex marked (E12.71), seen only by its owner. */
export function drawCreepAims(g: Geom, env: QueryEnv, board: ReactNode[], html: ReactNode[]) {
  for (const def of obaBatteries(env)) {
    const c = batteryState(env, def.id).creeping;
    // The opponent's view of a Creeping Barrage holds no record (`viewBattery`): nothing to draw.
    if (!c || c.lifted || !c.hex || !c.steps || c.length === undefined) continue;
    const aim = aimOf(env, c).hex;
    if (!aim) continue;
    board.push(<HexMark key={`aim-${def.id}`} g={g} hex={aim} stroke="#ff9a4a" width={2.5} dash="3 4" k={0.8} glow="#ff9a4a" />);
    html.push(
      <div key={`aim-tag-${def.id}`} className="oba-prereg-tag aim" style={tagAt(g, aim)}>
        {t('fx.oba.live.aimTag')}
      </div>,
    );
  }
}

const drmText = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '±0');
const levelOf = (loc: string) => (loc.includes(':') ? loc.split(':')[1]! : '0');
/** The battery's IFT column (C.6) when every hex was a CH or none was rolled. */
const firstColumn = (env: QueryEnv, p: Record<string, unknown>) => {
  const def = obaBattery(env, String(p['battery']));
  return def ? obaFp(def.caliber).fp : 0;
};

// ---------------------------------------------------------------- choosing the hex

export interface ObaPick {
  battery: string;
  /**
   * An AR for a new SR (C1.3), a Correction (C1.4), or a Correction predesignated for Conversion (C1.332); an IR's hex
   * (E1.932: `battery` a mortar's id for the mortar's own IR), or the Observation Plane's edge hex and target (E7.61),
   * drawn and checked by `irPick`; a Starshell's hex (E1.922: `battery` its firer's id); the edge hex a Mistaken Attack's controller moves the plane to (E7.62).
   */
  mode: 'ar' | 'correct' | 'correctConvert' | 'ir' | 'mortarIr' | 'starshell' | 'planeEdge' | 'planeTarget' | 'planeMove';
  /** The Fire Mission announced with it (C1.7): a Correction to Convert, or an AR straight to a FFE:1 (C1.731). */
  mission?: ObaMissionType;
  /** The plane's edge hex, once chosen (E7.61). */
  edge?: HexId;
  /** An IR's hex chosen where both methods may place it (E1.932): the method is asked next. */
  hex?: HexId;
}

/** What a hex would be for the pick: null if it may be chosen, else the reason. */
export type PickCheck = (hex: HexId) => string | null;

/**
 * The hex being chosen for an AR or a Correction. Before the AR is down nothing depends on the Observer's LOS (A6.11): the
 * reach of a Correction, the most an error may stray from the hovered hex, the Accuracy dr needed (the Hindrance drm are
 * not shown: they are read along the LOS once the AR is placed).
 */
export function drawPick(g: Geom, env: QueryEnv, pick: ObaPick, hover: HexId | null, check: PickCheck, board: ReactNode[], html: ReactNode[]) {
  const label = hexNamer(env);
  const st = batteryState(env, pick.battery);
  const def = obaBattery(env, pick.battery);
  if (!def) return;
  const from = pick.mode === 'ar' ? undefined : (st.sr ?? st.ffe?.at);
  const ffe = pick.mode !== 'ar' && !st.sr && !!st.ffe;
  const reach = ffe ? FFE_REACH : SR_REACH;
  const all = [...(env.statics as { map: { hexes(): Iterable<{ id: HexId }> } }).map.hexes()].map((h) => h.id);
  const cube = (h: HexId) => (env.statics as { map: { hex(id: HexId): { cube: { q: number; r: number; s: number } } | undefined } }).map.hex(h)?.cube;
  const dist = (a: ObaPos, h: HexId) => {
    const c = cube(h);
    return c ? Math.max(Math.abs(a.q - c.q), Math.abs(a.r - c.r), Math.abs(a.s - c.s)) : Infinity;
  };
  // C1.73: the battery's own Pre-Registered hexes, while its side chooses where to call it.
  const pre = new Set(st.preReg?.hexes ?? []);
  for (const h of pre) board.push(<HexMark key={`pre${h}`} g={g} hex={h} stroke="#ffd34a" width={2.5} dash="6 4" glow="#ffd34a" opacity={0.85} />);
  if (pick.mode === 'ar' && pick.mission) board.push(<Shade key="shade" g={g} hexes={all.filter((h) => !pre.has(h))} opacity={0.4} />);
  const hexDist = (a: HexId, b: HexId) => {
    const c = cube(a);
    return c ? dist(c as ObaPos, b) : Infinity;
  };
  // E7.62: a Mistaken Attack's Correction goes toward the unit it fell on or the original AR: those hexes are marked, and
  // only the hexes within reach that are nearer one of them are left unshaded.
  const goals = pick.mode === 'correct' && st.ffe?.mistaken ? mistakenGoals(env, pick.battery) : [];
  for (const h of goals) {
    board.push(<HexMark key={`goal${h}`} g={g} hex={h} stroke="#7fd4ff" width={3} dash="4 4" glow="#7fd4ff" />);
    html.push(
      <HexNote key={`goalNote${h}`} g={g} hex={h} side={noteSide(g, h)}>
        <b>{t('fx.oba.live.mistakenGoal', { hex: label(h) })}</b>
      </HexNote>,
    );
  }
  if (from) {
    const within = all.filter((h) => dist(from, h) <= reach && (!goals.length || goals.some((x) => hexDist(x, h) < dist(from, x))));
    const set = new Set(within);
    board.push(<Shade key="shade" g={g} hexes={all.filter((h) => !set.has(h))} opacity={0.4} />);
    board.push(<Region key="reach" g={g} env={env} hexes={within} stroke="#f0cf72" width={2.5} dash="10 6" glow="rgba(240,207,114,0.7)" inner />);
  }
  if (!hover) return;
  const why = check(hover);
  if (why) {
    board.push(<HexMark key="hv" g={g} hex={hover} stroke="#ff5f55" width={3} fill="rgba(255,95,85,0.12)" glow="#ff5f55" />);
    html.push(
      <HexNote key="note" g={g} hex={hover} side={noteSide(g, hover)} tone="bad">
        <b>{t('fx.oba.live.pickNo', { hex: label(hover) })}</b>
        <span>{why}</span>
      </HexNote>,
    );
    return;
  }
  board.push(<HexMark key="hv" g={g} hex={hover} stroke="#f0cf72" width={3} fill="rgba(240,207,114,0.16)" glow="#f0cf72" />);
  const lines: ReactNode[] = [];
  const preHere = pre.has(hover) && !!st.preReg?.fixed && !st.preReg.void;
  const need = preHere ? 4 : accuracyOf(env, def);
  let convertDrm = 0;
  if (from) {
    const d = dist(from, hover);
    const fa = g.c(posKey(from));
    const b = g.c(hover);
    if (fa && b) board.push(<line key="corr" x1={fa.x} y1={fa.y} x2={b.x} y2={b.y} stroke="#f0cf72" strokeWidth={3} strokeDasharray="2 7" strokeLinecap="round" />);
    const cap = Math.ceil(d / 3);
    // C1.4: an error strays at most one hex for each multiple of three hexes Corrected (FRU).
    const capHexes = all.filter((h) => {
      const c = cube(h);
      const hc = cube(hover)!;
      return c && Math.max(Math.abs(c.q - hc.q), Math.abs(c.r - hc.r), Math.abs(c.s - hc.s)) <= cap;
    });
    board.push(<Region key="cap" g={g} env={env} hexes={capHexes} stroke="#ff9a4a" width={2.5} opacity={0.65 + 0.35 * Math.sin(performance.now() / 300)} glow="#ff7a2f" />);
    lines.push(<span key="d">{t('fx.oba.live.pickDist', { n: d })}</span>);
    lines.push(<span key="cap">{t('fx.oba.live.pickCap', { n: cap })}</span>);
    if (pick.mode === 'correctConvert') {
      convertDrm = d >= 13 ? 2 : d >= 7 ? 1 : 0;
      lines.push(<span key="cv">{t('fx.oba.live.pickConvert', { drm: convertDrm })}</span>);
    }
  }
  if (preHere) lines.push(<span key="pre">{pick.mission ? t('fx.oba.live.preRegDirect', { mission: missionName(pick.mission) }) : t('fx.oba.live.preRegNote')}</span>);
  if (pick.mission && pick.mode === 'correctConvert') lines.push(<span key="m">{missionName(pick.mission)}</span>);
  // C1.732: in a Pre-Registered hex an Original dr ≤ 4, so no drm of any kind (C1.62 EXC: no Hindrance drm).
  lines.push(<small key="acc">{preHere ? t('fx.oba.live.pickAccuracyPreReg') : need <= 0 ? t('fx.oba.live.accNever') : 1 + convertDrm > need ? t('fx.oba.live.pickNoAccuracy') : t('fx.oba.live.pickAccuracy', { need, drm: convertDrm ? `, +${convertDrm}` : '' })}</small>);
  lines.push(<small key="los">{t('fx.oba.live.pickLos')}</small>);
  html.push(<ObaCounter key="ghost" g={g} hex={hover} art="ar" ghost lift={10 + Math.sin(performance.now() / 260) * 3} opacity={0.92} />);
  html.push(
    <HexNote key="note" g={g} hex={hover} side={noteSide(g, hover)} tone="good">
      <b>{pick.mode === 'ar' ? t('fx.oba.ar.noteTitle', { hex: label(hover) }) : ffe ? t('fx.oba.correct.ffeTitle', { n: from ? dist(from, hover) : 0 }) : t('fx.oba.correct.title', { n: from ? dist(from, hover) : 0 })}</b>
      {lines}
    </HexNote>,
  );
}

/** The hexes being recorded as Pre-Registered (C1.73), each ringed; the hovered one shown as the next. */
export function drawPreRegRecording(g: Geom, _env: QueryEnv, hexes: HexId[], hover: HexId | null, board: ReactNode[], html: ReactNode[]) {
  for (const h of hexes) {
    board.push(<HexMark key={`rec${h}`} g={g} hex={h} stroke="#ffd34a" width={3} fill="rgba(255,211,74,0.14)" glow="#ffd34a" />);
    html.push(<ObaCounter key={`rec-ar${h}`} g={g} hex={h} art="ar" ghost opacity={0.8} />);
  }
  if (hover && !hexes.includes(hover)) board.push(<HexMark key="rec-hover" g={g} hex={hover} stroke="#ffd34a" width={2} dash="4 4" opacity={0.7} />);
}

/** What the seat is recording on the map before setup (E12.2, E12.71), or choosing for a Creeping Barrage (E12.74). */
export interface ObaRecording {
  /** The Barrage hexes picked around the Pre-Registered hexes (E12.2). */
  barrage?: HexId[];
  /** The Pre-Registered hex whose Barrage hexes are being picked now. */
  barrageAt?: HexId;
  /** Each Creeping Barrage record as it stands, with its path to the Aiming Hex (E12.71). */
  creep?: { hex: HexId; grain: BarrageGrain; aim: HexId; path?: HexId[] }[];
  /** The hexes a Creeping Barrage may Correct to, its owner to choose (E12.74): the rest of the map is shaded. */
  choose?: HexId[];
}

export function drawRecording(g: Geom, env: QueryEnv, rec: ObaRecording, board: ReactNode[], html: ReactNode[]) {
  if (rec.barrageAt) board.push(<HexMark key="bar-at" g={g} hex={rec.barrageAt} stroke="#ff9a4a" width={3.5} glow="#ff9a4a" />);
  for (const h of rec.barrage ?? []) board.push(<HexMark key={`bar-rec${h}`} g={g} hex={h} stroke="#ff9a4a" width={2.5} fill="rgba(255,154,74,0.16)" dash="5 3" />);
  (rec.creep ?? []).forEach((c, i) => drawCreepRecord(g, env, c, board, html, `creep${i}`));
  if (rec.choose?.length) {
    const all = [...(env.statics as { map: { hexes(): Iterable<{ id: HexId }> } }).map.hexes()].map((h) => h.id);
    const ok = new Set(rec.choose);
    board.push(<Shade key="choose-shade" g={g} hexes={all.filter((h) => !ok.has(h))} opacity={0.4} />);
    for (const h of rec.choose) board.push(<HexMark key={`choose${h}`} g={g} hex={h} stroke="#f0cf72" width={3} fill="rgba(240,207,114,0.16)" glow="#f0cf72" />);
  }
}

