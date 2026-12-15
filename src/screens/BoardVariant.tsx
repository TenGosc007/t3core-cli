import { OptionScreen } from "@/components/OptionScreen";
import { useBoardVariantNavigation } from "@/features/BoardVariant";
import { ROUTES, getSetupBreadcrumbs } from "@/navigation";

export const BoardVariant = () => {
  const { gameType, options, initialIndex, selectBoardVariant } =
    useBoardVariantNavigation();

  return (
    <OptionScreen
      {...getSetupBreadcrumbs(ROUTES.board, gameType)}
      options={options}
      initialIndex={initialIndex}
      backHint="esc Back"
      onSelect={selectBoardVariant}
    />
  );
};
