import { useInput } from "ink";
import { useState } from "react";

import { copyToClipboard } from "@/services/clipboard";
import { beep } from "@/services/settings";

/** Copies the invitation on `c`; null while there is nothing to copy. */
export const useCopyInvitation = (invitation: string | null) => {
  const [isCopyRequested, setIsCopyRequested] = useState(false);

  useInput(
    (input, key) => {
      if (input !== "c" || key.ctrl || key.meta || invitation === null) return;
      copyToClipboard(invitation);
      beep();
      setIsCopyRequested(true);
    },
    { isActive: invitation !== null },
  );

  return isCopyRequested;
};
