import type { ActiveRoom } from "../session/activeRoom";
import type { Judge } from "../session/gameState";
import type { CliVariant } from "@/features/Game/engine/types";
import type { ROUTES, RouteState } from "@/navigation";

import { useEffect, useEffectEvent, useState } from "react";

import { createMqttTransport } from "@/services/network/mqttTransport";
import { useBrokerStore } from "@/services/network/useBrokerStore";
import { beep } from "@/services/settings";
import packageJson from "package.json";

import { generateRoomCode } from "../protocol/roomCode";
import { openRoom, releaseRoom, useActiveRoomStore } from "../session/activeRoom";
import { createRoom } from "../session/createRoom";

type RoomRouteState = RouteState[typeof ROUTES.room];

type Props = {
  config: RoomRouteState;
  judge: Judge;
  canShowBoard: (variant: CliVariant) => boolean;
};

/**
 * Opens or joins the room of the mounted screen and leaves it on unmount.
 * Returns null until the room is open, on the first render.
 */
export const useRoom = ({
  config,
  judge,
  canShowBoard,
}: Props): ActiveRoom | null => {
  // The room keeps the setup it was opened with, which also identifies it.
  const [setup] = useState(config);

  const open = useEffectEvent(() => {
    const common = {
      judge,
      openTransport: createMqttTransport(useBrokerStore.getState().url),
    };
    if (setup.role === "guest") {
      const { code } = setup;
      const { version } = packageJson;
      const room = createRoom({
        ...common,
        role: "guest",
        code,
        appVersion: version,
        canShowBoard,
      });
      return { code, room };
    }
    const code = generateRoomCode();
    return { code, room: createRoom({ ...common, ...setup, code }) };
  });

  useEffect(() => {
    // The host usually waits in another window, so the bell calls them back.
    openRoom(setup, () => open(), beep);
    return () => releaseRoom(setup);
  }, [setup]);

  return useActiveRoomStore((state) => state.active);
};
