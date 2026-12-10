import { OptionScreen } from "@/components/OptionScreen";
import {
  DEFAULT_DIFFICULTY_INDEX,
  DIFFICULTY_OPTIONS,
  useDifficultyNavigation,
} from "@/features/Difficulty";
import { GAME_MODE } from "@/features/Game/engine/types";

export const Difficulty = () => {
  const { mode, selectDifficulty } = useDifficultyNavigation();

  return (
    <OptionScreen
      title={mode === GAME_MODE.aivsai ? "AI Difficulty" : "Difficulty"}
      options={DIFFICULTY_OPTIONS}
      initialIndex={DEFAULT_DIFFICULTY_INDEX}
      backHint="esc Back"
      onSelect={selectDifficulty}
    />
  );
};
