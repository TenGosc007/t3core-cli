import { Box, Text } from "ink";
import { Fragment } from "react";

type Props = {
  label: string;
  /**
   * The choices made on earlier screens, shown dimmed before the label, such
   * as "🎮 Casual / Player vs AI".
   */
  trail?: readonly string[];
};

export const Header = ({ label, trail = [] }: Props) => {
  return (
    <Box borderLeft={false} borderRight={false} borderDimColor>
      <Text>
        <Text color="cyan" bold>
          ●
        </Text>{" "}
        {trail.map((step) => (
          <Fragment key={step}>
            <Text dimColor>{step}</Text>
            <Text dimColor> / </Text>
          </Fragment>
        ))}
        <Text underline>{label}</Text>
      </Text>
    </Box>
  );
};
