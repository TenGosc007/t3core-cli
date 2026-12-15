import type { ListOption } from "@/components/OptionList";
import type { RankedLevel } from "@/features/Game/engine/types";

import { RANKED_LEVELS } from "@/features/Game/engine/types";

/** Labels of the ranked levels, also shown in game info. */
export const RANKED_LEVEL_DETAILS: Record<RankedLevel, Required<ListOption>> = {
  challenger: { label: "🔥 Challenger", description: "The hard AI" },
  master: {
    label: "👑 Master",
    description: "Stronger than hard, makes few mistakes",
  },
};

export type RankedLevelOption = ListOption & { level: RankedLevel };

/** Ranked levels, easiest first. */
export const RANKED_LEVEL_OPTIONS: readonly RankedLevelOption[] =
  RANKED_LEVELS.map((level) => ({ ...RANKED_LEVEL_DETAILS[level], level }));
