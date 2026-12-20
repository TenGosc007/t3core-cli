import type { GamePlayers, VariantDescriptor } from "../../engine/gameEngine";

import { Box, Newline, Text } from "ink";

import { Container } from "@/components/Container";

import { getAIEngineText } from "./getAIEngineText";
import { getGameInfoText } from "./getGameInfoText";

type GameInfoProps = {
  showInfo: boolean;
  variant: VariantDescriptor;
  /** The AI engines, named in the game info; PvP has none. */
  players: GamePlayers;
  /**
   * Every setup choice, such as
   * "🎮 Casual · Player vs AI · 7×7 · Normal · You play O".
   */
  setupLabel: string;
};

export const GameInfo = ({
  showInfo,
  variant,
  players,
  setupLabel,
}: GameInfoProps) => {
  const aiEngineText = getAIEngineText(players);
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
        {/* One line ending in "…" when it does not fit; the whole of it,
            wrapped, while the game info is shown. Ink measures a text's
            height again only when its content changes, so the key gives each
            mode its own text. */}
        <Text
          key={showInfo ? "wrapped" : "truncated"}
          wrap={showInfo ? "wrap" : "truncate-end"}
        >
          {setupLabel}
        </Text>
        {showInfo ? (
          <>
            <Text dimColor italic>
              {getGameInfoText(variant)}
            </Text>
            {aiEngineText === null ? null : (
              <Text dimColor italic>
                {aiEngineText}
              </Text>
            )}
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
