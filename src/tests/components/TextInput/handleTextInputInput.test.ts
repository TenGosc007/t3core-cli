import type { TextInputState } from "@/components/TextInput/handleTextInputInput";
import type { Key } from "ink";

import { describe, expect, it } from "vitest";

import { handleTextInputInput } from "@/components/TextInput/handleTextInputInput";

import { makeKey } from "../../helpers/makeKey";

const press = (
  input: string,
  key: Partial<Key>,
  value: string,
  cursor: number,
) => handleTextInputInput(input, makeKey(key), { value, cursor });

const update = (value: string, cursor: number) => ({
  type: "update",
  state: { value, cursor } satisfies TextInputState,
});

describe("handleTextInputInput", () => {
  it("returns submit on Enter", () => {
    expect(press("", { return: true }, "abc", 3)).toEqual({ type: "submit" });
  });

  describe("cursor movement", () => {
    it("moves the cursor left", () => {
      expect(press("", { leftArrow: true }, "abc", 2)).toEqual(update("abc", 1));
    });

    it("keeps the cursor at the start", () => {
      expect(press("", { leftArrow: true }, "abc", 0)).toEqual(update("abc", 0));
    });

    it("moves the cursor right", () => {
      expect(press("", { rightArrow: true }, "abc", 1)).toEqual(update("abc", 2));
    });

    it("keeps the cursor at the end", () => {
      expect(press("", { rightArrow: true }, "abc", 3)).toEqual(update("abc", 3));
    });
  });

  describe("delete", () => {
    it("removes the character at the cursor", () => {
      expect(press("", { delete: true }, "hello", 1)).toEqual(update("hllo", 1));
    });

    it("removes the last character", () => {
      expect(press("", { delete: true }, "abc", 2)).toEqual(update("ab", 2));
    });

    it("keeps the value when the cursor is at the end", () => {
      expect(press("", { delete: true }, "abc", 3)).toEqual(update("abc", 3));
    });
  });

  describe("backspace", () => {
    it("removes the character before the cursor and moves back", () => {
      expect(press("", { backspace: true }, "hello", 2)).toEqual(update("hllo", 1));
    });

    it("removes the first character", () => {
      expect(press("", { backspace: true }, "abc", 1)).toEqual(update("bc", 0));
    });

    it("returns noop at the start", () => {
      expect(press("", { backspace: true }, "abc", 0)).toEqual({ type: "noop" });
    });
  });

  describe("insert", () => {
    it("inserts a character at the cursor and advances it", () => {
      expect(press("X", {}, "abc", 1)).toEqual(update("aXbc", 2));
    });

    it("inserts at the beginning", () => {
      expect(press("X", {}, "abc", 0)).toEqual(update("Xabc", 1));
    });

    it("inserts at the end", () => {
      expect(press("X", {}, "abc", 3)).toEqual(update("abcX", 4));
    });

    it("inserts pasted text and moves past it", () => {
      expect(press("XY", {}, "abc", 1)).toEqual(update("aXYbc", 3));
    });

    it("ignores ctrl and meta combinations", () => {
      expect(press("a", { ctrl: true }, "abc", 1)).toEqual({ type: "noop" });
      expect(press("a", { meta: true }, "abc", 1)).toEqual({ type: "noop" });
    });

    it("returns noop on empty input with no special key", () => {
      expect(press("", {}, "abc", 1)).toEqual({ type: "noop" });
    });
  });
});
