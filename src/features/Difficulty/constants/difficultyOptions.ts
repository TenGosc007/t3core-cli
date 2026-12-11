import type { ListOption } from "@/components/OptionList";
import type { CliDifficulty } from "@/features/Game/engine/types";

import {
  CLI_DIFFICULTIES,
  DEFAULT_DIFFICULTY,
} from "@/features/Game/engine/types";

// Descriptions follow the t3core presets.
const DIFFICULTY_DETAILS: Record<CliDifficulty, ListOption> = {
  easy: { label: "Easy", description: "Takes a win, but misses your threats" },
  normal: { label: "Normal", description: "Wins and blocks immediate threats" },
  hard: { label: "Hard", description: "Looks several moves ahead" },
};

export type DifficultyOption = ListOption & { difficulty: CliDifficulty };

/** Difficulty levels, easiest first. */
export const DIFFICULTY_OPTIONS: readonly DifficultyOption[] =
  CLI_DIFFICULTIES.map((difficulty) => ({
    ...DIFFICULTY_DETAILS[difficulty],
    difficulty,
  }));

export const DEFAULT_DIFFICULTY_INDEX =
  CLI_DIFFICULTIES.indexOf(DEFAULT_DIFFICULTY);
