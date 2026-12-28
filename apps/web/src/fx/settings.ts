import { useCallback, useEffect, useState } from 'react';

/** How much motion the UI plays: full cinematics, quick versions, or none. */
export type FxLevel = 'full' | 'fast' | 'off';

const KEY = 'asl.fx';

function read(): FxLevel {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'full' || v === 'fast' || v === 'off') return v;
  } catch {
    /* private mode etc. */
  }
  return 'full';
}

export function useFxLevel(): [FxLevel, (l: FxLevel) => void] {
  const [level, setLevel] = useState<FxLevel>(read);
  useEffect(() => {
    document.body.classList.toggle('fx-off', level === 'off');
  }, [level]);
  const set = useCallback((l: FxLevel) => {
    setLevel(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* ignore */
    }
  }, []);
  return [level, set];
}

/** Durations (ms) for the phase wheel at each level. */
/** `flip`: delay after the wheel has entered before the turn chit flips to the new side. */
export const WHEEL_TIMING: Record<FxLevel, { enter: number; hold: number; holdTurn: number; exit: number; flip: number }> = {
  full: { enter: 420, hold: 2000, holdTurn: 2800, exit: 450, flip: 500 },
  fast: { enter: 220, hold: 900, holdTurn: 1300, exit: 300, flip: 250 },
  off: { enter: 0, hold: 0, holdTurn: 0, exit: 0, flip: 0 },
};

const CALL_STRIP_KEY = 'asl.yourCallStrip';

/** Whether a decision waiting on this player (Defensive First Fire and the like) shows the "your call" strip over the board. On by default. */
export function useYourCallStrip(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(CALL_STRIP_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const set = useCallback((v: boolean) => {
    setOn(v);
    try {
      localStorage.setItem(CALL_STRIP_KEY, v ? 'on' : 'off');
    } catch {
      /* ignore */
    }
  }, []);
  return [on, set];
}

const STACK_CARD_KEY = 'asl.stackCard';

/** Whether lingering over a hex opens the stack card beside the pointer. On by default; the orders panel lists the stack either way. */
export function useStackCard(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STACK_CARD_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const set = useCallback((v: boolean) => {
    setOn(v);
    try {
      localStorage.setItem(STACK_CARD_KEY, v ? 'on' : 'off');
    } catch {
      /* ignore */
    }
  }, []);
  return [on, set];
}

const FOLLOW_KEY = 'asl.followAction';

/** Whether the map pans to show the other side's moves and fire when they happen out of view. On by default. */
export function useFollowAction(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(FOLLOW_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const set = useCallback((v: boolean) => {
    setOn(v);
    try {
      localStorage.setItem(FOLLOW_KEY, v ? 'on' : 'off');
    } catch {
      /* ignore */
    }
  }, []);
  return [on, set];
}

const WEATHER_KEY = 'asl.weatherFx';

/** Whether the map shows the weather (falling snow, rain, fog) as a visual effect. On by default. */
export function useWeatherFx(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(WEATHER_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const set = useCallback((v: boolean) => {
    setOn(v);
    try {
      localStorage.setItem(WEATHER_KEY, v ? 'on' : 'off');
    } catch {
      /* ignore */
    }
  }, []);
  return [on, set];
}

const COUNTER_FADE_KEY = 'asl.counterFade';
const COUNTER_FADE_AMOUNT_KEY = 'asl.counterTransparency';
const LEGACY_COUNTER_FADE_AMOUNT_KEY = 'asl.counterFadeAmount';
const LEGACY_COUNTER_OPACITY_KEY = 'asl.counterOpacity';

/** Counter transparency while Fade is on, from 20% to fully transparent. */
export function useCounterFade(): [boolean, (on: boolean) => void, number, (amount: number) => void] {
  const [on, setOn] = useState(() => {
    try { return localStorage.getItem(COUNTER_FADE_KEY) === 'on'; } catch { return false; }
  });
  const [amount, setAmount] = useState(() => {
    try {
      let stored = localStorage.getItem(COUNTER_FADE_AMOUNT_KEY);
      if (stored === null) {
        const legacy = localStorage.getItem(LEGACY_COUNTER_FADE_AMOUNT_KEY);
        if (legacy !== null) {
          const oldAmount = Number(legacy);
          stored = String(Number.isFinite(oldAmount) ? Math.max(20, Math.min(100, oldAmount)) : 20);
        } else {
          const oldOpacity = localStorage.getItem(LEGACY_COUNTER_OPACITY_KEY);
          if (oldOpacity === null) return 20;
          const value = Number(oldOpacity);
          stored = String(Number.isFinite(value) ? 100 - Math.max(20, Math.min(100, value)) : 20);
        }
      }
      const value = Number(stored);
      return Number.isFinite(value) ? Math.max(20, Math.min(100, value)) : 20;
    } catch { return 20; }
  });
  const setFade = useCallback((value: boolean) => {
    setOn(value);
    try { localStorage.setItem(COUNTER_FADE_KEY, value ? 'on' : 'off'); } catch { /* ignore */ }
  }, []);
  const setFadeAmount = useCallback((value: number) => {
    const next = Math.max(20, Math.min(100, value));
    setAmount(next);
    try { localStorage.setItem(COUNTER_FADE_AMOUNT_KEY, String(next)); } catch { /* ignore */ }
  }, []);
  return [on, setFade, amount, setFadeAmount];
}
