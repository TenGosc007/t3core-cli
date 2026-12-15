import { afterEach, describe, expect, it, vi } from "vitest";

import { SCORE_VERSION } from "@/services/rankings";
import { useSettingsStore } from "@/services/settings/useSettingsStore";

import { controlledAI } from "../helpers/controlledAI";
import { makeRecord, memoryRankings } from "../helpers/memoryRankings";
import { KEYS, type RenderedApp, renderApp } from "../helpers/renderApp";

vi.mock("@/services/settings/SettingsRepository", () => ({
  createSettingsRepository: () => ({
    load: () => ({ beep: false, arrowNav: true, showHistory: false }),
    save: () => {},
  }),
}));

// A ranked game is opened in one test; its AI never has to answer.
vi.mock("t3core", async (importOriginal) =>
  (await import("../helpers/controlledAI")).withControlledAI(await importOriginal()),
);

const MASTER_7X7 = "five-in-row-7x7/master-v1";
const CHALLENGER_5X5 = "four-in-row-5x5/challenger-v1";

let app: RenderedApp;

afterEach(() => {
  app.unmount();
  controlledAI.reset();
});

/** Esc arrives only after Ink's short wait for a longer escape sequence. */
const pressEscape = async (until: () => void) => {
  await app.press(KEYS.escape);
  await vi.waitFor(until);
};

describe("the Records screen", () => {
  it("opens from the home menu on 7×7 Master", async () => {
    app = renderApp("/", {
      rankings: { lastName: "", tables: { [MASTER_7X7]: [makeRecord(437, { name: "Ola" })] } },
    });
    expect(app.frame()).toContain("Records");

    await app.press(KEYS.down, KEYS.enter);

    expect(app.frame()).toContain("Records · 7×7 · 👑 Master");
    expect(app.frame()).toContain("[ 4 7×7 👑 ]");
    expect(app.frame()).toMatch(/1\.\s+Ola\s+437/);
  });

  it("switches tables with the arrows, wrapping around", async () => {
    app = renderApp("/records");

    await app.press(KEYS.right);
    expect(app.frame()).toContain("Records · 15×15 · 🔥 Challenger");
    await app.press(KEYS.right, KEYS.right);
    expect(app.frame()).toContain("Records · 5×5 · 🔥 Challenger");
    await app.press(KEYS.left);
    expect(app.frame()).toContain("Records · 15×15 · 👑 Master");
  });

  it("switches tables with typed numbers", async () => {
    app = renderApp("/records", {
      rankings: { lastName: "", tables: { [CHALLENGER_5X5]: [makeRecord(800, { name: "Ela" })] } },
    });
    useSettingsStore.setState({ arrowNav: false });
    expect(app.frame()).toContain("No records yet: win a ranked game");

    await app.press("1", KEYS.enter);

    expect(app.frame()).toContain("Records · 5×5 · 🔥 Challenger");
    expect(app.frame()).toMatch(/1\.\s+Ela\s+800/);
  });

  it("hides entries of another score version", async () => {
    app = renderApp("/records", {
      rankings: {
        lastName: "",
        tables: { [MASTER_7X7]: [makeRecord(900, { name: "Old", scoreVersion: SCORE_VERSION + 1 })] },
      },
    });

    expect(app.frame()).toContain("No records yet");
    expect(app.frame()).not.toContain("Old");
  });

  it("opens the table of the ranked game chosen last", async () => {
    // Level screen on 7×7: Challenger starts a game, which the user gives up.
    app = renderApp("/level");
    await app.press(KEYS.enter, "q", "y");
    await vi.waitFor(() => expect(app.frame()).toContain("Stronger than hard"));
    for (const screen of ["Game Type / Board", "🎮 Casual", "New Game"]) {
      await app.press("q");
      await vi.waitFor(() => expect(app.frame()).toContain(screen));
    }

    await app.press(KEYS.down, KEYS.enter);

    expect(app.frame()).toContain("Records · 7×7 · 🔥 Challenger");
  });

  it("goes back to the home menu on Esc", async () => {
    app = renderApp("/records");
    await pressEscape(() => expect(app.frame()).toContain("New Game"));
  });
});

describe("Clear records in Settings", () => {
  const saved = () => ({
    lastName: "Ola",
    tables: { [MASTER_7X7]: [makeRecord(437)] },
  });

  /** Settings, with the cursor moved to Clear records and the question open. */
  const askToClear = async () => {
    app = renderApp("/settings", { rankings: saved() });
    expect(app.frame()).toContain("Casual games only");
    expect(app.frame()).toContain("Settings only; records stay");
    await app.press(KEYS.down, KEYS.down, KEYS.down, KEYS.enter);
    expect(app.frame()).toContain("Clear all records?");
  };

  it("clears every table and keeps the last name on y", async () => {
    await askToClear();
    // Enter answers nothing while the question is open.
    await app.press(KEYS.enter);
    expect(app.frame()).toContain("Clear all records?");

    await app.press("y");

    expect(app.frame()).toContain("Records cleared");
    expect(app.frame()).not.toContain("Clear all records?");
    expect(memoryRankings.saved()).toEqual({ lastName: "Ola", tables: {} });
  });

  it("keeps the records on n", async () => {
    await askToClear();

    await app.press("n");

    expect(app.frame()).not.toContain("Clear all records?");
    expect(app.frame()).not.toContain("Records cleared");
    expect(memoryRankings.saved()).toEqual(saved());
  });

  it("keeps the records and stays in Settings on Esc", async () => {
    await askToClear();

    await pressEscape(() => expect(app.frame()).not.toContain("Clear all records?"));

    expect(app.frame()).toContain("Clear records");
    expect(memoryRankings.saved()).toEqual(saved());
  });

  it("asks with typed input too, and reads y as the answer, not as text", async () => {
    app = renderApp("/settings", { rankings: saved() });
    useSettingsStore.setState({ arrowNav: false });

    await app.press("4", KEYS.enter);
    expect(app.frame()).toContain("Clear all records?");
    await app.press("y");

    expect(app.frame()).toContain("Records cleared");
    expect(memoryRankings.saved().tables).toEqual({});
  });
});
