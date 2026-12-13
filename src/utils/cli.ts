import type { ROUTES, RoutePath } from "@/navigation";

import meow from "meow";

import { resolveScreen } from "@/navigation";

export type CliFlags = {
  sound: boolean | undefined;
  arrowNav: boolean | undefined;
  showHistory: boolean | undefined;
  mobile: boolean | undefined;
};

type MeowType = {
  screen: { type: "string"; default: keyof typeof ROUTES };
  sound: { type: "boolean" };
  arrowNav: { type: "boolean" };
  showHistory: { type: "boolean" };
  mobile: { type: "boolean" };
};

const cli = meow<MeowType>(
  `
  Usage
    $ t3core-cli

  Options
    --screen     Initial screen to show (home, settings, gameMode, board,
                 difficulty, firstPlayer, game, about)
    --sound      Enable or disable sound (true/false)
    --arrowNav   Enable or disable arrow key navigation (true/false)
    --showHistory Enable or disable game history display (true/false)
    --mobile     Mobile mode — disables arrow key navigation

  Examples
    $ t3core-cli --screen=gameMode
    $ t3core-cli --screen=settings
    $ t3core-cli --sound=false --arrowNav=false --showHistory=true
    $ t3core-cli --mobile
`,
  {
    importMeta: import.meta,
    // Omitted boolean flags stay undefined, so the saved settings apply.
    booleanDefault: undefined,
    flags: {
      screen: {
        type: "string",
        default: "home",
      },
      sound: {
        type: "boolean",
      },
      arrowNav: {
        type: "boolean",
      },
      showHistory: {
        type: "boolean",
      },
      mobile: {
        type: "boolean",
      },
    },
  },
);

const getCli = () => ({
  initialScreen: resolveScreen(cli.flags.screen),
  flags: cli.flags,
  showHelp: () => cli.showHelp(),
});

export const getInitialScreen = (): RoutePath => getCli().initialScreen;

export const getCliFlags = (): CliFlags => ({
  sound: cli.flags.sound,
  arrowNav: cli.flags.arrowNav,
  showHistory: cli.flags.showHistory,
  mobile: cli.flags.mobile,
});
