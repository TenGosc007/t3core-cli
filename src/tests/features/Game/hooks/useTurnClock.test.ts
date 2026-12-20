import { render, Text } from "ink";
import { PassThrough } from "node:stream";
import { createElement, Profiler } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useTurnClock } from "@/features/Game/hooks/useTurnClock";

type ProbeProps = {
  turn?: number;
  ticking: boolean;
  read: () => number | null;
  fits?: () => boolean;
};

const Probe = ({ turn = 0, ticking, read, fits = () => true }: ProbeProps) => {
  const clock = useTurnClock({ turn, ticking, readElapsedMs: read, fitsTerminal: fits });
  return createElement(Text, null, clock.fits ? `[${clock.seconds}]` : "[hidden]");
};

// Renders the hook in Ink with a fake terminal; counts its commits.
const renderProbe = (props: ProbeProps) => {
  const stdout = Object.assign(new PassThrough(), { columns: 80, rows: 24 });
  let frame = "";
  let commits = 0;
  stdout.on("data", (chunk: Buffer) => {
    frame = chunk.toString();
  });
  const tree = (next: ProbeProps) =>
    createElement(
      Profiler,
      { id: "probe", onRender: () => (commits += 1) },
      createElement(Probe, next),
    );
  const instance = render(tree(props), {
    stdout: stdout as unknown as NodeJS.WriteStream,
    debug: true,
    patchConsole: false,
  });
  return {
    seconds: () => Number(/\[(\d+)\]/.exec(frame)?.[1]),
    hidden: () => frame.includes("[hidden]"),
    commits: () => commits,
    rerender: (next: ProbeProps) => instance.rerender(tree(next)),
    unmount: () => instance.unmount(),
  };
};

// React commits with setImmediate, which stays real.
const flush = async () => {
  for (let i = 0; i < 3; i++) {
    await new Promise((resolve) => setImmediate(resolve));
  }
};

const advance = async (ms: number) => {
  await flush();
  await vi.advanceTimersByTimeAsync(ms);
  await flush();
};

/** A turn that began `offsetMs` before now, on the faked clock. */
const turnStartedAgo = (offsetMs: number) => {
  const startedAt = Date.now() - offsetMs;
  return () => Date.now() - startedAt;
};

describe("useTurnClock", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("counts whole seconds at each second boundary, one commit per second", async () => {
    // A turn already 300 ms old: the first tick waits for the next second.
    const probe = renderProbe({ read: turnStartedAgo(300), ticking: true });
    await flush();
    expect(probe.seconds()).toBe(0);
    const before = probe.commits();

    await advance(699);
    expect(probe.seconds()).toBe(0);
    // 1 s into the turn, not 1 s after the mount.
    await advance(6);
    expect(probe.seconds()).toBe(1);

    const shown: number[] = [];
    for (let second = 0; second < 9; second++) {
      await advance(1000);
      shown.push(probe.seconds());
    }
    expect(shown).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(probe.commits() - before).toBe(10);
    probe.unmount();
  });

  it("catches up at once when it mounts late in a turn", async () => {
    const probe = renderProbe({ read: turnStartedAgo(3500), ticking: true });
    await advance(0);

    expect(probe.seconds()).toBe(3);
    probe.unmount();
  });

  it("keeps the last time and stops its timer when ticking stops", async () => {
    const read = turnStartedAgo(0);
    const probe = renderProbe({ read, ticking: true });
    await advance(2100);
    expect(probe.seconds()).toBe(2);

    probe.rerender({ read, ticking: false });
    await advance(5000);

    expect(probe.seconds()).toBe(2);
    expect(vi.getTimerCount()).toBe(0);
    probe.unmount();
  });

  it("starts a new turn from 0 without a commit of its own", async () => {
    const probe = renderProbe({ turn: 0, read: turnStartedAgo(0), ticking: true });
    await advance(2100);
    expect(probe.seconds()).toBe(2);

    probe.rerender({ turn: 1, read: turnStartedAgo(0), ticking: true });
    await flush();
    expect(probe.seconds()).toBe(0);
    probe.unmount();
  });

  it("hides once and then redraws nothing while the frame is taller than the terminal", async () => {
    let fits = true;
    const probe = renderProbe({ read: turnStartedAgo(0), ticking: true, fits: () => fits });
    await advance(1005);
    expect(probe.seconds()).toBe(1);

    fits = false;
    const before = probe.commits();
    await advance(5000);

    expect(probe.hidden()).toBe(true);
    expect(probe.commits() - before).toBe(1);

    // The window grows: the next tick shows the current time.
    fits = true;
    await advance(1000);
    expect(probe.seconds()).toBe(7);
    probe.unmount();
  });

  it("shows 0 and sets no timer when the game is not timed", async () => {
    const probe = renderProbe({ read: () => null, ticking: true });
    await advance(3000);

    expect(probe.seconds()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    probe.unmount();
  });

  it("clears its timer on unmount", async () => {
    const probe = renderProbe({ read: turnStartedAgo(0), ticking: true });
    await flush();
    expect(vi.getTimerCount()).toBe(1);

    probe.unmount();
    await flush();
    expect(vi.getTimerCount()).toBe(0);
  });
});
