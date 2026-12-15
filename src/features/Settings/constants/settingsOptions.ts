export const SETTINGS_KEYS = {
  beep: "beep",
  arrowNav: "arrowNav",
  showHistory: "showHistory",
} as const;

export type SettingsKey = keyof typeof SETTINGS_KEYS;

export type SettingsState = Record<SettingsKey, boolean>;

export const DEFAULT_SETTINGS: SettingsState = {
  [SETTINGS_KEYS.beep]: true,
  [SETTINGS_KEYS.arrowNav]: true,
  [SETTINGS_KEYS.showHistory]: false,
};

type BaseSettingsOption = {
  id: number;
  label: string;
  /** Shown dimmed after the label and the value. */
  description?: string;
  emphasis?: boolean;
  disabled?: (settings: SettingsState) => boolean;
};

type ToggleSettingsOption = BaseSettingsOption & {
  type: "toggle";
  key: SettingsKey;
};

type CommandSettingsOption = BaseSettingsOption & {
  type: "command";
  command: "clearRecords" | "reset" | "back";
};

export type SettingsOption = ToggleSettingsOption | CommandSettingsOption;

export const SETTINGS_OPTIONS: readonly SettingsOption[] = [
  {
    id: 1,
    label: "Sound",
    type: "toggle",
    key: "beep",
  },
  {
    id: 2,
    label: "Use Arrow Keys",
    type: "toggle",
    key: "arrowNav",
  },
  {
    id: 3,
    label: "Show Game History",
    description: "Casual games only",
    type: "toggle",
    key: "showHistory",
  },
  {
    id: 4,
    label: "Clear records",
    type: "command",
    command: "clearRecords",
  },
  {
    id: 5,
    label: "Reset to default",
    description: "Settings only; records stay",
    type: "command",
    command: "reset",
  },
  {
    id: 6,
    label: "Back to Menu",
    type: "command",
    command: "back",
    emphasis: true,
  },
];
