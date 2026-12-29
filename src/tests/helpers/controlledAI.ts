import type * as T3core from "t3core";
import type { AIInput, AIProvider, AIStrategy, SessionSnapshot } from "t3core";

import { vi } from "vitest";

/**
 * An AI engine that answers only when a test calls `respond()`, so tests
 * decide when the AI moves relative to keys, timers and unmounts. Install it
 * with `vi.mock("t3core", ...)` and `withControlledAI`; every game the engine
 * adapter creates then uses it, and is recorded for leak checks.
 */
type Request = {
  input: AIInput;
  resolve: (index: number) => void;
};

/** The part of a game session that tests read. */
type Session = { getSnapshot: () => SessionSnapshot };

const pending = new Set<Request>();
const sessions: WeakRef<Session>[] = [];
const stats = { requests: 0, aborted: 0 };
let ignoreAbort = false;

const ENGINE_ID = "controlled";

const createStrategy = (): AIStrategy => ({
  calculateMove: (input, { signal }) =>
    new Promise<number>((resolve, reject) => {
      stats.requests += 1;
      const request: Request = { input, resolve };
      pending.add(request);
      signal.addEventListener(
        "abort",
        () => {
          stats.aborted += 1;
          if (ignoreAbort) return;
          pending.delete(request);
          reject(new Error("Request cancelled"));
        },
        { once: true },
      );
    }),
  dispose: () => {},
});

const createProvider = (
  variants: readonly string[],
): AIProvider<typeof ENGINE_ID> => ({
  id: ENGINE_ID,
  version: "1.0.0",
  supportedVariants: variants,
  difficulties: [],
  defaultDifficulty: null,
  validateOptions: () => ({}),
  create: createStrategy,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

// Replaces the AI players of a game's options with the controlled engine.
const withControlledPlayers = (options: unknown, provider: AIProvider): unknown => {
  if (!isRecord(options)) return options;
  const ai = { engine: ENGINE_ID };
  if (options.mode === "singleplayer") return { ...options, aiProviders: [provider], ai };
  if (options.mode === "aivsai") return { ...options, aiProviders: [provider], aiPlayers: [ai, ai] };
  return options;
};

/** The t3core module with every created game using the controlled engine. */
export const withControlledAI = (actual: typeof T3core): typeof T3core => {
  const provider = createProvider(actual.VARIANT_IDS);
  const TicTacToe = new Proxy(actual.TicTacToe, {
    construct(target, args: unknown[]) {
      const session: Session = Reflect.construct(target, [
        withControlledPlayers(args[0], provider),
      ]);
      sessions.push(new WeakRef(session));
      return session;
    },
  });
  return { ...actual, TicTacToe };
};

export const controlledAI = {
  /** Requests waiting for an answer. */
  pendingCount: () => pending.size,
  /** Requests started and requests whose signal aborted, since `reset()`. */
  stats: () => ({ ...stats }),
  /**
   * Answers every waiting request with its first legal move, including
   * requests that aborted while `ignoreAbort` was on.
   */
  respond: () => {
    for (const request of [...pending]) {
      pending.delete(request);
      const { board, aiSymbol, lastMove, rules } = request.input;
      const [move] = rules.getLegalMoves(board, aiSymbol, lastMove);
      if (move !== undefined) request.resolve(move);
    }
  },
  /** Behaves like an engine that keeps calculating after its signal aborts. */
  setIgnoreAbort: (value: boolean) => {
    ignoreAbort = value;
  },
  /** Weak references to every game session created since `reset()`. */
  sessions: (): readonly WeakRef<Session>[] => sessions,
  /** Snapshot of the latest game session, while it is reachable. */
  latestSnapshot: () => sessions.at(-1)?.deref()?.getSnapshot(),
  /**
   * Waits until the latest game takes the user's move. The game screen
   * shows "You: O" before its effect starts the game, so on a loaded test
   * run a key pressed right away would find the game not started yet.
   */
  waitForUserTurn: () =>
    vi.waitFor(() => {
      if (!sessions.at(-1)?.deref()?.getSnapshot().canPlay) {
        throw new Error("the game does not take moves yet");
      }
    }),
  reset: () => {
    pending.clear();
    sessions.length = 0;
    stats.requests = 0;
    stats.aborted = 0;
    ignoreAbort = false;
  },
};
