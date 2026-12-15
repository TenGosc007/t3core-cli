import { OptionScreen } from "@/components/OptionScreen";
import {
  RANKED_LEVEL_OPTIONS,
  useRankedLevelNavigation,
} from "@/features/RankedLevel";
import { ROUTES, getSetupBreadcrumbs } from "@/navigation";

export const Level = () => {
  const { selectLevel } = useRankedLevelNavigation();

  return (
    <OptionScreen
      {...getSetupBreadcrumbs(ROUTES.level, "ranked")}
      options={RANKED_LEVEL_OPTIONS}
      backHint="esc Back"
      onSelect={selectLevel}
    />
  );
};
