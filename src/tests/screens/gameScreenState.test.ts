import { describe, expect, it, vi } from "vitest";

import { getActiveInputs, getAfterGameView, getEndFooterProps } from "@/screens/gameScreenState";

/** A running casual game with arrow keys and nothing open. */
const running = {
  canForfeit: false,
  forfeitConfirming: false,
  isStopped: false,
  isGameOver: false,
  arrowNav: true,
  isHistoryModeOn: false,
  isSummaryShown: false,
  isPromptOpen: false,
  isHoldingLeave: false,
};

describe("getActiveInputs", () => {
  it("lets the board and going back read keys in a running game", () => {
    expect(getActiveInputs(running)).toEqual({
      forfeit: false,
      isForfeitOpen: false,
      goBack: true,
      arrowNav: true,
      afterGameViews: false,
      gameEndKeys: false,
    });
  });

  it("asks before giving up a running ranked game, and the question takes the keys", () => {
    const inputs = getActiveInputs({ ...running, canForfeit: true, forfeitConfirming: true });
    expect(inputs).toMatchObject({ forfeit: true, isForfeitOpen: true, goBack: false, arrowNav: false });
  });

  it("gives the narrow-terminal error only going back", () => {
    const inputs = getActiveInputs({ ...running, canForfeit: true, forfeitConfirming: true, isStopped: true });
    expect(inputs).toEqual({
      forfeit: false,
      isForfeitOpen: false,
      goBack: true,
      arrowNav: false,
      afterGameViews: false,
      gameEndKeys: false,
    });
  });

  it("gives the name prompt every key", () => {
    const inputs = getActiveInputs({
      ...running,
      isGameOver: true,
      arrowNav: false,
      isSummaryShown: true,
      isPromptOpen: true,
      isHoldingLeave: true,
    });
    expect(inputs).toMatchObject({ goBack: false, arrowNav: false, afterGameViews: false, gameEndKeys: false });
  });

  it("reads h and i after a game only with typed input and closed history", () => {
    const ended = { ...running, isGameOver: true };
    expect(getActiveInputs({ ...ended, arrowNav: false }).gameEndKeys).toBe(true);
    expect(getActiveInputs(ended).gameEndKeys).toBe(false);
    expect(getActiveInputs({ ...ended, arrowNav: false, isHistoryModeOn: true }).gameEndKeys).toBe(false);
  });

  it("switches the views after a ranked game once the summary is shown", () => {
    expect(getActiveInputs({ ...running, isGameOver: true, isSummaryShown: true }).afterGameViews).toBe(true);
  });
});

describe("getEndFooterProps", () => {
  const confirmPlayAgain = vi.fn();
  const restart = vi.fn();
  const ranked = {
    isRankedEnd: true,
    isPromptOpen: false,
    isHoldingLeave: false,
    isPlayAgainUnlocked: false,
    confirmPlayAgain,
    restart,
  };

  it("restarts at once outside Ranked", () => {
    expect(getEndFooterProps({ ...ranked, isRankedEnd: false })).toEqual({ onRestart: restart });
  });

  it("goes through the play-again gate after a ranked game", () => {
    expect(getEndFooterProps({ ...ranked, isPlayAgainUnlocked: true })).toEqual({
      endMessage: undefined,
      isEndActive: true,
      isEndReady: true,
      onRestart: confirmPlayAgain,
    });
  });

  it("explains the wait for a name, then the prompt's keys", () => {
    expect(getEndFooterProps({ ...ranked, isHoldingLeave: true }).endMessage).toBe(
      "Top 10! Name your record in the summary",
    );
    expect(getEndFooterProps({ ...ranked, isHoldingLeave: true, isPromptOpen: true })).toMatchObject({
      endMessage: "Enter: save the record · Esc: skip",
      isEndActive: false,
    });
  });
});

describe("getAfterGameView", () => {
  it("shows a view only once the summary is shown", () => {
    expect(getAfterGameView(false, "records")).toBeNull();
    expect(getAfterGameView(true, "records")).toBe("records");
  });
});
