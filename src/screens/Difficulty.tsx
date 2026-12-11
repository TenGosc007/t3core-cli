import { OptionScreen } from "@/components/OptionScreen";
import {
  DEFAULT_DIFFICULTY_INDEX,
  DIFFICULTY_OPTIONS,
  useDifficultyNavigation,
} from "@/features/Difficulty";
import { ROUTES, getSetupBreadcrumbs } from "@/navigation";

export const Difficulty = () => {
  const { selectDifficulty } = useDifficultyNavigation();

  return (
    <OptionScreen
      {...getSetupBreadcrumbs(ROUTES.difficulty)}
      options={DIFFICULTY_OPTIONS}
      initialIndex={DEFAULT_DIFFICULTY_INDEX}
      backHint="esc Back"
      onSelect={selectDifficulty}
    />
  );
};
