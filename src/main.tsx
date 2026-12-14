import { render } from "ink";
import { StrictMode } from "react";

import { App } from "./App";
import { appInit } from "./utils/appInit";
import { getInfoOutput, getInitialScreen } from "./utils/cli";

const infoOutput = getInfoOutput();

if (infoOutput === null) {
  console.clear();
  appInit();

  // StrictMode checks run only in React's development build, which the
  // development scripts select; see index.ts.
  render(
    <StrictMode>
      <App initialScreen={getInitialScreen()} />
    </StrictMode>,
  );
} else {
  // --help or --version: print and exit without touching the terminal or settings.
  console.log(infoOutput);
}
