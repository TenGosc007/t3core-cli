/**
 * Ink types its output as any writable stream, so the terminal size is read
 * only from a stream that reports it, such as a TTY. Piped output, and a TTY
 * that reports 0, give `undefined`, and each caller picks its own fallback.
 */
const readSize = (stream: object, key: "columns" | "rows"): number | undefined => {
  if (!(key in stream)) return undefined;
  const value: unknown = Reflect.get(stream, key);
  return typeof value === "number" && value > 0 ? value : undefined;
};

/** The width of the terminal the stream writes to, in columns. */
export const terminalColumns = (stream: object) => readSize(stream, "columns");

/** The height of the terminal the stream writes to, in rows. */
export const terminalRows = (stream: object) => readSize(stream, "rows");
