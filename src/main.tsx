import { render } from "ink";
import { StrictMode } from "react";

import { App } from "./App";
import { appInit } from "./utils/appInit";
import { getInitialScreen } from "./utils/cli";

console.clear();
appInit();

// StrictMode checks run only in React's development build, which the
// development scripts select; see index.ts.
render(
  <StrictMode>
    <App initialScreen={getInitialScreen()} />
  </StrictMode>,
);
