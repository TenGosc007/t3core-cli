import type {
  EngineError,
  GameStatus as GameStatusType,
  HistoryEntry,
} from "../../engine/gameEngine";
import type { PlayerRoles } from "../PlayerPrompt/getPlayerLabel";

import { Box, Text } from "ink";

import { formatEngineError } from "../../validation/getMoveError";
import { GameStatus } from "../GameStatus";
import { HistoryList } from "../HistoryList";
import { InputError } from "../InputError";

type Props = {
  gameStatus: GameStatusType;
  roles: PlayerRoles;
  engineError: EngineError | null;
  inputError: string | null;
  history: readonly HistoryEntry[];
  isInHistoryMode: boolean;
  historySelectedIndex: number;
};

export const GameMessages = ({
  gameStatus,
  roles,
  engineError,
  inputError,
  history,
  isInHistoryMode,
  historySelectedIndex,
}: Props) => {
  // An AI failure blocks play, so it takes precedence over input errors.
  const error = engineError ? formatEngineError(engineError) : inputError;

  const renderMessage = () => {
    const isRunning = gameStatus.status === "running";

    if (isInHistoryMode)
      return (
        <HistoryList entries={history} selectedIndex={historySelectedIndex} />
      );
    if (!isRunning)
      return <GameStatus gameStatus={gameStatus} roles={roles} />;
    if (error) return <InputError error={error} />;

    return <Text dimColor>...</Text>;
  };

  return (
    <Box justifyContent="center" marginTop={1}>
      {renderMessage()}
    </Box>
  );
};
