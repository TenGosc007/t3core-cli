import type { OnlineEnding } from "@/features/Game/engine";
import type {
  GameContext,
  GameState,
} from "@/features/Online/session/gameState";

import { describe, expect, it } from "vitest";

import { mergeGames, NEW_GAME } from "@/features/Online/session/gameState";

import { judgeMoves } from "../../../helpers/judgeMoves";

const asO: GameContext = {
  variant: "classic-3x3",
  localSymbol: "O",
  judge: judgeMoves,
};
const asX: GameContext = { ...asO, localSymbol: "X" };

const game = (
  moves: number[],
  ending: OnlineEnding | null = null,
): GameState => ({ moves, ending });

const resigned = (player: "O" | "X"): OnlineEnding => ({ reason: "resigned", player });
const absent = (player: "O" | "X"): OnlineEnding => ({ reason: "absent", player });

describe("mergeGames", () => {
  it("adds the opponent's next move", () => {
    expect(mergeGames(game([4]), game([4, 0]), asO)).toEqual(game([4, 0]));
  });

  it("returns the same object for an equal or older game", () => {
    const local = game([4, 0, 8]);
    expect(mergeGames(local, game([4, 0, 8]), asO)).toBe(local);
    expect(mergeGames(local, NEW_GAME, asO)).toBe(local);
  });

  it.each([
    ["another history", game([4]), game([5, 0]), asO],
    ["another older history", game([4, 0]), game([5]), asO],
    ["a move in our turn", NEW_GAME, game([4]), asO],
    ["two new moves", game([4]), game([4, 0, 8]), asO],
    ["a taken cell", game([4]), game([4, 4]), asO],
    ["a move after the end", game([0, 3, 1, 4, 2]), game([0, 3, 1, 4, 2, 8]), asO],
  ])("refuses %s", (_, local, remote, context) => {
    expect(mergeGames(local, remote, context)).toBeNull();
  });

  it("accepts the opponent's resignation and our absence", () => {
    expect(mergeGames(game([4]), game([4], resigned("X")), asO)?.ending).toEqual(
      resigned("X"),
    );
    expect(mergeGames(game([4]), game([4], absent("O")), asO)?.ending).toEqual(
      absent("O"),
    );
  });

  it("does not let the opponent resign for us or be absent themselves", () => {
    const local = game([4]);
    expect(mergeGames(local, game([4], resigned("O")), asO)).toBe(local);
    expect(mergeGames(local, game([4], absent("X")), asO)).toBe(local);
  });

  it("keeps a resignation when an ordinary move crossed it", () => {
    const afterO = mergeGames(
      game([4], resigned("O")),
      game([4, 0]),
      asO,
    );
    const afterX = mergeGames(game([4, 0]), game([4], resigned("O")), asX);
    expect(afterO).toEqual(game([4, 0], resigned("O")));
    expect(afterX).toEqual(afterO);
  });

  it("prefers a winning move that crossed a resignation", () => {
    // O resigns while X completes the column 0-3-6.
    const before = [1, 0, 2, 3, 4];
    const afterO = mergeGames(
      game(before, resigned("O")),
      game([...before, 6]),
      asO,
    );
    const afterX = mergeGames(
      game([...before, 6]),
      game(before, resigned("O")),
      asX,
    );
    expect(afterO).toEqual(game([...before, 6]));
    expect(afterX).toEqual(afterO);
  });

  it.each([
    [resigned("O"), resigned("X"), resigned("O")],
    [absent("X"), absent("O"), absent("O")],
    [absent("X"), resigned("X"), resigned("X")],
    [resigned("O"), absent("O"), resigned("O")],
  ])("agrees when O reports %j and X reports %j", (byO, byX, expected) => {
    const afterO = mergeGames(game([4], byO), game([4], byX), asO);
    const afterX = mergeGames(game([4], byX), game([4], byO), asX);
    expect(afterO?.ending).toEqual(expected);
    expect(afterX?.ending).toEqual(expected);
  });
});
