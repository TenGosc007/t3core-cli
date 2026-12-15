/** Milliseconds on a monotonic clock; tests replace this module. */
export const now = (): number => performance.now();
