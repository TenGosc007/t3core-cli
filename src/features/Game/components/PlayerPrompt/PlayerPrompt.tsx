import type { PlayerSymbol } from "../../engine/gameEngine";
import type { PlayerRoles } from "./getPlayerLabel";

import { Box, Text } from "ink";

import { Spinner } from "@/components/Spinner";

import { SYMBOL_COLORS } from "../../constants/gameConstants";
import { getPlayerLabel } from "./getPlayerLabel";

type PlayerPromptProps = {
  /** Player to move, or null when the game is over. */
  player: PlayerSymbol | null;
  roles: PlayerRoles;
  isAIThinking: boolean;
};

export const PlayerPrompt = ({
  player,
  roles,
  isAIThinking,
}: PlayerPromptProps) => {
  if (player === null) {
    return (
      <Box justifyContent="center">
        <Text underline>Game over</Text>
      </Box>
    );
  }

  return (
    <Box justifyContent="center" gap={1}>
      <Text underline>{getPlayerLabel(player, roles)}:</Text>
      <Text color={SYMBOL_COLORS[player]} bold>
        {player}
      </Text>
      {isAIThinking ? <Spinner /> : null}
    </Box>
  );
};
