import type { MatchDoc } from '@asl/platform';
import type { ScenarioDef } from '@asl/rules';
import { useEffect, useRef } from 'react';
import { useMember } from '../auth/AuthProvider';
import { toDate, useNow } from '../ui/time';
import { t } from '../i18n';

/** "2d 04h 12m", "3h 05m", "12m 09s": the time to a scheduled start. */
export function untilStart(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (d) return `${d}d ${pad(h)}h ${pad(m)}m`;
  if (h) return `${h}h ${pad(m)}m`;
  return `${m}m ${pad(s % 60)}s`;
}

/**
 * A scheduled game before its start (`staged`): when it starts, and how far it has come: created, the first setup, the
 * booking, the second setup (a draft until the start), the start. No clock runs until then.
 */
export function PreStartBanner({ match, scenario, review, onReview }: { match: MatchDoc; scenario: ScenarioDef; review: string | null; onReview(side: string | null): void }) {
  const { user } = useMember();
  const start = toDate(match.clockFrom)?.getTime() ?? null;
  const now = useNow(start && start - Date.now() < 3600_000 ? 1000 : 30_000);
  const name = (side: string | null | undefined) => {
    if (!side) return '';
    const seat = match.seats[side];
    return seat?.uid === user.uid ? t('match.prestart.you') : (seat?.displayName ?? scenario.sides.find((s) => s.side === side)?.name ?? side);
  };
  // The side whose setup comes first: the one that has made it, else the card's "Sets Up First" side.
  const first = match.stagedSetups?.[0] ?? scenario.sides.find((s) => s.setupFirst)?.side ?? scenario.sides[0]?.side ?? null;
  const second = Object.keys(match.seats).find((s) => s !== first) ?? null;
  const booked = Object.values(match.seats).every(Boolean);
  const opponentSide = Object.entries(match.seats).find(([, s]) => s?.uid !== user.uid)?.[0] ?? null;
  const mySide = Object.entries(match.seats).find(([, s]) => s?.uid === user.uid)?.[0] ?? null;
  const firstDone = !!first && !!match.stagedSetups?.includes(first);
  const stages = [
    { name: t('match.prestart.created'), done: true },
    { name: t('match.prestart.setsUp', { name: name(first) || t('match.prestart.firstSide') }), done: firstDone },
    { name: booked ? t('match.prestart.booked', { name: name(opponentSide) }) : t('match.prestart.awaitingBooking'), done: booked },
    { name: t('match.prestart.drafts', { name: name(second) || t('match.prestart.secondSide') }), done: false, now: firstDone && booked },
    { name: start ? t('match.prestart.start', { time: new Date(start).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) }) : t('match.prestart.startTbd'), done: false },
  ];
  const reached = stages.filter((s) => s.done).length - 1;
  // The board keeps clear of the banner: its height (and margin) is published for the board host to start below it.
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    // Its resting place (offsets, not the entry animation's transform).
    const set = () => root.style.setProperty('--prestart-h', `${el.offsetTop + el.offsetHeight + 8}px`);
    set();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(set) : null;
    ro?.observe(el);
    return () => {
      ro?.disconnect();
      root.style.removeProperty('--prestart-h');
    };
  }, []);
  return (
    <div className="prestart-banner" role="status" ref={ref}>
      <div className="prestart-head">
        <div>
          <p className="eyebrow">{t('match.prestart.kicker', { scenario: scenario.title })}</p>
          <h2>{start ? t('match.prestart.startsAt', { date: new Date(start).toLocaleString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit' }) }) : t('match.prestart.notBooked')}</h2>
        </div>
        <div className="prestart-count">
          {start && <b>{untilStart(start - now)}</b>}
          <span>{t('match.prestart.noClock')}</span>
        </div>
      </div>
      <ol className="prestart-stages" style={{ ['--reached' as string]: String(Math.max(0, reached) / (stages.length - 1)) }}>
        {stages.map((s, i) => (
          <li key={i} className={s.done ? 'done' : s.now ? 'now' : ''}>
            <span className="dot" aria-hidden="true">{s.done ? '✓' : i + 1}</span>
            <span>{s.name}</span>
          </li>
        ))}
      </ol>
      <div className="prestart-foot">
        <p className="prestart-note">{t('match.prestart.review')}</p>
        {mySide && opponentSide && booked && (
          <div className="prestart-review" role="radiogroup" aria-label={t('match.prestart.reviewLabel')}>
            {([[null, t('match.prestart.reviewBoth')], [mySide, t('match.prestart.reviewMine')], [opponentSide, t('match.prestart.reviewTheirs')]] as const).map(([side, label]) => (
              <button key={label} type="button" role="radio" aria-checked={review === side} className={review === side ? 'on' : ''} onClick={() => onReview(side)}>{label}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
