import type { RoutePath, RouteState, RouteTarget } from "./types";

// eslint-disable-next-line no-restricted-imports
import { useNavigate as useNavigateOriginal } from "react-router";

import { beep } from "@/services/settings";

type StateArgs<P extends RoutePath> = P extends keyof RouteState
  ? [state: RouteState[P]]
  : [];

export const useNavigate = () => {
  const navigate = useNavigateOriginal();

  const typedNavigate = <P extends RoutePath>(
    path: P,
    ...[state]: StateArgs<P>
  ) => {
    beep();
    void navigate(path, { state });
  };

  return typedNavigate;
};

/** Navigates to a route chosen at runtime, such as the next setup step. */
export const useNavigateTo = () => {
  const navigate = useNavigateOriginal();

  return (target: RouteTarget) => {
    beep();
    void navigate(target.path, {
      state: "state" in target ? target.state : undefined,
    });
  };
};

export const useNavigateBack = () => {
  const navigate = useNavigateOriginal();

  return () => {
    navigate(-1);
  };
};
