import { OptionScreen } from "@/components/OptionScreen";
import { GAME_MODE_OPTIONS, useGameModeNavigation } from "@/features/GameMode";

export const GameMode = () => {
  const { selectGameMode } = useGameModeNavigation();

  return (
    <OptionScreen
      title="Game Mode"
      options={GAME_MODE_OPTIONS}
      backHint="esc Back to Menu"
      onSelect={selectGameMode}
    />
  );
};
