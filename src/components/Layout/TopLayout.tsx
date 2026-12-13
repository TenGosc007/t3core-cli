import { Text, useWindowSize } from "ink";

import { getBorderFill } from "./getBorderFill";
import { layoutStyles } from "./layoutStyles";

const header = " Tic Tac Toe ";

export const TopLayout = () => {
  const { columns } = useWindowSize();
  const { left, right } = getBorderFill(columns, header.length, 0.5);

  return (
    <Text color={layoutStyles.color} backgroundColor={layoutStyles.background}>
      ╭{"─".repeat(left)}
      <Text bold color="yellowBright">
        {header}
      </Text>
      {"─".repeat(right)}╮
    </Text>
  );
};
