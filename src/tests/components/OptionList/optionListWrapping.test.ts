import { renderToString } from "ink";
import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { OptionList } from "@/components/OptionList";

const options = [
  { label: "3×3", description: "Short" },
  { label: "9×9", description: "Nine small boards; win three boards in a row" },
];

const render = (arrowNav: boolean, selectedIndex: number, columns: number) =>
  renderToString(createElement(OptionList, { options, arrowNav, selectedIndex }), {
    columns,
  })
    .split("\n")
    .filter((line) => line.trim() !== "");

describe("OptionList with a description that wraps", () => {
  // Every width, because the space a row loses depends on how much is missing.
  it.each([20, 25, 30, 35, 40, 45, 50])(
    "keeps the labels aligned after the cursor at %i columns",
    (columns) => {
      const [first, second, ...wrapped] = render(true, 1, columns);
      expect(first).toMatch(/^ {2}3×3 · Short/);
      expect(second).toMatch(/^❯ 9×9 ·/);
      expect(wrapped.length).toBeGreaterThan(0);
      for (const line of wrapped) expect(line).toMatch(/^ {2,3}\S/);
    },
  );

  it("keeps the option numbers whole with typed input", () => {
    const [first, second] = render(false, 0, 30);
    expect(first).toMatch(/^\[1\] 3×3/);
    expect(second).toMatch(/^\[2\] 9×9/);
  });
});
