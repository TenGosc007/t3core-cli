import { useEffect, useState } from "react";

/**
 * Whether `key` has stayed the same non-null value for at least `delayMs`.
 * Use it to show an indicator only for work that takes noticeably long.
 * A new key restarts the delay and null hides the indicator at once; the
 * timer is cleared on every change and on unmount.
 */
export const useShowAfterDelay = (
  key: object | null,
  delayMs: number,
): boolean => {
  // The key whose delay has elapsed. Comparing keys, rather than storing a
  // flag, means a later key never inherits an earlier key's elapsed delay.
  const [elapsedKey, setElapsedKey] = useState<object | null>(null);

  useEffect(() => {
    if (key === null) return;
    const timer = setTimeout(() => setElapsedKey(key), delayMs);
    return () => clearTimeout(timer);
  }, [key, delayMs]);

  return key !== null && elapsedKey === key;
};
