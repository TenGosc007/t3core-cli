import { defineConfig } from "tsup";

import { thirdPartyLicenses } from "./scripts/third-party-licenses.mjs";

export default defineConfig((options) => {
  // `yarn dev` and `yarn build:dev` pass --no-minify and choose NODE_ENV at run time.
  const production = options.minify !== false;

  return {
    entry: ["index.ts"],
    format: ["esm"],
    target: "node22",
    clean: true,
    dts: false,
    minify: true,
    // Keeps the app in a separate chunk so index.ts can set NODE_ENV first.
    splitting: true,
    sourcemap: false,
    treeshake: true,
    loader: { ".tsx": "tsx" },
    // Runtime packages are devDependencies, which tsup bundles, so installing
    // the command downloads only dist. Ink loads this optional peer only
    // when DEV=true; it is not installed.
    external: ["react-devtools-core"],
    // Bundled CommonJS packages call require() for Node.js built-ins.
    banner: {
      js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
    },
    // Drops the development builds of React from the published bundle.
    define: production ? { "process.env.NODE_ENV": '"production"' } : undefined,
    esbuildPlugins: [thirdPartyLicenses("dist/THIRD_PARTY_LICENSES.txt")],
  };
});
