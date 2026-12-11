import { describe, expect, it } from "vitest";

import { createOptionInputSchema } from "@/components/OptionList/optionInputSchema";

describe("createOptionInputSchema", () => {
  const schema = createOptionInputSchema(3);

  it.each(["1", "2", "3"])("accepts option %s", (value) => {
    expect(schema.safeParse(value).success).toBe(true);
  });

  it.each(["0", "4", "1.5", "a"])("rejects %j", (value) => {
    expect(schema.safeParse(value).success).toBe(false);
  });
});
