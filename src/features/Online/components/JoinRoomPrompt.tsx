import { Box, Text } from "ink";
import { useState } from "react";

import { TextInput } from "@/components/TextInput";
import { beep } from "@/services/settings";

import { cleanCodeInput, submitCode } from "../utils/codeInput";

type Props = {
  onJoin: (code: string) => void;
};

/** Asks for a room code; every key except Enter and Esc can be part of it. */
export const JoinRoomPrompt = ({ onJoin }: Props) => {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const change = (next: string) => {
    setValue(cleanCodeInput(next));
    setError(null);
  };

  const submit = (input: string) => {
    const submission = submitCode(input);
    setError(submission.error);
    if (submission.code === null) beep();
    else onJoin(submission.code);
  };

  return (
    <Box flexDirection="column" marginTop={1}>
      <Box>
        <Text bold>Room code: </Text>
        <TextInput
          value={value}
          onChange={change}
          onSubmit={submit}
          placeholder="ABCD-EFGH-JKMN-PQRS"
        />
      </Box>
      <Box marginTop={1}>
        <Text color="red">{error ?? " "}</Text>
      </Box>
    </Box>
  );
};
