import { Box, Text, useInput } from "ink";

type GameEndFooterProps = {
  message: string;
  onConfirm: () => void;
  /** False while another prompt owns Enter and space. */
  isActive?: boolean;
  /**
   * Whether Enter works yet; the message brightens when it does. Without
   * it the message stays dimmed.
   */
  isReady?: boolean;
};

export const GameEndFooter = ({
  message,
  onConfirm,
  isActive = true,
  isReady,
}: GameEndFooterProps) => {
  useInput(
    (input, key) => {
      if (key.return || input === " ") {
        onConfirm();
      }
    },
    { isActive },
  );

  return (
    <Box padding={1} justifyContent="center">
      <Text dimColor={!isReady}>{message}</Text>
    </Box>
  );
};
