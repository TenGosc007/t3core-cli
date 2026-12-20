import type { DOMElement } from "ink";

import { Box, measureElement, useStdout } from "ink";
import { type ReactNode, useCallback, useRef } from "react";

import { terminalRows } from "@/utils/terminalSize";

import { BottomLayout } from "./BottomLayout";
import { FrameFitContext } from "./frameFit";
import { layoutStyles } from "./layoutStyles";
import { TopLayout } from "./TopLayout";

/** The top and bottom border lines around the box. */
const BORDER_ROWS = 2;

type Props = {
  children: ReactNode;
};

export const Layout = ({ children }: Props) => {
  const { stdout } = useStdout();
  const boxRef = useRef<DOMElement>(null);
  // Strictly lower than the window: Ink also clears a frame that exactly
  // fills it on Windows, and when a frame shrinks from that height.
  const fitsTerminal = useCallback(() => {
    const box = boxRef.current;
    if (box === null) return true;
    // Output that is not a terminal reports no rows and never clears.
    const rows = terminalRows(stdout) ?? Number.POSITIVE_INFINITY;
    return measureElement(box).height + BORDER_ROWS < rows;
  }, [stdout]);

  return (
    <FrameFitContext value={fitsTerminal}>
      <TopLayout />
      <Box
        ref={boxRef}
        borderStyle="round"
        borderColor={layoutStyles.color}
        borderTop={false}
        borderBottom={false}
        backgroundColor={layoutStyles.background}
        borderBackgroundColor={layoutStyles.background}
        flexDirection="column"
      >
        {children}
      </Box>
      <BottomLayout />
    </FrameFitContext>
  );
};
