import type { FitsTerminal } from "@/components/Layout";

import { useEffect, useState } from "react";

/**
 * Added after each second boundary, so a timer that fires a little early
 * still reads the next second instead of the same one again.
 */
const TICK_MARGIN_MS = 5;

const untilNextSecond = (ms: number) => 1000 - (ms % 1000) + TICK_MARGIN_MS;

type ClockState = {
  /** The turn `seconds` belongs to. */
  readonly turn: number;
  readonly seconds: number;
  readonly fits: boolean;
};

type Options = {
  /** Identifies the turn; a new turn starts from 0. */
  turn: number;
  /** False keeps the last time of `turn`; see `getTurnClock`. */
  ticking: boolean;
  /** `GameEngine.getTurnElapsedMs`. */
  readElapsedMs: () => number | null;
  fitsTerminal: FitsTerminal;
};

/** The next state, or `previous` itself when nothing would change. */
const nextState = (
  previous: ClockState,
  turn: number,
  seconds: number,
  fits: boolean,
): ClockState => {
  // A redraw of a frame taller than the window clears the whole terminal,
  // so hide the clock once and then keep the state, which renders nothing.
  if (!fits) return previous.fits ? { ...previous, fits: false } : previous;
  const unchanged =
    previous.fits && previous.turn === turn && previous.seconds === seconds;
  return unchanged ? previous : { turn, seconds, fits: true };
};

/**
 * Whole seconds of the current turn, and whether the clock may be shown.
 * While `ticking` is true it reads `readElapsedMs` once per second, at each
 * second boundary, so the shown time never drifts or skips a second; a clock
 * that mounts late in a turn catches up at once. Each tick also checks that
 * the frame fits the terminal: when it does not, the clock is hidden and
 * redraws nothing until the window grows again.
 */
export const useTurnClock = ({
  turn,
  ticking,
  readElapsedMs,
  fitsTerminal,
}: Options): { seconds: number; fits: boolean } => {
  const [state, setState] = useState<ClockState>({
    turn,
    seconds: 0,
    fits: true,
  });

  useEffect(() => {
    if (!ticking) return;
    // Compared before each update: even an update to an equal state can
    // make React render once more, and Ink then clears an overflowing frame.
    let current = state;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      const ms = readElapsedMs();
      if (ms === null) return;
      const next = nextState(current, turn, Math.floor(ms / 1000), fitsTerminal());
      if (next !== current) {
        current = next;
        setState(next);
      }
      timer = setTimeout(tick, untilNextSecond(ms));
    };
    const ms = readElapsedMs();
    if (ms === null) return;
    // A clock that mounts late in a turn shows the right second at once.
    const shown = current.turn === turn ? current.seconds : 0;
    timer = setTimeout(tick, Math.floor(ms / 1000) === shown ? untilNextSecond(ms) : 0);
    return () => clearTimeout(timer);
  }, [state, turn, ticking, readElapsedMs, fitsTerminal]);

  return {
    seconds: state.turn === turn ? state.seconds : 0,
    fits: state.fits,
  };
};
