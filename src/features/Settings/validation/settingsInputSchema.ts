import * as z from "@/utils/zod";

import { SETTINGS_OPTIONS } from "../constants/settingsOptions";

export const settingsInputSchema = z.coerce
  .number()
  .check(z.int(), z.minimum(1), z.maximum(SETTINGS_OPTIONS.length));
