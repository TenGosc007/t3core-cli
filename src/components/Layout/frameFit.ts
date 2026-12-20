import { createContext, useContext } from "react";

/**
 * Whether the whole frame fits the terminal's height. Ink clears the entire
 * terminal on every redraw of a frame taller than the window, which makes
 * the screen flicker, so something that redraws on its own, such as a
 * clock, should not redraw then. Call it from an effect or a timer, never
 * during render: it reads the latest layout.
 */
export type FitsTerminal = () => boolean;

const alwaysFits: FitsTerminal = () => true;

/** Provided by `Layout`; outside it, the frame always fits. */
export const FrameFitContext = createContext<FitsTerminal>(alwaysFits);

export const useFrameFitsTerminal = (): FitsTerminal =>
  useContext(FrameFitContext);
