import { OptionScreen } from "@/components/OptionScreen";
import { GAME_MODE_OPTIONS, useGameModeNavigation } from "@/features/GameMode";
import { ROUTES, getSetupBreadcrumbs } from "@/navigation";

export const GameMode = () => {
  const { selectGameMode } = useGameModeNavigation();

  return (
    <OptionScreen
      {...getSetupBreadcrumbs(ROUTES.gameMode)}
      options={GAME_MODE_OPTIONS}
      backHint="esc Back to Menu"
      onSelect={selectGameMode}
    />
  );
};
