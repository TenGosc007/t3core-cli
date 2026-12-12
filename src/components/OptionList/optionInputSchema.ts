import * as z from "@/utils/zod";

/** Typed option number, from 1 to `count`. */
export const createOptionInputSchema = (count: number) =>
  z.coerce.number().check(z.int(), z.minimum(1), z.maximum(count));
