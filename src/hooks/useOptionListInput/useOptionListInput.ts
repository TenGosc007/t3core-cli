import { useInput } from "ink";
import { useState } from "react";

import { useExitAppStore } from "@/services/app";
import { useSettingsArrowNav } from "@/services/settings";
import { handleArrowNavInput, wrapIndex } from "@/utils/arrowNav";

type Props = {
  count: number;
  /** Option highlighted when the list opens. */
  initialIndex?: number;
  onSelect: (index: number) => void;
};

/** Arrow-key selection in a list of `count` options. */
export const useOptionListInput = ({
  count,
  initialIndex = 0,
  onSelect,
}: Props) => {
  const [selectedIndex, setSelectedIndex] = useState(initialIndex);
  const arrowNav = useSettingsArrowNav();
  const confirming = useExitAppStore((s) => s.confirming);

  useInput((_, key) => {
    const result = handleArrowNavInput(key, arrowNav && !confirming);
    if (result.type === "navigate") {
      setSelectedIndex((prev) => wrapIndex(prev, count, result.direction));
    }
    if (result.type === "select") {
      onSelect(selectedIndex);
    }
  });

  return { selectedIndex, arrowNav };
};
