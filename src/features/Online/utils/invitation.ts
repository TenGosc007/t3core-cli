import {
  DEFAULT_BROKER_URL,
  getPublicBrokerUrl,
} from "@/services/network/brokerUrl";

import { formatRoomCode } from "../protocol/roomCode";

/** Quotes an address that a shell could read as more than one word. */
const quote = (url: string): string =>
  /^[\w:/.-]+$/.test(url) ? url : `'${url.replaceAll("'", "%27")}'`;

/**
 * The command that joins a room. It asks for the newest version, because npx
 * can run an older one that it has kept and that refuses the code. Another
 * broker than the default is part of it, without its user name and password.
 */
export const getInvitation = (code: string, brokerUrl: string): string => {
  const join = `npx t3core-cli@latest --join ${formatRoomCode(code)}`;
  return brokerUrl === DEFAULT_BROKER_URL
    ? join
    : `${join} --broker ${quote(getPublicBrokerUrl(brokerUrl))}`;
};
