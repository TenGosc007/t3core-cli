import type { ListOption } from "@/components/OptionList";
import type { CliVariant } from "@/features/Game/engine/types";

import { CLI_VARIANTS, DEFAULT_VARIANT } from "@/features/Game/engine/types";

// Descriptions follow the t3core variants; a test checks them against
// each variant's winning line length.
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
};

export type BoardVariantOption = ListOption & { variant: CliVariant };

/** Boards, smallest first. */
export const BOARD_VARIANT_OPTIONS: readonly BoardVariantOption[] =
  CLI_VARIANTS.map((variant) => ({ ...VARIANT_DETAILS[variant], variant }));

export const DEFAULT_BOARD_VARIANT_INDEX = CLI_VARIANTS.indexOf(DEFAULT_VARIANT);
