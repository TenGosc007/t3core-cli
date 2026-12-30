import { defineConfig, type Options } from "tsup";

import { thirdPartyLicenses } from "./scripts/third-party-licenses.mjs";
import { trimMqtt } from "./scripts/trim-mqtt.mjs";

type EsbuildPlugin = NonNullable<Options["esbuildPlugins"]>[number];

// Ink imports its devtools module, with a browser window polyfill, only when
// it can resolve react-devtools-core. That package stays external and is
// never installed with the command, so the module is replaced with an empty one.
const skipInkDevtools: EsbuildPlugin = {
  name: "skip-ink-devtools",
  setup(build) {
    build.onResolve({ filter: /^\.\/devtools\.js$/ }, (args) =>
      /[\\/]node_modules[\\/]ink[\\/]/.test(args.importer)
        ? { path: args.path, namespace: "ink-devtools" }
        : undefined,
    );
    build.onLoad({ filter: /.*/, namespace: "ink-devtools" }, () => ({
      contents: "export {};",
      loader: "js",
    }));
  },
};

export default defineConfig((options) => {
  // `yarn dev` and `yarn build:dev` pass --no-minify and choose NODE_ENV at run time.
  const production = options.minify !== false;

  return {
    entry: ["index.ts"],
    format: ["esm"],
    target: "node22",
    // `yarn dev` runs `node --watch dist/index.js` next to `tsup --watch`.
    // Cleaning dist on every rebuild deleted the file under it, so node
    // restarted into "Cannot find module". `yarn build` removes dist itself.
    clean: !options.watch,
    dts: false,
    minify: true,
    // Keeps the app in a separate chunk so index.ts can set NODE_ENV first.
    splitting: true,
    sourcemap: false,
    treeshake: true,
    loader: { ".tsx": "tsx" },
    // Runtime packages are devDependencies, which tsup bundles, so installing
    // the command downloads only dist. Ink loads this optional peer only
    // when DEV=true and it is installed; it never is (see skipInkDevtools).
    external: ["react-devtools-core"],
    // Bundled CommonJS packages call require() for Node.js built-ins.
    banner: {
      js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
    },
    // Drops the development builds of React from the published bundle.
    define: production ? { "process.env.NODE_ENV": '"production"' } : undefined,
    esbuildPlugins: [
      skipInkDevtools,
      trimMqtt(),
      thirdPartyLicenses("dist/THIRD_PARTY_LICENSES.txt"),
    ],
  };
});
