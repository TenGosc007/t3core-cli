import { describe, expect, it } from "vitest";

import { getBorderFill } from "@/components/Layout/getBorderFill";

const lineLength = (columns: number, labelLength: number, share: number) => {
  const { left, right } = getBorderFill(columns, labelLength, share);
  return 1 + left + labelLength + right + 1;
};

describe("getBorderFill", () => {
  it.each([0.5, 0.02])(
    "fills the full width for every terminal size (share %s)",
    (share) => {
      for (let columns = 20; columns <= 300; columns++) {
        expect(lineLength(columns, 13, share)).toBe(columns);
      }
    },
  );

  it("keeps the header centred when the fill is odd", () => {
    expect(getBorderFill(92, 13, 0.5)).toEqual({ left: 39, right: 38 });
  });

  it("keeps a short tail after the version label", () => {
    expect(getBorderFill(92, 8, 0.02)).toEqual({ left: 81, right: 1 });
  });

  it("does not return negative lengths on very narrow terminals", () => {
    expect(getBorderFill(5, 13, 0.5)).toEqual({ left: 0, right: 0 });
  });
});
