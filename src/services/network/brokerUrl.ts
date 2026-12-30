/**
 * The broker for rooms when the player names none: HiveMQ's public test
 * broker, which has no availability guarantee. Everyone can read its traffic,
 * so messages must be encrypted before they reach a transport.
 */
export const DEFAULT_BROKER_URL = "mqtts://broker.hivemq.com:8883";

const ENCRYPTED_PROTOCOLS = new Set(["mqtts:", "wss:"]);
const PLAIN_PROTOCOLS = new Set(["mqtt:", "ws:"]);
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Reads a broker address. Returns null when it is not one, or when it would
 * send the player's credentials unencrypted to another computer.
 */
export const parseBrokerUrl = (input: string): string | null => {
  const text = input.trim();
  if (!URL.canParse(text)) return null;
  const { protocol, hostname, href } = new URL(text);
  if (hostname === "") return null;
  const isAllowed =
    ENCRYPTED_PROTOCOLS.has(protocol) ||
    (PLAIN_PROTOCOLS.has(protocol) && LOCAL_HOSTS.has(hostname));
  return isAllowed ? href : null;
};

/** The address without its user name, password and query, for the screen. */
export const getPublicBrokerUrl = (brokerUrl: string): string => {
  const url = new URL(brokerUrl);
  url.username = "";
  url.password = "";
  url.search = "";
  url.hash = "";
  return url.href;
};
