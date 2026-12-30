import { useBrokerStore } from "@/services/network/useBrokerStore";
import { useRankingsStore } from "@/services/rankings";
import { useSettingsStore } from "@/services/settings";

import { getBrokerUrl, getCliFlags } from "./cli";

export const appInit = () => {
  useSettingsStore.getState().load();
  useRankingsStore.getState().load();

  const brokerUrl = getBrokerUrl();
  if (brokerUrl !== null) useBrokerStore.setState({ url: brokerUrl });

  const flags = getCliFlags();
  if (flags.sound !== undefined) {
    useSettingsStore.setState({ beep: flags.sound });
  }
  if (flags.arrowNav !== undefined) {
    useSettingsStore.setState({ arrowNav: flags.arrowNav });
  }
  if (flags.showHistory !== undefined) {
    useSettingsStore.setState({ showHistory: flags.showHistory });
  }
  if (flags.mobile) {
    useSettingsStore.setState({ arrowNav: false });
  }
};
