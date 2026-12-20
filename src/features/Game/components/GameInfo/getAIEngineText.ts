import type { AIPlayerSummary, GamePlayers } from "../../engine/gameEngine";

/** What each built-in t3core engine does, as players read it. */
const BUILTIN_ENGINE_NAMES = {
  alphabeta: "alpha-beta search",
  mcts: "Monte Carlo tree search",
  random: "random moves",
} as const satisfies Record<
  Exclude<AIPlayerSummary["engine"], "external">,
  string
>;

/**
 * The engine an AI player uses. An external engine is named by its provider,
 * which t3core 3.0 snapshots do not have.
 */
const getEngineName = (ai: AIPlayerSummary): string => {
  if (ai.engine !== "external") return BUILTIN_ENGINE_NAMES[ai.engine];
  return ai.provider === undefined
    ? "external engine"
    : `external engine "${ai.provider}"`;
};

/**
 * The AI engine of a game, such as "AI engine: alpha-beta search", or null
 * without an AI player. Two AI players with different engines are named by
 * symbol.
 */
export const getAIEngineText = ({ O, X }: GamePlayers): string | null => {
  const o = O === null ? null : getEngineName(O);
  const x = X === null ? null : getEngineName(X);
  if (o === null || x === null || o === x) {
    const name = o ?? x;
    return name === null ? null : `AI engine: ${name}`;
  }
  return `AI engines: X ${x} · O ${o}`;
};
