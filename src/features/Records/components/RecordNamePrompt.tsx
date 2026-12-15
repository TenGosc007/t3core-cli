import { Box, Text, useInput } from "ink";
import { useState } from "react";

import { TextInput } from "@/components/TextInput";

import { DEFAULT_RECORD_NAME } from "../constants/recordsConstants";
import { editName, sanitizeName } from "../utils/format";

type Props = {
  position: number;
  /** The name entered last time, offered again. */
  initialName: string;
  onSave: (name: string) => void;
  onSkip: () => void;
};

/**
 * Asks for the name of a top-10 result: Enter saves it, Esc skips it. Every
 * other key edits the name, so the screen must turn off its own handlers
 * while this is shown.
 */
export const RecordNamePrompt = ({
  position,
  initialName,
  onSave,
  onSkip,
}: Props) => {
  const [name, setName] = useState(() => sanitizeName(initialName));

  // TextInput ignores Esc, so skipping needs its own handler.
  useInput((_, key) => {
    if (key.escape) onSkip();
  });

  return (
    <Box>
      <Text bold color="yellow">
        New #{position}! Name:{" "}
      </Text>
      <TextInput
        value={name}
        onChange={(value) => setName((previous) => editName(previous, value))}
        onSubmit={onSave}
        placeholder={DEFAULT_RECORD_NAME}
      />
    </Box>
  );
};
