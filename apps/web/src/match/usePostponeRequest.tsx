import { useEffect, useState, type ReactNode } from 'react';
import type { MatchDoc } from '@asl/platform';
import { api, errorOf } from '../firebase';
import { Modal } from '../ui/Modal';
import { t } from '../i18n';

/**
 * Postponing an online match: either seated player asks, the other agrees or refuses. Agreed, the match stops with its
 * clock where it was until both players click Rejoin (`PostponedRoom`). While the request waits, play and the clock go on.
 */
export function usePostponeRequest(matchId: string, match: MatchDoc, mySide: string | null, opponentName: string): { canAsk: boolean; ask(): void; dialogs: ReactNode; banner: ReactNode; error: string | null } {
  const ask = match.status === 'active' ? (match.postpone ?? null) : null;
  const [confirming, setConfirming] = useState<'confirm' | 'busy' | null>(null);
  const [watching, setWatching] = useState<string | null>(null);
  const [answering, setAnswering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ask?.status === 'pending' && ask.side === mySide && watching === null) setWatching(ask.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask?.id, ask?.status]);

  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorOf(e).message);
    }
  };
  const request = async () => {
    setConfirming('busy');
    await run(async () => setWatching((await api('requestPostpone', { matchId })).id));
    setConfirming(null);
  };
  const cancel = () => {
    setWatching(null);
    void run(() => api('cancelPostpone', { matchId }));
  };
  const answer = async (agree: boolean) => {
    if (!ask) return;
    setAnswering(true);
    await run(() => api('answerPostpone', { matchId, id: ask.id, agree }));
    setAnswering(false);
  };

  const mine = watching !== null && ask?.id === watching ? ask : null;
  let dialogs: ReactNode = null;
  let banner: ReactNode = null;
  if (confirming) {
    dialogs = (
      <Modal title={t('match.postpone.askTitle')} kicker={t('match.postpone.kicker')} onClose={confirming === 'confirm' ? () => setConfirming(null) : undefined}>
        <p>{t('match.postpone.askText', { name: opponentName })}</p>
        <div className="buttons">
          <button className="ghost" disabled={confirming === 'busy'} onClick={() => setConfirming(null)}>
            {t('match.postpone.keepPlaying')}
          </button>
          <button className="primary" disabled={confirming === 'busy'} onClick={request}>
            {t('match.postpone.ask', { name: opponentName })}
          </button>
        </div>
      </Modal>
    );
  } else if (mine?.status === 'pending') {
    banner = (
      <div className="postpone-banner" role="status">
        <span className="postpone-pulse" aria-hidden="true" />
        <span>{t('match.postpone.waiting', { name: opponentName })}</span>
        <button className="ghost small" onClick={cancel}>
          {t('match.postpone.withdraw')}
        </button>
      </div>
    );
  } else if (watching !== null && mine?.status === 'refused') {
    dialogs = (
      <Modal title={t('match.postpone.refusedTitle')} kicker={t('match.postpone.kicker')} onClose={() => setWatching(null)}>
        <p>{t('match.postpone.refusedText', { name: opponentName })}</p>
        <div className="buttons">
          <button className="primary" onClick={() => setWatching(null)}>
            {t('match.postpone.ok')}
          </button>
        </div>
      </Modal>
    );
  } else if (mySide && ask?.status === 'pending' && ask.side !== mySide) {
    dialogs = (
      <Modal title={t('match.postpone.agreeTitle', { name: opponentName })} kicker={t('match.postpone.kicker')}>
        <p>{t('match.postpone.agreeText')}</p>
        <div className="buttons">
          <button className="ghost" disabled={answering} onClick={() => answer(false)}>
            {t('match.postpone.refuse')}
          </button>
          <button className="primary" disabled={answering} onClick={() => answer(true)}>
            {t('match.postpone.agree')}
          </button>
        </div>
      </Modal>
    );
  }
  const overdue = match.deadline && match.deadline.class === 'window';
  return {
    canAsk: !!mySide && match.status === 'active' && match.mode === 'online' && !match.result && ask?.status !== 'pending' && !overdue,
    ask: () => setConfirming('confirm'),
    dialogs,
    banner,
    error,
  };
}
