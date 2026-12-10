import type { AivsAiInstance } from "t3core";

/** Pause before each AI-vs-AI move, so the user can follow the game. */
export const AI_VS_AI_MOVE_DELAY_MS = 600;

export type AutoPlay = {
  /** Plays moves one by one until the game ends or `pause()` is called. */
  play: () => void;
  pause: () => void;
  /** Schedules the next move if playing; call after the position changes. */
  resume: () => void;
};

const isOver = (session: AivsAiInstance) => {
  const { phase } = session.getSnapshot();
  return phase === "finished" || phase === "error" || phase === "disposed";
};

/**
 * Paces an AI-vs-AI session with `step()`. Each move is scheduled only after
 * the previous one has resolved, so steps never overlap.
 */
export const createAutoPlay = (
  session: AivsAiInstance,
  delayMs: number,
): AutoPlay => {
  let playing = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const cancel = () => {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;
  };

  const resume = () => {
    cancel();
    if (!playing || isOver(session)) return;
    timer = setTimeout(() => {
      timer = null;
      void session.step().then(resume);
    }, delayMs);
  };

  return {
    play: () => {
      playing = true;
      resume();
    },
    pause: () => {
      playing = false;
      cancel();
    },
    resume,
  };
};
