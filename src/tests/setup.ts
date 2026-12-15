import type * as RankingsRepository from "@/services/rankings/RankingsRepository";

import { vi } from "vitest";

vi.spyOn(console, "log").mockImplementation(() => {});
vi.spyOn(console, "error").mockImplementation(() => {});
vi.spyOn(console, "warn").mockImplementation(() => {});

// No test may read or write the user's records file.
vi.mock("@/services/rankings/RankingsRepository", async (importOriginal) => {
  const { memoryRankings } = await import("./helpers/memoryRankings");
  return {
    ...(await importOriginal<typeof RankingsRepository>()),
    createRankingsRepository: () => memoryRankings.repository,
  };
});
