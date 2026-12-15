import * as z from "@/utils/zod";

import { RECORD_CATEGORIES } from "../constants/recordCategories";

/** A typed category number, from 1. */
export const recordCategoryInputSchema = z.coerce
  .number()
  .check(z.int(), z.minimum(1), z.maximum(RECORD_CATEGORIES.length));
