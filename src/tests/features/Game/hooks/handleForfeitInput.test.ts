import { describe, expect, it } from "vitest";

import { handleForfeitInput } from "@/features/Game/hooks/useForfeitConfirm/handleForfeitInput";

import { makeKey } from "../../../helpers/makeKey";

const NO_KEY = makeKey();

describe("handleForfeitInput", () => {
  it.each([
    ["q", NO_KEY],
    ["", makeKey({ escape: true })],
  ] as const)("asks before giving up on %j", (input, key) => {
    expect(handleForfeitInput(input, key, false)).toEqual({ type: "ask" });
  });

  it("ignores other keys before the question", () => {
    expect(handleForfeitInput("y", NO_KEY, false)).toEqual({ type: "noop" });
  });

  it("gives up on y and keeps playing on n", () => {
    expect(handleForfeitInput("y", NO_KEY, true)).toEqual({ type: "forfeit" });
    expect(handleForfeitInput("n", NO_KEY, true)).toEqual({ type: "cancel" });
  });

  it.each([
    ["q", NO_KEY],
    ["", makeKey({ return: true })],
    ["", makeKey({ escape: true })],
  ] as const)("waits for y or n while the question is open, not %j", (input, key) => {
    expect(handleForfeitInput(input, key, true)).toEqual({ type: "noop" });
  });
});
