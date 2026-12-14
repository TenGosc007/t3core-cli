import { describe, expect, it } from "vitest";

import { countRetained } from "../helpers/memory";

// The leak checks are only as good as this helper: it must report objects
// that are still referenced and nothing else.
describe("countRetained", () => {
  it("reports objects that are still referenced", async () => {
    const kept = Array.from({ length: 5 }, () => ({ payload: new Array(1000).fill(0) }));
    const references = kept.map((object) => new WeakRef(object));

    expect(await countRetained(references, { deadlineMs: 50 })).toBe(5);
    expect(kept).toHaveLength(5);
  });

  it("reports zero once nothing references the objects", async () => {
    const references = Array.from({ length: 5 }, () => new WeakRef({ payload: new Array(1000).fill(0) }));

    expect(await countRetained(references)).toBe(0);
  });
});
