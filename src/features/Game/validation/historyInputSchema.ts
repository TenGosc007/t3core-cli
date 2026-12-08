import { z } from "zod";

export const historyInputSchema = (maxIndex: number) =>
  z.union([
    z.coerce.number().int().min(0).max(maxIndex),
    z.enum(["i", "h"]),
  ]);
