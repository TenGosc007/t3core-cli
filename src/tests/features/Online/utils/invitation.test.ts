import { describe, expect, it } from "vitest";

import { getInvitation } from "@/features/Online/utils/invitation";
import { DEFAULT_BROKER_URL } from "@/services/network/brokerUrl";

const CODE = "ABCDEFGHJKMNPQRS";
const JOIN = "npx t3core-cli --join ABCD-EFGH-JKMN-PQRS";

describe("getInvitation", () => {
  it("is short with the default broker", () => {
    expect(getInvitation(CODE, DEFAULT_BROKER_URL)).toBe(JOIN);
  });

  it("names another broker without its login", () => {
    expect(getInvitation(CODE, "wss://me:secret@broker.example:8084/mqtt")).toBe(
      `${JOIN} --broker wss://broker.example:8084/mqtt`,
    );
  });

  it("quotes an address that a shell would split or run", () => {
    expect(getInvitation(CODE, "wss://broker.example/a;b'c&d")).toBe(
      `${JOIN} --broker 'wss://broker.example/a;b%27c&d'`,
    );
  });
});
