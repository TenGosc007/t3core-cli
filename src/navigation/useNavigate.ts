import type { RoutePath, RouteState } from "./types";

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

export const useNavigateBack = () => {
  const navigate = useNavigateOriginal();

  return () => {
    navigate(-1);
  };
};
