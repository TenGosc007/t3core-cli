import type { AfterGameView } from "../../reducers/gameReducer";

import { Box, Text } from "ink";
import { Fragment } from "react";

import { AFTER_GAME_VIEWS } from "../../reducers/gameReducer";

const LABELS: Record<AfterGameView, string> = {
  board: "Board",
  summary: "Summary",
  records: "Records",
};

type Props = {
  view: AfterGameView;
};

/** The views after a ranked game, with the shown one in brackets. */
export const AfterGameTabs = ({ view }: Props) => {
  const index = AFTER_GAME_VIEWS.indexOf(view);

  return (
    <Box justifyContent="center">
      <Text dimColor={index === 0}>‹ </Text>
      {AFTER_GAME_VIEWS.map((tab, i) => (
        <Fragment key={tab}>
          {i > 0 && <Text dimColor> · </Text>}
          {tab === view ? (
            <Text bold>[ {LABELS[tab]} ]</Text>
          ) : (
            <Text dimColor>{LABELS[tab]}</Text>
          )}
        </Fragment>
      ))}
      <Text dimColor={index === AFTER_GAME_VIEWS.length - 1}> ›</Text>
    </Box>
  );
};
