import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { REJOIN_TTL_MS, formatLeft, type MatchDoc } from '@asl/platform';
import type { ScenarioDef } from '@asl/rules';
import { api, errorOf } from '../firebase';
import { useMember } from '../auth/AuthProvider';
import { toDate, useNow } from '../ui/time';
import { t } from '../i18n';

const RING = 553;

/**
 * A postponed online match: the clock stopped where it was, neither player held by it. Rejoin waits up to
 * `REJOIN_TTL_MS` for the opponent's Rejoin; when both are in, the server resumes the match and the board returns. A
 * Rejoin the opponent never answers lapses, and the player is back at this card to click it again.
 */
export function PostponedRoom({ matchId, match, scenario }: { matchId: string; match: MatchDoc; scenario: ScenarioDef }) {
  const { user } = useMember();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lapsed, setLapsed] = useState(false);
  const now = useNow(1000, null);
  const opponent = Object.values(match.seats).find((s) => s && s.uid !== user.uid) ?? null;
  const name = opponent?.displayName ?? t('match.matchRoute.yourOpponent');
  const since = toDate(match.rejoin?.[user.uid] as never)?.getTime() ?? null;
  const left = since === null ? 0 : since + REJOIN_TTL_MS - now;
  const waiting = since !== null && left > 0;
  const theirs = opponent ? toDate(match.rejoin?.[opponent.uid] as never)?.getTime() : undefined;
  const theyWait = theirs !== undefined && theirs + REJOIN_TTL_MS > now;
  const paused = match.paused;

  useEffect(() => {
    if (since !== null && left <= 0) setLapsed(true);
  }, [since, left]);

  const rejoin = async () => {
    setBusy(true);
    setError(null);
    setLapsed(false);
    try {
      await api('rejoinMatch', { matchId });
    } catch (e) {
      setError(errorOf(e).message);
    } finally {
      setBusy(false);
    }
  };
  const leave = () => void api('leaveRejoin', { matchId }).catch((e) => setError(errorOf(e).message));

  return (
    <div className="postponed-stage">
      {waiting ? (
        <div className="rejoin-room enter" key="room">
          <div className="rejoin-ring">
            <svg width="200" height="200" viewBox="0 0 200 200" aria-hidden="true">
              <circle cx="100" cy="100" r="88" className="track" />
              <circle cx="100" cy="100" r="88" className="run" strokeDasharray={RING} strokeDashoffset={RING - (RING * left) / REJOIN_TTL_MS} transform="rotate(-90 100 100)" />
            </svg>
            <div className="rejoin-left">
              <b>{formatLeft(left)}</b>
              <span>{t('match.postpone.toWait')}</span>
            </div>
          </div>
          <div className="rejoin-seats">
            <div className="here">
              <span className="dot">{t('match.postpone.you')}</span>
              <span>{t('match.postpone.here')}</span>
            </div>
            <span className="between" aria-hidden="true">···</span>
            <div className={theyWait ? 'here arrive' : 'away'}>
              <span className="dot">{name.slice(0, 1).toUpperCase()}</span>
              <span>{theyWait ? t('match.postpone.here') : t('match.postpone.notBack')}</span>
            </div>
          </div>
          <p>{t('match.postpone.roomNote', { name, minutes: REJOIN_TTL_MS / 60_000 })}</p>
          <button className="ghost" onClick={leave}>
            {t('match.postpone.stopWaiting')}
          </button>
        </div>
      ) : (
        <div className="postponed-card enter" key="card">
          <div className="postponed-head">
            <span className="postponed-chip">{t('match.postpone.chip')}</span>
            {paused && <span className="muted">{t('match.postpone.stoppedAt', { left: formatLeft(paused.leftMs) })}</span>}
          </div>
          <h2>{t('match.postpone.title', { scenario: scenario.title, name })}</h2>
          <p>{lapsed ? t('match.postpone.lapsed', { name }) : theyWait ? t('match.postpone.theyWait', { name }) : t('match.postpone.cardNote')}</p>
          {error && <p className="warn">{error}</p>}
          <div className="buttons">
            <Link className="btn ghost" to="/app">
              {t('match.postpone.toLobby')}
            </Link>
            <button className="primary big" disabled={busy} onClick={rejoin}>
              {t('match.postpone.rejoin')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
