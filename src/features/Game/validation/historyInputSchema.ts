import * as z from "@/utils/zod";

export const historyInputSchema = (maxIndex: number) =>
  z.union([
    z.coerce.number().check(z.int(), z.minimum(0), z.maximum(maxIndex)),
    z.enum(["i", "h"]),
  ]);
