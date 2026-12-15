import { Box, Text } from "ink";

type Props = {
  /** The question, without the Y/N answer hint. */
  question: string;
};

/** A yes/no question in the footer; the screen handles `y` and `n`. */
export const ConfirmQuestion = ({ question }: Props) => (
  <Box padding={1}>
    <Text bold>
      {question} <Text underline>Y</Text>/N
    </Text>
  </Box>
);
