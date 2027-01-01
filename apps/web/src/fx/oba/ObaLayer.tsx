import { useEffect, useRef, useState, type MutableRefObject, type ReactNode, type RefObject } from 'react';
import type { Action, HexId, QueryEnv, SideId } from '@asl/engine';
import { OBA_AR_ACTION, OBA_BEAT_MS, arIllegal, correctIllegal, obaDirector, OBA_CORRECT_ACTION, batteryState, cardSnap, contactValue, hexNamer, isPhoneDef, obaBattery, obaFp, obaNationality, pieceLabel, planeHex, sideNameOf, type ObaCardSnap, type ObaFfe, type ObaPos } from '@asl/rules';
import { counterImage, markerImage } from '../../game/assets';
import { t } from '../../i18n';
import type { FxLevel } from '../settings';
import type { ObaPlay } from '../useGameFx';
import { BatteryCard, type CardState } from './BatteryCard';
import { ChitFace } from './ChitFace';
import { DRAW_TIMES, DrawSpotlight, DrawTray, isExtra, type DrawOutcome } from './ChitDraw';
import { allHexes, readGeom, type P } from './obaGeom';
import { MISSION_KINDS, drawCreepAims, drawMissionBeat, drawPreRegRecording, drawRecording, type ObaRecording, missionName, drawMissions, drawPick, ftResultWord, isFfeKind, missionsShown, posLabel, type MissionShown, type ObaPick } from './ObaMission';
import { YourCall } from '../Overlays';
import { RadioWaves } from './ObaBoardFx';
import { drawBombardBeat, isBombardKind } from './Bombardment';
import { batteryName, bombardAreaName } from './obaLabels';
import { NIGHT_KINDS, clamp01, seg, wobble } from './obaTiming';
import { EXTRA_MODES, drawExtraPick, extraPickOpen, extraPickPrompt, extraPickStep, irAction, irMethodsAt, methodButton, methodText, pickSide, type ExtraPick } from './irPick';
import { nightToast } from '../night/nightToast';
import './oba.css';

/*
 * Offboard Artillery as it is played (ASLRB C1.2-C1.4, C1.63): the battery card while a Radio Contact DR, a Battery Access
 * draw or a step of the request sequence plays, the radio waves over the Observer as the dice tumble, the draw itself (in
 * the middle of the screen at Full, "Spotlight"; in a tray under the card at Fast, "Tabletop"; as toasts with effects
 * Off), the SR and FFE counters on the map, and the hex being chosen for an AR or a Correction. Each beat is of its kind's
 * length (`OBA_BEAT_MS`, the rules' table the server's clock counts too), so both screens play it together. The choices
 * are on the wheel; the hex of an AR is clicked on the map.
 */

/** How long the card stays up after the last beat (ms), showing where the battery now stands. */
const LINGER = 2600;
/** How long an Off toast stays (ms). */
const OFF_HOLD = 6000;

/** The game screen's way in: the AR or Correction pick started from the wheel, and the map's pointer while it lasts. */
export interface ObaLiveHooks {
  pick(p: ObaPick | null): void;
  picking(): ObaPick | null;
  /** The pointer over a hex: true while a hex is being chosen (no stack card then). */
  hover(hex: HexId | null): boolean;
  /** A click on the map: true if it was taken. */
  click(hex: HexId): boolean;
}

type Submit = Omit<Action, 'side' | 'decisionId'>;

interface Props {
  env: QueryEnv;
  paneRef: RefObject<HTMLDivElement | null>;
  level: FxLevel;
  plays: ObaPlay[];
  /** The seat's side (null: hotseat or a spectator, who sees both). */
  mySide: SideId | null;
  /** The board's hex-to-screen mapping. */
  toClient?: RefObject<((id: HexId) => P | null) | null>;
  hooks?: MutableRefObject<ObaLiveHooks | null>;
  /** The session's validation (null: allowed) and submission, for the hex clicked. */
  check?(a: Submit): string | null;
  run?(a: Submit): void;
  /** The hexes being recorded as Pre-Registered (ASLRB C1.73), while the seat records them. */
  preReg?: HexId[] | undefined;
  /** The Barrage hexes and Creeping Barrage record being made (E12.2, E12.71), or a Creeping Barrage's hexes to choose from (E12.74). */
  recording?: ObaRecording | undefined;
}

const isExtraPick = (p: ObaPick): p is ObaPick & ExtraPick => EXTRA_MODES.has(p.mode);

const pickAction = (pick: ObaPick, hex: HexId): Submit =>
  pick.mode === 'ar'
    ? { type: OBA_AR_ACTION, battery: pick.battery, hex, ...(pick.mission ? { direct: pick.mission } : {}) }
    : { type: OBA_CORRECT_ACTION, battery: pick.battery, hex, ...(pick.mode === 'correctConvert' ? { convert: true, mission: pick.mission ?? 'he' } : {}) };

const outcomeOf = (p: Record<string, unknown>): DrawOutcome => (p['extra'] ? (p['chit'] === 'red' ? 'extraRed' : 'extra') : p['lost'] ? 'red2' : p['chit'] === 'red' ? 'red' : 'black');
const isRed = (o: DrawOutcome) => o === 'red' || o === 'red2' || o === 'extraRed';

export function ObaLayer({ env, paneRef, level, plays: allPlays, mySide, toClient, hooks, check, run, preReg, recording }: Props) {
  // Night and the Observation Plane's beats (E1, E7.6) are drawn by the night layer; only their Off toasts are told here.
  const plays = allPlays.filter((x) => !NIGHT_KINDS.has(x.kind));
  const [, setTick] = useState(0);
  const [pick, setPick] = useState<ObaPick | null>(null);
  const [hover, setHover] = useState<HexId | null>(null);
  const now = performance.now();
  const last = plays[plays.length - 1];
  const live = !!last && !last.off && now < last.start + last.len + LINGER;
  const offLive = allPlays.some((x) => x.off && now < x.start + OFF_HOLD);
  const shownAll = missionsShown(env, plays, now);
  // While one of a FFE's beats plays, the beat draws its counter (flipping, under fire): the standing one steps aside.
  const ffeBeat = live ? plays.find((x) => !x.off && isFfeKind(x.kind) && x.start <= now && now < x.start + x.len) : undefined;
  const shown = ffeBeat ? withoutFfe(shownAll, String(ffeBeat.payload['battery'])) : shownAll;
  const anyShown = Object.keys(shown).length > 0;
  // A Bombardment's barrage (C1.81) shakes the camera too, as it rolls across the area.
  const bombBeat = live ? plays.find((x) => !x.off && x.kind === 'bombardImpact' && x.start <= now && now < x.start + x.len) : undefined;
  // The camera shakes as the rounds land (Full and Fast; never with Off or with reduced motion).
  const shake = ffeBeat && level !== 'off' && !reducedMotion() && (ffeBeat.kind === 'ffeImpact' || ffeBeat.kind === 'rocketImpact' || ffeBeat.kind === 'barrageImpact' || ffeBeat.kind === 'ffeSettle') ? shakeAt(ffeBeat, now, level) : bombBeat && level !== 'off' && !reducedMotion() ? shakeAt(bombBeat, now, level) : 0;
  useEffect(() => {
    const host = paneRef.current?.querySelector<HTMLElement>('.board-host');
    if (!host) return;
    host.style.transform = shake ? `translate(${shake.toFixed(1)}px, ${(shake * 0.55).toFixed(1)}px)` : '';
  });
  const anchor = useRef<HexId | null>(null);
  anchor.current ??= allHexes(env)[0] ?? null;
  const toClientFn = toClient?.current ?? null;
  // Redrawn every frame while a beat plays, the card lingers or a hex is chosen; while counters only stand on the map,
  // only when the map is panned or zoomed.
  useEffect(() => {
    if (!live && !offLive && !pick && !anyShown) return;
    let raf = 0;
    let sig = '';
    const loop = () => {
      if (live || offLive || pick) setTick((n) => (n + 1) % 1_000_000);
      else {
        const a = anchor.current ? readGeom(env, paneRef.current, anchor.current, toClient?.current) : null;
        const next = a ? `${a.c(anchor.current!)?.x.toFixed(1)},${a.c(anchor.current!)?.y.toFixed(1)},${a.R.toFixed(2)},${a.w},${a.h}` : '';
        if (next !== sig) {
          sig = next;
          setTick((n) => (n + 1) % 1_000_000);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [live, offLive, plays, pick, anyShown, env, paneRef, toClient]);

  // The pick lapses when its battery may no longer take it (another action taken, the phase over).
  const pickOk = !!pick && pickOpen(env, pick);
  const pickRef = useRef<ObaPick | null>(null);
  pickRef.current = pickOk ? pick : null;
  useEffect(() => {
    if (pick && !pickOk) setPick(null);
  }, [pick, pickOk]);
  useEffect(() => {
    if (!pick) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPick(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pick]);
  if (hooks)
    hooks.current = {
      pick: (p) => {
        setPick(p);
        setHover(null);
      },
      picking: () => pickRef.current,
      hover(hex) {
        if (!pickRef.current) return false;
        setHover(hex);
        return true;
      },
      click(hex) {
        const p = pickRef.current;
        if (!p || !run) return false;
        if (isExtraPick(p)) {
          // An IR's hex then its method (E1.932), the plane's edge hex then its target (E7.61).
          if (p.hex) return true;
          const step = extraPickStep(env, p, hex);
          if (step.next) setPick(step.next);
          if (step.submit && !check?.(step.submit)) {
            setPick(null);
            setHover(null);
            run(step.submit);
          }
          return true;
        }
        const a = pickAction(p, hex);
        if (check?.(a)) return true;
        setPick(null);
        setHover(null);
        run(a);
        return true;
      },
    };

  const g = anchor.current ? readGeom(env, paneRef.current, anchor.current, toClientFn) : null;
  const recordingOn = !!recording && (!!recording.barrage?.length || !!recording.barrageAt || !!recording.creep?.length || !!recording.choose?.length);
  const statics: ReactNode = g && (anyShown || pickRef.current || preReg || recordingOn) ? <MissionBoard g={g} env={env} shown={shown} pick={pickRef.current} hover={hover} check={check} preReg={preReg} recording={recordingOn ? recording : undefined} /> : null;
  const extra = pickRef.current && isExtraPick(pickRef.current) ? pickRef.current : null;
  const extraText = extra ? extraPickPrompt(env, extra) : null;
  const prompt = extra && extraText ? (
    <div className="oba-call">
      {extra.hex && run ? (
        // E1.932: both methods may place the IR in the hex chosen: method 2 first.
        <div className={`your-call side-${pickSide(env, extra) ?? 'ge'}`} role="status" aria-live="polite">
          <span className="yc-kicker">{t('fx.overlays.yourCall')}</span>
          <span className="yc-body">
            <span className="yc-title">{extraText.title}</span>
            <span className="yc-text">{extraText.text}</span>
          </span>
          {irMethodsAt(env, extra, extra.hex).map((m) => (
            <button
              key={m}
              className="primary ir-method"
              title={methodText(extra, m)}
              onClick={() => {
                const a = irAction(extra, extra.hex!, m);
                setPick(null);
                setHover(null);
                run(a);
              }}
            >
              {methodButton(m)}
            </button>
          ))}
          <button className="ghost" onClick={() => setPick(null)} title={t('fx.oba.live.pickStopHint')}>
            {t('fx.oba.live.pickStop')}
          </button>
        </div>
      ) : (
        <YourCall side={pickSide(env, extra) ?? 'ge'} who={null} title={extraText.title} text={extraText.text} action={{ label: t('fx.oba.live.pickStop'), onClick: () => setPick(null), hint: t('fx.oba.live.pickStopHint') }} />
      )}
    </div>
  ) : pickRef.current ? (
    <div className="oba-call">
      <YourCall
        side={obaBattery(env, pickRef.current.battery)?.side ?? 'ge'}
        who={null}
        title={pickRef.current.mode === 'ar' ? (pickRef.current.mission ? t('fx.oba.live.pickDirectTitle', { mission: missionName(pickRef.current.mission) }) : t('fx.oba.call.arTitle')) : batteryState(env, pickRef.current.battery).sr ? (pickRef.current.mode === 'correctConvert' ? t('fx.oba.live.pickConvertTitle') : t('fx.oba.call.correctTitle')) : t('fx.oba.call.correctFfeTitle')}
        text={pickRef.current.mode === 'ar' ? (pickRef.current.mission ? t('fx.oba.live.pickDirectText') : t('fx.oba.live.pickArText')) : batteryState(env, pickRef.current.battery).sr ? t('fx.oba.call.correctText') : t('fx.oba.call.correctFfeText')}
        action={{ label: t('fx.oba.live.pickStop'), onClick: () => setPick(null), hint: t('fx.oba.live.pickStopHint') }}
      />
    </div>
  ) : null;

  if (offLive && level === 'off')
    return (
      <>
        {statics}
        {prompt}
        <OffToasts env={env} plays={allPlays.filter((x) => x.off && now < x.start + OFF_HOLD)} />
      </>
    );
  if (!live || !last)
    return statics || prompt ? (
      <>
        {statics}
        {prompt}
      </>
    ) : null;
  // The beat playing (the newest that has started), else the last one, ended, its outcome held.
  const cur = [...plays].reverse().find((x) => !x.off && x.start <= now && now < x.start + x.len) ?? last;
  const playing = now < cur.start + cur.len;
  const p = cur.payload;
  if (isBombardKind(cur.kind)) {
    // A Bombardment before play (C1.8): no battery and no card, only the board.
    const board: ReactNode[] = [];
    const html: ReactNode[] = [];
    if (g && playing) drawBombardBeat(g, env, plays, cur, seg(now - cur.start, 0, cur.len), board, html);
    return (
      <>
        {statics}
        {playing && (
          <div className="oba-mock oba-live">
            {g && board.length > 0 && (
              <svg className="oba-board" width={g.w} height={g.h} aria-hidden="true">
                {board}
              </svg>
            )}
            <div className="oba-board-html">{html}</div>
          </div>
        )}
        {prompt}
      </>
    );
  }
  const def = obaBattery(env, String(p['battery']));
  if (!def) return null;
  const mission = MISSION_KINDS.has(cur.kind);
  const now0 = cardSnap(batteryState(env, def.id));
  const before = (p['before'] as ObaCardSnap | undefined) ?? now0;
  const after = (p['after'] as ObaCardSnap | undefined) ?? now0;
  const opp = mySide !== null && mySide !== def.side;
  const progress = playing ? seg(now - cur.start, 0, cur.len) : 1;
  const speed = level === 'off' ? 'fast' : level;
  // A draw's payload names the battery and the chit; the Observer, the hex and the Contact value come from the battery's
  // last Contact play.
  const contactP = cur.kind === 'contact' ? p : ([...plays].reverse().find((x) => x.kind === 'contact' && x.payload['battery'] === def.id && x.start <= cur.start)?.payload ?? p);
  // The card names the mission the beats play from their first one (a FFE's beats lift it off the standing map, `shown`).
  let card = baseCard(env, def.id, contactP, playing ? before : after, beatMission(env, cur, progress, shownAll[def.id], plays));
  // The card steps to the map's right edge for a sequence whose hexes lie under its usual place (the map's top left).
  if (g && plays.some((x) => MISSION_KINDS.has(x.kind) && x.payload['battery'] === def.id && missionHexes(x.payload).some((h) => underCard(g.c(h))))) card.dock = 'right';
  let overlay: ReactNode = null;
  const board: ReactNode[] = [];
  const html: ReactNode[] = [];

  if (mission) {
    if (g) drawMissionBeat(g, env, plays, cur, progress, board, html);
  } else if (cur.kind === 'contact') {
    // The radio's DR on the card (the dice land at 1400 ms of the Full timeline), the waves over the Observer.
    const T = progress * OBA_BEAT_MS.contact.full;
    const dice = p['dice'] as [number, number] | null;
    const ok = !!p['ok'];
    if (dice) card.radio = { t: T, dice, need: Number(p['need']), drm: -Number(p['drm'] ?? 0), phone: !!p['phone'], broke: !!p['broke'], label: p['maintain'] ? 'fx.oba.radio.maintLabel' : p['phone'] ? 'fx.oba.radio.phoneLabel' : 'fx.oba.radio.label' };
    if (T > 1400) card.glow = { tone: ok ? 'good' : 'bad', p: seg(T, 1400, 900) };
    if (T > 1600) {
      if (after.status !== before.status) card.flipFrom = { status: before.status, p: seg(T, 1600, 450) };
      card = { ...card, status: after.status };
    }
    if (g && playing && typeof p['hex'] === 'string') board.push(<RadioWaves key="waves" g={g} hex={p['hex'] as HexId} t={T} ok={ok} broke={!!p['broke']} />);
  } else if (cur.kind === 'accessShuffle' || cur.kind === 'accessDraw' || cur.kind === 'accessResult' || cur.kind === 'batteryLost') {
    // The draw's beats on the approved draw timelines: A ("Spotlight") at Full, B ("Tabletop") at Fast.
    const outcome = outcomeOf(p);
    const Tm = speed === 'full' ? DRAW_TIMES.A : DRAW_TIMES.B;
    const segs = { accessShuffle: [0, Tm.lift], accessDraw: [Tm.lift, Tm.reveal], accessResult: [Tm.reveal, Tm.end], batteryLost: [Tm.reveal, Tm.end] } as const;
    const [a, z] = segs[cur.kind];
    const T = playing ? a + progress * (z - a) : Tm.end + 400;
    const revealed = T >= Tm.reveal;
    const pile = Number(p['pile']);
    card.pile = cur.kind === 'accessShuffle' ? pile : after.pile + (isExtra(outcome) && T < Tm.exit ? -1 : 0);
    card.drawn = revealed && !playing ? after.drawn : before.drawn;
    if (revealed) {
      card.glow = { tone: isRed(outcome) ? 'bad' : 'good', p: seg(T, Tm.reveal, 1000) };
      card.status = after.status;
      card.drawn = after.drawn;
      if (T < Tm.reveal + 450) card.flipFrom = { status: before.status, p: seg(T, Tm.reveal, 450) };
      if (outcome === 'red2') card.lost = seg(T, Tm.reveal + 1600, 700);
      if (!isExtra(outcome)) card.arriving = seg(T, Tm.end - 350, 350);
    }
    if (playing) {
      const line = outcome === 'black' ? t(speed === 'full' ? 'fx.oba.live.accessLine' : 'fx.oba.live.accessLineShort') : outcome === 'red' ? t(speed === 'full' ? 'fx.oba.live.noAccessLine' : 'fx.oba.live.noAccessLineShort') : undefined;
      if (speed === 'full') {
        card.pileAway = T > 150 && T < Tm.exit + 500;
        const paneBox = paneRef.current?.getBoundingClientRect();
        const box = (sel: string) => {
          const r = paneRef.current?.querySelector(sel)?.getBoundingClientRect();
          return r && paneBox ? { x: r.left - paneBox.left, y: r.top - paneBox.top, w: r.width, h: r.height } : null;
        };
        const pileBox = box('.oba-live .oc-pile');
        const rowBox = box('.oba-live .oc-drawn-row');
        const home = pileBox ? { x: pileBox.x + pileBox.w / 2, y: pileBox.y + pileBox.h / 2 } : { x: 48, y: 340 };
        const slot = rowBox ? { x: rowBox.x + rowBox.w + 12, y: rowBox.y + rowBox.h / 2 } : { x: 200, y: 330 };
        const w = paneBox?.width ?? 1200;
        const h = paneBox?.height ?? 800;
        overlay = (
          <DrawSpotlight
            t={T}
            outcome={outcome}
            pile={pile}
            ordinal={Number(p['ordinal'])}
            w={w}
            h={h}
            opp={opp}
            home={home}
            slot={slot}
            title={opp ? t('fx.oba.live.drawOpp', { side: sideNameOf(env, def.side) }) : batteryName(env, def)}
            side={def.side}
            {...(line ? { line } : {})}
          />
        );
      } else {
        if (cur.kind === 'accessShuffle') card.shuffle = T;
        card.tray = <DrawTray t={T} outcome={outcome} pile={pile} {...(line ? { line } : {})} />;
      }
    }
  }
  const fade = playing ? 1 : 1 - seg(now - (cur.start + cur.len), LINGER - 500, 500);
  return (
    <>
      {statics}
      <div className="oba-mock oba-live" style={{ opacity: fade }}>
        {g && board.length > 0 && playing && (
          <svg className="oba-board" width={g.w} height={g.h} aria-hidden="true">
            {board}
          </svg>
        )}
        {playing && <div className="oba-board-html">{html}</div>}
        <BatteryCard s={card} />
        {overlay}
      </div>
      {prompt}
    </>
  );
}

/**
 * The battery's mission as the card names it while `cur` plays: a FFE beat's own FFE (its hex, stage and mission), the face
 * it turns to halfway through a flip, else the map's.
 */
/** What the card names during a beat: besides the SR or FFE, the AR being placed (and a direct FFE:1's Fire Mission, C1.731). */
type CardMission = MissionShown & { ar?: HexId; direct?: ObaFfe['type'] };
const AR_KINDS = new Set(['arPlace', 'accuracy', 'errorDirection', 'errorStep']);
const DRAW_KINDS = new Set(['accessShuffle', 'accessDraw', 'accessResult', 'batteryLost']);

function beatMission(env: QueryEnv, cur: { kind: string; payload: Record<string, unknown>; start?: number }, progress: number, standing: MissionShown | undefined, plays: ObaPlay[] = []): CardMission | undefined {
  const p = cur.payload;
  // The extra chit drawn for the AR (C1.21) plays between the AR and its Accuracy dr: the card keeps naming that AR (and a
  // direct FFE:1's Fire Mission, C1.731), taken from the AR's own beat.
  if (!standing?.ffe && p['extra'] && p['why'] === 'ar' && DRAW_KINDS.has(cur.kind)) {
    const arBeat = [...plays].reverse().find((x) => x.kind === 'arPlace' && x.payload['battery'] === p['battery'] && x.start <= (cur.start ?? Infinity));
    if (arBeat) return beatMission(env, arBeat, 1, standing);
  }
  // The AR's beats, before any SR or FFE of this request stands: the card names the AR, not "No Fire Mission".
  if (!standing?.ffe && typeof p['hex'] === 'string' && (AR_KINDS.has(cur.kind) || cur.kind === 'preRegReveal')) {
    return { ...standing, ar: p['hex'] as HexId, ...(typeof p['direct'] === 'string' ? { direct: p['direct'] as ObaFfe['type'] } : {}) };
  }
  const fire = isFfeKind(cur.kind) || cur.kind === 'ffeLand';
  if (!fire || !p['at']) return standing;
  const stage = (cur.kind === 'ffeFlip' ? (progress < 0.5 ? p['from'] : p['to']) : p['stage']) as 1 | 2 | 'C' | undefined;
  const type = (p['type'] as ObaFfe['type'] | undefined) ?? standing?.ffe?.type ?? batteryState(env, String(p['battery'])).ffe?.type ?? 'he';
  return { ...(standing?.sr && cur.kind !== 'ffeLand' ? { sr: standing.sr } : {}), ffe: { at: p['at'] as ObaPos, stage: stage ?? standing?.ffe?.stage ?? 1, type } };
}

/** The battery's FFE left off the standing map. */
function withoutFfe(shown: Record<string, MissionShown>, battery: string): Record<string, MissionShown> {
  const m = shown[battery];
  if (!m?.ffe) return shown;
  const out = { ...shown };
  if (m.sr) out[battery] = { sr: m.sr };
  else delete out[battery];
  return out;
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The board's jolt during a FFE's impacts: strongest as each round lands, dying away through the settle. */
function shakeAt(b: ObaPlay, now: number, level: FxLevel): number {
  const ms = now - b.start;
  const p = b.len > 0 ? clamp01(ms / b.len) : 1;
  const amp = b.kind === 'ffeSettle' ? 6.5 * (1 - p) * 0.5 : 6.5 * (1 - p * 0.6);
  return wobble(ms * 2.6 + b.id * 97, 4, amp) * (level === 'fast' ? 0.6 : 1);
}

/** The hexes a mission beat shows: the AR, the Error's end and path, the SR or FFE. */
function missionHexes(p: Record<string, unknown>): HexId[] {
  const out: HexId[] = [];
  for (const k of ['hex', 'to', 'at', 'was']) {
    const v = p[k];
    if (typeof v === 'string') out.push(v as HexId);
    else if (v && typeof v === 'object' && typeof (v as { hex?: unknown }).hex === 'string') out.push((v as { hex: HexId }).hex);
  }
  // A FFE's whole Blast Area (its results are shown on every hex of it).
  if (Array.isArray(p['area'])) out.push(...(p['area'] as HexId[]));
  return out;
}

/** Whether a pane point lies under the battery card's usual place (344 px wide, below the HUD). */
const underCard = (o: { x: number; y: number } | null) => !!o && o.x < 400 && o.y < 480;

/** Whether the battery's step still asks for the hex being chosen (another action taken, or the phase over, ends it). */
function pickOpen(env: QueryEnv, pick: ObaPick): boolean {
  if (isExtraPick(pick)) return extraPickOpen(env, pick);
  const def = obaBattery(env, pick.battery);
  if (!def) return false;
  // E7.62: a Mistaken Attack's Fire Mission is directed by the plane owner's opponent.
  const side = obaDirector(env, def);
  return pick.mode === 'ar' ? arIllegal(env, side, def.id, allHexes(env)[0] ?? '') === null : correctIllegal(env, side, def.id, null, pick.mode === 'correctConvert') === null;
}

/** The SR and FFE counters on the map, and the hex being chosen. */
function MissionBoard({ g, env, shown, pick, hover, check, preReg, recording }: { g: NonNullable<ReturnType<typeof readGeom>>; env: QueryEnv; shown: Record<string, MissionShown>; pick: ObaPick | null; hover: HexId | null; check?: ((a: Submit) => string | null) | undefined; preReg?: HexId[] | undefined; recording?: ObaRecording | undefined }) {
  const board: ReactNode[] = [];
  const html: ReactNode[] = [];
  if (preReg) drawPreRegRecording(g, env, preReg, hover, board, html);
  if (recording) drawRecording(g, env, recording, board, html);
  if (pick && isExtraPick(pick)) drawExtraPick(g, env, pick, hover, board, html);
  else if (pick) drawPick(g, env, pick, hover, (hex) => check?.(pickAction(pick, hex)) ?? null, board, html);
  drawMissions(g, env, shown, board, html);
  // E12.71: a Creeping Barrage's Aiming Hex, on its owner's screen only (the opponent's view holds no record).
  drawCreepAims(g, env, board, html);
  return (
    <div className="oba-mock oba-live oba-static">
      <svg className="oba-board" width={g.w} height={g.h} aria-hidden="true">
        {board}
      </svg>
      <div className="oba-board-html">{html}</div>
    </div>
  );
}

/** The battery card's fixed parts: the battery, its Contact value, the Observer, the phase (ASLRB C1.1, C1.2, C1.63). */
function baseCard(env: QueryEnv, id: string, p: Record<string, unknown>, snap: ObaCardSnap, m?: CardMission): CardState {
  const def = obaBattery(env, id)!;
  const nat = obaNationality(env, def);
  const fp = obaFp(def.caliber);
  // A beat without an Observer of its own (an SR or FFE): the one holding Contact, as the viewer's record shows him; a hidden
  // Observer is no piece of the viewer's state, so he stays unseen.
  const held = batteryState(env, id).observer;
  const observerId = typeof p['observer'] === 'string' ? (p['observer'] as string) : held;
  const observer = observerId ? env.state.pieces[observerId] : undefined;
  const observerAt = typeof p['observer'] === 'string' ? (typeof p['hex'] === 'string' ? (p['hex'] as string) : undefined) : observer && 'hex' in observer.loc ? observer.loc.hex : undefined;
  const hexLabel = hexNamer(env);
  const phone = isPhoneDef(env, def);
  const radioDef = def.radio ?? `${nat}.Radio`;
  return {
    side: def.side,
    status: snap.status,
    step: m?.ffe ? (m.ffe.stage === 1 ? 'ffe1' : m.ffe.stage === 2 ? 'ffe2' : 'ffeC') : m?.sr ? 'sr' : snap.status === 'access' ? 'ar' : snap.status === 'contact' ? 'access' : 'contact',
    pile: snap.pile,
    drawn: snap.drawn,
    mission: m?.ffe ? t('fx.oba.card.missionFfeType', { mission: missionName(m.ffe.type), stage: m.ffe.stage === 'C' ? 'FFE:C' : `FFE:${m.ffe.stage}`, hex: posLabel(env, m.ffe.at) }) : m?.sr ? t('fx.oba.card.missionSr', { hex: posLabel(env, m.sr) }) : m?.ar ? (m.direct ? t('fx.oba.card.missionArDirect', { mission: missionName(m.direct), hex: hexNamer(env)(m.ar) }) : t('fx.oba.card.missionAr', { hex: hexNamer(env)(m.ar) })) : null,
    info: {
      name: batteryName(env, def),
      caliber: t('fx.oba.live.caliber', { caliber: def.caliber }),
      fp: fp.drm ? t('fx.oba.live.fpDrm', { fp: fp.fp, drm: fp.drm }) : t('fx.oba.live.fp', { fp: fp.fp }),
      contact: def.plane ? t('fx.night.plane.contact', { need: contactValue(env, def) ?? 0 }) : def.creeping ? t('fx.oba.live.creepNoRadio') : def.offboard ? t('fx.oba.live.offboard') : phone ? t('fx.oba.card.phoneContact') : t('fx.oba.live.radioContact', { need: contactValue(env, def) ?? 0 }),
      // E7.6: an Observation Plane is its own Observer (the ObsAir art).
      observerArt: def.plane ? markerImage('ObsAir') : observer ? counterImage(observer.defId, false) : counterImage(radioDef, false),
      observerName: def.plane ? t('fx.night.plane.observer') : def.creeping ? t('fx.oba.live.creepNoObserver') : def.offboard ? t('fx.oba.live.offboard') : observer ? pieceLabel(env, observer) : t('fx.oba.live.observerUnseen'),
      observerHex: def.plane ? (planeHex(env, def) ? hexLabel(planeHex(env, def)!) : '—') : def.offboard ? `${hexLabel(def.offboard.hex)} · ${t('fx.oba.live.offboardAt', { level: def.offboard.level })}` : observerAt ? hexLabel(observerAt) : '—',
      phase: t('fx.oba.live.phase', { turn: env.state.turn, phase: env.state.phase }),
      radioDef,
    },
  };
}

/** Effects off: each Contact and each chit drawn told at once, as a toast (ASLRB C1.2, C1.21). */
function OffToasts({ env, plays }: { env: QueryEnv; plays: ObaPlay[] }) {
  const shown = plays.filter((x) => x.kind === 'contact' || x.kind === 'accessResult' || x.kind === 'batteryLost' || x.kind === 'accuracy' || x.kind === 'srLand' || x.kind === 'ffeLand' || x.kind === 'counterOff' || x.kind === 'ffeResult' || x.kind === 'ffeFlip' || x.kind === 'ffeEnter' || x.kind === 'bombardArea' || x.kind === 'bombardSpared' || x.kind === 'bombardResult' || x.kind === 'creepAdvance' || x.kind === 'creepLift' || x.kind === 'timing' || NIGHT_KINDS.has(x.kind)).slice(-4);
  return (
    <div className="oba-mock oba-live fx-off">
      <div className="oba-off-stack">
        {shown.map((x) => {
          const p = x.payload;
          // Night and the Observation Plane (E1.93, E7.6): an IR's Usage dr, its malfunction or placement, a Sighting TC.
          const night = NIGHT_KINDS.has(x.kind) ? nightToast(env, x) : null;
          if (NIGHT_KINDS.has(x.kind))
            return night ? (
              <div key={x.id} className={`oba-off-toast ${night.good ? 'good' : 'bad'}`}>
                <span className="oot-dot" />
                <div>
                  <div className="oot-label">{night.label}</div>
                  <div className="oot-word">{night.word}</div>
                  {night.line && <div className="oot-line">{night.line}</div>}
                </div>
              </div>
            ) : null;
          if (x.kind === 'bombardArea' || x.kind === 'bombardSpared' || x.kind === 'bombardResult') {
            // A Bombardment (C1.8-C1.823), told at once: the area, the six dr and the rows they spare, the hexes hit.
            const dr = (p['dr'] as number[] | undefined) ?? [];
            const coords = (p['coords'] as number[] | undefined) ?? [];
            const results = (p['results'] as unknown[] | undefined) ?? [];
            const word = x.kind === 'bombardArea' ? t('fx.oba.bombard.areaLine', { area: bombardAreaName(String(p['area'] ?? '')), count: ((p['hexes'] as unknown[] | undefined) ?? []).length }) : x.kind === 'bombardSpared' ? t('fx.oba.bombard.sparedLine', { coords: coords.join(', ') || '–', count: ((p['spared'] as unknown[] | undefined) ?? []).length }) : t('fx.oba.bombard.resultLine', { count: results.length });
            const line = x.kind === 'bombardSpared' && dr.length ? t('fx.oba.bombard.offDr', { dr: dr.map((d, i) => (i >= 3 ? d + 6 : d)).join(' ') }) : '';
            return (
              <div key={x.id} className={`oba-off-toast ${x.kind === 'bombardResult' && results.length ? 'bad' : 'good'}`}>
                <span className="oot-dot" />
                <div>
                  <div className="oot-label">{t('fx.oba.bombard.title', { side: sideNameOf(env, String(p['firer'] ?? '')) })}</div>
                  <div className="oot-word">{word}</div>
                  {line && <div className="oot-line">{line}</div>}
                </div>
              </div>
            );
          }
          const name = batteryName(env, String(p['battery']));
          if (x.kind === 'creepAdvance' || x.kind === 'creepLift' || x.kind === 'timing') {
            // A Creeping Barrage (E12.72-E12.76), told at once: its Timing dr, each pre-Game Turn phase, its Lift.
            const word = x.kind === 'timing' ? t('fx.oba.live.offTiming', { dr: Number(p['dr']), n: Number(p['pre']) }) : x.kind === 'creepAdvance' ? t('fx.oba.live.offCreepPreGame', { n: Number(p['turn']), phase: String(p['phase']) }) : t('fx.oba.live.creepLiftTitle');
            const line = x.kind === 'creepLift' ? (p['why'] === 'turns' ? t('fx.oba.live.creepLiftTurns', { n: Number(p['used'] ?? 0) }) : t('fx.oba.live.creepLiftNoCorrection')) : '';
            return (
              <div key={x.id} className={`oba-off-toast ${x.kind === 'creepLift' ? 'good' : 'bad'}`}>
                <span className="oot-dot" />
                <div>
                  <div className="oot-label">{name}</div>
                  <div className="oot-word">{word}</div>
                  {line && <div className="oot-line">{line}</div>}
                </div>
              </div>
            );
          }
          if (x.kind === 'contact') {
            const ok = !!p['ok'];
            const dice = p['dice'] as [number, number] | null;
            const word = p['offboard'] ? t('fx.oba.live.offboardContact') : ok ? t(p['maintain'] ? 'fx.oba.radio.maintained' : 'fx.oba.radio.contact') : p['broke'] ? t('fx.oba.radio.broken') : t('fx.oba.radio.noContact');
            const drm = Number(p['drm'] ?? 0);
            return (
              <div key={x.id} className={`oba-off-toast ${ok ? 'good' : 'bad'}`}>
                <span className="oot-dot" />
                <div>
                  <div className="oot-label">{name}</div>
                  <div className="oot-word">{word}</div>
                  {dice && <div className="oot-line">{t('fx.oba.toast.dr', { a: dice[0], b: dice[1], need: Number(p['need']), drm: drm ? ` ${drm}` : '' })}</div>}
                </div>
              </div>
            );
          }
          if (x.kind === 'ffeResult' || x.kind === 'ffeFlip' || x.kind === 'ffeEnter') {
            // The FFE (C1.5-C1.51), told at once: each hex rolled and its worst result, the flip, an entering unit's attack.
            const label = hexNamer(env);
            const stage = (s: unknown) => (s === 'C' ? 'FFE:C' : `FFE:${String(s)}`);
            const rolls = (p['hexes'] as { hex: string; dice: [number, number]; locs: { result: string }[] }[] | undefined) ?? [];
            const hit = x.kind === 'ffeResult' ? rolls.some((r) => r.locs.some((l) => l.result !== '—')) : x.kind === 'ffeEnter' ? String(p['result']) !== '—' : false;
            const word = x.kind === 'ffeResult' ? t(p['rocket'] ? 'fx.oba.live.rocketResolved' : 'fx.oba.live.ffeResolved', { stage: stage(p['stage']), hex: posLabel(env, p['at'] as ObaPos) }) : x.kind === 'ffeFlip' ? (p['to'] === 2 ? t('fx.oba.ffe.toFfe2') : t('fx.oba.ffe.toFfeC')) : t('fx.oba.ffe.enterTitle');
            const line =
              x.kind === 'ffeResult'
                ? rolls.length
                  ? rolls.map((r) => `${label(r.hex)} ${r.dice[0] + r.dice[1]}: ${r.locs.map((l) => ftResultWord(l.result)).join('/')}`).join(' · ')
                  : t('fx.oba.live.ffeNobody')
                : x.kind === 'ffeEnter'
                  ? `${label(String(p['hex']))} ${Number(p['final'])}: ${ftResultWord(String(p['result']))}`
                  : '';
            return (
              <div key={x.id} className={`oba-off-toast ${hit ? 'bad' : 'good'}`}>
                <span className="oot-dot" />
                <div>
                  <div className="oot-label">{name}</div>
                  <div className="oot-word">{word}</div>
                  {line && <div className="oot-line">{line}</div>}
                </div>
              </div>
            );
          }
          if (x.kind === 'accuracy' || x.kind === 'srLand' || x.kind === 'ffeLand' || x.kind === 'counterOff') {
            // The request sequence (C1.3-C1.4), told at once.
            const hexOf = (k: string) => posLabel(env, p[k] as ObaPos);
            const good = x.kind === 'accuracy' ? !!p['ok'] : x.kind !== 'counterOff';
            const word = x.kind === 'accuracy' ? (p['ok'] ? t('fx.oba.live.accurate') : t('fx.oba.error.miss')) : x.kind === 'srLand' ? t('fx.oba.live.offSr', { hex: hexOf('at') }) : x.kind === 'ffeLand' ? t('fx.oba.live.ffeTitle', { hex: hexOf('at') }) : x.type === 'asl.oba.noLos' ? t('fx.oba.ar.noLosTitle', { hex: hexNamer(env)(String(p['hex'])) }) : t('fx.oba.live.offTitle');
            const line = x.kind === 'accuracy' ? (p['dr'] === null || p['dr'] === undefined ? t(p['impossible'] === 'rocket' ? 'fx.oba.live.offRocketNoDr' : 'fx.oba.live.offNoDr') : t('fx.oba.live.offDr', { dr: Number(p['dr']), need: Number(p['need']), drm: Number(p['drm']) ? ` +${Number(p['drm'])}` : '' })) : x.kind === 'counterOff' && x.type === 'asl.oba.noLos' ? t('fx.oba.live.noLosLine') : '';
            return (
              <div key={x.id} className={`oba-off-toast ${good ? 'good' : 'bad'}`}>
                <span className="oot-dot" />
                <div>
                  <div className="oot-label">{name}</div>
                  <div className="oot-word">{word}</div>
                  {line && <div className="oot-line">{line}</div>}
                </div>
              </div>
            );
          }
          const o = outcomeOf(p);
          const red = isRed(o);
          return (
            <div key={x.id} className={`oba-off-toast ${red ? 'bad' : 'good'}`}>
              <ChitFace color={red ? 'red' : 'black'} size={44} />
              <div>
                <div className="oot-label">{isExtra(o) ? t('fx.oba.draw.extraKicker') : name}</div>
                <div className="oot-word">{o === 'red2' ? t('fx.oba.verdict.lost') : red ? t('fx.oba.verdict.noAccess') : t('fx.oba.verdict.access')}</div>
                <div className="oot-line">{o === 'black' ? t('fx.oba.live.accessLineShort') : o === 'red' ? t('fx.oba.live.noAccessLineShort') : o === 'red2' ? t('fx.oba.verdict.lostLineShort') : o === 'extra' ? t('fx.oba.verdict.extraLineShort') : t('fx.oba.verdict.extraRedLineShort')}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
