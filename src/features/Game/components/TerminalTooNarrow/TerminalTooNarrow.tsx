import { Box, Text } from "ink";

import { Container } from "@/components/Container";

type Props = {
  /** What happened, then the width needed and the width found. */
  lines: readonly [string, string];
};

/**
 * Replaces the game when its board does not fit the terminal. It stays
 * after the window is widened again: only leaving the screen ends it.
 */
export const TerminalTooNarrow = ({ lines: [what, width] }: Props) => (
  <Container>
    <Text color="red" bold>
      {what}
    </Text>
    <Text>{width}</Text>
    <Box marginTop={1}>
      <Text dimColor>q / Esc Back</Text>
    </Box>
  </Container>
);
