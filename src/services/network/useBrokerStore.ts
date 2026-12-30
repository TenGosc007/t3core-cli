import { create } from "zustand";

import { DEFAULT_BROKER_URL } from "./brokerUrl";

/** The broker for online rooms; `--broker` sets it for the current run. */
export const useBrokerStore = create<{ url: string }>(() => ({
  url: DEFAULT_BROKER_URL,
}));
