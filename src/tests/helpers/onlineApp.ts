import type { Room } from "@/features/Online/session/types";
import type { OpenTransport } from "@/services/network/transport";

import { judgeMoves } from "@/features/Game/engine";
import { useActiveRoomStore } from "@/features/Online/session/activeRoom";
import { createRoom } from "@/features/Online/session/createRoom";

import { createMemoryNetwork } from "./memoryNetwork";

type Network = ReturnType<typeof createMemoryNetwork>;
type Line = ReturnType<Network["connect"]>;

type OnlineApp = {
  network: Network;
  /** The app's connection; new for every room it opens. */
  line: Line | null;
  friendLine: Line | null;
  reset: () => void;
  openTransport: OpenTransport;
  /** Joins the room the app has opened. */
  joinAsFriend: () => Room;
};

/**
 * The network of a rendered app and of a friend, who is a room without a
 * screen. A test file mocks `mqttTransport` with `openTransport`.
 */
export const onlineApp: OnlineApp = {
  network: createMemoryNetwork(),
  line: null,
  friendLine: null,

  reset: () => {
    onlineApp.network = createMemoryNetwork();
    onlineApp.line = null;
    onlineApp.friendLine = null;
  },

  openTransport: (options) => {
    const line = onlineApp.network.connect();
    onlineApp.line = line;
    return line.openTransport(options);
  },

  joinAsFriend: () => {
    const active = useActiveRoomStore.getState().active;
    if (active === null) throw new Error("No room is open");
    const line = onlineApp.network.connect();
    onlineApp.friendLine = line;
    return createRoom({
      role: "guest",
      code: active.code,
      appVersion: "5.0.0",
      judge: judgeMoves,
      canShowBoard: () => true,
      openTransport: line.openTransport,
    });
  },
};
