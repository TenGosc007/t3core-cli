import type { VariantDescriptor } from "../../engine/gameEngine";

import { Box, Newline, Text } from "ink";

import { Container } from "@/components/Container";

import { getGameInfoText } from "./getGameInfoText";

type GameInfoProps = {
  showInfo: boolean;
  variant: VariantDescriptor;
};

export const GameInfo = ({ showInfo, variant }: GameInfoProps) => {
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
