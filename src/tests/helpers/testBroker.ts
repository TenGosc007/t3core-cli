import type { AddressInfo, Socket } from "node:net";

import { Aedes } from "aedes";
import { createServer } from "node:net";

/** A real MQTT broker on a free local port. */
export const startTestBroker = async () => {
  const aedes = await Aedes.createBroker();
  const sockets = new Set<Socket>();
  const listen = (port: number) => {
    const server = createServer((socket) => {
      sockets.add(socket);
      socket.on("close", () => sockets.delete(socket));
      aedes.handle(socket);
    });
    return new Promise<typeof server>((resolve) => {
      server.listen(port, "127.0.0.1", () => resolve(server));
    });
  };
  let server = await listen(0);
  const { port } = server.address() as AddressInfo;

  const stopListening = () =>
    new Promise<void>((resolve) => {
      server.close(() => resolve());
      for (const socket of sockets) socket.destroy();
    });

  return {
    url: `mqtt://127.0.0.1:${port}`,
    aedes,
    /** Connections that are open now. */
    sockets,
    /** Breaks every connection and refuses new ones until `resume`. */
    interrupt: stopListening,
    resume: async () => {
      server = await listen(port);
    },
    stop: async () => {
      await stopListening();
      await new Promise<void>((resolve) => aedes.close(() => resolve()));
    },
  };
};
