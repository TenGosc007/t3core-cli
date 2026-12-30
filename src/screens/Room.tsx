import type { CliVariant } from "@/features/Game/engine/types";

import { useStdout } from "ink";

import { Container } from "@/components/Container";
import { Header } from "@/components/Header";
import { KeyHints } from "@/components/KeyHints";
import { getVariantDescriptor, judgeMoves } from "@/features/Game/engine";
import { getRequiredColumns } from "@/features/Game/utils/terminalWidth";
import { RoomView } from "@/features/Online/components/RoomView";
import { useCopyInvitation } from "@/features/Online/hooks/useCopyInvitation";
import { useRoom } from "@/features/Online/hooks/useRoom";
import { getInvitation } from "@/features/Online/utils/invitation";
import { useGoBack } from "@/hooks/useGoBack";
import { ROUTES, getSetupStepTitle, useRouteState } from "@/navigation";
import { useBrokerStore } from "@/services/network/useBrokerStore";
import { terminalColumns } from "@/utils/terminalSize";

import { getSetupTrail } from "./setupTrail";

export const Room = () => {
  const config = useRouteState(ROUTES.room);
  const brokerUrl = useBrokerStore((state) => state.url);
  const { stdout } = useStdout();

  const canShowBoard = (variant: CliVariant) =>
    (terminalColumns(stdout) ?? Number.POSITIVE_INFINITY) >=
    getRequiredColumns(getVariantDescriptor(variant));
  const active = useRoom({ config, judge: judgeMoves, canShowBoard });

  const isWaiting = active?.snapshot.room.phase === "waiting";
  const isCopyRequested = useCopyInvitation(
    isWaiting ? getInvitation(active.code, brokerUrl) : null,
  );
  useGoBack();

  const variant = config.role === "host" ? config.variant : undefined;
  return (
    <>
      <Container>
        <Header
          label={getSetupStepTitle(ROUTES.room)}
          trail={getSetupTrail({ gameType: "online", variant })}
        />
        {active && (
          <RoomView
            active={active}
            brokerUrl={brokerUrl}
            isCopyRequested={isCopyRequested}
          />
        )}
      </Container>
      <KeyHints
        hints={[...(isWaiting ? ["c Copy the command"] : []), "esc Leave"]}
      />
    </>
  );
};
