import { Aedes } from "aedes";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer as createHttpServer } from "node:http";
import { createServer } from "node:net";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import { stripVTControlCharacters } from "node:util";
import { createWebSocketStream, WebSocketServer } from "ws";

const STEP_TIMEOUT_MS = 15_000;
const DOWN = "\u001B[B";
const ENTER = "\r";
const CTRL_C = "\u0003";

// Ink needs a terminal. The pipes of the started command pretend to be one,
// so the check needs no pseudo-terminal package.
const FAKE_TERMINAL = `data:text/javascript,${encodeURIComponent(`
  process.stdin.isTTY = true;
  process.stdin.setRawMode = () => process.stdin;
  Object.assign(process.stdout, { isTTY: true, columns: 100, rows: 45 });
`)}`;

/** One MQTT broker that listens for both TCP and WebSocket connections. */
const startBroker = async () => {
  const aedes = await Aedes.createBroker();
  const tcp = createServer(aedes.handle);
  const http = createHttpServer();
  new WebSocketServer({ server: http }).on("connection", (socket) => {
    aedes.handle(createWebSocketStream(socket));
  });
  const servers = [tcp, http];
  const sockets = new Set();
  for (const server of servers) {
    server.on("connection", (socket) => {
      sockets.add(socket);
      socket.on("close", () => sockets.delete(socket));
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
  }
  return {
    mqttUrl: `mqtt://127.0.0.1:${tcp.address().port}`,
    wsUrl: `ws://127.0.0.1:${http.address().port}`,
    stop: async () => {
      for (const socket of sockets) socket.destroy();
      await Promise.all(servers.map((server) => new Promise((resolve) => server.close(resolve))));
      await new Promise((resolve) => aedes.close(resolve));
    },
  };
};

const startPlayer = (name, cli, args, env) => {
  const child = spawn(process.execPath, ["--import", FAKE_TERMINAL, cli, ...args], {
    // Ink draws only the last frame when it detects CI.
    env: { ...env, CI: "false" },
    stdio: "pipe",
  });
  const exited = once(child, "exit");
  let output = "";
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding("utf8").on("data", (data) => (output += data));
  }
  // A command that has ended is reported by the next `see`.
  child.stdin.on("error", () => {});

  return {
    /** Waits for text drawn since the last key press. */
    see: async (pattern) => {
      const deadline = Date.now() + STEP_TIMEOUT_MS;
      for (;;) {
        const text = stripVTControlCharacters(output);
        const match = pattern.exec(text);
        if (match) return match;
        assert(
          child.exitCode === null && Date.now() < deadline,
          `The ${name} did not show ${pattern}. Last output:\n${text.slice(-3000)}`,
        );
        await delay(50);
      }
    },
    press: async (key) => {
      // The screen is drawn just before it starts to listen for keys.
      await delay(200);
      output = "";
      child.stdin.write(key);
    },
    quit: async () => {
      child.stdin.write(CTRL_C);
      const result = await Promise.race([exited, delay(STEP_TIMEOUT_MS, null, { ref: false })]);
      assert.deepEqual(result, [0, null], `The ${name} must exit with status 0 after Ctrl+C`);
    },
    kill: () => child.kill("SIGKILL"),
  };
};

/**
 * Plays the first move of an online game between two running commands. One
 * uses TCP and the other a WebSocket, so both ways to reach a broker run.
 */
export const checkOnlineRoom = async (cli, env) => {
  const broker = await startBroker();
  const players = [];
  const start = (name, args) => {
    const player = startPlayer(name, cli, args, env);
    players.push(player);
    return player;
  };
  try {
    const host = start("host", ["--broker", broker.mqttUrl]);
    await host.see(/New Game/);
    await host.press(ENTER);
    await host.see(/❯.*Casual/);
    await host.press(DOWN);
    await host.see(/❯.*Ranked/);
    await host.press(DOWN);
    await host.see(/❯.*Online/);
    await host.press(ENTER);
    await host.see(/❯.*Create a room/);
    await host.press(ENTER);
    await host.see(/❯.*3×3/);
    await host.press(ENTER);
    await host.see(/❯.*You/);
    await host.press(ENTER);
    const [, code] = await host.see(/Room code: ([\dA-Z]{4}-[\dA-Z]{4})/);
    await host.see(/Waiting for the opponent/);

    const guest = start("guest", ["--join", code, "--broker", broker.wsUrl]);
    await guest.see(/Opponent: /);
    await host.see(/You: /);
    await host.press(ENTER);
    await guest.see(/You: /);

    await Promise.all([host.quit(), guest.quit()]);
  } finally {
    for (const player of players) player.kill();
    await broker.stop();
  }
};
