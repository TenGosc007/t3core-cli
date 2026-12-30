import type { ListOption } from "@/components/OptionList";

export const ONLINE_OPTIONS = [
  {
    label: "Create a room",
    description: "Choose the board and invite a friend with a code",
    action: "create",
  },
  {
    label: "Join a room",
    description: "Enter the code you received",
    action: "join",
  },
] as const satisfies readonly (ListOption & { action: "create" | "join" })[];

export type OnlineOption = (typeof ONLINE_OPTIONS)[number];
