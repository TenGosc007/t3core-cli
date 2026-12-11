import type { GameSnapshot } from "../engine/gameEngine";

import { useShowAfterDelay } from "@/hooks/useShowAfterDelay";

import { AI_THINKING_INDICATOR_DELAY_MS } from "../constants/gameConstants";

/**
 * Whether to show that the AI is thinking: only once its turn has lasted
 * longer than a frame, so quick replies do not make the indicator flicker.
 */
export const useAIThinkingIndicator = (gameState: GameSnapshot): boolean =>
  // The snapshot stays the same while the AI thinks about one move, so it
  // identifies that turn and the next turn restarts the delay.
  useShowAfterDelay(
    gameState.phase === "ai-thinking" ? gameState : null,
    AI_THINKING_INDICATOR_DELAY_MS,
  );
