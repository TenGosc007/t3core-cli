import { useSettingsStore } from "@/services/settings";

import { KeyHints } from "../KeyHints";

type Props = {
  hints?: string[];
};

export const ArrowNavHint = ({ hints }: Props) => {
  const arrowNav = useSettingsStore((s) => s.arrowNav);

  if (!arrowNav || !hints) return null;

  return <KeyHints hints={hints} />;
};
