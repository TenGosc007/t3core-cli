import type { ListOption } from "@/components/OptionList";
import type { CliVariant } from "@/features/Game/engine/types";
import type { GameType } from "@/navigation";

import {
  CLI_VARIANTS,
  DEFAULT_RANKED_VARIANT,
  DEFAULT_VARIANT,
  RANKED_VARIANTS,
} from "@/features/Game/engine/types";

// Descriptions follow the t3core variants; a test checks them against
// each variant's size, winning line length and symbol limit.
const VARIANT_DETAILS: Record<CliVariant, ListOption> = {
  "classic-3x3": { label: "3×3", description: "Classic: three in a row" },
  "four-in-row-5x5": {
    label: "5×5",
    description: "Four in a row; a draw once no line can be completed",
  },
  "five-in-row-7x7": {
    label: "7×7",
    description: "Five in a row; a draw once no line can be completed",
  },
  "gomoku-15x15": {
    label: "15×15",
    description: "Gomoku: five in a row; a draw once no line can be completed",
  },
  "ultimate-9x9": {
    label: "9×9 Ultimate",
    description: "Nine small 3×3 boards; win three boards in a row",
  },
  "vanishing-3x3": {
    label: "3×3 Vanishing",
    description: "Three in a row; only your 3 latest symbols stay",
  },
  "vanishing-5x5": {
    label: "5×5 Vanishing",
    description: "Four in a row; only your 5 latest symbols stay",
  },
  "vanishing-7x7": {
    label: "7×7 Vanishing",
    description: "Five in a row; only your 8 latest symbols stay",
  },
};

export type BoardVariantOption = ListOption & { variant: CliVariant };

/** A board's name, such as "7×7" or "7×7 Vanishing", as its option shows it. */
export const getBoardVariantLabel = (variant: CliVariant): string =>
  VARIANT_DETAILS[variant].label;

/** Every board: one line wins, then Ultimate, then vanishing symbols. */
const BOARD_VARIANT_OPTIONS: readonly BoardVariantOption[] =
  CLI_VARIANTS.map((variant) => ({ ...VARIANT_DETAILS[variant], variant }));

/** Ranked boards, smallest first. */
const RANKED_BOARD_VARIANT_OPTIONS: readonly BoardVariantOption[] =
  RANKED_VARIANTS.map((variant) => ({ ...VARIANT_DETAILS[variant], variant }));

/** The boards a setup offers and the one preselected. */
export const getBoardVariantChoices = (gameType: GameType) =>
  gameType === "ranked"
    ? {
        options: RANKED_BOARD_VARIANT_OPTIONS,
        initialIndex: RANKED_VARIANTS.indexOf(DEFAULT_RANKED_VARIANT),
      }
    : {
        options: BOARD_VARIANT_OPTIONS,
        initialIndex: CLI_VARIANTS.indexOf(DEFAULT_VARIANT),
      };
