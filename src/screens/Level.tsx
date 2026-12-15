import { OptionScreen } from "@/components/OptionScreen";
import {
  RANKED_LEVEL_OPTIONS,
  useRankedLevelNavigation,
} from "@/features/RankedLevel";
import { ROUTES, getSetupStepTitle, useRouteState } from "@/navigation";

import { getSetupTrail } from "./setupTrail";

export const Level = () => {
  const { selectLevel } = useRankedLevelNavigation();
  const choices = useRouteState(ROUTES.level);

  return (
    <OptionScreen
      title={getSetupStepTitle(ROUTES.level)}
      trail={getSetupTrail(choices)}
      options={RANKED_LEVEL_OPTIONS}
      backHint="esc Back"
      onSelect={selectLevel}
    />
  );
};
