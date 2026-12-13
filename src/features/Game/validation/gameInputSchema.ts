import * as z from "@/utils/zod";

/** Interaction keys that work in every mode. */
const commandInputSchema = z.enum(["i", "h"]);

/**
 * Field numbers from 1 to `cellCount` when the user plays; only commands
 * while watching AI vs AI.
 */
export const getGameInputSchema = (
  canSelectFields: boolean,
  cellCount: number,
) =>
  canSelectFields
    ? z.union([
        z.coerce.number().check(z.int(), z.minimum(1), z.maximum(cellCount)),
        commandInputSchema,
      ])
    : commandInputSchema;
