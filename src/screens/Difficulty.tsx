import { OptionScreen } from "@/components/OptionScreen";
import {
  DEFAULT_DIFFICULTY_INDEX,
  DIFFICULTY_OPTIONS,
  useDifficultyNavigation,
} from "@/features/Difficulty";
import { ROUTES, getSetupStepTitle, useRouteState } from "@/navigation";

import { getSetupTrail } from "./setupTrail";

export const Difficulty = () => {
  const { selectDifficulty } = useDifficultyNavigation();
  const choices = useRouteState(ROUTES.difficulty);

  return (
    <OptionScreen
      title={getSetupStepTitle(ROUTES.difficulty)}
      trail={getSetupTrail(choices)}
      options={DIFFICULTY_OPTIONS}
      initialIndex={DEFAULT_DIFFICULTY_INDEX}
      backHint="esc Back"
      onSelect={selectDifficulty}
    />
  );
};
