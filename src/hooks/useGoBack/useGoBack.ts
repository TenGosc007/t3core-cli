import type { Key } from "ink";

import { useInput } from "ink";

import { useNavigateBack } from "@/navigation";
import { beep } from "@/services/settings";

import { shouldGoBack } from "./shouldGoBack";

type Props = {
  specialKeys?: (keyof Key)[];
  specialInputs?: string[];
  /** False while the screen handles `q` and `Esc` itself. */
  isActive?: boolean;
};

export const useGoBack = ({
  specialKeys,
  specialInputs,
  isActive = true,
}: Props = {}) => {
  const goBack = useNavigateBack();

  useInput(
    (input, key) => {
      if (shouldGoBack(input, key, { specialKeys, specialInputs })) {
        beep();
        goBack();
      }
    },
    { isActive },
  );
};
