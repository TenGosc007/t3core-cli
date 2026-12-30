import type { GameStatus as GameStatusType } from "../../engine/gameEngine";
import type { PlayerRoles } from "../PlayerPrompt/getPlayerLabel";

import { Text } from "ink";

import { SYMBOL_COLORS } from "../../constants/gameConstants";
import { getWinnerText } from "./getWinnerText";

type GameStatusProps = {
  gameStatus: GameStatusType;
  roles: PlayerRoles;
};

export const GameStatus = ({ gameStatus, roles }: GameStatusProps) => {
  if (gameStatus.status === "running") {
    return null;
  }

  if (gameStatus.status === "draw") {
    return (
      <Text bold color="whiteBright">
        The game is a draw 🤝
      </Text>
    );
  }

  const { label, player, symbol, verb, ending } = getWinnerText(
    gameStatus.winner,
    roles,
    gameStatus.reason,
  );

  return (
    <>
      <Text bold color="whiteBright">
        {label}{" "}
      </Text>
      <Text bold color={SYMBOL_COLORS[player]}>
        {symbol}
      </Text>
      <Text bold color="whiteBright">
        {" "}
        {verb}
        {ending}
      </Text>
    </>
  );
};
