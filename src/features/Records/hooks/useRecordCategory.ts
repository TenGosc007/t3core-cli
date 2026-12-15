import { useInput } from "ink";
import { useState } from "react";

import { useRankingsStore } from "@/services/rankings";
import { beep, useSettingsArrowNav } from "@/services/settings";

import {
  getCategoryIndex,
  RECORD_CATEGORIES,
} from "../constants/recordCategories";
import { getNextCategoryIndex } from "../utils/getNextCategoryIndex";

/**
 * The records table shown on the Records screen: first the category played
 * last, then the one `←`/`→` (with arrow navigation) or a typed number
 * selects.
 */
export const useRecordCategory = () => {
  const arrowNav = useSettingsArrowNav();
  const [index, setIndex] = useState(() =>
    getCategoryIndex(useRankingsStore.getState().lastCategory),
  );

  useInput(
    (_, key) => {
      const next = getNextCategoryIndex(index, RECORD_CATEGORIES.length, key);
      if (next === null) return;
      beep();
      setIndex(next);
    },
    { isActive: arrowNav },
  );

  /** Selects the category with a typed number, from 1. */
  const selectNumber = (value: string) => {
    const next = Number(value) - 1;
    if (next < 0 || next >= RECORD_CATEGORIES.length) return;
    beep();
    setIndex(next);
  };

  return { index, selectNumber };
};
