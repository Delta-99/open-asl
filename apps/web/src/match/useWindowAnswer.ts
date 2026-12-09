import { useCallback, useRef, useState } from 'react';
import type { CzChoice } from '@asl/rules';

interface Sent {
  n: number;
  seq: number;
  choice: CzChoice;
  status: 'pending' | 'held' | 'refused';
}

/**
 * The owner's answers to an open window online (ASLRB A12.1 footnote 18): each goes to the server, which holds the last one
 * it received in time until the window closes. The board shows the answer the server holds, or the one on its way: the
 * latest answer sent that was not refused. A refused answer (too late, `time-up`) never clears the one the server already
 * holds; the seat is told its time was up.
 */
export function useWindowAnswer(seq: number, send: (seq: number, choice: CzChoice) => Promise<void>, codeOf: (e: unknown) => string | undefined) {
  const sent = useRef<Sent[]>([]);
  const [, redraw] = useState(0);
  const [late, setLate] = useState<number | null>(null);
  const answer = useCallback(
    async (choice: CzChoice) => {
      const mine: Sent = { n: (sent.current[sent.current.length - 1]?.n ?? 0) + 1, seq, choice, status: 'pending' };
      sent.current = [...sent.current.filter((s) => s.seq === seq), mine];
      redraw((x) => x + 1);
      try {
        await send(seq, choice);
        mine.status = 'held';
      } catch (e) {
        mine.status = 'refused';
        if (codeOf(e) === 'time-up') setLate(seq);
      }
      redraw((x) => x + 1);
    },
    [seq, send, codeOf],
  );
  const shown = [...sent.current].reverse().find((s) => s.seq === seq && s.status !== 'refused');
  return { held: shown?.choice ?? null, timeUp: late === seq, answer };
}
