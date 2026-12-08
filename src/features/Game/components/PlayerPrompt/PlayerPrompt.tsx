import type { PlayerSymbol } from "../../engine/gameEngine";

import { Box, Text } from "ink";

import { Spinner } from "@/components/Spinner";

import { SYMBOL_COLORS } from "../../constants/gameConstants";
import { getPlayerLabel } from "./getPlayerLabel";

type PlayerPromptProps = {
  currentPlayer: PlayerSymbol;
  humanSymbol: PlayerSymbol | null;
  isAIThinking: boolean;
};

export const PlayerPrompt = ({
  currentPlayer,
  humanSymbol,
  isAIThinking,
}: PlayerPromptProps) => {
  return (
    <Box justifyContent="center" gap={1}>
      <Text underline>{getPlayerLabel(currentPlayer, humanSymbol)}:</Text>
      <Text color={SYMBOL_COLORS[currentPlayer]} bold>
        {currentPlayer}
      </Text>
      {isAIThinking ? <Spinner /> : null}
    </Box>
  );
};
