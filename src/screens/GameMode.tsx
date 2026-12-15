import { OptionScreen } from "@/components/OptionScreen";
import { GAME_MODE_OPTIONS, useGameModeNavigation } from "@/features/GameMode";
import { ROUTES, getSetupStepTitle } from "@/navigation";

import { getSetupTrail } from "./setupTrail";

export const GameMode = () => {
  const { selectGameMode } = useGameModeNavigation();

  return (
    <OptionScreen
      title={getSetupStepTitle(ROUTES.gameMode)}
      trail={getSetupTrail({ gameType: "casual" })}
      options={GAME_MODE_OPTIONS}
      backHint="esc Back"
      onSelect={selectGameMode}
    />
  );
};
