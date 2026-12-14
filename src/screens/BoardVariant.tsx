import { OptionScreen } from "@/components/OptionScreen";
import {
  BOARD_VARIANT_OPTIONS,
  DEFAULT_BOARD_VARIANT_INDEX,
  useBoardVariantNavigation,
} from "@/features/BoardVariant";
import { ROUTES, getSetupBreadcrumbs } from "@/navigation";

export const BoardVariant = () => {
  const { selectBoardVariant } = useBoardVariantNavigation();

  return (
    <OptionScreen
      {...getSetupBreadcrumbs(ROUTES.board)}
      options={BOARD_VARIANT_OPTIONS}
      initialIndex={DEFAULT_BOARD_VARIANT_INDEX}
      backHint="esc Back"
      onSelect={selectBoardVariant}
    />
  );
};
