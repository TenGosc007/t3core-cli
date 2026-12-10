import { z } from "zod";

/** Typed option number, from 1 to `count`. */
export const createOptionInputSchema = (count: number) =>
  z.coerce.number().int().min(1).max(count);
