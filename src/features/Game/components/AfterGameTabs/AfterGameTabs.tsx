import type { AfterGameView } from "../../reducers/gameReducer";

import { Box, Text } from "ink";
import { Fragment } from "react";

import { AFTER_GAME_VIEWS } from "../../reducers/gameReducer";

const LABELS: Record<AfterGameView, string> = {
  board: "Board",
  summary: "Summary",
  records: "Records",
};

const getTabLabel = (tab: AfterGameView, index: number, showNumbers: boolean) =>
  showNumbers ? `${index + 1} ${LABELS[tab]}` : LABELS[tab];

type Props = {
  view: AfterGameView;
  /** Shows each view's number key, for typed input without arrow keys. */
  showNumbers?: boolean;
};

/** The views after a ranked game, with the shown one in brackets. */
export const AfterGameTabs = ({ view, showNumbers = false }: Props) => {
  const index = AFTER_GAME_VIEWS.indexOf(view);

  return (
    <Box justifyContent="center">
      <Text dimColor={index === 0}>‹ </Text>
      {AFTER_GAME_VIEWS.map((tab, i) => (
        <Fragment key={tab}>
          {i > 0 && <Text dimColor> · </Text>}
          {tab === view ? (
            <Text bold>[ {getTabLabel(tab, i, showNumbers)} ]</Text>
          ) : (
            <Text dimColor>{getTabLabel(tab, i, showNumbers)}</Text>
          )}
        </Fragment>
      ))}
      <Text dimColor={index === AFTER_GAME_VIEWS.length - 1}> ›</Text>
    </Box>
  );
};
