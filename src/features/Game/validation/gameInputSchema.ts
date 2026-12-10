import { z } from "zod";

import { BOARD_LENGTH } from "../constants/gameConstants";

/** Interaction keys that work in every mode. */
export const commandInputSchema = z.enum(["i", "h"]);

export const gameInputSchema = z.union([
  z.coerce.number().int().min(1).max(BOARD_LENGTH),
  commandInputSchema,
]);

/** Field numbers when the user plays; only commands while watching AI vs AI. */
export const getGameInputSchema = (canSelectFields: boolean) =>
  canSelectFields ? gameInputSchema : commandInputSchema;
