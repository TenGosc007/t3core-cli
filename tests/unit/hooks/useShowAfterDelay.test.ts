import { render, Text } from "ink";
import { PassThrough } from "node:stream";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useShowAfterDelay } from "@/hooks/useShowAfterDelay";

const DELAY = 200;

const Probe = ({ value }: { value: object | null }) =>
  createElement(Text, null, String(useShowAfterDelay(value, DELAY)));

// Renders the hook in Ink with a fake terminal and reads its latest frame.
const renderProbe = (value: object | null) => {
  const stdout = Object.assign(new PassThrough(), { columns: 80, rows: 24 });
  let frame = "";
  stdout.on("data", (chunk: Buffer) => {
    frame = chunk.toString();
  });
  const instance = render(createElement(Probe, { value }), {
    stdout: stdout as unknown as NodeJS.WriteStream,
    debug: true,
    patchConsole: false,
  });
  return {
    shown: () => frame.includes("true"),
    rerender: (next: object | null) =>
      instance.rerender(createElement(Probe, { value: next })),
    unmount: () => instance.unmount(),
  };
};

// React schedules commits with setImmediate, which stays real, so flushing
// a few macrotasks lets pending effects and renders complete.
const flush = async () => {
  for (let i = 0; i < 3; i++) {
    await new Promise((resolve) => setImmediate(resolve));
  }
};

// Commits pending work, advances the faked setTimeout, then commits again.
const advance = async (ms: number) => {
  await flush();
  await vi.advanceTimersByTimeAsync(ms);
  await flush();
};

describe("useShowAfterDelay", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("stays hidden for null", async () => {
    const probe = renderProbe(null);
    await advance(DELAY * 2);

    expect(probe.shown()).toBe(false);
    probe.unmount();
  });

  it("shows only after the key has lasted for the delay", async () => {
    const probe = renderProbe({});
    await advance(DELAY - 1);
    expect(probe.shown()).toBe(false);

    await advance(1);

    expect(probe.shown()).toBe(true);
    probe.unmount();
  });

  it("hides at once when the key becomes null", async () => {
    const probe = renderProbe({});
    await advance(DELAY);

    probe.rerender(null);
    await advance(0);

    expect(probe.shown()).toBe(false);
    probe.unmount();
  });

  it("restarts the delay for a new key", async () => {
    const probe = renderProbe({});
    await advance(DELAY);

    probe.rerender({});
    await advance(0);
    expect(probe.shown()).toBe(false);

    await advance(DELAY);

    expect(probe.shown()).toBe(true);
    probe.unmount();
  });

  it("never shows a key that ends before the delay", async () => {
    const probe = renderProbe({});
    await advance(DELAY / 2);
    probe.rerender(null);

    await advance(DELAY * 2);

    expect(probe.shown()).toBe(false);
    probe.unmount();
  });
});
