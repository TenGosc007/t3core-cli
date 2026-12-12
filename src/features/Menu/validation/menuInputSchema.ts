import * as z from "@/utils/zod";

import { MENU_OPTIONS } from "../constants/menuOptions";

export const menuInputSchema = z.coerce
  .number()
  .check(z.int(), z.minimum(1), z.maximum(MENU_OPTIONS.length));
