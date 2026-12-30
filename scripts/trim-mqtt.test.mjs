import { Aedes } from "aedes";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createServer as createHttpServer } from "node:http";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "tsup";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { createWebSocketStream, WebSocketServer } from "ws";

import tsupConfig from "../tsup.config.ts";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
let directory;
let createMqttTransport;

beforeAll(async () => {
  directory = mkdtempSync(path.join(tmpdir(), "t3core-cli-mqtt-"));
  const { banner, esbuildPlugins } = tsupConfig({});
  await build({
    config: false,
    silent: true,
    entry: { transport: path.join(projectRoot, "src/services/network/mqttTransport.ts") },
    outDir: directory,
    format: ["esm"],
    // Without a package.json next to it, only .mjs is loaded as ESM.
    outExtension: () => ({ js: ".mjs" }),
    target: "node22",
    banner,
    // The notices plugin writes to dist, which this test must not touch.
    esbuildPlugins: esbuildPlugins.filter(({ name }) => name !== "third-party-licenses"),
    noExternal: [/.*/],
  });
  const bundle = pathToFileURL(path.join(directory, "transport.mjs")).href;
  ({ createMqttTransport } = await import(bundle));
}, 30_000);

afterAll(() => rmSync(directory, { recursive: true, force: true }));

const startBroker = async (protocol) => {
  const aedes = await Aedes.createBroker();
  const server = protocol === "ws" ? createHttpServer() : createServer(aedes.handle);
  if (protocol === "ws") {
    new WebSocketServer({ server }).on("connection", (socket) => {
      aedes.handle(createWebSocketStream(socket));
    });
  }
  const sockets = new Set();
  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    url: `${protocol}://127.0.0.1:${server.address().port}`,
    sockets,
    stop: async () => {
      for (const socket of sockets) socket.destroy();
      await new Promise((resolve) => server.close(resolve));
      await new Promise((resolve) => aedes.close(resolve));
    },
  };
};

const open = (url, from, to) => {
  const messages = [];
  const states = [];
  const transport = createMqttTransport(url)({
    sendTopic: `test/${from}`,
    receiveTopic: `test/${to}`,
    will: Buffer.from(`${from} lost`),
    onMessage: (data) => messages.push(Buffer.from(data).toString("hex")),
    onStateChange: (state) => states.push(state),
  });
  return { ...transport, messages, states };
};

test("the bundle leaves out the unused parts of mqtt", () => {
  const code = readdirSync(directory)
    .map((name) => readFileSync(path.join(directory, name), "utf8"))
    .join("\n");
  // esbuild names the source file of every bundled module in a comment.
  expect(code).toMatch(/node_modules\/mqtt\//);
  expect(code).not.toMatch(/node_modules\/(?:ws|socks|readable-stream)\//);
});

test.each(["mqtt", "ws"])("the bundled transport works over %s", { timeout: 15_000 }, async (protocol) => {
  const broker = await startBroker(protocol);
  const a = open(broker.url, "a", "b");
  const b = open(broker.url, "b", "a");
  try {
    await vi.waitFor(() => {
      expect([a.states, b.states]).toEqual([["online"], ["online"]]);
    }, 5000);
    a.send(Uint8Array.of(0, 255, 128));
    await vi.waitFor(() => expect(b.messages).toEqual(["00ff80"]));

    for (const socket of broker.sockets) socket.destroy();
    await vi.waitFor(() => {
      expect([a.states, b.states]).toEqual([
        ["online", "offline", "online"],
        ["online", "offline", "online"],
      ]);
    }, 8000);
    b.send(Uint8Array.of(1));
    await vi.waitFor(() => expect(a.messages).toContain("01"));

    await Promise.all([a.close(), b.close()]);
    await vi.waitFor(() => expect(broker.sockets.size).toBe(0));
  } finally {
    await Promise.all([a.close(), b.close()]);
    await broker.stop();
  }
});
