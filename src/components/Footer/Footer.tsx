import type * as z from "@/utils/zod";

import { useExitConfirm } from "@/hooks/useExitConfirm";
import { useSettingsArrowNav } from "@/services/settings";

import { ArrowNavHint } from "../ArrowNavHint";
import { ConfirmQuestion } from "../ConfirmQuestion";
import { GlobalInput } from "../GlobalInput";

type Props = {
  onSubmit: (value: string) => void;
  hints?: string[];
  arrowNavHints?: string[];
  validationSchema?: z.ZodMiniType<unknown>;
};

export const Footer = ({
  onSubmit,
  hints,
  validationSchema,
  arrowNavHints,
}: Props) => {
  const arrowNav = useSettingsArrowNav();
  const { confirming } = useExitConfirm();

  if (confirming) {
    return <ConfirmQuestion question="Are you sure you want to quit?" />;
  }

  if (arrowNav) {
    return <ArrowNavHint hints={arrowNavHints} />;
  }

  return (
    <GlobalInput
      onSubmit={onSubmit}
      hints={hints}
      validationSchema={validationSchema}
    />
  );
};
