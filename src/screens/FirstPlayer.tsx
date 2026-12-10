import { OptionScreen } from "@/components/OptionScreen";
import {
  FIRST_PLAYER_OPTIONS,
  useFirstPlayerNavigation,
} from "@/features/FirstPlayer";

export const FirstPlayer = () => {
  const { selectFirstPlayer } = useFirstPlayerNavigation();

  return (
    <OptionScreen
      title="Who Starts"
      options={FIRST_PLAYER_OPTIONS}
      backHint="esc Back"
      onSelect={selectFirstPlayer}
    />
  );
};
