import type { CloseReason } from "../session/types";
import type { GameSnapshot } from "@/features/Game/engine";

import { CLOSE_TEXTS } from "./roomTexts";

type OnlineState = NonNullable<GameSnapshot["online"]>;

const CONNECTION_LOST = "Connection lost. Reconnecting…";

/** What stops a running game, or null while both players can play. */
export const getOnlineNotice = (
  { isOpen, connection, opponent }: OnlineState,
  closeReason: CloseReason | null,
): string | null => {
  if (!isOpen) return CLOSE_TEXTS[closeReason ?? "left"];
  if (connection !== "online") return CONNECTION_LOST;
  return opponent === "away" ? "The opponent is away. Waiting…" : null;
};

/** The footer after a game: what it says and whether `Enter` does anything. */
export const getOnlineEnd = ({
  isOpen,
  connection,
  opponent,
  rematch,
}: OnlineState): { message: string; canOfferRematch: boolean } => {
  const keys = "i: info · q: leave";
  if (!isOpen || opponent === "left") {
    return { message: `The opponent left · ${keys}`, canOfferRematch: false };
  }
  if (connection !== "online") {
    return { message: `${CONNECTION_LOST} · ${keys}`, canOfferRematch: false };
  }
  if (rematch.local) {
    return {
      message: `Waiting for the opponent to accept a rematch… · ${keys}`,
      canOfferRematch: false,
    };
  }
  return {
    message: rematch.opponent
      ? `The opponent wants a rematch · Enter: accept · ${keys}`
      : `Enter: offer a rematch · ${keys}`,
    canOfferRematch: true,
  };
};
