import type { ActiveRoom } from "../session/activeRoom";
import type { RoomGame, RoomState } from "../session/types";
import type { ConnectionState } from "@/services/network/transport";
import type { ReactNode } from "react";

import { Box, Text } from "ink";

import { Spinner } from "@/components/Spinner";
import { useShowAfterDelay } from "@/hooks/useShowAfterDelay";
import { getPublicBrokerUrl } from "@/services/network/brokerUrl";

import { formatRoomCode } from "../protocol/roomCode";
import { getInvitation } from "../utils/invitation";
import { CLOSE_TEXTS, WAITING_NOTICES } from "../utils/roomTexts";

/** Public brokers sometimes need several seconds, so this is not an error yet. */
const SLOW_CONNECTION_MS = 10_000;
const CONNECTING = {};

const Progress = ({ children }: { children: ReactNode }) => (
  <Box>
    <Text color="cyan">
      <Spinner />{" "}
    </Text>
    <Text>{children}</Text>
  </Box>
);

type ConnectingProps = { connection: ConnectionState; brokerUrl: string };

const Connecting = ({ connection, brokerUrl }: ConnectingProps) => {
  const isSlow = useShowAfterDelay(CONNECTING, SLOW_CONNECTION_MS);
  return (
    <>
      <Progress>
        {connection === "offline" ? "Connection lost. Reconnecting…" : "Connecting…"}
      </Progress>
      {isSlow && (
        <Text color="yellow">
          {getPublicBrokerUrl(brokerUrl)} does not answer yet. Check your
          internet connection and firewall.
        </Text>
      )}
    </>
  );
};

type InvitationProps = { code: string; brokerUrl: string };

const Invitation = ({ code, brokerUrl }: InvitationProps) => (
  <Box flexDirection="column" marginBottom={1}>
    <Text>
      Room code:{" "}
      <Text bold color="cyan">
        {formatRoomCode(code)}
      </Text>
    </Text>
    <Box flexDirection="column" marginTop={1}>
      <Text>Invite a friend with this command:</Text>
      <Text bold>{getInvitation(code, brokerUrl)}</Text>
    </Box>
    {getPublicBrokerUrl(brokerUrl) !== brokerUrl && (
      <Text color="yellow">
        Your broker needs a login, which the command leaves out. Send it
        separately.
      </Text>
    )}
  </Box>
);

/** Until the board is shown here: the game itself comes with t3core 5. */
const Joined = ({ game }: { game: RoomGame }) => (
  <Box flexDirection="column">
    <Text color="green">
      {game.opponent === "left"
        ? "The opponent left."
        : `The opponent is here. You play ${game.localSymbol}.`}
    </Text>
    <Text dimColor>This development version cannot show online games yet.</Text>
  </Box>
);

const JoinStatus = ({ noAnswer, brokerUrl }: { noAnswer: boolean; brokerUrl: string }) => (
  <>
    <Progress>Looking for the host…</Progress>
    {noAnswer && (
      <Text color="yellow">
        No answer yet. Check the code, that the host is still waiting, and that
        both of you use the same broker: {getPublicBrokerUrl(brokerUrl)}
      </Text>
    )}
  </>
);

const OpenRoom = ({ room, brokerUrl }: { room: RoomState; brokerUrl: string }) => {
  switch (room.phase) {
    case "waiting":
      return (
        <>
          <Progress>Waiting for the opponent…</Progress>
          {room.notice && (
            <Text color="yellow">{WAITING_NOTICES[room.notice]}</Text>
          )}
        </>
      );
    case "joining":
      return <JoinStatus noAnswer={room.noAnswer} brokerUrl={brokerUrl} />;
    case "playing":
      return <Joined game={room.game} />;
    case "closed":
      return <Text color="red">{CLOSE_TEXTS[room.reason]}</Text>;
  }
};

type Props = {
  active: ActiveRoom;
  brokerUrl: string;
  /** Shown after `c`. */
  isCopyRequested: boolean;
};

/** The room before a game: the invitation or the search for the host. */
export const RoomView = ({ active, brokerUrl, isCopyRequested }: Props) => {
  const { connection, room } = active.snapshot;
  const isConnected = connection === "online" || room.phase === "closed";
  return (
    <Box flexDirection="column" marginTop={1}>
      {room.phase === "waiting" && (
        <Invitation code={active.code} brokerUrl={brokerUrl} />
      )}
      {isConnected ? (
        <OpenRoom room={room} brokerUrl={brokerUrl} />
      ) : (
        <Connecting connection={connection} brokerUrl={brokerUrl} />
      )}
      {isCopyRequested && room.phase === "waiting" && (
        <Box marginTop={1}>
          <Text dimColor>
            Copy requested. If pasting does not work, select the command.
          </Text>
        </Box>
      )}
    </Box>
  );
};
