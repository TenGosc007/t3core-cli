#!/usr/bin/env node
// React selects its development or production build from NODE_ENV when it is
// first loaded. Default to production before any React import runs; the
// development scripts set NODE_ENV=development explicitly. The app is
// imported dynamically because bundlers hoist static imports above this line.
process.env.NODE_ENV ??= "production";

void import("./src/main");
