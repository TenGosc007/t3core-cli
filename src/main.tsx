import { render } from "ink";
import { StrictMode } from "react";

import { App } from "./App";
import { appInit } from "./utils/appInit";
import { getArgsError, getInfoOutput, getInitialScreen, getJoinCode } from "./utils/cli";

const infoOutput = getInfoOutput();
const argsError = getArgsError();

if (infoOutput !== null) {
  // --help or --version: print and exit without touching the terminal or settings.
  console.log(infoOutput);
} else if (argsError !== null) {
  console.error(argsError);
  process.exitCode = 1;
} else {
  console.clear();
  appInit();

  // StrictMode checks run only in React's development build, which the
  // development scripts select; see index.ts.
  render(
    <StrictMode>
      <App initialScreen={getInitialScreen()} joinCode={getJoinCode()} />
    </StrictMode>,
  );
}
