import { OptionScreen } from "@/components/OptionScreen";
import {
  FIRST_PLAYER_OPTIONS,
  useFirstPlayerNavigation,
} from "@/features/FirstPlayer";
import { ROUTES, getSetupStepTitle, useRouteState } from "@/navigation";

import { getSetupTrail } from "./setupTrail";

export const FirstPlayer = () => {
  const { selectFirstPlayer } = useFirstPlayerNavigation();
  const choices = useRouteState(ROUTES.firstPlayer);

  return (
    <OptionScreen
      title={getSetupStepTitle(ROUTES.firstPlayer)}
      trail={getSetupTrail(choices)}
      options={FIRST_PLAYER_OPTIONS}
      backHint="esc Back"
      onSelect={selectFirstPlayer}
    />
  );
};
