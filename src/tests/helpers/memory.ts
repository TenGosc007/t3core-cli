import { setTimeout as delay } from "node:timers/promises";

const collect = () => {
  const { gc } = globalThis;
  if (typeof gc !== "function") {
    throw new Error("Leak checks need node --expose-gc; run them in the memory project");
  }
  gc();
};

/**
 * Counts the objects behind `references` that are still reachable after
 * garbage collection; zero means nothing holds them any more. Work that ends
 * asynchronously, such as a disposal deferred to the next tick, can hold an
 * object briefly, so collection repeats until every object is gone or
 * `deadlineMs` passes. A slow machine therefore does not report a leak, and a
 * passing check still ends quickly.
 */
export const countRetained = async (
  references: readonly WeakRef<object>[],
  { deadlineMs = 2000 }: { deadlineMs?: number } = {},
): Promise<number> => {
  const deadline = Date.now() + deadlineMs;
  let retained: number;
  do {
    for (let i = 0; i < 3; i++) {
      await delay(10);
      collect();
    }
    retained = references.filter((reference) => reference.deref() !== undefined).length;
  } while (retained > 0 && Date.now() < deadline);
  return retained;
};
