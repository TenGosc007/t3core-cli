import { Box, Text, useInput } from "ink";

type GameEndFooterProps = {
  message: string;
  onConfirm: () => void;
};

export const GameEndFooter = ({ message, onConfirm }: GameEndFooterProps) => {
  useInput((input, key) => {
    if (key.return || input === " ") {
      onConfirm();
    }
  });

  return (
    <Box padding={1} justifyContent="center">
      <Text dimColor>{message}</Text>
    </Box>
  );
};
