import { OptionScreen } from "@/components/OptionScreen";
import { GAME_TYPE_OPTIONS, useGameTypeNavigation } from "@/features/GameType";
import { ROUTES, getSetupBreadcrumbs } from "@/navigation";

export const GameType = () => {
  const { selectGameType } = useGameTypeNavigation();

  return (
    <OptionScreen
      {...getSetupBreadcrumbs(ROUTES.gameType)}
      options={GAME_TYPE_OPTIONS}
      backHint="esc Back to Menu"
      onSelect={selectGameType}
    />
  );
};
