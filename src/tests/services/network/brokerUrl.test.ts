import { describe, expect, it } from "vitest";

import {
  DEFAULT_BROKER_URL,
  getPublicBrokerUrl,
  parseBrokerUrl,
} from "@/services/network/brokerUrl";

describe("parseBrokerUrl", () => {
  it.each([
    DEFAULT_BROKER_URL,
    "mqtts://broker.example:8883",
    "wss://broker.example:8084/mqtt",
    "mqtts://user:secret@broker.example",
    "mqtt://localhost:1883",
    "mqtt://127.0.0.1:1883",
    "mqtt://[::1]:1883",
    "ws://localhost:8080/mqtt",
  ])("accepts %s", (url) => {
    expect(parseBrokerUrl(` ${url} `)).toBe(url);
  });

  it.each([
    ["nothing", ""],
    ["a bare host", "broker.example"],
    ["no host", "mqtts://"],
    ["another protocol", "https://broker.example"],
    ["an unencrypted remote broker", "mqtt://broker.example"],
    ["an unencrypted remote WebSocket", "ws://broker.example"],
    ["a remote name that only looks local", "mqtt://localhost.example"],
  ])("refuses %s", (_, url) => {
    expect(parseBrokerUrl(url)).toBeNull();
  });
});

describe("getPublicBrokerUrl", () => {
  it("removes everything that can be a secret", () => {
    expect(
      getPublicBrokerUrl("wss://user:secret@broker.example:8084/mqtt?token=1#a"),
    ).toBe("wss://broker.example:8084/mqtt");
  });
});
