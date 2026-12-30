import { Box, Text } from "ink";

type Props = {
  hints: readonly string[];
};

/** The keys of a screen, in the footer's place. */
export const KeyHints = ({ hints }: Props) => (
  <Box margin={1}>
    <Text dimColor>{hints.join(" · ")}</Text>
  </Box>
);
