import type { VariantDescriptor } from "../../engine/gameEngine";

import { Box, Newline, Text } from "ink";

import { Container } from "@/components/Container";

import { getGameInfoText } from "./getGameInfoText";

type GameInfoProps = {
  showInfo: boolean;
  variant: VariantDescriptor;
  /** The ranked level, such as "🔥 Challenger"; null outside Ranked. */
  rankedLabel: string | null;
};

export const GameInfo = ({ showInfo, variant, rankedLabel }: GameInfoProps) => {
  return (
    <Box
      flexDirection="column"
      borderTop={false}
      borderLeft={false}
      borderRight={false}
      borderStyle="classic"
      borderColor="yellow"
    >
      <Container>
        {rankedLabel && <Text bold>Ranked · {rankedLabel}</Text>}
        {showInfo ? (
          <>
            <Text dimColor italic>
              {getGameInfoText(variant)}
            </Text>
            <Newline />
            <Text italic={false} dimColor>
              Press "i" to hide game info
            </Text>
          </>
        ) : (
          <Text dimColor>Press "i" to show game info</Text>
        )}
      </Container>
    </Box>
  );
};
