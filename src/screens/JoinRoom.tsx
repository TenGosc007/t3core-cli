import { useInput } from "ink";

import { Container } from "@/components/Container";
import { Header } from "@/components/Header";
import { KeyHints } from "@/components/KeyHints";
import { JoinRoomPrompt } from "@/features/Online/components/JoinRoomPrompt";
import {
  ROUTES,
  getJoinTarget,
  getSetupStepTitle,
  useNavigateBack,
  useNavigateTo,
} from "@/navigation";
import { beep } from "@/services/settings";

import { getSetupTrail } from "./setupTrail";

export const JoinRoom = () => {
  const navigateTo = useNavigateTo();
  const goBack = useNavigateBack();

  // Not useGoBack: `q` can be part of a room code.
  useInput((_, key) => {
    if (!key.escape) return;
    beep();
    goBack();
  });

  return (
    <>
      <Container>
        <Header
          label={getSetupStepTitle(ROUTES.joinRoom)}
          trail={getSetupTrail({ gameType: "online" })}
        />
        <JoinRoomPrompt onJoin={(code) => navigateTo(getJoinTarget(code))} />
      </Container>
      <KeyHints hints={["Type or paste the code", "Enter Join", "esc Back"]} />
    </>
  );
};
