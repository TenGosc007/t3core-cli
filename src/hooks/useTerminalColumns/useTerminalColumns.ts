import { useStdout } from "ink";
import { useEffect, useEffectEvent, useState } from "react";

import { terminalColumns } from "@/utils/terminalSize";

/** Width assumed when the output is not a terminal and reports none. */
const DEFAULT_COLUMNS = 80;

/**
 * The terminal's width in columns, updated when the window is resized.
 * `onResize` runs in the `resize` event with the new width, before the
 * render, so a screen can act on it there instead of during render. The
 * listener is removed on unmount.
 */
export const useTerminalColumns = (onResize?: (columns: number) => void) => {
  const { stdout } = useStdout();
  const [columns, setColumns] = useState(
    () => terminalColumns(stdout) ?? DEFAULT_COLUMNS,
  );

  const handleResize = useEffectEvent(() => {
    const next = terminalColumns(stdout) ?? DEFAULT_COLUMNS;
    onResize?.(next);
    setColumns(next);
  });

  useEffect(() => {
    const listener = () => handleResize();
    stdout.on("resize", listener);
    return () => {
      stdout.off("resize", listener);
    };
  }, [stdout]);

  return columns;
};
