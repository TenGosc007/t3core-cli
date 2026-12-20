import type { RoutePath } from "@/navigation";
import type { Rankings } from "@/services/rankings/RankingsRepository";

import { render } from "ink";
import { PassThrough } from "node:stream";
import { createElement, Profiler } from "react";
import { expect, vi } from "vitest";

import { App } from "@/App";
import { useExitAppStore } from "@/services/app";
import { useRankingsStore } from "@/services/rankings";
import { useSettingsStore } from "@/services/settings/useSettingsStore";

import { memoryRankings } from "./memoryRankings";

/** Terminal input for the keys the app handles. */
export const KEYS = {
  up: "\u001B[A",
  down: "\u001B[B",
  left: "\u001B[D",
  right: "\u001B[C",
  enter: "\r",
  escape: "\u001B",
} as const;

const BELL = "\u0007";

// Captured before a test fakes timers, so `flush` works in both modes.
const realSetTimeout = globalThis.setTimeout;
const realNow = () => performance.now();

/** How long `showing` waits for a screen before it fails. */
const SHOWING_TIMEOUT_MS = 3000;

/** Commits and frames of every rendered app, so `flush` sees work going on. */
let activity = 0;

/** Rounds `flush` waits at most, for a screen that keeps redrawing. */
const MAX_FLUSH_ROUNDS = 20;

const settleRound = async () => {
  for (let i = 0; i < 5; i++) {
    await new Promise((resolve) => setImmediate(resolve));
  }
  await new Promise((resolve) => realSetTimeout(resolve, 0));
  await new Promise((resolve) => setImmediate(resolve));
};

/**
 * Lets input, effects and renders settle: React commits with setImmediate,
 * Ink reads input in its own macrotask, and leaving the game disposes it in
 * a zero-delay timer. With faked timers, advance them to run that disposal.
 *
 * React's scheduler works in slices of a few milliseconds, so on a loaded
 * test run an effect, such as the one that starts a game, can come a few
 * rounds later. `flush` therefore repeats until a round renders nothing.
 */
export const flush = async () => {
  for (let round = 0; round < MAX_FLUSH_ROUNDS; round++) {
    const before = activity;
    await settleRound();
    if (activity === before) return;
  }
};

/**
 * Fakes the timers that pace AI vs AI and defer disposal; React and Ink keep
 * their real immediates. `vi.waitFor` advances faked time while it polls.
 */
export const fakeGameTimers = () =>
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

/**
 * Renders the app as `t3core-cli --screen=<screen>` would, in a fake
 * terminal. Test files mock the settings repository so the user's settings
 * file stays untouched; the records start from `rankings`, kept in memory. `commits()` counts React commits, each one an Ink
 * frame; `bells()` counts terminal bells, which ring when sound is on.
 */
export const renderApp = (
  initialScreen: RoutePath,
  {
    sound = false,
    showHistory = false,
    rankings,
    columns = 100,
    rows = 40,
  }: {
    sound?: boolean;
    showHistory?: boolean;
    rankings?: Rankings;
    columns?: number;
    rows?: number;
  } = {},
) => {
  // Module-level stores outlive an app; a real process runs only one.
  useSettingsStore.setState({ beep: sound, arrowNav: true, showHistory });
  useExitAppStore.setState({ confirming: false });
  memoryRankings.reset(rankings);
  useRankingsStore.setState({ lastCategory: null });
  useRankingsStore.getState().load();
  const stdout = Object.assign(new PassThrough(), { columns, rows });
  const stdin = Object.assign(new PassThrough(), {
    isTTY: true,
    setRawMode: () => {},
    ref: () => {},
    unref: () => {},
  });
  let frame = "";
  stdout.on("data", (chunk: Buffer) => {
    frame = chunk.toString();
    activity += 1;
  });

  let commits = 0;
  let bells = 0;
  const write = vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
    if (chunk === BELL) bells += 1;
    return true;
  });

  const tree = createElement(
    Profiler,
    {
      id: "app",
      onRender: () => {
        commits += 1;
        activity += 1;
      },
    },
    createElement(App, { initialScreen }),
  );
  const instance = render(tree, {
    stdout: stdout as unknown as NodeJS.WriteStream,
    stdin: stdin as unknown as NodeJS.ReadStream,
    debug: true,
    patchConsole: false,
  });

  return {
    frame: () => frame,
    commits: () => commits,
    bells: () => bells,
    /** Changes the terminal's size, as when the user resizes the window. */
    resize: async (width: number, height = stdout.rows) => {
      stdout.columns = width;
      stdout.rows = height;
      stdout.emit("resize");
      await flush();
    },
    /** `resize` listeners on the terminal, to check that screens remove theirs. */
    resizeListeners: () => stdout.listenerCount("resize"),
    /**
     * Waits until the frame shows `text`. A loaded test run, such as CI with
     * coverage, can draw a new screen a moment after its key was pressed, so
     * check what a key leads to with this rather than with `frame()` at once.
     * It waits on real timers and never moves faked time, so delays that a
     * test measures with fake timers stay exact.
     */
    showing: async (text: string | RegExp) => {
      const shows = () =>
        typeof text === "string" ? frame.includes(text) : text.test(frame);
      const deadline = realNow() + SHOWING_TIMEOUT_MS;
      while (!shows() && realNow() < deadline) {
        await new Promise((resolve) => realSetTimeout(resolve, 10));
        await flush();
      }
      if (typeof text === "string") expect(frame).toContain(text);
      else expect(frame).toMatch(text);
    },
    press: async (...inputs: string[]) => {
      for (const input of inputs) {
        stdin.write(input);
        await flush();
      }
    },
    unmount: () => {
      instance.unmount();
      write.mockRestore();
    },
  };
};

export type RenderedApp = ReturnType<typeof renderApp>;
