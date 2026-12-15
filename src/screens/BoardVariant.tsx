import type { BoardVariantOption } from "@/features/BoardVariant/constants/boardVariantOptions";

import { useState } from "react";

import { OptionScreen } from "@/components/OptionScreen";
import { useBoardVariantNavigation } from "@/features/BoardVariant";
import { getVariantDescriptor } from "@/features/Game/engine/gameEngine";
import {
  getBoardTooWideMessage,
  getRequiredColumns,
} from "@/features/Game/utils/terminalWidth";
import { useTerminalColumns } from "@/hooks/useTerminalColumns";
import { ROUTES, getSetupBreadcrumbs } from "@/navigation";
import { beep } from "@/services/settings";

export const BoardVariant = () => {
  const { gameType, options, initialIndex, selectBoardVariant } =
    useBoardVariantNavigation();
  const columns = useTerminalColumns();
  const [error, setError] = useState<string | null>(null);

  // A board wider than the terminal would break the frame, so it is refused
  // here, before any game starts.
  const select = (option: BoardVariantOption) => {
    const size = getVariantDescriptor(option.variant);
    if (columns < getRequiredColumns(size)) {
      beep();
      setError(getBoardTooWideMessage(size, columns));
      return;
    }
    setError(null);
    selectBoardVariant(option);
  };

  return (
    <OptionScreen
      {...getSetupBreadcrumbs(ROUTES.board, gameType)}
      options={options}
      initialIndex={initialIndex}
      backHint="esc Back"
      error={error}
      onSelect={select}
    />
  );
};
