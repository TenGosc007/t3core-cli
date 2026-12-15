import type { RoutePath } from "@/navigation";
import type { Rankings } from "@/services/rankings/RankingsRepository";

import { render } from "ink";
import { PassThrough } from "node:stream";
import { createElement, Profiler } from "react";
import { vi } from "vitest";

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

/**
 * Lets input, effects and renders settle: React commits with setImmediate,
 * Ink reads input in its own macrotask, and leaving the game disposes it in
 * a zero-delay timer. With faked timers, advance them to run that disposal.
 */
export const flush = async () => {
  for (let i = 0; i < 5; i++) {
    await new Promise((resolve) => setImmediate(resolve));
  }
  await new Promise((resolve) => realSetTimeout(resolve, 0));
  await new Promise((resolve) => setImmediate(resolve));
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
  }: { sound?: boolean; showHistory?: boolean; rankings?: Rankings } = {},
) => {
  // Module-level stores outlive an app; a real process runs only one.
  useSettingsStore.setState({ beep: sound, arrowNav: true, showHistory });
  useExitAppStore.setState({ confirming: false });
  memoryRankings.reset(rankings);
  useRankingsStore.setState({ lastCategory: null });
  useRankingsStore.getState().load();
  const stdout = Object.assign(new PassThrough(), { columns: 100, rows: 40 });
  const stdin = Object.assign(new PassThrough(), {
    isTTY: true,
    setRawMode: () => {},
    ref: () => {},
    unref: () => {},
  });
  let frame = "";
  stdout.on("data", (chunk: Buffer) => {
    frame = chunk.toString();
  });

  let commits = 0;
  let bells = 0;
  const write = vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
    if (chunk === BELL) bells += 1;
    return true;
  });

  const tree = createElement(
    Profiler,
    { id: "app", onRender: () => (commits += 1) },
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
