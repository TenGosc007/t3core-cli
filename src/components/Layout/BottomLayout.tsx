import { Text, useWindowSize } from "ink";

import { getAppVersion } from "@/utils/appInfo";

import { getBorderFill } from "./getBorderFill";
import { layoutStyles } from "./layoutStyles";

const versionLabel = ` v${getAppVersion()} `;

export const BottomLayout = () => {
  const { columns } = useWindowSize();
  const { left, right } = getBorderFill(columns, versionLabel.length, 0.02);

  return (
    <Text color={layoutStyles.color} backgroundColor={layoutStyles.background}>
      ╰{"─".repeat(left)}
      <Text dimColor color="white">
        {versionLabel}
      </Text>
      {"─".repeat(right)}╯
    </Text>
  );
};
