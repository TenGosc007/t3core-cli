import type { CliVariant } from "@/features/Game/engine/types";
import type { ActiveRoom } from "@/features/Online/session/activeRoom";

import { useStdout } from "ink";

import { Container } from "@/components/Container";
import { Header } from "@/components/Header";
import { KeyHints } from "@/components/KeyHints";
import {
  getVariantDescriptor,
  judgeMoves,
  ONLINE_MODE,
} from "@/features/Game/engine";
import { useShowFieldNumbers } from "@/features/Game/hooks/useShowFieldNumbers";
import { getRequiredColumns } from "@/features/Game/utils/terminalWidth";
import { RoomView } from "@/features/Online/components/RoomView";
import { useCopyInvitation } from "@/features/Online/hooks/useCopyInvitation";
import { useRoom } from "@/features/Online/hooks/useRoom";
import { getInvitation } from "@/features/Online/utils/invitation";
import { useGoBack } from "@/hooks/useGoBack";
import { ROUTES, getSetupStepTitle, useRouteState } from "@/navigation";
import { useBrokerStore } from "@/services/network/useBrokerStore";
import { terminalColumns } from "@/utils/terminalSize";

import { OnlineGame } from "./OnlineGame";
import { getSetupTrail } from "./setupTrail";

type LobbyProps = {
  /** Null until the room is open, on the first render. */
  active: ActiveRoom | null;
  variant: CliVariant | undefined;
};

/** The room before its first game. */
const Lobby = ({ active, variant }: LobbyProps) => {
  const brokerUrl = useBrokerStore((state) => state.url);
  const isWaiting = active?.snapshot.room.phase === "waiting";
  const isCopyRequested = useCopyInvitation(
    isWaiting ? getInvitation(active.code, brokerUrl) : null,
  );
  useGoBack();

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

/** Keeps the room open while its lobby and its games take turns. */
export const Room = () => {
  const config = useRouteState(ROUTES.room);
  const { stdout } = useStdout();
  const showNumbers = useShowFieldNumbers(ONLINE_MODE);

  const canShowBoard = (variant: CliVariant) =>
    (terminalColumns(stdout) ?? Number.POSITIVE_INFINITY) >=
    getRequiredColumns({ ...getVariantDescriptor(variant), showNumbers });
  const active = useRoom({ config, judge: judgeMoves, canShowBoard });

  const room = active?.snapshot.room;
  if (active && room && "game" in room && room.game !== null) {
    return (
      <OnlineGame
        room={active.room}
        variant={room.game.variant}
        closeReason={room.phase === "closed" ? room.reason : null}
      />
    );
  }
  return (
    <Lobby
      active={active}
      variant={config.role === "host" ? config.variant : undefined}
    />
  );
};
