import { OptionScreen } from "@/components/OptionScreen";
import {
  FIRST_PLAYER_OPTIONS,
  useFirstPlayerNavigation,
} from "@/features/FirstPlayer";
import { ROUTES, getSetupBreadcrumbs } from "@/navigation";

export const FirstPlayer = () => {
  const { selectFirstPlayer } = useFirstPlayerNavigation();

  return (
    <OptionScreen
      {...getSetupBreadcrumbs(ROUTES.firstPlayer)}
      options={FIRST_PLAYER_OPTIONS}
      backHint="esc Back"
      onSelect={selectFirstPlayer}
    />
  );
};
