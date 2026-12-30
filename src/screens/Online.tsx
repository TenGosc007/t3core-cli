import type { OnlineOption } from "@/features/Online/constants/onlineOptions";

import { OptionScreen } from "@/components/OptionScreen";
import { ONLINE_OPTIONS } from "@/features/Online/constants/onlineOptions";
import {
  ROUTES,
  getOnlineTarget,
  getSetupStepTitle,
  useNavigateTo,
} from "@/navigation";

import { getSetupTrail } from "./setupTrail";

export const Online = () => {
  const navigateTo = useNavigateTo();
  const select = ({ action }: OnlineOption) =>
    navigateTo(getOnlineTarget(action));

  return (
    <OptionScreen
      title={getSetupStepTitle(ROUTES.online)}
      trail={getSetupTrail({ gameType: "online" })}
      options={ONLINE_OPTIONS}
      backHint="esc Back"
      onSelect={select}
    />
  );
};
